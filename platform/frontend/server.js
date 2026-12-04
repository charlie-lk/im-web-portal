const express = require('express');
const path = require('path');

const app = express();
const PORT = 4200;

// Serve static frontend files
app.use(express.static(path.join(__dirname)));

// Proxy or forward uploads to backend if requested directly
// Or frontend directly references http://localhost:3000/uploads/...
app.use('/uploads', express.static(path.join(__dirname, '..', 'backend', 'uploads')));

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n============================================================`);
  console.log(`🌐 Sinhala Educational Streaming Frontend Server Running`);
  console.log(`🖥️ Access URL: http://localhost:${PORT}`);
  console.log(`⚡ Connected to Backend API: http://localhost:3000/api`);
  console.log(`============================================================\n`);
});
