const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const { successResponse, errorResponse } = require('../utils/responseUtils');
const { videosDir, sampleLessonsDir, sampleModules } = require('../middleware/uploadMiddleware');

/**
 * Helper to safely resolve a video file path on disk
 */
function resolveVideoDiskPath(videoPath) {
  if (!videoPath) return null;

  if (videoPath.startsWith('/uploads/sample-lessons/')) {
    const rel = videoPath.replace('/uploads/sample-lessons/', '');
    // Sanitize path against directory traversal
    const safeRel = path.normalize(rel).replace(/^(\.\.[\/\\])+/, '');
    const resolved = path.resolve(sampleLessonsDir, safeRel);
    if (resolved.startsWith(sampleLessonsDir) && fs.existsSync(resolved)) {
      return resolved;
    }
  } else if (videoPath.startsWith('/uploads/videos/')) {
    const filename = path.basename(videoPath);
    const resolved = path.resolve(videosDir, filename);
    if (resolved.startsWith(videosDir) && fs.existsSync(resolved)) {
      return resolved;
    }
  } else {
    // Fallback: check filename in videosDir
    const filename = path.basename(videoPath);
    const resolved = path.resolve(videosDir, filename);
    if (resolved.startsWith(videosDir) && fs.existsSync(resolved)) {
      return resolved;
    }
  }
  return null;
}

/**
 * Helper to pipe video stream with HTTP Range (206) and Full (200) support
 */
function pipeVideoStream(resolvedPath, req, res) {
  const stat = fs.statSync(resolvedPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  const ext = path.extname(resolvedPath).toLowerCase();
  let mimeType = 'video/mp4';
  if (ext === '.webm') mimeType = 'video/webm';
  if (ext === '.mkv') mimeType = 'video/x-matroska';

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

    if (start >= fileSize || end >= fileSize || start > end) {
      res.status(416).set({
        'Content-Range': `bytes */${fileSize}`
      });
      return res.end();
    }

    const chunkSize = (end - start) + 1;
    const fileStream = fs.createReadStream(resolvedPath, { start, end });

    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': mimeType
    };

    res.writeHead(206, head);
    fileStream.pipe(res);
  } else {
    const head = {
      'Content-Length': fileSize,
      'Content-Type': mimeType,
      'Accept-Ranges': 'bytes'
    };

    res.writeHead(200, head);
    fs.createReadStream(resolvedPath).pipe(res);
  }
}

/**
 * Video Streaming Endpoint
 * - Free Sample Lessons (is_sample = 1): Publicly accessible without authentication
 * - Paid Course Lessons (is_sample = 0): Strictly protected, requires authentication
 */
async function streamLessonVideo(req, res) {
  try {
    const lessonId = parseInt(req.params.lessonId, 10);
    const isAdmin = req.user && req.user.role === 'admin';
    const isAuthenticated = !!req.user;

    // 1. Fetch lesson & check status
    const [lessons] = await pool.query(
      `SELECT l.id, l.title, l.video_path, l.is_published, l.is_sample, 
              c.title AS course_title, c.is_published AS course_is_published 
       FROM lessons l
       JOIN courses c ON l.course_id = c.id
       WHERE l.id = ?`,
      [lessonId]
    );

    if (lessons.length === 0) {
      return errorResponse(res, 'පාඩම හමු නොවීය.', 404);
    }

    const lesson = lessons[0];
    const isFreeSample = (lesson.is_sample === 1);
    const isPublished = lesson.is_published && lesson.course_is_published;

    if (!isAdmin) {
      if (!isPublished) {
        return errorResponse(res, 'මෙම වීඩියෝව දැනට නැරඹීමට අවසර නැත (Video unavailable).', 403);
      }
      if (!isFreeSample && !isAuthenticated) {
        return errorResponse(res, 'මෙම සම්පූර්ණ පාඩම නැරඹීමට කරුණාකර පළමුව ලියාපදිංචි වී පිවිසෙන්න (Registration required).', 401);
      }
    }

    if (!lesson.video_path) {
      return errorResponse(res, 'මෙම පාඩමට Video ගොනුවක් ඇතුළත් කර නොමැත.', 404);
    }

    // 2. Resolve safe disk path
    const resolvedPath = resolveVideoDiskPath(lesson.video_path);
    if (!resolvedPath) {
      return errorResponse(res, 'වීඩියෝ ගොනුව සර්වරයේ හමු නොවීය (Video file not found).', 404);
    }

    // 3. Pipe stream
    pipeVideoStream(resolvedPath, req, res);
  } catch (error) {
    console.error('Video streaming error:', error);
    if (!res.headersSent) {
      return errorResponse(res, 'වීඩියෝව ධාවනය කිරීමේදී දෝෂයක් සිදු විය.', 500);
    }
  }
}

