const tasbihService = require('../services/tasbihService');
const { ApiError } = require('../utils/apiError');

/**
 * Tasbih Controller
 * Handles all tasbih (dhikr counting) related HTTP requests
 */
class TasbihController {
  /**
   * Get user's tasbih sessions
   */
  async getTasbihSessions(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, status } = req.query;
      
      const sessions = await tasbihService.getUserSessions(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        status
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
   * Create a new tasbih session
   */
  async createTasbihSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { tasbihName, targetCount = 33 } = req.body;
      
      if (!tasbihName) {
        throw new ApiError(400, 'Tasbih name is required');
      }
      
      const session = await tasbihService.createSession(userId, {
        tasbihName,
        targetCount: parseInt(targetCount)
      });
      
      res.status(201).json({
        success: true,
        message: 'Tasbih session created successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get specific tasbih session
   */
  async getTasbihSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      const session = await tasbihService.getSessionById(userId, id);
      
      if (!session) {
        throw new ApiError(404, 'Tasbih session not found');
      }
      
      res.json({
        success: true,
        message: 'Tasbih session retrieved successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update tasbih session
   */
  async updateTasbihSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const updateData = req.body;
      
      const session = await tasbihService.updateSession(userId, id, updateData);
      
      res.json({
        success: true,
        message: 'Tasbih session updated successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete tasbih session
   */
  async deleteTasbihSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      await tasbihService.deleteSession(userId, id);
      
      res.json({
        success: true,
        message: 'Tasbih session deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Increment tasbih count
   */
  async incrementTasbihCount(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const { increment = 1 } = req.body;
      
      const session = await tasbihService.incrementCount(userId, id, increment);
      
      res.json({
        success: true,
        message: 'Tasbih count incremented successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reset tasbih count
   */
  async resetTasbihCount(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      const session = await tasbihService.resetCount(userId, id);
      
      res.json({
        success: true,
        message: 'Tasbih count reset successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get active tasbih session
   */
  async getActiveSession(req, res, next) {
    try {
      const userId = req.user.id;
      
      const session = await tasbihService.getActiveSession(userId);
      
      res.json({
        success: true,
        message: session ? 'Active session found' : 'No active session',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update tasbih count
   */
  async updateCount(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      const { count, increment = 1 } = req.body;
      
      const session = await tasbihService.updateCount(userId, sessionId, {
        count: count !== undefined ? parseInt(count) : undefined,
        increment: parseInt(increment)
      });
      
      res.json({
        success: true,
        message: 'Tasbih count updated successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete tasbih session
   */
  async completeSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      
      const session = await tasbihService.completeSession(userId, sessionId);
      
      res.json({
        success: true,
        message: 'Tasbih session completed successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reset tasbih session
   */
  async resetSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      
      const session = await tasbihService.resetSession(userId, sessionId);
      
      res.json({
        success: true,
        message: 'Tasbih session reset successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get tasbih session history
   */
  async getSessionHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20, startDate, endDate, completed } = req.query;
      
      const history = await tasbihService.getSessionHistory(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        startDate,
        endDate,
        completed: completed !== undefined ? completed === 'true' : undefined
      });
      
      res.json({
        success: true,
        message: 'Tasbih session history retrieved successfully',
        data: history
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get tasbih statistics
   */
  async getStats(req, res, next) {
    try {
      const userId = req.user.id;
      const { period = 'month' } = req.query;
      
      const stats = await tasbihService.getStats(userId, period);
      
      res.json({
        success: true,
        message: 'Tasbih statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get popular tasbih names
   */
  async getPopularTasbihs(req, res, next) {
    try {
      const { limit = 10 } = req.query;
      
      const popular = await tasbihService.getPopularTasbihs(parseInt(limit));
      
      res.json({
        success: true,
        message: 'Popular tasbihs retrieved successfully',
        data: {
          tasbihs: popular
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get tasbih session by ID
   */
  async getSessionById(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      
      const session = await tasbihService.getSessionById(userId, sessionId);
      
      res.json({
        success: true,
        message: 'Tasbih session retrieved successfully',
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete tasbih session
   */
  async deleteSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      
      await tasbihService.deleteSession(userId, sessionId);
      
      res.json({
        success: true,
        message: 'Tasbih session deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get tasbih templates/presets
   */
  async getTemplates(req, res, next) {
    try {
      const templates = await tasbihService.getTemplates();
      
      res.json({
        success: true,
        message: 'Tasbih templates retrieved successfully',
        data: {
          templates
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's tasbih achievements
   */
  async getAchievements(req, res, next) {
    try {
      const userId = req.user.id;
      
      const achievements = await tasbihService.getAchievements(userId);
      
      res.json({
        success: true,
        message: 'Tasbih achievements retrieved successfully',
        data: {
          achievements
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TasbihController();