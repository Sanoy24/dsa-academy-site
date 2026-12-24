// Code block with line numbers, light syntax coloring and movable highlighted lines.
// Python is the primary language; TypeScript and Go get their own keywords and comment syntax.
import { el } from '../core/dom.js';

const KW = {
  python: 'def return while if elif else for in not and or is None True False import from class with as pass break continue lambda yield try except finally raise global nonlocal',
  typescript: 'function return while if else for of in const let var new class extends interface type import from export true false null undefined break continue this',
  go: 'func return for if else range var const type struct package import true false nil break continue map make len append',
};
const KEYWORDS = Object.fromEntries(Object.entries(KW).map(([k, v]) => [k, new Set(v.split(' '))]));
const TOKEN = {
  python: /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g,
  slash: /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g,
};
export const LANG_NAME = { python: 'Python', typescript: 'TypeScript', go: 'Go', text: 'Text' };

function highlightLine(line, lang) {
  if (lang === 'text') return [line];
  const kw = KEYWORDS[lang] ?? KEYWORDS.python;
  const out = [];
  for (const m of line.matchAll(lang === 'python' ? TOKEN.python : TOKEN.slash)) {
    const [t, comment, str, num, word] = m;
    if (comment) out.push(el('span', { class: 'c' }, t));
    else if (str) out.push(el('span', { class: 's' }, t));
    else if (num) out.push(el('span', { class: 'n' }, t));
    else if (word && kw.has(word)) out.push(el('span', { class: 'k' }, t));
    else out.push(t);
  }
  return out;
}

/**
 * @param {string} code
 * @param {{ label?: string, lang?: string, highlight?: number[] }} [opts]  highlight: 1-based lines marked permanently
 * @returns {{ node: HTMLElement, setLine: (n: number|null) => void, setRange: (a: number|null, b?: number) => void, follow: () => void }}
 */
export function codeBlock(code, { label, lang = 'python', highlight = [] } = {}) {
  const marked = new Set(highlight);
  const rows = code.replace(/\n$/, '').split('\n').map((line, i) =>
    el('div', { class: `ln${marked.has(i + 1) ? ' mark' : ''}` }, el('span', {}, String(i + 1)), el('span', { style: `--indent:${line.search(/\S|$/)}ch` }, ...highlightLine(line, lang))));
  const node = el('pre', { class: 'code', tabindex: 0, 'aria-label': label ?? `${LANG_NAME[lang] ?? 'Python'} code` }, el('code', {}, ...rows));
  let on = [];
  const setRange = (a, b = a) => {
    on.forEach((r) => r.classList.remove('on'));
    on = a ? rows.slice(a - 1, b) : [];
    on.forEach((r) => r.classList.add('on'));
  };
  /** In a block with its own scrollbar, bring the highlighted lines into view. Never scrolls the page. */
  const follow = () => {
    if (!on.length || node.scrollHeight <= node.clientHeight) return;
    const box = node.getBoundingClientRect(), room = 24;
    const top = on[0].getBoundingClientRect().top - box.top - room;
    const bottom = on.at(-1).getBoundingClientRect().bottom - box.bottom + room;
    if (top < 0) node.scrollTop += top;
    else if (bottom > 0) node.scrollTop += Math.min(bottom, top);
  };
  return { node, setRange, setLine: (n) => setRange(n), follow };
}