/**
 * Public Sample Lesson Preview Stream
 * Explicitly serves free sample lessons to visitors without requiring headers or tokens.
 */
async function previewSampleVideo(req, res) {
  try {
    const lessonId = parseInt(req.params.lessonId, 10);

    const [lessons] = await pool.query(
      `SELECT l.id, l.title, l.video_path, l.is_published, l.is_sample,
              c.title AS course_title, c.is_published AS course_is_published 
       FROM lessons l
       JOIN courses c ON l.course_id = c.id
       WHERE l.id = ?`,
      [lessonId]
    );

    if (lessons.length === 0) {
      return errorResponse(res, 'පාඩම හමු නොවීය.', 404);
    }

    const lesson = lessons[0];

    // Strictly enforce that only published sample lessons can be streamed here
    if (lesson.is_sample !== 1 || !lesson.is_published || !lesson.course_is_published) {
      return errorResponse(res, 'මෙම පාඩම නොමිලේ නැරඹිය හැකි ආදර්ශ පාඩමක් නොවේ. කරුණාකර ලියාපදිංචි වන්න (Not an authorized sample lesson).', 403);
    }

    if (!lesson.video_path) {
      return errorResponse(res, 'මෙම ආදර්ශ පාඩමට වීඩියෝවක් ඇතුළත් කර නොමැත.', 404);
    }

    const resolvedPath = resolveVideoDiskPath(lesson.video_path);
    if (!resolvedPath) {
      return errorResponse(res, 'ආදර්ශ වීඩියෝ ගොනුව සර්වරයේ හමු නොවීය.', 404);
    }

    pipeVideoStream(resolvedPath, req, res);
  } catch (error) {
    console.error('Sample preview streaming error:', error);
    if (!res.headersSent) {
      return errorResponse(res, 'ආදර්ශ වීඩියෝව ධාවනය කිරීමේදී දෝෂයක් සිදු විය.', 500);
    }
  }
}

/**
 * Admin: Upload Paid Course Video File
 */
