const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const videoController = require('../controllers/videoController');
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');
const { uploadVideo, uploadSampleVideo } = require('../middleware/uploadMiddleware');

// Flexible auth middleware: extracts user if token provided, but doesn't reject if missing
// (allowing streamLessonVideo to allow free sample lessons while protecting paid lessons)
const flexibleAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = (authHeader && authHeader.startsWith('Bearer ') && authHeader.split(' ')[1]) || req.query.token;

  if (token) {
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (!err && user) {
        req.user = user;
      }
      next();
    });
  } else {
    next();
  }
};

// Video Streaming:
// 1. Dedicated Public Sample Preview Stream (Zero auth required; enforces is_sample = 1)
router.get('/preview/:lessonId', videoController.previewSampleVideo);

// 2. Universal Stream (Plays free sample lessons publicly; requires auth for locked/paid lessons)
router.get('/stream/:lessonId', flexibleAuth, videoController.streamLessonVideo);

// Admin Video Upload & Management
router.post('/admin/upload', authenticateToken, requireAdmin, uploadVideo.single('video'), videoController.adminUploadVideo);
router.post('/admin/upload-sample', authenticateToken, requireAdmin, uploadSampleVideo.single('video'), videoController.adminUploadSampleVideo);
router.get('/admin/list', authenticateToken, requireAdmin, videoController.adminListVideos);
router.delete('/admin/:filename', authenticateToken, requireAdmin, videoController.adminDeleteVideo);

module.exports = router;
