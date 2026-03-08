const userService = require('../services/userService');
const { ApiError } = require('../utils/apiError');
const { cleanupOldProfilePicture, generateProfilePictureUrl } = require('../middleware/upload');

/**
 * User Controller
 * Handles all user management HTTP requests
 */
class UserController {
  /**
   * Get current user profile
   */
  async getProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const profile = await userService.getUserProfile(userId);

      res.json({
        success: true,
        message: 'Profile retrieved successfully',
        data: {
          user: profile
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update current user profile
   */
  async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const updateData = req.body;

      const updatedProfile = await userService.updateUserProfile(userId, updateData);

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: updatedProfile
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Upload profile picture
   */
  async uploadProfilePicture(req, res, next) {
    try {
      const userId = req.user.id;

      if (!req.file) {
        throw new ApiError(400, 'No file uploaded. Please select a profile picture.');
      }

      // Generate profile picture URL
      const profilePictureUrl = generateProfilePictureUrl(req, req.file.filename);

      // Update user profile picture in database
      const updatedUser = await userService.updateProfilePicture(userId, profilePictureUrl);

      // Cleanup old profile pictures
      await cleanupOldProfilePicture(userId, req.file.filename);

      res.json({
        success: true,
        message: 'Profile picture uploaded successfully',
        data: {
          profilePicture: updatedUser.profilePicture,
          updatedAt: updatedUser.updatedAt
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get total points for current user
   */
  async getTotalPoints(req, res, next) {
    try {
      const userId = req.user.id;
      const points = await userService.getTotalPoints(userId);

      res.json({
        success: true,
        message: 'currency retrieved successfully',
        data: points
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Purchase item with points
   */
  async purchaseItem(req, res, next) {
    try {
      const userId = req.user.id;
      const { itemName, cost } = req.body;

      const result = await userService.purchaseItem(userId, { itemName, cost });

      res.json({
        success: true,
        message: 'Item purchased successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user point transactions
   */
  async getUserTransactions(req, res, next) {
    try {
      const userId = req.user.id;
      const { page, limit } = req.query;

      const result = await userService.getUserTransactions(userId, {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20
      });

      res.json({
        success: true,
        message: 'Transactions retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user by ID (for admin or parent accessing child)
   */
  async getUserById(req, res, next) {
    try {
      const { userId } = req.params;
      const requestingUserId = req.user.id;
      const requestingUserType = req.user.accountType;

      // Check permissions
      if (userId !== requestingUserId && requestingUserType !== 'ADMIN') {
        // Check if requesting user is parent of the target user
        const targetUser = await userService.getUserProfile(userId);
        if (targetUser.parentId !== requestingUserId) {
          throw new ApiError(403, 'Access denied');
        }
      }

      const profile = await userService.getUserProfile(userId);

      res.json({
        success: true,
        message: 'User profile retrieved successfully',
        data: {
          user: profile
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's children (for parent accounts)
   */
  async getChildren(req, res, next) {
    try {
      const parentId = req.user.id;

      if (req.user.accountType !== 'PARENTS') {
        throw new ApiError(403, 'Only parent accounts can access children');
      }

      const children = await userService.getUserChildren(parentId);

      res.json({
        success: true,
        message: 'Children retrieved successfully',
        data: {
          children,
          count: children.length
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create child account
   */
  async createChild(req, res, next) {
    try {
      const parentId = req.user.id;
      const childData = req.body;

      if (req.user.accountType !== 'PARENTS') {
        throw new ApiError(403, 'Only parent accounts can create children');
      }

      const result = await userService.createChildAccount(parentId, childData);

      res.status(201).json({
        success: true,
        message: 'Child account created successfully',
        data: {
          child: result.child,
          defaultPassword: result.defaultPassword,
          note: 'Please share the default password with your child and ask them to change it on first login'
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update child account
   */
  async updateChild(req, res, next) {
    try {
      const parentId = req.user.id;
      const { childId } = req.params;
      const updateData = req.body;

      if (req.user.accountType !== 'PARENTS') {
        throw new ApiError(403, 'Only parent accounts can update children');
      }

      const updatedChild = await userService.updateChildAccount(parentId, childId, updateData);

      res.json({
        success: true,
        message: 'Child account updated successfully',
        data: {
          child: updatedChild
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Deactivate child account
   */
  async deactivateChild(req, res, next) {
    try {
      const parentId = req.user.id;
      const { childId } = req.params;

      if (req.user.accountType !== 'PARENTS') {
        throw new ApiError(403, 'Only parent accounts can deactivate children');
      }

      const result = await userService.deactivateChildAccount(parentId, childId);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user settings
   */
  async getSettings(req, res, next) {
    try {
      const userId = req.user.id;
      const settings = await userService.getUserSettings(userId);

      res.json({
        success: true,
        message: 'Settings retrieved successfully',
        data: {
          userId,
          settings
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user settings
   */
  async updateSettings(req, res, next) {
    try {
      const userId = req.user.id;
      const settingsData = req.body;

      const updatedSettings = await userService.updateUserSettings(userId, settingsData);

      res.json({
        success: true,
        message: 'Settings updated successfully',
        data: {
          settings: updatedSettings
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search users (for community features)
   */
  async searchUsers(req, res, next) {
    try {
      const { q: query, page, limit, accountType } = req.query;

      if (!query || query.trim().length < 2) {
        throw new ApiError(400, 'Search query must be at least 2 characters');
      }

      const result = await userService.searchUsers(query.trim(), {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
        accountType
      });

      res.json({
        success: true,
        message: 'Users found successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all users (admin)
   */
  async getAllUsers(req, res, next) {
    try {
      if (req.user.accountType !== 'ADMIN') {
        throw new ApiError(403, 'Admin access required');
      }

      const { page, limit, accountType, sortBy, sortOrder, search } = req.query;
      
      const result = await userService.getAllUsers({
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
        accountType,
        sortBy,
        sortOrder,
        search
      });

      res.json({
        success: true,
        message: 'Users retrieved successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user statistics (for admin)
   */
  async getUserStats(req, res, next) {
    try {
      if (req.user.accountType !== 'ADMIN') {
        throw new ApiError(403, 'Admin access required');
      }

      const stats = await userService.getUserStats();

      res.json({
        success: true,
        message: 'User statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Change account type (admin only)
   */
  async changeAccountType(req, res, next) {
    try {
      if (req.user.accountType !== 'ADMIN') {
        throw new ApiError(403, 'Admin access required');
      }

      const { userId } = req.params;
      const { accountType } = req.body;

      if (!['INDIVIDUAL', 'PARENTS', 'CHILD', 'ADMIN'].includes(accountType)) {
        throw new ApiError(400, 'Invalid account type');
      }

      const user = await userService.changeAccountType(userId, accountType);

      res.json({
        success: true,
        message: 'Account type changed successfully',
        data: { user }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get family overview (for parent accounts)
   */
  async getFamilyOverview(req, res, next) {
    try {
      const userId = req.user.id;

      const family = await userService.getFamilyMembers(userId);

      res.json({
        success: true,
        data: family
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk search users by contact list
   */
  async bulkSearchUsers(req, res, next) {
    try {
      const { contacts } = req.body;

      if (!Array.isArray(contacts)) {
        throw new ApiError(400, 'Contacts must be an array');
      }

      const users = await userService.bulkSearchUsers(contacts);

      res.json({
        success: true,
        message: `${users.length} users found from contact list`,
        data: users
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Assign Amol to child
   */
  async assignAmolToChild(req, res, next) {
    try {
      const { childId } = req.params;
      const { amolId, date, note } = req.body;
      const parentId = req.user.id;

      const task = await userService.assignAmolToChild(parentId, childId, {
        amolId,
        date,
        note
      });

      res.status(201).json({
        success: true,
        message: 'Task assigned successfully',
        data: task
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get child statistics
   */
  async getChildStatistics(req, res, next) {
    try {
      const { childId } = req.params;
      const parentId = req.user.id;

      const stats = await userService.getChildStatistics(parentId, childId);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get child recent activities
   */
  async getChildActivities(req, res, next) {
    try {
      const { childId } = req.params;
      const parentId = req.user.id;
      const { limit, page } = req.query;

      const activities = await userService.getChildActivities(parentId, childId, {
        limit,
        page
      });

      res.json({
        success: true,
        data: activities
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();