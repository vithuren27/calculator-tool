// Builds the site and checks the SEO essentials on every page.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { calculators } from '../src/content/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = (...p) => path.join(root, 'dist', ...p);

execFileSync(process.execPath, [path.join(root, 'scripts', 'build.js')], { stdio: 'pipe' });

const pages = ['index.html', 'about/index.html', 'contact/index.html', 'privacy/index.html', 'terms/index.html', ...calculators.map((c) => `${c.slug}/index.html`)];

test('every page has a title, description, canonical link and one h1', () => {
  for (const p of pages) {
    const html = readFileSync(dist(p), 'utf8');
    assert.match(html, /<title>[^<]{10,}<\/title>/, p);
    const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(desc && desc.length >= 50 && desc.length <= 170, `${p} description length ${desc?.length}`);
    assert.match(html, /<link rel="canonical" href="https?:\/\/[^"]+\/">/, p);
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, `${p} h1 count`);
    assert.doesNotMatch(html, /\bNaN\b|>undefined<|\$NaN|Infinity/, p);
  }
});

test('calculator pages ship pre-rendered results, structured data and their scripts', () => {
  for (const c of calculators) {
    const html = readFileSync(dist(c.slug, 'index.html'), 'utf8');
    assert.match(html, /<div id="calc-results">\s*<div class="verdict/, c.slug);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    assert.deepEqual(blocks.map((b) => b['@type']).sort(), ['BreadcrumbList', 'FAQPage', 'WebApplication'], c.slug);
    const src = html.match(/import \* as calc from '([^']+)'/)[1];
    assert.ok(existsSync(dist(src)), `${c.slug} script ${src}`);
    for (const [, href] of html.matchAll(/rel="modulepreload" href="([^"]+)"/g)) assert.ok(existsSync(dist(href)), href);
  }
});

test('sitemap lists every indexable page; robots points to it', () => {
  const sitemap = readFileSync(dist('sitemap.xml'), 'utf8');
  for (const c of calculators) assert.match(sitemap, new RegExp(`/${c.slug}/</loc>`));
  assert.doesNotMatch(sitemap, /404/);
  assert.match(readFileSync(dist('robots.txt'), 'utf8'), /Sitemap: https?:\/\/.+\/sitemap\.xml/);
  assert.match(readFileSync(dist('404.html'), 'utf8'), /noindex/);
});

test('production build hides unconfigured ads and affiliate offers', () => {
  const html = readFileSync(dist(calculators[0].slug, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /ad placeholder|Add a URL in site\.config\.js|__reload/);
});
