// Meal-prep cost planner: cost per serving from grocery prices, with unit
// conversion, a weekly shopping list, and savings versus buying the meal.

import { esc, money, pct } from '../lib/format.js';

/** Conversion to a base unit per kind: grams, millilitres or items. */
export const UNITS = {
  oz: { kind: 'weight', f: 28.349523125, label: 'oz' },
  lb: { kind: 'weight', f: 453.59237, label: 'lb' },
  g: { kind: 'weight', f: 1, label: 'g' },
  kg: { kind: 'weight', f: 1000, label: 'kg' },
  floz: { kind: 'volume', f: 29.5735295625, label: 'fl oz' },
  cup: { kind: 'volume', f: 236.5882365, label: 'cup' },
  tbsp: { kind: 'volume', f: 14.78676478125, label: 'tbsp' },
  tsp: { kind: 'volume', f: 4.92892159375, label: 'tsp' },
  ml: { kind: 'volume', f: 1, label: 'ml' },
  l: { kind: 'volume', f: 1000, label: 'liter' },
  each: { kind: 'count', f: 1, label: 'each' },
  dozen: { kind: 'count', f: 12, label: 'dozen' },
};

const unitOptions = Object.entries(UNITS).map(([value, u]) => ({ value, label: u.label }));

export const fields = [
  {
    name: 'ingredients',
    label: 'Ingredients for one batch',
    type: 'rows',
    rowLabel: 'Ingredient',
    help: 'Example recipe: chicken teriyaki rice bowls. Replace it with yours. The package and the amount you use need the same kind of unit: weight, volume or count.',
    columns: [
      { name: 'name', label: 'Ingredient', type: 'text', default: '', placeholder: 'e.g. Chicken breast' },
      { name: 'price', label: 'Package price', type: 'money', default: 0, min: 0, max: 10000 },
      { name: 'packSize', label: 'Package size', type: 'number', default: 1, min: 0, max: 100000 },
      { name: 'packUnit', label: 'Unit', type: 'select', default: 'oz', options: unitOptions },
      { name: 'used', label: 'Amount used', type: 'number', default: 1, min: 0, max: 100000 },
      { name: 'usedUnit', label: 'Unit', type: 'select', default: 'oz', options: unitOptions },
    ],
    default: [
      { name: 'Chicken breast', price: 9.49, packSize: 2, packUnit: 'lb', used: 2, usedUnit: 'lb' },
      { name: 'Jasmine rice', price: 3.99, packSize: 2, packUnit: 'lb', used: 14, usedUnit: 'oz' },
      { name: 'Frozen broccoli', price: 2.49, packSize: 12, packUnit: 'oz', used: 24, usedUnit: 'oz' },
      { name: 'Teriyaki sauce', price: 3.49, packSize: 10, packUnit: 'floz', used: 0.5, usedUnit: 'cup' },
      { name: 'Olive oil', price: 9.99, packSize: 500, packUnit: 'ml', used: 2, usedUnit: 'tbsp' },
      { name: 'Green onions', price: 0.99, packSize: 1, packUnit: 'each', used: 1, usedUnit: 'each' },
    ],
  },
  { name: 'servings', label: 'Servings per batch', type: 'number', default: 5, min: 1, max: 200, decimals: 0, group: 'Your plan' },
  { name: 'batches', label: 'Batches per week', type: 'number', default: 1, min: 0.1, max: 21, decimals: 2, group: 'Your plan', help: 'Use 0.5 if you cook every other week.' },
  { name: 'eatOut', label: 'Price of the meal you’d buy instead', type: 'money', default: 14, min: 0, max: 1000, group: 'Your plan', help: 'Lunch out, takeout or a delivery meal.' },
];

