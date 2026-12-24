// Array pointers visualizer: pair with a target sum and container with most water (two-pointers),
// reverse in place and move zeroes (arrays, strings). The two converging scans also draw every pair
// as a grid cell, so each move visibly rules out a row or a column: that is the correctness argument.
// Step generators are pure; view() only draws a step.
import { el } from '../core/dom.js';
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const PAIR = `def pair_sum_sorted(a, target):
    """Indices (i, j), i < j, with a[i] + a[j] == target, or None. a is sorted."""
    l, r = 0, len(a) - 1
    while l < r:                       # two distinct indices remain
        s = a[l] + a[r]
        if s == target:
            return l, r
        if s < target:
            l += 1                     # a[l] is too small with every partner
        else:
            r -= 1                     # a[r] is too big with every partner
    return None`;

const REVERSE = `def reverse_range(a, lo, hi):
    """Reverse a[lo..hi] (inclusive) in place."""
    while lo < hi:
        a[lo], a[hi] = a[hi], a[lo]
        lo += 1
        hi -= 1`;

const ZEROES = `def move_zeroes(a):
    write = 0
    for read in range(len(a)):
        if a[read] != 0:
            a[write], a[read] = a[read], a[write]
            write += 1`;

const WATER = `def max_area(h):
    l, r = 0, len(h) - 1
    best = 0
    while l < r:
        best = max(best, (r - l) * min(h[l], h[r]))
        if h[l] <= h[r]:
            l += 1                     # line l cannot do better with anyone inside
        else:
            r -= 1
    return best`;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const list = (a) => `[${a.join(', ')}]`;

/* ── Step generators ── */

/** Pairs lost when l moves right (row l) or r moves left (column r). */
const row = (l, r) => Array.from({ length: r - l }, (_, k) => [l, l + 1 + k]);
const column = (l, r) => Array.from({ length: r - l }, (_, k) => [l + k, r]);

export function* pairSteps({ a, target }) {
  const n = a.length, total = (n * (n - 1)) / 2, out = [];
  let l = 0, r = n - 1;
  const snap = (s, fresh = 0) => ({ l, r, s, out: [...out], fresh,
    state: [['l', l], ['r', r], ['a[l] + a[r]', s ?? '·'], ['target', target], ['pairs ruled out', `${out.length} of ${total}`]] });
  yield { ...snap(null), line: 3, msg: `Start with the widest pair. All ${plural(total, 'pair')} i < j are still possible: one cell each in the grid.` };
  while (l < r) {
    const s = a[l] + a[r];
    yield { ...snap(s), line: 5, msg: `a[${l}] + a[${r}] = ${a[l]} + ${a[r]} = ${s}.` };
    if (s === target) {
      yield { ...snap(s), line: [6, 7], done: true, found: true, answer: [l, r], msg: `${s} equals the target: return (${l}, ${r}). ${plural(out.length, 'pair')} were ruled out without being computed one by one.` };
      return;
    }
    const low = s < target;
    const lost = low ? row(l, r) : column(l, r);
    out.push(...lost);
    const why = low
      ? `${s} < ${target}. a[${r}] = ${a[r]} is the largest partner left for a[${l}] = ${a[l]}, so every pair with index ${l} is at most ${s}: too small. Rule out ${plural(lost.length, 'pair')} (row ${l}) and move l right.`
      : `${s} > ${target}. a[${l}] = ${a[l]} is the smallest partner left for a[${r}] = ${a[r]}, so every pair with index ${r} is at least ${s}: too big. Rule out ${plural(lost.length, 'pair')} (column ${r}) and move r left.`;
    if (low) l++; else r--;
    yield { ...snap(null, lost.length), line: low ? [8, 9] : [10, 11], msg: why };
  }
  yield { ...snap(null), line: 12, done: true, answer: null, msg: `l and r have met. All ${plural(total, 'pair')} were ruled out, each for a proven reason, so no pair sums to ${target}: return None.` };
}

