const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const tasbihController = require('../controllers/tasbihController');
const duaController = require('../controllers/duaController');

const router = express.Router();

// Rate limiting for Islamic tools endpoints
const toolsRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 requests per windowMs
  message: {
    error: 'Too many requests to Islamic tools, please try again later.',
    code: 'TOOLS_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// ===================
// TASBIH ROUTES
// ===================

/**
 * @route   GET /api/v1/islamic-tools/tasbih/sessions
 * @desc    Get user's tasbih sessions
 * @access  Private
 */
router.get('/tasbih/sessions', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.getTasbihSessions)
);

/**
 * @route   POST /api/v1/islamic-tools/tasbih/sessions
 * @desc    Create new tasbih session
 * @access  Private
 */
router.post('/tasbih/sessions', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.createTasbihSession)
);

/**
 * @route   GET /api/v1/islamic-tools/tasbih/sessions/:id
 * @desc    Get specific tasbih session
 * @access  Private
 */
router.get('/tasbih/sessions/:id', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.getTasbihSession)
);

/**
 * @route   PUT /api/v1/islamic-tools/tasbih/sessions/:id
 * @desc    Update tasbih session count
 * @access  Private
 */
router.put('/tasbih/sessions/:id', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.updateTasbihSession)
);

/**
 * @route   DELETE /api/v1/islamic-tools/tasbih/sessions/:id
 * @desc    Delete tasbih session
 * @access  Private
 */
router.delete('/tasbih/sessions/:id', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.deleteTasbihSession)
);

/**
 * @route   POST /api/v1/islamic-tools/tasbih/sessions/:id/increment
 * @desc    Increment tasbih count
 * @access  Private
 */
router.post('/tasbih/sessions/:id/increment', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.incrementTasbihCount)
);

/**
 * @route   POST /api/v1/islamic-tools/tasbih/sessions/:id/reset
 * @desc    Reset tasbih count
 * @access  Private
 */
router.post('/tasbih/sessions/:id/reset', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.resetTasbihCount)
);

// ===================
// DUA ROUTES
// ===================

/**
 * @route   GET /api/v1/islamic-tools/duas
 * @desc    Get duas collection with pagination and filtering
 * @access  Private
 */
router.get('/duas', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.getDuas)
);

/**
 * @route   GET /api/v1/islamic-tools/duas/:id
 * @desc    Get specific dua
 * @access  Private
 */
router.get('/duas/:id', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.getDua)
);

/**
 * @route   GET /api/v1/islamic-tools/duas/favorites
 * @desc    Get user's favorite duas
 * @access  Private
 */
router.get('/duas/favorites', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.getFavoriteDuas)
);

/**
 * @route   POST /api/v1/islamic-tools/duas/:id/favorite
 * @desc    Toggle dua favorite status
 * @access  Private
 */
router.post('/duas/:id/favorite', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.toggleDuaFavorite)
);

/**
 * @route   POST /api/v1/islamic-tools/duas/:id/read
 * @desc    Mark dua as read (increment read count)
 * @access  Private
 */
router.post('/duas/:id/read', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.markDuaAsRead)
);

/**
 * @route   GET /api/v1/islamic-tools/duas/categories
 * @desc    Get dua categories
 * @access  Private
 */
router.get('/duas/categories', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.getDuaCategories)
);

/**
 * @route   GET /api/v1/islamic-tools/duas/search
 * @desc    Search duas by title, category, or content
 * @access  Private
 */
router.get('/duas/search', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(duaController.searchDuas)
);

module.exports = router;