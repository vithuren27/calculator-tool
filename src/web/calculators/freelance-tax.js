// Freelance / self-employed tax set-aside calculator (US federal + a flat state rate).
//
// The set-aside is the *extra* tax your freelance income creates: total tax with the
// freelance income minus the tax you'd owe on your other income alone (which your
// employer already withholds). That's what you need to save from your invoices.

import { money, pct } from '../lib/format.js';
import { ADDITIONAL_MEDICARE_THRESHOLD, FILING_STATUSES, LATEST_YEAR, RATES, TAX_YEARS, YEARS } from './tax-data.js';

export const fields = [
  { name: 'year', label: 'Tax year', type: 'select', default: LATEST_YEAR, options: YEARS.slice().reverse().map((y) => ({ value: y, label: String(y) })), group: 'You' },
  { name: 'status', label: 'Filing status', type: 'select', default: 'single', options: FILING_STATUSES, group: 'You' },
  { name: 'revenue', label: 'Freelance income for the year', type: 'money', default: 85000, min: 0, max: 100000000, decimals: 0, group: 'Your freelance work', help: 'Everything clients will pay you, before expenses.' },
  { name: 'expenses', label: 'Business expenses', type: 'money', default: 9000, min: 0, max: 100000000, decimals: 0, group: 'Your freelance work', help: 'Software, equipment, home office, travel, fees.' },
  { name: 'wages', label: 'Salary from a job (W-2)', type: 'money', default: 0, min: 0, max: 100000000, decimals: 0, group: 'Other income', help: 'Your own wages. We assume your employer withholds the tax on them.' },
  { name: 'state', label: 'State income tax rate', type: 'percent', default: 5, min: 0, max: 15, group: 'Other income', help: 'Your state’s rate on extra income. Use 0 for states like Texas, Florida and Washington.' },
  { name: 'otherIncome', label: 'Other taxable income', type: 'money', default: 0, min: 0, max: 100000000, decimals: 0, advanced: true, help: 'A spouse’s wages if filing jointly, interest, and so on. Tax on it is assumed to be covered already.' },
  { name: 'adjustments', label: 'Retirement contributions and health insurance', type: 'money', default: 0, min: 0, max: 10000000, decimals: 0, advanced: true, help: 'SEP-IRA or solo 401(k) contributions and self-employed health insurance premiums you’ll deduct.' },
  { name: 'itemized', label: 'Itemized deductions', type: 'money', default: 0, min: 0, max: 100000000, decimals: 0, advanced: true, help: 'Leave at 0 to use the standard deduction.' },
  { name: 'sstb', label: 'My work is a “specified service” business', type: 'checkbox', default: false, advanced: true, help: 'Consulting, law, accounting, health, financial services, performing arts or athletics. This only matters at higher incomes, where the 20% business income deduction phases out faster.' },
];

export function bracketTax(taxable, tops) {
  let tax = 0;
  let floor = 0;
  for (let i = 0; i < RATES.length; i++) {
    const top = tops[i] ?? Infinity;
    if (taxable <= floor) break;
    tax += (Math.min(taxable, top) - floor) * RATES[i];
    floor = top;
  }
  return tax;
}

export function marginalRate(taxable, tops) {
  const i = tops.findIndex((top) => taxable < top);
  return RATES[i === -1 ? RATES.length - 1 : i];
}

/** Self-employment tax (Schedule SE). */
export function selfEmploymentTax(net, { wages = 0, status = 'single', year = LATEST_YEAR } = {}) {
  const y = TAX_YEARS[year];
  const earnings = Math.max(0, net) * 0.9235;
  if (earnings < 400) return { earnings, socialSecurity: 0, medicare: 0, additionalMedicare: 0, total: 0, deductibleHalf: 0 };
  const socialSecurity = 0.124 * Math.min(earnings, Math.max(0, y.ssWageBase - wages));
  const medicare = 0.029 * earnings;
  const additionalMedicare = 0.009 * Math.max(0, earnings - Math.max(0, ADDITIONAL_MEDICARE_THRESHOLD[status] - wages));
  return {
    earnings,
    socialSecurity,
    medicare,
    additionalMedicare,
    total: socialSecurity + medicare + additionalMedicare,
    deductibleHalf: (socialSecurity + medicare) / 2,
  };
}

