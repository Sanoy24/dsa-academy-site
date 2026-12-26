// UI kit: the small set of reusable pieces every view builds from. Styles live in
// src/styles/components.css. Add a pattern here once rather than styling it inside a view.
import { el, svg, icon } from '../core/dom.js';
import { codeBlock, LANG_NAME } from '../render/code.js';
import { inline } from '../render/inline.js';

/* ── Badges */
export const badge = (text, tone = 'neutral') => el('span', { class: `badge ${tone}` }, text);
export const labelBadge = (label) => label === 'advanced' ? badge('Advanced/Optional', 'advanced') : badge('Essential', 'essential');
const LEVEL = { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', interview: 'Interview' };
export const levelBadge = (level) => el('span', { class: `level level-${level}` }, el('span', { class: 'level-pips', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map(() => el('i'))), LEVEL[level] ?? level);
export const LEVELS = Object.keys(LEVEL);
export const levelName = (l) => LEVEL[l] ?? l;

/**
 * Chapter status mark: an empty ring, a ring filled to the reading fraction, or a check.
 * @param {'none'|'started'|'mastered'|'unwritten'} status
 */
export function statusIcon(status, fraction = 0, label) {
  const r = 6.5, c = 2 * Math.PI * r;
  const title = label ?? { none: 'Not started', started: 'In progress', mastered: 'Mastered', unwritten: 'Not written yet' }[status];
  if (status === 'unwritten') return el('span', { class: 'status-mark is-unwritten', title, 'aria-label': title, role: 'img' });
  const ring = svg('svg', { viewBox: '0 0 16 16', class: `status-mark is-${status}`, role: 'img', 'aria-label': title },
    svg('title', {}, title),
    svg('circle', { cx: 8, cy: 8, r, class: 'track' }));
  if (status === 'started') ring.append(svg('circle', { cx: 8, cy: 8, r, class: 'fill', 'stroke-dasharray': `${Math.max(0.12, fraction) * c} ${c}`, transform: 'rotate(-90 8 8)' }));
  if (status === 'mastered') ring.append(svg('circle', { cx: 8, cy: 8, r: 8, class: 'done' }), svg('path', { d: 'M4.8 8.3l2.2 2.2 4.3-4.6', class: 'tick' }));
  return ring;
}

/* ── Disclosure (native details/summary: keyboard and screen-reader support for free) */
export function disclosure({ summary, body, open = false, className = '' }) {
  const d = el('details', { class: `disclosure ${className}`.trim() },
    el('summary', {}, el('span', { class: 'disclosure-chev', 'aria-hidden': 'true' }, icon('chev')), el('span', { class: 'disclosure-summary' }, summary)),
    el('div', { class: 'disclosure-body' }, body));
  d.open = open;
  return d;
}

/* ── Segmented control (radio-like buttons) */
export function segmented({ options, value, onChange, label }) {
  const group = el('div', { class: 'seg-group', role: 'group', 'aria-label': label });
  const sync = (v) => group.querySelectorAll('.seg').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === String(v))));
  for (const o of options) {
    group.append(el('button', { class: 'seg', type: 'button', 'data-value': o.value, onclick: () => { sync(o.value); onChange(o.value); } }, o.label));
  }
  sync(value);
  return Object.assign(group, { setValue: sync });
}

/* ── Labelled native select. options: [{ value, label }] or [{ group, options }] */
export function selectField({ label, options, value = '', onChange }) {
  const opt = (o) => el('option', { value: o.value }, o.label);
  const select = el('select', { class: 'field-input' }, options.map((o) => o.group ? el('optgroup', { label: o.group }, o.options.map(opt)) : opt(o)));
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  return Object.assign(el('label', { class: 'field' }, el('span', { class: 'label' }, label), select), { select });
}