export function* reverseSteps({ a: input }) {
  const a = [...input];
  let lo = 0, hi = a.length - 1, swaps = 0;
  const snap = () => ({ a: [...a], lo, hi, swaps, state: [['lo', lo], ['hi', hi], ['swaps', `${swaps} of ${Math.floor(a.length / 2)}`]] });
  yield { ...snap(), line: 1, msg: 'Call reverse_range on the whole array: lo at the first index, hi at the last.' };
  while (lo < hi) {
    const x = a[lo], y = a[hi], i = lo, j = hi;
    a[lo] = y; a[hi] = x; swaps++;
    yield { ...snap(), line: 4, msg: `Swap a[${i}] and a[${j}]: ${y} and ${x} are now where the reversed array needs them (highlighted when the pointers move on).` };
    lo++; hi--;
    yield { ...snap(), line: [5, 6], msg: `Move both inward. Everything outside lo..hi is final and is never touched again.` };
  }
  yield { ...snap(), line: 3, done: true, answer: [...a], msg: `lo < hi is false, so stop. ${a.length % 2 ? 'The middle item is its own mirror image and stays put. ' : ''}${plural(swaps, 'swap')}: O(n) time, O(1) extra space.` };
}

export function* zeroSteps({ a: input }) {
  const a = [...input];
  let write = 0, swaps = 0;
  const snap = (read) => ({ a: [...a], write, read,
    state: [['write', write], ['read', read ?? '·'], ['swaps', swaps]] });
  yield { ...snap(null), line: 2, msg: 'write is where the next non-zero value belongs. read will visit every index once.' };
  for (let read = 0; read < a.length; read++) {
    const v = a[read];
    if (v === 0) {
      yield { ...snap(read), line: 4, msg: `a[${read}] is 0: leave write where it is. The block of zeroes between write and read grows by one.` };
      continue;
    }
    const w = write;
    [a[w], a[read]] = [a[read], a[w]];
    write++; swaps++;
    yield { ...snap(read), line: [4, 6], msg: w === read
      ? `a[${read}] = ${v} is not 0. write equals read, so it swaps with itself; write moves on.`
      : `a[${read}] = ${v} is not 0: swap it with the zero at index ${w}. ${v} joins the kept values in their original order; the zero moves to index ${read}.` };
  }
  yield { ...snap(null), line: 3, done: true, answer: [...a], msg: `Result ${list(a)}. At every step a[0:write] held the non-zeroes in order and a[write:read+1] only zeroes. One pass, O(1) extra space.` };
}

export const area = (h, i, j) => (j - i) * Math.min(h[i], h[j]);

export function* waterSteps({ h }) {
  const n = h.length, total = (n * (n - 1)) / 2, out = [];
  let l = 0, r = n - 1, best = 0, pair = null;
  const snap = (now, fresh = 0) => ({ l, r, best, pair, out: [...out], fresh,
    state: [['l', l], ['r', r], ['area', now ?? '·'], ['best', best], ['pairs ruled out', `${out.length} of ${total}`]] });
  yield { ...snap(null), line: [2, 3], msg: 'Start with the two outermost lines: the widest container there is.' };
  while (l < r) {
    const now = area(h, l, r), better = now > best;
    if (better) { best = now; pair = [l, r]; }
    yield { ...snap(now), line: 5, msg: `Width ${r - l} × height min(${h[l]}, ${h[r]}) = ${now}. ${better ? 'A new best.' : `The best stays ${best}.`}` };
    const left = h[l] <= h[r];
    const short = left ? l : r;
    const lost = left ? row(l, r) : column(l, r);
    out.push(...lost);
    const why = `Line ${short} (height ${h[short]}) is ${h[l] === h[r] ? 'as short as the other one' : 'the shorter one'}. Any other container using it here is narrower and no taller than ${h[short]}, so none can beat ${now}. Rule out ${plural(lost.length, 'pair')} (${left ? 'row' : 'column'} ${short}) and move ${left ? 'l right' : 'r left'}.`;
    if (left) l++; else r--;
    yield { ...snap(null, lost.length), line: left ? [6, 7] : [8, 9], msg: why };
  }
  yield { ...snap(null), line: 10, done: true, answer: best, msg: `Every one of the ${plural(total, 'pair')} was either measured or ruled out as no better than a measured one. Return ${best}${pair ? `, from lines ${pair[0]} and ${pair[1]}` : ''}: O(n) instead of O(n²).` };
}

