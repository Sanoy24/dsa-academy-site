// A small code editor: a textarea with transparent text under the same colored, numbered lines the
// course uses for its listings. The browser keeps doing the typing, selection, undo and screen-reader
// work; the lines on top only draw. One box scrolls both, so they cannot drift apart.
import { el } from '../core/dom.js';
import { codeBlock } from '../render/code.js';

/**
 * @param {{ value: string, highlight?: number[], describedBy?: string, onInput?: (v: string) => void, onRun?: () => void }} opts
 *   highlight: lines marked while the code is still the original
 */
export function codeEditor({ value: original, highlight = [], describedBy, onInput, onRun }) {
  const input = el('textarea', { class: 'ed-input', 'aria-label': 'Python code', 'aria-describedby': describedBy, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', rows: 1 });
  const stack = el('div', { class: 'ed-stack' }, input);
  const node = el('div', { class: 'ed' }, stack);
  let block = null;

  function draw() {
    // codeBlock drops one final newline; add one so that every line typed here is drawn.
    const next = codeBlock(`${input.value}\n`, { highlight: input.value === original ? highlight : [] });
    next.node.removeAttribute('tabindex');
    next.node.removeAttribute('aria-label');
    next.node.setAttribute('aria-hidden', 'true');
    if (block) block.node.replaceWith(next.node); else stack.append(next.node);
    block = next;
  }
  input.addEventListener('input', () => { draw(); onInput?.(input.value); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); return; }
    editKeys(e, input);
  });
  input.value = original;
  draw();

  return {
    node,
    get value() { return input.value; },
    set value(v) { input.value = v; draw(); },
    focus: () => input.focus(),
    setRange: (a, b) => { if (input.value === original) block.setRange(a, b); },
    /** Mark the line an error came from; the next edit clears it. */
    setError: (line) => { stack.querySelectorAll('.ln')[line - 1]?.classList.add('err'); },
    clearError: () => stack.querySelectorAll('.ln.err').forEach((x) => x.classList.remove('err')),
  };
}

/** Tab / Shift+Tab indent by four spaces; Enter keeps the indent; Backspace removes one indent; Esc releases the Tab key. */
function editKeys(e, ta) {
  if (e.key === 'Escape') { ta.dataset.release = '1'; return; }
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const lineStart = value.lastIndexOf('\n', a - 1) + 1;
  if (e.key === 'Tab') {
    if (ta.dataset.release) { delete ta.dataset.release; return; }
    e.preventDefault();
    if (!e.shiftKey && a === b) return replace(ta, '    ', a, b);
    const old = value.slice(lineStart, b);
    const next = e.shiftKey ? old.replace(/^ {1,4}/gm, '') : old.replace(/^/gm, '    ');
    if (next === old) return;
    replace(ta, next, lineStart, b);
    if (a === b) { const at = Math.max(lineStart, a + next.length - old.length); ta.setSelectionRange(at, at); }
    else ta.setSelectionRange(lineStart, lineStart + next.length);
    return;
  }
  if (e.key !== 'Shift') delete ta.dataset.release;
  const before = value.slice(lineStart, a);
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    replace(ta, '\n' + before.match(/^ */)[0] + (before.trimEnd().endsWith(':') ? '    ' : ''), a, b);
  } else if (e.key === 'Backspace' && a === b && !e.ctrlKey && !e.altKey && !e.metaKey && /^( {4})+$/.test(before)) {
    e.preventDefault();
    replace(ta, '', a - 4, a);
  }
}

/** Replace text as if it were typed, so Ctrl+Z can undo it. */
function replace(ta, text, from, to) {
  ta.setSelectionRange(from, to);
  let done = false;
  try { done = text ? document.execCommand('insertText', false, text) : document.execCommand('delete'); } catch { /* fall through */ }
  if (done) return;
  ta.setRangeText(text, from, to, 'end');
  ta.dispatchEvent(new Event('input'));
}
