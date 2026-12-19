// Binary search, stepped by the reader (no autoplay): array with on-diagram pointers,
// the matching code line, and a plain-English caption per step.
import { el, icon } from '../core/dom.js';
import { codeBlock } from '../render/code.js';
import { CODE, steps, createArrayView } from './binary-search.js';

const DEFAULT = [3, 8, 12, 17, 21, 26, 30, 34, 37, 41, 46, 52, 58, 63, 71];

export function mount({ values = DEFAULT, targets = [41, 40] } = {}) {
  const code = codeBlock(CODE, { label: 'Binary search in Python' });
  const caption = el('p', { class: 'st-caption', 'aria-live': 'polite' });
  const counter = el('span', { class: 'st-count mono' });
  const prev = el('button', { class: 'btn btn-icon', type: 'button', 'aria-label': 'Previous step' }, icon('prev'));
  const next = el('button', { class: 'btn btn-primary st-next', type: 'button' }, 'Next step', icon('arrow'));
  const view = createArrayView(values);
  let list = [], i = 0;

  const tabs = targets.map((t, k) => el('button', {
    class: 'seg', type: 'button', 'aria-pressed': String(k === 0),
    onclick: () => { tabs.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); load(t); },
  }, `Search for ${t}`, values.includes(t) ? null : el('span', { class: 'seg-note' }, ' (missing)')));

  function load(target) { list = [...steps(values, target)]; i = 0; show(); }
  function show() {
    const s = list[i];
    view.render(s);
    code.setLine(s.line);
    caption.textContent = s.msg;
    counter.textContent = `Step ${i + 1} of ${list.length}`;
    prev.disabled = i === 0;
    next.disabled = i === list.length - 1;
  }
  const go = (d) => { const j = i + d; if (j >= 0 && j < list.length) { i = j; show(); } };
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));

  const node = el('div', { class: 'st', tabindex: 0, 'aria-label': 'Binary search stepper. Use the left and right arrow keys to step.' },
    el('div', { class: 'seg-group', role: 'group', 'aria-label': 'Choose a target' }, tabs),
    view.node,
    caption,
    el('div', { class: 'st-controls' }, prev, next, counter, el('span', { class: 'st-keys' }, el('kbd', {}, '←'), ' ', el('kbd', {}, '→'))),
    code.node);
  node.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  load(targets[0]);
  return node;
}
