const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getPrismaClient } = require('../config/database');
const config = require('../config/environment');
const { redisUtils, cacheKeys } = require('../config/redis');
const { ApiError } = require('../utils/apiError');
const emailService = require('../services/emailService');
const { profile } = require('console');

const prisma = getPrismaClient();

/**
 * Authentication Service
 * Handles all authentication business logic
 */
class AuthService {
  /**
   * Hash password
   */
  async hashPassword(password) {
    return await bcrypt.hash(password, config.security.bcryptRounds);
  }

  /**
   * Verify password
   */
  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  /**
   * Generate JWT tokens
   */
  generateTokens(payload) {
    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    });
    
    const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn
    });
    
    return {
      accessToken,
      refreshToken,
      expiresIn: config.jwt.expiresIn,
      refreshExpiresIn: config.jwt.refreshExpiresIn
    };
  }

  /**
   * Generate OTP code
   */
  generateOTP() {
    return crypto.randomInt(1000, 9999).toString();
  }

  /**
   * Store user session
   */
  async storeUserSession(userId, refreshToken, deviceInfo, ipAddress) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
    
    await prisma.userSession.create({
      data: {
        userId,
        refreshToken,
        deviceInfo: deviceInfo ? JSON.stringify(deviceInfo) : null,
        ipAddress,
        expiresAt
      }
    });
  }

  /**
   * Register new user
   */
  async register(userData, ipAddress) {
    const { email, phone, password, firstName, lastName, accountType, dateOfBirth, gender, parentId } = userData;
    
    //return all values
    console.log('register', email, phone);

    // Validate required fields
    if (!email && !phone) {
      throw new ApiError(400, 'Either email or phone is required');
    }
    
    if (!password || !firstName || !lastName) {
      throw new ApiError(400, 'Password, first name, and last name are required');
    }
    
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          email ? { email } : {},
          phone ? { phone } : {}
        ].filter(condition => Object.keys(condition).length > 0)
      }
    });
    
    if (existingUser) {
      if (existingUser.email === email) {
        throw new ApiError(409, 'Email already exists');
      }
      if (existingUser.phone === phone) {
        throw new ApiError(409, 'Phone number already exists');
      }
    }
    
    // Hash password
    const passwordHash = await this.hashPassword(password);
    
    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        phone,
        passwordHash,
        firstName,
        lastName,
        accountType: accountType || 'INDIVIDUAL',
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender: gender || 'MALE',
        parentId
      }
    });
    
    // Generate tokens
    const payload = {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      firstName: user.firstName,
      lastName: user.lastName,
      accountType: user.accountType,
      isVerified: user.isVerified
    };
    
    const tokens = this.generateTokens(payload);
    
    // Store session
    await this.storeUserSession(user.id, tokens.refreshToken, null, ipAddress);
    
    // Send verification OTP if email is provided
    if (user.email && config.features.enableEmailVerification) {
      await this.sendVerificationOTP(user.id);
    }
    
    // Cache user data
    await redisUtils.set(
      cacheKeys.user(user.id),
      {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType,
        isVerified: user.isVerified
      },
      3600 // 1 hour
    );
    
    console.log('[AUTH] User registered', user.id, {
      email: user.email,
      phone: user.phone,
      accountType: user.accountType
    });
    
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        profilePicture: user.profilePicture
      },
      tokens,
      requiresVerification: !user.isVerified
    };
  }

  /**
   * Login user
   */
  async login(loginData, ipAddress) {
    const { email, password, deviceInfo } = loginData;
    
    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }
    
    // Find user by email or phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { phone: email } // Allow login with phone number in email field
        ],
        isActive: true
      }
    });
    
    if (!user) {
      throw new ApiError(401, 'Invalid credentials');
    }
    
    // Verify password
    const isPasswordValid = await this.verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid credentials');
    }
    
    // Generate tokens
    const payload = {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      firstName: user.firstName,
      lastName: user.lastName,
      accountType: user.accountType,
      isVerified: user.isVerified
    };
    
    const tokens = this.generateTokens(payload);
    
    // Store session
    await this.storeUserSession(user.id, tokens.refreshToken, deviceInfo, ipAddress);
    
    // Cache user data
    await redisUtils.set(
      cacheKeys.user(user.id),
      {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType,
        isVerified: user.isVerified
      },
      3600 // 1 hour
    );
    
    console.log('[AUTH] User logged in', user.id, {
      accountType: user.accountType,
      isVerified: user.isVerified
    });
    
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        profilePicture: user.profilePicture
      },
      tokens,
      requiresVerification: !user.isVerified
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
      
      // Find session
      const session = await prisma.userSession.findFirst({
        where: {
          refreshToken,
          expiresAt: {
            gt: new Date()
          }
        },
        include: {
          user: true
        }
      });
      
      if (!session) {
        throw new ApiError(401, 'Invalid refresh token');
      }
      
      // Generate new tokens
      const payload = {
        userId: session.user.id,
        email: session.user.email,
        phone: session.user.phone,
        firstName: session.user.firstName,
        lastName: session.user.lastName,
        accountType: session.user.accountType,
        isVerified: session.user.isVerified
      };
      
      const tokens = this.generateTokens(payload);
      
      // Update session with new refresh token
      await prisma.userSession.update({
        where: { id: session.id },
        data: { refreshToken: tokens.refreshToken }
      });
      
      console.log('[AUTH] Token refreshed', session.user.id);
      
      return tokens;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(401, 'Invalid refresh token');
      }
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(userId, refreshToken, accessToken) {
    try {
      // Remove session from database
      if (refreshToken) {
        await prisma.userSession.deleteMany({
          where: {
            userId,
            refreshToken
          }
        });
      }
      
      // Blacklist access token
      if (accessToken) {
        const decoded = jwt.decode(accessToken);
        const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);
        if (expiresIn > 0) {
          await redisUtils.set(cacheKeys.blacklist(accessToken), 'true', expiresIn);
        }
      }
      
      // Clear user cache
      await redisUtils.delete(cacheKeys.user(userId));
      
      console.log('[AUTH] User logged out', userId);
    } catch (error) {
      console.error('[ERROR] Logout failed:', error);
      throw error;
    }
  }

  /**
   * Send verification OTP
   */
  async sendVerificationOTP(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });
      
      if (!user) {
        throw new ApiError(404, 'User not found');
      }
      
      if (user.isVerified) {
        throw new ApiError(400, 'User is already verified');
      }
      
      // Generate OTP
      const otpCode = this.generateOTP();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes
      
      // Store OTP
      await prisma.otpVerification.create({
        data: {
          userId,
          otpCode,
          otpType: 'REGISTRATION',
          expiresAt
        }
      });
      
      // Send OTP via email
      if (user.email) {
        await emailService.sendVerificationOTP(user.email, otpCode, user.firstName);
      }
      
      console.log('[AUTH] Verification OTP sent', userId, { method: user.email ? 'email' : 'phone' });
    } catch (error) {
      console.error('[ERROR] Send verification OTP failed:', error);
      throw error;
    }
  }

  /**
   * Verify OTP
   */
  async verifyOTP(userId, otpCode, otpType) {
    try {
      const otp = await prisma.otpVerification.findFirst({
        where: {
          userId,
          otpCode,
          otpType,
          isUsed: false,
          expiresAt: {
            gt: new Date()
          }
        }
      });
      
      if (!otp) {
        throw new ApiError(400, 'Invalid or expired OTP');
      }
      
      // Mark OTP as used
      await prisma.otpVerification.update({
        where: { id: otp.id },
        data: { isUsed: true }
      });
      
      // If registration OTP, mark user as verified
      if (otpType === 'REGISTRATION') {
        await prisma.user.update({
          where: { id: userId },
          data: { isVerified: true }
        });
        
        // Clear user cache to refresh verification status
        await redisUtils.delete(cacheKeys.user(userId));
      }
      
      console.log('[AUTH] OTP verified', userId, { otpType });
    } catch (error) {
      console.error('[ERROR] OTP verification failed:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    // Try cache first
    const cachedUser = await redisUtils.get(cacheKeys.user(userId));
    if (cachedUser) {
      return cachedUser;
    }
    
    // Get from database
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        accountType: true,
        isVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    });
    
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    
    // Cache user data
    await redisUtils.set(cacheKeys.user(userId), user, 3600);
    
    return user;
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(identifier) {
    try {
      // Find user by email or phone
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { email: identifier },
            { phone: identifier }
          ],
          isActive: true
        }
      });

      if (!user) {
        // Don't reveal if user exists or not for security
        console.log(`[AUTH] Password reset requested for non-existent user: ${identifier}`);
        return; // Return success even if user doesn't exist
      }

      // Generate OTP
      const otpCode = this.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Store OTP in database
      await prisma.otpVerification.create({
        data: {
          userId: user.id,
          otpCode,
          otpType: 'PASSWORD_RESET',
          expiresAt,
          isUsed: false
        }
      });

      // Send password reset email
      if (user.email) {
        await emailService.sendPasswordResetOTP(
          user.email,
          otpCode,
          user.firstName
        );
        console.log(`[AUTH] Password reset OTP sent to email: ${user.id}`);
      }

      // Store in Redis for additional security (optional)
      const cacheKey = `password_reset:${user.id}`;
      await redisUtils.setWithExpiry(cacheKey, {
        otpCode,
        attempts: 0,
        requestedAt: new Date().toISOString()
      }, 600); // 10 minutes

      console.log(`[AUTH] Password reset requested: ${user.id}`);
    } catch (error) {
      console.error('[AUTH] Error in requestPasswordReset:', error);
      throw new ApiError(500, 'Failed to process password reset request');
    }
  }

  /**
   * Verify OTP for password reset and provide JWT token
   */
  async resetPasswordOTPVerify(identifier, otpCode) {
    try {
      // Find user by email or phone
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { email: identifier },
            { phone: identifier }
          ],
          isActive: true
        }
      });

      if (!user) {
        throw new ApiError(404, 'User not found');
      }

      // Verify OTP
      const otpRecord = await prisma.otpVerification.findFirst({
        where: {
          userId: user.id,
          otpCode,
          otpType: 'PASSWORD_RESET',
          isUsed: false,
          expiresAt: {
            gt: new Date()
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      if (!otpRecord) {
        throw new ApiError(400, 'Invalid or expired OTP code');
      }

      // Check Redis for additional security
      const cacheKey = `password_reset:${user.id}`;
      const cachedData = await redisUtils.get(cacheKey);
      
      if (cachedData) {
        if (cachedData.attempts >= 3) {
          throw new ApiError(429, 'Too many failed attempts. Please request a new password reset.');
        }
        
        if (cachedData.otpCode !== otpCode) {
          // Increment failed attempts
          await redisUtils.setWithExpiry(cacheKey, {
            ...cachedData,
            attempts: cachedData.attempts + 1
          }, 600);
          throw new ApiError(400, 'Invalid OTP code');
        }
      }

      // Generate a temporary JWT token for password reset (valid for 15 minutes)
      const resetToken = jwt.sign(
        { 
          userId: user.id, 
          type: 'password_reset',
          otpId: otpRecord.id 
        }, 
        config.jwt.secret, 
        { expiresIn: '15m' }
      );

      // Mark OTP as used
      await prisma.otpVerification.update({
        where: { id: otpRecord.id },
        data: { isUsed: true }
      });

      // Clear Redis cache
      await redisUtils.delete(cacheKey);

      console.log(`[AUTH] Password reset OTP verified: ${user.id}`);

      return {
        message: 'OTP verified successfully',
        resetToken,
        expiresIn: '15m'
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[AUTH] Error in resetPasswordOTPVerify:', error);
      throw new ApiError(500, 'Failed to verify OTP');
    }
  }

  /**
   * Reset password using JWT token
   */
  async resetPassword(resetToken, newPassword) {
    try {
      // Verify and decode the reset token
      let decoded;
      try {
        decoded = jwt.verify(resetToken, config.jwt.secret);
      } catch (jwtError) {
        throw new ApiError(400, 'Invalid or expired reset token');
      }

      // Validate token type
      if (decoded.type !== 'password_reset') {
        throw new ApiError(400, 'Invalid token type');
      }

      // Find user
      const user = await prisma.user.findFirst({
        where: {
          id: decoded.userId,
          isActive: true
        }
      });

      if (!user) {
        throw new ApiError(404, 'User not found');
      }

      // Validate new password
      if (!newPassword || newPassword.length < 8) {
        throw new ApiError(400, 'Password must be at least 8 characters long');
      }

      // Hash new password
      const hashedPassword = await this.hashPassword(newPassword);

      // Update password
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: hashedPassword,
          updatedAt: new Date()
        }
      });

      // Invalidate all existing sessions for security
      await prisma.userSession.updateMany({
        where: { userId: user.id },
        data: { isActive: false }
      });

      // Clear Redis cache
      await redisUtils.delete(`user:${user.id}`);

      console.log(`[AUTH] Password reset successful: ${user.id}`);

      return {
        message: 'Password reset successful. Please login with your new password.'
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[AUTH] Error in resetPassword:', error);
      throw new ApiError(500, 'Failed to reset password');
    }
  }



  /**
   * Change password
   */
  async changePassword(userId, currentPassword, newPassword) {
    // Implementation for password change
    // This is a simplified version
    throw new ApiError(501, 'Password change not implemented yet');
  }

  /**
   * Google authentication with Firebase
   */
  async googleAuth(idToken, ipAddress, deviceInfo) {
    try {
      // Verify Firebase ID token
      const decodedToken = await firebaseService.verifyIdToken(idToken);
      
      if (!decodedToken) {
        throw new ApiError(401, 'Invalid Google token');
      }

      const { uid, email, name, picture, email_verified } = decodedToken;
      
      if (!email) {
        throw new ApiError(400, 'Email is required for Google authentication');
      }

      // Check if user already exists
      let user = await prisma.user.findUnique({
        where: { email }
      });

      if (user) {
        // Update user info if needed
        if (!user.isVerified && email_verified) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: {
              isVerified: true,
              profilePicture: picture || user.profilePicture,
              updatedAt: new Date()
            }
          });
        }
      } else {
        // Create new user
        const nameParts = name ? name.split(' ') : ['', ''];
        const firstName = nameParts[0] || 'User';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        user = await prisma.user.create({
          data: {
            email,
            firstName,
            lastName,
            profilePicture: picture,
            isVerified: email_verified || false,
            passwordHash: '', // No password for Google users
            accountType: 'INDIVIDUAL'
          }
        });
      }

      // Generate tokens
      const payload = {
        userId: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        accountType: user.accountType,
        isVerified: user.isVerified
      };

      const tokens = this.generateTokens(payload);

      // Store session
      await this.storeUserSession(user.id, tokens.refreshToken, deviceInfo, ipAddress);

      // Cache user data
      await redisUtils.set(
        cacheKeys.user(user.id),
        {
          id: user.id,
          email: user.email,
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName,
          accountType: user.accountType,
          isVerified: user.isVerified
        },
        3600 // 1 hour
      );

      console.log('[AUTH] Google authentication successful', user.id, {
        email: user.email,
        accountType: user.accountType,
        isNewUser: !user.createdAt || (new Date() - user.createdAt) < 60000 // Created within last minute
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName,
          accountType: user.accountType,
          isVerified: user.isVerified,
          profilePicture: user.profilePicture,
          createdAt: user.createdAt
        },
        tokens,
        requiresVerification: false // Google users are typically pre-verified
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[AUTH] Error in Google authentication:', error);
      throw new ApiError(500, 'Google authentication failed');
    }
  }

  /**
   * Apple authentication (placeholder for future implementation)
   */
  async appleAuth(identityToken, ipAddress, deviceInfo) {
    try {
      // TODO: Implement Apple Sign-In verification
      // This would require Apple's public keys and JWT verification
      throw new ApiError(501, 'Apple authentication not implemented yet');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      console.error('[AUTH] Error in Apple authentication:', error);
      throw new ApiError(500, 'Apple authentication failed');
    }
  }

  // Controller methods for HTTP request handling
  /**
   * Controller method for user registration
   */
  async registerController(req, res, next) {
    try {
      const result = await this.register(req.body, req.ip);
      
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Controller method for user login
   */
  async loginController(req, res, next) {
    try {
      const result = await this.login(req.body, req.ip);
      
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
   * Controller method for requesting password reset
   */
  async requestPasswordResetController(req, res, next) {
    try {
      const { email } = req.body;
      
      if (!email) {
        throw new ApiError(400, 'Email is required');
      }

      await this.requestPasswordReset(email);
      
      res.json({
        success: true,
        message: 'If an account with this email exists, a password reset OTP has been sent.'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Controller method for password reset OTP verification
   */
  async resetPasswordOTPVerifyController(req, res, next) {
    try {
      const { identifier, otpCode } = req.body;
      
      if (!identifier || !otpCode) {
        throw new ApiError(400, 'Identifier and OTP code are required');
      }

      const result = await this.resetPasswordOTPVerify(identifier, otpCode);
      
      res.json({
        success: true,
        message: 'OTP verified successfully. Use the token to reset your password.',
        data: {
          resetToken: result.resetToken,
          expiresIn: '15 minutes'
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Controller method for password reset with JWT token
   */
  async resetPasswordController(req, res, next) {
    try {
      const { resetToken, newPassword } = req.body;
      
      if (!resetToken || !newPassword) {
        throw new ApiError(400, 'Reset token and new password are required');
      }

      await this.resetPassword(resetToken, newPassword);
      
      res.json({
        success: true,
        message: 'Password reset successfully. Please login with your new password.'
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
}

const authServiceInstance = new AuthService();

// Bind controller methods to ensure 'this' context is preserved
authServiceInstance.requestPasswordResetController = authServiceInstance.requestPasswordResetController.bind(authServiceInstance);
authServiceInstance.resetPasswordOTPVerifyController = authServiceInstance.resetPasswordOTPVerifyController.bind(authServiceInstance);
authServiceInstance.resetPasswordController = authServiceInstance.resetPasswordController.bind(authServiceInstance);

module.exports = authServiceInstance;