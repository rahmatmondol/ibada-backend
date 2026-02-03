
const express = require('express');
const router = express.Router();
const ywtlController = require('../controllers/ywtlController');
const { authenticateToken, requireAdmin, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadYwtlVideo, handleUploadError } = require('../middleware/upload');

// Public/Optional Auth Routes
router.get('/', optionalAuth, asyncHandler(ywtlController.getVideos.bind(ywtlController)));
router.get('/:videoId', optionalAuth, asyncHandler(ywtlController.getVideoDetails.bind(ywtlController)));
router.get('/:videoId/comments', optionalAuth, asyncHandler(ywtlController.getComments.bind(ywtlController)));

// Protected Routes (User)
router.post('/:videoId/like', authenticateToken, asyncHandler(ywtlController.toggleLike.bind(ywtlController)));
router.post('/:videoId/comments', authenticateToken, asyncHandler(ywtlController.addComment.bind(ywtlController)));
router.delete('/comments/:commentId', authenticateToken, asyncHandler(ywtlController.deleteComment.bind(ywtlController)));

// Admin Routes
router.post('/', 
  authenticateToken, 
  requireAdmin, 
  uploadYwtlVideo,
  handleUploadError,
  asyncHandler(ywtlController.createVideo.bind(ywtlController))
);
router.delete('/:videoId', authenticateToken, requireAdmin, asyncHandler(ywtlController.deleteVideo.bind(ywtlController)));

module.exports = router;
