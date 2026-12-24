// Stack and queue visualizer: valid brackets (stacks chapter), queue from two stacks
// (queues-and-deques), next greater element (monotonic-stack), window maximum (monotonic-queue).
// The code is the chapters' own listings. Every mode counts pushes and pops as it runs, because
// that running total is the O(n) argument. Step generators are pure; view() only draws a step.
import { el } from '../core/dom.js';
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const BRACKETS = `PAIRS = {")": "(", "]": "[", "}": "{"}

def is_balanced(s):
    stack = []
    for c in s:
        if c in "([{":
            stack.append(c)
        elif c in PAIRS:
            if not stack or stack[-1] != PAIRS[c]:
                return False            # nothing open, or the wrong type
            stack.pop()
    return not stack                    # anything still open is unbalanced`;

const TWO_STACKS = `class TwoStackQueue:
    def __init__(self):
        self._inbox = []               # newest on top
        self._outbox = []              # oldest on top

    def enqueue(self, x):
        self._inbox.append(x)

    def dequeue(self):
        if not self._outbox:
            if not self._inbox:
                raise IndexError("dequeue from empty queue")
            while self._inbox:         # reverse inbox into outbox
                self._outbox.append(self._inbox.pop())
        return self._outbox.pop()`;

const NEXT_GREATER = `def next_greater(a):
    """ans[i] = the first value to the right of a[i] that is strictly larger, or -1."""
    ans = [-1] * len(a)
    stack = []                     # indices still waiting; their values never increase upward
    for i, x in enumerate(a):
        while stack and a[stack[-1]] < x:
            ans[stack.pop()] = x   # x is the first larger value after that index
        stack.append(i)            # i waits for its own answer
    return ans                     # indices left on the stack keep -1`;

const WINDOW_MAX = `from collections import deque

def max_sliding_window(nums, k):
    """Maximum of every window of k consecutive items, left to right (1 <= k <= len(nums))."""
    dq = deque()                   # indices; their values strictly decrease from front to back
    out = []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()               # dominated: x is newer and at least as large
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()           # the front index has left the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out`;

