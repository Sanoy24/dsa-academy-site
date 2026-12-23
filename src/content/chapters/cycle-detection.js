// Chapter 53 · Cycle Detection. Data only (schema v1).
// Builds on Depth-First Search (chapter 52: colours, times, white-path theorem, edge classes; an
// undirected DFS has only tree and back edges) and Breadth-First Search (chapter 51). Undirected:
// the parent check (by vertex, and by edge id for multigraphs), the count test E > V − C, and why
// deduplicating neighbours into sets loses a 2-cycle. Directed: why a visited set alone fails (a
// DAG A → B, A → C, C → B) and why the undirected parent check fails (a → b → a), three colours with
// a full proof (cycle iff back edge), cycle extraction, Kahn's in-degree method, functional graphs.
// Union-find is a forward link only. Measured numbers were computed in CPython 3.13.5.

const G = (nodes, edges, highlight = [], directed = false) => ({ kind: 'graph', nodes, edges, directed, highlight });
const S = (values) => ({ kind: 'stack', values });
const GR = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

const DAG3 = (highlight = []) => G(['A', 'B', 'C'], [['A', 'B'], ['A', 'C'], ['C', 'B']], highlight, true);
const DCYC = (highlight = []) => G(['a', 'b', 'c', 'd'], [['a', 'b'], ['a', 'd'], ['b', 'c'], ['c', 'd'], ['d', 'b']], highlight, true);
const UCYC = (highlight = []) => G(['0', '1', '2', '3'], [['0', '1'], ['1', '2'], ['2', '0'], ['2', '3']], highlight);

