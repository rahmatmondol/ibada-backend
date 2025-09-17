const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');

const prisma = getPrismaClient();

/**
 * Notification Service
 * Handles all notification-related business logic
 */
class NotificationService {
  /**
   * Get user notifications with pagination and filtering
   */
  async getNotifications(userId, { page, limit, type, isRead }) {
    try {
      const where = {
        userId
      };
      
      if (type) {
        where.notificationType = type;
      }
      
      if (isRead !== undefined) {
        where.isRead = isRead;
      }
      
      const [notifications, totalCount, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where,
          orderBy: {
            createdAt: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.notification.count({ where }),
        prisma.notification.count({
          where: {
            userId,
            isRead: false
          }
        })
      ]);
      
      return {
        notifications,
        unreadCount,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get notifications failed:', error);
      throw error;
    }
  }

  /**
   * Create a new notification
   */
  async createNotification(userId, { title, message, notificationType, data = null }) {
    try {
      const notification = await prisma.notification.create({
        data: {
          userId,
          title,
          message,
          notificationType,
          data: data ? JSON.stringify(data) : null
        }
      });
      
      console.log('[NOTIFICATION] Notification created', userId, { type: notificationType, title });
      
      // TODO: Send push notification if enabled
      // await this.sendPushNotification(userId, notification);
      
      return notification;
    } catch (error) {
      console.error('[ERROR] Create notification failed:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(userId, notificationId) {
    try {
      const notification = await prisma.notification.findFirst({
        where: {
          id: notificationId,
          userId
        }
      });
      
      if (!notification) {
        throw new ApiError(404, 'Notification not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      if (!notification.isRead) {
        await prisma.notification.update({
          where: { id: notificationId },
          data: { isRead: true }
        });
        
        console.log('[NOTIFICATION] Notification marked as read', userId, { notificationId });
      }
    } catch (error) {
      console.error('[ERROR] Mark notification as read failed:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId) {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          userId,
          isRead: false
        },
        data: {
          isRead: true
        }
      });
      
      console.log('[NOTIFICATION] All notifications marked as read', userId, { count: result.count });
      
      return result.count;
    } catch (error) {
      console.error('[ERROR] Mark all notifications as read failed:', error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(userId, notificationId) {
    try {
      const notification = await prisma.notification.findFirst({
        where: {
          id: notificationId,
          userId
        }
      });
      
      if (!notification) {
        throw new ApiError(404, 'Notification not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      await prisma.notification.delete({
        where: { id: notificationId }
      });
      
      console.log('[NOTIFICATION] Notification deleted', userId, { notificationId });
    } catch (error) {
      console.error('[ERROR] Delete notification failed:', error);
      throw error;
    }
  }

  /**
   * Get notification settings for user
   */
  async getSettings(userId) {
    try {
      let settings = await prisma.userNotificationSettings.findUnique({
        where: { userId }
      });
      
      if (!settings) {
        // Create default settings
        settings = await prisma.userNotificationSettings.create({
          data: {
            userId,
            prayerReminders: true,
            communityNotifications: true,
            systemNotifications: true,
            pushNotifications: true,
            emailNotifications: false,
            reminderMinutesBefore: 10
          }
        });
      }
      
      return settings;
    } catch (error) {
      console.error('[ERROR] Get notification settings failed:', error);
      throw error;
    }
  }

  /**
   * Update notification settings
   */
  async updateSettings(userId, settingsData) {
    try {
      const settings = await prisma.userNotificationSettings.upsert({
        where: { userId },
        update: settingsData,
        create: {
          userId,
          ...settingsData
        }
      });
      
      console.log('[NOTIFICATION] Settings updated', userId, settingsData);
      
      return settings;
    } catch (error) {
      console.error('[ERROR] Update notification settings failed:', error);
      throw error;
    }
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId) {
    try {
      const count = await prisma.notification.count({
        where: {
          userId,
          isRead: false
        }
      });
      
      return count;
    } catch (error) {
      console.error('[ERROR] Get unread count failed:', error);
      throw error;
    }
  }

  /**
   * Register push notification token
   */
  async registerPushToken(userId, { deviceToken, deviceType }) {
    try {
      await prisma.pushNotificationToken.upsert({
        where: {
          userId_deviceToken: {
            userId,
            deviceToken
          }
        },
        update: {
          deviceType,
          isActive: true
        },
        create: {
          userId,
          deviceToken,
          deviceType,
          isActive: true
        }
      });
      
      console.log('[NOTIFICATION] Push token registered', userId, { deviceType });
    } catch (error) {
      console.error('[ERROR] Register push token failed:', error);
      throw error;
    }
  }

  /**
   * Unregister push notification token
   */
  async unregisterPushToken(userId, deviceToken) {
    try {
      await prisma.pushNotificationToken.updateMany({
        where: {
          userId,
          deviceToken
        },
        data: {
          isActive: false
        }
      });
      
      console.log('[NOTIFICATION] Push token unregistered', userId, { deviceToken });
    } catch (error) {
      console.error('[ERROR] Unregister push token failed:', error);
      throw error;
    }
  }

  /**
   * Send prayer reminder notification
   */
  async sendPrayerReminder(userId, { prayerName, prayerTime }) {
    try {
      const settings = await this.getSettings(userId);
      
      if (!settings.prayerReminders) {
        return; // User has disabled prayer reminders
      }
      
      const notification = await this.createNotification(userId, {
        title: `${prayerName} Prayer Time`,
        message: `It's time for ${prayerName} prayer at ${prayerTime}`,
        notificationType: 'PRAYER_REMINDER',
        data: {
          prayerName,
          prayerTime
        }
      });
      
      return notification;
    } catch (error) {
      console.error('[ERROR] Send prayer reminder failed:', error);
      throw error;
    }
  }

  /**
   * Send community notification
   */
  async sendCommunityNotification(userId, { title, message, data }) {
    try {
      const settings = await this.getSettings(userId);
      
      if (!settings.communityNotifications) {
        return; // User has disabled community notifications
      }
      
      const notification = await this.createNotification(userId, {
        title,
        message,
        notificationType: 'COMMUNITY',
        data
      });
      
      return notification;
    } catch (error) {
      console.error('[ERROR] Send community notification failed:', error);
      throw error;
    }
  }

  /**
   * Send system notification
   */
  async sendSystemNotification(userId, { title, message, data }) {
    try {
      const settings = await this.getSettings(userId);
      
      if (!settings.systemNotifications) {
        return; // User has disabled system notifications
      }
      
      const notification = await this.createNotification(userId, {
        title,
        message,
        notificationType: 'SYSTEM',
        data
      });
      
      return notification;
    } catch (error) {
      console.error('[ERROR] Send system notification failed:', error);
      throw error;
    }
  }

  /**
   * Send achievement notification
   */
  async sendAchievementNotification(userId, { title, message, achievementData }) {
    try {
      const notification = await this.createNotification(userId, {
        title,
        message,
        notificationType: 'ACHIEVEMENT',
        data: achievementData
      });
      
      return notification;
    } catch (error) {
      console.error('[ERROR] Send achievement notification failed:', error);
      throw error;
    }
  }

  /**
   * Clean up old notifications
   */
  async cleanupOldNotifications(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await prisma.notification.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate
          },
          isRead: true
        }
      });
      
      console.log('[NOTIFICATION] Cleaned up old notifications', { count: result.count, daysOld });
      
      return result.count;
    } catch (error) {
      console.error('[ERROR] Cleanup old notifications failed:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();