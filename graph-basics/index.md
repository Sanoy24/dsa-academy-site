---
title: "Graphs: Vocabulary and Representations"
description: "Graph vocabulary, adjacency list vs adjacency matrix vs edge list, building graphs from input, and implicit graphs. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/graph-basics/
chapter: 50
part: "Graphs"
label: Essential
prerequisites: ["hash-tables","linked-lists"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Graphs: Vocabulary and Representations

Directed or undirected, weighted or not: adjacency lists versus matrices.

Chapter 50 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Use graph vocabulary precisely: vertex, edge, directed, undirected, weighted, simple graph, degree (in and out), path, cycle, connected component, DAG, tree; and bound the number of edges of a simple graph.
- State and prove the **degree-sum lemma** (`Σ deg(v) = 2m`) and use it to count work: scanning every adjacency list costs `Θ(n + m)`.
- Represent a graph as an **edge list**, an **adjacency matrix** or an **adjacency list**, and choose between them from the space and the cost of the operations you need (edge test, neighbours, all edges).
- Build a graph from typical input correctly: both directions for undirected edges, 0- or 1-based ids, string labels mapped to ids, isolated vertices, duplicate edges and self-loops.
- Recognise **implicit graphs** (grids, puzzle states, functional graphs) and generate neighbours on demand instead of building the graph.
- Write and prove one minimal traversal, **reachability** with a stack and a seen set, in `O(n + m)`, and use it to test connectivity and count components.

**Builds on:**

- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): You need dicts and sets with `O(1)` average lookup: mapping labels to ids, the `seen` set of a traversal, `dict` of sets for constant-time edge tests, and objects used as dictionary keys by identity (clone graph).
- [Linked Lists: Singly and Doubly](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md): You need the idea of nodes holding references to other nodes: a graph made of `Node` objects is a linked structure in which a node may have many outgoing references and the references may form cycles. The classic adjacency list is literally one linked list of neighbours per vertex.

## Introduction

Draw the cities of a country as dots and the direct train lines between them as lines. Ask "can I get from A to B?", "what is the fewest number of changes?", "which line, if closed, would cut the network in two?". None of these questions cares where the dots are drawn or how long the lines look: only **which pairs are connected**. That abstraction, a set of things plus a set of connections between pairs of them, is a **graph**. Social networks (people, friendships), the web (pages, links), course prerequisites (courses, "must come before"), a maze (cells, open walls) and the moves of a puzzle (positions, legal moves) are all graphs.

Part IV of the course is about algorithms on graphs: search, shortest paths, spanning trees, ordering. They all start with the same two decisions, which are this chapter: **what are the vertices and edges** of the problem, and **how is the graph stored**. The second decision is not cosmetic. For 10,000 vertices and 50,000 edges, a Python adjacency matrix took **764 MiB** and **17.2 s** just to list every edge; adjacency lists took about 1.6 MiB and **0.038 s**.

**Predict:** A simple undirected graph has 5 vertices and an edge between **every** pair of them. How many edges does it have?

**Answer:** 10. **10** `= C(5, 2) = 5 · 4 / 2`: each of the 5 vertices has 4 neighbours, `5 · 4 = 20` counts every edge twice (once from each end). That "counted twice" is the degree-sum lemma of section D.

## Vocabulary: vertices, edges and the words built on them

