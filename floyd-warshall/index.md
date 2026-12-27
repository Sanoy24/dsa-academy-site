---
title: "Floyd-Warshall: All-Pairs Shortest Paths"
description: "Shortest paths between every pair in three loops: why k must be outermost, negative cycles, and rebuilding the paths. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/
chapter: 76
part: "Dynamic Programming"
label: Advanced/Optional
prerequisites: ["dp-2d","shortest-paths-intro"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Floyd-Warshall: All-Pairs Shortest Paths

A three-loop DP over intermediate vertices.

Chapter 76 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State the Floyd–Warshall DP over **allowed intermediate vertices** and prove the invariant: after outer iteration `k`, `d[i][j]` is the weight of a shortest path from `i` to `j` whose intermediate vertices all lie in `{0, …, k}`.
- Explain why the `k` loop must be **outermost**, and break the `k`-innermost version with a concrete graph (0 → 1 → 3 → 2: 17 vs ∞).
- Prove that updating **one matrix in place** is safe: row `k` and column `k` do not change during iteration `k`.
- Justify `Θ(V³)` time and `Θ(V²)` memory, and measure them (×8 per doubling of `V`).
- Detect **negative cycles** from the diagonal (`d[i][i] < 0`) with a proof, and mark every pair whose distance is `−∞`.
- Reconstruct paths with a `next` matrix, compute the **transitive closure** (Warshall) with Python-int bitsets, and adapt the recurrence to other "path algebras" (widest path, products).
- Choose between Floyd–Warshall, `V` runs of Dijkstra and Johnson's algorithm from `V`, `E` and the signs of the weights, with measured crossovers.

**Builds on:**

- [2D and Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md): A table indexed by two values, filled in an order chosen from the dependency arrows, and rolled into one table when the next layer reads only the previous one. Floyd–Warshall is a three-index DP `(k, i, j)` rolled over `k` into one `V × V` matrix.
- [Shortest Paths: The Problem, BFS and 0-1 BFS](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md): Graph convention: **V** vertices numbered `0 … V − 1` and **E** directed weighted edges, as in chapters 57–59. Needed: distances `δ(i, j)` (`∞` if unreachable, `−∞` if a negative cycle lies on some walk from `i` to `j`), relaxation, estimates are always weights of real walks (Lemma 1), optimal substructure of shortest paths, and simple shortest paths with at most `V − 1` edges when there is no negative cycle. Through [Bellman–Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md): negative-cycle detection and Johnson's reweighting, which this chapter compares against.

## Introduction

A travel site wants a table of the cheapest fare between every pair of its 300 airports. One idea: run [Dijkstra](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) from every airport. Another, older and stranger: start with direct flights only, then ask, airport by airport, "may connections pass through **this** airport too?" After allowing Amsterdam, every pair whose best route improves by connecting in Amsterdam is updated. After allowing every airport, the table is complete. Three nested loops and no priority queue, and it even copes with negative "fares" (rebates).

That is the **Floyd–Warshall** algorithm (published by Floyd and, for transitive closure, by Warshall, both in 1962; Roy described it in 1959): a DP whose stages are **sets of allowed intermediate vertices**. Its correctness hangs on one detail, the order of the loops, which is the first thing interviewers ask about and the first thing people get wrong.

**Predict:** Edges 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). Someone writes Floyd–Warshall with the loops in the order `for i`, `for j`, `for k` (k innermost) on one matrix. What does it report for `d[0][2]`? (Write `inf` if unreachable.)

**Answer:** inf. It reports **∞**, while the true distance is 17. When the pair (0, 2) is processed (i = 0, j = 2), `d[0][3]` and `d[1][2]` are still ∞: they are filled later (at j = 3 and i = 1). Each pair gets one chance, and that chance comes too early. With k outermost the answer is 17 (deep dive 2).

## The DP over intermediate vertices

**All-pairs shortest paths.** Given a directed graph with `V` vertices and real edge weights (assume first: no negative cycle), compute `δ(i, j)` for every pair. The **intermediate** vertices of a path `i → v₁ → … → v_m → j` are `v₁, …, v_m` (not the endpoints).

- **State.** `Dₖ(i, j)` = weight of a shortest path from `i` to `j` whose intermediate vertices all lie in `{0, 1, …, k − 1}` (`∞` if none). `D₀` allows no intermediate vertex: the direct edge, or 0 on the diagonal.
- **Transition.** `Dₖ₊₁(i, j) = min(Dₖ(i, j), Dₖ(i, k) + Dₖ(k, j))`: either vertex `k` is not used, or it is used once, splitting the path into `i ⇝ k` and `k ⇝ j`.
- **Answer.** `D_V(i, j) = δ(i, j)`: with all vertices allowed, every path counts.
- **Order.** Layer `k + 1` reads only layer `k`: `k` must be the **outer** loop; `i` and `j` in any order inside.

> **Why the recurrence is right (no negative cycles)**
>
> With no negative cycle, among the shortest paths with intermediates in `{0, …, k}` there is a **simple** one (removing a cycle never increases the weight). Take such a path `P` from `i` to `j`. **If `k` is not an intermediate of `P`,** all its intermediates lie in `{0, …, k − 1}`, so `w(P) ≥ Dₖ(i, j)`. **If `k` is,** it appears exactly once (`P` is simple), so `P` splits at `k` into `P₁: i ⇝ k` and `P₂: k ⇝ j`, whose intermediates lie in `{0, …, k − 1}`; hence `w(P) ≥ Dₖ(i, k) + Dₖ(k, j)`. So `Dₖ₊₁(i, j) ≥` the minimum of the two options. **Conversely**, both options are weights of walks with intermediates in `{0, …, k}` (the concatenation of two paths through `k` may repeat a vertex, but then it contains a simple path of no larger weight, because cycles are non-negative). So equality holds. Induction on `k` from `D₀`.

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (3)
0 -> 3 (7)
1 -> 2 (2)
2 -> 0 (5)
2 -> 3 (1)
3 -> 1 (4)
```

Running example: 0 → 1 (3), 0 → 3 (7), 1 → 2 (2), 2 → 0 (5), 2 → 3 (1), 3 → 1 (4). Worked example 1 fills its tables.

```text
 0 1 2 3
