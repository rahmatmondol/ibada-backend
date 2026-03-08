const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');

const prisma = getPrismaClient();

/**
 * Tasbih Service
 * Handles all tasbih (dhikr counting) related business logic
 */
class TasbihService {
  /**
   * Increment tasbih count for a specific list with session management
   */
  async incrementTasbih(userId, tasbihListId, count = 1) {
    try {
      // Get the tasbih list
      const tasbihList = await this.getTasbihListById(userId, tasbihListId);
      if (!tasbihList) {
        throw new ApiError(404, 'Tasbih list not found', ErrorCodes.RECORD_NOT_FOUND);
      }

      // Get or create active session for this tasbih list
      let activeSession = await this.getActiveSession(userId, tasbihListId);
      
      if (!activeSession) {
        // Create new session
        activeSession = await this.createSession(userId, tasbihListId, tasbihList.defaultCount);
      }

      // Calculate points earned
      const pointsEarned = count * tasbihList.pointsPerCount;
      const newCurrentCount = activeSession.currentCount + count;
      const isCompleted = newCurrentCount >= activeSession.targetCount;

      // Update session
      const updatedSession = await prisma.tasbihSession.update({
        where: { id: activeSession.id },
        data: {
          currentCount: newCurrentCount,
          pointsEarned: activeSession.pointsEarned + pointsEarned,
          isCompleted,
          ...(isCompleted && { completedAt: new Date() })
        }
      });

      // Update tasbih list total count
      await prisma.tasbihList.update({
        where: { id: tasbihListId },
        data: {
          totalCount: {
            increment: count
          }
        }
      });

      // Update user's total points
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: {
            totalPoints: {
              increment: pointsEarned
            }
          }
        });

