import { money, pct } from '../web/lib/format.js';

export default {
  slug: 'rent-vs-buy-calculator',
  module: 'rent-vs-buy',
  nav: 'Rent vs. buy',
  category: 'Housing',
  h1: 'Rent vs. Buy Calculator',
  metaTitle: 'Rent vs. Buy Calculator: Is It Better to Rent or Buy a Home?',
  description: 'Compare renting and buying a home side by side. See your net worth either way, the year buying breaks even, and your real monthly costs.',
  card: 'See which leaves you richer, and the year buying breaks even.',
  teaser: ({ result: r }) => `Example: ${r.advantage >= 0 ? 'buying' : 'renting'} wins by ${money(Math.abs(r.advantage))} after ${r.years} years`,
  intro: 'Enter the home you’re considering and the rent you pay now. The calculator follows both paths month by month, including the money a renter could invest instead of a down payment, and shows which leaves you better off.',
  updated: '2026-12-14',
  related: ['freelance-tax-calculator', 'meal-prep-cost-calculator'],

  sections: ({ values: v, result: r }) => [
    {
      id: 'how-to-use',
      heading: 'How to use this calculator',
      html: `<ol>
<li><strong>Describe the home.</strong> Price, down payment, mortgage rate and term, plus the yearly property tax rate and insurance. Your county’s website or a listing will show the tax rate.</li>
<li><strong>Enter your rent.</strong> Use the rent for a place you’d actually live in instead of buying, and how fast rents rise where you live.</li>
<li><strong>Set your time frame.</strong> How long you’d stay is the single biggest factor. Buying has high one-time costs that take years to earn back.</li>
<li><strong>Check the assumptions.</strong> Open <em>More assumptions</em> to change closing and selling costs, maintenance, PMI and inflation.</li>
</ol>
<p>Results update as you type. Use <em>Copy link to these results</em> to save a scenario or share it with a partner.</p>`,
    },
    {
      id: 'how-it-works',
      heading: 'How the comparison works',
      html: `<p>Comparing a mortgage payment with rent is misleading. Part of each mortgage payment builds equity, and buying ties up a large sum of cash that could otherwise be invested. So this calculator compares <strong>net worth</strong>, not monthly bills.</p>
<p>Both paths start with the same cash. The buyer spends it on the down payment and closing costs (${money(r.upfront)} in the example above). The renter invests it. Then, every month:</p>
<ul>
<li>The buyer pays the mortgage, property tax, insurance, HOA fees, maintenance and any PMI.</li>
<li>The renter pays rent and renters insurance.</li>
<li>Whoever pays less that month invests the difference at your investment return.</li>
</ul>
<p>At the end, the buyer sells: the home’s value, minus selling costs, minus what’s left on the loan, plus anything they invested. The renter has their investment account. The difference is the answer at the top of the results.</p>
<p>With the example numbers, owning costs ${money(r.ownMonthly)} a month at first against ${money(r.rentMonthly)} for renting. ${r.breakEven ? `Buying catches up in year ${r.breakEven}, because rent keeps rising while the mortgage payment stays fixed and the home gains value.` : 'Buying doesn’t catch up within 30 years with those numbers.'}</p>`,
    },
    {
      id: 'what-matters',
      heading: 'What tips the result one way or the other',
      html: `<ul>
<li><strong>How long you stay.</strong> Buying and then selling costs roughly ${pct((v.closingPct + v.sellPct) / 100, 0)} of the price in closing and selling costs. Stay a short time and those costs swamp any gain.</li>
<li><strong>Price compared with rent.</strong> Divide the home price by a year’s rent. In the example that’s ${(v.price / (v.rent * 12)).toFixed(1)}. Below about 15 tends to favor buying; above about 20 tends to favor renting.</li>
<li><strong>Home growth versus investment return.</strong> If homes in your area grow slowly and markets do well, renting and investing wins more often, and the reverse is also true.</li>
<li><strong>Your mortgage rate.</strong> Higher rates mean more of each payment is interest you never get back, especially in the early years.</li>
<li><strong>Rent increases.</strong> Fast-rising rents push the result toward buying, because a fixed-rate mortgage payment doesn’t rise.</li>
</ul>`,
    },
    {
      id: 'hidden-costs',
      heading: 'Costs people forget when buying',
      html: `<ul>
<li><strong>Closing costs</strong>, usually 2–5% of the price: lender fees, title insurance, appraisal and prepaid items.</li>
<li><strong>Maintenance.</strong> Roofs, water heaters and appliances wear out. Budgeting 1–2% of the home’s value a year is a common rule.</li>
<li><strong>Selling costs</strong>, often 5–8% once you add agent commissions and transfer taxes.</li>
<li><strong>PMI</strong> if you put down less than 20%. It drops off once your loan falls to 78% of the original price.</li>
<li><strong>Rising property taxes and insurance</strong>, which follow your home’s value and local costs.</li>
<li><strong>Opportunity cost.</strong> The down payment can’t earn market returns while it’s in the house.</li>
</ul>`,
    },
    {
      id: 'limits',
      heading: 'What this calculator leaves out',
      html: `<p>It’s built to show the big picture clearly, so a few things are simplified:</p>
<ul>
<li><strong>Income taxes.</strong> It doesn’t model the mortgage interest deduction, which only helps if you itemize. With the standard deduction at $32,200 for married couples in 2026, most buyers don’t. Profit on selling a main home is usually tax-free up to $250,000 ($500,000 for couples), and the renter’s investment gains are treated as untaxed too.</li>
<li><strong>Refinancing</strong>, extra principal payments, and adjustable-rate loans.</li>
<li><strong>Discipline.</strong> It assumes the renter really invests the difference. If you’d spend it, buying acts as forced savings and comes out further ahead.</li>
<li><strong>Things money can’t measure</strong>: stability, freedom to renovate, flexibility to move for a job.</li>
</ul>`,
    },
  ],

  faq: [
    {
      q: 'Is it better to rent or buy right now?',
      a: 'It depends on local prices, rents and how long you’ll stay, more than on national headlines. Plug in a real listing and a real rent from the same area; if buying doesn’t break even well before you expect to move, renting is likely the better deal for now.',
    },
    {
      q: 'How long do I need to stay for buying to make sense?',
      a: 'Often five years or more, because buying and selling together cost around 8–10% of the home’s price. The calculator shows your break-even year for your own numbers.',
    },
    {
      q: 'What is the 5% rule for renting vs. buying?',
      a: 'A quick check: the yearly unrecoverable costs of owning are about 5% of the home’s value (roughly 1% property tax, 1% maintenance and 3% cost of capital). Multiply the price by 5% and divide by 12. If you can rent a similar home for less than that each month, renting is probably cheaper. This calculator does the full version with your numbers.',
    },
    {
      q: 'Does this include the mortgage interest tax deduction?',
      a: 'No. Since the standard deduction roughly doubled in 2018, most homeowners don’t itemize, so the deduction saves them nothing. If you do itemize, buying will look a little better than shown here.',
    },
    {
      q: 'What investment return should I use?',
      a: 'Use what you’d realistically earn on money you don’t spend on a home. US stocks have averaged roughly 10% a year over the long run (about 6–7% after inflation), with big swings along the way; a mix of stocks and bonds earns less. If you’d leave the money in savings, use your savings rate. Enter it before inflation, like the home growth and rent increase rates.',
    },
    {
      q: 'Why does the calculator assume the renter invests the difference?',
      a: 'To compare fairly. A buyer’s money goes into a home that can grow in value; a renter’s cash can grow too, but only if it’s invested. Without that step, renting would always look worse than it is.',
    },
  ],
};
