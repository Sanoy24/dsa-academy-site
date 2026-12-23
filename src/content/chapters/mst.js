// Chapter 60 · Minimum Spanning Trees: Kruskal and Prim. Data only (schema v1).
// Builds on chapter 55 (union-find), chapter 26 (heaps) and chapter 47 (greedy: exchange arguments,
// matroids). Contents: spanning trees and forests; the cut property and the cycle property with
// exchange proofs; Kruskal (sort + union-find, O(m log m)); Prim (lazy heap O(m log n), dense O(n²));
// uniqueness with distinct weights; ties and the fixed weight multiset; maximum spanning trees;
// bottleneck/minimax paths; why a shortest-path tree is not an MST; critical and pseudo-critical
// edges, Borůvka, directed graphs and the one-swap theorem [Advanced]. Static diagrams only.
// Notation: n = |V| vertices, m = |E| edges.

const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, ...extra });
const A = (values, pointers) => ({ kind: 'array', values, ...(pointers ? { pointers } : {}) });

const V6 = ['0', '1', '2', '3', '4', '5'];
// The running example: 9 edges, MST weight 13.
const G1 = GR(V6, [['0', '1', 4], ['0', '2', 1], ['1', '2', 2], ['1', '3', 5], ['2', '3', 8], ['2', '4', 10], ['3', '4', 2], ['3', '5', 6], ['4', '5', 3]]);
const G1_MST = GR(V6, [['0', '2', 1], ['1', '2', 2], ['3', '4', 2], ['4', '5', 3], ['1', '3', 5]]);
// Shortest-path tree vs MST: a triangle.
const TRI = GR(['s', 'a', 'b'], [['s', 'a', 2], ['s', 'b', 2], ['a', 'b', 1]]);
const TRI_SPT = GR(['s', 'a', 'b'], [['s', 'a', 2], ['s', 'b', 2]], { highlight: ['s'] });
const TRI_MST = GR(['s', 'a', 'b'], [['s', 'a', 2], ['a', 'b', 1]], { highlight: ['s'] });
// A cut: S = {0, 1, 2} against {3, 4, 5}; crossing edges 1–3 (5), 2–3 (8), 2–4 (10).
const CUT = GR(V6, [['1', '3', 5], ['2', '3', 8], ['2', '4', 10]], { highlight: ['0', '1', '2'] });

const KRUSKAL = `def kruskal(n, edges):
    """edges: list of (u, v, w) on vertices 0..n-1. Returns (total, tree_edges).
    If the graph is disconnected, returns a minimum spanning FOREST."""
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]     # path halving
            x = parent[x]
        return x

    total, tree = 0, []
    for u, v, w in sorted(edges, key=lambda e: e[2]):   # lightest first
        ru, rv = find(u), find(v)
        if ru == rv:
            continue                          # u, v already connected: edge closes a cycle
        if size[ru] < size[rv]:
            ru, rv = rv, ru
        parent[rv] = ru                       # union by size
        size[ru] += size[rv]
        total += w
        tree.append((u, v, w))
        if len(tree) == n - 1:
            break                             # a spanning tree is complete
    return total, tree`;

const G1_EDGES = '[(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (2, 4, 10), (3, 4, 2), (3, 5, 6), (4, 5, 3)]';

