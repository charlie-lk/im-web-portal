const { verifyToken } = require('../utils/jwtUtils');
const { errorResponse } = require('../utils/responseUtils');
const { pool } = require('../config/db');

async function authenticateToken(req, res, next) {
  let token = null;

  // 1. Authorization header (Bearer <token>)
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  // 2. Query parameter token (used for HTML5 video stream requests)
  if (!token && req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return errorResponse(res, 'ප්රවේශය සඳහා කරුණාකර පළමුව Login වන්න (Please login to continue)', 401);
  }

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) {
    return errorResponse(res, 'ඔබගේ Session එක කල් ඉකුත් වී ඇත. කරුණාකර නැවත Login වන්න (Session expired. Please login again)', 401);
  }

  try {
    // Fetch latest user details from DB to ensure account is still active and verified
    const [rows] = await pool.query(
      `SELECT id, name, phone_number, phone_verified, email, role, created_at 
       FROM users WHERE id = ?`,
      [decoded.id]
    );

    if (rows.length === 0) {
      return errorResponse(res, 'පරිශීලක ගිණුම හමු නොවීය (User account not found)', 401);
    }

    const user = rows[0];

    // Student must be phone verified
    if (user.role === 'student' && !user.phone_verified) {
      return errorResponse(res, 'ඔබගේ Phone Number එක තහවුරු කර නොමැත (Phone number is not verified)', 403);
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return errorResponse(res, 'සත්‍යාපන දෝෂයක් සිදු විය (Authentication error)', 500);
  }
}

function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'අවසර නැත (Unauthorized)', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(res, 'මෙම කොටසට පිවිසීමට ඔබට ප්රවේශ අවසර නැත (Access denied)', 403);
    }

    next();
  };
}

const requireAdmin = requireRole(['admin']);
const requireStudent = requireRole(['student']);

module.exports = {
  authenticateToken,
  requireRole,
  requireAdmin,
  requireStudent
};
