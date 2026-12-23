// Chapter 50 · Graphs: Vocabulary and Representations. Data only (schema v1).
// Opens Part IV. Chapter 21 (trees) defined trees as the graphs with exactly one path between any two
// nodes; chapter 39 (fast-slow-pointers) used functional graphs x → f(x); chapter 18 (queues) solved
// Open the Lock on a state graph; chapter 41 (matrices) built the neighbour loop for grids. This chapter
// gives the vocabulary (directed/undirected, weighted, simple, degree, path, cycle, component, DAG,
// tree), the degree-sum lemma, the three representations (edge list, adjacency matrix, adjacency
// list) with measured trade-offs, building graphs from input (labels, 1-based ids, isolated vertices),
// implicit graphs (grids, state graphs), and one minimal traversal (reachability with a stack and a
// seen set, O(n + m) by the degree sum). BFS and DFS proper are chapters 51 and 52.
// [Advanced]: CSR arrays and counting walks with matrix powers. Static diagrams only.

const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, ...extra });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const S = (values) => ({ kind: 'stack', values });

// The running examples.
const UG = GR(['0', '1', '2', '3', '4', '5'], [['0', '1'], ['0', '2'], ['1', '2'], ['1', '3'], ['4', '5']]);
const DG = GR(['0', '1', '2', '3', '4'], [['0', '1'], ['0', '2'], ['1', '3'], ['2', '3'], ['3', '4'], ['4', '1']], { directed: true });

// Clone-graph problems share these helpers (LeetCode format: adj[i] lists the neighbours of node i + 1).
const CLONE = `class Node:
    def __init__(self, val, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

def build(adj):
    """Node objects from a 1-based adjacency list; returns node 1 (or None)."""
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, nbrs in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in nbrs]
    return nodes[0]

def reach(node):
    """Every node reachable from node, by identity."""
    seen, stack = {id(node): node}, [node]
    while stack:
        for v in stack.pop().neighbors:
            if id(v) not in seen:
                seen[id(v)] = v
                stack.append(v)
    return seen

def serialize(node):
    if node is None:
        return []
    by_val = {v.val: v for v in reach(node).values()}
    return [[w.val for w in by_val[k].neighbors] for k in sorted(by_val)]

def check_clone(adj):
    """(adjacency of the copy, copy shares no node with the original, original unchanged)."""
    original = build(adj)
    copy = clone_graph(original)
    if original is None:
        return (serialize(copy), copy is None, True)
    shared = set(reach(original)) & set(reach(copy))
    return (serialize(copy), not shared, serialize(original) == adj)
`;

