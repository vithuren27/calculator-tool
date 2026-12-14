#!/usr/bin/env node
// Static site build: renders every page to dist/, with no dependencies.
//   node scripts/build.js         production build
//   node scripts/build.js --dev   shows ad/affiliate placeholders and enables live reload

import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import site from '../site.config.js';
import { calculators } from '../src/content/index.js';
import { notFound, textPages } from '../src/content/pages.js';
import { calculatorPage, card, homePage, textPage } from '../src/templates/pages.js';
import { defaultsOf } from '../src/web/lib/fields.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (...p) => path.join(root, 'src', ...p);
const dist = path.join(root, 'dist');
const dev = process.argv.includes('--dev');
const started = Date.now();

async function files(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p)));
    else out.push(p);
  }
  return out.sort();
}

// One folder per build, named by a hash of its contents, so assets can be cached forever.
async function assetHash() {
  const h = createHash('sha256');
  for (const f of [...(await files(src('web'))), ...(await files(src('styles'))), ...(await files(src('static', 'fonts')))]) {
    h.update(path.relative(root, f));
    h.update(await readFile(f));
  }
  return h.digest('hex').slice(0, 10);
}

// Every module a calculator page loads, for <link rel="modulepreload">.
async function moduleGraph(entry) {
  const base = src('web');
  const seen = new Set();
  const visit = async (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const code = await readFile(path.join(base, rel), 'utf8');
    for (const [, spec] of code.matchAll(/^import[^'"]*['"](\.[^'"]+)['"]/gm)) {
      await visit(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec)));
    }
  };
  await visit('lib/app.js');
  await visit(`calculators/${entry}.js`);
  return [...seen];
}

function checkConfig() {
  const warn = [];
  if (!dev && /example\.com/.test(site.url)) warn.push('site.config.js: `url` is still example.com; canonical URLs and the sitemap will point there.');
  if (site.url.endsWith('/')) warn.push('site.config.js: remove the trailing slash from `url`.');
  if (!dev && !site.adsense.client) warn.push('AdSense is off (no `adsense.client`). Fine until you are approved.');
  const missing = Object.values(site.affiliates ?? {}).flat().filter((o) => !o.url).length;
  if (!dev && missing) warn.push(`${missing} affiliate offer(s) have no URL and are hidden.`);
  return warn;
}

async function write(rel, html) {
  const file = path.join(dist, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
}

async function build() {
  await rm(dist, { recursive: true, force: true });
  const hash = await assetHash();
  const assetDir = path.join(dist, 'assets', hash);
  await cp(src('web'), path.join(assetDir, 'js'), { recursive: true });
  await cp(src('static', 'fonts'), path.join(assetDir, 'fonts'), { recursive: true });
  const css = (await readFile(src('styles', 'site.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n/g, '\n');
  await writeFile(path.join(assetDir, 'site.css'), css);
  await cp(src('static', 'root'), dist, { recursive: true });

  const graphs = Object.fromEntries(await Promise.all(calculators.map(async (c) => [c.module, await moduleGraph(c.module)])));
  const nav = calculators.map((c) => ({ path: `/${c.slug}/`, label: c.nav }));
  const ctx = { assets: `/assets/${hash}`, dev, nav, modules: (m) => graphs[m] };

  // Teasers on cards use each calculator's default result.
  const all = [];
  for (const content of calculators) {
    const calc = await import(`../src/web/calculators/${content.module}.js`);
    const values = defaultsOf(calc.fields);
    all.push({ ...content, calc, teaser: content.teaser?.({ values, result: calc.compute(values) }) });
  }

  await write('index.html', homePage({ site, ctx, all }));
  for (const c of all) await write(`${c.slug}/index.html`, calculatorPage({ site, ctx, calc: c.calc, content: c, all }));
  for (const p of textPages(site)) await write(`${p.path.slice(1)}index.html`, textPage({ site, ctx, page: p }));
  await write('404.html', textPage({ site, ctx, page: { ...notFound, html: `${notFound.html}<ul class="cards">${all.map(card).join('')}</ul>` } }));

  const urls = [
    { loc: '/', lastmod: all.map((c) => c.updated).sort().pop() },
    ...all.map((c) => ({ loc: `/${c.slug}/`, lastmod: c.updated })),
    ...textPages(site).map((p) => ({ loc: p.path })),
  ];
  await write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${site.url}${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
      .join('\n')}\n</urlset>\n`,
  );
  await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
  if (site.adsense.client) await write('ads.txt', `google.com, ${site.adsense.client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
  // Cache headers for Cloudflare Pages and Netlify (ignored elsewhere).
  await write('_headers', `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);

  const count = (await files(dist)).filter((f) => f.endsWith('.html')).length;
  console.log(`Built ${count} pages into dist/ in ${Date.now() - started} ms${dev ? ' (dev mode)' : ''}.`);
  for (const w of checkConfig()) console.warn(`  note: ${w}`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
