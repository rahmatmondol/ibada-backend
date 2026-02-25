const amolService = require('./amolService');
const quranImportService = require('./quranImportService');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { getPrismaClient } = require('../config/database');

const prisma = getPrismaClient();

class AmolAdminService {
  getAmols(params) { return amolService.getAmols(params); }
  getAmolById(id, userId) { return amolService.getAmolById(id, userId); }
  createAmol(data) { return amolService.createAmol(data); }
  updateAmol(id, data) { return amolService.updateAmol(id, data); }
  deleteAmol(id) { return amolService.deleteAmol(id); }

  getCategories(options) { return amolService.getCategories(options); }
  getSubCategories(categoryId) { return amolService.getSubCategories(categoryId); }
  getAllSubCategories() { return amolService.getAllSubCategories(); }
  getCategory(id) { return amolService.getCategory(id); }
  getSubCategory(id) { return amolService.getSubCategory(id); }
  createCategory(data) { return amolService.createCategory(data); }
  createSubCategory(data) { return amolService.createSubCategory(data); }
  updateCategory(id, data) { return amolService.updateCategory(id, data); }
  updateSubCategory(id, data) { return amolService.updateSubCategory(id, data); }
  deleteCategory(id) { return amolService.deleteCategory(id); }
  deleteSubCategory(id) { return amolService.deleteSubCategory(id); }

  setJuzSelection(amolId, juzNumber) { return amolService.setJuzSelection(amolId, juzNumber); }
  getJuzSelection(amolId) { return amolService.getJuzSelection(amolId); }
  deleteJuzSelection(amolId) { return amolService.deleteJuzSelection(amolId); }

  setAyahAudio(surahNumber, ayahNumber, filename) { return amolService.setAyahAudio(surahNumber, ayahNumber, filename); }
  setAyahTranslations(surahNumber, ayahNumber, translations) { return amolService.setAyahTranslations(surahNumber, ayahNumber, translations); }
  setSurahMetadata(number, data) { return amolService.setSurahMetadata(number, data); }
  setJuzMetadata(number, data) { return amolService.setJuzMetadata(number, data); }
  setAyahMetadata(surahNumber, ayahNumber, data) { return amolService.setAyahMetadata(surahNumber, ayahNumber, data); }

  // import surah from edition
  importSurahFromEdition(editionId, number, totalPoints = null, hadith = null) { return quranImportService.importSurahFromEdition(editionId, number, totalPoints, hadith); }
  importJuzFromEdition(editionId, number) { return quranImportService.importJuzFromEdition(editionId, number); }

  listEditionLanguages() { return amolService.listEditionLanguages(); }
  listEditionsByLanguage(language) { return amolService.listEditionsByLanguage(language); }
  listEditionTypes() { return amolService.listEditionTypes(); }
  listEditionsByType(type) { return amolService.listEditionsByType(type); }
  listEditionFormats() { return amolService.listEditionFormats(); }
  listEditionsByFormat(format) { return amolService.listEditionsByFormat(format); }

  // get all zuzs
  async getJuzs() {
    try {
      const data = await prisma.quranJuz.findMany({
        orderBy: { number: 'asc' },
        select: {
          id: true,
          number: true,
          name: true,
          surahCount: true,
          startSurahNumber: true,
          startAyahNumber: true,
          endSurahNumber: true,
          endAyahNumber: true,
        }
      });
      return data;
    } catch (error) {
      throw new ApiError(500, 'Failed to get Juzs', ErrorCodes.DATABASE_ERROR);
    }
  }

  // delete juz
  async deleteJuz(id) {
    try {
      await prisma.quranJuz.delete({
        where: { id },
      });
    } catch (error) {
      throw new ApiError(500, 'Failed to delete Juz', ErrorCodes.DATABASE_ERROR);
    }
  }

  // update juz
  async updateJuz(id, updateData) {
    try {
      const juz = await prisma.quranJuz.update({
        where: { id },
        data: updateData,
      });
      return juz;
    } catch (error) {
      throw new ApiError(500, 'Failed to update Juz', ErrorCodes.DATABASE_ERROR);
    }
  }

