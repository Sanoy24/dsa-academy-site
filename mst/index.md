---
title: "Minimum Spanning Trees: Kruskal and Prim"
description: "Kruskal and Prim explained through the cut property, with proofs, Python code, and what happens when weights tie. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/mst/
chapter: 60
part: "Graphs"
label: Essential
prerequisites: ["union-find","heaps","greedy"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Minimum Spanning Trees: Kruskal and Prim

The cut property and the two classic greedy MST algorithms.

Chapter 60 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define a **spanning tree**, a **minimum spanning tree** (MST) and a **minimum spanning forest**, and know that every spanning tree of a connected graph has exactly `n − 1` edges.
- State and **prove** the **cut property** and the **cycle property** with exchange arguments, and use them to justify any greedy MST algorithm.
- Implement **Kruskal** (sort + union-find) and justify `O(m log m) = O(m log n)`; implement **Prim** with a lazy heap (`O(m log n)`) and the `O(n²)` array version for dense graphs, and choose between them.
- Prove that **distinct weights give a unique MST**, explain what ties change (and what they do not: the multiset of weights is fixed), and handle maximum spanning trees, minimum bottleneck trees and disconnected graphs.
- Explain with a counterexample why a **shortest-path tree is not an MST**, and why MST algorithms accept negative weights while Dijkstra does not.
- Classify edges as **critical** (in every MST) or **pseudo-critical** (in some but not all) [Advanced].

**Builds on:**

- [Union-Find (Disjoint Set Union)](https://sanoy24.github.io/dsa-academy-site/union-find/index.md): You need the disjoint-set structure with union by size and path halving: `find` tells whether an edge's endpoints are already connected, which is Kruskal's whole cycle test. Notation for this chapter: `n = |V|` vertices and `m = |E|` edges (as in graph-basics and chapters 54–56; the shortest-path chapters write V and E).
- [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md): You need `heapq` as a min-heap of tuples and **lazy deletion** (push a new entry instead of decreasing a key, skip stale entries when popped). Prim uses exactly the pattern of [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) with a different key.
- [Greedy Algorithms and Their Proofs](https://sanoy24.github.io/dsa-academy-site/greedy/index.md): You need the **exchange argument** (turn an optimal solution into the greedy one without making it worse). Both MST proofs are exchange arguments. The greedy chapter also mentioned that spanning forests form a *matroid*, which is why greedy-by-weight works here.

## Introduction

A county wants fibre between six towns. Every possible link has a digging cost; a town is served if it is connected to the network through any route. The cheapest network never contains a loop (drop any link of a loop and every town is still connected, for less money), so it is a **tree** touching every town. Among the many such trees, which is cheapest?

Two greedy rules answer it, and both are provably optimal: take the cheapest link that does not create a loop, over and over (**Kruskal**), or grow one network from a town, always adding the cheapest link leaving it (**Prim**). This chapter proves why such short-sighted choices never go wrong here, although greedy fails for so many other problems.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 1 (4)
0 -- 2 (1)
1 -- 2 (2)
1 -- 3 (5)
2 -- 3 (8)
2 -- 4 (10)
3 -- 4 (2)
3 -- 5 (6)
4 -- 5 (3)
```

The running example: 6 vertices, 9 weighted undirected edges. Its minimum spanning tree weighs 13.

**Predict:** The cheapest edge of the running example is 0–2 (weight 1). Must it belong to every minimum spanning tree? Answer yes or no.

**Answer:** yes. **Yes.** Take any spanning tree without 0–2. Adding 0–2 creates a cycle; every other edge on that cycle weighs more than 1, so swapping one out for 0–2 gives a strictly cheaper spanning tree. The same swap argument, generalised to any "cut", proves every MST algorithm in this chapter.

## Spanning trees, MSTs and forests

Let `G` be an **undirected**, connected graph with a weight `w(e)` on each edge. A **spanning tree** is a subset of edges `T` that connects all `n` vertices and has no cycle. Three facts about trees ([Graphs: Vocabulary and Representations](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md)) do all the counting: a tree on `n` vertices has exactly `n − 1` edges; adding any edge to a tree creates exactly one cycle; removing any tree edge splits the tree into exactly two pieces.

The weight of `T` is `w(T) = Σ w(e)` over its edges. A **minimum spanning tree** is a spanning tree of least total weight. There can be several (ties), and the number of spanning trees is huge (the complete graph has `nⁿ⁻²` of them, Cayley's formula), so trying them all is hopeless beyond tiny graphs.

- **Disconnected graphs** have no spanning tree. The analogous object is a **minimum spanning forest**: an MST of every component, with `n − c` edges for `c` components. Kruskal produces it unchanged; Prim must be restarted from a vertex of each component.
- **Weights can be negative or zero.** The algorithms only **compare** weights, never add them along paths, so negative weights need no special care (unlike [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md)). Adding the same constant to every weight changes every spanning tree's weight by `(n − 1) · c`, so it never changes which trees are minimum.
- **Parallel edges and self-loops:** a self-loop is never in a spanning tree, and of parallel edges only the lightest can matter.
- **Directed graphs:** "spanning tree" becomes a rooted **arborescence** (every vertex reachable from a root), and greedy edge choice fails; see the [Advanced] section.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 2 (1)
1 -- 2 (2)
3 -- 4 (2)
4 -- 5 (3)
1 -- 3 (5)
```

The MST of the running example: 0–2 (1), 1–2 (2), 3–4 (2), 4–5 (3), 1–3 (5). Five edges, `n − 1 = 5`, total 13.

## The cut property and the cycle property

A **cut** is a split of the vertices into two non-empty sides `S` and `V − S`. An edge **crosses** the cut if it has one endpoint on each side. Every spanning tree has at least one crossing edge for every cut (otherwise the two sides would be disconnected).

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
1 -- 3 (5)
2 -- 3 (8)
2 -- 4 (10)
highlighted nodes: 0, 1, 2
```

The cut `S = {0, 1, 2}` (highlighted) against `{3, 4, 5}` in the running example. Only the three crossing edges are drawn: 1–3 (5), 2–3 (8), 2–4 (10). The cut property says the lightest, 1–3, is in every MST.

> **Cut property**
>
> **Claim.** Let `e = (u, v)` be a lightest edge crossing some cut `(S, V − S)`. Then some MST contains `e`. If `e` is the **unique** lightest crossing edge, **every** MST contains `e`.
>
> **Proof (exchange).** Let `T` be an MST without `e`. Adding `e` to `T` creates one cycle. That cycle goes from `u ∈ S` to `v ∉ S` along `e` and returns along tree edges, so it must cross the cut a second time, through some tree edge `f ≠ e`. `T′ = T + e − f` is again a spanning tree (removing `f` breaks the only cycle, and connectivity survives because the cycle path replaces `f`). Its weight is `w(T) + w(e) − w(f) ≤ w(T)` because `e` is a lightest crossing edge and `f` crosses. So `T′` is an MST containing `e`. If `e` were the unique lightest, `w(e) < w(f)` and `T′` would be strictly lighter than `T`, a contradiction: no MST can avoid `e`. ∎

> **Cycle property**
>
> **Claim.** If `e` is the **unique** heaviest edge of some cycle `C`, then no MST contains `e`.
>
> **Proof.** Suppose an MST `T` contains `e = (u, v)`. Removing `e` splits `T` into two pieces, a cut with `u` and `v` on different sides. The rest of the cycle, `C − e`, is a path from `u` to `v`, so it crosses that cut through some edge `f ≠ e`, and `w(f) < w(e)`. `T − e + f` is a spanning tree lighter than `T`: contradiction. ∎ (With ties for heaviest, the edge is avoided by **some** MST, not by all.)

**The safe-edge lemma** is what algorithms actually use. Suppose the edges chosen so far, `F`, are contained in some MST, and the cut `(S, V − S)` is crossed by **no** edge of `F`. Then adding a lightest crossing edge `e` keeps `F + e` inside some MST. The proof is the cut-property exchange applied to the MST `T ⊇ F`: the removed edge `f` crosses the cut, so `f ∉ F`, and `T + e − f` still contains `F`. Every greedy MST algorithm is this lemma applied `n − 1` times, with different choices of cut.

## Kruskal: sort the edges, skip the ones that close a cycle

**Algorithm.** Sort the edges by weight. Scan them in order; add an edge if its endpoints are in different components of the edges added so far, and skip it otherwise. [Union-Find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) answers "different components?" with two `find`s and merges them with one `union`. Stop after `n − 1` additions (or at the end of the list, which gives a forest).

> **Why Kruskal is correct**
>
> Invariant: the chosen edges `F` are contained in some MST. Initially `F` is empty. When Kruskal adds `e = (u, v)`, let `S` be the component of `u` in `F`. `v ∉ S` (that is the test), and no edge of `F` leaves `S` (it is a whole component). Every edge crossing this cut that is lighter than `e` was scanned earlier and skipped or added; it cannot have been added (it would be in `F` and cross), and it cannot have been skipped (it had an endpoint outside `S`, so it joined different components at that time, and components only grow, so they were different then too). So `e` is a lightest crossing edge, and the safe-edge lemma keeps the invariant. A skipped edge closes a cycle with edges of `F` and is never needed. At the end, `F` spans each component and is contained in an MST, so it **is** one. ∎

**Cost.** Sorting `m` edges is `O(m log m)`. The scan does `2m` finds and at most `n − 1` unions: `O(m · α(n))`. Total `O(m log m)`. Since a simple graph has `m ≤ n(n − 1)/2 < n²`, `log m < 2 log n`, so `O(m log m) = O(m log n)`; the two forms are the same bound. Sorting dominates: on a random graph with `n = 10⁵`, `m = 5 × 10⁵`, Kruskal took 0.98 s, of which `sorted` alone was 0.49 s. If the edges arrive already sorted (or the weights are small integers you can counting-sort), Kruskal is `O(m · α(n))`.

**Strengths.** Short code; works on an edge list without building adjacency lists; handles disconnected graphs (forest) for free; and its prefix structure answers threshold questions ("which vertices are connected using edges below `L`?", the union-find chapter's mastery challenge). **Weakness:** dense graphs, where `m ≈ n²/2` edges must be stored and sorted.

## Prim: grow one tree from a start vertex

**Algorithm.** Keep a set `S` of vertices already in the tree, starting with any one vertex. Repeatedly add the lightest edge from `S` to a vertex outside `S`, and put that vertex into `S`. The cut is always `(S, V − S)`, no tree edge crosses it (the tree lives inside `S`), so the safe-edge lemma proves every step: **Prim is correct by the cut property directly.**

**Lazy heap version** (listing 2). A min-heap holds candidate edges as `(w, v)`: "vertex `v` can join for cost `w`". Pop the smallest; if `v` is already in the tree the entry is **stale** (a cheaper edge got there first): skip it. Otherwise add `v` with cost `w` and push `(w(v, x), x)` for every neighbour `x` not yet in the tree. Each edge is pushed at most once, from whichever endpoint joins first (the other endpoint is then outside the tree; once both are in, it is never pushed again), so there are at most `m + 1` pushes (measured: exactly `500,001` for `m = 5 × 10⁵`) and as many pops, each `O(log m) = O(log n)`. Total `O(m log n)`, space `O(m)` for the heap.

**Dense array version** (listing 3). Keep `best[v]` = the lightest edge from the tree to `v`. Each of `n` rounds scans all vertices for the smallest `best` (`O(n)`), adds it, and updates `best` from its row of the adjacency matrix (`O(n)`). Total `Θ(n²)`, no heap, no edge list. When `m = Θ(n²)` this beats both `O(m log n)` algorithms. Measured on a complete graph with `n = 2000` (1,999,000 edges): array Prim 0.79 s, Kruskal 2.43 s, lazy-heap Prim 14.0 s. On the sparse graph above the order flips: Kruskal 0.98 s, lazy Prim 2.64 s, and an `O(n²)` scan of `10⁵` vertices would do `10¹⁰` steps.

**Prim versus Dijkstra.** The loop is the same; only the key differs. Dijkstra keys a vertex by `dist[u] + w` (path length from the source); Prim keys it by `w` alone (the cost of the single edge that attaches it). Writing `dist[u] + w` in Prim computes a shortest-path tree, which is a different tree (next section but one).

| Situation | Choose | Why |
| --- | --- | --- |
| Edge list given, sparse or medium | Kruskal | `O(m log m)`, no adjacency lists, forest for free |
| Adjacency lists, sparse | Either; lazy Prim | `O(m log n)`; no sort of all edges up front |
| Dense or implicit complete graph (points in the plane) | Array Prim | `Θ(n²)`, no `n²` edge list to store or sort |
| Edges pre-sorted or tiny integer weights | Kruskal | `O(m · α(n))` after a linear-time sort |

## Uniqueness, ties and what every MST shares

> **Distinct weights ⇒ exactly one MST**
>
> Suppose `T₁ ≠ T₂` are both MSTs and all weights differ. Let `e` be the lightest edge in exactly one of them; say `e ∈ T₁ − T₂`. `T₂ + e` contains a cycle `C`. `C` cannot lie entirely inside `T₁` (trees have no cycles), so `C` has an edge `f ∉ T₁`; `f ≠ e`, so `f ∈ T₂ − T₁`, and since `e` is the lightest edge of the symmetric difference and weights are distinct, `w(f) > w(e)`. Then `T₂ + e − f` is a spanning tree lighter than `T₂`: contradiction. ∎

**With ties there may be several MSTs**: a square with four edges of weight 1 has four, one for each edge left out. Kruskal and Prim then return one of them depending on tie-breaking, and "the" MST of a problem is ambiguous unless the problem says how ties break. What is **not** ambiguous is the total weight, and more:

> **Every MST has the same multiset of edge weights**
>
> Fix any threshold `L` and let `G_{≤L}` be the graph of edges with weight `≤ L`, with `c(L)` components. Claim: every MST `T` has exactly `n − c(L)` edges of weight `≤ L`. Its edges of weight `≤ L` form a forest inside `G_{≤L}`, so there are at most `n − c(L)`. If there were fewer, some edge `e` of `G_{≤L}` would join two different trees of that forest. `T + e` has a cycle through `e`, and the cycle must use an edge `f` of weight `> L` (otherwise `e`'s endpoints were already joined by light tree edges). `T + e − f` is lighter: contradiction. Since the count of edges `≤ L` is fixed for every `L`, the sorted list of weights is the same for every MST. ∎

Consequences used in interviews: the **largest edge** of an MST is the same for all MSTs; and any tie-breaking rule in Kruskal is fine. Checked by enumerating every spanning tree of 3,000 random small graphs with many ties: all MSTs had identical sorted weight lists in every case.

## Maximum spanning trees, bottlenecks and minimax paths

- **Maximum spanning tree:** sort descending (or negate the weights). All proofs go through with "lightest" and "heaviest" swapped. Use it when edges carry capacity or reliability you want to keep.
- **Minimum bottleneck spanning tree:** a spanning tree whose **largest** edge is as small as possible. Every MST is one: its largest edge `e` is the same for all MSTs, and if some spanning tree had all edges lighter than `e`, the graph of edges lighter than `w(e)` would be connected, so an MST would need `n − 1` edges below `w(e)` by the multiset argument, contradicting `e ∈` MST. The converse is false: in a triangle with weights 1, 5, 5, the tree `{5, 5}` has bottleneck 5 like the MST `{1, 5}`, but weight 10 instead of 6.
- **Minimax (bottleneck) path:** among all paths from `u` to `v`, minimise the largest edge. The path between `u` and `v` **in any MST** is optimal. Proof: let `e` be the heaviest edge on the MST path. Removing `e` from the MST cuts it into two sides with `u` and `v` apart; `e` is a lightest edge crossing that cut (a lighter crossing `f` would make `T − e + f` lighter). Every `u`–`v` path crosses that cut, through an edge of weight `≥ w(e)`, so its maximum is `≥ w(e)`. ∎ For one pair, run Kruskal until `u` and `v` become connected; the last edge added is the answer (coding exercise 2).

> **A shortest-path tree is not an MST**
>
> Triangle: `s`–`a` 2, `s`–`b` 2, `a`–`b` 1. The shortest-path tree from `s` keeps both edges out of `s` (distances 2 and 2), weight **4**. The MST takes `a`–`b` (1) and one edge from `s` (2), weight **3**, but in it the path `s → b` costs 3, not 2. Each tree is optimal for its own question: the MST minimises the **sum of tree edges**, the shortest-path tree minimises **each root-to-vertex distance**. Neither is the other in general, and the MST does not even depend on a root.
>
> ```text
> undirected graph, nodes: s, a, b
> s -- a (2)
> s -- b (2)
> a -- b (1)
> ```
>
> The triangle.
>
> ```text
> undirected graph, nodes: s, a, b
> s -- a (2)
> s -- b (2)
> highlighted nodes: s
> ```
>
> Shortest-path tree from `s`: total 4, every distance from `s` optimal.
>
> ```text
> undirected graph, nodes: s, a, b
> s -- a (2)
> a -- b (1)
> highlighted nodes: s
> ```
>
> MST: total 3, but the path from `s` to `b` is 3.

## Critical edges, Borůvka, directed graphs and one-swap neighbours

*Advanced/Optional*

- **Critical and pseudo-critical edges.** An edge is **critical** if it is in every MST (deleting it raises the MST weight or disconnects the graph) and **pseudo-critical** if it is in some MST but not all (forcing it in keeps the weight minimal, but it is not critical). The direct test reruns Kruskal twice per edge, `O(m² α(n))` after one sort (practice problem 4). A linear-time-per-weight-class method contracts the components of lighter edges and runs a bridge search on each class of equal weights: within a class, an edge between different components is critical exactly when it is a **bridge** of the contracted graph ([Bridges and Articulation Points](https://sanoy24.github.io/dsa-academy-site/bridges-articulation/index.md)).
- **Borůvka's algorithm** (1926, the oldest): every component picks its lightest outgoing edge simultaneously (ties broken consistently), all are added, repeat. Each round at least halves the number of components, so there are `O(log n)` rounds of `O(m)`: `O(m log n)`. It parallelises well and is the base of the randomised expected-linear-time MST algorithm (Karger, Klein, Tarjan, 1995).
- **Directed graphs.** The minimum-weight arborescence (every vertex reachable from a root, each non-root with exactly one incoming edge) is not found by Kruskal or Prim: picking the cheapest edge into each vertex can create a cycle that must be contracted and paid for. The Chu–Liu/Edmonds algorithm does this in `O(nm)`.
- **One swap away.** For a fixed MST `T`, the cheapest spanning tree of weight strictly above `w(T)` is always `T + e − f` for one non-tree edge `e` and one tree edge `f` on `e`'s tree cycle. This rests on a matroid theorem (Brualdi, 1969): for any two spanning trees `T`, `T′` there is a bijection `σ` from `T′ − T` to `T − T′` such that each `T + e − σ(e)` is a spanning tree. The mastery challenge proves and uses it.

## See it

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 1 (4)
0 -- 2 (1)
1 -- 2 (2)
1 -- 3 (5)
2 -- 3 (8)
2 -- 4 (10)
3 -- 4 (2)
3 -- 5 (6)
4 -- 5 (3)
```

The running example.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
1 -- 3 (5)
2 -- 3 (8)
2 -- 4 (10)
highlighted nodes: 0, 1, 2
```

A cut and its crossing edges. The lightest crossing edge (1–3, weight 5) is in every MST of this graph.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 2 (1)
1 -- 2 (2)
3 -- 4 (2)
4 -- 5 (3)
1 -- 3 (5)
```

Its MST (weight 13), found identically by Kruskal and by Prim from any start vertex.

```text
array: [0–2·1, 1–2·2, 3–4·2, 4–5·3, 0–1·4, 1–3·5, 3–5·6, 2–3·8, 2–4·10]
```

Kruskal's view: the edges sorted by weight (`u–v·w`). It adds 0–2, 1–2, 3–4, 4–5, skips 0–1 (0 and 1 are already connected through 2), adds 1–3 and stops at `n − 1 = 5` edges.

## The code

### Listing 1: Kruskal with union-find (minimum spanning tree or forest)

```python
def kruskal(n, edges):
    """edges: list of (u, v, w) on vertices 0..n-1. Returns (total, tree_edges).
    If the graph is disconnected, returns a minimum spanning FOREST."""
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]     # path halving
            x = parent[x]
        return x

    total, tree = 0, []
    for u, v, w in sorted(edges, key=lambda e: e[2]):   # lightest first
        ru, rv = find(u), find(v)
        if ru == rv:
            continue                          # u, v already connected: edge closes a cycle
        if size[ru] < size[rv]:
            ru, rv = rv, ru
        parent[rv] = ru                       # union by size
        size[ru] += size[rv]
        total += w
        tree.append((u, v, w))
        if len(tree) == n - 1:
            break                             # a spanning tree is complete
    return total, tree

edges = [(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (2, 4, 10), (3, 4, 2), (3, 5, 6), (4, 5, 3)]
total, tree = kruskal(6, edges)
print(total)                     # 13
print(tree)                      # [(0, 2, 1), (1, 2, 2), (3, 4, 2), (4, 5, 3), (1, 3, 5)]
print(kruskal(4, [(0, 1, 3), (2, 3, -1)]))   # (2, [(2, 3, -1), (0, 1, 3)])
```

- Lines 4–10: Union-find over the vertices: `find` returns a component's root, compressing the path as it goes ([Union-Find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md)).
- Lines 12–13: Sort by weight only, `O(m log m)`. Python's sort is stable, so equal weights keep input order; any tie order gives an MST.
- Lines 14–16: Same root means the endpoints are already connected: adding the edge would close a cycle. By the correctness proof it is never needed.
- Lines 17–22: Different components: merge them (smaller under larger) and take the edge. It is a lightest edge leaving the component of `u`, so the safe-edge lemma applies.
- Lines 23–25: A spanning tree has exactly `n − 1` edges, so stop early. On a disconnected graph the loop simply runs out, and the result is a minimum spanning forest (last line: two components, one edge each; negative weights are fine).

### Listing 2: Prim with a lazy heap: O(m log n)

```python
import heapq

def prim(n, adj, start=0):
    """adj[u] = list of (v, w). Returns the MST weight of start's component
    and the number of vertices it reached."""
    in_tree = [False] * n
    heap = [(0, start)]             # (cost to attach, vertex)
    total = reached = 0
    while heap:
        w, u = heapq.heappop(heap)
        if in_tree[u]:
            continue                # stale entry: u joined earlier, more cheaply
        in_tree[u] = True
        total += w
        reached += 1
        for v, wv in adj[u]:
            if not in_tree[v]:
                heapq.heappush(heap, (wv, v))   # key = this edge alone, not a distance
    return total, reached

edges = [(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (2, 4, 10), (3, 4, 2), (3, 5, 6), (4, 5, 3)]
adj = [[] for _ in range(6)]
for u, v, w in edges:
    adj[u].append((v, w))
    adj[v].append((u, w))
print(prim(6, adj))             # (13, 6)
print(prim(6, adj, start=5))    # (13, 6)
```

- Lines 6–8: The heap starts with the start vertex at cost 0: attaching the first vertex costs nothing.
- Lines 9–12: Pop the cheapest candidate. If its vertex is already in the tree, a cheaper edge attached it earlier; skip. This is lazy deletion instead of decrease-key.
- Lines 13–15: Attach `u` with the popped edge. That edge is a lightest edge crossing the cut (tree, rest): every crossing edge from an attached vertex was pushed, and the heap gave the smallest.
- Lines 16–18: Offer every edge to a vertex outside the tree. Each edge is pushed at most once (from the endpoint that joins first), so the heap sees at most `m + 1` entries.
- Line 19: If `reached < n`, the graph is disconnected and `total` covers only the start's component.
- Lines 26–27: Different start, same weight: the MST does not depend on a root.

### Listing 3: Prim on an adjacency matrix: Θ(n²), no heap

```python
INF = float('inf')

def prim_dense(W):
    """W[u][v] = weight, or INF if no edge. Returns the MST weight, or INF if disconnected."""
    n = len(W)
    best = [INF] * n                # best[v] = lightest edge from the tree to v
    best[0] = 0
    in_tree = [False] * n
    total = 0
    for _ in range(n):
        u = -1
        for v in range(n):          # pick the outside vertex with the smallest best[v]
            if not in_tree[v] and (u == -1 or best[v] < best[u]):
                u = v
        if best[u] == INF:
            return INF              # nothing reachable is left outside the tree
        in_tree[u] = True
        total += best[u]
        for v in range(n):          # u's row may offer cheaper attachments
            if not in_tree[v] and W[u][v] < best[v]:
                best[v] = W[u][v]
    return total

W = [[INF] * 6 for _ in range(6)]
for u, v, w in [(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (2, 4, 10), (3, 4, 2), (3, 5, 6), (4, 5, 3)]:
    W[u][v] = W[v][u] = w
print(prim_dense(W))            # 13
```

- Lines 6–9: `best[v]` replaces the heap: one number per vertex, the cheapest known way to attach it.
- Lines 10–14: Each round scans all `n` vertices for the minimum: `O(n)`, `n` rounds, `Θ(n²)` in total. That is optimal when the matrix itself has `n²` entries.
- Lines 15–16: If the minimum is still infinite, no remaining vertex can be attached: the graph is disconnected.
- Lines 19–21: Only edges out of the newly attached `u` can lower any `best`, so one row update per round keeps every `best[v]` exact.

### Listing 4: Reference: every spanning tree, for checking on small graphs

```python
from itertools import combinations

def is_spanning_tree(n, chosen):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for u, v, w in chosen:
        ru, rv = find(u), find(v)
        if ru == rv:
            return False            # a cycle
        parent[ru] = rv
    return True                     # n - 1 edges, no cycle: connected

def all_msts(n, edges):
    trees = [c for c in combinations(edges, n - 1) if is_spanning_tree(n, c)]
    if not trees:
        return None, []
    best = min(sum(w for _, _, w in t) for t in trees)
    return best, [t for t in trees if sum(w for _, _, w in t) == best]

best, msts = all_msts(6, [(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (2, 4, 10), (3, 4, 2), (3, 5, 6), (4, 5, 3)])
print(best, len(msts))                              # 13 1
best, msts = all_msts(4, [(0, 1, 1), (1, 2, 1), (2, 3, 1), (3, 0, 1)])
print(best, len(msts))                              # 3 4
```

- Lines 3–16: `n − 1` edges without a cycle are automatically connected (a forest with `n − 1` edges has one component).
- Lines 18–23: Try all `C(m, n − 1)` subsets: exponential, but the perfect oracle for testing Kruskal and Prim on random graphs of 6–8 vertices.
- Lines 27–28: The square of equal weights has four MSTs: ties break uniqueness, not the total.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| Kruskal | `O(m log m)` | `O(m log m) = O(m log n)` | `O(n + m)` | The sort dominates; `2m` finds and `n − 1` unions cost `O(m · α(n))`. `m < n²` gives `log m < 2 log n`. Early stop at `n − 1` edges does not avoid the sort. |
| Kruskal, edges pre-sorted | – | `O(m · α(n))` | `O(n)` | Only the union-find work remains. |
| Prim, lazy binary heap | `O(m log n)` | `O(m log n)` | `O(m)` | At most `m + 1` pushes and pops (each edge pushed once, from the endpoint that joins first), each `O(log m) = O(log n)`. |
| Prim, array (dense) | `Θ(n²)` | `Θ(n²)` | `Θ(n)` beyond the matrix | `n` rounds, each a linear scan for the minimum and a linear row update. |
| Borůvka [Advanced] | – | `O(m log n)` | `O(n + m)` | Components at least halve per round; each round is one pass over the edges. |
| brute force over subsets | – | `O(C(m, n − 1) · n)` | `O(n)` | Exponential: only for testing. |

**Theory against practice.** Sparse random graph, `n = 10⁵`, `m = 5 × 10⁵`: Kruskal 0.98 s (sort 0.49 s), lazy Prim 2.64 s. Complete graph, `n = 2000`, `m ≈ 2 × 10⁶`: array Prim 0.79 s, Kruskal 2.43 s, lazy Prim 14.0 s. Both `O(m log n)` algorithms have the same bound, but Kruskal's one big C-level sort beats two million interpreted heap operations. With a Fibonacci heap Prim is `O(m + n log n)` in theory; in practice nobody writes one in Python.

## Worked examples

### Kruskal on the running example

Run listing 1 on the running example. Show every edge in sorted order, whether it is taken, and the components afterwards.

**Step 1.** Sorted: 0–2 (1), 1–2 (2), 3–4 (2), 4–5 (3), 0–1 (4), 1–3 (5), 3–5 (6), 2–3 (8), 2–4 (10).

```text
array: [0–2·1, 1–2·2, 3–4·2, 4–5·3, 0–1·4, 1–3·5, 3–5·6, 2–3·8, 2–4·10]
```

**Step 2.** 0–2: different components, take. `{0, 2}`. 1–2: take, `{0, 1, 2}`. 3–4: take, `{3, 4}`. 4–5: take, `{3, 4, 5}`. Total so far 8, four edges.

**Step 3.** 0–1 (4): `find(0) == find(1)`, both in `{0, 1, 2}`: skip. It is the heaviest edge of the cycle 0–1–2, so the cycle property already ruled it out.

**Step 4.** 1–3 (5): different components, take; everything is one component. Five edges `= n − 1`: stop without looking at 3–5, 2–3, 2–4. Total `1 + 2 + 2 + 3 + 5 = 13`.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 2 (1)
1 -- 2 (2)
3 -- 4 (2)
4 -- 5 (3)
1 -- 3 (5)
```

**Takeaway:** Kruskal is "lightest first, skip cycles". Every skip is justified by the cycle property, every take by the cut property.

### Lazy Prim from vertex 0, with its stale entries

Run listing 2 from vertex 0 on the running example. Show the heap after each attachment.

**Step 1.** Pop (0, 0): attach 0. Push (4, 1), (1, 2). Heap: (1, 2), (4, 1).

**Step 2.** Pop (1, 2): attach 2, total 1. Push (2, 1), (8, 3), (10, 4). Pop (2, 1): attach 1, total 3. Push (5, 3). Heap: (4, 1), (5, 3), (8, 3), (10, 4).

**Step 3.** Pop (4, 1): 1 is already in the tree, **stale**, skip. Pop (5, 3): attach 3, total 8. Push (2, 4), (6, 5).

**Step 4.** Pop (2, 4): attach 4, total 10. Push (3, 5). Pop (3, 5): attach 5, total 13. The heap still holds (6, 5), (8, 3), (10, 4); all are stale and are popped and skipped. Result (13, 6), the same tree as Kruskal's.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 2 (1)
1 -- 2 (2)
3 -- 4 (2)
4 -- 5 (3)
1 -- 3 (5)
```

**Takeaway:** The popped key is the cost of one edge, not a distance. Stale entries are the price of skipping decrease-key, and there are at most `m + 1` entries in total.

### Applying the cut property to settle a tie

Square 0–1–2–3–0 with weights 0–1: 1, 1–2: 2, 2–3: 2, 3–0: 2, plus the diagonal 0–2: 3. Which edges are in every MST, which in some, which in none?

**Step 1.** Cut `{0}` against the rest: crossing edges 0–1 (1), 3–0 (2), 0–2 (3). 0–1 is the unique lightest: **every** MST contains 0–1.

**Step 2.** Cycle 0–1–2–0 (weights 1, 2, 3): 0–2 is its unique heaviest edge, so **no** MST contains 0–2.

**Step 3.** The cycle 0–1–2–3–0 has three edges of weight 2 tied for heaviest. Any two of them with 0–1 make a tree of weight 5, so there are three MSTs, and each of 1–2, 2–3, 3–0 is in some but not all: **pseudo-critical**.

**Step 4.** Check against the multiset theorem: every MST has weights `{1, 2, 2}`. Brute force (listing 4) confirms 3 MSTs of weight 5.

**Takeaway:** Unique lightest across a cut ⇒ in every MST; unique heaviest on a cycle ⇒ in none; ties make edges optional but never change the weights used.

### A minimax path read off the MST, with its proof

In the running example, find the path from 0 to 5 whose largest edge is smallest, and prove no path does better.

**Step 1.** The MST path from 0 to 5 is 0–2 (1), 2–1 (2), 1–3 (5), 3–4 (2), 4–5 (3): its largest edge is 1–3 with weight 5.

**Step 2.** Remove 1–3 from the MST: the sides are `{0, 1, 2}` and `{3, 4, 5}`, exactly the cut of the earlier figure. Crossing edges: 1–3 (5), 2–3 (8), 2–4 (10).

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
1 -- 3 (5)
2 -- 3 (8)
2 -- 4 (10)
highlighted nodes: 0, 1, 2
```

**Step 3.** Every path from 0 to 5 must cross this cut, so it uses an edge of weight at least 5. The MST path achieves 5: it is a minimax path. The path 0–2–3–4–5 has total 14 and maximum 8; 0–2–1–3–5 has total 14 and maximum 6. Minimising the maximum and minimising the sum are different questions; here the MST path (total 13) happens to answer both, which the triangle shows is not guaranteed.

**Step 4.** Kruskal answers it directly: add edges in order until 0 and 5 are connected. That happens at 1–3, the fifth edge added, weight 5 (coding exercise 2).

**Takeaway:** The MST answers "smallest possible largest edge" for every pair at once, via the cut that removing the path's heaviest edge creates.

## Mistakes and edge cases

### Prim with a Dijkstra key

Pushing `(dist[u] + w, v)` instead of `(w, v)` builds a shortest-path tree. On the triangle `s`–`a` 2, `s`–`b` 2, `a`–`b` 1 it returns weight 4 instead of 3. The key is the cost of the **single edge** that attaches `v`.

### Forgetting the stale-entry check

Without `if in_tree[u]: continue`, a vertex can be "attached" twice and its cost added twice: on the running example every stale entry is counted as well and the total comes out as 46 instead of 13 (measured). Lazy heaps always need the check.

### Assuming the graph is connected

Kruskal on a disconnected graph quietly returns a forest with fewer than `n − 1` edges; lazy Prim returns the weight of one component. If the problem asks for a spanning tree, check `len(tree) == n - 1` (or `reached == n`) and return the "impossible" value otherwise.

### "The MST contains the shortest path between any two vertices"

False (the triangle). What it does contain is a **minimax** path between any two vertices. Shortest paths need [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) or [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md).

### "Negative weights break MST algorithms"

They do not: only comparisons are used, and shifting all weights by a constant shifts every spanning tree by the same amount. Negative weights break Dijkstra because it adds weights along paths and assumes extending a path never makes it shorter.

### Ties, parallel edges, self-loops, n = 1

- Ties: any order is correct, but the returned tree may differ from an expected one; compare totals, or follow the stated tie rule.
- Parallel edges: Kruskal sees the lighter first and skips the rest automatically; in a matrix keep the minimum.
- Self-loops: `find(u) == find(u)`, always skipped.
- `n = 1`: the MST is empty with weight 0, and `taken == n - 1` already holds before any edge; make sure "impossible" checks do not misfire.

### Not justifying the greedy, or picking the wrong algorithm for dense input

Say the reason: "each added edge is the lightest across a cut that the current tree does not cross, so by the cut property it is safe". Then size the input: for `n` points with all pairs as edges (`n²/2` of them), build no edge list and run the `O(n²)` array Prim; for an edge list of a sparse graph, Kruskal at `O(m log m)`.

## Summary

- **Spanning tree:** `n − 1` edges, connected, acyclic. **MST:** least total weight. Disconnected ⇒ minimum spanning **forest** (`n − c` edges). Undirected only; directed needs arborescences (Chu–Liu/Edmonds).
- **Cut property:** a lightest edge across any cut is in some MST (unique lightest ⇒ every MST). **Cycle property:** the unique heaviest edge of a cycle is in no MST. Both by exchange: add one edge, remove another on the cycle.
- **Safe-edge lemma:** if the chosen edges lie in some MST and do not cross the cut, adding a lightest crossing edge keeps that. Kruskal and Prim are this lemma with different cuts.
- **Kruskal:** sort edges, union-find, skip edges inside one component. `O(m log m) = O(m log n)` (sort dominates), forest for free.
- **Prim:** grow from one vertex; key = **single edge weight**, not distance. Lazy heap: `≤ m + 1` pushes, `O(m log n)`. Array: `Θ(n²)`, best for dense or implicit complete graphs (0.79 s vs 2.43 s Kruskal vs 14 s lazy Prim at `n = 2000` complete).
- **Uniqueness:** distinct weights ⇒ one MST. Ties ⇒ maybe many, but all share the same sorted weight list. Negative weights are fine; shifting all weights changes nothing.
- **Variants:** max spanning tree (sort descending); every MST is a minimum bottleneck tree; the MST path is a **minimax** path for every pair. A shortest-path tree is **not** an MST (triangle 2, 2, 1: 4 vs 3).
- **[Advanced]** critical (in every MST) / pseudo-critical (in some) via Kruskal with the edge skipped / forced; Borůvka `O(m log n)`; second-best MST is one swap away.

### Templates

#### Kruskal

```python
parent = list(range(n))

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

total = taken = 0
for u, v, w in sorted(edges, key=lambda e: e[2]):
    ru, rv = find(u), find(v)
    if ru != rv:
        parent[ru] = rv
        total += w
        taken += 1
connected = taken == n - 1
```

#### Prim (lazy heap)

```python
import heapq
in_tree, heap, total = [False] * n, [(0, 0)], 0
while heap:
    w, u = heapq.heappop(heap)
    if in_tree[u]:
        continue
    in_tree[u] = True
    total += w
    for v, wv in adj[u]:
        if not in_tree[v]:
            heapq.heappush(heap, (wv, v))
```

## Practice problems

### Connecting cities with minimum cost

- Level: beginner
- Patterns: Union-Find, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/mst/#pr-mst-connecting-cities

Cities are numbered `1 … n`. `connections[i] = [x, y, cost]` is a possible two-way road. Return the minimum total cost to connect all cities, or `−1` if it is impossible.

#### Examples

```text
n = 3, connections = [[1, 2, 5], [1, 3, 6], [2, 3, 1]]
=> 6

n = 4, connections = [[1, 2, 3], [3, 4, 4]]
=> -1
```

- Take 2–3 (1) and 1–2 (5).

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `0 ≤ len(connections) ≤ 10⁴`
- `0 ≤ cost ≤ 10⁵`

#### Hints

1. The cheapest network that connects everything has no cycle. What is it called?
2. Kruskal: sort roads by cost, take a road when its cities are not yet connected.
3. Count the roads taken: exactly `n − 1` means everything is connected.

#### Brute force

Try every set of `n − 1` roads; keep the cheapest that has no cycle (hence connects everything).

```python
from itertools import combinations

def minimum_cost(n, connections):
    best = -1
    for chosen in combinations(connections, n - 1):
        parent = list(range(n + 1))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for x, y, _ in chosen:
            rx, ry = find(x), find(y)
            if rx == ry:
                ok = False
                break
            parent[rx] = ry
        if ok:
            cost = sum(c for _, _, c in chosen)
            if best == -1 or cost < best:
                best = cost
    return best
```

Time: `O(C(m, n − 1) · n)`, exponential. Space: `O(n)`.

#### Optimized solution

Kruskal with union-find; return −1 unless `n − 1` roads were taken.

```python
def minimum_cost(n, connections):
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = taken = 0
    for x, y, cost in sorted(connections, key=lambda c: c[2]):
        rx, ry = find(x), find(y)
        if rx != ry:
            parent[rx] = ry
            total += cost
            taken += 1
            if taken == n - 1:
                break
    return total if taken == n - 1 else -1
```

Time: `O(m log m)`. Space: `O(n + m)`.

#### Why it works

A cheapest connecting network is a spanning tree (a cycle can lose its most expensive road and stay connected), so the answer is the MST weight. Kruskal is correct by the cut property. If fewer than `n − 1` roads join different components after all roads are scanned, the graph has more than one component and no answer exists. For `n = 1` the loop takes nothing, and `0 = n − 1` roads gives cost 0.

### Min cost to connect all points

- Level: easy
- Patterns: Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/mst/#pr-mst-min-cost-points

`points[i] = [x, y]`. Connecting two points costs their Manhattan distance `|x₁ − x₂| + |y₁ − y₂|`. Return the minimum cost to connect all points.

#### Examples

```text
points = [[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]
=> 20

points = [[3, 12], [-2, 5], [-4, 1]]
=> 18
```

#### Constraints

- `1 ≤ n ≤ 1000`
- `−10⁶ ≤ x, y ≤ 10⁶`
- points are distinct

#### Hints

1. This is an MST of the complete graph on the points. How many edges does it have?
2. With `n²/2` edges, which MST algorithm avoids building and sorting them?
3. Array Prim: keep `best[i]` = cheapest connection of point `i` to the tree; compute distances on the fly.

#### Brute force

Build all `n(n − 1)/2` edges, sort them, run Kruskal.

```python
def min_cost_connect_points(points):
    n = len(points)
    edges = []
    for i in range(n):
        for j in range(i):
            d = abs(points[i][0] - points[j][0]) + abs(points[i][1] - points[j][1])
            edges.append((d, i, j))
    edges.sort()
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for d, i, j in edges:
        ri, rj = find(i), find(j)
        if ri != rj:
            parent[ri] = rj
            total += d
    return total
```

Time: `O(n² log n)`. Space: `O(n²)`.

#### Optimized solution

Array Prim on the implicit complete graph: `Θ(n²)` time, `O(n)` memory, no edge list.

```python
def min_cost_connect_points(points):
    n = len(points)
    INF = float('inf')
    best = [INF] * n
    best[0] = 0
    in_tree = [False] * n
    total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not in_tree[i]), key=best.__getitem__)
        in_tree[u] = True
        total += best[u]
        ux, uy = points[u]
        for v in range(n):
            if not in_tree[v]:
                d = abs(ux - points[v][0]) + abs(uy - points[v][1])
                if d < best[v]:
                    best[v] = d
    return total
```

Time: `Θ(n²)`. Space: `O(n)`.

#### Why it works

Connecting all points cheaply is the MST of the complete graph with Manhattan weights. Array Prim is correct by the cut property (each attached point is the cheapest across the cut tree / rest, since `best` holds the exact cheapest connection of every outside point). The complete graph has `m = n(n − 1)/2`, so `Θ(n²)` is linear in the number of edges, better than any method that sorts them. Measured at `n = 2000` random points: Prim 1.12 s and `O(n)` memory; Kruskal on all pairs 5.58 s and two million stored edges.

### Optimize water distribution in a village

- Level: medium
- Patterns: Union-Find, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/mst/#pr-mst-water-distribution

Houses are numbered `1 … n`. Building a well at house `i` costs `wells[i − 1]`; `pipes[j] = [a, b, cost]` lays a two-way pipe. Every house must get water, either from its own well or through pipes from a house that does. Return the minimum total cost.

#### Examples

```text
n = 3, wells = [1, 2, 2], pipes = [[1, 2, 1], [2, 3, 1]]
=> 3

n = 2, wells = [1, 1], pipes = [[1, 2, 1], [1, 2, 2]]
=> 2
```

- Well at 1 (1), pipes 1–2 and 2–3 (1 + 1).

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `0 ≤ len(pipes) ≤ 10⁴`
- `0 ≤ costs ≤ 10⁵`

#### Hints

1. Wells are not edges. Could you make them edges?
2. Add a virtual house 0, "the water source". A well at `i` is an edge 0–`i` with cost `wells[i − 1]`.
3. Now every house must be connected to vertex 0: an MST on `n + 1` vertices.

#### Brute force

With the virtual vertex 0, try every set of `n` edges (wells and pipes) and keep the cheapest spanning tree on `0 … n`.

```python
from itertools import combinations

def min_cost_to_supply_water(n, wells, pipes):
    edges = [(0, i + 1, c) for i, c in enumerate(wells)] + [tuple(p) for p in pipes]
    best = None
    for chosen in combinations(edges, n):
        parent = list(range(n + 1))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for a, b, _ in chosen:
            ra, rb = find(a), find(b)
            if ra == rb:
                ok = False
                break
            parent[ra] = rb
        if ok:
            cost = sum(c for _, _, c in chosen)
            best = cost if best is None else min(best, cost)
    return best
```

Time: `O(C(n + p, n) · n)`, exponential. Space: `O(n + p)`.

#### Optimized solution

Kruskal on the `n + 1` vertices with `n` well edges from the virtual source plus the pipes.

```python
def min_cost_to_supply_water(n, wells, pipes):
    edges = [(c, 0, i + 1) for i, c in enumerate(wells)] + [(c, a, b) for a, b, c in pipes]
    edges.sort()
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = taken = 0
    for c, a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            total += c
            taken += 1
            if taken == n:
                break
    return total
```

Time: `O((n + p) log(n + p))`. Space: `O(n + p)`.

#### Why it works

**Reduction.** A valid plan is a set of wells and pipes in which every house is joined by pipes to a house with a well. Replace each well at `i` by the edge 0–`i`: a plan is valid exactly when every house is connected to vertex 0, with the same cost. A cheapest such edge set has no cycle (drop the costliest edge of a cycle: still connected, no more expensive, since costs are `≥ 0`), so it is a spanning tree of the `n + 1` vertices, and the minimum is the MST weight. The well edges guarantee connectivity, so `n` edges are always found.

### Find critical and pseudo-critical edges in an MST

- Level: hard
- Patterns: Union-Find, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/mst/#pr-mst-critical-edges

A connected weighted undirected graph has vertices `0 … n − 1` and `edges[i] = [a, b, w]`. An edge is **critical** if deleting it increases the MST weight (or disconnects the graph); it is **pseudo-critical** if it appears in some MST but is not critical. Return `[critical, pseudo]`, two lists of edge indices in increasing order.

#### Examples

```text
n = 5, edges = [[0, 1, 1], [1, 2, 1], [2, 3, 2], [0, 3, 2], [0, 4, 3], [3, 4, 3], [1, 4, 6]]
=> [[0, 1], [2, 3, 4, 5]]

n = 4, edges = [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 1]]
=> [[], [0, 1, 2, 3]]
```

#### Constraints

- `2 ≤ n ≤ 100`
- `1 ≤ m ≤ min(200, n(n − 1)/2)`
- no parallel edges

#### Hints

1. Compute the MST weight `W` once. How does it change if an edge is forbidden? If it is forced in first?
2. Critical: Kruskal without the edge gives weight `> W` or fails to connect.
3. Pseudo-critical: not critical, and Kruskal that takes the edge first still reaches `W`.

#### Brute force

Enumerate every spanning tree; among the minimum ones, an edge in all of them is critical, in some but not all pseudo-critical.

```python
from itertools import combinations

def find_critical_and_pseudo(n, edges):
    indexed = list(range(len(edges)))
    best, msts = None, []
    for chosen in combinations(indexed, n - 1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        ok = True
        for i in chosen:
            ra, rb = find(edges[i][0]), find(edges[i][1])
            if ra == rb:
                ok = False
                break
            parent[ra] = rb
        if ok:
            w = sum(edges[i][2] for i in chosen)
            if best is None or w < best:
                best, msts = w, [set(chosen)]
            elif w == best:
                msts.append(set(chosen))
    critical = [i for i in indexed if all(i in t for t in msts)]
    pseudo = [i for i in indexed if i not in critical and any(i in t for t in msts)]
    return [critical, pseudo]
```

Time: `O(C(m, n − 1) · n)`, exponential. Space: proportional to the number of MSTs.

#### Optimized solution

Sort once. For each edge run Kruskal twice: once skipping it (critical test), once taking it first (pseudo-critical test).

```python
def find_critical_and_pseudo(n, edges):
    order = sorted(range(len(edges)), key=lambda i: edges[i][2])

    def mst_weight(skip=-1, force=-1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        total = taken = 0
        if force != -1:
            a, b, w = edges[force]
            parent[find(a)] = find(b)
            total, taken = w, 1
        for i in order:
            if i == skip:
                continue
            a, b, w = edges[i]
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[ra] = rb
                total += w
                taken += 1
        return total if taken == n - 1 else float('inf')

    base = mst_weight()
    critical, pseudo = [], []
    for i in range(len(edges)):
        if mst_weight(skip=i) > base:
            critical.append(i)
        elif mst_weight(force=i) == base:
            pseudo.append(i)
    return [critical, pseudo]
```

Time: `O(m log m + m² · α(n))`. Space: `O(n + m)`.

#### Why it works

**Critical.** `e` is in every MST iff no MST avoids it iff the best spanning tree of `G − e` is heavier than `W` (or does not exist). Kruskal on `G − e` computes exactly that best tree.

**Pseudo-critical.** `e` is in some MST iff the lightest spanning tree **containing** `e` weighs `W`. Kruskal started from the forest `{e}` computes that lightest tree: the safe-edge lemma holds for any starting forest contained in some optimal tree of the constrained problem, and the constrained problem is an MST of the graph with `e` contracted, plus `w(e)`. If that weight is `W` and `e` is not critical, `e` is in some but not all MSTs. Each of the `2m + 1` Kruskal runs reuses the one sorted order: `O(m · α(n))` each.

### Remove max number of edges to keep the graph fully traversable

- Level: interview
- Patterns: Union-Find, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/mst/#pr-mst-remove-max-edges

Nodes `1 … n`. Each edge `[type, u, v]` is usable by Alice only (type 1), Bob only (type 2) or both (type 3). Return the maximum number of edges you can remove so that Alice and Bob can each still reach every node from every node, or `−1` if that is impossible even with all edges.

#### Examples

```text
n = 4, edges = [[3, 1, 2], [3, 2, 3], [1, 1, 3], [1, 2, 4], [1, 1, 2], [2, 3, 4]]
=> 2

n = 4, edges = [[3, 1, 2], [3, 2, 3], [1, 1, 4], [2, 1, 4]]
=> 0

n = 4, edges = [[3, 2, 3], [1, 1, 2], [2, 3, 4]]
=> -1
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ len(edges) ≤ min(10⁵, 3n(n − 1)/2)`
- no duplicate `(type, u, v)`

#### Hints

1. Removing the most edges = keeping the fewest. Think of a spanning tree with weights: a shared edge serves two people.
2. Greedy: take type-3 edges first, in one union-find shared by both, then type 1 in Alice's copy and type 2 in Bob's.
3. Each person needs exactly `n − 1` useful edges; count the edges you kept.

#### Brute force

Try keeping subsets of edges from the smallest size up; the first subset that connects both people gives the answer `m − size`.

```python
from itertools import combinations

def max_num_edges_to_remove(n, edges):
    def connected(kept, who):
        parent = list(range(n + 1))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        comps = n
        for t, u, v in kept:
            if t == 3 or t == who:
                ru, rv = find(u), find(v)
                if ru != rv:
                    parent[ru] = rv
                    comps -= 1
        return comps == 1

    m = len(edges)
    for size in range(m + 1):
        for kept in combinations(edges, size):
            if connected(kept, 1) and connected(kept, 2):
                return m - size
    return -1
```

Time: `O(2ᵐ · m)`, exponential. Space: `O(n + m)`.

#### Optimized solution

Two union-finds. Shared (type 3) edges first, applied to both; then each person's own edges. Keep an edge only if it merges something.

```python
def max_num_edges_to_remove(n, edges):
    def make():
        parent = list(range(n + 1))

        def union(a, b):
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            while parent[b] != b:
                parent[b] = parent[parent[b]]
                b = parent[b]
            if a == b:
                return False
            parent[a] = b
            return True
        return union

    alice, bob = make(), make()
    kept = joins_a = joins_b = 0
    for t, u, v in edges:
        if t == 3:
            a, b = alice(u, v), bob(u, v)    # call both: no short-circuit
            if a or b:
                kept += 1
            joins_a += a
            joins_b += b
    for t, u, v in edges:
        if t == 1 and alice(u, v):
            kept += 1
            joins_a += 1
        elif t == 2 and bob(u, v):
            kept += 1
            joins_b += 1
    if joins_a != n - 1 or joins_b != n - 1:
        return -1
    return len(edges) - kept
```

Time: `O(m · α(n))`. Space: `O(n)`.

#### Why it works

Alice needs a spanning tree of the type-1/3 edges, Bob one of the type-2/3 edges; the kept set is their union, of size `2(n − 1) − s` where `s` is the number of type-3 edges used by both trees. So we must **maximise** `s`. Taking type-3 edges first with union-find builds a spanning forest `F` of the type-3 graph, of the maximum possible size `n − c₃` (any forest of shared edges has at most that many). Both people can extend `F` to a spanning tree using their own edges (spanning forests of a graph are a matroid: any forest extends to a spanning tree of the whole graph), so `s = n − c₃` is achieved, and no kept set can do better. This is Kruskal with two weight classes: shared edges are "cheaper" because one edge serves two trees. During the first loop both structures have seen exactly the same edges, so a type-3 edge merges in Alice's structure exactly when it merges in Bob's; `a or b` is just defensive. Feasibility: each person must reach `n − 1` merges, otherwise return `−1`.

Next chapter: [Strongly Connected Components](https://sanoy24.github.io/dsa-academy-site/scc/index.md)
