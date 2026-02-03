const duaService = require('../services/duaService');
const { ApiError } = require('../utils/apiError');

/**
 * Dua Controller
 * Handles all dua-related HTTP requests
 */
class DuaController {
  /**
   * Get all duas with pagination and filtering
   */
  async getDuas(req, res, next) {
    try {
      const { page = 1, limit = 20, category, search } = req.query;
      const userId = req.user?.id;
      
      const duas = await duaService.getDuas({
        page: parseInt(page),
        limit: parseInt(limit),
        category,
        search,
        userId
      });
      
      res.json({
        success: true,
        message: 'Duas retrieved successfully',
        data: duas
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get a specific dua by ID
   */
  async getDua(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      
      const dua = await duaService.getDuaById(id, userId);
      
      res.json({
        success: true,
        message: 'Dua retrieved successfully',
        data: dua
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get dua categories
   */
  async getDuaCategories(req, res, next) {
    try {
      const categories = await duaService.getCategories();
      
      res.json({
        success: true,
        message: 'Dua categories retrieved successfully',
        data: {
          categories
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add dua to favorites
   */
  async addToFavorites(req, res, next) {
    try {
      const userId = req.user.id;
      const { duaId } = req.params;
      
      const userDua = await duaService.addToFavorites(userId, duaId);
      
      res.status(201).json({
        success: true,
        message: 'Dua added to favorites successfully',
        data: userDua
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Remove dua from favorites
   */
  async removeFromFavorites(req, res, next) {
    try {
      const userId = req.user.id;
      const { duaId } = req.params;
      
      await duaService.removeFromFavorites(userId, duaId);
      
      res.json({
        success: true,
        message: 'Dua removed from favorites successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's favorite duas
   */
  async getFavoriteDuas(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      
      const favorites = await duaService.getFavorites(userId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        message: 'Favorite duas retrieved successfully',
        data: favorites
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle dua favorite status
   */
  async toggleDuaFavorite(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      const result = await duaService.toggleFavorite(userId, id);
      
      res.json({
        success: true,
        message: result.isFavorite ? 'Dua added to favorites' : 'Dua removed from favorites',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Mark dua as read
   */
  async markDuaAsRead(req, res, next) {
    try {
      const userId = req.user.id;
      const { duaId } = req.params;
      
      await duaService.markAsRead(userId, duaId);
      
      res.json({
        success: true,
        message: 'Dua marked as read'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's dua reading statistics
   */
  async getReadingStats(req, res, next) {
    try {
      const userId = req.user.id;
      const { period = 'month' } = req.query;
      
      const stats = await duaService.getReadingStats(userId, period);
      
      res.json({
        success: true,
        message: 'Dua reading statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search duas
   */
  async searchDuas(req, res, next) {
    try {
      const { q, category, page = 1, limit = 20 } = req.query;
      const userId = req.user?.id;
      
      if (!q) {
        throw new ApiError(400, 'Search query is required');
      }
      
      const results = await duaService.searchDuas({
        query: q,
        category,
        page: parseInt(page),
        limit: parseInt(limit),
        userId
      });
      
      res.json({
        success: true,
        message: 'Dua search completed successfully',
        data: results
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get random dua
   */
  async getRandomDua(req, res, next) {
    try {
      const { category } = req.query;
      const userId = req.user?.id;
      
      const dua = await duaService.getRandomDua(category, userId);
      
      res.json({
        success: true,
        message: 'Random dua retrieved successfully',
        data: dua
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get daily dua
   */
  async getDailyDua(req, res, next) {
    try {
      const userId = req.user?.id;
      
      const dua = await duaService.getDailyDua(userId);
      
      res.json({
        success: true,
        message: 'Daily dua retrieved successfully',
        data: dua
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DuaController();