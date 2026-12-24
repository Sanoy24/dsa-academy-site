// Sorting visualizer: selection, insertion, bubble, merge, quick and heap sort (chapters 27–33 listings).
// The step generators are pure algorithm logic; view() only draws a step.
import { el } from '../core/dom.js';
import { createPlayer, parseInts } from './player.js';

const SELECTION = `def selection_sort(a):
    n = len(a)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]
    return a`;

const INSERTION = `def insertion_sort(a):
    for i in range(1, len(a)):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a`;

const BUBBLE = `def bubble_sort(a):
    end = len(a) - 1
    while end > 0:
        last_swap = 0
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                last_swap = j
        end = last_swap
    return a`;

const MERGE = `def merge_sort(a):
    if len(a) <= 1:
        return a[:]
    mid = len(a) // 2
    return merge(merge_sort(a[:mid]), merge_sort(a[mid:]))

def merge(left, right):
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    out.extend(left[i:])
    out.extend(right[j:])
    return out`;

const QUICK = `def partition(a, lo, hi):
    r = random.randint(lo, hi)
    a[r], a[hi] = a[hi], a[r]
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i

def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo < hi:
        p = partition(a, lo, hi)
        quick_sort(a, lo, p - 1)
        quick_sort(a, p + 1, hi)
    return a`;

const HEAP = `def sift_down(a, i, end):
    while True:
        child = 2 * i + 1
        if child >= end:
            return
        if child + 1 < end and a[child + 1] > a[child]:
            child += 1
        if not a[child] > a[i]:
            return
        a[i], a[child] = a[child], a[i]
        i = child

def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(a, 0, end)
    return a`;

const range = (lo, hi) => Array.from({ length: Math.max(0, hi - lo) }, (_, k) => lo + k);
const list = (v) => `[${v.join(', ')}]`;

/* Extra step fields read by the view:
   a          the array after the step (a copy)
   look       indices being compared
   moved      indices just written
   final      indices that are in their final place
   span       [lo, hi] (inclusive) of the part being worked on, or null
   marks      { pointerName: index } */

/** Counters and snapshots shared by every algorithm. */
function tracer(input) {
  const a = [...input], final = new Set();
  const t = {
    a, final, comparisons: 0, writes: 0, span: null,
    swap(i, j) { [a[i], a[j]] = [a[j], a[i]]; t.writes += 2; },
    step(line, msg, extra = {}) {
      return {
        line, msg, a: [...a], final: new Set(final), span: t.span, ...extra,
        state: [['comparisons', t.comparisons], ['array writes', t.writes], ...(extra.state ?? [])],
      };
    },
    end(line, msg) {
      range(0, a.length).forEach((i) => final.add(i));
      t.span = null;
      return { ...t.step(line, msg), done: true, answer: [...a], comparisons: t.comparisons, writes: t.writes };
    },
  };
  return t;
}

export function* selectionSteps({ a: input }) {
  const t = tracer(input), { a } = t, n = a.length;
  yield t.step(2, `Sort ${list(a)} by repeatedly selecting the smallest remaining item.`);
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    yield t.step(4, `Position ${i} is next. Assume a[${i}] = ${a[i]} is the smallest of a[${i}:].`, { marks: { i, m } });
    for (let j = i + 1; j < n; j++) {
      t.comparisons++;
      const smaller = a[j] < a[m], old = a[m];
      if (smaller) m = j;
      yield t.step(smaller ? [6, 7] : 6, smaller ? `${a[j]} < ${old}, so the minimum is now at index ${j}.` : `${a[j]} is not smaller than ${old}. The minimum stays.`, { look: [j, m], marks: { i, j, m } });
    }
    const swapped = m !== i;
    if (swapped) t.swap(i, m);
    t.final.add(i);
    yield t.step(swapped ? [8, 9] : 8, swapped ? `Swap the minimum ${a[i]} into position ${i}. It never moves again.` : `${a[i]} is already at position ${i}, so no swap is needed.`, { moved: swapped ? [i, m] : [], marks: { i } });
  }
  yield t.end(10, 'Sorted. The last item is in place because every smaller one has been placed before it.');
}

