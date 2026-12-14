// Rent vs. buy: month-by-month net-worth comparison.
//
// Both households start with the same cash. The buyer spends it on the down
// payment and closing costs; the renter invests it. Every month, whoever has
// the cheaper housing bill invests the difference. At the end we compare what
// each would have if the buyer sold the home (after selling costs and paying
// off the loan).

import { lineChart } from '../lib/chart.js';
import { money, pct } from '../lib/format.js';

export const fields = [
  { name: 'price', label: 'Home price', type: 'money', default: 400000, min: 10000, max: 50000000, decimals: 0, group: 'Buying' },
  { name: 'downPct', label: 'Down payment', type: 'percent', default: 20, min: 0, max: 100, group: 'Buying' },
  { name: 'rate', label: 'Mortgage rate', type: 'percent', default: 6.25, min: 0, max: 20, group: 'Buying' },
  {
    name: 'term', label: 'Loan term', type: 'select', default: 30, group: 'Buying',
    options: [{ value: 30, label: '30 years' }, { value: 20, label: '20 years' }, { value: 15, label: '15 years' }, { value: 10, label: '10 years' }],
  },
  { name: 'taxPct', label: 'Property tax (per year)', type: 'percent', default: 1.0, min: 0, max: 5, group: 'Buying', help: 'Share of the home’s value. The US average is about 1%.' },
  { name: 'insurance', label: 'Home insurance (per year)', type: 'money', default: 2000, min: 0, max: 100000, decimals: 0, group: 'Buying' },
  { name: 'hoa', label: 'HOA fees (per month)', type: 'money', default: 0, min: 0, max: 10000, decimals: 0, group: 'Buying' },
  { name: 'rent', label: 'Monthly rent', type: 'money', default: 2200, min: 0, max: 100000, decimals: 0, group: 'Renting' },
  { name: 'rentGrowth', label: 'Rent increase (per year)', type: 'percent', default: 3.5, min: -10, max: 20, group: 'Renting' },
  { name: 'years', label: 'How long you’ll stay', type: 'number', default: 10, min: 1, max: 30, decimals: 0, suffix: 'years', group: 'Your plans' },
  { name: 'appreciation', label: 'Home value growth (per year)', type: 'percent', default: 3.5, min: -10, max: 20, group: 'Your plans' },
  { name: 'invest', label: 'Investment return (per year)', type: 'percent', default: 6, min: -10, max: 20, group: 'Your plans', help: 'What your savings would earn if you didn’t put them into a home.' },
  { name: 'closingPct', label: 'Closing costs when buying', type: 'percent', default: 3, min: 0, max: 15, advanced: true },
  { name: 'sellPct', label: 'Selling costs', type: 'percent', default: 6, min: 0, max: 15, advanced: true, help: 'Agent commissions, transfer taxes and fees when you sell. Often 5–8%.' },
  { name: 'maintPct', label: 'Maintenance (per year)', type: 'percent', default: 1, min: 0, max: 10, advanced: true, help: 'Share of the home’s value. 1–2% is a common rule of thumb.' },
  { name: 'pmiPct', label: 'PMI (per year)', type: 'percent', default: 0.5, min: 0, max: 3, advanced: true, help: 'Charged on the loan amount when you put down less than 20%, until the balance falls to 78% of the price.' },
  { name: 'rentersIns', label: 'Renters insurance (per month)', type: 'money', default: 15, min: 0, max: 1000, decimals: 0, advanced: true },
  { name: 'inflation', label: 'Cost inflation (per year)', type: 'percent', default: 3, min: -5, max: 20, advanced: true, help: 'Applied to insurance and HOA fees.' },
];

export function monthlyPayment(loan, annualRate, years) {
  const n = years * 12;
  const r = annualRate / 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - (1 + r) ** -n);
}

const SIM_YEARS = 30;

