---
title: "Bellman-Ford"
description: "Shortest paths with negative edges: why V − 1 rounds are enough, detecting negative cycles, and paths with at most k edges. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/bellman-ford/
chapter: 59
part: "Graphs"
label: Essential
prerequisites: ["dijkstra"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Bellman-Ford

Negative edges, negative cycles and k-edge-limited paths.

Chapter 59 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Run **Bellman–Ford**: `V − 1` rounds, each relaxing every edge once, on an edge list; trace it round by round and explain why the edge order changes the number of useful rounds but not the result.
- Prove that `V − 1` rounds suffice by **induction on path length**: after round `k`, `dist[v]` is at most the cheapest path to `v` with at most `k` edges.
- **Detect negative cycles** with one more round, prove the test in both directions, **extract** a negative cycle by walking parents, and mark every vertex whose distance is `−∞`.
- Stop early when a round changes nothing, justify `O(V · E)` time and `O(V)` space, and solve the **k-edges-limited** variant (cheapest flights within `k` stops), explaining with a counterexample why each round must read a **copy** of the previous one.
- Know **SPFA** and its `Θ(V · E)` worst case, and apply Bellman–Ford to **arbitrage**, **difference constraints** and Johnson's reweighting [Advanced].

**Builds on:**

- [Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md): Why negative edges break Dijkstra (a settled vertex can be undercut later), the lazy version's exponential behaviour with negative edges, and Dijkstra as the tool once weights are non-negative (Johnson's algorithm reuses it). Through it, [Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md): relaxation, Lemma 1 (estimates are real walk weights, never below `δ`), Lemma 2 (no tense edge ⇒ exact, if no negative cycle), simple shortest paths with at most `V − 1` edges, `δ = −∞` for vertices reachable from a reachable negative cycle, and the lemma that every cycle of parent pointers has negative weight.

## Introduction

Rumours spread one handshake at a time. After one round of conversations, everyone who heard directly from the source knows; after two rounds, everyone two handshakes away; after `k` rounds, everyone within `k` handshakes. In a group of `V` people nobody is more than `V − 1` handshakes away. **Bellman–Ford** spreads distance information the same way: each round relaxes every edge, so after round `k` every cheapest route with at most `k` edges has been "heard".

It needs no clever order and no priority queue, which is exactly why it survives negative weights where Dijkstra fails, and why it can **count rounds**: "cheapest route with at most `k` edges" is a natural question for flights, hops and transfers. Its price is time, `O(V · E)` against Dijkstra's `O((V + E) log V)`. Its bonus is a test for **negative cycles**: if a round after the `(V − 1)`-th still improves something, there is a cycle that makes paths arbitrarily cheap, the signature of an arbitrage opportunity in currency markets.

**Predict:** A graph has 6 vertices and no negative cycle. What is the largest number of rounds of Bellman–Ford that can still change some distance?

**Answer:** 5. A shortest path can be taken simple, so it has at most `V − 1 = 5` edges, and round `k` fixes every path of at most `k` edges. With an unlucky edge order all 5 rounds are needed; a sixth round can change nothing unless there is a negative cycle.

## The algorithm: relax every edge, V − 1 times

Start with `dist[s] = 0` and `∞` elsewhere. Then repeat `V − 1` times: for every edge `(u, v, w)`, relax it. That is all (listing 1). The natural representation is an **edge list**, a list of triples, because every round visits every edge and never asks for the neighbours of one vertex ([Graphs: Vocabulary and Representations](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md)).

```text
directed graph, nodes: s, a, b, c, d
b -> a (1)
c -> b (-4)
d -> c (3)
s -> d (2)
s -> a (6)
a -> c (4)
highlighted nodes: s
```

The running example (directed). Negative edge c → b (−4); the cycle a → c → b → a weighs `4 − 4 + 1 = 1 ≥ 0`, so there is no negative cycle. Distances from s: a 2 (through d, c, b: four edges), b 1, c 5, d 2.

Listing 1 stores the edges in the order b → a, c → b, d → c, s → d, s → a, a → c, which is the shortest path to a written **backwards**. Each round then extends the known part of that path by one edge: round 1 sets d = 2 (and a = 6, c = 10 through the direct edges), round 2 sets c = 5 and b = 6, round 3 b = 1, round 4 a = 2. All `V − 1 = 4` rounds are needed. Listed in path order, one round would have found everything.

Compare with what came before. Listing 1 of [Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md), "sweep all edges until nothing changes", is Bellman–Ford with early exit and no round cap, which is why it never ran more than `V` sweeps there. Dijkstra relaxes each edge once in a clever order that needs non-negative weights; Bellman–Ford relaxes each edge `V − 1` times in any order, and that brute repetition is what makes it robust.

## Why V − 1 rounds suffice: induction on path length

Let `δₖ(v)` be the least weight of a path from `s` to `v` that uses **at most `k` edges** (`∞` if there is none). Then `δ₀(s) = 0`, `δ₀(v) = ∞` for `v ≠ s`, and `δₖ` can only fall as `k` grows.

> **Lemma (after round k)**
>
> After round `k`, `dist[v]` `≤ δₖ(v)` for every vertex `v`.
>
> **Proof** by induction on `k`. Before any round (`k = 0`), `dist[s]` `= 0` and every other estimate is `∞ = δ₀`. For the step, fix `v` and let `P` be a cheapest path to `v` with at most `k` edges (if there is none, `δₖ(v) = ∞` and there is nothing to prove; if `P` has no edges, `v = s` and `dist[s]` stays `≤ 0`). Let `u → v` be its last edge. The rest of `P` is a path to `u` with at most `k − 1` edges, so its weight is `≥ δₖ₋₁(u)`, and by the induction hypothesis `dist[u]` `≤ δₖ₋₁(u)` at the end of round `k − 1`. Estimates only decrease, so when round `k` relaxes `u → v`, `dist[v]` becomes at most `dist[u]` `+ w ≤ δₖ₋₁(u) + w ≤ w(P) = δₖ(v)`. ∎

> **Theorem (correctness)**
>
> If no negative cycle is reachable from `s`, then after `V − 1` rounds `dist[v]` `= δ(v)` for every `v`. **Proof.** Every reachable `v` has a shortest path that is simple ([Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md)), so it has at most `V − 1` edges and `δ_(V−1)(v) = δ(v)`. The lemma gives `dist[v]` `≤ δ(v)`; Lemma 1 (every estimate is the weight of a real walk) gives `dist[v]` `≥ δ(v)`. Unreachable vertices stay at `∞`. ∎

The lemma says **at most**, not equal: within one round, an edge relaxed early can feed an edge relaxed later, so after round 1 of a well-ordered edge list a vertex may already hold a 4-edge distance. That never hurts plain Bellman–Ford (Lemma 1 still bounds it from below), but it breaks any use that needs `dist` after round `k` to be **exactly** `δₖ`, such as "at most `k` edges" (a section below).

**Cost.** `V − 1` rounds of `E` relaxations: `O(V · E)` time, `O(V)` extra space for `dist` and `parent`. On a dense graph that is `O(V³)`. Measured with random graphs and weights from −1,000 to 1,100 (no negative cycle, about 46% negative edges): `V = 1000`, `E = 5000`, all 999 rounds took 1.39 s (4,995,000 relaxations); `V = 10⁴`, `E = 5 × 10⁴` took 172 s.

## Detecting a negative cycle: one more round

