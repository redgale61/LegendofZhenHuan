const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = parseInt(process.env.PORT || process.argv[2] || '8080', 10);
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  let filePath = parsedUrl.pathname;

  if (filePath === '/') {
    filePath = '/index.html';
  }

  const fullPath = path.join(ROOT_DIR, filePath);
  const normalizedPath = path.normalize(fullPath);

  if (!normalizedPath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(normalizedPath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        const indexPath = path.join(ROOT_DIR, 'index.html');
        fs.readFile(indexPath, (err2, data2) => {
          if (err2) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('File not found: ' + filePath);
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data2);
          }
        });
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Server error: ' + err.code);
      }
      return;
    }

    const mimeType = getMimeType(normalizedPath);
    res.writeHead(200, {
      'Content-Type': mimeType,
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
}

const server = http.createServer(handleRequest);

server.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log('========================================');
  console.log('  蜘蛛纸牌游戏服务器已启动');
  console.log('========================================');
  console.log('');
  console.log('  本地访问: http://localhost:' + PORT);
  console.log('  局域网访问: http://' + localIP + ':' + PORT);
  console.log('');
  console.log('  按 Ctrl+C 停止服务器');
  console.log('========================================');
});

function getLocalIP() {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

process.on('SIGINT', () => {
  console.log('\n服务器已停止');
  process.exit(0);
});
