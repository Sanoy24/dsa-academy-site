// Inline markup → DOM nodes. Never produces HTML strings, so content can't inject markup.
// Supported: `code`  **bold**  *em*  [text](#chapter-id | https://…)  $math$
// Inside $math$: x_i, x_(i−1), x_{i−1} → subscript; 2^k, n^(log_b a), 2^|m| → superscript.
import { el } from '../core/dom.js';

// Code and math stay on one line, except long ones inside tables (components.css) and ones that may
// not fit the reading column at all ("line", reader.css).
const long = (s) => (s.length > 44 ? 'line' : s.length > 12 ? '' : null);

export const TOKEN = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)|\$([^$]+)\$/g;

/** @param {string} text @returns {(Node|string)[]} */
export function inline(text) {
  const out = [];
  let last = 0;
  for (const m of String(text).matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const [, code, bold, em, linkText, href, math] = m;
    if (code != null) out.push(el('code', { 'data-long': long(code) }, code));
    else if (bold != null) out.push(el('strong', {}, ...inline(bold)));
    else if (em != null) out.push(el('em', {}, ...inline(em)));
    else if (linkText != null) out.push(link(linkText, href));
    else if (math != null) out.push(el('span', { class: 'math', 'data-long': long(math) }, ...scripts(math)));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// A subscript needs a one-letter base or a known word, so names like arr_len stay as written.
// A superscript needs its exponent right after ^, so the XOR in "a ^ b" stays as written.
const SCRIPT = /(?<=(?<![\p{L}_])(?:\p{L}\p{M}?|log|min|free|hold))_|\^(?=\S)/gu;
const PAIRS = { '(': ')', '{': '}', '|': '|', '⌊': '⌋', '⌈': '⌉' };

/** The script's text starting at s[i]: [shown text, index after it], or null. */
function scriptText(s, i, sup) {
  const close = PAIRS[s[i]];
  if (close) {
    let depth = 1, j = i + 1;
    for (; j < s.length; j++) {
      if (s[j] === close) { if (--depth === 0) break; } else if (s[j] === s[i]) depth++;
    }
    if (depth) return null;
    const bare = s[i] === '(' || s[i] === '{'; // these only group; bars and floors are part of the value
    return [bare ? s.slice(i + 1, j) : s.slice(i, j + 1), j + 1];
  }
  const m = /^[−-]?(?:\d+\.\d+|[\p{L}\p{N}]+)/u.exec(s.slice(i));
  if (!m) return null;
  let end = i + m[0].length;
  // 2^bh(x) and a^φ(m): a function call is one exponent.
  if (sup && s[end] === '(' && /^(?:\p{L}{2,}|φ)$/u.test(m[0])) end = s.indexOf(')', end) + 1 || end;
  return [s.slice(i, end), end];
}

function scripts(s) {
  const out = [];
  let last = 0;
  for (const m of s.matchAll(SCRIPT)) {
    if (m.index < last) continue;
    const sup = m[0] === '^';
    const got = scriptText(s, m.index + 1, sup);
    if (!got) continue;
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(el(sup ? 'sup' : 'sub', {}, ...scripts(got[0])));
    last = got[1];
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

function link(text, href) {
  if (href.startsWith('#')) return el('a', { href, class: 'xref' }, ...inline(text));
  if (href.startsWith('https://')) return el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, ...inline(text));
  return el('span', {}, ...inline(text)); // unknown scheme: render as text
}
