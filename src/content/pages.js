// About, contact, privacy, terms and 404. AdSense reviewers look for these pages.
// Edit the wording to match how you actually run the site.

import { esc } from '../web/lib/format.js';

const updated = 'December 14, 2026';

export const textPages = (site) => [
  {
    path: '/about/',
    h1: `About ${site.name}`,
    description: `Who runs ${site.name}, how our free money calculators are built, where the figures come from and how they stay accurate.`,
    html: `<p>${esc(site.name)} publishes free calculators for the money decisions people look up most: whether to rent or buy, how much tax to save from freelance work, what home cooking really costs.</p>
<h2>How we build them</h2>
<ul>
<li><strong>Every formula is on the page.</strong> Each calculator explains how it reaches its answer and what it leaves out, so you can judge whether it fits your situation.</li>
<li><strong>Official sources.</strong> Tax figures come from IRS revenue procedures and Social Security Administration announcements, and are updated when new ones are published.</li>
<li><strong>Your data stays with you.</strong> Calculations run in your browser. We don’t receive or store what you type.</li>
</ul>
<h2>How the site is funded</h2>
<p>The calculators are free because the site shows advertising and some pages include affiliate links, which may pay us a commission if you sign up for a product. Advertisers and partners have no say over our numbers or explanations.</p>
<h2>Who we are</h2>
<p>${esc(site.name)} is run by ${esc(site.owner || site.name)}. Spotted a mistake or have an idea for a calculator? <a href="/contact/">Get in touch</a>.</p>`,
  },
  {
    path: '/contact/',
    h1: 'Contact',
    description: `How to reach ${site.name} with questions, corrections or ideas for new calculators. We read every message.`,
    html: `<p>Questions, corrections and calculator ideas are all welcome. Email <a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a> and we’ll reply as soon as we can.</p>
<p>We can’t give personal financial, tax or legal advice. For that, please talk to a qualified professional.</p>`,
  },
  {
    path: '/privacy/',
    h1: 'Privacy policy',
    description: `How ${site.name} handles your information, cookies, advertising and affiliate links. Your calculator inputs never leave your browser.`,
    html: `<p><em>Last updated ${updated}.</em></p>
<h2>The numbers you enter</h2>
<p>Calculations happen entirely in your browser. The values you type are not sent to us. If you copy a results link, your inputs are included in that link’s address, so anyone you share it with can see them.</p>
<h2>Information collected automatically</h2>
<p>Like most websites, our hosting provider records standard server logs (IP address, browser type, pages requested and time of the request) to keep the site secure and running. We may use privacy-friendly analytics to count visits; these do not identify you personally.</p>
<h2>Advertising and cookies</h2>
<p>We use Google AdSense to show ads. Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this and other websites. Google’s use of advertising cookies enables it and its partners to serve ads based on your visits to this site and/or other sites on the internet.</p>
<p>You can opt out of personalized advertising in <a href="https://adssettings.google.com" rel="nofollow">Google’s Ads Settings</a>, or opt out of some third-party vendors’ use of cookies at <a href="https://www.aboutads.info/choices/" rel="nofollow">aboutads.info</a>. Learn more about <a href="https://policies.google.com/technologies/partner-sites" rel="nofollow">how Google uses information from sites that use its services</a>.</p>
<p>Visitors in the European Economic Area, the UK and Switzerland are asked for consent before personalized ads or non-essential cookies are used.</p>
<h2>Affiliate links</h2>
<p>Some pages link to products and services through affiliate programs. If you click and sign up, the partner may set a cookie to credit us with the referral. We don’t receive any personal information from the partner beyond the fact that a referral happened.</p>
<h2>Children</h2>
<p>This site is not directed at children under 13, and we don’t knowingly collect their information.</p>
<h2>Your choices and contact</h2>
<p>You can block or delete cookies in your browser settings. For any privacy question, email <a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a>.</p>`,
  },
  {
    path: '/terms/',
    h1: 'Terms of use',
    description: `The terms for using ${site.name}: our calculators give estimates for general information, not financial, tax or legal advice.`,
    html: `<p><em>Last updated ${updated}.</em></p>
<h2>Estimates, not advice</h2>
<p>The calculators and articles on this site are for general information and education. Results are estimates based on the numbers you enter and the assumptions described on each page. They are not financial, tax, investment or legal advice. Before making a decision, check the figures and consider speaking with a qualified professional.</p>
<h2>Accuracy</h2>
<p>We work to keep formulas and figures correct and current, but we can’t guarantee that every result is complete, accurate or suitable for your situation. Tax rules and limits change, and your own circumstances may differ from our assumptions.</p>
<h2>No warranty and limitation of liability</h2>
<p>The site is provided “as is” without warranties of any kind. To the fullest extent allowed by law, ${esc(site.owner || site.name)} is not liable for any loss arising from your use of the site or reliance on its results.</p>
<h2>Third-party links</h2>
<p>Ads and links to other websites are provided for convenience. We are not responsible for their content, products or privacy practices.</p>
<h2>Changes</h2>
<p>We may update these terms from time to time. Continuing to use the site means you accept the current version.</p>`,
  },
];

export const notFound = {
  path: '/404.html',
  h1: 'Page not found',
  description: 'This page doesn’t exist.',
  noindex: true,
  html: '<p>That page doesn’t exist or has moved. Try one of the calculators below, or go to the <a href="/">home page</a>.</p>',
};
