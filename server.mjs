import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('./public/index.html', import.meta.url));
const port = Number(process.env.PORT || 3000);

createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (path === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  if (path === '/athlete.json' || path === '/three.js' || path === '/coach.js') {
    const file = path === '/athlete.json' ? './public/athlete.json' : path === '/three.js' ? './node_modules/three/build/three.module.min.js' : './public/coach.js';
    readFile(new URL(file, import.meta.url)).then(data => {
      res.writeHead(200, { 'Content-Type': path === '/athlete.json' ? 'application/json' : 'text/javascript', 'Cache-Control': 'no-cache' }).end(data);
    }).catch(() => res.writeHead(404).end());
    return;
  }
  if (path !== '/' && path !== '/index.html') {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  }).end(html);
}).listen(port, '0.0.0.0');
