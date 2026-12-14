// Everything you'll want to change before launch lives here.
// Empty values are skipped in production builds, and shown as dashed
// placeholders in `npm run dev` so you can see where they'll appear.

export default {
  name: 'Clear Numbers',
  tagline: 'Free calculators for everyday money decisions',
  // Your live domain, no trailing slash. Used for canonical URLs and the sitemap.
  url: 'https://example.com',
  contactEmail: 'hello@example.com',
  // Shown on the About page. Say who you are: it builds trust with readers and with Google.
  owner: 'Clear Numbers',

  // Google AdSense. Paste your publisher ID (ca-pub-…) once you're approved.
  // Slot IDs come from AdSense > Ads > By ad unit. Leave a slot empty to skip it
  // (Auto ads can still fill the page once `client` is set).
  adsense: {
    client: '',
    slots: {
      afterResults: '',
      inArticle: '',
    },
  },

  // Raw HTML added to every page's <head>: analytics, Search Console verification, etc.
  // Example: '<script defer data-domain="example.com" src="https://plausible.io/js/script.js"></script>'
  head: '',

  // Affiliate offers shown under each calculator's results. Add your tracking URL
  // to switch one on. Keep offers relevant to the calculator: it converts better
  // and keeps the page helpful.
  affiliates: {
    'rent-vs-buy-calculator': [
      { title: 'Compare mortgage rates', text: 'Get quotes from several lenders in a few minutes. A rate 0.5% lower can save tens of thousands over a loan.', cta: 'Compare rates', url: '' },
      { title: 'Check your credit score free', text: 'Your score sets your mortgage rate. Know where you stand before you apply.', cta: 'Check my score', url: '' },
      { title: 'Shop for home insurance', text: 'Compare quotes from multiple insurers in one place.', cta: 'Get quotes', url: '' },
    ],
    'freelance-tax-calculator': [
      { title: 'Track expenses and estimated taxes automatically', text: 'Bookkeeping apps for freelancers sort expenses and remind you before each quarterly deadline.', cta: 'Try it free', url: '' },
      { title: 'File your self-employed tax return', text: 'Tax software that handles Schedule C, SE tax and the QBI deduction.', cta: 'Start filing', url: '' },
      { title: 'Open a high-yield savings account for taxes', text: 'Keep your set-aside separate and earn interest until the IRS is due.', cta: 'See rates', url: '' },
    ],
    'meal-prep-cost-calculator': [
      { title: 'Glass meal-prep containers', text: 'Oven- and microwave-safe containers that last for years.', cta: 'See containers', url: '' },
      { title: 'Grocery delivery', text: 'Order your whole shopping list in one go and stick to it.', cta: 'Get started', url: '' },
      { title: 'Meal-kit services', text: 'Pre-portioned ingredients if you want variety without the planning.', cta: 'Browse plans', url: '' },
    ],
  },
};
