// Simple HTTP server for development
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 5174;
const DIST_DIR = path.join(__dirname, 'dist');

const server = http.createServer((req, res) => {
  // Parse URL
  const parsedUrl = url.parse(req.url, true);
  let pathname = parsedUrl.pathname;
  
  // Handle root
  if (pathname === '/') {
    pathname = '/index.html';
  }

  // Get file path
  let filePath = path.join(DIST_DIR, pathname);

  // Security: prevent path traversal
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  // Try to read file
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Try as directory with index.html
      const indexPath = path.join(filePath, 'index.html');
      fs.readFile(indexPath, (err2, data2) => {
        if (err2) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
          return;
        }
        res.writeHead(200, getContentType(indexPath));
        res.end(data2);
      });
      return;
    }

    res.writeHead(200, getContentType(filePath));
    res.end(data);
  });
});

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
  };
  return { 'Content-Type': types[ext] || 'application/octet-stream' };
}

server.listen(PORT, () => {
  console.log(`\n[DEV-SERVER] Serving dist/ on http://localhost:${PORT}`);
  console.log('[DEV-SERVER] Press Ctrl+C to stop\n');
});

module.exports = { server, PORT };
