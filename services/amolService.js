const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');
const { generateImageUrl, generateAudioUrl } = require('../middleware/upload');
const notificationService = require('./notificationService');

const prisma = getPrismaClient();

/**
 * Service for handling Amol-related operations
 */
class AmolService {
  /**
   * Helper to check and reset Amol status based on completion type
   */
  async checkAndResetAmolStatus(userAmol) {
    if (!userAmol || !userAmol.isCompleted || !userAmol.lastCompletedDate || !userAmol.amol) return userAmol;

    const completionType = userAmol.amol.completionType || 'incremental';
    
    // If not a reset type, return as is
    if (!['daily_reset', 'weekly_reset', 'monthly_reset'].includes(completionType)) {
        return userAmol;
    }

    const lastCompleted = new Date(userAmol.lastCompletedDate);
    const now = new Date();
    let shouldReset = false;

    if (completionType === 'daily_reset') {
        // Reset if last completed date is before today (midnight)
        const today = new Date(now);
        today.setHours(0, 0, 0, 0);
        if (lastCompleted < today) {
            shouldReset = true;
        }
    } else if (completionType === 'weekly_reset') {
        // Reset if last completed date is before this week's start (Sunday)
        const startOfWeek = new Date(now);
        const day = startOfWeek.getDay(); // 0 is Sunday
        const diff = startOfWeek.getDate() - day;
        startOfWeek.setDate(diff);
        startOfWeek.setHours(0, 0, 0, 0);
        
        if (lastCompleted < startOfWeek) {
            shouldReset = true;
        }
    } else if (completionType === 'monthly_reset') {
        // Reset if last completed date is before this month's start
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        if (lastCompleted < startOfMonth) {
            shouldReset = true;
        }
    }

    if (shouldReset) {
        // Update DB
        const updated = await prisma.userAmol.update({
            where: { id: userAmol.id },
            data: {
                isCompleted: false,
                currentProgress: 0
                // Keep lastCompletedDate for history reference
            }
        });
        // Merge with amol data for consistency
        return { ...userAmol, ...updated };
    }

    return userAmol;
  }

