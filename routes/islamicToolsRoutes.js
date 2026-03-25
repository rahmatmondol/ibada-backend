const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const tasbihController = require('../controllers/tasbihController');

const router = express.Router();

// Rate limiting for Islamic tools endpoints
const toolsRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 2000, // limit each IP to 2000 requests per windowMs (increased from 500)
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
 * @route   POST /api/v1/islamic-tools/tasbih/increment
 * @desc    Increment tasbih count for a specific list
 * @access  Private
 */
router.post('/increment', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.incrementTasbih)
);

// ===================
// TASBIH LISTS ROUTES
// ===================

/**
 * @route   GET /api/v1/islamic-tools/tasbih/lists
 * @desc    Get user's tasbih lists
 * @access  Private
 */
router.get('/lists', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.getTasbihLists)
);

/**
 * @route   POST /api/v1/islamic-tools/tasbih/lists
 * @desc    Create new custom tasbih list
 * @access  Private
 */
router.post('/lists', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.createTasbihList)
);

/**
 * @route   GET /api/v1/islamic-tools/tasbih/lists/:listId
 * @desc    Get specific tasbih list
 * @access  Private
 */
router.get('/lists/:listId', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.getTasbihListById)
);

/**
 * @route   PUT /api/v1/islamic-tools/tasbih/lists/:listId
 * @desc    Update custom tasbih list
 * @access  Private
 */
router.put('/lists/:listId', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.updateTasbihList)
);

/**
 * @route   DELETE /api/v1/islamic-tools/tasbih/lists/:listId
 * @desc    Delete custom tasbih list
 * @access  Private
 */
router.delete('/lists/:listId', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.deleteTasbihList)
);

/**
 * @route   GET /api/v1/islamic-tools/tasbih/sessions
 * @desc    Get user's tasbih sessions
 * @access  Private
 */
router.get('/sessions', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.getUserSessions)
);

/**
 * @route   GET /api/v1/islamic-tools/tasbih/sessions/active/:tasbihListId
 * @desc    Get active session for a tasbih list
 * @access  Private
 */
router.get('/sessions/active/:tasbihListId', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.getActiveSession)
);

/**
 * @route   PUT /api/v1/islamic-tools/tasbih/sessions/:sessionId/complete
 * @desc    Complete current session
 * @access  Private
 */
router.put('/sessions/:sessionId/complete', 
  authenticateToken,
  toolsRateLimit,
  asyncHandler(tasbihController.completeSession)
);

module.exports = router;