A **graph** `G = (V, E)` is a set `V` of **vertices** (also called nodes) and a set `E` of **edges**, each joining two vertices. We write `n = |V|` and `m = |E|`; complexity in graph algorithms is always stated in both, because they vary independently. In an **undirected** graph an edge `{u, v}` has no direction (friendship). In a **directed** graph (digraph) an edge `(u, v)`, drawn `u → v`, goes **from** `u` **to** `v` (a link, a prerequisite). A **weighted** graph attaches a number to each edge (distance, cost, capacity).

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 1
0 -- 2
1 -- 2
1 -- 3
4 -- 5
```

The running undirected example: `n = 6`, `m = 5`, edges 0–1, 0–2, 1–2, 1–3, 4–5. Vertex 1 has degree 3; 0, 1, 2 form a cycle; there are two connected components, `{0, 1, 2, 3}` and `{4, 5}`.

The words every later chapter uses. A **walk** may repeat vertices; a **path** in this course is simple unless stated otherwise.

| term | meaning | in the example |
| --- | --- | --- |
| adjacent / neighbours | `u` and `v` are joined by an edge | the neighbours of 1 are 0, 2, 3 |
| degree `deg(v)` | number of edges at `v` (directed: **in-degree** and **out-degree**) | `deg(1) = 3`, `deg(3) = 1` |
| simple graph | no **self-loops** (`v`–`v`) and no **parallel** edges (two edges between the same pair) | yes |
| path | a sequence of vertices, each adjacent to the next; **simple** if no vertex repeats; its length is the number of edges | 3, 1, 0, 2 (length 3) |
| cycle | a path of length ≥ 1 that returns to its start, with no other repetition (undirected: length ≥ 3) | 0, 1, 2, 0 |
| connected | every two vertices are joined by a path | no: 3 and 4 are not |
| connected component | a maximal set of vertices that are pairwise connected | `{0, 1, 2, 3}`, `{4, 5}` |
| DAG | a directed graph with no directed cycle | (a prerequisite graph) |
| tree | a connected undirected graph with no cycle | `{4, 5}` alone is a tree |

**How many edges can there be?** A simple undirected graph has at most one edge per unordered pair: `m ≤ C(n, 2) = n(n − 1)/2`. A simple directed graph has at most one per ordered pair: `m ≤ n(n − 1)`. So `m = O(n²)` always, and `log m = O(log n)`. A graph is called **dense** when `m` is close to `n²` and **sparse** when `m` is closer to `n`; road networks, social networks and grids are sparse (a grid cell has at most 4 neighbours, so `m ≤ 2n`).

**Trees as graphs.** [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md) defined a tree by its root and children. As a graph, a tree is connected and acyclic, and on `n` vertices it has exactly `n − 1` edges (the mastery challenge proves that any two of "connected", "acyclic", "`n − 1` edges" imply the third). Rooting it at a vertex recovers the parent/child view. A collection of trees is a **forest**.

## The degree-sum lemma

> **Handshake lemma: Σ deg(v) = 2m**
>
> In an undirected graph, count the pairs (vertex, edge at that vertex) in two ways. Grouped by vertex, there are `deg(v)` pairs for each `v`: `Σ deg(v)` in total. Grouped by edge, every edge has exactly two ends: `2m` in total. So `Σ deg(v) = 2m`. ∎ (A self-loop, if allowed, counts 2 towards its vertex's degree, and the identity still holds.) **Directed version:** every edge has one tail and one head, so `Σ outdeg(v) = Σ indeg(v) = m`.

- **Corollary:** the number of vertices of **odd** degree is even. (`Σ deg` is even, and the even degrees contribute an even amount, so the odd ones must come in pairs.) In the example the odd-degree vertices are 1, 3, 4, 5: four of them.
- **A sanity check on input:** the lengths of the adjacency lists of an undirected graph must add up to `2m`. If they add up to `m`, one direction was forgotten.
- **The cost of a traversal:** an algorithm that looks at each vertex once and scans each adjacency list once does `Σ (1 + deg(v)) = n + 2m` steps: `Θ(n + m)`. This one-line argument bounds BFS, DFS, topological sort and many more.

**Average degree** is `2m/n`. A graph with `n = 10⁴` and `m = 5 × 10⁴` has average degree 10 (the measured maximum in a random one was 24), while a matrix row for it has `10⁴` entries, almost all zero. That gap is why the representation matters.

## Three representations and their trade-offs

Vertices are usually numbered `0 … n − 1` (section D shows how to get there from labels). Then there are three standard ways to store the edges, shown here for the undirected example:

- **Edge list:** the edges themselves, `[(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)]`. This is how input usually arrives. Space `Θ(m)`. Finding the neighbours of a vertex means scanning all `m` edges.
- **Adjacency matrix:** an `n × n` table with `A[u][v] = 1` when `u`–`v` is an edge (symmetric for undirected graphs; a weight instead of 1 for weighted graphs). Space `Θ(n²)` whatever `m` is. Edge test `O(1)`, but listing the neighbours of `u` scans a whole row: `Θ(n)`.
- **Adjacency list:** for each vertex, the list of its neighbours: `adj[1] == [0, 2, 3]` (listing 1). Space `Θ(n + m)`. Neighbours of `u` in `Θ(deg(u))`; an edge test scans the list, `O(deg(u))`, unless the lists are **sets** (`adj[u]` a `set`: `O(1)` average). Weighted graphs store pairs `(v, w)`.

```text
· 0 1 2 3 4 5
0 0 1 1 0 0 0
1 1 0 1 1 0 0
2 1 1 0 0 0 0
3 0 1 0 0 0 0
4 0 0 0 0 0 1
5 0 0 0 0 1 0
highlighted (row, column): (2, 1) (2, 3) (2, 4)
```

The adjacency matrix of the example, with row and column labels. Row 1 (highlighted ones) lists the neighbours 0, 2, 3; the row sums are the degrees; the matrix is symmetric because the graph is undirected. 26 of the 36 entries are 0.

Traversals need "neighbours of `u`" for every `u`, which costs `Θ(n + m)` with lists and `Θ(n²)` with a matrix: the deciding row for most algorithms in Part IV.

| operation | edge list | adjacency matrix | adjacency list | list of sets |
| --- | --- | --- | --- | --- |
| space | `Θ(m)` | `Θ(n²)` | `Θ(n + m)` | `Θ(n + m)`, larger constant |
| is `u`–`v` an edge? | `O(m)` | `O(1)` | `O(deg(u))` | `O(1)` average |
| neighbours of `u` | `O(m)` | `Θ(n)` | `Θ(deg(u))` | `Θ(deg(u))` |
| visit every edge | `Θ(m)` | `Θ(n²)` | `Θ(n + m)` | `Θ(n + m)` |
| add an edge | `O(1)` | `O(1)` | `O(1)` amortized | `O(1)` average |
| remove an edge | `O(m)` | `O(1)` | `O(deg(u) + deg(v))` | `O(1)` average |

CPython measurements (the integers themselves are shared and not counted). The matrix is `n² = 10⁸` references, 8 bytes each. The edge-test times are close because average degree is only 10; with high-degree vertices the plain list gets slow.

| measured (`n = 10⁴`, `m = 5 × 10⁴`) | adjacency lists | list of sets | matrix (lists of bools) |
| --- | --- | --- | --- |
| memory | 1.6 MiB | 7.0 MiB | 764 MiB (95 MiB as one `bytearray`) |
| visit every edge | 0.038 s | similar | 17.2 s |
| `10⁵` random edge tests | 0.10 s | 0.052 s | 0.069 s |

**Choosing.** Use **adjacency lists** by default: almost every interview graph is sparse and almost every algorithm iterates neighbours. Use **sets** when you also need fast edge tests or removals (practice problem 3). Use a **matrix** when the graph is dense, `n` is small (a few thousand at most), or the algorithm is naturally a table (Floyd–Warshall, matrix powers). Keep the **edge list** when the algorithm processes edges in some order and never asks for neighbours (Kruskal sorts the edges; Bellman–Ford relaxes all of them). Historically the "list" was a linked list of neighbour nodes per vertex, which is where the name comes from; Python lists (dynamic arrays) do the same job with better memory locality.

## Building a graph from input without the classic bugs

Listing 1 is the standard builder. Each line of it prevents a bug that shows up in real submissions:

1. **Undirected means both directions.** Add `v` to `adj[u]` **and** `u` to `adj[v]`. Forgetting one makes vertices unreachable "from the other side"; the degree sum then comes out as `m` instead of `2m`.
2. **Create every vertex, including isolated ones.** `adj = [[] for _ in range(n)]`, not a dict filled only from the edges: a vertex with no edges must still exist, or "count the components" misses it.
3. **Mind the numbering.** Input is often 1-based. Either subtract 1 when reading, or allocate `n + 1` lists and ignore index 0; mixing the two produces an off-by-one that only fails on the vertex numbered `n`.
4. **Labels become ids through a dict.** For vertices named by strings (`"JFK"`, `"alice"`), assign `ids[label] = len(ids)` on first sight, then build lists over `0 … n − 1` (listing 4). Or use `defaultdict(list)` keyed by the labels directly, accepting that isolated vertices must be added explicitly.
5. **Decide on duplicates and self-loops.** A repeated edge appears twice in the lists (degree counts it twice); a self-loop `v`–`v` puts `v` in its own list. Many problems promise a simple graph; if not, deduplicate with sets or handle them on purpose.

> **`[[]] * n` and `defaultdict` surprises**
>
> `adj = [[]] * n` makes `n` references to **one** list, so every edge is added to "every" vertex ([Memory and References](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md) shows the same aliasing with grids). With `defaultdict(list)`, merely **reading** `adj[x]` for a missing key inserts it, so iterating over `adj` while looking up neighbours can raise "dictionary changed size during iteration". Use `adj.get(x, ())` for reads.

## Implicit graphs: when the graph is never stored

Many problems never say "graph". The vertices are **states** and the edges are **moves**, and the neighbours of a state can be computed from the state itself. Then you do not build adjacency lists at all; you write a function `neighbours(state)` and let the algorithm call it.

- **Grids.** Each cell is a vertex; its neighbours are the up to 4 adjacent cells that are in bounds and passable ([Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md), listing 5). An `R × C` grid has `n = RC` vertices and `R(C − 1) + C(R − 1)` edges if all cells are open, fewer than `2n`: sparse. Grid problems are graph problems with free neighbour lists.
- **Puzzle states.** In Open the Lock ([Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md)) a state is a 4-digit string and a move turns one wheel by ±1: `10⁴` vertices, each of degree 8, so `m = 8 · 10⁴ / 2 = 4 × 10⁴` edges by the degree sum. Word ladders (words differing in one letter), sliding puzzles and "minimum moves" questions are the same.
- **Functional graphs.** `x → f(x)` gives every vertex out-degree exactly 1 ([Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md)): each component is a cycle with trees hanging into it.
- **Object graphs.** Nodes with references (`node.neighbors`) are graphs stored as linked structures; clone graph (practice problem 5) copies one.

**Why implicit matters for cost.** The cost of a traversal is still `O(n + m)`, but now `n` is the number of **reachable** states, which can be far smaller than all conceivable states, or astronomically larger. Before searching a state graph, estimate how many states there are; that estimate decides whether plain search is feasible.

## A minimal traversal: everything reachable from s

The most basic graph question is **reachability**: which vertices can be reached from `s` by following edges? Keep a **seen** set and a **stack** of vertices whose neighbours have not been scanned yet. Start with `s` in both. Repeatedly pop a vertex and, for each neighbour not yet seen, mark it seen and push it (listing 6). When the stack is empty, `seen` is the answer. Whether the to-do collection is a stack, a queue or anything else does not change **which** vertices are found, only the **order**; that order is what [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) and [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) are about.

> **Correctness and O(n + m)**
>
> **Only reachable vertices are seen:** `s` is reachable, and a vertex is added only as a neighbour of a seen vertex, so by induction there is a path to it. **Every reachable vertex is seen:** suppose `v` is reachable but never seen, and take a path `s = x₀, x₁, …, xₖ = v`. Let `xᵢ` be the first vertex on it that is never seen (`i ≥ 1`). Then `xᵢ₋₁` was seen, hence pushed, hence popped, and when its neighbours were scanned `xᵢ` was added if not already seen. Contradiction. ∎
>
> **Cost:** a vertex is pushed only when it is first marked seen, so at most once, and popped at most once. Scanning the list of `u` costs `deg(u)` (out-degree, if directed). Total `O(n + Σ deg) = O(n + m)` by the degree-sum lemma; space `O(n)` for `seen` and the stack. With a matrix, each pop scans a row of `n`: `O(n²)`.

> **Mark when you push, not when you pop**
>
> If `seen` is updated only when a vertex is popped, a vertex can be pushed once for every edge into it before it is processed. The results are still correct, but the stack can hold `Θ(m)` entries instead of `O(n)`, and in a dense graph that is `Θ(n²)` memory. Marking at push time keeps each vertex on the stack at most once.

**Two uses at once.** A graph is connected exactly when reachability from any one vertex finds all `n`. And the number of **connected components** is the number of times you must start a new search from a still-unseen vertex: listing 6 counts them in `O(n + m)` total, because each vertex and each list is still handled once across all searches.

```text
directed graph, nodes: 0, 1, 2, 3, 4
0 -> 1
0 -> 2
1 -> 3
2 -> 3
3 -> 4
4 -> 1
```

The running directed example: edges `0 → 1`, `0 → 2`, `1 → 3`, `2 → 3`, `3 → 4`, `4 → 1`. Everything is reachable from 0; from 3 only `{3, 4, 1}` is. In-degrees 0, 2, 1, 2, 1 add up to `m = 6`. It is not a DAG: `1 → 3 → 4 → 1` is a directed cycle.

## Compact arrays and counting walks with matrix powers

*Advanced/Optional*

**CSR (compressed sparse row).** Store all adjacency lists back to back in one array `targets` of length `m` (or `2m`), and an array `start` of length `n + 1` where the neighbours of `u` are `targets[start[u]:start[u + 1]]`. It is the adjacency list without per-vertex list objects: two flat arrays, excellent locality, and the format graph libraries and sparse-matrix code use internally. It is built in `O(n + m)` by counting degrees, taking prefix sums of them ([Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md)) and placing each edge. The price is that adding an edge later means rebuilding.

> **Aᵏ counts walks of length k**
>
> **Claim:** for an adjacency matrix `A`, entry `(u, v)` of `Aᵏ` is the number of walks of length `k` from `u` to `v`. **Proof** by induction on `k`. For `k = 1` it is the definition. A walk of length `k + 1` from `u` to `v` is a walk of length `k` from `u` to some `w` followed by an edge `w → v`, so their number is `Σ_w Aᵏ[u][w] · A[w][v]`, which is entry `(u, v)` of `Aᵏ · A = Aᵏ⁺¹`. ∎

So `A²[v][v] = deg(v)` (go to a neighbour and back), and in a simple undirected graph the number of triangles is `trace(A³)/6` (each triangle is a closed walk of length 3 from each of its 3 vertices in 2 directions). With fast exponentiation (listing 7), the number of walks of length `k` costs `O(n³ log k)`: useful when `k` is huge and `n` small, and the reason "number of ways to move `k` steps" problems can be solved for `k = 10¹⁸` with arithmetic mod a prime.

## See it

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 1
0 -- 2
1 -- 2
1 -- 3
4 -- 5
```

