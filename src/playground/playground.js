// Code playground: an editor, the given tests, a free "try a call" line and the output.
// The reader's edits are kept in this browser, per exercise.
import { el, icon } from '../core/dom.js';
import { confirmButton, disclosure } from '../ui/kit.js';
import { storage } from '../core/storage.js';
import { codeStore } from '../core/code-store.js';
import { runPython, pythonLoaded } from './runner.js';

let uid = 0;

/**
 * A collapsed "write and run" block. The editor is built when first opened.
 * @param {{ key: string, summary: string, starter: string|(() => Promise<string>),
 *           tests?: {input: string, expected: string}[], call?: string,
 *           onRun?: (r: {passed: boolean, edited: boolean}) => void }} opts  `call` pre-fills "Try your own call"
 */
export function playground({ key, summary, starter, tests = [], call, onRun }) {
  const body = el('div', { class: 'pg' });
  const d = disclosure({ summary, body, className: 'solution pg-wrap' });
  let built = false;
  d.addEventListener('toggle', async () => {
    if (!d.open || built) return;
    built = true;
    try {
      const code = typeof starter === 'function' ? await starter() : starter;
      body.append(...build({ key, starter: code, tests, sample: call, onRun }));
    } catch (e) {
      console.error(e);
      built = false;
      body.textContent = 'The editor could not load. Close this and open it again.';
    }
  });
  return d;
}

function build({ key, starter, tests, sample = '', onRun }) {
  const n = ++uid;
  const store = codeStore(key);
  const saved = storage.get(store);
  const editor = el('textarea', { class: 'pg-editor', 'aria-label': 'Python code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off' });
  const fit = () => { editor.rows = Math.min(28, Math.max(6, editor.value.split('\n').length + 1)); };
  editor.value = typeof saved === 'string' ? saved : starter;
  fit();
  editor.addEventListener('input', () => {
    fit();
    if (editor.value === starter) storage.remove(store); else storage.set(store, editor.value);
  });
  editor.addEventListener('keydown', (e) => indentKeys(e, editor));

  const callId = `pg-call-${n}`;
  const call = el('input', { id: callId, class: 'pg-call', type: 'text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', placeholder: tests[0]?.input ?? 'for example: f([1, 2, 3])' });
  call.value = sample;
  const status = el('p', { class: 'pg-status', 'aria-live': 'polite' });
  const output = el('div', { class: 'pg-output' });
  const runBtn = el('button', { class: 'btn btn-primary', type: 'button' }, tests.length ? 'Run tests' : 'Run');

  const run = async () => {
    runBtn.disabled = true;
    output.replaceChildren();
    try {
      const code = editor.value;
      const res = await runPython({ code, tests, call: call.value.trim() }, (phase, fraction, bytes) => {
        const at = fraction == null ? '' : ` ${Math.round(fraction * 100)}% of ${Math.round(bytes / 1e6)} MB`;
        status.textContent = phase === 'running' ? 'Running…'
          : phase === 'retrying' ? `The connection stalled. Retrying…${at}`
          : fraction === 1 ? 'Starting Python…' : `Loading Python…${at}`;
      });
      const passed = res.tests.filter((t) => t.ok).length;
      status.textContent = res.error ? 'Your code raised an error.' : tests.length ? `${passed} of ${tests.length} tests pass.` : res.call == null && !res.out ? `Finished. Nothing was printed: ${/^def /m.test(code) ? 'type a call to your function above, or ' : ''}add a print().`
        : 'Finished.';
      output.replaceChildren(...report(res, tests, call.value.trim()));
      if (!res.error) onRun?.({ passed: tests.length > 0 && passed === tests.length, edited: code !== starter });
    } catch (e) {
      status.textContent = e.message;
    }
    runBtn.disabled = false;
  };
  runBtn.addEventListener('click', run);
  call.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!runBtn.disabled) run(); } });
  if (!pythonLoaded()) status.textContent = 'Runs in your browser. The first run downloads Python (about 12 MB) and keeps it for next time.';

  return [
    editor,
    el('p', { class: 'pg-hint' }, 'Tab indents. Press Esc, then Tab, to leave the editor.'),
    el('div', { class: 'pg-callrow' }, el('label', { class: 'label', for: callId }, 'Try your own call (optional)'), call),
    el('div', { class: 'pg-actions' }, runBtn,
      confirmButton({ label: 'Reset code', confirmLabel: 'Reset', message: 'Replace your code with the starting code?', onConfirm: () => { editor.value = starter; storage.remove(store); fit(); output.replaceChildren(); status.textContent = ''; } })),
    status, output,
  ];
}

function report(res, tests, call) {
  const block = (title, text, tone = '', code = '') => el('div', { class: 'pg-block' }, el('span', { class: `label ${code}`.trim() }, title), el('pre', { class: `pg-pre ${tone}` }, text));
  return [
    res.error ? block('Error', res.error, 'bad') : null,
    res.call != null ? block(call, res.call, '', 'is-code') : null,
    res.out ? block('Printed output', res.out) : null,
    res.tests.length ? el('ul', { class: 'pg-tests' }, res.tests.map((t, i) => el('li', { class: t.ok ? 'is-pass' : 'is-fail' },
      el('span', { class: 'pg-mark', 'aria-hidden': 'true' }, t.ok ? icon('check') : '×'),
      el('div', {},
        el('code', {}, tests[i].input),
        t.ok ? el('span', { class: 'pg-got' }, 'Passed') : el('span', { class: 'pg-got' }, 'Expected ', el('code', {}, tests[i].expected), ', got ', el('code', {}, t.got)))))) : null,
  ].filter(Boolean);
}

/** Tab / Shift+Tab indent by four spaces; Enter keeps the indent; Esc releases the Tab key. */
function indentKeys(e, ta) {
  if (e.key === 'Escape') { ta.dataset.release = '1'; return; }
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const lineStart = value.lastIndexOf('\n', a - 1) + 1;
  const edit = (text, from, to) => { ta.setRangeText(text, from, to, 'end'); ta.dispatchEvent(new Event('input')); };
  if (e.key === 'Tab') {
    if (ta.dataset.release) { delete ta.dataset.release; return; }
    e.preventDefault();
    if (!e.shiftKey && a === b) return edit('    ', a, b);
    const block = value.slice(lineStart, b);
    const next = e.shiftKey ? block.replace(/^ {1,4}/gm, '') : block.replace(/^/gm, '    ');
    ta.setRangeText(next, lineStart, b, 'select');
    ta.dispatchEvent(new Event('input'));
    return;
  }
  if (e.key !== 'Shift') delete ta.dataset.release;
  if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    const line = value.slice(lineStart, a);
    edit('\n' + line.match(/^ */)[0] + (line.trimEnd().endsWith(':') ? '    ' : ''), a, b);
  }
}
