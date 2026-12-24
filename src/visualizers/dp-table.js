// DP table visualizer: coin change (1D), minimum path sum, 0/1 knapsack and LCS
// (chapters 66–71 listings). The step generators are pure algorithm logic; view() only draws.
import { el } from '../core/dom.js';
import { createPlayer, parseInts, parseInt1 } from './player.js';

const COINS = `def min_coins(coins, amount):
    INF = float('inf')
    f = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and f[a - c] + 1 < f[a]:
                f[a] = f[a - c] + 1
    return -1 if f[amount] == INF else f[amount]`;

const PATHS = `def min_path(g):
    R, C = len(g), len(g[0])
    INF = float('inf')
    best = [[INF] * (C + 1) for _ in range(R + 1)]
    best[0][1] = 0                  # seed just above the start
    for r in range(R):
        for c in range(C):
            best[r + 1][c + 1] = g[r][c] + min(best[r][c + 1], best[r + 1][c])
    path = [(R - 1, C - 1)]         # walk back from the corner
    r, c = R - 1, C - 1
    while (r, c) != (0, 0):
        if c == 0 or (r > 0 and best[r][c + 1] <= best[r + 1][c]):
            r -= 1                  # came from above
        else:
            c -= 1                  # came from the left
        path.append((r, c))
    return best[R][C], path[::-1]`;

const KNAPSACK = `def knapsack_table(values, weights, W):
    n = len(values)
    K = [[0] * (W + 1) for _ in range(n + 1)]      # row 0: no items
    for i in range(1, n + 1):
        v, w = values[i - 1], weights[i - 1]
        for c in range(W + 1):
            K[i][c] = K[i - 1][c]                  # skip item i
            if w <= c and v + K[i - 1][c - w] > K[i][c]:
                K[i][c] = v + K[i - 1][c - w]      # take item i
    chosen, c = [], W
    for i in range(n, 0, -1):                      # walk back
        if K[i][c] != K[i - 1][c]:
            chosen.append(i - 1)
            c -= weights[i - 1]
    return K[n][W], chosen[::-1]`;

const LCS = `def lcs(a, b):
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1      # pair the two characters
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    i, j, out = m, n, []
    while i > 0 and j > 0:                         # walk back
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1])
            i, j = i - 1, j - 1
        elif L[i - 1][j] >= L[i][j - 1]:           # tie: move up
            i -= 1
        else:
            j -= 1
    return ''.join(reversed(out))`;

/* Extra step fields read by the view:
   t         the table, rows of values (null = not computed yet)
   cur       [row, col] being computed or visited
   from      cells read to compute it
   pick      the one of `from` that gave the value
   path      Set of "r,c" on the walk back */

const show = (v) => (v === Infinity ? '∞' : v);
const copy = (t) => t.map((row) => [...row]);
const grid = (rows, cols, v = null) => Array.from({ length: rows }, () => Array(cols).fill(v));

export function* coinSteps({ coins, amount }) {
  const f = [0, ...Array(amount).fill(null)];
  const snap = () => ({ t: [[...f]], state: [['coins', coins.join(', ')]] });
  yield { ...snap(), line: 3, msg: 'f(a) is the fewest coins that make amount a. f(0) = 0: no coins are needed. Every other entry starts at ∞, meaning “not made yet”.' };
  for (let a = 1; a <= amount; a++) {
    let best = Infinity, pick = null;
    const from = coins.filter((c) => c <= a).map((c) => [0, a - c]);
    for (const c of coins) if (c <= a && f[a - c] + 1 < best) { best = f[a - c] + 1; pick = c; }
    f[a] = best;
    const tries = coins.filter((c) => c <= a).map((c) => `coin ${c}: f(${a - c}) + 1 = ${show(f[a - c] + 1)}`);
    yield { ...snap(), cur: [0, a], from, pick: pick === null ? null : [0, a - pick], line: [5, 7], msg: tries.length ? `f(${a}): ${tries.join('; ')}. ${pick === null ? 'None of these can be made, so it stays ∞.' : `The smallest is ${best}, using coin ${pick}.`}` : `f(${a}): every coin is larger than ${a}, so it stays ∞.` };
  }
  const answer = f[amount] === Infinity ? -1 : f[amount];
  yield { ...snap(), cur: [0, amount], line: 8, done: true, answer, msg: answer < 0 ? `${amount} cannot be made from these coins, so return -1.` : `The fewest coins that make ${amount} is ${answer}.` };
}