0 0 3 5 7
1 ∞ 0 2 ∞
2 5 8 0 1
3 ∞ 4 6 0
highlighted (row, column): (1, 3) (4, 3)
```

After allowing intermediates {0, 1}: d[0][2] = d[0][1] + d[1][2] = 3 + 2 = 5 and d[3][2] = 4 + 2 = 6 are new. Row 1 still has ∞ in columns 0 and 3: those routes need vertex 2.

**Cost.** `V` layers × `V²` pairs × `O(1)` = `Θ(V³)` time, whatever the number of edges. Memory `Θ(V²)` with the in-place update (deep dive 3). The matrix itself is the input format: an adjacency matrix with `∞` for missing edges, `0` on the diagonal, and the **minimum** weight for parallel edges.

## Why k must be the outer loop

The DP layers are indexed by `k`. With `k` outermost, every pair is revisited once per layer, and in layer `k` the values it reads, `d[i][k]` and `d[k][j]`, already account for all intermediates below `k`. With `k` innermost (`for i: for j: for k:`), each pair `(i, j)` is finalized in one visit, and the values it reads are whatever the earlier pairs happened to produce.

> **k innermost misses a three-edge path**
>
> Edges 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). The only path from 0 to 2 is 0 → 1 → 3 → 2 = 17. With `i`, `j`, `k` order: pair (0, 2) is processed before pair (0, 3) and before every pair with `i = 1`. At that moment `d[0][k] + d[k][2] = ∞` for every `k` (`d[0][1] = 3` but `d[1][2] = ∞`; `d[0][3] = ∞` still), so `d[0][2]` stays `∞` forever. Measured: the `k`-innermost version is wrong on **407 of 1000** random 6-vertex graphs.

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (3)
1 -> 3 (5)
3 -> 2 (9)
```

The path 0 → 1 → 3 → 2 needs d[0][3] (from 0 → 1 → 3) and d[1][2] (from 1 → 3 → 2) before the pair (0, 2) is decided. Only the k-outer order guarantees that.

**Rule of thumb.** "The loop over the DP stage goes outside." In [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) the stage is the item; here it is the set of allowed intermediates. A wrong order does not crash: it silently returns too-large distances, which is why the counterexample is worth remembering.

## One matrix: why the in-place update is safe

The recurrence reads layer `k` and writes layer `k + 1`. Two matrices would be obviously correct; the standard code overwrites one. During iteration `k`, some entries already hold layer `k + 1` when others are read. Is that a problem?

> **Row k and column k are fixed during iteration k**
>
> The update at `(i, j)` reads only `d[i][k]` and `d[k][j]`. Consider an entry of column `k`: its update is `d[i][k] = min(d[i][k], d[i][k] + d[k][k])`. With no negative cycle, `d[k][k] = 0` (it starts at 0, only decreases, and a negative value would be the weight of a negative closed walk). So `d[i][k] + 0` is never smaller: **column `k` does not change** in iteration `k`; likewise row `k` (`d[k][j] = min(d[k][j], d[k][k] + d[k][j])`). Every read in iteration `k` therefore sees the same value whether its entry was already visited or not, namely `Dₖ`. So one matrix computes exactly the two-matrix result.

**A sandwich argument also works, and covers negative edges loosely:** every value ever stored is the weight of some walk from `i` to `j` (so never below `δ` when there is no negative cycle), and after iteration `k` it is at most `Dₖ₊₁(i, j)` (values only decrease, and the reads are at most `Dₖ`). Hence at the end `d = δ`.

**Practical consequence in Python:** hoist `dk = d[k]` and `dik = d[i][k]` out of the inner loop; they are constant during iteration `k` (and if `dik` is `∞`, the whole row `i` can be skipped). Measured on random dense graphs: plain triple loop 0.078 / 0.57 / 4.56 s for `V` = 100 / 200 / 400; hoisted 0.045 / 0.32 / 2.97 s. Both grow about **×8 per doubling**, the cubic signature.

## Negative cycles: read the diagonal

Floyd–Warshall accepts negative edges. If the graph has a negative cycle, distances through it are `−∞`, and the algorithm cannot return them as numbers, but it **detects** them: after the run, the graph has a negative cycle **iff** some `d[i][i] < 0`.

> **Detection: both directions**
>
> **If `d[i][i] < 0`:** every stored value is the weight of some walk (it starts as an edge or 0 and is only replaced by sums of stored values), so there is a closed walk through `i` of negative weight, and every negative closed walk contains a negative simple cycle.
>
> **If a negative cycle `C` exists:** the induction from deep dive 1 never used simplicity for the upper bound: for every path `P` from `i` to `j` whose intermediates are distinct and lie in `{0, …, k − 1}`, after `k` iterations `d[i][j] ≤ w(P)` (split `P` at `k` if it passes through it). Let `h` be the highest-numbered vertex of `C`, and read `C` as a path from `h` to `h`: its intermediates are distinct and all `< h`. After iteration `h − 1` (or at the start if `h = 0`, where `C` is a self-loop), `d[h][h] ≤ w(C) < 0`, and values never increase.

**Which pairs are `−∞`?** `δ(i, j) = −∞` iff some walk from `i` to `j` passes through a vertex `k` on a negative cycle, i.e. iff there is `k` with `d[i][k] < ∞`, `d[k][k] < 0` and `d[k][j] < ∞`. One extra `O(V³)` pass marks them (coding exercise 2). Do not trust the other finite values blindly in that case: they are correct for pairs not touched by a negative cycle (any walk improving them would pass through a marked `k`).

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (1)
1 -> 2 (-3)
2 -> 3 (1)
3 -> 1 (1)
highlighted nodes: 1, 2, 3
```

The cycle 1 → 2 → 3 → 1 weighs −3 + 1 + 1 = −1. After the run d[1][1] = −1, d[2][2] = −1, d[3][3] = −2 (closed walks around the cycle, repeated), while d[0][0] = 0: vertex 0 reaches the cycle but no cycle returns to it. So (0, 1), (0, 2), (0, 3) and all pairs among 1, 2, 3 are −∞; pairs (x, 0) with x ≠ 0 stay ∞.

> **Magnitudes can explode**
>
> With a negative cycle, values keep doubling-style decreases across iterations (a walk can go around the cycle once per layer and then concatenate). In Python integers grow without limit, but in languages with 64-bit integers the entries can overflow and wrap to large positive numbers. Detect first, or clamp values at some `−LIMIT`.

## Reconstructing paths with next[i][j]

Distances alone do not say which route to take. Keep a second matrix `nxt[i][j]` = the vertex that follows `i` on a best known path to `j`. Initialize `nxt[i][j] = j` for every edge and `nxt[i][i] = i`; whenever the update improves `d[i][j]` through `k`, set `nxt[i][j] = nxt[i][k]` (the path to `j` now starts the way the path to `k` starts). To list the path, start at `i` and repeatedly jump to `nxt[cur][j]` until reaching `j`: at most `V − 1` steps.

> **Invariant of nxt**
>
> Whenever `d[i][j] < ∞` (`i ≠ j`), `x = nxt[i][j]` is a neighbour of `i` with `d[i][j] = w(i, x) + d[x][j]` for the **final** values when there is no negative cycle. Sketch: when the entry is set (as `j` itself, or copied from `nxt[i][k]`), it is the first edge of the walk whose weight is stored; after the algorithm ends, all values are exact, and a first edge of some shortest path to `k` followed by shortest paths is a shortest path. Following `nxt` therefore strictly decreases the remaining distance along a shortest path and ends at `j` in at most `V − 1` steps.

An alternative stores the **last intermediate** `via[i][j] = k` and reconstructs recursively (path(i, k) + path(k, j)); `nxt` is simpler and iterative. Both cost `O(V²)` extra memory.

## Transitive closure and other path algebras

*Advanced/Optional*

**Transitive closure** (Warshall 1962): `reach[i][j]` = is there a path from `i` to `j`? Replace `min` by **or** and `+` by **and**: `reach[i][j] |= reach[i][k] and reach[k][j]`. The same invariant and loop order apply. With rows as Python integers (bit `j` of `row[i]` = reach), the inner loop over `j` becomes one big **or**: `if row[i] >> k & 1: row[i] |= row[k]`. Measured on random graphs with `E = 2V`: `V = 400`, boolean lists 0.77 s vs bitsets 0.029 s; `V = 1000` bitsets 0.20 s. The work is `V³/64` machine-word operations. (For a single source, plain BFS is `O(V + E)`; the closure is for many queries.)

```python
def closure(V, edges):
    row = [1 << i for i in range(V)]           # every vertex reaches itself
    for u, v in edges:
        row[u] |= 1 << v
    for k in range(V):
        bit = 1 << k
        for i in range(V):
            if row[i] & bit:                   # i reaches k ...
                row[i] |= row[k]               # ... so i reaches all that k reaches
    return row

