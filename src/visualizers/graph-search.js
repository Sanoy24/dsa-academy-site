// Graph search visualizer: BFS and iterative DFS (chapters 51–52 listings) on an undirected graph.
// The step generators are pure algorithm logic; view() only draws a step.
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer } from './player.js';

const BFS = `def bfs(adj, s):
    dist = {s: 0}
    parent = {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    return dist, parent`;

const DFS = `def dfs(adj, s):
    seen, order, stack = set(), [], [s]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        order.append(u)
        for v in reversed(adj[u]):
            if v not in seen:
                stack.append(v)
    return order`;

const list = (v) => (v.length ? v.join(', ') : 'empty');

/* Extra step fields read by the view:
   u          vertex being processed
   frontier   vertices waiting in the queue or on the stack
   visited    vertices already processed (BFS: taken from the queue; DFS: in seen)
   tree       Set of "a|b" keys of tree edges */
const key = (a, b) => [a, b].sort().join('|');

export function* bfsSteps({ graph: { adj }, s }) {
  const dist = new Map([[s, 0]]), q = [s], visited = new Set(), tree = new Set();
  const snap = (u) => ({
    u, frontier: new Set(q), visited: new Set(visited), tree: new Set(tree),
    state: [['queue (front first)', list(q)], ['dist', [...dist].map(([v, d]) => `${v}:${d}`).join('  ')]],
  });
  yield { ...snap(), line: [2, 4], msg: `Start at ${s}: its distance is 0 and it is the only vertex in the queue.` };
  while (q.length) {
    const u = q.shift();
    visited.add(u);
    yield { ...snap(u), line: 6, msg: `Take ${u} from the front of the queue. It is ${dist.get(u)} edges from ${s}.` };
    for (const v of adj.get(u)) {
      if (dist.has(v)) { yield { ...snap(u), line: 8, msg: `${v} was already discovered, so skip it.` }; continue; }
      dist.set(v, dist.get(u) + 1);
      tree.add(key(u, v));
      q.push(v);
      yield { ...snap(u), line: [9, 11], msg: `${v} is new: its distance is ${dist.get(v)}. Mark it now and add it to the back of the queue.` };
    }
  }
  const missed = [...adj.keys()].filter((v) => !dist.has(v));
  yield { ...snap(), line: 12, done: true, answer: dist, msg: `The queue is empty. Each distance is the fewest edges from ${s}.${missed.length ? ` Never reached: ${list(missed)}.` : ''}` };
}

export function* dfsSteps({ graph: { adj }, s }) {
  const seen = new Set(), order = [], stack = [[s, null]], tree = new Set();
  const snap = (u) => ({
    u, frontier: new Set(stack.map(([v]) => v).filter((v) => !seen.has(v))), visited: new Set(seen), tree: new Set(tree),
    state: [['stack (top last)', list(stack.map(([v]) => v))], ['order', list(order)]],
  });
  yield { ...snap(), line: 2, msg: `Start with ${s} on the stack. Nothing has been visited.` };
  while (stack.length) {
    const [u, from] = stack.pop();
    if (seen.has(u)) { yield { ...snap(u), line: [5, 6], msg: `Pop ${u}. It was visited already: this is an older copy, so skip it.` }; continue; }
    seen.add(u);
    order.push(u);
    if (from !== null) tree.add(key(from, u));
    yield { ...snap(u), line: [7, 8], msg: `Pop ${u} and visit it${from === null ? '' : `, reached from ${from}`}.` };
    const pushed = [...adj.get(u)].reverse().filter((v) => !seen.has(v));
    for (const v of pushed) stack.push([v, u]);
    yield { ...snap(u), line: [9, 11], msg: pushed.length ? `Push the unvisited neighbours of ${u} in reverse order, so that ${pushed.at(-1)} is on top and goes next.` : `${u} has no unvisited neighbour. The search backs up to whatever is now on top.` };
  }
  const missed = [...adj.keys()].filter((v) => !seen.has(v));
  yield { ...snap(), line: 12, done: true, answer: order, msg: `The stack is empty. Visit order: ${list(order)}.${missed.length ? ` Never reached: ${list(missed)}.` : ''}` };
}

/** "A-B, A-C, D" → vertices in order of first appearance, edges, adjacency lists. */
export function parseGraph(text) {
  const adj = new Map(), edges = [], have = new Set();
  const add = (v) => { if (!adj.has(v)) adj.set(v, []); };
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const m = /^([A-Za-z0-9]{1,2})(?:\s*-\s*([A-Za-z0-9]{1,2}))?$/.exec(part);
    if (!m) throw new Error(`“${part}” is not an edge. Write edges like A-B, A-C; a lone name adds a vertex with no edge.`);
    const [, a, b] = m;
    add(a);
    if (b === undefined) continue;
    if (a === b) throw new Error(`“${part}” is a self-loop, which this figure cannot draw.`);
    add(b);
    if (have.has(key(a, b))) continue;
    have.add(key(a, b));
    edges.push([a, b]);
    adj.get(a).push(b);
    adj.get(b).push(a);
  }
  if (adj.size < 1 || adj.size > 9) throw new Error('Use 1 to 9 vertices.');
  return { adj, edges };
}

function view({ graph: { adj, edges } }) {
  const nodes = [...adj.keys()];
  const node = renderDiagram({ kind: 'graph', nodes, edges });
  node.classList.add('gs-figure');
  const svg = node.querySelector('svg');
  const circles = svg.querySelectorAll('circle'), lines = svg.querySelectorAll('line');
  return {
    node,
    render(s) {
      circles.forEach((c, i) => {
        const v = nodes[i];
        c.classList.toggle('is-hl', v === s.u);
        c.classList.toggle('is-done', s.visited.has(v) && v !== s.u);
        c.classList.toggle('is-wait', s.frontier.has(v) && v !== s.u);
      });
      lines.forEach((l, i) => l.classList.toggle('is-tree', s.tree.has(key(...edges[i]))));
      svg.setAttribute('aria-label', `graph. ${s.u ? `Current vertex ${s.u}. ` : ''}Visited: ${list([...s.visited])}. Waiting: ${list([...s.frontier])}.`);
    },
  };
}

// The ring layout places vertices in order of appearance, so the default is typed to avoid crossings.
const fields = [
  { key: 'graph', label: 'Undirected edges', value: 'S-A, A-C, C-E, E-F, E-D, D-B, B-S, B-C', parse: parseGraph },
  { key: 's', label: 'Start at', value: 'S', short: true, parse: (t) => t },
];
const validate = ({ graph, s }) => (graph.adj.has(s) ? null : `“${s}” is not a vertex of this graph.`);
const examples = [
  { label: 'A tree', values: { graph: 'A-B, A-C, B-D, B-E, C-F', s: 'A' } },
  { label: 'Two components', values: { graph: 'A-B, B-C, D-E', s: 'A' } },
  { label: 'Everything connected', values: { graph: 'A-B, A-C, A-D, B-C, B-D, C-D', s: 'A' } },
];
const mode = (id, label, code, steps) => ({ id, label, code, steps, view, fields, validate, examples });

export const MODES = [mode('bfs', 'Breadth-first', BFS, bfsSteps), mode('dfs', 'Depth-first', DFS, dfsSteps)];

/** state: { mode?: 'bfs' | 'dfs' } */
export const mount = ({ mode: start } = {}) => createPlayer({ label: 'Graph search', modes: MODES, start });
