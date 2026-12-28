// A slide-in dialog with a scrim: focus trap, Escape, focus return and page scroll lock.
// Used by the course menu, a chapter's contents panel and the scratchpad, which on wide screens is
// docked: the page beside it stays usable, so there is no scrim, trap or lock.
import { el } from '../core/dom.js';

/**
 * @param {{ id: string, panel: HTMLElement, trigger: HTMLElement, side?: 'left'|'right', docks?: () => boolean }} opts
 *   `panel` needs class `drawer-panel`; `trigger` gets aria-controls and aria-expanded.
 */
export function createDrawer({ id, panel, trigger, side = 'left', docks = () => false }) {
  const scrim = el('div', { class: 'drawer-scrim' });
  const node = el('div', { class: `drawer is-${side}`, id, hidden: true }, scrim, panel);
  trigger.setAttribute('aria-controls', id);
  trigger.setAttribute('aria-expanded', 'false');

  let lastFocus = null, docked = false;
  let hiding = 0;
  const open = () => {
    lastFocus = document.activeElement;
    docked = docks();
    node.classList.toggle('is-docked', docked);
    if (docked) panel.removeAttribute('aria-modal'); else panel.setAttribute('aria-modal', 'true');
    clearTimeout(hiding);
    node.hidden = false;
    requestAnimationFrame(() => node.classList.add('open'));
    trigger.setAttribute('aria-expanded', 'true');
    if (!docked) document.body.style.overflow = 'hidden';
  };
  /** @param {{ restore?: boolean }} [opts]  restore: put focus back where it was before opening */
  const close = ({ restore = true } = {}) => {
    if (node.hidden) return;
    // Beside the page, the reader may be working outside the panel: then focus stays there.
    const mine = !docked || panel.contains(document.activeElement);
    node.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    hiding = setTimeout(() => { node.hidden = true; }, 220);
    if (restore && mine) (lastFocus?.isConnected && lastFocus !== document.body ? lastFocus : trigger).focus({ preventScroll: true });
  };

  scrim.addEventListener('click', () => close());
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab' && !e.defaultPrevented) {   // keep focus inside; an editor uses Tab to indent
      const f = [...panel.querySelectorAll('a[href], button, input, textarea, summary')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && !docked && document.activeElement === f[0]) {   // docked: Shift+Tab leads back to the page
         e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  return { node, open, close };
}