Undirected example: degrees 2, 3, 2, 1, 1, 1 add up to `10 = 2m`.

```text
directed graph, nodes: 0, 1, 2, 3, 4
0 -> 1
0 -> 2
1 -> 3
2 -> 3
3 -> 4
4 -> 1
```

Directed example: out-degrees 2, 1, 1, 1, 1 and in-degrees 0, 2, 1, 2, 1 both add up to `m = 6`. Vertex 0 has in-degree 0: nothing points to it, so any set of start vertices that reaches everything must include it.

```text
. . #
. # .
. . .
highlighted (row, column): (0, 0) (1, 0) (0, 1)
```

A grid as an implicit graph: open cells (`.`) are vertices, walls (`#`) are not. Cell `(0, 0)` has the two highlighted neighbours `(1, 0)` and `(0, 1)`; computing them takes four bounds checks, and no adjacency list is ever built.

```text
stack, bottom to top: [1, 2]
```

Reachability from 0 in the directed example, after 0 is popped: its neighbours 1 and 2 are marked seen and pushed. Next 2 is popped (it pushes 3), then 3 (pushes 4), then 4 (its neighbour 1 is already seen), then 1. Each vertex enters the stack once.

## The code

### Listing 1: Build adjacency lists from an edge list

```python
def build_adjacency(n, edges, directed=False):
    """Vertices 0..n-1; edges as (u, v) pairs. Returns adj with adj[u] = neighbours of u."""
    adj = [[] for _ in range(n)]       # every vertex exists, even with no edges
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)           # an undirected edge is usable both ways
    return adj

edges = [(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)]
adj = build_adjacency(6, edges)
print(adj)                                        # [[1, 2], [0, 2, 3], [0, 1], [1], [5], [4]]
print(sum(len(nbrs) for nbrs in adj), 2 * len(edges))   # 10 10
print(build_adjacency(3, [(0, 1), (1, 2)], directed=True))   # [[1], [2], []]
```