export default {
  schemaVersion: 1,
  id: 'graph-basics',

  // A — objectives
  objectives: [
    'Use graph vocabulary precisely: vertex, edge, directed, undirected, weighted, simple graph, degree (in and out), path, cycle, connected component, DAG, tree; and bound the number of edges of a simple graph.',
    'State and prove the **degree-sum lemma** ($Σ deg(v) = 2m$) and use it to count work: scanning every adjacency list costs $Θ(n + m)$.',
    'Represent a graph as an **edge list**, an **adjacency matrix** or an **adjacency list**, and choose between them from the space and the cost of the operations you need (edge test, neighbours, all edges).',
    'Build a graph from typical input correctly: both directions for undirected edges, 0- or 1-based ids, string labels mapped to ids, isolated vertices, duplicate edges and self-loops.',
    'Recognise **implicit graphs** (grids, puzzle states, functional graphs) and generate neighbours on demand instead of building the graph.',
    'Write and prove one minimal traversal, **reachability** with a stack and a seen set, in $O(n + m)$, and use it to test connectivity and count components.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'hash-tables': 'You need dicts and sets with $O(1)$ average lookup: mapping labels to ids, the `seen` set of a traversal, `dict` of sets for constant-time edge tests, and objects used as dictionary keys by identity (clone graph).',
    'linked-lists': 'You need the idea of nodes holding references to other nodes: a graph made of `Node` objects is a linked structure in which a node may have many outgoing references and the references may form cycles. The classic adjacency list is literally one linked list of neighbours per vertex.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Draw the cities of a country as dots and the direct train lines between them as lines. Ask "can I get from A to B?", "what is the fewest number of changes?", "which line, if closed, would cut the network in two?". None of these questions cares where the dots are drawn or how long the lines look: only **which pairs are connected**. That abstraction, a set of things plus a set of connections between pairs of them, is a **graph**. Social networks (people, friendships), the web (pages, links), course prerequisites (courses, "must come before"), a maze (cells, open walls) and the moves of a puzzle (positions, legal moves) are all graphs.' },
    { t: 'p', text: 'Part IV of the course is about algorithms on graphs: search, shortest paths, spanning trees, ordering. They all start with the same two decisions, which are this chapter: **what are the vertices and edges** of the problem, and **how is the graph stored**. The second decision is not cosmetic. For 10,000 vertices and 50,000 edges, a Python adjacency matrix took **764 MiB** and **17.2 s** just to list every edge; adjacency lists took about 1.6 MiB and **0.038 s**.' },
    { t: 'predict', prompt: 'A simple undirected graph has 5 vertices and an edge between **every** pair of them. How many edges does it have?', accept: ['10'], numeric: true, placeholder: 'a count', explain: '**10** $= C(5, 2) = 5 · 4 / 2$: each of the 5 vertices has 4 neighbours, $5 · 4 = 20$ counts every edge twice (once from each end). That "counted twice" is the degree-sum lemma of section D.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'vocabulary', title: 'Vocabulary: vertices, edges and the words built on them', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **graph** $G = (V, E)$ is a set $V$ of **vertices** (also called nodes) and a set $E$ of **edges**, each joining two vertices. We write $n = |V|$ and $m = |E|$; complexity in graph algorithms is always stated in both, because they vary independently. In an **undirected** graph an edge ${u, v}$ has no direction (friendship). In a **directed** graph (digraph) an edge $(u, v)$, drawn $u → v$, goes **from** $u$ **to** $v$ (a link, a prerequisite). A **weighted** graph attaches a number to each edge (distance, cost, capacity).' },
        { t: 'figure', diagram: UG, caption: 'The running undirected example: $n = 6$, $m = 5$, edges 0–1, 0–2, 1–2, 1–3, 4–5. Vertex 1 has degree 3; 0, 1, 2 form a cycle; there are two connected components, ${0, 1, 2, 3}$ and ${4, 5}$.' },
        { t: 'table', head: ['term', 'meaning', 'in the example'], rows: [
          ['adjacent / neighbours', '$u$ and $v$ are joined by an edge', 'the neighbours of 1 are 0, 2, 3'],
          ['degree $deg(v)$', 'number of edges at $v$ (directed: **in-degree** and **out-degree**)', '$deg(1) = 3$, $deg(3) = 1$'],
          ['simple graph', 'no **self-loops** ($v$–$v$) and no **parallel** edges (two edges between the same pair)', 'yes'],
          ['path', 'a sequence of vertices, each adjacent to the next; **simple** if no vertex repeats; its length is the number of edges', '3, 1, 0, 2 (length 3)'],
          ['cycle', 'a path of length ≥ 1 that returns to its start, with no other repetition (undirected: length ≥ 3)', '0, 1, 2, 0'],
          ['connected', 'every two vertices are joined by a path', 'no: 3 and 4 are not'],
          ['connected component', 'a maximal set of vertices that are pairwise connected', '${0, 1, 2, 3}$, ${4, 5}$'],
          ['DAG', 'a directed graph with no directed cycle', '(a prerequisite graph)'],
          ['tree', 'a connected undirected graph with no cycle', '${4, 5}$ alone is a tree'],
        ], caption: 'The words every later chapter uses. A **walk** may repeat vertices; a **path** in this course is simple unless stated otherwise.' },
        { t: 'p', text: '**How many edges can there be?** A simple undirected graph has at most one edge per unordered pair: $m ≤ C(n, 2) = n(n − 1)/2$. A simple directed graph has at most one per ordered pair: $m ≤ n(n − 1)$. So $m = O(n²)$ always, and $log m = O(log n)$. A graph is called **dense** when $m$ is close to $n²$ and **sparse** when $m$ is closer to $n$; road networks, social networks and grids are sparse (a grid cell has at most 4 neighbours, so $m ≤ 2n$).' },
        { t: 'p', text: '**Trees as graphs.** [Trees and Binary Trees](#trees) defined a tree by its root and children. As a graph, a tree is connected and acyclic, and on $n$ vertices it has exactly $n − 1$ edges (the mastery challenge proves that any two of "connected", "acyclic", "$n − 1$ edges" imply the third). Rooting it at a vertex recovers the parent/child view. A collection of trees is a **forest**.' },
      ],
    },
    {
      id: 'degrees', title: 'The degree-sum lemma', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'Handshake lemma: Σ deg(v) = 2m', blocks: [
          { t: 'p', text: 'In an undirected graph, count the pairs (vertex, edge at that vertex) in two ways. Grouped by vertex, there are $deg(v)$ pairs for each $v$: $Σ deg(v)$ in total. Grouped by edge, every edge has exactly two ends: $2m$ in total. So $Σ deg(v) = 2m$. ∎ (A self-loop, if allowed, counts 2 towards its vertex\'s degree, and the identity still holds.) **Directed version:** every edge has one tail and one head, so $Σ outdeg(v) = Σ indeg(v) = m$.' },
        ] },
        { t: 'list', items: [
          '**Corollary:** the number of vertices of **odd** degree is even. ($Σ deg$ is even, and the even degrees contribute an even amount, so the odd ones must come in pairs.) In the example the odd-degree vertices are 1, 3, 4, 5: four of them.',
          '**A sanity check on input:** the lengths of the adjacency lists of an undirected graph must add up to $2m$. If they add up to $m$, one direction was forgotten.',
          '**The cost of a traversal:** an algorithm that looks at each vertex once and scans each adjacency list once does $Σ (1 + deg(v)) = n + 2m$ steps: $Θ(n + m)$. This one-line argument bounds BFS, DFS, topological sort and many more.',
        ] },
        { t: 'p', text: '**Average degree** is $2m/n$. A graph with $n = 10⁴$ and $m = 5 × 10⁴$ has average degree 10 (the measured maximum in a random one was 24), while a matrix row for it has $10⁴$ entries, almost all zero. That gap is why the representation matters.' },
      ],
    },
    {
      id: 'representations', title: 'Three representations and their trade-offs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Vertices are usually numbered $0 … n − 1$ (section D shows how to get there from labels). Then there are three standard ways to store the edges, shown here for the undirected example:' },
        { t: 'list', items: [
          '**Edge list:** the edges themselves, `[(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)]`. This is how input usually arrives. Space $Θ(m)$. Finding the neighbours of a vertex means scanning all $m$ edges.',
          '**Adjacency matrix:** an $n × n$ table with `A[u][v] = 1` when $u$–$v$ is an edge (symmetric for undirected graphs; a weight instead of 1 for weighted graphs). Space $Θ(n²)$ whatever $m$ is. Edge test $O(1)$, but listing the neighbours of $u$ scans a whole row: $Θ(n)$.',
          '**Adjacency list:** for each vertex, the list of its neighbours: `adj[1] == [0, 2, 3]` (listing 1). Space $Θ(n + m)$. Neighbours of $u$ in $Θ(deg(u))$; an edge test scans the list, $O(deg(u))$, unless the lists are **sets** (`adj[u]` a `set`: $O(1)$ average). Weighted graphs store pairs `(v, w)`.',
        ] },
        { t: 'figure', diagram: G([['·', '0', '1', '2', '3', '4', '5'], ['0', '0', '1', '1', '0', '0', '0'], ['1', '1', '0', '1', '1', '0', '0'], ['2', '1', '1', '0', '0', '0', '0'], ['3', '0', '1', '0', '0', '0', '0'], ['4', '0', '0', '0', '0', '0', '1'], ['5', '0', '0', '0', '0', '1', '0']], [[2, 1], [2, 3], [2, 4]]), caption: 'The adjacency matrix of the example, with row and column labels. Row 1 (highlighted ones) lists the neighbours 0, 2, 3; the row sums are the degrees; the matrix is symmetric because the graph is undirected. 26 of the 36 entries are 0.' },
        { t: 'table', head: ['operation', 'edge list', 'adjacency matrix', 'adjacency list', 'list of sets'], rows: [
          ['space', '$Θ(m)$', '$Θ(n²)$', '$Θ(n + m)$', '$Θ(n + m)$, larger constant'],
          ['is $u$–$v$ an edge?', '$O(m)$', '$O(1)$', '$O(deg(u))$', '$O(1)$ average'],
          ['neighbours of $u$', '$O(m)$', '$Θ(n)$', '$Θ(deg(u))$', '$Θ(deg(u))$'],
          ['visit every edge', '$Θ(m)$', '$Θ(n²)$', '$Θ(n + m)$', '$Θ(n + m)$'],
          ['add an edge', '$O(1)$', '$O(1)$', '$O(1)$ amortized', '$O(1)$ average'],
          ['remove an edge', '$O(m)$', '$O(1)$', '$O(deg(u) + deg(v))$', '$O(1)$ average'],
        ], caption: 'Traversals need "neighbours of $u$" for every $u$, which costs $Θ(n + m)$ with lists and $Θ(n²)$ with a matrix: the deciding row for most algorithms in Part IV.' },
        { t: 'table', head: ['measured ($n = 10⁴$, $m = 5 × 10⁴$)', 'adjacency lists', 'list of sets', 'matrix (lists of bools)'], rows: [
          ['memory', '1.6 MiB', '7.0 MiB', '764 MiB (95 MiB as one `bytearray`)'],
          ['visit every edge', '0.038 s', 'similar', '17.2 s'],
          ['$10⁵$ random edge tests', '0.10 s', '0.052 s', '0.069 s'],
        ], caption: 'CPython measurements (the integers themselves are shared and not counted). The matrix is $n² = 10⁸$ references, 8 bytes each. The edge-test times are close because average degree is only 10; with high-degree vertices the plain list gets slow.' },
        { t: 'p', text: '**Choosing.** Use **adjacency lists** by default: almost every interview graph is sparse and almost every algorithm iterates neighbours. Use **sets** when you also need fast edge tests or removals (practice problem 3). Use a **matrix** when the graph is dense, $n$ is small (a few thousand at most), or the algorithm is naturally a table (Floyd–Warshall, matrix powers). Keep the **edge list** when the algorithm processes edges in some order and never asks for neighbours (Kruskal sorts the edges; Bellman–Ford relaxes all of them). Historically the "list" was a linked list of neighbour nodes per vertex, which is where the name comes from; Python lists (dynamic arrays) do the same job with better memory locality.' },
      ],
    },
    {
      id: 'building', title: 'Building a graph from input without the classic bugs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Listing 1 is the standard builder. Each line of it prevents a bug that shows up in real submissions:' },
        { t: 'list', ordered: true, items: [
          '**Undirected means both directions.** Add $v$ to `adj[u]` **and** $u$ to `adj[v]`. Forgetting one makes vertices unreachable "from the other side"; the degree sum then comes out as $m$ instead of $2m$.',
          '**Create every vertex, including isolated ones.** `adj = [[] for _ in range(n)]`, not a dict filled only from the edges: a vertex with no edges must still exist, or "count the components" misses it.',
          '**Mind the numbering.** Input is often 1-based. Either subtract 1 when reading, or allocate $n + 1$ lists and ignore index 0; mixing the two produces an off-by-one that only fails on the vertex numbered $n$.',
          '**Labels become ids through a dict.** For vertices named by strings (`"JFK"`, `"alice"`), assign `ids[label] = len(ids)` on first sight, then build lists over $0 … n − 1$ (listing 4). Or use `defaultdict(list)` keyed by the labels directly, accepting that isolated vertices must be added explicitly.',
          '**Decide on duplicates and self-loops.** A repeated edge appears twice in the lists (degree counts it twice); a self-loop $v$–$v$ puts $v$ in its own list. Many problems promise a simple graph; if not, deduplicate with sets or handle them on purpose.',
        ] },
        { t: 'callout', tone: 'warning', title: '`[[]] * n` and `defaultdict` surprises', blocks: [
          { t: 'p', text: '`adj = [[]] * n` makes $n$ references to **one** list, so every edge is added to "every" vertex ([Memory and References](#memory-and-references) shows the same aliasing with grids). With `defaultdict(list)`, merely **reading** `adj[x]` for a missing key inserts it, so iterating over `adj` while looking up neighbours can raise "dictionary changed size during iteration". Use `adj.get(x, ())` for reads.' },
        ] },
      ],
    },
    {
      id: 'implicit', title: 'Implicit graphs: when the graph is never stored', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many problems never say "graph". The vertices are **states** and the edges are **moves**, and the neighbours of a state can be computed from the state itself. Then you do not build adjacency lists at all; you write a function `neighbours(state)` and let the algorithm call it.' },
        { t: 'list', items: [
          '**Grids.** Each cell is a vertex; its neighbours are the up to 4 adjacent cells that are in bounds and passable ([Grids and Matrices](#matrices), listing 5). An $R × C$ grid has $n = RC$ vertices and $R(C − 1) + C(R − 1)$ edges if all cells are open, fewer than $2n$: sparse. Grid problems are graph problems with free neighbour lists.',
          '**Puzzle states.** In Open the Lock ([Queues and Deques](#queues-and-deques)) a state is a 4-digit string and a move turns one wheel by ±1: $10⁴$ vertices, each of degree 8, so $m = 8 · 10⁴ / 2 = 4 × 10⁴$ edges by the degree sum. Word ladders (words differing in one letter), sliding puzzles and "minimum moves" questions are the same.',
          '**Functional graphs.** $x → f(x)$ gives every vertex out-degree exactly 1 ([Fast and Slow Pointers](#fast-slow-pointers)): each component is a cycle with trees hanging into it.',
          '**Object graphs.** Nodes with references (`node.neighbors`) are graphs stored as linked structures; clone graph (practice problem 5) copies one.',
        ] },
        { t: 'p', text: '**Why implicit matters for cost.** The cost of a traversal is still $O(n + m)$, but now $n$ is the number of **reachable** states, which can be far smaller than all conceivable states, or astronomically larger. Before searching a state graph, estimate how many states there are; that estimate decides whether plain search is feasible.' },
      ],
    },
    {
      id: 'reach', title: 'A minimal traversal: everything reachable from s', label: 'essential',
      blocks: [
        { t: 'p', text: 'The most basic graph question is **reachability**: which vertices can be reached from $s$ by following edges? Keep a **seen** set and a **stack** of vertices whose neighbours have not been scanned yet. Start with $s$ in both. Repeatedly pop a vertex and, for each neighbour not yet seen, mark it seen and push it (listing 6). When the stack is empty, `seen` is the answer. Whether the to-do collection is a stack, a queue or anything else does not change **which** vertices are found, only the **order**; that order is what [Breadth-First Search](#bfs) and [Depth-First Search](#dfs) are about.' },
        { t: 'callout', tone: 'proof', title: 'Correctness and O(n + m)', blocks: [
          { t: 'p', text: '**Only reachable vertices are seen:** $s$ is reachable, and a vertex is added only as a neighbour of a seen vertex, so by induction there is a path to it. **Every reachable vertex is seen:** suppose $v$ is reachable but never seen, and take a path $s = x₀, x₁, …, xₖ = v$. Let $xᵢ$ be the first vertex on it that is never seen ($i ≥ 1$). Then $xᵢ₋₁$ was seen, hence pushed, hence popped, and when its neighbours were scanned $xᵢ$ was added if not already seen. Contradiction. ∎' },
          { t: 'p', text: '**Cost:** a vertex is pushed only when it is first marked seen, so at most once, and popped at most once. Scanning the list of $u$ costs $deg(u)$ (out-degree, if directed). Total $O(n + Σ deg) = O(n + m)$ by the degree-sum lemma; space $O(n)$ for `seen` and the stack. With a matrix, each pop scans a row of $n$: $O(n²)$.' },
        ] },
        { t: 'callout', tone: 'warning', title: 'Mark when you push, not when you pop', blocks: [
          { t: 'p', text: 'If `seen` is updated only when a vertex is popped, a vertex can be pushed once for every edge into it before it is processed. The results are still correct, but the stack can hold $Θ(m)$ entries instead of $O(n)$, and in a dense graph that is $Θ(n²)$ memory. Marking at push time keeps each vertex on the stack at most once.' },
        ] },
        { t: 'p', text: '**Two uses at once.** A graph is connected exactly when reachability from any one vertex finds all $n$. And the number of **connected components** is the number of times you must start a new search from a still-unseen vertex: listing 6 counts them in $O(n + m)$ total, because each vertex and each list is still handled once across all searches.' },
        { t: 'figure', diagram: DG, caption: 'The running directed example: edges $0 → 1$, $0 → 2$, $1 → 3$, $2 → 3$, $3 → 4$, $4 → 1$. Everything is reachable from 0; from 3 only ${3, 4, 1}$ is. In-degrees 0, 2, 1, 2, 1 add up to $m = 6$. It is not a DAG: $1 → 3 → 4 → 1$ is a directed cycle.' },
      ],
    },
    {
      id: 'beyond', title: 'Compact arrays and counting walks with matrix powers', label: 'advanced',
      blocks: [
        { t: 'p', text: '**CSR (compressed sparse row).** Store all adjacency lists back to back in one array `targets` of length $m$ (or $2m$), and an array `start` of length $n + 1$ where the neighbours of $u$ are `targets[start[u]:start[u + 1]]`. It is the adjacency list without per-vertex list objects: two flat arrays, excellent locality, and the format graph libraries and sparse-matrix code use internally. It is built in $O(n + m)$ by counting degrees, taking prefix sums of them ([Prefix Sums](#prefix-sums)) and placing each edge. The price is that adding an edge later means rebuilding.' },
        { t: 'callout', tone: 'proof', title: 'Aᵏ counts walks of length k', blocks: [
          { t: 'p', text: '**Claim:** for an adjacency matrix $A$, entry $(u, v)$ of $Aᵏ$ is the number of walks of length $k$ from $u$ to $v$. **Proof** by induction on $k$. For $k = 1$ it is the definition. A walk of length $k + 1$ from $u$ to $v$ is a walk of length $k$ from $u$ to some $w$ followed by an edge $w → v$, so their number is $Σ_w Aᵏ[u][w] · A[w][v]$, which is entry $(u, v)$ of $Aᵏ · A = Aᵏ⁺¹$. ∎' },
        ] },
        { t: 'p', text: 'So $A²[v][v] = deg(v)$ (go to a neighbour and back), and in a simple undirected graph the number of triangles is $trace(A³)/6$ (each triangle is a closed walk of length 3 from each of its 3 vertices in 2 directions). With fast exponentiation (listing 7), the number of walks of length $k$ costs $O(n³ log k)$: useful when $k$ is huge and $n$ small, and the reason "number of ways to move $k$ steps" problems can be solved for $k = 10¹⁸$ with arithmetic mod a prime.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: UG, caption: 'Undirected example: degrees 2, 3, 2, 1, 1, 1 add up to $10 = 2m$. Static figures: the `graph-search` visualizer arrives with the BFS and DFS chapters in Stage 4.' },
    { diagram: DG, caption: 'Directed example: out-degrees 2, 1, 1, 1, 1 and in-degrees 0, 2, 1, 2, 1 both add up to $m = 6$. Vertex 0 has in-degree 0: nothing points to it, so any set of start vertices that reaches everything must include it.' },
    { diagram: G([['.', '.', '#'], ['.', '#', '.'], ['.', '.', '.']], [[0, 0], [1, 0], [0, 1]]), caption: 'A grid as an implicit graph: open cells (`.`) are vertices, walls (`#`) are not. Cell $(0, 0)$ has the two highlighted neighbours $(1, 0)$ and $(0, 1)$; computing them takes four bounds checks, and no adjacency list is ever built.' },
    { diagram: S(['1', '2']), caption: 'Reachability from 0 in the directed example, after 0 is popped: its neighbours 1 and 2 are marked seen and pushed. Next 2 is popped (it pushes 3), then 3 (pushes 4), then 4 (its neighbour 1 is already seen), then 1. Each vertex enters the stack once.' },
  ],

  // F — code
  code: [
    {
      id: 'build', title: 'Build adjacency lists from an edge list',
      code: `def build_adjacency(n, edges, directed=False):
    """Vertices 0..n-1; edges as (u, v) pairs. Returns adj with adj[u] = neighbours of u."""
    adj = [[] for _ in range(n)]       # every vertex exists, even with no edges
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)           # an undirected edge is usable both ways
    return adj

edges = [(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)]
adj = build_adjacency(6, edges)
print(adj)                                        # [[1, 2], [0, 2, 3], [0, 1], [1], [5], [4]]
print(sum(len(nbrs) for nbrs in adj), 2 * len(edges))   # 10 10
print(build_adjacency(3, [(0, 1), (1, 2)], directed=True))   # [[1], [2], []]`,
      walkthrough: [
        { lines: [3, 3], text: 'A comprehension creates $n$ **separate** lists. `[[]] * n` would create one list shared $n$ times.' },
        { lines: [4, 7], text: 'One append per direction. For undirected graphs each edge appears in two lists, so the list lengths add up to $2m$: the degree-sum lemma, and a quick self-check (line 13).' },
      ],
      tests: [
        { input: 'build_adjacency(1, [])', expected: '[[]]' },
        { input: 'build_adjacency(3, [])', expected: '[[], [], []]' },
        { input: 'build_adjacency(2, [(0, 1), (0, 1)])', expected: '[[1, 1], [0, 0]]' },
        { input: 'build_adjacency(3, [(2, 0)], directed=True)', expected: '[[], [], [0]]' },
      ],
    },
    {
      id: 'matrix', title: 'Adjacency matrix, and converting between representations',
      code: `def build_matrix(n, edges, directed=False):
    A = [[0] * n for _ in range(n)]
    for u, v in edges:
        A[u][v] = 1
        if not directed:
            A[v][u] = 1
    return A

def matrix_to_lists(A):
    return [[v for v, bit in enumerate(row) if bit] for row in A]   # Θ(n²)

def lists_to_edges(adj):
    """Each undirected edge once, as (smaller, larger)."""
    return [(u, v) for u in range(len(adj)) for v in adj[u] if u < v]

A = build_matrix(4, [(0, 1), (1, 2), (1, 3)])
print(A)                    # [[0, 1, 0, 0], [1, 0, 1, 1], [0, 1, 0, 0], [0, 1, 0, 0]]
print(matrix_to_lists(A))   # [[1], [0, 2, 3], [1], [1]]
print(lists_to_edges(matrix_to_lists(A)))   # [(0, 1), (1, 2), (1, 3)]`,
      walkthrough: [
        { lines: [1, 7], text: '$n²$ entries regardless of the number of edges. `A[u][v]` answers "is there an edge?" in $O(1)$.' },
        { lines: [9, 10], text: 'Every row must be scanned in full to find its ones: $Θ(n²)$ even for a graph with no edges.' },
        { lines: [12, 14], text: '`u < v` keeps one copy of each undirected edge, since it appears in both lists.' },
      ],
      tests: [
        { input: 'build_matrix(2, [(0, 1)], directed=True)', expected: '[[0, 1], [0, 0]]' },
        { input: 'matrix_to_lists([[0, 0], [0, 0]])', expected: '[[], []]' },
        { input: 'lists_to_edges([[1, 2], [0, 2], [0, 1]])', expected: '[(0, 1), (0, 2), (1, 2)]' },
      ],
    },
    {
      id: 'degrees', title: 'Degrees, and the degree-sum check',
      code: `def degrees(n, edges):
    deg = [0] * n
    for u, v in edges:
        deg[u] += 1
        deg[v] += 1
    return deg

def in_out_degrees(n, edges):
    indeg, outdeg = [0] * n, [0] * n
    for u, v in edges:          # u -> v
        outdeg[u] += 1
        indeg[v] += 1
    return indeg, outdeg

deg = degrees(6, [(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)])
print(deg, sum(deg))                               # [2, 3, 2, 1, 1, 1] 10
print([v for v in range(6) if deg[v] % 2])         # [1, 3, 4, 5]
print(in_out_degrees(5, [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (4, 1)]))   # ([0, 2, 1, 2, 1], [2, 1, 1, 1, 1])`,
      walkthrough: [
        { lines: [1, 6], text: 'Degrees come straight from the edge list in $O(n + m)$: each edge adds 1 at both ends, so the total is $2m$.' },
        { lines: [8, 13], text: 'Directed edges add 1 to the tail\'s out-degree and 1 to the head\'s in-degree: both totals are $m$.' },
        { lines: [17, 17], text: 'The odd-degree vertices always come in an even number (corollary of the lemma).' },
      ],
      tests: [
        { input: 'degrees(3, [])', expected: '[0, 0, 0]' },
        { input: 'degrees(1, [(0, 0)])', expected: '[2]' },
        { input: 'in_out_degrees(2, [(0, 1), (1, 0)])', expected: '([1, 1], [1, 1])' },
      ],
    },
    {
      id: 'labels', title: 'String labels to integer ids',
      code: `def graph_from_labels(pairs):
    """pairs of labels -> (adjacency lists over ids, list of labels by id)."""
    ids, names = {}, []
    def get_id(label):
        if label not in ids:
            ids[label] = len(names)   # next free id
            names.append(label)
        return ids[label]
    edges = [(get_id(a), get_id(b)) for a, b in pairs]
    adj = [[] for _ in names]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    return adj, names

adj, names = graph_from_labels([('ann', 'bob'), ('bob', 'cid'), ('dee', 'ann')])
print(names)   # ['ann', 'bob', 'cid', 'dee']
print(adj)     # [[1, 3], [0, 2], [1], [0]]
print([names[v] for v in adj[1]])   # ['ann', 'cid']`,
      walkthrough: [
        { lines: [3, 8], text: 'A dict assigns ids in order of first appearance, $O(1)$ average per lookup; `names` maps back. Every later algorithm can then use plain lists indexed by id.' },
        { lines: [10, 10], text: 'The lists are created after all ids are known, so each label has one. A label that should exist but appears in no pair (an isolated vertex) must be registered with `get_id` separately.' },
      ],
      tests: [
        { input: 'graph_from_labels([])', expected: '([], [])' },
        { input: "graph_from_labels([('x', 'x')])", expected: "([[0, 0]], ['x'])" },
        { input: "graph_from_labels([('a', 'b'), ('b', 'a')])", expected: "([[1, 1], [0, 0]], ['a', 'b'])" },
      ],
    },
    {
      id: 'implicit', title: 'Neighbours on demand: grid cells and lock states',
      code: `DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))

def grid_neighbours(grid, r, c):
    """Open cells next to (r, c); '#' is a wall."""
    R, C = len(grid), len(grid[0])
    for dr, dc in DIRS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != '#':
            yield nr, nc

def lock_neighbours(state):
    """Turn one of the four wheels of a combination lock by +1 or -1."""
    for i in range(4):
        d = int(state[i])
        for step in (1, -1):
            yield state[:i] + str((d + step) % 10) + state[i + 1:]

grid = ['..#', '.#.', '...']
print(list(grid_neighbours(grid, 0, 0)))   # [(1, 0), (0, 1)]
print(list(grid_neighbours(grid, 2, 1)))   # [(2, 2), (2, 0)]
print(sorted(lock_neighbours('0900'))[:4])   # ['0000', '0800', '0901', '0909']`,
      walkthrough: [
        { lines: [3, 9], text: 'The neighbour loop of [Grids and Matrices](#matrices): bounds first, then the wall test, so `grid[nr][nc]` is never read out of range (and negative indices never wrap).' },
        { lines: [11, 16], text: '`% 10` makes 9 + 1 wrap to 0 and 0 − 1 to 9. Every state has exactly 8 neighbours, so the $10⁴$ states have $4 × 10⁴$ edges, and none is stored.' },
      ],
      tests: [
        { input: "list(grid_neighbours(['.'], 0, 0))", expected: '[]' },
        { input: "sorted(grid_neighbours(['...', '...', '...'], 1, 1))", expected: '[(0, 1), (1, 0), (1, 2), (2, 1)]' },
        { input: "len(set(lock_neighbours('1234')))", expected: '8' },
        { input: "sorted(lock_neighbours('0000'))[:2]", expected: "['0001', '0009']" },
      ],
    },
    {
      id: 'reachable', title: 'Reachability and connected components',
      code: `def reachable(adj, s):
    """Every vertex reachable from s, with a stack and a seen set: O(n + m)."""
    seen = {s}
    stack = [s]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)            # mark when pushed: each vertex enters the stack once
                stack.append(v)
    return seen

def count_components(adj):
    seen = set()
    components = 0
    for s in range(len(adj)):
        if s not in seen:              # a vertex no earlier search reached
            components += 1
            seen |= reachable(adj, s)
    return components

directed = [[1, 2], [3], [3], [4], [1]]
print(sorted(reachable(directed, 0)), sorted(reachable(directed, 3)))   # [0, 1, 2, 3, 4] [1, 3, 4]
undirected = [[1, 2], [0, 2, 3], [0, 1], [1], [5], [4]]
print(count_components(undirected))           # 2
print(count_components([[], [], []]))         # 3`,
      walkthrough: [
        { lines: [3, 4], text: '`seen` holds every vertex found so far; `stack` the found vertices whose neighbours have not been scanned yet.' },
        { lines: [6, 10], text: 'Pop one, scan its list, mark and push new neighbours. Each vertex is pushed once and each list scanned once: $O(n + m)$ (section D proof).' },
        { lines: [16, 19], text: 'Each new search starts at a vertex no earlier search reached, so it discovers a new component. `seen |= …` merges the result in time proportional to the component\'s size, so across all searches every vertex and every list is still handled once: $O(n + m)$ in total.' },
      ],
      tests: [
        { input: 'sorted(reachable([[]], 0))', expected: '[0]' },
        { input: 'sorted(reachable([[1], [0], [3], [2]], 2))', expected: '[2, 3]' },
        { input: 'count_components([])', expected: '0' },
        { input: 'count_components([[1], [0], [3], [2], []])', expected: '3' },
      ],
    },
    {
      id: 'walks', title: 'Counting walks with matrix powers [Advanced]',
      code: `def mat_mult(X, Y):
    n = len(X)
    return [[sum(X[i][k] * Y[k][j] for k in range(n)) for j in range(n)] for i in range(n)]

def count_walks(A, k):
    """Entry (u, v) of A^k = number of walks of length k from u to v."""
    n = len(A)
    result = [[int(i == j) for j in range(n)] for i in range(n)]   # identity = A^0
    power = A
    while k:                       # fast exponentiation: O(n^3 log k)
        if k & 1:
            result = mat_mult(result, power)
        power = mat_mult(power, power)
        k >>= 1
    return result

triangle = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]
print(count_walks(triangle, 2))                 # [[2, 1, 1], [1, 2, 1], [1, 1, 2]]
A3 = count_walks(triangle, 3)
print(sum(A3[i][i] for i in range(3)) // 6)     # 1`,
      walkthrough: [
        { lines: [5, 15], text: 'Square-and-multiply on matrices, exactly as fast power on numbers ([Recursion](#recursion)): $O(log k)$ multiplications of $O(n³)$ each.' },
        { lines: [18, 18], text: 'The diagonal of $A²$ is the degree: 2 for each vertex of a triangle.' },
        { lines: [19, 20], text: '$trace(A³) = 6$ closed walks of length 3, and each triangle accounts for 6 of them (3 starting vertices × 2 directions): 1 triangle.' },
      ],
      tests: [
        { input: 'count_walks([[0, 1], [1, 0]], 5)', expected: '[[0, 1], [1, 0]]' },
        { input: 'count_walks([[0, 1], [0, 0]], 0)', expected: '[[1, 0], [0, 1]]' },
        { input: 'count_walks([[1, 1], [1, 0]], 10)[0][1]', expected: '55' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'build adjacency lists from $m$ edges', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: '$n$ empty lists, then one or two amortized $O(1)$ appends per edge.' },
      { operation: 'build an adjacency matrix', worst: '$Θ(n² + m)$', space: '$Θ(n²)$', why: 'Allocating the $n²$ table dominates for sparse graphs.' },
      { operation: 'edge test $u$–$v$', best: '$O(1)$ (matrix, sets)', worst: '$O(deg(u))$ (lists), $O(m)$ (edge list)', space: '—', why: 'Direct index, hash lookup, or a scan.' },
      { operation: 'neighbours of $u$', worst: '$Θ(deg(u))$ lists, $Θ(n)$ matrix', space: '—', why: 'A list holds exactly the neighbours; a matrix row has $n$ entries.' },
      { operation: 'reachability / components', worst: '$Θ(n + m)$ lists, $Θ(n²)$ matrix', space: '$O(n)$', why: 'Each vertex pushed and popped once; each list scanned once, $Σ deg = 2m$ (or $m$ directed).' },
      { operation: 'walks of length $k$ (matrix powers)', worst: '$O(n³ log k)$', space: '$O(n²)$', why: '$O(log k)$ matrix products by squaring.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** $Θ(n + m)$ versus $Θ(n²)$ is the whole story for sparse graphs: 0.038 s against 17.2 s to visit the edges of a 10,000-vertex graph with average degree 10, and 1.6 MiB against 764 MiB. For small dense graphs the matrix can win on constants (one index instead of a hash lookup), and a `bytearray` or NumPy array shrinks it eightfold. Always state graph complexity in both $n$ and $m$: "$O(n + m)$" is not the same as "$O(n)$" when $m$ can be $n²$.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'From edge list to adjacency lists, with the degree check', level: 'beginner',
      problem: [{ t: 'p', text: 'Build adjacency lists for $n = 6$ and edges `(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)` with listing 1, and check them with the degree-sum lemma.' }],
      steps: [
        { text: 'Start with six empty lists. Edge (0, 1): `adj[0] = [1]`, `adj[1] = [0]`. Edge (0, 2): `adj[0] = [1, 2]`, `adj[2] = [0]`.', state: UG },
        { text: 'Edge (1, 2): `adj[1] = [0, 2]`, `adj[2] = [0, 1]`. Edge (1, 3): `adj[1] = [0, 2, 3]`, `adj[3] = [1]`. Edge (4, 5): `adj[4] = [5]`, `adj[5] = [4]`.' },
        { text: 'Lengths 2, 3, 2, 1, 1, 1: total $10 = 2 · 5$ ✓. Had the second append been forgotten, the total would be 5 and `adj[3]` would be empty, making 3 look isolated.' },
        { text: 'Odd degrees at 1, 3, 4, 5: four vertices, an even number, as the corollary requires.' },
      ],
      takeaway: 'An undirected edge lives in two lists; the list lengths must add up to $2m$.',
    },
    {
      title: 'Choosing a representation from the constraints', level: 'easy',
      problem: [{ t: 'p', text: 'Which representation fits: (a) $n = 2 × 10⁵$ cities, $m = 3 × 10⁵$ roads, find everything reachable; (b) $n = 300$ people, about half of all pairs are friends, many "are $u$ and $v$ friends?" queries; (c) $m = 10⁵$ weighted edges to be processed in increasing order of weight?' }],
      steps: [
        { text: '(a) A matrix would have $4 × 10¹⁰$ entries: impossible. Adjacency lists use $Θ(n + m) = 5 × 10⁵$ entries and reachability costs $O(n + m)$. **Lists.**' },
        { text: '(b) Dense: $m ≈ 300 · 299 / 4 ≈ 22,000$, and $n² = 90,000$ cells is tiny. Edge tests are $O(1)$ with a matrix. **Matrix** (a list of sets works too).' },
        { text: '(c) The algorithm never asks for neighbours; it sorts the edges and walks through them (Kruskal, [Minimum Spanning Trees](#mst)). **Edge list**, sorted by weight: $O(m log m)$.' },
      ],
      takeaway: 'Decide from $n$, $m$ and the operation the algorithm repeats most: neighbours → lists, edge tests on a small dense graph → matrix, edges in order → edge list.',
    },
    {
      title: 'Reachability on the directed example', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 6 from $s = 0$ on `[[1, 2], [3], [3], [4], [1]]`. Show the stack and `seen` after every pop, and count the work.' }],
      steps: [
        { text: 'Start: seen ${0}$, stack `[0]`. Pop 0: neighbours 1, 2 both new → seen ${0, 1, 2}$, stack `[1, 2]`.', state: S(['1', '2']) },
        { text: 'Pop 2: neighbour 3 new → seen ${0, 1, 2, 3}$, stack `[1, 3]`. Pop 3: neighbour 4 new → stack `[1, 4]`.', state: S(['1', '4']) },
        { text: 'Pop 4: neighbour 1 is already seen (it was marked when pushed), nothing pushed. Stack `[1]`. Pop 1: neighbour 3 seen. Stack empty.', state: S(['1']) },
        { text: 'Result ${0, 1, 2, 3, 4}$. Five pops (one per vertex) and six neighbour checks (one per edge): $n + m = 11$ steps. Starting from 3 instead finds only ${3, 4, 1}$: in a directed graph, reachability is not symmetric.' },
      ],
      takeaway: 'Each vertex is pushed once (marked on push) and each edge is looked at once from its tail: $O(n + m)$.',
    },
    {
      title: 'Counting regions in a grid as components', level: 'hard',
      problem: [{ t: 'p', text: 'In the grid `["..#", "##.", "..."]`, how many groups of open cells are connected through up/down/left/right moves? Model it as a graph and count components.' }],
      steps: [
        { text: 'Vertices: the 6 open cells $(0, 0), (0, 1), (1, 2), (2, 0), (2, 1), (2, 2)$. Edges between open cells that share a side, generated by `grid_neighbours` (listing 5).', state: G([['.', '.', '#'], ['#', '#', '.'], ['.', '.', '.']]) },
        { text: 'Search from $(0, 0)$: its only open neighbour is $(0, 1)$, whose neighbours $(1, 1)$ and $(0, 2)$ are walls. Component 1 $= {(0, 0), (0, 1)}$.', state: G([['.', '.', '#'], ['#', '#', '.'], ['.', '.', '.']], [[0, 0], [0, 1]]) },
        { text: 'Next unseen open cell in row-major order: $(1, 2)$. Search: $(2, 2)$, then $(2, 1)$, then $(2, 0)$. Component 2 $= {(1, 2), (2, 2), (2, 1), (2, 0)}$.', state: G([['.', '.', '#'], ['#', '#', '.'], ['.', '.', '.']], [[1, 2], [2, 0], [2, 1], [2, 2]]) },
        { text: 'All open cells are seen: **2** components. Cost $O(RC)$: each cell is a vertex with at most 4 edges, so $n + m ≤ 3RC$. This is "number of islands", which [Depth-First Search](#dfs) and [Breadth-First Search](#bfs) develop further.' },
      ],
      takeaway: 'A grid problem is a graph problem whose adjacency lists are computed on demand; component counting carries over unchanged.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Adding undirected edges in one direction only', blocks: [
      { t: 'p', text: 'The graph silently becomes directed: some vertices are reachable from one side only and components are miscounted. Check that the list lengths add up to $2m$.' },
    ] },
    { kind: 'mistake', title: 'Building lists only for vertices that appear in edges', blocks: [
      { t: 'p', text: 'A dict built from the edge list has no entry for isolated vertices, so `count_components` on $n = 5$ with edges `[(0, 1)]` returns 1 instead of 4. Create all $n$ vertices first.' },
    ] },
    { kind: 'mistake', title: 'Off-by-one between 1-based input and 0-based lists', blocks: [
      { t: 'p', text: 'With labels $1 … n$ and `adj = [[] for _ in range(n)]`, the edge to vertex $n$ raises `IndexError`, or worse, `adj[-1]`-style mistakes wrap silently. Convert once on input (`u - 1`) or allocate $n + 1$ lists and say so.' },
    ] },
    { kind: 'misconception', title: '"O(n + m) is just O(n)"', blocks: [
      { t: 'p', text: 'Only if $m = O(n)$. In a dense graph $m$ is $Θ(n²)$, and "linear time" means linear in the size of the **input**, $n + m$. Say "linear in the number of vertices and edges".' },
    ] },
    { kind: 'misconception', title: '"The matrix is faster because lookups are O(1)"', blocks: [
      { t: 'p', text: 'Edge tests are $O(1)$, but traversals need neighbour lists, which cost $Θ(n)$ per vertex in a matrix: $Θ(n²)$ per traversal against $Θ(n + m)$. Measured: 17.2 s against 0.038 s on a sparse graph with $10⁴$ vertices.' },
    ] },
    { kind: 'edge-case', title: 'Empty graphs, single vertices, self-loops, parallel edges', blocks: [
      { t: 'list', items: [
        '$n = 0$ has zero components; $n = 1$ with no edges is connected (and is a tree).',
        'A self-loop $v$–$v$ adds 2 to $deg(v)$ and appears in its own list; reachability ignores it harmlessly (already seen).',
        'Parallel edges appear twice in a list: degrees and edge counts include both. Problems about "simple graphs" may still contain them in tests; deduplicate if needed.',
        'Directed problems: in-degree and out-degree differ; reachability from $u$ says nothing about reachability to $u$.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying what the vertices and edges are', blocks: [
      { t: 'p', text: 'Start graph problems by naming the model: "each cell is a vertex, adjacent open cells are joined", "each word is a vertex, an edge joins words differing in one letter". Then state $n$, a bound on $m$, the representation and the cost: "$n = RC$, $m ≤ 2RC$, neighbours computed on the fly, so the search is $O(RC)$." It shows the structure before any code and catches implicit graphs that are too large to search.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dfs', note: 'Reachability with a stack is the skeleton of [Depth-First Search](#dfs), which adds discovery order, the DFS tree and edge classification.' },
    { pattern: 'bfs', note: 'Replacing the stack by a queue gives [Breadth-First Search](#bfs), which visits vertices in order of distance from the start.' },
    { pattern: 'matrix-traversal', note: 'Grids are implicit graphs whose neighbour lists are the direction loop of [Grids and Matrices](#matrices).' },
    { pattern: 'hash-counting', note: 'Labels to ids, `seen` sets, sets of neighbours for $O(1)$ edge tests, and old-to-new maps in clone graph ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'union-find', note: 'Connectivity under edge insertions without re-searching: [Union-Find](#union-find).' },
    { pattern: 'topological-sort', note: 'In-degrees, computed in this chapter, are the starting point of Kahn\'s algorithm ([Topological Sort](#topological-sort)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'graph-basics/town-judge', title: 'Find the town judge', level: 'beginner', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'People are labelled $1 … n$. `trust` lists distinct pairs `[a, b]` meaning "$a$ trusts $b$" ($a ≠ b$). The town judge, if one exists, trusts nobody and is trusted by everybody else. Return the judge\'s label, or $−1$.' }],
      examples: [
        { input: 'n = 3, trust = [[1, 3], [2, 3]]', output: '3' },
        { input: 'n = 3, trust = [[1, 3], [2, 3], [3, 1]]', output: '-1' },
        { input: 'n = 1, trust = []', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$0 ≤ len(trust) ≤ 10⁴$', 'pairs distinct, $a ≠ b$'],
      hints: [
        'Model it as a directed graph: an edge $a → b$ for each trust pair. What are the judge\'s in-degree and out-degree?',
        'The judge has in-degree $n − 1$ and out-degree 0. Compute both arrays in one pass.',
        'One array suffices: in-degree minus out-degree equals $n − 1$ only for the judge.',
      ],
      bruteForce: {
        idea: 'For each candidate, scan all pairs to check both conditions.',
        code: `def find_judge(n, trust):
    for j in range(1, n + 1):
        trusts_someone = any(a == j for a, b in trust)
        trusted_by = sum(1 for a, b in trust if b == j)
        if not trusts_someone and trusted_by == n - 1:
            return j
    return -1`,
        time: '$O(n · m)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Score = in-degree − out-degree; the judge is the vertex with score $n − 1$.',
        code: `def find_judge(n, trust):
    score = [0] * (n + 1)             # index 0 unused: labels are 1..n
    for a, b in trust:
        score[a] -= 1                 # out-degree
        score[b] += 1                 # in-degree
    for j in range(1, n + 1):
        if score[j] == n - 1:
            return j
    return -1`,
        time: '$O(n + m)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Pairs are distinct with $a ≠ b$, so in-degree is at most $n − 1$ (one edge from each other person) and out-degree is at least 0. Hence $in − out = n − 1$ holds exactly when $in = n − 1$ and $out = 0$: the two judge conditions. At most one person can be the judge (two judges would each have to trust the other), so returning the first match is right. The score array is the degree computation of listing 3, one pass over the edges.' },
      ],
      tests: [
        { input: 'find_judge(3, [[1, 3], [2, 3]])', expected: '3' },
        { input: 'find_judge(3, [[1, 3], [2, 3], [3, 1]])', expected: '-1' },
        { input: 'find_judge(1, [])', expected: '1' },
        { input: 'find_judge(2, [])', expected: '-1' },
        { input: 'find_judge(4, [[1, 3], [1, 4], [2, 3], [2, 4], [4, 3]])', expected: '3' },
      ],
    },
    {
      id: 'graph-basics/star-center', title: 'Center of a star graph', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'An undirected **star** graph on $n ≥ 3$ vertices has one center joined to every other vertex and no other edges. Given its $n − 1$ edges, return the center.' }],
      examples: [
        { input: 'edges = [[1, 2], [2, 3], [4, 2]]', output: '2' },
        { input: 'edges = [[1, 2], [5, 1], [1, 3], [1, 4]]', output: '1' },
      ],
      constraints: ['$3 ≤ n ≤ 10⁵$', 'the input is a valid star'],
      hints: [
        'The center has degree $n − 1$ and everyone else degree 1.',
        'Every edge contains the center. How many edges do you need to look at?',
      ],
      bruteForce: {
        idea: 'Compute every degree and return the vertex of degree $n − 1$.',
        code: `from collections import Counter

def find_center(edges):
    deg = Counter()
    for u, v in edges:
        deg[u] += 1
        deg[v] += 1
    return max(deg, key=deg.get)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'The center is the vertex the first two edges share.',
        code: `def find_center(edges):
    (a, b), (c, d) = edges[0], edges[1]
    return a if a in (c, d) else b`,
        time: '$O(1)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every edge of a star contains the center. Two distinct edges of a star share **only** the center (two leaves are never adjacent, and simple graphs have no parallel edges). So the common endpoint of edges 0 and 1, which exist because $n ≥ 3$, is the center. The degree version is correct too and is what you would write for "find the vertex of maximum degree" in general; the $O(1)$ version uses the promise that the input is a star.' },
      ],
      tests: [
        { input: 'find_center([[1, 2], [2, 3], [4, 2]])', expected: '2' },
        { input: 'find_center([[1, 2], [5, 1], [1, 3], [1, 4]])', expected: '1' },
        { input: 'find_center([[3, 1], [2, 3]])', expected: '3' },
      ],
    },
    {
      id: 'graph-basics/network-rank', title: 'Maximal network rank', level: 'medium', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'There are $n$ cities $0 … n − 1$ and undirected `roads` (no duplicates, no self-loops). The **network rank** of two different cities is the number of roads touching either of them, a road between them counted once. Return the maximum network rank over all pairs.' }],
      examples: [
        { input: 'n = 4, roads = [[0, 1], [0, 3], [1, 2], [1, 3]]', output: '4', explanation: 'Cities 0 and 1: degrees 2 + 3, minus the shared road 0–1.' },
        { input: 'n = 8, roads = [[0, 1], [1, 2], [2, 3], [2, 4], [5, 6], [5, 7]]', output: '5', explanation: 'Cities 2 and 5: 3 + 2, not adjacent.' },
      ],
      constraints: ['$2 ≤ n ≤ 100$', '$0 ≤ m ≤ n(n − 1)/2$'],
      hints: [
        'Rank of ${a, b}$ $= deg(a) + deg(b) − 1$ if $a$–$b$ is a road, else $deg(a) + deg(b)$.',
        'Compute degrees once. For each pair you need an $O(1)$ "is $a$–$b$ a road?": a set of edges or an adjacency matrix.',
      ],
      bruteForce: {
        idea: 'For each pair, scan all roads and count those touching $a$ or $b$.',
        code: `def maximal_network_rank(n, roads):
    best = 0
    for a in range(n):
        for b in range(a + 1, n):
            rank = sum(1 for u, v in roads if u in (a, b) or v in (a, b))
            best = max(best, rank)
    return best`,
        time: '$O(n² · m)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Degrees plus a set of neighbours per city for the $O(1)$ adjacency test.',
        code: `def maximal_network_rank(n, roads):
    adj = [set() for _ in range(n)]
    for u, v in roads:
        adj[u].add(v)
        adj[v].add(u)
    best = 0
    for a in range(n):
        for b in range(a + 1, n):
            rank = len(adj[a]) + len(adj[b]) - (b in adj[a])
            best = max(best, rank)
    return best`,
        time: '$O(n² + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The roads touching $a$ or $b$ are the roads at $a$ plus the roads at $b$, by inclusion–exclusion minus the roads at both, and the only road that can be at both is $a$–$b$ itself (no duplicates). So the rank is $deg(a) + deg(b)$, minus 1 exactly when `b in adj[a]`. `len(adj[a])` is the degree because the sets hold distinct neighbours. With $n ≤ 100$, all pairs is only 4,950 checks; the list-of-sets representation turns each into $O(1)$.' },
      ],
      tests: [
        { input: 'maximal_network_rank(4, [[0, 1], [0, 3], [1, 2], [1, 3]])', expected: '4' },
        { input: 'maximal_network_rank(5, [[0, 1], [0, 3], [1, 2], [1, 3], [2, 3], [2, 4]])', expected: '5' },
        { input: 'maximal_network_rank(8, [[0, 1], [1, 2], [2, 3], [2, 4], [5, 6], [5, 7]])', expected: '5' },
        { input: 'maximal_network_rank(2, [])', expected: '0' },
        { input: 'maximal_network_rank(3, [[0, 1], [1, 2], [0, 2]])', expected: '3' },
      ],
    },
    {
      id: 'graph-basics/keys-and-rooms', title: 'Keys and rooms', level: 'medium', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'Rooms $0 … n − 1$ are locked except room 0. `rooms[i]` lists the keys found in room $i$ (key $k$ opens room $k$). Starting in room 0, can you enter every room?' }],
      examples: [
        { input: 'rooms = [[1], [2], [3], []]', output: 'True' },
        { input: 'rooms = [[1, 3], [3, 0, 1], [2], [0]]', output: 'False', explanation: 'The only key to room 2 is inside room 2.' },
      ],
      constraints: ['$2 ≤ n ≤ 1000$', 'total keys $≤ 3000$'],
      hints: [
        'What are the vertices and edges? A key to room $k$ found in room $i$ is an edge $i → k$.',
        'The question is: is every vertex reachable from 0 in this directed graph?',
      ],
      bruteForce: {
        idea: 'Repeat full sweeps: whenever an opened room holds a key to a closed room, open it; stop when a sweep changes nothing.',
        code: `def can_visit_all_rooms(rooms):
    opened = [False] * len(rooms)
    opened[0] = True
    changed = True
    while changed:
        changed = False
        for i, keys in enumerate(rooms):
            if opened[i]:
                for k in keys:
                    if not opened[k]:
                        opened[k] = True
                        changed = True
    return all(opened)`,
        time: '$O(n · (n + m))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Reachability from room 0 (listing 6) on the implicit graph `rooms`.',
        code: `def can_visit_all_rooms(rooms):
    seen = {0}
    stack = [0]
    while stack:
        room = stack.pop()
        for k in rooms[room]:
            if k not in seen:
                seen.add(k)
                stack.append(k)
    return len(seen) == len(rooms)`,
        time: '$O(n + m)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The input already **is** an adjacency list: `rooms[i]` are the out-neighbours of $i$. A room can be entered exactly when there is a chain of keys from room 0, i.e. a directed path from 0. By the reachability proof (section D), `seen` ends as exactly the set of vertices reachable from 0, in $O(n + m)$ with $m$ = total keys. The brute force is correct too (each sweep opens at least one room until nothing changes, so at most $n$ sweeps) but repeats work.' },
      ],
      tests: [
        { input: 'can_visit_all_rooms([[1], [2], [3], []])', expected: 'True' },
        { input: 'can_visit_all_rooms([[1, 3], [3, 0, 1], [2], [0]])', expected: 'False' },
        { input: 'can_visit_all_rooms([[], [0]])', expected: 'False' },
        { input: 'can_visit_all_rooms([[2], [], [1]])', expected: 'True' },
      ],
    },
    {
      id: 'graph-basics/clone-graph', title: 'Clone a graph', level: 'hard', patterns: ['hash-counting', 'dfs'],
      statement: [{ t: 'p', text: 'A connected undirected graph is given as a reference to one `Node`, where each node has a `val` and a list `neighbors`. Return a **deep copy**: new nodes with the same values and the same connections, sharing no node with the original. (Tests build the graph from a 1-based adjacency list and compare the copy\'s adjacency list.)' }],
      examples: [
        { input: 'adj = [[2, 4], [1, 3], [2, 4], [1, 3]]', output: '[[2, 4], [1, 3], [2, 4], [1, 3]] (new nodes)' },
        { input: 'adj = [[]]', output: '[[]]' },
        { input: 'adj = []', output: '[] (None)' },
      ],
      constraints: ['$0 ≤ n ≤ 100$', 'values $1 … n$ distinct', 'no self-loops or parallel edges'],
      hints: [
        'Copying a node is easy; the difficulty is cycles. A naive recursive copy of 1 → 2 → 1 → 2 … never stops.',
        'Keep a dict from each original node to its copy. Create a copy the first time a node is seen; afterwards reuse it.',
        'Traverse the original (stack or recursion). For each edge $u$–$v$ append `copy[v]` to `copy[u].neighbors`.',
      ],
      bruteForce: {
        idea: 'Collect the nodes into a list (membership by scanning), make one copy per position, then wire neighbours by finding each neighbour\'s position with a linear search.',
        code: `${CLONE}
def clone_graph(node):
    if node is None:
        return None
    order, stack = [node], [node]
    while stack:                            # collect nodes; 'in' on a list is O(n)
        u = stack.pop()
        for v in u.neighbors:
            if not any(v is w for w in order):
                order.append(v)
                stack.append(v)
    copies = [Node(u.val) for u in order]
    for i, u in enumerate(order):
        for v in u.neighbors:
            j = next(k for k, w in enumerate(order) if w is v)   # O(n) position lookup
            copies[i].neighbors.append(copies[j])
    return copies[0]`,
        time: '$O(n · (n + m))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One traversal with a dict `copies` from original node to new node; the dict doubles as the seen set.',
        code: `${CLONE}
def clone_graph(node):
    if node is None:
        return None
    copies = {node: Node(node.val)}         # original -> copy; also the seen set
    stack = [node]
    while stack:
        u = stack.pop()
        for v in u.neighbors:
            if v not in copies:
                copies[v] = Node(v.val)     # first time we meet v
                stack.append(v)
            copies[u].neighbors.append(copies[v])
    return copies[node]`,
        time: '$O(n + m)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The traversal is listing 6 with `copies` as the seen set (Node objects hash by identity), so every node reachable from the start, which is every node because the graph is connected, is created exactly once and popped exactly once. When $u$ is popped, its neighbour list is scanned once and, for each original neighbour $v$, the copy of $v$ (created now or earlier) is appended to the copy of $u$. So each copy gets exactly its original\'s neighbours, in the same order, as copies. Cycles are harmless: a node already in `copies` is reused, never recreated. Each node and each adjacency entry is handled once: $O(n + m)$. The brute force does the same wiring but finds positions by linear search, so every edge costs $O(n)$.' },
      ],
      tests: [
        { input: 'check_clone([[2, 4], [1, 3], [2, 4], [1, 3]])', expected: '([[2, 4], [1, 3], [2, 4], [1, 3]], True, True)' },
        { input: 'check_clone([[]])', expected: '([[]], True, True)' },
        { input: 'check_clone([])', expected: '([], True, True)' },
        { input: 'check_clone([[2], [1]])', expected: '([[2], [1]], True, True)' },
        { input: 'check_clone([[2, 3, 4], [1, 3], [1, 2, 4], [1, 3]])', expected: '([[2, 3, 4], [1, 3], [1, 2, 4], [1, 3]], True, True)' },
      ],
    },
    {
      id: 'graph-basics/min-start-vertices', title: 'Fewest vertices that reach everything in a DAG', level: 'interview', patterns: ['topological-sort'],
      statement: [{ t: 'p', text: 'A directed **acyclic** graph has vertices $0 … n − 1$ and the given `edges`. Find the smallest set of vertices from which every vertex is reachable, and return it sorted. (It is unique.)' }],
      examples: [
        { input: 'n = 6, edges = [[0, 1], [0, 2], [2, 5], [3, 4], [4, 2]]', output: '[0, 3]' },
        { input: 'n = 5, edges = [[0, 1], [2, 1], [3, 1], [1, 4], [2, 4]]', output: '[0, 2, 3]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$1 ≤ m ≤ min(10⁵, n(n − 1)/2)$', 'the graph has no directed cycle'],
      hints: [
        'Which vertices can never be reached from any other vertex?',
        'A vertex with in-degree 0 must be in the set. Is every other vertex reachable from one of those?',
        'From any vertex, walk **backwards** along incoming edges. In a DAG the walk cannot repeat a vertex, so it stops. Where?',
      ],
      bruteForce: {
        idea: 'A vertex must be chosen exactly when no other vertex reaches it: run reachability from every vertex.',
        code: `def find_smallest_set_of_vertices(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reached_by_other = [False] * n
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            for v in adj[stack.pop()]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        for v in seen:
            if v != s:
                reached_by_other[v] = True
    return [v for v in range(n) if not reached_by_other[v]]`,
        time: '$O(n · (n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'The answer is exactly the vertices with in-degree 0.',
        code: `def find_smallest_set_of_vertices(n, edges):
    has_incoming = [False] * n
    for u, v in edges:
        has_incoming[v] = True
    return [v for v in range(n) if not has_incoming[v]]`,
        time: '$O(n + m)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Necessary.** A vertex with in-degree 0 has no edge into it, so no other vertex reaches it; any valid set must contain it. **Sufficient.** Take any vertex $v$ with in-degree $> 0$ and walk backwards: pick an edge $u → v$, move to $u$, repeat while the current vertex has an incoming edge. If a vertex repeated, the part of the walk between its two visits, read forwards, would be a directed cycle, which a DAG does not have. So the walk visits distinct vertices, stops within $n$ steps, and stops at a vertex of in-degree 0, from which $v$ is reachable along the walk read forwards. So the in-degree-0 vertices reach everything, and the set is the smallest because every member is necessary. It is also the unique smallest. **Acyclicity matters:** in the cycle $0 → 1 → 0$ no vertex has in-degree 0, yet one start vertex is needed.' },
      ],
      tests: [
        { input: 'find_smallest_set_of_vertices(6, [[0, 1], [0, 2], [2, 5], [3, 4], [4, 2]])', expected: '[0, 3]' },
        { input: 'find_smallest_set_of_vertices(5, [[0, 1], [2, 1], [3, 1], [1, 4], [2, 4]])', expected: '[0, 2, 3]' },
        { input: 'find_smallest_set_of_vertices(3, [[0, 1], [1, 2]])', expected: '[0]' },
        { input: 'find_smallest_set_of_vertices(4, [[1, 0]])', expected: '[1, 2, 3]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `edges = [(0, 1), (1, 2), (2, 0), (3, 4)]
adj = [[] for _ in range(5)]
for u, v in edges:
    adj[u].append(v)
    adj[v].append(u)
print([len(a) for a in adj], sum(len(a) for a in adj))`, answer: '[2, 2, 2, 1, 1] 8',
        why: 'A triangle (each vertex degree 2) and a single edge (degree 1 at both ends). The total is $2m = 8$.' },
      { type: 'truefalse', id: 'kc-odd', prompt: [{ t: 'p', text: 'A simple undirected graph can have exactly three vertices of odd degree.' }], answer: false, why: 'The degree sum is $2m$, even; even degrees contribute an even amount, so the odd degrees must add up to an even number, which needs an even count of them.' },
      { type: 'mcq', id: 'kc-repr', prompt: [{ t: 'p', text: 'You will run a traversal on a graph with $n = 10⁶$ vertices and $m = 3 × 10⁶$ edges. Which representation?' }], options: [
        { text: 'Adjacency lists: $Θ(n + m)$ space and traversal.', correct: true, why: 'A traversal needs neighbours; lists give them in $Θ(deg)$ and fit in memory.' },
        { text: 'Adjacency matrix: $O(1)$ edge tests.', correct: false, why: '$10¹²$ entries do not fit in memory, and neighbour scans cost $Θ(n)$ each.' },
        { text: 'Edge list only.', correct: false, why: 'Finding the neighbours of a vertex would scan all $m$ edges every time: $O(n · m)$.' },
        { text: 'It makes no difference asymptotically.', correct: false, why: '$Θ(n + m)$ against $Θ(n²)$ is the difference between $4 × 10⁶$ and $10¹²$ steps.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-maxedges', prompt: [{ t: 'p', text: 'What is the largest number of edges in a simple **directed** graph with $n$ vertices?' }], options: [
        { text: '$n(n − 1)$', correct: true, why: 'One edge per ordered pair of distinct vertices.' },
        { text: '$n(n − 1)/2$', correct: false, why: 'That is the undirected bound (unordered pairs); directed graphs may have both $u → v$ and $v → u$.' },
        { text: '$n²$', correct: false, why: 'That would include $n$ self-loops, which a simple graph does not have.' },
        { text: '$n − 1$', correct: false, why: 'That is the number of edges of a tree.' },
      ] },
      { type: 'complexity', id: 'cx-reach', prompt: [{ t: 'p', text: 'Reachability with a stack and a seen set, on an adjacency matrix with $n$ vertices:' }], options: [
        { text: '$Θ(n²)$ in the worst case', correct: true, why: 'Each popped vertex scans a full row of $n$ entries to find its neighbours.' },
        { text: '$Θ(n + m)$', correct: false, why: 'That needs adjacency lists; a matrix row costs $n$ however few neighbours it has.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Nothing is sorted or halved.' },
        { text: '$Θ(m)$', correct: false, why: 'The work per vertex depends on $n$, not on its degree.' },
      ] },
      { type: 'mcq', id: 'mcq-mark', prompt: [{ t: 'p', text: 'In listing 6, what changes if a vertex is added to `seen` when it is **popped** instead of when it is pushed (and popped vertices already seen are skipped)?' }], options: [
        { text: 'The result is the same, but a vertex can be pushed once per incoming edge, so the stack can grow to $Θ(m)$.', correct: true, why: 'Many seen-but-unprocessed vertices can each push the same unseen neighbour.' },
        { text: 'The search misses vertices.', correct: false, why: 'Every reachable vertex is still pushed by some neighbour and eventually popped.' },
        { text: 'It loops forever on cycles.', correct: false, why: 'Popped vertices are skipped if already seen, so it terminates.' },
        { text: 'Nothing at all changes.', correct: false, why: 'Correctness is unchanged, memory is not.' },
      ] },
      { type: 'mcq', id: 'mcq-implicit', prompt: [{ t: 'p', text: 'In Open the Lock, states are 4-digit strings and a move turns one wheel by ±1. How many edges does the state graph have?' }], options: [
        { text: '40,000', correct: true, why: '$10⁴$ vertices of degree 8: $Σ deg = 80,000 = 2m$.' },
        { text: '80,000', correct: false, why: 'That is the degree sum, which counts each undirected edge twice.' },
        { text: '10,000', correct: false, why: 'That is the number of vertices.' },
        { text: '$10⁸$', correct: false, why: 'That would be every pair of states; only one-wheel moves are edges.' },
      ] },
      { type: 'mcq', id: 'mcq-components', prompt: [{ t: 'p', text: '`n = 5`, `edges = [(0, 1)]`, and the graph is stored as `adj = defaultdict(list)` filled only from the edges. `count_components` then iterates over `adj`. What does it return?' }], options: [
        { text: '1, but the right answer is 4: vertices 2, 3, 4 never appear in `adj`.', correct: true, why: 'Isolated vertices must be created explicitly.' },
        { text: '4, the right answer.', correct: false, why: 'Only keys 0 and 1 exist, which form one component.' },
        { text: '5', correct: false, why: '0 and 1 are connected, so even with all vertices the answer is 4.' },
        { text: 'It raises `KeyError`.', correct: false, why: '`defaultdict` never raises on missing keys.' },
      ] },
    ],
    conceptual: [
      { id: 'con-handshake', question: 'State and prove the degree-sum lemma, give its corollary about odd degrees, and explain how it bounds the cost of a traversal.',
        modelAnswer: [{ t: 'p', text: 'In an undirected graph $Σ deg(v) = 2m$: count (vertex, incident edge) pairs by vertex, giving $Σ deg$, and by edge, giving 2 per edge. For directed graphs $Σ in = Σ out = m$. Corollary: the number of odd-degree vertices is even, since the odd degrees must add to an even number. A traversal that processes each vertex once and scans each adjacency list once does $Σ (1 + deg(v)) = n + 2m$ work, so it is $Θ(n + m)$ with adjacency lists.' }],
        rubric: ['Double counting proof.', 'Directed version or odd-degree corollary.', 'Application to $O(n + m)$.'] },
      { id: 'con-repr', question: 'Compare edge lists, adjacency matrices and adjacency lists, and say when you would choose each.',
        modelAnswer: [{ t: 'p', text: 'Edge list: $Θ(m)$ space, neighbours and edge tests $O(m)$; good when edges are processed in order (Kruskal, Bellman–Ford) and as input format. Matrix: $Θ(n²)$ space, edge test $O(1)$, neighbours $Θ(n)$, traversal $Θ(n²)$; good for small or dense graphs and table algorithms (Floyd–Warshall, matrix powers). Adjacency list: $Θ(n + m)$ space, neighbours $Θ(deg)$, edge test $O(deg)$ (or $O(1)$ with sets), traversal $Θ(n + m)$; the default for sparse graphs and for any algorithm that iterates neighbours. Measured on $n = 10⁴$, $m = 5 × 10⁴$: 1.6 MiB and 0.038 s to visit all edges with lists, 764 MiB and 17.2 s with a list-of-lists matrix.' }],
        rubric: ['Correct costs for each.', 'A use case for each.', 'Sparse versus dense reasoning.'] },
      { id: 'con-reach', question: 'Prove that reachability with a stack and a seen set finds exactly the vertices reachable from s, in O(n + m).',
        modelAnswer: [{ t: 'p', text: 'Soundness: $s$ is reachable, and a vertex is added only as a neighbour of a seen vertex, so by induction every seen vertex is reachable. Completeness: if $v$ is reachable but never seen, take a path from $s$ to $v$ and its first unseen vertex $xᵢ$; its predecessor $xᵢ₋₁$ was seen, hence pushed and later popped, and scanning its neighbours would have marked $xᵢ$. Contradiction. Cost: a vertex is pushed only when first marked, so at most once, and its list is scanned once when popped; the total is $n$ pops plus $Σ deg ≤ 2m$ neighbour checks, $O(n + m)$, with $O(n)$ space.' }],
        rubric: ['Soundness by induction.', 'Completeness via the first unseen vertex on a path.', 'Push-once argument and degree sum for the bound.'] },
    ],
    codingExercises: [
      { id: 'ex-valid-path', prompt: [{ t: 'p', text: 'Write `valid_path(n, edges, source, destination)`: is there a path between the two vertices in the undirected graph? $O(n + m)$.' }],
        starterCode: `def valid_path(n, edges, source, destination):
    # your code here
    pass`,
        solution: `def valid_path(n, edges, source, destination):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen, stack = {source}, [source]
    while stack:
        u = stack.pop()
        if u == destination:
            return True
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return False`,
        tests: [
          { input: 'valid_path(3, [[0, 1], [1, 2], [2, 0]], 0, 2)', expected: 'True' },
          { input: 'valid_path(6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5)', expected: 'False' },
          { input: 'valid_path(1, [], 0, 0)', expected: 'True' },
        ] },
      { id: 'ex-provinces', prompt: [{ t: 'p', text: 'A country\'s cities are given as an $n × n$ adjacency matrix `is_connected` (1 if two cities are directly connected; the diagonal is 1). Return the number of provinces (connected components). State the complexity.' }],
        starterCode: `def find_circle_num(is_connected):
    # your code here
    pass`,
        solution: `def find_circle_num(is_connected):
    n = len(is_connected)
    seen = [False] * n
    provinces = 0
    for s in range(n):
        if seen[s]:
            continue
        provinces += 1
        seen[s] = True
        stack = [s]
        while stack:
            u = stack.pop()
            for v in range(n):                    # a matrix row: Θ(n) per vertex
                if is_connected[u][v] and not seen[v]:
                    seen[v] = True
                    stack.append(v)
    return provinces                              # Θ(n²) overall`,
        tests: [
          { input: 'find_circle_num([[1, 1, 0], [1, 1, 0], [0, 0, 1]])', expected: '2' },
          { input: 'find_circle_num([[1, 0, 0], [0, 1, 0], [0, 0, 1]])', expected: '3' },
          { input: 'find_circle_num([[1]])', expected: '1' },
          { input: 'find_circle_num([[1, 0, 1], [0, 1, 1], [1, 1, 1]])', expected: '1' },
        ] },
      { id: 'ex-reverse', prompt: [{ t: 'p', text: 'Write `reverse_graph(adj)`: the adjacency lists of the directed graph with every edge reversed ($u → v$ becomes $v → u$), keeping the order in which edges are met when scanning `adj` from vertex 0 upwards. $O(n + m)$.' }],
        starterCode: `def reverse_graph(adj):
    # your code here
    pass`,
        solution: `def reverse_graph(adj):
    rev = [[] for _ in adj]
    for u, nbrs in enumerate(adj):
        for v in nbrs:
            rev[v].append(u)          # u -> v becomes v -> u
    return rev`,
        tests: [
          { input: 'reverse_graph([[1, 2], [2], []])', expected: '[[], [0], [0, 1]]' },
          { input: 'reverse_graph([[], []])', expected: '[[], []]' },
          { input: 'reverse_graph([[1], [0]])', expected: '[[1], [0]]' },
        ] },
    ],
    masteryChallenge: {
      id: 'graph-basics/valid-tree', title: 'Is the graph a valid tree?', level: 'interview', patterns: ['dfs', 'union-find'],
      statement: [{ t: 'p', text: 'Given $n$ vertices $0 … n − 1$ and a list of undirected `edges` (which may contain duplicates or self-loops), decide whether the graph is a tree: connected and without cycles. Aim for $O(n + m)$ and prove your test is exact.' }],
      examples: [
        { input: 'n = 5, edges = [[0, 1], [0, 2], [0, 3], [1, 4]]', output: 'True' },
        { input: 'n = 5, edges = [[0, 1], [1, 2], [2, 3], [1, 3], [1, 4]]', output: 'False', explanation: '1–2–3–1 is a cycle.' },
        { input: 'n = 4, edges = [[0, 1], [2, 3], [0, 1]]', output: 'False', explanation: 'Three edges, but disconnected (and a parallel edge).' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$0 ≤ m ≤ 5000$'],
      hints: [
        'How many edges does a tree on $n$ vertices have?',
        'Prove: a connected graph on $n$ vertices has at least $n − 1$ edges. (Use the reachability search: how is each new vertex discovered?)',
        'Then: connected + exactly $n − 1$ edges ⇒ no cycle. (What happens if you delete an edge of a cycle?) So check $m = n − 1$ and connectivity.',
      ],
      bruteForce: {
        idea: 'Connected, and every edge is a bridge: removing any single edge disconnects the graph (an edge lies on a cycle exactly when removing it keeps the graph connected).',
        code: `def valid_tree(n, edges):
    def connected(edge_list):
        adj = [[] for _ in range(n)]
        for u, v in edge_list:
            adj[u].append(v)
            adj[v].append(u)
        seen, stack = {0}, [0]
        while stack:
            for v in adj[stack.pop()]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        return len(seen) == n
    if not connected(edges):
        return False
    for i in range(len(edges)):
        if connected(edges[:i] + edges[i + 1:]):
            return False              # edge i was on a cycle
    return True`,
        time: '$O(m · (n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Exactly $n − 1$ edges, and one reachability search from 0 finds all $n$ vertices.',
        code: `def valid_tree(n, edges):
    if len(edges) != n - 1:
        return False
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen, stack = {0}, [0]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return len(seen) == n`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lemma 1: a connected graph on $n$ vertices has at least $n − 1$ edges.** Run the reachability search from any vertex. Each of the other $n − 1$ vertices is first marked while scanning some edge $u$–$v$ from an already-seen $u$; charge it to that edge. An edge is charged at most once (when it is scanned from one end, the other end becomes seen, so the scan from the other end charges nothing new; a self-loop never discovers anything). So there are at least $n − 1$ distinct edges.' },
        { t: 'p', text: '**Lemma 2: if a connected graph has a cycle, deleting one edge of the cycle keeps it connected.** Any path that used the deleted edge $u$–$v$ can go around the rest of the cycle from $u$ to $v$ instead (for a self-loop or a parallel edge the "rest" is trivial or the other parallel edge).' },
        { t: 'p', text: '**The test is exact.** (⇒) A tree is connected, so $m ≥ n − 1$ by Lemma 1. Every edge is charged: an uncharged edge $u$–$v$ joins two vertices that the charged edges already connect by a path, so it closes a cycle with that path (a self-loop or a repeated edge is a cycle by itself), and a tree has none. So $m = n − 1$, and the search from 0 finds all $n$ vertices. (⇐) If $m = n − 1$ and the search finds all $n$ vertices, the graph is connected. If it had a cycle, Lemma 2 would leave a connected graph with $n − 2$ edges, contradicting Lemma 1. So it is acyclic: a tree. Checking $m = n − 1$ first also bounds the search at $O(n)$. The brute force checks the definition directly but runs one search per edge.' },
      ],
      tests: [
        { input: 'valid_tree(5, [[0, 1], [0, 2], [0, 3], [1, 4]])', expected: 'True' },
        { input: 'valid_tree(5, [[0, 1], [1, 2], [2, 3], [1, 3], [1, 4]])', expected: 'False' },
        { input: 'valid_tree(4, [[0, 1], [2, 3], [0, 1]])', expected: 'False' },
        { input: 'valid_tree(1, [])', expected: 'True' },
        { input: 'valid_tree(2, [[0, 0]])', expected: 'False' },
        { input: 'valid_tree(3, [[0, 1], [1, 2]])', expected: 'True' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Graph** $G = (V, E)$: $n$ vertices, $m$ edges; directed or undirected, weighted or not. Simple graphs: $m ≤ n(n − 1)/2$ (undirected), $n(n − 1)$ (directed). Sparse: $m = O(n)$; dense: $m ≈ n²$.',
      '**Words:** degree (in/out), path (simple), cycle, connected, component, DAG (no directed cycle), tree (connected + acyclic, $n − 1$ edges).',
      '**Degree sum:** $Σ deg = 2m$ (directed: $Σ in = Σ out = m$); odd-degree vertices come in pairs; a traversal costs $n + 2m$.',
      '**Representations:** edge list $Θ(m)$; matrix $Θ(n²)$, $O(1)$ edge test, $Θ(n)$ neighbours; adjacency list $Θ(n + m)$, $Θ(deg)$ neighbours (sets for $O(1)$ tests). Default: lists. Measured $10⁴$ / $5 × 10⁴$: 1.6 MiB vs 764 MiB, 0.038 s vs 17.2 s.',
      '**Building:** create all $n$ vertices; add undirected edges both ways; convert 1-based ids once; map labels with a dict; decide about duplicates and self-loops.',
      '**Implicit graphs:** grids, puzzle states, $x → f(x)$, object references: compute neighbours on demand; estimate the number of reachable states first.',
      '**Reachability:** seen set + stack, mark on push: exactly the reachable vertices in $O(n + m)$; repeat from unseen vertices to count components. Order (BFS/DFS) is the next two chapters.',
    ],
    complexity: [
      { operation: 'build adjacency lists', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'One append per edge end.' },
      { operation: 'reachability / components (lists)', worst: '$Θ(n + m)$', space: '$O(n)$', why: 'Push once, scan each list once.' },
      { operation: 'same on a matrix', worst: '$Θ(n²)$', space: '$O(n)$', why: 'A full row per vertex.' },
    ],
    templates: [
      { id: 'tpl-build', title: 'Adjacency lists', code: `adj = [[] for _ in range(n)]
for u, v in edges:
    adj[u].append(v)
    adj[v].append(u)        # omit for directed graphs` },
      { id: 'tpl-reach', title: 'Reachability (mark on push)', code: `seen, stack = {s}, [s]
while stack:
    u = stack.pop()
    for v in adj[u]:
        if v not in seen:
            seen.add(v)
            stack.append(v)` },
      { id: 'tpl-grid', title: 'Grid neighbours', code: `for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    nr, nc = r + dr, c + dc
    if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != '#':
        visit(nr, nc)` },
    ],
  },

  flashcards: [
    { id: 'fc-graph', front: 'What is a graph?', back: 'A set of vertices and a set of edges joining pairs of them (ordered pairs if directed).' },
    { id: 'fc-maxm', front: 'Maximum edges of a simple undirected graph?', back: '$n(n − 1)/2$; directed: $n(n − 1)$.' },
    { id: 'fc-handshake', front: 'Degree-sum lemma?', back: '$Σ deg(v) = 2m$; directed: $Σ in = Σ out = m$.' },
    { id: 'fc-odd', front: 'Consequence for odd degrees?', back: 'The number of odd-degree vertices is even.' },
    { id: 'fc-matrix', front: 'Adjacency matrix costs?', back: '$Θ(n²)$ space, $O(1)$ edge test, $Θ(n)$ to list neighbours.' },
    { id: 'fc-list', front: 'Adjacency list costs?', back: '$Θ(n + m)$ space, $Θ(deg)$ neighbours, $O(deg)$ edge test ($O(1)$ with sets).' },
    { id: 'fc-when-matrix', front: 'When is a matrix the right choice?', back: 'Small or dense graphs, many edge tests, table algorithms (Floyd–Warshall, powers).' },
    { id: 'fc-undirected', front: 'Most common building bug?', back: 'Adding an undirected edge in one direction only (list lengths sum to $m$, not $2m$).' },
    { id: 'fc-isolated', front: 'Why `[[] for _ in range(n)]`?', back: 'Every vertex must exist, including isolated ones, and each needs its own list.' },
    { id: 'fc-implicit', front: 'Implicit graph?', back: 'Vertices are states, neighbours are computed from the state (grids, locks, words).' },
    { id: 'fc-reach', front: 'Reachability cost and rule?', back: '$O(n + m)$; mark a vertex seen when it is pushed.' },
    { id: 'fc-tree', front: 'Tree test from $n$ and $m$?', back: 'Exactly $n − 1$ edges and connected.' },
  ],
};
