const http = require('http');
const fs = require('fs');
const path = require('path');
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.cjs':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.pdf':'application/pdf', '.mp4':'video/mp4', '.webm':'video/webm', '.htm':'text/html; charset=utf-8', '.webp':'image/webp', '.gif':'image/gif', '.csv':'text/csv; charset=utf-8', '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
const root = path.resolve(__dirname, '../site');
const server = http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end(); }
  const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const headers = { 'Content-Type':types[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges':'bytes', 'Cache-Control':'no-cache' };
    const range = req.headers.range && req.headers.range.match(/bytes=(\d+)-(\d*)/);
    if (range) {
      const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) { res.writeHead(416); return res.end(); }
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
      headers['Content-Length'] = end - start + 1;
      res.writeHead(206, headers); fs.createReadStream(file, {start, end}).pipe(res);
    } else {
      headers['Content-Length'] = stat.size; res.writeHead(200, headers); fs.createReadStream(file).pipe(res);
    }
  });
});
const port = Number(process.env.COURSE_SITE_PORT || 18763);
server.listen(port, '127.0.0.1', () => console.log(`网站已启动：http://127.0.0.1:${port}/\n关闭此窗口即可停止服务。`));
server.on('error', e => console.error('启动失败：' + e.message));