After `V − 1` rounds, look at every edge once more. If **any edge is still tense**, report a negative cycle; otherwise the distances are exact.

> **Theorem (the extra round)**
>
> After `V − 1` rounds, some edge is tense **if and only if** a negative cycle is reachable from `s`.
>
> **No negative cycle ⇒ no tense edge.** By the theorem above, `dist` `= δ`, and the true distances satisfy the triangle inequality `δ(v) ≤ δ(u) + w(u, v)`.
>
> **Negative cycle ⇒ a tense edge.** Let `v₀ → v₁ → … → vₖ = v₀` be a cycle reachable from `s` with total weight `< 0`. Every vertex on it is reachable, so it has a path of at most `V − 1` edges, and its estimate is finite after `V − 1` rounds (the lemma). Suppose no edge of the cycle were tense: `dist[vᵢ]` `≤` `dist[vᵢ₋₁]` `+ w(vᵢ₋₁, vᵢ)` for `i = 1 … k`. Add the `k` inequalities. Each `dist[vᵢ]` appears once on each side (the cycle returns to `v₀`), so they cancel and leave `0 ≤ Σ w(vᵢ₋₁, vᵢ)`, contradicting the negative total. ∎

The test finds only cycles **reachable from `s`**. To ask whether the graph has a negative cycle anywhere, start every vertex at 0 instead of `∞` (equivalently, add a virtual source with a weight-0 edge to every vertex): then every cycle is "reachable" (practice problem 2).

### Extracting the cycle

Run round `V` as an ordinary round and let `x` be any vertex it relaxes. Walk `parent` from `x` exactly `V` times; the vertex reached is on a negative cycle, and following parents from it until it repeats lists the cycle (listing 2).

> **Why the walk lands on a cycle**
>
> For every parent pointer `p → v`, `dist[v]` `≥` `dist[p]` `+ w(p, v)` holds from the moment it is set (later, `dist[p]` can only fall). Suppose the parent chain from `x` never repeats a vertex. It then ends at a vertex without a parent, which must be `s` (every other finite estimate came from a relaxation), and `s` was never relaxed, so `dist[s]` `= 0`. Summing the inequalities along the chain: `dist[x]` `≥ w(chain)`. The chain is a simple path, so it has at most `V − 1` edges, and `w(chain) ≥ δ_(V−1)(x) ≥` the value of `dist[x]` after round `V − 1` (the lemma). But round `V` lowered `dist[x]` below that value. Contradiction: the chain repeats a vertex, so it runs into a cycle of parent pointers. A chain into a cycle has at most `V` vertices before it repeats, so after `V` steps the walk is on the cycle. Every cycle of parent pointers has negative weight ([Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md)), so this one is a negative cycle. ∎

### Which vertices are −∞?