/* ── Copy to clipboard, with a selectable fallback when the clipboard is refused */
export function copyButton(getText, label = 'Copy') {
  const text = el('span', {}, label);
  const b = el('button', { class: 'btn btn-quiet btn-sm copy-btn', type: 'button' }, icon('copy'), text);
  b.addEventListener('click', () => {
    const value = getText();
    const done = (msg) => { text.textContent = msg; setTimeout(() => { text.textContent = label; }, 1600); };
    try {
      navigator.clipboard.writeText(value).then(() => done('Copied'), () => { selectFallback(b, value); done('Select and copy'); });
    } catch { selectFallback(b, value); done('Select and copy'); }
  });
  return b;
}
function selectFallback(anchor, value) {
  const area = el('textarea', { class: 'copy-fallback mono', readonly: true, rows: 6, 'aria-label': 'Text to copy' });
  area.value = value;
  anchor.closest('figure, .copy-host, section')?.append(area);
  area.select();
}

/* ── Thin progress meter */
export function meter(fraction, { label, tone = 'accent' } = {}) {
  const pct = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
  return el('div', { class: `meter tone-${tone}`, role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': label },
    el('span', { style: `width:${pct}%` }));
}

/* ── Two-step confirmation built into the page (the viewer refuses confirm()) */
export function confirmButton({ label, confirmLabel, message, onConfirm, tone = 'danger' }) {
  const host = el('div', { class: 'confirm' });
  const start = el('button', { class: 'btn', type: 'button' }, label);
  const ask = () => {
    const yes = el('button', { class: `btn btn-${tone}`, type: 'button' }, confirmLabel);
    const no = el('button', { class: 'btn btn-quiet', type: 'button' }, 'Cancel');
    yes.addEventListener('click', () => { onConfirm(); host.replaceChildren(start); });
    no.addEventListener('click', () => { host.replaceChildren(start); start.focus(); });
    host.replaceChildren(el('div', { class: 'confirm-row', role: 'alert' }, el('span', {}, message), yes, no));
    no.focus();
  };
  start.addEventListener('click', ask);
  host.append(start);
  return host;
}

/* ── Toast: one quiet message at a time, bottom of the screen */
let toastHost;
export function toast(message, { tone = 'neutral' } = {}) {
  toastHost ??= document.body.appendChild(el('div', { class: 'toast-host', 'aria-live': 'polite' }));
  const t = el('div', { class: `toast tone-${tone}` }, tone === 'good' ? icon('check') : null, el('span', {}, message));
  toastHost.replaceChildren(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3200);
}

/** Section heading used by views (dashboard, chapter parts): small label over a serif title. */
export const sectionHead = (labelText, title, extra) => el('div', { class: 'section-head' },
  labelText ? el('span', { class: 'label' }, labelText) : null,
  el('h2', {}, title), extra ?? null);

/**
 * The support button (GitHub Sponsors): at the end of a chapter with a line above it, and in the course menu.
 * @param {string} [line]
 */
export const supportNote = (line) => el('div', { class: 'support' }, line ? el('p', {}, line) : null,
  el('a', { class: 'btn btn-love', href: 'https://github.com/sponsors/Sanoy24', target: '_blank', rel: 'noopener noreferrer' }, icon('heart'), 'Support this course'));

/** The header of a code panel: title or language, then its buttons. */
export const codeHead = ({ lang = 'python', title, actions }) => el('div', { class: `code-head${title ? ' has-title' : ''}` },
  el('span', { class: 'code-title' }, title ? inline(title) : LANG_NAME[lang] ?? lang),
  title ? el('span', { class: 'code-lang' }, LANG_NAME[lang] ?? lang) : null,
  el('div', { class: 'code-actions' }, actions));

/**
 * Code panel: a header (title or language, copy button) over a code block.
 * @returns {HTMLElement & { code: ReturnType<typeof codeBlock> }}
 */
export function codePanel(code, { lang = 'python', title, highlight, actions = [] } = {}) {
  const block = codeBlock(code, { lang, highlight });
  const node = el('div', { class: 'code-panel copy-host' },
    codeHead({ lang, title, actions: [copyButton(() => code), ...actions] }),
    block.node);
  return Object.assign(node, { code: block });
}
