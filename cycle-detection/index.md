---
title: "Cycle Detection"
description: "Why directed and undirected graphs need different cycle checks: the parent check, three colours and Kahn’s method. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/cycle-detection/
chapter: 53
part: "Graphs"
label: Essential
prerequisites: ["dfs","bfs"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Cycle Detection

Cycles in undirected and directed graphs, and why they differ.

Chapter 53 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Detect a cycle in an **undirected** graph with DFS or BFS and the **parent check**, prove it correct, and use the count test: a graph is a forest iff `E = V − C`.
- Handle the **multi-edge caveat**: two parallel edges form a cycle of length 2; know when the parent-vertex check still finds it, when it does not (neighbour sets, per-edge decisions), and how skipping the parent **edge id** fixes it.
- Explain, with counterexamples, why a **visited set alone** gives false cycles in directed graphs and why the undirected parent check **misses** directed 2-cycles.
- Detect directed cycles with **three colours** (a back edge to a gray vertex), prove that a directed graph has a cycle iff DFS finds a back edge, recover the cycle itself, and run it iteratively in `O(V + E)`.
- Use the alternatives: **Kahn's in-degree method** (BFS-like), walking **functional graphs** (`x → f(x)`), and know that union-find detects undirected cycles edge by edge.

**Builds on:**

- [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md): Colours white/gray/black (gray = the current recursion path), discovery and finish times, the white-path theorem, edge classes (tree, back, forward, cross), and the fact that an undirected DFS has only tree and back edges. Also the iterative DFS with a stack of (vertex, next neighbour index).
- [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md): BFS with a parent map, and the habit of building adjacency lists with every vertex present. Kahn's method below is a queue loop of the same shape.

## Introduction

A spreadsheet refuses a formula when cell A1 depends on B1, B1 on C1 and C1 on A1: there is no order in which to compute them. A build tool refuses a project whose modules import each other in a circle; a deadlock detector looks for threads each waiting on the next. All of these are the same question: **does this graph contain a cycle?** And if it does, which one, so that someone can break it?

The answer depends on whether edges have directions. In an undirected graph, meeting an already-visited vertex by a new route is enough to prove a cycle. In a directed graph it is not: two arrows into the same vertex make a diamond, not a loop. This chapter proves exactly what to look for in each case, using the DFS machinery of the previous chapter, and shows the tempting shortcuts that fail.

**Predict:** Directed graph: A → B, A → C, C → B. A DFS from A that reports a cycle whenever it meets an already-visited vertex: does it report one, and is there one?

**Answer:** yes, no. It visits A, B, then C, and from C meets B, already visited: it **reports a cycle**, but there is **none**: no path returns from B to A or C. B was finished (black), not on the current path. Directed cycle detection must ask whether the vertex is **on the current path** (gray).

## Undirected graphs: the parent check

A **cycle** in an undirected graph is a closed walk `v₀, v₁, …, vₖ = v₀` with `k ≥ 3` distinct vertices and no edge used twice (in a multigraph, `k = 2` with two different parallel edges also counts, and a self-loop is a cycle of length 1). Walking back along the edge you just came in on does not make a cycle, which is the whole subtlety.

Run DFS (or BFS) and remember each vertex's **parent**. When the search, at `u`, sees a neighbour `v` that is already visited and is **not** `u`'s parent, report a cycle. Every undirected edge is examined from both ends, so the edge to the parent is always seen again from the child, and it must be skipped (listing 1).

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1
1 -- 2
2 -- 0
2 -- 3
highlighted nodes: 0, 1, 2
```

Triangle 0–1–2 with a tail 2–3. DFS from 0: 0, 1, 2; at 2 the neighbour 0 is visited and is not 2's parent (1): cycle 0–1–2.

> **Undirected: a cycle exists iff the search meets a visited non-parent**
>
> **Count first.** In each connected component with `k` vertices, the search tree uses `k − 1` edges (each vertex but the root is discovered along exactly one edge). A connected graph with exactly `k − 1` edges is a tree, which has no cycle; one with more edges has a cycle (add any non-tree edge `{u, v}` to the tree: the tree path from `u` to `v` plus that edge is a cycle). So **a graph has a cycle iff `E > V − C`**, where `C` is the number of components; equivalently, iff some edge is not a tree edge. This holds for multigraphs too.
>
> **The check fires exactly when a non-tree edge exists** (simple graph). If it fires at `u` on neighbour `v`, the edge is not `u`'s tree edge to its parent (that is skipped), and it is not the tree edge that discovers `v` from `u` (then `v` would have been unvisited at that moment, and a simple graph lists the edge only once in `u`'s list): a non-tree edge. Conversely, take a non-tree edge `{u, v}` and let `u` be the end whose neighbours are scanned **later**. When `u` scans, `v` has already been scanned, so it is visited; it is not `u`'s parent, since the edge is not a tree edge. So the check fires (here, or earlier on another edge). ∎

**Cost:** one DFS or BFS, `O(V + E)` with adjacency lists. It can stop at the first cycle. The count test needs the components too, so it costs the same, but it only says *whether*; the search can also say *where* (the tree path plus the closing edge).

## The multi-edge caveat

Two parallel edges between `u` and `v` form a cycle of length 2 in a multigraph. Skipping "the parent" **by vertex** skips both copies at the child: `v` sees `u` twice and ignores it twice. The check still works in plain DFS or BFS, but only because the **parent** examines the second copy and finds `v` already visited (on 20,000 random small multigraphs with self-loops and parallel edges, the vertex check agreed with the count test every time). It breaks in three common situations:

- **Neighbour sets.** Building `adj[u]` as a `set` to remove duplicates deletes the second copy: the 2-cycle disappears (listing 2).
- **Per-edge decisions at the child.** Algorithms that judge each edge from the child's side, like the low-link values in [Bridges and Articulation Points](https://sanoy24.github.io/dsa-academy-site/bridges-articulation/index.md), treat the doubled edge as a single tree edge and wrongly call it a bridge.
- **The opposite intent.** If the input lists the same edge twice but means a simple graph (a duplicated record), the vertex check reports a cycle that is not intended. Deduplicate first, deliberately.

The principled fix is to skip the **edge** you came in on, not the vertex: store `(neighbour, edge_id)` in the adjacency lists and skip only the id you arrived by. Then the second parallel copy is a different edge to a visited vertex: a cycle, found from either side (coding exercise 1). Self-loops need no special case: the vertex is already visited and the loop is not the incoming edge.

## Directed graphs: why visited is not enough

A directed cycle is `v₀ → v₁ → … → vₖ = v₀` with `k ≥ 1` (a self-loop is `k = 1`, and `a → b → a` is a genuine cycle of length 2). Both undirected shortcuts fail:

> **A visited set alone reports false cycles**
>
> A → B, A → C, C → B is acyclic. DFS from A visits B (which finishes), then C, and from C finds B visited. A "visited means cycle" test reports a cycle. B is reachable twice, by two different paths, which is a diamond, not a loop. The same happens when a later DFS root reaches a vertex finished by an earlier root. Measured on random DAGs with 10 vertices: the visited-set test reported a cycle in 1,000 of 1,000 DAGs with 9 edges, 984 with 5 edges and 889 with 3 edges. It is not occasionally wrong; it is almost always wrong.

```text
directed graph, nodes: A, B, C
A -> B
A -> C
C -> B
highlighted nodes: B
```

A DAG in which B is reached twice. Meeting B again from C is a cross edge (B is black), not a cycle.

> **The undirected parent check misses directed 2-cycles**
>
> a → b, b → a. From b, the neighbour a is visited and is b's parent, so the undirected rule skips it and reports no cycle. In a directed graph the edge b → a is a different edge from a → b, and the two form a cycle. Listing 3 runs both wrong tests against the right one.

In DFS terms ([Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md)): meeting a **black** vertex is a forward or cross edge, harmless; meeting a **gray** vertex is a back edge, a cycle. A visited set merges gray and black, so it cannot tell them apart.

## Three colours: cycle iff back edge

DFS with three states per vertex: **white** (unvisited), **gray** (its call is active: it is on the current path), **black** (finished: everything reachable from it has been explored). Report a cycle when an edge `u → v` reaches a **gray** `v` (listing 4). A white `v` is explored; a black `v` is skipped.

> **A directed graph has a cycle iff DFS finds a back edge**
>
> **(⇐)** A back edge `u → v` goes to a gray `v`, an ancestor of `u` in the DFS tree (or `u` itself). The tree path `v ⇝ u` followed by `u → v` is a cycle.
>
> **(⇒)** Let a cycle exist, and let `v` be the first of its vertices that DFS discovers. Let `u` be `v`'s predecessor on the cycle (`u → v`). At time `d[v]` every other cycle vertex is white, so the cycle path from `v` to `u` is a white path, and by the white-path theorem `u` becomes a descendant of `v`. So `u` is explored while `v` is still gray, and when `u` examines `u → v`, `v` is gray: a back edge. ∎

The proof does not depend on where DFS starts or on neighbour order: whichever cycle vertex is found first, the back edge appears. It also shows why black is safe to skip: a black vertex has finished, so everything reachable from it has been explored without finding a path back to anything gray at that time, and it is not on the current path now.

### Recovering the cycle

Keep `parent[v]` for tree edges. At the back edge `u → v`, walk `parent` from `u` up to `v` and reverse: that is the cycle `v → … → u → v`. In the iterative version the stack itself holds the gray path, so the cycle is the stack from `v`'s position to the top (mastery challenge).

```text
directed graph, nodes: a, b, c, d
a -> b
a -> d
b -> c
c -> d
d -> b
highlighted nodes: b, c, d
```

DFS from a: a, b, c, d are gray when d → b is examined; b is gray, so d → b is a back edge, and the cycle is b → c → d → b. The edge a → d, examined later, meets a black d: no cycle.

**Cost:** `O(V + E)` with adjacency lists, `O(V²)` with a matrix (each vertex scans a full row), and the same depth caveat as any DFS: use the iterative form for graphs that can contain paths longer than about 1,000 vertices.

## Kahn's method: peel off vertices with no incoming edges

A vertex with in-degree 0 cannot lie on a cycle (nothing enters it). Remove it and its out-edges, lowering the in-degrees of its successors; repeat with any vertex whose in-degree becomes 0. A queue of in-degree-0 vertices makes this `O(V + E)` (listing 5). **If every vertex gets removed, the graph is acyclic; otherwise the leftover vertices contain a cycle.**

> **Why leftovers mean a cycle**
>
> Acyclic ⇒ all removed: every non-empty DAG has a vertex of in-degree 0 (follow edges backwards from any vertex; without a cycle the walk cannot repeat a vertex, so it stops at a vertex with no incoming edge), and removing vertices keeps the graph acyclic. Conversely, if the loop stops with vertices left, each leftover vertex has in-degree `≥ 1` **from leftover vertices** (removed ones no longer count). Walk backwards from a leftover vertex along incoming edges: it never gets stuck, and among finitely many vertices it must repeat one: a cycle. ∎

The removal order is a topological order, which is the subject of [Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md). For pure detection, three colours and Kahn are equally fast; Kahn needs no recursion and no stack, while DFS can return the cycle itself directly.

## Functional graphs, grids and other forms

- **Functional graphs** (every vertex has at most one out-edge, `x → f(x)`): follow the edges from each unvisited vertex and stamp vertices with the time of the current walk. Reaching a vertex stamped **in this walk** closes a cycle whose length is the difference of times; reaching one stamped in an earlier walk means this walk merges into explored territory. Every vertex is stamped once: `O(n)` (practice problem 5). For a single sequence, Floyd's algorithm in [Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md) finds the cycle in `O(1)` extra memory.
- **Grids:** cells with the same letter, joined to equal 4-neighbours, form an undirected simple graph; use the parent check with the parent cell. A grid graph has no triangles, so every cycle found has length at least 4 (practice problem 4).
- **Trees plus one edge:** a connected graph with `V` edges has exactly one cycle. Repeatedly deleting vertices of degree 1 (an undirected Kahn) leaves exactly the cycle (the interview problem).
- **Edge by edge:** when edges arrive one at a time, an undirected edge closes a cycle iff its endpoints are already connected. [Union-Find (Disjoint Set Union)](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) answers that in near-constant time per edge; rerunning DFS per edge would cost `O(V + E)` each.
- **Weighted cycles:** detecting a **negative** cycle (a cycle whose total weight is below 0) is a shortest-path question, answered by Bellman–Ford ([Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)).

## See it

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1
1 -- 2
2 -- 0
2 -- 3
highlighted nodes: 0, 1, 2
```

Undirected: from 2, the visited neighbour 0 is not 2's parent, so 0–1–2 is a cycle. The edge 2–3 is a tree edge.

```text
directed graph, nodes: A, B, C
A -> B
A -> C
C -> B
highlighted nodes: B
```

Directed and acyclic: B is reached from A and from C. A visited set calls this a cycle; colours see that B is black (finished), so C → B is a cross edge.

```text
stack, bottom to top: [a, b, c, d]
```

The gray path (the DFS stack) when d → b is examined in the directed example. b is on it, so the cycle is the stack from b to the top: b, c, d.

## The code

### Listing 1: Undirected cycle check with the parent

```python
def has_cycle_undirected(adj):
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
print(has_cycle_undirected(tree))                 # False
```

- Lines 4–7: Every component gets its own search: a cycle may live in any of them.
- Lines 11–13: Each undirected edge appears in both lists, so the child always sees its parent again. That one edge is skipped.
- Lines 14–15: Any other visited neighbour means the edge is not a tree edge, and a non-tree edge closes a cycle with the tree path.

### Listing 2: Parallel edges: neighbour sets lose a 2-cycle; edge ids do not

```python
def build(n, edges, as_sets=False):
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
print(has_cycle_edge_id(3, [(0, 1), (1, 2)]))                    # False
```

- Lines 1–6: With sets, the second copy of 0–1 is silently dropped.
- Lines 8–24: The vertex check on lists still finds the 2-cycle, but only from the parent's side: vertex 0 sees 1 a second time. Vertex 1 skips both copies of 0.
- Lines 26–45: Skipping by edge id skips exactly the incoming edge, so any other edge to a visited vertex, parallel or not, is a cycle, whichever end examines it.

### Listing 3: Two wrong directed tests and the right one

```python
def visited_only(adj):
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
# True False True
```

- Lines 1–10: Cannot tell "on my current path" from "finished earlier": the diamond's B is reached twice and called a cycle.
- Lines 12–23: Skipping the parent is right only when each edge is listed in both directions. Here b → a is a separate edge, and skipping it hides the cycle.
- Lines 25–36: Gray is exactly "on the current path". Only an edge back to a gray vertex closes a cycle.

### Listing 4: Three colours that return the cycle

```python
WHITE, GRAY, BLACK = 0, 1, 2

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
print(find_cycle({1: [2], 2: [], 3: [2]}))      # None
```

- Lines 10–14: At the back edge, `v` is an ancestor of `u`: climb parents from `u` until `v`, then reverse to read the cycle forwards.
- Lines 15–19: Tree edges record the parent and recurse; a cycle found deeper is passed straight up.
- Lines 20–21: Finished without finding a gray vertex: black, never looked at again.

### Listing 5: Kahn's method: remove in-degree-0 vertices

```python
from collections import deque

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
print(has_cycle_kahn({'a': ['b', 'd'], 'b': ['c'], 'c': ['d'], 'd': ['b']}))  # True
```

- Lines 4–8: In-degrees in `O(V + E)`; every vertex with nothing entering it can be removed at once.
- Lines 10–16: Each removal lowers its successors' in-degrees; each edge is processed once.
- Lines 17–20: In the second graph, a is removed, then nothing else: b, c, d each still have an incoming edge from the cycle.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| undirected, parent check (DFS or BFS) | `O(1)` (cycle at once) | `O(V + E)` | `O(V + E)` | `O(V)` | One search; each vertex once, each list scanned once; it stops at the first cycle. |
| undirected, count test `E > V − C` | – | – | `O(V + E)` | `O(V)` | Counting components needs one search anyway. |
| directed, three colours | – | – | `O(V + E)` | `O(V)` | Each vertex turns gray and black once; each edge examined once. |
| directed, Kahn | – | – | `O(V + E)` | `O(V)` | In-degrees in one pass; each vertex dequeued once, each edge decremented once. |
| any of them on an adjacency matrix | – | – | `O(V²)` | `O(V)` | Listing neighbours costs a full row. |
| functional graph walk | – | – | `O(n)` | `O(n)` | Every vertex is stamped once; each walk stops at the first stamped vertex. |
| per-edge rerun of DFS | – | – | `O(E · (V + E))` | `O(V + E)` | What union-find avoids when edges arrive one at a time. |

**Theory against practice.** All the correct methods are linear, so the choice is about what else you need: the cycle itself (DFS), an order of the vertices (Kahn), no recursion (Kahn or iterative DFS), or online edge insertions (union-find). The wrong methods are not slower, just wrong: the visited-set test flagged 1,000 of 1,000 random 10-vertex DAGs with 9 edges.

## Worked examples

### Undirected: the triangle with a tail

Run listing 1 on 0: [1, 2], 1: [0, 2], 2: [1, 0, 3], 3: [2].

**Step 1.** Root 0, parent None. Neighbours 1 and 2 are new: mark both, push (1, 0) and (2, 0).

```text
stack, bottom to top: [(1, 0), (2, 0)]
```

**Step 2.** Pop (2, 0). Neighbour 1: visited, and 1 is not 2's parent (0). Cycle found: the edge 2–1 is not a tree edge.

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1
1 -- 2
2 -- 0
2 -- 3
highlighted nodes: 0, 1, 2
```

**Step 3.** The cycle is the tree paths to the two ends plus the edge: 1 was discovered from 0, 2 from 0, so 0–1, 1–2, 2–0.

**Step 4.** Remove the edge 1–2 and the graph is a tree (4 vertices, 3 edges, connected): `E = V − C = 3`, no cycle, and the check never fires.

**Takeaway:** In an undirected graph, any visited neighbour other than the parent proves a cycle.

### Directed: the diamond is not a cycle

Compare a visited set with three colours on A → B, A → C, C → B.

**Step 1.** A gray. A → B: B white, explore; B has no edges, B black.

```text
stack, bottom to top: [A]
```

**Step 2.** A → C: C white, explore; C gray. C → B: B is **black**.

```text
stack, bottom to top: [A, C]
```

**Step 3.** Visited set: B is visited, "cycle". Colours: B is black, finished, not on the path A, C: a cross edge, no cycle.

```text
directed graph, nodes: A, B, C
A -> B
A -> C
C -> B
highlighted nodes: B
```

**Step 4.** C and A finish black. No gray vertex was ever met: acyclic. The theorem says that settles it.

**Takeaway:** Only gray (on the current path) means a cycle; black means "reached before by another route".

### Directed: finding and extracting a cycle

Run listing 4 on a: [b, d], b: [c], c: [d], d: [b].

**Step 1.** a gray; a → b tree (parent[b] = a); b gray; b → c tree; c gray; c → d tree; d gray.

```text
stack, bottom to top: [a, b, c, d]
```

**Step 2.** d → b: b is **gray**: a back edge. Climb parents from d: d, c, b. Reverse: **[b, c, d]**, and d → b closes it.

```text
directed graph, nodes: a, b, c, d
a -> b
a -> d
b -> c
c -> d
d -> b
highlighted nodes: b, c, d
```

**Step 3.** Had DFS started at c instead, the first cycle vertex found would be c, and the back edge b → c: the white-path theorem guarantees some back edge whichever vertex is found first.

**Step 4.** Kahn on the same graph: in-degrees a 0, b 2, c 1, d 2. Remove a: b 1, d 1. Queue empty with 3 vertices left: a cycle, consistent.

**Takeaway:** The back edge plus the parent chain is the cycle; the stack at that moment holds it.

### Longest cycle in a functional graph

`edges = [3, 3, 4, 2, 3]` (vertex `i` points to `edges[i]`). Find the longest cycle with time stamps (practice problem 5).

**Step 1.** Walk from 0: stamp 0 at time 1, 3 at 2, 2 at 3, 4 at 4; next is 3, already stamped at 2, and 2 is within this walk (stamps `≥ 1`): a cycle of length `5 − 2 = 3`: 3 → 2 → 4 → 3.

**Step 2.** Walk from 1: stamp 1 at 5; next is 3, stamped at 2, which is **before** this walk started (5): it merges into explored territory, no new cycle.

**Step 3.** Vertices 2, 3, 4 are stamped; nothing else to start from. Answer **3**. Each vertex was stamped once: `O(n)`, against `O(n²)` for walking `n` steps from every vertex.

**Takeaway:** Stamp with a global clock; a repeat inside the current walk is a cycle, a repeat from an earlier walk is not.

## Mistakes and edge cases

### Using "already visited" as the directed test

The diamond A → B, A → C, C → B is acyclic and fails it. Use three colours (gray = on the path) or Kahn.

### Using the undirected parent rule on directed graphs

a → b → a is a cycle, and skipping the parent hides it. Directed edges are never "the same edge back".

### Forgetting to blacken (or unmark) on the way out

A "path" set that is never cleared after a call returns turns into a visited set, and the diamond again looks cyclic. Either colour black at finish or remove the vertex from the on-path set when its call returns.

### Parallel edges and self-loops

Decide what they mean before coding. A self-loop is a cycle (length 1); two parallel undirected edges are a cycle (length 2) in a multigraph, but a duplicated record in a simple-graph problem. Neighbour sets delete parallel edges; edge ids keep them.

### Edges to test

- Empty graph and a single vertex (no cycle).
- A cycle in a component other than the first (search from every root).
- Directed: a DAG with many shared descendants (diamonds); a cycle reachable only from a later root.
- A very long path or cycle (`10⁵` vertices): recursion depth.

### Not stating the graph's kind

Say first whether the graph is directed, whether parallel edges or self-loops can occur, and whether you must return the cycle or only report one. "Prerequisites" problems are directed; "connections", "roads" and "friendships" are usually undirected. The algorithm follows from those three answers.

## Summary

- **Undirected:** search with parents; a visited neighbour that is not the parent closes a cycle. Equivalent count test: cycle iff `E > V − C`. `O(V + E)`.
- **Multi-edges:** two parallel edges are a 2-cycle. The vertex-parent check finds it only from the parent's side; neighbour sets lose it; skip the incoming **edge id** to be safe. Self-loops are cycles.
- **Directed, wrong:** a visited set flags diamonds (1,000 of 1,000 random 10-vertex DAGs with 9 edges); the undirected parent rule misses a → b → a.
- **Directed, right:** three colours; a cycle iff an edge reaches a **gray** vertex (back edge). Proof: the first-discovered cycle vertex plus the white-path theorem.
- **The cycle itself:** parent chain from `u` up to `v` at the back edge, or the stack slice from `v` to the top in the iterative version.
- **Kahn:** remove in-degree-0 vertices with a queue; leftovers ⇔ a cycle; the removal order is a topological order.
- **Special forms:** functional graphs by time stamps in `O(n)`; grids by parent cell; tree + one edge by peeling leaves; online undirected edges by union-find.

### Templates

#### Undirected cycle (edge ids)

```python
def has_cycle_undirected(n, edges):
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
    return False
```

#### Directed cycle (iterative three colours)

```python
def has_cycle_directed(adj):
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
    return False
```

#### Kahn's in-degree test

```python
from collections import deque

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
    return removed == n
```

## Practice problems

### Does an undirected graph have a cycle?

- Level: beginner
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/cycle-detection/#pr-cycle-detection-undirected-has-cycle

An undirected **simple** graph (no self-loops, no parallel edges) has vertices `0 … n − 1` and edge list `edges`. Return `True` if it contains a cycle.

#### Examples

```text
n = 4, edges = [[0, 1], [1, 2], [2, 0], [2, 3]]
=> True

n = 4, edges = [[0, 1], [1, 2], [1, 3]]
=> False
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ len(edges) ≤ 10⁵`

#### Hints

1. An edge lies on a cycle iff its endpoints are still connected after removing it.
2. Faster: one search with parents. A visited neighbour that is not the parent closes a cycle.
3. Use an explicit stack, and search from every unvisited vertex.

#### Brute force

For each edge, remove it and test whether its endpoints are still connected.

```python
def has_cycle(n, edges):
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
    return False
```

Time: `O(E · (V + E))`. Space: `O(V + E)`.

#### Optimized solution

One search per component with parent tracking.

```python
def has_cycle(n, edges):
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
    return False
```

Time: `O(V + E)`. Space: `O(V + E)`.

#### Why it works

**Brute force:** an edge `{a, b}` is on a cycle iff another path joins `a` and `b`, iff they stay connected without it; a graph has a cycle iff some edge is on one. **Search:** in a simple graph the check fires exactly on non-tree edges (section D), and a non-tree edge exists iff `E > V − C`, iff there is a cycle.

### Course schedule: can every course be taken?

- Level: easy
- Patterns: Graph DFS, Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/cycle-detection/#pr-cycle-detection-course-schedule

There are `num_courses` courses `0 … n − 1`. `prerequisites[i] = [a, b]` means `b` must be taken before `a`. Return `True` if all courses can be finished.

#### Examples

```text
num_courses = 2, prerequisites = [[1, 0]]
=> True

num_courses = 2, prerequisites = [[1, 0], [0, 1]]
=> False
```

- Each requires the other.

#### Constraints

- `1 ≤ n ≤ 2000`
- `0 ≤ len(prerequisites) ≤ 5000`
- pairs are distinct

#### Hints

1. Draw an edge `b → a` for each prerequisite. When is no order possible?
2. Exactly when the directed graph has a cycle. A visited set is not enough: use colours.
3. Iterate to avoid the recursion limit: a stack of [vertex, next neighbour index], gray while on the stack.

#### Brute force

A vertex lies on a cycle iff it can reach itself: search from each vertex's successors.

```python
def can_finish(num_courses, prerequisites):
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
    return True
```

Time: `O(V · (V + E))`. Space: `O(V + E)`.

#### Optimized solution

Iterative three-colour DFS; a gray neighbour is a cycle.

```python
def can_finish(num_courses, prerequisites):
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
    return True
```

Time: `O(V + E)`. Space: `O(V + E)`.

#### Why it works

An order taking every course after its prerequisites exists iff the graph is acyclic: a cycle forces each of its courses to come before itself, and an acyclic graph has a topological order (Kahn's argument). The stack simulates the recursive DFS, holding exactly the gray vertices, so a gray neighbour is a back edge, and by the theorem a back edge exists iff there is a cycle.

### Find eventual safe states

- Level: medium
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/cycle-detection/#pr-cycle-detection-eventual-safe-states

`graph[i]` lists the out-neighbours of vertex `i` in a directed graph. A vertex is **safe** if every path starting from it ends at a vertex with no out-edges, that is, if no cycle is reachable from it. Return all safe vertices in increasing order.

#### Examples

```text
[[1, 2], [2, 3], [5], [0], [5], [], []]
=> [2, 4, 5, 6]

[[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []]
=> [4]
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- total edges `≤ 4 × 10⁴`

#### Hints

1. A vertex is unsafe iff it can reach a vertex that lies on a cycle (or lies on one itself).
2. Three colours again: a vertex that finishes black never reached a gray vertex, so it is safe.
3. If DFS from `u` meets a gray vertex, leave `u` gray for good: gray then means "unsafe", and later searches that reach it stop immediately.

#### Brute force

Find the vertices that can reach themselves; a vertex is unsafe iff it reaches one of them.

```python
def eventual_safe_nodes(graph):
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
    return [u for u in range(n) if not (reach([u]) & on_cycle)]
```

Time: `O(V · (V + E))`. Space: `O(V + E)`.

#### Optimized solution

Three-colour DFS; vertices left gray are unsafe, black ones safe.

```python
import sys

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
    return [u for u in range(n) if safe(u)]
```

Time: `O(V + E)`. Space: `O(V)`.

#### Why it works

**Black means safe.** By induction on finish order: `u` turns black only after `safe(v)` returned `True` for every out-neighbour, so every path from `u` continues into safe vertices and must end. **Gray at the end means unsafe.** `safe(u)` returns `False` either on meeting a gray vertex currently on the path (a back edge: a cycle through it, reachable from `u`) or on meeting a vertex already proved unsafe; every vertex on the current path can reach that point, so all of them return `False` and stay gray. Each vertex leaves white once and scans its edges at most once: `O(V + E)`. The recursion is pure Python with a raised limit (see [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) on CPython 3.12+); the iterative stack of the previous problem works as well.

### Detect cycles in a grid of letters

- Level: medium
- Patterns: Graph DFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/cycle-detection/#pr-cycle-detection-grid-cycle

A grid of lowercase letters (rows as strings). A cycle is a path of length at least 4 that starts and ends at the same cell, moves up, down, left or right between cells with the **same letter**, and never steps straight back along the move it just made. Return `True` if any cycle exists.

#### Examples

```text
["aaaa", "abba", "abba", "aaaa"]
=> True

["abb", "bzb", "bba"]
=> False
```

#### Constraints

- `1 ≤ R, C ≤ 500`

#### Hints

1. Cells are vertices; equal-letter neighbours are joined. "Never step back" means: a cycle in an undirected simple graph.
2. A grid graph has no triangles, so any cycle has length at least 4: the length condition is automatic.
3. Parent check with the parent cell, searching from every unvisited cell with an explicit stack.

#### Brute force

For every equal-letter edge, remove it and test whether its two cells are still connected.

```python
def contains_cycle(grid):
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
                if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == grid[r][c] \
                        and nxt not in seen and {(r, c), nxt} != {a, b}:
                    seen.add(nxt)
                    stack.append(nxt)
        if b in seen:
            return True
    return False
```

Time: `O((RC)²)`. Space: `O(RC)`.

#### Optimized solution

Undirected parent check over equal-letter cells.

```python
def contains_cycle(grid):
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
    return False
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

The equal-letter grid graph is undirected and simple (two cells share at most one side), so the parent check fires iff some component has a non-tree edge, iff a cycle exists (section D). A cycle in a grid graph alternates row and column steps and cannot have length 3 (that would need an odd closed walk in a bipartite graph: colour cells by `(r + c) mod 2`), so every cycle has length `≥ 4`, as required. Each cell is pushed once: `O(RC)`.

### Longest cycle in a functional graph

- Level: hard
- Patterns: Graph DFS, Fast & slow pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/cycle-detection/#pr-cycle-detection-longest-cycle

Vertex `i` has at most one out-edge, to `edges[i]` (or none if `edges[i] == -1`). Return the length of the longest cycle, or `−1` if there is none.

#### Examples

```text
[3, 3, 4, 2, 3]
=> 3

[2, -1, 3, 1]
=> -1
```

- 2 → 4 → 3 → 2.

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `edges[i]` is `−1` or in `[0, n)`, and `edges[i] != i`

#### Hints

1. From each vertex there is only one way to walk. A vertex is on a cycle iff walking from it returns to it.
2. Walking `n` steps from every vertex is `O(n²)`. Never walk through a vertex twice.
3. Stamp each vertex with a global clock when first reached. A walk that hits a vertex stamped since the walk began has closed a cycle of length (now − stamp).

#### Brute force

From each vertex walk up to `n` steps; if it returns to itself, that is its cycle's length.

```python
def longest_cycle(edges):
    n = len(edges)
    best = -1
    for s in range(n):
        u, steps = edges[s], 1
        while u != -1 and u != s and steps <= n:
            u = edges[u]
            steps += 1
        if u == s:
            best = max(best, steps)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

One walk from each unstamped vertex with global time stamps.

```python
def longest_cycle(edges):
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
    return best
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Brute force:** a walk from `s` is a rho shape ([Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md)); `s` is on a cycle iff it returns to `s`, and then within at most `n` steps. Every cycle contains some `s`, so the maximum over `s` is the longest cycle. **Stamps:** a walk stops at `−1` or at the first stamped vertex `u`. If `u` was stamped in this walk, the walk has gone around from `u` back to `u`, which visited `t − stamp[u]` distinct vertices: a cycle of that length. If `u` was stamped by an earlier walk, everything ahead of it was explored then, and any cycle there was already counted. Every cycle is counted exactly once, by the first walk to enter it. Each vertex is stamped once: `O(n)`.

### Redundant connection

- Level: interview
- Patterns: Graph DFS, Union-Find
- On the page: https://sanoy24.github.io/dsa-academy-site/cycle-detection/#pr-cycle-detection-redundant-connection

A tree on vertices `1 … n` had one extra edge added, giving the `n` edges in `edges`. Return an edge whose removal leaves a tree; if several qualify, return the one that occurs **last** in `edges`.

#### Examples

```text
[[1, 2], [1, 3], [2, 3]]
=> [2, 3]

[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]
=> [1, 4]
```

#### Constraints

- `3 ≤ n ≤ 1000`
- no repeated edges; the graph is connected

#### Hints

1. A connected graph with `n` vertices and `n` edges has exactly one cycle. Which edges can be removed to leave a tree?
2. Exactly the edges of that cycle. Find the cycle, then pick its edge that appears last in the input.
3. Find the cycle by repeatedly deleting vertices of degree 1: what is left is the cycle.

#### Brute force

From the last edge backwards, remove it and check whether the rest is connected (then it is a tree).

```python
def find_redundant_connection(edges):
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
            return edges[skip]
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Peel degree-1 vertices; the survivors are the cycle; return the last edge inside it.

```python
from collections import deque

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
            return [a, b]
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Which edges qualify.** The graph is connected with `n` edges on `n` vertices, one more than a tree, so it has exactly one cycle (a second cycle would need a second extra edge). Removing an edge leaves `n − 1` edges; the result is a tree iff it is still connected, iff the edge was on the cycle. **Peeling.** A vertex of degree 1 is on no cycle; removing it keeps the rest connected with one cycle. When no degree-1 vertex remains, every survivor has degree `≥ 2`, and a connected graph with as many edges as vertices and all degrees `≥ 2` is exactly a cycle (degree sum `2E = 2V` forces all degrees to be 2). An edge with both ends on the cycle is a cycle edge: any other such edge would be a chord, closing a second cycle. Scanning from the end returns the last one. Union-find gives a shorter solution, returning the first edge whose endpoints are already connected ([Union-Find (Disjoint Set Union)](https://sanoy24.github.io/dsa-academy-site/union-find/index.md)).

Next chapter: [Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md)