r = closure(4, [(0, 1), (1, 2), (3, 0)])
print([bin(x) for x in r])
print(bool(r[3] >> 2 & 1), bool(r[2] >> 0 & 1))
# ['0b111', '0b110', '0b100', '0b1111']
# True False
```

Bit j of r[i] says whether i reaches j. The update reads row k, which does not change during iteration k (it can only gain bits it already has).

**Other path algebras.** The proof only used that "combine along a path" (`+`) is associative and that "choose between paths" (`min`) is associative, commutative and distributes over it; for `min` and `+` it also needs no negative cycles. Replacing the pair gives other all-pairs problems with the same three loops:

| problem | along a path | between paths | start values |
| --- | --- | --- | --- |
| shortest path | `+` | `min` | edge weight, 0 on the diagonal, `∞` otherwise |
| reachability | and | or | edge = true, diagonal true |
| widest (bottleneck) path | `min` of capacities | `max` | capacity, `∞` on the diagonal, 0 otherwise |
| most reliable path | `×` of probabilities | `max` | probability, 1 on the diagonal, 0 otherwise |
| ratios (evaluate division) | `×` | any known value | given ratios and their inverses |

## Floyd–Warshall, V × Dijkstra or Johnson?

*Advanced/Optional*

| method | time | negative edges | best when |
| --- | --- | --- | --- |
| Floyd–Warshall | `Θ(V³)` | yes; detects negative cycles | dense graphs, `V ≤` a few hundred in Python, matrix input, closure-style variants |
| `V ×` Dijkstra (binary heap) | `O(V (V + E) log V)` | no | sparse graphs with non-negative weights |
| Johnson | `O(V E log V)` + one Bellman–Ford `O(V E)` | yes (no negative cycles) | sparse graphs with negative edges |
| `V ×` BFS | `O(V (V + E))` | unweighted only | unit weights |

**Measured (CPython 3.13.5, random graphs, both returning all `V²` distances):** `V = 400`, `E ≈ 1,600`: Floyd 3.35 s vs `V ×` Dijkstra 0.18 s. `V = 800`, `E ≈ 3,200`: 32.2 s vs 1.07 s. Dense `V = 400`, `E ≈ 80,000`: Floyd 2.94 s, Dijkstra still 2.07 s. In theory the dense case favours Floyd (`V³ = 6.4 × 10⁷` vs `V · E · log V ≈ 2.8 × 10⁸`), but in CPython every Floyd step is interpreted bytecode while `heapq` runs in C. In C++ or Java, where both loops are compiled, Floyd's tight, cache-friendly loops usually win on dense graphs. **Theory says what scales; measurement says what is fast in your language.**

**Johnson** ([Bellman–Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md)) reweights with potentials `h` from one Bellman–Ford run, `w′(u, v) = w(u, v) + h(u) − h(v) ≥ 0`, runs Dijkstra from every vertex, and corrects the distances back. It is the method of choice for sparse graphs with negative edges. In interviews, Floyd–Warshall is usually the expected answer when `V ≤ 100`–`400` and all pairs are needed; say why and state the cubic cost.

## See it

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (3)
0 -> 3 (7)
1 -> 2 (2)
2 -> 0 (5)
2 -> 3 (1)
3 -> 1 (4)
```

The running example.

```text
 0 1 2 3
0 0 3 ∞ 7
1 ∞ 0 2 ∞
2 5 ∞ 0 1
3 ∞ 4 ∞ 0
```

D₀: direct edges only (0 on the diagonal, ∞ for missing edges). Rows are sources, columns targets.

```text
 0 1 2 3
0 0 3 5 6
1 7 0 2 3
2 5 5 0 1
3 11 4 6 0
highlighted (row, column): (3, 2)
```

Final distances. The last iteration (k = 3) improves only d[2][1]: 2 → 3 → 1 = 1 + 4 = 5 beats 2 → 0 → 1 = 8.

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (1)
1 -> 2 (-3)
2 -> 3 (1)
3 -> 1 (1)
highlighted nodes: 1, 2, 3
```

A negative cycle 1 → 2 → 3 → 1 (weight −1): the diagonal entries of 1, 2, 3 end negative.

## The code

### Listing 1: Floyd–Warshall with negative-cycle detection

```python
INF = float('inf')

def floyd_warshall(V, edges):
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)               # parallel edges: keep the lightest
    for k in range(V):                          # allow k as an intermediate
        dk = d[k]                               # row k is fixed in this iteration
        for i in range(V):
            dik = d[i][k]                       # column k is fixed too
            if dik == INF:
                continue
            di = d[i]
            for j in range(V):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    has_negative_cycle = any(d[i][i] < 0 for i in range(V))
    return d, has_negative_cycle

edges = [(0, 1, 3), (0, 3, 7), (1, 2, 2), (2, 0, 5), (2, 3, 1), (3, 1, 4)]
d, neg = floyd_warshall(4, edges)
for row in d:
    print(row)
