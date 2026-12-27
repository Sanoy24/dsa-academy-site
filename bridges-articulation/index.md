---
title: "Bridges and Articulation Points"
description: "Find critical connections with one DFS: discovery times, low-link values, and the bridge and articulation point tests. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/bridges-articulation/
chapter: 62
part: "Graphs"
label: Advanced/Optional
prerequisites: ["dfs"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Bridges and Articulation Points

Low-link values and critical connections.

Chapter 62 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define **bridges** (edges whose removal disconnects something) and **articulation points** (vertices whose removal does), and compute both by remove-and-recount brute force.
- Compute `disc` and **low-link** values in one DFS, and state exactly which edges may lower `low`.
- **Prove** the bridge test `low[v] > disc[u]` and the articulation test `low[v] ≥ disc[u]`, with the **root special case** (at least two DFS children), and show why each detail matters with counterexamples.
- Handle **parallel edges** by skipping the parent **edge id**, not the parent vertex, and avoid the `low[w]`-on-back-edges bug.
- Write the DFS **iteratively** for deep graphs, and build **2-edge-connected components** and the **bridge tree**.
- Split a graph into **biconnected components** with an edge stack [Advanced].

**Builds on:**

- [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md): You need discovery times, the DFS tree, the fact that an undirected DFS produces **only tree edges and back edges** (no cross edges), and the iterative DFS with `(vertex, next neighbour index)` frames. Notation for this chapter: `n = |V|` vertices and `m = |E|` edges (as in graph-basics and chapters 54–56; [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) itself writes V and E). The graph is **undirected** throughout.

## Introduction

A data centre's network has servers and cables. Which single cable, if cut, splits the network? Which single server, if it crashes, does? Those are the **bridges** and the **articulation points**: the single points of failure. Designers add redundancy exactly there, and attackers look for them first.

The obvious check removes each cable (or server) in turn and counts the pieces: one full search per candidate, `O(m(n + m))` for all cables. One DFS does all of it at once. While walking, every vertex learns how high up the DFS tree its subtree can climb through a back edge; a subtree that cannot climb above its parent hangs by a single edge or vertex.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
1 -- 2
2 -- 0
1 -- 3
3 -- 4
4 -- 5
5 -- 3
5 -- 6
highlighted nodes: 1, 3, 5
```

The running example: two triangles joined by the edge 1–3, plus a pendant edge 5–6. Bridges: 1–3 and 5–6. Articulation points (highlighted): 1, 3 and 5.

**Predict:** In the running example, is the edge 3–4 a bridge? Answer yes or no.

**Answer:** no. **No.** 3–4 lies on the cycle 3–4–5–3; after removing it, 3 and 4 are still joined through 5. An edge is a bridge exactly when it lies on **no** cycle.

## Definitions and the brute force

Let `G` be an undirected graph and `c(G)` its number of connected components. An edge `e` is a **bridge** (cut edge) if `c(G − e) > c(G)`. A vertex `v` is an **articulation point** (cut vertex) if removing `v` and its edges leaves more components among the other vertices than `G` had (removing an isolated vertex does not count).

- **An edge is a bridge iff it lies on no cycle.** If `(u, v)` is on a cycle, the rest of the cycle reconnects `u` and `v` after removing it. If it is on no cycle, any other `u`–`v` path plus the edge would form a cycle, so none exists, and `u`, `v` fall apart.
- **Bridges and articulation points are related but different.** An endpoint of a bridge is an articulation point unless it has degree 1 (vertex 6 in the example). But a graph can have articulation points and no bridges: the **bow tie** (two triangles sharing vertex 2) has articulation point 2 and every edge on a cycle.
- **Parallel edges** matter for bridges (two cables between the same servers: cutting one changes nothing) but not for articulation points (removing a vertex removes all its edges).
- In a tree, every edge is a bridge and every vertex of degree `≥ 2` is an articulation point.

```text
undirected graph, nodes: 0, 1, 2, 3, 4
1 -- 0
0 -- 2
2 -- 3
4 -- 2
2 -- 1
3 -- 4
highlighted nodes: 2
```

The bow tie: triangles 0–1–2 and 2–3–4 sharing vertex 2. One articulation point, no bridges.

**Brute force** (listing 1): remove each edge, count components; remove each vertex, count components. `m` searches of `O(n + m)` for bridges, `n` for articulation points. Measured with `n = 1000`, `m = 3000`: brute-force bridges 5.2 s, one DFS 0.0065 s.

## Discovery times and low-link values

Run a DFS and record `disc[u]`, the time `u` is discovered. In an undirected DFS every non-tree edge joins a vertex to one of its **ancestors** (a back edge): there are no cross edges, because when `u` is active, any unvisited neighbour becomes its descendant ([Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md)). This is the structural fact everything else uses: **the only edges leaving the subtree of `v` are the tree edge to `v`'s parent and back edges to proper ancestors of `v`.**

`low[u]` is the smallest discovery time reachable from `u` by going **down** tree edges (any number) and then taking **at most one back edge**. The recurrence, computed when `u` finishes:

```text
low[u] = min( disc[u],  disc[w] for each back edge u–w,  low[v] for each tree child v )
```

The edge by which `u` was entered from its parent is **not** a back edge and must be skipped; skip it by its **edge id**, so that a second, parallel edge to the parent still counts as a back edge (section "pitfalls in the details"). Each vertex and edge is handled a constant number of times: `Θ(n + m)`.

## The bridge test: low[v] > disc[u]

> **Theorem: the tree edge u–v (v a child of u) is a bridge iff low[v] > disc[u]**
>
> **Back edges are never bridges**: a back edge `x`–`w` together with the tree path from `w` down to `x` forms a cycle. So only tree edges need testing.
>
> **If `low[v] ≤ disc[u]`**, some vertex `x` in `v`'s subtree has a back edge to a vertex `w` with `disc[w] ≤ disc[u]`, i.e. `w = u` or a proper ancestor of `u` (back edges go to ancestors; the ancestors of `x` with discovery time at most `disc[u]` are `u` and above). That back edge is not the tree edge `u`–`v` (it was skipped by id), so the cycle `w ⇝ u → v ⇝ x → w` contains `u`–`v`: not a bridge.
>
> **If `low[v] > disc[u]`**, every back edge from `v`'s subtree ends at a vertex discovered after `u`; the only such ancestors of subtree vertices are inside `v`'s subtree itself. So no edge other than `u`–`v` leaves the subtree: removing `u`–`v` separates it from `u`. Bridge. ∎

On the running example (DFS from 0, listing 2): `disc = [0, 1, 2, 3, 4, 5, 6]` and `low = [0, 0, 0, 3, 3, 3, 6]`. Edge 1–3: `low[3] = 3 > disc[1] = 1`, bridge. Edge 5–6: `low[6] = 6 > 5`, bridge. Edge 3–4: `low[4] = 3 ≤ disc[3] = 3`, not a bridge (the back edge 5–3 climbs to 3).

## The articulation test: low[v] ≥ disc[u], and the root

> **Theorem: a non-root vertex u is an articulation point iff some child v has low[v] ≥ disc[u]**
>
> Removing `u` separates `v`'s subtree from `u`'s parent exactly when no edge leads from that subtree to a proper ancestor of `u`. Edges leaving the subtree are `u`–`v` (gone with `u`) and back edges to ancestors of `v`. A back edge to `u` itself is gone too. So the subtree stays attached iff some back edge from it reaches a **proper** ancestor of `u`, i.e. `low[v] < disc[u]`.
>
> **If** some child `v` has `low[v] ≥ disc[u]`, `v`'s subtree is cut off from `u`'s parent (which exists, since `u` is not the root): articulation point. **If** every child has `low[v] < disc[u]`, each child subtree reconnects to a proper ancestor of `u`, and everything outside `u`'s subtree is connected through the tree above `u`: removing `u` disconnects nothing. ∎

**Why ≥ and not >.** A back edge from `v`'s subtree to `u` itself keeps `v` attached when the **edge** `u`–`v` is removed (bridge test, strict), but not when the **vertex** `u` is removed. In the running example, `low[4] = 3 = disc[3]`: 3 is an articulation point (removing it cuts 4, 5, 6 from 0, 1, 2) although 3–4 is not a bridge.

> **The root: an articulation point iff it has at least two DFS children**
>
> The root has no parent, so the test "cut off from the parent" means nothing; and `low[v] ≥ disc[root] = 0` holds for **every** child. Instead: there are no cross edges, so different child subtrees of the root are joined only through the root. Two or more children ⇒ removing the root separates them. One child ⇒ the rest is one subtree, still connected (a tree minus its root with one child is the child's subtree). ∎

> **Applying the non-root test to the root**
>
> Triangle 0–1–2, DFS from 0: 0 has one child (1), and `low[1] = 0 ≥ disc[0] = 0`. The non-root test would call 0 an articulation point, but removing any vertex of a triangle leaves an edge. Conversely, on the path 0–1–2 with the DFS started at 1, the root 1 has two children (0 and 2) and is correctly an articulation point.

## Pitfalls in the details: parallel edges and low[w]

> **Skipping the parent vertex instead of the parent edge**
>
> Edges `[(0, 1), (0, 1), (1, 2)]`: two parallel cables between 0 and 1. The correct answer is one bridge, 1–2. If the DFS skips "the neighbour equal to my parent", vertex 1 ignores **both** edges to 0, so `low[1] = disc[1]` and edge 0–1 is reported as a bridge. Skipping by edge id ignores only the edge actually used; the parallel one is a back edge, `low[1] = 0`, and no false bridge appears. [Cycle Detection](https://sanoy24.github.io/dsa-academy-site/cycle-detection/index.md) met the same issue. (For articulation points the vertex version is harmless, since parallel edges never change them, and 200,000 random multigraphs agreed; use ids anyway.)

> **Using low[w] instead of disc[w] on a back edge**
>
> Some code writes `low[u] = min(low[u], low[w])` for a back edge `u`–`w`. For bridges it gave the right answer on 300,000 random multigraphs we tried, but for articulation points it is wrong. On the bow tie with edges in the order of the figure, DFS from 0 visits 0, 1, 2, 3, 4. Vertex 2 has already lowered `low[2]` to 0 through its back edge to 0 when 4 meets the back edge 4–2. With `low[w]`, `low[4]` becomes 0 instead of 2, so `low[3] = 0 < disc[2] = 2`, and the articulation point 2 is missed (measured: `[]` instead of `[2]`). The value `low[w]` describes paths through **another** block that pass through `w`; using it lets the subtree "climb" through the very vertex being tested.

## Recursion depth and the iterative version

The recursive version (listing 2) recurses once per tree edge. Measured: on a path of 990 vertices it worked, on 1,000 it raised `RecursionError` (CPython's limit is 1,000 frames). Listing 3 is the same algorithm with frames `(vertex, parent edge id, next neighbour index)`. When a frame is exhausted the vertex **finishes**, and the work after the recursive call (fold `low[u]` into the parent, run the two tests for the edge parent–`u`) is done for the new top of the stack. Measured on a random graph with `n = 10⁵`, `m = 3 × 10⁵`: 1.32 s; on a path of `10⁶` vertices (every edge a bridge): 1.92 s.

## 2-edge-connected components and the bridge tree

Delete all bridges. The remaining connected components are the **2-edge-connected components**: inside one, every pair of vertices stays connected after any single edge fails. Contract each component to a node and keep the bridges as edges: the result is the **bridge tree** (a forest if `G` is disconnected).

- **Why it is a tree.** A cycle among the contracted nodes would put its edges, all bridges, on a cycle of `G` (walk inside components between them), but bridges lie on no cycle.
- **Why components are exactly the "survive any one failure" groups.** If `u` and `v` are in one component, they are joined without bridges; removing a non-bridge never disconnects anything, and removing a bridge does not touch their path. If they are in different components, the bridge-tree path between their nodes contains a bridge, and removing it separates them (practice problem 5).
- The bridge tree turns questions about "single points of failure" into tree questions: the mastery challenge counts its leaves to find how many edges make the graph bridgeless.

```text
undirected graph, nodes: A, B, C
A -- B
B -- C
```

The bridge tree of the running example: A = `{0, 1, 2}`, B = `{3, 4, 5}`, C = `{6}`, joined by the bridges 1–3 and 5–6.

## Biconnected components (blocks) with an edge stack

*Advanced/Optional*

A graph is **biconnected** if it is connected, has at least two vertices, and has no articulation point. The **biconnected components** (blocks) are its maximal biconnected subgraphs; they partition the **edges** (not the vertices: an articulation point belongs to several blocks). A bridge with its two endpoints is a block of its own. Two edges are in the same block iff they lie on a common simple cycle.

**Algorithm** (listing 4). Push every edge on a stack when it is first examined (tree edges when descending, back edges from the descendant side). When a child `v` of `u` finishes with `low[v] ≥ disc[u]`, pop edges down to and including `u`–`v`: they form one block. This is exactly the articulation test, applied also at the root, so every block is closed at the vertex that separates it. Running time `Θ(n + m)`. The **block-cut tree** (blocks and articulation points as nodes) is a tree, and is the vertex analogue of the bridge tree.

Uses: biconnectivity checks for network redundancy (no single server failure disconnects), planarity testing and graph drawing work block by block, and "critical edges" in MSTs can be found with bridge searches on weight classes ([Minimum Spanning Trees](https://sanoy24.github.io/dsa-academy-site/mst/index.md)).

## See it

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
1 -- 2
2 -- 0
1 -- 3
3 -- 4
4 -- 5
5 -- 3
5 -- 6
highlighted nodes: 1, 3, 5
```

The running example with its articulation points highlighted.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
1 -- 2
1 -- 3
3 -- 4
4 -- 5
5 -- 6
```

Its DFS tree from 0 (listing 2). Back edges not drawn: 2–0 (low 0 for 2 and 1), 5–3 (low 3 for 5 and 4). `disc = [0, 1, 2, 3, 4, 5, 6]`, `low = [0, 0, 0, 3, 3, 3, 6]`.

```text
undirected graph, nodes: 0, 1, 2, 3, 4
1 -- 0
0 -- 2
2 -- 3
4 -- 2
2 -- 1
3 -- 4
highlighted nodes: 2
```

The bow tie: an articulation point without any bridge, and the counterexample for using `low[w]` on back edges.

```text
undirected graph, nodes: A, B, C
A -- B
B -- C
```

The bridge tree: 2-edge-connected components joined by bridges.

## The code

### Listing 1: Brute force: remove and recount

```python
def components(n, edges, skip_edge=-1, skip_vertex=-1):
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

edges = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]
print(bridges_brute(7, edges))      # [3, 7]
print(aps_brute(7, edges))          # [1, 3, 5]
```

- Lines 1–13: Count components with a small union-find, optionally ignoring one edge or one vertex.
- Lines 15–17: An edge is a bridge if removing it increases the count (in the example, ids 3 and 7: edges 1–3 and 5–6): `m` recounts of `O(n + m)` each (union-find with path halving is near-linear), so `O(m(n + m))` in total: quadratic.
- Lines 19–26: Removing an isolated vertex lowers the count by one without disconnecting anything; the `isolated` correction keeps it from being misjudged.

### Listing 2: Bridges and articulation points in one DFS (recursive)

```python
def bridges_and_aps_recursive(n, edges):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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

