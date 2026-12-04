const express = require('express');
const router = express.Router();
const watchController = require('../controllers/watchController');
const { authenticateToken, requireStudent } = require('../middleware/authMiddleware');

// Student Playback Tracking & History
router.post('/progress', authenticateToken, requireStudent, watchController.saveProgress);
router.get('/progress/:lessonId', authenticateToken, requireStudent, watchController.getLessonProgress);
router.get('/history', authenticateToken, requireStudent, watchController.getWatchHistory);
router.get('/continue-watching', authenticateToken, requireStudent, watchController.getContinueWatching);
router.get('/dashboard', authenticateToken, requireStudent, watchController.getStudentDashboard);

module.exports = router;