  /**
   * Get all Amols with pagination and filtering
   */
  async getAmols({ page = 1, limit = 100, category, type, search, status, userId }) {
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
          amolData: amol.amolData ? JSON.parse(amol.amolData) : null,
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
      console.error("Get Amols Error:", error);
      throw new ApiError(500, `Failed to fetch Amols: ${error.message}`, ErrorCodes.DATABASE_ERROR);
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
              userAmols: true,
            }
          },
          wishlistItems: {
            where: {
              amolId: amolId,
              userId: userId
            },

          },
          juzSelections: {
            select: {
              id: true,
              juzNumber: true
            }
          },
          dhikr: {
            select: {
              title: true,
              description: true,
              targetCount: true,
            }
          },
          duas: {
             orderBy: { orderIndex: 'asc' }
          },
          userAmols: {
            where: {
              userId: userId
            },
            select: {
              isCompleted: true,
              currentProgress: true,
              id: true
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

      const hasQuran = (amol.amolType === 'quran');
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
        inWishlist: amol.wishlistItems?.length > 0,
        isJoined: amol.userAmols?.length > 0,
        wishlistItems: undefined,
        juzs: juzs ?? null,
        relatedAmols: relatedAmols.map(relatedAmol => ({
          ...relatedAmol,
          imageUrl: relatedAmol.imageUrl ? generateImageUrl(relatedAmol.imageUrl) : null,
          participantCount: relatedAmol._count.userAmols,
          inWishlist: relatedAmol.wishlistItems?.length > 0,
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
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: userId },
            data: { totalPoints: { increment: pointsChange } }
          });

          await tx.userTransaction.create({
            data: {
              userId,
              amount: pointsChange,
              type: pointsChange > 0 ? 'EARN' : 'ADJUSTMENT',
              description: pointsChange > 0 ? `Completed Ayah ${surahNumber}:${ayahNumber}` : `Uncompleted Ayah ${surahNumber}:${ayahNumber}`,
              metadata: JSON.stringify({ 
                surahNumber, 
                ayahNumber,
                isCompleted 
              })
            }
          });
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
      const ayahsPerJuz = await prisma.quranAyah.groupBy({
        by: ['juz'],
        _count: { id: true }
      });

      const completedAyahRecords = await prisma.userQuranProgress.findMany({
        where: { userId, isCompleted: true },
        select: { surahNumber: true, ayahNumber: true }
      });

      // Let's fetch all ayahs basic info (id, juz, surahNumber, numberInSurah) to map
      const allAyahs = await prisma.quranAyah.findMany({
        select: { juz: true, surahNumber: true, numberInSurah: true }
      });

      // Create a map for quick lookup: `${surah}_${ayah}` -> juz
      const ayahJuzMap = new Map();
      allAyahs.forEach(a => {
        ayahJuzMap.set(`${a.surahNumber}_${a.numberInSurah}`, a.juz);
      });

      const juzProgress = {};
      completedAyahRecords.forEach(p => {
        const key = `${p.surahNumber}_${p.ayahNumber}`;
        const juz = ayahJuzMap.get(key);
        if (juz) {
          if (!juzProgress[juz]) juzProgress[juz] = 0;
          juzProgress[juz]++;
        }
      });

      const juzCompletion = await Promise.all(ayahsPerJuz.map(async (j) => {
        const juzNum = j.juz;
        const total = j._count.id;
        const completed = juzProgress[juzNum] || 0;

        // Get Juz metadata (name)
        const juzMeta = await prisma.quranJuz.findUnique({ where: { number: juzNum } });

        return {
          juzNumber: juzNum,
          name: juzMeta?.name || `Juz ${juzNum}`,
          totalAyahs: total,
          completedAyahs: completed,
          isCompleted: completed >= total && total > 0,
          percentage: total > 0 ? Math.round((completed / total) * 100) : 0
        };
      }));

      return {
        completedAyahs: completedAyahRecords, // Return the list of completed ayahs
        surahCompletion: surahCompletion.sort((a, b) => a.number - b.number),
        juzCompletion: juzCompletion.sort((a, b) => a.juzNumber - b.juzNumber)
      };
    } catch (error) {
      console.error('Error in getUserQuranProgress:', error);
      throw new ApiError(500, 'Failed to get Quran progress', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create new Amol
   */
  async createAmol(amolData) {
    try {
      const { dhikrs, dhikr, duas, ...data } = amolData; // Extract dhikrs (array) or dhikr (obj) or duas (array)
      
      let duasData = [];
      if (duas) {
          try {
              duasData = typeof duas === 'string' ? JSON.parse(duas) : duas;
          } catch (e) {
              console.warn("Failed to parse duas in createAmol, ignoring:", e.message);
          }
      }
      // Determine Dhikr creation data
      let dhikrCreateInput = null;

      // Priority 1: Single dhikr object provided
      if (dhikr) {
        dhikrCreateInput = {
          title: dhikr.title,
          description: dhikr.description,
          targetCount: dhikr.targetCount
        };
      }
      // Priority 2: Dhikrs array provided (take first one as we only support singular now)
      else if (dhikrs && dhikrs.length > 0) {
        const d = dhikrs[0];
        dhikrCreateInput = {
          title: d.title,
          description: d.description,
          targetCount: d.targetCount
        };
      }
      // Priority 3: Fallback to Amol data if type is dhikr
      else if (data.amolType === 'dhikr') {
        dhikrCreateInput = {
          title: data.title,
          description: data.description,
          targetCount: data.targetCount || 100
        };
      }

      // Determine Duas creation data
      let duaCreateInput = [];
      if (data.amolType === 'dua' || data.amolType === 'duas') {
          if (duasData && Array.isArray(duasData)) {
              duaCreateInput = duasData.map((d, index) => ({
                  orderIndex: d.orderIndex || index,
                  label: d.label,
                  text: d.text ?? '',
                  translation: d.translation ?? '',
                  reference: d.reference,
                  quranAyahId: d.quranAyahId,
                  surahNumber: d.surahNumber,
                  ayahNumber: d.ayahNumber
              }));
          }
      }

      const amol = await prisma.amol.create({
        data: {
          ...data,
          targetCount: parseInt(data.targetCount || 0),
          ...(dhikrCreateInput && {
            dhikr: {
              create: dhikrCreateInput
            }
          }),
          ...(duaCreateInput.length > 0 && {
              duas: {
                  create: duaCreateInput
              }
          })
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              description: true
            }
          },
          dhikr: true
        }
      });

      return {
        ...amol,
        imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl, 'amol') : null
      };
    } catch (error) {
      console.error("Create Amol Error:", error);
      if (error.code === 'P2003') { // Foreign key constraint failed
         throw new ApiError(400, 'Invalid categoryId or subCategoryId provided', ErrorCodes.VALIDATION_ERROR);
      }
      throw new ApiError(500, 'Failed to create Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Update Amol
   */
  async updateAmol(amolId, updateData) {
    try {
      const { categoryId, type, difficulty, dhikrs, dhikr, duas, ...data } = updateData;

      // Parse integer fields
      if (data.rewardPoints) data.rewardPoints = parseInt(data.rewardPoints);
      if (data.targetCount) data.targetCount = parseInt(data.targetCount);
      if (data.amolData && typeof data.amolData === 'object') {
        data.amolData = JSON.stringify(data.amolData);
      }

      // Fetch existing Amol to check type and get current values for syncing
      const currentAmol = await prisma.amol.findUnique({
        where: { id: amolId },
        select: { amolType: true, title: true, description: true, targetCount: true }
      });

      if (!currentAmol) {
        throw new ApiError(404, 'Amol not found', ErrorCodes.NOT_FOUND);
      }

      // Determine effective type
      const effectiveType = data.amolType || currentAmol.amolType;

      // Sync Dhikr if type is 'dhikr'
      if (effectiveType === 'dhikr') {
        // Determine values to use (update data takes precedence, fallback to existing)
        const title = data.title !== undefined ? data.title : currentAmol.title;
        const description = data.description !== undefined ? data.description : currentAmol.description;
        const targetCount = data.targetCount !== undefined ? data.targetCount : currentAmol.targetCount;

        // Upsert Dhikr record
        await prisma.dhikr.upsert({
          where: { amolId },
          update: {
            title,
            description,
            targetCount: targetCount || 100
          },
          create: {
            amolId,
            title,
            description,
            targetCount: targetCount || 100
          }
        });
      }

      // Handle Duas Update
      let duasUpdateOps = undefined;
      // Check if duas is provided (even if empty array, it means clear)
      // If undefined, we assume no update intended
      if (duas !== undefined) {
          let duasData = [];
          try {
              duasData = typeof duas === 'string' ? JSON.parse(duas) : duas;
          } catch (e) {
              console.warn("Failed to parse duas in updateAmol, ignoring:", e.message);
          }
          
          if (Array.isArray(duasData)) {
              duasUpdateOps = {
                  deleteMany: {}, // Delete all existing duas for this amol
                  create: duasData.map((d, index) => ({
                      orderIndex: d.orderIndex || index,
                      label: d.label,
                      text: d.text ?? '',
                      translation: d.translation ?? '',
                      reference: d.reference,
                      quranAyahId: d.quranAyahId,
                      surahNumber: d.surahNumber,
                      ayahNumber: d.ayahNumber
                  }))
              };
          }
      }

      // If user explicitly provides canGroup in update, it will be in 'data'.
      // If not provided, we might want to default it based on type?
      // For now, just let it be passed through via `...data` in `updatePayload`.

      const updatePayload = {
        ...data,
        ...(type && { amolType: type }),
        ...(categoryId && {
          category: {
            connect: { id: categoryId }
          }
        }),
        ...(data.subCategoryId && {
          subCategory: {
            connect: { id: data.subCategoryId }
          }
        }),
        ...(duasUpdateOps && { duas: duasUpdateOps })
      };
      
      // Remove subCategoryId from top level of updatePayload if it exists there
      // because we moved it into the nested connect object
      if (updatePayload.subCategoryId && typeof updatePayload.subCategoryId === 'string') {
        delete updatePayload.subCategoryId;
      }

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
          },
          dhikr: true,
          duas: {
              orderBy: { orderIndex: 'asc' }
          }
        }
      });

      return {
        ...amol,
        imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl, 'amol') : null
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
      const amol = await prisma.amol.findUnique({
        where: { id: amolId },
        select: { title: true }
      });

      if (!amol) {
        throw new ApiError(404, 'Amol not found', ErrorCodes.NOT_FOUND);
      }

      // Fetch all participants (active or completed)
      const participants = await prisma.userAmol.findMany({
        where: { amolId },
        select: { userId: true }
      });

      // Remove all participants first
      if (participants.length > 0) {
        await prisma.userAmol.deleteMany({
          where: { amolId }
        });

        // Notify all participants
        const userIds = participants.map(p => p.userId);
        // Use a loop or bulk notification if available. 
        // Since notificationService.createNotification is per-user, we loop.
        // To avoid blocking deletion, we can run this asynchronously or await it.
        // Given the requirement "remove first and then notify", we do this after delete.
        
        for (const userId of userIds) {
          notificationService.createNotification(userId, {
            title: 'Amol Deleted',
            message: `The Amol "${amol.title}" you were participating in has been removed by the admin.`,
            notificationType: 'AMOL_DELETED',
            data: { amolId, title: amol.title }
          }).catch(err => console.error(`Failed to notify user ${userId} about amol deletion`, err));
        }
      }

      // Finally delete the Amol
      await prisma.amol.delete({
        where: { id: amolId }
      });

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('Delete Amol error:', error);
      throw new ApiError(500, 'Failed to delete Amol', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get all categories
   */
  async getCategories({ includeChildren = false } = {}) {
    try {
      const where = {
        isActive: true,
      };

      const include = {};

      if (includeChildren) {
        include.subCategories = {
          where: { isActive: true }
        };
      }

      const categories = await prisma.amolCategory.findMany({
        where,
        orderBy: { name: 'asc' },
        include
      });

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
        where: { id },
        include: {
          subCategories: {
            where: { isActive: true },
            include: {
              amols: {
                where: { isActive: true }
              }
            }
          }
        }
      });

      // if (category && category.subCategories) {
      //   category.subCategories = category.subCategories.filter(child => child.amols && child.amols.length > 0);
      // }

      return category;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch category', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create new category
   */
  async getSubCategories(categoryId) {
    try {
      const subCategories = await prisma.amolSubCategory.findMany({
        where: {
          categoryId,
          isActive: true
        },
        orderBy: { name: 'asc' }
      });
      return subCategories;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch subcategories', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get subcategory by ID
   */
  async getSubCategory(id) {
    try {
      const subCategory = await prisma.amolSubCategory.findUnique({
        where: { id },
        include: {
          amols: {
            where: { isActive: true }
          }
        }
      });
      return subCategory;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch subcategory', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get all subcategories
   */
  async getAllSubCategories() {
    try {
      const subCategories = await prisma.amolSubCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        include: {
          category: {
            select: { name: true }
          }
        }
      });
      return subCategories;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch all subcategories', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create new subcategory
   */
  async createSubCategory(data) {
    try {
      const subCategory = await prisma.amolSubCategory.create({
        data
      });
      return subCategory;
    } catch (error) {
      if (error.code === 'P2003') { // Foreign key constraint failed
         throw new ApiError(400, 'Invalid categoryId provided', ErrorCodes.VALIDATION_ERROR);
      }
      throw new ApiError(500, 'Failed to create subcategory', ErrorCodes.DATABASE_ERROR);
    }
  }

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

  async updateSubCategory(id, data) {
    try {
      const subCategory = await prisma.amolSubCategory.update({
        where: { id },
        data
      });
      return subCategory;
    } catch (error) {
      throw new ApiError(500, 'Failed to update subcategory', ErrorCodes.DATABASE_ERROR);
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

      await prisma.amolCategory.delete({
        where: { id: categoryId }
      });

      // clear category cache
      // await redisUtils.del(cacheKeys.amolCategories());

      return true;
    } catch (error) {
      console.error('Error in deleteCategory:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to delete category', ErrorCodes.DATABASE_ERROR);
    }
  }

  async deleteSubCategory(id) {
    try {
      await prisma.amolSubCategory.delete({
        where: { id }
      });
      return true;
    } catch (error) {
      throw new ApiError(500, 'Failed to delete subcategory', ErrorCodes.DATABASE_ERROR);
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
   * Get Today's Amols for User
   */
  async getTodayAmols(userId) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Fetch all user amols
      const userAmols = await prisma.userAmol.findMany({
        where: { userId },
        include: {
          amol: {
            include: {
              category: true,
              dhikr: true,
              duas: {
                orderBy: { orderIndex: 'asc' }
              }
            }
          },
          duaProgress: {
             where: {
               // We could filter progress here, but easier to process in memory for daily reset logic
             }
          }
        },
        orderBy: {
          startedAt: 'desc'
        }
      });

      const todayAmols = userAmols.map(ua => {
        const amol = ua.amol;
        const lastCompleted = ua.lastCompletedDate ? new Date(ua.lastCompletedDate) : null;
        let isCompletedToday = false;

        if (lastCompleted) {
          const lc = new Date(lastCompleted);
          lc.setHours(0, 0, 0, 0);
          if (lc.getTime() === today.getTime()) {
            isCompletedToday = true;
          }
        }

        // Determine status and progress for today
        let status = 'active';
        let displayProgress = ua.currentProgress;
        let isCompleted = ua.isCompleted;

        // Logic for Daily Reset Amols (Dhikr, Dua, etc)
        // If completionType is 'daily_reset' OR 'incremental' (Dhikr is usually incremental but treated as daily task?)
        // Actually, Dhikr usually has a target count. If I do it today, I want to do it tomorrow too.
        // So effectively it behaves like daily_reset for the purpose of "Today's List".
        
        // Let's assume all Amols in "Today" list are meant to be actionable today unless one-time completed.
        
        const isDaily = amol.completionType === 'daily_reset' || amol.amolType === 'dhikr' || amol.amolType === 'dua';
        
        if (isDaily) {
          // If it's a daily task
          if (isCompletedToday) {
            status = 'completed';
            isCompleted = true;
            // progress is whatever it is (likely 100% or target)
          } else {
            // Not completed today
            status = 'active';
            isCompleted = false;
            
            // Check if progress should be reset for display
            // If the last update was before today, reset progress to 0
            const updatedAt = new Date(ua.updatedAt);
            updatedAt.setHours(0, 0, 0, 0);
            
            if (updatedAt.getTime() < today.getTime()) {
               displayProgress = 0;
            }
          }
        } else {
          // Non-daily (One-time, etc)
          if (ua.isCompleted) {
            status = 'completed';
            isCompleted = true;
          }
        }

        // Calculate Dua specific progress if applicable
        let duaProgress = null;
        if (amol.duas && amol.duas.length > 0) {
           // If it's a new day and not completed today, we might want to show 0/Total
           // We need to map `duaProgress` from DB
           const progressMap = new Map(ua.duaProgress.map(p => [p.amolDuaId, p.isCompleted]));
           
           // If we are resetting for today (isDaily && !isCompletedToday && old update), 
           // we should probably effectively show 0 completed items.
           // However, `UserDuaProgress` records persist. 
           // If we want daily reset for Duas, we'd need to clear `UserDuaProgress` or timestamp them?
           // The current `UserDuaProgress` has `completedAt`.
           // We can check `completedAt` for each dua item.
           
           const duasWithStatus = amol.duas.map(d => {
              const p = ua.duaProgress.find(dp => dp.amolDuaId === d.id);
              let duaCompleted = false;
              if (p && p.isCompleted) {
                 if (isDaily) {
                    const dDate = new Date(p.completedAt || p.updatedAt);
                    dDate.setHours(0,0,0,0);
                    if (dDate.getTime() === today.getTime()) {
                       duaCompleted = true;
                    }
                 } else {
                    duaCompleted = true;
                 }
              }
              return { ...d, isCompleted: duaCompleted };
           });
           
           const completedCount = duasWithStatus.filter(d => d.isCompleted).length;
           displayProgress = amol.duas.length > 0 ? (completedCount / amol.duas.length) * 100 : 0;
           duaProgress = {
              total: amol.duas.length,
              completed: completedCount,
              items: duasWithStatus
           };
        }

        return {
          id: ua.id,
          amolId: amol.id,
          title: amol.title,
          description: amol.description,
          type: amol.amolType,
          targetCount: amol.targetCount,
          currentProgress: Math.round(displayProgress),
          isCompleted,
          isCompletedToday,
          pointsEarned: ua.pointsEarned,
          category: amol.category,
          imageUrl: amol.imageUrl ? generateImageUrl(amol.imageUrl) : null,
          dhikr: amol.dhikr,
          duas: duaProgress ? duaProgress.items : [],
          duaProgressSummary: duaProgress ? { total: duaProgress.total, completed: duaProgress.completed } : null
        };
      });

      // Filter out non-recurring completed tasks from previous days
      return todayAmols.filter(a => {
         if (a.isCompleted && !a.isCompletedToday) {
             // Completed in past, and not daily reset -> hide
             return false;
         }
         return true;
      });

    } catch (error) {
      console.error('Get Today Amols Error:', error);
      throw new ApiError(500, 'Failed to fetch today amols', ErrorCodes.DATABASE_ERROR);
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

      // Check and reset statuses for daily/weekly/monthly amols
      const processedAmols = await Promise.all(userAmols.map(async (ua) => {
        return await this.checkAndResetAmolStatus(ua);
      }));

      const total = await prisma.userAmol.count({ where });

      return {
        userAmols: processedAmols.map(userAmol => ({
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

      if (userAmol.isCompleted && userAmol.amol.completionType !== 'reset') {
        // Check if we can reset based on time
        const completionType = userAmol.amol.completionType || 'incremental';
        let canRecomplete = false;
        
        if (['daily_reset', 'weekly_reset', 'monthly_reset'].includes(completionType)) {
            const lastCompleted = new Date(userAmol.lastCompletedDate);
            const now = new Date();
            
            if (completionType === 'daily_reset') {
                const today = new Date(now);
                today.setHours(0, 0, 0, 0);
                if (lastCompleted < today) canRecomplete = true;
            } else if (completionType === 'weekly_reset') {
                const startOfWeek = new Date(now);
                const day = startOfWeek.getDay();
                const diff = startOfWeek.getDate() - day;
                startOfWeek.setDate(diff);
                startOfWeek.setHours(0, 0, 0, 0);
                if (lastCompleted < startOfWeek) canRecomplete = true;
            } else if (completionType === 'monthly_reset') {
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                if (lastCompleted < startOfMonth) canRecomplete = true;
            }
        }

        if (!canRecomplete && completionType !== 'incremental') {
             throw new ApiError(400, 'Amol already completed', ErrorCodes.VALIDATION_ERROR);
        }
      }

      // Handle completion types logic
      const completionType = userAmol.amol.completionType || 'incremental'; // Default fallback

      if (completionType === 'daily_reset') {
        const lastCompleted = userAmol.lastCompletedDate;
        if (lastCompleted) {
          const today = new Date();
          const lastDate = new Date(lastCompleted);
          
          if (today.toDateString() === lastDate.toDateString() && userAmol.isCompleted) {
             throw new ApiError(400, 'You can only complete this Amol once per day', ErrorCodes.VALIDATION_ERROR);
          }
        }
      } else if (completionType === 'time_restricted') {
        // Check if current time is within schedule
        // Assuming schedules are stored in UserAmolSchedule
        const schedules = await prisma.userAmolSchedule.findMany({
          where: { userAmolId: userAmolId, isActive: true }
        });

        if (schedules.length > 0) {
          const now = new Date();
          const currentTime = now.getHours() * 60 + now.getMinutes(); // Minutes since midnight
          let isWithinTime = false;

          for (const schedule of schedules) {
             if (schedule.startTime && schedule.endTime) {
               const [startH, startM] = schedule.startTime.split(':').map(Number);
               const [endH, endM] = schedule.endTime.split(':').map(Number);
               const startTotal = startH * 60 + startM;
               const endTotal = endH * 60 + endM;

               if (currentTime >= startTotal && currentTime <= endTotal) {
                 isWithinTime = true;
                 break;
               }
             }
          }

          if (!isWithinTime) {
             throw new ApiError(400, 'This Amol can only be completed within the scheduled time', ErrorCodes.VALIDATION_ERROR);
          }
        }
      }

      // Calculate new progress
      let newProgress = userAmol.currentProgress;
      if (completionData.incrementProgress) {
        newProgress = Math.min(100, userAmol.currentProgress + completionData.incrementProgress);
      } else if (completionData.setProgress !== undefined) {
        newProgress = Math.min(100, Math.max(0, completionData.setProgress));
      }

      const isCompleted = newProgress >= 100;

      // Prepare update data
      const updateData = {
          currentProgress: newProgress,
          isCompleted,
          completedAt: isCompleted ? new Date() : null
      };

      // Reset logic for 'reset' type: if completed, we might want to allow it to be 'completed' again immediately 
      // or just track it as a new completion. 
      // The requirement says: "if its reset and user can complete as much can do"
      // This implies if they hit 100%, it counts as a completion, but then resets to 0? 
      // Or simply stays at 100% but allows another 'markCompletion' call?
      // Typically 'reset' means once 100% is reached, it resets to 0 so they can start again.
      // Let's implement auto-reset if type is 'reset' and isCompleted becomes true.

      if (isCompleted && completionType === 'reset') {
         // Auto-reset for continuous completion
         updateData.currentProgress = 0;
         updateData.isCompleted = false;
         // We should probably log the completion somewhere else if we reset it, 
         // but `userAmolActivity` below logs it.
         // Also update points/streak if needed.
         // If we reset, `completedAt` should be updated to show LAST completion time?
         updateData.lastCompletedDate = new Date();
      }

      // If reset type, and we are completing it now, update lastCompletedDate
      if (isCompleted && ['daily_reset', 'weekly_reset', 'monthly_reset'].includes(completionType)) {
         updateData.lastCompletedDate = new Date();
      }

      // Update user Amol
      const updatedUserAmol = await prisma.userAmol.update({
        where: { id: userAmolId },
        data: updateData,
        include: {
          amol: {
            include: {
              category: true
            }
          }
        }
      });

      // Log completion activity
      // Check if userAmolActivity exists before creating
      try {
        await prisma.userAmolActivity.create({
          data: {
            userAmolId,
            activityType: isCompleted ? 'completed' : 'progress_update',
            description: completionData.notes || `Progress updated to ${newProgress}%`,
            progressBefore: userAmol.currentProgress,
            progressAfter: newProgress
          }
        });
      } catch (logError) {
        // If logging fails (e.g. table doesn't exist), just log error and continue
        // console.error('Failed to log activity:', logError.message);
      }

      // Award points if needed (especially for reset/daily_reset where we might not mark as completed permanently)
      if (isCompleted && (completionType === 'reset' || completionType === 'daily_reset')) {
        if (userAmol.amol.rewardPoints > 0) {
           await prisma.$transaction(async (tx) => {
             await tx.user.update({
               where: { id: userId },
               data: { totalPoints: { increment: userAmol.amol.rewardPoints } }
             });

             await tx.userTransaction.create({
               data: {
                 userId,
                 amount: userAmol.amol.rewardPoints,
                 type: 'EARN',
                 description: `Completed ${userAmol.amol.title}`,
                 metadata: JSON.stringify({ 
                   amolId: userAmol.amol.id, 
                   title: userAmol.amol.title,
                   category: userAmol.amol.category?.name
                 })
               }
             });
           });
        }
      }

      if (isCompleted && updatedUserAmol.amol?.id) {
        const pendingTask = await prisma.userTask.findFirst({
          where: {
            userId,
            amolId: updatedUserAmol.amol.id,
            status: { not: 'COMPLETED' }
          },
          orderBy: { dueDate: 'asc' }
        });

        if (pendingTask?.adminId) {
          await prisma.userTask.update({
            where: { id: pendingTask.id },
            data: { status: 'COMPLETED' }
          });

          const child = await prisma.user.findUnique({
            where: { id: userId },
            select: { firstName: true, lastName: true }
          });

          const childName = [child?.firstName, child?.lastName].filter(Boolean).join(' ') || 'Your child';

          await notificationService.createNotification(pendingTask.adminId, {
            title: 'Task Completed',
            message: `${childName} completed: ${pendingTask.title}`,
            notificationType: 'TASK_COMPLETED',
            data: {
              taskId: pendingTask.id,
              childId: userId,
              amolId: pendingTask.amolId
            }
          });
        }
      }

      return updatedUserAmol;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('Completion error:', error); // Add logging for debugging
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
              category: true,
              quranSelections: true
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

      // Check if Amol has Quran Selections
      const hasQuranSelection = userAmol.amol.quranSelections && userAmol.amol.quranSelections.length > 0;

      let quranProgress = null;

      // Force calculation if quranSelections exist OR if user explicitly wants to see quran progress
      // But logic says "if have quranSelections". 
      // Maybe the issue is `userAmol.amol.quranSelections` is not loaded or empty?
      // It is included in `include: { amol: { include: { quranSelections: true } } }` above.

      if (hasQuranSelection) {
        const selection = userAmol.amol.quranSelections[0];

        // Determine the scope based on selection type
        let scopeAyahs = [];
        if (selection.selectionType === 'JUZ') {
          scopeAyahs = await prisma.quranAyah.findMany({
            where: { juz: selection.juzNumber },
            select: { surahNumber: true, numberInSurah: true, juz: true }
          });
        } else if (selection.selectionType === 'SURAH') {
          scopeAyahs = await prisma.quranAyah.findMany({
            where: { surahNumber: selection.surahNumber },
            select: { surahNumber: true, numberInSurah: true, juz: true }
          });
        } else if (selection.selectionType === 'RANGE') {
          scopeAyahs = await prisma.quranAyah.findMany({
            where: {
              surahNumber: selection.surahNumber,
              numberInSurah: {
                gte: selection.startAyahNumber,
                lte: selection.endAyahNumber
              }
            },
            select: { surahNumber: true, numberInSurah: true, juz: true }
          });
        } else if (selection.selectionType === 'LIST') {
          // Handle LIST type if needed, for now simpler logic
        }

        // Even if scopeAyahs is empty (shouldn't be), we might want to return structure?
        // But usually if selection exists, scopeAyahs should be populated.

        if (scopeAyahs.length >= 0) {
          // --- Hybrid Stats Calculation ---
          // Root fields: Scoped to Amol (specific goal)
          // Juz list: Global Quran stats (context)

          // 1. Global Stats Preparation
          // Get total ayahs count per Juz (Global)
          const globalAyahsPerJuz = await prisma.quranAyah.groupBy({
            by: ['juz'],
            _count: { id: true }
          });
          const globalTotalMap = {};
          globalAyahsPerJuz.forEach(g => globalTotalMap[g.juz] = g._count.id);

          // Get ALL completed ayahs for this user (Global)
          const allUserProgress = await prisma.userQuranProgress.findMany({
            where: { userId, isCompleted: true },
            select: { surahNumber: true, ayahNumber: true }
          });

          // Map Ayahs to Juz (Global)
          const allAyahs = await prisma.quranAyah.findMany({
            select: { surahNumber: true, numberInSurah: true, juz: true }
          });
          const ayahToJuzMap = new Map();
          allAyahs.forEach(a => ayahToJuzMap.set(`${a.surahNumber}:${a.numberInSurah}`, a.juz));

          // Calculate Global Completion per Juz
          const globalCompletedMap = {};
          allUserProgress.forEach(p => {
            const juz = ayahToJuzMap.get(`${p.surahNumber}:${p.ayahNumber}`);
            if (juz) {
              if (!globalCompletedMap[juz]) globalCompletedMap[juz] = 0;
              globalCompletedMap[juz]++;
            }
          });

          // 2. Generate Full Juz List (Global Stats)
          const allJuzs = await prisma.quranJuz.findMany({
            orderBy: { number: 'asc' },
            select: { number: true, name: true }
          });
          const juzMetaMap = new Map(allJuzs.map(j => [j.number, j]));

          const juzsList = [];
          for (let i = 1; i <= 30; i++) {
            const meta = juzMetaMap.get(i);
            const total = globalTotalMap[i] || 0;
            const completed = globalCompletedMap[i] || 0;

            juzsList.push({
              juzNumber: i,
              name: meta?.name || `Juz ${i}`,
              totalAyahs: total,
              completedAyahs: completed,
              percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
              isCompleted: total > 0 && completed >= total
            });
          }

          // --- Global Stats (Root Fields) ---
          // User wants the main quranProgress to reflect global Quran status, not just the scope.
          // Summing up global totals.
          const globalTotalAyahs = Object.values(globalTotalMap).reduce((a, b) => a + b, 0);
          const globalCompletedAyahs = allUserProgress.length;

          quranProgress = {
            totalAyahs: globalTotalAyahs,
            completedAyahs: globalCompletedAyahs,
            percentage: globalTotalAyahs > 0 ? Math.round((globalCompletedAyahs / globalTotalAyahs) * 100) : 0,
            isCompleted: globalTotalAyahs > 0 && globalCompletedAyahs >= globalTotalAyahs,
            juzs: juzsList
          };
        }
      }

      return {
        ...userAmol,
        quranProgress,
        amol: {
          ...userAmol.amol,
          imageUrl: userAmol.amol.imageUrl ? generateImageUrl(userAmol.amol.imageUrl, 'amol') : null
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

      // Delete user participation (Cascade will handle related data like reminders and schedules)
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
  async removeFromWishlist(userId, amolId) {
    const wishlistItem = await prisma.userAmolWishlist.findFirst({
      where: {
        amolId: amolId,
        userId: userId
      }
    });

    if (!wishlistItem) {
      throw new ApiError(404, 'Wishlist item not found');
    }

    await prisma.userAmolWishlist.delete({
      where: { id: wishlistItem.id }
    });

    return { success: true };
  }

  /**
   * Get user's prayer times for today
   */
  async getUserPrayerTimes(userId, options = {}) {
    const { date = new Date().toISOString().split('T')[0], latitude, longitude } = options;

    // Get user's location from profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        locationCity: true,
        locationCountry: true,
        timezone: true
      }
    });

    // if (!user || !user.locationCity || !user.locationCountry) {
    //   throw new ApiError(400, 'User location not set. Please update your profile with city and country information.');
    // }

    // Use the existing prayer service to get prayer times
    const prayerService = require('./prayerService');

    // For now, we'll use a geocoding approach or default coordinates based on city/country
    // This is a simplified approach - in production you'd want to geocode the city/country
    const prayerTimes = await prayerService.getPrayerTimes({
      latitude,
      longitude,
      city: user.locationCity,
      country: user.locationCountry,
      date,
      method: 'MWL',
      userId,
      timezone: user.timezone,
    });

    return {
      ...prayerTimes,
      locationCity: user?.locationCity,
      locationCountry: user?.locationCountry
    };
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
   * Complete a prayer
   */
  async completePrayer(userId, { prayerName, date, prayerTime }) {
    // Validate prayer name
    const validPrayerNames = ['FAJR', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA'];
    if (!prayerName || !validPrayerNames.includes(prayerName.toUpperCase())) {
      throw new ApiError(400, 'Invalid prayer name', ErrorCodes.VALIDATION_ERROR);
    }

    const prayerDate = date ? new Date(date) : new Date();
    
    // Check if already completed
    const startOfDay = new Date(prayerDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(prayerDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingLog = await prisma.prayerLog.findFirst({
      where: {
        userId,
        prayerName: prayerName.toUpperCase(),
        prayerDate: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });

    if (existingLog) {
      return existingLog;
    }

    // Create log
    const log = await prisma.prayerLog.create({
      data: {
        userId,
        prayerName: prayerName.toUpperCase(),
        prayerDate: prayerDate,
        prayerTime: prayerTime ? new Date(prayerTime) : new Date(),
        notes: 'Completed via App'
      }
    });

    return log;
  }

  /**
   * Get prayer logs
   */
  async getPrayerLogs(userId, { date, startDate, endDate }) {
    const where = {
      userId
    };

    if (date) {
      const targetDate = new Date(date);
      const start = new Date(targetDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(targetDate);
      end.setHours(23, 59, 59, 999);
      
      where.prayerDate = {
        gte: start,
        lte: end
      };
    } else if (startDate || endDate) {
      where.prayerDate = {};
      if (startDate) {
          where.prayerDate.gte = new Date(startDate);
      }
      if (endDate) {
          const end = new Date(endDate);
          // If just a date string provided (no time), set to end of day
          if (!endDate.includes('T') && !endDate.includes(':')) {
              end.setHours(23, 59, 59, 999);
          }
          where.prayerDate.lte = end;
      }
    }

    const logs = await prisma.prayerLog.findMany({
      where,
      orderBy: {
        prayerDate: 'desc'
      }
    });

    return logs;
  }

  /**
   * Get available Dhikrs (Sets)
   */
  async getDhikrs() {
    const dhikrs = await prisma.dhikr.findMany({
      where: { isActive: true },
      include: {
        amol: {
          select: {
            title: true,
            description: true,
            imageUrl: true
          }
        }
      }
    });
    return dhikrs;
  }

  /**
   * Complete Dhikr (Log entry) and update Amol progress
   */
  async completeDhikr(userId, { amolId, count, date }) {
    // 1. Find Dhikr associated with this Amol
    const dhikr = await prisma.dhikr.findUnique({
      where: { amolId: amolId }
    });

    if (!dhikr) {
      throw new ApiError(404, 'Dhikr not found for this Amol', ErrorCodes.NOT_FOUND);
    }

    const logDate = date ? new Date(date) : new Date();
    const completedCount = count || dhikr.targetCount;

    // 2. Create Dhikr Log
    const log = await prisma.dhikrLog.create({
      data: {
        userId,
        dhikrId: dhikr.id,
        count: completedCount,
        date: logDate
      }
    });

    // 3. Update UserAmol progress and award points
    // Check if user is participating in this Amol
    let userAmol = await prisma.userAmol.findFirst({
      where: {
        userId,
        amolId
      },
      include: {
        amol: true
      }
    });

    // If not joined, join automatically? Or throw error?
    // Let's assume we should throw error if not joined, as usually join is explicit.
    // However, for better UX, maybe we should auto-join if it's a Dhikr?
    // User said "complete Dhikr should be by amol id so the amol also complete and the user get the points"
    // Assuming user has joined. If not, we can't really track "progress" on UserAmol.
    
    if (!userAmol) {
       // Optional: Auto-join
       // For now, let's auto-join to ensure points can be awarded
       userAmol = await this.joinAmol(userId, amolId);
       // Re-fetch to include amol details needed for logic below
       userAmol = await prisma.userAmol.findFirst({
        where: { id: userAmol.id },
        include: { amol: true }
       });
    }

    // Use incrementDhikrProgress logic to update progress/points
    // We can reuse incrementDhikrProgress or implement similar logic here.
    // Let's implement logic here to ensure it handles the specific 'count' provided.
    
    const incrementAmount = completedCount;
    const newCurrentProgress = userAmol.currentProgress + incrementAmount;
    const isCompleted = newCurrentProgress >= userAmol.amol.targetCount;
    
    // Prepare update data
    const updateData = {
        currentProgress: newCurrentProgress,
        isCompleted: isCompleted, // Only mark completed if target reached
        lastCompletedDate: new Date(),
        pointsEarned: userAmol.pointsEarned // Start with existing
    };

    if (isCompleted) {
        updateData.completedAt = new Date();
        // Check if we should add points
        // Only add points if not already completed OR if it's a reset type
        const completionType = userAmol.amol.completionType || 'incremental';
        
        if (!userAmol.isCompleted || completionType === 'reset' || completionType === 'daily_reset') {
             // Add points to UserAmol record tracking
             updateData.pointsEarned = userAmol.pointsEarned + userAmol.amol.rewardPoints;
             
             // Add points to User profile
             await prisma.$transaction(async (tx) => {
               await tx.user.update({
                 where: { id: userId },
                 data: {
                    totalPoints: {
                        increment: userAmol.amol.rewardPoints
                    }
                 }
               });

               await tx.userTransaction.create({
                 data: {
                   userId,
                   amount: userAmol.amol.rewardPoints,
                   type: 'EARN',
                   description: `Completed Dhikr ${userAmol.amol.title}`,
                   metadata: JSON.stringify({ 
                     amolId: userAmol.amol.id, 
                     title: userAmol.amol.title
                   })
                 }
               });
             });
        }
        
        // Handle reset logic
        if (completionType === 'reset') {
            updateData.currentProgress = 0;
            updateData.isCompleted = false;
        }
    }

    await prisma.userAmol.update({
        where: { id: userAmol.id },
        data: updateData
    });

    return log;
  }

  /**
   * Get Dhikr Logs
   */
  async getDhikrLogs(userId, { dhikrId, date, startDate, endDate }) {
    const where = {
      userId
    };

    if (dhikrId) {
      where.dhikrId = dhikrId;
    }

    if (date) {
      const targetDate = new Date(date);
      const start = new Date(targetDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(targetDate);
      end.setHours(23, 59, 59, 999);
      
      where.date = {
        gte: start,
        lte: end
      };
    } else if (startDate || endDate) {
      where.date = {};
      if (startDate) {
          where.date.gte = new Date(startDate);
      }
      if (endDate) {
          const end = new Date(endDate);
          if (!endDate.includes('T') && !endDate.includes(':')) {
              end.setHours(23, 59, 59, 999);
          }
          where.date.lte = end;
      }
    }

    const logs = await prisma.dhikrLog.findMany({
      where,
      include: {
        dhikr: {
          select: {
            title: true,
            targetCount: true
          }
        }
      },
      orderBy: {
        date: 'desc'
      }
    });

    return logs;
  }

  /**
   * Delete Dhikr Log
   */
  async deleteDhikrLog(userId, logId) {
    const log = await prisma.dhikrLog.findFirst({
      where: {
        id: logId,
        userId
      }
    });

    if (!log) {
      throw new ApiError(404, 'Dhikr log not found', ErrorCodes.NOT_FOUND);
    }

    await prisma.dhikrLog.delete({
      where: { id: logId }
    });

    return true;
  }

  /**
   * Get User Amol Duas and Progress
   */
  async getUserAmolDuas(userId, userAmolId) {
    const userAmol = await prisma.userAmol.findFirst({
      where: {
        id: userAmolId,
        userId
      },
      include: {
        amol: {
          include: {
            duas: {
              orderBy: {
                orderIndex: 'asc'
              }
            }
          }
        },
        duaProgress: true
      }
    });

    if (!userAmol) {
      throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
    }

    // Map progress to duas
    const progressMap = new Map();
    userAmol.duaProgress.forEach(p => {
      progressMap.set(p.amolDuaId, p.isCompleted);
    });

    const duasWithProgress = userAmol.amol.duas.map(dua => ({
      ...dua,
      isCompleted: progressMap.get(dua.id) || false
    }));

    // Calculate overall progress
    const totalDuas = duasWithProgress.length;
    const completedDuas = duasWithProgress.filter(d => d.isCompleted).length;
    const progressPercentage = totalDuas > 0 ? (completedDuas / totalDuas) * 100 : 0;

    return {
      duas: duasWithProgress,
      totalDuas,
      completedDuas,
      progressPercentage,
      isAmolCompleted: userAmol.isCompleted
    };
  }

  /**
   * Complete a Dua Ayah
   */
  async completeDuaAyah(userId, userAmolId, duaId) {
    // Verify ownership
    const userAmol = await prisma.userAmol.findFirst({
      where: {
        id: userAmolId,
        userId
      },
      include: {
        amol: {
          include: {
            duas: true
          }
        }
      }
    });

    if (!userAmol) {
      throw new ApiError(404, 'User Amol not found', ErrorCodes.NOT_FOUND);
    }

    // Verify Dua exists in this Amol
    const dua = userAmol.amol.duas.find(d => d.id === duaId);
    if (!dua) {
      throw new ApiError(404, 'Dua not found in this Amol', ErrorCodes.NOT_FOUND);
    }

    // Upsert progress
    await prisma.userDuaProgress.upsert({
      where: {
        userAmolId_amolDuaId: {
          userAmolId,
          amolDuaId: duaId
        }
      },
      update: {
        isCompleted: true,
        completedAt: new Date()
      },
      create: {
        userAmolId,
        amolDuaId: duaId,
        isCompleted: true,
        completedAt: new Date()
      }
    });

    // Check overall progress
    const allProgress = await prisma.userDuaProgress.findMany({
      where: {
        userAmolId,
        isCompleted: true
      }
    });

    const completedCount = allProgress.length; // This might count duplicates if data integrity issue, but unique constraint prevents it
    // Wait, allProgress query above fetches ALL completed for this userAmol.
    // userAmol.amol.duas has all required duas.
    // Need to check if ALL required are completed.
    
    // Better way: Count completed distinct duaIds that belong to this amol
    // Since unique constraint exists on userAmolId_amolDuaId, count is safe.
    
    const totalRequired = userAmol.amol.duas.length;
    const isAllCompleted = completedCount >= totalRequired;

    // Update UserAmol progress
    const updateData = {
      currentProgress: completedCount, // Store count of completed ayahs
      lastCompletedDate: new Date()
    };

    if (isAllCompleted && !userAmol.isCompleted) {
      updateData.isCompleted = true;
      updateData.completedAt = new Date();
      updateData.pointsEarned = userAmol.pointsEarned + userAmol.amol.rewardPoints;

      // Award points to user
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: {
            totalPoints: {
              increment: userAmol.amol.rewardPoints
            }
          }
        });

        await tx.userTransaction.create({
          data: {
            userId,
            amount: userAmol.amol.rewardPoints,
            type: 'EARN',
            description: `Completed Dua ${userAmol.amol.title}`,
            metadata: JSON.stringify({ 
              amolId: userAmol.amol.id, 
              title: userAmol.amol.title
            })
          }
        });
      });
    }

    const updatedUserAmol = await prisma.userAmol.update({
      where: { id: userAmolId },
      data: updateData
    });

    return {
      success: true,
      duaId,
      isCompleted: true,
      amolProgress: {
        total: totalRequired,
        completed: completedCount,
        isAmolCompleted: updatedUserAmol.isCompleted
      }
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
        maxMembers: data.maxMembers || 50,
        isPrivate: data.isPrivate || false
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

  // Get all groups for a user
  async getGroups(userId) {
    const groups = await prisma.amolGroup.findMany({
      where: {
        members: {
          some: {
            userId
          }
        }
      },
      include: {
        amol: {
          select: {
            id: true,
            title: true,
            imageUrl: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        },
        members: {
          select: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true
              }
            },
            joinedAt: true,
            contribution: true
          },
          take: 5 // Limit members preview
        },
        _count: {
          select: {
            members: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return {
      groups,
      pagination: {
        total: groups.count,
      }
    };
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
          creator: {
            select: {
              id: true,
              // username: true, // Username field does not exist in User model
              firstName: true,
              lastName: true
            }
          },
          members: {
            select: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  profilePicture: true
                }
              },
              joinedAt: true,
              contribution: true
            },
            take: 5 // Limit members preview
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
   * Get all public Amol groups
   */
  async getAllPublicGroups(options = {}) {
    const { page = 1, limit = 20, search } = options;
    const skip = (page - 1) * limit;

    const where = {
      isPrivate: false,
      isActive: true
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
          amol: {
            select: {
              id: true,
              title: true,
              imageUrl: true
            }
          },
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          members: {
            select: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  profilePicture: true
                }
              },
              joinedAt: true,
              contribution: true
            },
            take: 5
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
   * Get Group Details
   */
  async getGroupDetails(groupId) {
    const group = await prisma.amolGroup.findUnique({
      where: { id: groupId },
      include: {
        amol: {
          select: {
            id: true,
            title: true,
            imageUrl: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        },
        members: {
          select: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true
              }
            },
            joinedAt: true,
            contribution: true
          },
          orderBy: {
            joinedAt: 'asc'
          }
        },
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

    return group;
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
            // username: true, // Username field does not exist in User model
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
   * Update Amol Group
   */
  async updateAmolGroup(userId, groupId, updateData) {
    // Find group and check ownership
    const group = await prisma.amolGroup.findUnique({
      where: { id: groupId }
    });

    if (!group) {
      throw new ApiError(404, 'Group not found');
    }

    if (group.createdBy !== userId) {
      throw new ApiError(403, 'You are not authorized to update this group');
    }

    const updatedGroup = await prisma.amolGroup.update({
      where: { id: groupId },
      data: {
        name: updateData.name,
        description: updateData.description,
        maxMembers: updateData.maxMembers,
        isPrivate: updateData.isPrivate
      }
    });

    return updatedGroup;
  }

  /**
   * Delete Amol Group
   */
  async deleteAmolGroup(userId, groupId) {
    // Find group and check ownership
    const group = await prisma.amolGroup.findUnique({
      where: { id: groupId }
    });

    if (!group) {
      throw new ApiError(404, 'Group not found');
    }

    if (group.createdBy !== userId) {
      throw new ApiError(403, 'You are not authorized to delete this group');
    }

    await prisma.amolGroup.delete({
      where: { id: groupId }
    });

    return true;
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
                // username: true, // Username field does not exist in User model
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

      if (userAmol.isCompleted && userAmol.amol.completionType !== 'reset') {
        throw new ApiError(400, 'Amol already completed', ErrorCodes.VALIDATION_ERROR);
      }

      // Handle completion types logic (similar to markCompletion)
      const completionType = userAmol.amol.completionType || 'incremental';

      if (completionType === 'daily_reset') {
        const lastCompleted = userAmol.lastCompletedDate;
        if (lastCompleted) {
          const today = new Date();
          const lastDate = new Date(lastCompleted);
          
          if (today.toDateString() === lastDate.toDateString() && userAmol.isCompleted) {
             throw new ApiError(400, 'You can only complete this Amol once per day', ErrorCodes.VALIDATION_ERROR);
          }
        }
      }

      const incrementAmount = incrementData.incrementValue || 1;
      if (incrementAmount <= 0) {
        throw new ApiError(400, 'Increment amount must be positive', ErrorCodes.VALIDATION_ERROR);
      }

      // Calculate new progress based on target count
      const newCurrentProgress = userAmol.currentProgress + incrementAmount;
      const progressPercentage = Math.min(100, (newCurrentProgress / userAmol.amol.targetCount) * 100);
      const isCompleted = newCurrentProgress >= userAmol.amol.targetCount;

      // Prepare update data
      const updateData = {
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
      };

      // Reset logic for 'reset' type
      if (isCompleted && completionType === 'reset') {
         updateData.currentProgress = 0;
         updateData.isCompleted = false;
         updateData.lastCompletedDate = new Date();
      }

      // If daily_reset, and we are completing it now
      if (isCompleted && completionType === 'daily_reset') {
         updateData.lastCompletedDate = new Date();
      }

      // Update user Amol
      const updatedUserAmol = await prisma.userAmol.update({
        where: { id: userAmolId },
        data: updateData,
        include: {
          amol: {
            include: {
              category: true
            }
          }
        }
      });

      // Award points to user if completed
      // Also handle points for 'reset' types even if isCompleted is reset to false
      if (isCompleted && (userAmol.pointsEarned === 0 || completionType === 'reset' || completionType === 'daily_reset')) {
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: userId },
            data: {
              totalPoints: {
                increment: userAmol.amol.rewardPoints
              }
            }
          });

          await tx.userTransaction.create({
             data: {
               userId,
               amount: userAmol.amol.rewardPoints,
               type: 'EARN',
               description: `Completed ${userAmol.amol.title}`,
               metadata: JSON.stringify({ 
                 amolId: userAmol.amol.id, 
                 title: userAmol.amol.title,
                 category: userAmol.amol.category?.name
               })
             }
          });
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

  //incrementDhikrProgress
  async incrementDhikrProgress(userId, userAmolId, incrementData) {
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

      if (userAmol.isCompleted && userAmol.amol.completionType !== 'reset') {
        throw new ApiError(400, 'Amol already completed', ErrorCodes.VALIDATION_ERROR);
      }
      
      const completionType = userAmol.amol.completionType || 'incremental';

      if (completionType === 'daily_reset') {
        const lastCompleted = userAmol.lastCompletedDate;
        if (lastCompleted) {
          const today = new Date();
          const lastDate = new Date(lastCompleted);
          
          if (today.toDateString() === lastDate.toDateString() && userAmol.isCompleted) {
             throw new ApiError(400, 'You can only complete this Amol once per day', ErrorCodes.VALIDATION_ERROR);
          }
        }
      }

      const incrementAmount = incrementData.incrementValue || 1;
      if (incrementAmount <= 0) {
        throw new ApiError(400, 'Increment amount must be positive', ErrorCodes.VALIDATION_ERROR);
      }

      // Calculate new progress based on target count
      // For Dhikr, we use the Dhikr model's target count if available, otherwise fallback to Amol's targetCount
      const targetCount = userAmol.amol.dhikr ? userAmol.amol.dhikr.targetCount : userAmol.amol.targetCount;

      const newCurrentProgress = userAmol.currentProgress + incrementAmount;
      const progressPercentage = Math.min(100, (newCurrentProgress / targetCount) * 100);
      const isCompleted = newCurrentProgress >= targetCount;

      // Prepare update data
      const updateData = {
          currentProgress: newCurrentProgress,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
          lastCompletedDate: isCompleted ? new Date() : userAmol.lastCompletedDate,
          updatedAt: new Date(),
          ...(isCompleted && {
            pointsEarned: userAmol.amol.rewardPoints
          })
      };

      // Reset logic for 'reset' type
      if (isCompleted && completionType === 'reset') {
         updateData.currentProgress = 0;
         updateData.isCompleted = false;
         updateData.lastCompletedDate = new Date();
      }

      // If daily_reset, and we are completing it now
      if (isCompleted && completionType === 'daily_reset') {
         updateData.lastCompletedDate = new Date();
      }

      // Update userAmol
      const updatedUserAmol = await prisma.userAmol.update({
        where: { id: userAmolId },
        data: updateData
      });

      // If completed, update user points
      if (isCompleted) {
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: userId },
            data: {
              totalPoints: {
                increment: userAmol.amol.rewardPoints || 0
              }
            }
          });

          if ((userAmol.amol.rewardPoints || 0) > 0) {
            await tx.userTransaction.create({
              data: {
                userId,
                amount: userAmol.amol.rewardPoints || 0,
                type: 'EARN',
                description: `Completed Dhikr ${userAmol.amol.title}`,
                metadata: JSON.stringify({ 
                  amolId: userAmol.amol.id, 
                  title: userAmol.amol.title
                })
              }
            });
          }
        });
      }

      return updatedUserAmol;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to increment dhikr progress', ErrorCodes.DATABASE_ERROR);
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
   * Import Surah from Edition
   * @deprecated Moved to QuranImportService
   */
  async importSurahFromEdition(editionId, number, totalPoints = null, hadith = null) {
    const quranImportService = require('./quranImportService');
    return quranImportService.importSurahFromEdition(editionId, number, totalPoints, hadith);
  }

  /**
   * Import Juz from Edition
   * @deprecated Moved to QuranImportService
   */
  async importJuzFromEdition(editionId, number) {
    const quranImportService = require('./quranImportService');
    return quranImportService.importJuzFromEdition(editionId, number);
  }
}
module.exports = new AmolService();