/* ── Views ── */

const part = (label, node) => el('div', { class: 'ap-part' }, el('span', { class: 'ap-label' }, label), node);

/** Upper triangle of all pairs: row i, column j > i. */
function pairGrid(values, s, value, hit) {
  const n = values.length;
  const gone = new Set(s.out.map(([i, j]) => `${i},${j}`));
  const fresh = new Set(s.out.slice(s.out.length - s.fresh).map(([i, j]) => `${i},${j}`));
  const cells = [el('span', { class: 'ap-head' }, 'i \\ j')];
  for (let j = 1; j < n; j++) cells.push(el('span', { class: 'ap-head' }, String(j)));
  for (let i = 0; i < n - 1; i++) {
    cells.push(el('span', { class: 'ap-head' }, String(i)));
    for (let j = 1; j < n; j++) {
      if (j <= i) { cells.push(el('span', {})); continue; }
      const k = `${i},${j}`;
      const tone = hit?.[0] === i && hit?.[1] === j ? ' is-hit'
        : fresh.has(k) ? ' is-new' : gone.has(k) ? ' is-out' : s.l === i && s.r === j ? ' is-now' : '';
      cells.push(el('span', { class: `ap-pair${tone}` }, String(value(i, j))));
    }
  }
  return el('div', { class: 'ap-grid', style: `--n:${n}`, role: 'img', 'aria-label': `grid of all pairs: ${s.out.length} of ${(n * (n - 1)) / 2} ruled out` }, cells);
}

function bars(h, s) {
  const n = h.length, max = Math.max(...h, 1), pct = (v) => `${(v / max) * 100}%`;
  const open = s.l < s.r;
  return el('div', { class: 'ap-water', style: `--n:${n}`, role: 'img', 'aria-label': `line heights ${h.join(', ')}; l at ${s.l}, r at ${s.r}` },
    el('div', { class: 'ap-bars' },
      open ? el('div', { class: 'ap-fill', style: `left:${((s.l + 0.5) / n) * 100}%;width:${((s.r - s.l) / n) * 100}%;height:${pct(Math.min(h[s.l], h[s.r]))}` }) : null,
      h.map((v, i) => el('div', { class: `ap-col${i === s.l || i === s.r ? ' is-end' : ''}` }, el('div', { class: 'ap-bar', style: `height:${pct(v)}` })))),
    el('div', { class: 'ap-axis' }, h.map((v, i) => el('span', {}, el('b', {}, String(v)), el('small', {}, i === s.l && i === s.r ? 'l r' : i === s.l ? 'l' : i === s.r ? 'r' : String(i))))));
}

function frame(draw) {
  return (input) => {
    const node = el('div', { class: 'ap-figure' });
    return { node, render: (s) => node.replaceChildren(...draw(s, input)) };
  };
}

const pairView = frame((s, { a }) => [
  part('a (sorted)', renderDiagram({ kind: 'array', values: a, highlight: s.l < s.r ? [s.l, s.r] : [], pointers: { l: s.l, r: s.r } })),
  part('every pair i < j, showing a[i] + a[j]', pairGrid(a, s, (i, j) => a[i] + a[j], s.found ? s.answer : null)),
]);

const waterView = frame((s, { h }) => [
  part('heights h', bars(h, s)),
  part('every pair i < j, showing its area', pairGrid(h, s, (i, j) => area(h, i, j), s.done ? s.pair : null)),
]);

const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

const reverseView = frame((s) => {
  const n = s.a.length;
  const pointers = {};
  if (s.lo < n) pointers.lo = s.lo;
  if (s.hi >= 0) pointers.hi = s.hi;
  return [part('a (highlighted = in its final place)', renderDiagram({ kind: 'array', values: s.a, pointers, highlight: upTo(n).filter((i) => i < s.lo || i > s.hi) }))];
});

