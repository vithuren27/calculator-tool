import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkValue, formatValue, parseNumber, renderFields, renderRow } from '../src/web/lib/fields.js';
import { money, moneyShort, pct } from '../src/web/lib/format.js';

test('parseNumber accepts the ways people type numbers', () => {
  assert.equal(parseNumber('400,000'), 400000);
  assert.equal(parseNumber(' $1,200.50 '), 1200.5);
  assert.equal(parseNumber('6.5%'), 6.5);
  assert.equal(parseNumber(''), null);
  assert.ok(Number.isNaN(parseNumber('abc')));
});

test('checkValue enforces numbers, limits and select options', () => {
  const spec = { name: 'x', type: 'money', min: 0, max: 100 };
  assert.deepEqual(checkValue(spec, '50'), { value: 50 });
  assert.match(checkValue(spec, '').error, /Enter a number/);
  assert.match(checkValue(spec, '-1').error, /at least \$?0/);
  assert.match(checkValue(spec, '1,000').error, /at most 100/);
  const sel = { name: 's', type: 'select', default: 30, options: [{ value: 30, label: '30' }, { value: 15, label: '15' }] };
  assert.equal(checkValue(sel, '15').value, 15);
  assert.ok(checkValue(sel, '99').error);
});

test('formatValue and money formatting', () => {
  assert.equal(formatValue({ type: 'money', decimals: 0 }, 400000), '400,000');
  assert.equal(formatValue({ type: 'percent' }, 6.25), '6.25');
  assert.equal(money(1234.4), '$1,234');
  assert.equal(money(-0.2), '$0');
  assert.equal(money(9.5, { cents: true }), '$9.50');
  assert.equal(moneyShort(1250000), '$1.3M');
  assert.equal(moneyShort(-45000), '-$45k');
  assert.equal(pct(0.2349), '23.5%');
});

test('rendered fields escape user values and keep ids stable', () => {
  const rows = { name: 'items', type: 'rows', rowLabel: 'Item', columns: [{ name: 'name', label: 'Name', type: 'text', default: '' }] };
  const html = renderRow(rows, { name: '"><script>' }, 7, 1);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /id="f-items-7-name"/);
  const form = renderFields([{ name: 'a', label: 'A', type: 'number', default: 1 }, { name: 'b', label: 'B', type: 'checkbox', default: true, advanced: true }], { a: 1, b: true });
  assert.match(form, /id="f-a"/);
  assert.match(form, /<details class="more">/);
});
