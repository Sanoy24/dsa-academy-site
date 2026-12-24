// Shared step player for every algorithm visualizer. A visualizer supplies one or more modes;
// the player owns input, validation, step/play/reset/speed controls, the keyboard, the synced
// code line, the state readout and the caption. It knows nothing about the algorithm.
// Layout (reader.css): figure and code side by side when the panel is wide enough, else stacked with
// the controls in a bar at the bottom of the screen. A figure that would be squeezed stays stacked.
import { el, icon } from '../core/dom.js';
import { segmented } from '../ui/kit.js';
import { codeBlock } from '../render/code.js';

/**
 * One step, yielded by a mode's step generator. It describes the state AFTER the highlighted
 * lines have run. Views read any extra fields they need (pointers, highlights, …).
 * @typedef {{ line: number|[number, number], msg: string, state?: [string, string|number][] }} Step
 *
 * One text field. parse() returns the value or throws an Error whose message tells the reader how to fix it.
 * @typedef {{ key: string, label: string, value: string, short?: boolean, parse: (text: string) => any }} Field
 *
 * @typedef {Object} Mode
 * @property {string} id
 * @property {string} label                                        tab text
 * @property {string} code                                         Python shown beside or under the figure
 * @property {Field[]} fields
 * @property {{ label: string, values: Record<string, string> }[]} [examples]  one-click inputs
 * @property {(input: object) => string|null} [validate]           rules across fields
 * @property {(input: object) => Iterable<Step>} steps
 * @property {(input: object) => { node: HTMLElement, render: (s: Step) => void }} view
 */

const SPEEDS = { slow: 3200, normal: 1800, fast: 700 };   // ms per step
let uid = 0;

