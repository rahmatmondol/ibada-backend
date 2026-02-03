/**
 * Custom API Error class
 * Provides consistent error handling across the application
 */
class ApiError extends Error {
  constructor(statusCode, message, code = null, details = null) {
    super(message);
    
    this.statusCode = statusCode;
    this.code = code || this.getDefaultCode(statusCode);
    this.details = details;
    this.isOperational = true;
    this.name = this.constructor.name;
    
    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }
  
  /**
   * Get default error code based on status code
   */
  getDefaultCode(statusCode) {
    const codes = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'UNPROCESSABLE_ENTITY',
      429: 'TOO_MANY_REQUESTS',
      500: 'INTERNAL_SERVER_ERROR',
      502: 'BAD_GATEWAY',
      503: 'SERVICE_UNAVAILABLE'
    };
    
    return codes[statusCode] || 'UNKNOWN_ERROR';
  }
  
  /**
   * Static method to create a bad request error
   */
  static badRequest(message, code = 'BAD_REQUEST', details = null) {
    return new ApiError(400, message, code, details);
  }
  
  /**
   * Static method to create an unauthorized error
   */
  static unauthorized(message, code = 'UNAUTHORIZED', details = null) {
    return new ApiError(401, message, code, details);
  }
  
  /**
   * Static method to create a forbidden error
   */
  static forbidden(message, code = 'FORBIDDEN', details = null) {
    return new ApiError(403, message, code, details);
  }
  
  /**
   * Static method to create a not found error
   */
  static notFound(message, code = 'NOT_FOUND', details = null) {
    return new ApiError(404, message, code, details);
  }
  
  /**
   * Static method to create a conflict error
   */
  static conflict(message, code = 'CONFLICT', details = null) {
    return new ApiError(409, message, code, details);
  }
  
  /**
   * Static method to create an unprocessable entity error
   */
  static unprocessableEntity(message, code = 'UNPROCESSABLE_ENTITY', details = null) {
    return new ApiError(422, message, code, details);
  }
  
  /**
   * Static method to create a too many requests error
   */
  static tooManyRequests(message, code = 'TOO_MANY_REQUESTS', details = null) {
    return new ApiError(429, message, code, details);
  }
  
  /**
   * Static method to create an internal server error
   */
  static internal(message, code = 'INTERNAL_SERVER_ERROR', details = null) {
    return new ApiError(500, message, code, details);
  }
  
  /**
   * Static method to create a service unavailable error
   */
  static serviceUnavailable(message, code = 'SERVICE_UNAVAILABLE', details = null) {
    return new ApiError(503, message, code, details);
  }
  
  /**
   * Convert error to JSON format
   */
  toJSON() {
    return {
      error: {
        message: this.message,
        code: this.code,
        statusCode: this.statusCode,
        details: this.details,
        timestamp: new Date().toISOString()
      }
    };
  }
}

/**
 * Common error codes used throughout the application
 */
const ErrorCodes = {
  // Authentication & Authorization
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'INVALID_TOKEN',
  TOKEN_REQUIRED: 'TOKEN_REQUIRED',
  TOKEN_REVOKED: 'TOKEN_REVOKED',
  REFRESH_TOKEN_INVALID: 'REFRESH_TOKEN_INVALID',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  VERIFICATION_REQUIRED: 'VERIFICATION_REQUIRED',
  
  // User Management
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  PHONE_ALREADY_EXISTS: 'PHONE_ALREADY_EXISTS',
  USER_INACTIVE: 'USER_INACTIVE',
  
  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_EMAIL_FORMAT: 'INVALID_EMAIL_FORMAT',
  INVALID_PHONE_FORMAT: 'INVALID_PHONE_FORMAT',
  PASSWORD_TOO_WEAK: 'PASSWORD_TOO_WEAK',
  
  // OTP & Verification
  OTP_INVALID: 'OTP_INVALID',
  OTP_EXPIRED: 'OTP_EXPIRED',
  OTP_ALREADY_USED: 'OTP_ALREADY_USED',
  OTP_RATE_LIMIT_EXCEEDED: 'OTP_RATE_LIMIT_EXCEEDED',
  
  // Database
  DATABASE_ERROR: 'DATABASE_ERROR',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  FOREIGN_KEY_CONSTRAINT: 'FOREIGN_KEY_CONSTRAINT',
  RECORD_NOT_FOUND: 'RECORD_NOT_FOUND',
  
  // External Services
  EMAIL_SERVICE_ERROR: 'EMAIL_SERVICE_ERROR',
  SMS_SERVICE_ERROR: 'SMS_SERVICE_ERROR',
  FIREBASE_ERROR: 'FIREBASE_ERROR',
  REDIS_ERROR: 'REDIS_ERROR',
  
  // Rate Limiting
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  AUTH_RATE_LIMIT_EXCEEDED: 'AUTH_RATE_LIMIT_EXCEEDED',
  SENSITIVE_RATE_LIMIT_EXCEEDED: 'SENSITIVE_RATE_LIMIT_EXCEEDED',
  
  // File Upload
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  UPLOAD_FAILED: 'UPLOAD_FAILED',
  
  // Prayer & Islamic Features
  INVALID_PRAYER_TIME: 'INVALID_PRAYER_TIME',
  INVALID_LOCATION: 'INVALID_LOCATION',
  PRAYER_ALREADY_LOGGED: 'PRAYER_ALREADY_LOGGED',
  
  // Community Features
  POST_NOT_FOUND: 'POST_NOT_FOUND',
  COMMENT_NOT_FOUND: 'COMMENT_NOT_FOUND',
  ALREADY_LIKED: 'ALREADY_LIKED',
  NOT_LIKED: 'NOT_LIKED',
  
  // General
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  MAINTENANCE_MODE: 'MAINTENANCE_MODE',
  FEATURE_DISABLED: 'FEATURE_DISABLED',
  INVALID_JSON: 'INVALID_JSON',
  ROUTE_NOT_FOUND: 'ROUTE_NOT_FOUND'
};

/**
 * Helper function to create validation error
 */
function createValidationError(errors) {
  const errorMessages = Array.isArray(errors) 
    ? errors.map(err => err.message || err.toString())
    : [errors.toString()];
    
  return new ApiError(
    400,
    'Validation failed',
    ErrorCodes.VALIDATION_ERROR,
    { errors: errorMessages }
  );
}

/**
 * Helper function to create database error
 */
function createDatabaseError(originalError) {
  console.error('[ERROR] Database error:', originalError);
  
  return new ApiError(
    500,
    'Database operation failed',
    ErrorCodes.DATABASE_ERROR,
    process.env.NODE_ENV === 'development' ? { originalError: originalError.message } : null
  );
}

/**
 * Helper function to create external service error
 */
function createServiceError(service, originalError) {
  console.error(`[ERROR] ${service} service error:`, originalError);
  
  return new ApiError(
    503,
    `${service} service is currently unavailable`,
    ErrorCodes.SERVICE_UNAVAILABLE,
    process.env.NODE_ENV === 'development' ? { service, originalError: originalError.message } : null
  );
}

module.exports = {
  ApiError,
  ErrorCodes,
  createValidationError,
  createDatabaseError,
  createServiceError
};