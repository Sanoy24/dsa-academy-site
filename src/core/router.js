// Hash router. Only a plain "#name" survives the artifact URL, so every route is one word:
// "#home" (also the default), "#dashboard" or "#<chapter-id>". Positions inside a page are page state.
import { chapterById } from '../data/curriculum.js';

/** App pages with their own view, besides the chapters. */
export const PAGES = ['home', 'dashboard', 'practice', 'revision', 'interview'];

/** @typedef {{ view: 'home'|'chapter'|'dashboard'|'practice'|'revision'|'interview', id: string }} Route */

/** @returns {Route} */
export function currentRoute() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed hash */ }
  if (PAGES.includes(id)) return { view: id, id };
  if (chapterById.has(id)) return { view: 'chapter', id };
  return { view: 'home', id: 'home' };
}

export function onRoute(fn) {
  addEventListener('hashchange', () => fn(currentRoute()));
  fn(currentRoute());
}