- Line 3: A comprehension creates `n` **separate** lists. `[[]] * n` would create one list shared `n` times.
- Lines 4–7: One append per direction. For undirected graphs each edge appears in two lists, so the list lengths add up to `2m`: the degree-sum lemma, and a quick self-check (line 13).

### Listing 2: Adjacency matrix, and converting between representations

```python
def build_matrix(n, edges, directed=False):
    A = [[0] * n for _ in range(n)]
    for u, v in edges:
        A[u][v] = 1
        if not directed:
            A[v][u] = 1
    return A

def matrix_to_lists(A):
    return [[v for v, bit in enumerate(row) if bit] for row in A]   # Θ(n²)

def lists_to_edges(adj):
    """Each undirected edge once, as (smaller, larger)."""
    return [(u, v) for u in range(len(adj)) for v in adj[u] if u < v]

A = build_matrix(4, [(0, 1), (1, 2), (1, 3)])
print(A)                    # [[0, 1, 0, 0], [1, 0, 1, 1], [0, 1, 0, 0], [0, 1, 0, 0]]
print(matrix_to_lists(A))   # [[1], [0, 2, 3], [1], [1]]
print(lists_to_edges(matrix_to_lists(A)))   # [(0, 1), (1, 2), (1, 3)]
```

- Lines 1–7: `n²` entries regardless of the number of edges. `A[u][v]` answers "is there an edge?" in `O(1)`.
- Lines 9–10: Every row must be scanned in full to find its ones: `Θ(n²)` even for a graph with no edges.
- Lines 12–14: `u < v` keeps one copy of each undirected edge, since it appears in both lists.

### Listing 3: Degrees, and the degree-sum check

```python
def degrees(n, edges):
    deg = [0] * n
    for u, v in edges:
        deg[u] += 1
        deg[v] += 1
    return deg

def in_out_degrees(n, edges):
    indeg, outdeg = [0] * n, [0] * n
    for u, v in edges:          # u -> v
        outdeg[u] += 1
        indeg[v] += 1
    return indeg, outdeg

deg = degrees(6, [(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)])
print(deg, sum(deg))                               # [2, 3, 2, 1, 1, 1] 10
print([v for v in range(6) if deg[v] % 2])         # [1, 3, 4, 5]
print(in_out_degrees(5, [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (4, 1)]))   # ([0, 2, 1, 2, 1], [2, 1, 1, 1, 1])
```

- Lines 1–6: Degrees come straight from the edge list in `O(n + m)`: each edge adds 1 at both ends, so the total is `2m`.
- Lines 8–13: Directed edges add 1 to the tail's out-degree and 1 to the head's in-degree: both totals are `m`.
- Line 17: The odd-degree vertices always come in an even number (corollary of the lemma).

### Listing 4: String labels to integer ids

```python
def graph_from_labels(pairs):
    """pairs of labels -> (adjacency lists over ids, list of labels by id)."""
    ids, names = {}, []
    def get_id(label):
        if label not in ids:
            ids[label] = len(names)   # next free id
            names.append(label)
        return ids[label]
    edges = [(get_id(a), get_id(b)) for a, b in pairs]
    adj = [[] for _ in names]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    return adj, names

adj, names = graph_from_labels([('ann', 'bob'), ('bob', 'cid'), ('dee', 'ann')])
print(names)   # ['ann', 'bob', 'cid', 'dee']
print(adj)     # [[1, 3], [0, 2], [1], [0]]
print([names[v] for v in adj[1]])   # ['ann', 'cid']
```

- Lines 3–8: A dict assigns ids in order of first appearance, `O(1)` average per lookup; `names` maps back. Every later algorithm can then use plain lists indexed by id.
- Line 10: The lists are created after all ids are known, so each label has one. A label that should exist but appears in no pair (an isolated vertex) must be registered with `get_id` separately.

### Listing 5: Neighbours on demand: grid cells and lock states

```python
DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))

def grid_neighbours(grid, r, c):
    """Open cells next to (r, c); '#' is a wall."""
    R, C = len(grid), len(grid[0])
    for dr, dc in DIRS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != '#':
            yield nr, nc

def lock_neighbours(state):
    """Turn one of the four wheels of a combination lock by +1 or -1."""
    for i in range(4):
        d = int(state[i])
        for step in (1, -1):
            yield state[:i] + str((d + step) % 10) + state[i + 1:]

grid = ['..#', '.#.', '...']
print(list(grid_neighbours(grid, 0, 0)))   # [(1, 0), (0, 1)]
print(list(grid_neighbours(grid, 2, 1)))   # [(2, 2), (2, 0)]
print(sorted(lock_neighbours('0900'))[:4])   # ['0000', '0800', '0901', '0909']
```

- Lines 3–9: The neighbour loop of [Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md): bounds first, then the wall test, so `grid[nr][nc]` is never read out of range (and negative indices never wrap).
- Lines 11–16: `% 10` makes 9 + 1 wrap to 0 and 0 − 1 to 9. Every state has exactly 8 neighbours, so the `10⁴` states have `4 × 10⁴` edges, and none is stored.

### Listing 6: Reachability and connected components

```python
def reachable(adj, s):
    """Every vertex reachable from s, with a stack and a seen set: O(n + m)."""
    seen = {s}
    stack = [s]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)            # mark when pushed: each vertex enters the stack once
                stack.append(v)
    return seen

def count_components(adj):
    seen = set()
    components = 0
    for s in range(len(adj)):
        if s not in seen:              # a vertex no earlier search reached
            components += 1
            seen |= reachable(adj, s)
    return components

directed = [[1, 2], [3], [3], [4], [1]]
print(sorted(reachable(directed, 0)), sorted(reachable(directed, 3)))   # [0, 1, 2, 3, 4] [1, 3, 4]
undirected = [[1, 2], [0, 2, 3], [0, 1], [1], [5], [4]]
print(count_components(undirected))           # 2
print(count_components([[], [], []]))         # 3
```

- Lines 3–4: `seen` holds every vertex found so far; `stack` the found vertices whose neighbours have not been scanned yet.
- Lines 6–10: Pop one, scan its list, mark and push new neighbours. Each vertex is pushed once and each list scanned once: `O(n + m)` (section D proof).
- Lines 16–19: Each new search starts at a vertex no earlier search reached, so it discovers a new component. `seen |= …` merges the result in time proportional to the component's size, so across all searches every vertex and every list is still handled once: `O(n + m)` in total.

### Listing 7: Counting walks with matrix powers [Advanced]

