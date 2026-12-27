---
title: "Bitmask DP"
description: "DP over subsets in Python: the assignment problem, Held-Karp for the travelling salesman, and iterating submasks. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/
chapter: 77
part: "Dynamic Programming"
label: Advanced/Optional
prerequisites: ["dp-states","bit-manipulation"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Bitmask DP

States over subsets: TSP and assignment problems.

Chapter 77 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognize when the state must contain a **set** of used items (cut-and-paste fails without it) and store it as an `n`-bit mask, for `n` up to about 20.
- Prove that iterating masks in **increasing numeric order** is a valid evaluation order whenever transitions add elements.
- Solve the **assignment problem** with `dp[mask]`, using popcount to recover how many workers are assigned, in `O(2ⁿ · n)` instead of `n!`.
- Implement **Held–Karp** for the travelling salesman problem, `dp[mask][v]` in `O(2ⁿ · n²)` time and `O(2ⁿ · n)` memory, reconstruct the tour, and quote measured limits.
- Model "visit every node" as a search over **(node, mask)** states, and relate it to TSP on the shortest-path closure.
- Enumerate all submasks with `s = (s - 1) & mask` and prove that doing so for every mask costs exactly `3ⁿ` steps; use it for partition DPs.
- [Advanced] Compute sums over all submasks for every mask in `O(n · 2ⁿ)` with **SOS DP**, with a correctness proof.

**Builds on:**

- [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md): The future test (two partial solutions with the same state must have the same best completion), distinguishing pairs that prove a state too small, cost = states × transition, and the constraint signal "`n ≤ 20` → a subset as the state". This chapter is that signal worked out.
- [Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md): Masks as sets: test `mask >> i & 1`, add `mask | 1 << i`, remove `mask & ~(1 << i)`, `int.bit_count()` for the size, lowbit `x & -x`, the submask loop `s = (s - 1) & m`, and Gosper's hack for fixed-size masks. Graph problems here use `n` vertices numbered `0 … n − 1`.

## Introduction

A courier must start at the depot, visit 15 addresses and come back, as cheaply as possible. Trying every order means `14! ≈ 8.7 × 10¹⁰` routes. But look at a partial route: once you are standing at address 7 having visited {2, 5, 7, 9}, the cheapest way to finish does not depend on the **order** in which you visited those four, only on **which** ones are done and **where** you are. There are only `2¹⁵ × 15 ≈ 500,000` such situations. Keep the best cost for each, and the courier's problem shrinks from impossible to under a second.

**Bitmask DP** is DP whose state includes a subset, stored as the bits of an integer. It is the standard tool when the problem is about choosing, ordering or assigning a small number of items (signal: `n ≤ 20`), and it underlies the travelling-salesman, assignment, "visit all nodes", partition and scheduling problems below.

**Predict:** A DP runs over all masks of `n = 16` bits and, for each mask, over all of its submasks. How many (mask, submask) pairs is that? (Give a power.)

**Answer:** 3^16. **`3¹⁶` = 43,046,721**, not `4¹⁶` or `2¹⁶ · 2¹⁶`. Each element is in neither set, in the mask only, or in both: three choices per element (deep dive 5). Measured: 10.4 s in CPython just to enumerate them.

## When the state must be a set

[What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md) showed that "longest simple path" lacks optimal substructure on vertices alone: the best way to finish depends on which vertices are already used. The fix is to put that set into the state. With `n` items, a set is an integer **mask** whose bit `i` is 1 iff item `i` is in the set: `2ⁿ` possible states, each `O(1)` to copy, compare and use as an index.

- **State.** `dp[mask]` (or `dp[mask][v]` with an extra position, "last item", "current vertex"): the best value over partial solutions that have used exactly the items in `mask`.
- **Transition.** Add one item `j ∉ mask`: `dp[mask | 1 << j]` from `dp[mask]` (push), or remove one: `dp[mask]` from `dp[mask ^ 1 << j]` (pull). Or split `mask` into a submask and its complement.
- **Future test.** Two partial solutions with the same mask (and the same extra fields) must have the same best completion. For TSP: the remaining cities and the current city determine every possible continuation and its cost; the order of the visited cities does not.

> **Increasing numeric order is a topological order**
>
> If a transition goes from `mask` to `mask′ = mask | 1 << j` with `j ∉ mask`, then `mask′ = mask + 2ʲ > mask`. More generally, any proper superset is numerically larger (it has every bit of `mask` plus at least one more, so the difference is a positive sum of powers of two). Hence `for mask in range(1 << n)` visits every state after all the states it reads from (pull) or before all the states it writes to (push). Split transitions read proper submasks, which are smaller, so the same loop works.

State and transition counts. CPython does roughly 4 million simple DP updates per second (measured in [Choosing the State](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md)), so 2ⁿ · n is fine to n ≈ 20, 2ⁿ · n² to about 18–20 with care, 3ⁿ to about 15–16.

| `n` | `2ⁿ` | `2ⁿ · n` | `2ⁿ · n²` | `3ⁿ` |
| --- | --- | --- | --- | --- |
| 10 | 1,024 | 10⁴ | 10⁵ | 59,049 |
| 15 | 32,768 | 4.9 × 10⁵ | 7.4 × 10⁶ | 1.4 × 10⁷ |
| 18 | 262,144 | 4.7 × 10⁶ | 8.5 × 10⁷ | 3.9 × 10⁸ |
| 20 | 1,048,576 | 2.1 × 10⁷ | 4.2 × 10⁸ | 3.5 × 10⁹ |
| 25 | 3.4 × 10⁷ | 8.4 × 10⁸ | 2.1 × 10¹⁰ | 8.5 × 10¹¹ |

## The assignment problem: popcount tells you who is next

**Problem.** `n` workers, `n` jobs, `cost[i][j]` for worker `i` doing job `j`; give every worker a different job, minimizing the total. Brute force tries `n!` permutations (measured `n = 10`: 5.61 s).

**State.** Assign workers in a fixed order `0, 1, 2, …`. After assigning the first `t` workers, all that matters is **which** jobs are taken: `dp[mask]` = minimum cost of assigning workers `0 … t − 1` to exactly the jobs in `mask`, where `t` = popcount(`mask`). The worker index is not stored; it is implied by the size of the mask.

```text
dp[0] = 0;   dp[mask] = min over j ∈ mask of ( dp[mask − {j}] + cost[t − 1][j] ),   t = |mask|
```

The last assigned worker, t − 1, took some job j in the mask.

**Cost.** `2ⁿ` masks × `n` choices: `O(2ⁿ · n)`; measured 0.002 s for `n = 10` (against 5.61 s) and 0.91 s for `n = 18`. The [Hungarian algorithm](https://sanoy24.github.io/dsa-academy-site/advanced-graphs/index.md) solves assignment in `O(n³)` for large `n`; the bitmask DP wins on simplicity for `n ≤ 20` and generalizes to rules the Hungarian method cannot express (job `j` only after job `k`, extra cost for adjacent pairs, …).

> **Choose which side to mask**
>
> Mask the **smaller** side. With 10 people and 40 hats (the mastery challenge), a mask over hats has `2⁴⁰` states, a mask over people only `2¹⁰`: process hats one by one, and record which people already have one.

## Travelling salesman: Held–Karp

**Problem.** `n` cities, `dist[u][v]` ≥ 0 (not necessarily symmetric). Find the cheapest tour starting at city 0, visiting every city exactly once, and returning to 0.

- **State.** `dp[mask][v]` = minimum cost of a path that starts at 0, visits exactly the cities in `mask` (which contains 0 and `v`), and ends at `v`.
- **Transition (push).** From `(mask, v)` go to any `u ∉ mask`: `dp[mask ∪ {u}][u] ≤ dp[mask][v] + dist[v][u]`.
- **Base.** `dp[{0}][0] = 0`. **Answer.** `min over v of dp[all][v] + dist[v][0]`.
- **Cost.** `2ⁿ · n` states, `n` transitions each: `O(2ⁿ · n²)` time, `O(2ⁿ · n)` memory. Held and Karp (1962), and independently Bellman.

> **Why (set, last city) passes the future test**
>
> Take an optimal tour and cut it after its `t`-th city `v`; the prefix visits a set `S` and ends at `v`. The rest of the tour must visit exactly the cities outside `S` and then 0, starting from `v`, and its cost depends only on `v` and the complement of `S`. If the prefix were not a cheapest path for `(S, v)`, replacing it with one would give a cheaper valid tour (cut and paste). So optimal tours are made of optimal `dp[S][v]` prefixes, and the recurrence, which tries every possible last step, finds them. Each value is achieved by a real path, so nothing is underestimated.

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1 (10)
0 -- 2 (15)
0 -- 3 (20)
1 -- 2 (35)
1 -- 3 (25)
2 -- 3 (30)
```

Symmetric 4-city example: the best tour is 0 → 1 → 3 → 2 → 0 = 10 + 25 + 30 + 15 = 80; listing 2 reports the same tour in reverse, 0 → 2 → 3 → 1 → 0.

**Measured** (listing 2, random distances, CPython 3.13.5): `n` = 10 / 12 / 14 / 16 / 17 / 18 / 19 / 20: 0.006 / 0.029 / 0.18 / 0.86 / 1.94 / 3.5 / 8.9 / 15.0 s. Each extra city costs a bit more than ×2 (the `n²` factor). Permutations: 0.81 s at `n = 10`, 8.8 s at `n = 11` (×`n` per city). TSP is NP-hard; Held–Karp is still the best known exact worst-case bound, and beyond `n ≈ 20` practical solvers use branch and bound, cutting planes, or heuristics (2-opt, Lin–Kernighan) [Advanced].

**Reconstruction.** Store `parent[mask][u] = v` when the push improves; walk back from the best last city, removing it from the mask each step.

## "Visit every node": search over (node, mask)

Variation: an unweighted graph, start anywhere, **revisits allowed**, find the shortest walk that visits every node. [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) solved it as its mastery challenge with a BFS over states `(v, mask)`: you are at `v` and have seen `mask`. Each move along an edge `v – u` goes to `(u, mask | 1 << u)` with cost 1. Start from all `(v, {v})` at distance 0; the answer is the first state whose mask is full. `2ⁿ · n` states and `2ⁿ · 2E` transitions.

Why BFS and not the increasing-mask loop? Moves to an already-visited node leave the mask **unchanged**, so transitions are not all to larger masks: there are cycles within one mask. BFS (unit weights) or Dijkstra (weights) handle cycles; the plain DP order does not. An equivalent fix: precompute shortest distances between all pairs ([Floyd–Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md)), after which revisits are folded into the distances and the problem becomes a Hamiltonian **path** over the closure, solved by Held–Karp with any start and any end:

```python
def shortest_walk_visiting_all(n, edges):
    INF = float('inf')
    d = [[0 if i == j else INF for j in range(n)] for i in range(n)]
    for u, v, w in edges:                           # undirected, weighted
        d[u][v] = d[v][u] = min(d[u][v], w)
    for k in range(n):                              # closure: revisits allowed
        for i in range(n):
            for j in range(n):
                d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    dp = [[INF] * n for _ in range(1 << n)]
    for v in range(n):
        dp[1 << v][v] = 0                           # start anywhere
    for mask in range(1, 1 << n):
        for v in range(n):
            if dp[mask][v] == INF:
                continue
            for u in range(n):
                if not mask >> u & 1:
                    new = mask | 1 << u
                    dp[new][u] = min(dp[new][u], dp[mask][v] + d[v][u])
    return min(dp[(1 << n) - 1])

print(shortest_walk_visiting_all(4, [(0, 1, 1), (0, 2, 1), (0, 3, 1)]))
print(shortest_walk_visiting_all(3, [(0, 1, 1), (1, 2, 1), (0, 2, 5)]))
# 4
# 2
```

A star with three leaves needs 4 edges (leaf, centre, leaf, centre, leaf). In the triangle, the heavy edge is avoided. Checked against Dijkstra over (node, mask) on 2,000 random graphs.

Why is "first visit order" enough after the closure? Any walk visiting all nodes can be described by the order of first visits; between consecutive first visits it travels some path, costing at least the shortest distance, so the closure-TSP-path is a lower bound and is achievable.

## Iterating submasks: the 3ⁿ bound

Some transitions split a set into two parts: "the last group is some submask `s` of `mask`, and the rest is `mask − s`". [Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md) gave the loop that lists every submask of `m` in decreasing order: start with `s = m`, then repeatedly `s = (s - 1) & m`, handling `s = 0` last and stopping there.

> **Why the loop lists each submask once, and why all masks together cost 3ⁿ**
>
> **Correctness.** Think of the bits of `m` as a compressed number: subtracting 1 from `s` turns its lowest set bit off and all lower bits on; `& m` keeps only the bits of `m`. In the compressed view (only `m`'s positions), this is exactly "subtract 1", so the loop counts down from `m` (all ones) to 0 through all `2^|m|` submasks, each once, in decreasing order.
>
> **Total over all masks.** Summing `2^|m|` over all masks `m` of `n` bits: `Σₖ C(n, k) · 2ᵏ = (1 + 2)ⁿ = 3ⁿ` by the binomial theorem. Combinatorially: a pair `(s ⊆ m)` assigns each element one of three labels (not in `m`; in `m` but not `s`; in `s`). Measured: `n = 16` gives exactly 43,046,721 = `3¹⁶` iterations, 10.4 s in CPython, while `4¹⁶ ≈ 4.3 × 10⁹` would be a hundred times more.

**Partition DPs.** "Split `n` items into groups, each group valid, minimizing the number of groups (or a cost)": `dp[mask] = min over valid s ⊆ mask, s ≠ ∅ of dp[mask − s] + 1`. Precompute `valid[s]` (or `cost[s]`) for all `2ⁿ` subsets first. **Symmetry trick:** require `s` to contain the lowest set bit of `mask`; each partition is then generated once (groups are produced in order of their smallest element), cutting the work without changing the answer. Listing 3 uses it; problems 3 and 6 use plain submask loops.

## Sum over subsets (SOS DP)

*Advanced/Optional*

**Problem.** Given `a[s]` for every `s ⊆ {0, …, n − 1}`, compute `F[m] = Σ over s ⊆ m of a[s]` for **every** `m`. The submask loop costs `3ⁿ`. SOS DP does it in `O(n · 2ⁿ)` by adding one dimension at a time.

> **Invariant: after processing bits 0 … i − 1**
>
> Let `Fᵢ[m]` = Σ of `a[s]` over `s ⊆ m` that agree with `m` on all bits `≥ i` (they may differ only in bits `< i`). `F₀ = a` and `F_n = F`. Step `i`: if bit `i` of `m` is 0, every counted `s` must also have bit `i = 0`, so `Fᵢ₊₁[m] = Fᵢ[m]`. If it is 1, the counted `s` have bit `i` equal to 1 (that is `Fᵢ[m]`) or 0 (that is `Fᵢ[m − 2ⁱ]`): `Fᵢ₊₁[m] = Fᵢ[m] + Fᵢ[m − 2ⁱ]`. In place is safe: within step `i`, `m − 2ⁱ` has bit `i = 0`, so its value is not changed in this step.

```python
def sos(a, n):
    f = a[:]
    for i in range(n):                  # add one bit position at a time
        bit = 1 << i
        for mask in range(1 << n):
            if mask & bit:
                f[mask] += f[mask ^ bit]
    return f

print(sos([1, 2, 3, 4], 2))             # F[11] = a[00] + a[01] + a[10] + a[11]
print(sos([1] * 8, 3))                  # number of submasks: 2^popcount
# [1, 3, 4, 10]
# [1, 2, 2, 4, 2, 4, 4, 8]
```

Measured n = 16: 0.125 s against 5.45 s for the 3ⁿ submask loop; n = 20 in 2.6 s. Reversing the roles (sum over supermasks) uses f[mask] += f[mask | bit] for masks without the bit.

Typical uses: for each mask, how many input numbers are its submasks (coding exercise 2); counting pairs with `x & y == 0` (count submasks of the complement); the zeta/Möbius transforms behind subset convolution. Interviews rarely require it; competitive programming often does.

## See it

```text
array: [0, 1, 1, 0, 1]
highlighted indexes: 1, 2, 4
```

A mask as a set: bits 4 … 0 = 1, 0, 1, 1, 0 read right to left, so mask = 0b10110 = 22 = {1, 2, 4}. (Cells are drawn from bit 0 on the left.)

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1 (10)
0 -- 2 (15)
0 -- 3 (20)
1 -- 2 (35)
1 -- 3 (25)
2 -- 3 (30)
```

Held–Karp on four cities: 2⁴ × 4 = 64 states (only masks containing 0 matter), best tour 80.

## The code

### Listing 1: Assignment problem: dp[mask], worker = popcount − 1

```python
def min_assignment(cost):
    n = len(cost)
    INF = float('inf')
    dp = [INF] * (1 << n)
    dp[0] = 0                                     # nobody assigned yet
    for mask in range(1, 1 << n):                 # supersets come later
        worker = mask.bit_count() - 1             # the last worker assigned
        for job in range(n):
            if mask >> job & 1:
                c = dp[mask ^ 1 << job] + cost[worker][job]
                if c < dp[mask]:
                    dp[mask] = c
    return dp[(1 << n) - 1]

cost = [[9, 2, 7, 8],
        [6, 4, 3, 7],
        [5, 8, 1, 8],
        [7, 6, 9, 4]]
print(min_assignment(cost))
# 13
```

- Lines 4–5: `dp[mask]` = cheapest way to give the first popcount(`mask`) workers exactly the jobs in `mask`.
- Lines 6–7: Increasing order is safe: every state read, `mask ^ 1 << job`, is smaller. The worker is implied by how many jobs are taken.
- Lines 8–12: Pull: the last worker took one of the jobs in the mask.
- Lines 15–20: Worker 0 → job 1 (2), 1 → job 0 (6), 2 → job 2 (1), 3 → job 3 (4): 13.

### Listing 2: Held–Karp TSP with tour reconstruction

```python
def tsp(dist):
    n = len(dist)
    INF = float('inf')
    FULL = (1 << n) - 1
    dp = [[INF] * n for _ in range(1 << n)]
    parent = [[-1] * n for _ in range(1 << n)]
    dp[1][0] = 0                                  # at city 0, visited {0}
    for mask in range(1, 1 << n):
        if not mask & 1:
            continue                              # every path starts at 0
        for v in range(n):
            cur = dp[mask][v]
            if cur == INF:
                continue
            for u in range(n):
                if mask >> u & 1:
                    continue
                new = mask | 1 << u
                if cur + dist[v][u] < dp[new][u]:
                    dp[new][u] = cur + dist[v][u]
                    parent[new][u] = v
    if n == 1:
        return 0, [0, 0]
    last = min(range(1, n), key=lambda v: dp[FULL][v] + dist[v][0])
    best = dp[FULL][last] + dist[last][0]
    tour, mask, v = [], FULL, last
    while v != -1:                                # walk back to city 0
        tour.append(v)
        mask, v = mask ^ 1 << v, parent[mask][v]
    return best, tour[::-1] + [0]

dist = [[0, 10, 15, 20],
        [10, 0, 35, 25],
        [15, 35, 0, 30],
        [20, 25, 30, 0]]
print(tsp(dist))
# (80, [0, 2, 3, 1, 0])
```

- Lines 5–7: `dp[mask][v]`: cheapest path from 0 through exactly `mask`, ending at `v`. `parent` records the previous city for reconstruction.
- Lines 8–10: Masks without city 0 are unreachable; skipping them halves the work.
- Lines 11–21: Push to every unvisited city. New masks are larger, so they are processed later.
- Lines 24–25: Close the tour: best last city plus the edge back to 0.
- Lines 26–30: Walk the parents back: remove the current city from the mask and step to its predecessor, until city 0 (whose parent is −1).

### Listing 3: Partition into groups by submask DP (with the lowest-bit trick)

```python
def min_groups(weights, cap):
    """Fewest groups, each with total weight <= cap (every weight <= cap)."""
    n = len(weights)
    total = [0] * (1 << n)
    for mask in range(1, 1 << n):
        low = mask & -mask                        # lowest set bit
        total[mask] = total[mask ^ low] + weights[low.bit_length() - 1]
    INF = float('inf')
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1, 1 << n):
        low = mask & -mask
        s = mask
        while s:                                  # non-empty submasks
            if s & low and total[s] <= cap:       # the group holding the lowest item
                dp[mask] = min(dp[mask], dp[mask ^ s] + 1)
            s = (s - 1) & mask
    return dp[(1 << n) - 1]

print(min_groups([3, 3, 3, 4, 5], 9), min_groups([1, 2, 3, 4, 5, 6], 7))
# 2 3
```

- Lines 4–7: Sum of every subset in `O(2ⁿ)`: a mask's total is its total without the lowest bit plus that item.
- Lines 11–13: For each mask, the group containing its lowest item is chosen; the rest of the mask is solved already (smaller number).
- Lines 14–17: The submask loop: `s` runs through all non-empty submasks in decreasing order. All masks together: at most `3ⁿ` steps.
- Lines 20–21: {4, 5} and {3, 3, 3}: two groups. 1 … 6 with capacity 7: {1, 6}, {2, 5}, {3, 4}.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| dp[mask], one item added per step (assignment, arrangements) | `Θ(2ⁿ · n)` | `Θ(2ⁿ)` | `2ⁿ` masks × `n` items to add or remove. Measured assignment `n = 10`: 0.002 s vs 5.61 s for `n!`; `n = 18`: 0.91 s. |
| Held–Karp, dp[mask][v] | `Θ(2ⁿ · n²)` | `Θ(2ⁿ · n)` | `2ⁿ · n` states, `n` next cities. Measured 0.86 s at `n = 16`, 3.5 s at 18, 15.0 s at 20; memory at `n = 20` is about `2 × 10⁷` list slots. |
| BFS over (node, mask) | `O(2ⁿ · (n + E))` | `O(2ⁿ · n)` | Each state expanded once along each incident edge. |
| all submasks of all masks | `Θ(3ⁿ)` | `Θ(2ⁿ)` | `Σ C(n, k) 2ᵏ = 3ⁿ`. Measured `n = 16`: 43,046,721 steps, 10.4 s. |
| SOS DP [Advanced] | `Θ(n · 2ⁿ)` | `Θ(2ⁿ)` | One pass per bit. Measured `n = 16`: 0.125 s vs 5.45 s for submask sums. |
| brute force (all orders) | `Θ(n!)` (`n · n!` to sum) | `O(n)` | Measured TSP permutations 0.81 s at `n = 10`, 8.8 s at `n = 11`. |

**Best and worst case** coincide: every mask is visited. Pruning unreachable states (masks without city 0, `INF` entries) halves or better the constant, as listing 2 does, but not the exponent.

**Theory against practice.** `2ⁿ · n²` at `n = 20` is `4.2 × 10⁸`, yet the measurement was 15 s, not 100 s: the `INF` skips and the "already in mask" check cut the inner work by a constant. Exponential algorithms are about the exponent; the constant decides whether `n = 18` or `n = 20` fits.

## Worked examples

### Assignment on three workers

cost = [[4, 1, 3], [2, 0, 5], [3, 2, 2]]. Fill `dp[mask]`.

**Step 1.** Size 1 (worker 0): dp[001] = 4, dp[010] = 1, dp[100] = 3 (masks written bit 2 … bit 0).

**Step 2.** Size 2 (worker 1): dp[011] = min(dp[010] + c[1][0], dp[001] + c[1][1]) = min(1 + 2, 4 + 0) = 3. dp[101] = min(3 + 2, 4 + 5) = 5. dp[110] = min(3 + 0, 1 + 5) = 3.

**Step 3.** Size 3 (worker 2): dp[111] = min(dp[110] + c[2][0], dp[101] + c[2][1], dp[011] + c[2][2]) = min(3 + 3, 5 + 2, 3 + 2) = **5**.

```text
array: [0, 4, 1, 3, 3, 5, 3, 5]
highlighted indexes: 7
```

**Step 4.** Answer 5: worker 0 → job 1, worker 1 → job 0, worker 2 → job 2 (1 + 2 + 2). The array shows dp[0 … 7].

**Takeaway:** The mask says which jobs are taken; its popcount says which worker is next.

### Held–Karp on four cities

Symmetric distances 0–1 10, 0–2 15, 0–3 20, 1–2 35, 1–3 25, 2–3 30. Compute the key states.

**Step 1.** From {0}: dp[{0,1}][1] = 10, dp[{0,2}][2] = 15, dp[{0,3}][3] = 20.

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1 (10)
0 -- 2 (15)
0 -- 3 (20)
1 -- 2 (35)
1 -- 3 (25)
2 -- 3 (30)
```

**Step 2.** Three cities: dp[{0,1,2}][2] = 10 + 35 = 45, dp[{0,1,2}][1] = 15 + 35 = 50, dp[{0,1,3}][3] = 35, dp[{0,1,3}][1] = 45, dp[{0,2,3}][3] = 45, dp[{0,2,3}][2] = 50.

**Step 3.** All four: end at 2: min(dp[{0,1,3}][1] + 35, dp[{0,1,3}][3] + 30) = min(80, 65) = 65. End at 1, coming from {0,2,3}: min(dp[{0,2,3}][2] + 35, dp[{0,2,3}][3] + 25) = min(85, 70) = 70. End at 3: min(45 + 30, 50 + 25) = 75.

**Step 4.** Close: 65 + 15 = 80 (end at 2), 70 + 10 = 80 (end at 1), 75 + 20 = 95. Best **80**: 0 → 1 → 3 → 2 → 0 (or its reverse).

**Takeaway:** Each state forgets the order of visited cities; only the set and the current city survive.

### Counting submask steps

List the submasks of `m` = 0b1011 with the loop, and count all (mask, submask) pairs for `n = 3`.

**Step 1.** s = 1011 → (1010) & 1011 = 1010 → 1001 → 1000 → (0111) & 1011 = 0011 → 0010 → 0001 → 0000: 8 = 2³ submasks, decreasing.

**Step 2.** For `n = 3`: masks of size 0, 1, 2, 3 number 1, 3, 3, 1 and have 1, 2, 4, 8 submasks: `1 + 6 + 12 + 8 = 27 = 3³`.

**Step 3.** Each pair labels every element "out", "in mask only" or "in both": 3 labels, `n` elements.

**Takeaway:** Submask enumeration over all masks is 3ⁿ, not 4ⁿ: about 1.4 × 10⁷ at n = 15.

### Parallel courses II: why not greedy

Courses with prerequisites, at most `k` courses per semester (practice problem 6). A natural greedy takes, each semester, the `k` available courses with the longest chain of dependents. Show it fails and set up the DP.

**Step 1.** Random search found an 8-course, `k = 2` instance (relations 3→4, 3→7, 2→8, 2→4, 2→7, 6→8, 6→4, 8→5, 4→1, 4→7) where that greedy needs **5** semesters and the optimum is **4**: a locally "important" course can be less urgent than keeping the semester slots balanced.

**Step 2.** State: the set of courses taken, `dp[mask]` = fewest semesters. Available = courses not in `mask` whose prerequisite mask is inside `mask`.

**Step 3.** If at most `k` are available, take them all (taking a superset earlier never hurts: prerequisites only get satisfied sooner). Otherwise try every submask of the available set with exactly `k` bits.

**Step 4.** Cost: at most `Σ` over masks of submasks = `O(3ⁿ)`, fine for `n ≤ 15`.

**Takeaway:** When a greedy has no proof, try a stress test; with n ≤ 15 the exact subset DP is affordable.

## Mistakes and edge cases

### Operator precedence in mask tests

Python: shifts bind tighter than `&`, and `&` binds tighter than `==`, so `mask >> i & 1` means `(mask >> i) & 1` and `mask & 1 << i == 0` happens to mean `(mask & (1 << i)) == 0`. In C, Java and JavaScript `==` binds **tighter** than `&`, so the same text means `mask & ((1 << i) == 0)`, a classic bug when translating. Parenthesize every mask test: `(mask & (1 << i)) == 0`.

### Wrong evaluation order with a "same mask" transition

The increasing-mask loop is only valid when every transition goes to a strictly larger mask. Moves that keep the mask (revisiting a node) form cycles: use BFS/Dijkstra over (node, mask), or remove them with a shortest-path closure first.

### n = 1, the start city, unreachable states

Held–Karp with `n = 1` has no "last city other than 0": handle it separately. Masks without the start bit are unreachable; skip `INF` states instead of adding to infinity. In "start anywhere" variants seed every `dp[1 << v][v]`.

### "Enumerating submasks of every mask is 4ⁿ"

It is exactly `3ⁿ` (`Σ C(n, k) 2ᵏ`). Still large: 43 million steps, 10.4 s, at `n = 16`. If you only need sums over submasks, SOS DP is `n · 2ⁿ`.

### "Bitmask DP scales to n = 30"

`2³⁰ ≈ 10⁹` states do not fit in memory as Python lists (8 bytes per slot alone is 8 GB). Practical limits in CPython: `2ⁿ · n` to about 20, `2ⁿ · n²` to about 18–20 (Held–Karp 15 s at 20), `3ⁿ` to about 15–16. For `n` up to 40, split into halves ([Meet in the Middle](https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/index.md)).

### Masking the wrong side

40 hats and 10 people: a mask over hats is `2⁴⁰`; over people `2¹⁰`. Always mask the small dimension and iterate over the large one.

### Proposing an unproven greedy

Scheduling-with-capacity problems invite greedy rules (longest chain first, most dependents first). The longest-chain greedy fails on an 8-course instance (5 vs 4 semesters). With `n ≤ 15`, the subset DP is the safe answer; mention the greedy only with a counterexample check.

## Summary

- **Signal:** `n ≤ 20` and the future depends on **which** items are used. State = mask (plus a position: last item, current vertex). Future test: same set (and position) ⇒ same best completion.
- **Order:** transitions that add elements go to larger numbers, so `for mask in range(1 << n)` is a topological order. "Same mask" moves (revisits) break it: BFS/Dijkstra over (node, mask).
- **Assignment:** `dp[mask] = min over j ∈ mask of dp[mask − {j}] + cost[|mask| − 1][j]`, `O(2ⁿ n)` (0.002 s vs 5.61 s for `n! ` at `n = 10`). Mask the smaller side.
- **Held–Karp:** `dp[mask][v]`, push to unvisited `u`; `O(2ⁿ n²)` time, `O(2ⁿ n)` memory. Measured 0.86 s (`n = 16`), 3.5 s (18), 15.0 s (20); permutations 8.8 s at 11.
- **Visit all with revisits:** BFS over (node, mask), or Floyd closure + Hamiltonian path.
- **Submasks:** `s = (s - 1) & m`; over all masks `3ⁿ` (43,046,721 at `n = 16`, 10.4 s). Partition DPs: group containing the lowest bit.
- [Advanced] **SOS DP:** for each bit, `f[m] += f[m ^ bit]` when the bit is set: sums over submasks in `n · 2ⁿ` (0.125 s vs 5.45 s at `n = 16`).
- **Limits (CPython ≈ 4 × 10⁶ updates/s):** `2ⁿ n` to ≈ 20, `2ⁿ n²` to ≈ 18–20, `3ⁿ` to ≈ 15–16; beyond: meet in the middle, structure, heuristics.

### Templates

#### DP over masks, adding one item

```python
def mask_dp(n, cost):
    INF = float('inf')
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1, 1 << n):
        t = mask.bit_count() - 1             # index of the item placed last
        for j in range(n):
            if mask >> j & 1:
                dp[mask] = min(dp[mask], dp[mask ^ 1 << j] + cost[t][j])
    return dp[-1]

print(mask_dp(2, [[1, 2], [3, 9]]))
# 5
```

#### Held–Karp core

```python
def held_karp(dist):
    n, INF = len(dist), float('inf')
    dp = [[INF] * n for _ in range(1 << n)]
    dp[1][0] = 0
    for mask in range(1, 1 << n, 2):         # odd masks contain city 0
        for v in range(n):
            if dp[mask][v] < INF:
                for u in range(n):
                    if not mask >> u & 1:
                        new = mask | 1 << u
                        dp[new][u] = min(dp[new][u], dp[mask][v] + dist[v][u])
    return min(dp[-1][v] + dist[v][0] for v in range(n))

print(held_karp([[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]]))
# 80
```

#### All submasks of m

```python
def submasks(m):
    s, out = m, []
    while True:
        out.append(s)
        if s == 0:
            return out
        s = (s - 1) & m

print(submasks(0b101))
# [5, 4, 1, 0]
```

## Practice problems

### Minimum XOR sum of two arrays

- Level: beginner
- Patterns: Bitmask DP
- On the page: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/#pr-bitmask-dp-min-xor-sum

Given two lists `a` and `b` of length `n`, rearrange `b` to minimize `Σ (a[i] ^ b[i])` (XOR). Return the minimum.

#### Examples

```text
a = [1, 2], b = [2, 3]
=> 2

a = [1, 0, 3], b = [5, 3, 4]
=> 8
```

- b = [3, 2]: (1 ^ 3) + (2 ^ 2) = 2 + 0.

#### Constraints

- `1 ≤ n ≤ 14`
- `0 ≤` values `≤ 10⁷`

#### Hints

1. This is an assignment problem: position `i` of `a` gets a distinct element of `b`.
2. State: which elements of `b` are used. The number used tells which position of `a` is next.
3. `dp[mask] = min over j ∈ mask of dp[mask − {j}] + (a[t − 1] ^ b[j])`, `t` = popcount.

#### Brute force

Try every permutation of `b`.

```python
from itertools import permutations

def minimum_xor_sum(a, b):
    return min(sum(x ^ y for x, y in zip(a, p)) for p in permutations(b))
```

Time: `O(n! · n)`. Space: `O(n)`.

#### Optimized solution

Assignment bitmask DP over the used elements of `b`.

```python
def minimum_xor_sum(a, b):
    n = len(a)
    INF = float('inf')
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1, 1 << n):
        x = a[mask.bit_count() - 1]
        for j in range(n):
            if mask >> j & 1:
                dp[mask] = min(dp[mask], dp[mask ^ 1 << j] + (x ^ b[j]))
    return dp[-1]
