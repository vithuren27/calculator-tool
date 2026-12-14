import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compute, fields, render, UNITS } from '../src/web/calculators/meal-prep.js';
import { defaultsOf } from '../src/web/lib/fields.js';

const base = defaultsOf(fields);
const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const one = (row, extra = {}) => compute({ ...base, ...extra, ingredients: [row] });

test('unit conversions', () => {
  near(UNITS.lb.f / UNITS.oz.f, 16, 1e-9);
  near(UNITS.cup.f / UNITS.tbsp.f, 16, 1e-9);
  near(UNITS.tbsp.f / UNITS.tsp.f, 3, 1e-9);
  near(UNITS.cup.f / UNITS.floz.f, 8, 1e-9);
});

test('charges the used share of each package', () => {
  const r = one({ name: 'Rice', price: 3.99, packSize: 2, packUnit: 'lb', used: 14, usedUnit: 'oz' }, { servings: 1 });
  near(r.batchCost, (3.99 * 14) / 32);
  near(r.perServing, r.batchCost);
});

test('default recipe: cost per serving and savings', () => {
  const r = compute(base);
  near(r.batchCost, 19.19, 0.01);
  near(r.perServing, 19.19 / 5, 0.01);
  near(r.savingsWeekly, 5 * 14 - r.weekly);
  near(r.savingsMonthly, (r.savingsWeekly * 52) / 12);
});

test('shopping list buys whole packages for the week', () => {
  const r = one({ name: 'Broccoli', price: 2.49, packSize: 12, packUnit: 'oz', used: 13, usedUnit: 'oz' }, { batches: 2 });
  assert.equal(r.items[0].packs, 3);
  near(r.shoppingWeek, 3 * 2.49);
});

test('mismatched units and empty lists produce friendly errors', () => {
  assert.match(one({ name: 'Flour', price: 4, packSize: 5, packUnit: 'lb', used: 2, usedUnit: 'cup' }).error, /Flour: .* same kind of unit/);
  assert.match(one({ name: '', price: 4, packSize: 0, packUnit: 'lb', used: 2, usedUnit: 'lb' }).error, /Ingredient 1: the package size must be more than zero/);
  assert.match(compute({ ...base, ingredients: [] }).error, /at least one ingredient/);
});

test('ingredient names are escaped in the output', () => {
  const r = one({ name: '<img src=x onerror=alert(1)>', price: 1, packSize: 1, packUnit: 'each', used: 1, usedUnit: 'each' });
  const html = render(r);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test('when buying the meal is cheaper, the verdict says so', () => {
  const r = compute({ ...base, eatOut: 2 });
  assert.ok(r.savingsWeekly < 0);
  assert.match(render(r), /Buying the meal is cheaper/);
});
