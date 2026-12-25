const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2025" -> "2025", "2025-10" -> "October 2025", "2025-10-21" -> "21 October 2025" */
export function formatDate(date?: string, label?: string): string {
  if (label) return label;
  if (!date) return '';
  const [y, m, d] = date.split('-');
  if (!m) return y;
  return `${d ? `${+d}\u00a0` : ''}${MONTHS[+m - 1]} ${y}`; // the day stays with its month at the end of a line
}

export const year = (date?: string) => (date || '').slice(0, 4);

/** Blank lines separate paragraphs. */
export const paragraphs = (text?: string) => (text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const sentenceList = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

export const youtubeId = (url?: string) =>
  url?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/)?.[1] ?? '';
