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
   * Create a new tasbih session
   */
  async createSession(userId, { tasbihName, targetCount }) {
    try {
      // End any existing active session
      await this.endActiveSession(userId);
      
      const session = await prisma.tasbihSession.create({
        data: {
          userId,
          tasbihName,
          targetCount,
          currentCount: 0,
          isCompleted: false
        }
      });
      
      console.log('[TASBIH] Session created', userId, { tasbihName, targetCount });
      
      return session;
    } catch (error) {
      console.error('[ERROR] Create tasbih session failed:', error);
      throw error;
    }
  }

  /**
   * End active session (mark as completed or inactive)
   */
  async endActiveSession(userId) {
    try {
      const activeSession = await prisma.tasbihSession.findFirst({
        where: {
          userId,
          isCompleted: false
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      
      if (activeSession) {
        await prisma.tasbihSession.update({
          where: { id: activeSession.id },
          data: { isCompleted: true }
        });
      }
    } catch (error) {
      console.error('[ERROR] End active session failed:', error);
      // Don't throw error as this is not critical
    }
  }

  /**
   * Get active tasbih session
   */
  async getActiveSession(userId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          userId,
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
   * Update tasbih count
   */
  async updateCount(userId, sessionId, { count, increment }) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          id: sessionId,
          userId
        }
      });
      
      if (!session) {
        throw new ApiError(404, 'Tasbih session not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      if (session.isCompleted) {
        throw new ApiError(400, 'Cannot update completed session');
      }
      
      let newCount;
      if (count !== undefined) {
        newCount = Math.max(0, count); // Ensure count is not negative
      } else {
        newCount = Math.max(0, session.currentCount + increment);
      }
      
      // Check if target is reached
      const isCompleted = newCount >= session.targetCount;
      
      const updatedSession = await prisma.tasbihSession.update({
        where: { id: sessionId },
        data: {
          currentCount: newCount,
          isCompleted
        }
      });
      
      console.log('[TASBIH] Count updated', userId, { 
        sessionId, 
        newCount, 
        isCompleted 
      });
      
      return updatedSession;
    } catch (error) {
      console.error('[ERROR] Update tasbih count failed:', error);
      throw error;
    }
  }

  /**
   * Complete tasbih session
   */
  async completeSession(userId, sessionId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          id: sessionId,
          userId
        }
      });
      
      if (!session) {
        throw new ApiError(404, 'Tasbih session not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      const updatedSession = await prisma.tasbihSession.update({
        where: { id: sessionId },
        data: {
          isCompleted: true,
          currentCount: Math.max(session.currentCount, session.targetCount)
        }
      });
      
      console.log('[TASBIH] Session completed', userId, { sessionId });
      
      return updatedSession;
    } catch (error) {
      console.error('[ERROR] Complete tasbih session failed:', error);
      throw error;
    }
  }

  /**
   * Reset tasbih session
   */
  async resetSession(userId, sessionId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          id: sessionId,
          userId
        }
      });
      
      if (!session) {
        throw new ApiError(404, 'Tasbih session not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      const updatedSession = await prisma.tasbihSession.update({
        where: { id: sessionId },
        data: {
          currentCount: 0,
          isCompleted: false
        }
      });
      
      console.log('[TASBIH] Session reset', userId, { sessionId });
      
      return updatedSession;
    } catch (error) {
      console.error('[ERROR] Reset tasbih session failed:', error);
      throw error;
    }
  }

  /**
   * Get tasbih session history
   */
  async getSessionHistory(userId, { page, limit, startDate, endDate, completed }) {
    try {
      const where = {
        userId
      };
      
      if (startDate || endDate) {
        where.sessionDate = {};
        if (startDate) where.sessionDate.gte = new Date(startDate);
        if (endDate) where.sessionDate.lte = new Date(endDate);
      }
      
      if (completed !== undefined) {
        where.isCompleted = completed;
      }
      
      const [sessions, totalCount] = await Promise.all([
        prisma.tasbihSession.findMany({
          where,
          orderBy: {
            sessionDate: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.tasbihSession.count({ where })
      ]);
      
      return {
        sessions,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get session history failed:', error);
      throw error;
    }
  }

  /**
   * Get tasbih statistics
   */
  async getStats(userId, period) {
    try {
      const now = new Date();
      let startDate;
      
      switch (period) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      
      const sessions = await prisma.tasbihSession.findMany({
        where: {
          userId,
          sessionDate: {
            gte: startDate
          }
        }
      });
      
      const totalSessions = sessions.length;
      const completedSessions = sessions.filter(s => s.isCompleted).length;
      const totalCount = sessions.reduce((sum, s) => sum + s.currentCount, 0);
      const averageCount = totalSessions > 0 ? Math.round(totalCount / totalSessions) : 0;
      
      // Most used tasbih names
      const tasbihCounts = {};
      sessions.forEach(session => {
        tasbihCounts[session.tasbihName] = (tasbihCounts[session.tasbihName] || 0) + 1;
      });
      
      const mostUsedTasbihs = Object.entries(tasbihCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));
      
      return {
        totalSessions,
        completedSessions,
        completionRate: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
        totalCount,
        averageCount,
        mostUsedTasbihs,
        period,
        startDate,
        endDate: now
      };
    } catch (error) {
      console.error('[ERROR] Get tasbih stats failed:', error);
      throw error;
    }
  }

  /**
   * Get popular tasbih names
   */
  async getPopularTasbihs(limit) {
    try {
      const sessions = await prisma.tasbihSession.groupBy({
        by: ['tasbihName'],
        _count: {
          tasbihName: true
        },
        orderBy: {
          _count: {
            tasbihName: 'desc'
          }
        },
        take: limit
      });
      
      return sessions.map(session => ({
        name: session.tasbihName,
        count: session._count.tasbihName
      }));
    } catch (error) {
      console.error('[ERROR] Get popular tasbihs failed:', error);
      throw error;
    }
  }

  /**
   * Get tasbih session by ID
   */
  async getSessionById(userId, sessionId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          id: sessionId,
          userId
        }
      });
      
      if (!session) {
        throw new ApiError(404, 'Tasbih session not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      return session;
    } catch (error) {
      console.error('[ERROR] Get session by ID failed:', error);
      throw error;
    }
  }

  /**
   * Delete tasbih session
   */
  async deleteSession(userId, sessionId) {
    try {
      const session = await prisma.tasbihSession.findFirst({
        where: {
          id: sessionId,
          userId
        }
      });
      
      if (!session) {
        throw new ApiError(404, 'Tasbih session not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      await prisma.tasbihSession.delete({
        where: { id: sessionId }
      });
      
      console.log('[TASBIH] Session deleted', userId, { sessionId });
    } catch (error) {
      console.error('[ERROR] Delete tasbih session failed:', error);
      throw error;
    }
  }

  /**
   * Get tasbih templates/presets
   */
  async getTemplates() {
    try {
      // Common Islamic dhikr with their traditional counts
      const templates = [
        {
          name: 'سُبْحَانَ اللهِ (Subhan Allah)',
          transliteration: 'Subhan Allah',
          translation: 'Glory be to Allah',
          targetCount: 33,
          category: 'Tasbih'
        },
        {
          name: 'الْحَمْدُ للهِ (Alhamdulillah)',
          transliteration: 'Alhamdulillah',
          translation: 'All praise is due to Allah',
          targetCount: 33,
          category: 'Tahmid'
        },
        {
          name: 'اللهُ أَكْبَرُ (Allahu Akbar)',
          transliteration: 'Allahu Akbar',
          translation: 'Allah is the Greatest',
          targetCount: 34,
          category: 'Takbir'
        },
        {
          name: 'لَا إِلَهَ إِلَّا اللهُ (La ilaha illa Allah)',
          transliteration: 'La ilaha illa Allah',
          translation: 'There is no god but Allah',
          targetCount: 100,
          category: 'Tahlil'
        },
        {
          name: 'أَسْتَغْفِرُ اللهَ (Astaghfirullah)',
          transliteration: 'Astaghfirullah',
          translation: 'I seek forgiveness from Allah',
          targetCount: 100,
          category: 'Istighfar'
        },
        {
          name: 'صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ (Salawat)',
          transliteration: 'Sallallahu alayhi wa sallam',
          translation: 'May Allah bless him and grant him peace',
          targetCount: 100,
          category: 'Salawat'
        },
        {
          name: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ (La hawla wa la quwwata illa billah)',
          transliteration: 'La hawla wa la quwwata illa billah',
          translation: 'There is no power except with Allah',
          targetCount: 100,
          category: 'Dhikr'
        }
      ];
      
      return templates;
    } catch (error) {
      console.error('[ERROR] Get tasbih templates failed:', error);
      throw error;
    }
  }

  /**
   * Get user's tasbih achievements
   */
  async getAchievements(userId) {
    try {
      const stats = await this.getStats(userId, 'year');
      const achievements = [];
      
      // Define achievement criteria
      const achievementCriteria = [
        {
          id: 'first_session',
          title: 'First Steps',
          description: 'Complete your first tasbih session',
          icon: '🌟',
          criteria: stats.completedSessions >= 1
        },
        {
          id: 'consistent_week',
          title: 'Weekly Warrior',
          description: 'Complete 7 tasbih sessions',
          icon: '📿',
          criteria: stats.completedSessions >= 7
        },
        {
          id: 'hundred_club',
          title: 'Hundred Club',
          description: 'Reach 100 total dhikr count',
          icon: '💯',
          criteria: stats.totalCount >= 100
        },
        {
          id: 'thousand_milestone',
          title: 'Thousand Milestone',
          description: 'Reach 1000 total dhikr count',
          icon: '🏆',
          criteria: stats.totalCount >= 1000
        },
        {
          id: 'perfect_month',
          title: 'Perfect Month',
          description: 'Complete 30 tasbih sessions',
          icon: '🌙',
          criteria: stats.completedSessions >= 30
        },
        {
          id: 'dedication_master',
          title: 'Dedication Master',
          description: 'Complete 100 tasbih sessions',
          icon: '👑',
          criteria: stats.completedSessions >= 100
        }
      ];
      
      achievementCriteria.forEach(achievement => {
        achievements.push({
          ...achievement,
          unlocked: achievement.criteria,
          unlockedAt: achievement.criteria ? new Date() : null
        });
      });
      
      return achievements;
    } catch (error) {
      console.error('[ERROR] Get tasbih achievements failed:', error);
      throw error;
    }
  }
}

module.exports = new TasbihService();