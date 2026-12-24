// A slide-in dialog with a scrim: focus trap, Escape, focus return and page scroll lock.
// Used by the course menu and by a chapter's contents panel.
import { el } from '../core/dom.js';

/**
 * @param {{ id: string, panel: HTMLElement, trigger: HTMLElement, side?: 'left'|'right' }} opts
 *   `panel` needs class `drawer-panel`; `trigger` gets aria-controls and aria-expanded.
 */
export function createDrawer({ id, panel, trigger, side = 'left' }) {
  const scrim = el('div', { class: 'drawer-scrim' });
  const node = el('div', { class: `drawer is-${side}`, id, hidden: true }, scrim, panel);
  trigger.setAttribute('aria-controls', id);
  trigger.setAttribute('aria-expanded', 'false');

  let lastFocus = null;
  let hiding = 0;
  const open = () => {
    lastFocus = document.activeElement;
    clearTimeout(hiding);
    node.hidden = false;
    requestAnimationFrame(() => node.classList.add('open'));
    trigger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };
  /** @param {{ restore?: boolean }} [opts]  restore: put focus back where it was before opening */
  const close = ({ restore = true } = {}) => {
    if (node.hidden) return;
    node.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    hiding = setTimeout(() => { node.hidden = true; }, 220);
    if (restore) lastFocus?.focus?.({ preventScroll: true });
  };

  scrim.addEventListener('click', () => close());
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {   // keep focus inside the open dialog
      const f = [...panel.querySelectorAll('a[href], button, input, summary')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  return { node, open, close };
}