/** @param {{ label: string, modes: Mode[], start?: string }} spec */
export function createPlayer({ label, modes, start }) {
  const id = ++uid;
  const panel = el('div', { class: 'vp-panel' });
  let current, timer = null, speed = 'normal';

  /* ── Controls */
  const button = (cls, name, ic, fn) => el('button', { class: `btn ${cls}`, type: 'button', 'aria-label': name, title: name, onclick: fn }, icon(ic));
  const reset = button('btn-icon', 'Back to the first step', 'retry', () => { stop(); goTo(0); });
  const prev = button('btn-icon', 'Previous step', 'prev', () => { stop(); goTo(current.i - 1); });
  const play = el('button', { class: 'btn vp-play', type: 'button', onclick: toggle });
  const next = el('button', { class: 'btn btn-primary', type: 'button', 'aria-label': 'Next step', onclick: () => { stop(); goTo(current.i + 1); } },
    el('span', {}, 'Next', el('span', { class: 'vp-word' }, ' step')), icon('arrow'));
  const counter = el('span', { class: 'st-count mono' });
  const caption = el('p', { class: 'st-caption', 'aria-live': 'polite' });
  const readout = el('dl', { class: 'vp-state' });
  const speedControl = segmented({
    label: 'Playing speed', value: speed,
    options: [{ value: 'slow', label: 'Slow' }, { value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' }],
    onChange: (v) => { speed = v; if (timer) { clearTimeout(timer); schedule(); } },
  });
  const controls = el('div', { class: 'vp-controls' },
    el('div', { class: 'st-controls' }, reset, prev, next, play, counter),
    el('div', { class: 'vp-speed' }, el('span', { 'aria-hidden': 'true' }, 'Speed'), speedControl));

  // aria-disabled keeps focus on the button at either end, so the arrow keys go on working.
  const setOff = (b, off) => b.setAttribute('aria-disabled', String(off));

  const stateRows = (s) => (s.state ?? []).map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', { class: 'mono' }, String(v))));

  function goTo(j) {
    const c = current;
    if (j < 0 || j >= c.list.length) return;
    c.i = j;
    const s = c.list[j];
    c.view.render(s);
    c.code.setRange(...[s.line].flat());
    c.code.follow();
    readout.replaceChildren(...stateRows(s));
    caption.textContent = s.msg;
    counter.replaceChildren(el('span', { class: 'vp-word' }, 'Step '), String(j + 1).padStart(String(c.list.length).length, '\u2007'), ` of ${c.list.length}`);
    setOff(reset, j === 0);
    setOff(prev, j === 0);
    setOff(next, j === c.list.length - 1);
  }

  /* ── Playing: starts only when the reader asks, and stops by itself at the end */
  function drawPlay() {
    play.replaceChildren(icon(timer ? 'pause' : 'play'), el('span', { class: 'vp-play-word' }, timer ? 'Pause' : 'Play'));
    caption.setAttribute('aria-live', timer ? 'off' : 'polite');   // don't flood screen readers
  }
  function schedule() {
    timer = setTimeout(() => {
      if (!root.isConnected) { timer = null; return; }              // the reader left the page
      goTo(current.i + 1);
      if (current.i === current.list.length - 1) stop(); else schedule();
    }, SPEEDS[speed]);
  }
  function stop() { clearTimeout(timer); timer = null; drawPlay(); }
  function toggle() {
    if (timer) { stop(); return; }
    if (current.i === current.list.length - 1) goTo(0);
    schedule();
    drawPlay();
  }

  /* ── Steady layout: reserve the tallest figure, caption and state row of the run, so nothing moves
     between steps. Every step is laid out once, hidden, in a single pass. */
  let sizedFor = 0;
  function measure() {
    const c = current, width = root.isConnected ? root.clientWidth : 0;
    if (!width) return;                                             // hidden or not on the page yet
    sizedFor = width;
    root.classList.remove('is-stacked');
    const parts = [
      [c.figure, c.list.map((s) => { c.view.render(s); return c.view.node.cloneNode(true); })],
      [caption, [...new Set(c.list.map((s) => s.msg))].map((m) => el('p', { class: 'st-caption' }, m))],
      [readout, c.list.map((s) => el('dl', { class: 'vp-state' }, stateRows(s)))],
    ];
    c.view.render(c.list[c.i]);
    const sizers = parts.map(([, copies]) => el('div', { class: 'vp-sizer', 'aria-hidden': 'true' }, copies));
    parts.forEach(([target]) => { target.style.minHeight = ''; });
    panel.append(...sizers);
    const setWidths = () => {
      const widths = parts.map(([target]) => target.clientWidth);
      sizers.forEach((n, k) => { n.style.width = `${widths[k]}px`; });
    };
    setWidths();
    if (getComputedStyle(panel).display === 'grid' && isSqueezed(sizers[0])) { root.classList.add('is-stacked'); setWidths(); }
    const heights = sizers.map((n) => Math.max(0, ...[...n.children].map((x) => x.getBoundingClientRect().height)));
    sizers.forEach((n) => n.remove());
    parts.forEach(([target], k) => { target.style.minHeight = `${Math.ceil(heights[k])}px`; });
    c.code.follow();
  }
  /** Something in the figure needs a scrollbar, or a drawing is shrunk enough to hurt its labels. */
  const isSqueezed = (sizer) => [...sizer.querySelectorAll('*')].some((n) => {
    if (n instanceof SVGSVGElement) return n.viewBox.baseVal?.width > 0 && n.getBoundingClientRect().width < n.viewBox.baseVal.width * 0.9;
    return n instanceof HTMLElement && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).overflowX === 'auto';
  });

  /* ── One mode: its input form, figure and code. Kept, so switching back loses nothing. */
  function buildMode(m) {
    const error = el('p', { class: 'vp-error', id: `vp-${id}-${m.id}-err`, role: 'alert', hidden: true });
    const inputs = m.fields.map((f) => el('input', {
      class: `predict-input mono${f.short ? ' is-short' : ''}`, id: `vp-${id}-${m.id}-${f.key}`, type: 'text', value: f.value,
      autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': error.id,
    }));
    const figure = el('div', { class: 'vp-figure' });
    const inst = { list: [], i: 0, view: null, code: codeBlock(m.code, { label: `${m.label} in Python` }) };

    const fail = (message, input) => {
      error.textContent = message;
      error.hidden = false;
      input?.setAttribute('aria-invalid', 'true');
      input?.focus();
    };
    /** Read the fields and rebuild the steps. On bad input the old run stays on screen. */
    inst.load = () => {
      error.hidden = true;
      inputs.forEach((n) => n.removeAttribute('aria-invalid'));
      const input = {};
      for (const [k, f] of m.fields.entries()) {
        try { input[f.key] = f.parse(inputs[k].value.trim()); }
        catch (e) { fail(e.message, inputs[k]); return false; }
      }
      const problem = m.validate?.(input);
      if (problem) { fail(problem, inputs.at(-1)); return false; }
      inst.list = [...m.steps(input)];
      inst.i = 0;
      inst.view = m.view(input);
      figure.replaceChildren(inst.view.node);
      return true;
    };
    const apply = () => { stop(); if (inst.load()) { goTo(0); measure(); } };
    const form = el('form', { class: 'vp-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); apply(); } },
      m.fields.map((f, k) => el('div', { class: `vp-field${f.short ? ' is-short' : ''}` }, el('label', { for: inputs[k].id }, f.label), inputs[k])),
      el('button', { class: 'btn', type: 'submit' }, 'Use this input'));
    const examples = m.examples?.length ? el('div', { class: 'vp-examples' }, el('span', {}, 'Try:'),
      m.examples.map((x) => el('button', {
        class: 'btn btn-quiet btn-sm', type: 'button',
        onclick: () => { m.fields.forEach((f, k) => { inputs[k].value = x.values[f.key] ?? f.value; }); apply(); },
      }, x.label))) : null;
    inst.top = el('div', { class: 'vp-input' }, form, error, examples);
    inst.figure = figure;
    inst.load();
    return inst;
  }

  const built = new Map();
  function showMode(modeId) {
    stop();
    if (!built.has(modeId)) built.set(modeId, buildMode(modes.find((m) => m.id === modeId)));
    current = built.get(modeId);
    panel.replaceChildren(current.top, el('div', { class: 'vp-main' }, current.figure, caption, readout, controls), current.code.node);
    goTo(current.i);
    measure();
  }

  const first = modes.some((m) => m.id === start) ? start : modes[0].id;
  const root = el('div', { class: 'st vp', tabindex: 0, role: 'group', 'aria-label': `${label} visualizer. Left and right arrow keys step, Home and End jump, Space plays or pauses.` },
    modes.length > 1 ? segmented({ label: 'Choose a version', value: first, options: modes.map((m) => ({ value: m.id, label: m.label })), onChange: showMode }) : null,
    panel,
    el('p', { class: 'st-keys' }, el('kbd', {}, '←'), ' ', el('kbd', {}, '→'), ' step · ', el('kbd', {}, 'Space'), ' play or pause'));
  root.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, .code')) return;   // typing, or scrolling the code
    const to = { ArrowRight: current.i + 1, ArrowLeft: current.i - 1, Home: 0, End: current.list.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); stop(); goTo(to); }
    else if (e.key === ' ' && e.target === root) { e.preventDefault(); toggle(); }
  });
  showMode(first);
  new ResizeObserver(() => { if (root.clientWidth !== sizedFor) measure(); }).observe(root);   // also the first layout
  document.fonts?.ready.then(measure);
  return root;
}

/* ── Field parsers shared by visualizers */

/** Whole numbers separated by commas or spaces. */
export const parseInts = ({ min = -99, max = 99, minLen = 1, maxLen = 12 } = {}) => (text) => {
  const parts = text.replace(/^\[|\]$/g, '').split(/[\s,]+/).filter(Boolean);
  if (parts.length < minLen || parts.length > maxLen) throw new Error(`Enter ${minLen} to ${maxLen} numbers, separated by commas.`);
  return parts.map((p) => {
    if (!/^[-−]?\d+$/.test(p)) throw new Error(`“${p}” is not a whole number. Use a list like 2, 1, 5.`);
    const v = Number(p.replace('−', '-'));
    if (v < min || v > max) throw new Error(`${p} is out of range. Use numbers from ${min} to ${max}.`);
    return v;
  });
};

/** One whole number. */
export const parseInt1 = (name, min, max) => (text) => {
  if (!/^-?\d+$/.test(text) || Number(text) < min || Number(text) > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`);
  return Number(text);
};
