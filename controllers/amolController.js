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
        rewardPoints: parseInt(validAmolData.rewardPoints)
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

  /**
   * Get Amol categories
   */
  async getAmolCategories(req, res, next) {
    try {
      const categories = await amolService.getCategories();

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
      const { completionData } = req.body;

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
      const { userAmolId } = req.params;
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
      const { wishlistItemId } = req.params;
      const userId = req.user.id;

      await amolService.removeFromWishlist(userId, wishlistItemId);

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
      const { date } = req.query;

      const prayerTimes = await amolService.getUserPrayerTimes(userId, { date });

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
}

module.exports = new AmolController();