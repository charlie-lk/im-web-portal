const express = require('express');
const router = express.Router();
const lessonController = require('../controllers/lessonController');
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticateToken(req, res, next);
  }
  next();
};

// Student / Public endpoint to view a lesson (samples viewable by public; paid lessons require auth)
router.get('/:id', optionalAuth, lessonController.getLessonById);

// Admin Lesson Endpoints
router.get('/admin/list', authenticateToken, requireAdmin, lessonController.adminGetLessons);
router.post('/admin', authenticateToken, requireAdmin, lessonController.adminCreateLesson);
router.put('/admin/:id', authenticateToken, requireAdmin, lessonController.adminUpdateLesson);
router.delete('/admin/:id', authenticateToken, requireAdmin, lessonController.adminDeleteLesson);

module.exports = router;
