const { pool } = require('../config/db');
const { successResponse, errorResponse } = require('../utils/responseUtils');

/**
 * Get Lesson By ID (for Player view)
 */
async function getLessonById(req, res) {
  try {
    const lessonId = parseInt(req.params.id, 10);
    const userId = req.user ? req.user.id : null;
    const isAdmin = req.user && req.user.role === 'admin';

    // Fetch lesson with course details
    const [lessons] = await pool.query(
      `SELECT l.*, c.title AS course_title, c.is_published AS course_is_published, c.category AS course_category
       FROM lessons l
       JOIN courses c ON l.course_id = c.id
       WHERE l.id = ?`,
      [lessonId]
    );

    if (lessons.length === 0) {
      return errorResponse(res, 'පාඩම හමු නොවීය (Lesson not found).', 404);
    }

    const lesson = lessons[0];
    const isFreeSample = (lesson.is_sample === 1);

    // Check publication status & access
    if (!isAdmin) {
      if (!lesson.is_published || !lesson.course_is_published) {
        return errorResponse(res, 'මෙම පාඩම දැනට නැරඹිය නොහැක (Lesson unavailable).', 403);
      }
      if (!isFreeSample && !userId) {
        return errorResponse(res, 'මෙම සම්පූර්ණ පාඩම නැරඹීමට කරුණාකර පළමුව ලියාපදිංචි වී පිවිසෙන්න (Registration required).', 401);
      }
    }

    // Get sibling lessons for course playlist navigation
    let siblingQuery = `
      SELECT id, title, duration_seconds, lesson_order, is_published, is_sample
      FROM lessons 
      WHERE course_id = ?
    `;
    if (!isAdmin) {
      siblingQuery += ` AND is_published = 1`;
    }
    siblingQuery += ` ORDER BY lesson_order ASC, id ASC`;

    const [playlist] = await pool.query(siblingQuery, [lesson.course_id]);

    // Get current user progress for this lesson
    let userProgress = { last_position_seconds: 0, completed: 0 };
    if (userId) {
      const [history] = await pool.query(
        'SELECT last_position_seconds, completed FROM watch_history WHERE user_id = ? AND lesson_id = ?',
        [userId, lessonId]
      );
      if (history.length > 0) {
        userProgress = history[0];
      }
    }

    return successResponse(res, {
      lesson,
      playlist,
      userProgress
    });
  } catch (error) {
    console.error('Get lesson by id error:', error);
    return errorResponse(res, 'පාඩමේ විස්තර ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Get Lessons by Course or All
 */
async function adminGetLessons(req, res) {
  try {
    const { course_id } = req.query;

    let query = `
      SELECT l.*, c.title AS course_title
      FROM lessons l
      JOIN courses c ON l.course_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (course_id) {
      query += ` AND l.course_id = ?`;
      params.push(parseInt(course_id, 10));
    }

    query += ` ORDER BY l.course_id ASC, l.lesson_order ASC, l.id ASC`;

    const [lessons] = await pool.query(query, params);
    return successResponse(res, { lessons });
  } catch (error) {
    console.error('Admin get lessons error:', error);
    return errorResponse(res, 'පාඩම් ලැයිස්තුව ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Create Lesson
 */
async function adminCreateLesson(req, res) {
  try {
    const { course_id, title, description, video_path, duration_seconds, lesson_order, is_published, is_sample } = req.body;

    if (!course_id) {
      return errorResponse(res, 'කරුණාකර අදාළ පාඨමාලාව (Course) තෝරන්න.', 400);
    }

    if (!title || !title.trim()) {
      return errorResponse(res, 'කරුණාකර පාඩමේ නම (Lesson Title) ඇතුළත් කරන්න.', 400);
    }

    // Verify course exists
    const [courses] = await pool.query('SELECT id FROM courses WHERE id = ?', [course_id]);
    if (courses.length === 0) {
      return errorResponse(res, 'තෝරාගත් පාඨමාලාව හමු නොවීය.', 404);
    }

    const order = lesson_order !== undefined ? parseInt(lesson_order, 10) : 1;
    const duration = duration_seconds !== undefined ? parseInt(duration_seconds, 10) : 0;
    const published = is_published === false || is_published === 0 || is_published === '0' ? 0 : 1;
    const sample = is_sample === true || is_sample === 1 || is_sample === '1' ? 1 : 0;

    const [result] = await pool.query(
      `INSERT INTO lessons (course_id, title, description, video_path, duration_seconds, lesson_order, is_published, is_sample) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [course_id, title.trim(), description ? description.trim() : null, video_path || null, duration, order, published, sample]
    );

    const [newLesson] = await pool.query('SELECT * FROM lessons WHERE id = ?', [result.insertId]);

    return successResponse(res, { lesson: newLesson[0] }, 'පාඩම සාර්ථකව නිර්මාණය කරන ලදි (Lesson created successfully)!', 201);
  } catch (error) {
    console.error('Admin create lesson error:', error);
    return errorResponse(res, 'පාඩම නිර්මාණය කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Update Lesson
 */
async function adminUpdateLesson(req, res) {
  try {
    const lessonId = parseInt(req.params.id, 10);
    const { course_id, title, description, video_path, duration_seconds, lesson_order, is_published, is_sample } = req.body;

    const [existing] = await pool.query('SELECT * FROM lessons WHERE id = ?', [lessonId]);
    if (existing.length === 0) {
      return errorResponse(res, 'පාඩම හමු නොවීය.', 404);
    }

    const current = existing[0];

    const courseId = course_id !== undefined ? parseInt(course_id, 10) : current.course_id;
    const titleVal = title !== undefined ? title.trim() : current.title;
    const descVal = description !== undefined ? (description ? description.trim() : null) : current.description;
    const videoVal = video_path !== undefined ? video_path : current.video_path;
    const durationVal = duration_seconds !== undefined ? parseInt(duration_seconds, 10) : current.duration_seconds;
    const orderVal = lesson_order !== undefined ? parseInt(lesson_order, 10) : current.lesson_order;
    const publishedVal = is_published !== undefined 
      ? (is_published === true || is_published === 1 || is_published === '1' ? 1 : 0)
      : current.is_published;
    const sampleVal = is_sample !== undefined
      ? (is_sample === true || is_sample === 1 || is_sample === '1' ? 1 : 0)
      : current.is_sample;

    await pool.query(
      `UPDATE lessons 
       SET course_id = ?, title = ?, description = ?, video_path = ?, duration_seconds = ?, lesson_order = ?, is_published = ?, is_sample = ? 
       WHERE id = ?`,
      [courseId, titleVal, descVal, videoVal, durationVal, orderVal, publishedVal, sampleVal, lessonId]
    );

    const [updated] = await pool.query('SELECT * FROM lessons WHERE id = ?', [lessonId]);

    return successResponse(res, { lesson: updated[0] }, 'පාඩම සාර්ථකව යාවත්කාලීන කරන ලදි (Lesson updated successfully)!');
  } catch (error) {
    console.error('Admin update lesson error:', error);
    return errorResponse(res, 'පාඩම යාවත්කාලීන කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Delete Lesson
 */
async function adminDeleteLesson(req, res) {
  try {
    const lessonId = parseInt(req.params.id, 10);

    const [existing] = await pool.query('SELECT * FROM lessons WHERE id = ?', [lessonId]);
    if (existing.length === 0) {
      return errorResponse(res, 'පාඩම හමු නොවීය.', 404);
    }

    await pool.query('DELETE FROM lessons WHERE id = ?', [lessonId]);

    return successResponse(res, null, 'පාඩම සාර්ථකව ඉවත් කරන ලදි (Lesson deleted successfully).');
  } catch (error) {
    console.error('Admin delete lesson error:', error);
    return errorResponse(res, 'පාඩම ඉවත් කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

module.exports = {
  getLessonById,
  adminGetLessons,
  adminCreateLesson,
  adminUpdateLesson,
  adminDeleteLesson
};