print(bridges_and_aps_recursive(7, [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]))   # ([3, 7], [1, 3, 5])
print(bridges_and_aps_recursive(3, [(0, 1), (0, 1), (1, 2)]))   # ([2], [1])
```

- Lines 2–5: Adjacency lists store `(neighbour, edge id)`, so a parallel edge is distinguishable from the one we came by.
- Lines 10–16: Discovery: `low` starts at `disc`. Skipping by id is what makes parallel edges work (the last line's graph).
- Lines 17–24: Tree edge: after the child finishes, fold its low value in, then run both tests on this child: strict for the edge, non-strict for the vertex (and never for the root).
- Lines 25–26: Back edge: `disc[v]`, not `low[v]` (the bow-tie counterexample).
- Lines 27–28: The root is an articulation point iff it has two or more DFS children.
- Lines 30–33: Restart from every undiscovered vertex: each component gets its own root.

### Listing 3: Iterative version (no recursion limit)

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

print(bridges_and_aps(7, [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]))    # ([3, 7], [1, 3, 5])
n = 100_000
path = [(i, i + 1) for i in range(n - 1)]
b, a = bridges_and_aps(n, path)
print(len(b), len(a))                     # 99999 99998
```

- Lines 9–15: Each start vertex is a DFS root; its children are counted separately for the root rule.
- Lines 16–30: Advancing the top frame's index replaces the `for` loop: skip the parent edge by id, descend on a tree edge, or lower `low[u]` with `disc[v]` on a back edge.
- Lines 31–39: Frame exhausted: `u` finishes. Fold `low[u]` into its parent `p` and test the edge `p`–`u` (`pe` is its id) and the vertex `p`, exactly the lines after `dfs(v, i)` in listing 2.
- Lines 40–41: Root rule once the root's DFS is over.
- Lines 45–48: A path of `10⁵` vertices: every edge is a bridge and every inner vertex an articulation point; no recursion involved.

