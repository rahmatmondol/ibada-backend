const express = require('express');
const rateLimit = require('express-rate-limit');
const preferencesController = require('../controllers/preferencesController');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validatePreferences, validateSchedule, validateScreenTimeSettings, validateReminderPreferences } = require('../utils/validation');

const router = express.Router();

// Rate limiting for preferences endpoints
const preferencesRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // limit each IP to 150 requests per windowMs (increased from 30)
  message: {
    error: 'Too many preferences requests, please try again later.',
    code: 'PREFERENCES_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * @route   GET /api/v1/preferences
 * @desc    Get user preferences
 * @access  Private
 */
router.get('/', 
  authenticateToken,
  asyncHandler(preferencesController.getPreferences)
);

/**
 * @route   PUT /api/v1/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/', 
  authenticateToken,
  validatePreferences,
  preferencesRateLimit,
  asyncHandler(preferencesController.updatePreferences)
);

/**
 * @route   GET /api/v1/preferences/learning-schedules
 * @desc    Get user learning schedules
 * @access  Private
 */
router.get('/learning-schedules', 
  authenticateToken,
  asyncHandler(preferencesController.getLearningSchedules)
);

/**
 * @route   POST /api/v1/preferences/learning-schedules
 * @desc    Create learning schedule
 * @access  Private
 */
router.post('/learning-schedules', 
  authenticateToken,
  validateSchedule,
  preferencesRateLimit,
  asyncHandler(preferencesController.createLearningSchedule)
);

/**
 * @route   PUT /api/v1/preferences/learning-schedules/:scheduleId
 * @desc    Update learning schedule
 * @access  Private
 */
router.put('/learning-schedules/:scheduleId', 
  authenticateToken,
  validateSchedule,
  preferencesRateLimit,
  asyncHandler(preferencesController.updateLearningSchedule)
);

/**
 * @route   DELETE /api/v1/preferences/learning-schedules/:scheduleId
 * @desc    Delete learning schedule
 * @access  Private
 */
router.delete('/learning-schedules/:scheduleId', 
  authenticateToken,
  preferencesRateLimit,
  asyncHandler(preferencesController.deleteLearningSchedule)
);

/**
 * @route   GET /api/v1/preferences/screen-time
 * @desc    Get screen time settings
 * @access  Private
 */
router.get('/screen-time', 
  authenticateToken,
  asyncHandler(preferencesController.getScreenTimeSettings)
);

/**
 * @route   PUT /api/v1/preferences/screen-time
 * @desc    Update screen time settings
 * @access  Private
 */
router.put('/screen-time', 
  authenticateToken,
  validateScreenTimeSettings,
  preferencesRateLimit,
  asyncHandler(preferencesController.updateScreenTimeSettings)
);

/**
 * @route   GET /api/v1/preferences/reminders
 * @desc    Get reminder preferences
 * @access  Private
 */
router.get('/reminders', 
  authenticateToken,
  asyncHandler(preferencesController.getReminderPreferences)
);

/**
 * @route   PUT /api/v1/preferences/reminders
 * @desc    Update reminder preferences
 * @access  Private
 */
router.put('/reminders', 
  authenticateToken,
  validateReminderPreferences,
  preferencesRateLimit,
  asyncHandler(preferencesController.updateReminderPreferences)
);

module.exports = router;