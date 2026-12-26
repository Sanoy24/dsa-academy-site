// Theme: light or dark, set as data-theme on <html>. Until the reader chooses, the page follows the
// system (no attribute); choosing what the system already shows goes back to following it.
import { el, icon } from '../core/dom.js';
import { storage } from '../core/storage.js';

const KEY = 'dsa.theme', system = matchMedia('(prefers-color-scheme: dark)');
const systemMode = () => (system.matches ? 'dark' : 'light');

export function initTheme() {
  let chosen = storage.get(KEY, 'system');
  if (!['light', 'dark'].includes(chosen)) chosen = 'system';
  const shown = () => (chosen === 'system' ? systemMode() : chosen);
  const btn = el('button', { class: 'btn btn-quiet btn-icon btn-theme', type: 'button' });
  const apply = () => {
    if (chosen === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', chosen);
    const next = shown() === 'dark' ? 'light' : 'dark';   // the button shows what a click gives
    btn.replaceChildren(icon(next === 'dark' ? 'moon' : 'sun'));
    btn.title = `Switch to ${next} theme`;
    btn.setAttribute('aria-label', btn.title);
  };
  btn.addEventListener('click', () => {
    const next = shown() === 'dark' ? 'light' : 'dark';
    chosen = next === systemMode() ? 'system' : next;
    storage.set(KEY, chosen);
    apply();
  });
  system.addEventListener('change', apply);
  apply();
  return btn;
}
