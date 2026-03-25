const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const { getPrismaClient } = require('../config/database');
const { redisUtils, cacheKeys } = require('../config/redis');
const { ApiError } = require('../utils/apiError');

const prisma = getPrismaClient();

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (!token) {
      return next(new ApiError(401, 'Access token required', 'TOKEN_REQUIRED'));
    }
    
    // Check if token is blacklisted
    const isBlacklisted = await redisUtils.exists(cacheKeys.blacklist(token));
    if (isBlacklisted) {
      return next(new ApiError(401, 'Token has been revoked', 'TOKEN_REVOKED'));
    }
    
    // Verify token
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Get user from cache first
    // let user = await redisUtils.get(cacheKeys.user(decoded.userId));
    let user = null;
    
    if (!user) {
      // Get user from database
      user = await prisma.user.findUnique({
        where: { 
          id: decoded.userId,
          isActive: true 
        },
        select: {
          id: true,
          email: true,
          phone: true,
          firstName: true,
          lastName: true,
          accountType: true,
          isVerified: true,
          isActive: true
        }
      });
      
      if (!user) {
        return next(new ApiError(401, 'User not found or inactive', 'USER_NOT_FOUND'));
      }
      
      // Cache user data
      // await redisUtils.set(cacheKeys.user(user.id), user, 3600); // 1 hour
    }
    
    // Attach user to request
    req.user = user;
    req.token = token;
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(new ApiError(401, 'Token expired', 'TOKEN_EXPIRED'));
    }
    
    if (error instanceof jwt.JsonWebTokenError) {
      return next(new ApiError(401, 'Invalid token', 'INVALID_TOKEN'));
    }
    
    next(error);
  }
}

/**
 * Optional authentication middleware
 * Attaches user to request if token is provided, but doesn't require it
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return next(); // No token provided, continue without user
    }
    
    // Check if token is blacklisted
    const isBlacklisted = await redisUtils.exists(cacheKeys.blacklist(token));
    if (isBlacklisted) {
      return next(); // Token revoked, continue without user
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, config.jwt.secret);
      
      // Get user from cache first
      let user = await redisUtils.get(cacheKeys.user(decoded.userId));
      
      if (!user) {
        // Get user from database
        user = await prisma.user.findUnique({
          where: { 
            id: decoded.userId,
            isActive: true 
          },
          select: {
            id: true,
            email: true,
            phone: true,
            firstName: true,
            lastName: true,
            accountType: true,
            isVerified: true,
            isActive: true
          }
        });
        
        if (user) {
          // Cache user data
          await redisUtils.set(cacheKeys.user(user.id), user, 3600);
        }
      }
      
      if (user) {
        req.user = user;
        req.token = token;
      }
    } catch (tokenError) {
      // Invalid token, continue without user
      console.warn('[WARN] Invalid optional token:', tokenError.message);
    }
    
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Role-based authorization middleware
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
    }
    
    if (!roles.includes(req.user.accountType)) {
      return next(new ApiError(403, 'Insufficient permissions', 'INSUFFICIENT_PERMISSIONS'));
    }
    
    next();
  };
}

/**
 * Verification requirement middleware
 */
function requireVerification(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }
  
  // if (!req.user.isVerified) {
  //   return next(new ApiError(403, 'Email verification required', 'VERIFICATION_REQUIRED'));
  // }
  
  next();
}

/**
 * Admin authorization middleware
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }
  
  if (req.user.accountType !== 'ADMIN') {
    return next(new ApiError(403, 'Admin access required', 'ADMIN_REQUIRED'));
  }
  
  next();
}

/**
 * Parent authorization middleware
 */
function requireParent(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }
  
  if (req.user.accountType !== 'PARENTS') {
    return next(new ApiError(403, 'Parent account required', 'PARENT_REQUIRED'));
  }
  
  next();
}

/**
 * Self or admin authorization middleware
 * Allows users to access their own resources or admins to access any
 */
function requireSelfOrAdmin(userIdParam = 'userId') {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
    }
    
    const targetUserId = req.params[userIdParam] || req.body[userIdParam];
    
    // Allow if user is accessing their own resource or if user is admin
    if (req.user.id === targetUserId || req.user.accountType === 'ADMIN') {
      return next();
    }
    
    return next(new ApiError(403, 'Access denied', 'ACCESS_DENIED'));
  };
}

/**
 * Rate limiting by user ID
 */
function rateLimitByUser(maxRequests = 500, windowMs = 900000) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next(); // Skip rate limiting for unauthenticated requests
      }
      
      const key = cacheKeys.rateLimit(req.user.id, req.route?.path || req.path);
      const current = await redisUtils.get(key) || 0;
      
      if (current >= maxRequests) {
        return next(new ApiError(429, 'Too many requests', 'RATE_LIMIT_EXCEEDED'));
      }
      
      // Increment counter
      await redisUtils.set(key, current + 1, Math.floor(windowMs / 1000));
      
      next();
    } catch (error) {
      // If Redis fails, allow the request to continue
      console.error('[ERROR] Rate limiting error:', error);
      next();
    }
  };
}

/**
 * Sensitive operation logger middleware
 */
function sensitiveOperationLogger(req, res, next) {
  if (req.user) {
    console.log('[SECURITY] Sensitive operation:', {
      userId: req.user.id,
      operation: `${req.method} ${req.path}`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });
  }
  
  next();
}

/**
 * Paid subscription requirement middleware
 */
async function requirePaidSubscription(req, res, next) {
  try {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
    }

    // Check for active paid subscription
    const activeSubscription = await prisma.userSubscription.findFirst({
      where: {
        userId: req.user.id,
        status: 'active',
        planId: { not: 'free' },
        OR: [
          { endDate: null },
          { endDate: { gt: new Date() } }
        ]
      }
    });

    if (!activeSubscription) {
      return next(new ApiError(403, 'Paid subscription required to perform this action', 'SUBSCRIPTION_REQUIRED'));
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  authenticateToken,
  optionalAuth,
  requireRole,
  requireVerification,
  requireAdmin,
  requireParent,
  requireSelfOrAdmin,
  rateLimitByUser,
  sensitiveOperationLogger,
  requirePaidSubscription
};