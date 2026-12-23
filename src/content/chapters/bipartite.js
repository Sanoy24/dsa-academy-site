// Chapter 56 · Bipartite Graphs. Data only (schema v1).
// Builds on the BFS chapter (layers, the fact that an edge joins layers differing by at most one,
// parent pointers) and the DFS chapter (iterative DFS, recursion limit); uses chapter 55's union-find.
// Contents: definition and examples; 2-colouring by BFS and DFS over every component (colouring is
// forced up to a swap per component, so there are 2^c colourings); the theorem "bipartite iff no odd
// cycle" with proofs of both directions; extracting an odd cycle from a same-layer BFS edge; two
// union-find variants (merge neighbours; parity union-find for edges arriving online).
// [Advanced]: bipartite matching (augmenting paths, Kuhn's algorithm, Berge, König, Hall,
// Hopcroft-Karp) as the forward link. Static diagrams only.

const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, ...extra });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const A = (values) => ({ kind: 'array', values });
const Q = (values) => ({ kind: 'queue', values });

const C4 = GR(['0', '1', '2', '3'], [['0', '1'], ['1', '2'], ['2', '3'], ['3', '0']], { highlight: ['0', '2'] });
const C5 = GR(['0', '1', '2', '3', '4'], [['0', '1'], ['1', '2'], ['2', '3'], ['3', '4'], ['4', '0']], { highlight: ['2', '3'] });
// Running example: bipartite, two components.
const EX = GR(['0', '1', '2', '3', '4', '5', '6'], [['0', '1'], ['0', '3'], ['1', '2'], ['2', '3'], ['3', '4'], ['5', '6']], { highlight: ['0', '2', '4', '5'] });

