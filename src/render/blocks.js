// Block renderer: schema Block[] → DOM. Interactive blocks ('viz') come from the visualizer registry.
import { el } from '../core/dom.js';
import { inline } from './inline.js';
import { renderDiagram } from './diagrams.js';
import { mountViz } from '../visualizers/registry.js';
import { codePanel, labelBadge } from '../ui/kit.js';
import { playground } from '../playground/playground.js';

const CALLOUT_LABEL = { note: 'Note', tip: 'Tip', warning: 'Careful', proof: 'Why it works', interview: 'In interviews', counterexample: 'Counterexample' };

/**
 * @param {import('../content/schema.js').Block[]} blocks
 * @param {number} [h] heading level for 'h' blocks: 2 on a standalone page, 3 inside a chapter section
 */
export function renderBlocks(blocks, h = 2) {
  return (blocks ?? []).map((b) => renderBlock(b, h));
}

function renderBlock(b, h) {
  switch (b.t) {
    case 'p': return el('p', {}, ...inline(b.text));
    case 'h': return el(`h${Math.min(h, 4)}`, { id: b.id ?? null, class: 'block-h' }, ...inline(b.text), b.label ? labelBadge(b.label) : null);
    case 'list': return el(b.ordered ? 'ol' : 'ul', {}, b.items.map((i) => el('li', {}, ...inline(i))));
    case 'code': return snippet(b);
    case 'figure': return el('figure', { class: 'block-figure' }, el('div', { class: 'figure-surface' }, renderDiagram(b.diagram)), b.caption ? el('figcaption', {}, ...inline(b.caption)) : null);
    case 'formula': return el('div', { class: 'formula', role: 'math' }, b.text);
    case 'table': return el('div', { class: `table-wrap${isRoomy(b) ? ' roomy' : ''}` }, el('table', { class: stacks(b) ? 'stack' : null },
      b.caption ? el('caption', {}, ...inline(b.caption)) : null,
      el('thead', {}, el('tr', {}, b.head.map((h) => el('th', { scope: 'col' }, ...inline(h))))),
      el('tbody', {}, b.rows.map((r) => el('tr', {}, r.map((c, i) => el('td', { class: isLong(c) ? 'is-long' : isMid(c) ? 'is-mid' : null, 'data-label': plain(b.head[i]) }, ...inline(c))))))));
    case 'callout': return el('aside', { class: `callout tone-${b.tone}` },
      el('span', { class: 'callout-label' }, b.title ? inline(b.title) : CALLOUT_LABEL[b.tone] ?? 'Note'),
      ...renderBlocks(b.blocks, Math.max(h + 1, 4)));
    case 'note': return el('aside', { class: 'sidenote' }, ...inline(b.text));
    case 'predict': return predict(b);
    case 'viz': return el('figure', { class: `block-viz${b.wide ? ' wide' : ''}` }, mountViz(b.id, b.state ?? {}), b.caption ? el('figcaption', {}, ...inline(b.caption)) : null);
    default: return el('p', { class: 'block-error' }, `Unknown block type "${b.t}"`);
  }
}

function snippet(b) {
  const lang = b.lang ?? 'python';
  return el('figure', { class: 'block-code' },
    codePanel(b.code, { lang, highlight: b.highlight }),
    b.caption ? el('figcaption', {}, ...inline(b.caption)) : null,
    lang === 'python' && b.run !== false
      ? playground({ key: `snippet/${hash(b.code)}`, summary: 'Run or change this code', starter: b.code, call: b.call })
      : null);
}

/** A short, stable name for a snippet's saved edits (FNV-1a); changing the snippet starts afresh. */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

const isLong = (c) => String(c).length > 60;
const isMid = (c) => plain(c).length > 24;
/** Four or more columns with phrases in them need more than the reading column (components.css, .roomy). */
const isRoomy = (b) => b.head.length > 3 && b.rows.some((r) => r.some(isMid));
/** Tables that cannot fit a phone turn into labelled rows there (components.css, .stack). */
const stacks = (b) => b.head.length > 3 || b.rows.some((r) => r.some(b.head.length === 3 ? isMid : isLong));
const plain = (s) => String(s ?? '').replace(/[`$*]/g, '');

/** Predict-then-check: the reader commits to an answer before seeing it. */
function predict(b) {
  const id = `p-${Math.random().toString(36).slice(2, 8)}`;
  const input = el('input', { id, class: 'predict-input mono', inputmode: b.numeric ? 'numeric' : 'text', autocomplete: 'off', placeholder: b.placeholder ?? 'Your answer' });
  const feedback = el('div', { class: 'predict-feedback', 'aria-live': 'polite' });
  const norm = (s) => s.trim().toLowerCase().replace(/[,\s]/g, '');
  const check = (e) => {
    e.preventDefault();
    if (!input.value.trim()) { input.focus(); return; }
    const ok = b.accept.map(norm).includes(norm(input.value));
    wrap.classList.toggle('is-right', ok);
    wrap.classList.toggle('is-wrong', !ok);
    feedback.replaceChildren(el('strong', {}, ok ? 'Yes. ' : `Not quite: the answer is ${b.accept[0]}. `), ...inline(b.explain));
  };
  const wrap = el('form', { class: 'predict', onsubmit: check },
    el('label', { for: id, class: 'predict-prompt' }, el('span', { class: 'label' }, 'Predict'), el('span', {}, ...inline(b.prompt))),
    el('div', { class: 'predict-row' }, input, el('button', { class: 'btn btn-primary', type: 'submit' }, 'Check')),
    feedback);
  return wrap;
}

/** Margin notes go beside a paragraph: attach each to the previous paragraph, or else the next one. */
export function placeNotes(nodes) {
  const out = [];
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!n.classList?.contains('sidenote')) { out.push(n); continue; }
    const prev = out[out.length - 1];
    if (prev?.tagName === 'P') { prev.prepend(n); continue; }
    const next = nodes.slice(i + 1).find((x) => x.tagName === 'P');
    if (next) next.prepend(n); else out.push(n);
  }
  return out;
}
