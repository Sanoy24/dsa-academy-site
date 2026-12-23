// Chapter 54 · Topological Sort. Data only (schema v1).
// Builds on chapter 50 (graph-basics: vocabulary, in-degrees, adjacency lists, reachability) and on
// the cycle-detection chapter for the idea of a directed cycle. Everything this chapter needs from DFS
// (white/grey/black states, why a grey hit means a cycle) is re-derived here so it stands on its own.
// Contents: definition, existence iff DAG (source lemma + induction), Kahn's algorithm with cycle
// detection by count (and which vertices are left over), DFS finishing order with proof, iterative DFS,
// lexicographically smallest order with a heap (greedy proof), uniqueness test, DP over a DAG in
// topological order (longest/heaviest path, counting paths, parallel scheduling by levels).
// [Advanced]: counting and enumerating orders (backtracking, bitmask DP, #P-completeness) and the
// "small labels early" objective that a min-heap does not solve. Static diagrams only.

const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, directed: true, ...extra });
const A = (values, pointers) => ({ kind: 'array', values, ...(pointers ? { pointers } : {}) });
const Q = (values) => ({ kind: 'queue', values });
const S = (values) => ({ kind: 'stack', values });

// The running example (u -> v means "u before v").
const EX_NODES = ['0', '1', '2', '3', '4', '5'];
const EX_EDGES = [['5', '2'], ['5', '0'], ['4', '0'], ['4', '1'], ['2', '3'], ['3', '1']];
const EX = (highlight = []) => GR(EX_NODES, EX_EDGES, { highlight });
// A graph with a cycle 1 -> 2 -> 3 -> 1 and a vertex (4) reachable from it.
const CYC = GR(['0', '1', '2', '3', '4', '5'], [['0', '1'], ['1', '2'], ['2', '3'], ['3', '1'], ['3', '4'], ['5', '4']], { highlight: ['1', '2', '3', '4'] });

