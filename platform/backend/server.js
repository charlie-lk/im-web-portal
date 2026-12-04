require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { testConnection } = require('./config/db');

// Route handlers
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const videoRoutes = require('./routes/videoRoutes');
const watchRoutes = require('./routes/watchRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4200';

// Middleware
app.use(morgan('dev'));

// CORS configuration allowing frontend port 4200 and standard headers
app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:4200', 'http://127.0.0.1:4200'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Range']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve course thumbnails statically (thumbnails are public assets)
app.use('/uploads/thumbnails', express.static(path.join(__dirname, 'uploads', 'thumbnails')));

// NOTE: Videos are strictly PROTECTED and served ONLY via /api/videos/stream/:lessonId with auth & range streaming.
// No static exposure for backend/uploads/videos!

// Root health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'Sinhala Educational Video Streaming Platform API',
    version: '1.0.0',
    time: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/watch', watchRoutes);
app.use('/api/admin', adminRoutes);

// 404 Handler for undefined API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'ඉල්ලූ API අන්ත ලක්ෂ්‍යය හමු නොවීය (Endpoint not found)'
  });
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'සර්වරයේ අභ්‍යන්තර දෝෂයක් සිදු විය (Internal Server Error)'
  });
});

// Start Server and Test Database
async function startServer() {
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.warn('⚠️ Warning: Database connection failed. Please ensure XAMPP MySQL is running on port 3306.');
  }

  const server = app.listen(PORT, () => {
    console.log(`\n============================================================`);
    console.log(`🚀 Sinhala Educational Streaming Platform Backend Running`);
    console.log(`📡 URL: http://localhost:${PORT}`);
    console.log(`🌐 Allowed Frontend: ${FRONTEND_URL}`);
    console.log(`🛡️ OTP Delivery Mode: ${process.env.OTP_DELIVERY_MODE || 'mock'}`);
    console.log(`============================================================\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ Error: Port ${PORT} is already in use by another process!`);
      console.error(`To free port ${PORT} on Windows PowerShell, run:`);
      console.error(`   Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT}).OwningProcess -Force\n`);
      process.exit(1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
}

startServer();
