// Hash router. Only a plain "#name" survives the artifact URL, so every route is one word:
// "#dashboard", "#prologue" or "#<chapter-id>". Positions inside a page are page state.
import { chapterById } from '../data/curriculum.js';

/** App pages with their own view, besides the prologue and chapters. */
export const PAGES = ['dashboard', 'practice', 'revision', 'interview'];

/** @typedef {{ view: 'prologue'|'chapter'|'dashboard'|'practice'|'revision'|'interview', id: string }} Route */

/** @returns {Route} */
export function currentRoute() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed hash */ }
  if (PAGES.includes(id)) return { view: id, id };
  if (chapterById.has(id)) return { view: 'chapter', id };
  return { view: 'prologue', id: 'prologue' };
}

export function onRoute(fn) {
  addEventListener('hashchange', () => fn(currentRoute()));
  fn(currentRoute());
}
