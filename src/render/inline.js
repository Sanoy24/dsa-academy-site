// Inline markup → DOM nodes. Never produces HTML strings, so content can't inject markup.
// Supported: `code`  **bold**  *em*  [text](#chapter-id | https://…)  $math$
import { el } from '../core/dom.js';

// Code and math stay on one line, except long ones inside tables (see components.css).
const long = (s) => (s.length > 12 ? '' : null);

const TOKEN = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)|\$([^$]+)\$/g;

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
    else if (math != null) out.push(el('span', { class: 'math', 'data-long': long(math) }, math));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function link(text, href) {
  if (href.startsWith('#')) return el('a', { href, class: 'xref' }, ...inline(text));
  if (href.startsWith('https://')) return el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, ...inline(text));
  return el('span', {}, ...inline(text)); // unknown scheme: render as text
}
