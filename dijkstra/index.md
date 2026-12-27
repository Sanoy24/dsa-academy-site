---
title: "Dijkstra's Algorithm"
description: "Dijkstra step by step: the heap version, a proof that it is correct, and why one negative edge breaks it. With a visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dijkstra/
chapter: 58
part: "Graphs"
label: Essential
prerequisites: ["shortest-paths-intro","heaps","greedy"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Dijkstra's Algorithm

Non-negative weights, a heap, and the greedy proof.

Chapter 58 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Run **Dijkstra's algorithm**: repeatedly settle the unsettled vertex with the smallest tentative distance and relax its out-edges; trace it by hand with the heap contents.
- Prove it correct for **non-negative weights** with an invariant on the settled set, and show with a counterexample exactly where a **negative edge** breaks the proof.
- Implement it with `heapq` and **lazy deletion** (heapq has no decrease-key), justify `O((V + E) log V)` time and `O(V + E)` space, and know when the `O(V²)` array version is faster.
- Adapt it: **early exit** at a target, **multi-source** starts, **state-space** Dijkstra with extra state dimensions, other monotone path costs (bottleneck, probability), and **counting** shortest paths.
- Explain **A*** (Dijkstra with a consistent heuristic, as reduced weights) and **bidirectional** search with its correct stopping rule [Advanced].

**Builds on:**

- [Shortest Paths: The Problem, BFS and 0-1 BFS](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md): Path weight and `δ(v)`; relaxation (`if dist[u] + w < dist[v]`); Lemma 1 (every estimate is the weight of a real walk, so never below `δ`); the triangle inequality; optimal substructure (prefixes of shortest paths are shortest); parents and path reconstruction; negative edges against negative cycles; and the choice table that sends non-negative weights here. The running example (s, a, b, c, t with `δ` = 0, 3, 1, 4, 7) is reused.
- [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md): `heapq.heappush` and `heappop` in `O(log n)` on a list min-heap; tuples compare element by element, so `(distance, vertex)` orders by distance; and **lazy deletion**: leave an out-of-date entry in the heap and skip it when it is popped, because a binary heap cannot find an entry to change it.
- [Greedy Algorithms and Their Proofs](https://sanoy24.github.io/dsa-academy-site/greedy/index.md): A greedy algorithm makes an irrevocable locally best choice; its proof shows the choice is safe, often by **staying ahead**. Dijkstra's choice (settle the closest unsettled vertex) is proved safe that way here.

## Introduction

Pour water into a network of pipes at the source, where each pipe takes a fixed time to fill. The water front reaches vertices in order of their distance: nothing 7 minutes away is wet before everything 6 minutes away is. **Dijkstra's algorithm** simulates that front. It keeps a set of **settled** vertices whose distances are known, and repeatedly settles the closest vertex not yet settled. Because pipes only add time, the closest unsettled vertex cannot be reached more cheaply through vertices that are farther away.

That one sentence is both the algorithm and the reason it needs non-negative weights: a negative weight would let a far vertex offer a shortcut back. With a binary heap the algorithm runs in `O((V + E) log V)`, fast enough for road networks with millions of junctions, and it is the default answer whenever an interview problem says "cheapest", "fastest" or "least effort" with non-negative costs.

**Predict:** Running example: s→a 4, s→b 1, b→a 2, a→c 1, b→c 5, c→t 3, a→t 6. Dijkstra settles s first. Which vertex is settled third?

**Answer:** a. After s, the tentative distances are a 4 and b 1, so b is settled second. Relaxing b lowers a to 3 and sets c to 6; the smallest unsettled is now **a** (3). Then c (4), then t (7).

## The algorithm: settle the closest unsettled vertex

Dijkstra's algorithm keeps the estimates `dist[v]` of [Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md) (0 for `s`, `∞` elsewhere) and a set `S` of **settled** vertices, initially empty. Each step:

1. Pick the unsettled vertex `u` with the smallest `dist[u]`. If it is `∞`, stop: the rest is unreachable.
2. Settle it: add `u` to `S`. Its distance will never change again.
3. Relax every edge `u → v`: if `dist[u] + w < dist[v]`, lower `dist[v]` and set `parent[v] = u`.

Each vertex is settled once and each edge is relaxed once, when its tail is settled. The only question is how to find the minimum quickly: a binary heap gives `O(log V)` per operation (listing 1), a plain scan gives `O(V)` per step (listing 3). With all weights equal to 1, the vertices settle in BFS layers and Dijkstra computes the same distances as [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) with a costlier queue; 0-1 BFS is the version whose priority queue has only two keys.

```text
directed graph, nodes: s, a, t, c, b
s -> a (4)
s -> b (1)
b -> a (2)
a -> c (1)
b -> c (5)
c -> t (3)
a -> t (6)
highlighted nodes: s, b, a
```

Running example after three settlements: s (0), b (1), a (3). The unsettled estimates are c 4 (through a) and t 9 (through a); c is settled next, which lowers t to 7.

Order of settlement on the running example: s 0, b 1, a 3, c 4, t 7, **non-decreasing** in distance. That order is the heart of the proof.

## Correctness: an invariant on the settled set

Assume every weight is `≥ 0`. The claim is that each vertex is exact at the moment it is settled; since a settled vertex is never changed again, all distances are exact at the end.

> **Theorem (the settled vertex is exact)**
>
> **Invariant:** every settled vertex `x` has `dist[x]` `= δ(x)`. It holds trivially while nothing is settled. The first vertex settled is `s`, with `dist[s]` `= 0 = δ(s)` (no negative weights, so no path to `s` is cheaper than the empty one).
>
> **Step.** Let `u` be the unsettled vertex with the smallest estimate, about to be settled, and suppose for contradiction that `dist[u]` `> δ(u)` (so `u` is reachable). Take a shortest path `P` from `s` to `u`. It starts at the settled vertex `s` and ends at the unsettled `u`, so it has a **first unsettled vertex** `y`, whose predecessor `x` on `P` is settled. When `x` was settled, `dist[x]` `= δ(x)` by the invariant, and the edge `x → y` was relaxed, so `dist[y]` `≤ δ(x) + w(x, y) = δ(y)`; the equality holds because the prefix of `P` up to `y` is a shortest path (optimal substructure). The rest of `P`, from `y` to `u`, has weight `≥ 0` **because weights are non-negative**, so `δ(y) ≤ δ(u)`. Together: `dist[y]` `≤ δ(y) ≤ δ(u) <` `dist[u]`. But `u` was chosen with the smallest estimate among unsettled vertices, so `dist[u]` `≤` `dist[y]`. Contradiction; hence `dist[u]` `= δ(u)`. ∎

**Termination.** If the smallest remaining estimate is `∞`, every unsettled vertex is unreachable: on a path from `s` to a reachable unsettled `v`, the first unsettled vertex has a settled predecessor whose edge was relaxed, so its estimate is finite. So when the algorithm stops, settled vertices are exact and the others have `dist` `= ∞ = δ`.

**As a greedy proof.** The choice "settle the closest" is irrevocable, and the argument is a **stays-ahead** argument ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)): any competing route to `u` has to cross the frontier at some `y`, and at the crossing it is already at least as expensive as Dijkstra's route to `u`; non-negative weights mean it can only fall further behind. A consequence used below: vertices are settled in **non-decreasing** order of distance, since each new estimate is `dist[u] + w ≥ dist[u]`.

## Why one negative edge breaks it

The proof used non-negativity once: "the rest of `P`, from `y` to `u`, has weight `≥ 0`". With a negative edge, a route through a farther vertex can come back cheaper.

