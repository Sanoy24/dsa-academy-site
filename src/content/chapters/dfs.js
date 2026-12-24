// Chapter 52 · Depth-First Search. Data only (schema v1).
// Graph Basics (chapter 50) gave reachability with a seen set and a stack (marking on push), which
// is fine for "what is reachable" but is not a depth-first order. This chapter: recursive DFS, why a
// naive iterative version visits in a different order (A: [B, C], B: [C, D] gives A B D C), an
// iterative version with the same preorder (mark on pop) and one with the same finish times
// (a stack of neighbour iterators), discovery/finish times, the parenthesis and white-path theorems,
// edge classification (directed: tree/back/forward/cross; undirected: tree/back only), O(V + E) per
// representation, and Python's recursion limit (measured). Problems avoid chapter 50's keys-and-rooms,
// clone-graph and valid-tree. Measured numbers were computed in CPython 3.13.5 on Windows.

const G = (nodes, edges, highlight = [], directed = false) => ({ kind: 'graph', nodes, edges, directed, highlight });
const S = (values) => ({ kind: 'stack', values });
const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const GR = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

// Undirected running example: A-B, A-C, B-D, C-D, D-E, F-G, and H alone.
const UG = (highlight = []) => G(['A', 'B', 'D', 'E', 'C', 'F', 'G', 'H'],
  [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['F', 'G']], highlight);
const UADJ = `adj = {'A': ['B', 'C'], 'B': ['A', 'D'], 'C': ['A', 'D'], 'D': ['B', 'C', 'E'],
       'E': ['D'], 'F': ['G'], 'G': ['F'], 'H': []}`;
// Directed example with all four edge kinds.
const DG = (highlight = []) => G(['a', 'b', 'd', 'c', 'e', 'f'],
  [['a', 'b'], ['a', 'c'], ['a', 'd'], ['b', 'd'], ['c', 'd'], ['d', 'a'], ['e', 'c'], ['e', 'f']], highlight, true);
const DADJ = `adj = {'a': ['b', 'c', 'd'], 'b': ['d'], 'c': ['d'], 'd': ['a'], 'e': ['c', 'f'], 'f': []}`;

