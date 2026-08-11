const http = require('http');
const fs = require('fs');
const path = require('path');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
http.createServer((req, res) => {
  const f = path.join(process.cwd(), req.url === '/' ? 'index.html' : req.url);
  try {
    const b = fs.readFileSync(f);
    res.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' });
    res.end(b);
  } catch (e) { res.writeHead(404); res.end('404'); }
}).listen(8877, () => console.log('server up on 8877'));
