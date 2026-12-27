---
title: "Strongly Connected Components"
description: "Find strongly connected components with Kosaraju’s two passes or Tarjan’s low-links, and why the condensation is a DAG. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/scc/
chapter: 61
part: "Graphs"
label: Advanced/Optional
prerequisites: ["dfs","topological-sort"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Strongly Connected Components

Kosaraju's and Tarjan's algorithms.

Chapter 61 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define **strongly connected components** (SCCs) as the classes of the mutual-reachability equivalence, and compute them by brute force in `O(n(n + m))`.
- Prove that the **condensation** (one vertex per SCC) is always a **DAG**, and use it to turn questions about cyclic graphs into DAG questions.
- Implement **Kosaraju's algorithm** and prove why it needs the **reverse graph** and **decreasing finish order**, with a counterexample for the wrong order.
- Implement **Tarjan's algorithm** with index, **low-link** and an on-stack test, prove when a vertex is the root of its SCC, and show why the on-stack test is needed.
- Write both **iteratively**, since Python's recursion limit breaks recursive versions on a path of about 1,000 vertices.
- Solve **2-SAT** with the implication graph and prove the assignment rule [Advanced].

**Builds on:**

- [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md): You need discovery and finish times, the **white-path theorem** (every vertex reachable from `u` by white vertices when `u` is discovered becomes a descendant of `u`), the parenthesis theorem, and the iterative DFS with a stack of `(vertex, next neighbour index)` pairs. Notation for this chapter: `n = |V|` vertices and `m = |E|` edges (as in graph-basics and chapters 54–56; [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) itself writes V and E).
- [Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md): You need the fact that reversing DFS finish order gives a topological order of a DAG; Kosaraju's first pass is exactly that DFS, run on a graph that may have cycles. You also need DP over a DAG in topological order.

## Introduction

On a one-way street map, some districts are "closed": from any corner you can drive to any other corner and back. Leaving such a district may be possible, but once you leave you can never return. If you shrink each closed district to a single dot, the map of dots has no round trips at all: it is a DAG.

Those closed districts are the **strongly connected components** of the directed graph. Finding them in linear time is one of DFS's finest uses, and it is the standard first step for questions about cyclic directed graphs: "which vertices can reach each other?", "how few starting points cover everything?", "is this set of either-or constraints satisfiable?" (2-SAT).

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5, 6, 7
0 -> 1
1 -> 2
2 -> 0
2 -> 3
3 -> 4
4 -> 3
1 -> 5
4 -> 6
5 -> 6
6 -> 7
7 -> 5
```

The running example: 8 vertices, 11 directed edges. Its SCCs are `{0, 1, 2}`, `{3, 4}` and `{5, 6, 7}`.

**Predict:** In the running example, vertex 2 reaches vertex 5 (2 → 0 → 1 → 5). Is 5 in the same SCC as 2? Answer yes or no.

**Answer:** no. **No.** Same SCC needs reachability **both** ways. From 5 you can only go around 5 → 6 → 7 → 5; nothing leads back to 0, 1 or 2.

## Mutual reachability and the brute force

In a directed graph write `u ⇝ v` if there is a path from `u` to `v` (every vertex reaches itself by the empty path). Say `u ∼ v` if `u ⇝ v` **and** `v ⇝ u`. This is an **equivalence relation**: reflexive (empty path), symmetric (by definition) and transitive (glue paths: `u ⇝ v ⇝ w` and back `w ⇝ v ⇝ u`). Its classes are the **strongly connected components**. Every vertex is in exactly one SCC; a vertex on no cycle is an SCC by itself.

A graph is **strongly connected** if it has one SCC. Contrast with undirected connectivity: ignoring directions, the running example is connected, but it has three SCCs. Union-find cannot compute SCCs, because "`u` reaches `v`" is not symmetric ([Union-Find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) computes the *weakly* connected components).

**Brute force** (listing 1): run a BFS from every vertex to get its reachable set, then `u ∼ v` iff each is in the other's set. `n` searches of `O(n + m)` each: `O(n(n + m))` time and `Θ(n²)` bits for the sets. Measured with `n = 2000`, `m = 10⁴`: 3.3 s against 0.012 s for Kosaraju; the gap grows linearly with `n`.

## The condensation is a DAG

The **condensation** has one vertex per SCC and an edge `C → C′` whenever some edge of `G` goes from a vertex of `C` to a vertex of `C′ ≠ C`.

> **Theorem: the condensation has no cycle**
>
> Suppose `C₁ → C₂ → … → Cₖ → C₁` is a cycle with `k ≥ 2` distinct components. Pick `u ∈ C₁`, `v ∈ C₂`. From `u`, walk inside `C₁` to the tail of the edge into `C₂`, cross it and walk inside `C₂` to `v`: so `u ⇝ v`. From `v`, follow the cycle the same way through `C₃, …, Cₖ` back into `C₁` and to `u`: so `v ⇝ u`. Then `u ∼ v`, so `C₁ = C₂`, contradicting distinctness. ∎

```text
directed graph, nodes: 012, 34, 567
012 -> 34
012 -> 567
34 -> 567
```

The condensation of the running example: `{0, 1, 2} → {3, 4} → {5, 6, 7}` plus `{0, 1, 2} → {5, 6, 7}`. A DAG with one source and one sink.

Consequences: every directed graph is "a DAG of strongly connected pieces". The condensation has a **source** component (nothing enters) and a **sink** component (nothing leaves), and a topological order ([Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md)). Questions about reachability, longest walks collecting values, or minimum starting sets reduce to DP or counting on this DAG (practice problems 3–5).

## The finish-time lemma

Run a full DFS (restarting from every unvisited vertex) and let `f(C)` be the **largest finish time** of any vertex in component `C`. Both algorithms rest on one lemma.

> **Lemma: an edge C → C′ between components implies f(C) > f(C′)**
>
> Let `x` be the first vertex of `C ∪ C′` that DFS discovers. **Case 1: `x ∈ C`.** At that moment every vertex of `C ∪ C′` is white and reachable from `x` through white vertices (inside `C`, across the edge, inside `C′`). By the white-path theorem they all become descendants of `x` and finish before `x`. So `f(C) = finish(x) > f(C′)`.
>
> **Case 2: `x ∈ C′`.** All of `C′` becomes descendants of `x`, so `f(C′) = finish(x)`. No vertex of `C` is reachable from `x`: that would give `C′ ⇝ C`, and with the edge `C → C′` the two would be one component. So no vertex of `C` is discovered while `x` is active, and all of `C` is still white when `x` finishes. Every vertex of `C` finishes later: `f(C) > f(C′)`. ∎

So sorting components by decreasing `f` gives a **topological order of the condensation**: every edge goes from larger `f` to smaller. In particular the vertex with the globally largest finish time lies in a **source** component. Note what the lemma does not say: the vertex with the **smallest** finish time need not be in a sink component (next section).

## Kosaraju: two passes, the second on the reverse graph

**Algorithm** (listing 2). Pass 1: DFS on `G`, recording vertices in order of finish. Pass 2: on the **reverse graph** `Gᴿ` (every edge flipped), take vertices in **decreasing** finish order; each one not yet assigned starts a search in `Gᴿ` over unassigned vertices, and everything it reaches is one SCC.

> **Why it is correct**
>
> `G` and `Gᴿ` have the same SCCs (reversing every path preserves mutual reachability). Induction over the searches of pass 2: suppose all components found so far are correct, and the next start `s` is the unassigned vertex with the largest finish time. Its component `C` has the largest `f` among unassigned components (the vertex achieving it is `s`). In `Gᴿ`, an edge leaving `C` toward `C′` is an edge `C′ → C` in `G`, so `f(C′) > f(C)` by the lemma, and `C′` is already assigned. The search from `s` reaches all of `C` (strongly connected in `Gᴿ` too) and cannot leave `C` through unassigned vertices: it finds exactly `C`. ∎
>
> Bonus: components are numbered in decreasing `f`, which by the lemma is a **topological order of the condensation** (edges go from smaller id to larger).

> **Why not reuse G, or increasing finish order?**
>
> Graph `0 → 1`, `1 → 0`, `0 → 2`, DFS from 0 with neighbours in that order: 1 finishes first, then 2, then 0. Finish order `[1, 2, 0]`. SCCs: `{0, 1}` and `{2}`.
>
> ```text
> directed graph, nodes: 0, 1, 2
> 0 -> 1
> 1 -> 0
> 0 -> 2
> ```
>
> The smallest finish time (vertex 1) is in the **source** component `{0, 1}`, not the sink `{2}`.
>
> - **Decreasing order on `G`** starts at 0 and reaches 1 and 2: one "component" `{0, 1, 2}`. Wrong: a source component can reach everything downstream.
> - **Increasing order on `G`** (hoping the first vertex is in a sink) starts at 1, which reaches 0 and 2: wrong again. Smallest finish time does not identify a sink.
> - **Decreasing order on `Gᴿ`** starts at 0; in `Gᴿ`, 0 reaches only 1 (edges `1 → 0`, `0 → 1`, `2 → 0`): `{0, 1}`. Then 2: `{2}`. Correct.

**Cost.** Building `Gᴿ` is `O(n + m)`; each pass visits every vertex once and scans every list once: `Θ(n + m)` time, `Θ(n + m)` space for the two adjacency lists. Its strength is simplicity: two plain searches. Its weakness: it needs the reverse graph and two passes over memory.

## Tarjan: one pass with low-links

Tarjan's algorithm (1972) finds the SCCs in a single DFS, without the reverse graph. Each vertex gets `index[u]`, its discovery number, and is pushed on an auxiliary **stack** when discovered. It stays on the stack until its whole SCC is identified, which can be long after it finishes.

**Low-link.** `low[u]` is the smallest index among `u` itself and the vertices still **on the stack** that can be reached from `u`'s DFS subtree using tree edges followed by one more edge. It is computed while the DFS runs: initialise `low[u] = index[u]`; for an edge `u → v` to a new vertex, recurse and take `low[u] = min(low[u], low[v])`; for an edge to a vertex `v` that is on the stack, take `low[u] = min(low[u], index[v])`; ignore edges to vertices that are off the stack.

**Root test.** When `u` finishes, if `low[u] == index[u]`, then `u` is the **root** of its SCC (its first discovered vertex): pop the stack down to `u`; the popped vertices are exactly its SCC.

> **Why the root test is right**
>
> **Fact 1.** By the white-path theorem, the root `r` of an SCC `C` (its first discovered vertex) has all of `C` as descendants. So while `r` is active, `C`'s vertices enter the stack above `r`, and none is popped before `r`'s test (a vertex is only popped by the root test of the root of its own SCC, by induction).
>
> **If `u` is not a root**, its root `r` is a proper ancestor of `u`. There is a path from `u` to `r`; follow it from `u` until the first edge `x → y` that leaves `u`'s subtree. `y` is reached from `u` and reaches `r`, which reaches `u`, so `y ∈ C`. `y` was discovered before `u` (a vertex discovered while `u` is active and reached from `u`'s subtree would be in it), so `index[y] < index[u]`, and `y` is still on the stack because `r` has not finished. So `low[x] ≤ index[y]`, and passing low values up the tree edges from `x` to `u` gives `low[u] < index[u]`: no pop at `u`.
>
> **If `u` is a root**, every value that enters `low[u]` is the index of an on-stack vertex `w` reached from `u`'s subtree. Suppose `index[w] < index[u]`. `w` is still on the stack, so the root `r′` of `w`'s SCC has not finished yet (it pops `w` when it does), and it was discovered no later than `w`, before `u`. A vertex discovered before `u` and not yet finished is active, i.e. an ancestor of `u`, so `r′ ⇝ u`. Also `u ⇝ w ⇝ r′`. So `u` is in the SCC of `r′`, which was discovered before `u`: `u` is not a root, a contradiction. Hence `low[u] = index[u]`. When the test fires, the vertices above `u` on the stack are descendants of `u` not yet popped; each is in `C` (a non-root vertex of another SCC inside `u`'s subtree would have been popped by its own root, which is also in the subtree and finished first), and by Fact 1 all of `C` is there. ∎

> **Why "on the stack" matters**
>
> Edges `0 → 1`, `0 → 2`, `2 → 1`. DFS from 0: 1 gets index 1, has no edges, and is popped as SCC `{1}`. Then 2 gets index 2; its edge `2 → 1` leads to a vertex that is visited **but off the stack** (a cross edge into a finished SCC). If you lower `low[2]` to `index[1] = 1` anyway, 2 is not recognised as a root, and 0 later pops `{2, 0}` as one "component". 0 and 2 are not mutually reachable. With the on-stack test, `low[2] = 2` and the output is `{1}, {2}, {0}`.
>
> ```text
> directed graph, nodes: 0, 1, 2
> 0 -> 1
> 0 -> 2
> 2 -> 1
> ```
>
> The edge `2 → 1` goes into an SCC that is already complete; it must not affect `low[2]`.

- **Output order.** Tarjan emits a component only after every component reachable from it: the list is a **reverse** topological order of the condensation (sinks first). Kosaraju gives the forward order.
- **`index[v]` or `low[v]`** for the on-stack case? For SCCs both work (any on-stack vertex reachable is in an SCC whose root is an ancestor). Bridges and articulation points need the `index` version ([Bridges and Articulation Points](https://sanoy24.github.io/dsa-academy-site/bridges-articulation/index.md)). Use `index[v]`, the version the proof above uses.
- **Cost.** One DFS plus each vertex pushed and popped once on the auxiliary stack: `Θ(n + m)` time, `Θ(n)` extra space, no reverse graph.

## Recursion depth and iterative versions

The textbook versions recurse once per tree edge, and a long path makes the DFS tree a path. CPython's default recursion limit is 1,000 frames. Measured with recursive Tarjan (listing 3) on a directed path: 990 vertices worked, 1,000 raised `RecursionError`. Raising the limit with `sys.setrecursionlimit` helps only up to the C stack, which can crash the interpreter outright for `10⁵`-vertex paths on some platforms. Interview graphs with `10⁵` vertices are common, so write SCC code iteratively.

The conversion uses the stack of `(vertex, next neighbour index)` pairs from [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md): look at the top pair; if it has an unexplored neighbour, advance the index and handle the edge exactly as the recursive loop body would; if not, the vertex **finishes**: pop it, and do the "after the recursive call returns" work. For Kosaraju that is `order.append(u)`; for Tarjan it is passing `low[u]` to the parent (the new top of the work stack) and the root test (listing 4). Pass 2 of Kosaraju needs no order at all, so any search works there.

**Speed.** On a random graph with `n = 10⁵`, `m = 5 × 10⁵`: iterative Kosaraju 1.24 s, iterative Tarjan 1.07 s. On a directed cycle of `10⁶` vertices (one SCC, DFS depth `10⁶`): Kosaraju 2.95 s, Tarjan 2.54 s, both fine because neither recurses.

## Using the condensation

- **Reachability between components** is decided on the DAG; within a component everything reaches everything.
- **Minimum starting set.** To reach every vertex from as few starting vertices as possible, pick one vertex in each **source** component (in-degree 0 in the condensation). Each source component needs its own start, since nothing outside reaches it; and every component is reachable from some source (walk backwards along the DAG until no edge enters). Practice problem 3.
- **Collecting values on walks.** A walk can circle inside an SCC as long as it likes, so it collects the whole component's value; between components it moves along the DAG. Longest-path DP on the condensation solves it (practice problem 4).
- **Cycles reachable from a vertex.** A vertex can reach a cycle iff it reaches a component of size `≥ 2` or one with a self-loop (practice problem 5).
- **Making a graph strongly connected** with the fewest added edges needs `max(s, t)` edges, where `s` and `t` are the numbers of source and sink components (0 if already strongly connected). The lower bound is clear (each source needs an incoming edge, each sink an outgoing one); the matching construction is due to Eswaran and Tarjan (1976) [Advanced].

## 2-SAT with the implication graph

*Advanced/Optional*

**Problem.** Boolean variables `x₁ … xₙ` and clauses with **two** literals each, like `(x₁ ∨ ¬x₃)`. Is there an assignment making every clause true? (With three literals per clause, 3-SAT, the problem is NP-complete; with two it is linear.)

**Implication graph.** One vertex per literal (`2n` vertices). The clause `(a ∨ b)` says "if `a` is false then `b` is true" and "if `b` is false then `a` is true": edges `¬a → b` and `¬b → a`. Every edge `p → q` comes with its **mirror** `¬q → ¬p`, so paths are mirrored too: `p ⇝ q` iff `¬q ⇝ ¬p`.

> **Theorem: satisfiable iff no variable shares an SCC with its negation**
>
> **Only if.** If `x ∼ ¬x`, then `x` true forces `¬x` true along a chain of implications, and `¬x` true forces `x`: no value of `x` works.
>
> **If.** Number the SCCs in topological order (Kosaraju's ids) and set `x` **true iff** `comp[x] > comp[¬x]` (the literal whose component comes later wins). Suppose some edge `a → b` had `a` true and `b` false. Then `comp[¬a] < comp[a]` and `comp[¬b] > comp[b]`. The edge gives `comp[a] ≤ comp[b]` and its mirror `¬b → ¬a` gives `comp[¬b] ≤ comp[¬a]`. Chain: `comp[¬a] < comp[a] ≤ comp[b] < comp[¬b] ≤ comp[¬a]`, a contradiction. So no implication leads from true to false; every clause `(a ∨ b)` holds, because if `a` were false, `¬a` would be true and the edge `¬a → b` would force `b` true. ∎

**Cost:** `2n` vertices and `2c` edges for `c` clauses, so `Θ(n + c)`. Modelling tricks: "`a` must be true" is the clause `(a ∨ a)`; "exactly one of `a`, `b`" is `(a ∨ b)` and `(¬a ∨ ¬b)`; "`a` implies `b`" is `(¬a ∨ b)`. Listing 5 and the mastery challenge implement it.

## See it

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5, 6, 7
0 -> 1
1 -> 2
2 -> 0
2 -> 3
3 -> 4
4 -> 3
1 -> 5
4 -> 6
5 -> 6
6 -> 7
7 -> 5
```

The running example.

```text
directed graph, nodes: 012, 34, 567
012 -> 34
012 -> 567
34 -> 567
```

Its condensation: always a DAG. Kosaraju numbers the components 0, 1, 2 in this topological order; Tarjan emits them as `{5, 6, 7}`, `{3, 4}`, `{0, 1, 2}` (reverse).

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5, 6, 7
1 -> 0
2 -> 1
0 -> 2
3 -> 2
4 -> 3
3 -> 4
5 -> 1
6 -> 4
6 -> 5
7 -> 6
5 -> 7
```

The reverse graph `Gᴿ` used by Kosaraju's second pass. Its SCCs are the same, but now `{0, 1, 2}` is a **sink**, so a search started there stays inside it.

## The code

### Listing 1: Brute force: reachable sets from every vertex, O(n(n + m))

```python
from collections import deque

def scc_brute(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):                  # one BFS per vertex
        seen = [False] * n
        seen[s] = True
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    queue.append(v)
        reach.append(seen)
    comps, done = [], [False] * n
    for u in range(n):
        if not done[u]:
            comp = [v for v in range(n) if reach[u][v] and reach[v][u]]   # u ~ v
            for v in comp:
                done[v] = True
            comps.append(comp)
    return comps

print(scc_brute(8, [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (1, 5), (4, 6), (5, 6), (6, 7), (7, 5)]))   # [[0, 1, 2], [3, 4], [5, 6, 7]]
```

- Lines 7–18: `reach[s][v]` is true iff `s ⇝ v`: `n` BFS runs, `O(n(n + m))` time and `n²` booleans.
- Lines 19–25: The class of `u` is every `v` with paths both ways. Because `∼` is an equivalence, each vertex lands in exactly one class.

### Listing 2: Kosaraju, iterative (components in topological order)

```python
def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp

print(kosaraju(8, [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (1, 5), (4, 6), (5, 6), (6, 7), (7, 5)]))   # (3, [0, 0, 0, 1, 1, 2, 2, 2])
print(kosaraju(3, [(0, 1), (1, 0), (0, 2)]))      # (2, [0, 0, 1])
```

- Lines 4–8: Build `G` and `Gᴿ` together in one pass over the edges.
- Lines 10–27: Pass 1 is the iterative DFS of [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md): a vertex is appended to `order` when its neighbour index runs out, which is exactly its finish time in the recursive version.
- Lines 29–41: Pass 2: the unassigned vertex with the largest finish time starts a plain search in `Gᴿ`. By the finish-time lemma, every edge of `Gᴿ` leaving its component leads to an already assigned component, so the search collects exactly one SCC.
- Lines 42–43: Ids increase in decreasing `f`: a topological order of the condensation.

### Listing 3: Tarjan, recursive (readable; fails beyond ~1,000 levels)

```python
def tarjan_recursive(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    index, low = [-1] * n, [0] * n
    on_stack, stack, comps = [False] * n, [], []
    counter = [0]

    def dfs(u):
        index[u] = low[u] = counter[0]
        counter[0] += 1
        stack.append(u)
        on_stack[u] = True
        for v in adj[u]:
            if index[v] == -1:                  # tree edge
                dfs(v)
                low[u] = min(low[u], low[v])
            elif on_stack[v]:                   # back or cross edge inside an open SCC
                low[u] = min(low[u], index[v])
        if low[u] == index[u]:                  # u is the first vertex of its SCC
            comp = []
            while True:
                v = stack.pop()
                on_stack[v] = False
                comp.append(v)
                if v == u:
                    break
            comps.append(comp)

    for u in range(n):
        if index[u] == -1:
            dfs(u)
    return comps

print(tarjan_recursive(8, [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (1, 5), (4, 6), (5, 6), (6, 7), (7, 5)]))   # [[5, 7, 6], [4, 3], [2, 1, 0]]
print(tarjan_recursive(3, [(0, 1), (0, 2), (2, 1)]))   # [[1], [2], [0]]
```

- Lines 9–13: Discovery: give `u` the next index, start its low-link at its own index, push it on the SCC stack.
- Lines 14–17: Tree edge: after the child finishes, anything the child's subtree reaches on the stack is reached from `u` too.
- Lines 18–19: An edge to a visited vertex counts only if it is still on the stack, i.e. its SCC is not complete. Edges into finished SCCs are ignored (the cross-edge counterexample).
- Lines 20–28: Root test: nothing in `u`'s subtree reaches an earlier open vertex, so `u` is its SCC's first vertex, and the vertices above it on the stack are exactly that SCC.
- Lines 35–36: Sinks come out first: reverse topological order of the condensation.

### Listing 4: Tarjan, iterative

```python
def tarjan(n, edges):
    """Iterative Tarjan. Returns the SCCs as lists, in REVERSE topological order
    (a component is listed before every component that has an edge into it)."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    index, low = [-1] * n, [0] * n
    on_stack, stack, comps, t = [False] * n, [], [], 0
    for s in range(n):
        if index[s] != -1:
            continue
        index[s] = low[s] = t
        t += 1
        stack.append(s)
        on_stack[s] = True
        work = [(s, 0)]
        while work:
            u, i = work[-1]
            if i < len(adj[u]):
                work[-1] = (u, i + 1)
                v = adj[u][i]
                if index[v] == -1:              # tree edge: descend
                    index[v] = low[v] = t
                    t += 1
                    stack.append(v)
                    on_stack[v] = True
                    work.append((v, 0))
                elif on_stack[v]:               # edge to an unfinished SCC
                    low[u] = min(low[u], index[v])
            else:
                work.pop()
                if work:                        # pass low up the tree edge
                    p = work[-1][0]
                    low[p] = min(low[p], low[u])
                if low[u] == index[u]:          # u is the root of its SCC
                    comp = []
                    while True:
                        v = stack.pop()
                        on_stack[v] = False
                        comp.append(v)
                        if v == u:
                            break
                    comps.append(comp)
    return comps

print(tarjan(8, [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (1, 5), (4, 6), (5, 6), (6, 7), (7, 5)]))   # [[5, 7, 6], [4, 3], [2, 1, 0]]
path = [(i, i + 1) for i in range(99_999)]
print(len(tarjan(100_000, path)))                # 100000
```

- Lines 7–16: Same state as the recursive version; `work` replaces the call stack, and each start vertex is discovered exactly as `dfs(s)` would.
- Lines 17–29: Advancing the top frame's neighbour index is the body of the recursive `for` loop: descend on a tree edge, or update `low[u]` from an on-stack vertex.
- Lines 30–34: The frame is exhausted: `u` finishes. Line 34 is the line that ran after `dfs(v)` returned in the recursive version, now done for the parent, which is the new top of `work`.
- Lines 35–43: Root test and pop, unchanged.
- Lines 47–48: A path of `10⁵` vertices: the recursive version would raise `RecursionError` at depth 1,000; this one returns `10⁵` singleton components.

### Listing 5: 2-SAT via Kosaraju [Advanced]

```python
def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp

def two_sat(n, clauses):
    """Variables 1..n. A literal is +k (x_k true) or -k (x_k false).
    clauses: list of (a, b) meaning (a or b). Returns a list of n booleans, or None."""
    def node(lit):                      # x_k -> 2(k-1), not x_k -> 2(k-1) + 1
        return 2 * (abs(lit) - 1) + (lit < 0)

    edges = []
    for a, b in clauses:
        edges.append((node(-a), node(b)))   # not a  implies  b
        edges.append((node(-b), node(a)))   # not b  implies  a
    _, comp = kosaraju(2 * n, edges)    # ids in topological order
    result = []
    for k in range(n):
        t, f = comp[2 * k], comp[2 * k + 1]
        if t == f:
            return None                 # x_k and not x_k in one SCC
        result.append(t > f)            # the later component is the true literal
    return result

print(two_sat(2, [(1, 2), (-1, 2), (-2, 1)]))    # [True, True]
print(two_sat(1, [(1, 1), (-1, -1)]))            # None
```

- Lines 48–49: Literal encoding: `xₖ` and `¬xₖ` are neighbours `2(k − 1)` and `2(k − 1) + 1`, so the negation of node `i` is `i ^ 1`.
- Lines 51–54: Each clause gives two implications, mirrors of each other.
- Lines 55–62: Contradiction test, then the assignment rule from the theorem: the literal whose component is later in topological order is set true.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| brute force (BFS from every vertex) | `Θ(n(n + m))` | `Θ(n(n + m))` | `Θ(n²)` | `n` full searches; the reachability table has `n²` entries. |
| Kosaraju | `Θ(n + m)` | `Θ(n + m)` | `Θ(n + m)` | Two searches, each visiting every vertex once and every edge once; plus the reverse graph. |
| Tarjan | `Θ(n + m)` | `Θ(n + m)` | `Θ(n)` beyond the graph | One DFS; each vertex is pushed and popped once on the SCC stack. |
| condensation + DAG DP | – | `Θ(n + m)` | `Θ(n + m)` | One pass over the edges to build component edges; DP over components in topological order. |
| 2-SAT with `c` clauses | – | `Θ(n + c)` | `Θ(n + c)` | `2n` literal vertices, `2c` implication edges, one SCC computation. |

**Theory against practice.** Both algorithms are linear; in Python they are close on a random graph (`n = 10⁵`, `m = 5 × 10⁵`: Kosaraju 1.24 s, Tarjan 1.07 s; Tarjan saves building the reverse graph and the second pass), while the brute force at `n = 2000`, `m = 10⁴` took 3.3 s against 0.012 s. The practical difference is depth: recursive versions fail at about 1,000 levels, so both are written iteratively here.

## Worked examples

### Kosaraju on the running example

Run listing 2 on the running example (neighbours in edge order: 0: [1]; 1: [2, 5]; 2: [0, 3]; 3: [4]; 4: [3, 6]; 5: [6]; 6: [7]; 7: [5]).

**Step 1.** Pass 1 from 0: 0 → 1 → 2; 2's neighbour 0 is seen, so go 2 → 3 → 4; 4's neighbour 3 is seen, go 4 → 6 → 7 → 5; 5's neighbour 6 is seen. Finishes: 5, 7, 6, 4, 3, 2; back at 1, neighbour 5 is seen: 1 finishes, then 0. `order = [5, 7, 6, 4, 3, 2, 1, 0]`.

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5, 6, 7
0 -> 1
1 -> 2
2 -> 0
2 -> 3
3 -> 4
4 -> 3
1 -> 5
4 -> 6
5 -> 6
6 -> 7
7 -> 5
```

**Step 2.** Pass 2 on `Gᴿ`, starting from the end of `order`. Start 0: in `Gᴿ`, 0 ← 2, so reach 2; 2 ← 1, reach 1; 1 ← 0 already. Component 0 = `{0, 1, 2}`.

**Step 3.** Next unassigned in decreasing finish: 3. In `Gᴿ` 3 ← 2 (assigned) and 3 ← 4: component 1 = `{3, 4}`. Then 6: 6 ← 4 (assigned), 6 ← 5, 5 ← 7, 7 ← 6: component 2 = `{5, 6, 7}`.

**Step 4.** Result `(3, [0, 0, 0, 1, 1, 2, 2, 2])`. The ids 0 → 1 → 2 follow the condensation's edges: a topological order.

```text
directed graph, nodes: 012, 34, 567
012 -> 34
012 -> 567
34 -> 567
```

**Takeaway:** The first pass only produces an order; the second pass, on the reverse graph, does the grouping.

### Tarjan's index and low values

Run listing 3 on the running example and record `index`, `low` and the stack at each root test.

**Step 1.** Discover 0, 1, 2 (indices 0, 1, 2). Edge 2 → 0: 0 is on the stack, `low[2] = 0`. Descend 2 → 3 → 4 (indices 3, 4). Edge 4 → 3 on the stack: `low[4] = 3`. Descend 4 → 6 → 7 → 5 (indices 5, 6, 7). Edge 5 → 6 on the stack: `low[5] = 5`.

**Step 2.** 5 finishes: `low[5] = 5 ≠ 7`, no pop; `low[7] = 5`. 7 finishes, `low[6] = 5`. 6 finishes with `low[6] = index[6] = 5`: pop 5, 7, 6, i.e. SCC `{5, 6, 7}`. Stack now 0, 1, 2, 3, 4.

**Step 3.** 4 finishes: `low[4] = min(3, low[6] = 5) = 3 ≠ 4`; 3 finishes with `low[3] = 3`: pop 4, 3. Back at 2: `low[2] = min(0, 3) = 0`.

**Step 4.** 2 finishes (low 0 ≠ 2). At 1, the edge 1 → 5 goes to a vertex **off** the stack: ignored. 1 finishes with low 0; 0 finishes with `low[0] = 0`: pop 2, 1, 0. Output `[[5, 7, 6], [4, 3], [2, 1, 0]]`, sinks first.

**Takeaway:** A low value smaller than the index means "my subtree reaches back to an open component started earlier"; equal means "I started this component".

### Minimum starting vertices via source components

Edges `0 → 1`, `1 → 0`, `2 → 1`, `3 → 4`, `4 → 3`, `4 → 5`, `6` isolated. What is the fewest vertices from which every vertex is reachable?

**Step 1.** SCCs: `{0, 1}`, `{2}`, `{3, 4}`, `{5}`, `{6}`.

**Step 2.** Condensation edges: `{2} → {0, 1}` and `{3, 4} → {5}`. In-degree 0: `{2}`, `{3, 4}`, `{6}`.

**Step 3.** Each source needs a start inside it (no edge enters it from outside), and those three starts reach everything: from 2 reach 1 and 0; from 3 reach 4 and 5; 6 itself. Answer **3**, e.g. `{2, 3, 6}`.

**Step 4.** Note `{0, 1}` has a cycle but is not a source; picking 0 would waste a start. Counting vertices with in-degree 0 in `G` (the DAG rule) gives `{2, 6}`: wrong, because `{3, 4}` has in-degree 1 inside its own cycle.

**Takeaway:** On a cyclic graph, "in-degree 0" must be asked of the condensation, not of the vertices.

### 2-SAT: build the graph, read off an assignment

Clauses `(x₁ ∨ x₂)`, `(¬x₁ ∨ x₂)`, `(¬x₂ ∨ x₁)`. Satisfiable? Find an assignment with the theorem's rule.

**Step 1.** Implications: from `(x₁ ∨ x₂)`: `¬x₁ → x₂`, `¬x₂ → x₁`. From `(¬x₁ ∨ x₂)`: `x₁ → x₂`, `¬x₂ → ¬x₁`. From `(¬x₂ ∨ x₁)`: `x₂ → x₁`, `¬x₁ → ¬x₂`.

**Step 2.** SCCs: `x₁ ↔ x₂` form one component `{x₁, x₂}`; `¬x₁ ↔ ¬x₂` another `{¬x₁, ¬x₂}`. No variable shares a component with its negation: **satisfiable**.

**Step 3.** The condensation has the edge `{¬x₁, ¬x₂} → {x₁, x₂}` (e.g. `¬x₁ → x₂`), so in topological order `{¬x₁, ¬x₂}` comes first. The later component is true: `x₁ = x₂ =` True. Check: all three clauses hold.

**Step 4.** Add the clause `(¬x₁ ∨ ¬x₂)`: now `x₁ → ¬x₂` and `x₂ → ¬x₁` join both components into one SCC containing `x₁` and `¬x₁`: **unsatisfiable**, and indeed `x₁ = x₂` is forced by clauses 2–3 while clauses 1 and 4 forbid both values.

**Takeaway:** Two-literal clauses are implications; contradictions are cycles through a literal and its negation.

## Mistakes and edge cases

### Running Kosaraju's second pass on G, or in increasing finish order

On `0 ↔ 1`, `0 → 2` both variants return one component `{0, 1, 2}`. The second pass needs the reverse graph **and** decreasing finish order: then each search starts in a component that is a sink of what remains in `Gᴿ`.

### Lowering low-links through edges into finished components

Without the on-stack test, the cross edge `2 → 1` in `0 → 1`, `0 → 2`, `2 → 1` merges 0 and 2. Always check `on_stack[v]`, not just "visited".

### Recursive DFS on large inputs

Recursive Tarjan raised `RecursionError` on a 1,000-vertex path (990 worked). Use listing 2 or 4 for anything that might be deep.

### "Connected ignoring directions means strongly connected"

The running example is weakly connected with three SCCs. Union-find and undirected BFS compute weak components; SCCs need direction-aware searches.

### "The smallest finish time is in a sink component"

Only the **largest** finish time has a guaranteed position (a source component). In `0 ↔ 1`, `0 → 2` the smallest finish time is vertex 1, in the source `{0, 1}`.

### Self-loops, isolated vertices, parallel edges

- Every vertex is in some SCC: isolated vertices are singleton components, so the count includes them.
- A self-loop does not change components, but a singleton with a self-loop **does** lie on a cycle; check self-loops separately when cycles matter (practice problem 5).
- Parallel edges are harmless for components; when building the condensation, deduplicate component edges if you count them.

### Computing SCCs when the graph is already a DAG, or not explaining why

If the input is promised to be acyclic, every SCC is a single vertex: use topological sort directly. When it is cyclic, say the reduction: "contract SCCs; the condensation is a DAG; solve on the DAG". Then state `Θ(n + m)` and mention the iterative implementation because of Python's recursion limit.

## Summary

- **SCC:** a class of `u ∼ v` (`u ⇝ v` and `v ⇝ u`), an equivalence. Every vertex is in exactly one; brute force is a search per vertex, `O(n(n + m))`.
- **Condensation** (one vertex per SCC) is always a **DAG**: a cycle of components would merge them. Contract, then use topological order and DAG DP.
- **Finish-time lemma:** an edge `C → C′` implies `f(C) > f(C′)` (`f` = largest finish in the component). The largest finish lies in a source component; the smallest finish proves nothing.
- **Kosaraju:** DFS on `G` for finish order; then searches on `Gᴿ` in **decreasing** finish order, each giving one SCC. Ids come out in topological order. `Θ(n + m)`.
- **Tarjan:** one DFS, `index`, `low`, a stack; update low from tree children (`low[v]`) and on-stack vertices (`index[v]`), **ignore** off-stack ones; `low[u] == index[u]` ⇒ pop an SCC. Emits sinks first. `Θ(n + m)`.
- **Iterative:** recursion fails near depth 1,000 (990 worked, 1,000 failed); use a stack of `(vertex, next index)` and do the post-call work when a frame is exhausted.
- **Uses:** strongly connected check (search from one vertex in `G` and `Gᴿ`), minimum starting set = number of source components, collecting values on walks, reaching cycles.
- **2-SAT** [Advanced]: `(a ∨ b)` ⇒ edges `¬a → b`, `¬b → a`; unsatisfiable iff `x ∼ ¬x`; otherwise `x` = true iff its component is later in topological order.

### Templates

#### Kosaraju (iterative)

```python
def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp
```

#### Tarjan (recursive core; use the iterative form for deep graphs)

```python
def dfs(u):
    index[u] = low[u] = counter[0]
    counter[0] += 1
    stack.append(u)
    on_stack[u] = True
    for v in adj[u]:
        if index[v] == -1:
            dfs(v)
            low[u] = min(low[u], low[v])
        elif on_stack[v]:
            low[u] = min(low[u], index[v])
    if low[u] == index[u]:
        comp = []
        while True:
            v = stack.pop()
            on_stack[v] = False
            comp.append(v)
            if v == u:
                break
        comps.append(comp)
```

## Practice problems

### Is the graph strongly connected?

- Level: beginner
- Patterns: Graph DFS, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/scc/#pr-scc-is-strongly-connected

Given `n` vertices `0 … n − 1` and directed `edges`, return whether every vertex can reach every other vertex.

#### Examples

```text
n = 3, edges = [(0, 1), (1, 2), (2, 0)]
=> True

n = 3, edges = [(0, 1), (1, 2)]
=> False
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`

#### Hints

1. Strongly connected means one SCC. Do you need all SCCs to answer?
2. Everything must be reachable from 0, and 0 must be reachable from everything.
3. "Everything reaches 0" in `G` is "0 reaches everything" in the reverse graph.

#### Brute force

Search from every vertex and check each one reaches all `n`.

```python
def is_strongly_connected(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if len(seen) < n:
            return False
    return True
```

Time: `O(n(n + m))`. Space: `O(n + m)`.

#### Optimized solution

Two searches from vertex 0: one in `G`, one in `Gᴿ`.

```python
def is_strongly_connected(n, edges):
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)

    def reaches_all(g):
        seen, stack = [False] * n, [0]
        seen[0] = True
        count = 1
        while stack:
            u = stack.pop()
            for v in g[u]:
                if not seen[v]:
                    seen[v] = True
                    count += 1
                    stack.append(v)
        return count == n

    return reaches_all(adj) and reaches_all(radj)
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

If `0 ⇝ v` and `v ⇝ 0` for every `v`, then any `u, v` satisfy `u ⇝ 0 ⇝ v`: strongly connected. Conversely strong connectivity gives both. A path `v ⇝ 0` in `G` is a path `0 ⇝ v` in `Gᴿ`, so the second search checks "everything reaches 0".

### Count the SCCs and the size of the largest

- Level: easy
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/scc/#pr-scc-count-and-largest

Return `(count, largest)`: the number of strongly connected components of a directed graph on `0 … n − 1` and the number of vertices in the biggest one.

#### Examples

```text
n = 8, edges = [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (1, 5), (4, 6), (5, 6), (6, 7), (7, 5)]
=> (3, 3)

n = 4, edges = [(0, 1), (1, 2), (2, 3)]
=> (4, 1)
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`

#### Hints

1. Compute every vertex's component id.
2. Kosaraju returns ids directly; count how often each appears.

#### Brute force

Reachability sets from every vertex; group mutually reachable vertices.

```python
def scc_stats(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        reach.append(seen)
    done, sizes = set(), []
    for u in range(n):
        if u not in done:
            comp = {v for v in reach[u] if u in reach[v]}
            done |= comp
            sizes.append(len(comp))
    return len(sizes), max(sizes)
```

Time: `O(n(n + m))`. Space: `O(n²)`.

#### Optimized solution

Kosaraju (listing 2), then count component sizes.

```python
def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp

def scc_stats(n, edges):
    count, comp = kosaraju(n, edges)
    sizes = [0] * count
    for c in comp:
        sizes[c] += 1
    return count, max(sizes)
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

Kosaraju assigns every vertex to exactly one SCC (proof in section D); counting ids gives the sizes. The brute force uses the definition directly: the component of `u` is `{v : u ⇝ v ∧ v ⇝ u}`.

### Fewest starting vertices to reach everything

- Level: medium
- Patterns: Graph DFS, Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/scc/#pr-scc-min-start-vertices

A directed graph on `0 … n − 1` may have cycles. Return the minimum number of starting vertices such that every vertex is reachable from at least one of them.

#### Examples

```text
n = 7, edges = [(0, 1), (1, 0), (2, 1), (3, 4), (4, 3), (4, 5)]
=> 3

n = 3, edges = [(0, 1), (1, 2), (2, 0)]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`

#### Hints

1. On a DAG the answer is the number of vertices with in-degree 0. Why does that fail with cycles?
2. Contract the SCCs. Which components can no start outside them reach?
3. Count condensation vertices with in-degree 0.

#### Brute force

Try sets of size 1, 2, …; return the first size whose combined reachable set is everything.

```python
from itertools import combinations

def min_start_vertices(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        reach.append(seen)
    for k in range(1, n + 1):
        for starts in combinations(range(n), k):
            if len(set().union(*(reach[s] for s in starts))) == n:
                return k
```

Time: `O(2ⁿ · n²)`, exponential. Space: `O(n²)`.

#### Optimized solution

Kosaraju; mark components that receive an edge from another component; count the unmarked.

```python
def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp

def min_start_vertices(n, edges):
    count, comp = kosaraju(n, edges)
    has_incoming = [False] * count
    for u, v in edges:
        if comp[u] != comp[v]:
            has_incoming[comp[v]] = True
    return has_incoming.count(False)
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

**At least.** A source component `C` of the condensation receives no edge from outside, so no vertex outside `C` reaches it: every source needs a start inside it, and different sources need different starts. **At most.** Pick one vertex in each source. Any component `D` is reachable from a source: walk backwards along condensation edges from `D`; the DAG has no cycle, so the walk ends at a component with in-degree 0. Within each component every vertex is reachable, so all vertices are covered. Hence the answer is the number of source components.

### Most coins on a walk with revisits

- Level: hard
- Patterns: Graph DFS, Topological sort, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/scc/#pr-scc-max-coins

Each vertex `v` of a directed graph holds `coins[v] ≥ 0`. You start at `s` and may walk along edges as long as you like, revisiting vertices; each vertex's coins are collected the first time you are there. Return the maximum number of coins you can collect.

#### Examples

```text
coins = [1, 2, 3, 4], edges = [(0, 1), (1, 0), (1, 2), (0, 3)], s = 0
=> 7

coins = [5, 1, 1], edges = [(1, 0), (2, 0)], s = 1
=> 6
```

- Visit 0 and 1 (3 coins), then go to 3 (4): 7. Going to 2 instead gives 6.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`
- `0 ≤ coins[v] ≤ 10⁴`

#### Hints

1. Inside one SCC you can visit every vertex and come back. What does that say about its coins?
2. Contract SCCs, giving each component the sum of its coins. The walk becomes a path in a DAG.
3. Longest path (by node weight) from the start component: DP in reverse topological order.

#### Brute force

Search over states (vertex, set of visited vertices); the best total over all reachable states.

```python
def max_coins(coins, edges, s):
    n = len(coins)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    start = (s, 1 << s)
    seen, stack, best = {start}, [start], 0
    while stack:
        u, mask = stack.pop()
        best = max(best, sum(coins[i] for i in range(n) if mask >> i & 1))
        for v in adj[u]:
            state = (v, mask | 1 << v)
            if state not in seen:
                seen.add(state)
                stack.append(state)
    return best
```

Time: `O(2ⁿ · n · (n + m))`, exponential. Space: `O(2ⁿ · n)`.

#### Optimized solution

Kosaraju (ids in topological order), component coin sums, then DP from the last component back to the first.

```python
def kosaraju(n, edges):
    """Returns (count, comp): comp[v] = component id, ids in topological order
    of the condensation (an edge between components goes from smaller to larger id)."""
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)               # the reverse graph

    # Pass 1: DFS on G, record vertices in order of FINISH (iterative).
    seen, order = [False] * n, []
    for s in range(n):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, 0)]                # (vertex, index of next neighbour)
        while stack:
            u, i = stack[-1]
            if i < len(adj[u]):
                stack[-1] = (u, i + 1)
                v = adj[u][i]
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)         # u finishes

    # Pass 2: DFS on the REVERSE graph, in DECREASING finish order.
    comp, count = [-1] * n, 0
    for s in reversed(order):
        if comp[s] != -1:
            continue
        comp[s] = count
        stack = [s]
        while stack:
            u = stack.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = count
                    stack.append(v)
        count += 1
    return count, comp

def max_coins(coins, edges, s):
    n = len(coins)
    count, comp = kosaraju(n, edges)
    value = [0] * count
    for v in range(n):
        value[comp[v]] += coins[v]
    out = [set() for _ in range(count)]
    for u, v in edges:
        if comp[u] != comp[v]:
            out[comp[u]].add(comp[v])
    best = [0] * count
    for c in range(count - 1, -1, -1):        # reverse topological order
        best[c] = value[c] + max((best[d] for d in out[c]), default=0)
    return best[comp[s]]
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

**Within a component**, any walk that enters it can visit every vertex and leave from any vertex of it (strong connectivity), so entering a component means collecting all of its coins, and coins are non-negative so doing so never hurts. **Between components** a walk follows condensation edges and can never return (the condensation is a DAG). So the answer is the heaviest path, by component value, starting at `comp[s]`. Kosaraju's ids are a topological order (every condensation edge goes from a smaller id to a larger), so processing ids from largest to smallest computes `best[d]` before every `best[c]` that uses it: `best[c] = value[c] + max over successors`.

### Find eventual safe states

- Level: interview
- Patterns: Graph DFS, Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/scc/#pr-scc-eventual-safe

`graph[i]` lists the vertices `i` has edges to. A vertex is **terminal** if it has no outgoing edges, and **safe** if every path starting from it ends at a terminal vertex (equivalently, no path from it reaches a cycle). Return the safe vertices in increasing order.

#### Examples

```text
graph = [[1, 2], [2, 3], [5], [0], [5], [], []]
=> [2, 4, 5, 6]

graph = [[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []]
=> [4]
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `0 ≤ m ≤ 4 × 10⁴`
- self-loops allowed

#### Hints

1. A vertex is unsafe exactly when it can reach a cycle. Where do cycles live?
2. A cycle lies inside one SCC: a component of size `≥ 2`, or a single vertex with a self-loop.
3. Tarjan emits components sinks first, so "can reach a bad component" can be decided as each component is emitted.

#### Brute force

For each vertex, collect everything it reaches and test that induced subgraph for a cycle with Kahn's algorithm.

```python
def eventual_safe_nodes(graph):
    n = len(graph)
    safe = []
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            u = stack.pop()
            for v in graph[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        indeg = {u: 0 for u in seen}
        for u in seen:
            for v in graph[u]:
                indeg[v] += 1
        queue = [u for u in seen if indeg[u] == 0]
        removed = 0
        while queue:
            u = queue.pop()
            removed += 1
            for v in graph[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    queue.append(v)
        if removed == len(seen):        # the reachable part is acyclic
            safe.append(s)
    return safe
```

Time: `O(n(n + m))`. Space: `O(n + m)`.

#### Optimized solution

Iterative Tarjan; when a component is emitted, it is bad if it is cyclic or has an edge to a bad component (all its successors were emitted earlier).

```python
def tarjan(n, edges):
    """Iterative Tarjan. Returns the SCCs as lists, in REVERSE topological order
    (a component is listed before every component that has an edge into it)."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    index, low = [-1] * n, [0] * n
    on_stack, stack, comps, t = [False] * n, [], [], 0
    for s in range(n):
        if index[s] != -1:
            continue
        index[s] = low[s] = t
        t += 1
        stack.append(s)
        on_stack[s] = True
        work = [(s, 0)]
        while work:
            u, i = work[-1]
            if i < len(adj[u]):
                work[-1] = (u, i + 1)
                v = adj[u][i]
                if index[v] == -1:              # tree edge: descend
                    index[v] = low[v] = t
                    t += 1
                    stack.append(v)
                    on_stack[v] = True
                    work.append((v, 0))
                elif on_stack[v]:               # edge to an unfinished SCC
                    low[u] = min(low[u], index[v])
            else:
                work.pop()
                if work:                        # pass low up the tree edge
                    p = work[-1][0]
                    low[p] = min(low[p], low[u])
                if low[u] == index[u]:          # u is the root of its SCC
                    comp = []
                    while True:
                        v = stack.pop()
                        on_stack[v] = False
                        comp.append(v)
                        if v == u:
                            break
                    comps.append(comp)
    return comps

def eventual_safe_nodes(graph):
    n = len(graph)
    edges = [(u, v) for u in range(n) for v in graph[u]]
    comps = tarjan(n, edges)                    # sinks first
    comp_of = [0] * n
    for c, members in enumerate(comps):
        for v in members:
            comp_of[v] = c
    bad = [False] * len(comps)
    for c, members in enumerate(comps):
        cyclic = len(members) > 1 or members[0] in graph[members[0]]
        reaches_bad = any(bad[comp_of[v]] for u in members for v in graph[u] if comp_of[v] != c)
        bad[c] = cyclic or reaches_bad
    return [v for v in range(n) if not bad[comp_of[v]]]
```

Time: `Θ(n + m)`. Space: `Θ(n + m)`.

#### Why it works

Every path from a vertex is finite and ends at a terminal vertex unless it can be extended forever, which in a finite graph means it reaches a cycle. Every cycle lies inside one SCC, and an SCC contains a cycle iff it has at least two vertices or a self-loop. So `v` is unsafe iff `comp(v)` is cyclic or reaches a cyclic component. Tarjan lists every component after all components it has edges to (reverse topological order), so `bad` of every successor is final when a component is processed. The usual interview alternative, Kahn's algorithm on the reverse graph (repeatedly remove vertices whose out-edges all lead to removed vertices), is also linear; this version shows the condensation view.

Next chapter: [Bridges and Articulation Points](https://sanoy24.github.io/dsa-academy-site/bridges-articulation/index.md)
