const { validationResult } = require('express-validator');
const { ApiError } = require('../utils/apiError');

/**
 * Middleware to handle express-validator validation results
 */
function validateRequest(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value
    }));

    return next(new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', {
      errors: errorMessages
    }));
  }

  next();
}

/**
 * Content filtering middleware for AI chat messages
 */
function contentFilter(req, res, next) {
  const { content, initialMessage } = req.body;
  const messageToCheck = content || initialMessage;

  if (!messageToCheck) {
    return next();
  }

  // Inappropriate content patterns
  const inappropriatePatterns = [
    // Hate speech and discrimination
    /\b(hate|hatred|racist|racism|sexist|sexism|homophobic|transphobic)\b/i,

    // Violence and extremism
    /\b(violence|violent|kill|murder|bomb|terrorist|terrorism|extremist|jihad(?!.*peace))\b/i,

    // Inappropriate sexual content
    /\b(porn|pornography|sexual|nude|naked|sex)\b/i,

    // Profanity (basic filter)
    /\b(fuck|shit|damn|hell|bitch|asshole|bastard)\b/i,

    // Anti-Islamic content
    /\b(anti-islam|islamophobic|false prophet|fake religion)\b/i,

    // Spam patterns
    /(.)\1{10,}/, // Repeated characters
    /\b(buy now|click here|free money|get rich|lottery|casino|gambling)\b/i,

    // Personal information patterns
    /\b\d{3}-\d{2}-\d{4}\b/, // SSN pattern
    /\b\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\b/, // Credit card pattern
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email pattern
    /\b\d{3}-\d{3}-\d{4}\b/ // Phone number pattern
  ];

  // Check for inappropriate content
  for (const pattern of inappropriatePatterns) {
    if (pattern.test(messageToCheck)) {
      return next(new ApiError(400, 'Message contains inappropriate content. Please ensure your message is respectful and appropriate for Islamic guidance.', 'CONTENT_FILTER_VIOLATION'));
    }
  }

  // Check message length
  if (messageToCheck.length > 2000) {
    return next(new ApiError(400, 'Message is too long. Please keep your message under 2000 characters.', 'MESSAGE_TOO_LONG'));
  }

  // Check for excessive capitalization (potential spam)
  const uppercaseRatio = (messageToCheck.match(/[A-Z]/g) || []).length / messageToCheck.length;
  if (uppercaseRatio > 0.7 && messageToCheck.length > 20) {
    return next(new ApiError(400, 'Please avoid excessive use of capital letters.', 'EXCESSIVE_CAPS'));
  }

  // Check for repeated words (potential spam)
  const words = messageToCheck.toLowerCase().split(/\s+/);
  const wordCount = {};
  let maxRepeats = 0;

  words.forEach(word => {
    if (word.length > 3) { // Only check words longer than 3 characters
      wordCount[word] = (wordCount[word] || 0) + 1;
      maxRepeats = Math.max(maxRepeats, wordCount[word]);
    }
  });

  if (maxRepeats > 5) {
    return next(new ApiError(400, 'Please avoid excessive repetition of words.', 'EXCESSIVE_REPETITION'));
  }

  next();
}

/**
 * Islamic content validation middleware
 */
