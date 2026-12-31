#!/usr/bin/env node
/**
 * Minimal static preview server for site-dist/ (no dependencies).
 * Listens on http://localhost:4175 by default and also mounts the site under
 * /cove/ so root-absolute 404 links behave like GitHub Pages project hosting.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..', 'site-dist');
const portArg = process.argv.find((arg) => /^--port=/.test(arg));
const port = Number(portArg ? portArg.split('=')[1] : process.env.PORT || 4175);
const host = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.zip': 'application/zip'
};

if (!existsSync(root)) {
  console.error('site-dist/ does not exist. Run "npm run build:site" first.');
  process.exit(1);
}

function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  let pathname = decoded;
  if (pathname === '/cove' || pathname.startsWith('/cove/')) {
    pathname = pathname.slice('/cove'.length) || '/';
  }
  const rel = normalize(pathname).replace(/^([/\\])+/, '');
  const full = resolve(root, rel);
  if (full !== root && !full.startsWith(root + sep)) return null;
  return full;
}

const server = createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }
  let full = safePath(req.url || '/');
  if (!full) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  if (existsSync(full) && statSync(full).isDirectory()) {
    const index = join(full, 'index.html');
    if (existsSync(index)) full = index;
  } else if (!existsSync(full) && existsSync(`${full}.html`)) {
    full = `${full}.html`;
  }

  const notFoundPage = join(root, '404.html');
  let status = 200;
  if (!existsSync(full) || statSync(full).isDirectory()) {
    status = 404;
    full = existsSync(notFoundPage) ? notFoundPage : null;
  }
  if (!full) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = extname(full).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const stat = statSync(full);
  const headers = {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
  res.writeHead(status, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(full).pipe(res);
});

server.listen(port, host, () => {
  console.log(`Cove site preview running:`);
  console.log(`  http://localhost:${port}/`);
  console.log(`  http://localhost:${port}/cove/   (simulates GitHub Pages base path)`);
  console.log(`Serving ${root}`);
});
