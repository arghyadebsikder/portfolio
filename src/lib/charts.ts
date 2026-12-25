// The two charts, as HTML strings, so the build and the daily browser refresh draw them the same way.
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

const table = (head: [string, string], rows: [string, number][]) =>
  `<details><summary>See the numbers</summary><table><thead><tr><th scope="col">${head[0]}</th><th scope="col">${head[1]}</th></tr></thead><tbody>${rows
    .map(([a, b]) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`)
    .join('')}</tbody></table></details>`;

export function monthlyBars(monthly: [string, number][]): string {
  const months = fillMonths(monthly);
  if (!months.length) return '<p class="muted">No solved problems recorded yet.</p>';
  const max = Math.max(...months.map((m) => m[1]), 1);
  const peak = months.findIndex((m) => m[1] === max);
  const bars = months
    .map(([month, n], i) => {
      const tip = `${formatDate(month)}: ${n} solved`;
      const label = i === peak || i === months.length - 1 ? `<b>${n}</b>` : '';
      return `<div class="bar" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}" style="--v:${(n / max).toFixed(3)}">${label}<i></i></div>`;
    })
    .join('');
  return `<div class="bars">${bars}</div><div class="axis"><span>${short(months[0][0])}</span><span>${short(months[months.length - 1][0])}</span></div>${table(['Month', 'Solved'], months.map(([m, n]) => [formatDate(m), n]))}`;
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
      return `<span class="point" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}" style="left:${x(i).toFixed(2)}%;top:${y(v).toFixed(2)}%">${label}</span>`;
    })
    .join('');
  return `<div class="plot">${grid.join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke"/></svg>${points}</div><div class="axis"><span>${short(contests[0][0].slice(0, 7))}</span><span>${short(contests[contests.length - 1][0].slice(0, 7))}</span></div>${table(['Contest date', 'Rating'], contests.map(([date, v]) => [formatDate(date), v]))}`;
}
