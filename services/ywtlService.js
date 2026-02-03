
const { getPrismaClient } = require('../config/database');
const { ApiError } = require('../utils/apiError');
const { deleteVideoFile } = require('../middleware/upload');

const prisma = getPrismaClient();

/**
 * Service for YWTL (Short Videos) feature
 */
class YwtlService {

  /**
   * Create a new video
   */
  async createVideo(userId, data) {
    try {
      const { title, description, videoUrl, thumbnailUrl, duration } = data;

      // Verify user is admin (Assuming only admins can post videos as per request)
      const user = await prisma.user.findUnique({ where: { id: userId } });
      // In a real app, check for ADMIN role. Assuming simple check for now or relies on controller/middleware.
      // The prompt said "admin can post video". I will trust the controller to enforce admin access.

      const video = await prisma.ywtlVideo.create({
        data: {
          title,
          description,
          videoUrl,
          thumbnailUrl,
          duration: duration ? parseInt(duration) : null,
          createdBy: userId
        },
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              profilePicture: true
            }
          }
        }
      });

      return video;
    } catch (error) {
      console.error('[YWTL] Error creating video:', error);
      throw new ApiError(500, 'Failed to create video');
    }
  }

  /**
   * Get all videos (paginated)
   */
  async getVideos({ page = 1, limit = 10 }) {
    try {
      const skip = (page - 1) * limit;

      const [videos, total] = await Promise.all([
        prisma.ywtlVideo.findMany({
          where: { isActive: true },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true
              }
            }
          }
        }),
        prisma.ywtlVideo.count({ where: { isActive: true } })
      ]);

      return {
        videos,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[YWTL] Error getting videos:', error);
      throw new ApiError(500, 'Failed to retrieve videos');
    }
  }

  /**
   * Get video details
   */
  async getVideoDetails(videoId, userId = null) {
    try {
      const video = await prisma.ywtlVideo.findUnique({
        where: { id: videoId },
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              profilePicture: true
            }
          }
        }
      });

      if (!video) throw new ApiError(404, 'Video not found');

      // Increment view count
      await prisma.ywtlVideo.update({
        where: { id: videoId },
        data: { viewsCount: { increment: 1 } }
      });

      // Check if user liked this video
      let isLiked = false;
      if (userId) {
        const like = await prisma.ywtlLike.findUnique({
          where: { videoId_userId: { videoId, userId } }
        });
        isLiked = !!like;
      }

      return { ...video, isLiked };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[YWTL] Error getting video details:', error);
      throw new ApiError(500, 'Failed to get video details');
    }
  }

  /**
   * Delete video (Admin only)
   */
  async deleteVideo(videoId) {
    try {
      const video = await prisma.ywtlVideo.findUnique({ where: { id: videoId } });
      if (!video) throw new ApiError(404, 'Video not found');

      // Delete file from storage
      if (video.videoUrl) {
        deleteVideoFile(video.videoUrl);
      }

      await prisma.ywtlVideo.delete({ where: { id: videoId } });
      return { message: 'Video deleted successfully' };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[YWTL] Error deleting video:', error);
      throw new ApiError(500, 'Failed to delete video');
    }
  }

  /**
   * Toggle Like
   */
  async toggleLike(userId, videoId) {
    try {
      const video = await prisma.ywtlVideo.findUnique({ where: { id: videoId } });
      if (!video) throw new ApiError(404, 'Video not found');

      const existingLike = await prisma.ywtlLike.findUnique({
        where: { videoId_userId: { videoId, userId } }
      });

      if (existingLike) {
        // Unlike
        await prisma.ywtlLike.delete({
          where: { videoId_userId: { videoId, userId } }
        });
        await prisma.ywtlVideo.update({
          where: { id: videoId },
          data: { likesCount: { decrement: 1 } }
        });
        return { message: 'Unliked', isLiked: false };
      } else {
        // Like
        await prisma.ywtlLike.create({
          data: { videoId, userId }
        });
        await prisma.ywtlVideo.update({
          where: { id: videoId },
          data: { likesCount: { increment: 1 } }
        });
        return { message: 'Liked', isLiked: true };
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[YWTL] Error toggling like:', error);
      throw new ApiError(500, 'Failed to toggle like');
    }
  }

  /**
   * Add Comment
   */
  async addComment(userId, videoId, content) {
    try {
      const video = await prisma.ywtlVideo.findUnique({ where: { id: videoId } });
      if (!video) throw new ApiError(404, 'Video not found');

      const comment = await prisma.ywtlComment.create({
        data: {
          videoId,
          userId,
          content
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              profilePicture: true
            }
          }
        }
      });

      await prisma.ywtlVideo.update({
        where: { id: videoId },
        data: { commentsCount: { increment: 1 } }
      });

      return comment;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[YWTL] Error adding comment:', error);
      throw new ApiError(500, 'Failed to add comment');
    }
  }

  /**
   * Get Comments
   */
  async getComments(videoId, { page = 1, limit = 20 }) {
    try {
      const skip = (page - 1) * limit;

      const [comments, total] = await Promise.all([
        prisma.ywtlComment.findMany({
          where: { videoId },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true
              }
            }
          }
        }),
        prisma.ywtlComment.count({ where: { videoId } })
      ]);

      return {
        comments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('[YWTL] Error getting comments:', error);
      throw new ApiError(500, 'Failed to retrieve comments');
    }
  }

  /**
   * Delete Comment
   */
  async deleteComment(userId, commentId) {
    try {
      const comment = await prisma.ywtlComment.findUnique({ where: { id: commentId } });
      if (!comment) throw new ApiError(404, 'Comment not found');

      // Allow owner or admin? Assuming owner for now. 
      // If we want admin moderation, we need to check role.
      // Let's allow owner only for this base implementation, or check if user is admin if we had that info handy.
      // For now: Owner only.
      if (comment.userId !== userId) {
        throw new ApiError(403, 'Not authorized to delete this comment');
      }

      await prisma.ywtlComment.delete({ where: { id: commentId } });

      await prisma.ywtlVideo.update({
        where: { id: comment.videoId },
        data: { commentsCount: { decrement: 1 } }
      });

      return { message: 'Comment deleted successfully' };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error('[YWTL] Error deleting comment:', error);
      throw new ApiError(500, 'Failed to delete comment');
    }
  }
}

module.exports = new YwtlService();
