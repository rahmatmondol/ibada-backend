const authService = require('../services/authService');
const { ApiError } = require('../utils/apiError');

/**
 * Authentication Controller
 * Handles all authentication-related HTTP requests
 */
class AuthController {
  /**
   * Register a new user
   */
  async register(req, res, next) {
    try {
      const userData = req.body;
      const result = await authService.register(userData, req.ip);

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please verify your account.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login user
   */
  async login(req, res, next) {
    try {
      const { email, password, deviceInfo } = req.body;
      const result = await authService.login({ email, password, deviceInfo }, req.ip);

      res.json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;
      const tokens = await authService.refreshToken(refreshToken);

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: tokens
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Logout user
   */
  async logout(req, res, next) {
    try {
      const userId = req.user.id;
      const refreshToken = req.body.refreshToken;
      const accessToken = req.headers.authorization?.replace('Bearer ', '');

      await authService.logout(userId, refreshToken, accessToken);

      res.json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Send verification OTP
   */
  async sendVerificationOTP(req, res, next) {
    try {
      const userId = req.user.id;
      await authService.sendVerificationOTP(userId);

      res.json({
        success: true,
        message: 'Verification OTP sent successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Verify OTP
   */
  async verifyOTP(req, res, next) {
    try {
      const userId = req.user.id;
      const { otpCode, otpType = 'REGISTRATION' } = req.body;

      await authService.verifyOTP(userId, otpCode, otpType);

      res.json({
        success: true,
        message: 'OTP verified successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(req, res, next) {
    try {
      const { email } = req.body;
      await authService.requestPasswordReset(email);

      res.json({
        success: true,
        message: 'Password reset OTP sent successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reset password
   */
  async resetPassword(req, res, next) {
    try {
      const { email, otpCode, newPassword } = req.body;
      await authService.resetPassword(email, otpCode, newPassword);

      res.json({
        success: true,
        message: 'Password reset successful'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Change password (authenticated user)
   */
  async changePassword(req, res, next) {
    try {
      const userId = req.user.id;
      const { currentPassword, newPassword } = req.body;

      await authService.changePassword(userId, currentPassword, newPassword);

      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user profile
   */
  async getCurrentUser(req, res, next) {
    try {
      const userId = req.user.id;
      const user = await authService.getUserById(userId);

      res.json({
        success: true,
        data: {
          user
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Check authentication status
   */
  async checkAuthStatus(req, res, next) {
    try {
      const isAuthenticated = !!req.user;

      res.json({
        success: true,
        data: {
          isAuthenticated,
          user: req.user || null
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Validate token
   */
  async validateToken(req, res, next) {
    try {
      // If we reach here, the token is valid (middleware already validated it)
      res.json({
        success: true,
        message: 'Token is valid',
        data: {
          user: req.user
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Google authentication
   */
  async googleAuth(req, res, next) {
    try {
      const { idToken, deviceInfo } = req.body;
      
      if (!idToken) {
        throw new ApiError(400, 'Google ID token is required');
      }

      const result = await authService.googleAuth(idToken, req.ip, deviceInfo);

      res.json({
        success: true,
        message: 'Google authentication successful',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Apple authentication
   */
  async appleAuth(req, res, next) {
    try {
      const { identityToken, deviceInfo } = req.body;
      
      if (!identityToken) {
        throw new ApiError(400, 'Apple identity token is required');
      }

      const result = await authService.appleAuth(identityToken, req.ip, deviceInfo);

      res.json({
        success: true,
        message: 'Apple authentication successful',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * Get Firebase Client Configuration
   */
  async getFirebaseConfig(req, res, next) {
    try {
      const config = require('../config/environment');
      res.json({
        success: true,
        data: {
          apiKey: config.firebase.apiKey,
          authDomain: config.firebase.authDomain,
          projectId: config.firebase.projectId,
          storageBucket: config.firebase.storageBucket,
          messagingSenderId: config.firebase.messagingSenderId,
          appId: config.firebase.appId,
          measurementId: config.firebase.measurementId
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();