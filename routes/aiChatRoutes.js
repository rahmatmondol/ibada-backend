const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, param, query } = require('express-validator');
const aiChatController = require('../controllers/aiChatController');
const { authenticateToken } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');

const router = express.Router();

// Rate limiting configurations
const generalChatLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // 500 requests per 15 minutes (increased from 100)
  message: {
    success: false,
    error: 'Too many requests. Please try again later.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

const messageSendLimit = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 messages per minute (increased from 20)
  message: {
    success: false,
    error: 'Too many messages sent. Please slow down.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

const conversationCreateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 new conversations per hour (increased from 10)
  message: {
    success: false,
    error: 'Too many conversations created. Please try again later.',
    retryAfter: 60 * 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Validation schemas
const createConversationValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('category')
    .optional()
    .isIn(['GENERAL', 'PRAYER', 'QURAN', 'HADITH', 'FIQH', 'ISLAMIC_HISTORY', 'DAWA', 'PERSONAL_GUIDANCE'])
    .withMessage('Invalid category'),
  body('initialMessage')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Initial message must be between 1 and 2000 characters'),
  body('language')
    .optional()
    .isIn(['en', 'ar'])
    .withMessage('Language must be either en or ar'),
  body('userLocation')
    .optional()
    .isString()
    .isLength({ max: 100 })
    .withMessage('User location must be a string with max 100 characters'),
  body('deviceType')
    .optional()
    .isIn(['mobile', 'tablet', 'desktop'])
    .withMessage('Device type must be mobile, tablet, or desktop')
];

const sendMessageValidation = [
  param('conversationId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid conversation ID'),
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message content must be between 1 and 2000 characters'),
  body('messageType')
    .optional()
    .isIn(['TEXT', 'VOICE', 'IMAGE'])
    .withMessage('Invalid message type'),
  body('language')
    .optional()
    .isIn(['en', 'ar'])
    .withMessage('Language must be either en or ar')
];

const conversationParamsValidation = [
  param('conversationId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid conversation ID')
];

const messageParamsValidation = [
  param('conversationId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid conversation ID'),
  param('messageId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid message ID')
];

const updateConversationValidation = [
  param('conversationId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid conversation ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('category')
    .optional()
    .isIn(['GENERAL', 'PRAYER', 'QURAN', 'HADITH', 'FIQH', 'ISLAMIC_HISTORY', 'DAWA', 'PERSONAL_GUIDANCE'])
    .withMessage('Invalid category')
];

const editMessageValidation = [
  param('conversationId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid conversation ID'),
  param('messageId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid message ID'),
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message content must be between 1 and 2000 characters')
];

const feedbackValidation = [
  body('messageId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid message ID'),
  body('conversationId')
    .matches(/^[a-z][a-z0-9]{24}$/)
    .withMessage('Invalid conversation ID'),
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('feedbackType')
    .isIn(['HELPFUL', 'NOT_HELPFUL', 'INAPPROPRIATE', 'INACCURATE', 'EXCELLENT'])
    .withMessage('Invalid feedback type'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Comment must be less than 1000 characters'),
  body('categories')
    .optional()
    .isArray()
    .withMessage('Categories must be an array')
];

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const conversationQueryValidation = [
  ...paginationValidation,
  query('category')
    .optional()
    .isIn(['GENERAL', 'PRAYER', 'QURAN', 'HADITH', 'FIQH', 'ISLAMIC_HISTORY', 'DAWA', 'PERSONAL_GUIDANCE'])
    .withMessage('Invalid category'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term must be less than 100 characters'),
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'lastMessageAt', 'title', 'messageCount'])
    .withMessage('Invalid sort field'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

const suggestionQueryValidation = [
  query('category')
    .optional()
    .isIn(['GENERAL', 'PRAYER', 'QURAN', 'HADITH', 'FIQH', 'ISLAMIC_HISTORY', 'DAWA', 'PERSONAL_GUIDANCE'])
    .withMessage('Invalid category'),
  query('language')
    .optional()
    .isIn(['en', 'ar'])
    .withMessage('Language must be either en or ar')
];

const dailyQuoteQueryValidation = [
  query('language')
    .optional()
    .isIn(['en', 'ar'])
    .withMessage('Language must be either en or ar')
];

// Apply authentication to all routes
router.use(authenticateToken);

// Apply general rate limiting to all routes
router.use(generalChatLimit);

// Conversation routes
router.post(
  '/conversations',
  // conversationCreateLimit,
  createConversationValidation,
  validateRequest,
  aiChatController.createConversation
);

router.get(
  '/conversations',
  conversationQueryValidation,
  validateRequest,
  aiChatController.getConversations
);

router.get(
  '/conversations/:conversationId',
  conversationParamsValidation,
  validateRequest,
  aiChatController.getConversation
);

router.put(
  '/conversations/:conversationId',
  updateConversationValidation,
  validateRequest,
  aiChatController.updateConversation
);

router.delete(
  '/conversations/:conversationId',
  conversationParamsValidation,
  validateRequest,
  aiChatController.deleteConversation
);

// Message routes
router.post(
  '/conversations/:conversationId/messages',
  // messageSendLimit,
  sendMessageValidation,
  validateRequest,
  aiChatController.sendMessage
);

router.get(
  '/conversations/:conversationId/messages',
  conversationParamsValidation,
  paginationValidation,
  validateRequest,
  aiChatController.getMessages
);

router.put(
  '/conversations/:conversationId/messages/:messageId',
  editMessageValidation,
  validateRequest,
  aiChatController.editMessage
);

router.delete(
  '/conversations/:conversationId/messages/:messageId',
  messageParamsValidation,
  validateRequest,
  aiChatController.deleteMessage
);

// Feedback routes
router.post(
  '/feedback',
  feedbackValidation,
  validateRequest,
  aiChatController.submitFeedback
);

// Utility routes
router.get(
  '/suggestions',
  suggestionQueryValidation,
  validateRequest,
  aiChatController.getSuggestions
);

router.get(
  '/daily-quote',
  dailyQuoteQueryValidation,
  validateRequest,
  aiChatController.getDailyQuote
);

router.get(
  '/analytics',
  aiChatController.getAnalytics
);

// Health check route
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'AI Chat API is healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
