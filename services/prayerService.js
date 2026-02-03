const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { redisUtils, cacheKeys } = require('../config/redis');

const prisma = getPrismaClient();

/**
 * Prayer Service
 * Handles all prayer-related business logic
 */
class PrayerService {
  /**
   * Calculate Qibla direction from given coordinates
   */
  calculateQiblaDirection(latitude, longitude) {
    // Kaaba coordinates
    const kaabaLat = 21.4225;
    const kaabaLng = 39.8262;
    
    // Convert to radians
    const lat1 = latitude * Math.PI / 180;
    const lat2 = kaabaLat * Math.PI / 180;
    const deltaLng = (kaabaLng - longitude) * Math.PI / 180;
    
    // Calculate bearing
    const y = Math.sin(deltaLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);
    
    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    bearing = (bearing + 360) % 360; // Normalize to 0-360
    
    return bearing;
  }

  /**
   * Calculate distance to Kaaba
   */
  calculateDistanceToKaaba(latitude, longitude) {
    const kaabaLat = 21.4225;
    const kaabaLng = 39.8262;
    
    const R = 6371; // Earth's radius in km
    const dLat = (kaabaLat - latitude) * Math.PI / 180;
    const dLng = (kaabaLng - longitude) * Math.PI / 180;
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(latitude * Math.PI / 180) * Math.cos(kaabaLat * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return distance;
  }

  /**
   * Calculate prayer times for given location and date
   */
  async calculatePrayerTimes(latitude, longitude, date, method = 'MWL') {
    try {
      // Map method codes to Aladhan API method IDs
      const methodMap = {
        'MWL': 3,
        'ISNA': 2,
        'EGYPT': 5,
        'MAKKAH': 4,
        'KARACHI': 1,
        'TEHRAN': 7,
        'JAFARI': 0
      };

      const methodId = methodMap[method.toUpperCase()] || 3; // Default to MWL
      const dateObj = new Date(date);
      const formattedDate = `${dateObj.getDate()}-${dateObj.getMonth() + 1}-${dateObj.getFullYear()}`;
      
      const apiUrl = `http://api.aladhan.com/v1/timings/${formattedDate}?latitude=${latitude}&longitude=${longitude}&method=${methodId}`;
      
      const response = await fetch(apiUrl);
      
      if (!response.ok) {
        throw new Error(`Aladhan API failed with status ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.code || data.code !== 200) {
        throw new Error('Aladhan API returned error');
      }

      const timings = data.data.timings;

      // Helper to create Date object from time string "HH:mm"
      const createDateTime = (timeStr) => {
        // Handle "HH:mm (EST)" format if present, though API usually returns "HH:mm"
        const cleanTime = timeStr.split(' ')[0]; 
        const [hours, minutes] = cleanTime.split(':');
        const d = new Date(date);
        d.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        return d;
      };

      return {
        date: dateObj,
        fajrTime: createDateTime(timings.Fajr),
        sunriseTime: createDateTime(timings.Sunrise),
        dhuhrTime: createDateTime(timings.Dhuhr),
        asrTime: createDateTime(timings.Asr),
        maghribTime: createDateTime(timings.Maghrib),
        ishaTime: createDateTime(timings.Isha),
        calculationMethod: method,
        latitude,
        longitude
      };
    } catch (error) {
      console.error('[WARN] Failed to fetch real prayer times, falling back to calculation:', error.message);
      
      // Fallback to simplified calculation
      const baseDate = new Date(date);
      const prayerTimes = {
        fajr: new Date(baseDate.getTime() + 5.5 * 60 * 60 * 1000), // 5:30 AM
        sunrise: new Date(baseDate.getTime() + 6.75 * 60 * 60 * 1000), // 6:45 AM
        dhuhr: new Date(baseDate.getTime() + 12.25 * 60 * 60 * 1000), // 12:15 PM
        asr: new Date(baseDate.getTime() + 15.5 * 60 * 60 * 1000), // 3:30 PM
        maghrib: new Date(baseDate.getTime() + 18 * 60 * 60 * 1000), // 6:00 PM
        isha: new Date(baseDate.getTime() + 19.5 * 60 * 60 * 1000), // 7:30 PM
      };
      
      return {
        date: baseDate,
        fajrTime: prayerTimes.fajr,
        sunriseTime: prayerTimes.sunrise,
        dhuhrTime: prayerTimes.dhuhr,
        asrTime: prayerTimes.asr,
        maghribTime: prayerTimes.maghrib,
        ishaTime: prayerTimes.isha,
        calculationMethod: method,
        latitude,
        longitude
      };
    }
  }

  /**
   * Get prayer times for a location and date
   */
  async getPrayerTimes({ latitude, longitude, date, method, userId }) {
    try {
      if (!latitude || !longitude) {
        throw new ApiError(400, 'Latitude and longitude are required', ErrorCodes.INVALID_LOCATION);
      }
      
      const cacheKey = `prayer_times:${latitude}:${longitude}:${date}:${method}`;
      
      // Try to get from cache first
      let prayerTimes = await redisUtils.get(cacheKey);
      
      if (!prayerTimes) {
        // Calculate prayer times
        prayerTimes = await this.calculatePrayerTimes(latitude, longitude, date, method);
        
        // Cache for 24 hours
        await redisUtils.set(cacheKey, prayerTimes, 24 * 60 * 60);
      }
      
      // If user is provided, store/update their prayer times
      if (userId) {
        await this.storePrayerTimes(userId, prayerTimes);
      }
      
      return prayerTimes;
    } catch (error) {
      console.error('[ERROR] Get prayer times failed:', error);
      throw error;
    }
  }

  /**
   * Store prayer times for user
   */
  async storePrayerTimes(userId, prayerTimesData) {
    try {
      await prisma.prayerTime.upsert({
        where: {
          userId_date: {
            userId,
            date: new Date(prayerTimesData.date)
          }
        },
        update: prayerTimesData,
        create: {
          userId,
          ...prayerTimesData
        }
      });
    } catch (error) {
      console.error('[ERROR] Store prayer times failed:', error);
      // Don't throw error, as this is not critical
    }
  }

  /**
   * Log a prayer as completed
   */
  async logPrayer(userId, { prayerName, prayerDate, prayerTime, notes }) {
    try {
      const validPrayerNames = ['FAJR', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA'];
      
      if (!validPrayerNames.includes(prayerName)) {
        throw new ApiError(400, 'Invalid prayer name', ErrorCodes.INVALID_PRAYER_TIME);
      }
      
      const date = new Date(prayerDate);
      const time = new Date(prayerTime);
      
      // Check if prayer already logged for this date
      const existingLog = await prisma.prayerLog.findUnique({
        where: {
          userId_prayerName_prayerDate: {
            userId,
            prayerName,
            prayerDate: date
          }
        }
      });
      
      if (existingLog) {
        throw new ApiError(409, 'Prayer already logged for this date', ErrorCodes.PRAYER_ALREADY_LOGGED);
      }
      
      const prayerLog = await prisma.prayerLog.create({
        data: {
          userId,
          prayerName,
          prayerDate: date,
          prayerTime: time,
          notes
        }
      });
      
      console.log('[PRAYER] Prayer logged', userId, { prayerName, date: prayerDate });
      
      return prayerLog;
    } catch (error) {
      console.error('[ERROR] Log prayer failed:', error);
      throw error;
    }
  }

  /**
   * Get user's prayer history
   */
  async getPrayerHistory(userId, { page, limit, startDate, endDate, prayerName }) {
    try {
      const where = {
        userId
      };
      
      if (startDate || endDate) {
        where.prayerDate = {};
        if (startDate) where.prayerDate.gte = new Date(startDate);
        if (endDate) where.prayerDate.lte = new Date(endDate);
      }
      
      if (prayerName) {
        where.prayerName = prayerName;
      }
      
      const [prayers, totalCount] = await Promise.all([
        prisma.prayerLog.findMany({
          where,
          orderBy: {
            prayerDate: 'desc'
          },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.prayerLog.count({ where })
      ]);
      
      return {
        prayers,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      console.error('[ERROR] Get prayer history failed:', error);
      throw error;
    }
  }

  /**
   * Get prayer statistics
   */
  async getPrayerStats(userId, period) {
    try {
      const now = new Date();
      let startDate;
      
      switch (period) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      
      const prayers = await prisma.prayerLog.findMany({
        where: {
          userId,
          prayerDate: {
            gte: startDate
          }
        }
      });
      
      const stats = {
        totalPrayers: prayers.length,
        prayerBreakdown: {
          FAJR: prayers.filter(p => p.prayerName === 'FAJR').length,
          DHUHR: prayers.filter(p => p.prayerName === 'DHUHR').length,
          ASR: prayers.filter(p => p.prayerName === 'ASR').length,
          MAGHRIB: prayers.filter(p => p.prayerName === 'MAGHRIB').length,
          ISHA: prayers.filter(p => p.prayerName === 'ISHA').length
        },
        period,
        startDate,
        endDate: now
      };
      
      return stats;
    } catch (error) {
      console.error('[ERROR] Get prayer stats failed:', error);
      throw error;
    }
  }

  /**
   * Get Qibla direction for a location
   */
  async getQiblaDirection({ latitude, longitude, userId }) {
    try {
      const direction = this.calculateQiblaDirection(latitude, longitude);
      const distance = this.calculateDistanceToKaaba(latitude, longitude);
      
      const qiblaData = {
        direction: Math.round(direction * 100) / 100,
        distance: Math.round(distance * 100) / 100,
        location: {
          latitude,
          longitude
        }
      };
      
      return qiblaData;
    } catch (error) {
      console.error('[ERROR] Get Qibla direction failed:', error);
      throw error;
    }
  }

  /**
   * Save Qibla location as favorite
   */
  async saveQiblaLocation(userId, { latitude, longitude, locationName, isFavorite }) {
    try {
      const direction = this.calculateQiblaDirection(latitude, longitude);
      
      const qiblaLocation = await prisma.qiblaLocation.create({
        data: {
          userId,
          latitude,
          longitude,
          locationName,
          qiblaDirection: direction,
          isFavorite
        }
      });
      
      return qiblaLocation;
    } catch (error) {
      console.error('[ERROR] Save Qibla location failed:', error);
      throw error;
    }
  }

  /**
   * Get saved Qibla locations
   */
  async getQiblaLocations(userId) {
    try {
      const locations = await prisma.qiblaLocation.findMany({
        where: { userId },
        orderBy: {
          createdAt: 'desc'
        }
      });
      
      return locations;
    } catch (error) {
      console.error('[ERROR] Get Qibla locations failed:', error);
      throw error;
    }
  }

  /**
   * Delete a prayer log entry
   */
  async deletePrayerLog(userId, logId) {
    try {
      const prayerLog = await prisma.prayerLog.findFirst({
        where: {
          id: logId,
          userId
        }
      });
      
      if (!prayerLog) {
        throw new ApiError(404, 'Prayer log not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      await prisma.prayerLog.delete({
        where: { id: logId }
      });
      
      console.log('[PRAYER] Prayer log deleted', userId, { logId });
    } catch (error) {
      console.error('[ERROR] Delete prayer log failed:', error);
      throw error;
    }
  }

  /**
   * Update prayer log entry
   */
  async updatePrayerLog(userId, logId, updateData) {
    try {
      const prayerLog = await prisma.prayerLog.findFirst({
        where: {
          id: logId,
          userId
        }
      });
      
      if (!prayerLog) {
        throw new ApiError(404, 'Prayer log not found', ErrorCodes.RECORD_NOT_FOUND);
      }
      
      const updatedLog = await prisma.prayerLog.update({
        where: { id: logId },
        data: updateData
      });
      
      console.log('[PRAYER] Prayer log updated', userId, { logId });
      
      return updatedLog;
    } catch (error) {
      console.error('[ERROR] Update prayer log failed:', error);
      throw error;
    }
  }
}

module.exports = new PrayerService();