### Listing 4: Biconnected components with an edge stack [Advanced]

```python
def biconnected_components(n, edges):
    """Returns the blocks as sorted lists of edge ids."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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

print(biconnected_components(7, [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]))   # [[7], [4, 5, 6], [3], [0, 1, 2]]
print(biconnected_components(5, [(1, 0), (0, 2), (2, 3), (4, 2), (2, 1), (3, 4)]))   # [[2, 3, 5], [0, 1, 4]]
```

- Lines 16–18: A tree edge goes on the stack before descending; everything pushed during the child's DFS sits above it.
- Lines 19–27: The articulation test, applied at every vertex including the root: the edges above `u`–`v` on the stack, plus `u`–`v`, form one block. At the root it always fires, closing the last block of each child.
- Lines 28–30: Each back edge is seen twice (from both ends); push it only from the descendant side, where `disc[v] < disc[u]`, so it lands in exactly one block.
- Lines 37–38: Bridges (edges 3 and 7) are blocks of one edge; the bow tie splits into its two triangles at vertex 2.

### Listing 5: 2-edge-connected components and the bridge tree

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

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

print(two_edge_components(7, [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]))   # ([0, 0, 0, 1, 1, 1, 2], [(0, 1), (1, 2)])
```

- Lines 46–51: Find the bridges, then build the graph without them.
- Lines 52–63: Plain component labelling on what is left: each label is a 2-edge-connected component.
- Lines 64–65: Each bridge joins two different components; these pairs are the edges of the bridge tree.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| brute-force bridges | `Θ(m(n + m))` | `Θ(m(n + m))` | `O(n + m)` | One connectivity count per removed edge. |
| brute-force articulation points | `Θ(n(n + m))` | `Θ(n(n + m))` | `O(n + m)` | One count per removed vertex. |
| low-link DFS (bridges + articulation points) | `Θ(n + m)` | `Θ(n + m)` | `Θ(n + m)` | Each vertex discovered once; each edge examined twice (once from each end), `O(1)` work each. |
| 2-edge-connected components / bridge tree | – | `Θ(n + m)` | `Θ(n + m)` | One low-link DFS plus one labelling search. |
| biconnected components (edge stack) | – | `Θ(n + m)` | `Θ(n + m)` | Each edge pushed and popped once. |

**Theory against practice.** `n = 1000`, `m = 3000`: brute-force bridges 5.2 s against 0.0065 s for the DFS, a factor of about 800, the order of `m` as predicted. In Python, write the iterative version: the recursive one fails at depth 1,000, which a path-like network reaches easily.

## Worked examples

### disc and low on the running example

Run listing 2 from 0 on the running example (neighbours in edge order). Give `disc`, `low` and both answers.

**Step 1.** Tree path 0 → 1 → 2 (disc 0, 1, 2). At 2: edge 1–2 is the parent edge, skip; edge 2–0 is a back edge: `low[2] = 0`. 2 finishes; at 1: `low[1] = 0`. Test edge 1–2: `low[2] = 0 > 1`? No. Vertex 1 (non-root): `0 ≥ 1`? No.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
1 -- 2
2 -- 0
1 -- 3
3 -- 4
4 -- 5
5 -- 3
5 -- 6
highlighted nodes: 1, 3, 5
```