```

Time: `O(2ⁿ · n)`. Space: `O(2ⁿ)`.

#### Why it works

Fill positions of `a` in order. After filling the first `t` positions, the remaining positions and the remaining elements of `b` determine every completion and its cost; the past order of choices does not matter. So `dp[mask]` (with `t = |mask|`) passes the future test. The last filled position `t − 1` took some `j ∈ mask`; minimizing over `j` covers all cases, and every value is the cost of a real partial assignment. Masks increase along transitions, so the loop order is valid.

### Beautiful arrangement

- Level: easy
- Patterns: Bitmask DP
- On the page: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/#pr-bitmask-dp-beautiful-arrangement

Count the permutations `p` of `1 … n` such that for every position `i` (1-based), `p[i]` is divisible by `i` or `i` is divisible by `p[i]`.

#### Examples

```text
n = 2
=> 2

n = 3
=> 3
```

#### Constraints

- `1 ≤ n ≤ 15`

#### Hints

1. Fill positions `1, 2, …` in order. What must you remember about the numbers already placed?
2. Only which numbers are used: `dp[mask]` = number of ways to fill positions `1 … |mask|` with exactly those numbers.
3. Push: position `|mask| + 1` takes any unused number `x` that is compatible.

#### Brute force

Check every permutation.

```python
from itertools import permutations

