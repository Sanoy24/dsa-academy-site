---
title: "Shortest Paths: The Problem, BFS and 0-1 BFS"
description: "What shortest path means, relaxation, why BFS fails on weights, 0-1 BFS, and which algorithm fits which graph. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/
chapter: 57
part: "Graphs"
label: Essential
prerequisites: ["bfs"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Shortest Paths: The Problem, BFS and 0-1 BFS

What "shortest" means and which algorithm fits which graph.

Chapter 57 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State the **weighted shortest-path problem** precisely: the weight of a path, the distance `δ(s, v)`, the value `∞` for unreachable vertices and `−∞` when a negative cycle interferes, and the single-source, single-pair, single-destination and all-pairs variants.
- Use **relaxation** and the **triangle inequality** `δ(v) ≤ δ(u) + w(u, v)` as the common core of every shortest-path algorithm, and prove that estimates which are never too low and have **no tense edge** are exactly the distances.
- Prove **optimal substructure** (every subpath of a shortest path is a shortest path) by cut and paste, use it to justify parent pointers and path reconstruction, and show why the longest *simple* path does not have it.
- Show with a counterexample why **BFS fails on weighted graphs**, and fix the special cases in `O(V + E)`: **edge splitting** for tiny integer weights, **0-1 BFS** for weights 0 and 1, and **relaxation in topological order** for DAGs with any weights.
- Distinguish **negative edges** from **negative cycles**, and choose the right algorithm for a graph from its weights and shape: BFS, 0-1 BFS, DAG relaxation, Dijkstra, Bellman–Ford or Floyd–Warshall.

**Builds on:**

- [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md): BFS with `dist`/`parent` maps and path reconstruction by walking parents; the layer invariant (vertices leave the queue in non-decreasing distance) and the proof that BFS computes fewest-edge distances; the lazy "skip a popped entry that is out of date" pattern; and the 0-1 BFS deque invariant (front for weight 0, back for weight 1), which this chapter reuses rather than re-proves. As there, `V` and `E` are the numbers of vertices and edges, and adjacency lists come from [Graphs: Vocabulary and Representations](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md); here each list entry is a pair `(v, w)`: an edge to `v` of weight `w`.

## Introduction

A delivery app has to get a courier from the depot to a customer. The road map is a graph: junctions are vertices, road segments are directed edges, and each edge carries a **weight**, the minutes it takes to drive. The question is not "fewest road segments" but "fewest minutes". A route with four short segments can beat a route with two long ones, and that single fact is why the breadth-first search of the last chapters is no longer enough.

Weights can stand for many things: distance, time, money, risk, the probability of failure (through a logarithm), even a profit written as a negative cost. Negative weights are where the subject gets subtle: a cycle whose weights add up to less than zero lets a path become as cheap as you like, and then "the shortest path" no longer exists. This chapter sets up the problem, the one operation every algorithm uses (**relaxation**), the facts that make the algorithms correct, the easy cases you can solve in linear time, and a map of which algorithm to reach for. [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) and [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) come next.

**Predict:** Edges: s→a costs 4, s→b 1, b→a 2, a→c 1, b→c 5, c→t 3, a→t 6. What is the cheapest cost from s to t?

**Answer:** 7. The cheapest route is s → b → a → c → t: `1 + 2 + 1 + 3 = 7`. The route with the fewest edges, s → a → t, costs `4 + 6 = 10`; that is what BFS would pick.

## The problem: weights, path weight and distance

A **weighted graph** gives every edge `(u, v)` a number `w(u, v)`. The **weight of a path** `v₀ → v₁ → … → vₖ` is the sum of its edge weights, `w(v₀, v₁) + … + w(vₖ₋₁, vₖ)`; a path of one vertex weighs 0. The **distance** `δ(s, v)` is the smallest weight of any path from `s` to `v`. When the source is fixed we write `δ(v)`. Two special values complete the definition:

- `δ(v) = ∞` if no path from `s` reaches `v`. This is the normal state of a vertex in another component, not an error.
- `δ(v) = −∞` if some path from `s` to `v` can pass through a **negative cycle**, a cycle whose weights sum to less than zero. Going round it once more always makes the path cheaper, so there is no smallest weight. The section on negative weights returns to this.

```text
directed graph, nodes: s, a, t, c, b
s -> a (4)
s -> b (1)
b -> a (2)
a -> c (1)
b -> c (5)
c -> t (3)
a -> t (6)
highlighted nodes: s
```

The running example (directed). Distances from s: b 1, a 3 (through b), c 4, t 7. The path with the fewest edges to t, s → a → t, costs 10.

**Variants.** **Single-source**: distances from one `s` to every vertex, the version this part of the course solves. **Single-pair** (`s` to one `t`): no known algorithm is asymptotically faster in the worst case than solving single-source, but you can stop early once `t` is settled. **Single-destination** (every vertex to one `t`): reverse every edge and solve single-source from `t`. **All-pairs**: every `δ(u, v)`, by running a single-source algorithm from every vertex or by [Floyd-Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md) in `O(V³)`.

An **unweighted** graph is the special case where every weight is 1, so the weight of a path is its number of edges and `δ` is the BFS distance of [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md). Undirected graphs are handled by storing each undirected edge as two directed edges of the same weight, which is harmless for non-negative weights and, as we will see, disastrous for negative ones.

## Relaxation and the triangle inequality

Every algorithm in this part keeps an **estimate** `dist[v]` for each vertex: `0` for the source and `∞` for everything else at the start. It improves the estimates with one operation, **relaxing** an edge `u → v` of weight `w`:

```python
if dist[u] + w < dist[v]:      # is going through u better than what we know?
    dist[v] = dist[u] + w
    parent[v] = u
```

An edge is **tense** when `dist[u] + w < dist[v]`, so relaxing it changes something. The algorithms differ only in **which edges they relax, in what order**. Two facts make any order safe and say when to stop.

> **Lemma 1 (estimates are never too low)**
>
> At every moment, `dist[v]` is either `∞` or the weight of some real walk from `s` to `v`; hence `dist[v]` `≥ δ(v)`. **Proof** by induction over relaxations: initially only `dist[s]` `= 0` is finite, the weight of the empty walk. A relaxation sets `dist[v]` `=` `dist[u]` `+ w`, which is the weight of a walk to `u` extended by the edge `u → v`. Since `δ(v)` is the smallest weight over all walks, no walk weight is below it. ∎

The **triangle inequality** for distances is the statement that the true distances have no tense edge: `δ(v) ≤ δ(u) + w(u, v)` for every edge, because a shortest path to `u` followed by the edge is one candidate path to `v`. The converse is the key lemma of the subject:

> **Lemma 2 (no tense edge means done)**
>
> Suppose no negative cycle is reachable from `s`, `dist[s]` `= 0`, every estimate satisfies Lemma 1, and **no edge is tense**. Then `dist[v]` `= δ(v)` for every `v`.
>
> **Proof.** By Lemma 1, `dist[v]` `≥ δ(v)`, so it remains to show `dist[v]` `≤ δ(v)`. If `δ(v) = ∞` there is nothing to show. Otherwise take a shortest path `s = v₀ → v₁ → … → vₖ = v` and prove `dist[vᵢ]` `≤ δ(vᵢ)` by induction on `i`. For `i = 0`: `dist[s]` `= 0 = δ(s)`. For the step, the edge `vᵢ₋₁ → vᵢ` is not tense, so `dist[vᵢ]` `≤` `dist[vᵢ₋₁]` `+ w ≤ δ(vᵢ₋₁) + w = δ(vᵢ)`. The last equality holds because the prefix `v₀ … vᵢ` of a shortest path is itself a shortest path (optimal substructure, next section). ∎

So the **generic algorithm**, "relax tense edges until there are none", is correct whenever it stops. Listing 1 does exactly that by sweeping over all edges until a sweep changes nothing; [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) proves that this particular order needs at most `V` sweeps when no negative cycle is reachable. Other orders can be far worse: [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) shows a 20-vertex graph with negative edges on which a priority-queue order expands vertices 524,288 times. The point of each named algorithm is an order that bounds the work.

Lemma 2 also gives a **certificate**: anyone can check claimed distances in `O(V + E)` by testing every edge (practice problem 4), without trusting the program that produced them.

## Optimal substructure: subpaths of shortest paths are shortest

> **Lemma 3 (cut and paste)**
>
> If `P` is a shortest path from `s` to `v` and `x`, `y` are vertices on `P` with `x` before `y`, then the piece of `P` from `x` to `y` is a shortest path from `x` to `y`.
>
> **Proof.** Write `P` as `s ⇝ x`, then `x ⇝ y` (call this piece `Q`), then `y ⇝ v`. Suppose some path `Q′` from `x` to `y` weighs less than `Q`. Cut `Q` out and paste `Q′` in: the result is a walk from `s` to `v` of weight `w(P) − w(Q) + w(Q′) < w(P)`, contradicting that `P` is shortest. ∎

Three consequences carry the rest of the part:

- **The Bellman equation.** For `v ≠ s`, `δ(v) = min over edges (u, v) of δ(u) + w(u, v)`: the last edge of a shortest path comes from some `u`, and the rest is a shortest path to `u`. On a DAG you can evaluate this equation directly in topological order (a section below); on a graph with cycles it is circular, and the algorithms are ways of solving it anyway.
- **Parents are enough.** If every vertex remembers only the vertex before it on one shortest path, the parents chain back to `s` along shortest paths, by Lemma 3 applied to each prefix. One parent per vertex, `O(V)` space, encodes a shortest path to every vertex: the **shortest-path tree**.
- **Simple paths suffice** when no negative cycle is reachable: removing a cycle of weight `≥ 0` from a walk never makes it heavier. So a shortest path can always be taken simple, with at most `V − 1` edges, the fact that [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) counts its rounds by.

> **[Advanced] The longest simple path has no optimal substructure**
>
> Take the undirected 4-cycle q – r – t – s – q (all weights 1) and ask for the **longest simple path** (no repeated vertex). From q to t the longest is q, r, t (2 edges; q, s, t ties). Its piece from q to r is a single edge, but the longest simple path from q to r is q, s, t, r with 3 edges. Cut and paste fails because the pasted piece would reuse t: the subproblems are not independent. That is why longest simple path is NP-hard on general graphs, while on a DAG (no cycles, so every path is simple) it is solved in linear time by the same relaxation with max instead of min.

## Why BFS fails on weights, and edge splitting

BFS settles a vertex the first time it is discovered, and its layer invariant orders vertices by **number of edges**. With weights that is the wrong order. In the running example BFS from s discovers a and b (one edge each), then c (from a) and t (from a, through the edge of weight 6). It reports t through s → a → t at cost 10. The cheapest path, s → b → a → c → t, has four edges, so BFS reaches t along it far too late to matter (listing 2).

> **Three vertices are enough**
>
> s → t of weight 5, s → a and a → t of weight 1 each. BFS discovers t from s at once and answers 5; the truth is 2. No fix to the marking rule helps: BFS has no notion of "this vertex is cheaper to reach later". Running BFS but **re-queuing** a vertex whenever its cost improves does give correct answers, but it is no longer BFS; it is a queue-driven form of Bellman–Ford (SPFA), with Bellman–Ford's worst-case cost ([Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)).

**Edge splitting.** If the weights are small positive integers, replace each edge of weight `w` by a chain of `w` unit edges through `w − 1` new dummy vertices. Paths between original vertices keep their weights, so BFS on the new graph gives the weighted distances (listing 3). The new graph has `V + Σ(w − 1)` vertices and `Σ w` edges, so the cost is `O(V + Σ w)`. That is fine for weights 1 to 3 and hopeless for weights up to `10⁹`; the running example already grows from 5 vertices to 20.

## 0-1 BFS: a priority queue with two buckets

Many problems have only two costs: a free move and a paid one. Moving through an empty cell is free, breaking an obstacle costs 1; following an edge is free, reversing it costs 1 (the mastery challenge). For weights in `{0, 1}`, **0-1 BFS** solves single-source shortest paths in `O(V + E)` with a deque: pop the front `u`; for each edge `u → v` of weight `w` that is tense, relax it and push `v` to the **front** if `w = 0` and to the **back** if `w = 1` (listing 3).

[Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) proved the invariant: the deque always holds entries with distance `D` followed by entries with distance `D + 1`, so vertices are popped in non-decreasing distance. Seen from here, the deque is a **priority queue** that only ever holds two keys, `D` and `D + 1`, so pushing to the correct end is a constant-time insert into sorted order. [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) is the same idea with a heap for arbitrary non-negative keys, and its correctness proof covers 0-1 BFS too.

A vertex can be pushed twice (first through a weight-1 edge, later improved through a weight-0 edge), so listing 3 stores the distance with each entry and **skips** an entry that is out of date, the lazy-deletion idiom that Dijkstra's heap version also uses. Every push follows a successful relaxation, so there are at most `E + 1` pushes and the total is `O(V + E)`. Measured on a `1000 × 1000` grid where half the cells cost 1 to enter: 0-1 BFS 2.98 s, Dijkstra with a heap on the same grid 4.82 s.

[Advanced] With integer weights `0 … C`, the same trick with `C + 1` rotating buckets (Dial's algorithm) runs in `O(V · C + E)`.

## DAGs: relax in topological order, any weights

In a **directed acyclic graph** there is a **topological order**: a listing of the vertices in which every edge goes from an earlier vertex to a later one ([Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md) computes it in `O(V + E)`; listing 4 carries a ten-line version of Kahn's algorithm so that it runs on its own). Relax the out-edges of each vertex once, in that order, and every distance is exact, **even with negative weights**.

> **Theorem (DAG relaxation)**
>
> Process vertices in topological order; for each `u`, relax all edges `u → v`. Claim: when `u` is processed, `dist[u]` `= δ(u)`. **Proof** by induction along the order. Every edge into `u` comes from a vertex earlier in the order, which has already been processed with its exact distance (induction hypothesis), so every in-edge `(x, u)` has been relaxed with `dist[x]` `= δ(x)`. After those relaxations `dist[u]` `≤ min over (x, u) of δ(x) + w(x, u) = δ(u)` by the Bellman equation (for `u = s`, `dist[s]` `= 0`, and a DAG has no cycle to lower it). Lemma 1 gives `dist[u]` `≥ δ(u)`. ∎

Each vertex and each edge is handled once: `O(V + E)` including the topological sort. Negative weights are fine because a DAG has no cycles at all, so no negative cycle. Measured on a random DAG with `V = 2000`, `E = 10⁴` and weights from −50 to 100: topological relaxation 0.006 s, Bellman–Ford with early exit 0.023 s (10 rounds), Bellman–Ford with all `V − 1` rounds 5.75 s.

**Longest paths.** On a DAG, negating every weight turns "longest" into "shortest", or equivalently relax with `max`. This is the **critical path** of project scheduling: tasks are vertices, "must finish before" are edges, and the longest path is the minimum time to finish everything (practice problem 5). It only works because a DAG has no cycles; on a general graph the longest simple path is NP-hard, as the counterexample above explained.

```text
directed graph, nodes: r, s, t, x, y, z
r -> s (5)
r -> t (3)
s -> t (2)
s -> x (6)
t -> x (7)
t -> y (4)
t -> z (2)
x -> y (-1)
x -> z (1)
y -> z (-2)
highlighted nodes: s
```

A DAG with negative edges. A topological order is r, s, t, x, y, z. From s: t 2, x 6, y 5 (through x → y of weight −1), z 3 (through y → z of weight −2); r is unreachable.

## Negative edges and negative cycles

A **negative edge** by itself is harmless to the *problem*: if no cycle with negative total weight is reachable, every vertex has a well-defined `δ(v)`, achieved by a simple path. What negative edges break is an *algorithm*: [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) relies on "extending a path never makes it cheaper" and gives wrong answers with a single negative edge. DAG relaxation and [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) handle negative edges correctly.

A **negative cycle** breaks the problem itself. If a cycle `C` with `w(C) < 0` is reachable from `s`, and `v` is reachable from `C`, then going round `C` `k` times gives walks to `v` whose weights fall without bound: `δ(v) = −∞`. Vertices that cannot be reached through such a cycle keep finite distances. Listing 5 shows the generic algorithm on a graph with a cycle of weight −1: the estimate for the target falls by 1 every sweep and never stops.

```text
directed graph, nodes: s, a, b, c, t
s -> a (1)
a -> b (2)
b -> c (-4)
c -> a (1)
c -> t (1)
highlighted nodes: a, b, c
```

The cycle a → b → c → a weighs `2 − 4 + 1 = −1`. It is reachable from s, and t is reachable from it, so δ(a), δ(b), δ(c) and δ(t) are all −∞.

- **Zero-weight cycles** are fine: going round adds nothing, so a shortest path still exists and can be taken simple. They do mean that a vertex can have several shortest paths of different lengths in edges.
- **An undirected edge of negative weight is a negative cycle.** Stored as `u → v` and `v → u`, the edge `{u, v}` of weight `−1` makes the 2-cycle `u → v → u` of weight `−2`, so every vertex connected to it has `δ = −∞`. Undirected shortest paths with negative edges are a different (and much harder) problem.
- **"Shortest simple path" with negative cycles** asks for the cheapest path that does not repeat a vertex. It is NP-hard: with every weight `−1`, a simple path of weight `−(V − 1)` exists exactly when the graph has a Hamiltonian path. Algorithms therefore **detect** negative cycles and report them, rather than route around them.
- **Where negative weights come from:** profits and rebates written as costs, potentials in reweighting ([Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) uses them for Johnson's algorithm), and logarithms of exchange rates: a cycle of currencies whose rates multiply to more than 1 is a cycle with negative total `−log(rate)`, an **arbitrage**.

## Reconstructing paths from parents

Every relaxation that improves `dist[v]` also records `parent[v] = u`. When the algorithm finishes, the path to `t` is `t`, `parent[t]`, `parent[parent[t]]`, … back to `s`, reversed (listing 1). It costs `O(k)` for a path with `k` edges. If `parent[t]` is still `None` and `t ≠ s`, then `t` was never reached. Because only *strict* improvements update a parent, ties keep the first parent found; any shortest path is a correct answer unless the problem asks for a particular one.

> **[Advanced] The parents always form a tree**
>
> With no negative cycle reachable from `s`, the parent pointers never form a cycle, at any moment. **Sketch.** For every parent edge `(p, v)`, `dist[v]` `≥` `dist[p]` `+ w(p, v)` holds from the moment it is set (`dist[p]` can only fall later). Suppose a relaxation of `u → v` closes a cycle `v → … → u → v` of parent edges. Just before it, `dist[u]` `+ w(u, v) <` `dist[v]`. Add up the inequalities around the cycle: the `dist` terms cancel and leave `0 > w(cycle)`, a negative cycle. So without one, the parents form a tree rooted at `s` (the **shortest-path tree** at the end), and walking parents always terminates. With a negative cycle the walk can loop forever, which is how [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) extracts the cycle itself.

## Which algorithm for which graph

Read the graph before choosing: are there weights, what values can they take, can they be negative, is there a cycle, and do you need one source or all pairs?

| graph | algorithm | time | why it fits |
| --- | --- | --- | --- |
| unweighted (all weights equal) | BFS ([Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)) | `O(V + E)` | Fewest edges is cheapest; the FIFO queue orders by distance. |
| weights 0 and 1 | 0-1 BFS (deque) | `O(V + E)` | Only two keys are ever pending; the deque keeps them sorted. |
| small positive integer weights | edge splitting + BFS | `O(V + Σ w)` | Each weight-`w` edge becomes `w` unit edges. |
| DAG, any weights (also longest path) | relax in topological order | `O(V + E)` | Every in-edge of a vertex is final before the vertex is used; no cycles at all. |
| non-negative weights | [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) | `O((V + E) log V)` heap, `O(V²)` array | Extending a path never makes it cheaper, so the closest unsettled vertex is final. |
| negative edges, or "at most k edges" | [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) | `O(V · E)` | Round `i` makes paths of `≤ i` edges exact; `V − 1` rounds suffice. |
| detect a negative cycle | [Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md), one extra round | `O(V · E)` | A tense edge after `V − 1` rounds proves a reachable negative cycle. |
| all pairs, dense or small `V` | [Floyd-Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md) | `O(V³)` | A DP over allowed intermediate vertices; handles negative edges. |
| all pairs, sparse, non-negative | Dijkstra from every vertex | `O(V (V + E) log V)` | Beats `V³` when `E` is much smaller than `V²`. |

Two habits help in interviews. First, look for a cheaper structure before reaching for Dijkstra: grids with unit moves are BFS, "free or 1" is 0-1 BFS, prerequisites with durations are a DAG. Second, say what the weights are: "non-negative, so Dijkstra" or "can be negative but there are no cycles, so topological order" is half of the justification.

## Strengths, weaknesses and real uses

- **Road and transit routing:** Dijkstra and its goal-directed relatives (A*, contraction hierarchies) on graphs with millions of junctions.
- **Network routing:** link-state protocols (OSPF, IS-IS) run Dijkstra on the whole topology; distance-vector protocols (RIP) are a distributed Bellman–Ford.
- **Scheduling:** the critical path of a project is a longest path in a DAG; so is the minimum completion time of dependent build steps.
- **DAGs in disguise:** seam carving in images (cheapest top-to-bottom seam through a pixel DAG), the Viterbi decoder in speech recognition and error-correcting codes (a shortest path through a layered lattice).
- **Finance and constraints:** arbitrage detection is negative-cycle detection on `−log` rates; systems of difference constraints `xⱼ − xᵢ ≤ c` are solved by shortest paths ([Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)).
- **Weakness of the framework:** it optimises one additive number. "Fastest route with at most two tolls" or "cheapest route arriving by 9:00" need extra state in the vertex (state-space search in [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md)) or are genuinely harder (multi-criteria paths, [Advanced Graph Problems](https://sanoy24.github.io/dsa-academy-site/advanced-graphs/index.md)).

## See it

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

The running example with the cheapest path to t highlighted: s → b → a → c → t, weight 7. BFS would choose s → a → t (2 edges, weight 10).

```text
directed graph, nodes: s, a, t, c, b
s -> b (1)
b -> a (2)
a -> c (1)
c -> t (3)
highlighted nodes: s
```

The shortest-path tree: only the parent edges. Every vertex has one parent, and following parents from any vertex leads back to s along a shortest path.

```text
array: [r:∞, s:0, t:2, x:6, y:5, z:3]
highlighted indexes: 1
```

DAG relaxation (listing 4): the vertices in topological order with their final distances from s. Each vertex is final before its out-edges are relaxed.

```text
directed graph, nodes: s, a, b, c, t
s -> a (1)
a -> b (2)
b -> c (-4)
c -> a (1)
c -> t (1)
highlighted nodes: a, b, c
```

A negative cycle (a, b, c; weight −1). Relaxation never settles: every sweep lowers the estimates of a, b, c and t by 1 (listing 5).

## The code

### Listing 1: Relaxation, the generic algorithm and path reconstruction

```python
INF = float('inf')

adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}

def relax(dist, parent, u, v, w):
    """Try to improve the estimate for v through the edge u -> v of weight w."""
    if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        parent[v] = u
        return True
    return False

def relax_until_stable(adj, s):
    """Generic shortest paths: sweep over all edges until no edge is tense.
    Correct when it stops (Lemma 2); loops forever on a reachable negative cycle."""
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    changed = True
    while changed:
        changed = False
        for u in adj:
            for v, w in adj[u]:
                if relax(dist, parent, u, v, w):
                    changed = True
    return dist, parent

def path_to(parent, s, t):
    """Walk parents back from t; None if t was never reached."""
    path = [t]
    while path[-1] != s:
        p = parent[path[-1]]
        if p is None:
            return None
        path.append(p)
    return path[::-1]

dist, parent = relax_until_stable(adj, 's')
print(dist)
print(path_to(parent, 's', 't'))
# {'s': 0, 'a': 3, 'b': 1, 'c': 4, 't': 7}
# ['s', 'b', 'a', 'c', 't']
```

- Lines 1–9: Each adjacency-list entry is `(neighbour, weight)`. `INF = float('inf')` behaves correctly in comparisons and in `INF + w`, which stays infinite, so an unreached `u` can never make an edge tense.
- Lines 11–17: Relaxation. Only a **strict** improvement changes `dist` and `parent`, so ties keep the first parent and a zero-weight cycle cannot flip parents forever.
- Lines 19–32: The generic algorithm: sweep until a sweep changes nothing. By Lemma 2 the result is exact. On this graph the first sweep finds a = 3 (through b) but uses the old a = 4 to set c = 5; the second sweep fixes c = 4 and t = 7; the third changes nothing.
- Lines 34–42: Path reconstruction: follow parents from `t` to `s`, then reverse. `None` means `t` was never reached.

### Listing 2: BFS on a weighted graph gives the wrong cost

```python
from collections import deque

INF = float('inf')

adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}

def bfs_path_cost(adj, s, t):
    """BFS by edge count, then the weight of the path it found. WRONG for weights."""
    parent = {s: None}
    q = deque([s])
    while q:
        u = q.popleft()
        for v, w in adj[u]:
            if v not in parent:
                parent[v] = (u, w)
                q.append(v)
    cost, v = 0, t
    while parent[v] is not None:
        u, w = parent[v]
        cost += w
        v = u
    return cost

def cheapest_by_brute_force(adj, s, t):
    """Try every simple path: exponential, for checking small graphs only."""
    best = INF
    def go(u, cost, on_path):
        nonlocal best
        if u == t:
            best = min(best, cost)
            return
        for v, w in adj[u]:
            if v not in on_path:
                on_path.add(v)
                go(v, cost + w, on_path)
                on_path.remove(v)
    go(s, 0, {s})
    return best

print(bfs_path_cost(adj, 's', 't'))             # 10
print(cheapest_by_brute_force(adj, 's', 't'))   # 7
```

- Lines 13–22: Ordinary BFS: t is discovered from a (popped before b's neighbours are scanned), through the edge of weight 6.
- Lines 23–28: The cost of the BFS path s → a → t: `4 + 6 = 10`.
- Lines 30–44: The brute force tries all simple paths; it is the reference used to check every algorithm in this part on small graphs. With no negative cycle, some shortest path is simple, so trying simple paths is enough.

### Listing 3: Edge splitting and 0-1 BFS

```python
from collections import deque

INF = float('inf')

adj = {
    's': [('a', 4), ('b', 1)],
    'a': [('c', 1), ('t', 6)],
    'b': [('a', 2), ('c', 5)],
    'c': [('t', 3)],
    't': [],
}

def split_edges(adj):
    """Replace each edge of positive integer weight w by a chain of w unit edges."""
    unit = {u: [] for u in adj}
    count = 0
    for u in adj:
        for v, w in adj[u]:
            prev = u
            for _ in range(w - 1):
                count += 1
                mid = ('dummy', count)        # a fresh vertex
                unit[mid] = []
                unit[prev].append(mid)
                prev = mid
            unit[prev].append(v)
    return unit

def bfs_dist(adj, s):
    dist = {s: 0}
    q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist

unit = split_edges(adj)
d = bfs_dist(unit, 's')
print(len(unit), {v: d[v] for v in adj})
# 20 {'s': 0, 'a': 3, 'b': 1, 'c': 4, 't': 7}

def zero_one_bfs(adj, s):
    """adj[u] = list of (v, w) with w in {0, 1}. Returns (dist, parent)."""
    dist = {v: INF for v in adj}
    parent = {v: None for v in adj}
    dist[s] = 0
    dq = deque([(0, s)])
    while dq:
        d, u = dq.popleft()
        if d > dist[u]:
            continue                          # out of date: u improved after this push
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                parent[v] = u
                if w == 0:
                    dq.appendleft((d, v))     # same distance: front
                else:
                    dq.append((d + 1, v))     # one more: back
    return dist, parent

g01 = {'s': [('a', 1), ('b', 0)], 'a': [('t', 0)], 'b': [('c', 1)], 'c': [('t', 1)], 't': []}
print(zero_one_bfs(g01, 's')[0])
# {'s': 0, 'a': 1, 'b': 0, 'c': 1, 't': 1}
```

- Lines 13–27: Each edge of weight `w` becomes `w − 1` fresh dummy vertices and `w` unit edges. A counter makes the dummy names unique even with parallel edges.
- Lines 29–38: Plain BFS on the split graph. Original vertices get their weighted distances, since every original path keeps its weight.
- Lines 40–43: The running example grows from 5 to 20 vertices (`Σ(w − 1) = 15` dummies). With weights near `10⁹` this would be impossible.
- Lines 45–63: 0-1 BFS with lazy deletion: each entry carries the distance it was pushed with, and an entry larger than the current `dist[u]` is skipped. Weight-0 relaxations go to the front, weight-1 to the back, so the deque stays sorted by distance.
- Lines 65–67: From s, b is free (front) and a costs 1 (back). b is popped first and pushes c at 1. Then a is popped and reaches t for free at 1, pushed to the front; c's later offer of `1 + 1 = 2` is not an improvement.

### Listing 4: Shortest and longest paths in a DAG (negative weights allowed)

```python
from collections import deque

INF = float('inf')

def topological_order(adj):
    """Kahn's algorithm: repeatedly take a vertex with no remaining in-edges."""
    indeg = {u: 0 for u in adj}
    for u in adj:
        for v, _ in adj[u]:
            indeg[v] += 1
    q = deque(u for u in adj if indeg[u] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v, _ in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    if len(order) < len(adj):
        raise ValueError('the graph has a cycle')
    return order

def dag_shortest(adj, s):
    dist = {v: INF for v in adj}
    dist[s] = 0
    for u in topological_order(adj):      # all in-edges of u are already relaxed
        if dist[u] == INF:
            continue
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist

def dag_longest(adj, s):
    """Longest path weights: negate, solve shortest, negate back (DAGs only)."""
    neg = {u: [(v, -w) for v, w in adj[u]] for u in adj}
    return {v: -d for v, d in dag_shortest(neg, s).items()}

dag = {
    'r': [('s', 5), ('t', 3)],
    's': [('t', 2), ('x', 6)],
    't': [('x', 7), ('y', 4), ('z', 2)],
    'x': [('y', -1), ('z', 1)],
    'y': [('z', -2)],
    'z': [],
}
print(topological_order(dag))
print(dag_shortest(dag, 's'))
print(dag_longest(dag, 's'))
# ['r', 's', 't', 'x', 'y', 'z']
# {'r': inf, 's': 0, 't': 2, 'x': 6, 'y': 5, 'z': 3}
# {'r': -inf, 's': 0, 't': 2, 'x': 9, 'y': 8, 'z': 10}
```

- Lines 5–22: Kahn's algorithm ([Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md) proves it): a vertex is output once all its in-edges have been removed, so every edge points forward in the output. Leftover vertices mean a cycle.
- Lines 24–33: One pass in topological order. When `u` is reached, every edge into `u` has been relaxed from a final distance, so `dist[u]` is final (the theorem). Negative weights do no harm.
- Lines 35–38: Longest paths by negation. Unreachable vertices come back as `-inf`, meaning "no path".
- Lines 48–53: y is reached more cheaply through x (6 − 1 = 5) than directly from t (2 + 4 = 6); z through y (5 − 2 = 3). The longest path to z is s, t, x, z: `2 + 7 + 1 = 10`.

### Listing 5: A negative cycle: relaxation never settles

```python
INF = float('inf')

def sweeps(adj, s, rounds):
    """Run a fixed number of relaxation sweeps; record the estimates after each."""
    dist = {v: INF for v in adj}
    dist[s] = 0
    history = []
    for _ in range(rounds):
        for u in adj:
            for v, w in adj[u]:
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
        history.append(dict(dist))
    return history

cyc = {'s': [('a', 1)], 'a': [('b', 2)], 'b': [('c', -4)], 'c': [('a', 1), ('t', 1)], 't': []}
print([h['t'] for h in sweeps(cyc, 's', 6)])
# [0, -1, -2, -3, -4, -5]

# An undirected edge of weight -1, stored both ways, is the 2-cycle u -> v -> u of weight -2.
und = {'s': [('u', 3)], 'u': [('v', -1)], 'v': [('u', -1)]}
print([h['v'] for h in sweeps(und, 's', 4)])
# [2, 0, -2, -4]
```

- Lines 3–14: The same sweeps as listing 1, but capped at a fixed number, because without a cap they would run forever.
- Lines 16–18: Each sweep goes round the cycle a → b → c → a once more and lowers every estimate on and after it by the cycle weight, 1. There is no shortest path to t.
- Lines 20–23: One negative undirected edge is enough to make every distance in its component −∞.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| relax one edge | – | `O(1)` | `O(1)` | One addition, one comparison and at most two assignments. |
| path reconstruction | – | `O(k)` for `k` edges | `O(k)` | One parent step per edge; the parents form a tree, so the walk ends at `s`. |
| BFS (unit weights) | – | `O(V + E)` | `O(V)` | Each vertex is queued once, each list scanned once ([Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)). |
| edge splitting + BFS | – | `O(V + Σ w)` | `O(V + Σ w)` | The split graph has `V + Σ(w − 1)` vertices and `Σ w` edges. |
| 0-1 BFS | – | `O(V + E)` | `O(V + E)` | At most one push per successful relaxation (`≤ E + 1`), each `O(1)` at either end of the deque; stale entries are skipped in `O(1)`. |
| DAG relaxation | – | `O(V + E)` | `O(V)` | Kahn's algorithm touches each vertex and edge once; then each vertex's out-edges are relaxed once. |
| generic "relax until stable" | `O(E)` (a lucky edge order settles everything in the first sweep) | `O(V · E)` with full sweeps; unbounded on a negative cycle | `O(V)` | Full sweeps are Bellman–Ford: at most `V` sweeps when no negative cycle is reachable ([Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)). |
| brute force over simple paths | – | exponential (up to `(V − 2)!` paths) | `O(V)` recursion | A complete graph has a simple path through every ordered subset of the other vertices. |

**Theory against practice.** The linear-time special cases are also fast in practice: on a `1000 × 1000` grid with 0/1 costs, 0-1 BFS took 2.98 s against 4.82 s for Dijkstra with a heap; on a random DAG with `V = 2000`, `E = 10⁴`, topological relaxation took 0.006 s against 5.75 s for Bellman–Ford with all `V − 1` rounds. Recognising the special structure is usually worth more than optimising the general algorithm.

## Worked examples

### Relaxing the running example sweep by sweep

Run listing 1 on the running example. Vertices are swept in the order s, a, b, c, t, and each vertex's edges in list order. Give the estimates after each sweep.

**Step 1.** Start: s 0, everything else ∞.

```text
array: [s:0, a:∞, b:∞, c:∞, t:∞]
highlighted indexes: 0
```

**Step 2.** Sweep 1. From s: a = 4, b = 1. From a (4): c = 5, t = 10. From b (1): a = 3 (tense: 1 + 2 < 4, parent b); c: 1 + 5 = 6 is not below 5. From c (5): t = 8.

```text
array: [s:0, a:3, b:1, c:5, t:8]
highlighted indexes: 1, 3, 4
```

**Step 3.** Sweep 2. From a (now 3): c = 4 (parent a), t: 3 + 6 = 9 is not below 8. From c (4): t = 7 (parent c). Nothing else is tense.

```text
array: [s:0, a:3, b:1, c:4, t:7]
highlighted indexes: 3, 4
```

**Step 4.** Sweep 3 changes nothing: no edge is tense, so by Lemma 2 these are the distances. Parents: t ← c ← a ← b ← s.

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

**Takeaway:** Relaxation order matters for speed (sweep 1 used a = 4 before it fell to 3), not for the final answer: once no edge is tense, the estimates are exact.

### BFS against the truth, and the fix by splitting

Graph: s → t (weight 4), s → a (1), a → b (1), b → t (1). Compare BFS's answer with the true distance, then check that edge splitting gets it right.

**Step 1.** BFS from s discovers t and a at once (one edge each) and settles t through the direct edge: cost 4.

```text
directed graph, nodes: s, a, b, t
s -> t (4)
s -> a (1)
a -> b (1)
b -> t (1)
highlighted nodes: s, t
```

**Step 2.** The truth: s → a → b → t costs `1 + 1 + 1 = 3`. With the direct edge at weight 3, BFS would be right by luck; at weight 100 it would still answer through the direct edge. The path BFS picks does not depend on the weights at all, which is the whole problem.

**Step 3.** Split s → t (4) into s → d₁ → d₂ → d₃ → t. Now the direct route has 4 unit edges and the other route 3, and BFS on the split graph finds t at distance 3.

```text
directed graph, nodes: s, d1, d2, d3, t, b, a
s -> d1
d1 -> d2
d2 -> d3
d3 -> t
s -> a
a -> b
b -> t
highlighted nodes: t
```

**Step 4.** Cost: 3 dummy vertices for one edge of weight 4. Total vertices `V + Σ(w − 1)`; fine for tiny weights only.

**Takeaway:** BFS ignores weights; a correct answer from BFS on a weighted graph is a coincidence. Splitting turns weights into edge counts, at a cost proportional to the total weight.

### A DAG with negative edges

Run listing 4 on the DAG of the figure (edges r→s 5, r→t 3, s→t 2, s→x 6, t→x 7, t→y 4, t→z 2, x→y −1, x→z 1, y→z −2) from s.

**Step 1.** Kahn's order: r, s, t, x, y, z. Start: s 0, everything else ∞.

```text
array: [r:∞, s:0, t:∞, x:∞, y:∞, z:∞]
highlighted indexes: 1
```

**Step 2.** r: ∞, skip (nothing to relax from an unreached vertex). s (0): t = 2, x = 6.

```text
array: [r:∞, s:0, t:2, x:6, y:∞, z:∞]
highlighted indexes: 2, 3
```

**Step 3.** t (2): x: 2 + 7 = 9, not better; y = 6; z = 4.

```text
array: [r:∞, s:0, t:2, x:6, y:6, z:4]
highlighted indexes: 4, 5
```

**Step 4.** x (6): y = 6 − 1 = 5 (better); z: 6 + 1 = 7, not better. y (5): z = 5 − 2 = 3. z: no out-edges.

```text
array: [r:∞, s:0, t:2, x:6, y:5, z:3]
highlighted indexes: 4, 5
```

**Step 5.** Each vertex was final when processed: y's in-edges come from t and x, both earlier; z's from t, x and y, all earlier. The negative edges were relaxed after their tails were final, so they did no harm.

**Takeaway:** In topological order every vertex is final before it is used, so one pass suffices even with negative weights.

### Where exactly is −∞?

Graph: s → a (2), a → b (1), b → a (−3), b → c (4), s → d (1), d → c (5), c → e (1), f → a (1). Which vertices have `δ = −∞`, which are finite, and which are ∞?

**Step 1.** Find the cycles: a → b → a weighs `1 − 3 = −2`, a negative cycle. It is reachable from s (through s → a).

```text
directed graph, nodes: s, a, b, c, e, d, f
s -> a (2)
a -> b (1)
b -> a (-3)
b -> c (4)
s -> d (1)
d -> c (5)
c -> e (1)
f -> a (1)
highlighted nodes: a, b
```

**Step 2.** −∞: every vertex reachable **from** the cycle: a, b, then c (through b → c) and e (through c). Each can be reached by a walk that goes round a, b as often as you like.

**Step 3.** Finite: s (0) and d (1). Their paths from s never touch the cycle. Note that c is −∞ even though it also has a perfectly good path s → d → c of weight 6: one bad route is enough.

**Step 4.** ∞: f, which cannot be reached from s at all. Its edge into the cycle is irrelevant, because direction matters: being able to reach the cycle is not the same as being reachable from it.

**Takeaway:** δ(v) = −∞ exactly when v is reachable from a negative cycle that is itself reachable from s. Bellman–Ford finds these vertices in its extra round.

## Mistakes and edge cases

### Using BFS because "it finds shortest paths"

BFS minimises edges, not weight: s → t (5) against s → a → t (1 + 1) gives 5 instead of 2. Use BFS only when every edge has the same weight; for 0/1 use 0-1 BFS; otherwise Dijkstra or a DAG pass.

### "Negative weights make shortest paths undefined"

Only negative **cycles** do. With negative edges and no negative cycle, distances are well defined and DAG relaxation or Bellman–Ford finds them. What negative edges rule out is Dijkstra.

### Treating an undirected negative edge as harmless

An undirected edge of weight `−w` becomes two directed edges and a 2-cycle of weight `−2w`. Every vertex connected to it gets `δ = −∞`. If a problem has undirected edges with negative weights, it is not a standard shortest-path problem.

### Initialising with 0 or a "large" number instead of infinity

Starting every `dist` at 0 makes no edge with a non-negative weight tense, so nothing is ever relaxed. Starting at a finite "large" value such as `10**9` breaks when real distances exceed it (`10**6` edges of weight `10**4`), and `big + w` for an unreached `u` can look like a real path. `float('inf')` is safe: `inf + w` is `inf`. With integer-only code, skip unreached vertices explicitly.

### Cases to test

- Source equals target: distance 0, path of one vertex.
- Unreachable target: return the agreed sentinel (`-1`, `None`, `inf`) and make path reconstruction return `None`, not loop.
- Zero-weight edges and zero-weight cycles: strict `<` in relaxation keeps parents acyclic.
- Parallel edges with different weights: only the lightest matters, but every one must be relaxed (or pre-filtered).
- Self-loops: a non-negative one is harmless; a negative one is a negative cycle.
- Vertices with no edges at all must still appear in `adj`, or `adj[u]` raises `KeyError`.

### Not saying which algorithm and why

Name the weight structure before coding: "unit weights, so BFS", "weights 0 or 1, so 0-1 BFS in `O(V + E)`", "a DAG, so topological order even with negatives", "non-negative weights, so Dijkstra in `O(E log V)`". Reaching for Dijkstra on an unweighted grid costs a log factor and suggests you missed the structure; reaching for it with negative weights is wrong.

## Summary

- **Distance:** `δ(v)` = least weight of a path from `s`; `∞` if unreachable, `−∞` if a negative cycle reachable from `s` reaches `v`. Variants: single-source, single-pair, single-destination (reverse the edges), all-pairs.
- **Relaxation:** if `dist[u] + w < dist[v]`, lower `dist[v]` and set `parent[v] = u`. Estimates are always real walk weights, so never too low (Lemma 1).
- **No tense edge ⇒ exact** (Lemma 2, needs no negative cycle). The true distances satisfy the triangle inequality `δ(v) ≤ δ(u) + w(u, v)`. Algorithms differ only in the order of relaxations.
- **Optimal substructure:** subpaths of shortest paths are shortest (cut and paste). Hence the Bellman equation, one parent per vertex (a shortest-path tree), and simple paths of `≤ V − 1` edges. Longest simple paths lack it.
- **BFS fails on weights** (s→t 5 vs s→a→t 1 + 1). Linear-time special cases: edge splitting `O(V + Σ w)`, 0-1 BFS `O(V + E)` (front for 0, back for 1, skip stale entries), DAG relaxation in topological order `O(V + E)` with any weights; negate for longest paths.
- **Negative edges** are fine for DAG relaxation and Bellman–Ford, fatal for Dijkstra. **Negative cycles** make distances −∞; detect them, do not route around them. An undirected negative edge is a negative cycle.
- **Choose by the weights:** unit → BFS; 0/1 → 0-1 BFS; DAG → topological order; non-negative → Dijkstra; negative or "≤ k edges" → Bellman–Ford; all pairs → Floyd–Warshall or Dijkstra from each vertex.

### Templates

#### Relaxation and path reconstruction

```python
INF = float('inf')

def relax(dist, parent, u, v, w):
    if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        parent[v] = u
        return True
    return False

def path_to(parent, s, t):
    path = [t]
    while path[-1] != s:
        p = parent[path[-1]]
        if p is None:
            return None
        path.append(p)
    return path[::-1]
```

#### 0-1 BFS with lazy deletion

```python
from collections import deque

def zero_one_bfs(adj, s):
    dist = {v: float('inf') for v in adj}
    dist[s] = 0
    dq = deque([(0, s)])
    while dq:
        d, u = dq.popleft()
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                if w == 0:
                    dq.appendleft((d, v))
                else:
                    dq.append((d + 1, v))
    return dist
```

#### DAG shortest paths (Kahn order)

```python
from collections import deque

def dag_shortest(adj, s):
    indeg = {u: 0 for u in adj}
    for u in adj:
        for v, _ in adj[u]:
            indeg[v] += 1
    q = deque(u for u in adj if indeg[u] == 0)
    dist = {v: float('inf') for v in adj}
    dist[s] = 0
    while q:
        u = q.popleft()
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return dist
```

## Practice problems

### Cheapest jumps across stones

- Level: beginner
- Patterns: Weighted shortest path, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/#pr-shortest-paths-intro-cheapest-jumps

Stones are numbered `0 … n − 1` along a river. `jumps` is a list of triples `(i, j, cost)` with `i < j`: you may jump from stone `i` to stone `j`, paying `cost`. A cost can be **negative** (someone pays you to take that jump). Return the cheapest total cost from stone 0 to stone `n − 1`, or `None` if stone `n − 1` cannot be reached.

#### Examples

```text
n = 4, jumps = [(0, 1, 2), (1, 3, 2), (0, 2, 1), (2, 3, 5), (0, 3, 10)]
=> 4

n = 3, jumps = [(0, 1, 5), (1, 2, -4), (0, 2, 2)]
=> 1

n = 3, jumps = [(1, 2, 1)]
=> None
```

- 0 → 1 → 3 costs 2 + 2.
- The negative jump makes 0 → 1 → 2 cheaper than the direct jump.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ len(jumps) ≤ 2 × 10⁵`
- `0 ≤ i < j < n`
- `−10⁴ ≤ cost ≤ 10⁴`

#### Hints

1. Every jump goes forward. Can a path ever come back to a stone it has passed?
2. The graph is a DAG, and `0, 1, …, n − 1` is already a topological order.
3. Relax the out-jumps of each stone in index order. Negative costs are fine on a DAG.

#### Brute force

Try every path from stone 0 recursively (no memoisation): the cost of the best path from `i` is the minimum over jumps `i → j` of the jump cost plus the best from `j`.

```python
def cheapest_jumps(n, jumps):
    out = [[] for _ in range(n)]
    for i, j, c in jumps:
        out[i].append((j, c))
    def best_from(i):                    # recomputed for every path: exponential
        if i == n - 1:
            return 0
        best = None
        for j, c in out[i]:
            rest = best_from(j)
            if rest is not None and (best is None or c + rest < best):
                best = c + rest
        return best
    return best_from(0)
```

Time: exponential: one call per path from stone 0 (up to `2^(n−2)` paths when every forward jump exists). Space: `O(n)` recursion depth.

#### Optimized solution

Relaxation in topological order; index order is topological because every jump goes forward.

```python
def cheapest_jumps(n, jumps):
    out = [[] for _ in range(n)]
    for i, j, c in jumps:
        out[i].append((j, c))
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    for i in range(n):                   # every jump into i comes from a smaller index
        if dist[i] == INF:
            continue
        for j, c in out[i]:
            if dist[i] + c < dist[j]:
                dist[j] = dist[i] + c
    return None if dist[n - 1] == INF else dist[n - 1]
```

Time: `O(n + J)` for `J` jumps. Space: `O(n + J)`.

#### Why it works

Every jump goes from a smaller index to a larger one, so the graph has no cycle and `0, 1, …, n − 1` lists every edge forward: a topological order. By the DAG relaxation theorem, when stone `i` is processed all jumps into it have already been relaxed from final values, so `dist[i]` is the cheapest cost to `i`; in particular for `n − 1`. Negative costs cannot create a negative cycle, since there are no cycles. The brute force evaluates the Bellman equation for "cheapest from `i`" directly, which is correct but recomputes shared suffixes: memoising `best_from` would make it the same `O(n + J)` algorithm, run backwards.

### Distances with weights 1, 2 or 3

- Level: easy
- Patterns: Weighted shortest path, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/#pr-shortest-paths-intro-small-weights

A directed graph has vertices `0 … n − 1` and edges `(u, v, w)` with `w ∈ {1, 2, 3}`. Return a list with the distance from vertex 0 to every vertex, using `−1` for unreachable vertices. Do it with BFS, without a priority queue.

#### Examples

```text
n = 4, edges = [(0, 1, 3), (0, 2, 1), (2, 1, 1), (1, 3, 2)]
=> [0, 2, 1, 4]

n = 3, edges = [(1, 2, 1)]
=> [0, -1, -1]
```

- 0 → 2 → 1 costs 2, cheaper than the direct 3.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ len(edges) ≤ 2 × 10⁵`
- `w ∈ {1, 2, 3}`

#### Hints

1. BFS counts edges. Can you make an edge of weight 3 count as 3 edges?
2. Insert `w − 1` new vertices on each edge of weight `w`; give them indices from `n` upwards.
3. Run plain BFS from 0 on the new graph and return the first `n` distances. The new graph has at most `n + 2E` vertices.

#### Brute force

The generic algorithm: sweep over all edges, relaxing, until a sweep changes nothing.

```python
def small_weight_distances(n, edges):
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    changed = True
    while changed:                       # at most n sweeps (Bellman-Ford)
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
    return [-1 if d == INF else d for d in dist]
```

Time: `O(V · E)`. Space: `O(V)`.

#### Optimized solution

Split every edge of weight `w` into `w` unit edges, then BFS.

```python
from collections import deque

def small_weight_distances(n, edges):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        prev = u
        for _ in range(w - 1):           # w - 1 dummy vertices on the chain
            adj.append([])
            mid = len(adj) - 1
            adj[prev].append(mid)
            prev = mid
        adj[prev].append(v)
    dist = [-1] * len(adj)
    dist[0] = 0
    q = deque([0])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist[:n]
```

Time: `O(V + E)` (at most `3E` unit edges). Space: `O(V + E)`.

#### Why it works

Each dummy vertex has exactly one in-edge and one out-edge, on its own chain, so any path in the split graph between original vertices is an original path with each weight-`w` edge replaced by its `w` unit edges: it has exactly as many edges as the original path weighs. So fewest edges in the split graph equals least weight in the original, and BFS computes fewest edges. The split graph has `n + Σ(w − 1) ≤ n + 2E` vertices and `Σ w ≤ 3E` edges, so BFS is `O(V + E)`. The brute force is correct by Lemma 2 and stops within `n` sweeps by the Bellman–Ford bound.

### Minimum obstacles to remove

- Level: medium
- Patterns: Weighted shortest path, Graph BFS, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/#pr-shortest-paths-intro-min-obstacles

A grid holds 0 (empty) and 1 (obstacle). You start at the top-left cell and want to reach the bottom-right cell, moving up, down, left or right. You may remove obstacles. Return the minimum number of obstacles you must remove. The start and target cells are empty.

#### Examples

```text
[[0, 1, 1], [1, 1, 0], [1, 1, 0]]
=> 2

[[0, 1, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 1, 0]]
=> 0
```

- A path around the obstacles exists.

#### Constraints

- `1 ≤ R, C` and `R · C ≤ 10⁵`
- cells are 0 or 1
- `grid[0][0] == grid[R-1][C-1] == 0`

#### Hints

1. Model it as a graph: cells are vertices; what does moving into a cell cost?
2. Entering an empty cell costs 0, entering an obstacle costs 1 (you remove it). Only two costs.
3. 0-1 BFS: weight-0 moves to the front of the deque, weight-1 moves to the back. Skip out-of-date entries.

#### Brute force

The generic algorithm on the cell graph: sweep over every cell and its four moves, relaxing, until nothing changes.

```python
def minimum_obstacles(grid):
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[0][0] = 0
    changed = True
    while changed:
        changed = False
        for r in range(R):
            for c in range(C):
                if dist[r][c] == INF:
                    continue
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < R and 0 <= nc < C and dist[r][c] + grid[nr][nc] < dist[nr][nc]:
                        dist[nr][nc] = dist[r][c] + grid[nr][nc]
                        changed = True
    return dist[R - 1][C - 1]
```

Time: `O((RC)²)` worst case (up to `RC` sweeps of `RC` cells). Space: `O(RC)`.

#### Optimized solution

0-1 BFS on the cells, the cost of a move being the value of the cell entered.

```python
from collections import deque

def minimum_obstacles(grid):
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[0][0] = 0
    dq = deque([(0, 0, 0)])                  # (distance, row, column)
    while dq:
        d, r, c = dq.popleft()
        if d > dist[r][c]:
            continue                         # out of date
        if (r, c) == (R - 1, C - 1):
            return d                         # popped = final
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C:
                w = grid[nr][nc]
                if d + w < dist[nr][nc]:
                    dist[nr][nc] = d + w
                    if w == 0:
                        dq.appendleft((d, nr, nc))
                    else:
                        dq.append((d + 1, nr, nc))
    return dist[R - 1][C - 1]
```

Time: `O(RC)`. Space: `O(RC)`.

#### Why it works

A route from start to target removes exactly the obstacles it enters, so its number of removals is the weight of the corresponding path when moving into a cell costs that cell's value. (A shortest path never enters a cell twice, so no obstacle is counted twice.) The minimum removals is therefore the weighted distance with weights in `{0, 1}`. 0-1 BFS pops cells in non-decreasing distance (the deque invariant), so the first non-stale pop of the target is final and can return at once. Each cell is pushed at most once per improvement, at most 4 per cell, so the work is `O(RC)`.

### Check claimed shortest distances in linear time

- Level: hard
- Patterns: Weighted shortest path, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/#pr-shortest-paths-intro-verify-distances

A program claims to have computed shortest distances. You are given `n`, a list of directed edges `(u, v, w)` (weights may be **negative**; the graph is guaranteed to contain **no negative cycle**, but zero-weight cycles are allowed), a source `s`, and the claimed list `dist`, where `dist[v]` is a number or `None` for "unreachable". Return `True` if every claim is exactly right, else `False`.

Aim for `O(V + E)`, faster than recomputing the distances (negative edges would need Bellman–Ford, `O(V · E)`).

#### Examples

```text
n = 3, edges = [(0, 1, 4), (0, 2, 1), (2, 1, 2)], s = 0, dist = [0, 3, 1]
=> True

same graph, dist = [0, 4, 1]
=> False

n = 3, edges = [(0, 1, 3), (1, 2, 0), (2, 1, 0)], s = 0, dist = [0, 2, 2]
=> False
```

- The edge 2 → 1 is tense: 1 + 2 < 4.
- No edge is tense and 1, 2 even have tight in-edges from each other, but 2 is not the weight of any path from 0; the truth is [0, 3, 3].

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ len(edges) ≤ 2 × 10⁵`
- no negative cycle
- weights and claims are integers or `None`

#### Hints

1. Lemma 2: if no edge is tense and the claims are not too low, they are exact. Which part can you check edge by edge?
2. "Not tense" is an edge-by-edge test. But it cannot tell a claim that is too low from a correct one: you also need each finite claim to be the weight of a real path.
3. Call an edge **tight** if `dist[u] + w == dist[v]`. A finite claim is a real path weight if `v` can be reached from `s` along tight edges. Check that with one BFS. Do not settle for "every vertex has a tight in-edge": a zero-weight cycle defeats it (third example).

#### Brute force

Recompute the distances with Bellman–Ford (`V − 1` sweeps of all edges) and compare.

```python
def verify_distances(n, edges, s, dist):
    INF = float('inf')
    d = [INF] * n
    d[s] = 0
    for _ in range(n - 1):                    # enough when there is no negative cycle
        for u, v, w in edges:
            if d[u] + w < d[v]:
                d[v] = d[u] + w
    return [None if x == INF else x for x in d] == list(dist)
```

Time: `O(V · E)`. Space: `O(V)`.

#### Optimized solution

Check `dist[s] = 0`, check that no edge is tense (and that no edge leads from a finite claim to `None`), then check that every finite claim is reached from `s` along tight edges, and nothing else is.

```python
from collections import deque

def verify_distances(n, edges, s, dist):
    if dist[s] != 0:
        return False
    tight = [[] for _ in range(n)]
    for u, v, w in edges:
        if dist[u] is None:
            continue                          # no claim to test from an unreached vertex
        if dist[v] is None or dist[u] + w < dist[v]:
            return False                      # tense edge, or reachable v claimed unreachable
        if dist[u] + w == dist[v]:
            tight[u].append(v)
    seen = [False] * n                        # BFS from s along tight edges only
    seen[s] = True
    q = deque([s])
    while q:
        u = q.popleft()
        for v in tight[u]:
            if not seen[v]:
                seen[v] = True
                q.append(v)
    return all(seen[v] == (dist[v] is not None) for v in range(n))
```

Time: `O(V + E)`. Space: `O(V + E)`.

#### Why it works

**If it returns True, the claims are exact.** (1) Every finite claim was reached from `s` by tight edges, so it equals the weight of a real path from `s` (sum the equalities from `dist[s]` `= 0`); hence it is `≥ δ(v)`, and `v` is reachable. (2) Every `None` vertex is truly unreachable: if one were reachable, the first `None` vertex on a path from `s` would have a predecessor with a finite claim, and that edge returns False. (3) No edge is tense, so by Lemma 2's induction along a shortest path (all of whose vertices have finite claims, by (2)), every finite claim is `≤ δ(v)`. With (1), equality.

**If the claims are exact, it returns True.** `δ(s) = 0` (no negative cycle); the true distances satisfy the triangle inequality, so no edge is tense; no edge goes from a reachable to an unreachable vertex; and the last edge of every shortest path is tight, so the tight edges contain a shortest path to every reachable vertex. The tight-reachability step is essential: on the third example, the zero-weight cycle 1 ↔ 2 makes both claims "supported" by a tight in-edge, but neither is reached from 0 by tight edges.

### Parallel courses with durations

- Level: interview
- Patterns: Topological sort, Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/#pr-shortest-paths-intro-parallel-courses

There are `n` courses, numbered `1 … n`. `relations` holds pairs `[prev, nxt]`: course `prev` must be completed before course `nxt` starts. `time[i]` is how many months course `i + 1` takes. Any number of courses can run at once. Return the minimum number of months needed to complete all courses. The prerequisites form a DAG.

#### Examples

```text
n = 3, relations = [[1, 3], [2, 3]], time = [3, 2, 5]
=> 8

n = 5, relations = [[1, 5], [2, 5], [3, 5], [3, 4], [4, 5]], time = [1, 2, 3, 4, 5]
=> 12
```

- Courses 1 and 2 start at month 0; course 3 starts when both are done (month 3) and ends at 8.
- 3 → 4 → 5 takes 3 + 4 + 5.

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `0 ≤ len(relations) ≤ 5 × 10⁴`
- `1 ≤ time[i] ≤ 10⁴`
- the relations form a DAG

#### Hints

1. When can a course finish at the earliest? It depends on when each prerequisite finishes.
2. `finish[v] = time[v] + max(finish[u] for u a prerequisite of v)`, 0 if none. That is a longest path with weights on the vertices.
3. Evaluate it in topological order (Kahn's algorithm), then take the maximum `finish` over all courses.

#### Brute force

Evaluate the recurrence for every course by plain recursion, recomputing shared prerequisites every time.

```python
def minimum_time(n, relations, time):
    prereq = [[] for _ in range(n + 1)]
    for a, b in relations:
        prereq[b].append(a)
    def finish(v):                       # no memo: exponential on layered DAGs
        return time[v - 1] + max((finish(u) for u in prereq[v]), default=0)
    return max(finish(v) for v in range(1, n + 1))
```

Time: exponential in the worst case (one call per path into each course). Space: `O(n)` recursion depth.

#### Optimized solution

Longest path in a DAG: Kahn's algorithm, relaxing `finish` with `max` as each course is removed.

```python
from collections import deque

def minimum_time(n, relations, time):
    out = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for a, b in relations:
        out[a].append(b)
        indeg[b] += 1
    start = [0] * (n + 1)                # earliest start = latest finish of a prerequisite
    q = deque(v for v in range(1, n + 1) if indeg[v] == 0)
    best = 0
    while q:
        u = q.popleft()
        done = start[u] + time[u - 1]    # final: every prerequisite of u was removed earlier
        best = max(best, done)
        for v in out[u]:
            start[v] = max(start[v], done)
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return best
```

Time: `O(n + R)` for `R` relations. Space: `O(n + R)`.

#### Why it works

With unlimited parallelism, a course can start exactly when its last prerequisite finishes, and starting earlier is impossible. So the earliest finish satisfies `finish[v]` `=` `time[v]` `+ max over prerequisites u of` `finish[u]`: the weight of the heaviest chain of prerequisites ending at `v`, counting vertex weights. That is a longest path in a DAG. Kahn's algorithm removes a course only after all its prerequisites, so `start[u]` already holds the maximum over all of them when `u` is removed: the DAG relaxation theorem with `max` in place of `min`. All courses are done when the last one finishes, hence the maximum. Each course and relation is handled once.

Next chapter: [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md)
