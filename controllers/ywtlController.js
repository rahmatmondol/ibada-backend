
const ywtlService = require('../services/ywtlService');
const { generateVideoUrl } = require('../middleware/upload');
const { ApiError } = require('../utils/apiError');

class YwtlController {
  
  /**
   * Create Video
   */
  async createVideo(req, res, next) {
    try {
      const userId = req.user.id;
      const data = { ...req.body };

      // Handle file upload
      if (req.file) {
        data.videoUrl = generateVideoUrl(req.file.filename);
      } else if (!data.videoUrl) {
        throw new ApiError(400, 'Video file or videoUrl is required');
      }

      const video = await ywtlService.createVideo(userId, data);
      res.status(201).json({
        success: true,
        message: 'Video created successfully',
        data: video
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get All Videos
   */
  async getVideos(req, res, next) {
    try {
      const { page, limit } = req.query;
      const result = await ywtlService.getVideos({ 
        page: parseInt(page), 
        limit: parseInt(limit) 
      });
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Video Details
   */
  async getVideoDetails(req, res, next) {
    try {
      const userId = req.user ? req.user.id : null;
      const { videoId } = req.params;
      const video = await ywtlService.getVideoDetails(videoId, userId);
      res.status(200).json({
        success: true,
        data: video
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete Video
   */
  async deleteVideo(req, res, next) {
    try {
      const { videoId } = req.params;
      const result = await ywtlService.deleteVideo(videoId);
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle Like
   */
  async toggleLike(req, res, next) {
    try {
      const userId = req.user.id;
      const { videoId } = req.params;
      const result = await ywtlService.toggleLike(userId, videoId);
      res.status(200).json({
        success: true,
        message: result.message,
        data: { isLiked: result.isLiked }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add Comment
   */
  async addComment(req, res, next) {
    try {
      const userId = req.user.id;
      const { videoId } = req.params;
      const { content } = req.body;
      const comment = await ywtlService.addComment(userId, videoId, content);
      res.status(201).json({
        success: true,
        message: 'Comment added',
        data: comment
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Comments
   */
  async getComments(req, res, next) {
    try {
      const { videoId } = req.params;
      const { page, limit } = req.query;
      const result = await ywtlService.getComments(videoId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete Comment
   */
  async deleteComment(req, res, next) {
    try {
      const userId = req.user.id;
      const { commentId } = req.params;
      const result = await ywtlService.deleteComment(userId, commentId);
      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new YwtlController();