def count_arrangement(n):
    return sum(all(p[i - 1] % i == 0 or i % p[i - 1] == 0 for i in range(1, n + 1))
               for p in permutations(range(1, n + 1)))
```

Time: `O(n! · n)`. Space: `O(n)`.

#### Optimized solution

Counting DP over masks of used numbers.

```python
def count_arrangement(n):
    ways = [0] * (1 << n)
    ways[0] = 1
    for mask in range(1 << n):
        if not ways[mask]:
            continue
        pos = mask.bit_count() + 1               # next position to fill
        for x in range(1, n + 1):
            bit = 1 << (x - 1)
            if not mask & bit and (x % pos == 0 or pos % x == 0):
                ways[mask | bit] += ways[mask]
    return ways[-1]
```

Time: `O(2ⁿ · n)`. Space: `O(2ⁿ)`.

#### Why it works

A valid permutation is a sequence of choices, one number per position, each compatible with its position. After `t` positions, which numbers remain is all that constrains the rest, so arrangements of the first `t` positions with the same used set have the same completions: their counts can be added in one state. The transitions split by the number placed at position `t + 1`, which is disjoint and exhaustive, so `ways[full]` counts each valid permutation exactly once.

### Fair distribution of cookies

- Level: medium
- Patterns: Bitmask DP, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/#pr-bitmask-dp-cookies

`cookies[i]` is the number of cookies in bag `i`. Give every bag to one of `k` children (bags cannot be split). The unfairness is the largest total any child receives. Return the minimum unfairness.

#### Examples

```text
cookies = [8, 15, 10, 20, 8], k = 2
=> 31