export function* insertionSteps({ a: input }) {
  const t = tracer(input), { a } = t, n = a.length;
  yield t.step(2, `Sort ${list(a)} by growing a sorted prefix one item at a time.`);
  for (let i = 1; i < n; i++) {
    const x = a[i];
    let j = i - 1;
    t.span = [0, i];
    const held = () => [['x (held)', x]];
    yield t.step([3, 4], `Take x = ${x} out of index ${i}. The prefix before it is sorted.`, { marks: { j, i }, state: held() });
    for (;;) {
      if (j < 0) { yield t.step(5, 'j fell off the left end, so x is the smallest so far.', { state: held() }); break; }
      t.comparisons++;
      if (a[j] <= x) { yield t.step(5, `a[${j}] = ${a[j]} is not larger than ${x}, so the loop stops.`, { look: [j], marks: { j }, state: held() }); break; }
      a[j + 1] = a[j];
      t.writes++;
      j--;
      yield t.step([6, 7], `${a[j + 2]} > ${x}, so shift it right into index ${j + 2}. The copy left behind will be overwritten.`, { moved: [j + 2], marks: { j }, state: held() });
    }
    a[j + 1] = x;
    t.writes++;
    yield t.step(8, `Drop x = ${x} into index ${j + 1}. a[0..${i}] is sorted, though items may still move when later ones are inserted.`, { moved: [j + 1] });
  }
  yield t.end(9, 'Sorted.');
}

export function* bubbleSteps({ a: input }) {
  const t = tracer(input), { a } = t;
  let end = a.length - 1;
  yield t.step(2, `Sort ${list(a)} by swapping neighbours that are out of order.`);
  while (end > 0) {
    let last = 0;
    t.span = [0, end];
    yield t.step(4, `New pass over a[0..${end}].`);
    for (let j = 0; j < end; j++) {
      t.comparisons++;
      const marks = { j };
      if (a[j] > a[j + 1]) {
        t.swap(j, j + 1);
        last = j;
        yield t.step([7, 8], `${a[j + 1]} > ${a[j]}, so swap them. Remember j = ${j} as the last swap.`, { moved: [j, j + 1], marks });
      } else yield t.step(6, `${a[j]} and ${a[j + 1]} are in order.`, { look: [j, j + 1], marks });
    }
    range(last + 1, end + 1).forEach((i) => t.final.add(i));
    end = last;
    yield t.step(9, end ? `The last swap was at j = ${end}, so everything after index ${end} is final.` : 'No swap moved anything past index 1, so the whole array is final.');
  }
  yield t.end(10, 'Sorted.');
}

export function* mergeSteps({ a: input }) {
  const t = tracer(input), { a } = t;
  yield t.step(1, `Sort ${list(a)} by splitting it in half, sorting each half, then merging. The figure writes each merged item back into the range it came from.`);
  function* sort(lo, hi) {
    if (hi - lo <= 1) return;
    const mid = lo + Math.floor((hi - lo) / 2);
    t.span = [lo, hi - 1];
    yield t.step([4, 5], `Split ${list(a.slice(lo, hi))} into ${list(a.slice(lo, mid))} and ${list(a.slice(mid, hi))}. Sort the left half first.`);
    yield* sort(lo, mid);
    yield* sort(mid, hi);
    const left = a.slice(lo, mid), right = a.slice(mid, hi);
    let i = 0, j = 0, k = lo;
    t.span = [lo, hi - 1];
    const show = () => [['left', list(left.slice(i))], ['right', list(right.slice(j))]];
    yield t.step(8, `Both halves are sorted. Merge ${list(left)} with ${list(right)}.`, { state: show() });
    while (i < left.length && j < right.length) {
      t.comparisons++;
      const fromLeft = left[i] <= right[j], l = left[i], r = right[j];
      a[k] = fromLeft ? left[i++] : right[j++];
      t.writes++;
      if (hi - lo === input.length) t.final.add(k);
      yield t.step(fromLeft ? [10, 12] : [14, 15], fromLeft ? `${l} <= ${r}, so take ${l} from the left.` : `${r} < ${l}, so take ${r} from the right.`, { moved: [k], state: show() });
      k++;
    }
    const rest = [...left.slice(i), ...right.slice(j)];
    const moved = rest.map((v, x) => { a[k + x] = v; t.writes++; if (hi - lo === input.length) t.final.add(k + x); return k + x; });
    i = left.length; j = right.length;
    yield t.step([16, 17], `One side is used up. Append the rest, ${list(rest)}, without comparing.`, { moved, state: show() });
  }
  yield* sort(0, a.length);
  yield t.end(a.length > 1 ? 18 : 3, 'Sorted.');
}

