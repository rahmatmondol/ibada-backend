const preferencesService = require('../services/preferencesService');
const { ApiError } = require('../utils/apiError');

/**
 * Preferences Controller
 * Handles all preferences-related HTTP requests
 */
class PreferencesController {
  /**
   * Get user preferences
   */
  async getPreferences(req, res, next) {
    try {
      const userId = req.user.id;
      const preferences = await preferencesService.getUserPreferences(userId);

      res.json({
        success: true,
        message: 'Preferences retrieved successfully',
        data: {
          preferences
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user preferences
   */
  async updatePreferences(req, res, next) {
    try {
      const userId = req.user.id;
      const preferencesData = req.body;

      const updatedPreferences = await preferencesService.updateUserPreferences(userId, preferencesData);

      res.json({
        success: true,
        message: 'Preferences updated successfully',
        data: {
          preferences: updatedPreferences
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get learning schedules
   */
  async getLearningSchedules(req, res, next) {
    try {
      const userId = req.user.id;
      const schedules = await preferencesService.getLearningSchedules(userId);

      res.json({
        success: true,
        message: 'Learning schedules retrieved successfully',
        data: {
          schedules
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create learning schedule
   */
  async createLearningSchedule(req, res, next) {
    try {
      const userId = req.user.id;
      const scheduleData = req.body;

      const newSchedule = await preferencesService.createLearningSchedule(userId, scheduleData);

      res.status(201).json({
        success: true,
        message: 'Learning schedule created successfully',
        data: {
          schedule: newSchedule
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update learning schedule
   */
  async updateLearningSchedule(req, res, next) {
    try {
      const userId = req.user.id;
      const { scheduleId } = req.params;
      const scheduleData = req.body;

      const updatedSchedule = await preferencesService.updateLearningSchedule(userId, scheduleId, scheduleData);

      res.json({
        success: true,
        message: 'Learning schedule updated successfully',
        data: {
          schedule: updatedSchedule
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete learning schedule
   */
  async deleteLearningSchedule(req, res, next) {
    try {
      const userId = req.user.id;
      const { scheduleId } = req.params;

      await preferencesService.deleteLearningSchedule(userId, scheduleId);

      res.json({
        success: true,
        message: 'Learning schedule deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get screen time settings
   */
  async getScreenTimeSettings(req, res, next) {
    try {
      const userId = req.user.id;
      const settings = await preferencesService.getScreenTimeSettings(userId);

      res.json({
        success: true,
        message: 'Screen time settings retrieved successfully',
        data: {
          settings
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update screen time settings
   */
  async updateScreenTimeSettings(req, res, next) {
    try {
      const userId = req.user.id;
      const settingsData = req.body;

      const updatedSettings = await preferencesService.updateScreenTimeSettings(userId, settingsData);

      res.json({
        success: true,
        message: 'Screen time settings updated successfully',
        data: {
          settings: updatedSettings
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get reminder preferences
   */
  async getReminderPreferences(req, res, next) {
    try {
      const userId = req.user.id;
      const preferences = await preferencesService.getReminderPreferences(userId);

      res.json({
        success: true,
        message: 'Reminder preferences retrieved successfully',
        data: {
          preferences
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update reminder preferences
   */
  async updateReminderPreferences(req, res, next) {
    try {
      const userId = req.user.id;
      const preferencesData = req.body;

      const updatedPreferences = await preferencesService.updateReminderPreferences(userId, preferencesData);

      res.json({
        success: true,
        message: 'Reminder preferences updated successfully',
        data: {
          preferences: updatedPreferences
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PreferencesController();