cookies = [6, 1, 3, 2, 2, 4, 1, 2], k = 3
=> 7
```

- [8, 15, 8] and [10, 20].

#### Constraints

- `2 ≤ n ≤ 8`
- `2 ≤ k ≤ n`
- `1 ≤` `cookies[i]` `≤ 10⁵`

#### Hints

1. Brute force: `kⁿ` assignments.
2. Let `f(j, mask)` = best unfairness giving the bags in `mask` to `j` children. The `j`-th child gets some submask `s`.
3. `f(j, mask) = min over s ⊆ mask of max(sum(s), f(j − 1, mask − s))`; precompute subset sums. `O(k · 3ⁿ)`.

#### Brute force

Try all `kⁿ` assignments of bags to children.

```python
from itertools import product

def distribute_cookies(cookies, k):
    best = float('inf')
    for owners in product(range(k), repeat=len(cookies)):
        totals = [0] * k
        for c, o in zip(cookies, owners):
            totals[o] += c
        best = min(best, max(totals))
    return best
```

Time: `O(kⁿ · n)`. Space: `O(n + k)`.

#### Optimized solution

Layered submask DP: one layer per child, `O(k · 3ⁿ)`.

```python
def distribute_cookies(cookies, k):
    n = len(cookies)
    total = [0] * (1 << n)
    for mask in range(1, 1 << n):
        low = mask & -mask
        total[mask] = total[mask ^ low] + cookies[low.bit_length() - 1]
    f = total[:]                                  # one child takes everything
    for _ in range(k - 1):
        g = f[:]
        for mask in range(1 << n):
            s = mask
            while s:                              # the new child's bags
                g[mask] = min(g[mask], max(total[s], f[mask ^ s]))
                s = (s - 1) & mask
        f = g
    return f[(1 << n) - 1]