export function* quickSteps({ a: input }, random = Math.random) {
  const t = tracer(input), { a } = t;
  yield t.step(12, `Sort ${list(a)} by partitioning around a random pivot. A different run may pick different pivots.`);
  function* sort(lo, hi) {
    if (lo >= hi) {
      if (lo === hi) { t.final.add(lo); t.span = [lo, hi]; yield t.step(15, `A range of one item, ${a[lo]}, is already sorted.`); }
      return;
    }
    t.span = [lo, hi];
    const r = lo + Math.floor(random() * (hi - lo + 1));
    const chosen = a[r];
    t.swap(r, hi);
    const pivot = a[hi];
    let i = lo;
    const state = [['pivot', pivot]];
    yield t.step([2, 4], `Partition a[${lo}..${hi}]. Pick ${chosen} (index ${r}) as the pivot and park it at the end.`, { moved: [r, hi], marks: { i, pivot: hi }, state });
    for (let j = lo; j < hi; j++) {
      t.comparisons++;
      if (a[j] < pivot) {
        const v = a[j];
        t.swap(i, j);
        yield t.step([7, 8], `${v} < ${pivot}: swap it to index ${i}, the end of the “smaller” block, and advance i.`, { moved: [i, j], marks: { i: i + 1, j, pivot: hi }, state });
        i++;
      } else yield t.step(6, `${a[j]} is not smaller than ${pivot}. Leave it in the “not smaller” block.`, { look: [j], marks: { i, j, pivot: hi }, state });
    }
    t.swap(i, hi);
    t.final.add(i);
    yield t.step(9, `Put the pivot ${pivot} at index ${i}. Smaller items are on its left, the rest on its right: it is final.`, { moved: [i, hi], marks: { i }, state });
    yield* sort(lo, i - 1);
    yield* sort(i + 1, hi);
  }
  yield* sort(0, a.length - 1);
  yield t.end(19, 'Sorted.');
}

export function* heapSteps({ a: input }) {
  const t = tracer(input), { a } = t, n = a.length;
  yield t.step(14, `Sort ${list(a)}: build a max-heap inside the array, then move the maximum to the end repeatedly. The children of index i are 2i + 1 and 2i + 2.`);
  function* sift(i, end) {
    for (;;) {
      let c = 2 * i + 1;
      if (c >= end) { yield t.step([4, 5], `Index ${i} has no child inside the heap, so ${a[i]} stops here.`, { marks: { i } }); return; }
      if (c + 1 < end) { t.comparisons++; if (a[c + 1] > a[c]) c++; }
      t.comparisons++;
      if (!(a[c] > a[i])) { yield t.step([8, 9], `The larger child ${a[c]} does not beat ${a[i]}: the heap property holds here.`, { look: [i, c], marks: { i, child: c } }); return; }
      t.swap(i, c);
      yield t.step([10, 11], `The larger child ${a[i]} beats ${a[c]}: swap them and follow ${a[c]} down.`, { moved: [i, c], marks: { i: c } });
      i = c;
    }
  }
  t.span = [0, n - 1];
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    yield t.step([15, 16], `Build phase: sift down index ${i} (${a[i]}). Both subtrees below it are already heaps.`, { marks: { i } });
    yield* sift(i, n);
  }
  for (let end = n - 1; end > 0; end--) {
    t.swap(0, end);
    t.final.add(end);
    t.span = [0, end - 1];
    yield t.step(18, `The maximum, ${a[end]}, is at the root. Swap it to index ${end}, its final place; the heap shrinks by one.`, { moved: [0, end] });
    yield* sift(0, end);
  }
  yield t.end(20, 'Sorted.');
}

