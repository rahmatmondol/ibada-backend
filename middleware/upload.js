const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { ApiError } = require('../utils/apiError');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
const profilePicturesDir = path.join(uploadsDir, 'profile-pictures');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(profilePicturesDir)) {
  fs.mkdirSync(profilePicturesDir, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, profilePicturesDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: userId_timestamp.extension
    const userId = req.user?.id || 'unknown';
    const timestamp = Date.now();
    const extension = path.extname(file.originalname).toLowerCase();
    const filename = `${userId}_${timestamp}${extension}`;
    cb(null, filename);
  }
});

// File filter for images only
const fileFilter = (req, file, cb) => {
  // Check if file is an image
  if (file.mimetype.startsWith('image/')) {
    // Allow common image formats
    const allowedMimes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only JPEG, PNG, GIF, and WebP images are allowed'), false);
    }
  } else {
    cb(new ApiError(400, 'Only image files are allowed'), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1 // Only one file at a time
  }
});

// Middleware for single profile picture upload
const uploadProfilePicture = upload.single('profilePicture');

// Error handling middleware for multer
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, 'File size too large. Maximum size is 5MB'));
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return next(new ApiError(400, 'Too many files. Only one file allowed'));
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(new ApiError(400, 'Unexpected file field. Use "profilePicture" field name'));
    }
    return next(new ApiError(400, `Upload error: ${error.message}`));
  }
  
  if (error instanceof ApiError) {
    return next(error);
  }
  
  next(error);
};

// Cleanup old profile pictures
const cleanupOldProfilePicture = async (userId, newFilename) => {
  try {
    const files = fs.readdirSync(profilePicturesDir);
    const userFiles = files.filter(file => 
      file.startsWith(`${userId}_`) && file !== newFilename
    );
    
    // Delete old files
    userFiles.forEach(file => {
      const filePath = path.join(profilePicturesDir, file);
      try {
        fs.unlinkSync(filePath);
        console.log(`[UPLOAD] Cleaned up old profile picture: ${file}`);
      } catch (err) {
        console.warn(`[UPLOAD] Failed to delete old file ${file}:`, err.message);
      }
    });
  } catch (error) {
    console.warn('[UPLOAD] Error during cleanup:', error.message);
  }
};

// Generate profile picture URL
const generateProfilePictureUrl = (req, filename) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/profile-pictures/${filename}`;
};

module.exports = {
  uploadProfilePicture,
  handleUploadError,
  cleanupOldProfilePicture,
  generateProfilePictureUrl
};