**Step 2.** 1 continues to 3 (disc 3), then 4 (disc 4), then 5 (disc 5). At 5: back edge 5–3, `low[5] = 3`; 5 → 6 (disc 6), 6 has only its parent edge: `low[6] = 6`. Back at 5: edge 5–6: `6 > 5`, **bridge**; vertex 5: `6 ≥ 5`, **articulation point**.

**Step 3.** 5 finishes with `low[5] = 3`; at 4: `low[4] = 3`, edge 4–5: `3 > 4`? No; vertex 4: `3 ≥ 4`? No. At 3: `low[3] = 3`; edge 3–4: `3 > 3`? No; vertex 3: `3 ≥ 3`, **articulation point**.

**Step 4.** At 1: edge 1–3: `low[3] = 3 > 1`, **bridge**; vertex 1: `3 ≥ 1`, **articulation point**. Root 0 has one child: not an articulation point. Result `([3, 7], [1, 3, 5])`, `low = [0, 0, 0, 3, 3, 3, 6]`.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
1 -- 2
1 -- 3
3 -- 4
4 -- 5
5 -- 6
```

**Takeaway:** Each tree edge is judged once, from the child's low value, right after the child finishes.

### The root needs its own rule

Path 0–1–2 with the DFS started at 1, and triangle 0–1–2 started at 0. Apply both the non-root test and the root rule to the root.

**Step 1.** Path from 1: children 0 and 2 (the DFS reaches 2 only through 1, since there are no cross edges). Two children: **articulation point**. Correct: removing 1 separates 0 from 2.

**Step 2.** Triangle from 0: 0 → 1 → 2, back edge 2–0. The root 0 has **one** child. Non-root test: `low[1] = 0 ≥ disc[0] = 0` would say "articulation point": wrong.

**Step 3.** Root rule: one child, so not an articulation point. Correct: the triangle minus 0 is the edge 1–2.

**Takeaway:** For the root, `low[v] ≥ disc[root]` is always true and therefore meaningless; count its children instead.

### Parallel edges: skip by id, not by vertex

Edges `e0 = (0, 1)`, `e1 = (0, 1)`, `e2 = (1, 2)`. Run the DFS from 0 twice: skipping the parent **vertex**, and skipping the parent **edge id**.

**Step 1.** By vertex: at 1 (entered by e0), both e0 and e1 lead to the parent 0 and are skipped. `low[1] = disc[1] = 1 > disc[0] = 0`: e0 reported as a **bridge**. Wrong: cutting one cable leaves the other.

**Step 2.** By id: at 1, skip e0 only. e1 leads to 0, already discovered: back edge, `low[1] = 0`. Edge e0: `0 > 0`? No. Edge e2: `low[2] = 2 > 1`: bridge.

**Step 3.** Answer: bridges `[2]`, articulation point 1 (child 2 has `low[2] = 2 ≥ 1`). Listing 2 prints `([2], [1])`.

**Takeaway:** The parent edge is one specific edge; any other edge to the parent is a genuine second connection.

### Blocks of the running example with the edge stack

Run listing 4 on the running example and show when each block is closed.

**Step 1.** Push e0 (0–1), e1 (1–2); at 2 push back edge e2 (2–0). 2 finishes with `low[2] = 0`; at 1: `0 ≥ 1`? No block yet.

**Step 2.** Push e3 (1–3), e4 (3–4), e5 (4–5); at 5 push back edge e6 (5–3); push e7 (5–6). 6 finishes: `low[6] = 6 ≥ 5`: pop down to e7: block **[7]** (the bridge).

**Step 3.** 5 finishes (low 3); at 4: `3 ≥ 4`? No. 4 finishes; at 3: `3 ≥ 3`: pop e6, e5, e4: block **[4, 5, 6]** (triangle 3–4–5). 3 finishes; at 1: `3 ≥ 1`: pop e3: block **[3]** (the bridge 1–3).

**Step 4.** 1 finishes (low 0); at the root 0: `0 ≥ 0` always fires: pop e2, e1, e0: block **[0, 1, 2]**. Output `[[7], [4, 5, 6], [3], [0, 1, 2]]`. Vertices 1, 3 and 5 appear in two blocks each: they are the articulation points.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
1 -- 2
2 -- 0
1 -- 3
3 -- 4
4 -- 5
5 -- 3
5 -- 6
highlighted nodes: 1, 3, 5
```

