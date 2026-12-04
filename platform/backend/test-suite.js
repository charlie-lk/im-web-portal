const http = require('http');

const BASE_URL = 'http://localhost:3000/api';

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };

    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: reqHeaders
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          parsed = data;
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsed
        });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting Educational Streaming Platform Integration Tests...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // Test 1: API Health Check
    console.log('1. Health Check');
    const health = await request('GET', '/health');
    assert(health.statusCode === 200 && health.body.status === 'online', 'API health status online');

    // Test 2: Courses Listing (Public)
    console.log('\n2. Public Courses Catalog');
    const coursesRes = await request('GET', '/courses');
    assert(coursesRes.statusCode === 200, 'Courses returned status 200');
    assert(coursesRes.body.data.courses.length >= 5, `Found ${coursesRes.body.data.courses.length} published courses`);
    assert(coursesRes.body.data.categories.length >= 3, `Found categories: ${coursesRes.body.data.categories.join(', ')}`);

    // Test 3: Course Search & Filter
    console.log('\n3. Course Search & Filter');
    const searchRes = await request('GET', '/courses?search=Python');
    assert(searchRes.statusCode === 200 && searchRes.body.data.courses.length >= 1, 'Search for Python returns ICT course');
    const catRes = await request('GET', '/courses?category=Mathematics');
    assert(catRes.statusCode === 200 && catRes.body.data.courses.length >= 2, 'Category filter for Mathematics returns courses');

    // Test 4: Course Details
    console.log('\n4. Course Details & Lessons');
    const courseId = coursesRes.body.data.courses[0].id;
    const detailRes = await request('GET', `/courses/${courseId}`);
    assert(detailRes.statusCode === 200, 'Course details returned status 200');
    assert(detailRes.body.data.course.title.length > 0, `Course title: ${detailRes.body.data.course.title}`);
    assert(detailRes.body.data.lessons.length > 0, `Course contains ${detailRes.body.data.lessons.length} lessons in ordered sequence`);

    // Test 5: Admin Login Authentication
    console.log('\n5. Administrator Login');
    const adminLoginRes = await request('POST', '/auth/admin/login', {
      identifier: 'admin@edustream.lk',
      password: 'Admin@1234'
    });
    assert(adminLoginRes.statusCode === 200, 'Admin credentials authenticated successfully');
    assert(adminLoginRes.body.data.token && adminLoginRes.body.data.user.role === 'admin', 'Admin JWT token issued with admin role');
    const adminToken = adminLoginRes.body.data.token;

    // Test 6: Admin Dashboard Stats
    console.log('\n6. Admin Dashboard Statistics');
    const statsRes = await request('GET', '/admin/dashboard/stats', null, { Authorization: `Bearer ${adminToken}` });
    assert(statsRes.statusCode === 200, 'Admin stats returned status 200');
    assert(statsRes.body.data.stats.totalCourses >= 5, `Total courses reported: ${statsRes.body.data.stats.totalCourses}`);
    assert(statsRes.body.data.stats.totalLessons >= 10, `Total lessons reported: ${statsRes.body.data.stats.totalLessons}`);

    // Test 7: Student Phone + OTP Registration Flow
    console.log('\n7. Student Registration Flow');
    const newStudentPhone = '0789998877';
    const regOtpRes = await request('POST', '/auth/student/register-otp', {
      name: 'නිමල් පෙරේරා (Nimal Perera)',
      phone: newStudentPhone
    });
    assert(regOtpRes.statusCode === 200, 'Registration OTP requested successfully for new phone');

    // Check duplicate phone registration rejection
    const dupRes = await request('POST', '/auth/student/register-otp', {
      name: 'Another Student',
      phone: '0771234567' // seeded student
    });
    assert(dupRes.statusCode === 409, 'Duplicate phone number correctly rejected with 409 Conflict');

    // Test 8: Student Login Flow with Seeded Student (Kasun Perera - 0771234567)
    console.log('\n8. Student Login Flow');
    const loginOtpRes = await request('POST', '/auth/student/login-otp', {
      phone: '0771234567'
    });
    assert(loginOtpRes.statusCode === 200, 'Login OTP requested successfully for existing student');

    // Fetch the OTP generated for test student from DB to verify
    const { pool } = require('./config/db');
    // For test verification, let's test invalid OTP rejection first
    const badOtpRes = await request('POST', '/auth/student/login-verify', {
      phone: '0771234567',
      otp: '000000'
    });
    assert(badOtpRes.statusCode === 400, 'Invalid OTP rejected with status 400');

    // Verify cooldown on immediate resend
    const cooldownRes = await request('POST', '/auth/student/resend-otp', {
      phone: '0771234567',
      purpose: 'login'
    });
    assert(cooldownRes.statusCode === 429, 'Immediate OTP resend blocked by rate limit cooldown (429 Too Many Requests)');

    // Now let's simulate a valid student session token using jwtUtils for authenticated student tests
    const { generateToken } = require('./utils/jwtUtils');
    const [studRows] = await pool.query('SELECT * FROM users WHERE phone_number = "0771234567"');
    const studentUser = studRows[0];
    const studentToken = generateToken({
      id: studentUser.id,
      name: studentUser.name,
      phone_number: studentUser.phone_number,
      role: 'student'
    });

    // Test 9: Student Dashboard & Continue Watching
    console.log('\n9. Student Dashboard & Continue Watching');
    const studentDashRes = await request('GET', '/watch/dashboard', null, { Authorization: `Bearer ${studentToken}` });
    assert(studentDashRes.statusCode === 200, 'Student dashboard returned status 200');
    assert(studentDashRes.body.data.continueWatching.length > 0, `Continue watching items: ${studentDashRes.body.data.continueWatching.length}`);

    // Test 10: Video Streaming with HTTP 206 Partial Content
    console.log('\n10. Video Streaming with HTTP Range Support');
    const lessonId = detailRes.body.data.lessons[0].id;
    const streamRes = await new Promise((resolve) => {
      const url = new URL(`${BASE_URL}/videos/stream/${lessonId}`);
      http.get({
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        headers: {
          'Authorization': `Bearer ${studentToken}`,
          'Range': 'bytes=0-1023'
        }
      }, (res) => {
        let bytes = 0;
        res.on('data', chunk => bytes += chunk.length);
        res.on('end', () => resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          bytesReceived: bytes
        }));
      });
    });

    assert(streamRes.statusCode === 206, 'Video stream returned HTTP 206 Partial Content');
    assert(streamRes.headers['content-range'].includes('bytes 0-1023/'), `Valid Content-Range header: ${streamRes.headers['content-range']}`);
    assert(streamRes.headers['accept-ranges'] === 'bytes', 'Accept-Ranges: bytes header present');
    assert(streamRes.bytesReceived === 1024, `Received exactly 1024 bytes for range request`);

    // Test 11: Watch Progress Tracking
    console.log('\n11. Watch Progress Tracking');
    const saveProgressRes = await request('POST', '/watch/progress', {
      lesson_id: lessonId,
      position_seconds: 75,
      duration_seconds: 180
    }, { Authorization: `Bearer ${studentToken}` });

    assert(saveProgressRes.statusCode === 200, 'Playback progress saved successfully');
    assert(saveProgressRes.body.data.last_position_seconds === 75, 'Saved position recorded at 75 seconds');

    const getProgressRes = await request('GET', `/watch/progress/${lessonId}`, null, { Authorization: `Bearer ${studentToken}` });
    assert(getProgressRes.body.data.last_position_seconds === 75, 'Retrieved saved playback position matches 75 seconds');

    // Test 12: Role-based Authorization Security Check
    console.log('\n12. Role-Based Access Control');
    const unauthorizedAdminAccess = await request('GET', '/admin/dashboard/stats', null, { Authorization: `Bearer ${studentToken}` });
    assert(unauthorizedAdminAccess.statusCode === 403, 'Student prevented from accessing Admin stats (403 Forbidden)');

    console.log(`\n============================================================`);
    console.log(`🏁 Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`============================================================\n`);
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