```

Time: `O(k · 3ⁿ)`. Space: `O(2ⁿ)`.

#### Why it works

Order the children. In any distribution of `mask` among `j` children, child `j` receives some submask `s` and the others receive `mask − s`; the unfairness is `max(sum(s), unfairness of the rest)`. Minimizing the rest independently is optimal because `max` is monotone in each argument: a better split of `mask − s` never worsens the total. A child may receive nothing (`s = ∅` is covered by starting `g` as a copy of `f`). Each layer costs `Σ 2^|mask| = 3ⁿ`.

### Minimum number of work sessions

- Level: medium
- Patterns: Bitmask DP
- On the page: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/#pr-bitmask-dp-work-sessions

Tasks take `tasks[i]` hours; a work session lasts at most `session_time` hours, and a task must be finished within one session (every task fits). Tasks can be done in any order. Return the minimum number of sessions.

#### Examples

```text
tasks = [1, 2, 3], session_time = 3
=> 2

tasks = [3, 1, 3, 1, 1], session_time = 8
=> 2

tasks = [1, 2, 3, 4, 5], session_time = 15
=> 1
```

#### Constraints

- `1 ≤ n ≤ 14`
- `1 ≤` `tasks[i]` `≤` `session_time` `≤ 15`

#### Hints

1. State: which tasks are done. What else does the future need?
2. The number of sessions used and the hours used in the current (last) session.
3. Store the lexicographically smallest pair (sessions, load) per mask; adding a task either fits in the current session or opens a new one.

#### Brute force

Bin packing by backtracking: put each task into an existing session or a new one.

```python
def min_sessions(tasks, session_time):
    best = len(tasks)
    loads = []
    def place(i):
        nonlocal best
        if len(loads) >= best:
            return
        if i == len(tasks):
            best = len(loads)
            return
        for b in range(len(loads)):
            if loads[b] + tasks[i] <= session_time:
                loads[b] += tasks[i]
                place(i + 1)
                loads[b] -= tasks[i]
        loads.append(tasks[i])
        place(i + 1)
        loads.pop()
    place(0)
    return best
