// Code playground: one panel with the editor on top and a console under it (a call to try, then
// what came back). `runnable` turns a printed code block into that panel in place; `playground` is
// the "write your solution" version behind a disclosure.
// The reader's edits are kept in this browser, per exercise.
import { el, icon } from '../core/dom.js';
import { codeHead, codePanel, copyButton, disclosure } from '../ui/kit.js';
import { storage } from '../core/storage.js';
import { codeStore } from '../core/code-store.js';
import { countOnce } from '../core/stats.js';
import { codeEditor } from './editor.js';
import { runPython, pythonLoaded } from './runner.js';

let uid = 0;

const runButton = (label = 'Run') => el('button', { class: 'btn btn-primary btn-sm pg-run', type: 'button' }, icon('play'), el('span', {}, label));

/**
 * A collapsed "write and run" block. The editor is built when first opened.
 * @param {{ key: string, summary: string, starter: string|(() => Promise<string>),
 *           tests?: {input: string, expected: string}[], call?: string,
 *           onRun?: (r: {passed: boolean, edited: boolean}) => void }} opts  `call` pre-fills "Try a call"
 */
export function playground({ key, summary, starter, tests = [], call, onRun }) {
  const body = el('div', { class: 'pg-host' });
  const d = disclosure({ summary, body, className: 'solution pg-wrap' });
  let built = false;
  d.addEventListener('toggle', async () => {
    if (!d.open || built) return;
    built = true;
    try {
      const code = typeof starter === 'function' ? await starter() : starter;
      body.replaceChildren(buildPlayground({ key, starter: code, title: 'Your solution', tests, call, onRun }).node);
    } catch (e) {
      console.error(e);
      built = false;
      body.textContent = 'The editor could not load. Close this and open it again.';
    }
  });
  return d;
}

/**
 * A printed code block with Edit and Run. Either one swaps in the editor at the same place, showing
 * the reader's own version if there is one: what runs is always what is on screen.
 * @param {{ key: string, code: string, title?: string, highlight?: number[], tests?: {input: string, expected: string}[], call?: string }} opts
 * @returns {HTMLElement & { code: { setRange: (a: number|null, b?: number) => void } }}
 */
