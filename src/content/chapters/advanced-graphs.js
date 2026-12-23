// Chapter 63 · Advanced Graph Problems [Advanced]. Data only (schema v1).
// Builds on BFS/DFS (51–52), Topological Sort (54), Union-Find (55), Bipartite (56: Kuhn's matching,
// Berge, König, Hall) and Dijkstra (58: state-space Dijkstra, A* as reduced weights). This chapter:
// state-space search over bitmasks, A* admissibility vs consistency (with the closed-set
// counterexample), multi-criteria paths (lexicographic, Pareto labels, constrained), Euler paths and
// circuits (degree conditions with proof, Hierholzer), maximum flow (Ford–Fulkerson, Edmonds–Karp
// O(VE²) justified), the max-flow min-cut theorem, bipartite matching via flow, Hopcroft–Karp and
// Hungarian statements, and what interviews actually ask. Notation: V vertices, E edges (as 51–53, 57–59).
// Measured numbers: CPython 3.13.5.

const G = (nodes, edges, highlight = [], directed = true) => ({ kind: 'graph', nodes, edges, directed, highlight });

// Flow running example: s → a 3, s → b 3, a → b 2, a → t 1, b → t 4. Max flow 5, min cut {s, a, b}.
const NET_NODES = ['s', 'a', 't', 'b'];
const NET_EDGES = [['s', 'a', 3], ['s', 'b', 3], ['a', 'b', 2], ['a', 't', 1], ['b', 't', 4]];
const NET = (highlight = []) => G(NET_NODES, NET_EDGES, highlight);

// A* counterexample: admissible, inconsistent heuristic.
const AST_NODES = ['s', 'a', 'b', 't'];
const AST_EDGES = [['s', 'a', 1], ['s', 'b', 3], ['a', 'b', 1], ['b', 't', 3]];

// "Haus vom Nikolaus": draw without lifting the pen (two odd vertices, 0 and 1).
const HOUSE_NODES = ['0', '1', '2', '3', '4'];
const HOUSE_EDGES = [['0', '1'], ['1', '2'], ['2', '3'], ['3', '0'], ['0', '2'], ['1', '3'], ['2', '4'], ['3', '4']];

// Diamond for the bad Ford–Fulkerson run (C = 100 on the outer edges).
const DIAMOND = G(['s', 'a', 't', 'b'], [['s', 'a', 100], ['s', 'b', 100], ['a', 'b', 1], ['a', 't', 100], ['b', 't', 100]]);

