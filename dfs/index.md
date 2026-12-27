---
title: "Depth-First Search"
description: "DFS in Python, recursive and with a stack, discovery and finish times, edge types and flood fill on grids. With a visualizer. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dfs/
chapter: 52
part: "Graphs"
label: Essential
prerequisites: ["graph-basics","recursion","stacks"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Depth-First Search

Going deep: components, flood fill and edge classification.

Chapter 52 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Write **depth-first search** recursively, prove it visits exactly the reachable vertices in `O(V + E)` with adjacency lists, and use it for components, flood fill and reachability on grids.
- Explain why the obvious iterative version (mark on push) visits vertices in a **different order** from recursion, with a four-vertex counterexample, and write iterative versions that match the recursive preorder and the recursive finish times.
- Record **discovery and finish times**, and prove the **parenthesis theorem** and the **white-path theorem**.
- **Classify edges** as tree, back, forward or cross from colours and times, and prove that an undirected graph has only tree and back edges.
- Handle **Python's recursion limit**: know where it bites (about 1,000 frames), what `sys.setrecursionlimit` does and does not fix, and when to switch to an explicit stack.

**Builds on:**

- [Graphs: Vocabulary and Representations](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md): Vocabulary (path, cycle, component, DAG), adjacency lists, and the reachability loop with a seen set and a stack, marked on push. That loop finds the right **set** of vertices in `O(n + m)`; this chapter is about the **order** in which DFS visits them, which is what times and edge classes depend on. Here `V` and `E` are that chapter's `n` and `m`.
- [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): Base case, recursive case, and the call stack: each call pauses while its callee runs, and work after the recursive call happens on the way back up. CPython's limit is about 1,000 frames and it has no tail-call optimisation.
- [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md): A `list` used as a stack (`append`, `pop()`), and converting recursion to an explicit stack; when work must happen **after** the children (finish times), the stack has to remember where each call was in its loop.

## Introduction

To explore a cave system with a ball of string, walk down one passage as far as it goes, unrolling the string. At a dead end, or at a junction you have already visited, follow the string back to the last junction with an unexplored passage, and take that one. When the string is fully rolled up, you have seen every chamber reachable from the entrance. That is **depth-first search**: go deep first, and back up only when there is nothing new ahead. The string is the stack of the recursion.

BFS answers "how far?". DFS answers questions about **structure**: which vertices are connected, where the cycles are, in what order dependencies can be done, which edges are critical. It gets them from two moments in each vertex's life, when DFS first arrives (**discovery**) and when it leaves for good (**finish**), and from the shape of the tree it builds. This chapter sets up that machinery; the following chapters on cycles, topological sort, strongly connected components and bridges all run on it.

**Predict:** Directed graph: A → B, A → C, B → C, B → D, neighbours in that order. Recursive DFS from A visits A, B, C, D. A loop that pops a vertex, then pushes its unseen neighbours (in reverse) and **marks them when pushed**: in what order does it visit?

**Answer:** A B D C. Popping A pushes C and B and marks both. Popping B finds C already marked and pushes only D, which is popped next: **A, B, D, C**. Marking C early "reserves" it for A, though real DFS reaches it through B first. Listing 2 shows both versions.

## Recursive DFS

`dfs(u)`: mark `u` as seen; then for each neighbour `v` of `u`, if `v` is not seen, call `dfs(v)`. The `seen` set is shared by all calls. To cover a whole graph, call it from every vertex that is still unseen; each such call explores one more piece (in an undirected graph, one **connected component**). The calls made from the outer loop are the **roots**, and the edges `u → v` along which `dfs(v)` was called form the **DFS forest**: each vertex except a root has exactly one parent, the vertex whose call discovered it.

```text
undirected graph, nodes: A, B, D, E, C, F, G, H
A -- B
A -- C
B -- D
C -- D
D -- E
F -- G
highlighted nodes: A
```

The undirected running example. DFS from A with alphabetical neighbour lists visits A, B, D, C, E (listing 1); F, G and H are other components, explored by later roots.

> **DFS visits exactly the reachable vertices, in O(V + E)**
>
> **Only reachable ones:** `dfs(v)` is called only along an edge from a vertex already visited, so by induction every visited vertex is reachable from the root. **All of them:** suppose `x` is reachable but never visited; on a path from the root to `x`, take the first unvisited vertex `w` and its predecessor `p`, which was visited. `dfs(p)` loops over all of `p`'s neighbours, and when it reaches `w`, either `w` is already seen (contradiction) or it calls `dfs(w)` (contradiction). **Cost:** a vertex is marked before its call and never called again, so there is one call per vertex, and each call scans its adjacency list once: `Σ deg(u) = 2E` (undirected) or `E` (directed), plus `O(V)` for the calls: `O(V + E)`. With an adjacency matrix each call scans a row of `V` cells: `O(V²)`. With a bare edge list, finding the neighbours means scanning all `E` edges per call: `O(V · E)` unless you build adjacency lists first.

**Space.** The recursion stack holds the current path from the root: up to `V` frames on a long path. That is the price of recursion in Python (next section), and the difference in memory profile from BFS: BFS holds a whole layer, DFS holds one path.

**DFS does not find shortest paths.** On the triangle S–A, S–B, A–B, DFS from S with neighbours in order A, B reaches B through A: the tree path to B has two edges, though B is a neighbour of S. Use [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) for fewest edges.

## Python's recursion limit

CPython refuses to nest more than `sys.getrecursionlimit()` frames, 1,000 by default, and raises `RecursionError`. A recursive DFS on a path is as deep as the path: called from the top level, it handled a path of 998 vertices and failed at 999 (listing 6 fails at 5,000). A `200 × 200` grid in a snake pattern, or a linked list given as a graph, has a path of 40,000 vertices. Interview inputs of `10⁵` vertices are common.

- **Raising the limit** with `sys.setrecursionlimit(10**6)` makes pure-Python recursion deeper. Since CPython 3.12, Python-to-Python calls no longer use the C stack, and a recursive DFS on a path of `10⁶` vertices ran in 1.43 s (iterative: 0.74 s; on `10⁵`: 0.124 s against 0.070 s). In CPython 3.11 and earlier, the frames do use the C stack and a high limit can **crash the interpreter** (a segmentation fault, not an exception) at depths that depend on the platform; the usual workaround was a thread with a larger stack, `threading.stack_size(…)`.
- **Recursion through C code** still uses the C stack and has its own limit. A function decorated with `functools.cache` recurses through the cache's C wrapper: with the Python limit raised to `10⁶`, a cached recursion still raised `RecursionError` beyond depth 998 on this machine, while the same recursion with a plain `dict` memo reached 200,000.
- **The robust fix** is an explicit stack (listings 2 and 4): the depth then lives in a Python list, limited only by memory. In interviews, say "recursive for clarity; iterative if the depth can exceed about a thousand".

## Iterative DFS, and why the naive version is not DFS

The reachability loop of [Graph Basics](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md) pops a vertex, then pushes and **marks** each unseen neighbour. It finds the right set, but not in depth-first order. Take `A → B`, `A → C`, `B → C`, `B → D`. Recursion visits A, then B, then B's first neighbour C, then D: **A, B, C, D**, with C a child of B. The mark-on-push loop marks both B and C when it expands A; when it expands B, C is already marked, so it pushes only D, and pops D before C: **A, B, D, C**, with C a child of A. The visit order, the tree and therefore the times and edge classes all differ. This is not a rare corner: on 4,000 random graphs with up to 8 vertices, the two orders differed on 610.

```text
directed graph, nodes: A, B, C, D
A -> B
A -> C
B -> C
B -> D
highlighted nodes: C
```

The counterexample. Real DFS reaches C through B (A → C is then a forward edge); mark-on-push assigns C to A because A saw it first.

The fault is the same as in BFS, mirrored: marking a vertex when it is pushed commits to the **first** vertex that saw it, while DFS must let the **most recent** one claim it. Two correct iterative versions:

- **Mark on pop** (listing 2, `dfs_mark_on_pop`): push neighbours unmarked, in reverse so the first neighbour is on top; when a vertex is popped, skip it if it is already marked, otherwise mark and visit it. A vertex pushed by several vertices is claimed by whichever copy surfaces first, which is the one pushed most recently, exactly as recursion would. This reproduces the recursive **preorder**, but it has no "finish" moment and its stack can hold up to `E` entries.
- **A stack of iterators** (listing 4): each stack entry is a vertex together with the iterator over its neighbours, which remembers where that vertex's loop stopped, as a paused recursive call does. Peek at the top, advance its iterator to the next neighbour; if that neighbour is new, push it and continue from it; if the iterator is exhausted, pop the vertex: that is its **finish**. This is the recursion, frame for frame, with `O(V)` stack entries, and it is what algorithms that need finish times or low-links use for large inputs.

For pure reachability, components or flood fill, any order is fine and mark-on-push is the simplest. Use one of the exact versions when order, times or tree edges matter.

## Discovery and finish times: the parenthesis theorem

Keep a clock that ticks at two events: when DFS first enters `u` (`d[u]`, **discovery**) and when `dfs(u)` returns (`f[u]`, **finish**). Colour each vertex **white** (undiscovered), **gray** (discovered, not finished: its call is on the stack) or **black** (finished). With `2V` ticks, times run from 1 to `2V` and `d[u] < f[u]`. The gray vertices are always exactly the current recursion path, from the root to the vertex running now.

```text
directed graph, nodes: a, b, d, c, e, f
a -> b
a -> c
a -> d
b -> d
c -> d
d -> a
e -> c
e -> f
highlighted nodes: a
```

The directed running example (listing 3). Roots in order a … f. Times: a 1/8, b 2/5, d 3/4, c 6/7, e 9/12, f 10/11.

Write "(u" at time `d[u]` and "u)" at time `f[u]`. For the example: (a (b (d d) b) (c c) a) (e (f f) e). The brackets are **properly nested**, like parentheses in an expression. That is the theorem:

> **Parenthesis theorem**
>
> For any two vertices `u` and `v`, exactly one holds: (1) the intervals `[d[u], f[u]]` and `[d[v], f[v]]` are disjoint, and neither is a descendant of the other in the DFS forest; (2) `[d[v], f[v]]` lies inside `[d[u], f[u]]` and `v` is a descendant of `u`; (3) the same with `u` and `v` swapped.
>
> **Proof.** Say `d[u] < d[v]`. If `d[v] < f[u]`, then `v` was discovered while `u` was gray, so while `dfs(u)` was on the stack; `v`'s call sits above `u`'s and must return first: `f[v] < f[u]`, case (2), and `v` is a descendant (the calls between them form a tree path). If `d[v] > f[u]`, the intervals are disjoint, and `v` cannot be a descendant of `u` (descendants are discovered while `u` is gray) nor `u` of `v` (`u` was discovered first): case (1). Intervals can never partly overlap. ∎

> **White-path theorem**
>
> `v` is a descendant of `u` in the DFS forest **iff** at time `d[u]` there is a path from `u` to `v` whose vertices (other than `u`) are all white.
>
> **(⇒)** Every descendant `w` of `u` is discovered inside `u`'s interval, so it is white at `d[u]`; the tree path from `u` to `v` consists of descendants. **(⇐)** Suppose a white path exists but some vertex on it does not become a descendant; let `w` be the first such vertex on the path and `p` its predecessor (`p = u` or a descendant of `u`, so `f[p] ≤ f[u]`). `w` is white at `d[u]`, so `d[w] > d[u]`. Before `p` finishes, it examines the edge `p → w`, so `w` is discovered by then: `d[w] < f[p] ≤ f[u]`. So `d[u] < d[w] < f[u]`, and by the parenthesis theorem `w` is a descendant of `u`: contradiction. ∎ [Cycle Detection](https://sanoy24.github.io/dsa-academy-site/cycle-detection/index.md) uses this to prove that every directed cycle produces a back edge.

## Classifying edges

When DFS examines an edge `u → v`, the colour of `v` at that moment says how the edge relates to the DFS forest:

| kind | test when `u → v` is examined | meaning | in the example |
| --- | --- | --- | --- |
| **tree** | `v` white | `v` is discovered through this edge: it becomes `u`'s child | a→b, b→d, a→c, e→f |
| **back** | `v` gray | `v` is an ancestor of `u` (or `u` itself, a self-loop): the edge closes a cycle | d→a |
| **forward** | `v` black and `d[u] < d[v]` | `v` is a descendant of `u` already finished, reached by another route | a→d |
| **cross** | `v` black and `d[v] < d[u]` | neither is an ancestor of the other: another branch, or an earlier tree | c→d, e→c |

Why the tests are right. Gray vertices are exactly the current path, so a gray `v` is an ancestor of `u`. A black `v` has already finished, so `f[v]` is before the current moment, which lies inside `u`'s interval. If `d[u] < d[v]`, then `d[u] < d[v] < f[v] < f[u]`: nested, so `v` is a descendant. If `d[v] < d[u]`, then `v` was not gray when `u` was discovered (it would still be gray now, being an ancestor), so it had already finished: `f[v] < d[u]`, disjoint intervals, no ancestry. **Cross edges always point backwards in time**, from a later-discovered vertex to an earlier-finished one: an edge into a later, unrelated branch is impossible, because that branch would still be white and the edge would become a tree edge.

> **Undirected graphs have only tree and back edges**
>
> In an undirected graph each edge `{u, v}` is examined from both ends; classify it by the **first** examination. Say `d[u] < d[v]`. When `u` is discovered, `v` is white and adjacent to `u`, so by the white-path theorem `v` becomes a descendant of `u`, and `v` is discovered while `u` is gray. If the edge is first examined from `u`, `v` is still white at that moment (otherwise `v`, discovered earlier inside `u`'s call, would already have examined the edge from its side), so it is a tree edge. If it is first examined from `v`, then `u` is gray: a back edge. It can never be forward or cross. ∎

This is the basis of the next chapters: a directed graph has a cycle iff DFS finds a back edge ([Cycle Detection](https://sanoy24.github.io/dsa-academy-site/cycle-detection/index.md)); reversing the finish order of a DAG gives a topological order ([Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md)); low-link values on tree and back edges find [Bridges and Articulation Points](https://sanoy24.github.io/dsa-academy-site/bridges-articulation/index.md) and [Strongly Connected Components](https://sanoy24.github.io/dsa-academy-site/scc/index.md).

## DFS on grids: flood fill and regions

Counting islands, filling a region with paint, capturing surrounded areas: these are component questions on the grid graph of [Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md), and any traversal order works. DFS is the habit because the recursive version is three lines. The grid conventions from BFS apply: bounds before indexing, a `seen` array (or overwriting cells, if mutating the input is allowed and said out loud).

- **Where to mark:** mark a cell before recursing into it (or when pushing it). Marking after returning lets two neighbours recurse into each other forever.
- **Depth:** a recursive flood fill on an all-land `R × C` grid can nest up to `RC` calls. Listing 5 uses an explicit stack, with mark-on-push, because order does not matter here.
- **Reverse the question.** "Which cells can reach the border?" is answered by searching **from** the border inward (surrounded regions, Pacific–Atlantic): one search per border instead of one per cell.
- **Memoised DFS on a DAG.** If moves only go to strictly larger values, the grid graph has no cycles, and the longest path from each cell can be computed by DFS with a memo: each cell once, `O(RC)` (practice problem 5). That is [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md) in disguise: DFS supplies a valid evaluation order.

## Strengths, weaknesses and uses

- **Use DFS for:** components and flood fill; reachability; anything that needs finish order or ancestry (cycles, topological sort, strongly connected components, bridges and articulation points); exploring all paths or all choices (that is [Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md), DFS on the implicit tree of partial solutions); evaluating a recursion over a DAG with memoisation.
- **Do not use DFS for:** fewest edges (BFS), weighted shortest paths (Dijkstra), or very deep graphs with plain recursion in Python.
- **Real uses:** garbage collectors' mark phase (mark everything reachable from the roots), dependency resolution in build tools and package managers (finish order), maze generation by randomized DFS, solving puzzles by backtracking, static analysis of control-flow graphs (back edges are loops), and web crawling with a depth limit.

| need | version |
| --- | --- |
| reachable set, components, flood fill | any: recursion or mark-on-push stack |
| DFS preorder | recursion, or mark-on-pop stack with reversed neighbours |
| finish times, edge classes, low-links | recursion, or a stack of (vertex, neighbour iterator) |
| depth may exceed ≈ 1,000 | an explicit stack |

## See it

*Interactive figure on the page: Iterative DFS with an explicit stack. Watch for an older copy of a vertex being popped and skipped. Thick edges form the DFS tree.*

```text
undirected graph, nodes: A, B, D, E, C, F, G, H
A -- B
A -- C
B -- D
C -- D
D -- E
F -- G
highlighted nodes: A, B, D, C, E
```

DFS from A visits A, B, D, C, E (highlighted). Tree edges A–B, B–D, D–C, D–E; the edge C–A is a back edge.

```text
stack, bottom to top: [A, B, D, C]
```

The recursion stack when C is being explored: the path A → B → D → C, all gray. C's neighbour A is gray, so C–A is a back edge.

```text
directed graph, nodes: a, b, d, c, e, f
a -> b
a -> c
a -> d
b -> d
c -> d
d -> a
e -> c
e -> f
highlighted nodes: d, a
```

Directed example: d → a is a back edge (a is gray when d examines it), a → d a forward edge, c → d and e → c cross edges.

```text
array: [(a, (b, (d, d), b), (c, c), a), (e, (f, f), e)]
```

Times 1 to 12 as brackets: properly nested, as the parenthesis theorem says. Nested brackets are ancestor and descendant; disjoint ones are unrelated.

## The code

### Listing 1: Recursive DFS and connected components

```python
def dfs(adj, u, seen, order):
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

adj = {'A': ['B', 'C'], 'B': ['A', 'D'], 'C': ['A', 'D'], 'D': ['B', 'C', 'E'],
       'E': ['D'], 'F': ['G'], 'G': ['F'], 'H': []}
order = []
dfs(adj, 'A', set(), order)
print(order)               # ['A', 'B', 'D', 'C', 'E']
print(components(adj))     # [['A', 'B', 'D', 'C', 'E'], ['F', 'G'], ['H']]
```

- Lines 1–3: Mark first, then recurse. Marking before the loop is what stops A → B → A from recursing forever.
- Lines 4–6: Each neighbour is checked once per call; a call happens once per vertex. Total `O(V + E)`.
- Lines 8–15: Restarting from every unseen vertex covers disconnected graphs; in an undirected graph each restart explores exactly one component.
- Lines 20–22: From A: B, then B's neighbour D, then D's first unseen neighbour C (B is seen), back to D, then E.

### Listing 2: Three iterative versions: one is not DFS

```python
def dfs_recursive(adj, s):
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
print(dfs_mark_on_pop(g, 'A'))    # ['A', 'B', 'C', 'D']
```

- Lines 1–10: The reference: recursion, neighbours in list order.
- Lines 12–22: Marking on push commits C to A. When B is expanded, C is already marked, so only D is pushed, and D is popped before C.
- Lines 24–36: Marking on pop lets the most recent pusher win: B pushes C again on top, and that copy is popped first. The stale copy pushed by A is skipped later.
- Lines 39–41: The orders differ only for the version that marks on push.

### Listing 3: Discovery and finish times, and edge classification (recursive)

```python
WHITE, GRAY, BLACK = 0, 1, 2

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

adj = {'a': ['b', 'c', 'd'], 'b': ['d'], 'c': ['d'], 'd': ['a'], 'e': ['c', 'f'], 'f': []}
d, f, kind = dfs_times(adj)
print(d)   # {'a': 1, 'b': 2, 'd': 3, 'c': 6, 'e': 9, 'f': 10}
print(f)   # {'d': 4, 'b': 5, 'c': 7, 'a': 8, 'f': 11, 'e': 12}
print(' '.join(u + v + ':' + k for (u, v), k in kind.items()))
# ab:tree bd:tree da:back ac:tree cd:cross ad:forward ec:cross ef:tree
```

- Lines 9–12: Discovery: tick the clock, record `d[u]`, colour gray. Gray vertices are exactly the calls currently on the stack.
- Lines 13–22: The colour of `v` when the edge is examined decides its kind. A black `v` with a later discovery time is a descendant (nested interval); with an earlier one, unrelated (disjoint interval).
- Lines 23–25: Finish: after every neighbour is done. Work placed here runs in **postorder**, children before parents.
- Lines 27–30: Every white vertex becomes a root in turn. Here a and e are roots.

### Listing 4: The same times with an explicit stack of iterators

```python
WHITE, GRAY, BLACK = 0, 1, 2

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

adj = {'a': ['b', 'c', 'd'], 'b': ['d'], 'c': ['d'], 'd': ['a'], 'e': ['c', 'f'], 'f': []}
print(dfs_times_iterative(adj))
# ({'a': 1, 'b': 2, 'd': 3, 'c': 6, 'e': 9, 'f': 10}, {'d': 4, 'b': 5, 'c': 7, 'a': 8, 'f': 11, 'e': 12})

path = {i: [i + 1] for i in range(10**5)}
path[10**5] = []
d, f = dfs_times_iterative(path)
print(f[0])   # 200002
```

- Line 13: Each entry is a paused "call": the vertex and the iterator over its neighbours. Iterators remember their position, so resuming is free.
- Lines 15–22: Advance the top vertex's iterator. A white neighbour is discovered and pushed, and `break` leaves the loop: the new top is processed next, just as a recursive call would run before the caller continues.
- Lines 23–27: `for … else`: the `else` runs only when the loop ends without `break`, that is when the iterator is exhausted. That is the finish event.
- Lines 34–37: A path of `10⁵ + 1` vertices: far beyond the recursion limit, no problem for a list. Vertex 0 finishes last, at time `2V = 200,002`.

### Listing 5: Regions of a grid with an explicit stack

```python
def region_sizes(grid):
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
                    "##..#"]))   # [3, 3, 1, 2, 1]
```

- Line 4: A separate `seen` array leaves the input unchanged.
- Lines 10–18: Order does not matter for sizes, so marking on push is fine here, and each cell is pushed at most once: `O(RC)` time, stack at most `RC`.

### Listing 6: Where recursion stops, and the stack that does not

```python
import sys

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
print(reach_iterative(path, 0))   # 5000
```

- Lines 3–11: One frame per vertex on the current path: on a path graph the depth is `V`.
- Lines 13–21: The same reachable set with a list as the stack. Mark-on-push is fine here: only the set is wanted.
- Lines 23–30: A path of 5,000 vertices exceeds the default limit of 1,000 frames.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| DFS, adjacency list | `O(V + E)` | `O(V + E)` | `O(V + E)` | `O(V)` | One call (or push) per vertex, each adjacency list scanned once: `Σ deg = 2E` or `E`. The stack holds at most the current path. |
| DFS, adjacency matrix | – | – | `O(V²)` | `O(V)` | Each vertex scans its whole row of `V` cells. |
| DFS, raw edge list | – | – | `O(V · E)` | `O(V)` | Each vertex scans all edges to find its neighbours; build adjacency lists first in `O(V + E)`. |
| DFS, `R × C` grid | – | – | `O(RC)` | `O(RC)` | At most 4 neighbours per cell; recursion depth can reach `RC`. |
| mark-on-pop stack | – | – | `O(V + E)` | `O(E)` | Up to one push per edge; stale copies are skipped in `O(1)`. |
| stack of iterators | – | – | `O(V + E)` | `O(V)` | At most one entry per gray vertex; each neighbour is consumed once from its iterator. |
| times and edge classification | – | – | `O(V + E)` | `O(V + E)` | Constant work per edge for the colour test; `O(E)` to store the labels. |

**Theory against practice.** Recursive and iterative DFS have the same complexity, but recursion has two costs that big-O hides: function calls (on a path of `10⁵` vertices the recursive version took 0.124 s against 0.070 s for the iterative one, with the limit raised) and the recursion limit (998 vertices by default). For anything that could be deep, the iterative versions are the safe default.

## Worked examples

### Recursive DFS and its stack

Run listing 1 from A on the undirected example (A: B, C; B: A, D; C: A, D; D: B, C, E; E: D). Show the recursion stack at each discovery and name the tree edges.

**Step 1.** Call A: discover A. First neighbour B is unseen: call B (tree edge A–B).

```text
stack, bottom to top: [A, B]
```

**Step 2.** In B: A is seen; D is unseen: call D (tree edge B–D).

```text
stack, bottom to top: [A, B, D]
```

**Step 3.** In D: B is seen; C is unseen: call C (tree edge D–C). In C: A and D are both seen; A is still on the stack, so C–A is a **back edge**. C returns.

```text
stack, bottom to top: [A, B, D, C]
```

**Step 4.** Back in D: next neighbour E is unseen: call E (tree edge D–E). E's only neighbour D is seen. E returns, then D, B and A.

```text
stack, bottom to top: [A, B, D, E]
```

**Step 5.** Preorder A, B, D, C, E. Tree edges A–B, B–D, D–C, D–E; one back edge C–A. 5 vertices, 5 edges, tree edges = vertices − 1.

```text
undirected graph, nodes: A, B, D, E, C, F, G, H
A -- B
A -- C
B -- D
C -- D
D -- E
F -- G
highlighted nodes: A, B, D, C, E
```

**Takeaway:** The recursion stack is the current path; every non-tree edge of an undirected DFS goes back to a vertex on that path.

### Why mark-on-push changes the order

Trace `dfs_mark_on_push` and `dfs_mark_on_pop` (listing 2) on A → B, A → C, B → C, B → D.

**Step 1.** Mark on push. Pop A, visit it. Push C and B (reversed), marking both. Stack (top last): C, B.

```text
stack, bottom to top: [C, B]
```

**Step 2.** Pop B, visit it. C is marked: skipped. D is pushed and marked. Stack: C, D. Pop D, then C. Order **A, B, D, C**.

```text
stack, bottom to top: [C, D]
```

**Step 3.** Mark on pop. Pop A, visit. Push C, B unmarked. Stack: C, B. Pop B, visit. Push D, then C on top: stack C, D, C.

```text
stack, bottom to top: [C, D, C]
```

**Step 4.** Pop C (B's copy): visit. Pop D: visit. Pop C (A's copy): already visited, skip. Order **A, B, C, D**, the recursive order.

```text
stack, bottom to top: [C]
```

**Takeaway:** Depth-first order requires the most recent discoverer to win; marking on push lets the first one win.

### Times and edge classes on a directed graph

Run listing 3 on a: b, c, d; b: d; c: d; d: a; e: c, f; f: none. Record times and classify all 8 edges.

**Step 1.** d[a] = 1. a → b: white, tree; d[b] = 2. b → d: white, tree; d[d] = 3.

```text
stack, bottom to top: [a, b, d]
```

**Step 2.** d → a: a is **gray** (on the stack): back edge. d has no more neighbours: f[d] = 4. b is done: f[b] = 5.

```text
stack, bottom to top: [a, b]
```

**Step 3.** a → c: white, tree; d[c] = 6. c → d: d is black and d[d] = 3 < 6: **cross**. f[c] = 7.

```text
stack, bottom to top: [a, c]
```

**Step 4.** a → d: d is black and d[a] = 1 < 3: **forward** (d is a descendant reached through b). f[a] = 8.

```text
stack, bottom to top: [a]
```

**Step 5.** Root e: d[e] = 9. e → c: black, 6 < 9: cross (into an earlier tree). e → f: tree; d[f] = 10, f[f] = 11, f[e] = 12. Brackets: (a (b (d d) b) (c c) a) (e (f f) e).

```text
directed graph, nodes: a, b, d, c, e, f
a -> b
a -> c
a -> d
b -> d
c -> d
d -> a
e -> c
e -> f
highlighted nodes: e, f
```

**Takeaway:** Gray = ancestor (back), black and later-discovered = descendant (forward), black and earlier-discovered = unrelated (cross).

### Surrounded regions: search from the border

Board rows `XXXX`, `XOOX`, `XXOX`, `XOXX`. Capture (turn into X) every O region that does not touch the border (practice problem 3).

**Step 1.** Checking each O region separately for a border cell repeats work. Instead, start DFS from every O **on the border** and mark what it reaches as safe.

```text
X X X X
X O O X
X X O X
X O X X
highlighted (row, column): (3, 1)
```

**Step 2.** The only border O is (3, 1). Its neighbours (2, 1) and (3, 0), (3, 2) are X: the safe set is {(3, 1)}.

**Step 3.** Every O not in the safe set is captured: (1, 1), (1, 2), (2, 2). Result `XXXX`, `XXXX`, `XXXX`, `XOXX`.

```text
X X X X
X X X X
X X X X
X O X X
highlighted (row, column): (3, 1)
```

**Step 4.** Correctness: an O region touches the border iff it contains a border O, iff the search from the border reaches it (the search explores whole components). Cost: each cell is visited at most once overall, `O(RC)`.

**Takeaway:** When the question is "can this reach X?", search backwards from X once instead of forwards from every cell.

## Mistakes and edge cases

### Marking after recursing, or not at all

In an undirected graph, A's neighbour B has A as a neighbour. Without a mark set before the recursive calls, `dfs(A)` calls `dfs(B)` calls `dfs(A)` … until `RecursionError`. Mark on entry.

### "A stack instead of a queue turns BFS into DFS"

Only if you also move the mark to the pop. BFS-style mark-on-push with a stack gives **A, B, D, C** on A → B, A → C, B → C, B → D instead of DFS's A, B, C, D. Harmless for reachability, wrong for times, tree edges and anything built on them.

### Trusting `sys.setrecursionlimit`

It helps only for pure Python recursion and, before CPython 3.12, risks a hard crash. Recursion through C code (`functools.cache`, `sorted` with a recursive key) still stops near 1,000 frames: measured 998 with the limit at `10⁶`. Prefer an explicit stack for deep inputs.

### Flood fill with the same colour

A flood fill that uses "cell has the old colour" as its only visited test loops forever when the new colour equals the old one: painted cells still look unpainted. Return immediately in that case, or keep a separate `seen` set.

### Edges to test

- Disconnected graphs: restart from every unseen vertex.
- Isolated vertices (empty adjacency lists) and vertices that appear only as neighbours: create every vertex up front.
- Self-loops (a back edge to itself) and parallel edges (the second copy is forward in a directed graph).
- A path long enough to exceed the recursion limit.
- Grids of one row or one column; all land; all water.

### Mutating the input without saying so

Overwriting `"1"` with `"0"` to mark visited land is a common island-counting shortcut. It destroys the caller's data. State the choice ("I'll mark in place to save `O(RC)` memory; otherwise a seen array"), and default to not mutating.

## Summary

- **DFS:** mark `u`, then recurse into each unseen neighbour; restart from every unseen vertex to cover the graph. Visits exactly the reachable vertices; `O(V + E)` with lists, `O(V²)` with a matrix.
- **Recursion limit:** about 1,000 frames (a 998-vertex path from the top level). Raising it helps pure Python recursion on CPython 3.12+, not recursion through C (`functools.cache` stopped at 998); deep inputs need an explicit stack.
- **Iterative DFS:** mark-on-push finds the reachable set but in the wrong order (A, B, D, C vs A, B, C, D). Mark-on-pop with reversed pushes gives the recursive preorder; a stack of (vertex, iterator) gives the recursive finish times too.
- **Times and colours:** white → gray at `d[u]`, gray → black at `f[u]`; gray vertices = the current path.
- **Parenthesis theorem:** intervals are nested (descendant) or disjoint (unrelated). **White-path theorem:** `v` is a descendant of `u` iff a white path `u ⇝ v` exists at `d[u]`.
- **Edges:** tree (white), back (gray: closes a cycle), forward (black, later `d`), cross (black, earlier `d`). Undirected graphs: only tree and back.
- **Grids:** components, flood fill (beware same colour), search from the border for "reaches the edge"; memoised DFS on increasing moves is DP on a DAG.
- Not for shortest paths: DFS finds *a* path.

### Templates

#### Recursive DFS over the whole graph

```python
def dfs_all(adj):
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
    return order
```

#### Iterative DFS with the recursive preorder

```python
def dfs_preorder(adj, s):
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
    return order
```

#### Iterative DFS with finish order (postorder)

```python
def finish_order(adj):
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
    return post
```

#### Grid components with a stack

```python
def grid_components(grid, is_land):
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
    return comps
```

## Practice problems

### Flood fill

- Level: beginner
- Patterns: Graph DFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/dfs/#pr-dfs-flood-fill

`image` is a grid of colour numbers. Starting from `(sr, sc)`, recolour that cell and every cell 4-connected to it through cells of the **same original colour** to `color`. Return the new image (do not modify the input).

#### Examples

```text
image = [[1, 1, 1], [1, 1, 0], [1, 0, 1]], sr = 1, sc = 1, color = 2
=> [[2, 2, 2], [2, 2, 0], [2, 0, 1]]

image = [[0, 0, 0], [0, 0, 0]], sr = 0, sc = 0, color = 0
=> [[0, 0, 0], [0, 0, 0]]
```

- The bottom-right 1 touches the region only diagonally.

#### Constraints

- `1 ≤ R, C ≤ 50`
- colours in `[0, 2¹⁶)`

#### Hints

1. The cells to recolour are one connected component of the grid graph restricted to the start's colour.
2. DFS from the start, moving only into cells with the original colour.
3. What happens if `color` equals the original colour and you use "has the original colour" as the visited test?

#### Brute force

Grow the filled set by sweeping the whole grid until no cell is added.

```python
def flood_fill(image, sr, sc, color):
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
    return out
```

Time: `O((RC)²)`. Space: `O(RC)`.

#### Optimized solution

DFS with an explicit stack from the start cell; return a copy unchanged if the colour is the same.

```python
def flood_fill(image, sr, sc, color):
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
    return out
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

The cells to recolour are exactly those reachable from the start through cells of colour `old`: one component, which the stack search finds. Since `old ≠ color`, a cell with colour `old` in `out` has not been reached yet, so recolouring is a correct visited mark and each cell is pushed at most once. If `old == color`, the answer is the input itself; without the early return the mark would never take effect and the loop would never end.

### All paths from source to target in a DAG

- Level: easy
- Patterns: Graph DFS, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/dfs/#pr-dfs-all-paths-dag

A directed acyclic graph has vertices `0 … n − 1`; `graph[i]` lists the vertices `i` points to. Return every path from 0 to `n − 1`, as lists of vertices, in any order.

#### Examples

```text
[[1, 2], [3], [3], []]
=> [[0, 1, 3], [0, 2, 3]]

[[4, 3, 1], [3, 2, 4], [3], [4], []]
=> [[0, 4], [0, 3, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 4]]
```

#### Constraints

- `2 ≤ n ≤ 15`
- the graph is acyclic

#### Hints

1. There can be exponentially many paths, so no algorithm is faster than the output. Aim to spend `O(n)` per path.
2. DFS with the current path: append a vertex before recursing, pop it after (backtracking).
3. No visited set is needed: in a DAG a path can never return to a vertex.

#### Brute force

Breadth-first over partial paths: extend every partial path by every out-edge until it ends at `n − 1`.

```python
from collections import deque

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
    return paths
```

Time: `O(P · n²)` for `P` paths (copies). Space: `O(P · n)` partial paths in the queue.

#### Optimized solution

DFS with one shared path list, appended and popped.

```python
def all_paths_source_target(graph):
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
    return paths
```

Time: `O(P · n)` plus the search. Space: `O(n)` besides the output.

#### Why it works

Every path from 0 starts with 0 and continues with some out-neighbour, so the recursion tree of `go` enumerates every path from 0 exactly once (each tree node is one path prefix). It terminates because the graph is acyclic: prefixes get longer and no vertex can repeat, so they have length at most `n`. `path` always holds the prefix of the current call; appending before and popping after each child call restores it, which is the backtracking invariant. Both versions return the same set of paths.

### Surrounded regions

- Level: medium
- Patterns: Graph DFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/dfs/#pr-dfs-surrounded-regions

A board of `X` and `O` (rows given as strings). Every region of `O` cells (4-connected) that does not contain a border cell is captured: all its cells become `X`. Return the new board as a list of strings.

#### Examples

```text
["XXXX", "XOOX", "XXOX", "XOXX"]
=> ["XXXX", "XXXX", "XXXX", "XOXX"]

["X"]
=> ["X"]
```

#### Constraints

- `1 ≤ R, C ≤ 200`

#### Hints

1. Checking each region for a border cell separately can cost `O((RC)²)` if done per cell.
2. Which O cells survive? Exactly those connected to an O on the border.
3. DFS from every border O, marking safe cells; then capture every unmarked O. Use an explicit stack: a region can have 40,000 cells.

#### Brute force

For every O cell, search its region and capture it if the region has no border cell.

```python
def solve(board):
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
    return [''.join(row) for row in out]
```

Time: `O((RC)²)`. Space: `O(RC)`.

#### Optimized solution

One search from all border O cells marks the survivors; capture the rest.

```python
def solve(board):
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
    return [''.join('O' if safe[r][c] else 'X' for c in range(C)) for r in range(R)]
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

An O cell survives iff its region contains a border cell, iff it is reachable through O cells from some border O. Seeding one search with every border O (a multi-source search; any order works for reachability) marks exactly those cells. Each cell is pushed at most once, so the work is `O(RC)` in total, rather than one search per cell. Every X stays X, and every unmarked O is captured.

### Pacific Atlantic water flow

- Level: medium
- Patterns: Graph DFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/dfs/#pr-dfs-pacific-atlantic

`heights` is an `R × C` grid. The Pacific touches the top and left edges, the Atlantic the bottom and right edges. Water flows from a cell to a 4-neighbour of **equal or lower** height, and from edge cells into the ocean they touch. Return, sorted, every `[r, c]` from which water can reach both oceans.

#### Examples

```text
[[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]]
=> [[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]]

[[1]]
=> [[0, 0]]
```

#### Constraints

- `1 ≤ R, C ≤ 200`
- `0 ≤` heights `≤ 10⁵`

#### Hints

1. Searching downhill from every cell costs `O((RC)²)`.
2. Reverse the flow: which cells can the Pacific "climb" to, moving to neighbours of **greater or equal** height?
3. One reverse search from all Pacific edge cells, one from all Atlantic edge cells; answer = the intersection.

#### Brute force

From each cell, search downhill and check whether both oceans are reached.

```python
def pacific_atlantic(heights):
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
                    if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen \
                            and heights[nr][nc] <= heights[cr][cc]:
                        seen.add((nr, nc))
                        stack.append((nr, nc))
            if pac and atl:
                result.append([r, c])
    return result
```

Time: `O((RC)²)`. Space: `O(RC)`.

#### Optimized solution

Two reverse (uphill) searches seeded from each ocean's edge cells; intersect.

```python
def pacific_atlantic(heights):
    R, C = len(heights), len(heights[0])
    def climb(starts):
        seen = set(starts)
        stack = list(starts)
        while stack:
            r, c = stack.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen \
                        and heights[nr][nc] >= heights[r][c]:     # uphill = water flows back down
                    seen.add((nr, nc))
                    stack.append((nr, nc))
        return seen
    pacific = climb([(0, c) for c in range(C)] + [(r, 0) for r in range(R)])
    atlantic = climb([(R - 1, c) for c in range(C)] + [(r, C - 1) for r in range(R)])
    return sorted([r, c] for r, c in pacific & atlantic)
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

Water from cell `x` reaches the Pacific iff there is a downhill path (each step to a height `≤` the current one) from `x` to a Pacific edge cell. Reversing every step gives an uphill path (each step to a height `≥` the current one) from that edge cell to `x`. So the cells draining to the Pacific are exactly those reachable from the Pacific edge cells in the reversed graph, which one multi-source search finds; likewise for the Atlantic. Each search touches each cell once: `O(RC)` instead of a search per cell. Set membership makes duplicate seeds (the corners) harmless.

### Longest increasing path in a matrix

- Level: hard
- Patterns: Graph DFS, 2D / grid DP, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/dfs/#pr-dfs-longest-increasing-path

Return the number of cells on the longest path in the grid `matrix` that moves up, down, left or right and goes to a **strictly larger** value at every step.

#### Examples

```text
[[9, 9, 4], [6, 6, 8], [2, 1, 1]]
=> 4

[[3, 4, 5], [3, 2, 6], [2, 2, 1]]
=> 4
```

- 1 → 2 → 6 → 9.
- 3 → 4 → 5 → 6.

#### Constraints

- `1 ≤ R, C ≤ 200`
- `0 ≤` values `≤ 2³¹ − 1`

#### Hints

1. Trying every path from every cell is exponential (think of a staircase of values).
2. Moves go to strictly larger values, so no path can return to a cell: the move graph is a DAG, and no visited set is needed.
3. The longest path starting at a cell depends only on the cell. Memoise it: `best(x) = 1 + max(best(y))` over larger neighbours `y`.

#### Brute force

DFS over every increasing path from every cell, without memoisation.

```python
def longest_increasing_path(matrix):
    R, C = len(matrix), len(matrix[0])
    def longest(r, c):
        best = 1
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and matrix[nr][nc] > matrix[r][c]:
                best = max(best, 1 + longest(nr, nc))
        return best
    return max(longest(r, c) for r in range(R) for c in range(C))
```

Time: exponential in the worst case. Space: `O(RC)` recursion.

#### Optimized solution

The same DFS with a memo: each cell's answer is computed once.

```python
import sys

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
    return max(longest(r, c) for r in range(R) for c in range(C))
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

**A DAG.** Every move goes to a strictly larger value, so a path cannot revisit a cell; the moves form a directed acyclic graph, and `longest(r, c)` terminates without a visited set. **Recurrence.** A longest increasing path from `x` is `x` alone or `x` followed by a longest path from some larger neighbour `y`, so `best(x) = 1 + max best(y)` (or 1). The value depends only on `x`, so memoising it is safe, and each cell is computed once with 4 neighbour checks: `O(RC)`.

**Depth.** The recursion can be as deep as the longest path, up to `RC = 40,000`; the limit is raised, which is safe for pure Python recursion in CPython 3.12+ (a `functools.cache` wrapper would still stop near 1,000). A fully iterative alternative processes cells in **decreasing** value order, so every larger neighbour is finished first: that is the reverse topological order the DFS discovers implicitly ([Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md)).

### Number of islands

- Level: interview
- Patterns: Graph DFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/dfs/#pr-dfs-number-of-islands

A grid of `"1"` (land) and `"0"` (water), given as a list of strings. An island is a maximal group of land cells joined up, down, left or right. Return the number of islands. Do not modify the input, and do not rely on recursion (the grid can be `300 × 300`, all land).

#### Examples

```text
["11110", "11010", "11000", "00000"]
=> 1

["11000", "11000", "00100", "00011"]
=> 3
```

#### Constraints

- `1 ≤ R, C ≤ 300`

#### Hints

1. Islands are the connected components of the land cells.
2. Scan the grid; every unseen land cell starts a new island: count it and mark its whole island.
3. Mark with a `seen` array and an explicit stack, so a 90,000-cell island cannot hit the recursion limit.

#### Brute force

Label propagation: give each land cell its own label, then repeatedly lower every label to the smallest among its land neighbours until nothing changes; count the distinct labels.

```python
def num_islands(grid):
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
    return len(set(label.values()))
```

Time: `O((RC)²)`. Space: `O(RC)`.

#### Optimized solution

Scan; at each unseen land cell, count an island and mark it with an iterative DFS.

```python
def num_islands(grid):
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
    return count
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

Each search marks exactly one island (the component of its start, by the reachability proof). The scan starts a search only at an unseen land cell, which by then belongs to no island counted so far, so each island is counted exactly once. Every cell is marked at most once and scans 4 neighbours: `O(RC)`. **Brute force:** after propagation stops, every cell holds the smallest initial label of its island (labels only move along land edges, and a stable labelling is constant on each component), so distinct labels = islands.

**Interview follow-ups.** Mutating the grid saves the `seen` array, but say so. BFS works equally well. For a stream of new land cells, use [Union-Find (Disjoint Set Union)](https://sanoy24.github.io/dsa-academy-site/union-find/index.md).

Next chapter: [Cycle Detection](https://sanoy24.github.io/dsa-academy-site/cycle-detection/index.md)