const PAIRS = { ')': '(', ']': '[', '}': '{' };
const list = (a) => `[${a.join(', ')}]`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : word.endsWith('sh') ? 'es' : 's'}`;

/* ── Step generators ── */

export function* bracketSteps({ s }) {
  const stack = [];
  let pushes = 0, pops = 0;
  const snap = (i) => ({ i, stack: [...stack], pushes, pops, state: [['pushes', pushes], ['pops', pops], ['pushes + pops', `${pushes + pops} of at most ${s.length}`]] });
  yield { ...snap(null), line: 4, msg: 'The stack will hold the brackets that are open and not yet closed. It starts empty.' };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ('([{'.includes(c)) {
      stack.push(c); pushes++;
      yield { ...snap(i), line: [6, 7], msg: `${c} opens a bracket: push it. The next closer must match the top.` };
    } else if (c in PAIRS) {
      if (stack.at(-1) !== PAIRS[c]) {
        const why = stack.length ? `the most recent open bracket is ${stack.at(-1)}` : 'nothing is open';
        yield { ...snap(i), line: [9, 10], done: true, answer: false, msg: `${c} needs ${PAIRS[c]} on top, but ${why}. Return False at once; the rest of the string cannot repair this.` };
        return;
      }
      stack.pop(); pops++;
      yield { ...snap(i), line: [9, 11], msg: `${c} matches the ${PAIRS[c]} on top: pop it. That bracket pair is finished.` };
    } else {
      yield { ...snap(i), line: 8, msg: `${c} is not a bracket, so it is skipped.` };
    }
  }
  const ok = !stack.length;
  yield { ...snap(null), line: 12, done: true, answer: ok, msg: `${ok ? 'The stack is empty, so every bracket was closed in order: return True.' : `${plural(stack.length, 'bracket')} still open: return False.`} Each character was pushed at most once and popped at most once: O(n).` };
}

/** "enqueue 1, enqueue 2, dequeue" → [{ op: 'enqueue', x: 1 }, …] */
export function parseQueueOps(text) {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length || parts.length > 14) throw new Error('Enter 1 to 14 operations, separated by commas.');
  let size = 0;
  return parts.map((p) => {
    const m = /^(?:(enqueue)\s+(-?\d{1,2})|(dequeue))$/i.exec(p);
    if (!m) throw new Error(`“${p}” is not an operation. Write enqueue 5 or dequeue; numbers from −99 to 99.`);
    if (m[1]) { size++; return { op: 'enqueue', x: Number(m[2]) }; }
    if (!size--) throw new Error('That dequeues from an empty queue, which raises IndexError. Enqueue something first.');
    return { op: 'dequeue' };
  });
}

export function* twoStackSteps({ ops }) {
  const inbox = [], outbox = [], out = [];
  let pushes = 0, pops = 0, added = 0;
  const snap = (at) => ({ at, inbox: [...inbox], outbox: [...outbox], out: [...out], pushes, pops, added,
    state: [['pushes', pushes], ['pops', pops], ['pushes + pops', `${pushes + pops} of at most ${4 * added}`], ['values enqueued', added]] });
  yield { ...snap(null), line: [3, 4], msg: 'Two empty stacks. New values go on inbox; values leave from outbox.' };
  for (const [j, { op, x }] of ops.entries()) {
    if (op === 'enqueue') {
      inbox.push(x); pushes++; added++;
      yield { ...snap(j), line: 7, msg: `enqueue(${x}): one push onto inbox.` };
      continue;
    }
    if (!outbox.length) {
      yield { ...snap(j), line: [10, 13], msg: `dequeue(): outbox is empty, so move all ${plural(inbox.length, 'value')} across. Popping one stack onto another reverses the order.` };
      while (inbox.length) {
        const v = inbox.pop(); pops++;
        outbox.push(v); pushes++;
        yield { ...snap(j), line: 14, msg: `Move ${v}: one pop from inbox, one push onto outbox. ${v} never goes back.` };
      }
    }
    const v = outbox.pop(); pops++;
    out.push(v);
    yield { ...snap(j), line: 15, msg: `dequeue() returns ${v}, the oldest value: it was on top of outbox.` };
  }
  yield { ...snap(null), line: 15, done: true, answer: [...out], msg: `Dequeued ${list(out)}, in arrival order. A value is pushed at most twice and popped at most twice in its life, so ${plural(ops.length, 'operation')} cost at most ${4 * added} stack steps: amortized O(1) each.` };
}

export function* nextGreaterSteps({ a }) {
  const ans = a.map(() => -1), stack = [];
  let pushes = 0, pops = 0;
  const snap = (i, wrote = null) => ({ i, stack: [...stack], ans: [...ans], wrote, pushes, pops,
    state: [['pushes', pushes], ['pops', pops], ['pushes + pops', `${pushes + pops} of at most ${2 * a.length}`]] });
  yield { ...snap(null), line: [3, 4], msg: 'Every answer starts as −1. The stack will hold the indices still waiting for a larger value.' };
  for (const [i, x] of a.entries()) {
    const top = () => stack.at(-1);
    yield { ...snap(i), line: [5, 6], msg: !stack.length ? `Read a[${i}] = ${x}. Nobody is waiting.`
      : a[top()] < x ? `Read a[${i}] = ${x}. It is larger than a[${top()}] = ${a[top()]} on top, so that wait is over.`
        : `Read a[${i}] = ${x}. It is not larger than a[${top()}] = ${a[top()]} on top, so it answers nobody: the values below are at least as large.` };
    while (stack.length && a[top()] < x) {
      const j = stack.pop(); pops++;
      ans[j] = x;
      yield { ...snap(i, j), line: [6, 7], msg: `Pop index ${j}: ${x} is the first larger value after ${a[j]}, so ans[${j}] = ${x}. Index ${j} never returns to the stack.` };
    }
    stack.push(i); pushes++;
    yield { ...snap(i), line: 8, msg: `Push index ${i}. The values on the stack still never increase upward.` };
  }
  yield { ...snap(null), line: 9, done: true, answer: [...ans], msg: `Return ${list(ans)}. There were ${plural(pushes, 'push')} and ${plural(pops, 'pop')}: a pass through the while loop costs one pop, so all passes together are at most ${a.length}. O(n), although one step can pop many.` };
}

export function* windowMaxSteps({ a, k }) {
  const dq = [], out = [];
  let pushes = 0, back = 0, front = 0;
  const snap = (i) => ({ i, k, dq: [...dq], out: [...out], pushes, back, front,
    state: [['pushes', pushes], ['back pops', back], ['front pops', front], ['total', `${pushes + back + front} of at most ${2 * a.length}`]] });
  yield { ...snap(null), line: [5, 6], msg: `The deque will hold the indices that can still be the maximum of a window of ${k}.` };
  for (const [i, x] of a.entries()) {
    yield { ...snap(i), line: 7, msg: `Read nums[${i}] = ${x}.` };
    while (dq.length && a[dq.at(-1)] <= x) {
      const j = dq.pop(); back++;
      yield { ...snap(i), line: [8, 9], msg: `Pop index ${j} from the back: ${a[j]} ≤ ${x}, and ${x} stays in every future window longer. ${a[j]} can never be a maximum again.` };
    }
    dq.push(i); pushes++;
    yield { ...snap(i), line: 10, msg: `Push index ${i} at the back. The values still strictly decrease from front to back.` };
    if (dq[0] <= i - k) {
      const j = dq.shift(); front++;
      yield { ...snap(i), line: [11, 12], msg: `Index ${j} at the front is outside the window ${i - k + 1} to ${i}: pop it from the front.` };
    }
    if (i >= k - 1) {
      out.push(a[dq[0]]);
      yield { ...snap(i), line: [13, 14], msg: `The window ${i - k + 1} to ${i} is complete. Its maximum is at the front: ${a[dq[0]]}.` };
    }
  }
  yield { ...snap(null), line: 15, done: true, answer: [...out], msg: `Return ${list(out)}. Each index was pushed once and popped at most once, from one end or the other: O(n) for any k.` };
}

/* ── Views ── */

const part = (label, node) => el('div', { class: 'sq-part' }, el('span', { class: 'sq-label' }, label), node);
const cells = (values, opts = {}) => (values.length
  ? renderDiagram({ kind: 'array', values, ...opts })
  : el('div', { class: 'dg-empty' }, 'empty'));
const stackOf = (values) => renderDiagram({ kind: 'stack', values });

function frame(draw) {
  return () => {
    const node = el('div', { class: 'sq-figure' });
    return { node, render: (s) => node.replaceChildren(...draw(s)) };
  };
}
const viewOf = (draw) => (input) => frame((s) => draw(s, input))();

const bracketView = viewOf((s, { s: text }) => [
  part('s', cells([...text], s.i === null ? {} : { highlight: [s.i], pointers: { c: s.i } })),
  part('stack', stackOf(s.stack)),
]);

const twoStackView = viewOf((s, { ops }) => [
  part('operations', cells(ops.map((o) => (o.op === 'enqueue' ? `+${o.x}` : 'deq')), s.at === null ? {} : { highlight: [s.at] })),
  el('div', { class: 'sq-pair' }, part('inbox', stackOf(s.inbox)), part('outbox', stackOf(s.outbox))),
  part('returned so far', cells(s.out)),
]);

const entries = (idx, a) => idx.map((j) => `a[${j}]=${a[j]}`);

const nextGreaterView = viewOf((s, { a }) => [
  part('a', cells(a, s.i === null ? {} : { highlight: [s.i], pointers: { i: s.i } })),
  part('stack of waiting indices', stackOf(entries(s.stack, a))),
  part('ans', cells(s.ans, { highlight: s.wrote === null ? [] : [s.wrote] })),
]);

const windowView = viewOf((s, { a }) => {
  const lo = s.i === null ? 0 : Math.max(0, s.i - s.k + 1);
  const win = s.i === null ? {} : { highlight: Array.from({ length: s.i - lo + 1 }, (_, j) => lo + j), pointers: s.i === lo ? { i: s.i } : { l: lo, i: s.i } };
  return [
    part('nums (window highlighted)', cells(a, win)),
    part('deque of candidate indices', renderDiagram({ kind: 'queue', values: entries(s.dq, a) })),
    part('out', cells(s.out)),
  ];
});

/* ── Modes ── */

const bracketText = (text) => {
  const s = text.replace(/[\s"']/g, '');
  if (!s || s.length > 16) throw new Error('Enter 1 to 16 characters, such as {[()]}.');
  return s;
};
const ints = parseInts({ maxLen: 12 });

export const MODES = [
  {
    id: 'brackets', label: 'Valid brackets', code: BRACKETS, steps: bracketSteps, view: bracketView,
    fields: [{ key: 's', label: 'String s', value: '{[()()]}', parse: bracketText }],
    examples: [{ label: 'Wrong order', values: { s: '([)]' } }, { label: 'Left open', values: { s: '(()' } }, { label: 'Closer first', values: { s: ')(' } }],
  },
  {
    id: 'two-stacks', label: 'Queue from two stacks', code: TWO_STACKS, steps: twoStackSteps, view: twoStackView,
    fields: [{ key: 'ops', label: 'Operations', value: 'enqueue 1, enqueue 2, enqueue 3, dequeue, enqueue 4, dequeue, dequeue, dequeue', parse: parseQueueOps }],
    examples: [{ label: 'Alternating', values: { ops: 'enqueue 1, dequeue, enqueue 2, dequeue' } }, { label: 'One big transfer', values: { ops: 'enqueue 1, enqueue 2, enqueue 3, enqueue 4, enqueue 5, dequeue, dequeue' } }],
  },
  {
    id: 'next-greater', label: 'Next greater element', code: NEXT_GREATER, steps: nextGreaterSteps, view: nextGreaterView,
    fields: [{ key: 'a', label: 'Array a', value: '2, 1, 2, 4, 3', parse: ints }],
    examples: [{ label: 'One step pops many', values: { a: '3, 2, 1, 4' } }, { label: 'Never pops', values: { a: '5, 4, 3, 2, 1' } }, { label: 'Equal values', values: { a: '2, 2, 2, 3' } }],
  },
  {
    id: 'window-max', label: 'Window maximum', code: WINDOW_MAX, steps: windowMaxSteps, view: windowView,
    fields: [
      { key: 'a', label: 'Array nums', value: '1, 3, -1, -3, 5, 3, 6, 7', parse: ints },
      { key: 'k', label: 'Window k', value: '3', short: true, parse: parseInt1('k', 1, 12) },
    ],
    validate: ({ a, k }) => (k > a.length ? `k must be at most the number of items, ${a.length}.` : null),
    examples: [{ label: 'Decreasing', values: { a: '9, 8, 7, 6, 5', k: '2' } }, { label: 'Equal values', values: { a: '5, 5, 5, 5', k: '2' } }],
  },
];

/** state: { mode?: 'brackets' | 'two-stacks' | 'next-greater' | 'window-max' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Stack and queue', modes: MODES, start: mode });
