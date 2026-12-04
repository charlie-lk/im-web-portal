const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');
const { uploadThumbnail } = require('../middleware/uploadMiddleware');

// Public & Student Endpoints
router.get('/', courseController.getPublishedCourses);
router.get('/preview', courseController.getCoursePreview);

// Optional auth for course details so we can attach student's watch progress if logged in
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticateToken(req, res, next);
  }
  next();
};

router.get('/:id', optionalAuth, courseController.getCourseDetails);

// Admin Course Management Endpoints
router.get('/admin/all', authenticateToken, requireAdmin, courseController.adminGetAllCourses);
router.post('/admin', authenticateToken, requireAdmin, uploadThumbnail.single('thumbnail'), courseController.adminCreateCourse);
router.put('/admin/:id', authenticateToken, requireAdmin, uploadThumbnail.single('thumbnail'), courseController.adminUpdateCourse);
router.delete('/admin/:id', authenticateToken, requireAdmin, courseController.adminDeleteCourse);

module.exports = router;
