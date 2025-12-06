const communityService = require('../services/communityService');
const { ApiError } = require('../utils/apiError');
const { generateImageUrl } = require('../middleware/upload');

/**
 * Community Controller
 * Handles all community-related HTTP requests
 */
class CommunityController {
  /**
   * Get community posts with pagination and filtering
   */
  async getPosts(req, res, next) {
    try {
      const { page = 1, limit = 20, type, userId: filterUserId } = req.query;
      const currentUserId = req.user?.id;
      
      const posts = await communityService.getPosts({
        page: parseInt(page),
        limit: parseInt(limit),
        type,
        filterUserId,
        currentUserId
      });
      
      res.json({
        success: true,
        message: 'Community posts retrieved successfully',
        data: posts
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new community post
   */
  async createPost(req, res, next) {
    try {
      const userId = req.user.id;
      let { title, content, postType = 'TEXT', mediaUrls, tags, isPublic = true } = req.body;
      
      if (!content) {
        throw new ApiError(400, 'Post content is required');
      }

      // Parse isPublic if it comes as a string (e.g. from FormData)
      if (typeof isPublic === 'string') {
        isPublic = isPublic === 'true';
      }

      // Handle image upload if provided
      if (req.file) {
        const imageUrl = generateImageUrl(req.file.filename, 'community-images');
        // If mediaUrls is not provided, initialize it as an array
        // If it is a string (from form-data), parse it or wrap in array
        let mediaArray = [];
        if (mediaUrls) {
          try {
            mediaArray = typeof mediaUrls === 'string' ? JSON.parse(mediaUrls) : mediaUrls;
            if (!Array.isArray(mediaArray)) mediaArray = [mediaArray];
          } catch (e) {
            mediaArray = [mediaUrls];
          }
        }
        
        mediaArray.push(imageUrl);
        mediaUrls = mediaArray;
        
        // Auto-set post type to IMAGE if not specified
        if (postType === 'TEXT') postType = 'IMAGE';
      }
      
      const post = await communityService.createPost(userId, {
        title,
        content,
        postType,
        mediaUrls,
        tags,
        isPublic
      });
      
      res.status(201).json({
        success: true,
        message: 'Post created successfully',
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get specific post by ID
   */
  async getPost(req, res, next) {
    try {
      const { postId } = req.params;
      const userId = req.user?.id;
      
      const post = await communityService.getPostById(postId, userId);
      
      res.json({
        success: true,
        message: 'Post retrieved successfully',
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update a post
   */
  async updatePost(req, res, next) {
    try {
      const userId = req.user.id;
      const { postId } = req.params;
      const updateData = req.body;
      
      const post = await communityService.updatePost(userId, postId, updateData);
      
      res.json({
        success: true,
        message: 'Post updated successfully',
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a post
   */
  async deletePost(req, res, next) {
    try {
      const userId = req.user.id;
      const { postId } = req.params;
      
      await communityService.deletePost(userId, postId);
      
      res.json({
        success: true,
        message: 'Post deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get post likes
   */
  async getPostLikes(req, res, next) {
    try {
      const { postId } = req.params;
      const { page = 1, limit = 20 } = req.query;
      
      const likes = await communityService.getPostLikes(postId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        message: 'Post likes retrieved successfully',
        data: likes
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle post like
   */
  async togglePostLike(req, res, next) {
    try {
      const userId = req.user.id;
      const { postId } = req.params;
      
      const result = await communityService.togglePostLike(userId, postId);
      
      res.json({
        success: true,
        message: result.liked ? 'Post liked successfully' : 'Post unliked successfully',
        data: {
          liked: result.liked,
          likesCount: result.likesCount
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get post comments
   */
  async getPostComments(req, res, next) {
    try {
      const { postId } = req.params;
      const { page = 1, limit = 20 } = req.query;
      const userId = req.user?.id;
      
      const comments = await communityService.getPostComments(postId, {
        page: parseInt(page),
        limit: parseInt(limit),
        userId
      });
      
      res.json({
        success: true,
        message: 'Comments retrieved successfully',
        data: comments
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add comment to post
   */
  async addComment(req, res, next) {
    try {
      const userId = req.user.id;
      const { postId } = req.params;
      const { content, parentCommentId } = req.body;
      
      if (!content) {
        throw new ApiError(400, 'Comment content is required');
      }
      
      const comment = await communityService.addComment(userId, postId, {
        content,
        parentCommentId
      });
      
      res.status(201).json({
        success: true,
        message: 'Comment added successfully',
        data: comment
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reply to a comment
   */
  async replyToComment(req, res, next) {
    try {
      const userId = req.user.id;
      const { id: parentCommentId } = req.params;
      const { content } = req.body;
      
      if (!content) {
        throw new ApiError(400, 'Reply content is required');
      }
      
      const reply = await communityService.replyToComment(userId, parentCommentId, content);
      
      res.status(201).json({
        success: true,
        message: 'Reply added successfully',
        data: reply
      });
    } catch (error) {
      next(error);
    }
  }

  // 


  /**
   * Get user activity
   */
  async getUserActivity(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      
      const activity = await communityService.getUserActivity(userId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        message: 'User activity retrieved successfully',
        data: activity
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get community feed
   */
  async getCommunityFeed(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      
      const feed = await communityService.getCommunityFeed(userId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });
      
      res.json({
        success: true,
        message: 'Community feed retrieved successfully',
        data: feed
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add comment to post (legacy method)
   */
  async addCommentLegacy(req, res, next) {
    try {
      const userId = req.user.id;
      const { postId } = req.params;
      const { content, parentCommentId } = req.body;
      
      if (!content) {
        throw new ApiError(400, 'Comment content is required');
      }
      
      const comment = await communityService.addComment(userId, postId, {
        content,
        parentCommentId
      });
      
      res.status(201).json({
        success: true,
        message: 'Comment added successfully',
        data: comment
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update comment
   */
  async updateComment(req, res, next) {
    try {
      const userId = req.user.id;
      const { commentId } = req.params;
      const { content } = req.body;
      
      if (!content) {
        throw new ApiError(400, 'Comment content is required');
      }
      
      const comment = await communityService.updateComment(userId, commentId, { content });
      
      res.json({
        success: true,
        message: 'Comment updated successfully',
        data: comment
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete comment
   */
  async deleteComment(req, res, next) {
    try {
      const userId = req.user.id;
      const { commentId } = req.params;
      
      await communityService.deleteComment(userId, commentId);
      
      res.json({
        success: true,
        message: 'Comment deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Like/unlike a comment
   */
  async toggleCommentLike(req, res, next) {
    try {
      const userId = req.user.id;
      const { commentId } = req.params;
      
      const result = await communityService.toggleCommentLike(userId, commentId);
      
      res.json({
        success: true,
        message: result.liked ? 'Comment liked successfully' : 'Comment unliked successfully',
        data: {
          liked: result.liked,
          likesCount: result.likesCount
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's posts
   */
  async getUserPosts(req, res, next) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      const currentUserId = req.user?.id;
      const posts = await communityService.getUserPosts(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        currentUserId
      });
      
      res.json({
        success: true,
        message: 'User posts retrieved successfully',
        data: posts
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search posts
   */
  async searchPosts(req, res, next) {
    try {
      const { q, type, page = 1, limit = 20 } = req.query;
      const userId = req.user?.id;
      
      if (!q) {
        throw new ApiError(400, 'Search query is required');
      }
      
      const results = await communityService.searchPosts({
        query: q,
        type,
        page: parseInt(page),
        limit: parseInt(limit),
        userId
      });
      
      res.json({
        success: true,
        message: 'Post search completed successfully',
        data: results
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get trending posts
   */
  async getTrendingPosts(req, res, next) {
    try {
      const { limit = 10, period = 'week' } = req.query;
      const userId = req.user?.id;
      
      const posts = await communityService.getTrendingPosts({
        limit: parseInt(limit),
        period,
        userId
      });
      
      res.json({
        success: true,
        message: 'Trending posts retrieved successfully',
        data: {
          posts
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CommunityController();