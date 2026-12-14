# Clear Numbers: a niche calculator site

A fast, search-friendly website of money calculators that earns from ads and affiliate links. It ships with three calculators:

| Calculator | URL | What it answers |
| --- | --- | --- |
| Rent vs. buy | `/rent-vs-buy-calculator/` | Which leaves you richer, and the year buying breaks even |
| Freelance tax set-aside | `/freelance-tax-calculator/` | What share of every invoice to save, plus quarterly payments (2026 and 2027 US tax figures) |
| Meal-prep cost planner | `/meal-prep-cost-calculator/` | Cost per serving from grocery prices, with unit conversion and savings versus eating out |

It is a static site with **no dependencies and no framework**. A ~130-line Node script renders every page to plain HTML, so hosting is free, pages load fast, and nothing needs upgrading.

## Quick start

Requires Node 20 or newer.

```bash
npm run dev     # preview at http://localhost:4321, rebuilds and reloads on save
npm test        # 30 tests: the calculator maths, the form engine, and SEO checks on the built pages
npm run build   # production build into dist/
```

`npm run dev` shows dashed placeholders where ads and affiliate offers will appear. The production build leaves them out until you configure them.

## Why it's built to rank

- **The answer is in the HTML.** Each calculator's results are rendered at build time with the default inputs, so search engines (and people on slow connections) see real numbers, not an empty widget.
- **Useful content under every tool**: how to use it, the exact formula, a worked example using the calculator's own output, what it leaves out, and an FAQ. The tax page includes the current bracket tables and due dates, which people also search for.
- **Technical SEO**: unique titles and descriptions, canonical URLs, Open Graph tags, `WebApplication`, `BreadcrumbList` and `FAQPage` structured data, `sitemap.xml` with real `lastmod` dates, `robots.txt`, internal links between calculators, one `h1` per page. Tests fail the build if any of these go missing.
- **Fast**: about 70 KB per page before compression (half of it the self-hosted font), no third-party requests until ads are on, cache-forever asset URLs.
- **Shareable results**: inputs sync to the URL, so a "Copy link" result is a permanent, linkable page.
- **Accessible**: labelled inputs, keyboard support, a live region that announces results, dark mode, works at 360px wide.

## Launch checklist

1. **Buy a domain** and set `url`, `name`, `owner` and `contactEmail` in [`site.config.js`](site.config.js).
2. **Deploy for free** on Cloudflare Pages or Netlify: connect the repo, build command `npm run build`, output directory `dist`. The generated `_headers` file sets long-term caching on both. (GitHub Pages also works with a custom domain; it ignores `_headers`.)
3. **Google Search Console**: add the site, paste the verification `<meta>` tag into `head` in `site.config.js`, then submit `https://yourdomain/sitemap.xml`. Do the same in Bing Webmaster Tools.
4. **Analytics** (optional): paste a privacy-friendly snippet such as Plausible or Cloudflare Web Analytics into `head`.
5. **Read the About, Privacy and Terms pages** in [`src/content/pages.js`](src/content/pages.js) and make them true for how you run the site.

## Making money

### Ads (Google AdSense)

1. Apply once the site is live with its content and has some traffic. AdSense looks for original content, an About page, a Privacy policy and a Contact page: all included.
2. When approved, set `adsense.client` to your `ca-pub-…` ID. That loads the AdSense script on every page and writes `ads.txt`.
3. Create two display ad units and paste their slot IDs into `adsense.slots`: `afterResults` sits below the calculator, `inArticle` sits inside the explanation. Ads are kept away from the inputs, so they don't invite accidental clicks (an AdSense policy issue).
4. **Before turning ads on, enable Google's consent message** for the EEA, UK and Switzerland (AdSense → Privacy & messaging). The privacy policy says visitors there are asked for consent, and Google requires a certified consent tool for those regions.

### Affiliate links

Each calculator has three offer slots in `site.config.js` → `affiliates`. Add a tracking URL to switch one on; offers without a URL stay hidden. Links get `rel="sponsored nofollow"` and the block carries an FTC-style disclosure.

Programs that fit these calculators:

- **Rent vs. buy**: mortgage rate marketplaces, credit score services, home insurance comparison. Mortgage leads pay some of the highest affiliate commissions of any niche.
- **Freelance tax**: bookkeeping and invoicing apps for freelancers, tax filing software, high-yield savings accounts.
- **Meal prep**: Amazon Associates (containers, scales), grocery delivery, meal-kit services.

## Adding a calculator

Each calculator is two files plus one line:

1. `src/web/calculators/<name>.js`: the logic, shipped to the browser as-is. Export `fields` (the form), `compute(values)` (pure maths), `render(result, values, { width })` (results HTML) and `summary(result)` (one sentence for screen readers). Field types: `money`, `percent`, `number`, `select`, `checkbox`, `text`, and `rows` for repeating lists.
2. `src/content/<name>.js`: the slug, titles, intro, article sections and FAQ. Sections receive the calculator's default result, so worked examples always match the tool.
3. Add it to `src/content/index.js`, then add a test in `test/`.

Good next calculators target questions with steady search volume and a clear affiliate fit: house affordability, mortgage payoff vs. investing, 1099 vs. W-2 take-home pay, hourly rate for freelancers, cost of owning a car, wedding budget, cost per wear.

## Yearly upkeep

- **October–November**: when the IRS publishes the next year's inflation adjustments and the SSA announces the wage base, add the year to [`src/web/calculators/tax-data.js`](src/web/calculators/tax-data.js), then update `updated` in `src/content/freelance-tax.js`. The page title, brackets table, tests and due dates follow automatically.
- Refresh default values (mortgage rates, grocery prices) and bump each page's `updated` date when you do. Freshness matters for these searches.

The 2027 head-of-household 35% bracket top is set to $661,350; secondary sources disagreed with $661,375, so check it against Rev. Proc. 2026-35 when you can.

## Project layout

```
site.config.js            name, domain, AdSense, affiliate links, <head> snippets
scripts/build.js          renders every page into dist/
scripts/dev.js            local preview with live reload
src/web/                  ES modules used by both the build and the browser
  lib/app.js              form controller: validation, live results, shareable URLs
  lib/fields.js           form field rendering and parsing
  lib/chart.js            dependency-free SVG line chart
  lib/format.js           money/percent formatting, HTML escaping
  calculators/*.js        one module per calculator (+ tax-data.js)
src/content/              page copy: one file per calculator, plus about/privacy/terms
src/templates/            HTML layout, calculator page, home page
src/styles/site.css       the only stylesheet
src/static/               favicon and the self-hosted font (SIL Open Font License)
test/                     node:test suites
```

All results are estimates, and the site says so on every page; nothing here is financial or tax advice.