function islamicContentValidator(req, res, next) {
  const { content, initialMessage, category } = req.body;
  const messageToCheck = content || initialMessage;

  if (!messageToCheck) {
    return next();
  }

  // Patterns that might indicate non-Islamic or inappropriate religious content
  const nonIslamicPatterns = [
    // Other religious content that might be inappropriate in Islamic context
    /\b(christian|christianity|jesus christ|bible|church|hindu|hinduism|buddhist|buddhism)\b/i,

    // Controversial Islamic topics that require careful handling
    /\b(shia|sunni|sect|sectarian|takfir|bid'ah|shirk)\b/i,

    // Political or controversial topics
    /\b(politics|political|government|election|democracy|dictatorship)\b/i
  ];

  // Check for potentially problematic content
  for (const pattern of nonIslamicPatterns) {
    if (pattern.test(messageToCheck)) {
      // Don't block, but flag for careful handling
      req.contentFlags = req.contentFlags || [];
      req.contentFlags.push('REQUIRES_CAREFUL_HANDLING');
      break;
    }
  }

  // Validate category-specific content
  if (category) {
    const categoryValidation = validateCategoryContent(messageToCheck, category);
    if (!categoryValidation.isValid) {
      return next(new ApiError(400, categoryValidation.message, 'CATEGORY_MISMATCH'));
    }
  }

  next();
}

/**
 * Validate content based on conversation category
 */
function validateCategoryContent(message, category) {
  const categoryPatterns = {
    PRAYER: /\b(prayer|salah|namaz|wudu|ablution|qibla|mosque|masjid)\b/i,
    QURAN: /\b(quran|qur'an|surah|ayah|verse|recitation|tafsir|tajweed)\b/i,
    HADITH: /\b(hadith|sunnah|prophet|muhammad|bukhari|muslim|tirmidhi)\b/i,
    FIQH: /\b(fiqh|jurisprudence|halal|haram|ruling|fatwa|scholar|imam)\b/i,
    ISLAMIC_HISTORY: /\b(history|historical|companion|sahaba|caliphate|battle)\b/i,
    DAWA: /\b(dawa|dawah|invitation|convert|revert|islam|muslim|guidance)\b/i
  };

  // For specific categories, check if content is somewhat related
  if (category !== 'GENERAL' && category !== 'PERSONAL_GUIDANCE') {
    const pattern = categoryPatterns[category];
    if (pattern && !pattern.test(message)) {
      // Don't strictly enforce, but suggest appropriate category
      return {
        isValid: true,
        suggestion: `Your question might be better suited for the GENERAL category, but we'll still help you with your ${category.toLowerCase().replace('_', ' ')} question.`
      };
    }
  }

  return { isValid: true };
}

/**
 * Rate limiting validation for AI chat
 */
function validateChatRateLimit(req, res, next) {
  const userId = req.user?.id;

  if (!userId) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }

  // This would typically integrate with Redis for distributed rate limiting
  // For now, we'll rely on the express-rate-limit middleware in routes

  next();
}

/**
 * Sanitize input to prevent XSS and injection attacks
 */
function sanitizeInput(req, res, next) {
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;

    // Remove potentially dangerous HTML tags and scripts
    return str
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
      .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim();
  };

  const sanitizeObject = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        sanitized[key] = sanitizeString(value);
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = sanitizeObject(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  };

  // Sanitize request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  next();
}

/**
 * Validate conversation access
 */
function validateConversationAccess(req, res, next) {
  const { conversationId } = req.params;
  const userId = req.user?.id;

  if (!userId) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }

  if (!conversationId) {
    return next(new ApiError(400, 'Conversation ID is required', 'MISSING_CONVERSATION_ID'));
  }

  // UUID validation
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(conversationId)) {
    return next(new ApiError(400, 'Invalid conversation ID format', 'INVALID_CONVERSATION_ID'));
  }

  next();
}

/**
 * Validate message content for AI processing
 */
function validateAIMessageContent(req, res, next) {
  const { content, initialMessage } = req.body;
  const messageToCheck = content || initialMessage;

  if (!messageToCheck) {
    return next(new ApiError(400, 'Message content is required', 'MISSING_CONTENT'));
  }

  // Check minimum length
  if (messageToCheck.trim().length < 3) {
    return next(new ApiError(400, 'Message must be at least 3 characters long', 'MESSAGE_TOO_SHORT'));
  }

  // Check for only special characters or numbers
  const meaningfulContentRegex = /[a-zA-Z\u0600-\u06FF]/; // Latin and Arabic letters
  if (!meaningfulContentRegex.test(messageToCheck)) {
    return next(new ApiError(400, 'Message must contain meaningful text', 'INVALID_MESSAGE_CONTENT'));
  }

  next();
}

/**
 * Validate feedback submission
 */
function validateFeedbackContent(req, res, next) {
  const { rating, feedbackType, comment } = req.body;

  if (rating !== undefined) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return next(new ApiError(400, 'Rating must be an integer between 1 and 5', 'INVALID_RATING'));
    }
  }

  const validFeedbackTypes = ['HELPFUL', 'NOT_HELPFUL', 'INAPPROPRIATE', 'INACCURATE', 'EXCELLENT'];
  if (!validFeedbackTypes.includes(feedbackType)) {
    return next(new ApiError(400, 'Invalid feedback type', 'INVALID_FEEDBACK_TYPE'));
  }

  if (comment && comment.length > 1000) {
    return next(new ApiError(400, 'Comment must be less than 1000 characters', 'COMMENT_TOO_LONG'));
  }

  next();
}

