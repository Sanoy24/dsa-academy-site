// Chapter 51 · Breadth-First Search. Data only (schema v1).
// Graph Basics (chapter 50) defines the vocabulary and the representations; Queues and Deques
// (chapter 18) previewed BFS and proved that the queue holds at most two consecutive distances.
// This chapter gives the full treatment: the algorithm with dist/parent and path reconstruction,
// the layer invariant and a complete shortest-path proof for unweighted graphs, why a vertex is
// marked when it is enqueued (the triangle counterexample and a ladder with 2^(k+1) − 1 pushes),
// O(V + E) justified per representation, grids and state graphs, multi-source BFS (a virtual
// super-source), and 0-1 BFS [Advanced]. Problems avoid chapter 18's Open the Lock and chapter 22's
// level-order traversals. Measured numbers were computed in CPython 3.13.5.

const G = (nodes, edges, highlight = [], directed = false) => ({ kind: 'graph', nodes, edges, directed, highlight });
const Q = (values) => ({ kind: 'queue', values });
const GR = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

// The running example: an undirected graph with distances S0 A1 B1 C2 D2 E3 F4 from S.
const SG_NODES = ['S', 'A', 'C', 'E', 'F', 'D', 'B'];
const SG_EDGES = [['S', 'A'], ['S', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['E', 'F']];
const SG = (highlight = []) => G(SG_NODES, SG_EDGES, highlight);

const ADJ = `adj = {
    'S': ['A', 'B'], 'A': ['S', 'C'], 'B': ['S', 'C', 'D'],
    'C': ['A', 'B', 'E'], 'D': ['B', 'E'], 'E': ['C', 'D', 'F'], 'F': ['E'],
}`;

export default {
  schemaVersion: 1,
  id: 'bfs',

  // A — objectives
  objectives: [
    'Run **breadth-first search** from a source with a FIFO queue, a `dist` map and a `parent` map, and reconstruct a shortest path by walking parents back from the target.',
    'Prove that BFS computes **shortest distances in unweighted graphs**: vertices leave the queue in non-decreasing distance (the **layer invariant**), and the first discovery of a vertex is along a fewest-edges path.',
    'Explain why a vertex must be marked **when it is enqueued**, not when it is dequeued, with a counterexample that gives a wrong distance (a triangle) and one that pushes $2^(k+1) − 1$ entries instead of $2k + 1$.',
    'Justify $O(V + E)$ with an adjacency list, $O(V²)$ with an adjacency matrix and $O(V · E)$ when scanning an edge list, and run BFS on **implicit graphs**: grids and state graphs whose vertices are generated on the fly.',
    'Use **multi-source BFS** (distance to the nearest of several sources, proved through a virtual super-source) and **0-1 BFS** with a deque for edge weights 0 and 1 [Advanced]; recognise when BFS is the wrong tool (other weights).',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'graph-basics': 'The vocabulary (vertex, edge, neighbour, degree, path, directed or undirected, connected component) and the three representations: adjacency list, adjacency matrix, edge list. This chapter uses an adjacency list as a `dict` (or a list of lists) from each vertex to its neighbours, and treats a grid as a graph whose neighbours come from a direction list. It writes $V$ and $E$ for the numbers of vertices and edges (that chapter\'s $n$ and $m$), as is usual in complexity bounds such as $O(V + E)$.',
    'queues-and-deques': '`collections.deque` with `append` and `popleft` (both $O(1)$), why `list.pop(0)` is $O(n)$, and the lemma proved there: in the BFS loop the queue holds discovery distances that are non-decreasing front to back and differ by at most 1. This chapter builds the full shortest-path proof on it.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Drop a stone in a pond. The ripple reaches everything one ring out, then everything two rings out, and so on: nothing at distance 3 gets wet before everything at distance 2 has. **Breadth-first search** explores a graph the same way. From a start vertex it visits all neighbours, then all neighbours of neighbours, ring by ring. Because the rings go out in order, the first time BFS reaches a vertex, it has reached it by a path with the fewest possible edges.' },
    { t: 'p', text: 'That one property makes BFS the standard tool for "fewest steps": the fewest moves in a maze, the fewest word changes from *cold* to *warm*, the fewest friends-of-friends between two people, the fewest turns of a puzzle. The machinery is a FIFO queue and a rule about when to mark a vertex as seen. Getting that rule wrong still produces plausible output, which is why this chapter proves the rule and shows the counterexamples.' },
    { t: 'predict', prompt: 'A triangle: S is joined to A and B, and A is joined to B. BFS from S. What is the distance to B, in edges?', accept: ['1', 'one'], numeric: true, placeholder: 'edges', explain: 'B is a neighbour of S, so its distance is **1**. A BFS that marks vertices only when they leave the queue reaches B again from A before B leaves the queue, and overwrites its distance with 2 (listing 3 prints exactly that). Marking on enqueue is what prevents it.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'algorithm', title: 'The algorithm: a queue, a distance map, a parent map', label: 'essential',
      blocks: [
        { t: 'p', text: 'BFS from a source $s$ keeps three things. `dist[v]` is the number of edges on the path BFS found to $v$; a vertex is in `dist` exactly when it has been **discovered**. `parent[v]` is the vertex it was discovered from, so the parents form a tree rooted at $s$, the **BFS tree**. The **queue** holds discovered vertices whose neighbours have not been examined yet: the frontier.' },
        { t: 'list', ordered: true, items: [
          'Put $s$ in `dist` with distance 0 and in the queue.',
          'While the queue is not empty, take the vertex $u$ at the front.',
          'For each neighbour $v$ of $u$ that is not yet discovered: set `dist[v] = dist[u] + 1`, `parent[v] = u`, and append $v$ at the back.',
        ] },
        { t: 'p', text: 'Every vertex is discovered at most once, so it enters the queue at most once and leaves it at most once. When BFS stops, `dist` holds exactly the vertices **reachable** from $s$ (a vertex is discovered only through an edge from a discovered vertex, and every vertex on a path from $s$ gets discovered in turn). Vertices in other components never appear: BFS from one source explores one component (for undirected graphs) or the set reachable from it (for directed ones).' },
        { t: 'p', text: '**Reconstructing a path.** `dist[t]` gives the length; the path itself comes from walking `parent` from $t$ back to $s$ and reversing (listing 1). Storing one parent per vertex costs $O(V)$, while storing a whole path per vertex would cost $O(V²)$ in the worst case. Any shortest path can be returned this way; which one depends on the order of the neighbour lists.' },
        { t: 'figure', diagram: SG(['S']), caption: 'The running example. From S: A and B are at distance 1, C and D at 2, E at 3, F at 4. The path S, A, C, E, F has 4 edges, and so does S, B, D, E, F.' },
        { t: 'p', text: '**Layers.** Write $Lₖ$ for the set of vertices at distance exactly $k$ from $s$. Then $L₀ = {s}$ and $Lₖ₊₁$ is the set of neighbours of $Lₖ$ that are in no earlier layer: to be at distance $k + 1$ a vertex needs a neighbour at distance $k$, and it must not be closer. BFS computes the layers one after another, and listing 2 builds them explicitly as lists. On the running example: $L₀ = {S}$, $L₁ = {A, B}$, $L₂ = {C, D}$, $L₃ = {E}$, $L₄ = {F}$.' },
      ],
    },
    {
      id: 'proof', title: 'Why BFS finds shortest paths: the layer invariant', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $δ(v)$ be the true distance: the fewest edges on any path from $s$ to $v$ ($∞$ if there is none). We prove `dist[v]` $= δ(v)$ for every vertex. Two facts carry the proof. The first is from [Queues and Deques](#queues-and-deques):' },
        { t: 'callout', tone: 'proof', title: 'Lemma 1 (monotone queue)', blocks: [
          { t: 'p', text: 'At every moment the queue, front to back, holds `dist` values $d₁ ≤ d₂ ≤ … ≤ dᵣ$ with $dᵣ ≤ d₁ + 1$. **Proof.** True for the queue $[s]$. Dequeuing the front $u$ (value $d₁$) and appending vertices with value $d₁ + 1$ keeps the order (every remaining value is between $d₁$ and $d₁ + 1$) and the spread (the new front is $≥ d₁$, the new back is $d₁ + 1$). **Consequence:** vertices are dequeued in non-decreasing order of `dist`, and every vertex at distance $k$ is dequeued before any vertex at distance $k + 1$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Theorem (BFS computes δ)', blocks: [
          { t: 'p', text: '**Upper part: `dist[v]` $≥ δ(v)$.** By induction on discovery order, `dist[v]` is the length of the real path $s → … → parent[v] → v$ in the BFS tree. No path is shorter than $δ(v)$.' },
          { t: 'p', text: '**Lower part: `dist[v]` $≤ δ(v)$.** Suppose not, and among the reachable vertices with `dist[v]` $> δ(v)$ (or never discovered) pick $v$ with the **smallest** $δ(v)$. Then $v ≠ s$. Let $u$ be the vertex before $v$ on a shortest path, so $δ(u) = δ(v) − 1$, and by minimality `dist[u]` $= δ(u)$; in particular $u$ is discovered and eventually dequeued. When $u$ is dequeued, look at $v$. If $v$ is undiscovered, BFS sets `dist[v]` $=$ `dist[u]` $+ 1 = δ(v)$: contradiction. Otherwise $v$ was discovered earlier, from some $w$ that was dequeued before $u$ (or is $u$ itself), so `dist[w]` $≤$ `dist[u]` by Lemma 1 and `dist[v]` $=$ `dist[w]` $+ 1 ≤ δ(v)$: contradiction again. ∎' },
        ] },
        { t: 'p', text: 'The proof uses two things that a broken implementation can lose: that a vertex\'s distance is set **once**, at its first discovery (the next section), and that the queue is FIFO. Replace the queue with a stack and Lemma 1 fails at once: the most recently discovered (deepest) vertex is expanded first, and a far vertex can be discovered from it before a near one. That is depth-first search, which finds *a* path, not a shortest one ([Depth-First Search](#dfs)).' },
        { t: 'h', text: 'What the layers say about edges' },
        { t: 'p', text: 'In an **undirected** graph, every edge $(u, v)$ has $|δ(u) − δ(v)| ≤ 1$: going through the edge costs one step, so neither end can be more than one step farther than the other (the triangle inequality $δ(v) ≤ δ(u) + 1$, both ways). So every edge stays within a layer or joins adjacent layers. In a **directed** graph only $δ(v) ≤ δ(u) + 1$ holds for an edge $u → v$: an edge can jump back to any earlier layer but never forward by more than one. The undirected version is the key to [Bipartite Graphs](#bipartite): a graph is two-colourable exactly when no edge joins two vertices of the same layer.' },
      ],
    },
    {
      id: 'marking', title: 'Mark on enqueue, not on dequeue', label: 'essential',
      blocks: [
        { t: 'p', text: 'There are two moments a vertex could be marked "seen": when it is **discovered** (pushed into the queue) or when it is **expanded** (popped from it). The correct BFS marks on discovery, by putting the vertex in `dist` before it enters the queue. Marking on dequeue looks natural, since that is when the vertex is "visited", and it breaks two things.' },
        { t: 'callout', tone: 'counterexample', title: 'Wrong distance on a triangle', blocks: [
          { t: 'p', text: 'S is joined to A and B, and A to B. A BFS that adds vertices to `visited` only when they leave the queue: pop S, mark it, push A and B with distance 1. Pop A, mark it; B is not marked yet (it is still in the queue), so B is pushed **again** with distance $1 + 1 = 2$, overwriting its correct distance 1. Listing 3 prints `{\'s\': 0, \'a\': 1, \'b\': 2}`. The theorem\'s proof fails exactly where it assumed that a discovered vertex keeps its first distance.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Exponentially many queue entries', blocks: [
          { t: 'p', text: 'Take a "ladder": $s$, then $k$ layers of two vertices, each vertex joined to both vertices of the next layer ($2k + 1$ vertices, $4k − 2$ edges). With marking on dequeue, each copy of a layer-$i$ vertex that is popped pushes both layer-$(i + 1)$ vertices again, because none of them has been popped yet. The number of copies doubles per layer: $2^(k+1) − 1$ pushes in total. Listing 3 counts 11 against 63 for $k = 5$, 21 against 2,047 for $k = 10$ and 41 against 2,097,151 for $k = 20$. Marking on enqueue pushes each vertex once: $2k + 1$.' },
        ] },
        { t: 'p', text: 'A **lazy** variant, which pushes freely but **skips** a popped vertex that is already marked, gets distances right (the first copy popped is the earliest discovered, by Lemma 1) and expands each vertex once. But it still pushes up to one entry per edge, so the queue needs $O(E)$ memory instead of $O(V)$: on the complete graph with 100 vertices it pushes 4,951 entries against 100. That lazy pattern is the right one for [Dijkstra\'s Algorithm](#dijkstra) and for 0-1 BFS below, where a vertex\'s tentative distance can genuinely improve; for plain BFS it is just waste.' },
        { t: 'note', text: 'Rule: test **and** mark in the same place, at the moment you push. "If not seen: mark, set distance, push".' },
      ],
    },
    {
      id: 'cost', title: 'Cost in each representation', label: 'essential',
      blocks: [
        { t: 'p', text: 'With marking on enqueue each vertex is pushed and popped at most once: $O(V)$ queue work. The rest is the neighbour scans, done once per popped vertex. Their total depends on how the graph is stored:' },
        { t: 'table', head: ['representation', 'cost of listing the neighbours of u', 'total BFS time', 'why'], rows: [
          ['adjacency list', '$O(deg(u))$', '$O(V + E)$', 'Σ deg(u) over all vertices is $2E$ (undirected: each edge is in two lists) or $E$ (directed). Plus $O(V)$ for the queue and the maps.'],
          ['adjacency matrix', '$O(V)$: scan a whole row', '$O(V²)$', 'Each popped vertex scans $V$ cells whether or not they are edges. Good only for dense graphs, where $E$ is near $V²$ anyway.'],
          ['edge list', '$O(E)$: scan every edge', '$O(V · E)$', 'Nothing is indexed by vertex. Build an adjacency list first in $O(V + E)$, then run BFS.'],
          ['grid, $R × C$ cells', '$O(1)$: four (or eight) offsets', '$O(RC)$', '$V = RC$ and $E ≤ 2RC$ (each cell has at most 4 neighbours, each edge counted twice).'],
          ['state graph', 'cost of generating the moves', '$O(states × moves × cost per move)$', 'The graph is never built; only the reachable states are ever touched.'],
        ] },
        { t: 'p', text: 'Measured in CPython 3.13 on random undirected graphs with $E = 5V$ edges: at $V = 2000$, BFS on an adjacency list took 0.002 s, on an adjacency matrix 0.29 s, and by scanning the edge list for every popped vertex 10.2 s. On a random graph with $V = 5 × 10⁵$ and $E = 10⁶$, adjacency-list BFS took 1.26 s. Theory predicts the ratio: the matrix checks $V² = 4 × 10⁶$ cells, the lists hold $2E = 2 × 10⁴$ entries, about 180 times fewer; the measured ratio is about 145.' },
        { t: 'p', text: '**The queue itself matters.** `list.pop(0)` shifts every remaining element, so a queue of length $q$ costs $O(q)$ per pop. On a star (one centre joined to $10⁵$ leaves) the queue holds all the leaves at once: BFS with `pop(0)` took 12.2 s against 0.039 s with `deque.popleft()`; with $2 × 10⁵$ leaves, 52 s against 0.053 s. Always use `collections.deque`.' },
        { t: 'p', text: '**Space** is $O(V)$ for `dist`, `parent` and the queue (each holds every vertex at most once), on top of the graph itself. The queue can really hold $Θ(V)$ vertices at once: the star\'s whole second layer.' },
      ],
    },
    {
      id: 'implicit', title: 'Grids and state graphs: BFS without building the graph', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many BFS problems never mention a graph. A **grid** is a graph whose vertices are cells and whose edges join cells that are next to each other ([Grids and Matrices](#matrices) set up the `(r, c)` conventions and the direction list). A **state graph** has one vertex per configuration of a puzzle and one edge per legal move: a lock\'s four digits, a word in a word ladder, a board position. In both cases the neighbours are **generated** from the vertex when it is popped, and the graph is never stored.' },
        { t: 'list', items: [
          '**Vertex = everything that determines the future.** In a plain maze it is `(r, c)`. If you may also break up to $k$ walls, two visits to the same cell with different numbers of walls left are different situations, so the vertex is `(r, c, walls_left)` (practice problem 4). Getting the state too small gives wrong answers; getting it too large costs time.',
          '**Mark with a structure that fits the state:** a 2D `dist` array for cells, a `set` or `dict` of tuples or strings for general states.',
          '**Bounds checks come first.** `grid[r - 1]` with $r = 0$ is `grid[-1]`, the last row in Python: a silent wrap, not an error. Test `0 <= nr < R and 0 <= nc < C` before indexing.',
          '**Stop early** when the target is discovered or popped: by the theorem its distance is already final. This can save most of the work in a large state space.',
          '**Count the states** before coding: $R · C · (k + 1)$ for walls, $10⁴$ for a 4-digit lock, $n · 2ⁿ$ for "visit all vertices". That number, times the moves per state, is the running time.',
        ] },
        { t: 'p', text: 'Some "BFS" problems hide a line or a tree. Jump game II in [Greedy Algorithms](#greedy) is BFS on a line whose layers are contiguous ranges, which is why one pass suffices. Level-order traversal of a binary tree ([Tree Traversals](#tree-traversals)) is BFS without a visited set, since a tree has no second path to any node.' },
      ],
    },
    {
      id: 'multi', title: 'Multi-source BFS: distance to the nearest source', label: 'essential',
      blocks: [
        { t: 'p', text: 'Often the question is not "how far from $s$?" but "how far from the **nearest** of these sources?": the nearest exit from every cell, the time for rot to spread from several rotten oranges, the distance from every land cell to the sea. Running one BFS per source and taking the minimum costs $O(k(V + E))$ for $k$ sources. **Multi-source BFS** does it in one pass: put **all** sources in the queue at distance 0, then run the ordinary loop (listing 5).' },
        { t: 'callout', tone: 'proof', title: 'Why one BFS is enough: the super-source', blocks: [
          { t: 'p', text: 'Add an imaginary vertex $σ$ with an edge to every source. A path from $σ$ to $v$ is one edge to some source followed by a path from that source, so $δσ(v) = 1 + min over sources of δ(source, v)$. Ordinary BFS from $σ$ computes $δσ$ (the theorem), and after its first step its queue holds exactly all the sources with distance 1, in the order they were listed. Starting the queue with all sources at distance 0 is that BFS with every distance shifted down by 1. So `dist[v]` is the distance to the nearest source. ∎' },
        ] },
        { t: 'p', text: 'The same trick answers "how long until everything is reached?" (the largest `dist`), and with a label copied from parent to child, "which source is nearest?" (each vertex inherits the label of the vertex that discovered it; ties go to whichever source\'s wave arrived first in queue order).' },
      ],
    },
    {
      id: 'weights', title: 'When BFS is not enough: weights, and 0-1 BFS', label: 'advanced',
      blocks: [
        { t: 'p', text: 'BFS minimises the **number of edges**. With weights it can be wrong: if $s → t$ costs 5 and $s → a → t$ costs $1 + 1$, BFS reaches $t$ first along the one-edge path and reports it, though the two-edge path is cheaper. Lemma 1 orders vertices by edge count, not by cost. For non-negative weights the fix is a priority queue ordered by cost, [Dijkstra\'s Algorithm](#dijkstra); [Shortest Paths: The Problem, BFS and 0-1 BFS](#shortest-paths-intro) maps out which algorithm fits which kind of graph. Small integer weights can also be handled by splitting each edge of weight $w$ into $w$ unit edges, at a cost of $O(V + Σ w)$.' },
        { t: 'p', text: '**0-1 BFS.** When every weight is 0 or 1 (a free move or a paid one: walking along an arrow or changing it, moving through an open cell or breaking a wall) a **deque** replaces the priority queue. Pop the front $u$. For each edge $u → v$ of weight $w$ that improves `dist[v]`, set `dist[v] = dist[u] + w` and push $v$ to the **front** if $w = 0$ and to the **back** if $w = 1$ (listing 6).' },
        { t: 'callout', tone: 'proof', title: 'Why the deque stays sorted', blocks: [
          { t: 'p', text: '**Invariant:** the deque\'s entries, front to back, carry distances $D … D$ followed by $D + 1 … D + 1$ for some $D$ (each entry carries the distance its vertex had when pushed). Popping the front gives a vertex with distance $D$, the smallest in the deque. A weight-0 relaxation creates distance $D$ and goes to the front; a weight-1 relaxation creates $D + 1$ and goes to the back; both keep the shape. So vertices are popped in non-decreasing distance, which is exactly what Dijkstra\'s algorithm does with a heap, and the same proof applies: when a vertex is popped for the first time its distance is final.' },
          { t: 'p', text: 'Unlike plain BFS, a vertex can be pushed more than once: first through a weight-1 edge, later improved through a weight-0 edge. The second push goes to the front and is popped first; the old copy is **stale** and must be skipped when it surfaces (the `done` check). Each push is caused by an edge relaxation, so there are at most $E + 1$ pushes, and the total time is $O(V + E)$.' },
        ] },
      ],
    },
    {
      id: 'uses', title: 'Strengths, weaknesses and real uses', label: 'essential',
      blocks: [
        { t: 'table', head: ['', 'BFS', 'DFS (next chapter)'], rows: [
          ['finds', 'shortest paths by edge count', 'some path; structure (components, cycles, orderings)'],
          ['frontier', 'FIFO queue, can hold a whole layer', 'stack or recursion, holds one path'],
          ['memory on a wide, shallow graph', 'large (the widest layer)', 'small'],
          ['memory on a long path', 'small', 'large (the path), and recursion limits'],
          ['stops early at the target', 'yes, and the answer is optimal', 'yes, but the path may be long'],
        ] },
        { t: 'list', items: [
          '**Use BFS for:** fewest moves, fewest hops, nearest-something, spreading over time (rot, fire, infection), shortest transformation sequences, and level structure (bipartite tests, "all vertices at distance $k$").',
          '**Do not use BFS for:** weighted shortest paths (Dijkstra, Bellman–Ford), counting all paths (DP on a DAG), or questions that need finishing order (topological sort, cycles, strongly connected components), which come from DFS.',
          '**Real uses:** web crawlers (pages by link distance), social-network degrees of separation, garbage collectors (Cheney\'s copying collector scans live objects breadth-first, using the new space itself as the queue), network broadcast and routing tables (fewest hops), puzzle solvers, and flood-style spreading in games and image tools.',
          '**Variants worth knowing by name** [Advanced]: **bidirectional BFS** runs one search from each end and stops when they meet; with branching factor $b$ and distance $d$ it touches about $2b^(d/2)$ states instead of $b^d$. It needs a known target and reversible moves.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'graph-search', state: { mode: 'bfs' }, caption: 'BFS one vertex at a time. The amber vertex is being processed, dashed ones wait in the queue, filled ones are done, and thick edges form the BFS tree.' },
    { diagram: SG(['S', 'A', 'B']), caption: 'BFS from S after its first step: layer 1 = {A, B} is discovered and queued.' },
    { diagram: Q(['C:2', 'D:2']), caption: 'The queue after A and B are popped: C and D, both at distance 2 (vertex:distance). By Lemma 1 the queue never holds more than two consecutive distances.' },
    { diagram: G(['s', 'a', 'b'], [['s', 'a'], ['s', 'b'], ['a', 'b']], ['b']), caption: 'The triangle counterexample. Marking on dequeue lets A push B again with distance 2, though B is a neighbour of S.' },
    { diagram: GR([[0, 1, 2, '#', 2], [1, '#', 3, 2, 1], [2, 3, 4, '#', 0], ['#', 4, '#', 2, 1]], [[0, 0], [2, 4]]), caption: 'Multi-source BFS (listing 5): distance from every open cell to the nearest source (highlighted, distance 0). Walls are `#`.' },
  ],

  // F — code
  code: [
    {
      id: 'bfs', title: 'BFS with distances, parents and path reconstruction',
      code: `from collections import deque

def bfs(adj, s):
    """Fewest-edge distances from s in an unweighted graph.
    adj maps every vertex to a list of its neighbours."""
    dist = {s: 0}
    parent = {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:              # first discovery: mark it now
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    return dist, parent

def path_to(parent, t):
    """The path BFS found from the source to t, or None if t was never reached."""
    if t not in parent:
        return None
    path = []
    while t is not None:
        path.append(t)
        t = parent[t]
    return path[::-1]

${ADJ}
dist, parent = bfs(adj, 'S')
print(dist)                   # {'S': 0, 'A': 1, 'B': 1, 'C': 2, 'D': 2, 'E': 3, 'F': 4}
print(path_to(parent, 'F'))   # ['S', 'A', 'C', 'E', 'F']`,
      walkthrough: [
        { lines: [6, 8], text: 'Being in `dist` means "discovered". The source is discovered at distance 0 with no parent. `deque` gives $O(1)$ pops from the front.' },
        { lines: [9, 10], text: 'Pop the oldest discovered vertex. By Lemma 1, vertices come out in non-decreasing distance.' },
        { lines: [11, 15], text: 'Test and mark in one place, at discovery. Each vertex enters `dist` and the queue once, so the loop body over `adj[u]` runs once per vertex: $Σ deg(u)$ in total.' },
        { lines: [18, 26], text: 'Walk the parent pointers back to the source (whose parent is `None`), then reverse. The path has `dist[t]` edges.' },
        { lines: [28, 31], text: 'The adjacency list of the running example (undirected, so every edge is listed at both ends).' },
      ],
      tests: [
        { input: 'path_to(bfs(adj, "S")[1], "S")', expected: "['S']" },
        { input: 'bfs({"x": []}, "x")[0]', expected: "{'x': 0}" },
        { input: 'bfs({"a": ["b"], "b": ["a"], "c": []}, "a")[0]', expected: "{'a': 0, 'b': 1}" },
        { input: 'path_to(bfs({"a": ["b"], "b": ["a"], "c": []}, "a")[1], "c")', expected: 'None' },
        { input: 'bfs(adj, "F")[0]["S"]', expected: '4' },
      ],
    },
    {
      id: 'layers', title: 'BFS layer by layer',
      code: `def bfs_layers(adj, s):
    """The layers L0, L1, ...: layers[k] lists the vertices at distance exactly k."""
    seen = {s}
    layers = [[s]]
    while True:
        nxt = []
        for u in layers[-1]:          # expand the whole current layer
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    nxt.append(v)
        if not nxt:
            return layers
        layers.append(nxt)

${ADJ}
print(bfs_layers(adj, 'S'))   # [['S'], ['A', 'B'], ['C', 'D'], ['E'], ['F']]`,
      walkthrough: [
        { lines: [6, 11], text: 'The next layer is every unseen neighbour of the current layer: exactly the definition of $Lₖ₊₁$. The two lists play the role of the queue\'s two distance values.' },
        { lines: [12, 14], text: 'An empty next layer means everything reachable has been seen. The number of layers minus one is the largest distance (the **eccentricity** of $s$).' },
      ],
      tests: [
        { input: 'bfs_layers({"a": []}, "a")', expected: "[['a']]" },
        { input: 'len(bfs_layers(adj, "F")) - 1', expected: '4' },
        { input: 'bfs_layers({1: [2, 3], 2: [4], 3: [4], 4: []}, 1)', expected: '[[1], [2, 3], [4]]' },
      ],
    },
    {
      id: 'marking', title: 'Marking on enqueue against marking on dequeue',
      code: `from collections import deque

def bfs_mark_on_enqueue(adj, s):
    dist = {s: 0}
    q, pushes = deque([s]), 1
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
                pushes += 1
    return dist, pushes

def bfs_mark_on_dequeue(adj, s):
    """BROKEN: a vertex counts as visited only once it leaves the queue."""
    dist, visited = {s: 0}, set()
    q, pushes = deque([s]), 1
    while q:
        u = q.popleft()
        visited.add(u)
        for v in adj[u]:
            if v not in visited:
                dist[v] = dist[u] + 1      # may overwrite a shorter distance
                q.append(v)
                pushes += 1
    return dist, pushes

triangle = {'s': ['a', 'b'], 'a': ['s', 'b'], 'b': ['s', 'a']}
print(bfs_mark_on_enqueue(triangle, 's'))   # ({'s': 0, 'a': 1, 'b': 1}, 3)
print(bfs_mark_on_dequeue(triangle, 's'))   # ({'s': 0, 'a': 1, 'b': 2}, 4)

def ladder(k):
    """s, then k layers of two vertices; each is joined to both vertices of the next layer."""
    adj = {'s': [(1, 0), (1, 1)]}
    for i in range(1, k + 1):
        prev = ['s'] if i == 1 else [(i - 1, 0), (i - 1, 1)]
        nxt = [(i + 1, 0), (i + 1, 1)] if i < k else []
        for j in (0, 1):
            adj[(i, j)] = prev + nxt
    return adj

for k in (5, 10, 20):
    print(k, bfs_mark_on_enqueue(ladder(k), 's')[1], bfs_mark_on_dequeue(ladder(k), 's')[1])
# 5 11 63
# 10 21 2047
# 20 41 2097151`,
      walkthrough: [
        { lines: [3, 13], text: 'Correct BFS, counting pushes: every vertex is pushed once.' },
        { lines: [15, 27], text: 'The broken version tests `visited`, which is only filled at pop time. A vertex sitting in the queue looks unvisited, so it is pushed again and its distance overwritten.' },
        { lines: [29, 31], text: 'The triangle: B gets distance 2 because A pushes it again before B leaves the queue.' },
        { lines: [33, 47], text: 'The ladder: each popped copy of a layer-$i$ vertex pushes both layer-$(i + 1)$ vertices, so the copies double per layer: $2^(k+1) − 1$ pushes against $2k + 1$.' },
      ],
      tests: [
        { input: 'bfs_mark_on_dequeue(ladder(3), "s")[1]', expected: '15' },
        { input: 'bfs_mark_on_enqueue(ladder(3), "s")[1]', expected: '7' },
        { input: 'bfs_mark_on_enqueue(ladder(4), "s")[0][(4, 1)]', expected: '4' },
      ],
    },
    {
      id: 'grid', title: 'Fewest moves in a grid maze',
      code: `from collections import deque

DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]     # down, up, right, left

def grid_steps(grid, start, goal):
    """Fewest moves between open cells ('.') of a grid with walls ('#').
    One move goes up, down, left or right. -1 if the goal cannot be reached."""
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]          # -1 = not discovered
    r0, c0 = start
    dist[r0][c0] = 0
    q = deque([start])
    while q:
        r, c = q.popleft()
        if (r, c) == goal:
            return dist[r][c]                    # final, by the theorem
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '.' and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return -1

maze = ["..#....",
        ".##.##.",
        "....#..",
        "##.#..#",
        "......."]
print(grid_steps(maze, (0, 0), (0, 6)))   # 10
print(grid_steps(maze, (0, 0), (0, 3)))   # 7
print(grid_steps(maze, (0, 0), (0, 2)))   # -1`,
      walkthrough: [
        { lines: [3, 3], text: 'Neighbours come from a direction list: the grid is an implicit graph and is never converted to an adjacency list.' },
        { lines: [9, 12], text: 'A 2D `dist` array doubles as the visited mark: $O(RC)$ space, no hashing.' },
        { lines: [15, 16], text: 'Stopping when the goal is popped is safe: its distance was fixed at discovery and is the true distance.' },
        { lines: [19, 19], text: 'Bounds first, then the wall test, then the mark. Python evaluates `and` left to right, so `grid[nr][nc]` is never read out of range (and never wraps through a negative index).' },
        { lines: [31, 31], text: '`(0, 2)` is a wall, so it is never discovered: `-1`.' },
      ],
      tests: [
        { input: 'grid_steps(["."], (0, 0), (0, 0))', expected: '0' },
        { input: 'grid_steps([".#.", ".#.", "..."], (0, 0), (0, 2))', expected: '6' },
        { input: 'grid_steps([".#", "#."], (0, 0), (1, 1))', expected: '-1' },
        { input: 'grid_steps(maze, (0, 0), (4, 0))', expected: '8' },
      ],
    },
    {
      id: 'multi', title: 'Multi-source BFS: distance to the nearest source',
      code: `from collections import deque

DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]

def nearest_source(grid):
    """For every cell: moves to the nearest 'S' cell, avoiding walls '#'. -1 if none is reachable."""
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r in range(R):                        # every source starts at distance 0
        for c in range(C):
            if grid[r][c] == 'S':
                dist[r][c] = 0
                q.append((r, c))
    while q:                                  # then the ordinary BFS loop
        r, c = q.popleft()
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != '#' and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist

for row in nearest_source(["S..#.", ".#...", "...#S", "#.#.."]):
    print(row)
# [0, 1, 2, -1, 2]
# [1, -1, 3, 2, 1]
# [2, 3, 4, -1, 0]
# [-1, 4, -1, 2, 1]`,
      walkthrough: [
        { lines: [9, 14], text: 'The only change from single-source BFS: the queue starts with every source. This is BFS from a virtual super-source after its first step.' },
        { lines: [15, 21], text: 'Unchanged loop. Each cell is discovered once, by the first wave to reach it, which is the nearest source\'s wave (ties: whichever came first in queue order).' },
        { lines: [24, 29], text: 'Cell `(2, 2)` is 4 moves from both sources. Walls keep `-1`, as do open cells cut off from every source.' },
      ],
      tests: [
        { input: 'nearest_source(["S"])', expected: '[[0]]' },
        { input: 'nearest_source(["S.S"])', expected: '[[0, 1, 0]]' },
        { input: 'nearest_source(["S#."])', expected: '[[0, -1, -1]]' },
        { input: 'nearest_source(["...", "...", "..S"])[0][0]', expected: '4' },
      ],
    },
    {
      id: 'zero-one', title: '0-1 BFS with a deque [Advanced]',
      code: `from collections import deque

def zero_one_bfs(adj, s):
    """adj[u] = list of (v, w) with w in {0, 1}. Cheapest path cost from s to every vertex."""
    INF = float('inf')
    dist = {u: INF for u in adj}
    dist[s] = 0
    dq = deque([s])
    done = set()
    while dq:
        u = dq.popleft()
        if u in done:
            continue                    # a stale copy: u was settled by an earlier pop
        done.add(u)
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                if w == 0:
                    dq.appendleft(v)    # same distance as u: to the front
                else:
                    dq.append(v)        # one more than u: to the back
    return dist

adj = {'s': [('x', 1), ('y', 1)], 'x': [('t', 1)], 'y': [('t', 0)], 't': []}
print(zero_one_bfs(adj, 's'))   # {'s': 0, 'x': 1, 'y': 1, 't': 1}

adj2 = {'s': [('t', 1), ('a', 0)], 'a': [('b', 0)], 'b': [('t', 0)], 't': []}
print(zero_one_bfs(adj2, 's'))  # {'s': 0, 'a': 0, 'b': 0, 't': 0}`,
      walkthrough: [
        { lines: [6, 9], text: 'Every vertex starts at infinity; `done` records the vertices whose distance is final (popped once).' },
        { lines: [11, 14], text: 'A vertex can be in the deque twice (pushed at $D + 1$, then improved to $D$). The improved copy is popped first; the stale one is skipped.' },
        { lines: [15, 21], text: 'Relax each edge. Weight 0 keeps the distance, so the vertex joins the front; weight 1 adds one, so it joins the back. This keeps the deque sorted with at most two distinct values.' },
        { lines: [24, 25], text: '`t` is first pushed at cost 2 (through `x`), then improved to 1 through the free edge from `y`, and pushed again at the front.' },
        { lines: [27, 28], text: 'Plain BFS would report `t` at 1 edge, cost 1; the three free edges make it cost 0.' },
      ],
      tests: [
        { input: 'zero_one_bfs({"a": []}, "a")', expected: "{'a': 0}" },
        { input: 'zero_one_bfs({"a": [("b", 1)], "b": [], "c": []}, "a")["c"]', expected: 'inf' },
        { input: 'zero_one_bfs({"a": [("b", 0)], "b": [("a", 0)]}, "b")', expected: "{'a': 0, 'b': 0}" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'BFS, adjacency list', best: '$O(1)$ with early exit (target popped at once)', average: '$O(V + E)$', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each vertex is pushed and popped once (marked on enqueue), and each adjacency list is scanned once when its vertex is popped: $Σ deg = 2E$ or $E$.' },
      { operation: 'BFS, adjacency matrix', worst: '$O(V²)$', space: '$O(V)$ extra', why: 'Each popped vertex scans a full row of $V$ entries, edges or not.' },
      { operation: 'BFS, edge list scanned per vertex', worst: '$O(V · E)$', space: '$O(V)$ extra', why: 'Every pop scans all $E$ edges. Convert to an adjacency list first: $O(V + E)$.' },
      { operation: 'BFS on an $R × C$ grid', worst: '$O(RC)$', space: '$O(RC)$', why: '$RC$ vertices, at most 4 neighbours each; `dist` is an $R × C$ array.' },
      { operation: 'BFS on a state graph', worst: '$O(S · m · g)$', space: '$O(S)$', why: '$S$ reachable states, $m$ moves per state, $g$ to generate and hash a move.' },
      { operation: 'path reconstruction', worst: '$O(dist[t])$', space: '$O(dist[t])$', why: 'One parent step per edge of the path.' },
      { operation: 'multi-source BFS ($k$ sources)', worst: '$O(V + E)$', space: '$O(V)$', why: 'One BFS from a virtual super-source; $k$ separate BFS runs would cost $O(k(V + E))$.' },
      { operation: '0-1 BFS', worst: '$O(V + E)$', space: '$O(V + E)$ deque in the worst case', why: 'At most one push per successful relaxation (≤ $E + 1$ pushes); each vertex is expanded once.' },
      { operation: 'lazy BFS (skip on pop)', worst: '$O(V + E)$', space: '$O(E)$ queue', why: 'Correct, but up to one queue entry per edge: 4,951 entries for 100 vertices of a complete graph.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** $O(V + E)$ hides the constant of the neighbour scan: with Python dictionaries and tuples as states, a BFS touches around $10⁶$ edges per second (1.26 s for $V = 5 × 10⁵$, $E = 10⁶$). For state graphs, the hashing of each state is usually the dominant cost; encode states as small integers or strings when the state space is large.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'BFS on the running example', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 from S on the running example (neighbour lists in alphabetical order). Show the queue after each pop and the final distances.' }],
      steps: [
        { text: 'Start: `dist = {S: 0}`, queue `[S]`.', state: Q(['S:0']) },
        { text: 'Pop S. Neighbours A, B are new: distance 1, parent S.', state: Q(['A:1', 'B:1']) },
        { text: 'Pop A. Neighbour S is known; C is new: distance 2, parent A.', state: Q(['B:1', 'C:2']) },
        { text: 'Pop B. S and C are known (C stays at 2, parent A); D is new: distance 2. The queue holds two consecutive distances, as Lemma 1 says.', state: Q(['C:2', 'D:2']) },
        { text: 'Pop C: E is new at 3. Pop D: E is already known. Pop E: F is new at 4. Pop F: nothing new.', state: Q(['F:4']) },
        { text: 'Distances S 0, A 1, B 1, C 2, D 2, E 3, F 4. Parents give F ← E ← C ← A ← S: the path S, A, C, E, F.', state: SG(['S', 'A', 'C', 'E', 'F']) },
      ],
      takeaway: 'Each vertex is discovered once, by the earliest-popped neighbour; the queue always holds at most two consecutive distances.',
    },
    {
      title: 'The triangle: what marking on dequeue does', level: 'easy',
      problem: [{ t: 'p', text: 'Trace `bfs_mark_on_dequeue` (listing 3) on the triangle S–A, S–B, A–B and find the first step where it departs from correct BFS.' }],
      steps: [
        { text: 'Pop S, mark S. A and B are not in `visited`: push both with distance 1. Correct so far.', state: Q(['a:1', 'b:1']) },
        { text: 'Pop A, mark A. Neighbour S is visited. Neighbour B is **not** in `visited`: it is in the queue but has not been popped. The broken code pushes B again and sets `dist[b] = 2`.', state: Q(['b:1', 'b:2']) },
        { text: 'Correct BFS would have found B in `dist` (it was discovered from S) and done nothing. The first discovery is the one Lemma 1 vouches for; the second comes from a vertex popped later and can only be worse or equal.' },
        { text: 'Result: `{s: 0, a: 1, b: 2}`, wrong. On the ladder graph the same mistake doubles the queue entries at every layer.', state: G(['s', 'a', 'b'], [['s', 'a'], ['s', 'b'], ['a', 'b']], ['b']) },
      ],
      takeaway: 'Test and mark at the moment of pushing; a vertex in the queue is already discovered.',
    },
    {
      title: 'Rotting oranges from two sources at once', level: 'medium',
      problem: [{ t: 'p', text: 'Grid (2 = rotten, 1 = fresh, 0 = empty): rows `[2, 1, 1]`, `[1, 1, 1]`, `[0, 1, 2]`. Each minute every rotten orange rots its four neighbours. How many minutes until no fresh orange remains? Use multi-source BFS (practice problem 3).' },
      ],
      steps: [
        { text: 'Minute 0: both rotten oranges go into the queue at distance 0. Fresh count 6.', state: GR([[2, 1, 1], [1, 1, 1], [0, 1, 2]], [[0, 0], [2, 2]]) },
        { text: 'Popping the distance-0 cells discovers `(0, 1)` and `(1, 0)` from the top-left and `(1, 2)` and `(2, 1)` from the bottom-right: all at distance 1. Fresh count 2.', state: GR([[2, 2, 1], [2, 1, 2], [0, 2, 2]], [[0, 1], [1, 0], [1, 2], [2, 1]]) },
        { text: 'Popping the distance-1 cells discovers `(0, 2)` (from `(0, 1)`) and `(1, 1)` (from `(0, 1)`, the first of its neighbours popped): distance 2. Fresh count 0.', state: GR([[2, 2, 2], [2, 2, 2], [0, 2, 2]], [[0, 2], [1, 1]]) },
        { text: 'The answer is the largest distance assigned: **2**. Two separate BFS runs would give distances 4 and 4 for the far corners and need a minimum per cell; the single BFS gets the minimum automatically, by the super-source argument.' },
      ],
      takeaway: 'Seed the queue with every source at distance 0; the largest distance is the time until everything is reached.',
    },
    {
      title: '0-1 BFS with a stale copy', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 6 on edges s→x (1), s→y (1), x→t (1), y→t (0). Show the deque after each pop and explain the `done` check.' }],
      steps: [
        { text: 'Start: `dist[s] = 0`, deque `[s]`. Pop s: relax s→x to 1 (back), s→y to 1 (back).', state: Q(['x:1', 'y:1']) },
        { text: 'Pop x: relax x→t to $1 + 1 = 2$ and push t at the back. The deque holds distances 1 and 2: two consecutive values.', state: Q(['y:1', 't:2']) },
        { text: 'Pop y: relax y→t: $1 + 0 = 1 < 2$. Set `dist[t] = 1` and push t at the **front**. The old copy of t, pushed at 2, is still in the deque.', state: Q(['t:1', 't:2']) },
        { text: 'Pop t: not done; mark it done (distance 1, final). Pop t again: already done, a stale copy, skip.', state: Q([]) },
        { text: 'Final costs: s 0, x 1, y 1, t 1. Without the `done` check the stale copy would be expanded again; here harmlessly, but in general that can repeat work for every vertex.' },
      ],
      takeaway: 'In 0-1 BFS distances can improve after a push; the deque stays sorted, and the first pop of a vertex is final.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Marking a vertex when it is popped', blocks: [
      { t: 'p', text: 'It gives wrong distances (the triangle: B at 2 instead of 1) and can push exponentially many entries (the ladder: $2^(k+1) − 1$). Mark when you push. If you deliberately use the lazy pattern, skip already-marked vertices when they are popped and never overwrite a distance.' },
    ] },
    { kind: 'mistake', title: 'Using a list as the queue', blocks: [
      { t: 'p', text: '`list.pop(0)` is $O(n)$: 12.2 s instead of 0.039 s on a star with $10⁵$ leaves. Use `deque.popleft()`. (Appending to a list and walking it with an index also works, at the cost of keeping every vertex in memory.)' },
    ] },
    { kind: 'misconception', title: '"BFS finds shortest paths" (in any graph)', blocks: [
      { t: 'p', text: 'Only by **edge count**. With weights, $s → t$ costing 5 beats nothing: $s → a → t$ at $1 + 1$ is cheaper, and BFS still reports the one-edge path. Use 0-1 BFS for weights 0 and 1 and Dijkstra for other non-negative weights.' },
    ] },
    { kind: 'mistake', title: 'Building an undirected adjacency list in one direction', blocks: [
      { t: 'p', text: 'For an undirected edge list, append `b` to `adj[a]` **and** `a` to `adj[b]`. Also create an empty list for every vertex $0 … n − 1$ (or use `defaultdict(list)`), or an isolated vertex raises `KeyError` when popped.' },
    ] },
    { kind: 'edge-case', title: 'Edges to test', blocks: [
      { t: 'list', items: [
        'Source equals target: distance 0, path of one vertex.',
        'Target unreachable (another component, or walled off): return the agreed sentinel (`-1`, `None`, `0`), not a crash.',
        'The start or target cell itself is a wall in a grid problem.',
        'A $1 × 1$ grid, a single row or column (neighbours fall off the edge), a vertex with no edges.',
        'No sources at all in a multi-source problem, or nothing left to reach (rotting oranges with no fresh orange: 0 minutes).',
        'Self-loops and repeated edges: harmless, the vertex is already discovered.',
      ] },
    ] },
    { kind: 'mistake', title: 'Off-by-one in "minutes" and "path length"', blocks: [
      { t: 'p', text: 'Decide whether the answer counts **edges** (moves, minutes, transformations) or **vertices** (cells on the path, words in the ladder). Word ladder counts words, so its answer is `dist + 1` from a start at distance 0, or start at 1. Rotting oranges is the largest distance, not the number of BFS rounds including the empty last one.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not naming the state', blocks: [
      { t: 'p', text: 'For a state-graph problem, say out loud what a vertex is, what an edge is, and how many states there are, before coding. "A state is (row, column, walls left), at most $R · C · (k + 1)$ states, four moves each" justifies the algorithm and its complexity at once, and catches a too-small state (marking cells alone in the walls problem gives wrong answers).' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bfs', note: 'The chapter\'s pattern. Signals: "fewest steps / moves / transformations", an unweighted graph or grid, nearest-of-many, spreading over time.' },
    { pattern: 'matrix-traversal', note: 'Grids are implicit graphs: direction lists, bounds checks before indexing, a 2D `dist` array as the visited mark ([Grids and Matrices](#matrices)).' },
    { pattern: 'tree-traversal', note: 'Level-order traversal is BFS on a tree, without a visited set because a tree has one path to each node ([Tree Traversals](#tree-traversals)).' },
    { pattern: 'greedy', note: 'Jump game II is BFS on a line whose layers are ranges, collapsed into one greedy pass ([Greedy Algorithms](#greedy)).' },
    { pattern: 'shortest-path', note: 'BFS is the unit-weight case of shortest paths; 0-1 BFS the two-weight case; Dijkstra the general non-negative case ([Dijkstra\'s Algorithm](#dijkstra)).' },
    { pattern: 'dp-bitmask', note: 'BFS over (vertex, set of visited vertices) states, with the set as a bitmask, solves "visit every vertex" (the mastery challenge); the same state space appears in [Bitmask DP](#bitmask-dp).' },
  ],

  // K — problems
  problems: [
    {
      id: 'bfs/path-exists', title: 'Find if a path exists', level: 'beginner', patterns: ['bfs'],
      statement: [{ t: 'p', text: 'An undirected graph has vertices $0 … n − 1$ and the edge list `edges`. Return `True` if there is a path from `source` to `destination`.' }],
      examples: [
        { input: 'n = 3, edges = [[0, 1], [1, 2], [2, 0]], source = 0, destination = 2', output: 'True' },
        { input: 'n = 6, edges = [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], source = 0, destination = 5', output: 'False', explanation: 'Two components: {0, 1, 2} and {3, 4, 5}.' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁵$', '$0 ≤ len(edges) ≤ 2 × 10⁵$', 'no self-loops; edges may repeat'],
      hints: [
        'The edge list is not indexed by vertex. What representation lets you list the neighbours of a vertex quickly?',
        'Build an adjacency list with both directions of every edge, then BFS from `source`.',
        'You can stop as soon as `destination` is discovered.',
      ],
      bruteForce: {
        idea: 'Grow the reachable set by sweeping the edge list until nothing changes.',
        code: `def valid_path(n, edges, source, destination):
    reach = {source}
    changed = True
    while changed:                       # at most n sweeps: each adds a vertex
        changed = False
        for a, b in edges:
            if (a in reach) != (b in reach):
                reach |= {a, b}
                changed = True
    return destination in reach`,
        time: '$O(V · E)$', space: '$O(V)$',
      },
      optimized: {
        idea: 'Adjacency list, then BFS from the source with early exit.',
        code: `from collections import deque

def valid_path(n, edges, source, destination):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * n
    seen[source] = True
    q = deque([source])
    while q:
        u = q.popleft()
        if u == destination:
            return True
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                q.append(v)
    return False`,
        time: '$O(V + E)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'BFS discovers exactly the vertices reachable from `source`: every discovered vertex is reached through an edge from a discovered one (so a path exists), and along any path from `source` each next vertex is discovered when its predecessor is popped. So `destination` is popped iff a path exists. The brute force is correct for the same reason, one sweep at a time: each sweep that changes something adds at least one vertex, so there are at most $n$ sweeps of $E$ edges.' },
      ],
      tests: [
        { input: 'valid_path(3, [[0, 1], [1, 2], [2, 0]], 0, 2)', expected: 'True' },
        { input: 'valid_path(6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5)', expected: 'False' },
        { input: 'valid_path(1, [], 0, 0)', expected: 'True' },
        { input: 'valid_path(2, [], 0, 1)', expected: 'False' },
      ],
    },
    {
      id: 'bfs/binary-matrix', title: 'Shortest path in a binary matrix (8 directions)', level: 'easy', patterns: ['bfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'An $n × n$ grid holds 0 (open) and 1 (blocked). A path goes from the top-left cell to the bottom-right cell through open cells, moving to any of the **8** neighbouring cells (including diagonals). Return the number of **cells** on the shortest such path, or $−1$ if there is none.' }],
      examples: [
        { input: '[[0, 1], [1, 0]]', output: '2', explanation: 'One diagonal move: two cells.' },
        { input: '[[0, 0, 0], [1, 1, 0], [1, 1, 0]]', output: '4' },
        { input: '[[1, 0, 0], [1, 1, 0], [1, 1, 0]]', output: '-1', explanation: 'The start is blocked.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', 'cells are 0 or 1'],
      hints: [
        'Every move costs the same, so this is BFS on an implicit graph of open cells.',
        'Generate the 8 neighbours with two nested loops over $dr, dc ∈ {−1, 0, 1}$, skipping $(0, 0)$.',
        'The answer counts cells, not moves: start the source at distance 1. Check the start and end cells first.',
      ],
      bruteForce: {
        idea: 'Depth-first search over every simple path, keeping the shortest (tiny grids only).',
        code: `def shortest_path_binary_matrix(grid):
    n = len(grid)
    best = [float('inf')]
    on_path = set()
    def go(r, c, length):
        if (r, c) == (n - 1, n - 1):
            best[0] = min(best[0], length)
            return
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                nr, nc = r + dr, c + dc
                if (dr or dc) and 0 <= nr < n and 0 <= nc < n \\
                        and grid[nr][nc] == 0 and (nr, nc) not in on_path:
                    on_path.add((nr, nc))
                    go(nr, nc, length + 1)
                    on_path.discard((nr, nc))
    if grid[0][0] == 0:
        on_path.add((0, 0))
        go(0, 0, 1)
    return best[0] if best[0] < float('inf') else -1`,
        time: 'exponential in $n²$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'BFS from the top-left cell at distance 1 over 8 directions; return when the bottom-right is popped.',
        code: `from collections import deque

def shortest_path_binary_matrix(grid):
    n = len(grid)
    if grid[0][0] == 1 or grid[n - 1][n - 1] == 1:
        return -1
    dist = [[0] * n for _ in range(n)]     # 0 = not discovered; distances count cells
    dist[0][0] = 1
    q = deque([(0, 0)])
    while q:
        r, c = q.popleft()
        if (r, c) == (n - 1, n - 1):
            return dist[r][c]
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] == 0 and dist[nr][nc] == 0:
                    dist[nr][nc] = dist[r][c] + 1
                    q.append((nr, nc))
    return -1`,
        time: '$O(n²)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Open cells are vertices and two open cells are adjacent if they touch, including diagonally; every move costs one, so the BFS theorem gives the fewest moves, and the cell count is moves $+ 1$, which is why the source starts at 1. `dist[0][0]` is set before the loop, so the `(dr, dc) = (0, 0)` "neighbour" of any cell is already discovered and needs no special case. Each of the $n²$ cells is pushed once and scans 8 neighbours.' },
      ],
      tests: [
        { input: 'shortest_path_binary_matrix([[0, 1], [1, 0]])', expected: '2' },
        { input: 'shortest_path_binary_matrix([[0, 0, 0], [1, 1, 0], [1, 1, 0]])', expected: '4' },
        { input: 'shortest_path_binary_matrix([[1, 0, 0], [1, 1, 0], [1, 1, 0]])', expected: '-1' },
        { input: 'shortest_path_binary_matrix([[0]])', expected: '1' },
        { input: 'shortest_path_binary_matrix([[0, 0], [0, 1]])', expected: '-1' },
      ],
    },
    {
      id: 'bfs/rotting-oranges', title: 'Rotting oranges', level: 'medium', patterns: ['bfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'In a grid, 0 is empty, 1 a fresh orange and 2 a rotten one. Every minute, each fresh orange next to a rotten one (up, down, left, right) becomes rotten. Return the minutes until no fresh orange remains, or $−1$ if some never rot.' }],
      examples: [
        { input: '[[2, 1, 1], [1, 1, 0], [0, 1, 1]]', output: '4' },
        { input: '[[2, 1, 1], [0, 1, 1], [1, 0, 1]]', output: '-1', explanation: 'The bottom-left orange has no neighbours that can rot.' },
        { input: '[[0, 2]]', output: '0' },
      ],
      constraints: ['$1 ≤ R, C ≤ 10$ in the original problem; aim for $O(RC)$ anyway', 'cells are 0, 1 or 2'],
      hints: [
        'Simulating minute by minute works but rescans the grid every minute.',
        'The minute an orange rots is its distance to the nearest initially rotten orange.',
        'Multi-source BFS: seed the queue with every rotten orange at distance 0, count the fresh ones, and decrement as they are discovered.',
      ],
      bruteForce: {
        idea: 'Simulate: each minute, find every fresh orange next to a rotten one and rot them all at once.',
        code: `def oranges_rotting(grid):
    g = [row[:] for row in grid]
    R, C = len(g), len(g[0])
    DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))
    minutes = 0
    while True:
        to_rot = [(r, c) for r in range(R) for c in range(C)
                  if g[r][c] == 1 and any(0 <= r + dr < R and 0 <= c + dc < C
                                          and g[r + dr][c + dc] == 2 for dr, dc in DIRS)]
        if not to_rot:
            break
        for r, c in to_rot:
            g[r][c] = 2
        minutes += 1
    return -1 if any(1 in row for row in g) else minutes`,
        time: '$O((RC)²)$: up to $RC$ minutes, each a full scan', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Multi-source BFS from all rotten oranges; the answer is the largest distance.',
        code: `from collections import deque

def oranges_rotting(grid):
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    fresh = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == 2:
                dist[r][c] = 0
                q.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    minutes = 0
    while q:
        r, c = q.popleft()
        minutes = max(minutes, dist[r][c])
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1 and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                fresh -= 1
                q.append((nr, nc))
    return minutes if fresh == 0 else -1`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The simulation is BFS.** By induction on $t$, the oranges rotten after minute $t$ are exactly the fresh oranges within distance $t$ (through fresh oranges) of an initially rotten one: an orange rots at minute $t + 1$ iff it is next to one rotten at minute $t$ and not already rotten. So the minute an orange rots is its multi-source distance, and the super-source argument shows the BFS computes it. The answer is the largest such distance; an orange with no path through fresh oranges to a rotten one is never discovered, so `fresh` stays positive and the answer is $−1$. The input grid is not modified.' },
      ],
      tests: [
        { input: 'oranges_rotting([[2, 1, 1], [1, 1, 0], [0, 1, 1]])', expected: '4' },
        { input: 'oranges_rotting([[2, 1, 1], [0, 1, 1], [1, 0, 1]])', expected: '-1' },
        { input: 'oranges_rotting([[0, 2]])', expected: '0' },
        { input: 'oranges_rotting([[2, 1, 1], [1, 1, 1], [0, 1, 2]])', expected: '2' },
        { input: 'oranges_rotting([[1]])', expected: '-1' },
        { input: 'oranges_rotting([[0]])', expected: '0' },
      ],
    },
    {
      id: 'bfs/obstacle-elimination', title: 'Shortest path with obstacle elimination', level: 'hard', patterns: ['bfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'An $R × C$ grid holds 0 (empty) and 1 (obstacle); the top-left and bottom-right cells are 0. You move up, down, left or right, and may walk through **at most** $k$ obstacles in total. Return the fewest moves from the top-left to the bottom-right, or $−1$.' }],
      examples: [
        { input: 'grid = [[0, 0, 0], [1, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 0]], k = 1', output: '6', explanation: 'Going round takes 10 moves; breaking the obstacle at (3, 2) gives 6.' },
        { input: 'grid = [[0, 1, 1], [1, 1, 1], [1, 0, 0]], k = 1', output: '-1' },
      ],
      constraints: ['$1 ≤ R, C ≤ 40$', '$1 ≤ k ≤ R · C$', '`grid[0][0] == grid[R−1][C−1] == 0`'],
      hints: [
        'Is `(r, c)` enough to describe where you are? Two arrivals at the same cell with different numbers of obstacles left can have different futures.',
        'Make the state `(r, c, left)`: at most $R · C · (k + 1)$ states, 4 moves each. BFS over states.',
        'A path that only goes right and down passes $R + C − 3$ cells besides its ends; if $k$ is at least that, the answer is $R + C − 2$ at once.',
      ],
      bruteForce: {
        idea: 'Try every set of at most $k$ obstacles to remove and run a plain grid BFS on each (tiny grids only).',
        code: `from collections import deque
from itertools import combinations

def shortest_path(grid, k):
    R, C = len(grid), len(grid[0])
    walls = [(r, c) for r in range(R) for c in range(C) if grid[r][c] == 1]
    def plain_bfs(removed):
        dist = {(0, 0): 0}
        q = deque([(0, 0)])
        while q:
            r, c = q.popleft()
            if (r, c) == (R - 1, C - 1):
                return dist[(r, c)]
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in dist \\
                        and (grid[nr][nc] == 0 or (nr, nc) in removed):
                    dist[(nr, nc)] = dist[(r, c)] + 1
                    q.append((nr, nc))
        return -1
    best = -1
    for size in range(min(k, len(walls)) + 1):
        for removed in combinations(walls, size):
            d = plain_bfs(set(removed))
            if d != -1 and (best == -1 or d < best):
                best = d
    return best`,
        time: 'one $O(RC)$ BFS per subset of at most $k$ of the $W$ obstacles', space: '$O(RC)$',
      },
      optimized: {
        idea: 'BFS over states `(r, c, obstacles left)`, with the staircase shortcut.',
        code: `from collections import deque

def shortest_path(grid, k):
    R, C = len(grid), len(grid[0])
    if k >= R + C - 3:                   # a right/down staircase is always affordable
        return R + C - 2
    seen = {(0, 0, k)}
    q = deque([(0, 0, k, 0)])            # row, column, obstacles left, moves
    while q:
        r, c, left, d = q.popleft()
        if (r, c) == (R - 1, C - 1):
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                nleft = left - grid[nr][nc]      # walking into an obstacle uses one
                if nleft >= 0 and (nr, nc, nleft) not in seen:
                    seen.add((nr, nc, nleft))
                    q.append((nr, nc, nleft, d + 1))
    return -1`,
        time: '$O(RC · min(k, R + C))$', space: '$O(RC · min(k, R + C))$',
      },
      whyItWorks: [
        { t: 'p', text: '**State graph.** A state `(r, c, left)` says where you are and how many obstacles you may still pass. A move to a neighbouring cell costs one and lowers `left` by the cell\'s value; it is allowed iff `left` stays $≥ 0$. Walks in the grid that pass at most $k$ obstacles correspond exactly to paths in this state graph from `(0, 0, k)`, with the same number of moves, so the BFS theorem gives the fewest moves to any state at the target cell. Marking cells alone would be wrong: the first arrival at a cell may have used up obstacles that a slower arrival still has.' },
        { t: 'p', text: '**Shortcut.** A path going only right and down has $R + C − 2$ moves, the least possible (each move changes $r + c$ by one), and visits $R + C − 3$ cells strictly between the corners, so with $k ≥ R + C − 3$ it is always affordable. Otherwise $k < R + C$, so there are at most $RC(k + 1) = O(RC · min(k, R + C))$ states, each with 4 moves.' },
      ],
      tests: [
        { input: 'shortest_path([[0, 0, 0], [1, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 0]], 1)', expected: '6' },
        { input: 'shortest_path([[0, 1, 1], [1, 1, 1], [1, 0, 0]], 1)', expected: '-1' },
        { input: 'shortest_path([[0]], 1)', expected: '0' },
        { input: 'shortest_path([[0, 1, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 1, 0]], 1)', expected: '6' },
        { input: 'shortest_path([[0, 1, 1], [1, 1, 1], [1, 0, 0]], 2)', expected: '4' },
      ],
    },
    {
      id: 'bfs/word-ladder', title: 'Word ladder', level: 'interview', patterns: ['bfs', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given `begin`, `end` and a word list (all words the same length), a ladder changes one letter at a time, and every intermediate word and `end` must be in the list (`begin` need not be). Return the number of **words** in the shortest ladder from `begin` to `end`, or 0 if there is none.' }],
      examples: [
        { input: 'begin = "hit", end = "cog", words = ["hot", "dot", "dog", "lot", "log", "cog"]', output: '5', explanation: 'hit → hot → dot → dog → cog.' },
        { input: 'begin = "hit", end = "cog", words = ["hot", "dot", "dog", "lot", "log"]', output: '0', explanation: '"cog" is not in the list.' },
      ],
      constraints: ['$1 ≤ L ≤ 10$ letters per word', '$1 ≤ n ≤ 5000$ words', 'lowercase letters; `begin` ≠ `end`'],
      hints: [
        'Vertices are words; an edge joins two words that differ in exactly one position. Fewest changes = BFS.',
        'Comparing every pair of words to build the edges is $O(n² L)$. Can words find their neighbours without comparing against everything?',
        'Group words by **patterns** with one letter replaced by `*`: `hot` belongs to `*ot`, `h*t`, `ho*`. Two words are neighbours iff they share a pattern. Once a pattern\'s bucket has been used, every word in it is discovered: empty it.',
      ],
      bruteForce: {
        idea: 'Build the graph by comparing every pair of words, then BFS.',
        code: `from collections import deque

def ladder_length(begin, end, words):
    nodes = list(dict.fromkeys([begin] + list(words)))
    if end not in words:
        return 0
    def one_apart(a, b):
        return sum(x != y for x, y in zip(a, b)) == 1
    adj = {w: [v for v in nodes if one_apart(w, v)] for w in nodes}
    dist = {begin: 1}
    q = deque([begin])
    while q:
        w = q.popleft()
        if w == end:
            return dist[w]
        for v in adj[w]:
            if v not in dist:
                dist[v] = dist[w] + 1
                q.append(v)
    return 0`,
        time: '$O(n² L)$', space: '$O(n²)$ edges in the worst case',
      },
      optimized: {
        idea: 'Wildcard-pattern buckets; BFS that empties each bucket after its first use.',
        code: `from collections import defaultdict, deque

def ladder_length(begin, end, words):
    words = set(words)
    if end not in words:
        return 0
    L = len(begin)
    buckets = defaultdict(list)              # "h*t" -> words matching it
    for w in words | {begin}:
        for i in range(L):
            buckets[w[:i] + '*' + w[i + 1:]].append(w)
    dist = {begin: 1}                        # counts words, so the start is 1
    q = deque([begin])
    while q:
        w = q.popleft()
        if w == end:
            return dist[w]
        for i in range(L):
            key = w[:i] + '*' + w[i + 1:]
            for v in buckets[key]:
                if v not in dist:
                    dist[v] = dist[w] + 1
                    q.append(v)
            buckets[key] = []                # all of them are discovered now
    return 0`,
        time: '$O(n L²)$', space: '$O(n L²)$ for the patterns',
      },
      whyItWorks: [
        { t: 'p', text: '**Edges through buckets.** Two different words of length $L$ differ in exactly one position $i$ iff they agree everywhere else, that is iff they produce the same pattern with `*` at $i$. So the words in the buckets of $w$\'s $L$ patterns are exactly $w$\'s neighbours (plus $w$ itself, already discovered). BFS over this graph counts the fewest changes; starting at 1 makes it count words.' },
        { t: 'p', text: '**Emptying buckets is safe.** When $w$ scans a bucket, every word in it becomes discovered. A later word $x$ with the same pattern would find only discovered words there, so skipping the bucket changes nothing. Each bucket is therefore scanned once: the total scanning work is the total bucket size, $n L$ entries, and building the $n L$ pattern strings of length $L$ costs $O(n L²)$.' },
      ],
      tests: [
        { input: 'ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"])', expected: '5' },
        { input: 'ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log"])', expected: '0' },
        { input: 'ladder_length("a", "c", ["a", "b", "c"])', expected: '2' },
        { input: 'ladder_length("hot", "dog", ["hot", "dog"])', expected: '0' },
        { input: 'ladder_length("lost", "cost", ["most", "fist", "lost", "cost", "fish"])', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-mark', prompt: [{ t: 'p', text: 'In BFS, when should a vertex be marked as seen?' }], options: [
        { text: 'When it is pushed into the queue (discovered)', correct: true, why: 'Then each vertex is pushed once and keeps the distance of its first discovery, which the shortest-path proof relies on.' },
        { text: 'When it is popped from the queue', correct: false, why: 'A vertex waiting in the queue looks unseen and is pushed again; on a triangle its distance is overwritten with a wrong value.' },
        { text: 'When all its neighbours have been pushed', correct: false, why: 'Even later than popping; the same duplicates appear.' },
        { text: 'It does not matter', correct: false, why: 'It changes both correctness (the triangle) and cost (the ladder: $2^(k+1) − 1$ pushes).' },
      ] },
      { type: 'short', id: 'kc-layers', prompt: [{ t: 'p', text: 'In the running example (S–A, S–B, A–C, B–C, B–D, C–E, D–E, E–F), BFS from S. How many vertices are in layer 2?' }], accept: ['2', 'two'], why: 'Layer 2 is {C, D}: C through A or B, D through B.' },
      { type: 'truefalse', id: 'kc-weights', prompt: [{ t: 'p', text: 'BFS finds the cheapest path in a graph whose edge weights are positive integers, as long as the weights are small.' }], answer: false, why: 'BFS minimises the number of edges. s→t (5) against s→a→t (1 + 1): BFS reports the one-edge path. Use Dijkstra, or split each edge into unit edges.' },
      { type: 'mcq', id: 'kc-matrix', prompt: [{ t: 'p', text: 'BFS on a graph with $V$ vertices stored as an adjacency matrix costs:' }], options: [
        { text: '$O(V²)$', correct: true, why: 'Each popped vertex scans a whole row of $V$ entries.' },
        { text: '$O(V + E)$', correct: false, why: 'That needs neighbour lists; a matrix row has $V$ cells whatever the degree.' },
        { text: '$O(E)$', correct: false, why: 'Ignores the $V$ cells scanned per vertex.' },
        { text: '$O(V · E)$', correct: false, why: 'That is scanning an edge list for every vertex.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-multi', prompt: [{ t: 'p', text: 'Why does putting every source in the queue at distance 0 give the distance to the **nearest** source?' }], options: [
        { text: 'It is ordinary BFS from an extra vertex joined to every source, with all distances shifted down by one', correct: true, why: 'BFS from that super-source is correct by the theorem; after its first step the queue holds exactly the sources.' },
        { text: 'Because sources are popped in order of their index', correct: false, why: 'The order among sources does not matter for distances, only for tie-breaking which source "owns" a vertex.' },
        { text: 'It does not: you must run one BFS per source and take the minimum', correct: false, why: 'That is correct but $k$ times slower; one BFS gives the same distances.' },
        { text: 'Because the grid is undirected', correct: false, why: 'The argument works on directed graphs too (distance from the nearest source).' },
      ] },
      { type: 'mcq', id: 'mcq-state', prompt: [{ t: 'p', text: 'In "shortest path with at most $k$ obstacle removals", a solution marks cells `(r, c)` as visited the first time any search state reaches them. What goes wrong?' }], options: [
        { text: 'A later arrival with more removals left is discarded, though it may be the only one that can finish', correct: true, why: 'The state must include the removals left: `(r, c, left)`.' },
        { text: 'Nothing; BFS reaches each cell first along a shortest path', correct: false, why: 'Shortest to the cell, but possibly having spent removals that the rest of the path needs.' },
        { text: 'It becomes exponential', correct: false, why: 'Marking fewer states makes it faster, not slower; the problem is wrong answers.' },
        { text: 'It overcounts moves', correct: false, why: 'Distances that it reports are real walks; it can miss the best one or report $−1$ wrongly.' },
      ] },
      { type: 'complexity', id: 'cx-ladder', prompt: [{ t: 'p', text: 'Word ladder with $n$ words of length $L$ using wildcard buckets that are emptied after use costs:' }], options: [
        { text: '$O(n L²)$', correct: true, why: '$n L$ patterns of length $L$ to build and hash; each bucket entry is scanned once.' },
        { text: '$O(n² L)$', correct: false, why: 'That is comparing every pair of words.' },
        { text: '$O(26 n L)$', correct: false, why: 'The 26-letter substitution approach is $O(26 · n L²)$ once each candidate string is built and hashed.' },
        { text: '$O(n + L)$', correct: false, why: 'Every word must at least be read, $O(n L)$.' },
      ] },
      { type: 'mcq', id: 'mcq-01', prompt: [{ t: 'p', text: 'In 0-1 BFS, why does a vertex reached through a weight-0 edge go to the **front** of the deque?' }], options: [
        { text: 'It has the same distance as the vertex just popped, which is the smallest in the deque; the front keeps the deque sorted', correct: true, why: 'Weight-1 relaxations create $D + 1$ and go to the back. The deque holds $D …$ then $D + 1 …$.' },
        { text: 'So that it is processed last', correct: false, why: 'The front is processed next.' },
        { text: 'To avoid pushing it twice', correct: false, why: 'Vertices can still be pushed twice; that is why stale copies are skipped.' },
        { text: 'It makes no difference, a plain queue works too', correct: false, why: 'A FIFO queue would pop a $D + 1$ vertex before the new $D$ one and settle distances in the wrong order.' },
      ] },
      { type: 'trace', id: 'trace-bfs', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import deque
adj = {1: [2, 3], 2: [4], 3: [4, 5], 4: [6], 5: [6], 6: []}
dist = {1: 0}
q = deque([1])
order = []
while q:
    u = q.popleft()
    order.append(u)
    for v in adj[u]:
        if v not in dist:
            dist[v] = dist[u] + 1
            q.append(v)
print(order, dist[6])`, answer: '[1, 2, 3, 4, 5, 6] 3', why: 'Layer 1: 2, 3. Layer 2: 4 (from 2) and 5 (from 3). Layer 3: 6, discovered from 4. Its distance is 3.' },
    ],
    conceptual: [
      { id: 'con-proof', question: 'Prove that BFS from $s$ sets `dist[v]` to the fewest number of edges on any path from $s$ to $v$. Say exactly where the proof uses the FIFO order and where it uses marking on enqueue.',
        modelAnswer: [
          { t: 'p', text: 'First, `dist[v]` is the length of a real path (the parent chain), so `dist[v]` $≥ δ(v)$. Lemma: the queue always holds non-decreasing distances spanning at most one value, so vertices are popped in non-decreasing distance; this uses FIFO (pushes go to the back, pops come from the front). Now suppose some reachable $v$ has `dist[v]` $> δ(v)$; choose one with the smallest $δ(v)$, and let $u$ precede it on a shortest path. Then `dist[u]` $= δ(u) = δ(v) − 1$. When $u$ is popped, either $v$ is new and gets $δ(v)$, or it was discovered earlier from some $w$ popped no later than $u$, so its distance is at most `dist[u]` $+ 1$. Either way `dist[v]` $≤ δ(v)$, a contradiction.' },
          { t: 'p', text: 'Marking on enqueue is used in "it was discovered earlier, so its distance is the one from that discovery": the distance is set once and never overwritten. With marking on dequeue, a vertex still in the queue can be rediscovered from a vertex popped later and overwritten with a larger value (the triangle).' },
        ],
        rubric: ['Upper part via the parent path.', 'Monotone queue lemma tied to FIFO.', 'Minimal counterexample argument with the predecessor u.', 'Where marking on enqueue is used.'] },
      { id: 'con-represent', question: 'Explain why BFS costs $O(V + E)$ with adjacency lists but $O(V²)$ with an adjacency matrix, and what happens with a raw edge list. When would you still choose the matrix?',
        modelAnswer: [{ t: 'p', text: 'With marking on enqueue every vertex is pushed and popped once, $O(V)$. The remaining cost is listing neighbours once per popped vertex. An adjacency list gives exactly the neighbours, $deg(u)$ of them, and $Σ deg(u)$ is $2E$ undirected or $E$ directed: $O(V + E)$. A matrix row has $V$ cells regardless of degree, so each popped vertex costs $V$: $O(V²)$. An edge list has no index by vertex, so finding the neighbours means scanning all $E$ edges per popped vertex: $O(V · E)$; convert it to an adjacency list first in $O(V + E)$. A matrix makes sense when the graph is dense ($E$ close to $V²$, so both are $Θ(V²)$) or when $O(1)$ edge-existence tests matter more than neighbour listing, and $V$ is small enough for $V²$ memory.' }],
        rubric: ['Each vertex once.', 'Sum of degrees.', 'Row scan cost.', 'Edge list and conversion.', 'Dense-graph use of the matrix.'] },
      { id: 'con-state', question: 'Describe how you would model "fewest moves" puzzles as BFS on a state graph. What is a state, how do you choose it, and how do you estimate the running time before coding?',
        modelAnswer: [{ t: 'p', text: 'A state is everything that determines which moves are possible from now on and whether the goal is reached: a cell plus remaining wall breaks, a word, a board, a vertex plus the set already visited. Choose the smallest description that still determines the future: too small (just the cell when breaks matter) merges situations with different futures and gives wrong answers; too large wastes time. An edge is one legal move of cost 1. BFS from the start state, generating neighbours on the fly and marking states in a set or array. The running time is the number of reachable states times the moves per state times the cost to generate and hash a move: for example $R · C · (k + 1) · 4$, or $n · 2ⁿ$ states with degree-many moves for visiting all vertices.' }],
        rubric: ['State = what determines the future.', 'Too small vs too large.', 'Moves = edges of cost 1.', 'States × moves × cost estimate.'] },
    ],
    codingExercises: [
      { id: 'ex-01-matrix', prompt: [{ t: 'p', text: 'Write `update_matrix(mat)`: `mat` is a grid of 0s and 1s with at least one 0. Return a grid of the same shape whose cell is the distance (up, down, left, right moves) to the nearest 0. Aim for $O(RC)$.' }],
        starterCode: `def update_matrix(mat):
    # your code here
    pass`,
        solution: `from collections import deque

def update_matrix(mat):
    R, C = len(mat), len(mat[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r in range(R):
        for c in range(C):
            if mat[r][c] == 0:
                dist[r][c] = 0
                q.append((r, c))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist`,
        tests: [
          { input: 'update_matrix([[0, 0, 0], [0, 1, 0], [0, 0, 0]])', expected: '[[0, 0, 0], [0, 1, 0], [0, 0, 0]]' },
          { input: 'update_matrix([[0, 0, 0], [0, 1, 0], [1, 1, 1]])', expected: '[[0, 0, 0], [0, 1, 0], [1, 2, 1]]' },
          { input: 'update_matrix([[1, 1, 0]])', expected: '[[2, 1, 0]]' },
          { input: 'update_matrix([[0]])', expected: '[[0]]' },
        ] },
      { id: 'ex-count-paths', prompt: [{ t: 'p', text: 'Write `count_shortest_paths(n, edges, s, t)` for an undirected graph on $0 … n − 1$: return the number of **different** shortest paths from `s` to `t` (0 if unreachable). Use one BFS: a vertex at distance $d + 1$ is reached by a shortest path through each of its neighbours at distance $d$.' }],
        starterCode: `def count_shortest_paths(n, edges, s, t):
    # your code here
    pass`,
        solution: `from collections import deque

def count_shortest_paths(n, edges, s, t):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    dist = [-1] * n
    ways = [0] * n
    dist[s], ways[s] = 0, 1
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == -1:                  # first discovery: next layer
                dist[v] = dist[u] + 1
                q.append(v)
            if dist[v] == dist[u] + 1:         # u is a predecessor of v on a shortest path
                ways[v] += ways[u]
    return ways[t]`,
        tests: [
          { input: 'count_shortest_paths(4, [[0, 1], [0, 2], [1, 3], [2, 3]], 0, 3)', expected: '2' },
          { input: 'count_shortest_paths(7, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]], 0, 6)', expected: '4' },
          { input: 'count_shortest_paths(3, [[0, 1]], 0, 2)', expected: '0' },
          { input: 'count_shortest_paths(1, [], 0, 0)', expected: '1' },
        ] },
      { id: 'ex-min-cost-grid', prompt: [{ t: 'p', text: '[Advanced] Each cell of a grid holds an arrow: 1 right, 2 left, 3 down, 4 up. Following a cell\'s arrow is free; moving in any other of the four directions costs 1 (you change that arrow). Write `min_cost(grid)`: the least cost to go from the top-left to the bottom-right cell. Use 0-1 BFS.' }],
        starterCode: `def min_cost(grid):
    # your code here
    pass`,
        solution: `from collections import deque

def min_cost(grid):
    R, C = len(grid), len(grid[0])
    MOVES = {1: (0, 1), 2: (0, -1), 3: (1, 0), 4: (-1, 0)}
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[0][0] = 0
    dq = deque([(0, 0)])
    done = set()
    while dq:
        r, c = dq.popleft()
        if (r, c) in done:
            continue
        done.add((r, c))
        for arrow, (dr, dc) in MOVES.items():
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                w = 0 if grid[r][c] == arrow else 1
                if dist[r][c] + w < dist[nr][nc]:
                    dist[nr][nc] = dist[r][c] + w
                    if w == 0:
                        dq.appendleft((nr, nc))
                    else:
                        dq.append((nr, nc))
    return dist[R - 1][C - 1]`,
        tests: [
          { input: 'min_cost([[1, 1, 1, 1], [2, 2, 2, 2], [1, 1, 1, 1], [2, 2, 2, 2]])', expected: '3' },
          { input: 'min_cost([[1, 1, 3], [3, 2, 2], [1, 1, 4]])', expected: '0' },
          { input: 'min_cost([[1, 2], [4, 3]])', expected: '1' },
          { input: 'min_cost([[4]])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'bfs/visit-all-nodes', title: 'Shortest path visiting all nodes', level: 'hard', patterns: ['bfs', 'dp-bitmask', 'bit-manipulation'],
      statement: [
        { t: 'p', text: 'An undirected, connected graph has $n$ vertices $0 … n − 1$; `graph[i]` lists the neighbours of $i$. Return the length (number of edges) of the shortest walk that visits every vertex. You may start and end anywhere, and revisit vertices and edges.' },
        { t: 'p', text: 'A set of vertices can be stored as an integer **bitmask**: bit $v$ is 1 iff $v$ is in the set; `mask | (1 << v)` adds $v$, and the full set is `(1 << n) - 1` ([Bit Manipulation](#bit-manipulation) covers these operations).' },
      ],
      examples: [
        { input: '[[1, 2, 3], [0], [0], [0]]', output: '4', explanation: '1 → 0 → 2 → 0 → 3.' },
        { input: '[[1], [0, 2, 4], [1, 3, 4], [2], [1, 2]]', output: '4', explanation: '0 → 1 → 4 → 2 → 3.' },
      ],
      constraints: ['$1 ≤ n ≤ 12$', 'the graph is connected'],
      hints: [
        'Where you are is not enough to know how much is left. What else determines the future?',
        'State = (current vertex, set of vertices visited so far). A move to a neighbour $v$ adds $v$ to the set. At most $n · 2ⁿ$ states.',
        'You may start anywhere: multi-source BFS from all states $(v, {v})$ at distance 0. The first popped state whose set is full gives the answer.',
      ],
      bruteForce: {
        idea: 'All-pairs distances by BFS, then try every order of visiting the vertices (each consecutive pair joined by a shortest path).',
        code: `from collections import deque
from itertools import permutations

def shortest_path_length(graph):
    n = len(graph)
    def bfs(s):
        dist = [-1] * n
        dist[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in graph[u]:
                if dist[v] == -1:
                    dist[v] = dist[u] + 1
                    q.append(v)
        return dist
    d = [bfs(s) for s in range(n)]
    return min(sum(d[a][b] for a, b in zip(order, order[1:])) for order in permutations(range(n)))`,
        time: '$O(n! · n)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Multi-source BFS over states (vertex, visited mask).',
        code: `from collections import deque

def shortest_path_length(graph):
    n = len(graph)
    full = (1 << n) - 1
    dist = {(v, 1 << v): 0 for v in range(n)}       # every start, at distance 0
    q = deque(dist)
    while q:
        u, mask = q.popleft()
        if mask == full:
            return dist[(u, mask)]
        for v in graph[u]:
            state = (v, mask | (1 << v))
            if state not in dist:
                dist[state] = dist[(u, mask)] + 1
                q.append(state)`,
        time: '$O(2ⁿ · (n + E))$', space: '$O(n · 2ⁿ)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State graph.** A walk $v₀, v₁, …, vₘ$ corresponds to the state path $(v₀, {v₀}), (v₁, {v₀, v₁}), …$, with one state edge per walk edge, and conversely every state path from a start state is a walk whose mask is the set of vertices it has visited. So the shortest walk visiting everything has the length of the shortest state path from some start state to some state with the full mask. Multi-source BFS from all start states computes exactly these distances (super-source argument), and the first full-mask state popped has the smallest such distance, by the monotone order of pops.' },
        { t: 'p', text: '**Brute force is also correct.** Some optimal walk visits the vertices for the first time in an order $π$; between consecutive first visits it uses at least the shortest-path distance, so its length is at least the sum along $π$, and the brute force achieves that sum. **Cost:** there are $n · 2ⁿ$ states; the out-edges of state $(u, mask)$ are $u$\'s neighbours, so summing over $u$ gives $2E$ per mask: $O(2ⁿ(n + E))$, a few hundred thousand steps at $n = 12$.' },
      ],
      tests: [
        { input: 'shortest_path_length([[1, 2, 3], [0], [0], [0]])', expected: '4' },
        { input: 'shortest_path_length([[1], [0, 2, 4], [1, 3, 4], [2], [1, 2]])', expected: '4' },
        { input: 'shortest_path_length([[]])', expected: '0' },
        { input: 'shortest_path_length([[1], [0]])', expected: '1' },
        { input: 'shortest_path_length([[1, 2], [0, 2], [0, 1]])', expected: '2' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**BFS:** a FIFO queue of discovered vertices; pop the front, discover its unseen neighbours at `dist[u] + 1` with `parent = u`. Use `collections.deque`.',
      '**Layer invariant:** the queue holds non-decreasing distances spanning at most one value, so vertices leave in distance order and the first discovery is along a fewest-edges path: `dist[v]` $= δ(v)$.',
      '**Mark on enqueue.** Marking on dequeue gives wrong distances (triangle: B at 2) and up to $2^(k+1) − 1$ pushes (ladder). The lazy skip-on-pop variant is correct but uses $O(E)$ queue memory.',
      '**Cost:** $O(V + E)$ with adjacency lists (Σ deg), $O(V²)$ with a matrix, $O(V · E)$ scanning an edge list; $O(RC)$ on grids; states × moves on state graphs. Space $O(V)$.',
      '**Paths:** walk `parent` back from the target and reverse. Unreachable = never discovered.',
      '**Implicit graphs:** generate neighbours on the fly; the state is everything that determines the future (`(r, c, left)`, `(v, mask)`); count states before coding; bounds before indexing.',
      '**Multi-source:** seed the queue with every source at distance 0 = BFS from a virtual super-source; the largest distance is the time to reach everything.',
      '**Weights:** BFS counts edges, not cost. 0-1 BFS (front for 0, back for 1, skip stale copies) is $O(V + E)$; other non-negative weights need Dijkstra.',
    ],
    complexity: [
      { operation: 'BFS, adjacency list', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each vertex once, each list once.' },
      { operation: 'BFS, adjacency matrix', worst: '$O(V²)$', space: '$O(V)$', why: 'A full row per vertex.' },
      { operation: 'BFS, grid', worst: '$O(RC)$', space: '$O(RC)$', why: 'At most 4 neighbours per cell.' },
      { operation: '0-1 BFS', worst: '$O(V + E)$', space: '$O(V + E)$', why: 'One push per relaxation.' },
    ],
    templates: [
      { id: 'tpl-bfs', title: 'BFS with distances and parents', code: `from collections import deque

def bfs(adj, s):
    dist, parent = {s: 0}, {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    return dist, parent` },
      { id: 'tpl-grid', title: 'Multi-source grid BFS', code: `from collections import deque

def grid_bfs(grid, sources, is_open):
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r, c in sources:
        dist[r][c] = 0
        q.append((r, c))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and dist[nr][nc] == -1 and is_open(grid[nr][nc]):
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist` },
      { id: 'tpl-levels', title: 'Level by level (when the level number matters)', code: `from collections import deque

def levels(adj, s):
    seen = {s}
    q = deque([s])
    level = 0
    while q:
        for _ in range(len(q)):          # exactly the vertices of this level
            u = q.popleft()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    q.append(v)
        level += 1
    return level                         # number of levels` },
      { id: 'tpl-01', title: '0-1 BFS', code: `from collections import deque

def zero_one_bfs(adj, s):
    dist = {u: float('inf') for u in adj}
    dist[s] = 0
    dq, done = deque([s]), set()
    while dq:
        u = dq.popleft()
        if u in done:
            continue
        done.add(u)
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                (dq.appendleft if w == 0 else dq.append)(v)
    return dist` },
    ],
  },

  flashcards: [
    { id: 'fc-bfs', front: 'What does BFS compute in an unweighted graph?', back: 'Fewest-edge distances from the source to every reachable vertex, and a shortest-path tree via parents.' },
    { id: 'fc-lemma', front: 'The monotone queue lemma?', back: 'The queue holds non-decreasing distances spanning at most one value, so vertices are popped in distance order.' },
    { id: 'fc-mark', front: 'When do you mark a vertex in BFS, and why?', back: 'When it is pushed. Marking on pop rediscovers queued vertices: wrong distances (triangle) and up to $2^(k+1) − 1$ pushes.' },
    { id: 'fc-cost', front: 'BFS cost per representation?', back: 'List $O(V + E)$; matrix $O(V²)$; raw edge list $O(V · E)$ (convert first); grid $O(RC)$.' },
    { id: 'fc-path', front: 'How do you recover a shortest path?', back: 'Follow `parent` from the target back to the source, then reverse.' },
    { id: 'fc-edges', front: 'Undirected edge and BFS layers?', back: '$|δ(u) − δ(v)| ≤ 1$: an edge stays in a layer or joins adjacent layers. Directed: $δ(v) ≤ δ(u) + 1$.' },
    { id: 'fc-multi', front: 'Multi-source BFS?', back: 'All sources in the queue at distance 0 = BFS from a super-source; gives distance to the nearest source in $O(V + E)$.' },
    { id: 'fc-state', front: 'What is a vertex in a state-graph BFS?', back: 'Everything that determines the future: e.g. `(r, c, walls_left)` or `(vertex, visited_mask)`.' },
    { id: 'fc-weights', front: 'Does BFS work with weights?', back: 'No, it minimises edge count. Weights 0/1: 0-1 BFS with a deque. Other non-negative weights: Dijkstra.' },
    { id: 'fc-01', front: '0-1 BFS in one line?', back: 'Pop front; relax; push to the front for weight 0 and to the back for weight 1; skip stale copies.' },
    { id: 'fc-queue', front: 'Why not `list.pop(0)`?', back: '$O(n)$ per pop: 12.2 s vs 0.039 s on a star with $10⁵$ leaves. Use `deque.popleft()`.' },
  ],
};
