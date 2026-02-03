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
}

module.exports = new AmolAdminService();
