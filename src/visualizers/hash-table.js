// Hash table visualizer: chaining, linear probing with tombstones, resizing, and Two Sum.
// Follows the ChainedMap and ProbingMap listings (chapter 20) and two_sum (chapter 19):
// same growth limits and the same probe order. The slot is hash(key) % m, and a small int is
// its own hash, so the reader can check every step by hand. Values are not drawn.
import { el } from '../core/dom.js';
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const CHAINED = `def _bucket(self, key):
    return self._buckets[hash(key) % len(self._buckets)]

def get(self, key, default=None):
    for k, v in self._bucket(key):
        if k == key:
            return v
    return default

def put(self, key, value):
    bucket = self._bucket(key)
    for i, (k, _) in enumerate(bucket):
        if k == key:
            bucket[i] = (key, value)   # overwrite
            return
    bucket.append((key, value))
    self._size += 1
    if self._size > 0.75 * len(self._buckets):
        self._resize(2 * len(self._buckets))

def delete(self, key):
    bucket = self._bucket(key)
    for i, (k, _) in enumerate(bucket):
        if k == key:
            bucket.pop(i)
            self._size -= 1
            return
    raise KeyError(key)

def _resize(self, new_count):
    old = self._buckets
    self._buckets = [[] for _ in range(new_count)]
    for bucket in old:
        for k, v in bucket:            # the slot depends on m
            self._bucket(k).append((k, v))`;

const PROBING = `def _find(self, key):
    m = len(self._slots)
    i = hash(key) % m
    first_free = None
    while True:
        s = self._slots[i]
        if s is None:               # empty: key is absent
            return None, (i if first_free is None else first_free)
        if s is _DELETED:
            if first_free is None:
                first_free = i      # reusable, but keep searching
        elif s[0] == key:
            return i, None
        i = (i + 1) % m

def get(self, key, default=None):
    i, _ = self._find(key)
    return default if i is None else self._slots[i][1]

def put(self, key, value):
    i, free = self._find(key)
    if i is not None:
        self._slots[i] = (key, value)
        return
    if self._slots[free] is None:
        self._used += 1             # live keys + tombstones
    self._slots[free] = (key, value)
    self._size += 1
    if 3 * self._used > 2 * len(self._slots):
        self._rebuild()

def delete(self, key):
    i, _ = self._find(key)
    if i is None:
        raise KeyError(key)
    self._slots[i] = _DELETED       # never None
    self._size -= 1

def _rebuild(self):
    live = [s for s in self._slots if s is not None and s is not _DELETED]
    cap = 8
    while cap < 4 * len(live):
        cap *= 2
    self._slots = [None] * cap
    for k, v in live:               # rehash; tombstones are dropped
        i = hash(k) % cap
        while self._slots[i] is not None:
            i = (i + 1) % cap
        self._slots[i] = (k, v)
    self._used = self._size = len(live)`;

const TWO_SUM = `def two_sum(nums, target):
    index_of = {}                  # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in index_of:
            return [index_of[need], i]
        index_of[x] = i            # store AFTER checking
    return None`;