export default {
  schemaVersion: 1,
  id: 'topological-sort',

  // A — objectives
  objectives: [
    'Define a **topological order** of a directed graph and check one in $O(n + m)$.',
    'Prove that a topological order exists **if and only if** the graph is a DAG, using the lemma that every DAG has a source.',
    'Implement **Kahn\'s algorithm** (repeatedly remove a vertex of in-degree 0), prove it correct, and detect a cycle by counting the vertices it outputs.',
    'Implement the **DFS** method (reverse finishing order) recursively and iteratively, and prove that every edge $u → v$ of a DAG has $v$ finishing before $u$.',
    'Produce the **lexicographically smallest** order with a min-heap and prove it greedy-optimal; test whether the order is **unique**.',
    'Solve problems on DAGs by **DP in topological order**: longest and heaviest paths, number of paths, minimum number of rounds of parallel work.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'cycle-detection': 'You need the notion of a **directed cycle** and the fact that a seen set alone cannot detect one in a directed graph (a vertex reached twice along two different paths is not a cycle). This chapter re-derives the white/grey/black states it uses, and from [Graphs: Vocabulary and Representations](#graph-basics) it uses in-degrees, adjacency lists and the $O(n + m)$ cost of scanning every list.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Getting dressed has rules: socks before shoes, trousers before shoes, shirt before tie, tie before jacket. Nobody is confused by these rules, yet they do not say what to put on first: socks, trousers, shirt or watch would all be fine. Any sequence that respects every rule works, and some sets of rules are impossible ("tie before jacket" plus "jacket before tie").' },
    { t: 'p', text: 'Draw each item as a vertex and each rule "$u$ before $v$" as an edge $u → v$. A sequence that respects every rule is a **topological order** of that directed graph. The same question is asked by build systems (compile a library before the program that links it), package managers (install dependencies first), spreadsheets (recompute a cell after the cells it reads), course planners (prerequisites) and task schedulers. It has two classic $O(n + m)$ answers, one built on in-degrees and one on depth-first search, and this chapter proves both.' },
    { t: 'predict', prompt: 'Three tasks a, b, c with a single rule: a before b. How many valid orders are there?', accept: ['3'], numeric: true, placeholder: 'a count', explain: '**3**: a b c, a c b, c a b. Of the $3! = 6$ orders, exactly half put a before b, by symmetry. Topological orders are rarely unique; section D shows when they are.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'definition', title: 'What a topological order is', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $G$ be a directed graph with vertices $0 … n − 1$ and $m$ edges. A **topological order** (or topological sort) is a listing of all $n$ vertices in which, for **every** edge $u → v$, $u$ comes before $v$. Read an edge as "$u$ must happen before $v$". Equivalently: number the vertices by their position $pos(v)$ in the list; the order is topological when $pos(u) < pos(v)$ for every edge.' },
        { t: 'figure', diagram: EX(), caption: 'The running example: edges $5 → 2$, $5 → 0$, $4 → 0$, $4 → 1$, $2 → 3$, $3 → 1$. Both `[4, 5, 2, 0, 3, 1]` and `[5, 4, 2, 3, 1, 0]` are topological orders; in fact there are 13. `[5, 2, 3, 1, 4, 0]` is not: the edge $4 → 1$ points backwards.' },
        { t: 'list', items: [
          '**Checking** an order is easy: build `pos` in $O(n)$, then test every edge in $O(m)$ (listing 5). Also check that the list contains every vertex exactly once.',
          '**Not unique.** Any two vertices with no path between them can usually be swapped. Three unrelated vertices have $3! = 6$ orders; a chain $0 → 1 → … → n − 1$ has exactly one.',
          '**Only directed graphs.** An undirected edge would have to point both ways, so "before" makes no sense. (Undirected graphs have their own leaf-peeling analogue: practice and pitfalls mention it.)',
          '**Transitivity is free.** If $u → v$ and $v → w$ are edges, every topological order has $u$ before $w$ even without an edge $u → w$. A topological order respects every **path**, not just every edge.',
        ] },
      ],
    },
    {
      id: 'existence', title: 'An order exists exactly when the graph is a DAG', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **DAG** (directed acyclic graph) is a directed graph with no directed cycle. A **source** is a vertex with in-degree 0 (nothing must come before it); a **sink** has out-degree 0.' },
        { t: 'callout', tone: 'proof', title: 'Lemma: every DAG with at least one vertex has a source', blocks: [
          { t: 'p', text: 'Suppose every vertex has an incoming edge. Start anywhere, at $x₀$, and walk **backwards**: pick an edge $x₁ → x₀$, then an edge $x₂ → x₁$, and so on. This never gets stuck, because every vertex has an incoming edge. After $n$ steps we have visited $n + 1$ vertices, so some vertex repeats: $xᵢ = xⱼ$ with $i < j$. Read forwards, $xⱼ → xⱼ₋₁ → … → xᵢ$ is a directed cycle. So a graph in which every vertex has an incoming edge has a cycle, and a DAG must have a source. ∎ (Walking forwards instead shows that every DAG also has a sink.)' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Theorem: G has a topological order if and only if G is a DAG', blocks: [
          { t: 'p', text: '**Only if.** Suppose $G$ has a cycle $v₁ → v₂ → … → vₖ → v₁$ and a topological order. Each edge forces $pos(v₁) < pos(v₂) < … < pos(vₖ) < pos(v₁)$, so $pos(v₁) < pos(v₁)$: impossible. A self-loop $v → v$ is a cycle of length 1 and is impossible for the same reason.' },
          { t: 'p', text: '**If**, by induction on $n$. With $n = 0$ the empty list works. For $n ≥ 1$, the lemma gives a source $s$. Deleting $s$ and its edges leaves a graph that is still a DAG (deleting cannot create a cycle) with $n − 1$ vertices, so by induction it has a topological order $L$. Then $s$ followed by $L$ is a topological order of $G$: edges inside $L$ are respected by induction, and every edge at $s$ leaves $s$ (it is a source), so it points forwards. ∎' },
        ] },
        { t: 'p', text: 'The proof is an algorithm: **repeatedly output a source and delete it.** Done naively (scan for a source, delete it, repeat) it costs $O(n · (n + m))$; measured on random DAGs with $m = 3n$ it took 0.45 s, 1.59 s and 6.66 s for $n = 1000$, 2000, 4000 (quadrupling with each doubling). Kahn\'s algorithm, next, does the same thing in $O(n + m)$: 0.0013 s, 0.0027 s and 0.0046 s on the same graphs.' },
      ],
    },
    {
      id: 'kahn', title: 'Kahn\'s algorithm: in-degree counters and a queue of sources', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two observations make "delete a source" cheap. Deleting a vertex only changes the in-degrees of its **out-neighbours**, so keep a counter `indeg[v]` and decrement it instead of deleting edges. And a vertex becomes a source exactly when its counter reaches 0, so the new sources can be collected the moment they appear, in a queue, instead of being searched for (listing 1):' },
        { t: 'list', ordered: true, items: [
          'Compute `indeg[v]` for every vertex (one pass over the edges). Put every vertex with `indeg[v] == 0` in a queue.',
          'While the queue is not empty: pop $u$ and append it to the output. For each edge $u → v$, decrement `indeg[v]`; if it reaches 0, push $v$.',
          'If the output has all $n$ vertices, it is a topological order. If it has fewer, the graph has a cycle.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why Kahn\'s algorithm is correct', blocks: [
          { t: 'p', text: '**Invariant:** `indeg[v]` equals the number of predecessors of $v$ not yet output, and the queue holds exactly the vertices not yet queued before whose counter is 0. A vertex is pushed once at most: either at the start or at the moment its counter drops to 0, which happens once because counters only decrease.' },
          { t: 'p', text: '**The output is topological.** When $v$ is appended its counter is 0, so all its predecessors were appended earlier: every edge $u → v$ has $u$ before $v$.' },
          { t: 'p', text: '**Fewer than n outputs means a cycle.** When the queue empties, let $R$ be the set of vertices never output. Each $v ∈ R$ has a positive counter (a zero counter would have queued it, and every queued vertex is output), so $v$ has a predecessor that is also in $R$. In the subgraph on $R$ every vertex has an incoming edge, so by the lemma it contains a cycle. Conversely, if $G$ is a DAG, $R$ must be empty. So **`len(order) == n` exactly when $G$ is a DAG**: Kahn\'s algorithm is a cycle detector for free. ∎' },
        ] },
        { t: 'p', text: '**Cost.** Counting in-degrees is $O(m)$; each vertex is pushed and popped once, $O(n)$; the list of each popped vertex is scanned once, $O(m)$ in total by the degree sum. So $Θ(n + m)$ time and $Θ(n + m)$ space for the adjacency lists, plus $O(n)$ for counters and queue.' },
        { t: 'p', text: '**Which vertices are left over?** Not just the cycle vertices: every vertex **reachable from** a cycle is stuck too. In the figure below, Kahn outputs 0 and 5 and stops; 1, 2 and 3 form a cycle, and 4 waits forever for 3. Proof: a cycle vertex can never be first among its cycle to be output (its cycle predecessor would have to be output earlier), and by induction along a path, a vertex whose predecessor is never output never reaches 0. Conversely, the argument above shows every left-over vertex has a left-over predecessor, and walking backwards inside $R$ reaches a cycle. So $R$ is exactly the set of vertices reachable from a directed cycle (verified on 20,000 random graphs).' },
        { t: 'figure', diagram: CYC, caption: 'Kahn on a graph with a cycle: sources 0 and 5 are output; then the queue is empty with counters $indeg = [·, 1, 1, 1, 1, ·]$. The left-over set ${1, 2, 3, 4}$ (highlighted) is the cycle $1 → 2 → 3 → 1$ plus vertex 4, which is reachable from it but not on it.' },
        { t: 'p', text: '**The queue can be any container.** The proof never used FIFO order: any vertex with counter 0 may go next. A stack gives a different valid order, and a min-heap gives the lexicographically smallest one (section D below). A FIFO queue has one extra property: it outputs the vertices **level by level**, which is what parallel scheduling needs (DP section).' },
      ],
    },
    {
      id: 'dfs', title: 'The DFS method: reverse finishing order', label: 'essential',
      blocks: [
        { t: 'p', text: 'Depth-first search explores as deep as possible before backing up. Give every vertex one of three colours: **white** (not discovered), **grey** (discovered, its call still running: it is on the current path) and **black** (finished: every edge out of it has been explored). When the call for $u$ finishes, append $u$ to a list `finished`. The topological order is `finished` **reversed** (listing 2). The intuition: a vertex finishes only after everything that must come after it has finished.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: in a DAG, every edge u → v has v finishing before u', blocks: [
          { t: 'p', text: 'Look at the moment the call for $u$ examines the edge $u → v$; $u$ is grey. Three cases for $v$:' },
          { t: 'list', items: [
            '**$v$ is white.** The call recurses into $v$, and that call returns (so $v$ finishes) before the call for $u$ continues and finishes.',
            '**$v$ is black.** $v$ has already finished, and $u$ has not.',
            '**$v$ is grey.** Grey vertices are exactly those on the current path of calls, so $v$ is an ancestor of $u$: there is a path $v ⇝ u$. Together with $u → v$ that is a directed cycle, impossible in a DAG.',
          ] },
          { t: 'p', text: 'So $finish(v) < finish(u)$ for every edge, and listing vertices by **decreasing** finish time puts $u$ before $v$ for every edge: reversed `finished` is a topological order. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'A grey hit happens exactly when there is a cycle', blocks: [
          { t: 'p', text: 'The grey case already shows that a grey hit implies a cycle. Conversely, suppose $G$ has a cycle and let $v$ be the first of its vertices to turn grey; let $u$ be its predecessor on the cycle ($u → v$). At that moment every other cycle vertex is white, so there is a path of white vertices from $v$ to $u$. **Claim:** every vertex reachable from $v$ along white vertices is discovered before $v$ finishes. (Otherwise take the first vertex $xᵢ$ on such a path that is not; its predecessor $xᵢ₋₁$ was discovered and finished during $v$\'s call, and while scanning its edges it found $xᵢ$ white and visited it. Contradiction.) So $u$ is visited while $v$ is still grey, and when $u$ scans the edge $u → v$, it finds $v$ grey. ∎' },
        ] },
        { t: 'callout', tone: 'warning', title: 'Two colours are not enough', blocks: [
          { t: 'p', text: 'A plain seen set cannot tell "on the current path" (grey) from "finished earlier" (black). In the diamond $0 → 1$, $0 → 2$, $1 → 3$, $2 → 3$, the search reaches 3 a second time through 2 after it has finished; with only "seen", that looks like a cycle, but it is not one. Only an edge into a **grey** vertex closes a cycle.' },
        ] },
        { t: 'p', text: '**Recursion depth.** The recursive version nests one call per vertex on the current path, so a chain of $n$ vertices needs depth $n$. CPython\'s default limit is 1000: measured, a chain of 990 vertices works and a chain of 1000 raises `RecursionError`. Raising the limit with `sys.setrecursionlimit` can crash the interpreter on deep inputs; the robust answer is the iterative version (listing 3), which keeps an explicit stack of (vertex, iterator over its neighbours) pairs so that each vertex resumes its list where it left off.' },
        { t: 'p', text: '**Kahn or DFS?** Both are $Θ(n + m)$ and both detect cycles. Kahn is iterative by nature, gives the level structure and adapts to heaps (smallest order) and to "is it unique?". DFS is natural when you already run a DFS (it is the first pass of strongly connected components, [Strongly Connected Components](#scc)) and when you want to report the cycle itself: the grey vertices on the stack, from $v$ to $u$, **are** the cycle.' },
      ],
    },
    {
      id: 'variants', title: 'The smallest order, and when the order is unique', label: 'essential',
      blocks: [
        { t: 'p', text: '**Lexicographically smallest order.** Among all topological orders, which one is smallest when compared like words (first position first)? Run Kahn with a **min-heap** instead of a queue: always output the smallest available source (listing 4). Each vertex is pushed and popped once at $O(log n)$, edges cost $O(1)$ each: $O(n log n + m)$.' },
        { t: 'callout', tone: 'proof', title: 'The min-heap order is the lexicographically smallest', blocks: [
          { t: 'p', text: '**Invariant (as for Kahn):** before each pop, the heap holds exactly the vertices not yet output whose predecessors have all been output. Let $L$ be the heap\'s output and suppose some topological order $O$ is smaller; let $i$ be the first position where they differ, so both start with the same prefix $P$ and $O[i] < L[i]$. Every predecessor of $O[i]$ appears before it in $O$, hence lies in $P$; so after $P$ is output, $O[i]$ is in the heap. The heap returned its minimum $L[i]$, so $L[i] ≤ O[i]$: contradiction. ∎' },
        ] },
        { t: 'p', text: '**Is the order unique?** Run Kahn and watch the queue. If it ever holds two vertices $a$ and $b$, both orders "a first" and "b first" can be completed (each is a source of the same remaining DAG), so there are at least two topological orders. If it always holds exactly one, every step was forced (the next vertex of **any** topological order must be a source of what remains), so the order is unique. An equivalent test: **the order is unique exactly when every two consecutive vertices in it are joined by an edge**, i.e. the DAG contains a path through all $n$ vertices. (If $vᵢ$ and $vᵢ₊₁$ are not adjacent, swapping them keeps every edge pointing forwards, giving a second order; if the path exists, it fixes every position.) Listing 7 and practice problem 4 use the two tests.' },
        { t: 'table', head: ['container in Kahn', 'order produced', 'cost'], rows: [
          ['FIFO queue', 'any valid order, level by level', '$Θ(n + m)$'],
          ['stack', 'another valid order (depth-first flavour)', '$Θ(n + m)$'],
          ['min-heap', 'lexicographically smallest', '$O(n log n + m)$'],
          ['max-heap', 'lexicographically largest', '$O(n log n + m)$'],
        ], caption: 'Correctness only needs "any vertex whose counter is 0"; the container chooses **which** valid order you get.' },
      ],
    },
    {
      id: 'dag-dp', title: 'DP in topological order: longest paths, counting paths, rounds', label: 'essential',
      blocks: [
        { t: 'p', text: 'A topological order is the evaluation order for any recurrence over a DAG of the form "value of $v$ = combine the values of its predecessors". When $v$ is processed, every predecessor already has its final value, because it comes earlier. Three standard instances (listing 6):' },
        { t: 'list', items: [
          '**Heaviest (longest) path from $s$:** $best[s] = 0$, $best[v] = max over edges u → v of best[u] + w(u, v)$. On general graphs longest simple path is NP-hard; on a DAG it is $O(n + m)$, because a DAG has no cycles to go around. (This is the **critical path** of a project: its length is the minimum total time when tasks with known durations can run in parallel.)',
          '**Shortest path from $s$, even with negative weights:** the same recurrence with $min$. No Dijkstra, no Bellman–Ford needed on a DAG ([Shortest Paths](#shortest-paths-intro) returns to this).',
          '**Number of paths from $s$:** $ways[s] = 1$, $ways[v] = Σ over edges u → v of ways[u]$. The count can be exponential in $n$ (a ladder of $k$ diamonds has $2ᵏ$ paths), so problems ask for it modulo a prime.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why one pass suffices', blocks: [
          { t: 'p', text: 'By induction on position in the order: every path $s ⇝ v$ ends with some edge $u → v$, and $u$ comes before $v$, so $best[u]$ (or $ways[u]$) is already final when $v$ is processed; $best[v]$ then takes the best over all last edges, which covers every path. Vertices before $s$, and vertices not reachable from $s$, keep $−∞$ (or 0 ways). ∎' },
        ] },
        { t: 'p', text: '**Rounds of parallel work.** If any number of tasks can run in one round, provided their prerequisites finished in earlier rounds, the minimum number of rounds is the number of vertices on the longest path. Kahn with a FIFO queue computes it if you process the queue **one level at a time**: level 1 = the initial sources, level $k + 1$ = vertices whose counter reaches 0 while level $k$ is processed. Proof: by induction a vertex is in level $k$ exactly when the longest path ending at it has $k$ vertices; a path of $k$ vertices needs $k$ rounds (each round advances it by at most one), and the level schedule achieves that bound. Practice problem 3 is this.' },
        { t: 'p', text: 'Many DP problems are this in disguise: their states form a DAG ("state $a$ is computed from states $b$ and $c$"), and choosing a loop order is choosing a topological order of it. [Advanced DP](#advanced-dp) makes that explicit.' },
      ],
    },
    {
      id: 'counting', title: 'Counting and enumerating all orders', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Enumeration** is backtracking ([Backtracking](#backtracking)): at each step try every current source, recurse, undo (listing 5). The number of orders can be as large as $n!$ (no edges), so enumeration is only for small $n$, but it is the perfect brute force to test the other algorithms against.' },
        { t: 'p', text: '**Counting** without listing is #P-complete in general (Brightwell and Winkler, 1991): no polynomial algorithm is expected. For $n ≤ 20$ a bitmask DP counts them in $O(2ⁿ · n)$: a state is the **set** of vertices already placed, which must be closed under predecessors, and a vertex can be placed next when all its predecessors are in the set ([Bitmask DP](#bitmask-dp) develops the technique).' },
        { t: 'code', code: `def count_orders(n, edges):
    pred = [0] * n
    for u, v in edges:
        pred[v] |= 1 << u                  # bit u: u must be placed before v
    ways = [0] * (1 << n)
    ways[0] = 1                            # the empty prefix
    for mask in range(1 << n):
        if ways[mask] == 0:
            continue
        for v in range(n):
            if not (mask >> v) & 1 and (pred[v] & mask) == pred[v]:
                ways[mask | (1 << v)] += ways[mask]
    return ways[(1 << n) - 1]

print(count_orders(6, [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]))   # 13
print(count_orders(10, []))                                                # 3628800`, caption: 'Each order is built one placed vertex at a time; `ways[mask]` counts the orders of the prefix set `mask`. 13 matches listing 5\'s enumeration; with no edges the count is $10!$.' },
        { t: 'p', text: '**"Small labels early" is a different objective.** Some problems want vertex 0 as early as possible, then vertex 1 as early as possible given that, and so on. That is **not** the lexicographically smallest order. With $n = 3$ and the single edge $2 → 0$, the min-heap gives `[1, 2, 0]`, but `[2, 0, 1]` places 0 earlier. The known fix: run a **max**-heap Kahn on the **reversed** graph and reverse the result. We state it without proof; it agreed with an exhaustive search on every DAG among 4,000 random graphs with up to 7 vertices.' },
        { t: 'code', code: `import heapq

def small_labels_early(n, edges):
    radj = [[] for _ in range(n)]
    out = [0] * n
    for u, v in edges:
        radj[v].append(u)                  # reversed edge v -> u
        out[u] += 1
    heap = [-v for v in range(n) if out[v] == 0]   # sinks of G, as a max-heap
    heapq.heapify(heap)
    rev = []
    while heap:
        v = -heapq.heappop(heap)           # the largest vertex that can go last
        rev.append(v)
        for u in radj[v]:
            out[u] -= 1
            if out[u] == 0:
                heapq.heappush(heap, -u)
    return rev[::-1] if len(rev) == n else None

print(small_labels_early(3, [(2, 0)]))     # [2, 0, 1]`, caption: 'Fill the order from the back: the last position gets the largest vertex that can be last. Small labels are pushed as far forward as possible because they are placed last in the reversed run.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: EX(['4', '5']), caption: 'The running example with its two sources highlighted. Kahn starts with both in the queue. Static figures: the `graph-search` visualizer of Stage 4 will animate Kahn and DFS.' },
    { diagram: A([2, 2, 1, 1, 0, 0]), caption: 'Initial in-degree counters `indeg[0..5]`. Vertex 0 waits for 5 and 4, vertex 1 for 4 and 3. Each counter only decreases, and a vertex is queued the moment its counter reaches 0.' },
    { diagram: Q(['2', '0']), caption: 'The queue after popping 4 and 5: popping 5 dropped the counters of 2 and 0 to zero, in that order. The final Kahn order is `[4, 5, 2, 0, 3, 1]`.' },
    { diagram: S(['5', '2', '3']), caption: 'The DFS call stack (grey vertices) at its deepest when the search starts from 5 instead of 0: path $5 → 2 → 3$, about to look at 1. The grey vertices are exactly the current path; an edge into one of them would close a cycle.' },
    { diagram: CYC, caption: 'A cycle stops Kahn early. Highlighted: the vertices never output, the cycle $1 → 2 → 3$ and vertex 4 downstream of it.' },
  ],

  // F — code
  code: [
    {
      id: 'kahn', title: 'Kahn\'s algorithm with cycle detection',
      code: `from collections import deque

def kahn(n, edges):
    """A topological order of 0..n-1 for edges u -> v, or None if there is a cycle."""
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    queue = deque(v for v in range(n) if indeg[v] == 0)   # the sources
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)              # every predecessor of u is already in order
        for v in adj[u]:
            indeg[v] -= 1            # "delete" the edge u -> v
            if indeg[v] == 0:
                queue.append(v)      # v just became a source
    return order if len(order) == n else None   # fewer than n: a cycle blocked the rest

edges = [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]
print(kahn(6, edges))                       # [4, 5, 2, 0, 3, 1]
print(kahn(3, [(0, 1), (1, 2), (2, 0)]))    # None
print(kahn(3, []))                          # [0, 1, 2]`,
      walkthrough: [
        { lines: [5, 9], text: 'Adjacency lists and in-degree counters in one pass over the edges, $O(n + m)$.' },
        { lines: [10, 10], text: 'Every vertex with no predecessor can go first. If there is none at all (and $n > 0$), the queue starts empty and the result is `None`: by the lemma, a graph with no source has a cycle.' },
        { lines: [12, 18], text: 'Output a source, then decrement the counters of its out-neighbours. A counter reaching 0 means the last predecessor was just output, so that vertex is queued exactly once.' },
        { lines: [19, 19], text: 'The count test is the cycle detector: all $n$ are output exactly when the graph is a DAG.' },
      ],
      tests: [
        { input: 'kahn(1, [])', expected: '[0]' },
        { input: 'kahn(0, [])', expected: '[]' },
        { input: 'kahn(1, [(0, 0)])', expected: 'None' },
        { input: 'kahn(4, [(0, 1), (0, 2), (1, 3), (2, 3)])', expected: '[0, 1, 2, 3]' },
        { input: 'kahn(6, [(0, 1), (1, 2), (2, 3), (3, 1), (3, 4), (5, 4)])', expected: 'None' },
        { input: 'kahn(3, [(2, 1), (1, 0)])', expected: '[2, 1, 0]' },
      ],
    },
    {
      id: 'dfs', title: 'DFS: reverse finishing order, with grey for cycle detection',
      code: `def dfs_topo(n, edges):
    """Reverse finishing order; None if an edge into a grey vertex (a cycle) is found."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    WHITE, GREY, BLACK = 0, 1, 2
    color = [WHITE] * n
    finished = []

    def visit(u):
        color[u] = GREY                  # u is on the current path
        for v in adj[u]:
            if color[v] == GREY:         # edge back into the path: a cycle
                return False
            if color[v] == WHITE and not visit(v):
                return False
        color[u] = BLACK                 # every edge out of u explored
        finished.append(u)               # everything after u has finished already
        return True

    for s in range(n):
        if color[s] == WHITE and not visit(s):
            return None
    return finished[::-1]

edges = [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]
print(dfs_topo(6, edges))                  # [5, 4, 2, 3, 1, 0]
print(dfs_topo(4, [(0, 1), (0, 2), (1, 3), (2, 3)]))   # [0, 2, 1, 3]
print(dfs_topo(3, [(0, 1), (1, 2), (2, 1)]))           # None`,
      walkthrough: [
        { lines: [6, 8], text: 'Three states: white (not discovered), grey (on the current path), black (finished). `finished` collects vertices in the order their calls end.' },
        { lines: [10, 19], text: 'A grey neighbour closes a cycle; a white one is explored first; a black one is already done and is skipped. $u$ finishes only after every vertex reachable from it has finished, so it is appended after all of them.' },
        { lines: [21, 24], text: 'Start a search from every vertex not yet discovered, so vertices that nothing reaches are included. Reversing `finished` gives decreasing finish times: a topological order (section D proof).' },
        { lines: [28, 28], text: 'The diamond: 3 is reached again through 2 after it is black. That second visit is not a cycle, which is why black and grey must be different.' },
      ],
      tests: [
        { input: 'dfs_topo(1, [])', expected: '[0]' },
        { input: 'dfs_topo(2, [(1, 0)])', expected: '[1, 0]' },
        { input: 'dfs_topo(1, [(0, 0)])', expected: 'None' },
        { input: 'dfs_topo(3, [])', expected: '[2, 1, 0]' },
      ],
    },
    {
      id: 'dfs-iter', title: 'Iterative DFS (no recursion limit)',
      code: `def dfs_topo_iter(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    color = [0] * n                      # 0 white, 1 grey, 2 black
    finished = []
    for s in range(n):
        if color[s]:
            continue
        color[s] = 1
        stack = [(s, iter(adj[s]))]      # the current path; each entry remembers its place
        while stack:
            u, it = stack[-1]
            v = next(it, None)           # u's next unexplored neighbour
            if v is None:                # u's list is exhausted: u finishes
                stack.pop()
                color[u] = 2
                finished.append(u)
            elif color[v] == 1:
                return None              # edge into the current path: a cycle
            elif color[v] == 0:
                color[v] = 1
                stack.append((v, iter(adj[v])))
    return finished[::-1]

print(dfs_topo_iter(6, [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]))   # [5, 4, 2, 3, 1, 0]
chain = [(i, i + 1) for i in range(99_999)]
print(dfs_topo_iter(100_000, chain)[:3])    # [0, 1, 2]`,
      walkthrough: [
        { lines: [11, 11], text: 'The explicit stack holds exactly the grey vertices, in path order, each with an iterator into its adjacency list. That iterator is what the recursive version keeps implicitly in each call\'s `for` loop.' },
        { lines: [13, 23], text: 'Look at the top vertex only: take its next neighbour. None left: it finishes. Grey: cycle. White: discover it and push. Black: skip it and continue with the same top. Each edge is taken from an iterator once: $O(n + m)$.' },
        { lines: [27, 28], text: 'A chain of $10⁵$ vertices, which the recursive version cannot handle (it fails from 1000 on, with the default recursion limit).' },
      ],
      tests: [
        { input: 'dfs_topo_iter(3, [(0, 1), (1, 2), (2, 0)])', expected: 'None' },
        { input: 'dfs_topo_iter(4, [(0, 1), (0, 2), (1, 3), (2, 3)])', expected: '[0, 2, 1, 3]' },
        { input: 'dfs_topo_iter(2, [])', expected: '[1, 0]' },
      ],
    },
    {
      id: 'smallest', title: 'Lexicographically smallest order with a min-heap',
      code: `import heapq

def smallest_order(n, edges):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    heap = [v for v in range(n) if indeg[v] == 0]
    heapq.heapify(heap)
    order = []
    while heap:
        u = heapq.heappop(heap)          # the smallest vertex that may go next
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                heapq.heappush(heap, v)
    return order if len(order) == n else None

print(smallest_order(6, [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]))  # [4, 5, 0, 2, 3, 1]
print(smallest_order(3, [(2, 0)]))    # [1, 2, 0]`,
      walkthrough: [
        { lines: [9, 10], text: 'Same counters as Kahn; the container is a heap, so the next vertex is always the smallest available one.' },
        { lines: [12, 18], text: 'Each vertex is pushed and popped once, $O(log n)$ each; each edge is a counter decrement: $O(n log n + m)$ in total.' },
        { lines: [20, 20], text: 'After 4 and 5, both 0 and 2 are available. The queue version output 2 first (it was freed first); the heap outputs 0.' },
      ],
      tests: [
        { input: 'smallest_order(4, [(3, 0), (3, 1), (2, 1)])', expected: '[2, 3, 0, 1]' },
        { input: 'smallest_order(3, [(0, 1), (1, 0)])', expected: 'None' },
        { input: 'smallest_order(3, [])', expected: '[0, 1, 2]' },
      ],
    },
    {
      id: 'check-enumerate', title: 'Checking an order, and enumerating all of them [Advanced]',
      code: `def is_topological(n, edges, order):
    if sorted(order) != list(range(n)):          # every vertex exactly once
        return False
    pos = {v: i for i, v in enumerate(order)}
    return all(pos[u] < pos[v] for u, v in edges)

def all_orders(n, edges):
    """Every topological order, by backtracking over the current sources."""
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    order, used, result = [], [False] * n, []

    def extend():
        if len(order) == n:
            result.append(order[:])
            return
        for u in range(n):
            if not used[u] and indeg[u] == 0:    # u is a source of what remains
                used[u] = True
                order.append(u)
                for v in adj[u]:
                    indeg[v] -= 1
                extend()
                for v in adj[u]:                 # undo, in reverse
                    indeg[v] += 1
                order.pop()
                used[u] = False

    extend()
    return result

print(all_orders(3, [(0, 1)]))      # [[0, 1, 2], [0, 2, 1], [2, 0, 1]]
print(len(all_orders(6, [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)])))   # 13
print(is_topological(3, [(0, 1)], [2, 0, 1]), is_topological(3, [(0, 1)], [1, 0, 2]))   # True False`,
      walkthrough: [
        { lines: [1, 5], text: 'The $O(n log n + m)$ checker (the sort is the permutation test; a `seen` array would make it $O(n + m)$). Use it to test any algorithm whose answer is not unique.' },
        { lines: [16, 30], text: 'Choose any current source, place it, recurse, then restore every counter. Each branch is a different first choice among the same sources, so every order is produced exactly once. A cyclic graph produces no order at all.' },
      ],
      tests: [
        { input: 'all_orders(2, [(0, 1), (1, 0)])', expected: '[]' },
        { input: 'len(all_orders(4, []))', expected: '24' },
        { input: 'is_topological(2, [(0, 1)], [0])', expected: 'False' },
      ],
    },
    {
      id: 'dag-dp', title: 'Heaviest path and number of paths in topological order',
      code: `from collections import deque

def topo_order(n, adj):
    indeg = [0] * n
    for u in range(n):
        for v, _ in adj[u]:
            indeg[v] += 1
    queue = deque(v for v in range(n) if indeg[v] == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v, _ in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return order                  # the caller requires a DAG

def heaviest_and_count(n, edges, s):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    best = [float('-inf')] * n    # best[v]: heaviest path s ~> v
    ways = [0] * n                # ways[v]: number of paths s ~> v
    best[s], ways[s] = 0, 1
    for u in topo_order(n, adj):
        if ways[u] == 0:
            continue              # not reachable from s
        for v, w in adj[u]:
            best[v] = max(best[v], best[u] + w)
            ways[v] += ways[u]
    return best, ways

edges = [(0, 1, 3), (0, 2, 2), (1, 3, 4), (2, 3, 1), (2, 4, 6), (3, 5, 2), (4, 5, 1)]
best, ways = heaviest_and_count(6, edges, 0)
print(best)   # [0, 3, 2, 7, 8, 9]
print(ways)   # [1, 1, 1, 2, 1, 3]`,
      walkthrough: [
        { lines: [3, 17], text: 'Kahn on weighted lists `(v, w)`. Any topological order works for the DP.' },
        { lines: [23, 25], text: '$−∞$ and 0 mark "no path yet". Only $s$ starts with a path (of weight 0, and exactly one).' },
        { lines: [26, 31], text: 'When $u$ is processed, all its predecessors already were, so `best[u]` and `ways[u]` are final; push them along every outgoing edge. Each edge is relaxed once: $O(n + m)$.' },
        { lines: [36, 37], text: 'Vertex 5 is reached by three paths (0-1-3-5 weight 9, 0-2-3-5 weight 5, 0-2-4-5 weight 9); the heaviest weighs 9.' },
      ],
      tests: [
        { input: 'heaviest_and_count(3, [(0, 1, 5)], 2)', expected: '([-inf, -inf, 0], [0, 0, 1])' },
        { input: 'heaviest_and_count(3, [(0, 1, -2), (1, 2, -3), (0, 2, -10)], 0)', expected: '([0, -2, -5], [1, 1, 2])' },
        { input: 'heaviest_and_count(4, [(0, 1, 1), (0, 2, 1), (1, 3, 1), (2, 3, 1)], 0)[1]', expected: '[1, 1, 1, 2]' },
      ],
    },
    {
      id: 'unique', title: 'Is the topological order unique?',
      code: `from collections import deque

def unique_order(n, edges):
    """The order if exactly one topological order exists, else None."""
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    queue = deque(v for v in range(n) if indeg[v] == 0)
    order = []
    while queue:
        if len(queue) > 1:
            return None              # two choices for the next position
        u = queue.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return order if len(order) == n else None   # a cycle means no order at all

print(unique_order(3, [(0, 1), (1, 2)]))           # [0, 1, 2]
print(unique_order(3, [(0, 1), (0, 2)]))           # None
print(unique_order(3, [(0, 1), (1, 2), (0, 2)]))   # [0, 1, 2]`,
      walkthrough: [
        { lines: [12, 14], text: 'Two available vertices means two different next choices, each completable: not unique. One every time means every step was forced.' },
        { lines: [21, 21], text: 'A cycle gives zero orders, which is also "not exactly one".' },
        { lines: [24, 24], text: 'The extra edge $0 → 2$ does not matter: the path $0 → 1 → 2$ already fixes the order.' },
      ],
      tests: [
        { input: 'unique_order(1, [])', expected: '[0]' },
        { input: 'unique_order(2, [])', expected: 'None' },
        { input: 'unique_order(2, [(0, 1), (1, 0)])', expected: 'None' },
        { input: 'unique_order(4, [(3, 2), (2, 1), (1, 0)])', expected: '[3, 2, 1, 0]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Kahn (queue)', best: '$Θ(n + m)$', average: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'One pass to count in-degrees; each vertex queued and popped once; each adjacency list scanned once ($Σ outdeg = m$). The same bound holds when it stops early on a cycle.' },
      { operation: 'DFS finishing order', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n + m)$ ($O(n)$ stack depth)', why: 'Each vertex turns grey and black once; each edge is examined once from its tail. The stack (calls or explicit) holds at most the current path, $≤ n$ entries.' },
      { operation: 'Kahn with a min-heap (smallest order)', worst: '$O(n log n + m)$', space: '$Θ(n + m)$', why: '$n$ pushes and pops at $O(log n)$; edges are $O(1)$ counter updates, no heap operation unless a counter hits 0.' },
      { operation: 'check a given order', worst: '$O(n + m)$', space: '$O(n)$', why: 'Positions in one pass, then one comparison per edge (plus a permutation check).' },
      { operation: 'DP over a DAG (paths, counts, levels)', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'One topological order, then each edge relaxed once.' },
      { operation: 'naive "find a source, delete it, repeat"', worst: '$O(n · (n + m))$', space: '$Θ(n + m)$', why: 'Up to $n$ rounds, each rescanning the remaining edges for a vertex with no incoming edge.' },
      { operation: 'enumerate all orders / count by bitmask', worst: '$Ω(T)$ with $T ≤ n!$ / $O(2ⁿ · n)$', space: '$O(n + m)$ / $O(2ⁿ)$', why: 'Enumeration outputs every one of the $T$ orders; the bitmask DP visits every predecessor-closed subset once and tries $n$ extensions.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Kahn and DFS have the same bound; in CPython both spend their time in the same list scans. Measured on random DAGs with $m = 3n$: the naive repeated scan took 0.45 / 1.59 / 6.66 s for $n = 1000 / 2000 / 4000$, Kahn 0.0013 / 0.0027 / 0.0046 s. The recursive DFS is limited by the interpreter, not by the algorithm: a 1000-vertex chain already exceeds the default recursion limit, so production code uses Kahn or the iterative DFS.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Kahn\'s algorithm by hand', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on the running example: edges $5 → 2$, $5 → 0$, $4 → 0$, $4 → 1$, $2 → 3$, $3 → 1$ (in that order). Track the counters and the queue.' }],
      steps: [
        { text: 'In-degrees: 0 has two (from 5 and 4), 1 has two (4, 3), 2 and 3 have one each, 4 and 5 have none. Queue `[4, 5]`.', state: A([2, 2, 1, 1, 0, 0]) },
        { text: 'Pop 4, output `[4]`. Its edges go to 0 and 1: counters become 1 and 1, neither is free. Pop 5, output `[4, 5]`. Edges to 2 (counter 0: push) and 0 (counter 0: push). Queue `[2, 0]`.', state: Q(['2', '0']) },
        { text: 'Pop 2, output `[4, 5, 2]`; 3 drops to 0: queue `[0, 3]`. Pop 0 (no out-edges). Pop 3; 1 drops to 0: queue `[1]`. Pop 1.', state: Q(['0', '3']) },
        { text: 'Output `[4, 5, 2, 0, 3, 1]`, six vertices = $n$: a DAG. Check every edge: 5 (pos 1) before 2 (pos 2) and 0 (pos 3); 4 before 0 and 1; 2 before 3; 3 (pos 4) before 1 (pos 5). ✓ Work: 6 pops and 6 counter decrements, $n + m = 12$.' },
      ],
      takeaway: 'A vertex enters the queue the moment its last predecessor is output; a full-length output proves the graph is a DAG.',
    },
    {
      title: 'DFS finishing order by hand', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 2 on the same graph (start vertices in order 0, 1, …, 5; neighbours in edge order). Record the finishing order and reverse it.' }],
      steps: [
        { text: '$s = 0$: 0 turns grey, has no out-edges, turns black. `finished = [0]`. $s = 1$: same, `finished = [0, 1]`.' },
        { text: '$s = 2$: 2 grey → edge $2 → 3$: 3 white, grey → edge $3 → 1$: 1 is **black** (finished), skip. 3 finishes, then 2. `finished = [0, 1, 3, 2]`.', state: S(['2', '3']) },
        { text: '$s = 3$ is black, skip. $s = 4$: edges to 0 and 1, both black; 4 finishes. $s = 5$: edges to 2 and 0, both black; 5 finishes. `finished = [0, 1, 3, 2, 4, 5]`.' },
        { text: 'Reversed: `[5, 4, 2, 3, 1, 0]`. Every edge points forwards. Note the finishing order itself is a valid order of the **reversed** graph: "dependencies first" (a build order where each item\'s prerequisites are built before it, if edges point from item to prerequisite).' },
      ],
      takeaway: 'Each vertex finishes after everything reachable from it; reversing the finishing order puts every edge forwards.',
    },
    {
      title: 'A cycle, and what Kahn leaves behind', level: 'medium',
      problem: [{ t: 'p', text: 'Edges $0 → 1$, $1 → 2$, $2 → 3$, $3 → 1$, $3 → 4$, $5 → 4$. Run Kahn; then run the DFS method; report what each says and which cycle it found.' }],
      steps: [
        { text: 'Counters: $[0, 2, 1, 1, 2, 0]$. Queue `[0, 5]`. Pop 0: counter of 1 becomes 1. Pop 5: counter of 4 becomes 1. Queue empty.', state: CYC },
        { text: 'Output `[0, 5]`, only 2 of 6: there is a cycle. Left over: ${1, 2, 3, 4}$. Vertex 4 is not on the cycle; it is stuck behind 3, which is.' },
        { text: 'DFS from 0: 0 grey, 1 grey, 2 grey, 3 grey; the edge $3 → 1$ finds 1 **grey**: cycle. The grey path on the stack from 1 to 3, plus the edge back, is the cycle $1 → 2 → 3 → 1$.', state: S(['0', '1', '2', '3']) },
        { text: 'Kahn tells you **whether** there is a cycle (and everything it blocks); DFS hands you **a** cycle directly from its stack. To extract a cycle after Kahn, walk backwards from any left-over vertex through left-over predecessors until a vertex repeats.' },
      ],
      takeaway: 'Kahn\'s left-over set is "on or downstream of a cycle"; the DFS grey stack is the cycle itself.',
    },
    {
      title: 'Minimum rounds of parallel work, and the smallest order', level: 'hard',
      problem: [{ t: 'p', text: 'Tasks $0 … 5$ with the running example\'s dependencies; any number can run in one round. (a) How many rounds are needed, and which tasks run in each? (b) What is the lexicographically smallest valid order?' }],
      steps: [
        { text: '(a) Round 1: the sources ${4, 5}$. Processing them frees 2 and 0: round 2 = ${2, 0}$. Processing those frees 3: round 3 = ${3}$. Then 1: round 4 = ${1}$. **4 rounds.**', state: EX(['4', '5']) },
        { text: 'Lower bound: the path $5 → 2 → 3 → 1$ has 4 vertices, and each round can advance along it by at most one task. So no schedule beats 4. The level of a vertex is the number of vertices on the longest path ending at it.' },
        { text: '(b) Min-heap Kahn: heap ${4, 5}$, pop 4 (frees nothing), pop 5 (frees 2 and 0), heap ${0, 2}$: pop **0** (the queue version popped 2 here), pop 2 (frees 3), pop 3 (frees 1), pop 1. Result `[4, 5, 0, 2, 3, 1]`.', state: A(['4', '5', '0', '2', '3', '1']) },
        { text: 'Check with the proof: at position 3 the available vertices are 0 and 2; any order with a smaller value there would need a vertex outside the heap, whose predecessors are not all placed. Among the 13 orders (listing 5), `[4, 5, 0, 2, 3, 1]` is indeed the smallest.' },
      ],
      takeaway: 'Levels of Kahn = longest chains = minimum parallel rounds; a min-heap instead of a queue gives the smallest order.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Reading the prerequisite pair backwards', blocks: [
      { t: 'p', text: 'In Course Schedule, `[a, b]` means "take $b$ before $a$": the edge is $b → a$. Building $a → b$ produces the reversed order. Reversed edges do not change **whether** an order exists (a graph and its reverse have the same cycles), so the feasibility version passes its tests and only the version that returns an order fails. State the direction out loud before coding.' },
    ] },
    { kind: 'mistake', title: 'Forgetting to reverse the finishing order', blocks: [
      { t: 'p', text: 'Appending at finish gives sinks first. That is a topological order of the **reversed** graph, which is right only if your edges point from a task to its prerequisites. Reverse it (or prepend) when edges mean "before".' },
    ] },
    { kind: 'misconception', title: '"DFS preorder (order of discovery) is a topological order"', blocks: [
      { t: 'p', text: 'Counterexample: edges $0 → 1$ and $2 → 1$. DFS from 0 discovers 0, then 1, then (new search) 2: preorder `[0, 1, 2]` puts 1 before 2, breaking $2 → 1$. Finishing order reversed is `[2, 0, 1]`, correct. Discovery time says nothing about vertices reached later from another start.' },
    ] },
    { kind: 'misconception', title: '"Kahn\'s left-over vertices are the cycle"', blocks: [
      { t: 'p', text: 'They are the vertices on a cycle **or reachable from one**. In $0 → 1 → 0$, $1 → 2$, vertex 2 is left over but on no cycle. To report a cycle, walk back through left-over predecessors, or use DFS.' },
    ] },
    { kind: 'mistake', title: 'Detecting cycles with a seen set', blocks: [
      { t: 'p', text: 'In a directed graph, reaching an already-seen vertex is normal (the diamond $0 → 1 → 3$, $0 → 2 → 3$). Only an edge into a vertex **on the current path** (grey) closes a cycle. In undirected graphs the rule is different again (ignore the edge back to the parent), which is why [Cycle Detection](#cycle-detection) treats the two cases separately.' },
    ] },
    { kind: 'edge-case', title: 'Isolated vertices, self-loops, duplicate edges, n = 0', blocks: [
      { t: 'list', items: [
        'Vertices with no edges must still appear in the order: start Kahn from **all** sources over $0 … n − 1$, and DFS from every white vertex, not only from vertices mentioned in edges.',
        'A self-loop $v → v$ is a cycle: Kahn never frees $v$ (its counter counts itself); DFS sees $v$ grey from itself.',
        'A duplicate edge adds 2 to the counter and is scanned twice, decrementing twice: consistent, so it is harmless. Do not deduplicate one side only.',
        '$n = 0$: the empty order, and `len(order) == n` holds.',
      ] },
    ] },
    { kind: 'edge-case', title: 'Recursion depth in Python', blocks: [
      { t: 'p', text: 'A dependency chain of 1000 tasks makes the recursive DFS raise `RecursionError` under the default limit. If $n$ can exceed a few hundred, use Kahn or the iterative DFS (listing 3).' },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying what the edges mean and what "impossible" returns', blocks: [
      { t: 'p', text: 'Open with the model: "vertices are courses, an edge $b → a$ means $b$ is required for $a$; a valid plan is a topological order; it exists iff there is no cycle, which Kahn detects by counting." Then the cost, $O(V + E)$, and what to return when the count falls short (`[]`, `False`, $−1$). Interviewers often follow up with "which courses can never be taken?" (the left-over set) or "what is the minimum number of semesters?" (Kahn levels).' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'topological-sort', note: 'Signals: prerequisites, dependencies, build order, "before/after" constraints, ordering letters from a sorted list, or any DP whose states form a DAG.' },
    { pattern: 'bfs', note: 'Kahn is a breadth-first process over sources; its levels are the rounds of parallel scheduling, exactly like BFS layers by distance ([Breadth-First Search](#bfs)).' },
    { pattern: 'dfs', note: 'Reverse finishing order is the DFS method; grey/black states detect cycles and expose them on the stack ([Depth-First Search](#dfs)).' },
    { pattern: 'greedy', note: 'Choosing the smallest available source is a greedy choice with a stays-ahead style proof ([Greedy Algorithms](#greedy)).' },
    { pattern: 'backtracking', note: 'Enumerating every order is backtracking over the current sources; it is the brute force for small inputs ([Backtracking](#backtracking)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'topological-sort/course-schedule', title: 'Course schedule: can every course be finished?', level: 'beginner', patterns: ['topological-sort'],
      statement: [{ t: 'p', text: 'There are `num_courses` courses $0 … n − 1$. `prerequisites[i] = [a, b]` means course $b$ must be taken before course $a$. Return `True` if all courses can be finished.' }],
      examples: [
        { input: 'num_courses = 2, prerequisites = [[1, 0]]', output: 'True' },
        { input: 'num_courses = 2, prerequisites = [[1, 0], [0, 1]]', output: 'False', explanation: 'Each course needs the other first: a cycle.' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$0 ≤ len(prerequisites) ≤ 5000$', 'pairs may repeat'],
      hints: [
        'Draw an edge $b → a$ for each pair. What does "all courses can be finished" mean for this graph?',
        'A valid plan is a topological order, which exists exactly when there is no directed cycle.',
        'Run Kahn\'s algorithm and compare the number of output courses with $n$.',
      ],
      bruteForce: {
        idea: 'Simulate terms: in each round take every remaining course whose prerequisites are all taken; if a round takes nothing while courses remain, it is impossible.',
        code: `def can_finish(num_courses, prerequisites):
    remaining = set(range(num_courses))
    while remaining:
        blocked = {a for a, b in prerequisites if a in remaining and b in remaining}
        free = remaining - blocked
        if not free:
            return False
        remaining -= free
    return True`,
        time: '$O(n · (n + m))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Kahn\'s algorithm on the edges $b → a$; finishable exactly when all $n$ courses are output.',
        code: `from collections import deque

def can_finish(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    indeg = [0] * num_courses
    for a, b in prerequisites:
        adj[b].append(a)              # b before a
        indeg[a] += 1
    queue = deque(c for c in range(num_courses) if indeg[c] == 0)
    taken = 0
    while queue:
        c = queue.popleft()
        taken += 1
        for nxt in adj[c]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                queue.append(nxt)
    return taken == num_courses`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A plan that takes every course after its prerequisites is a topological order of the graph with edges $b → a$, and by the existence theorem one exists exactly when the graph has no cycle. Kahn outputs all $n$ vertices exactly when the graph is a DAG (section D), so `taken == num_courses` is the answer. The brute force removes all current sources per round; if none exists while courses remain, every remaining course has a remaining prerequisite, and the source lemma gives a cycle. At most $n$ rounds, each $O(n + m)$.' },
      ],
      tests: [
        { input: 'can_finish(2, [[1, 0]])', expected: 'True' },
        { input: 'can_finish(2, [[1, 0], [0, 1]])', expected: 'False' },
        { input: 'can_finish(1, [])', expected: 'True' },
        { input: 'can_finish(3, [[0, 0]])', expected: 'False' },
        { input: 'can_finish(4, [[1, 0], [2, 1], [3, 2], [1, 3]])', expected: 'False' },
        { input: 'can_finish(5, [[1, 0], [2, 0], [3, 1], [3, 2], [4, 3], [4, 3]])', expected: 'True' },
      ],
    },
    {
      id: 'topological-sort/course-order', title: 'Course schedule II: return a valid order', level: 'easy', patterns: ['topological-sort'],
      statement: [{ t: 'p', text: 'Same input as the previous problem. Return **any** order in which all courses can be taken, or `[]` if none exists. (Tests check the answer with `check_order`, included in the code, because many answers are valid.)' }],
      examples: [
        { input: 'num_courses = 4, prerequisites = [[1, 0], [2, 0], [3, 1], [3, 2]]', output: '[0, 1, 2, 3] or [0, 2, 1, 3]' },
        { input: 'num_courses = 2, prerequisites = [[0, 1], [1, 0]]', output: '[]' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$0 ≤ len(prerequisites) ≤ n(n − 1)$', 'pairs distinct'],
      hints: [
        'The previous problem\'s Kahn loop already visits the courses in a valid order. Record it.',
        'Return the recorded order only if it has all $n$ courses.',
      ],
      bruteForce: {
        idea: 'Try every permutation of the courses and return the first one that respects every pair (tiny $n$ only).',
        code: `from itertools import permutations

def check_order(n, prerequisites, order):
    if sorted(order) != list(range(n)):
        return False
    pos = {c: i for i, c in enumerate(order)}
    return all(pos[b] < pos[a] for a, b in prerequisites)

def find_order(num_courses, prerequisites):
    for perm in permutations(range(num_courses)):
        if check_order(num_courses, prerequisites, perm):
            return list(perm)
    return []`,
        time: '$O(n! · (n + m))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Kahn\'s algorithm, keeping the output list.',
        code: `from collections import deque

def check_order(n, prerequisites, order):
    if sorted(order) != list(range(n)):
        return False
    pos = {c: i for i, c in enumerate(order)}
    return all(pos[b] < pos[a] for a, b in prerequisites)

def find_order(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    indeg = [0] * num_courses
    for a, b in prerequisites:
        adj[b].append(a)
        indeg[a] += 1
    queue = deque(c for c in range(num_courses) if indeg[c] == 0)
    order = []
    while queue:
        c = queue.popleft()
        order.append(c)
        for nxt in adj[c]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                queue.append(nxt)
    return order if len(order) == num_courses else []`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Kahn appends a course only when its counter is 0, i.e. after all its prerequisites; so every pair $[a, b]$ has $b$ before $a$. If the output is shorter than $n$, the left-over courses contain a cycle and no valid order exists, so `[]` is correct. The brute force is correct by exhaustion (some permutation is valid iff an order exists) and only feasible for $n ≤ 8$ or so.' },
      ],
      tests: [
        { input: 'check_order(4, [[1, 0], [2, 0], [3, 1], [3, 2]], find_order(4, [[1, 0], [2, 0], [3, 1], [3, 2]]))', expected: 'True' },
        { input: 'find_order(2, [[0, 1], [1, 0]])', expected: '[]' },
        { input: 'find_order(1, [])', expected: '[0]' },
        { input: 'check_order(3, [], find_order(3, []))', expected: 'True' },
        { input: 'find_order(3, [[1, 0], [2, 1]])', expected: '[0, 1, 2]' },
        { input: 'find_order(3, [[0, 1], [1, 2], [2, 0]])', expected: '[]' },
      ],
    },
    {
      id: 'topological-sort/parallel-courses', title: 'Parallel courses: minimum number of semesters', level: 'medium', patterns: ['topological-sort', 'bfs'],
      statement: [{ t: 'p', text: 'Courses are labelled $1 … n$. `relations[i] = [prev, next]` means `prev` must be finished in an earlier semester than `next`. In one semester you may take any number of courses whose prerequisites are done. Return the minimum number of semesters to take every course, or $−1$ if it is impossible.' }],
      examples: [
        { input: 'n = 3, relations = [[1, 3], [2, 3]]', output: '2', explanation: 'Semester 1: courses 1 and 2. Semester 2: course 3.' },
        { input: 'n = 3, relations = [[1, 2], [2, 3], [3, 1]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 5000$', '$0 ≤ len(relations) ≤ 5000$', 'pairs distinct, $prev ≠ next$'],
      hints: [
        'Semester 1 can contain exactly the courses with no prerequisite. Which courses can semester 2 contain?',
        'Run Kahn one level at a time: the whole current queue is one semester.',
        'Equivalently, the answer is the number of vertices on the longest path. Why can no schedule do better?',
      ],
      bruteForce: {
        idea: 'Simulate semesters: each round take every remaining course with no remaining prerequisite; rescan the relations every round.',
        code: `def minimum_semesters(n, relations):
    remaining = set(range(1, n + 1))
    semesters = 0
    while remaining:
        blocked = {b for a, b in relations if a in remaining}
        free = remaining - blocked
        if not free:
            return -1
        remaining -= free
        semesters += 1
    return semesters`,
        time: '$O(n · (n + m))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Kahn by levels: process the queue one whole level per semester.',
        code: `def minimum_semesters(n, relations):
    adj = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for a, b in relations:
        adj[a].append(b)
        indeg[b] += 1
    level = [c for c in range(1, n + 1) if indeg[c] == 0]
    semesters = taken = 0
    while level:
        semesters += 1
        taken += len(level)
        nxt = []
        for c in level:
            for d in adj[c]:
                indeg[d] -= 1
                if indeg[d] == 0:
                    nxt.append(d)
        level = nxt
    return semesters if taken == n else -1`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $L(v)$ be the number of vertices on the longest path ending at $v$. **Lower bound:** along a path $v₁ → … → vₖ$ each course must be in a strictly later semester than the previous one, so any schedule needs at least $max L(v)$ semesters. **Achieved:** by induction, a course enters level $k$ exactly when its last prerequisite is in level $k − 1$, i.e. at level $1 + max L(prerequisite) = L(v)$; every prerequisite is in an earlier level, so the level schedule is valid and uses $max L(v)$ semesters. If fewer than $n$ courses are ever taken, there is a cycle (Kahn\'s count argument) and the answer is $−1$. The brute force takes the same levels, but rescans all relations each semester.' },
      ],
      tests: [
        { input: 'minimum_semesters(3, [[1, 3], [2, 3]])', expected: '2' },
        { input: 'minimum_semesters(3, [[1, 2], [2, 3], [3, 1]])', expected: '-1' },
        { input: 'minimum_semesters(1, [])', expected: '1' },
        { input: 'minimum_semesters(4, [[1, 2], [2, 3], [3, 4]])', expected: '4' },
        { input: 'minimum_semesters(5, [[1, 5], [2, 5], [3, 5], [4, 5]])', expected: '2' },
        { input: 'minimum_semesters(6, [[1, 2], [1, 3], [2, 4], [3, 4], [5, 6]])', expected: '3' },
      ],
    },
    {
      id: 'topological-sort/sequence-reconstruction', title: 'Sequence reconstruction: is the order unique?', level: 'medium', patterns: ['topological-sort'],
      statement: [{ t: 'p', text: '`nums` is a permutation of $1 … n$, and every list in `sequences` is a subsequence of `nums`. Each sequence says its elements appear in that relative order. Return `True` if `nums` is the **only** permutation consistent with all the sequences (the unique shortest common supersequence), else `False`.' }],
      examples: [
        { input: 'nums = [1, 2, 3], sequences = [[1, 2], [1, 3]]', output: 'False', explanation: '[1, 3, 2] is also consistent.' },
        { input: 'nums = [1, 2, 3], sequences = [[1, 2], [1, 3], [2, 3]]', output: 'True' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', 'total length of sequences $≤ 10⁵$', 'each sequence is a subsequence of `nums`'],
      hints: [
        'Make an edge $x → y$ for every two **adjacent** elements of a sequence. The consistent permutations are the topological orders of this graph.',
        '`nums` is one topological order (every sequence is a subsequence of it). When is a topological order the only one?',
        'Unique exactly when every two consecutive vertices of the order are joined by an edge. Check the pairs `(nums[i], nums[i + 1])`.',
      ],
      bruteForce: {
        idea: 'Build the graph and enumerate topological orders by backtracking, stopping at two; unique iff exactly one is found and it equals `nums`.',
        code: `def sequence_reconstruction(nums, sequences):
    n = len(nums)
    adj = {v: set() for v in nums}
    for seq in sequences:
        for x, y in zip(seq, seq[1:]):
            adj[x].add(y)
    indeg = {v: 0 for v in nums}
    for x in adj:
        for y in adj[x]:
            indeg[y] += 1
    found, order = [], []

    def extend():
        if len(found) > 1:
            return
        if len(order) == n:
            found.append(order[:])
            return
        for v in nums:
            if indeg[v] == 0 and v not in order:
                order.append(v)
                for y in adj[v]:
                    indeg[y] -= 1
                extend()
                for y in adj[v]:
                    indeg[y] += 1
                order.pop()

    extend()
    return found == [nums]`,
        time: '$O(n² · (n + m))$ for the first two orders', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Collect the adjacent pairs of every sequence in a set; `nums` is the unique order iff each consecutive pair of `nums` is in the set.',
        code: `def sequence_reconstruction(nums, sequences):
    pairs = set()
    for seq in sequences:
        pairs.update(zip(seq, seq[1:]))
    return all((nums[i], nums[i + 1]) in pairs for i in range(len(nums) - 1))`,
        time: '$O(n + L)$ for total sequence length $L$', space: '$O(L)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A permutation is consistent with a sequence exactly when it respects each adjacent pair of it (the relative order of a subsequence follows from its adjacent pairs by transitivity). So the consistent permutations are the topological orders of the graph whose edges are those pairs. Every sequence is a subsequence of `nums`, so every edge points forwards in `nums`: `nums` is a topological order. By the uniqueness theorem, a topological order is the only one exactly when each two consecutive vertices are joined by an edge: if $(nums[i], nums[i + 1])$ is not an edge, there is no edge between them in either direction (edges point forwards in `nums`, and they are adjacent there), so swapping them gives a second order; if all such edges exist, the path through all of `nums` forces every position. The brute force checks the same thing by search.' },
      ],
      tests: [
        { input: 'sequence_reconstruction([1, 2, 3], [[1, 2], [1, 3]])', expected: 'False' },
        { input: 'sequence_reconstruction([1, 2, 3], [[1, 2]])', expected: 'False' },
        { input: 'sequence_reconstruction([1, 2, 3], [[1, 2], [1, 3], [2, 3]])', expected: 'True' },
        { input: 'sequence_reconstruction([4, 1, 5, 2, 6, 3], [[5, 2, 6, 3], [4, 1, 5, 2]])', expected: 'True' },
        { input: 'sequence_reconstruction([1], [[1]])', expected: 'True' },
        { input: 'sequence_reconstruction([3, 1, 2], [[3, 2], [1, 2], [3, 1]])', expected: 'True' },
      ],
    },
    {
      id: 'topological-sort/alien-dictionary', title: 'Alien dictionary (smallest valid alphabet)', level: 'hard', patterns: ['topological-sort', 'greedy'],
      statement: [
        { t: 'p', text: '`words` is a list of lowercase words sorted in the lexicographic order of an unknown alphabet. Return a string of all letters that appear in `words`, arranged in an order consistent with the sorting; if several orders are consistent, return the one that is smallest in ordinary English order. Return `""` if no alphabet is consistent.' },
        { t: 'p', text: 'Lexicographic order works as usual: compare at the first differing position; if one word is a prefix of the other, the shorter comes first.' },
      ],
      examples: [
        { input: 'words = ["wrt", "wrf", "er", "ett", "rftt"]', output: '"wertf"' },
        { input: 'words = ["z", "x", "z"]', output: '""', explanation: 'z before x and x before z.' },
        { input: 'words = ["abc", "ab"]', output: '""', explanation: 'A word cannot come before its own prefix.' },
        { input: 'words = ["ab", "adc"]', output: '"abcd"', explanation: 'Only b before d is known; a and c are free.' },
      ],
      constraints: ['$1 ≤ len(words) ≤ 100$', '$1 ≤ len(word) ≤ 100$', 'lowercase letters'],
      hints: [
        'What does one adjacent pair of words tell you? Look at the first position where they differ.',
        'Only adjacent pairs are needed: if each adjacent pair is in order, the whole list is (order is transitive).',
        'Two invalid cases: a cycle among letters, and a word followed by its own proper prefix.',
        'For the smallest answer, run Kahn with a min-heap over the letters.',
      ],
      bruteForce: {
        idea: 'Try the permutations of the letters in increasing order and return the first one under which `words` is sorted (at most 7 letters).',
        code: `from itertools import permutations

def alien_order(words):
    letters = sorted(set(''.join(words)))
    for perm in permutations(letters):           # generated in increasing order
        rank = {ch: i for i, ch in enumerate(perm)}
        keys = [[rank[ch] for ch in w] for w in words]
        if all(keys[i] <= keys[i + 1] for i in range(len(keys) - 1)):
            return ''.join(perm)
    return ''`,
        time: '$O(k! · L)$ for $k$ letters, total length $L$', space: '$O(L)$',
      },
      optimized: {
        idea: 'One edge per adjacent pair of words (first differing letters), the prefix check, then min-heap Kahn over the letters.',
        code: `import heapq

def alien_order(words):
    letters = set(''.join(words))
    adj = {ch: set() for ch in letters}
    indeg = {ch: 0 for ch in letters}
    for w1, w2 in zip(words, words[1:]):
        for a, b in zip(w1, w2):
            if a != b:
                if b not in adj[a]:            # count each edge once
                    adj[a].add(b)
                    indeg[b] += 1
                break
        else:                                  # no difference in the common part
            if len(w1) > len(w2):
                return ''                      # a word before its own prefix
    heap = [ch for ch in letters if indeg[ch] == 0]
    heapq.heapify(heap)
    out = []
    while heap:
        ch = heapq.heappop(heap)
        out.append(ch)
        for nxt in adj[ch]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                heapq.heappush(heap, nxt)
    return ''.join(out) if len(out) == len(letters) else ''`,
        time: '$O(L + k log k)$', space: '$O(k + k²)$ (at most $k²$ edges)',
      },
      whyItWorks: [
        { t: 'p', text: '**Constraints.** For adjacent words $w₁, w₂$ with first difference at position $j$, the sorting says $w₁[j] < w₂[j]$ and nothing else (later letters are irrelevant, earlier ones equal). If there is no difference, the sorting requires $len(w₁) ≤ len(w₂)$, independent of the alphabet. Since lexicographic order under a fixed alphabet is transitive, the list is sorted iff every adjacent pair is; so an alphabet is consistent iff it is a topological order of these letter edges and no prefix violation exists.' },
        { t: 'p', text: '**Smallest.** Min-heap Kahn returns the lexicographically smallest topological order (section D proof), and `""` when the count falls short (a cycle). The `else` branch of the inner `for` runs only if the loop did not `break`, i.e. no differing letter. The brute force tries alphabets in increasing order, so its first success is the same smallest answer.' },
      ],
      tests: [
        { input: 'alien_order(["wrt", "wrf", "er", "ett", "rftt"])', expected: "'wertf'" },
        { input: 'alien_order(["z", "x"])', expected: "'zx'" },
        { input: 'alien_order(["z", "x", "z"])', expected: "''" },
        { input: 'alien_order(["abc", "ab"])', expected: "''" },
        { input: 'alien_order(["ab", "adc"])', expected: "'abcd'" },
        { input: 'alien_order(["ba", "bc", "ac", "cab"])', expected: "'bac'" },
        { input: 'alien_order(["z", "z"])', expected: "'z'" },
      ],
    },
    {
      id: 'topological-sort/longest-increasing-path', title: 'Longest increasing path in a matrix', level: 'interview', patterns: ['topological-sort', 'matrix-traversal', 'dfs'],
      statement: [{ t: 'p', text: 'Given an $R × C$ integer matrix, return the length (number of cells) of the longest strictly increasing path, moving up, down, left or right.' }],
      examples: [
        { input: 'matrix = [[9, 9, 4], [6, 6, 8], [2, 1, 1]]', output: '4', explanation: '1 → 2 → 6 → 9.' },
        { input: 'matrix = [[3, 4, 5], [3, 2, 6], [2, 2, 1]]', output: '4', explanation: '3 → 4 → 5 → 6.' },
        { input: 'matrix = [[1]]', output: '1' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$', '$0 ≤ matrix[r][c] ≤ 2³¹ − 1$'],
      hints: [
        'Make each cell a vertex and draw an edge from a cell to each strictly larger neighbour. Can this graph have a cycle?',
        'No: values strictly increase along every edge. So the question is the longest path in a DAG.',
        'Peel the DAG with Kahn: count how many levels it has. (Memoised DFS also works but nests up to $RC$ calls deep.)',
      ],
      bruteForce: {
        idea: 'From every cell, try every increasing path by plain DFS without memory.',
        code: `def longest_increasing_path(matrix):
    R, C = len(matrix), len(matrix[0])

    def longest_from(r, c):
        best = 1
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and matrix[nr][nc] > matrix[r][c]:
                best = max(best, 1 + longest_from(nr, nc))
        return best

    return max(longest_from(r, c) for r in range(R) for c in range(C))`,
        time: 'exponential in the worst case', space: '$O(RC)$ recursion',
      },
      optimized: {
        idea: 'Kahn on the implicit DAG (edges to larger neighbours): the number of levels is the longest path.',
        code: `def longest_increasing_path(matrix):
    R, C = len(matrix), len(matrix[0])
    DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))
    indeg = [[0] * C for _ in range(R)]       # number of smaller neighbours
    for r in range(R):
        for c in range(C):
            for dr, dc in DIRS:
                nr, nc = r + dr, c + dc
                if 0 <= nr < R and 0 <= nc < C and matrix[nr][nc] < matrix[r][c]:
                    indeg[r][c] += 1
    level = [(r, c) for r in range(R) for c in range(C) if indeg[r][c] == 0]
    length = 0
    while level:
        length += 1
        nxt = []
        for r, c in level:
            for dr, dc in DIRS:
                nr, nc = r + dr, c + dc
                if 0 <= nr < R and 0 <= nc < C and matrix[nr][nc] > matrix[r][c]:
                    indeg[nr][nc] -= 1
                    if indeg[nr][nc] == 0:
                        nxt.append((nr, nc))
        level = nxt
    return length`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: '**A DAG:** every edge goes to a strictly larger value, so a cycle would need a value larger than itself. Equal neighbours get no edge, so they cannot both be on a path. **Levels = longest path:** by the parallel-courses argument, a cell is in level $k$ exactly when the longest increasing path **ending** at it has $k$ cells (its counter hits 0 when its last smaller neighbour is processed, one level after the deepest of them). So the number of levels is the longest path. Each cell has at most 4 edges, so the whole peel is $O(RC)$. A memoised DFS (`longest_from` with a cache) is equally $O(RC)$, but its recursion can be $RC = 40,000$ deep on a snake-shaped matrix, beyond Python\'s default limit; the brute force recomputes the same suffixes again and again, which is exponential when many increasing paths share cells.' },
      ],
      tests: [
        { input: 'longest_increasing_path([[9, 9, 4], [6, 6, 8], [2, 1, 1]])', expected: '4' },
        { input: 'longest_increasing_path([[3, 4, 5], [3, 2, 6], [2, 2, 1]])', expected: '4' },
        { input: 'longest_increasing_path([[1]])', expected: '1' },
        { input: 'longest_increasing_path([[1, 2, 3], [6, 5, 4], [7, 8, 9]])', expected: '9' },
        { input: 'longest_increasing_path([[7, 7], [7, 7]])', expected: '1' },
        { input: 'longest_increasing_path([[1, 2]])', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print? (Kahn with a FIFO queue.)' }], code: `from collections import deque
edges = [(0, 2), (1, 2), (2, 3), (1, 3)]
adj = [[] for _ in range(4)]
indeg = [0] * 4
for u, v in edges:
    adj[u].append(v)
    indeg[v] += 1
queue = deque(v for v in range(4) if indeg[v] == 0)
order = []
while queue:
    u = queue.popleft()
    order.append(u)
    for v in adj[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            queue.append(v)
print(order)`, answer: '[0, 1, 2, 3]',
        why: 'Sources 0 and 1. Popping 0 leaves 2 with one predecessor; popping 1 frees 2 (and drops 3 to one); popping 2 frees 3.' },
      { type: 'truefalse', id: 'kc-source-sink', prompt: [{ t: 'p', text: 'Every DAG with at least one vertex has at least one source **and** at least one sink.' }], answer: true, why: 'Walking backwards from any vertex in a graph where every vertex has an in-edge must repeat a vertex, giving a cycle; walking forwards gives the same for out-edges. So a DAG has both.' },
      { type: 'mcq', id: 'kc-valid', prompt: [{ t: 'p', text: 'Edges $5 → 2$, $5 → 0$, $4 → 0$, $4 → 1$, $2 → 3$, $3 → 1$. Which list is **not** a topological order?' }], options: [
        { text: '`[5, 2, 3, 4, 1, 0]`', correct: false, why: 'Check edges: 5 before 2 and 0; 4 (pos 3) before 0 (pos 5) and 1 (pos 4); 2 before 3; 3 before 1. Valid.' },
        { text: '`[4, 5, 0, 2, 3, 1]`', correct: false, why: 'This is the lexicographically smallest order; every edge points forwards.' },
        { text: '`[5, 2, 3, 1, 4, 0]`', correct: true, why: '1 is at position 3 but 4 is at position 4, and $4 → 1$ is an edge: it points backwards.' },
        { text: '`[5, 4, 2, 3, 1, 0]`', correct: false, why: 'The reversed DFS finishing order: valid.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-direction', prompt: [{ t: 'p', text: 'In Course Schedule II, `[a, b]` means "$b$ before $a$". A solution builds the edge $a → b$ instead and runs Kahn. What happens?' }], options: [
        { text: 'It still detects impossibility correctly but returns orders reversed.', correct: true, why: 'A graph and its reverse have the same cycles, so the count test is unaffected; but every edge now points the wrong way, so the order is a valid order of the reversed graph.' },
        { text: 'It reports cycles that do not exist.', correct: false, why: 'Reversing every edge maps cycles to cycles and acyclic graphs to acyclic graphs.' },
        { text: 'It returns a correct order anyway, since any order works.', correct: false, why: 'With $[1, 0]$ it returns `[1, 0]`, which takes course 1 before its prerequisite 0.' },
        { text: 'It crashes on courses with no prerequisites.', correct: false, why: 'Those are simply sources (or sinks) of the reversed graph.' },
      ] },
      { type: 'complexity', id: 'cx-kahn', prompt: [{ t: 'p', text: 'Running time of Kahn\'s algorithm with a FIFO queue on $n$ vertices and $m$ edges stored as adjacency lists:' }], options: [
        { text: '$Θ(n + m)$', correct: true, why: 'Each vertex is queued and popped once; each edge decrements one counter once.' },
        { text: '$Θ(n · m)$', correct: false, why: 'That is the naive "rescan for a source" method, not Kahn.' },
        { text: '$Θ(n log n + m)$', correct: false, why: 'Only with a heap (for the smallest order). A FIFO queue has $O(1)$ operations.' },
        { text: '$Θ(n²)$', correct: false, why: 'That would be the cost with an adjacency matrix (scanning a full row per vertex).' },
      ] },
      { type: 'mcq', id: 'mcq-leftover', prompt: [{ t: 'p', text: 'Kahn stops with fewer than $n$ vertices output. The vertices that were never output are exactly:' }], options: [
        { text: 'The vertices that lie on a directed cycle or are reachable from one.', correct: true, why: 'A cycle vertex can never be freed first among its cycle, and anything downstream waits for it; conversely, every left-over vertex has a left-over predecessor, and walking back must hit a cycle.' },
        { text: 'The vertices that lie on a directed cycle.', correct: false, why: 'In $0 → 1 → 0$, $1 → 2$, vertex 2 is never output but is on no cycle.' },
        { text: 'The vertices from which a cycle can be reached.', correct: false, why: 'Those can be output: in $0 → 1 → 2 → 1$, vertex 0 reaches the cycle and is output first.' },
        { text: 'An arbitrary set that depends on the queue order.', correct: false, why: 'The set is determined by the graph; the queue order only changes the order of the output vertices.' },
      ] },
      { type: 'mcq', id: 'mcq-preorder', prompt: [{ t: 'p', text: 'Which of these is guaranteed to be a topological order of a DAG (DFS started from every undiscovered vertex in increasing order)?' }], options: [
        { text: 'The vertices in decreasing order of finishing time.', correct: true, why: 'Every edge $u → v$ has $finish(v) < finish(u)$ (white, black and grey cases).' },
        { text: 'The vertices in increasing order of discovery time.', correct: false, why: 'Edges $0 → 1$, $2 → 1$: discovery order 0, 1, 2 puts 1 before 2.' },
        { text: 'The vertices in increasing order of finishing time.', correct: false, why: 'That is the reverse: sinks first.' },
        { text: 'The vertices sorted by out-degree, largest first.', correct: false, why: 'Edges $0 → 1$, $1 → 2$, $1 → 3$: vertex 1 has out-degree 2 and vertex 0 only 1, so sorting by out-degree puts 1 before 0, breaking $0 → 1$.' },
      ] },
      { type: 'mcq', id: 'mcq-unique', prompt: [{ t: 'p', text: 'A DAG has exactly one topological order. Which statement must be true?' }], options: [
        { text: 'It contains a directed path through all $n$ vertices.', correct: true, why: 'Consecutive vertices of the unique order must be adjacent; otherwise swapping them gives a second order.' },
        { text: 'It has exactly $n − 1$ edges.', correct: false, why: '$0 → 1$, $1 → 2$, $0 → 2$ has 3 edges and a unique order.' },
        { text: 'Every vertex has in-degree at most 1.', correct: false, why: 'In the same example vertex 2 has in-degree 2.' },
        { text: 'It has no vertex of out-degree 0.', correct: false, why: 'Every DAG has a sink.' },
      ] },
      { type: 'mcq', id: 'mcq-heap', prompt: [{ t: 'p', text: 'With $n = 3$ and the single edge $2 → 0$, min-heap Kahn returns `[1, 2, 0]`. A problem asks instead to place 0 as early as possible, then 1, and so on. What should it return?' }], options: [
        { text: '`[2, 0, 1]`', correct: true, why: '0 must follow 2, so the earliest position for 0 is 2nd; then 1 goes last. That is not the lexicographically smallest order, so a different algorithm is needed (reversed graph, max-heap).' },
        { text: '`[1, 2, 0]`', correct: false, why: 'This is lexicographically smallest, but 0 sits in position 3 although position 2 is possible.' },
        { text: '`[0, 2, 1]`', correct: false, why: 'Not a topological order: $2 → 0$ points backwards.' },
        { text: '`[2, 1, 0]`', correct: false, why: 'Valid, but 0 could be earlier.' },
      ] },
    ],
    conceptual: [
      { id: 'con-existence', question: 'Prove that a directed graph has a topological order if and only if it has no directed cycle.',
        modelAnswer: [{ t: 'p', text: 'If there is a cycle $v₁ → … → vₖ → v₁$, any order would need $pos(v₁) < … < pos(vₖ) < pos(v₁)$, a contradiction. Conversely, a DAG with $n ≥ 1$ vertices has a source: otherwise walking backwards along incoming edges for $n$ steps repeats a vertex and exhibits a cycle. Remove the source; the rest is a DAG with $n − 1$ vertices and, by induction, has an order; put the source in front. Its edges all point out of it, so they point forwards.' }],
        rubric: ['Cycle ⇒ contradiction of positions.', 'Source lemma by walking backwards and pigeonhole.', 'Induction removing a source.'] },
      { id: 'con-dfs', question: 'Explain why reversing the DFS finishing order gives a topological order of a DAG, and what an edge into a grey vertex means.',
        modelAnswer: [{ t: 'p', text: 'When $u$ examines its edge $u → v$, $u$ is grey. If $v$ is white, $v$ is visited and finishes inside $u$\'s call, so before $u$. If $v$ is black, it already finished. If $v$ were grey, it would be on the current call path, hence an ancestor of $u$ with a path $v ⇝ u$; with the edge $u → v$ that is a cycle, impossible in a DAG. So every edge has $finish(v) < finish(u)$, and decreasing finish time is a topological order. A grey hit is exactly a back edge: the stack from $v$ to $u$ plus the edge is a cycle; and every cycle produces one, because the first discovered cycle vertex reaches its cycle predecessor through white vertices before it finishes.' }],
        rubric: ['Three cases white/black/grey.', 'Grey means ancestor, hence cycle.', 'Conclusion about decreasing finish time.'] },
      { id: 'con-kahn', question: 'Why does Kahn\'s algorithm output all n vertices exactly when the graph is a DAG, and why may the queue be replaced by any container?',
        modelAnswer: [{ t: 'p', text: 'A vertex is output only when its counter (predecessors not yet output) is 0, so the output is always consistent with every edge; in a cyclic graph, no cycle vertex can be the first of its cycle to be output, so fewer than $n$ are output. If the algorithm stops early on any graph, every left-over vertex has a left-over predecessor, so the left-over subgraph has no source and contains a cycle; hence a DAG gets all $n$. Nothing in the argument depends on which zero-counter vertex is chosen next, so a stack, a heap or any container works; the container only decides which of the valid orders is produced (FIFO gives levels, a min-heap the smallest order).' }],
        rubric: ['Counter invariant and forward edges.', 'Early stop ⇒ no source in the rest ⇒ cycle.', 'Container independence.'] },
    ],
    codingExercises: [
      { id: 'ex-check', prompt: [{ t: 'p', text: 'Write `is_topological(n, edges, order)`: does `order` list each of $0 … n − 1$ exactly once with every edge $u → v$ having $u$ first? $O(n + m)$.' }],
        starterCode: `def is_topological(n, edges, order):
    # your code here
    pass`,
        solution: `def is_topological(n, edges, order):
    if len(order) != n:
        return False
    pos = [-1] * n
    for i, v in enumerate(order):
        if not 0 <= v < n or pos[v] != -1:
            return False             # out of range or repeated
        pos[v] = i
    return all(pos[u] < pos[v] for u, v in edges)`,
        tests: [
          { input: 'is_topological(3, [(0, 1)], [2, 0, 1])', expected: 'True' },
          { input: 'is_topological(3, [(0, 1)], [1, 0, 2])', expected: 'False' },
          { input: 'is_topological(3, [], [0, 0, 1])', expected: 'False' },
          { input: 'is_topological(2, [(0, 1)], [0])', expected: 'False' },
          { input: 'is_topological(0, [], [])', expected: 'True' },
        ] },
      { id: 'ex-course-iv', prompt: [{ t: 'p', text: 'Course Schedule IV: courses $0 … n − 1$, `prerequisites` pairs `[a, b]` meaning **$a$ before $b$** (note the direction here), and `queries` `[u, v]`. For each query return whether $u$ is a (direct or indirect) prerequisite of $v$. The graph is a DAG. Use a topological order so that each course\'s set of prerequisites is built from its predecessors\' sets.' }],
        starterCode: `def check_if_prerequisite(n, prerequisites, queries):
    # your code here
    pass`,
        solution: `from collections import deque

def check_if_prerequisite(n, prerequisites, queries):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in prerequisites:
        adj[a].append(b)
        indeg[b] += 1
    before = [0] * n                  # bit u of before[v]: u is a prerequisite of v
    queue = deque(v for v in range(n) if indeg[v] == 0)
    while queue:
        u = queue.popleft()
        for v in adj[u]:
            before[v] |= before[u] | (1 << u)   # u's prerequisites, and u itself
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return [bool(before[v] >> u & 1) for u, v in queries]`,
        tests: [
          { input: 'check_if_prerequisite(2, [[1, 0]], [[0, 1], [1, 0]])', expected: '[False, True]' },
          { input: 'check_if_prerequisite(2, [], [[1, 0], [0, 1]])', expected: '[False, False]' },
          { input: 'check_if_prerequisite(3, [[1, 2], [1, 0], [2, 0]], [[1, 0], [1, 2]])', expected: '[True, True]' },
          { input: 'check_if_prerequisite(4, [[0, 1], [1, 2], [2, 3]], [[0, 3], [3, 0], [1, 1]])', expected: '[True, False, False]' },
        ] },
      { id: 'ex-parallel-iii', prompt: [{ t: 'p', text: 'Parallel Courses III: courses $1 … n$, `relations` `[prev, next]`, and `time[i]` = months to complete course $i + 1$. Any number of courses can run at once once their prerequisites are complete. Return the minimum number of months to complete all courses (the graph is a DAG).' }],
        starterCode: `def minimum_time(n, relations, time):
    # your code here
    pass`,
        solution: `from collections import deque

def minimum_time(n, relations, time):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in relations:
        adj[a - 1].append(b - 1)
        indeg[b - 1] += 1
    start = [0] * n                   # earliest start = latest finish among prerequisites
    queue = deque(v for v in range(n) if indeg[v] == 0)
    best = 0
    while queue:
        u = queue.popleft()
        finish = start[u] + time[u]
        best = max(best, finish)
        for v in adj[u]:
            start[v] = max(start[v], finish)
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return best`,
        tests: [
          { input: 'minimum_time(3, [[1, 3], [2, 3]], [3, 2, 5])', expected: '8' },
          { input: 'minimum_time(5, [[1, 5], [2, 5], [3, 5], [3, 4], [4, 5]], [1, 2, 3, 4, 5])', expected: '12' },
          { input: 'minimum_time(1, [], [7])', expected: '7' },
          { input: 'minimum_time(3, [], [1, 9, 4])', expected: '9' },
        ] },
    ],
    masteryChallenge: {
      id: 'topological-sort/sort-items-by-groups', title: 'Sort items by groups respecting dependencies', level: 'interview', patterns: ['topological-sort'],
      statement: [
        { t: 'p', text: 'There are $n$ items $0 … n − 1$ and $m$ groups. `group[i]` is the group of item $i$, or $−1$ if it belongs to no group. `before_items[i]` lists the items that must come before item $i$. Return an ordering of all items such that (1) every item appears after all items in its `before_items`, and (2) items of the same group are **next to each other** in the ordering. Return `[]` if impossible. Any valid ordering is accepted (tests check it with `check_items`, included in the code).' },
      ],
      examples: [
        { input: 'n = 8, m = 2, group = [-1, -1, 1, 0, 0, 1, 0, -1], before_items = [[], [6], [5], [6], [3, 6], [], [], []]', output: 'e.g. [6, 3, 4, 1, 5, 2, 0, 7]' },
        { input: 'same, but before_items = [[], [6], [5], [6], [3], [], [4], []]', output: '[]', explanation: '3 and 6 are in group 0, and the chain 6 → 3 → 4 → 6 is a cycle.' },
      ],
      constraints: ['$1 ≤ m ≤ n ≤ 3 × 10⁴$', 'total length of `before_items` $≤ 10⁵$', 'no item depends on itself'],
      hints: [
        'Give every ungrouped item its own new group, so every item has a group.',
        'Two orders are needed: an order of the **groups** and an order of the **items**. Which dependencies create edges between groups?',
        'Topologically sort the items and the groups separately (two Kahn runs). If either has a cycle, return `[]`.',
        'Output the groups in group order, and inside each group its items in item order.',
      ],
      bruteForce: {
        idea: 'Try every permutation of the items and return the first that satisfies both conditions (tiny $n$ only).',
        code: `from itertools import permutations

def check_items(n, m, group, before_items, result):
    if sorted(result) != list(range(n)):
        return False
    pos = {x: k for k, x in enumerate(result)}
    if any(pos[b] > pos[i] for i in range(n) for b in before_items[i]):
        return False
    for g in range(m):
        where = sorted(pos[i] for i in range(n) if group[i] == g)
        if where and where[-1] - where[0] != len(where) - 1:
            return False          # the group is not contiguous
    return True

def sort_items(n, m, group, before_items):
    for perm in permutations(range(n)):
        if check_items(n, m, group, before_items, perm):
            return list(perm)
    return []`,
        time: '$O(n! · (n + E))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Private groups for ungrouped items; item graph from all dependencies, group graph from cross-group dependencies; two Kahn runs; concatenate groups in group order with items in item order.',
        code: `from collections import deque

def check_items(n, m, group, before_items, result):
    if sorted(result) != list(range(n)):
        return False
    pos = {x: k for k, x in enumerate(result)}
    if any(pos[b] > pos[i] for i in range(n) for b in before_items[i]):
        return False
    for g in range(m):
        where = sorted(pos[i] for i in range(n) if group[i] == g)
        if where and where[-1] - where[0] != len(where) - 1:
            return False
    return True

def topo(count, adj, indeg):
    queue = deque(v for v in range(count) if indeg[v] == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return order if len(order) == count else None

def sort_items(n, m, group, before_items):
    group = group[:]
    for i in range(n):
        if group[i] == -1:
            group[i] = m              # a private group of its own
            m += 1
    item_adj, item_in = [[] for _ in range(n)], [0] * n
    group_adj, group_in = [[] for _ in range(m)], [0] * m
    for i in range(n):
        for b in before_items[i]:     # b must come before i
            item_adj[b].append(i)
            item_in[i] += 1
            if group[b] != group[i]:
                group_adj[group[b]].append(group[i])
                group_in[group[i]] += 1
    item_order = topo(n, item_adj, item_in)
    group_order = topo(m, group_adj, group_in)
    if item_order is None or group_order is None:
        return []
    members = [[] for _ in range(m)]
    for i in item_order:
        members[group[i]].append(i)   # item order is kept inside each group
    return [i for g in group_order for i in members[g]]`,
        time: '$O(n + m + E)$ for $E$ dependencies', space: '$O(n + m + E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The construction is valid when both sorts succeed.** Groups are contiguous by construction. Take a dependency "$b$ before $i$". If $b$ and $i$ share a group, both are in that group\'s block in item-topological order, so $b$ comes first. If not, the group graph has the edge $group(b) → group(i)$, so $b$\'s whole block precedes $i$\'s block.' },
        { t: 'p', text: '**If either sort fails, no answer exists.** A cycle among items violates condition (1) in any ordering. A cycle among groups $g₁ → g₂ → … → g₁$: each edge $g → h$ comes from an item of $g$ that must precede an item of $h$, and with contiguous blocks that forces the whole block $g$ before the whole block $h$; around the cycle, block $g₁$ would have to precede itself. Giving ungrouped items private groups loses nothing, because a singleton block is always contiguous. The checker tests exactly conditions (1) and (2), so the brute force is correct by exhaustion.' },
      ],
      tests: [
        { input: 'check_items(8, 2, [-1, -1, 1, 0, 0, 1, 0, -1], [[], [6], [5], [6], [3, 6], [], [], []], sort_items(8, 2, [-1, -1, 1, 0, 0, 1, 0, -1], [[], [6], [5], [6], [3, 6], [], [], []]))', expected: 'True' },
        { input: 'sort_items(8, 2, [-1, -1, 1, 0, 0, 1, 0, -1], [[], [6], [5], [6], [3], [], [4], []])', expected: '[]' },
        { input: 'sort_items(1, 1, [-1], [[]])', expected: '[0]' },
        { input: 'sort_items(3, 1, [0, -1, 0], [[], [0], [1]])', expected: '[]' },
        { input: 'check_items(4, 2, [0, 1, 0, 1], [[], [0], [], [2]], sort_items(4, 2, [0, 1, 0, 1], [[], [0], [], [2]]))', expected: 'True' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Topological order:** every edge $u → v$ has $u$ first. Exists **iff the graph is a DAG** (cycle ⇒ $pos(v₁) < pos(v₁)$; DAG ⇒ a source exists, remove it, induct). Usually not unique.',
      '**Kahn:** in-degree counters + a queue of sources; output, decrement out-neighbours, queue new zeros. $Θ(n + m)$. **Fewer than $n$ output ⇔ cycle**; the left-over vertices are those on or downstream of a cycle.',
      '**DFS:** white/grey/black; append at finish; **reverse** the finishing list. Every edge has $finish(v) < finish(u)$; an edge into a grey vertex is a cycle (the grey stack shows it). Use the iterative form in Python (default recursion limit 1000).',
      '**Container choice:** FIFO = levels (minimum parallel rounds = vertices on the longest path); min-heap = lexicographically smallest order, $O(n log n + m)$, greedy proof.',
      '**Unique order** ⇔ the queue never holds two vertices ⇔ consecutive vertices are adjacent (a path through all $n$).',
      '**DP on a DAG:** process in topological order; longest/heaviest path, shortest with negative weights, number of paths, all $O(n + m)$.',
      '**Pitfalls:** edge direction of prerequisite pairs, forgetting to reverse, preorder is not an order, seen sets do not detect directed cycles, isolated vertices must be output.',
    ],
    complexity: [
      { operation: 'Kahn / DFS order', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'Each vertex once, each edge once.' },
      { operation: 'smallest order (min-heap)', worst: '$O(n log n + m)$', space: '$Θ(n + m)$', why: '$n$ heap pushes and pops.' },
      { operation: 'DP over a DAG', worst: '$Θ(n + m)$', space: '$Θ(n)$ extra', why: 'One relaxation per edge in topological order.' },
    ],
    templates: [
      { id: 'tpl-kahn', title: 'Kahn with cycle check', code: `adj = [[] for _ in range(n)]
indeg = [0] * n
for u, v in edges:                 # u before v
    adj[u].append(v)
    indeg[v] += 1
queue = deque(v for v in range(n) if indeg[v] == 0)
order = []
while queue:
    u = queue.popleft()
    order.append(u)
    for v in adj[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            queue.append(v)
has_cycle = len(order) < n` },
      { id: 'tpl-dfs', title: 'DFS finishing order (recursive)', code: `color = [0] * n                    # 0 white, 1 grey, 2 black
finished = []
def visit(u):
    color[u] = 1
    for v in adj[u]:
        if color[v] == 1:
            raise ValueError('cycle')
        if color[v] == 0:
            visit(v)
    color[u] = 2
    finished.append(u)
for s in range(n):
    if color[s] == 0:
        visit(s)
order = finished[::-1]` },
      { id: 'tpl-levels', title: 'Kahn by levels (rounds)', code: `level = [v for v in range(n) if indeg[v] == 0]
rounds = 0
while level:
    rounds += 1
    nxt = []
    for u in level:
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                nxt.append(v)
    level = nxt` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'Topological order?', back: 'A listing of all vertices with $u$ before $v$ for every edge $u → v$.' },
    { id: 'fc-exists', front: 'When does a topological order exist?', back: 'Exactly when the directed graph has no cycle (is a DAG).' },
    { id: 'fc-source', front: 'Why does every DAG have a source?', back: 'Otherwise walking backwards along in-edges for $n$ steps repeats a vertex: a cycle.' },
    { id: 'fc-kahn', front: 'Kahn\'s algorithm in one line?', back: 'Queue the in-degree-0 vertices; pop, output, decrement out-neighbours, queue those that hit 0.' },
    { id: 'fc-kahn-cycle', front: 'How does Kahn detect a cycle?', back: 'It outputs fewer than $n$ vertices.' },
    { id: 'fc-leftover', front: 'Which vertices does Kahn leave over?', back: 'Those on a cycle or reachable from one.' },
    { id: 'fc-dfs', front: 'DFS topological order?', back: 'Reverse of the finishing order; an edge into a grey vertex means a cycle.' },
    { id: 'fc-grey', front: 'Why three colours, not two?', back: 'Black (finished) vertices can be reached again without a cycle; only grey (on the current path) closes one.' },
    { id: 'fc-heap', front: 'Lexicographically smallest order?', back: 'Kahn with a min-heap; $O(n log n + m)$.' },
    { id: 'fc-unique', front: 'When is the order unique?', back: 'When Kahn\'s queue never holds two vertices, i.e. consecutive vertices are adjacent.' },
    { id: 'fc-levels', front: 'Minimum rounds of parallel work?', back: 'Number of Kahn levels = vertices on the longest path.' },
    { id: 'fc-dp', front: 'Longest path in a DAG?', back: 'DP in topological order, $O(n + m)$ (NP-hard on general graphs).' },
    { id: 'fc-direction', front: 'Course Schedule `[a, b]` edge?', back: '$b → a$: $b$ is taken first.' },
  ],
};