export function* pathSteps({ g }) {
  const R = g.length, C = g[0].length;
  const t = grid(R + 1, C + 1);
  for (let r = 0; r <= R; r++) t[r][0] = Infinity;
  t[0].fill(Infinity);
  t[0][1] = 0;
  const path = new Set();
  const snap = () => ({ t: copy(t), path: new Set(path) });
  yield { ...snap(), line: [4, 5], msg: 'The extra top row and left column are a border of ∞, so no cell needs a special edge case. The single 0 above the start seeds the first cell.' };
  for (let r = 1; r <= R; r++) {
    for (let c = 1; c <= C; c++) {
      const up = t[r - 1][c], left = t[r][c - 1], cost = g[r - 1][c - 1];
      t[r][c] = cost + Math.min(up, left);
      yield { ...snap(), cur: [r, c], from: [[r - 1, c], [r, c - 1]], pick: up <= left ? [r - 1, c] : [r, c - 1], line: 8, msg: `This cell costs ${cost}. Cheapest way in: min(above ${show(up)}, left ${show(left)}) = ${Math.min(up, left)}, so the best total to here is ${t[r][c]}.` };
    }
  }
  let r = R, c = C;
  path.add(`${r},${c}`);
  yield { ...snap(), cur: [r, c], line: [9, 10], msg: 'The table holds costs, not the route. To recover it, walk back from the corner, each time to the neighbour that supplied the minimum.' };
  while (r > 1 || c > 1) {
    const above = c === 1 || (r > 1 && t[r - 1][c] <= t[r][c - 1]);
    if (above) r--; else c--;
    path.add(`${r},${c}`);
    yield { ...snap(), cur: [r, c], line: above ? [12, 13] : [14, 15], msg: above ? 'This step came from above.' : 'This step came from the left.' };
  }
  yield { ...snap(), line: 17, done: true, answer: t[R][C], msg: `The minimum path sum is ${t[R][C]}, along the highlighted cells.` };
}

export function* knapsackSteps({ items, W }) {
  const n = items.length;
  const t = grid(n + 1, W + 1);
  t[0].fill(0);
  const path = new Set(), chosen = [];
  const snap = () => ({ t: copy(t), path: new Set(path) });
  yield { ...snap(), line: 3, msg: 'K[i][c] is the best value using the first i items with capacity c. With no items the value is 0 at every capacity.' };
  for (let i = 1; i <= n; i++) {
    const [v, w] = items[i - 1];
    for (let c = 0; c <= W; c++) {
      const skip = t[i - 1][c];
      const take = w <= c ? v + t[i - 1][c - w] : null;
      const better = take !== null && take > skip;
      t[i][c] = better ? take : skip;
      yield { ...snap(), cur: [i, c], from: take === null ? [[i - 1, c]] : [[i - 1, c], [i - 1, c - w]], pick: better ? [i - 1, c - w] : [i - 1, c], line: better ? [8, 9] : 7, msg: take === null ? `Item ${i} (value ${v}, weight ${w}) does not fit in capacity ${c}, so copy the cell above: ${skip}.` : `Skip item ${i}: ${skip}. Take it: ${v} + K[${i - 1}][${c - w}] = ${take}. ${better ? `Taking wins: ${take}.` : `Skipping is at least as good: ${skip}.`}` };
    }
  }
  let c = W;
  for (let i = n; i > 0; i--) {
    const took = t[i][c] !== t[i - 1][c];
    path.add(`${i},${c}`);
    const at = [i, c];
    if (took) { chosen.unshift(i - 1); c -= items[i - 1][1]; }
    yield { ...snap(), cur: at, from: [[i - 1, at[1]]], line: took ? [12, 14] : 12, msg: took ? `K[${at[0]}][${at[1]}] differs from the cell above, so item ${i} was taken. ${c} capacity remains.` : `K[${at[0]}][${at[1]}] equals the cell above, so item ${i} was not needed.` };
  }
  yield { ...snap(), line: 15, done: true, answer: [t[n][W], chosen], msg: `The best value is ${t[n][W]}, taking ${chosen.length ? `item${chosen.length > 1 ? 's' : ''} ${chosen.map((k) => k + 1).join(' and ')}` : 'nothing'}.` };
}

