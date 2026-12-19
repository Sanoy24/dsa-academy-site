// Hash router. Only a plain "#name" survives the artifact URL, so every route is one word:
// "#dashboard", "#prologue" or "#<chapter-id>". Positions inside a page are page state.
import { chapterById } from '../data/curriculum.js';

/** @typedef {{ view: 'prologue'|'dashboard'|'chapter', id: string }} Route */

/** @returns {Route} */
export function currentRoute() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed hash */ }
  if (id === 'dashboard') return { view: 'dashboard', id };
  if (chapterById.has(id)) return { view: 'chapter', id };
  return { view: 'prologue', id: 'prologue' };
}

export function onRoute(fn) {
  addEventListener('hashchange', () => fn(currentRoute()));
  fn(currentRoute());
}