const { body, param, query } = require('express-validator');

/**
 * Validation rules for Amol creation and updates
 */
const validateAmol = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 25000 })
    .withMessage('Description must be between 10 and 1000 characters'),

  body('categoryId')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Category ID must be a valid CUID'),

  body('subCategoryId')
    .optional()
    .trim()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Subcategory ID must be a valid CUID'),

  body('targetCount')
    .optional()
    .isInt({ min: 1, max: 1000000 })
    .withMessage('Target count must be between 1 and 1,000,000'),

  body('rewardPoints')
    .optional()
    .isInt({ min: 1, max: 1000000 })
    .withMessage('Reward points must be between 1 and 100,000'),

  body('amolType')
    .optional()
    .isIn(['quran', 'dhikr', 'prayer', 'duas', 'action'])
    .withMessage('Amol type must be one of: quran, dhikr, prayer, duas, action'),

  body('targetUnit')
    .optional()
    .isIn(['count', 'ayah', 'prayers'])
    .withMessage('Target unit must be one of: count, ayah, prayers'),

  body('completionType')
    .optional()
    .isIn(['one_time', 'daily_reset', 'weekly_reset', 'monthly_reset'])
    .withMessage('Completion type must be one of: one_time, daily_reset, weekly_reset, monthly_reset'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),

  body('canGroup')
    .optional()
    .isBoolean()
    .withMessage('canGroup must be a boolean'),

  body('imageUrl')
    .optional()
    .isURL()
    .withMessage('Image URL must be a valid URL'),

  validateRequest
];

/**
 * Validation rules for Amol category creation and updates
 */
const validateAmolCategory = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Category name must be between 2 and 50 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),

  body('imageUrl')
    .optional()
    .isURL()
    .withMessage('Image URL must be a valid URL'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),

  body('parentId')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Parent ID must be a valid CUID'),

  validateRequest
];

/**
 * Validation rules for user Amol participation
 */
const validateAmolParticipation = [
  param('id')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Amol ID must be a valid UUID'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),

  validateRequest
];

/**
 * Validation rules for Amol completion
 */
const validateAmolCompletion = [
  param('id')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Amol ID must be a valid UUID'),

  body('completedAt')
    .optional()
    .isISO8601()
    .withMessage('Completed at must be a valid ISO 8601 date'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),

  validateRequest
];

const validateAmolIncrement = [
  param('id')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Amol ID must be a valid UUID'),

  body('incrementValue')
    .isInt({ min: 1, max: 10000 })
    .withMessage('Increment value must be between 1 and 10,000'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),

  validateRequest
];

const validateSchedule = [
  param('userAmolId')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('User Amol ID must be a valid CUID'),

  body('reminderTime')
    .notEmpty()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Reminder time must be in HH:MM format (24-hour)'),

  body('reminderDays')
    .isArray({ min: 1, max: 7 })
    .withMessage('Reminder days must be an array with 1-7 elements'),

  body('reminderDays.*')
    .isIn(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])
    .withMessage('Each reminder day must be a valid day of the week'),

  body('timezone')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Timezone must be between 1 and 50 characters'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),

  validateRequest
];

/**
 * Validation amol group creation
 */
const validateAmolSchedule = [
  param('userAmolId')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('User Amol ID must be a valid CUID'),

  body('scheduleType')
    .notEmpty()
    .isIn(['daily', 'weekly'])
    .withMessage('Schedule type must be either "daily" or "weekly"'),

  body('startTime')
    .notEmpty()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Start time must be in HH:MM format (24-hour)'),

  body('endTime')
    .notEmpty()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('End time must be in HH:MM format (24-hour)'),

  body('dayOfWeek')
    .optional()
    .isInt({ min: 0, max: 6 })
    .withMessage('Day of week must be an integer between 0-6 (0=Sunday, 6=Saturday)'),

  body('timezone')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Timezone must be between 1 and 50 characters'),

  validateRequest
];

/**
 * Validation amol group creation
 */
const validateAmolGroup = [
  param('amolId')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Amol ID must be a valid CUID'),

  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Group name must be between 2 and 50 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),

  validateRequest
];