```python
def mat_mult(X, Y):
    n = len(X)
    return [[sum(X[i][k] * Y[k][j] for k in range(n)) for j in range(n)] for i in range(n)]

def count_walks(A, k):
    """Entry (u, v) of A^k = number of walks of length k from u to v."""
    n = len(A)
    result = [[int(i == j) for j in range(n)] for i in range(n)]   # identity = A^0
    power = A
    while k:                       # fast exponentiation: O(n^3 log k)
        if k & 1:
            result = mat_mult(result, power)
        power = mat_mult(power, power)
        k >>= 1
    return result

triangle = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]
print(count_walks(triangle, 2))                 # [[2, 1, 1], [1, 2, 1], [1, 1, 2]]
A3 = count_walks(triangle, 3)
print(sum(A3[i][i] for i in range(3)) // 6)     # 1
```

- Lines 5–15: Square-and-multiply on matrices, exactly as fast power on numbers ([Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md)): `O(log k)` multiplications of `O(n³)` each.
- Line 18: The diagonal of `A²` is the degree: 2 for each vertex of a triangle.
- Lines 19–20: `trace(A³) = 6` closed walks of length 3, and each triangle accounts for 6 of them (3 starting vertices × 2 directions): 1 triangle.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| build adjacency lists from `m` edges | `Θ(n + m)` | `Θ(n + m)` | `Θ(n + m)` | `n` empty lists, then one or two amortized `O(1)` appends per edge. |
| build an adjacency matrix | – | `Θ(n² + m)` | `Θ(n²)` | Allocating the `n²` table dominates for sparse graphs. |
| edge test `u`–`v` | `O(1)` (matrix, sets) | `O(deg(u))` (lists), `O(m)` (edge list) | — | Direct index, hash lookup, or a scan. |
| neighbours of `u` | – | `Θ(deg(u))` lists, `Θ(n)` matrix | — | A list holds exactly the neighbours; a matrix row has `n` entries. |
| reachability / components | – | `Θ(n + m)` lists, `Θ(n²)` matrix | `O(n)` | Each vertex pushed and popped once; each list scanned once, `Σ deg = 2m` (or `m` directed). |
| walks of length `k` (matrix powers) | – | `O(n³ log k)` | `O(n²)` | `O(log k)` matrix products by squaring. |

**Theory against practice.** `Θ(n + m)` versus `Θ(n²)` is the whole story for sparse graphs: 0.038 s against 17.2 s to visit the edges of a 10,000-vertex graph with average degree 10, and 1.6 MiB against 764 MiB. For small dense graphs the matrix can win on constants (one index instead of a hash lookup), and a `bytearray` or NumPy array shrinks it eightfold. Always state graph complexity in both `n` and `m`: "`O(n + m)`" is not the same as "`O(n)`" when `m` can be `n²`.

## Worked examples

### From edge list to adjacency lists, with the degree check

Build adjacency lists for `n = 6` and edges `(0, 1), (0, 2), (1, 2), (1, 3), (4, 5)` with listing 1, and check them with the degree-sum lemma.

