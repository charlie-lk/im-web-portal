const fs = require('fs');
const { pool } = require('../config/db');
const { successResponse, errorResponse } = require('../utils/responseUtils');
const { videosDir } = require('../middleware/uploadMiddleware');

/**
 * Admin Dashboard Statistics
 */
async function getAdminDashboardStats(req, res) {
  try {
    // 1. Total registered students
    const [studentCountRows] = await pool.query(
      `SELECT COUNT(*) AS total_students FROM users WHERE role = 'student'`
    );

    // 2. Total courses (total and published)
    const [courseCountRows] = await pool.query(
      `SELECT COUNT(*) AS total_courses, 
              SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published_courses 
       FROM courses`
    );

    // 3. Total lessons
    const [lessonCountRows] = await pool.query(
      `SELECT COUNT(*) AS total_lessons, 
              SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published_lessons 
       FROM lessons`
    );

    // 4. Total uploaded video files in directory
    let totalVideos = 0;
    try {
      if (fs.existsSync(videosDir)) {
        const files = fs.readdirSync(videosDir);
        totalVideos = files.filter(f => fs.statSync(`${videosDir}/${f}`).isFile()).length;
      }
    } catch (e) {
      console.warn('Could not count videos in dir:', e.message);
    }

    // 5. Recent registered students
    const [recentStudents] = await pool.query(
      `SELECT id, name, phone_number, phone_verified, created_at 
       FROM users 
       WHERE role = 'student' 
       ORDER BY created_at DESC 
       LIMIT 5`
    );

    // 6. Recent courses
    const [recentCourses] = await pool.query(
      `SELECT id, title, category, is_published, created_at 
       FROM courses 
       ORDER BY created_at DESC 
       LIMIT 5`
    );

    return successResponse(res, {
      stats: {
        totalStudents: studentCountRows[0].total_students || 0,
        totalCourses: courseCountRows[0].total_courses || 0,
        publishedCourses: courseCountRows[0].published_courses || 0,
        totalLessons: lessonCountRows[0].total_lessons || 0,
        publishedLessons: lessonCountRows[0].published_lessons || 0,
        totalVideos
      },
      recentStudents,
      recentCourses
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return errorResponse(res, 'Dashboard දත්ත ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: View & Search Registered Students
 */
async function getRegisteredStudents(req, res) {
  try {
    const { search } = req.query;

    let query = `
      SELECT id, name, phone_number, phone_verified, created_at,
             (SELECT COUNT(*) FROM watch_history WHERE user_id = users.id) AS lessons_watched,
             (SELECT COUNT(*) FROM watch_history WHERE user_id = users.id AND completed = 1) AS lessons_completed
      FROM users 
      WHERE role = 'student'
    `;
    const params = [];

    if (search && search.trim() !== '') {
      query += ` AND (name LIKE ? OR phone_number LIKE ?)`;
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    query += ` ORDER BY created_at DESC`;

    const [students] = await pool.query(query, params);

    return successResponse(res, { students });
  } catch (error) {
    console.error('Admin get students error:', error);
    return errorResponse(res, 'සිසුන්ගේ තොරතුරු ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

module.exports = {
  getAdminDashboardStats,
  getRegisteredStudents
};
