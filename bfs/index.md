---
title: "Breadth-First Search"
description: "How BFS works and why it finds shortest paths in unweighted graphs and grids. With Python code and a visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/bfs/
chapter: 51
part: "Graphs"
label: Essential
prerequisites: ["graph-basics","queues-and-deques"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Breadth-First Search

Level by level: shortest paths in unweighted graphs and grids.

Chapter 51 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Run **breadth-first search** from a source with a FIFO queue, a `dist` map and a `parent` map, and reconstruct a shortest path by walking parents back from the target.
- Prove that BFS computes **shortest distances in unweighted graphs**: vertices leave the queue in non-decreasing distance (the **layer invariant**), and the first discovery of a vertex is along a fewest-edges path.
- Explain why a vertex must be marked **when it is enqueued**, not when it is dequeued, with a counterexample that gives a wrong distance (a triangle) and one that pushes `2^(k+1) − 1` entries instead of `2k + 1`.
- Justify `O(V + E)` with an adjacency list, `O(V²)` with an adjacency matrix and `O(V · E)` when scanning an edge list, and run BFS on **implicit graphs**: grids and state graphs whose vertices are generated on the fly.
- Use **multi-source BFS** (distance to the nearest of several sources, proved through a virtual super-source) and **0-1 BFS** with a deque for edge weights 0 and 1 [Advanced]; recognise when BFS is the wrong tool (other weights).

**Builds on:**

- [Graphs: Vocabulary and Representations](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md): The vocabulary (vertex, edge, neighbour, degree, path, directed or undirected, connected component) and the three representations: adjacency list, adjacency matrix, edge list. This chapter uses an adjacency list as a `dict` (or a list of lists) from each vertex to its neighbours, and treats a grid as a graph whose neighbours come from a direction list. It writes `V` and `E` for the numbers of vertices and edges (that chapter's `n` and `m`), as is usual in complexity bounds such as `O(V + E)`.
- [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md): `collections.deque` with `append` and `popleft` (both `O(1)`), why `list.pop(0)` is `O(n)`, and the lemma proved there: in the BFS loop the queue holds discovery distances that are non-decreasing front to back and differ by at most 1. This chapter builds the full shortest-path proof on it.

## Introduction

Drop a stone in a pond. The ripple reaches everything one ring out, then everything two rings out, and so on: nothing at distance 3 gets wet before everything at distance 2 has. **Breadth-first search** explores a graph the same way. From a start vertex it visits all neighbours, then all neighbours of neighbours, ring by ring. Because the rings go out in order, the first time BFS reaches a vertex, it has reached it by a path with the fewest possible edges.

That one property makes BFS the standard tool for "fewest steps": the fewest moves in a maze, the fewest word changes from *cold* to *warm*, the fewest friends-of-friends between two people, the fewest turns of a puzzle. The machinery is a FIFO queue and a rule about when to mark a vertex as seen. Getting that rule wrong still produces plausible output, which is why this chapter proves the rule and shows the counterexamples.

**Predict:** A triangle: S is joined to A and B, and A is joined to B. BFS from S. What is the distance to B, in edges?

**Answer:** 1. B is a neighbour of S, so its distance is **1**. A BFS that marks vertices only when they leave the queue reaches B again from A before B leaves the queue, and overwrites its distance with 2 (listing 3 prints exactly that). Marking on enqueue is what prevents it.

## The algorithm: a queue, a distance map, a parent map

BFS from a source `s` keeps three things. `dist[v]` is the number of edges on the path BFS found to `v`; a vertex is in `dist` exactly when it has been **discovered**. `parent[v]` is the vertex it was discovered from, so the parents form a tree rooted at `s`, the **BFS tree**. The **queue** holds discovered vertices whose neighbours have not been examined yet: the frontier.

1. Put `s` in `dist` with distance 0 and in the queue.
2. While the queue is not empty, take the vertex `u` at the front.
3. For each neighbour `v` of `u` that is not yet discovered: set `dist[v] = dist[u] + 1`, `parent[v] = u`, and append `v` at the back.

Every vertex is discovered at most once, so it enters the queue at most once and leaves it at most once. When BFS stops, `dist` holds exactly the vertices **reachable** from `s` (a vertex is discovered only through an edge from a discovered vertex, and every vertex on a path from `s` gets discovered in turn). Vertices in other components never appear: BFS from one source explores one component (for undirected graphs) or the set reachable from it (for directed ones).

**Reconstructing a path.** `dist[t]` gives the length; the path itself comes from walking `parent` from `t` back to `s` and reversing (listing 1). Storing one parent per vertex costs `O(V)`, while storing a whole path per vertex would cost `O(V²)` in the worst case. Any shortest path can be returned this way; which one depends on the order of the neighbour lists.

```text
undirected graph, nodes: S, A, C, E, F, D, B
S -- A
S -- B
A -- C
B -- C
B -- D
C -- E
D -- E
E -- F
highlighted nodes: S
```

The running example. From S: A and B are at distance 1, C and D at 2, E at 3, F at 4. The path S, A, C, E, F has 4 edges, and so does S, B, D, E, F.

**Layers.** Write `Lₖ` for the set of vertices at distance exactly `k` from `s`. Then `L₀ = {s}` and `Lₖ₊₁` is the set of neighbours of `Lₖ` that are in no earlier layer: to be at distance `k + 1` a vertex needs a neighbour at distance `k`, and it must not be closer. BFS computes the layers one after another, and listing 2 builds them explicitly as lists. On the running example: `L₀ = {S}`, `L₁ = {A, B}`, `L₂ = {C, D}`, `L₃ = {E}`, `L₄ = {F}`.

## Why BFS finds shortest paths: the layer invariant

Let `δ(v)` be the true distance: the fewest edges on any path from `s` to `v` (`∞` if there is none). We prove `dist[v]` `= δ(v)` for every vertex. Two facts carry the proof. The first is from [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md):

> **Lemma 1 (monotone queue)**
>
> At every moment the queue, front to back, holds `dist` values `d₁ ≤ d₂ ≤ … ≤ dᵣ` with `dᵣ ≤ d₁ + 1`. **Proof.** True for the queue `[s]`. Dequeuing the front `u` (value `d₁`) and appending vertices with value `d₁ + 1` keeps the order (every remaining value is between `d₁` and `d₁ + 1`) and the spread (the new front is `≥ d₁`, the new back is `d₁ + 1`). **Consequence:** vertices are dequeued in non-decreasing order of `dist`, and every vertex at distance `k` is dequeued before any vertex at distance `k + 1`. ∎

> **Theorem (BFS computes δ)**
>
> **Upper part: `dist[v]` `≥ δ(v)`.** By induction on discovery order, `dist[v]` is the length of the real path `s → … → parent[v] → v` in the BFS tree. No path is shorter than `δ(v)`.
>
> **Lower part: `dist[v]` `≤ δ(v)`.** Suppose not, and among the reachable vertices with `dist[v]` `> δ(v)` (or never discovered) pick `v` with the **smallest** `δ(v)`. Then `v ≠ s`. Let `u` be the vertex before `v` on a shortest path, so `δ(u) = δ(v) − 1`, and by minimality `dist[u]` `= δ(u)`; in particular `u` is discovered and eventually dequeued. When `u` is dequeued, look at `v`. If `v` is undiscovered, BFS sets `dist[v]` `=` `dist[u]` `+ 1 = δ(v)`: contradiction. Otherwise `v` was discovered earlier, from some `w` that was dequeued before `u` (or is `u` itself), so `dist[w]` `≤` `dist[u]` by Lemma 1 and `dist[v]` `=` `dist[w]` `+ 1 ≤ δ(v)`: contradiction again. ∎

The proof uses two things that a broken implementation can lose: that a vertex's distance is set **once**, at its first discovery (the next section), and that the queue is FIFO. Replace the queue with a stack and Lemma 1 fails at once: the most recently discovered (deepest) vertex is expanded first, and a far vertex can be discovered from it before a near one. That is depth-first search, which finds *a* path, not a shortest one ([Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md)).

### What the layers say about edges

In an **undirected** graph, every edge `(u, v)` has `|δ(u) − δ(v)| ≤ 1`: going through the edge costs one step, so neither end can be more than one step farther than the other (the triangle inequality `δ(v) ≤ δ(u) + 1`, both ways). So every edge stays within a layer or joins adjacent layers. In a **directed** graph only `δ(v) ≤ δ(u) + 1` holds for an edge `u → v`: an edge can jump back to any earlier layer but never forward by more than one. The undirected version is the key to [Bipartite Graphs](https://sanoy24.github.io/dsa-academy-site/bipartite/index.md): a graph is two-colourable exactly when no edge joins two vertices of the same layer.

## Mark on enqueue, not on dequeue

There are two moments a vertex could be marked "seen": when it is **discovered** (pushed into the queue) or when it is **expanded** (popped from it). The correct BFS marks on discovery, by putting the vertex in `dist` before it enters the queue. Marking on dequeue looks natural, since that is when the vertex is "visited", and it breaks two things.

> **Wrong distance on a triangle**
>
> S is joined to A and B, and A to B. A BFS that adds vertices to `visited` only when they leave the queue: pop S, mark it, push A and B with distance 1. Pop A, mark it; B is not marked yet (it is still in the queue), so B is pushed **again** with distance `1 + 1 = 2`, overwriting its correct distance 1. Listing 3 prints `{'s': 0, 'a': 1, 'b': 2}`. The theorem's proof fails exactly where it assumed that a discovered vertex keeps its first distance.

> **Exponentially many queue entries**
>
> Take a "ladder": `s`, then `k` layers of two vertices, each vertex joined to both vertices of the next layer (`2k + 1` vertices, `4k − 2` edges). With marking on dequeue, each copy of a layer-`i` vertex that is popped pushes both layer-`(i + 1)` vertices again, because none of them has been popped yet. The number of copies doubles per layer: `2^(k+1) − 1` pushes in total. Listing 3 counts 11 against 63 for `k = 5`, 21 against 2,047 for `k = 10` and 41 against 2,097,151 for `k = 20`. Marking on enqueue pushes each vertex once: `2k + 1`.

A **lazy** variant, which pushes freely but **skips** a popped vertex that is already marked, gets distances right (the first copy popped is the earliest discovered, by Lemma 1) and expands each vertex once. But it still pushes up to one entry per edge, so the queue needs `O(E)` memory instead of `O(V)`: on the complete graph with 100 vertices it pushes 4,951 entries against 100. That lazy pattern is the right one for [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) and for 0-1 BFS below, where a vertex's tentative distance can genuinely improve; for plain BFS it is just waste.

Rule: test **and** mark in the same place, at the moment you push. "If not seen: mark, set distance, push".

## Cost in each representation

With marking on enqueue each vertex is pushed and popped at most once: `O(V)` queue work. The rest is the neighbour scans, done once per popped vertex. Their total depends on how the graph is stored:

| representation | cost of listing the neighbours of u | total BFS time | why |
| --- | --- | --- | --- |
| adjacency list | `O(deg(u))` | `O(V + E)` | Σ deg(u) over all vertices is `2E` (undirected: each edge is in two lists) or `E` (directed). Plus `O(V)` for the queue and the maps. |
| adjacency matrix | `O(V)`: scan a whole row | `O(V²)` | Each popped vertex scans `V` cells whether or not they are edges. Good only for dense graphs, where `E` is near `V²` anyway. |
| edge list | `O(E)`: scan every edge | `O(V · E)` | Nothing is indexed by vertex. Build an adjacency list first in `O(V + E)`, then run BFS. |
| grid, `R × C` cells | `O(1)`: four (or eight) offsets | `O(RC)` | `V = RC` and `E ≤ 2RC` (each cell has at most 4 neighbours, each edge counted twice). |
| state graph | cost of generating the moves | `O(states × moves × cost per move)` | The graph is never built; only the reachable states are ever touched. |

Measured in CPython 3.13 on random undirected graphs with `E = 5V` edges: at `V = 2000`, BFS on an adjacency list took 0.002 s, on an adjacency matrix 0.29 s, and by scanning the edge list for every popped vertex 10.2 s. On a random graph with `V = 5 × 10⁵` and `E = 10⁶`, adjacency-list BFS took 1.26 s. Theory predicts the ratio: the matrix checks `V² = 4 × 10⁶` cells, the lists hold `2E = 2 × 10⁴` entries, about 180 times fewer; the measured ratio is about 145.

**The queue itself matters.** `list.pop(0)` shifts every remaining element, so a queue of length `q` costs `O(q)` per pop. On a star (one centre joined to `10⁵` leaves) the queue holds all the leaves at once: BFS with `pop(0)` took 12.2 s against 0.039 s with `deque.popleft()`; with `2 × 10⁵` leaves, 52 s against 0.053 s. Always use `collections.deque`.

**Space** is `O(V)` for `dist`, `parent` and the queue (each holds every vertex at most once), on top of the graph itself. The queue can really hold `Θ(V)` vertices at once: the star's whole second layer.

## Grids and state graphs: BFS without building the graph

Many BFS problems never mention a graph. A **grid** is a graph whose vertices are cells and whose edges join cells that are next to each other ([Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md) set up the `(r, c)` conventions and the direction list). A **state graph** has one vertex per configuration of a puzzle and one edge per legal move: a lock's four digits, a word in a word ladder, a board position. In both cases the neighbours are **generated** from the vertex when it is popped, and the graph is never stored.

- **Vertex = everything that determines the future.** In a plain maze it is `(r, c)`. If you may also break up to `k` walls, two visits to the same cell with different numbers of walls left are different situations, so the vertex is `(r, c, walls_left)` (practice problem 4). Getting the state too small gives wrong answers; getting it too large costs time.
- **Mark with a structure that fits the state:** a 2D `dist` array for cells, a `set` or `dict` of tuples or strings for general states.
- **Bounds checks come first.** `grid[r - 1]` with `r = 0` is `grid[-1]`, the last row in Python: a silent wrap, not an error. Test `0 <= nr < R and 0 <= nc < C` before indexing.
- **Stop early** when the target is discovered or popped: by the theorem its distance is already final. This can save most of the work in a large state space.
- **Count the states** before coding: `R · C · (k + 1)` for walls, `10⁴` for a 4-digit lock, `n · 2ⁿ` for "visit all vertices". That number, times the moves per state, is the running time.

Some "BFS" problems hide a line or a tree. Jump game II in [Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) is BFS on a line whose layers are contiguous ranges, which is why one pass suffices. Level-order traversal of a binary tree ([Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md)) is BFS without a visited set, since a tree has no second path to any node.

## Multi-source BFS: distance to the nearest source

Often the question is not "how far from `s`?" but "how far from the **nearest** of these sources?": the nearest exit from every cell, the time for rot to spread from several rotten oranges, the distance from every land cell to the sea. Running one BFS per source and taking the minimum costs `O(k(V + E))` for `k` sources. **Multi-source BFS** does it in one pass: put **all** sources in the queue at distance 0, then run the ordinary loop (listing 5).

> **Why one BFS is enough: the super-source**
>
> Add an imaginary vertex `σ` with an edge to every source. A path from `σ` to `v` is one edge to some source followed by a path from that source, so `δσ(v) = 1 + min over sources of δ(source, v)`. Ordinary BFS from `σ` computes `δσ` (the theorem), and after its first step its queue holds exactly all the sources with distance 1, in the order they were listed. Starting the queue with all sources at distance 0 is that BFS with every distance shifted down by 1. So `dist[v]` is the distance to the nearest source. ∎

The same trick answers "how long until everything is reached?" (the largest `dist`), and with a label copied from parent to child, "which source is nearest?" (each vertex inherits the label of the vertex that discovered it; ties go to whichever source's wave arrived first in queue order).

## When BFS is not enough: weights, and 0-1 BFS

*Advanced/Optional*

BFS minimises the **number of edges**. With weights it can be wrong: if `s → t` costs 5 and `s → a → t` costs `1 + 1`, BFS reaches `t` first along the one-edge path and reports it, though the two-edge path is cheaper. Lemma 1 orders vertices by edge count, not by cost. For non-negative weights the fix is a priority queue ordered by cost, [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md); [Shortest Paths: The Problem, BFS and 0-1 BFS](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md) maps out which algorithm fits which kind of graph. Small integer weights can also be handled by splitting each edge of weight `w` into `w` unit edges, at a cost of `O(V + Σ w)`.

**0-1 BFS.** When every weight is 0 or 1 (a free move or a paid one: walking along an arrow or changing it, moving through an open cell or breaking a wall) a **deque** replaces the priority queue. Pop the front `u`. For each edge `u → v` of weight `w` that improves `dist[v]`, set `dist[v] = dist[u] + w` and push `v` to the **front** if `w = 0` and to the **back** if `w = 1` (listing 6).

> **Why the deque stays sorted**
>
> **Invariant:** the deque's entries, front to back, carry distances `D … D` followed by `D + 1 … D + 1` for some `D` (each entry carries the distance its vertex had when pushed). Popping the front gives a vertex with distance `D`, the smallest in the deque. A weight-0 relaxation creates distance `D` and goes to the front; a weight-1 relaxation creates `D + 1` and goes to the back; both keep the shape. So vertices are popped in non-decreasing distance, which is exactly what Dijkstra's algorithm does with a heap, and the same proof applies: when a vertex is popped for the first time its distance is final.
>
> Unlike plain BFS, a vertex can be pushed more than once: first through a weight-1 edge, later improved through a weight-0 edge. The second push goes to the front and is popped first; the old copy is **stale** and must be skipped when it surfaces (the `done` check). Each push is caused by an edge relaxation, so there are at most `E + 1` pushes, and the total time is `O(V + E)`.

## Strengths, weaknesses and real uses

|  | BFS | DFS (next chapter) |
| --- | --- | --- |
| finds | shortest paths by edge count | some path; structure (components, cycles, orderings) |
| frontier | FIFO queue, can hold a whole layer | stack or recursion, holds one path |
| memory on a wide, shallow graph | large (the widest layer) | small |
| memory on a long path | small | large (the path), and recursion limits |
| stops early at the target | yes, and the answer is optimal | yes, but the path may be long |

- **Use BFS for:** fewest moves, fewest hops, nearest-something, spreading over time (rot, fire, infection), shortest transformation sequences, and level structure (bipartite tests, "all vertices at distance `k`").
- **Do not use BFS for:** weighted shortest paths (Dijkstra, Bellman–Ford), counting all paths (DP on a DAG), or questions that need finishing order (topological sort, cycles, strongly connected components), which come from DFS.
- **Real uses:** web crawlers (pages by link distance), social-network degrees of separation, garbage collectors (Cheney's copying collector scans live objects breadth-first, using the new space itself as the queue), network broadcast and routing tables (fewest hops), puzzle solvers, and flood-style spreading in games and image tools.
- **Variants worth knowing by name** [Advanced]: **bidirectional BFS** runs one search from each end and stops when they meet; with branching factor `b` and distance `d` it touches about `2b^(d/2)` states instead of `b^d`. It needs a known target and reversible moves.

## See it

*Interactive figure on the page: BFS one vertex at a time. The amber vertex is being processed, dashed ones wait in the queue, filled ones are done, and thick edges form the BFS tree.*

```text
undirected graph, nodes: S, A, C, E, F, D, B
S -- A
S -- B
A -- C
B -- C
B -- D
C -- E
D -- E
E -- F
highlighted nodes: S, A, B
```

BFS from S after its first step: layer 1 = {A, B} is discovered and queued.

```text
queue, front to back: [C:2, D:2]
```

The queue after A and B are popped: C and D, both at distance 2 (vertex:distance). By Lemma 1 the queue never holds more than two consecutive distances.

```text
undirected graph, nodes: s, a, b
s -- a
s -- b
a -- b
highlighted nodes: b
```

The triangle counterexample. Marking on dequeue lets A push B again with distance 2, though B is a neighbour of S.

```text
0 1 2 # 2
1 # 3 2 1
2 3 4 # 0
# 4 # 2 1
highlighted (row, column): (0, 0) (2, 4)
```

Multi-source BFS (listing 5): distance from every open cell to the nearest source (highlighted, distance 0). Walls are `#`.

## The code

### Listing 1: BFS with distances, parents and path reconstruction

```python
from collections import deque

def bfs(adj, s):
    """Fewest-edge distances from s in an unweighted graph.
    adj maps every vertex to a list of its neighbours."""
    dist = {s: 0}
    parent = {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:              # first discovery: mark it now
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    return dist, parent

def path_to(parent, t):
    """The path BFS found from the source to t, or None if t was never reached."""
    if t not in parent:
        return None
    path = []
    while t is not None:
        path.append(t)
        t = parent[t]
    return path[::-1]

adj = {
    'S': ['A', 'B'], 'A': ['S', 'C'], 'B': ['S', 'C', 'D'],
    'C': ['A', 'B', 'E'], 'D': ['B', 'E'], 'E': ['C', 'D', 'F'], 'F': ['E'],
}
dist, parent = bfs(adj, 'S')
print(dist)                   # {'S': 0, 'A': 1, 'B': 1, 'C': 2, 'D': 2, 'E': 3, 'F': 4}
print(path_to(parent, 'F'))   # ['S', 'A', 'C', 'E', 'F']
```

- Lines 6–8: Being in `dist` means "discovered". The source is discovered at distance 0 with no parent. `deque` gives `O(1)` pops from the front.
- Lines 9–10: Pop the oldest discovered vertex. By Lemma 1, vertices come out in non-decreasing distance.
- Lines 11–15: Test and mark in one place, at discovery. Each vertex enters `dist` and the queue once, so the loop body over `adj[u]` runs once per vertex: `Σ deg(u)` in total.
- Lines 18–26: Walk the parent pointers back to the source (whose parent is `None`), then reverse. The path has `dist[t]` edges.
- Lines 28–31: The adjacency list of the running example (undirected, so every edge is listed at both ends).

### Listing 2: BFS layer by layer

```python
def bfs_layers(adj, s):
    """The layers L0, L1, ...: layers[k] lists the vertices at distance exactly k."""
    seen = {s}
    layers = [[s]]
    while True:
        nxt = []
        for u in layers[-1]:          # expand the whole current layer
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    nxt.append(v)
        if not nxt:
            return layers
        layers.append(nxt)

adj = {
    'S': ['A', 'B'], 'A': ['S', 'C'], 'B': ['S', 'C', 'D'],
    'C': ['A', 'B', 'E'], 'D': ['B', 'E'], 'E': ['C', 'D', 'F'], 'F': ['E'],
}
print(bfs_layers(adj, 'S'))   # [['S'], ['A', 'B'], ['C', 'D'], ['E'], ['F']]
```

- Lines 6–11: The next layer is every unseen neighbour of the current layer: exactly the definition of `Lₖ₊₁`. The two lists play the role of the queue's two distance values.
- Lines 12–14: An empty next layer means everything reachable has been seen. The number of layers minus one is the largest distance (the **eccentricity** of `s`).

### Listing 3: Marking on enqueue against marking on dequeue

```python
from collections import deque

def bfs_mark_on_enqueue(adj, s):
    dist = {s: 0}
    q, pushes = deque([s]), 1
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
                pushes += 1
    return dist, pushes

def bfs_mark_on_dequeue(adj, s):
    """BROKEN: a vertex counts as visited only once it leaves the queue."""
    dist, visited = {s: 0}, set()
    q, pushes = deque([s]), 1
    while q:
        u = q.popleft()
        visited.add(u)
        for v in adj[u]:
            if v not in visited:
                dist[v] = dist[u] + 1      # may overwrite a shorter distance
                q.append(v)
                pushes += 1
    return dist, pushes

triangle = {'s': ['a', 'b'], 'a': ['s', 'b'], 'b': ['s', 'a']}
print(bfs_mark_on_enqueue(triangle, 's'))   # ({'s': 0, 'a': 1, 'b': 1}, 3)
print(bfs_mark_on_dequeue(triangle, 's'))   # ({'s': 0, 'a': 1, 'b': 2}, 4)

def ladder(k):
    """s, then k layers of two vertices; each is joined to both vertices of the next layer."""
    adj = {'s': [(1, 0), (1, 1)]}
    for i in range(1, k + 1):
        prev = ['s'] if i == 1 else [(i - 1, 0), (i - 1, 1)]
        nxt = [(i + 1, 0), (i + 1, 1)] if i < k else []
        for j in (0, 1):
            adj[(i, j)] = prev + nxt
    return adj

for k in (5, 10, 20):
    print(k, bfs_mark_on_enqueue(ladder(k), 's')[1], bfs_mark_on_dequeue(ladder(k), 's')[1])
# 5 11 63
# 10 21 2047
# 20 41 2097151
```

- Lines 3–13: Correct BFS, counting pushes: every vertex is pushed once.
- Lines 15–27: The broken version tests `visited`, which is only filled at pop time. A vertex sitting in the queue looks unvisited, so it is pushed again and its distance overwritten.
- Lines 29–31: The triangle: B gets distance 2 because A pushes it again before B leaves the queue.
- Lines 33–47: The ladder: each popped copy of a layer-`i` vertex pushes both layer-`(i + 1)` vertices, so the copies double per layer: `2^(k+1) − 1` pushes against `2k + 1`.

### Listing 4: Fewest moves in a grid maze

```python
from collections import deque

DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]     # down, up, right, left

def grid_steps(grid, start, goal):
    """Fewest moves between open cells ('.') of a grid with walls ('#').
    One move goes up, down, left or right. -1 if the goal cannot be reached."""
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]          # -1 = not discovered
    r0, c0 = start
    dist[r0][c0] = 0
    q = deque([start])
    while q:
        r, c = q.popleft()
        if (r, c) == goal:
            return dist[r][c]                    # final, by the theorem
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '.' and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return -1

maze = ["..#....",
        ".##.##.",
        "....#..",
        "##.#..#",
        "......."]
print(grid_steps(maze, (0, 0), (0, 6)))   # 10
print(grid_steps(maze, (0, 0), (0, 3)))   # 7
print(grid_steps(maze, (0, 0), (0, 2)))   # -1
```

- Line 3: Neighbours come from a direction list: the grid is an implicit graph and is never converted to an adjacency list.
- Lines 9–12: A 2D `dist` array doubles as the visited mark: `O(RC)` space, no hashing.
- Lines 15–16: Stopping when the goal is popped is safe: its distance was fixed at discovery and is the true distance.
- Line 19: Bounds first, then the wall test, then the mark. Python evaluates `and` left to right, so `grid[nr][nc]` is never read out of range (and never wraps through a negative index).
- Line 31: `(0, 2)` is a wall, so it is never discovered: `-1`.

### Listing 5: Multi-source BFS: distance to the nearest source

```python
from collections import deque

DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]

def nearest_source(grid):
    """For every cell: moves to the nearest 'S' cell, avoiding walls '#'. -1 if none is reachable."""
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r in range(R):                        # every source starts at distance 0
        for c in range(C):
            if grid[r][c] == 'S':
                dist[r][c] = 0
                q.append((r, c))
    while q:                                  # then the ordinary BFS loop
        r, c = q.popleft()
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != '#' and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist

for row in nearest_source(["S..#.", ".#...", "...#S", "#.#.."]):
    print(row)
# [0, 1, 2, -1, 2]
# [1, -1, 3, 2, 1]
# [2, 3, 4, -1, 0]
# [-1, 4, -1, 2, 1]
```

- Lines 9–14: The only change from single-source BFS: the queue starts with every source. This is BFS from a virtual super-source after its first step.
- Lines 15–21: Unchanged loop. Each cell is discovered once, by the first wave to reach it, which is the nearest source's wave (ties: whichever came first in queue order).
- Lines 24–29: Cell `(2, 2)` is 4 moves from both sources. Walls keep `-1`, as do open cells cut off from every source.

### Listing 6: 0-1 BFS with a deque [Advanced]

```python
from collections import deque

def zero_one_bfs(adj, s):
    """adj[u] = list of (v, w) with w in {0, 1}. Cheapest path cost from s to every vertex."""
    INF = float('inf')
    dist = {u: INF for u in adj}
    dist[s] = 0
    dq = deque([s])
    done = set()
    while dq:
        u = dq.popleft()
        if u in done:
            continue                    # a stale copy: u was settled by an earlier pop
        done.add(u)
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                if w == 0:
                    dq.appendleft(v)    # same distance as u: to the front
                else:
                    dq.append(v)        # one more than u: to the back
    return dist

adj = {'s': [('x', 1), ('y', 1)], 'x': [('t', 1)], 'y': [('t', 0)], 't': []}
print(zero_one_bfs(adj, 's'))   # {'s': 0, 'x': 1, 'y': 1, 't': 1}

adj2 = {'s': [('t', 1), ('a', 0)], 'a': [('b', 0)], 'b': [('t', 0)], 't': []}
print(zero_one_bfs(adj2, 's'))  # {'s': 0, 'a': 0, 'b': 0, 't': 0}
```

- Lines 6–9: Every vertex starts at infinity; `done` records the vertices whose distance is final (popped once).
- Lines 11–14: A vertex can be in the deque twice (pushed at `D + 1`, then improved to `D`). The improved copy is popped first; the stale one is skipped.
- Lines 15–21: Relax each edge. Weight 0 keeps the distance, so the vertex joins the front; weight 1 adds one, so it joins the back. This keeps the deque sorted with at most two distinct values.
- Lines 24–25: `t` is first pushed at cost 2 (through `x`), then improved to 1 through the free edge from `y`, and pushed again at the front.
- Lines 27–28: Plain BFS would report `t` at 1 edge, cost 1; the three free edges make it cost 0.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| BFS, adjacency list | `O(1)` with early exit (target popped at once) | `O(V + E)` | `O(V + E)` | `O(V)` | Each vertex is pushed and popped once (marked on enqueue), and each adjacency list is scanned once when its vertex is popped: `Σ deg = 2E` or `E`. |
| BFS, adjacency matrix | – | – | `O(V²)` | `O(V)` extra | Each popped vertex scans a full row of `V` entries, edges or not. |
| BFS, edge list scanned per vertex | – | – | `O(V · E)` | `O(V)` extra | Every pop scans all `E` edges. Convert to an adjacency list first: `O(V + E)`. |
| BFS on an `R × C` grid | – | – | `O(RC)` | `O(RC)` | `RC` vertices, at most 4 neighbours each; `dist` is an `R × C` array. |
| BFS on a state graph | – | – | `O(S · m · g)` | `O(S)` | `S` reachable states, `m` moves per state, `g` to generate and hash a move. |
| path reconstruction | – | – | `O(dist[t])` | `O(dist[t])` | One parent step per edge of the path. |
| multi-source BFS (`k` sources) | – | – | `O(V + E)` | `O(V)` | One BFS from a virtual super-source; `k` separate BFS runs would cost `O(k(V + E))`. |
| 0-1 BFS | – | – | `O(V + E)` | `O(V + E)` deque in the worst case | At most one push per successful relaxation (≤ `E + 1` pushes); each vertex is expanded once. |
| lazy BFS (skip on pop) | – | – | `O(V + E)` | `O(E)` queue | Correct, but up to one queue entry per edge: 4,951 entries for 100 vertices of a complete graph. |

**Theory against practice.** `O(V + E)` hides the constant of the neighbour scan: with Python dictionaries and tuples as states, a BFS touches around `10⁶` edges per second (1.26 s for `V = 5 × 10⁵`, `E = 10⁶`). For state graphs, the hashing of each state is usually the dominant cost; encode states as small integers or strings when the state space is large.

## Worked examples

### BFS on the running example

Run listing 1 from S on the running example (neighbour lists in alphabetical order). Show the queue after each pop and the final distances.

**Step 1.** Start: `dist = {S: 0}`, queue `[S]`.

```text
queue, front to back: [S:0]
```

**Step 2.** Pop S. Neighbours A, B are new: distance 1, parent S.

```text
queue, front to back: [A:1, B:1]
```

**Step 3.** Pop A. Neighbour S is known; C is new: distance 2, parent A.

```text
queue, front to back: [B:1, C:2]
```

**Step 4.** Pop B. S and C are known (C stays at 2, parent A); D is new: distance 2. The queue holds two consecutive distances, as Lemma 1 says.

```text
queue, front to back: [C:2, D:2]
```

**Step 5.** Pop C: E is new at 3. Pop D: E is already known. Pop E: F is new at 4. Pop F: nothing new.

```text
queue, front to back: [F:4]
```

**Step 6.** Distances S 0, A 1, B 1, C 2, D 2, E 3, F 4. Parents give F ← E ← C ← A ← S: the path S, A, C, E, F.

```text
undirected graph, nodes: S, A, C, E, F, D, B
S -- A
S -- B
A -- C
B -- C
B -- D
C -- E
D -- E
E -- F
highlighted nodes: S, A, C, E, F
```

**Takeaway:** Each vertex is discovered once, by the earliest-popped neighbour; the queue always holds at most two consecutive distances.

### The triangle: what marking on dequeue does

Trace `bfs_mark_on_dequeue` (listing 3) on the triangle S–A, S–B, A–B and find the first step where it departs from correct BFS.

**Step 1.** Pop S, mark S. A and B are not in `visited`: push both with distance 1. Correct so far.

```text
queue, front to back: [a:1, b:1]
```

**Step 2.** Pop A, mark A. Neighbour S is visited. Neighbour B is **not** in `visited`: it is in the queue but has not been popped. The broken code pushes B again and sets `dist[b] = 2`.

```text
queue, front to back: [b:1, b:2]
```

**Step 3.** Correct BFS would have found B in `dist` (it was discovered from S) and done nothing. The first discovery is the one Lemma 1 vouches for; the second comes from a vertex popped later and can only be worse or equal.

**Step 4.** Result: `{s: 0, a: 1, b: 2}`, wrong. On the ladder graph the same mistake doubles the queue entries at every layer.

```text
undirected graph, nodes: s, a, b
s -- a
s -- b
a -- b
highlighted nodes: b
```

**Takeaway:** Test and mark at the moment of pushing; a vertex in the queue is already discovered.

### Rotting oranges from two sources at once

Grid (2 = rotten, 1 = fresh, 0 = empty): rows `[2, 1, 1]`, `[1, 1, 1]`, `[0, 1, 2]`. Each minute every rotten orange rots its four neighbours. How many minutes until no fresh orange remains? Use multi-source BFS (practice problem 3).

**Step 1.** Minute 0: both rotten oranges go into the queue at distance 0. Fresh count 6.

```text
2 1 1
1 1 1
0 1 2
highlighted (row, column): (0, 0) (2, 2)
```

**Step 2.** Popping the distance-0 cells discovers `(0, 1)` and `(1, 0)` from the top-left and `(1, 2)` and `(2, 1)` from the bottom-right: all at distance 1. Fresh count 2.

```text
2 2 1
2 1 2
0 2 2
highlighted (row, column): (0, 1) (1, 0) (1, 2) (2, 1)
```

**Step 3.** Popping the distance-1 cells discovers `(0, 2)` (from `(0, 1)`) and `(1, 1)` (from `(0, 1)`, the first of its neighbours popped): distance 2. Fresh count 0.

```text
2 2 2
2 2 2
0 2 2
highlighted (row, column): (0, 2) (1, 1)
```

**Step 4.** The answer is the largest distance assigned: **2**. Two separate BFS runs would give distances 4 and 4 for the far corners and need a minimum per cell; the single BFS gets the minimum automatically, by the super-source argument.

**Takeaway:** Seed the queue with every source at distance 0; the largest distance is the time until everything is reached.

### 0-1 BFS with a stale copy

Run listing 6 on edges s→x (1), s→y (1), x→t (1), y→t (0). Show the deque after each pop and explain the `done` check.

**Step 1.** Start: `dist[s] = 0`, deque `[s]`. Pop s: relax s→x to 1 (back), s→y to 1 (back).

```text
queue, front to back: [x:1, y:1]
```

**Step 2.** Pop x: relax x→t to `1 + 1 = 2` and push t at the back. The deque holds distances 1 and 2: two consecutive values.

```text
queue, front to back: [y:1, t:2]
```

**Step 3.** Pop y: relax y→t: `1 + 0 = 1 < 2`. Set `dist[t] = 1` and push t at the **front**. The old copy of t, pushed at 2, is still in the deque.

```text
queue, front to back: [t:1, t:2]
```

**Step 4.** Pop t: not done; mark it done (distance 1, final). Pop t again: already done, a stale copy, skip.

```text
queue, front to back: []
```

**Step 5.** Final costs: s 0, x 1, y 1, t 1. Without the `done` check the stale copy would be expanded again; here harmlessly, but in general that can repeat work for every vertex.

**Takeaway:** In 0-1 BFS distances can improve after a push; the deque stays sorted, and the first pop of a vertex is final.

## Mistakes and edge cases

### Marking a vertex when it is popped

It gives wrong distances (the triangle: B at 2 instead of 1) and can push exponentially many entries (the ladder: `2^(k+1) − 1`). Mark when you push. If you deliberately use the lazy pattern, skip already-marked vertices when they are popped and never overwrite a distance.

### Using a list as the queue

`list.pop(0)` is `O(n)`: 12.2 s instead of 0.039 s on a star with `10⁵` leaves. Use `deque.popleft()`. (Appending to a list and walking it with an index also works, at the cost of keeping every vertex in memory.)

### "BFS finds shortest paths" (in any graph)

Only by **edge count**. With weights, `s → t` costing 5 beats nothing: `s → a → t` at `1 + 1` is cheaper, and BFS still reports the one-edge path. Use 0-1 BFS for weights 0 and 1 and Dijkstra for other non-negative weights.

### Building an undirected adjacency list in one direction

For an undirected edge list, append `b` to `adj[a]` **and** `a` to `adj[b]`. Also create an empty list for every vertex `0 … n − 1` (or use `defaultdict(list)`), or an isolated vertex raises `KeyError` when popped.

### Edges to test

- Source equals target: distance 0, path of one vertex.
- Target unreachable (another component, or walled off): return the agreed sentinel (`-1`, `None`, `0`), not a crash.
- The start or target cell itself is a wall in a grid problem.
- A `1 × 1` grid, a single row or column (neighbours fall off the edge), a vertex with no edges.
- No sources at all in a multi-source problem, or nothing left to reach (rotting oranges with no fresh orange: 0 minutes).
- Self-loops and repeated edges: harmless, the vertex is already discovered.

### Off-by-one in "minutes" and "path length"

Decide whether the answer counts **edges** (moves, minutes, transformations) or **vertices** (cells on the path, words in the ladder). Word ladder counts words, so its answer is `dist + 1` from a start at distance 0, or start at 1. Rotting oranges is the largest distance, not the number of BFS rounds including the empty last one.

### Not naming the state

For a state-graph problem, say out loud what a vertex is, what an edge is, and how many states there are, before coding. "A state is (row, column, walls left), at most `R · C · (k + 1)` states, four moves each" justifies the algorithm and its complexity at once, and catches a too-small state (marking cells alone in the walls problem gives wrong answers).

## Summary

- **BFS:** a FIFO queue of discovered vertices; pop the front, discover its unseen neighbours at `dist[u] + 1` with `parent = u`. Use `collections.deque`.
- **Layer invariant:** the queue holds non-decreasing distances spanning at most one value, so vertices leave in distance order and the first discovery is along a fewest-edges path: `dist[v]` `= δ(v)`.
- **Mark on enqueue.** Marking on dequeue gives wrong distances (triangle: B at 2) and up to `2^(k+1) − 1` pushes (ladder). The lazy skip-on-pop variant is correct but uses `O(E)` queue memory.
- **Cost:** `O(V + E)` with adjacency lists (Σ deg), `O(V²)` with a matrix, `O(V · E)` scanning an edge list; `O(RC)` on grids; states × moves on state graphs. Space `O(V)`.
- **Paths:** walk `parent` back from the target and reverse. Unreachable = never discovered.
- **Implicit graphs:** generate neighbours on the fly; the state is everything that determines the future (`(r, c, left)`, `(v, mask)`); count states before coding; bounds before indexing.
- **Multi-source:** seed the queue with every source at distance 0 = BFS from a virtual super-source; the largest distance is the time to reach everything.
- **Weights:** BFS counts edges, not cost. 0-1 BFS (front for 0, back for 1, skip stale copies) is `O(V + E)`; other non-negative weights need Dijkstra.

### Templates

#### BFS with distances and parents

```python
from collections import deque

def bfs(adj, s):
    dist, parent = {s: 0}, {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    return dist, parent
```

#### Multi-source grid BFS

```python
from collections import deque

def grid_bfs(grid, sources, is_open):
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r, c in sources:
        dist[r][c] = 0
        q.append((r, c))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and dist[nr][nc] == -1 and is_open(grid[nr][nc]):
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist
```

#### Level by level (when the level number matters)

```python
from collections import deque

def levels(adj, s):
    seen = {s}
    q = deque([s])
    level = 0
    while q:
        for _ in range(len(q)):          # exactly the vertices of this level
            u = q.popleft()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    q.append(v)
        level += 1
    return level                         # number of levels
```

#### 0-1 BFS

```python
from collections import deque

def zero_one_bfs(adj, s):
    dist = {u: float('inf') for u in adj}
    dist[s] = 0
    dq, done = deque([s]), set()
    while dq:
        u = dq.popleft()
        if u in done:
            continue
        done.add(u)
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                (dq.appendleft if w == 0 else dq.append)(v)
    return dist
```

## Practice problems

### Find if a path exists

- Level: beginner
- Patterns: Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bfs/#pr-bfs-path-exists

An undirected graph has vertices `0 … n − 1` and the edge list `edges`. Return `True` if there is a path from `source` to `destination`.

#### Examples

```text
n = 3, edges = [[0, 1], [1, 2], [2, 0]], source = 0, destination = 2
=> True

n = 6, edges = [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], source = 0, destination = 5
=> False
```

- Two components: {0, 1, 2} and {3, 4, 5}.

#### Constraints

- `1 ≤ n ≤ 2 × 10⁵`
- `0 ≤ len(edges) ≤ 2 × 10⁵`
- no self-loops; edges may repeat

#### Hints

1. The edge list is not indexed by vertex. What representation lets you list the neighbours of a vertex quickly?
2. Build an adjacency list with both directions of every edge, then BFS from `source`.
3. You can stop as soon as `destination` is discovered.

#### Brute force

Grow the reachable set by sweeping the edge list until nothing changes.

```python
def valid_path(n, edges, source, destination):
    reach = {source}
    changed = True
    while changed:                       # at most n sweeps: each adds a vertex
        changed = False
        for a, b in edges:
            if (a in reach) != (b in reach):
                reach |= {a, b}
                changed = True
    return destination in reach
```

Time: `O(V · E)`. Space: `O(V)`.

#### Optimized solution

Adjacency list, then BFS from the source with early exit.

```python
from collections import deque

def valid_path(n, edges, source, destination):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * n
    seen[source] = True
    q = deque([source])
    while q:
        u = q.popleft()
        if u == destination:
            return True
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                q.append(v)
    return False
```

Time: `O(V + E)`. Space: `O(V + E)`.

#### Why it works

BFS discovers exactly the vertices reachable from `source`: every discovered vertex is reached through an edge from a discovered one (so a path exists), and along any path from `source` each next vertex is discovered when its predecessor is popped. So `destination` is popped iff a path exists. The brute force is correct for the same reason, one sweep at a time: each sweep that changes something adds at least one vertex, so there are at most `n` sweeps of `E` edges.

### Shortest path in a binary matrix (8 directions)

- Level: easy
- Patterns: Graph BFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/bfs/#pr-bfs-binary-matrix

An `n × n` grid holds 0 (open) and 1 (blocked). A path goes from the top-left cell to the bottom-right cell through open cells, moving to any of the **8** neighbouring cells (including diagonals). Return the number of **cells** on the shortest such path, or `−1` if there is none.

#### Examples

```text
[[0, 1], [1, 0]]
=> 2

[[0, 0, 0], [1, 1, 0], [1, 1, 0]]
=> 4

[[1, 0, 0], [1, 1, 0], [1, 1, 0]]
=> -1
```

- One diagonal move: two cells.
- The start is blocked.

#### Constraints

- `1 ≤ n ≤ 100`
- cells are 0 or 1

#### Hints

1. Every move costs the same, so this is BFS on an implicit graph of open cells.
2. Generate the 8 neighbours with two nested loops over `dr, dc ∈ {−1, 0, 1}`, skipping `(0, 0)`.
3. The answer counts cells, not moves: start the source at distance 1. Check the start and end cells first.

#### Brute force

Depth-first search over every simple path, keeping the shortest (tiny grids only).

```python
def shortest_path_binary_matrix(grid):
    n = len(grid)
    best = [float('inf')]
    on_path = set()
    def go(r, c, length):
        if (r, c) == (n - 1, n - 1):
            best[0] = min(best[0], length)
            return
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                nr, nc = r + dr, c + dc
                if (dr or dc) and 0 <= nr < n and 0 <= nc < n \
                        and grid[nr][nc] == 0 and (nr, nc) not in on_path:
                    on_path.add((nr, nc))
                    go(nr, nc, length + 1)
                    on_path.discard((nr, nc))
    if grid[0][0] == 0:
        on_path.add((0, 0))
        go(0, 0, 1)
    return best[0] if best[0] < float('inf') else -1
```

Time: exponential in `n²`. Space: `O(n²)`.

#### Optimized solution

BFS from the top-left cell at distance 1 over 8 directions; return when the bottom-right is popped.

```python
from collections import deque

def shortest_path_binary_matrix(grid):
    n = len(grid)
    if grid[0][0] == 1 or grid[n - 1][n - 1] == 1:
        return -1
    dist = [[0] * n for _ in range(n)]     # 0 = not discovered; distances count cells
    dist[0][0] = 1
    q = deque([(0, 0)])
    while q:
        r, c = q.popleft()
        if (r, c) == (n - 1, n - 1):
            return dist[r][c]
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] == 0 and dist[nr][nc] == 0:
                    dist[nr][nc] = dist[r][c] + 1
                    q.append((nr, nc))
    return -1
```

Time: `O(n²)`. Space: `O(n²)`.

#### Why it works

Open cells are vertices and two open cells are adjacent if they touch, including diagonally; every move costs one, so the BFS theorem gives the fewest moves, and the cell count is moves `+ 1`, which is why the source starts at 1. `dist[0][0]` is set before the loop, so the `(dr, dc) = (0, 0)` "neighbour" of any cell is already discovered and needs no special case. Each of the `n²` cells is pushed once and scans 8 neighbours.

### Rotting oranges

- Level: medium
- Patterns: Graph BFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/bfs/#pr-bfs-rotting-oranges

In a grid, 0 is empty, 1 a fresh orange and 2 a rotten one. Every minute, each fresh orange next to a rotten one (up, down, left, right) becomes rotten. Return the minutes until no fresh orange remains, or `−1` if some never rot.

#### Examples

```text
[[2, 1, 1], [1, 1, 0], [0, 1, 1]]
=> 4

[[2, 1, 1], [0, 1, 1], [1, 0, 1]]
=> -1

[[0, 2]]
=> 0
```

- The bottom-left orange has no neighbours that can rot.

#### Constraints

- `1 ≤ R, C ≤ 10` in the original problem; aim for `O(RC)` anyway
- cells are 0, 1 or 2

#### Hints

1. Simulating minute by minute works but rescans the grid every minute.
2. The minute an orange rots is its distance to the nearest initially rotten orange.
3. Multi-source BFS: seed the queue with every rotten orange at distance 0, count the fresh ones, and decrement as they are discovered.

#### Brute force

Simulate: each minute, find every fresh orange next to a rotten one and rot them all at once.

```python
def oranges_rotting(grid):
    g = [row[:] for row in grid]
    R, C = len(g), len(g[0])
    DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))
    minutes = 0
    while True:
        to_rot = [(r, c) for r in range(R) for c in range(C)
                  if g[r][c] == 1 and any(0 <= r + dr < R and 0 <= c + dc < C
                                          and g[r + dr][c + dc] == 2 for dr, dc in DIRS)]
        if not to_rot:
            break
        for r, c in to_rot:
            g[r][c] = 2
        minutes += 1
    return -1 if any(1 in row for row in g) else minutes
```

Time: `O((RC)²)`: up to `RC` minutes, each a full scan. Space: `O(RC)`.

#### Optimized solution

Multi-source BFS from all rotten oranges; the answer is the largest distance.

```python
from collections import deque

def oranges_rotting(grid):
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    fresh = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == 2:
                dist[r][c] = 0
                q.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    minutes = 0
    while q:
        r, c = q.popleft()
        minutes = max(minutes, dist[r][c])
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1 and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                fresh -= 1
                q.append((nr, nc))
    return minutes if fresh == 0 else -1
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

**The simulation is BFS.** By induction on `t`, the oranges rotten after minute `t` are exactly the fresh oranges within distance `t` (through fresh oranges) of an initially rotten one: an orange rots at minute `t + 1` iff it is next to one rotten at minute `t` and not already rotten. So the minute an orange rots is its multi-source distance, and the super-source argument shows the BFS computes it. The answer is the largest such distance; an orange with no path through fresh oranges to a rotten one is never discovered, so `fresh` stays positive and the answer is `−1`. The input grid is not modified.

### Shortest path with obstacle elimination

- Level: hard
- Patterns: Graph BFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/bfs/#pr-bfs-obstacle-elimination

An `R × C` grid holds 0 (empty) and 1 (obstacle); the top-left and bottom-right cells are 0. You move up, down, left or right, and may walk through **at most** `k` obstacles in total. Return the fewest moves from the top-left to the bottom-right, or `−1`.

#### Examples

```text
grid = [[0, 0, 0], [1, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 0]], k = 1
=> 6

grid = [[0, 1, 1], [1, 1, 1], [1, 0, 0]], k = 1
=> -1
```

- Going round takes 10 moves; breaking the obstacle at (3, 2) gives 6.

#### Constraints

- `1 ≤ R, C ≤ 40`
- `1 ≤ k ≤ R · C`
- `grid[0][0] == grid[R−1][C−1] == 0`

#### Hints

1. Is `(r, c)` enough to describe where you are? Two arrivals at the same cell with different numbers of obstacles left can have different futures.
2. Make the state `(r, c, left)`: at most `R · C · (k + 1)` states, 4 moves each. BFS over states.
3. A path that only goes right and down passes `R + C − 3` cells besides its ends; if `k` is at least that, the answer is `R + C − 2` at once.

#### Brute force

Try every set of at most `k` obstacles to remove and run a plain grid BFS on each (tiny grids only).

```python
from collections import deque
from itertools import combinations

def shortest_path(grid, k):
    R, C = len(grid), len(grid[0])
    walls = [(r, c) for r in range(R) for c in range(C) if grid[r][c] == 1]
    def plain_bfs(removed):
        dist = {(0, 0): 0}
        q = deque([(0, 0)])
        while q:
            r, c = q.popleft()
            if (r, c) == (R - 1, C - 1):
                return dist[(r, c)]
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in dist \
                        and (grid[nr][nc] == 0 or (nr, nc) in removed):
                    dist[(nr, nc)] = dist[(r, c)] + 1
                    q.append((nr, nc))
        return -1
    best = -1
    for size in range(min(k, len(walls)) + 1):
        for removed in combinations(walls, size):
            d = plain_bfs(set(removed))
            if d != -1 and (best == -1 or d < best):
                best = d
    return best
```

Time: one `O(RC)` BFS per subset of at most `k` of the `W` obstacles. Space: `O(RC)`.

#### Optimized solution

BFS over states `(r, c, obstacles left)`, with the staircase shortcut.

```python
from collections import deque

def shortest_path(grid, k):
    R, C = len(grid), len(grid[0])
    if k >= R + C - 3:                   # a right/down staircase is always affordable
        return R + C - 2
    seen = {(0, 0, k)}
    q = deque([(0, 0, k, 0)])            # row, column, obstacles left, moves
    while q:
        r, c, left, d = q.popleft()
        if (r, c) == (R - 1, C - 1):
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                nleft = left - grid[nr][nc]      # walking into an obstacle uses one
                if nleft >= 0 and (nr, nc, nleft) not in seen:
                    seen.add((nr, nc, nleft))
                    q.append((nr, nc, nleft, d + 1))
    return -1
```

Time: `O(RC · min(k, R + C))`. Space: `O(RC · min(k, R + C))`.

#### Why it works

**State graph.** A state `(r, c, left)` says where you are and how many obstacles you may still pass. A move to a neighbouring cell costs one and lowers `left` by the cell's value; it is allowed iff `left` stays `≥ 0`. Walks in the grid that pass at most `k` obstacles correspond exactly to paths in this state graph from `(0, 0, k)`, with the same number of moves, so the BFS theorem gives the fewest moves to any state at the target cell. Marking cells alone would be wrong: the first arrival at a cell may have used up obstacles that a slower arrival still has.

**Shortcut.** A path going only right and down has `R + C − 2` moves, the least possible (each move changes `r + c` by one), and visits `R + C − 3` cells strictly between the corners, so with `k ≥ R + C − 3` it is always affordable. Otherwise `k < R + C`, so there are at most `RC(k + 1) = O(RC · min(k, R + C))` states, each with 4 moves.

### Word ladder

- Level: interview
- Patterns: Graph BFS, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/bfs/#pr-bfs-word-ladder

Given `begin`, `end` and a word list (all words the same length), a ladder changes one letter at a time, and every intermediate word and `end` must be in the list (`begin` need not be). Return the number of **words** in the shortest ladder from `begin` to `end`, or 0 if there is none.

#### Examples

```text
begin = "hit", end = "cog", words = ["hot", "dot", "dog", "lot", "log", "cog"]
=> 5

begin = "hit", end = "cog", words = ["hot", "dot", "dog", "lot", "log"]
=> 0
```

- hit → hot → dot → dog → cog.
- "cog" is not in the list.

#### Constraints

- `1 ≤ L ≤ 10` letters per word
- `1 ≤ n ≤ 5000` words
- lowercase letters; `begin` ≠ `end`

#### Hints

1. Vertices are words; an edge joins two words that differ in exactly one position. Fewest changes = BFS.
2. Comparing every pair of words to build the edges is `O(n² L)`. Can words find their neighbours without comparing against everything?
3. Group words by **patterns** with one letter replaced by `*`: `hot` belongs to `*ot`, `h*t`, `ho*`. Two words are neighbours iff they share a pattern. Once a pattern's bucket has been used, every word in it is discovered: empty it.

#### Brute force

Build the graph by comparing every pair of words, then BFS.

```python
from collections import deque

def ladder_length(begin, end, words):
    nodes = list(dict.fromkeys([begin] + list(words)))
    if end not in words:
        return 0
    def one_apart(a, b):
        return sum(x != y for x, y in zip(a, b)) == 1
    adj = {w: [v for v in nodes if one_apart(w, v)] for w in nodes}
    dist = {begin: 1}
    q = deque([begin])
    while q:
        w = q.popleft()
        if w == end:
            return dist[w]
        for v in adj[w]:
            if v not in dist:
                dist[v] = dist[w] + 1
                q.append(v)
    return 0
```

Time: `O(n² L)`. Space: `O(n²)` edges in the worst case.

#### Optimized solution

Wildcard-pattern buckets; BFS that empties each bucket after its first use.

```python
from collections import defaultdict, deque

def ladder_length(begin, end, words):
    words = set(words)
    if end not in words:
        return 0
    L = len(begin)
    buckets = defaultdict(list)              # "h*t" -> words matching it
    for w in words | {begin}:
        for i in range(L):
            buckets[w[:i] + '*' + w[i + 1:]].append(w)
    dist = {begin: 1}                        # counts words, so the start is 1
    q = deque([begin])
    while q:
        w = q.popleft()
        if w == end:
            return dist[w]
        for i in range(L):
            key = w[:i] + '*' + w[i + 1:]
            for v in buckets[key]:
                if v not in dist:
                    dist[v] = dist[w] + 1
                    q.append(v)
            buckets[key] = []                # all of them are discovered now
    return 0
```

Time: `O(n L²)`. Space: `O(n L²)` for the patterns.

#### Why it works

**Edges through buckets.** Two different words of length `L` differ in exactly one position `i` iff they agree everywhere else, that is iff they produce the same pattern with `*` at `i`. So the words in the buckets of `w`'s `L` patterns are exactly `w`'s neighbours (plus `w` itself, already discovered). BFS over this graph counts the fewest changes; starting at 1 makes it count words.

**Emptying buckets is safe.** When `w` scans a bucket, every word in it becomes discovered. A later word `x` with the same pattern would find only discovered words there, so skipping the bucket changes nothing. Each bucket is therefore scanned once: the total scanning work is the total bucket size, `n L` entries, and building the `n L` pattern strings of length `L` costs `O(n L²)`.

Next chapter: [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md)
