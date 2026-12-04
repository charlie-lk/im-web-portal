const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/authMiddleware');

// Student Phone + OTP Auth
router.post('/student/register-otp', authController.studentRequestRegisterOTP);
router.post('/student/register-verify', authController.studentVerifyRegisterOTP);
router.post('/student/login-otp', authController.studentRequestLoginOTP);
router.post('/student/login-verify', authController.studentVerifyLoginOTP);
router.post('/student/resend-otp', authController.resendOTP);

// Admin Email/Phone + Password Auth
router.post('/admin/login', authController.adminLogin);

// Current User & Profile
router.get('/me', authenticateToken, authController.getMe);
router.put('/profile', authenticateToken, authController.updateProfile);
router.post('/logout', authController.logout);

module.exports = router;
