/**
 * Simple HTTP Server for Georgia BMLT Counties Map
 * 
 * This script creates a local web server to serve the map application
 * with proper CORS headers for loading JSON data files.
 */

import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { extname, join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = 3000;
const HOST = 'localhost';

// MIME types for different file extensions
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

function getMimeType(filepath) {
  const ext = extname(filepath).toLowerCase();
  return mimeTypes[ext] || 'application/octet-stream';
}

function serveFile(res, filepath) {
  try {
    if (!existsSync(filepath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('File not found');
      return;
    }

    const content = readFileSync(filepath);
    const mimeType = getMimeType(filepath);
    
    res.writeHead(200, { 
      'Content-Type': mimeType,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(content);
  } catch (error) {
    console.error('Error serving file:', filepath, error);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal server error');
  }
}

const server = createServer((req, res) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  
  let requestedPath = req.url === '/' ? '/map.html' : req.url;
  
  // Remove query parameters
  requestedPath = requestedPath.split('?')[0];
  
  // Security: prevent directory traversal
  if (requestedPath.includes('..') || requestedPath.includes('\\')) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }
  
  const filepath = join(__dirname, requestedPath);
  serveFile(res, filepath);
});

server.listen(PORT, HOST, () => {
  console.log(`🌐 Georgia BMLT Counties Map Server`);
  console.log(`   Server running at http://${HOST}:${PORT}/`);
  console.log(`   Map available at: http://${HOST}:${PORT}/map.html`);
  console.log(`   Press Ctrl+C to stop the server`);
  
  // Check if required files exist
  const requiredFiles = [
    'map.html',
    'georgia-map-data-simple.json'
  ];
  
  console.log(`\\n📁 Checking required files:`);
  requiredFiles.forEach(file => {
    const exists = existsSync(join(__dirname, file));
    console.log(`   ${exists ? '✅' : '❌'} ${file}`);
  });
  
  if (requiredFiles.every(file => existsSync(join(__dirname, file)))) {
    console.log(`\\n🚀 All files ready! Open http://${HOST}:${PORT}/ in your browser`);
  } else {
    console.log(`\\n⚠️  Some required files are missing. Run 'node map-data.js' first to generate data files.`);
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use. Try a different port or stop the other server.`);
  } else {
    console.error('❌ Server error:', err);
  }
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\\n👋 Shutting down server...');
  server.close(() => {
    console.log('✅ Server stopped');
    process.exit(0);
  });
});

export default server;