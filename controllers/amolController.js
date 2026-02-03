const amolService = require('../services/amolService');
const { ApiError } = require('../utils/apiError');
const { generateImageUrl } = require('../middleware/upload');

/**
 * Amol Controller
 * Handles all Amol-related HTTP requests
 */
class AmolController {
  /**
   * Get all Amols with pagination and filtering (Admin)
   */
  async getAmols(req, res, next) {
    try {
      const { page = 1, limit = 20, category, type, search, status } = req.query;
      const userId = req.user?.id; // Get userId from authenticated user if available

      const amols = await amolService.getAmols({
        page: parseInt(page),
        limit: parseInt(limit),
        category,
        type,
        search,
        status,
        userId
      });

      res.json({
        success: true,
        message: 'Amols retrieved successfully',
        data: amols
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Today's Amols
   */
  async getTodayAmols(req, res, next) {
    try {
      const userId = req.user.id;
      const amols = await amolService.getTodayAmols(userId);

      res.json({
        success: true,
        message: 'Today amols retrieved successfully',
        data: amols
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get a specific Amol by ID
   */
  async getAmol(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id; // Get userId from authenticated user if available

      const amol = await amolService.getAmolById(id, userId);

      res.json({
        success: true,
        message: 'Amol retrieved successfully',
        data: amol
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Surah by Juz number
   */
  async getSurahByJuz(req, res, next) {
    try {
      const { number } = req.params;
      const userId = req.user?.id; // Get userId from authenticated user if available

      const surah = await amolService.getSurahByJuz(number, userId);

      res.json({
        success: true,
        message: 'Surah retrieved successfully',
        data: surah
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Ayahs by Surah number
   */
  async getAyahsBySurah(req, res, next) {
    try {
      const { number } = req.params;
      const userId = req.user?.id; // Get userId from authenticated user if available

      const result = await amolService.getAyahsBySurah(number, userId);

      res.json({
        success: true,
        message: 'Ayahs retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle Ayah completion status
   */
  async toggleAyahCompletion(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const userId = req.user.id;

      const result = await amolService.toggleAyahCompletion(userId, parseInt(surahNumber), parseInt(ayahNumber));

      res.json({
        success: true,
        message: result.isCompleted ? 'Ayah marked as completed' : 'Ayah marked as uncompleted',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new Amol (Admin)
   */
  async createAmol(req, res, next) {
    try {
      const { type, difficulty, ...validAmolData } = req.body;
      const createdBy = req.user.id;

      // Map the request fields to match Prisma schema
      const amolData = {
        ...validAmolData,
        amolType: type || 'one_time', // Map 'type' to 'amolType'
        // Remove difficulty as it's not in the schema
        targetCount: parseInt(validAmolData.targetCount),
        rewardPoints: parseInt(validAmolData.rewardPoints),
        amolData: validAmolData.amolData ? JSON.stringify(validAmolData.amolData) : null
      };

      // Handle image upload
      if (req.file) {
        amolData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }

      const amol = await amolService.createAmol({
        ...amolData,
        createdBy
      });

      res.status(201).json({
        success: true,
        message: 'Amol created successfully',
        data: amol
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update an existing Amol (Admin)
   */
  async updateAmol(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      // Handle image upload
      if (req.file) {
        updateData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }

      const amol = await amolService.updateAmol(id, updateData);

      res.json({
        success: true,
        message: 'Amol updated successfully',
        data: amol
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete an Amol (Admin)
   */
  async deleteAmol(req, res, next) {
    try {
      const { id } = req.params;

      await amolService.deleteAmol(id);

      res.json({
        success: true,
        message: 'Amol deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserQuranProgress(req, res, next) {
    try {
      const userId = req.user.id;
      const progress = await amolService.getUserQuranProgress(userId);

      res.json({
        success: true,
        message: 'Quran progress retrieved successfully',
        data: progress
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Amol categories
   */
  async getAmolCategories(req, res, next) {
    try {
      const { includeChildren } = req.query;
      const categories = await amolService.getCategories({
        includeChildren: includeChildren === 'true'
      });

      res.json({
        success: true,
        message: 'Amol categories retrieved successfully',
        data: {
          categories
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Amol category
   */
  async getAmolCategory(req, res, next) {
    try {
      const { id } = req.params;

      const category = await amolService.getCategory(id);

      res.json({
        success: true,
        message: 'Amol category retrieved successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Amol subcategory
   */
  async getAmolSubCategory(req, res, next) {
    try {
      const { id } = req.params;

      const subCategory = await amolService.getSubCategory(id);

      res.json({
        success: true,
        message: 'Amol subcategory retrieved successfully',
        data: subCategory
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all subcategories
   */
  async getAllSubCategories(req, res, next) {
    try {
      const subCategories = await amolService.getAllSubCategories();

      res.json({
        success: true,
        message: 'All subcategories retrieved successfully',
        data: { subCategories }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new Amol category (Admin)
   */
  async createAmolCategory(req, res, next) {
    try {
      const categoryData = req.body;
      // Handle image upload if provided
      if (req.file) {
        categoryData.imageUrl = generateImageUrl(req.file.filename,'amol');
      }

      const category = await amolService.createCategory(categoryData);

      res.status(201).json({
        success: true,
        message: 'Amol category created successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update an Amol category (Admin)
   */
  async updateAmolCategory(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      // Handle image upload if provided
      if (req.file) {
        updateData.imageUrl = generateImageUrl(req.file.filename,'amol');
      }

      const category = await amolService.updateCategory(id, updateData);

      res.json({
        success: true,
        message: 'Amol category updated successfully',
        data: category
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete an Amol category (Admin)
   */
  async deleteAmolCategory(req, res, next) {
    try {
      const { id } = req.params;

      await amolService.deleteCategory(id);

      res.json({
        success: true,
        message: 'Amol category deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get available Amols for user participation
   */
  async getAvailableAmols(req, res, next) {
    try {
      const { category, type, search } = req.query;
      const userId = req.user.id;

      const amols = await amolService.getAvailableAmols({
        category,
        type,
        search,
        userId
      });

      res.json({
        success: true,
        message: 'Available Amols retrieved successfully',
        data: amols
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Join an Amol (User)
   */
  async joinAmol(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const { scheduleData } = req.body;

      const userAmol = await amolService.joinAmol(userId, id, scheduleData);

      res.status(201).json({
        success: true,
        message: 'Successfully joined Amol',
        data: userAmol
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's active Amols
   */
  async getUserAmols(req, res, next) {
    try {
      const userId = req.user.id;
      const { status, page = 1, limit = 20, } = req.query;

      const userAmols = await amolService.getUserAmols(userId, {
        status,
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.json({
        success: true,
        message: 'User Amols retrieved successfully',
        data: userAmols
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Mark Amol completion
   */
  async markCompletion(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      // Support both direct body and nested completionData
      const completionData = req.body.completionData || req.body;

      const completion = await amolService.markCompletion(userId, id, completionData);

      res.json({
        success: true,
        message: 'Amol completion recorded successfully',
        data: completion
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Finish Amol (set to 100% complete)
   */
  async finishAmol(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      const completion = await amolService.markCompletion(userId, id, { setProgress: 100 });

      res.json({
        success: true,
        message: 'Amol finished successfully',
        data: completion
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Increment Amol progress (for incremental completion types like Dhikr)
   */
  async incrementProgress(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const incrementData = req.body;

      const result = await amolService.incrementProgress(userId, id, incrementData);

      res.json({
        success: true,
        message: 'Progress incremented successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  //incrementDhikrProgress
  async incrementDhikrProgress(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const incrementData = req.body;

      const result = await amolService.incrementDhikrProgress(userId, id, incrementData);

      res.json({
        success: true,
        message: 'Dhikr progress incremented successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's Amol progress
   */
  async getAmolProgress(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const progress = await amolService.getAmolProgress(userId, id);

      res.json({
        success: true,
        message: 'Amol progress retrieved successfully',
        data: progress
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Leave an Amol (User)
   */
  async leaveAmol(req, res, next) {
    try {
      const { id } = req.params; // The route param is :id, which corresponds to userAmolId in this context
      const userAmolId = id;
      const userId = req.user.id;

      await amolService.leaveAmol(userId, userAmolId);

      res.json({
        success: true,
        message: 'Left Amol successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Set Amol schedule (User)
   */
  async setAmolSchedule(req, res, next) {
    try {
      const { userAmolId } = req.params;
      const userId = req.user.id;
      const scheduleData = req.body;

      const schedule = await amolService.setAmolSchedule(userId, userAmolId, scheduleData);

      res.json({
        success: true,
        message: 'Amol schedule set successfully',
        data: schedule
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Amol schedule (User)
   */
  async getAmolSchedule(req, res, next) {
    try {
      const { userAmolId } = req.params;
      const userId = req.user.id;

      const schedule = await amolService.getAmolSchedule(userId, userAmolId);

      res.json({
        success: true,
        message: 'Amol schedule retrieved successfully',
        data: schedule
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete Amol schedule (User)
   */
  async deleteAmolSchedule(req, res, next) {
    try {
      const { userAmolId } = req.params;
      const userId = req.user.id;

      await amolService.deleteAmolSchedule(userId, userAmolId);

      res.json({
        success: true,
        message: 'Amol schedule deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user reminders
   */
  async getUserReminders(req, res, next) {
    try {
      const userId = req.user.id;
      const { limit = 20 } = req.query;

      const reminders = await amolService.getUserReminders(userId, { limit: parseInt(limit) });

      res.json({
        success: true,
        message: 'User reminders retrieved successfully',
        data: reminders
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete reminder
   */
  async completeReminder(req, res, next) {
    try {
      const { reminderId } = req.params;
      const userId = req.user.id;

      const reminder = await amolService.completeReminder(userId, reminderId);

      res.json({
        success: true,
        message: 'Reminder completed successfully',
        data: reminder
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add Amol to wishlist
   */
  async addToWishlist(req, res, next) {
    try {
      const { amolId } = req.params;
      const userId = req.user.id;
      const data = req.body;

      const wishlistItem = await amolService.addToWishlist(userId, amolId, data);

      res.status(201).json({
        success: true,
        message: 'Amol added to wishlist successfully',
        data: wishlistItem
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's wishlist
   */
  async getUserWishlist(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, priority } = req.query;

      const wishlist = await amolService.getUserWishlist(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        priority
      });

      res.json({
        success: true,
        message: 'Wishlist retrieved successfully',
        data: wishlist
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update wishlist item
   */
  async updateWishlistItem(req, res, next) {
    try {
      const { wishlistItemId } = req.params;
      const userId = req.user.id;
      const data = req.body;

      const wishlistItem = await amolService.updateWishlistItem(userId, wishlistItemId, data);

      res.json({
        success: true,
        message: 'Wishlist item updated successfully',
        data: wishlistItem
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Remove from wishlist
   */
  async removeFromWishlist(req, res, next) {
    try {
      const { amolId } = req.params;
      const userId = req.user.id;

      await amolService.removeFromWishlist(userId, amolId);

      res.json({
        success: true,
        message: 'Amol removed from wishlist successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's prayer times
   */
  async getUserPrayerTimes(req, res, next) {
    try {
      const userId = req.user.id;
      const { date, latitude, longitude, Latitude, Longitude } = req.query;

      // Handle case variations for coordinates
      const finalLat = latitude || Latitude;
      const finalLng = longitude || Longitude;

      const prayerTimes = await amolService.getUserPrayerTimes(userId, { 
        date,
        latitude: finalLat ? parseFloat(finalLat) : undefined,
        longitude: finalLng ? parseFloat(finalLng) : undefined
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
   * Get current prayer information
   */
  async getCurrentPrayer(req, res, next) {
    try {
      const userId = req.user.id;

      const currentPrayerInfo = await amolService.getCurrentPrayer(userId);

      res.json({
        success: true,
        message: 'Current prayer information retrieved successfully',
        data: currentPrayerInfo
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete a prayer
   */
  async completePrayer(req, res, next) {
    try {
      const userId = req.user.id;
      const { prayerName, date, prayerTime } = req.body;

      const result = await amolService.completePrayer(userId, {
        prayerName,
        date,
        prayerTime
      });

      res.json({
        success: true,
        message: 'Prayer completed successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get prayer logs
   */
  async getPrayerLogs(req, res, next) {
    try {
      const userId = req.user.id;
      const { date, startDate, endDate } = req.query;

      const logs = await amolService.getPrayerLogs(userId, {
        date,
        startDate,
        endDate
      });

      res.json({
        success: true,
        message: 'Prayer logs retrieved successfully',
        data: logs
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get available Dhikrs (Sets)
   */
  async getDhikrs(req, res, next) {
    try {
      const dhikrs = await amolService.getDhikrs();
      res.json({
        success: true,
        message: 'Dhikrs retrieved successfully',
        data: dhikrs
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete Dhikr
   */
  async completeDhikr(req, res, next) {
    try {
      const userId = req.user.id;
      const { amolId, count, date } = req.body;

      const result = await amolService.completeDhikr(userId, {
        amolId,
        count,
        date
      });

      res.json({
        success: true,
        message: 'Dhikr completed successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Dhikr Logs
   */
  async getDhikrLogs(req, res, next) {
    try {
      const userId = req.user.id;
      const { dhikrId, date, startDate, endDate } = req.query;

      const logs = await amolService.getDhikrLogs(userId, {
        dhikrId,
        date,
        startDate,
        endDate
      });

      res.json({
        success: true,
        message: 'Dhikr logs retrieved successfully',
        data: logs
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete Dhikr Log
   */
  async deleteDhikrLog(req, res, next) {
    try {
      const userId = req.user.id;
      const { logId } = req.params;

      await amolService.deleteDhikrLog(userId, logId);

      res.json({
        success: true,
        message: 'Dhikr log deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get User Amol Duas and Progress
   */
  async getUserAmolDuas(req, res, next) {
    try {
      const userId = req.user.id;
      const { userAmolId } = req.params;

      const result = await amolService.getUserAmolDuas(userId, userAmolId);

      res.json({
        success: true,
        message: 'Amol Duas retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete a Dua Ayah
   */
  async completeDuaAyah(req, res, next) {
    try {
      const userId = req.user.id;
      const { userAmolId, duaId } = req.params;

      const result = await amolService.completeDuaAyah(userId, userAmolId, duaId);

      res.json({
        success: true,
        message: 'Dua Ayah completed successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create an Amol group
   */
  async createAmolGroup(req, res, next) {
    try {
      const { amolId } = req.params;
      const userId = req.user.id;
      const data = req.body;

      const group = await amolService.createAmolGroup(userId, amolId, data);

      res.status(201).json({
        success: true,
        message: 'Amol group created successfully',
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  //get all groups
  async getGroups(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, search } = req.query;

      const result = await amolService.getGroups(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        search
      });

      res.json({
        success: true,
        message: 'Groups retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Amol groups
   */
  async getAmolGroups(req, res, next) {
    try {
      const { amolId } = req.params;
      const { page = 1, limit = 20, search } = req.query;

      const groups = await amolService.getAmolGroups(amolId, {
        page: parseInt(page),
        limit: parseInt(limit),
        search
      });

      res.json({
        success: true,
        message: 'Amol groups retrieved successfully',
        data: groups
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all public Amol groups (across all Amols)
   */
  async getAllPublicGroups(req, res, next) {
    try {
      const { page = 1, limit = 20, search } = req.query;

      const groups = await amolService.getAllPublicGroups({
        page: parseInt(page),
        limit: parseInt(limit),
        search
      });

      res.json({
        success: true,
        message: 'Public groups retrieved successfully',
        data: groups
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Group Details
   */
  async getGroupDetails(req, res, next) {
    try {
      const { groupId } = req.params;

      const group = await amolService.getGroupDetails(groupId);

      res.json({
        success: true,
        message: 'Group details retrieved successfully',
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Join an Amol group
   */
  async joinAmolGroup(req, res, next) {
    try {
      const { groupId } = req.params;
      const userId = req.user.id;

      const membership = await amolService.joinAmolGroup(userId, groupId);

      res.status(201).json({
        success: true,
        message: 'Joined group successfully',
        data: membership
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update Amol Group
   */
  async updateAmolGroup(req, res, next) {
    try {
      const { groupId } = req.params;
      const userId = req.user.id;
      const updateData = req.body;

      const group = await amolService.updateAmolGroup(userId, groupId, updateData);

      res.json({
        success: true,
        message: 'Group updated successfully',
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete Amol Group
   */
  async deleteAmolGroup(req, res, next) {
    try {
      const { groupId } = req.params;
      const userId = req.user.id;

      await amolService.deleteAmolGroup(userId, groupId);

      res.json({
        success: true,
        message: 'Group deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's Amol groups
   */
  async getUserAmolGroups(req, res, next) {
    try {
      const { amolId } = req.params;
      const userId = req.user.id;

      const groups = await amolService.getUserAmolGroups(userId, amolId);

      res.json({
        success: true,
        message: 'User Amol groups retrieved successfully',
        data: groups
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's total points
   */
  async getUserPoints(req, res, next) {
    try {
      const userId = req.user.id;

      const pointsData = await amolService.getUserPoints(userId);

      res.json({
        success: true,
        message: 'User points retrieved successfully',
        data: pointsData
      });
    } catch (error) {
      next(error);
    }
  }

  // ===== Admin: Amol Juz selection management =====
  async setJuzSelection(req, res, next) {
    try {
      const { id } = req.params; // amolId
      const { juzNumber } = req.body;
      if (typeof juzNumber !== 'number') {
        throw new ApiError(400, 'juzNumber must be a number');
      }
      const selection = await amolService.setJuzSelection(id, juzNumber);
      res.status(201).json({ success: true, message: 'Juz selection set', data: selection });
    } catch (error) { next(error); }
  }

  async getJuzSelection(req, res, next) {
    try {
      const { id } = req.params; // amolId
      const selection = await amolService.getJuzSelection(id);
      res.json({ success: true, message: 'Juz selection retrieved', data: selection });
    } catch (error) { next(error); }
  }

  async deleteJuzSelection(req, res, next) {
    try {
      const { id } = req.params; // amolId
      await amolService.deleteJuzSelection(id);
      res.json({ success: true, message: 'Juz selection deleted' });
    } catch (error) { next(error); }
  }

  // ===== Admin: Quran ayah audio + translations =====
  async uploadAyahAudio(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const file = req.file;
      if (!file) {
        throw new ApiError(400, 'Audio file is required');
      }
      const result = await amolService.setAyahAudio(parseInt(surahNumber), parseInt(ayahNumber), file.filename);
      res.status(201).json({ success: true, message: 'Ayah audio uploaded', data: result });
    } catch (error) {
      next(error);
    }
  }

  async setAyahTranslations(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const { translations } = req.body; // array of { lang, text }
      if (!Array.isArray(translations) || translations.length === 0) {
        throw new ApiError(400, 'translations must be a non-empty array');
      }
      const result = await amolService.setAyahTranslations(parseInt(surahNumber), parseInt(ayahNumber), translations);
      res.json({ success: true, message: 'Ayah translations updated', data: result });
    } catch (error) {
      next(error);
    }
  }

  async setSurahMetadata(req, res, next) {
    try {
      const { number } = req.params;
      const data = req.body;
      const result = await amolService.setSurahMetadata(parseInt(number), data);
      res.json({ success: true, message: 'Surah metadata updated', data: result });
    } catch (error) { next(error); }
  }

  async setJuzMetadata(req, res, next) {
    try {
      const { number } = req.params;
      const data = req.body;
      const result = await amolService.setJuzMetadata(parseInt(number), data);
      res.json({ success: true, message: 'Juz metadata updated', data: result });
    } catch (error) { next(error); }
  }

  async setAyahMetadata(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const data = req.body;
      const result = await amolService.setAyahMetadata(parseInt(surahNumber), parseInt(ayahNumber), data);
      res.json({ success: true, message: 'Ayah metadata updated', data: result });
    } catch (error) { next(error); }
  }

  // ===== Admin: Import from alquran.cloud =====
  async importSurahFromEdition(req, res, next) {
    try {
      const { editionId, number } = req.params;
      const result = await amolService.importSurahFromEdition(editionId, parseInt(number));
      res.status(201).json({ success: true, message: 'Surah imported', data: result });
    } catch (error) {
      next(error);
    }
  }

  async importJuzFromEdition(req, res, next) {
    try {
      const { editionId, number } = req.params;
      const result = await amolService.importJuzFromEdition(editionId, parseInt(number));
      res.status(201).json({ success: true, message: 'Juz imported', data: result });
    } catch (error) {
      next(error);
    }
  }

  // ===== Admin: list editions metadata from alquran.cloud =====
  async listEditionLanguages(req, res, next) {
    try {
      const data = await amolService.listEditionLanguages();
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionsByLanguage(req, res, next) {
    try {
      const { language } = req.params;
      const data = await amolService.listEditionsByLanguage(language);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionTypes(req, res, next) {
    try {
      const data = await amolService.listEditionTypes();
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionsByType(req, res, next) {
    try {
      const { type } = req.params;
      const data = await amolService.listEditionsByType(type);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionFormats(req, res, next) {
    try {
      const data = await amolService.listEditionFormats();
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionsByFormat(req, res, next) {
    try {
      const { format } = req.params;
      const data = await amolService.listEditionsByFormat(format);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }
}

module.exports = new AmolController();
