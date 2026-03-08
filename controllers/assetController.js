const assetService = require('../services/assetService');
const { ApiError } = require('../utils/apiError');

/**
 * Asset Controller
 * Handles user asset management
 */
class AssetController {
  /**
   * Create a new asset
   */
  async createAsset(req, res, next) {
    try {
      const userId = req.user.id;
      const assetData = req.body;

      // Basic validation
      if (Array.isArray(assetData)) {
        if (assetData.length === 0) {
          throw new ApiError(400, 'Asset list cannot be empty');
        }
      } else {
        if (!assetData.treeId && !assetData.assetId) {
          throw new ApiError(400, 'Asset ID (treeId) is required');
        }
      }

      const asset = await assetService.createAsset(userId, assetData);

      res.status(201).json({
        success: true,
        message: 'Asset(s) created successfully',
        data: asset
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all user assets
   */
  async getAssets(req, res, next) {
    try {
      const userId = req.user.id;
      const assets = await assetService.getUserAssets(userId);

      res.json({
        success: true,
        message: 'Assets retrieved successfully',
        data: assets
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update an asset
   */
  async updateAsset(req, res, next) {
    try {
      const userId = req.user.id;
      const { assetId } = req.params;
      const updateData = req.body;

      const updatedAsset = await assetService.updateAsset(userId, assetId, updateData);

      res.json({
        success: true,
        message: 'Asset updated successfully',
        data: updatedAsset
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete an asset
   */
  async deleteAsset(req, res, next) {
    try {
      const userId = req.user.id;
      const { assetId } = req.params;

      await assetService.deleteAsset(userId, assetId);

      res.json({
        success: true,
        message: 'Asset deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AssetController();
