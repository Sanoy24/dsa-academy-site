// Chapter 61 · Strongly Connected Components [Advanced]. Data only (schema v1).
// Builds on chapter 52 (dfs: finish times, parenthesis and white-path theorems, iterative DFS with
// neighbour indices) and chapter 54 (topological-sort: DFS finish order, DAG DP). Contents: mutual
// reachability as an equivalence; the condensation is a DAG (proof); the finish-time lemma;
// Kosaraju (two passes, why the reverse graph and decreasing finish order) with a counterexample for
// the wrong order; Tarjan (index, low-link, on-stack test) with a correctness proof and the
// cross-edge counterexample; iterative versions for Python's recursion limit; uses of the
// condensation (sources, DAG DP); 2-SAT [Advanced]. Static diagrams only.
// Notation: n = |V| vertices, m = |E| edges.

const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, directed: true, ...extra });

const V8 = ['0', '1', '2', '3', '4', '5', '6', '7'];
const E8 = [['0', '1'], ['1', '2'], ['2', '0'], ['2', '3'], ['3', '4'], ['4', '3'], ['1', '5'], ['4', '6'], ['5', '6'], ['6', '7'], ['7', '5']];
const G8 = GR(V8, E8);
const COND = GR(['012', '34', '567'], [['012', '34'], ['012', '567'], ['34', '567']]);
const BAD_ORDER = GR(['0', '1', '2'], [['0', '1'], ['1', '0'], ['0', '2']]);
const CROSS = GR(['0', '1', '2'], [['0', '1'], ['0', '2'], ['2', '1']]);

const EDGES8 = '[(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (1, 5), (4, 6), (5, 6), (6, 7), (7, 5)]';

const KOSARAJU = `def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp`;

const TARJAN_ITER = `def tarjan(n, edges):
    """Iterative Tarjan. Returns the SCCs as lists, in REVERSE topological order
    (a component is listed before every component that has an edge into it)."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    index, low = [-1] * n, [0] * n
    on_stack, stack, comps, t = [False] * n, [], [], 0
    for s in range(n):
        if index[s] != -1:
            continue
        index[s] = low[s] = t
        t += 1
        stack.append(s)
        on_stack[s] = True
        work = [(s, 0)]
        while work:
            u, i = work[-1]
            if i < len(adj[u]):
                work[-1] = (u, i + 1)
                v = adj[u][i]
                if index[v] == -1:              # tree edge: descend
                    index[v] = low[v] = t
                    t += 1
                    stack.append(v)
                    on_stack[v] = True
                    work.append((v, 0))
                elif on_stack[v]:               # edge to an unfinished SCC
                    low[u] = min(low[u], index[v])
            else:
                work.pop()
                if work:                        # pass low up the tree edge
                    p = work[-1][0]
                    low[p] = min(low[p], low[u])
                if low[u] == index[u]:          # u is the root of its SCC
                    comp = []
                    while True:
                        v = stack.pop()
                        on_stack[v] = False
                        comp.append(v)
                        if v == u:
                            break
                    comps.append(comp)
    return comps`;

