const express = require('express');
const rateLimit = require('express-rate-limit');
const userController = require('../controllers/userController');
const assetController = require('../controllers/assetController');
const { authenticateToken, requireParent, requireSelfOrAdmin, sensitiveOperationLogger } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateProfileUpdate, validateChildCreation, validateUserSettings, validateSearch } = require('../utils/validation');
const { uploadProfilePicture, handleUploadError } = require('../middleware/upload');

const router = express.Router();

// Rate limiting for user management endpoints
const userRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs (increased from 20)
  message: {
    error: 'Too many user management requests, please try again later.',
    code: 'USER_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiting for sensitive operations
const sensitiveRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs (increased from 5)
  message: {
    error: 'Too many sensitive operation attempts, please try again later.',
    code: 'SENSITIVE_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * @route   GET /api/v1/users/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', 
  authenticateToken,
  asyncHandler(userController.getProfile)
);

/**
 * @route   PUT /api/v1/users/profile
 * @desc    Update current user profile
 * @access  Private
 */
router.put('/profile', 
  authenticateToken,
  validateProfileUpdate,
  userRateLimit,
  sensitiveOperationLogger,
  asyncHandler(userController.updateProfile)
);

/**
 * @route   POST /api/v1/users/profile/picture
 * @desc    Upload profile picture
 * @access  Private
 */
router.post('/profile/picture', 
  authenticateToken,
  uploadProfilePicture,
  handleUploadError,
  userRateLimit,
  sensitiveOperationLogger,
  asyncHandler(userController.uploadProfilePicture)
);

/**
 * @route   GET /api/v1/users/player/currency
 * @desc    Get user total points
 * @access  Private
 */
router.get('/player/currency', 
  authenticateToken,
  asyncHandler(userController.getTotalPoints)
);

/**
 * @route   POST /api/v1/users/player/purchase
 * @desc    Purchase item with points
 * @access  Private
 */
router.post('/player/purchase',
  authenticateToken,
  sensitiveOperationLogger,
  asyncHandler(userController.purchaseItem)
);

/**
 * @route   GET /api/v1/users/player/transactions
 * @desc    Get user point transactions
 * @access  Private
 */
router.get('/player/transactions',
  authenticateToken,
  asyncHandler(userController.getUserTransactions)
);

/**
 * @route   POST /api/v1/users/player/assets
 * @desc    Create new asset(s)
 * @access  Private
 */
router.post('/player/assets',
  authenticateToken,
  asyncHandler(assetController.createAsset)
);

/**
 * @route   GET /api/v1/users/player/assets
 * @desc    Get all user assets
 * @access  Private
 */
router.get('/player/assets',
  authenticateToken,
  asyncHandler(assetController.getAssets)
);

/**
 * @route   PUT /api/v1/users/player/assets/:assetId
 * @desc    Update an asset
 * @access  Private
 */
router.put('/player/assets/:assetId',
  authenticateToken,
  asyncHandler(assetController.updateAsset)
);

/**
 * @route   DELETE /api/v1/users/player/assets/:assetId
 * @desc    Delete an asset
 * @access  Private
 */
router.delete('/player/assets/:assetId',
  authenticateToken,
  asyncHandler(assetController.deleteAsset)
);

/**
 * @route   GET /api/v1/users/children/list
 * @desc    Get user's children (for parent accounts)
 * @access  Private (Parents only)
 */
router.get('/children/list', 
  authenticateToken,
  requireParent,
  asyncHandler(userController.getChildren)
);

/**
 * @route   POST /api/v1/users/children
 * @desc    Create child account
 * @access  Private (Parents only)
 */
router.post('/children', 
  authenticateToken,
  requireParent,
  validateChildCreation,
  sensitiveRateLimit,
  sensitiveOperationLogger,
  asyncHandler(userController.createChild)
);

/**
 * @route   PUT /api/v1/users/children/:childId
 * @desc    Update child account
 * @access  Private (Parents only)
 */
router.put('/children/:childId', 
  authenticateToken,
  requireParent,
  userRateLimit,
  sensitiveOperationLogger,
  asyncHandler(userController.updateChild)
);

/**
 * @route   DELETE /api/v1/users/children/:childId
 * @desc    Deactivate child account
 * @access  Private (Parents only)
 */
router.delete('/children/:childId', 
  authenticateToken,
  requireParent,
  sensitiveRateLimit,
  sensitiveOperationLogger,
  asyncHandler(userController.deactivateChild)
);

/**
 * @route   POST /api/v1/users/children/:childId/assign-amol
 * @desc    Assign Amol to child
 * @access  Private (Parents only)
 */
router.post('/children/:childId/assign-amol', 
  authenticateToken,
  requireParent,
  userRateLimit,
  asyncHandler(userController.assignAmolToChild)
);

/**
 * @route   GET /api/v1/users/children/:childId/stats
 * @desc    Get child statistics
 * @access  Private (Parents only)
 */
router.get('/children/:childId/stats', 
  authenticateToken,
  requireParent,
  asyncHandler(userController.getChildStatistics)
);

/**
 * @route   GET /api/v1/users/children/:childId/activities
 * @desc    Get child recent activities
 * @access  Private (Parents only)
 */
router.get('/children/:childId/activities', 
  authenticateToken,
  requireParent,
  asyncHandler(userController.getChildActivities)
);

/**
 * @route   GET /api/v1/users/settings
 * @desc    Get user settings
 * @access  Private
 */
router.get('/settings', 
  authenticateToken,
  asyncHandler(userController.getSettings)
);

/**
 * @route   PUT /api/v1/users/settings
 * @desc    Update user settings
 * @access  Private
 */
router.put('/settings', 
  authenticateToken,
  validateUserSettings,
  userRateLimit,
  asyncHandler(userController.updateSettings)
);

/**
 * @route   GET /api/v1/users/family/overview
 * @desc    Get family overview (for parent accounts)
 * @access  Private (Parents only)
 */
router.get('/family/overview', 
  authenticateToken,
  requireParent,
  asyncHandler(userController.getFamilyOverview)
);

/**
 * @route   GET /api/v1/users/search
 * @desc    Search users (for community features)
 * @access  Private
 */
router.get('/search', 
  authenticateToken,
  validateSearch,
  userRateLimit,
  asyncHandler(userController.searchUsers)
);

// Admin-only routes
/**
 * @route   GET /api/v1/users/admin/list
 * @desc    Get all users (admin only)
 * @access  Private (Admin only)
 */
router.get('/admin/list',
  authenticateToken,
  asyncHandler(userController.getAllUsers)
);

/**
 * @route   GET /api/v1/users/admin/stats
 * @desc    Get user statistics (admin only)
 * @access  Private (Admin only)
 */
router.get('/admin/stats', 
  authenticateToken,
  asyncHandler(userController.getUserStats)
);

/**
 * @route   PUT /api/v1/users/admin/:userId/account-type
 * @desc    Change user account type (admin only)
 * @access  Private (Admin only)
 */
router.put('/admin/:userId/account-type', 
  authenticateToken,
  sensitiveRateLimit,
  sensitiveOperationLogger,
  asyncHandler(userController.changeAccountType)
);

/**
 * @route   GET /api/v1/users/:userId
 * @desc    Get user by ID (self, children, or admin)
 * @access  Private
 */
router.get('/:userId', 
  authenticateToken,
  asyncHandler(userController.getUserById)
);

/**
 * @route   POST /api/v1/users/contacts/search
 * @desc    Bulk search users by contact list
 * @access  Private
 */
router.post('/contacts/search', 
  authenticateToken,
  userRateLimit,
  asyncHandler(userController.bulkSearchUsers)
);

module.exports = router;