const express = require('express');
const rateLimit = require('express-rate-limit');
const amolController = require('../controllers/amolController');
const { authenticateToken, requireAdmin, requireVerification } = require('../middleware/auth');
const { uploadAmolImage, handleUploadError } = require('../middleware/upload');
const { validateAmol, validateAmolCategory, validateAmolParticipation, validateAmolCompletion, validateAmolIncrement, validateAmolSchedule, validateAmolGroup } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Rate limiting for Amol endpoints
const amolRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many Amol requests, please try again later.',
    code: 'AMOL_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiting for admin operations
const adminRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 requests per windowMs
  message: {
    error: 'Too many admin requests, please try again later.',
    code: 'ADMIN_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiting for completion operations
const completionRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // limit each IP to 20 completions per 5 minutes
  message: {
    error: 'Too many completion attempts, please try again later.',
    code: 'COMPLETION_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Admin routes for Amol management
router.post('/admin/amols',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmol,
  adminRateLimit,
  asyncHandler(amolController.createAmol)
);

router.put('/admin/amols/:id',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmol,
  adminRateLimit,
  asyncHandler(amolController.updateAmol)
);

router.delete('/admin/amols/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolController.deleteAmol)
);

router.get('/admin/amols',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolController.getAmols)
);

router.get('/admin/amols/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolController.getAmol)
);

// Admin routes for Amol category management
router.post('/admin/categories',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmolCategory,
  adminRateLimit,
  asyncHandler(amolController.createAmolCategory)
);

router.put('/admin/categories/:id',
  authenticateToken,
  requireAdmin,
  uploadAmolImage,
  handleUploadError,
  validateAmolCategory,
  adminRateLimit,
  asyncHandler(amolController.updateAmolCategory)
);

router.delete('/admin/categories/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolController.deleteAmolCategory)
);

router.get('/admin/categories',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolController.getAmolCategories)
);

router.get('/admin/categories/:id',
  authenticateToken,
  requireAdmin,
  adminRateLimit,
  asyncHandler(amolController.getAmolCategory)
);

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
  asyncHandler(amolController.markAmolAmolComete)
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

router.delete('/user/wishlist/:wishlistItemId',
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

// Group participation endpoints
router.post('/:amolId/groups',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  validateAmolGroup,
  asyncHandler(amolController.createAmolGroup)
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

router.post('/groups/:groupId/join',
  authenticateToken,
  requireVerification,
  amolRateLimit,
  asyncHandler(amolController.joinAmolGroup)
);

router.get('/categories',
  amolRateLimit,
  asyncHandler(amolController.getAmolCategories)
);

// Public endpoint to get Amol details
router.get('/:id',
  amolRateLimit,
  asyncHandler(amolController.getAmol)
);

router.put('/:id/increment',
  authenticateToken,
  requireVerification,
  validateAmolIncrement,
  completionRateLimit,
  asyncHandler(amolController.incrementProgress)
);

module.exports = router;