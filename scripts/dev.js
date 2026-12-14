#!/usr/bin/env node
// Local preview: rebuilds on every change and reloads the browser.
//   npm run dev   ->  http://localhost:4321

import { spawn } from 'node:child_process';
import { createReadStream, watch } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT) || 4321;
const clients = new Set();

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function build() {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(root, 'scripts', 'build.js'), '--dev'], { stdio: 'inherit' });
    p.on('exit', (code) => resolve(code === 0));
  });
}

let timer;
let building = Promise.resolve();
function rebuild() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    building = building.then(async () => {
      if (await build()) for (const res of clients) res.write('data: reload\n\n');
    });
  }, 80);
}

async function resolveFile(urlPath) {
  let p = path.normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  let file = path.join(dist, p);
  if (!file.startsWith(dist)) return null;
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = path.join(file, 'index.html');
    await stat(file);
    return file;
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  await building;
  const file = await resolveFile(req.url);
  if (!file) {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    createReadStream(path.join(dist, '404.html')).on('error', () => res.end('Not found')).pipe(res);
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});

await build();
for (const target of ['src', 'site.config.js']) {
  watch(path.join(root, target), { recursive: true }, rebuild);
}
server.listen(port, () => console.log(`\nPreview: http://localhost:${port}  (Ctrl+C to stop)\n`));