**Takeaway:** Blocks partition the edges; articulation points are exactly the vertices shared by blocks.

## Mistakes and edge cases

### Skipping the parent vertex instead of the parent edge

Breaks bridges on multigraphs: `[(0, 1), (0, 1), (1, 2)]` reports 0–1 as a bridge. Store edge ids in the adjacency lists and skip `i == parent_edge`.

### Using > for articulation points or ≥ for bridges

With `>`, the articulation point 3 of the running example is missed (`low[4] = disc[3] = 3`). With `≥` for bridges, the edge 3–4 is falsely reported. Edge removal keeps `u`, so a back edge to `u` saves the subtree; vertex removal does not.

### Applying the non-root test to the root

`low[v] ≥ disc[root]` always holds, so every root with a child would be flagged; a triangle would get an articulation point. Count the root's DFS children instead.

### `low[w]` on back edges

Misses the bow tie's articulation point (measured `[]` instead of `[2]`). Use `disc[w]` for back edges and `low[v]` only for tree children.

### "Endpoints of bridges are exactly the articulation points"

A degree-1 endpoint is not one (vertex 6), and articulation points exist without bridges (the bow tie).

### Disconnected graphs, isolated vertices, n ≤ 2

- Restart the DFS from every undiscovered vertex; each start is a root with its own root rule.
- An isolated vertex is never an articulation point; a single edge is a bridge, and neither endpoint is an articulation point.
- Self-loops are back edges to the vertex itself (`disc[v] = disc[u]`) and change nothing; it is simplest to drop them on input.

