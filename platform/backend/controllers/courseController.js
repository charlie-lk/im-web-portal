const { pool } = require('../config/db');
const { successResponse, errorResponse } = require('../utils/responseUtils');

/**
 * Get Published Courses (Student & Public)
 */
async function getPublishedCourses(req, res) {
  try {
    const { search, category } = req.query;

    let query = `
      SELECT c.id, c.title, c.slug, c.description, c.category, c.thumbnail_path, c.is_published, c.created_at,
             COUNT(l.id) AS lesson_count,
             COALESCE(SUM(l.duration_seconds), 0) AS total_duration_seconds
      FROM courses c
      LEFT JOIN lessons l ON c.id = l.course_id AND l.is_published = 1
      WHERE c.is_published = 1
    `;
    const params = [];

    if (category && category !== 'All' && category !== 'සියල්ල') {
      query += ` AND c.category = ?`;
      params.push(category);
    }

    if (search && search.trim() !== '') {
      query += ` AND (c.title LIKE ? OR c.description LIKE ?)`;
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    query += ` GROUP BY c.id ORDER BY c.created_at DESC`;

    const [courses] = await pool.query(query, params);

    // Get list of distinct categories for filtering
    const [categories] = await pool.query(
      `SELECT DISTINCT category FROM courses WHERE is_published = 1 ORDER BY category ASC`
    );

    return successResponse(res, {
      courses,
      categories: categories.map(c => c.category)
    });
  } catch (error) {
    console.error('Get published courses error:', error);
    return errorResponse(res, 'පාඨමාලා ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Get Course Details and its Lessons (Student & Admin)
 */
async function getCourseDetails(req, res) {
  try {
    const courseId = parseInt(req.params.id, 10);
    const userId = req.user ? req.user.id : null;
    const isAdmin = req.user && req.user.role === 'admin';

    // Fetch course
    const [courses] = await pool.query(
      'SELECT * FROM courses WHERE id = ?',
      [courseId]
    );

    if (courses.length === 0) {
      return errorResponse(res, 'පාඨමාලාව හමු නොවීය (Course not found).', 404);
    }

    const course = courses[0];

    // If not admin, ensure course is published
    if (!isAdmin && !course.is_published) {
      return errorResponse(res, 'මෙම පාඨමාලාව දැනට ලබාගත නොහැක (Course unavailable).', 403);
    }

    // Fetch lessons
    let lessonQuery = `
      SELECT l.id, l.course_id, l.title, l.description, l.duration_seconds, l.lesson_order, l.is_published, l.is_sample, l.created_at
    `;

    if (userId) {
      lessonQuery += `, wh.last_position_seconds, wh.completed, wh.last_watched_at
        FROM lessons l
        LEFT JOIN watch_history wh ON l.id = wh.lesson_id AND wh.user_id = ?
        WHERE l.course_id = ?
      `;
      if (!isAdmin) {
        lessonQuery += ` AND l.is_published = 1`;
      }
      lessonQuery += ` ORDER BY l.lesson_order ASC, l.id ASC`;

      const [lessons] = await pool.query(lessonQuery, [userId, courseId]);
      return successResponse(res, { course, lessons });
    } else {
      lessonQuery += `
        FROM lessons l
        WHERE l.course_id = ?
      `;
      if (!isAdmin) {
        lessonQuery += ` AND l.is_published = 1`;
      }
      lessonQuery += ` ORDER BY l.lesson_order ASC, l.id ASC`;

      const [lessons] = await pool.query(lessonQuery, [courseId]);
      return successResponse(res, { course, lessons });
    }
  } catch (error) {
    console.error('Get course details error:', error);
    return errorResponse(res, 'පාඨමාලා විස්තර ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Public Course Preview (All 6 Modules & Free Sample Lessons)
 * Does not require authentication.
 * Returns module overview, descriptions, and lists lessons.
 * Only sample lessons expose their public preview streaming URL.
 * Paid lesson video files are protected and kept private.
 */
async function getCoursePreview(req, res) {
  try {
    // 1. Fetch all published modules
    const [modules] = await pool.query(
      `SELECT c.id, c.title, c.slug, c.category, c.description, c.thumbnail_path,
              COUNT(l.id) AS total_lessons,
              SUM(CASE WHEN l.is_sample = 1 THEN 1 ELSE 0 END) AS sample_lessons_count,
              COALESCE(SUM(l.duration_seconds), 0) AS total_duration_seconds
       FROM courses c
       LEFT JOIN lessons l ON c.id = l.course_id AND l.is_published = 1
       WHERE c.is_published = 1
       GROUP BY c.id
       ORDER BY c.id ASC`
    );

    // 2. Fetch all published lessons (both free sample and locked full course)
    const [lessons] = await pool.query(
      `SELECT l.id, l.course_id, l.title, l.description, l.duration_seconds, 
              l.lesson_order, l.is_sample
       FROM lessons l
       JOIN courses c ON l.course_id = c.id
       WHERE l.is_published = 1 AND c.is_published = 1
       ORDER BY l.course_id ASC, l.lesson_order ASC, l.id ASC`
    );

    // Group lessons by module
    const lessonsByCourse = {};
    lessons.forEach(l => {
      if (!lessonsByCourse[l.course_id]) {
        lessonsByCourse[l.course_id] = [];
      }
      lessonsByCourse[l.course_id].push({
        id: l.id,
        course_id: l.course_id,
        title: l.title,
        description: l.description,
        duration_seconds: l.duration_seconds,
        lesson_order: l.lesson_order,
        is_sample: l.is_sample === 1,
        // Only provide public preview stream endpoint for lessons marked as free samples
        preview_url: l.is_sample === 1 ? `/api/videos/preview/${l.id}` : null
      });
    });

    const modulesWithLessons = modules.map(m => ({
      ...m,
      lessons: lessonsByCourse[m.id] || []
    }));

    // Collect all sample lessons across all 6 modules
    const allSampleLessons = [];
    modulesWithLessons.forEach(m => {
      m.lessons.filter(l => l.is_sample).forEach(sl => {
        allSampleLessons.push({
          ...sl,
          module_id: m.id,
          module_title: m.title,
          module_slug: m.slug,
          module_category: m.category
        });
      });
    });

    return successResponse(res, {
      course: {
        title: 'Mastering AI: The Complete 6-Module Masterclass',
        subtitle: 'From Beginner Prompts to Advanced Automation & Marketing with Claude & Generative AI',
        description: 'එකවරක් පමණක් ලියාපදිංචි වී ජීවිත කාලයටම (Lifetime Access) මොඩියුල 6 ම, නවතම AI මෙවලම් සහ සියලු වීඩියෝ පාඩම් වලට ප්‍රවේශය ලබාගන්න.',
        total_modules: modules.length,
        total_lessons: lessons.length,
        total_sample_lessons: allSampleLessons.length,
        total_duration_seconds: modules.reduce((acc, m) => acc + parseInt(m.total_duration_seconds, 10), 0)
      },
      modules: modulesWithLessons,
      sampleLessons: allSampleLessons
    });
  } catch (error) {
    console.error('Get course preview error:', error);
    return errorResponse(res, 'පාඨමාලා පෙරදසුන ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Get All Courses
 */
async function adminGetAllCourses(req, res) {
  try {
    const { search, category } = req.query;

    let query = `
      SELECT c.*, 
             COUNT(l.id) AS lesson_count,
             COALESCE(SUM(l.duration_seconds), 0) AS total_duration_seconds
      FROM courses c
      LEFT JOIN lessons l ON c.id = l.course_id
      WHERE 1=1
    `;
    const params = [];

    if (category && category !== 'All') {
      query += ` AND c.category = ?`;
      params.push(category);
    }

    if (search && search.trim() !== '') {
      query += ` AND (c.title LIKE ? OR c.description LIKE ?)`;
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    query += ` GROUP BY c.id ORDER BY c.created_at DESC`;

    const [courses] = await pool.query(query, params);
    return successResponse(res, { courses });
  } catch (error) {
    console.error('Admin get courses error:', error);
    return errorResponse(res, 'පාඨමාලා ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Create Course
 */
async function adminCreateCourse(req, res) {
  try {
    const { title, description, category, thumbnail_path, is_published } = req.body;

    if (!title || !title.trim()) {
      return errorResponse(res, 'කරුණාකර පාඨමාලා නාමය (Course Title) ඇතුළත් කරන්න.', 400);
    }

    if (!category || !category.trim()) {
      return errorResponse(res, 'කරුණාකර ප්රවර්ගය (Category) ඇතුළත් කරන්න.', 400);
    }

    const publishedStatus = is_published === false || is_published === 0 || is_published === '0' ? 0 : 1;
    const finalThumb = req.file ? `/uploads/thumbnails/${req.file.filename}` : (thumbnail_path || null);

    const [result] = await pool.query(
      `INSERT INTO courses (title, description, category, thumbnail_path, is_published) 
       VALUES (?, ?, ?, ?, ?)`,
      [title.trim(), description ? description.trim() : null, category.trim(), finalThumb, publishedStatus]
    );

    const [newCourse] = await pool.query('SELECT * FROM courses WHERE id = ?', [result.insertId]);

    return successResponse(res, { course: newCourse[0] }, 'පාඨමාලාව සාර්ථකව නිර්මාණය කරන ලදි (Course created successfully)!', 201);
  } catch (error) {
    console.error('Admin create course error:', error);
    return errorResponse(res, 'පාඨමාලාව නිර්මාණය කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Update Course
 */
async function adminUpdateCourse(req, res) {
  try {
    const courseId = parseInt(req.params.id, 10);
    const { title, description, category, thumbnail_path, is_published } = req.body;

    const [existing] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
    if (existing.length === 0) {
      return errorResponse(res, 'පාඨමාලාව හමු නොවීය.', 404);
    }

    const publishedStatus = is_published === undefined 
      ? existing[0].is_published 
      : (is_published === true || is_published === 1 || is_published === '1' ? 1 : 0);

    const finalThumb = req.file 
      ? `/uploads/thumbnails/${req.file.filename}` 
      : (thumbnail_path !== undefined ? thumbnail_path : existing[0].thumbnail_path);

    await pool.query(
      `UPDATE courses 
       SET title = ?, description = ?, category = ?, thumbnail_path = ?, is_published = ? 
       WHERE id = ?`,
      [
        title !== undefined ? title.trim() : existing[0].title,
        description !== undefined ? description.trim() : existing[0].description,
        category !== undefined ? category.trim() : existing[0].category,
        finalThumb,
        publishedStatus,
        courseId
      ]
    );

    const [updated] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);

    return successResponse(res, { course: updated[0] }, 'පාඨමාලාව සාර්ථකව යාවත්කාලීන කරන ලදි (Course updated successfully)!');
  } catch (error) {
    console.error('Admin update course error:', error);
    return errorResponse(res, 'පාඨමාලාව යාවත්කාලීන කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Delete Course
 */
async function adminDeleteCourse(req, res) {
  try {
    const courseId = parseInt(req.params.id, 10);

    const [existing] = await pool.query('SELECT * FROM courses WHERE id = ?', [courseId]);
    if (existing.length === 0) {
      return errorResponse(res, 'පාඨමාලාව හමු නොවීය.', 404);
    }

    // Cascade deletes handle lessons & watch history due to foreign key constraints
    await pool.query('DELETE FROM courses WHERE id = ?', [courseId]);

    return successResponse(res, null, 'පාඨමාලාව සාර්ථකව ඉවත් කරන ලදි (Course deleted successfully).');
  } catch (error) {
    console.error('Admin delete course error:', error);
    return errorResponse(res, 'පාඨමාලාව ඉවත් කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

module.exports = {
  getPublishedCourses,
  getCourseDetails,
  getCoursePreview,
  adminGetAllCourses,
  adminCreateCourse,
  adminUpdateCourse,
  adminDeleteCourse
};
