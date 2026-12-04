const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { normalizePhoneNumber } = require('../services/phoneService');
const { createAndSendOTP, verifySubmittedOTP } = require('../services/otpService');
const { generateToken } = require('../utils/jwtUtils');
const { successResponse, errorResponse } = require('../utils/responseUtils');

/**
 * 1. Student Registration - Request OTP
 */
async function studentRequestRegisterOTP(req, res) {
  try {
    const { name, phone } = req.body;

    if (!name || name.trim().length < 2) {
      return errorResponse(res, 'කරුණාකර ඔබගේ සම්පූර්ණ නම (Full Name) ඇතුළත් කරන්න.', 400);
    }

    const phoneValidation = normalizePhoneNumber(phone);
    if (!phoneValidation.isValid) {
      return errorResponse(res, phoneValidation.error, 400);
    }

    const normalizedPhone = phoneValidation.normalized;

    // Check if phone number is already registered
    const [existingUsers] = await pool.query(
      'SELECT id, phone_verified FROM users WHERE phone_number = ?',
      [normalizedPhone]
    );

    if (existingUsers.length > 0) {
      return errorResponse(
        res,
        'මෙම Phone Number එක දැනටමත් ලියාපදිංචි කර ඇත. කරුණාකර Login පිටුවට පිවිසෙන්න (This phone number is already registered. Please login).',
        409
      );
    }

    // Send OTP
    const otpResult = await createAndSendOTP(normalizedPhone, 'registration');

    if (!otpResult.success) {
      return errorResponse(res, otpResult.error, 429, { cooldownRemaining: otpResult.cooldownRemaining });
    }

    return successResponse(
      res,
      {
        phoneNumber: normalizedPhone,
        cooldownSeconds: otpResult.cooldownSeconds,
        expiresInSeconds: otpResult.expiresInSeconds,
        expiresInMinutes: otpResult.expiresInMinutes
      },
      'OTP අංකය සාර්ථකව යවන ලදි. කරුණාකර ඔබගේ OTP එක ඇතුළත් කරන්න.'
    );
  } catch (error) {
    console.error('Registration OTP Error:', error);
    return errorResponse(res, 'OTP එක ජනනය කිරීමේදී දෝෂයක් සිදු විය. නැවත උත්සාහ කරන්න.', 500);
  }
}

/**
 * 2. Student Registration - Verify OTP and Create Account
 */
async function studentVerifyRegisterOTP(req, res) {
  const connection = await pool.getConnection();
  try {
    const { name, phone, otp } = req.body;

    if (!name || name.trim().length < 2) {
      return errorResponse(res, 'කරුණාකර ඔබගේ නම ඇතුළත් කරන්න.', 400);
    }

    const phoneValidation = normalizePhoneNumber(phone);
    if (!phoneValidation.isValid) {
      return errorResponse(res, phoneValidation.error, 400);
    }
    const normalizedPhone = phoneValidation.normalized;

    // Verify OTP
    const verifyResult = await verifySubmittedOTP(normalizedPhone, 'registration', otp);
    if (!verifyResult.isValid) {
      return errorResponse(res, verifyResult.error, 400);
    }

    await connection.beginTransaction();

    // Check again inside transaction to prevent race conditions
    const [existingUsers] = await connection.query(
      'SELECT id FROM users WHERE phone_number = ? FOR UPDATE',
      [normalizedPhone]
    );

    if (existingUsers.length > 0) {
      await connection.rollback();
      return errorResponse(res, 'මෙම Phone Number එක දැනටමත් ලියාපදිංචි කර ඇත.', 409);
    }

    // Create verified student user
    const [insertResult] = await connection.query(
      `INSERT INTO users (name, phone_number, phone_verified, role) 
       VALUES (?, ?, 1, 'student')`,
      [name.trim(), normalizedPhone]
    );

    const newUserId = insertResult.insertId;

    await connection.commit();

    const userData = {
      id: newUserId,
      name: name.trim(),
      phone_number: normalizedPhone,
      role: 'student'
    };

    const token = generateToken(userData);

    return successResponse(
      res,
      {
        token,
        user: userData
      },
      'ඔබගේ ගිණුම සාර්ථකව ලියාපදිංචි විය (Account created successfully)!',
      201
    );
  } catch (error) {
    await connection.rollback();
    console.error('Verify Register OTP Error:', error);
    return errorResponse(res, 'ගිණුම නිර්මාණය කිරීමේදී දෝෂයක් සිදු විය.', 500);
  } finally {
    connection.release();
  }
}

