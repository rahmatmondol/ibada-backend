const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');

const prisma = getPrismaClient();

/**
 * Preferences Service
 * Handles all preferences-related business logic
 */
class PreferencesService {
  /**
   * Get user preferences
   */
  async getUserPreferences(userId) {
    try {
      const preferences = await prisma.userPreferences.findUnique({
        where: { userId }
      });

      // Return default preferences if none exist
      if (!preferences) {
        return {
          learningFocus: [],
          appNotification: true,
          filtering: true,
          generalSetting: true
        };
      }

      return {
        learningFocus: preferences.learningFocus ? JSON.parse(preferences.learningFocus) : [],
        appNotification: preferences.appNotification,
        filtering: preferences.filtering,
        generalSetting: preferences.generalSetting
      };
    } catch (error) {
      console.error('[PREFERENCES] Error getting user preferences:', error);
      throw new ApiError(500, 'Failed to get user preferences');
    }
  }

  /**
   * Update user preferences
   */
  async updateUserPreferences(userId, preferencesData) {
    try {
      const { learningFocus, appNotification, filtering, generalSetting } = preferencesData;

      const updatedPreferences = await prisma.userPreferences.upsert({
        where: { userId },
        update: {
          learningFocus: learningFocus ? JSON.stringify(learningFocus) : null,
          appNotification: appNotification ?? true,
          filtering: filtering ?? true,
          generalSetting: generalSetting ?? true,
          updatedAt: new Date()
        },
        create: {
          userId,
          learningFocus: learningFocus ? JSON.stringify(learningFocus) : null,
          appNotification: appNotification ?? true,
          filtering: filtering ?? true,
          generalSetting: generalSetting ?? true
        }
      });

      return {
        learningFocus: updatedPreferences.learningFocus ? JSON.parse(updatedPreferences.learningFocus) : [],
        appNotification: updatedPreferences.appNotification,
        filtering: updatedPreferences.filtering,
        generalSetting: updatedPreferences.generalSetting
      };
    } catch (error) {
      console.error('[PREFERENCES] Error updating user preferences:', error);
      throw new ApiError(500, 'Failed to update user preferences');
    }
  }

