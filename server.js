const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Directory that will be served. Files placed here (or mounted via Docker
// volume) will be publicly accessible.
const PUBLIC_DIR = path.join(__dirname, 'public');

// Serve static files with a few sane defaults.
app.use(
  express.static(PUBLIC_DIR, {
    dotfiles: 'ignore',   // don't serve hidden files (.env, .git, etc.)
    etag: true,
    lastModified: true,
    index: 'index.html',  // serve index.html for directory requests
    maxAge: '1h',          // browser cache lifetime
  })
);

// Basic health check endpoint.
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// 404 handler for anything not found in the static directory.
app.use((req, res) => {
  res.status(404).send('Not Found');
});

app.listen(PORT, () => {
  console.log(`File server running at http://localhost:${PORT}`);
  console.log(`Serving files from: ${PUBLIC_DIR}`);
});
