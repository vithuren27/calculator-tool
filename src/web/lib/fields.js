// Form field rendering and parsing, shared by the build (to pre-render each
// calculator) and the browser (to add rows and read values).
//
// A field spec looks like:
//   { name, label, type, default, min, max, decimals, help, group, advanced,
//     prefix, suffix, options: [{ value, label }], columns: [...specs] }
// type: money | percent | number | select | checkbox | text | rows

import { esc } from './format.js';

const NUMERIC = new Set(['money', 'percent', 'number']);

export const isNumeric = (spec) => NUMERIC.has(spec.type);

/** Default values for a list of field specs, keyed by name. */
export function defaultsOf(fields) {
  return Object.fromEntries(fields.map((f) => [f.name, structuredClone(f.default)]));
}

/** "400,000" | "$1,200.50" | "6.5%" -> number; '' -> null; junk -> NaN. */
export function parseNumber(raw) {
  const s = String(raw ?? '').replace(/[\s,$%]/g, '');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/** Validate one raw input string against its spec. Returns { value, error }. */
export function checkValue(spec, raw) {
  if (spec.type === 'checkbox') return { value: Boolean(raw) };
  if (spec.type === 'text') return { value: String(raw ?? '').trim().slice(0, 80) };
  if (spec.type === 'select') {
    const opt = spec.options.find((o) => String(o.value) === String(raw));
    return opt ? { value: opt.value } : { value: spec.default, error: 'Choose an option' };
  }
  const n = parseNumber(raw);
  if (n === null) {
    if (spec.optional) return { value: 0 };
    return { value: null, error: 'Enter a number' };
  }
  if (Number.isNaN(n)) return { value: null, error: 'Enter a number' };
  if (spec.min != null && n < spec.min) return { value: n, error: `Must be at least ${formatValue(spec, spec.min)}` };
  if (spec.max != null && n > spec.max) return { value: n, error: `Must be at most ${formatValue(spec, spec.max)}` };
  return { value: n };
}

/** Format a value the way it should appear inside its input box. */
export function formatValue(spec, value) {
  if (value == null || value === '') return '';
  if (!isNumeric(spec)) return String(value);
  const digits = spec.decimals ?? (spec.type === 'money' ? 2 : 3);
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits, useGrouping: spec.type !== 'percent' }).format(value);
}

const affix = (spec) => ({
  prefix: spec.prefix ?? (spec.type === 'money' ? '$' : ''),
  suffix: spec.suffix ?? (spec.type === 'percent' ? '%' : ''),
});

function control(spec, value, id, describedBy) {
  const aria = describedBy ? ` aria-describedby="${describedBy}"` : '';
  if (spec.type === 'select') {
    const opts = spec.options
      .map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(value) ? ' selected' : ''}>${esc(o.label)}</option>`)
      .join('');
    return `<select id="${id}" name="${esc(spec.name)}"${aria}>${opts}</select>`;
  }
  if (spec.type === 'text') {
    return `<input id="${id}" name="${esc(spec.name)}" type="text" autocomplete="off" maxlength="80" value="${esc(value)}"${spec.placeholder ? ` placeholder="${esc(spec.placeholder)}"` : ''}${aria}>`;
  }
  const { prefix, suffix } = affix(spec);
  const input = `<input id="${id}" name="${esc(spec.name)}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${esc(formatValue(spec, value))}"${aria}>`;
  return `<div class="input${prefix ? ' has-prefix' : ''}${suffix ? ' has-suffix' : ''}">${prefix ? `<span class="affix pre" aria-hidden="true">${esc(prefix)}</span>` : ''}${input}${suffix ? `<span class="affix suf" aria-hidden="true">${esc(suffix)}</span>` : ''}</div>`;
}

/** One labelled field. `id` defaults to f-<name>. */
export function renderField(spec, value, id = `f-${spec.name}`) {
  const helpId = spec.help ? `${id}-help` : '';
  if (spec.type === 'checkbox') {
    return `<div class="field check" data-field="${esc(spec.name)}"><input id="${id}" name="${esc(spec.name)}" type="checkbox"${value ? ' checked' : ''}${helpId ? ` aria-describedby="${helpId}"` : ''}><label for="${id}">${esc(spec.label)}</label>${spec.help ? `<p class="help" id="${helpId}">${spec.help}</p>` : ''}</div>`;
  }
  return `<div class="field" data-field="${esc(spec.name)}"><label for="${id}">${esc(spec.label)}</label>${control(spec, value, id, helpId)}${spec.help ? `<p class="help" id="${helpId}">${spec.help}</p>` : ''}<p class="err" id="${id}-err" hidden></p></div>`;
}

/** One repeating row (e.g. an ingredient). `key` keeps ids unique as rows come and go. */
export function renderRow(spec, row, key, position) {
  const label = `${spec.rowLabel ?? 'Row'} ${position}`;
  const cells = spec.columns
    .map((col) => {
      const v = row?.[col.name] ?? col.default;
      return `<div class="cell c-${esc(col.name)}">${renderField(col, v, `f-${spec.name}-${key}-${col.name}`)}</div>`;
    })
    .join('');
  return `<fieldset class="row" data-row="${key}"><legend>${esc(label)}</legend>${cells}<button type="button" class="row-del" data-del aria-label="Remove ${esc(label.toLowerCase())}">Remove</button></fieldset>`;
}

function renderRows(spec, rows) {
  const body = (rows ?? []).map((r, i) => renderRow(spec, r, i, i + 1)).join('');
  return `<div class="field rows rows-${esc(spec.name)}" data-field="${esc(spec.name)}" data-rows="${esc(spec.name)}"><p class="rows-title">${esc(spec.label)}</p>${spec.help ? `<p class="help">${spec.help}</p>` : ''}<div class="rows-list" id="f-${esc(spec.name)}">${body}</div><p class="err" id="f-${esc(spec.name)}-err" hidden></p><button type="button" class="add-row" data-add="${esc(spec.name)}">Add ${esc((spec.rowLabel ?? 'row').toLowerCase())}</button></div>`;
}

/** The whole form body: fields grouped into fieldsets, advanced ones tucked away. */
export function renderFields(fields, values) {
  const one = (f) => (f.type === 'rows' ? renderRows(f, values[f.name]) : renderField(f, values[f.name]));
  const groups = [];
  for (const f of fields.filter((x) => !x.advanced)) {
    let g = groups.find((x) => x.name === (f.group ?? ''));
    if (!g) groups.push((g = { name: f.group ?? '', items: [] }));
    g.items.push(f);
  }
  const main = groups
    .map((g) => (g.name ? `<fieldset class="group"><legend>${esc(g.name)}</legend>${g.items.map(one).join('')}</fieldset>` : g.items.map(one).join('')))
    .join('');
  const adv = fields.filter((f) => f.advanced);
  const more = adv.length
    ? `<details class="more"><summary>More assumptions</summary><div class="more-body">${adv.map(one).join('')}</div></details>`
    : '';
  return main + more;
}
