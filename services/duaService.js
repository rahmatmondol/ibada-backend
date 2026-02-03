const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');

const prisma = getPrismaClient();

/**
 * Dua Service
 * Handles all dua-related business logic
 */
class DuaService {
  /**
   * Get duas with pagination and filtering
   */
  async getDuas({ page, limit, category, search, userId }) {
    try {
      const where = {};
      
      if (category) {
        where.category = category;
      }
      
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { translation: { contains: search, mode: 'insensitive' } },
          { transliteration: { contains: search, mode: 'insensitive' } }
        ];
      }
      
      const [duas, totalCount] = await Promise.all([
        prisma.dua.findMany({
          where,
          orderBy: {
            readCount: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit,
          include: userId ? {
            userDuas: {
              where: { userId },
              select: {
                isFavorite: true,
                readCount: true
              }
            }
          } : false
        }),
        prisma.dua.count({ where })
      ]);
      
      // Format response to include user-specific data
      const formattedDuas = duas.map(dua => {
        const userDua = dua.userDuas?.[0];
        return {
          ...dua,
          isFavorite: userDua?.isFavorite || false,
          userReadCount: userDua?.readCount || 0,
          userDuas: undefined // Remove from response
        };
      });
      
      return {
        duas: formattedDuas,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get duas failed:', error);
      throw error;
    }
  }

