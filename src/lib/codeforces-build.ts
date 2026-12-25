import snapshot from './codeforces-snapshot.json';
import { fetchCodeforces, type Codeforces } from './codeforces';

const done = new Map<string, Promise<Codeforces | null>>();

export function codeforcesFor(handle: string): Promise<Codeforces | null> {
  let result = done.get(handle);
  if (!result) {
    const saved = snapshot.handle === handle ? (snapshot as unknown as Codeforces) : null;
    result = process.env.PORTFOLIO_OFFLINE
      ? Promise.resolve(saved)
      : fetchCodeforces(handle).catch((e: Error) => {
          console.warn(`Codeforces could not be reached (${e.message}). Using ${saved ? 'the saved numbers' : 'the numbers in portfolio.json'}.`);
          return saved;
        });
    done.set(handle, result);
  }
  return result;
}
