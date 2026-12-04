const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');

// Admin Dashboard & Students
router.get('/dashboard/stats', authenticateToken, requireAdmin, adminController.getAdminDashboardStats);
router.get('/students', authenticateToken, requireAdmin, adminController.getRegisteredStudents);

module.exports = router;
