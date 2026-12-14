// Tiny dependency-free SVG line chart that renders to a string, so the same
// code draws the chart at build time and in the browser.

import { esc, moneyShort } from './format.js';

function niceStep(range, target) {
  const raw = range / Math.max(1, target);
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

/**
 * @param {object} o
 * @param {{name:string, values:number[], cls:string}[]} o.series  one value per x label
 * @param {(string|number)[]} o.labels  x-axis labels
 * @param {number} [o.width]
 * @param {number} [o.height]
 * @param {(n:number)=>string} [o.format]  y-axis formatter
 * @param {{index:number, label:string}} [o.marker]  dashed vertical line
 * @param {string} o.title  accessible description
 */
export function lineChart({ series, labels, width = 640, height = 260, format = moneyShort, marker, title }) {
  const w = Math.max(280, Math.round(width));
  const pad = { l: 58, r: 14, t: 14, b: 30 };
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const all = series.flatMap((s) => s.values).filter(Number.isFinite);
  let lo = Math.min(0, ...all);
  let hi = Math.max(0, ...all);
  if (hi === lo) hi = lo + 1;
  const step = niceStep(hi - lo, 4);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const n = labels.length;
  const x = (i) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih;

  const grid = [];
  for (let v = lo; v <= hi + step / 2; v += step) {
    grid.push(`<line class="grid${Math.abs(v) < step / 2 ? ' zero' : ''}" x1="${pad.l}" x2="${w - pad.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tick" x="${pad.l - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(format(v))}</text>`);
  }

  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 44))));
  const xt = labels
    .map((l, i) => ((i % every === 0 && n - 1 - i >= every * 0.6) || i === n - 1 ? `<text class="tick" x="${x(i).toFixed(1)}" y="${height - 8}" text-anchor="middle">${esc(l)}</text>` : ''))
    .join('');

  const lines = series
    .map((s) => {
      const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
      const last = s.values.length - 1;
      return `<path class="line ${esc(s.cls)}" d="${d}"/><circle class="dot ${esc(s.cls)}" cx="${x(last).toFixed(1)}" cy="${y(s.values[last]).toFixed(1)}" r="4"/>`;
    })
    .join('');

  let mark = '';
  if (marker && marker.index >= 0 && marker.index < n) {
    const mx = x(marker.index);
    const anchor = mx > w - 120 ? 'end' : 'start';
    mark = `<line class="marker" x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${pad.t}" y2="${pad.t + ih}"/><text class="marker-label" x="${(mx + (anchor === 'end' ? -6 : 6)).toFixed(1)}" y="${pad.t + 12}" text-anchor="${anchor}">${esc(marker.label)}</text>`;
  }

  return `<svg class="chart" viewBox="0 0 ${w} ${height}" width="${w}" height="${height}" role="img" aria-label="${esc(title)}">${grid.join('')}${xt}${mark}${lines}</svg>`;
}
