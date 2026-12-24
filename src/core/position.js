// Reading position: the section each chapter was left at. It belongs to this device, so it has its
// own key and stays out of progress.js, the sync and the backup. Without storage there is no
// position, and every chapter opens at the top.
import { storage } from './storage.js';

const KEY = 'dsa.position.v1';

/** @typedef {{ section: string, title: string }} Position   title: plain text, for pages that don't load the chapter */

const all = () => { const x = storage.get(KEY); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };

/** @returns {Position|null} */
export function getPosition(chapterId) {
  const p = all()[chapterId];
  return typeof p?.section === 'string' && typeof p.title === 'string' ? { section: p.section, title: p.title } : null;
}

/** @param {Position|null} position  null forgets it */
export function setPosition(chapterId, position) {
  const map = all();
  if (position) map[chapterId] = position; else delete map[chapterId];
  storage.set(KEY, map);
}

export const clearPositions = () => storage.remove(KEY);

// A route is only "#<chapter-id>", so a Continue link leaves a note for the page it opens.
let wanted = null;

/** Click handler for a Continue link. A click that opens a new tab leaves this page alone. */
export const continueOnClick = (chapterId) => (e) => {
  wanted = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ? null : chapterId;
};

/** True once, if this chapter was opened by a Continue link. Any navigation uses up the note. */
export function takeContinue(chapterId) {
  const yes = wanted === chapterId;
  wanted = null;
  return yes;
}
