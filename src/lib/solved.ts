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