export const ALGORITHMS = [
  ['selection', 'Selection', SELECTION, selectionSteps],
  ['insertion', 'Insertion', INSERTION, insertionSteps],
  ['bubble', 'Bubble', BUBBLE, bubbleSteps],
  ['merge', 'Merge', MERGE, mergeSteps],
  ['quick', 'Quick', QUICK, quickSteps],
  ['heap', 'Heap', HEAP, heapSteps],
];

/** The run of one algorithm, with the other algorithms' comparison counts on its last step. */
function* compared(fn, input) {
  const steps = [...fn(input)];
  const counts = ALGORITHMS.map(([, name, , other]) => `${name} ${(other === fn ? steps : [...other(input)]).at(-1).comparisons}`);
  steps.at(-1).msg += ` Comparisons on this same input: ${counts.join(', ')}. A small input does not show growth rates.`;
  yield* steps;
}

function view({ a }) {
  const cells = a.map((_, i) => el('div', { class: 'cell', role: 'listitem' }, el('span', { class: 'v' }), el('span', { class: 'i' }, String(i))));
  const ptrs = a.map(() => el('div', { class: 'ptr' }));
  const node = el('div', { class: 'bs-array sw-array', style: `--n:${a.length}` },
    el('div', { class: 'cells', role: 'list' }, cells),
    el('div', { class: 'ptrs', 'aria-hidden': 'true' }, ptrs));
  return {
    node,
    render(s) {
      const names = Object.entries(s.marks ?? {});
      cells.forEach((c, i) => {
        const final = s.final.has(i), moved = Boolean(s.moved?.includes(i)), look = Boolean(s.look?.includes(i));
        c.firstChild.textContent = String(s.a[i]);
        c.classList.toggle('mid', moved);
        c.classList.toggle('in', look);
        c.classList.toggle('hit', final && !moved && !look);
        c.classList.toggle('out', Boolean(s.span && !final && !moved && (i < s.span[0] || i > s.span[1])));
        c.setAttribute('aria-label', `index ${i}, value ${s.a[i]}${final ? ', final' : ''}${moved ? ', just written' : ''}${look ? ', being compared' : ''}`);
      });
      ptrs.forEach((p, i) => {
        const here = names.filter(([, at]) => at === i).map(([k]) => k);
        p.textContent = here.join(' ');
        p.classList.toggle('show', here.length > 0);
      });
    },
  };
}

export const MODES = ALGORITHMS.map(([id, label, code, fn]) => ({
  id, label, code, view,
  steps: (input) => compared(fn, input),
  fields: [{ key: 'a', label: 'Array a', value: '5, 2, 4, 7, 1, 3, 2, 6', parse: parseInts({ minLen: 2, maxLen: 10 }) }],
  examples: [
    { label: 'Already sorted', values: { a: '1, 2, 3, 4, 5, 6' } },
    { label: 'Reversed', values: { a: '6, 5, 4, 3, 2, 1' } },
    { label: 'All equal', values: { a: '3, 3, 3, 3, 3' } },
    { label: 'Small item at the end', values: { a: '2, 3, 4, 5, 6, 1' } },
  ],
}));

/** state: { mode?: 'selection' | 'insertion' | 'bubble' | 'merge' | 'quick' | 'heap' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Sorting', modes: MODES, start: mode });
