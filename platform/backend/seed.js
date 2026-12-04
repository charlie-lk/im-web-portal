require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./config/db');

async function seedDatabase() {
  console.log('🌱 Starting database seeding for Sinhala Educational Platform...');

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Seed Administrator
    const adminEmail = process.env.ADMIN_DEFAULT_EMAIL || 'admin@edustream.lk';
    const adminPhone = process.env.ADMIN_DEFAULT_PHONE || '0770000000';
    const adminPass = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@1234';
    const adminName = process.env.ADMIN_DEFAULT_NAME || 'System Administrator';

    const adminHash = await bcrypt.hash(adminPass, 10);

    const [adminExists] = await connection.query(
      'SELECT id FROM users WHERE email = ? OR phone_number = ?',
      [adminEmail, adminPhone]
    );

    let adminId;
    if (adminExists.length === 0) {
      const [adminRes] = await connection.query(
        `INSERT INTO users (name, phone_number, phone_verified, email, password_hash, role)
         VALUES (?, ?, 1, ?, ?, 'admin')`,
        [adminName, adminPhone, adminEmail, adminHash]
      );
      adminId = adminRes.insertId;
      console.log(`✅ Admin user seeded: ${adminEmail} (ID: ${adminId})`);
    } else {
      adminId = adminExists[0].id;
      await connection.query(
        `UPDATE users SET password_hash = ?, role = 'admin', phone_verified = 1 WHERE id = ?`,
        [adminHash, adminId]
      );
      console.log(`ℹ️ Admin user updated: ${adminEmail} (ID: ${adminId})`);
    }

    // 2. Seed Demonstration Student
    const testStudentPhone = '0771234567';
    const testStudentName = 'කසුන් පෙරේරා (Kasun Perera)';

    const [studentExists] = await connection.query(
      'SELECT id FROM users WHERE phone_number = ?',
      [testStudentPhone]
    );

    let studentId;
    if (studentExists.length === 0) {
      const [studRes] = await connection.query(
        `INSERT INTO users (name, phone_number, phone_verified, role)
         VALUES (?, ?, 1, 'student')`,
        [testStudentName, testStudentPhone]
      );
      studentId = studRes.insertId;
      console.log(`✅ Demo student seeded: ${testStudentPhone} - ${testStudentName} (ID: ${studentId})`);
    } else {
      studentId = studentExists[0].id;
      console.log(`ℹ️ Demo student exists: ${testStudentPhone} (ID: ${studentId})`);
    }

    // 3. Clear existing courses & lessons if re-seeding
    await connection.query('DELETE FROM watch_history');
    await connection.query('DELETE FROM lessons');
    await connection.query('DELETE FROM courses');

    // 4. Seed Course (ONE Master Course composed of 6 Modules)
    const coursesData = [
      {
        title: 'Module 1: Claude Basic',
        slug: 'claude-basic',
        category: 'Claude AI',
        description: 'Claude AI හි මූලික ක්‍රියාකාරීත්වය, Prompt සැකසීමේ මූලධර්ම සහ Claude 3.5 Sonnet භාවිතයෙන් කාර්යක්ෂමව වැඩ කරන ආකාරය මුල සිට ඉගෙන ගන්න.',
        thumbnail_path: '/uploads/thumbnails/ict.svg',
        is_published: 1,
        lessons: [
          {
            title: '1.1 Introduction to Claude & Interface Overview (Claude හැඳින්වීම සහ අතුරුමුහුණත)',
            description: 'Claude ගිණුමක් සකසා ගැනීම, Artifacts සහ Chat window හඳුනා ගැනීම.',
            video_path: '/uploads/sample-lessons/claude-basic/sample-lesson.mp4',
            duration_seconds: 180,
            lesson_order: 1,
            is_sample: 1
          },
          {
            title: '1.2 Core Prompting Principles & Effective Instructions (නිවැරදි Prompt සැකසුම)',
            description: 'AI වෙතින් නිශ්චිත ප්‍රතිචාර ලබා ගැනීමට Structure සහ Instructions ලබා දෙන ආකාරය.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 240,
            lesson_order: 2,
            is_sample: 0
          },
          {
            title: '1.3 Document Analysis & Context Window Mastery (විශාල ලේඛන සහ PDF විශ්ලේෂණය)',
            description: 'පොත්, වාර්තා සහ ලිපිගොනු upload කර ක්ෂණික තොරතුරු සාරාංශ ලබා ගැනීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 300,
            lesson_order: 3,
            is_sample: 0
          }
        ]
      },
      {
        title: 'Module 2: Claude Advanced',
        slug: 'claude-advanced',
        category: 'Claude AI',
        description: 'Claude Projects, Custom Instructions, Artifacts මගින් Interactive Apps නිර්මාණය සහ සංකීර්ණ තාක්ෂණික ගැටළු විසඳීම.',
        thumbnail_path: '/uploads/thumbnails/webdev.svg',
        is_published: 1,
        lessons: [
          {
            title: '2.1 Mastering Interactive Artifacts & Web Code (Artifacts මගින් Apps නිර්මාණය)',
            description: 'Claude Artifacts භාවිතයෙන් HTML/JS Widgets, Games සහ Dashboards සාදන ආකාරය.',
            video_path: '/uploads/sample-lessons/claude-advanced/sample-lesson.mp4',
            duration_seconds: 210,
            lesson_order: 1,
            is_sample: 1
          },
          {
            title: '2.2 Building Knowledge Bases with Claude Projects (Custom Project Knowledge)',
            description: 'ඔබේ ව්‍යාපාරයට හෝ අධ්‍යාපනයට අවශ්‍ය Knowledge Base සකස් කර ගැනීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 320,
            lesson_order: 2,
            is_sample: 0
          },
          {
            title: '2.3 Complex Multi-step Workflows & Logic (සංකීර්ණ තාර්කික විශ්ලේෂණ)',
            description: 'බහුවිධ පියවරයන් සහිත ක්‍රියාවලි ස්වයංක්‍රීය කිරීම සහ තාර්කික නිගමන.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 360,
            lesson_order: 3,
            is_sample: 0
          }
        ]
      },
      {
        title: 'Module 3: Communication with AI',
        slug: 'communication-with-ai',
        category: 'Prompt Engineering',
        description: 'AI සමග ගැඹුරු සහ අර්ථවත් සංවාද පැවැත්වීම, Persona නිර්මාණය, Voice & Tone පාලනය සහ Context Management.',
        thumbnail_path: '/uploads/thumbnails/english.svg',
        is_published: 1,
        lessons: [
          {
            title: '3.1 Persona Engineering & Adaptive Tone (AI Persona සහ හඬ පාලනය)',
            description: 'විවිධ වෘත්තීය භූමිකාවන් (Lawyer, Copywriter, Teacher) අනුව AI හැඩගස්වා ගැනීම.',
            video_path: '/uploads/sample-lessons/communication-with-ai/sample-lesson.mp4',
            duration_seconds: 200,
            lesson_order: 1,
            is_sample: 1
          },
          {
            title: '3.2 Few-Shot Prompting & Edge Cases (උදාහරණ ලබාදී නිවැරදි ප්‍රතිචාර ගැනීම)',
            description: 'AI එකට නිශ්චිත රටාවක් කියා දීම සඳහා Few-shot Examples යොදා ගන්නා ආකාරය.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 270,
            lesson_order: 2,
            is_sample: 0
          },
          {
            title: '3.3 Iterative Refinement & Hallucination Prevention (දෝෂ මගහැර නිවැරදි තොරතුරු තහවුරු කිරීම)',
            description: 'AI දෙන තොරතුරු වල නිරවද්‍යතාව පරීක්ෂා කිරීම සහ සංශෝධනය.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 280,
            lesson_order: 3,
            is_sample: 0
          }
        ]
      },
      {
        title: 'Module 4: Generative AI',
        slug: 'generative-ai',
        category: 'Generative AI',
        description: 'Visuals, Images, Audio, Video සහ Text නිර්මාණශීලීව ජනනය කිරීමේ නවීනතම Generative AI මෙවලම් සහ ශිල්පක්‍රම.',
        thumbnail_path: '/uploads/thumbnails/calculus.svg',
        is_published: 1,
        lessons: [
          {
            title: '4.1 Overview of Modern Generative AI Ecosystem (Generative AI මෙවලම් පද්ධතිය)',
            description: 'Midjourney, DALL-E, Suno සහ Runway වැනි නවීන නිර්මාණ මෙවලම් පිළිබඳ හැඳින්වීම.',
            video_path: '/uploads/sample-lessons/generative-ai/sample-lesson.mp4',
            duration_seconds: 220,
            lesson_order: 1,
            is_sample: 1
          },
          {
            title: '4.2 Visual Prompting & High-Resolution Image Creation (චිත්‍ර සහ ග්‍රැෆික් නිර්මාණය)',
            description: 'කැමරා කෝණ, ආලෝකය සහ Style Prompts භාවිතයෙන් විශිෂ්ට Visuals සෑදීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 310,
            lesson_order: 2,
            is_sample: 0
          },
          {
            title: '4.3 AI Audio, Voice Synthesis & Multimodal Assets (ශබ්ද සහ වීඩියෝ ජනනය)',
            description: 'AI කටහඬවල්, සංගීතය සහ වීඩියෝ ක්ලිප් පහසුවෙන් සාදා ගැනීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 350,
            lesson_order: 3,
            is_sample: 0
          }
        ]
      },
      {
        title: 'Module 5: AI for Students',
        slug: 'ai-for-students',
        category: 'Education & Productivity',
        description: 'සිසුන්ගේ විභාග ජයග්‍රහණයට, සටහන් සාරාංශකරණයට, පර්යේෂණ පත්‍රිකා සහ ස්මාර්ට් ඉගෙනුම් ක්‍රමවේද සඳහා AI යොදා ගැනීම.',
        thumbnail_path: '/uploads/thumbnails/math.svg',
        is_published: 1,
        lessons: [
          {
            title: '5.1 Smart Note Summarization & Exam Flashcards (පාඩම් සාරාංශ සහ මතක කාඩ්පත්)',
            description: 'පොත් සහ දීර්ඝ සටහන් වලින් විභාගයට වැදගත් කරුණු සහ ප්‍රශ්න පත්‍ර ස්වයංක්‍රීයව සකස් කිරීම.',
            video_path: '/uploads/sample-lessons/ai-for-students/sample-lesson.mp4',
            duration_seconds: 190,
            lesson_order: 1,
            is_sample: 1
          },
          {
            title: '5.2 Academic Research & Citation Management (පර්යේෂණ සහ නිබන්ධන සහාය)',
            description: 'විද්‍යාත්මක ලිපි සෙවීම, සාරාංශ කියවීම සහ නිවැරදි Citations සකස් කිරීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 260,
            lesson_order: 2,
            is_sample: 0
          },
          {
            title: '5.3 Personalized 24/7 AI Tutor for STEM & Coding (ගණිතය සහ Coding සඳහා පෞද්ගලික ගුරුවරයෙක්)',
            description: 'ගැටළු පියවරෙන් පියවර තේරුම් කරදෙන පෞද්ගලික AI අධ්‍යාපන සහායකයෙක් සාදා ගැනීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 330,
            lesson_order: 3,
            is_sample: 0
          }
        ]
      },
      {
        title: 'Module 6: Marketing with AI',
        slug: 'marketing-with-ai',
        category: 'Marketing & Growth',
        description: 'ව්‍යාපාරික දියුණුව, සමාජ මාධ්‍ය ප්‍රචාරණය, Copywriting සහ Marketing Funnels සඳහා AI උපරිමයෙන් භාවිත කරන ආකාරය.',
        thumbnail_path: '/uploads/thumbnails/ict.svg',
        is_published: 1,
        lessons: [
          {
            title: '6.1 High-Converting Ad Copy & Social Posts (ආකර්ශනීය දැන්වීම් පිටපත් රචනය)',
            description: 'Facebook, Instagram, LinkedIn සඳහා පාරිභෝගික ආකර්ෂණය දිනාගන්නා Post සහ Ads ලිවීම.',
            video_path: '/uploads/sample-lessons/marketing-with-ai/sample-lesson.mp4',
            duration_seconds: 200,
            lesson_order: 1,
            is_sample: 1
          },
          {
            title: '6.2 Content Calendar & Multi-Platform Strategy (මාසික අන්තර්ගත සැලසුම් සකස් කිරීම)',
            description: 'දින 30 ක සමාජ මාධ්‍ය කාලසටහන් මිනිත්තු කිහිපයකින් සැලසුම් කිරීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 290,
            lesson_order: 2,
            is_sample: 0
          },
          {
            title: '6.3 Email Marketing Automation & Sales Funnels (ඊමේල් අලෙවිකරණ ක්‍රමවේද)',
            description: 'පාරිභෝගිකයින් වෙත යවන Follow-up ඊමේල් සහ Sales Sequences ස්වයංක්‍රීය කිරීම.',
            video_path: '/uploads/videos/demo-sample.mp4',
            duration_seconds: 340,
            lesson_order: 3,
            is_sample: 0
          }
        ]
      }
    ];

    let firstLessonId = null;
    let secondLessonId = null;

    for (const c of coursesData) {
      const [courseRes] = await connection.query(
        `INSERT INTO courses (title, slug, description, category, thumbnail_path, is_published)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [c.title, c.slug, c.description, c.category, c.thumbnail_path, c.is_published]
      );
      const courseId = courseRes.insertId;

      for (const l of c.lessons) {
        const [lessRes] = await connection.query(
          `INSERT INTO lessons (course_id, title, description, video_path, duration_seconds, lesson_order, is_published, is_sample)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
          [courseId, l.title, l.description, l.video_path, l.duration_seconds, l.lesson_order, l.is_sample]
        );

        if (!firstLessonId) {
          firstLessonId = lessRes.insertId;
        } else if (!secondLessonId) {
          secondLessonId = lessRes.insertId;
        }
      }
    }

    console.log(`✅ Seeded ${coursesData.length} educational courses with lessons!`);

    // 5. Seed initial watch progress for Kasun Perera so Continue Watching has data
    if (studentId && firstLessonId) {
      await connection.query(
        `INSERT INTO watch_history (user_id, lesson_id, last_position_seconds, completed, last_watched_at)
         VALUES (?, ?, 45, 0, NOW())`,
        [studentId, firstLessonId]
      );
    }
    if (studentId && secondLessonId) {
      await connection.query(
        `INSERT INTO watch_history (user_id, lesson_id, last_position_seconds, completed, last_watched_at)
         VALUES (?, ?, 240, 1, DATE_SUB(NOW(), INTERVAL 1 HOUR))`,
        [studentId, secondLessonId]
      );
    }
    console.log(`✅ Seeded sample watch progress for test student.`);

    await connection.commit();
    console.log('🎉 Database seeding completed successfully!\n');
    process.exit(0);
  } catch (error) {
    await connection.rollback();
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    connection.release();
  }
}

seedDatabase();
