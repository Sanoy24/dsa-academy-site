// Theme: light or dark, set as data-theme on <html>. Until the reader chooses there is no attribute:
// the home page is dark (tokens.css) and every other page follows the system. A choice holds everywhere.
import { el, icon } from '../core/dom.js';
import { storage } from '../core/storage.js';

const KEY = 'dsa.theme', system = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
const unchosen = () => (system.matches || root.hasAttribute('data-home') ? 'dark' : 'light');

export function initTheme() {
  let chosen = storage.get(KEY, null);
  if (!['light', 'dark'].includes(chosen)) chosen = null;
  const shown = () => chosen ?? unchosen();
  const btn = el('button', { class: 'btn btn-quiet btn-icon btn-theme', type: 'button' });
  const apply = () => {
    if (chosen) root.setAttribute('data-theme', chosen);
    else root.removeAttribute('data-theme');
    const next = shown() === 'dark' ? 'light' : 'dark';   // the button shows what a click gives
    btn.replaceChildren(icon(next === 'dark' ? 'moon' : 'sun'));
    btn.title = `Switch to ${next} theme`;
    btn.setAttribute('aria-label', btn.title);
  };
  btn.addEventListener('click', () => {
    chosen = shown() === 'dark' ? 'light' : 'dark';
    storage.set(KEY, chosen);
    apply();
  });
  system.addEventListener('change', apply);
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-home'] });   // entering or leaving home
  apply();
  return btn;
}
