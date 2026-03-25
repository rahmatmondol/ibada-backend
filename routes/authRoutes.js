const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authenticateToken, optionalAuth, requireVerification, sensitiveOperationLogger } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateRegistration, validateLogin, validateOTP, validateRequestPasswordReset, validatePasswordReset, validateGoogleAuth, validateAppleAuth } = require('../utils/validation');

const router = express.Router();

// Rate limiting for authentication endpoints
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per windowMs (increased from 50)
  message: {
    error: 'Too many authentication attempts, please try again later.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiting for sensitive operations
const sensitiveRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs (increased from 3)
  message: {
    error: 'Too many sensitive operation attempts, please try again later.',
    code: 'SENSITIVE_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', 
  authRateLimit,
  validateRegistration,
  asyncHandler(authController.register)
);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', 
  authRateLimit,
  validateLogin,
  asyncHandler(authController.login)
);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', 
  authRateLimit,
  asyncHandler(authController.refreshToken)
);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', 
  authenticateToken,
  asyncHandler(authController.logout)
);

/**
 * @route   POST /api/v1/auth/send-verification
 * @desc    Send verification OTP
 * @access  Private
 */
router.post('/send-verification', 
  authenticateToken,
  sensitiveRateLimit,
  sensitiveOperationLogger,
  asyncHandler(authController.sendVerificationOTP)
);

/**
 * @route   POST /api/v1/auth/verify-otp
 * @desc    Verify OTP
 * @access  Private
 */
router.post('/verify-otp', 
  authenticateToken,
  validateOTP,
  sensitiveOperationLogger,
  asyncHandler(authController.verifyOTP)
);

/**
 * @route   POST /api/v1/auth/request-password-reset
 * @desc    Request password reset
 * @access  Public
 */
router.post('/request-password-reset', 
  sensitiveRateLimit,
  validateRequestPasswordReset,
  sensitiveOperationLogger,
  asyncHandler(authController.requestPasswordResetController)
);

/**
 * @route   POST /api/v1/auth/reset-otp-verify
 * @desc    Verify OTP for password reset and get JWT token
 * @access  Public
 */
router.post('/reset-otp-verify', 
  sensitiveRateLimit,
  validateOTP,
  sensitiveOperationLogger,
  asyncHandler(authController.resetPasswordOTPVerifyController)
);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset password with JWT token
 * @access  Public
 */
router.post('/reset-password', 
  sensitiveRateLimit,
  validatePasswordReset,
  sensitiveOperationLogger,
  asyncHandler(authController.resetPasswordController)
);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    Change password (authenticated user)
 * @access  Private
 */
router.post('/change-password', 
  authenticateToken,
  requireVerification,
  sensitiveRateLimit,
  sensitiveOperationLogger,
  asyncHandler(authController.changePassword)
);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', 
  authenticateToken,
  asyncHandler(authController.getCurrentUser)
);

/**
 * @route   GET /api/v1/auth/status
 * @desc    Check authentication status
 * @access  Public/Private
 */
router.get('/status', 
  optionalAuth,
  asyncHandler(authController.checkAuthStatus)
);

/**
 * @route   GET /api/v1/auth/validate
 * @desc    Validate token
 * @access  Private
 */
router.get('/validate', 
  authenticateToken,
  asyncHandler(authController.validateToken)
);

/**
 * @route   POST /api/v1/auth/google
 * @desc    Google authentication
 * @access  Public
 */
router.post('/google', 
  authRateLimit,
  validateGoogleAuth,
  asyncHandler(authController.googleAuth)
);

/**
 * @route   POST /api/v1/auth/apple
 * @desc    Apple authentication
 * @access  Public
 */
router.post('/apple', 
  authRateLimit,
  validateAppleAuth,
  asyncHandler(authController.appleAuth)
);

/**
 * @route   GET /api/v1/auth/firebase-config
 * @desc    Get Firebase client configuration
 * @access  Public
 */
router.get('/firebase-config', 
  asyncHandler(authController.getFirebaseConfig)
);

module.exports = router;