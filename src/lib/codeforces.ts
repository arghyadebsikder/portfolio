// Codeforces numbers: fetched when the site is built, refreshed in the browser once a day,
// with a saved copy (codeforces-snapshot.json) for when the Codeforces API cannot be reached.
export interface Codeforces {
  handle: string;
  checked: string;
  rating: number | null;
  maxRating: number | null;
  rank: string;
  solved: number;
  ids: string[]; // every solved problem, such as 1476A
  monthly: [string, number][];
  contests: [string, number][];
}

const API = 'https://codeforces.com/api/';
const day = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0, 10);

async function call(path: string, signal: AbortSignal) {
  const res = await fetch(API + path, { signal });
  const body = await res.json();
  if (body.status !== 'OK') throw new Error(body.comment || `Codeforces answered ${res.status}`);
  return body.result;
}

export async function fetchCodeforces(handle: string, timeout = 8000): Promise<Codeforces> {
  const signal = AbortSignal.timeout(timeout);
  const id = encodeURIComponent(handle);
  // One request at a time: the public API limits how fast it may be called.
  const [user] = await call(`user.info?handles=${id}`, signal);
  const submissions: any[] = await call(`user.status?handle=${id}`, signal);
  const ratings: any[] = await call(`user.rating?handle=${id}`, signal);

  const first = new Map<string, number>();
  for (const s of submissions) {
    if (s.verdict !== 'OK') continue;
    const key = `${s.problem.contestId ?? s.problem.problemsetName}-${s.problem.index}`;
    first.set(key, Math.min(first.get(key) ?? Infinity, s.creationTimeSeconds));
  }
  const months = new Map<string, number>();
  for (const t of first.values()) months.set(day(t).slice(0, 7), (months.get(day(t).slice(0, 7)) ?? 0) + 1);

  return {
    handle,
    checked: new Date().toISOString().slice(0, 10),
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rank: user.rank ?? '',
    solved: first.size,
    ids: [...first.keys()].map((k) => k.replace('-', '')),
    monthly: [...months].sort((a, b) => a[0].localeCompare(b[0])),
    contests: ratings.map((r) => [day(r.ratingUpdateTimeSeconds), r.newRating]),
  };
}
