// Theme: system → light → dark. Sets data-theme on <html>; "system" removes it.
import { el, icon } from '../core/dom.js';
import { storage } from '../core/storage.js';

const ORDER = ['system', 'light', 'dark'];
const LABEL = { system: 'Theme: match system', light: 'Theme: light', dark: 'Theme: dark' };
const ICON = { system: 'system', light: 'sun', dark: 'moon' };

function apply(mode) {
  if (mode === 'system') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', mode);
}

export function initTheme() {
  let mode = storage.get('dsa.theme', 'system');
  if (!ORDER.includes(mode)) mode = 'system';
  apply(mode);
  const btn = el('button', { class: 'btn btn-quiet btn-icon btn-theme', type: 'button' });
  const sync = () => { btn.replaceChildren(icon(ICON[mode])); btn.setAttribute('aria-label', LABEL[mode]); btn.title = LABEL[mode]; };
  btn.addEventListener('click', () => { mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length]; apply(mode); storage.set('dsa.theme', mode); sync(); });
  sync();
  return btn;
}