export default {
  schemaVersion: 1,
  id: 'dfs',

  // A — objectives
  objectives: [
    'Write **depth-first search** recursively, prove it visits exactly the reachable vertices in $O(V + E)$ with adjacency lists, and use it for components, flood fill and reachability on grids.',
    'Explain why the obvious iterative version (mark on push) visits vertices in a **different order** from recursion, with a four-vertex counterexample, and write iterative versions that match the recursive preorder and the recursive finish times.',
    'Record **discovery and finish times**, and prove the **parenthesis theorem** and the **white-path theorem**.',
    '**Classify edges** as tree, back, forward or cross from colours and times, and prove that an undirected graph has only tree and back edges.',
    'Handle **Python\'s recursion limit**: know where it bites (about 1,000 frames), what `sys.setrecursionlimit` does and does not fix, and when to switch to an explicit stack.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'graph-basics': 'Vocabulary (path, cycle, component, DAG), adjacency lists, and the reachability loop with a seen set and a stack, marked on push. That loop finds the right **set** of vertices in $O(n + m)$; this chapter is about the **order** in which DFS visits them, which is what times and edge classes depend on. Here $V$ and $E$ are that chapter\'s $n$ and $m$.',
    'recursion': 'Base case, recursive case, and the call stack: each call pauses while its callee runs, and work after the recursive call happens on the way back up. CPython\'s limit is about 1,000 frames and it has no tail-call optimisation.',
    'stacks': 'A `list` used as a stack (`append`, `pop()`), and converting recursion to an explicit stack; when work must happen **after** the children (finish times), the stack has to remember where each call was in its loop.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'To explore a cave system with a ball of string, walk down one passage as far as it goes, unrolling the string. At a dead end, or at a junction you have already visited, follow the string back to the last junction with an unexplored passage, and take that one. When the string is fully rolled up, you have seen every chamber reachable from the entrance. That is **depth-first search**: go deep first, and back up only when there is nothing new ahead. The string is the stack of the recursion.' },
    { t: 'p', text: 'BFS answers "how far?". DFS answers questions about **structure**: which vertices are connected, where the cycles are, in what order dependencies can be done, which edges are critical. It gets them from two moments in each vertex\'s life, when DFS first arrives (**discovery**) and when it leaves for good (**finish**), and from the shape of the tree it builds. This chapter sets up that machinery; the following chapters on cycles, topological sort, strongly connected components and bridges all run on it.' },
    { t: 'predict', prompt: 'Directed graph: A → B, A → C, B → C, B → D, neighbours in that order. Recursive DFS from A visits A, B, C, D. A loop that pops a vertex, then pushes its unseen neighbours (in reverse) and **marks them when pushed**: in what order does it visit?', accept: ['A B D C', 'ABDC', 'A, B, D, C', 'a b d c', 'abdc', 'a, b, d, c'], placeholder: 'order', explain: 'Popping A pushes C and B and marks both. Popping B finds C already marked and pushes only D, which is popped next: **A, B, D, C**. Marking C early "reserves" it for A, though real DFS reaches it through B first. Listing 2 shows both versions.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'recursive', title: 'Recursive DFS', label: 'essential',
      blocks: [
        { t: 'p', text: '`dfs(u)`: mark $u$ as seen; then for each neighbour $v$ of $u$, if $v$ is not seen, call `dfs(v)`. The `seen` set is shared by all calls. To cover a whole graph, call it from every vertex that is still unseen; each such call explores one more piece (in an undirected graph, one **connected component**). The calls made from the outer loop are the **roots**, and the edges $u → v$ along which `dfs(v)` was called form the **DFS forest**: each vertex except a root has exactly one parent, the vertex whose call discovered it.' },
        { t: 'figure', diagram: UG(['A']), caption: 'The undirected running example. DFS from A with alphabetical neighbour lists visits A, B, D, C, E (listing 1); F, G and H are other components, explored by later roots.' },
        { t: 'callout', tone: 'proof', title: 'DFS visits exactly the reachable vertices, in O(V + E)', blocks: [
          { t: 'p', text: '**Only reachable ones:** `dfs(v)` is called only along an edge from a vertex already visited, so by induction every visited vertex is reachable from the root. **All of them:** suppose $x$ is reachable but never visited; on a path from the root to $x$, take the first unvisited vertex $w$ and its predecessor $p$, which was visited. `dfs(p)` loops over all of $p$\'s neighbours, and when it reaches $w$, either $w$ is already seen (contradiction) or it calls `dfs(w)` (contradiction). **Cost:** a vertex is marked before its call and never called again, so there is one call per vertex, and each call scans its adjacency list once: $Σ deg(u) = 2E$ (undirected) or $E$ (directed), plus $O(V)$ for the calls: $O(V + E)$. With an adjacency matrix each call scans a row of $V$ cells: $O(V²)$. With a bare edge list, finding the neighbours means scanning all $E$ edges per call: $O(V · E)$ unless you build adjacency lists first.' },
        ] },
        { t: 'p', text: '**Space.** The recursion stack holds the current path from the root: up to $V$ frames on a long path. That is the price of recursion in Python (next section), and the difference in memory profile from BFS: BFS holds a whole layer, DFS holds one path.' },
        { t: 'p', text: '**DFS does not find shortest paths.** On the triangle S–A, S–B, A–B, DFS from S with neighbours in order A, B reaches B through A: the tree path to B has two edges, though B is a neighbour of S. Use [Breadth-First Search](#bfs) for fewest edges.' },
      ],
    },
    {
      id: 'limit', title: 'Python\'s recursion limit', label: 'essential',
      blocks: [
        { t: 'p', text: 'CPython refuses to nest more than `sys.getrecursionlimit()` frames, 1,000 by default, and raises `RecursionError`. A recursive DFS on a path is as deep as the path: called from the top level, it handled a path of 998 vertices and failed at 999 (listing 6 fails at 5,000). A $200 × 200$ grid in a snake pattern, or a linked list given as a graph, has a path of 40,000 vertices. Interview inputs of $10⁵$ vertices are common.' },
        { t: 'list', items: [
          '**Raising the limit** with `sys.setrecursionlimit(10**6)` makes pure-Python recursion deeper. Since CPython 3.12, Python-to-Python calls no longer use the C stack, and a recursive DFS on a path of $10⁶$ vertices ran in 1.43 s (iterative: 0.74 s; on $10⁵$: 0.124 s against 0.070 s). In CPython 3.11 and earlier, the frames do use the C stack and a high limit can **crash the interpreter** (a segmentation fault, not an exception) at depths that depend on the platform; the usual workaround was a thread with a larger stack, `threading.stack_size(…)`.',
          '**Recursion through C code** still uses the C stack and has its own limit. A function decorated with `functools.cache` recurses through the cache\'s C wrapper: with the Python limit raised to $10⁶$, a cached recursion still raised `RecursionError` beyond depth 998 on this machine, while the same recursion with a plain `dict` memo reached 200,000.',
          '**The robust fix** is an explicit stack (listings 2 and 4): the depth then lives in a Python list, limited only by memory. In interviews, say "recursive for clarity; iterative if the depth can exceed about a thousand".',
        ] },
      ],
    },
    {
      id: 'iterative', title: 'Iterative DFS, and why the naive version is not DFS', label: 'essential',
      blocks: [
        { t: 'p', text: 'The reachability loop of [Graph Basics](#graph-basics) pops a vertex, then pushes and **marks** each unseen neighbour. It finds the right set, but not in depth-first order. Take $A → B$, $A → C$, $B → C$, $B → D$. Recursion visits A, then B, then B\'s first neighbour C, then D: **A, B, C, D**, with C a child of B. The mark-on-push loop marks both B and C when it expands A; when it expands B, C is already marked, so it pushes only D, and pops D before C: **A, B, D, C**, with C a child of A. The visit order, the tree and therefore the times and edge classes all differ. This is not a rare corner: on 4,000 random graphs with up to 8 vertices, the two orders differed on 610.' },
        { t: 'figure', diagram: G(['A', 'B', 'C', 'D'], [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D']], ['C'], true), caption: 'The counterexample. Real DFS reaches C through B (A → C is then a forward edge); mark-on-push assigns C to A because A saw it first.' },
        { t: 'p', text: 'The fault is the same as in BFS, mirrored: marking a vertex when it is pushed commits to the **first** vertex that saw it, while DFS must let the **most recent** one claim it. Two correct iterative versions:' },
        { t: 'list', items: [
          '**Mark on pop** (listing 2, `dfs_mark_on_pop`): push neighbours unmarked, in reverse so the first neighbour is on top; when a vertex is popped, skip it if it is already marked, otherwise mark and visit it. A vertex pushed by several vertices is claimed by whichever copy surfaces first, which is the one pushed most recently, exactly as recursion would. This reproduces the recursive **preorder**, but it has no "finish" moment and its stack can hold up to $E$ entries.',
          '**A stack of iterators** (listing 4): each stack entry is a vertex together with the iterator over its neighbours, which remembers where that vertex\'s loop stopped, as a paused recursive call does. Peek at the top, advance its iterator to the next neighbour; if that neighbour is new, push it and continue from it; if the iterator is exhausted, pop the vertex: that is its **finish**. This is the recursion, frame for frame, with $O(V)$ stack entries, and it is what algorithms that need finish times or low-links use for large inputs.',
        ] },
        { t: 'note', text: 'For pure reachability, components or flood fill, any order is fine and mark-on-push is the simplest. Use one of the exact versions when order, times or tree edges matter.' },
      ],
    },
    {
      id: 'times', title: 'Discovery and finish times: the parenthesis theorem', label: 'essential',
      blocks: [
        { t: 'p', text: 'Keep a clock that ticks at two events: when DFS first enters $u$ (`d[u]`, **discovery**) and when `dfs(u)` returns (`f[u]`, **finish**). Colour each vertex **white** (undiscovered), **gray** (discovered, not finished: its call is on the stack) or **black** (finished). With $2V$ ticks, times run from 1 to $2V$ and $d[u] < f[u]$. The gray vertices are always exactly the current recursion path, from the root to the vertex running now.' },
        { t: 'figure', diagram: DG(['a']), caption: 'The directed running example (listing 3). Roots in order a … f. Times: a 1/8, b 2/5, d 3/4, c 6/7, e 9/12, f 10/11.' },
        { t: 'p', text: 'Write "(u" at time $d[u]$ and "u)" at time $f[u]$. For the example: (a (b (d d) b) (c c) a) (e (f f) e). The brackets are **properly nested**, like parentheses in an expression. That is the theorem:' },
        { t: 'callout', tone: 'proof', title: 'Parenthesis theorem', blocks: [
          { t: 'p', text: 'For any two vertices $u$ and $v$, exactly one holds: (1) the intervals $[d[u], f[u]]$ and $[d[v], f[v]]$ are disjoint, and neither is a descendant of the other in the DFS forest; (2) $[d[v], f[v]]$ lies inside $[d[u], f[u]]$ and $v$ is a descendant of $u$; (3) the same with $u$ and $v$ swapped.' },
          { t: 'p', text: '**Proof.** Say $d[u] < d[v]$. If $d[v] < f[u]$, then $v$ was discovered while $u$ was gray, so while `dfs(u)` was on the stack; $v$\'s call sits above $u$\'s and must return first: $f[v] < f[u]$, case (2), and $v$ is a descendant (the calls between them form a tree path). If $d[v] > f[u]$, the intervals are disjoint, and $v$ cannot be a descendant of $u$ (descendants are discovered while $u$ is gray) nor $u$ of $v$ ($u$ was discovered first): case (1). Intervals can never partly overlap. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'White-path theorem', blocks: [
          { t: 'p', text: '$v$ is a descendant of $u$ in the DFS forest **iff** at time $d[u]$ there is a path from $u$ to $v$ whose vertices (other than $u$) are all white.' },
          { t: 'p', text: '**(⇒)** Every descendant $w$ of $u$ is discovered inside $u$\'s interval, so it is white at $d[u]$; the tree path from $u$ to $v$ consists of descendants. **(⇐)** Suppose a white path exists but some vertex on it does not become a descendant; let $w$ be the first such vertex on the path and $p$ its predecessor ($p = u$ or a descendant of $u$, so $f[p] ≤ f[u]$). $w$ is white at $d[u]$, so $d[w] > d[u]$. Before $p$ finishes, it examines the edge $p → w$, so $w$ is discovered by then: $d[w] < f[p] ≤ f[u]$. So $d[u] < d[w] < f[u]$, and by the parenthesis theorem $w$ is a descendant of $u$: contradiction. ∎ [Cycle Detection](#cycle-detection) uses this to prove that every directed cycle produces a back edge.' },
        ] },
      ],
    },
    {
      id: 'edges', title: 'Classifying edges', label: 'essential',
      blocks: [
        { t: 'p', text: 'When DFS examines an edge $u → v$, the colour of $v$ at that moment says how the edge relates to the DFS forest:' },
        { t: 'table', head: ['kind', 'test when $u → v$ is examined', 'meaning', 'in the example'], rows: [
          ['**tree**', '$v$ white', '$v$ is discovered through this edge: it becomes $u$\'s child', 'a→b, b→d, a→c, e→f'],
          ['**back**', '$v$ gray', '$v$ is an ancestor of $u$ (or $u$ itself, a self-loop): the edge closes a cycle', 'd→a'],
          ['**forward**', '$v$ black and $d[u] < d[v]$', '$v$ is a descendant of $u$ already finished, reached by another route', 'a→d'],
          ['**cross**', '$v$ black and $d[v] < d[u]$', 'neither is an ancestor of the other: another branch, or an earlier tree', 'c→d, e→c'],
        ] },
        { t: 'p', text: 'Why the tests are right. Gray vertices are exactly the current path, so a gray $v$ is an ancestor of $u$. A black $v$ has already finished, so $f[v]$ is before the current moment, which lies inside $u$\'s interval. If $d[u] < d[v]$, then $d[u] < d[v] < f[v] < f[u]$: nested, so $v$ is a descendant. If $d[v] < d[u]$, then $v$ was not gray when $u$ was discovered (it would still be gray now, being an ancestor), so it had already finished: $f[v] < d[u]$, disjoint intervals, no ancestry. **Cross edges always point backwards in time**, from a later-discovered vertex to an earlier-finished one: an edge into a later, unrelated branch is impossible, because that branch would still be white and the edge would become a tree edge.' },
        { t: 'callout', tone: 'proof', title: 'Undirected graphs have only tree and back edges', blocks: [
          { t: 'p', text: 'In an undirected graph each edge ${u, v}$ is examined from both ends; classify it by the **first** examination. Say $d[u] < d[v]$. When $u$ is discovered, $v$ is white and adjacent to $u$, so by the white-path theorem $v$ becomes a descendant of $u$, and $v$ is discovered while $u$ is gray. If the edge is first examined from $u$, $v$ is still white at that moment (otherwise $v$, discovered earlier inside $u$\'s call, would already have examined the edge from its side), so it is a tree edge. If it is first examined from $v$, then $u$ is gray: a back edge. It can never be forward or cross. ∎' },
        ] },
        { t: 'p', text: 'This is the basis of the next chapters: a directed graph has a cycle iff DFS finds a back edge ([Cycle Detection](#cycle-detection)); reversing the finish order of a DAG gives a topological order ([Topological Sort](#topological-sort)); low-link values on tree and back edges find [Bridges and Articulation Points](#bridges-articulation) and [Strongly Connected Components](#scc).' },
      ],
    },
    {
      id: 'grids', title: 'DFS on grids: flood fill and regions', label: 'essential',
      blocks: [
        { t: 'p', text: 'Counting islands, filling a region with paint, capturing surrounded areas: these are component questions on the grid graph of [Grids and Matrices](#matrices), and any traversal order works. DFS is the habit because the recursive version is three lines. The grid conventions from BFS apply: bounds before indexing, a `seen` array (or overwriting cells, if mutating the input is allowed and said out loud).' },
        { t: 'list', items: [
          '**Where to mark:** mark a cell before recursing into it (or when pushing it). Marking after returning lets two neighbours recurse into each other forever.',
          '**Depth:** a recursive flood fill on an all-land $R × C$ grid can nest up to $RC$ calls. Listing 5 uses an explicit stack, with mark-on-push, because order does not matter here.',
          '**Reverse the question.** "Which cells can reach the border?" is answered by searching **from** the border inward (surrounded regions, Pacific–Atlantic): one search per border instead of one per cell.',
          '**Memoised DFS on a DAG.** If moves only go to strictly larger values, the grid graph has no cycles, and the longest path from each cell can be computed by DFS with a memo: each cell once, $O(RC)$ (practice problem 5). That is [1D DP](#dp-1d) in disguise: DFS supplies a valid evaluation order.',
        ] },
      ],
    },
    {
      id: 'uses', title: 'Strengths, weaknesses and uses', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Use DFS for:** components and flood fill; reachability; anything that needs finish order or ancestry (cycles, topological sort, strongly connected components, bridges and articulation points); exploring all paths or all choices (that is [Backtracking](#backtracking), DFS on the implicit tree of partial solutions); evaluating a recursion over a DAG with memoisation.',
          '**Do not use DFS for:** fewest edges (BFS), weighted shortest paths (Dijkstra), or very deep graphs with plain recursion in Python.',
          '**Real uses:** garbage collectors\' mark phase (mark everything reachable from the roots), dependency resolution in build tools and package managers (finish order), maze generation by randomized DFS, solving puzzles by backtracking, static analysis of control-flow graphs (back edges are loops), and web crawling with a depth limit.',
        ] },
        { t: 'table', head: ['need', 'version'], rows: [
          ['reachable set, components, flood fill', 'any: recursion or mark-on-push stack'],
          ['DFS preorder', 'recursion, or mark-on-pop stack with reversed neighbours'],
          ['finish times, edge classes, low-links', 'recursion, or a stack of (vertex, neighbour iterator)'],
          ['depth may exceed ≈ 1,000', 'an explicit stack'],
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'graph-search', state: { mode: 'dfs' }, caption: 'Iterative DFS with an explicit stack. Watch for an older copy of a vertex being popped and skipped. Thick edges form the DFS tree.' },
    { diagram: UG(['A', 'B', 'D', 'C', 'E']), caption: 'DFS from A visits A, B, D, C, E (highlighted). Tree edges A–B, B–D, D–C, D–E; the edge C–A is a back edge.' },
    { diagram: S(['A', 'B', 'D', 'C']), caption: 'The recursion stack when C is being explored: the path A → B → D → C, all gray. C\'s neighbour A is gray, so C–A is a back edge.' },
    { diagram: DG(['d', 'a']), caption: 'Directed example: d → a is a back edge (a is gray when d examines it), a → d a forward edge, c → d and e → c cross edges.' },
    { diagram: A(['(a', '(b', '(d', 'd)', 'b)', '(c', 'c)', 'a)', '(e', '(f', 'f)', 'e)']), caption: 'Times 1 to 12 as brackets: properly nested, as the parenthesis theorem says. Nested brackets are ancestor and descendant; disjoint ones are unrelated.' },
  ],

  // F — code
  code: [
    {
      id: 'dfs-recursive', title: 'Recursive DFS and connected components',
      code: `def dfs(adj, u, seen, order):
    seen.add(u)
    order.append(u)                 # preorder: the moment u is discovered
    for v in adj[u]:
        if v not in seen:
            dfs(adj, v, seen, order)

def components(adj):
    seen, comps = set(), []
    for s in adj:                   # every unseen vertex starts a new tree
        if s not in seen:
            order = []
            dfs(adj, s, seen, order)
            comps.append(order)
    return comps

${UADJ}
order = []
dfs(adj, 'A', set(), order)
print(order)               # ['A', 'B', 'D', 'C', 'E']
print(components(adj))     # [['A', 'B', 'D', 'C', 'E'], ['F', 'G'], ['H']]`,
      walkthrough: [
        { lines: [1, 3], text: 'Mark first, then recurse. Marking before the loop is what stops A → B → A from recursing forever.' },
        { lines: [4, 6], text: 'Each neighbour is checked once per call; a call happens once per vertex. Total $O(V + E)$.' },
        { lines: [8, 15], text: 'Restarting from every unseen vertex covers disconnected graphs; in an undirected graph each restart explores exactly one component.' },
        { lines: [20, 22], text: 'From A: B, then B\'s neighbour D, then D\'s first unseen neighbour C (B is seen), back to D, then E.' },
      ],
      tests: [
        { input: 'components({})', expected: '[]' },
        { input: 'components({1: []})', expected: '[[1]]' },
        { input: 'len(components(adj))', expected: '3' },
        { input: 'components({1: [2], 2: [1, 3], 3: [2]})', expected: '[[1, 2, 3]]' },
      ],
    },
    {
      id: 'iterative', title: 'Three iterative versions: one is not DFS',
      code: `def dfs_recursive(adj, s):
    seen, order = set(), []
    def go(u):
        seen.add(u)
        order.append(u)
        for v in adj[u]:
            if v not in seen:
                go(v)
    go(s)
    return order

def dfs_mark_on_push(adj, s):
    """Finds the reachable set, but NOT in depth-first order."""
    seen, order, stack = {s}, [], [s]
    while stack:
        u = stack.pop()
        order.append(u)
        for v in reversed(adj[u]):
            if v not in seen:
                seen.add(v)               # marked too early
                stack.append(v)
    return order

def dfs_mark_on_pop(adj, s):
    """The same preorder as the recursive version."""
    seen, order, stack = set(), [], [s]
    while stack:
        u = stack.pop()
        if u in seen:
            continue                      # an older copy: u was visited already
        seen.add(u)
        order.append(u)
        for v in reversed(adj[u]):        # reversed: the first neighbour ends on top
            if v not in seen:
                stack.append(v)
    return order

g = {'A': ['B', 'C'], 'B': ['C', 'D'], 'C': [], 'D': []}
print(dfs_recursive(g, 'A'))      # ['A', 'B', 'C', 'D']
print(dfs_mark_on_push(g, 'A'))   # ['A', 'B', 'D', 'C']
print(dfs_mark_on_pop(g, 'A'))    # ['A', 'B', 'C', 'D']`,
      walkthrough: [
        { lines: [1, 10], text: 'The reference: recursion, neighbours in list order.' },
        { lines: [12, 22], text: 'Marking on push commits C to A. When B is expanded, C is already marked, so only D is pushed, and D is popped before C.' },
        { lines: [24, 36], text: 'Marking on pop lets the most recent pusher win: B pushes C again on top, and that copy is popped first. The stale copy pushed by A is skipped later.' },
        { lines: [39, 41], text: 'The orders differ only for the version that marks on push.' },
      ],
      tests: [
        { input: 'dfs_mark_on_pop({1: [2, 3], 2: [4], 3: [4], 4: []}, 1)', expected: '[1, 2, 4, 3]' },
        { input: 'dfs_recursive({1: [2, 3], 2: [4], 3: [4], 4: []}, 1)', expected: '[1, 2, 4, 3]' },
        { input: 'dfs_mark_on_push({1: [3, 2], 2: [], 3: [2]}, 1)', expected: '[1, 3, 2]' },
        { input: 'dfs_mark_on_pop({"x": ["x"]}, "x")', expected: "['x']" },
      ],
    },
    {
      id: 'times', title: 'Discovery and finish times, and edge classification (recursive)',
      code: `WHITE, GRAY, BLACK = 0, 1, 2

def dfs_times(adj):
    """Times d, f and the kind of every edge. Roots are tried in the dict's order."""
    color = {u: WHITE for u in adj}
    d, f, kind = {}, {}, {}
    clock = [0]

    def visit(u):
        clock[0] += 1
        d[u] = clock[0]
        color[u] = GRAY                      # on the stack
        for v in adj[u]:
            if color[v] == WHITE:
                kind[(u, v)] = 'tree'
                visit(v)
            elif color[v] == GRAY:
                kind[(u, v)] = 'back'        # an ancestor (or u itself)
            elif d[u] < d[v]:
                kind[(u, v)] = 'forward'     # a finished descendant
            else:
                kind[(u, v)] = 'cross'       # finished, in another branch or tree
        color[u] = BLACK
        clock[0] += 1
        f[u] = clock[0]

    for u in adj:
        if color[u] == WHITE:
            visit(u)
    return d, f, kind

${DADJ}
d, f, kind = dfs_times(adj)
print(d)   # {'a': 1, 'b': 2, 'd': 3, 'c': 6, 'e': 9, 'f': 10}
print(f)   # {'d': 4, 'b': 5, 'c': 7, 'a': 8, 'f': 11, 'e': 12}
print(' '.join(u + v + ':' + k for (u, v), k in kind.items()))
# ab:tree bd:tree da:back ac:tree cd:cross ad:forward ec:cross ef:tree`,
      walkthrough: [
        { lines: [9, 12], text: 'Discovery: tick the clock, record `d[u]`, colour gray. Gray vertices are exactly the calls currently on the stack.' },
        { lines: [13, 22], text: 'The colour of $v$ when the edge is examined decides its kind. A black $v$ with a later discovery time is a descendant (nested interval); with an earlier one, unrelated (disjoint interval).' },
        { lines: [23, 25], text: 'Finish: after every neighbour is done. Work placed here runs in **postorder**, children before parents.' },
        { lines: [27, 30], text: 'Every white vertex becomes a root in turn. Here a and e are roots.' },
      ],
      tests: [
        { input: 'dfs_times({"x": ["x"]})[2]', expected: "{('x', 'x'): 'back'}" },
        { input: 'dfs_times({1: [2], 2: [], 3: [2]})[2]', expected: "{(1, 2): 'tree', (3, 2): 'cross'}" },
        { input: 'max(dfs_times(adj)[1].values())', expected: '12' },
        { input: 'dfs_times({1: [2, 2], 2: []})[1]', expected: '{2: 3, 1: 4}' },
      ],
    },
    {
      id: 'iter-times', title: 'The same times with an explicit stack of iterators',
      code: `WHITE, GRAY, BLACK = 0, 1, 2

def dfs_times_iterative(adj):
    color = {u: WHITE for u in adj}
    d, f = {}, {}
    t = 0
    for root in adj:
        if color[root] != WHITE:
            continue
        t += 1
        d[root] = t
        color[root] = GRAY
        stack = [(root, iter(adj[root]))]    # a vertex and where its loop stopped
        while stack:
            u, neighbours = stack[-1]
            for v in neighbours:
                if color[v] == WHITE:        # descend; resume u's loop later
                    t += 1
                    d[v] = t
                    color[v] = GRAY
                    stack.append((v, iter(adj[v])))
                    break
            else:                            # no neighbours left: u finishes
                stack.pop()
                color[u] = BLACK
                t += 1
                f[u] = t
    return d, f

${DADJ}
print(dfs_times_iterative(adj))
# ({'a': 1, 'b': 2, 'd': 3, 'c': 6, 'e': 9, 'f': 10}, {'d': 4, 'b': 5, 'c': 7, 'a': 8, 'f': 11, 'e': 12})

path = {i: [i + 1] for i in range(10**5)}
path[10**5] = []
d, f = dfs_times_iterative(path)
print(f[0])   # 200002`,
      walkthrough: [
        { lines: [13, 13], text: 'Each entry is a paused "call": the vertex and the iterator over its neighbours. Iterators remember their position, so resuming is free.' },
        { lines: [15, 22], text: 'Advance the top vertex\'s iterator. A white neighbour is discovered and pushed, and `break` leaves the loop: the new top is processed next, just as a recursive call would run before the caller continues.' },
        { lines: [23, 27], text: '`for … else`: the `else` runs only when the loop ends without `break`, that is when the iterator is exhausted. That is the finish event.' },
        { lines: [34, 37], text: 'A path of $10⁵ + 1$ vertices: far beyond the recursion limit, no problem for a list. Vertex 0 finishes last, at time $2V = 200,002$.' },
      ],
      tests: [
        { input: 'dfs_times_iterative({})', expected: '({}, {})' },
        { input: 'dfs_times_iterative({1: [1]})', expected: '({1: 1}, {1: 2})' },
        { input: 'dfs_times_iterative({1: [2, 3], 2: [3], 3: []})', expected: '({1: 1, 2: 2, 3: 3}, {3: 4, 2: 5, 1: 6})' },
      ],
    },
    {
      id: 'regions', title: 'Regions of a grid with an explicit stack',
      code: `def region_sizes(grid):
    """Sizes of the 4-connected regions of '#' cells, in the order they are first met."""
    R, C = len(grid), len(grid[0])
    seen = [[False] * C for _ in range(R)]
    sizes = []
    for r in range(R):
        for c in range(C):
            if grid[r][c] != '#' or seen[r][c]:
                continue
            seen[r][c] = True               # a new region starts here
            stack, size = [(r, c)], 0
            while stack:
                cr, cc = stack.pop()
                size += 1
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '#' and not seen[nr][nc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
            sizes.append(size)
    return sizes

print(region_sizes(["##..#",
                    "#..##",
                    "..#..",
                    "##..#"]))   # [3, 3, 1, 2, 1]`,
      walkthrough: [
        { lines: [4, 4], text: 'A separate `seen` array leaves the input unchanged.' },
        { lines: [10, 18], text: 'Order does not matter for sizes, so marking on push is fine here, and each cell is pushed at most once: $O(RC)$ time, stack at most $RC$.' },
      ],
      tests: [
        { input: 'region_sizes(["."])', expected: '[]' },
        { input: 'region_sizes(["###", "#.#", "###"])', expected: '[8]' },
        { input: 'region_sizes(["#.#", ".#.", "#.#"])', expected: '[1, 1, 1, 1, 1]' },
      ],
    },
    {
      id: 'recursion-limit', title: 'Where recursion stops, and the stack that does not',
      code: `import sys

def reach_recursive(adj, s):
    seen = set()
    def go(u):
        seen.add(u)
        for v in adj[u]:
            if v not in seen:
                go(v)
    go(s)
    return len(seen)

def reach_iterative(adj, s):
    seen, stack = {s}, [s]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return len(seen)

path = {i: [i + 1] for i in range(4999)}
path[4999] = []
print(sys.getrecursionlimit())    # 1000
try:
    reach_recursive(path, 0)
except RecursionError:
    print('RecursionError')       # RecursionError
print(reach_iterative(path, 0))   # 5000`,
      walkthrough: [
        { lines: [3, 11], text: 'One frame per vertex on the current path: on a path graph the depth is $V$.' },
        { lines: [13, 21], text: 'The same reachable set with a list as the stack. Mark-on-push is fine here: only the set is wanted.' },
        { lines: [23, 30], text: 'A path of 5,000 vertices exceeds the default limit of 1,000 frames.' },
      ],
      tests: [
        { input: 'reach_iterative({0: [1], 1: [0], 2: []}, 0)', expected: '2' },
        { input: 'reach_recursive({0: [1], 1: [0], 2: []}, 2)', expected: '1' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'DFS, adjacency list', best: '$O(V + E)$', average: '$O(V + E)$', worst: '$O(V + E)$', space: '$O(V)$', why: 'One call (or push) per vertex, each adjacency list scanned once: $Σ deg = 2E$ or $E$. The stack holds at most the current path.' },
      { operation: 'DFS, adjacency matrix', worst: '$O(V²)$', space: '$O(V)$', why: 'Each vertex scans its whole row of $V$ cells.' },
      { operation: 'DFS, raw edge list', worst: '$O(V · E)$', space: '$O(V)$', why: 'Each vertex scans all edges to find its neighbours; build adjacency lists first in $O(V + E)$.' },
      { operation: 'DFS, $R × C$ grid', worst: '$O(RC)$', space: '$O(RC)$', why: 'At most 4 neighbours per cell; recursion depth can reach $RC$.' },
      { operation: 'mark-on-pop stack', worst: '$O(V + E)$', space: '$O(E)$', why: 'Up to one push per edge; stale copies are skipped in $O(1)$.' },
      { operation: 'stack of iterators', worst: '$O(V + E)$', space: '$O(V)$', why: 'At most one entry per gray vertex; each neighbour is consumed once from its iterator.' },
      { operation: 'times and edge classification', worst: '$O(V + E)$', space: '$O(V + E)$', why: 'Constant work per edge for the colour test; $O(E)$ to store the labels.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Recursive and iterative DFS have the same complexity, but recursion has two costs that big-O hides: function calls (on a path of $10⁵$ vertices the recursive version took 0.124 s against 0.070 s for the iterative one, with the limit raised) and the recursion limit (998 vertices by default). For anything that could be deep, the iterative versions are the safe default.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Recursive DFS and its stack', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 from A on the undirected example (A: B, C; B: A, D; C: A, D; D: B, C, E; E: D). Show the recursion stack at each discovery and name the tree edges.' }],
      steps: [
        { text: 'Call A: discover A. First neighbour B is unseen: call B (tree edge A–B).', state: S(['A', 'B']) },
        { text: 'In B: A is seen; D is unseen: call D (tree edge B–D).', state: S(['A', 'B', 'D']) },
        { text: 'In D: B is seen; C is unseen: call C (tree edge D–C). In C: A and D are both seen; A is still on the stack, so C–A is a **back edge**. C returns.', state: S(['A', 'B', 'D', 'C']) },
        { text: 'Back in D: next neighbour E is unseen: call E (tree edge D–E). E\'s only neighbour D is seen. E returns, then D, B and A.', state: S(['A', 'B', 'D', 'E']) },
        { text: 'Preorder A, B, D, C, E. Tree edges A–B, B–D, D–C, D–E; one back edge C–A. 5 vertices, 5 edges, tree edges = vertices − 1.', state: UG(['A', 'B', 'D', 'C', 'E']) },
      ],
      takeaway: 'The recursion stack is the current path; every non-tree edge of an undirected DFS goes back to a vertex on that path.',
    },
    {
      title: 'Why mark-on-push changes the order', level: 'easy',
      problem: [{ t: 'p', text: 'Trace `dfs_mark_on_push` and `dfs_mark_on_pop` (listing 2) on A → B, A → C, B → C, B → D.' }],
      steps: [
        { text: 'Mark on push. Pop A, visit it. Push C and B (reversed), marking both. Stack (top last): C, B.', state: S(['C', 'B']) },
        { text: 'Pop B, visit it. C is marked: skipped. D is pushed and marked. Stack: C, D. Pop D, then C. Order **A, B, D, C**.', state: S(['C', 'D']) },
        { text: 'Mark on pop. Pop A, visit. Push C, B unmarked. Stack: C, B. Pop B, visit. Push D, then C on top: stack C, D, C.', state: S(['C', 'D', 'C']) },
        { text: 'Pop C (B\'s copy): visit. Pop D: visit. Pop C (A\'s copy): already visited, skip. Order **A, B, C, D**, the recursive order.', state: S(['C']) },
      ],
      takeaway: 'Depth-first order requires the most recent discoverer to win; marking on push lets the first one win.',
    },
    {
      title: 'Times and edge classes on a directed graph', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 3 on a: b, c, d; b: d; c: d; d: a; e: c, f; f: none. Record times and classify all 8 edges.' }],
      steps: [
        { text: 'd[a] = 1. a → b: white, tree; d[b] = 2. b → d: white, tree; d[d] = 3.', state: S(['a', 'b', 'd']) },
        { text: 'd → a: a is **gray** (on the stack): back edge. d has no more neighbours: f[d] = 4. b is done: f[b] = 5.', state: S(['a', 'b']) },
        { text: 'a → c: white, tree; d[c] = 6. c → d: d is black and d[d] = 3 < 6: **cross**. f[c] = 7.', state: S(['a', 'c']) },
        { text: 'a → d: d is black and d[a] = 1 < 3: **forward** (d is a descendant reached through b). f[a] = 8.', state: S(['a']) },
        { text: 'Root e: d[e] = 9. e → c: black, 6 < 9: cross (into an earlier tree). e → f: tree; d[f] = 10, f[f] = 11, f[e] = 12. Brackets: (a (b (d d) b) (c c) a) (e (f f) e).', state: DG(['e', 'f']) },
      ],
      takeaway: 'Gray = ancestor (back), black and later-discovered = descendant (forward), black and earlier-discovered = unrelated (cross).',
    },
    {
      title: 'Surrounded regions: search from the border', level: 'hard',
      problem: [{ t: 'p', text: 'Board rows `XXXX`, `XOOX`, `XXOX`, `XOXX`. Capture (turn into X) every O region that does not touch the border (practice problem 3).' }],
      steps: [
        { text: 'Checking each O region separately for a border cell repeats work. Instead, start DFS from every O **on the border** and mark what it reaches as safe.', state: GR([['X', 'X', 'X', 'X'], ['X', 'O', 'O', 'X'], ['X', 'X', 'O', 'X'], ['X', 'O', 'X', 'X']], [[3, 1]]) },
        { text: 'The only border O is (3, 1). Its neighbours (2, 1) and (3, 0), (3, 2) are X: the safe set is {(3, 1)}.' },
        { text: 'Every O not in the safe set is captured: (1, 1), (1, 2), (2, 2). Result `XXXX`, `XXXX`, `XXXX`, `XOXX`.', state: GR([['X', 'X', 'X', 'X'], ['X', 'X', 'X', 'X'], ['X', 'X', 'X', 'X'], ['X', 'O', 'X', 'X']], [[3, 1]]) },
        { text: 'Correctness: an O region touches the border iff it contains a border O, iff the search from the border reaches it (the search explores whole components). Cost: each cell is visited at most once overall, $O(RC)$.' },
      ],
      takeaway: 'When the question is "can this reach X?", search backwards from X once instead of forwards from every cell.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Marking after recursing, or not at all', blocks: [
      { t: 'p', text: 'In an undirected graph, A\'s neighbour B has A as a neighbour. Without a mark set before the recursive calls, `dfs(A)` calls `dfs(B)` calls `dfs(A)` … until `RecursionError`. Mark on entry.' },
    ] },
    { kind: 'misconception', title: '"A stack instead of a queue turns BFS into DFS"', blocks: [
      { t: 'p', text: 'Only if you also move the mark to the pop. BFS-style mark-on-push with a stack gives **A, B, D, C** on A → B, A → C, B → C, B → D instead of DFS\'s A, B, C, D. Harmless for reachability, wrong for times, tree edges and anything built on them.' },
    ] },
    { kind: 'mistake', title: 'Trusting `sys.setrecursionlimit`', blocks: [
      { t: 'p', text: 'It helps only for pure Python recursion and, before CPython 3.12, risks a hard crash. Recursion through C code (`functools.cache`, `sorted` with a recursive key) still stops near 1,000 frames: measured 998 with the limit at $10⁶$. Prefer an explicit stack for deep inputs.' },
    ] },
    { kind: 'edge-case', title: 'Flood fill with the same colour', blocks: [
      { t: 'p', text: 'A flood fill that uses "cell has the old colour" as its only visited test loops forever when the new colour equals the old one: painted cells still look unpainted. Return immediately in that case, or keep a separate `seen` set.' },
    ] },
    { kind: 'edge-case', title: 'Edges to test', blocks: [
      { t: 'list', items: [
        'Disconnected graphs: restart from every unseen vertex.',
        'Isolated vertices (empty adjacency lists) and vertices that appear only as neighbours: create every vertex up front.',
        'Self-loops (a back edge to itself) and parallel edges (the second copy is forward in a directed graph).',
        'A path long enough to exceed the recursion limit.',
        'Grids of one row or one column; all land; all water.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Mutating the input without saying so', blocks: [
      { t: 'p', text: 'Overwriting `"1"` with `"0"` to mark visited land is a common island-counting shortcut. It destroys the caller\'s data. State the choice ("I\'ll mark in place to save $O(RC)$ memory; otherwise a seen array"), and default to not mutating.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dfs', note: 'The chapter\'s pattern. Signals: count islands or components, flood fill, "can X reach Y", explore every path, anything needing finish order or ancestry.' },
    { pattern: 'matrix-traversal', note: 'Grid DFS with a direction list and bounds checks; search from the border for "reaches the edge" questions ([Grids and Matrices](#matrices)).' },
    { pattern: 'backtracking', note: 'Backtracking is DFS over the implicit tree of partial solutions, undoing each choice on the way back ([Backtracking](#backtracking)).' },
    { pattern: 'tree-traversal', note: 'Preorder and postorder traversals of a tree are DFS discovery and finish orders ([Tree Traversals](#tree-traversals)).' },
    { pattern: 'topological-sort', note: 'Reverse finish order of a DAG is a topological order ([Topological Sort](#topological-sort)).' },
    { pattern: 'stack', note: 'Iterative DFS is a stack simulation of the recursion; for finish times the stack keeps each vertex\'s neighbour iterator ([Stacks](#stacks)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'dfs/flood-fill', title: 'Flood fill', level: 'beginner', patterns: ['dfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: '`image` is a grid of colour numbers. Starting from `(sr, sc)`, recolour that cell and every cell 4-connected to it through cells of the **same original colour** to `color`. Return the new image (do not modify the input).' }],
      examples: [
        { input: 'image = [[1, 1, 1], [1, 1, 0], [1, 0, 1]], sr = 1, sc = 1, color = 2', output: '[[2, 2, 2], [2, 2, 0], [2, 0, 1]]', explanation: 'The bottom-right 1 touches the region only diagonally.' },
        { input: 'image = [[0, 0, 0], [0, 0, 0]], sr = 0, sc = 0, color = 0', output: '[[0, 0, 0], [0, 0, 0]]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 50$', 'colours in $[0, 2¹⁶)$'],
      hints: [
        'The cells to recolour are one connected component of the grid graph restricted to the start\'s colour.',
        'DFS from the start, moving only into cells with the original colour.',
        'What happens if `color` equals the original colour and you use "has the original colour" as the visited test?',
      ],
      bruteForce: {
        idea: 'Grow the filled set by sweeping the whole grid until no cell is added.',
        code: `def flood_fill(image, sr, sc, color):
    R, C = len(image), len(image[0])
    old = image[sr][sc]
    filled = {(sr, sc)}
    changed = True
    while changed:
        changed = False
        for r in range(R):
            for c in range(C):
                if (r, c) not in filled and image[r][c] == old and any(
                        (r + dr, c + dc) in filled for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    filled.add((r, c))
                    changed = True
    out = [row[:] for row in image]
    for r, c in filled:
        out[r][c] = color
    return out`,
        time: '$O((RC)²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'DFS with an explicit stack from the start cell; return a copy unchanged if the colour is the same.',
        code: `def flood_fill(image, sr, sc, color):
    out = [row[:] for row in image]
    old = out[sr][sc]
    if old == color:
        return out                      # nothing to do (and avoids an endless fill)
    R, C = len(out), len(out[0])
    out[sr][sc] = color
    stack = [(sr, sc)]
    while stack:
        r, c = stack.pop()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and out[nr][nc] == old:
                out[nr][nc] = color     # recolouring doubles as the visited mark
                stack.append((nr, nc))
    return out`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The cells to recolour are exactly those reachable from the start through cells of colour `old`: one component, which the stack search finds. Since `old ≠ color`, a cell with colour `old` in `out` has not been reached yet, so recolouring is a correct visited mark and each cell is pushed at most once. If `old == color`, the answer is the input itself; without the early return the mark would never take effect and the loop would never end.' },
      ],
      tests: [
        { input: 'flood_fill([[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2)', expected: '[[2, 2, 2], [2, 2, 0], [2, 0, 1]]' },
        { input: 'flood_fill([[0, 0, 0], [0, 0, 0]], 0, 0, 0)', expected: '[[0, 0, 0], [0, 0, 0]]' },
        { input: 'flood_fill([[5]], 0, 0, 7)', expected: '[[7]]' },
        { input: 'flood_fill([[1, 2], [2, 1]], 0, 0, 3)', expected: '[[3, 2], [2, 1]]' },
      ],
    },
    {
      id: 'dfs/all-paths-dag', title: 'All paths from source to target in a DAG', level: 'easy', patterns: ['dfs', 'backtracking'],
      statement: [{ t: 'p', text: 'A directed acyclic graph has vertices $0 … n − 1$; `graph[i]` lists the vertices $i$ points to. Return every path from 0 to $n − 1$, as lists of vertices, in any order.' }],
      examples: [
        { input: '[[1, 2], [3], [3], []]', output: '[[0, 1, 3], [0, 2, 3]]' },
        { input: '[[4, 3, 1], [3, 2, 4], [3], [4], []]', output: '[[0, 4], [0, 3, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 4]]' },
      ],
      constraints: ['$2 ≤ n ≤ 15$', 'the graph is acyclic'],
      hints: [
        'There can be exponentially many paths, so no algorithm is faster than the output. Aim to spend $O(n)$ per path.',
        'DFS with the current path: append a vertex before recursing, pop it after (backtracking).',
        'No visited set is needed: in a DAG a path can never return to a vertex.',
      ],
      bruteForce: {
        idea: 'Breadth-first over partial paths: extend every partial path by every out-edge until it ends at $n − 1$.',
        code: `from collections import deque

def all_paths_source_target(graph):
    target = len(graph) - 1
    paths, q = [], deque([[0]])
    while q:
        path = q.popleft()
        if path[-1] == target:
            paths.append(path)
            continue
        for v in graph[path[-1]]:
            q.append(path + [v])        # copies the whole path each time
    return paths`,
        time: '$O(P · n²)$ for $P$ paths (copies)', space: '$O(P · n)$ partial paths in the queue',
      },
      optimized: {
        idea: 'DFS with one shared path list, appended and popped.',
        code: `def all_paths_source_target(graph):
    target = len(graph) - 1
    paths, path = [], [0]
    def go(u):
        if u == target:
            paths.append(path[:])       # copy only complete paths
            return
        for v in graph[u]:
            path.append(v)
            go(v)
            path.pop()                  # undo: back to u's path
    go(0)
    return paths`,
        time: '$O(P · n)$ plus the search', space: '$O(n)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: 'Every path from 0 starts with 0 and continues with some out-neighbour, so the recursion tree of `go` enumerates every path from 0 exactly once (each tree node is one path prefix). It terminates because the graph is acyclic: prefixes get longer and no vertex can repeat, so they have length at most $n$. `path` always holds the prefix of the current call; appending before and popping after each child call restores it, which is the backtracking invariant. Both versions return the same set of paths.' },
      ],
      tests: [
        { input: 'sorted(all_paths_source_target([[1, 2], [3], [3], []]))', expected: '[[0, 1, 3], [0, 2, 3]]' },
        { input: 'sorted(all_paths_source_target([[4, 3, 1], [3, 2, 4], [3], [4], []]))', expected: '[[0, 1, 2, 3, 4], [0, 1, 3, 4], [0, 1, 4], [0, 3, 4], [0, 4]]' },
        { input: 'all_paths_source_target([[1], []])', expected: '[[0, 1]]' },
        { input: 'all_paths_source_target([[], []])', expected: '[]' },
      ],
    },
    {
      id: 'dfs/surrounded-regions', title: 'Surrounded regions', level: 'medium', patterns: ['dfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'A board of `X` and `O` (rows given as strings). Every region of `O` cells (4-connected) that does not contain a border cell is captured: all its cells become `X`. Return the new board as a list of strings.' }],
      examples: [
        { input: '["XXXX", "XOOX", "XXOX", "XOXX"]', output: '["XXXX", "XXXX", "XXXX", "XOXX"]' },
        { input: '["X"]', output: '["X"]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$'],
      hints: [
        'Checking each region for a border cell separately can cost $O((RC)²)$ if done per cell.',
        'Which O cells survive? Exactly those connected to an O on the border.',
        'DFS from every border O, marking safe cells; then capture every unmarked O. Use an explicit stack: a region can have 40,000 cells.',
      ],
      bruteForce: {
        idea: 'For every O cell, search its region and capture it if the region has no border cell.',
        code: `def solve(board):
    R, C = len(board), len(board[0])
    out = [list(row) for row in board]
    for r in range(R):
        for c in range(C):
            if board[r][c] != 'O':
                continue
            seen, stack, border = {(r, c)}, [(r, c)], False
            while stack:
                cr, cc = stack.pop()
                if cr in (0, R - 1) or cc in (0, C - 1):
                    border = True
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < R and 0 <= nc < C and board[nr][nc] == 'O' and (nr, nc) not in seen:
                        seen.add((nr, nc))
                        stack.append((nr, nc))
            if not border:
                out[r][c] = 'X'
    return [''.join(row) for row in out]`,
        time: '$O((RC)²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'One search from all border O cells marks the survivors; capture the rest.',
        code: `def solve(board):
    R, C = len(board), len(board[0])
    safe = [[False] * C for _ in range(R)]
    stack = []
    for r in range(R):
        for c in range(C):
            if (r in (0, R - 1) or c in (0, C - 1)) and board[r][c] == 'O':
                safe[r][c] = True
                stack.append((r, c))
    while stack:                          # everything reachable from the border
        r, c = stack.pop()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and board[nr][nc] == 'O' and not safe[nr][nc]:
                safe[nr][nc] = True
                stack.append((nr, nc))
    return [''.join('O' if safe[r][c] else 'X' for c in range(C)) for r in range(R)]`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'An O cell survives iff its region contains a border cell, iff it is reachable through O cells from some border O. Seeding one search with every border O (a multi-source search; any order works for reachability) marks exactly those cells. Each cell is pushed at most once, so the work is $O(RC)$ in total, rather than one search per cell. Every X stays X, and every unmarked O is captured.' },
      ],
      tests: [
        { input: 'solve(["XXXX", "XOOX", "XXOX", "XOXX"])', expected: "['XXXX', 'XXXX', 'XXXX', 'XOXX']" },
        { input: 'solve(["X"])', expected: "['X']" },
        { input: 'solve(["OOO", "OXO", "OOO"])', expected: "['OOO', 'OXO', 'OOO']" },
        { input: 'solve(["XXX", "XOX", "XXX"])', expected: "['XXX', 'XXX', 'XXX']" },
      ],
    },
    {
      id: 'dfs/pacific-atlantic', title: 'Pacific Atlantic water flow', level: 'medium', patterns: ['dfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: '`heights` is an $R × C$ grid. The Pacific touches the top and left edges, the Atlantic the bottom and right edges. Water flows from a cell to a 4-neighbour of **equal or lower** height, and from edge cells into the ocean they touch. Return, sorted, every `[r, c]` from which water can reach both oceans.' }],
      examples: [
        { input: '[[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]]', output: '[[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]]' },
        { input: '[[1]]', output: '[[0, 0]]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$', '$0 ≤$ heights $≤ 10⁵$'],
      hints: [
        'Searching downhill from every cell costs $O((RC)²)$.',
        'Reverse the flow: which cells can the Pacific "climb" to, moving to neighbours of **greater or equal** height?',
        'One reverse search from all Pacific edge cells, one from all Atlantic edge cells; answer = the intersection.',
      ],
      bruteForce: {
        idea: 'From each cell, search downhill and check whether both oceans are reached.',
        code: `def pacific_atlantic(heights):
    R, C = len(heights), len(heights[0])
    result = []
    for r in range(R):
        for c in range(C):
            seen, stack = {(r, c)}, [(r, c)]
            pac = atl = False
            while stack:
                cr, cc = stack.pop()
                pac = pac or cr == 0 or cc == 0
                atl = atl or cr == R - 1 or cc == C - 1
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen \\
                            and heights[nr][nc] <= heights[cr][cc]:
                        seen.add((nr, nc))
                        stack.append((nr, nc))
            if pac and atl:
                result.append([r, c])
    return result`,
        time: '$O((RC)²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Two reverse (uphill) searches seeded from each ocean\'s edge cells; intersect.',
        code: `def pacific_atlantic(heights):
    R, C = len(heights), len(heights[0])
    def climb(starts):
        seen = set(starts)
        stack = list(starts)
        while stack:
            r, c = stack.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen \\
                        and heights[nr][nc] >= heights[r][c]:     # uphill = water flows back down
                    seen.add((nr, nc))
                    stack.append((nr, nc))
        return seen
    pacific = climb([(0, c) for c in range(C)] + [(r, 0) for r in range(R)])
    atlantic = climb([(R - 1, c) for c in range(C)] + [(r, C - 1) for r in range(R)])
    return sorted([r, c] for r, c in pacific & atlantic)`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Water from cell $x$ reaches the Pacific iff there is a downhill path (each step to a height $≤$ the current one) from $x$ to a Pacific edge cell. Reversing every step gives an uphill path (each step to a height $≥$ the current one) from that edge cell to $x$. So the cells draining to the Pacific are exactly those reachable from the Pacific edge cells in the reversed graph, which one multi-source search finds; likewise for the Atlantic. Each search touches each cell once: $O(RC)$ instead of a search per cell. Set membership makes duplicate seeds (the corners) harmless.' },
      ],
      tests: [
        { input: 'pacific_atlantic([[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]])', expected: '[[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]]' },
        { input: 'pacific_atlantic([[1]])', expected: '[[0, 0]]' },
        { input: 'pacific_atlantic([[2, 1], [1, 2]])', expected: '[[0, 0], [0, 1], [1, 0], [1, 1]]' },
        { input: 'pacific_atlantic([[3, 3, 3], [3, 1, 3], [3, 3, 3]])', expected: '[[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]]' },
      ],
    },
    {
      id: 'dfs/longest-increasing-path', title: 'Longest increasing path in a matrix', level: 'hard', patterns: ['dfs', 'dp-2d', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'Return the number of cells on the longest path in the grid `matrix` that moves up, down, left or right and goes to a **strictly larger** value at every step.' }],
      examples: [
        { input: '[[9, 9, 4], [6, 6, 8], [2, 1, 1]]', output: '4', explanation: '1 → 2 → 6 → 9.' },
        { input: '[[3, 4, 5], [3, 2, 6], [2, 2, 1]]', output: '4', explanation: '3 → 4 → 5 → 6.' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$', '$0 ≤$ values $≤ 2³¹ − 1$'],
      hints: [
        'Trying every path from every cell is exponential (think of a staircase of values).',
        'Moves go to strictly larger values, so no path can return to a cell: the move graph is a DAG, and no visited set is needed.',
        'The longest path starting at a cell depends only on the cell. Memoise it: $best(x) = 1 + max(best(y))$ over larger neighbours $y$.',
      ],
      bruteForce: {
        idea: 'DFS over every increasing path from every cell, without memoisation.',
        code: `def longest_increasing_path(matrix):
    R, C = len(matrix), len(matrix[0])
    def longest(r, c):
        best = 1
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and matrix[nr][nc] > matrix[r][c]:
                best = max(best, 1 + longest(nr, nc))
        return best
    return max(longest(r, c) for r in range(R) for c in range(C))`,
        time: 'exponential in the worst case', space: '$O(RC)$ recursion',
      },
      optimized: {
        idea: 'The same DFS with a memo: each cell\'s answer is computed once.',
        code: `import sys

def longest_increasing_path(matrix):
    R, C = len(matrix), len(matrix[0])
    sys.setrecursionlimit(max(1000, R * C + 100))   # a path can visit every cell
    memo = {}                                       # a plain dict, not functools.cache
    def longest(r, c):
        if (r, c) in memo:
            return memo[(r, c)]
        best = 1
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and matrix[nr][nc] > matrix[r][c]:
                best = max(best, 1 + longest(nr, nc))
        memo[(r, c)] = best
        return best
    return max(longest(r, c) for r in range(R) for c in range(C))`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: '**A DAG.** Every move goes to a strictly larger value, so a path cannot revisit a cell; the moves form a directed acyclic graph, and `longest(r, c)` terminates without a visited set. **Recurrence.** A longest increasing path from $x$ is $x$ alone or $x$ followed by a longest path from some larger neighbour $y$, so $best(x) = 1 + max best(y)$ (or 1). The value depends only on $x$, so memoising it is safe, and each cell is computed once with 4 neighbour checks: $O(RC)$.' },
        { t: 'p', text: '**Depth.** The recursion can be as deep as the longest path, up to $RC = 40,000$; the limit is raised, which is safe for pure Python recursion in CPython 3.12+ (a `functools.cache` wrapper would still stop near 1,000). A fully iterative alternative processes cells in **decreasing** value order, so every larger neighbour is finished first: that is the reverse topological order the DFS discovers implicitly ([Topological Sort](#topological-sort)).' },
      ],
      tests: [
        { input: 'longest_increasing_path([[9, 9, 4], [6, 6, 8], [2, 1, 1]])', expected: '4' },
        { input: 'longest_increasing_path([[3, 4, 5], [3, 2, 6], [2, 2, 1]])', expected: '4' },
        { input: 'longest_increasing_path([[1]])', expected: '1' },
        { input: 'longest_increasing_path([[1, 2, 3], [6, 5, 4], [7, 8, 9]])', expected: '9' },
        { input: 'longest_increasing_path([[7, 7], [7, 7]])', expected: '1' },
      ],
    },
    {
      id: 'dfs/number-of-islands', title: 'Number of islands', level: 'interview', patterns: ['dfs', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'A grid of `"1"` (land) and `"0"` (water), given as a list of strings. An island is a maximal group of land cells joined up, down, left or right. Return the number of islands. Do not modify the input, and do not rely on recursion (the grid can be $300 × 300$, all land).' }],
      examples: [
        { input: '["11110", "11010", "11000", "00000"]', output: '1' },
        { input: '["11000", "11000", "00100", "00011"]', output: '3' },
      ],
      constraints: ['$1 ≤ R, C ≤ 300$'],
      hints: [
        'Islands are the connected components of the land cells.',
        'Scan the grid; every unseen land cell starts a new island: count it and mark its whole island.',
        'Mark with a `seen` array and an explicit stack, so a 90,000-cell island cannot hit the recursion limit.',
      ],
      bruteForce: {
        idea: 'Label propagation: give each land cell its own label, then repeatedly lower every label to the smallest among its land neighbours until nothing changes; count the distinct labels.',
        code: `def num_islands(grid):
    R, C = len(grid), len(grid[0])
    label = {(r, c): r * C + c for r in range(R) for c in range(C) if grid[r][c] == '1'}
    changed = True
    while changed:
        changed = False
        for (r, c), x in label.items():
            for nb in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if nb in label and label[nb] < label[(r, c)]:
                    label[(r, c)] = label[nb]
                    changed = True
    return len(set(label.values()))`,
        time: '$O((RC)²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Scan; at each unseen land cell, count an island and mark it with an iterative DFS.',
        code: `def num_islands(grid):
    R, C = len(grid), len(grid[0])
    seen = [[False] * C for _ in range(R)]
    count = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] != '1' or seen[r][c]:
                continue
            count += 1                       # a new island
            seen[r][c] = True
            stack = [(r, c)]
            while stack:
                cr, cc = stack.pop()
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '1' and not seen[nr][nc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
    return count`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each search marks exactly one island (the component of its start, by the reachability proof). The scan starts a search only at an unseen land cell, which by then belongs to no island counted so far, so each island is counted exactly once. Every cell is marked at most once and scans 4 neighbours: $O(RC)$. **Brute force:** after propagation stops, every cell holds the smallest initial label of its island (labels only move along land edges, and a stable labelling is constant on each component), so distinct labels = islands.' },
        { t: 'p', text: '**Interview follow-ups.** Mutating the grid saves the `seen` array, but say so. BFS works equally well. For a stream of new land cells, use [Union-Find (Disjoint Set Union)](#union-find).' },
      ],
      tests: [
        { input: 'num_islands(["11110", "11010", "11000", "00000"])', expected: '1' },
        { input: 'num_islands(["11000", "11000", "00100", "00011"])', expected: '3' },
        { input: 'num_islands(["0"])', expected: '0' },
        { input: 'num_islands(["101", "010", "101"])', expected: '5' },
        { input: 'num_islands(["1" * 300] * 300)', expected: '1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-gray', prompt: [{ t: 'p', text: 'During DFS, the **gray** vertices are:' }], options: [
        { text: 'exactly the vertices on the current recursion path', correct: true, why: 'A vertex is gray from its discovery until its call returns, so the gray ones are the calls on the stack.' },
        { text: 'all discovered vertices', correct: false, why: 'Finished vertices are black.' },
        { text: 'the vertices in the current component', correct: false, why: 'Finished vertices of the component are black, undiscovered ones white.' },
        { text: 'the neighbours of the current vertex', correct: false, why: 'Colour is about the vertex\'s life cycle, not adjacency.' },
      ] },
      { type: 'truefalse', id: 'kc-cross', prompt: [{ t: 'p', text: 'DFS on an undirected graph can produce cross edges.' }], answer: false, why: 'Every undirected edge is a tree edge or a back edge: by the white-path theorem the later-discovered end is a descendant of the earlier one.' },
      { type: 'short', id: 'kc-order', prompt: [{ t: 'p', text: 'Directed graph 1 → 2, 1 → 3, 2 → 3, 2 → 4 (neighbours in that order). What order does a stack loop that marks vertices **when pushed** (pushing neighbours in reverse) visit, from 1? Answer as digits, e.g. 1234.' }], accept: ['1243', '1 2 4 3', '1, 2, 4, 3'], why: 'Popping 1 marks 3 and 2. Popping 2 skips 3 and pushes 4, which is popped before 3. Recursive DFS gives 1, 2, 3, 4.' },
      { type: 'mcq', id: 'kc-limit', prompt: [{ t: 'p', text: 'A recursive DFS crashes with `RecursionError` on a path of 5,000 vertices. The most robust fix is:' }], options: [
        { text: 'an explicit stack', correct: true, why: 'The depth then lives in a list, limited by memory, on every Python version.' },
        { text: '`sys.setrecursionlimit(10**6)`', correct: false, why: 'Works for pure Python recursion on CPython 3.12+, but can crash older interpreters and does not help recursion through C code.' },
        { text: '`functools.cache` on the DFS function', correct: false, why: 'Caching does not reduce depth, and the C wrapper hit `RecursionError` near depth 1,000 even with a raised limit.' },
        { text: 'BFS instead', correct: false, why: 'BFS avoids recursion but visits in a different order; fine for components, not for finish times.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-paren', prompt: [{ t: 'p', text: 'In a DFS, $d[u] = 3$, $f[u] = 10$, $d[v] = 5$. What can you conclude?' }], options: [
        { text: '$f[v] < 10$ and $v$ is a descendant of $u$', correct: true, why: 'Parenthesis theorem: $v$ was discovered while $u$ was gray, so its interval nests inside $u$\'s.' },
        { text: '$f[v] > 10$', correct: false, why: 'Intervals never partly overlap.' },
        { text: '$v$ is an ancestor of $u$', correct: false, why: 'Ancestors are discovered earlier.' },
        { text: 'Nothing without more information', correct: false, why: 'The discovery time inside $u$\'s interval is enough.' },
      ] },
      { type: 'mcq', id: 'mcq-classify', prompt: [{ t: 'p', text: 'DFS examines a directed edge $u → v$ and finds $v$ **black** with $d[v] < d[u]$. The edge is a:' }], options: [
        { text: 'cross edge', correct: true, why: '$v$ finished before $u$ was discovered: disjoint intervals, no ancestry.' },
        { text: 'forward edge', correct: false, why: 'Forward needs $d[u] < d[v]$: a descendant.' },
        { text: 'back edge', correct: false, why: 'Back edges go to gray vertices.' },
        { text: 'tree edge', correct: false, why: 'Tree edges go to white vertices.' },
      ] },
      { type: 'complexity', id: 'cx-matrix', prompt: [{ t: 'p', text: 'Counting the components of a graph with $V$ vertices given as an adjacency matrix, by DFS, costs:' }], options: [
        { text: '$O(V²)$', correct: true, why: 'Each vertex is visited once and scans a row of $V$ cells.' },
        { text: '$O(V + E)$', correct: false, why: 'Needs adjacency lists; the matrix forces full rows.' },
        { text: '$O(V)$', correct: false, why: 'Reading the edges alone needs looking at the matrix.' },
        { text: '$O(V³)$', correct: false, why: 'Each row is scanned once, not once per component pair.' },
      ] },
      { type: 'mcq', id: 'mcq-border', prompt: [{ t: 'p', text: 'Why does "surrounded regions" search from the border rather than from each `O` cell?' }], options: [
        { text: 'One multi-source search from the border marks every survivor in $O(RC)$; a search per cell can cost $O((RC)²)$', correct: true, why: 'Survivors are exactly the cells reachable from a border O.' },
        { text: 'Searching from inner cells gives wrong answers', correct: false, why: 'It is correct, only slower.' },
        { text: 'The border cells are always X', correct: false, why: 'They can be O; those are the seeds.' },
        { text: 'To avoid the recursion limit', correct: false, why: 'Depth is the same issue either way; use a stack in both.' },
      ] },
      { type: 'trace', id: 'trace-times', prompt: [{ t: 'p', text: 'What does this print?' }], code: `adj = {1: [2, 3], 2: [3], 3: [], 4: [3]}
d, f, t = {}, {}, 0
def visit(u):
    global t
    t += 1
    d[u] = t
    for v in adj[u]:
        if v not in d:
            visit(v)
    t += 1
    f[u] = t
for u in adj:
    if u not in d:
        visit(u)
print(f[1], d[4], f[3])`, answer: '6 7 4', why: 'd[1] = 1, d[2] = 2, d[3] = 3, f[3] = 4, f[2] = 5; 1 → 3 is now black (forward), f[1] = 6. Root 4: d[4] = 7, 4 → 3 is a cross edge, f[4] = 8.' },
    ],
    conceptual: [
      { id: 'con-parenthesis', question: 'State and prove the parenthesis theorem, and use it to justify the colour-and-time tests for back, forward and cross edges.',
        modelAnswer: [
          { t: 'p', text: 'For any $u, v$: the intervals $[d, f]$ are either disjoint (neither is a descendant of the other) or nested (the inner one is a descendant). Proof: say $d[u] < d[v]$. If $d[v] < f[u]$, $v$ was discovered while $u$\'s call was on the stack, so $v$\'s call is above it and returns first: $f[v] < f[u]$, nested, and the chain of calls is a tree path. Otherwise $d[v] > f[u]$: disjoint, and no ancestry since descendants are discovered while the ancestor is gray.' },
          { t: 'p', text: 'Edge $u → v$ examined at time $τ$ with $d[u] < τ < f[u]$. If $v$ is gray, it is on the current path, an ancestor: back. If $v$ is black, $f[v] < τ$. With $d[u] < d[v]$: $d[u] < d[v] < f[v] < τ < f[u]$, nested: a descendant, forward. With $d[v] < d[u]$: $f[v] < τ$ and $v$ was not gray at $d[u]$ (else it would be gray now), so $f[v] < d[u]$, disjoint: cross. White $v$ becomes a child: tree.' },
        ],
        rubric: ['Statement with the descendant clause.', 'Proof via the call stack.', 'Each edge test derived from the intervals.'] },
      { id: 'con-iterative', question: 'Explain why an iterative DFS that marks vertices when they are pushed does not produce a depth-first order, give a counterexample, and describe two iterative versions that are correct, saying what each one preserves.',
        modelAnswer: [{ t: 'p', text: 'Marking on push assigns a vertex to the first vertex that sees it, while DFS lets the deepest current vertex claim it. On A → B, A → C, B → C, B → D, expanding A marks B and C; B then cannot push C, and D is popped before C: A, B, D, C instead of A, B, C, D, with C a child of A instead of B. Version 1: mark on pop, pushing neighbours reversed and skipping already-visited pops; the most recent push surfaces first, giving the recursive preorder, with an $O(E)$ stack and no finish event. Version 2: a stack of (vertex, neighbour iterator); advance the top iterator, push the first white neighbour, pop when exhausted (finish). It is the recursion frame by frame: same discoveries, finishes and edge classes, $O(V)$ stack.' }],
        rubric: ['Cause: first vs most recent discoverer.', 'A concrete counterexample.', 'Mark-on-pop and what it preserves.', 'Iterator stack and finish times.'] },
      { id: 'con-undirected', question: 'Prove that DFS on an undirected graph produces only tree and back edges. Why does this matter for detecting cycles in undirected graphs?',
        modelAnswer: [{ t: 'p', text: 'Classify each edge by its first examination. For edge ${u, v}$ with $d[u] < d[v]$: at $d[u]$, $v$ is white and adjacent, so by the white-path theorem $v$ becomes a descendant of $u$ and is discovered while $u$ is gray. If the edge is first examined from $u$, $v$ is still white (had $v$ been discovered, it would have examined the edge first): tree edge. If first from $v$, $u$ is gray, an ancestor: back edge. Forward and cross edges would need a black endpoint at first examination, which this rules out. Consequence: any non-tree edge goes to an ancestor and closes a cycle with the tree path, so an undirected graph has a cycle iff DFS meets an already-visited vertex other than through the edge it came in on, which [Cycle Detection](#cycle-detection) uses.' }],
        rubric: ['First-examination convention.', 'White-path argument.', 'Both cases.', 'Link to cycle detection.'] },
    ],
    codingExercises: [
      { id: 'ex-preorder', prompt: [{ t: 'p', text: 'Write `dfs_preorder(adj, s)` **without recursion**, returning the vertices in exactly the order recursive DFS (neighbours in list order) discovers them.' }],
        starterCode: `def dfs_preorder(adj, s):
    # your code here
    pass`,
        solution: `def dfs_preorder(adj, s):
    seen, order, stack = set(), [], [s]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        order.append(u)
        for v in reversed(adj[u]):
            if v not in seen:
                stack.append(v)
    return order`,
        tests: [
          { input: 'dfs_preorder({"A": ["B", "C"], "B": ["C", "D"], "C": [], "D": []}, "A")', expected: "['A', 'B', 'C', 'D']" },
          { input: 'dfs_preorder({1: [2, 3], 2: [1, 4], 3: [1, 4], 4: [2, 3]}, 1)', expected: '[1, 2, 4, 3]' },
          { input: 'dfs_preorder({0: []}, 0)', expected: '[0]' },
          { input: 'len(dfs_preorder({i: [i + 1] for i in range(9999)} | {9999: []}, 0))', expected: '10000' },
        ] },
      { id: 'ex-max-area', prompt: [{ t: 'p', text: 'Write `max_area_of_island(grid)` for a grid of 0s and 1s: the number of cells in the largest 4-connected island (0 if there is none). Do not modify the input.' }],
        starterCode: `def max_area_of_island(grid):
    # your code here
    pass`,
        solution: `def max_area_of_island(grid):
    R, C = len(grid), len(grid[0])
    seen = [[False] * C for _ in range(R)]
    best = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] != 1 or seen[r][c]:
                continue
            seen[r][c] = True
            stack, area = [(r, c)], 0
            while stack:
                cr, cc = stack.pop()
                area += 1
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1 and not seen[nr][nc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
            best = max(best, area)
    return best`,
        tests: [
          { input: 'max_area_of_island([[0, 0, 1, 0], [1, 1, 1, 0], [0, 0, 0, 1], [1, 1, 0, 1]])', expected: '4' },
          { input: 'max_area_of_island([[0, 0, 0]])', expected: '0' },
          { input: 'max_area_of_island([[1]])', expected: '1' },
          { input: 'max_area_of_island([[1, 0, 1], [0, 1, 0], [1, 0, 1]])', expected: '1' },
        ] },
      { id: 'ex-provinces', prompt: [{ t: 'p', text: '`M` is an $n × n$ adjacency matrix of an undirected graph (`M[i][j] == 1` iff $i$ and $j$ are joined; `M[i][i] == 1`). Write `find_circle_num(M)`: the number of connected components. What is the cost, and why is it not $O(V + E)$?' }],
        starterCode: `def find_circle_num(M):
    # your code here
    pass`,
        solution: `def find_circle_num(M):
    n = len(M)
    seen = [False] * n
    count = 0
    for s in range(n):
        if seen[s]:
            continue
        count += 1
        seen[s] = True
        stack = [s]
        while stack:
            u = stack.pop()
            for v in range(n):              # a full row: O(n) per vertex
                if M[u][v] and not seen[v]:
                    seen[v] = True
                    stack.append(v)
    return count`,
        tests: [
          { input: 'find_circle_num([[1, 1, 0], [1, 1, 0], [0, 0, 1]])', expected: '2' },
          { input: 'find_circle_num([[1, 0, 0], [0, 1, 0], [0, 0, 1]])', expected: '3' },
          { input: 'find_circle_num([[1]])', expected: '1' },
          { input: 'find_circle_num([[1, 0, 0, 1], [0, 1, 1, 0], [0, 1, 1, 1], [1, 0, 1, 1]])', expected: '1' },
        ] },
    ],
    masteryChallenge: {
      id: 'dfs/edge-classification', title: 'Classify every edge of a large directed graph', level: 'hard', patterns: ['dfs', 'stack'],
      statement: [
        { t: 'p', text: 'A directed graph has vertices $0 … n − 1$; `adj[u]` lists the heads of $u$\'s edges, possibly with repeats and self-loops. Run DFS with roots tried in increasing order and neighbours in list order. Return `kinds`, where `kinds[u][i]` is `"tree"`, `"back"`, `"forward"` or `"cross"` for the edge `u → adj[u][i]`.' },
        { t: 'p', text: 'The graph can be a path of $10⁵$ vertices, so the solution must not recurse.' },
      ],
      examples: [
        { input: '[[1, 2, 3], [3], [3], [0], [2, 5], []]', output: '[["tree", "tree", "forward"], ["tree"], ["cross"], ["back"], ["cross", "tree"], []]', explanation: 'The running example with a … f as 0 … 5.' },
        { input: '[[0, 1, 1], []]', output: '[["back", "tree", "forward"], []]', explanation: 'A self-loop is a back edge; the repeated edge finds 1 already finished.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', 'total edges $≤ 2 × 10⁵$'],
      hints: [
        'Colours and discovery times decide every edge at the moment it is examined.',
        'Simulate the recursion with a stack of (vertex, index of the next neighbour to examine).',
        'Examine one edge per step: classify it; if it is a tree edge, push the child and continue from it; when a vertex has no edges left, colour it black and pop it.',
      ],
      bruteForce: {
        idea: 'Recursive DFS that only records parents and discovery order; then classify each edge by the definitions, walking parent pointers to test ancestry (small graphs only).',
        code: `import sys

def classify_edges(adj):
    n = len(adj)
    sys.setrecursionlimit(max(1000, 2 * n + 100))
    parent, order, tree = [None] * n, [-1] * n, set()
    counter = [0]
    def visit(u):
        order[u] = counter[0]
        counter[0] += 1
        for i, v in enumerate(adj[u]):
            if order[v] == -1:
                parent[v] = u
                tree.add((u, i))
                visit(v)
    for u in range(n):
        if order[u] == -1:
            visit(u)
    def is_ancestor(a, b):          # is a an ancestor of b (or b itself)?
        while b is not None:
            if b == a:
                return True
            b = parent[b]
        return False
    kinds = []
    for u in range(n):
        row = []
        for i, v in enumerate(adj[u]):
            if (u, i) in tree:
                row.append('tree')
            elif is_ancestor(v, u):
                row.append('back')
            elif is_ancestor(u, v):
                row.append('forward')
            else:
                row.append('cross')
        kinds.append(row)
    return kinds`,
        time: '$O(V · E)$', space: '$O(V + E)$',
      },
      optimized: {
        idea: 'Iterative DFS with a stack of (vertex, next index), classifying each edge by colour and discovery time when it is examined.',
        code: `WHITE, GRAY, BLACK = 0, 1, 2

def classify_edges(adj):
    n = len(adj)
    color = [WHITE] * n
    d = [0] * n
    kinds = [[None] * len(adj[u]) for u in range(n)]
    t = 0
    for root in range(n):
        if color[root] != WHITE:
            continue
        t += 1
        d[root] = t
        color[root] = GRAY
        stack = [[root, 0]]                  # vertex, index of its next edge
        while stack:
            top = stack[-1]
            u, i = top
            if i == len(adj[u]):             # all edges examined: finish u
                color[u] = BLACK
                stack.pop()
                continue
            top[1] += 1
            v = adj[u][i]
            if color[v] == WHITE:
                kinds[u][i] = 'tree'
                t += 1
                d[v] = t
                color[v] = GRAY
                stack.append([v, 0])
            elif color[v] == GRAY:
                kinds[u][i] = 'back'
            elif d[u] < d[v]:
                kinds[u][i] = 'forward'
            else:
                kinds[u][i] = 'cross'
    return kinds`,
        time: '$O(V + E)$', space: '$O(V + E)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Same DFS as recursion.** The stack holds exactly the gray vertices, deepest on top, each with the index of the next edge its recursive call would examine. One step examines the top vertex\'s next edge; a white head is discovered and pushed, so its edges are examined before the parent continues, exactly as a recursive call would run. When the index reaches the end, the vertex finishes. So discovery times, colours and the order of examinations are those of the recursive DFS.' },
        { t: 'p', text: '**Classification.** At the moment $u → v$ is examined, $u$ is gray. White $v$: discovered through this edge, a tree edge. Gray $v$: on the stack below or equal to $u$, an ancestor (a self-loop when $v = u$): back. Black $v$ with $d[u] < d[v]$: discovered after $u$ and finished while $u$ was still gray, so nested inside $u$\'s interval, a descendant: forward. Black with $d[v] < d[u]$: $v$ was not gray when $u$ was discovered (it would still be gray), so it had finished: disjoint intervals, cross. This matches the definitions the brute force checks directly (ancestry by walking parents). Each edge is examined once: $O(V + E)$, and the stack is a list, so a $10⁵$-vertex path is fine.' },
      ],
      tests: [
        { input: 'classify_edges([[1, 2, 3], [3], [3], [0], [2, 5], []])', expected: "[['tree', 'tree', 'forward'], ['tree'], ['cross'], ['back'], ['cross', 'tree'], []]" },
        { input: 'classify_edges([[0, 1, 1], []])', expected: "[['back', 'tree', 'forward'], []]" },
        { input: 'classify_edges([[]])', expected: '[[]]' },
        { input: 'classify_edges([[1], [0]])', expected: "[['tree'], ['back']]" },
        { input: 'classify_edges([[], [0], [0, 1]])', expected: "[[], ['cross'], ['cross', 'cross']]" },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**DFS:** mark $u$, then recurse into each unseen neighbour; restart from every unseen vertex to cover the graph. Visits exactly the reachable vertices; $O(V + E)$ with lists, $O(V²)$ with a matrix.',
      '**Recursion limit:** about 1,000 frames (a 998-vertex path from the top level). Raising it helps pure Python recursion on CPython 3.12+, not recursion through C (`functools.cache` stopped at 998); deep inputs need an explicit stack.',
      '**Iterative DFS:** mark-on-push finds the reachable set but in the wrong order (A, B, D, C vs A, B, C, D). Mark-on-pop with reversed pushes gives the recursive preorder; a stack of (vertex, iterator) gives the recursive finish times too.',
      '**Times and colours:** white → gray at $d[u]$, gray → black at $f[u]$; gray vertices = the current path.',
      '**Parenthesis theorem:** intervals are nested (descendant) or disjoint (unrelated). **White-path theorem:** $v$ is a descendant of $u$ iff a white path $u ⇝ v$ exists at $d[u]$.',
      '**Edges:** tree (white), back (gray: closes a cycle), forward (black, later $d$), cross (black, earlier $d$). Undirected graphs: only tree and back.',
      '**Grids:** components, flood fill (beware same colour), search from the border for "reaches the edge"; memoised DFS on increasing moves is DP on a DAG.',
      'Not for shortest paths: DFS finds *a* path.',
    ],
    complexity: [
      { operation: 'DFS, adjacency list', worst: '$O(V + E)$', space: '$O(V)$', why: 'One visit per vertex, one scan per list.' },
      { operation: 'DFS, adjacency matrix', worst: '$O(V²)$', space: '$O(V)$', why: 'A full row per vertex.' },
      { operation: 'DFS, grid', worst: '$O(RC)$', space: '$O(RC)$', why: '4 neighbours per cell.' },
      { operation: 'edge classification', worst: '$O(V + E)$', space: '$O(V + E)$', why: 'One colour test per edge.' },
    ],
    templates: [
      { id: 'tpl-rec', title: 'Recursive DFS over the whole graph', code: `def dfs_all(adj):
    seen, order = set(), []
    def go(u):
        seen.add(u)
        order.append(u)
        for v in adj[u]:
            if v not in seen:
                go(v)
    for u in adj:
        if u not in seen:
            go(u)
    return order` },
      { id: 'tpl-preorder', title: 'Iterative DFS with the recursive preorder', code: `def dfs_preorder(adj, s):
    seen, order, stack = set(), [], [s]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        order.append(u)
        for v in reversed(adj[u]):
            if v not in seen:
                stack.append(v)
    return order` },
      { id: 'tpl-finish', title: 'Iterative DFS with finish order (postorder)', code: `def finish_order(adj):
    seen, post = set(), []
    for root in adj:
        if root in seen:
            continue
        seen.add(root)
        stack = [(root, iter(adj[root]))]
        while stack:
            u, it = stack[-1]
            for v in it:
                if v not in seen:
                    seen.add(v)
                    stack.append((v, iter(adj[v])))
                    break
            else:
                stack.pop()
                post.append(u)          # u finishes
    return post` },
      { id: 'tpl-grid', title: 'Grid components with a stack', code: `def grid_components(grid, is_land):
    R, C = len(grid), len(grid[0])
    seen = [[False] * C for _ in range(R)]
    comps = 0
    for r in range(R):
        for c in range(C):
            if is_land(grid[r][c]) and not seen[r][c]:
                comps += 1
                seen[r][c] = True
                stack = [(r, c)]
                while stack:
                    cr, cc = stack.pop()
                    for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                        if 0 <= nr < R and 0 <= nc < C and is_land(grid[nr][nc]) and not seen[nr][nc]:
                            seen[nr][nc] = True
                            stack.append((nr, nc))
    return comps` },
    ],
  },

  flashcards: [
    { id: 'fc-dfs', front: 'Recursive DFS in one sentence?', back: 'Mark $u$, then recurse into each unseen neighbour; restart from every unseen vertex.' },
    { id: 'fc-cost', front: 'DFS cost per representation?', back: 'Lists $O(V + E)$; matrix $O(V²)$; raw edge list $O(V · E)$; grid $O(RC)$.' },
    { id: 'fc-limit', front: 'Python recursion limit and DFS?', back: '≈ 1,000 frames: a 999-vertex path fails. Use an explicit stack for deep graphs.' },
    { id: 'fc-push', front: 'Why is mark-on-push not DFS order?', back: 'The first discoverer claims a vertex; DFS needs the most recent. A→B, A→C, B→C, B→D gives A B D C instead of A B C D.' },
    { id: 'fc-iter', front: 'Iterative DFS with finish times?', back: 'Stack of (vertex, neighbour iterator); pop when the iterator is exhausted = finish.' },
    { id: 'fc-colors', front: 'White, gray, black?', back: 'Undiscovered; on the current path (call active); finished.' },
    { id: 'fc-paren', front: 'Parenthesis theorem?', back: 'DFS intervals are nested (descendant) or disjoint (unrelated), never partly overlapping.' },
    { id: 'fc-white', front: 'White-path theorem?', back: '$v$ is a descendant of $u$ iff at $d[u]$ there is a path $u ⇝ v$ of white vertices.' },
    { id: 'fc-edges', front: 'Edge kinds by colour of $v$?', back: 'White: tree. Gray: back. Black with $d[u] < d[v]$: forward. Black with $d[v] < d[u]$: cross.' },
    { id: 'fc-undirected', front: 'Edge kinds in undirected DFS?', back: 'Only tree and back.' },
    { id: 'fc-border', front: '"Which cells reach the edge?"', back: 'Search once from the edge cells inward (reverse the moves), not from every cell.' },
    { id: 'fc-cache', front: '`functools.cache` and deep recursion?', back: 'Recursion through its C wrapper stopped at depth 998 even with the limit raised; use a dict memo or iterate.' },
  ],
};