export function* lcsSteps({ a, b }) {
  const m = a.length, n = b.length;
  const t = grid(m + 1, n + 1);
  t[0].fill(0);
  for (let i = 0; i <= m; i++) t[i][0] = 0;
  const path = new Set();
  let out = '';
  const snap = () => ({ t: copy(t), path: new Set(path), state: [['matched so far', out || 'nothing']] });
  yield { ...snap(), line: 3, msg: 'L[i][j] is the LCS length of the first i characters of a and the first j of b. With an empty prefix the length is 0.' };
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const x = a[i - 1], y = b[j - 1];
      if (x === y) {
        t[i][j] = t[i - 1][j - 1] + 1;
        yield { ...snap(), cur: [i, j], from: [[i - 1, j - 1]], pick: [i - 1, j - 1], line: [6, 7], msg: `“${x}” = “${y}”: pair them. Diagonal ${t[i - 1][j - 1]} + 1 = ${t[i][j]}.` };
      } else {
        const up = t[i - 1][j], left = t[i][j - 1];
        t[i][j] = Math.max(up, left);
        yield { ...snap(), cur: [i, j], from: [[i - 1, j], [i, j - 1]], pick: up >= left ? [i - 1, j] : [i, j - 1], line: 9, msg: `“${x}” ≠ “${y}”, so one of them is not used: max(above ${up}, left ${left}) = ${t[i][j]}.` };
      }
    }
  }
  let i = m, j = n;
  while (i > 0 && j > 0) {
    path.add(`${i},${j}`);
    const cur = [i, j];
    let line, msg;
    if (a[i - 1] === b[j - 1]) {
      out = a[i - 1] + out;
      [line, msg] = [[12, 14], `The characters match: “${a[i - 1]}” belongs to the subsequence. Go diagonally.`];
      i--; j--;
    } else if (t[i - 1][j] >= t[i][j - 1]) {
      [line, msg] = [[15, 16], 'No match, and the cell above is at least as large: move up.'];
      i--;
    } else {
      [line, msg] = [[17, 18], 'No match, and the left cell is larger: move left.'];
      j--;
    }
    yield { ...snap(), cur, line, msg };
  }
  yield { ...snap(), line: 19, done: true, answer: out, msg: out ? `A longest common subsequence is “${out}”, of length ${out.length}.` : 'The strings share no character, so the LCS is empty.' };
}

/* ── Drawing */

/**
 * A table with row and column headers. A single row (1D DP) wraps into lines of 8 instead.
 * `note[r][c]` is a small fixed label inside a cell, such as the cost of a grid square.
 */
function createTableView({ rows, cols, note, corner = '' }) {
  const oneRow = rows === null;
  const cells = [];
  const cell = (r, c, head) => {
    const v = el('span', { class: 'v' });
    const node = el('div', { class: 'dpt-cell', role: 'cell' }, head ?? (note?.[r]?.[c] != null ? el('span', { class: 'n' }, String(note[r][c])) : null), v);
    (cells[r] ??= [])[c] = { node, v };
    return node;
  };
  const th = (text, role = 'columnheader') => el('div', { class: 'dpt-head', role }, String(text));
  const node = oneRow
    ? el('div', { class: 'dpt is-line', role: 'table', 'aria-label': 'DP table' }, el('div', { role: 'row' }, cols.map((h, c) => cell(0, c, el('span', { class: 'n' }, String(h))))))
    : el('div', { class: 'dpt', role: 'table', 'aria-label': 'DP table', style: `--n:${cols.length}` },
      el('div', { role: 'row' }, th(corner), cols.map((h) => th(h))),
      rows.map((h, r) => el('div', { role: 'row' }, th(h, 'rowheader'), cols.map((_, c) => cell(r, c)))));
  return {
    node,
    render(s) {
      const key = (p) => (p ? p.join(',') : '');
      const from = new Set((s.from ?? []).map(key));
      cells.forEach((row, r) => row.forEach(({ node: n, v }, c) => {
        const k = `${r},${c}`, value = s.t[r][c];
        v.textContent = value === null ? '' : String(show(value));
        n.classList.toggle('is-cur', k === key(s.cur));
        n.classList.toggle('is-from', from.has(k));
        n.classList.toggle('is-pick', k === key(s.pick));
        n.classList.toggle('is-path', Boolean(s.path?.has(k)));
      }));
    },
  };
}