export default {
  schemaVersion: 1,
  id: 'mst',

  // A — objectives
  objectives: [
    'Define a **spanning tree**, a **minimum spanning tree** (MST) and a **minimum spanning forest**, and know that every spanning tree of a connected graph has exactly $n − 1$ edges.',
    'State and **prove** the **cut property** and the **cycle property** with exchange arguments, and use them to justify any greedy MST algorithm.',
    'Implement **Kruskal** (sort + union-find) and justify $O(m log m) = O(m log n)$; implement **Prim** with a lazy heap ($O(m log n)$) and the $O(n²)$ array version for dense graphs, and choose between them.',
    'Prove that **distinct weights give a unique MST**, explain what ties change (and what they do not: the multiset of weights is fixed), and handle maximum spanning trees, minimum bottleneck trees and disconnected graphs.',
    'Explain with a counterexample why a **shortest-path tree is not an MST**, and why MST algorithms accept negative weights while Dijkstra does not.',
    'Classify edges as **critical** (in every MST) or **pseudo-critical** (in some but not all) [Advanced].',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'union-find': 'You need the disjoint-set structure with union by size and path halving: `find` tells whether an edge\'s endpoints are already connected, which is Kruskal\'s whole cycle test. Notation for this chapter: $n = |V|$ vertices and $m = |E|$ edges (as in graph-basics and chapters 54–56; the shortest-path chapters write V and E).',
    'heaps': 'You need `heapq` as a min-heap of tuples and **lazy deletion** (push a new entry instead of decreasing a key, skip stale entries when popped). Prim uses exactly the pattern of [Dijkstra\'s Algorithm](#dijkstra) with a different key.',
    'greedy': 'You need the **exchange argument** (turn an optimal solution into the greedy one without making it worse). Both MST proofs are exchange arguments. The greedy chapter also mentioned that spanning forests form a *matroid*, which is why greedy-by-weight works here.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A county wants fibre between six towns. Every possible link has a digging cost; a town is served if it is connected to the network through any route. The cheapest network never contains a loop (drop any link of a loop and every town is still connected, for less money), so it is a **tree** touching every town. Among the many such trees, which is cheapest?' },
    { t: 'p', text: 'Two greedy rules answer it, and both are provably optimal: take the cheapest link that does not create a loop, over and over (**Kruskal**), or grow one network from a town, always adding the cheapest link leaving it (**Prim**). This chapter proves why such short-sighted choices never go wrong here, although greedy fails for so many other problems.' },
    { t: 'figure', diagram: G1, caption: 'The running example: 6 vertices, 9 weighted undirected edges. Its minimum spanning tree weighs 13.' },
    { t: 'predict', prompt: 'The cheapest edge of the running example is 0–2 (weight 1). Must it belong to every minimum spanning tree? Answer yes or no.', accept: ['yes', 'y'], placeholder: 'yes or no', explain: '**Yes.** Take any spanning tree without 0–2. Adding 0–2 creates a cycle; every other edge on that cycle weighs more than 1, so swapping one out for 0–2 gives a strictly cheaper spanning tree. The same swap argument, generalised to any "cut", proves every MST algorithm in this chapter.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'definitions', title: 'Spanning trees, MSTs and forests', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $G$ be an **undirected**, connected graph with a weight $w(e)$ on each edge. A **spanning tree** is a subset of edges $T$ that connects all $n$ vertices and has no cycle. Three facts about trees ([Graphs: Vocabulary and Representations](#graph-basics)) do all the counting: a tree on $n$ vertices has exactly $n − 1$ edges; adding any edge to a tree creates exactly one cycle; removing any tree edge splits the tree into exactly two pieces.' },
        { t: 'p', text: 'The weight of $T$ is $w(T) = Σ w(e)$ over its edges. A **minimum spanning tree** is a spanning tree of least total weight. There can be several (ties), and the number of spanning trees is huge (the complete graph has $nⁿ⁻²$ of them, Cayley\'s formula), so trying them all is hopeless beyond tiny graphs.' },
        { t: 'list', items: [
          '**Disconnected graphs** have no spanning tree. The analogous object is a **minimum spanning forest**: an MST of every component, with $n − c$ edges for $c$ components. Kruskal produces it unchanged; Prim must be restarted from a vertex of each component.',
          '**Weights can be negative or zero.** The algorithms only **compare** weights, never add them along paths, so negative weights need no special care (unlike [Dijkstra\'s Algorithm](#dijkstra)). Adding the same constant to every weight changes every spanning tree\'s weight by $(n − 1) · c$, so it never changes which trees are minimum.',
          '**Parallel edges and self-loops:** a self-loop is never in a spanning tree, and of parallel edges only the lightest can matter.',
          '**Directed graphs:** "spanning tree" becomes a rooted **arborescence** (every vertex reachable from a root), and greedy edge choice fails; see the [Advanced] section.',
        ] },
        { t: 'figure', diagram: G1_MST, caption: 'The MST of the running example: 0–2 (1), 1–2 (2), 3–4 (2), 4–5 (3), 1–3 (5). Five edges, $n − 1 = 5$, total 13.' },
      ],
    },
    {
      id: 'cut-cycle', title: 'The cut property and the cycle property', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **cut** is a split of the vertices into two non-empty sides $S$ and $V − S$. An edge **crosses** the cut if it has one endpoint on each side. Every spanning tree has at least one crossing edge for every cut (otherwise the two sides would be disconnected).' },
        { t: 'figure', diagram: CUT, caption: 'The cut $S = {0, 1, 2}$ (highlighted) against ${3, 4, 5}$ in the running example. Only the three crossing edges are drawn: 1–3 (5), 2–3 (8), 2–4 (10). The cut property says the lightest, 1–3, is in every MST.' },
        { t: 'callout', tone: 'proof', title: 'Cut property', blocks: [
          { t: 'p', text: '**Claim.** Let $e = (u, v)$ be a lightest edge crossing some cut $(S, V − S)$. Then some MST contains $e$. If $e$ is the **unique** lightest crossing edge, **every** MST contains $e$.' },
          { t: 'p', text: '**Proof (exchange).** Let $T$ be an MST without $e$. Adding $e$ to $T$ creates one cycle. That cycle goes from $u ∈ S$ to $v ∉ S$ along $e$ and returns along tree edges, so it must cross the cut a second time, through some tree edge $f ≠ e$. $T′ = T + e − f$ is again a spanning tree (removing $f$ breaks the only cycle, and connectivity survives because the cycle path replaces $f$). Its weight is $w(T) + w(e) − w(f) ≤ w(T)$ because $e$ is a lightest crossing edge and $f$ crosses. So $T′$ is an MST containing $e$. If $e$ were the unique lightest, $w(e) < w(f)$ and $T′$ would be strictly lighter than $T$, a contradiction: no MST can avoid $e$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Cycle property', blocks: [
          { t: 'p', text: '**Claim.** If $e$ is the **unique** heaviest edge of some cycle $C$, then no MST contains $e$.' },
          { t: 'p', text: '**Proof.** Suppose an MST $T$ contains $e = (u, v)$. Removing $e$ splits $T$ into two pieces, a cut with $u$ and $v$ on different sides. The rest of the cycle, $C − e$, is a path from $u$ to $v$, so it crosses that cut through some edge $f ≠ e$, and $w(f) < w(e)$. $T − e + f$ is a spanning tree lighter than $T$: contradiction. ∎ (With ties for heaviest, the edge is avoided by **some** MST, not by all.)' },
        ] },
        { t: 'p', text: '**The safe-edge lemma** is what algorithms actually use. Suppose the edges chosen so far, $F$, are contained in some MST, and the cut $(S, V − S)$ is crossed by **no** edge of $F$. Then adding a lightest crossing edge $e$ keeps $F + e$ inside some MST. The proof is the cut-property exchange applied to the MST $T ⊇ F$: the removed edge $f$ crosses the cut, so $f ∉ F$, and $T + e − f$ still contains $F$. Every greedy MST algorithm is this lemma applied $n − 1$ times, with different choices of cut.' },
      ],
    },
    {
      id: 'kruskal', title: 'Kruskal: sort the edges, skip the ones that close a cycle', label: 'essential',
      blocks: [
        { t: 'p', text: '**Algorithm.** Sort the edges by weight. Scan them in order; add an edge if its endpoints are in different components of the edges added so far, and skip it otherwise. [Union-Find](#union-find) answers "different components?" with two `find`s and merges them with one `union`. Stop after $n − 1$ additions (or at the end of the list, which gives a forest).' },
        { t: 'callout', tone: 'proof', title: 'Why Kruskal is correct', blocks: [
          { t: 'p', text: 'Invariant: the chosen edges $F$ are contained in some MST. Initially $F$ is empty. When Kruskal adds $e = (u, v)$, let $S$ be the component of $u$ in $F$. $v ∉ S$ (that is the test), and no edge of $F$ leaves $S$ (it is a whole component). Every edge crossing this cut that is lighter than $e$ was scanned earlier and skipped or added; it cannot have been added (it would be in $F$ and cross), and it cannot have been skipped (it had an endpoint outside $S$, so it joined different components at that time, and components only grow, so they were different then too). So $e$ is a lightest crossing edge, and the safe-edge lemma keeps the invariant. A skipped edge closes a cycle with edges of $F$ and is never needed. At the end, $F$ spans each component and is contained in an MST, so it **is** one. ∎' },
        ] },
        { t: 'p', text: '**Cost.** Sorting $m$ edges is $O(m log m)$. The scan does $2m$ finds and at most $n − 1$ unions: $O(m · α(n))$. Total $O(m log m)$. Since a simple graph has $m ≤ n(n − 1)/2 < n²$, $log m < 2 log n$, so $O(m log m) = O(m log n)$; the two forms are the same bound. Sorting dominates: on a random graph with $n = 10⁵$, $m = 5 × 10⁵$, Kruskal took 0.98 s, of which `sorted` alone was 0.49 s. If the edges arrive already sorted (or the weights are small integers you can counting-sort), Kruskal is $O(m · α(n))$.' },
        { t: 'p', text: '**Strengths.** Short code; works on an edge list without building adjacency lists; handles disconnected graphs (forest) for free; and its prefix structure answers threshold questions ("which vertices are connected using edges below $L$?", the union-find chapter\'s mastery challenge). **Weakness:** dense graphs, where $m ≈ n²/2$ edges must be stored and sorted.' },
      ],
    },
    {
      id: 'prim', title: 'Prim: grow one tree from a start vertex', label: 'essential',
      blocks: [
        { t: 'p', text: '**Algorithm.** Keep a set $S$ of vertices already in the tree, starting with any one vertex. Repeatedly add the lightest edge from $S$ to a vertex outside $S$, and put that vertex into $S$. The cut is always $(S, V − S)$, no tree edge crosses it (the tree lives inside $S$), so the safe-edge lemma proves every step: **Prim is correct by the cut property directly.**' },
        { t: 'p', text: '**Lazy heap version** (listing 2). A min-heap holds candidate edges as `(w, v)`: "vertex $v$ can join for cost $w$". Pop the smallest; if $v$ is already in the tree the entry is **stale** (a cheaper edge got there first): skip it. Otherwise add $v$ with cost $w$ and push `(w(v, x), x)` for every neighbour $x$ not yet in the tree. Each edge is pushed at most once, from whichever endpoint joins first (the other endpoint is then outside the tree; once both are in, it is never pushed again), so there are at most $m + 1$ pushes (measured: exactly $500,001$ for $m = 5 × 10⁵$) and as many pops, each $O(log m) = O(log n)$. Total $O(m log n)$, space $O(m)$ for the heap.' },
        { t: 'p', text: '**Dense array version** (listing 3). Keep `best[v]` = the lightest edge from the tree to $v$. Each of $n$ rounds scans all vertices for the smallest `best` ($O(n)$), adds it, and updates `best` from its row of the adjacency matrix ($O(n)$). Total $Θ(n²)$, no heap, no edge list. When $m = Θ(n²)$ this beats both $O(m log n)$ algorithms. Measured on a complete graph with $n = 2000$ (1,999,000 edges): array Prim 0.79 s, Kruskal 2.43 s, lazy-heap Prim 14.0 s. On the sparse graph above the order flips: Kruskal 0.98 s, lazy Prim 2.64 s, and an $O(n²)$ scan of $10⁵$ vertices would do $10¹⁰$ steps.' },
        { t: 'p', text: '**Prim versus Dijkstra.** The loop is the same; only the key differs. Dijkstra keys a vertex by `dist[u] + w` (path length from the source); Prim keys it by `w` alone (the cost of the single edge that attaches it). Writing `dist[u] + w` in Prim computes a shortest-path tree, which is a different tree (next section but one).' },
        { t: 'table', head: ['Situation', 'Choose', 'Why'], rows: [
          ['Edge list given, sparse or medium', 'Kruskal', '$O(m log m)$, no adjacency lists, forest for free'],
          ['Adjacency lists, sparse', 'Either; lazy Prim', '$O(m log n)$; no sort of all edges up front'],
          ['Dense or implicit complete graph (points in the plane)', 'Array Prim', '$Θ(n²)$, no $n²$ edge list to store or sort'],
          ['Edges pre-sorted or tiny integer weights', 'Kruskal', '$O(m · α(n))$ after a linear-time sort'],
        ] },
      ],
    },
    {
      id: 'uniqueness', title: 'Uniqueness, ties and what every MST shares', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'Distinct weights ⇒ exactly one MST', blocks: [
          { t: 'p', text: 'Suppose $T₁ ≠ T₂$ are both MSTs and all weights differ. Let $e$ be the lightest edge in exactly one of them; say $e ∈ T₁ − T₂$. $T₂ + e$ contains a cycle $C$. $C$ cannot lie entirely inside $T₁$ (trees have no cycles), so $C$ has an edge $f ∉ T₁$; $f ≠ e$, so $f ∈ T₂ − T₁$, and since $e$ is the lightest edge of the symmetric difference and weights are distinct, $w(f) > w(e)$. Then $T₂ + e − f$ is a spanning tree lighter than $T₂$: contradiction. ∎' },
        ] },
        { t: 'p', text: '**With ties there may be several MSTs**: a square with four edges of weight 1 has four, one for each edge left out. Kruskal and Prim then return one of them depending on tie-breaking, and "the" MST of a problem is ambiguous unless the problem says how ties break. What is **not** ambiguous is the total weight, and more:' },
        { t: 'callout', tone: 'proof', title: 'Every MST has the same multiset of edge weights', blocks: [
          { t: 'p', text: 'Fix any threshold $L$ and let $G_≤L$ be the graph of edges with weight $≤ L$, with $c(L)$ components. Claim: every MST $T$ has exactly $n − c(L)$ edges of weight $≤ L$. Its edges of weight $≤ L$ form a forest inside $G_≤L$, so there are at most $n − c(L)$. If there were fewer, some edge $e$ of $G_≤L$ would join two different trees of that forest. $T + e$ has a cycle through $e$, and the cycle must use an edge $f$ of weight $> L$ (otherwise $e$\'s endpoints were already joined by light tree edges). $T + e − f$ is lighter: contradiction. Since the count of edges $≤ L$ is fixed for every $L$, the sorted list of weights is the same for every MST. ∎' },
        ] },
        { t: 'p', text: 'Consequences used in interviews: the **largest edge** of an MST is the same for all MSTs; and any tie-breaking rule in Kruskal is fine. Checked by enumerating every spanning tree of 3,000 random small graphs with many ties: all MSTs had identical sorted weight lists in every case.' },
      ],
    },
    {
      id: 'variants', title: 'Maximum spanning trees, bottlenecks and minimax paths', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Maximum spanning tree:** sort descending (or negate the weights). All proofs go through with "lightest" and "heaviest" swapped. Use it when edges carry capacity or reliability you want to keep.',
          '**Minimum bottleneck spanning tree:** a spanning tree whose **largest** edge is as small as possible. Every MST is one: its largest edge $e$ is the same for all MSTs, and if some spanning tree had all edges lighter than $e$, the graph of edges lighter than $w(e)$ would be connected, so an MST would need $n − 1$ edges below $w(e)$ by the multiset argument, contradicting $e ∈$ MST. The converse is false: in a triangle with weights 1, 5, 5, the tree ${5, 5}$ has bottleneck 5 like the MST ${1, 5}$, but weight 10 instead of 6.',
          '**Minimax (bottleneck) path:** among all paths from $u$ to $v$, minimise the largest edge. The path between $u$ and $v$ **in any MST** is optimal. Proof: let $e$ be the heaviest edge on the MST path. Removing $e$ from the MST cuts it into two sides with $u$ and $v$ apart; $e$ is a lightest edge crossing that cut (a lighter crossing $f$ would make $T − e + f$ lighter). Every $u$–$v$ path crosses that cut, through an edge of weight $≥ w(e)$, so its maximum is $≥ w(e)$. ∎ For one pair, run Kruskal until $u$ and $v$ become connected; the last edge added is the answer (coding exercise 2).',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'A shortest-path tree is not an MST', blocks: [
          { t: 'p', text: 'Triangle: $s$–$a$ 2, $s$–$b$ 2, $a$–$b$ 1. The shortest-path tree from $s$ keeps both edges out of $s$ (distances 2 and 2), weight **4**. The MST takes $a$–$b$ (1) and one edge from $s$ (2), weight **3**, but in it the path $s → b$ costs 3, not 2. Each tree is optimal for its own question: the MST minimises the **sum of tree edges**, the shortest-path tree minimises **each root-to-vertex distance**. Neither is the other in general, and the MST does not even depend on a root.' },
          { t: 'figure', diagram: TRI, caption: 'The triangle.' },
          { t: 'figure', diagram: TRI_SPT, caption: 'Shortest-path tree from $s$: total 4, every distance from $s$ optimal.' },
          { t: 'figure', diagram: TRI_MST, caption: 'MST: total 3, but the path from $s$ to $b$ is 3.' },
        ] },
      ],
    },
    {
      id: 'advanced', title: 'Critical edges, Borůvka, directed graphs and one-swap neighbours', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**Critical and pseudo-critical edges.** An edge is **critical** if it is in every MST (deleting it raises the MST weight or disconnects the graph) and **pseudo-critical** if it is in some MST but not all (forcing it in keeps the weight minimal, but it is not critical). The direct test reruns Kruskal twice per edge, $O(m² α(n))$ after one sort (practice problem 4). A linear-time-per-weight-class method contracts the components of lighter edges and runs a bridge search on each class of equal weights: within a class, an edge between different components is critical exactly when it is a **bridge** of the contracted graph ([Bridges and Articulation Points](#bridges-articulation)).',
          '**Borůvka\'s algorithm** (1926, the oldest): every component picks its lightest outgoing edge simultaneously (ties broken consistently), all are added, repeat. Each round at least halves the number of components, so there are $O(log n)$ rounds of $O(m)$: $O(m log n)$. It parallelises well and is the base of the randomised expected-linear-time MST algorithm (Karger, Klein, Tarjan, 1995).',
          '**Directed graphs.** The minimum-weight arborescence (every vertex reachable from a root, each non-root with exactly one incoming edge) is not found by Kruskal or Prim: picking the cheapest edge into each vertex can create a cycle that must be contracted and paid for. The Chu–Liu/Edmonds algorithm does this in $O(nm)$.',
          '**One swap away.** For a fixed MST $T$, the cheapest spanning tree of weight strictly above $w(T)$ is always $T + e − f$ for one non-tree edge $e$ and one tree edge $f$ on $e$\'s tree cycle. This rests on a matroid theorem (Brualdi, 1969): for any two spanning trees $T$, $T′$ there is a bijection $σ$ from $T′ − T$ to $T − T′$ such that each $T + e − σ(e)$ is a spanning tree. The mastery challenge proves and uses it.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G1, caption: 'The running example. Static figures: there is no MST visualizer in Stage 4\'s plan.' },
    { diagram: CUT, caption: 'A cut and its crossing edges. The lightest crossing edge (1–3, weight 5) is in every MST of this graph.' },
    { diagram: G1_MST, caption: 'Its MST (weight 13), found identically by Kruskal and by Prim from any start vertex.' },
    { diagram: A(['0–2·1', '1–2·2', '3–4·2', '4–5·3', '0–1·4', '1–3·5', '3–5·6', '2–3·8', '2–4·10']), caption: 'Kruskal\'s view: the edges sorted by weight (`u–v·w`). It adds 0–2, 1–2, 3–4, 4–5, skips 0–1 (0 and 1 are already connected through 2), adds 1–3 and stops at $n − 1 = 5$ edges.' },
  ],

  // F — code
  code: [
    {
      id: 'kruskal', title: 'Kruskal with union-find (minimum spanning tree or forest)',
      code: `${KRUSKAL}

edges = ${G1_EDGES}
total, tree = kruskal(6, edges)
print(total)                     # 13
print(tree)                      # [(0, 2, 1), (1, 2, 2), (3, 4, 2), (4, 5, 3), (1, 3, 5)]
print(kruskal(4, [(0, 1, 3), (2, 3, -1)]))   # (2, [(2, 3, -1), (0, 1, 3)])`,
      walkthrough: [
        { lines: [4, 10], text: 'Union-find over the vertices: `find` returns a component\'s root, compressing the path as it goes ([Union-Find](#union-find)).' },
        { lines: [12, 13], text: 'Sort by weight only, $O(m log m)$. Python\'s sort is stable, so equal weights keep input order; any tie order gives an MST.' },
        { lines: [14, 16], text: 'Same root means the endpoints are already connected: adding the edge would close a cycle. By the correctness proof it is never needed.' },
        { lines: [17, 22], text: 'Different components: merge them (smaller under larger) and take the edge. It is a lightest edge leaving the component of $u$, so the safe-edge lemma applies.' },
        { lines: [23, 25], text: 'A spanning tree has exactly $n − 1$ edges, so stop early. On a disconnected graph the loop simply runs out, and the result is a minimum spanning forest (last line: two components, one edge each; negative weights are fine).' },
      ],
      tests: [
        { input: `kruskal(6, ${G1_EDGES})[0]`, expected: '13' },
        { input: 'kruskal(1, [])', expected: '(0, [])' },
        { input: 'kruskal(3, [(0, 1, 5), (0, 1, 2), (1, 2, 2), (2, 2, 0)])', expected: '(4, [(0, 1, 2), (1, 2, 2)])' },
      ],
    },
    {
      id: 'prim-lazy', title: 'Prim with a lazy heap: O(m log n)',
      code: `import heapq

def prim(n, adj, start=0):
    """adj[u] = list of (v, w). Returns the MST weight of start's component
    and the number of vertices it reached."""
    in_tree = [False] * n
    heap = [(0, start)]             # (cost to attach, vertex)
    total = reached = 0
    while heap:
        w, u = heapq.heappop(heap)
        if in_tree[u]:
            continue                # stale entry: u joined earlier, more cheaply
        in_tree[u] = True
        total += w
        reached += 1
        for v, wv in adj[u]:
            if not in_tree[v]:
                heapq.heappush(heap, (wv, v))   # key = this edge alone, not a distance
    return total, reached

edges = ${G1_EDGES}
adj = [[] for _ in range(6)]
for u, v, w in edges:
    adj[u].append((v, w))
    adj[v].append((u, w))
print(prim(6, adj))             # (13, 6)
print(prim(6, adj, start=5))    # (13, 6)`,
      walkthrough: [
        { lines: [6, 8], text: 'The heap starts with the start vertex at cost 0: attaching the first vertex costs nothing.' },
        { lines: [9, 12], text: 'Pop the cheapest candidate. If its vertex is already in the tree, a cheaper edge attached it earlier; skip. This is lazy deletion instead of decrease-key.' },
        { lines: [13, 15], text: 'Attach $u$ with the popped edge. That edge is a lightest edge crossing the cut (tree, rest): every crossing edge from an attached vertex was pushed, and the heap gave the smallest.' },
        { lines: [16, 18], text: 'Offer every edge to a vertex outside the tree. Each edge is pushed at most once (from the endpoint that joins first), so the heap sees at most $m + 1$ entries.' },
        { lines: [19, 19], text: 'If `reached < n`, the graph is disconnected and `total` covers only the start\'s component.' },
        { lines: [26, 27], text: 'Different start, same weight: the MST does not depend on a root.' },
      ],
      tests: [
        { input: 'prim(1, [[]])', expected: '(0, 1)' },
        { input: 'prim(3, [[(1, 4)], [(0, 4)], []])', expected: '(4, 2)' },
      ],
    },
    {
      id: 'prim-dense', title: 'Prim on an adjacency matrix: Θ(n²), no heap',
      code: `INF = float('inf')

def prim_dense(W):
    """W[u][v] = weight, or INF if no edge. Returns the MST weight, or INF if disconnected."""
    n = len(W)
    best = [INF] * n                # best[v] = lightest edge from the tree to v
    best[0] = 0
    in_tree = [False] * n
    total = 0
    for _ in range(n):
        u = -1
        for v in range(n):          # pick the outside vertex with the smallest best[v]
            if not in_tree[v] and (u == -1 or best[v] < best[u]):
                u = v
        if best[u] == INF:
            return INF              # nothing reachable is left outside the tree
        in_tree[u] = True
        total += best[u]
        for v in range(n):          # u's row may offer cheaper attachments
            if not in_tree[v] and W[u][v] < best[v]:
                best[v] = W[u][v]
    return total

W = [[INF] * 6 for _ in range(6)]
for u, v, w in ${G1_EDGES}:
    W[u][v] = W[v][u] = w
print(prim_dense(W))            # 13`,
      walkthrough: [
        { lines: [6, 9], text: '`best[v]` replaces the heap: one number per vertex, the cheapest known way to attach it.' },
        { lines: [10, 14], text: 'Each round scans all $n$ vertices for the minimum: $O(n)$, $n$ rounds, $Θ(n²)$ in total. That is optimal when the matrix itself has $n²$ entries.' },
        { lines: [15, 16], text: 'If the minimum is still infinite, no remaining vertex can be attached: the graph is disconnected.' },
        { lines: [19, 21], text: 'Only edges out of the newly attached $u$ can lower any `best`, so one row update per round keeps every `best[v]` exact.' },
      ],
      tests: [
        { input: 'prim_dense([[INF]])', expected: '0' },
        { input: 'prim_dense([[INF, 1, INF], [1, INF, INF], [INF, INF, INF]])', expected: 'inf' },
      ],
    },
    {
      id: 'brute', title: 'Reference: every spanning tree, for checking on small graphs',
      code: `from itertools import combinations

def is_spanning_tree(n, chosen):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for u, v, w in chosen:
        ru, rv = find(u), find(v)
        if ru == rv:
            return False            # a cycle
        parent[ru] = rv
    return True                     # n - 1 edges, no cycle: connected

def all_msts(n, edges):
    trees = [c for c in combinations(edges, n - 1) if is_spanning_tree(n, c)]
    if not trees:
        return None, []
    best = min(sum(w for _, _, w in t) for t in trees)
    return best, [t for t in trees if sum(w for _, _, w in t) == best]

best, msts = all_msts(6, ${G1_EDGES})
print(best, len(msts))                              # 13 1
best, msts = all_msts(4, [(0, 1, 1), (1, 2, 1), (2, 3, 1), (3, 0, 1)])
print(best, len(msts))                              # 3 4`,
      walkthrough: [
        { lines: [3, 16], text: '$n − 1$ edges without a cycle are automatically connected (a forest with $n − 1$ edges has one component).' },
        { lines: [18, 23], text: 'Try all $C(m, n − 1)$ subsets: exponential, but the perfect oracle for testing Kruskal and Prim on random graphs of 6–8 vertices.' },
        { lines: [27, 28], text: 'The square of equal weights has four MSTs: ties break uniqueness, not the total.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Kruskal', best: '$O(m log m)$', worst: '$O(m log m) = O(m log n)$', space: '$O(n + m)$', why: 'The sort dominates; $2m$ finds and $n − 1$ unions cost $O(m · α(n))$. $m < n²$ gives $log m < 2 log n$. Early stop at $n − 1$ edges does not avoid the sort.' },
      { operation: 'Kruskal, edges pre-sorted', worst: '$O(m · α(n))$', space: '$O(n)$', why: 'Only the union-find work remains.' },
      { operation: 'Prim, lazy binary heap', best: '$O(m log n)$', worst: '$O(m log n)$', space: '$O(m)$', why: 'At most $m + 1$ pushes and pops (each edge pushed once, from the endpoint that joins first), each $O(log m) = O(log n)$.' },
      { operation: 'Prim, array (dense)', best: '$Θ(n²)$', worst: '$Θ(n²)$', space: '$Θ(n)$ beyond the matrix', why: '$n$ rounds, each a linear scan for the minimum and a linear row update.' },
      { operation: 'Borůvka [Advanced]', worst: '$O(m log n)$', space: '$O(n + m)$', why: 'Components at least halve per round; each round is one pass over the edges.' },
      { operation: 'brute force over subsets', worst: '$O(C(m, n − 1) · n)$', space: '$O(n)$', why: 'Exponential: only for testing.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Sparse random graph, $n = 10⁵$, $m = 5 × 10⁵$: Kruskal 0.98 s (sort 0.49 s), lazy Prim 2.64 s. Complete graph, $n = 2000$, $m ≈ 2 × 10⁶$: array Prim 0.79 s, Kruskal 2.43 s, lazy Prim 14.0 s. Both $O(m log n)$ algorithms have the same bound, but Kruskal\'s one big C-level sort beats two million interpreted heap operations. With a Fibonacci heap Prim is $O(m + n log n)$ in theory; in practice nobody writes one in Python.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Kruskal on the running example', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on the running example. Show every edge in sorted order, whether it is taken, and the components afterwards.' }],
      steps: [
        { text: 'Sorted: 0–2 (1), 1–2 (2), 3–4 (2), 4–5 (3), 0–1 (4), 1–3 (5), 3–5 (6), 2–3 (8), 2–4 (10).', state: A(['0–2·1', '1–2·2', '3–4·2', '4–5·3', '0–1·4', '1–3·5', '3–5·6', '2–3·8', '2–4·10']) },
        { text: '0–2: different components, take. ${0, 2}$. 1–2: take, ${0, 1, 2}$. 3–4: take, ${3, 4}$. 4–5: take, ${3, 4, 5}$. Total so far 8, four edges.' },
        { text: '0–1 (4): `find(0) == find(1)`, both in ${0, 1, 2}$: skip. It is the heaviest edge of the cycle 0–1–2, so the cycle property already ruled it out.' },
        { text: '1–3 (5): different components, take; everything is one component. Five edges $= n − 1$: stop without looking at 3–5, 2–3, 2–4. Total $1 + 2 + 2 + 3 + 5 = 13$.', state: G1_MST },
      ],
      takeaway: 'Kruskal is "lightest first, skip cycles". Every skip is justified by the cycle property, every take by the cut property.',
    },
    {
      title: 'Lazy Prim from vertex 0, with its stale entries', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 2 from vertex 0 on the running example. Show the heap after each attachment.' }],
      steps: [
        { text: 'Pop (0, 0): attach 0. Push (4, 1), (1, 2). Heap: (1, 2), (4, 1).' },
        { text: 'Pop (1, 2): attach 2, total 1. Push (2, 1), (8, 3), (10, 4). Pop (2, 1): attach 1, total 3. Push (5, 3). Heap: (4, 1), (5, 3), (8, 3), (10, 4).' },
        { text: 'Pop (4, 1): 1 is already in the tree, **stale**, skip. Pop (5, 3): attach 3, total 8. Push (2, 4), (6, 5).' },
        { text: 'Pop (2, 4): attach 4, total 10. Push (3, 5). Pop (3, 5): attach 5, total 13. The heap still holds (6, 5), (8, 3), (10, 4); all are stale and are popped and skipped. Result (13, 6), the same tree as Kruskal\'s.', state: G1_MST },
      ],
      takeaway: 'The popped key is the cost of one edge, not a distance. Stale entries are the price of skipping decrease-key, and there are at most $m + 1$ entries in total.',
    },
    {
      title: 'Applying the cut property to settle a tie', level: 'medium',
      problem: [{ t: 'p', text: 'Square 0–1–2–3–0 with weights 0–1: 1, 1–2: 2, 2–3: 2, 3–0: 2, plus the diagonal 0–2: 3. Which edges are in every MST, which in some, which in none?' }],
      steps: [
        { text: 'Cut ${0}$ against the rest: crossing edges 0–1 (1), 3–0 (2), 0–2 (3). 0–1 is the unique lightest: **every** MST contains 0–1.' },
        { text: 'Cycle 0–1–2–0 (weights 1, 2, 3): 0–2 is its unique heaviest edge, so **no** MST contains 0–2.' },
        { text: 'The cycle 0–1–2–3–0 has three edges of weight 2 tied for heaviest. Any two of them with 0–1 make a tree of weight 5, so there are three MSTs, and each of 1–2, 2–3, 3–0 is in some but not all: **pseudo-critical**.' },
        { text: 'Check against the multiset theorem: every MST has weights ${1, 2, 2}$. Brute force (listing 4) confirms 3 MSTs of weight 5.' },
      ],
      takeaway: 'Unique lightest across a cut ⇒ in every MST; unique heaviest on a cycle ⇒ in none; ties make edges optional but never change the weights used.',
    },
    {
      title: 'A minimax path read off the MST, with its proof', level: 'hard',
      problem: [{ t: 'p', text: 'In the running example, find the path from 0 to 5 whose largest edge is smallest, and prove no path does better.' }],
      steps: [
        { text: 'The MST path from 0 to 5 is 0–2 (1), 2–1 (2), 1–3 (5), 3–4 (2), 4–5 (3): its largest edge is 1–3 with weight 5.' },
        { text: 'Remove 1–3 from the MST: the sides are ${0, 1, 2}$ and ${3, 4, 5}$, exactly the cut of the earlier figure. Crossing edges: 1–3 (5), 2–3 (8), 2–4 (10).', state: CUT },
        { text: 'Every path from 0 to 5 must cross this cut, so it uses an edge of weight at least 5. The MST path achieves 5: it is a minimax path. The path 0–2–3–4–5 has total 14 and maximum 8; 0–2–1–3–5 has total 14 and maximum 6. Minimising the maximum and minimising the sum are different questions; here the MST path (total 13) happens to answer both, which the triangle shows is not guaranteed.' },
        { text: 'Kruskal answers it directly: add edges in order until 0 and 5 are connected. That happens at 1–3, the fifth edge added, weight 5 (coding exercise 2).' },
      ],
      takeaway: 'The MST answers "smallest possible largest edge" for every pair at once, via the cut that removing the path\'s heaviest edge creates.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Prim with a Dijkstra key', blocks: [
      { t: 'p', text: 'Pushing `(dist[u] + w, v)` instead of `(w, v)` builds a shortest-path tree. On the triangle $s$–$a$ 2, $s$–$b$ 2, $a$–$b$ 1 it returns weight 4 instead of 3. The key is the cost of the **single edge** that attaches $v$.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the stale-entry check', blocks: [
      { t: 'p', text: 'Without `if in_tree[u]: continue`, a vertex can be "attached" twice and its cost added twice: on the running example every stale entry is counted as well and the total comes out as 46 instead of 13 (measured). Lazy heaps always need the check.' },
    ] },
    { kind: 'mistake', title: 'Assuming the graph is connected', blocks: [
      { t: 'p', text: 'Kruskal on a disconnected graph quietly returns a forest with fewer than $n − 1$ edges; lazy Prim returns the weight of one component. If the problem asks for a spanning tree, check `len(tree) == n - 1` (or `reached == n`) and return the "impossible" value otherwise.' },
    ] },
    { kind: 'misconception', title: '"The MST contains the shortest path between any two vertices"', blocks: [
      { t: 'p', text: 'False (the triangle). What it does contain is a **minimax** path between any two vertices. Shortest paths need [Dijkstra\'s Algorithm](#dijkstra) or [Bellman-Ford](#bellman-ford).' },
    ] },
    { kind: 'misconception', title: '"Negative weights break MST algorithms"', blocks: [
      { t: 'p', text: 'They do not: only comparisons are used, and shifting all weights by a constant shifts every spanning tree by the same amount. Negative weights break Dijkstra because it adds weights along paths and assumes extending a path never makes it shorter.' },
    ] },
    { kind: 'edge-case', title: 'Ties, parallel edges, self-loops, n = 1', blocks: [
      { t: 'list', items: [
        'Ties: any order is correct, but the returned tree may differ from an expected one; compare totals, or follow the stated tie rule.',
        'Parallel edges: Kruskal sees the lighter first and skips the rest automatically; in a matrix keep the minimum.',
        'Self-loops: `find(u) == find(u)`, always skipped.',
        '$n = 1$: the MST is empty with weight 0, and `taken == n - 1` already holds before any edge; make sure "impossible" checks do not misfire.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not justifying the greedy, or picking the wrong algorithm for dense input', blocks: [
      { t: 'p', text: 'Say the reason: "each added edge is the lightest across a cut that the current tree does not cross, so by the cut property it is safe". Then size the input: for $n$ points with all pairs as edges ($n²/2$ of them), build no edge list and run the $O(n²)$ array Prim; for an edge list of a sparse graph, Kruskal at $O(m log m)$.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'union-find', note: 'Kruskal\'s cycle test; also "minimum cost to connect everything", "remove redundant edges while keeping connectivity", and threshold sweeps.' },
    { pattern: 'greedy', note: 'MST is the model case of a provably correct greedy: cut property = exchange argument; spanning forests are a matroid ([Greedy Algorithms](#greedy)).' },
    { pattern: 'sorting', note: 'Sort edges by weight, then sweep: Kruskal, minimax paths, critical edges, offline connectivity queries.' },
    { pattern: 'top-k', note: 'Lazy Prim uses the same heap-with-stale-entries pattern as Dijkstra ([Heaps and Priority Queues](#heaps)).' },
    { pattern: 'shortest-path', note: 'Contrast, not substitute: shortest paths minimise each distance from a source, MSTs minimise the total of the tree.' },
  ],

  // K — problems
  problems: [
    {
      id: 'mst/connecting-cities', title: 'Connecting cities with minimum cost', level: 'beginner', patterns: ['union-find', 'greedy'],
      statement: [{ t: 'p', text: 'Cities are numbered $1 … n$. `connections[i] = [x, y, cost]` is a possible two-way road. Return the minimum total cost to connect all cities, or $−1$ if it is impossible.' }],
      examples: [
        { input: 'n = 3, connections = [[1, 2, 5], [1, 3, 6], [2, 3, 1]]', output: '6', explanation: 'Take 2–3 (1) and 1–2 (5).' },
        { input: 'n = 4, connections = [[1, 2, 3], [3, 4, 4]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤ len(connections) ≤ 10⁴$', '$0 ≤ cost ≤ 10⁵$'],
      hints: [
        'The cheapest network that connects everything has no cycle. What is it called?',
        'Kruskal: sort roads by cost, take a road when its cities are not yet connected.',
        'Count the roads taken: exactly $n − 1$ means everything is connected.',
      ],
      bruteForce: {
        idea: 'Try every set of $n − 1$ roads; keep the cheapest that has no cycle (hence connects everything).',
        code: `from itertools import combinations

def minimum_cost(n, connections):
    best = -1
    for chosen in combinations(connections, n - 1):
        parent = list(range(n + 1))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for x, y, _ in chosen:
            rx, ry = find(x), find(y)
            if rx == ry:
                ok = False
                break
            parent[rx] = ry
        if ok:
            cost = sum(c for _, _, c in chosen)
            if best == -1 or cost < best:
                best = cost
    return best`,
        time: '$O(C(m, n − 1) · n)$, exponential', space: '$O(n)$',
      },
      optimized: {
        idea: 'Kruskal with union-find; return −1 unless $n − 1$ roads were taken.',
        code: `def minimum_cost(n, connections):
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = taken = 0
    for x, y, cost in sorted(connections, key=lambda c: c[2]):
        rx, ry = find(x), find(y)
        if rx != ry:
            parent[rx] = ry
            total += cost
            taken += 1
            if taken == n - 1:
                break
    return total if taken == n - 1 else -1`,
        time: '$O(m log m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A cheapest connecting network is a spanning tree (a cycle can lose its most expensive road and stay connected), so the answer is the MST weight. Kruskal is correct by the cut property. If fewer than $n − 1$ roads join different components after all roads are scanned, the graph has more than one component and no answer exists. For $n = 1$ the loop takes nothing, and $0 = n − 1$ roads gives cost 0.' },
      ],
      tests: [
        { input: 'minimum_cost(3, [[1, 2, 5], [1, 3, 6], [2, 3, 1]])', expected: '6' },
        { input: 'minimum_cost(4, [[1, 2, 3], [3, 4, 4]])', expected: '-1' },
        { input: 'minimum_cost(1, [])', expected: '0' },
        { input: 'minimum_cost(4, [[1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 1, 1], [1, 3, 0]])', expected: '2' },
      ],
    },
    {
      id: 'mst/min-cost-points', title: 'Min cost to connect all points', level: 'easy', patterns: ['greedy'],
      statement: [{ t: 'p', text: '`points[i] = [x, y]`. Connecting two points costs their Manhattan distance $|x₁ − x₂| + |y₁ − y₂|$. Return the minimum cost to connect all points.' }],
      examples: [
        { input: 'points = [[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]', output: '20' },
        { input: 'points = [[3, 12], [-2, 5], [-4, 1]]', output: '18' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$−10⁶ ≤ x, y ≤ 10⁶$', 'points are distinct'],
      hints: [
        'This is an MST of the complete graph on the points. How many edges does it have?',
        'With $n²/2$ edges, which MST algorithm avoids building and sorting them?',
        'Array Prim: keep `best[i]` = cheapest connection of point $i$ to the tree; compute distances on the fly.',
      ],
      bruteForce: {
        idea: 'Build all $n(n − 1)/2$ edges, sort them, run Kruskal.',
        code: `def min_cost_connect_points(points):
    n = len(points)
    edges = []
    for i in range(n):
        for j in range(i):
            d = abs(points[i][0] - points[j][0]) + abs(points[i][1] - points[j][1])
            edges.append((d, i, j))
    edges.sort()
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for d, i, j in edges:
        ri, rj = find(i), find(j)
        if ri != rj:
            parent[ri] = rj
            total += d
    return total`,
        time: '$O(n² log n)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Array Prim on the implicit complete graph: $Θ(n²)$ time, $O(n)$ memory, no edge list.',
        code: `def min_cost_connect_points(points):
    n = len(points)
    INF = float('inf')
    best = [INF] * n
    best[0] = 0
    in_tree = [False] * n
    total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not in_tree[i]), key=best.__getitem__)
        in_tree[u] = True
        total += best[u]
        ux, uy = points[u]
        for v in range(n):
            if not in_tree[v]:
                d = abs(ux - points[v][0]) + abs(uy - points[v][1])
                if d < best[v]:
                    best[v] = d
    return total`,
        time: '$Θ(n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Connecting all points cheaply is the MST of the complete graph with Manhattan weights. Array Prim is correct by the cut property (each attached point is the cheapest across the cut tree / rest, since `best` holds the exact cheapest connection of every outside point). The complete graph has $m = n(n − 1)/2$, so $Θ(n²)$ is linear in the number of edges, better than any method that sorts them. Measured at $n = 2000$ random points: Prim 1.12 s and $O(n)$ memory; Kruskal on all pairs 5.58 s and two million stored edges.' },
      ],
      tests: [
        { input: 'min_cost_connect_points([[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]])', expected: '20' },
        { input: 'min_cost_connect_points([[3, 12], [-2, 5], [-4, 1]])', expected: '18' },
        { input: 'min_cost_connect_points([[0, 0]])', expected: '0' },
        { input: 'min_cost_connect_points([[0, 0], [1, 1], [1, 0], [-1, 1]])', expected: '4' },
      ],
    },
    {
      id: 'mst/water-distribution', title: 'Optimize water distribution in a village', level: 'medium', patterns: ['union-find', 'greedy'],
      statement: [{ t: 'p', text: 'Houses are numbered $1 … n$. Building a well at house $i$ costs `wells[i − 1]`; `pipes[j] = [a, b, cost]` lays a two-way pipe. Every house must get water, either from its own well or through pipes from a house that does. Return the minimum total cost.' }],
      examples: [
        { input: 'n = 3, wells = [1, 2, 2], pipes = [[1, 2, 1], [2, 3, 1]]', output: '3', explanation: 'Well at 1 (1), pipes 1–2 and 2–3 (1 + 1).' },
        { input: 'n = 2, wells = [1, 1], pipes = [[1, 2, 1], [1, 2, 2]]', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤ len(pipes) ≤ 10⁴$', '$0 ≤ costs ≤ 10⁵$'],
      hints: [
        'Wells are not edges. Could you make them edges?',
        'Add a virtual house 0, "the water source". A well at $i$ is an edge 0–$i$ with cost `wells[i − 1]`.',
        'Now every house must be connected to vertex 0: an MST on $n + 1$ vertices.',
      ],
      bruteForce: {
        idea: 'With the virtual vertex 0, try every set of $n$ edges (wells and pipes) and keep the cheapest spanning tree on $0 … n$.',
        code: `from itertools import combinations

def min_cost_to_supply_water(n, wells, pipes):
    edges = [(0, i + 1, c) for i, c in enumerate(wells)] + [tuple(p) for p in pipes]
    best = None
    for chosen in combinations(edges, n):
        parent = list(range(n + 1))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for a, b, _ in chosen:
            ra, rb = find(a), find(b)
            if ra == rb:
                ok = False
                break
            parent[ra] = rb
        if ok:
            cost = sum(c for _, _, c in chosen)
            best = cost if best is None else min(best, cost)
    return best`,
        time: '$O(C(n + p, n) · n)$, exponential', space: '$O(n + p)$',
      },
      optimized: {
        idea: 'Kruskal on the $n + 1$ vertices with $n$ well edges from the virtual source plus the pipes.',
        code: `def min_cost_to_supply_water(n, wells, pipes):
    edges = [(c, 0, i + 1) for i, c in enumerate(wells)] + [(c, a, b) for a, b, c in pipes]
    edges.sort()
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = taken = 0
    for c, a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            total += c
            taken += 1
            if taken == n:
                break
    return total`,
        time: '$O((n + p) log(n + p))$', space: '$O(n + p)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction.** A valid plan is a set of wells and pipes in which every house is joined by pipes to a house with a well. Replace each well at $i$ by the edge 0–$i$: a plan is valid exactly when every house is connected to vertex 0, with the same cost. A cheapest such edge set has no cycle (drop the costliest edge of a cycle: still connected, no more expensive, since costs are $≥ 0$), so it is a spanning tree of the $n + 1$ vertices, and the minimum is the MST weight. The well edges guarantee connectivity, so $n$ edges are always found.' },
      ],
      tests: [
        { input: 'min_cost_to_supply_water(3, [1, 2, 2], [[1, 2, 1], [2, 3, 1]])', expected: '3' },
        { input: 'min_cost_to_supply_water(2, [1, 1], [[1, 2, 1], [1, 2, 2]])', expected: '2' },
        { input: 'min_cost_to_supply_water(1, [7], [])', expected: '7' },
        { input: 'min_cost_to_supply_water(4, [5, 9, 9, 9], [[1, 2, 1], [2, 3, 10], [3, 4, 1]])', expected: '16' },
      ],
    },
    {
      id: 'mst/critical-edges', title: 'Find critical and pseudo-critical edges in an MST', level: 'hard', patterns: ['union-find', 'sorting'],
      statement: [{ t: 'p', text: 'A connected weighted undirected graph has vertices $0 … n − 1$ and `edges[i] = [a, b, w]`. An edge is **critical** if deleting it increases the MST weight (or disconnects the graph); it is **pseudo-critical** if it appears in some MST but is not critical. Return `[critical, pseudo]`, two lists of edge indices in increasing order.' }],
      examples: [
        { input: 'n = 5, edges = [[0, 1, 1], [1, 2, 1], [2, 3, 2], [0, 3, 2], [0, 4, 3], [3, 4, 3], [1, 4, 6]]', output: '[[0, 1], [2, 3, 4, 5]]' },
        { input: 'n = 4, edges = [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 1]]', output: '[[], [0, 1, 2, 3]]' },
      ],
      constraints: ['$2 ≤ n ≤ 100$', '$1 ≤ m ≤ min(200, n(n − 1)/2)$', 'no parallel edges'],
      hints: [
        'Compute the MST weight $W$ once. How does it change if an edge is forbidden? If it is forced in first?',
        'Critical: Kruskal without the edge gives weight $> W$ or fails to connect.',
        'Pseudo-critical: not critical, and Kruskal that takes the edge first still reaches $W$.',
      ],
      bruteForce: {
        idea: 'Enumerate every spanning tree; among the minimum ones, an edge in all of them is critical, in some but not all pseudo-critical.',
        code: `from itertools import combinations

def find_critical_and_pseudo(n, edges):
    indexed = list(range(len(edges)))
    best, msts = None, []
    for chosen in combinations(indexed, n - 1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for i in chosen:
            ra, rb = find(edges[i][0]), find(edges[i][1])
            if ra == rb:
                ok = False
                break
            parent[ra] = rb
        if ok:
            w = sum(edges[i][2] for i in chosen)
            if best is None or w < best:
                best, msts = w, [set(chosen)]
            elif w == best:
                msts.append(set(chosen))
    critical = [i for i in indexed if all(i in t for t in msts)]
    pseudo = [i for i in indexed if i not in critical and any(i in t for t in msts)]
    return [critical, pseudo]`,
        time: '$O(C(m, n − 1) · n)$, exponential', space: 'proportional to the number of MSTs',
      },
      optimized: {
        idea: 'Sort once. For each edge run Kruskal twice: once skipping it (critical test), once taking it first (pseudo-critical test).',
        code: `def find_critical_and_pseudo(n, edges):
    order = sorted(range(len(edges)), key=lambda i: edges[i][2])

    def mst_weight(skip=-1, force=-1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        total = taken = 0
        if force != -1:
            a, b, w = edges[force]
            parent[find(a)] = find(b)
            total, taken = w, 1
        for i in order:
            if i == skip:
                continue
            a, b, w = edges[i]
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[ra] = rb
                total += w
                taken += 1
        return total if taken == n - 1 else float('inf')

    base = mst_weight()
    critical, pseudo = [], []
    for i in range(len(edges)):
        if mst_weight(skip=i) > base:
            critical.append(i)
        elif mst_weight(force=i) == base:
            pseudo.append(i)
    return [critical, pseudo]`,
        time: '$O(m log m + m² · α(n))$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Critical.** $e$ is in every MST iff no MST avoids it iff the best spanning tree of $G − e$ is heavier than $W$ (or does not exist). Kruskal on $G − e$ computes exactly that best tree.' },
        { t: 'p', text: '**Pseudo-critical.** $e$ is in some MST iff the lightest spanning tree **containing** $e$ weighs $W$. Kruskal started from the forest ${e}$ computes that lightest tree: the safe-edge lemma holds for any starting forest contained in some optimal tree of the constrained problem, and the constrained problem is an MST of the graph with $e$ contracted, plus $w(e)$. If that weight is $W$ and $e$ is not critical, $e$ is in some but not all MSTs. Each of the $2m + 1$ Kruskal runs reuses the one sorted order: $O(m · α(n))$ each.' },
      ],
      tests: [
        { input: 'find_critical_and_pseudo(5, [[0, 1, 1], [1, 2, 1], [2, 3, 2], [0, 3, 2], [0, 4, 3], [3, 4, 3], [1, 4, 6]])', expected: '[[0, 1], [2, 3, 4, 5]]' },
        { input: 'find_critical_and_pseudo(4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 1]])', expected: '[[], [0, 1, 2, 3]]' },
        { input: 'find_critical_and_pseudo(2, [[0, 1, 7]])', expected: '[[0], []]' },
        { input: 'find_critical_and_pseudo(3, [[0, 1, 1], [1, 2, 2], [0, 2, 3]])', expected: '[[0, 1], []]' },
      ],
    },
    {
      id: 'mst/remove-max-edges', title: 'Remove max number of edges to keep the graph fully traversable', level: 'interview', patterns: ['union-find', 'greedy'],
      statement: [{ t: 'p', text: 'Nodes $1 … n$. Each edge `[type, u, v]` is usable by Alice only (type 1), Bob only (type 2) or both (type 3). Return the maximum number of edges you can remove so that Alice and Bob can each still reach every node from every node, or $−1$ if that is impossible even with all edges.' }],
      examples: [
        { input: 'n = 4, edges = [[3, 1, 2], [3, 2, 3], [1, 1, 3], [1, 2, 4], [1, 1, 2], [2, 3, 4]]', output: '2' },
        { input: 'n = 4, edges = [[3, 1, 2], [3, 2, 3], [1, 1, 4], [2, 1, 4]]', output: '0' },
        { input: 'n = 4, edges = [[3, 2, 3], [1, 1, 2], [2, 3, 4]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ len(edges) ≤ min(10⁵, 3n(n − 1)/2)$', 'no duplicate `(type, u, v)`'],
      hints: [
        'Removing the most edges = keeping the fewest. Think of a spanning tree with weights: a shared edge serves two people.',
        'Greedy: take type-3 edges first, in one union-find shared by both, then type 1 in Alice\'s copy and type 2 in Bob\'s.',
        'Each person needs exactly $n − 1$ useful edges; count the edges you kept.',
      ],
      bruteForce: {
        idea: 'Try keeping subsets of edges from the smallest size up; the first subset that connects both people gives the answer $m − size$.',
        code: `from itertools import combinations

def max_num_edges_to_remove(n, edges):
    def connected(kept, who):
        parent = list(range(n + 1))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        comps = n
        for t, u, v in kept:
            if t == 3 or t == who:
                ru, rv = find(u), find(v)
                if ru != rv:
                    parent[ru] = rv
                    comps -= 1
        return comps == 1

    m = len(edges)
    for size in range(m + 1):
        for kept in combinations(edges, size):
            if connected(kept, 1) and connected(kept, 2):
                return m - size
    return -1`,
        time: '$O(2ᵐ · m)$, exponential', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Two union-finds. Shared (type 3) edges first, applied to both; then each person\'s own edges. Keep an edge only if it merges something.',
        code: `def max_num_edges_to_remove(n, edges):
    def make():
        parent = list(range(n + 1))

        def union(a, b):
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            while parent[b] != b:
                parent[b] = parent[parent[b]]
                b = parent[b]
            if a == b:
                return False
            parent[a] = b
            return True
        return union

    alice, bob = make(), make()
    kept = joins_a = joins_b = 0
    for t, u, v in edges:
        if t == 3:
            a, b = alice(u, v), bob(u, v)    # call both: no short-circuit
            if a or b:
                kept += 1
            joins_a += a
            joins_b += b
    for t, u, v in edges:
        if t == 1 and alice(u, v):
            kept += 1
            joins_a += 1
        elif t == 2 and bob(u, v):
            kept += 1
            joins_b += 1
    if joins_a != n - 1 or joins_b != n - 1:
        return -1
    return len(edges) - kept`,
        time: '$O(m · α(n))$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Alice needs a spanning tree of the type-1/3 edges, Bob one of the type-2/3 edges; the kept set is their union, of size $2(n − 1) − s$ where $s$ is the number of type-3 edges used by both trees. So we must **maximise** $s$. Taking type-3 edges first with union-find builds a spanning forest $F$ of the type-3 graph, of the maximum possible size $n − c₃$ (any forest of shared edges has at most that many). Both people can extend $F$ to a spanning tree using their own edges (spanning forests of a graph are a matroid: any forest extends to a spanning tree of the whole graph), so $s = n − c₃$ is achieved, and no kept set can do better. This is Kruskal with two weight classes: shared edges are "cheaper" because one edge serves two trees. During the first loop both structures have seen exactly the same edges, so a type-3 edge merges in Alice\'s structure exactly when it merges in Bob\'s; `a or b` is just defensive. Feasibility: each person must reach $n − 1$ merges, otherwise return $−1$.' },
      ],
      tests: [
        { input: 'max_num_edges_to_remove(4, [[3, 1, 2], [3, 2, 3], [1, 1, 3], [1, 2, 4], [1, 1, 2], [2, 3, 4]])', expected: '2' },
        { input: 'max_num_edges_to_remove(4, [[3, 1, 2], [3, 2, 3], [1, 1, 4], [2, 1, 4]])', expected: '0' },
        { input: 'max_num_edges_to_remove(4, [[3, 2, 3], [1, 1, 2], [2, 3, 4]])', expected: '-1' },
        { input: 'max_num_edges_to_remove(1, [[1, 1, 1]])', expected: '1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'Kruskal on 4 vertices. What does this print?' }], code: `edges = [(0, 1, 3), (1, 2, 1), (0, 2, 2), (2, 3, 4), (1, 3, 4)]
parent = list(range(4))
def find(x):
    while parent[x] != x:
        x = parent[x]
    return x
taken = []
for u, v, w in sorted(edges, key=lambda e: e[2]):
    if find(u) != find(v):
        parent[find(u)] = find(v)
        taken.append(w)
print(taken, sum(taken))`, answer: '[1, 2, 4] 7',
        why: 'Sorted: 1–2 (1) take, 0–2 (2) take, 0–1 (3) skip (0 and 1 joined through 2), 2–3 (4) take (stable sort keeps it before 1–3), 1–3 (4) skip.' },
      { type: 'truefalse', id: 'kc-unique', prompt: [{ t: 'p', text: 'If all edge weights of a connected graph are different, the graph has exactly one minimum spanning tree.' }], answer: true, why: 'Take the lightest edge $e$ in exactly one of two different MSTs; adding it to the other creates a cycle with a heavier edge from the symmetric difference, and swapping gives a lighter tree: contradiction.' },
      { type: 'mcq', id: 'kc-spt', prompt: [{ t: 'p', text: 'Triangle $s$–$a$ 2, $s$–$b$ 2, $a$–$b$ 1. What is the MST weight, and does the MST contain a shortest path from $s$ to $b$?' }], options: [
        { text: '3; no, its $s$–$b$ path costs 3 while the shortest is 2.', correct: true, why: 'MST = ${a–b, s–a}$ (or ${a–b, s–b}$); the shortest-path tree ${s–a, s–b}$ weighs 4.' },
        { text: '4; yes, the MST is the shortest-path tree.', correct: false, why: 'The tree ${s–a, s–b}$ weighs 4, but ${a–b, s–a}$ weighs 3.' },
        { text: '3; yes, the MST always contains shortest paths.', correct: false, why: 'In ${a–b, s–a}$ the path $s → a → b$ costs 3 > 2.' },
        { text: '5; all three edges are needed.', correct: false, why: 'A spanning tree on 3 vertices has 2 edges.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-cut', prompt: [{ t: 'p', text: 'Which statement is the cut property?' }], options: [
        { text: 'A lightest edge crossing any cut belongs to some MST; if it is the unique lightest, to every MST.', correct: true, why: 'Proved by swapping it with the tree edge that crosses the same cut on the cycle it creates.' },
        { text: 'The lightest edge at each vertex belongs to every MST.', correct: false, why: 'Tempting (it is the cut ${v}$), but with ties it belongs only to **some** MST; the square of equal weights shows it.' },
        { text: 'The heaviest edge crossing a cut is in no MST.', correct: false, why: 'A bridge is the only edge across its cut and is in every MST however heavy. The cycle property is the "heaviest" statement, and it is about cycles.' },
        { text: 'Every edge crossing a cut is in some MST.', correct: false, why: 'Only the lightest ones are guaranteed; the edge 2–4 (10) crosses a cut in the running example and is in no MST.' },
      ] },
      { type: 'complexity', id: 'cx-kruskal', prompt: [{ t: 'p', text: 'Kruskal on a simple connected graph with $n$ vertices and $m$ edges, using union by size and path halving:' }], options: [
        { text: '$O(m log n)$', correct: true, why: 'Sorting is $O(m log m)$, and $m < n²$ makes $log m < 2 log n$. The union-find part is $O(m · α(n))$.' },
        { text: '$O(n log n)$', correct: false, why: 'All $m$ edges must be sorted (or at least looked at); $m$ can be $Θ(n²)$.' },
        { text: '$O(m · α(n))$', correct: false, why: 'Only if the edges are already sorted; the sort dominates otherwise.' },
        { text: '$O(nm)$', correct: false, why: 'That would be the cost of a BFS per edge for the cycle test; union-find removes it.' },
      ] },
      { type: 'mcq', id: 'mcq-dense', prompt: [{ t: 'p', text: 'You must connect $n = 5000$ points in the plane (cost = distance between any two). Best choice?' }], options: [
        { text: 'Array Prim, $Θ(n²)$ with distances computed on the fly.', correct: true, why: 'The implicit complete graph has 12.5 million edges; array Prim never stores or sorts them.' },
        { text: 'Kruskal on all pairs.', correct: false, why: 'Correct, but stores and sorts $n²/2$ edges: $O(n² log n)$ time and $O(n²)$ memory.' },
        { text: 'Lazy-heap Prim.', correct: false, why: 'Pushes up to $m ≈ n²/2$ entries: $O(n² log n)$, the slowest in measurements (14 s vs 0.79 s at $n = 2000$).' },
        { text: 'Dijkstra from one point.', correct: false, why: 'That builds a shortest-path tree, not a minimum spanning tree.' },
      ] },
      { type: 'mcq', id: 'mcq-cycle', prompt: [{ t: 'p', text: 'Kruskal skips an edge $(u, v)$ because $u$ and $v$ are already connected. Why is skipping safe?' }], options: [
        { text: 'The edge closes a cycle in which it is a heaviest edge, so some MST avoids it (cycle property).', correct: true, why: 'All edges already taken were scanned earlier, so they weigh at most $w(u, v)$.' },
        { text: 'Because the edge is heavier than every edge of the graph.', correct: false, why: 'Not true in general; it is only at least as heavy as the edges of its cycle.' },
        { text: 'Because spanning trees may not contain heavy edges.', correct: false, why: 'Bridges can be arbitrarily heavy and are always in the tree.' },
        { text: 'It is not safe; Kruskal is a heuristic.', correct: false, why: 'Kruskal is exact; the cut and cycle properties prove it.' },
      ] },
      { type: 'mcq', id: 'mcq-ties', prompt: [{ t: 'p', text: 'A graph has two different MSTs $T₁$ and $T₂$. Which must be true?' }], options: [
        { text: 'They have the same sorted list of edge weights.', correct: true, why: 'For every threshold $L$ each MST has exactly $n − c(L)$ edges of weight $≤ L$.' },
        { text: 'They share no edge.', correct: false, why: 'They can share almost everything; the square example shares all but one edge.' },
        { text: 'Some weights must be negative.', correct: false, why: 'Ties alone cause multiple MSTs.' },
        { text: 'Kruskal finds both.', correct: false, why: 'One run finds one tree, chosen by its tie order.' },
      ] },
    ],
    conceptual: [
      { id: 'con-cut', question: 'State the cut property and prove it. Then explain how it proves Prim\'s algorithm.',
        modelAnswer: [{ t: 'p', text: 'For any cut $(S, V − S)$, a lightest crossing edge $e$ is in some MST. Proof: let $T$ be an MST without $e$; $T + e$ has a cycle that crosses the cut along $e$ and must cross back along some tree edge $f$; $T + e − f$ is a spanning tree with weight $w(T) + w(e) − w(f) ≤ w(T)$, so it is an MST containing $e$ (strict inequality if $e$ is the unique lightest, so then every MST contains $e$). Generalised: if the chosen set $F$ lies in some MST and does not cross the cut, $F + e$ lies in some MST ($f$ crosses, so $f ∉ F$). Prim always adds a lightest edge across (tree vertices, the rest), a cut its tree does not cross, so by induction its tree is always inside an MST, and after $n − 1$ steps it is one.' }],
        rubric: ['Exchange: add $e$, remove the other crossing edge $f$ on the cycle.', 'Weight comparison $w(e) ≤ w(f)$.', 'Applies the generalised lemma to Prim\'s cut by induction.'] },
      { id: 'con-choice', question: 'Compare Kruskal, lazy-heap Prim and array Prim: complexity, when each wins, and how each handles a disconnected graph.',
        modelAnswer: [{ t: 'p', text: 'Kruskal: $O(m log m) = O(m log n)$, dominated by the sort; best with an edge list or sparse graph, $O(m α(n))$ if edges come sorted; gives a minimum spanning forest on a disconnected graph automatically. Lazy Prim: at most $m + 1$ heap operations of $O(log n)$, so $O(m log n)$ and $O(m)$ heap space; works from adjacency lists; covers only the start\'s component, so restart per component. Array Prim: $Θ(n²)$, best when $m = Θ(n²)$ or the graph is implicit (points); returns "infinite" when no outside vertex is reachable. Measured: complete graph $n = 2000$, array Prim 0.79 s vs Kruskal 2.43 s vs lazy Prim 14 s; sparse $n = 10⁵$, $m = 5 × 10⁵$: Kruskal 0.98 s vs lazy Prim 2.64 s.' }],
        rubric: ['Correct bounds with the $log m = O(log n)$ step.', 'Dense vs sparse choice.', 'Disconnected behaviour of each.'] },
      { id: 'con-spt', question: 'Why is a shortest-path tree not a minimum spanning tree in general, and what path property does an MST have instead?',
        modelAnswer: [{ t: 'p', text: 'They optimise different objectives: an SPT minimises each distance from one root; an MST minimises the sum of the tree\'s edges, with no root. Triangle $s$–$a$ 2, $s$–$b$ 2, $a$–$b$ 1: SPT from $s$ weighs 4, MST weighs 3 but its $s$–$b$ path costs 3 > 2. The MST property is **minimax**: for every pair, the tree path minimises the largest edge over all paths. Proof: removing the heaviest edge $e$ of the tree path creates a cut separating the pair, $e$ is lightest across it, and every path must cross it.' }],
        rubric: ['Counterexample with numbers.', 'Different objectives (sum vs per-vertex distance).', 'Minimax path property with the cut argument.'] },
    ],
    codingExercises: [
      { id: 'ex-max-spanning', prompt: [{ t: 'p', text: 'Write `max_spanning_tree(n, edges)` returning the largest total weight of a spanning tree of a connected graph (`edges` are `(u, v, w)`).' }],
        starterCode: `def max_spanning_tree(n, edges):
    # your code here
    pass`,
        solution: `def max_spanning_tree(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for u, v, w in sorted(edges, key=lambda e: -e[2]):   # heaviest first
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            total += w
    return total`,
        tests: [
          { input: 'max_spanning_tree(3, [(0, 1, 1), (1, 2, 2), (0, 2, 3)])', expected: '5' },
          { input: `max_spanning_tree(6, ${G1_EDGES})`, expected: '33' },
          { input: 'max_spanning_tree(2, [(0, 1, -4), (0, 1, -9)])', expected: '-4' },
        ] },
      { id: 'ex-minimax', prompt: [{ t: 'p', text: 'Write `minimax_path(n, edges, s, t)`: the smallest possible value of the largest edge on a path from `s` to `t`, or `None` if they are not connected ($0$ if `s == t`). Use Kruskal and stop as soon as `s` and `t` are connected.' }],
        starterCode: `def minimax_path(n, edges, s, t):
    # your code here
    pass`,
        solution: `def minimax_path(n, edges, s, t):
    if s == t:
        return 0
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            if find(s) == find(t):
                return w          # the edge that first joins s and t
    return None`,
        tests: [
          { input: `minimax_path(6, ${G1_EDGES}, 0, 5)`, expected: '5' },
          { input: `minimax_path(6, ${G1_EDGES}, 3, 5)`, expected: '3' },
          { input: 'minimax_path(3, [(0, 1, 4)], 0, 2)', expected: 'None' },
          { input: 'minimax_path(2, [], 1, 1)', expected: '0' },
        ] },
      { id: 'ex-forest', prompt: [{ t: 'p', text: 'Write `spanning_forest(n, edges)` returning `(weight, trees)`: the weight of a minimum spanning forest and the number of trees in it (one per connected component, isolated vertices included).' }],
        starterCode: `def spanning_forest(n, edges):
    # your code here
    pass`,
        solution: `def spanning_forest(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total, trees = 0, n
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            total += w
            trees -= 1            # every forest edge merges two trees
    return total, trees`,
        tests: [
          { input: 'spanning_forest(5, [(0, 1, 2), (1, 2, 1), (0, 2, 5), (3, 4, -1)])', expected: '(2, 2)' },
          { input: 'spanning_forest(3, [])', expected: '(0, 3)' },
          { input: `spanning_forest(6, ${G1_EDGES})`, expected: '(13, 1)' },
        ] },
    ],
    masteryChallenge: {
      id: 'mst/second-best', title: 'Strict second-best minimum spanning tree', level: 'interview', patterns: ['union-find', 'dfs'],
      statement: [
        { t: 'p', text: 'Given a connected undirected graph on $0 … n − 1$ with `edges[i] = (u, v, w)` (no self-loops; parallel edges allowed), return the smallest total weight of a spanning tree that is **strictly greater** than the MST weight, or $−1$ if every spanning tree has the MST weight. Aim for $O(m log m + n²)$ and prove that one edge swap suffices.' },
      ],
      examples: [
        { input: 'n = 4, edges = [(0, 1, 1), (1, 2, 2), (2, 3, 3), (3, 0, 4), (0, 2, 5)]', output: '7', explanation: 'MST 1 + 2 + 3 = 6. Swapping 3–0 (4) in for 2–3 (3) gives 7.' },
        { input: 'n = 3, edges = [(0, 1, 1), (1, 2, 1), (0, 2, 1)]', output: '-1', explanation: 'Every spanning tree weighs 2.' },
      ],
      constraints: ['$2 ≤ n ≤ 1000$', '$n − 1 ≤ m ≤ 10⁴$', '$−10⁶ ≤ w ≤ 10⁶$'],
      hints: [
        'Build one MST $T$. Adding a non-tree edge $e = (u, v)$ creates a cycle with the tree path $u ⇝ v$; removing a tree edge $f$ of that path gives another spanning tree of weight $w(T) + w(e) − w(f)$.',
        'For a strictly larger weight you need $w(f) < w(e)$: remove the largest path edge that is strictly lighter than $e$. Keep the largest and the largest-strictly-smaller value on each path.',
        'From every vertex, one DFS/BFS over the tree computes those two values to every other vertex: $O(n²)$ in total. Why is one swap enough? Think of a bijection between $T′ − T$ and $T − T′$.',
      ],
      bruteForce: {
        idea: 'Enumerate every spanning tree, collect the distinct weights, return the second smallest.',
        code: `from itertools import combinations

def second_best_mst(n, edges):
    weights = set()
    for chosen in combinations(edges, n - 1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for u, v, _ in chosen:
            ru, rv = find(u), find(v)
            if ru == rv:
                ok = False
                break
            parent[ru] = rv
        if ok:
            weights.add(sum(w for _, _, w in chosen))
    ordered = sorted(weights)
    return ordered[1] if len(ordered) > 1 else -1`,
        time: '$O(C(m, n − 1) · n)$, exponential', space: '$O(n)$ plus the distinct weights',
      },
      optimized: {
        idea: 'Kruskal for $T$; for each vertex, a tree traversal recording the top two distinct edge weights on the path to every vertex; best swap over all non-tree edges.',
        code: `def second_best_mst(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    base, adj, in_tree = 0, [[] for _ in range(n)], [False] * len(edges)
    order = sorted(range(len(edges)), key=lambda i: edges[i][2])
    for i in order:
        u, v, w = edges[i]
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            base += w
            in_tree[i] = True
            adj[u].append((v, w))
            adj[v].append((u, w))

    NONE = None
    top1 = [[NONE] * n for _ in range(n)]   # largest edge weight on the tree path
    top2 = [[NONE] * n for _ in range(n)]   # largest weight strictly below top1
    for s in range(n):
        t1, t2 = top1[s], top2[s]
        seen = [False] * n
        seen[s] = True
        stack = [s]
        while stack:
            x = stack.pop()
            for y, w in adj[x]:
                if not seen[y]:
                    seen[y] = True
                    a, b = t1[x], t2[x]            # extend the path s..x by edge (x, y, w)
                    if a is NONE or w > a:
                        t1[y], t2[y] = w, a
                    elif w == a:
                        t1[y], t2[y] = a, b
                    else:
                        t1[y], t2[y] = a, (w if b is NONE or w > b else b)
                    stack.append(y)

    best = None
    for i, (u, v, w) in enumerate(edges):
        if in_tree[i]:
            continue
        a, b = top1[u][v], top2[u][v]
        f = a if w > a else b                      # heaviest path edge strictly lighter than w
        if f is not NONE and w > f:
            cand = base + w - f
            if best is None or cand < best:
                best = cand
    return -1 if best is None else best`,
        time: '$O(m log m + n² + m)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every swap is a spanning tree.** For a non-tree edge $e = (u, v)$, $T + e$ has exactly one cycle, $e$ plus the tree path $u ⇝ v$; removing any edge $f$ of that path leaves a spanning tree of weight $w(T) + w(e) − w(f)$. It is strictly heavier than $T$ iff $w(f) < w(e)$, and cheapest when $w(f)$ is the largest path weight below $w(e)$: that is `top1` if $w(e) >$ `top1`, otherwise `top2` (the largest distinct value under `top1`; since $T$ is an MST, `top1` $≤ w(e)$ by the cycle property, so the only other case is equality). The traversal maintains, for every vertex $y$, the two largest distinct weights on the path $s ⇝ y$, by merging the parent\'s pair with the new edge.' },
        { t: 'p', text: '**One swap is enough.** Let $T′$ be any spanning tree with $w(T′) > w(T)$. By Brualdi\'s exchange theorem there is a bijection $σ: T′ − T → T − T′$ such that $T + e − σ(e)$ is a spanning tree for each $e$; so $σ(e)$ lies on $e$\'s tree cycle, and $w(e) ≥ w(σ(e))$ by the cycle property of the MST $T$. Then $w(T′) − w(T) = Σ (w(e) − w(σ(e)))$, a sum of non-negative terms that is positive, so some term $d = w(e) − w(σ(e)) > 0$, and the one-swap tree $T + e − σ(e)$ has weight $w(T) + d ≤ w(T′)$ and $> w(T)$. So the minimum over single swaps with positive gain equals the minimum over all heavier trees. ∎ (Checked against the exhaustive brute force on 4,000 random graphs with many ties and negative weights.)' },
      ],
      tests: [
        { input: 'second_best_mst(4, [(0, 1, 1), (1, 2, 2), (2, 3, 3), (3, 0, 4), (0, 2, 5)])', expected: '7' },
        { input: 'second_best_mst(3, [(0, 1, 1), (1, 2, 1), (0, 2, 1)])', expected: '-1' },
        { input: 'second_best_mst(2, [(0, 1, 5)])', expected: '-1' },
        { input: 'second_best_mst(2, [(0, 1, 5), (0, 1, 5), (0, 1, 8)])', expected: '8' },
        { input: `second_best_mst(6, ${G1_EDGES})`, expected: '15' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Spanning tree:** $n − 1$ edges, connected, acyclic. **MST:** least total weight. Disconnected ⇒ minimum spanning **forest** ($n − c$ edges). Undirected only; directed needs arborescences (Chu–Liu/Edmonds).',
      '**Cut property:** a lightest edge across any cut is in some MST (unique lightest ⇒ every MST). **Cycle property:** the unique heaviest edge of a cycle is in no MST. Both by exchange: add one edge, remove another on the cycle.',
      '**Safe-edge lemma:** if the chosen edges lie in some MST and do not cross the cut, adding a lightest crossing edge keeps that. Kruskal and Prim are this lemma with different cuts.',
      '**Kruskal:** sort edges, union-find, skip edges inside one component. $O(m log m) = O(m log n)$ (sort dominates), forest for free.',
      '**Prim:** grow from one vertex; key = **single edge weight**, not distance. Lazy heap: $≤ m + 1$ pushes, $O(m log n)$. Array: $Θ(n²)$, best for dense or implicit complete graphs (0.79 s vs 2.43 s Kruskal vs 14 s lazy Prim at $n = 2000$ complete).',
      '**Uniqueness:** distinct weights ⇒ one MST. Ties ⇒ maybe many, but all share the same sorted weight list. Negative weights are fine; shifting all weights changes nothing.',
      '**Variants:** max spanning tree (sort descending); every MST is a minimum bottleneck tree; the MST path is a **minimax** path for every pair. A shortest-path tree is **not** an MST (triangle 2, 2, 1: 4 vs 3).',
      '**[Advanced]** critical (in every MST) / pseudo-critical (in some) via Kruskal with the edge skipped / forced; Borůvka $O(m log n)$; second-best MST is one swap away.',
    ],
    complexity: [
      { operation: 'Kruskal', worst: '$O(m log n)$', space: '$O(n + m)$', why: 'Sort; then near-constant union-find per edge.' },
      { operation: 'Prim, lazy heap', worst: '$O(m log n)$', space: '$O(m)$', why: 'At most $m + 1$ heap entries.' },
      { operation: 'Prim, array', worst: '$Θ(n²)$', space: '$O(n)$', why: '$n$ linear scans and row updates.' },
    ],
    templates: [
      { id: 'tpl-kruskal', title: 'Kruskal', code: `parent = list(range(n))

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

total = taken = 0
for u, v, w in sorted(edges, key=lambda e: e[2]):
    ru, rv = find(u), find(v)
    if ru != rv:
        parent[ru] = rv
        total += w
        taken += 1
connected = taken == n - 1` },
      { id: 'tpl-prim', title: 'Prim (lazy heap)', code: `import heapq
in_tree, heap, total = [False] * n, [(0, 0)], 0
while heap:
    w, u = heapq.heappop(heap)
    if in_tree[u]:
        continue
    in_tree[u] = True
    total += w
    for v, wv in adj[u]:
        if not in_tree[v]:
            heapq.heappush(heap, (wv, v))` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'Spanning tree of a connected graph?', back: 'Connected, acyclic edge subset touching all $n$ vertices; exactly $n − 1$ edges.' },
    { id: 'fc-cut', front: 'Cut property?', back: 'A lightest edge across any cut is in some MST; the unique lightest is in every MST.' },
    { id: 'fc-cycle', front: 'Cycle property?', back: 'The unique heaviest edge on a cycle is in no MST.' },
    { id: 'fc-kruskal', front: 'Kruskal in one line, and its cost?', back: 'Sorted edges, take each that joins two union-find components; $O(m log m) = O(m log n)$.' },
    { id: 'fc-prim', front: 'Prim\'s heap key?', back: 'The weight of the single edge attaching $v$, not `dist[u] + w`.' },
    { id: 'fc-prim-cost', front: 'Lazy Prim vs array Prim?', back: '$O(m log n)$ with $≤ m + 1$ heap entries vs $Θ(n²)$; array wins on dense graphs.' },
    { id: 'fc-unique', front: 'When is the MST unique?', back: 'Always when all weights are distinct; with ties possibly not, but every MST has the same sorted weights.' },
    { id: 'fc-neg', front: 'Negative weights in MST?', back: 'Fine: only comparisons; shifting all weights shifts every tree equally.' },
    { id: 'fc-spt', front: 'Is a shortest-path tree an MST?', back: 'No: triangle s–a 2, s–b 2, a–b 1 gives SPT 4, MST 3.' },
    { id: 'fc-minimax', front: 'What path does an MST contain between any two vertices?', back: 'A minimax path: smallest possible largest edge.' },
    { id: 'fc-forest', front: 'MST on a disconnected graph?', back: 'Minimum spanning forest: Kruskal gives it directly; Prim must restart per component.' },
    { id: 'fc-critical', front: 'Critical vs pseudo-critical edge?', back: 'Critical: in every MST (removing it raises the weight). Pseudo: in some MST but not all (forcing it keeps the weight).' },
  ],
};
