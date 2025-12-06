const quranGroupService = require('../services/quranGroupService');
const { ApiError } = require('../utils/apiError');

/**
 * Controller for Quran Group operations
 */
class QuranGroupController {

  /**
   * Create a new Quran Group
   */
  async createGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const group = await quranGroupService.createGroup(userId, req.body);
      
      res.status(201).json({
        success: true,
        message: 'Quran group created successfully',
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Join a Quran Group
   */
  async joinGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const member = await quranGroupService.joinGroup(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: 'Joined group successfully',
        data: member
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
      const group = await quranGroupService.getGroupDetails(groupId);
      
      res.status(200).json({
        success: true,
        data: group
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete Assigned Juz
   */
  async completeJuz(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      const result = await quranGroupService.completeJuz(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: 'Juz marked as completed',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Leave Group
   */
  async leaveGroup(req, res, next) {
    try {
      const userId = req.user.id;
      const { groupId } = req.params;
      
      await quranGroupService.leaveGroup(userId, groupId);
      
      res.status(200).json({
        success: true,
        message: 'Left group successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new QuranGroupController();
