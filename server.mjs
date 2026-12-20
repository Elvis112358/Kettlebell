import { gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('./public/index.html', import.meta.url));
const cache = new Map();
function send(req,res,data,type) {
  const encoded = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const key = req.url.split('?')[0];
  if (encoded && !cache.has(key)) cache.set(key,gzipSync(data));
  const payload = encoded ? cache.get(key) : data;
  const tag = '"'+payload.length+'-'+(process.env.RAILWAY_GIT_COMMIT_SHA||boot)+'"';
  const headers = {'Cache-Control':'no-cache','Content-Type':type,'Vary':'Accept-Encoding','ETag':tag,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
  if(req.headers['if-none-match']===tag) return res.writeHead(304,headers).end();
  if(encoded)headers['Content-Encoding']='gzip';
  res.writeHead(200,headers).end(payload);
}
const boot = Date.now();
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
  const motion = /^\/move(?:[1-9]|1[0-8])\.json$/.test(path);
  if (motion || path === '/athlete.json' || path === '/three.js' || path === '/coach.js') {
    const file = motion ? './public'+path : path === '/athlete.json' ? './public/athlete.json' : path === '/three.js' ? './node_modules/three/build/three.module.min.js' : './public/coach.js';
    readFile(new URL(file, import.meta.url)).then(data => {
      send(req,res,data,motion || path === '/athlete.json' ? 'application/json' : 'text/javascript');
    }).catch(() => res.writeHead(404).end());
    return;
  }
  if (path !== '/' && path !== '/index.html') {
    res.writeHead(404).end();
    return;
  }
  send(req,res,html,'text/html; charset=utf-8');
}).listen(port, '0.0.0.0');
