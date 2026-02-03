const config = require('../config/environment');
const { ApiError } = require('../utils/apiError');

/**
 * Custom error class for API errors
 */
class CustomError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    this.name = this.constructor.name;
  }
}

/**
 * Handle Prisma errors
 */
function handlePrismaError(error) {
  if (error.code === 'P2002') {
    // Unique constraint violation
    const field = error.meta?.target?.[0] || 'field';
    return new ApiError(409, `${field} already exists`, 'DUPLICATE_ENTRY');
  }
  
  if (error.code === 'P2025') {
    // Record not found
    return new ApiError(404, 'Record not found', 'NOT_FOUND');
  }
  
  if (error.code === 'P2003') {
    // Foreign key constraint violation
    return new ApiError(400, 'Invalid reference', 'INVALID_REFERENCE');
  }
  
  // Generic Prisma error
  return new ApiError(500, 'Database error', 'DATABASE_ERROR');
}

/**
 * Handle JWT errors
 */
function handleJWTError(error) {
  if (error.name === 'TokenExpiredError') {
    return new ApiError(401, 'Token expired', 'TOKEN_EXPIRED');
  }
  
  if (error.name === 'JsonWebTokenError') {
    return new ApiError(401, 'Invalid token', 'INVALID_TOKEN');
  }
  
  return new ApiError(401, 'Authentication failed', 'AUTH_FAILED');
}

/**
 * Handle validation errors
 */
function handleValidationError(error) {
  const errors = error.details || error.errors || [];
  const messages = errors.map(err => err.message || err.toString());
  
  return new ApiError(
    400,
    'Validation failed',
    'VALIDATION_ERROR',
    { errors: messages }
  );
}

/**
 * Log error details
 */
function logError(error, req) {
  const errorContext = {
    message: error.message,
    stack: error.stack,
    statusCode: error.statusCode,
    code: error.code,
    method: req?.method,
    url: req?.originalUrl,
    ip: req?.ip,
    userAgent: req?.get ? req.get('User-Agent') : req?.headers?.['user-agent'],
    userId: req?.user?.id,
    correlationId: req?.correlationId,
    body: config.server.isDevelopment ? req?.body : undefined,
    query: config.server.isDevelopment ? req?.query : undefined,
    params: config.server.isDevelopment ? req?.params : undefined
  };

  if (error.statusCode && error.statusCode < 500) {
    // Client errors (4xx)
    console.warn('[WARN] Client error occurred:', errorContext);
  } else {
    // Server errors (5xx)
    console.error('[ERROR] Server error occurred:', errorContext);
  }
}

/**
 * Send error response
 */
function sendErrorResponse(error, req, res) {
  const response = {
    error: {
      message: error.message,
      code: error.code || 'INTERNAL_ERROR',
      timestamp: new Date().toISOString(),
      path: req?.originalUrl,
      method: req?.method,
      correlationId: req?.correlationId
    }
  };

  // Add error details in development
  if (config.server.isDevelopment) {
    response.error.stack = error.stack;
    if (error.details) {
      response.error.details = error.details;
    }
  }

  res.status(error.statusCode || 500).json(response);
}

/**
 * Main error handler middleware
 */
function errorHandler(error, req, res, next) {
  try {
    let apiError;

    // Handle different types of errors
    if (error instanceof ApiError) {
      apiError = error;
    } else if (error.name?.includes('Prisma')) {
      apiError = handlePrismaError(error);
    } else if (error.name?.includes('JsonWebToken') || error.name === 'TokenExpiredError') {
      apiError = handleJWTError(error);
    } else if (error.name === 'ValidationError' || error.isJoi) {
      apiError = handleValidationError(error);
    } else if (error.type === 'entity.parse.failed') {
      apiError = new ApiError(400, 'Invalid JSON format', 'INVALID_JSON');
    } else if (error.code === 'LIMIT_FILE_SIZE') {
      apiError = new ApiError(413, 'File too large', 'FILE_TOO_LARGE');
    } else {
      // Unknown error
      console.error('[ERROR] Unhandled error:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      apiError = new ApiError(
        500,
        config.server.isDevelopment ? error.message : 'Internal server error',
        'INTERNAL_ERROR'
      );
    }

    // Log the error
    logError(apiError, req);

    // Send error response
    sendErrorResponse(apiError, req, res);
  } catch (handlerError) {
    // Fallback error handling to prevent infinite loops
    console.error('[ERROR] Error in error handler:', handlerError);
    
    const fallbackError = {
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
        timestamp: new Date().toISOString(),
        path: req.originalUrl,
        method: req.method
      }
    };
    
    res.status(500).json(fallbackError);
  }
}

/**
 * 404 Not Found handler
 */
function notFoundHandler(req, res, next) {
  const error = new ApiError(
    404,
    `Route ${req.method} ${req.originalUrl} not found`,
    'ROUTE_NOT_FOUND'
  );
  next(error);
}

/**
 * Async error wrapper
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validation error handler
 */
function handleValidationErrors(req, res, next) {
  // This can be used with express-validator
  const errors = req.validationErrors?.() || [];
  
  if (errors.length > 0) {
    const error = new ApiError(
      400,
      'Validation failed',
      'VALIDATION_ERROR',
      { errors: errors.map(err => err.msg) }
    );
    return next(error);
  }
  
  next();
}

/**
 * Rate limit error handler
 */
function rateLimitHandler(req, res, next) {
  const error = new ApiError(
    429,
    'Too many requests, please try again later',
    'RATE_LIMIT_EXCEEDED'
  );
  next(error);
}

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  handleValidationErrors,
  rateLimitHandler,
  CustomError,
  ApiError
};