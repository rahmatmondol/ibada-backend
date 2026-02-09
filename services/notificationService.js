const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');
const firebaseService = require('../config/firebase');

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
      
      // Send push notification if enabled
      this.sendPushNotification(userId, notification).catch(err => 
        console.error('[NOTIFICATION] Error sending push in background:', err)
      );
      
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
      // Use upsert to handle race conditions where settings might be created by parallel requests
      const settings = await prisma.userNotificationSettings.upsert({
        where: { userId },
        update: {}, // No operation if exists
        create: {
          userId,
          prayerReminders: true,
          communityNotifications: true,
          systemNotifications: true,
          pushNotifications: true,
          emailNotifications: false,
          reminderMinutesBefore: 10
        }
      });
      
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
   * Send push notification to a specific user
   */
  async sendPushNotification(userId, notification) {
    try {
      // Check user settings first
      const settings = await this.getSettings(userId);
      if (!settings.pushNotifications) {
        return;
      }

      // Get user tokens
      const tokens = await prisma.pushNotificationToken.findMany({
        where: { userId, isActive: true },
        select: { deviceToken: true }
      });

      if (tokens.length === 0) return;

      const deviceTokens = tokens.map(t => t.deviceToken);
      
      const payload = {
          tokens: deviceTokens,
          notification: {
            title: notification.title,
            body: notification.message
          },
          data: notification.data ? (typeof notification.data === 'string' ? JSON.parse(notification.data) : notification.data) : {}
      };

      await firebaseService.sendMulticastNotification(payload);
    } catch (error) {
       console.error('[NOTIFICATION] Failed to send push:', error);
    }
  }

  /**
   * Send broadcast notification to all users
   */
  async sendBroadcastNotification({ title, message, data = null }) {
    try {
      // Fetch all active push tokens
      // Optimization: In a real large-scale app, we might want to use Firebase Topics 
      // or a job queue for this. For now, batch processing is fine.
      const tokens = await prisma.pushNotificationToken.findMany({
        where: { isActive: true },
        select: { deviceToken: true, userId: true }
      });
      
      if (tokens.length === 0) {
        return { success: true, message: 'No active devices found', count: 0 };
      }
      
      const deviceTokens = tokens.map(t => t.deviceToken);
      const dataPayload = data ? data : {};
      const dataString = data ? JSON.stringify(data) : null;
      const targetUsers = await prisma.pushNotificationToken.findMany({
        where: { isActive: true },
        distinct: ['userId'],
        select: { userId: true }
      });

      if (targetUsers.length > 0) {
        await prisma.notification.createMany({
          data: targetUsers.map(({ userId }) => ({
            userId,
            title,
            message,
            notificationType: 'SYSTEM',
            data: dataString
          }))
        });
      }
      
      // Firebase multicast limit is 500 tokens per batch
      const batchSize = 500;
      let successCount = 0;
      let failureCount = 0;
      
      for (let i = 0; i < deviceTokens.length; i += batchSize) {
        const batchTokens = deviceTokens.slice(i, i + batchSize);
        
        const payload = {
          tokens: batchTokens,
          notification: {
            title,
            body: message
          },
          data: dataPayload
        };
        
        const response = await firebaseService.sendMulticastNotification(payload);
        
        if (response) {
          successCount += response.successCount;
          failureCount += response.failureCount;
        }
      }
      
      console.log('[NOTIFICATION] Broadcast sent', { successCount, failureCount });
      return { success: true, sent: successCount, failed: failureCount, stored: targetUsers.length };
      
    } catch (error) {
      console.error('[ERROR] Send broadcast notification failed:', error);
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