export function compute(v) {
  const p = (x) => x / 100;
  const price = v.price;
  const down = price * p(v.downPct);
  const loan = price - down;
  const closing = price * p(v.closingPct);
  const upfront = down + closing;
  const r = p(v.rate) / 12;
  const payment = monthlyPayment(loan, p(v.rate), v.term);
  const hasPmi = p(v.downPct) < 0.2 && loan > 0;
  const gHome = (1 + p(v.appreciation)) ** (1 / 12);
  const gInv = (1 + p(v.invest)) ** (1 / 12);

  let balance = loan;
  let value = price;
  let buyerSavings = 0; // invested by the buyer when owning is cheaper that month
  let renterSavings = upfront; // renter invests the cash the buyer spent up front
  let buyPaid = upfront;
  let rentPaid = 0;
  let interestPaid = 0;

  const sellNet = (val, bal) => val * (1 - p(v.sellPct)) - bal;
  const timeline = [{ year: 0, homeValue: price, balance: loan, buy: sellNet(price, loan), rent: renterSavings, buyPaid, rentPaid: 0 }];
  const firstYear = { principalInterest: 0, pmi: 0, tax: 0, insurance: 0, hoa: 0, maintenance: 0, rent: 0, rentersIns: 0 };

  for (let m = 1; m <= SIM_YEARS * 12; m++) {
    const yi = Math.floor((m - 1) / 12);
    const infl = (1 + p(v.inflation)) ** yi;

    const interest = balance * r;
    const principal = balance > 0 ? Math.min(balance, payment - interest) : 0;
    const pi = balance > 0 ? interest + principal : 0;
    const pmi = hasPmi && balance > 0.78 * price ? (loan * p(v.pmiPct)) / 12 : 0;
    const tax = (value * p(v.taxPct)) / 12;
    const maintenance = (value * p(v.maintPct)) / 12;
    const insurance = (v.insurance / 12) * infl;
    const hoa = v.hoa * infl;
    const own = pi + pmi + tax + maintenance + insurance + hoa;

    const rent = v.rent * (1 + p(v.rentGrowth)) ** yi;
    const rentersIns = v.rentersIns * infl;
    const lease = rent + rentersIns;

    if (yi === 0) {
      Object.entries({ principalInterest: pi, pmi, tax, insurance, hoa, maintenance, rent, rentersIns }).forEach(([k, x]) => (firstYear[k] += x / 12));
    }

    interestPaid += balance > 0 ? interest : 0;
    balance = Math.max(0, balance - principal);
    value *= gHome;
    buyerSavings *= gInv;
    renterSavings *= gInv;
    if (own > lease) renterSavings += own - lease;
    else buyerSavings += lease - own;
    buyPaid += own;
    rentPaid += lease;

    if (m % 12 === 0) {
      timeline.push({
        year: m / 12,
        homeValue: value,
        balance,
        buy: sellNet(value, balance) + buyerSavings,
        rent: renterSavings,
        buyPaid,
        rentPaid,
        interestPaid,
      });
    }
  }

  const at = timeline[v.years];
  const breakEven = timeline.find((t) => t.year > 0 && t.buy >= t.rent)?.year ?? null;
  return {
    years: v.years,
    upfront,
    down,
    closing,
    loan,
    payment,
    hasPmi,
    firstYear,
    ownMonthly: firstYear.principalInterest + firstYear.pmi + firstYear.tax + firstYear.insurance + firstYear.hoa + firstYear.maintenance,
    rentMonthly: firstYear.rent + firstYear.rentersIns,
    buyNetWorth: at.buy,
    rentNetWorth: at.rent,
    advantage: at.buy - at.rent, // > 0 means buying comes out ahead
    breakEven,
    homeValue: at.homeValue,
    balance: at.balance,
    equity: at.homeValue - at.balance,
    sellingCosts: at.homeValue * p(v.sellPct),
    interestPaid: at.interestPaid,
    timeline: timeline.slice(0, v.years + 1),
  };
}

export function summary(r) {
  const who = r.advantage >= 0 ? 'Buying' : 'Renting';
  return `${who} leaves you about ${money(Math.abs(r.advantage))} better off after ${r.years} years.`;
}

