// Dijkstra visualizer: heap with lazy deletion (chapter 58, listing 1) on a small directed graph.
// The step generator is pure algorithm logic; view() only draws a step.
import { renderDiagram } from '../render/diagrams.js';
import { createPlayer } from './player.js';

const CODE = `def dijkstra(adj, s):
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                parent[v] = u
                heapq.heappush(heap, (nd, v))
    return dist, parent`;

const key = (a, b) => `${a}>${b}`;
const show = (d) => (d === Infinity ? '∞' : d);

/* Extra step fields read by the view:
   u        vertex being expanded        edge     [u, v] being relaxed
   settled  vertices already expanded    waiting  vertices with a live heap entry
   dist     Map of current estimates     tree     Set of "u>v" parent edges */
export function* dijkstraSteps({ graph: { adj }, s }) {
  const dist = new Map([...adj.keys()].map((v) => [v, Infinity])), parent = new Map(), settled = new Set();
  const heap = [[0, s]];
  dist.set(s, 0);
  // Ties break on the vertex name, as Python compares the (distance, vertex) tuples.
  const order = () => heap.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  const snap = (u = null, edge = null) => ({
    u, edge, settled: new Set(settled), dist: new Map(dist), tree: new Set([...parent].map(([v, p]) => key(p, v))),
    waiting: new Set(heap.filter(([d, v]) => d <= dist.get(v)).map(([, v]) => v)),
    state: [['heap (next first)', order().map(([d, v]) => `(${d}, ${v})`).join(' ') || 'empty'], ['dist', [...dist].map(([v, d]) => `${v}:${show(d)}`).join('  ')]],
  });
  yield { ...snap(), line: [2, 5], msg: `Every estimate starts at ∞ except ${s}, which is 0. The heap holds one entry.` };
  while (heap.length) {
    order();
    const [d, u] = heap.shift();
    if (d > dist.get(u)) {
      yield { ...snap(u), line: [8, 9], msg: `Pop (${d}, ${u}). It is stale: ${u} now has distance ${dist.get(u)}, found after this entry was pushed. Skip it.` };
      continue;
    }
    settled.add(u);
    yield { ...snap(u), line: 7, msg: `Pop (${d}, ${u}), the smallest entry. ${d} is final: any other route to ${u} would leave through a vertex that is already at least this far, and weights are not negative.` };
    for (const [v, w] of adj.get(u)) {
      const nd = d + w, old = dist.get(v);
      if (nd < old) {
        dist.set(v, nd);
        parent.set(v, u);
        heap.push([nd, v]);
        yield { ...snap(u, [u, v]), line: [13, 15], msg: `Relax ${u} → ${v}: ${d} + ${w} = ${nd}, better than ${show(old)}. Record it and push (${nd}, ${v}).${old === Infinity ? '' : ' The older entry stays in the heap and will be skipped.'}` };
      } else {
        yield { ...snap(u, [u, v]), line: [11, 12], msg: `Relax ${u} → ${v}: ${d} + ${w} = ${nd} is not better than ${old}. Nothing changes.` };
      }
    }
  }
  const missed = [...adj.keys()].filter((v) => !settled.has(v));
  yield { ...snap(), line: 16, done: true, answer: dist, msg: `The heap is empty. The highlighted edges are the shortest-path tree from ${s}.${missed.length ? ` Unreachable, so still ∞: ${missed.join(', ')}.` : ''}` };
}

/** "s>a:4, s>b:1, x" → vertices in order of first appearance, weighted edges, adjacency lists. */
export function parseWeighted(text) {
  const adj = new Map(), edges = [], have = new Set();
  const add = (v) => { if (!adj.has(v)) adj.set(v, []); };
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const m = /^([A-Za-z0-9]{1,2})(?:\s*-?>\s*([A-Za-z0-9]{1,2})\s*:\s*([-−]?\d+))?$/.exec(part);
    if (!m) throw new Error(`“${part}” is not an edge. Write edges like s>a:4 (from s to a, weight 4).`);
    const [, a, b, weight] = m;
    add(a);
    if (b === undefined) continue;
    const w = Number(weight.replace('−', '-'));
    if (w < 0) throw new Error(`“${part}” has a negative weight. Dijkstra is only correct when no weight is negative; Bellman-Ford handles those.`);
    if (w > 99) throw new Error('Use weights from 0 to 99.');
    if (a === b) throw new Error(`“${part}” is a self-loop, which this figure cannot draw.`);
    add(b);
    if (have.has(key(a, b))) throw new Error(`The edge ${a} → ${b} is listed twice.`);
    if (have.has(key(b, a))) throw new Error(`This figure cannot draw both ${a} → ${b} and ${b} → ${a}. Keep one direction.`);
    have.add(key(a, b));
    edges.push([a, b, w]);
    adj.get(a).push([b, w]);
  }
  if (adj.size < 1 || adj.size > 8) throw new Error('Use 1 to 8 vertices.');
  return { adj, edges };
}

function view({ graph: { adj, edges } }) {
  const nodes = [...adj.keys()];
  const node = renderDiagram({ kind: 'graph', nodes, edges, directed: true });
  node.classList.add('gs-figure');
  const svg = node.querySelector('svg');
  const circles = svg.querySelectorAll(':scope > circle'), lines = svg.querySelectorAll(':scope > line');
  return {
    node,
    render(s) {
      circles.forEach((c, i) => {
        const v = nodes[i];
        c.classList.toggle('is-hl', v === s.u);
        c.classList.toggle('is-done', s.settled.has(v) && v !== s.u);
        c.classList.toggle('is-wait', s.waiting.has(v) && !s.settled.has(v));
      });
      lines.forEach((l, i) => {
        const [a, b] = edges[i];
        l.classList.toggle('is-tree', s.tree.has(key(a, b)));
        l.classList.toggle('is-now', s.edge?.[0] === a && s.edge?.[1] === b);
      });
      svg.setAttribute('aria-label', `weighted directed graph. ${s.u ? `Current vertex ${s.u}. ` : ''}Distances: ${[...s.dist].map(([v, d]) => `${v} ${d === Infinity ? 'unknown' : d}`).join(', ')}.`);
    },
  };
}

// The lone names fix the ring order, so the chapter's running example draws like its figures.
const fields = [
  { key: 'graph', label: 'Directed edges, from>to:weight', value: 's, a, t, c, b, s>a:4, s>b:1, b>a:2, a>c:1, b>c:5, c>t:3, a>t:6', parse: parseWeighted },
  { key: 's', label: 'Start at', value: 's', short: true, parse: (t) => t },
];

export const MODES = [{
  id: 'dijkstra', label: 'Dijkstra', code: CODE, steps: dijkstraSteps, view, fields,
  validate: ({ graph, s }) => (graph.adj.has(s) ? null : `“${s}” is not a vertex of this graph.`),
  examples: [
    { label: 'Late improvement', values: { graph: 'A>B:10, A>C:1, C>D:1, D>B:1, B>E:2', s: 'A' } },
    { label: 'Unreachable vertex', values: { graph: 'A>B:2, C>B:1', s: 'A' } },
    { label: 'Negative weight', values: { graph: 'A>B:4, A>C:2, C>B:-3', s: 'A' } },
  ],
}];

export const mount = () => createPlayer({ label: 'Dijkstra’s algorithm', modes: MODES });