print(neg)
# [0, 3, 5, 6]
# [7, 0, 2, 3]
# [5, 5, 0, 1]
# [11, 4, 6, 0]
# False
```

- Lines 4–8: `D₀`: 0 on the diagonal, the lightest direct edge, `∞` elsewhere.
- Line 9: The stage loop is outermost: after iteration `k`, `d[i][j]` is the shortest path with intermediates in `{0, …, k}`.
- Lines 10–14: Row `k` and column `k` do not change during iteration `k` (deep dive 3), so they can be read once. If `i` cannot reach `k`, nothing in row `i` can improve through `k`.
- Lines 15–18: The relaxation `d[i][j] = min(d[i][j], d[i][k] + d[k][j])` for every target `j`.
- Line 19: A negative diagonal entry exists iff the graph has a negative cycle.

### Listing 2: k outermost vs k innermost

```python
INF = float('inf')

def start(V, edges):
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    return d

def k_outer(V, edges):
    d = start(V, edges)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return d

def k_inner(V, edges):                          # WRONG: each pair decided once
    d = start(V, edges)
    for i in range(V):
        for j in range(V):
            for k in range(V):
                d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return d

edges = [(0, 1, 3), (1, 3, 5), (3, 2, 9)]
print(k_outer(4, edges)[0][2], k_inner(4, edges)[0][2])
# 17 inf
```

- Lines 11–17: Correct: every pair is revisited in every stage `k`.
- Lines 19–25: Wrong: pair `(i, j)` is finished in one visit and uses whatever earlier pairs produced. Pair (0, 2) is decided before (0, 3) and (1, 2) are known.
- Lines 27–29: The path 0 → 1 → 3 → 2 (17) is found only by the correct order.

### Listing 3: Path reconstruction with nxt

```python
INF = float('inf')

def floyd_paths(V, edges):
    d = [[INF] * V for _ in range(V)]
    nxt = [[None] * V for _ in range(V)]
    for i in range(V):
        d[i][i], nxt[i][i] = 0, i
    for u, v, w in edges:
        if w < d[u][v]:
            d[u][v], nxt[u][v] = w, v
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
                    nxt[i][j] = nxt[i][k]       # start the way the path to k starts
    return d, nxt

def path(nxt, i, j):
    if nxt[i][j] is None:
        return []                               # unreachable
    out = [i]
    while i != j:
        i = nxt[i][j]
        out.append(i)
    return out

edges = [(0, 1, 3), (0, 3, 7), (1, 2, 2), (2, 0, 5), (2, 3, 1), (3, 1, 4)]
d, nxt = floyd_paths(4, edges)
print(d[3][0], path(nxt, 3, 0))
print(d[0][3], path(nxt, 0, 3))
# 11 [3, 1, 2, 0]
# 6 [0, 1, 2, 3]
```

- Lines 5–10: `nxt[i][j]` is the first step of the best known route; for a direct edge it is `j` itself.
- Lines 14–16: When the route through `k` wins, the new route begins with the first step of the route from `i` to `k`.
- Lines 19–26: Follow first steps until the target. Each step moves along a shortest path, so at most `V − 1` steps.

### Listing 4: Marking the pairs whose distance is −∞

```python
INF = float('inf')

def all_pairs_with_cycles(V, edges):
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    on_cycle = [k for k in range(V) if d[k][k] < 0]
    for i in range(V):
        for j in range(V):
            if any(d[i][k] < INF and d[k][j] < INF for k in on_cycle):
                d[i][j] = -INF                  # a walk i -> k -> (around) -> j
    return d

for row in all_pairs_with_cycles(4, [(0, 1, 1), (1, 2, -3), (2, 3, 1), (3, 1, 1)]):
    print(row)
# [0, -inf, -inf, -inf]
# [inf, -inf, -inf, -inf]
# [inf, -inf, -inf, -inf]
# [inf, -inf, -inf, -inf]
```

- Lines 9–13: The ordinary run. Values involving the cycle are finite but meaningless.
- Lines 14–18: Vertex `k` lies on a negative cycle iff `d[k][k] < 0`. A pair is `−∞` iff it can reach such a `k` and `k` can reach `j`: go around the cycle as often as you like in between.
- Lines 21–27: Vertex 0 reaches the cycle but nothing returns to 0: `d[0][0]` stays 0 and row 0 is `−∞` elsewhere; column 0 stays `∞`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Floyd–Warshall | `Θ(V³)` | `Θ(V³)` | `Θ(V³)` | `Θ(V²)` | `V` stages × `V²` pairs, `O(1)` each, independent of `E` (skipping `d[i][k] = ∞` rows only helps on graphs with poor reachability). One matrix suffices because row and column `k` are fixed in stage `k`. Measured 0.045 / 0.32 / 2.97 s for `V` = 100 / 200 / 400 (×8 per doubling). |
| with `nxt` reconstruction | – | – | `Θ(V³)` + `O(V)` per path | `Θ(V²)` | One more assignment per improvement; listing a path follows at most `V − 1` first steps. |
| negative-cycle check / −∞ marking | – | – | `O(V)` / `O(V³)` | `Θ(V²)` | Scan the diagonal; marking checks every pair against every cycle vertex. |
| transitive closure (bitsets) | – | – | `Θ(V³ / w)` word operations | `Θ(V² / w)` words | Each "i reaches k" adds a whole row with one big-integer or. Measured `V = 400`: 0.029 s vs 0.77 s with booleans. |
| `V ×` Dijkstra | – | – | `O(V (V + E) log V)` | `Θ(V²)` output | Non-negative weights only. Measured sparse `V = 800`, `E ≈ 3,200`: 1.07 s vs Floyd 32.2 s. |
| Johnson | – | – | `O(V E log V)` | `Θ(V²)` output | One Bellman–Ford (`O(V E)`) for potentials, then `V` Dijkstras on non-negative reweighted edges. |

**No best case.** Floyd–Warshall runs all `V³` steps whatever the graph; only the row skip for unreachable `k` varies. That predictability is a strength (simple, cache-friendly, easy to reason about) and a weakness (a sparse graph with `V = 10⁴` needs `10¹²` steps, far beyond any language).

**Theory vs practice.** On a dense `V = 400` graph theory favours Floyd by about 4× in step counts, yet CPython measured Dijkstra faster (2.07 vs 2.94 s) because `heapq` is C code and Floyd's inner loop is interpreted. In a compiled language the ranking flips. Quote the asymptotics, then measure in the language you use.

## Worked examples

### Filling the matrix stage by stage

Run Floyd–Warshall on the running example (0 → 1 (3), 0 → 3 (7), 1 → 2 (2), 2 → 0 (5), 2 → 3 (1), 3 → 1 (4)) and record what each stage changes.

**Step 1.** Start: direct edges.

```text
 0 1 2 3
