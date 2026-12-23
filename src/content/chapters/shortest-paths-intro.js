// Chapter 57 · Shortest Paths: The Problem, BFS and 0-1 BFS. Data only (schema v1).
// Breadth-First Search (chapter 51) proved BFS correct for unit weights and previewed 0-1 BFS.
// This chapter sets up the weighted problem that Dijkstra (58), Bellman-Ford (59) and
// Floyd-Warshall (Part V) solve: path weight and δ, relaxation and the triangle inequality,
// the "no tense edge" optimality lemma, optimal substructure (cut and paste) and the
// longest-simple-path counterexample, why BFS fails on weights, edge splitting, 0-1 BFS as a
// two-bucket priority queue, DAG relaxation in topological order (negative weights allowed),
// negative edges against negative cycles, parent trees, and the algorithm-choice table.
// Topological sort (54) is written in parallel: this file only links to it by name and carries
// its own ten-line Kahn's algorithm. Measured numbers were computed in CPython 3.13.5.

const G = (nodes, edges, highlight = [], directed = true) => ({ kind: 'graph', nodes, edges, directed, highlight });
const A = (values, highlight = []) => ({ kind: 'array', values, highlight });

// The running example (directed, non-negative): δ = s 0, b 1, a 3, c 4, t 7.
const RUN_NODES = ['s', 'a', 't', 'c', 'b'];
const RUN_EDGES = [['s', 'a', 4], ['s', 'b', 1], ['b', 'a', 2], ['a', 'c', 1], ['b', 'c', 5], ['c', 't', 3], ['a', 't', 6]];
const RUN = (highlight = []) => G(RUN_NODES, RUN_EDGES, highlight);

const ADJ = `INF = float('inf')

adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}`;

// A DAG with negative edges: from s, δ = r ∞, s 0, t 2, x 6, y 5, z 3.
const DAG_NODES = ['r', 's', 't', 'x', 'y', 'z'];
const DAG_EDGES = [['r', 's', 5], ['r', 't', 3], ['s', 't', 2], ['s', 'x', 6], ['t', 'x', 7], ['t', 'y', 4], ['t', 'z', 2], ['x', 'y', -1], ['x', 'z', 1], ['y', 'z', -2]];
const DAG_ADJ = `dag = {
    'r': [('s', 5), ('t', 3)],
    's': [('t', 2), ('x', 6)],
    't': [('x', 7), ('y', 4), ('z', 2)],
    'x': [('y', -1), ('z', 1)],
    'y': [('z', -2)],
    'z': [],
}`;

