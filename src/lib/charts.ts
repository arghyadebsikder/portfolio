// The two charts and their numbers, as HTML strings, so the build and the daily browser refresh draw them the same way.
import { formatDate } from './format';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const short = (month: string) => `${formatDate(month).slice(0, 3)} ${month.slice(2, 4)}`;

/** Months with no solved problem still get their place on the axis. */
export function fillMonths(monthly: [string, number][]): [string, number][] {
  if (!monthly.length) return [];
  const counts = new Map(monthly);
  const out: [string, number][] = [];
  let [y, m] = monthly[0][0].split('-').map(Number);
  const last = monthly[monthly.length - 1][0];
  for (;;) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    out.push([key, counts.get(key) ?? 0]);
    if (key >= last) return out.slice(-18);
    if (++m > 12) { m = 1; y++; }
  }
}

const views = (chart: string, numbers: string) => `<div class="view view-chart">${chart}</div><div class="view view-numbers">${numbers}</div>`;

/** A small calendar: one row of twelve months for every year. */
function calendar(months: [string, number][], max: number): string {
  const counts = new Map(months);
  const years = [...new Set(months.map(([m]) => m.slice(0, 4)))].reverse();
  const cell = (key: string) => {
    const n = counts.get(key);
    const name = formatDate(key);
    return n === undefined
      ? `<li class="off" aria-hidden="true"><span>${name.slice(0, 3)}</span></li>`
      : `<li style="--v:${(n / max).toFixed(3)}"><span>${name.slice(0, 3)}</span><b>${n}</b></li>`;
  };
  return years
    .map((y) => {
      const sum = months.filter(([m]) => m.startsWith(y)).reduce((s, [, n]) => s + n, 0);
      return `<section><h4>${y}<span>${sum} solved</span></h4><ol class="months">${Array.from({ length: 12 }, (_, i) => cell(`${y}-${String(i + 1).padStart(2, '0')}`)).join('')}</ol></section>`;
    })
    .join('');
}

/** Every contest with its rating and how much it changed. Newest first. */
function results(contests: [string, number][]): string {
  return `<ol class="results">${contests
    .map(([date, v], i) => {
      const by = i ? v - contests[i - 1][1] : 0;
      const change = i ? `<em class="${by < 0 ? 'down' : 'up'}">${by < 0 ? '−' : '+'}${Math.abs(by)}</em>` : '<em>first</em>';
      return `<li><span>${esc(formatDate(date).replace(/([a-z]{3})[a-z]+ /i, '$1 '))}</span><b>${v}</b>${change}</li>`;
    })
    .reverse()
    .join('')}</ol>`;
}

export function monthlyBars(monthly: [string, number][]): string {
  const months = fillMonths(monthly);
  if (!months.length) return '<p class="muted">No solved problems recorded yet.</p>';
  const max = Math.max(...months.map((m) => m[1]), 1);
  const peak = months.findIndex((m) => m[1] === max);
  const bars = months
    .map(([month, n], i) => {
      const tip = `${formatDate(month)}: ${n} solved`;
      const label = i === peak || i === months.length - 1 ? `<b>${n}</b>` : '';
      return `<div class="bar" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}" style="--v:${(n / max).toFixed(3)};--i:${i}">${label}<i></i></div>`;
    })
    .join('');
  return views(
    `<div class="bars">${bars}</div><div class="axis"><span>${short(months[0][0])}</span><span>${short(months[months.length - 1][0])}</span></div>`,
    calendar(months, max),
  );
}

export function ratingLine(contests: [string, number][]): string {
  if (contests.length < 2) return '<p class="muted">The rating line appears after two rated contests.</p>';
  const values = contests.map((c) => c[1]);
  const lo = Math.floor((Math.min(...values) - 60) / 200) * 200;
  const hi = Math.ceil((Math.max(...values) + 60) / 200) * 200;
  const x = (i: number) => (i / (contests.length - 1)) * 100;
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  let d = `M0 ${y(values[0]).toFixed(2)}`;
  for (let i = 1; i < values.length; i++) d += `H${x(i).toFixed(2)}V${y(values[i]).toFixed(2)}`;
  const grid: string[] = [];
  for (let v = lo; v <= hi; v += 200) grid.push(`<span class="gridline" style="top:${y(v).toFixed(2)}%"><em>${v}</em></span>`);
  const best = values.indexOf(Math.max(...values));
  const points = contests
    .map(([date, v], i) => {
      const tip = `${formatDate(date)}: ${v}`;
      const label = i === best || i === contests.length - 1 ? `<b>${v}</b>` : '';
      return `<span class="point" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}" style="left:${x(i).toFixed(2)}%;top:${y(v).toFixed(2)}%;--at:${(x(i) / 100).toFixed(3)}">${label}</span>`;
    })
    .join('');
  return views(
    `<div class="plot">${grid.join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke"/></svg>${points}</div><div class="axis"><span>${short(contests[0][0].slice(0, 7))}</span><span>${short(contests[contests.length - 1][0].slice(0, 7))}</span></div>`,
    results(contests),
  );
}

const FIVE = '<svg viewBox="0 0 30 22" aria-hidden="true"><path d="M5 2v18M11 2v18M17 2v18M23 2v18M1 17 28 5"/></svg>';
const LINES = ['', 'M5 2v18', 'M5 2v18M11 2v18', 'M5 2v18M11 2v18M17 2v18', 'M5 2v18M11 2v18M17 2v18M23 2v18'];

/** A count the way you would keep it on paper: four strokes and one across. */
export function tally(n: number): string {
  const rest = n % 5;
  return FIVE.repeat(Math.floor(n / 5)) + (rest ? `<svg viewBox="0 0 30 22" aria-hidden="true"><path d="${LINES[rest]}"/></svg>` : '');
}