**Step 1.** Start with six empty lists. Edge (0, 1): `adj[0] = [1]`, `adj[1] = [0]`. Edge (0, 2): `adj[0] = [1, 2]`, `adj[2] = [0]`.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
0 -- 1
0 -- 2
1 -- 2
1 -- 3
4 -- 5
```

**Step 2.** Edge (1, 2): `adj[1] = [0, 2]`, `adj[2] = [0, 1]`. Edge (1, 3): `adj[1] = [0, 2, 3]`, `adj[3] = [1]`. Edge (4, 5): `adj[4] = [5]`, `adj[5] = [4]`.

**Step 3.** Lengths 2, 3, 2, 1, 1, 1: total `10 = 2 · 5` ✓. Had the second append been forgotten, the total would be 5 and `adj[3]` would be empty, making 3 look isolated.

**Step 4.** Odd degrees at 1, 3, 4, 5: four vertices, an even number, as the corollary requires.

**Takeaway:** An undirected edge lives in two lists; the list lengths must add up to `2m`.

### Choosing a representation from the constraints

Which representation fits: (a) `n = 2 × 10⁵` cities, `m = 3 × 10⁵` roads, find everything reachable; (b) `n = 300` people, about half of all pairs are friends, many "are `u` and `v` friends?" queries; (c) `m = 10⁵` weighted edges to be processed in increasing order of weight?

**Step 1.** (a) A matrix would have `4 × 10¹⁰` entries: impossible. Adjacency lists use `Θ(n + m) = 5 × 10⁵` entries and reachability costs `O(n + m)`. **Lists.**

**Step 2.** (b) Dense: `m ≈ 300 · 299 / 4 ≈ 22,000`, and `n² = 90,000` cells is tiny. Edge tests are `O(1)` with a matrix. **Matrix** (a list of sets works too).

**Step 3.** (c) The algorithm never asks for neighbours; it sorts the edges and walks through them (Kruskal, [Minimum Spanning Trees](https://sanoy24.github.io/dsa-academy-site/mst/index.md)). **Edge list**, sorted by weight: `O(m log m)`.

**Takeaway:** Decide from `n`, `m` and the operation the algorithm repeats most: neighbours → lists, edge tests on a small dense graph → matrix, edges in order → edge list.

### Reachability on the directed example

Run listing 6 from `s = 0` on `[[1, 2], [3], [3], [4], [1]]`. Show the stack and `seen` after every pop, and count the work.

**Step 1.** Start: seen `{0}`, stack `[0]`. Pop 0: neighbours 1, 2 both new → seen `{0, 1, 2}`, stack `[1, 2]`.

```text
stack, bottom to top: [1, 2]
```

**Step 2.** Pop 2: neighbour 3 new → seen `{0, 1, 2, 3}`, stack `[1, 3]`. Pop 3: neighbour 4 new → stack `[1, 4]`.

```text
stack, bottom to top: [1, 4]
```

**Step 3.** Pop 4: neighbour 1 is already seen (it was marked when pushed), nothing pushed. Stack `[1]`. Pop 1: neighbour 3 seen. Stack empty.

```text
stack, bottom to top: [1]
```

**Step 4.** Result `{0, 1, 2, 3, 4}`. Five pops (one per vertex) and six neighbour checks (one per edge): `n + m = 11` steps. Starting from 3 instead finds only `{3, 4, 1}`: in a directed graph, reachability is not symmetric.

**Takeaway:** Each vertex is pushed once (marked on push) and each edge is looked at once from its tail: `O(n + m)`.

### Counting regions in a grid as components

In the grid `["..#", "##.", "..."]`, how many groups of open cells are connected through up/down/left/right moves? Model it as a graph and count components.

**Step 1.** Vertices: the 6 open cells `(0, 0), (0, 1), (1, 2), (2, 0), (2, 1), (2, 2)`. Edges between open cells that share a side, generated by `grid_neighbours` (listing 5).

```text
. . #
# # .
. . .
```

**Step 2.** Search from `(0, 0)`: its only open neighbour is `(0, 1)`, whose neighbours `(1, 1)` and `(0, 2)` are walls. Component 1 `= {(0, 0), (0, 1)}`.

```text
. . #
# # .
. . .
highlighted (row, column): (0, 0) (0, 1)
```

**Step 3.** Next unseen open cell in row-major order: `(1, 2)`. Search: `(2, 2)`, then `(2, 1)`, then `(2, 0)`. Component 2 `= {(1, 2), (2, 2), (2, 1), (2, 0)}`.

```text
. . #
# # .
. . .
highlighted (row, column): (1, 2) (2, 0) (2, 1) (2, 2)
```

**Step 4.** All open cells are seen: **2** components. Cost `O(RC)`: each cell is a vertex with at most 4 edges, so `n + m ≤ 3RC`. This is "number of islands", which [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) and [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) develop further.

**Takeaway:** A grid problem is a graph problem whose adjacency lists are computed on demand; component counting carries over unchanged.

## Mistakes and edge cases

### Adding undirected edges in one direction only

The graph silently becomes directed: some vertices are reachable from one side only and components are miscounted. Check that the list lengths add up to `2m`.

### Building lists only for vertices that appear in edges

A dict built from the edge list has no entry for isolated vertices, so `count_components` on `n = 5` with edges `[(0, 1)]` returns 1 instead of 4. Create all `n` vertices first.

### Off-by-one between 1-based input and 0-based lists

With labels `1 … n` and `adj = [[] for _ in range(n)]`, the edge to vertex `n` raises `IndexError`, or worse, `adj[-1]`-style mistakes wrap silently. Convert once on input (`u - 1`) or allocate `n + 1` lists and say so.

### "O(n + m) is just O(n)"

Only if `m = O(n)`. In a dense graph `m` is `Θ(n²)`, and "linear time" means linear in the size of the **input**, `n + m`. Say "linear in the number of vertices and edges".

### "The matrix is faster because lookups are O(1)"

Edge tests are `O(1)`, but traversals need neighbour lists, which cost `Θ(n)` per vertex in a matrix: `Θ(n²)` per traversal against `Θ(n + m)`. Measured: 17.2 s against 0.038 s on a sparse graph with `10⁴` vertices.

### Empty graphs, single vertices, self-loops, parallel edges

- `n = 0` has zero components; `n = 1` with no edges is connected (and is a tree).
- A self-loop `v`–`v` adds 2 to `deg(v)` and appears in its own list; reachability ignores it harmlessly (already seen).
- Parallel edges appear twice in a list: degrees and edge counts include both. Problems about "simple graphs" may still contain them in tests; deduplicate if needed.
- Directed problems: in-degree and out-degree differ; reachability from `u` says nothing about reachability to `u`.

### Not saying what the vertices and edges are

Start graph problems by naming the model: "each cell is a vertex, adjacent open cells are joined", "each word is a vertex, an edge joins words differing in one letter". Then state `n`, a bound on `m`, the representation and the cost: "`n = RC`, `m ≤ 2RC`, neighbours computed on the fly, so the search is `O(RC)`." It shows the structure before any code and catches implicit graphs that are too large to search.

## Summary

- **Graph** `G = (V, E)`: `n` vertices, `m` edges; directed or undirected, weighted or not. Simple graphs: `m ≤ n(n − 1)/2` (undirected), `n(n − 1)` (directed). Sparse: `m = O(n)`; dense: `m ≈ n²`.
- **Words:** degree (in/out), path (simple), cycle, connected, component, DAG (no directed cycle), tree (connected + acyclic, `n − 1` edges).
- **Degree sum:** `Σ deg = 2m` (directed: `Σ in = Σ out = m`); odd-degree vertices come in pairs; a traversal costs `n + 2m`.
- **Representations:** edge list `Θ(m)`; matrix `Θ(n²)`, `O(1)` edge test, `Θ(n)` neighbours; adjacency list `Θ(n + m)`, `Θ(deg)` neighbours (sets for `O(1)` tests). Default: lists. Measured `10⁴` / `5 × 10⁴`: 1.6 MiB vs 764 MiB, 0.038 s vs 17.2 s.
- **Building:** create all `n` vertices; add undirected edges both ways; convert 1-based ids once; map labels with a dict; decide about duplicates and self-loops.
- **Implicit graphs:** grids, puzzle states, `x → f(x)`, object references: compute neighbours on demand; estimate the number of reachable states first.
- **Reachability:** seen set + stack, mark on push: exactly the reachable vertices in `O(n + m)`; repeat from unseen vertices to count components. Order (BFS/DFS) is the next two chapters.

### Templates

#### Adjacency lists

```python
adj = [[] for _ in range(n)]
for u, v in edges:
    adj[u].append(v)
    adj[v].append(u)        # omit for directed graphs
```

#### Reachability (mark on push)

```python
seen, stack = {s}, [s]
while stack:
    u = stack.pop()
    for v in adj[u]:
        if v not in seen:
            seen.add(v)
            stack.append(v)
```

#### Grid neighbours

```python
for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    nr, nc = r + dr, c + dc
    if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != '#':
        visit(nr, nc)
```

## Practice problems

### Find the town judge

- Level: beginner
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/graph-basics/#pr-graph-basics-town-judge

People are labelled `1 … n`. `trust` lists distinct pairs `[a, b]` meaning "`a` trusts `b`" (`a ≠ b`). The town judge, if one exists, trusts nobody and is trusted by everybody else. Return the judge's label, or `−1`.

#### Examples

```text
n = 3, trust = [[1, 3], [2, 3]]
=> 3

n = 3, trust = [[1, 3], [2, 3], [3, 1]]
=> -1

n = 1, trust = []
=> 1
```

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ len(trust) ≤ 10⁴`
- pairs distinct, `a ≠ b`

#### Hints

1. Model it as a directed graph: an edge `a → b` for each trust pair. What are the judge's in-degree and out-degree?
2. The judge has in-degree `n − 1` and out-degree 0. Compute both arrays in one pass.
3. One array suffices: in-degree minus out-degree equals `n − 1` only for the judge.

#### Brute force

For each candidate, scan all pairs to check both conditions.

```python
def find_judge(n, trust):
    for j in range(1, n + 1):
        trusts_someone = any(a == j for a, b in trust)
        trusted_by = sum(1 for a, b in trust if b == j)
        if not trusts_someone and trusted_by == n - 1:
            return j
    return -1
```

Time: `O(n · m)`. Space: `O(1)`.

#### Optimized solution

Score = in-degree − out-degree; the judge is the vertex with score `n − 1`.

```python
def find_judge(n, trust):
    score = [0] * (n + 1)             # index 0 unused: labels are 1..n
    for a, b in trust:
        score[a] -= 1                 # out-degree
        score[b] += 1                 # in-degree
    for j in range(1, n + 1):
        if score[j] == n - 1:
            return j
    return -1
```

Time: `O(n + m)`. Space: `O(n)`.

#### Why it works

Pairs are distinct with `a ≠ b`, so in-degree is at most `n − 1` (one edge from each other person) and out-degree is at least 0. Hence `in − out = n − 1` holds exactly when `in = n − 1` and `out = 0`: the two judge conditions. At most one person can be the judge (two judges would each have to trust the other), so returning the first match is right. The score array is the degree computation of listing 3, one pass over the edges.