export default {
  schemaVersion: 1,
  id: 'shortest-paths-intro',

  // A — objectives
  objectives: [
    'State the **weighted shortest-path problem** precisely: the weight of a path, the distance $δ(s, v)$, the value $∞$ for unreachable vertices and $−∞$ when a negative cycle interferes, and the single-source, single-pair, single-destination and all-pairs variants.',
    'Use **relaxation** and the **triangle inequality** $δ(v) ≤ δ(u) + w(u, v)$ as the common core of every shortest-path algorithm, and prove that estimates which are never too low and have **no tense edge** are exactly the distances.',
    'Prove **optimal substructure** (every subpath of a shortest path is a shortest path) by cut and paste, use it to justify parent pointers and path reconstruction, and show why the longest *simple* path does not have it.',
    'Show with a counterexample why **BFS fails on weighted graphs**, and fix the special cases in $O(V + E)$: **edge splitting** for tiny integer weights, **0-1 BFS** for weights 0 and 1, and **relaxation in topological order** for DAGs with any weights.',
    'Distinguish **negative edges** from **negative cycles**, and choose the right algorithm for a graph from its weights and shape: BFS, 0-1 BFS, DAG relaxation, Dijkstra, Bellman–Ford or Floyd–Warshall.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'bfs': 'BFS with `dist`/`parent` maps and path reconstruction by walking parents; the layer invariant (vertices leave the queue in non-decreasing distance) and the proof that BFS computes fewest-edge distances; the lazy "skip a popped entry that is out of date" pattern; and the 0-1 BFS deque invariant (front for weight 0, back for weight 1), which this chapter reuses rather than re-proves. As there, $V$ and $E$ are the numbers of vertices and edges, and adjacency lists come from [Graphs: Vocabulary and Representations](#graph-basics); here each list entry is a pair `(v, w)`: an edge to $v$ of weight $w$.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A delivery app has to get a courier from the depot to a customer. The road map is a graph: junctions are vertices, road segments are directed edges, and each edge carries a **weight**, the minutes it takes to drive. The question is not "fewest road segments" but "fewest minutes". A route with four short segments can beat a route with two long ones, and that single fact is why the breadth-first search of the last chapters is no longer enough.' },
    { t: 'p', text: 'Weights can stand for many things: distance, time, money, risk, the probability of failure (through a logarithm), even a profit written as a negative cost. Negative weights are where the subject gets subtle: a cycle whose weights add up to less than zero lets a path become as cheap as you like, and then "the shortest path" no longer exists. This chapter sets up the problem, the one operation every algorithm uses (**relaxation**), the facts that make the algorithms correct, the easy cases you can solve in linear time, and a map of which algorithm to reach for. [Dijkstra\'s Algorithm](#dijkstra) and [Bellman-Ford](#bellman-ford) come next.' },
    { t: 'predict', prompt: 'Edges: s→a costs 4, s→b 1, b→a 2, a→c 1, b→c 5, c→t 3, a→t 6. What is the cheapest cost from s to t?', accept: ['7', 'seven'], numeric: true, placeholder: 'cost', explain: 'The cheapest route is s → b → a → c → t: $1 + 2 + 1 + 3 = 7$. The route with the fewest edges, s → a → t, costs $4 + 6 = 10$; that is what BFS would pick.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'problem', title: 'The problem: weights, path weight and distance', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **weighted graph** gives every edge $(u, v)$ a number $w(u, v)$. The **weight of a path** $v₀ → v₁ → … → vₖ$ is the sum of its edge weights, $w(v₀, v₁) + … + w(vₖ₋₁, vₖ)$; a path of one vertex weighs 0. The **distance** $δ(s, v)$ is the smallest weight of any path from $s$ to $v$. When the source is fixed we write $δ(v)$. Two special values complete the definition:' },
        { t: 'list', items: [
          '$δ(v) = ∞$ if no path from $s$ reaches $v$. This is the normal state of a vertex in another component, not an error.',
          '$δ(v) = −∞$ if some path from $s$ to $v$ can pass through a **negative cycle**, a cycle whose weights sum to less than zero. Going round it once more always makes the path cheaper, so there is no smallest weight. The section on negative weights returns to this.',
        ] },
        { t: 'figure', diagram: RUN(['s']), caption: 'The running example (directed). Distances from s: b 1, a 3 (through b), c 4, t 7. The path with the fewest edges to t, s → a → t, costs 10.' },
        { t: 'p', text: '**Variants.** **Single-source**: distances from one $s$ to every vertex, the version this part of the course solves. **Single-pair** ($s$ to one $t$): no known algorithm is asymptotically faster in the worst case than solving single-source, but you can stop early once $t$ is settled. **Single-destination** (every vertex to one $t$): reverse every edge and solve single-source from $t$. **All-pairs**: every $δ(u, v)$, by running a single-source algorithm from every vertex or by [Floyd-Warshall](#floyd-warshall) in $O(V³)$.' },
        { t: 'p', text: 'An **unweighted** graph is the special case where every weight is 1, so the weight of a path is its number of edges and $δ$ is the BFS distance of [Breadth-First Search](#bfs). Undirected graphs are handled by storing each undirected edge as two directed edges of the same weight, which is harmless for non-negative weights and, as we will see, disastrous for negative ones.' },
      ],
    },
    {
      id: 'relaxation', title: 'Relaxation and the triangle inequality', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every algorithm in this part keeps an **estimate** `dist[v]` for each vertex: $0$ for the source and $∞$ for everything else at the start. It improves the estimates with one operation, **relaxing** an edge $u → v$ of weight $w$:' },
        { t: 'code', lang: 'python', code: `if dist[u] + w < dist[v]:      # is going through u better than what we know?
    dist[v] = dist[u] + w
    parent[v] = u` },
        { t: 'p', text: 'An edge is **tense** when `dist[u] + w < dist[v]`, so relaxing it changes something. The algorithms differ only in **which edges they relax, in what order**. Two facts make any order safe and say when to stop.' },
        { t: 'callout', tone: 'proof', title: 'Lemma 1 (estimates are never too low)', blocks: [
          { t: 'p', text: 'At every moment, `dist[v]` is either $∞$ or the weight of some real walk from $s$ to $v$; hence `dist[v]` $≥ δ(v)$. **Proof** by induction over relaxations: initially only `dist[s]` $= 0$ is finite, the weight of the empty walk. A relaxation sets `dist[v]` $=$ `dist[u]` $+ w$, which is the weight of a walk to $u$ extended by the edge $u → v$. Since $δ(v)$ is the smallest weight over all walks, no walk weight is below it. ∎' },
        ] },
        { t: 'p', text: 'The **triangle inequality** for distances is the statement that the true distances have no tense edge: $δ(v) ≤ δ(u) + w(u, v)$ for every edge, because a shortest path to $u$ followed by the edge is one candidate path to $v$. The converse is the key lemma of the subject:' },
        { t: 'callout', tone: 'proof', title: 'Lemma 2 (no tense edge means done)', blocks: [
          { t: 'p', text: 'Suppose no negative cycle is reachable from $s$, `dist[s]` $= 0$, every estimate satisfies Lemma 1, and **no edge is tense**. Then `dist[v]` $= δ(v)$ for every $v$.' },
          { t: 'p', text: '**Proof.** By Lemma 1, `dist[v]` $≥ δ(v)$, so it remains to show `dist[v]` $≤ δ(v)$. If $δ(v) = ∞$ there is nothing to show. Otherwise take a shortest path $s = v₀ → v₁ → … → vₖ = v$ and prove `dist[vᵢ]` $≤ δ(vᵢ)$ by induction on $i$. For $i = 0$: `dist[s]` $= 0 = δ(s)$. For the step, the edge $vᵢ₋₁ → vᵢ$ is not tense, so `dist[vᵢ]` $≤$ `dist[vᵢ₋₁]` $+ w ≤ δ(vᵢ₋₁) + w = δ(vᵢ)$. The last equality holds because the prefix $v₀ … vᵢ$ of a shortest path is itself a shortest path (optimal substructure, next section). ∎' },
        ] },
        { t: 'p', text: 'So the **generic algorithm**, "relax tense edges until there are none", is correct whenever it stops. Listing 1 does exactly that by sweeping over all edges until a sweep changes nothing; [Bellman-Ford](#bellman-ford) proves that this particular order needs at most $V$ sweeps when no negative cycle is reachable. Other orders can be far worse: [Dijkstra\'s Algorithm](#dijkstra) shows a 20-vertex graph with negative edges on which a priority-queue order expands vertices 524,288 times. The point of each named algorithm is an order that bounds the work.' },
        { t: 'note', text: 'Lemma 2 also gives a **certificate**: anyone can check claimed distances in $O(V + E)$ by testing every edge (practice problem 4), without trusting the program that produced them.' },
      ],
    },
    {
      id: 'substructure', title: 'Optimal substructure: subpaths of shortest paths are shortest', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'Lemma 3 (cut and paste)', blocks: [
          { t: 'p', text: 'If $P$ is a shortest path from $s$ to $v$ and $x$, $y$ are vertices on $P$ with $x$ before $y$, then the piece of $P$ from $x$ to $y$ is a shortest path from $x$ to $y$.' },
          { t: 'p', text: '**Proof.** Write $P$ as $s ⇝ x$, then $x ⇝ y$ (call this piece $Q$), then $y ⇝ v$. Suppose some path $Q′$ from $x$ to $y$ weighs less than $Q$. Cut $Q$ out and paste $Q′$ in: the result is a walk from $s$ to $v$ of weight $w(P) − w(Q) + w(Q′) < w(P)$, contradicting that $P$ is shortest. ∎' },
        ] },
        { t: 'p', text: 'Three consequences carry the rest of the part:' },
        { t: 'list', items: [
          '**The Bellman equation.** For $v ≠ s$, $δ(v) = min over edges (u, v) of δ(u) + w(u, v)$: the last edge of a shortest path comes from some $u$, and the rest is a shortest path to $u$. On a DAG you can evaluate this equation directly in topological order (a section below); on a graph with cycles it is circular, and the algorithms are ways of solving it anyway.',
          '**Parents are enough.** If every vertex remembers only the vertex before it on one shortest path, the parents chain back to $s$ along shortest paths, by Lemma 3 applied to each prefix. One parent per vertex, $O(V)$ space, encodes a shortest path to every vertex: the **shortest-path tree**.',
          '**Simple paths suffice** when no negative cycle is reachable: removing a cycle of weight $≥ 0$ from a walk never makes it heavier. So a shortest path can always be taken simple, with at most $V − 1$ edges, the fact that [Bellman-Ford](#bellman-ford) counts its rounds by.',
        ] },
        { t: 'callout', tone: 'counterexample', title: '[Advanced] The longest simple path has no optimal substructure', blocks: [
          { t: 'p', text: 'Take the undirected 4-cycle q – r – t – s – q (all weights 1) and ask for the **longest simple path** (no repeated vertex). From q to t the longest is q, r, t (2 edges; q, s, t ties). Its piece from q to r is a single edge, but the longest simple path from q to r is q, s, t, r with 3 edges. Cut and paste fails because the pasted piece would reuse t: the subproblems are not independent. That is why longest simple path is NP-hard on general graphs, while on a DAG (no cycles, so every path is simple) it is solved in linear time by the same relaxation with max instead of min.' },
        ] },
      ],
    },
    {
      id: 'bfs-fails', title: 'Why BFS fails on weights, and edge splitting', label: 'essential',
      blocks: [
        { t: 'p', text: 'BFS settles a vertex the first time it is discovered, and its layer invariant orders vertices by **number of edges**. With weights that is the wrong order. In the running example BFS from s discovers a and b (one edge each), then c (from a) and t (from a, through the edge of weight 6). It reports t through s → a → t at cost 10. The cheapest path, s → b → a → c → t, has four edges, so BFS reaches t along it far too late to matter (listing 2).' },
        { t: 'callout', tone: 'counterexample', title: 'Three vertices are enough', blocks: [
          { t: 'p', text: 's → t of weight 5, s → a and a → t of weight 1 each. BFS discovers t from s at once and answers 5; the truth is 2. No fix to the marking rule helps: BFS has no notion of "this vertex is cheaper to reach later". Running BFS but **re-queuing** a vertex whenever its cost improves does give correct answers, but it is no longer BFS; it is a queue-driven form of Bellman–Ford (SPFA), with Bellman–Ford\'s worst-case cost ([Bellman-Ford](#bellman-ford)).' },
        ] },
        { t: 'p', text: '**Edge splitting.** If the weights are small positive integers, replace each edge of weight $w$ by a chain of $w$ unit edges through $w − 1$ new dummy vertices. Paths between original vertices keep their weights, so BFS on the new graph gives the weighted distances (listing 3). The new graph has $V + Σ(w − 1)$ vertices and $Σ w$ edges, so the cost is $O(V + Σ w)$. That is fine for weights 1 to 3 and hopeless for weights up to $10⁹$; the running example already grows from 5 vertices to 20.' },
      ],
    },
    {
      id: 'zero-one', title: '0-1 BFS: a priority queue with two buckets', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many problems have only two costs: a free move and a paid one. Moving through an empty cell is free, breaking an obstacle costs 1; following an edge is free, reversing it costs 1 (the mastery challenge). For weights in ${0, 1}$, **0-1 BFS** solves single-source shortest paths in $O(V + E)$ with a deque: pop the front $u$; for each edge $u → v$ of weight $w$ that is tense, relax it and push $v$ to the **front** if $w = 0$ and to the **back** if $w = 1$ (listing 3).' },
        { t: 'p', text: '[Breadth-First Search](#bfs) proved the invariant: the deque always holds entries with distance $D$ followed by entries with distance $D + 1$, so vertices are popped in non-decreasing distance. Seen from here, the deque is a **priority queue** that only ever holds two keys, $D$ and $D + 1$, so pushing to the correct end is a constant-time insert into sorted order. [Dijkstra\'s Algorithm](#dijkstra) is the same idea with a heap for arbitrary non-negative keys, and its correctness proof covers 0-1 BFS too.' },
        { t: 'p', text: 'A vertex can be pushed twice (first through a weight-1 edge, later improved through a weight-0 edge), so listing 3 stores the distance with each entry and **skips** an entry that is out of date, the lazy-deletion idiom that Dijkstra\'s heap version also uses. Every push follows a successful relaxation, so there are at most $E + 1$ pushes and the total is $O(V + E)$. Measured on a $1000 × 1000$ grid where half the cells cost 1 to enter: 0-1 BFS 2.98 s, Dijkstra with a heap on the same grid 4.82 s.' },
        { t: 'note', text: '[Advanced] With integer weights $0 … C$, the same trick with $C + 1$ rotating buckets (Dial\'s algorithm) runs in $O(V · C + E)$.' },
      ],
    },
    {
      id: 'dag', title: 'DAGs: relax in topological order, any weights', label: 'essential',
      blocks: [
        { t: 'p', text: 'In a **directed acyclic graph** there is a **topological order**: a listing of the vertices in which every edge goes from an earlier vertex to a later one ([Topological Sort](#topological-sort) computes it in $O(V + E)$; listing 4 carries a ten-line version of Kahn\'s algorithm so that it runs on its own). Relax the out-edges of each vertex once, in that order, and every distance is exact, **even with negative weights**.' },
        { t: 'callout', tone: 'proof', title: 'Theorem (DAG relaxation)', blocks: [
          { t: 'p', text: 'Process vertices in topological order; for each $u$, relax all edges $u → v$. Claim: when $u$ is processed, `dist[u]` $= δ(u)$. **Proof** by induction along the order. Every edge into $u$ comes from a vertex earlier in the order, which has already been processed with its exact distance (induction hypothesis), so every in-edge $(x, u)$ has been relaxed with `dist[x]` $= δ(x)$. After those relaxations `dist[u]` $≤ min over (x, u) of δ(x) + w(x, u) = δ(u)$ by the Bellman equation (for $u = s$, `dist[s]` $= 0$, and a DAG has no cycle to lower it). Lemma 1 gives `dist[u]` $≥ δ(u)$. ∎' },
        ] },
        { t: 'p', text: 'Each vertex and each edge is handled once: $O(V + E)$ including the topological sort. Negative weights are fine because a DAG has no cycles at all, so no negative cycle. Measured on a random DAG with $V = 2000$, $E = 10⁴$ and weights from −50 to 100: topological relaxation 0.006 s, Bellman–Ford with early exit 0.023 s (10 rounds), Bellman–Ford with all $V − 1$ rounds 5.75 s.' },
        { t: 'p', text: '**Longest paths.** On a DAG, negating every weight turns "longest" into "shortest", or equivalently relax with `max`. This is the **critical path** of project scheduling: tasks are vertices, "must finish before" are edges, and the longest path is the minimum time to finish everything (practice problem 5). It only works because a DAG has no cycles; on a general graph the longest simple path is NP-hard, as the counterexample above explained.' },
        { t: 'figure', diagram: G(DAG_NODES, DAG_EDGES, ['s']), caption: 'A DAG with negative edges. A topological order is r, s, t, x, y, z. From s: t 2, x 6, y 5 (through x → y of weight −1), z 3 (through y → z of weight −2); r is unreachable.' },
      ],
    },
    {
      id: 'negative', title: 'Negative edges and negative cycles', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **negative edge** by itself is harmless to the *problem*: if no cycle with negative total weight is reachable, every vertex has a well-defined $δ(v)$, achieved by a simple path. What negative edges break is an *algorithm*: [Dijkstra\'s Algorithm](#dijkstra) relies on "extending a path never makes it cheaper" and gives wrong answers with a single negative edge. DAG relaxation and [Bellman-Ford](#bellman-ford) handle negative edges correctly.' },
        { t: 'p', text: 'A **negative cycle** breaks the problem itself. If a cycle $C$ with $w(C) < 0$ is reachable from $s$, and $v$ is reachable from $C$, then going round $C$ $k$ times gives walks to $v$ whose weights fall without bound: $δ(v) = −∞$. Vertices that cannot be reached through such a cycle keep finite distances. Listing 5 shows the generic algorithm on a graph with a cycle of weight −1: the estimate for the target falls by 1 every sweep and never stops.' },
        { t: 'figure', diagram: G(['s', 'a', 'b', 'c', 't'], [['s', 'a', 1], ['a', 'b', 2], ['b', 'c', -4], ['c', 'a', 1], ['c', 't', 1]], ['a', 'b', 'c']), caption: 'The cycle a → b → c → a weighs $2 − 4 + 1 = −1$. It is reachable from s, and t is reachable from it, so δ(a), δ(b), δ(c) and δ(t) are all −∞.' },
        { t: 'list', items: [
          '**Zero-weight cycles** are fine: going round adds nothing, so a shortest path still exists and can be taken simple. They do mean that a vertex can have several shortest paths of different lengths in edges.',
          '**An undirected edge of negative weight is a negative cycle.** Stored as $u → v$ and $v → u$, the edge $\{u, v\}$ of weight $−1$ makes the 2-cycle $u → v → u$ of weight $−2$, so every vertex connected to it has $δ = −∞$. Undirected shortest paths with negative edges are a different (and much harder) problem.',
          '**"Shortest simple path" with negative cycles** asks for the cheapest path that does not repeat a vertex. It is NP-hard: with every weight $−1$, a simple path of weight $−(V − 1)$ exists exactly when the graph has a Hamiltonian path. Algorithms therefore **detect** negative cycles and report them, rather than route around them.',
          '**Where negative weights come from:** profits and rebates written as costs, potentials in reweighting ([Bellman-Ford](#bellman-ford) uses them for Johnson\'s algorithm), and logarithms of exchange rates: a cycle of currencies whose rates multiply to more than 1 is a cycle with negative total $−log(rate)$, an **arbitrage**.',
        ] },
      ],
    },
    {
      id: 'paths', title: 'Reconstructing paths from parents', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every relaxation that improves `dist[v]` also records `parent[v] = u`. When the algorithm finishes, the path to $t$ is $t$, `parent[t]`, `parent[parent[t]]`, … back to $s$, reversed (listing 1). It costs $O(k)$ for a path with $k$ edges. If `parent[t]` is still `None` and $t ≠ s$, then $t$ was never reached. Because only *strict* improvements update a parent, ties keep the first parent found; any shortest path is a correct answer unless the problem asks for a particular one.' },
        { t: 'callout', tone: 'proof', title: '[Advanced] The parents always form a tree', blocks: [
          { t: 'p', text: 'With no negative cycle reachable from $s$, the parent pointers never form a cycle, at any moment. **Sketch.** For every parent edge $(p, v)$, `dist[v]` $≥$ `dist[p]` $+ w(p, v)$ holds from the moment it is set (`dist[p]` can only fall later). Suppose a relaxation of $u → v$ closes a cycle $v → … → u → v$ of parent edges. Just before it, `dist[u]` $+ w(u, v) <$ `dist[v]`. Add up the inequalities around the cycle: the `dist` terms cancel and leave $0 > w(cycle)$, a negative cycle. So without one, the parents form a tree rooted at $s$ (the **shortest-path tree** at the end), and walking parents always terminates. With a negative cycle the walk can loop forever, which is how [Bellman-Ford](#bellman-ford) extracts the cycle itself.' },
        ] },
      ],
    },
    {
      id: 'choice', title: 'Which algorithm for which graph', label: 'essential',
      blocks: [
        { t: 'p', text: 'Read the graph before choosing: are there weights, what values can they take, can they be negative, is there a cycle, and do you need one source or all pairs?' },
        { t: 'table', head: ['graph', 'algorithm', 'time', 'why it fits'], rows: [
          ['unweighted (all weights equal)', 'BFS ([Breadth-First Search](#bfs))', '$O(V + E)$', 'Fewest edges is cheapest; the FIFO queue orders by distance.'],
          ['weights 0 and 1', '0-1 BFS (deque)', '$O(V + E)$', 'Only two keys are ever pending; the deque keeps them sorted.'],
          ['small positive integer weights', 'edge splitting + BFS', '$O(V + Σ w)$', 'Each weight-$w$ edge becomes $w$ unit edges.'],
          ['DAG, any weights (also longest path)', 'relax in topological order', '$O(V + E)$', 'Every in-edge of a vertex is final before the vertex is used; no cycles at all.'],
          ['non-negative weights', '[Dijkstra\'s Algorithm](#dijkstra)', '$O((V + E) log V)$ heap, $O(V²)$ array', 'Extending a path never makes it cheaper, so the closest unsettled vertex is final.'],
          ['negative edges, or "at most k edges"', '[Bellman-Ford](#bellman-ford)', '$O(V · E)$', 'Round $i$ makes paths of $≤ i$ edges exact; $V − 1$ rounds suffice.'],
          ['detect a negative cycle', '[Bellman-Ford](#bellman-ford), one extra round', '$O(V · E)$', 'A tense edge after $V − 1$ rounds proves a reachable negative cycle.'],
          ['all pairs, dense or small $V$', '[Floyd-Warshall](#floyd-warshall)', '$O(V³)$', 'A DP over allowed intermediate vertices; handles negative edges.'],
          ['all pairs, sparse, non-negative', 'Dijkstra from every vertex', '$O(V (V + E) log V)$', 'Beats $V³$ when $E$ is much smaller than $V²$.'],
        ] },
        { t: 'p', text: 'Two habits help in interviews. First, look for a cheaper structure before reaching for Dijkstra: grids with unit moves are BFS, "free or 1" is 0-1 BFS, prerequisites with durations are a DAG. Second, say what the weights are: "non-negative, so Dijkstra" or "can be negative but there are no cycles, so topological order" is half of the justification.' },
      ],
    },
    {
      id: 'uses', title: 'Strengths, weaknesses and real uses', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Road and transit routing:** Dijkstra and its goal-directed relatives (A*, contraction hierarchies) on graphs with millions of junctions.',
          '**Network routing:** link-state protocols (OSPF, IS-IS) run Dijkstra on the whole topology; distance-vector protocols (RIP) are a distributed Bellman–Ford.',
          '**Scheduling:** the critical path of a project is a longest path in a DAG; so is the minimum completion time of dependent build steps.',
          '**DAGs in disguise:** seam carving in images (cheapest top-to-bottom seam through a pixel DAG), the Viterbi decoder in speech recognition and error-correcting codes (a shortest path through a layered lattice).',
          '**Finance and constraints:** arbitrage detection is negative-cycle detection on $−log$ rates; systems of difference constraints $xⱼ − xᵢ ≤ c$ are solved by shortest paths ([Bellman-Ford](#bellman-ford)).',
          '**Weakness of the framework:** it optimises one additive number. "Fastest route with at most two tolls" or "cheapest route arriving by 9:00" need extra state in the vertex (state-space search in [Dijkstra\'s Algorithm](#dijkstra)) or are genuinely harder (multi-criteria paths, [Advanced Graph Problems](#advanced-graphs)).',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: RUN(['s', 'b', 'a', 'c', 't']), caption: 'The running example with the cheapest path to t highlighted: s → b → a → c → t, weight 7. BFS would choose s → a → t (2 edges, weight 10). The interactive Dijkstra visualizer is planned for Stage 4; these figures are static.' },
    { diagram: G(['s', 'a', 't', 'c', 'b'], [['s', 'b', 1], ['b', 'a', 2], ['a', 'c', 1], ['c', 't', 3]], ['s']), caption: 'The shortest-path tree: only the parent edges. Every vertex has one parent, and following parents from any vertex leads back to s along a shortest path.' },
    { diagram: A(['r:∞', 's:0', 't:2', 'x:6', 'y:5', 'z:3'], [1]), caption: 'DAG relaxation (listing 4): the vertices in topological order with their final distances from s. Each vertex is final before its out-edges are relaxed.' },
    { diagram: G(['s', 'a', 'b', 'c', 't'], [['s', 'a', 1], ['a', 'b', 2], ['b', 'c', -4], ['c', 'a', 1], ['c', 't', 1]], ['a', 'b', 'c']), caption: 'A negative cycle (a, b, c; weight −1). Relaxation never settles: every sweep lowers the estimates of a, b, c and t by 1 (listing 5).' },
  ],

  // F — code
  code: [
    {
      id: 'relax', title: 'Relaxation, the generic algorithm and path reconstruction',
      code: `${ADJ}

def relax(dist, parent, u, v, w):
    """Try to improve the estimate for v through the edge u -> v of weight w."""
    if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        parent[v] = u
        return True
    return False

def relax_until_stable(adj, s):
    """Generic shortest paths: sweep over all edges until no edge is tense.
    Correct when it stops (Lemma 2); loops forever on a reachable negative cycle."""
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    changed = True
    while changed:
        changed = False
        for u in adj:
            for v, w in adj[u]:
                if relax(dist, parent, u, v, w):
                    changed = True
    return dist, parent

def path_to(parent, s, t):
    """Walk parents back from t; None if t was never reached."""
    path = [t]
    while path[-1] != s:
        p = parent[path[-1]]
        if p is None:
            return None
        path.append(p)
    return path[::-1]

dist, parent = relax_until_stable(adj, 's')
print(dist)
print(path_to(parent, 's', 't'))
# {'s': 0, 'a': 3, 'b': 1, 'c': 4, 't': 7}
# ['s', 'b', 'a', 'c', 't']`,
      walkthrough: [
        { lines: [1, 9], text: 'Each adjacency-list entry is `(neighbour, weight)`. `INF = float(\'inf\')` behaves correctly in comparisons and in `INF + w`, which stays infinite, so an unreached $u$ can never make an edge tense.' },
        { lines: [11, 17], text: 'Relaxation. Only a **strict** improvement changes `dist` and `parent`, so ties keep the first parent and a zero-weight cycle cannot flip parents forever.' },
        { lines: [19, 32], text: 'The generic algorithm: sweep until a sweep changes nothing. By Lemma 2 the result is exact. On this graph the first sweep finds a = 3 (through b) but uses the old a = 4 to set c = 5; the second sweep fixes c = 4 and t = 7; the third changes nothing.' },
        { lines: [34, 42], text: 'Path reconstruction: follow parents from $t$ to $s$, then reverse. `None` means $t$ was never reached.' },
      ],
      tests: [
        { input: 'relax_until_stable({"x": []}, "x")[0]', expected: "{'x': 0}" },
        { input: 'path_to(relax_until_stable(adj, "s")[1], "s", "s")', expected: "['s']" },
        { input: 'path_to(relax_until_stable({"a": [], "b": []}, "a")[1], "a", "b")', expected: 'None' },
        { input: 'relax_until_stable({"a": [("b", 5), ("c", 1)], "b": [], "c": [("b", -3)]}, "a")[0]', expected: "{'a': 0, 'b': -2, 'c': 1}" },
      ],
    },
    {
      id: 'bfs-fails', title: 'BFS on a weighted graph gives the wrong cost',
      code: `from collections import deque

${ADJ}

def bfs_path_cost(adj, s, t):
    """BFS by edge count, then the weight of the path it found. WRONG for weights."""
    parent = {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v, w in adj[u]:
            if v not in parent:
                parent[v] = (u, w)
                q.append(v)
    cost, v = 0, t
    while parent[v] is not None:
        u, w = parent[v]
        cost += w
        v = u
    return cost

def cheapest_by_brute_force(adj, s, t):
    """Try every simple path: exponential, for checking small graphs only."""
    best = INF
    def go(u, cost, on_path):
        nonlocal best
        if u == t:
            best = min(best, cost)
            return
        for v, w in adj[u]:
            if v not in on_path:
                on_path.add(v)
                go(v, cost + w, on_path)
                on_path.remove(v)
    go(s, 0, {s})
    return best

print(bfs_path_cost(adj, 's', 't'))             # 10
print(cheapest_by_brute_force(adj, 's', 't'))   # 7`,
      walkthrough: [
        { lines: [13, 22], text: 'Ordinary BFS: t is discovered from a (popped before b\'s neighbours are scanned), through the edge of weight 6.' },
        { lines: [23, 28], text: 'The cost of the BFS path s → a → t: $4 + 6 = 10$.' },
        { lines: [30, 44], text: 'The brute force tries all simple paths; it is the reference used to check every algorithm in this part on small graphs. With no negative cycle, some shortest path is simple, so trying simple paths is enough.' },
      ],
      tests: [
        { input: 'bfs_path_cost({"s": [("t", 5), ("a", 1)], "a": [("t", 1)], "t": []}, "s", "t")', expected: '5' },
        { input: 'cheapest_by_brute_force({"s": [("t", 5), ("a", 1)], "a": [("t", 1)], "t": []}, "s", "t")', expected: '2' },
        { input: 'cheapest_by_brute_force({"s": [], "t": []}, "s", "t")', expected: 'inf' },
      ],
    },
    {
      id: 'zero-one', title: 'Edge splitting and 0-1 BFS',
      code: `from collections import deque

${ADJ}

def split_edges(adj):
    """Replace each edge of positive integer weight w by a chain of w unit edges."""
    unit = {u: [] for u in adj}
    count = 0
    for u in adj:
        for v, w in adj[u]:
            prev = u
            for _ in range(w - 1):
                count += 1
                mid = ('dummy', count)        # a fresh vertex
                unit[mid] = []
                unit[prev].append(mid)
                prev = mid
            unit[prev].append(v)
    return unit

def bfs_dist(adj, s):
    dist = {s: 0}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist

unit = split_edges(adj)
d = bfs_dist(unit, 's')
print(len(unit), {v: d[v] for v in adj})
# 20 {'s': 0, 'a': 3, 'b': 1, 'c': 4, 't': 7}

def zero_one_bfs(adj, s):
    """adj[u] = list of (v, w) with w in {0, 1}. Returns (dist, parent)."""
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    dq = deque([(0, s)])
    while dq:
        d, u = dq.popleft()
        if d > dist[u]:
            continue                          # out of date: u improved after this push
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                parent[v] = u
                if w == 0:
                    dq.appendleft((d, v))     # same distance: front
                else:
                    dq.append((d + 1, v))     # one more: back
    return dist, parent

g01 = {'s': [('a', 1), ('b', 0)], 'a': [('t', 0)], 'b': [('c', 1)], 'c': [('t', 1)], 't': []}
print(zero_one_bfs(g01, 's')[0])
# {'s': 0, 'a': 1, 'b': 0, 'c': 1, 't': 1}`,
      walkthrough: [
        { lines: [13, 27], text: 'Each edge of weight $w$ becomes $w − 1$ fresh dummy vertices and $w$ unit edges. A counter makes the dummy names unique even with parallel edges.' },
        { lines: [29, 38], text: 'Plain BFS on the split graph. Original vertices get their weighted distances, since every original path keeps its weight.' },
        { lines: [40, 43], text: 'The running example grows from 5 to 20 vertices ($Σ(w − 1) = 15$ dummies). With weights near $10⁹$ this would be impossible.' },
        { lines: [45, 63], text: '0-1 BFS with lazy deletion: each entry carries the distance it was pushed with, and an entry larger than the current `dist[u]` is skipped. Weight-0 relaxations go to the front, weight-1 to the back, so the deque stays sorted by distance.' },
        { lines: [65, 67], text: 'From s, b is free (front) and a costs 1 (back). b is popped first and pushes c at 1. Then a is popped and reaches t for free at 1, pushed to the front; c\'s later offer of $1 + 1 = 2$ is not an improvement.' },
      ],
      tests: [
        { input: 'zero_one_bfs({"a": []}, "a")[0]', expected: "{'a': 0}" },
        { input: 'zero_one_bfs({"a": [("b", 1)], "b": [], "c": []}, "a")[0]["c"]', expected: 'inf' },
        { input: 'zero_one_bfs({"a": [("b", 0)], "b": [("a", 0)]}, "b")[0]', expected: "{'a': 0, 'b': 0}" },
        { input: 'bfs_dist(split_edges({"s": [("t", 5), ("a", 1)], "a": [("t", 1)], "t": []}), "s")["t"]', expected: '2' },
      ],
    },
    {
      id: 'dag', title: 'Shortest and longest paths in a DAG (negative weights allowed)',
      code: `from collections import deque

INF = float('inf')

def topological_order(adj):
    """Kahn's algorithm: repeatedly take a vertex with no remaining in-edges."""
    indeg = {u: 0 for u in adj}
    for u in adj:
        for v, _ in adj[u]:
            indeg[v] += 1
    q = deque(u for u in adj if indeg[u] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v, _ in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    if len(order) < len(adj):
        raise ValueError('the graph has a cycle')
    return order

def dag_shortest(adj, s):
    dist = {v: INF for v in adj}
    dist[s] = 0
    for u in topological_order(adj):      # all in-edges of u are already relaxed
        if dist[u] == INF:
            continue
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist

def dag_longest(adj, s):
    """Longest path weights: negate, solve shortest, negate back (DAGs only)."""
    neg = {u: [(v, -w) for v, w in adj[u]] for u in adj}
    return {v: -d for v, d in dag_shortest(neg, s).items()}

${DAG_ADJ}
print(topological_order(dag))
print(dag_shortest(dag, 's'))
print(dag_longest(dag, 's'))
# ['r', 's', 't', 'x', 'y', 'z']
# {'r': inf, 's': 0, 't': 2, 'x': 6, 'y': 5, 'z': 3}
# {'r': -inf, 's': 0, 't': 2, 'x': 9, 'y': 8, 'z': 10}`,
      walkthrough: [
        { lines: [5, 22], text: 'Kahn\'s algorithm ([Topological Sort](#topological-sort) proves it): a vertex is output once all its in-edges have been removed, so every edge points forward in the output. Leftover vertices mean a cycle.' },
        { lines: [24, 33], text: 'One pass in topological order. When $u$ is reached, every edge into $u$ has been relaxed from a final distance, so `dist[u]` is final (the theorem). Negative weights do no harm.' },
        { lines: [35, 38], text: 'Longest paths by negation. Unreachable vertices come back as `-inf`, meaning "no path".' },
        { lines: [48, 53], text: 'y is reached more cheaply through x (6 − 1 = 5) than directly from t (2 + 4 = 6); z through y (5 − 2 = 3). The longest path to z is s, t, x, z: $2 + 7 + 1 = 10$.' },
      ],
      tests: [
        { input: 'dag_shortest({"a": [("b", -5)], "b": [("c", -5)], "c": []}, "a")', expected: "{'a': 0, 'b': -5, 'c': -10}" },
        { input: 'dag_shortest(dag, "r")["z"]', expected: '5' },
        { input: 'dag_longest({"a": [("b", 1), ("c", 4)], "b": [("c", 5)], "c": []}, "a")["c"]', expected: '6' },
        { input: 'len(topological_order(dag))', expected: '6' },
        { input: 'topological_order({"a": [("b", 1)], "b": []})', expected: "['a', 'b']" },
      ],
    },
    {
      id: 'negative-cycle', title: 'A negative cycle: relaxation never settles',
      code: `INF = float('inf')

def sweeps(adj, s, rounds):
    """Run a fixed number of relaxation sweeps; record the estimates after each."""
    dist = {v: INF for v in adj}
    dist[s] = 0
    history = []
    for _ in range(rounds):
        for u in adj:
            for v, w in adj[u]:
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
        history.append(dict(dist))
    return history

cyc = {'s': [('a', 1)], 'a': [('b', 2)], 'b': [('c', -4)], 'c': [('a', 1), ('t', 1)], 't': []}
print([h['t'] for h in sweeps(cyc, 's', 6)])
# [0, -1, -2, -3, -4, -5]

# An undirected edge of weight -1, stored both ways, is the 2-cycle u -> v -> u of weight -2.
und = {'s': [('u', 3)], 'u': [('v', -1)], 'v': [('u', -1)]}
print([h['v'] for h in sweeps(und, 's', 4)])
# [2, 0, -2, -4]`,
      walkthrough: [
        { lines: [3, 14], text: 'The same sweeps as listing 1, but capped at a fixed number, because without a cap they would run forever.' },
        { lines: [16, 18], text: 'Each sweep goes round the cycle a → b → c → a once more and lowers every estimate on and after it by the cycle weight, 1. There is no shortest path to t.' },
        { lines: [20, 23], text: 'One negative undirected edge is enough to make every distance in its component −∞.' },
      ],
      tests: [
        { input: 'sweeps({"s": [("a", -2)], "a": []}, "s", 3)[-1]', expected: "{'s': 0, 'a': -2}" },
        { input: 'sweeps(cyc, "s", 1)[0]["c"]', expected: '-1' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'relax one edge', worst: '$O(1)$', space: '$O(1)$', why: 'One addition, one comparison and at most two assignments.' },
      { operation: 'path reconstruction', worst: '$O(k)$ for $k$ edges', space: '$O(k)$', why: 'One parent step per edge; the parents form a tree, so the walk ends at $s$.' },
      { operation: 'BFS (unit weights)', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each vertex is queued once, each list scanned once ([Breadth-First Search](#bfs)).' },
      { operation: 'edge splitting + BFS', worst: '$O(V + Σ w)$', space: '$O(V + Σ w)$', why: 'The split graph has $V + Σ(w − 1)$ vertices and $Σ w$ edges.' },
      { operation: '0-1 BFS', worst: '$O(V + E)$', space: '$O(V + E)$', why: 'At most one push per successful relaxation ($≤ E + 1$), each $O(1)$ at either end of the deque; stale entries are skipped in $O(1)$.' },
      { operation: 'DAG relaxation', worst: '$O(V + E)$', space: '$O(V)$', why: 'Kahn\'s algorithm touches each vertex and edge once; then each vertex\'s out-edges are relaxed once.' },
      { operation: 'generic "relax until stable"', best: '$O(E)$ (a lucky edge order settles everything in the first sweep)', worst: '$O(V · E)$ with full sweeps; unbounded on a negative cycle', space: '$O(V)$', why: 'Full sweeps are Bellman–Ford: at most $V$ sweeps when no negative cycle is reachable ([Bellman-Ford](#bellman-ford)).' },
      { operation: 'brute force over simple paths', worst: 'exponential (up to $(V − 2)!$ paths)', space: '$O(V)$ recursion', why: 'A complete graph has a simple path through every ordered subset of the other vertices.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The linear-time special cases are also fast in practice: on a $1000 × 1000$ grid with 0/1 costs, 0-1 BFS took 2.98 s against 4.82 s for Dijkstra with a heap; on a random DAG with $V = 2000$, $E = 10⁴$, topological relaxation took 0.006 s against 5.75 s for Bellman–Ford with all $V − 1$ rounds. Recognising the special structure is usually worth more than optimising the general algorithm.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Relaxing the running example sweep by sweep', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on the running example. Vertices are swept in the order s, a, b, c, t, and each vertex\'s edges in list order. Give the estimates after each sweep.' }],
      steps: [
        { text: 'Start: s 0, everything else ∞.', state: A(['s:0', 'a:∞', 'b:∞', 'c:∞', 't:∞'], [0]) },
        { text: 'Sweep 1. From s: a = 4, b = 1. From a (4): c = 5, t = 10. From b (1): a = 3 (tense: 1 + 2 < 4, parent b); c: 1 + 5 = 6 is not below 5. From c (5): t = 8.', state: A(['s:0', 'a:3', 'b:1', 'c:5', 't:8'], [1, 3, 4]) },
        { text: 'Sweep 2. From a (now 3): c = 4 (parent a), t: 3 + 6 = 9 is not below 8. From c (4): t = 7 (parent c). Nothing else is tense.', state: A(['s:0', 'a:3', 'b:1', 'c:4', 't:7'], [3, 4]) },
        { text: 'Sweep 3 changes nothing: no edge is tense, so by Lemma 2 these are the distances. Parents: t ← c ← a ← b ← s.', state: RUN(['s', 'b', 'a', 'c', 't']) },
      ],
      takeaway: 'Relaxation order matters for speed (sweep 1 used a = 4 before it fell to 3), not for the final answer: once no edge is tense, the estimates are exact.',
    },
    {
      title: 'BFS against the truth, and the fix by splitting', level: 'easy',
      problem: [{ t: 'p', text: 'Graph: s → t (weight 4), s → a (1), a → b (1), b → t (1). Compare BFS\'s answer with the true distance, then check that edge splitting gets it right.' }],
      steps: [
        { text: 'BFS from s discovers t and a at once (one edge each) and settles t through the direct edge: cost 4.', state: G(['s', 'a', 'b', 't'], [['s', 't', 4], ['s', 'a', 1], ['a', 'b', 1], ['b', 't', 1]], ['s', 't']) },
        { text: 'The truth: s → a → b → t costs $1 + 1 + 1 = 3$. With the direct edge at weight 3, BFS would be right by luck; at weight 100 it would still answer through the direct edge. The path BFS picks does not depend on the weights at all, which is the whole problem.' },
        { text: 'Split s → t (4) into s → d₁ → d₂ → d₃ → t. Now the direct route has 4 unit edges and the other route 3, and BFS on the split graph finds t at distance 3.', state: G(['s', 'd1', 'd2', 'd3', 't', 'b', 'a'], [['s', 'd1'], ['d1', 'd2'], ['d2', 'd3'], ['d3', 't'], ['s', 'a'], ['a', 'b'], ['b', 't']], ['t']) },
        { text: 'Cost: 3 dummy vertices for one edge of weight 4. Total vertices $V + Σ(w − 1)$; fine for tiny weights only.' },
      ],
      takeaway: 'BFS ignores weights; a correct answer from BFS on a weighted graph is a coincidence. Splitting turns weights into edge counts, at a cost proportional to the total weight.',
    },
    {
      title: 'A DAG with negative edges', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 4 on the DAG of the figure (edges r→s 5, r→t 3, s→t 2, s→x 6, t→x 7, t→y 4, t→z 2, x→y −1, x→z 1, y→z −2) from s.' }],
      steps: [
        { text: 'Kahn\'s order: r, s, t, x, y, z. Start: s 0, everything else ∞.', state: A(['r:∞', 's:0', 't:∞', 'x:∞', 'y:∞', 'z:∞'], [1]) },
        { text: 'r: ∞, skip (nothing to relax from an unreached vertex). s (0): t = 2, x = 6.', state: A(['r:∞', 's:0', 't:2', 'x:6', 'y:∞', 'z:∞'], [2, 3]) },
        { text: 't (2): x: 2 + 7 = 9, not better; y = 6; z = 4.', state: A(['r:∞', 's:0', 't:2', 'x:6', 'y:6', 'z:4'], [4, 5]) },
        { text: 'x (6): y = 6 − 1 = 5 (better); z: 6 + 1 = 7, not better. y (5): z = 5 − 2 = 3. z: no out-edges.', state: A(['r:∞', 's:0', 't:2', 'x:6', 'y:5', 'z:3'], [4, 5]) },
        { text: 'Each vertex was final when processed: y\'s in-edges come from t and x, both earlier; z\'s from t, x and y, all earlier. The negative edges were relaxed after their tails were final, so they did no harm.' },
      ],
      takeaway: 'In topological order every vertex is final before it is used, so one pass suffices even with negative weights.',
    },
    {
      title: 'Where exactly is −∞?', level: 'hard',
      problem: [{ t: 'p', text: 'Graph: s → a (2), a → b (1), b → a (−3), b → c (4), s → d (1), d → c (5), c → e (1), f → a (1). Which vertices have $δ = −∞$, which are finite, and which are ∞?' }],
      steps: [
        { text: 'Find the cycles: a → b → a weighs $1 − 3 = −2$, a negative cycle. It is reachable from s (through s → a).', state: G(['s', 'a', 'b', 'c', 'e', 'd', 'f'], [['s', 'a', 2], ['a', 'b', 1], ['b', 'a', -3], ['b', 'c', 4], ['s', 'd', 1], ['d', 'c', 5], ['c', 'e', 1], ['f', 'a', 1]], ['a', 'b']) },
        { text: '−∞: every vertex reachable **from** the cycle: a, b, then c (through b → c) and e (through c). Each can be reached by a walk that goes round a, b as often as you like.' },
        { text: 'Finite: s (0) and d (1). Their paths from s never touch the cycle. Note that c is −∞ even though it also has a perfectly good path s → d → c of weight 6: one bad route is enough.' },
        { text: '∞: f, which cannot be reached from s at all. Its edge into the cycle is irrelevant, because direction matters: being able to reach the cycle is not the same as being reachable from it.' },
      ],
      takeaway: 'δ(v) = −∞ exactly when v is reachable from a negative cycle that is itself reachable from s. Bellman–Ford finds these vertices in its extra round.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Using BFS because "it finds shortest paths"', blocks: [
      { t: 'p', text: 'BFS minimises edges, not weight: s → t (5) against s → a → t (1 + 1) gives 5 instead of 2. Use BFS only when every edge has the same weight; for 0/1 use 0-1 BFS; otherwise Dijkstra or a DAG pass.' },
    ] },
    { kind: 'misconception', title: '"Negative weights make shortest paths undefined"', blocks: [
      { t: 'p', text: 'Only negative **cycles** do. With negative edges and no negative cycle, distances are well defined and DAG relaxation or Bellman–Ford finds them. What negative edges rule out is Dijkstra.' },
    ] },
    { kind: 'mistake', title: 'Treating an undirected negative edge as harmless', blocks: [
      { t: 'p', text: 'An undirected edge of weight $−w$ becomes two directed edges and a 2-cycle of weight $−2w$. Every vertex connected to it gets $δ = −∞$. If a problem has undirected edges with negative weights, it is not a standard shortest-path problem.' },
    ] },
    { kind: 'mistake', title: 'Initialising with 0 or a "large" number instead of infinity', blocks: [
      { t: 'p', text: 'Starting every `dist` at 0 makes no edge with a non-negative weight tense, so nothing is ever relaxed. Starting at a finite "large" value such as `10**9` breaks when real distances exceed it (`10**6` edges of weight `10**4`), and `big + w` for an unreached $u$ can look like a real path. `float(\'inf\')` is safe: `inf + w` is `inf`. With integer-only code, skip unreached vertices explicitly.' },
    ] },
    { kind: 'edge-case', title: 'Cases to test', blocks: [
      { t: 'list', items: [
        'Source equals target: distance 0, path of one vertex.',
        'Unreachable target: return the agreed sentinel (`-1`, `None`, `inf`) and make path reconstruction return `None`, not loop.',
        'Zero-weight edges and zero-weight cycles: strict `<` in relaxation keeps parents acyclic.',
        'Parallel edges with different weights: only the lightest matters, but every one must be relaxed (or pre-filtered).',
        'Self-loops: a non-negative one is harmless; a negative one is a negative cycle.',
        'Vertices with no edges at all must still appear in `adj`, or `adj[u]` raises `KeyError`.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying which algorithm and why', blocks: [
      { t: 'p', text: 'Name the weight structure before coding: "unit weights, so BFS", "weights 0 or 1, so 0-1 BFS in $O(V + E)$", "a DAG, so topological order even with negatives", "non-negative weights, so Dijkstra in $O(E log V)$". Reaching for Dijkstra on an unweighted grid costs a log factor and suggests you missed the structure; reaching for it with negative weights is wrong.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'shortest-path', note: 'The chapter\'s pattern: "cheapest / fastest / least risky route". Classify the weights first, then pick from the choice table.' },
    { pattern: 'bfs', note: 'Unit weights are the BFS special case; 0-1 BFS and edge splitting extend it to two costs and to tiny integer costs ([Breadth-First Search](#bfs)).' },
    { pattern: 'topological-sort', note: 'DAG shortest and longest paths (critical path, course scheduling with durations) relax in topological order ([Topological Sort](#topological-sort)).' },
    { pattern: 'matrix-traversal', note: 'Grids with per-cell costs (obstacles to remove, arrows to change) are implicit weighted graphs; 0/1 costs mean 0-1 BFS.' },
    { pattern: 'dp-1d', note: 'The Bellman equation on a DAG is a DP: "cheapest way to reach step $i$" over forward jumps is relaxation in index order ([1D DP](#dp-1d)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'shortest-paths-intro/cheapest-jumps', title: 'Cheapest jumps across stones', level: 'beginner', patterns: ['shortest-path', 'dp-1d'],
      statement: [{ t: 'p', text: 'Stones are numbered $0 … n − 1$ along a river. `jumps` is a list of triples `(i, j, cost)` with $i < j$: you may jump from stone $i$ to stone $j$, paying `cost`. A cost can be **negative** (someone pays you to take that jump). Return the cheapest total cost from stone 0 to stone $n − 1$, or `None` if stone $n − 1$ cannot be reached.' }],
      examples: [
        { input: 'n = 4, jumps = [(0, 1, 2), (1, 3, 2), (0, 2, 1), (2, 3, 5), (0, 3, 10)]', output: '4', explanation: '0 → 1 → 3 costs 2 + 2.' },
        { input: 'n = 3, jumps = [(0, 1, 5), (1, 2, -4), (0, 2, 2)]', output: '1', explanation: 'The negative jump makes 0 → 1 → 2 cheaper than the direct jump.' },
        { input: 'n = 3, jumps = [(1, 2, 1)]', output: 'None' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ len(jumps) ≤ 2 × 10⁵$', '$0 ≤ i < j < n$', '$−10⁴ ≤ cost ≤ 10⁴$'],
      hints: [
        'Every jump goes forward. Can a path ever come back to a stone it has passed?',
        'The graph is a DAG, and $0, 1, …, n − 1$ is already a topological order.',
        'Relax the out-jumps of each stone in index order. Negative costs are fine on a DAG.',
      ],
      bruteForce: {
        idea: 'Try every path from stone 0 recursively (no memoisation): the cost of the best path from $i$ is the minimum over jumps $i → j$ of the jump cost plus the best from $j$.',
        code: `def cheapest_jumps(n, jumps):
    out = [[] for _ in range(n)]
    for i, j, c in jumps:
        out[i].append((j, c))
    def best_from(i):                    # recomputed for every path: exponential
        if i == n - 1:
            return 0
        best = None
        for j, c in out[i]:
            rest = best_from(j)
            if rest is not None and (best is None or c + rest < best):
                best = c + rest
        return best
    return best_from(0)`,
        time: 'exponential: one call per path from stone 0 (up to $2^(n−2)$ paths when every forward jump exists)', space: '$O(n)$ recursion depth',
      },
      optimized: {
        idea: 'Relaxation in topological order; index order is topological because every jump goes forward.',
        code: `def cheapest_jumps(n, jumps):
    out = [[] for _ in range(n)]
    for i, j, c in jumps:
        out[i].append((j, c))
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    for i in range(n):                   # every jump into i comes from a smaller index
        if dist[i] == INF:
            continue
        for j, c in out[i]:
            if dist[i] + c < dist[j]:
                dist[j] = dist[i] + c
    return None if dist[n - 1] == INF else dist[n - 1]`,
        time: '$O(n + J)$ for $J$ jumps', space: '$O(n + J)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every jump goes from a smaller index to a larger one, so the graph has no cycle and $0, 1, …, n − 1$ lists every edge forward: a topological order. By the DAG relaxation theorem, when stone $i$ is processed all jumps into it have already been relaxed from final values, so `dist[i]` is the cheapest cost to $i$; in particular for $n − 1$. Negative costs cannot create a negative cycle, since there are no cycles. The brute force evaluates the Bellman equation for "cheapest from $i$" directly, which is correct but recomputes shared suffixes: memoising `best_from` would make it the same $O(n + J)$ algorithm, run backwards.' },
      ],
      tests: [
        { input: 'cheapest_jumps(4, [(0, 1, 2), (1, 3, 2), (0, 2, 1), (2, 3, 5), (0, 3, 10)])', expected: '4' },
        { input: 'cheapest_jumps(3, [(0, 1, 5), (1, 2, -4), (0, 2, 2)])', expected: '1' },
        { input: 'cheapest_jumps(3, [(1, 2, 1)])', expected: 'None' },
        { input: 'cheapest_jumps(1, [])', expected: '0' },
        { input: 'cheapest_jumps(5, [(0, 1, -1), (1, 2, -1), (2, 3, -1), (3, 4, -1), (0, 4, -3)])', expected: '-4' },
      ],
    },
    {
      id: 'shortest-paths-intro/small-weights', title: 'Distances with weights 1, 2 or 3', level: 'easy', patterns: ['shortest-path', 'bfs'],
      statement: [{ t: 'p', text: 'A directed graph has vertices $0 … n − 1$ and edges `(u, v, w)` with $w ∈ {1, 2, 3}$. Return a list with the distance from vertex 0 to every vertex, using $−1$ for unreachable vertices. Do it with BFS, without a priority queue.' }],
      examples: [
        { input: 'n = 4, edges = [(0, 1, 3), (0, 2, 1), (2, 1, 1), (1, 3, 2)]', output: '[0, 2, 1, 4]', explanation: '0 → 2 → 1 costs 2, cheaper than the direct 3.' },
        { input: 'n = 3, edges = [(1, 2, 1)]', output: '[0, -1, -1]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ len(edges) ≤ 2 × 10⁵$', '$w ∈ {1, 2, 3}$'],
      hints: [
        'BFS counts edges. Can you make an edge of weight 3 count as 3 edges?',
        'Insert $w − 1$ new vertices on each edge of weight $w$; give them indices from $n$ upwards.',
        'Run plain BFS from 0 on the new graph and return the first $n$ distances. The new graph has at most $n + 2E$ vertices.',
      ],
      bruteForce: {
        idea: 'The generic algorithm: sweep over all edges, relaxing, until a sweep changes nothing.',
        code: `def small_weight_distances(n, edges):
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    changed = True
    while changed:                       # at most n sweeps (Bellman-Ford)
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
    return [-1 if d == INF else d for d in dist]`,
        time: '$O(V · E)$', space: '$O(V)$',
      },
      optimized: {
        idea: 'Split every edge of weight $w$ into $w$ unit edges, then BFS.',
        code: `from collections import deque

def small_weight_distances(n, edges):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        prev = u
        for _ in range(w - 1):           # w - 1 dummy vertices on the chain
            adj.append([])
            mid = len(adj) - 1
            adj[prev].append(mid)
            prev = mid
        adj[prev].append(v)
    dist = [-1] * len(adj)
    dist[0] = 0
    q = deque([0])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist[:n]`,
        time: '$O(V + E)$ (at most $3E$ unit edges)', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each dummy vertex has exactly one in-edge and one out-edge, on its own chain, so any path in the split graph between original vertices is an original path with each weight-$w$ edge replaced by its $w$ unit edges: it has exactly as many edges as the original path weighs. So fewest edges in the split graph equals least weight in the original, and BFS computes fewest edges. The split graph has $n + Σ(w − 1) ≤ n + 2E$ vertices and $Σ w ≤ 3E$ edges, so BFS is $O(V + E)$. The brute force is correct by Lemma 2 and stops within $n$ sweeps by the Bellman–Ford bound.' },
      ],
      tests: [
        { input: 'small_weight_distances(4, [(0, 1, 3), (0, 2, 1), (2, 1, 1), (1, 3, 2)])', expected: '[0, 2, 1, 4]' },
        { input: 'small_weight_distances(3, [(1, 2, 1)])', expected: '[0, -1, -1]' },
        { input: 'small_weight_distances(1, [])', expected: '[0]' },
        { input: 'small_weight_distances(3, [(0, 1, 3), (0, 1, 1), (1, 2, 3), (0, 2, 3)])', expected: '[0, 1, 3]' },
      ],
    },
    {
      id: 'shortest-paths-intro/min-obstacles', title: 'Minimum obstacles to remove', level: 'medium', patterns: ['shortest-path', 'bfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'A grid holds 0 (empty) and 1 (obstacle). You start at the top-left cell and want to reach the bottom-right cell, moving up, down, left or right. You may remove obstacles. Return the minimum number of obstacles you must remove. The start and target cells are empty.' }],
      examples: [
        { input: '[[0, 1, 1], [1, 1, 0], [1, 1, 0]]', output: '2' },
        { input: '[[0, 1, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 1, 0]]', output: '0', explanation: 'A path around the obstacles exists.' },
      ],
      constraints: ['$1 ≤ R, C$ and $R · C ≤ 10⁵$', 'cells are 0 or 1', '`grid[0][0] == grid[R-1][C-1] == 0`'],
      hints: [
        'Model it as a graph: cells are vertices; what does moving into a cell cost?',
        'Entering an empty cell costs 0, entering an obstacle costs 1 (you remove it). Only two costs.',
        '0-1 BFS: weight-0 moves to the front of the deque, weight-1 moves to the back. Skip out-of-date entries.',
      ],
      bruteForce: {
        idea: 'The generic algorithm on the cell graph: sweep over every cell and its four moves, relaxing, until nothing changes.',
        code: `def minimum_obstacles(grid):
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[0][0] = 0
    changed = True
    while changed:
        changed = False
        for r in range(R):
            for c in range(C):
                if dist[r][c] == INF:
                    continue
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < R and 0 <= nc < C and dist[r][c] + grid[nr][nc] < dist[nr][nc]:
                        dist[nr][nc] = dist[r][c] + grid[nr][nc]
                        changed = True
    return dist[R - 1][C - 1]`,
        time: '$O((RC)²)$ worst case (up to $RC$ sweeps of $RC$ cells)', space: '$O(RC)$',
      },
      optimized: {
        idea: '0-1 BFS on the cells, the cost of a move being the value of the cell entered.',
        code: `from collections import deque

def minimum_obstacles(grid):
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[0][0] = 0
    dq = deque([(0, 0, 0)])                  # (distance, row, column)
    while dq:
        d, r, c = dq.popleft()
        if d > dist[r][c]:
            continue                         # out of date
        if (r, c) == (R - 1, C - 1):
            return d                         # popped = final
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                w = grid[nr][nc]
                if d + w < dist[nr][nc]:
                    dist[nr][nc] = d + w
                    if w == 0:
                        dq.appendleft((d, nr, nc))
                    else:
                        dq.append((d + 1, nr, nc))
    return dist[R - 1][C - 1]`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A route from start to target removes exactly the obstacles it enters, so its number of removals is the weight of the corresponding path when moving into a cell costs that cell\'s value. (A shortest path never enters a cell twice, so no obstacle is counted twice.) The minimum removals is therefore the weighted distance with weights in ${0, 1}$. 0-1 BFS pops cells in non-decreasing distance (the deque invariant), so the first non-stale pop of the target is final and can return at once. Each cell is pushed at most once per improvement, at most 4 per cell, so the work is $O(RC)$.' },
      ],
      tests: [
        { input: 'minimum_obstacles([[0, 1, 1], [1, 1, 0], [1, 1, 0]])', expected: '2' },
        { input: 'minimum_obstacles([[0, 1, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 1, 0]])', expected: '0' },
        { input: 'minimum_obstacles([[0]])', expected: '0' },
        { input: 'minimum_obstacles([[0, 1, 1, 1, 0]])', expected: '3' },
      ],
    },
    {
      id: 'shortest-paths-intro/verify-distances', title: 'Check claimed shortest distances in linear time', level: 'hard', patterns: ['shortest-path', 'bfs'],
      statement: [
        { t: 'p', text: 'A program claims to have computed shortest distances. You are given $n$, a list of directed edges `(u, v, w)` (weights may be **negative**; the graph is guaranteed to contain **no negative cycle**, but zero-weight cycles are allowed), a source `s`, and the claimed list `dist`, where `dist[v]` is a number or `None` for "unreachable". Return `True` if every claim is exactly right, else `False`.' },
        { t: 'p', text: 'Aim for $O(V + E)$, faster than recomputing the distances (negative edges would need Bellman–Ford, $O(V · E)$).' },
      ],
      examples: [
        { input: 'n = 3, edges = [(0, 1, 4), (0, 2, 1), (2, 1, 2)], s = 0, dist = [0, 3, 1]', output: 'True' },
        { input: 'same graph, dist = [0, 4, 1]', output: 'False', explanation: 'The edge 2 → 1 is tense: 1 + 2 < 4.' },
        { input: 'n = 3, edges = [(0, 1, 3), (1, 2, 0), (2, 1, 0)], s = 0, dist = [0, 2, 2]', output: 'False', explanation: 'No edge is tense and 1, 2 even have tight in-edges from each other, but 2 is not the weight of any path from 0; the truth is [0, 3, 3].' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ len(edges) ≤ 2 × 10⁵$', 'no negative cycle', 'weights and claims are integers or `None`'],
      hints: [
        'Lemma 2: if no edge is tense and the claims are not too low, they are exact. Which part can you check edge by edge?',
        '"Not tense" is an edge-by-edge test. But it cannot tell a claim that is too low from a correct one: you also need each finite claim to be the weight of a real path.',
        'Call an edge **tight** if `dist[u] + w == dist[v]`. A finite claim is a real path weight if $v$ can be reached from $s$ along tight edges. Check that with one BFS. Do not settle for "every vertex has a tight in-edge": a zero-weight cycle defeats it (third example).',
      ],
      bruteForce: {
        idea: 'Recompute the distances with Bellman–Ford ($V − 1$ sweeps of all edges) and compare.',
        code: `def verify_distances(n, edges, s, dist):
    INF = float('inf')
    d = [INF] * n
    d[s] = 0
    for _ in range(n - 1):                    # enough when there is no negative cycle
        for u, v, w in edges:
            if d[u] + w < d[v]:
                d[v] = d[u] + w
    return [None if x == INF else x for x in d] == list(dist)`,
        time: '$O(V · E)$', space: '$O(V)$',
      },
      optimized: {
        idea: 'Check $dist[s] = 0$, check that no edge is tense (and that no edge leads from a finite claim to `None`), then check that every finite claim is reached from $s$ along tight edges, and nothing else is.',
        code: `from collections import deque

def verify_distances(n, edges, s, dist):
    if dist[s] != 0:
        return False
    tight = [[] for _ in range(n)]
    for u, v, w in edges:
        if dist[u] is None:
            continue                          # no claim to test from an unreached vertex
        if dist[v] is None or dist[u] + w < dist[v]:
            return False                      # tense edge, or reachable v claimed unreachable
        if dist[u] + w == dist[v]:
            tight[u].append(v)
    seen = [False] * n                        # BFS from s along tight edges only
    seen[s] = True
    q = deque([s])
    while q:
        u = q.popleft()
        for v in tight[u]:
            if not seen[v]:
                seen[v] = True
                q.append(v)
    return all(seen[v] == (dist[v] is not None) for v in range(n))`,
        time: '$O(V + E)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**If it returns True, the claims are exact.** (1) Every finite claim was reached from $s$ by tight edges, so it equals the weight of a real path from $s$ (sum the equalities from `dist[s]` $= 0$); hence it is $≥ δ(v)$, and $v$ is reachable. (2) Every `None` vertex is truly unreachable: if one were reachable, the first `None` vertex on a path from $s$ would have a predecessor with a finite claim, and that edge returns False. (3) No edge is tense, so by Lemma 2\'s induction along a shortest path (all of whose vertices have finite claims, by (2)), every finite claim is $≤ δ(v)$. With (1), equality.' },
        { t: 'p', text: '**If the claims are exact, it returns True.** $δ(s) = 0$ (no negative cycle); the true distances satisfy the triangle inequality, so no edge is tense; no edge goes from a reachable to an unreachable vertex; and the last edge of every shortest path is tight, so the tight edges contain a shortest path to every reachable vertex. The tight-reachability step is essential: on the third example, the zero-weight cycle 1 ↔ 2 makes both claims "supported" by a tight in-edge, but neither is reached from 0 by tight edges.' },
      ],
      tests: [
        { input: 'verify_distances(3, [(0, 1, 4), (0, 2, 1), (2, 1, 2)], 0, [0, 3, 1])', expected: 'True' },
        { input: 'verify_distances(3, [(0, 1, 4), (0, 2, 1), (2, 1, 2)], 0, [0, 4, 1])', expected: 'False' },
        { input: 'verify_distances(3, [(0, 1, 3), (1, 2, 0), (2, 1, 0)], 0, [0, 2, 2])', expected: 'False' },
        { input: 'verify_distances(3, [(0, 1, 3), (1, 2, 0), (2, 1, 0)], 0, [0, 3, 3])', expected: 'True' },
        { input: 'verify_distances(3, [(1, 2, 0), (2, 1, 0)], 0, [0, 5, 5])', expected: 'False' },
        { input: 'verify_distances(3, [(1, 2, 0), (2, 1, 0)], 0, [0, None, None])', expected: 'True' },
        { input: 'verify_distances(2, [(0, 1, -5)], 0, [0, None])', expected: 'False' },
        { input: 'verify_distances(3, [(0, 1, 5), (1, 2, -7), (0, 2, 1)], 0, [0, 5, -2])', expected: 'True' },
      ],
    },
    {
      id: 'shortest-paths-intro/parallel-courses', title: 'Parallel courses with durations', level: 'interview', patterns: ['topological-sort', 'shortest-path'],
      statement: [{ t: 'p', text: 'There are $n$ courses, numbered $1 … n$. `relations` holds pairs `[prev, nxt]`: course `prev` must be completed before course `nxt` starts. `time[i]` is how many months course $i + 1$ takes. Any number of courses can run at once. Return the minimum number of months needed to complete all courses. The prerequisites form a DAG.' }],
      examples: [
        { input: 'n = 3, relations = [[1, 3], [2, 3]], time = [3, 2, 5]', output: '8', explanation: 'Courses 1 and 2 start at month 0; course 3 starts when both are done (month 3) and ends at 8.' },
        { input: 'n = 5, relations = [[1, 5], [2, 5], [3, 5], [3, 4], [4, 5]], time = [1, 2, 3, 4, 5]', output: '12', explanation: '3 → 4 → 5 takes 3 + 4 + 5.' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$0 ≤ len(relations) ≤ 5 × 10⁴$', '$1 ≤ time[i] ≤ 10⁴$', 'the relations form a DAG'],
      hints: [
        'When can a course finish at the earliest? It depends on when each prerequisite finishes.',
        '`finish[v] = time[v] + max(finish[u] for u a prerequisite of v)`, 0 if none. That is a longest path with weights on the vertices.',
        'Evaluate it in topological order (Kahn\'s algorithm), then take the maximum `finish` over all courses.',
      ],
      bruteForce: {
        idea: 'Evaluate the recurrence for every course by plain recursion, recomputing shared prerequisites every time.',
        code: `def minimum_time(n, relations, time):
    prereq = [[] for _ in range(n + 1)]
    for a, b in relations:
        prereq[b].append(a)
    def finish(v):                       # no memo: exponential on layered DAGs
        return time[v - 1] + max((finish(u) for u in prereq[v]), default=0)
    return max(finish(v) for v in range(1, n + 1))`,
        time: 'exponential in the worst case (one call per path into each course)', space: '$O(n)$ recursion depth',
      },
      optimized: {
        idea: 'Longest path in a DAG: Kahn\'s algorithm, relaxing `finish` with `max` as each course is removed.',
        code: `from collections import deque

def minimum_time(n, relations, time):
    out = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for a, b in relations:
        out[a].append(b)
        indeg[b] += 1
    start = [0] * (n + 1)                # earliest start = latest finish of a prerequisite
    q = deque(v for v in range(1, n + 1) if indeg[v] == 0)
    best = 0
    while q:
        u = q.popleft()
        done = start[u] + time[u - 1]    # final: every prerequisite of u was removed earlier
        best = max(best, done)
        for v in out[u]:
            start[v] = max(start[v], done)
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return best`,
        time: '$O(n + R)$ for $R$ relations', space: '$O(n + R)$',
      },
      whyItWorks: [
        { t: 'p', text: 'With unlimited parallelism, a course can start exactly when its last prerequisite finishes, and starting earlier is impossible. So the earliest finish satisfies `finish[v]` $=$ `time[v]` $+ max over prerequisites u of$ `finish[u]`: the weight of the heaviest chain of prerequisites ending at $v$, counting vertex weights. That is a longest path in a DAG. Kahn\'s algorithm removes a course only after all its prerequisites, so `start[u]` already holds the maximum over all of them when $u$ is removed: the DAG relaxation theorem with `max` in place of `min`. All courses are done when the last one finishes, hence the maximum. Each course and relation is handled once.' },
      ],
      tests: [
        { input: 'minimum_time(3, [[1, 3], [2, 3]], [3, 2, 5])', expected: '8' },
        { input: 'minimum_time(5, [[1, 5], [2, 5], [3, 5], [3, 4], [4, 5]], [1, 2, 3, 4, 5])', expected: '12' },
        { input: 'minimum_time(1, [], [7])', expected: '7' },
        { input: 'minimum_time(4, [[1, 2], [2, 3], [1, 4]], [1, 1, 1, 10])', expected: '11' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-relax', prompt: [{ t: 'p', text: '`dist[u] = 5`, `dist[v] = 9`, and the edge $u → v$ has weight 3. What does relaxing it do?' }], options: [
        { text: 'Sets `dist[v]` to 8 and `parent[v]` to $u$', correct: true, why: '$5 + 3 = 8 < 9$, so the edge is tense and relaxation improves $v$.' },
        { text: 'Nothing, because 9 is already finite', correct: false, why: 'Finite estimates can still be too high; relaxation lowers them whenever a better route appears.' },
        { text: 'Sets `dist[u]` to 6', correct: false, why: 'Relaxing $u → v$ only changes the head $v$.' },
        { text: 'Sets `dist[v]` to 3', correct: false, why: 'The route through $u$ costs `dist[u]` plus the weight, not the weight alone.' },
      ] },
      { type: 'truefalse', id: 'kc-substructure', prompt: [{ t: 'p', text: 'If s → a → b → t is a shortest path from s to t, then a → b → t is a shortest path from a to t.' }], answer: true, why: 'Cut and paste: a cheaper a ⇝ t path could replace the suffix and make the whole path cheaper, a contradiction.' },
      { type: 'truefalse', id: 'kc-neg-edge', prompt: [{ t: 'p', text: 'A directed graph with a negative edge but no negative cycle has well-defined shortest-path distances.' }], answer: true, why: 'Only a negative cycle makes distances −∞. DAG relaxation or Bellman–Ford computes them; Dijkstra may not.' },
      { type: 'short', id: 'kc-bfs', prompt: [{ t: 'p', text: 'Edges s → t (weight 9), s → a (2), a → t (2). BFS from s reports the cost of the path it finds to t. What number does it report?' }], accept: ['9', 'nine'], why: 'BFS discovers t directly from s (one edge), so it reports 9. The true distance is 4.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-choose', prompt: [{ t: 'p', text: 'A build system has 10⁵ tasks; some must finish before others start (no cycles). Each dependency edge carries a delay that can be negative (a task may start early). You need the earliest start of every task relative to task 0. Which algorithm?' }], options: [
        { text: 'Relaxation in topological order, $O(V + E)$', correct: true, why: 'It is a DAG, so negative weights are harmless and one pass in topological order is exact.' },
        { text: 'Dijkstra', correct: false, why: 'Negative weights break Dijkstra\'s "closest is final" argument.' },
        { text: 'Bellman–Ford', correct: false, why: 'Correct, but $O(V · E)$ when an $O(V + E)$ method exists for DAGs.' },
        { text: 'BFS', correct: false, why: 'BFS ignores weights entirely.' },
      ] },
      { type: 'mcq', id: 'mcq-undirected', prompt: [{ t: 'p', text: 'An undirected connected graph has one edge of weight −1 and all others positive. What is δ(s, v) for a vertex v?' }], options: [
        { text: '−∞, for every vertex', correct: true, why: 'The negative edge, traversed back and forth, is a negative cycle reachable from everywhere in the component.' },
        { text: 'Finite; Bellman–Ford computes it', correct: false, why: 'Bellman–Ford would detect the 2-cycle u → v → u of weight −2 and report a negative cycle.' },
        { text: 'Finite only for the two endpoints of the edge', correct: false, why: 'The endpoints are on the negative cycle; everything connected to them is −∞ too.' },
        { text: '−1 at most', correct: false, why: 'Each extra round trip over the edge subtracts 2 more.' },
      ] },
      { type: 'mcq', id: 'mcq-lemma2', prompt: [{ t: 'p', text: 'A program\'s estimates satisfy `dist[s] = 0` and have no tense edge (no negative cycle exists). What else must you know to conclude they are the true distances?' }], options: [
        { text: 'That each estimate is the weight of a real path (never too low)', correct: true, why: 'Lemma 2 gives `dist` ≤ δ from "no tense edge"; Lemma 1 (real path weights) gives ≥. On the single edge s → a of weight 5, the claims s 0, a −3 leave no edge tense, yet δ(a) = 5.' },
        { text: 'Nothing more', correct: false, why: 'Estimates that are too low can also leave no edge tense: s → a of weight 5 with claims s 0, a −3.' },
        { text: 'That the graph is a DAG', correct: false, why: 'Lemma 2 holds on any graph without a negative cycle.' },
        { text: 'That all weights are non-negative', correct: false, why: 'The lemma allows negative edges.' },
      ] },
      { type: 'complexity', id: 'cx-split', prompt: [{ t: 'p', text: 'Edge splitting turns a graph with $V$ vertices and $E$ edges of integer weights between 1 and $W$ into an unweighted graph for BFS. The worst-case running time is:' }], options: [
        { text: '$O(V + E · W)$', correct: true, why: 'Up to $W − 1$ dummies and $W$ unit edges per original edge.' },
        { text: '$O(V + E)$', correct: false, why: 'Only true when $W$ is a constant.' },
        { text: '$O((V + E) log W)$', correct: false, why: 'Splitting is linear in the weights, not logarithmic.' },
        { text: '$O(V · W)$', correct: false, why: 'The dummies are created per edge, not per vertex.' },
      ] },
      { type: 'trace', id: 'trace-sweep', prompt: [{ t: 'p', text: 'What does this print?' }], code: `INF = float('inf')
edges = [('b', 'c', 1), ('a', 'b', 1), ('s', 'a', 1)]
dist = {'s': 0, 'a': INF, 'b': INF, 'c': INF}
sweeps = 0
changed = True
while changed:
    changed = False
    sweeps += 1
    for u, v, w in edges:
        if dist[u] + w < dist[v]:
            dist[v] = dist[u] + w
            changed = True
print(sweeps, dist['c'])`, answer: '4 3', why: 'The edges are listed backwards along the path, so each sweep extends the known prefix by one edge: sweep 1 sets a, sweep 2 b, sweep 3 c, and sweep 4 changes nothing. Edge order decides how many sweeps the generic algorithm needs.' },
    ],
    conceptual: [
      { id: 'con-lemma2', question: 'Prove that if no negative cycle is reachable from $s$, `dist[s] = 0`, every `dist[v]` is ∞ or the weight of a real walk from $s$, and no edge is tense, then `dist[v] = δ(v)` for all $v$. Point out where optimal substructure is used.',
        modelAnswer: [
          { t: 'p', text: 'Real walk weights are never below the minimum, so `dist[v]` $≥ δ(v)$. For the other direction take a reachable $v$ and a shortest path $s = v₀, …, vₖ = v$ (one exists and can be taken simple, since there is no negative cycle). Induct on $i$: `dist[v₀]` $= 0 = δ(s)$. If `dist[vᵢ₋₁]` $≤ δ(vᵢ₋₁)$, then since the edge is not tense, `dist[vᵢ]` $≤$ `dist[vᵢ₋₁]` $+ w(vᵢ₋₁, vᵢ) ≤ δ(vᵢ₋₁) + w(vᵢ₋₁, vᵢ)$. Optimal substructure says the prefix $v₀ … vᵢ₋₁$ is a shortest path to $vᵢ₋₁$, so $δ(vᵢ₋₁) + w = w(v₀ … vᵢ) = δ(vᵢ)$. Hence `dist[v]` $≤ δ(v)$ and equality holds. Unreachable vertices have no finite walk, so they stay at ∞ $= δ$.' },
        ],
        rubric: ['Lower bound from real walk weights.', 'Induction along a shortest path.', 'Uses "not tense" at each edge.', 'Uses optimal substructure for δ(vᵢ₋₁) + w = δ(vᵢ).', 'Handles unreachable vertices.'] },
      { id: 'con-longest', question: 'Shortest paths have optimal substructure. Explain why longest simple paths do not, with a concrete graph, and why longest paths in a DAG are nevertheless easy.',
        modelAnswer: [{ t: 'p', text: 'On the 4-cycle q – r – t – s – q with unit weights, a longest simple path from q to t is q, r, t, but its piece from q to r (one edge) is not a longest simple path from q to r, which is q, s, t, r with three edges. Cut and paste fails because the longer q ⇝ r piece passes through t, so pasting it in would repeat a vertex: the subproblems share vertices and interfere. For shortest paths the pasted piece might also repeat vertices, but that only produces a walk at least as cheap, and with no negative cycle a cheaper walk contains a cheaper simple path, so the argument survives. In a DAG every path is simple (a repeated vertex would need a cycle), so there is no interference: longest path is shortest path with negated weights, solved by one pass in topological order.' }],
        rubric: ['Concrete counterexample.', 'Explains the vertex-reuse interference.', 'Why shortest paths survive (walks vs simple paths).', 'DAG: all paths simple; negate or relax with max.'] },
      { id: 'con-choose', question: 'For each graph, choose an algorithm and justify it in one sentence: (a) a grid where moving into a cell costs 0 or 1; (b) a road network with travel times; (c) a dependency DAG with possibly negative delays; (d) currency exchange rates where you must detect a profitable cycle.',
        modelAnswer: [{ t: 'p', text: '(a) 0-1 BFS: only two costs, so a deque keeps the frontier sorted, $O(V + E)$. (b) Dijkstra with a heap: weights are non-negative, so the closest unsettled vertex is final, $O((V + E) log V)$. (c) Relaxation in topological order: no cycles, so negative weights are harmless and one pass is exact, $O(V + E)$. (d) Bellman–Ford on weights $−log(rate)$: a profitable cycle is a negative cycle, which an extra round of relaxation detects, $O(V · E)$.' }],
        rubric: ['0-1 BFS with reason.', 'Dijkstra with the non-negativity reason.', 'DAG relaxation with the no-cycle reason.', 'Bellman–Ford on −log weights.'] },
    ],
    codingExercises: [
      { id: 'ex-path', prompt: [{ t: 'p', text: 'Write `path_to(parent, s, t)`: `parent` is a dict mapping each vertex to the vertex before it on a shortest path (`None` for the source and for unreached vertices). Return the list of vertices from `s` to `t`, or `[]` if `t` was not reached.' }],
        starterCode: `def path_to(parent, s, t):
    # your code here
    pass`,
        solution: `def path_to(parent, s, t):
    path = [t]
    while path[-1] != s:
        p = parent.get(path[-1])
        if p is None:
            return []
        path.append(p)
    return path[::-1]`,
        tests: [
          { input: 'path_to({"s": None, "a": "s", "b": "a"}, "s", "b")', expected: "['s', 'a', 'b']" },
          { input: 'path_to({"s": None, "a": "s", "b": None}, "s", "b")', expected: '[]' },
          { input: 'path_to({"s": None}, "s", "s")', expected: "['s']" },
          { input: 'path_to({0: None, 1: 2, 2: 0}, 0, 1)', expected: '[0, 2, 1]' },
        ] },
      { id: 'ex-dag-longest', prompt: [{ t: 'p', text: 'Write `dag_longest_from(n, edges, s)`: vertices $0 … n − 1$, directed edges `(u, v, w)` forming a DAG (weights may be negative). Return a list with the weight of the **longest** path from `s` to each vertex, `None` where there is no path.' }],
        starterCode: `def dag_longest_from(n, edges, s):
    # your code here
    pass`,
        solution: `from collections import deque

def dag_longest_from(n, edges, s):
    out = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v, w in edges:
        out[u].append((v, w))
        indeg[v] += 1
    q = deque(v for v in range(n) if indeg[v] == 0)
    best = [None] * n
    best[s] = 0
    while q:
        u = q.popleft()
        for v, w in out[u]:
            if best[u] is not None and (best[v] is None or best[u] + w > best[v]):
                best[v] = best[u] + w
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return best`,
        tests: [
          { input: 'dag_longest_from(4, [(0, 1, 1), (0, 2, 4), (1, 2, 5), (2, 3, -1)], 0)', expected: '[0, 1, 6, 5]' },
          { input: 'dag_longest_from(3, [(1, 2, 3)], 0)', expected: '[0, None, None]' },
          { input: 'dag_longest_from(3, [(0, 1, -2), (1, 2, -2), (0, 2, -5)], 0)', expected: '[0, -2, -4]' },
          { input: 'dag_longest_from(1, [], 0)', expected: '[0]' },
        ] },
      { id: 'ex-to-target', prompt: [{ t: 'p', text: 'Write `dist_to_target(n, edges, t)`: directed edges `(u, v, w)` with $w ∈ {0, 1}$ on vertices $0 … n − 1$. Return a list `d` where `d[v]` is the cheapest cost of a path **from** $v$ **to** $t$, or $−1$ if $t$ cannot be reached from $v$. Use one 0-1 BFS (hint: reverse the edges).' }],
        starterCode: `def dist_to_target(n, edges, t):
    # your code here
    pass`,
        solution: `from collections import deque

def dist_to_target(n, edges, t):
    rev = [[] for _ in range(n)]
    for u, v, w in edges:
        rev[v].append((u, w))           # a path v ... -> t read backwards
    INF = float('inf')
    dist = [INF] * n
    dist[t] = 0
    dq = deque([(0, t)])
    while dq:
        d, u = dq.popleft()
        if d > dist[u]:
            continue
        for v, w in rev[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                if w == 0:
                    dq.appendleft((d, v))
                else:
                    dq.append((d + 1, v))
    return [-1 if x == INF else x for x in dist]`,
        tests: [
          { input: 'dist_to_target(4, [(0, 1, 1), (1, 3, 0), (2, 3, 1), (0, 2, 0)], 3)', expected: '[1, 0, 1, 0]' },
          { input: 'dist_to_target(3, [(0, 1, 0)], 2)', expected: '[-1, -1, 0]' },
          { input: 'dist_to_target(3, [(2, 1, 1), (1, 0, 1), (2, 0, 1)], 0)', expected: '[0, 1, 1]' },
        ] },
    ],
    masteryChallenge: {
      id: 'shortest-paths-intro/min-reversals', title: 'Fewest edge reversals to make a path', level: 'hard', patterns: ['shortest-path', 'bfs'],
      statement: [
        { t: 'p', text: 'A directed graph has vertices $0 … n − 1$ and a list of edges `(u, v)`. You may **reverse** any edges (turn $u → v$ into $v → u$). Return the minimum number of edges you must reverse so that there is a directed path from vertex 0 to vertex $n − 1$, or $−1$ if no set of reversals achieves it.' },
      ],
      examples: [
        { input: 'n = 4, edges = [(0, 1), (2, 1), (2, 3)]', output: '1', explanation: 'Reverse 2 → 1 to get 0 → 1 → 2 → 3.' },
        { input: 'n = 3, edges = [(1, 0), (2, 1)]', output: '2' },
        { input: 'n = 3, edges = [(0, 1)]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ len(edges) ≤ 2 × 10⁵$', 'self-loops and repeated edges may appear'],
      hints: [
        'Think of each edge as usable in both directions, at different prices.',
        'Following an edge forwards is free; following it backwards costs one reversal. Build a graph with both: $u → v$ weight 0 and $v → u$ weight 1.',
        'The answer is the weighted distance from 0 to $n − 1$ in that graph: 0-1 BFS. Then argue that a cheapest path never needs to use the same edge both ways.',
      ],
      bruteForce: {
        idea: 'Try reversal sets in increasing size; for each, check reachability with BFS (tiny inputs only).',
        code: `from collections import deque
from itertools import combinations

def min_reversals(n, edges):
    def reaches(es):
        adj = [[] for _ in range(n)]
        for u, v in es:
            adj[u].append(v)
        seen = {0}
        q = deque([0])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    q.append(v)
        return n - 1 in seen
    m = len(edges)
    for k in range(m + 1):
        for flip in combinations(range(m), k):
            chosen = set(flip)
            es = [(v, u) if i in chosen else (u, v) for i, (u, v) in enumerate(edges)]
            if reaches(es):
                return k
    return -1`,
        time: '$O(2^m · (n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Add each edge forwards at weight 0 and backwards at weight 1; 0-1 BFS from 0.',
        code: `from collections import deque

def min_reversals(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append((v, 0))            # use the edge as it is
        adj[v].append((u, 1))            # use it reversed: one reversal
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    dq = deque([(0, 0)])
    while dq:
        d, u = dq.popleft()
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                if w == 0:
                    dq.appendleft((d, v))
                else:
                    dq.append((d + 1, v))
    return -1 if dist[n - 1] == INF else dist[n - 1]`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reversals give cheap paths.** If reversing a set $F$ of $k$ edges creates a directed path $P$ from 0 to $n − 1$, then $P$ in the doubled graph uses forward copies (weight 0) of unreversed edges and backward copies (weight 1) of edges in $F$, so it costs at most $k$. **Cheap paths give reversals.** Take a cheapest path in the doubled graph; it can be taken simple (weights are non-negative, so removing a cycle never costs more). A simple path cannot use both copies of one edge $\{u, v\}$, since that would visit $u$ or $v$ twice. Reverse exactly the edges whose backward copy it uses: every edge of the path is then a forward edge of the modified graph, so the path exists, with as many reversals as its cost. Hence the minimum number of reversals equals the 0-1 distance.' },
        { t: 'p', text: '**Unreachable.** If 0 and $n − 1$ are in different components of the underlying undirected graph, no reversals help, and the doubled graph has no path either: $−1$. **Cost:** $2m$ edges in the doubled graph, 0-1 BFS is $O(n + m)$. The brute force tries all $2^m$ reversal sets and is only for checking.' },
      ],
      tests: [
        { input: 'min_reversals(4, [(0, 1), (2, 1), (2, 3)])', expected: '1' },
        { input: 'min_reversals(3, [(1, 0), (2, 1)])', expected: '2' },
        { input: 'min_reversals(3, [(0, 1)])', expected: '-1' },
        { input: 'min_reversals(1, [])', expected: '0' },
        { input: 'min_reversals(5, [(1, 0), (1, 2), (3, 2), (3, 4), (0, 4)])', expected: '0' },
        { input: 'min_reversals(4, [(1, 0), (1, 2), (3, 2), (0, 0)])', expected: '2' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Distance:** $δ(v)$ = least weight of a path from $s$; $∞$ if unreachable, $−∞$ if a negative cycle reachable from $s$ reaches $v$. Variants: single-source, single-pair, single-destination (reverse the edges), all-pairs.',
      '**Relaxation:** if `dist[u] + w < dist[v]`, lower `dist[v]` and set `parent[v] = u`. Estimates are always real walk weights, so never too low (Lemma 1).',
      '**No tense edge ⇒ exact** (Lemma 2, needs no negative cycle). The true distances satisfy the triangle inequality $δ(v) ≤ δ(u) + w(u, v)$. Algorithms differ only in the order of relaxations.',
      '**Optimal substructure:** subpaths of shortest paths are shortest (cut and paste). Hence the Bellman equation, one parent per vertex (a shortest-path tree), and simple paths of $≤ V − 1$ edges. Longest simple paths lack it.',
      '**BFS fails on weights** (s→t 5 vs s→a→t 1 + 1). Linear-time special cases: edge splitting $O(V + Σ w)$, 0-1 BFS $O(V + E)$ (front for 0, back for 1, skip stale entries), DAG relaxation in topological order $O(V + E)$ with any weights; negate for longest paths.',
      '**Negative edges** are fine for DAG relaxation and Bellman–Ford, fatal for Dijkstra. **Negative cycles** make distances −∞; detect them, do not route around them. An undirected negative edge is a negative cycle.',
      '**Choose by the weights:** unit → BFS; 0/1 → 0-1 BFS; DAG → topological order; non-negative → Dijkstra; negative or "≤ k edges" → Bellman–Ford; all pairs → Floyd–Warshall or Dijkstra from each vertex.',
    ],
    complexity: [
      { operation: 'BFS / 0-1 BFS', worst: '$O(V + E)$', space: '$O(V)$ / $O(V + E)$', why: 'One pass; at most $E + 1$ deque pushes for 0-1 BFS.' },
      { operation: 'edge splitting + BFS', worst: '$O(V + Σ w)$', space: '$O(V + Σ w)$', why: '$Σ w$ unit edges.' },
      { operation: 'DAG relaxation', worst: '$O(V + E)$', space: '$O(V)$', why: 'Topological sort, then each edge relaxed once.' },
      { operation: 'Dijkstra / Bellman–Ford / Floyd–Warshall', worst: '$O((V + E) log V)$ / $O(V · E)$ / $O(V³)$', space: '$O(V)$ / $O(V)$ / $O(V²)$', why: 'Next chapters; Floyd–Warshall in Part V.' },
    ],
    templates: [
      { id: 'tpl-relax', title: 'Relaxation and path reconstruction', code: `INF = float('inf')

def relax(dist, parent, u, v, w):
    if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        parent[v] = u
        return True
    return False

def path_to(parent, s, t):
    path = [t]
    while path[-1] != s:
        p = parent[path[-1]]
        if p is None:
            return None
        path.append(p)
    return path[::-1]` },
      { id: 'tpl-01', title: '0-1 BFS with lazy deletion', code: `from collections import deque

def zero_one_bfs(adj, s):
    dist = {v: float('inf') for v in adj}
    dist[s] = 0
    dq = deque([(0, s)])
    while dq:
        d, u = dq.popleft()
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                if w == 0:
                    dq.appendleft((d, v))
                else:
                    dq.append((d + 1, v))
    return dist` },
      { id: 'tpl-dag', title: 'DAG shortest paths (Kahn order)', code: `from collections import deque

def dag_shortest(adj, s):
    indeg = {u: 0 for u in adj}
    for u in adj:
        for v, _ in adj[u]:
            indeg[v] += 1
    q = deque(u for u in adj if indeg[u] == 0)
    dist = {v: float('inf') for v in adj}
    dist[s] = 0
    while q:
        u = q.popleft()
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return dist` },
    ],
  },

  flashcards: [
    { id: 'fc-delta', front: 'What are δ(v) = ∞ and δ(v) = −∞?', back: '∞: no path from s. −∞: some path from s to v can pass through a negative cycle.' },
    { id: 'fc-relax', front: 'Relaxation of u → v (weight w)?', back: 'If `dist[u] + w < dist[v]`: `dist[v] = dist[u] + w`, `parent[v] = u`.' },
    { id: 'fc-tense', front: 'When are estimates exact?', back: 'When `dist[s] = 0`, every estimate is a real walk weight, and no edge is tense (no negative cycle reachable).' },
    { id: 'fc-triangle', front: 'Triangle inequality for distances?', back: '$δ(v) ≤ δ(u) + w(u, v)$ for every edge: the true distances leave no edge tense.' },
    { id: 'fc-sub', front: 'Optimal substructure of shortest paths?', back: 'Every subpath of a shortest path is a shortest path (cut and paste). Fails for longest simple paths.' },
    { id: 'fc-bfs', front: 'Why does BFS fail with weights?', back: 'It orders by edge count: s→t (5) beats s→a→t (1 + 1) in BFS, though 2 < 5.' },
    { id: 'fc-01', front: '0-1 BFS?', back: 'Deque: relax, push weight-0 to the front and weight-1 to the back, skip entries with d > dist[u]. $O(V + E)$.' },
    { id: 'fc-dag', front: 'Shortest paths in a DAG?', back: 'Relax each vertex\'s out-edges in topological order: $O(V + E)$, negative weights allowed. Negate for longest paths.' },
    { id: 'fc-negcycle', front: 'Negative edge vs negative cycle?', back: 'Negative edges: distances still defined (no Dijkstra). Negative cycle: distances −∞ for everything reachable from it.' },
    { id: 'fc-undirected', front: 'Undirected edge of weight −1?', back: 'A 2-cycle of weight −2: every vertex connected to it has δ = −∞.' },
    { id: 'fc-choose', front: 'Pick the algorithm by weights', back: 'Unit: BFS. 0/1: 0-1 BFS. DAG: topological order. ≥ 0: Dijkstra. Negative: Bellman–Ford. All pairs: Floyd–Warshall.' },
  ],
};