export default {
  schemaVersion: 1,
  id: 'cycle-detection',

  // A — objectives
  objectives: [
    'Detect a cycle in an **undirected** graph with DFS or BFS and the **parent check**, prove it correct, and use the count test: a graph is a forest iff $E = V − C$.',
    'Handle the **multi-edge caveat**: two parallel edges form a cycle of length 2; know when the parent-vertex check still finds it, when it does not (neighbour sets, per-edge decisions), and how skipping the parent **edge id** fixes it.',
    'Explain, with counterexamples, why a **visited set alone** gives false cycles in directed graphs and why the undirected parent check **misses** directed 2-cycles.',
    'Detect directed cycles with **three colours** (a back edge to a gray vertex), prove that a directed graph has a cycle iff DFS finds a back edge, recover the cycle itself, and run it iteratively in $O(V + E)$.',
    'Use the alternatives: **Kahn\'s in-degree method** (BFS-like), walking **functional graphs** ($x → f(x)$), and know that union-find detects undirected cycles edge by edge.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dfs': 'Colours white/gray/black (gray = the current recursion path), discovery and finish times, the white-path theorem, edge classes (tree, back, forward, cross), and the fact that an undirected DFS has only tree and back edges. Also the iterative DFS with a stack of (vertex, next neighbour index).',
    'bfs': 'BFS with a parent map, and the habit of building adjacency lists with every vertex present. Kahn\'s method below is a queue loop of the same shape.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A spreadsheet refuses a formula when cell A1 depends on B1, B1 on C1 and C1 on A1: there is no order in which to compute them. A build tool refuses a project whose modules import each other in a circle; a deadlock detector looks for threads each waiting on the next. All of these are the same question: **does this graph contain a cycle?** And if it does, which one, so that someone can break it?' },
    { t: 'p', text: 'The answer depends on whether edges have directions. In an undirected graph, meeting an already-visited vertex by a new route is enough to prove a cycle. In a directed graph it is not: two arrows into the same vertex make a diamond, not a loop. This chapter proves exactly what to look for in each case, using the DFS machinery of the previous chapter, and shows the tempting shortcuts that fail.' },
    { t: 'predict', prompt: 'Directed graph: A → B, A → C, C → B. A DFS from A that reports a cycle whenever it meets an already-visited vertex: does it report one, and is there one?', accept: ['yes, no', 'yes no', 'reports one, no cycle', 'yes; no', 'yes and no'], placeholder: 'reports? / exists?', explain: 'It visits A, B, then C, and from C meets B, already visited: it **reports a cycle**, but there is **none**: no path returns from B to A or C. B was finished (black), not on the current path. Directed cycle detection must ask whether the vertex is **on the current path** (gray).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'undirected', title: 'Undirected graphs: the parent check', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **cycle** in an undirected graph is a closed walk $v₀, v₁, …, vₖ = v₀$ with $k ≥ 3$ distinct vertices and no edge used twice (in a multigraph, $k = 2$ with two different parallel edges also counts, and a self-loop is a cycle of length 1). Walking back along the edge you just came in on does not make a cycle, which is the whole subtlety.' },
        { t: 'p', text: 'Run DFS (or BFS) and remember each vertex\'s **parent**. When the search, at $u$, sees a neighbour $v$ that is already visited and is **not** $u$\'s parent, report a cycle. Every undirected edge is examined from both ends, so the edge to the parent is always seen again from the child, and it must be skipped (listing 1).' },
        { t: 'figure', diagram: UCYC(['0', '1', '2']), caption: 'Triangle 0–1–2 with a tail 2–3. DFS from 0: 0, 1, 2; at 2 the neighbour 0 is visited and is not 2\'s parent (1): cycle 0–1–2.' },
        { t: 'callout', tone: 'proof', title: 'Undirected: a cycle exists iff the search meets a visited non-parent', blocks: [
          { t: 'p', text: '**Count first.** In each connected component with $k$ vertices, the search tree uses $k − 1$ edges (each vertex but the root is discovered along exactly one edge). A connected graph with exactly $k − 1$ edges is a tree, which has no cycle; one with more edges has a cycle (add any non-tree edge ${u, v}$ to the tree: the tree path from $u$ to $v$ plus that edge is a cycle). So **a graph has a cycle iff $E > V − C$**, where $C$ is the number of components; equivalently, iff some edge is not a tree edge. This holds for multigraphs too.' },
          { t: 'p', text: '**The check fires exactly when a non-tree edge exists** (simple graph). If it fires at $u$ on neighbour $v$, the edge is not $u$\'s tree edge to its parent (that is skipped), and it is not the tree edge that discovers $v$ from $u$ (then $v$ would have been unvisited at that moment, and a simple graph lists the edge only once in $u$\'s list): a non-tree edge. Conversely, take a non-tree edge ${u, v}$ and let $u$ be the end whose neighbours are scanned **later**. When $u$ scans, $v$ has already been scanned, so it is visited; it is not $u$\'s parent, since the edge is not a tree edge. So the check fires (here, or earlier on another edge). ∎' },
        ] },
        { t: 'p', text: '**Cost:** one DFS or BFS, $O(V + E)$ with adjacency lists. It can stop at the first cycle. The count test needs the components too, so it costs the same, but it only says *whether*; the search can also say *where* (the tree path plus the closing edge).' },
      ],
    },
    {
      id: 'multi', title: 'The multi-edge caveat', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two parallel edges between $u$ and $v$ form a cycle of length 2 in a multigraph. Skipping "the parent" **by vertex** skips both copies at the child: $v$ sees $u$ twice and ignores it twice. The check still works in plain DFS or BFS, but only because the **parent** examines the second copy and finds $v$ already visited (on 20,000 random small multigraphs with self-loops and parallel edges, the vertex check agreed with the count test every time). It breaks in three common situations:' },
        { t: 'list', items: [
          '**Neighbour sets.** Building `adj[u]` as a `set` to remove duplicates deletes the second copy: the 2-cycle disappears (listing 2).',
          '**Per-edge decisions at the child.** Algorithms that judge each edge from the child\'s side, like the low-link values in [Bridges and Articulation Points](#bridges-articulation), treat the doubled edge as a single tree edge and wrongly call it a bridge.',
          '**The opposite intent.** If the input lists the same edge twice but means a simple graph (a duplicated record), the vertex check reports a cycle that is not intended. Deduplicate first, deliberately.',
        ] },
        { t: 'p', text: 'The principled fix is to skip the **edge** you came in on, not the vertex: store `(neighbour, edge_id)` in the adjacency lists and skip only the id you arrived by. Then the second parallel copy is a different edge to a visited vertex: a cycle, found from either side (coding exercise 1). Self-loops need no special case: the vertex is already visited and the loop is not the incoming edge.' },
      ],
    },
    {
      id: 'directed-fail', title: 'Directed graphs: why visited is not enough', label: 'essential',
      blocks: [
        { t: 'p', text: 'A directed cycle is $v₀ → v₁ → … → vₖ = v₀$ with $k ≥ 1$ (a self-loop is $k = 1$, and $a → b → a$ is a genuine cycle of length 2). Both undirected shortcuts fail:' },
        { t: 'callout', tone: 'counterexample', title: 'A visited set alone reports false cycles', blocks: [
          { t: 'p', text: 'A → B, A → C, C → B is acyclic. DFS from A visits B (which finishes), then C, and from C finds B visited. A "visited means cycle" test reports a cycle. B is reachable twice, by two different paths, which is a diamond, not a loop. The same happens when a later DFS root reaches a vertex finished by an earlier root. Measured on random DAGs with 10 vertices: the visited-set test reported a cycle in 1,000 of 1,000 DAGs with 9 edges, 984 with 5 edges and 889 with 3 edges. It is not occasionally wrong; it is almost always wrong.' },
        ] },
        { t: 'figure', diagram: DAG3(['B']), caption: 'A DAG in which B is reached twice. Meeting B again from C is a cross edge (B is black), not a cycle.' },
        { t: 'callout', tone: 'counterexample', title: 'The undirected parent check misses directed 2-cycles', blocks: [
          { t: 'p', text: 'a → b, b → a. From b, the neighbour a is visited and is b\'s parent, so the undirected rule skips it and reports no cycle. In a directed graph the edge b → a is a different edge from a → b, and the two form a cycle. Listing 3 runs both wrong tests against the right one.' },
        ] },
        { t: 'p', text: 'In DFS terms ([Depth-First Search](#dfs)): meeting a **black** vertex is a forward or cross edge, harmless; meeting a **gray** vertex is a back edge, a cycle. A visited set merges gray and black, so it cannot tell them apart.' },
      ],
    },
    {
      id: 'colors', title: 'Three colours: cycle iff back edge', label: 'essential',
      blocks: [
        { t: 'p', text: 'DFS with three states per vertex: **white** (unvisited), **gray** (its call is active: it is on the current path), **black** (finished: everything reachable from it has been explored). Report a cycle when an edge $u → v$ reaches a **gray** $v$ (listing 4). A white $v$ is explored; a black $v$ is skipped.' },
        { t: 'callout', tone: 'proof', title: 'A directed graph has a cycle iff DFS finds a back edge', blocks: [
          { t: 'p', text: '**(⇐)** A back edge $u → v$ goes to a gray $v$, an ancestor of $u$ in the DFS tree (or $u$ itself). The tree path $v ⇝ u$ followed by $u → v$ is a cycle.' },
          { t: 'p', text: '**(⇒)** Let a cycle exist, and let $v$ be the first of its vertices that DFS discovers. Let $u$ be $v$\'s predecessor on the cycle ($u → v$). At time $d[v]$ every other cycle vertex is white, so the cycle path from $v$ to $u$ is a white path, and by the white-path theorem $u$ becomes a descendant of $v$. So $u$ is explored while $v$ is still gray, and when $u$ examines $u → v$, $v$ is gray: a back edge. ∎' },
        ] },
        { t: 'p', text: 'The proof does not depend on where DFS starts or on neighbour order: whichever cycle vertex is found first, the back edge appears. It also shows why black is safe to skip: a black vertex has finished, so everything reachable from it has been explored without finding a path back to anything gray at that time, and it is not on the current path now.' },
        { t: 'h', text: 'Recovering the cycle' },
        { t: 'p', text: 'Keep `parent[v]` for tree edges. At the back edge $u → v$, walk `parent` from $u$ up to $v$ and reverse: that is the cycle $v → … → u → v$. In the iterative version the stack itself holds the gray path, so the cycle is the stack from $v$\'s position to the top (mastery challenge).' },
        { t: 'figure', diagram: DCYC(['b', 'c', 'd']), caption: 'DFS from a: a, b, c, d are gray when d → b is examined; b is gray, so d → b is a back edge, and the cycle is b → c → d → b. The edge a → d, examined later, meets a black d: no cycle.' },
        { t: 'p', text: '**Cost:** $O(V + E)$ with adjacency lists, $O(V²)$ with a matrix (each vertex scans a full row), and the same depth caveat as any DFS: use the iterative form for graphs that can contain paths longer than about 1,000 vertices.' },
      ],
    },
    {
      id: 'kahn', title: 'Kahn\'s method: peel off vertices with no incoming edges', label: 'essential',
      blocks: [
        { t: 'p', text: 'A vertex with in-degree 0 cannot lie on a cycle (nothing enters it). Remove it and its out-edges, lowering the in-degrees of its successors; repeat with any vertex whose in-degree becomes 0. A queue of in-degree-0 vertices makes this $O(V + E)$ (listing 5). **If every vertex gets removed, the graph is acyclic; otherwise the leftover vertices contain a cycle.**' },
        { t: 'callout', tone: 'proof', title: 'Why leftovers mean a cycle', blocks: [
          { t: 'p', text: 'Acyclic ⇒ all removed: every non-empty DAG has a vertex of in-degree 0 (follow edges backwards from any vertex; without a cycle the walk cannot repeat a vertex, so it stops at a vertex with no incoming edge), and removing vertices keeps the graph acyclic. Conversely, if the loop stops with vertices left, each leftover vertex has in-degree $≥ 1$ **from leftover vertices** (removed ones no longer count). Walk backwards from a leftover vertex along incoming edges: it never gets stuck, and among finitely many vertices it must repeat one: a cycle. ∎' },
        ] },
        { t: 'p', text: 'The removal order is a topological order, which is the subject of [Topological Sort](#topological-sort). For pure detection, three colours and Kahn are equally fast; Kahn needs no recursion and no stack, while DFS can return the cycle itself directly.' },
      ],
    },
    {
      id: 'special', title: 'Functional graphs, grids and other forms', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Functional graphs** (every vertex has at most one out-edge, $x → f(x)$): follow the edges from each unvisited vertex and stamp vertices with the time of the current walk. Reaching a vertex stamped **in this walk** closes a cycle whose length is the difference of times; reaching one stamped in an earlier walk means this walk merges into explored territory. Every vertex is stamped once: $O(n)$ (practice problem 5). For a single sequence, Floyd\'s algorithm in [Fast and Slow Pointers](#fast-slow-pointers) finds the cycle in $O(1)$ extra memory.',
          '**Grids:** cells with the same letter, joined to equal 4-neighbours, form an undirected simple graph; use the parent check with the parent cell. A grid graph has no triangles, so every cycle found has length at least 4 (practice problem 4).',
          '**Trees plus one edge:** a connected graph with $V$ edges has exactly one cycle. Repeatedly deleting vertices of degree 1 (an undirected Kahn) leaves exactly the cycle (the interview problem).',
          '**Edge by edge:** when edges arrive one at a time, an undirected edge closes a cycle iff its endpoints are already connected. [Union-Find (Disjoint Set Union)](#union-find) answers that in near-constant time per edge; rerunning DFS per edge would cost $O(V + E)$ each.',
          '**Weighted cycles:** detecting a **negative** cycle (a cycle whose total weight is below 0) is a shortest-path question, answered by Bellman–Ford ([Bellman-Ford](#bellman-ford)).',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: UCYC(['0', '1', '2']), caption: 'Undirected: from 2, the visited neighbour 0 is not 2\'s parent, so 0–1–2 is a cycle. The edge 2–3 is a tree edge. Static figures; the graph-search visualizer is planned for Stage 4.' },
    { diagram: DAG3(['B']), caption: 'Directed and acyclic: B is reached from A and from C. A visited set calls this a cycle; colours see that B is black (finished), so C → B is a cross edge.' },
    { diagram: S(['a', 'b', 'c', 'd']), caption: 'The gray path (the DFS stack) when d → b is examined in the directed example. b is on it, so the cycle is the stack from b to the top: b, c, d.' },
  ],

  // F — code
  code: [
    {
      id: 'undirected', title: 'Undirected cycle check with the parent',
      code: `def has_cycle_undirected(adj):
    """adj: an undirected graph as a dict of neighbour lists (each edge listed at both ends)."""
    seen = set()
    for root in adj:
        if root in seen:
            continue
        seen.add(root)
        stack = [(root, None)]           # vertex, the vertex it was reached from
        while stack:
            u, parent = stack.pop()
            for v in adj[u]:
                if v == parent:
                    continue             # the edge we came in on
                if v in seen:
                    return True          # reached again by a different edge
                seen.add(v)
                stack.append((v, u))
    return False

triangle_with_tail = {0: [1, 2], 1: [0, 2], 2: [1, 0, 3], 3: [2]}
tree = {0: [1], 1: [0, 2, 3], 2: [1], 3: [1]}
print(has_cycle_undirected(triangle_with_tail))   # True
print(has_cycle_undirected(tree))                 # False`,
      walkthrough: [
        { lines: [4, 7], text: 'Every component gets its own search: a cycle may live in any of them.' },
        { lines: [11, 13], text: 'Each undirected edge appears in both lists, so the child always sees its parent again. That one edge is skipped.' },
        { lines: [14, 15], text: 'Any other visited neighbour means the edge is not a tree edge, and a non-tree edge closes a cycle with the tree path.' },
      ],
      tests: [
        { input: 'has_cycle_undirected({})', expected: 'False' },
        { input: 'has_cycle_undirected({0: []})', expected: 'False' },
        { input: 'has_cycle_undirected({0: [0]})', expected: 'True' },
        { input: 'has_cycle_undirected({0: [1], 1: [0], 2: [3, 4], 3: [2, 4], 4: [2, 3]})', expected: 'True' },
      ],
    },
    {
      id: 'multigraph', title: 'Parallel edges: neighbour sets lose a 2-cycle; edge ids do not',
      code: `def build(n, edges, as_sets=False):
    adj = [set() if as_sets else [] for _ in range(n)]
    for a, b in edges:
        (adj[a].add if as_sets else adj[a].append)(b)
        (adj[b].add if as_sets else adj[b].append)(a)
    return adj

def has_cycle_parent_vertex(adj):
    seen = set()
    for root in range(len(adj)):
        if root in seen:
            continue
        seen.add(root)
        stack = [(root, None)]
        while stack:
            u, parent = stack.pop()
            for v in adj[u]:
                if v == parent:
                    continue
                if v in seen:
                    return True
                seen.add(v)
                stack.append((v, u))
    return False

def has_cycle_edge_id(n, edges):
    adj = [[] for _ in range(n)]
    for i, (a, b) in enumerate(edges):
        adj[a].append((b, i))
        adj[b].append((a, i))
    seen = set()
    for root in range(n):
        if root in seen:
            continue
        seen.add(root)
        stack = [(root, -1)]                 # vertex, id of the edge it was reached by
        while stack:
            u, came_by = stack.pop()
            for v, i in adj[u]:
                if i == came_by:
                    continue                 # skip that one edge, not the whole vertex
                if v in seen:
                    return True
                seen.add(v)
                stack.append((v, i))
    return False

double = [(0, 1), (0, 1)]                           # two parallel edges: a 2-cycle
print(has_cycle_parent_vertex(build(2, double)))                 # True
print(has_cycle_parent_vertex(build(2, double, as_sets=True)))   # False
print(has_cycle_edge_id(2, double))                              # True
print(has_cycle_edge_id(3, [(0, 1), (1, 2)]))                    # False`,
      walkthrough: [
        { lines: [1, 6], text: 'With sets, the second copy of 0–1 is silently dropped.' },
        { lines: [8, 24], text: 'The vertex check on lists still finds the 2-cycle, but only from the parent\'s side: vertex 0 sees 1 a second time. Vertex 1 skips both copies of 0.' },
        { lines: [26, 45], text: 'Skipping by edge id skips exactly the incoming edge, so any other edge to a visited vertex, parallel or not, is a cycle, whichever end examines it.' },
      ],
      tests: [
        { input: 'has_cycle_edge_id(1, [(0, 0)])', expected: 'True' },
        { input: 'has_cycle_edge_id(4, [(0, 1), (2, 3), (3, 2)])', expected: 'True' },
        { input: 'has_cycle_edge_id(4, [(0, 1), (1, 2), (2, 3)])', expected: 'False' },
      ],
    },
    {
      id: 'directed-wrong', title: 'Two wrong directed tests and the right one',
      code: `def visited_only(adj):
    """WRONG: reports a cycle whenever it meets any visited vertex."""
    visited = set()
    def go(u):
        visited.add(u)
        for v in adj[u]:
            if v in visited or go(v):
                return True
        return False
    return any(go(u) for u in adj if u not in visited)

def parent_check(adj):
    """WRONG for directed graphs: the undirected rule."""
    visited = set()
    def go(u, parent):
        visited.add(u)
        for v in adj[u]:
            if v == parent:
                continue
            if v in visited or go(v, u):
                return True
        return False
    return any(go(u, None) for u in adj if u not in visited)

WHITE, GRAY, BLACK = 0, 1, 2

def three_colours(adj):
    color = {u: WHITE for u in adj}
    def go(u):
        color[u] = GRAY
        for v in adj[u]:
            if color[v] == GRAY or (color[v] == WHITE and go(v)):
                return True
        color[u] = BLACK
        return False
    return any(color[u] == WHITE and go(u) for u in adj)

diamond = {'A': ['B', 'C'], 'B': [], 'C': ['B']}    # acyclic
two_cycle = {'a': ['b'], 'b': ['a']}                # a -> b -> a
for g in (diamond, two_cycle):
    print(visited_only(g), parent_check(g), three_colours(g))
# True True False
# True False True`,
      walkthrough: [
        { lines: [1, 10], text: 'Cannot tell "on my current path" from "finished earlier": the diamond\'s B is reached twice and called a cycle.' },
        { lines: [12, 23], text: 'Skipping the parent is right only when each edge is listed in both directions. Here b → a is a separate edge, and skipping it hides the cycle.' },
        { lines: [25, 36], text: 'Gray is exactly "on the current path". Only an edge back to a gray vertex closes a cycle.' },
      ],
      tests: [
        { input: 'three_colours({1: [1]})', expected: 'True' },
        { input: 'three_colours({1: [2], 2: [3], 3: []})', expected: 'False' },
        { input: 'visited_only({1: [2], 2: [3], 3: []})', expected: 'False' },
      ],
    },
    {
      id: 'find-cycle', title: 'Three colours that return the cycle',
      code: `WHITE, GRAY, BLACK = 0, 1, 2

def find_cycle(adj):
    """A directed cycle as a list [v, ..., u] (u -> v closes it), or None."""
    color = {u: WHITE for u in adj}
    parent = {}
    def go(u):
        color[u] = GRAY
        for v in adj[u]:
            if color[v] == GRAY:              # back edge u -> v
                cycle = [u]
                while cycle[-1] != v:
                    cycle.append(parent[cycle[-1]])
                return cycle[::-1]
            if color[v] == WHITE:
                parent[v] = u
                found = go(v)
                if found:
                    return found
        color[u] = BLACK
        return None
    for u in adj:
        if color[u] == WHITE:
            found = go(u)
            if found:
                return found
    return None

g = {'a': ['b', 'd'], 'b': ['c'], 'c': ['d'], 'd': ['b']}
print(find_cycle(g))                            # ['b', 'c', 'd']
print(find_cycle({1: [2], 2: [], 3: [2]}))      # None`,
      walkthrough: [
        { lines: [10, 14], text: 'At the back edge, $v$ is an ancestor of $u$: climb parents from $u$ until $v$, then reverse to read the cycle forwards.' },
        { lines: [15, 19], text: 'Tree edges record the parent and recurse; a cycle found deeper is passed straight up.' },
        { lines: [20, 21], text: 'Finished without finding a gray vertex: black, never looked at again.' },
      ],
      tests: [
        { input: 'find_cycle({0: [0]})', expected: '[0]' },
        { input: 'find_cycle({0: [1], 1: [2], 2: [0]})', expected: '[0, 1, 2]' },
        { input: 'find_cycle({0: [1, 2], 1: [], 2: [1]})', expected: 'None' },
      ],
    },
    {
      id: 'kahn', title: 'Kahn\'s method: remove in-degree-0 vertices',
      code: `from collections import deque

def has_cycle_kahn(adj):
    indeg = {u: 0 for u in adj}
    for u in adj:
        for v in adj[u]:
            indeg[v] += 1
    q = deque(u for u in adj if indeg[u] == 0)
    removed = 0
    while q:
        u = q.popleft()
        removed += 1
        for v in adj[u]:                  # delete u's out-edges
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return removed < len(adj)             # leftovers lie on or behind a cycle

print(has_cycle_kahn({'A': ['B', 'C'], 'B': [], 'C': ['B']}))                 # False
print(has_cycle_kahn({'a': ['b', 'd'], 'b': ['c'], 'c': ['d'], 'd': ['b']}))  # True`,
      walkthrough: [
        { lines: [4, 8], text: 'In-degrees in $O(V + E)$; every vertex with nothing entering it can be removed at once.' },
        { lines: [10, 16], text: 'Each removal lowers its successors\' in-degrees; each edge is processed once.' },
        { lines: [17, 20], text: 'In the second graph, a is removed, then nothing else: b, c, d each still have an incoming edge from the cycle.' },
      ],
      tests: [
        { input: 'has_cycle_kahn({})', expected: 'False' },
        { input: 'has_cycle_kahn({1: [1]})', expected: 'True' },
        { input: 'has_cycle_kahn({1: [2, 2], 2: []})', expected: 'False' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'undirected, parent check (DFS or BFS)', best: '$O(1)$ (cycle at once)', average: '$O(V + E)$', worst: '$O(V + E)$', space: '$O(V)$', why: 'One search; each vertex once, each list scanned once; it stops at the first cycle.' },
      { operation: 'undirected, count test $E > V − C$', worst: '$O(V + E)$', space: '$O(V)$', why: 'Counting components needs one search anyway.' },
      { operation: 'directed, three colours', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each vertex turns gray and black once; each edge examined once.' },
      { operation: 'directed, Kahn', worst: '$O(V + E)$', space: '$O(V)$', why: 'In-degrees in one pass; each vertex dequeued once, each edge decremented once.' },
      { operation: 'any of them on an adjacency matrix', worst: '$O(V²)$', space: '$O(V)$', why: 'Listing neighbours costs a full row.' },
      { operation: 'functional graph walk', worst: '$O(n)$', space: '$O(n)$', why: 'Every vertex is stamped once; each walk stops at the first stamped vertex.' },
      { operation: 'per-edge rerun of DFS', worst: '$O(E · (V + E))$', space: '$O(V + E)$', why: 'What union-find avoids when edges arrive one at a time.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** All the correct methods are linear, so the choice is about what else you need: the cycle itself (DFS), an order of the vertices (Kahn), no recursion (Kahn or iterative DFS), or online edge insertions (union-find). The wrong methods are not slower, just wrong: the visited-set test flagged 1,000 of 1,000 random 10-vertex DAGs with 9 edges.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Undirected: the triangle with a tail', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on 0: [1, 2], 1: [0, 2], 2: [1, 0, 3], 3: [2].' }],
      steps: [
        { text: 'Root 0, parent None. Neighbours 1 and 2 are new: mark both, push (1, 0) and (2, 0).', state: S(['(1, 0)', '(2, 0)']) },
        { text: 'Pop (2, 0). Neighbour 1: visited, and 1 is not 2\'s parent (0). Cycle found: the edge 2–1 is not a tree edge.', state: UCYC(['0', '1', '2']) },
        { text: 'The cycle is the tree paths to the two ends plus the edge: 1 was discovered from 0, 2 from 0, so 0–1, 1–2, 2–0.' },
        { text: 'Remove the edge 1–2 and the graph is a tree (4 vertices, 3 edges, connected): $E = V − C = 3$, no cycle, and the check never fires.' },
      ],
      takeaway: 'In an undirected graph, any visited neighbour other than the parent proves a cycle.',
    },
    {
      title: 'Directed: the diamond is not a cycle', level: 'easy',
      problem: [{ t: 'p', text: 'Compare a visited set with three colours on A → B, A → C, C → B.' }],
      steps: [
        { text: 'A gray. A → B: B white, explore; B has no edges, B black.', state: S(['A']) },
        { text: 'A → C: C white, explore; C gray. C → B: B is **black**.', state: S(['A', 'C']) },
        { text: 'Visited set: B is visited, "cycle". Colours: B is black, finished, not on the path A, C: a cross edge, no cycle.', state: DAG3(['B']) },
        { text: 'C and A finish black. No gray vertex was ever met: acyclic. The theorem says that settles it.' },
      ],
      takeaway: 'Only gray (on the current path) means a cycle; black means "reached before by another route".',
    },
    {
      title: 'Directed: finding and extracting a cycle', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 4 on a: [b, d], b: [c], c: [d], d: [b].' }],
      steps: [
        { text: 'a gray; a → b tree (parent[b] = a); b gray; b → c tree; c gray; c → d tree; d gray.', state: S(['a', 'b', 'c', 'd']) },
        { text: 'd → b: b is **gray**: a back edge. Climb parents from d: d, c, b. Reverse: **[b, c, d]**, and d → b closes it.', state: DCYC(['b', 'c', 'd']) },
        { text: 'Had DFS started at c instead, the first cycle vertex found would be c, and the back edge b → c: the white-path theorem guarantees some back edge whichever vertex is found first.' },
        { text: 'Kahn on the same graph: in-degrees a 0, b 2, c 1, d 2. Remove a: b 1, d 1. Queue empty with 3 vertices left: a cycle, consistent.' },
      ],
      takeaway: 'The back edge plus the parent chain is the cycle; the stack at that moment holds it.',
    },
    {
      title: 'Longest cycle in a functional graph', level: 'hard',
      problem: [{ t: 'p', text: '`edges = [3, 3, 4, 2, 3]` (vertex $i$ points to `edges[i]`). Find the longest cycle with time stamps (practice problem 5).' }],
      steps: [
        { text: 'Walk from 0: stamp 0 at time 1, 3 at 2, 2 at 3, 4 at 4; next is 3, already stamped at 2, and 2 is within this walk (stamps $≥ 1$): a cycle of length $5 − 2 = 3$: 3 → 2 → 4 → 3.' },
        { text: 'Walk from 1: stamp 1 at 5; next is 3, stamped at 2, which is **before** this walk started (5): it merges into explored territory, no new cycle.' },
        { text: 'Vertices 2, 3, 4 are stamped; nothing else to start from. Answer **3**. Each vertex was stamped once: $O(n)$, against $O(n²)$ for walking $n$ steps from every vertex.' },
      ],
      takeaway: 'Stamp with a global clock; a repeat inside the current walk is a cycle, a repeat from an earlier walk is not.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Using "already visited" as the directed test', blocks: [
      { t: 'p', text: 'The diamond A → B, A → C, C → B is acyclic and fails it. Use three colours (gray = on the path) or Kahn.' },
    ] },
    { kind: 'mistake', title: 'Using the undirected parent rule on directed graphs', blocks: [
      { t: 'p', text: 'a → b → a is a cycle, and skipping the parent hides it. Directed edges are never "the same edge back".' },
    ] },
    { kind: 'mistake', title: 'Forgetting to blacken (or unmark) on the way out', blocks: [
      { t: 'p', text: 'A "path" set that is never cleared after a call returns turns into a visited set, and the diamond again looks cyclic. Either colour black at finish or remove the vertex from the on-path set when its call returns.' },
    ] },
    { kind: 'edge-case', title: 'Parallel edges and self-loops', blocks: [
      { t: 'p', text: 'Decide what they mean before coding. A self-loop is a cycle (length 1); two parallel undirected edges are a cycle (length 2) in a multigraph, but a duplicated record in a simple-graph problem. Neighbour sets delete parallel edges; edge ids keep them.' },
    ] },
    { kind: 'edge-case', title: 'Edges to test', blocks: [
      { t: 'list', items: [
        'Empty graph and a single vertex (no cycle).',
        'A cycle in a component other than the first (search from every root).',
        'Directed: a DAG with many shared descendants (diamonds); a cycle reachable only from a later root.',
        'A very long path or cycle ($10⁵$ vertices): recursion depth.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not stating the graph\'s kind', blocks: [
      { t: 'p', text: 'Say first whether the graph is directed, whether parallel edges or self-loops can occur, and whether you must return the cycle or only report one. "Prerequisites" problems are directed; "connections", "roads" and "friendships" are usually undirected. The algorithm follows from those three answers.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dfs', note: 'Three-colour DFS for directed cycles; parent check for undirected ones ([Depth-First Search](#dfs)).' },
    { pattern: 'topological-sort', note: 'A directed graph has a topological order iff it is acyclic; Kahn\'s method detects the cycle as leftover vertices ([Topological Sort](#topological-sort)).' },
    { pattern: 'union-find', note: 'Undirected cycles edge by edge: an edge closes a cycle iff its endpoints are already connected ([Union-Find (Disjoint Set Union)](#union-find)).' },
    { pattern: 'fast-slow', note: 'One sequence $x → f(x)$: Floyd finds the cycle in $O(1)$ memory ([Fast and Slow Pointers](#fast-slow-pointers)).' },
    { pattern: 'matrix-traversal', note: 'Cycles of equal cells in a grid: the parent check with the parent cell ([Grids and Matrices](#matrices)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'cycle-detection/undirected-has-cycle', title: 'Does an undirected graph have a cycle?', level: 'beginner', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'An undirected **simple** graph (no self-loops, no parallel edges) has vertices $0 … n − 1$ and edge list `edges`. Return `True` if it contains a cycle.' }],
      examples: [
        { input: 'n = 4, edges = [[0, 1], [1, 2], [2, 0], [2, 3]]', output: 'True' },
        { input: 'n = 4, edges = [[0, 1], [1, 2], [1, 3]]', output: 'False' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ len(edges) ≤ 10⁵$'],
      hints: [
        'An edge lies on a cycle iff its endpoints are still connected after removing it.',
        'Faster: one search with parents. A visited neighbour that is not the parent closes a cycle.',
        'Use an explicit stack, and search from every unvisited vertex.',
      ],
      bruteForce: {
        idea: 'For each edge, remove it and test whether its endpoints are still connected.',
        code: `def has_cycle(n, edges):
    for skip in range(len(edges)):
        adj = [[] for _ in range(n)]
        for i, (a, b) in enumerate(edges):
            if i != skip:
                adj[a].append(b)
                adj[b].append(a)
        a, b = edges[skip]
        seen, stack = {a}, [a]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if b in seen:
            return True
    return False`,
        time: '$O(E · (V + E))$', space: '$O(V + E)$',
      },
      optimized: {
        idea: 'One search per component with parent tracking.',
        code: `def has_cycle(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * n
    for root in range(n):
        if seen[root]:
            continue
        seen[root] = True
        stack = [(root, -1)]
        while stack:
            u, parent = stack.pop()
            for v in adj[u]:
                if v == parent:
                    continue
                if seen[v]:
                    return True
                seen[v] = True
                stack.append((v, u))
    return False`,
        time: '$O(V + E)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Brute force:** an edge ${a, b}$ is on a cycle iff another path joins $a$ and $b$, iff they stay connected without it; a graph has a cycle iff some edge is on one. **Search:** in a simple graph the check fires exactly on non-tree edges (section D), and a non-tree edge exists iff $E > V − C$, iff there is a cycle.' },
      ],
      tests: [
        { input: 'has_cycle(4, [[0, 1], [1, 2], [2, 0], [2, 3]])', expected: 'True' },
        { input: 'has_cycle(4, [[0, 1], [1, 2], [1, 3]])', expected: 'False' },
        { input: 'has_cycle(1, [])', expected: 'False' },
        { input: 'has_cycle(6, [[0, 1], [2, 3], [3, 4], [4, 5], [5, 2]])', expected: 'True' },
      ],
    },
    {
      id: 'cycle-detection/course-schedule', title: 'Course schedule: can every course be taken?', level: 'easy', patterns: ['dfs', 'topological-sort'],
      statement: [{ t: 'p', text: 'There are `num_courses` courses $0 … n − 1$. `prerequisites[i] = [a, b]` means $b$ must be taken before $a$. Return `True` if all courses can be finished.' }],
      examples: [
        { input: 'num_courses = 2, prerequisites = [[1, 0]]', output: 'True' },
        { input: 'num_courses = 2, prerequisites = [[1, 0], [0, 1]]', output: 'False', explanation: 'Each requires the other.' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$0 ≤ len(prerequisites) ≤ 5000$', 'pairs are distinct'],
      hints: [
        'Draw an edge $b → a$ for each prerequisite. When is no order possible?',
        'Exactly when the directed graph has a cycle. A visited set is not enough: use colours.',
        'Iterate to avoid the recursion limit: a stack of [vertex, next neighbour index], gray while on the stack.',
      ],
      bruteForce: {
        idea: 'A vertex lies on a cycle iff it can reach itself: search from each vertex\'s successors.',
        code: `def can_finish(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    for a, b in prerequisites:
        adj[b].append(a)
    for s in range(num_courses):
        seen, stack = set(adj[s]), list(adj[s])
        while stack:
            u = stack.pop()
            if u == s:
                return False
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
    return True`,
        time: '$O(V · (V + E))$', space: '$O(V + E)$',
      },
      optimized: {
        idea: 'Iterative three-colour DFS; a gray neighbour is a cycle.',
        code: `def can_finish(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    for a, b in prerequisites:
        adj[b].append(a)
    WHITE, GRAY, BLACK = 0, 1, 2
    color = [WHITE] * num_courses
    for root in range(num_courses):
        if color[root] != WHITE:
            continue
        color[root] = GRAY
        stack = [[root, 0]]
        while stack:
            top = stack[-1]
            u, i = top
            if i == len(adj[u]):
                color[u] = BLACK
                stack.pop()
                continue
            top[1] += 1
            v = adj[u][i]
            if color[v] == GRAY:
                return False             # back edge: a cycle of prerequisites
            if color[v] == WHITE:
                color[v] = GRAY
                stack.append([v, 0])
    return True`,
        time: '$O(V + E)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'An order taking every course after its prerequisites exists iff the graph is acyclic: a cycle forces each of its courses to come before itself, and an acyclic graph has a topological order (Kahn\'s argument). The stack simulates the recursive DFS, holding exactly the gray vertices, so a gray neighbour is a back edge, and by the theorem a back edge exists iff there is a cycle.' },
      ],
      tests: [
        { input: 'can_finish(2, [[1, 0]])', expected: 'True' },
        { input: 'can_finish(2, [[1, 0], [0, 1]])', expected: 'False' },
        { input: 'can_finish(3, [[1, 0], [2, 0], [2, 1]])', expected: 'True' },
        { input: 'can_finish(1, [[0, 0]])', expected: 'False' },
        { input: 'can_finish(4, [[1, 0], [2, 1], [3, 2], [1, 3]])', expected: 'False' },
      ],
    },
    {
      id: 'cycle-detection/eventual-safe-states', title: 'Find eventual safe states', level: 'medium', patterns: ['dfs'],
      statement: [{ t: 'p', text: '`graph[i]` lists the out-neighbours of vertex $i$ in a directed graph. A vertex is **safe** if every path starting from it ends at a vertex with no out-edges, that is, if no cycle is reachable from it. Return all safe vertices in increasing order.' }],
      examples: [
        { input: '[[1, 2], [2, 3], [5], [0], [5], [], []]', output: '[2, 4, 5, 6]' },
        { input: '[[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []]', output: '[4]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', 'total edges $≤ 4 × 10⁴$'],
      hints: [
        'A vertex is unsafe iff it can reach a vertex that lies on a cycle (or lies on one itself).',
        'Three colours again: a vertex that finishes black never reached a gray vertex, so it is safe.',
        'If DFS from $u$ meets a gray vertex, leave $u$ gray for good: gray then means "unsafe", and later searches that reach it stop immediately.',
      ],
      bruteForce: {
        idea: 'Find the vertices that can reach themselves; a vertex is unsafe iff it reaches one of them.',
        code: `def eventual_safe_nodes(graph):
    n = len(graph)
    def reach(starts):
        seen, stack = set(starts), list(starts)
        while stack:
            u = stack.pop()
            for v in graph[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        return seen
    on_cycle = {w for w in range(n) if w in reach(graph[w])}
    return [u for u in range(n) if not (reach([u]) & on_cycle)]`,
        time: '$O(V · (V + E))$', space: '$O(V + E)$',
      },
      optimized: {
        idea: 'Three-colour DFS; vertices left gray are unsafe, black ones safe.',
        code: `import sys

def eventual_safe_nodes(graph):
    n = len(graph)
    sys.setrecursionlimit(max(1000, n + 100))
    WHITE, GRAY, BLACK = 0, 1, 2           # GRAY: on the path, or proved unsafe
    color = [WHITE] * n
    def safe(u):
        if color[u] != WHITE:
            return color[u] == BLACK
        color[u] = GRAY
        for v in graph[u]:
            if not safe(v):
                return False               # u stays gray: unsafe for good
        color[u] = BLACK
        return True
    return [u for u in range(n) if safe(u)]`,
        time: '$O(V + E)$', space: '$O(V)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Black means safe.** By induction on finish order: $u$ turns black only after `safe(v)` returned `True` for every out-neighbour, so every path from $u$ continues into safe vertices and must end. **Gray at the end means unsafe.** `safe(u)` returns `False` either on meeting a gray vertex currently on the path (a back edge: a cycle through it, reachable from $u$) or on meeting a vertex already proved unsafe; every vertex on the current path can reach that point, so all of them return `False` and stay gray. Each vertex leaves white once and scans its edges at most once: $O(V + E)$. The recursion is pure Python with a raised limit (see [Depth-First Search](#dfs) on CPython 3.12+); the iterative stack of the previous problem works as well.' },
      ],
      tests: [
        { input: 'eventual_safe_nodes([[1, 2], [2, 3], [5], [0], [5], [], []])', expected: '[2, 4, 5, 6]' },
        { input: 'eventual_safe_nodes([[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []])', expected: '[4]' },
        { input: 'eventual_safe_nodes([[]])', expected: '[0]' },
        { input: 'eventual_safe_nodes([[0]])', expected: '[]' },
        { input: 'eventual_safe_nodes([[1], [2], []])', expected: '[0, 1, 2]' },
      ],
    },
    {
      id: 'cycle-detection/grid-cycle', title: 'Detect cycles in a grid of letters', level: 'medium', patterns: ['dfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'A grid of lowercase letters (rows as strings). A cycle is a path of length at least 4 that starts and ends at the same cell, moves up, down, left or right between cells with the **same letter**, and never steps straight back along the move it just made. Return `True` if any cycle exists.' }],
      examples: [
        { input: '["aaaa", "abba", "abba", "aaaa"]', output: 'True' },
        { input: '["abb", "bzb", "bba"]', output: 'False' },
      ],
      constraints: ['$1 ≤ R, C ≤ 500$'],
      hints: [
        'Cells are vertices; equal-letter neighbours are joined. "Never step back" means: a cycle in an undirected simple graph.',
        'A grid graph has no triangles, so any cycle has length at least 4: the length condition is automatic.',
        'Parent check with the parent cell, searching from every unvisited cell with an explicit stack.',
      ],
      bruteForce: {
        idea: 'For every equal-letter edge, remove it and test whether its two cells are still connected.',
        code: `def contains_cycle(grid):
    R, C = len(grid), len(grid[0])
    edges = [((r, c), (r + dr, c + dc)) for r in range(R) for c in range(C)
             for dr, dc in ((1, 0), (0, 1))
             if r + dr < R and c + dc < C and grid[r][c] == grid[r + dr][c + dc]]
    for a, b in edges:
        seen, stack = {a}, [a]
        while stack:
            r, c = stack.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                nxt = (nr, nc)
                if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == grid[r][c] \\
                        and nxt not in seen and {(r, c), nxt} != {a, b}:
                    seen.add(nxt)
                    stack.append(nxt)
        if b in seen:
            return True
    return False`,
        time: '$O((RC)²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Undirected parent check over equal-letter cells.',
        code: `def contains_cycle(grid):
    R, C = len(grid), len(grid[0])
    seen = [[False] * C for _ in range(R)]
    for sr in range(R):
        for sc in range(C):
            if seen[sr][sc]:
                continue
            seen[sr][sc] = True
            stack = [(sr, sc, -1, -1)]         # cell and its parent cell
            while stack:
                r, c, pr, pc = stack.pop()
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if not (0 <= nr < R and 0 <= nc < C) or grid[nr][nc] != grid[r][c]:
                        continue
                    if (nr, nc) == (pr, pc):
                        continue
                    if seen[nr][nc]:
                        return True
                    seen[nr][nc] = True
                    stack.append((nr, nc, r, c))
    return False`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The equal-letter grid graph is undirected and simple (two cells share at most one side), so the parent check fires iff some component has a non-tree edge, iff a cycle exists (section D). A cycle in a grid graph alternates row and column steps and cannot have length 3 (that would need an odd closed walk in a bipartite graph: colour cells by $(r + c) mod 2$), so every cycle has length $≥ 4$, as required. Each cell is pushed once: $O(RC)$.' },
      ],
      tests: [
        { input: 'contains_cycle(["aaaa", "abba", "abba", "aaaa"])', expected: 'True' },
        { input: 'contains_cycle(["abb", "bzb", "bba"])', expected: 'False' },
        { input: 'contains_cycle(["ccca", "cdcc", "ccec", "fccc"])', expected: 'True' },
        { input: 'contains_cycle(["a"])', expected: 'False' },
        { input: 'contains_cycle(["aa", "aa"])', expected: 'True' },
      ],
    },
    {
      id: 'cycle-detection/longest-cycle', title: 'Longest cycle in a functional graph', level: 'hard', patterns: ['dfs', 'fast-slow'],
      statement: [{ t: 'p', text: 'Vertex $i$ has at most one out-edge, to `edges[i]` (or none if `edges[i] == -1`). Return the length of the longest cycle, or $−1$ if there is none.' }],
      examples: [
        { input: '[3, 3, 4, 2, 3]', output: '3', explanation: '2 → 4 → 3 → 2.' },
        { input: '[2, -1, 3, 1]', output: '-1' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '`edges[i]` is $−1$ or in $[0, n)$, and `edges[i] != i`'],
      hints: [
        'From each vertex there is only one way to walk. A vertex is on a cycle iff walking from it returns to it.',
        'Walking $n$ steps from every vertex is $O(n²)$. Never walk through a vertex twice.',
        'Stamp each vertex with a global clock when first reached. A walk that hits a vertex stamped since the walk began has closed a cycle of length (now − stamp).',
      ],
      bruteForce: {
        idea: 'From each vertex walk up to $n$ steps; if it returns to itself, that is its cycle\'s length.',
        code: `def longest_cycle(edges):
    n = len(edges)
    best = -1
    for s in range(n):
        u, steps = edges[s], 1
        while u != -1 and u != s and steps <= n:
            u = edges[u]
            steps += 1
        if u == s:
            best = max(best, steps)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One walk from each unstamped vertex with global time stamps.',
        code: `def longest_cycle(edges):
    n = len(edges)
    stamp = [0] * n                 # 0 = never reached; otherwise the time of first arrival
    t = 1
    best = -1
    for s in range(n):
        if stamp[s]:
            continue
        start = t                   # stamps >= start belong to this walk
        u = s
        while u != -1 and not stamp[u]:
            stamp[u] = t
            t += 1
            u = edges[u]
        if u != -1 and stamp[u] >= start:
            best = max(best, t - stamp[u])    # a new cycle closed in this walk
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Brute force:** a walk from $s$ is a rho shape ([Fast and Slow Pointers](#fast-slow-pointers)); $s$ is on a cycle iff it returns to $s$, and then within at most $n$ steps. Every cycle contains some $s$, so the maximum over $s$ is the longest cycle. **Stamps:** a walk stops at $−1$ or at the first stamped vertex $u$. If $u$ was stamped in this walk, the walk has gone around from $u$ back to $u$, which visited $t − stamp[u]$ distinct vertices: a cycle of that length. If $u$ was stamped by an earlier walk, everything ahead of it was explored then, and any cycle there was already counted. Every cycle is counted exactly once, by the first walk to enter it. Each vertex is stamped once: $O(n)$.' },
      ],
      tests: [
        { input: 'longest_cycle([3, 3, 4, 2, 3])', expected: '3' },
        { input: 'longest_cycle([2, -1, 3, 1])', expected: '-1' },
        { input: 'longest_cycle([1, 0])', expected: '2' },
        { input: 'longest_cycle([1, 2, 0, 4, 5, 6, 3, -1])', expected: '4' },
        { input: 'longest_cycle([-1, -1])', expected: '-1' },
      ],
    },
    {
      id: 'cycle-detection/redundant-connection', title: 'Redundant connection', level: 'interview', patterns: ['dfs', 'union-find'],
      statement: [{ t: 'p', text: 'A tree on vertices $1 … n$ had one extra edge added, giving the $n$ edges in `edges`. Return an edge whose removal leaves a tree; if several qualify, return the one that occurs **last** in `edges`.' }],
      examples: [
        { input: '[[1, 2], [1, 3], [2, 3]]', output: '[2, 3]' },
        { input: '[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]', output: '[1, 4]' },
      ],
      constraints: ['$3 ≤ n ≤ 1000$', 'no repeated edges; the graph is connected'],
      hints: [
        'A connected graph with $n$ vertices and $n$ edges has exactly one cycle. Which edges can be removed to leave a tree?',
        'Exactly the edges of that cycle. Find the cycle, then pick its edge that appears last in the input.',
        'Find the cycle by repeatedly deleting vertices of degree 1: what is left is the cycle.',
      ],
      bruteForce: {
        idea: 'From the last edge backwards, remove it and check whether the rest is connected (then it is a tree).',
        code: `def find_redundant_connection(edges):
    n = len(edges)
    for skip in range(n - 1, -1, -1):
        adj = [[] for _ in range(n + 1)]
        for i, (a, b) in enumerate(edges):
            if i != skip:
                adj[a].append(b)
                adj[b].append(a)
        seen, stack = {1}, [1]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if len(seen) == n:               # n - 1 edges and connected: a tree
            return edges[skip]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Peel degree-1 vertices; the survivors are the cycle; return the last edge inside it.',
        code: `from collections import deque

def find_redundant_connection(edges):
    n = len(edges)
    adj = [[] for _ in range(n + 1)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    deg = [len(adj[v]) for v in range(n + 1)]
    on_cycle = [True] * (n + 1)
    q = deque(v for v in range(1, n + 1) if deg[v] == 1)
    while q:                             # leaves cannot be on the cycle
        u = q.popleft()
        on_cycle[u] = False
        for v in adj[u]:
            if on_cycle[v]:
                deg[v] -= 1
                if deg[v] == 1:
                    q.append(v)
    for a, b in reversed(edges):
        if on_cycle[a] and on_cycle[b]:
            return [a, b]`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Which edges qualify.** The graph is connected with $n$ edges on $n$ vertices, one more than a tree, so it has exactly one cycle (a second cycle would need a second extra edge). Removing an edge leaves $n − 1$ edges; the result is a tree iff it is still connected, iff the edge was on the cycle. **Peeling.** A vertex of degree 1 is on no cycle; removing it keeps the rest connected with one cycle. When no degree-1 vertex remains, every survivor has degree $≥ 2$, and a connected graph with as many edges as vertices and all degrees $≥ 2$ is exactly a cycle (degree sum $2E = 2V$ forces all degrees to be 2). An edge with both ends on the cycle is a cycle edge: any other such edge would be a chord, closing a second cycle. Scanning from the end returns the last one. Union-find gives a shorter solution, returning the first edge whose endpoints are already connected ([Union-Find (Disjoint Set Union)](#union-find)).' },
      ],
      tests: [
        { input: 'find_redundant_connection([[1, 2], [1, 3], [2, 3]])', expected: '[2, 3]' },
        { input: 'find_redundant_connection([[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]])', expected: '[1, 4]' },
        { input: 'find_redundant_connection([[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]])', expected: '[2, 5]' },
        { input: 'find_redundant_connection([[1, 4], [3, 4], [1, 3], [1, 2], [4, 5]])', expected: '[1, 3]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-visited', prompt: [{ t: 'p', text: 'Why does a visited set alone fail to detect directed cycles?' }], options: [
        { text: 'A visited vertex may be finished (black), reached again by another path, which is not a cycle', correct: true, why: 'The diamond A → B, A → C, C → B: B is met twice with no cycle.' },
        { text: 'It misses self-loops', correct: false, why: 'A self-loop meets a visited vertex (itself); the problem is false positives.' },
        { text: 'It is too slow', correct: false, why: 'It is linear; it is wrong, not slow.' },
        { text: 'It only fails on disconnected graphs', correct: false, why: 'The diamond is connected.' },
      ] },
      { type: 'truefalse', id: 'kc-parent', prompt: [{ t: 'p', text: 'In a directed graph, an edge to the DFS parent can safely be ignored, as in undirected graphs.' }], answer: false, why: 'a → b and b → a are different edges, and together a cycle. Only undirected edges are listed twice.' },
      { type: 'short', id: 'kc-count', prompt: [{ t: 'p', text: 'An undirected graph has 10 vertices, 3 connected components and 8 edges. How many edges would it have if it had no cycle?' }], accept: ['7'], why: 'A forest has $V − C = 7$ edges. With 8 there is at least one cycle.' },
      { type: 'mcq', id: 'kc-kahn', prompt: [{ t: 'p', text: 'Kahn\'s method ends with some vertices never removed. What does that mean?' }], options: [
        { text: 'The graph has a directed cycle', correct: true, why: 'Each leftover vertex still has an incoming edge from a leftover vertex; walking backwards must repeat a vertex.' },
        { text: 'The graph is disconnected', correct: false, why: 'A disconnected DAG is fully removed.' },
        { text: 'Those vertices are unreachable from the others', correct: false, why: 'They are the ones on or behind a cycle.' },
        { text: 'The queue was implemented wrongly', correct: false, why: 'It is the correct signal of a cycle.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-proof', prompt: [{ t: 'p', text: 'In the proof that every directed cycle yields a back edge, which vertex of the cycle is the key?' }], options: [
        { text: 'The first cycle vertex DFS discovers', correct: true, why: 'At its discovery the rest of the cycle is white, so by the white-path theorem its cycle predecessor becomes a descendant, and the edge back to it is a back edge.' },
        { text: 'The cycle vertex with the smallest label', correct: false, why: 'Labels are irrelevant; discovery order matters.' },
        { text: 'The last cycle vertex DFS finishes', correct: false, why: 'The argument starts from discovery, not finishing.' },
        { text: 'The root of the DFS tree', correct: false, why: 'The root need not be on the cycle.' },
      ] },
      { type: 'mcq', id: 'mcq-sets', prompt: [{ t: 'p', text: 'A multigraph has two parallel edges between u and v and nothing else. A solution builds `adj[u]` as a `set`. What does the parent check report?' }], options: [
        { text: 'No cycle, wrongly: the set kept only one copy', correct: true, why: 'The 2-cycle needs both edges; use lists with edge ids.' },
        { text: 'A cycle, correctly', correct: false, why: 'Only with lists: the parent then sees the second copy.' },
        { text: 'It raises an error', correct: false, why: 'Sets accept the duplicate silently.' },
        { text: 'A cycle of length 1', correct: false, why: 'There are no self-loops.' },
      ] },
      { type: 'complexity', id: 'cx-functional', prompt: [{ t: 'p', text: 'Longest cycle in a functional graph with time stamps costs:' }], options: [
        { text: '$O(n)$', correct: true, why: 'Each vertex is stamped once, and each walk ends at the first stamped vertex.' },
        { text: '$O(n²)$', correct: false, why: 'That is walking $n$ steps from every vertex.' },
        { text: '$O(n log n)$', correct: false, why: 'Nothing is sorted.' },
        { text: '$O(n · λ)$ for the longest cycle λ', correct: false, why: 'Each cycle is walked once, by the first walk that enters it.' },
      ] },
      { type: 'trace', id: 'trace-colours', prompt: [{ t: 'p', text: 'What does this print?' }], code: `adj = {1: [2, 3], 2: [4], 3: [4], 4: [2]}
color = {u: 0 for u in adj}
events = []
def go(u):
    color[u] = 1
    for v in adj[u]:
        if color[v] == 1:
            events.append((u, v))
        elif color[v] == 0:
            go(v)
    color[u] = 2
go(1)
print(events)`, answer: '[(4, 2)]', why: '1 → 2 → 4, and 4 → 2 meets gray 2: back edge (4, 2). Then 3 → 4 meets black 4: nothing. One cycle, 2 → 4 → 2.' },
    ],
    conceptual: [
      { id: 'con-directed', question: 'Prove that a directed graph has a cycle if and only if DFS finds an edge to a gray vertex. Then explain, with a counterexample, why replacing "gray" by "visited" breaks the "if" direction.',
        modelAnswer: [
          { t: 'p', text: '(⇐) Gray vertices are the current path from the root to $u$, so an edge $u → v$ with $v$ gray closes the tree path $v ⇝ u$ into a cycle. (⇒) Take a cycle and its first-discovered vertex $v$, with predecessor $u$ on the cycle. At $d[v]$ the rest of the cycle is white, so by the white-path theorem $u$ becomes a descendant of $v$; $u$ is explored while $v$ is gray, and its edge $u → v$ finds $v$ gray.' },
          { t: 'p', text: '"Visited" includes black vertices, reached earlier by another route. In A → B, A → C, C → B, DFS finishes B before reaching C, and C → B meets a visited but black B: a cross edge in an acyclic graph. So "edge to a visited vertex" does not imply a cycle.' },
        ],
        rubric: ['Back edge ⇒ cycle.', 'First-discovered vertex + white-path theorem.', 'Counterexample with a black vertex.'] },
      { id: 'con-undirected', question: 'Explain the parent check for undirected graphs, why the parent must be skipped, and what changes with parallel edges and self-loops.',
        modelAnswer: [{ t: 'p', text: 'Each undirected edge is stored at both ends, so a child always sees its parent again through the tree edge; that is the same edge walked backwards, not a cycle, so it is skipped. Any other visited neighbour means a non-tree edge, which with the tree path forms a cycle; and a graph has a cycle iff it has more edges than its spanning forest ($E > V − C$). Self-loops need nothing special (the vertex is visited and is not its own parent). Parallel edges form a 2-cycle: skipping by vertex skips both copies at the child, so detection relies on the parent seeing the second copy, which fails if neighbours are stored in sets or edges are judged from the child\'s side. Skipping by edge id handles every case; if duplicates are unintended records, deduplicate on purpose.' }],
        rubric: ['Why the parent edge reappears.', 'Non-tree edge ⇒ cycle, and the count test.', 'Self-loops.', 'Parallel edges and edge ids.'] },
      { id: 'con-choose', question: 'Compare three-colour DFS, Kahn\'s method and union-find for cycle detection. When would you choose each?',
        modelAnswer: [{ t: 'p', text: 'Three-colour DFS: directed graphs, $O(V + E)$, returns the cycle itself from the parent chain or the stack; needs an iterative form for deep graphs in Python. Kahn: directed graphs, $O(V + E)$, no recursion, and produces a topological order when there is no cycle (leftover vertices signal one); recovering the cycle needs an extra backward walk. Union-find: undirected graphs, edges processed one at a time, near-constant time per edge; ideal when edges arrive online or when the first cycle-closing edge is wanted, but it does not handle directed graphs.' }],
        rubric: ['Each method\'s graph type.', 'Costs.', 'What each returns.', 'A sensible use case for each.'] },
    ],
    codingExercises: [
      { id: 'ex-multigraph', prompt: [{ t: 'p', text: 'Write `has_cycle_multi(n, edges)` for an undirected **multigraph** on $0 … n − 1$ (parallel edges and self-loops allowed; each counts). Skip the edge you arrived by, using its index.' }],
        starterCode: `def has_cycle_multi(n, edges):
    # your code here
    pass`,
        solution: `def has_cycle_multi(n, edges):
    adj = [[] for _ in range(n)]
    for i, (a, b) in enumerate(edges):
        adj[a].append((b, i))
        if a != b:
            adj[b].append((a, i))
    seen = [False] * n
    for root in range(n):
        if seen[root]:
            continue
        seen[root] = True
        stack = [(root, -1)]
        while stack:
            u, came_by = stack.pop()
            for v, i in adj[u]:
                if i == came_by:
                    continue
                if seen[v]:
                    return True
                seen[v] = True
                stack.append((v, i))
    return False`,
        tests: [
          { input: 'has_cycle_multi(2, [(0, 1), (0, 1)])', expected: 'True' },
          { input: 'has_cycle_multi(2, [(0, 1)])', expected: 'False' },
          { input: 'has_cycle_multi(1, [(0, 0)])', expected: 'True' },
          { input: 'has_cycle_multi(5, [(0, 1), (1, 2), (3, 4)])', expected: 'False' },
          { input: 'has_cycle_multi(4, [(0, 1), (1, 2), (2, 3), (3, 1)])', expected: 'True' },
        ] },
      { id: 'ex-kahn', prompt: [{ t: 'p', text: 'Write `has_cycle_kahn(n, edges)` for a directed graph on $0 … n − 1$ given as `[u, v]` pairs ($u → v$), using in-degrees and a queue.' }],
        starterCode: `def has_cycle_kahn(n, edges):
    # your code here
    pass`,
        solution: `from collections import deque

def has_cycle_kahn(n, edges):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    q = deque(u for u in range(n) if indeg[u] == 0)
    removed = 0
    while q:
        u = q.popleft()
        removed += 1
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return removed < n`,
        tests: [
          { input: 'has_cycle_kahn(3, [[0, 1], [0, 2], [2, 1]])', expected: 'False' },
          { input: 'has_cycle_kahn(2, [[0, 1], [1, 0]])', expected: 'True' },
          { input: 'has_cycle_kahn(1, [[0, 0]])', expected: 'True' },
          { input: 'has_cycle_kahn(4, [])', expected: 'False' },
        ] },
      { id: 'ex-cycle-components', prompt: [{ t: 'p', text: 'Write `count_cycle_components(n, edges)` for an undirected simple graph: the number of connected components that are a single simple cycle (at least 3 vertices, each joined to exactly two others in the component).' }],
        starterCode: `def count_cycle_components(n, edges):
    # your code here
    pass`,
        solution: `def count_cycle_components(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * n
    count = 0
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack, all_two, size = [s], True, 0
        while stack:
            u = stack.pop()
            size += 1
            all_two = all_two and len(adj[u]) == 2
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    stack.append(v)
        if all_two and size >= 3:
            count += 1
    return count`,
        tests: [
          { input: 'count_cycle_components(5, [[0, 1], [1, 2], [2, 0], [3, 4]])', expected: '1' },
          { input: 'count_cycle_components(6, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]])', expected: '2' },
          { input: 'count_cycle_components(4, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]])', expected: '0' },
          { input: 'count_cycle_components(3, [])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'cycle-detection/find-directed-cycle', title: 'Return a directed cycle from a large graph', level: 'hard', patterns: ['dfs', 'stack'],
      statement: [
        { t: 'p', text: '`adj[u]` lists the out-neighbours of $u$ in a directed graph on $0 … n − 1$ (self-loops and repeats allowed). Return a list $[v₀, v₁, …, vₖ₋₁]$ of distinct vertices with $vᵢ → vᵢ₊₁$ for each $i$ and $vₖ₋₁ → v₀$, or `[]` if the graph is acyclic. The graph can be a path of $10⁵$ vertices: no recursion.' },
        { t: 'p', text: 'Tests check the answer with `check(adj, cycle)`, defined with the solution: `"cycle"` for a valid cycle, `"none"` for `[]`, `"bad"` otherwise.' },
      ],
      examples: [
        { input: '[[1, 3], [2], [3], [1]]', output: '[1, 2, 3]' },
        { input: '[[1, 2], [], [1]]', output: '[]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', 'total edges $≤ 2 × 10⁵$'],
      hints: [
        'Three colours find a back edge $u → v$; the cycle is the gray path from $v$ to $u$.',
        'In an iterative DFS the stack holds exactly the gray path. Record each vertex\'s position on the stack.',
        'At the back edge, the cycle is the stack slice from $v$\'s position to the top.',
      ],
      bruteForce: {
        idea: 'For each vertex $s$, search from it with parent pointers for an edge back into $s$, and rebuild the path.',
        code: `def check(adj, cycle):
    if not cycle:
        return 'none'
    ok = len(set(cycle)) == len(cycle) and all(
        cycle[(i + 1) % len(cycle)] in adj[cycle[i]] for i in range(len(cycle)))
    return 'cycle' if ok else 'bad'

def find_directed_cycle(adj):
    for s in range(len(adj)):
        parent, stack = {s: None}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v == s:                    # u -> s closes a cycle through s
                    path = [u]
                    while path[-1] != s:
                        path.append(parent[path[-1]])
                    return path[::-1]
                if v not in parent:
                    parent[v] = u
                    stack.append(v)
    return []`,
        time: '$O(V · (V + E))$', space: '$O(V)$',
      },
      optimized: {
        idea: 'Iterative three-colour DFS; the stack slice from the gray target to the top is the cycle.',
        code: `def check(adj, cycle):
    if not cycle:
        return 'none'
    ok = len(set(cycle)) == len(cycle) and all(
        cycle[(i + 1) % len(cycle)] in adj[cycle[i]] for i in range(len(cycle)))
    return 'cycle' if ok else 'bad'

def find_directed_cycle(adj):
    n = len(adj)
    WHITE, GRAY, BLACK = 0, 1, 2
    color = [WHITE] * n
    pos = [-1] * n                          # index of a gray vertex on the stack
    for root in range(n):
        if color[root] != WHITE:
            continue
        stack, nxt = [root], [0]            # the gray path, and each one's next edge index
        color[root], pos[root] = GRAY, 0
        while stack:
            u = stack[-1]
            if nxt[-1] == len(adj[u]):      # finished
                color[u] = BLACK
                stack.pop()
                nxt.pop()
                continue
            v = adj[u][nxt[-1]]
            nxt[-1] += 1
            if color[v] == GRAY:            # back edge u -> v
                return stack[pos[v]:]
            if color[v] == WHITE:
                color[v], pos[v] = GRAY, len(stack)
                stack.append(v)
                nxt.append(0)
    return []`,
        time: '$O(V + E)$', space: '$O(V)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The stack is the gray path.** A vertex is pushed when it turns gray and popped when it turns black, so `stack` is always the current DFS path, each vertex an out-neighbour of the one below it (it was pushed while examining that vertex\'s edge). `pos[v]` is $v$\'s index while it is gray. At a back edge $u → v$ ($u$ = top), `stack[pos[v]:]` is a path $v → … → u$ of distinct vertices, and $u → v$ closes it: a valid cycle (a self-loop gives `[u]`). By the theorem, a cycle exists iff a back edge appears, so `[]` is returned exactly for acyclic graphs. Each edge is examined once: $O(V + E)$, with no recursion.' },
        { t: 'p', text: '**Brute force:** any cycle through $s$ consists of a path $s ⇝ u$ plus an edge $u → s$; the search from $s$ finds every vertex reachable from $s$ with a tree path, so it finds such a $u$ iff $s$ is on a cycle. Tree paths have distinct vertices, so the result is valid.' },
      ],
      tests: [
        { input: 'check([[1, 3], [2], [3], [1]], find_directed_cycle([[1, 3], [2], [3], [1]]))', expected: "'cycle'" },
        { input: 'find_directed_cycle([[1, 2], [], [1]])', expected: '[]' },
        { input: 'find_directed_cycle([[0]])', expected: '[0]' },
        { input: 'check([[1], [0]], find_directed_cycle([[1], [0]]))', expected: "'cycle'" },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Undirected:** search with parents; a visited neighbour that is not the parent closes a cycle. Equivalent count test: cycle iff $E > V − C$. $O(V + E)$.',
      '**Multi-edges:** two parallel edges are a 2-cycle. The vertex-parent check finds it only from the parent\'s side; neighbour sets lose it; skip the incoming **edge id** to be safe. Self-loops are cycles.',
      '**Directed, wrong:** a visited set flags diamonds (1,000 of 1,000 random 10-vertex DAGs with 9 edges); the undirected parent rule misses a → b → a.',
      '**Directed, right:** three colours; a cycle iff an edge reaches a **gray** vertex (back edge). Proof: the first-discovered cycle vertex plus the white-path theorem.',
      '**The cycle itself:** parent chain from $u$ up to $v$ at the back edge, or the stack slice from $v$ to the top in the iterative version.',
      '**Kahn:** remove in-degree-0 vertices with a queue; leftovers ⇔ a cycle; the removal order is a topological order.',
      '**Special forms:** functional graphs by time stamps in $O(n)$; grids by parent cell; tree + one edge by peeling leaves; online undirected edges by union-find.',
    ],
    complexity: [
      { operation: 'undirected parent check', worst: '$O(V + E)$', space: '$O(V)$', why: 'One search.' },
      { operation: 'three-colour DFS', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each vertex gray once, each edge once.' },
      { operation: 'Kahn', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each vertex dequeued once.' },
      { operation: 'functional graph', worst: '$O(n)$', space: '$O(n)$', why: 'Each vertex stamped once.' },
    ],
    templates: [
      { id: 'tpl-undirected', title: 'Undirected cycle (edge ids)', code: `def has_cycle_undirected(n, edges):
    adj = [[] for _ in range(n)]
    for i, (a, b) in enumerate(edges):
        adj[a].append((b, i))
        if a != b:
            adj[b].append((a, i))
    seen = [False] * n
    for root in range(n):
        if seen[root]:
            continue
        seen[root] = True
        stack = [(root, -1)]
        while stack:
            u, came_by = stack.pop()
            for v, i in adj[u]:
                if i != came_by:
                    if seen[v]:
                        return True
                    seen[v] = True
                    stack.append((v, i))
    return False` },
      { id: 'tpl-directed', title: 'Directed cycle (iterative three colours)', code: `def has_cycle_directed(adj):
    n = len(adj)
    color = [0] * n                 # 0 white, 1 gray, 2 black
    for root in range(n):
        if color[root]:
            continue
        color[root] = 1
        stack = [[root, 0]]
        while stack:
            top = stack[-1]
            u, i = top
            if i == len(adj[u]):
                color[u] = 2
                stack.pop()
                continue
            top[1] += 1
            v = adj[u][i]
            if color[v] == 1:
                return True
            if color[v] == 0:
                color[v] = 1
                stack.append([v, 0])
    return False` },
      { id: 'tpl-kahn', title: 'Kahn\'s in-degree test', code: `from collections import deque

def is_acyclic(adj):
    n = len(adj)
    indeg = [0] * n
    for u in range(n):
        for v in adj[u]:
            indeg[v] += 1
    q = deque(u for u in range(n) if indeg[u] == 0)
    removed = 0
    while q:
        u = q.popleft()
        removed += 1
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return removed == n` },
    ],
  },

  flashcards: [
    { id: 'fc-undirected', front: 'Undirected cycle test?', back: 'A visited neighbour other than the parent (or another edge than the one you came by).' },
    { id: 'fc-count', front: 'Forest edge count?', back: '$E = V − C$; any more edges means a cycle.' },
    { id: 'fc-multi', front: 'Parallel edges and the parent check?', back: 'A 2-cycle; found only from the parent\'s side, lost with neighbour sets. Skip the incoming edge id.' },
    { id: 'fc-visited', front: 'Why not a visited set for directed graphs?', back: 'Black vertices reached again (A → B, A → C, C → B) are not cycles.' },
    { id: 'fc-dparent', front: 'Why not the parent rule for directed graphs?', back: 'a → b → a is a cycle; b → a is a different edge from a → b.' },
    { id: 'fc-gray', front: 'Directed cycle iff …?', back: 'DFS finds an edge to a gray vertex (a back edge).' },
    { id: 'fc-proof', front: 'Key step of "cycle ⇒ back edge"?', back: 'The first-discovered cycle vertex $v$: the rest is white, so its predecessor becomes a descendant and its edge to $v$ meets $v$ gray.' },
    { id: 'fc-extract', front: 'How to return the cycle?', back: 'At back edge $u → v$: parents from $u$ up to $v$, reversed; or the stack slice from $v$.' },
    { id: 'fc-kahn', front: 'Kahn and cycles?', back: 'Remove in-degree-0 vertices; any leftovers ⇔ a cycle.' },
    { id: 'fc-functional', front: 'Cycles in $x → f(x)$ graphs?', back: 'Global time stamps; a stamp from the current walk closes a cycle of length now − stamp. $O(n)$.' },
    { id: 'fc-uf', front: 'Edges arriving one by one (undirected)?', back: 'Union-find: an edge closes a cycle iff its endpoints are already connected.' },
  ],
};