function costRows(r) {
  const f = r.firstYear;
  const own = [
    ['Mortgage principal and interest', f.principalInterest],
    ['Mortgage insurance (PMI)', f.pmi],
    ['Property tax', f.tax],
    ['Home insurance', f.insurance],
    ['HOA fees', f.hoa],
    ['Maintenance', f.maintenance],
  ].filter(([, x]) => x > 0.5);
  const rent = [
    ['Rent', f.rent],
    ['Renters insurance', f.rentersIns],
  ].filter(([, x]) => x > 0.5);
  const rows = (list) => list.map(([k, x]) => `<tr><td>${k}</td><td class="n">${money(x)}</td></tr>`).join('');
  return `<div class="split">
    <table class="mini"><caption>Owning, month 1–12 average</caption><tbody>${rows(own)}</tbody><tfoot><tr><th scope="row">Total</th><td class="n">${money(r.ownMonthly)}</td></tr></tfoot></table>
    <table class="mini"><caption>Renting, month 1–12 average</caption><tbody>${rows(rent)}</tbody><tfoot><tr><th scope="row">Total</th><td class="n">${money(r.rentMonthly)}</td></tr></tfoot></table>
  </div>`;
}

export function render(r, v, { width = 640 } = {}) {
  const buyWins = r.advantage >= 0;
  const be =
    r.breakEven == null
      ? 'Buying doesn’t pull ahead within 30 years with these numbers.'
      : r.breakEven <= r.years
        ? `Buying pulls ahead in year ${r.breakEven}.`
        : `Buying would pull ahead in year ${r.breakEven}, after you plan to move.`;
  const chart = lineChart({
    series: [
      { name: 'Buy', values: r.timeline.map((t) => t.buy), cls: 's1' },
      { name: 'Rent', values: r.timeline.map((t) => t.rent), cls: 's2' },
    ],
    labels: r.timeline.map((t) => (t.year === 0 ? 'Now' : `Yr ${t.year}`)),
    width,
    marker: r.breakEven && r.breakEven <= r.years ? { index: r.breakEven, label: `Break-even, year ${r.breakEven}` } : undefined,
    title: `Net worth if you buy versus rent over ${r.years} years`,
  });
  const table = r.timeline
    .filter((t) => t.year > 0)
    .map((t) => `<tr><td data-l="Year">${t.year}</td><td class="n" data-l="Home value">${money(t.homeValue)}</td><td class="n" data-l="Loan balance">${money(t.balance)}</td><td class="n" data-l="Buy net worth">${money(t.buy)}</td><td class="n" data-l="Rent net worth">${money(t.rent)}</td><td class="n ${t.buy >= t.rent ? 'pos' : 'neg'}" data-l="Buy minus rent">${money(t.buy - t.rent)}</td></tr>`)
    .join('');

  return `
  <div class="verdict ${buyWins ? 'good' : 'alt'}">
    <p class="kicker">After ${r.years} ${r.years === 1 ? 'year' : 'years'}</p>
    <p class="big">${buyWins ? 'Buying' : 'Renting'} wins by ${money(Math.abs(r.advantage))}</p>
    <p>${be}</p>
  </div>
  <dl class="stats">
    <div><dt>Net worth if you buy</dt><dd>${money(r.buyNetWorth)}</dd></div>
    <div><dt>Net worth if you rent</dt><dd>${money(r.rentNetWorth)}</dd></div>
    <div><dt>Cash needed to buy</dt><dd>${money(r.upfront)}</dd></div>
    <div><dt>Monthly mortgage payment</dt><dd>${money(r.payment)}</dd></div>
  </dl>
  <h3 class="rh">Net worth over time</h3>
  <ul class="legend"><li class="s1">Buy: home equity after selling costs, plus savings</li><li class="s2">Rent: invested savings</li></ul>
  <div class="chart-wrap">${chart}</div>
  <h3 class="rh">Monthly housing cost in year one</h3>
  ${costRows(r)}
  <p class="note">${r.ownMonthly > r.rentMonthly ? `Owning costs ${money(r.ownMonthly - r.rentMonthly)} more per month at first; the renter invests that difference.` : `Owning costs ${money(r.rentMonthly - r.ownMonthly)} less per month at first; the buyer invests that difference.`}</p>
  <details class="year-table"><summary>Year-by-year table</summary>
    <div class="scroll"><table class="data stack"><thead><tr><th>Year</th><th>Home value</th><th>Loan balance</th><th>Buy net worth</th><th>Rent net worth</th><th>Buy minus rent</th></tr></thead><tbody>${table}</tbody></table></div>
  </details>
  <p class="actions"><button type="button" class="link-btn" data-copy>Copy link to these results</button> <button type="button" class="link-btn" data-reset>Reset</button></p>`;
}