/** Section 199A deduction for a solo freelancer with no employees or significant property. */
export function qbiDeduction(qbi, taxableBeforeQbi, { status, year, sstb }) {
  const { threshold, range, minDeduction, minQbi } = TAX_YEARS[year].qbi;
  if (qbi <= 0) return 0;
  const over = taxableBeforeQbi - threshold[status];
  const phase = Math.min(1, Math.max(0, over / range[status]));
  // With no W-2 wages paid, the wage limit is zero: a regular business phases down
  // linearly; a specified service business also loses that share of its QBI first.
  let d = 0.2 * qbi * (1 - phase) * (sstb ? 1 - phase : 1);
  d = Math.min(d, 0.2 * taxableBeforeQbi);
  const stillQualifies = !(sstb && phase >= 1);
  if (stillQualifies && qbi >= minQbi) d = Math.max(d, minDeduction);
  return Math.max(0, d);
}

function taxes(v) {
  const y = TAX_YEARS[v.year];
  const net = v.revenue - v.expenses;
  const se = selfEmploymentTax(net, v);
  const adjustments = Math.min(v.adjustments, Math.max(0, net - se.deductibleHalf));
  const deduction = Math.max(y.standardDeduction[v.status], v.itemized);
  const otherIncome = v.wages + v.otherIncome;

  const agi = otherIncome + net - se.deductibleHalf - adjustments;
  const beforeQbi = Math.max(0, agi - deduction);
  const qbi = qbiDeduction(Math.max(0, net - se.deductibleHalf - adjustments), beforeQbi, v);
  const taxable = Math.max(0, beforeQbi - qbi);
  const incomeTax = bracketTax(taxable, y.brackets[v.status]);

  const baseTaxable = Math.max(0, otherIncome - deduction);
  const baseIncomeTax = bracketTax(baseTaxable, y.brackets[v.status]);

  const federalIncome = incomeTax - baseIncomeTax;
  const state = (v.state / 100) * Math.max(0, net - se.deductibleHalf - adjustments);
  return { net, se, adjustments, deduction, agi, qbi, taxable, incomeTax, federalIncome, state, total: se.total + federalIncome + state, bracket: marginalRate(taxable, y.brackets[v.status]) };
}

export function compute(v) {
  const t = taxes(v);
  const step = 1000;
  const next = taxes({ ...v, revenue: v.revenue + step });
  const setAside = Math.max(0, t.total);
  return {
    year: v.year,
    dueDates: TAX_YEARS[v.year].dueDates,
    revenue: v.revenue,
    ...t,
    setAside,
    quarterly: setAside / 4,
    shareOfRevenue: v.revenue > 0 ? setAside / v.revenue : 0,
    shareOfNet: t.net > 0 ? setAside / t.net : 0,
    marginal: Math.max(0, (next.total - t.total) / step),
    keep: t.net - setAside,
  };
}

export function summary(r) {
  if (r.setAside <= 0) return 'With these numbers there is no extra tax to set aside.';
  return `Set aside about ${money(r.setAside)}, or ${pct(r.shareOfRevenue, 0)} of each payment. Quarterly estimated payments of about ${money(r.quarterly)}.`;
}