  async getSurahs() {
    try {
      const data = await prisma.quranSurah.findMany({
        orderBy: { number: 'asc' },
      });
      return data;
    } catch (error) {
      throw new ApiError(500, 'Failed to get Surahs', ErrorCodes.DATABASE_ERROR);
    }
  }

  // get ayah by surah number and ayah number
  async getAyah(surahNumber) {
    try {
      const data = await prisma.quranAyah.findMany({
        where: { surahNumber },
        orderBy: { number: 'asc' },
      });
      return data;
    } catch (error) {
      throw new ApiError(500, 'Failed to get Ayah', ErrorCodes.DATABASE_ERROR);
    }
  }

  async updateSurah(id, updateData) {
    try {
      const { number, totalPoints, hadith, ...data } = updateData;
      
      // Use a transaction to update Surah and distribute points if totalPoints is changed
      const result = await prisma.$transaction(async (tx) => {
        // Update Surah
        const surah = await tx.quranSurah.update({
          where: { id },
          data: {
            ...data,
            ...(totalPoints !== undefined && { totalPoints }),
            ...(hadith !== undefined && { hadith })
          }
        });

        // If totalPoints is updated, redistribute points to Ayahs
        if (totalPoints !== undefined && totalPoints !== null) {
          const ayahs = await tx.quranAyah.findMany({
            where: { surahNumber: surah.number },
            orderBy: { numberInSurah: 'asc' }
          });

          const ayahCount = ayahs.length;
          if (ayahCount > 0) {
            const pointsPerAyah = Math.floor(totalPoints / ayahCount);
            const remainder = totalPoints % ayahCount;

            // We need to update each ayah individually because points might differ due to remainder
            // To optimize, we can batch update the base points and then just update the few remainder ones
            // But standard Prisma doesn't support batch update with different values easily without raw SQL
            // Given max ayahs is 286 (Baqarah), a loop of promises is acceptable but not ideal.
            // Let's use a loop for now as it's safe and clear.

            const updates = ayahs.map((ayah, index) => {
              let points = pointsPerAyah;
              if (index < remainder) {
                points += 1;
              }
              return tx.quranAyah.update({
                where: { id: ayah.id },
                data: { point: points }
              });
            });

            await Promise.all(updates);
          }
        }

        return surah;
      });

      return result;
    } catch (error) {
      throw new ApiError(500, 'Failed to update Surah', ErrorCodes.DATABASE_ERROR);
    }
  }

