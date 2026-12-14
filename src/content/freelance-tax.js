import { FILING_STATUSES, LATEST_YEAR, RATES, TAX_YEARS, YEARS } from '../web/calculators/tax-data.js';
import { money, pct } from '../web/lib/format.js';

const Y = LATEST_YEAR;
const T = TAX_YEARS[Y];
const PREV = YEARS.filter((y) => y < Y).pop();

function bracketTable(year) {
  const t = TAX_YEARS[year];
  const statuses = FILING_STATUSES.filter((s) => ['single', 'mfj', 'hoh'].includes(s.value));
  const range = (tops, i) => {
    const lo = i === 0 ? 0 : tops[i - 1] + 1;
    return i < tops.length ? `${money(lo)} – ${money(tops[i])}` : `Over ${money(tops[i - 1])}`;
  };
  const rows = RATES.map((rate, i) => `<tr><td data-l="Rate">${pct(rate, 0)}</td>${statuses.map((s) => `<td class="n" data-l="${s.label}">${range(t.brackets[s.value], i)}</td>`).join('')}</tr>`).join('');
  return `<div class="scroll"><table class="data stack"><caption>${year} federal income tax brackets (taxable income)</caption><thead><tr><th>Rate</th>${statuses.map((s) => `<th>${s.label}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

export default {
  slug: 'freelance-tax-calculator',
  module: 'freelance-tax',
  nav: 'Freelance taxes',
  category: 'Taxes',
  h1: 'Freelance Tax Calculator: How Much to Set Aside',
  metaTitle: `Freelance Tax Calculator ${Y}: How Much to Set Aside for Taxes`,
  description: `Find out how much of each payment to save for taxes as a freelancer or 1099 contractor. Self-employment, federal and state tax with ${Y} brackets and quarterly due dates.`,
  card: 'The share of every invoice to save, and your quarterly payments.',
  teaser: ({ result: r }) => `Example: set aside ${pct(r.shareOfRevenue, 0)} of ${money(r.revenue)} in ${r.year}`,
  intro: `Enter what you expect to earn this year. You’ll get the share of every client payment to put aside, your quarterly estimated tax payments and due dates, using the IRS’s ${Y} figures${PREV ? ` (switch to ${PREV} if you’re finishing last year)` : ''}.`,
  updated: '2026-12-14',
  related: ['rent-vs-buy-calculator', 'meal-prep-cost-calculator'],

  sections: ({ values: v, result: r }) => [
    {
      id: 'how-much',
      heading: 'How much should a freelancer set aside for taxes?',
      html: `<p>The common advice is 25–30% of what you earn, but the right number depends on your profit, your other income and your state. With the example above (${money(v.revenue)} of client income, ${money(v.expenses)} of expenses, single, ${v.state}% state tax) the answer is <strong>${pct(r.shareOfRevenue, 0)} of every payment</strong>, or ${money(r.setAside)} for the year.</p>
<p>That percentage is of what clients pay you, before expenses, so you can apply it the moment money lands: move ${pct(r.shareOfRevenue, 0)} of each payment into a separate savings account and pay your quarterly taxes from there.</p>`,
    },
    {
      id: 'taxes-you-pay',
      heading: 'The three taxes on freelance income',
      html: `<h3>1. Self-employment tax: 15.3%</h3>
<p>As an employee, your employer pays half of your Social Security and Medicare taxes. Self-employed, you pay both halves: 12.4% for Social Security and 2.9% for Medicare, on 92.35% of your profit. Social Security stops at the wage base (${money(T.ssWageBase)} in ${Y}${PREV ? `, ${money(TAX_YEARS[PREV].ssWageBase)} in ${PREV}` : ''}), counting any salary from a job first. Above $200,000 ($250,000 for married couples filing jointly), an extra 0.9% Medicare tax applies. You can deduct half of your self-employment tax from your income.</p>
<h3>2. Federal income tax: 10% to 37%</h3>
<p>Your profit is added to any other income and taxed at the regular rates, after the standard deduction (${money(T.standardDeduction.single)} for single filers in ${Y}, ${money(T.standardDeduction.mfj)} for married couples). Many freelancers also get the <strong>qualified business income deduction</strong>, which takes up to 20% of your business profit off your taxable income. Above ${money(T.qbi.threshold.single)} of taxable income for single filers (${money(T.qbi.threshold.mfj)} for joint filers) it shrinks. By ${money(T.qbi.threshold.single + T.qbi.range.single)} (${money(T.qbi.threshold.mfj + T.qbi.range.mfj)} joint) it’s gone for specified service fields like consulting, law and health, and businesses without employees or significant equipment lose nearly all of it too.</p>
<h3>3. State income tax</h3>
<p>Most states tax freelance profit like any other income. Rates range from 0% (Texas, Florida, Washington, Nevada and others) to over 10% at the top in California. Enter the rate that applies to your extra income.</p>`,
    },
    {
      id: 'method',
      heading: 'How this calculator works it out',
      html: `<ol>
<li>Profit = freelance income − business expenses.</li>
<li>Self-employment tax = 15.3% of 92.35% of profit, with Social Security capped at the wage base, plus any 0.9% Additional Medicare Tax.</li>
<li>Adjusted gross income = other income + profit − half of the self-employment tax − retirement and health insurance deductions.</li>
<li>Taxable income = adjusted gross income − the larger of the standard deduction or your itemized deductions − the qualified business income deduction.</li>
<li>Federal income tax from freelancing = tax on that taxable income − the tax you’d owe on your other income alone.</li>
<li>State tax = your state rate × profit after the deductible half of self-employment tax.</li>
</ol>
<p>Step 5 matters if you also have a job: your employer already withholds tax on your salary, so only the extra tax your freelance work adds needs saving. Freelance income on top of a salary is often taxed at a higher bracket than you’d expect.</p>`,
    },
    {
      id: 'quarterly',
      heading: `Quarterly estimated tax payments and ${Y} due dates`,
      html: `<p>The IRS expects tax to be paid as you earn. If you’ll owe $1,000 or more when you file, you’re generally required to pay estimated tax four times a year using Form 1040-ES. You can pay online through IRS Direct Pay or your IRS online account.</p>
<div class="scroll"><table class="data"><thead><tr><th>Payment</th>${YEARS.slice().reverse().map((y) => `<th>${y} tax year</th>`).join('')}</tr></thead><tbody>${[0, 1, 2, 3].map((i) => `<tr><td>${i + 1}</td>${YEARS.slice().reverse().map((y) => `<td>${TAX_YEARS[y].dueDates[i]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<p><strong>Avoiding the underpayment penalty.</strong> You won’t owe a penalty if your payments plus any withholding cover at least 90% of this year’s tax, or 100% of last year’s total tax (110% if last year’s adjusted gross income was over $150,000). Paying last year’s tax in four equal parts is the simplest way to stay safe when your income is hard to predict.</p>
<p>If you also have a job, you can skip quarterly payments by raising the withholding on your Form W-4 instead. Withholding counts as if it were paid evenly through the year.</p>`,
    },
    {
      id: 'brackets',
      heading: `${Y} tax brackets`,
      html: `<p>The rates are the same as last year; the income ranges rose with inflation. These apply to taxable income, after deductions.</p>${bracketTable(Y)}${PREV ? `<details class="more-table"><summary>${PREV} brackets</summary>${bracketTable(PREV)}</details>` : ''}
<p class="note">Sources: IRS Revenue Procedures 2025-32 (for 2026) and 2026-35 (for 2027); Social Security Administration wage base announcements.</p>`,
    },
    {
      id: 'assumptions',
      heading: 'What this calculator assumes',
      html: `<ul>
<li>You’re a sole proprietor or single-member LLC filing Schedule C, with no employees.</li>
<li>Tax on your salary and other income is already covered by withholding.</li>
<li>No tax credits (such as the child tax credit) and none of the newer deductions for tips, overtime, car loan interest or seniors. Credits would lower your bill.</li>
<li>State tax is a single flat rate. Some cities, like New York City, add their own income tax.</li>
<li>It doesn’t model the alternative minimum tax or the 3.8% net investment income tax.</li>
</ul>
<p>For a large or complicated situation, check your numbers with a tax professional.</p>`,
    },
  ],

  faq: [
    {
      q: 'What percentage of my income should I save for taxes as a freelancer?',
      a: 'Most freelancers need 20–35% of their client payments. Lower profit, no other income and no state tax push it down; high income, a day job and high state taxes push it up. The calculator gives your own percentage.',
    },
    {
      q: 'Do I have to make quarterly estimated payments?',
      a: 'Generally yes, if you expect to owe at least $1,000 for the year after withholding and credits. Missing them can mean an underpayment penalty, charged like interest on the amount that was late.',
    },
    {
      q: 'What is the self-employment tax rate?',
      a: '15.3% of 92.35% of your net profit: 12.4% for Social Security (up to the yearly wage base) and 2.9% for Medicare. An extra 0.9% Medicare tax applies to earnings above $200,000 for single filers or $250,000 for joint filers.',
    },
    {
      q: 'Should I set aside a percentage of gross income or profit?',
      a: 'Using gross payments is easier, because you can move money the moment a client pays. The percentage in the results is of gross freelance income, already adjusted for your expenses.',
    },
    {
      q: 'What is the qualified business income (QBI) deduction?',
      a: 'A deduction of up to 20% of the profit from a pass-through business such as a sole proprietorship. It lowers income tax, not self-employment tax. It was made permanent in 2025, and from 2026 there’s a minimum deduction of $400 for active businesses with at least $1,000 of qualified income.',
    },
    {
      q: 'I have a full-time job too. How much should I set aside?',
      a: 'Enter your salary in the calculator. Your freelance profit is taxed on top of your salary, so it often lands in a higher bracket. Your salary also counts toward the Social Security wage base, which can lower your self-employment tax at high incomes.',
    },
  ],
};
