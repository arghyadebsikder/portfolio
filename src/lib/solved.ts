// The coding profiles with the freshest numbers we have. Every page takes its solved counts from here,
// so the table, the journey and the résumé can never disagree.
import { codeforcesFor } from './codeforces-build';
import { loadData } from './data';
import { vjudgeFor } from './vjudge';
import type { Profile } from './types';

export async function judges(): Promise<Profile[]> {
  const list = loadData().profiles.filter((p) => p.network !== 'github');
  return Promise.all(list.map(async (p) => {
    if (p.network === 'codeforces') {
      const live = await codeforcesFor(p.handle);
      return live ? { ...p, solved: live.solved, rating: live.rating ?? p.rating, checked: live.checked } : p;
    }
    if (p.network === 'vjudge') {
      const live = await vjudgeFor(p.handle);
      // A number typed into the form later than the saved copy wins.
      return live && live.checked >= (p.checked ?? '') ? { ...p, solved: live.solved, checked: live.checked } : p;
    }
    return p;
  }));
}

/** Everything solved, with a problem that is on both Codeforces and VJudge counted once. */
export async function together() {
  const list = (await judges()).filter((p) => p.solved);
  const handle = (network: string) => list.find((p) => p.network === network)?.handle;
  const cf = handle('codeforces') && (await codeforcesFor(handle('codeforces')!));
  const vj = handle('vjudge') && (await vjudgeFor(handle('vjudge')!));
  const also = (vj && vj.codeforces) || [];
  const twice = cf ? cf.ids.filter((id) => also.includes(id)).length : 0;
  return { sites: list.length, total: list.reduce((sum, p) => sum + p.solved!, 0) - twice, twice, also };
}
