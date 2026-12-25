// Code block with line numbers, light syntax coloring and movable highlighted lines.
// Python is the primary language; TypeScript and Go get their own keywords and comment syntax.
import { el } from '../core/dom.js';

const KW = {
  python: 'def return while if elif else for in not and or is None True False import from class with as pass break continue lambda yield try except finally raise global nonlocal',
  typescript: 'function return while if else for of in const let var new class extends interface type import from export true false null undefined break continue this',
  go: 'func return for if else range var const type struct package import true false nil break continue map make len append',
};
const KEYWORDS = Object.fromEntries(Object.entries(KW).map(([k, v]) => [k, new Set(v.split(' '))]));
// Names Python provides, and `self`: colored apart from the reader's own functions.
const BUILTINS = new Set('abs all any bin bool chr dict divmod enumerate filter float frozenset hash id input int isinstance iter len list map max min next object ord pow print range repr reversed round set sorted str sum super tuple type zip self cls Exception ValueError KeyError IndexError TypeError StopIteration AssertionError ZeroDivisionError RecursionError'.split(' '));
const TOKEN = {
  python: /(#.*$)|([rbfuRBFU]{0,2}(?:"""|''')|[rbfuRBFU]{0,2}"(?:[^"\\]|\\.)*"|[rbfuRBFU]{0,2}'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g,
  slash: /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g,
};
export const LANG_NAME = { python: 'Python', typescript: 'TypeScript', go: 'Go', text: 'Text' };

/** @param {{ quote: string|null }} state  the triple quote still open from an earlier line */
function highlightLine(line, lang, state) {
  if (lang === 'text') return [line];
  if (state.quote) {
    const end = line.indexOf(state.quote);
    if (end < 0) return [el('span', { class: 's' }, line)];
    const cut = end + 3;
    state.quote = null;
    return [el('span', { class: 's' }, line.slice(0, cut)), ...highlightLine(line.slice(cut), lang, state)];
  }
  const kw = KEYWORDS[lang] ?? KEYWORDS.python;
  const out = [];
  let defining = false;   // the word after def or class
  for (const m of line.matchAll(lang === 'python' ? TOKEN.python : TOKEN.slash)) {
    const [t, comment, str, num, word] = m;
    if (comment) out.push(el('span', { class: 'c' }, t));
    else if (str && /^\w*("""|''')$/.test(t)) {
      state.quote = t.slice(-3);
      const from = m.index + t.length;
      const close = line.indexOf(state.quote, from);
      const to = close < 0 ? line.length : close + 3;
      if (close >= 0) state.quote = null;
      out.push(el('span', { class: 's' }, line.slice(m.index, to)));
      return to < line.length ? [...out, ...highlightLine(line.slice(to), lang, state)] : out;
    } else if (str) out.push(el('span', { class: 's' }, t));
    else if (num) out.push(el('span', { class: 'n' }, t));
    else if (word && kw.has(word)) { out.push(el('span', { class: 'k' }, t)); defining = /^(def|class|function|func)$/.test(word); }
    else if (word && lang === 'python' && !defining && BUILTINS.has(word)) out.push(el('span', { class: 'b' }, t));
    else if (word && (defining || /^\s*\(/.test(line.slice(m.index + t.length)))) { out.push(el('span', { class: 'f' }, t)); defining = false; }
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
  const marked = new Set(highlight), state = { quote: null };
  const rows = code.replace(/\n$/, '').split('\n').map((line, i) =>
    el('div', { class: `ln${marked.has(i + 1) ? ' mark' : ''}` }, el('span', {}, String(i + 1)), el('span', { style: `--indent:${line.search(/\S|$/)}ch` }, ...highlightLine(line, lang, state))));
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