const range = (n) => Array.from({ length: n }, (_, i) => i);

function parseCosts(text) {
  const rows = text.split(/[;\n]/).map((r) => r.trim()).filter(Boolean).map((r) => r.split(/[\s,]+/));
  if (rows.length < 1 || rows.length > 5 || rows[0].length > 6 || rows.some((r) => r.length !== rows[0].length)) {
    throw new Error('Enter 1 to 5 rows of equal length (at most 6), separated by semicolons: 1 3 1; 1 5 1.');
  }
  return rows.map((r) => r.map((p) => {
    if (!/^\d{1,2}$/.test(p)) throw new Error(`“${p}” is not a cost. Use whole numbers from 0 to 99.`);
    return Number(p);
  }));
}

function parseItems(text) {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 1 || parts.length > 5) throw new Error('Enter 1 to 5 items as value/weight, such as 3/2, 4/3.');
  return parts.map((p) => {
    const m = /^(\d{1,2})\s*\/\s*([1-9]\d?)$/.exec(p);
    if (!m) throw new Error(`“${p}” is not an item. Write value/weight with a weight of at least 1, such as 3/2.`);
    return [Number(m[1]), Number(m[2])];
  });
}

const word = (max) => (text) => {
  if (!new RegExp(`^[A-Za-z]{1,${max}}$`).test(text)) throw new Error(`Enter 1 to ${max} letters.`);
  return text;
};

export const MODES = [
  {
    id: 'coins', label: 'Coin change', code: COINS, steps: coinSteps,
    view: ({ amount }) => createTableView({ rows: null, cols: range(amount + 1) }),
    fields: [
      { key: 'coins', label: 'Coin values', value: '1, 3, 4', parse: parseInts({ min: 1, max: 15, maxLen: 4 }) },
      { key: 'amount', label: 'Amount', value: '6', short: true, parse: parseInt1('The amount', 1, 15) },
    ],
    examples: [{ label: 'Greedy fails', values: { coins: '1, 3, 4', amount: '6' } }, { label: 'Impossible', values: { coins: '4, 6', amount: '11' } }],
  },
  {
    id: 'paths', label: 'Grid paths', code: PATHS, steps: pathSteps,
    view: ({ g }) => createTableView({
      rows: ['', ...range(g.length)], cols: ['', ...range(g[0].length)],
      note: [[], ...g.map((r) => [null, ...r])],
    }),
    fields: [{ key: 'g', label: 'Cell costs, rows split by ;', value: '1 3 1; 1 5 1; 4 2 1', parse: parseCosts }],
    examples: [{ label: 'Greedy fails', values: { g: '1 2 9; 4 9 9; 1 1 1' } }, { label: 'One row', values: { g: '5 1 2 3' } }],
  },
  {
    id: 'knapsack', label: '0/1 knapsack', code: KNAPSACK, steps: knapsackSteps,
    view: ({ items, W }) => createTableView({ rows: ['none', ...items.map(([v, w]) => `${v}/${w}`)], cols: range(W + 1), corner: 'item' }),
    fields: [
      { key: 'items', label: 'Items, value/weight', value: '3/2, 4/3, 5/4, 6/5', parse: parseItems },
      { key: 'W', label: 'Capacity W', value: '5', short: true, parse: parseInt1('W', 1, 7) },
    ],
    examples: [{ label: 'Best ratio loses', values: { items: '6/1, 10/2, 12/3', W: '5' } }, { label: 'Nothing fits', values: { items: '5/6, 9/7', W: '5' } }],
  },
  {
    id: 'lcs', label: 'LCS', code: LCS, steps: lcsSteps,
    view: ({ a, b }) => createTableView({ rows: ['∅', ...a], cols: ['∅', ...b] }),
    fields: [
      { key: 'a', label: 'String a (rows)', value: 'ABCBDAB', parse: word(8) },
      { key: 'b', label: 'String b (columns)', value: 'BDCAB', parse: word(6) },
    ],
    examples: [{ label: 'Nothing in common', values: { a: 'abc', b: 'xyz' } }, { label: 'One inside the other', values: { a: 'abcde', b: 'ace' } }],
  },
];

/** state: { mode?: 'coins' | 'paths' | 'knapsack' | 'lcs' } */
export const mount = ({ mode } = {}) => createPlayer({ label: 'DP table', modes: MODES, start: mode });