0 0 3 ∞ 7
1 ∞ 0 2 ∞
2 5 ∞ 0 1
3 ∞ 4 ∞ 0
```

**Step 2.** k = 0 (paths may pass through 0): only 2 → 0 → 1 = 5 + 3 = 8 improves d[2][1] (∞ → 8). Nothing else enters 0 except from 2.

```text
 0 1 2 3
0 0 3 ∞ 7
1 ∞ 0 2 ∞
2 5 8 0 1
3 ∞ 4 ∞ 0
highlighted (row, column): (3, 2)
```

**Step 3.** k = 1: d[0][2] = 3 + 2 = 5, d[3][2] = 4 + 2 = 6.

```text
 0 1 2 3
0 0 3 5 7
1 ∞ 0 2 ∞
2 5 8 0 1
3 ∞ 4 6 0
highlighted (row, column): (1, 3) (4, 3)
```

**Step 4.** k = 2: d[0][3] = 5 + 1 = 6 (beats 7), d[1][0] = 2 + 5 = 7, d[1][3] = 2 + 1 = 3, d[3][0] = 6 + 5 = 11.

```text
 0 1 2 3
0 0 3 5 6
1 7 0 2 3
2 5 8 0 1
3 11 4 6 0
highlighted (row, column): (1, 4) (2, 1) (2, 4) (4, 1)
```

**Step 5.** k = 3: d[2][1] = 1 + 4 = 5 (beats 8). Final matrix; no negative diagonal entry.

```text
 0 1 2 3
0 0 3 5 6
1 7 0 2 3
2 5 5 0 1
3 11 4 6 0
highlighted (row, column): (3, 2)
```

**Takeaway:** Stage k answers one question for every pair: does going through k help, given the best routes through 0 … k − 1?

### Watching the k-innermost version fail

Edges 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). Trace the `i`, `j`, `k` order for the pairs with `i = 0`.

**Step 1.** (0, 1): already 3. (0, 2): try k = 0…3: `d[0][1] + d[1][2] = 3 + ∞`, `d[0][3] + d[3][2] = ∞ + 9`. Stays ∞, and pair (0, 2) is never visited again.

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (3)
1 -> 3 (5)
3 -> 2 (9)
```

**Step 2.** (0, 3): `d[0][1] + d[1][3] = 3 + 5 = 8`. Now known, but too late for (0, 2).

**Step 3.** Row 1 later finds `d[1][2] = 5 + 9 = 14`. Correct answer for (0, 2): 17; the k-inner result: ∞.

**Step 4.** With k outer: k = 1 gives d[0][3] = 8; k = 3 gives d[0][2] = d[0][3] + d[3][2] = 17.

**Takeaway:** The stage index must be outermost so every pair sees every stage.

### Detecting a negative cycle

Edges 0 → 1 (1), 1 → 2 (−3), 2 → 3 (1), 3 → 1 (1). Trace the diagonal.

**Step 1.** k = 0: nothing enters 0, so nothing improves. k = 1: d[3][2] = 1 + (−3) = −2 and d[0][2] = 1 + (−3) = −2. The diagonal is still [0, 0, 0, 0].

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (1)
1 -> 2 (-3)
2 -> 3 (1)
3 -> 1 (1)
highlighted nodes: 1, 2, 3
```

**Step 2.** k = 2: d[3][3] = d[3][2] + d[2][3] = −2 + 1 = **−1**. That is the closed walk 3 → 1 → 2 → 3 with intermediates 1 and 2, all below 3, exactly as the proof predicts for the highest vertex of the cycle (after stage h − 1 = 2). Also d[1][3] = −2 and d[0][3] = −1.

**Step 3.** k = 3: d[1][1] = d[1][3] + d[3][1] = −2 + 1 = −1; d[2][2] = d[2][3] + d[3][2] = 1 − 2 = −1; d[3][3] = d[3][3] + d[3][3] = −2 (around the cycle twice). Final diagonal [0, −1, −1, −2].

**Step 4.** Vertices 1, 2, 3 lie on the negative cycle; 0 does not (d[0][0] = 0) but reaches it, so row 0 is −∞ except d[0][0]. Report "negative cycle", or mark the −∞ pairs (listing 4).

**Takeaway:** Negative cycles show up on the diagonal; mark pairs through them as −∞ instead of reporting numbers.

### Reconstructing 3 → 0

In the running example, the final `nxt` matrix is `[[0, 1, 1, 1], [2, 1, 2, 2], [0, 3, 2, 3], [1, 1, 1, 3]]`. List the shortest path from 3 to 0 and check its weight.

**Step 1.** `nxt[3][0] = 1`: the path starts 3 → 1. (It was copied at k = 2 from `nxt[3][2] = 1`, which came from `nxt[3][1] = 1` at k = 1.)

**Step 2.** `nxt[1][0] = 2`: 1 → 2. `nxt[2][0] = 0`: 2 → 0. Path 3 → 1 → 2 → 0.

**Step 3.** Weight 4 + 2 + 5 = 11 = d[3][0]. ✓

```text
 0 1 2 3
