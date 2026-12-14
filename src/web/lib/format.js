// Formatting helpers shared by the build (Node) and the browser.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for safe use inside HTML text or attributes. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** $1,234 (or $1,234.56 with cents). Negative zero prints as $0. */
export function money(n, { cents = false } = {}) {
  const v = Object.is(n, -0) || Math.abs(n) < (cents ? 0.005 : 0.5) ? 0 : n;
  return (cents ? usd2 : usd0).format(v);
}

/** Compact money for chart axes: $950, $12k, $1.2M. */
export function moneyShort(n) {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (a >= 1e6) return `${sign}$${trim(a / 1e6, a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `${sign}$${trim(a / 1e3, a >= 1e4 ? 0 : 1)}k`;
  return `${sign}$${Math.round(a)}`;
}

/** 0.234 -> "23.4%". */
export function pct(fraction, digits = 1) {
  if (!Number.isFinite(fraction)) return '–';
  return `${trim(fraction * 100, digits)}%`;
}

/** Plain number with thousands separators. */
export function num(n, digits = 0) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(n);
}

function trim(n, digits) {
  return Number(n.toFixed(digits)).toString();
}
