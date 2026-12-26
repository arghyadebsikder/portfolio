// VJudge numbers: fetched when the site is built, with a saved copy (vjudge-snapshot.json) for when VJudge
// cannot be reached. VJudge does not let a browser page read them, so there is no refresh in the browser.
import snapshot from './vjudge-snapshot.json';

export interface VJudge { handle: string; checked: string; solved: number; judges: [string, number][]; codeforces: string[] }

const NAMES: Record<string, string> = { CodeForces: 'Codeforces', Gym: 'Codeforces Gym', EOlymp: 'E-Olymp', UVA: 'UVa', Yosupo: 'Library Checker' };
const done = new Map<string, Promise<VJudge | null>>();

async function fetchVJudge(handle: string): Promise<VJudge> {
  const res = await fetch(`https://vjudge.net/user/solveDetail/${encodeURIComponent(handle)}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`it answered ${res.status}`);
  const body = (await res.json()) as { acRecords?: Record<string, unknown[]> };
  const judges = Object.entries(body.acRecords ?? {})
    .map(([name, list]): [string, number] => [NAMES[name] ?? name, list.length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  if (!judges.length) throw new Error('it sent no solved problems');
  return { handle, checked: new Date().toISOString().slice(0, 10), solved: judges.reduce((s, [, n]) => s + n, 0), judges,
    codeforces: ['CodeForces', 'Gym'].flatMap((name) => body.acRecords?.[name] ?? []).map(String) };
}

export function vjudgeFor(handle: string): Promise<VJudge | null> {
  let result = done.get(handle);
  if (!result) {
    const saved = snapshot.handle === handle ? (snapshot as unknown as VJudge) : null;
    result = process.env.PORTFOLIO_OFFLINE
      ? Promise.resolve(saved)
      : fetchVJudge(handle).catch((e: Error) => {
          console.warn(`VJudge could not be read (${e.message}). Using ${saved ? 'the saved numbers' : 'the numbers in portfolio.json'}.`);
          return saved;
        });
    done.set(handle, result);
  }
  return result;
}