### Center of a star graph

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/graph-basics/#pr-graph-basics-star-center

An undirected **star** graph on `n ≥ 3` vertices has one center joined to every other vertex and no other edges. Given its `n − 1` edges, return the center.

#### Examples

```text
edges = [[1, 2], [2, 3], [4, 2]]
=> 2

edges = [[1, 2], [5, 1], [1, 3], [1, 4]]
=> 1
```

#### Constraints

- `3 ≤ n ≤ 10⁵`
- the input is a valid star

#### Hints

1. The center has degree `n − 1` and everyone else degree 1.
2. Every edge contains the center. How many edges do you need to look at?

#### Brute force

Compute every degree and return the vertex of degree `n − 1`.

```python
from collections import Counter

def find_center(edges):
    deg = Counter()
    for u, v in edges:
        deg[u] += 1
        deg[v] += 1
    return max(deg, key=deg.get)
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

The center is the vertex the first two edges share.

```python
def find_center(edges):
    (a, b), (c, d) = edges[0], edges[1]
    return a if a in (c, d) else b
```

Time: `O(1)`. Space: `O(1)`.

#### Why it works

Every edge of a star contains the center. Two distinct edges of a star share **only** the center (two leaves are never adjacent, and simple graphs have no parallel edges). So the common endpoint of edges 0 and 1, which exist because `n ≥ 3`, is the center. The degree version is correct too and is what you would write for "find the vertex of maximum degree" in general; the `O(1)` version uses the promise that the input is a star.

### Maximal network rank

- Level: medium
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/graph-basics/#pr-graph-basics-network-rank

There are `n` cities `0 … n − 1` and undirected `roads` (no duplicates, no self-loops). The **network rank** of two different cities is the number of roads touching either of them, a road between them counted once. Return the maximum network rank over all pairs.

#### Examples

```text
n = 4, roads = [[0, 1], [0, 3], [1, 2], [1, 3]]
=> 4

n = 8, roads = [[0, 1], [1, 2], [2, 3], [2, 4], [5, 6], [5, 7]]
=> 5
```

- Cities 0 and 1: degrees 2 + 3, minus the shared road 0–1.
- Cities 2 and 5: 3 + 2, not adjacent.

#### Constraints

- `2 ≤ n ≤ 100`
- `0 ≤ m ≤ n(n − 1)/2`

#### Hints

1. Rank of `{a, b}` `= deg(a) + deg(b) − 1` if `a`–`b` is a road, else `deg(a) + deg(b)`.
2. Compute degrees once. For each pair you need an `O(1)` "is `a`–`b` a road?": a set of edges or an adjacency matrix.

#### Brute force

For each pair, scan all roads and count those touching `a` or `b`.

```python
def maximal_network_rank(n, roads):
    best = 0
    for a in range(n):
        for b in range(a + 1, n):
            rank = sum(1 for u, v in roads if u in (a, b) or v in (a, b))
            best = max(best, rank)
    return best
```

Time: `O(n² · m)`. Space: `O(1)`.

#### Optimized solution

Degrees plus a set of neighbours per city for the `O(1)` adjacency test.

```python
def maximal_network_rank(n, roads):
    adj = [set() for _ in range(n)]
    for u, v in roads:
        adj[u].add(v)
        adj[v].add(u)
    best = 0
    for a in range(n):
        for b in range(a + 1, n):
            rank = len(adj[a]) + len(adj[b]) - (b in adj[a])
            best = max(best, rank)
    return best
```

Time: `O(n² + m)`. Space: `O(n + m)`.

#### Why it works

The roads touching `a` or `b` are the roads at `a` plus the roads at `b`, by inclusion–exclusion minus the roads at both, and the only road that can be at both is `a`–`b` itself (no duplicates). So the rank is `deg(a) + deg(b)`, minus 1 exactly when `b in adj[a]`. `len(adj[a])` is the degree because the sets hold distinct neighbours. With `n ≤ 100`, all pairs is only 4,950 checks; the list-of-sets representation turns each into `O(1)`.

### Keys and rooms

- Level: medium
- Patterns: Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/graph-basics/#pr-graph-basics-keys-and-rooms

Rooms `0 … n − 1` are locked except room 0. `rooms[i]` lists the keys found in room `i` (key `k` opens room `k`). Starting in room 0, can you enter every room?

#### Examples

```text
rooms = [[1], [2], [3], []]
=> True

rooms = [[1, 3], [3, 0, 1], [2], [0]]
=> False
```

- The only key to room 2 is inside room 2.

#### Constraints

- `2 ≤ n ≤ 1000`
- total keys `≤ 3000`

#### Hints

1. What are the vertices and edges? A key to room `k` found in room `i` is an edge `i → k`.
2. The question is: is every vertex reachable from 0 in this directed graph?

#### Brute force

Repeat full sweeps: whenever an opened room holds a key to a closed room, open it; stop when a sweep changes nothing.

```python
def can_visit_all_rooms(rooms):
    opened = [False] * len(rooms)
    opened[0] = True
    changed = True
    while changed:
        changed = False
        for i, keys in enumerate(rooms):
            if opened[i]:
                for k in keys:
                    if not opened[k]:
                        opened[k] = True
                        changed = True
    return all(opened)
```

Time: `O(n · (n + m))`. Space: `O(n)`.

#### Optimized solution

Reachability from room 0 (listing 6) on the implicit graph `rooms`.

```python
def can_visit_all_rooms(rooms):
    seen = {0}
    stack = [0]
    while stack:
        room = stack.pop()
        for k in rooms[room]:
            if k not in seen:
                seen.add(k)
                stack.append(k)
    return len(seen) == len(rooms)
```

Time: `O(n + m)`. Space: `O(n)`.

#### Why it works

The input already **is** an adjacency list: `rooms[i]` are the out-neighbours of `i`. A room can be entered exactly when there is a chain of keys from room 0, i.e. a directed path from 0. By the reachability proof (section D), `seen` ends as exactly the set of vertices reachable from 0, in `O(n + m)` with `m` = total keys. The brute force is correct too (each sweep opens at least one room until nothing changes, so at most `n` sweeps) but repeats work.

### Clone a graph

- Level: hard
- Patterns: Hash map counting / lookup, Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/graph-basics/#pr-graph-basics-clone-graph

A connected undirected graph is given as a reference to one `Node`, where each node has a `val` and a list `neighbors`. Return a **deep copy**: new nodes with the same values and the same connections, sharing no node with the original. (Tests build the graph from a 1-based adjacency list and compare the copy's adjacency list.)

#### Examples

```text
adj = [[2, 4], [1, 3], [2, 4], [1, 3]]
=> [[2, 4], [1, 3], [2, 4], [1, 3]] (new nodes)

adj = [[]]
=> [[]]

