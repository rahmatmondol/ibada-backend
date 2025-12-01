const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');
const { generateImageUrl, generateAudioUrl } = require('../middleware/upload');

const prisma = getPrismaClient();

/**
 * Service for handling Amol-related operations
 */
class AmolService {
  /**
   * Get all Amols with pagination and filtering
   */
  async getAmols({ page, limit, category, type, search, status, userId }) {
    try {
      const where = {};

      if (category) {
        where.categoryId = category;
      }

      if (type) {
        where.type = type;
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      if (status) {
        where.status = status;
      }

      const amols = await prisma.amol.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true
            }
          },
          _count: {
            select: {
              userAmols: true
            }
          },
          ...(userId && {
            wishlistItems: {
              where: {
                userId: userId
              },
              select: {
                id: true
              }
            }
          })
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      const total = await prisma.amol.count({ where });

      return {
        amols: amols.map(amol => ({
          ...amol,
          imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl) : null,
          participantCount: amol._count.userAmols,
          inWishlist: userId ? amol.wishlistItems?.length > 0 : false,
          wishlistItems: undefined // Remove from response
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch Amols', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get Amol by ID
   */
  async getAmolById(amolId, userId = null) {
    try {
      const amol = await prisma.amol.findUnique({
        where: { id: amolId },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true
            }
          },
          _count: {
            select: {
              userAmols: true
            }
          },
          ...(userId && {
            wishlistItems: {
              where: {
                userId: userId
              },
              select: {
                id: true
              }
            }
          }),
          juzSelections: {
            select: {
              id: true,
              juzNumber: true
            }
          }
        }
      });

      if (!amol) {
        throw new ApiError(404, 'Amol not found', ErrorCodes.NOT_FOUND);
      }

      // Get related Amols from the same category
      const relatedAmols = await prisma.amol.findMany({
        where: {
          categoryId: amol.categoryId,
          id: { not: amolId }, // Exclude the current Amol
          isActive: true
        },
        select: {
          id: true,
          title: true,
          description: true,
          imageUrl: true,
          rewardPoints: true,
          _count: {
            select: {
              userAmols: true
            }
          },
          ...(userId && {
            wishlistItems: {
              where: {
                userId: userId
              },
              select: {
                id: true
              }
            }
          })
        },
        take: 5, // Limit to 5 related Amols
        orderBy: {
          createdAt: 'desc'
        }
      });

      const hasQuran = (amol.juzSelections && amol.juzSelections.length > 0) || (amol.quranSelections && amol.quranSelections.length > 0);
      let juzs = undefined;
      if (hasQuran) {
        juzs = await prisma.quranJuz.findMany({
          orderBy: { number: 'asc' },
          select: {
            id: true,
            number: true,
            name: true,
            surahCount: true,
            startSurahNumber: true,
            startAyahNumber: true,
            endSurahNumber: true,
            endAyahNumber: true
          }
        });
      }

      return {
        ...amol,
        imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl) : null,
        participantCount: amol._count.userAmols,
        inWishlist: userId ? amol.wishlistItems?.length > 0 : false,
        wishlistItems: undefined,
        juzs: juzs ?? null,
        relatedAmols: relatedAmols.map(relatedAmol => ({
          ...relatedAmol,
          imageUrl: relatedAmol.imageUrl ? generateImageUrl(relatedAmol.imageUrl) : null,
          participantCount: relatedAmol._count.userAmols,
          inWishlist: userId ? relatedAmol.wishlistItems?.length > 0 : false,
          wishlistItems: undefined
        })),
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to fetch Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  //getSurahByJuz
  async getSurahByJuz(number, userId = null) {
    try {
      const juzNumber = parseInt(number);
      const juz = await prisma.quranJuz.findUnique({
        where: { number: juzNumber },
        select: {
          id: true,
          number: true,
          name: true,
          surahCount: true,
          startSurahNumber: true,
          startAyahNumber: true,
          endSurahNumber: true,
          endAyahNumber: true
        }
      });

      const ayahs = await prisma.quranAyah.findMany({
        where: { juz: juzNumber },
        select: { surahNumber: true },
        distinct: ['surahNumber']
      });
      const surahNumbers = ayahs.map(a => a.surahNumber);

      const surahs = surahNumbers.length > 0 ? await prisma.quranSurah.findMany({
        where: { number: { in: surahNumbers } },
        orderBy: { number: 'asc' },
        select: {
          id: true,
          number: true,
          name: true,
          englishName: true,
          englishNameTranslation: true,
          numberOfAyahs: true
        }
      }) : [];

      // Calculate completion status if userId provided
      let surahCompletionMap = {};
      let juzCompletedAyahs = 0;
      let juzTotalAyahs = await prisma.quranAyah.count({ where: { juz: juzNumber } });

      if (userId) {
        // Fetch all completed ayahs for this user in this Juz
        const completedInJuz = await prisma.userQuranProgress.findMany({
          where: {
            userId,
            surahNumber: { in: surahNumbers },
            isCompleted: true
          },
          select: {
            surahNumber: true,
            ayahNumber: true
          }
        });

        // Map completion to Surahs
        // We need to filter completed ayahs that are actually in this Juz (some Surahs span multiple Juzs)
        // But userQuranProgress doesn't have juz info.
        // We can check against the 'ayahs' list we fetched earlier which has surahNumber.
        // Ideally we need ayahNumber (numberInSurah) for accurate check.
        // The 'ayahs' variable above only selected 'surahNumber'. Let's enhance it.
        
        // Refetch ayahs with numberInSurah to accurately filter completion within this Juz
        const ayahsInJuz = await prisma.quranAyah.findMany({
          where: { juz: juzNumber },
          select: { surahNumber: true, numberInSurah: true }
        });
        
        const juzAyahSet = new Set(ayahsInJuz.map(a => `${a.surahNumber}:${a.numberInSurah}`));
        
        completedInJuz.forEach(p => {
          if (juzAyahSet.has(`${p.surahNumber}:${p.ayahNumber}`)) {
            juzCompletedAyahs++;
            if (!surahCompletionMap[p.surahNumber]) surahCompletionMap[p.surahNumber] = 0;
            surahCompletionMap[p.surahNumber]++;
          }
        });
      }

      const surahsWithProgress = surahs.map(s => {
        return {
          ...s,
          totalAyahsInJuz: 0, // Placeholder
          completedAyahsInJuz: surahCompletionMap[s.number] || 0,
          isCompleted: false, // Placeholder
          percentage: 0 // Placeholder
        };
      });
      
      // Populate totalAyahsInJuz
      const ayahsInJuz = await prisma.quranAyah.findMany({
        where: { juz: juzNumber },
        select: { surahNumber: true }
      });
      
      const surahAyahCounts = {};
      ayahsInJuz.forEach(a => {
        if (!surahAyahCounts[a.surahNumber]) surahAyahCounts[a.surahNumber] = 0;
        surahAyahCounts[a.surahNumber]++;
      });
      
      const finalSurahs = surahsWithProgress.map(s => {
        const total = surahAyahCounts[s.number] || s.numberOfAyahs; // Fallback to total if mismatch
        const completed = s.completedAyahsInJuz;
        return {
          ...s,
          numberOfAyahs: s.numberOfAyahs, // Keep original total
          totalAyahsInJuz: total,
          completedAyahsInJuz: completed,
          isCompleted: completed >= total && total > 0,
          percentage: total > 0 ? Math.round((completed / total) * 100) : 0
        };
      });

      return {
        juz: {
          ...(juz || { number: juzNumber, name: `Juz ${juzNumber}` }),
          totalAyahs: juzTotalAyahs,
          completedAyahs: juzCompletedAyahs,
          isCompleted: juzCompletedAyahs >= juzTotalAyahs && juzTotalAyahs > 0,
          percentage: juzTotalAyahs > 0 ? Math.round((juzCompletedAyahs / juzTotalAyahs) * 100) : 0
        },
        surahs: finalSurahs
      };

    } catch (error) {
      throw new ApiError(500, 'Failed to fetch Surah', ErrorCodes.DATABASE_ERROR);
    }
  }

  async getAyahsBySurah(number, userId = null) {
    try {
      const surahNumber = parseInt(number);
      const surah = await prisma.quranSurah.findUnique({
        where: { number: surahNumber },
        select: {
          id: true,
          number: true,
          name: true,
          englishName: true,
          englishNameTranslation: true,
          revelationType: true,
          numberOfAyahs: true,
          totalPoints: true,
          hadith: true
        }
      });

      if (!surah) {
        throw new ApiError(404, 'Surah not found', ErrorCodes.NOT_FOUND);
      }

      const ayahs = await prisma.quranAyah.findMany({
        where: { surahNumber: surahNumber },
        orderBy: { numberInSurah: 'asc' },
        select: {
          id: true,
          number: true,
          text: true,
          numberInSurah: true,
          juz: true,
          manzil: true,
          page: true,
          ruku: true,
          hizbQuarter: true,
          sajda: true,
          audioUrl: true,
          translations: true,
          point: true
        }
      });

      let userProgress = [];
      if (userId) {
        userProgress = await prisma.userQuranProgress.findMany({
          where: {
            userId,
            surahNumber,
            isCompleted: true
          },
          select: {
            ayahNumber: true,
            isCompleted: true
          }
        });
      }

      const progressMap = new Map(userProgress.map(p => [p.ayahNumber, p.isCompleted]));
      const completedCount = userProgress.filter(p => p.isCompleted).length;

      return {
        surah: {
          ...surah,
          completedAyahs: completedCount,
          isCompleted: completedCount === surah.numberOfAyahs,
          percentage: surah.numberOfAyahs > 0 ? Math.round((completedCount / surah.numberOfAyahs) * 100) : 0
        },
        ayahs: ayahs.map(ayah => ({
          ...ayah,
          audioUrl: ayah.audioUrl ?? null,
          translations: ayah.translations ? JSON.parse(ayah.translations) : null,
          isCompleted: progressMap.get(ayah.numberInSurah) || false
        }))
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to fetch Ayahs', ErrorCodes.DATABASE_ERROR);
    }
  }

  async toggleAyahCompletion(userId, surahNumber, ayahNumber) {
    try {
      // Check if ayah exists
      const ayah = await prisma.quranAyah.findUnique({
        where: { surahNumber_numberInSurah: { surahNumber, numberInSurah: ayahNumber } }
      });

      if (!ayah) {
        throw new ApiError(404, 'Ayah not found', ErrorCodes.NOT_FOUND);
      }

      // Check current status
      const existingProgress = await prisma.userQuranProgress.findUnique({
        where: { userId_surahNumber_ayahNumber: { userId, surahNumber, ayahNumber } }
      });

      let isCompleted = false;
      let pointsChange = 0;

      if (existingProgress) {
        // Toggle status
        isCompleted = !existingProgress.isCompleted;
        await prisma.userQuranProgress.update({
          where: { id: existingProgress.id },
          data: {
            isCompleted,
            completedAt: isCompleted ? new Date() : null
          }
        });
        // If uncompleting, subtract points; if completing, add points
        // But wait, we should only add points if it wasn't completed before?
        // Logic: 
        // - If changing false -> true: add points
        // - If changing true -> false: subtract points
        pointsChange = isCompleted ? (ayah.point || 0) : -(ayah.point || 0);
      } else {
        // Create new progress entry as completed
        isCompleted = true;
        await prisma.userQuranProgress.create({
          data: {
            userId,
            surahNumber,
            ayahNumber,
            isCompleted,
            completedAt: new Date()
          }
        });
        pointsChange = ayah.point || 0;
      }

      // Update user total points
      if (pointsChange !== 0) {
        await prisma.user.update({
          where: { id: userId },
          data: { totalPoints: { increment: pointsChange } }
        });
      }

      // Recalculate Amol progress if applicable
      // Check if this surah/juz is part of any active user Amols
      // This is complex because Amols can be structured in many ways. 
      // For now, we just update the global points. Amol specific progress might need a trigger or separate check.
      // User request: "check the other amol complete system" -> implies integration.
      // If we have `UserAmol` tracking progress, we might need to update it.
      // But `UserAmol` structure (currentProgress, etc) depends on how it's defined (targetCount).
      // If Amol type is 'QURAN_READING' and target is points/ayahs, we should update it.
      
      // Find active UserAmols that might be related (e.g. type=QURAN)
      // Assuming we have a way to link Amol to Quran progress. 
      // Since we don't have explicit linking yet, we'll stick to global Quran progress for now.

      return { surahNumber, ayahNumber, isCompleted, pointsEarned: isCompleted ? (ayah.point || 0) : 0 };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to toggle ayah completion', ErrorCodes.DATABASE_ERROR);
    }
  }

  async getUserQuranProgress(userId) {
    try {
      const progress = await prisma.userQuranProgress.findMany({
        where: { userId, isCompleted: true }
      });

      // Group by Surah
      const surahProgress = {};
      progress.forEach(p => {
        if (!surahProgress[p.surahNumber]) surahProgress[p.surahNumber] = 0;
        surahProgress[p.surahNumber]++;
      });

      // Fetch all Surahs to calculate percentages
      const allSurahs = await prisma.quranSurah.findMany({
        select: { number: true, numberOfAyahs: true }
      });

      const surahCompletion = allSurahs.map(s => ({
        number: s.number,
        totalAyahs: s.numberOfAyahs,
        completedAyahs: surahProgress[s.number] || 0,
        percentage: Math.round(((surahProgress[s.number] || 0) / s.numberOfAyahs) * 100)
      }));

      // Calculate Juz progress (approximate based on ayah mapping)
      // Ideally we need ayah->juz mapping. We can fetch all ayahs or aggregate from DB.
      // A raw query might be faster, but let's do it in JS for flexibility or fetch ayah-juz map.
      // For now, just Surah completion is requested explicitly.
      // "in the juz show accourding the persantage"
      // We need to know which ayahs belong to which Juz.
      // Let's do a grouped count from QuranAyah to get total ayahs per juz
      
      const ayahsPerJuz = await prisma.quranAyah.groupBy({
        by: ['juz'],
        _count: { id: true }
      });
      
      // Get completed ayahs per juz
      // We need to join userProgress with QuranAyah to get the juz.
      // Since we can't join easily on this structure in one go without raw query,
      // let's fetch the completed ayahs with their juz.
      
      // Actually, UserQuranProgress only has surahNumber/ayahNumber.
      // We need to know the Juz for these.
      // If we have many completions, fetching all might be heavy.
      // Alternative: Store juzNumber in UserQuranProgress? No, violates normalization.
      // Let's use a raw query or fetch ayahs for the completed ones.
      
      // Optimized: Fetch all ayah-juz mappings once (static data, cacheable) or just for completed ones.
      // Let's fetch all completed ayahs' juz info.
      
      const completedAyahDetails = await prisma.quranAyah.findMany({
        where: {
          OR: progress.map(p => ({ surahNumber: p.surahNumber, numberInSurah: p.ayahNumber }))
        },
        select: { juz: true }
      });
      
      const juzProgress = {};
      completedAyahDetails.forEach(a => {
        if (a.juz) {
          if (!juzProgress[a.juz]) juzProgress[a.juz] = 0;
          juzProgress[a.juz]++;
        }
      });
      
      const juzCompletion = ayahsPerJuz.map(j => ({
        juz: j.juz,
        totalAyahs: j._count.id,
        completedAyahs: juzProgress[j.juz] || 0,
        percentage: j._count.id > 0 ? Math.round(((juzProgress[j.juz] || 0) / j._count.id) * 100) : 0
      })).sort((a, b) => a.juz - b.juz);

      return {
        surahs: surahCompletion,
        juzs: juzCompletion,
        totalCompletedAyahs: progress.length
      };

    } catch (error) {
      throw new ApiError(500, 'Failed to fetch Quran progress', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create new Amol
   */
  async createAmol(amolData) {
    try {
      const amol = await prisma.amol.create({
        data: amolData,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true
            }
          }
        }
      });

      return {
        ...amol,
        imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl) : null
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to create Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Update Amol
   */
  async updateAmol(amolId, updateData) {
    try {
      const { categoryId, type, difficulty, ...data } = updateData;

      // Parse integer fields
      if (data.rewardPoints) data.rewardPoints = parseInt(data.rewardPoints);
      if (data.targetCount) data.targetCount = parseInt(data.targetCount);

      const updatePayload = {
        ...data,
        ...(type && { amolType: type }),
        ...(categoryId && {
          category: {
            connect: { id: categoryId }
          }
        })
      };

      const amol = await prisma.amol.update({
        where: { id: amolId },
        data: updatePayload,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true
            }
          }
        }
      });

      return {
        ...amol,
        imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl) : null
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to update Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Delete Amol
   */
  async deleteAmol(amolId) {
    try {
      // Check if Amol has active participants
      const participantCount = await prisma.userAmol.count({
        where: {
          amolId,
          isCompleted: false
        }
      });

      if (participantCount > 0) {
        throw new ApiError(400, 'Cannot delete Amol with active participants', ErrorCodes.VALIDATION_ERROR);
      }

      await prisma.amol.delete({
        where: { id: amolId }
      });

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to delete Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get all categories
   */
  async getCategories() {
    try {
      // const cacheKey = cacheKeys.amolCategories();
      // const cached = await redisUtils.get(cacheKey);

      // if (cached) {
      //   return cached;
      // }

      const categories = await prisma.amolCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' }
      });

      // await redisUtils.set(cacheKey, categories, 3600); // Cache for 1 hour
      return categories;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw new ApiError(500, 'Failed to fetch categories', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get category by ID
   */
  async getCategory(id) {
    try {
      const category = await prisma.amolCategory.findUnique({
        where: { id }
      });
      return category;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch category', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create new category
   */
  async createCategory(categoryData) {
    try {
      const category = await prisma.amolCategory.create({
        data: categoryData
      });
      return category;
    } catch (error) {
      throw new ApiError(500, 'Failed to create category', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Update category
   */
  async updateCategory(categoryId, updateData) {
    try {
      const category = await prisma.amolCategory.update({
        where: { id: categoryId },
        data: updateData
      });
      return category;
    } catch (error) {
      throw new ApiError(500, 'Failed to update category', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Delete category
   */
  async deleteCategory(categoryId) {
    try {
      // Check if category exists
      const existingCategory = await prisma.amolCategory.findUnique({
        where: { id: categoryId }
      });

      if (!existingCategory) {
        throw new ApiError(404, 'Category not found', ErrorCodes.NOT_FOUND);
      }

      // Check if category has associated Amols
      const amolCount = await prisma.amol.count({
        where: { categoryId }
      });

      if (amolCount > 0) {
        throw new ApiError(400, 'Cannot delete category with associated Amols', ErrorCodes.VALIDATION_ERROR);
      }

      await prisma.amolCategory.delete({
        where: { id: categoryId }
      });

      // clear category cache
      await redisUtils.del(cacheKeys.amolCategories());

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to delete category', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get available Amols for user (not joined)
   */
  async getAvailableAmols({ category, type, search, userId }) {
    try {
      const where = {
        isActive: true,
      };

      if (category) {
        where.categoryId = category;
      }

      if (type) {
        where.type = type;
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      const amols = await prisma.amol.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true
            }
          },
          _count: {
            select: {
              userAmols: true
            }
          },
          ...(userId && {
            wishlistItems: {
              where: {
                userId: userId
              },
              select: {
                id: true
              }
            }
          })
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      // Add inWishlist field and participantCount
      const amolsWithWishlist = amols.map(amol => {
        const { wishlistItems, _count, ...amolData } = amol;
        return {
          ...amolData,
          participantCount: _count.userAmols,
          inWishlist: userId ? (wishlistItems && wishlistItems.length > 0) : false
        };
      });

      return amolsWithWishlist;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch available Amols', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Join an Amol
   */
  async joinAmol(userId, amolId, scheduleData) {
    try {
      // Check if Amol exists and is active
      const amol = await prisma.amol.findUnique({
        where: { id: amolId }
      });

      if (!amol) {
        throw new ApiError(404, 'Amol not found', ErrorCodes.NOT_FOUND);
      }

      if (amol.isActive !== true) {
        throw new ApiError(400, 'Amol is not active', ErrorCodes.VALIDATION_ERROR);
      }

      // Check if user already joined
      const existingParticipation = await prisma.userAmol.findFirst({
        where: {
          userId,
          amolId
        }
      });

      if (existingParticipation) {
        throw new ApiError(400, 'User already joined this Amol', ErrorCodes.VALIDATION_ERROR);
      }

      // Create user participation
      const userAmol = await prisma.userAmol.create({
        data: {
          userId,
          amolId,
          startedAt: new Date(),
          isCompleted: false,
          currentProgress: 0
        },
        include: {
          amol: {
            include: {
              category: true
            }
          }
        }
      });

      // Create schedule if provided
      if (scheduleData) {
        await this.setAmolSchedule(userId, userAmol.id, scheduleData);
      }

      return userAmol;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to join Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get user's Amols
   */
  async getUserAmols(userId, { status, page, limit }) {
    try {
      const where = { userId };

      if (status === 'completed') {
        where.isCompleted = true;
      } else if (status === 'active') {
        where.isCompleted = false;
      }

      const userAmols = await prisma.userAmol.findMany({
        where,
        include: {
          amol: {
            include: {
              category: true
            }
          },
          schedules: true,
          reminders: {
            where: {
              reminderTime: {
                gte: new Date()
              },
              isCompleted: false
            },
            orderBy: {
              reminderTime: 'asc'
            },
          }
        },
        orderBy: {
          startedAt: 'desc'
        }
      });

      const total = await prisma.userAmol.count({ where });

      return {
        userAmols: userAmols.map(userAmol => ({
          ...userAmol,
          amol: {
            ...userAmol.amol,
            imageUrl: userAmol.amol.imageUrl ? generateImageUrl(userAmol.amol.imageUrl) : null
          }
        })),
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch user Amols', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Mark Amol completion
   */
  async markCompletion(userId, userAmolId, completionData) {
    try {
      const userAmol = await prisma.userAmol.findFirst({
        where: {
          id: userAmolId,
          userId
        },
        include: {
          amol: true
        }
      });

      if (!userAmol) {
        throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
      }

      if (userAmol.isCompleted) {
        throw new ApiError(400, 'Amol already completed', ErrorCodes.VALIDATION_ERROR);
      }

      // Calculate new progress
      let newProgress = userAmol.currentProgress;
      if (completionData.incrementProgress) {
        newProgress = Math.min(100, userAmol.currentProgress + completionData.incrementProgress);
      } else if (completionData.setProgress !== undefined) {
        newProgress = Math.min(100, Math.max(0, completionData.setProgress));
      }

      const isCompleted = newProgress >= 100;

      // Update user Amol
      const updatedUserAmol = await prisma.userAmol.update({
        where: { id: userAmolId },
        data: {
          currentProgress: newProgress,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
          lastActivityAt: new Date()
        },
        include: {
          amol: {
            include: {
              category: true
            }
          }
        }
      });

      // Log completion activity
      await prisma.userAmolActivity.create({
        data: {
          userAmolId,
          activityType: isCompleted ? 'completed' : 'progress_update',
          description: completionData.notes || `Progress updated to ${newProgress}%`,
          progressBefore: userAmol.currentProgress,
          progressAfter: newProgress
        }
      });

      return updatedUserAmol;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to mark completion', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get Amol progress for user
   */
  async getAmolProgress(userId, userAmolId) {
    try {
      const userAmol = await prisma.userAmol.findFirst({
        where: {
          id: userAmolId,
          userId
        },
        include: {
          amol: {
            include: {
              category: true
            }
          },
          prayerCompletions: {
            orderBy: {
              createdAt: 'desc'
            },
            take: 10
          },
          schedules: true,
          reminders: {
            where: {
              reminderTime: {
                gte: new Date()
              },
              isCompleted: false
            },
            orderBy: {
              reminderTime: 'asc'
            },
            take: 5
          }
        }
      });

      if (!userAmol) {
        throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
      }

      return {
        ...userAmol,
        amol: {
          ...userAmol.amol,
          imageUrl: userAmol.amol.imageUrl ? generateImageUrl(userAmol.amol.imageUrl) : null
        }
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to get Amol progress', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Leave an Amol
   */
  async leaveAmol(userId, userAmolId) {
    try {
      const userAmol = await prisma.userAmol.findFirst({
        where: {
          id: userAmolId,
          userId
        }
      });

      if (!userAmol) {
        throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
      }

      // Delete associated data
      await prisma.userAmolReminder.deleteMany({
        where: { userAmolId }
      });

      await prisma.userAmolSchedule.deleteMany({
        where: { userAmolId }
      });

      await prisma.userAmolActivity.deleteMany({
        where: { userAmolId }
      });

      // Delete user participation
      await prisma.userAmol.delete({
        where: { id: userAmolId }
      });

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to leave Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create or update schedule for user Amol
   */
  /**
   * Set Amol schedule for a user
   */
  async setAmolSchedule(userId, userAmolId, scheduleData) {
    try {
      // Verify user owns this UserAmol
      const userAmol = await prisma.userAmol.findFirst({
        where: {
          id: userAmolId,
          userId
        }
      });

      if (!userAmol) {
        throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
      }

      const { scheduleType, startTime, endTime, dayOfWeek, reminderTimes, timezone } = scheduleData;

      // Validate schedule data
      if (!['daily', 'weekly'].includes(scheduleType)) {
        throw new ApiError(400, 'Invalid schedule type', ErrorCodes.VALIDATION_ERROR);
      }

      // Check if schedule already exists for this user and amol
      const existingSchedule = await prisma.schedule.findFirst({
        where: {
          userId,
          userAmolId
        }
      });

      let schedule;
      if (existingSchedule) {
        // Update existing schedule
        schedule = await prisma.schedule.update({
          where: { id: existingSchedule.id },
          data: {
            scheduleType,
            startTime,
            endTime,
            dayOfWeek: scheduleType === 'weekly' ? dayOfWeek : null,
            timezone,
            isActive: true
          }
        });
      } else {
        // Create new schedule
        schedule = await prisma.schedule.create({
          data: {
            userId,
            userAmolId,
            scheduleType,
            startTime,
            endTime,
            dayOfWeek: scheduleType === 'weekly' ? dayOfWeek : null,
            timezone,
            isActive: true
          }
        });
      }

      // Create reminder entries for the next 7 days (only if reminderTimes provided)
      if (reminderTimes && reminderTimes.length > 0) {
        await this.createUpcomingReminders(schedule.id, reminderTimes);
      }

      return schedule;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to set Amol schedule', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get user's Amol schedule
   */
  async getAmolSchedule(userId, userAmolId) {
    try {
      const schedule = await prisma.schedule.findFirst({
        where: {
          userId,
          userAmolId
        }
      });

      if (!schedule) {
        throw new ApiError(404, 'Schedule not found', ErrorCodes.NOT_FOUND);
      }

      return {
        ...schedule,
        reminderTimes: JSON.parse(schedule.reminderTimes)
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to get Amol schedule', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Delete user's Amol schedule
   */
  async deleteAmolSchedule(userId, userAmolId) {
    try {
      const schedule = await prisma.schedule.findFirst({
        where: {
          userId,
          userAmolId
        }
      });

      if (!schedule) {
        throw new ApiError(404, 'Schedule not found', ErrorCodes.NOT_FOUND);
      }

      // Delete associated reminders
      await prisma.userAmolReminder.deleteMany({
        where: { userAmolId }
      });

      // Delete schedule
      await prisma.schedule.delete({
        where: { id: schedule.id }
      });

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to delete Amol schedule', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create upcoming reminders for a schedule
   */
  async createUpcomingReminders(scheduleId, reminderTimes) {
    try {
      const schedule = await prisma.userAmolSchedule.findUnique({
        where: { id: scheduleId },
        include: { userAmol: true }
      });

      if (!schedule) return;

      const today = new Date();
      const reminders = [];

      // Create reminders for the next 7 days
      for (let i = 0; i < 7; i++) {
        const reminderDate = new Date(today);
        reminderDate.setDate(today.getDate() + i);

        for (const timeStr of reminderTimes) {
          const [hours, minutes] = timeStr.split(':').map(Number);
          const reminderDateTime = new Date(reminderDate);
          reminderDateTime.setHours(hours, minutes, 0, 0);

          // Only create future reminders
          if (reminderDateTime > new Date()) {
            reminders.push({
              userAmolId: schedule.userAmolId,
              reminderTime: reminderDateTime,
              reminderType: schedule.scheduleType,
              isCompleted: false
            });
          }
        }
      }

      if (reminders.length > 0) {
        await prisma.userAmolReminder.createMany({
          data: reminders,
          skipDuplicates: true
        });
      }
    } catch (error) {
      console.error('Failed to create upcoming reminders:', error);
    }
  }

  /**
   * Get user's upcoming reminders
   */
  async getUserReminders(userId, { limit = 20 } = {}) {
    try {
      const reminders = await prisma.userAmolReminder.findMany({
        where: {
          userAmol: {
            userId
          },
          reminderTime: {
            gte: new Date()
          },
          isCompleted: false
        },
        orderBy: {
          reminderTime: 'asc'
        },
        take: limit,
        include: {
          userAmol: {
            include: {
              amol: {
                include: {
                  category: true
                }
              }
            }
          }
        }
      });

      return reminders;
    } catch (error) {
      throw new ApiError(500, 'Failed to get user reminders', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Mark reminder as completed
   */
  async completeReminder(userId, reminderId) {
    const reminder = await prisma.userAmolReminder.findFirst({
      where: {
        id: reminderId,
        userAmol: {
          userId: userId
        }
      }
    });

    if (!reminder) {
      throw new ApiError(404, 'Reminder not found');
    }

    return await prisma.userAmolReminder.update({
      where: { id: reminderId },
      data: {
        isCompleted: true,
        completedAt: new Date()
      },
      include: {
        userAmol: {
          include: {
            amol: true
          }
        }
      }
    });
  }

  /**
   * Add Amol to wishlist
   */
  async addToWishlist(userId, amolId, data = {}) {
    // Check if Amol exists
    const amol = await prisma.amol.findUnique({
      where: { id: amolId }
    });

    if (!amol) {
      throw new ApiError(404, 'Amol not found');
    }

    // Check if already in wishlist
    const existingWishlistItem = await prisma.userAmolWishlist.findFirst({
      where: {
        userId: userId,
        amolId: amolId
      }
    });

    if (existingWishlistItem) {
      throw new ApiError(400, 'Amol already in wishlist');
    }

    return await prisma.userAmolWishlist.create({
      data: {
        userId: userId,
        amolId: amolId,
        notes: data.notes || null,
        priority: data.priority || 'medium'
      },
      include: {
        amol: {
          include: {
            category: true
          }
        }
      }
    });
  }

  /**
   * Get user's wishlist
   */
  async getUserWishlist(userId, options = {}) {
    const { page = 1, limit = 20, priority } = options;
    const skip = (page - 1) * limit;

    const where = {
      userId: userId
    };

    if (priority) {
      where.priority = priority;
    }

    const [wishlistItems, total] = await Promise.all([
      prisma.userAmolWishlist.findMany({
        where,
        include: {
          amol: {
            include: {
              category: true
            }
          }
        },
        orderBy: [
          { priority: 'desc' },
          { addedAt: 'desc' }
        ],
        skip,
        take: limit
      }),
      prisma.userAmolWishlist.count({ where })
    ]);

    return {
      items: wishlistItems,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update wishlist item
   */
  async updateWishlistItem(userId, wishlistItemId, data) {
    const wishlistItem = await prisma.userAmolWishlist.findFirst({
      where: {
        id: wishlistItemId,
        userId: userId
      }
    });

    if (!wishlistItem) {
      throw new ApiError(404, 'Wishlist item not found');
    }

    return await prisma.userAmolWishlist.update({
      where: { id: wishlistItemId },
      data: {
        notes: data.notes !== undefined ? data.notes : wishlistItem.notes,
        priority: data.priority || wishlistItem.priority
      },
      include: {
        amol: {
          include: {
            category: true
          }
        }
      }
    });
  }

  /**
   * Remove from wishlist
   */
  async removeFromWishlist(userId, wishlistItemId) {
    const wishlistItem = await prisma.userAmolWishlist.findFirst({
      where: {
        id: wishlistItemId,
        userId: userId
      }
    });

    if (!wishlistItem) {
      throw new ApiError(404, 'Wishlist item not found');
    }

    await prisma.userAmolWishlist.delete({
      where: { id: wishlistItemId }
    });

    return { success: true };
  }

  /**
   * Get user's prayer times for today
   */
  async getUserPrayerTimes(userId, options = {}) {
    const { date = new Date().toISOString().split('T')[0] } = options;

    // Get user's location from profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        locationCity: true,
        locationCountry: true,
        timezone: true
      }
    });

    if (!user || !user.locationCity || !user.locationCountry) {
      throw new ApiError(400, 'User location not set. Please update your profile with city and country information.');
    }

    // Use the existing prayer service to get prayer times
    const prayerService = require('./prayerService');

    // For now, we'll use a geocoding approach or default coordinates based on city/country
    // This is a simplified approach - in production you'd want to geocode the city/country
    const prayerTimes = await prayerService.getPrayerTimes({
      city: user.locationCity,
      country: user.locationCountry,
      date,
      method: 'MWL',
      userId,
      timezone: user.timezone
    });

    return prayerTimes;
  }

  /**
   * Get current prayer information
   */
  async getCurrentPrayer(userId) {
    const prayerTimes = await this.getUserPrayerTimes(userId);
    const now = new Date();

    const prayers = [
      { name: 'FAJR', time: prayerTimes.fajrTime },
      { name: 'DHUHR', time: prayerTimes.dhuhrTime },
      { name: 'ASR', time: prayerTimes.asrTime },
      { name: 'MAGHRIB', time: prayerTimes.maghribTime },
      { name: 'ISHA', time: prayerTimes.ishaTime }
    ];

    let currentPrayer = null;
    let nextPrayer = null;

    for (let i = 0; i < prayers.length; i++) {
      const prayer = prayers[i];
      const prayerTime = new Date(prayer.time);

      if (now >= prayerTime) {
        currentPrayer = prayer;
      } else {
        nextPrayer = prayer;
        break;
      }
    }

    // If no next prayer found, it means we're past Isha, so next prayer is Fajr tomorrow
    if (!nextPrayer) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowPrayerTimes = await this.getUserPrayerTimes(userId, {
        date: tomorrow.toISOString().split('T')[0]
      });
      nextPrayer = { name: 'FAJR', time: tomorrowPrayerTimes.fajrTime };
    }

    // Check if user has completed current prayer
    let isCompleted = false;
    if (currentPrayer) {
      const prayerLog = await prisma.prayerLog.findFirst({
        where: {
          userId,
          prayerName: currentPrayer.name,
          prayerDate: {
            gte: new Date(now.toISOString().split('T')[0]),
            lt: new Date(new Date(now.toISOString().split('T')[0]).getTime() + 24 * 60 * 60 * 1000)
          }
        }
      });
      isCompleted = !!prayerLog;
    }

    return {
      currentPrayer,
      nextPrayer,
      isCompleted,
      prayerTimes,
      currentTime: now
    };
  }

  /**
   * Create an Amol group
   */
  async createAmolGroup(userId, amolId, data) {
    // Check if Amol exists
    const amol = await prisma.amol.findUnique({
      where: { id: amolId }
    });

    if (!amol) {
      throw new ApiError(404, 'Amol not found');
    }

    // Check if user is participating in this Amol
    const userAmol = await prisma.userAmol.findFirst({
      where: {
        userId,
        amolId
      }
    });

    if (!userAmol) {
      throw new ApiError(400, 'You must be participating in this Amol to create a group');
    }

    const group = await prisma.amolGroup.create({
      data: {
        name: data.name,
        description: data.description,
        amolId,
        createdBy: userId,
        targetCount: amol.targetCount, // Use the Amol's target count for the group
        maxMembers: data.maxMembers || 50
      },
      include: {
        amol: true,
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        },
        _count: {
          select: {
            members: true
          }
        }
      }
    });

    // Add creator as first member
    await prisma.groupMember.create({
      data: {
        groupId: group.id,
        userId,
        joinedAt: new Date()
      }
    });

    return group;
  }

  /**
   * Get Amol groups
   */
  async getAmolGroups(amolId, options = {}) {
    const { page = 1, limit = 20, search } = options;
    const skip = (page - 1) * limit;

    const where = {
      amolId,
      isPrivate: false // Only show public groups
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [groups, total] = await Promise.all([
      prisma.amolGroup.findMany({
        where,
        include: {
          createdBy: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true
            }
          },
          _count: {
            select: {
              members: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.amolGroup.count({ where })
    ]);

    return {
      groups,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Join an Amol group
   */
  async joinAmolGroup(userId, groupId) {
    // Check if group exists
    const group = await prisma.amolGroup.findUnique({
      where: { id: groupId },
      include: {
        _count: {
          select: {
            members: true
          }
        }
      }
    });

    if (!group) {
      throw new ApiError(404, 'Group not found');
    }

    // Check if group is full
    if (group._count.members >= group.maxMembers) {
      throw new ApiError(400, 'Group is full');
    }

    // Check if user is participating in the Amol
    const userAmol = await prisma.userAmol.findFirst({
      where: {
        userId,
        amolId: group.amolId
      }
    });

    if (!userAmol) {
      throw new ApiError(400, 'You must be participating in this Amol to join the group');
    }

    // Check if already a member
    const existingMember = await prisma.groupMember.findFirst({
      where: {
        groupId,
        userId
      }
    });

    if (existingMember) {
      throw new ApiError(400, 'Already a member of this group');
    }

    const member = await prisma.groupMember.create({
      data: {
        groupId,
        userId,
        role: 'MEMBER',
        joinedAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        },
        group: {
          include: {
            amol: true
          }
        }
      }
    });

    return member;
  }

  /**
   * Get user's group memberships for an Amol
   */
  async getUserAmolGroups(userId, amolId) {
    const groups = await prisma.groupMember.findMany({
      where: {
        userId,
        group: {
          amolId
        }
      },
      include: {
        group: {
          include: {
            amol: true,
            createdBy: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true
              }
            },
            _count: {
              select: {
                members: true
              }
            }
          }
        }
      },
      orderBy: {
        joinedAt: 'desc'
      }
    });

    return groups.map(membership => ({
      ...membership.group,
      membershipRole: membership.role,
      joinedAt: membership.joinedAt
    }));
  }
  /**
   * Increment Amol progress (for incremental completion types like Dhikr)
   */
  async incrementProgress(userId, userAmolId, incrementData) {
    try {
      const userAmol = await prisma.userAmol.findFirst({
        where: {
          id: userAmolId,
          userId
        },
        include: {
          amol: true
        }
      });

      if (!userAmol) {
        throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
      }

      if (userAmol.isCompleted) {
        throw new ApiError(400, 'Amol already completed', ErrorCodes.VALIDATION_ERROR);
      }

      // Validate that this Amol supports incremental completion
      if (userAmol.amol.completionType !== 'incremental') {
        throw new ApiError(400, 'This Amol does not support incremental progress updates', ErrorCodes.VALIDATION_ERROR);
      }

      const incrementAmount = incrementData.incrementValue || 1;
      if (incrementAmount <= 0) {
        throw new ApiError(400, 'Increment amount must be positive', ErrorCodes.VALIDATION_ERROR);
      }

      // Calculate new progress based on target count
      const newCurrentProgress = userAmol.currentProgress + incrementAmount;
      const progressPercentage = Math.min(100, (newCurrentProgress / userAmol.amol.targetCount) * 100);
      const isCompleted = newCurrentProgress >= userAmol.amol.targetCount;

      // Update user Amol
      const updatedUserAmol = await prisma.userAmol.update({
        where: { id: userAmolId },
        data: {
          currentProgress: newCurrentProgress,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
          lastCompletedDate: new Date(),
          // Update streak if it's a daily Amol and completed
          streakCount: isCompleted && userAmol.amol.amolType === 'daily'
            ? userAmol.streakCount + 1
            : userAmol.streakCount,
          // Award points if completed
          pointsEarned: isCompleted ? userAmol.amol.rewardPoints : userAmol.pointsEarned
        },
        include: {
          amol: {
            include: {
              category: true
            }
          }
        }
      });

      // Award points to user if completed
      if (isCompleted && userAmol.pointsEarned === 0) {
        await prisma.user.update({
          where: { id: userId },
          data: {
            totalPoints: {
              increment: userAmol.amol.rewardPoints
            }
          }
        });
      }

      return {
        ...updatedUserAmol,
        amol: {
          ...updatedUserAmol.amol,
          imageUrl: updatedUserAmol.amol.imageUrl ? generateImageUrl(updatedUserAmol.amol.imageUrl) : null
        },
        progressPercentage: Math.round(progressPercentage * 100) / 100,
        remainingCount: Math.max(0, userAmol.amol.targetCount - newCurrentProgress)
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to increment progress', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get user's total points
   */
  async getUserPoints(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          totalPoints: true,
          userAmols: {
            where: {
              isCompleted: true
            },
            select: {
              pointsEarned: true,
              completedAt: true,
              amol: {
                select: {
                  title: true,
                  rewardPoints: true
                }
              }
            },
            orderBy: {
              completedAt: 'desc'
            }
          }
        }
      });

      if (!user) {
        throw new ApiError(404, 'User not found', ErrorCodes.NOT_FOUND);
      }

      // Calculate additional statistics
      const completedAmols = user.userAmols.length;
      const totalEarned = user.userAmols.reduce((sum, userAmol) => sum + (userAmol.pointsEarned || 0), 0);

      // Get recent completions (last 5)
      const recentCompletions = user.userAmols.slice(0, 5).map(userAmol => ({
        amolTitle: userAmol.amol.title,
        pointsEarned: userAmol.pointsEarned || userAmol.amol.rewardPoints,
        completedAt: userAmol.completedAt
      }));

      return {
        totalPoints: user.totalPoints,
        completedAmols,
        totalEarned,
        recentCompletions
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to get user points', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get user's Quran progress
   */
  async getUserQuranProgress(userId) {
    try {
      // Get user's completed ayahs
      const progress = await prisma.userQuranProgress.findMany({
        where: {
          userId,
          isCompleted: true
        },
        select: {
          surahNumber: true,
          ayahNumber: true,
          completedAt: true
        }
      });

      // Get Surah and Juz metadata to calculate completion
      const [surahs, juzs] = await Promise.all([
        prisma.quranSurah.findMany({
          select: {
            number: true,
            numberOfAyahs: true
          }
        }),
        prisma.quranJuz.findMany({
          include: {
            _count: {
              select: { ayahs: true }
            }
          }
        })
      ]);

      // Calculate Surah completion
      const surahProgress = {};
      progress.forEach(p => {
        if (!surahProgress[p.surahNumber]) surahProgress[p.surahNumber] = 0;
        surahProgress[p.surahNumber]++;
      });

      const surahCompletion = surahs.map(s => ({
        surahNumber: s.number,
        totalAyahs: s.numberOfAyahs,
        completedAyahs: surahProgress[s.number] || 0,
        isCompleted: (surahProgress[s.number] || 0) >= s.numberOfAyahs,
        percentage: s.numberOfAyahs > 0 ? Math.round(((surahProgress[s.number] || 0) / s.numberOfAyahs) * 100) : 0
      })).filter(s => s.completedAyahs > 0);

      // Calculate Juz completion
      // We need to map ayahs to juz. Since we don't store juz in UserQuranProgress,
      // we need to fetch the juz for completed ayahs or rely on static data.
      // Fetching all ayahs to map them might be heavy.
      // Let's fetch Juz info for completed ayahs only.
      
      const completedAyahDetails = await prisma.quranAyah.findMany({
        where: {
          OR: progress.map(p => ({ surahNumber: p.surahNumber, numberInSurah: p.ayahNumber }))
        },
        select: { juz: true }
      });
      
      const juzProgressMap = {};
      completedAyahDetails.forEach(a => {
        if (a.juz) {
          if (!juzProgressMap[a.juz]) juzProgressMap[a.juz] = 0;
          juzProgressMap[a.juz]++;
        }
      });
      
      const juzCompletion = juzs.map(j => ({
        juzNumber: j.number,
        totalAyahs: j._count.ayahs,
        completedAyahs: juzProgressMap[j.number] || 0,
        isCompleted: (juzProgressMap[j.number] || 0) >= j._count.ayahs,
        percentage: j._count.ayahs > 0 ? Math.round(((juzProgressMap[j.number] || 0) / j._count.ayahs) * 100) : 0
      })).filter(j => j.completedAyahs > 0);

      return {
        completedAyahs: progress,
        surahProgress: surahCompletion,
        juzProgress: juzCompletion
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to get Quran progress', ErrorCodes.DATABASE_ERROR);
    }
  }

  // ===== Quran selection management =====
  async setQuranSelection(amolId, selectionData) {
    try {
      const { selectionType, juzNumber, surahNumber, startAyahNumber, endAyahNumber, ayahIds, metadata } = selectionData;
      const defaultEdition = process.env.DEFAULT_QURAN_EDITION || 'quran-uthmani';

      if (typeof juzNumber === 'number') {
        const existingJuz = await prisma.quranJuz.findUnique({ where: { number: juzNumber } });
        if (!existingJuz) {
          try {
            await this.importJuzFromEdition(defaultEdition, juzNumber);
          } catch (e) {
            await prisma.quranJuz.upsert({
              where: { number: juzNumber },
              update: {},
              create: {
                number: juzNumber,
                name: `Juz ${juzNumber}`,
                startSurahNumber: 1,
                startAyahNumber: 1,
                endSurahNumber: 1,
                endAyahNumber: 1
              }
            });
          }
        }
      }

      if (typeof surahNumber === 'number') {
        const existingSurah = await prisma.quranSurah.findUnique({ where: { number: surahNumber } });
        if (!existingSurah) {
          try {
            await this.importSurahFromEdition(defaultEdition, surahNumber);
          } catch (e) {
            await prisma.quranSurah.upsert({
              where: { number: surahNumber },
              update: {},
              create: {
                number: surahNumber,
                name: `Surah ${surahNumber}`,
                englishName: null,
                englishNameTranslation: null,
                revelationType: null,
                numberOfAyahs: 0
              }
            });
          }
        }
      }

      const payload = {
        selectionType,
        startAyahNumber: startAyahNumber ?? null,
        endAyahNumber: endAyahNumber ?? null,
        ayahIds: Array.isArray(ayahIds) ? JSON.stringify(ayahIds) : ayahIds ?? null,
        metadata: typeof metadata === 'object' ? JSON.stringify(metadata) : metadata ?? null,
        amol: { connect: { id: amolId } }
      };

      if (typeof surahNumber === 'number') {
        payload.surah = { connect: { number: surahNumber } };
      }

      if (typeof juzNumber === 'number') {
        payload.juz = { connect: { number: juzNumber } };
      }

      // Upsert single selection per Amol for simplicity
      const existing = await prisma.amolQuranSelection.findFirst({ where: { amolId } });
      let selection;
      if (existing) {
        selection = await prisma.amolQuranSelection.update({
          where: { id: existing.id },
          data: payload
        });
      } else {
        selection = await prisma.amolQuranSelection.create({ data: payload });
      }

      return selection;
    } catch (error) {
      throw new ApiError(500, 'Failed to set Quran selection', ErrorCodes.DATABASE_ERROR);
    }
  }

  async toggleAyahCompletion(userId, surahNumber, ayahNumber) {
    try {
      // Check if already completed
      const existing = await prisma.userQuranProgress.findFirst({
        where: {
          userId,
          surahNumber,
          ayahNumber
        }
      });

      // Fetch ayah details for points
      const ayah = await prisma.quranAyah.findUnique({
        where: {
          surahNumber_numberInSurah: {
            surahNumber,
            numberInSurah: ayahNumber
          }
        },
        select: {
          point: true,
          juz: true
        }
      });
      
      const ayahPoints = ayah?.point || 0;
      let isCompleted = false;

      if (existing) {
        // Toggle OFF: delete progress
        await prisma.userQuranProgress.delete({
          where: { id: existing.id }
        });
        isCompleted = false;
      } else {
        // Toggle ON: create progress
        await prisma.userQuranProgress.create({
          data: {
            userId,
            surahNumber,
            ayahNumber,
            isCompleted: true,
            completedAt: new Date()
          }
        });
        isCompleted = true;
      }

      // Update user's active Quran Amols
      // Find all active UserAmols for this user
      const userAmols = await prisma.userAmol.findMany({
        where: {
          userId,
          isCompleted: false, // Only update active Amols
          amol: {
            isActive: true
            // We need to filter by Quran type amols ideally, but 'type' is generic.
            // We'll check for QuranSelection existence below.
          }
        },
        include: {
          amol: true
        }
      });

      for (const ua of userAmols) {
        let matchesSelection = false;

        // Check AmolQuranSelection
        const qSelection = await prisma.amolQuranSelection.findFirst({
          where: { amolId: ua.amolId }
        });

        if (qSelection) {
          if (qSelection.selectionType === 'SURAH' && qSelection.surahNumber === surahNumber) {
            matchesSelection = true;
          } else if (qSelection.selectionType === 'JUZ' && qSelection.juzNumber === ayah?.juz) {
            matchesSelection = true;
          } else if (qSelection.selectionType === 'RANGE' && qSelection.surahNumber === surahNumber) {
            if (ayahNumber >= (qSelection.startAyahNumber || 1) && 
                ayahNumber <= (qSelection.endAyahNumber || 9999)) {
              matchesSelection = true;
            }
          } else if (qSelection.selectionType === 'LIST' && qSelection.ayahIds) {
             const ids = JSON.parse(qSelection.ayahIds); // Array of {surahNumber, ayahNumber}
             if (Array.isArray(ids) && ids.some(a => a.surahNumber === surahNumber && a.ayahNumber === ayahNumber)) {
               matchesSelection = true;
             }
          }
        }

        // Check AmolJuzSelection (legacy/alternative)
        if (!matchesSelection) {
          const jSelection = await prisma.amolJuzSelection.findFirst({
            where: { amolId: ua.amolId, juzNumber: ayah?.juz }
          });
          if (jSelection) matchesSelection = true;
        }

        if (matchesSelection) {
          const pointsChange = isCompleted ? ayahPoints : -ayahPoints;
          const progressChange = isCompleted ? 1 : -1;

          // Update UserAmol
          const newProgress = Math.max(0, ua.currentProgress + progressChange);
          const newPoints = Math.max(0, (ua.pointsEarned || 0) + pointsChange);
          const amolCompleted = newProgress >= ua.amol.targetCount;

          await prisma.userAmol.update({
            where: { id: ua.id },
            data: {
              currentProgress: newProgress,
              pointsEarned: newPoints,
              isCompleted: amolCompleted,
              completedAt: amolCompleted ? new Date() : null,
              lastCompletedDate: amolCompleted ? new Date() : ua.lastCompletedDate,
              updatedAt: new Date()
            }
          });

          // If points changed, update User total points
          if (pointsChange !== 0) {
             await prisma.user.update({
               where: { id: userId },
               data: {
                 totalPoints: { increment: pointsChange }
               }
             });
          }
        }
      }

      return { isCompleted };
    } catch (error) {
      console.error(error);
      throw new ApiError(500, 'Failed to toggle ayah completion', ErrorCodes.DATABASE_ERROR);
    }
  }

  async getQuranSelection(amolId) {
    try {
      const selection = await prisma.amolQuranSelection.findFirst({ where: { amolId } });
      if (!selection) {
        return null;
      }
      return {
        ...selection,
        ayahIds: selection.ayahIds ? JSON.parse(selection.ayahIds) : null,
        metadata: selection.metadata ? JSON.parse(selection.metadata) : null
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to get Quran selection', ErrorCodes.DATABASE_ERROR);
    }
  }

  async deleteQuranSelection(amolId) {
    try {
      const existing = await prisma.amolQuranSelection.findFirst({ where: { amolId } });
      if (!existing) return true;
      await prisma.amolQuranSelection.delete({ where: { id: existing.id } });
      return true;
    } catch (error) {
      throw new ApiError(500, 'Failed to delete Quran selection', ErrorCodes.DATABASE_ERROR);
    }
  }

  async buildSelectionTree(selection) {
    const type = selection.selectionType;
    if (type === 'JUZ' && selection.juzNumber) {
      const juz = await prisma.quranJuz.findUnique({
        where: { number: selection.juzNumber }
      });
      const ayahs = await prisma.quranAyah.findMany({
        where: { juz: selection.juzNumber },
        orderBy: [{ surahNumber: 'asc' }, { numberInSurah: 'asc' }]
      });
      const surahNumbers = [...new Set(ayahs.map(a => a.surahNumber))];
      const surahs = await prisma.quranSurah.findMany({ where: { number: { in: surahNumbers } } });
      const surahMap = new Map(surahs.map(s => [s.number, s]));
      const grouped = surahNumbers.map(num => {
        const s = surahMap.get(num);
        const sAyahs = ayahs
          .filter(a => a.surahNumber === num)
          .map(a => ({
            number: a.number,
            text: a.text,
            numberInSurah: a.numberInSurah,
            juz: a.juz,
            manzil: a.manzil,
            page: a.page,
            ruku: a.ruku,
            sajda: a.sajda,
            hizbQuarter: a.hizbQuarter,
            point: a.point
          }));
        return {
          name: s?.name || null,
          englishName: s?.englishName || null,
          englishNameTranslation: s?.englishNameTranslation || null,
          numberOfAyahs: s?.numberOfAyahs || sAyahs.length,
          revelationType: s?.revelationType || null,
          ayahs: sAyahs
        };
      });
      const surahCount = grouped.length;
      return { juz: { name: juz?.name || null, surahCount }, surahs: grouped };
    }
    if (type === 'SURAH' && selection.surahNumber) {
      const surah = await prisma.quranSurah.findUnique({ where: { number: selection.surahNumber } });
      const where = { surahNumber: selection.surahNumber };
      if (selection.startAyahNumber && selection.endAyahNumber) {
        Object.assign(where, {
          numberInSurah: { gte: selection.startAyahNumber, lte: selection.endAyahNumber }
        });
      }
      const ayahs = await prisma.quranAyah.findMany({ where, orderBy: { numberInSurah: 'asc' } });
      const mapped = ayahs.map(a => ({
        id: a.id,
        surahNumber: a.surahNumber,
        numberInSurah: a.numberInSurah,
        text: a.text,
        audioUrl: a.audioUrl ? generateAudioUrl(a.audioUrl) : null,
        translations: a.translations ? JSON.parse(a.translations) : null,
        juz: a.juz,
        page: a.page,
        sajda: a.sajda,
        manzil: a.manzil,
        ruku: a.ruku,
        hizbQuarter: a.hizbQuarter,
        point: a.point,
        number: a.number
      }));
      return {
        type,
        surah: {
          number: surah?.number || selection.surahNumber,
          name: surah?.name || null,
          englishName: surah?.englishName || null,
          englishNameTranslation: surah?.englishNameTranslation || null,
          revelationType: surah?.revelationType || null,
          numberOfAyahs: surah?.numberOfAyahs || mapped.length,
          ayahs: mapped
        }
      };
    }
    if (type === 'RANGE' && selection.surahNumber && selection.startAyahNumber && selection.endAyahNumber) {
      const surah = await prisma.quranSurah.findUnique({ where: { number: selection.surahNumber } });
      const ayahs = await prisma.quranAyah.findMany({
        where: {
          surahNumber: selection.surahNumber,
          numberInSurah: { gte: selection.startAyahNumber, lte: selection.endAyahNumber }
        },
        orderBy: { numberInSurah: 'asc' }
      });
      const mapped = ayahs.map(a => ({
        id: a.id,
        surahNumber: a.surahNumber,
        numberInSurah: a.numberInSurah,
        text: a.text,
        audioUrl: a.audioUrl ? generateAudioUrl(a.audioUrl) : null,
        translations: a.translations ? JSON.parse(a.translations) : null,
        juz: a.juz,
        page: a.page,
        sajda: a.sajda,
        manzil: a.manzil,
        ruku: a.ruku,
        hizbQuarter: a.hizbQuarter,
        point: a.point,
        number: a.number
      }));
      return {
        type,
        surah: {
          number: surah?.number || selection.surahNumber,
          name: surah?.name || null,
          englishName: surah?.englishName || null,
          englishNameTranslation: surah?.englishNameTranslation || null,
          revelationType: surah?.revelationType || null,
          numberOfAyahs: surah?.numberOfAyahs || mapped.length,
          ayahs: mapped
        }
      };
    }
    if (type === 'LIST' && selection.ayahIds) {
      let ids;
      try { ids = JSON.parse(selection.ayahIds); } catch { ids = []; }
      const pairs = Array.isArray(ids) ? ids : [];
      const ayahs = await prisma.quranAyah.findMany({
        where: {
          OR: pairs.map(p => ({ surahNumber: p.surahNumber, numberInSurah: p.ayahNumber }))
        },
        orderBy: [{ surahNumber: 'asc' }, { numberInSurah: 'asc' }]
      });
      const surahNumbers = [...new Set(ayahs.map(a => a.surahNumber))];
      const surahs = await prisma.quranSurah.findMany({ where: { number: { in: surahNumbers } } });
      const surahMap = new Map(surahs.map(s => [s.number, s]));
      const grouped = surahNumbers.map(num => {
        const s = surahMap.get(num);
        const sAyahs = ayahs.filter(a => a.surahNumber === num).map(a => ({
          id: a.id,
          surahNumber: a.surahNumber,
          numberInSurah: a.numberInSurah,
          text: a.text,
          audioUrl: a.audioUrl ? generateAudioUrl(a.audioUrl) : null,
          translations: a.translations ? JSON.parse(a.translations) : null,
          juz: a.juz,
          page: a.page,
          sajda: a.sajda,
          manzil: a.manzil,
          ruku: a.ruku,
          hizbQuarter: a.hizbQuarter,
          point: a.point,
          number: a.number
        }));
        return {
          number: s?.number || num,
          name: s?.name || null,
          englishName: s?.englishName || null,
          englishNameTranslation: s?.englishNameTranslation || null,
          revelationType: s?.revelationType || null,
          numberOfAyahs: s?.numberOfAyahs || sAyahs.length,
          ayahs: sAyahs
        };
      });
      return { type, surahs: grouped };
    }
    return null;
  }

  // ===== Import Quran data from alquran.cloud =====
  async importSurahFromEdition(editionId, surahNumber, totalPoints = null, hadith = null) {
    try {
      const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/${editionId}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch surah from edition');
      const json = await resp.json();
      const data = json.data;

      // Upsert Surah metadata
      await prisma.quranSurah.upsert({
        where: { number: data.number },
        update: {
          name: data.name,
          englishName: data.englishName || null,
          englishNameTranslation: data.englishNameTranslation || null,
          revelationType: data.revelationType || null,
          numberOfAyahs: data.numberOfAyahs,
          totalPoints: totalPoints !== null ? totalPoints : undefined,
          hadith: hadith !== null ? hadith : undefined
        },
        create: {
          number: data.number,
          name: data.name,
          englishName: data.englishName || null,
          englishNameTranslation: data.englishNameTranslation || null,
          revelationType: data.revelationType || null,
          numberOfAyahs: data.numberOfAyahs,
          totalPoints: totalPoints !== null ? totalPoints : undefined,
          hadith: hadith !== null ? hadith : undefined 
        }
      });

      // Fetch additional data: translations and audio
      // We'll fetch a few common translations to embed directly
      // English (Sahih International), French, Urdu, Indonesian, Arabic (Alafasy), Bengali
      const additionalEditions = ['en.sahih', 'fr.hamidullah', 'ur.jalandhry', 'id.indonesian', 'ar.alafasy', 'bn.bengali'];
      const additionalData = {};

      await Promise.all(additionalEditions.map(async (ed) => {
        try {
          const edUrl = `https://api.alquran.cloud/v1/surah/${surahNumber}/${ed}`;
          const edResp = await fetch(edUrl);
          if (edResp.ok) {
            const edJson = await edResp.json();
            additionalData[ed] = edJson.data.ayahs;
          }
        } catch (err) {
          console.error(`Failed to fetch extra edition ${ed} for surah ${surahNumber}`, err);
        }
      }));

      // Ensure Juz records exist to satisfy ayah.juz foreign key
      const juzNumbers = [...new Set((data.ayahs || []).map(a => a.juz).filter(j => typeof j === 'number'))];
      for (const j of juzNumbers) {
        const ayahsInJuz = (data.ayahs || []).filter(a => a.juz === j);
        const startAyahNum = ayahsInJuz[0]?.numberInSurah || 1;
        const endAyahNum = ayahsInJuz[ayahsInJuz.length - 1]?.numberInSurah || startAyahNum;
        await prisma.quranJuz.upsert({
          where: { number: j },
          update: { name: `Juz ${j}` },
          create: {
            number: j,
            name: `Juz ${j}`,
            surahCount: null,
            startSurahNumber: data.number,
            startAyahNumber: startAyahNum,
            endSurahNumber: data.number,
            endAyahNumber: endAyahNum
          }
        });
      }

      // Calculate points distribution
      // If totalPoints is provided, divide equally among ayahs (rounded down)
      // Remainder can be distributed to the first few ayahs if needed, but floor is simpler
      const ayahCount = data.ayahs.length;
      const pointsPerAyah = totalPoints && ayahCount > 0 ? Math.floor(totalPoints / ayahCount) : null;

      // Upsert Ayahs
      for (let i = 0; i < data.ayahs.length; i++) {
        const ayah = data.ayahs[i];
        const translations = {};

        // Collect translations
        if (additionalData['en.sahih']?.[i]) translations.en = additionalData['en.sahih'][i].text;
        if (additionalData['fr.hamidullah']?.[i]) translations.fr = additionalData['fr.hamidullah'][i].text;
        if (additionalData['ur.jalandhry']?.[i]) translations.ur = additionalData['ur.jalandhry'][i].text;
        if (additionalData['id.indonesian']?.[i]) translations.id = additionalData['id.indonesian'][i].text;
        if (additionalData['bn.bengali']?.[i]) translations.bn = additionalData['bn.bengali'][i].text;

        // Audio URL
        const audioUrl = additionalData['ar.alafasy']?.[i]?.audio || null;

        // Determine points for this ayah
        // Use calculated pointsPerAyah if available, otherwise default to 1
        // For remainder distribution, we could do: (i < totalPoints % ayahCount) ? pointsPerAyah + 1 : pointsPerAyah
        // But user just said "devided them", so equal share is likely intended. 
        // Let's add remainder distribution for exactness if totalPoints is set.
        let thisAyahPoints = pointsPerAyah;
        if (totalPoints && ayahCount > 0) {
          const remainder = totalPoints % ayahCount;
          if (i < remainder) {
            thisAyahPoints += 1;
          }
        } else {
           // Fallback if no totalPoints provided: keep existing heuristic or default 1
           thisAyahPoints = Math.max(1, Math.floor(ayah.text.length / 10));
        }

        await prisma.quranAyah.upsert({
          where: { surahNumber_numberInSurah: { surahNumber: data.number, numberInSurah: ayah.numberInSurah } },
          update: {
            text: ayah.text,
            page: ayah.page || null,
            juz: ayah.juz || null,
            manzil: ayah.manzil || null,
            ruku: ayah.ruku || null,
            hizbQuarter: ayah.hizbQuarter || null,
            sajda: !!ayah.sajda,
            number: ayah.number,
            translations: JSON.stringify(translations),
            audioUrl: audioUrl,
            point: thisAyahPoints
          },
          create: {
            number: ayah.number,
            surahNumber: data.number,
            numberInSurah: ayah.numberInSurah,
            text: ayah.text,
            page: ayah.page || null,
            juz: ayah.juz || null,
            manzil: ayah.manzil || null,
            ruku: ayah.ruku || null,
            hizbQuarter: ayah.hizbQuarter || null,
            sajda: !!ayah.sajda,
            translations: JSON.stringify(translations),
            audioUrl: audioUrl,
            point: thisAyahPoints
          }
        });
      }

      return { surahNumber: data.number, numberOfAyahs: data.numberOfAyahs, totalPoints: totalPoints };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to import surah', ErrorCodes.DATABASE_ERROR);
    }
  }

  async importJuzFromEdition(editionId, juzNumber) {
    try {
      const url = `https://api.alquran.cloud/v1/juz/${juzNumber}/${editionId}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch juz from edition');
      const json = await resp.json();
      const data = json.data;

      // Upsert Juz metadata
      const surahCount = Array.isArray(data.ayahs)
        ? [...new Set(data.ayahs.map(a => a.surah?.number).filter(Boolean))].length
        : null;

      await prisma.quranJuz.upsert({
        where: { number: data.number },
        update: {
          name: `Juz ${data.number}`,
          surahCount,
          startSurahNumber: data.ayahs[0]?.surah?.number || 1,
          startAyahNumber: data.ayahs[0]?.numberInSurah || 1,
          endSurahNumber: data.ayahs[data.ayahs.length - 1]?.surah?.number || data.ayahs[0]?.surah?.number || 1,
          endAyahNumber: data.ayahs[data.ayahs.length - 1]?.numberInSurah || data.ayahs.length
        },
        create: {
          number: data.number,
          name: `Juz ${data.number}`,
          surahCount,
          startSurahNumber: data.ayahs[0]?.surah?.number || 1,
          startAyahNumber: data.ayahs[0]?.numberInSurah || 1,
          endSurahNumber: data.ayahs[data.ayahs.length - 1]?.surah?.number || data.ayahs[0]?.surah?.number || 1,
          endAyahNumber: data.ayahs[data.ayahs.length - 1]?.numberInSurah || data.ayahs.length
        }
      });

      // Upsert Ayahs in the Juz
      for (const ayah of data.ayahs) {
        await prisma.quranAyah.upsert({
          where: { surahNumber_numberInSurah: { surahNumber: ayah.surah.number, numberInSurah: ayah.numberInSurah } },
          update: {
            text: ayah.text,
            juz: data.number,
            page: ayah.page || null,
            manzil: ayah.manzil || null,
            ruku: ayah.ruku || null,
            hizbQuarter: ayah.hizbQuarter || null,
            sajda: !!ayah.sajda,
            number: ayah.number
          },
          create: {
            number: ayah.number,
            surahNumber: ayah.surah.number,
            numberInSurah: ayah.numberInSurah,
            text: ayah.text,
            juz: data.number,
            page: ayah.page || null,
            manzil: ayah.manzil || null,
            ruku: ayah.ruku || null,
            hizbQuarter: ayah.hizbQuarter || null,
            sajda: !!ayah.sajda
          }
        });
      }

      return { juzNumber: data.number, ayahCount: data.ayahs.length };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to import juz', ErrorCodes.DATABASE_ERROR);
    }
  }

  async setAyahAudio(surahNumber, ayahNumber, filename) {
    try {
      const ayah = await prisma.quranAyah.upsert({
        where: { surahNumber_numberInSurah: { surahNumber, numberInSurah: ayahNumber } },
        update: { audioUrl: filename },
        create: { surahNumber, numberInSurah: ayahNumber, text: '', audioUrl: filename }
      });
      return {
        ...ayah,
        audioUrl: ayah.audioUrl ? generateAudioUrl(ayah.audioUrl) : null
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to set ayah audio', ErrorCodes.DATABASE_ERROR);
    }
  }

  async setAyahTranslations(surahNumber, ayahNumber, translations) {
    try {
      const ayah = await prisma.quranAyah.upsert({
        where: { surahNumber_numberInSurah: { surahNumber, numberInSurah: ayahNumber } },
        update: { translations: JSON.stringify(translations) },
        create: { surahNumber, numberInSurah: ayahNumber, text: '', translations: JSON.stringify(translations) }
      });
      return {
        ...ayah,
        translations: ayah.translations ? JSON.parse(ayah.translations) : null
      };
    } catch (error) {
      throw new ApiError(500, 'Failed to set ayah translations', ErrorCodes.DATABASE_ERROR);
    }
  }

  async setSurahMetadata(number, data) {
    try {
      const surah = await prisma.quranSurah.upsert({
        where: { number },
        update: {
          name: data.name ?? undefined,
          englishName: data.englishName ?? undefined,
          englishNameTranslation: data.englishNameTranslation ?? undefined,
          numberOfAyahs: data.numberOfAyahs ?? undefined,
          revelationType: data.revelationType ?? undefined
        },
        create: {
          number,
          name: data.name || `Surah ${number}`,
          englishName: data.englishName || null,
          englishNameTranslation: data.englishNameTranslation || null,
          numberOfAyahs: data.numberOfAyahs || 0,
          revelationType: data.revelationType || null
        }
      });
      return surah;
    } catch (error) {
      throw new ApiError(500, 'Failed to set surah metadata', ErrorCodes.DATABASE_ERROR);
    }
  }

  async setJuzMetadata(number, data) {
    try {
      const juz = await prisma.quranJuz.upsert({
        where: { number },
        update: {
          name: data.name ?? undefined,
          surahCount: data.surahCount ?? undefined
        },
        create: {
          number,
          name: data.name || `Juz ${number}`,
          surahCount: data.surahCount ?? null,
          startSurahNumber: 1,
          startAyahNumber: 1,
          endSurahNumber: 1,
          endAyahNumber: 1
        }
      });
      return juz;
    } catch (error) {
      throw new ApiError(500, 'Failed to set juz metadata', ErrorCodes.DATABASE_ERROR);
    }
  }

  async setAyahMetadata(surahNumber, ayahNumber, data) {
    try {
      const ayah = await prisma.quranAyah.upsert({
        where: { surahNumber_numberInSurah: { surahNumber, numberInSurah: ayahNumber } },
        update: {
          number: data.number ?? undefined,
          text: data.text ?? undefined,
          juz: data.juz ?? undefined,
          manzil: data.manzil ?? undefined,
          page: data.page ?? undefined,
          ruku: data.ruku ?? undefined,
          sajda: data.sajda ?? undefined,
          hizbQuarter: data.hizbQuarter ?? undefined,
          point: data.point ?? undefined
        },
        create: {
          surahNumber,
          numberInSurah: ayahNumber,
          text: data.text || '',
          number: data.number ?? null,
          juz: data.juz ?? null,
          manzil: data.manzil ?? null,
          page: data.page ?? null,
          ruku: data.ruku ?? null,
          sajda: data.sajda ?? false,
          hizbQuarter: data.hizbQuarter ?? null,
          point: data.point ?? null
        }
      });
      return ayah;
    } catch (error) {
      throw new ApiError(500, 'Failed to set ayah metadata', ErrorCodes.DATABASE_ERROR);
    }
  }

  async listEditionLanguages() {
    const url = 'https://api.alquran.cloud/v1/edition/language';
    const resp = await fetch(url);
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch languages');
    const json = await resp.json();
    return json.data;
  }

  async listEditionsByLanguage(language) {
    const url = `https://api.alquran.cloud/v1/edition/language/${language}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch editions by language');
    const json = await resp.json();
    return json.data;
  }

  async listEditionTypes() {
    const url = 'https://api.alquran.cloud/v1/edition/type';
    const resp = await fetch(url);
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch types');
    const json = await resp.json();
    return json.data;
  }

  async listEditionsByType(type) {
    const url = `https://api.alquran.cloud/v1/edition/type/${type}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch editions by type');
    const json = await resp.json();
    return json.data;
  }

  async listEditionFormats() {
    const url = 'https://api.alquran.cloud/v1/edition/format';
    const resp = await fetch(url);
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch formats');
    const json = await resp.json();
    return json.data;
  }

  async listEditionsByFormat(format) {
    const url = `https://api.alquran.cloud/v1/edition/format/${format}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to fetch editions by format');
    const json = await resp.json();
    return json.data;
  }
  async setJuzSelection(amolId, juzNumber) {
    try {
      const defaultEdition = process.env.DEFAULT_QURAN_EDITION || 'quran-uthmani';
      const existingJuz = await prisma.quranJuz.findUnique({ where: { number: juzNumber } });
      console.log('existingJuz log', existingJuz)
      if (!existingJuz) {
        try { await this.importJuzFromEdition(defaultEdition, juzNumber); }
        catch {
          await prisma.quranJuz.upsert({
            where: { number: juzNumber },
            update: {},
            create: {
              number: juzNumber,
              name: `Juz ${juzNumber}`,
              startSurahNumber: 1,
              startAyahNumber: 1,
              endSurahNumber: 1,
              endAyahNumber: 1
            }
          });
        }
      }
      const existing = await prisma.amolJuzSelection.findFirst({ where: { amolId } });
      if (existing) {
        return prisma.amolJuzSelection.update({ where: { id: existing.id }, data: { juzNumber } });
      }
      return prisma.amolJuzSelection.create({ data: { amolId, juzNumber } });
    } catch (error) {
      throw new ApiError(500, 'Failed to set Juz selection', ErrorCodes.DATABASE_ERROR);
    }
  }

  async getJuzSelection(amolId) {
    try {
      const selection = await prisma.amolJuzSelection.findMany({ where: { amolId } });
      return selection || null;
    } catch (error) {
      throw new ApiError(500, 'Failed to get Juz selection', ErrorCodes.DATABASE_ERROR);
    }
  }

  async deleteJuzSelection(amolId) {
    try {
      const existing = await prisma.amolJuzSelection.findFirst({ where: { amolId } });
      if (!existing) return true;
      await prisma.amolJuzSelection.delete({ where: { id: existing.id } });
      return true;
    } catch (error) {
      throw new ApiError(500, 'Failed to delete Juz selection', ErrorCodes.DATABASE_ERROR);
    }
  }
}

module.exports = new AmolService();
