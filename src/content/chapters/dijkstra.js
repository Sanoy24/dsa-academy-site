// Chapter 58 · Dijkstra's Algorithm. Data only (schema v1).
// Shortest Paths (chapter 57) set up relaxation, Lemma 1 (estimates are real walk weights),
// Lemma 2 (no tense edge ⇒ exact), optimal substructure and the algorithm-choice table.
// Heaps (26) gave heapq and lazy deletion; Greedy (47) gave "stays ahead". This chapter:
// the greedy rule and its invariant proof on the settled set, the negative-edge counterexample
// (textbook version wrong; lazy version right but exponential: 2^(n−1) expansions on an
// explicit family), lazy-deletion heapq with O((V + E) log V) justified, the O(V²) array
// version and its measured crossover, early exit, multi-source, state-space Dijkstra, other
// monotone path costs (bottleneck, probability), counting shortest paths (and why zero weights
// break it), A* and bidirectional search [Advanced]. Measured numbers: CPython 3.13.5.

const G = (nodes, edges, highlight = [], directed = true) => ({ kind: 'graph', nodes, edges, directed, highlight });
const A = (values, highlight = []) => ({ kind: 'array', values, highlight });
const Q = (values) => ({ kind: 'queue', values });

// Running example from chapter 57: δ = s 0, b 1, a 3, c 4, t 7.
const RUN_NODES = ['s', 'a', 't', 'c', 'b'];
const RUN_EDGES = [['s', 'a', 4], ['s', 'b', 1], ['b', 'a', 2], ['a', 'c', 1], ['b', 'c', 5], ['c', 't', 3], ['a', 't', 6]];
const RUN = (highlight = []) => G(RUN_NODES, RUN_EDGES, highlight);

const ADJ = `adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}`;

const NEG_NODES = ['s', 'a', 't', 'b'];
const NEG_EDGES = [['s', 'a', 1], ['s', 'b', 2], ['b', 'a', -2], ['a', 't', 1]];