const TOMB = '†';
const pyHash = (k) => (k === -1 ? -2 : k);                 // CPython reserves -1
const slotOf = (k, m) => ((pyHash(k) % m) + m) % m;
const calc = (k, m) => `${k === -1 ? 'hash(−1) = −2, and −2' : k} mod ${m} = ${slotOf(k, m)}`;
const alpha = (n, m) => `${n}/${m} = ${(n / m).toFixed(2)}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ── Operations field: "put 3, delete 11, get 19"; a bare number means put. */
export function parseOps(text) {
  const parts = text.split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
  if (!parts.length || parts.length > 16) throw new Error('Enter 1 to 16 operations, separated by commas.');
  const ops = parts.map((p) => {
    const hit = /^(put|insert|get|delete|del)?\s*(\d+)$/i.exec(p);
    if (!hit) throw new Error(`“${p}” is not an operation. Write 7, put 7, get 7 or delete 7.`);
    const word = (hit[1] ?? 'put').toLowerCase(), k = Number(hit[2]);
    if (k > 99) throw new Error(`${k} is too large. Use keys from 0 to 99.`);
    return { op: word === 'insert' ? 'put' : word === 'del' ? 'delete' : word, k };
  });
  if (new Set(ops.filter((o) => o.op === 'put').map((o) => o.k)).size > 10) throw new Error('Put at most 10 different keys.');
  return ops;
}

/* ── Chaining. t = { slots: number[][], n }. */
const chainCopy = (t) => t.slots.map((c) => c.map(String));
const chainTable = (m) => ({ slots: Array.from({ length: m }, () => []), n: 0 });

/** Snapshot builder: every step carries the drawing and the readout. */
const snapChain = (t, at, more = {}) => {
  const m = t.slots.length;
  return {
    slots: chainCopy(t), cur: at.i ?? null, hit: at.hit ?? null, old: at.old ?? null, path: [],
    state: [...(at.k === undefined ? [] : [['hash → slot', calc(at.k, m)], ['comparisons', at.cmp]]), ['α = n/m', alpha(t.n, m)]],
    ...more,
  };
};

function* chainResize(t, L) {
  const old = t.slots, m = old.length, left = old.map((c) => c.map(String));
  t.slots = Array.from({ length: m * 2 }, () => []);
  yield { ...snapChain(t, { old: left.map((c) => [...c]) }), line: L, msg: `${t.n} keys in ${m} buckets passes the limit α > 0.75. Allocate ${m * 2} empty buckets. Keys cannot be copied across by index: the slot is hash mod m, and m has changed.` };
  for (let b = 0; b < m; b++) {
    for (const k of old[b]) {
      const i = slotOf(k, m * 2);
      t.slots[i].push(k);
      left[b].shift();
      yield { ...snapChain(t, { i, hit: String(k), old: left.map((c) => [...c]) }), line: L && [L[0] + 1, L[0] + 2], msg: `Rehash ${k}: it was in bucket ${b} (mod ${m}); ${calc(k, m * 2)}, so it ${i === b ? 'stays at the same number' : `moves to bucket ${i}`}.` };
    }
  }
}

export function* chainSteps({ ops, m }) {
  const t = chainTable(m), gets = [];
  yield { ...snapChain(t, {}), line: 2, msg: `${m} empty buckets. Each key goes to bucket hash(key) mod m, and a small integer is its own hash.` };
  for (const { op, k } of ops) {
    let i = slotOf(k, t.slots.length), cmp = 0, pos = -1;
    const name = `${op} ${k}`;
    yield { ...snapChain(t, { i, k, cmp }), line: 2, msg: `${name}: ${calc(k, t.slots.length)}. Only bucket ${i} can hold ${k}.` };
    const [loop, test] = op === 'get' ? [5, 6] : op === 'put' ? [12, 13] : [23, 24];
    for (const [j, other] of t.slots[i].entries()) {
      cmp++;
      if (other === k) { pos = j; break; }
      yield { ...snapChain(t, { i, k, cmp, hit: String(other) }), line: [loop, test], msg: `Compare with ${other}: not equal, so follow the chain.` };
    }
    const found = pos >= 0, seen = found ? `${k} is in bucket ${i}, found after ${plural(cmp, 'comparison')}.` : `The chain in bucket ${i} ends without ${k}.`;
    if (op === 'get') {
      gets.push(found);
      yield { ...snapChain(t, { i, k, cmp, hit: found ? String(k) : null }), found, line: found ? 7 : 8, msg: `${seen} ${found ? 'Return its value.' : 'Return the default.'}` };
    } else if (op === 'put') {
      if (found) {
        yield { ...snapChain(t, { i, k, cmp, hit: String(k) }), line: [14, 15], msg: `${seen} Overwrite its value; the size does not change.` };
        continue;
      }
      t.slots[i].push(k);
      t.n++;
      yield { ...snapChain(t, { i, k, cmp, hit: String(k) }), line: [16, 17], msg: `${seen} Append it${t.slots[i].length > 1 ? `. It collided, and now shares the bucket with ${plural(t.slots[i].length - 1, 'other key')}` : ''}.` };
      if (t.n > 0.75 * t.slots.length) yield* chainResize(t, [32, 35]);
    } else {
      if (!found) {
        yield { ...snapChain(t, { i, k, cmp }), line: 28, msg: `${seen} The method raises KeyError; we carry on with the next operation.` };
        continue;
      }
      t.slots[i].splice(pos, 1);
      t.n--;
      yield { ...snapChain(t, { i, k, cmp }), line: [25, 26], msg: `${seen} Remove it from the list. No marker is needed: a search scans the whole chain and never stops at a gap.` };
    }
  }
  const longest = Math.max(...t.slots.map((c) => c.length));
  yield { ...snapChain(t, {}), line: 8, done: true, answer: { keys: t.slots.flat(), gets }, msg: `Done: ${plural(t.n, 'key')} in ${t.slots.length} buckets, longest chain ${longest}. A search costs one hash plus the length of one chain, O(1 + α) expected.` };
}

/* ── Linear probing. t = { slots: (null|'†'|number)[], n, used }. */
const probeCopy = (s) => s.map((x) => (x === null ? [] : [String(x)]));
const snapProbe = (t, at = {}, more = {}) => {
  const m = t.slots.length;
  return {
    slots: probeCopy(t.slots), cur: at.i ?? null, hit: null, old: at.old ?? null, path: at.path ?? [],
    state: [...(at.k === undefined ? [] : [['hash → slot', calc(at.k, m)], ['comparisons', at.cmp]]), ['α = n/m', alpha(t.n, m)], ['used (keys + †)', `${t.used}/${m}`]],
    ...more,
  };
};

/** The probe loop. Yields one step per occupied slot passed (unless brief); returns where it stopped. */
function* find(t, k, brief, name) {
  const m = t.slots.length, path = [];
  let i = slotOf(k, m), free = null, cmp = 0;
  if (!brief) yield { ...snapProbe(t, { i, k, cmp }), line: 3, msg: `${name}: ${calc(k, m)}. Start probing at slot ${i}.` };
  for (;;) {
    const s = t.slots[i];
    if (s === null) return { i: null, free: free ?? i, end: i, cmp, path };
    if (s !== TOMB) {
      cmp++;
      if (s === k) return { i, free: null, end: i, cmp, path };
    } else free ??= i;
    path.push(i);
    if (!brief) {
      const msg = s === TOMB ? `Slot ${i} is a tombstone: something was deleted here. A search must go on past it${free === i ? ', and an insert may reuse it' : ''}.` : `Slot ${i} holds ${s}, not ${k}. Try the next slot.`;
      yield { ...snapProbe(t, { i, k, cmp, path: [...path] }), line: s === TOMB ? [9, 11] : [12, 14], msg };
    }
    i = (i + 1) % m;
  }
}

function* rebuild(t) {
  const old = t.slots, m = old.length, left = [...old];
  const live = old.map((s, i) => [s, i]).filter(([s]) => s !== null && s !== TOMB);
  const dead = old.filter((s) => s === TOMB).length;
  let cap = 8;
  while (cap < 4 * live.length) cap *= 2;
  t.slots = Array(cap).fill(null);
  yield { ...snapProbe(t, { old: probeCopy(left) }), line: [40, 44], msg: `3 × ${t.used} used slots is more than 2 × ${m}: rebuild. The new size is the first power of two from 8 that is at least 4 × ${live.length} live keys: ${cap}.${dead ? ` The ${plural(dead, 'tombstone')} will not be copied.` : ''}` };
  for (const [k, from] of live) {
    let i = slotOf(k, cap);
    const home = i;
    while (t.slots[i] !== null) i = (i + 1) % cap;
    t.slots[i] = k;
    left[from] = null;
    const move = i === from ? `stays at slot ${i}` : `moves from slot ${from} to slot ${i}`;
    yield { ...snapProbe(t, { i, old: probeCopy(left) }), line: [46, 49], msg: `Rehash ${k}: ${calc(k, cap)}${i === home ? '' : `, which is taken, so probe on`}. It ${move}.` };
  }
  t.used = t.n = live.length;
}

/** After a delete at slot d: would an empty slot there hide another key? Show it if so. */
function* whatIf(t, d) {
  const m = t.slots.length;
  for (let j = (d + 1) % m; t.slots[j] !== null && j !== d; j = (j + 1) % m) {
    const k = t.slots[j];
    if (k === TOMB) continue;
    const home = slotOf(k, m);
    if ((d - home + m) % m >= (j - home + m) % m) continue;       // its probe path does not cross d
    const path = [];
    for (let i = home; i !== d; i = (i + 1) % m) path.push(i);
    const wrong = { ...t, slots: t.slots.map((s, i) => (i === d ? null : s)) };
    yield { ...snapProbe(wrong, { i: d, path }), wrong: true, line: [7, 8], msg: `What if delete had set slot ${d} to None? A later get ${k} would start at slot ${home}, reach slot ${d}, find it empty and answer “absent”, although ${k} is still in slot ${j}.` };
    yield { ...snapProbe(t, { i: d }), line: 36, msg: `With the tombstone, that search passes slot ${d} and finds ${k}. That is why delete never writes None.` };
    return;
  }
}

/** brief: one step per operation, so that the Resize tab can concentrate on the rebuild. */
function* probeRun({ ops, m }, brief) {
  const t = { slots: Array(m).fill(null), n: 0, used: 0 }, gets = [];
  yield { ...snapProbe(t), line: 3, msg: `${m} empty slots. Every key lives in the array itself: if its home slot is taken, it tries the next one, wrapping at the end.` };
  for (const { op, k } of ops) {
    const name = `${op} ${k}`;
    const r = yield* find(t, k, brief, name);
    const at = { k, cmp: r.cmp, path: r.path };
    if (op === 'get') {
      const found = r.i !== null;
      gets.push(found);
      yield { ...snapProbe(t, { ...at, i: r.end }), found, line: found ? 18 : [7, 8], msg: found ? `${name}: found in slot ${r.i} after ${plural(r.cmp, 'comparison')}. Return its value.` : `${name}: slot ${r.end} is empty, so ${k} is not in the table. Had it been put, it would be here or earlier.` };
    } else if (op === 'put') {
      if (r.i !== null) {
        yield { ...snapProbe(t, { ...at, i: r.i }), line: [23, 24], msg: `${name}: ${k} is already in slot ${r.i}. Overwrite its value; nothing moves.` };
        continue;
      }
      const reuse = t.slots[r.free] === TOMB;
      if (!reuse) t.used++;
      t.slots[r.free] = k;
      t.n++;
      yield { ...snapProbe(t, { ...at, i: r.free }), line: [27, 28], msg: `${name}: slot ${r.end} is empty, so ${k} is new. Store it in slot ${r.free}${reuse ? ', reusing the first tombstone on its path' : ''}.` };
      if (3 * t.used > 2 * t.slots.length) yield* rebuild(t);
    } else {
      if (r.i === null) {
        yield { ...snapProbe(t, { ...at, i: r.end }), line: 35, msg: `${name}: ${k} is not in the table. The method raises KeyError; we carry on with the next operation.` };
        continue;
      }
      t.slots[r.i] = TOMB;
      t.n--;
      yield { ...snapProbe(t, { ...at, i: r.i }), line: [36, 37], msg: `${name}: found in slot ${r.i}. Mark it with a tombstone (†), not with None.` };
      if (!brief) yield* whatIf(t, r.i);
    }
  }
  const keys = t.slots.filter((s) => s !== null && s !== TOMB);
  yield { ...snapProbe(t), line: 3, done: true, answer: { keys, gets }, msg: `Done: ${plural(t.n, 'key')} in ${t.slots.length} slots. At least a third of the slots are always empty, so every search stops.` };
}

export const probeSteps = (input) => probeRun(input, false);
export const resizeSteps = (input) => probeRun(input, true);

/* ── Two Sum, with the map drawn as a chained table. */
export function* twoSumSteps({ a, target }) {
  const t = chainTable(8), index = new Map();
  const draw = (at = {}, found = null) => {
    const s = snapChain(t, at), label = (k) => `${k}:${index.get(Number(k))}`;
    return {
      ...s,
      slots: s.slots.map((c) => c.map(label)), old: s.old && s.old.map((c) => c.map(label)),
      hit: s.hit === null ? null : label(s.hit), a, i: at.at ?? null, pair: found,
    };
  };
  yield { ...draw(), line: 2, msg: `An empty map from value to index. Each entry is drawn as value:index. Target: ${target}.` };
  for (const [i, x] of a.entries()) {
    const need = target - x, b = slotOf(need, t.slots.length);
    const pos = t.slots[b].indexOf(need), cmp = pos < 0 ? t.slots[b].length : pos + 1;
    yield { ...draw({ at: i, i: b, k: need, cmp, hit: pos < 0 ? null : need }), line: [4, 5], msg: `i = ${i}, x = ${x}. Its partner must be ${target} − ${x < 0 ? `(${x})` : x} = ${need}. Look it up in bucket ${b}: ${pos < 0 ? 'not there.' : 'found.'}` };
    if (pos >= 0) {
      const pair = [index.get(need), i];
      yield { ...draw({ at: i, i: b, hit: need }, pair), found: true, line: 6, done: true, answer: pair, msg: `Return [${pair.join(', ')}]: ${a[pair[0]]} + ${x} = ${target}. One lookup per element instead of a scan: O(n) expected time.` };
      return;
    }
    const own = slotOf(x, t.slots.length), fresh = !index.has(x);
    index.set(x, i);
    if (fresh) { t.slots[own].push(x); t.n++; }
    yield { ...draw({ at: i, i: own, k: x, cmp: t.slots[own].indexOf(x) + (fresh ? 0 : 1), hit: x }), line: 7, msg: fresh ? `Store ${x} → ${i} in bucket ${own}, after the lookup, so that an element never pairs with itself.` : `${x} is already a key: its index is overwritten with ${i}.` };
    if (t.n > 0.75 * t.slots.length) {
      for (const s of chainResize(t, undefined)) {
        const lab = (c) => c.map((k) => `${k}:${index.get(Number(k))}`);
        yield { ...s, slots: s.slots.map(lab), old: s.old.map(lab), hit: s.hit === null ? null : `${s.hit}:${index.get(Number(s.hit))}`, a, i, pair: null, line: 7 };
      }
    }
  }
  yield { ...draw(), line: 8, done: true, answer: null, msg: `The scan is over and no element found its partner: return None.` };
}

/* ── Drawing */
function table(slots, s, label) {
  const tag = (x) => el('span', { class: `ht-key${x === TOMB ? ' is-tomb' : ''}${x === s.hit ? (s.found ? ' is-found' : ' is-hit') : ''}` }, x);
  const current = label !== 'old table';
  const filled = slots.map((c, i) => (c.length ? `slot ${i}: ${c.join(', ').replaceAll(TOMB, 'tombstone')}` : null)).filter(Boolean);
  return el('div', { class: `ht-table${current ? '' : ' is-old'}`, role: 'img', 'aria-label': `${label}, ${slots.length} slots. ${filled.join('; ') || 'All empty'}` },
    el('div', { class: 'ht-label' }, `${label} · m = ${slots.length}`),
    el('div', { class: 'ht-grid' }, slots.map((c, i) => el('div', {
      class: `ht-slot${current && i === s.cur ? ' is-cur' : ''}${current && s.path.includes(i) ? ' is-path' : ''}`,
    }, el('span', { class: 'ht-idx' }, String(i)), el('div', { class: 'ht-box' }, c.map(tag))))));
}

function view() {
  const node = el('div', { class: 'ht' });
  return {
    node,
    render(s) {
      const pointers = s.i === null || s.i === undefined ? undefined : { i: s.i };
      node.classList.toggle('is-wrong', Boolean(s.wrong));
      node.replaceChildren(...[
        s.a ? renderDiagram({ kind: 'array', values: s.a, pointers, highlight: s.pair ?? (pointers ? [s.i] : []) }) : null,
        s.old ? table(s.old, s, 'old table') : null,
        table(s.slots, s, s.old ? 'new table' : s.wrong ? 'what if: emptied slot' : 'table'),
      ].filter(Boolean));
    },
  };
}

const opsField = (value) => ({ key: 'ops', label: 'Operations', value, parse: parseOps });
const mField = (value) => ({ key: 'm', label: 'Slots m', value, short: true, parse: parseInt1('m', 4, 16) });
const MAP_CODE = { chain: CHAINED, probe: PROBING };

export const MODES = [
  {
    id: 'chaining', label: 'Chaining', code: MAP_CODE.chain, steps: chainSteps, view,
    fields: [opsField('10, 4, 31, 22, 17, get 17, get 24, delete 31, get 17'), mField('7')],
    examples: [
      { label: 'All collide', values: { ops: '1, 9, 17, 25, get 25, get 33', m: '8' } },
      { label: 'Forces a resize', values: { ops: '1, 5, 9, 2, get 9', m: '4' } },
    ],
  },
  {
    id: 'probing', label: 'Linear probing', code: MAP_CODE.probe, steps: probeSteps, view,
    fields: [opsField('3, 11, 19, 6, 14, delete 11, get 19, put 27'), mField('8')],
    examples: [
      { label: 'Cluster that wraps', values: { ops: '6, 14, 22, 7, get 7, get 30', m: '8' } },
      { label: 'Miss past a tombstone', values: { ops: '2, 10, 18, delete 2, get 26, put 10', m: '8' } },
    ],
  },
  {
    id: 'resize', label: 'Resize', code: MAP_CODE.probe, steps: resizeSteps, view,
    fields: [opsField('1, 9, 17, 2, delete 9, delete 2, 5, 6, get 17'), mField('8')],
    examples: [
      { label: 'No deletions', values: { ops: '1, 9, 2, 3, 12, 20, get 9', m: '8' } },
      { label: 'Small start', values: { ops: '3, 7, 11, get 11', m: '4' } },
    ],
  },
  {
    id: 'twosum', label: 'Two Sum', code: TWO_SUM, steps: twoSumSteps, view,
    fields: [
      { key: 'a', label: 'nums', value: '11, 15, 3, 7, 2', parse: parseInts({ maxLen: 10 }) },
      { key: 'target', label: 'target', value: '9', short: true, parse: parseInt1('target', -198, 198) },
    ],
    examples: [
      { label: 'Duplicate values', values: { a: '3, 3', target: '6' } },
      { label: 'No pair', values: { a: '1, 2, 4, 8', target: '7' } },
      { label: 'Colliding values', values: { a: '1, 9, 17, 25, -5', target: '20' } },
    ],
  },
];

/** state: { mode?: 'chaining' | 'probing' | 'resize' | 'twosum' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'Hash table', modes: MODES, start: mode });