```

Time: exponential (Bell-number many partitions). Space: `O(n)`.

#### Optimized solution

`dp[mask]` = lexicographically smallest (sessions, load of the last session).

```python
def min_sessions(tasks, session_time):
    n = len(tasks)
    INF = (float('inf'), 0)
    dp = [INF] * (1 << n)
    dp[0] = (1, 0)                                # one open, empty session
    for mask in range(1 << n):
        sessions, load = dp[mask]
        if sessions == float('inf'):
            continue
        for i in range(n):
            if mask >> i & 1:
                continue
            if load + tasks[i] <= session_time:
                cand = (sessions, load + tasks[i])
            else:
                cand = (sessions + 1, tasks[i])
            new = mask | 1 << i
            if cand < dp[new]:
                dp[new] = cand
    return dp[-1][0]
```

Time: `O(2ⁿ · n)`. Space: `O(2ⁿ)`.

#### Why it works

**Pair dominance.** For the same set of finished tasks, state `(s, l)` is at least as good as `(s′, l′)` whenever `(s, l) ≤ (s′, l′)` lexicographically. If `s = s′` and `l ≤ l′`, any continuation from `(s′, l′)` works from `(s, l)` (more room). If `s < s′`, the first state can close its session and behave like `(s + 1, 0)`, which has no more sessions than `s′` and an empty current session, so it can mimic any continuation. Hence keeping only the smallest pair loses nothing. **Order.** Every optimal schedule is a sequence of tasks grouped into sessions; processing tasks in schedule order, each task either fits in the current session or starts a new one, which are the two transitions. Packing in a fixed order is fine because any session assignment can be listed session by session.

### Shortest superstring

- Level: hard
- Patterns: Bitmask DP, String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/#pr-bitmask-dp-shortest-superstring

Given distinct words, none a substring of another, return a shortest string that contains every word as a substring (any one if several exist).

#### Examples

```text
words = ["alex", "loves", "leetcode"]
=> "alexlovesleetcode" (length 17)