const zeroView = frame((s) => {
  const pointers = { write: s.write };
  if (s.read !== null) pointers.read = s.read;
  if (s.write >= s.a.length) delete pointers.write;
  return [part('a (highlighted = kept non-zero values, a[0:write])', renderDiagram({ kind: 'array', values: s.a, pointers, highlight: upTo(s.write) }))];
});

/* ── Modes ── */

const sortedInts = (text) => {
  const a = parseInts({ min: -50, max: 99, minLen: 2, maxLen: 10 })(text);
  if (a.some((v, i) => i && v < a[i - 1])) throw new Error('The array must be sorted, smallest first. The moves are only safe on sorted input.');
  return a;
};

/** "1, 2, 3" → numbers or letters; a single word → its characters. */
export const parseItems = (text) => {
  const parts = text.replace(/[[\]"']/g, '').split(/[\s,]+/).filter(Boolean);
  const items = parts.length === 1 && !/^-?\d+$/.test(parts[0]) ? [...parts[0]] : parts;
  if (!items.length || items.length > 12 || items.some((p) => p.length > 3)) throw new Error('Enter 1 to 12 short items separated by commas, or one word of up to 12 letters.');
  return items;
};

export const MODES = [
  {
    id: 'pair', label: 'Pair with target sum', code: PAIR, steps: pairSteps, view: pairView,
    fields: [
      { key: 'a', label: 'Sorted array a', value: '1, 3, 4, 6, 8, 11', parse: sortedInts },
      { key: 'target', label: 'Target', value: '10', short: true, parse: parseInt1('Target', -100, 198) },
    ],
    examples: [{ label: 'No pair', values: { target: '2' } }, { label: 'Only r moves', values: { a: '1, 2, 3, 9, 10, 11', target: '3' } }, { label: 'Duplicates', values: { a: '2, 2, 5, 5, 9, 9', target: '10' } }],
  },
  {
    id: 'reverse', label: 'Reverse in place', code: REVERSE, steps: reverseSteps, view: reverseView,
    fields: [{ key: 'a', label: 'Items (or one word)', value: '1, 2, 3, 4, 5, 6, 7', parse: parseItems }],
    examples: [{ label: 'Even length', values: { a: '1, 2, 3, 4' } }, { label: 'A word', values: { a: 'stressed' } }, { label: 'One item', values: { a: '7' } }],
  },
  {
    id: 'zeroes', label: 'Move zeroes', code: ZEROES, steps: zeroSteps, view: zeroView,
    fields: [{ key: 'a', label: 'Array a', value: '0, 1, 0, 3, 12', parse: parseInts({ maxLen: 12 }) }],
    examples: [{ label: 'No zeroes', values: { a: '1, 2, 3' } }, { label: 'All zeroes', values: { a: '0, 0, 0' } }, { label: 'Zeroes at the end', values: { a: '4, 5, 0, 0' } }],
  },
  {
    id: 'water', label: 'Container with most water', code: WATER, steps: waterSteps, view: waterView,
    fields: [{ key: 'h', label: 'Line heights h', value: '1, 8, 6, 2, 5, 4, 8, 3, 7', parse: parseInts({ min: 0, max: 20, minLen: 2, maxLen: 10 }) }],
    examples: [{ label: 'Equal heights', values: { h: '5, 5, 5, 5' } }, { label: 'Best is inside', values: { h: '1, 2, 9, 9, 2, 1' } }, { label: 'Increasing', values: { h: '1, 2, 3, 4, 5' } }],
  },
];

/** state: { mode?: 'pair' | 'reverse' | 'zeroes' | 'water', values?: field defaults for that mode } */
export function mount({ mode, values } = {}) {
  const modes = values ? MODES.map((m) => (m.id === mode ? { ...m, fields: m.fields.map((f) => ({ ...f, value: values[f.key] ?? f.value })) } : m)) : MODES;
  return createPlayer({ label: 'Array pointers', modes, start: mode });
}
