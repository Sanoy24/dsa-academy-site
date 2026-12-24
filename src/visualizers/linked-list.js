// Linked-list visualizer: reverse, remove with a dummy, middle, cycle start (chapters 13 and 39).
// The step generators are pure algorithm logic; view() only draws a step. Nodes keep their
// positions; only the arrows change, so pointer surgery is visible as arrows turning round.
import { el, svg } from '../core/dom.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const REVERSE = `def reverse(head):
    prev, cur = None, head
    while cur is not None:
        nxt = cur.next          # save before overwriting
        cur.next = prev
        prev = cur
        cur = nxt
    return prev`;

const REMOVE = `def remove_all(head, val):
    dummy = ListNode(0, head)
    prev = dummy
    while prev.next is not None:
        if prev.next.val == val:
            prev.next = prev.next.next
        else:
            prev = prev.next
    return dummy.next`;

const MIDDLE = `def middle_second(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`;

const CYCLE = `def cycle_info(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next          # one step
        fast = fast.next.next     # two steps
        if slow is fast:
            break
    else:
        return None, 0            # fast fell off the end
    start = head
    while start is not slow:      # both now take one step
        start = start.next
        slow = slow.next
    length, node = 1, start.next
    while node is not start:
        length, node = length + 1, node.next
    return start, length`;

/* Extra step fields read by the view:
   next      next[i] = index of the node that node i points to, or null for None
   ptrs      pointer name → node index, or null for None
   hl        node being worked on
   gone      Set of unlinked nodes
   found     Set of nodes that form the answer */

const chain = (n, pos = -1) => Array.from({ length: n }, (_, i) => (i < n - 1 ? i + 1 : pos >= 0 ? pos : null));

/** Values met from node i, following next. Stops at None (the list must have no cycle). */
function walk(next, values, i) {
  const out = [];
  for (; i !== null; i = next[i]) out.push(values[i]);
  return out;
}
const arrowList = (vals) => (vals.length ? `${vals.join(' → ')} → None` : 'None');

export function* reverseSteps({ a }) {
  const next = chain(a.length);
  let prev = null, cur = 0, nxt;
  const name = (i) => (i === null ? 'None' : `node ${a[i]}`);
  const snap = () => ({
    next: [...next], ptrs: { prev, cur, ...(nxt === undefined ? {} : { nxt }) },
    state: [['reversed (from prev)', arrowList(walk(next, a, prev))], ['untouched (from cur)', cur === null ? 'None' : cur === prev ? '—' : arrowList(walk(next, a, cur))]],
  });
  yield { ...snap(), line: 2, msg: 'Nothing is reversed yet: prev is None and cur is the head.' };
  while (cur !== null) {
    nxt = next[cur];
    yield { ...snap(), hl: cur, line: 4, msg: `Save cur.next (${name(nxt)}) in nxt. The next line overwrites that reference, and without this copy the rest of the list would be lost.` };
    next[cur] = prev;
    yield { ...snap(), hl: cur, line: 5, state: [['reversed (from cur)', arrowList(walk(next, a, cur))], ['untouched (from nxt)', arrowList(walk(next, a, nxt))]], msg: `Turn the arrow of node ${a[cur]} round: it now points to ${name(prev)}.` };
    prev = cur;
    cur = nxt;
    yield { ...snap(), line: [6, 7], msg: `Move both pointers one node along. ${cur === null ? 'cur is None, so every arrow has been turned.' : 'Every node before cur is reversed.'}` };
  }
  const answer = walk(next, a, prev);
  yield { ...snap(), line: 8, done: true, answer, found: new Set([prev]), msg: `Return prev, the new head. The list is now ${arrowList(answer)}, using O(1) extra space.` };
}

export function* removeSteps({ a, val }) {
  const values = ['D', ...a], next = chain(values.length), gone = new Set();
  let prev = 0;
  const rest = () => walk(next, values, next[0]);
  const snap = () => ({ next: [...next], ptrs: { prev }, gone: new Set(gone), state: [['list after dummy', arrowList(rest())]] });
  yield { ...snap(), line: [2, 3], msg: `Put a dummy node D in front of the head, and start prev on it. Now every real node has a predecessor, including the head.` };
  while (next[prev] !== null) {
    const t = next[prev];
    const match = values[t] === val;
    yield { ...snap(), hl: t, line: 5, msg: `Look one node ahead: prev.next holds ${values[t]}, which ${match ? 'matches' : 'does not match'} ${val}.` };
    if (match) {
      next[prev] = next[t];
      gone.add(t);
      yield { ...snap(), line: 6, msg: `Unlink it by pointing prev.next past it. prev stays where it is, because its new neighbour has not been checked yet.` };
    } else {
      prev = t;
      yield { ...snap(), line: 8, msg: `Keep that node: move prev onto it.` };
    }
  }
  const answer = rest();
  yield { ...snap(), line: 9, done: true, answer, msg: `Return dummy.next, not head: the old head may have been removed. Result: ${arrowList(answer)}.` };
}

export function* middleSteps({ a }) {
  const n = a.length, next = chain(n);
  let slow = 0, fast = 0;
  const snap = () => ({ next, ptrs: { slow, fast }, state: [['slow is at index', slow], ['fast is at index', fast === null ? 'None' : fast]] });
  yield { ...snap(), line: 2, msg: 'Both pointers start at the head.' };
  while (fast !== null && next[fast] !== null) {
    slow = next[slow];
    fast = next[next[fast]];
    yield { ...snap(), hl: slow, line: [4, 5], msg: `slow takes one step, fast takes two. ${fast === null ? 'fast has stepped off the end.' : next[fast] === null ? 'fast is on the last node, so the loop will stop.' : 'slow has covered half the distance fast has.'}` };
  }
  yield { ...snap(), line: 6, done: true, answer: slow, found: new Set([slow]), msg: `Return slow: index ${slow} = ${n} // 2, holding ${a[slow]}.${n % 2 ? '' : ' With an even length this is the second of the two middles.'}` };
}

export function* cycleSteps({ a, pos }) {
  const n = a.length, next = chain(n, pos);
  const at = (i) => (i === null ? 'None' : `index ${i}`);
  let slow = 0, fast = 0, start = null, t = 0;
  const snap = () => ({
    next, ptrs: start === null ? { slow, fast } : { start, slow },
    state: start === null ? [['step t', t], ['slow', at(slow)], ['fast', at(fast)]] : [['start', at(start)], ['slow', at(slow)]],
  });
  yield { ...snap(), line: 2, msg: 'Both pointers start at the head.' };
  let met = false;
  while (fast !== null && next[fast] !== null) {
    slow = next[slow];
    fast = next[next[fast]];
    t++;
    met = slow === fast;
    yield { ...snap(), hl: met ? slow : undefined, line: met ? [6, 7] : [4, 5], msg: met ? `After ${t} steps both are on the same node (index ${slow}). Only a cycle lets fast come round behind slow, so there is one.` : `Step ${t}: slow moves one node, fast moves two. They are on different nodes.` };
    if (met) break;
  }
  if (!met) {
    yield { ...snap(), line: 9, done: true, answer: [null, 0], msg: 'fast reached the end of the list, so there is no cycle. Return (None, 0).' };
    return;
  }
  start = 0;
  yield { ...snap(), line: 10, msg: 'Phase 2: put start on the head and leave slow at the meeting point. The distance from each of them to the cycle start agrees, modulo the cycle length.' };
  while (start !== slow) {
    start = next[start];
    slow = next[slow];
    yield { ...snap(), line: [12, 13], msg: start === slow ? `They meet at index ${start}: that is where the cycle begins.` : 'Move both by one step.' };
  }
  let length = 1, node = next[start];
  const found = new Set([start]);
  yield { ...snap(), ptrs: { start, node }, line: 14, msg: 'Phase 3: walk once round the cycle from start, counting nodes.' };
  while (node !== start) {
    found.add(node);
    length++;
    node = next[node];
    yield { ...snap(), ptrs: { start, node }, found: new Set(found), line: 16, msg: `Count ${length}. ${node === start ? 'Back at start: the whole cycle has been counted.' : ''}` };
  }
  yield { ...snap(), ptrs: { start }, found, line: 17, done: true, answer: [start, length], msg: `The cycle starts at index ${start} (value ${a[start]}) and has length ${length}.` };
}

/* ── Drawing */

const GAP = 52, R = 17, Y = 62, H = 136;

/** values[i] are the labels; with `dummy` the first node has no index of its own. */
function createListView(values, { dummy = false } = {}) {
  const n = values.length, x = (i) => 22 + i * GAP, width = x(n) + 26;
  const marker = `ll-head-${Math.random().toString(36).slice(2, 8)}`;
  const links = svg('g', {});
  const circles = values.map((_, i) => svg('circle', { cx: x(i), cy: Y, r: R, class: 'll-node' }));
  const labels = values.map((v, i) => svg('text', { x: x(i), y: Y + 5, class: 'll-val' }, String(v)));
  const ptrs = values.map((_, i) => svg('text', { x: x(i), y: H - 6, class: 'll-ptr' }));
  const nullPtr = svg('text', { x: x(n), y: H - 6, class: 'll-ptr' });
  const node = el('div', { class: 'll-figure' }, svg('svg', { viewBox: `0 0 ${width} ${H}`, width, role: 'img' },
    svg('defs', {}, svg('marker', { id: marker, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0 L8 4 L0 8 z', class: 'dg-arrow' }))),
    links, circles, labels,
    values.map((_, i) => (dummy && i === 0 ? null : svg('text', { x: x(i), y: Y + R + 15, class: 'll-idx' }, String(dummy ? i - 1 : i)))),
    svg('text', { x: x(n), y: Y + 4, class: 'll-none' }, 'None'), ptrs, nullPtr));
  const root = node.querySelector('svg');

  /** Neighbours get a straight arrow; anything longer arcs over (forward) or under (backward). */
  function link(i, j, cls) {
    // Only the last node has room for an arrow to the shared None; elsewhere, write it above.
    if (j === null && i !== n - 1) return svg('text', { x: x(i), y: Y - R - 7, class: 'll-none' }, 'None');
    let d;
    if (j === null) {
      d = `M ${x(i) + R} ${Y} H ${x(n) - 17}`;
    } else if (Math.abs(j - i) === 1) {
      const s = j > i ? 1 : -1;
      d = `M ${x(i) + s * R} ${Y} H ${x(j) - s * R}`;
    } else {
      const up = j > i, side = up ? -1 : 1;
      const peak = Y + side * (up ? 50 : 62);
      d = `M ${x(i)} ${Y + side * R} C ${x(i)} ${peak}, ${x(j)} ${peak}, ${x(j)} ${Y + side * R}`;
    }
    return svg('path', { d, class: `ll-link${cls}`, 'marker-end': `url(#${marker})` });
  }

  return {
    node,
    render(s) {
      const gone = s.gone ?? new Set();
      links.replaceChildren(...s.next.map((j, i) => link(i, j, gone.has(i) ? ' is-gone' : '')));
      circles.forEach((c, i) => {
        c.classList.toggle('is-hl', i === s.hl);
        c.classList.toggle('is-gone', gone.has(i));
        c.classList.toggle('is-found', Boolean(s.found?.has(i)));
      });
      const at = new Map();
      for (const [name, i] of Object.entries(s.ptrs)) at.set(i, [...(at.get(i) ?? []), name]);
      // Names stack upwards from the bottom edge so that two pointers on one node both fit.
      const write = (node, names = []) => node.replaceChildren(...names.map((name, k) => svg('tspan', { x: node.getAttribute('x'), dy: k ? 13 : -13 * (names.length - 1) }, name)));
      ptrs.forEach((p, i) => write(p, at.get(i)));
      write(nullPtr, at.get(null));
      root.setAttribute('aria-label', `linked list. ${s.next.map((j, i) => `${values[i]} points to ${j === null ? 'None' : values[j]}`).join(', ')}. ${Object.entries(s.ptrs).map(([k, i]) => `${k} at ${i === null ? 'None' : values[i]}`).join(', ')}.`);
    },
  };
}

const view = ({ a }) => createListView(a);
const field = (value) => ({ key: 'a', label: 'List values, up to 8', value, parse: parseInts({ maxLen: 8 }) });

export const MODES = [
  {
    id: 'reverse', label: 'Reverse', code: REVERSE, steps: reverseSteps, view,
    fields: [field('1, 2, 3, 4, 5')],
    examples: [{ label: 'One node', values: { a: '7' } }, { label: 'Two nodes', values: { a: '1, 2' } }],
  },
  {
    id: 'remove', label: 'Remove', code: REMOVE, steps: removeSteps,
    view: ({ a }) => createListView(['D', ...a], { dummy: true }),
    fields: [
      { key: 'a', label: 'List values, up to 7', value: '6, 1, 6, 2', parse: parseInts({ maxLen: 7 }) },
      { key: 'val', label: 'Remove value', value: '6', short: true, parse: parseInt1('The value', -99, 99) },
    ],
    examples: [{ label: 'Everything matches', values: { a: '6, 6, 6' } }, { label: 'No match', values: { a: '1, 2, 3' } }],
  },
  {
    id: 'middle', label: 'Middle', code: MIDDLE, steps: middleSteps, view,
    fields: [field('1, 2, 3, 4, 5, 6')],
    examples: [{ label: 'Odd length', values: { a: '1, 2, 3, 4, 5' } }, { label: 'One node', values: { a: '9' } }],
  },
  {
    id: 'cycle', label: 'Cycle', code: CYCLE, steps: cycleSteps, view,
    fields: [
      field('1, 2, 3, 4, 5, 6'),
      { key: 'pos', label: 'Tail links to index (-1: none)', value: '2', short: true, parse: parseInt1('The index', -1, 7) },
    ],
    validate: ({ a, pos }) => (pos >= a.length ? `The last index is ${a.length - 1}. Use -1 for no cycle.` : null),
    examples: [{ label: 'No cycle', values: { pos: '-1' } }, { label: 'Whole list is a cycle', values: { pos: '0' } }, { label: 'Self-loop', values: { pos: '5' } }],
  },
];

/** state: { mode?: 'reverse' | 'remove' | 'middle' | 'cycle' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Linked list', modes: MODES, start: mode });
