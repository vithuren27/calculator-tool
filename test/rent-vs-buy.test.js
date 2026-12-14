import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compute, fields, monthlyPayment, render, summary } from '../src/web/calculators/rent-vs-buy.js';
import { defaultsOf } from '../src/web/lib/fields.js';

const base = defaultsOf(fields);
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('monthly payment matches the standard amortization formula', () => {
  near(monthlyPayment(320000, 0.0625, 30), 1970.3, 0.01);
  near(monthlyPayment(200000, 0.06, 15), 1687.71, 0.01);
  near(monthlyPayment(120000, 0, 10), 1000, 1e-9);
  assert.equal(monthlyPayment(0, 0.06, 30), 0);
});

test('the loan is paid off by the end of its term', () => {
  const r = compute({ ...base, term: 15, years: 15 });
  near(r.balance, 0, 0.5);
});

test('starting position: buyer has down payment minus selling costs, renter has all upfront cash', () => {
  const r = compute(base);
  const start = r.timeline[0];
  near(start.rent, 400000 * 0.2 + 400000 * 0.03);
  near(start.buy, 400000 * (1 - 0.06) - 320000);
});

test('PMI is charged only with less than 20% down', () => {
  assert.equal(compute(base).firstYear.pmi, 0);
  const r = compute({ ...base, downPct: 10 });
  near(r.firstYear.pmi, (360000 * 0.005) / 12);
});

test('very expensive rent makes buying win quickly; a short stay favors renting', () => {
  const pricey = compute({ ...base, rent: 5000 });
  assert.ok(pricey.advantage > 0);
  assert.equal(pricey.breakEven, 1);
  const short = compute({ ...base, years: 2 });
  assert.ok(short.advantage < 0);
});

test('break-even is null when buying never catches up', () => {
  const r = compute({ ...base, rent: 800, appreciation: 0, rentGrowth: 0 });
  assert.equal(r.breakEven, null);
  assert.match(render(r, base), /doesn’t pull ahead within 30 years/);
});

test('timeline length follows the horizon and results render without NaN', () => {
  const r = compute({ ...base, years: 25 });
  assert.equal(r.timeline.length, 26);
  const html = render(r, base, { width: 360 });
  assert.doesNotMatch(html, /NaN|undefined|Infinity/);
  assert.match(summary(r), /after 25 years/);
});
