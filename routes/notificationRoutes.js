const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const notificationController = require('../controllers/notificationController');

const router = express.Router();

/**
 * @route   GET /api/v1/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get('/', 
  authenticateToken,
  asyncHandler(notificationController.getNotifications)
);

/**
 * @route   PUT /api/v1/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.put('/:id/read', 
  authenticateToken,
  asyncHandler(notificationController.markAsRead)
);

/**
 * @route   PUT /api/v1/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/read-all', 
  authenticateToken,
  asyncHandler(notificationController.markAllAsRead)
);

/**
 * @route   GET /api/v1/notifications/settings
 * @desc    Get notification settings
 * @access  Private
 */
router.get('/settings', 
  authenticateToken,
  asyncHandler(notificationController.getSettings)
);

/**
 * @route   PUT /api/v1/notifications/settings
 * @desc    Update notification settings
 * @access  Private
 */
router.put('/settings', 
  authenticateToken,
  asyncHandler(notificationController.updateSettings)
);

/**
 * @route   GET /api/v1/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get('/unread-count',
  authenticateToken,
  asyncHandler(notificationController.getUnreadCount)
);

/**
 * @route   POST /api/v1/notifications/push-token
 * @desc    Register push notification token
 * @access  Private
 */
router.post('/push-token',
  authenticateToken,
  asyncHandler(notificationController.registerPushToken)
);

/**
 * @route   DELETE /api/v1/notifications/push-token
 * @desc    Unregister push notification token
 * @access  Private
 */
router.delete('/push-token',
  authenticateToken,
  asyncHandler(notificationController.unregisterPushToken)
);

/**
 * @route   POST /api/v1/notifications/test
 * @desc    Send test notification (to self)
 * @access  Private
 */
router.post('/test',
  authenticateToken,
  asyncHandler(notificationController.sendTestNotification)
);

/**
 * @route   POST /api/v1/notifications/broadcast
 * @desc    Send broadcast notification to all users
 * @access  Private (Admin only)
 */
router.post('/broadcast',
  authenticateToken,
  requireAdmin,
  asyncHandler(notificationController.sendBroadcastNotification)
);

/**
 * @route   DELETE /api/v1/notifications/:id
 * @desc    Delete notification
 * @access  Private
 */
router.delete('/:id',
  authenticateToken,
  asyncHandler(notificationController.deleteNotification)
);

module.exports = router;
