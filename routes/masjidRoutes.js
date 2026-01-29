const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateToken, requireVerification } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadMasjidImage, uploadMasjidCover } = require('../middleware/upload');
const masjidController = require('../controllers/masjidController');

const router = express.Router();

// Rate limiting for masjid endpoints
const masjidRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 requests per windowMs
  message: {
    error: 'Too many masjid requests, please try again later.',
    code: 'MASJID_RATE_LIMIT_EXCEEDED'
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
// MASJID ROUTES
// ===================

/**
 * @route   POST /api/v1/masjids
 * @desc    Create a new masjid
 * @access  Private
 */
router.post('/',
    authenticateToken,
    requireVerification,
    uploadMasjidCover,
    asyncHandler(masjidController.createMasjid)
);

/**
 * @route   POST /api/v1/masjids/:masjidId/join
 * @desc    Join a masjid
 * @access  Private
 */
router.post('/:masjidId/join',
    authenticateToken,
    asyncHandler(masjidController.joinMasjid)
);

/**
 * @route   POST /api/v1/masjids/:masjidId/leave
 * @desc    Leave a masjid
 * @access  Private
 */
router.post('/:masjidId/leave',
    authenticateToken,
    asyncHandler(masjidController.leaveMasjid)
);

/**
 * @route   GET /api/v1/masjids/my-masjids
 * @desc    Get user's joined masjids
 * @access  Private
 */
router.get('/my-masjids',
    authenticateToken,
    asyncHandler(masjidController.getMyMasjids)
);

// ===================
// MASJID POST ROUTES
// ===================

/**
 * @route   GET /api/v1/masjids/posts
 * @desc    Get masjid posts with pagination and filtering (can filter by masjidId)
 * @access  Private
 */
router.get('/posts', 
  authenticateToken,
  masjidRateLimit,
  asyncHandler(masjidController.getPosts)
);

/**
 * @route   POST /api/v1/masjids/posts
 * @desc    Create new masjid post
 * @access  Private (Verified users only)
 */
router.post('/posts', 
  authenticateToken,
  requireVerification,
  postingRateLimit,
  uploadMasjidImage,
  asyncHandler(masjidController.createPost)
);

/**
 * @route   GET /api/v1/masjids/posts/:postId
 * @desc    Get specific masjid post
 * @access  Private
 */
router.get('/posts/:postId', 
  authenticateToken,
  masjidRateLimit,
  asyncHandler(masjidController.getPost)
);

// ===================
// INTERACTION ROUTES
// ===================

/**
 * @route   POST /api/v1/masjids/posts/:postId/comments
 * @desc    Add a comment to a post
 * @access  Private
 */
router.post('/posts/:postId/comments',
    authenticateToken,
    requireVerification,
    asyncHandler(masjidController.addComment)
);

/**
 * @route   GET /api/v1/masjids/posts/:postId/comments
 * @desc    Get comments for a post
 * @access  Private
 */
router.get('/posts/:postId/comments',
    authenticateToken,
    asyncHandler(masjidController.getComments)
);

/**
 * @route   POST /api/v1/masjids/posts/:postId/like
 * @desc    Toggle like on a post
 * @access  Private
 */
router.post('/posts/:postId/like',
    authenticateToken,
    asyncHandler(masjidController.toggleLike)
);

// ===================
// EVENT & CAMPAIGN ROUTES
// ===================

/**
 * @route   POST /api/v1/masjids/events/:eventId/rsvp
 * @desc    RSVP to an event
 * @access  Private
 */
router.post('/events/:eventId/rsvp',
    authenticateToken,
    asyncHandler(masjidController.rsvpEvent)
);

/**
 * @route   POST /api/v1/masjids/campaigns/:campaignId/donate
 * @desc    Donate to a campaign
 * @access  Private
 */
router.post('/campaigns/:campaignId/donate',
    authenticateToken,
    asyncHandler(masjidController.donateToCampaign)
);

module.exports = router;