0 0 3 5 6
1 7 0 2 3
2 5 5 0 1
3 11 4 6 0
highlighted (row, column): (4, 1)
```

**Step 4.** Each jump moves to a vertex whose own distance to 0 is smaller by exactly the edge weight: 11 → 7 → 5 → 0.

**Takeaway:** nxt stores only first steps; following them traces a shortest path in O(path length).

## Mistakes and edge cases

### k inside the i/j loops

The stage loop must be outermost. `for i: for j: for k:` misses paths (0 → 1 → 3 → 2: ∞ instead of 17; wrong on 407/1000 random 6-vertex graphs). The code still looks plausible, so the error survives casual testing.

### Forgetting the diagonal or parallel edges

Initialize `d[i][i] = 0` and keep the **minimum** of parallel edges (`min`, not overwrite). An undirected graph needs both directions. A self-loop with negative weight is a negative cycle: `d[i][i] = min(0, w)`.

### Infinity arithmetic

With `float('inf')`, `inf + x` stays `inf` and comparisons work; with a large integer sentinel like `10⁹`, `INF + INF` may exceed `INF` harmlessly but `INF + (negative)` can become "less than INF" and fake a path. Skip the update when either term is the sentinel, or use real infinity.

### "Floyd–Warshall fails with negative edges"

It handles negative edges; only negative **cycles** make distances undefined, and it detects those through the diagonal. Dijkstra is the one that fails on negative edges.

### "For dense graphs Floyd is always faster"

True in step count, not necessarily in CPython: dense `V = 400` measured Floyd 2.94 s vs `V ×` Dijkstra 2.07 s. On sparse graphs Dijkstra wins by far (32.2 s vs 1.07 s at `V = 800`). Choose by `V`, `E`, weight signs, and language.

### Undirected negative edge

An undirected edge of weight −1 is two directed edges forming a negative 2-cycle: every pair that can reach it becomes −∞. Undirected shortest paths with negative edges are a different (matching-based) problem.

### Using it when V is large

State the cost before coding: `V³`. `V = 100` is `10⁶` steps (instant), `V = 500` is `1.25 × 10⁸` (seconds in Python), `V = 10⁴` is out of reach. For one source, or for sparse graphs, use BFS / Dijkstra / Bellman–Ford instead.

## Summary

- **State:** `Dₖ(i, j)` = shortest path with intermediates in `{0, …, k − 1}`. **Transition:** `Dₖ₊₁(i, j) = min(Dₖ(i, j), Dₖ(i, k) + Dₖ(k, j))`. Proof: a shortest simple path avoids `k` or splits at it once.
- **k outermost.** `k` innermost decides each pair once, too early: 0 → 1 → 3 → 2 gives ∞ instead of 17; 407 of 1000 random 6-vertex graphs wrong.
- **In place is safe:** row and column `k` cannot change in stage `k` unless `d[k][k] < 0`. Hoist `d[k]` and `d[i][k]`.
- **Cost:** `Θ(V³)` time, `Θ(V²)` memory, no best case. Measured 0.045 / 0.32 / 2.97 s for `V` = 100 / 200 / 400.
- **Negative cycles:** exist iff some `d[i][i] < 0` (the highest cycle vertex gets it). Pair `(i, j)` is `−∞` iff `d[i][k], d[k][j] < ∞` for some `k` with `d[k][k] < 0`.
- **Paths:** `nxt[i][j] = j` for edges; on improvement `nxt[i][j] = nxt[i][k]`; follow first steps.
- **Variants:** closure (or/and; bitsets 0.029 s vs 0.77 s at `V = 400`), widest path (max/min), ratios (×), minimum cycle (diagonal starts at `∞`), any order of `k` (reverse deletions).
- **Choose:** sparse non-negative → `V ×` Dijkstra (1.07 s vs 32.2 s at `V = 800`); sparse with negative edges → Johnson; dense or small `V`, matrix input, negative edges → Floyd. Measure in your language.

### Templates

#### Floyd–Warshall

```python
def floyd(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):                       # stage outermost
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return d                                 # negative cycle iff some d[i][i] < 0

print(floyd(3, [(0, 1, 4), (1, 2, -1), (0, 2, 5)]))
# [[0, 4, 3], [inf, 0, -1], [inf, inf, 0]]
```

#### Transitive closure with bitsets

```python
def closure(V, edges):
    row = [1 << i for i in range(V)]
    for u, v in edges:
        row[u] |= 1 << v
    for k in range(V):
        for i in range(V):
            if row[i] >> k & 1:
                row[i] |= row[k]
    return row

print([bin(r) for r in closure(3, [(0, 1), (1, 2)])])
# ['0b111', '0b110', '0b100']
```

## Practice problems

### All-pairs distance matrix

- Level: beginner
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/#pr-floyd-warshall-all-pairs

Given `V` and a list of directed weighted edges `(u, v, w)` with non-negative weights, return the `V × V` matrix of shortest distances, with `-1` for unreachable pairs.

#### Examples

```text
V = 3, edges = [(0, 1, 4), (1, 2, 1), (0, 2, 7)]
=> [[0, 4, 5], [-1, 0, 1], [-1, -1, 0]]

V = 2, edges = []
=> [[0, -1], [-1, 0]]
```

#### Constraints

- `1 ≤ V ≤ 100`
- `0 ≤ E ≤ V²`
- `0 ≤ w ≤ 10⁶`; parallel edges allowed

#### Hints

1. Start from direct edges: 0 on the diagonal, the lightest edge where one exists.
2. Allow vertex `k` as an intermediate: `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`.
3. Put `k` in the outer loop; convert `∞` to −1 at the end.

#### Brute force

Bellman–Ford from every source: `V − 1` rounds of relaxing all edges.

```python
def all_pairs(V, edges):
    INF = float('inf')
    out = []
    for s in range(V):
        d = [INF] * V
        d[s] = 0
        for _ in range(V - 1):
            for u, v, w in edges:
                if d[u] + w < d[v]:
                    d[v] = d[u] + w
        out.append([x if x < INF else -1 for x in d])
    return out
