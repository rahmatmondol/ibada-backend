const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateToken, requireVerification } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const communityController = require('../controllers/communityController');

const router = express.Router();

// Rate limiting for community endpoints
const communityRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 requests per windowMs
  message: {
    error: 'Too many community requests, please try again later.',
    code: 'COMMUNITY_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiting for posting content
const postingRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 posts per windowMs
  message: {
    error: 'Too many posts created, please try again later.',
    code: 'POSTING_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// ===================
// COMMUNITY POST ROUTES
// ===================

/**
 * @route   GET /api/v1/community/posts
 * @desc    Get community posts with pagination and filtering
 * @access  Private
 */
router.get('/posts', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getPosts)
);

/**
 * @route   POST /api/v1/community/posts
 * @desc    Create new community post
 * @access  Private (Verified users only)
 */
router.post('/posts', 
  authenticateToken,
  requireVerification,
  postingRateLimit,
  asyncHandler(communityController.createPost)
);

/**
 * @route   GET /api/v1/community/posts/:id
 * @desc    Get specific community post
 * @access  Private
 */
router.get('/posts/:id', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getPost)
);

/**
 * @route   PUT /api/v1/community/posts/:id
 * @desc    Update community post (author only)
 * @access  Private
 */
router.put('/posts/:id', 
  authenticateToken,
  requireVerification,
  communityRateLimit,
  asyncHandler(communityController.updatePost)
);

/**
 * @route   DELETE /api/v1/community/posts/:id
 * @desc    Delete community post (author only)
 * @access  Private
 */
router.delete('/posts/:id', 
  authenticateToken,
  requireVerification,
  communityRateLimit,
  asyncHandler(communityController.deletePost)
);

/**
 * @route   POST /api/v1/community/posts/:id/like
 * @desc    Like/unlike a community post
 * @access  Private
 */
router.post('/posts/:id/like', 
  authenticateToken,
  requireVerification,
  communityRateLimit,
  asyncHandler(communityController.togglePostLike)
);

/**
 * @route   GET /api/v1/community/posts/:id/likes
 * @desc    Get post likes
 * @access  Private
 */
router.get('/posts/:id/likes', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getPostLikes)
);

// ===================
// COMMENT ROUTES
// ===================

/**
 * @route   GET /api/v1/community/posts/:id/comments
 * @desc    Get post comments with pagination
 * @access  Private
 */
router.get('/posts/:id/comments', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getPostComments)
);

/**
 * @route   POST /api/v1/community/posts/:id/comments
 * @desc    Add comment to post
 * @access  Private (Verified users only)
 */
router.post('/posts/:id/comments', 
  authenticateToken,
  requireVerification,
  postingRateLimit,
  asyncHandler(communityController.addComment)
);

/**
 * @route   PUT /api/v1/community/comments/:id
 * @desc    Update comment (author only)
 * @access  Private
 */
router.put('/comments/:id', 
  authenticateToken,
  requireVerification,
  communityRateLimit,
  asyncHandler(communityController.updateComment)
);

/**
 * @route   DELETE /api/v1/community/comments/:id
 * @desc    Delete comment (author only)
 * @access  Private
 */
router.delete('/comments/:id', 
  authenticateToken,
  requireVerification,
  communityRateLimit,
  asyncHandler(communityController.deleteComment)
);

/**
 * @route   POST /api/v1/community/comments/:id/like
 * @desc    Like/unlike a comment
 * @access  Private
 */
router.post('/comments/:id/like', 
  authenticateToken,
  requireVerification,
  communityRateLimit,
  asyncHandler(communityController.toggleCommentLike)
);

/**
 * @route   POST /api/v1/community/comments/:id/reply
 * @desc    Reply to a comment
 * @access  Private (Verified users only)
 */
router.post('/comments/:id/reply', 
  authenticateToken,
  requireVerification,
  postingRateLimit,
  asyncHandler(communityController.replyToComment)
);

// ===================
// USER ACTIVITY ROUTES
// ===================

/**
 * @route   GET /api/v1/community/my-posts
 * @desc    Get current user's posts
 * @access  Private
 */
router.get('/my-posts', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getUserPosts)
);

/**
 * @route   GET /api/v1/community/my-activity
 * @desc    Get current user's community activity (posts, comments, likes)
 * @access  Private
 */
router.get('/my-activity', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getUserActivity)
);

/**
 * @route   GET /api/v1/community/trending
 * @desc    Get trending posts
 * @access  Private
 */
router.get('/trending', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getTrendingPosts)
);

/**
 * @route   GET /api/v1/community/feed
 * @desc    Get personalized community feed
 * @access  Private
 */
router.get('/feed', 
  authenticateToken,
  communityRateLimit,
  asyncHandler(communityController.getCommunityFeed)
);

module.exports = router;