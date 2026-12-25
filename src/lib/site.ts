import type { Portfolio } from './types';

/** Menu entries. A section with no content has no page and no link. */
export function navItems(data: Portfolio) {
  return [
    { label: 'Work', href: '/work/', show: data.projects.length > 0 },
    { label: 'Achievements', href: '/achievements/', show: data.achievements.length > 0 },
    { label: 'Talks', href: '/talks/', show: data.talks.length > 0 },
    { label: 'Research', href: '/research/', show: data.research.length > 0 },
    { label: 'Videos', href: '/videos/', show: data.videos.length > 0 },
    { label: 'About', href: '/about/', show: true },
    { label: 'Résumé', href: '/resume/', show: true },
  ].filter((x) => x.show);
}

export const absolute = (path: string, data: Portfolio) => new URL(path, data.site.url).href;
