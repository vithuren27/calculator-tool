// HTML shell, ad slots and affiliate blocks.

import { esc } from '../web/lib/format.js';

const jsonLdTag = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export const logo = `<svg class="mark" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#c8371e"/><rect x="8" y="10.5" width="16" height="3.2" rx="1.6" fill="#fff"/><rect x="8" y="18.3" width="16" height="3.2" rx="1.6" fill="#fff"/></svg>`;

/**
 * @param {object} o
 * @param {object} o.site       site.config.js
 * @param {object} o.page       { path, title, description, noindex }
 * @param {string} o.body       main content HTML
 * @param {object} o.ctx        { assets, dev, nav }
 */
export function layout({ site, page, body, ctx, jsonLd = [], head = '', scripts = '' }) {
  const url = site.url + page.path;
  const title = page.title.length + site.name.length < 60 ? `${page.title} | ${site.name}` : page.title;
  const nav = ctx.nav.map((n) => `<a href="${n.path}"${n.path === page.path ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  const adsense =
    site.adsense.client && !ctx.dev
      ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(site.adsense.client)}" crossorigin="anonymous"></script>`
      : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${esc(url)}">
${page.noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#e7e4df" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#171513" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${ctx.assets}/fonts/schibsted-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ctx.assets}/site.css">
${head}${adsense}${site.head || ''}
${jsonLd.map(jsonLdTag).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <a class="brand" href="/">${logo}<span>${esc(site.name)}</span></a>
  <nav class="site-nav" aria-label="Calculators">${nav}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="site-foot">
  <div class="foot-inner">
    <div>
      <a class="brand" href="/">${logo}<span>${esc(site.name)}</span></a>
      <p>${esc(site.tagline)}. Estimates only: not financial, tax or legal advice.</p>
    </div>
    <nav aria-label="Calculators"><p class="foot-h">Calculators</p>${nav}</nav>
    <nav aria-label="About this site"><p class="foot-h">About</p><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy policy</a><a href="/terms/">Terms of use</a></nav>
  </div>
  <p class="copy">© ${new Date().getFullYear()} ${esc(site.owner || site.name)}</p>
</footer>
${scripts}${ctx.dev ? '\n<script>new EventSource("/__reload").onmessage = () => location.reload();</script>' : ''}
</body>
</html>
`;
}

/** An ad unit, or nothing until AdSense is configured. */
export function adSlot(site, name, ctx) {
  const slot = site.adsense.slots?.[name];
  if (site.adsense.client && slot && !ctx.dev) {
    return `<aside class="ad" aria-label="Advertisement"><p class="ad-label">Advertisement</p><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(site.adsense.client)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle = window.adsbygoogle || []).push({});</script></aside>`;
  }
  if (ctx.dev) return `<aside class="ad placeholder" aria-hidden="true"><p>Ad slot “${esc(name)}”${slot && site.adsense.client ? ' (live in production)' : ': add your AdSense client and slot ID in site.config.js'}</p></aside>`;
  return '';
}

/** Affiliate offers for a page. Offers without a URL only show in dev. */
export function offers(site, slug, ctx) {
  const list = (site.affiliates?.[slug] ?? []).filter((o) => o.url || ctx.dev);
  if (!list.length) return '';
  const items = list
    .map(
      (o) => `<li class="offer${o.url ? '' : ' placeholder'}"><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p>${
        o.url
          ? `<a class="btn" href="${esc(o.url)}" rel="sponsored nofollow noopener" target="_blank">${esc(o.cta)}</a>`
          : '<span class="btn ghost">Add a URL in site.config.js</span>'
      }</li>`,
    )
    .join('');
  return `<section class="band offers" aria-labelledby="offers-h"><div class="wrap"><h2 id="offers-h">Helpful next steps</h2><p class="disclosure">Some of these are affiliate links. If you sign up we may earn a commission, at no cost to you. It never affects the numbers above.</p><ul class="offer-list">${items}</ul></div></section>`;
}
