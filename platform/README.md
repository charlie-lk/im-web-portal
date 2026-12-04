# Premium Sinhala Educational Video Streaming Platform (EduStream)

A complete, full-stack educational video streaming web application designed specifically for Sri Lankan students. Built with **AngularJS 1.x**, **Node.js**, **Express.js**, and **MySQL**.

---

## 1. Project Overview & Architecture

### Core Technologies
- **Frontend**: AngularJS 1.8.x, HTML5 Video, CSS3, JavaScript (Served on **Port 4200**)
- **Backend**: Node.js & Express.js REST API, JWT, bcryptjs, Multer (Served on **Port 3000**)
- **Database**: MySQL via XAMPP (Port **3306**), phpMyAdmin on Apache (Port **8080**)
- **Language Style**: Natural mixture of Sinhala-first copy and familiar English technical terms.
- **Navigation**: Responsive **Top Navigation Bar ONLY** (No permanent sidebar).

---

## 2. Server Port Configuration Summary

| Component | Port | Description |
| :--- | :--- | :--- |
| **Frontend Web App** | `4200` | AngularJS 1.x Single Page Application |
| **Backend REST API** | `3000` | Express.js API & Protected Video Streaming |
| **MySQL Database** | `3306` | Relational database engine |
| **Apache / phpMyAdmin** | `8080` | XAMPP Database administration GUI |

---

## 3. Prerequisites

Before running the project, make sure you have:
1. **Node.js** (v18+ or v24+) & **npm**
2. **XAMPP** (with Apache and MySQL services installed)
3. A modern web browser (Chrome, Edge, Firefox)

---

## 4. Database Setup & Initialization

### Option A: Using the Automated Seed Script (Recommended)
1. Start **MySQL** in XAMPP.
2. In your terminal, navigate to the `backend` directory and run:
   ```bash
   cd backend
   npm run seed
   ```
   This will automatically create tables, insert the default Administrator, seed 5 educational courses with curriculum lessons, and configure sample watch progress.

### Option B: Using phpMyAdmin (Port 8080)
1. Open your browser and navigate to: `http://localhost:8080/phpmyadmin`
2. Create a database named: `sinhala_education_platform`
3. Click on the **Import** tab.
4. Choose `database/schema.sql` (or `database/seed.sql`) from this project directory.
5. Click **Go** to execute and import the schema.

---

## 5. Backend Setup & Startup

1. Open a terminal in the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
3. Configure the `.env` file (already configured for local development):
   ```env
   PORT=3000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:4200
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=sinhala_education_platform
   JWT_SECRET=sinhala_educational_streaming_jwt_secret_dev_key_2026!
   OTP_DELIVERY_MODE=mock
   OTP_EXPIRY_MINUTES=5
   OTP_MAX_ATTEMPTS=3
   OTP_COOLDOWN_SECONDS=60
   ```
4. Start the Express server:
   ```bash
   npm start
   ```
5. Confirm that the terminal displays:
   ```text
   ✅ Connected to MySQL database: sinhala_education_platform
   🚀 Sinhala Educational Streaming Platform Backend Running
   📡 URL: http://localhost:3000
   ```

---

## 6. Frontend Setup & Startup

1. Open another terminal in the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the static frontend development server:
   ```bash
   npm start
   ```
4. Open your web browser and navigate to:
   ```
   http://localhost:4200
   ```

---

## 7. Development OTP Testing Procedure (No SMS Gateway Needed)

The application includes an **OTP Delivery Abstraction**. In development mode (`OTP_DELIVERY_MODE=mock`), generated 6-digit random OTPs are printed directly to the backend terminal for seamless local testing.

