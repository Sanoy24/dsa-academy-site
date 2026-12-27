---
title: "Bipartite Graphs"
description: "Test whether a graph is bipartite by two-coloring it, why odd cycles are the only obstacle, and a union-find version. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/bipartite/
chapter: 56
part: "Graphs"
label: Essential
prerequisites: ["bfs","dfs"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Bipartite Graphs

Two-coloring and odd-cycle detection.

Chapter 56 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define a **bipartite** graph and recognise bipartite structure in problems (two kinds of objects, "opposite teams", chessboard parity).
- Test bipartiteness by **2-colouring** with BFS or DFS over **every** component in `O(n + m)`, and explain why the colouring is forced (unique up to swapping colours in each component).
- Prove the theorem: a graph is bipartite **if and only if** it has no odd cycle, both directions.
- **Extract an odd cycle** as a certificate when the test fails, from a BFS edge inside one layer.
- Use **union-find** for bipartiteness, including the **parity** variant that finds the first edge breaking bipartiteness as edges arrive.
- Know what a **matching** is and solve maximum bipartite matching with augmenting paths (Kuhn's algorithm) [Advanced].

**Builds on:**

- [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md): You need BFS from a source with a FIFO queue, distances `dist[v]` and `parent[v]`, and the layer property: an edge joins two vertices whose distances differ by at most 1. The odd-cycle proof rests on that property.
- [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md): You need DFS as an alternative traversal (recursive and iterative with an explicit stack), the fact that a full traversal restarts from every unvisited vertex, and Python's recursion limit of about 1000 frames.

## Introduction

A school wants to split pupils into two teams so that no two pupils who argue are on the same team. Each argument is an edge. Put the first pupil on team A; everyone they argue with must go to team B; everyone **those** pupils argue with must go to A; and so on. Either this forced assignment never contradicts itself and we have our teams, or at some point two pupils who argue are pushed onto the same team. The second case happens exactly when somewhere there is a ring of an **odd** number of pupils, each arguing with the next: around a ring of three, A, B and then the third pupil must differ from both.

Graphs that can be split this way are called **bipartite**. They model every "two kinds of things" situation (workers and jobs, students and courses, users and items) and many parity arguments (the squares of a chessboard, the moves of a puzzle that always change some parity). Testing for them is one BFS; the interesting part is proving that the test is exact and producing the odd ring as evidence when it fails.

**Predict:** A cycle with 6 vertices, and a cycle with 7 vertices: how many of the two can be split into two teams with every edge between the teams?

**Answer:** 1. **1**: the 6-cycle alternates A B A B A B and closes correctly; the 7-cycle alternates A B A B A B A and the last vertex is adjacent to the first, both A. Even cycles are bipartite, odd cycles are not: that is the whole theorem of section D in miniature.

## Bipartite graphs and 2-colourings

An undirected graph is **bipartite** if its vertices can be split into two sets `L` and `R` (the **sides** or **parts**) so that every edge has one end in `L` and one in `R`. Equivalently, it has a **proper 2-colouring**: a colour 0 or 1 for each vertex such that every edge joins different colours. (A directed graph is called bipartite when its underlying undirected graph is; direction plays no role.)

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
0 -- 3
1 -- 2
2 -- 3
3 -- 4
5 -- 6
highlighted nodes: 0, 2, 4, 5
```

The running example: edges 0–1, 0–3, 1–2, 2–3, 3–4, 5–6. Highlighted `{0, 2, 4, 5}` form one side, `{1, 3, 6}` the other; every edge crosses. It has two components, so it has `2² = 4` proper 2-colourings (swap either component independently).

- **Bipartite:** every tree (colour by depth parity), every even cycle, every grid graph (colour cell `(r, c)` by `(r + c) % 2`, the chessboard), every graph with no edges, any "two kinds of objects" graph (workers–jobs).
- **Not bipartite:** a triangle, every odd cycle, any graph containing one, and any graph with a self-loop (a vertex would need a colour different from its own).
- **Number of colourings.** In a connected bipartite graph the colouring is **forced** once one vertex is coloured (next section), so there are exactly 2. A bipartite graph with `c` components has `2ᶜ`; a non-bipartite one has 0.

Brute force would try all `2ⁿ` colourings. Measured on odd cycles (not bipartite, so the search must exhaust them), that took 0.04 s, 0.15 s and 0.74 s for `n = 15, 17, 19`: four times longer for every two vertices. The BFS test below took under 0.0002 s on each.

## 2-colouring by BFS: the colours are forced

Pick an uncoloured vertex `s`, colour it 0, and run BFS: when a vertex `u` is popped, each uncoloured neighbour gets colour `1 − colour[u]` and is queued; a neighbour that already has the **same** colour as `u` is a conflict, and the graph is not bipartite. When the queue empties, restart from the next uncoloured vertex: each restart colours one more component (listing 1). Every vertex is queued once and every list scanned once: `O(n + m)`.

> **The test is exact**
>
> **If it finishes without a conflict, the colouring is proper.** Every edge `u`–`v` is examined from both ends. When the second of the two endpoints is popped, both are coloured, and the conflict test would have fired if their colours were equal. So every edge joins different colours.
>
> **If it reports a conflict, no proper 2-colouring exists.** In any proper 2-colouring, walking along an edge flips the colour, so the colour of a vertex `v` is `colour(s)` flipped once per edge along **any** path from `s`. The BFS assigns colours exactly this way along tree paths, so within the component of `s` it built the only colouring with `colour(s) = 0` (the other one is its swap). A conflict means this forced colouring is not proper, so neither is its swap, and no proper colouring exists. ∎

**DFS works the same way** (listing 3): only the order in which forced colours are assigned changes. In Python use an explicit stack; a recursive version nests one call per vertex along a long path and hits the recursion limit near 1000.

> **Every component, not just vertex 0**
>
> A search from vertex 0 colours only its component. The graph is bipartite only if **every** component is, so the outer loop over all uncoloured vertices is essential. A graph with a triangle among vertices 5, 6, 7 and nothing attached to vertex 0 is reported bipartite by a single search from 0.

## Theorem: bipartite if and only if there is no odd cycle

> **(⇒) A bipartite graph has no odd cycle**
>
> Let `v₀, v₁, …, vₖ = v₀` be a cycle of length `k` in a graph with a proper 2-colouring. Each edge flips the colour, so after `k` edges the colour has flipped `k` times. We are back at `v₀`, with its original colour, so `k` is even. ∎

> **(⇐) A graph with no odd cycle is bipartite**
>
> Work in one connected component (components are independent). Run BFS from any vertex `s` and colour each vertex by the parity of its distance: `colour(v) = dist(v) % 2`. We show that this colouring is proper unless an odd cycle exists.
>
> Take any edge `u`–`v`. By the BFS layer property, `|dist(u) − dist(v)| ≤ 1`. If they differ by 1, the parities differ: fine. Otherwise `dist(u) = dist(v) = d`. Follow BFS parent pointers from `u` and from `v` upwards; both chains climb one layer per step, so after the same number of steps `j` they first meet at a common vertex `w` (at the latest at `s`). The two chains from `w` down to `u` and to `v` share only `w` (they first meet there), so the path `w ⇝ u` (length `j`), the edge `u`–`v`, and the path `v ⇝ w` (length `j`) form a **cycle of length `2j + 1`**: odd. So with no odd cycle, every edge joins layers of different parity, and the parity colouring is proper. ∎

The proof is constructive in both directions: a successful BFS hands you the two sides (the layer parities), and a failed one hands you an odd cycle (next section). This pair of certificates is why bipartiteness is "easy": a yes answer and a no answer can both be checked quickly by anyone.

```text
undirected graph, nodes: 0, 1, 2, 3, 4
0 -- 1
1 -- 2
2 -- 3
3 -- 4
4 -- 0
highlighted nodes: 2, 3
```

BFS from 0 on the 5-cycle: layers `{0}`, `{1, 4}`, `{2, 3}`. The edge 2–3 (highlighted ends) joins two vertices of layer 2. Climbing parents from 2 and 3: `2 → 1 → 0` and `3 → 4 → 0` meet at 0 after `j = 2` steps, giving the cycle 2, 1, 0, 4, 3 of length `2 · 2 + 1 = 5`.

## Extracting the odd cycle

Listing 2 turns the proof into code. Run BFS with `dist` and `parent`. When an edge `u`–`v` with `dist[u] == dist[v]` is found, keep two lists, starting `[u]` and `[v]`, and extend both by their parents in lockstep until their last elements are equal (the meeting vertex `w`). The cycle is the first list followed by the second one reversed without its repeated `w`. Climbing costs at most the depth of the BFS tree, `O(n)`, on top of the `O(n + m)` search.

- **Why same layer, not same colour?** In BFS the two tests are equivalent: adjacent vertices have distances differing by at most 1, so equal parity means equal distance. With DFS colours, a conflict edge can join vertices whose tree depths differ by any even amount; the cycle is then the tree path between them plus the edge, which is also odd, but the climbing must start from the deeper end.
- **Self-loop:** `u == v` gives the cycle `[u]` of length 1, odd.
- **Parallel edges** form a 2-cycle, which is even: they never make a graph non-bipartite.
- **Shortest odd cycle?** The cycle found is not necessarily the shortest odd cycle in the graph; finding that needs a BFS from every vertex, `O(n(n + m))`.

## Two union-find variants

**Merge the neighbours.** In a proper 2-colouring, all neighbours of a vertex `u` have the same colour (the one `u` does not have). Union all neighbours of each `u` into one set. Then two vertices end in the same set exactly when they are joined by a walk of **even** length (each union step is a walk `x`–`u`–`y` of length 2, and every even walk splits into such steps). The graph is bipartite iff no edge `u`–`v` has both ends in one set, since such an edge plus an even walk is an odd closed walk, which contains an odd cycle (listing 4). Do all the unions first and then check every edge.

**Parity union-find** (weighted union-find from [Union-Find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md), with XOR): store `parity[x]` = 1 if `x` and its parent have different colours. After `find(x)` compresses the path, `parity[x]` is `x`'s colour relative to its root. Adding an edge `u`–`v` (listing 5): if `u` and `v` have different roots, attach one root under the other with `parity[ru] = parity[u] ⊕ parity[v] ⊕ 1`, which makes their colours differ; if they have the same root and `parity[u] == parity[v]`, the edge joins two equal colours: the graph has just stopped being bipartite. Each edge costs `O(α(n))` amortized.

**When to prefer union-find over BFS:** when edges **arrive over time** and you must say after each one whether the graph is still bipartite, or find the first edge that breaks it (practice problem 4). Re-running BFS after every edge costs `O(m(n + m))`; the parity structure, `O(m · α(n))`. For a one-off test of a fixed graph, BFS is simpler and also yields the odd cycle.

## Matchings in bipartite graphs

*Advanced/Optional*

A **matching** is a set of edges no two of which share a vertex: each worker gets at most one job and each job at most one worker. A **maximum matching** has as many edges as possible. Bipartite graphs are the natural home of matching problems (assignment, scheduling, pairing), and the classic algorithm is built on one idea.

- **Augmenting path:** a path that starts at an unmatched left vertex, ends at an unmatched right vertex, and alternates between edges not in the matching and edges in it. Flipping every edge on it (in ↔ out) adds one edge to the matching.
- **Berge's theorem:** a matching is maximum if and only if no augmenting path exists. (If `M′` is bigger than `M`, the symmetric difference of the two consists of alternating paths and even cycles, and one of the paths has more `M′` edges than `M` edges: an augmenting path for `M`.)
- **Kuhn's algorithm** (listing 6): for each left vertex, search for an augmenting path by DFS (try each neighbour; if it is free or its partner can be re-matched elsewhere, take it). `O(n · m)`. **Hopcroft–Karp** finds many shortest augmenting paths per phase: `O(m √n)`.
- **König's theorem:** in a bipartite graph, the size of a maximum matching equals the size of a minimum **vertex cover** (fewest vertices touching every edge). **Hall's theorem:** all of `L` can be matched iff every subset `S ⊆ L` has at least `|S|` neighbours. Both fail for non-bipartite graphs (the triangle: matching 1, cover 2).

Matching connects to flows (a maximum matching is a maximum flow in a unit-capacity network) and to the assignment problem with costs (Hungarian algorithm). [Advanced Graph Problems](https://sanoy24.github.io/dsa-academy-site/advanced-graphs/index.md) touches these; in interviews, Kuhn's algorithm on a small grid of candidates (practice problem 5) is the usual extent.

## See it

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
0 -- 3
1 -- 2
2 -- 3
3 -- 4
5 -- 6
highlighted nodes: 0, 2, 4, 5
```

A bipartite graph with two components; the highlighted vertices are one colour class.

```text
undirected graph, nodes: 0, 1, 2, 3
0 -- 1
1 -- 2
2 -- 3
3 -- 0
highlighted nodes: 0, 2
```

An even cycle alternates colours and closes correctly: sides `{0, 2}` and `{1, 3}`.

```text
undirected graph, nodes: 0, 1, 2, 3, 4
0 -- 1
1 -- 2
2 -- 3
3 -- 4
4 -- 0
highlighted nodes: 2, 3
```

An odd cycle cannot: BFS from 0 colours 2 and 3 both with colour 0 (layer 2), and they are adjacent.

```text
0 1 0 1
1 0 1 0
0 1 0 1
```

A grid graph is bipartite: colour `(r, c)` by `(r + c) % 2`. Every up/down/left/right move changes `r + c` by exactly 1, so it flips the colour. (So does every knight move, which changes `r + c` by 1 or 3.)

## The code

### Listing 1: BFS 2-colouring over every component

```python
from collections import deque

def two_colour(n, edges):
    """colour[v] in {0, 1} with every edge joining different colours, or None if impossible."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n                    # -1: not coloured yet
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0                    # a new component: either colour is fine
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]     # forced: opposite of u
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return None          # an edge inside one colour class
    return colour

print(two_colour(4, [(0, 1), (1, 2), (2, 3), (3, 0)]))   # [0, 1, 0, 1]
print(two_colour(3, [(0, 1), (1, 2), (2, 0)]))           # None
print(two_colour(5, [(0, 1), (3, 4)]))                   # [0, 1, 0, 0, 1]
```

- Lines 10–14: The outer loop starts a new BFS at every vertex not yet coloured, so every component is tested. Its first vertex may take either colour.
- Lines 17–22: An uncoloured neighbour gets the only colour it can have. A coloured neighbour with the same colour is a contradiction of a forced colouring: no proper colouring exists.
- Line 27: Vertex 2 is isolated: it starts its own component with colour 0. Components are coloured independently.

### Listing 2: Certificate of failure: extract an odd cycle

```python
from collections import deque

def odd_cycle(n, edges):
    """The vertices of an odd cycle in order, or None if the graph is bipartite."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    dist, parent = [-1] * n, [-1] * n
    for s in range(n):
        if dist[s] != -1:
            continue
        dist[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if dist[v] == -1:
                    dist[v], parent[v] = dist[u] + 1, u
                    queue.append(v)
                elif dist[v] == dist[u]:              # an edge inside one BFS layer
                    left, right = [u], [v]
                    while left[-1] != right[-1]:      # climb both sides in lockstep
                        left.append(parent[left[-1]])
                        right.append(parent[right[-1]])
                    return left + right[-2::-1]       # u ... w ... v, closed by the edge v-u
    return None

print(odd_cycle(3, [(0, 1), (1, 2), (2, 0)]))                  # [1, 0, 2]
print(odd_cycle(5, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0)]))  # [2, 1, 0, 4, 3]
print(odd_cycle(4, [(0, 1), (1, 2), (2, 3), (3, 0)]))          # None
```

- Lines 18–20: Plain BFS bookkeeping: distance and parent of each newly discovered vertex.
- Lines 21–25: Same layer ⇒ same parity ⇒ conflict. Both chains climb one layer per step, so they meet at their lowest common ancestor `w` after the same number `j` of steps: `2j + 1` vertices in the cycle.
- Line 26: `right[-2::-1]` is the right chain reversed without `w` (its last element), so the result walks `u` up to `w` and down to `v`.

### Listing 3: Iterative DFS colouring

```python
def two_colour_dfs(adj):
    """adj: adjacency lists of an undirected graph. True if bipartite."""
    n = len(adj)
    colour = [-1] * n
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    stack.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True

print(two_colour_dfs([[1, 3], [0, 2], [1, 3], [0, 2]]))   # True
print(two_colour_dfs([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]))   # False
path = [[i - 1, i + 1] for i in range(100_000)]
path[0], path[-1] = [1], [99_998]
print(two_colour_dfs(path))                                 # True
```

- Lines 9–17: Identical to BFS except that the to-do collection is a stack. The colour of each vertex is still forced by the vertex that discovered it, so correctness does not depend on the order.
- Lines 21–23: A path of `10⁵` vertices: no recursion, no limit.

### Listing 4: Union-find: merge all neighbours of each vertex

```python
def bipartite_uf(adj):
    n = len(adj)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for u in range(n):
        for v in adj[u]:
            parent[find(v)] = find(adj[u][0])   # all neighbours of u share one colour
    for u in range(n):
        for v in adj[u]:
            if find(u) == find(v):              # u and its neighbour forced equal
                return False
    return True

print(bipartite_uf([[1, 3], [0, 2], [1, 3], [0, 2]]))          # True
print(bipartite_uf([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]))    # False
```

- Lines 11–13: Same set ⇔ joined by an even-length walk (each union is a 2-edge walk through `u`). All unions are done before any check, so no edge is tested against an incomplete structure.
- Lines 14–17: An edge between two vertices joined by an even walk closes an odd closed walk, which contains an odd cycle.

### Listing 5: Parity union-find: the first edge that breaks bipartiteness

```python
def first_conflict(n, edges):
    """Index of the first edge after which the graph is not bipartite, or -1."""
    parent, size = list(range(n)), [1] * n
    parity = [0] * n                      # colour(x) XOR colour(parent[x])

    def find(x):
        path = []
        while parent[x] != x:
            path.append(x)
            x = parent[x]
        for y in reversed(path):          # nearest the root first
            parity[y] ^= parity[parent[y]]    # parent's parity is already relative to the root
            parent[y] = x
        return x

    for i, (u, v) in enumerate(edges):
        ru, rv = find(u), find(v)
        if ru == rv:
            if parity[u] == parity[v]:    # same colour, joined by an edge
                return i
            continue
        if size[ru] > size[rv]:
            ru, rv = rv, ru
        parent[ru] = rv                   # make colour(u) != colour(v)
        parity[ru] = parity[u] ^ parity[v] ^ 1
        size[rv] += size[ru]
    return -1

print(first_conflict(4, [(0, 1), (2, 3), (1, 2), (3, 0), (0, 2)]))   # 4
print(first_conflict(3, [(0, 1), (1, 2)]))                           # -1
```

- Lines 6–14: Two passes: find the root, then, from the node nearest the root outwards, fold each parent's (already root-relative) parity into the node and point it at the root. A root's own parity is always 0.
- Lines 17–21: Same root: the two colours are already determined relative to each other; equal parities mean the new edge joins equal colours.
- Lines 22–26: Different roots: choose the colour of one whole set relative to the other so that `u` and `v` differ. The formula is the XOR version of weighted union-find's difference formula.
- Line 29: Edges 0–1, 2–3, 1–2, 3–0 form a 4-cycle (fine); 0–2 then joins two vertices of the same colour (triangle 0, 1, 2).

### Listing 6: Maximum bipartite matching: Kuhn's augmenting paths [Advanced]

```python
def max_matching(n_left, n_right, adj):
    """adj[u]: right vertices adjacent to left vertex u. Returns (size, match_right)."""
    match_right = [-1] * n_right          # match_right[v] = left partner of v, or -1

    def try_augment(u, visited):
        for v in adj[u]:
            if v not in visited:
                visited.add(v)
                # v is free, or v's partner can move to another right vertex
                if match_right[v] == -1 or try_augment(match_right[v], visited):
                    match_right[v] = u
                    return True
        return False

    size = 0
    for u in range(n_left):
        if try_augment(u, set()):         # one augmenting path = one more matched edge
            size += 1
    return size, match_right

print(max_matching(3, 3, [[0, 1], [0], [1, 2]]))    # (3, [1, 0, 2])
print(max_matching(3, 2, [[0], [0], [0, 1]]))       # (2, [0, 2])
```

- Lines 5–13: A DFS for an augmenting path from `u`: take a free neighbour, or evict a neighbour's partner if that partner can itself be re-matched. `visited` prevents trying the same right vertex twice in one search.
- Lines 15–19: Each successful search flips one augmenting path, adding one edge. By Berge's theorem, when the searches are done the matching is maximum. `n` searches of `O(n + m)`: `O(n · m)`.
- Line 21: Left 1 can only use right 0, so left 0 is moved from right 0 to right 1, and left 2 takes right 2.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| BFS or DFS 2-colouring | `O(1)` (conflict at once) | `Θ(n + m)` | `Θ(n + m)` | `Θ(n + m)` | Each vertex coloured and queued once; each adjacency list scanned once (degree sum `2m`). It can stop at the first conflict. |
| extract an odd cycle | – | – | `O(n + m)` | `O(n)` | The BFS, plus climbing two parent chains of length at most the BFS depth. |
| union-find (merge neighbours) | – | – | `O((n + m) α(n))` | `Θ(n)` extra | One union per adjacency entry, then one check per entry. |
| parity union-find, edges arriving | – | – | `O(m · α(n))` total | `Θ(n)` | Two finds and `O(1)` work per edge; re-running BFS after every edge would be `O(m(n + m))`. |
| brute force over colourings | – | – | `O(2ⁿ · m)` | `O(n)` | Every one of the `2ⁿ` assignments may be checked against every edge. |
| maximum matching (Kuhn / Hopcroft–Karp) | – | – | `O(n · m)` / `O(m √n)` | `O(n + m)` | At most `n` augmenting-path searches of `O(n + m)` each; Hopcroft–Karp needs only `O(√n)` phases. |

**Theory against practice.** BFS colouring of a random bipartite graph with `n = 10⁵` and `m = 3 × 10⁵` took 0.44 s in CPython, nearly all of it building adjacency lists and the BFS loop itself. Brute force over colourings doubles with each vertex (0.04 / 0.15 / 0.74 s for odd cycles with 15 / 17 / 19 vertices) and is hopeless beyond about 25.

## Worked examples

### Colouring the running example

Run listing 1 on `n = 7` with edges 0–1, 0–3, 1–2, 2–3, 3–4, 5–6.

**Step 1.** `s = 0`: colour 0, queue `[0]`. Pop 0: neighbours 1 and 3 get colour 1. Queue `[1, 3]`.

```text
queue, front to back: [1, 3]
```

**Step 2.** Pop 1: neighbour 0 has colour 0 ≠ 1, fine; 2 gets colour 0. Pop 3: 0 fine, 2 already 0 ≠ 1 fine, 4 gets 0. Queue `[2, 4]`.

```text
queue, front to back: [2, 4]
```

**Step 3.** Pop 2 and 4: all neighbours have colour 1, opposite of theirs. Component done. `s = 5`: colour 0; 6 gets 1.

```text
array: [0, 1, 0, 1, 0, 0, 1]
```

**Step 4.** Result `[0, 1, 0, 1, 0, 0, 1]`: sides `{0, 2, 4, 5}` and `{1, 3, 6}`. Swapping colours in either component gives the other 3 of the `2² = 4` colourings.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5, 6
0 -- 1
0 -- 3
1 -- 2
2 -- 3
3 -- 4
5 -- 6
highlighted nodes: 0, 2, 4, 5
```

**Takeaway:** Each component is coloured from its own start vertex; inside it every colour is forced.

### A conflict and its odd cycle

Run listing 2 on the 5-cycle 0–1, 1–2, 2–3, 3–4, 4–0 and report the cycle it returns.

**Step 1.** BFS from 0: `dist[1] = dist[4] = 1` (parents 0). Pop 1: `dist[2] = 2`, parent 1. Pop 4: `dist[3] = 2`, parent 4.

```text
undirected graph, nodes: 0, 1, 2, 3, 4
0 -- 1
1 -- 2
2 -- 3
3 -- 4
4 -- 0
highlighted nodes: 2, 3
```

**Step 2.** Pop 2: neighbour 1 is one layer up, fine; neighbour 3 has `dist` 2 = `dist[2]`: an edge inside layer 2.

**Step 3.** Climb: left `[2]`, right `[3]` → `[2, 1]`, `[3, 4]` → `[2, 1, 0]`, `[3, 4, 0]`: both end at 0.

**Step 4.** Cycle `[2, 1, 0] + [4, 3]` = `[2, 1, 0, 4, 3]`, closed by the edge 3–2: length `5 = 2 · 2 + 1`. Anyone can check it in `O(5)`: that is the certificate that no 2-colouring exists.

**Takeaway:** A same-layer BFS edge plus the two parent chains to their meeting point is an odd cycle.

### The first edge that breaks bipartiteness

Edges arrive in order 0–1, 2–3, 1–2, 3–0, 0–2 on 4 vertices. Use parity union-find (listing 5) to find the first edge after which the graph is not bipartite.

**Step 1.** 0–1: roots 0 and 1, sizes equal, 0 goes under 1 with parity `0 ⊕ 0 ⊕ 1 = 1`: 0 and 1 differ. 2–3: likewise 2 under 3 with parity 1.

**Step 2.** 1–2: roots 1 and 3, both of size 2 (tie: 1 goes under 3). `parity[1] = parity[1] ⊕ parity[2] ⊕ 1` `= 0 ⊕ 1 ⊕ 1 = 0`: 1 has the same colour as 3, and 2 the other colour. Check: 1 and 2 differ.

```text
array: [1, 3, 3, 3]
```

**Step 3.** 3–0: `find(0)` compresses `0 → 1 → 3`: parity of 0 relative to 3 is `1 ⊕ 0 = 1`; parity of 3 is 0. Same root, parities differ: consistent (the 4-cycle 0, 1, 2, 3 is even).

**Step 4.** 0–2: same root 3; parity of 0 is 1 and parity of 2 is 1. Equal: the edge joins two vertices of the same colour. **Answer: index 4** (it closes the triangle 0, 1, 2).

**Takeaway:** Parity union-find keeps every vertex's colour relative to its root, so a new edge inside a set is checked in near-constant time.

### Largest possible side and the 2ᶜ colourings

For the running example, what is the largest number of vertices that can be put on side `L`, over all proper 2-colourings? Then: why is the answer always "sum over components of the larger colour class"?

**Step 1.** Component `{0, 1, 2, 3, 4}`: classes `{0, 2, 4}` (3) and `{1, 3}` (2). Component `{5, 6}`: classes of 1 and 1.

**Step 2.** Each component's colouring is forced up to a swap, and components are independent: choose for each component which class goes to `L`. Best: `3 + 1 = 4`.

**Step 3.** No colouring can do better: any proper colouring restricted to a component is one of its two forced colourings, so its `L`-part in that component is one of the two classes, at most the larger. Summing over components gives the bound, and choosing the larger class everywhere attains it.

**Step 4.** This "independent choice per component" is what makes the problem easy. If components interacted (a constraint across components), it would become a subset-sum-like choice: [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) territory.

**Takeaway:** Forced colourings per component plus independent swaps between components: `2ᶜ` colourings, and optimisation over them is per component.

## Mistakes and edge cases

### Testing only the component of vertex 0

A single BFS from 0 says nothing about other components; a triangle elsewhere is missed. Loop over all vertices and start a search from every uncoloured one.

### Using a seen set without colours

Reaching an already-visited vertex is normal in any graph with a cycle. Only an edge between two vertices of the **same colour** is a conflict; an edge to a visited vertex of the other colour is fine.

### Building only one direction of each edge

Inputs like "dislikes" pairs are undirected for this purpose. With one-directional lists, components fall apart into separate searches that each restart at colour 0, and the answer becomes wrong. The path 0–1–2 stored only as `1 → 0` and `1 → 2`: the search from 0 sees no neighbours; the search from 1 starts it at colour 0 and finds neighbour 0 also coloured 0, reporting a conflict for a graph that is bipartite. Store both directions.

### "A graph with a cycle is not bipartite"

Only **odd** cycles break bipartiteness. Even cycles (and grids full of 4-cycles) are bipartite. And the converse needs every cycle: one odd cycle anywhere is enough to fail.

### "DFS colours can be compared like BFS layers"

Colour tests work with DFS too, but DFS depths are not distances: a conflict edge may join vertices whose tree depths differ by 2, 4, …. To extract the cycle after a DFS conflict, walk the tree path between the two ends (from the deeper one up to the other), not "climb both sides in lockstep".

### Self-loops, parallel edges, isolated vertices, 1-based labels

- A self-loop makes the graph non-bipartite (colour `v ≠ v`); listing 1 catches it because `colour[v] == colour[u]` with `v = u`.
- Parallel edges are a 2-cycle: even, harmless.
- Isolated vertices are their own components: bipartite, and they double the number of colourings.
- Inputs labelled `1 … n` (possible bipartition): convert once, or allocate `n + 1` slots.

### Not explaining why a conflict proves impossibility

Say it: "inside a component the colouring is forced once one vertex is fixed, so a conflict means no colouring works; equivalently the BFS found an odd cycle." Offer the certificate (the odd cycle) and the cost, `O(V + E)`. Common follow-ups: return the two groups (the colour classes), count colourings (`2ᶜ`), or handle edges arriving online (parity union-find).

## Summary

- **Bipartite:** vertices split into two sides with every edge crossing ⇔ a proper 2-colouring. Trees, even cycles, grids (`(r + c) % 2`) are bipartite; odd cycles and self-loops are not.
- **Test:** BFS (or iterative DFS) from **every** uncoloured vertex; neighbours get the opposite colour; an edge with equal colours ⇒ not bipartite. `O(n + m)`.
- **Forced colouring:** inside a component colours are fixed once one vertex is; so a conflict proves impossibility, and there are `2ᶜ` colourings for `c` components.
- **Theorem:** bipartite ⇔ no odd cycle. (⇒) colours flip on each edge. (⇐) BFS parity colouring; a same-layer edge plus the two parent chains to their meeting point is a cycle of length `2j + 1`.
- **Certificates:** the two colour classes (yes) or an odd cycle (no), both checkable in linear time.
- **Union-find:** merge all neighbours of each vertex (sets = even-walk classes), then check edges; or **parity union-find** for edges arriving online, `O(α(n))` per edge.
- **Matching [Advanced]:** augmenting paths (Berge), Kuhn `O(n · m)`, Hopcroft–Karp `O(m √n)`; König (max matching = min vertex cover) and Hall hold for bipartite graphs.

### Templates

#### BFS 2-colouring (all components)

```python
colour = [-1] * n
for s in range(n):
    if colour[s] != -1:
        continue
    colour[s] = 0
    queue = deque([s])
    while queue:
        u = queue.popleft()
        for v in adj[u]:
            if colour[v] == -1:
                colour[v] = 1 - colour[u]
                queue.append(v)
            elif colour[v] == colour[u]:
                return False          # not bipartite
return True
```

#### Parity union-find edge

```python
ru, rv = find(u), find(v)         # find also makes parity[x] root-relative
if ru == rv:
    conflict = parity[u] == parity[v]
else:
    parent[ru] = rv
    parity[ru] = parity[u] ^ parity[v] ^ 1
```

## Practice problems

### Is the graph bipartite?

- Level: beginner
- Patterns: Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bipartite/#pr-bipartite-is-bipartite

An undirected graph on vertices `0 … n − 1` is given as adjacency lists `graph[u]` (symmetric, no self-loops, possibly disconnected). Return `True` if it is bipartite.

#### Examples

```text
graph = [[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]
=> False

graph = [[1, 3], [0, 2], [1, 3], [0, 2]]
=> True
```

- Triangle 0, 1, 2.
- A 4-cycle: sides {0, 2} and {1, 3}.

#### Constraints

- `1 ≤ n ≤ 100`
- symmetric adjacency lists

#### Hints

1. Colour one vertex 0. What colour must each of its neighbours have?
2. Spread forced colours with BFS; a neighbour with the same colour is a contradiction.
3. Remember the graph may be disconnected.

#### Brute force

Try all `2ⁿ` colourings (small `n` only).

```python
from itertools import product

def is_bipartite(graph):
    n = len(graph)
    for colour in product((0, 1), repeat=n):
        if all(colour[u] != colour[v] for u in range(n) for v in graph[u]):
            return True
    return False
```

Time: `O(2ⁿ · m)`. Space: `O(n)`.

#### Optimized solution

BFS 2-colouring from every uncoloured vertex.

```python
from collections import deque

def is_bipartite(graph):
    colour = [-1] * len(graph)
    for s in range(len(graph)):
        if colour[s] != -1:
            continue
        colour[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in graph[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True
```

Time: `O(n + m)`. Space: `O(n)`.

#### Why it works

Inside each component the colouring is forced once its start vertex is coloured, so a conflict proves no proper colouring exists; if no conflict occurs, every edge was checked from both ends and joins different colours (section D). Starting from every uncoloured vertex covers all components. The brute force is correct by exhaustion.

### Possible bipartition

- Level: easy
- Patterns: Graph BFS, Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bipartite/#pr-bipartite-possible-bipartition

People are labelled `1 … n`. `dislikes[i] = [a, b]` means `a` and `b` must be in different groups. Can everyone be split into two groups?

#### Examples

```text
n = 4, dislikes = [[1, 2], [1, 3], [2, 4]]
=> True

n = 3, dislikes = [[1, 2], [1, 3], [2, 3]]
=> False
```

- Groups {1, 4} and {2, 3}.

#### Constraints

- `1 ≤ n ≤ 2000`
- `0 ≤ len(dislikes) ≤ 10⁴`
- pairs distinct, `a < b`

#### Hints

1. Make each dislike an **undirected** edge. Two groups with no dislike inside a group is a proper 2-colouring.
2. Labels start at 1: allocate `n + 1` lists or subtract 1.

#### Brute force

Try every assignment of people to two groups.

```python
from itertools import product

def possible_bipartition(n, dislikes):
    for group in product((0, 1), repeat=n):
        if all(group[a - 1] != group[b - 1] for a, b in dislikes):
            return True
    return False
```

Time: `O(2ⁿ · m)`. Space: `O(n)`.

#### Optimized solution

Undirected adjacency lists, then iterative DFS colouring of every component.

```python
def possible_bipartition(n, dislikes):
    adj = [[] for _ in range(n + 1)]       # index 0 unused
    for a, b in dislikes:
        adj[a].append(b)
        adj[b].append(a)
    colour = [-1] * (n + 1)
    for s in range(1, n + 1):
        if colour[s] != -1:
            continue
        colour[s] = 0
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    stack.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Why it works

The groups are the two colour classes of a proper 2-colouring of the dislike graph, so the answer is "is it bipartite?". DFS order assigns the same forced colours as BFS (each vertex gets the opposite of the vertex that discovered it), so the exactness argument is unchanged. Both directions of every dislike are stored, so every constraint is checked from both ends.

### Largest possible side

- Level: medium
- Patterns: Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/bipartite/#pr-bipartite-largest-side

Given an undirected graph on `0 … n − 1`, return the largest number of vertices that can be on side `L` in a valid split into two sides (every edge between the sides), or `−1` if the graph is not bipartite.

#### Examples

```text
n = 7, edges = [[0, 1], [0, 3], [1, 2], [2, 3], [3, 4], [5, 6]]
=> 4

n = 3, edges = []
=> 3

n = 3, edges = [[0, 1], [1, 2], [2, 0]]
=> -1
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 2 × 10⁵`

#### Hints

1. How many proper 2-colourings does a connected bipartite graph have?
2. Two, swaps of each other. With `c` components, `2ᶜ`, chosen independently per component.
3. Per component, put the larger colour class on `L`.

#### Brute force

All `2ⁿ` colourings; keep the largest count of colour-0 vertices among the proper ones.

```python
from itertools import product

def largest_side(n, edges):
    best = -1
    for colour in product((0, 1), repeat=n):
        if all(colour[u] != colour[v] for u, v in edges):
            best = max(best, colour.count(0))
    return best
```

Time: `O(2ⁿ · (n + m))`. Space: `O(n)`.

#### Optimized solution

BFS colouring per component, counting both classes; add the larger.

```python
from collections import deque

def largest_side(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n
    total = 0
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0
        counts = [1, 0]                    # sizes of the two classes in this component
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    counts[colour[v]] += 1
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return -1
        total += max(counts)
    return total
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Why it works

Any proper colouring, restricted to a component, is one of that component's two forced colourings, so the component contributes one of its two class sizes to `L`: at most the larger. Components are independent (no edge between them), so choosing the larger class in each simultaneously is a proper colouring, and it attains the sum of the maxima. Non-bipartite graphs have no valid split: `−1`.

### First edge that breaks bipartiteness

- Level: hard
- Patterns: Union-Find
- On the page: https://sanoy24.github.io/dsa-academy-site/bipartite/#pr-bipartite-first-conflict

Edges of an undirected graph on `0 … n − 1` arrive one at a time. Return the index of the first edge after which the graph is no longer bipartite, or `−1` if it stays bipartite. Aim for near-linear time in `m`.

#### Examples

```text
n = 4, edges = [[0, 1], [2, 3], [1, 2], [3, 0], [0, 2]]
=> 4

n = 3, edges = [[0, 1], [1, 2]]
=> -1
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ m ≤ 2 × 10⁵`
- self-loops allowed

#### Hints

1. Re-running BFS after every edge is correct but `O(m(n + m))`.
2. Bipartiteness can only be lost, never regained, as edges are added. Could you binary-search the index? (Yes, `O((n + m) log m)`.) Can you do better?
3. Keep, for each vertex, its colour relative to its union-find root (a parity bit). An edge inside one set is a conflict iff both ends have the same parity.

#### Brute force

After each new edge, test the whole graph so far with BFS colouring.

```python
from collections import deque

def first_conflict(n, edges):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append(v)
        adj[v].append(u)
        colour = [-1] * n
        for s in range(n):
            if colour[s] != -1:
                continue
            colour[s] = 0
            queue = deque([s])
            while queue:
                x = queue.popleft()
                for y in adj[x]:
                    if colour[y] == -1:
                        colour[y] = 1 - colour[x]
                        queue.append(y)
                    elif colour[y] == colour[x]:
                        return i
    return -1
```

Time: `O(m · (n + m))`. Space: `O(n + m)`.

#### Optimized solution

Parity union-find (listing 5): each edge is two finds and an `O(1)` check or link.

```python
def first_conflict(n, edges):
    parent, size, parity = list(range(n)), [1] * n, [0] * n

    def find(x):
        path = []
        while parent[x] != x:
            path.append(x)
            x = parent[x]
        for y in reversed(path):
            parity[y] ^= parity[parent[y]]
            parent[y] = x
        return x

    for i, (u, v) in enumerate(edges):
        ru, rv = find(u), find(v)
        if ru == rv:
            if parity[u] == parity[v]:
                return i
            continue
        if size[ru] > size[rv]:
            ru, rv = rv, ru
        parent[ru] = rv
        parity[ru] = parity[u] ^ parity[v] ^ 1
        size[rv] += size[ru]
    return -1
```

Time: `O(m · α(n))`. Space: `O(n)`.

#### Why it works

**Invariant:** each set is a connected component of the edges so far, and `p(x)`, the XOR of parities from `x` to its root, is `x`'s colour relative to the root in the component's forced colouring (which exists while the graph is bipartite). After `find`, `parity[x]` equals `p(x)` because each node, processed from the root outwards, XORs in its parent's already root-relative parity. **New edge inside a set:** the component's colouring is forced, and the edge is consistent iff the relative colours differ; equal parities mean an odd cycle, so this is the first non-bipartite moment. **Across sets:** linking with `parity[ru] = p(u) ⊕ p(v) ⊕ 1` flips (or not) the whole colouring of `u`'s component so that `u` and `v` differ, which keeps the invariant. Bipartiteness, once lost, cannot return (the odd cycle stays), so the first conflict index is the answer.

### Maximum accepted invitations (bipartite matching)

- Level: interview
- Patterns: Graph DFS, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/bipartite/#pr-bipartite-max-invitations

`grid[i][j] = 1` if boy `i` may invite girl `j`. Each boy invites at most one girl and each girl accepts at most one invitation. Return the maximum number of accepted invitations.

#### Examples

```text
grid = [[1, 1, 1], [1, 0, 1], [0, 0, 1]]
=> 3

grid = [[1, 0, 1, 0], [1, 0, 0, 0], [0, 0, 1, 0], [1, 1, 1, 0]]
=> 3
```

#### Constraints

- `1 ≤ boys, girls ≤ 200`
- entries 0 or 1

#### Hints

1. Boys on one side, girls on the other, an edge for each 1: you want a maximum matching.
2. Greedy (each boy takes his first free girl) can fail: with `[[1, 1], [1, 0]]`, boy 0 taking girl 0 blocks boy 1.
3. When a boy's girls are all taken, try to move one of their current partners to another girl: an augmenting path (Kuhn).

#### Brute force

Backtracking: each boy either invites nobody or one free allowed girl; take the best total.

```python
def maximum_invitations(grid):
    boys, girls = len(grid), len(grid[0])
    taken = [False] * girls

    def best(i):
        if i == boys:
            return 0
        result = best(i + 1)                   # boy i invites nobody
        for j in range(girls):
            if grid[i][j] and not taken[j]:
                taken[j] = True
                result = max(result, 1 + best(i + 1))
                taken[j] = False
        return result

    return best(0)
```

Time: `O((g + 1)ᵇ)` for `b` boys, `g` girls. Space: `O(b + g)`.

#### Optimized solution

Kuhn's algorithm: one augmenting-path DFS per boy.

```python
def maximum_invitations(grid):
    boys, girls = len(grid), len(grid[0])
    partner = [-1] * girls                     # partner[j] = boy matched to girl j

    def augment(i, visited):
        for j in range(girls):
            if grid[i][j] and not visited[j]:
                visited[j] = True
                if partner[j] == -1 or augment(partner[j], visited):
                    partner[j] = i
                    return True
        return False

    return sum(augment(i, [False] * girls) for i in range(boys))
```

Time: `O(b · b · g)` (each search scans the `b × g` grid at most once). Space: `O(b + g)`.

#### Why it works

Accepted invitations are a matching in the bipartite boys–girls graph. Each call `augment(i, …)` is a DFS for an alternating path from boy `i` to a free girl, never visiting a girl twice; if it succeeds, reassigning along the path keeps a matching and adds one edge. By Berge's theorem a matching with no augmenting path is maximum; Kuhn's algorithm ends in such a state because a boy for whom no augmenting path exists at his turn never gains one later (a standard lemma: augmenting does not create new augmenting paths from previously failed vertices). The brute force enumerates every choice per boy, so it is exact but exponential. Recursion depth is at most the number of boys (200), within Python's limit.

Next chapter: [Shortest Paths: The Problem, BFS and 0-1 BFS](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md)
