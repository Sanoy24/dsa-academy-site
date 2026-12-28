// The public site's pages arrive with their text already in the HTML, so a reader can start before
// the app has loaded. This hands the page over: the app replaces that text with the live version and
// keeps the reader at the same place.
import { site } from './links.js';

const app = document.getElementById('app');
let waiting = site() ? app.querySelector('[data-static]')?.dataset.static ?? null : null;

/** Is this page's ready-made text on screen? Then there is no need for a loading state. */
export const hasStatic = (id) => waiting === id;

/**
 * Put the app on the page (once).
 * @param {HTMLElement} node
 * @returns {null | (() => void)}  after the view is drawn, returns the reader to the same place
 */
export function mount(node) {
  if (node.isConnected) return null;
  let place = null;
  if (waiting && scrollY > 0) {
    for (const s of app.querySelectorAll('[id^="s-"], [id^="pr-"]')) {
      const top = s.getBoundingClientRect().top;
      if (top > innerHeight * 0.3) break;
      place = { id: s.id, top };
    }
  }
  const hash = waiting && /^#(s|pr)-/.test(location.hash) ? decodeURIComponent(location.hash.slice(1)) : null;
  waiting = null;
  app.replaceChildren(node);
  return () => {
    const target = document.getElementById(place?.id ?? hash);
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    const align = () => {
      if (place) scrollBy({ top: target.getBoundingClientRect().top - place.top, behavior: 'instant' });
      else target.scrollIntoView({ behavior: 'instant' });
    };
    align();
    // A font that arrives later re-wraps the text above; line up again unless the reader has moved on.
    let moved = false;
    const stop = () => { moved = true; };
    const kinds = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    kinds.forEach((k) => addEventListener(k, stop, { once: true, passive: true }));
    document.fonts?.ready.then(() => requestAnimationFrame(() => {
      if (!moved && target.isConnected) align();
      kinds.forEach((k) => removeEventListener(k, stop));
    }));
  };
}
