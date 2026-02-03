const { getPrismaClient } = require('../config/database');
const { ApiError } = require('../utils/apiError');

const prisma = getPrismaClient();

class QuranService {
  /**
   * Get all Surahs
   */
  async getAllSurahs() {
    try {
      const surahs = await prisma.quranSurah.findMany({
        orderBy: { number: 'asc' }
      });
      return surahs;
    } catch (error) {
      throw new ApiError(500, 'Failed to retrieve Surahs');
    }
  }

  /**
   * Get Surah by ID or Number
   */
  async getSurah(idOrNumber) {
    try {
      const isNumber = !isNaN(parseInt(idOrNumber));
      const where = isNumber 
        ? { number: parseInt(idOrNumber) }
        : { id: idOrNumber };

      const surah = await prisma.quranSurah.findUnique({
        where
      });

      if (!surah) {
        throw new ApiError(404, 'Surah not found');
      }

      return surah;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to retrieve Surah');
    }
  }
}

module.exports = new QuranService();
