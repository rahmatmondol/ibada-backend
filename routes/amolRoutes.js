const express = require('express');
const rateLimit = require('express-rate-limit');
const amolController = require('../controllers/amolController');
const { authenticateToken, requireVerification } = require('../middleware/auth');
const { validateAmolParticipation, validateAmolCompletion, validateAmolIncrement, validateAmolSchedule, validateAmolGroup } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Rate limiting for Amol endpoints
const amolRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // limit each IP to 500 requests per windowMs (increased from 100)
  message: {
    error: 'Too many Amol requests, please try again later.',
    code: 'AMOL_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiting for completion operations
const completionRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 1000, // limit each IP to 1000 completions per 5 minutes (increased from 200)
  message: {
    error: 'Too many completion attempts, please try again later.',
    code: 'COMPLETION_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// User routes for Amol participation
router.get('/available',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getAvailableAmols)
);

router.post('/:id/join',
  authenticateToken,
  requireVerification,
  validateAmolParticipation,
  amolRateLimit,
  asyncHandler(amolController.joinAmol)
);

router.get('/my-amols',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserAmols)
);

router.get('/today',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getTodayAmols)
);

router.get('/my-points',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserPoints)
);

router.post('/:id/complete',
  authenticateToken,
  requireVerification,
  validateAmolCompletion,
  completionRateLimit,
  asyncHandler(amolController.markCompletion)
);

router.post('/:id/finish',
  authenticateToken,
  requireVerification,
  completionRateLimit,
  asyncHandler(amolController.finishAmol)
);

// get user quran progress
router.get('/quran/progress',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserQuranProgress)
);

//public routes surah by juz
router.get('/quran/juz/:number',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getSurahByJuz)
);

//public routes ayahs by surah
router.get('/quran/surah/:number/ayahs',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getAyahsBySurah)
);

// toggle ayah completion
router.put('/quran/surah/:surahNumber/ayah/:ayahNumber/toggle',
  authenticateToken,
  requireVerification,
  completionRateLimit,
  asyncHandler(amolController.toggleAyahCompletion)
);

router.put('/:id/increment',
  authenticateToken,
  requireVerification,
  validateAmolIncrement,
  completionRateLimit,
  asyncHandler(amolController.incrementProgress)
);

// dhikr count update
router.put('/:id/dhikr',
  authenticateToken,
  requireVerification,
  validateAmolIncrement,
  completionRateLimit,
  asyncHandler(amolController.incrementDhikrProgress)
);

router.get('/:id/progress',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getAmolProgress)
);

router.delete('/:id/leave',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.leaveAmol)
);

// Schedule endpoints
router.post('/:userAmolId/schedule',
  authenticateToken,
  requireVerification,
  validateAmolSchedule,
  amolRateLimit,
  asyncHandler(amolController.setAmolSchedule)
);

router.get('/:userAmolId/schedule',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getAmolSchedule)
);

router.put('/:userAmolId/schedule',
  authenticateToken,
  requireVerification,
  validateAmolSchedule,
  amolRateLimit,
  asyncHandler(amolController.setAmolSchedule)
);

router.delete('/:userAmolId/schedule',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.deleteAmolSchedule)
);

// Reminder endpoints
router.get('/user/reminders',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserReminders)
);

router.put('/user/reminders/:reminderId/complete',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.completeReminder)
);

// Wishlist endpoints
router.post('/user/wishlist/:amolId',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.addToWishlist)
);

router.get('/user/wishlist',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserWishlist)
);

router.put('/user/wishlist/:wishlistItemId',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.updateWishlistItem)
);

router.delete('/user/wishlist/:amolId',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.removeFromWishlist)
);

// Prayer time integration endpoints
router.get('/user/prayer-times',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserPrayerTimes)
);

router.get('/user/current-prayer',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getCurrentPrayer)
);

router.post('/user/prayer/complete',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.completePrayer)
);

router.get('/user/prayer/logs',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getPrayerLogs)
);

// Dhikr endpoints
router.get('/dhikrs',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getDhikrs)
);

router.post('/user/dhikr/complete',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.completeDhikr)
);

router.get('/user/dhikr/logs',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getDhikrLogs)
);

router.delete('/user/dhikr/logs/:logId',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.deleteDhikrLog)
);

// Dua endpoints
router.get('/:userAmolId/duas',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserAmolDuas)
);

router.post('/:userAmolId/duas/:duaId/complete',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.completeDuaAyah)
);

// Group participation endpoints
router.post('/:amolId/groups',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  validateAmolGroup,
  asyncHandler(amolController.createAmolGroup)
);

// get my group
router.get('/groups',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getGroups)
);

// Get all public groups (across all Amols)
router.get('/groups/public',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getAllPublicGroups)
);

router.get('/:amolId/groups',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getAmolGroups)
);

router.get('/:amolId/user-groups',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getUserAmolGroups)
);

router.get('/groups/:groupId',
  authenticateToken,
  amolRateLimit,
  asyncHandler(amolController.getGroupDetails)
);

router.post('/groups/:groupId/join',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.joinAmolGroup)
);

router.put('/groups/:groupId',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.updateAmolGroup)
);

router.delete('/groups/:groupId',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.deleteAmolGroup)
);

router.get('/categories',
  amolRateLimit,
  asyncHandler(amolController.getAmolCategories)
);

router.get('/categories/:id',
  amolRateLimit,
  asyncHandler(amolController.getAmolCategory)
);

router.get('/subcategories',
  amolRateLimit,
  asyncHandler(amolController.getAllSubCategories)
);

router.get('/subcategories/:id',
  amolRateLimit,
  asyncHandler(amolController.getAmolSubCategory)
);

// Public endpoint to get Amol details
router.get('/:id',
  amolRateLimit,
  authenticateToken,
  asyncHandler(amolController.getAmol)
);


// Quran admin routes moved to amolAdminRoutes.js
module.exports = router;