        await tx.userTransaction.create({
          data: {
            userId,
            amount: pointsEarned,
            type: 'EARN',
            description: `Tasbih: ${tasbihList.name}`,
            metadata: JSON.stringify({ 
              tasbihListId,
              tasbihName: tasbihList.name,
              count: count
            })
          }
        });
      });

      return {
        tasbihList,
        session: updatedSession,
        countIncremented: count,
        pointsEarned,
        isSessionCompleted: isCompleted,
        message: `Incremented ${tasbihList.name} by ${count}. Current: ${newCurrentCount}/${activeSession.targetCount}. Earned ${pointsEarned} points.${isCompleted ? ' Session completed!' : ''}`
      };
    } catch (error) {
      console.error('[ERROR] Increment tasbih failed:', error);
      throw error;
    }
  }

  /**
   * Create a new tasbih session
   */
  async createSession(userId, tasbihListId, targetCount = 33) {
    try {
      const tasbihList = await this.getTasbihListById(userId, tasbihListId);
      if (!tasbihList) {
        throw new ApiError(404, 'Tasbih list not found', ErrorCodes.RECORD_NOT_FOUND);
      }

      const session = await prisma.tasbihSession.create({
        data: {
          userId,
          tasbihListId,
          tasbihName: tasbihList.name,
          targetCount: targetCount || tasbihList.defaultCount,
          currentCount: 0,
          pointsEarned: 0,
          isCompleted: false
        }
      });

      console.log('[TASBIH] Session created', userId, { sessionId: session.id, tasbihListId });
      
      return session;
    } catch (error) {
      console.error('[ERROR] Create tasbih session failed:', error);
      throw error;
    }
  }

  /**
   * Get active session for a tasbih list
   */
  async getActiveSession(userId, tasbihListId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          userId,
          tasbihListId,
          isCompleted: false
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return session;
    } catch (error) {
      console.error('[ERROR] Get active session failed:', error);
      throw error;
    }
  }

  /**
   * Get user's tasbih sessions
   */
  async getUserSessions(userId, { limit = 20, offset = 0, tasbihListId } = {}) {
    try {
      const whereClause = {
        userId,
        ...(tasbihListId && { tasbihListId })
      };

      const sessions = await prisma.tasbihSession.findMany({
        where: whereClause,
        include: {
          tasbihList: {
            select: {
              id: true,
              name: true,
              isSystemList: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: limit,
        skip: offset
      });

      return sessions;
    } catch (error) {
      console.error('[ERROR] Get user sessions failed:', error);
      throw error;
    }
  }

  /**
   * Reset/Complete current session
   */
  async completeSession(userId, sessionId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          id: sessionId,
          userId,
          isCompleted: false
        }
      });

      if (!session) {
        throw new ApiError(404, 'Active session not found', ErrorCodes.RECORD_NOT_FOUND);
      }

      const updatedSession = await prisma.tasbihSession.update({
        where: { id: sessionId },
        data: {
          isCompleted: true,
          completedAt: new Date()
        }
      });

      console.log('[TASBIH] Session completed', userId, { sessionId });
      
      return updatedSession;
    } catch (error) {
      console.error('[ERROR] Complete session failed:', error);
      throw error;
    }
  }

  /**
   * Get user's tasbih lists
   */
  async getTasbihLists(userId, { includeSystem = true } = {}) {
    try {
      const whereClause = {
        OR: [
          { userId },
          ...(includeSystem ? [{ isSystemList: true }] : [])
        ],
        isActive: true
      };

      const lists = await prisma.tasbihList.findMany({
        where: whereClause,
        orderBy: [
          { isSystemList: 'desc' }, // System lists first
          { createdAt: 'desc' }
        ]
      });

      console.log('[TASBIH] Lists retrieved', userId, { count: lists.length });
      
      return lists;
    } catch (error) {
      console.error('[ERROR] Get tasbih lists failed:', error);
      throw error;
    }
  }

  /**
   * Get tasbih list by ID
   */
  async getTasbihListById(userId, listId) {
    try {
      const list = await prisma.tasbihList.findFirst({
        where: {
          id: listId,
          OR: [
            { userId },
            { isSystemList: true }
          ],
          isActive: true
        }
      });

      return list;
    } catch (error) {
      console.error('[ERROR] Get tasbih list by ID failed:', error);
      throw error;
    }
  }
  /**
   * Create a new tasbih list
   */
  async createTasbihList(userId, listData) {
    try {
      const { name, defaultCount, targetCount, pointsPerCount } = listData;
      
      if (!name) {
        throw new ApiError(400, 'Tasbih list name is required', ErrorCodes.VALIDATION_ERROR);
      }

      const tasbihList = await prisma.tasbihList.create({
        data: {
          userId,
          name,
          defaultCount: defaultCount || 100,
          targetCount: targetCount || null,
          totalCount: 0,
          pointsPerCount: pointsPerCount || 1,
          isSystemList: false,
          isActive: true
        }
      });

      console.log('[TASBIH] Tasbih list created', userId, { listId: tasbihList.id });
      
      return tasbihList;
    } catch (error) {
      console.error('[ERROR] Create tasbih list failed:', error);
      throw error;
    }
  }



  /**
   * Update a tasbih list
   */
  async updateTasbihList(userId, listId, updateData) {
    try {
      const { name, defaultCount, targetCount, pointsPerCount, isActive , totalCount } = updateData;
      
      // Check if list exists and belongs to user (or is system list)
      const existingList = await prisma.tasbihList.findFirst({
        where: {
          id: listId,
          OR: [
            { userId },
            { isSystemList: true }
          ]
        }
      });

      if (!existingList) {
        throw new ApiError(404, 'Tasbih list not found', ErrorCodes.RECORD_NOT_FOUND);
      }

      // System lists can only be activated/deactivated
      if (existingList.isSystemList && (name || defaultCount || targetCount || totalCount )) {
        throw new ApiError(403, 'Cannot modify system tasbih lists', ErrorCodes.FORBIDDEN);
      }

      const updatedList = await prisma.tasbihList.update({
        where: { id: listId },
        data: {
          ...(name && { name }),
          ...(defaultCount && { defaultCount }),
          ...(targetCount !== undefined && { targetCount }),
          ...(totalCount !== undefined && { totalCount }),
          ...(pointsPerCount && { pointsPerCount }),
          ...(isActive !== undefined && { isActive })
        }
      });

      console.log('[TASBIH] Tasbih list updated', userId, { listId });
      
      return updatedList;
    } catch (error) {
      console.error('[ERROR] Update tasbih list failed:', error);
      throw error;
    }
  }

  /**
   * Delete a tasbih list
   */
  async deleteTasbihList(userId, listId) {
    try {
      // Check if list exists and belongs to user
      const list = await prisma.tasbihList.findFirst({
        where: {
          id: listId,
          userId,
          isSystemList: false,
          isActive: true
        }
      });
      
      if (!list) {
        throw new ApiError(404, 'Tasbih list not found or cannot be deleted', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      // Soft delete by setting isActive to false
      await prisma.tasbihList.update({
        where: { id: listId },
        data: { isActive: false }
      });
      
      console.log('[TASBIH] List deleted', userId, { listId });
      
      return true;
    } catch (error) {
      console.error('[ERROR] Delete tasbih list failed:', error);
      throw error;
    }
  }
}

module.exports = new TasbihService();