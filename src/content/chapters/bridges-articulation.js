// Chapter 62 · Bridges and Articulation Points [Advanced]. Data only (schema v1).
// Builds on chapter 52 (dfs: discovery times, tree and back edges only in undirected graphs,
// iterative DFS with neighbour indices) and chapter 53 (cycle-detection: parent check by edge, not
// by vertex, because of parallel edges). Contents: definitions and remove-and-recount brute force;
// disc and low; the bridge test low[v] > disc[u] and the articulation test low[v] ≥ disc[u] with the
// root rule, all with proofs and counterexamples (root, parallel edges, low[w] on back edges, the
// bow tie); an iterative version; 2-edge-connected components and the bridge tree; biconnected
// components with an edge stack [Advanced]. Static diagrams only.
// Notation: n = |V| vertices, m = |E| edges.

const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, ...extra });

// Running example: triangle 0-1-2, bridge 1-3, triangle 3-4-5, bridge 5-6.
const V7 = ['0', '1', '2', '3', '4', '5', '6'];
const G7 = GR(V7, [['0', '1'], ['1', '2'], ['2', '0'], ['1', '3'], ['3', '4'], ['4', '5'], ['5', '3'], ['5', '6']], { highlight: ['1', '3', '5'] });
const G7_EDGES = '[(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]';
const BOWTIE = GR(['0', '1', '2', '3', '4'], [['1', '0'], ['0', '2'], ['2', '3'], ['4', '2'], ['2', '1'], ['3', '4']], { highlight: ['2'] });
const BOWTIE_EDGES = '[(1, 0), (0, 2), (2, 3), (4, 2), (2, 1), (3, 4)]';
const TREE7 = GR(V7, [['0', '1'], ['1', '2'], ['1', '3'], ['3', '4'], ['4', '5'], ['5', '6']]);
const BTREE = GR(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]);

const ADJ = `    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))`;

const ITER = `def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
${ADJ}
    disc, low, t = [-1] * n, [0] * n, 0
    bridges, is_ap = [], [False] * n
    for s in range(n):
        if disc[s] != -1:
            continue
        disc[s] = low[s] = t
        t += 1
        root_children = 0
        stack = [(s, -1, 0)]            # (vertex, id of the edge we came by, next index)
        while stack:
            u, pe, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, pe, i + 1)
                v, eid = adj[u][i]
                if eid == pe:
                    continue            # the tree edge to the parent itself
                if disc[v] == -1:       # tree edge
                    disc[v] = low[v] = t
                    t += 1
                    if u == s:
                        root_children += 1
                    stack.append((v, eid, 0))
                else:                   # back edge
                    low[u] = min(low[u], disc[v])
            else:
                stack.pop()             # u finishes; report to its parent p
                if stack:
                    p = stack[-1][0]
                    low[p] = min(low[p], low[u])
                    if low[u] > disc[p]:
                        bridges.append(pe)
                    if p != s and low[u] >= disc[p]:
                        is_ap[p] = True
        if root_children >= 2:
            is_ap[s] = True
    return sorted(bridges), [v for v in range(n) if is_ap[v]]`;