export function compute(v) {
  if (!v.ingredients.length) return { error: 'Add at least one ingredient to see your costs.' };
  const items = [];
  for (const [i, row] of v.ingredients.entries()) {
    const name = row.name || `Ingredient ${i + 1}`;
    const pack = UNITS[row.packUnit];
    const use = UNITS[row.usedUnit];
    if (pack.kind !== use.kind) {
      return { error: `${name}: a package measured in ${pack.label} can’t be compared with an amount in ${use.label}. Use the same kind of unit for both (weight, volume or count).` };
    }
    if (!(row.packSize > 0)) return { error: `${name}: the package size must be more than zero.` };
    const share = (row.used * use.f) / (row.packSize * pack.f);
    const packs = Math.ceil(share * v.batches - 1e-9);
    items.push({ name, cost: row.price * share, share, packs, shopping: packs * row.price });
  }
  const batchCost = items.reduce((a, b) => a + b.cost, 0);
  const perServing = batchCost / v.servings;
  const servingsPerWeek = v.servings * v.batches;
  const weekly = batchCost * v.batches;
  const eatOutWeekly = servingsPerWeek * v.eatOut;
  const shoppingWeek = items.reduce((a, b) => a + b.shopping, 0);
  return {
    items: items.sort((a, b) => b.cost - a.cost),
    batchCost,
    perServing,
    servingsPerWeek,
    weekly,
    monthly: (weekly * 52) / 12,
    yearly: weekly * 52,
    eatOut: v.eatOut,
    eatOutWeekly,
    savingsWeekly: eatOutWeekly - weekly,
    savingsMonthly: ((eatOutWeekly - weekly) * 52) / 12,
    savingsYearly: (eatOutWeekly - weekly) * 52,
    shoppingWeek,
  };
}

export function summary(r) {
  const s = r.savingsMonthly >= 0 ? `saves about ${money(r.savingsMonthly)} a month` : `costs ${money(-r.savingsMonthly)} a month more`;
  return `Each serving costs about ${money(r.perServing, { cents: true })}. Meal prepping ${s} compared with buying the meal.`;
}

export function render(r) {
  const saves = r.savingsWeekly >= 0;
  const max = Math.max(r.weekly, r.eatOutWeekly) || 1;
  const top = r.items[0]?.cost || 1;
  const breakdown = r.items
    .map((it) => `<li><span class="name">${esc(it.name)}</span><span class="bar"><span style="width:${((it.cost / top) * 100).toFixed(1)}%"></span></span><b>${money(it.cost, { cents: true })}</b><small>${pct(r.batchCost ? it.cost / r.batchCost : 0, 0)}</small></li>`)
    .join('');
  const shopping = r.items.map((it) => `<tr><td data-l="Item">${esc(it.name)}</td><td class="n" data-l="Packages">${it.packs}</td><td class="n" data-l="Cost">${money(it.shopping, { cents: true })}</td></tr>`).join('');

  return `
  <div class="verdict ${saves ? 'good' : 'alt'}">
    <p class="kicker">Cost per serving</p>
    <p class="big">${money(r.perServing, { cents: true })}</p>
    <p>${saves ? `You save <strong>${money(r.savingsMonthly)} a month</strong> (${money(r.savingsYearly)} a year) compared with a ${money(r.eatOut, { cents: true })} meal.` : `Buying the meal is cheaper by ${money(-r.savingsMonthly)} a month with these prices.`}</p>
  </div>
  <dl class="stats">
    <div><dt>Cost per batch</dt><dd>${money(r.batchCost, { cents: true })}</dd></div>
    <div><dt>Servings per week</dt><dd>${Number(r.servingsPerWeek.toFixed(1))}</dd></div>
    <div><dt>Food cost per month</dt><dd>${money(r.monthly)}</dd></div>
    <div><dt>Saved per year</dt><dd>${money(r.savingsYearly)}</dd></div>
  </dl>
  <h3 class="rh">One week of meals</h3>
  <ul class="compare">
    <li><span>Meal prep</span><span class="bar s1"><span style="width:${((r.weekly / max) * 100).toFixed(1)}%"></span></span><b>${money(r.weekly, { cents: true })}</b></li>
    <li><span>Buying the meal</span><span class="bar s2"><span style="width:${((r.eatOutWeekly / max) * 100).toFixed(1)}%"></span></span><b>${money(r.eatOutWeekly, { cents: true })}</b></li>
  </ul>
  <h3 class="rh">What each batch costs</h3>
  <ul class="breakdown">${breakdown}</ul>
  <details class="year-table"><summary>Shopping list for one week</summary>
    <div class="scroll"><table class="data stack"><thead><tr><th>Item</th><th>Packages</th><th>Cost</th></tr></thead><tbody>${shopping}</tbody><tfoot><tr><th scope="row">Total at the register</th><td></td><td class="n">${money(r.shoppingWeek, { cents: true })}</td></tr></tfoot></table></div>
    <p class="note">You pay for whole packages, so your first shop costs more than the food you use. Leftovers carry over to next week.</p>
  </details>
  <p class="actions"><button type="button" class="link-btn" data-copy>Copy link to these results</button> <button type="button" class="link-btn" data-reset>Reset</button></p>`;
}
