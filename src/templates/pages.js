// Page templates: calculator pages, the home page and plain text pages.

import { defaultsOf, renderFields } from '../web/lib/fields.js';
import { esc } from '../web/lib/format.js';
import { adSlot, layout, offers } from './layout.js';

const longDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export function calculatorPage({ site, ctx, calc, content, all }) {
  const values = defaultsOf(calc.fields);
  const result = calc.compute(values);
  const example = { values, result };
  const path = `/${content.slug}/`;
  const url = site.url + path;
  const sections = content.sections(example);
  const related = content.related.map((slug) => all.find((c) => c.slug === slug)).filter(Boolean);

  const toc = sections.map((s) => `<a href="#${s.id}">${esc(s.heading)}</a>`).concat('<a href="#faq">Questions</a>').join('');
  const article = sections
    .map((s, i) => `<section id="${s.id}"><h2>${esc(s.heading)}</h2>${s.html}</section>${i === 1 ? adSlot(site, 'inArticle', ctx) : ''}`)
    .join('');
  const faq = content.faq.map((f) => `<details class="faq"><summary><h3>${esc(f.q)}</h3></summary><div>${f.a}</div></details>`).join('');

  const body = `
<section class="band tool">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>${esc(content.category)}</span></nav>
    <h1>${esc(content.h1)}</h1>
    <p class="lede">${content.intro}</p>
    <div class="calc">
      <form id="calc-form" class="panel form" novalidate aria-label="${esc(content.h1)} inputs">
        <div class="fields">${renderFields(calc.fields, values)}</div>
        <button type="submit" class="btn show-results">See my results</button>
      </form>
      <section class="panel results" aria-labelledby="results-h">
        <h2 id="results-h" class="vh">Your results</h2>
        <div id="calc-results">${calc.render(result, values, { width: 600 })}</div>
      </section>
    </div>
    <p id="calc-live" class="vh" aria-live="polite"></p>
    <p class="updated">Updated <time datetime="${content.updated}">${longDate(content.updated)}</time>. Free, no sign-up. Your numbers never leave your browser.</p>
  </div>
</section>
${adSlot(site, 'afterResults', ctx) ? `<div class="band ad-band"><div class="wrap">${adSlot(site, 'afterResults', ctx)}</div></div>` : ''}
${offers(site, content.slug, ctx)}
<div class="band article">
  <div class="wrap article-grid">
    <nav class="toc" aria-label="On this page"><p class="foot-h">On this page</p>${toc}</nav>
    <article class="prose">
      ${article}
      <section id="faq"><h2>Questions people ask</h2>${faq}</section>
    </article>
  </div>
</div>
${
  related.length
    ? `<section class="band related" aria-labelledby="rel-h"><div class="wrap"><h2 id="rel-h">More calculators</h2><ul class="cards">${related.map(card).join('')}</ul></div></section>`
    : ''
}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: content.h1,
      url,
      description: content.description,
      applicationCategory: content.appCategory ?? 'FinanceApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      dateModified: content.updated,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: content.h1, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: content.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') } })),
    },
  ];

  const js = `${ctx.assets}/js`;
  const preloads = ctx.modules(content.module).map((m) => `<link rel="modulepreload" href="${js}/${m}">`).join('\n');
  const scripts = `<script type="module">import { boot } from '${js}/lib/app.js'; import * as calc from '${js}/calculators/${content.module}.js'; boot(calc);</script>`;

  return layout({ site, ctx, page: { path, title: content.metaTitle, description: content.description }, body, jsonLd, head: `${preloads}\n`, scripts });
}

export function card(c) {
  return `<li class="card"><a href="/${c.slug}/"><span class="cat">${esc(c.category)}</span><span class="card-title">${esc(c.h1)}</span><span class="card-text">${esc(c.card)}</span>${c.teaser ? `<span class="teaser">${esc(c.teaser)}</span>` : ''}<span class="go">Open the calculator<span aria-hidden="true"> →</span></span></a></li>`;
}

export function homePage({ site, ctx, all }) {
  const body = `
<section class="band hero">
  <div class="wrap">
    <h1>${esc(site.tagline)}</h1>
    <p class="lede">Straight answers to the money questions people search for: whether to rent or buy, how much tax to save from freelance work, and what home cooking really costs. Every formula is explained on the page.</p>
  </div>
</section>
<section class="band home-cards" aria-label="Calculators">
  <div class="wrap"><ul class="cards">${all.map(card).join('')}</ul></div>
</section>
<section class="band principles">
  <div class="wrap">
    <h2>How these calculators work</h2>
    <ul class="points">
      <li><h3>Private by design</h3><p>Everything runs in your browser. We never see or store the numbers you type.</p></li>
      <li><h3>Formulas in plain sight</h3><p>Each page explains exactly how the answer is worked out and what it leaves out.</p></li>
      <li><h3>Kept current</h3><p>Tax brackets, limits and due dates are updated when the IRS and SSA publish new figures.</p></li>
    </ul>
  </div>
</section>`;
  const jsonLd = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: `${site.url}/`, description: site.tagline }];
  return layout({ site, ctx, page: { path: '/', title: `${site.name}: ${site.tagline}`, description: `${site.tagline}: rent vs. buy, freelance taxes, meal-prep costs and more. Free, private, with every formula explained.` }, body, jsonLd });
}

export function textPage({ site, ctx, page }) {
  const body = `<section class="band text-page"><div class="wrap narrow"><h1>${esc(page.h1)}</h1><div class="prose">${page.html}</div></div></section>`;
  return layout({ site, ctx, page: { path: page.path, title: page.title ?? page.h1, description: page.description, noindex: page.noindex }, body });
}
