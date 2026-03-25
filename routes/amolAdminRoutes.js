const express = require('express');
const rateLimit = require('express-rate-limit');
const amolAdminController = require('../controllers/amolAdminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { uploadAmolImage, uploadAyahAudio, uploadCsv, handleUploadError } = require('../middleware/upload');
const { validateAmol, validateAmolCategory, validateJuzSelection, validateSurahImport, validateJuzImport, validateEditionId, validateSurahMetadata, validateJuzMetadata, validateAyahMetadata } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const adminRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000, // increased from 250
  message: {
    error: 'Too many admin requests, please try again later.',
    code: 'ADMIN_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

router.get('/ai-context',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAiContext)
);

router.post('/amols',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmol,
  adminRateLimit,
  asyncHandler(amolAdminController.createAmol)
);

router.put('/amols/:id',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmol,
  adminRateLimit,
  asyncHandler(amolAdminController.updateAmol)
);

router.delete('/amols/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.deleteAmol)
);

router.get('/amols',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAmols)
);

router.post('/amols/bulk-import/validate',
  authenticateToken,
  requireAdmin,
  uploadCsv,
  handleUploadError,
  adminRateLimit,
  asyncHandler(amolAdminController.bulkValidateAmols)
);

router.post('/amols/bulk-import/confirm',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.bulkConfirmImportAmols)
);

router.post('/amols/bulk-import',
  authenticateToken,
  requireAdmin,
  uploadCsv,
  handleUploadError,
  adminRateLimit,
  asyncHandler(amolAdminController.bulkImportAmols)
);

router.get('/amols/export',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.exportAmols)
);

router.get('/amols/example-csv',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.downloadExampleCsv)
);

router.get('/amols/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAmol)
);

router.post('/categories',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmolCategory,
  adminRateLimit,
  asyncHandler(amolAdminController.createAmolCategory)
);

router.put('/categories/:id',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmolCategory,
  adminRateLimit,
  asyncHandler(amolAdminController.updateAmolCategory)
);

router.delete('/categories/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.deleteAmolCategory)
);

router.get('/categories',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAmolCategories)
);

router.get('/categories/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAmolCategory)
);

router.get('/subcategories/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAmolSubCategory)
);

// Subcategory routes
router.post('/subcategories',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmolCategory, // Reusing validation as fields are similar
  adminRateLimit,
  asyncHandler(amolAdminController.createAmolSubCategory)
);

router.put('/subcategories/:id',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmolCategory,
  adminRateLimit,
  asyncHandler(amolAdminController.updateAmolSubCategory)
);

router.delete('/subcategories/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.deleteAmolSubCategory)
);

router.get('/categories/:categoryId/subcategories',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAmolSubCategories)
);

router.get('/subcategories',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAllAmolSubCategories)
);

router.post('/amols/:id/juz-selection',
  authenticateToken,
  requireAdmin,
  validateJuzSelection,
  adminRateLimit,
  asyncHandler(amolAdminController.setJuzSelection)
);

router.get('/amols/:id/juz-selection',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getJuzSelection)
);

// get all zuzs
router.get('/quran/juzs',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getJuzs)
);

// get all surahs
router.get('/quran/surahs',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getSurahs)
);

// delete juz
router.delete('/quran/juzs/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.deleteJuz)
);

// delete surah
router.delete('/quran/surahs/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.deleteSurah)
);

// update juz
router.put('/quran/juzs/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.updateJuz)
);

// update surah
router.put('/quran/surahs/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.updateSurah)
);

// get ayah by surah number and ayah number
router.get('/quran/ayahs/:surahNumber',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.getAyah)
);

router.post('/quran/ayahs/:surahNumber/:ayahNumber/audio',
  authenticateToken,
  requireAdmin,
  uploadAyahAudio,
  handleUploadError,
  adminRateLimit,
  asyncHandler(amolAdminController.uploadAyahAudio)
);

router.put('/quran/ayahs/:surahNumber/:ayahNumber/translations',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.setAyahTranslations)
);

router.put('/quran/surah/:number/metadata',
  authenticateToken,
  requireAdmin,
  validateSurahMetadata,
  adminRateLimit,
  asyncHandler(amolAdminController.setSurahMetadata)
);

router.put('/quran/juz/:number/metadata',
  authenticateToken,
  requireAdmin,
  validateJuzMetadata,
  adminRateLimit,
  asyncHandler(amolAdminController.setJuzMetadata)
);

router.put('/quran/ayahs/:surahNumber/:ayahNumber/metadata',
  authenticateToken,
  requireAdmin,
  validateAyahMetadata,
  adminRateLimit,
  asyncHandler(amolAdminController.setAyahMetadata)
);

router.post('/quran/import/editions/:editionId/surah/:number',
  authenticateToken,
  requireAdmin,
  validateEditionId,
  validateSurahImport,
  adminRateLimit,
  asyncHandler(amolAdminController.importSurahFromEdition)
);

router.post('/quran/import/editions/:editionId/juz/:number',
  authenticateToken,
  requireAdmin,
  validateEditionId,
  validateJuzImport,
  adminRateLimit,
  asyncHandler(amolAdminController.importJuzFromEdition)
);

router.get('/quran/editions/languages',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.listEditionLanguages)
);

router.get('/quran/editions/language/:language',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.listEditionsByLanguage)
);

router.get('/quran/editions/types',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.listEditionTypes)
);

router.get('/quran/editions/type/:type',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.listEditionsByType)
);

router.get('/quran/editions/formats',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.listEditionFormats)
);

router.get('/quran/editions/format/:format',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolAdminController.listEditionsByFormat)
);

// CSV operations
module.exports = router;