### Testing Student Registration:
1. Open `http://localhost:4200/#!/student/register`.
2. Enter your Full Name (e.g. `කසුන් පෙරේරා`) and a valid Sri Lankan phone number (e.g. `0771234567` or `0712345678`).
3. Click **"OTP කේතය ලබාගන්න (Send OTP)"**.
4. Check the backend terminal console. You will see a banner like this:
   ```text
   ============================================================
   🔔 [DEV OTP DELIVERY - LOCAL DEVELOPMENT TEST ONLY]
   📱 Phone Number : 0712345678
   🎯 Purpose      : registration (ගිණුම ලියාපදිංචි කිරීම)
   🔑 OTP CODE     : >>>  482915  <<<
   ⏳ Valid For    : 5 Minutes
   ============================================================
   ```
5. Copy the 6-digit code (`482915`) and type it into the 6 OTP input boxes on the website.
6. Click **"තහවුරු කර ගිණුම සාදන්න (Verify & Register)"**.
7. The student account is created and you are redirected to the **Student Dashboard**!

### Testing Student Login:
1. Open `http://localhost:4200/#!/student/login`.
2. Enter your registered phone number (e.g. `0771234567`).
3. Click **"OTP කේතය ලබාගන්න (Send OTP)"**.
4. Check the backend terminal for the newly generated OTP.
5. Enter the code and click **"තහවුරු කර පිවිසෙන්න (Verify & Login)"**.

### Production Safety Enforcement:
- If `NODE_ENV=production` and `OTP_DELIVERY_MODE=mock`, the backend immediately refuses to run to protect student security.
- OTPs are stored in MySQL as cryptographic hashes (`bcryptjs`), **never in plain text**.
- Cooldown timer (60s) prevents spamming OTP requests.

---

## 8. Default Administrator Credentials

To access the Admin Management Portal:
- **URL**: `http://localhost:4200/#!/admin/login`
- **Email / Identifier**: `admin@edustream.lk`
- **Password**: `Admin@1234`

### Administrator Features:
- **Admin Dashboard**: Live metrics from MySQL (Total Students, Total Courses, Total Lessons, Uploaded Videos).
- **Course Management**: Create, edit, publish/unpublish, and delete courses.
- **Lesson Management**: Add lessons to courses, order lessons, assign video files, and set durations.
- **Video Management**: Upload MP4/WEBM video files with progress indicator and delete video files.
- **Student Management**: View all registered students, phone verification status, and watch activity.

---

## 9. Protected Educational Video Streaming & Continue Watching

### Streaming Mechanics:
1. Uploaded video files are saved to `backend/uploads/videos/` outside public frontend access.
2. The HTML5 video player requests chunks via `/api/videos/stream/:lessonId?token=...`.
3. The Express backend validates the user's JWT token and ensures the lesson is published.
4. The server responds with **HTTP 206 Partial Content**, sending `Content-Range`, `Accept-Ranges: bytes`, and streaming via Node.js readable streams. This enables instant video seeking without buffering the entire file.

### Playback Position Autosave & Resume:
- Every 5 seconds during playback, when paused, or upon navigating away, the player saves the student's playback position to the `watch_history` table in MySQL.
- When reopening a lesson, the player automatically restores playback to the exact second where the student paused.
- Once the student reaches 90% of the lesson duration, the lesson is marked as **Completed**.

---

## 10. Future SMS Gateway Integration

To plug in a real Sri Lankan SMS Gateway (e.g., Mobitel, Dialog, Textware, ShoutOUT) in production:
1. Open `backend/services/otpService.js`.
2. Locate the `SmsOTPDeliveryProvider` class:
   ```javascript
   class SmsOTPDeliveryProvider extends OTPDeliveryProvider {
     async sendOTP(phoneNumber, otp, purpose) {
       // Call your SMS Provider HTTP API here
     }
   }
   ```
3. Set `OTP_DELIVERY_MODE=sms` in your `.env` file.
4. Registration, verification, attempt limits, and session issuance remain completely unchanged.

---

## 11. Automated Test Suite

To run all 29 automated end-to-end integration tests:
```bash
node backend/test-suite.js
```

All 29 tests verify:
- API health & course listings
- Search & category filtering
- Admin login & role authorization
- Student registration & login OTP flows
- Rate limit cooldown & invalid OTP rejections
- HTTP 206 Range video streaming
- Watch progress saving & resuming
- Student dashboard data persistence