export default {
  schemaVersion: 1,
  id: 'bridges-articulation',

  // A — objectives
  objectives: [
    'Define **bridges** (edges whose removal disconnects something) and **articulation points** (vertices whose removal does), and compute both by remove-and-recount brute force.',
    'Compute `disc` and **low-link** values in one DFS, and state exactly which edges may lower `low`.',
    '**Prove** the bridge test `low[v] > disc[u]` and the articulation test `low[v] ≥ disc[u]`, with the **root special case** (at least two DFS children), and show why each detail matters with counterexamples.',
    'Handle **parallel edges** by skipping the parent **edge id**, not the parent vertex, and avoid the `low[w]`-on-back-edges bug.',
    'Write the DFS **iteratively** for deep graphs, and build **2-edge-connected components** and the **bridge tree**.',
    'Split a graph into **biconnected components** with an edge stack [Advanced].',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dfs': 'You need discovery times, the DFS tree, the fact that an undirected DFS produces **only tree edges and back edges** (no cross edges), and the iterative DFS with `(vertex, next neighbour index)` frames. Notation for this chapter: $n = |V|$ vertices and $m = |E|$ edges (as in graph-basics and chapters 54–56; [Depth-First Search](#dfs) itself writes V and E). The graph is **undirected** throughout.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A data centre\'s network has servers and cables. Which single cable, if cut, splits the network? Which single server, if it crashes, does? Those are the **bridges** and the **articulation points**: the single points of failure. Designers add redundancy exactly there, and attackers look for them first.' },
    { t: 'p', text: 'The obvious check removes each cable (or server) in turn and counts the pieces: one full search per candidate, $O(m(n + m))$ for all cables. One DFS does all of it at once. While walking, every vertex learns how high up the DFS tree its subtree can climb through a back edge; a subtree that cannot climb above its parent hangs by a single edge or vertex.' },
    { t: 'figure', diagram: G7, caption: 'The running example: two triangles joined by the edge 1–3, plus a pendant edge 5–6. Bridges: 1–3 and 5–6. Articulation points (highlighted): 1, 3 and 5.' },
    { t: 'predict', prompt: 'In the running example, is the edge 3–4 a bridge? Answer yes or no.', accept: ['no', 'n'], placeholder: 'yes or no', explain: '**No.** 3–4 lies on the cycle 3–4–5–3; after removing it, 3 and 4 are still joined through 5. An edge is a bridge exactly when it lies on **no** cycle.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'definitions', title: 'Definitions and the brute force', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $G$ be an undirected graph and $c(G)$ its number of connected components. An edge $e$ is a **bridge** (cut edge) if $c(G − e) > c(G)$. A vertex $v$ is an **articulation point** (cut vertex) if removing $v$ and its edges leaves more components among the other vertices than $G$ had (removing an isolated vertex does not count).' },
        { t: 'list', items: [
          '**An edge is a bridge iff it lies on no cycle.** If $(u, v)$ is on a cycle, the rest of the cycle reconnects $u$ and $v$ after removing it. If it is on no cycle, any other $u$–$v$ path plus the edge would form a cycle, so none exists, and $u$, $v$ fall apart.',
          '**Bridges and articulation points are related but different.** An endpoint of a bridge is an articulation point unless it has degree 1 (vertex 6 in the example). But a graph can have articulation points and no bridges: the **bow tie** (two triangles sharing vertex 2) has articulation point 2 and every edge on a cycle.',
          '**Parallel edges** matter for bridges (two cables between the same servers: cutting one changes nothing) but not for articulation points (removing a vertex removes all its edges).',
          'In a tree, every edge is a bridge and every vertex of degree $≥ 2$ is an articulation point.',
        ] },
        { t: 'figure', diagram: BOWTIE, caption: 'The bow tie: triangles 0–1–2 and 2–3–4 sharing vertex 2. One articulation point, no bridges.' },
        { t: 'p', text: '**Brute force** (listing 1): remove each edge, count components; remove each vertex, count components. $m$ searches of $O(n + m)$ for bridges, $n$ for articulation points. Measured with $n = 1000$, $m = 3000$: brute-force bridges 5.2 s, one DFS 0.0065 s.' },
      ],
    },
    {
      id: 'low', title: 'Discovery times and low-link values', label: 'essential',
      blocks: [
        { t: 'p', text: 'Run a DFS and record `disc[u]`, the time $u$ is discovered. In an undirected DFS every non-tree edge joins a vertex to one of its **ancestors** (a back edge): there are no cross edges, because when $u$ is active, any unvisited neighbour becomes its descendant ([Depth-First Search](#dfs)). This is the structural fact everything else uses: **the only edges leaving the subtree of $v$ are the tree edge to $v$\'s parent and back edges to proper ancestors of $v$.**' },
        { t: 'p', text: '`low[u]` is the smallest discovery time reachable from $u$ by going **down** tree edges (any number) and then taking **at most one back edge**. The recurrence, computed when $u$ finishes:' },
        { t: 'formula', text: 'low[u] = min( disc[u],  disc[w] for each back edge u–w,  low[v] for each tree child v )' },
        { t: 'p', text: 'The edge by which $u$ was entered from its parent is **not** a back edge and must be skipped; skip it by its **edge id**, so that a second, parallel edge to the parent still counts as a back edge (section "pitfalls in the details"). Each vertex and edge is handled a constant number of times: $Θ(n + m)$.' },
      ],
    },
    {
      id: 'bridge-test', title: 'The bridge test: low[v] > disc[u]', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'Theorem: the tree edge u–v (v a child of u) is a bridge iff low[v] > disc[u]', blocks: [
          { t: 'p', text: '**Back edges are never bridges**: a back edge $x$–$w$ together with the tree path from $w$ down to $x$ forms a cycle. So only tree edges need testing.' },
          { t: 'p', text: '**If `low[v] ≤ disc[u]`**, some vertex $x$ in $v$\'s subtree has a back edge to a vertex $w$ with `disc[w] ≤ disc[u]`, i.e. $w = u$ or a proper ancestor of $u$ (back edges go to ancestors; the ancestors of $x$ with discovery time at most `disc[u]` are $u$ and above). That back edge is not the tree edge $u$–$v$ (it was skipped by id), so the cycle $w ⇝ u → v ⇝ x → w$ contains $u$–$v$: not a bridge.' },
          { t: 'p', text: '**If `low[v] > disc[u]`**, every back edge from $v$\'s subtree ends at a vertex discovered after $u$; the only such ancestors of subtree vertices are inside $v$\'s subtree itself. So no edge other than $u$–$v$ leaves the subtree: removing $u$–$v$ separates it from $u$. Bridge. ∎' },
        ] },
        { t: 'p', text: 'On the running example (DFS from 0, listing 2): `disc = [0, 1, 2, 3, 4, 5, 6]` and `low = [0, 0, 0, 3, 3, 3, 6]`. Edge 1–3: `low[3] = 3 > disc[1] = 1`, bridge. Edge 5–6: `low[6] = 6 > 5`, bridge. Edge 3–4: `low[4] = 3 ≤ disc[3] = 3`, not a bridge (the back edge 5–3 climbs to 3).' },
      ],
    },
    {
      id: 'ap-test', title: 'The articulation test: low[v] ≥ disc[u], and the root', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'Theorem: a non-root vertex u is an articulation point iff some child v has low[v] ≥ disc[u]', blocks: [
          { t: 'p', text: 'Removing $u$ separates $v$\'s subtree from $u$\'s parent exactly when no edge leads from that subtree to a proper ancestor of $u$. Edges leaving the subtree are $u$–$v$ (gone with $u$) and back edges to ancestors of $v$. A back edge to $u$ itself is gone too. So the subtree stays attached iff some back edge from it reaches a **proper** ancestor of $u$, i.e. `low[v] < disc[u]`.' },
          { t: 'p', text: '**If** some child $v$ has `low[v] ≥ disc[u]`, $v$\'s subtree is cut off from $u$\'s parent (which exists, since $u$ is not the root): articulation point. **If** every child has `low[v] < disc[u]`, each child subtree reconnects to a proper ancestor of $u$, and everything outside $u$\'s subtree is connected through the tree above $u$: removing $u$ disconnects nothing. ∎' },
        ] },
        { t: 'p', text: '**Why ≥ and not >.** A back edge from $v$\'s subtree to $u$ itself keeps $v$ attached when the **edge** $u$–$v$ is removed (bridge test, strict), but not when the **vertex** $u$ is removed. In the running example, `low[4] = 3 = disc[3]`: 3 is an articulation point (removing it cuts 4, 5, 6 from 0, 1, 2) although 3–4 is not a bridge.' },
        { t: 'callout', tone: 'proof', title: 'The root: an articulation point iff it has at least two DFS children', blocks: [
          { t: 'p', text: 'The root has no parent, so the test "cut off from the parent" means nothing; and `low[v] ≥ disc[root] = 0` holds for **every** child. Instead: there are no cross edges, so different child subtrees of the root are joined only through the root. Two or more children ⇒ removing the root separates them. One child ⇒ the rest is one subtree, still connected (a tree minus its root with one child is the child\'s subtree). ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Applying the non-root test to the root', blocks: [
          { t: 'p', text: 'Triangle 0–1–2, DFS from 0: 0 has one child (1), and `low[1] = 0 ≥ disc[0] = 0`. The non-root test would call 0 an articulation point, but removing any vertex of a triangle leaves an edge. Conversely, on the path 0–1–2 with the DFS started at 1, the root 1 has two children (0 and 2) and is correctly an articulation point.' },
        ] },
      ],
    },
    {
      id: 'details', title: 'Pitfalls in the details: parallel edges and low[w]', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'counterexample', title: 'Skipping the parent vertex instead of the parent edge', blocks: [
          { t: 'p', text: 'Edges `[(0, 1), (0, 1), (1, 2)]`: two parallel cables between 0 and 1. The correct answer is one bridge, 1–2. If the DFS skips "the neighbour equal to my parent", vertex 1 ignores **both** edges to 0, so `low[1] = disc[1]` and edge 0–1 is reported as a bridge. Skipping by edge id ignores only the edge actually used; the parallel one is a back edge, `low[1] = 0`, and no false bridge appears. [Cycle Detection](#cycle-detection) met the same issue. (For articulation points the vertex version is harmless, since parallel edges never change them, and 200,000 random multigraphs agreed; use ids anyway.)' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Using low[w] instead of disc[w] on a back edge', blocks: [
          { t: 'p', text: 'Some code writes `low[u] = min(low[u], low[w])` for a back edge $u$–$w$. For bridges it gave the right answer on 300,000 random multigraphs we tried, but for articulation points it is wrong. On the bow tie with edges in the order of the figure, DFS from 0 visits 0, 1, 2, 3, 4. Vertex 2 has already lowered `low[2]` to 0 through its back edge to 0 when 4 meets the back edge 4–2. With `low[w]`, `low[4]` becomes 0 instead of 2, so `low[3] = 0 < disc[2] = 2`, and the articulation point 2 is missed (measured: `[]` instead of `[2]`). The value `low[w]` describes paths through **another** block that pass through $w$; using it lets the subtree "climb" through the very vertex being tested.' },
        ] },
      ],
    },
    {
      id: 'iterative', title: 'Recursion depth and the iterative version', label: 'essential',
      blocks: [
        { t: 'p', text: 'The recursive version (listing 2) recurses once per tree edge. Measured: on a path of 990 vertices it worked, on 1,000 it raised `RecursionError` (CPython\'s limit is 1,000 frames). Listing 3 is the same algorithm with frames `(vertex, parent edge id, next neighbour index)`. When a frame is exhausted the vertex **finishes**, and the work after the recursive call (fold `low[u]` into the parent, run the two tests for the edge parent–$u$) is done for the new top of the stack. Measured on a random graph with $n = 10⁵$, $m = 3 × 10⁵$: 1.32 s; on a path of $10⁶$ vertices (every edge a bridge): 1.92 s.' },
      ],
    },
    {
      id: 'components', title: '2-edge-connected components and the bridge tree', label: 'essential',
      blocks: [
        { t: 'p', text: 'Delete all bridges. The remaining connected components are the **2-edge-connected components**: inside one, every pair of vertices stays connected after any single edge fails. Contract each component to a node and keep the bridges as edges: the result is the **bridge tree** (a forest if $G$ is disconnected).' },
        { t: 'list', items: [
          '**Why it is a tree.** A cycle among the contracted nodes would put its edges, all bridges, on a cycle of $G$ (walk inside components between them), but bridges lie on no cycle.',
          '**Why components are exactly the "survive any one failure" groups.** If $u$ and $v$ are in one component, they are joined without bridges; removing a non-bridge never disconnects anything, and removing a bridge does not touch their path. If they are in different components, the bridge-tree path between their nodes contains a bridge, and removing it separates them (practice problem 5).',
          'The bridge tree turns questions about "single points of failure" into tree questions: the mastery challenge counts its leaves to find how many edges make the graph bridgeless.',
        ] },
        { t: 'figure', diagram: BTREE, caption: 'The bridge tree of the running example: A = ${0, 1, 2}$, B = ${3, 4, 5}$, C = ${6}$, joined by the bridges 1–3 and 5–6.' },
      ],
    },
    {
      id: 'blocks', title: 'Biconnected components (blocks) with an edge stack', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A graph is **biconnected** if it is connected, has at least two vertices, and has no articulation point. The **biconnected components** (blocks) are its maximal biconnected subgraphs; they partition the **edges** (not the vertices: an articulation point belongs to several blocks). A bridge with its two endpoints is a block of its own. Two edges are in the same block iff they lie on a common simple cycle.' },
        { t: 'p', text: '**Algorithm** (listing 4). Push every edge on a stack when it is first examined (tree edges when descending, back edges from the descendant side). When a child $v$ of $u$ finishes with `low[v] ≥ disc[u]`, pop edges down to and including $u$–$v$: they form one block. This is exactly the articulation test, applied also at the root, so every block is closed at the vertex that separates it. Running time $Θ(n + m)$. The **block-cut tree** (blocks and articulation points as nodes) is a tree, and is the vertex analogue of the bridge tree.' },
        { t: 'p', text: 'Uses: biconnectivity checks for network redundancy (no single server failure disconnects), planarity testing and graph drawing work block by block, and "critical edges" in MSTs can be found with bridge searches on weight classes ([Minimum Spanning Trees](#mst)).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G7, caption: 'The running example with its articulation points highlighted. Static figures: Stage 4\'s `graph-search` visualizer does not show low values.' },
    { diagram: TREE7, caption: 'Its DFS tree from 0 (listing 2). Back edges not drawn: 2–0 (low 0 for 2 and 1), 5–3 (low 3 for 5 and 4). `disc = [0, 1, 2, 3, 4, 5, 6]`, `low = [0, 0, 0, 3, 3, 3, 6]`.' },
    { diagram: BOWTIE, caption: 'The bow tie: an articulation point without any bridge, and the counterexample for using `low[w]` on back edges.' },
    { diagram: BTREE, caption: 'The bridge tree: 2-edge-connected components joined by bridges.' },
  ],

  // F — code
  code: [
    {
      id: 'brute', title: 'Brute force: remove and recount',
      code: `def components(n, edges, skip_edge=-1, skip_vertex=-1):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i, (u, v) in enumerate(edges):
        if i != skip_edge and skip_vertex not in (u, v):
            parent[find(u)] = find(v)
    return len({find(x) for x in range(n) if x != skip_vertex})

def bridges_brute(n, edges):
    base = components(n, edges)
    return [i for i in range(len(edges)) if components(n, edges, skip_edge=i) > base]

def aps_brute(n, edges):
    base = components(n, edges)
    out = []
    for v in range(n):
        isolated = all(v not in e for e in edges)
        if components(n, edges, skip_vertex=v) > base - isolated:
            out.append(v)
    return out

edges = ${G7_EDGES}
print(bridges_brute(7, edges))      # [3, 7]
print(aps_brute(7, edges))          # [1, 3, 5]`,
      walkthrough: [
        { lines: [1, 13], text: 'Count components with a small union-find, optionally ignoring one edge or one vertex.' },
        { lines: [15, 17], text: 'An edge is a bridge if removing it increases the count (in the example, ids 3 and 7: edges 1–3 and 5–6): $m$ recounts of $O(n + m)$ each (union-find with path halving is near-linear), so $O(m(n + m))$ in total: quadratic.' },
        { lines: [19, 26], text: 'Removing an isolated vertex lowers the count by one without disconnecting anything; the `isolated` correction keeps it from being misjudged.' },
      ],
      tests: [
        { input: 'bridges_brute(3, [(0, 1), (0, 1), (1, 2)])', expected: '[2]' },
        { input: 'aps_brute(3, [(0, 1), (1, 2)])', expected: '[1]' },
      ],
    },
    {
      id: 'recursive', title: 'Bridges and articulation points in one DFS (recursive)',
      code: `def bridges_and_aps_recursive(n, edges):
${ADJ}
    disc, low = [-1] * n, [0] * n
    timer = [0]
    bridges, is_ap = [], [False] * n

    def dfs(u, parent_edge):
        disc[u] = low[u] = timer[0]
        timer[0] += 1
        children = 0
        for v, i in adj[u]:
            if i == parent_edge:
                continue                        # skip the edge we came by (by id!)
            if disc[v] == -1:                   # tree edge u-v
                children += 1
                dfs(v, i)
                low[u] = min(low[u], low[v])
                if low[v] > disc[u]:
                    bridges.append(i)           # v's subtree hangs by this edge
                if parent_edge != -1 and low[v] >= disc[u]:
                    is_ap[u] = True             # v's subtree hangs by u
            else:                               # back edge to an ancestor
                low[u] = min(low[u], disc[v])
        if parent_edge == -1 and children >= 2:
            is_ap[u] = True                     # root rule

    for s in range(n):
        if disc[s] == -1:
            dfs(s, -1)
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

print(bridges_and_aps_recursive(7, ${G7_EDGES}))   # ([3, 7], [1, 3, 5])
print(bridges_and_aps_recursive(3, [(0, 1), (0, 1), (1, 2)]))   # ([2], [1])`,
      walkthrough: [
        { lines: [2, 5], text: 'Adjacency lists store `(neighbour, edge id)`, so a parallel edge is distinguishable from the one we came by.' },
        { lines: [10, 16], text: 'Discovery: `low` starts at `disc`. Skipping by id is what makes parallel edges work (the last line\'s graph).' },
        { lines: [17, 24], text: 'Tree edge: after the child finishes, fold its low value in, then run both tests on this child: strict for the edge, non-strict for the vertex (and never for the root).' },
        { lines: [25, 26], text: 'Back edge: `disc[v]`, not `low[v]` (the bow-tie counterexample).' },
        { lines: [27, 28], text: 'The root is an articulation point iff it has two or more DFS children.' },
        { lines: [30, 33], text: 'Restart from every undiscovered vertex: each component gets its own root.' },
      ],
      tests: [
        { input: `bridges_and_aps_recursive(5, ${BOWTIE_EDGES})`, expected: '([], [2])' },
        { input: 'bridges_and_aps_recursive(1, [])', expected: '([], [])' },
        { input: 'bridges_and_aps_recursive(4, [(0, 1), (2, 3)])', expected: '([0, 1], [])' },
      ],
    },
    {
      id: 'iterative', title: 'Iterative version (no recursion limit)',
      code: `${ITER}

print(bridges_and_aps(7, ${G7_EDGES}))    # ([3, 7], [1, 3, 5])
n = 100_000
path = [(i, i + 1) for i in range(n - 1)]
b, a = bridges_and_aps(n, path)
print(len(b), len(a))                     # 99999 99998`,
      walkthrough: [
        { lines: [9, 15], text: 'Each start vertex is a DFS root; its children are counted separately for the root rule.' },
        { lines: [16, 30], text: 'Advancing the top frame\'s index replaces the `for` loop: skip the parent edge by id, descend on a tree edge, or lower `low[u]` with `disc[v]` on a back edge.' },
        { lines: [31, 39], text: 'Frame exhausted: $u$ finishes. Fold `low[u]` into its parent $p$ and test the edge $p$–$u$ (`pe` is its id) and the vertex $p$, exactly the lines after `dfs(v, i)` in listing 2.' },
        { lines: [40, 41], text: 'Root rule once the root\'s DFS is over.' },
        { lines: [45, 48], text: 'A path of $10⁵$ vertices: every edge is a bridge and every inner vertex an articulation point; no recursion involved.' },
      ],
      tests: [
        { input: 'bridges_and_aps(2, [(0, 1), (1, 0)])', expected: '([], [])' },
        { input: 'bridges_and_aps(3, [(1, 0), (1, 2)])', expected: '([0, 1], [1])' },
      ],
    },
    {
      id: 'blocks', title: 'Biconnected components with an edge stack [Advanced]',
      code: `def biconnected_components(n, edges):
    """Returns the blocks as sorted lists of edge ids."""
${ADJ}
    disc, low = [-1] * n, [0] * n
    timer, estack, blocks = [0], [], []

    def dfs(u, parent_edge):
        disc[u] = low[u] = timer[0]
        timer[0] += 1
        for v, i in adj[u]:
            if i == parent_edge:
                continue
            if disc[v] == -1:
                estack.append(i)                # tree edge enters the stack
                dfs(v, i)
                low[u] = min(low[u], low[v])
                if low[v] >= disc[u]:           # u separates v's subtree: close a block
                    block = []
                    while True:
                        e = estack.pop()
                        block.append(e)
                        if e == i:
                            break
                    blocks.append(sorted(block))
            elif disc[v] < disc[u]:             # back edge, pushed once (from below)
                estack.append(i)
                low[u] = min(low[u], disc[v])

    for s in range(n):
        if disc[s] == -1:
            dfs(s, -1)
    return blocks

print(biconnected_components(7, ${G7_EDGES}))   # [[7], [4, 5, 6], [3], [0, 1, 2]]
print(biconnected_components(5, ${BOWTIE_EDGES}))   # [[2, 3, 5], [0, 1, 4]]`,
      walkthrough: [
        { lines: [16, 18], text: 'A tree edge goes on the stack before descending; everything pushed during the child\'s DFS sits above it.' },
        { lines: [19, 27], text: 'The articulation test, applied at every vertex including the root: the edges above $u$–$v$ on the stack, plus $u$–$v$, form one block. At the root it always fires, closing the last block of each child.' },
        { lines: [28, 30], text: 'Each back edge is seen twice (from both ends); push it only from the descendant side, where `disc[v] < disc[u]`, so it lands in exactly one block.' },
        { lines: [37, 38], text: 'Bridges (edges 3 and 7) are blocks of one edge; the bow tie splits into its two triangles at vertex 2.' },
      ],
      tests: [
        { input: 'biconnected_components(2, [(0, 1), (0, 1)])', expected: '[[0, 1]]' },
        { input: 'biconnected_components(3, [])', expected: '[]' },
      ],
    },
    {
      id: 'two-edge', title: '2-edge-connected components and the bridge tree',
      code: `${ITER}

def two_edge_components(n, edges):
    """comp[v] = 2-edge-connected component id; tree = bridge-tree edges."""
    bridge_ids = set(bridges_and_aps(n, edges)[0])
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        if i not in bridge_ids:                 # delete the bridges
            adj[u].append(v)
            adj[v].append(u)
    comp, c = [-1] * n, 0
    for s in range(n):
        if comp[s] == -1:
            comp[s] = c
            stack = [s]
            while stack:
                u = stack.pop()
                for v in adj[u]:
                    if comp[v] == -1:
                        comp[v] = c
                        stack.append(v)
            c += 1
    tree = sorted((comp[edges[i][0]], comp[edges[i][1]]) for i in bridge_ids)
    return comp, tree

print(two_edge_components(7, ${G7_EDGES}))   # ([0, 0, 0, 1, 1, 1, 2], [(0, 1), (1, 2)])`,
      walkthrough: [
        { lines: [46, 51], text: 'Find the bridges, then build the graph without them.' },
        { lines: [52, 63], text: 'Plain component labelling on what is left: each label is a 2-edge-connected component.' },
        { lines: [64, 65], text: 'Each bridge joins two different components; these pairs are the edges of the bridge tree.' },
      ],
      tests: [
        { input: 'two_edge_components(3, [(0, 1), (0, 1), (1, 2)])', expected: '([0, 0, 1], [(0, 1)])' },
        { input: 'two_edge_components(2, [])', expected: '([0, 1], [])' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'brute-force bridges', best: '$Θ(m(n + m))$', worst: '$Θ(m(n + m))$', space: '$O(n + m)$', why: 'One connectivity count per removed edge.' },
      { operation: 'brute-force articulation points', best: '$Θ(n(n + m))$', worst: '$Θ(n(n + m))$', space: '$O(n + m)$', why: 'One count per removed vertex.' },
      { operation: 'low-link DFS (bridges + articulation points)', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'Each vertex discovered once; each edge examined twice (once from each end), $O(1)$ work each.' },
      { operation: '2-edge-connected components / bridge tree', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'One low-link DFS plus one labelling search.' },
      { operation: 'biconnected components (edge stack)', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'Each edge pushed and popped once.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** $n = 1000$, $m = 3000$: brute-force bridges 5.2 s against 0.0065 s for the DFS, a factor of about 800, the order of $m$ as predicted. In Python, write the iterative version: the recursive one fails at depth 1,000, which a path-like network reaches easily.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'disc and low on the running example', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 2 from 0 on the running example (neighbours in edge order). Give `disc`, `low` and both answers.' }],
      steps: [
        { text: 'Tree path 0 → 1 → 2 (disc 0, 1, 2). At 2: edge 1–2 is the parent edge, skip; edge 2–0 is a back edge: `low[2] = 0`. 2 finishes; at 1: `low[1] = 0`. Test edge 1–2: `low[2] = 0 > 1`? No. Vertex 1 (non-root): `0 ≥ 1`? No.', state: G7 },
        { text: '1 continues to 3 (disc 3), then 4 (disc 4), then 5 (disc 5). At 5: back edge 5–3, `low[5] = 3`; 5 → 6 (disc 6), 6 has only its parent edge: `low[6] = 6`. Back at 5: edge 5–6: `6 > 5`, **bridge**; vertex 5: `6 ≥ 5`, **articulation point**.' },
        { text: '5 finishes with `low[5] = 3`; at 4: `low[4] = 3`, edge 4–5: `3 > 4`? No; vertex 4: `3 ≥ 4`? No. At 3: `low[3] = 3`; edge 3–4: `3 > 3`? No; vertex 3: `3 ≥ 3`, **articulation point**.' },
        { text: 'At 1: edge 1–3: `low[3] = 3 > 1`, **bridge**; vertex 1: `3 ≥ 1`, **articulation point**. Root 0 has one child: not an articulation point. Result `([3, 7], [1, 3, 5])`, `low = [0, 0, 0, 3, 3, 3, 6]`.', state: TREE7 },
      ],
      takeaway: 'Each tree edge is judged once, from the child\'s low value, right after the child finishes.',
    },
    {
      title: 'The root needs its own rule', level: 'easy',
      problem: [{ t: 'p', text: 'Path 0–1–2 with the DFS started at 1, and triangle 0–1–2 started at 0. Apply both the non-root test and the root rule to the root.' }],
      steps: [
        { text: 'Path from 1: children 0 and 2 (the DFS reaches 2 only through 1, since there are no cross edges). Two children: **articulation point**. Correct: removing 1 separates 0 from 2.' },
        { text: 'Triangle from 0: 0 → 1 → 2, back edge 2–0. The root 0 has **one** child. Non-root test: `low[1] = 0 ≥ disc[0] = 0` would say "articulation point": wrong.' },
        { text: 'Root rule: one child, so not an articulation point. Correct: the triangle minus 0 is the edge 1–2.' },
      ],
      takeaway: 'For the root, `low[v] ≥ disc[root]` is always true and therefore meaningless; count its children instead.',
    },
    {
      title: 'Parallel edges: skip by id, not by vertex', level: 'medium',
      problem: [{ t: 'p', text: 'Edges `e0 = (0, 1)`, `e1 = (0, 1)`, `e2 = (1, 2)`. Run the DFS from 0 twice: skipping the parent **vertex**, and skipping the parent **edge id**.' }],
      steps: [
        { text: 'By vertex: at 1 (entered by e0), both e0 and e1 lead to the parent 0 and are skipped. `low[1] = disc[1] = 1 > disc[0] = 0`: e0 reported as a **bridge**. Wrong: cutting one cable leaves the other.' },
        { text: 'By id: at 1, skip e0 only. e1 leads to 0, already discovered: back edge, `low[1] = 0`. Edge e0: `0 > 0`? No. Edge e2: `low[2] = 2 > 1`: bridge.' },
        { text: 'Answer: bridges `[2]`, articulation point 1 (child 2 has `low[2] = 2 ≥ 1`). Listing 2 prints `([2], [1])`.' },
      ],
      takeaway: 'The parent edge is one specific edge; any other edge to the parent is a genuine second connection.',
    },
    {
      title: 'Blocks of the running example with the edge stack', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 4 on the running example and show when each block is closed.' }],
      steps: [
        { text: 'Push e0 (0–1), e1 (1–2); at 2 push back edge e2 (2–0). 2 finishes with `low[2] = 0`; at 1: `0 ≥ 1`? No block yet.' },
        { text: 'Push e3 (1–3), e4 (3–4), e5 (4–5); at 5 push back edge e6 (5–3); push e7 (5–6). 6 finishes: `low[6] = 6 ≥ 5`: pop down to e7: block **[7]** (the bridge).' },
        { text: '5 finishes (low 3); at 4: `3 ≥ 4`? No. 4 finishes; at 3: `3 ≥ 3`: pop e6, e5, e4: block **[4, 5, 6]** (triangle 3–4–5). 3 finishes; at 1: `3 ≥ 1`: pop e3: block **[3]** (the bridge 1–3).' },
        { text: '1 finishes (low 0); at the root 0: `0 ≥ 0` always fires: pop e2, e1, e0: block **[0, 1, 2]**. Output `[[7], [4, 5, 6], [3], [0, 1, 2]]`. Vertices 1, 3 and 5 appear in two blocks each: they are the articulation points.', state: G7 },
      ],
      takeaway: 'Blocks partition the edges; articulation points are exactly the vertices shared by blocks.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Skipping the parent vertex instead of the parent edge', blocks: [
      { t: 'p', text: 'Breaks bridges on multigraphs: `[(0, 1), (0, 1), (1, 2)]` reports 0–1 as a bridge. Store edge ids in the adjacency lists and skip `i == parent_edge`.' },
    ] },
    { kind: 'mistake', title: 'Using > for articulation points or ≥ for bridges', blocks: [
      { t: 'p', text: 'With `>`, the articulation point 3 of the running example is missed (`low[4] = disc[3] = 3`). With `≥` for bridges, the edge 3–4 is falsely reported. Edge removal keeps $u$, so a back edge to $u$ saves the subtree; vertex removal does not.' },
    ] },
    { kind: 'mistake', title: 'Applying the non-root test to the root', blocks: [
      { t: 'p', text: '`low[v] ≥ disc[root]` always holds, so every root with a child would be flagged; a triangle would get an articulation point. Count the root\'s DFS children instead.' },
    ] },
    { kind: 'mistake', title: '`low[w]` on back edges', blocks: [
      { t: 'p', text: 'Misses the bow tie\'s articulation point (measured `[]` instead of `[2]`). Use `disc[w]` for back edges and `low[v]` only for tree children.' },
    ] },
    { kind: 'misconception', title: '"Endpoints of bridges are exactly the articulation points"', blocks: [
      { t: 'p', text: 'A degree-1 endpoint is not one (vertex 6), and articulation points exist without bridges (the bow tie).' },
    ] },
    { kind: 'edge-case', title: 'Disconnected graphs, isolated vertices, n ≤ 2', blocks: [
      { t: 'list', items: [
        'Restart the DFS from every undiscovered vertex; each start is a root with its own root rule.',
        'An isolated vertex is never an articulation point; a single edge is a bridge, and neither endpoint is an articulation point.',
        'Self-loops are back edges to the vertex itself (`disc[v] = disc[u]`) and change nothing; it is simplest to drop them on input.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Recursive DFS on a large network', blocks: [
      { t: 'p', text: '"Critical connections" inputs reach $10⁵$ vertices. The recursive version fails at depth 1,000 (measured); state this and write the iterative version, or say how you would convert it. Then name the tests precisely: `low[v] > disc[u]` for bridges, `low[v] ≥ disc[u]` plus the root rule for articulation points, and the cost $Θ(n + m)$.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dfs', note: 'Low-link values are a DFS post-order computation; the same machinery as Tarjan\'s SCC algorithm ([Strongly Connected Components](#scc)), but undirected and with no stack of open vertices.' },
    { pattern: 'matrix-traversal', note: 'Grids are graphs: a land cell is an articulation point if removing it splits the island (practice problem 4).' },
    { pattern: 'union-find', note: 'The brute force (and offline variants) count components with union-find; bridges themselves need the DFS.' },
  ],

  // K — problems
  problems: [
    {
      id: 'bridges-articulation/is-bridge', title: 'Is this edge a bridge?', level: 'beginner', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'Given an undirected graph on $0 … n − 1$ as a list of `edges` (parallel edges allowed) and an index `k`, return whether removing `edges[k]` disconnects its two endpoints.' }],
      examples: [
        { input: `n = 7, edges = ${G7_EDGES}, k = 3`, output: 'True' },
        { input: `n = 7, edges = ${G7_EDGES}, k = 4`, output: 'False' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$1 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'Removing one edge can only separate its own two endpoints.',
        'Search from one endpoint without using edge `k`. Do you reach the other?',
      ],
      bruteForce: {
        idea: 'Count components with and without the edge.',
        code: `def is_bridge(n, edges, k):
    def count(skip):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        for i, (u, v) in enumerate(edges):
            if i != skip:
                parent[find(u)] = find(v)
        return len({find(x) for x in range(n)})

    return count(k) > count(-1)`,
        time: '$O(n + m log n)$ at worst', space: '$O(n)$',
      },
      optimized: {
        idea: 'One search from one endpoint that ignores edge `k` by id.',
        code: `def is_bridge(n, edges, k):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        if i != k:
            adj[u].append(v)
            adj[v].append(u)
    a, b = edges[k]
    seen, stack = {a}, [a]
    while stack:
        u = stack.pop()
        if u == b:
            return False
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return a != b`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every component of $G − e$ not containing an endpoint of $e = (a, b)$ is a component of $G$ too, so the count rises iff $a$ and $b$ end up in different components, i.e. iff $b$ is unreachable from $a$ without $e$. Removing the edge by **index** keeps a parallel copy, which correctly keeps $a$ and $b$ connected. A self-loop ($a = b$) is never a bridge.' },
      ],
      tests: [
        { input: `is_bridge(7, ${G7_EDGES}, 3)`, expected: 'True' },
        { input: `is_bridge(7, ${G7_EDGES}, 4)`, expected: 'False' },
        { input: 'is_bridge(2, [(0, 1), (1, 0)], 0)', expected: 'False' },
        { input: 'is_bridge(2, [(0, 1)], 0)', expected: 'True' },
      ],
    },
    {
      id: 'bridges-articulation/critical-connections', title: 'Critical connections in a network', level: 'easy', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'Servers $0 … n − 1$ are joined by undirected `connections` (parallel cables possible). Return every connection whose failure disconnects some pair of servers, each as `[min, max]`, sorted.' }],
      examples: [
        { input: 'n = 4, connections = [[0, 1], [1, 2], [2, 0], [1, 3]]', output: '[[1, 3]]' },
        { input: 'n = 2, connections = [[0, 1]]', output: '[[0, 1]]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$n − 1 ≤ m ≤ 10⁵$', 'the network is connected'],
      hints: [
        'A connection is critical iff it lies on no cycle.',
        'Low-link DFS: a tree edge $u$–$v$ is critical iff `low[v] > disc[u]`.',
        'Use the iterative version and skip the parent edge by id.',
      ],
      bruteForce: {
        idea: 'Remove each connection and test whether its endpoints are still connected.',
        code: `def critical_connections(n, connections):
    out = []
    for k, (a, b) in enumerate(connections):
        adj = [[] for _ in range(n)]
        for i, (u, v) in enumerate(connections):
            if i != k:
                adj[u].append(v)
                adj[v].append(u)
        seen, stack = {a}, [a]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if b not in seen:
            out.append(sorted((a, b)))
    return sorted(out)`,
        time: '$O(m(n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Iterative low-link DFS (listing 3), keep the bridges.',
        code: `${ITER}

def critical_connections(n, connections):
    bridges, _ = bridges_and_aps(n, connections)
    return sorted(sorted(connections[i]) for i in bridges)`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A critical connection is a bridge by definition. The bridge theorem (section D) shows a tree edge $u$–$v$ is a bridge iff no back edge from $v$\'s subtree reaches $u$ or above, i.e. `low[v] > disc[u]`, and back edges are never bridges. The iterative version performs the same updates in the same order as the recursive one, so it computes the same `low` values without recursion.' },
      ],
      tests: [
        { input: 'critical_connections(4, [[0, 1], [1, 2], [2, 0], [1, 3]])', expected: '[[1, 3]]' },
        { input: 'critical_connections(2, [[0, 1]])', expected: '[[0, 1]]' },
        { input: 'critical_connections(3, [[0, 1], [1, 0], [2, 1]])', expected: '[[1, 2]]' },
        { input: 'critical_connections(5, [[1, 0], [2, 0], [3, 2], [4, 2], [4, 3], [3, 0], [4, 0]])', expected: '[[0, 1]]' },
      ],
    },
    {
      id: 'bridges-articulation/critical-servers', title: 'Critical servers (articulation points)', level: 'medium', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'Same network, now servers fail. Return, in increasing order, every server whose failure (with all its cables) disconnects two of the remaining servers. The network may be disconnected; a server is critical if its failure increases the number of components among the others.' }],
      examples: [
        { input: `n = 7, edges = ${G7_EDGES}`, output: '[1, 3, 5]' },
        { input: `n = 5, edges = ${BOWTIE_EDGES}`, output: '[2]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'For a non-root $u$: does some child subtree have no back edge above $u$?',
        'That is `low[v] ≥ disc[u]` (not $>$: a back edge to $u$ itself dies with $u$).',
        'The root is critical iff it has at least two DFS children.',
      ],
      bruteForce: {
        idea: 'Remove each vertex and recount components among the rest.',
        code: `def critical_servers(n, edges):
    def count(skip):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        for u, v in edges:
            if skip not in (u, v):
                parent[find(u)] = find(v)
        return len({find(x) for x in range(n) if x != skip})

    base = count(-1)
    out = []
    for v in range(n):
        isolated = all(v not in e for e in edges)
        if count(v) > base - isolated:
            out.append(v)
    return out`,
        time: '$O(n(n + m log n))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Iterative low-link DFS; keep the articulation points.',
        code: `${ITER}

def critical_servers(n, edges):
    return bridges_and_aps(n, edges)[1]`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'By the articulation theorem, a non-root $u$ disconnects its parent from the subtree of a child $v$ iff `low[v] ≥ disc[u]`; if every child climbs strictly above $u$, nothing is disconnected. A root with two or more DFS children separates them (no cross edges), and with one child it separates nothing. Each component has its own root, so the rule is applied per component. An isolated vertex has no children and is never reported, matching the definition.' },
      ],
      tests: [
        { input: `critical_servers(7, ${G7_EDGES})`, expected: '[1, 3, 5]' },
        { input: `critical_servers(5, ${BOWTIE_EDGES})`, expected: '[2]' },
        { input: 'critical_servers(3, [(0, 1), (1, 2), (2, 0)])', expected: '[]' },
        { input: 'critical_servers(6, [(0, 1), (1, 2), (3, 4), (4, 5), (5, 3)])', expected: '[1]' },
      ],
    },
    {
      id: 'bridges-articulation/min-days-disconnect', title: 'Minimum days to disconnect an island', level: 'hard', patterns: ['dfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'A grid of 0 (water) and 1 (land). An island is a maximal 4-connected group of land. The grid is **connected** if it has exactly one island. Each day you may turn one land cell into water. Return the minimum number of days to make the grid not connected (zero islands also counts as not connected).' }],
      examples: [
        { input: 'grid = [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]]', output: '2' },
        { input: 'grid = [[1, 1, 1], [0, 1, 0]]', output: '1', explanation: 'The middle top cell is an articulation point.' },
        { input: 'grid = [[1, 0, 1]]', output: '0' },
      ],
      constraints: ['$1 ≤ rows, cols ≤ 30$'],
      hints: [
        'If the grid is already not connected, the answer is 0.',
        'Show that the answer is never more than 2: look at the top-most, then left-most land cell.',
        'The answer is 1 exactly when there is a single land cell or some land cell is an articulation point of the land graph.',
      ],
      bruteForce: {
        idea: 'Try removing nothing, every single cell, and every pair of cells; count islands each time.',
        code: `from itertools import combinations

def min_days(grid):
    R, C = len(grid), len(grid[0])
    land = [(r, c) for r in range(R) for c in range(C) if grid[r][c] == 1]

    def islands(removed):
        seen, count = set(removed), 0
        for cell in land:
            if cell not in seen:
                count += 1
                seen.add(cell)
                stack = [cell]
                while stack:
                    r, c = stack.pop()
                    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1 and (nr, nc) not in seen:
                            seen.add((nr, nc))
                            stack.append((nr, nc))
        return count

    for k in range(3):
        for removed in combinations(land, k):
            if islands(removed) != 1:
                return k
    return 3   # never reached (the answer is at most 2)`,
        time: '$O((RC)³)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Count islands; if exactly one, run the articulation-point DFS on the land cells.',
        code: `${ITER}

def min_days(grid):
    R, C = len(grid), len(grid[0])
    ids = {}
    for r in range(R):
        for c in range(C):
            if grid[r][c] == 1:
                ids[(r, c)] = len(ids)
    edges = []
    for (r, c), i in ids.items():
        for nr, nc in ((r + 1, c), (r, c + 1)):
            if (nr, nc) in ids:
                edges.append((i, ids[(nr, nc)]))
    n = len(ids)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    islands = n
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            islands -= 1
    if islands != 1:
        return 0
    if n == 1:
        return 1
    _, aps = bridges_and_aps(n, edges)
    return 1 if aps else 2`,
        time: '$Θ(RC)$', space: '$Θ(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Answer ≤ 2.** Let $x$ be the top-most, then left-most land cell; its up and left neighbours are water, so it has at most two land neighbours (right and down). If the island has at least 4 cells, removing those neighbours leaves $x$ alone plus at least one other cell: two islands. With 1 cell, removing it gives zero islands (1 day). With 2 cells, removing both gives zero islands. With 3 cells (a line or an L), the middle cell is an articulation point.' },
        { t: 'p', text: '**Answer 1 iff** a single removal disconnects: either the island is one cell (zero islands remain) or some cell\'s removal splits the remaining land, which is the definition of an articulation point of the land graph (cells as vertices, 4-neighbour adjacency). Otherwise the answer is 2 by the bound. The grid graph has $O(RC)$ vertices and edges, so the whole method is linear.' },
      ],
      tests: [
        { input: 'min_days([[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]])', expected: '2' },
        { input: 'min_days([[1, 1, 1], [0, 1, 0]])', expected: '1' },
        { input: 'min_days([[1, 0, 1]])', expected: '0' },
        { input: 'min_days([[1]])', expected: '1' },
        { input: 'min_days([[1, 1]])', expected: '2' },
        { input: 'min_days([[0]])', expected: '0' },
      ],
    },
    {
      id: 'bridges-articulation/largest-resilient-group', title: 'Largest group that survives any single cable failure', level: 'interview', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'Servers $0 … n − 1$, undirected cables `edges` (parallel cables allowed). A set of servers is **resilient** if every two of them remain connected after any one cable fails. Return the size of the largest resilient set.' }],
      examples: [
        { input: `n = 7, edges = ${G7_EDGES}`, output: '3' },
        { input: 'n = 4, edges = [(0, 1), (1, 2), (2, 3)]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'Which single failures can separate two servers at all?',
        'Only bridges. Delete them; what are the pieces?',
        'The pieces are the 2-edge-connected components; return the largest.',
      ],
      bruteForce: {
        idea: 'Two servers are resilient together iff they are in the same component of $G$ and of every $G − e$. Label each vertex by its component in all $m + 1$ graphs; equal label tuples form the groups.',
        code: `def largest_resilient_group(n, edges):
    def labels(skip):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        for i, (u, v) in enumerate(edges):
            if i != skip:
                parent[find(u)] = find(v)
        return [find(x) for x in range(n)]

    all_labels = [labels(k) for k in range(-1, len(edges))]
    groups = {}
    for v in range(n):
        key = tuple(lab[v] for lab in all_labels)
        groups[key] = groups.get(key, 0) + 1
    return max(groups.values())`,
        time: '$O(m(n + m log n))$', space: '$O(nm)$',
      },
      optimized: {
        idea: 'Bridges by the low-link DFS, then the largest component of the graph without bridges.',
        code: `${ITER}

def largest_resilient_group(n, edges):
    bridges = set(bridges_and_aps(n, edges)[0])
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        if i not in bridges:
            adj[u].append(v)
            adj[v].append(u)
    seen, best = [False] * n, 0
    for s in range(n):
        if not seen[s]:
            seen[s] = True
            stack, size = [s], 0
            while stack:
                u = stack.pop()
                size += 1
                for v in adj[u]:
                    if not seen[v]:
                        seen[v] = True
                        stack.append(v)
            best = max(best, size)
    return best`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The relation "connected in $G$ and in every $G − e$" is an equivalence (intersection of the "same component" relations of $m + 1$ graphs), so resilient sets are subsets of its classes and the answer is the largest class. These classes are the 2-edge-connected components: if $u$ and $v$ are joined in $G$ without bridges, removing a non-bridge disconnects nothing and removing a bridge leaves their path intact; if they are in different components of $G$ minus its bridges (but connected in $G$), the bridge-tree path between their pieces contains a bridge, whose removal separates them. Vertices in different components of $G$ are never together.' },
      ],
      tests: [
        { input: `largest_resilient_group(7, ${G7_EDGES})`, expected: '3' },
        { input: 'largest_resilient_group(4, [(0, 1), (1, 2), (2, 3)])', expected: '1' },
        { input: 'largest_resilient_group(3, [(0, 1), (1, 0), (1, 2)])', expected: '2' },
        { input: `largest_resilient_group(5, ${BOWTIE_EDGES})`, expected: '5' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'Low-link DFS from 0, neighbours in edge order. What does this print?' }], code: `edges = [(0, 1), (1, 2), (2, 3), (3, 1)]
adj = [[] for _ in range(4)]
for i, (u, v) in enumerate(edges):
    adj[u].append((v, i))
    adj[v].append((u, i))
disc, low = [-1] * 4, [0] * 4
t = [0]
def dfs(u, pe):
    disc[u] = low[u] = t[0]
    t[0] += 1
    for v, i in adj[u]:
        if i == pe:
            continue
        if disc[v] == -1:
            dfs(v, i)
            low[u] = min(low[u], low[v])
        else:
            low[u] = min(low[u], disc[v])
dfs(0, -1)
print(disc, low)`, answer: '[0, 1, 2, 3] [0, 1, 1, 1]',
        why: 'Path 0 → 1 → 2 → 3; the back edge 3–1 gives `low[3] = 1`, which propagates to 2. Vertex 1 keeps `low[1] = 1 > disc[0] = 0`, so 0–1 is a bridge and 1 is an articulation point (`low[2] = 1 ≥ disc[1]`).' },
      { type: 'truefalse', id: 'kc-cycle', prompt: [{ t: 'p', text: 'An edge is a bridge if and only if it lies on no cycle.' }], answer: true, why: 'On a cycle, the rest of the cycle reconnects its endpoints; on no cycle, another path between the endpoints would close a cycle with it.' },
      { type: 'mcq', id: 'kc-root', prompt: [{ t: 'p', text: 'When is the DFS root an articulation point?' }], options: [
        { text: 'When it has at least two children in the DFS tree.', correct: true, why: 'Undirected DFS has no cross edges, so different child subtrees connect only through the root.' },
        { text: 'When some child has `low[v] ≥ disc[root]`.', correct: false, why: 'That always holds (`disc[root]` is the smallest time), so it would flag every root, including a triangle\'s.' },
        { text: 'When it has degree at least 2.', correct: false, why: 'A triangle\'s root has degree 2 and is not an articulation point.' },
        { text: 'Never: the root has no parent to be cut off from.', correct: false, why: 'The middle of a path, used as root, separates its two sides.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-strict', prompt: [{ t: 'p', text: 'Why is the bridge test strict (`low[v] > disc[u]`) while the articulation test is not (`low[v] ≥ disc[u]`)?' }], options: [
        { text: 'A back edge from $v$\'s subtree to $u$ itself keeps the subtree attached when the edge $u$–$v$ is removed, but not when $u$ is removed.', correct: true, why: 'Vertex removal deletes every edge at $u$, including that back edge.' },
        { text: 'It is a convention; both work with either comparison.', correct: false, why: 'The running example breaks both swaps: 3 is missed with $>$, 3–4 is falsely a bridge with $≥$.' },
        { text: 'Because articulation points are rarer than bridges.', correct: false, why: 'Not true in general (the bow tie has an articulation point and no bridge), and irrelevant.' },
        { text: 'Because `low` is computed differently for vertices and edges.', correct: false, why: 'The same `low` values serve both tests.' },
      ] },
      { type: 'mcq', id: 'mcq-parallel', prompt: [{ t: 'p', text: 'Edges `(0, 1), (0, 1), (1, 2)`. A DFS that skips "the neighbour equal to the parent" reports which wrong answer?' }], options: [
        { text: 'That 0–1 is a bridge.', correct: true, why: 'Both parallel edges are skipped at 1, so `low[1] = disc[1] > disc[0]`.' },
        { text: 'That 1–2 is not a bridge.', correct: false, why: '1–2 is a true bridge and is still reported.' },
        { text: 'That 0 is an articulation point.', correct: false, why: '0 is the root with one child; the root rule is unaffected.' },
        { text: 'No wrong answer: parent-vertex skipping is fine.', correct: false, why: 'Fine for articulation points, wrong for bridges in multigraphs.' },
      ] },
      { type: 'complexity', id: 'cx-lowlink', prompt: [{ t: 'p', text: 'Finding all bridges and articulation points with the low-link DFS on adjacency lists:' }], options: [
        { text: '$Θ(n + m)$', correct: true, why: 'One DFS; every edge examined twice with $O(1)$ work.' },
        { text: '$Θ(m(n + m))$', correct: false, why: 'That is the remove-and-recount brute force.' },
        { text: '$Θ(n · m)$', correct: false, why: 'No per-vertex search is needed.' },
        { text: '$Θ((n + m) log n)$', correct: false, why: 'No sorting or heaps involved.' },
      ] },
      { type: 'mcq', id: 'mcq-lowback', prompt: [{ t: 'p', text: 'On a back edge $u$–$w$, why use `disc[w]` rather than `low[w]`?' }], options: [
        { text: '`low[w]` may describe climbing through a different block via $w$, which can hide an articulation point (the bow tie).', correct: true, why: 'Measured: with `low[w]` the bow tie reports no articulation point instead of 2.' },
        { text: '`low[w]` is not yet computed when the back edge is seen.', correct: false, why: 'It holds a partial value already; the issue is what that value means, not whether it exists.' },
        { text: '`disc[w]` is faster to read.', correct: false, why: 'Both are array reads.' },
        { text: 'There is no difference.', correct: false, why: 'There is for articulation points; bridges happen to survive.' },
      ] },
      { type: 'mcq', id: 'mcq-bridgeap', prompt: [{ t: 'p', text: 'Which statement is true?' }], options: [
        { text: 'A graph can have articulation points but no bridges.', correct: true, why: 'The bow tie: vertex 2 is an articulation point; every edge is on a triangle.' },
        { text: 'Both endpoints of a bridge are articulation points.', correct: false, why: 'Not if an endpoint has degree 1 (vertex 6 in the running example).' },
        { text: 'A graph with no articulation point has no bridge.', correct: false, why: 'A single edge on two vertices has no articulation point but is a bridge.' },
        { text: 'Every vertex of a cycle is an articulation point.', correct: false, why: 'Removing one vertex of a cycle leaves a path: still connected.' },
      ] },
    ],
    conceptual: [
      { id: 'con-bridge', question: 'Define low[u] and prove that a tree edge u–v (v a child) is a bridge iff low[v] > disc[u].',
        modelAnswer: [{ t: 'p', text: '`low[u]` is the minimum discovery time reachable from $u$ by tree edges downward and then at most one back edge (excluding the tree edge to the parent). Undirected DFS has only tree and back edges, so the only edges leaving $v$\'s subtree are $u$–$v$ and back edges to ancestors. If `low[v] ≤ disc[u]`, a back edge from the subtree reaches $u$ or a proper ancestor, closing a cycle through $u$–$v$: not a bridge. If `low[v] > disc[u]`, every back edge from the subtree lands inside the subtree, so $u$–$v$ is the only edge out: removing it disconnects $v$ from $u$. Back edges are on cycles and never bridges.' }],
        rubric: ['Correct low definition (parent edge excluded).', 'Uses "no cross edges in undirected DFS".', 'Both directions of the equivalence.'] },
      { id: 'con-ap', question: 'State the articulation-point conditions for root and non-root vertices and explain each with a counterexample to the naive alternative.',
        modelAnswer: [{ t: 'p', text: 'Non-root $u$: some child $v$ has `low[v] ≥ disc[u]`, meaning $v$\'s subtree cannot reach a proper ancestor of $u$ without $u$. Using $>$ would miss vertex 3 in two triangles joined by a bridge (`low[4] = disc[3]`). Root: at least two DFS children, since child subtrees connect only through the root (no cross edges). Applying the non-root test to the root flags the root of a triangle, because `low[v] ≥ disc[root]` always holds.' }],
        rubric: ['Both conditions stated precisely.', 'Why ≥ (back edge to $u$ dies with $u$).', 'Root counterexample.'] },
      { id: 'con-components', question: 'What are 2-edge-connected components and biconnected components, and how does one DFS find each?',
        modelAnswer: [{ t: 'p', text: '2-edge-connected components are the connected components after deleting all bridges; inside one, every pair survives any single edge failure, and contracting them gives the bridge tree. Find the bridges by the low-link DFS, then label components. Biconnected components (blocks) are maximal subgraphs without an articulation point; they partition the edges, and articulation points belong to several. Push edges on a stack during the DFS; when a child $v$ of $u$ finishes with `low[v] ≥ disc[u]` (also at the root), pop down to $u$–$v$ to output one block. Both are $Θ(n + m)$.' }],
        rubric: ['Correct definitions (edges vs vertices partitioned).', 'Bridge tree.', 'Edge-stack popping rule.'] },
    ],
    codingExercises: [
      { id: 'ex-low', prompt: [{ t: 'p', text: 'Write `low_values(n, edges)` returning `(disc, low)` for a DFS from vertex 0 that visits neighbours in edge order (edge ids increasing) and restarts from the smallest undiscovered vertex. Skip the parent edge by id.' }],
        starterCode: `def low_values(n, edges):
    # your code here
    pass`,
        solution: `def low_values(n, edges):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    disc, low, t = [-1] * n, [0] * n, 0
    for s in range(n):
        if disc[s] != -1:
            continue
        disc[s] = low[s] = t
        t += 1
        stack = [(s, -1, 0)]
        while stack:
            u, pe, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, pe, i + 1)
                v, eid = adj[u][i]
                if eid == pe:
                    continue
                if disc[v] == -1:
                    disc[v] = low[v] = t
                    t += 1
                    stack.append((v, eid, 0))
                else:
                    low[u] = min(low[u], disc[v])
            else:
                stack.pop()
                if stack:
                    p = stack[-1][0]
                    low[p] = min(low[p], low[u])
    return disc, low`,
        tests: [
          { input: `low_values(7, ${G7_EDGES})`, expected: '([0, 1, 2, 3, 4, 5, 6], [0, 0, 0, 3, 3, 3, 6])' },
          { input: 'low_values(2, [(0, 1), (0, 1)])', expected: '([0, 1], [0, 0])' },
          { input: 'low_values(3, [(1, 2)])', expected: '([0, 1, 2], [0, 1, 2])' },
        ] },
      { id: 'ex-biconnected', prompt: [{ t: 'p', text: 'Write `is_biconnected(n, edges)` for $n ≥ 2$: the graph is connected and has no articulation point.' }],
        starterCode: `def is_biconnected(n, edges):
    # your code here
    pass`,
        solution: `${ITER}

def is_biconnected(n, edges):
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
    return len(seen) == n and not bridges_and_aps(n, edges)[1]`,
        tests: [
          { input: 'is_biconnected(3, [(0, 1), (1, 2), (2, 0)])', expected: 'True' },
          { input: `is_biconnected(5, ${BOWTIE_EDGES})`, expected: 'False' },
          { input: 'is_biconnected(2, [(0, 1)])', expected: 'True' },
          { input: 'is_biconnected(3, [(0, 1)])', expected: 'False' },
        ] },
      { id: 'ex-count-2ecc', prompt: [{ t: 'p', text: 'Write `count_two_edge_components(n, edges)`: the number of 2-edge-connected components (isolated vertices count as one each). Hint: in a forest, components = vertices − edges.' }],
        starterCode: `def count_two_edge_components(n, edges):
    # your code here
    pass`,
        solution: `${ITER}

def count_two_edge_components(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    components = n
    for u, v in edges:
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            components -= 1
    bridges = len(bridges_and_aps(n, edges)[0])
    return components + bridges       # each bridge-tree edge separates two pieces`,
        tests: [
          { input: `count_two_edge_components(7, ${G7_EDGES})`, expected: '3' },
          { input: 'count_two_edge_components(4, [(0, 1), (1, 2), (2, 3)])', expected: '4' },
          { input: 'count_two_edge_components(3, [])', expected: '3' },
          { input: `count_two_edge_components(5, ${BOWTIE_EDGES})`, expected: '1' },
        ] },
    ],
    masteryChallenge: {
      id: 'bridges-articulation/min-edges-bridgeless', title: 'Fewest new cables so that no single cable is critical', level: 'interview', patterns: ['dfs'],
      statement: [
        { t: 'p', text: 'A **connected** undirected network on $0 … n − 1$ (parallel cables allowed). Return the minimum number of new cables (between any two servers) after which the network has **no bridge**. Run in $Θ(n + m)$ and prove the formula.' },
      ],
      examples: [
        { input: `n = 7, edges = ${G7_EDGES}`, output: '1', explanation: 'The bridge tree is a path A–B–C with two leaves; one cable from 6 to 0 puts both bridges on a cycle.' },
        { input: 'n = 4, edges = [(0, 1), (0, 2), (0, 3)]', output: '2', explanation: 'A star with three leaves: ⌈3/2⌉ = 2.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$n − 1 ≤ m ≤ 2 × 10⁵$', 'connected'],
      hints: [
        'Contract the 2-edge-connected components: the bridges form a tree. What must a new cable do for each bridge?',
        'Each **leaf** of the bridge tree hangs by one bridge; some new cable must have an endpoint in it. So at least ⌈L/2⌉ cables for $L$ leaves.',
        'Show ⌈L/2⌉ suffices: list the leaves in DFS order of the bridge tree and join leaf $i$ to leaf $i + ⌊L/2⌋$.',
      ],
      bruteForce: {
        idea: 'Try adding $k = 0, 1, 2, …$ cables over all choices of vertex pairs until no bridge is left.',
        code: `from itertools import combinations

def min_new_cables(n, edges):
    def has_bridge(es):
        for k in range(len(es)):
            parent = list(range(n))

            def find(x):
                while parent[x] != x:
                    x = parent[x]
                return x

            for i, (u, v) in enumerate(es):
                if i != k:
                    parent[find(u)] = find(v)
            if find(es[k][0]) != find(es[k][1]):
                return True
        return False

    pairs = list(combinations(range(n), 2))
    for k in range(len(pairs) + 1):
        for extra in combinations(pairs, k):
            if not has_bridge(list(edges) + list(extra)):
                return k`,
        time: 'exponential in $n$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Bridges by the low-link DFS; label 2-edge-connected components; count components of degree 1 in the bridge tree; answer ⌈L/2⌉ (0 if there is no bridge).',
        code: `${ITER}

def min_new_cables(n, edges):
    bridges = bridges_and_aps(n, edges)[0]
    if not bridges:
        return 0
    bset = set(bridges)
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        if i not in bset:
            adj[u].append(v)
            adj[v].append(u)
    comp, c = [-1] * n, 0
    for s in range(n):
        if comp[s] == -1:
            comp[s] = c
            stack = [s]
            while stack:
                u = stack.pop()
                for v in adj[u]:
                    if comp[v] == -1:
                        comp[v] = c
                        stack.append(v)
            c += 1
    degree = [0] * c
    for i in bridges:
        u, v = edges[i]
        degree[comp[u]] += 1
        degree[comp[v]] += 1
    leaves = degree.count(1)
    return (leaves + 1) // 2`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction.** Edges inside a 2-edge-connected component are on cycles and stay non-bridges whatever is added. A bridge $b$ becomes a non-bridge exactly when some new cable joins the two sides of $b$ (that cable plus a path through $b$ forms a cycle; without such a cable the sides still meet only at $b$). So we need a set of cables such that every edge of the bridge tree $T$ is crossed by some cable (a cable between servers is a cable between their tree nodes).' },
        { t: 'p', text: '**Lower bound.** A leaf of $T$ is separated from the rest by its single bridge, so some cable has an endpoint in it; one cable has two endpoints, so at least $⌈L/2⌉$ cables. ($T$ has at least one edge here, hence $L ≥ 2$.)' },
        { t: 'p', text: '**Upper bound.** If $L = 2$, $T$ is a path and one cable between its two leaves crosses every edge. Otherwise root $T$ at a non-leaf node, list the leaves $ℓ₀, …, ℓ_(L−1)$ in DFS order, let $h = ⌊L/2⌋$, and add cables $ℓᵢ$–$ℓᵢ₊ₕ$ for $i < h$, plus $ℓ_(L−1)$–$ℓ₀$ if $L$ is odd: $⌈L/2⌉$ cables. Take any tree edge; the side away from the root is a subtree, and its leaves form a contiguous block $B$ of the DFS order with $1 ≤ |B| ≤ L − 1$ (both sides of a tree edge contain a leaf of $T$; the root side does because the root is not a leaf). If no cable crossed this edge, $B$ would be closed under the pairing. A contiguous block containing some $ℓᵢ$ with $i < h$ and its partner $ℓᵢ₊ₕ$ contains every index between them, then their partners, and so on until it covers $ℓ₀ … ℓ₂ₕ₋₁$, and $ℓ_(L−1)$ through the extra cable when $L$ is odd: all leaves. Contradiction, so every bridge is crossed. ∎ (This is the Eswaran–Tarjan construction; fuzzed against the exhaustive brute force on 3,000 random connected graphs with up to 6 vertices.)' },
      ],
      tests: [
        { input: `min_new_cables(7, ${G7_EDGES})`, expected: '1' },
        { input: 'min_new_cables(4, [(0, 1), (0, 2), (0, 3)])', expected: '2' },
        { input: 'min_new_cables(1, [])', expected: '0' },
        { input: 'min_new_cables(3, [(0, 1), (1, 2), (2, 0)])', expected: '0' },
        { input: 'min_new_cables(2, [(0, 1)])', expected: '1' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Bridge:** edge whose removal increases the number of components ⇔ on no cycle. **Articulation point:** vertex whose removal does. Different notions (bow tie: an articulation point, no bridges; a degree-1 bridge endpoint is not one).',
      '**Undirected DFS** has only tree and back edges, so a subtree is left only by its parent edge and back edges to ancestors.',
      '**low[u]** = min of `disc[u]`, `disc[w]` over back edges $u$–$w$, `low[v]` over tree children. Skip the parent **edge id** (parallel edges); use `disc[w]`, not `low[w]`, on back edges (bow tie).',
      '**Bridge test:** tree edge $u$–$v$ is a bridge iff `low[v] > disc[u]`. Back edges are never bridges.',
      '**Articulation test:** non-root $u$ iff some child has `low[v] ≥ disc[u]` (≥: a back edge to $u$ dies with $u$); the **root** iff it has ≥ 2 DFS children.',
      '**$Θ(n + m)$**, one DFS for both; brute force is $Θ(m(n + m))$ (5.2 s vs 0.0065 s at $n = 1000$, $m = 3000$). Write it iteratively: recursion fails at depth 1,000.',
      '**2-edge-connected components** = components without bridges; contracted, they form the **bridge tree**. Making a connected graph bridgeless needs $⌈L/2⌉$ new edges for $L$ leaves.',
      '**Biconnected components** [Advanced]: edge stack, pop a block when `low[v] ≥ disc[u]` (root included); blocks partition edges, articulation points are shared.',
    ],
    complexity: [
      { operation: 'bridges + articulation points', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'One DFS, each edge examined twice.' },
      { operation: 'brute force', worst: '$Θ(m(n + m))$', space: '$O(n + m)$', why: 'One recount per removed edge (or vertex).' },
      { operation: 'blocks / bridge tree', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'DFS plus a stack or a labelling pass.' },
    ],
    templates: [
      { id: 'tpl-recursive', title: 'Low-link DFS (recursive core)', code: `def dfs(u, parent_edge):
    disc[u] = low[u] = timer[0]
    timer[0] += 1
    children = 0
    for v, i in adj[u]:
        if i == parent_edge:
            continue
        if disc[v] == -1:
            children += 1
            dfs(v, i)
            low[u] = min(low[u], low[v])
            if low[v] > disc[u]:
                bridges.append(i)
            if parent_edge != -1 and low[v] >= disc[u]:
                is_ap[u] = True
        else:
            low[u] = min(low[u], disc[v])
    if parent_edge == -1 and children >= 2:
        is_ap[u] = True` },
      { id: 'tpl-iterative', title: 'Low-link DFS (iterative)', code: ITER },
    ],
  },

  flashcards: [
    { id: 'fc-bridge', front: 'Bridge?', back: 'An edge whose removal increases the number of components; equivalently, an edge on no cycle.' },
    { id: 'fc-ap', front: 'Articulation point?', back: 'A vertex whose removal (with its edges) increases the number of components among the rest.' },
    { id: 'fc-low', front: 'low[u]?', back: 'Smallest `disc` reachable by tree edges down then at most one back edge; parent edge excluded.' },
    { id: 'fc-bridge-test', front: 'Bridge test?', back: 'Tree edge $u$–$v$: `low[v] > disc[u]`.' },
    { id: 'fc-ap-test', front: 'Articulation test (non-root)?', back: 'Some child $v$ with `low[v] ≥ disc[u]`.' },
    { id: 'fc-root', front: 'Root rule?', back: 'The root is an articulation point iff it has at least two DFS children.' },
    { id: 'fc-strict', front: 'Why > for bridges but ≥ for vertices?', back: 'A back edge to $u$ survives removing the edge $u$–$v$ but not removing $u$.' },
    { id: 'fc-parallel', front: 'Parallel edges in the low-link DFS?', back: 'Skip the parent by edge id; the other copy is a back edge, so the pair is not a bridge.' },
    { id: 'fc-lowback', front: 'Back edge update?', back: '`low[u] = min(low[u], disc[w])`; `low[w]` misses the bow tie\'s articulation point.' },
    { id: 'fc-nocross', front: 'Why does the theory work only for undirected DFS?', back: 'No cross edges: a subtree leaves only through its parent edge or back edges to ancestors.' },
    { id: 'fc-2ecc', front: '2-edge-connected components?', back: 'Components after deleting bridges; contracted they form the bridge tree.' },
    { id: 'fc-blocks', front: 'Biconnected components?', back: 'Maximal subgraphs without articulation points; partition the edges; found with an edge stack.' },
  ],
};
