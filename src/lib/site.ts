import { loadData } from './data';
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
    { label: 'Résumé', href: data.site.cvUrl || '/resume/', show: true },
  ].filter((x) => x.show);
}

export const absolute = (path: string, data: Portfolio) => new URL(path, data.site.url).href;

/** Address and attributes of a link. Everything outside this site opens in a tab of its own: <a {...link(url)}>. */
export function link(url: string, rel = '') {
  const own = new URL(loadData().site.url);
  const to = new URL(url, own);
  if (!/^https?:$/.test(to.protocol) || to.host === own.host) return { href: url };
  return { href: url, target: '_blank', rel: `${rel} noopener`.trim() };
}

/**
 * Attributes of a button that shows the résumé: <a {...resumeLink()}>. With a CV website set in the site settings it
 * opens there, in a new tab; without one it opens as a pop-up on this page. `part` is the part to scroll to.
 */
export function resumeLink(part?: 'written') {
  const { cvUrl } = loadData().site;
  if (cvUrl) return link(part ? new URL(`#${part}`, cvUrl).href : cvUrl);
  return { href: '/resume/', 'data-open': 'resume', 'data-at': part };
}