  /**
   * Get user's schedules
   */
  async getLearningSchedules(userId) {
    try {
      const schedules = await prisma.schedule.findMany({
        where: {
          userId,
          isActive: true,
          userAmolId: null
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return schedules;
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch schedules', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Create a new schedule
   */
  async createLearningSchedule(userId, scheduleData) {
    try {
      const { scheduleType, startTime, endTime, dayOfWeek } = scheduleData;

      const newSchedule = await prisma.schedule.create({
        data: {
          userId,
          scheduleType,
          startTime,
          endTime,
          dayOfWeek: scheduleType === 'weekly' ? dayOfWeek : null
        }
      });

      return newSchedule;
    } catch (error) {
      throw new ApiError(500, 'Failed to create schedule', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Update a schedule
   */
  async updateLearningSchedule(userId, scheduleId, scheduleData) {
    try {
      // Check if schedule exists and belongs to user
      const existingSchedule = await prisma.schedule.findFirst({
        where: {
          id: scheduleId,
          userId
        }
      });

      if (!existingSchedule) {
        throw new ApiError(404, 'Schedule not found', ErrorCodes.NOT_FOUND);
      }

      const updatedSchedule = await prisma.schedule.update({
        where: {
          id: scheduleId
        },
        data: {
          ...scheduleData,
          dayOfWeek: scheduleData.scheduleType === 'weekly' ? scheduleData.dayOfWeek : null
        }
      });

      return updatedSchedule;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to update schedule', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Delete a schedule
   */
  async deleteLearningSchedule(userId, scheduleId) {
    try {
      // Check if schedule exists and belongs to user
      const existingSchedule = await prisma.schedule.findFirst({
        where: {
          id: scheduleId,
          userId
        }
      });

      if (!existingSchedule) {
        throw new ApiError(404, 'Schedule not found', ErrorCodes.NOT_FOUND);
      }

      // Soft delete by setting isActive to false
      await prisma.schedule.update({
        where: {
          id: scheduleId
        },
        data: {
          isActive: false
        }
      });

      return { message: 'Schedule deleted successfully' };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'Failed to delete schedule', ErrorCodes.DATABASE_ERROR);
    }
  }

  /**
   * Get screen time settings
   */
  async getScreenTimeSettings(userId) {
    try {
      const settings = await prisma.screenTimeSettings.findUnique({
        where: { userId }
      });

      // Return default settings if none exist
      if (!settings) {
        return {
          screenTimeEnabled: true,
          dailyLimitMinutes: null,
          reminderEnabled: true
        };
      }

      return {
        screenTimeEnabled: settings.screenTimeEnabled,
        dailyLimitMinutes: settings.dailyLimitMinutes,
        reminderEnabled: settings.reminderEnabled
      };
    } catch (error) {
      console.error('[PREFERENCES] Error getting screen time settings:', error);
      throw new ApiError(500, 'Failed to get screen time settings');
    }
  }

  /**
   * Update screen time settings
   */
  async updateScreenTimeSettings(userId, settingsData) {
    try {
      const { screenTimeEnabled, dailyLimitMinutes, reminderEnabled } = settingsData;

      const updatedSettings = await prisma.screenTimeSettings.upsert({
        where: { userId },
        update: {
          screenTimeEnabled: screenTimeEnabled ?? true,
          dailyLimitMinutes: dailyLimitMinutes || null,
          reminderEnabled: reminderEnabled ?? true,
          updatedAt: new Date()
        },
        create: {
          userId,
          screenTimeEnabled: screenTimeEnabled ?? true,
          dailyLimitMinutes: dailyLimitMinutes || null,
          reminderEnabled: reminderEnabled ?? true
        }
      });

      return {
        screenTimeEnabled: updatedSettings.screenTimeEnabled,
        dailyLimitMinutes: updatedSettings.dailyLimitMinutes,
        reminderEnabled: updatedSettings.reminderEnabled
      };
    } catch (error) {
      console.error('[PREFERENCES] Error updating screen time settings:', error);
      throw new ApiError(500, 'Failed to update screen time settings');
    }
  }

  /**
   * Get reminder preferences
   */
  async getReminderPreferences(userId) {
    try {
      const preferences = await prisma.reminderPreferences.findUnique({
        where: { userId }
      });

      // Return default preferences if none exist
      if (!preferences) {
        return {
          prayerTimes: true,
          dailyAmal: true,
          learningActivities: false
        };
      }

      return {
        prayerTimes: preferences.prayerTimes,
        dailyAmal: preferences.dailyAmal,
        learningActivities: preferences.learningActivities
      };
    } catch (error) {
      console.error('[PREFERENCES] Error getting reminder preferences:', error);
      throw new ApiError(500, 'Failed to get reminder preferences');
    }
  }

  /**
   * Update reminder preferences
   */
  async updateReminderPreferences(userId, preferencesData) {
    try {
      const { prayerTimes, dailyAmal, learningActivities } = preferencesData;

      const updatedPreferences = await prisma.reminderPreferences.upsert({
        where: { userId },
        update: {
          prayerTimes: prayerTimes ?? true,
          dailyAmal: dailyAmal ?? true,
          learningActivities: learningActivities ?? false,
          updatedAt: new Date()
        },
        create: {
          userId,
          prayerTimes: prayerTimes ?? true,
          dailyAmal: dailyAmal ?? true,
          learningActivities: learningActivities ?? false
        }
      });

      return {
        prayerTimes: updatedPreferences.prayerTimes,
        dailyAmal: updatedPreferences.dailyAmal,
        learningActivities: updatedPreferences.learningActivities
      };
    } catch (error) {
      console.error('[PREFERENCES] Error updating reminder preferences:', error);
      throw new ApiError(500, 'Failed to update reminder preferences');
    }
  }
}

module.exports = new PreferencesService();