const validateAmolId = [
  param('amolId')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Amol ID must be a valid CUID'),
  validateRequest
];


module.exports = {
  validateRequest,
  contentFilter,
  islamicContentValidator,
  validateChatRateLimit,
  sanitizeInput,
  validateConversationAccess,
  validateAIMessageContent,
  validateFeedbackContent,
  validateAmol,
  validateAmolCategory,
  validateAmolParticipation,
  validateAmolCompletion,
  validateAmolIncrement,
  validateSchedule,
  validateAmolSchedule,
  validateAmolGroup,
  validateAmolId,
};
// Juz selection validation
const validateJuzSelection = [
  param('id')
    .trim()
    .notEmpty()
    .isLength({ min: 20, max: 30 })
    .matches(/^c[a-z0-9]{24,}$/)
    .withMessage('Amol ID must be a valid CUID'),

  body('juzNumber')
    .notEmpty()
    .isInt({ min: 1, max: 30 })
    .withMessage('juzNumber must be between 1 and 30'),

  validateRequest
];

const validateSurahImport = [
  param('number').isInt({ min: 1, max: 114 }).withMessage('Invalid surah number'),
  validateRequest
];

const validateJuzImport = [
  param('number').isInt({ min: 1, max: 30 }).withMessage('Invalid juz number'),
  validateRequest
];

const validateEditionId = [
  param('editionId').trim().isLength({ min: 2, max: 100 }).withMessage('Invalid edition identifier'),
  validateRequest
];

// Metadata validation
const validateSurahMetadata = [
  param('number').isInt({ min: 1, max: 114 }).withMessage('Invalid surah number'),
  body('name').optional().isString().isLength({ min: 1, max: 200 }).withMessage('Invalid name'),
  body('englishName').optional().isString().isLength({ min: 1, max: 200 }).withMessage('Invalid englishName'),
  body('englishNameTranslation').optional().isString().isLength({ min: 1, max: 300 }).withMessage('Invalid englishNameTranslation'),
  body('numberOfAyahs').optional().isInt({ min: 1, max: 300 }).withMessage('numberOfAyahs must be 1-300'),
  body('revelationType').optional().isString().isIn(['Meccan', 'Medinan', 'meccan', 'medinan']).withMessage('Invalid revelationType'),
  validateRequest
];

const validateJuzMetadata = [
  param('number').isInt({ min: 1, max: 30 }).withMessage('Invalid juz number'),
  body('name').optional().isString().isLength({ min: 1, max: 200 }).withMessage('Invalid name'),
  body('surahCount').optional().isInt({ min: 1, max: 114 }).withMessage('surahCount must be 1-114'),
  validateRequest
];

const validateAyahMetadata = [
  param('surahNumber').isInt({ min: 1, max: 114 }).withMessage('Invalid surah number'),
  param('ayahNumber').isInt({ min: 1, max: 300 }).withMessage('Invalid ayah number'),
  body('number').optional().isInt({ min: 1, max: 6236 }).withMessage('Invalid global number'),
  body('text').optional().isString().isLength({ min: 1, max: 2000 }).withMessage('Invalid text'),
  body('juz').optional().isInt({ min: 1, max: 30 }).withMessage('Invalid juz'),
  body('manzil').optional().isInt({ min: 1, max: 7 }).withMessage('Invalid manzil'),
  body('page').optional().isInt({ min: 1, max: 604 }).withMessage('Invalid page'),
  body('ruku').optional().isInt({ min: 1, max: 558 }).withMessage('Invalid ruku'),
  body('sajda').optional().isBoolean().withMessage('sajda must be boolean'),
  body('hizbQuarter').optional().isInt({ min: 1, max: 240 }).withMessage('Invalid hizbQuarter'),
  body('point').optional().isInt({ min: 0, max: 100 }).withMessage('Invalid point'),
  validateRequest
];

module.exports.validateSurahMetadata = validateSurahMetadata;
module.exports.validateJuzMetadata = validateJuzMetadata;
module.exports.validateAyahMetadata = validateAyahMetadata;

module.exports.validateJuzSelection = validateJuzSelection;
module.exports.validateSurahImport = validateSurahImport;
module.exports.validateJuzImport = validateJuzImport;
module.exports.validateEditionId = validateEditionId;
