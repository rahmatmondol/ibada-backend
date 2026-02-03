const quranService = require('../services/quranService');

class QuranController {
  async getSurahs(req, res, next) {
    try {
      const surahs = await quranService.getAllSurahs();
      res.json({
        success: true,
        message: 'Surahs retrieved successfully',
        data: surahs
      });
    } catch (error) {
      next(error);
    }
  }

  async getSurah(req, res, next) {
    try {
      const { id } = req.params;
      const surah = await quranService.getSurah(id);
      res.json({
        success: true,
        message: 'Surah retrieved successfully',
        data: surah
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new QuranController();