  async deleteSurah(id) {
    try {
      await prisma.$transaction(async (tx) => {
        const surah = await tx.quranSurah.findUnique({ where: { id } });
        if (!surah) {
          throw new ApiError(404, 'Surah not found', ErrorCodes.NOT_FOUND);
        }
        await tx.quranAyah.deleteMany({ where: { surahNumber: surah.number } });
        await tx.amolQuranSelection.updateMany({ where: { surahNumber: surah.number }, data: { surahNumber: null } });
        await tx.quranSurah.delete({ where: { id } });
      });
    } catch (error) {
      throw new ApiError(500, 'Failed to delete Surah', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Bulk create Amols from CSV data
   */
  async bulkCreateAmols(amolsData, createdBy) {
    try {
      return await prisma.$transaction(async (tx) => {
        const results = [];
        for (const data of amolsData) {
          // Validate category
          let categoryId = data.categoryId;
          if (!categoryId && data.categoryName) {
            const category = await tx.amolCategory.findUnique({
              where: { name: data.categoryName }
            });
            if (category) categoryId = category.id;
          }

          if (!categoryId) {
            results.push({ title: data.title, status: 'failed', error: 'Category not found' });
            continue;
          }

          const amolType = data.amolType || 'one_time';

          const duaFieldPattern = /^(label|reference|surahNumber|ayahNumber)_(\d+)$/i;
          const duaBuckets = new Map();
          for (const [key, value] of Object.entries(data)) {
            const match = key.match(duaFieldPattern);
            if (!match) continue;
            const field = match[1];
            const index = parseInt(match[2], 10);
            if (!index || Number.isNaN(index)) continue;
            if (!duaBuckets.has(index)) {
              duaBuckets.set(index, {});
            }
            duaBuckets.get(index)[field] = value;
          }

          const parseNumberField = (value, fieldName) => {
            if (value === undefined || value === '') return null;
            const parsed = parseInt(value, 10);
            if (Number.isNaN(parsed)) {
              throw new Error(`${fieldName} must be a number`);
            }
            return parsed;
          };

          let mappedDuas = null;
          if (duaBuckets.size > 0) {
            try {
              mappedDuas = Array.from(duaBuckets.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([index, dua]) => {
                  const label = dua.label ? String(dua.label).trim() : '';
                  const hasAnyValue = Object.values(dua).some(value => value !== undefined && String(value).trim() !== '');
                  if (hasAnyValue && !label) {
                    throw new Error(`label_${index} is required`);
                  }
                  if (!label) {
                    return null;
                  }
                  return {
                    orderIndex: index - 1,
                    label,
                    text: label,
                    reference: dua.reference ? String(dua.reference).trim() : null,
                    surahNumber: parseNumberField(dua.surahNumber, `surahNumber_${index}`),
                    ayahNumber: parseNumberField(dua.ayahNumber, `ayahNumber_${index}`)
                  };
                })
                .filter(Boolean);
            } catch (error) {
              results.push({ title: data.title, status: 'failed', error: error.message });
              continue;
            }
          }

          if (String(amolType).toLowerCase() === 'dua') {
            const label1 = data.label_1 ? String(data.label_1).trim() : '';
            if (!label1) {
              results.push({ title: data.title, status: 'failed', error: 'label_1 is required for amolType=dua' });
              continue;
            }
          }

          // Validate subcategory
          let subCategoryId = data.subCategoryId;
          if (!subCategoryId && data.subCategoryName) {
            const subCategory = await tx.amolSubCategory.findFirst({
              where: { 
                name: data.subCategoryName,
                categoryId: categoryId
              }
            });
            if (subCategory) subCategoryId = subCategory.id;
          }

          const amolData = {
            title: data.title,
            description: data.description,
            categoryId: categoryId,
            subCategoryId: subCategoryId,
            targetCount: parseInt(data.targetCount || 0),
            targetUnit: data.targetUnit || 'count',
            rewardPoints: parseInt(data.rewardPoints || 0),
            amolType: amolType,
            completionType: data.completionType || 'incremental',
            isActive: data.isActive !== undefined ? (String(data.isActive).toLowerCase() === 'true') : true,
            canGroup: data.canGroup !== undefined ? (String(data.canGroup).toLowerCase() === 'true') : false,
            createdBy: createdBy,
            amolData: data.amolData ? (typeof data.amolData === 'string' ? data.amolData : JSON.stringify(data.amolData)) : null
          };

          if (mappedDuas && mappedDuas.length > 0) {
            amolData.duas = { create: mappedDuas };
          }

          const amol = await tx.amol.create({ data: amolData });
          results.push({ title: amol.title, id: amol.id, status: 'success' });
        }
        return results;
      });
    } catch (error) {
      console.error('Bulk Create Amols Error:', error);
      throw new ApiError(500, `Failed to bulk create Amols: ${error.message}`, ErrorCodes.DATABASE_ERROR);
    }
  }

  async validateBulkAmols(amolsData) {
    try {
      const valid = [];
      const invalid = [];

      for (const data of amolsData) {
        const errors = [];
        const normalized = { ...data };

        if (!data.title || String(data.title).trim() === '') {
          errors.push('Title is required');
        }

        let categoryId = data.categoryId;
        if (!categoryId && data.categoryName) {
          const category = await prisma.amolCategory.findUnique({
            where: { name: data.categoryName }
          });
          if (category) categoryId = category.id;
        }
        if (!categoryId) {
          errors.push('Category not found');
        } else {
          normalized.categoryId = categoryId;
        }

        if (data.subCategoryName) {
          if (!categoryId) {
            errors.push('Subcategory requires valid category');
          } else {
            const subCategory = await prisma.amolSubCategory.findFirst({
              where: { name: data.subCategoryName, categoryId }
            });
            if (!subCategory) {
              errors.push('Subcategory not found');
            } else {
              normalized.subCategoryId = subCategory.id;
            }
          }
        }

        const parseIntField = (value, fieldName) => {
          if (value === undefined || value === '') return 0;
          const parsed = parseInt(value, 10);
          if (Number.isNaN(parsed)) {
            errors.push(`${fieldName} must be a number`);
            return 0;
          }
          return parsed;
        };

        normalized.targetCount = parseIntField(data.targetCount, 'targetCount');
        normalized.rewardPoints = parseIntField(data.rewardPoints, 'rewardPoints');

        const amolType = data.amolType || 'one_time';
        normalized.amolType = amolType;

        const duaFieldPattern = /^(label|reference|surahNumber|ayahNumber)_(\d+)$/i;
        const duaBuckets = new Map();
        for (const [key, value] of Object.entries(data)) {
          const match = key.match(duaFieldPattern);
          if (!match) continue;
          const field = match[1];
          const index = parseInt(match[2], 10);
          if (!index || Number.isNaN(index)) continue;
          if (!duaBuckets.has(index)) {
            duaBuckets.set(index, {});
          }
          duaBuckets.get(index)[field] = value;
        }

        const parseNumberField = (value, fieldName) => {
          if (value === undefined || value === '') return null;
          const parsed = parseInt(value, 10);
          if (Number.isNaN(parsed)) {
            errors.push(`${fieldName} must be a number`);
            return null;
          }
          return parsed;
        };

        const mappedDuas = [];
        if (duaBuckets.size > 0) {
          Array.from(duaBuckets.entries())
            .sort((a, b) => a[0] - b[0])
            .forEach(([index, dua]) => {
              const label = dua.label ? String(dua.label).trim() : '';
              const hasAnyValue = Object.values(dua).some(value => value !== undefined && String(value).trim() !== '');
              if (hasAnyValue && !label) {
                errors.push(`label_${index} is required`);
                return;
              }
              if (!label) return;
              mappedDuas.push({
                orderIndex: index - 1,
                label,
                text: label,
                reference: dua.reference ? String(dua.reference).trim() : null,
                surahNumber: parseNumberField(dua.surahNumber, `surahNumber_${index}`),
                ayahNumber: parseNumberField(dua.ayahNumber, `ayahNumber_${index}`)
              });
            });
        }

        if (String(amolType).toLowerCase() === 'dua') {
          const label1 = data.label_1 ? String(data.label_1).trim() : '';
          if (!label1) {
            errors.push('label_1 is required for amolType=dua');
          }
        }

        if (errors.length > 0) {
          invalid.push({ row: data, errors });
        } else {
          valid.push(normalized);
        }
      }

      return { valid, invalid };
    } catch (error) {
      throw new ApiError(500, `Failed to validate Amols: ${error.message}`, ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get all Amols for export
   */
  async getAllAmolsForExport() {
    try {
      const amols = await prisma.amol.findMany({
        include: {
          category: { select: { name: true } },
          subCategory: { select: { name: true } },
          duas: {
            orderBy: { orderIndex: 'asc' },
            select: {
              label: true,
              reference: true,
              surahNumber: true,
              ayahNumber: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return amols.map(amol => ({
        id: amol.id,
        title: amol.title,
        description: amol.description || '',
        categoryName: amol.category?.name || '',
        subCategoryName: amol.subCategory?.name || '',
        targetCount: amol.targetCount,
        rewardPoints: amol.rewardPoints,
        amolType: amol.amolType,
        completionType: amol.completionType,
        isActive: amol.isActive,
        duas: amol.duas || []
      }));
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch Amols for export', ErrorCodes.DATABASE_ERROR);
    }
  }
}

module.exports = new AmolAdminService();
