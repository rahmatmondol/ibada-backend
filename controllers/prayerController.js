const prayerService = require('../services/prayerService');
const { ApiError } = require('../utils/apiError');

/**
 * Prayer Controller
 * Handles all prayer-related HTTP requests
 */
class PrayerController {
  /**
   * Get prayer times for a location and date
   */
  async getPrayerTimes(req, res, next) {
    try {
      const { latitude, longitude, date, method } = req.query;
      const userId = req.user?.id;
      
      const prayerTimes = await prayerService.getPrayerTimes({
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        date: date || new Date().toISOString().split('T')[0],
        method: method || 'MWL',
        userId
      });
      
      res.json({
        success: true,
        message: 'Prayer times retrieved successfully',
        data: prayerTimes
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Log a prayer as completed
   */
  async logPrayer(req, res, next) {
    try {
      const userId = req.user.id;
      const { prayerName, prayerDate, prayerTime, notes } = req.body;
      
      const prayerLog = await prayerService.logPrayer(userId, {
        prayerName,
        prayerDate,
        prayerTime,
        notes
      });
      
      res.status(201).json({
        success: true,
        message: 'Prayer logged successfully',
        data: prayerLog
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's prayer history
   */
  async getPrayerHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, startDate, endDate, prayerName } = req.query;
      
      const history = await prayerService.getPrayerHistory(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        startDate,
        endDate,
        prayerName
      });
      
      res.json({
        success: true,
        message: 'Prayer history retrieved successfully',
        data: history
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get prayer statistics
   */
  async getPrayerStats(req, res, next) {
    try {
      const userId = req.user.id;
      const { period = 'month' } = req.query;
      
      const stats = await prayerService.getPrayerStats(userId, period);
      
      res.json({
        success: true,
        message: 'Prayer statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Qibla direction for a location
   */
  async getQiblaDirection(req, res, next) {
    try {
      const { latitude, longitude } = req.query;
      const userId = req.user?.id;
      
      if (!latitude || !longitude) {
        throw new ApiError(400, 'Latitude and longitude are required');
      }
      
      const qiblaData = await prayerService.getQiblaDirection({
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        userId
      });
      
      res.json({
        success: true,
        message: 'Qibla direction calculated successfully',
        data: qiblaData
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Save Qibla location as favorite
   */
  async saveQiblaLocation(req, res, next) {
    try {
      const userId = req.user.id;
      const { latitude, longitude, locationName, isFavorite = true } = req.body;
      
      const savedLocation = await prayerService.saveQiblaLocation(userId, {
        latitude,
        longitude,
        locationName,
        isFavorite
      });
      
      res.status(201).json({
        success: true,
        message: 'Qibla location saved successfully',
        data: savedLocation
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get saved Qibla locations
   */
  async getQiblaLocations(req, res, next) {
    try {
      const userId = req.user.id;
      
      const locations = await prayerService.getQiblaLocations(userId);
      
      res.json({
        success: true,
        message: 'Qibla locations retrieved successfully',
        data: {
          locations
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a prayer log entry
   */
  async deletePrayerLog(req, res, next) {
    try {
      const userId = req.user.id;
      const { logId } = req.params;
      
      await prayerService.deletePrayerLog(userId, logId);
      
      res.json({
        success: true,
        message: 'Prayer log deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update prayer log entry
   */
  async updatePrayerLog(req, res, next) {
    try {
      const userId = req.user.id;
      const { logId } = req.params;
      const updateData = req.body;
      
      const updatedLog = await prayerService.updatePrayerLog(userId, logId, updateData);
      
      res.json({
        success: true,
        message: 'Prayer log updated successfully',
        data: updatedLog
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PrayerController();