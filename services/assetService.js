const { getPrismaClient } = require('../config/database');
const { ApiError } = require('../utils/apiError');

const prisma = getPrismaClient();

/**
 * Asset Service
 * Handles business logic for user assets
 */
class AssetService {
  /**
   * Create a new asset for a user
   * @param {string} userId - The user ID
   * @param {Object} assetData - The asset data
   * @returns {Promise<Object>} The created asset
   */
  async createAsset(userId, assetData) {
    try {
      // If assetData is an array, create multiple assets
      if (Array.isArray(assetData)) {
        return await prisma.$transaction(
          assetData.map(data => 
            prisma.userAsset.create({
              data: {
                userId,
                assetId: data.assetId || data.treeId, // Support both naming conventions
                x: data.x || 0,
                y: data.y || 0,
                z: data.z || 0,
                rotation: data.rotation || 0,
                scale: data.scale || 1,
                metadata: data.metadata ? JSON.stringify(data.metadata) : null
              }
            })
          )
        );
      }

      // Single asset creation
      const asset = await prisma.userAsset.create({
        data: {
          userId,
          assetId: assetData.assetId || assetData.treeId,
          x: assetData.x || 0,
          y: assetData.y || 0,
          z: assetData.z || 0,
          rotation: assetData.rotation || 0,
          scale: assetData.scale || 1,
          metadata: assetData.metadata ? JSON.stringify(assetData.metadata) : null
        }
      });

      return asset;
    } catch (error) {
      console.error('[ASSET] Error creating asset:', error);
      throw new ApiError(500, 'Failed to create asset');
    }
  }

  /**
   * Get all assets for a user
   * @param {string} userId - The user ID
   * @returns {Promise<Array>} List of assets
   */
  async getUserAssets(userId) {
    try {
      const assets = await prisma.userAsset.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });

      // Parse metadata if needed
      return assets.map(asset => ({
        ...asset,
        metadata: asset.metadata ? JSON.parse(asset.metadata) : null,
        // Add aliases for convenience
        treeId: asset.assetId
      }));
    } catch (error) {
      console.error('[ASSET] Error getting assets:', error);
      throw new ApiError(500, 'Failed to retrieve assets');
    }
  }

  /**
   * Update an asset
   * @param {string} userId - The user ID (for ownership check)
   * @param {string} assetId - The database ID of the asset (UUID)
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated asset
   */
  async updateAsset(userId, assetId, updateData) {
    try {
      // Check ownership
      const existingAsset = await prisma.userAsset.findUnique({
        where: { id: assetId }
      });

      if (!existingAsset) {
        throw new ApiError(404, 'Asset not found');
      }

      if (existingAsset.userId !== userId) {
        throw new ApiError(403, 'Not authorized to update this asset');
      }

      const updatedAsset = await prisma.userAsset.update({
        where: { id: assetId },
        data: {
          assetId: updateData.assetId || updateData.treeId, // Optional update of type
          x: updateData.x,
          y: updateData.y,
          z: updateData.z,
          rotation: updateData.rotation,
          scale: updateData.scale,
          metadata: updateData.metadata ? JSON.stringify(updateData.metadata) : undefined
        }
      });

      return {
        ...updatedAsset,
        metadata: updatedAsset.metadata ? JSON.parse(updatedAsset.metadata) : null,
        treeId: updatedAsset.assetId
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[ASSET] Error updating asset:', error);
      throw new ApiError(500, 'Failed to update asset');
    }
  }

  /**
   * Delete an asset
   * @param {string} userId - The user ID
   * @param {string} assetId - The asset ID
   */
  async deleteAsset(userId, assetId) {
    try {
      // Check ownership
      const existingAsset = await prisma.userAsset.findUnique({
        where: { id: assetId }
      });

      if (!existingAsset) {
        throw new ApiError(404, 'Asset not found');
      }

      if (existingAsset.userId !== userId) {
        throw new ApiError(403, 'Not authorized to delete this asset');
      }

      await prisma.userAsset.delete({
        where: { id: assetId }
      });

      return { success: true };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[ASSET] Error deleting asset:', error);
      throw new ApiError(500, 'Failed to delete asset');
    }
  }

  /**
   * Replace all assets for a user (Bulk Sync)
   * @param {string} userId 
   * @param {Array} assetsData 
   */
  async syncAssets(userId, assetsData) {
    try {
      // Use transaction to delete all and recreate
      return await prisma.$transaction(async (tx) => {
        // Delete all existing assets for user
        await tx.userAsset.deleteMany({
          where: { userId }
        });

        // Create new ones
        if (assetsData && assetsData.length > 0) {
          const createdAssets = await Promise.all(
            assetsData.map(data => 
              tx.userAsset.create({
                data: {
                  userId,
                  assetId: data.assetId || data.treeId,
                  x: data.x || 0,
                  y: data.y || 0,
                  z: data.z || 0,
                  rotation: data.rotation || 0,
                  scale: data.scale || 1,
                  metadata: data.metadata ? JSON.stringify(data.metadata) : null
                }
              })
            )
          );
          return createdAssets;
        }
        return [];
      });
    } catch (error) {
      console.error('[ASSET] Error syncing assets:', error);
      throw new ApiError(500, 'Failed to sync assets');
    }
  }
}

module.exports = new AssetService();