### Recursive DFS on a large network

"Critical connections" inputs reach `10⁵` vertices. The recursive version fails at depth 1,000 (measured); state this and write the iterative version, or say how you would convert it. Then name the tests precisely: `low[v] > disc[u]` for bridges, `low[v] ≥ disc[u]` plus the root rule for articulation points, and the cost `Θ(n + m)`.

## Summary

- **Bridge:** edge whose removal increases the number of components ⇔ on no cycle. **Articulation point:** vertex whose removal does. Different notions (bow tie: an articulation point, no bridges; a degree-1 bridge endpoint is not one).
- **Undirected DFS** has only tree and back edges, so a subtree is left only by its parent edge and back edges to ancestors.
- **low[u]** = min of `disc[u]`, `disc[w]` over back edges `u`–`w`, `low[v]` over tree children. Skip the parent **edge id** (parallel edges); use `disc[w]`, not `low[w]`, on back edges (bow tie).
- **Bridge test:** tree edge `u`–`v` is a bridge iff `low[v] > disc[u]`. Back edges are never bridges.
- **Articulation test:** non-root `u` iff some child has `low[v] ≥ disc[u]` (≥: a back edge to `u` dies with `u`); the **root** iff it has ≥ 2 DFS children.
- **`Θ(n + m)`**, one DFS for both; brute force is `Θ(m(n + m))` (5.2 s vs 0.0065 s at `n = 1000`, `m = 3000`). Write it iteratively: recursion fails at depth 1,000.
- **2-edge-connected components** = components without bridges; contracted, they form the **bridge tree**. Making a connected graph bridgeless needs `⌈L/2⌉` new edges for `L` leaves.
- **Biconnected components** [Advanced]: edge stack, pop a block when `low[v] ≥ disc[u]` (root included); blocks partition edges, articulation points are shared.