export default {
  schemaVersion: 1,
  id: 'dijkstra',

  // A — objectives
  objectives: [
    'Run **Dijkstra\'s algorithm**: repeatedly settle the unsettled vertex with the smallest tentative distance and relax its out-edges; trace it by hand with the heap contents.',
    'Prove it correct for **non-negative weights** with an invariant on the settled set, and show with a counterexample exactly where a **negative edge** breaks the proof.',
    'Implement it with `heapq` and **lazy deletion** (heapq has no decrease-key), justify $O((V + E) log V)$ time and $O(V + E)$ space, and know when the $O(V²)$ array version is faster.',
    'Adapt it: **early exit** at a target, **multi-source** starts, **state-space** Dijkstra with extra state dimensions, other monotone path costs (bottleneck, probability), and **counting** shortest paths.',
    'Explain **A*** (Dijkstra with a consistent heuristic, as reduced weights) and **bidirectional** search with its correct stopping rule [Advanced].',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'shortest-paths-intro': 'Path weight and $δ(v)$; relaxation (`if dist[u] + w < dist[v]`); Lemma 1 (every estimate is the weight of a real walk, so never below $δ$); the triangle inequality; optimal substructure (prefixes of shortest paths are shortest); parents and path reconstruction; negative edges against negative cycles; and the choice table that sends non-negative weights here. The running example (s, a, b, c, t with $δ$ = 0, 3, 1, 4, 7) is reused.',
    'heaps': '`heapq.heappush` and `heappop` in $O(log n)$ on a list min-heap; tuples compare element by element, so `(distance, vertex)` orders by distance; and **lazy deletion**: leave an out-of-date entry in the heap and skip it when it is popped, because a binary heap cannot find an entry to change it.',
    'greedy': 'A greedy algorithm makes an irrevocable locally best choice; its proof shows the choice is safe, often by **staying ahead**. Dijkstra\'s choice (settle the closest unsettled vertex) is proved safe that way here.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Pour water into a network of pipes at the source, where each pipe takes a fixed time to fill. The water front reaches vertices in order of their distance: nothing 7 minutes away is wet before everything 6 minutes away is. **Dijkstra\'s algorithm** simulates that front. It keeps a set of **settled** vertices whose distances are known, and repeatedly settles the closest vertex not yet settled. Because pipes only add time, the closest unsettled vertex cannot be reached more cheaply through vertices that are farther away.' },
    { t: 'p', text: 'That one sentence is both the algorithm and the reason it needs non-negative weights: a negative weight would let a far vertex offer a shortcut back. With a binary heap the algorithm runs in $O((V + E) log V)$, fast enough for road networks with millions of junctions, and it is the default answer whenever an interview problem says "cheapest", "fastest" or "least effort" with non-negative costs.' },
    { t: 'predict', prompt: 'Running example: s→a 4, s→b 1, b→a 2, a→c 1, b→c 5, c→t 3, a→t 6. Dijkstra settles s first. Which vertex is settled third?', accept: ['a'], placeholder: 'vertex', explain: 'After s, the tentative distances are a 4 and b 1, so b is settled second. Relaxing b lowers a to 3 and sets c to 6; the smallest unsettled is now **a** (3). Then c (4), then t (7).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'The algorithm: settle the closest unsettled vertex', label: 'essential',
      blocks: [
        { t: 'p', text: 'Dijkstra\'s algorithm keeps the estimates `dist[v]` of [Shortest Paths](#shortest-paths-intro) (0 for $s$, $∞$ elsewhere) and a set $S$ of **settled** vertices, initially empty. Each step:' },
        { t: 'list', ordered: true, items: [
          'Pick the unsettled vertex $u$ with the smallest `dist[u]`. If it is $∞$, stop: the rest is unreachable.',
          'Settle it: add $u$ to $S$. Its distance will never change again.',
          'Relax every edge $u → v$: if `dist[u] + w < dist[v]`, lower `dist[v]` and set `parent[v] = u`.',
        ] },
        { t: 'p', text: 'Each vertex is settled once and each edge is relaxed once, when its tail is settled. The only question is how to find the minimum quickly: a binary heap gives $O(log V)$ per operation (listing 1), a plain scan gives $O(V)$ per step (listing 3). With all weights equal to 1, the vertices settle in BFS layers and Dijkstra computes the same distances as [Breadth-First Search](#bfs) with a costlier queue; 0-1 BFS is the version whose priority queue has only two keys.' },
        { t: 'figure', diagram: RUN(['s', 'b', 'a']), caption: 'Running example after three settlements: s (0), b (1), a (3). The unsettled estimates are c 4 (through a) and t 9 (through a); c is settled next, which lowers t to 7.' },
        { t: 'p', text: 'Order of settlement on the running example: s 0, b 1, a 3, c 4, t 7, **non-decreasing** in distance. That order is the heart of the proof.' },
      ],
    },
    {
      id: 'proof', title: 'Correctness: an invariant on the settled set', label: 'essential',
      blocks: [
        { t: 'p', text: 'Assume every weight is $≥ 0$. The claim is that each vertex is exact at the moment it is settled; since a settled vertex is never changed again, all distances are exact at the end.' },
        { t: 'callout', tone: 'proof', title: 'Theorem (the settled vertex is exact)', blocks: [
          { t: 'p', text: '**Invariant:** every settled vertex $x$ has `dist[x]` $= δ(x)$. It holds trivially while nothing is settled. The first vertex settled is $s$, with `dist[s]` $= 0 = δ(s)$ (no negative weights, so no path to $s$ is cheaper than the empty one).' },
          { t: 'p', text: '**Step.** Let $u$ be the unsettled vertex with the smallest estimate, about to be settled, and suppose for contradiction that `dist[u]` $> δ(u)$ (so $u$ is reachable). Take a shortest path $P$ from $s$ to $u$. It starts at the settled vertex $s$ and ends at the unsettled $u$, so it has a **first unsettled vertex** $y$, whose predecessor $x$ on $P$ is settled. When $x$ was settled, `dist[x]` $= δ(x)$ by the invariant, and the edge $x → y$ was relaxed, so `dist[y]` $≤ δ(x) + w(x, y) = δ(y)$; the equality holds because the prefix of $P$ up to $y$ is a shortest path (optimal substructure). The rest of $P$, from $y$ to $u$, has weight $≥ 0$ **because weights are non-negative**, so $δ(y) ≤ δ(u)$. Together: `dist[y]` $≤ δ(y) ≤ δ(u) <$ `dist[u]`. But $u$ was chosen with the smallest estimate among unsettled vertices, so `dist[u]` $≤$ `dist[y]`. Contradiction; hence `dist[u]` $= δ(u)$. ∎' },
        ] },
        { t: 'p', text: '**Termination.** If the smallest remaining estimate is $∞$, every unsettled vertex is unreachable: on a path from $s$ to a reachable unsettled $v$, the first unsettled vertex has a settled predecessor whose edge was relaxed, so its estimate is finite. So when the algorithm stops, settled vertices are exact and the others have `dist` $= ∞ = δ$.' },
        { t: 'p', text: '**As a greedy proof.** The choice "settle the closest" is irrevocable, and the argument is a **stays-ahead** argument ([Greedy Algorithms](#greedy)): any competing route to $u$ has to cross the frontier at some $y$, and at the crossing it is already at least as expensive as Dijkstra\'s route to $u$; non-negative weights mean it can only fall further behind. A consequence used below: vertices are settled in **non-decreasing** order of distance, since each new estimate is `dist[u] + w ≥ dist[u]`.' },
      ],
    },
    {
      id: 'negative', title: 'Why one negative edge breaks it', label: 'essential',
      blocks: [
        { t: 'p', text: 'The proof used non-negativity once: "the rest of $P$, from $y$ to $u$, has weight $≥ 0$". With a negative edge, a route through a farther vertex can come back cheaper.' },
        { t: 'callout', tone: 'counterexample', title: 'Four vertices, one negative edge', blocks: [
          { t: 'p', text: 'Edges s → a (1), s → b (2), b → a (−2), a → t (1). The textbook algorithm settles s, then a at 1 (smaller than b\'s 2) and relaxes a → t to 2, then b at 2. Relaxing b → a would give a 0, but a is already settled and is never revisited. Output: a 1 and t 2. Truth: a 0 (s → b → a) and t 1. Listing 2 prints both.' },
        ] },
        { t: 'figure', diagram: G(NEG_NODES, NEG_EDGES, ['a', 't']), caption: 'The counterexample. a is settled at 1 before b reveals the route s → b → a of weight 0; t inherits the wrong value.' },
        { t: 'p', text: '**The lazy heap version is different, and still not a fix.** Listing 1 does not keep a settled set: it skips an entry only if it is out of date, and it relaxes any edge that improves a distance. On the counterexample it lowers a to 0, pushes it again, re-expands it and fixes t: the answers are right. In fact, with no negative cycle it always ends with correct distances (when the heap is empty no edge is tense, so Lemma 2 applies). But the guarantee that each vertex is expanded once is gone, and with it the running time. On the graph with vertices $0 … n − 1$ and edges $i → j$ for $i < j$, of weight $2^(n−j)$ from 0 and $2^(n−j) − 2^(n−i+1)$ from $i ≥ 1$ (a DAG, so no negative cycle), it expands vertices $2^(n−1)$ times: 16 for $n = 5$, 512 for $n = 10$ and 524,288 for $n = 20$ (0.64 s, measured), against 20 expansions without negative edges.' },
        { t: 'p', text: 'So with negative edges: use [Bellman-Ford](#bellman-ford) ($O(V · E)$), or relaxation in topological order if the graph is a DAG. Adding a constant to every weight to make them non-negative does **not** work, because it penalises paths with more edges: s → t of weight 1 against s → a → t of weights $−2$ and $2$ (total 0). Add 2 to everything and the direct edge (3) beats the two-edge path (4). The correct reweighting uses vertex potentials, not a constant (Johnson\'s algorithm, [Bellman-Ford](#bellman-ford)).' },
      ],
    },
    {
      id: 'heap', title: 'The heap version: lazy deletion and its cost', label: 'essential',
      blocks: [
        { t: 'p', text: 'The textbook description lowers a key inside the priority queue ("decrease-key"). Python\'s `heapq` cannot: it has no way to find an entry in the list. The standard workaround is **lazy deletion**: push a new entry `(new_dist, v)` every time `dist[v]` improves, leave the old one in the heap, and when an entry `(d, u)` is popped with `d > dist[u]`, **skip** it, since $u$ was improved after that entry was pushed (listing 1).' },
        { t: 'list', items: [
          '**Each vertex is expanded once.** Entries for $v$ are pushed with strictly decreasing distances (only strict improvements push). The heap pops the smallest first, so the first entry popped for $v$ carries the final value, and every later entry for $v$ has a larger distance and is skipped.',
          '**At most $E + 1$ pushes.** One for the source, and one per successful relaxation; each edge is relaxed once, when its tail is expanded. So the heap never holds more than $E + 1$ entries.',
          '**Time.** At most $E + 1$ pushes and pops, each $O(log(E + 1))$, plus $O(V + E)$ for the scans. Since $E ≤ V²$, $log E ≤ 2 log V$, so the total is $O((V + E) log V)$. **Space** $O(V + E)$ for the heap in the worst case, plus the graph.',
          '**Measured** on a random directed graph with $V = 10⁵$ and $E = 5 × 10⁵$ (weights 1 to 100): 1.1 to 1.25 s, with 143,168 pushes, far below the bound $E + 1 = 500,001$, because most relaxations do not improve anything.',
        ] },
        { t: 'p', text: '**Ties and comparisons.** Entries are tuples, so equal distances compare the vertices next. That is fine for numbers and strings; for objects that do not support `<`, push `(d, counter, v)` with a running counter. **Decrease-key heaps** (an indexed heap with a position map, [Heaps](#heaps)) keep at most $V$ entries; a Fibonacci heap brings the bound to $O(E + V log V)$, which matters in theory and rarely in Python practice [Advanced].' },
      ],
    },
    {
      id: 'dense', title: 'The O(V²) array version for dense graphs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Without a heap, find the minimum by scanning all unsettled vertices: $O(V)$ per step, $V$ steps, plus $O(E)$ relaxations, so $O(V² + E) = O(V²)$ (listing 3). With an adjacency matrix the relaxation step also scans a full row, still $O(V²)$. The comparison with the heap is $V²$ against $E log V$:' },
        { t: 'table', head: ['graph', 'heap $O((V + E) log V)$', 'array $O(V²)$', 'measured'], rows: [
          ['sparse, $V = 5000$, $E = 25,000$', '≈ $3 × 10⁵$ heap steps', '$2.5 × 10⁷$ scan steps', 'heap 0.03 s, array 3.0 s'],
          ['complete, $V = 2000$, random weights', 'only 12,972 pushes (few improvements)', '$4 × 10⁶$', 'heap 0.6–0.7 s, matrix 1.2–1.4 s'],
          ['complete DAG, $V = 2000$, every edge improves', '1,999,001 pushes', '$4 × 10⁶$', 'heap 12.2 s, matrix 0.94 s'],
        ] },
        { t: 'p', text: 'Theory says: for dense graphs ($E$ near $V²$) the array version wins, because $V² < E log V$. Practice adds a twist: the heap only pays for **successful** relaxations, and with random weights few relaxations succeed, so the heap held up even on a complete graph. The last row is built so that every edge improves its head (edge $i → j$ of weight $2(n − i) + j$, plus $i → i + 1$ of weight 1), and there the array version is 13 times faster. Use the array version when the graph is dense **and** given as a matrix, or when $V$ is a few thousand and $E$ is near $V²$.' },
      ],
    },
    {
      id: 'early', title: 'Early exit, multi-source and single-destination', label: 'essential',
      blocks: [
        { t: 'p', text: '**Early exit.** For one target $t$, stop when $t$ is **popped** (a non-stale entry): by the theorem its distance is then final. Do **not** stop when $t$ is first relaxed or pushed: in the running example t is first reached at 9 (through a), and only later lowered to 7 (through c). On a random graph with $V = 10⁵$ and $E = 5 × 10⁵$, stopping at a random target expanded about 45,000 vertices on average, out of about 99,000 reachable: about half the work, since the target\'s position in the settlement order is roughly uniform.' },
        { t: 'p', text: '**Multi-source.** For "distance to the nearest of several sources", put every source in the heap at distance 0 (listing 4). This is Dijkstra from a virtual super-source with an edge of weight 0 to each source, the same argument as multi-source BFS. If sources have start costs (a depot that opens late, a server already loaded), give each source its cost as initial distance: the super-source edges carry those weights.' },
        { t: 'p', text: '**Single-destination.** "Distance from every vertex to $t$" is Dijkstra from $t$ on the **reversed** graph. Problems that combine several of these, such as the mastery challenge, run Dijkstra two or three times and combine the arrays.' },
      ],
    },
    {
      id: 'state', title: 'State-space Dijkstra: extra dimensions in the vertex', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many "cheapest route" problems carry extra information that changes what is possible next: coupons left, fuel in the tank, keys collected, edges used so far, the time of day modulo a period. The fix is the same as in BFS: make that information part of the **state**. A state is a pair `(vertex, extra)`, an edge of the state graph is one move with its cost, and Dijkstra runs on the state graph unchanged (listing 5).' },
        { t: 'list', items: [
          '**Count the states.** With $k$ coupons, $V(k + 1)$ states and up to $2E(k + 1)$ transitions: $O(k E log(k V))$. Do this before coding; it is also the complexity answer.',
          '**Stop at the first popped state whose vertex is the target**, whatever its extra part: it is the cheapest of all target states, because states are popped in non-decreasing cost.',
          '**Weights must still be non-negative** in the state graph. A free move (weight 0) is fine.',
          '**Dominance pruning** [Advanced]: a state with more coupons left and no larger cost dominates one with fewer; skipping dominated states is an optimisation, never needed for correctness.',
        ] },
        { t: 'h', text: 'Other path costs' },
        { t: 'p', text: 'The proof used only two properties of "weight of a path": extending a path never makes it cheaper, and if $P$ is no worse than $Q$ then $P$ plus an edge is no worse than $Q$ plus the same edge. Any path cost with both properties works with the same algorithm, replacing `d + w` by the new combination:' },
        { t: 'table', head: ['path cost', 'combine', 'goal', 'example'], rows: [
          ['sum of weights $≥ 0$', '`d + w`', 'minimise', 'travel time'],
          ['largest edge on the path (bottleneck)', '`max(d, w)`', 'minimise', 'path with minimum effort (practice problem 3)'],
          ['product of probabilities in $[0, 1]$', '`d * p`', 'maximise (max-heap: push `-d`)', 'path with maximum probability (problem 2)'],
          ['smallest edge on the path (widest path)', '`min(d, w)`', 'maximise', 'maximum bandwidth route'],
        ] },
        { t: 'p', text: 'A product of probabilities can also be turned into a sum: $−log p ≥ 0$ for $p ≤ 1$, and maximising a product is minimising the sum of $−log p$. Working with the product directly avoids the logarithms and their rounding.' },
      ],
    },
    {
      id: 'counting', title: 'Counting shortest paths', label: 'essential',
      blocks: [
        { t: 'p', text: 'To count the shortest paths from $s$ to every vertex, keep `ways[v]` alongside `dist[v]`. When $u$ is expanded, for each edge $u → v$: if `dist[u] + w < dist[v]`, the old paths to $v$ were not shortest, so set `ways[v] = ways[u]`; if it is **equal**, these are additional shortest paths, so `ways[v] += ways[u]` (practice problem 5).' },
        { t: 'p', text: 'This needs `ways[u]` to be **complete** when $u$ is expanded: every predecessor of $u$ on a shortest path must have been expanded earlier. With **positive** weights a predecessor $p$ has $δ(p) = δ(u) − w < δ(u)$, so it is settled strictly earlier. With **zero-weight** edges a predecessor can have the same distance and be popped later; the count is then wrong (the pitfall section shows a four-vertex example). Zero weights need the counting done afterwards, over the "tight-edge" DAG in order of distance with the zero-weight parts ordered topologically.' },
      ],
    },
    {
      id: 'astar', title: 'A* and bidirectional search', label: 'advanced',
      blocks: [
        { t: 'p', text: '**A*** speeds up a single-pair search by preferring vertices that look closer to the target. It needs a **heuristic** $h(v)$, an estimate of the remaining distance to $t$, and orders the heap by $f(v) = dist(v) + h(v)$ instead of $dist(v)$ (listing 6). On a grid with unit moves, the Manhattan distance to the target is a natural $h$.' },
        { t: 'callout', tone: 'proof', title: 'A* is Dijkstra on reduced weights', blocks: [
          { t: 'p', text: 'Call $h$ **consistent** if $h(t) = 0$ and $h(u) ≤ w(u, v) + h(v)$ for every edge (a triangle inequality for the estimate). Define $w′(u, v) = w(u, v) − h(u) + h(v)$, which is $≥ 0$ by consistency. Along any path from $s$ to $v$ the $h$ terms telescope: $w′(P) = w(P) − h(s) + h(v)$. So for a fixed end vertex, the order of paths by $w′$ is the order by $w$, and Dijkstra with weights $w′$ (non-negative, hence correct) settles $v$ with $dist′(v) = δ(v) − h(s) + h(v)$, which is exactly A*\'s key $f(v)$ minus the constant $h(s)$. A consistent heuristic therefore never makes A* wrong, and a vertex popped by A* is final. With $h = 0$, A* is Dijkstra.' },
        ] },
        { t: 'p', text: 'How much it helps depends on $h$. Measured on a 300 × 300 grid from the middle of the left edge to the middle of the right edge: with unit moves, Dijkstra expanded 67,351 cells and A* with Manhattan distance 300 (only the straight row, since every other cell has a larger $f$). With random entry costs 1 to 9 the same heuristic (Manhattan times the minimum cost 1) is weak: 84,067 against 72,649 expansions. A heuristic that overestimates (is not admissible) can return a non-shortest path.' },
        { t: 'p', text: '**Bidirectional Dijkstra** runs one search forwards from $s$ and one backwards from $t$ (on the reversed graph), alternating. The tempting stopping rule, "stop when some vertex is settled by both searches", is **wrong**. Undirected triangle: s – t of weight 5, s – m of weight 3, m – t of weight 4. The forward search settles s (0), the backward search t (0), then forward settles m (3), backward settles m (4): m is settled by both, and $3 + 4 = 7$, but the edge s – t gives 5. The correct rule keeps $μ$, the best $s ⇝ t$ weight seen so far: whenever an edge $u → v$ is relaxed, combine the forward estimate of $u$, $w(u, v)$ and the backward estimate of $v$. Stop when the two heap tops sum to at least $μ$; then $μ$ is the answer. On road networks each search covers roughly a disc of half the radius, and the area, so the work, drops by about half; the large speed-ups in mapping software come from preprocessing (contraction hierarchies, landmarks), which is beyond this course.' },
      ],
    },
    {
      id: 'uses', title: 'Strengths, weaknesses and real uses', label: 'essential',
      blocks: [
        { t: 'table', head: ['', 'Dijkstra', 'alternatives'], rows: [
          ['weights', 'non-negative only', 'negative edges: [Bellman-Ford](#bellman-ford); DAG: topological order'],
          ['time', '$O((V + E) log V)$ heap, $O(V²)$ array', 'BFS / 0-1 BFS $O(V + E)$ for unit / 0-1 weights'],
          ['single pair', 'early exit; A* with a good heuristic', 'bidirectional search'],
          ['all pairs', '$V$ runs: $O(V (V + E) log V)$', '[Floyd-Warshall](#floyd-warshall) $O(V³)$ for dense graphs'],
        ] },
        { t: 'list', items: [
          '**Real uses:** route planning (as the base of A* and contraction hierarchies), link-state routing protocols (OSPF and IS-IS run Dijkstra on the network map at every router), robot and game path-finding (A*), and as a subroutine: Johnson\'s all-pairs algorithm and min-cost flow both run Dijkstra on reweighted graphs.',
          '**Relatives:** Prim\'s minimum spanning tree algorithm has the same structure, with the key "cheapest edge into the tree" instead of "distance from s" ([Minimum Spanning Trees](#mst)). Uniform-cost search in AI is Dijkstra with early exit on an implicit graph.',
          '**Weaknesses:** no negative weights; one number per path (several criteria need extra state or a different algorithm); and on unweighted or 0/1 graphs it wastes a log factor over BFS.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'dijkstra', caption: 'The running example, step by step. Before each pop, predict which vertex comes next and whether the entry is stale. Highlighted edges form the current shortest-path tree; try your own graph as well.' },
    { diagram: RUN(['s', 'b', 'a', 'c', 't']), caption: 'Dijkstra on the running example settles s 0, b 1, a 3, c 4, t 7 (highlighted: the shortest path to t).' },
    { diagram: Q(['(4,a)', '(4,c)', '(6,c)', '(9,t)']), caption: 'The heap right after a is expanded, listed in pop order as (distance, vertex). (4, a) is stale (a was lowered to 3 and already expanded) and so is (6, c) (c was lowered to 4); both are skipped when popped.' },
    { diagram: G(NEG_NODES, NEG_EDGES, ['a', 't']), caption: 'The negative-edge counterexample. The textbook algorithm settles a at 1 and never revisits it after b reveals s → b → a of weight 0.' },
    { diagram: A(['s:0', 'b:1', 'a:3', 'c:4', 't:7'], [0, 1, 2, 3, 4]), caption: 'Settlement order: distances are non-decreasing, a consequence of the invariant with non-negative weights.' },
  ],

  // F — code
  code: [
    {
      id: 'dijkstra', title: 'Dijkstra with heapq and lazy deletion',
      code: `import heapq

INF = float('inf')

${ADJ}

def dijkstra(adj, s):
    """Shortest distances from s. Every weight must be >= 0."""
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                     # stale entry: u was improved after this push
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                parent[v] = u
                heapq.heappush(heap, (nd, v))
    return dist, parent

def path_to(parent, s, t):
    path = [t]
    while path[-1] != s:
        p = parent[path[-1]]
        if p is None:
            return None
        path.append(p)
    return path[::-1]

dist, parent = dijkstra(adj, 's')
print(dist)
print(path_to(parent, 's', 't'))
# {'s': 0, 'a': 3, 'b': 1, 'c': 4, 't': 7}
# ['s', 'b', 'a', 'c', 't']`,
      walkthrough: [
        { lines: [13, 18], text: 'Estimates as in chapter 57; the heap starts with the source. An entry `(d, u)` means "u could be reached at cost d when this was pushed".' },
        { lines: [19, 22], text: 'Pop the smallest entry. If it is larger than the current `dist[u]`, a better entry for $u$ was pushed and already popped: skip. Otherwise $u$ is being expanded for the first and only time, and `d` $=$ `dist[u]` $= δ(u)$.' },
        { lines: [23, 28], text: 'Relax each out-edge. A strict improvement records the parent and pushes a new entry; the old entry for $v$ stays in the heap and will be skipped.' },
        { lines: [31, 38], text: 'Path reconstruction, unchanged from chapter 57.' },
      ],
      tests: [
        { input: 'dijkstra({"x": []}, "x")[0]', expected: "{'x': 0}" },
        { input: 'dijkstra(adj, "b")[0]', expected: "{'s': inf, 'a': 2, 'b': 0, 'c': 3, 't': 6}" },
        { input: 'path_to(dijkstra(adj, "c")[1], "c", "a")', expected: 'None' },
        { input: 'dijkstra({"a": [("b", 0)], "b": [("a", 0)]}, "a")[0]', expected: "{'a': 0, 'b': 0}" },
      ],
    },
    {
      id: 'negative', title: 'A negative edge: the textbook version is wrong, the lazy version is slow',
      code: `import heapq

INF = float('inf')

def dijkstra_textbook(adj, s):
    """Settles each vertex once (a done set) and never revisits it."""
    dist = {v: INF for v in adj}
    dist[s] = 0
    done = set()
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if u in done:
            continue
        done.add(u)
        for v, w in adj[u]:
            if v not in done and d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist

def dijkstra_lazy(adj, s):
    """Listing 1 (no done set), also counting expansions."""
    dist = {v: INF for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    expansions = 0
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        expansions += 1
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return dist, expansions

neg = {'s': [('a', 1), ('b', 2)], 'a': [('t', 1)], 'b': [('a', -2)], 't': []}
print(dijkstra_textbook(neg, 's'))
print(dijkstra_lazy(neg, 's'))
# {'s': 0, 'a': 1, 'b': 2, 't': 2}
# ({'s': 0, 'a': 0, 'b': 2, 't': 1}, 5)

def bad_family(n):
    """A DAG on 0..n-1 with negative edges: the lazy version expands 2^(n-1) times."""
    return {i: [(j, 2 ** (n - j) if i == 0 else 2 ** (n - j) - 2 ** (n - i + 1))
                for j in range(i + 1, n)] for i in range(n)}

for n in (5, 10, 15):
    print(n, dijkstra_lazy(bad_family(n), 0)[1])
# 5 16
# 10 512
# 15 16384`,
      walkthrough: [
        { lines: [5, 20], text: 'The textbook version: once a vertex is in `done`, it is never improved. Correct for non-negative weights, where a settled distance cannot be beaten.' },
        { lines: [39, 43], text: 'It settles a at 1 before b (2) reveals s → b → a of weight 0, so a and t are wrong. The lazy version re-expands a after the improvement and gets the right answer, with 5 expansions for 4 vertices.' },
        { lines: [45, 54], text: 'An explicit family where the lazy version stays correct but expands vertices $2^(n−1)$ times: vertex $i$ is expanded $2^(i−1)$ times, like the bits of a binary counter. With non-negative weights it would be $n$.' },
      ],
      tests: [
        { input: 'dijkstra_lazy(bad_family(20), 0)[1]', expected: '524288' },
        { input: 'dijkstra_textbook({"s": [("a", 3)], "a": []}, "s")', expected: "{'s': 0, 'a': 3}" },
      ],
    },
    {
      id: 'dense', title: 'The O(V²) version on an adjacency matrix',
      code: `INF = float('inf')

def dijkstra_dense(W, s):
    """W[u][v] is the weight of u -> v, or None. O(V^2) time, no heap."""
    n = len(W)
    dist = [INF] * n
    dist[s] = 0
    done = [False] * n
    for _ in range(n):
        u, best = -1, INF
        for x in range(n):                    # a linear scan replaces the heap
            if not done[x] and dist[x] < best:
                u, best = x, dist[x]
        if u == -1:
            break                             # everything left is unreachable
        done[u] = True
        for v in range(n):
            w = W[u][v]
            if w is not None and best + w < dist[v]:
                dist[v] = best + w
    return dist

# The running example with s, a, b, c, t = 0, 1, 2, 3, 4
N = None
W = [[N, 4, 1, N, N],
     [N, N, N, 1, 6],
     [N, 2, N, 5, N],
     [N, N, N, N, 3],
     [N, N, N, N, N]]
print(dijkstra_dense(W, 0))   # [0, 3, 1, 4, 7]`,
      walkthrough: [
        { lines: [9, 15], text: '$V$ steps, each scanning all $V$ vertices for the unsettled minimum: $O(V²)$ in total, independent of $E$.' },
        { lines: [16, 20], text: 'Settle and relax a whole matrix row, another $V$ per step. Here a settled vertex is never improved, so negative weights would give wrong answers exactly as in listing 2.' },
      ],
      tests: [
        { input: 'dijkstra_dense([[None]], 0)', expected: '[0]' },
        { input: 'dijkstra_dense([[None, 5], [None, None]], 1)', expected: '[inf, 0]' },
        { input: 'dijkstra_dense(W, 2)', expected: '[inf, 2, 0, 3, 6]' },
      ],
    },
    {
      id: 'variants', title: 'Early exit, the wrong early exit, and multiple sources',
      code: `import heapq

INF = float('inf')

${ADJ}

def shortest_to(adj, s, t):
    """Stop as soon as t is popped: its distance is final then."""
    dist = {s: 0}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        if u == t:
            return d
        for v, w in adj[u]:
            if d + w < dist.get(v, INF):
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return INF

def stop_on_first_relax(adj, s, t):
    """WRONG: returns the first estimate t receives."""
    dist = {s: 0}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist.get(v, INF):
                if v == t:
                    return d + w
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return INF

def nearest_source(adj, sources):
    """Distance from the nearest source: every source starts at 0."""
    dist = {v: INF for v in adj}
    heap = []
    for s in sources:
        dist[s] = 0
        heap.append((0, s))
    heapq.heapify(heap)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return dist

print(shortest_to(adj, 's', 't'))           # 7
print(stop_on_first_relax(adj, 's', 't'))   # 9
print(nearest_source(adj, ['s', 'c']))      # {'s': 0, 'a': 3, 'b': 1, 'c': 0, 't': 3}`,
      walkthrough: [
        { lines: [13, 27], text: 'Early exit after the pop. A `dict` with `get` only stores reached vertices, which also suits implicit graphs whose vertex set is never listed.' },
        { lines: [29, 43], text: 'The wrong version answers the moment t gets its first estimate: 9 through a, before c is settled and lowers it to 7.' },
        { lines: [45, 61], text: 'Multi-source: all sources at distance 0 in one heap, the super-source argument. t is 3 from c; a is still 3 from s.' },
      ],
      tests: [
        { input: 'shortest_to(adj, "s", "s")', expected: '0' },
        { input: 'shortest_to(adj, "t", "s")', expected: 'inf' },
        { input: 'nearest_source(adj, [])["a"]', expected: 'inf' },
        { input: 'nearest_source(adj, ["b"])', expected: "{'s': inf, 'a': 2, 'b': 0, 'c': 3, 't': 6}" },
      ],
    },
    {
      id: 'state', title: 'State-space Dijkstra: at most k free edges',
      code: `import heapq

INF = float('inf')

def cheapest_with_free_edges(n, edges, s, t, k):
    """Directed edges (u, v, w) with w >= 0. Up to k edges may be taken for free.
    A state is (vertex, free edges used so far)."""
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = {(s, 0): 0}
    heap = [(0, s, 0)]
    while heap:
        d, u, used = heapq.heappop(heap)
        if d > dist[(u, used)]:
            continue
        if u == t:
            return d                          # first popped state at t is the cheapest
        for v, w in adj[u]:
            moves = [(d + w, used)]           # pay for the edge
            if used < k:
                moves.append((d, used + 1))   # or use one free pass
            for nd, nused in moves:
                if nd < dist.get((v, nused), INF):
                    dist[(v, nused)] = nd
                    heapq.heappush(heap, (nd, v, nused))
    return -1

edges = [(0, 1, 10), (1, 2, 10), (0, 2, 25), (2, 3, 5)]
print(cheapest_with_free_edges(4, edges, 0, 3, 0))   # 25
print(cheapest_with_free_edges(4, edges, 0, 3, 1))   # 5
print(cheapest_with_free_edges(4, edges, 0, 3, 2))   # 0`,
      walkthrough: [
        { lines: [11, 12], text: 'States are `(vertex, used)`; the heap holds `(cost, vertex, used)`. There are $n(k + 1)$ states.' },
        { lines: [17, 18], text: 'States leave the heap in non-decreasing cost, so the first one at $t$ wins, whatever its `used` value.' },
        { lines: [19, 26], text: 'Each edge gives up to two transitions: pay $w$ and keep `used`, or pay 0 and use one pass. Both have non-negative cost, so Dijkstra applies to the state graph.' },
        { lines: [29, 32], text: 'No pass: 0 → 1 → 2 → 3 costs 25 (ties with the direct edge plus 5). One pass: take 0 → 2 for free, then pay 5. Two passes: free all the way.' },
      ],
      tests: [
        { input: 'cheapest_with_free_edges(2, [], 0, 1, 3)', expected: '-1' },
        { input: 'cheapest_with_free_edges(1, [], 0, 0, 0)', expected: '0' },
        { input: 'cheapest_with_free_edges(3, [(0, 1, 7), (1, 2, 1), (0, 2, 9)], 0, 2, 1)', expected: '0' },
      ],
    },
    {
      id: 'astar', title: 'A* on a grid against Dijkstra [Advanced]',
      code: `import heapq

INF = float('inf')

def grid_search(grid, start, goal, use_heuristic):
    """Unit moves through '.' cells. Returns (distance, cells expanded)."""
    R, C = len(grid), len(grid[0])
    def h(cell):                              # Manhattan distance: consistent for unit moves
        return abs(cell[0] - goal[0]) + abs(cell[1] - goal[1]) if use_heuristic else 0
    g = {start: 0}
    heap = [(h(start), 0, start)]             # (f = g + h, g, cell)
    expanded = 0
    while heap:
        f, d, (r, c) = heapq.heappop(heap)
        if d > g[(r, c)]:
            continue
        expanded += 1
        if (r, c) == goal:
            return d, expanded
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '.':
                if d + 1 < g.get((nr, nc), INF):
                    g[(nr, nc)] = d + 1
                    heapq.heappush(heap, (d + 1 + h((nr, nc)), d + 1, (nr, nc)))
    return -1, expanded

open_grid = ['.' * 41] * 41
print(grid_search(open_grid, (20, 0), (20, 40), False))   # (40, 1241)
print(grid_search(open_grid, (20, 0), (20, 40), True))    # (40, 41)

walled = ['.' * 41] * 10 + ['.' * 20 + '#' + '.' * 20] * 21 + ['.' * 41] * 10
print(grid_search(walled, (20, 0), (20, 40), False))      # (62, 1660)
print(grid_search(walled, (20, 0), (20, 40), True))       # (62, 922)`,
      walkthrough: [
        { lines: [8, 9], text: 'Manhattan distance never overestimates with unit moves and changes by at most 1 per move, so it is consistent: A* stays exact.' },
        { lines: [11, 11], text: 'The heap orders by $f = g + h$. Ties are broken by smaller $g$, the next tuple element.' },
        { lines: [27, 29], text: 'On an open grid only the cells of the straight row have the minimum $f = 40$, so A* expands just those 41; Dijkstra expands every cell closer than 40 and some of those tied with the target: 1,241 cells.' },
        { lines: [31, 33], text: 'A wall in the middle column forces a detour of 22 extra moves round its end. A* still expands fewer cells (922 against 1,660), and both report the same distance.' },
      ],
      tests: [
        { input: 'grid_search(["."], (0, 0), (0, 0), True)', expected: '(0, 1)' },
        { input: 'grid_search([".#."], (0, 0), (0, 2), True)[0]', expected: '-1' },
        { input: 'grid_search(walled, (20, 0), (20, 40), True)[0] == grid_search(walled, (20, 0), (20, 40), False)[0]', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Dijkstra, binary heap (lazy deletion)', best: '$O(1)$ with early exit at the source', average: '$O((V + E) log V)$', worst: '$O((V + E) log V)$', space: '$O(V + E)$', why: 'At most $E + 1$ pushes and pops at $O(log E) = O(log V)$ each (since $E ≤ V²$); every vertex expanded once, every edge relaxed once.' },
      { operation: 'Dijkstra, array scan', worst: '$O(V²)$', space: '$O(V)$', why: '$V$ steps, each scanning $V$ vertices for the minimum; relaxations add $O(E) ⊆ O(V²)$.' },
      { operation: 'Dijkstra, decrease-key binary heap', worst: '$O((V + E) log V)$', space: '$O(V)$', why: 'At most $V$ entries; $E$ decrease-keys at $O(log V)$.' },
      { operation: 'Dijkstra, Fibonacci heap [Advanced]', worst: '$O(E + V log V)$', space: '$O(V)$', why: 'Amortised $O(1)$ decrease-key, $O(log V)$ extract-min.' },
      { operation: 'state-space Dijkstra ($k + 1$ layers)', worst: '$O(k E log(k V))$', space: '$O(k (V + E))$', why: '$V(k + 1)$ states and up to $2E(k + 1)$ transitions.' },
      { operation: 'lazy version with negative edges', worst: 'exponential ($2^(n−1)$ expansions on the explicit family)', space: 'one heap entry per successful relaxation', why: 'A vertex is re-expanded every time it improves; the binary-counter family makes it improve $2^(i−1)$ times.' },
      { operation: 'path reconstruction', worst: '$O(k)$', space: '$O(k)$', why: 'One parent step per edge of the path.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The heap bound counts every edge as a push, but only successful relaxations push: 143,168 pushes for $E = 5 × 10⁵$ on a random graph, 12,972 for $E ≈ 4 × 10⁶$ on a random complete graph. That is why the heap beat the $O(V²)$ scan on a complete graph with random weights (0.7 s against 1.2 s at $V = 2000$) and lost only when every edge was built to improve (12.2 s against 0.94 s). Early exit saved about half the work for random targets.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Dijkstra on the running example, heap by heap', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 from s. Show the heap (in pop order) after each expansion and mark the stale entries.' }],
      steps: [
        { text: 'Start: heap [(0, s)]. Pop s: relax s → a (4) and s → b (1).', state: Q(['(1,b)', '(4,a)']) },
        { text: 'Pop (1, b): relax b → a: $1 + 2 = 3 < 4$, so a = 3, push (3, a); b → c: c = 6, push (6, c). The old (4, a) stays.', state: Q(['(3,a)', '(4,a)', '(6,c)']) },
        { text: 'Pop (3, a): relax a → c: $3 + 1 = 4 < 6$, push (4, c); a → t: t = 9, push (9, t).', state: Q(['(4,a)', '(4,c)', '(6,c)', '(9,t)']) },
        { text: 'Pop (4, a): stale (dist[a] = 3), skip. Pop (4, c): relax c → t: $4 + 3 = 7 < 9$, push (7, t).', state: Q(['(6,c)', '(7,t)', '(9,t)']) },
        { text: 'Pop (6, c): stale. Pop (7, t): expand t (no edges). Pop (9, t): stale. Heap empty.', state: Q([]) },
        { text: 'Expanded in order s 0, b 1, a 3, c 4, t 7: non-decreasing. 8 pushes for 7 edges: the bound $E + 1$ is met exactly here, since every relaxation succeeded.', state: RUN(['s', 'b', 'a', 'c', 't']) },
      ],
      takeaway: 'Each vertex is expanded once, at its final distance; stale entries cost a pop each and nothing else.',
    },
    {
      title: 'Locating the failure with a negative edge', level: 'easy',
      problem: [{ t: 'p', text: 'Run the textbook version (listing 2) on s → a (1), s → b (2), b → a (−2), a → t (1), and point to the step of the correctness proof that fails.' }],
      steps: [
        { text: 'Settle s. Estimates a 1, b 2.', state: G(NEG_NODES, NEG_EDGES, ['s']) },
        { text: 'Settle a at 1 (the smaller). Relax a → t: t = 2.', state: G(NEG_NODES, NEG_EDGES, ['s', 'a']) },
        { text: 'Settle b at 2. The edge b → a would give a $2 − 2 = 0$, but a is settled. Then settle t at 2.' },
        { text: 'The proof said: any path to a leaves $S = {s}$ at a first unsettled vertex $y$, and the rest of the path weighs $≥ 0$. For the path s → b → a, $y$ = b with estimate 2 ≥ 1, but the rest (b → a) weighs −2, so the path costs 0 < 1. The step "rest $≥ 0$" is exactly what failed.' },
      ],
      takeaway: 'Non-negativity is used in one place: a path cannot get cheaper after it crosses the frontier. A negative edge breaks exactly that.',
    },
    {
      title: 'Minimum effort as a bottleneck path', level: 'medium',
      problem: [{ t: 'p', text: 'Heights `[[1, 2, 2], [3, 8, 2], [5, 3, 5]]`. The effort of a route is the largest absolute height difference between consecutive cells. Find the minimum effort from the top-left to the bottom-right (practice problem 3).' }],
      steps: [
        { text: 'Cost of a path = max of its edge differences. Extending a path never lowers a maximum, and max is order-preserving, so Dijkstra applies with `max(d, |Δh|)` in place of `d + w`.', state: { kind: 'grid', cells: [[1, 2, 2], [3, 8, 2], [5, 3, 5]], highlight: [[0, 0]] } },
        { text: 'Pop (0,0) at 0: right (0,1) gets max(0, 1) = 1; down (1,0) gets 2. Pop (0,1) at 1: (0,2) gets max(1, 0) = 1; (1,1) gets 6.', state: { kind: 'grid', cells: [[0, 1, 1], [2, 6, '·'], ['·', '·', '·']], highlight: [[0, 1], [0, 2]] } },
        { text: 'Pop (0,2) at 1: (1,2) gets max(1, 0) = 1. Pop (1,2) at 1: (2,2) gets max(1, 3) = 3; (1,1) stays 6. Pop (1,0) at 2: (2,0) gets max(2, 2) = 2; (1,1) min(6, 5) = 5.', state: { kind: 'grid', cells: [[0, 1, 1], [2, 5, 1], [2, '·', 3]], highlight: [[1, 2], [1, 0]] } },
        { text: 'Pop (2,0) at 2: (2,1) gets max(2, 2) = 2. Pop (2,1) at 2: (2,2) gets max(2, 2) = 2 < 3, improved. Pop (2,2) at 2: the target, final. Answer **2** (path 1, 3, 5, 3, 5).', state: { kind: 'grid', cells: [[0, 1, 1], [2, 5, 1], [2, 2, 2]], highlight: [[2, 0], [2, 1], [2, 2]] } },
      ],
      takeaway: 'Dijkstra works for any path cost that never decreases when a path is extended and respects order; bottleneck (max) is the common interview case.',
    },
    {
      title: 'Counting shortest paths with ties', level: 'hard',
      problem: [{ t: 'p', text: 'Undirected roads (all times positive): 0–1 (1), 0–2 (1), 1–3 (1), 2–3 (1), 3–4 (2), 1–4 (3). Count the shortest paths from 0 to 4 with the `ways` rule.' }],
      steps: [
        { text: 'Expand 0 (dist 0, ways 1): 1 and 2 get dist 1, ways 1 each.', state: A(['0:0/1', '1:1/1', '2:1/1', '3:∞', '4:∞'], [0]) },
        { text: 'Expand 1 (1): 3 gets dist 2, ways 1; 4 gets dist 4, ways 1. Expand 2 (1): the road 2–3 gives $1 + 1 = 2$ = dist[3]: **equal**, ways[3] += 1, now 2.', state: A(['0:0/1', '1:1/1', '2:1/1', '3:2/2', '4:4/1'], [3]) },
        { text: 'Expand 3 (2): 3–4 gives $2 + 2 = 4$ = dist[4]: equal, ways[4] += ways[3] = 2, now 3.', state: A(['0:0/1', '1:1/1', '2:1/1', '3:2/2', '4:4/3'], [4]) },
        { text: 'Expand 4. Answer: 3 shortest paths of weight 4: 0-1-4, 0-1-3-4, 0-2-3-4. ways[3] was complete when 3 was expanded because both predecessors (1 and 2) have strictly smaller distance and were expanded first.' },
      ],
      takeaway: 'On a strict improvement, reset ways; on a tie, add. Correct when weights are positive, so every predecessor on a shortest path is settled strictly earlier.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Running Dijkstra with negative weights', blocks: [
      { t: 'p', text: 'The textbook version gives wrong answers (s → a 1, s → b 2, b → a −2: a reported at 1 instead of 0). The lazy version gives right answers but can take exponential time. Check the weights; use Bellman–Ford or a DAG pass when any can be negative.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the stale-entry check', blocks: [
      { t: 'p', text: 'Without `if d > dist[u]: continue`, a vertex is expanded once per entry, and worse, it relaxes its edges with the stale `d`. Using `dist[u]` instead of `d` keeps answers right but still re-scans the adjacency list for every stale entry, up to $E$ times per vertex in the worst case.' },
    ] },
    { kind: 'mistake', title: 'Returning when the target is relaxed instead of popped', blocks: [
      { t: 'p', text: 'The first estimate of the target is not final: in the running example it is 9 and the answer is 7 (listing 4 shows both). Only a pop is final.' },
    ] },
    { kind: 'misconception', title: '"Add a constant to make the weights non-negative"', blocks: [
      { t: 'p', text: 'It favours paths with fewer edges: s → t (1) against s → a → t (−2 + 2 = 0); after adding 2, the direct path (3) beats the other (4). Shifts by a **potential** $p(u) − p(v)$ per edge preserve shortest paths (they telescope); constants do not.' },
    ] },
    { kind: 'edge-case', title: 'Counting paths with zero-weight edges', blocks: [
      { t: 'p', text: 'With a zero-weight edge, a vertex can be expanded before a predecessor at the same distance, and its count is propagated too early:' },
      { t: 'code', lang: 'python', code: `import heapq

def count_paths(adj, s, t):
    dist, ways = {s: 0}, {s: 1}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist.get(v, float('inf')):
                dist[v], ways[v] = d + w, ways[u]
                heapq.heappush(heap, (d + w, v))
            elif d + w == dist[v]:
                ways[v] += ways[u]
    return ways.get(t, 0)

# Two shortest paths to t (s-a-t and s-b-a-t, both weight 2), but a is popped before b.
adj = {'s': [('a', 1), ('b', 1)], 'b': [('a', 0)], 'a': [('t', 1)], 't': []}
print(count_paths(adj, 's', 't'))   # 1` },
      { t: 'p', text: 'The heap pops (1, a) before (1, b), so t inherits `ways[a] = 1` before b adds its path. Counting is safe with **positive** weights; with zeros, count afterwards over the tight edges in a valid order.' },
    ] },
    { kind: 'edge-case', title: 'Cases to test', blocks: [
      { t: 'list', items: [
        'Source equals target (0), unreachable target (sentinel), a vertex with no out-edges.',
        'Zero-weight edges and zero-weight cycles: strict `<` keeps the algorithm finite and correct.',
        'Parallel edges with different weights; self-loops (harmless when non-negative).',
        'Vertices that are not comparable (custom objects) in tied heap entries: push `(d, counter, v)`.',
        'Very large weights: Python integers do not overflow, but `float(\'inf\')` mixed with large integers is fine only for comparisons.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not justifying the complexity or the choice', blocks: [
      { t: 'p', text: 'Say: "weights are non-negative, so Dijkstra; with a binary heap and lazy deletion there are at most $E + 1$ pushes, $O(E log V)$". If the graph is unweighted or 0/1, say BFS or 0-1 BFS instead. If a state has extra dimensions, give the state count first.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'shortest-path', note: 'The chapter\'s pattern. Signals: "cheapest / fastest / least effort / most reliable route" with non-negative costs.' },
    { pattern: 'greedy', note: 'Settling the closest vertex is a greedy choice proved by staying ahead ([Greedy Algorithms](#greedy)); Prim\'s MST algorithm is the same loop with a different key.' },
    { pattern: 'top-k', note: 'The heap mechanics (tuples, lazy deletion, counters for ties) are those of the heap patterns ([Heap Patterns](#heap-patterns)); best-first enumeration is Dijkstra on an implicit graph of candidates.' },
    { pattern: 'matrix-traversal', note: 'Grids with per-cell or per-move costs (effort, height differences, entry costs) are implicit weighted graphs.' },
    { pattern: 'bfs', note: 'Unit weights reduce Dijkstra to BFS and 0/1 weights to 0-1 BFS; use those when they apply ([Breadth-First Search](#bfs)).' },
    { pattern: 'binary-search-answer', note: 'Bottleneck problems also yield to binary search on the answer plus BFS; Dijkstra with `max` avoids the extra log factor of the search.' },
  ],

  // K — problems
  problems: [
    {
      id: 'dijkstra/network-delay', title: 'Network delay time', level: 'beginner', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: 'A network has $n$ nodes labelled $1 … n$. `times[i] = [u, v, w]` means a signal sent from $u$ reaches $v$ after $w$ time units (directed). A signal is sent from node $k$. Return the time until **all** nodes have received it, or $−1$ if some node never does.' }],
      examples: [
        { input: 'times = [[2, 1, 1], [2, 3, 1], [3, 4, 1]], n = 4, k = 2', output: '2' },
        { input: 'times = [[1, 2, 1]], n = 2, k = 2', output: '-1', explanation: 'Node 1 is never reached from node 2.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$1 ≤ len(times) ≤ 6000$', '$0 ≤ w ≤ 100$', 'no repeated (u, v) pair'],
      hints: [
        'Each node receives the signal at its shortest-path distance from $k$.',
        'Weights are non-negative: Dijkstra from $k$.',
        'The answer is the largest distance, or $−1$ if any distance is infinite.',
      ],
      bruteForce: {
        idea: 'Relax every edge repeatedly until nothing changes (the generic algorithm), then take the maximum.',
        code: `def network_delay_time(times, n, k):
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[k] = 0
    changed = True
    while changed:
        changed = False
        for u, v, w in times:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
    worst = max(dist[1:])
    return -1 if worst == INF else worst`,
        time: '$O(V · E)$', space: '$O(V)$',
      },
      optimized: {
        idea: 'Dijkstra from $k$ with a heap; the answer is the maximum distance.',
        code: `import heapq

def network_delay_time(times, n, k):
    adj = [[] for _ in range(n + 1)]
    for u, v, w in times:
        adj[u].append((v, w))
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[k] = 0
    heap = [(0, k)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    worst = max(dist[1:])
    return -1 if worst == INF else worst`,
        time: '$O((V + E) log V)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The signal travels along every edge as soon as it arrives at the tail, so it reaches $v$ first along the fastest route: at time $δ(k, v)$. All nodes have it at $max over v of δ(k, v)$, and never if some $δ$ is infinite. Weights are non-negative, so Dijkstra computes every $δ$ (correctness invariant), at most $E + 1$ heap operations. The brute force is correct by the no-tense-edge lemma and needs at most $n$ sweeps.' },
      ],
      tests: [
        { input: 'network_delay_time([[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2)', expected: '2' },
        { input: 'network_delay_time([[1, 2, 1]], 2, 1)', expected: '1' },
        { input: 'network_delay_time([[1, 2, 1]], 2, 2)', expected: '-1' },
        { input: 'network_delay_time([[1, 2, 5], [1, 3, 1], [3, 2, 1]], 3, 1)', expected: '2' },
      ],
    },
    {
      id: 'dijkstra/max-probability', title: 'Path with maximum probability', level: 'easy', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: 'An undirected graph has $n$ nodes $0 … n − 1$. Edge `edges[i] = [a, b]` succeeds with probability `succ_prob[i]`. Return the maximum probability of success of a path from `start` to `end` (the product of its edge probabilities), or 0 if there is no path.' }],
      examples: [
        { input: 'n = 3, edges = [[0, 1], [1, 2], [0, 2]], succ_prob = [0.5, 0.5, 0.2], start = 0, end = 2', output: '0.25' },
        { input: 'n = 3, edges = [[0, 1], [1, 2], [0, 2]], succ_prob = [0.5, 0.5, 0.3], start = 0, end = 2', output: '0.3' },
        { input: 'n = 3, edges = [[0, 1]], succ_prob = [0.5], start = 0, end = 2', output: '0.0' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁴$', '$0 ≤ len(edges) ≤ 2 × 10⁴$', '$0 ≤ succ_prob[i] ≤ 1$', '`start != end`'],
      hints: [
        'Multiplying by a number in $[0, 1]$ never increases a product. Which property of non-negative weights is that?',
        'Run Dijkstra that **maximises**: pop the largest probability first (push `-prob` into `heapq`), and relax with `prob * p`.',
        'Return as soon as `end` is popped.',
      ],
      bruteForce: {
        idea: 'The generic algorithm with products: keep the best probability per node, sweep all edges in both directions until nothing improves.',
        code: `def max_probability(n, edges, succ_prob, start, end):
    best = [0.0] * n
    best[start] = 1.0
    changed = True
    while changed:
        changed = False
        for (a, b), p in zip(edges, succ_prob):
            for u, v in ((a, b), (b, a)):
                if best[u] * p > best[v]:
                    best[v] = best[u] * p
                    changed = True
    return best[end]`,
        time: '$O(V · E)$', space: '$O(V)$',
      },
      optimized: {
        idea: 'Max-probability Dijkstra: a max-heap via negated keys, relax with multiplication.',
        code: `import heapq

def max_probability(n, edges, succ_prob, start, end):
    adj = [[] for _ in range(n)]
    for (a, b), p in zip(edges, succ_prob):
        adj[a].append((b, p))
        adj[b].append((a, p))
    best = [0.0] * n
    best[start] = 1.0
    heap = [(-1.0, start)]
    while heap:
        neg, u = heapq.heappop(heap)
        prob = -neg
        if prob < best[u]:
            continue                          # stale
        if u == end:
            return prob
        for v, p in adj[u]:
            if prob * p > best[v]:
                best[v] = prob * p
                heapq.heappush(heap, (-best[v], v))
    return 0.0`,
        time: '$O((V + E) log V)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Dijkstra\'s proof needs two things of the path value: extending a path never improves it (here, $prob · p ≤ prob$ since $p ≤ 1$), and extension preserves order ($x ≥ y$ implies $x · p ≥ y · p$ for $p ≥ 0$). With the comparison reversed (larger is better), the same invariant holds: when a node is popped with the largest probability among unsettled nodes, any other path to it leaves the settled set at some node whose value is no larger, and can only shrink afterwards. Equivalently, the weights $−log p ≥ 0$ turn the problem into an ordinary shortest path. A popped `end` is final, so returning early is safe. Each path value is computed by multiplying from `start` outwards in the same order in both solutions, so they produce identical floats.' },
      ],
      tests: [
        { input: 'max_probability(3, [[0, 1], [1, 2], [0, 2]], [0.5, 0.5, 0.2], 0, 2)', expected: '0.25' },
        { input: 'max_probability(3, [[0, 1], [1, 2], [0, 2]], [0.5, 0.5, 0.3], 0, 2)', expected: '0.3' },
        { input: 'max_probability(3, [[0, 1]], [0.5], 0, 2)', expected: '0.0' },
        { input: 'max_probability(4, [[0, 1], [1, 3], [0, 2], [2, 3]], [1.0, 0.0, 0.5, 0.5], 0, 3)', expected: '0.25' },
      ],
    },
    {
      id: 'dijkstra/min-effort', title: 'Path with minimum effort', level: 'medium', patterns: ['shortest-path', 'matrix-traversal', 'binary-search-answer'],
      statement: [{ t: 'p', text: '`heights` is an $R × C$ grid. A route goes from the top-left to the bottom-right cell, moving up, down, left or right. Its **effort** is the largest absolute difference in height between two consecutive cells on it. Return the minimum effort.' }],
      examples: [
        { input: '[[1, 2, 2], [3, 8, 2], [5, 3, 5]]', output: '2', explanation: 'Route 1, 3, 5, 3, 5: differences 2, 2, 2, 2.' },
        { input: '[[1, 2, 3], [3, 8, 4], [5, 3, 5]]', output: '1', explanation: 'Route 1, 2, 3, 4, 5.' },
      ],
      constraints: ['$1 ≤ R, C ≤ 100$', '$1 ≤ heights[r][c] ≤ 10⁶$'],
      hints: [
        'The cost of a route is a maximum, not a sum. Does extending a route ever lower its maximum?',
        'Dijkstra with `max(d, abs(h1 - h2))` in place of `d + w`.',
        'Alternative: binary search on the answer, checking with BFS whether a route with all differences ≤ mid exists.',
      ],
      bruteForce: {
        idea: 'The generic algorithm with max: sweep all cells, relaxing with `max`, until nothing changes.',
        code: `def minimum_effort_path(heights):
    R, C = len(heights), len(heights[0])
    INF = float('inf')
    eff = [[INF] * C for _ in range(R)]
    eff[0][0] = 0
    changed = True
    while changed:
        changed = False
        for r in range(R):
            for c in range(C):
                if eff[r][c] == INF:
                    continue
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < R and 0 <= nc < C:
                        e = max(eff[r][c], abs(heights[nr][nc] - heights[r][c]))
                        if e < eff[nr][nc]:
                            eff[nr][nc] = e
                            changed = True
    return eff[R - 1][C - 1]`,
        time: '$O((RC)²)$ worst case', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Bottleneck Dijkstra over cells; stop when the target is popped.',
        code: `import heapq

def minimum_effort_path(heights):
    R, C = len(heights), len(heights[0])
    INF = float('inf')
    eff = [[INF] * C for _ in range(R)]
    eff[0][0] = 0
    heap = [(0, 0, 0)]
    while heap:
        e, r, c = heapq.heappop(heap)
        if e > eff[r][c]:
            continue
        if (r, c) == (R - 1, C - 1):
            return e
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C:
                ne = max(e, abs(heights[nr][nc] - heights[r][c]))
                if ne < eff[nr][nc]:
                    eff[nr][nc] = ne
                    heapq.heappush(heap, (ne, nr, nc))
    return 0`,
        time: '$O(RC log(RC))$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let the value of a route be the maximum edge difference on it. Extending a route takes a max with a non-negative number, so its value never decreases; and if one route\'s value is $≤$ another\'s, extending both by the same edge keeps the order (max is monotone). Those are the two facts Dijkstra\'s proof uses, so the invariant carries over word for word: the popped cell\'s value is the best over all routes. The grid has $RC$ vertices and fewer than $4RC$ directed edges. The binary-search alternative is correct because "a route with effort ≤ x exists" is monotone in x, and costs $O(RC log H)$ for height range $H$.' },
      ],
      tests: [
        { input: 'minimum_effort_path([[1, 2, 2], [3, 8, 2], [5, 3, 5]])', expected: '2' },
        { input: 'minimum_effort_path([[1, 2, 3], [3, 8, 4], [5, 3, 5]])', expected: '1' },
        { input: 'minimum_effort_path([[1, 2, 1, 1, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 1, 1, 2, 1]])', expected: '0' },
        { input: 'minimum_effort_path([[7]])', expected: '0' },
      ],
    },
    {
      id: 'dijkstra/discounts', title: 'Cheapest trip with at most k discounts', level: 'hard', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: '$n$ cities $0 … n − 1$ are joined by undirected highways `[a, b, toll]`. You have `k` discounts; using one on a highway halves its toll (integer division by 2). Each highway can be discounted at most once per use, and each discount is used at most once. Return the minimum total toll from city 0 to city $n − 1$, or $−1$ if it cannot be reached.' }],
      examples: [
        { input: 'n = 5, highways = [[0, 1, 4], [2, 1, 3], [1, 4, 11], [3, 2, 3], [3, 4, 2]], k = 1', output: '9', explanation: '0 → 1 (4) → 4 with the discount on 11 (5): 9.' },
        { input: 'n = 4, highways = [[1, 3, 17], [1, 2, 7], [3, 2, 5], [0, 1, 6], [3, 0, 20]], k = 20', output: '8', explanation: '0 → 1 (3) → 2 (3) → 3 (2) with three discounts.' },
        { input: 'n = 4, highways = [[0, 1, 3], [2, 3, 2]], k = 0', output: '-1' },
      ],
      constraints: ['$2 ≤ n ≤ 1000$', '$1 ≤ len(highways) ≤ 1000$', '$0 ≤ toll ≤ 10⁵$', '$0 ≤ k ≤ n − 1$'],
      hints: [
        'Where you are does not tell you how many discounts remain. What does?',
        'State = (city, discounts used). From each state, a highway gives two moves: pay the toll, or pay `toll // 2` and use a discount (if any remain).',
        'Dijkstra over $n (k + 1)$ states; the first popped state at city $n − 1$ is the answer.',
      ],
      bruteForce: {
        idea: 'Enumerate every simple route; on a route, the best use of $k$ discounts is on its $k$ largest tolls (a discount saves `toll - toll // 2`, which grows with the toll).',
        code: `def minimum_cost(n, highways, k):
    adj = [[] for _ in range(n)]
    for a, b, toll in highways:
        adj[a].append((b, toll))
        adj[b].append((a, toll))
    best = [float('inf')]
    def go(u, tolls, seen):
        if u == n - 1:
            ordered = sorted(tolls, reverse=True)
            cost = sum(t // 2 for t in ordered[:k]) + sum(ordered[k:])
            best[0] = min(best[0], cost)
            return
        for v, toll in adj[u]:
            if v not in seen:
                seen.add(v)
                go(v, tolls + [toll], seen)
                seen.remove(v)
    go(0, [], {0})
    return -1 if best[0] == float('inf') else best[0]`,
        time: 'exponential (all simple paths)', space: '$O(n)$',
      },
      optimized: {
        idea: 'State-space Dijkstra over (city, used).',
        code: `import heapq

def minimum_cost(n, highways, k):
    adj = [[] for _ in range(n)]
    for a, b, toll in highways:
        adj[a].append((b, toll))
        adj[b].append((a, toll))
    INF = float('inf')
    dist = [[INF] * (k + 1) for _ in range(n)]
    dist[0][0] = 0
    heap = [(0, 0, 0)]                        # (cost, city, discounts used)
    while heap:
        d, u, used = heapq.heappop(heap)
        if d > dist[u][used]:
            continue
        if u == n - 1:
            return d
        for v, toll in adj[u]:
            if d + toll < dist[v][used]:
                dist[v][used] = d + toll
                heapq.heappush(heap, (d + toll, v, used))
            if used < k and d + toll // 2 < dist[v][used + 1]:
                dist[v][used + 1] = d + toll // 2
                heapq.heappush(heap, (d + toll // 2, v, used + 1))
    return -1`,
        time: '$O(k E log(k n))$', space: '$O(k n + k E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State graph.** A trip that has used $j$ discounts so far and is at city $u$ can continue exactly as any other such trip, so `(u, j)` captures everything that matters. Every trip from 0 corresponds to a path in the state graph from $(0, 0)$ with the same total toll, and back. All transition costs are non-negative (`toll` or `toll // 2`), so Dijkstra on the state graph is correct, and since states are popped in non-decreasing cost, the first popped state at city $n − 1$ (with any $j ≤ k$) is the minimum over all $j$. The constraint "each discount on a highway at most once" is automatic for optimal trips, which never repeat a highway (tolls are non-negative, so cutting out a cycle never costs more).' },
        { t: 'p', text: '**Brute force.** An optimal trip can be taken simple for the same reason. On a fixed route, using a discount on toll $t$ saves $t − ⌊t/2⌋ = ⌈t/2⌉$, which is non-decreasing in $t$, so discounting the $k$ largest tolls (or all, if fewer) is optimal for that route; minimising over routes gives the answer.' },
      ],
      tests: [
        { input: 'minimum_cost(5, [[0, 1, 4], [2, 1, 3], [1, 4, 11], [3, 2, 3], [3, 4, 2]], 1)', expected: '9' },
        { input: 'minimum_cost(4, [[1, 3, 17], [1, 2, 7], [3, 2, 5], [0, 1, 6], [3, 0, 20]], 20)', expected: '8' },
        { input: 'minimum_cost(4, [[0, 1, 3], [2, 3, 2]], 0)', expected: '-1' },
        { input: 'minimum_cost(2, [[0, 1, 1]], 1)', expected: '0' },
      ],
    },
    {
      id: 'dijkstra/count-ways', title: 'Number of ways to arrive at the destination', level: 'interview', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: 'A city has $n$ intersections $0 … n − 1$ and undirected roads `[u, v, time]` with `time ≥ 1`. Return the number of different routes from 0 to $n − 1$ that take the **shortest** possible time, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'n = 7, roads = [[0, 6, 7], [0, 1, 2], [1, 2, 3], [1, 3, 3], [6, 3, 3], [3, 5, 1], [6, 5, 1], [2, 5, 1], [0, 4, 5], [4, 6, 2]]', output: '4', explanation: 'Shortest time 7: 0-6, 0-4-6, 0-1-2-5-6, 0-1-3-5-6.' },
        { input: 'n = 2, roads = [[1, 0, 10]]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 200$', '$n − 1 ≤ len(roads) ≤ n(n − 1)/2$', '$1 ≤ time ≤ 10⁹$', 'the graph is connected; at most one road between two intersections'],
      hints: [
        'First find the shortest times with Dijkstra. Which roads can lie on a shortest route?',
        'Keep `ways[v]`. Strictly better route to $v$: `ways[v] = ways[u]`. Equally good: `ways[v] += ways[u]`.',
        'Why is `ways[u]` complete when $u$ is popped? Use that every time is at least 1.',
      ],
      bruteForce: {
        idea: 'Enumerate every simple route (shortest routes are simple because times are positive), and count those of minimum total time.',
        code: `def count_paths(n, roads):
    adj = [[] for _ in range(n)]
    for u, v, t in roads:
        adj[u].append((v, t))
        adj[v].append((u, t))
    totals = []
    def go(u, total, seen):
        if u == n - 1:
            totals.append(total)
            return
        for v, t in adj[u]:
            if v not in seen:
                seen.add(v)
                go(v, total + t, seen)
                seen.remove(v)
    go(0, 0, {0})
    return totals.count(min(totals)) % (10**9 + 7)`,
        time: 'exponential (all simple paths)', space: '$O(n)$',
      },
      optimized: {
        idea: 'Dijkstra with a `ways` array: reset on a strict improvement, add on a tie.',
        code: `import heapq

def count_paths(n, roads):
    MOD = 10**9 + 7
    adj = [[] for _ in range(n)]
    for u, v, t in roads:
        adj[u].append((v, t))
        adj[v].append((u, t))
    INF = float('inf')
    dist = [INF] * n
    ways = [0] * n
    dist[0], ways[0] = 0, 1
    heap = [(0, 0)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, t in adj[u]:
            if d + t < dist[v]:
                dist[v] = d + t
                ways[v] = ways[u]
                heapq.heappush(heap, (d + t, v))
            elif d + t == dist[v]:
                ways[v] = (ways[v] + ways[u]) % MOD
    return ways[n - 1]`,
        time: '$O((V + E) log V)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A shortest route to $v$ ends with an edge $u → v$ where $u$ is reached by a shortest route and $δ(u) + t = δ(v)$ (optimal substructure). So the number of shortest routes satisfies $ways(v) = Σ ways(u)$ over such "tight" predecessors $u$. Claim: when $u$ is popped (non-stale), `ways[u]` already equals this sum. Every tight predecessor $p$ of $u$ has $δ(p) = δ(u) − t ≤ δ(u) − 1 < δ(u)$, so it is popped strictly earlier (vertices are popped in non-decreasing distance, and $p$ cannot tie with $u$). When each $p$ was popped, its edge to $u$ was examined and contributed `ways[p]` (and contributions from non-tight predecessors were wiped by later strict improvements). So `ways[u]` is complete, and the contributions it sends onward are correct. Times of 0 would break the "strictly earlier" step (pitfall section).' },
      ],
      tests: [
        { input: 'count_paths(7, [[0, 6, 7], [0, 1, 2], [1, 2, 3], [1, 3, 3], [6, 3, 3], [3, 5, 1], [6, 5, 1], [2, 5, 1], [0, 4, 5], [4, 6, 2]])', expected: '4' },
        { input: 'count_paths(2, [[1, 0, 10]])', expected: '1' },
        { input: 'count_paths(1, [])', expected: '1' },
        { input: 'count_paths(4, [[0, 1, 1], [0, 2, 1], [1, 3, 1], [2, 3, 1], [0, 3, 2]])', expected: '3' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-final', prompt: [{ t: 'p', text: 'In the heap version (listing 1), when is `dist[v]` guaranteed to be final?' }], options: [
        { text: 'When an entry for $v$ is popped and is not stale', correct: true, why: 'By the invariant, the popped vertex with the smallest estimate is exact (non-negative weights).' },
        { text: 'When $v$ is first pushed', correct: false, why: 'The first estimate can be improved later: t is pushed at 9 and ends at 7.' },
        { text: 'When all of $v$\'s neighbours have been pushed', correct: false, why: 'Neighbours being pushed says nothing about cheaper routes into $v$.' },
        { text: 'Only when the heap is empty', correct: false, why: 'True but too late; early exit relies on the pop being final.' },
      ] },
      { type: 'short', id: 'kc-pushes', prompt: [{ t: 'p', text: 'A graph has 1,000 vertices and 8,000 edges. What is the largest possible number of pushes in listing 1 (including the source)?' }], accept: ['8001', '8,001'], why: 'One push for the source and at most one per edge (each edge is relaxed once, when its tail is expanded): $E + 1 = 8001$.' },
      { type: 'truefalse', id: 'kc-neg', prompt: [{ t: 'p', text: 'If a graph has one negative edge but no negative cycle, the textbook Dijkstra (with a settled set) still returns correct distances.' }], answer: false, why: 's → a 1, s → b 2, b → a −2: a is settled at 1, the truth is 0.' },
      { type: 'mcq', id: 'kc-dense', prompt: [{ t: 'p', text: 'For a complete graph with $V = 3000$ given as an adjacency matrix, which version has the better worst-case bound?' }], options: [
        { text: 'The $O(V²)$ array version', correct: true, why: '$E ≈ V²$, so the heap bound $E log V$ is about $log V$ times larger than $V²$.' },
        { text: 'The heap version', correct: false, why: 'Worst case $O(V² log V)$ here; it can still win in practice when few relaxations succeed, but not in the worst case.' },
        { text: 'They are the same', correct: false, why: 'They differ by a $log V$ factor for dense graphs.' },
        { text: 'BFS', correct: false, why: 'BFS ignores weights.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-lazy', prompt: [{ t: 'p', text: 'Why does listing 1 push a new entry instead of updating the old one?' }], options: [
        { text: '`heapq` cannot find an entry inside the heap to lower it, so the old entry is left and skipped when popped', correct: true, why: 'Lazy deletion: a stale entry costs one pop and an $O(1)$ check.' },
        { text: 'Because updating would make the algorithm incorrect', correct: false, why: 'A decrease-key heap is correct; Python\'s module just does not provide one.' },
        { text: 'To handle negative weights', correct: false, why: 'Lazy deletion has nothing to do with negative weights.' },
        { text: 'Because tuples are immutable', correct: false, why: 'One could replace the tuple; the problem is finding its position and restoring heap order.' },
      ] },
      { type: 'mcq', id: 'mcq-shift', prompt: [{ t: 'p', text: 'To handle negative weights, a student adds $c = −(most negative weight)$ to every edge and runs Dijkstra. What happens?' }], options: [
        { text: 'It can return wrong paths, because paths with more edges are penalised more', correct: true, why: 'A path with $k$ edges gains $k · c$. s → t (1) vs s → a → t (−2, 2): after +2, 3 vs 4, and the wrong path wins.' },
        { text: 'It works, since shortest paths are preserved by shifts', correct: false, why: 'Only per-edge shifts of the form $p(u) − p(v)$ (potentials) are preserved.' },
        { text: 'It works but is slower', correct: false, why: 'The problem is correctness, not speed.' },
        { text: 'It creates a negative cycle', correct: false, why: 'All shifted weights are non-negative.' },
      ] },
      { type: 'complexity', id: 'cx-state', prompt: [{ t: 'p', text: 'State-space Dijkstra on a graph with $V$ vertices and $E$ edges, where the state is (vertex, number of coupons used ≤ k) and each edge gives two transitions. Worst-case time:' }], options: [
        { text: '$O(k E log(k V))$', correct: true, why: '$k + 1$ copies of each vertex and up to $2(k + 1)$ transitions per edge, with heap operations on up to $O(kE)$ entries.' },
        { text: '$O(E log V)$', correct: false, why: 'Ignores the $k + 1$ layers of states.' },
        { text: '$O(2^k E)$', correct: false, why: 'Coupons used are a count, not a set: $k + 1$ values, not $2^k$.' },
        { text: '$O(k V²)$', correct: false, why: 'That is an array version, not what was described.' },
      ] },
      { type: 'mcq', id: 'mcq-astar', prompt: [{ t: 'p', text: 'A* with a consistent heuristic $h$ is equivalent to Dijkstra with which edge weights?' }], options: [
        { text: '$w(u, v) − h(u) + h(v)$', correct: true, why: 'Non-negative by consistency; path weights change by $h(v) − h(s)$, a constant for a fixed end vertex.' },
        { text: '$w(u, v) + h(v)$', correct: false, why: 'That adds $h$ once per edge and does not telescope.' },
        { text: '$h(v)$', correct: false, why: 'That ignores the real costs: greedy best-first search, which is not exact.' },
        { text: '$w(u, v) · h(v)$', correct: false, why: 'Multiplying has no telescoping property.' },
      ] },
      { type: 'trace', id: 'trace-order', prompt: [{ t: 'p', text: 'What does this print (the order in which vertices are expanded)?' }], code: `import heapq
adj = {'s': [('x', 5), ('y', 2)], 'x': [('z', 1)], 'y': [('x', 1), ('z', 6)], 'z': []}
dist = {'s': 0}
heap = [(0, 's')]
order = []
while heap:
    d, u = heapq.heappop(heap)
    if d > dist[u]:
        continue
    order.append(u)
    for v, w in adj[u]:
        if d + w < dist.get(v, float('inf')):
            dist[v] = d + w
            heapq.heappush(heap, (d + w, v))
print(order, dist['z'])`, answer: "['s', 'y', 'x', 'z'] 4", why: 'From s: x 5, y 2. Expand y (2): x becomes 3, z 8. Expand x (3): z becomes 4. The stale (5, x) is skipped; expand z (4); the stale (8, z) is skipped.' },
    ],
    conceptual: [
      { id: 'con-proof', question: 'Prove that Dijkstra\'s algorithm is correct for non-negative weights. State the invariant, prove the key step, and say exactly where non-negativity is used.',
        modelAnswer: [
          { t: 'p', text: 'Invariant: every settled vertex has `dist` $= δ$ (true for $s$, settled first at 0). Key step: let $u$ be the unsettled vertex with the smallest estimate and suppose `dist[u]` $> δ(u)$. On a shortest path $P$ to $u$, let $y$ be the first unsettled vertex and $x$ its settled predecessor. When $x$ was settled it was exact and $x → y$ was relaxed, so `dist[y]` $≤ δ(x) + w(x, y) = δ(y)$ (prefixes of shortest paths are shortest). The part of $P$ from $y$ to $u$ weighs $≥ 0$ **because weights are non-negative**, so $δ(y) ≤ δ(u)$. Hence `dist[y]` $≤ δ(u) <$ `dist[u]`, contradicting the choice of $u$. So $u$ is exact when settled and never changes again. If the smallest remaining estimate is $∞$, the remaining vertices are unreachable (a reachable one would have a finite estimate on its first unsettled path vertex).' },
        ],
        rubric: ['Invariant on the settled set.', 'First unsettled vertex y on a shortest path, with settled predecessor x.', 'dist[y] ≤ δ(y) from the relaxation of x → y.', 'Names the non-negativity step δ(y) ≤ δ(u).', 'Contradiction with the choice of u; unreachable vertices.'] },
      { id: 'con-heap', question: 'Justify the $O((V + E) log V)$ bound for Dijkstra with `heapq` and lazy deletion, including why each vertex is expanded only once and why $log E$ can be written $log V$.',
        modelAnswer: [{ t: 'p', text: 'An entry is pushed for the source and for each successful relaxation. Each edge is relaxed once, when its tail is expanded, so at most $E + 1$ entries are ever pushed and at most that many are popped. Entries for a vertex $v$ are pushed with strictly decreasing distances; the heap pops the smallest first, so the first entry of $v$ to be popped carries its final distance and every other entry of $v$ is popped later and skipped as stale. So $v$ is expanded once and its adjacency list scanned once: $O(V + E)$ scanning. Each heap operation costs $O(log(E + 1))$, and since a simple graph has $E ≤ V²$, $log E ≤ 2 log V$ (with parallel edges, pre-filtering to the lightest keeps this). Total $O((V + E) log V)$; space $O(V + E)$ for the heap.' }],
        rubric: ['Pushes ≤ E + 1.', 'Strictly decreasing entries per vertex ⇒ one expansion.', 'Scanning O(V + E).', 'log E ≤ 2 log V.', 'Space O(V + E).'] },
      { id: 'con-variants', question: 'Dijkstra minimises sums of non-negative weights. Explain which property of the path cost the proof really needs, and use it to decide whether Dijkstra solves: (a) minimum of the maximum edge on a path; (b) maximum product of probabilities; (c) minimum sum with some negative edges.',
        modelAnswer: [{ t: 'p', text: 'The proof needs that extending a path never makes it better (the suffix after the frontier cannot help) and that extension preserves the order between two paths to the same vertex. (a) Max: extending takes a max, which never decreases, and max is monotone: yes (minimum effort). (b) Product of numbers in $[0, 1]$, maximised: multiplying by $p ≤ 1$ never increases and preserves order for $p ≥ 0$: yes, with a max-heap (or weights $−log p ≥ 0$). (c) Negative edges: extending can make a path better, so the first property fails: no; use Bellman–Ford or topological order for DAGs.' }],
        rubric: ['Monotone (never better when extended).', 'Order-preserving extension.', 'Applies to max.', 'Applies to probabilities.', 'Rejects negative edges.'] },
    ],
    codingExercises: [
      { id: 'ex-route', prompt: [{ t: 'p', text: 'Write `cheapest_route(n, edges, s, t)`: directed edges `(u, v, w)` with $w ≥ 0$ on vertices $0 … n − 1$. Return `(cost, path)` for a cheapest path from `s` to `t` (path as a list of vertices), or `None` if `t` is unreachable. Stop as soon as `t` is final.' }],
        starterCode: `def cheapest_route(n, edges, s, t):
    # your code here
    pass`,
        solution: `import heapq

def cheapest_route(n, edges, s, t):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    INF = float('inf')
    dist = [INF] * n
    parent = [None] * n
    dist[s] = 0
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        if u == t:
            path = [t]
            while path[-1] != s:
                path.append(parent[path[-1]])
            return d, path[::-1]
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                parent[v] = u
                heapq.heappush(heap, (d + w, v))
    return None`,
        tests: [
          { input: 'cheapest_route(5, [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 5), (3, 4, 3), (1, 4, 6)], 0, 4)', expected: '(7, [0, 2, 1, 3, 4])' },
          { input: 'cheapest_route(3, [(0, 1, 1)], 0, 2)', expected: 'None' },
          { input: 'cheapest_route(2, [], 1, 1)', expected: '(0, [1])' },
        ] },
      { id: 'ex-dense', prompt: [{ t: 'p', text: 'Write `dense_dijkstra(W, s)` in $O(V²)$ without a heap: `W` is an $n × n$ matrix where `W[u][v]` is the weight of $u → v$ ($≥ 0$) or $−1$ for no edge. Return the list of distances, with $−1$ for unreachable vertices.' }],
        starterCode: `def dense_dijkstra(W, s):
    # your code here
    pass`,
        solution: `def dense_dijkstra(W, s):
    n = len(W)
    INF = float('inf')
    dist = [INF] * n
    dist[s] = 0
    done = [False] * n
    for _ in range(n):
        u = min((x for x in range(n) if not done[x]), key=lambda x: dist[x])
        if dist[u] == INF:
            break
        done[u] = True
        for v in range(n):
            if W[u][v] >= 0 and dist[u] + W[u][v] < dist[v]:
                dist[v] = dist[u] + W[u][v]
    return [-1 if d == INF else d for d in dist]`,
        tests: [
          { input: 'dense_dijkstra([[-1, 4, 1], [-1, -1, -1], [-1, 2, -1]], 0)', expected: '[0, 3, 1]' },
          { input: 'dense_dijkstra([[-1, -1], [3, -1]], 0)', expected: '[0, -1]' },
          { input: 'dense_dijkstra([[0]], 0)', expected: '[0]' },
          { input: 'dense_dijkstra([[-1, 0, 5], [0, -1, 1], [5, 1, -1]], 2)', expected: '[1, 1, 0]' },
        ] },
      { id: 'ex-nearest', prompt: [{ t: 'p', text: 'Write `nearest_store(n, roads, stores)`: undirected roads `(u, v, w)` with $w ≥ 0$ on vertices $0 … n − 1$, and a list of store vertices. Return, for every vertex, the distance to its nearest store ($−1$ if no store is reachable). One Dijkstra run.' }],
        starterCode: `def nearest_store(n, roads, stores):
    # your code here
    pass`,
        solution: `import heapq

def nearest_store(n, roads, stores):
    adj = [[] for _ in range(n)]
    for u, v, w in roads:
        adj[u].append((v, w))
        adj[v].append((u, w))
    INF = float('inf')
    dist = [INF] * n
    heap = []
    for s in stores:
        dist[s] = 0
        heap.append((0, s))
    heapq.heapify(heap)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return [-1 if d == INF else d for d in dist]`,
        tests: [
          { input: 'nearest_store(5, [(0, 1, 2), (1, 2, 2), (2, 3, 1), (3, 4, 5)], [0, 3])', expected: '[0, 2, 1, 0, 5]' },
          { input: 'nearest_store(3, [(0, 1, 1)], [2])', expected: '[-1, -1, 0]' },
          { input: 'nearest_store(2, [(0, 1, 4)], [])', expected: '[-1, -1]' },
        ] },
    ],
    masteryChallenge: {
      id: 'dijkstra/two-sources-subgraph', title: 'Minimum weighted subgraph with the required paths', level: 'hard', patterns: ['shortest-path'],
      statement: [
        { t: 'p', text: 'A directed graph has vertices $0 … n − 1$ and weighted edges `[u, v, w]` with $w ≥ 1$. Given distinct vertices `src1`, `src2` and `dest`, choose a set of edges of minimum total weight such that, using only those edges, both `src1` and `src2` can reach `dest`. Return that minimum weight, or $−1$ if it is impossible.' },
      ],
      examples: [
        { input: 'n = 6, edges = [[0, 2, 2], [0, 5, 6], [1, 0, 3], [1, 4, 5], [2, 1, 1], [2, 3, 3], [2, 3, 4], [3, 4, 2], [4, 5, 1]], src1 = 0, src2 = 1, dest = 5', output: '9', explanation: 'Edges 1→0 (3), 0→5 (6): src2 reaches dest through src1.' },
        { input: 'n = 3, edges = [[0, 1, 1], [2, 1, 1]], src1 = 0, src2 = 1, dest = 2', output: '-1' },
      ],
      constraints: ['$3 ≤ n ≤ 10⁵$', '$0 ≤ len(edges) ≤ 10⁵$', '$1 ≤ w ≤ 10⁵$', 'parallel edges allowed'],
      hints: [
        'Picture an optimal subgraph: a path from src1 and a path from src2 that eventually merge and continue together to dest.',
        'If they merge at vertex $v$, the cost is (src1 → v) + (src2 → v) + (v → dest). Each piece should be a shortest path.',
        'Three Dijkstra runs: from src1, from src2, and from dest on the reversed graph. Answer: the minimum over $v$ of the sum of the three distances.',
      ],
      bruteForce: {
        idea: 'Try every subset of edges (tiny inputs only): keep the cheapest subset in which both sources reach dest.',
        code: `def minimum_weight(n, edges, src1, src2, dest):
    m = len(edges)
    best = -1
    for mask in range(1 << m):
        chosen = [edges[i] for i in range(m) if mask >> i & 1]
        rev = [[] for _ in range(n)]
        for u, v, w in chosen:
            rev[v].append(u)
        seen = {dest}                         # who can reach dest: search backwards
        stack = [dest]
        while stack:
            x = stack.pop()
            for y in rev[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append(y)
        if src1 in seen and src2 in seen:
            cost = sum(w for _, _, w in chosen)
            if best == -1 or cost < best:
                best = cost
    return best`,
        time: '$O(2^m · (n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Dijkstra from src1, from src2, and from dest on the reversed graph; minimise d1[v] + d2[v] + dt[v] over the meeting vertex v.',
        code: `import heapq

def minimum_weight(n, edges, src1, src2, dest):
    fwd = [[] for _ in range(n)]
    rev = [[] for _ in range(n)]
    for u, v, w in edges:
        fwd[u].append((v, w))
        rev[v].append((u, w))
    INF = float('inf')
    def dijkstra(adj, s):
        dist = [INF] * n
        dist[s] = 0
        heap = [(0, s)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist[v]:
                    dist[v] = d + w
                    heapq.heappush(heap, (d + w, v))
        return dist
    d1, d2, dt = dijkstra(fwd, src1), dijkstra(fwd, src2), dijkstra(rev, dest)
    best = min(d1[v] + d2[v] + dt[v] for v in range(n))
    return -1 if best == INF else best`,
        time: '$O((n + m) log n)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every meeting vertex gives a feasible subgraph.** For any $v$, the union of a shortest path src1 ⇝ v, a shortest path src2 ⇝ v and a shortest path v ⇝ dest lets both sources reach dest, and weighs at most $d₁(v) + d₂(v) + dₜ(v)$ (shared edges are counted once in the union, so possibly less). So the optimum is at most the minimum of the sums.' },
        { t: 'p', text: '**The optimum is at least the minimum.** Take an optimal edge set $H$. In $H$ there is a path $P₁$ from src1 to dest and a path $P₂$ from src2 to dest, both simple. Let $v$ be the **first vertex of $P₂$ that lies on $P₁$** (dest is on both, so $v$ exists). The part of $P₂$ before $v$ uses no edge of $P₁$: each of its edges starts at a vertex not on $P₁$. So $H$ contains three edge-disjoint pieces: $P₁$ up to $v$ (weight $≥ d₁(v)$), $P₁$ from $v$ to dest (weight $≥ dₜ(v)$), and $P₂$ up to $v$ (weight $≥ d₂(v)$). Weights are positive, so $w(H) ≥ d₁(v) + d₂(v) + dₜ(v)$. The two bounds give equality. $dₜ$ comes from Dijkstra on the reversed graph, since a path $v ⇝$ dest in the original is a path dest $⇝ v$ in the reverse.' },
      ],
      tests: [
        { input: 'minimum_weight(6, [[0, 2, 2], [0, 5, 6], [1, 0, 3], [1, 4, 5], [2, 1, 1], [2, 3, 3], [2, 3, 4], [3, 4, 2], [4, 5, 1]], 0, 1, 5)', expected: '9' },
        { input: 'minimum_weight(3, [[0, 1, 1], [2, 1, 1]], 0, 1, 2)', expected: '-1' },
        { input: 'minimum_weight(3, [[0, 2, 5], [1, 2, 7]], 0, 1, 2)', expected: '12' },
        { input: 'minimum_weight(4, [[0, 2, 1], [1, 2, 1], [2, 3, 10], [0, 3, 6], [1, 3, 6]], 0, 1, 3)', expected: '12' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Dijkstra:** repeatedly settle the unsettled vertex with the smallest estimate and relax its out-edges. Requires every weight $≥ 0$.',
      '**Invariant:** every settled vertex is exact. A shortest path to the chosen $u$ leaves the settled set at some $y$ that already has `dist[y]` $≤ δ(y) ≤ δ(u)$ (the rest of the path costs $≥ 0$), so `dist[u]` cannot exceed $δ(u)$. Vertices settle in non-decreasing distance (stays ahead).',
      '**Negative edge:** the textbook version is wrong (s→a 1, s→b 2, b→a −2 gives a = 1, truth 0); the lazy version is right but can be exponential ($2^(n−1)$ expansions). Use Bellman–Ford or a DAG pass. Adding a constant to all weights is wrong.',
      '**heapq + lazy deletion:** push `(d, v)` on every improvement, skip popped entries with `d > dist[u]`. At most $E + 1$ pushes, each vertex expanded once: $O((V + E) log V)$ time, $O(V + E)$ space.',
      '**Array version** $O(V²)$: better for dense graphs in the worst case (measured 0.94 s vs 12.2 s at $V = 2000$ when every edge improves), worse for sparse (3.0 s vs 0.03 s at $V = 5000$).',
      '**Early exit** at the target\'s pop, never at its first relaxation. **Multi-source**: all sources at 0. **Single-destination**: reverse the graph.',
      '**State-space:** state = (vertex, extra); count states first; first popped state at the target wins. **Other costs:** any monotone, order-preserving path cost (max for effort, product for probability).',
      '**Counting paths:** reset on `<`, add on `==`; correct for positive weights only. **A***: Dijkstra on $w − h(u) + h(v)$ with a consistent $h$; **bidirectional**: stop when the heap tops sum to $≥ μ$ [Advanced].',
    ],
    complexity: [
      { operation: 'Dijkstra, binary heap', worst: '$O((V + E) log V)$', space: '$O(V + E)$', why: '≤ $E + 1$ heap operations of $O(log V)$.' },
      { operation: 'Dijkstra, array', worst: '$O(V²)$', space: '$O(V)$', why: '$V$ minimum scans of $V$.' },
      { operation: 'state-space ($k + 1$ layers)', worst: '$O(k E log(k V))$', space: '$O(k (V + E))$', why: '$(k + 1)$ copies of the graph.' },
      { operation: 'three runs (two sources + reversed)', worst: '$O((V + E) log V)$', space: '$O(V + E)$', why: 'A constant number of Dijkstra runs.' },
    ],
    templates: [
      { id: 'tpl-dijkstra', title: 'Dijkstra (heapq, lazy deletion, parents)', code: `import heapq

def dijkstra(adj, s):
    dist = {v: float('inf') for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                parent[v] = u
                heapq.heappush(heap, (d + w, v))
    return dist, parent` },
      { id: 'tpl-target', title: 'Single target with early exit (implicit graphs)', code: `import heapq

def shortest_to(neighbours, s, t):
    """neighbours(u) yields (v, w) pairs with w >= 0."""
    dist = {s: 0}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        if u == t:
            return d
        for v, w in neighbours(u):
            if d + w < dist.get(v, float('inf')):
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return float('inf')` },
      { id: 'tpl-dense', title: 'O(V²) Dijkstra', code: `def dijkstra_dense(W, s):
    n = len(W)
    dist = [float('inf')] * n
    dist[s] = 0
    done = [False] * n
    for _ in range(n):
        u = min((x for x in range(n) if not done[x]), key=dist.__getitem__)
        if dist[u] == float('inf'):
            break
        done[u] = True
        for v in range(n):
            if W[u][v] is not None and dist[u] + W[u][v] < dist[v]:
                dist[v] = dist[u] + W[u][v]
    return dist` },
    ],
  },

  flashcards: [
    { id: 'fc-rule', front: 'Dijkstra\'s greedy rule?', back: 'Settle the unsettled vertex with the smallest estimate; relax its out-edges. Needs weights ≥ 0.' },
    { id: 'fc-invariant', front: 'Dijkstra\'s invariant and its proof idea?', back: 'Every settled vertex has dist = δ. On a shortest path to the next vertex u, the first unsettled vertex y already has dist[y] ≤ δ(y) ≤ δ(u).' },
    { id: 'fc-nonneg', front: 'Where does the proof use non-negative weights?', back: 'The part of a competing path after it leaves the settled set costs ≥ 0, so it cannot undercut the chosen vertex.' },
    { id: 'fc-neg', front: 'Negative-edge counterexample?', back: 's→a 1, s→b 2, b→a −2: textbook Dijkstra settles a at 1; the truth is 0.' },
    { id: 'fc-lazy', front: 'Lazy deletion in heapq?', back: 'Push `(d, v)` on every improvement; on pop, skip if `d > dist[u]`. ≤ E + 1 pushes.' },
    { id: 'fc-cost', front: 'Dijkstra complexities?', back: 'Binary heap $O((V + E) log V)$; array $O(V²)$; Fibonacci heap $O(E + V log V)$.' },
    { id: 'fc-early', front: 'When can you stop for a single target?', back: 'When the target is popped (non-stale), not when it is first relaxed.' },
    { id: 'fc-multi', front: 'Multi-source Dijkstra?', back: 'Push every source at distance 0 (super-source with 0-weight edges).' },
    { id: 'fc-state', front: 'State-space Dijkstra?', back: 'Vertex = (node, extra info such as coupons used); states × transitions decide the cost; first popped target state wins.' },
    { id: 'fc-other', front: 'Which other path costs work with Dijkstra?', back: 'Monotone, order-preserving ones: max edge (effort), product of probabilities ≤ 1 (max-heap), widest path.' },
    { id: 'fc-count', front: 'Counting shortest paths?', back: 'On `<` reset ways[v] = ways[u]; on `==` add ways[u]. Positive weights only.' },
    { id: 'fc-astar', front: 'A* in one line?', back: 'Dijkstra keyed by g + h with consistent h, i.e. on reduced weights w − h(u) + h(v) ≥ 0.' },
  ],
};
