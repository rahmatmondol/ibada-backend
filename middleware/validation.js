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

module.exports = {
  validateRequest,
  contentFilter,
  islamicContentValidator,
  validateChatRateLimit,
  sanitizeInput,
  validateConversationAccess,
  validateAIMessageContent,
  validateFeedbackContent
};