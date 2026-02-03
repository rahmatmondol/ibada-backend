const notificationService = require('../services/notificationService');
const { ApiError } = require('../utils/apiError');

/**
 * Notification Controller
 * Handles all notification-related HTTP requests
 */
class NotificationController {
  /**
   * Get user notifications
   */
  async getNotifications(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, type, isRead } = req.query;
      
      const notifications = await notificationService.getNotifications(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        type,
        isRead: isRead !== undefined ? isRead === 'true' : undefined
      });
      
      res.json({
        success: true,
        message: 'Notifications retrieved successfully',
        data: notifications
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      await notificationService.markAsRead(userId, id);
      
      res.json({
        success: true,
        message: 'Notification marked as read'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(req, res, next) {
    try {
      const userId = req.user.id;
      
      const count = await notificationService.markAllAsRead(userId);
      
      res.json({
        success: true,
        message: `${count} notifications marked as read`
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      await notificationService.deleteNotification(userId, id);
      
      res.json({
        success: true,
        message: 'Notification deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get notification settings
   */
  async getSettings(req, res, next) {
    try {
      const userId = req.user.id;
      
      const settings = await notificationService.getSettings(userId);
      
      res.json({
        success: true,
        message: 'Notification settings retrieved successfully',
        data: settings
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update notification settings
   */
  async updateSettings(req, res, next) {
    try {
      const userId = req.user.id;
      const settingsData = req.body;
      
      const updatedSettings = await notificationService.updateSettings(userId, settingsData);
      
      res.json({
        success: true,
        message: 'Notification settings updated successfully',
        data: updatedSettings
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get unread count
   */
  async getUnreadCount(req, res, next) {
    try {
      const userId = req.user.id;
      
      const count = await notificationService.getUnreadCount(userId);
      
      res.json({
        success: true,
        data: {
          unreadCount: count
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Register push notification token
   */
  async registerPushToken(req, res, next) {
    try {
      const userId = req.user.id;
      const { deviceToken, deviceType } = req.body;
      
      if (!deviceToken || !deviceType) {
        throw new ApiError(400, 'Device token and device type are required');
      }
      
      await notificationService.registerPushToken(userId, {
        deviceToken,
        deviceType
      });
      
      res.json({
        success: true,
        message: 'Push notification token registered successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Unregister push notification token
   */
  async unregisterPushToken(req, res, next) {
    try {
      const userId = req.user.id;
      const { deviceToken } = req.body;
      
      if (!deviceToken) {
        throw new ApiError(400, 'Device token is required');
      }
      
      await notificationService.unregisterPushToken(userId, deviceToken);
      
      res.json({
        success: true,
        message: 'Push notification token unregistered successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Send test notification
   */
  async sendTestNotification(req, res, next) {
    try {
      const userId = req.user.id;
      const { title, message, type = 'SYSTEM' } = req.body;
      
      if (!title || !message) {
        throw new ApiError(400, 'Title and message are required');
      }
      
      const notification = await notificationService.createNotification(userId, {
        title,
        message,
        notificationType: type
      });
      
      res.json({
        success: true,
        message: 'Test notification sent successfully',
        data: notification
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Send broadcast notification
   */
  async sendBroadcastNotification(req, res, next) {
    try {
      const { title, message, data } = req.body;
      
      if (!title || !message) {
        throw new ApiError(400, 'Title and message are required');
      }
      
      const result = await notificationService.sendBroadcastNotification({
        title,
        message,
        data
      });
      
      res.json({
        success: true,
        message: 'Broadcast notification sent successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new NotificationController();