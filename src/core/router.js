// Hash router. Only a plain "#name" survives the artifact URL, so every route is one word:
// "#home" (also the default), "#dashboard", "#prologue" or "#<chapter-id>". Positions inside a page are page state.
import { chapterById } from '../data/curriculum.js';

/** App pages with their own view, besides the prologue and chapters. */
export const PAGES = ['home', 'dashboard', 'practice', 'revision', 'interview'];

/** @typedef {{ view: 'home'|'prologue'|'chapter'|'dashboard'|'practice'|'revision'|'interview', id: string }} Route */

/** @returns {Route} */
export function currentRoute() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed hash */ }
  if (PAGES.includes(id)) return { view: id, id };
  if (chapterById.has(id)) return { view: 'chapter', id };
  if (id === 'prologue') return { view: 'prologue', id };
  return { view: 'home', id: 'home' };
}

export function onRoute(fn) {
  addEventListener('hashchange', () => fn(currentRoute()));
  fn(currentRoute());
}
