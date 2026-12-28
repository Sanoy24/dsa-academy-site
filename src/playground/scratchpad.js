// Scratchpad: an empty Python editor on any page, for trying a small idea without leaving the lesson.
// On wide screens it sits beside the page, which stays usable; below that it opens over it. One pad,
// kept in this browser and in the backup like any other exercise code.
import { el, icon } from '../core/dom.js';
import { createDrawer } from '../layout/drawer.js';
import { storage } from '../core/storage.js';
import { codeStore } from '../core/code-store.js';
import { buildPlayground } from './playground.js';

const KEY = 'scratchpad';
const root = document.documentElement;
const wide = matchMedia('(min-width: 1180px)');
const roomy = matchMedia('(min-width: 1920px)');   // the whole page grid still fits beside the pad

/** The home page and the roadmap are full-width scenes: the pad opens over them. */
const docks = () => wide.matches && !root.hasAttribute('data-scene');

/** Run a change that re-wraps the page, and keep what the reader was looking at where it was. */
function keepPlace(change) {
  const at = [...document.querySelectorAll('main :is(h1, h2, h3, p, li, pre, figure, summary)')].find((x) => {
    const box = x.getBoundingClientRect();
    return box.height && box.top >= 60 && !x.closest('.toc-rail, .toc-inline, .filters');   // these move with the layout
  });
  const top = at?.getBoundingClientRect().top;
  change();
  if (at && scrollY > 0) scrollBy({ top: at.getBoundingClientRect().top - top, behavior: 'instant' });
  dispatchEvent(new Event('scroll'));   // the top bar decides what to show from the new layout
}

/** @returns {{ button: HTMLElement, node: HTMLElement, pageChanged: () => void }} */
export function createScratchpad() {
  const button = el('button', { class: 'btn btn-quiet bar-link bar-scratch', type: 'button', 'aria-label': 'Scratchpad', 'aria-keyshortcuts': 'Control+`', title: 'Scratchpad (Ctrl+`)' }, icon('code'), el('span', {}, 'Scratchpad'));
  const closeBtn = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Close scratchpad' }, icon('close'));
  const host = el('div', { class: 'scratch-host' });
  const panel = el('div', { class: 'drawer-panel scratch-panel', role: 'dialog', 'aria-label': 'Scratchpad' },
    el('div', { class: 'drawer-head' }, el('span', { class: 'drawer-title' }, 'Scratchpad'), el('span', { class: 'drawer-sub' }, 'The result of the last line is shown, even without print. Your code is kept.'), closeBtn),
    host);
  const drawer = createDrawer({ id: 'scratchpad', panel, trigger: button, side: 'right', docks });
  const isOpen = () => drawer.node.classList.contains('open');
  const isDocked = () => drawer.node.classList.contains('is-docked');

  let pad = null;
  function open() {
    // Built on first use, and again if the saved code changed elsewhere (another tab, a restored backup).
    const saved = storage.get(codeStore(KEY));
    if (!pad || (typeof saved === 'string' && saved !== pad.value)) {
      pad = buildPlayground({ key: KEY, starter: '', resetLabel: 'Clear', echo: true, hint: 'Ctrl+Enter runs. Tab indents. Esc twice closes the pad; Esc, then Tab, moves out of the editor.' });
      host.replaceChildren(pad.node);
    }
    drawer.open();
    pad.focus();
    if (isDocked()) keepPlace(() => { drawer.node.classList.add('open'); root.toggleAttribute('data-tight', !roomy.matches); });
  }
  function close(opts) {
    if (!isOpen()) return;
    if (!isDocked()) { drawer.close(opts); return; }
    keepPlace(() => { drawer.close(opts); root.removeAttribute('data-tight'); });
  }
  /** Beside the page or over it: follow the window's size. */
  function refit() {
    if (!isOpen()) return;
    if (docks() && isDocked()) { keepPlace(() => root.toggleAttribute('data-tight', !roomy.matches)); return; }
    close({ restore: false });
    open();
  }
  wide.addEventListener('change', refit);
  roomy.addEventListener('change', refit);

  button.addEventListener('click', () => { if (isOpen()) close(); else open(); });
  closeBtn.addEventListener('click', () => close());
  drawer.node.querySelector('.drawer-scrim').addEventListener('click', () => close());

  // In the editor, the first Esc frees the Tab key (as everywhere in the course); the second closes.
  let first = false;
  panel.addEventListener('keydown', (e) => { first = e.key === 'Escape' && e.target.matches('.ed-input') && !e.target.dataset.release; }, true);
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (!first) close();
  });

  // Beside the page nothing may be focused (after a click on the text): the keys still mean the pad.
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !isOpen() || document.activeElement !== document.body) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pad.runHere(); }
  });
  addEventListener('keydown', (e) => {
    if ((e.code !== 'Backquote' && e.key !== '`') || !e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat) return;
    if ([...document.querySelectorAll('.drawer.open')].some((d) => d !== drawer.node)) return;   // another panel is open
    e.preventDefault();
    if (!isOpen()) open();
    else if (panel.contains(document.activeElement)) close();
    else pad.focus();   // reading beside it: the shortcut goes to the editor first
  });

  return {
    button, node: drawer.node,
    /** A pad beside the page stays open from page to page; one over it closes. */
    pageChanged() { if (isOpen() && !(isDocked() && docks())) close({ restore: false }); },
  };
}