  /**
   * Get a specific dua by ID
   */
  async getDuaById(duaId, userId) {
    try {
      const dua = await prisma.dua.findUnique({
        where: { id: duaId },
        include: userId ? {
          userDuas: {
            where: { userId },
            select: {
              isFavorite: true,
              readCount: true
            }
          }
        } : false
      });
      
      if (!dua) {
        throw new ApiError(404, 'Dua not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      // Increment global read count
      await prisma.dua.update({
        where: { id: duaId },
        data: {
          readCount: {
            increment: 1
          }
        }
      });
      
      const userDua = dua.userDuas?.[0];
      
      return {
        ...dua,
        isFavorite: userDua?.isFavorite || false,
        userReadCount: userDua?.readCount || 0,
        userDuas: undefined // Remove from response
      };
    } catch (error) {
      console.error('[ERROR] Get dua by ID failed:', error);
      throw error;
    }
  }

  /**
   * Get dua categories
   */
  async getCategories() {
    try {
      const categories = await prisma.dua.findMany({
        select: {
          category: true
        },
        where: {
          category: {
            not: null
          }
        },
        distinct: ['category']
      });
      
      return categories.map(c => c.category).filter(Boolean).sort();
    } catch (error) {
      console.error('[ERROR] Get dua categories failed:', error);
      throw error;
    }
  }

  /**
   * Add dua to favorites
   */
  async addToFavorites(userId, duaId) {
    try {
      // Check if dua exists
      const dua = await prisma.dua.findUnique({
        where: { id: duaId }
      });
      
      if (!dua) {
        throw new ApiError(404, 'Dua not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      const userDua = await prisma.userDua.upsert({
        where: {
          userId_duaId: {
            userId,
            duaId
          }
        },
        update: {
          isFavorite: true
        },
        create: {
          userId,
          duaId,
          isFavorite: true
        }
      });
      
      console.log('[DUA] Dua added to favorites', userId, { duaId });
      
      return userDua;
    } catch (error) {
      console.error('[ERROR] Add to favorites failed:', error);
      throw error;
    }
  }

  /**
   * Remove dua from favorites
   */
  async removeFromFavorites(userId, duaId) {
    try {
      await prisma.userDua.updateMany({
        where: {
          userId,
          duaId
        },
        data: {
          isFavorite: false
        }
      });
      
      console.log('[DUA] Dua removed from favorites', userId, { duaId });
    } catch (error) {
      console.error('[ERROR] Remove from favorites failed:', error);
      throw error;
    }
  }

  /**
   * Get user's favorite duas
   */
  async getFavorites(userId, { page, limit }) {
    try {
      const [userDuas, totalCount] = await Promise.all([
        prisma.userDua.findMany({
          where: {
            userId,
            isFavorite: true
          },
          include: {
            dua: true
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.userDua.count({
          where: {
            userId,
            isFavorite: true
          }
        })
      ]);
      
      const favorites = userDuas.map(userDua => ({
        ...userDua.dua,
        isFavorite: true,
        userReadCount: userDua.readCount,
        favoritedAt: userDua.createdAt
      }));
      
      return {
        duas: favorites,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get favorites failed:', error);
      throw error;
    }
  }

  /**
   * Mark dua as read
   */
  async markAsRead(userId, duaId) {
    try {
      await prisma.userDua.upsert({
        where: {
          userId_duaId: {
            userId,
            duaId
          }
        },
        update: {
          readCount: {
            increment: 1
          }
        },
        create: {
          userId,
          duaId,
          readCount: 1,
          isFavorite: false
        }
      });
      
      console.log('[DUA] Dua marked as read', userId, { duaId });
    } catch (error) {
      console.error('[ERROR] Mark as read failed:', error);
      throw error;
    }
  }

  /**
   * Get user's dua reading statistics
   */
  async getReadingStats(userId, period) {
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
      
      const [userDuas, totalFavorites] = await Promise.all([
        prisma.userDua.findMany({
          where: {
            userId,
            updatedAt: {
              gte: startDate
            }
          },
          include: {
            dua: {
              select: {
                category: true
              }
            }
          }
        }),
        prisma.userDua.count({
          where: {
            userId,
            isFavorite: true
          }
        })
      ]);
      
      const totalReads = userDuas.reduce((sum, userDua) => sum + userDua.readCount, 0);
      const uniqueDuas = new Set(userDuas.map(ud => ud.duaId)).size;
      
      // Category breakdown
      const categoryStats = {};
      userDuas.forEach(userDua => {
        const category = userDua.dua.category || 'Uncategorized';
        if (!categoryStats[category]) {
          categoryStats[category] = 0;
        }
        categoryStats[category] += userDua.readCount;
      });
      
      return {
        totalReads,
        uniqueDuas,
        totalFavorites,
        categoryBreakdown: categoryStats,
        period,
        startDate,
        endDate: now
      };
    } catch (error) {
      console.error('[ERROR] Get reading stats failed:', error);
      throw error;
    }
  }

  /**
   * Search duas
   */
  async searchDuas({ query, category, page, limit, userId }) {
    try {
      const where = {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { translation: { contains: query, mode: 'insensitive' } },
          { transliteration: { contains: query, mode: 'insensitive' } },
          { arabicText: { contains: query, mode: 'insensitive' } }
        ]
      };
      
      if (category) {
        where.category = category;
      }
      
      const [duas, totalCount] = await Promise.all([
        prisma.dua.findMany({
          where,
          orderBy: {
            readCount: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit,
          include: userId ? {
            userDuas: {
              where: { userId },
              select: {
                isFavorite: true,
                readCount: true
              }
            }
          } : false
        }),
        prisma.dua.count({ where })
      ]);
      
      const formattedDuas = duas.map(dua => {
        const userDua = dua.userDuas?.[0];
        return {
          ...dua,
          isFavorite: userDua?.isFavorite || false,
          userReadCount: userDua?.readCount || 0,
          userDuas: undefined
        };
      });
      
      return {
        duas: formattedDuas,
        query,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Search duas failed:', error);
      throw error;
    }
  }

  /**
   * Get random dua
   */
  async getRandomDua(category, userId) {
    try {
      const where = category ? { category } : {};
      
      // Get total count
      const totalCount = await prisma.dua.count({ where });
      
      if (totalCount === 0) {
        return null;
      }
      
      // Get random offset
      const randomOffset = Math.floor(Math.random() * totalCount);
      
      const dua = await prisma.dua.findFirst({
        where,
        skip: randomOffset,
        include: userId ? {
          userDuas: {
            where: { userId },
            select: {
              isFavorite: true,
              readCount: true
            }
          }
        } : false
      });
      
      if (!dua) {
        return null;
      }
      
      const userDua = dua.userDuas?.[0];
      
      return {
        ...dua,
        isFavorite: userDua?.isFavorite || false,
        userReadCount: userDua?.readCount || 0,
        userDuas: undefined
      };
    } catch (error) {
      console.error('[ERROR] Get random dua failed:', error);
      throw error;
    }
  }

  /**
   * Get daily dua (cached for 24 hours)
   */
  async getDailyDua(userId) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const cacheKey = `daily_dua:${today}`;
      
      // Try to get from cache
      let dailyDua = await redisUtils.get(cacheKey);
      
      if (!dailyDua) {
        // Get a random dua for today
        dailyDua = await this.getRandomDua(null, userId);
        
        if (dailyDua) {
          // Cache until end of day
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(0, 0, 0, 0);
          const secondsUntilTomorrow = Math.floor((tomorrow - new Date()) / 1000);
          
          await redisUtils.set(cacheKey, dailyDua, secondsUntilTomorrow);
        }
      }
      
      return dailyDua;
    } catch (error) {
      console.error('[ERROR] Get daily dua failed:', error);
      throw error;
    }
  }
}

module.exports = new DuaService();