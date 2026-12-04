const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const videosDir = path.join(__dirname, '..', 'uploads', 'videos');
const thumbnailsDir = path.join(__dirname, '..', 'uploads', 'thumbnails');
const sampleLessonsDir = path.join(__dirname, '..', 'uploads', 'sample-lessons');

const sampleModules = [
  'claude-basic',
  'claude-advanced',
  'communication-with-ai',
  'generative-ai',
  'ai-for-students',
  'marketing-with-ai'
];

[videosDir, thumbnailsDir, sampleLessonsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

sampleModules.forEach(mod => {
  const modDir = path.join(sampleLessonsDir, mod);
  if (!fs.existsSync(modDir)) {
    fs.mkdirSync(modDir, { recursive: true });
  }
});

// Video storage configuration (Paid Course Videos)
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, videosDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `video_${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    cb(null, uniqueName);
  }
});

// Sample Video Storage Configuration (Organized by Module Directory)
const sampleVideoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    let mod = (req.body.module_slug || req.query.module_slug || '').toLowerCase().trim();
    if (!sampleModules.includes(mod)) {
      mod = 'claude-basic';
    }
    const dest = path.join(sampleLessonsDir, mod);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `sample_${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    cb(null, uniqueName);
  }
});

// Thumbnail storage configuration
const thumbnailStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, thumbnailsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `thumb_${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    cb(null, uniqueName);
  }
});

// Video file filter
const videoFileFilter = (req, file, cb) => {
  const allowedExtensions = ['.mp4', '.m4v', '.webm', '.mkv'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(ext) || file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('වලංගු Video ගොනුවක් පමණක් තෝරන්න (Only MP4, WEBM, MKV video files allowed)'), false);
  }
};

// Thumbnail file filter
const imageFileFilter = (req, file, cb) => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(ext) || file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('වලංගු පින්තූරයක් පමණක් තෝරන්න (Only JPG, PNG, WEBP images allowed)'), false);
  }
};

const uploadVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 300 * 1024 * 1024 }, // 300MB
  fileFilter: videoFileFilter
});

const uploadSampleVideo = multer({
  storage: sampleVideoStorage,
  limits: { fileSize: 300 * 1024 * 1024 }, // 300MB
  fileFilter: videoFileFilter
});

const uploadThumbnail = multer({
  storage: thumbnailStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: imageFileFilter
});

module.exports = {
  uploadVideo,
  uploadSampleVideo,
  uploadThumbnail,
  videosDir,
  sampleLessonsDir,
  sampleModules,
  thumbnailsDir
};