/**
 * 3. Student Login - Request OTP
 */
async function studentRequestLoginOTP(req, res) {
  try {
    const { phone } = req.body;

    const phoneValidation = normalizePhoneNumber(phone);
    if (!phoneValidation.isValid) {
      return errorResponse(res, phoneValidation.error, 400);
    }
    const normalizedPhone = phoneValidation.normalized;

    // Check if student exists and is verified
    const [users] = await pool.query(
      'SELECT id, name, phone_number, phone_verified, role FROM users WHERE phone_number = ?',
      [normalizedPhone]
    );

    if (users.length === 0) {
      return errorResponse(
        res,
        'මෙම Phone Number එක සහිත ගිණුමක් හමු නොවීය. කරුණාකර පළමුව Sign Up වන්න (Account not found. Please sign up).',
        404
      );
    }

    const user = users[0];

    if (user.role !== 'student') {
      return errorResponse(res, 'මෙම පිවිසුම සිසුන් සඳහා පමණි (Student portal only).', 403);
    }

    if (!user.phone_verified) {
      return errorResponse(res, 'ඔබගේ ගිණුම තහවුරු කර නොමැත. කරුණාකර නැවත ලියාපදිංචි වන්න.', 400);
    }

    // Send OTP
    const otpResult = await createAndSendOTP(normalizedPhone, 'login');

    if (!otpResult.success) {
      return errorResponse(res, otpResult.error, 429, { cooldownRemaining: otpResult.cooldownRemaining });
    }

    return successResponse(
      res,
      {
        phoneNumber: normalizedPhone,
        cooldownSeconds: otpResult.cooldownSeconds,
        expiresInSeconds: otpResult.expiresInSeconds,
        expiresInMinutes: otpResult.expiresInMinutes
      },
      'OTP අංකය සාර්ථකව යවන ලදි. කරුණාකර ඔබගේ OTP එක ඇතුළත් කරන්න.'
    );
  } catch (error) {
    console.error('Login OTP Request Error:', error);
    return errorResponse(res, 'OTP එක ජනනය කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * 4. Student Login - Verify OTP and Sign In
 */
async function studentVerifyLoginOTP(req, res) {
  try {
    const { phone, otp } = req.body;

    const phoneValidation = normalizePhoneNumber(phone);
    if (!phoneValidation.isValid) {
      return errorResponse(res, phoneValidation.error, 400);
    }
    const normalizedPhone = phoneValidation.normalized;

    // Verify OTP
    const verifyResult = await verifySubmittedOTP(normalizedPhone, 'login', otp);
    if (!verifyResult.isValid) {
      return errorResponse(res, verifyResult.error, 400);
    }

    // Fetch user
    const [users] = await pool.query(
      'SELECT id, name, phone_number, role, phone_verified, created_at FROM users WHERE phone_number = ? AND role = "student"',
      [normalizedPhone]
    );

    if (users.length === 0) {
      return errorResponse(res, 'පරිශීලක ගිණුම හමු නොවීය.', 404);
    }

    const user = users[0];

    const userData = {
      id: user.id,
      name: user.name,
      phone_number: user.phone_number,
      role: user.role
    };

    const token = generateToken(userData);

    return successResponse(
      res,
      {
        token,
        user: {
          id: user.id,
          name: user.name,
          phone_number: user.phone_number,
          role: user.role,
          created_at: user.created_at
        }
      },
      'ඔබගේ Account එකට සාර්ථකව පිවිසුණා (Signed in successfully)!'
    );
  } catch (error) {
    console.error('Verify Login OTP Error:', error);
    return errorResponse(res, 'Login වීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * 5. Resend OTP (Handles both registration and login)
 */
async function resendOTP(req, res) {
  try {
    const { phone, purpose } = req.body;

    if (!purpose || !['registration', 'login'].includes(purpose)) {
      return errorResponse(res, 'වලංගු purpose එකක් සඳහන් කරන්න (registration or login)', 400);
    }

    const phoneValidation = normalizePhoneNumber(phone);
    if (!phoneValidation.isValid) {
      return errorResponse(res, phoneValidation.error, 400);
    }
    const normalizedPhone = phoneValidation.normalized;

    const otpResult = await createAndSendOTP(normalizedPhone, purpose);

    if (!otpResult.success) {
      return errorResponse(res, otpResult.error, 429, { cooldownRemaining: otpResult.cooldownRemaining });
    }

    return successResponse(
      res,
      {
        phoneNumber: normalizedPhone,
        cooldownSeconds: otpResult.cooldownSeconds,
        expiresInSeconds: otpResult.expiresInSeconds,
        expiresInMinutes: otpResult.expiresInMinutes
      },
      'නව OTP අංකයක් සාර්ථකව යවන ලදි (New OTP sent successfully).'
    );
  } catch (error) {
    console.error('Resend OTP Error:', error);
    return errorResponse(res, 'OTP නැවත යැවීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * 6. Admin Login (Email/Phone + Password)
 */
async function adminLogin(req, res) {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return errorResponse(res, 'කරුණාකර Email / Phone සහ Password ඇතුළත් කරන්න.', 400);
    }

    const [admins] = await pool.query(
      `SELECT id, name, email, phone_number, password_hash, role 
       FROM users 
       WHERE (email = ? OR phone_number = ?) AND role = 'admin'`,
      [identifier.trim(), identifier.trim()]
    );

    if (admins.length === 0) {
      return errorResponse(res, 'අවලංගු පිවිසුම් තොරතුරු (Invalid administrator credentials).', 401);
    }

    const admin = admins[0];

    if (!admin.password_hash) {
      return errorResponse(res, 'මෙම ගිණුමට Password එකක් සකසා නැත.', 401);
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return errorResponse(res, 'අවලංගු පිවිසුම් තොරතුරු (Invalid administrator credentials).', 401);
    }

    const userData = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      phone_number: admin.phone_number,
      role: 'admin'
    };

    const token = generateToken(userData);

    return successResponse(
      res,
      {
        token,
        user: userData
      },
      'Admin Dashboard එකට සාර්ථකව පිවිසුණා (Admin Login successful)!'
    );
  } catch (error) {
    console.error('Admin Login Error:', error);
    return errorResponse(res, 'Admin Login වීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * 7. Get Current Authenticated User (Me)
 */
async function getMe(req, res) {
  try {
    return successResponse(res, { user: req.user });
  } catch (error) {
    return errorResponse(res, 'තොරතුරු ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * 8. Update Student Profile
 */
async function updateProfile(req, res) {
  try {
    const userId = req.user.id;
    const { name } = req.body;

    if (!name || name.trim().length < 2) {
      return errorResponse(res, 'කරුණාකර වලංගු නමක් ඇතුළත් කරන්න (Minimum 2 characters).', 400);
    }

    await pool.query(
      'UPDATE users SET name = ? WHERE id = ?',
      [name.trim(), userId]
    );

    const [updated] = await pool.query(
      'SELECT id, name, phone_number, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    return successResponse(res, { user: updated[0] }, 'ඔබගේ Profile තොරතුරු සාර්ථකව යාවත්කාලීන විය (Profile updated successfully)!');
  } catch (error) {
    console.error('Update profile error:', error);
    return errorResponse(res, 'Profile යාවත්කාලීන කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * 9. Logout
 */
function logout(req, res) {
  return successResponse(res, null, 'සාර්ථකව Logout විය.');
}

module.exports = {
  studentRequestRegisterOTP,
  studentVerifyRegisterOTP,
  studentRequestLoginOTP,
  studentVerifyLoginOTP,
  resendOTP,
  adminLogin,
  getMe,
  updateProfile,
  logout
};