export function runnable({ key, code, title, highlight, tests = [], call }) {
  const mine = typeof storage.get(codeStore(key)) === 'string';
  const edit = el('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => open().focus() }, mine ? 'Your version' : 'Edit');
  const run = runButton();
  run.addEventListener('click', () => open().run());
  const panel = codePanel(code, { title, highlight, actions: [edit, run] });
  const host = el('div', { class: 'pg-host' }, panel);
  let current = panel.code;
  function open() {
    const pg = buildPlayground({ key, starter: code, title, highlight, tests, call });
    current = pg;
    host.replaceChildren(pg.node);
    return pg;
  }
  return Object.assign(host, { code: { setRange: (a, b) => current.setRange(a, b) } });
}

/** The panel itself, open: the scratchpad uses it directly. `echo` shows the last line's value and drops "Try a call". */
export function buildPlayground({ key, starter, title, highlight, tests = [], call: sample = '', onRun, resetLabel = 'Reset', echo = false, hint = 'Ctrl+Enter runs. Tab indents; press Esc, then Tab, to leave the editor.' }) {
  const n = ++uid;
  const store = codeStore(key);
  const saved = storage.get(store);

  const editor = codeEditor({
    value: starter, highlight, describedBy: `pg-hint-${n}`,
    onInput: (v) => {
      beforeReset = null;
      if (v === starter) storage.remove(store); else storage.set(store, v);
      syncReset();
    },
    onRun: () => run(),
  });
  if (typeof saved === 'string') editor.value = saved;

  // Reset is one click and can be taken back, so it needs no confirmation.
  let beforeReset = null;
  const reset = el('button', { class: 'btn btn-quiet btn-sm', type: 'button' });
  const syncReset = () => {
    reset.textContent = beforeReset == null ? resetLabel : `Undo ${resetLabel.toLowerCase()}`;
    reset.hidden = beforeReset == null && editor.value === starter;
  };
  reset.addEventListener('click', () => {
    const undo = beforeReset;
    beforeReset = undo == null ? editor.value : null;
    editor.value = undo ?? starter;
    if (undo == null) storage.remove(store); else storage.set(store, undo);
    syncReset();
  });
  syncReset();

  const label = tests.length ? 'Run tests' : 'Run';
  const runBtn = runButton(label);
  const call = el('input', { id: `pg-call-${n}`, class: 'pg-call', type: 'text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', placeholder: tests[0]?.input ?? 'for example: f([1, 2, 3])' });
  call.value = sample;
  const status = el('p', { class: 'pg-status', 'aria-live': 'polite' });
  const bar = el('div', { class: 'pg-bar', 'aria-hidden': 'true' }, el('span'));
  const output = el('div', { class: 'pg-output' });
  const say = (text, tone = '') => { status.textContent = text; status.className = `pg-status ${tone}`.trim(); };

  let busy = false;
  async function run() {
    if (busy) return;
    busy = true;
    countOnce('ran-code');
    runBtn.setAttribute('aria-disabled', 'true');
    editor.clearError();
    output.replaceChildren();
    const code = editor.value, expr = call.value.trim();
    say(pythonLoaded() ? 'Running…' : 'Loading Python…');
    try {
      const res = await runPython({ code, tests, call: expr, echo }, (phase, fraction, bytes) => {
        const at = fraction == null ? '' : ` ${Math.round(fraction * 100)}% of ${Math.round(bytes / 1e6)} MB`;
        bar.firstChild.style.width = phase === 'running' || fraction == null ? '0' : `${fraction * 100}%`;
        say(phase === 'running' ? 'Running…'
          : phase === 'retrying' ? `The connection stalled. Retrying…${at}`
          : fraction === 1 ? 'Starting Python…' : `Loading Python…${at}`);
      });
      const passed = res.tests.filter((t) => t.ok).length;
      const failed = res.error ?? (res.callError ? res.call : null);
      if (res.error) say('Your code raised an error.', 'bad');
      else if (tests.length) say(`${passed} of ${tests.length} tests pass.`, passed === tests.length ? 'good' : 'bad');
      else if (res.callError) say('The call raised an error.', 'bad');
      else if (echo) say(res.out || res.value != null ? 'Finished.' : 'Finished. Nothing to show: end with a value, such as a variable or a call, or print one.');
      else if (res.call == null && !res.out) say(`Finished. Nothing was printed: ${/^def /m.test(code) ? 'type a call to your function above, or ' : ''}add a print().`);
      else say('Finished.');
      if (failed && editor.value === code) editor.setError(errorLine(failed));
      output.replaceChildren(...report(res, tests, expr));
      if (!res.error) onRun?.({ passed: tests.length > 0 && passed === tests.length, edited: code !== starter });
    } catch (e) {
      say(e.message, 'bad');
    }
    bar.firstChild.style.width = '0';
    busy = false;
    runBtn.removeAttribute('aria-disabled');
  }
  runBtn.addEventListener('click', run);
  // A click on Run while typing leaves the cursor in the editor.
  runBtn.addEventListener('mousedown', (e) => { if (editor.node.contains(document.activeElement)) e.preventDefault(); });
  call.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  if (!pythonLoaded()) say('The first run downloads Python (about 12 MB) and keeps it for next time.');

  const node = el('div', { class: 'code-panel copy-host pg' },
    codeHead({ title, actions: [reset, copyButton(() => editor.value), runBtn] }),
    editor.node,
    el('div', { class: 'pg-console' },
      bar,
      echo ? null : el('div', { class: 'pg-prompt' }, el('label', { for: call.id }, 'Try a call'), call),
      status, output,
      el('p', { class: 'pg-hint', id: `pg-hint-${n}` }, hint)));
  // Anywhere in the panel, not only in the editor: after a click on Run or on the output too.
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.defaultPrevented) { e.preventDefault(); run(); }
  });
  return {
    node,
    get value() { return editor.value; },
    setRange: editor.setRange,
    focus: editor.focus,
    runHere: run,   // without moving the focus
    run: () => { runBtn.focus({ preventScroll: true }); return run(); },
  };
}

/** The deepest line of the reader's own code named in an error message. */
function errorLine(text) {
  const frames = [...text.matchAll(/^line (\d+), in /gm)];
  return Number(frames.at(-1)?.[1] ?? text.match(/solution\.py", line (\d+)/)?.[1] ?? 0);
}

function report(res, tests, call) {
  const block = (title, text, tone = '') => el('div', { class: 'pg-block' }, el('span', { class: 'pg-label' }, title), el('pre', { class: `pg-pre ${tone}`.trim() }, text));
  return [
    res.error ? block('Error', res.error, 'bad') : null,
    res.out ? block('Printed', res.out) : null,
    res.value != null ? block('Result', res.value) : null,
    res.call != null ? block(el('code', {}, call), res.call, res.callError ? 'bad' : '') : null,
    res.tests.length ? el('ul', { class: 'pg-tests' }, res.tests.map((t, i) => el('li', { class: t.ok ? 'is-pass' : 'is-fail' },
      el('span', { class: 'pg-mark', 'aria-hidden': 'true' }, t.ok ? icon('check') : '×'),
      el('div', {},
        el('code', {}, tests[i].input),
        t.ok ? el('span', { class: 'pg-got' }, 'Passed') : el('span', { class: 'pg-got' }, 'Expected ', el('code', {}, tests[i].expected), ', got ', el('code', {}, t.got)))))) : null,
  ].filter(Boolean);
}