async function adminUploadVideo(req, res) {
  try {
    if (!req.file) {
      return errorResponse(res, 'කරුණාකර වීඩියෝ ගොනුවක් තෝරන්න (Please select a video file).', 400);
    }

    const relativePath = `/uploads/videos/${req.file.filename}`;

    return successResponse(
      res,
      {
        filename: req.file.filename,
        video_path: relativePath,
        size_bytes: req.file.size,
        mime_type: req.file.mimetype,
        is_sample: 0
      },
      'පාඨමාලා වීඩියෝව සාර්ථකව Upload කරන ලදි (Course video uploaded successfully)!',
      201
    );
  } catch (error) {
    console.error('Admin upload video error:', error);
    return errorResponse(res, 'වීඩියෝව Upload කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Upload Free Sample Lesson Video File (Stored under module folder)
 */
async function adminUploadSampleVideo(req, res) {
  try {
    if (!req.file) {
      return errorResponse(res, 'කරුණාකර ආදර්ශ වීඩියෝ ගොනුවක් තෝරන්න (Please select a sample video file).', 400);
    }

    let moduleSlug = (req.body.module_slug || req.query.module_slug || 'claude-basic').toLowerCase().trim();
    if (!sampleModules.includes(moduleSlug)) {
      moduleSlug = 'claude-basic';
    }

    const relativePath = `/uploads/sample-lessons/${moduleSlug}/${req.file.filename}`;

    return successResponse(
      res,
      {
        filename: req.file.filename,
        video_path: relativePath,
        module_slug: moduleSlug,
        size_bytes: req.file.size,
        mime_type: req.file.mimetype,
        is_sample: 1
      },
      'නොමිලේ ආදර්ශ වීඩියෝව සාර්ථකව Upload කරන ලදි (Sample video uploaded successfully)!',
      201
    );
  } catch (error) {
    console.error('Admin upload sample video error:', error);
    return errorResponse(res, 'ආදර්ශ වීඩියෝව Upload කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: List All Video Files (Both Paid and Sample)
 */
async function adminListVideos(req, res) {
  try {
    const videoFiles = [];

    // Get lessons with assigned video paths
    const [assignedLessons] = await pool.query(
      `SELECT l.id, l.title, l.video_path, l.is_sample, c.title AS course_title 
       FROM lessons l 
       JOIN courses c ON l.course_id = c.id 
       WHERE l.video_path IS NOT NULL`
    );

    const assignmentMap = {};
    assignedLessons.forEach(l => {
      assignmentMap[l.video_path] = l;
      const fname = path.basename(l.video_path);
      if (!assignmentMap[fname]) assignmentMap[fname] = l;
    });

    // 1. Scan regular paid videos
    if (fs.existsSync(videosDir)) {
      const files = fs.readdirSync(videosDir);
      for (const file of files) {
        const fullPath = path.join(videosDir, file);
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          const vPath = `/uploads/videos/${file}`;
          videoFiles.push({
            filename: file,
            video_path: vPath,
            folder: 'videos',
            is_sample: 0,
            size_mb: (stat.size / (1024 * 1024)).toFixed(2),
            created_at: stat.birthtime,
            assigned_to: assignmentMap[vPath] || assignmentMap[file] || null
          });
        }
      }
    }

    // 2. Scan sample lessons subfolders
    if (fs.existsSync(sampleLessonsDir)) {
      for (const mod of sampleModules) {
        const modDir = path.join(sampleLessonsDir, mod);
        if (fs.existsSync(modDir)) {
          const sampleFiles = fs.readdirSync(modDir);
          for (const sFile of sampleFiles) {
            const sFullPath = path.join(modDir, sFile);
            const sStat = fs.statSync(sFullPath);
            if (sStat.isFile()) {
              const svPath = `/uploads/sample-lessons/${mod}/${sFile}`;
              videoFiles.push({
                filename: sFile,
                video_path: svPath,
                folder: `sample-lessons/${mod}`,
                is_sample: 1,
                module_slug: mod,
                size_mb: (sStat.size / (1024 * 1024)).toFixed(2),
                created_at: sStat.birthtime,
                assigned_to: assignmentMap[svPath] || null
              });
            }
          }
        }
      }
    }

    // Sort newest first
    videoFiles.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return successResponse(res, { videos: videoFiles });
  } catch (error) {
    console.error('Admin list videos error:', error);
    return errorResponse(res, 'වීඩියෝ ලැයිස්තුව ලබා ගැනීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

/**
 * Admin: Delete Video File
 */
async function adminDeleteVideo(req, res) {
  try {
    const filename = req.params.filename;
    const { folder, module_slug } = req.query;

    if (!filename) {
      return errorResponse(res, 'ගොනු නාමයක් ලබා දී නැත.', 400);
    }

    const safeName = path.basename(filename);
    let resolvedPath;

    if (folder && folder.startsWith('sample-lessons')) {
      const parts = folder.split('/');
      const mod = parts[1] || module_slug || 'claude-basic';
      resolvedPath = path.resolve(sampleLessonsDir, mod, safeName);
      if (!resolvedPath.startsWith(sampleLessonsDir)) {
        return errorResponse(res, 'අවලංගු මාර්ගයකි.', 400);
      }
    } else {
      resolvedPath = path.resolve(videosDir, safeName);
      if (!resolvedPath.startsWith(videosDir)) {
        return errorResponse(res, 'අවලංගු මාර්ගයකි.', 400);
      }
    }

    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }

    // Clear video_path from lessons using it
    await pool.query(
      `UPDATE lessons SET video_path = NULL WHERE video_path LIKE ?`,
      [`%${safeName}`]
    );

    return successResponse(res, null, 'වීඩියෝ ගොනුව සාර්ථකව ඉවත් කරන ලදි (Video deleted successfully).');
  } catch (error) {
    console.error('Admin delete video error:', error);
    return errorResponse(res, 'වීඩියෝව ඉවත් කිරීමේදී දෝෂයක් සිදු විය.', 500);
  }
}

module.exports = {
  streamLessonVideo,
  previewSampleVideo,
  adminUploadVideo,
  adminUploadSampleVideo,
  adminListVideos,
  adminDeleteVideo
};
