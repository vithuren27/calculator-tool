// Browser controller shared by every calculator page.
// A calculator module exports: fields, compute(values), render(result, values, ctx), summary(result).

import { checkValue, defaultsOf, formatValue, isNumeric, renderFields, renderRow } from './fields.js';

const debounce = (fn, ms) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
};

export function boot(calc) {
  const form = document.getElementById('calc-form');
  const body = form.querySelector('.fields');
  const out = document.getElementById('calc-results');
  const live = document.getElementById('calc-live');
  const defaults = defaultsOf(calc.fields);
  let nextKey = 1000;
  let last = null;
  let lastWidth = 0;

  const fieldEl = (id) => document.getElementById(id);

  function setError(id, message) {
    const input = fieldEl(id);
    const err = fieldEl(`${id}-err`);
    if (!input) return;
    input.closest('.field')?.classList.toggle('invalid', Boolean(message));
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    if (err) {
      err.textContent = message || '';
      err.hidden = !message;
      const ids = new Set((input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
      if (message) ids.add(err.id);
      else ids.delete(err.id);
      if (ids.size) input.setAttribute('aria-describedby', [...ids].join(' '));
      else input.removeAttribute('aria-describedby');
    }
  }

  function readOne(spec, id) {
    const el = fieldEl(id);
    const raw = spec.type === 'checkbox' ? el.checked : el.value;
    const { value, error } = checkValue(spec, raw);
    setError(id, error);
    return { value, error, raw };
  }

  function read() {
    const values = {};
    let ok = true;
    for (const f of calc.fields) {
      if (f.type !== 'rows') {
        const r = readOne(f, `f-${f.name}`);
        values[f.name] = r.value;
        if (r.error) ok = false;
        continue;
      }
      values[f.name] = [];
      for (const rowEl of fieldEl(`f-${f.name}`).querySelectorAll('[data-row]')) {
        const key = rowEl.dataset.row;
        const blank = f.columns.every((c) => c.type === 'select' || c.type === 'checkbox' || fieldEl(`f-${f.name}-${key}-${c.name}`).value.trim() === '');
        const row = {};
        for (const c of f.columns) {
          const id = `f-${f.name}-${key}-${c.name}`;
          if (blank) {
            setError(id, '');
            continue;
          }
          const r = readOne(c, id);
          row[c.name] = r.value;
          if (r.error) ok = false;
        }
        if (!blank) values[f.name].push(row);
      }
    }
    return { values, ok };
  }

  function draw() {
    if (!last) return;
    lastWidth = out.clientWidth;
    out.innerHTML = calc.render(last.result, last.values, { width: chartWidth() });
  }

  function chartWidth() {
    const style = getComputedStyle(out);
    return out.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  }

  const announce = debounce((text) => {
    if (live) live.textContent = text;
  }, 700);

  function run({ sync = true } = {}) {
    const { values, ok } = read();
    if (!ok) {
      out.querySelector('.stale-note')?.remove();
      out.insertAdjacentHTML('afterbegin', '<p class="stale-note" role="status">Fix the highlighted fields to update these results.</p>');
      out.classList.add('stale');
      return;
    }
    out.classList.remove('stale');
    const result = calc.compute(values);
    if (result.error) {
      last = null;
      out.innerHTML = '<p class="calc-error" role="alert"></p>';
      out.firstChild.textContent = result.error;
      return;
    }
    last = { result, values };
    draw();
    announce(calc.summary(result));
    if (sync) syncUrl(values);
  }

  // ---- shareable URLs: only values that differ from the defaults ----
  const rowsToArrays = (f, rows) => rows.map((r) => f.columns.map((c) => r[c.name] ?? c.default));

  function syncUrl(values) {
    const p = new URLSearchParams();
    for (const f of calc.fields) {
      const v = values[f.name];
      const d = defaults[f.name];
      if (f.type === 'rows') {
        const s = JSON.stringify(rowsToArrays(f, v));
        if (s !== JSON.stringify(rowsToArrays(f, d))) p.set(f.name, s);
      } else if (f.type === 'checkbox') {
        if (v !== d) p.set(f.name, v ? '1' : '0');
      } else if (String(v) !== String(d)) p.set(f.name, String(v));
    }
    const q = p.toString();
    history.replaceState(null, '', q ? `?${q}` : location.pathname);
  }

  function loadFromUrl() {
    const p = new URLSearchParams(location.search);
    for (const f of calc.fields) {
      if (!p.has(f.name)) continue;
      const raw = p.get(f.name);
      if (f.type === 'rows') {
        try {
          const arr = JSON.parse(raw);
          if (!Array.isArray(arr)) continue;
          const rows = arr.slice(0, 40).map((a) => Object.fromEntries(f.columns.map((c, i) => [c.name, Array.isArray(a) ? a[i] : undefined])));
          fieldEl(`f-${f.name}`).innerHTML = rows.map((r, i) => renderRow(f, r, nextKey++, i + 1)).join('');
        } catch {
          /* ignore a malformed link */
        }
      } else if (f.type === 'checkbox') fieldEl(`f-${f.name}`).checked = raw === '1';
      else {
        const el = fieldEl(`f-${f.name}`);
        el.value = isNumeric(f) && Number.isFinite(Number(raw)) ? formatValue(f, Number(raw)) : raw;
      }
    }
  }

  function renumber(list, spec) {
    list.querySelectorAll('[data-row]').forEach((row, i) => {
      const label = `${spec.rowLabel ?? 'Row'} ${i + 1}`;
      row.querySelector('legend').textContent = label;
      row.querySelector('[data-del]').setAttribute('aria-label', `Remove ${label.toLowerCase()}`);
    });
  }

  // ---- events ----
  const later = debounce(run, 120);
  form.addEventListener('input', later);
  form.addEventListener('change', later);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
    out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  form.addEventListener('focusout', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || el.inputMode !== 'decimal') return;
    const spec = specFor(el);
    if (!spec) return;
    const { value, error } = checkValue(spec, el.value);
    if (!error && value != null) el.value = formatValue(spec, value);
  });

  function specFor(el) {
    const row = el.closest('[data-row]');
    if (!row) return calc.fields.find((f) => `f-${f.name}` === el.id);
    const rowsSpec = calc.fields.find((f) => f.name === row.closest('[data-rows]').dataset.rows);
    return rowsSpec?.columns.find((c) => c.name === el.name);
  }

  form.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const spec = calc.fields.find((f) => f.name === add.dataset.add);
      const list = fieldEl(`f-${spec.name}`);
      const count = list.querySelectorAll('[data-row]').length;
      if (count >= 40) return;
      const key = nextKey++;
      const blank = Object.fromEntries(spec.columns.map((c) => [c.name, isNumeric(c) ? '' : c.default]));
      list.insertAdjacentHTML('beforeend', renderRow(spec, blank, key, count + 1));
      fieldEl(`f-${spec.name}-${key}-${spec.columns[0].name}`)?.focus();
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      const row = del.closest('[data-row]');
      const list = row.parentElement;
      const spec = calc.fields.find((f) => f.name === row.closest('[data-rows]').dataset.rows);
      const next = row.nextElementSibling ?? row.previousElementSibling;
      row.remove();
      renumber(list, spec);
      (next?.querySelector('input') ?? form.querySelector(`[data-add="${spec.name}"]`)).focus();
      run();
    }
  });

  document.addEventListener('click', async (e) => {
    if (e.target.closest('[data-reset]')) {
      body.innerHTML = renderFields(calc.fields, defaults);
      run({ sync: false });
      history.replaceState(null, '', location.pathname);
    }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      try {
        await navigator.clipboard.writeText(location.href);
        copy.textContent = 'Link copied';
      } catch {
        copy.textContent = 'Copy the address bar';
      }
      setTimeout(() => (copy.textContent = 'Copy link to these results'), 2500);
    }
  });

  const resized = new ResizeObserver(() => {
    if (Math.abs(out.clientWidth - lastWidth) > 4) draw();
  });
  resized.observe(out);

  loadFromUrl();
  run({ sync: false });
}
