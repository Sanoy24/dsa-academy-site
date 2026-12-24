// Binary min-heap visualizer: push, pop, bottom-up heapify (chapter 26, listing 2).
// The step generators are pure algorithm logic; view() only draws a step.
import { el } from '../core/dom.js';
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const SIFT_UP = `def push(a, x):
    a.append(x)
    i = len(a) - 1
    while i > 0:
        parent = (i - 1) // 2
        if a[i] >= a[parent]:
            break
        a[i], a[parent] = a[parent], a[i]
        i = parent`;

const DOWN_BODY = `def sift_down(a, i):
    n = len(a)
    while True:
        smallest = i
        left, right = 2 * i + 1, 2 * i + 2
        if left < n and a[left] < a[smallest]:
            smallest = left
        if right < n and a[right] < a[smallest]:
            smallest = right
        if smallest == i:
            return
        a[i], a[smallest] = a[smallest], a[i]
        i = smallest`;

const POP = `${DOWN_BODY}

def pop(a):
    last = a.pop()
    if not a:
        return last
    top, a[0] = a[0], last
    sift_down(a, 0)
    return top`;

const HEAPIFY = `${DOWN_BODY}

def heapify(a):
    for i in range(len(a) // 2 - 1, -1, -1):
        sift_down(a, i)`;

export const isHeap = (a) => a.every((v, i) => i === 0 || a[(i - 1) >> 1] <= v);
const list = (a) => `[${a.join(', ')}]`;

/* Extra step fields read by the view: a (heap copy), at (index being moved), with (indices compared) */
function snapper(a, extra = () => []) {
  let swaps = 0, compares = 0;
  return {
    swap(i, j) { [a[i], a[j]] = [a[j], a[i]]; swaps++; },
    less(i, j) { compares++; return a[i] < a[j]; },
    snap: (at = null, others = []) => ({ a: [...a], at, with: others, state: [...extra(), ['size', a.length], ['comparisons', compares], ['swaps', swaps]] }),
  };
}

export function* pushSteps({ a: input, x }) {
  const a = [...input], h = snapper(a);
  yield { ...h.snap(), line: 1, msg: `This array is already a min-heap. We push ${x}.` };
  a.push(x);
  let i = a.length - 1;
  yield { ...h.snap(i), line: [2, 3], msg: `Append ${x} in the next free slot, index ${i}. The tree stays complete; only the path from here to the root can now break the heap property.` };
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (!h.less(i, p)) {
      yield { ...h.snap(i, [p]), line: [6, 7], msg: `${a[i]} is not smaller than its parent ${a[p]} (index ${p}), so it is in the right place.` };
      break;
    }
    const child = a[i], parent = a[p];
    h.swap(i, p);
    yield { ...h.snap(p, [i]), line: [8, 9], msg: `${child} is smaller than its parent ${parent}: swap them. ${child} moves up to index ${p}.` };
    i = p;
  }
  yield { ...h.snap(i), line: i > 0 ? 7 : 4, done: true, answer: [...a], msg: `The heap property holds again: ${list(a)}. The work is at most one swap per level, O(log n).` };
}

function* siftDown(a, h, i, L) {
  for (;;) {
    let small = i;
    const kids = [2 * i + 1, 2 * i + 2].filter((k) => k < a.length);
    for (const k of kids) if (h.less(k, small)) small = k;
    if (small === i) {
      yield { ...h.snap(i, kids), line: [L + 9, L + 10], msg: kids.length ? `${a[i]} is not larger than ${kids.length > 1 ? 'either child' : 'its child'}, so it stops at index ${i}.` : `Index ${i} is a leaf, so ${a[i]} stops here.` };
      return;
    }
    const moving = a[i], up = a[small];
    h.swap(i, small);
    yield { ...h.snap(small, [i]), line: [L + 11, L + 12], msg: `The smallest of ${moving} and its ${kids.length > 1 ? 'children' : 'child'} is ${up}. Swap, so ${moving} sinks to index ${small}.` };
    i = small;
  }
}