export default {
  schemaVersion: 1,
  id: 'advanced-graphs',

  // A — objectives
  objectives: [
    'Model a problem as **search over states** (vertex plus extra information such as a bitmask of visited vertices), count the states before coding, and run BFS or Dijkstra on the implicit graph.',
    'State the difference between an **admissible** and a **consistent** A* heuristic, prove consistent ⇒ admissible, and show with a counterexample that an admissible but inconsistent heuristic breaks A* with a closed set.',
    'Handle **multi-criteria** paths: lexicographic costs as tuples in Dijkstra, Pareto-optimal labels, and why "cheapest path within a time limit" is harder than either criterion alone.',
    'Decide whether an **Euler path or circuit** exists from degrees and connectivity (with proof), and build one in $O(E)$ with **Hierholzer\'s algorithm**, including the lexicographically smallest itinerary.',
    'Compute a **maximum flow** with Ford–Fulkerson and Edmonds–Karp, justify Edmonds–Karp\'s $O(V E²)$ bound, prove the **max-flow min-cut theorem**, read a minimum cut off the residual graph, and solve **bipartite matching** as a flow (Hopcroft–Karp and the Hungarian algorithm as statements).',
    'Know **what interviews actually ask** from this material, and which parts are background you should recognise rather than implement under time pressure.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dijkstra': 'Dijkstra with `heapq` and lazy deletion, its settled-set invariant (needs non-negative, order-preserving path costs), **state-space Dijkstra** (vertex = (node, extra)), and **A* as Dijkstra on reduced weights** $w − h(u) + h(v)$ for a consistent $h$. This chapter adds admissibility, the inconsistent case and multi-criteria costs. **Notation:** $V$ vertices and $E$ edges, as in [BFS](#bfs) and [Dijkstra](#dijkstra); a flow network has a capacity $c(u, v) ≥ 0$ on each directed edge.',
    'topological-sort': 'DFS finishing order and the fact that post-order output reversed gives a valid order: Hierholzer\'s algorithm also outputs vertices when they finish and reverses at the end.',
    'union-find': 'Connectivity checks in near-linear time: an Euler path needs all edges in one component, and union-find over the edge endpoints answers that in one pass.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'In 1736 the citizens of Königsberg asked whether a walk could cross each of the city\'s seven bridges exactly once. Euler answered no without trying a single route: every land mass touched an odd number of bridges, and a walk that enters and leaves a place uses its bridges in pairs. That argument, counting degrees instead of searching paths, founded graph theory. Two centuries later, planners in the Cold War asked how much freight a rail network could carry and which links to cut to stop it; the answer, that the maximum flow equals the minimum cut, is one of the most useful theorems in optimisation.' },
    { t: 'p', text: 'This chapter collects these classic advanced problems: searching huge implicit state spaces, guiding Dijkstra towards a target (A*), trading off two costs, tracing every edge once (Euler), and pushing flow through a network (max flow, min cut, matching). Some are interview staples (state-space BFS, Euler itineraries); others are background that every strong engineer recognises (flows), and the last section says honestly which is which.' },
    { t: 'predict', prompt: 'The "house" figure has vertices 0–4 and edges 0–1, 1–2, 2–3, 3–0, 0–2, 1–3, 2–4, 3–4. Degrees: 3, 3, 4, 4, 2. Can it be drawn in one stroke without lifting the pen or retracing an edge? Answer yes or no.', accept: ['yes', 'Yes', 'YES'], placeholder: 'yes / no', explain: '**Yes.** It is connected and has exactly two odd-degree vertices (0 and 1), so an Euler path exists, starting at one of them and ending at the other: for example 0, 1, 2, 3, 0, 2, 4, 3, 1.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'state-space', title: 'State-space search: when the vertex is not enough', label: 'advanced',
      blocks: [
        { t: 'p', text: '[BFS](#bfs) and [Dijkstra](#dijkstra) already searched implicit graphs (grid cells, lock combinations, (vertex, coupons)). The general recipe: a **state** is everything the future depends on; a **move** is an edge between states; the answer is a shortest path in the state graph. The skill is choosing the state, and the discipline is **counting the states before coding**, because that count is the running time.' },
        { t: 'p', text: '**Visiting every vertex.** "Shortest walk that visits every vertex of an unweighted graph (revisits allowed)" cannot be solved on vertices alone: whether you are done depends on which vertices were seen. The state is `(current vertex, set of visited vertices)`, the set stored as a bitmask ([Bit Manipulation](#bit-manipulation)). There are $V · 2^V$ states; from each, one move per neighbour. Multi-source BFS from every `(v, {v})` at distance 0 gives the answer at the first state whose mask is full (listing 1). For $V = 12$ that is 49,152 states: fine. For $V = 30$ it is $3 × 10¹⁰$: hopeless. The same structure (vertex + subset) is the travelling-salesman DP of [Bitmask DP](#bitmask-dp).' },
        { t: 'list', items: [
          '**Keys and doors** (collect all keys in a grid): state = (cell, keys held as a bitmask), BFS.',
          '**Grid with $k$ obstacle removals**: state = (cell, removals used), BFS; $R · C · (k + 1)$ states.',
          '**Puzzles** (sliding tiles, lights out): state = the whole board encoded as a string or integer; BFS from the start (or from both ends, [Advanced]).',
          '**Weighted moves**: the same states with Dijkstra (state-space Dijkstra, chapter 58). **Moves of cost 0 or 1**: 0-1 BFS.',
        ] },
        { t: 'p', text: '**Dominance** [Advanced]: if two states share a cell and one has a superset of the keys at no greater distance, the other can be skipped. That pruning is optional; correctness comes from BFS on the full state graph.' },
      ],
    },
    {
      id: 'astar', title: 'A*: admissible versus consistent heuristics', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A* searches from $s$ to one target $t$ keyed by $f(v) = g(v) + h(v)$, where $g(v)$ is the best known cost from $s$ and $h(v)$ estimates the remaining cost to $t$ ([Dijkstra](#dijkstra), section A*). Two properties of $h$ matter, and they are often confused:' },
        { t: 'list', items: [
          '**Admissible:** $h(v) ≤ δ(v, t)$ for every $v$, where $δ(v, t)$ is the true remaining distance. The heuristic never overestimates.',
          '**Consistent** (monotone): $h(t) = 0$ and $h(u) ≤ w(u, v) + h(v)$ for every edge $u → v$. A triangle inequality: the estimate cannot drop by more than the edge\'s cost.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Consistent implies admissible', blocks: [
          { t: 'p', text: 'Let $v = x₀, x₁, …, x_k = t$ be a shortest path from $v$ to $t$. Applying consistency along it and telescoping: $h(x₀) ≤ w(x₀, x₁) + h(x₁) ≤ w(x₀, x₁) + w(x₁, x₂) + h(x₂) ≤ … ≤ Σ w(xᵢ, xᵢ₊₁) + h(t) = δ(v, t) + 0$. If $t$ is unreachable from $v$, $δ(v, t) = ∞$ and there is nothing to prove. ∎' },
        ] },
        { t: 'p', text: 'The converse is false, and it matters for the common implementation that keeps a **closed set** (never re-expands a vertex). With a consistent $h$, A* is Dijkstra on the non-negative reduced weights $w − h(u) + h(v)$, so a popped vertex is final and a closed set is safe. With a merely admissible $h$, a vertex can be popped before its best $g$ is known.' },
        { t: 'callout', tone: 'counterexample', title: 'Admissible, inconsistent, and a closed set returns 6 instead of 5', blocks: [
          { t: 'p', text: 'Edges s → a 1, s → b 3, a → b 1, b → t 3; true distance 5 (s, a, b, t). Heuristic $h(s) = 0$, $h(a) = 4$, $h(b) = 0$, $h(t) = 0$: admissible ($δ(a, t) = 4$, $δ(b, t) = 3$), but inconsistent on a → b ($4 > 1 + 0$). A* pops s, then b with $f = 3 + 0 = 3$ before a ($f = 1 + 4 = 5$), closes b with $g = 3$, pushes t with $f = 6$. When a is expanded it finds $g(b) = 2$, but b is closed. Result: **6**. Allowing re-expansion ("reopening") fixes the answer, 5, at the price of expanding b twice; listing 2 prints all three runs.' },
        ] },
        { t: 'figure', diagram: G(AST_NODES, AST_EDGES, ['s', 'a', 'b', 't']), caption: 'The A* counterexample. The optimal route s, a, b, t costs 5; the inconsistent h(a) = 4 delays a until b has already been closed at cost 3.' },
        { t: 'p', text: '**Correctness with an admissible $h$ and reopening** (sketch): while $t$ is not yet popped, some vertex $x$ on an optimal $s ⇝ t$ path is in the heap with $g(x) = δ(s, x)$ (the first vertex of the path not yet expanded at its optimal cost); its key is $f(x) = δ(s, x) + h(x) ≤ δ(s, x) + δ(x, t) = δ(s, t)$. So $t$ cannot be popped with $g(t) > δ(s, t)$, since $x$ would come first. **With an inadmissible** $h$ even reopening does not help: setting $h(a) = 10$ in the example makes A* return 6 immediately.' },
        { t: 'list', items: [
          '**Standard heuristics:** grid with 4 moves of cost 1: Manhattan distance; 8 moves: octile/Chebyshev distance; roads: straight-line distance divided by the top speed. All are consistent.',
          '**Combining:** the maximum of consistent heuristics is consistent; $h = 0$ is consistent (A* becomes Dijkstra).',
          '**Weighted A*** [Advanced]: key $g + ε · h$ with $ε > 1$ expands fewer vertices and returns a path at most $ε$ times longer than optimal: a deliberate trade of optimality for speed.',
          'How much A* saves depends on $h$: measured in chapter 58, 300 expansions against Dijkstra\'s 67,351 on an open unit grid, but no gain with random cell costs and a weak Manhattan bound.',
        ] },
      ],
    },
    {
      id: 'multi-criteria', title: 'Multi-criteria paths: lexicographic, Pareto and constrained', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Real routes have several costs: money and time, distance and number of transfers. There are three different questions, of very different difficulty.' },
        { t: 'list', items: [
          '**Lexicographic** ("cheapest, and among the cheapest the fewest edges"). Use tuples `(cost, hops)` as path costs in Dijkstra (listing 7). Tuples add component-wise and compare lexicographically; adding a non-negative edge tuple never makes a path compare smaller, and extending two paths by the same edge preserves their order. Those two properties are exactly what Dijkstra\'s proof uses, so it stays correct. Same $O((V + E) log V)$.',
          '**Weighted sum** ($α · cost + β · time$). One Dijkstra with combined weights. It finds only the "supported" trade-offs: some Pareto-optimal routes never minimise any weighted sum.',
          '**Pareto front** (all routes not beaten in both costs). Keep at each vertex a list of non-dominated labels $(cost, time)$; pop labels in lexicographic order and discard any label dominated by one already kept (listing 7). Correct with non-negative costs; the number of labels can grow exponentially in the worst case, but is small on most real networks.',
          '**Constrained** ("cheapest route with total time ≤ T"). This is NP-hard (a knapsack hides inside: each edge pair is "take the item or not"). With integer times it is pseudo-polynomial by state-space search on (vertex, time used): $O(T · E log(T V))$. The special case "time = number of edges", cheapest route with at most $k$ edges, is the $k$-round Bellman–Ford of [Bellman-Ford](#bellman-ford).',
        ] },
        { t: 'callout', tone: 'warning', title: 'Why a single label per vertex fails for a constraint', blocks: [
          { t: 'p', text: 'Routes to t: direct (cost 10, time 1), via a (2, 10), via b (8, 4). With time limit 5 the answer is 8 (via b). A Dijkstra that keeps only the cheapest label per vertex keeps (2, 10) and has nothing within the limit; one keeping only the fastest keeps (10, 1). The optimum is neither the cheapest nor the fastest route; it is on the Pareto front, which is why the state needs the second cost.' },
        ] },
      ],
    },
    {
      id: 'euler', title: 'Euler paths and circuits: degrees decide, Hierholzer builds', label: 'advanced',
      blocks: [
        { t: 'p', text: 'An **Euler path** uses every edge exactly once (vertices may repeat); an **Euler circuit** is an Euler path that ends where it started. Unlike a Hamiltonian path (every **vertex** once, NP-hard), the edge version is decided by degrees and built in linear time.' },
        { t: 'callout', tone: 'proof', title: 'Theorem (undirected)', blocks: [
          { t: 'p', text: 'Let every edge lie in one connected component (isolated vertices do not matter). Then an Euler circuit exists iff **every vertex has even degree**, and an Euler path that is not a circuit exists iff **exactly two vertices have odd degree**; it starts at one and ends at the other.' },
          { t: 'p', text: '**Necessity.** Walk along the path and count, at each vertex $v$, the edges used. Each time the walk passes through $v$ it enters and leaves: two edges. The start contributes one extra (leaving), the end one extra (entering). So every vertex other than the start and end has even degree; in a circuit start = end and its two extras pair up. Also, a walk stays in one component, so all edges must be in one.' },
          { t: 'p', text: '**Sufficiency (circuit case), by construction.** Start anywhere with an unused edge and keep walking along unused edges until stuck. You can only get stuck at the start: on entering any other vertex $v$ you have used an odd number of $v$\'s edges (each pass used two, plus the entering one), and its degree is even, so an unused edge remains. That closed walk $W$ may not use every edge. If not, by connectivity some vertex $u$ on $W$ still has an unused edge; the unused edges still have even degree at every vertex (a closed walk uses an even number at each), so a walk from $u$ gets stuck only at $u$: a second closed walk, which is **spliced** into $W$ at $u$. Repeat until all edges are used. **Path case:** add a temporary edge between the two odd vertices, take an Euler circuit, and delete the temporary edge from it. ∎' },
        ] },
        { t: 'p', text: '**Directed graphs.** An Euler circuit exists iff $in(v) = out(v)$ for every vertex and all edges lie in one weakly connected component (with balanced degrees this already forces strong connectivity of the vertices that have edges). An Euler path that is not a circuit exists iff exactly one vertex has $out − in = 1$ (the start), exactly one has $in − out = 1$ (the end), all others are balanced, and the edges are weakly connected. The proof is the same pass-through counting with in- and out-edges.' },
        { t: 'p', text: '**Hierholzer\'s algorithm** turns the splicing proof into $O(V + E)$ code (listing 3). Keep a stack starting at the start vertex. Look at the top vertex $v$: if it has an unused edge, take it and push its other end; if not, pop $v$ and append it to the output. The output, reversed, is the Euler path. Popping happens exactly when the walk gets stuck, so sub-circuits discovered later are output first and land in the right place after the reversal, which performs the splicing implicitly. Each edge is pushed once and each vertex popped once per incident edge use, so the work is $O(V + E)$. If the output has fewer than $E + 1$ vertices, some edges were in another component: no Euler path.' },
        { t: 'p', text: '**Lexicographically smallest itinerary.** Sort each adjacency list and always take the smallest unused edge (pop from a reverse-sorted list). With Hierholzer\'s post-order this yields the lexicographically smallest Euler path from the given start: a smallest edge that leads into a dead end is output last, exactly where it must go. A plain greedy walk "always take the smallest" without the stack can get stuck with edges unused (practice problem 3).' },
        { t: 'figure', diagram: G(HOUSE_NODES, HOUSE_EDGES, ['0', '1'], false), caption: 'The house: degrees 3, 3, 4, 4, 2. Exactly two odd vertices (highlighted), so an Euler path exists from 0 to 1 (or 1 to 0), and no Euler circuit.' },
        { t: 'p', text: '**De Bruijn sequences** [Advanced]. The shortest string containing every $n$-digit string over $k$ digits has length $kⁿ + n − 1$: make the $(n − 1)$-digit strings vertices and each $n$-digit string an edge from its prefix to its suffix. Every vertex has in-degree = out-degree = $k$ and the graph is connected, so an Euler circuit exists, and walking it writes each $n$-digit string exactly once (mastery challenge).' },
      ],
    },
    {
      id: 'flow', title: 'Maximum flow: residual graphs and augmenting paths', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A **flow network** is a directed graph with a **capacity** $c(u, v) ≥ 0$ on each edge, a **source** $s$ and a **sink** $t$. A **flow** assigns $f(u, v)$ to each edge with two rules: **capacity**, $0 ≤ f(u, v) ≤ c(u, v)$; **conservation**, at every vertex other than $s$ and $t$, flow in = flow out. The **value** $|f|$ is the net flow out of $s$ (equivalently into $t$). Think of pipes with maximum throughput, or lanes, links and machines.' },
        { t: 'p', text: '**Residual graph.** Given a flow, the residual graph $G_f$ has, for each edge $u → v$, a **forward** residual edge with capacity $c(u, v) − f(u, v)$ (room left) and a **backward** residual edge $v → u$ with capacity $f(u, v)$ (flow that can be cancelled). An **augmenting path** is an $s ⇝ t$ path in $G_f$ using only edges of positive residual capacity. Pushing its **bottleneck** $b$ (smallest residual capacity on it) adds $b$ to forward edges and subtracts $b$ from the flow on edges used backwards. Capacities still hold (by the choice of $b$), conservation still holds (each inner vertex of the path gains $b$ in and $b$ out), and the value grows by $b$.' },
        { t: 'p', text: '**Why backward edges are essential.** Take s → a, s → b, a → b, a → t, b → t, all of capacity 1, and suppose the first path found is s, a, b, t. Now no path of forward edges with spare capacity remains (s → a and b → t are full), yet the maximum is 2: s, a, t and s, b, t. In the residual graph the second path exists: s → b, then the **backward** edge b → a (cancelling the unit on a → b), then a → t. Cancelling flow is what lets a later path correct an earlier choice, and the next sections prove that once no augmenting path remains, the flow is maximum.' },
        { t: 'figure', diagram: NET(['s', 'a', 'b']), caption: 'Running example with capacities. The maximum flow is 5: s→a 2, s→b 3, a→b 1, a→t 1, b→t 4. Highlighted: the source side {s, a, b} of the minimum cut, whose edges into t (a→t 1, b→t 4) sum to 5.' },
        { t: 'p', text: '**Ford–Fulkerson** is the method: while an augmenting path exists, push its bottleneck. With **integer** capacities every bottleneck is at least 1, so it stops after at most $|f*|$ augmentations, each found by a BFS or DFS in $O(E)$: $O(E · |f*|)$. That is pseudo-polynomial, and a bad choice of paths really does take that long. In the diamond s → a, s → b, a → t, b → t of capacity $C$ with a middle edge a → b of capacity 1, the alternating paths s, a, b, t and s, b, a, t (the second uses the backward edge b → a) push 1 unit each: $2C$ augmentations, against 2 for the obvious paths (listing 5: 200 for $C = 100$). With irrational capacities, Ford–Fulkerson may not even terminate [Advanced].' },
        { t: 'figure', diagram: DIAMOND, caption: 'The diamond with C = 100. Alternating through the middle edge pushes one unit per augmentation: 200 augmentations. Edmonds–Karp picks the two 2-edge paths first and finishes in 2.' },
      ],
    },
    {
      id: 'edmonds-karp', title: 'Edmonds–Karp: shortest augmenting paths in O(V E²)', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Edmonds–Karp** is Ford–Fulkerson with one rule: always augment along a **shortest** path (fewest edges) in the residual graph, found by BFS (listing 4). The bound no longer depends on the capacities. Write $d(v)$ for the BFS distance from $s$ to $v$ in the current residual graph.' },
        { t: 'callout', tone: 'proof', title: 'Lemma 1: distances never decrease', blocks: [
          { t: 'p', text: 'Consider one augmentation along a shortest path; let $d$ be the residual distances before it and $d′$ after it. An edge $x → y$ of the new residual graph is of one of two kinds. Either it was already residual, and then $d(y) ≤ d(x) + 1$ (BFS distances satisfy this on every edge). Or it is new: the reverse $v → u$ of an edge $u → v$ of the augmenting path, and since that path is shortest, $d(v) = d(u) + 1$, so the new edge goes from old distance $d(u) + 1$ down to $d(u)$. Either way, along any edge of the new residual graph the **old** distance grows by at most 1. A new shortest path from $s$ to $v$ has $d′(v)$ edges and starts at old distance 0, so it ends at old distance at most $d′(v)$: $d(v) ≤ d′(v)$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Lemma 2: each edge is critical at most V/2 times', blocks: [
          { t: 'p', text: 'An edge $u → v$ is **critical** on an augmenting path if its residual capacity equals the bottleneck; after the push it vanishes from the residual graph. At that moment $d(v) = d(u) + 1$. It can reappear only after some later augmentation pushes flow along $v → u$, which must then lie on a shortest path: $d″(u) = d″(v) + 1 ≥ d(v) + 1 = d(u) + 2$, using Lemma 1 for $v$. So between two times $u → v$ is critical, $d(u)$ grows by at least 2. Distances are at most $V − 1$ while $u$ is reachable, so $u → v$ is critical at most about $V/2$ times. ∎' },
        ] },
        { t: 'p', text: '**The bound.** Each augmentation has at least one critical edge. The residual graph has at most $2E$ possible edges (each edge and its reverse), each critical $O(V)$ times, so there are $O(V E)$ augmentations. Each costs a BFS, $O(E)$ (assuming every vertex is reachable or $E ≥ V$), plus $O(V)$ to update the path. Total: $O(V E²)$, independent of the capacities. On the diamond it uses 2 augmentations whatever $C$ is.' },
        { t: 'p', text: '**Theory against practice.** The $O(V E)$ augmentation bound is loose on typical inputs: on random directed graphs with $V = 1000$, $E = 10⁴$ and capacities up to $10⁶$, Edmonds–Karp used **35** augmentations (bound $V E / 2 = 5 × 10⁶$) and took 0.14 s; with unit capacities, 8 augmentations (measured). Faster algorithms exist: **Dinic** (BFS layers + blocking flows, $O(V² E)$, and $O(E √V)$ on unit-capacity networks such as matching) and **push-relabel** ($O(V³)$ or better). In practice, Dinic is the competitive programmer\'s default; in interviews, Edmonds–Karp is the one to be able to write.' },
      ],
    },
    {
      id: 'min-cut', title: 'The max-flow min-cut theorem', label: 'advanced',
      blocks: [
        { t: 'p', text: 'An **$s$–$t$ cut** $(S, T)$ splits the vertices into $S ∋ s$ and $T = V ∖ S ∋ t$. Its **capacity** $c(S, T)$ is the sum of capacities of edges from $S$ to $T$ (edges from $T$ to $S$ do not count). In the running example, $S = {s, a, b}$ has capacity $1 + 4 = 5$, and $S = {s}$ has capacity $3 + 3 = 6$.' },
        { t: 'callout', tone: 'proof', title: 'Lemma (flow across a cut) and weak duality', blocks: [
          { t: 'p', text: 'For any flow $f$ and any cut $(S, T)$: $|f| = f(S → T) − f(T → S)$, the flow leaving $S$ minus the flow entering it. Proof: sum "out minus in" over all vertices of $S$. Every inner vertex contributes 0 (conservation), $s$ contributes $|f|$, and every edge with both ends in $S$ is counted once positively and once negatively, so only edges crossing the cut remain. Since $f(S → T) ≤ c(S, T)$ and $f(T → S) ≥ 0$: **$|f| ≤ c(S, T)$ for every flow and every cut.** ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Theorem (max-flow min-cut)', blocks: [
          { t: 'p', text: 'For a flow $f$ the following are equivalent: (1) $f$ is a maximum flow; (2) $G_f$ has no augmenting path; (3) $|f| = c(S, T)$ for some cut. Hence the maximum flow value equals the minimum cut capacity.' },
          { t: 'p', text: '(1 ⇒ 2): an augmenting path would increase $|f|$. (2 ⇒ 3): let $S$ be the vertices reachable from $s$ in $G_f$; $t ∉ S$ by (2). Every edge $u → v$ from $S$ to $T$ is saturated ($f = c$), or its forward residual edge would make $v$ reachable. Every edge $v → u$ from $T$ to $S$ has $f = 0$, or its backward residual edge $u → v$ would make $v$ reachable. By the lemma, $|f| = c(S, T) − 0$. (3 ⇒ 1): by weak duality no flow exceeds $c(S, T) = |f|$. ∎' },
        ] },
        { t: 'list', items: [
          '**Ford–Fulkerson is correct** when it stops: (2) holds, so (1).',
          '**A minimum cut comes for free**: after the last (failed) BFS, $S$ = the vertices it reached; the cut edges are the edges from $S$ to the rest (listing 4 returns $S$). This $S$ is the same for every maximum flow (it is the smallest source side of a minimum cut), so different max-flow algorithms report the same cut this way.',
          '**Integrality:** with integer capacities, Ford–Fulkerson only adds and subtracts integers, so there is a maximum flow with integer values on every edge. This is what makes flows model **choices** (an edge with flow 1 is "chosen").',
          '**Uses:** network reliability (fewest links whose failure disconnects $s$ from $t$ = min cut with unit capacities = maximum number of edge-disjoint paths, **Menger\'s theorem**, practice problem 4), image segmentation (pixels as vertices, cut = boundary), project selection (choose projects with prerequisites to maximise profit, a min cut), baseball elimination, airline crew and circulation problems.',
        ] },
      ],
    },
    {
      id: 'matching', title: 'Bipartite matching as flow; Hopcroft–Karp and the Hungarian algorithm', label: 'advanced',
      blocks: [
        { t: 'p', text: '[Bipartite Graphs](#bipartite) solved maximum matching with Kuhn\'s augmenting paths. Flows explain why that works. Build a network: $s$ → every left vertex (capacity 1), every allowed pair left → right (capacity 1), every right vertex → $t$ (capacity 1).' },
        { t: 'list', items: [
          '**Matching → flow:** send one unit along $s → l → r → t$ for each matched pair. Capacities hold because each vertex is in at most one pair.',
          '**Integral flow → matching:** each left vertex receives at most 1 unit, so at most one of its edges carries flow; each right vertex sends at most 1, so at most one incoming edge carries flow. The middle edges with flow 1 form a matching of size $|f|$.',
          'By integrality, a maximum flow can be taken integral, so **maximum flow = maximum matching** (listing 6 checks it against Kuhn\'s algorithm). An augmenting path in this network is exactly Kuhn\'s alternating path: forward on unmatched edges, backward on matched ones. Kuhn\'s algorithm is Ford–Fulkerson with DFS, $O(V E)$ here since the flow is at most $V$.',
          '**König\'s theorem** follows from max-flow min-cut: a minimum cut in this network corresponds to a minimum vertex cover, so in bipartite graphs the minimum vertex cover equals the maximum matching.',
        ] },
        { t: 'p', text: '**Hopcroft–Karp** (statement and idea). Each **phase** runs one BFS from all free left vertices to compute layers, then DFS finds a **maximal set of vertex-disjoint shortest augmenting paths** and augments all of them at once. The length of the shortest augmenting path strictly increases from phase to phase, and after about $√V$ phases at most $√V$ augmenting paths can remain (the symmetric difference with a maximum matching consists of disjoint augmenting paths, each now longer than $√V$, and they share no vertices). So there are $O(√V)$ phases of $O(E)$ each: **$O(E √V)$**. It is the algorithm to cite for large matchings; Dinic on the unit network achieves the same bound.' },
        { t: 'p', text: '**The assignment problem** (weighted matching): $n$ workers, $n$ jobs, a cost for each pair; find a perfect matching of minimum total cost. The **Hungarian algorithm** solves it in **$O(n³)$** by maintaining vertex potentials (dual prices) and augmenting along shortest paths in reduced costs; more generally, **min-cost flow** (successive shortest paths with Dijkstra on potentials, the same reweighting as Johnson\'s algorithm) handles costs and capacities together. In Python practice, `scipy.optimize.linear_sum_assignment` solves assignment problems; in interviews, a small assignment problem is usually meant for bitmask DP ($n ≤ 20$, [Bitmask DP](#bitmask-dp)).' },
      ],
    },
    {
      id: 'interviews', title: 'What interviews actually ask', label: 'essential',
      blocks: [
        { t: 'p', text: 'This is an [Advanced/Optional] chapter, and not everything in it is equally useful for interviews. The guidance below is this course\'s judgement from the content of common interview problem sets (such as LeetCode\'s graph tags), not a statistic.' },
        { t: 'table', head: ['topic', 'how often', 'typical problems', 'what you need'], rows: [
          ['state-space BFS / Dijkstra', '**common**, especially at hard level', 'shortest path visiting all nodes, keys and rooms, obstacles elimination, sliding puzzle', 'define the state, count states, BFS with a `seen` set over states; bitmask encoding'],
          ['Euler path / Hierholzer', 'occasional', 'reconstruct itinerary, valid arrangement of pairs, cracking the safe', 'degree conditions, the iterative stack algorithm, lexicographic order by sorted adjacency'],
          ['multi-criteria paths', 'occasional', 'cheapest flights within k stops, min cost with time limit', 'state = (vertex, second resource); Bellman–Ford rounds for edge limits'],
          ['A*', 'rare in coding rounds; common follow-up question', '"how would you speed this up for one target?"', 'define admissible/consistent; Manhattan on grids; A* = Dijkstra on reduced weights'],
          ['bipartite matching', 'rare', 'assign people to seats or jobs with small inputs', 'Kuhn\'s DFS augmenting paths; often bitmask DP is intended instead'],
          ['max flow / min cut', 'very rare in typical coding interviews; appears in competitive programming and some specialised roles', 'edge-disjoint paths, project selection', 'recognise "max flow = min cut", model with capacities; Edmonds–Karp if asked to code'],
          ['Hopcroft–Karp, Hungarian, Dinic', 'essentially never coded in interviews', '—', 'know the names, bounds and when they apply'],
        ] },
        { t: 'p', text: '**How to use this in an interview.** When a problem says "fewest moves" and the moves depend on more than your position, say "the state is (position, …), there are $X$ states, BFS" before writing code. When it says "use every ticket / edge exactly once", think Euler and check degrees first. If a problem smells like flow ("maximum number of disjoint …", "minimum number of links to cut"), say so and ask whether the input is small enough for a simpler method: interviewers value the recognition more than a 60-line implementation.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: NET(['s', 'a', 'b']), caption: 'Flow network (capacities on edges). Edmonds–Karp augments s→a→t (1), s→b→t (3), s→a→b→t (1): value 5. The vertices still reachable from s afterwards, {s, a, b}, are the source side of a minimum cut of capacity 1 + 4 = 5. Static figure; no Stage 4 visualizer covers flows.' },
    { diagram: G(HOUSE_NODES, HOUSE_EDGES, ['0', '1'], false), caption: 'Euler path existence by degrees: the house has exactly two odd vertices (0 and 1), so it can be drawn in one stroke from 0 to 1.' },
    { diagram: G(AST_NODES, AST_EDGES, ['b']), caption: 'A* with the admissible but inconsistent h(a) = 4: b is closed at cost 3 before a reveals the cost-2 route to it; with a closed set A* returns 6, the truth is 5.' },
    { diagram: DIAMOND, caption: 'Ford–Fulkerson\'s bad case: alternating through the middle edge needs 2C = 200 augmentations; shortest augmenting paths need 2.' },
  ],

  // F — code
  code: [
    {
      id: 'state-bfs', title: 'State-space BFS: shortest walk visiting every vertex',
      code: `from collections import deque

def shortest_path_all_nodes(graph):
    """graph[v] = neighbours of v (undirected, connected). BFS over (vertex, visited mask)."""
    n = len(graph)
    full = (1 << n) - 1
    starts = [(v, 1 << v) for v in range(n)]   # multi-source: start anywhere
    dist = {state: 0 for state in starts}
    queue = deque(starts)
    while queue:
        v, mask = queue.popleft()
        if mask == full:
            return dist[(v, mask)]
        for u in graph[v]:
            state = (u, mask | (1 << u))
            if state not in dist:
                dist[state] = dist[(v, mask)] + 1
                queue.append(state)
    return -1

print(shortest_path_all_nodes([[1, 2, 3], [0], [0], [0]]))
print(shortest_path_all_nodes([[1], [0, 2, 4], [1, 3, 4], [2], [1, 2]]))
print(shortest_path_all_nodes([[]]))
# 4
# 4
# 0`,
      walkthrough: [
        { lines: [5, 9], text: 'A state is (current vertex, set of visited vertices as a bitmask): $V · 2^V$ states. Every vertex is a possible start, so all one-vertex states begin at distance 0 (multi-source BFS).' },
        { lines: [10, 18], text: 'Ordinary BFS over states. Moving to $u$ sets bit $u$. The first state popped with every bit set is at the minimum distance, by the BFS layer invariant.' },
        { lines: [21, 23], text: 'Star with centre 0: 1, 0, 2, 0, 3 = 4 moves. The second graph: 0, 1, 4, 2, 3 = 4 moves. A single vertex needs 0.' },
      ],
      tests: [
        { input: 'shortest_path_all_nodes([[1], [0]])', expected: '1' },
        { input: 'shortest_path_all_nodes([[1], [0, 2], [1, 3], [2]])', expected: '3' },
      ],
    },
    {
      id: 'astar', title: 'A* with and without reopening; consistency check',
      code: `import heapq

def a_star(adj, h, s, t, reopen=True):
    """Returns (cost found, expansions). reopen=False keeps a closed set."""
    g = {s: 0}
    closed = set()
    heap = [(h[s], s)]
    expansions = 0
    while heap:
        f, u = heapq.heappop(heap)
        if f > g[u] + h[u]:
            continue                       # stale entry
        if u == t:
            return g[u], expansions
        if not reopen:
            if u in closed:
                continue
            closed.add(u)
        expansions += 1
        for v, w in adj[u]:
            if g[u] + w < g.get(v, float('inf')) and (reopen or v not in closed):
                g[v] = g[u] + w
                heapq.heappush(heap, (g[v] + h[v], v))
    return None, expansions

def is_consistent(adj, h, t):
    return h[t] == 0 and all(h[u] <= w + h[v] for u in adj for v, w in adj[u])

adj = {'s': [('a', 1), ('b', 3)], 'a': [('b', 1)], 'b': [('t', 3)], 't': []}
h_inconsistent = {'s': 0, 'a': 4, 'b': 0, 't': 0}  # admissible: h <= true distance to t
h_consistent = {'s': 4, 'a': 4, 'b': 3, 't': 0}
h_overestimate = {'s': 0, 'a': 10, 'b': 0, 't': 0}
print(is_consistent(adj, h_inconsistent, 't'), is_consistent(adj, h_consistent, 't'))
print(a_star(adj, h_inconsistent, 's', 't', reopen=False))
print(a_star(adj, h_inconsistent, 's', 't', reopen=True))
print(a_star(adj, h_consistent, 's', 't', reopen=False))
print(a_star(adj, h_overestimate, 's', 't', reopen=True))
# False True
# (6, 3)
# (5, 4)
# (5, 3)
# (6, 2)`,
      walkthrough: [
        { lines: [3, 24], text: 'A* keyed by $g + h$ with lazy deletion. With `reopen=False`, a vertex is expanded at most once and improvements to closed vertices are ignored (the common "closed set" version).' },
        { lines: [26, 27], text: 'Consistency is a check on every edge: $h(u) ≤ w(u, v) + h(v)$, plus $h(t) = 0$.' },
        { lines: [29, 37], text: 'The inconsistent heuristic breaks the closed-set version (6) but not the reopening version (5, with b expanded twice). The consistent one is right with a closed set. The overestimating one is wrong even with reopening.' },
      ],
      tests: [
        { input: 'a_star(adj, {v: 0 for v in adj}, "s", "t")[0]', expected: '5' },
        { input: 'a_star({"x": []}, {"x": 0}, "x", "x")', expected: '(0, 0)' },
      ],
    },
    {
      id: 'euler', title: 'Hierholzer\'s algorithm, directed and undirected',
      code: `from collections import defaultdict

def euler_path_directed(edges):
    """edges: list of (u, v). A vertex list using every edge once, or None."""
    if not edges:
        return []
    out = defaultdict(list)
    balance = defaultdict(int)             # out-degree minus in-degree
    for u, v in edges:
        out[u].append(v)
        balance[u] += 1
        balance[v] -= 1
    starts = [v for v, b in balance.items() if b == 1]
    ends = [v for v, b in balance.items() if b == -1]
    if any(abs(b) > 1 for b in balance.values()) or len(starts) > 1 or len(starts) != len(ends):
        return None
    start = starts[0] if starts else edges[0][0]
    stack, path = [start], []
    while stack:
        v = stack[-1]
        if out[v]:
            stack.append(out[v].pop())     # take an unused edge
        else:
            path.append(stack.pop())       # stuck: v is finished
    if len(path) != len(edges) + 1:
        return None                        # some edges were in another component
    return path[::-1]

def euler_path_undirected(n, edges):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    odd = [v for v in range(n) if len(adj[v]) % 2 == 1]
    if len(odd) not in (0, 2):
        return None
    if not edges:
        return []
    start = odd[0] if odd else edges[0][0]
    used = [False] * len(edges)
    pos = [0] * n                          # next adjacency index to try at each vertex
    stack, path = [start], []
    while stack:
        v = stack[-1]
        while pos[v] < len(adj[v]) and used[adj[v][pos[v]][1]]:
            pos[v] += 1
        if pos[v] == len(adj[v]):
            path.append(stack.pop())
        else:
            u, i = adj[v][pos[v]]
            used[i] = True
            stack.append(u)
    return path[::-1] if len(path) == len(edges) + 1 else None

print(euler_path_directed([(0, 1), (1, 2), (2, 0), (1, 3), (3, 1)]))
print(euler_path_directed([(0, 1), (0, 2)]))
house = [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3), (2, 4), (3, 4)]
print(euler_path_undirected(5, house))
print(euler_path_undirected(4, [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)]))
# [0, 1, 3, 1, 2, 0]
# None
# [0, 1, 2, 3, 0, 2, 4, 3, 1]
# None`,
      walkthrough: [
        { lines: [7, 16], text: 'Degree conditions for a directed Euler path: every balance in {−1, 0, 1}, and either all balanced (circuit) or exactly one start ($+1$) and one end ($−1$).' },
        { lines: [17, 24], text: 'Hierholzer: follow unused edges from the top of the stack; when the top has none left it is finished and goes to the output. Each edge is pushed once: $O(V + E)$.' },
        { lines: [25, 27], text: 'Connectivity check for free: if the walk did not use every edge, some edges were unreachable from the start.' },
        { lines: [29, 52], text: 'Undirected version: each edge appears in both endpoints\' lists with its id, `used[i]` prevents taking it twice, and `pos` skips used entries so the total scanning is $O(E)$.' },
        { lines: [55, 59], text: 'The directed example has a detour 1 → 3 → 1 spliced in. The house has odd vertices 0 and 1, so the path runs from 0 to 1. $K₄$ has four odd vertices: no Euler path.' },
      ],
      tests: [
        { input: 'euler_path_directed([("a", "b")])', expected: "['a', 'b']" },
        { input: 'euler_path_directed([(0, 1), (1, 0), (2, 3), (3, 2)])', expected: 'None' },
        { input: 'euler_path_undirected(3, [(0, 1), (1, 2), (2, 0)])', expected: '[0, 1, 2, 0]' },
        { input: 'euler_path_undirected(2, [])', expected: '[]' },
      ],
    },
    {
      id: 'edmonds-karp', title: 'Edmonds–Karp maximum flow with the minimum cut',
      code: `from collections import deque

def max_flow(n, edges, s, t):
    """edges: (u, v, capacity); s != t. Returns (value, flow per input edge, source side of a min cut)."""
    graph = [[] for _ in range(n)]         # graph[u] = ids of residual edges leaving u
    to, cap = [], []                       # edge e and its reverse are e and e ^ 1
    for u, v, c in edges:
        graph[u].append(len(to)); to.append(v); cap.append(c)
        graph[v].append(len(to)); to.append(u); cap.append(0)
    value = 0
    while True:
        parent = [-1] * n                  # residual edge used to reach each vertex
        parent[s] = -2
        queue = deque([s])
        while queue and parent[t] == -1:   # BFS: shortest augmenting path
            u = queue.popleft()
            for e in graph[u]:
                if cap[e] > 0 and parent[to[e]] == -1:
                    parent[to[e]] = e
                    queue.append(to[e])
        if parent[t] == -1:
            break                          # no augmenting path: maximum
        bottleneck, v = float('inf'), t
        while v != s:
            bottleneck = min(bottleneck, cap[parent[v]])
            v = to[parent[v] ^ 1]
        v = t
        while v != s:
            cap[parent[v]] -= bottleneck   # use forward residual
            cap[parent[v] ^ 1] += bottleneck   # allow cancelling later
            v = to[parent[v] ^ 1]
        value += bottleneck
    flows = [cap[2 * i + 1] for i in range(len(edges))]   # reverse residual = flow
    source_side = {v for v in range(n) if parent[v] != -1}
    return value, flows, source_side

S, A, B, T = 0, 1, 2, 3
net = [(S, A, 3), (S, B, 3), (A, B, 2), (A, T, 1), (B, T, 4)]
print(max_flow(4, net, S, T))
# (5, [2, 3, 1, 1, 4], {0, 1, 2})`,
      walkthrough: [
        { lines: [5, 9], text: 'Each input edge becomes a pair of residual edges stored at ids $2i$ (forward, capacity $c$) and $2i + 1$ (backward, capacity 0). `e ^ 1` flips between the two, so cancelling flow is one index operation.' },
        { lines: [11, 22], text: 'BFS from $s$ over edges with positive residual capacity, recording the edge used to reach each vertex. If $t$ is not reached, the flow is maximum.' },
        { lines: [23, 32], text: 'Walk back from $t$ to find the bottleneck, then subtract it on the path and add it on the reverse edges. Each augmentation is $O(V + E)$; Edmonds–Karp needs $O(V E)$ of them.' },
        { lines: [33, 35], text: 'The flow on input edge $i$ equals the residual capacity of its reverse edge. The vertices reached by the last BFS form the source side of a minimum cut.' },
      ],
      tests: [
        { input: 'max_flow(2, [(0, 1, 7), (0, 1, 5)], 0, 1)[0]', expected: '12' },
        { input: 'max_flow(3, [(0, 1, 4)], 0, 2)', expected: '(0, [0], {0, 1})' },
        { input: 'max_flow(4, [(0, 1, 10), (0, 2, 10), (1, 2, 1), (1, 3, 10), (2, 3, 10)], 0, 3)[0]', expected: '20' },
      ],
    },
    {
      id: 'ff-bad', title: 'Ford–Fulkerson with bad path choices against Edmonds–Karp',
      code: `from collections import deque

def diamond(C):
    """Residual capacities of s->a, s->b, a->t, b->t (C each) and a->b (1), plus reverses (0)."""
    res = {('s', 'a'): C, ('s', 'b'): C, ('a', 't'): C, ('b', 't'): C, ('a', 'b'): 1}
    for u, v in list(res):
        res[(v, u)] = 0
    return res

def push(res, path):
    edges = list(zip(path, path[1:]))
    b = min(res[e] for e in edges)
    for u, v in edges:
        res[(u, v)] -= b
        res[(v, u)] += b
    return b

def augmentations_adversarial(C):
    """Ford-Fulkerson with a bad (but legal) choice: alternate the two zig-zag paths."""
    res, value, count = diamond(C), 0, 0
    zigzags = [['s', 'a', 'b', 't'], ['s', 'b', 'a', 't']]
    while any(min(res[e] for e in zip(p, p[1:])) > 0 for p in zigzags):
        for p in zigzags:
            if min(res[e] for e in zip(p, p[1:])) > 0:
                value += push(res, p)
                count += 1
    return value, count

def augmentations_shortest(C):
    """Edmonds-Karp on the same diamond: BFS finds a fewest-edge augmenting path."""
    res, value, count = diamond(C), 0, 0
    nbrs = {'s': ['a', 'b'], 'a': ['s', 'b', 't'], 'b': ['s', 'a', 't'], 't': ['a', 'b']}
    while True:
        parent = {'s': None}
        queue = deque(['s'])
        while queue and 't' not in parent:
            u = queue.popleft()
            for v in nbrs[u]:
                if v not in parent and res[(u, v)] > 0:
                    parent[v] = u
                    queue.append(v)
        if 't' not in parent:
            return value, count
        path = ['t']
        while parent[path[-1]] is not None:
            path.append(parent[path[-1]])
        value += push(res, path[::-1])
        count += 1

for C in (10, 100, 1000):
    print(C, augmentations_adversarial(C), augmentations_shortest(C))
# 10 (20, 20) (20, 2)
# 100 (200, 200) (200, 2)
# 1000 (2000, 2000) (2000, 2)`,
      walkthrough: [
        { lines: [3, 16], text: 'The diamond as a dictionary of residual capacities, and one augmentation: find the bottleneck, subtract it forwards, add it backwards.' },
        { lines: [18, 27], text: 'Ford–Fulkerson leaves the choice of path open. This legal but unlucky choice alternates the two zig-zag paths; each has bottleneck 1 (the middle edge forwards, then backwards), so each augmentation adds only 1: $2C$ augmentations. Once the zig-zags are exhausted the flow is already maximum.' },
        { lines: [29, 48], text: 'Shortest augmenting paths (Edmonds–Karp) find s, a, t and s, b, t first, each pushing $C$; then no augmenting path remains. Two augmentations, whatever $C$ is.' },
      ],
      tests: [
        { input: 'augmentations_adversarial(1)', expected: '(2, 2)' },
      ],
    },
    {
      id: 'matching', title: 'Bipartite matching as a maximum flow (checked against Kuhn)',
      code: `from collections import deque

def max_flow_unit(n, edges, s, t):
    """Edmonds-Karp, returns (value, flow per input edge)."""
    graph = [[] for _ in range(n)]
    to, cap = [], []
    for u, v, c in edges:
        graph[u].append(len(to)); to.append(v); cap.append(c)
        graph[v].append(len(to)); to.append(u); cap.append(0)
    value = 0
    while True:
        parent = [-1] * n
        parent[s] = -2
        queue = deque([s])
        while queue and parent[t] == -1:
            u = queue.popleft()
            for e in graph[u]:
                if cap[e] > 0 and parent[to[e]] == -1:
                    parent[to[e]] = e
                    queue.append(to[e])
        if parent[t] == -1:
            return value, [cap[2 * i + 1] for i in range(len(edges))]
        v = t
        while v != s:                      # unit network: the bottleneck is 1
            cap[parent[v]] -= 1
            cap[parent[v] ^ 1] += 1
            v = to[parent[v] ^ 1]
        value += 1

def matching_by_flow(n_left, n_right, pairs):
    s, t = n_left + n_right, n_left + n_right + 1
    edges = [(s, l, 1) for l in range(n_left)]
    edges += [(l, n_left + r, 1) for l, r in pairs]
    edges += [(n_left + r, t, 1) for r in range(n_right)]
    value, flow = max_flow_unit(n_left + n_right + 2, edges, s, t)
    middle = flow[n_left:n_left + len(pairs)]
    return value, [pair for pair, f in zip(pairs, middle) if f == 1]

def kuhn(n_left, n_right, pairs):
    adj = [[] for _ in range(n_left)]
    for l, r in pairs:
        adj[l].append(r)
    match_right = [-1] * n_right
    def try_augment(l, seen):
        for r in adj[l]:
            if r not in seen:
                seen.add(r)
                if match_right[r] == -1 or try_augment(match_right[r], seen):
                    match_right[r] = l
                    return True
        return False
    return sum(try_augment(l, set()) for l in range(n_left))

pairs = [(0, 0), (0, 1), (1, 0), (2, 1), (2, 2), (3, 2)]
print(matching_by_flow(4, 3, pairs), kuhn(4, 3, pairs))
# (3, [(0, 0), (2, 1), (3, 2)]) 3`,
      walkthrough: [
        { lines: [3, 28], text: 'Edmonds–Karp specialised to unit capacities: every augmenting path pushes exactly 1, and there are at most $min(L, R)$ augmentations.' },
        { lines: [30, 37], text: 'The network: $s$ → each left vertex, each allowed pair, each right vertex → $t$, all capacity 1. The middle edges carrying flow 1 are the matching (integrality).' },
        { lines: [39, 52], text: 'Kuhn\'s algorithm from chapter 56 gives the same size: it is Ford–Fulkerson with DFS on this network, where "re-match the partner" is using a backward residual edge.' },
      ],
      tests: [
        { input: 'matching_by_flow(2, 2, [])', expected: '(0, [])' },
        { input: 'matching_by_flow(3, 3, [(0, 0), (1, 0), (2, 0)])[0], kuhn(3, 3, [(0, 0), (1, 0), (2, 0)])', expected: '(1, 1)' },
      ],
    },
    {
      id: 'multi-criteria', title: 'Lexicographic Dijkstra and Pareto labels',
      code: `import heapq

def lexicographic_dijkstra(adj, s):
    """adj[u] = [(v, cost)]. Best (cost, edges) to every vertex, compared lexicographically."""
    best = {s: (0, 0)}
    heap = [((0, 0), s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > best[u]:
            continue
        for v, w in adj[u]:
            nd = (d[0] + w, d[1] + 1)      # tuple "addition"
            if v not in best or nd < best[v]:
                best[v] = nd
                heapq.heappush(heap, (nd, v))
    return best

def pareto_front(adj2, s, t):
    """adj2[u] = [(v, cost, time)], all >= 0. Non-dominated (cost, time) pairs at t."""
    labels = {v: [] for v in adj2}
    heap = [(0, 0, s)]
    while heap:
        c, tm, u = heapq.heappop(heap)     # lexicographic order: cost, then time
        if any(c2 <= c and t2 <= tm for c2, t2 in labels[u]):
            continue                       # dominated by a kept label
        labels[u].append((c, tm))
        if u != t:
            for v, dc, dt in adj2[u]:
                heapq.heappush(heap, (c + dc, tm + dt, v))
    return labels[t]

adj = {'s': [('a', 1), ('b', 1), ('t', 3)], 'a': [('t', 2)], 'b': [('c', 1)], 'c': [('t', 1)], 't': []}
print(lexicographic_dijkstra(adj, 's')['t'])
adj2 = {'s': [('t', 10, 1), ('a', 1, 5), ('b', 4, 2)], 'a': [('t', 1, 5)], 'b': [('t', 4, 2)], 't': []}
front = pareto_front(adj2, 's', 't')
print(front)
print(min(c for c, tm in front if tm <= 5))
# (3, 1)
# [(2, 10), (8, 4), (10, 1)]
# 8`,
      walkthrough: [
        { lines: [3, 16], text: 'Dijkstra with tuple distances. Python compares tuples lexicographically, and adding a non-negative tuple preserves order, so the settled-set proof goes through: cost 3 by the direct edge (1 edge) beats s, a, t and s, b, c, t (also cost 3, more edges).' },
        { lines: [18, 30], text: 'Pareto labels: labels at a vertex are kept only if no kept label is at least as good in both costs. Popping in lexicographic order means a later label can never dominate an earlier one, so the kept list is exactly the Pareto front.' },
        { lines: [32, 37], text: 'Three non-dominated routes to t. With a time limit of 5, the cheapest feasible one costs 8: neither the cheapest (2) nor the fastest (10) route.' },
      ],
      tests: [
        { input: 'lexicographic_dijkstra({"x": []}, "x")', expected: "{'x': (0, 0)}" },
        { input: 'pareto_front({"s": [("t", 1, 1)], "t": []}, "s", "t")', expected: '[(1, 1)]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'state-space BFS (vertex, bitmask)', worst: '$O(2^V · (V + E))$', space: '$O(V · 2^V)$', why: '$V · 2^V$ states; from $(v, mask)$ one move per neighbour of $v$, so $2^V · Σ deg = 2^V · 2E$ transitions.' },
      { operation: 'A* with consistent $h$', best: 'path length × small factor (perfect $h$)', worst: '$O((V + E) log V)$', space: '$O(V + E)$', why: 'Dijkstra on non-negative reduced weights: every vertex expanded at most once.' },
      { operation: 'A* with admissible, inconsistent $h$ (reopening)', worst: 'exponential in the worst case', space: '$O(V + E)$ per pass', why: 'Vertices can be re-expanded each time their $g$ improves.' },
      { operation: 'Pareto labels (bicriteria)', worst: 'exponential (number of labels)', space: 'number of labels', why: 'Each kept label is extended along every out-edge; fronts can be exponential, usually small.' },
      { operation: 'Euler check + Hierholzer', worst: '$O(V + E)$', space: '$O(V + E)$', why: 'Degrees in one pass; each edge pushed once and each stack entry popped once.' },
      { operation: 'Ford–Fulkerson (integer capacities)', worst: '$O(E · |f*|)$', space: '$O(V + E)$', why: 'Each augmentation adds ≥ 1 and costs one $O(E)$ search. Diamond: $2C$ augmentations.' },
      { operation: 'Edmonds–Karp', worst: '$O(V E²)$', space: '$O(V + E)$', why: '$O(V E)$ augmentations (each edge critical ≤ $V/2$ times, distances never decrease) × $O(E)$ BFS.' },
      { operation: 'Dinic / Hopcroft–Karp [statement]', worst: '$O(V² E)$ / $O(E √V)$', space: '$O(V + E)$', why: 'Blocking flows per BFS layering; $O(√V)$ phases on unit networks.' },
      { operation: 'bipartite matching via flow (Kuhn)', worst: '$O(V E)$', space: '$O(V + E)$', why: 'At most $V/2$ augmentations of $O(E)$.' },
      { operation: 'Hungarian (assignment) [statement]', worst: '$O(n³)$', space: '$O(n²)$', why: 'Potentials + shortest augmenting paths, one per row.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Worst-case flow bounds are far from typical behaviour: Edmonds–Karp needed 35 augmentations on a random network with $V = 1000$, $E = 10⁴$ and capacities up to $10⁶$ (bound $5 × 10⁶$), 0.14 s in CPython. State-space BFS is the opposite: its bound is usually tight, because BFS really does visit most reachable states, so the state count is the number to compute first.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Is there an Euler path, and where does it start?', level: 'beginner',
      problem: [{ t: 'p', text: 'For the house (edges 0–1, 1–2, 2–3, 3–0, 0–2, 1–3, 2–4, 3–4), decide whether an Euler path or circuit exists and trace Hierholzer\'s algorithm from the right start (listing 3).' }],
      steps: [
        { text: 'Degrees: 0: 3, 1: 3, 2: 4, 3: 4, 4: 2. All edges are connected. Two odd vertices: an Euler **path** from 0 to 1, no circuit.', state: G(HOUSE_NODES, HOUSE_EDGES, ['0', '1'], false) },
        { text: 'Start at 0. The stack walks 0 → 1 → 2 → 3 → 0 → 2 → 4 → 3 → 1, taking unused edges in adjacency order. At 1 every edge is used: pop 1. Each vertex below on the stack is now also stuck: pop 3, 4, 2, 0, 3, 2, 1, 0.' },
        { text: 'Output in pop order: 1, 3, 4, 2, 0, 3, 2, 1, 0; reversed: 0, 1, 2, 3, 0, 2, 4, 3, 1, all 8 edges, from odd vertex 0 to odd vertex 1. Listing 3 prints the same path. Here the walk never got stuck early; in the directed example of listing 3 it does, and the detour 1 → 3 → 1 is spliced in by the pops.', state: { kind: 'array', values: ['0', '1', '2', '3', '0', '2', '4', '3', '1'] } },
      ],
      takeaway: 'Degrees decide existence and the start; Hierholzer builds the path in linear time.',
    },
    {
      title: 'Edmonds–Karp by hand, and the minimum cut', level: 'easy',
      problem: [{ t: 'p', text: 'Run Edmonds–Karp on s → a 3, s → b 3, a → b 2, a → t 1, b → t 4 (listing 4) and read off a minimum cut.' }],
      steps: [
        { text: 'BFS: s reaches a and b; a reaches t first. Shortest path s, a, t with bottleneck $min(3, 1) = 1$. Flow 1.', state: NET(['s', 'a', 't']) },
        { text: 'Residual: s → a 2, a → t 0. BFS: s, a, b; from b, t. Path s, b, t, bottleneck $min(3, 4) = 3$. Flow 4.', state: NET(['s', 'b', 't']) },
        { text: 'Residual: s → b 0, b → t 1. BFS: s → a (2), a → b (2), b → t (1). Path s, a, b, t, bottleneck 1. Flow 5.', state: NET(['s', 'a', 'b', 't']) },
        { text: 'Residual: s → a 1 → a; a → b 1 → b; b → t 0 and a → t 0. t is unreachable: maximum. Reachable set $S = {s, a, b}$; cut edges a → t (1) and b → t (4): capacity 5 = flow value, as the theorem promises.', state: NET(['s', 'a', 'b']) },
      ],
      takeaway: 'The last failed BFS is not wasted: what it reaches is the source side of a minimum cut, a certificate that the flow is maximum.',
    },
    {
      title: 'Why the inconsistent heuristic goes wrong', level: 'medium',
      problem: [{ t: 'p', text: 'Run A* with a closed set on s → a 1, s → b 3, a → b 1, b → t 3 with $h = (s 0, a 4, b 0, t 0)$, then explain which step of Dijkstra\'s proof fails.' }],
      steps: [
        { text: 'Pop s ($f = 0$). Push a with $f = 1 + 4 = 5$, b with $f = 3 + 0 = 3$.', state: G(AST_NODES, AST_EDGES, ['s']) },
        { text: 'Pop b ($f = 3$, $g = 3$), close it. Push t with $f = 6 + 0 = 6$.', state: G(AST_NODES, AST_EDGES, ['s', 'b']) },
        { text: 'Pop a ($f = 5$). Relaxing a → b gives $g = 2 < 3$, but b is closed: ignored. Pop t ($f = 6$): answer 6. True answer 5.', state: G(AST_NODES, AST_EDGES, ['s', 'b', 'a', 't']) },
        { text: 'In reduced weights $w′(u, v) = w − h(u) + h(v)$, the edge a → b has $1 − 4 + 0 = −3$: a negative edge. Inconsistency is precisely a negative reduced weight, and Dijkstra\'s settled-set proof fails on negative edges (chapter 58). Reopening turns A* into the "lazy" Dijkstra that tolerates them, at a cost.' },
      ],
      takeaway: 'Consistent = non-negative reduced weights = a closed set is safe. Admissible alone guarantees the right answer only if vertices may be re-expanded.',
    },
    {
      title: 'Matching through a flow network', level: 'hard',
      problem: [{ t: 'p', text: 'Left vertices 0–3, right vertices 0–2, allowed pairs (0,0), (0,1), (1,0), (2,1), (2,2), (3,2). Find a maximum matching as a flow and certify it with a cut.' }],
      steps: [
        { text: 'Network: s → l (1), l → r for each pair (1), r → t (1). Every augmenting path has 3 edges at first: s, 0, r0, t; then s, 2, r1, t; then s, 3, r2, t. Flow 3.' },
        { text: 'Edmonds–Karp then looks for more: from s, left 1 (free) → r0 (matched to 0) → backward to left 0 → r1 (matched to 2) → backward to left 2 → r2 (matched to 3) → backward to left 3: no free right vertex reachable. Stop.' },
        { text: 'Matched pairs (middle edges with flow 1): (0, 0), (2, 1), (3, 2), exactly what listing 6 prints. Every right vertex is matched, so no matching can be larger: the cut {everything except t} | {t} has capacity 3, which certifies the maximum.' },
        { text: 'Kuhn\'s algorithm (chapter 56) gives 3 as well: each "re-match the current partner" step is a backward residual edge in this network.' },
      ],
      takeaway: 'Unit capacities + integrality turn flows into choices; the backward edges are exactly the re-matching steps of augmenting-path matching.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Forgetting the backward residual edges', blocks: [
      { t: 'p', text: 'A "max flow" that only pushes along forward edges with spare capacity is a greedy heuristic and can get stuck below the maximum. On s → a, s → b, a → b, a → t, b → t with capacities 1 and the first path s, a, b, t, no forward path remains, yet the maximum is 2 (s, a, t and s, b, t): only the backward edge b → a lets the second path reroute. Every residual edge needs a paired reverse edge; storing them at `e` and `e ^ 1` keeps that cheap.' },
    ] },
    { kind: 'mistake', title: 'Checking degrees but not connectivity (or the reverse)', blocks: [
      { t: 'p', text: 'Two disjoint triangles have all degrees even and no Euler circuit. A connected graph with four odd vertices ($K₄$) has none either. Check both: degrees, and that every edge is in one component (union-find, or Hierholzer\'s "used all edges" test).' },
    ] },
    { kind: 'misconception', title: '"An admissible heuristic is enough for A* with a closed set"', blocks: [
      { t: 'p', text: 'Admissible + closed set can return a wrong answer (6 instead of 5 in listing 2). With a closed set you need **consistency**; with only admissibility you must allow reopening. Most textbook heuristics (Manhattan, straight-line) are consistent, which is why the bug is rare and surprising.' },
    ] },
    { kind: 'mistake', title: 'Greedy "smallest next airport" without Hierholzer\'s stack', blocks: [
      { t: 'p', text: 'Tickets JFK → KUL, JFK → NRT, NRT → JFK. Always flying to the smallest destination goes JFK → KUL and is stuck with two tickets unused. Hierholzer puts KUL at the end: JFK, NRT, JFK, KUL. The post-order output is what makes the greedy choice safe.' },
    ] },
    { kind: 'edge-case', title: 'Parallel and antiparallel edges in a flow network', blocks: [
      { t: 'p', text: 'A capacity matrix `cap[u][v]` merges parallel edges (fine: add their capacities) but confuses an edge $u → v$ with the reverse residual of an edge $v → u$ if both exist. An edge list with explicit reverse ids (listing 4) handles both correctly. Also guard $s = t$ (the flow is undefined; listing 4 assumes $s ≠ t$).' },
    ] },
    { kind: 'mistake', title: 'Counting states too late', blocks: [
      { t: 'p', text: 'A state-space BFS over (cell, keys) on a 30 × 30 grid with 6 keys has $900 · 64 = 57,600$ states: fine. With 20 keys it has $9.4 × 10⁸$: not fine. Compute the count first; if it is too big, the state is wrong or a different algorithm (DP over keys, pruning by dominance) is needed.' },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for max flow when a simpler structure exists', blocks: [
      { t: 'p', text: 'Most interview "assignment" or "matching" problems have $n ≤ 15$ and are meant for bitmask DP or backtracking; most "disjoint paths" questions in trees or grids have direct answers. Mention flow as the general model, then ask about input sizes before writing 60 lines of Edmonds–Karp.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bfs', note: 'State-space BFS over (vertex, extra) is the most interview-relevant idea here; Edmonds–Karp uses BFS to find shortest augmenting paths.' },
    { pattern: 'shortest-path', note: 'A* (guided Dijkstra), lexicographic tuple costs and Pareto labels all extend Dijkstra; constrained paths become state-space Dijkstra.' },
    { pattern: 'dfs', note: 'Hierholzer\'s algorithm is an iterative DFS over edges that outputs vertices at finish time; Kuhn\'s matching is DFS augmenting.' },
    { pattern: 'dp-bitmask', note: 'Visiting all vertices or keys needs a subset in the state: the same (vertex, mask) state space as the TSP DP.' },
    { pattern: 'union-find', note: 'Connectivity of the edge set for Euler existence in one pass.' },
    { pattern: 'greedy', note: 'Choosing the smallest next edge is safe only inside Hierholzer\'s post-order; augmenting paths are a greedy that backward edges make correctable.' },
  ],

  // K — problems
  problems: [
    {
      id: 'advanced-graphs/one-stroke', title: 'Draw it in one stroke', level: 'beginner', patterns: ['union-find', 'dfs'],
      statement: [{ t: 'p', text: 'An undirected drawing has vertices $0 … n − 1$ and line segments `edges` (pairs $(u, v)$; parallel segments and loops allowed). Return whether it can be drawn in one continuous stroke that traces every segment exactly once.' }],
      examples: [
        { input: 'n = 5, edges = the house (0–1, 1–2, 2–3, 3–0, 0–2, 1–3, 2–4, 3–4)', output: 'True', explanation: 'Two odd vertices (0 and 1), connected.' },
        { input: 'n = 4, edges = all six pairs (K₄)', output: 'False', explanation: 'All four vertices have degree 3.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ len(edges) ≤ 2 × 10⁵$'],
      hints: [
        'This asks for an Euler path. What do degrees say?',
        'At most two odd-degree vertices, and every segment in one connected piece. Isolated vertices do not matter.',
        'One pass for degrees, union-find for connectivity of the endpoints.',
      ],
      bruteForce: {
        idea: 'Backtracking: from every start vertex, try every unused edge in turn; succeed when all edges are used.',
        code: `def can_draw(n, edges):
    if not edges:
        return True
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    used = [False] * len(edges)
    def walk(v, left):
        if left == 0:
            return True
        for u, i in adj[v]:
            if not used[i]:
                used[i] = True
                if walk(u, left - 1):
                    return True
                used[i] = False
        return False
    return any(walk(v, len(edges)) for v in range(n) if adj[v])`,
        time: 'exponential in $E$', space: '$O(E)$',
      },
      optimized: {
        idea: 'Euler\'s theorem: count odd degrees and check that all edge endpoints are in one union-find set.',
        code: `def can_draw(n, edges):
    if not edges:
        return True
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    degree = [0] * n
    for u, v in edges:
        degree[u] += 1
        degree[v] += 1
        parent[find(u)] = find(v)
    root = find(edges[0][0])
    if any(degree[v] > 0 and find(v) != root for v in range(n)):
        return False
    return sum(d % 2 for d in degree) in (0, 2)`,
        time: '$O(n + E · α(n))$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'By the undirected Euler theorem, an Euler path (circuit or not) exists iff the edges are connected and the number of odd-degree vertices is 0 or 2. (It is never 1 or any odd number: the degree sum is $2E$.) A loop adds 2 to its vertex\'s degree, which keeps parity, as it should: a loop is traced by leaving and returning. Union-find over endpoints merges every edge\'s ends, so all edges lie in one component iff every vertex with positive degree has the root of the first edge.' },
      ],
      tests: [
        { input: 'can_draw(5, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3), (2, 4), (3, 4)])', expected: 'True' },
        { input: 'can_draw(4, [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)])', expected: 'False' },
        { input: 'can_draw(6, [(0, 1), (1, 2), (2, 0), (3, 4), (4, 5), (5, 3)])', expected: 'False' },
        { input: 'can_draw(3, [])', expected: 'True' },
        { input: 'can_draw(2, [(0, 0), (0, 1)])', expected: 'True' },
      ],
    },
    {
      id: 'advanced-graphs/cheapest-fewest', title: 'Cheapest route, then fewest legs', level: 'easy', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: 'Directed edges `(u, v, cost)` with cost $≥ 0$ on vertices $0 … n − 1$. Among the cheapest routes from `s` to `t`, find one with the fewest edges. Return `(cost, edges)` or `None` if `t` is unreachable.' }],
      examples: [
        { input: 'n = 4, edges = [(0, 1, 1), (1, 3, 1), (0, 2, 1), (2, 1, 0), (0, 3, 2)], s = 0, t = 3', output: '(2, 1)', explanation: 'Cost 2 is possible via 0, 1, 3 (2 edges), 0, 2, 1, 3 (3 edges) or directly (1 edge).' },
        { input: 'n = 2, edges = [], s = 0, t = 1', output: 'None' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤ len(edges) ≤ 5 × 10⁴$', '$0 ≤ cost ≤ 10⁶$'],
      hints: [
        'Two Dijkstras (first cost, then edges among cheapest) work but are fiddly. Can one run compare both?',
        'Use path costs `(cost, edges)` compared lexicographically.',
        'Tuple addition with a non-negative edge tuple `(w, 1)` never decreases a path and preserves order: Dijkstra\'s proof still applies.',
      ],
      bruteForce: {
        idea: 'Enumerate simple paths by DFS and keep the lexicographically smallest `(cost, edges)` (an optimal route never repeats a vertex: a cycle adds ≥ 0 cost and > 0 edges).',
        code: `def cheapest_fewest(n, edges, s, t):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    best = None
    on_path = [False] * n
    def dfs(u, cost, hops):
        nonlocal best
        if u == t:
            if best is None or (cost, hops) < best:
                best = (cost, hops)
            return
        on_path[u] = True
        for v, w in adj[u]:
            if not on_path[v]:
                dfs(v, cost + w, hops + 1)
        on_path[u] = False
    dfs(s, 0, 0)
    return best`,
        time: 'exponential (all simple paths)', space: '$O(n)$',
      },
      optimized: {
        idea: 'Dijkstra with `(cost, edges)` tuples as distances.',
        code: `import heapq

def cheapest_fewest(n, edges, s, t):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    best = [None] * n
    best[s] = (0, 0)
    heap = [((0, 0), s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > best[u]:
            continue
        if u == t:
            return d
        for v, w in adj[u]:
            nd = (d[0] + w, d[1] + 1)
            if best[v] is None or nd < best[v]:
                best[v] = nd
                heapq.heappush(heap, (nd, v))
    return None`,
        time: '$O((n + E) log n)$', space: '$O(n + E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Dijkstra\'s settled-set proof needs two facts about path costs: (1) extending a path never makes its cost smaller, and (2) if $P ≤ Q$ then $P + e ≤ Q + e$. With costs $(c, k)$ compared lexicographically and edge "weights" $(w, 1)$, $w ≥ 0$: (1) $(c + w, k + 1) > (c, k)$; (2) adding the same pair to both sides preserves lexicographic order. So the first time $t$ is popped (non-stale) its tuple is the lexicographic minimum over all $s ⇝ t$ walks, and an optimal walk is a simple path (removing a cycle never increases cost and strictly decreases the edge count), which is what the brute force enumerates.' },
      ],
      tests: [
        { input: 'cheapest_fewest(4, [(0, 1, 1), (1, 3, 1), (0, 2, 1), (2, 1, 0), (0, 3, 2)], 0, 3)', expected: '(2, 1)' },
        { input: 'cheapest_fewest(2, [], 0, 1)', expected: 'None' },
        { input: 'cheapest_fewest(3, [(0, 1, 0), (1, 2, 0), (0, 2, 0)], 0, 2)', expected: '(0, 1)' },
        { input: 'cheapest_fewest(1, [], 0, 0)', expected: '(0, 0)' },
      ],
    },
    {
      id: 'advanced-graphs/reconstruct-itinerary', title: 'Reconstruct the itinerary', level: 'medium', patterns: ['dfs', 'greedy'],
      statement: [{ t: 'p', text: 'Given airline `tickets` as `[from, to]` pairs, all of which belong to one trip starting at `"JFK"`, reconstruct the itinerary that uses every ticket exactly once. If several exist, return the lexicographically smallest (compared as a list of strings). At least one valid itinerary exists.' }],
      examples: [
        { input: 'tickets = [["MUC", "LHR"], ["JFK", "MUC"], ["SFO", "SJC"], ["LHR", "SFO"]]', output: '["JFK", "MUC", "LHR", "SFO", "SJC"]' },
        { input: 'tickets = [["JFK", "KUL"], ["JFK", "NRT"], ["NRT", "JFK"]]', output: '["JFK", "NRT", "JFK", "KUL"]', explanation: 'KUL is smaller than NRT, but flying there first strands the other two tickets.' },
      ],
      constraints: ['$1 ≤ len(tickets) ≤ 300$', 'airport codes are three uppercase letters', 'a valid itinerary from JFK exists'],
      hints: [
        'Airports are vertices, tickets are directed edges (possibly repeated). Using every edge once is an Euler path from JFK.',
        'Greedily taking the smallest destination can strand tickets. Hierholzer\'s algorithm fixes that: dead ends are output last.',
        'Sort each adjacency list in reverse so `pop()` returns the smallest; output on finish; reverse at the end.',
      ],
      bruteForce: {
        idea: 'Backtracking: from the current airport try destinations in sorted order; the first complete itinerary found is the smallest.',
        code: `def find_itinerary(tickets):
    from collections import defaultdict
    adj = defaultdict(list)
    for a, b in sorted(tickets):
        adj[a].append([b, False])
    route = ['JFK']
    def go():
        if len(route) == len(tickets) + 1:
            return True
        for entry in adj[route[-1]]:
            if not entry[1]:
                entry[1] = True
                route.append(entry[0])
                if go():
                    return True
                route.pop()
                entry[1] = False
        return False
    go()
    return route`,
        time: 'exponential in the worst case', space: '$O(E)$',
      },
      optimized: {
        idea: 'Hierholzer with reverse-sorted adjacency lists.',
        code: `from collections import defaultdict

def find_itinerary(tickets):
    out = defaultdict(list)
    for a, b in sorted(tickets, reverse=True):
        out[a].append(b)                   # reverse-sorted: pop() gives the smallest
    stack, route = ['JFK'], []
    while stack:
        while out[stack[-1]]:
            stack.append(out[stack[-1]].pop())
        route.append(stack.pop())
    return route[::-1]`,
        time: '$O(E log E)$ (sorting)', space: '$O(E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Validity.** Hierholzer outputs an Euler path from the start whenever one exists (the theorem\'s splicing argument), and one exists by the problem statement. **Smallest (proof sketch).** At every vertex the walk leaves along its smallest unused ticket. If that ticket leads into a part of the trip from which the walk cannot come back (a dead end), the stack pops that part first, so after the reversal it is placed **after** everything else that leaves this vertex, and in every valid itinerary a dead end must come last. If the walk does come back, taking the smallest ticket first was compatible with finishing. So each position of the route holds the smallest airport that still allows using all tickets, which is the lexicographically smallest itinerary. The argument is a sketch; the brute force (try destinations in sorted order, first complete trip wins) gives the same answers on 2,000 random trips.' },
      ],
      tests: [
        { input: 'find_itinerary([["MUC", "LHR"], ["JFK", "MUC"], ["SFO", "SJC"], ["LHR", "SFO"]])', expected: "['JFK', 'MUC', 'LHR', 'SFO', 'SJC']" },
        { input: 'find_itinerary([["JFK", "KUL"], ["JFK", "NRT"], ["NRT", "JFK"]])', expected: "['JFK', 'NRT', 'JFK', 'KUL']" },
        { input: 'find_itinerary([["JFK", "SFO"], ["JFK", "ATL"], ["SFO", "ATL"], ["ATL", "JFK"], ["ATL", "SFO"]])', expected: "['JFK', 'ATL', 'JFK', 'SFO', 'ATL', 'SFO']" },
      ],
    },
    {
      id: 'advanced-graphs/edge-disjoint-paths', title: 'Maximum number of edge-disjoint paths', level: 'hard', patterns: ['bfs'],
      statement: [{ t: 'p', text: 'A directed graph on vertices $0 … n − 1$ has edges `edges` (pairs; parallel edges are separate). Return the maximum number of paths from `s` to `t` ($s ≠ t$) such that no edge is used by two of them. (By Menger\'s theorem this also equals the minimum number of edges whose removal disconnects `t` from `s`.)' }],
      examples: [
        { input: 'n = 4, edges = [(0, 1), (0, 2), (1, 2), (1, 3), (2, 3)], s = 0, t = 3', output: '2' },
        { input: 'n = 3, edges = [(0, 1), (0, 1), (1, 2)], s = 0, t = 2', output: '1', explanation: 'Both paths would need the single edge 1 → 2.' },
      ],
      constraints: ['$2 ≤ n ≤ 500$', '$0 ≤ len(edges) ≤ 5000$'],
      hints: [
        'Give every edge capacity 1. A flow of value $k$ in which every edge carries 0 or 1 decomposes into $k$ edge-disjoint paths.',
        'So the answer is the maximum flow; Edmonds–Karp with unit capacities needs at most out-degree(s) augmentations.',
        'For a brute force, use the other side of the theorem: try every set $S$ containing $s$ but not $t$ and count edges leaving $S$.',
      ],
      bruteForce: {
        idea: 'Minimum over all $2^(n−2)$ cuts of the number of edges from $S$ to its complement (valid by max-flow min-cut / Menger).',
        code: `from itertools import product

def max_disjoint_paths(n, edges, s, t):
    others = [v for v in range(n) if v not in (s, t)]
    best = len(edges)
    for choice in product((False, True), repeat=len(others)):
        S = {s} | {v for v, inside in zip(others, choice) if inside}
        best = min(best, sum(1 for u, v in edges if u in S and v not in S))
    return best`,
        time: '$O(2^(n−2) · E)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Unit-capacity Edmonds–Karp: each augmentation adds one more path.',
        code: `from collections import deque

def max_disjoint_paths(n, edges, s, t):
    graph = [[] for _ in range(n)]
    to, cap = [], []
    for u, v in edges:
        graph[u].append(len(to)); to.append(v); cap.append(1)
        graph[v].append(len(to)); to.append(u); cap.append(0)
    paths = 0
    while True:
        parent = [-1] * n
        parent[s] = -2
        queue = deque([s])
        while queue and parent[t] == -1:
            u = queue.popleft()
            for e in graph[u]:
                if cap[e] > 0 and parent[to[e]] == -1:
                    parent[to[e]] = e
                    queue.append(to[e])
        if parent[t] == -1:
            return paths
        v = t
        while v != s:
            cap[parent[v]] -= 1
            cap[parent[v] ^ 1] += 1
            v = to[parent[v] ^ 1]
        paths += 1`,
        time: '$O(E · min(out(s), in(t)))$, at most $O(E²)$', space: '$O(n + E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Paths ↔ flows.** $k$ edge-disjoint paths give a 0/1 flow of value $k$. Conversely, an integral flow of value $k$ with unit capacities decomposes into $k$ edge-disjoint $s ⇝ t$ paths: follow flow-carrying edges from $s$ (conservation guarantees you can always continue until $t$; remove any cycle you meet), delete the path\'s edges and repeat. By integrality, the maximum flow is achieved by such a 0/1 flow, so the answer is the max-flow value. **Bound:** each augmentation adds 1 and the value is at most out-degree(s), so at most that many BFS passes of $O(n + E)$. **Brute force:** max flow = min cut capacity (theorem), and with unit capacities a cut\'s capacity is its number of crossing edges; the two were fuzzed against each other on 3,000 random graphs.' },
      ],
      tests: [
        { input: 'max_disjoint_paths(4, [(0, 1), (0, 2), (1, 2), (1, 3), (2, 3)], 0, 3)', expected: '2' },
        { input: 'max_disjoint_paths(3, [(0, 1), (0, 1), (1, 2)], 0, 2)', expected: '1' },
        { input: 'max_disjoint_paths(3, [(1, 0), (2, 1)], 0, 2)', expected: '0' },
        { input: 'max_disjoint_paths(4, [(0, 1), (1, 2), (2, 3), (0, 2), (1, 3), (0, 3)], 0, 3)', expected: '3' },
      ],
    },
    {
      id: 'advanced-graphs/visit-all-nodes', title: 'Shortest path visiting all nodes', level: 'interview', patterns: ['bfs', 'dp-bitmask', 'bit-manipulation'],
      statement: [{ t: 'p', text: 'An undirected, connected graph with $n$ nodes is given as adjacency lists `graph`. Return the length (number of edges) of the shortest walk that visits every node. You may start and stop anywhere, revisit nodes and reuse edges.' }],
      examples: [
        { input: 'graph = [[1, 2, 3], [0], [0], [0]]', output: '4', explanation: '1, 0, 2, 0, 3.' },
        { input: 'graph = [[1], [0, 2, 4], [1, 3, 4], [2], [1, 2]]', output: '4', explanation: '0, 1, 4, 2, 3.' },
      ],
      constraints: ['$1 ≤ n ≤ 12$', 'the graph is connected'],
      hints: [
        'Is the current node enough to know what remains? No: the set of visited nodes matters too.',
        'State = (node, visited mask): $n · 2ⁿ$ states, 49,152 for $n = 12$. Moves cost 1, so BFS.',
        'Start from every node at once (multi-source); stop at the first state whose mask has all $n$ bits.',
      ],
      bruteForce: {
        idea: 'BFS distances between all pairs, then try every order of first visits: the walk length is the sum of distances between consecutive nodes.',
        code: `from collections import deque
from itertools import permutations

def shortest_path_length(graph):
    n = len(graph)
    dist = []
    for s in range(n):
        d = [-1] * n
        d[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in graph[u]:
                if d[v] == -1:
                    d[v] = d[u] + 1
                    queue.append(v)
        dist.append(d)
    return min(sum(dist[p[i]][p[i + 1]] for i in range(n - 1)) for p in permutations(range(n)))`,
        time: '$O(n! · n)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Multi-source BFS over (node, visited mask).',
        code: `from collections import deque

def shortest_path_length(graph):
    n = len(graph)
    full = (1 << n) - 1
    seen = [[False] * (1 << n) for _ in range(n)]
    queue = deque()
    for v in range(n):
        seen[v][1 << v] = True
        queue.append((v, 1 << v, 0))
    while queue:
        v, mask, d = queue.popleft()
        if mask == full:
            return d
        for u in graph[v]:
            m = mask | (1 << u)
            if not seen[u][m]:
                seen[u][m] = True
                queue.append((u, m, d + 1))`,
        time: '$O(2ⁿ · n²)$ (states × neighbours)', space: '$O(n · 2ⁿ)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** After a walk prefix, everything that matters for the rest is the current node and which nodes have been visited; two prefixes with the same pair have the same set of possible completions. A walk is a path in the state graph whose edges are moves (cost 1), and it visits all nodes iff it reaches a state with the full mask. **BFS** from all one-node states gives the minimum number of moves to any full-mask state (layer invariant). **Brute force:** for an optimal walk, list nodes in order of first visit; between consecutive first visits the walk spends at least their distance, and walking shortest paths between them achieves the sum, so the minimum over orders is the answer. The two were fuzzed on 1,500 random connected graphs with $n ≤ 7$. **Interview script:** say the state and the count ($12 · 4096 = 49,152$) before coding.' },
      ],
      tests: [
        { input: 'shortest_path_length([[1, 2, 3], [0], [0], [0]])', expected: '4' },
        { input: 'shortest_path_length([[1], [0, 2, 4], [1, 3, 4], [2], [1, 2]])', expected: '4' },
        { input: 'shortest_path_length([[]])', expected: '0' },
        { input: 'shortest_path_length([[1, 2], [0, 2], [0, 1]])', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-euler', prompt: [{ t: 'p', text: 'A connected undirected graph has degrees 2, 3, 4, 3, 2. What is true?' }], options: [
        { text: 'An Euler path exists, from one degree-3 vertex to the other; no Euler circuit', correct: true, why: 'Exactly two odd vertices: an Euler path between them, and odd vertices rule out a circuit.' },
        { text: 'An Euler circuit exists', correct: false, why: 'A circuit needs every degree even.' },
        { text: 'No Euler path exists because degree 4 is too high', correct: false, why: 'Large even degrees are fine; only parity matters (with connectivity).' },
        { text: 'It depends on the edge order', correct: false, why: 'Existence depends only on degrees and connectivity.' },
      ] },
      { type: 'truefalse', id: 'kc-admissible', prompt: [{ t: 'p', text: 'Every consistent heuristic is admissible, and every admissible heuristic is consistent.' }], answer: false, why: 'Consistent ⇒ admissible (telescope along a shortest path), but not the converse: $h(a) = 4$, $h(b) = 0$ with edge a → b of weight 1 is admissible and inconsistent.' },
      { type: 'short', id: 'kc-cut', prompt: [{ t: 'p', text: 'In the running network (s → a 3, s → b 3, a → b 2, a → t 1, b → t 4), what is the capacity of the cut with $S = {s, a}$?' }], accept: ['6'], why: 'Edges from {s, a} to {b, t}: s → b 3, a → b 2, a → t 1. Total 6. (The minimum cut is {s, a, b} with 5.)' },
      { type: 'mcq', id: 'kc-states', prompt: [{ t: 'p', text: 'Shortest walk visiting all 10 nodes of a graph with BFS over (node, visited mask). How many states?' }], options: [
        { text: '10 · 2¹⁰ = 10,240', correct: true, why: 'One state per node and subset.' },
        { text: '10! = 3,628,800', correct: false, why: 'That counts orders; the state forgets the order, which is why it is smaller.' },
        { text: '2¹⁰ = 1,024', correct: false, why: 'The current node is part of the state too.' },
        { text: '10² = 100', correct: false, why: 'Pairs of nodes cannot tell which nodes were visited.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-backward', prompt: [{ t: 'p', text: 'Why does the residual graph contain backward edges $v → u$ with capacity $f(u, v)$?' }], options: [
        { text: 'So that later augmenting paths can cancel flow sent earlier, which is what makes "no augmenting path" imply "maximum"', correct: true, why: 'Without them a bad first path can block the optimum; the max-flow min-cut proof uses them to show T→S edges carry no flow.' },
        { text: 'To make the graph undirected', correct: false, why: 'Capacities are still directed; the backward edge exists only to undo flow.' },
        { text: 'To store the flow for output only', correct: false, why: 'They are used by the search, not only for bookkeeping.' },
        { text: 'Because BFS needs every edge in both directions', correct: false, why: 'BFS works on any directed graph.' },
      ] },
      { type: 'complexity', id: 'cx-ek', prompt: [{ t: 'p', text: 'Edmonds–Karp worst-case time on a network with $V$ vertices and $E$ edges:' }], options: [
        { text: '$O(V E²)$', correct: true, why: '$O(V E)$ augmentations (each edge critical at most $V/2$ times) times $O(E)$ per BFS.' },
        { text: '$O(E · |f*|)$', correct: false, why: 'That is generic Ford–Fulkerson; shortest paths make the bound independent of capacities.' },
        { text: '$O((V + E) log V)$', correct: false, why: 'That is one Dijkstra run, not a max-flow algorithm.' },
        { text: '$O(E √V)$', correct: false, why: 'That is Hopcroft–Karp (or Dinic) on unit-capacity networks.' },
      ] },
      { type: 'mcq', id: 'mcq-mincut', prompt: [{ t: 'p', text: 'After Edmonds–Karp finishes, how do you obtain a minimum cut?' }], options: [
        { text: 'Take $S$ = vertices reachable from $s$ in the final residual graph; the cut edges are those from $S$ to the rest', correct: true, why: 'Every such edge is saturated and every edge back into $S$ is empty, so $c(S, T) = |f|$.' },
        { text: 'Take the edges of the last augmenting path', correct: false, why: 'Those edges form a path, not a cut, and need not be saturated.' },
        { text: 'Take all saturated edges', correct: false, why: 'Saturated edges can lie inside $S$ or $T$; their total can exceed the min cut.' },
        { text: 'Run a second max flow from $t$ to $s$', correct: false, why: 'Unnecessary; the last BFS already gives $S$.' },
      ] },
      { type: 'mcq', id: 'mcq-itinerary', prompt: [{ t: 'p', text: 'Tickets JFK → KUL, JFK → NRT, NRT → JFK. Why does "always fly to the smallest destination" fail, and how does Hierholzer fix it?' }], options: [
        { text: 'KUL is a dead end; Hierholzer outputs dead ends when stuck, so after reversal KUL comes last', correct: true, why: 'Post-order output places the stuck part at the end of the route: JFK, NRT, JFK, KUL.' },
        { text: 'KUL is not reachable', correct: false, why: 'It is reachable directly; the problem is that nothing comes after it.' },
        { text: 'Lexicographic order should be reversed', correct: false, why: 'The smallest valid itinerary is still wanted; reverse sorting only makes `pop()` return the smallest.' },
        { text: 'The degrees are unbalanced, so no itinerary exists', correct: false, why: 'JFK has out − in = 1 and KUL in − out = 1: a valid Euler path exists.' },
      ] },
      { type: 'mcq', id: 'mcq-constrained', prompt: [{ t: 'p', text: 'Routes s→t: (cost 10, time 1), (2, 10), (8, 4). Which approach finds the cheapest route with time ≤ 5?' }], options: [
        { text: 'Search over (vertex, time used), or keep Pareto labels and filter by time', correct: true, why: 'The answer (8, 4) is neither the cheapest nor the fastest; the second resource must be in the state.' },
        { text: 'Dijkstra on cost, then check the time of the result', correct: false, why: 'The cheapest route (2, 10) is too slow; nothing else is kept.' },
        { text: 'Dijkstra on time', correct: false, why: 'Returns (10, 1), feasible but not cheapest.' },
        { text: 'Dijkstra on cost + time', correct: false, why: 'Sums are 11, 12, 12: picks (10, 1) and ignores the constraint.' },
      ] },
      { type: 'trace', id: 'trace-hierholzer', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import defaultdict

edges = [(0, 1), (1, 2), (2, 0), (0, 3), (3, 0)]
out = defaultdict(list)
for u, v in sorted(edges, reverse=True):
    out[u].append(v)
stack, path = [0], []
while stack:
    v = stack[-1]
    if out[v]:
        stack.append(out[v].pop())
    else:
        path.append(stack.pop())
print(path[::-1])`, answer: '[0, 1, 2, 0, 3, 0]', why: 'Smallest-first from 0: 0 → 1 → 2 → 0, then 0 → 3 → 0; 0 is then stuck and everything pops: 0, 3, 0, 2, 1, 0, reversed [0, 1, 2, 0, 3, 0].' },
    ],
    conceptual: [
      { id: 'con-euler', question: 'State and prove the condition for an Euler circuit in a connected undirected graph, and explain how Hierholzer\'s algorithm implements the sufficiency proof.',
        modelAnswer: [
          { t: 'p', text: '**Condition:** every vertex has even degree (edges connected). **Necessity:** each pass through a vertex uses two of its edges, and in a circuit the start and end pair up too, so degrees are even. **Sufficiency:** from any vertex, walk along unused edges; on entering a vertex other than the start, an odd number of its edges are used, so one remains: the walk can only stop at the start, giving a closed walk. If edges remain, connectivity gives a vertex on the walk with unused edges; the unused edges still have even degrees, so another closed walk starts and ends there; splice it in. **Hierholzer** keeps the current walk on a stack, extends it while the top has unused edges, and pops a vertex to the output when it is stuck; popping and continuing from the vertex below is exactly splicing a new closed walk at that vertex, and reversing the output produces the spliced circuit. $O(V + E)$.' },
        ],
        rubric: ['Correct condition including connectivity', 'Necessity by pairing edges at each pass', 'Stuck-only-at-start argument', 'Splicing via connectivity and even residual degrees', 'Maps stack/pop to splicing'] },
      { id: 'con-maxflow', question: 'Prove the max-flow min-cut theorem: no augmenting path ⇒ the flow equals the capacity of some cut ⇒ the flow is maximum.',
        modelAnswer: [
          { t: 'p', text: '**Lemma:** for any cut $(S, T)$, $|f| = f(S → T) − f(T → S)$ (sum conservation over $S$; internal edges cancel), so $|f| ≤ c(S, T)$. **No augmenting path ⇒ cut:** let $S$ be the vertices reachable from $s$ in $G_f$; $t ∉ S$. An edge $u → v$ with $u ∈ S$, $v ∉ S$ must have zero residual, so $f(u, v) = c(u, v)$. An edge $v → u$ with $v ∉ S$, $u ∈ S$ must have $f = 0$, else the backward residual $u → v$ would make $v$ reachable. So $|f| = c(S, T)$. **Cut ⇒ maximum:** every flow is at most $c(S, T) = |f|$. Hence max flow = min cut.' },
        ],
        rubric: ['Flow-across-a-cut lemma with proof', 'Weak duality', 'S = residual-reachable set', 'Saturated forward and empty backward crossing edges', 'Conclusion max flow = min cut'] },
      { id: 'con-ek', question: 'Justify the $O(V E²)$ bound for Edmonds–Karp. Why does choosing shortest augmenting paths matter?',
        modelAnswer: [
          { t: 'p', text: 'Generic Ford–Fulkerson is bounded only by the flow value ($2C$ augmentations on the diamond). With shortest paths: (1) residual BFS distances never decrease, because every new residual edge is the reverse of a shortest-path edge and goes down one level, and old edges go up at most one level, so no path can get shorter; (2) when $u → v$ is critical, $d(v) = d(u) + 1$; to be critical again, flow must first go back along $v → u$ on a shortest path, so $d(u)$ has grown by at least 2; distances are below $V$, so each of the at most $2E$ residual edges is critical $O(V)$ times. Each augmentation has a critical edge: $O(V E)$ augmentations, each a BFS of $O(E)$: $O(V E²)$, independent of capacities.' },
        ],
        rubric: ['Bad case for arbitrary paths', 'Monotone distances with reason', 'Critical edge argument (+2)', 'Counts augmentations O(VE) and BFS O(E)'] },
    ],
    codingExercises: [
      { id: 'ex-euler-directed', prompt: [{ t: 'p', text: 'Write `euler_path(edges)` for a directed graph given as a list of `(u, v)` pairs: return a list of vertices that uses every edge exactly once, or `None` if impossible (return `[]` for no edges). The tests check your answer with the provided `is_euler_path` helper, since several answers may be valid.' }],
        starterCode: `from collections import Counter

def is_euler_path(edges, path):
    if path is None:
        return False
    if not edges:
        return path == []
    return Counter(zip(path, path[1:])) == Counter(edges)

def euler_path(edges):
    # your code here
    pass`,
        solution: `from collections import Counter, defaultdict

def is_euler_path(edges, path):
    if path is None:
        return False
    if not edges:
        return path == []
    return Counter(zip(path, path[1:])) == Counter(edges)

def euler_path(edges):
    if not edges:
        return []
    out = defaultdict(list)
    balance = defaultdict(int)
    for u, v in edges:
        out[u].append(v)
        balance[u] += 1
        balance[v] -= 1
    starts = [v for v, b in balance.items() if b == 1]
    if any(abs(b) > 1 for b in balance.values()) or len(starts) > 1:
        return None
    start = starts[0] if starts else edges[0][0]
    stack, path = [start], []
    while stack:
        if out[stack[-1]]:
            stack.append(out[stack[-1]].pop())
        else:
            path.append(stack.pop())
    return path[::-1] if len(path) == len(edges) + 1 else None`,
        tests: [
          { input: 'is_euler_path([(0, 1), (1, 2), (2, 0), (1, 3), (3, 1)], euler_path([(0, 1), (1, 2), (2, 0), (1, 3), (3, 1)]))', expected: 'True' },
          { input: 'euler_path([(0, 1), (2, 3)])', expected: 'None' },
          { input: 'euler_path([(0, 1), (0, 2)])', expected: 'None' },
          { input: 'is_euler_path([("x", "y"), ("y", "x"), ("x", "y")], euler_path([("x", "y"), ("y", "x"), ("x", "y")]))', expected: 'True' },
          { input: 'euler_path([])', expected: '[]' },
        ] },
      { id: 'ex-max-flow', prompt: [{ t: 'p', text: 'Write `max_flow_value(n, edges, s, t)`: the maximum flow value from `s` to `t` ($s ≠ t$) in a network with directed edges `(u, v, capacity)` on vertices $0 … n − 1$ (parallel and antiparallel edges allowed). Use Edmonds–Karp.' }],
        starterCode: `def max_flow_value(n, edges, s, t):
    # your code here
    pass`,
        solution: `from collections import deque

def max_flow_value(n, edges, s, t):
    graph = [[] for _ in range(n)]
    to, cap = [], []
    for u, v, c in edges:
        graph[u].append(len(to)); to.append(v); cap.append(c)
        graph[v].append(len(to)); to.append(u); cap.append(0)
    total = 0
    while True:
        parent = [-1] * n
        parent[s] = -2
        queue = deque([s])
        while queue and parent[t] == -1:
            u = queue.popleft()
            for e in graph[u]:
                if cap[e] > 0 and parent[to[e]] == -1:
                    parent[to[e]] = e
                    queue.append(to[e])
        if parent[t] == -1:
            return total
        b, v = float('inf'), t
        while v != s:
            b = min(b, cap[parent[v]])
            v = to[parent[v] ^ 1]
        v = t
        while v != s:
            cap[parent[v]] -= b
            cap[parent[v] ^ 1] += b
            v = to[parent[v] ^ 1]
        total += b`,
        tests: [
          { input: 'max_flow_value(4, [(0, 1, 3), (0, 2, 3), (1, 2, 2), (1, 3, 1), (2, 3, 4)], 0, 3)', expected: '5' },
          { input: 'max_flow_value(6, [(0, 1, 16), (0, 2, 13), (1, 2, 10), (2, 1, 4), (1, 3, 12), (3, 2, 9), (2, 4, 14), (4, 3, 7), (3, 5, 20), (4, 5, 4)], 0, 5)', expected: '23' },
          { input: 'max_flow_value(3, [(0, 1, 5)], 0, 2)', expected: '0' },
          { input: 'max_flow_value(2, [(0, 1, 2), (1, 0, 9), (0, 1, 3)], 0, 1)', expected: '5' },
        ] },
      { id: 'ex-min-cut', prompt: [{ t: 'p', text: 'Write `min_cut(n, edges, s, t)`: run a maximum flow, let $S$ be the set of vertices reachable from `s` in the final residual graph, and return `(value, cut)` where `cut` is the sorted list of indices $i$ of input edges `edges[i] = (u, v, c)` with $u ∈ S$ and $v ∉ S$. (This $S$ is the same for every maximum flow, so the answer is well defined.)' }],
        starterCode: `def min_cut(n, edges, s, t):
    # your code here
    pass`,
        solution: `from collections import deque

def min_cut(n, edges, s, t):
    graph = [[] for _ in range(n)]
    to, cap = [], []
    for u, v, c in edges:
        graph[u].append(len(to)); to.append(v); cap.append(c)
        graph[v].append(len(to)); to.append(u); cap.append(0)
    total = 0
    while True:
        parent = [-1] * n
        parent[s] = -2
        queue = deque([s])
        while queue:                       # full BFS: the last one marks S
            u = queue.popleft()
            for e in graph[u]:
                if cap[e] > 0 and parent[to[e]] == -1:
                    parent[to[e]] = e
                    queue.append(to[e])
        if parent[t] == -1:
            S = {v for v in range(n) if parent[v] != -1}
            cut = [i for i, (u, v, c) in enumerate(edges) if u in S and v not in S]
            return total, cut
        b, v = float('inf'), t
        while v != s:
            b = min(b, cap[parent[v]])
            v = to[parent[v] ^ 1]
        v = t
        while v != s:
            cap[parent[v]] -= b
            cap[parent[v] ^ 1] += b
            v = to[parent[v] ^ 1]
        total += b`,
        tests: [
          { input: 'min_cut(4, [(0, 1, 3), (0, 2, 3), (1, 2, 2), (1, 3, 1), (2, 3, 4)], 0, 3)', expected: '(5, [3, 4])' },
          { input: 'min_cut(3, [(0, 1, 1), (1, 2, 5)], 0, 2)', expected: '(1, [0])' },
          { input: 'min_cut(3, [(0, 1, 5), (1, 2, 1)], 0, 2)', expected: '(1, [1])' },
          { input: 'min_cut(2, [], 0, 1)', expected: '(0, [])' },
        ] },
    ],
    masteryChallenge: {
      id: 'advanced-graphs/crack-the-safe', title: 'Cracking the safe (a de Bruijn sequence)', level: 'hard', patterns: ['dfs', 'greedy'],
      statement: [
        { t: 'p', text: 'A safe opens when the last $n$ digits typed equal the password, a string of $n$ digits from `0 … k − 1`. Return a shortest string that is guaranteed to open the safe, i.e. that contains every one of the $kⁿ$ possible passwords as a substring. The tests check your string with the provided `covers_all` helper and its length.' },
        { t: 'p', text: 'Explain why the minimum length is $kⁿ + n − 1$ and why your construction always reaches it.' },
      ],
      examples: [
        { input: 'n = 1, k = 2', output: '"10" (or "01")' },
        { input: 'n = 2, k = 2', output: '"01100" (or any string of length 5 containing 00, 01, 10, 11)' },
      ],
      constraints: ['$1 ≤ n ≤ 4$', '$1 ≤ k ≤ 10$', '$kⁿ ≤ 4096$'],
      hints: [
        'Each new digit after the first $n − 1$ creates at most one new length-$n$ window, so the length is at least $kⁿ + n − 1$.',
        'Make every $(n − 1)$-digit string a vertex and every $n$-digit password an edge from its first $n − 1$ digits to its last $n − 1$ digits. Typing a digit = walking an edge.',
        'Every vertex has $k$ out-edges and $k$ in-edges and the graph is connected: an Euler circuit uses every password once. Hierholzer, iteratively, writing the digit of each edge.',
      ],
      bruteForce: {
        idea: 'Backtracking: extend the string one digit at a time, never repeating a password window, until all $kⁿ$ windows are seen.',
        code: `def covers_all(s, n, k):
    from itertools import product
    return all(''.join(p) in s for p in product('0123456789'[:k], repeat=n))

def crack_safe(n, k):
    total = k ** n
    start = '0' * n
    seen = {start}
    out = [start]
    def extend(window):
        if len(seen) == total:
            return True
        for d in map(str, range(k)):
            nxt = (window + d)[-n:]
            if nxt not in seen:
                seen.add(nxt)
                out.append(d)
                if extend(nxt):
                    return True
                out.pop()
                seen.remove(nxt)
        return False
    extend(start)
    return ''.join(out)`,
        time: 'exponential in the worst case (a Hamiltonian-path search over windows)', space: '$O(kⁿ)$',
      },
      optimized: {
        idea: 'Hierholzer on the de Bruijn graph: vertices are $(n − 1)$-digit strings, each digit is an out-edge.',
        code: `def covers_all(s, n, k):
    from itertools import product
    return all(''.join(p) in s for p in product('0123456789'[:k], repeat=n))

def crack_safe(n, k):
    if n == 1:
        return ''.join(map(str, range(k)))
    start = '0' * (n - 1)
    next_digit = {}                        # how many out-edges of each vertex are used
    stack, digits = [(start, '')], []
    while stack:
        node, d = stack[-1]
        i = next_digit.get(node, 0)
        if i < k:                          # take the unused edge labelled i
            next_digit[node] = i + 1
            stack.append(((node + str(i))[1:], str(i)))
        else:
            stack.pop()
            digits.append(d)               # post-order: the edge's digit
    return start + ''.join(reversed(digits))`,
        time: '$O(n · kⁿ)$ (each of the $kⁿ$ edges once, strings of length $n$)', space: '$O(n · kⁿ)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lower bound.** A string of length $L$ has $L − n + 1$ windows of length $n$; to contain $kⁿ$ distinct passwords it needs $L − n + 1 ≥ kⁿ$.' },
        { t: 'p', text: '**Graph.** Vertices: the $k^(n−1)$ strings of length $n − 1$. Each password $p = a₁…aₙ$ is an edge from $a₁…aₙ₋₁$ to $a₂…aₙ$. Every vertex has exactly $k$ out-edges (append any digit) and $k$ in-edges (prepend any digit), and any vertex reaches any other by typing its digits, so the graph is strongly connected: by the directed Euler theorem an Euler circuit exists. **Construction.** Writing the start vertex and then the digit of each edge along a walk produces a string whose windows are exactly the edges walked. An Euler circuit walks each of the $kⁿ$ edges once, so the string has length $(n − 1) + kⁿ$ and contains every password: optimal. Hierholzer\'s stack produces the circuit\'s edges in reverse post-order; the empty digit of the start entry is popped last and contributes nothing. For $n = 1$ there is one vertex (the empty string) with $k$ loops, and the answer is simply all digits.' },
      ],
      tests: [
        { input: 'covers_all(crack_safe(1, 2), 1, 2), len(crack_safe(1, 2))', expected: '(True, 2)' },
        { input: 'covers_all(crack_safe(2, 2), 2, 2), len(crack_safe(2, 2))', expected: '(True, 5)' },
        { input: 'covers_all(crack_safe(3, 2), 3, 2), len(crack_safe(3, 2))', expected: '(True, 10)' },
        { input: 'covers_all(crack_safe(2, 3), 2, 3), len(crack_safe(2, 3))', expected: '(True, 10)' },
        { input: 'covers_all(crack_safe(1, 1), 1, 1), len(crack_safe(1, 1))', expected: '(True, 1)' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**State-space search:** state = everything the future depends on (vertex + bitmask, keys, removals). Count states first ($V · 2^V$ for visit-all); BFS for unit moves, Dijkstra for weights.',
      '**A*:** key $g + h$. Admissible: $h ≤ δ(·, t)$. Consistent: $h(u) ≤ w(u, v) + h(v)$, $h(t) = 0$; consistent ⇒ admissible. Consistent = non-negative reduced weights = closed set safe. Admissible only: reopen vertices (closed set gave 6 instead of 5). Overestimating: wrong.',
      '**Multi-criteria:** lexicographic tuples work in Dijkstra; Pareto labels give all trade-offs; "cheapest within a time limit" is NP-hard, pseudo-polynomial via (vertex, time) states.',
      '**Euler:** undirected: connected edges + 0 odd vertices (circuit) or 2 (path between them). Directed: balanced, or one $+1$ start and one $−1$ end, + weak connectivity. **Hierholzer:** stack, take unused edges, pop when stuck, reverse: $O(V + E)$; reverse-sorted adjacency gives the smallest itinerary.',
      '**Max flow:** capacity + conservation; residual graph with backward edges; augment along $s ⇝ t$ paths. Ford–Fulkerson $O(E · |f*|)$ ($2C$ on the diamond). **Edmonds–Karp** (BFS) $O(V E²)$: distances never decrease, each edge critical ≤ $V/2$ times.',
      '**Max-flow min-cut:** $|f| ≤ c(S, T)$ always; no augmenting path ⇒ $S$ = residual-reachable set is a cut with $c(S, T) = |f|$. Integral capacities ⇒ integral max flow.',
      '**Matching:** unit network s → L → R → t; max flow = max matching; Kuhn = Ford–Fulkerson with DFS. **Hopcroft–Karp** $O(E √V)$; **Hungarian** $O(n³)$ for assignment (statements).',
      '**Interviews:** state-space BFS is common; Euler itineraries occasional; A* as a follow-up; flows and matching rare: recognise, model, ask about sizes.',
    ],
    complexity: [
      { operation: 'visit-all BFS', worst: '$O(2^V · (V + E))$', space: '$O(V · 2^V)$', why: 'States × moves.' },
      { operation: 'Hierholzer', worst: '$O(V + E)$', space: '$O(V + E)$', why: 'Each edge once.' },
      { operation: 'Edmonds–Karp', worst: '$O(V E²)$', space: '$O(V + E)$', why: '$O(V E)$ BFS augmentations.' },
      { operation: 'Hopcroft–Karp', worst: '$O(E √V)$', space: '$O(V + E)$', why: '$O(√V)$ phases.' },
    ],
    templates: [
      { id: 'tpl-hierholzer', title: 'Hierholzer (directed, smallest-first)', code: `from collections import defaultdict

def euler_from(start, edges):
    out = defaultdict(list)
    for u, v in sorted(edges, reverse=True):
        out[u].append(v)                   # pop() returns the smallest
    stack, path = [start], []
    while stack:
        if out[stack[-1]]:
            stack.append(out[stack[-1]].pop())
        else:
            path.append(stack.pop())
    return path[::-1]                      # check len == len(edges) + 1

print(euler_from('JFK', [('JFK', 'KUL'), ('JFK', 'NRT'), ('NRT', 'JFK')]))
# ['JFK', 'NRT', 'JFK', 'KUL']` },
      { id: 'tpl-ek', title: 'Edmonds–Karp (edge list with paired reverse edges)', code: `from collections import deque

def max_flow(n, edges, s, t):
    graph = [[] for _ in range(n)]
    to, cap = [], []
    for u, v, c in edges:
        graph[u].append(len(to)); to.append(v); cap.append(c)
        graph[v].append(len(to)); to.append(u); cap.append(0)
    total = 0
    while True:
        parent = [-1] * n
        parent[s] = -2
        queue = deque([s])
        while queue and parent[t] == -1:
            u = queue.popleft()
            for e in graph[u]:
                if cap[e] > 0 and parent[to[e]] == -1:
                    parent[to[e]] = e
                    queue.append(to[e])
        if parent[t] == -1:
            return total                   # parent != -1 marks the min-cut side
        b, v = float('inf'), t
        while v != s:
            b = min(b, cap[parent[v]])
            v = to[parent[v] ^ 1]
        v = t
        while v != s:
            cap[parent[v]] -= b
            cap[parent[v] ^ 1] += b
            v = to[parent[v] ^ 1]
        total += b

print(max_flow(4, [(0, 1, 3), (0, 2, 3), (1, 2, 2), (1, 3, 1), (2, 3, 4)], 0, 3))
# 5` },
      { id: 'tpl-state-bfs', title: 'BFS over (vertex, mask)', code: `from collections import deque

def visit_all(graph):
    n = len(graph)
    full = (1 << n) - 1
    seen = {(v, 1 << v) for v in range(n)}
    queue = deque((v, 1 << v, 0) for v in range(n))
    while queue:
        v, mask, d = queue.popleft()
        if mask == full:
            return d
        for u in graph[v]:
            state = (u, mask | 1 << u)
            if state not in seen:
                seen.add(state)
                queue.append((*state, d + 1))

print(visit_all([[1, 2, 3], [0], [0], [0]]))
# 4` },
    ],
  },

  flashcards: [
    { id: 'fc-state', front: 'State-space search recipe?', back: 'State = everything the future depends on; count states; BFS (unit) or Dijkstra (weights) on the implicit graph.' },
    { id: 'fc-admissible', front: 'Admissible vs consistent heuristic?', back: 'Admissible: h ≤ true remaining distance. Consistent: h(u) ≤ w(u, v) + h(v), h(t) = 0. Consistent ⇒ admissible.' },
    { id: 'fc-closed', front: 'When is a closed set safe in A*?', back: 'With a consistent h (non-negative reduced weights). Admissible only: allow reopening.' },
    { id: 'fc-pareto', front: 'Cheapest path within a time limit?', back: 'NP-hard in general; state (vertex, time used) or Pareto labels; neither cheapest nor fastest alone works.' },
    { id: 'fc-euler-u', front: 'Undirected Euler conditions?', back: 'Edges connected; 0 odd vertices → circuit, 2 → path between them.' },
    { id: 'fc-euler-d', front: 'Directed Euler conditions?', back: 'All in = out (circuit) or one out − in = 1 start and one in − out = 1 end; weakly connected edges.' },
    { id: 'fc-hierholzer', front: 'Hierholzer in one line?', back: 'Stack walk along unused edges; pop to output when stuck; reverse. O(V + E).' },
    { id: 'fc-residual', front: 'Residual graph?', back: 'Forward capacity c − f, backward capacity f (to cancel). Augmenting path = s→t path with positive residuals.' },
    { id: 'fc-ek', front: 'Edmonds–Karp bound and why?', back: 'O(VE²): BFS distances never decrease; each edge critical ≤ V/2 times; O(VE) augmentations × O(E).' },
    { id: 'fc-mfmc', front: 'Max-flow min-cut?', back: 'Max flow = min cut. S = vertices reachable in the final residual graph; crossing edges saturated.' },
    { id: 'fc-matching', front: 'Bipartite matching as flow?', back: 's → L (1), L → R (1), R → t (1). Max flow = max matching (integrality). Kuhn = FF with DFS.' },
    { id: 'fc-hk', front: 'Hopcroft–Karp and Hungarian?', back: 'HK: O(E√V) via phases of disjoint shortest augmenting paths. Hungarian: assignment in O(n³).' },
  ],
};