export function render(r) {
  if (r.net <= 0) {
    return `<div class="verdict good"><p class="kicker">${r.year} tax year</p><p class="big">Nothing to set aside</p><p>Your expenses are at least as large as your freelance income, so there’s no self-employment tax. A business loss can lower the tax on your other income.</p></div>
    <p class="actions"><button type="button" class="link-btn" data-reset>Reset</button></p>`;
  }
  const parts = [
    { label: 'Self-employment tax', value: r.se.total, cls: 's1' },
    { label: 'Federal income tax', value: Math.max(0, r.federalIncome), cls: 's2' },
    { label: 'State income tax', value: r.state, cls: 's3' },
    { label: 'Yours to keep', value: Math.max(0, r.keep), cls: 'keep' },
  ];
  const whole = parts.reduce((a, b) => a + b.value, 0) || 1;
  const bar = parts
    .filter((p) => p.value > 0)
    .map((p) => `<span class="seg ${p.cls}" style="width:${((p.value / whole) * 100).toFixed(2)}%" title="${p.label}: ${money(p.value)}"></span>`)
    .join('');
  const keys = parts.map((p) => `<li class="${p.cls}"><span>${p.label}</span><b>${money(p.value)}</b></li>`).join('');
  const quarters = r.dueDates.map((d, i) => `<li><span>Payment ${i + 1}</span><b>${money(r.quarterly)}</b><small>due ${d}</small></li>`).join('');

  return `
  <div class="verdict good">
    <p class="kicker">${r.year} tax year</p>
    <p class="big">Set aside ${pct(r.shareOfRevenue, 0)} of every payment</p>
    <p>That’s about <strong>${money(r.setAside)}</strong> for the year, or <strong>${money(r.quarterly)}</strong> per quarterly estimated payment.</p>
  </div>
  <dl class="stats">
    <div><dt>Total to set aside</dt><dd>${money(r.setAside)}</dd></div>
    <div><dt>Share of your profit</dt><dd>${pct(r.shareOfNet)}</dd></div>
    <div><dt>Tax on your next $1,000</dt><dd>${money(r.marginal * 1000)}</dd></div>
    <div><dt>Federal tax bracket</dt><dd>${pct(r.bracket, 0)}</dd></div>
  </dl>
  <h3 class="rh">Where your ${money(r.net)} profit goes</h3>
  <div class="stackbar" role="img" aria-label="${parts.map((p) => `${p.label} ${money(p.value)}`).join(', ')}">${bar}</div>
  <ul class="keys">${keys}</ul>
  <h3 class="rh">Quarterly estimated payments</h3>
  <ul class="quarters">${quarters}</ul>
  <details class="year-table"><summary>How this was calculated</summary>
    <div class="scroll"><table class="data"><tbody>
      <tr><td>Freelance income</td><td class="n">${money(r.revenue)}</td></tr>
      <tr><td>Profit after expenses</td><td class="n">${money(r.net)}</td></tr>
      <tr><td>Earnings subject to self-employment tax (92.35%)</td><td class="n">${money(r.se.earnings)}</td></tr>
      <tr><td>Social Security tax (12.4%)</td><td class="n">${money(r.se.socialSecurity)}</td></tr>
      <tr><td>Medicare tax (2.9%)</td><td class="n">${money(r.se.medicare)}</td></tr>
      ${r.se.additionalMedicare > 0 ? `<tr><td>Additional Medicare tax (0.9%)</td><td class="n">${money(r.se.additionalMedicare)}</td></tr>` : ''}
      <tr><td>Deductible half of self-employment tax</td><td class="n">−${money(r.se.deductibleHalf)}</td></tr>
      ${r.adjustments > 0 ? `<tr><td>Retirement and health insurance deductions</td><td class="n">−${money(r.adjustments)}</td></tr>` : ''}
      <tr><td>Adjusted gross income</td><td class="n">${money(r.agi)}</td></tr>
      <tr><td>Standard or itemized deduction</td><td class="n">−${money(r.deduction)}</td></tr>
      <tr><td>Qualified business income deduction</td><td class="n">−${money(r.qbi)}</td></tr>
      <tr><td>Taxable income</td><td class="n">${money(r.taxable)}</td></tr>
      <tr><td>Federal income tax caused by freelancing</td><td class="n">${money(r.federalIncome)}</td></tr>
      <tr><td>State income tax (estimate)</td><td class="n">${money(r.state)}</td></tr>
    </tbody></table></div>
  </details>
  <p class="actions"><button type="button" class="link-btn" data-copy>Copy link to these results</button> <button type="button" class="link-btn" data-reset>Reset</button></p>`;
}
