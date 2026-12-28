// Scratchpad: an empty Python editor in a panel over any page, for trying a small idea without
// leaving the lesson. One pad, kept in this browser and in the backup like any other exercise code.
import { el, icon } from '../core/dom.js';
import { createDrawer } from '../layout/drawer.js';
import { storage } from '../core/storage.js';
import { codeStore } from '../core/code-store.js';
import { buildPlayground } from './playground.js';

const KEY = 'scratchpad';

/** @returns {{ button: HTMLElement, node: HTMLElement, close: (opts?: { restore?: boolean }) => void }} */
export function createScratchpad() {
  const button = el('button', { class: 'btn btn-quiet bar-link bar-scratch', type: 'button', 'aria-label': 'Scratchpad', 'aria-keyshortcuts': 'Control+`', title: 'Scratchpad (Ctrl+`)' }, icon('code'), el('span', {}, 'Scratchpad'));
  const closeBtn = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Close scratchpad' }, icon('close'));
  const host = el('div', { class: 'scratch-host' });
  const panel = el('div', { class: 'drawer-panel scratch-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Scratchpad' },
    el('div', { class: 'drawer-head' }, el('span', { class: 'drawer-title' }, 'Scratchpad'), el('span', { class: 'drawer-sub' }, 'Try any Python here. It is kept for next time.'), closeBtn),
    host);
  const drawer = createDrawer({ id: 'scratchpad', panel, trigger: button, side: 'right' });

  let pad = null;
  const open = () => {
    // Built on first use, and again if the saved code changed elsewhere (another tab, a restored backup).
    const saved = storage.get(codeStore(KEY));
    if (!pad || (typeof saved === 'string' && saved !== pad.value)) {
      pad = buildPlayground({ key: KEY, starter: '', resetLabel: 'Clear' });
      host.replaceChildren(pad.node);
    }
    drawer.open();
    pad.focus();
  };
  button.addEventListener('click', open);
  closeBtn.addEventListener('click', () => drawer.close());

  // In the editor, the first Esc frees the Tab key (as everywhere in the course); the second closes.
  let first = false;
  panel.addEventListener('keydown', (e) => { first = e.key === 'Escape' && e.target.matches('.ed-input') && !e.target.dataset.release; }, true);
  panel.addEventListener('keydown', (e) => { if (first) e.stopPropagation(); });

  addEventListener('keydown', (e) => {
    if (e.code !== 'Backquote' || !e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat) return;
    if (drawer.node.classList.contains('open')) { e.preventDefault(); drawer.close(); return; }
    if (document.querySelector('.drawer.open')) return;   // another panel is open
    e.preventDefault();
    open();
  });

  return { button, node: drawer.node, close: drawer.close };
}
