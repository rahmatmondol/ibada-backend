const winston = require('winston');
const config = require('../config/environment');
const { v4: uuidv4 } = require('uuid');

/**
 * Create Winston logger instance
 */
const logger = winston.createLogger({
  level: config.logging.level,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'ibadah-api' },
  transports: [
    // Write all logs with importance level of 'error' or less to error.log
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Write all logs to combined.log
    new winston.transports.File({ 
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ]
});

// Add console transport in development
if (config.server.isDevelopment) {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

/**
 * Request logging middleware
 */
function requestLogger(req, res, next) {
  // Generate correlation ID for request tracking
  req.correlationId = uuidv4();
  
  // Start time for response time calculation
  const startTime = Date.now();
  
  // Log request details
  const requestInfo = {
    correlationId: req.correlationId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    timestamp: new Date().toISOString()
  };
  
  // Log request body in development (excluding sensitive data)
  if (config.server.isDevelopment && req.body) {
    const sanitizedBody = { ...req.body };
    // Remove sensitive fields
    delete sanitizedBody.password;
    delete sanitizedBody.currentPassword;
    delete sanitizedBody.newPassword;
    delete sanitizedBody.confirmPassword;
    requestInfo.body = sanitizedBody;
  }
  
  console.log('[INFO] Incoming request:', requestInfo);
  
  // Override res.json to log response
  const originalJson = res.json;
  res.json = function(data) {
    const responseTime = Date.now() - startTime;
    
    const responseInfo = {
      correlationId: req.correlationId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      timestamp: new Date().toISOString()
    };
    
    // Log response data in development (excluding sensitive data)
    if (config.server.isDevelopment && data) {
      const sanitizedData = JSON.parse(JSON.stringify(data));
      // Remove sensitive fields from response
      if (sanitizedData.data?.tokens) {
        sanitizedData.data.tokens = '[REDACTED]';
      }
      if (sanitizedData.data?.accessToken) {
        sanitizedData.data.accessToken = '[REDACTED]';
      }
      if (sanitizedData.data?.refreshToken) {
        sanitizedData.data.refreshToken = '[REDACTED]';
      }
      responseInfo.response = sanitizedData;
    }
    
    // Log based on status code
    if (res.statusCode >= 400) {
      console.error('[ERROR] Request failed:', responseInfo);
    } else {
      console.log('[INFO] Request completed:', responseInfo);
    }
    
    return originalJson.call(this, data);
  };
  
  next();
}

/**
 * Security logging middleware
 */
function securityLogger(req, res, next) {
  // Log security-related events
  const securityEvents = {
    '/api/v1/auth/login': 'LOGIN_ATTEMPT',
    '/api/v1/auth/register': 'REGISTRATION_ATTEMPT',
    '/api/v1/auth/refresh': 'TOKEN_REFRESH_ATTEMPT',
    '/api/v1/auth/logout': 'LOGOUT_ATTEMPT',
    '/api/v1/auth/reset-password': 'PASSWORD_RESET_ATTEMPT'
  };
  
  const eventType = securityEvents[req.path];
  
  if (eventType) {
    const securityInfo = {
      event: eventType,
      correlationId: req.correlationId,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString(),
      userId: req.user?.id
    };
    
    console.log('[SECURITY] Security event:', securityInfo);
    
    // Log to security log file
    logger.info('Security event', securityInfo);
  }
  
  next();
}

/**
 * Error logging function
 */
function logError(error, context = {}) {
  const errorInfo = {
    message: error.message,
    stack: error.stack,
    name: error.name,
    code: error.code,
    statusCode: error.statusCode,
    timestamp: new Date().toISOString(),
    ...context
  };
  
  console.error('[ERROR] Application error:', errorInfo);
  logger.error('Application error', errorInfo);
}

/**
 * Authentication logging function
 */
function logAuth(message, userId, details = {}) {
  const authInfo = {
    message,
    userId,
    timestamp: new Date().toISOString(),
    ...details
  };
  
  console.log('[AUTH]', authInfo);
  logger.info('Authentication event', authInfo);
}

/**
 * Database logging function
 */
function logDatabase(operation, details = {}) {
  const dbInfo = {
    operation,
    timestamp: new Date().toISOString(),
    ...details
  };
  
  console.log('[DATABASE]', dbInfo);
  logger.info('Database operation', dbInfo);
}

/**
 * Performance logging function
 */
function logPerformance(operation, duration, details = {}) {
  const perfInfo = {
    operation,
    duration: `${duration}ms`,
    timestamp: new Date().toISOString(),
    ...details
  };
  
  if (duration > 1000) {
    console.warn('[PERFORMANCE] Slow operation:', perfInfo);
    logger.warn('Slow operation', perfInfo);
  } else {
    console.log('[PERFORMANCE]', perfInfo);
    logger.info('Performance metric', perfInfo);
  }
}

/**
 * Create logs directory if it doesn't exist
 */
function ensureLogsDirectory() {
  const fs = require('fs');
  const path = require('path');
  
  const logsDir = path.join(process.cwd(), 'logs');
  
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
    console.log('[INFO] Created logs directory:', logsDir);
  }
}

// Ensure logs directory exists
ensureLogsDirectory();

module.exports = {
  logger,
  requestLogger,
  securityLogger,
  logError,
  logAuth,
  logDatabase,
  logPerformance
};

// Export the request logger as default
module.exports = requestLogger;
module.exports.logger = logger;
module.exports.securityLogger = securityLogger;
module.exports.logError = logError;
module.exports.logAuth = logAuth;
module.exports.logDatabase = logDatabase;
module.exports.logPerformance = logPerformance;