export function* popSteps({ a: input }) {
  const a = [...input];
  let top = null;
  const h = snapper(a, () => (top === null ? [] : [['top (to return)', top]]));
  yield { ...h.snap(0), line: 15, msg: `The minimum is at the root: ${a[0]}. Removing index 0 directly would leave a hole, so we remove the last slot instead.` };
  const last = a.pop();
  if (!a.length) {
    yield { ...h.snap(), line: [16, 18], done: true, answer: last, result: [], msg: `There was only one item, so it is the minimum. Return ${last}; the heap is empty.` };
    return;
  }
  yield { ...h.snap(), line: 16, msg: `Remove the last item, ${last}. The tree is still complete.` };
  top = a[0];
  a[0] = last;
  yield { ...h.snap(0), line: 19, msg: `Remember ${top} to return it, and put ${last} at the root. Both subtrees are still heaps; only the root may be too large.` };
  yield* siftDown(a, h, 0, 1);
  yield { ...h.snap(), line: 21, done: true, answer: top, result: [...a], msg: `Return ${top}. The remaining heap is ${list(a)}. Sift-down follows one path, so pop is O(log n).` };
}

export function* heapifySteps({ a: input }) {
  const a = [...input], h = snapper(a), start = (a.length >> 1) - 1;
  yield { ...h.snap(), line: 16, msg: start < 0 ? 'One item is already a heap.' : `Indices ${start + 1} to ${a.length - 1} are leaves, and a leaf is already a heap. Start at the last parent, index ${start}, and work back to the root.` };
  for (let i = start; i >= 0; i--) {
    yield { ...h.snap(i), line: [16, 17], msg: `Sift down index ${i} (value ${a[i]}). Its subtrees are already heaps.` };
    yield* siftDown(a, h, i, 1);
  }
  yield { ...h.snap(), line: [15, 17], done: true, answer: [...a], msg: `Every subtree is a heap, so the whole array is: ${list(a)}. Most nodes are near the bottom and sink only a level or two, so the total is O(n).` };
}

function view() {
  const node = el('div', { class: 'gs-figure' });
  return {
    node,
    render(s) {
      if (!s.a.length) { node.replaceChildren(el('div', { class: 'dg-empty' }, 'empty heap')); return; }
      const nodes = s.a.map((v, i) => ({ id: `i${i}`, label: String(v), children: [2 * i + 1, 2 * i + 2].filter((k) => k < s.a.length).map((k) => `i${k}`) }));
      const highlight = s.at === null ? [] : [`i${s.at}`];
      const pointers = s.at === null ? undefined : { i: s.at };
      node.replaceChildren(
        renderDiagram({ kind: 'tree', root: 'i0', nodes, highlight }),
        renderDiagram({ kind: 'array', values: s.a, highlight: [s.at, ...s.with].filter((i) => i !== null && i < s.a.length), pointers }));
    },
  };
}

const items = parseInts({ maxLen: 15 });
const heapInput = (text) => {
  const a = items(text);
  if (!isHeap(a)) throw new Error('That array is not a min-heap: some item is smaller than its parent. Try the Heapify tab first.');
  return a;
};
const field = (parse, value) => ({ key: 'a', label: parse === heapInput ? 'Min-heap a' : 'Array a', value, parse });

export const MODES = [
  {
    id: 'push', label: 'Push', code: SIFT_UP, steps: pushSteps, view,
    fields: [field(heapInput, '2, 4, 3, 7, 8, 5, 6, 9'), { key: 'x', label: 'Push x', value: '1', short: true, parse: parseInt1('x', -99, 99) }],
    validate: ({ a }) => (a.length > 14 ? 'Use at most 14 items, so that the new one fits.' : null),
    examples: [{ label: 'Stays at the bottom', values: { a: '1, 3, 2, 7, 4', x: '9' } }, { label: 'Equal keys', values: { a: '2, 2, 3', x: '2' } }],
  },
  {
    id: 'pop', label: 'Pop', code: POP, steps: popSteps, view,
    fields: [field(heapInput, '1, 3, 2, 7, 4, 5, 6')],
    examples: [{ label: 'One item', values: { a: '5' } }, { label: 'Two items', values: { a: '1, 2' } }],
  },
  {
    id: 'heapify', label: 'Heapify', code: HEAPIFY, steps: heapifySteps, view,
    fields: [field(items, '9, 8, 7, 6, 5, 4, 3, 2, 1')],
    examples: [{ label: 'Already a heap', values: { a: '1, 3, 2, 7, 4, 5, 6' } }, { label: 'Random', values: { a: '5, 1, 9, 3, 7, 2, 8' } }],
  },
];

/** state: { mode?: 'push' | 'pop' | 'heapify' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Binary heap', modes: MODES, start: mode });