### Templates

#### Low-link DFS (recursive core)

```python
def dfs(u, parent_edge):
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
        is_ap[u] = True
```

#### Low-link DFS (iterative)

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]
```

## Practice problems

### Is this edge a bridge?

- Level: beginner
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bridges-articulation/#pr-bridges-articulation-is-bridge

Given an undirected graph on `0 … n − 1` as a list of `edges` (parallel edges allowed) and an index `k`, return whether removing `edges[k]` disconnects its two endpoints.

#### Examples

```text
n = 7, edges = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)], k = 3
=> True

n = 7, edges = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)], k = 4
=> False
```

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `1 ≤ m ≤ 2 × 10⁵`

#### Hints

1. Removing one edge can only separate its own two endpoints.
2. Search from one endpoint without using edge `k`. Do you reach the other?

#### Brute force

Count components with and without the edge.

```python
def is_bridge(n, edges, k):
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

    return count(k) > count(-1)
```

Time: `O(n + m log n)` at worst. Space: `O(n)`.

#### Optimized solution

One search from one endpoint that ignores edge `k` by id.

```python
def is_bridge(n, edges, k):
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
    return a != b
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Why it works

Every component of `G − e` not containing an endpoint of `e = (a, b)` is a component of `G` too, so the count rises iff `a` and `b` end up in different components, i.e. iff `b` is unreachable from `a` without `e`. Removing the edge by **index** keeps a parallel copy, which correctly keeps `a` and `b` connected. A self-loop (`a = b`) is never a bridge.

### Critical connections in a network

- Level: easy
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bridges-articulation/#pr-bridges-articulation-critical-connections

Servers `0 … n − 1` are joined by undirected `connections` (parallel cables possible). Return every connection whose failure disconnects some pair of servers, each as `[min, max]`, sorted.

#### Examples

```text
n = 4, connections = [[0, 1], [1, 2], [2, 0], [1, 3]]
=> [[1, 3]]

n = 2, connections = [[0, 1]]
=> [[0, 1]]
```

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `n − 1 ≤ m ≤ 10⁵`
- the network is connected

#### Hints

1. A connection is critical iff it lies on no cycle.
2. Low-link DFS: a tree edge `u`–`v` is critical iff `low[v] > disc[u]`.
3. Use the iterative version and skip the parent edge by id.

#### Brute force

Remove each connection and test whether its endpoints are still connected.

```python
def critical_connections(n, connections):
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
    return sorted(out)
```

Time: `O(m(n + m))`. Space: `O(n + m)`.

#### Optimized solution

Iterative low-link DFS (listing 3), keep the bridges.

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

def critical_connections(n, connections):
    bridges, _ = bridges_and_aps(n, connections)
    return sorted(sorted(connections[i]) for i in bridges)
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

A critical connection is a bridge by definition. The bridge theorem (section D) shows a tree edge `u`–`v` is a bridge iff no back edge from `v`'s subtree reaches `u` or above, i.e. `low[v] > disc[u]`, and back edges are never bridges. The iterative version performs the same updates in the same order as the recursive one, so it computes the same `low` values without recursion.

### Critical servers (articulation points)

- Level: medium
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bridges-articulation/#pr-bridges-articulation-critical-servers

Same network, now servers fail. Return, in increasing order, every server whose failure (with all its cables) disconnects two of the remaining servers. The network may be disconnected; a server is critical if its failure increases the number of components among the others.

#### Examples

```text
n = 7, edges = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]
=> [1, 3, 5]

n = 5, edges = [(1, 0), (0, 2), (2, 3), (4, 2), (2, 1), (3, 4)]
=> [2]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`

#### Hints

1. For a non-root `u`: does some child subtree have no back edge above `u`?
2. That is `low[v] ≥ disc[u]` (not `>`: a back edge to `u` itself dies with `u`).
3. The root is critical iff it has at least two DFS children.

#### Brute force

Remove each vertex and recount components among the rest.

```python
def critical_servers(n, edges):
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
    return out
```

Time: `O(n(n + m log n))`. Space: `O(n)`.

#### Optimized solution

Iterative low-link DFS; keep the articulation points.

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

