const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateToken, requireVerification, requirePaidSubscription, requireAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { uploadMasjidImage, uploadMasjidCover } = require('../middleware/upload');
const masjidController = require('../controllers/masjidController');

const router = express.Router();

// Rate limiting for masjid endpoints
const masjidRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // limit each IP to 150 requests per windowMs (increased from 30)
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
  max: 25, // limit each IP to 25 posts per windowMs (increased from 5)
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
 * @route   GET /api/v1/masjids
 * @desc    Search/Discover masjids
 * @access  Private
 */
router.get('/',
    authenticateToken,
    asyncHandler(masjidController.searchMasjids)
);

/**
 * @route   POST /api/v1/masjids
 * @desc    Create a new masjid
 * @access  Private (Paid Subscription Required)
 */
router.post('/',
    authenticateToken,
    requireVerification,
    uploadMasjidCover,
    asyncHandler(masjidController.createMasjid)
);

/**
 * @route   PUT /api/v1/masjids/:id/approve
 * @desc    Approve a pending masjid (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id/approve',
    authenticateToken,
    requireAdmin,
    asyncHandler(masjidController.approveMasjid)
);

/**
 * @route   GET /api/v1/masjids/my-created-masjids
 * @desc    Get masjids for admin dashboard
 * @access  Private (Admin)
 */
router.get('/admin/list',
    authenticateToken,
    requireAdmin,
    asyncHandler(masjidController.getMasjidsForAdmin)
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

/**
 * @route   GET /api/v1/masjids/my-created-masjids
 * @desc    Get masjids created by user
 * @access  Private
 */
router.get('/my-created-masjids',
    authenticateToken,
    asyncHandler(masjidController.getCreatedMasjids)
);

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
 * @route   GET /api/v1/masjids/:masjidId
 * @desc    Get masjid details by ID
 * @access  Private (Optional)
 */
router.get('/:masjidId',
    authenticateToken, // Optional if public, but good for checking membership
    asyncHandler(masjidController.getMasjidById)
);

/**
 * @route   GET /api/v1/masjids/:id
 * @desc    Get masjid details by ID (General/Admin use)
 * @access  Private
 */
router.get('/admin/:id',
    authenticateToken,
    asyncHandler(masjidController.adminMasjidById)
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

/**
 * @route   DELETE /api/v1/masjids/posts/:postId
 * @desc    Delete a post (Author or Admin/Moderator only)
 * @access  Private
 */
router.delete('/posts/:postId',
    authenticateToken,
    requireVerification,
    asyncHandler(masjidController.deletePost)
);

/**
 * @route   PUT /api/v1/masjids/posts/:postId
 * @desc    Update a post (Author only)
 * @access  Private
 */
router.put('/posts/:postId',
    authenticateToken,
    requireVerification,
    uploadMasjidImage,
    asyncHandler(masjidController.updatePost)
);

/**
 * @route   PUT /api/v1/masjids/posts/:postId/status
 * @desc    Approve or Reject a post (Admin/Moderator only)
 * @access  Private
 */
router.put('/posts/:postId/status',
  authenticateToken,
  requireVerification,
  asyncHandler(masjidController.approvePost)
);

/**
 * @route   POST /api/v1/masjids/posts/:postId/iftar/book
 * @desc    Book a day for Iftar (Full or Partial)
 * @access  Private
 */
router.post('/posts/:postId/iftar/book',
  authenticateToken,
  requireVerification,
  asyncHandler(masjidController.bookIftarDay)
);

/**
 * @route   GET /api/v1/masjids/posts/:postId/iftar/admin
 * @desc    Get full Iftar booking details (Admin/Moderator only)
 * @access  Private
 */
router.get('/posts/:postId/iftar/admin',
  authenticateToken,
  asyncHandler(masjidController.getIftarBookings)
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
 * @route   POST /api/v1/masjids/posts/:postId/pin
 * @desc    Toggle pin status of a post (Admin/Moderator only)
 * @access  Private
 */
router.post('/posts/:postId/pin',
  authenticateToken,
  requireVerification,
  asyncHandler(masjidController.togglePin)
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



/**
 * @route   GET /api/v1/masjids/:masjidId/posts/pending
 * @desc    Get pending posts for a masjid (Admin/Moderator only)
 * @access  Private
 */
router.get('/:masjidId/posts/pending',
    authenticateToken,
    asyncHandler(masjidController.getPendingPosts)
);

/**
 * @route   PUT /api/v1/masjids/:masjidId
 * @desc    Update a masjid
 * @access  Private (Admin only)
 */
router.put('/:masjidId',
    authenticateToken,
    requireVerification,
    uploadMasjidCover,
    asyncHandler(masjidController.updateMasjid)
);

/**
 * @route   DELETE /api/v1/masjids/:masjidId
 * @desc    Delete a masjid
 * @access  Private (Admin only)
 */
router.delete('/:masjidId',
    authenticateToken,
    requireVerification,
    asyncHandler(masjidController.deleteMasjid)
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
