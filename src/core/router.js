// Router. A route is one word: "home" (also the default), "dashboard" or a chapter id. It lives in the
// hash, the only thing that survives the artifact URL, or on the public site in the path (links.js).
// Old hash links to the public site still work: they move to the page's own address.
import { chapterById } from '../data/curriculum.js';
import { pageHref, site } from './links.js';

/** App pages with their own view, besides the chapters. */
export const PAGES = ['home', 'roadmap', 'dashboard', 'practice', 'revision', 'interview', 'both-correct'];

/** @typedef {{ view: 'home'|'roadmap'|'chapter'|'dashboard'|'practice'|'revision'|'interview'|'both-correct', id: string }} Route */

/** @returns {Route|null} */
const routeOf = (id) => PAGES.includes(id) ? { view: id, id } : chapterById.has(id) ? { view: 'chapter', id } : null;

function hashId() {
  try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; /* malformed hash */ }
}

/** The route an address on the public site names, or null if it is not one of the app's pages. */
function pathRoute(url) {
  const { base } = site();
  if (url.origin !== location.origin || !url.pathname.startsWith(base)) return null;
  return routeOf(url.pathname.slice(base.length).replace(/(^|\/)index\.html$/, '').replace(/\/$/, '') || 'home');
}

/** @returns {Route} */
export function currentRoute() {
  return routeOf(hashId()) ?? (site() ? pathRoute(location) : null) ?? { view: 'home', id: 'home' };
}

let show = () => {};

/** Go to a page from code. */
export function navigate(id) {
  if (!site()) { location.hash = id; return; }
  if (pageHref(id) !== location.pathname) history.pushState(null, '', pageHref(id));
  show(routeOf(id));
}

export function onRoute(fn) {
  if (!site()) {
    addEventListener('hashchange', () => fn(currentRoute()));
    fn(currentRoute());
    return;
  }
  let at = null;
  show = (route) => { at = route.id; fn(route); };
  const arrive = () => {
    const route = currentRoute();
    if (routeOf(hashId())) history.replaceState(null, '', pageHref(route.id));   // an old "#two-pointers" link
    if (route.id !== at) show(route);   // a hash change inside a page is not a new page
  };
  addEventListener('popstate', arrive);
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href), route = pathRoute(url);
    if (!route || url.hash) return;   // other pages, and places inside a page, load normally
    e.preventDefault();
    navigate(route.id);
  });
  arrive();
}