```

Time: `O(V² E)`. Space: `O(V²)`.

#### Optimized solution

Floyd–Warshall on one matrix.

```python
def all_pairs(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return [[x if x < INF else -1 for x in row] for row in d]
```

Time: `Θ(V³)`. Space: `Θ(V²)`.

#### Why it works

Invariant: after stage `k`, `d[i][j]` is the shortest path with intermediates in `{0, …, k}` (deep dive 1: a shortest simple path either avoids `k` or splits at it into two paths with smaller intermediates). In-place is safe because row and column `k` are fixed during stage `k`. After all `V` stages every path is allowed, so `d = δ`. Non-negative weights rule out negative cycles.

### City with the fewest neighbours within a threshold

- Level: easy
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/#pr-floyd-warshall-city-threshold

`n` cities and undirected weighted roads `[u, v, w]`. For each city count the other cities reachable with total distance at most `threshold`. Return the city with the **smallest** count; on ties, the one with the **largest** number.

#### Examples

```text
n = 4, edges = [[0, 1, 3], [1, 2, 1], [1, 3, 4], [2, 3, 1]], threshold = 4
=> 3

n = 5, edges = [[0, 1, 2], [0, 4, 8], [1, 2, 3], [1, 4, 2], [2, 3, 1], [3, 4, 1]], threshold = 2
=> 0
```

#### Constraints

- `2 ≤ n ≤ 100`
- `1 ≤ w, threshold ≤ 10⁴`
- roads are undirected; at most one road per pair

#### Hints

1. You need distances between all pairs, and `n ≤ 100`.
2. Undirected: set both `d[u][v]` and `d[v][u]`.
3. Iterate cities in increasing order and use `<=` when comparing counts, so the largest index wins ties.

#### Brute force

Dijkstra from every city.

```python
import heapq

def find_the_city(n, edges, threshold):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    best_city, best_count = -1, n + 1
    for s in range(n):
        dist = {s: 0}
        heap = [(0, s)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist.get(v, float('inf')):
                    dist[v] = d + w
                    heapq.heappush(heap, (d + w, v))
        count = sum(1 for v, d in dist.items() if v != s and d <= threshold)
        if count <= best_count:
            best_city, best_count = s, count
    return best_city
```

Time: `O(n (n + E) log n)`. Space: `O(n + E)`.

#### Optimized solution

Floyd–Warshall, then count per row.

```python
def find_the_city(n, edges, threshold):
    INF = float('inf')
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = d[v][u] = min(d[u][v], w)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    best_city, best_count = -1, n + 1
    for i in range(n):
        count = sum(1 for j in range(n) if j != i and d[i][j] <= threshold)
        if count <= best_count:                 # ties: the later city wins
            best_city, best_count = i, count
    return best_city
```

Time: `Θ(n³)`. Space: `Θ(n²)`.

#### Why it works

Floyd–Warshall gives exact distances for every pair (positive weights, so no negative cycles; both directions of each road are edges). The count for city `i` is the number of `j ≠ i` with `d[i][j] ≤ threshold`. Scanning cities in increasing order with `<=` makes a later city replace an earlier one with the same count, so the largest index wins ties.

### Course schedule IV (prerequisite queries)

- Level: medium
- Patterns: Weighted shortest path, Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/#pr-floyd-warshall-course-prerequisites

There are `n` courses; `prerequisites[i] = [a, b]` means `a` must be taken before `b` (the graph is a DAG). Prerequisites are transitive. Answer `queries[j] = [u, v]`: is `u` a (direct or indirect) prerequisite of `v`? Return a list of booleans.

#### Examples

```text
n = 3, prerequisites = [[1, 2], [1, 0], [2, 0]], queries = [[1, 0], [1, 2]]
=> [True, True]

n = 2, prerequisites = [[1, 0]], queries = [[0, 1], [1, 0]]
=> [False, True]
```

#### Constraints

- `2 ≤ n ≤ 100`
- `0 ≤` prerequisites `≤ n(n − 1)/2`
- `1 ≤` queries `≤ 10⁴`
- no query asks `u = v`

#### Hints

1. One DFS per query costs `O(n + E)` each: up to `10⁴` of them.
2. Precompute reachability for all pairs: the transitive closure.
3. Warshall: `reach[i] |= reach[k]` whenever `i` reaches `k`, with `k` outermost. Rows as integers make it fast.

#### Brute force

DFS from `u` for each query.

```python
def check_if_prerequisite(n, prerequisites, queries):
    adj = [[] for _ in range(n)]
    for a, b in prerequisites:
        adj[a].append(b)
    out = []
    for u, v in queries:
        seen, stack = {u}, [u]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append(y)
        out.append(v in seen)
    return out
```

Time: `O(Q (n + E))`. Space: `O(n + E)`.

#### Optimized solution

Transitive closure with bitset rows, then `O(1)` per query.

```python
def check_if_prerequisite(n, prerequisites, queries):
    row = [0] * n
    for a, b in prerequisites:
        row[a] |= 1 << b
    for k in range(n):
        bit = 1 << k
        for i in range(n):
            if row[i] & bit:
                row[i] |= row[k]
    return [bool(row[u] >> v & 1) for u, v in queries]
```

Time: `O(n³ / w + Q)`. Space: `O(n² / w)`.

#### Why it works

Warshall's invariant: after stage `k`, bit `j` of `row[i]` is set iff there is a path from `i` to `j` (of at least one edge) whose intermediates lie in `{0, …, k}`. A path through `k` splits into `i ⇝ k` and `k ⇝ j` with smaller intermediates, which the update `row[i] |= row[k]` combines; reading `row[k]` in stage `k` is safe because it can only gain bits it already contains (`k` reaching itself adds nothing new). After `n` stages, the bit means "`u` is a prerequisite of `v`". Each query is a bit test.

### Evaluate division

- Level: medium
- Patterns: Weighted shortest path, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/#pr-floyd-warshall-evaluate-division

You are given equations `a / b = value` (variables are strings, values positive floats) and queries `c / d`. Return each query's value if it can be derived from the equations, else `-1.0`. A variable that never appears gives `-1.0`, even for `x / x`.

#### Examples

```text
equations = [["a", "b"], ["b", "c"]], values = [2.0, 3.0], queries = [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]]
=> [6.0, 0.5, -1.0, 1.0, -1.0]
```

#### Constraints

- `1 ≤` equations `≤ 20` (so at most 40 variables)
- values in `(0, 20]`
- the equations are consistent

#### Hints

1. Make a graph: `a → b` with weight `value` and `b → a` with weight `1/value`.
2. A query is the product of weights along any path: consistency makes every path give the same product.
3. Floyd–Warshall with "×" instead of "+" and "any known value" instead of "min".

#### Brute force

DFS from the numerator for each query, multiplying weights.

```python
def calc_equation(equations, values, queries):
    adj = {}
    for (a, b), v in zip(equations, values):
        adj.setdefault(a, []).append((b, v))
        adj.setdefault(b, []).append((a, 1 / v))
    out = []
    for c, d in queries:
        if c not in adj or d not in adj:
            out.append(-1.0)
            continue
        seen, stack, found = {c}, [(c, 1.0)], -1.0
        while stack:
            x, prod = stack.pop()
            if x == d:
                found = prod
                break
            for y, w in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append((y, prod * w))
        out.append(found)
    return out
```

Time: `O(Q (V + E))`. Space: `O(V + E)`.

#### Optimized solution

Index the variables; Floyd–Warshall over ratios fills every derivable pair.

```python
def calc_equation(equations, values, queries):
    index = {}
    for a, b in equations:
        for x in (a, b):
            index.setdefault(x, len(index))
    V = len(index)
    r = [[None] * V for _ in range(V)]
    for i in range(V):
        r[i][i] = 1.0
    for (a, b), v in zip(equations, values):
        r[index[a]][index[b]] = v
        r[index[b]][index[a]] = 1 / v
    for k in range(V):
        for i in range(V):
            if r[i][k] is None:
                continue
            for j in range(V):
                if r[i][j] is None and r[k][j] is not None:
                    r[i][j] = r[i][k] * r[k][j]
    out = []
    for c, d in queries:
        if c in index and d in index and r[index[c]][index[d]] is not None:
            out.append(r[index[c]][index[d]])
        else:
            out.append(-1.0)
    return out
```

Time: `O(V³ + Q)`. Space: `O(V²)`.

#### Why it works

Consistency means every path from `c` to `d` multiplies to the same ratio `c/d` (each edge weight is the true ratio of its endpoints, and the product telescopes). So "choose between paths" can be "keep any known value", and the Floyd invariant becomes: after stage `k`, `r[i][j]` is known iff some path from `i` to `j` has intermediates in `{0, …, k}`, and then it equals `i/j`. The proof is Warshall's reachability argument, carrying the telescoping product along. Unknown variables are absent from `index` and answer −1.0.

### Number of possible sets of closing branches

- Level: hard
- Patterns: Weighted shortest path, Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/#pr-floyd-warshall-closing-branches

A company has `n` branches joined by undirected roads `[u, v, w]` (parallel roads allowed). It may close any set of branches (roads touching a closed branch disappear). A set of remaining branches is **valid** if every pair of remaining branches is at distance at most `max_distance` using only remaining branches. Count the subsets of branches that can be closed so that the remaining set is valid (closing all branches, or all but one, is valid).

#### Examples

```text
n = 3, max_distance = 5, roads = [[0, 1, 2], [1, 2, 10], [0, 2, 10]]
=> 5

n = 3, max_distance = 5, roads = [[0, 1, 20], [0, 1, 10], [1, 2, 2], [0, 2, 2]]
=> 7

n = 1, max_distance = 10, roads = []
=> 2
```

#### Constraints

- `1 ≤ n ≤ 10`
- `1 ≤ w ≤ 1000`, `1 ≤` `max_distance` `≤ 10⁵`
- `0 ≤` roads `≤ 1000`

#### Hints

1. `n ≤ 10`: there are only `2¹⁰ = 1024` subsets of remaining branches.
2. For each subset, you need all-pairs distances among the remaining branches.
3. Run Floyd–Warshall with `k`, `i`, `j` restricted to the subset: `O(2ⁿ · n³) ≈ 10⁶` steps.

#### Brute force

For each subset, Bellman–Ford from every remaining branch using only remaining roads.

```python
def number_of_sets(n, max_distance, roads):
    INF = float('inf')
    count = 0
    for mask in range(1 << n):
        alive = [i for i in range(n) if mask >> i & 1]
        live_roads = [(u, v, w) for u, v, w in roads if mask >> u & 1 and mask >> v & 1]
        ok = True
        for s in alive:
            d = [INF] * n
            d[s] = 0
            for _ in range(max(len(alive) - 1, 0)):
                for u, v, w in live_roads:
                    if d[u] + w < d[v]:
                        d[v] = d[u] + w
                    if d[v] + w < d[u]:
                        d[u] = d[v] + w
            if any(d[t] > max_distance for t in alive):
                ok = False
                break
        count += ok
    return count
```

Time: `O(2ⁿ · n² · R)` for `R` roads. Space: `O(n + R)`.

#### Optimized solution

Base matrix with the lightest road per pair, then per subset a Floyd–Warshall restricted to the alive vertices.

```python
def number_of_sets(n, max_distance, roads):
    INF = float('inf')
    base = [[INF] * n for _ in range(n)]
    for i in range(n):
        base[i][i] = 0
    for u, v, w in roads:
        if w < base[u][v]:
            base[u][v] = base[v][u] = w
    count = 0
    for mask in range(1 << n):
        alive = [i for i in range(n) if mask >> i & 1]
        d = [row[:] for row in base]
        for k in alive:
            for i in alive:
                for j in alive:
                    if d[i][k] + d[k][j] < d[i][j]:
                        d[i][j] = d[i][k] + d[k][j]
        if all(d[i][j] <= max_distance for i in alive for j in alive):
            count += 1
    return count
```

Time: `O(2ⁿ · n³)`. Space: `O(n²)`.

#### Why it works

A subset `S` of remaining branches defines the induced subgraph. Floyd–Warshall with `k` ranging over `S` in the outer loop and `i, j ∈ S` computes shortest paths of that subgraph: the invariant is the usual one with "intermediates in the first `t` alive vertices", and vertices outside `S` are never used as intermediates, while edges between alive vertices come from `base` (the lightest parallel road). Entries for dead vertices are never read in a way that matters. The subset is valid iff every alive pair has distance `≤` `max_distance` (unreachable pairs are `∞` and fail). Counting valid `S` counts closing sets, since closing set = complement of `S`. The empty set and single branches are valid automatically.

### Minimum-weight directed cycle

- Level: interview
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/floyd-warshall/#pr-floyd-warshall-min-weight-cycle

Given `V` and directed edges `(u, v, w)` with **positive** weights, return the weight of the lightest directed cycle, or −1 if the graph is acyclic. Self-loops count as cycles.

Adapt Floyd–Warshall with a one-line change to its initialization and prove it.

#### Examples

```text
V = 3, edges = [(0, 1, 2), (1, 2, 3), (2, 0, 4), (1, 0, 10)]
=> 9

V = 2, edges = [(0, 1, 1)]
=> -1
```

#### Constraints

- `1 ≤ V ≤ 150`
- `1 ≤ w ≤ 10⁶`

#### Hints

1. A cycle through `i` is a path from `i` back to `i` of at least one edge.
2. Initialize the diagonal with self-loop weights (or `∞`) instead of 0.
3. After Floyd–Warshall, `d[i][i]` is the lightest closed walk through `i`; take the minimum.

#### Brute force

Enumerate simple cycles by DFS, each started from its smallest vertex.

```python
def min_cycle(V, edges):
    adj = [[] for _ in range(V)]
    for u, v, w in edges:
        adj[u].append((v, w))
    best = float('inf')
    def dfs(start, u, total, on_path):
        nonlocal best
        for v, w in adj[u]:
            if v == start:
                best = min(best, total + w)
            elif v > start and v not in on_path:
                on_path.add(v)
                dfs(start, v, total + w, on_path)
                on_path.discard(v)
    for s in range(V):
        dfs(s, s, 0, {s})
    return best if best < float('inf') else -1
```

Time: exponential (number of simple paths). Space: `O(V)`.

#### Optimized solution

Floyd–Warshall with `d[i][i] = ∞` (or the self-loop weight) at the start; answer `min d[i][i]`.

```python
def min_cycle(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]          # diagonal NOT 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        dk = d[k]
        for i in range(V):
            dik = d[i][k]
            if dik == INF:
                continue
            di = d[i]
            for j in range(V):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    best = min(d[i][i] for i in range(V))
    return best if best < INF else -1
```

Time: `Θ(V³)`. Space: `Θ(V²)`.

#### Why it works

With the diagonal at `∞`, `d[i][j]` means "lightest walk of **at least one edge**". The Floyd invariant still holds for this meaning: a shortest such walk with all weights positive is a simple path when `i ≠ j`, or a simple cycle when `i = j` (repeating a vertex would contain a positive cycle that can be removed). In both cases its intermediates are distinct, so the split-at-`k` argument applies unchanged. Reading row and column `k` in place is still safe: they could change only via `d[k][k] + …`, which only adds a positive cycle and never improves. So after all stages `d[i][i]` is the lightest cycle through `i`, and the minimum over `i` is the lightest cycle overall. Positive weights mean no negative cycles.

Next chapter: [Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)
