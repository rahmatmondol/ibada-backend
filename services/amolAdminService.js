const amolService = require('./amolService');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { getPrismaClient } = require('../config/database');

const prisma = getPrismaClient();

class AmolAdminService {
  getAmols(params) { return amolService.getAmols(params); }
  getAmolById(id, userId) { return amolService.getAmolById(id, userId); }
  createAmol(data) { return amolService.createAmol(data); }
  updateAmol(id, data) { return amolService.updateAmol(id, data); }
  deleteAmol(id) { return amolService.deleteAmol(id); }

  getCategories() { return amolService.getCategories(); }
  getCategory(id) { return amolService.getCategory(id); }
  createCategory(data) { return amolService.createCategory(data); }
  updateCategory(id, data) { return amolService.updateCategory(id, data); }
  deleteCategory(id) { return amolService.deleteCategory(id); }

  setJuzSelection(amolId, juzNumber) { return amolService.setJuzSelection(amolId, juzNumber); }
  getJuzSelection(amolId) { return amolService.getJuzSelection(amolId); }
  deleteJuzSelection(amolId) { return amolService.deleteJuzSelection(amolId); }

  setAyahAudio(surahNumber, ayahNumber, filename) { return amolService.setAyahAudio(surahNumber, ayahNumber, filename); }
  setAyahTranslations(surahNumber, ayahNumber, translations) { return amolService.setAyahTranslations(surahNumber, ayahNumber, translations); }
  setSurahMetadata(number, data) { return amolService.setSurahMetadata(number, data); }
  setJuzMetadata(number, data) { return amolService.setJuzMetadata(number, data); }
  setAyahMetadata(surahNumber, ayahNumber, data) { return amolService.setAyahMetadata(surahNumber, ayahNumber, data); }

  importSurahFromEdition(editionId, number) { return amolService.importSurahFromEdition(editionId, number); }
  importJuzFromEdition(editionId, number) { return amolService.importJuzFromEdition(editionId, number); }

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
        select: {
          id: true,
          number: true,
          name: true,
          englishName: true,
          englishNameTranslation: true,
          revelationType: true,
          numberOfAyahs: true,
        }
      });
      return data;
    } catch (error) {
      throw new ApiError(500, 'Failed to get Surahs', ErrorCodes.DATABASE_ERROR);
    }
  }

  async updateSurah(id, updateData) {
    try {
      const { number, ...data } = updateData;
      const surah = await prisma.quranSurah.update({
        where: { id },
        data
      });
      return surah;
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
