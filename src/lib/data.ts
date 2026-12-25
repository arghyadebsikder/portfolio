// Reads content/portfolio.json, checks it, and hands typed data to the pages.
import fs from 'node:fs';
import path from 'node:path';
import { validate, imagesUsed, LISTS } from '../schema/rules.mjs';
import type { Portfolio } from './types';

export const CONTENT_DIR = path.resolve(process.env.PORTFOLIO_CONTENT_DIR || 'content');

let cache: Portfolio | null = null;

function fail(lines: string[]): never {
  throw new Error(`\ncontent/portfolio.json has ${lines.length === 1 ? 'a problem' : 'problems'}:\n  - ${lines.join('\n  - ')}\n`);
}

/** Keeps "5.0 / 5.0", "C / C++" and "GPA 5.0" on one line, wherever they are written. */
const knit = (value: any): any =>
  typeof value === 'string' ? value.replace(/ \/ /g, '\u00a0/\u00a0').replace(/\b(C?GPA) (?=\d)/g, '$1\u00a0')
  : Array.isArray(value) ? value.map(knit)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, knit(v)]))
  : value;

export function loadData(): Portfolio {
  if (cache && !import.meta.env.DEV) return cache; // in dev, re-read so edits show on refresh

  const file = path.join(CONTENT_DIR, 'portfolio.json');
  let raw: any;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    fail([`The file could not be read: ${(e as Error).message}`]);
  }

  const errors = validate(raw);
  if (errors.length) fail(errors.map((e: { message: string }) => e.message));

  const missing = imagesUsed(raw)
    .filter((i: { name: string }) => !fs.existsSync(path.join(CONTENT_DIR, 'images', i.name)))
    .map((i: { name: string; where: string }) => `${i.where} uses the picture "${i.name}", but it is not in content/images.`);
  if (missing.length) fail(missing);

  for (const section of LISTS) raw[section.key] = (raw[section.key] || []).filter((x: { hidden?: boolean }) => !x.hidden);

  // A year written with a semester name ("Fall 2025") sorts by that semester. The file itself is not changed.
  const sortKey = ({ date = '', dateLabel = '' }: { date?: string; dateLabel?: string }) => {
    const month = /fall|autumn/i.test(dateLabel) ? '10' : /summer/i.test(dateLabel) ? '07' : /spring/i.test(dateLabel) ? '02' : '';
    return date.length === 4 && month ? `${date}-${month}` : date;
  };
  const newestFirst = (a: { date?: string }, b: { date?: string }) => sortKey(b).localeCompare(sortKey(a));
  for (const key of ['achievements', 'talks', 'videos', 'participation']) raw[key].sort(newestFirst);

  cache = knit(raw) as Portfolio;
  return cache;
}
