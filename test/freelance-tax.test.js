import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bracketTax, compute, fields, marginalRate, qbiDeduction, render, selfEmploymentTax } from '../src/web/calculators/freelance-tax.js';
import { TAX_YEARS, YEARS } from '../src/web/calculators/tax-data.js';
import { defaultsOf } from '../src/web/lib/fields.js';

const base = defaultsOf(fields);
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('tax tables are complete and increasing', () => {
  for (const y of YEARS) {
    const t = TAX_YEARS[y];
    for (const s of ['single', 'mfj', 'mfs', 'hoh']) {
      assert.equal(t.brackets[s].length, 6, `${y} ${s}`);
      t.brackets[s].forEach((top, i) => i && assert.ok(top > t.brackets[s][i - 1], `${y} ${s} bracket ${i}`));
      assert.ok(t.standardDeduction[s] > 0);
      assert.ok(t.qbi.threshold[s] > 0 && t.qbi.range[s] > 0);
    }
    assert.equal(t.dueDates.length, 4);
  }
});

test('bracket tax for 2026 single filers', () => {
  const tops = TAX_YEARS[2026].brackets.single;
  assert.equal(bracketTax(0, tops), 0);
  near(bracketTax(12400, tops), 1240);
  near(bracketTax(50400, tops), 1240 + 0.12 * 38000);
  near(bracketTax(100000, tops), 1240 + 4560 + 0.22 * (100000 - 50400));
  assert.equal(marginalRate(50000, tops), 0.12);
  assert.equal(marginalRate(1e7, tops), 0.37);
});

test('self-employment tax: 15.3% of 92.35%, wage base and $400 floor', () => {
  const se = selfEmploymentTax(100000, { year: 2026, status: 'single' });
  near(se.total, 100000 * 0.9235 * 0.153);
  near(se.deductibleHalf, se.total / 2);
  assert.equal(selfEmploymentTax(400, { year: 2026 }).total, 0);

  // W-2 wages above the wage base leave only Medicare.
  const capped = selfEmploymentTax(50000, { year: 2026, status: 'single', wages: 200000 });
  assert.equal(capped.socialSecurity, 0);
  near(capped.medicare, 50000 * 0.9235 * 0.029);
  near(capped.additionalMedicare, 50000 * 0.9235 * 0.009);

  // Social Security stops at the 2027 wage base.
  const high = selfEmploymentTax(400000, { year: 2027, status: 'mfj' });
  near(high.socialSecurity, 0.124 * 192300);
  near(high.additionalMedicare, 0.009 * (400000 * 0.9235 - 250000));
});

test('QBI deduction: 20%, capped by taxable income, phased out above the threshold', () => {
  const o = { status: 'single', year: 2026, sstb: false };
  near(qbiDeduction(50000, 100000, o), 10000);
  near(qbiDeduction(50000, 30000, o), 6000);
  const mid = 201750 + 37500;
  near(qbiDeduction(50000, mid, o), 5000);
  near(qbiDeduction(50000, mid, { ...o, sstb: true }), 2500);
  assert.equal(qbiDeduction(50000, 300000, { ...o, sstb: true }), 0);
  // Minimum deduction for small active businesses.
  near(qbiDeduction(1500, 100000, o), 400);
  near(qbiDeduction(1500, 100000, { ...o, year: 2027 }), 415);
});

test('default scenario matches a hand calculation (2027, single, $76,000 profit)', () => {
  const r = compute({ ...base, year: 2027 });
  near(r.se.total, 10738.46);
  near(r.agi, 70630.77);
  near(r.qbi, 10806.15);
  near(r.taxable, 43224.62);
  near(r.federalIncome, 4930.95);
  near(r.state, 3531.54);
  near(r.setAside, 19200.95);
  near(r.quarterly, 19200.95 / 4);
});

test('with a salary, only the extra tax is set aside and it is higher per dollar', () => {
  const solo = compute({ ...base, year: 2026 });
  const withJob = compute({ ...base, year: 2026, wages: 90000 });
  assert.ok(withJob.shareOfNet > solo.shareOfNet);
  assert.ok(withJob.marginal > solo.marginal);
});

test('a loss means nothing to set aside', () => {
  const r = compute({ ...base, revenue: 5000, expenses: 8000 });
  assert.equal(r.setAside, 0);
  assert.match(render(r), /Nothing to set aside/);
});

test('every filing status and year renders cleanly', () => {
  for (const year of YEARS) {
    for (const status of ['single', 'mfj', 'mfs', 'hoh']) {
      for (const revenue of [20000, 150000, 900000]) {
        const html = render(compute({ ...base, year, status, revenue, wages: 60000, sstb: true }));
        assert.doesNotMatch(html, /NaN|undefined|Infinity/, `${year} ${status} ${revenue}`);
      }
    }
  }
});
