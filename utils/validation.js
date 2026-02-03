const { ApiError, ErrorCodes } = require('./apiError');

/**
 * Validation utility functions
 */

/**
 * Validate email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format
 */
function isValidPhone(phone) {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/**
 * Validate password strength
 */
function isValidPassword(password) {
  return password.length >= 4;
}

/**
 * Validate OTP format
 */
function isValidOTP(otp) {
  const otpRegex = /^\d{4}$/;
  return otpRegex.test(otp);
}

/**
 * Validate name format
 */
function isValidName(name) {
  // Allow letters, spaces, hyphens, and apostrophes
  const nameRegex = /^[a-zA-Z\s'-]{2,50}$/;
  return nameRegex.test(name);
}

/**
 * Validate account type
 */
function isValidAccountType(accountType) {
  const validTypes = ['INDIVIDUAL', 'PARENTS', 'CHILD'];
  return validTypes.includes(accountType);
}

/**
 * Validate gender
 */
function isValidGender(gender) {
  const validGenders = ['MALE', 'FEMALE'];
  return validGenders.includes(gender);
}

/**
 * Registration validation middleware
 */
function validateRegistration(req, res, next) {
  const { email, phone, password, firstName, lastName, accountType, gender } = req.body;
  const errors = [];
  
  // Check if either email or phone is provided
  if (!email && !phone) {
    errors.push('Either email or phone number is required');
  }
  
  // Validate email if provided
  if (email && !isValidEmail(email)) {
    errors.push('Invalid email format');
  }
  
  // Validate phone if provided
  if (phone && !isValidPhone(phone)) {
    errors.push('Invalid phone number format');
  }
  
  // Validate required fields
  if (!password) {
    errors.push('Password is required');
  } else if (!isValidPassword(password)) {
    errors.push('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number');
  }
  
  if (!firstName) {
    errors.push('First name is required');
  } else if (!isValidName(firstName)) {
    errors.push('Invalid first name format');
  }
  
  if (!lastName) {
    errors.push('Last name is required');
  } else if (!isValidName(lastName)) {
    errors.push('Invalid last name format');
  }
  
  // Validate optional fields
  if (accountType && !isValidAccountType(accountType)) {
    errors.push('Invalid account type');
  }
  
  if (gender && !isValidGender(gender)) {
    errors.push('Invalid gender');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Login validation middleware
 */
function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];
  
  if (!email) {
    errors.push('Email or phone number is required');
  }
  
  if (!password) {
    errors.push('Password is required');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * OTP validation middleware
 */
function validateOTP(req, res, next) {
  const { otpCode, otpType } = req.body;
  const errors = [];
  
  if (!otpCode) {
    errors.push('OTP code is required');
  } else if (!isValidOTP(otpCode)) {
    errors.push('OTP must be a 4-digit number');
  }
  
  if (otpType) {
    const validOtpTypes = ['REGISTRATION', 'LOGIN', 'PASSWORD_RESET'];
    if (!validOtpTypes.includes(otpType)) {
      errors.push('Invalid OTP type');
    }
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Request password reset validation middleware
 */
function validateRequestPasswordReset(req, res, next) {
  const { email } = req.body;
  const errors = [];
  
  if (!email) {
    errors.push('Email is required');
  } else if (!isValidEmail(email)) {
    errors.push('Invalid email format');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Password reset validation middleware
 */
function validatePasswordReset(req, res, next) {
  const { resetToken, newPassword } = req.body;
  const errors = [];
  
  if (!resetToken) {
    errors.push('Reset token is required');
  }
  
  if (!newPassword) {
    errors.push('New password is required');
  } else if (!isValidPassword(newPassword)) {
    errors.push('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Change password validation middleware
 */
function validateChangePassword(req, res, next) {
  const { currentPassword, newPassword } = req.body;
  const errors = [];
  
  if (!currentPassword) {
    errors.push('Current password is required');
  }
  
  if (!newPassword) {
    errors.push('New password is required');
  } else if (!isValidPassword(newPassword)) {
    errors.push('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number');
  }
  
  if (currentPassword === newPassword) {
    errors.push('New password must be different from current password');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Profile update validation middleware
 */
function validateProfileUpdate(req, res, next) {
  const { firstName, lastName, dateOfBirth, gender, locationCity, locationCountry, timezone } = req.body;
  const errors = [];
  
  if (firstName !== undefined && !isValidName(firstName)) {
    errors.push('First name must be 2-50 characters and contain only letters, spaces, hyphens, and apostrophes');
  }
  
  if (lastName !== undefined && !isValidName(lastName)) {
    errors.push('Last name must be 2-50 characters and contain only letters, spaces, hyphens, and apostrophes');
  }
  
  if (dateOfBirth !== undefined) {
    const birthDate = new Date(dateOfBirth);
    if (isNaN(birthDate.getTime()) || birthDate > new Date()) {
      errors.push('Invalid date of birth');
    }
  }
  
  if (gender !== undefined && !isValidGender(gender)) {
    errors.push('Gender must be either MALE or FEMALE');
  }
  
  if (locationCity !== undefined && locationCity.length > 100) {
    errors.push('Location city must be less than 100 characters');
  }
  
  if (locationCountry !== undefined && locationCountry.length > 100) {
    errors.push('Location country must be less than 100 characters');
  }
  
  if (timezone !== undefined && timezone.length > 50) {
    errors.push('Timezone must be less than 50 characters');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Child account creation validation middleware
 */
function validateChildCreation(req, res, next) {
  const { firstName, lastName, email, phone, dateOfBirth, gender } = req.body;
  const errors = [];
  
  if (!firstName || !isValidName(firstName)) {
    errors.push('Valid first name is required (2-50 characters)');
  }
  
  if (!lastName || !isValidName(lastName)) {
    errors.push('Valid last name is required (2-50 characters)');
  }
  
  if (email && !isValidEmail(email)) {
    errors.push('Invalid email format');
  }
  
  if (phone && !isValidPhone(phone)) {
    errors.push('Invalid phone number format');
  }
  
  if (dateOfBirth) {
    const birthDate = new Date(dateOfBirth);
    if (isNaN(birthDate.getTime()) || birthDate > new Date()) {
      errors.push('Invalid date of birth');
    }
    
    // Check if child is not too old (e.g., under 18)
    const age = Math.floor((new Date() - birthDate) / (365.25 * 24 * 60 * 60 * 1000));
    if (age >= 18) {
      errors.push('Child must be under 18 years old');
    }
  }
  
  if (gender && !isValidGender(gender)) {
    errors.push('Gender must be either MALE or FEMALE');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * User settings validation middleware
 */
function validateUserSettings(req, res, next) {
  const { 
    prayerReminders, 
    communityNotifications, 
    systemNotifications, 
    pushNotifications, 
    emailNotifications, 
    reminderMinutesBefore 
  } = req.body;
  const errors = [];
  
  // All boolean fields
  const booleanFields = [
    'prayerReminders', 
    'communityNotifications', 
    'systemNotifications', 
    'pushNotifications', 
    'emailNotifications'
  ];
  
  booleanFields.forEach(field => {
    if (req.body[field] !== undefined && typeof req.body[field] !== 'boolean') {
      errors.push(`${field} must be a boolean value`);
    }
  });
  
  if (reminderMinutesBefore !== undefined) {
    const minutes = parseInt(reminderMinutesBefore);
    if (isNaN(minutes) || minutes < 0 || minutes > 60) {
      errors.push('Reminder minutes before must be a number between 0 and 60');
    }
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Search validation middleware
 */
function validateSearch(req, res, next) {
  const { q: query, page, limit } = req.query;
  const errors = [];
  
  if (!query || query.trim().length < 2) {
    errors.push('Search query must be at least 2 characters');
  }
  
  if (page !== undefined) {
    const pageNum = parseInt(page);
    if (isNaN(pageNum) || pageNum < 1) {
      errors.push('Page must be a positive number');
    }
  }
  
  if (limit !== undefined) {
    const limitNum = parseInt(limit);
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      errors.push('Limit must be a number between 1 and 100');
    }
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Prayer log validation middleware
 */
function validatePrayerLog(req, res, next) {
  const { prayerName, prayerDate, prayerTime } = req.body;
  const errors = [];
  
  const validPrayerNames = ['FAJR', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA'];
  
  if (!prayerName) {
    errors.push('Prayer name is required');
  } else if (!validPrayerNames.includes(prayerName)) {
    errors.push('Invalid prayer name');
  }
  
  if (!prayerDate) {
    errors.push('Prayer date is required');
  } else if (isNaN(Date.parse(prayerDate))) {
    errors.push('Invalid prayer date format');
  }
  
  if (!prayerTime) {
    errors.push('Prayer time is required');
  } else if (isNaN(Date.parse(prayerTime))) {
    errors.push('Invalid prayer time format');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Location validation middleware
 */
function validateLocation(req, res, next) {
  const { latitude, longitude } = req.body;
  const errors = [];
  
  if (latitude === undefined || latitude === null) {
    errors.push('Latitude is required');
  } else if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
    errors.push('Latitude must be a number between -90 and 90');
  }
  
  if (longitude === undefined || longitude === null) {
    errors.push('Longitude is required');
  } else if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
    errors.push('Longitude must be a number between -180 and 180');
  }
  
  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors }));
  }
  
  next();
}

/**
 * Sanitize input by removing potentially harmful characters
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') {
    return input;
  }
  
  return input
    .trim()
    .replace(/[<>"'&]/g, '') // Remove potentially harmful characters
    .substring(0, 1000); // Limit length
}

/**
 * Sanitize object recursively
 */
function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  
  const sanitized = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

/**
 * Input sanitization middleware
 */
function sanitizeInputs(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }
  
  next();
}

/**
 * Validate preferences data
 */
function validatePreferences(req, res, next) {
  try {
    const { learningFocus, appNotification, filtering, generalSetting } = req.body;
    const errors = [];

    // Validate learningFocus if provided
    if (learningFocus !== undefined) {
      if (!Array.isArray(learningFocus)) {
        errors.push('Learning focus must be an array');
      } else {
        const validOptions = ['quran', 'shortSurahs', 'salah', 'duas'];
        const invalidOptions = learningFocus.filter(option => !validOptions.includes(option));
        if (invalidOptions.length > 0) {
          errors.push(`Invalid learning focus options: ${invalidOptions.join(', ')}`);
        }
      }
    }

    // Validate boolean fields
    if (appNotification !== undefined && typeof appNotification !== 'boolean') {
      errors.push('App notification must be a boolean');
    }
    if (filtering !== undefined && typeof filtering !== 'boolean') {
      errors.push('Filtering must be a boolean');
    }
    if (generalSetting !== undefined && typeof generalSetting !== 'boolean') {
      errors.push('General setting must be a boolean');
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate schedule data
 */
function validateSchedule(req, res, next) {
  const { scheduleType, startTime, endTime, dayOfWeek } = req.body;

  // Validate schedule type
  if (!scheduleType || !['daily', 'weekly'].includes(scheduleType)) {
    return res.status(400).json({
      success: false,
      message: 'Schedule type is required and must be either "daily" or "weekly"'
    });
  }

  // Validate start time
  if (!startTime || typeof startTime !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Start time is required and must be a string in HH:MM format'
    });
  }

  // Validate end time
  if (!endTime || typeof endTime !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'End time is required and must be a string in HH:MM format'
    });
  }

  // Validate time format (HH:MM)
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  if (!timeRegex.test(startTime)) {
    return res.status(400).json({
      success: false,
      message: 'Start time must be in HH:MM format (24-hour)'
    });
  }

  if (!timeRegex.test(endTime)) {
    return res.status(400).json({
      success: false,
      message: 'End time must be in HH:MM format (24-hour)'
    });
  }

  // Validate day of week for weekly schedules
  if (scheduleType === 'weekly') {
    if (!dayOfWeek || !Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return res.status(400).json({
        success: false,
        message: 'Day of week is required for weekly schedules and must be an integer between 0-6 (0=Sunday, 6=Saturday)'
      });
    }
  }

  next();
}

/**
 * Validate screen time settings data
 */
function validateScreenTimeSettings(req, res, next) {
  try {
    const { screenTimeEnabled, dailyLimitMinutes, reminderEnabled } = req.body;
    const errors = [];

    // Validate boolean fields
    if (screenTimeEnabled !== undefined && typeof screenTimeEnabled !== 'boolean') {
      errors.push('Screen time enabled must be a boolean');
    }
    if (reminderEnabled !== undefined && typeof reminderEnabled !== 'boolean') {
      errors.push('Reminder enabled must be a boolean');
    }

    // Validate dailyLimitMinutes
    if (dailyLimitMinutes !== undefined && dailyLimitMinutes !== null) {
      if (!Number.isInteger(dailyLimitMinutes) || dailyLimitMinutes < 1 || dailyLimitMinutes > 1440) {
        errors.push('Daily limit minutes must be an integer between 1 and 1440 (24 hours)');
      }
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate reminder preferences data
 */
function validateReminderPreferences(req, res, next) {
  try {
    const { prayerTimes, dailyAmal, learningActivities } = req.body;
    const errors = [];

    // Validate boolean fields
    if (prayerTimes !== undefined && typeof prayerTimes !== 'boolean') {
      errors.push('Prayer times must be a boolean');
    }
    if (dailyAmal !== undefined && typeof dailyAmal !== 'boolean') {
      errors.push('Daily amal must be a boolean');
    }
    if (learningActivities !== undefined && typeof learningActivities !== 'boolean') {
      errors.push('Learning activities must be a boolean');
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate Google authentication data
 */
function validateGoogleAuth(req, res, next) {
  try {
    const { idToken, deviceInfo } = req.body;
    const errors = [];

    // Validate idToken
    if (!idToken) {
      errors.push('Google ID token is required');
    } else if (typeof idToken !== 'string' || idToken.trim().length === 0) {
      errors.push('Google ID token must be a non-empty string');
    }

    // Validate deviceInfo (optional)
    if (deviceInfo !== undefined && typeof deviceInfo !== 'string') {
      errors.push('Device info must be a string');
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate Apple authentication data
 */
function validateAppleAuth(req, res, next) {
  try {
    const { identityToken, deviceInfo } = req.body;
    const errors = [];

    // Validate identityToken
    if (!identityToken) {
      errors.push('Apple identity token is required');
    } else if (typeof identityToken !== 'string' || identityToken.trim().length === 0) {
      errors.push('Apple identity token must be a non-empty string');
    }

    // Validate deviceInfo (optional)
    if (deviceInfo !== undefined && typeof deviceInfo !== 'string') {
      errors.push('Device info must be a string');
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  // Validation helpers
  isValidEmail,
  isValidPhone,
  isValidPassword,
  isValidOTP,
  isValidName,
  isValidAccountType,
  isValidGender,
  
  // Middleware validators
  validateRegistration,
  validateLogin,
  validateOTP,
  validateRequestPasswordReset,
  validatePasswordReset,
  validateChangePassword,
  validateProfileUpdate,
  validateChildCreation,
  validateUserSettings,
  validateSearch,
  validatePrayerLog,
  validateLocation,
  validatePreferences,
  validateSchedule,
  validateScreenTimeSettings,
  validateReminderPreferences,
  validateSubscription,
  validatePayment,
  validateGoogleAuth,
  validateAppleAuth,
  
  // Sanitization
  sanitizeInput,
  sanitizeObject,
  sanitizeInputs
};

/**
 * Validate subscription data
 */
function validateSubscription(req, res, next) {
  try {
    const { planId, paymentMethod, paymentToken } = req.body;
    const errors = [];

    // Validate planId
    if (!planId) {
      errors.push('Plan ID is required');
    } else {
      const validPlans = ['free', 'monthly', 'yearly', 'lifetime'];
      if (!validPlans.includes(planId)) {
        errors.push('Invalid plan ID');
      }
    }

    // Validate paymentMethod for paid plans
    if (planId && planId !== 'free') {
      if (!paymentMethod) {
        errors.push('Payment method is required for paid plans');
      } else {
        const validMethods = ['stripe', 'apple_pay', 'google_pay'];
        if (!validMethods.includes(paymentMethod)) {
          errors.push('Invalid payment method');
        }
      }

      if (!paymentToken) {
        errors.push('Payment token is required for paid plans');
      }
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate payment data
 */
function validatePayment(req, res, next) {
  try {
    const { amount, currency, paymentMethod, paymentToken } = req.body;
    const errors = [];

    // Validate amount
    if (!amount) {
      errors.push('Amount is required');
    } else if (!Number.isFinite(amount) || amount <= 0) {
      errors.push('Amount must be a positive number');
    }

    // Validate currency
    if (currency && !['USD', 'EUR', 'GBP'].includes(currency)) {
      errors.push('Invalid currency code');
    }

    // Validate paymentMethod
    if (!paymentMethod) {
      errors.push('Payment method is required');
    } else {
      const validMethods = ['stripe', 'apple_pay', 'google_pay'];
      if (!validMethods.includes(paymentMethod)) {
        errors.push('Invalid payment method');
      }
    }

    // Validate paymentToken
    if (!paymentToken) {
      errors.push('Payment token is required');
    }

    if (errors.length > 0) {
      throw new ApiError(400, 'Validation failed', ErrorCodes.VALIDATION_ERROR, { errors });
    }

    next();
  } catch (error) {
    next(error);
  }
}