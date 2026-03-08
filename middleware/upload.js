const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { ApiError } = require('../utils/apiError');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
const profilePicturesDir = path.join(uploadsDir, 'profile-images');
const amolImagesDir = path.join(uploadsDir, 'amol-images');
const communityImagesDir = path.join(uploadsDir, 'community-images');
const masjidImagesDir = path.join(uploadsDir, 'masjid-images');
const masjidCoversDir = path.join(uploadsDir, 'masjid-covers');
const ayahAudioDir = path.join(uploadsDir, 'ayah-audio');
const ywtlVideosDir = path.join(uploadsDir, 'ywtl-videos');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(profilePicturesDir)) {
  fs.mkdirSync(profilePicturesDir, { recursive: true });
}

if (!fs.existsSync(amolImagesDir)) {
  fs.mkdirSync(amolImagesDir, { recursive: true });
}

if (!fs.existsSync(communityImagesDir)) {
  fs.mkdirSync(communityImagesDir, { recursive: true });
}

if (!fs.existsSync(masjidImagesDir)) {
  fs.mkdirSync(masjidImagesDir, { recursive: true });
}

if (!fs.existsSync(masjidCoversDir)) {
  fs.mkdirSync(masjidCoversDir, { recursive: true });
}

if (!fs.existsSync(ayahAudioDir)) {
  fs.mkdirSync(ayahAudioDir, { recursive: true });
}

if (!fs.existsSync(ywtlVideosDir)) {
  fs.mkdirSync(ywtlVideosDir, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Determine destination based on field name
    if (file.fieldname === 'profilePicture') {
      cb(null, profilePicturesDir);
    } else if (file.fieldname === 'image') {
      cb(null, amolImagesDir);
    } else if (file.fieldname === 'communityImage') {
      cb(null, communityImagesDir);
    } else if (file.fieldname === 'masjidImage') {
      cb(null, masjidImagesDir);
    } else if (file.fieldname === 'masjidCover') {
      cb(null, masjidCoversDir);
    } else if (file.fieldname === 'video') {
      cb(null, ywtlVideosDir);
    } else {
      cb(null, uploadsDir);
    }
  },
  filename: (req, file, cb) => {
    // Generate unique filename: userId_timestamp.extension or amol_timestamp.extension
    const userId = req.user?.id || 'unknown';
    const timestamp = Date.now();
    const extension = path.extname(file.originalname).toLowerCase();
    
    let filename;
    if (file.fieldname === 'profilePicture') {
      filename = `${userId}_${timestamp}${extension}`;
    } else if (file.fieldname === 'image') {
      filename = `amol_${timestamp}${extension}`;
    } else if (file.fieldname === 'communityImage') {
      filename = `post_${userId}_${timestamp}${extension}`;
    } else if (file.fieldname === 'masjidImage') {
      filename = `masjid_${userId}_${timestamp}${extension}`;
    } else if (file.fieldname === 'masjidCover') {
      filename = `cover_${userId}_${timestamp}${extension}`;
    } else if (file.fieldname === 'video') {
      filename = `ywtl_${userId}_${timestamp}${extension}`;
    } else {
      filename = `${userId}_${timestamp}${extension}`;
    }
    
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

// Middleware for single Amol image upload
const uploadAmolImage = upload.single('image');

// Middleware for community post image upload
const uploadCommunityImage = upload.single('communityImage');

// Middleware for masjid image upload
const uploadMasjidImage = upload.single('masjidImage');

// Middleware for masjid cover upload
const uploadMasjidCover = upload.single('masjidCover');

const uploadAyahAudio = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, ayahAudioDir),
    filename: (req, file, cb) => {
      const userId = req.user?.id || 'unknown';
      const timestamp = Date.now();
      const extension = path.extname(file.originalname).toLowerCase();
      cb(null, `ayah_${userId}_${timestamp}${extension}`);
    }
  }),
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['audio/mpeg','audio/mp3','audio/x-m4a','audio/aac','audio/ogg','audio/wav'];
    if (allowedMimes.includes(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, 'Only audio files are allowed (mp3, m4a, aac, ogg, wav)'), false);
  },
  limits: { fileSize: 20 * 1024 * 1024, files: 1 }
}).single('ayahAudio');

// Middleware for YWTL video upload
const uploadYwtlVideo = multer({
  storage: storage, // Using the shared storage logic we updated above
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      const allowedMimes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/webm'];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new ApiError(400, 'Only MP4, MPEG, MOV, and WebM videos are allowed'), false);
      }
    } else {
      cb(new ApiError(400, 'Only video files are allowed'), false);
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
    files: 1
  }
}).single('video');

// General upload middleware
const uploadSingle = (fieldName) => upload.single(fieldName);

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

// Generate image URL helper
const generateImageUrl = (filename, type) => {
  if (!filename) return null;
  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }

  const baseUrl = process.env.HOST_URL || 'http://localhost:3000';
  
  // If it's already a relative path starting with /uploads, prepend base URL
  if (filename.startsWith('/uploads/')) {
    return `${baseUrl}${filename}`;
  }

  // Return full URL
  if (type === 'profile') return `${baseUrl}/uploads/profile-images/${filename}`;
  if (type === 'amol') return `${baseUrl}/uploads/amol-images/${filename}`;
  if (type === 'community-images') return `${baseUrl}/uploads/community-images/${filename}`;
  if (type === 'masjid-images') return `${baseUrl}/uploads/masjid-images/${filename}`;
  if (type === 'masjid-covers') return `${baseUrl}/uploads/masjid-covers/${filename}`;
  
  // Default fallback if type isn't standard
  return `${baseUrl}/uploads/${filename}`;
};

// Generate profile picture URL (backward compatibility)
const generateProfilePictureUrl = (req, filename) => {
  return generateImageUrl(filename, 'profile');
};

const generateAudioUrl = (filename) => {
  const baseUrl = process.env.HOST_URL || 'http://localhost:3000';
  return `${baseUrl}/uploads/ayah-audio/${filename}`;
};

const generateVideoUrl = (filename) => {
  const baseUrl = process.env.HOST_URL || 'http://localhost:3000';
  return `${baseUrl}/uploads/ywtl-videos/${filename}`;
};

const deleteVideoFile = (videoUrl) => {
  if (!videoUrl) return;

  try {
    const filename = videoUrl.split('/').pop();
    const filePath = path.join(ywtlVideosDir, filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`[UPLOAD] Deleted video file: ${filename}`);
    } else {
      console.warn(`[UPLOAD] Video file not found: ${filename}`);
    }
  } catch (error) {
    console.error('[UPLOAD] Error deleting video file:', error);
  }
};

// Middleware for CSV file upload
const uploadCsv = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = ['.csv'];
    const allowedMimes = ['text/csv', 'application/csv', 'application/vnd.ms-excel'];
    
    if (allowedExtensions.includes(extension) || allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only CSV files are allowed'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for CSV
    files: 1
  }
}).single('file');

module.exports = {
  upload,
  uploadProfilePicture,
  uploadAmolImage,
  uploadCommunityImage,
  uploadMasjidImage,
  uploadMasjidCover,
  uploadAyahAudio,
  uploadYwtlVideo,
  uploadCsv,
  uploadSingle,
  handleUploadError,
  cleanupOldProfilePicture,
  generateProfilePictureUrl,
  generateImageUrl,
  generateAudioUrl,
  generateVideoUrl,
  deleteVideoFile
};