adj = []
=> [] (None)
```

#### Constraints

- `0 ≤ n ≤ 100`
- values `1 … n` distinct
- no self-loops or parallel edges

#### Hints

1. Copying a node is easy; the difficulty is cycles. A naive recursive copy of 1 → 2 → 1 → 2 … never stops.
2. Keep a dict from each original node to its copy. Create a copy the first time a node is seen; afterwards reuse it.
3. Traverse the original (stack or recursion). For each edge `u`–`v` append `copy[v]` to `copy[u].neighbors`.

#### Brute force

Collect the nodes into a list (membership by scanning), make one copy per position, then wire neighbours by finding each neighbour's position with a linear search.

```python
class Node:
    def __init__(self, val, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

def build(adj):
    """Node objects from a 1-based adjacency list; returns node 1 (or None)."""
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, nbrs in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in nbrs]
    return nodes[0]

def reach(node):
    """Every node reachable from node, by identity."""
    seen, stack = {id(node): node}, [node]
    while stack:
        for v in stack.pop().neighbors:
            if id(v) not in seen:
                seen[id(v)] = v
                stack.append(v)
    return seen

def serialize(node):
    if node is None:
        return []
    by_val = {v.val: v for v in reach(node).values()}
    return [[w.val for w in by_val[k].neighbors] for k in sorted(by_val)]

def check_clone(adj):
    """(adjacency of the copy, copy shares no node with the original, original unchanged)."""
    original = build(adj)
    copy = clone_graph(original)
    if original is None:
        return (serialize(copy), copy is None, True)
    shared = set(reach(original)) & set(reach(copy))
    return (serialize(copy), not shared, serialize(original) == adj)

def clone_graph(node):
    if node is None:
        return None
    order, stack = [node], [node]
    while stack:                            # collect nodes; 'in' on a list is O(n)
        u = stack.pop()
        for v in u.neighbors:
            if not any(v is w for w in order):
                order.append(v)
                stack.append(v)
    copies = [Node(u.val) for u in order]
    for i, u in enumerate(order):
        for v in u.neighbors:
            j = next(k for k, w in enumerate(order) if w is v)   # O(n) position lookup
            copies[i].neighbors.append(copies[j])
    return copies[0]
```

Time: `O(n · (n + m))`. Space: `O(n)`.

#### Optimized solution

One traversal with a dict `copies` from original node to new node; the dict doubles as the seen set.

```python
class Node:
    def __init__(self, val, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

def build(adj):
    """Node objects from a 1-based adjacency list; returns node 1 (or None)."""
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, nbrs in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in nbrs]
    return nodes[0]

def reach(node):
    """Every node reachable from node, by identity."""
    seen, stack = {id(node): node}, [node]
    while stack:
        for v in stack.pop().neighbors:
            if id(v) not in seen:
                seen[id(v)] = v
                stack.append(v)
    return seen

def serialize(node):
    if node is None:
        return []
    by_val = {v.val: v for v in reach(node).values()}
    return [[w.val for w in by_val[k].neighbors] for k in sorted(by_val)]

def check_clone(adj):
    """(adjacency of the copy, copy shares no node with the original, original unchanged)."""
    original = build(adj)
    copy = clone_graph(original)
    if original is None:
        return (serialize(copy), copy is None, True)
    shared = set(reach(original)) & set(reach(copy))
    return (serialize(copy), not shared, serialize(original) == adj)

def clone_graph(node):
    if node is None:
        return None
    copies = {node: Node(node.val)}         # original -> copy; also the seen set
    stack = [node]
    while stack:
        u = stack.pop()
        for v in u.neighbors:
            if v not in copies:
                copies[v] = Node(v.val)     # first time we meet v
                stack.append(v)
            copies[u].neighbors.append(copies[v])
    return copies[node]
```

Time: `O(n + m)`. Space: `O(n)`.

#### Why it works

The traversal is listing 6 with `copies` as the seen set (Node objects hash by identity), so every node reachable from the start, which is every node because the graph is connected, is created exactly once and popped exactly once. When `u` is popped, its neighbour list is scanned once and, for each original neighbour `v`, the copy of `v` (created now or earlier) is appended to the copy of `u`. So each copy gets exactly its original's neighbours, in the same order, as copies. Cycles are harmless: a node already in `copies` is reused, never recreated. Each node and each adjacency entry is handled once: `O(n + m)`. The brute force does the same wiring but finds positions by linear search, so every edge costs `O(n)`.

### Fewest vertices that reach everything in a DAG

- Level: interview
- Patterns: Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/graph-basics/#pr-graph-basics-min-start-vertices

A directed **acyclic** graph has vertices `0 … n − 1` and the given `edges`. Find the smallest set of vertices from which every vertex is reachable, and return it sorted. (It is unique.)

#### Examples

```text
n = 6, edges = [[0, 1], [0, 2], [2, 5], [3, 4], [4, 2]]
=> [0, 3]

n = 5, edges = [[0, 1], [2, 1], [3, 1], [1, 4], [2, 4]]
=> [0, 2, 3]
```

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `1 ≤ m ≤ min(10⁵, n(n − 1)/2)`
- the graph has no directed cycle

#### Hints

1. Which vertices can never be reached from any other vertex?
2. A vertex with in-degree 0 must be in the set. Is every other vertex reachable from one of those?
3. From any vertex, walk **backwards** along incoming edges. In a DAG the walk cannot repeat a vertex, so it stops. Where?

#### Brute force

A vertex must be chosen exactly when no other vertex reaches it: run reachability from every vertex.

```python
def find_smallest_set_of_vertices(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    reached_by_other = [False] * n
    for s in range(n):
        seen, stack = {s}, [s]
        while stack:
            for v in adj[stack.pop()]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        for v in seen:
            if v != s:
                reached_by_other[v] = True
    return [v for v in range(n) if not reached_by_other[v]]
```

Time: `O(n · (n + m))`. Space: `O(n + m)`.

#### Optimized solution

The answer is exactly the vertices with in-degree 0.

```python
def find_smallest_set_of_vertices(n, edges):
    has_incoming = [False] * n
    for u, v in edges:
        has_incoming[v] = True
    return [v for v in range(n) if not has_incoming[v]]
```

Time: `O(n + m)`. Space: `O(n)`.

#### Why it works

**Necessary.** A vertex with in-degree 0 has no edge into it, so no other vertex reaches it; any valid set must contain it. **Sufficient.** Take any vertex `v` with in-degree `> 0` and walk backwards: pick an edge `u → v`, move to `u`, repeat while the current vertex has an incoming edge. If a vertex repeated, the part of the walk between its two visits, read forwards, would be a directed cycle, which a DAG does not have. So the walk visits distinct vertices, stops within `n` steps, and stops at a vertex of in-degree 0, from which `v` is reachable along the walk read forwards. So the in-degree-0 vertices reach everything, and the set is the smallest because every member is necessary. It is also the unique smallest. **Acyclicity matters:** in the cycle `0 → 1 → 0` no vertex has in-degree 0, yet one start vertex is needed.

Next chapter: [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)