export default {
  schemaVersion: 1,
  id: 'bipartite',

  // A — objectives
  objectives: [
    'Define a **bipartite** graph and recognise bipartite structure in problems (two kinds of objects, "opposite teams", chessboard parity).',
    'Test bipartiteness by **2-colouring** with BFS or DFS over **every** component in $O(n + m)$, and explain why the colouring is forced (unique up to swapping colours in each component).',
    'Prove the theorem: a graph is bipartite **if and only if** it has no odd cycle, both directions.',
    '**Extract an odd cycle** as a certificate when the test fails, from a BFS edge inside one layer.',
    'Use **union-find** for bipartiteness, including the **parity** variant that finds the first edge breaking bipartiteness as edges arrive.',
    'Know what a **matching** is and solve maximum bipartite matching with augmenting paths (Kuhn\'s algorithm) [Advanced].',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    bfs: 'You need BFS from a source with a FIFO queue, distances `dist[v]` and `parent[v]`, and the layer property: an edge joins two vertices whose distances differ by at most 1. The odd-cycle proof rests on that property.',
    dfs: 'You need DFS as an alternative traversal (recursive and iterative with an explicit stack), the fact that a full traversal restarts from every unvisited vertex, and Python\'s recursion limit of about 1000 frames.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A school wants to split pupils into two teams so that no two pupils who argue are on the same team. Each argument is an edge. Put the first pupil on team A; everyone they argue with must go to team B; everyone **those** pupils argue with must go to A; and so on. Either this forced assignment never contradicts itself and we have our teams, or at some point two pupils who argue are pushed onto the same team. The second case happens exactly when somewhere there is a ring of an **odd** number of pupils, each arguing with the next: around a ring of three, A, B and then the third pupil must differ from both.' },
    { t: 'p', text: 'Graphs that can be split this way are called **bipartite**. They model every "two kinds of things" situation (workers and jobs, students and courses, users and items) and many parity arguments (the squares of a chessboard, the moves of a puzzle that always change some parity). Testing for them is one BFS; the interesting part is proving that the test is exact and producing the odd ring as evidence when it fails.' },
    { t: 'predict', prompt: 'A cycle with 6 vertices, and a cycle with 7 vertices: how many of the two can be split into two teams with every edge between the teams?', accept: ['1'], numeric: true, placeholder: 'a count', explain: '**1**: the 6-cycle alternates A B A B A B and closes correctly; the 7-cycle alternates A B A B A B A and the last vertex is adjacent to the first, both A. Even cycles are bipartite, odd cycles are not: that is the whole theorem of section D in miniature.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'definition', title: 'Bipartite graphs and 2-colourings', label: 'essential',
      blocks: [
        { t: 'p', text: 'An undirected graph is **bipartite** if its vertices can be split into two sets $L$ and $R$ (the **sides** or **parts**) so that every edge has one end in $L$ and one in $R$. Equivalently, it has a **proper 2-colouring**: a colour 0 or 1 for each vertex such that every edge joins different colours. (A directed graph is called bipartite when its underlying undirected graph is; direction plays no role.)' },
        { t: 'figure', diagram: EX, caption: 'The running example: edges 0–1, 0–3, 1–2, 2–3, 3–4, 5–6. Highlighted ${0, 2, 4, 5}$ form one side, ${1, 3, 6}$ the other; every edge crosses. It has two components, so it has $2² = 4$ proper 2-colourings (swap either component independently).' },
        { t: 'list', items: [
          '**Bipartite:** every tree (colour by depth parity), every even cycle, every grid graph (colour cell $(r, c)$ by $(r + c) % 2$, the chessboard), every graph with no edges, any "two kinds of objects" graph (workers–jobs).',
          '**Not bipartite:** a triangle, every odd cycle, any graph containing one, and any graph with a self-loop (a vertex would need a colour different from its own).',
          '**Number of colourings.** In a connected bipartite graph the colouring is **forced** once one vertex is coloured (next section), so there are exactly 2. A bipartite graph with $c$ components has $2ᶜ$; a non-bipartite one has 0.',
        ] },
        { t: 'p', text: 'Brute force would try all $2ⁿ$ colourings. Measured on odd cycles (not bipartite, so the search must exhaust them), that took 0.04 s, 0.15 s and 0.74 s for $n = 15, 17, 19$: four times longer for every two vertices. The BFS test below took under 0.0002 s on each.' },
      ],
    },
    {
      id: 'colouring', title: '2-colouring by BFS: the colours are forced', label: 'essential',
      blocks: [
        { t: 'p', text: 'Pick an uncoloured vertex $s$, colour it 0, and run BFS: when a vertex $u$ is popped, each uncoloured neighbour gets colour $1 − colour[u]$ and is queued; a neighbour that already has the **same** colour as $u$ is a conflict, and the graph is not bipartite. When the queue empties, restart from the next uncoloured vertex: each restart colours one more component (listing 1). Every vertex is queued once and every list scanned once: $O(n + m)$.' },
        { t: 'callout', tone: 'proof', title: 'The test is exact', blocks: [
          { t: 'p', text: '**If it finishes without a conflict, the colouring is proper.** Every edge $u$–$v$ is examined from both ends. When the second of the two endpoints is popped, both are coloured, and the conflict test would have fired if their colours were equal. So every edge joins different colours.' },
          { t: 'p', text: '**If it reports a conflict, no proper 2-colouring exists.** In any proper 2-colouring, walking along an edge flips the colour, so the colour of a vertex $v$ is $colour(s)$ flipped once per edge along **any** path from $s$. The BFS assigns colours exactly this way along tree paths, so within the component of $s$ it built the only colouring with $colour(s) = 0$ (the other one is its swap). A conflict means this forced colouring is not proper, so neither is its swap, and no proper colouring exists. ∎' },
        ] },
        { t: 'p', text: '**DFS works the same way** (listing 3): only the order in which forced colours are assigned changes. In Python use an explicit stack; a recursive version nests one call per vertex along a long path and hits the recursion limit near 1000.' },
        { t: 'callout', tone: 'warning', title: 'Every component, not just vertex 0', blocks: [
          { t: 'p', text: 'A search from vertex 0 colours only its component. The graph is bipartite only if **every** component is, so the outer loop over all uncoloured vertices is essential. A graph with a triangle among vertices 5, 6, 7 and nothing attached to vertex 0 is reported bipartite by a single search from 0.' },
        ] },
      ],
    },
    {
      id: 'theorem', title: 'Theorem: bipartite if and only if there is no odd cycle', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: '(⇒) A bipartite graph has no odd cycle', blocks: [
          { t: 'p', text: 'Let $v₀, v₁, …, vₖ = v₀$ be a cycle of length $k$ in a graph with a proper 2-colouring. Each edge flips the colour, so after $k$ edges the colour has flipped $k$ times. We are back at $v₀$, with its original colour, so $k$ is even. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: '(⇐) A graph with no odd cycle is bipartite', blocks: [
          { t: 'p', text: 'Work in one connected component (components are independent). Run BFS from any vertex $s$ and colour each vertex by the parity of its distance: $colour(v) = dist(v) % 2$. We show that this colouring is proper unless an odd cycle exists.' },
          { t: 'p', text: 'Take any edge $u$–$v$. By the BFS layer property, $|dist(u) − dist(v)| ≤ 1$. If they differ by 1, the parities differ: fine. Otherwise $dist(u) = dist(v) = d$. Follow BFS parent pointers from $u$ and from $v$ upwards; both chains climb one layer per step, so after the same number of steps $j$ they first meet at a common vertex $w$ (at the latest at $s$). The two chains from $w$ down to $u$ and to $v$ share only $w$ (they first meet there), so the path $w ⇝ u$ (length $j$), the edge $u$–$v$, and the path $v ⇝ w$ (length $j$) form a **cycle of length $2j + 1$**: odd. So with no odd cycle, every edge joins layers of different parity, and the parity colouring is proper. ∎' },
        ] },
        { t: 'p', text: 'The proof is constructive in both directions: a successful BFS hands you the two sides (the layer parities), and a failed one hands you an odd cycle (next section). This pair of certificates is why bipartiteness is "easy": a yes answer and a no answer can both be checked quickly by anyone.' },
        { t: 'figure', diagram: C5, caption: 'BFS from 0 on the 5-cycle: layers ${0}$, ${1, 4}$, ${2, 3}$. The edge 2–3 (highlighted ends) joins two vertices of layer 2. Climbing parents from 2 and 3: $2 → 1 → 0$ and $3 → 4 → 0$ meet at 0 after $j = 2$ steps, giving the cycle 2, 1, 0, 4, 3 of length $2 · 2 + 1 = 5$.' },
      ],
    },
    {
      id: 'odd-cycle', title: 'Extracting the odd cycle', label: 'essential',
      blocks: [
        { t: 'p', text: 'Listing 2 turns the proof into code. Run BFS with `dist` and `parent`. When an edge $u$–$v$ with `dist[u] == dist[v]` is found, keep two lists, starting `[u]` and `[v]`, and extend both by their parents in lockstep until their last elements are equal (the meeting vertex $w$). The cycle is the first list followed by the second one reversed without its repeated $w$. Climbing costs at most the depth of the BFS tree, $O(n)$, on top of the $O(n + m)$ search.' },
        { t: 'list', items: [
          '**Why same layer, not same colour?** In BFS the two tests are equivalent: adjacent vertices have distances differing by at most 1, so equal parity means equal distance. With DFS colours, a conflict edge can join vertices whose tree depths differ by any even amount; the cycle is then the tree path between them plus the edge, which is also odd, but the climbing must start from the deeper end.',
          '**Self-loop:** `u == v` gives the cycle `[u]` of length 1, odd.',
          '**Parallel edges** form a 2-cycle, which is even: they never make a graph non-bipartite.',
          '**Shortest odd cycle?** The cycle found is not necessarily the shortest odd cycle in the graph; finding that needs a BFS from every vertex, $O(n(n + m))$.',
        ] },
      ],
    },
    {
      id: 'union-find', title: 'Two union-find variants', label: 'essential',
      blocks: [
        { t: 'p', text: '**Merge the neighbours.** In a proper 2-colouring, all neighbours of a vertex $u$ have the same colour (the one $u$ does not have). Union all neighbours of each $u$ into one set. Then two vertices end in the same set exactly when they are joined by a walk of **even** length (each union step is a walk $x$–$u$–$y$ of length 2, and every even walk splits into such steps). The graph is bipartite iff no edge $u$–$v$ has both ends in one set, since such an edge plus an even walk is an odd closed walk, which contains an odd cycle (listing 4). Do all the unions first and then check every edge.' },
        { t: 'p', text: '**Parity union-find** (weighted union-find from [Union-Find](#union-find), with XOR): store `parity[x]` = 1 if $x$ and its parent have different colours. After `find(x)` compresses the path, `parity[x]` is $x$\'s colour relative to its root. Adding an edge $u$–$v$ (listing 5): if $u$ and $v$ have different roots, attach one root under the other with $parity[ru] = parity[u] ⊕ parity[v] ⊕ 1$, which makes their colours differ; if they have the same root and `parity[u] == parity[v]`, the edge joins two equal colours: the graph has just stopped being bipartite. Each edge costs $O(α(n))$ amortized.' },
        { t: 'p', text: '**When to prefer union-find over BFS:** when edges **arrive over time** and you must say after each one whether the graph is still bipartite, or find the first edge that breaks it (practice problem 4). Re-running BFS after every edge costs $O(m(n + m))$; the parity structure, $O(m · α(n))$. For a one-off test of a fixed graph, BFS is simpler and also yields the odd cycle.' },
      ],
    },
    {
      id: 'matching', title: 'Matchings in bipartite graphs', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A **matching** is a set of edges no two of which share a vertex: each worker gets at most one job and each job at most one worker. A **maximum matching** has as many edges as possible. Bipartite graphs are the natural home of matching problems (assignment, scheduling, pairing), and the classic algorithm is built on one idea.' },
        { t: 'list', items: [
          '**Augmenting path:** a path that starts at an unmatched left vertex, ends at an unmatched right vertex, and alternates between edges not in the matching and edges in it. Flipping every edge on it (in ↔ out) adds one edge to the matching.',
          '**Berge\'s theorem:** a matching is maximum if and only if no augmenting path exists. (If $M′$ is bigger than $M$, the symmetric difference of the two consists of alternating paths and even cycles, and one of the paths has more $M′$ edges than $M$ edges: an augmenting path for $M$.)',
          '**Kuhn\'s algorithm** (listing 6): for each left vertex, search for an augmenting path by DFS (try each neighbour; if it is free or its partner can be re-matched elsewhere, take it). $O(n · m)$. **Hopcroft–Karp** finds many shortest augmenting paths per phase: $O(m √n)$.',
          '**König\'s theorem:** in a bipartite graph, the size of a maximum matching equals the size of a minimum **vertex cover** (fewest vertices touching every edge). **Hall\'s theorem:** all of $L$ can be matched iff every subset $S ⊆ L$ has at least $|S|$ neighbours. Both fail for non-bipartite graphs (the triangle: matching 1, cover 2).',
        ] },
        { t: 'p', text: 'Matching connects to flows (a maximum matching is a maximum flow in a unit-capacity network) and to the assignment problem with costs (Hungarian algorithm). [Advanced Graph Problems](#advanced-graphs) touches these; in interviews, Kuhn\'s algorithm on a small grid of candidates (practice problem 5) is the usual extent.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: EX, caption: 'A bipartite graph with two components; the highlighted vertices are one colour class. Static figures: the `graph-search` visualizer of Stage 4 will animate the BFS colouring.' },
    { diagram: C4, caption: 'An even cycle alternates colours and closes correctly: sides ${0, 2}$ and ${1, 3}$.' },
    { diagram: C5, caption: 'An odd cycle cannot: BFS from 0 colours 2 and 3 both with colour 0 (layer 2), and they are adjacent.' },
    { diagram: G([['0', '1', '0', '1'], ['1', '0', '1', '0'], ['0', '1', '0', '1']]), caption: 'A grid graph is bipartite: colour $(r, c)$ by $(r + c) % 2$. Every up/down/left/right move changes $r + c$ by exactly 1, so it flips the colour. (So does every knight move, which changes $r + c$ by 1 or 3.)' },
  ],

  // F — code
  code: [
    {
      id: 'bfs', title: 'BFS 2-colouring over every component',
      code: `from collections import deque

def two_colour(n, edges):
    """colour[v] in {0, 1} with every edge joining different colours, or None if impossible."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n                    # -1: not coloured yet
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0                    # a new component: either colour is fine
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]     # forced: opposite of u
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return None          # an edge inside one colour class
    return colour

print(two_colour(4, [(0, 1), (1, 2), (2, 3), (3, 0)]))   # [0, 1, 0, 1]
print(two_colour(3, [(0, 1), (1, 2), (2, 0)]))           # None
print(two_colour(5, [(0, 1), (3, 4)]))                   # [0, 1, 0, 0, 1]`,
      walkthrough: [
        { lines: [10, 14], text: 'The outer loop starts a new BFS at every vertex not yet coloured, so every component is tested. Its first vertex may take either colour.' },
        { lines: [17, 22], text: 'An uncoloured neighbour gets the only colour it can have. A coloured neighbour with the same colour is a contradiction of a forced colouring: no proper colouring exists.' },
        { lines: [27, 27], text: 'Vertex 2 is isolated: it starts its own component with colour 0. Components are coloured independently.' },
      ],
      tests: [
        { input: 'two_colour(1, [])', expected: '[0]' },
        { input: 'two_colour(1, [(0, 0)])', expected: 'None' },
        { input: 'two_colour(2, [(0, 1), (0, 1)])', expected: '[0, 1]' },
        { input: 'two_colour(7, [(0, 1), (0, 3), (1, 2), (2, 3), (3, 4), (5, 6)])', expected: '[0, 1, 0, 1, 0, 0, 1]' },
        { input: 'two_colour(8, [(0, 1), (5, 6), (6, 7), (7, 5)])', expected: 'None' },
      ],
    },
    {
      id: 'odd-cycle', title: 'Certificate of failure: extract an odd cycle',
      code: `from collections import deque

def odd_cycle(n, edges):
    """The vertices of an odd cycle in order, or None if the graph is bipartite."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    dist, parent = [-1] * n, [-1] * n
    for s in range(n):
        if dist[s] != -1:
            continue
        dist[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if dist[v] == -1:
                    dist[v], parent[v] = dist[u] + 1, u
                    queue.append(v)
                elif dist[v] == dist[u]:              # an edge inside one BFS layer
                    left, right = [u], [v]
                    while left[-1] != right[-1]:      # climb both sides in lockstep
                        left.append(parent[left[-1]])
                        right.append(parent[right[-1]])
                    return left + right[-2::-1]       # u ... w ... v, closed by the edge v-u
    return None

print(odd_cycle(3, [(0, 1), (1, 2), (2, 0)]))                  # [1, 0, 2]
print(odd_cycle(5, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0)]))  # [2, 1, 0, 4, 3]
print(odd_cycle(4, [(0, 1), (1, 2), (2, 3), (3, 0)]))          # None`,
      walkthrough: [
        { lines: [18, 20], text: 'Plain BFS bookkeeping: distance and parent of each newly discovered vertex.' },
        { lines: [21, 25], text: 'Same layer ⇒ same parity ⇒ conflict. Both chains climb one layer per step, so they meet at their lowest common ancestor $w$ after the same number $j$ of steps: $2j + 1$ vertices in the cycle.' },
        { lines: [26, 26], text: '`right[-2::-1]` is the right chain reversed without $w$ (its last element), so the result walks $u$ up to $w$ and down to $v$.' },
      ],
      tests: [
        { input: 'odd_cycle(1, [(0, 0)])', expected: '[0]' },
        { input: 'odd_cycle(2, [(0, 1), (1, 0)])', expected: 'None' },
        { input: 'len(odd_cycle(8, [(0, 1), (1, 2), (3, 4), (4, 5), (5, 6), (6, 7), (7, 3)]))', expected: '5' },
      ],
    },
    {
      id: 'dfs', title: 'Iterative DFS colouring',
      code: `def two_colour_dfs(adj):
    """adj: adjacency lists of an undirected graph. True if bipartite."""
    n = len(adj)
    colour = [-1] * n
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    stack.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True

print(two_colour_dfs([[1, 3], [0, 2], [1, 3], [0, 2]]))   # True
print(two_colour_dfs([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]))   # False
path = [[i - 1, i + 1] for i in range(100_000)]
path[0], path[-1] = [1], [99_998]
print(two_colour_dfs(path))                                 # True`,
      walkthrough: [
        { lines: [9, 17], text: 'Identical to BFS except that the to-do collection is a stack. The colour of each vertex is still forced by the vertex that discovered it, so correctness does not depend on the order.' },
        { lines: [21, 23], text: 'A path of $10⁵$ vertices: no recursion, no limit.' },
      ],
      tests: [
        { input: 'two_colour_dfs([[]])', expected: 'True' },
        { input: 'two_colour_dfs([[1], [0], [3, 4], [2, 4], [2, 3]])', expected: 'False' },
      ],
    },
    {
      id: 'uf-neighbours', title: 'Union-find: merge all neighbours of each vertex',
      code: `def bipartite_uf(adj):
    n = len(adj)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for u in range(n):
        for v in adj[u]:
            parent[find(v)] = find(adj[u][0])   # all neighbours of u share one colour
    for u in range(n):
        for v in adj[u]:
            if find(u) == find(v):              # u and its neighbour forced equal
                return False
    return True

print(bipartite_uf([[1, 3], [0, 2], [1, 3], [0, 2]]))          # True
print(bipartite_uf([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]))    # False`,
      walkthrough: [
        { lines: [11, 13], text: 'Same set ⇔ joined by an even-length walk (each union is a 2-edge walk through $u$). All unions are done before any check, so no edge is tested against an incomplete structure.' },
        { lines: [14, 17], text: 'An edge between two vertices joined by an even walk closes an odd closed walk, which contains an odd cycle.' },
      ],
      tests: [
        { input: 'bipartite_uf([[], []])', expected: 'True' },
        { input: 'bipartite_uf([[0]])', expected: 'False' },
        { input: 'bipartite_uf([[1], [0, 2], [1]])', expected: 'True' },
      ],
    },
    {
      id: 'parity', title: 'Parity union-find: the first edge that breaks bipartiteness',
      code: `def first_conflict(n, edges):
    """Index of the first edge after which the graph is not bipartite, or -1."""
    parent, size = list(range(n)), [1] * n
    parity = [0] * n                      # colour(x) XOR colour(parent[x])

    def find(x):
        path = []
        while parent[x] != x:
            path.append(x)
            x = parent[x]
        for y in reversed(path):          # nearest the root first
            parity[y] ^= parity[parent[y]]    # parent's parity is already relative to the root
            parent[y] = x
        return x

    for i, (u, v) in enumerate(edges):
        ru, rv = find(u), find(v)
        if ru == rv:
            if parity[u] == parity[v]:    # same colour, joined by an edge
                return i
            continue
        if size[ru] > size[rv]:
            ru, rv = rv, ru
        parent[ru] = rv                   # make colour(u) != colour(v)
        parity[ru] = parity[u] ^ parity[v] ^ 1
        size[rv] += size[ru]
    return -1

print(first_conflict(4, [(0, 1), (2, 3), (1, 2), (3, 0), (0, 2)]))   # 4
print(first_conflict(3, [(0, 1), (1, 2)]))                           # -1`,
      walkthrough: [
        { lines: [6, 14], text: 'Two passes: find the root, then, from the node nearest the root outwards, fold each parent\'s (already root-relative) parity into the node and point it at the root. A root\'s own parity is always 0.' },
        { lines: [17, 21], text: 'Same root: the two colours are already determined relative to each other; equal parities mean the new edge joins equal colours.' },
        { lines: [22, 26], text: 'Different roots: choose the colour of one whole set relative to the other so that $u$ and $v$ differ. The formula is the XOR version of weighted union-find\'s difference formula.' },
        { lines: [29, 29], text: 'Edges 0–1, 2–3, 1–2, 3–0 form a 4-cycle (fine); 0–2 then joins two vertices of the same colour (triangle 0, 1, 2).' },
      ],
      tests: [
        { input: 'first_conflict(1, [(0, 0)])', expected: '0' },
        { input: 'first_conflict(3, [(0, 1), (1, 2), (2, 0)])', expected: '2' },
        { input: 'first_conflict(2, [])', expected: '-1' },
      ],
    },
    {
      id: 'kuhn', title: 'Maximum bipartite matching: Kuhn\'s augmenting paths [Advanced]',
      code: `def max_matching(n_left, n_right, adj):
    """adj[u]: right vertices adjacent to left vertex u. Returns (size, match_right)."""
    match_right = [-1] * n_right          # match_right[v] = left partner of v, or -1

    def try_augment(u, visited):
        for v in adj[u]:
            if v not in visited:
                visited.add(v)
                # v is free, or v's partner can move to another right vertex
                if match_right[v] == -1 or try_augment(match_right[v], visited):
                    match_right[v] = u
                    return True
        return False

    size = 0
    for u in range(n_left):
        if try_augment(u, set()):         # one augmenting path = one more matched edge
            size += 1
    return size, match_right

print(max_matching(3, 3, [[0, 1], [0], [1, 2]]))    # (3, [1, 0, 2])
print(max_matching(3, 2, [[0], [0], [0, 1]]))       # (2, [0, 2])`,
      walkthrough: [
        { lines: [5, 13], text: 'A DFS for an augmenting path from $u$: take a free neighbour, or evict a neighbour\'s partner if that partner can itself be re-matched. `visited` prevents trying the same right vertex twice in one search.' },
        { lines: [15, 19], text: 'Each successful search flips one augmenting path, adding one edge. By Berge\'s theorem, when the searches are done the matching is maximum. $n$ searches of $O(n + m)$: $O(n · m)$.' },
        { lines: [21, 21], text: 'Left 1 can only use right 0, so left 0 is moved from right 0 to right 1, and left 2 takes right 2.' },
      ],
      tests: [
        { input: 'max_matching(2, 2, [[], []])', expected: '(0, [-1, -1])' },
        { input: 'max_matching(2, 2, [[0, 1], [0, 1]])[0]', expected: '2' },
        { input: 'max_matching(4, 4, [[0], [0, 1], [1, 2], [2, 3]])[0]', expected: '4' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'BFS or DFS 2-colouring', best: '$O(1)$ (conflict at once)', average: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'Each vertex coloured and queued once; each adjacency list scanned once (degree sum $2m$). It can stop at the first conflict.' },
      { operation: 'extract an odd cycle', worst: '$O(n + m)$', space: '$O(n)$', why: 'The BFS, plus climbing two parent chains of length at most the BFS depth.' },
      { operation: 'union-find (merge neighbours)', worst: '$O((n + m) α(n))$', space: '$Θ(n)$ extra', why: 'One union per adjacency entry, then one check per entry.' },
      { operation: 'parity union-find, edges arriving', worst: '$O(m · α(n))$ total', space: '$Θ(n)$', why: 'Two finds and $O(1)$ work per edge; re-running BFS after every edge would be $O(m(n + m))$.' },
      { operation: 'brute force over colourings', worst: '$O(2ⁿ · m)$', space: '$O(n)$', why: 'Every one of the $2ⁿ$ assignments may be checked against every edge.' },
      { operation: 'maximum matching (Kuhn / Hopcroft–Karp)', worst: '$O(n · m)$ / $O(m √n)$', space: '$O(n + m)$', why: 'At most $n$ augmenting-path searches of $O(n + m)$ each; Hopcroft–Karp needs only $O(√n)$ phases.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** BFS colouring of a random bipartite graph with $n = 10⁵$ and $m = 3 × 10⁵$ took 0.44 s in CPython, nearly all of it building adjacency lists and the BFS loop itself. Brute force over colourings doubles with each vertex (0.04 / 0.15 / 0.74 s for odd cycles with 15 / 17 / 19 vertices) and is hopeless beyond about 25.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Colouring the running example', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on $n = 7$ with edges 0–1, 0–3, 1–2, 2–3, 3–4, 5–6.' }],
      steps: [
        { text: '$s = 0$: colour 0, queue `[0]`. Pop 0: neighbours 1 and 3 get colour 1. Queue `[1, 3]`.', state: Q(['1', '3']) },
        { text: 'Pop 1: neighbour 0 has colour 0 ≠ 1, fine; 2 gets colour 0. Pop 3: 0 fine, 2 already 0 ≠ 1 fine, 4 gets 0. Queue `[2, 4]`.', state: Q(['2', '4']) },
        { text: 'Pop 2 and 4: all neighbours have colour 1, opposite of theirs. Component done. $s = 5$: colour 0; 6 gets 1.', state: A([0, 1, 0, 1, 0, 0, 1]) },
        { text: 'Result `[0, 1, 0, 1, 0, 0, 1]`: sides ${0, 2, 4, 5}$ and ${1, 3, 6}$. Swapping colours in either component gives the other 3 of the $2² = 4$ colourings.', state: EX },
      ],
      takeaway: 'Each component is coloured from its own start vertex; inside it every colour is forced.',
    },
    {
      title: 'A conflict and its odd cycle', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 2 on the 5-cycle 0–1, 1–2, 2–3, 3–4, 4–0 and report the cycle it returns.' }],
      steps: [
        { text: 'BFS from 0: `dist[1] = dist[4] = 1` (parents 0). Pop 1: `dist[2] = 2`, parent 1. Pop 4: `dist[3] = 2`, parent 4.', state: C5 },
        { text: 'Pop 2: neighbour 1 is one layer up, fine; neighbour 3 has `dist` 2 = `dist[2]`: an edge inside layer 2.' },
        { text: 'Climb: left `[2]`, right `[3]` → `[2, 1]`, `[3, 4]` → `[2, 1, 0]`, `[3, 4, 0]`: both end at 0.' },
        { text: 'Cycle `[2, 1, 0] + [4, 3]` = `[2, 1, 0, 4, 3]`, closed by the edge 3–2: length $5 = 2 · 2 + 1$. Anyone can check it in $O(5)$: that is the certificate that no 2-colouring exists.' },
      ],
      takeaway: 'A same-layer BFS edge plus the two parent chains to their meeting point is an odd cycle.',
    },
    {
      title: 'The first edge that breaks bipartiteness', level: 'medium',
      problem: [{ t: 'p', text: 'Edges arrive in order 0–1, 2–3, 1–2, 3–0, 0–2 on 4 vertices. Use parity union-find (listing 5) to find the first edge after which the graph is not bipartite.' }],
      steps: [
        { text: '0–1: roots 0 and 1, sizes equal, 0 goes under 1 with parity $0 ⊕ 0 ⊕ 1 = 1$: 0 and 1 differ. 2–3: likewise 2 under 3 with parity 1.' },
        { text: '1–2: roots 1 and 3, both of size 2 (tie: 1 goes under 3). `parity[1] = parity[1] ⊕ parity[2] ⊕ 1` $= 0 ⊕ 1 ⊕ 1 = 0$: 1 has the same colour as 3, and 2 the other colour. Check: 1 and 2 differ.', state: A(['1', '3', '3', '3']) },
        { text: '3–0: `find(0)` compresses $0 → 1 → 3$: parity of 0 relative to 3 is $1 ⊕ 0 = 1$; parity of 3 is 0. Same root, parities differ: consistent (the 4-cycle 0, 1, 2, 3 is even).' },
        { text: '0–2: same root 3; parity of 0 is 1 and parity of 2 is 1. Equal: the edge joins two vertices of the same colour. **Answer: index 4** (it closes the triangle 0, 1, 2).' },
      ],
      takeaway: 'Parity union-find keeps every vertex\'s colour relative to its root, so a new edge inside a set is checked in near-constant time.',
    },
    {
      title: 'Largest possible side and the 2ᶜ colourings', level: 'hard',
      problem: [{ t: 'p', text: 'For the running example, what is the largest number of vertices that can be put on side $L$, over all proper 2-colourings? Then: why is the answer always "sum over components of the larger colour class"?' }],
      steps: [
        { text: 'Component ${0, 1, 2, 3, 4}$: classes ${0, 2, 4}$ (3) and ${1, 3}$ (2). Component ${5, 6}$: classes of 1 and 1.' },
        { text: 'Each component\'s colouring is forced up to a swap, and components are independent: choose for each component which class goes to $L$. Best: $3 + 1 = 4$.' },
        { text: 'No colouring can do better: any proper colouring restricted to a component is one of its two forced colourings, so its $L$-part in that component is one of the two classes, at most the larger. Summing over components gives the bound, and choosing the larger class everywhere attains it.' },
        { text: 'This "independent choice per component" is what makes the problem easy. If components interacted (a constraint across components), it would become a subset-sum-like choice: [Knapsack](#knapsack) territory.' },
      ],
      takeaway: 'Forced colourings per component plus independent swaps between components: $2ᶜ$ colourings, and optimisation over them is per component.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Testing only the component of vertex 0', blocks: [
      { t: 'p', text: 'A single BFS from 0 says nothing about other components; a triangle elsewhere is missed. Loop over all vertices and start a search from every uncoloured one.' },
    ] },
    { kind: 'mistake', title: 'Using a seen set without colours', blocks: [
      { t: 'p', text: 'Reaching an already-visited vertex is normal in any graph with a cycle. Only an edge between two vertices of the **same colour** is a conflict; an edge to a visited vertex of the other colour is fine.' },
    ] },
    { kind: 'mistake', title: 'Building only one direction of each edge', blocks: [
      { t: 'p', text: 'Inputs like "dislikes" pairs are undirected for this purpose. With one-directional lists, components fall apart into separate searches that each restart at colour 0, and the answer becomes wrong. The path 0–1–2 stored only as $1 → 0$ and $1 → 2$: the search from 0 sees no neighbours; the search from 1 starts it at colour 0 and finds neighbour 0 also coloured 0, reporting a conflict for a graph that is bipartite. Store both directions.' },
    ] },
    { kind: 'misconception', title: '"A graph with a cycle is not bipartite"', blocks: [
      { t: 'p', text: 'Only **odd** cycles break bipartiteness. Even cycles (and grids full of 4-cycles) are bipartite. And the converse needs every cycle: one odd cycle anywhere is enough to fail.' },
    ] },
    { kind: 'misconception', title: '"DFS colours can be compared like BFS layers"', blocks: [
      { t: 'p', text: 'Colour tests work with DFS too, but DFS depths are not distances: a conflict edge may join vertices whose tree depths differ by 2, 4, …. To extract the cycle after a DFS conflict, walk the tree path between the two ends (from the deeper one up to the other), not "climb both sides in lockstep".' },
    ] },
    { kind: 'edge-case', title: 'Self-loops, parallel edges, isolated vertices, 1-based labels', blocks: [
      { t: 'list', items: [
        'A self-loop makes the graph non-bipartite (colour $v ≠ v$); listing 1 catches it because `colour[v] == colour[u]` with $v = u$.',
        'Parallel edges are a 2-cycle: even, harmless.',
        'Isolated vertices are their own components: bipartite, and they double the number of colourings.',
        'Inputs labelled $1 … n$ (possible bipartition): convert once, or allocate $n + 1$ slots.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not explaining why a conflict proves impossibility', blocks: [
      { t: 'p', text: 'Say it: "inside a component the colouring is forced once one vertex is fixed, so a conflict means no colouring works; equivalently the BFS found an odd cycle." Offer the certificate (the odd cycle) and the cost, $O(V + E)$. Common follow-ups: return the two groups (the colour classes), count colourings ($2ᶜ$), or handle edges arriving online (parity union-find).' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bfs', note: 'BFS layers give the colouring (parity of distance) and, on failure, the odd cycle ([Breadth-First Search](#bfs)).' },
    { pattern: 'dfs', note: 'The same forced colouring with a stack; prefer the iterative form in Python ([Depth-First Search](#dfs)).' },
    { pattern: 'union-find', note: 'Merging neighbours, or parity union-find for bipartiteness under edge insertions ([Union-Find](#union-find)).' },
    { pattern: 'matrix-traversal', note: 'Grids are bipartite by the chessboard colouring $(r + c) % 2$, a frequent shortcut in grid puzzles (domino tilings, knight moves).' },
    { pattern: 'backtracking', note: 'Brute-force colourings and matchings are backtracking; they are the reference solutions for testing on small inputs.' },
  ],

  // K — problems
  problems: [
    {
      id: 'bipartite/is-bipartite', title: 'Is the graph bipartite?', level: 'beginner', patterns: ['bfs'],
      statement: [{ t: 'p', text: 'An undirected graph on vertices $0 … n − 1$ is given as adjacency lists `graph[u]` (symmetric, no self-loops, possibly disconnected). Return `True` if it is bipartite.' }],
      examples: [
        { input: 'graph = [[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]', output: 'False', explanation: 'Triangle 0, 1, 2.' },
        { input: 'graph = [[1, 3], [0, 2], [1, 3], [0, 2]]', output: 'True', explanation: 'A 4-cycle: sides {0, 2} and {1, 3}.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', 'symmetric adjacency lists'],
      hints: [
        'Colour one vertex 0. What colour must each of its neighbours have?',
        'Spread forced colours with BFS; a neighbour with the same colour is a contradiction.',
        'Remember the graph may be disconnected.',
      ],
      bruteForce: {
        idea: 'Try all $2ⁿ$ colourings (small $n$ only).',
        code: `from itertools import product

def is_bipartite(graph):
    n = len(graph)
    for colour in product((0, 1), repeat=n):
        if all(colour[u] != colour[v] for u in range(n) for v in graph[u]):
            return True
    return False`,
        time: '$O(2ⁿ · m)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'BFS 2-colouring from every uncoloured vertex.',
        code: `from collections import deque

def is_bipartite(graph):
    colour = [-1] * len(graph)
    for s in range(len(graph)):
        if colour[s] != -1:
            continue
        colour[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in graph[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True`,
        time: '$O(n + m)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Inside each component the colouring is forced once its start vertex is coloured, so a conflict proves no proper colouring exists; if no conflict occurs, every edge was checked from both ends and joins different colours (section D). Starting from every uncoloured vertex covers all components. The brute force is correct by exhaustion.' },
      ],
      tests: [
        { input: 'is_bipartite([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]])', expected: 'False' },
        { input: 'is_bipartite([[1, 3], [0, 2], [1, 3], [0, 2]])', expected: 'True' },
        { input: 'is_bipartite([[]])', expected: 'True' },
        { input: 'is_bipartite([[], [2, 3], [1, 3], [1, 2]])', expected: 'False' },
        { input: 'is_bipartite([[1], [0], [3], [2]])', expected: 'True' },
      ],
    },
    {
      id: 'bipartite/possible-bipartition', title: 'Possible bipartition', level: 'easy', patterns: ['bfs', 'dfs'],
      statement: [{ t: 'p', text: 'People are labelled $1 … n$. `dislikes[i] = [a, b]` means $a$ and $b$ must be in different groups. Can everyone be split into two groups?' }],
      examples: [
        { input: 'n = 4, dislikes = [[1, 2], [1, 3], [2, 4]]', output: 'True', explanation: 'Groups {1, 4} and {2, 3}.' },
        { input: 'n = 3, dislikes = [[1, 2], [1, 3], [2, 3]]', output: 'False' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$0 ≤ len(dislikes) ≤ 10⁴$', 'pairs distinct, $a < b$'],
      hints: [
        'Make each dislike an **undirected** edge. Two groups with no dislike inside a group is a proper 2-colouring.',
        'Labels start at 1: allocate $n + 1$ lists or subtract 1.',
      ],
      bruteForce: {
        idea: 'Try every assignment of people to two groups.',
        code: `from itertools import product

def possible_bipartition(n, dislikes):
    for group in product((0, 1), repeat=n):
        if all(group[a - 1] != group[b - 1] for a, b in dislikes):
            return True
    return False`,
        time: '$O(2ⁿ · m)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Undirected adjacency lists, then iterative DFS colouring of every component.',
        code: `def possible_bipartition(n, dislikes):
    adj = [[] for _ in range(n + 1)]       # index 0 unused
    for a, b in dislikes:
        adj[a].append(b)
        adj[b].append(a)
    colour = [-1] * (n + 1)
    for s in range(1, n + 1):
        if colour[s] != -1:
            continue
        colour[s] = 0
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    stack.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The groups are the two colour classes of a proper 2-colouring of the dislike graph, so the answer is "is it bipartite?". DFS order assigns the same forced colours as BFS (each vertex gets the opposite of the vertex that discovered it), so the exactness argument is unchanged. Both directions of every dislike are stored, so every constraint is checked from both ends.' },
      ],
      tests: [
        { input: 'possible_bipartition(4, [[1, 2], [1, 3], [2, 4]])', expected: 'True' },
        { input: 'possible_bipartition(3, [[1, 2], [1, 3], [2, 3]])', expected: 'False' },
        { input: 'possible_bipartition(5, [[1, 2], [2, 3], [3, 4], [4, 5], [1, 5]])', expected: 'False' },
        { input: 'possible_bipartition(1, [])', expected: 'True' },
        { input: 'possible_bipartition(6, [[1, 2], [3, 4], [5, 6], [2, 3]])', expected: 'True' },
      ],
    },
    {
      id: 'bipartite/largest-side', title: 'Largest possible side', level: 'medium', patterns: ['bfs'],
      statement: [{ t: 'p', text: 'Given an undirected graph on $0 … n − 1$, return the largest number of vertices that can be on side $L$ in a valid split into two sides (every edge between the sides), or $−1$ if the graph is not bipartite.' }],
      examples: [
        { input: 'n = 7, edges = [[0, 1], [0, 3], [1, 2], [2, 3], [3, 4], [5, 6]]', output: '4' },
        { input: 'n = 3, edges = []', output: '3' },
        { input: 'n = 3, edges = [[0, 1], [1, 2], [2, 0]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'How many proper 2-colourings does a connected bipartite graph have?',
        'Two, swaps of each other. With $c$ components, $2ᶜ$, chosen independently per component.',
        'Per component, put the larger colour class on $L$.',
      ],
      bruteForce: {
        idea: 'All $2ⁿ$ colourings; keep the largest count of colour-0 vertices among the proper ones.',
        code: `from itertools import product

def largest_side(n, edges):
    best = -1
    for colour in product((0, 1), repeat=n):
        if all(colour[u] != colour[v] for u, v in edges):
            best = max(best, colour.count(0))
    return best`,
        time: '$O(2ⁿ · (n + m))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'BFS colouring per component, counting both classes; add the larger.',
        code: `from collections import deque

def largest_side(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n
    total = 0
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0
        counts = [1, 0]                    # sizes of the two classes in this component
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    counts[colour[v]] += 1
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return -1
        total += max(counts)
    return total`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Any proper colouring, restricted to a component, is one of that component\'s two forced colourings, so the component contributes one of its two class sizes to $L$: at most the larger. Components are independent (no edge between them), so choosing the larger class in each simultaneously is a proper colouring, and it attains the sum of the maxima. Non-bipartite graphs have no valid split: $−1$.' },
      ],
      tests: [
        { input: 'largest_side(7, [[0, 1], [0, 3], [1, 2], [2, 3], [3, 4], [5, 6]])', expected: '4' },
        { input: 'largest_side(3, [])', expected: '3' },
        { input: 'largest_side(3, [[0, 1], [1, 2], [2, 0]])', expected: '-1' },
        { input: 'largest_side(4, [[0, 1], [0, 2], [0, 3]])', expected: '3' },
        { input: 'largest_side(2, [[0, 1]])', expected: '1' },
      ],
    },
    {
      id: 'bipartite/first-conflict', title: 'First edge that breaks bipartiteness', level: 'hard', patterns: ['union-find'],
      statement: [{ t: 'p', text: 'Edges of an undirected graph on $0 … n − 1$ arrive one at a time. Return the index of the first edge after which the graph is no longer bipartite, or $−1$ if it stays bipartite. Aim for near-linear time in $m$.' }],
      examples: [
        { input: 'n = 4, edges = [[0, 1], [2, 3], [1, 2], [3, 0], [0, 2]]', output: '4' },
        { input: 'n = 3, edges = [[0, 1], [1, 2]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ m ≤ 2 × 10⁵$', 'self-loops allowed'],
      hints: [
        'Re-running BFS after every edge is correct but $O(m(n + m))$.',
        'Bipartiteness can only be lost, never regained, as edges are added. Could you binary-search the index? (Yes, $O((n + m) log m)$.) Can you do better?',
        'Keep, for each vertex, its colour relative to its union-find root (a parity bit). An edge inside one set is a conflict iff both ends have the same parity.',
      ],
      bruteForce: {
        idea: 'After each new edge, test the whole graph so far with BFS colouring.',
        code: `from collections import deque

def first_conflict(n, edges):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append(v)
        adj[v].append(u)
        colour = [-1] * n
        for s in range(n):
            if colour[s] != -1:
                continue
            colour[s] = 0
            queue = deque([s])
            while queue:
                x = queue.popleft()
                for y in adj[x]:
                    if colour[y] == -1:
                        colour[y] = 1 - colour[x]
                        queue.append(y)
                    elif colour[y] == colour[x]:
                        return i
    return -1`,
        time: '$O(m · (n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Parity union-find (listing 5): each edge is two finds and an $O(1)$ check or link.',
        code: `def first_conflict(n, edges):
    parent, size, parity = list(range(n)), [1] * n, [0] * n

    def find(x):
        path = []
        while parent[x] != x:
            path.append(x)
            x = parent[x]
        for y in reversed(path):
            parity[y] ^= parity[parent[y]]
            parent[y] = x
        return x

    for i, (u, v) in enumerate(edges):
        ru, rv = find(u), find(v)
        if ru == rv:
            if parity[u] == parity[v]:
                return i
            continue
        if size[ru] > size[rv]:
            ru, rv = rv, ru
        parent[ru] = rv
        parity[ru] = parity[u] ^ parity[v] ^ 1
        size[rv] += size[ru]
    return -1`,
        time: '$O(m · α(n))$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** each set is a connected component of the edges so far, and $p(x)$, the XOR of parities from $x$ to its root, is $x$\'s colour relative to the root in the component\'s forced colouring (which exists while the graph is bipartite). After `find`, `parity[x]` equals $p(x)$ because each node, processed from the root outwards, XORs in its parent\'s already root-relative parity. **New edge inside a set:** the component\'s colouring is forced, and the edge is consistent iff the relative colours differ; equal parities mean an odd cycle, so this is the first non-bipartite moment. **Across sets:** linking with $parity[ru] = p(u) ⊕ p(v) ⊕ 1$ flips (or not) the whole colouring of $u$\'s component so that $u$ and $v$ differ, which keeps the invariant. Bipartiteness, once lost, cannot return (the odd cycle stays), so the first conflict index is the answer.' },
      ],
      tests: [
        { input: 'first_conflict(4, [[0, 1], [2, 3], [1, 2], [3, 0], [0, 2]])', expected: '4' },
        { input: 'first_conflict(3, [[0, 1], [1, 2]])', expected: '-1' },
        { input: 'first_conflict(2, [[1, 1]])', expected: '0' },
        { input: 'first_conflict(5, [[0, 1], [2, 3], [3, 4], [4, 2], [0, 2]])', expected: '3' },
        { input: 'first_conflict(6, [[0, 1], [2, 3], [4, 5], [1, 2], [3, 4], [5, 0], [0, 2]])', expected: '6' },
        { input: 'first_conflict(6, [[0, 1], [2, 3], [4, 5], [1, 2], [3, 4], [5, 0], [0, 3]])', expected: '-1' },
      ],
    },
    {
      id: 'bipartite/max-invitations', title: 'Maximum accepted invitations (bipartite matching)', level: 'interview', patterns: ['dfs', 'backtracking'],
      statement: [{ t: 'p', text: '`grid[i][j] = 1` if boy $i$ may invite girl $j$. Each boy invites at most one girl and each girl accepts at most one invitation. Return the maximum number of accepted invitations.' }],
      examples: [
        { input: 'grid = [[1, 1, 1], [1, 0, 1], [0, 0, 1]]', output: '3' },
        { input: 'grid = [[1, 0, 1, 0], [1, 0, 0, 0], [0, 0, 1, 0], [1, 1, 1, 0]]', output: '3' },
      ],
      constraints: ['$1 ≤ boys, girls ≤ 200$', 'entries 0 or 1'],
      hints: [
        'Boys on one side, girls on the other, an edge for each 1: you want a maximum matching.',
        'Greedy (each boy takes his first free girl) can fail: with `[[1, 1], [1, 0]]`, boy 0 taking girl 0 blocks boy 1.',
        'When a boy\'s girls are all taken, try to move one of their current partners to another girl: an augmenting path (Kuhn).',
      ],
      bruteForce: {
        idea: 'Backtracking: each boy either invites nobody or one free allowed girl; take the best total.',
        code: `def maximum_invitations(grid):
    boys, girls = len(grid), len(grid[0])
    taken = [False] * girls

    def best(i):
        if i == boys:
            return 0
        result = best(i + 1)                   # boy i invites nobody
        for j in range(girls):
            if grid[i][j] and not taken[j]:
                taken[j] = True
                result = max(result, 1 + best(i + 1))
                taken[j] = False
        return result

    return best(0)`,
        time: '$O((g + 1)ᵇ)$ for $b$ boys, $g$ girls', space: '$O(b + g)$',
      },
      optimized: {
        idea: 'Kuhn\'s algorithm: one augmenting-path DFS per boy.',
        code: `def maximum_invitations(grid):
    boys, girls = len(grid), len(grid[0])
    partner = [-1] * girls                     # partner[j] = boy matched to girl j

    def augment(i, visited):
        for j in range(girls):
            if grid[i][j] and not visited[j]:
                visited[j] = True
                if partner[j] == -1 or augment(partner[j], visited):
                    partner[j] = i
                    return True
        return False

    return sum(augment(i, [False] * girls) for i in range(boys))`,
        time: '$O(b · b · g)$ (each search scans the $b × g$ grid at most once)', space: '$O(b + g)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Accepted invitations are a matching in the bipartite boys–girls graph. Each call `augment(i, …)` is a DFS for an alternating path from boy $i$ to a free girl, never visiting a girl twice; if it succeeds, reassigning along the path keeps a matching and adds one edge. By Berge\'s theorem a matching with no augmenting path is maximum; Kuhn\'s algorithm ends in such a state because a boy for whom no augmenting path exists at his turn never gains one later (a standard lemma: augmenting does not create new augmenting paths from previously failed vertices). The brute force enumerates every choice per boy, so it is exact but exponential. Recursion depth is at most the number of boys (200), within Python\'s limit.' },
      ],
      tests: [
        { input: 'maximum_invitations([[1, 1, 1], [1, 0, 1], [0, 0, 1]])', expected: '3' },
        { input: 'maximum_invitations([[1, 0, 1, 0], [1, 0, 0, 0], [0, 0, 1, 0], [1, 1, 1, 0]])', expected: '3' },
        { input: 'maximum_invitations([[1, 1], [1, 0]])', expected: '2' },
        { input: 'maximum_invitations([[0, 0], [0, 0]])', expected: '0' },
        { input: 'maximum_invitations([[1], [1], [1]])', expected: '1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import deque
adj = [[1, 2], [0, 3], [0, 3], [1, 2], [5], [4]]
colour = [-1] * 6
for s in range(6):
    if colour[s] == -1:
        colour[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    queue.append(v)
print(colour)`, answer: '[0, 1, 1, 0, 0, 1]',
        why: 'The 4-cycle 0–1–3–2–0: 1 and 2 are opposite to 0, and 3 is opposite to 1. The pair 4–5 is a second component starting again at colour 0.' },
      { type: 'truefalse', id: 'kc-tree', prompt: [{ t: 'p', text: 'Every tree is bipartite.' }], answer: true, why: 'A tree has no cycles at all, so no odd cycle; concretely, colour each vertex by the parity of its depth.' },
      { type: 'mcq', id: 'kc-which', prompt: [{ t: 'p', text: 'Which graph is **not** bipartite?' }], options: [
        { text: 'A cycle on 5 vertices', correct: true, why: 'An odd cycle: alternating colours around it fails at the last edge.' },
        { text: 'A 3 × 3 grid graph', correct: false, why: 'Chessboard colouring by $(r + c) % 2$ works for every grid.' },
        { text: 'A cycle on 6 vertices with an extra pendant vertex', correct: false, why: 'Even cycle plus a leaf: still no odd cycle.' },
        { text: 'A graph with 5 vertices and no edges', correct: false, why: 'Any colouring is proper when there are no edges.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-theorem', prompt: [{ t: 'p', text: 'Which statement is the full theorem proved in this chapter?' }], options: [
        { text: 'A graph is bipartite if and only if it has no cycle of odd length.', correct: true, why: 'Both directions: colours flip along each edge (⇒); BFS parity colouring, and a same-layer edge yields an odd cycle (⇐).' },
        { text: 'A graph is bipartite if and only if it has no cycle.', correct: false, why: 'Even cycles are bipartite; acyclic is sufficient but not necessary.' },
        { text: 'A graph is bipartite if and only if every vertex has even degree.', correct: false, why: 'A path of two edges is bipartite with odd-degree ends; a triangle has all degrees 2 and is not bipartite.' },
        { text: 'A graph is bipartite if and only if it is connected and has an even number of vertices.', correct: false, why: 'Neither connectivity nor parity of $n$ matters: a single edge plus an isolated vertex is bipartite with $n = 3$.' },
      ] },
      { type: 'complexity', id: 'cx-bfs', prompt: [{ t: 'p', text: 'BFS 2-colouring of a graph with $n$ vertices and $m$ edges stored as adjacency lists:' }], options: [
        { text: '$O(n + m)$', correct: true, why: 'Each vertex is coloured and queued once, each list scanned once.' },
        { text: '$O(2ⁿ)$', correct: false, why: 'That is the brute force over colourings; BFS never guesses, every colour is forced.' },
        { text: '$O(n · m)$', correct: false, why: 'There is one search per component, and components are disjoint, so the total is still linear.' },
        { text: '$O(n²)$', correct: false, why: 'That would be the cost with an adjacency matrix.' },
      ] },
      { type: 'mcq', id: 'mcq-layer', prompt: [{ t: 'p', text: 'In BFS, a conflict edge $u$–$v$ (same colour) is found. Which is always true?' }], options: [
        { text: '$dist(u) = dist(v)$', correct: true, why: 'Adjacent vertices have distances differing by at most 1; same parity forces equality.' },
        { text: '$dist(u) = dist(v) + 2$', correct: false, why: 'That would violate the BFS layer property for an edge.' },
        { text: '$u$ is an ancestor of $v$ in the BFS tree', correct: false, why: 'Then $dist(v) > dist(u)$; ancestors are in strictly earlier layers.' },
        { text: 'The odd cycle found has length 3', correct: false, why: 'It has length $2j + 1$, where $j$ is the number of steps to the common ancestor; the 5-cycle gives 5.' },
      ] },
      { type: 'mcq', id: 'mcq-components', prompt: [{ t: 'p', text: 'A bipartite graph has 10 vertices and 3 connected components. How many proper 2-colourings does it have?' }], options: [
        { text: '8', correct: true, why: 'Two per component (forced up to a swap), chosen independently: $2³$.' },
        { text: '2', correct: false, why: 'That holds only for connected graphs.' },
        { text: '$2¹⁰$', correct: false, why: 'Colours inside a component are forced; only the swap per component is free.' },
        { text: '6', correct: false, why: 'Choices multiply across independent components; they do not add.' },
      ] },
      { type: 'mcq', id: 'mcq-uf', prompt: [{ t: 'p', text: 'In the "merge neighbours" union-find test, what does it mean that $x$ and $y$ end in the same set?' }], options: [
        { text: 'There is a walk of even length between them, so any proper colouring gives them the same colour.', correct: true, why: 'Each union is a walk of length 2 through a common neighbour, and even walks decompose into such steps.' },
        { text: 'They are adjacent.', correct: false, why: 'Adjacent vertices must differ; finding them in one set is exactly the failure condition.' },
        { text: 'They are in the same connected component.', correct: false, why: 'In a bipartite component, the two colour classes are two different sets.' },
        { text: 'There is a walk of odd length between them.', correct: false, why: 'Odd walks connect opposite colours; the sets collect even walks.' },
      ] },
      { type: 'mcq', id: 'mcq-matching', prompt: [{ t: 'p', text: 'Why does the greedy "each boy takes his first free allowed girl" fail for maximum matching?' }], options: [
        { text: 'An early choice can block a later boy who had no alternative; fixing it requires re-assigning along an augmenting path.', correct: true, why: 'With `[[1, 1], [1, 0]]`, boy 0 takes girl 0 and boy 1 is stuck, although 2 matches exist.' },
        { text: 'Greedy matches the same girl twice.', correct: false, why: 'It only takes free girls, so the result is always a valid matching, just not a maximum one.' },
        { text: 'Greedy is optimal if the boys are processed in order.', correct: false, why: 'The counterexample above processes boys in order.' },
        { text: 'Matchings only exist in non-bipartite graphs.', correct: false, why: 'Matchings exist in every graph; bipartite graphs are where they are easiest.' },
      ] },
    ],
    conceptual: [
      { id: 'con-theorem', question: 'Prove both directions of: a graph is bipartite if and only if it has no odd cycle.',
        modelAnswer: [{ t: 'p', text: '(⇒) In a proper 2-colouring each edge flips the colour, so a cycle returning to its start with the same colour has an even number of edges. (⇐) In each component run BFS from $s$ and colour by distance parity. An edge $u$–$v$ has $|dist(u) − dist(v)| ≤ 1$; if the distances differ the colours differ. If they are equal, climbing parent pointers from both in lockstep meets at a first common vertex $w$ after $j$ steps; the two chains share only $w$, so chains plus the edge form a cycle of length $2j + 1$, odd. So with no odd cycle, the parity colouring is proper.' }],
        rubric: ['Colour flip argument for ⇒.', 'BFS layer property and parity colouring.', 'Same-layer edge gives a cycle of length 2j + 1 (disjoint chains).'] },
      { id: 'con-forced', question: 'Why does a single conflict during BFS colouring prove that no proper 2-colouring exists, and why must the search restart in every component?',
        modelAnswer: [{ t: 'p', text: 'In any proper 2-colouring the colour of a vertex is determined by the colour of the start vertex and the parity of any path to it, because each edge flips the colour. BFS assigns exactly these forced colours, so within a component it constructs the only proper colouring with the start vertex coloured 0 (the other is its swap). If an edge joins two vertices of equal colour in this forced colouring, neither it nor its swap is proper, so none exists. Different components share no edges, so a search in one says nothing about another; the graph is bipartite only if every component is, hence a fresh start from every uncoloured vertex.' }],
        rubric: ['Colours forced up to a swap.', 'Conflict invalidates both candidates.', 'Components independent; loop over all.'] },
      { id: 'con-online', question: 'Edges arrive one at a time. How do you detect the first moment the graph stops being bipartite, and why is a plain union-find not enough?',
        modelAnswer: [{ t: 'p', text: 'Plain union-find knows only which vertices are connected, not on which side they are; a new edge inside a component may be fine (even cycle) or fatal (odd cycle). Parity union-find stores for each node the XOR of colours to its parent, so after path compression each node knows its colour relative to the root. A new edge inside one set is a conflict iff both ends have the same relative colour; across sets, link the roots with parity $p(u) ⊕ p(v) ⊕ 1$ so the ends differ. Each edge is $O(α(n))$ amortized, against re-running BFS after every edge, $O(m(n + m))$.' }],
        rubric: ['Connectivity alone is insufficient.', 'Parity relative to the root, maintained under compression.', 'Conflict test and linking formula, cost.'] },
    ],
    codingExercises: [
      { id: 'ex-check', prompt: [{ t: 'p', text: 'Write `is_proper(n, edges, colour)`: does `colour` (a list of 0/1 of length $n$) give different colours to the ends of every edge? $O(n + m)$.' }],
        starterCode: `def is_proper(n, edges, colour):
    # your code here
    pass`,
        solution: `def is_proper(n, edges, colour):
    if len(colour) != n or any(c not in (0, 1) for c in colour):
        return False
    return all(colour[u] != colour[v] for u, v in edges)`,
        tests: [
          { input: 'is_proper(3, [(0, 1), (1, 2)], [0, 1, 0])', expected: 'True' },
          { input: 'is_proper(3, [(0, 1), (1, 2)], [0, 1, 1])', expected: 'False' },
          { input: 'is_proper(1, [(0, 0)], [0])', expected: 'False' },
          { input: 'is_proper(2, [], [0, 2])', expected: 'False' },
        ] },
      { id: 'ex-count', prompt: [{ t: 'p', text: 'Write `count_colourings(n, edges)`: the number of proper 2-colourings ($2ᶜ$ for $c$ components if bipartite, else 0).' }],
        starterCode: `def count_colourings(n, edges):
    # your code here
    pass`,
        solution: `from collections import deque

def count_colourings(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n
    components = 0
    for s in range(n):
        if colour[s] != -1:
            continue
        components += 1
        colour[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return 0
    return 2 ** components`,
        tests: [
          { input: 'count_colourings(3, [])', expected: '8' },
          { input: 'count_colourings(4, [(0, 1), (1, 2), (2, 3), (3, 0)])', expected: '2' },
          { input: 'count_colourings(3, [(0, 1), (1, 2), (2, 0)])', expected: '0' },
          { input: 'count_colourings(5, [(0, 1), (2, 3)])', expected: '8' },
        ] },
      { id: 'ex-recolour', prompt: [{ t: 'p', text: 'A bipartite graph and an arbitrary 0/1 colouring `given` are provided. Return the minimum number of vertices whose colour must change to make the colouring proper. (Hint: in each component compare `given` with the forced colouring and with its swap.)' }],
        starterCode: `def min_recolour(n, edges, given):
    # your code here
    pass`,
        solution: `from collections import deque

def min_recolour(n, edges, given):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n
    total = 0
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0
        members, queue = [s], deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    members.append(v)
                    queue.append(v)
        mismatches = sum(colour[v] != given[v] for v in members)
        total += min(mismatches, len(members) - mismatches)   # keep or swap this component
    return total`,
        tests: [
          { input: 'min_recolour(4, [(0, 1), (1, 2), (2, 3)], [0, 0, 0, 0])', expected: '2' },
          { input: 'min_recolour(3, [(0, 1), (1, 2)], [1, 0, 1])', expected: '0' },
          { input: 'min_recolour(5, [(0, 1), (2, 3), (3, 4)], [1, 1, 0, 0, 1])', expected: '2' },
          { input: 'min_recolour(2, [], [1, 0])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'bipartite/max-groups', title: 'Divide nodes into the maximum number of groups', level: 'interview', patterns: ['bfs'],
      statement: [{ t: 'p', text: 'An undirected graph has vertices $1 … n$ (possibly disconnected). Assign every vertex to one of $k$ non-empty groups numbered $1 … k$ so that for every edge $a$–$b$, the group numbers differ by **exactly** 1. Return the largest possible $k$, or $−1$ if no assignment exists. Prove your answer is optimal.' }],
      examples: [
        { input: 'n = 6, edges = [[1, 2], [1, 4], [1, 5], [2, 6], [2, 3], [4, 6]]', output: '4', explanation: 'Groups {5}, {1}, {2, 4}, {3, 6}.' },
        { input: 'n = 3, edges = [[1, 2], [2, 3], [3, 1]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 500$', '$0 ≤ m ≤ 10⁴$', 'no self-loops or repeated edges'],
      hints: [
        'Group numbers change by ±1 along each edge, so their parity is a 2-colouring. When is no assignment possible?',
        'In one connected component, if $v$ has the smallest group number, every vertex $x$ satisfies $g(x) − g(v) ≤ dist(v, x)$. What bound on the number of groups used by the component follows?',
        'BFS layers from $v$ use exactly $ecc(v) + 1$ groups (eccentricity = largest distance), and are valid in a bipartite graph. Try every $v$ in the component.',
        'Different components can occupy disjoint ranges of group numbers, one after another.',
      ],
      bruteForce: {
        idea: 'Try every assignment of group numbers $1 … n$ to the vertices; keep those using exactly the groups $1 … k$ with every edge differing by 1.',
        code: `from itertools import product

def magnificent_sets(n, edges):
    best = -1
    for g in product(range(1, n + 1), repeat=n):
        k = max(g)
        if len(set(g)) != k:
            continue                   # groups 1..k must all be non-empty
        if all(abs(g[a - 1] - g[b - 1]) == 1 for a, b in edges):
            best = max(best, k)
    return best`,
        time: '$O(nⁿ · m)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'BFS from every vertex: reject if any edge joins equal layers; per component keep the largest number of layers; sum over components.',
        code: `from collections import deque

def magnificent_sets(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a - 1].append(b - 1)
        adj[b - 1].append(a - 1)
    best = {}                              # component (its smallest vertex) -> most layers
    for s in range(n):
        dist = {s: 0}
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u] + 1
                    queue.append(v)
                elif dist[v] == dist[u]:   # edge inside a layer: an odd cycle
                    return -1
        key = min(dist)
        best[key] = max(best.get(key, 0), max(dist.values()) + 1)
    return sum(best.values())`,
        time: '$O(n · (n + m))$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Impossible iff not bipartite.** Along an edge the group number changes by exactly 1, so $g(x) % 2$ is a proper 2-colouring; with an odd cycle none exists. Conversely, a bipartite graph has the assignment below. The code detects an odd cycle as an edge inside one BFS layer (section D).' },
        { t: 'p', text: '**Upper bound for one component.** Let $v$ have the smallest group number in the component. Along a shortest path from $v$ to $x$, each edge raises $g$ by at most 1, so $g(x) ≤ g(v) + dist(v, x) ≤ g(v) + ecc(v)$. Group numbers inside a connected component form a contiguous range (consecutive edges change $g$ by 1), so the component uses at most $ecc(v) + 1 ≤ max over u of (ecc(u) + 1)$ distinct numbers.' },
        { t: 'p', text: '**Achieved.** In a bipartite component, BFS layers from the best $u$ give a valid assignment: an edge joins layers differing by at most 1, and never the same layer (that would be an odd cycle), so exactly 1. It uses $ecc(u) + 1$ groups, all non-empty. **Components** have no edges between them, so their ranges can be placed one after another ($1 … k₁$, then $k₁ + 1 … k₁ + k₂$, …); conversely, every group is non-empty, so each of the $k$ numbers is used by at least one component, and $k$ is at most the sum over components of the numbers each one uses, which is at most the sum of the per-component maxima. So the maximum is exactly that sum. Cost: one BFS per vertex, $O(n(n + m))$.' },
      ],
      tests: [
        { input: 'magnificent_sets(6, [[1, 2], [1, 4], [1, 5], [2, 6], [2, 3], [4, 6]])', expected: '4' },
        { input: 'magnificent_sets(3, [[1, 2], [2, 3], [3, 1]])', expected: '-1' },
        { input: 'magnificent_sets(1, [])', expected: '1' },
        { input: 'magnificent_sets(4, [])', expected: '4' },
        { input: 'magnificent_sets(4, [[1, 2], [2, 3], [3, 4]])', expected: '4' },
        { input: 'magnificent_sets(4, [[1, 2], [1, 3], [1, 4]])', expected: '3' },
        { input: 'magnificent_sets(5, [[1, 2], [3, 4], [4, 5]])', expected: '5' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Bipartite:** vertices split into two sides with every edge crossing ⇔ a proper 2-colouring. Trees, even cycles, grids ($(r + c) % 2$) are bipartite; odd cycles and self-loops are not.',
      '**Test:** BFS (or iterative DFS) from **every** uncoloured vertex; neighbours get the opposite colour; an edge with equal colours ⇒ not bipartite. $O(n + m)$.',
      '**Forced colouring:** inside a component colours are fixed once one vertex is; so a conflict proves impossibility, and there are $2ᶜ$ colourings for $c$ components.',
      '**Theorem:** bipartite ⇔ no odd cycle. (⇒) colours flip on each edge. (⇐) BFS parity colouring; a same-layer edge plus the two parent chains to their meeting point is a cycle of length $2j + 1$.',
      '**Certificates:** the two colour classes (yes) or an odd cycle (no), both checkable in linear time.',
      '**Union-find:** merge all neighbours of each vertex (sets = even-walk classes), then check edges; or **parity union-find** for edges arriving online, $O(α(n))$ per edge.',
      '**Matching [Advanced]:** augmenting paths (Berge), Kuhn $O(n · m)$, Hopcroft–Karp $O(m √n)$; König (max matching = min vertex cover) and Hall hold for bipartite graphs.',
    ],
    complexity: [
      { operation: '2-colouring (BFS/DFS)', worst: '$O(n + m)$', space: '$O(n + m)$', why: 'Each vertex once, each edge from both ends.' },
      { operation: 'odd cycle extraction', worst: '$O(n + m)$', space: '$O(n)$', why: 'BFS plus two parent climbs.' },
      { operation: 'parity union-find, $m$ edges', worst: '$O(m · α(n))$', space: '$O(n)$', why: 'Two finds per edge.' },
    ],
    templates: [
      { id: 'tpl-colour', title: 'BFS 2-colouring (all components)', code: `colour = [-1] * n
for s in range(n):
    if colour[s] != -1:
        continue
    colour[s] = 0
    queue = deque([s])
    while queue:
        u = queue.popleft()
        for v in adj[u]:
            if colour[v] == -1:
                colour[v] = 1 - colour[u]
                queue.append(v)
            elif colour[v] == colour[u]:
                return False          # not bipartite
return True` },
      { id: 'tpl-parity', title: 'Parity union-find edge', code: `ru, rv = find(u), find(v)         # find also makes parity[x] root-relative
if ru == rv:
    conflict = parity[u] == parity[v]
else:
    parent[ru] = rv
    parity[ru] = parity[u] ^ parity[v] ^ 1` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'Bipartite graph?', back: 'Vertices split into two sides with every edge between the sides; equivalently, a proper 2-colouring.' },
    { id: 'fc-theorem', front: 'Characterisation of bipartite graphs?', back: 'No cycle of odd length.' },
    { id: 'fc-test', front: 'How to test bipartiteness?', back: 'BFS/DFS colouring from every uncoloured vertex; a same-colour edge means no.' },
    { id: 'fc-forced', front: 'Why does one conflict prove impossibility?', back: 'Colours are forced in a component once one vertex is fixed; the only other option is the swap, which conflicts too.' },
    { id: 'fc-count', front: 'Number of 2-colourings?', back: '$2ᶜ$ for $c$ components if bipartite, else 0.' },
    { id: 'fc-layer', front: 'BFS conflict edge joins which layers?', back: 'The same layer ($|dist(u) − dist(v)| ≤ 1$ and same parity).' },
    { id: 'fc-cycle', front: 'How to extract the odd cycle?', back: 'Climb parents from both ends of the same-layer edge in lockstep to the meeting vertex; length $2j + 1$.' },
    { id: 'fc-grid', front: 'Why are grids bipartite?', back: 'Each move changes $r + c$ by 1: colour by $(r + c) % 2$.' },
    { id: 'fc-uf', front: 'Union-find bipartite test?', back: 'Union all neighbours of each vertex, then fail if some edge has both ends in one set.' },
    { id: 'fc-parity', front: 'Parity union-find link formula?', back: '$parity[ru] = parity[u] ⊕ parity[v] ⊕ 1$; same root and equal parities = conflict.' },
    { id: 'fc-matching', front: 'Augmenting path?', back: 'Alternating path between two unmatched vertices; flipping it adds one matched edge (Berge).' },
    { id: 'fc-konig', front: 'König\'s theorem?', back: 'In a bipartite graph, maximum matching size = minimum vertex cover size.' },
  ],
};
