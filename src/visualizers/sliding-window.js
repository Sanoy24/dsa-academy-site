// Sliding window visualizer: fixed size, longest valid, shortest valid (chapter 38, listings 1, 3, 4).
// The step generators are pure algorithm logic; createWindowView() only draws a step.
import { el } from '../core/dom.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const FIXED = `def max_window_sum(a, k):
    window = sum(a[:k])
    best = window
    for r in range(k, len(a)):
        window += a[r] - a[r - k]
        best = max(best, window)
    return best`;

const LONGEST = `from collections import Counter

def longest_at_most_k(a, k):
    counts = Counter()
    l = best = 0
    for r, x in enumerate(a):
        counts[x] += 1
        while len(counts) > k:
            counts[a[l]] -= 1
            if counts[a[l]] == 0:
                del counts[a[l]]
            l += 1
        best = max(best, r - l + 1)
    return best`;

const SHORTEST = `def min_len_at_least(a, target):
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x
        while window >= target:
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return 0 if best == float('inf') else best`;

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const paren = (v) => (v < 0 ? `(${v})` : `${v}`);

/* Extra step fields read by the view:
   l, r       window a[l..r]; empty when l > r (r = -1 before the scan)
   enter/leave index that has just joined or left the window
   best       [l, r] of the best window so far, or null
   done       last step; `answer` is the return value */

export function* fixedSteps({ a, k }) {
  let window = a.slice(0, k).reduce((s, v) => s + v, 0);
  let bestSum = window, best = [0, k - 1];
  const snap = (r) => ({ l: r - k + 1, r, best, state: [['window sum', window], ['best', bestSum]] });
  yield { ...snap(k - 1), line: [2, 3], msg: `Add up the first ${plural(k, 'item')} directly: the sum is ${window}. It is the best so far because it is the only window seen.` };
  for (let r = k; r < a.length; r++) {
    const old = window;
    window += a[r] - a[r - k];
    yield { ...snap(r), enter: r, leave: r - k, line: 5, msg: `Slide right by one. a[${r}] = ${a[r]} enters and a[${r - k}] = ${a[r - k]} leaves: ${old} + ${paren(a[r])} − ${paren(a[r - k])} = ${window}. The items in between are not added again.` };
    const better = window > bestSum;
    if (better) { bestSum = window; best = [r - k + 1, r]; }
    yield { ...snap(r), line: 6, msg: better ? `${window} beats the old best, so best = ${window}.` : `${window} is not larger than ${bestSum}, so best stays ${bestSum}.` };
  }
  yield { ...snap(a.length - 1), line: 7, done: true, answer: bestSum, msg: `Every window of size ${k} has been seen. The largest sum is ${bestSum}, from a[${best[0]}..${best[1]}].` };
}

export function* longestSteps({ a, k }) {
  const counts = new Map(), n = a.length;
  let l = 0, bestLen = 0, best = null;
  const show = () => [...counts].map(([c, v]) => `${c}:${v}`).join('  ') || 'empty';
  const snap = (r) => ({ l, r, best, state: [['counts', show()], ['distinct', counts.size], ['best', bestLen], ['pointer moves', `${r + 1 + l} (at most ${2 * n})`]] });
  yield { ...snap(-1), line: [4, 5], msg: `The window starts empty. It may hold at most ${plural(k, 'distinct character')}.` };
  for (let r = 0; r < n; r++) {
    counts.set(a[r], (counts.get(a[r]) ?? 0) + 1);
    const valid = counts.size <= k;
    yield { ...snap(r), enter: r, line: valid ? 7 : [7, 8], msg: `“${a[r]}” enters. The window has ${plural(counts.size, 'distinct character')}${valid ? ', so it is valid.' : `, more than ${k}: it is invalid and must shrink from the left.`}` };
    while (counts.size > k) {
      const c = a[l], i = l, left = counts.get(c) - 1;
      if (left) counts.set(c, left); else counts.delete(c);
      l++;
      yield { ...snap(r), leave: i, line: [9, 12], msg: `“${c}” leaves from the left. ${left ? `Another “${c}” is still inside, so the window still has ${counts.size} distinct characters. Keep shrinking.` : `That was the last “${c}” in the window, so its count is deleted. The window has ${plural(counts.size, 'distinct character')} and is valid again.`}` };
    }
    const len = r - l + 1, better = len > bestLen;
    if (better) { bestLen = len; best = [l, r]; }
    yield { ...snap(r), line: 13, msg: `The longest valid window ending at r = ${r} has length ${len}. ${better ? `That is a new best.` : `The best stays ${bestLen}.`}` };
  }
  yield { ...snap(n - 1), line: 14, done: true, answer: bestLen, msg: `The longest valid window has length ${bestLen}: “${a.slice(best[0], best[1] + 1).join('')}”. r moved ${plural(n, 'time')} and l moved ${plural(l, 'time')}, so the work is O(n).` };
}

/** Brute force over all windows, used to show where the template goes wrong with negative items. */
function trueShortest(a, target) {
  let best = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = i, s = 0; j < a.length; j++) {
      s += a[j];
      if (s >= target && (!best || j - i + 1 < best)) best = j - i + 1;
    }
  }
  return best;
}

export function* shortestSteps({ a, target }) {
  const n = a.length;
  let l = 0, window = 0, bestLen = Infinity, best = null;
  const snap = (r) => ({ l, r, best, state: [['window sum', window], ['target', target], ['best', best ? bestLen : 'none'], ['pointer moves', `${r + 1 + l} (at most ${2 * n})`]] });
  const negatives = a.some((v) => v < 0);
  yield { ...snap(-1), line: [2, 3], msg: `The window starts empty and nothing has been recorded.${negatives ? ' This array has a negative item, so the template is not guaranteed to be right. Watch what it skips.' : ''}` };
  for (let r = 0; r < n; r++) {
    window += a[r];
    const valid = window >= target;
    yield { ...snap(r), enter: r, line: valid ? [5, 6] : 5, msg: `a[${r}] = ${a[r]} enters: the sum is ${window}. ${valid ? `That is at least ${target}, so the window is valid.` : `That is below ${target}, so the window has to grow.`}` };
    while (window >= target) {
      const len = r - l + 1, better = len < bestLen;
      if (better) { bestLen = len; best = [l, r]; }
      yield { ...snap(r), line: 7, msg: `Record the length before shrinking: ${len}. ${better ? 'That is a new best.' : `The best stays ${bestLen}.`}` };
      const i = l;
      window -= a[l];
      l++;
      yield { ...snap(r), leave: i, line: [8, 9], msg: `a[${i}] = ${a[i]} leaves: the sum is ${window}. ${window >= target ? 'The shorter window is still valid, so record again.' : `That is below ${target}, so stop shrinking.`}` };
    }
  }
  const answer = best ? bestLen : 0, truth = trueShortest(a, target);
  let msg = best
    ? `The shortest window with sum at least ${target} has length ${answer}: [${a.slice(best[0], best[1] + 1).join(', ')}].`
    : `No window reaches ${target}, so the function returns 0.`;
  if (answer !== truth) msg = `The template returns ${answer}, but checking every window gives ${truth}. With negative items, removing an item can raise the sum, so stopping at the first invalid window skips valid shorter ones.`;
  else if (negatives) msg += ' It is correct here, but with negative items that is luck, not a guarantee.';
  yield { ...snap(n - 1), line: 10, done: true, wrong: answer !== truth, answer, msg };
}

/** Array cells, l/r pointers under them, and a bar marking the best window so far. */
export function createWindowView(values) {
  const cells = values.map((v, i) => el('div', { class: 'cell', role: 'listitem' }, el('span', { class: 'v' }, String(v)), el('span', { class: 'i' }, String(i))));
  const ptrs = values.map(() => el('div', { class: 'ptr' }));
  const bar = el('div', { class: 'sw-best' }, el('span', {}, 'best so far'));
  const node = el('div', { class: 'bs-array sw-array', style: `--n:${values.length}` },
    el('div', { class: 'cells', role: 'list' }, cells),
    el('div', { class: 'ptrs', 'aria-hidden': 'true' }, ptrs),
    el('div', { class: 'ptrs sw-best-row', 'aria-hidden': 'true' }, bar));
  return {
    node,
    render(s) {
      const inside = (i) => i >= s.l && i <= s.r;
      const inBest = (i) => s.best !== null && i >= s.best[0] && i <= s.best[1];
      cells.forEach((c, i) => {
        c.classList.toggle('in', !s.done && inside(i));
        c.classList.toggle('mid', i === s.enter);
        c.classList.toggle('leaving', i === s.leave);
        c.classList.toggle('hit', Boolean(s.done && !s.wrong && inBest(i)));
        c.classList.toggle('out', s.done ? !inBest(i) : i < s.l && i !== s.leave);
        const where = i === s.leave ? ', just left the window' : inside(i) ? ', in the window' : '';
        c.setAttribute('aria-label', `index ${i}, value ${values[i]}${where}`);
      });
      ptrs.forEach((p, i) => {
        const names = s.done || s.r < 0 ? [] : [i === s.l && 'l', i === s.r && 'r'].filter(Boolean);
        p.textContent = names.join(' ');
        p.classList.toggle('show', names.length > 0);
      });
      bar.hidden = !s.best;
      bar.firstChild.textContent = s.done ? (s.wrong ? 'returned' : 'best') : 'best so far';
      if (s.best) bar.style.gridColumn = `${s.best[0] + 1} / ${s.best[1] + 2}`;
    },
  };
}

const view = ({ a }) => createWindowView(a);
const letters = (text) => {
  if (!/^[A-Za-z0-9]{1,12}$/.test(text)) throw new Error('Enter 1 to 12 letters or digits, with no spaces.');
  return [...text];
};

export const MODES = [
  {
    id: 'fixed', label: 'Fixed size', code: FIXED, steps: fixedSteps, view,
    fields: [
      { key: 'a', label: 'Array a', value: '2, 1, 5, 1, 3, 2', parse: parseInts() },
      { key: 'k', label: 'Size k', value: '3', short: true, parse: parseInt1('k', 1, 12) },
    ],
    validate: ({ a, k }) => (k > a.length ? `k can be at most ${a.length}, the length of the array.` : null),
    examples: [{ label: 'All negative', values: { a: '-3, -1, -2, -5', k: '2' } }, { label: 'k = 1', values: { a: '4, -1, 7, 2', k: '1' } }],
  },
  {
    id: 'longest', label: 'Longest valid', code: LONGEST, steps: longestSteps, view,
    fields: [
      { key: 'a', label: 'String a', value: 'eceba', parse: letters },
      { key: 'k', label: 'Distinct, at most k', value: '2', short: true, parse: parseInt1('k', 1, 12) },
    ],
    examples: [{ label: 'Many shrinks in one step', values: { a: 'aaaabbbc', k: '1' } }, { label: 'Never shrinks', values: { a: 'abcab', k: '3' } }],
  },
  {
    id: 'shortest', label: 'Shortest valid', code: SHORTEST, steps: shortestSteps, view,
    fields: [
      { key: 'a', label: 'Array a', value: '2, 3, 1, 2, 4, 3', parse: parseInts() },
      { key: 'target', label: 'Sum, at least', value: '7', short: true, parse: parseInt1('The target', 1, 999) },
    ],
    examples: [{ label: 'Negatives break it', values: { a: '1, -1, 5', target: '5' } }, { label: 'No answer', values: { a: '1, 1, 1', target: '5' } }],
  },
];

/** state: { mode?: 'fixed' | 'longest' | 'shortest' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Sliding window', modes: MODES, start: mode });
