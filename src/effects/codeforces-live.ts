// Once a day, bring the Codeforces numbers on the page up to date.
import { fetchCodeforces, type Codeforces } from '../lib/codeforces';
import { monthlyBars, ratingLine } from '../lib/charts';
import { formatDate } from '../lib/format';

const section = document.querySelector<HTMLElement>('[data-solving][data-handle]');
if (section) {
  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { io.disconnect(); refresh(section); }
  }, { rootMargin: '600px' });
  io.observe(section);
}

async function refresh(section: HTMLElement) {
  const handle = section.dataset.handle!;
  const key = `codeforces:${handle}`;
  const today = new Date().toISOString().slice(0, 10);
  const built = JSON.parse(section.querySelector('[data-cf-built]')?.textContent || '{}');
  if (built.checked === today) return;
  let data: Codeforces | null = null;
  try { data = JSON.parse(localStorage.getItem(key) || 'null'); } catch {}
  if (data?.checked !== today) {
    try {
      data = await fetchCodeforces(handle);
      try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
    } catch {
      // Keep what the page already shows, or yesterday's saved copy if it is newer.
      if (!data || (built.checked && data.checked <= built.checked)) return;
    }
  }
  show(section, data!);
}

function show(section: HTMLElement, data: Codeforces) {
  const set = (selector: string, value: unknown) => {
    const el = section.querySelector(selector);
    if (el && value !== null && value !== undefined) el.textContent = String(value);
  };
  const row = 'tr[data-network="codeforces"]';
  const sum = section.querySelector('[data-total]'), before = Number(section.querySelector<HTMLElement>(`${row} [data-cell="solved"]`)?.dataset.solved);
  if (sum && before) sum.textContent = String(Number(sum.textContent) - before + data.solved);
  set(`${row} [data-cell="solved"]`, data.solved);
  set(`${row} [data-cell="rating"]`, data.rating);
  set(`${row} [data-cell="checked"]`, formatDate(data.checked));
  set(`${row} .when`, `checked ${formatDate(data.checked)}`);
  set('[data-cf="rating"]', data.rating);
  set('[data-cf="maxRating"]', data.maxRating);
  set('[data-cf="contests"]', data.contests.length);
  const monthly = section.querySelector('[data-chart="monthly"]');
  const rating = section.querySelector('[data-chart="rating"]');
  if (monthly) monthly.innerHTML = monthlyBars(data.monthly);
  if (rating) rating.innerHTML = ratingLine(data.contests);
}