def critical_servers(n, edges):
    return bridges_and_aps(n, edges)[1]
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

By the articulation theorem, a non-root `u` disconnects its parent from the subtree of a child `v` iff `low[v] ≥ disc[u]`; if every child climbs strictly above `u`, nothing is disconnected. A root with two or more DFS children separates them (no cross edges), and with one child it separates nothing. Each component has its own root, so the rule is applied per component. An isolated vertex has no children and is never reported, matching the definition.

### Minimum days to disconnect an island

- Level: hard
- Patterns: Graph DFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/bridges-articulation/#pr-bridges-articulation-min-days-disconnect

A grid of 0 (water) and 1 (land). An island is a maximal 4-connected group of land. The grid is **connected** if it has exactly one island. Each day you may turn one land cell into water. Return the minimum number of days to make the grid not connected (zero islands also counts as not connected).

#### Examples

```text
grid = [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]]
=> 2

grid = [[1, 1, 1], [0, 1, 0]]
=> 1

grid = [[1, 0, 1]]
=> 0
```

- The middle top cell is an articulation point.

#### Constraints

- `1 ≤ rows, cols ≤ 30`

#### Hints

1. If the grid is already not connected, the answer is 0.
2. Show that the answer is never more than 2: look at the top-most, then left-most land cell.
3. The answer is 1 exactly when there is a single land cell or some land cell is an articulation point of the land graph.

#### Brute force

Try removing nothing, every single cell, and every pair of cells; count islands each time.

```python
from itertools import combinations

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
    return 3   # never reached (the answer is at most 2)
```

Time: `O((RC)³)`. Space: `O(RC)`.

#### Optimized solution

Count islands; if exactly one, run the articulation-point DFS on the land cells.

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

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
    return 1 if aps else 2
```

Time: `Θ(RC)`. Space: `Θ(RC)`.

#### Why it works

**Answer ≤ 2.** Let `x` be the top-most, then left-most land cell; its up and left neighbours are water, so it has at most two land neighbours (right and down). If the island has at least 4 cells, removing those neighbours leaves `x` alone plus at least one other cell: two islands. With 1 cell, removing it gives zero islands (1 day). With 2 cells, removing both gives zero islands. With 3 cells (a line or an L), the middle cell is an articulation point.

**Answer 1 iff** a single removal disconnects: either the island is one cell (zero islands remain) or some cell's removal splits the remaining land, which is the definition of an articulation point of the land graph (cells as vertices, 4-neighbour adjacency). Otherwise the answer is 2 by the bound. The grid graph has `O(RC)` vertices and edges, so the whole method is linear.

### Largest group that survives any single cable failure

- Level: interview
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bridges-articulation/#pr-bridges-articulation-largest-resilient-group

Servers `0 … n − 1`, undirected cables `edges` (parallel cables allowed). A set of servers is **resilient** if every two of them remain connected after any one cable fails. Return the size of the largest resilient set.

#### Examples

```text
n = 7, edges = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 5), (5, 3), (5, 6)]
=> 3

n = 4, edges = [(0, 1), (1, 2), (2, 3)]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`

#### Hints

1. Which single failures can separate two servers at all?
2. Only bridges. Delete them; what are the pieces?
3. The pieces are the 2-edge-connected components; return the largest.

#### Brute force

Two servers are resilient together iff they are in the same component of `G` and of every `G − e`. Label each vertex by its component in all `m + 1` graphs; equal label tuples form the groups.

```python
def largest_resilient_group(n, edges):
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
    return max(groups.values())
```

Time: `O(m(n + m log n))`. Space: `O(nm)`.

#### Optimized solution

Bridges by the low-link DFS, then the largest component of the graph without bridges.

```python
def bridges_and_aps(n, edges):
    """Iterative. Returns (sorted bridge edge ids, sorted articulation points)."""
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))           # remember the edge id, not just the neighbour
        adj[v].append((u, i))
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
    return sorted(bridges), [v for v in range(n) if is_ap[v]]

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
    return best
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

The relation "connected in `G` and in every `G − e`" is an equivalence (intersection of the "same component" relations of `m + 1` graphs), so resilient sets are subsets of its classes and the answer is the largest class. These classes are the 2-edge-connected components: if `u` and `v` are joined in `G` without bridges, removing a non-bridge disconnects nothing and removing a bridge leaves their path intact; if they are in different components of `G` minus its bridges (but connected in `G`), the bridge-tree path between their pieces contains a bridge, whose removal separates them. Vertices in different components of `G` are never together.

Next chapter: [Advanced Graph Problems](https://sanoy24.github.io/dsa-academy-site/advanced-graphs/index.md)