> **Four vertices, one negative edge**
>
> Edges s → a (1), s → b (2), b → a (−2), a → t (1). The textbook algorithm settles s, then a at 1 (smaller than b's 2) and relaxes a → t to 2, then b at 2. Relaxing b → a would give a 0, but a is already settled and is never revisited. Output: a 1 and t 2. Truth: a 0 (s → b → a) and t 1. Listing 2 prints both.

```text
directed graph, nodes: s, a, t, b
s -> a (1)
s -> b (2)
b -> a (-2)
a -> t (1)
highlighted nodes: a, t
```

The counterexample. a is settled at 1 before b reveals the route s → b → a of weight 0; t inherits the wrong value.

**The lazy heap version is different, and still not a fix.** Listing 1 does not keep a settled set: it skips an entry only if it is out of date, and it relaxes any edge that improves a distance. On the counterexample it lowers a to 0, pushes it again, re-expands it and fixes t: the answers are right. In fact, with no negative cycle it always ends with correct distances (when the heap is empty no edge is tense, so Lemma 2 applies). But the guarantee that each vertex is expanded once is gone, and with it the running time. On the graph with vertices `0 … n − 1` and edges `i → j` for `i < j`, of weight `2^(n−j)` from 0 and `2^(n−j) − 2^(n−i+1)` from `i ≥ 1` (a DAG, so no negative cycle), it expands vertices `2^(n−1)` times: 16 for `n = 5`, 512 for `n = 10` and 524,288 for `n = 20` (0.64 s, measured), against 20 expansions without negative edges.

So with negative edges: use [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) (`O(V · E)`), or relaxation in topological order if the graph is a DAG. Adding a constant to every weight to make them non-negative does **not** work, because it penalises paths with more edges: s → t of weight 1 against s → a → t of weights `−2` and `2` (total 0). Add 2 to everything and the direct edge (3) beats the two-edge path (4). The correct reweighting uses vertex potentials, not a constant (Johnson's algorithm, [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)).

## The heap version: lazy deletion and its cost

The textbook description lowers a key inside the priority queue ("decrease-key"). Python's `heapq` cannot: it has no way to find an entry in the list. The standard workaround is **lazy deletion**: push a new entry `(new_dist, v)` every time `dist[v]` improves, leave the old one in the heap, and when an entry `(d, u)` is popped with `d > dist[u]`, **skip** it, since `u` was improved after that entry was pushed (listing 1).

- **Each vertex is expanded once.** Entries for `v` are pushed with strictly decreasing distances (only strict improvements push). The heap pops the smallest first, so the first entry popped for `v` carries the final value, and every later entry for `v` has a larger distance and is skipped.
- **At most `E + 1` pushes.** One for the source, and one per successful relaxation; each edge is relaxed once, when its tail is expanded. So the heap never holds more than `E + 1` entries.
- **Time.** At most `E + 1` pushes and pops, each `O(log(E + 1))`, plus `O(V + E)` for the scans. Since `E ≤ V²`, `log E ≤ 2 log V`, so the total is `O((V + E) log V)`. **Space** `O(V + E)` for the heap in the worst case, plus the graph.
- **Measured** on a random directed graph with `V = 10⁵` and `E = 5 × 10⁵` (weights 1 to 100): 1.1 to 1.25 s, with 143,168 pushes, far below the bound `E + 1 = 500,001`, because most relaxations do not improve anything.

**Ties and comparisons.** Entries are tuples, so equal distances compare the vertices next. That is fine for numbers and strings; for objects that do not support `<`, push `(d, counter, v)` with a running counter. **Decrease-key heaps** (an indexed heap with a position map, [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)) keep at most `V` entries; a Fibonacci heap brings the bound to `O(E + V log V)`, which matters in theory and rarely in Python practice [Advanced].

## The O(V²) array version for dense graphs

Without a heap, find the minimum by scanning all unsettled vertices: `O(V)` per step, `V` steps, plus `O(E)` relaxations, so `O(V² + E) = O(V²)` (listing 3). With an adjacency matrix the relaxation step also scans a full row, still `O(V²)`. The comparison with the heap is `V²` against `E log V`:

| graph | heap `O((V + E) log V)` | array `O(V²)` | measured |
| --- | --- | --- | --- |
| sparse, `V = 5000`, `E = 25,000` | ≈ `3 × 10⁵` heap steps | `2.5 × 10⁷` scan steps | heap 0.03 s, array 3.0 s |
| complete, `V = 2000`, random weights | only 12,972 pushes (few improvements) | `4 × 10⁶` | heap 0.6–0.7 s, matrix 1.2–1.4 s |
| complete DAG, `V = 2000`, every edge improves | 1,999,001 pushes | `4 × 10⁶` | heap 12.2 s, matrix 0.94 s |

Theory says: for dense graphs (`E` near `V²`) the array version wins, because `V² < E log V`. Practice adds a twist: the heap only pays for **successful** relaxations, and with random weights few relaxations succeed, so the heap held up even on a complete graph. The last row is built so that every edge improves its head (edge `i → j` of weight `2(n − i) + j`, plus `i → i + 1` of weight 1), and there the array version is 13 times faster. Use the array version when the graph is dense **and** given as a matrix, or when `V` is a few thousand and `E` is near `V²`.

## Early exit, multi-source and single-destination

**Early exit.** For one target `t`, stop when `t` is **popped** (a non-stale entry): by the theorem its distance is then final. Do **not** stop when `t` is first relaxed or pushed: in the running example t is first reached at 9 (through a), and only later lowered to 7 (through c). On a random graph with `V = 10⁵` and `E = 5 × 10⁵`, stopping at a random target expanded about 45,000 vertices on average, out of about 99,000 reachable: about half the work, since the target's position in the settlement order is roughly uniform.

**Multi-source.** For "distance to the nearest of several sources", put every source in the heap at distance 0 (listing 4). This is Dijkstra from a virtual super-source with an edge of weight 0 to each source, the same argument as multi-source BFS. If sources have start costs (a depot that opens late, a server already loaded), give each source its cost as initial distance: the super-source edges carry those weights.

**Single-destination.** "Distance from every vertex to `t`" is Dijkstra from `t` on the **reversed** graph. Problems that combine several of these, such as the mastery challenge, run Dijkstra two or three times and combine the arrays.

## State-space Dijkstra: extra dimensions in the vertex

Many "cheapest route" problems carry extra information that changes what is possible next: coupons left, fuel in the tank, keys collected, edges used so far, the time of day modulo a period. The fix is the same as in BFS: make that information part of the **state**. A state is a pair `(vertex, extra)`, an edge of the state graph is one move with its cost, and Dijkstra runs on the state graph unchanged (listing 5).

- **Count the states.** With `k` coupons, `V(k + 1)` states and up to `2E(k + 1)` transitions: `O(k E log(k V))`. Do this before coding; it is also the complexity answer.
- **Stop at the first popped state whose vertex is the target**, whatever its extra part: it is the cheapest of all target states, because states are popped in non-decreasing cost.
- **Weights must still be non-negative** in the state graph. A free move (weight 0) is fine.
- **Dominance pruning** [Advanced]: a state with more coupons left and no larger cost dominates one with fewer; skipping dominated states is an optimisation, never needed for correctness.

### Other path costs

The proof used only two properties of "weight of a path": extending a path never makes it cheaper, and if `P` is no worse than `Q` then `P` plus an edge is no worse than `Q` plus the same edge. Any path cost with both properties works with the same algorithm, replacing `d + w` by the new combination:

| path cost | combine | goal | example |
| --- | --- | --- | --- |
| sum of weights `≥ 0` | `d + w` | minimise | travel time |
| largest edge on the path (bottleneck) | `max(d, w)` | minimise | path with minimum effort (practice problem 3) |
| product of probabilities in `[0, 1]` | `d * p` | maximise (max-heap: push `-d`) | path with maximum probability (problem 2) |
| smallest edge on the path (widest path) | `min(d, w)` | maximise | maximum bandwidth route |

A product of probabilities can also be turned into a sum: `−log p ≥ 0` for `p ≤ 1`, and maximising a product is minimising the sum of `−log p`. Working with the product directly avoids the logarithms and their rounding.

## Counting shortest paths

To count the shortest paths from `s` to every vertex, keep `ways[v]` alongside `dist[v]`. When `u` is expanded, for each edge `u → v`: if `dist[u] + w < dist[v]`, the old paths to `v` were not shortest, so set `ways[v] = ways[u]`; if it is **equal**, these are additional shortest paths, so `ways[v] += ways[u]` (practice problem 5).

This needs `ways[u]` to be **complete** when `u` is expanded: every predecessor of `u` on a shortest path must have been expanded earlier. With **positive** weights a predecessor `p` has `δ(p) = δ(u) − w < δ(u)`, so it is settled strictly earlier. With **zero-weight** edges a predecessor can have the same distance and be popped later; the count is then wrong (the pitfall section shows a four-vertex example). Zero weights need the counting done afterwards, over the "tight-edge" DAG in order of distance with the zero-weight parts ordered topologically.

## A* and bidirectional search

*Advanced/Optional*

**A*** speeds up a single-pair search by preferring vertices that look closer to the target. It needs a **heuristic** `h(v)`, an estimate of the remaining distance to `t`, and orders the heap by `f(v) = dist(v) + h(v)` instead of `dist(v)` (listing 6). On a grid with unit moves, the Manhattan distance to the target is a natural `h`.

> **A* is Dijkstra on reduced weights**
>
> Call `h` **consistent** if `h(t) = 0` and `h(u) ≤ w(u, v) + h(v)` for every edge (a triangle inequality for the estimate). Define `w′(u, v) = w(u, v) − h(u) + h(v)`, which is `≥ 0` by consistency. Along any path from `s` to `v` the `h` terms telescope: `w′(P) = w(P) − h(s) + h(v)`. So for a fixed end vertex, the order of paths by `w′` is the order by `w`, and Dijkstra with weights `w′` (non-negative, hence correct) settles `v` with `dist′(v) = δ(v) − h(s) + h(v)`, which is exactly A*'s key `f(v)` minus the constant `h(s)`. A consistent heuristic therefore never makes A* wrong, and a vertex popped by A* is final. With `h = 0`, A* is Dijkstra.

How much it helps depends on `h`. Measured on a 300 × 300 grid from the middle of the left edge to the middle of the right edge: with unit moves, Dijkstra expanded 67,351 cells and A* with Manhattan distance 300 (only the straight row, since every other cell has a larger `f`). With random entry costs 1 to 9 the same heuristic (Manhattan times the minimum cost 1) is weak: 84,067 against 72,649 expansions. A heuristic that overestimates (is not admissible) can return a non-shortest path.

**Bidirectional Dijkstra** runs one search forwards from `s` and one backwards from `t` (on the reversed graph), alternating. The tempting stopping rule, "stop when some vertex is settled by both searches", is **wrong**. Undirected triangle: s – t of weight 5, s – m of weight 3, m – t of weight 4. The forward search settles s (0), the backward search t (0), then forward settles m (3), backward settles m (4): m is settled by both, and `3 + 4 = 7`, but the edge s – t gives 5. The correct rule keeps `μ`, the best `s ⇝ t` weight seen so far: whenever an edge `u → v` is relaxed, combine the forward estimate of `u`, `w(u, v)` and the backward estimate of `v`. Stop when the two heap tops sum to at least `μ`; then `μ` is the answer. On road networks each search covers roughly a disc of half the radius, and the area, so the work, drops by about half; the large speed-ups in mapping software come from preprocessing (contraction hierarchies, landmarks), which is beyond this course.

## Strengths, weaknesses and real uses

|  | Dijkstra | alternatives |
| --- | --- | --- |
| weights | non-negative only | negative edges: [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md); DAG: topological order |
| time | `O((V + E) log V)` heap, `O(V²)` array | BFS / 0-1 BFS `O(V + E)` for unit / 0-1 weights |
| single pair | early exit; A* with a good heuristic | bidirectional search |
| all pairs | `V` runs: `O(V (V + E) log V)` | [Floyd-Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md) `O(V³)` for dense graphs |

- **Real uses:** route planning (as the base of A* and contraction hierarchies), link-state routing protocols (OSPF and IS-IS run Dijkstra on the network map at every router), robot and game path-finding (A*), and as a subroutine: Johnson's all-pairs algorithm and min-cost flow both run Dijkstra on reweighted graphs.
- **Relatives:** Prim's minimum spanning tree algorithm has the same structure, with the key "cheapest edge into the tree" instead of "distance from s" ([Minimum Spanning Trees](https://sanoy24.github.io/dsa-academy-site/mst/index.md)). Uniform-cost search in AI is Dijkstra with early exit on an implicit graph.
- **Weaknesses:** no negative weights; one number per path (several criteria need extra state or a different algorithm); and on unweighted or 0/1 graphs it wastes a log factor over BFS.

## See it

*Interactive figure on the page: The running example, step by step. Before each pop, predict which vertex comes next and whether the entry is stale. Highlighted edges form the current shortest-path tree; try your own graph as well.*

```text
directed graph, nodes: s, a, t, c, b
s -> a (4)
s -> b (1)
b -> a (2)
a -> c (1)
b -> c (5)
c -> t (3)
a -> t (6)
highlighted nodes: s, b, a, c, t
```

Dijkstra on the running example settles s 0, b 1, a 3, c 4, t 7 (highlighted: the shortest path to t).

```text
queue, front to back: [(4,a), (4,c), (6,c), (9,t)]
```

The heap right after a is expanded, listed in pop order as (distance, vertex). (4, a) is stale (a was lowered to 3 and already expanded) and so is (6, c) (c was lowered to 4); both are skipped when popped.

```text
directed graph, nodes: s, a, t, b
s -> a (1)
s -> b (2)
b -> a (-2)
a -> t (1)
highlighted nodes: a, t
```

The negative-edge counterexample. The textbook algorithm settles a at 1 and never revisits it after b reveals s → b → a of weight 0.

```text
array: [s:0, b:1, a:3, c:4, t:7]
highlighted indexes: 0, 1, 2, 3, 4
```

Settlement order: distances are non-decreasing, a consequence of the invariant with non-negative weights.

## The code

### Listing 1: Dijkstra with heapq and lazy deletion

```python
import heapq

INF = float('inf')

adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}

def dijkstra(adj, s):
    """Shortest distances from s. Every weight must be >= 0."""
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                     # stale entry: u was improved after this push
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                parent[v] = u
                heapq.heappush(heap, (nd, v))
    return dist, parent

def path_to(parent, s, t):
    path = [t]
    while path[-1] != s:
        p = parent[path[-1]]
        if p is None:
            return None
        path.append(p)
    return path[::-1]

dist, parent = dijkstra(adj, 's')
print(dist)
print(path_to(parent, 's', 't'))
# {'s': 0, 'a': 3, 'b': 1, 'c': 4, 't': 7}
# ['s', 'b', 'a', 'c', 't']
```

- Lines 13–18: Estimates as in chapter 57; the heap starts with the source. An entry `(d, u)` means "u could be reached at cost d when this was pushed".
- Lines 19–22: Pop the smallest entry. If it is larger than the current `dist[u]`, a better entry for `u` was pushed and already popped: skip. Otherwise `u` is being expanded for the first and only time, and `d` `=` `dist[u]` `= δ(u)`.
- Lines 23–28: Relax each out-edge. A strict improvement records the parent and pushes a new entry; the old entry for `v` stays in the heap and will be skipped.
- Lines 31–38: Path reconstruction, unchanged from chapter 57.

### Listing 2: A negative edge: the textbook version is wrong, the lazy version is slow

```python
import heapq

INF = float('inf')

def dijkstra_textbook(adj, s):
    """Settles each vertex once (a done set) and never revisits it."""
    dist = {v: INF for v in adj}
    dist[s] = 0
    done = set()
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if u in done:
            continue
        done.add(u)
        for v, w in adj[u]:
            if v not in done and d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist

def dijkstra_lazy(adj, s):
    """Listing 1 (no done set), also counting expansions."""
    dist = {v: INF for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    expansions = 0
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        expansions += 1
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return dist, expansions

neg = {'s': [('a', 1), ('b', 2)], 'a': [('t', 1)], 'b': [('a', -2)], 't': []}
print(dijkstra_textbook(neg, 's'))
print(dijkstra_lazy(neg, 's'))
# {'s': 0, 'a': 1, 'b': 2, 't': 2}
# ({'s': 0, 'a': 0, 'b': 2, 't': 1}, 5)

def bad_family(n):
    """A DAG on 0..n-1 with negative edges: the lazy version expands 2^(n-1) times."""
    return {i: [(j, 2 ** (n - j) if i == 0 else 2 ** (n - j) - 2 ** (n - i + 1))
                for j in range(i + 1, n)] for i in range(n)}

for n in (5, 10, 15):
    print(n, dijkstra_lazy(bad_family(n), 0)[1])
# 5 16
# 10 512
# 15 16384
```

- Lines 5–20: The textbook version: once a vertex is in `done`, it is never improved. Correct for non-negative weights, where a settled distance cannot be beaten.
- Lines 39–43: It settles a at 1 before b (2) reveals s → b → a of weight 0, so a and t are wrong. The lazy version re-expands a after the improvement and gets the right answer, with 5 expansions for 4 vertices.
- Lines 45–54: An explicit family where the lazy version stays correct but expands vertices `2^(n−1)` times: vertex `i` is expanded `2^(i−1)` times, like the bits of a binary counter. With non-negative weights it would be `n`.

### Listing 3: The O(V²) version on an adjacency matrix

```python
INF = float('inf')

def dijkstra_dense(W, s):
    """W[u][v] is the weight of u -> v, or None. O(V^2) time, no heap."""
    n = len(W)
    dist = [INF] * n
    dist[s] = 0
    done = [False] * n
    for _ in range(n):
        u, best = -1, INF
        for x in range(n):                    # a linear scan replaces the heap
            if not done[x] and dist[x] < best:
                u, best = x, dist[x]
        if u == -1:
            break                             # everything left is unreachable
        done[u] = True
        for v in range(n):
            w = W[u][v]
            if w is not None and best + w < dist[v]:
                dist[v] = best + w
    return dist

# The running example with s, a, b, c, t = 0, 1, 2, 3, 4
N = None
W = [[N, 4, 1, N, N],
     [N, N, N, 1, 6],
     [N, 2, N, 5, N],
     [N, N, N, N, 3],
     [N, N, N, N, N]]
print(dijkstra_dense(W, 0))   # [0, 3, 1, 4, 7]
```

- Lines 9–15: `V` steps, each scanning all `V` vertices for the unsettled minimum: `O(V²)` in total, independent of `E`.
- Lines 16–20: Settle and relax a whole matrix row, another `V` per step. Here a settled vertex is never improved, so negative weights would give wrong answers exactly as in listing 2.

### Listing 4: Early exit, the wrong early exit, and multiple sources

```python
import heapq

INF = float('inf')

adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}

def shortest_to(adj, s, t):
    """Stop as soon as t is popped: its distance is final then."""
    dist = {s: 0}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        if u == t:
            return d
        for v, w in adj[u]:
            if d + w < dist.get(v, INF):
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return INF

def stop_on_first_relax(adj, s, t):
    """WRONG: returns the first estimate t receives."""
    dist = {s: 0}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist.get(v, INF):
                if v == t:
                    return d + w
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return INF

def nearest_source(adj, sources):
    """Distance from the nearest source: every source starts at 0."""
    dist = {v: INF for v in adj}
    heap = []
    for s in sources:
        dist[s] = 0
        heap.append((0, s))
    heapq.heapify(heap)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return dist

print(shortest_to(adj, 's', 't'))           # 7
print(stop_on_first_relax(adj, 's', 't'))   # 9
print(nearest_source(adj, ['s', 'c']))      # {'s': 0, 'a': 3, 'b': 1, 'c': 0, 't': 3}
```

- Lines 13–27: Early exit after the pop. A `dict` with `get` only stores reached vertices, which also suits implicit graphs whose vertex set is never listed.
- Lines 29–43: The wrong version answers the moment t gets its first estimate: 9 through a, before c is settled and lowers it to 7.
- Lines 45–61: Multi-source: all sources at distance 0 in one heap, the super-source argument. t is 3 from c; a is still 3 from s.

### Listing 5: State-space Dijkstra: at most k free edges

```python
import heapq

INF = float('inf')

def cheapest_with_free_edges(n, edges, s, t, k):
    """Directed edges (u, v, w) with w >= 0. Up to k edges may be taken for free.
    A state is (vertex, free edges used so far)."""
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = {(s, 0): 0}
    heap = [(0, s, 0)]
    while heap:
        d, u, used = heapq.heappop(heap)
        if d > dist[(u, used)]:
            continue
        if u == t:
            return d                          # first popped state at t is the cheapest
        for v, w in adj[u]:
            moves = [(d + w, used)]           # pay for the edge
            if used < k:
                moves.append((d, used + 1))   # or use one free pass
            for nd, nused in moves:
                if nd < dist.get((v, nused), INF):
                    dist[(v, nused)] = nd
                    heapq.heappush(heap, (nd, v, nused))
    return -1

edges = [(0, 1, 10), (1, 2, 10), (0, 2, 25), (2, 3, 5)]
print(cheapest_with_free_edges(4, edges, 0, 3, 0))   # 25
print(cheapest_with_free_edges(4, edges, 0, 3, 1))   # 5
print(cheapest_with_free_edges(4, edges, 0, 3, 2))   # 0
```

- Lines 11–12: States are `(vertex, used)`; the heap holds `(cost, vertex, used)`. There are `n(k + 1)` states.
- Lines 17–18: States leave the heap in non-decreasing cost, so the first one at `t` wins, whatever its `used` value.
- Lines 19–26: Each edge gives up to two transitions: pay `w` and keep `used`, or pay 0 and use one pass. Both have non-negative cost, so Dijkstra applies to the state graph.
- Lines 29–32: No pass: 0 → 1 → 2 → 3 costs 25 (ties with the direct edge plus 5). One pass: take 0 → 2 for free, then pay 5. Two passes: free all the way.

### Listing 6: A* on a grid against Dijkstra [Advanced]

```python
import heapq

INF = float('inf')

def grid_search(grid, start, goal, use_heuristic):
    """Unit moves through '.' cells. Returns (distance, cells expanded)."""
    R, C = len(grid), len(grid[0])
    def h(cell):                              # Manhattan distance: consistent for unit moves
        return abs(cell[0] - goal[0]) + abs(cell[1] - goal[1]) if use_heuristic else 0
    g = {start: 0}
    heap = [(h(start), 0, start)]             # (f = g + h, g, cell)
    expanded = 0
    while heap:
        f, d, (r, c) = heapq.heappop(heap)
        if d > g[(r, c)]:
            continue
        expanded += 1
        if (r, c) == goal:
            return d, expanded
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '.':
                if d + 1 < g.get((nr, nc), INF):
                    g[(nr, nc)] = d + 1
                    heapq.heappush(heap, (d + 1 + h((nr, nc)), d + 1, (nr, nc)))
    return -1, expanded

open_grid = ['.' * 41] * 41
print(grid_search(open_grid, (20, 0), (20, 40), False))   # (40, 1241)
print(grid_search(open_grid, (20, 0), (20, 40), True))    # (40, 41)

walled = ['.' * 41] * 10 + ['.' * 20 + '#' + '.' * 20] * 21 + ['.' * 41] * 10
print(grid_search(walled, (20, 0), (20, 40), False))      # (62, 1660)
print(grid_search(walled, (20, 0), (20, 40), True))       # (62, 922)
```

- Lines 8–9: Manhattan distance never overestimates with unit moves and changes by at most 1 per move, so it is consistent: A* stays exact.
- Line 11: The heap orders by `f = g + h`. Ties are broken by smaller `g`, the next tuple element.
- Lines 27–29: On an open grid only the cells of the straight row have the minimum `f = 40`, so A* expands just those 41; Dijkstra expands every cell closer than 40 and some of those tied with the target: 1,241 cells.
- Lines 31–33: A wall in the middle column forces a detour of 22 extra moves round its end. A* still expands fewer cells (922 against 1,660), and both report the same distance.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Dijkstra, binary heap (lazy deletion) | `O(1)` with early exit at the source | `O((V + E) log V)` | `O((V + E) log V)` | `O(V + E)` | At most `E + 1` pushes and pops at `O(log E) = O(log V)` each (since `E ≤ V²`); every vertex expanded once, every edge relaxed once. |
| Dijkstra, array scan | – | – | `O(V²)` | `O(V)` | `V` steps, each scanning `V` vertices for the minimum; relaxations add `O(E) ⊆ O(V²)`. |
| Dijkstra, decrease-key binary heap | – | – | `O((V + E) log V)` | `O(V)` | At most `V` entries; `E` decrease-keys at `O(log V)`. |
| Dijkstra, Fibonacci heap [Advanced] | – | – | `O(E + V log V)` | `O(V)` | Amortised `O(1)` decrease-key, `O(log V)` extract-min. |
| state-space Dijkstra (`k + 1` layers) | – | – | `O(k E log(k V))` | `O(k (V + E))` | `V(k + 1)` states and up to `2E(k + 1)` transitions. |
| lazy version with negative edges | – | – | exponential (`2^(n−1)` expansions on the explicit family) | one heap entry per successful relaxation | A vertex is re-expanded every time it improves; the binary-counter family makes it improve `2^(i−1)` times. |
| path reconstruction | – | – | `O(k)` | `O(k)` | One parent step per edge of the path. |

**Theory against practice.** The heap bound counts every edge as a push, but only successful relaxations push: 143,168 pushes for `E = 5 × 10⁵` on a random graph, 12,972 for `E ≈ 4 × 10⁶` on a random complete graph. That is why the heap beat the `O(V²)` scan on a complete graph with random weights (0.7 s against 1.2 s at `V = 2000`) and lost only when every edge was built to improve (12.2 s against 0.94 s). Early exit saved about half the work for random targets.

## Worked examples

### Dijkstra on the running example, heap by heap

Run listing 1 from s. Show the heap (in pop order) after each expansion and mark the stale entries.

**Step 1.** Start: heap [(0, s)]. Pop s: relax s → a (4) and s → b (1).

```text
queue, front to back: [(1,b), (4,a)]
```

**Step 2.** Pop (1, b): relax b → a: `1 + 2 = 3 < 4`, so a = 3, push (3, a); b → c: c = 6, push (6, c). The old (4, a) stays.

```text
queue, front to back: [(3,a), (4,a), (6,c)]
```

**Step 3.** Pop (3, a): relax a → c: `3 + 1 = 4 < 6`, push (4, c); a → t: t = 9, push (9, t).

```text
queue, front to back: [(4,a), (4,c), (6,c), (9,t)]
```

**Step 4.** Pop (4, a): stale (dist[a] = 3), skip. Pop (4, c): relax c → t: `4 + 3 = 7 < 9`, push (7, t).

```text
queue, front to back: [(6,c), (7,t), (9,t)]
```

**Step 5.** Pop (6, c): stale. Pop (7, t): expand t (no edges). Pop (9, t): stale. Heap empty.

```text
queue, front to back: []
```

**Step 6.** Expanded in order s 0, b 1, a 3, c 4, t 7: non-decreasing. 8 pushes for 7 edges: the bound `E + 1` is met exactly here, since every relaxation succeeded.

```text
directed graph, nodes: s, a, t, c, b
s -> a (4)
s -> b (1)
b -> a (2)
a -> c (1)
b -> c (5)
c -> t (3)
a -> t (6)
highlighted nodes: s, b, a, c, t
```

**Takeaway:** Each vertex is expanded once, at its final distance; stale entries cost a pop each and nothing else.

### Locating the failure with a negative edge

Run the textbook version (listing 2) on s → a (1), s → b (2), b → a (−2), a → t (1), and point to the step of the correctness proof that fails.

**Step 1.** Settle s. Estimates a 1, b 2.

```text
directed graph, nodes: s, a, t, b
s -> a (1)
s -> b (2)
b -> a (-2)
a -> t (1)
highlighted nodes: s
```

**Step 2.** Settle a at 1 (the smaller). Relax a → t: t = 2.

```text
directed graph, nodes: s, a, t, b
s -> a (1)
s -> b (2)
b -> a (-2)
a -> t (1)
highlighted nodes: s, a
```

**Step 3.** Settle b at 2. The edge b → a would give a `2 − 2 = 0`, but a is settled. Then settle t at 2.

**Step 4.** The proof said: any path to a leaves `S = {s}` at a first unsettled vertex `y`, and the rest of the path weighs `≥ 0`. For the path s → b → a, `y` = b with estimate 2 ≥ 1, but the rest (b → a) weighs −2, so the path costs 0 < 1. The step "rest `≥ 0`" is exactly what failed.

**Takeaway:** Non-negativity is used in one place: a path cannot get cheaper after it crosses the frontier. A negative edge breaks exactly that.

### Minimum effort as a bottleneck path

Heights `[[1, 2, 2], [3, 8, 2], [5, 3, 5]]`. The effort of a route is the largest absolute height difference between consecutive cells. Find the minimum effort from the top-left to the bottom-right (practice problem 3).

**Step 1.** Cost of a path = max of its edge differences. Extending a path never lowers a maximum, and max is order-preserving, so Dijkstra applies with `max(d, |Δh|)` in place of `d + w`.

```text
1 2 2
3 8 2
5 3 5
highlighted (row, column): (0, 0)
```

**Step 2.** Pop (0,0) at 0: right (0,1) gets max(0, 1) = 1; down (1,0) gets 2. Pop (0,1) at 1: (0,2) gets max(1, 0) = 1; (1,1) gets 6.

```text
0 1 1
2 6 ·
· · ·
highlighted (row, column): (0, 1) (0, 2)
```

**Step 3.** Pop (0,2) at 1: (1,2) gets max(1, 0) = 1. Pop (1,2) at 1: (2,2) gets max(1, 3) = 3; (1,1) stays 6. Pop (1,0) at 2: (2,0) gets max(2, 2) = 2; (1,1) min(6, 5) = 5.

```text
0 1 1
2 5 1
2 · 3
highlighted (row, column): (1, 2) (1, 0)
```

**Step 4.** Pop (2,0) at 2: (2,1) gets max(2, 2) = 2. Pop (2,1) at 2: (2,2) gets max(2, 2) = 2 < 3, improved. Pop (2,2) at 2: the target, final. Answer **2** (path 1, 3, 5, 3, 5).

```text
0 1 1
2 5 1
2 2 2
highlighted (row, column): (2, 0) (2, 1) (2, 2)
```

**Takeaway:** Dijkstra works for any path cost that never decreases when a path is extended and respects order; bottleneck (max) is the common interview case.

### Counting shortest paths with ties

Undirected roads (all times positive): 0–1 (1), 0–2 (1), 1–3 (1), 2–3 (1), 3–4 (2), 1–4 (3). Count the shortest paths from 0 to 4 with the `ways` rule.

**Step 1.** Expand 0 (dist 0, ways 1): 1 and 2 get dist 1, ways 1 each.

```text
array: [0:0/1, 1:1/1, 2:1/1, 3:∞, 4:∞]
highlighted indexes: 0
```

**Step 2.** Expand 1 (1): 3 gets dist 2, ways 1; 4 gets dist 4, ways 1. Expand 2 (1): the road 2–3 gives `1 + 1 = 2` = dist[3]: **equal**, ways[3] += 1, now 2.

```text
array: [0:0/1, 1:1/1, 2:1/1, 3:2/2, 4:4/1]
highlighted indexes: 3
```

**Step 3.** Expand 3 (2): 3–4 gives `2 + 2 = 4` = dist[4]: equal, ways[4] += ways[3] = 2, now 3.

```text
array: [0:0/1, 1:1/1, 2:1/1, 3:2/2, 4:4/3]
highlighted indexes: 4
```

**Step 4.** Expand 4. Answer: 3 shortest paths of weight 4: 0-1-4, 0-1-3-4, 0-2-3-4. ways[3] was complete when 3 was expanded because both predecessors (1 and 2) have strictly smaller distance and were expanded first.

**Takeaway:** On a strict improvement, reset ways; on a tie, add. Correct when weights are positive, so every predecessor on a shortest path is settled strictly earlier.

## Mistakes and edge cases

### Running Dijkstra with negative weights

The textbook version gives wrong answers (s → a 1, s → b 2, b → a −2: a reported at 1 instead of 0). The lazy version gives right answers but can take exponential time. Check the weights; use Bellman–Ford or a DAG pass when any can be negative.

### Forgetting the stale-entry check

Without `if d > dist[u]: continue`, a vertex is expanded once per entry, and worse, it relaxes its edges with the stale `d`. Using `dist[u]` instead of `d` keeps answers right but still re-scans the adjacency list for every stale entry, up to `E` times per vertex in the worst case.

### Returning when the target is relaxed instead of popped

The first estimate of the target is not final: in the running example it is 9 and the answer is 7 (listing 4 shows both). Only a pop is final.

### "Add a constant to make the weights non-negative"

It favours paths with fewer edges: s → t (1) against s → a → t (−2 + 2 = 0); after adding 2, the direct path (3) beats the other (4). Shifts by a **potential** `p(u) − p(v)` per edge preserve shortest paths (they telescope); constants do not.

### Counting paths with zero-weight edges

With a zero-weight edge, a vertex can be expanded before a predecessor at the same distance, and its count is propagated too early:

```python
import heapq

def count_paths(adj, s, t):
    dist, ways = {s: 0}, {s: 1}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist.get(v, float('inf')):
                dist[v], ways[v] = d + w, ways[u]
                heapq.heappush(heap, (d + w, v))
            elif d + w == dist[v]:
                ways[v] += ways[u]
    return ways.get(t, 0)

# Two shortest paths to t (s-a-t and s-b-a-t, both weight 2), but a is popped before b.
adj = {'s': [('a', 1), ('b', 1)], 'b': [('a', 0)], 'a': [('t', 1)], 't': []}
print(count_paths(adj, 's', 't'))   # 1
```

The heap pops (1, a) before (1, b), so t inherits `ways[a] = 1` before b adds its path. Counting is safe with **positive** weights; with zeros, count afterwards over the tight edges in a valid order.

### Cases to test

- Source equals target (0), unreachable target (sentinel), a vertex with no out-edges.
- Zero-weight edges and zero-weight cycles: strict `<` keeps the algorithm finite and correct.
- Parallel edges with different weights; self-loops (harmless when non-negative).
- Vertices that are not comparable (custom objects) in tied heap entries: push `(d, counter, v)`.
- Very large weights: Python integers do not overflow, but `float('inf')` mixed with large integers is fine only for comparisons.

### Not justifying the complexity or the choice

Say: "weights are non-negative, so Dijkstra; with a binary heap and lazy deletion there are at most `E + 1` pushes, `O(E log V)`". If the graph is unweighted or 0/1, say BFS or 0-1 BFS instead. If a state has extra dimensions, give the state count first.

## Summary

- **Dijkstra:** repeatedly settle the unsettled vertex with the smallest estimate and relax its out-edges. Requires every weight `≥ 0`.
- **Invariant:** every settled vertex is exact. A shortest path to the chosen `u` leaves the settled set at some `y` that already has `dist[y]` `≤ δ(y) ≤ δ(u)` (the rest of the path costs `≥ 0`), so `dist[u]` cannot exceed `δ(u)`. Vertices settle in non-decreasing distance (stays ahead).
- **Negative edge:** the textbook version is wrong (s→a 1, s→b 2, b→a −2 gives a = 1, truth 0); the lazy version is right but can be exponential (`2^(n−1)` expansions). Use Bellman–Ford or a DAG pass. Adding a constant to all weights is wrong.
- **heapq + lazy deletion:** push `(d, v)` on every improvement, skip popped entries with `d > dist[u]`. At most `E + 1` pushes, each vertex expanded once: `O((V + E) log V)` time, `O(V + E)` space.
- **Array version** `O(V²)`: better for dense graphs in the worst case (measured 0.94 s vs 12.2 s at `V = 2000` when every edge improves), worse for sparse (3.0 s vs 0.03 s at `V = 5000`).
- **Early exit** at the target's pop, never at its first relaxation. **Multi-source**: all sources at 0. **Single-destination**: reverse the graph.
- **State-space:** state = (vertex, extra); count states first; first popped state at the target wins. **Other costs:** any monotone, order-preserving path cost (max for effort, product for probability).
- **Counting paths:** reset on `<`, add on `==`; correct for positive weights only. **A***: Dijkstra on `w − h(u) + h(v)` with a consistent `h`; **bidirectional**: stop when the heap tops sum to `≥ μ` [Advanced].

### Templates

#### Dijkstra (heapq, lazy deletion, parents)

```python
import heapq

def dijkstra(adj, s):
    dist = {v: float('inf') for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                parent[v] = u
                heapq.heappush(heap, (d + w, v))
    return dist, parent
```

#### Single target with early exit (implicit graphs)

```python
import heapq

def shortest_to(neighbours, s, t):
    """neighbours(u) yields (v, w) pairs with w >= 0."""
    dist = {s: 0}
    heap = [(0, s)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        if u == t:
            return d
        for v, w in neighbours(u):
            if d + w < dist.get(v, float('inf')):
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return float('inf')
```

#### O(V²) Dijkstra

```python
def dijkstra_dense(W, s):
    n = len(W)
    dist = [float('inf')] * n
    dist[s] = 0
    done = [False] * n
    for _ in range(n):
        u = min((x for x in range(n) if not done[x]), key=dist.__getitem__)
        if dist[u] == float('inf'):
            break
        done[u] = True
        for v in range(n):
            if W[u][v] is not None and dist[u] + W[u][v] < dist[v]:
                dist[v] = dist[u] + W[u][v]
    return dist
```

## Practice problems

### Network delay time

- Level: beginner
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/dijkstra/#pr-dijkstra-network-delay

A network has `n` nodes labelled `1 … n`. `times[i] = [u, v, w]` means a signal sent from `u` reaches `v` after `w` time units (directed). A signal is sent from node `k`. Return the time until **all** nodes have received it, or `−1` if some node never does.

#### Examples

```text
times = [[2, 1, 1], [2, 3, 1], [3, 4, 1]], n = 4, k = 2
=> 2

times = [[1, 2, 1]], n = 2, k = 2
=> -1
```

- Node 1 is never reached from node 2.

#### Constraints

- `1 ≤ n ≤ 100`
- `1 ≤ len(times) ≤ 6000`
- `0 ≤ w ≤ 100`
- no repeated (u, v) pair

#### Hints

1. Each node receives the signal at its shortest-path distance from `k`.
2. Weights are non-negative: Dijkstra from `k`.
3. The answer is the largest distance, or `−1` if any distance is infinite.

#### Brute force

Relax every edge repeatedly until nothing changes (the generic algorithm), then take the maximum.

```python
def network_delay_time(times, n, k):
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[k] = 0
    changed = True
    while changed:
        changed = False
        for u, v, w in times:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
    worst = max(dist[1:])
    return -1 if worst == INF else worst
```

Time: `O(V · E)`. Space: `O(V)`.

#### Optimized solution

Dijkstra from `k` with a heap; the answer is the maximum distance.

```python
import heapq

def network_delay_time(times, n, k):
    adj = [[] for _ in range(n + 1)]
    for u, v, w in times:
        adj[u].append((v, w))
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[k] = 0
    heap = [(0, k)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    worst = max(dist[1:])
    return -1 if worst == INF else worst
```

Time: `O((V + E) log V)`. Space: `O(V + E)`.

#### Why it works

The signal travels along every edge as soon as it arrives at the tail, so it reaches `v` first along the fastest route: at time `δ(k, v)`. All nodes have it at `max over v of δ(k, v)`, and never if some `δ` is infinite. Weights are non-negative, so Dijkstra computes every `δ` (correctness invariant), at most `E + 1` heap operations. The brute force is correct by the no-tense-edge lemma and needs at most `n` sweeps.

### Path with maximum probability

- Level: easy
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/dijkstra/#pr-dijkstra-max-probability

An undirected graph has `n` nodes `0 … n − 1`. Edge `edges[i] = [a, b]` succeeds with probability `succ_prob[i]`. Return the maximum probability of success of a path from `start` to `end` (the product of its edge probabilities), or 0 if there is no path.

#### Examples

```text
n = 3, edges = [[0, 1], [1, 2], [0, 2]], succ_prob = [0.5, 0.5, 0.2], start = 0, end = 2
=> 0.25

n = 3, edges = [[0, 1], [1, 2], [0, 2]], succ_prob = [0.5, 0.5, 0.3], start = 0, end = 2
=> 0.3

n = 3, edges = [[0, 1]], succ_prob = [0.5], start = 0, end = 2
=> 0.0
```

#### Constraints

- `2 ≤ n ≤ 10⁴`
- `0 ≤ len(edges) ≤ 2 × 10⁴`
- `0 ≤ succ_prob[i] ≤ 1`
- `start != end`

#### Hints

1. Multiplying by a number in `[0, 1]` never increases a product. Which property of non-negative weights is that?
2. Run Dijkstra that **maximises**: pop the largest probability first (push `-prob` into `heapq`), and relax with `prob * p`.
3. Return as soon as `end` is popped.

#### Brute force

The generic algorithm with products: keep the best probability per node, sweep all edges in both directions until nothing improves.

```python
def max_probability(n, edges, succ_prob, start, end):
    best = [0.0] * n
    best[start] = 1.0
    changed = True
    while changed:
        changed = False
        for (a, b), p in zip(edges, succ_prob):
            for u, v in ((a, b), (b, a)):
                if best[u] * p > best[v]:
                    best[v] = best[u] * p
                    changed = True
    return best[end]
```

Time: `O(V · E)`. Space: `O(V)`.

#### Optimized solution

Max-probability Dijkstra: a max-heap via negated keys, relax with multiplication.

```python
import heapq

def max_probability(n, edges, succ_prob, start, end):
    adj = [[] for _ in range(n)]
    for (a, b), p in zip(edges, succ_prob):
        adj[a].append((b, p))
        adj[b].append((a, p))
    best = [0.0] * n
    best[start] = 1.0
    heap = [(-1.0, start)]
    while heap:
        neg, u = heapq.heappop(heap)
        prob = -neg
        if prob < best[u]:
            continue                          # stale
        if u == end:
            return prob
        for v, p in adj[u]:
            if prob * p > best[v]:
                best[v] = prob * p
                heapq.heappush(heap, (-best[v], v))
    return 0.0
```

Time: `O((V + E) log V)`. Space: `O(V + E)`.

#### Why it works

Dijkstra's proof needs two things of the path value: extending a path never improves it (here, `prob · p ≤ prob` since `p ≤ 1`), and extension preserves order (`x ≥ y` implies `x · p ≥ y · p` for `p ≥ 0`). With the comparison reversed (larger is better), the same invariant holds: when a node is popped with the largest probability among unsettled nodes, any other path to it leaves the settled set at some node whose value is no larger, and can only shrink afterwards. Equivalently, the weights `−log p ≥ 0` turn the problem into an ordinary shortest path. A popped `end` is final, so returning early is safe. Each path value is computed by multiplying from `start` outwards in the same order in both solutions, so they produce identical floats.

### Path with minimum effort

- Level: medium
- Patterns: Weighted shortest path, Matrix traversal, Binary search on answer
- On the page: https://sanoy24.github.io/dsa-academy-site/dijkstra/#pr-dijkstra-min-effort

`heights` is an `R × C` grid. A route goes from the top-left to the bottom-right cell, moving up, down, left or right. Its **effort** is the largest absolute difference in height between two consecutive cells on it. Return the minimum effort.

#### Examples

```text
[[1, 2, 2], [3, 8, 2], [5, 3, 5]]
=> 2

[[1, 2, 3], [3, 8, 4], [5, 3, 5]]
=> 1
```

- Route 1, 3, 5, 3, 5: differences 2, 2, 2, 2.
- Route 1, 2, 3, 4, 5.

#### Constraints

- `1 ≤ R, C ≤ 100`
- `1 ≤ heights[r][c] ≤ 10⁶`

#### Hints

1. The cost of a route is a maximum, not a sum. Does extending a route ever lower its maximum?
2. Dijkstra with `max(d, abs(h1 - h2))` in place of `d + w`.
3. Alternative: binary search on the answer, checking with BFS whether a route with all differences ≤ mid exists.

#### Brute force

The generic algorithm with max: sweep all cells, relaxing with `max`, until nothing changes.

```python
def minimum_effort_path(heights):
    R, C = len(heights), len(heights[0])
    INF = float('inf')
    eff = [[INF] * C for _ in range(R)]
    eff[0][0] = 0
    changed = True
    while changed:
        changed = False
        for r in range(R):
            for c in range(C):
                if eff[r][c] == INF:
                    continue
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < R and 0 <= nc < C:
                        e = max(eff[r][c], abs(heights[nr][nc] - heights[r][c]))
                        if e < eff[nr][nc]:
                            eff[nr][nc] = e
                            changed = True
    return eff[R - 1][C - 1]
```

Time: `O((RC)²)` worst case. Space: `O(RC)`.

#### Optimized solution

Bottleneck Dijkstra over cells; stop when the target is popped.

```python
import heapq

def minimum_effort_path(heights):
    R, C = len(heights), len(heights[0])
    INF = float('inf')
    eff = [[INF] * C for _ in range(R)]
    eff[0][0] = 0
    heap = [(0, 0, 0)]
    while heap:
        e, r, c = heapq.heappop(heap)
        if e > eff[r][c]:
            continue
        if (r, c) == (R - 1, C - 1):
            return e
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C:
                ne = max(e, abs(heights[nr][nc] - heights[r][c]))
                if ne < eff[nr][nc]:
                    eff[nr][nc] = ne
                    heapq.heappush(heap, (ne, nr, nc))
    return 0
```

Time: `O(RC log(RC))`. Space: `O(RC)`.

#### Why it works

Let the value of a route be the maximum edge difference on it. Extending a route takes a max with a non-negative number, so its value never decreases; and if one route's value is `≤` another's, extending both by the same edge keeps the order (max is monotone). Those are the two facts Dijkstra's proof uses, so the invariant carries over word for word: the popped cell's value is the best over all routes. The grid has `RC` vertices and fewer than `4RC` directed edges. The binary-search alternative is correct because "a route with effort ≤ x exists" is monotone in x, and costs `O(RC log H)` for height range `H`.

### Cheapest trip with at most k discounts

- Level: hard
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/dijkstra/#pr-dijkstra-discounts

`n` cities `0 … n − 1` are joined by undirected highways `[a, b, toll]`. You have `k` discounts; using one on a highway halves its toll (integer division by 2). Each highway can be discounted at most once per use, and each discount is used at most once. Return the minimum total toll from city 0 to city `n − 1`, or `−1` if it cannot be reached.

#### Examples

```text
n = 5, highways = [[0, 1, 4], [2, 1, 3], [1, 4, 11], [3, 2, 3], [3, 4, 2]], k = 1
=> 9

n = 4, highways = [[1, 3, 17], [1, 2, 7], [3, 2, 5], [0, 1, 6], [3, 0, 20]], k = 20
=> 8

n = 4, highways = [[0, 1, 3], [2, 3, 2]], k = 0
=> -1
```

- 0 → 1 (4) → 4 with the discount on 11 (5): 9.
- 0 → 1 (3) → 2 (3) → 3 (2) with three discounts.

#### Constraints

- `2 ≤ n ≤ 1000`
- `1 ≤ len(highways) ≤ 1000`
- `0 ≤ toll ≤ 10⁵`
- `0 ≤ k ≤ n − 1`

#### Hints

1. Where you are does not tell you how many discounts remain. What does?
2. State = (city, discounts used). From each state, a highway gives two moves: pay the toll, or pay `toll // 2` and use a discount (if any remain).
3. Dijkstra over `n (k + 1)` states; the first popped state at city `n − 1` is the answer.

#### Brute force

Enumerate every simple route; on a route, the best use of `k` discounts is on its `k` largest tolls (a discount saves `toll - toll // 2`, which grows with the toll).

```python
def minimum_cost(n, highways, k):
    adj = [[] for _ in range(n)]
    for a, b, toll in highways:
        adj[a].append((b, toll))
        adj[b].append((a, toll))
    best = [float('inf')]
    def go(u, tolls, seen):
        if u == n - 1:
            ordered = sorted(tolls, reverse=True)
            cost = sum(t // 2 for t in ordered[:k]) + sum(ordered[k:])
            best[0] = min(best[0], cost)
            return
        for v, toll in adj[u]:
            if v not in seen:
                seen.add(v)
                go(v, tolls + [toll], seen)
                seen.remove(v)
    go(0, [], {0})
    return -1 if best[0] == float('inf') else best[0]
```

Time: exponential (all simple paths). Space: `O(n)`.

#### Optimized solution

State-space Dijkstra over (city, used).

```python
import heapq

def minimum_cost(n, highways, k):
    adj = [[] for _ in range(n)]
    for a, b, toll in highways:
        adj[a].append((b, toll))
        adj[b].append((a, toll))
    INF = float('inf')
    dist = [[INF] * (k + 1) for _ in range(n)]
    dist[0][0] = 0
    heap = [(0, 0, 0)]                        # (cost, city, discounts used)
    while heap:
        d, u, used = heapq.heappop(heap)
        if d > dist[u][used]:
            continue
        if u == n - 1:
            return d
        for v, toll in adj[u]:
            if d + toll < dist[v][used]:
                dist[v][used] = d + toll
                heapq.heappush(heap, (d + toll, v, used))
            if used < k and d + toll // 2 < dist[v][used + 1]:
                dist[v][used + 1] = d + toll // 2
                heapq.heappush(heap, (d + toll // 2, v, used + 1))
    return -1
```

Time: `O(k E log(k n))`. Space: `O(k n + k E)`.

#### Why it works

**State graph.** A trip that has used `j` discounts so far and is at city `u` can continue exactly as any other such trip, so `(u, j)` captures everything that matters. Every trip from 0 corresponds to a path in the state graph from `(0, 0)` with the same total toll, and back. All transition costs are non-negative (`toll` or `toll // 2`), so Dijkstra on the state graph is correct, and since states are popped in non-decreasing cost, the first popped state at city `n − 1` (with any `j ≤ k`) is the minimum over all `j`. The constraint "each discount on a highway at most once" is automatic for optimal trips, which never repeat a highway (tolls are non-negative, so cutting out a cycle never costs more).

**Brute force.** An optimal trip can be taken simple for the same reason. On a fixed route, using a discount on toll `t` saves `t − ⌊t/2⌋ = ⌈t/2⌉`, which is non-decreasing in `t`, so discounting the `k` largest tolls (or all, if fewer) is optimal for that route; minimising over routes gives the answer.

### Number of ways to arrive at the destination

- Level: interview
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/dijkstra/#pr-dijkstra-count-ways

A city has `n` intersections `0 … n − 1` and undirected roads `[u, v, time]` with `time ≥ 1`. Return the number of different routes from 0 to `n − 1` that take the **shortest** possible time, modulo `10⁹ + 7`.

#### Examples

```text
n = 7, roads = [[0, 6, 7], [0, 1, 2], [1, 2, 3], [1, 3, 3], [6, 3, 3], [3, 5, 1], [6, 5, 1], [2, 5, 1], [0, 4, 5], [4, 6, 2]]
=> 4

n = 2, roads = [[1, 0, 10]]
=> 1
```

- Shortest time 7: 0-6, 0-4-6, 0-1-2-5-6, 0-1-3-5-6.

#### Constraints

- `1 ≤ n ≤ 200`
- `n − 1 ≤ len(roads) ≤ n(n − 1)/2`
- `1 ≤ time ≤ 10⁹`
- the graph is connected; at most one road between two intersections

#### Hints

1. First find the shortest times with Dijkstra. Which roads can lie on a shortest route?
2. Keep `ways[v]`. Strictly better route to `v`: `ways[v] = ways[u]`. Equally good: `ways[v] += ways[u]`.
3. Why is `ways[u]` complete when `u` is popped? Use that every time is at least 1.

#### Brute force

Enumerate every simple route (shortest routes are simple because times are positive), and count those of minimum total time.

```python
def count_paths(n, roads):
    adj = [[] for _ in range(n)]
    for u, v, t in roads:
        adj[u].append((v, t))
        adj[v].append((u, t))
    totals = []
    def go(u, total, seen):
        if u == n - 1:
            totals.append(total)
            return
        for v, t in adj[u]:
            if v not in seen:
                seen.add(v)
                go(v, total + t, seen)
                seen.remove(v)
    go(0, 0, {0})
    return totals.count(min(totals)) % (10**9 + 7)
```

Time: exponential (all simple paths). Space: `O(n)`.

#### Optimized solution

Dijkstra with a `ways` array: reset on a strict improvement, add on a tie.

```python
import heapq

def count_paths(n, roads):
    MOD = 10**9 + 7
    adj = [[] for _ in range(n)]
    for u, v, t in roads:
        adj[u].append((v, t))
        adj[v].append((u, t))
    INF = float('inf')
    dist = [INF] * n
    ways = [0] * n
    dist[0], ways[0] = 0, 1
    heap = [(0, 0)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, t in adj[u]:
            if d + t < dist[v]:
                dist[v] = d + t
                ways[v] = ways[u]
                heapq.heappush(heap, (d + t, v))
            elif d + t == dist[v]:
                ways[v] = (ways[v] + ways[u]) % MOD
    return ways[n - 1]
```

Time: `O((V + E) log V)`. Space: `O(V + E)`.

#### Why it works

A shortest route to `v` ends with an edge `u → v` where `u` is reached by a shortest route and `δ(u) + t = δ(v)` (optimal substructure). So the number of shortest routes satisfies `ways(v) = Σ ways(u)` over such "tight" predecessors `u`. Claim: when `u` is popped (non-stale), `ways[u]` already equals this sum. Every tight predecessor `p` of `u` has `δ(p) = δ(u) − t ≤ δ(u) − 1 < δ(u)`, so it is popped strictly earlier (vertices are popped in non-decreasing distance, and `p` cannot tie with `u`). When each `p` was popped, its edge to `u` was examined and contributed `ways[p]` (and contributions from non-tight predecessors were wiped by later strict improvements). So `ways[u]` is complete, and the contributions it sends onward are correct. Times of 0 would break the "strictly earlier" step (pitfall section).

Next chapter: [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)
