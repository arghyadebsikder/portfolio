// One theme everywhere. A theme chosen on one page also reaches the pages behind the back button, the other open tabs and,
// although a browser keeps websites strictly apart, the sister website: links carry the theme along, and two tabs of which
// one opened the other tell each other about a change. The newest choice wins.
import { chosen, isDark, takeOver, type Theme } from './theme';

const sister = document.documentElement.dataset.sister;
const tabs = new Set<Window>();

// The script in the page's head notes that this tab was opened from the sister website.
let fromSister = false;
try { fromSister = sessionStorage.getItem('from-sister') === '1'; } catch {}
if (sister && fromSister && window.opener) tabs.add(window.opener as Window);

function tell(tab: Window) {
  const { theme, at } = chosen();
  if (theme && sister) try { tab.postMessage({ theme, at }, sister); } catch {}
}
/** Says which theme this page has. Also sent without a choice, so that the other tab answers with its own. */
function greet() {
  if (sister) tabs.forEach((tab) => {
    if (tab.closed) { tabs.delete(tab); return; }
    if (chosen().theme) tell(tab); else try { tab.postMessage({ at: 0 }, sister); } catch {}
  });
}

addEventListener('message', (e: MessageEvent<{ theme?: Theme; at?: number } | null>) => {
  if (!sister || e.origin !== sister || !e.source || typeof e.data?.at !== 'number') return;
  const tab = e.source as Window;
  tabs.add(tab);
  const { theme, at } = e.data;
  const mine = chosen();
  if ((theme === 'light' || theme === 'dark') && at > mine.at) { takeOver(theme, at); greet(); }
  else if (mine.at > at) tell(tab);
});
addEventListener('themechange', greet);

// Another tab of this website changed the theme.
addEventListener('storage', (e) => { if (e.key === 'theme') catchUp(true); });
// A page that comes back from the back button, or a tab that slept, may have missed a change.
function catchUp(softly: boolean) {
  const { theme, at } = chosen();
  if (theme && theme !== (isDark() ? 'dark' : 'light')) takeOver(theme, at, softly);
}
addEventListener('pageshow', (e) => { if (e.persisted) catchUp(false); greet(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { catchUp(false); greet(); } });

// A link to the sister website takes the theme along. The address goes back to normal at once, so a copied link stays clean.
function carry(e: MouseEvent) {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
  if (!a || !sister || a.origin !== sister) return;
  const before = { href: a.getAttribute('href')!, rel: a.getAttribute('rel') };
  const to = new URL(a.href);
  to.searchParams.set('theme', isDark() ? 'dark' : 'light');
  a.href = to.href;
  a.rel = 'opener'; // both websites are Arghya's: the two tabs may know each other
  setTimeout(() => {
    a.setAttribute('href', before.href);
    if (before.rel === null) a.removeAttribute('rel'); else a.setAttribute('rel', before.rel);
  });
}
addEventListener('click', carry, true);
addEventListener('auxclick', carry, true);