A vertex has `δ(v) = −∞` exactly when it is reachable from a negative cycle that is reachable from `s`. The vertices that round `V` relaxes are all `−∞` (a vertex with finite `δ` already holds `δ` after `V − 1` rounds and can never go lower), and every reachable negative cycle has at least one vertex relaxed in round `V` (by the theorem's argument applied to that cycle: some edge of it is tense at the start of the round, and either it is relaxed or one of its endpoints is lowered earlier in the round). So: **`−∞` = everything reachable from the vertices relaxed in round `V`**, found with one BFS (listing 3). The remaining reachable vertices have exact finite distances.

## Early termination and edge order

If a round relaxes nothing, the next round would see exactly the same estimates and relax nothing either: no edge is tense, so by Lemma 2 the estimates are already exact. Stop (listing 1 does). The best case is one round that sets everything plus one round that confirms it: `O(E)`.

- **Edge order decides the number of rounds.** In path order, a path of any length is settled in one round; in reverse order, a path of `k` edges needs `k` rounds. On a chain of `V` vertices the two orders need 1 and `V − 1` useful rounds (listing 4).
- **Random graphs need few rounds**, because shortest paths have few edges. Measured: `V = 1000`, `E = 5000`: 11 rounds and 0.015 s instead of 999 rounds and 1.39 s; `V = 10⁴`, `E = 5 × 10⁴`: 12 rounds and 0.24 s instead of 172 s.
- **The worst case stays `Θ(V · E)`**: a reversed chain of `V` vertices needs all `V − 1` rounds.
- **Detecting negative cycles needs the full count.** Early exit after a quiet round proves there is no reachable negative cycle; but a round that still changes something is only suspicious once it is round `V`.

[Advanced] Yen's refinement fixes an order of the vertices and relaxes "forward" edges in that order and "backward" edges in reverse, which halves the worst-case number of rounds; randomising the order makes the expected number of rounds smaller still.

## At most k edges: copy the previous round

Many problems limit the **number of edges**: cheapest flight with at most `k` stops (so at most `k + 1` flights), cheapest route with at most `k` transfers. The lemma suggests running `k` rounds and reading `dist[t]`. That is **wrong** with in-place updates, because the lemma only promises `dist` `≤ δₖ`: chained relaxations inside a round can use more than `k` edges.

> **One round, four edges**
>
> On the running example, ask for the cheapest path from s to a with **at most 1 edge**: the answer is 6, the direct edge. List the edges in path order s → d, d → c, c → b, b → a, s → a, a → c and run one in-place round: d = 2, then c = 5 (reading the d it just wrote), b = 1, a = 2. After "one round" it reports 2, the weight of a 4-edge path. Listing 5 prints both.

**Fix:** at the start of each round, copy the estimates, read only from the copy, and write into the new array: `new[v] = min(new[v], prev[u] + w)`. Then by induction, after round `i` the array holds **exactly** `δᵢ`: a value written in round `i` comes from a value of round `i − 1` plus one edge, so every path counted has at most `i` edges, and the lemma's argument shows the best such path is found. Cost: `k` rounds of `O(V + E)`, so `O(k (V + E))`; no negative-cycle issue arises, because a path with at most `k` edges is finite.

**Alternatives.** BFS by levels over `(vertex, edges used)` states, or state-space Dijkstra over the same states for non-negative weights ([Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md)). With Dijkstra on states, a state with **fewer** edges used must be kept even if its vertex was already reached more cheaply with more edges; the round-based method sidesteps that subtlety, which is why it is the usual answer to "cheapest flights within `k` stops" (practice problem 3).

## SPFA: Bellman–Ford with a queue

*Advanced/Optional*

Most relaxations in a Bellman–Ford round do nothing: an edge can only become tense if its tail improved since the edge was last relaxed. The **Shortest Path Faster Algorithm** (SPFA) keeps a FIFO queue of vertices whose estimate changed and relaxes only their out-edges (listing 6). It is the "BFS with re-queuing" mentioned in [Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md).

- **Correct** when no negative cycle is reachable: when the queue empties, every vertex whose estimate last changed has had its out-edges relaxed with the new value, so no edge is tense (Lemma 2).
- **Often fast**: on the random graph with `V = 1000`, `E = 5000` it made 9,862 relaxations (0.004 s) against 55,000 for Bellman–Ford with early exit.
- **Worst case `Θ(V · E)`**, like Bellman–Ford. On a chain `1 → 2 → … → V − 1` of weight-1 edges, plus edges from 0 to every vertex of weight `3i` listed from `i = V − 1` down to 1, the queue processes the chain vertices in an order that improves vertex `i` about `i` times. Measured: 499,500 relaxations for `V = 1000` (0.43 s), 1,999,000 for `V = 2000` (1.63 s) and 7,998,000 for `V = 4000` (6.9 s): four times the work per doubling. Plain Bellman–Ford with early exit needed 2 rounds on the same edge list. Inputs that break SPFA are known and used in programming contests; do not rely on it when the input may be adversarial.
- **Negative cycles**: SPFA never terminates on a reachable one. Track `count[v]`, the number of edges on the path that produced `dist[v]` (`count[v] = count[u] + 1` on each relaxation); a value of `V` means a path with `V` edges, so a repeated vertex and a negative cycle.

## Arbitrage, difference constraints and reweighting

**Arbitrage.** With exchange rates `r(a, b)`, a cycle of trades multiplies money by the product of its rates. It is profitable when the product exceeds 1, that is when `Σ log r > 0`, or equivalently `Σ (−log r) < 0`. So give each trade the weight `−log r(a, b)` and look for a negative cycle anywhere: Bellman–Ford with every vertex starting at 0 (the interview problem). Floating-point logarithms need a tolerance, or the products can be compared exactly with fractions.

**Difference constraints** [Advanced]. A system of constraints `xⱼ − xᵢ ≤ c` (scheduling: "task j starts at most c after task i") has a solution **if and only if** the graph with an edge `i → j` of weight `c` for each constraint has no negative cycle. Add a virtual source with weight-0 edges to every variable and run Bellman–Ford; if there is no negative cycle, `xᵥ = dist[v]` is a solution, because the final distances satisfy `dist[j] ≤ dist[i] + c`, which is the constraint. If there is a negative cycle, adding its constraints gives `0 ≤` (a negative number), so no solution exists. That is the mastery challenge.

**Johnson's algorithm** [Advanced] computes all-pairs shortest paths on a sparse graph with negative edges. Run Bellman–Ford once from a virtual source to get potentials `h(v)`; reweight every edge to `w′(u, v) = w(u, v) + h(u) − h(v)`, which is `≥ 0` by the triangle inequality for `h`; run Dijkstra from every vertex on `w′`; and undo the shift: `δ(u, v) = δ′(u, v) − h(u) + h(v)`. Path weights change by a constant per pair (the `h` terms telescope, as for A*), so shortest paths are preserved. Total `O(V · E + V (V + E) log V)`, better than [Floyd-Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md)'s `O(V³)` when `E` is much smaller than `V²`.

**Distance-vector routing** (RIP) is a distributed Bellman–Ford: each router repeatedly sends its distance table to its neighbours, which relax with it. Its known weakness, **count to infinity** (after a link fails, two routers keep raising their estimates through each other one round at a time), is the rounds of Bellman–Ford made visible.

## Strengths, weaknesses and when to use it

|  | Bellman–Ford | Dijkstra | DAG relaxation |
| --- | --- | --- | --- |
| negative edges | yes | no | yes |
| negative-cycle detection | yes, round `V` | no | no cycles exist |
| at most `k` edges | yes, `k` rounds with a copy | needs (vertex, count) states | needs (vertex, count) states |
| time | `O(V · E)` | `O((V + E) log V)` | `O(V + E)` |
| representation | edge list | adjacency list | adjacency list + topological order |

- **Use it when:** weights can be negative and the graph may have cycles; you must detect or report a negative cycle (arbitrage, infeasible constraints); the path length in edges is limited; or `V · E` is small anyway.
- **Do not use it when:** weights are non-negative (Dijkstra) or the graph is a DAG (one topological pass), or for all pairs on a dense graph ([Floyd-Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md)).
- **Weakness:** `O(V · E)` is slow for large graphs; at `V = 10⁴` and `E = 5 × 10⁴` a full run took 172 s in Python, though early exit cut it to 0.24 s on random input.

## See it

```text
directed graph, nodes: s, a, b, c, d
b -> a (1)
c -> b (-4)
d -> c (3)
s -> d (2)
s -> a (6)
a -> c (4)
highlighted nodes: s, d, c, b, a
```

The shortest path to a, s → d → c → b → a (weight 2), has `V − 1 = 4` edges. With the edges listed backwards along it, Bellman–Ford needs all four rounds.

```text
array: [s:0, a:6, b:∞, c:10, d:2]
highlighted indexes: 4
```

After round 1 of listing 1 (edges in the order b→a, c→b, d→c, s→d, s→a, a→c): only paths of at most one edge, plus the chained a → c, have been used.

```text
directed graph, nodes: s, a, b, c, d
b -> a (1)
c -> b (-4)
d -> c (3)
s -> d (2)
s -> a (6)
a -> c (4)
a -> d (-5)
highlighted nodes: a, c, b, d
```

Add a → d of weight −5: the cycle d → c → b → a → d weighs `3 − 4 + 1 − 5 = −5`. Round `V` still relaxes an edge, and walking parents from it lands on this cycle (listing 2).

```text
array: [s:0, a:−∞, b:−∞, c:−∞, d:−∞]
highlighted indexes: 1, 2, 3, 4
```

With the negative cycle, every vertex reachable from it is −∞ (listing 3); here that is everything but s.

## The code

### Listing 1: Bellman–Ford with early exit and negative-cycle detection

```python
INF = float('inf')

def bellman_ford(vertices, edges, s):
    """edges: list of (u, v, w); weights may be negative.
    Returns (dist, parent, rounds), or None if a negative cycle is reachable from s."""
    dist = {v: INF for v in vertices}
    parent = {v: None for v in vertices}
    dist[s] = 0
    rounds = 0
    for _ in range(len(vertices) - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                parent[v] = u
                changed = True
        if not changed:
            break                        # no tense edge: already exact (Lemma 2)
        rounds += 1
    for u, v, w in edges:                # the extra check
        if dist[u] + w < dist[v]:
            return None                  # still tense: a reachable negative cycle
    return dist, parent, rounds

edges = [('b', 'a', 1), ('c', 'b', -4), ('d', 'c', 3),
         ('s', 'd', 2), ('s', 'a', 6), ('a', 'c', 4)]
vertices = ['s', 'a', 'b', 'c', 'd']
dist, parent, rounds = bellman_ford(vertices, edges, 's')
print(dist)
print(rounds, parent['a'], parent['b'], parent['c'])
# {'s': 0, 'a': 2, 'b': 1, 'c': 5, 'd': 2}
# 4 b c d
```

- Lines 6–9: Estimates and parents as in chapter 57. `rounds` counts the rounds that changed something.
- Lines 10–19: At most `V − 1` rounds, each relaxing every edge. A round with no change means no edge is tense, so stop early.
- Lines 20–22: One more pass over the edges, without updating: by the theorem, a tense edge now means a negative cycle reachable from `s`.
- Lines 25–32: The edges are listed backwards along s → d → c → b → a, so each round adds one edge of that path: all 4 rounds change something. Parents give a ← b ← c ← d ← s.

### Listing 2: Extracting a negative cycle by walking parents

```python
INF = float('inf')

def find_negative_cycle(vertices, edges, s):
    """A negative cycle reachable from s, as [v0, v1, ..., v0], or None."""
    dist = {v: INF for v in vertices}
    parent = {v: None for v in vertices}
    dist[s] = 0
    x = None
    for _ in range(len(vertices)):            # V rounds: the last one is the test
        x = None
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                parent[v] = u
                x = v
    if x is None:
        return None                           # round V changed nothing
    for _ in range(len(vertices)):            # V steps back: now on the cycle
        x = parent[x]
    cycle = [x]
    v = parent[x]
    while v != x:
        cycle.append(v)
        v = parent[v]
    cycle.append(x)
    return cycle[::-1]                        # parents point backwards: reverse

edges = [('b', 'a', 1), ('c', 'b', -4), ('d', 'c', 3),
         ('s', 'd', 2), ('s', 'a', 6), ('a', 'c', 4)]
vertices = ['s', 'a', 'b', 'c', 'd']
cyc = find_negative_cycle(vertices, edges + [('a', 'd', -5)], 's')
print(cyc)
print(find_negative_cycle(vertices, edges, 's'))
# ['d', 'c', 'b', 'a', 'd']
# None
```

- Lines 9–15: `V` ordinary rounds; `x` remembers a vertex relaxed in the last one. If the last round relaxed nothing, there is no reachable negative cycle.
- Lines 18–19: Walk `V` parent steps. The proof shows the chain from `x` cannot be a simple path back to `s`, so it enters a cycle, and `V` steps are enough to be on it.
- Lines 20–26: Collect the cycle by following parents until `x` comes back, then reverse it so the list follows the edges forwards.
- Lines 28–35: The cycle d → c → b → a → d of weight `3 − 4 + 1 − 5 = −5`.

### Listing 3: Every distance: finite, ∞ or −∞

```python
from collections import deque

INF = float('inf')

def distances_with_infinities(vertices, edges, s):
    dist = {v: INF for v in vertices}
    dist[s] = 0
    n = len(vertices)
    for _ in range(n - 1):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    bad = deque()                              # relaxed in round V: certainly -inf
    for u, v, w in edges:
        if dist[u] + w < dist[v]:
            dist[v] = dist[u] + w
            bad.append(v)
    out = {v: [] for v in vertices}
    for u, v, w in edges:
        out[u].append(v)
    seen = set(bad)
    while bad:                                 # everything reachable from them is -inf
        u = bad.popleft()
        for v in out[u]:
            if v not in seen:
                seen.add(v)
                bad.append(v)
    for v in seen:
        dist[v] = -INF
    return dist

g = [('s', 'a', 2), ('a', 'b', 1), ('b', 'a', -3), ('b', 'c', 4),
     ('s', 'd', 1), ('d', 'c', 5), ('c', 'e', 1), ('f', 'a', 1)]
print(distances_with_infinities(['s', 'a', 'b', 'c', 'd', 'e', 'f'], g, 's'))
# {'s': 0, 'a': -inf, 'b': -inf, 'c': -inf, 'd': 1, 'e': -inf, 'f': inf}
```

- Lines 9–12: Plain Bellman–Ford, `V − 1` rounds.
- Lines 13–17: Round `V`: every vertex it lowers has `δ = −∞` (a finite `δ` is already reached and cannot be beaten), and each reachable negative cycle contributes at least one such vertex.
- Lines 18–29: Everything reachable from those vertices can be routed through the negative cycle, so it is `−∞` too. One BFS over the edges.
- Lines 32–35: The example from chapter 57: the cycle a ⇄ b weighs −2; c and e lie after it; s and d are finite; f is unreachable.

### Listing 4: Edge order and the number of rounds

```python
INF = float('inf')

def rounds_needed(n, edges, s):
    """Rounds of Bellman-Ford that change something (no negative cycles)."""
    dist = [INF] * n
    dist[s] = 0
    rounds = 0
    while True:
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            return rounds
        rounds += 1

n = 10
forward = [(i, i + 1, 1) for i in range(n - 1)]        # 0 -> 1 -> ... -> 9 in path order
print(rounds_needed(n, forward, 0))         # 1
print(rounds_needed(n, forward[::-1], 0))   # 9
```

- Lines 8–16: Sweep until a sweep changes nothing; count the sweeps that did change something.
- Lines 18–21: The same chain of 9 edges: in path order, one sweep carries the distance all the way; in reverse order, each sweep moves it one edge, so `V − 1 = 9` sweeps.

### Listing 5: At most k edges: why each round reads a copy

```python
INF = float('inf')

def at_most_k_edges(vertices, edges, s, k):
    """dist[v] = cheapest path from s to v with at most k edges."""
    dist = {v: INF for v in vertices}
    dist[s] = 0
    for _ in range(k):
        prev = dict(dist)                      # read last round, write this round
        for u, v, w in edges:
            if prev[u] + w < dist[v]:
                dist[v] = prev[u] + w
    return dist

def in_place_k_rounds(vertices, edges, s, k):
    """WRONG: k ordinary rounds can use more than k edges."""
    dist = {v: INF for v in vertices}
    dist[s] = 0
    for _ in range(k):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist

vertices = ['s', 'a', 'b', 'c', 'd']
path_order = [('s', 'd', 2), ('d', 'c', 3), ('c', 'b', -4), ('b', 'a', 1),
              ('s', 'a', 6), ('a', 'c', 4)]
print(at_most_k_edges(vertices, path_order, 's', 1)['a'])     # 6
print(in_place_k_rounds(vertices, path_order, 's', 1)['a'])   # 2
print([at_most_k_edges(vertices, path_order, 's', k)['a'] for k in range(6)])
# [inf, 6, 6, 6, 2, 2]
```

- Lines 7–11: Each round reads only `prev`, the estimates of the previous round. A value written in round `i` is a round-`(i − 1)` value plus one edge, so after `k` rounds `dist` `= δₖ` exactly.
- Lines 14–22: The in-place version is ordinary Bellman–Ford stopped after `k` rounds: correct as an upper bound for plain shortest paths, wrong for "at most `k` edges".
- Lines 24–30: With the edges in path order, one in-place round chains s → d → c → b → a and reports 2, a 4-edge path. The copy version reports 6 for `k ≤ 3` and 2 from `k = 4`.

### Listing 6: SPFA with negative-cycle detection [Advanced]

```python
from collections import deque

INF = float('inf')

def spfa(n, adj, s):
    """adj[u] = list of (v, w). Returns (dist, relaxations), or None on a negative cycle."""
    dist = [INF] * n
    count = [0] * n                    # edges on the path that gave dist[v]
    in_queue = [False] * n
    dist[s] = 0
    q = deque([s])
    in_queue[s] = True
    relaxations = 0
    while q:
        u = q.popleft()
        in_queue[u] = False
        for v, w in adj[u]:
            relaxations += 1
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                count[v] = count[u] + 1
                if count[v] >= n:
                    return None        # a path with n edges repeats a vertex
                if not in_queue[v]:
                    in_queue[v] = True
                    q.append(v)
    return dist, relaxations

def chain_trap(n):
    """Edges 0 -> i of weight 3i listed from i = n-1 down, plus the chain i -> i+1."""
    adj = [[] for _ in range(n)]
    for i in range(n - 1, 0, -1):
        adj[0].append((i, 3 * i))
    for i in range(1, n - 1):
        adj[i].append((i + 1, 1))
    return adj

for n in (10, 100, 1000):
    print(n, spfa(n, chain_trap(n), 0)[1])
# 10 45
# 100 4950
# 1000 499500
```

- Lines 14–26: Only vertices whose estimate changed are queued, and each is queued at most once at a time. With no negative cycle the queue empties with no tense edge left.
- Lines 21–23: `count[v]` is the number of edges of the walk that produced `dist[v]`. Reaching `n` edges means a repeated vertex, and since the walk kept improving, a negative cycle.
- Lines 29–42: The trap: the direct edges queue the chain vertices from the far end, and then improvements ripple along the chain again and again: `n(n − 1)/2` relaxations, quadratic in `V` for `E ≈ 2V`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Bellman–Ford | `O(E)` with early exit (a lucky order settles everything in one round) | few rounds on random graphs (11–12 measured) | `O(V · E)` | `O(V)` | `V − 1` rounds of `E` relaxations; a reversed chain needs every round. |
| negative-cycle check | – | – | `O(E)` extra | `O(1)` | One more pass over the edges. |
| extract the cycle | – | – | `O(V)` | `O(V)` | `V` parent steps to reach the cycle, then at most `V` more to list it. |
| mark all −∞ vertices | – | – | `O(V + E)` after the rounds | `O(V + E)` | One BFS from the vertices relaxed in round `V`. |
| at most `k` edges (copy per round) | – | – | `O(k (V + E))` | `O(V)` | `k` rounds, each copying `V` estimates and relaxing `E` edges. |
| SPFA [Advanced] | `O(E)` | – | `Θ(V · E)` | `O(V)` | Each vertex can be queued once per improvement; the chain trap improves vertex `i` about `i` times. |
| Johnson all-pairs [Advanced] | – | – | `O(V · E + V (V + E) log V)` | `O(V²)` output | One Bellman–Ford for potentials, then `V` Dijkstra runs on non-negative reduced weights. |

**Theory against practice.** The `O(V · E)` bound is reached only when shortest paths are long in edges and the edge order is unlucky. On random graphs the shortest paths have about `log V` edges and early exit stops after a dozen rounds (0.015 s against 1.39 s at `V = 1000`). SPFA is faster still on random input (0.004 s) but degrades to the same quadratic behaviour on crafted input: 7,998,000 relaxations for `V = 4000`, where Bellman–Ford with early exit, given the same edge list, needed 2 rounds.

## Worked examples

### Bellman–Ford round by round

Run listing 1 on the running example with the edges in the order b → a (1), c → b (−4), d → c (3), s → d (2), s → a (6), a → c (4). Give the estimates after each round.

**Step 1.** Start: s 0, the rest ∞.

```text
array: [s:0, a:∞, b:∞, c:∞, d:∞]
highlighted indexes: 0
```

**Step 2.** Round 1: b → a, c → b, d → c see ∞ tails and do nothing. s → d: d = 2. s → a: a = 6. a → c: c = 10 (a was just set: in-place chaining).

```text
array: [s:0, a:6, b:∞, c:10, d:2]
highlighted indexes: 1, 3, 4
```

**Step 3.** Round 2: b → a: b is ∞. c → b: b = 10 − 4 = 6. d → c: 2 + 3 = 5 < 10, c = 5. Nothing else improves.

```text
array: [s:0, a:6, b:6, c:5, d:2]
highlighted indexes: 2, 3
```

**Step 4.** Round 3: b → a: 6 + 1 = 7, not below 6. c → b: 5 − 4 = 1 < 6, b = 1.

```text
array: [s:0, a:6, b:1, c:5, d:2]
highlighted indexes: 2
```

**Step 5.** Round 4: b → a: 1 + 1 = 2 < 6, a = 2. a → c: 2 + 4 = 6, not below 5. The check pass finds no tense edge: no negative cycle.

```text
array: [s:0, a:2, b:1, c:5, d:2]
highlighted indexes: 1
```

**Takeaway:** Each round extends the known part of every shortest path by at least one edge; with the edges listed backwards along a 4-edge path, all `V − 1 = 4` rounds are needed.

### Finding the negative cycle

Add the edge a → d (−5) at the end of the edge list and run listing 2. Which vertex does round `V = 5` relax last, and which cycle does the parent walk return?

**Step 1.** The cycle d → c → b → a → d weighs `3 − 4 + 1 − 5 = −5 < 0`, and it is reachable from s. So round 5 must relax something.

```text
directed graph, nodes: s, a, b, c, d
b -> a (1)
c -> b (-4)
d -> c (3)
s -> d (2)
s -> a (6)
a -> c (4)
a -> d (-5)
highlighted nodes: a, b, c, d
```

**Step 2.** Every round now lowers the four cycle vertices by about 5 (going round once more). In round 5 the last edge that relaxes is a → d, so `x` = d.

**Step 3.** Walking 5 parent steps from d: parents follow the cycle backwards (d ← a ← b ← c ← d …), so the walk ends on the cycle. Collecting from there and reversing gives d, c, b, a, d.

**Step 4.** Check: the listed edges exist and their weights sum to −5. Any rotation of the same cycle would be an equally correct answer.

**Takeaway:** A vertex relaxed in round `V` leads, through parents, into a negative cycle; `V` steps are always enough to be on it.

### Cheapest flight within k stops

Flights: 0 → 1 (100), 1 → 2 (100), 2 → 3 (100), 0 → 2 (500), 1 → 3 (600). Cheapest from 0 to 3 with at most 1 stop (at most 2 flights)?

**Step 1.** At most 1 stop means at most 2 edges: run `k + 1 = 2` rounds, each reading a copy of the previous round.

```text
directed graph, nodes: 0, 1, 2, 3
0 -> 1 (100)
1 -> 2 (100)
2 -> 3 (100)
0 -> 2 (500)
1 -> 3 (600)
highlighted nodes: 0
```

**Step 2.** Round 1 (from prev = [0, ∞, ∞, ∞]): 1 = 100, 2 = 500. Paths of one flight.

```text
array: [0:0, 1:100, 2:500, 3:∞]
highlighted indexes: 1, 2
```

**Step 3.** Round 2 (from prev = [0, 100, 500, ∞]): 1 → 2 gives 200 < 500, so 2 = 200; 2 → 3 reads prev[2] = 500, giving 600; 1 → 3 gives 700. So 3 = 600 (0 → 2 → 3).

```text
array: [0:0, 1:100, 2:200, 3:600]
highlighted indexes: 2, 3
```

**Step 4.** An in-place round 2 would read the new 2 = 200 and set 3 = 300, the 3-flight route 0 → 1 → 2 → 3, which uses 2 stops. The copy prevents exactly that. Answer: **600**.

**Takeaway:** For "at most k edges", round i must use only values from round i − 1; otherwise chained relaxations sneak in extra edges.

### Solving difference constraints

Find integers with `x₁ − x₀ ≤ 3`, `x₂ − x₁ ≤ −2`, `x₀ − x₂ ≤ 1`, `x₂ − x₀ ≤ 0`, or show none exist.

**Step 1.** One edge per constraint `xⱼ − xᵢ ≤ c`: `i → j` with weight `c`. Edges: 0 → 1 (3), 1 → 2 (−2), 2 → 0 (1), 0 → 2 (0). Add a source q with weight-0 edges to 0, 1, 2.

```text
directed graph, nodes: q, 0, 1, 2
q -> 0 (0)
q -> 1 (0)
q -> 2 (0)
0 -> 1 (3)
1 -> 2 (-2)
2 -> 0 (1)
0 -> 2 (0)
highlighted nodes: q
```

**Step 2.** Cycles: 0 → 1 → 2 → 0 weighs `3 − 2 + 1 = 2`; 0 → 2 → 0 weighs `0 + 1 = 1`. Both non-negative, so a solution exists.

**Step 3.** Bellman–Ford from q: the edges from q set every estimate to 0. Then, in the order listed: 0 → 1 gives 3, not below 0; 1 → 2 gives `x₂ = −2`; 2 → 0 gives `x₀ = −1`; 0 → 2 gives −1, not below −2. The next round changes nothing. Final: `x = (−1, 0, −2)`.

**Step 4.** Check: `0 − (−1) = 1 ≤ 3`; `−2 − 0 = −2 ≤ −2`; `−1 − (−2) = 1 ≤ 1`; `−2 − (−1) = −1 ≤ 0`. All hold, each because the final distances satisfy the triangle inequality on that edge. If the third constraint were `x₀ − x₂ ≤ −2` instead, the cycle 0 → 1 → 2 → 0 would weigh `3 − 2 − 2 = −1`, and adding its three constraints would give `0 ≤ −1`: no solution.

**Takeaway:** Constraints xⱼ − xᵢ ≤ c are edges; a solution is a set of shortest-path distances, and a negative cycle is a proof of infeasibility.

## Mistakes and edge cases

### Running k in-place rounds for "at most k edges"

In-place rounds chain relaxations within a round: one round on the running example in path order reports a = 2 through four edges, while the 1-edge answer is 6. Copy the estimates at the start of every round and read only from the copy.

### Skipping the check for unreached vertices

With integer sentinels such as `10**18` instead of infinity, `dist[u] + w < dist[v]` can be true for an unreached `u` and a negative `w`, creating fake distances and fake "negative cycles" among unreachable vertices. Use `float('inf')` (where `inf + w` stays `inf`) or test `dist[u] != INF` explicitly.

### "Bellman–Ford finds every negative cycle"

From a single source it finds only cycles reachable from that source; listing 1 returns distances happily when a negative cycle sits in an unreachable part of the graph. To test the whole graph, start every vertex at 0 (a virtual source).

### "A vertex relaxed in round V is on the negative cycle"

It is `−∞`, but it may lie **after** the cycle (in the −∞ example, c and e are lowered too). Walk `V` parent steps first, then collect the cycle; and to mark every `−∞` vertex, search forwards from all vertices relaxed in round `V`.

### Cases to test

- A single vertex (zero rounds); a source with no out-edges.
- A negative self-loop: a negative cycle of one edge.
- An undirected negative edge stored both ways: a negative 2-cycle.
- Zero-weight cycles: not negative; strict `<` keeps the algorithm finite and the parents acyclic.
- A negative cycle that is not reachable from the source: invisible from that source.
- Parallel edges: harmless; every one is relaxed each round.

### Reaching for Bellman–Ford by default

Say why it is needed: "weights can be negative and there may be cycles", "we must detect a negative cycle", or "the number of edges is limited". With non-negative weights Dijkstra is faster; on a DAG one topological pass is linear. For "within k stops", state that you copy the previous round and why.

## Summary

- **Bellman–Ford:** `dist[s] = 0`; repeat `V − 1` times: relax every edge of the edge list. Negative edges allowed. `O(V · E)` time, `O(V)` space.
- **Path-length lemma:** after round `k`, `dist[v]` `≤ δₖ(v)` (cheapest with ≤ `k` edges). Simple shortest paths have ≤ `V − 1` edges, so `V − 1` rounds give `δ`.
- **Negative cycle:** after `V − 1` rounds, a tense edge exists ⇔ a negative cycle is reachable from `s` (sum the inequalities around the cycle). Start all estimates at 0 to test the whole graph.
- **Extract it:** take a vertex relaxed in round `V`, walk `V` parent steps, then follow parents until it repeats. **−∞ vertices:** everything reachable from the vertices relaxed in round `V`.
- **Early exit:** a round with no change means exact; edge order sets the number of rounds (chain: 1 in path order, `V − 1` reversed); random graphs need about a dozen.
- **At most k edges:** `k` rounds, each reading a **copy** of the previous one; in-place rounds chain several edges (one round reported a 4-edge path). Cheapest flights within `k` stops = `k + 1` rounds.
- **SPFA** [Advanced]: queue only improved vertices; fast on random input, `Θ(V · E)` on the chain trap (499,500 relaxations at `V = 1000`).
- **Applications:** arbitrage = negative cycle on `−log r`; difference constraints `xⱼ − xᵢ ≤ c` = edges, distances are a solution; Johnson = Bellman–Ford potentials + Dijkstra on reweighted edges [Advanced].

### Templates

#### Bellman–Ford with early exit and cycle check

```python
def bellman_ford(n, edges, s):
    INF = float('inf')
    dist = [INF] * n
    dist[s] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            break
    if any(dist[u] + w < dist[v] for u, v, w in edges):
        return None                          # negative cycle reachable from s
    return dist
```

#### At most k edges (copy per round)

```python
def at_most_k_edges(n, edges, s, k):
    INF = float('inf')
    dist = [INF] * n
    dist[s] = 0
    for _ in range(k):
        prev = dist[:]
        for u, v, w in edges:
            if prev[u] + w < dist[v]:
                dist[v] = prev[u] + w
    return dist
```

#### Negative cycle anywhere (virtual source)

```python
def has_negative_cycle(n, edges):
    dist = [0] * n
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            return False
    return any(dist[u] + w < dist[v] for u, v, w in edges)
```

## Practice problems

### Shortest distances with negative edges

- Level: beginner
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/bellman-ford/#pr-bellman-ford-negative-weights

A directed graph has vertices `0 … n − 1` and edges `(u, v, w)`; weights may be negative, but there is **no negative cycle**. Return the list of distances from vertex `s`, using `None` for unreachable vertices.

#### Examples

```text
n = 4, edges = [(0, 1, 4), (0, 2, 5), (2, 1, -3), (1, 3, 2)], s = 0
=> [0, 2, 5, 4]

n = 3, edges = [(1, 2, -1)], s = 0
=> [0, None, None]
```

- 0 → 2 → 1 costs 2, cheaper than the direct 4.

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ len(edges) ≤ 5000`
- `−10⁴ ≤ w ≤ 10⁴`
- no negative cycle

#### Hints

1. Dijkstra is ruled out by the negative edges. Which algorithm only needs "no negative cycle"?
2. Bellman–Ford: `n − 1` rounds of relaxing every edge.
3. Stop early when a round changes nothing; convert `∞` to `None` at the end.

#### Brute force

Try every simple path from `s` (a shortest path can be taken simple when there is no negative cycle).

```python
def shortest_distances(n, edges, s):
    out = [[] for _ in range(n)]
    for u, v, w in edges:
        out[u].append((v, w))
    best = [None] * n
    def go(u, cost, on_path):
        if best[u] is None or cost < best[u]:
            best[u] = cost
        for v, w in out[u]:
            if v not in on_path:
                on_path.add(v)
                go(v, cost + w, on_path)
                on_path.remove(v)
    go(s, 0, {s})
    return best
```

Time: exponential (all simple paths). Space: `O(n)` recursion.

#### Optimized solution

Bellman–Ford with early exit.

```python
def shortest_distances(n, edges, s):
    INF = float('inf')
    dist = [INF] * n
    dist[s] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            break
    return [None if d == INF else d for d in dist]
```

Time: `O(V · E)`. Space: `O(V)`.

#### Why it works

With no negative cycle, every reachable vertex has a simple shortest path with at most `n − 1` edges, and after round `k` every estimate is at most the cheapest path with `≤ k` edges (the path-length lemma), so `n − 1` rounds reach `δ`; estimates are real walk weights, so they never go below. A round with no change means no edge is tense, so the estimates are already exact. The brute force tries every simple path, which includes a shortest one for each reachable vertex.

### Does the graph have a negative cycle?

- Level: easy
- Patterns: Weighted shortest path
- On the page: https://sanoy24.github.io/dsa-academy-site/bellman-ford/#pr-bellman-ford-any-negative-cycle

A directed graph has vertices `0 … n − 1` and weighted edges `(u, v, w)`. Return `True` if it contains a cycle of negative total weight **anywhere** (reachable from any vertex), else `False`.

#### Examples

```text
n = 3, edges = [(0, 1, 1), (1, 2, -2), (2, 1, 1)]
=> True

n = 3, edges = [(0, 1, -5), (1, 2, -5)]
=> False

n = 4, edges = [(0, 1, 1), (2, 3, -1), (3, 2, 0)]
=> True
```

- 1 → 2 → 1 weighs −1.
- Negative edges, but no cycle.
- The cycle 2 ⇄ 3 is not reachable from 0, but it counts.

#### Constraints

- `1 ≤ n ≤ 500`
- `0 ≤ len(edges) ≤ 5000`
- `−10⁴ ≤ w ≤ 10⁴`

#### Hints

1. Bellman–Ford from one source only sees cycles reachable from it.
2. Add a virtual source with a weight-0 edge to every vertex. Equivalently, start every estimate at 0.
3. With the virtual source there are `n + 1` vertices, so `n` rounds; starting every estimate at 0 is the first of them. Run `n − 1` more, then one check pass: any tense edge means a negative cycle.

#### Brute force

Enumerate simple cycles by DFS from each start vertex (only through larger-numbered vertices, so each cycle is found from its smallest vertex) and test their weights.

```python
def has_negative_cycle(n, edges):
    out = [[] for _ in range(n)]
    for u, v, w in edges:
        out[u].append((v, w))
    def search(start, u, cost, on_path):
        for v, w in out[u]:
            if v == start and cost + w < 0:
                return True
            if v > start and v not in on_path:
                on_path.add(v)
                if search(start, v, cost + w, on_path):
                    return True
                on_path.remove(v)
        return False
    return any(search(s, s, 0, {s}) for s in range(n))
```

Time: exponential (all simple cycles). Space: `O(n)` recursion.

#### Optimized solution

Bellman–Ford from a virtual source: every estimate starts at 0; `n − 1` rounds, then one check pass.

```python
def has_negative_cycle(n, edges):
    dist = [0] * n                       # virtual source: 0 to every vertex
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            return False
    return any(dist[u] + w < dist[v] for u, v, w in edges)
```

Time: `O(V · E)`. Space: `O(V)`.

#### Why it works

Starting every estimate at 0 is Bellman–Ford from a virtual source `q` with weight-0 edges to all vertices, after its first round. The extended graph has `n + 1` vertices, so it needs `n` rounds, and the first is done by the initialisation: `n − 1` more. Every cycle of the original graph is reachable from `q`, and `q` lies on no cycle, so the extended graph has a reachable negative cycle exactly when the original has one anywhere. By the extra-round theorem, that is exactly when an edge is still tense. A quiet round before that proves no negative cycle (no tense edge, so no negative cycle can exist by the summing argument). The brute force finds each simple cycle from its smallest vertex; a negative closed walk always contains a negative simple cycle, so checking simple cycles suffices.

### Cheapest flights within k stops

- Level: medium
- Patterns: Weighted shortest path, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/bellman-ford/#pr-bellman-ford-cheapest-flights

`n` cities `0 … n − 1` are connected by flights `[from, to, price]`. Return the cheapest price from `src` to `dst` with **at most `k` stops** (intermediate cities), or `−1` if there is no such route.

#### Examples

```text
n = 4, flights = [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], src = 0, dst = 3, k = 1
=> 700

n = 3, flights = [[0, 1, 100], [1, 2, 100], [0, 2, 500]], src = 0, dst = 2, k = 1
=> 200

same flights, k = 0
=> 500
```

- 0 → 1 → 3. The cheaper 0 → 1 → 2 → 3 (400) has 2 stops.

#### Constraints

- `1 ≤ n ≤ 100`
- `0 ≤ len(flights) ≤ n(n − 1)/2`
- `1 ≤ price ≤ 10⁴`
- `0 ≤ k < n`
- `src != dst`

#### Hints

1. `k` stops means at most `k + 1` flights. Which algorithm counts edges in rounds?
2. Run `k + 1` Bellman–Ford rounds.
3. Each round must read a copy of the previous round, or one round can chain several flights.

#### Brute force

DFS over every route with at most `k + 1` flights (cities may repeat, though a cheapest route never needs to).

```python
def find_cheapest_price(n, flights, src, dst, k):
    out = [[] for _ in range(n)]
    for a, b, p in flights:
        out[a].append((b, p))
    best = [float('inf')]
    def go(u, cost, flights_left):
        if u == dst:
            best[0] = min(best[0], cost)
            return
        if flights_left == 0:
            return
        for v, p in out[u]:
            go(v, cost + p, flights_left - 1)
    go(src, 0, k + 1)
    return -1 if best[0] == float('inf') else best[0]
```

Time: `O(d^(k+1))` for out-degree `d`. Space: `O(k)` recursion.

#### Optimized solution

`k + 1` Bellman–Ford rounds, each reading the previous round's copy.

```python
def find_cheapest_price(n, flights, src, dst, k):
    INF = float('inf')
    cost = [INF] * n
    cost[src] = 0
    for _ in range(k + 1):
        prev = cost[:]                       # this round may use one more flight
        for a, b, p in flights:
            if prev[a] + p < cost[b]:
                cost[b] = prev[a] + p
    return -1 if cost[dst] == INF else cost[dst]
```

Time: `O(k · (n + F))` for `F` flights. Space: `O(n)`.

#### Why it works

Claim: after round `i`, `cost[v]` is the cheapest price of a route from `src` to `v` with at most `i` flights. Induction: before any round only `src` is reachable, at 0. In round `i`, `cost[v]` starts as the round-`(i − 1)` value (routes with `≤ i − 1` flights) and is lowered only by `prev[a] + p`, a round-`(i − 1)` route plus one flight, so every value is a route with `≤ i` flights. Conversely, the cheapest route with `≤ i` flights is either one with `≤ i − 1` (already in `cost`) or ends with a flight `a → v` after a cheapest `≤ (i − 1)`-flight route to `a`, which is `prev[a]`. After `k + 1` rounds we have routes with at most `k` stops. Without the copy, a round could read a value written earlier in the same round and add two flights at once (worked example 3).

### Shortest paths with −∞

- Level: hard
- Patterns: Weighted shortest path, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bellman-ford/#pr-bellman-ford-minus-infinity

A directed graph has vertices `0 … n − 1` and weighted edges `(u, v, w)` (any sign; negative cycles allowed). Return a list with `δ(s, v)` for every `v`: a number, `float('inf')` if `v` is unreachable, or `float('-inf')` if paths to `v` can be made arbitrarily cheap.

#### Examples

```text
n = 5, edges = [(0, 1, 999), (1, 3, 2), (2, 1, -2), (1, 2, 1), (0, 3, 2)], s = 0
=> [0, -inf, -inf, -inf, inf]

n = 3, edges = [(0, 1, -5), (2, 2, -1)], s = 0
=> [0, -5, inf]
```

- The cycle 1 → 2 → 1 weighs −1; 3 is reachable from it.
- The negative self-loop at 2 is not reachable from 0.

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ len(edges) ≤ 5000`
- `−10⁶ ≤ w ≤ 10⁶`

#### Hints

1. Run Bellman–Ford for `n − 1` rounds. Which vertices can a further round still lower?
2. Every vertex lowered in round `n` is `−∞`. Is every `−∞` vertex lowered then? No: some lie further along.
3. Search forwards (BFS) from all vertices lowered in round `n`; everything found is `−∞`.

#### Brute force

Find every vertex on a negative cycle by enumerating simple cycles; a vertex is `−∞` if it is reachable from `s` through such a vertex; other vertices take the best simple path (or `∞`).

```python
def shortest_paths(n, edges, s):
    INF = float('inf')
    out = [[] for _ in range(n)]
    for u, v, w in edges:
        out[u].append((v, w))
    on_neg = set()
    def cycles(start, u, cost, path):
        for v, w in out[u]:
            if v == start and cost + w < 0:
                on_neg.update(path)
            elif v > start and v not in path:
                path.append(v)
                cycles(start, v, cost + w, path)
                path.pop()
    for x in range(n):
        cycles(x, x, 0, [x])
    def reach(sources):
        seen, stack = set(sources), list(sources)
        while stack:
            u = stack.pop()
            for v, _ in out[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        return seen
    from_s = reach([s])
    minus = reach([x for x in on_neg if x in from_s])
    best = [INF] * n
    def go(u, cost, path):
        best[u] = min(best[u], cost)
        for v, w in out[u]:
            if v not in path:
                path.add(v)
                go(v, cost + w, path)
                path.remove(v)
    go(s, 0, {s})
    return [-INF if v in minus else best[v] for v in range(n)]
```

Time: exponential (all simple cycles and paths). Space: `O(n + E)`.

#### Optimized solution

`n − 1` Bellman–Ford rounds; one more round records the vertices it lowers; BFS from them marks `−∞`.

```python
from collections import deque

def shortest_paths(n, edges, s):
    INF = float('inf')
    dist = [INF] * n
    dist[s] = 0
    for _ in range(n - 1):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    out = [[] for _ in range(n)]
    for u, v, _ in edges:
        out[u].append(v)
    minus = [False] * n
    q = deque()
    for u, v, w in edges:                    # round n: lowered => -inf
        if dist[u] + w < dist[v] and not minus[v]:
            minus[v] = True
            q.append(v)
    while q:
        u = q.popleft()
        for v in out[u]:
            if not minus[v]:
                minus[v] = True
                q.append(v)
    return [-INF if minus[v] else dist[v] for v in range(n)]
```

Time: `O(V · E)`. Space: `O(V + E)`.

#### Why it works

**Finite vertices are exact.** If `δ(v)` is finite, no walk to `v` meets a negative cycle, so its shortest walk is a simple path with at most `n − 1` edges and `dist[v]` `= δ(v)` after `n − 1` rounds (path-length lemma plus Lemma 1). It is never lowered again, so it is not marked, and nothing that reaches it is `−∞` (otherwise it would be `−∞` too). Unreachable vertices stay `∞`. **Marked vertices are `−∞`.** A vertex that the check finds tense would be lowered below `δ` if `δ` were finite, which is impossible, so its `δ` is `−∞`; so is everything reachable from it.

**Every `−∞` vertex is marked.** Let `v` be reachable from a negative cycle `C` reachable from `s`. All vertices of `C` have finite estimates after `n − 1` rounds, and by the summing argument at least one edge of `C` is tense: the check marks its head, a vertex of `C`, and the BFS then reaches `v`. (Here the check pass does not update, so "tense at the start" is what is tested.) The brute force applies the definition directly.

### Currency arbitrage

- Level: interview
- Patterns: Weighted shortest path, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/bellman-ford/#pr-bellman-ford-arbitrage

`rates` is a list of `(a, b, r)`: one unit of currency `a` buys `r` units of currency `b` (currencies are `0 … n − 1`). Return `True` if some sequence of trades starting and ending in the same currency turns 1 unit into **more than 1 unit**.

#### Examples

```text
n = 3, rates = [(0, 1, 0.9), (1, 2, 0.8), (2, 0, 1.5)]
=> True

n = 3, rates = [(0, 1, 0.9), (1, 2, 0.8), (2, 0, 1.25)]
=> False

n = 2, rates = [(0, 1, 2.0), (1, 0, 0.6)]
=> True
```

- `0.9 × 0.8 × 1.5 = 1.08 > 1`.
- `0.9 × 0.8 × 1.25 = 0.9`.

#### Constraints

- `1 ≤ n ≤ 100`
- `0 ≤ len(rates) ≤ n(n − 1)`
- `0 < r ≤ 100`
- no cycle has a product within `10⁻⁶` of 1 (so rounding cannot decide the answer)

#### Hints

1. A cycle multiplies money by the product of its rates. How do you turn a product into a sum?
2. `product > 1` ⇔ `Σ log r > 0` ⇔ `Σ (−log r) < 0`: a negative cycle with weights `−log r`.
3. Bellman–Ford from a virtual source (all estimates 0), `n − 1` rounds, then a check with a small tolerance.

#### Brute force

Enumerate simple cycles (each from its smallest currency) and test their exact products with fractions.

```python
from fractions import Fraction

def has_arbitrage(n, rates):
    out = [[] for _ in range(n)]
    for a, b, r in rates:
        out[a].append((b, Fraction(r)))
    def search(start, u, prod, on_path):
        for v, r in out[u]:
            if v == start and prod * r > 1:
                return True
            if v > start and v not in on_path:
                on_path.add(v)
                if search(start, v, prod * r, on_path):
                    return True
                on_path.remove(v)
        return False
    return any(search(s, s, Fraction(1), {s}) for s in range(n))
```

Time: exponential (all simple cycles). Space: `O(n)` recursion.

#### Optimized solution

Weights `−log r`; negative-cycle detection from a virtual source, with a tolerance for rounding.

```python
from math import log

def has_arbitrage(n, rates):
    EPS = 1e-9
    edges = [(a, b, -log(r)) for a, b, r in rates]
    dist = [0.0] * n                          # virtual source
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v] - EPS:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            return False
    return any(dist[u] + w < dist[v] - EPS for u, v, w in edges)
```

Time: `O(V · E)`. Space: `O(V + E)`.

#### Why it works

For a cycle of trades with rates `r₁, …, rₖ`, the money is multiplied by `r₁ · … · rₖ`, and `log` turns that into `Σ log rᵢ`. The product exceeds 1 exactly when `Σ (−log rᵢ) < 0`: a negative cycle under weights `−log r`. Any profitable closed sequence of trades (even one repeating currencies) contains a profitable simple cycle, so "some negative cycle anywhere" is the right question, and the virtual-source Bellman–Ford answers it (practice problem 2). **Rounding.** Logarithms are inexact, so a cycle with product exactly 1 might look slightly negative; the tolerance `EPS` ignores improvements smaller than `10⁻⁹`, and the constraint keeps every real cycle at least `10⁻⁶` away from 1, where its log-sum is about `10⁻⁶` away from 0, far above the accumulated rounding. Without such a guarantee, multiply exact `Fraction` rates instead (Bellman–Ford on "best product", relaxing when `best[u] * r > best[v]`).

Next chapter: [Minimum Spanning Trees: Kruskal and Prim](https://sanoy24.github.io/dsa-academy-site/mst/index.md)