words = ["catg", "ctaagt", "gcta", "ttca", "atgcatc"]
=> length 16, e.g. "gctaagttcatgcatc"
```

#### Constraints

- `1 ≤ n ≤ 12`
- `1 ≤` word length `≤ 20`

#### Hints

1. In an optimal superstring the words appear in some order, each starting after the previous one; consecutive words overlap as much as possible.
2. Saving = overlap(a, b), the longest suffix of `a` that is a prefix of `b`. Maximize the total overlap over orders: a TSP path.
3. `dp[mask][last]` = max total overlap of an ordering of `mask` ending with `last`; reconstruct with parents.

#### Brute force

Try every order, merging consecutive words with maximal overlap.

```python
from itertools import permutations

def shortest_superstring(words):
    def merge(a, b):
        for k in range(min(len(a), len(b)), -1, -1):
            if a.endswith(b[:k]):
                return a + b[k:]
    best = None
    for order in permutations(words):
        s = order[0]
        for w in order[1:]:
            s = merge(s, w)
        if best is None or len(s) < len(best):
            best = s
    return best
```

Time: `O(n! · n · L)`. Space: `O(n · L)`.

#### Optimized solution

Held–Karp path over words with overlap as the profit; rebuild the string from the parents.

```python
def shortest_superstring(words):
    n = len(words)
    over = [[0] * n for _ in range(n)]
    for i, a in enumerate(words):
        for j, b in enumerate(words):
            if i != j:
                for k in range(min(len(a), len(b)), 0, -1):
                    if a.endswith(b[:k]):
                        over[i][j] = k
                        break
    NEG = -1
    dp = [[NEG] * n for _ in range(1 << n)]
    parent = [[-1] * n for _ in range(1 << n)]
    for i in range(n):
        dp[1 << i][i] = 0
    for mask in range(1, 1 << n):
        for last in range(n):
            if dp[mask][last] < 0:
                continue
            for nxt in range(n):
                if mask >> nxt & 1:
                    continue
                new = mask | 1 << nxt
                val = dp[mask][last] + over[last][nxt]
                if val > dp[new][nxt]:
                    dp[new][nxt], parent[new][nxt] = val, last
    full = (1 << n) - 1
    last = max(range(n), key=lambda v: dp[full][v])
    order, mask = [], full
    while last != -1:
        order.append(last)
        mask, last = mask ^ 1 << last, parent[mask][last]
    order.reverse()
    out = words[order[0]]
    for a, b in zip(order, order[1:]):
        out += words[b][over[a][b]:]
    return out