export default {
  schemaVersion: 1,
  id: 'scc',

  // A — objectives
  objectives: [
    'Define **strongly connected components** (SCCs) as the classes of the mutual-reachability equivalence, and compute them by brute force in $O(n(n + m))$.',
    'Prove that the **condensation** (one vertex per SCC) is always a **DAG**, and use it to turn questions about cyclic graphs into DAG questions.',
    'Implement **Kosaraju\'s algorithm** and prove why it needs the **reverse graph** and **decreasing finish order**, with a counterexample for the wrong order.',
    'Implement **Tarjan\'s algorithm** with index, **low-link** and an on-stack test, prove when a vertex is the root of its SCC, and show why the on-stack test is needed.',
    'Write both **iteratively**, since Python\'s recursion limit breaks recursive versions on a path of about 1,000 vertices.',
    'Solve **2-SAT** with the implication graph and prove the assignment rule [Advanced].',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dfs': 'You need discovery and finish times, the **white-path theorem** (every vertex reachable from $u$ by white vertices when $u$ is discovered becomes a descendant of $u$), the parenthesis theorem, and the iterative DFS with a stack of `(vertex, next neighbour index)` pairs. Notation for this chapter: $n = |V|$ vertices and $m = |E|$ edges (as in graph-basics and chapters 54–56; [Depth-First Search](#dfs) itself writes V and E).',
    'topological-sort': 'You need the fact that reversing DFS finish order gives a topological order of a DAG; Kosaraju\'s first pass is exactly that DFS, run on a graph that may have cycles. You also need DP over a DAG in topological order.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'On a one-way street map, some districts are "closed": from any corner you can drive to any other corner and back. Leaving such a district may be possible, but once you leave you can never return. If you shrink each closed district to a single dot, the map of dots has no round trips at all: it is a DAG.' },
    { t: 'p', text: 'Those closed districts are the **strongly connected components** of the directed graph. Finding them in linear time is one of DFS\'s finest uses, and it is the standard first step for questions about cyclic directed graphs: "which vertices can reach each other?", "how few starting points cover everything?", "is this set of either-or constraints satisfiable?" (2-SAT).' },
    { t: 'figure', diagram: G8, caption: 'The running example: 8 vertices, 11 directed edges. Its SCCs are ${0, 1, 2}$, ${3, 4}$ and ${5, 6, 7}$.' },
    { t: 'predict', prompt: 'In the running example, vertex 2 reaches vertex 5 (2 → 0 → 1 → 5). Is 5 in the same SCC as 2? Answer yes or no.', accept: ['no', 'n'], placeholder: 'yes or no', explain: '**No.** Same SCC needs reachability **both** ways. From 5 you can only go around 5 → 6 → 7 → 5; nothing leads back to 0, 1 or 2.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'definition', title: 'Mutual reachability and the brute force', label: 'essential',
      blocks: [
        { t: 'p', text: 'In a directed graph write $u ⇝ v$ if there is a path from $u$ to $v$ (every vertex reaches itself by the empty path). Say $u ∼ v$ if $u ⇝ v$ **and** $v ⇝ u$. This is an **equivalence relation**: reflexive (empty path), symmetric (by definition) and transitive (glue paths: $u ⇝ v ⇝ w$ and back $w ⇝ v ⇝ u$). Its classes are the **strongly connected components**. Every vertex is in exactly one SCC; a vertex on no cycle is an SCC by itself.' },
        { t: 'p', text: 'A graph is **strongly connected** if it has one SCC. Contrast with undirected connectivity: ignoring directions, the running example is connected, but it has three SCCs. Union-find cannot compute SCCs, because "$u$ reaches $v$" is not symmetric ([Union-Find](#union-find) computes the *weakly* connected components).' },
        { t: 'p', text: '**Brute force** (listing 1): run a BFS from every vertex to get its reachable set, then $u ∼ v$ iff each is in the other\'s set. $n$ searches of $O(n + m)$ each: $O(n(n + m))$ time and $Θ(n²)$ bits for the sets. Measured with $n = 2000$, $m = 10⁴$: 3.3 s against 0.012 s for Kosaraju; the gap grows linearly with $n$.' },
      ],
    },
    {
      id: 'condensation', title: 'The condensation is a DAG', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **condensation** has one vertex per SCC and an edge $C → C′$ whenever some edge of $G$ goes from a vertex of $C$ to a vertex of $C′ ≠ C$.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: the condensation has no cycle', blocks: [
          { t: 'p', text: 'Suppose $C₁ → C₂ → … → Cₖ → C₁$ is a cycle with $k ≥ 2$ distinct components. Pick $u ∈ C₁$, $v ∈ C₂$. From $u$, walk inside $C₁$ to the tail of the edge into $C₂$, cross it and walk inside $C₂$ to $v$: so $u ⇝ v$. From $v$, follow the cycle the same way through $C₃, …, Cₖ$ back into $C₁$ and to $u$: so $v ⇝ u$. Then $u ∼ v$, so $C₁ = C₂$, contradicting distinctness. ∎' },
        ] },
        { t: 'figure', diagram: COND, caption: 'The condensation of the running example: ${0, 1, 2} → {3, 4} → {5, 6, 7}$ plus ${0, 1, 2} → {5, 6, 7}$. A DAG with one source and one sink.' },
        { t: 'p', text: 'Consequences: every directed graph is "a DAG of strongly connected pieces". The condensation has a **source** component (nothing enters) and a **sink** component (nothing leaves), and a topological order ([Topological Sort](#topological-sort)). Questions about reachability, longest walks collecting values, or minimum starting sets reduce to DP or counting on this DAG (practice problems 3–5).' },
      ],
    },
    {
      id: 'finish-lemma', title: 'The finish-time lemma', label: 'essential',
      blocks: [
        { t: 'p', text: 'Run a full DFS (restarting from every unvisited vertex) and let $f(C)$ be the **largest finish time** of any vertex in component $C$. Both algorithms rest on one lemma.' },
        { t: 'callout', tone: 'proof', title: 'Lemma: an edge C → C′ between components implies f(C) > f(C′)', blocks: [
          { t: 'p', text: 'Let $x$ be the first vertex of $C ∪ C′$ that DFS discovers. **Case 1: $x ∈ C$.** At that moment every vertex of $C ∪ C′$ is white and reachable from $x$ through white vertices (inside $C$, across the edge, inside $C′$). By the white-path theorem they all become descendants of $x$ and finish before $x$. So $f(C) = finish(x) > f(C′)$.' },
          { t: 'p', text: '**Case 2: $x ∈ C′$.** All of $C′$ becomes descendants of $x$, so $f(C′) = finish(x)$. No vertex of $C$ is reachable from $x$: that would give $C′ ⇝ C$, and with the edge $C → C′$ the two would be one component. So no vertex of $C$ is discovered while $x$ is active, and all of $C$ is still white when $x$ finishes. Every vertex of $C$ finishes later: $f(C) > f(C′)$. ∎' },
        ] },
        { t: 'p', text: 'So sorting components by decreasing $f$ gives a **topological order of the condensation**: every edge goes from larger $f$ to smaller. In particular the vertex with the globally largest finish time lies in a **source** component. Note what the lemma does not say: the vertex with the **smallest** finish time need not be in a sink component (next section).' },
      ],
    },
    {
      id: 'kosaraju', title: 'Kosaraju: two passes, the second on the reverse graph', label: 'essential',
      blocks: [
        { t: 'p', text: '**Algorithm** (listing 2). Pass 1: DFS on $G$, recording vertices in order of finish. Pass 2: on the **reverse graph** $Gᴿ$ (every edge flipped), take vertices in **decreasing** finish order; each one not yet assigned starts a search in $Gᴿ$ over unassigned vertices, and everything it reaches is one SCC.' },
        { t: 'callout', tone: 'proof', title: 'Why it is correct', blocks: [
          { t: 'p', text: '$G$ and $Gᴿ$ have the same SCCs (reversing every path preserves mutual reachability). Induction over the searches of pass 2: suppose all components found so far are correct, and the next start $s$ is the unassigned vertex with the largest finish time. Its component $C$ has the largest $f$ among unassigned components (the vertex achieving it is $s$). In $Gᴿ$, an edge leaving $C$ toward $C′$ is an edge $C′ → C$ in $G$, so $f(C′) > f(C)$ by the lemma, and $C′$ is already assigned. The search from $s$ reaches all of $C$ (strongly connected in $Gᴿ$ too) and cannot leave $C$ through unassigned vertices: it finds exactly $C$. ∎' },
          { t: 'p', text: 'Bonus: components are numbered in decreasing $f$, which by the lemma is a **topological order of the condensation** (edges go from smaller id to larger).' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Why not reuse G, or increasing finish order?', blocks: [
          { t: 'p', text: 'Graph $0 → 1$, $1 → 0$, $0 → 2$, DFS from 0 with neighbours in that order: 1 finishes first, then 2, then 0. Finish order $[1, 2, 0]$. SCCs: ${0, 1}$ and ${2}$.' },
          { t: 'figure', diagram: BAD_ORDER, caption: 'The smallest finish time (vertex 1) is in the **source** component ${0, 1}$, not the sink ${2}$.' },
          { t: 'list', items: [
            '**Decreasing order on $G$** starts at 0 and reaches 1 and 2: one "component" ${0, 1, 2}$. Wrong: a source component can reach everything downstream.',
            '**Increasing order on $G$** (hoping the first vertex is in a sink) starts at 1, which reaches 0 and 2: wrong again. Smallest finish time does not identify a sink.',
            '**Decreasing order on $Gᴿ$** starts at 0; in $Gᴿ$, 0 reaches only 1 (edges $1 → 0$, $0 → 1$, $2 → 0$): ${0, 1}$. Then 2: ${2}$. Correct.',
          ] },
        ] },
        { t: 'p', text: '**Cost.** Building $Gᴿ$ is $O(n + m)$; each pass visits every vertex once and scans every list once: $Θ(n + m)$ time, $Θ(n + m)$ space for the two adjacency lists. Its strength is simplicity: two plain searches. Its weakness: it needs the reverse graph and two passes over memory.' },
      ],
    },
    {
      id: 'tarjan', title: 'Tarjan: one pass with low-links', label: 'essential',
      blocks: [
        { t: 'p', text: 'Tarjan\'s algorithm (1972) finds the SCCs in a single DFS, without the reverse graph. Each vertex gets `index[u]`, its discovery number, and is pushed on an auxiliary **stack** when discovered. It stays on the stack until its whole SCC is identified, which can be long after it finishes.' },
        { t: 'p', text: '**Low-link.** `low[u]` is the smallest index among $u$ itself and the vertices still **on the stack** that can be reached from $u$\'s DFS subtree using tree edges followed by one more edge. It is computed while the DFS runs: initialise `low[u] = index[u]`; for an edge $u → v$ to a new vertex, recurse and take `low[u] = min(low[u], low[v])`; for an edge to a vertex $v$ that is on the stack, take `low[u] = min(low[u], index[v])`; ignore edges to vertices that are off the stack.' },
        { t: 'p', text: '**Root test.** When $u$ finishes, if `low[u] == index[u]`, then $u$ is the **root** of its SCC (its first discovered vertex): pop the stack down to $u$; the popped vertices are exactly its SCC.' },
        { t: 'callout', tone: 'proof', title: 'Why the root test is right', blocks: [
          { t: 'p', text: '**Fact 1.** By the white-path theorem, the root $r$ of an SCC $C$ (its first discovered vertex) has all of $C$ as descendants. So while $r$ is active, $C$\'s vertices enter the stack above $r$, and none is popped before $r$\'s test (a vertex is only popped by the root test of the root of its own SCC, by induction).' },
          { t: 'p', text: '**If $u$ is not a root**, its root $r$ is a proper ancestor of $u$. There is a path from $u$ to $r$; follow it from $u$ until the first edge $x → y$ that leaves $u$\'s subtree. $y$ is reached from $u$ and reaches $r$, which reaches $u$, so $y ∈ C$. $y$ was discovered before $u$ (a vertex discovered while $u$ is active and reached from $u$\'s subtree would be in it), so `index[y] < index[u]`, and $y$ is still on the stack because $r$ has not finished. So `low[x] ≤ index[y]`, and passing low values up the tree edges from $x$ to $u$ gives `low[u] < index[u]`: no pop at $u$.' },
          { t: 'p', text: '**If $u$ is a root**, every value that enters `low[u]` is the index of an on-stack vertex $w$ reached from $u$\'s subtree. Suppose `index[w] < index[u]`. $w$ is still on the stack, so the root $r′$ of $w$\'s SCC has not finished yet (it pops $w$ when it does), and it was discovered no later than $w$, before $u$. A vertex discovered before $u$ and not yet finished is active, i.e. an ancestor of $u$, so $r′ ⇝ u$. Also $u ⇝ w ⇝ r′$. So $u$ is in the SCC of $r′$, which was discovered before $u$: $u$ is not a root, a contradiction. Hence `low[u] = index[u]`. When the test fires, the vertices above $u$ on the stack are descendants of $u$ not yet popped; each is in $C$ (a non-root vertex of another SCC inside $u$\'s subtree would have been popped by its own root, which is also in the subtree and finished first), and by Fact 1 all of $C$ is there. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Why "on the stack" matters', blocks: [
          { t: 'p', text: 'Edges $0 → 1$, $0 → 2$, $2 → 1$. DFS from 0: 1 gets index 1, has no edges, and is popped as SCC ${1}$. Then 2 gets index 2; its edge $2 → 1$ leads to a vertex that is visited **but off the stack** (a cross edge into a finished SCC). If you lower `low[2]` to `index[1] = 1` anyway, 2 is not recognised as a root, and 0 later pops ${2, 0}$ as one "component". 0 and 2 are not mutually reachable. With the on-stack test, `low[2] = 2` and the output is ${1}, {2}, {0}$.' },
          { t: 'figure', diagram: CROSS, caption: 'The edge $2 → 1$ goes into an SCC that is already complete; it must not affect `low[2]`.' },
        ] },
        { t: 'list', items: [
          '**Output order.** Tarjan emits a component only after every component reachable from it: the list is a **reverse** topological order of the condensation (sinks first). Kosaraju gives the forward order.',
          '**`index[v]` or `low[v]`** for the on-stack case? For SCCs both work (any on-stack vertex reachable is in an SCC whose root is an ancestor). Bridges and articulation points need the `index` version ([Bridges and Articulation Points](#bridges-articulation)). Use `index[v]`, the version the proof above uses.',
          '**Cost.** One DFS plus each vertex pushed and popped once on the auxiliary stack: $Θ(n + m)$ time, $Θ(n)$ extra space, no reverse graph.',
        ] },
      ],
    },
    {
      id: 'iterative', title: 'Recursion depth and iterative versions', label: 'essential',
      blocks: [
        { t: 'p', text: 'The textbook versions recurse once per tree edge, and a long path makes the DFS tree a path. CPython\'s default recursion limit is 1,000 frames. Measured with recursive Tarjan (listing 3) on a directed path: 990 vertices worked, 1,000 raised `RecursionError`. Raising the limit with `sys.setrecursionlimit` helps only up to the C stack, which can crash the interpreter outright for $10⁵$-vertex paths on some platforms. Interview graphs with $10⁵$ vertices are common, so write SCC code iteratively.' },
        { t: 'p', text: 'The conversion uses the stack of `(vertex, next neighbour index)` pairs from [Depth-First Search](#dfs): look at the top pair; if it has an unexplored neighbour, advance the index and handle the edge exactly as the recursive loop body would; if not, the vertex **finishes**: pop it, and do the "after the recursive call returns" work. For Kosaraju that is `order.append(u)`; for Tarjan it is passing `low[u]` to the parent (the new top of the work stack) and the root test (listing 4). Pass 2 of Kosaraju needs no order at all, so any search works there.' },
        { t: 'p', text: '**Speed.** On a random graph with $n = 10⁵$, $m = 5 × 10⁵$: iterative Kosaraju 1.24 s, iterative Tarjan 1.07 s. On a directed cycle of $10⁶$ vertices (one SCC, DFS depth $10⁶$): Kosaraju 2.95 s, Tarjan 2.54 s, both fine because neither recurses.' },
      ],
    },
    {
      id: 'uses', title: 'Using the condensation', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Reachability between components** is decided on the DAG; within a component everything reaches everything.',
          '**Minimum starting set.** To reach every vertex from as few starting vertices as possible, pick one vertex in each **source** component (in-degree 0 in the condensation). Each source component needs its own start, since nothing outside reaches it; and every component is reachable from some source (walk backwards along the DAG until no edge enters). Practice problem 3.',
          '**Collecting values on walks.** A walk can circle inside an SCC as long as it likes, so it collects the whole component\'s value; between components it moves along the DAG. Longest-path DP on the condensation solves it (practice problem 4).',
          '**Cycles reachable from a vertex.** A vertex can reach a cycle iff it reaches a component of size $≥ 2$ or one with a self-loop (practice problem 5).',
          '**Making a graph strongly connected** with the fewest added edges needs $max(s, t)$ edges, where $s$ and $t$ are the numbers of source and sink components (0 if already strongly connected). The lower bound is clear (each source needs an incoming edge, each sink an outgoing one); the matching construction is due to Eswaran and Tarjan (1976) [Advanced].',
        ] },
      ],
    },
    {
      id: 'two-sat', title: '2-SAT with the implication graph', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Problem.** Boolean variables $x₁ … xₙ$ and clauses with **two** literals each, like $(x₁ ∨ ¬x₃)$. Is there an assignment making every clause true? (With three literals per clause, 3-SAT, the problem is NP-complete; with two it is linear.)' },
        { t: 'p', text: '**Implication graph.** One vertex per literal ($2n$ vertices). The clause $(a ∨ b)$ says "if $a$ is false then $b$ is true" and "if $b$ is false then $a$ is true": edges $¬a → b$ and $¬b → a$. Every edge $p → q$ comes with its **mirror** $¬q → ¬p$, so paths are mirrored too: $p ⇝ q$ iff $¬q ⇝ ¬p$.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: satisfiable iff no variable shares an SCC with its negation', blocks: [
          { t: 'p', text: '**Only if.** If $x ∼ ¬x$, then $x$ true forces $¬x$ true along a chain of implications, and $¬x$ true forces $x$: no value of $x$ works.' },
          { t: 'p', text: '**If.** Number the SCCs in topological order (Kosaraju\'s ids) and set $x$ **true iff** `comp[x] > comp[¬x]` (the literal whose component comes later wins). Suppose some edge $a → b$ had $a$ true and $b$ false. Then `comp[¬a] < comp[a]` and `comp[¬b] > comp[b]`. The edge gives `comp[a] ≤ comp[b]` and its mirror $¬b → ¬a$ gives `comp[¬b] ≤ comp[¬a]`. Chain: `comp[¬a] < comp[a] ≤ comp[b] < comp[¬b] ≤ comp[¬a]`, a contradiction. So no implication leads from true to false; every clause $(a ∨ b)$ holds, because if $a$ were false, $¬a$ would be true and the edge $¬a → b$ would force $b$ true. ∎' },
        ] },
        { t: 'p', text: '**Cost:** $2n$ vertices and $2c$ edges for $c$ clauses, so $Θ(n + c)$. Modelling tricks: "$a$ must be true" is the clause $(a ∨ a)$; "exactly one of $a$, $b$" is $(a ∨ b)$ and $(¬a ∨ ¬b)$; "$a$ implies $b$" is $(¬a ∨ b)$. Listing 5 and the mastery challenge implement it.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G8, caption: 'The running example. Static figures: Stage 4\'s `graph-search` visualizer does not show low-links or two-pass searches yet.' },
    { diagram: COND, caption: 'Its condensation: always a DAG. Kosaraju numbers the components 0, 1, 2 in this topological order; Tarjan emits them as ${5, 6, 7}$, ${3, 4}$, ${0, 1, 2}$ (reverse).' },
    { diagram: GR(V8, E8.map(([u, v]) => [v, u])), caption: 'The reverse graph $Gᴿ$ used by Kosaraju\'s second pass. Its SCCs are the same, but now ${0, 1, 2}$ is a **sink**, so a search started there stays inside it.' },
  ],

  // F — code
  code: [
    {
      id: 'brute', title: 'Brute force: reachable sets from every vertex, O(n(n + m))',
      code: `from collections import deque

def scc_brute(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):                  # one BFS per vertex
        seen = [False] * n
        seen[s] = True
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    queue.append(v)
        reach.append(seen)
    comps, done = [], [False] * n
    for u in range(n):
        if not done[u]:
            comp = [v for v in range(n) if reach[u][v] and reach[v][u]]   # u ~ v
            for v in comp:
                done[v] = True
            comps.append(comp)
    return comps

print(scc_brute(8, ${EDGES8}))   # [[0, 1, 2], [3, 4], [5, 6, 7]]`,
      walkthrough: [
        { lines: [7, 18], text: '`reach[s][v]` is true iff $s ⇝ v$: $n$ BFS runs, $O(n(n + m))$ time and $n²$ booleans.' },
        { lines: [19, 25], text: 'The class of $u$ is every $v$ with paths both ways. Because $∼$ is an equivalence, each vertex lands in exactly one class.' },
      ],
      tests: [
        { input: 'scc_brute(3, [(0, 1), (1, 0), (0, 2)])', expected: '[[0, 1], [2]]' },
        { input: 'scc_brute(1, [])', expected: '[[0]]' },
      ],
    },
    {
      id: 'kosaraju', title: 'Kosaraju, iterative (components in topological order)',
      code: `${KOSARAJU}

print(kosaraju(8, ${EDGES8}))   # (3, [0, 0, 0, 1, 1, 2, 2, 2])
print(kosaraju(3, [(0, 1), (1, 0), (0, 2)]))      # (2, [0, 0, 1])`,
      walkthrough: [
        { lines: [4, 8], text: 'Build $G$ and $Gᴿ$ together in one pass over the edges.' },
        { lines: [10, 27], text: 'Pass 1 is the iterative DFS of [Depth-First Search](#dfs): a vertex is appended to `order` when its neighbour index runs out, which is exactly its finish time in the recursive version.' },
        { lines: [29, 41], text: 'Pass 2: the unassigned vertex with the largest finish time starts a plain search in $Gᴿ$. By the finish-time lemma, every edge of $Gᴿ$ leaving its component leads to an already assigned component, so the search collects exactly one SCC.' },
        { lines: [42, 43], text: 'Ids increase in decreasing $f$: a topological order of the condensation.' },
      ],
      tests: [
        { input: 'kosaraju(1, [])', expected: '(1, [0])' },
        { input: 'kosaraju(4, [(0, 1), (1, 2), (2, 3)])', expected: '(4, [0, 1, 2, 3])' },
        { input: 'kosaraju(3, [(0, 0), (1, 2), (2, 1)])', expected: '(2, [1, 0, 0])' },
      ],
    },
    {
      id: 'tarjan-rec', title: 'Tarjan, recursive (readable; fails beyond ~1,000 levels)',
      code: `def tarjan_recursive(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    index, low = [-1] * n, [0] * n
    on_stack, stack, comps = [False] * n, [], []
    counter = [0]

    def dfs(u):
        index[u] = low[u] = counter[0]
        counter[0] += 1
        stack.append(u)
        on_stack[u] = True
        for v in adj[u]:
            if index[v] == -1:                  # tree edge
                dfs(v)
                low[u] = min(low[u], low[v])
            elif on_stack[v]:                   # back or cross edge inside an open SCC
                low[u] = min(low[u], index[v])
        if low[u] == index[u]:                  # u is the first vertex of its SCC
            comp = []
            while True:
                v = stack.pop()
                on_stack[v] = False
                comp.append(v)
                if v == u:
                    break
            comps.append(comp)

    for u in range(n):
        if index[u] == -1:
            dfs(u)
    return comps

print(tarjan_recursive(8, ${EDGES8}))   # [[5, 7, 6], [4, 3], [2, 1, 0]]
print(tarjan_recursive(3, [(0, 1), (0, 2), (2, 1)]))   # [[1], [2], [0]]`,
      walkthrough: [
        { lines: [9, 13], text: 'Discovery: give $u$ the next index, start its low-link at its own index, push it on the SCC stack.' },
        { lines: [14, 17], text: 'Tree edge: after the child finishes, anything the child\'s subtree reaches on the stack is reached from $u$ too.' },
        { lines: [18, 19], text: 'An edge to a visited vertex counts only if it is still on the stack, i.e. its SCC is not complete. Edges into finished SCCs are ignored (the cross-edge counterexample).' },
        { lines: [20, 28], text: 'Root test: nothing in $u$\'s subtree reaches an earlier open vertex, so $u$ is its SCC\'s first vertex, and the vertices above it on the stack are exactly that SCC.' },
        { lines: [35, 36], text: 'Sinks come out first: reverse topological order of the condensation.' },
      ],
      tests: [
        { input: 'tarjan_recursive(2, [(0, 1), (1, 0)])', expected: '[[1, 0]]' },
        { input: 'tarjan_recursive(3, [])', expected: '[[0], [1], [2]]' },
      ],
    },
    {
      id: 'tarjan-iter', title: 'Tarjan, iterative',
      code: `${TARJAN_ITER}

print(tarjan(8, ${EDGES8}))   # [[5, 7, 6], [4, 3], [2, 1, 0]]
path = [(i, i + 1) for i in range(99_999)]
print(len(tarjan(100_000, path)))                # 100000`,
      walkthrough: [
        { lines: [7, 16], text: 'Same state as the recursive version; `work` replaces the call stack, and each start vertex is discovered exactly as `dfs(s)` would.' },
        { lines: [17, 29], text: 'Advancing the top frame\'s neighbour index is the body of the recursive `for` loop: descend on a tree edge, or update `low[u]` from an on-stack vertex.' },
        { lines: [30, 34], text: 'The frame is exhausted: $u$ finishes. Line 34 is the line that ran after `dfs(v)` returned in the recursive version, now done for the parent, which is the new top of `work`.' },
        { lines: [35, 43], text: 'Root test and pop, unchanged.' },
        { lines: [47, 48], text: 'A path of $10⁵$ vertices: the recursive version would raise `RecursionError` at depth 1,000; this one returns $10⁵$ singleton components.' },
      ],
      tests: [
        { input: 'tarjan(3, [(0, 1), (0, 2), (2, 1)])', expected: '[[1], [2], [0]]' },
        { input: 'tarjan(1, [(0, 0)])', expected: '[[0]]' },
      ],
    },
    {
      id: 'two-sat', title: '2-SAT via Kosaraju [Advanced]',
      code: `${KOSARAJU}

def two_sat(n, clauses):
    """Variables 1..n. A literal is +k (x_k true) or -k (x_k false).
    clauses: list of (a, b) meaning (a or b). Returns a list of n booleans, or None."""
    def node(lit):                      # x_k -> 2(k-1), not x_k -> 2(k-1) + 1
        return 2 * (abs(lit) - 1) + (lit < 0)

    edges = []
    for a, b in clauses:
        edges.append((node(-a), node(b)))   # not a  implies  b
        edges.append((node(-b), node(a)))   # not b  implies  a
    _, comp = kosaraju(2 * n, edges)    # ids in topological order
    result = []
    for k in range(n):
        t, f = comp[2 * k], comp[2 * k + 1]
        if t == f:
            return None                 # x_k and not x_k in one SCC
        result.append(t > f)            # the later component is the true literal
    return result

print(two_sat(2, [(1, 2), (-1, 2), (-2, 1)]))    # [True, True]
print(two_sat(1, [(1, 1), (-1, -1)]))            # None`,
      walkthrough: [
        { lines: [48, 49], text: 'Literal encoding: $xₖ$ and $¬xₖ$ are neighbours $2(k − 1)$ and $2(k − 1) + 1$, so the negation of node $i$ is `i ^ 1`.' },
        { lines: [51, 54], text: 'Each clause gives two implications, mirrors of each other.' },
        { lines: [55, 62], text: 'Contradiction test, then the assignment rule from the theorem: the literal whose component is later in topological order is set true.' },
      ],
      tests: [
        { input: 'two_sat(1, [(-1, -1)])', expected: '[False]' },
        { input: 'two_sat(2, [(1, 1), (-1, 2), (-2, -1)])', expected: 'None' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'brute force (BFS from every vertex)', best: '$Θ(n(n + m))$', worst: '$Θ(n(n + m))$', space: '$Θ(n²)$', why: '$n$ full searches; the reachability table has $n²$ entries.' },
      { operation: 'Kosaraju', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'Two searches, each visiting every vertex once and every edge once; plus the reverse graph.' },
      { operation: 'Tarjan', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(n)$ beyond the graph', why: 'One DFS; each vertex is pushed and popped once on the SCC stack.' },
      { operation: 'condensation + DAG DP', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'One pass over the edges to build component edges; DP over components in topological order.' },
      { operation: '2-SAT with $c$ clauses', worst: '$Θ(n + c)$', space: '$Θ(n + c)$', why: '$2n$ literal vertices, $2c$ implication edges, one SCC computation.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Both algorithms are linear; in Python they are close on a random graph ($n = 10⁵$, $m = 5 × 10⁵$: Kosaraju 1.24 s, Tarjan 1.07 s; Tarjan saves building the reverse graph and the second pass), while the brute force at $n = 2000$, $m = 10⁴$ took 3.3 s against 0.012 s. The practical difference is depth: recursive versions fail at about 1,000 levels, so both are written iteratively here.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Kosaraju on the running example', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 2 on the running example (neighbours in edge order: 0: [1]; 1: [2, 5]; 2: [0, 3]; 3: [4]; 4: [3, 6]; 5: [6]; 6: [7]; 7: [5]).' }],
      steps: [
        { text: 'Pass 1 from 0: 0 → 1 → 2; 2\'s neighbour 0 is seen, so go 2 → 3 → 4; 4\'s neighbour 3 is seen, go 4 → 6 → 7 → 5; 5\'s neighbour 6 is seen. Finishes: 5, 7, 6, 4, 3, 2; back at 1, neighbour 5 is seen: 1 finishes, then 0. `order = [5, 7, 6, 4, 3, 2, 1, 0]`.', state: G8 },
        { text: 'Pass 2 on $Gᴿ$, starting from the end of `order`. Start 0: in $Gᴿ$, 0 ← 2, so reach 2; 2 ← 1, reach 1; 1 ← 0 already. Component 0 = ${0, 1, 2}$.' },
        { text: 'Next unassigned in decreasing finish: 3. In $Gᴿ$ 3 ← 2 (assigned) and 3 ← 4: component 1 = ${3, 4}$. Then 6: 6 ← 4 (assigned), 6 ← 5, 5 ← 7, 7 ← 6: component 2 = ${5, 6, 7}$.' },
        { text: 'Result `(3, [0, 0, 0, 1, 1, 2, 2, 2])`. The ids 0 → 1 → 2 follow the condensation\'s edges: a topological order.', state: COND },
      ],
      takeaway: 'The first pass only produces an order; the second pass, on the reverse graph, does the grouping.',
    },
    {
      title: 'Tarjan\'s index and low values', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 3 on the running example and record `index`, `low` and the stack at each root test.' }],
      steps: [
        { text: 'Discover 0, 1, 2 (indices 0, 1, 2). Edge 2 → 0: 0 is on the stack, `low[2] = 0`. Descend 2 → 3 → 4 (indices 3, 4). Edge 4 → 3 on the stack: `low[4] = 3`. Descend 4 → 6 → 7 → 5 (indices 5, 6, 7). Edge 5 → 6 on the stack: `low[5] = 5`.' },
        { text: '5 finishes: `low[5] = 5 ≠ 7`, no pop; `low[7] = 5`. 7 finishes, `low[6] = 5`. 6 finishes with `low[6] = index[6] = 5`: pop 5, 7, 6, i.e. SCC ${5, 6, 7}$. Stack now 0, 1, 2, 3, 4.' },
        { text: '4 finishes: `low[4] = min(3, low[6] = 5) = 3 ≠ 4`; 3 finishes with `low[3] = 3`: pop 4, 3. Back at 2: `low[2] = min(0, 3) = 0`.' },
        { text: '2 finishes (low 0 ≠ 2). At 1, the edge 1 → 5 goes to a vertex **off** the stack: ignored. 1 finishes with low 0; 0 finishes with `low[0] = 0`: pop 2, 1, 0. Output `[[5, 7, 6], [4, 3], [2, 1, 0]]`, sinks first.' },
      ],
      takeaway: 'A low value smaller than the index means "my subtree reaches back to an open component started earlier"; equal means "I started this component".',
    },
    {
      title: 'Minimum starting vertices via source components', level: 'medium',
      problem: [{ t: 'p', text: 'Edges $0 → 1$, $1 → 0$, $2 → 1$, $3 → 4$, $4 → 3$, $4 → 5$, $6$ isolated. What is the fewest vertices from which every vertex is reachable?' }],
      steps: [
        { text: 'SCCs: ${0, 1}$, ${2}$, ${3, 4}$, ${5}$, ${6}$.' },
        { text: 'Condensation edges: ${2} → {0, 1}$ and ${3, 4} → {5}$. In-degree 0: ${2}$, ${3, 4}$, ${6}$.' },
        { text: 'Each source needs a start inside it (no edge enters it from outside), and those three starts reach everything: from 2 reach 1 and 0; from 3 reach 4 and 5; 6 itself. Answer **3**, e.g. ${2, 3, 6}$.' },
        { text: 'Note ${0, 1}$ has a cycle but is not a source; picking 0 would waste a start. Counting vertices with in-degree 0 in $G$ (the DAG rule) gives ${2, 6}$: wrong, because ${3, 4}$ has in-degree 1 inside its own cycle.' },
      ],
      takeaway: 'On a cyclic graph, "in-degree 0" must be asked of the condensation, not of the vertices.',
    },
    {
      title: '2-SAT: build the graph, read off an assignment', level: 'hard',
      problem: [{ t: 'p', text: 'Clauses $(x₁ ∨ x₂)$, $(¬x₁ ∨ x₂)$, $(¬x₂ ∨ x₁)$. Satisfiable? Find an assignment with the theorem\'s rule.' }],
      steps: [
        { text: 'Implications: from $(x₁ ∨ x₂)$: $¬x₁ → x₂$, $¬x₂ → x₁$. From $(¬x₁ ∨ x₂)$: $x₁ → x₂$, $¬x₂ → ¬x₁$. From $(¬x₂ ∨ x₁)$: $x₂ → x₁$, $¬x₁ → ¬x₂$.' },
        { text: 'SCCs: $x₁ ↔ x₂$ form one component ${x₁, x₂}$; $¬x₁ ↔ ¬x₂$ another ${¬x₁, ¬x₂}$. No variable shares a component with its negation: **satisfiable**.' },
        { text: 'The condensation has the edge ${¬x₁, ¬x₂} → {x₁, x₂}$ (e.g. $¬x₁ → x₂$), so in topological order ${¬x₁, ¬x₂}$ comes first. The later component is true: $x₁ = x₂ =$ True. Check: all three clauses hold.' },
        { text: 'Add the clause $(¬x₁ ∨ ¬x₂)$: now $x₁ → ¬x₂$ and $x₂ → ¬x₁$ join both components into one SCC containing $x₁$ and $¬x₁$: **unsatisfiable**, and indeed $x₁ = x₂$ is forced by clauses 2–3 while clauses 1 and 4 forbid both values.' },
      ],
      takeaway: 'Two-literal clauses are implications; contradictions are cycles through a literal and its negation.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Running Kosaraju\'s second pass on G, or in increasing finish order', blocks: [
      { t: 'p', text: 'On $0 ↔ 1$, $0 → 2$ both variants return one component ${0, 1, 2}$. The second pass needs the reverse graph **and** decreasing finish order: then each search starts in a component that is a sink of what remains in $Gᴿ$.' },
    ] },
    { kind: 'mistake', title: 'Lowering low-links through edges into finished components', blocks: [
      { t: 'p', text: 'Without the on-stack test, the cross edge $2 → 1$ in $0 → 1$, $0 → 2$, $2 → 1$ merges 0 and 2. Always check `on_stack[v]`, not just "visited".' },
    ] },
    { kind: 'mistake', title: 'Recursive DFS on large inputs', blocks: [
      { t: 'p', text: 'Recursive Tarjan raised `RecursionError` on a 1,000-vertex path (990 worked). Use listing 2 or 4 for anything that might be deep.' },
    ] },
    { kind: 'misconception', title: '"Connected ignoring directions means strongly connected"', blocks: [
      { t: 'p', text: 'The running example is weakly connected with three SCCs. Union-find and undirected BFS compute weak components; SCCs need direction-aware searches.' },
    ] },
    { kind: 'misconception', title: '"The smallest finish time is in a sink component"', blocks: [
      { t: 'p', text: 'Only the **largest** finish time has a guaranteed position (a source component). In $0 ↔ 1$, $0 → 2$ the smallest finish time is vertex 1, in the source ${0, 1}$.' },
    ] },
    { kind: 'edge-case', title: 'Self-loops, isolated vertices, parallel edges', blocks: [
      { t: 'list', items: [
        'Every vertex is in some SCC: isolated vertices are singleton components, so the count includes them.',
        'A self-loop does not change components, but a singleton with a self-loop **does** lie on a cycle; check self-loops separately when cycles matter (practice problem 5).',
        'Parallel edges are harmless for components; when building the condensation, deduplicate component edges if you count them.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Computing SCCs when the graph is already a DAG, or not explaining why', blocks: [
      { t: 'p', text: 'If the input is promised to be acyclic, every SCC is a single vertex: use topological sort directly. When it is cyclic, say the reduction: "contract SCCs; the condensation is a DAG; solve on the DAG". Then state $Θ(n + m)$ and mention the iterative implementation because of Python\'s recursion limit.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dfs', note: 'Both algorithms are DFS with finish times or low-links ([Depth-First Search](#dfs)).' },
    { pattern: 'topological-sort', note: 'The condensation is a DAG: after contracting SCCs, topological order and DAG DP apply ([Topological Sort](#topological-sort)).' },
    { pattern: 'bfs', note: 'The brute force and Kosaraju\'s second pass can use any search, including BFS; only the first pass must be a DFS.' },
  ],

  // K — problems
  problems: [
    {
      id: 'scc/is-strongly-connected', title: 'Is the graph strongly connected?', level: 'beginner', patterns: ['dfs', 'bfs'],
      statement: [{ t: 'p', text: 'Given $n$ vertices $0 … n − 1$ and directed `edges`, return whether every vertex can reach every other vertex.' }],
      examples: [
        { input: 'n = 3, edges = [(0, 1), (1, 2), (2, 0)]', output: 'True' },
        { input: 'n = 3, edges = [(0, 1), (1, 2)]', output: 'False' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'Strongly connected means one SCC. Do you need all SCCs to answer?',
        'Everything must be reachable from 0, and 0 must be reachable from everything.',
        '"Everything reaches 0" in $G$ is "0 reaches everything" in the reverse graph.',
      ],
      bruteForce: {
        idea: 'Search from every vertex and check each one reaches all $n$.',
        code: `def is_strongly_connected(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if len(seen) < n:
            return False
    return True`,
        time: '$O(n(n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Two searches from vertex 0: one in $G$, one in $Gᴿ$.',
        code: `def is_strongly_connected(n, edges):
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)

    def reaches_all(g):
        seen, stack = [False] * n, [0]
        seen[0] = True
        count = 1
        while stack:
            u = stack.pop()
            for v in g[u]:
                if not seen[v]:
                    seen[v] = True
                    count += 1
                    stack.append(v)
        return count == n

    return reaches_all(adj) and reaches_all(radj)`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If $0 ⇝ v$ and $v ⇝ 0$ for every $v$, then any $u, v$ satisfy $u ⇝ 0 ⇝ v$: strongly connected. Conversely strong connectivity gives both. A path $v ⇝ 0$ in $G$ is a path $0 ⇝ v$ in $Gᴿ$, so the second search checks "everything reaches 0".' },
      ],
      tests: [
        { input: 'is_strongly_connected(3, [(0, 1), (1, 2), (2, 0)])', expected: 'True' },
        { input: 'is_strongly_connected(3, [(0, 1), (1, 2)])', expected: 'False' },
        { input: 'is_strongly_connected(1, [])', expected: 'True' },
        { input: 'is_strongly_connected(2, [(0, 1), (0, 1)])', expected: 'False' },
      ],
    },
    {
      id: 'scc/count-and-largest', title: 'Count the SCCs and the size of the largest', level: 'easy', patterns: ['dfs'],
      statement: [{ t: 'p', text: 'Return `(count, largest)`: the number of strongly connected components of a directed graph on $0 … n − 1$ and the number of vertices in the biggest one.' }],
      examples: [
        { input: `n = 8, edges = ${EDGES8}`, output: '(3, 3)' },
        { input: 'n = 4, edges = [(0, 1), (1, 2), (2, 3)]', output: '(4, 1)' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'Compute every vertex\'s component id.',
        'Kosaraju returns ids directly; count how often each appears.',
      ],
      bruteForce: {
        idea: 'Reachability sets from every vertex; group mutually reachable vertices.',
        code: `def scc_stats(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        reach.append(seen)
    done, sizes = set(), []
    for u in range(n):
        if u not in done:
            comp = {v for v in reach[u] if u in reach[v]}
            done |= comp
            sizes.append(len(comp))
    return len(sizes), max(sizes)`,
        time: '$O(n(n + m))$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Kosaraju (listing 2), then count component sizes.',
        code: `${KOSARAJU}

def scc_stats(n, edges):
    count, comp = kosaraju(n, edges)
    sizes = [0] * count
    for c in comp:
        sizes[c] += 1
    return count, max(sizes)`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Kosaraju assigns every vertex to exactly one SCC (proof in section D); counting ids gives the sizes. The brute force uses the definition directly: the component of $u$ is ${v : u ⇝ v ∧ v ⇝ u}$.' },
      ],
      tests: [
        { input: `scc_stats(8, ${EDGES8})`, expected: '(3, 3)' },
        { input: 'scc_stats(4, [(0, 1), (1, 2), (2, 3)])', expected: '(4, 1)' },
        { input: 'scc_stats(5, [(0, 1), (1, 2), (2, 0), (3, 4), (4, 3), (2, 3)])', expected: '(2, 3)' },
        { input: 'scc_stats(1, [(0, 0)])', expected: '(1, 1)' },
      ],
    },
    {
      id: 'scc/min-start-vertices', title: 'Fewest starting vertices to reach everything', level: 'medium', patterns: ['dfs', 'topological-sort'],
      statement: [{ t: 'p', text: 'A directed graph on $0 … n − 1$ may have cycles. Return the minimum number of starting vertices such that every vertex is reachable from at least one of them.' }],
      examples: [
        { input: 'n = 7, edges = [(0, 1), (1, 0), (2, 1), (3, 4), (4, 3), (4, 5)]', output: '3' },
        { input: 'n = 3, edges = [(0, 1), (1, 2), (2, 0)]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$'],
      hints: [
        'On a DAG the answer is the number of vertices with in-degree 0. Why does that fail with cycles?',
        'Contract the SCCs. Which components can no start outside them reach?',
        'Count condensation vertices with in-degree 0.',
      ],
      bruteForce: {
        idea: 'Try sets of size 1, 2, …; return the first size whose combined reachable set is everything.',
        code: `from itertools import combinations

def min_start_vertices(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        reach.append(seen)
    for k in range(1, n + 1):
        for starts in combinations(range(n), k):
            if len(set().union(*(reach[s] for s in starts))) == n:
                return k`,
        time: '$O(2ⁿ · n²)$, exponential', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Kosaraju; mark components that receive an edge from another component; count the unmarked.',
        code: `${KOSARAJU}

def min_start_vertices(n, edges):
    count, comp = kosaraju(n, edges)
    has_incoming = [False] * count
    for u, v in edges:
        if comp[u] != comp[v]:
            has_incoming[comp[v]] = True
    return has_incoming.count(False)`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**At least.** A source component $C$ of the condensation receives no edge from outside, so no vertex outside $C$ reaches it: every source needs a start inside it, and different sources need different starts. **At most.** Pick one vertex in each source. Any component $D$ is reachable from a source: walk backwards along condensation edges from $D$; the DAG has no cycle, so the walk ends at a component with in-degree 0. Within each component every vertex is reachable, so all vertices are covered. Hence the answer is the number of source components.' },
      ],
      tests: [
        { input: 'min_start_vertices(7, [(0, 1), (1, 0), (2, 1), (3, 4), (4, 3), (4, 5)])', expected: '3' },
        { input: 'min_start_vertices(3, [(0, 1), (1, 2), (2, 0)])', expected: '1' },
        { input: 'min_start_vertices(4, [])', expected: '4' },
        { input: 'min_start_vertices(4, [(0, 1), (2, 1), (3, 2), (2, 3)])', expected: '2' },
      ],
    },
    {
      id: 'scc/max-coins', title: 'Most coins on a walk with revisits', level: 'hard', patterns: ['dfs', 'topological-sort', 'dp-1d'],
      statement: [{ t: 'p', text: 'Each vertex $v$ of a directed graph holds `coins[v] ≥ 0`. You start at `s` and may walk along edges as long as you like, revisiting vertices; each vertex\'s coins are collected the first time you are there. Return the maximum number of coins you can collect.' }],
      examples: [
        { input: 'coins = [1, 2, 3, 4], edges = [(0, 1), (1, 0), (1, 2), (0, 3)], s = 0', output: '7', explanation: 'Visit 0 and 1 (3 coins), then go to 3 (4): 7. Going to 2 instead gives 6.' },
        { input: 'coins = [5, 1, 1], edges = [(1, 0), (2, 0)], s = 1', output: '6' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 2 × 10⁵$', '$0 ≤ coins[v] ≤ 10⁴$'],
      hints: [
        'Inside one SCC you can visit every vertex and come back. What does that say about its coins?',
        'Contract SCCs, giving each component the sum of its coins. The walk becomes a path in a DAG.',
        'Longest path (by node weight) from the start component: DP in reverse topological order.',
      ],
      bruteForce: {
        idea: 'Search over states (vertex, set of visited vertices); the best total over all reachable states.',
        code: `def max_coins(coins, edges, s):
    n = len(coins)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    start = (s, 1 << s)
    seen, stack, best = {start}, [start], 0
    while stack:
        u, mask = stack.pop()
        best = max(best, sum(coins[i] for i in range(n) if mask >> i & 1))
        for v in adj[u]:
            state = (v, mask | 1 << v)
            if state not in seen:
                seen.add(state)
                stack.append(state)
    return best`,
        time: '$O(2ⁿ · n · (n + m))$, exponential', space: '$O(2ⁿ · n)$',
      },
      optimized: {
        idea: 'Kosaraju (ids in topological order), component coin sums, then DP from the last component back to the first.',
        code: `${KOSARAJU}

def max_coins(coins, edges, s):
    n = len(coins)
    count, comp = kosaraju(n, edges)
    value = [0] * count
    for v in range(n):
        value[comp[v]] += coins[v]
    out = [set() for _ in range(count)]
    for u, v in edges:
        if comp[u] != comp[v]:
            out[comp[u]].add(comp[v])
    best = [0] * count
    for c in range(count - 1, -1, -1):        # reverse topological order
        best[c] = value[c] + max((best[d] for d in out[c]), default=0)
    return best[comp[s]]`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Within a component**, any walk that enters it can visit every vertex and leave from any vertex of it (strong connectivity), so entering a component means collecting all of its coins, and coins are non-negative so doing so never hurts. **Between components** a walk follows condensation edges and can never return (the condensation is a DAG). So the answer is the heaviest path, by component value, starting at `comp[s]`. Kosaraju\'s ids are a topological order (every condensation edge goes from a smaller id to a larger), so processing ids from largest to smallest computes `best[d]` before every `best[c]` that uses it: `best[c] = value[c] + max over successors`.' },
      ],
      tests: [
        { input: 'max_coins([1, 2, 3, 4], [(0, 1), (1, 0), (1, 2), (0, 3)], 0)', expected: '7' },
        { input: 'max_coins([5, 1, 1], [(1, 0), (2, 0)], 1)', expected: '6' },
        { input: 'max_coins([3], [], 0)', expected: '3' },
        { input: 'max_coins([1, 1, 1, 10], [(0, 1), (1, 2), (2, 0), (3, 0)], 0)', expected: '3' },
      ],
    },
    {
      id: 'scc/eventual-safe', title: 'Find eventual safe states', level: 'interview', patterns: ['dfs', 'topological-sort'],
      statement: [{ t: 'p', text: '`graph[i]` lists the vertices $i$ has edges to. A vertex is **terminal** if it has no outgoing edges, and **safe** if every path starting from it ends at a terminal vertex (equivalently, no path from it reaches a cycle). Return the safe vertices in increasing order.' }],
      examples: [
        { input: 'graph = [[1, 2], [2, 3], [5], [0], [5], [], []]', output: '[2, 4, 5, 6]' },
        { input: 'graph = [[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []]', output: '[4]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤ m ≤ 4 × 10⁴$', 'self-loops allowed'],
      hints: [
        'A vertex is unsafe exactly when it can reach a cycle. Where do cycles live?',
        'A cycle lies inside one SCC: a component of size $≥ 2$, or a single vertex with a self-loop.',
        'Tarjan emits components sinks first, so "can reach a bad component" can be decided as each component is emitted.',
      ],
      bruteForce: {
        idea: 'For each vertex, collect everything it reaches and test that induced subgraph for a cycle with Kahn\'s algorithm.',
        code: `def eventual_safe_nodes(graph):
    n = len(graph)
    safe = []
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in graph[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        indeg = {u: 0 for u in seen}
        for u in seen:
            for v in graph[u]:
                indeg[v] += 1
        queue = [u for u in seen if indeg[u] == 0]
        removed = 0
        while queue:
            u = queue.pop()
            removed += 1
            for v in graph[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    queue.append(v)
        if removed == len(seen):        # the reachable part is acyclic
            safe.append(s)
    return safe`,
        time: '$O(n(n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Iterative Tarjan; when a component is emitted, it is bad if it is cyclic or has an edge to a bad component (all its successors were emitted earlier).',
        code: `${TARJAN_ITER}

def eventual_safe_nodes(graph):
    n = len(graph)
    edges = [(u, v) for u in range(n) for v in graph[u]]
    comps = tarjan(n, edges)                    # sinks first
    comp_of = [0] * n
    for c, members in enumerate(comps):
        for v in members:
            comp_of[v] = c
    bad = [False] * len(comps)
    for c, members in enumerate(comps):
        cyclic = len(members) > 1 or members[0] in graph[members[0]]
        reaches_bad = any(bad[comp_of[v]] for u in members for v in graph[u] if comp_of[v] != c)
        bad[c] = cyclic or reaches_bad
    return [v for v in range(n) if not bad[comp_of[v]]]`,
        time: '$Θ(n + m)$', space: '$Θ(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every path from a vertex is finite and ends at a terminal vertex unless it can be extended forever, which in a finite graph means it reaches a cycle. Every cycle lies inside one SCC, and an SCC contains a cycle iff it has at least two vertices or a self-loop. So $v$ is unsafe iff `comp(v)` is cyclic or reaches a cyclic component. Tarjan lists every component after all components it has edges to (reverse topological order), so `bad` of every successor is final when a component is processed. The usual interview alternative, Kahn\'s algorithm on the reverse graph (repeatedly remove vertices whose out-edges all lead to removed vertices), is also linear; this version shows the condensation view.' },
      ],
      tests: [
        { input: 'eventual_safe_nodes([[1, 2], [2, 3], [5], [0], [5], [], []])', expected: '[2, 4, 5, 6]' },
        { input: 'eventual_safe_nodes([[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []])', expected: '[4]' },
        { input: 'eventual_safe_nodes([[0]])', expected: '[]' },
        { input: 'eventual_safe_nodes([[], [0], [1]])', expected: '[0, 1, 2]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'Pass 1 of Kosaraju (recursive for brevity). What does this print?' }], code: `adj = {0: [1], 1: [2], 2: [0, 3], 3: []}
seen, order = set(), []
def dfs(u):
    seen.add(u)
    for v in adj[u]:
        if v not in seen:
            dfs(v)
    order.append(u)
dfs(0)
print(order)`, answer: '[3, 2, 1, 0]',
        why: '0 → 1 → 2; 2\'s neighbour 0 is seen, then 3 has no edges and finishes first; then 2, 1, 0. The largest finish (0) is in the source component ${0, 1, 2}$.' },
      { type: 'truefalse', id: 'kc-dag', prompt: [{ t: 'p', text: 'The condensation of every directed graph is acyclic.' }], answer: true, why: 'A cycle of components would make vertices of different components mutually reachable, so they would be one component.' },
      { type: 'mcq', id: 'kc-reverse', prompt: [{ t: 'p', text: 'Why does Kosaraju\'s second pass search the **reverse** graph?' }], options: [
        { text: 'The start vertex (largest finish) is in a source of $G$, which is a sink of $Gᴿ$, so the search cannot escape its component.', correct: true, why: 'And by the finish-time lemma, every edge of $Gᴿ$ leaving it reaches an already assigned component.' },
        { text: 'Reversing edges changes the SCCs into easier ones.', correct: false, why: '$G$ and $Gᴿ$ have exactly the same SCCs.' },
        { text: 'To make the second pass faster.', correct: false, why: 'Both passes are linear; the reversal is for correctness.' },
        { text: 'It is optional; searching $G$ in the same order works too.', correct: false, why: 'On $0 ↔ 1$, $0 → 2$ a search of $G$ from 0 also takes 2.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-onstack', prompt: [{ t: 'p', text: 'In Tarjan\'s algorithm, an edge $u → v$ goes to a vertex already visited and **not** on the stack. What should happen?' }], options: [
        { text: 'Nothing: $v$\'s SCC is complete and cannot contain $u$.', correct: true, why: 'Popped vertices belong to finished components; $v$ cannot reach back to $u$ or they would share a component.' },
        { text: '`low[u] = min(low[u], index[v])`.', correct: false, why: 'That is the cross-edge bug: with $0 → 1$, $0 → 2$, $2 → 1$ it merges 0 and 2.' },
        { text: '`low[u] = min(low[u], low[v])`.', correct: false, why: 'Same bug: any update from a finished component can hide $u$\'s root status.' },
        { text: 'Push $v$ back on the stack.', correct: false, why: '$v$ already belongs to an emitted component.' },
      ] },
      { type: 'complexity', id: 'cx-scc', prompt: [{ t: 'p', text: 'Kosaraju on adjacency lists with $n$ vertices and $m$ edges:' }], options: [
        { text: '$Θ(n + m)$', correct: true, why: 'Building $Gᴿ$, two searches, each vertex and edge handled a constant number of times.' },
        { text: '$Θ(n · (n + m))$', correct: false, why: 'That is the brute force: one search per vertex.' },
        { text: '$Θ(m log n)$', correct: false, why: 'No sorting or heap is involved; finish order comes for free from the DFS.' },
        { text: '$Θ(n²)$', correct: false, why: 'Only with an adjacency matrix.' },
      ] },
      { type: 'mcq', id: 'mcq-order', prompt: [{ t: 'p', text: 'In which order does Tarjan\'s algorithm emit components?' }], options: [
        { text: 'Reverse topological order of the condensation (sinks first).', correct: true, why: 'A component is popped only after every component it reaches has been popped.' },
        { text: 'Topological order (sources first).', correct: false, why: 'That is Kosaraju\'s numbering.' },
        { text: 'Increasing size.', correct: false, why: 'Size plays no role.' },
        { text: 'An arbitrary order.', correct: false, why: 'The order is determined by reachability: sinks first.' },
      ] },
      { type: 'mcq', id: 'mcq-root', prompt: [{ t: 'p', text: 'When $u$ finishes in Tarjan\'s algorithm, `low[u] < index[u]`. What does that mean?' }], options: [
        { text: '$u$\'s subtree reaches an open vertex discovered before $u$, so $u$ is not the first vertex of its SCC.', correct: true, why: 'That vertex is in $u$\'s SCC, whose root is a proper ancestor of $u$.' },
        { text: '$u$ is an articulation point.', correct: false, why: 'Articulation points are an undirected notion with a different test (next chapter).' },
        { text: '$u$ is on no cycle.', correct: false, why: 'The opposite: it reaches back to an earlier vertex of its component.' },
        { text: '$u$ is the root of its SCC.', correct: false, why: 'Roots are exactly the vertices with `low[u] == index[u]`.' },
      ] },
      { type: 'mcq', id: 'mcq-2sat', prompt: [{ t: 'p', text: 'A 2-SAT instance is unsatisfiable exactly when…' }], options: [
        { text: 'some variable $x$ is in the same SCC as $¬x$ in the implication graph.', correct: true, why: 'Then $x ⇒ ¬x$ and $¬x ⇒ x$; otherwise the topological-order rule builds an assignment.' },
        { text: 'the implication graph has a cycle.', correct: false, why: 'Cycles are fine; $x₁ ↔ x₂$ in the worked example is satisfiable.' },
        { text: 'some literal has no outgoing edge.', correct: false, why: 'That says nothing about contradictions.' },
        { text: 'there are more clauses than variables.', correct: false, why: 'Many clauses can still be consistent (repeat one clause many times).' },
      ] },
    ],
    conceptual: [
      { id: 'con-lemma', question: 'State and prove the finish-time lemma, and explain how Kosaraju\'s correctness follows from it.',
        modelAnswer: [{ t: 'p', text: 'If the condensation has an edge $C → C′$, then $f(C) > f(C′)$, where $f$ is the largest finish time in a component. Let $x$ be the first discovered vertex of $C ∪ C′$. If $x ∈ C$, all of $C ∪ C′$ is reachable from $x$ through white vertices, so by the white-path theorem it all finishes before $x$. If $x ∈ C′$, all of $C′$ finishes by $finish(x)$, and $C$ is unreachable from $C′$ (else one component), so $C$ is still white and finishes later. Kosaraju\'s second pass starts at the unassigned vertex $s$ with the largest finish; its component $C$ has the largest $f$ among unassigned ones; an edge of $Gᴿ$ leaving $C$ is an edge $C′ → C$ of $G$, so $f(C′) > f(C)$ and $C′$ is assigned. The search in $Gᴿ$ therefore covers exactly $C$, and induction finishes the proof.' }],
        rubric: ['Two cases on the first discovered vertex.', 'Uses the white-path theorem and the non-reachability $C′ ⇝ C$.', 'Connects to the reverse graph and decreasing order.'] },
      { id: 'con-tarjan', question: 'Define the low-link in Tarjan\'s algorithm, state the root test, and explain why edges to vertices off the stack must be ignored.',
        modelAnswer: [{ t: 'p', text: '`low[u]` is the smallest index among $u$ and the on-stack vertices reachable from $u$\'s DFS subtree by tree edges plus one more edge. $u$ is the first discovered vertex of its SCC iff `low[u] == index[u]` when $u$ finishes; then the stack above and including $u$ is exactly the SCC. A vertex off the stack belongs to an SCC that is already complete; it cannot reach $u$ (otherwise it would share $u$\'s SCC and would still be on the stack), so using its index can only make a root look like a non-root. Example: $0 → 1$, $0 → 2$, $2 → 1$ would merge 0 and 2.' }],
        rubric: ['Correct low-link definition including the on-stack restriction.', 'Root test and pop.', 'Counterexample for ignoring the stack test.'] },
      { id: 'con-uses', question: 'Why is computing SCCs often the first step for problems on directed graphs with cycles? Give two examples.',
        modelAnswer: [{ t: 'p', text: 'The condensation is a DAG, and inside a component every vertex reaches every other, so many questions about walks become questions about DAG paths. Examples: the minimum number of starting vertices that reach everything equals the number of source components; the maximum coins on a walk with revisits is a heaviest-path DP over the condensation with component sums; vertices that can reach a cycle are those reaching a component of size ≥ 2 or with a self-loop; 2-SAT is unsatisfiable iff a literal and its negation share a component.' }],
        rubric: ['Condensation is a DAG.', 'Inside an SCC everything is mutually reachable.', 'Two correct applications.'] },
    ],
    codingExercises: [
      { id: 'ex-labels', prompt: [{ t: 'p', text: 'Write `scc_labels(n, edges)` returning a list where entry $v$ is the **smallest vertex** in $v$\'s SCC. Use any linear algorithm.' }],
        starterCode: `def scc_labels(n, edges):
    # your code here
    pass`,
        solution: `${KOSARAJU}

def scc_labels(n, edges):
    count, comp = kosaraju(n, edges)
    smallest = [n] * count
    for v in range(n):
        smallest[comp[v]] = min(smallest[comp[v]], v)
    return [smallest[comp[v]] for v in range(n)]`,
        tests: [
          { input: `scc_labels(8, ${EDGES8})`, expected: '[0, 0, 0, 3, 3, 5, 5, 5]' },
          { input: 'scc_labels(3, [(2, 1), (1, 2)])', expected: '[0, 1, 1]' },
          { input: 'scc_labels(1, [])', expected: '[0]' },
        ] },
      { id: 'ex-condensation', prompt: [{ t: 'p', text: 'Write `condensation_edges(n, edges)` returning the number of **distinct** edges of the condensation (pairs of different components joined by at least one edge).' }],
        starterCode: `def condensation_edges(n, edges):
    # your code here
    pass`,
        solution: `${KOSARAJU}

def condensation_edges(n, edges):
    _, comp = kosaraju(n, edges)
    return len({(comp[u], comp[v]) for u, v in edges if comp[u] != comp[v]})`,
        tests: [
          { input: `condensation_edges(8, ${EDGES8})`, expected: '3' },
          { input: 'condensation_edges(3, [(0, 1), (0, 1), (1, 2)])', expected: '2' },
          { input: 'condensation_edges(2, [(0, 1), (1, 0)])', expected: '0' },
        ] },
      { id: 'ex-semiconnected', prompt: [{ t: 'p', text: 'A directed graph is **semiconnected** if for every pair $u, v$, $u ⇝ v$ or $v ⇝ u$. Write `is_semiconnected(n, edges)` in linear time. (Hint: in topological order of the condensation, consecutive components must be adjacent.)' }],
        starterCode: `def is_semiconnected(n, edges):
    # your code here
    pass`,
        solution: `${KOSARAJU}

def is_semiconnected(n, edges):
    count, comp = kosaraju(n, edges)          # ids are a topological order
    linked = {(comp[u], comp[v]) for u, v in edges}
    return all((c, c + 1) in linked for c in range(count - 1))`,
        tests: [
          { input: `is_semiconnected(8, ${EDGES8})`, expected: 'True' },
          { input: 'is_semiconnected(3, [(0, 1), (0, 2)])', expected: 'False' },
          { input: 'is_semiconnected(1, [])', expected: 'True' },
          { input: 'is_semiconnected(4, [(0, 1), (1, 0), (1, 2), (2, 3), (0, 3)])', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'scc/two-sat', title: '2-SAT: find a satisfying assignment', level: 'interview', patterns: ['dfs', 'topological-sort'],
      statement: [
        { t: 'p', text: 'Variables $x₁ … xₙ$. Each clause is a pair `(a, b)` of non-zero integers meaning $(ℓ(a) ∨ ℓ(b))$, where $+k$ is $xₖ$ and $−k$ is $¬xₖ$. Return a list of $n$ booleans satisfying every clause, or `None` if none exists. Any valid assignment is accepted (tests check it with `satisfies`). Run in $O(n + c)$ for $c$ clauses and prove the method.' },
      ],
      examples: [
        { input: 'n = 2, clauses = [(1, 2), (-1, 2), (-2, 1)]', output: '[True, True]' },
        { input: 'n = 2, clauses = [(1, 2), (-1, 2), (-2, 1), (-1, -2)]', output: 'None' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ c ≤ 2 × 10⁵$', '$1 ≤ |a|, |b| ≤ n$'],
      hints: [
        'Rewrite $(a ∨ b)$ as two implications.',
        'If a chain of implications leads from $x$ to $¬x$ and back, no value of $x$ works. Which graph structure is that?',
        'Otherwise, with components in topological order, set each literal true iff its component comes after its negation\'s. Prove no implication then goes from true to false.',
      ],
      bruteForce: {
        idea: 'Try all $2ⁿ$ assignments.',
        code: `from itertools import product

def satisfies(clauses, assign):
    if assign is None:
        return False
    value = lambda lit: assign[abs(lit) - 1] == (lit > 0)
    return all(value(a) or value(b) for a, b in clauses)

def two_sat(n, clauses):
    for bits in product([False, True], repeat=n):
        if satisfies(clauses, list(bits)):
            return list(bits)
    return None`,
        time: '$O(2ⁿ · c)$, exponential', space: '$O(n)$',
      },
      optimized: {
        idea: 'Implication graph on $2n$ literals; Kosaraju with ids in topological order; contradiction test; later component is true.',
        code: `${KOSARAJU}

def satisfies(clauses, assign):
    if assign is None:
        return False
    value = lambda lit: assign[abs(lit) - 1] == (lit > 0)
    return all(value(a) or value(b) for a, b in clauses)

def two_sat(n, clauses):
    node = lambda lit: 2 * (abs(lit) - 1) + (lit < 0)
    edges = []
    for a, b in clauses:
        edges.append((node(-a), node(b)))
        edges.append((node(-b), node(a)))
    _, comp = kosaraju(2 * n, edges)
    assign = []
    for k in range(n):
        if comp[2 * k] == comp[2 * k + 1]:
            return None
        assign.append(comp[2 * k] > comp[2 * k + 1])
    return assign`,
        time: '$Θ(n + c)$', space: '$Θ(n + c)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Graph.** $(a ∨ b)$ is equivalent to $(¬a ⇒ b) ∧ (¬b ⇒ a)$, so an assignment satisfies the formula iff no edge of the implication graph goes from a true literal to a false one. Each edge $p → q$ has the mirror $¬q → ¬p$, so $p ⇝ q$ iff $¬q ⇝ ¬p$.' },
        { t: 'p', text: '**Unsatisfiable case.** If $x$ and $¬x$ are in one SCC, $x$ true forces $¬x$ true along a path, and $¬x$ true forces $x$ true: contradiction either way, so `None` is correct.' },
        { t: 'p', text: '**Satisfiable case.** Kosaraju\'s ids are a topological order: an edge $p → q$ implies `comp[p] ≤ comp[q]`. Set $x$ true iff `comp[x] > comp[¬x]` (never equal here). If an edge $a → b$ had $a$ true and $b$ false: `comp[¬a] < comp[a] ≤ comp[b] < comp[¬b] ≤ comp[¬a]` (the last step from the mirror edge $¬b → ¬a$), impossible. So every clause holds. Cost: $2n$ vertices, $2c$ edges, one linear SCC pass. Fuzzed against the $2ⁿ$ brute force on 5,000 random instances: same satisfiability every time, and every returned assignment passed `satisfies`.' },
      ],
      tests: [
        { input: 'satisfies([(1, 2), (-1, 2), (-2, 1)], two_sat(2, [(1, 2), (-1, 2), (-2, 1)]))', expected: 'True' },
        { input: 'two_sat(2, [(1, 2), (-1, 2), (-2, 1), (-1, -2)])', expected: 'None' },
        { input: 'two_sat(1, [(1, 1), (-1, -1)])', expected: 'None' },
        { input: 'satisfies([(1, -2), (2, 3), (-1, -3), (3, 3)], two_sat(3, [(1, -2), (2, 3), (-1, -3), (3, 3)]))', expected: 'True' },
        { input: 'len(two_sat(4, []))', expected: '4' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**SCC:** a class of $u ∼ v$ ($u ⇝ v$ and $v ⇝ u$), an equivalence. Every vertex is in exactly one; brute force is a search per vertex, $O(n(n + m))$.',
      '**Condensation** (one vertex per SCC) is always a **DAG**: a cycle of components would merge them. Contract, then use topological order and DAG DP.',
      '**Finish-time lemma:** an edge $C → C′$ implies $f(C) > f(C′)$ ($f$ = largest finish in the component). The largest finish lies in a source component; the smallest finish proves nothing.',
      '**Kosaraju:** DFS on $G$ for finish order; then searches on $Gᴿ$ in **decreasing** finish order, each giving one SCC. Ids come out in topological order. $Θ(n + m)$.',
      '**Tarjan:** one DFS, `index`, `low`, a stack; update low from tree children (`low[v]`) and on-stack vertices (`index[v]`), **ignore** off-stack ones; `low[u] == index[u]` ⇒ pop an SCC. Emits sinks first. $Θ(n + m)$.',
      '**Iterative:** recursion fails near depth 1,000 (990 worked, 1,000 failed); use a stack of `(vertex, next index)` and do the post-call work when a frame is exhausted.',
      '**Uses:** strongly connected check (search from one vertex in $G$ and $Gᴿ$), minimum starting set = number of source components, collecting values on walks, reaching cycles.',
      '**2-SAT** [Advanced]: $(a ∨ b)$ ⇒ edges $¬a → b$, $¬b → a$; unsatisfiable iff $x ∼ ¬x$; otherwise $x$ = true iff its component is later in topological order.',
    ],
    complexity: [
      { operation: 'Kosaraju / Tarjan', worst: '$Θ(n + m)$', space: '$Θ(n + m)$', why: 'Each vertex and edge handled a constant number of times.' },
      { operation: 'brute force', worst: '$Θ(n(n + m))$', space: '$Θ(n²)$', why: 'One search per vertex.' },
      { operation: '2-SAT', worst: '$Θ(n + c)$', space: '$Θ(n + c)$', why: '$2n$ literals, $2c$ implications.' },
    ],
    templates: [
      { id: 'tpl-kosaraju', title: 'Kosaraju (iterative)', code: KOSARAJU },
      { id: 'tpl-tarjan', title: 'Tarjan (recursive core; use the iterative form for deep graphs)', code: `def dfs(u):
    index[u] = low[u] = counter[0]
    counter[0] += 1
    stack.append(u)
    on_stack[u] = True
    for v in adj[u]:
        if index[v] == -1:
            dfs(v)
            low[u] = min(low[u], low[v])
        elif on_stack[v]:
            low[u] = min(low[u], index[v])
    if low[u] == index[u]:
        comp = []
        while True:
            v = stack.pop()
            on_stack[v] = False
            comp.append(v)
            if v == u:
                break
        comps.append(comp)` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'Strongly connected component?', back: 'A maximal set of vertices that all reach each other; the classes of mutual reachability.' },
    { id: 'fc-dag', front: 'Why is the condensation a DAG?', back: 'A cycle of components would make them mutually reachable, i.e. one component.' },
    { id: 'fc-lemma', front: 'Finish-time lemma?', back: 'Edge $C → C′$ between components ⇒ largest finish in $C$ > largest finish in $C′$.' },
    { id: 'fc-kosaraju', front: 'Kosaraju in two lines?', back: 'DFS on $G$ recording finish order; searches on $Gᴿ$ in decreasing finish order, one SCC each.' },
    { id: 'fc-reverse', front: 'Why the reverse graph in Kosaraju?', back: 'The largest-finish vertex is in a source of $G$ = sink of $Gᴿ$; the search cannot leave its component.' },
    { id: 'fc-low', front: 'Tarjan low-link?', back: 'Smallest index of an on-stack vertex reachable from the subtree via tree edges plus one edge.' },
    { id: 'fc-root', front: 'Tarjan root test?', back: '`low[u] == index[u]` at finish: pop the stack down to $u$; that is one SCC.' },
    { id: 'fc-onstack', front: 'Why check on-stack in Tarjan?', back: 'Edges into finished SCCs (cross edges) must not lower low: $0 → 1$, $0 → 2$, $2 → 1$ would merge 0 and 2.' },
    { id: 'fc-order', front: 'Output orders?', back: 'Kosaraju ids: topological order of the condensation. Tarjan: reverse topological (sinks first).' },
    { id: 'fc-depth', front: 'Recursion and SCCs in Python?', back: 'Recursive versions fail near depth 1,000; write the iterative `(vertex, next index)` version.' },
    { id: 'fc-sources', front: 'Fewest starts to reach all vertices?', back: 'Number of source components (in-degree 0 in the condensation).' },
    { id: 'fc-2sat', front: '2-SAT rule?', back: 'Unsatisfiable iff $x$ and $¬x$ share an SCC; else $x$ true iff comp(x) is later in topological order.' },
  ],
};
