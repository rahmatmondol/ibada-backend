const tasbihService = require('../services/tasbihService');
const { ApiError } = require('../utils/apiError');

/**
 * Tasbih Controller
 * Handles all tasbih (dhikr counting) related HTTP requests
 */
class TasbihController {
  /**
   * Increment tasbih count for a specific list
   */
  async incrementTasbih(req, res, next) {
    try {
      const userId = req.user.id;
      const { tasbihListId, count = 1 } = req.body;
      
      if (!tasbihListId) {
        throw new ApiError(400, 'Tasbih list ID is required');
      }
      
      const result = await tasbihService.incrementTasbih(userId, tasbihListId, parseInt(count));
      
      res.json({
        success: true,
        message: 'Tasbih count incremented successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's tasbih lists
   */
  async getTasbihLists(req, res, next) {
    try {
      const userId = req.user.id;
      const { includeSystem = true } = req.query;
      
      const lists = await tasbihService.getTasbihLists(userId, {
        includeSystem: includeSystem === 'true'
      });
      
      res.json({
        success: true,
        message: 'Tasbih lists retrieved successfully',
        data: lists
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new custom tasbih list
   */
  async createTasbihList(req, res, next) {
    try {
      const userId = req.user.id;
      const listData = req.body;
      
      const list = await tasbihService.createTasbihList(userId, listData);
      
      res.status(201).json({
        success: true,
        message: 'Tasbih list created successfully',
        data: list
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get specific tasbih list by ID
   */
  async getTasbihListById(req, res, next) {
    try {
      const userId = req.user.id;
      const { listId } = req.params;
      
      const list = await tasbihService.getTasbihListById(userId, listId);
      
      if (!list) {
        throw new ApiError(404, 'Tasbih list not found');
      }
      
      res.json({
        success: true,
        message: 'Tasbih list retrieved successfully',
        data: list
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update custom tasbih list
   */
  async updateTasbihList(req, res, next) {
    try {
      const userId = req.user.id;
      const { listId } = req.params;
      const updateData = req.body;
      
      const list = await tasbihService.updateTasbihList(userId, listId, updateData);
      
      res.json({
        success: true,
        message: 'Tasbih list updated successfully',
        data: list
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete custom tasbih list
   */
  async deleteTasbihList(req, res, next) {
    try {
      const userId = req.user.id;
      const { listId } = req.params;
      
      await tasbihService.deleteTasbihList(userId, listId);
      
      res.json({
        success: true,
        message: 'Tasbih list deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's tasbih sessions
   */
  async getUserSessions(req, res, next) {
    try {
      const userId = req.user.id;
      const { limit = 20, offset = 0, tasbihListId } = req.query;
      
      const sessions = await tasbihService.getUserSessions(userId, {
        limit: parseInt(limit),
        offset: parseInt(offset),
        tasbihListId
      });
      
      res.json({
        success: true,
        message: 'Tasbih sessions retrieved successfully',
        data: sessions
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete current session
   */
  async completeSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      
      const session = await tasbihService.completeSession(userId, sessionId);
      
      res.json({
        success: true,
        message: 'Session completed successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get active session for a tasbih list
   */
  async getActiveSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { tasbihListId } = req.params;
      
      const session = await tasbihService.getActiveSession(userId, tasbihListId);
      
      res.json({
        success: true,
        message: session ? 'Active session found' : 'No active session',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TasbihController();