```

Time: `O(2ⁿ · n² + n² L²)`. Space: `O(2ⁿ · n)`.

#### Why it works

Because no word is a substring of another, in any superstring the words' first occurrences start at distinct positions, and sorting by start position gives an order in which each word also ends after the previous one. Consecutive words can share at most their maximal overlap, so a superstring for an order has length at least `Σ |wᵢ| − Σ over(wᵢ, wᵢ₊₁)`, and merging with maximal overlaps achieves exactly that. So minimizing length = maximizing the total overlap along a Hamiltonian path of words. That is TSP-path: `dp[mask][last]` passes the future test (the remaining words and the last word determine all future overlaps). The parents give the optimal order, and merging along it builds the string.

### Parallel courses II

- Level: interview
- Patterns: Bitmask DP, Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/bitmask-dp/#pr-bitmask-dp-parallel-courses-ii

`n` courses labelled 1 … n; `relations[i] = [a, b]` means `a` must be completed before `b` (in an earlier semester). Each semester you may take at most `k` courses whose prerequisites are all done. Return the minimum number of semesters to finish all courses (the graph is a DAG).

Explain why a greedy choice is risky, and justify the "take everything if at most k are available" shortcut.

#### Examples

```text
n = 4, relations = [[2, 1], [3, 1], [1, 4]], k = 2
=> 3

n = 5, relations = [[2, 1], [3, 1], [4, 1], [1, 5]], k = 2
=> 4
```

#### Constraints

- `1 ≤ n ≤ 15`
- `1 ≤ k ≤ n`
- the relations form a DAG

#### Hints

1. The state is the set of courses completed. Which courses are available from it?
2. If more than `k` are available, which `k`? A longest-chain-first greedy fails (5 vs 4 on an 8-course instance). Try all `k`-subsets of the available set.
3. If at most `k` are available, take all of them. Enumerate submasks of the available mask: total `O(3ⁿ)`.

#### Brute force

BFS over completed sets where each semester takes any non-empty subset of at most `k` available courses (no shortcut).

```python
from itertools import combinations
from collections import deque

def min_number_of_semesters(n, relations, k):
    pre = [0] * n
    for a, b in relations:
        pre[b - 1] |= 1 << (a - 1)
    full = (1 << n) - 1
    dist = {0: 0}
    queue = deque([0])
    while queue:
        mask = queue.popleft()
        if mask == full:
            return dist[mask]
        avail = [c for c in range(n) if not mask >> c & 1 and pre[c] & mask == pre[c]]
        for size in range(1, min(k, len(avail)) + 1):
            for group in combinations(avail, size):
                new = mask
                for c in group:
                    new |= 1 << c
                if new not in dist:
                    dist[new] = dist[mask] + 1
                    queue.append(new)
```

Time: up to `O(2ⁿ · Σ C(a, ≤ k))`. Space: `O(2ⁿ)`.

#### Optimized solution

`dp[mask]` in increasing order; take all available courses if at most `k`, else every `k`-subset of them.

```python
def min_number_of_semesters(n, relations, k):
    pre = [0] * n
    for a, b in relations:
        pre[b - 1] |= 1 << (a - 1)
    INF = float('inf')
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] == INF:
            continue
        avail = 0
        for c in range(n):
            if not mask >> c & 1 and pre[c] & mask == pre[c]:
                avail |= 1 << c
        if avail.bit_count() <= k:
            new = mask | avail
            dp[new] = min(dp[new], dp[mask] + 1)
            continue
        s = avail
        while s:
            if s.bit_count() == k:
                new = mask | s
                dp[new] = min(dp[new], dp[mask] + 1)
            s = (s - 1) & avail
    return dp[(1 << n) - 1]
```

Time: `O(3ⁿ + 2ⁿ · n)`. Space: `O(2ⁿ)`.

#### Why it works

**State.** The courses completed determine which courses are available now and in all future semesters, so `dp[mask]` = fewest semesters to complete exactly `mask` passes the future test; transitions add courses, so increasing order works. **Shortcut.** Taking more available courses in a semester never hurts: by induction on the remaining semesters, from a superset of completed courses every course is available no later, so any schedule from the smaller set can be followed (skipping already-done courses). Hence if at most `k` are available, take all; if more, taking exactly `k` dominates taking fewer. **Exhaustive.** Trying every `k`-subset of the available set covers every optimal choice, so no greedy rule is needed. The submask loops over all masks total at most `3ⁿ`.

Next chapter: [Digit DP](https://sanoy24.github.io/dsa-academy-site/digit-dp/index.md)
