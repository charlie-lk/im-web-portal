const { pool } = require('../config/db');
const { successResponse, errorResponse } = require('../utils/responseUtils');

/**
 * Save or Update Playback Progress
 */
async function saveProgress(req, res) {
  try {
    const userId = req.user.id;
    const { lesson_id, position_seconds, duration_seconds } = req.body;

    if (!lesson_id) {
      return errorResponse(res, 'පාඩම (Lesson ID) සඳහන් කර නැත.', 400);
    }

    const pos = Math.max(0, parseInt(position_seconds || 0, 10));
    const dur = Math.max(0, parseInt(duration_seconds || 0, 10));

    // Completion rule: if watched >= 90% of duration (minimum 10s video)
    let isCompleted = 0;
    if (dur > 0 && pos >= (dur * 0.90)) {
      isCompleted = 1;
    }

    // Upsert into watch_history
    await pool.query(
      `INSERT INTO watch_history (user_id, lesson_id, last_position_seconds, completed, last_watched_at, updated_at)
       VALUES (?, ?, ?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         last_position_seconds = VALUES(last_position_seconds),
         completed = GREATEST(completed, VALUES(completed)),
         last_watched_at = NOW(),
         updated_at = NOW()`,
      [userId, lesson_id, pos, isCompleted]
    );

    return successResponse(
      res,
      {
        lesson_id,
        last_position_seconds: pos,
        completed: isCompleted === 1
      },
      'ඔබගේ නැරඹීමේ ප්රගතිය සාර්ථකව සුරැකුණා (Progress saved).'
    );
  } catch (error) {
    console.error('Save progress error:', error);
    return errorResponse(res, 'නැරඹීමේ ප්රගතිය සුරැකීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Get Playback Progress for a Single Lesson
 */
async function getLessonProgress(req, res) {
  try {
    const userId = req.user.id;
    const lessonId = parseInt(req.params.lessonId, 10);

    const [rows] = await pool.query(
      'SELECT last_position_seconds, completed, last_watched_at FROM watch_history WHERE user_id = ? AND lesson_id = ?',
      [userId, lessonId]
    );

    if (rows.length === 0) {
      return successResponse(res, { last_position_seconds: 0, completed: 0 });
    }

    return successResponse(res, rows[0]);
  } catch (error) {
    console.error('Get progress error:', error);
    return errorResponse(res, 'ප්රගතිය ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Get Watch History for Authenticated Student
 */
async function getWatchHistory(req, res) {
  try {
    const userId = req.user.id;

    const [history] = await pool.query(
      `SELECT wh.id, wh.lesson_id, wh.last_position_seconds, wh.completed, wh.last_watched_at,
              l.title AS lesson_title, l.duration_seconds, l.lesson_order,
              c.id AS course_id, c.title AS course_title, c.thumbnail_path, c.category AS course_category
       FROM watch_history wh
       JOIN lessons l ON wh.lesson_id = l.id
       JOIN courses c ON l.course_id = c.id
       WHERE wh.user_id = ? AND l.is_published = 1 AND c.is_published = 1
       ORDER BY wh.last_watched_at DESC`,
      [userId]
    );

    return successResponse(res, { history });
  } catch (error) {
    console.error('Get watch history error:', error);
    return errorResponse(res, 'නැරඹූ ඉතිහාසය ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Continue Watching for Student Dashboard
 */
async function getContinueWatching(req, res) {
  try {
    const userId = req.user.id;

    // Fetch top 6 recently watched lessons (not yet completed, or most recent)
    const [items] = await pool.query(
      `SELECT wh.lesson_id, wh.last_position_seconds, wh.completed, wh.last_watched_at,
              l.title AS lesson_title, l.duration_seconds, l.lesson_order,
              c.id AS course_id, c.title AS course_title, c.thumbnail_path, c.category AS course_category
       FROM watch_history wh
       JOIN lessons l ON wh.lesson_id = l.id
       JOIN courses c ON l.course_id = c.id
       WHERE wh.user_id = ? AND l.is_published = 1 AND c.is_published = 1
       ORDER BY wh.last_watched_at DESC
       LIMIT 6`,
      [userId]
    );

    return successResponse(res, { items });
  } catch (error) {
    console.error('Get continue watching error:', error);
    return errorResponse(res, 'Continue Watching තොරතුරු ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Student Dashboard Summary
 */
async function getStudentDashboard(req, res) {
  try {
    const userId = req.user.id;

    // 1. Continue Watching
    const [continueWatching] = await pool.query(
      `SELECT wh.lesson_id, wh.last_position_seconds, wh.completed, wh.last_watched_at,
              l.title AS lesson_title, l.duration_seconds, l.lesson_order,
              c.id AS course_id, c.title AS course_title, c.thumbnail_path, c.category AS course_category
       FROM watch_history wh
       JOIN lessons l ON wh.lesson_id = l.id
       JOIN courses c ON l.course_id = c.id
       WHERE wh.user_id = ? AND l.is_published = 1 AND c.is_published = 1
       ORDER BY wh.last_watched_at DESC
       LIMIT 4`,
      [userId]
    );

    // 2. Student learning progress counts
    const [stats] = await pool.query(
      `SELECT 
         COUNT(*) AS total_lessons_started,
         SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completed_lessons
       FROM watch_history 
       WHERE user_id = ?`,
      [userId]
    );

    // 3. Recommended / Latest Published Courses
    const [latestCourses] = await pool.query(
      `SELECT c.id, c.title, c.description, c.category, c.thumbnail_path,
              COUNT(l.id) AS lesson_count
       FROM courses c
       LEFT JOIN lessons l ON c.id = l.course_id AND l.is_published = 1
       WHERE c.is_published = 1
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT 6`
    );

    return successResponse(res, {
      continueWatching,
      stats: {
        started: stats[0].total_lessons_started || 0,
        completed: stats[0].completed_lessons || 0
      },
      latestCourses
    });
  } catch (error) {
    console.error('Get student dashboard error:', error);
    return errorResponse(res, 'Dashboard තොරතුරු ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

module.exports = {
  saveProgress,
  getLessonProgress,
  getWatchHistory,
  getContinueWatching,
  getStudentDashboard
};
