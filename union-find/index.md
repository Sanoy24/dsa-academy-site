---
title: "Union-Find (Disjoint Set Union)"
description: "Union-find with union by size and path compression: near-constant-time connectivity, why it is fast, and where to use it. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/union-find/
chapter: 55
part: "Graphs"
label: Essential
prerequisites: ["graph-basics","amortized-analysis"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Union-Find (Disjoint Set Union)

Near-constant-time connectivity with path compression and union by rank.

Chapter 55 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Describe the **disjoint-set** ADT (`find`, `union`, `connected`, number of sets) and represent it as a **forest of parent pointers** with one root per set.
- Explain why **quick-find** and **unbalanced quick-union** cost `Θ(n²)` on bad sequences, with concrete sequences and measurements.
- Implement **union by size** (or rank) and **prove** that every tree has height at most `⌊log₂ n⌋`, and that the bound is tight.
- Add **path compression** (or path halving), and state the `O(α(n))` amortized bound for both heuristics together, knowing what it does and does not claim.
- Decide when union-find beats BFS/DFS: **edges arriving over time**, **offline** problems answered by reversing time, cycle detection while adding edges, grouping by equivalences; and know its limits (no deletions, no paths).
- Extend union-find with **weights on parent pointers** to maintain differences or ratios between elements [Advanced].

**Builds on:**

- [Graphs: Vocabulary and Representations](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md): You need connected components and the `O(n + m)` reachability search, which union-find is compared against, plus the habit of mapping labels (strings, coordinates) to integer ids with a dict.
- [Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md): You need the idea of an **amortized** bound: a guarantee on the total cost of every sequence of operations, even when single operations are expensive. Path compression is the course's most famous example; this chapter proves the simpler `O(log n)` worst-case bound and states the amortized one.

## Introduction

A school starts the year with every student alone. Each day the office hears "Ana and Ben are now in the same study group" and the groups merge. Between announcements, teachers ask "are Ana and Dev in the same group?" and "how many groups are there?". Nothing is ever split. Running a full graph search for every question repeats the same work over and over: with 2,000 students and 4,000 announcements, each followed by one question, searching afresh took **3.9 s**; the structure in this chapter answered the same questions in **0.035 s**.

The idea: each group elects a **representative**, and every student remembers someone in their group who is closer to the representative. "Same group?" becomes "same representative?". Merging two groups means one representative starts pointing at the other. Two small rules, merging the smaller group under the larger one and shortcutting the pointers whenever you follow them, make every operation practically constant time.

**Predict:** Five elements 0 … 4 start in separate sets. After union(0, 1), union(2, 3), union(1, 3), how many sets are there?

**Answer:** 2. **2**: `{0, 1, 2, 3}` (the third union joins the sets of 1 and 3) and `{4}`. Each union of two **different** sets lowers the count by exactly one: `5 − 3 = 2`.

## The disjoint-set ADT and the parent forest

A **partition** of `0 … n − 1` splits the elements into non-overlapping sets. The disjoint-set (union-find) structure maintains a partition under two operations:

- `find(x)`: the **representative** of the set containing `x`. Any fixed member will do, as long as every member of the set returns the same one until the set changes. So `connected(a, b)` is `find(a) == find(b)`.
- `union(a, b)`: merge the sets of `a` and `b` (nothing happens if they are already one set). Usually it returns whether a merge happened, and a counter of sets drops by one when it does.

Sets only ever **merge**; nothing is split. That restriction is what makes the structure so fast, and it is also its main limitation (section D, "when").

**The parent forest.** Store each set as a rooted tree in one array: `parent[x]` is the parent of `x`, and a root points to itself. `find(x)` follows parents to the root, which is the representative. `union(a, b)` finds both roots and, if they differ, makes one root the child of the other. This is not a binary tree and not a search tree: children are unordered, and a node may have any number of them. Only the parent pointers exist.

```text
tree, children indented under their parent:
0
  1
  2
    3
```

One set `{0, 1, 2, 3}` as a tree with root 0: `parent = [0, 0, 0, 2]`. `find(3)` walks `3 → 2 → 0`. The element 4 alone would be a second tree of one node with `parent[4] = 4`.

Being in the same set is an **equivalence relation** (reflexive, symmetric, transitive), and union-find maintains the smallest equivalence containing all the pairs announced so far. In graph terms: the sets are exactly the **connected components** of the graph whose edges are the union calls made so far.

## Two naive versions and the sequences that break them

**Quick-find** (listing 1) stores the representative of every element directly: `label[x]`. `find` is `O(1)`, but `union` must relabel every member of one set, which means scanning all `n` labels. The `n − 1` unions `union(0, 1), union(1, 2), …` cost `Θ(n²)` in total. Measured: 0.30 s, 1.17 s, 4.92 s for `n = 2000, 4000, 8000`, four times longer for twice the elements.

**Quick-union** (listing 2) uses the parent forest but links the roots arbitrarily: `parent[find(a)] = find(b)`. Union is now cheap, but trees can become chains. The same sequence `union(i, i + 1)` links `0 → 1 → 2 → … → n − 1`: one tree of height `n − 1`, and `find(0)` walks every element. Calling `find` on every element then costs `0 + 1 + … + (n − 1) = Θ(n²)`: measured 0.14 s, 0.53 s, 2.12 s for the same three sizes.

```text
tree, children indented under their parent:
4
  3
    2
      1
        0 *
* = highlighted
```

Quick-union after `union(0, 1), union(1, 2), union(2, 3), union(3, 4)`: `parent = [1, 2, 3, 4, 4]`, a chain. `find(0)` takes 4 steps; with `n` elements, `n − 1`.

Both failures have the same cause: the structure ignores **how big** the sets are. The fixes are the next two sections. With both of them, the same experiment took 0.0024 s, 0.0067 s and 0.0116 s.

## Union by size (or rank): height at most log₂ n

**Union by size:** keep `size[r]` for every root `r` and always hang the root of the **smaller** tree under the root of the larger one (ties either way). `size` of the new root becomes the sum. This single rule bounds the height.

> **Theorem: with union by size, every node has depth at most ⌊log₂ n⌋**
>
> The depth of a node `x` (number of parent steps to its root) changes only when the root of `x`'s tree is hung under another root, and then it grows by exactly 1. That happens only when `x`'s tree is the smaller one (or equal), so the merged tree has at least **twice** as many nodes as `x`'s old tree. Start: `x`'s tree has 1 node. After its depth has grown `d` times, its tree has at least `2ᵈ` nodes. A tree has at most `n` nodes, so `2ᵈ ≤ n` and `d ≤ log₂ n`; depth is an integer, so `d ≤ ⌊log₂ n⌋`. ∎
>
> **Consequence:** `find` takes `O(log n)` steps in the worst case, and `union` (two finds plus `O(1)`) too. `m` operations cost `O(m log n)`, with no amortization needed.

**The bound is tight.** Merge equal sizes repeatedly: `1 + 1`, then `2 + 2`, then `4 + 4`, … (listing 5). Each round, every node in the losing half gets one level deeper, so with `n = 2ᵏ` the height is exactly `k`: measured 10 for `n = 2¹⁰` and 16 for `n = 2¹⁶`. These trees are **binomial trees**. On random unions the trees are much flatter: 2n random unions gave heights 6, 7 and 9 for `n = 10⁴, 10⁵, 10⁶` (against bounds of 13, 16 and 19).

```text
tree, children indented under their parent:
0
  4
    6
      7 *
    5
  2
    3
  1
* = highlighted
```

The worst case for `n = 8`: after merging `1 + 1`, `2 + 2`, `4 + 4`, node 7 has depth `3 = log₂ 8`. Each time 7 got deeper, its set doubled: 1 → 2 → 4 → 8.

**Union by rank** is the same idea with a different bookkeeping number. `rank[r]` starts at 0; when two roots of equal rank are linked, the new root's rank grows by 1; otherwise the root of larger rank wins and ranks do not change (listing 4). Without compression, rank is exactly the height. By induction, a root of rank `r` has at least `2ʳ` nodes (two rank-`(r − 1)` trees of at least `2ʳ⁻¹` nodes each were linked to make it), so ranks are at most `log₂ n`. Rank needs only small numbers (never above `log₂ n`, so it fits in a byte); size has the bonus of answering "how big is this set?", which many problems want. Either gives the same bounds.

## Path compression and path halving

`find(x)` walks a path `x → p₁ → p₂ → … → root`. Every node on that path has the same root, so we may as well remember it: **path compression** points every node on the path directly at the root (listing 3 does it in two passes: find the root, then re-walk and repoint). The next `find` from any of those nodes takes one step. Compression changes only parent pointers inside one tree, so it never changes which set anything is in.

```text
tree, children indented under their parent:
4
  0 *
  1 *
  2 *
  3 *
* = highlighted
```

The chain of the previous figure after one `find(0)` with path compression: 0, 1, 2 and 3 now point straight at the root 4. The walk cost 4 steps once; the next `find` from any of them costs 1.

**Path halving** (listing 4) is a one-pass alternative: while walking, set `parent[x] = parent[parent[x]]` and step to that grandparent. Each step makes the current node skip a level, so the path roughly halves with each find. It has the same asymptotic guarantees as full compression, needs no second pass and no recursion.

> **Recursive compression and the recursion limit**
>
> The textbook one-liner `if parent[x] != x: parent[x] = find(parent[x])` recurses once per node on the path. With union by size the path is at most `log₂ n ≈ 20` long, so it is fine. **Without** union by size, a chain of 1,000 elements already overflows Python's recursion limit on the very first long find (measured: 900 works, 1000 raises `RecursionError`). Use the iterative two-pass or halving version and you never have to think about it.

**With size and compression together**, finds are so short that measuring them is almost dull: over `10⁶` random unions and `10⁶` random finds (3 million `find` calls including the two inside each union), the average number of parent steps per call was **0.79**. The whole run took 5.7 s of interpreted Python, nearly all of it call overhead rather than walking.

## The α(n) bound: what it says and what it does not

*Advanced/Optional*

**Theorem (Tarjan, 1975; stated without proof).** With union by rank (or size) **and** path compression (or halving), any sequence of `m` operations on `n` elements costs `O(m · α(n))` time, where `α` is the inverse of the Ackermann function. Per operation that is `O(α(n))` **amortized**: individual finds can still take `Θ(log n)` steps, but the total is bounded.

- `α(n)` grows unimaginably slowly. With the definition used in CLRS, `α(n) ≤ 4` for every `n` up to a number far larger than `10⁸⁰`, the estimated number of atoms in the observable universe. In practice, treat it as a constant at most 4, but write `O(α(n))`, not `O(1)`: it is not a constant in theory.
- **It is optimal.** Fredman and Saks (1989) proved that any union-find structure (in the cell-probe model) needs `Ω(α(n))` amortized time per operation. Near-constant is the best possible, not merely the best known.
- **Each heuristic alone is weaker.** Union by size alone: `Θ(log n)` worst case per find (section above, tight). Path compression alone with arbitrary linking: `O(log n)` amortized per operation (Tarjan and van Leeuwen, 1984), not `α(n)`.
- **Rank after compression.** Compression does not update ranks, so `rank` stops being the exact height and is only an upper bound on it. The analysis needs exactly that property, which is why ranks are never decreased.
- A simpler, weaker statement with an elementary proof is `O(log* n)` amortized (Hopcroft and Ullman, 1973), where `log* n` is the number of times `log₂` must be applied to get below 2 (`log* 2⁶⁵⁵³⁶ = 5`).

## When union-find beats BFS/DFS, and when it does not

For one question about a fixed graph ("how many components?"), a BFS or DFS over adjacency lists is already `O(n + m)`, and union-find is `O((n + m) α(n))`: the same in practice, so pick whichever is easier to write. Union-find wins when the graph **changes** between questions:

- **Incremental connectivity (online).** Edges arrive one by one with queries in between. Re-searching costs `O(n + m)` per query; union-find costs `O(α(n))` per edge or query. Measured, `n = 2000`, 4000 edges each followed by one query: 3.94 s against 0.035 s, same answers.
- **Cycle detection while adding undirected edges.** An edge `(u, v)` closes a cycle exactly when `u` and `v` are already connected. This is the heart of Kruskal's minimum spanning tree algorithm ([Minimum Spanning Trees](https://sanoy24.github.io/dsa-academy-site/mst/index.md)) and of practice problem 2.
- **Offline problems: reverse time.** Deletions are what union-find cannot do. But if all operations are known in advance, process them **backwards**: start from the final graph, and each deletion becomes an insertion (listing 6). Similarly, queries with thresholds ("connected using only edges lighter than `L`?") can be sorted and answered while adding edges in order (the mastery challenge).
- **Grouping by equivalences.** "Accounts sharing an email belong to one person", "variables declared equal", "stones in the same row or column": the input is a list of pairs saying "same group". Union them and read off the groups (practice problems 3 and 6).

> **What union-find cannot do**
>
> - **Split a set or delete an edge** online. Fully dynamic connectivity exists (polylogarithmic amortized time) but is far more complex; in interviews, look for an offline reversal instead.
> - **Report a path** between two connected elements: the parent trees are not the graph. Use BFS/DFS with parent pointers.
> - **Directed reachability.** "Same set" is symmetric; `u → v` reachability is not. Union-find on a directed graph answers the wrong question (it computes weakly connected components).
> - **Distances.** It knows only "same component or not". (Weighted union-find, below, tracks a value per element, not path lengths.)

## Weighted union-find: differences, ratios and parity

*Advanced/Optional*

Sometimes the pairs carry information: "`x − y = 3`", "`a / b = 2`", "`u` and `v` have different colours". Store on each parent pointer the relation between a node and its parent: `diff[x] = value(x) − value(parent[x])`. Then the relation between `x` and its root is the **sum** of the diffs along the path, and two elements of the same set are related by `diff_to_root(a) − diff_to_root(b)`. Elements in different sets have no known relation.

- **find with compression** must keep the diffs right: after the parent of `x` has been compressed to point at the root, `diff[x] += diff[parent[x]]` makes `x`'s diff relative to the root as well, and only then is `parent[x]` set to the root (listing 7).
- **union(a, b, d)** records `value(a) − value(b) = d`. If `a` and `b` are already in one set, the new fact is either consistent (`diff[a] − diff[b] == d`) or a contradiction. Otherwise, hang root `ra` under root `rb` with `diff[ra] = d − diff[a] + diff[b]`, which follows from `value(a) = diff[a] + value(ra)` and `value(b) = diff[b] + value(rb)`.
- **Ratios** are the same with products instead of sums (`ratio[x] = value(x) / value(parent)`): practice problem 5, Evaluate Division.
- **Parity** is the same with XOR on bits: `parity[x]` = 1 if `x` and its parent are on different sides. "`u` and `v` differ" is a union with `d = 1`, and a contradiction is an odd cycle. [Bipartite Graphs](https://sanoy24.github.io/dsa-academy-site/bipartite/index.md) builds the bipartiteness test on this.

## See it

```text
array: [0, 0, 0, 2, 4, 4]
```

`parent` after `union(0, 1), union(2, 3), union(1, 3), union(4, 5)` with union by size (listing 3): roots 0 and 4 point to themselves; two sets `{0, 1, 2, 3}` and `{4, 5}`.

```text
tree, children indented under their parent:
4
  3
    2
      1
        0 *
* = highlighted
```

Quick-union with arbitrary linking: `union(i, i + 1)` builds a chain of height `n − 1`.

```text
tree, children indented under their parent:
4
  0 *
  1 *
  2 *
  3 *
* = highlighted
```

The same chain after one `find(0)` with path compression: every node on the path now points at the root.

```text
tree, children indented under their parent:
0
  4
    6
      7 *
    5
  2
    3
  1
* = highlighted
```

The worst case for union by size, `n = 8`: height `3 = log₂ 8`, reached only by merging equal sizes at every round.

## The code

### Listing 1: Quick-find: O(1) find, O(n) union

```python
class QuickFind:
    def __init__(self, n):
        self.label = list(range(n))       # label[x] = representative of x's set

    def find(self, x):
        return self.label[x]

    def union(self, a, b):
        la, lb = self.label[a], self.label[b]
        if la == lb:
            return False
        for i in range(len(self.label)):  # relabel the whole set of a: Θ(n)
            if self.label[i] == la:
                self.label[i] = lb
        return True

qf = QuickFind(5)
qf.union(0, 1)
qf.union(2, 3)
qf.union(1, 3)
print(qf.label)                        # [3, 3, 3, 3, 4]
print(qf.find(0) == qf.find(2))        # True
```

- Lines 3–6: Every element stores its representative directly, so `find` is one array read.
- Lines 8–15: Merging must touch every member of one set, and finding them means scanning all `n` labels. `n − 1` unions cost `Θ(n²)`.

### Listing 2: Quick-union without balancing (degenerates to a chain)

```python
class QuickUnion:
    def __init__(self, n):
        self.parent = list(range(n))      # a root is its own parent

    def find(self, x):
        while self.parent[x] != x:        # walk up to the root
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        self.parent[ra] = rb              # link ROOTS, never a and b themselves
        return True

qu = QuickUnion(5)
for i in range(4):
    qu.union(i, i + 1)
print(qu.parent)            # [1, 2, 3, 4, 4]
print(qu.find(0))           # 4
```

- Lines 5–8: `find` costs the depth of `x`. Nothing keeps depths small.
- Lines 10–15: Linking root to root keeps every element of both sets in the merged tree. Here the old tree always goes under the new singleton, building a chain.
- Lines 19–20: Height 4 with 5 elements: `find(0)` walks the entire set.

### Listing 3: Union by size + path compression (the standard implementation)

```python
class DSU:
    """Disjoint sets over 0..n-1: union by size + path compression."""
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n                # meaningful only at roots
        self.count = n                     # number of sets

    def find(self, x):
        root = x
        while self.parent[root] != root:   # pass 1: find the root
            root = self.parent[root]
        while self.parent[x] != root:      # pass 2: point the path at the root
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                   # already one set
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra                # make ra the larger root
        self.parent[rb] = ra               # smaller tree under the larger
        self.size[ra] += self.size[rb]
        self.count -= 1
        return True

    def connected(self, a, b):
        return self.find(a) == self.find(b)

d = DSU(6)
for a, b in [(0, 1), (2, 3), (1, 3), (4, 5)]:
    d.union(a, b)
print(d.count, d.connected(0, 2), d.connected(0, 4))   # 2 True False
print(d.size[d.find(0)], d.parent)                     # 4 [0, 0, 0, 2, 4, 4]
```

- Lines 8–14: Two passes: locate the root, then re-walk and repoint each node. Line 13 is a simultaneous assignment: the right side (`root`, the old parent) is evaluated first, then `parent[x]` is set and `x` steps to its old parent. Iterative, so no recursion limit.
- Lines 16–25: Find both roots; if equal there is nothing to do. Otherwise hang the smaller tree under the larger and update size and count. Only roots are ever linked, and only at a root is `size` kept up to date.
- Line 33: After the unions, `parent[3]` is still 2: compression happens only along paths that `find` actually walks.

### Listing 4: Union by rank + path halving

```python
class DSURank:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n                # an upper bound on the height of each root's tree

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # path halving: skip a level
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra               # lower rank under higher rank
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1             # equal ranks: the height may grow by one
        return True

r = DSURank(4)
r.union(0, 1)
r.union(2, 3)
r.union(0, 2)
print(r.parent, r.rank)                    # [0, 0, 0, 2] [2, 0, 1, 0]
print(r.find(3), r.parent)                 # 0 [0, 0, 0, 0]
```

- Lines 6–10: Halving: each visited node is repointed to its grandparent, and the walk jumps there. One pass, no recursion.
- Lines 16–20: Rank grows only when two equal ranks meet: a root of rank `r` has at least `2ʳ` nodes, so ranks never exceed `log₂ n`.
- Lines 27–28: `find(3)` halves the path `3 → 2 → 0`: 3 now points at its grandparent 0. Rank of 0 stays 2 even though the height is now 1: after compression, rank is only an upper bound.

### Listing 5: Measuring heights: the log₂ n bound is tight

```python
def height(parent):
    def depth(x):
        d = 0
        while parent[x] != x:
            x, d = parent[x], d + 1
        return d
    return max(depth(x) for x in range(len(parent)))

def build(n, by_size):
    parent, size = list(range(n)), [1] * n
    def find(x):
        while parent[x] != x:              # no compression: we want to see the raw height
            x = parent[x]
        return x
    def union(a, b):
        ra, rb = find(a), find(b)
        if ra == rb:
            return
        if by_size and size[ra] < size[rb]:
            ra, rb = rb, ra
        parent[rb] = ra
        size[ra] += size[rb]
    return parent, union

parent, union = build(16, by_size=True)
step = 1
while step < 16:                           # merge equal sizes: 1+1, 2+2, 4+4, 8+8
    for i in range(0, 16, 2 * step):
        union(i, i + step)
    step *= 2
print(height(parent))                      # 4

parent, union = build(16, by_size=False)
for i in range(15):
    union(i + 1, i)                        # always link the big tree under a new node
print(height(parent))                      # 15
```

- Lines 9–23: `union` hangs `rb` under `ra`; with `by_size`, `ra` is the larger root. No compression, so the measured height is the one the theorem bounds.
- Lines 25–31: Pairing equal sizes is the worst case for union by size: every round deepens half of the nodes by one. `16 = 2⁴` gives height exactly 4.
- Lines 33–36: Without the size rule, `union(i + 1, i)` puts the whole existing tree under the new singleton each time: height `n − 1 = 15`.

### Listing 6: Offline deletions: answer backwards, by insertions

```python
def components_after_deletions(n, edges, deletions):
    """edges are deleted in the order given by 'deletions' (indices into edges).
    Returns the number of components right after each deletion."""
    parent, size = list(range(n)), [1] * n
    count = n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        nonlocal count
        ra, rb = find(a), find(b)
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            count -= 1

    gone = set(deletions)
    for i, (a, b) in enumerate(edges):
        if i not in gone:
            union(a, b)                    # edges that survive every deletion
    answers = []
    for i in reversed(deletions):
        answers.append(count)              # the state right after edges[i] was deleted
        union(*edges[i])                   # step back in time: the edge reappears
    return answers[::-1]

edges = [(0, 1), (1, 2), (2, 3), (3, 0), (4, 5)]
print(components_after_deletions(6, edges, [0, 2, 4, 1]))   # [2, 3, 4, 5]
```

- Lines 23–26: Build the **final** graph first: only the edges that are never deleted.
- Lines 27–31: Walk the deletions from last to first. Before re-adding edge `i`, the structure is exactly the graph right after edge `i` was deleted, so record the count; then add it back. Union-find only ever merges, as it must.
- Line 34: Deleting 0–1 leaves the 4-cycle connected (2 components); deleting 2–3 splits it (3); deleting 4–5 splits the pair (4); deleting 1–2 leaves 5.

### Listing 7: Weighted union-find: maintaining differences [Advanced]

```python
class WeightedDSU:
    """Records facts value(a) - value(b) = d and answers value(a) - value(b) when known."""
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.diff = [0] * n                # value(x) - value(parent[x])

    def find(self, x):
        if self.parent[x] == x:
            return x
        root = self.find(self.parent[x])   # depth <= log2 n thanks to union by size
        self.diff[x] += self.diff[self.parent[x]]   # parent's diff is now relative to root
        self.parent[x] = root
        return root

    def union(self, a, b, d):
        """value(a) - value(b) = d. Returns False if this contradicts earlier facts."""
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return self.diff[a] - self.diff[b] == d
        if self.size[ra] > self.size[rb]:  # keep "ra goes under rb", swapping the fact
            ra, rb, a, b, d = rb, ra, b, a, -d
        self.parent[ra] = rb
        self.diff[ra] = d - self.diff[a] + self.diff[b]
        self.size[rb] += self.size[ra]
        return True

    def difference(self, a, b):
        if self.find(a) != self.find(b):
            return None                    # no known relation
        return self.diff[a] - self.diff[b]

w = WeightedDSU(4)
print(w.union(0, 1, 3), w.union(1, 2, 5))    # True True
print(w.difference(0, 2), w.difference(2, 0), w.difference(0, 3))   # 8 -8 None
print(w.union(0, 2, 8), w.union(0, 2, 7))    # True False
```

- Lines 8–14: Recursion first compresses the parent, so `diff[parent[x]]` is relative to the root; adding it makes `diff[x]` relative to the root too, and then the pointer moves. The order of lines 12 and 13 matters.
- Lines 16–26: Inside one set the fact is checked, not stored. Across sets, the formula for `diff[ra]` follows from writing both values relative to their roots. Swapping `a` and `b` negates `d`, so the larger tree can always become the parent.
- Line 34: `v₀ − v₁ = 3` and `v₁ − v₂ = 5` give `v₀ − v₂ = 8`; nothing links 3.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| quick-find: find / union | `O(1)` / `Θ(n)` | – | `O(1)` / `Θ(n)` | `Θ(n)` | The label is read directly; a union scans all `n` labels to relabel one set. |
| quick-union (no balancing): find | `O(1)` | – | `Θ(n)` | `Θ(n)` | Cost is the depth, and arbitrary linking can build a chain of height `n − 1`. |
| union by size or rank: find / union | `O(1)` | – | `O(log n)` | `Θ(n)` | A node gets deeper only when its set at least doubles, so depth `≤ ⌊log₂ n⌋`; tight for binomial trees. |
| size/rank + compression: `m` operations | – | below 1 parent step per find measured | `O(m · α(n))` total | `Θ(n)` | Tarjan's amortized bound (stated, not proved here); a single find can still cost `Θ(log n)`. |
| count components of a static graph | – | – | `O((n + m) α(n))` | `Θ(n)` | One union per edge; compare BFS/DFS `O(n + m)` with `Θ(n + m)` space for lists. |
| incremental connectivity, `q` queries | – | – | `O((m + q) α(n))` vs `O(q(n + m))` by re-searching | `Θ(n)` | Each edge is one union and each query two finds, instead of a full search per query. |

**Theory against practice.** Measured on the path sequence `union(i, i + 1)` for `n = 2000 / 4000 / 8000`: quick-find 0.30 / 1.17 / 4.92 s, quick-union finds 0.14 / 0.53 / 2.12 s, size + compression 0.0024 / 0.0067 / 0.0116 s. The `α(n)` factor is invisible in measurements; the constant that matters in Python is the cost of a method call, so in hot loops inline `find` or use plain lists and local functions, as the practice solutions do.

## Worked examples

### Unions by size, step by step

Run listing 3 on 6 elements with `union(0, 1)`, `union(2, 3)`, `union(1, 3)`, `union(4, 5)`, `union(5, 4)`. Show `parent`, `size` at the roots and `count` after each.

**Step 1.** `union(0, 1)`: roots 0 and 1, sizes 1 and 1, tie: 1 goes under 0. `parent = [0, 0, 2, 3, 4, 5]`, size(0) = 2, count 5.

```text
array: [0, 0, 2, 3, 4, 5]
```

**Step 2.** `union(2, 3)`: 3 under 2. `parent = [0, 0, 2, 2, 4, 5]`, size(2) = 2, count 4.

**Step 3.** `union(1, 3)`: `find(1) = 0`, `find(3) = 2`; sizes 2 and 2, tie: 2 goes under 0. `parent = [0, 0, 0, 2, 4, 5]`, size(0) = 4, count 3. Element 3 has depth 2: its set doubled twice (1 → 2 → 4).

```text
tree, children indented under their parent:
0
  1
  2
    3
```

**Step 4.** `union(4, 5)`: 5 under 4, count 2. `union(5, 4)`: both finds return 4, already one set: returns `False`, count stays 2. Final `parent = [0, 0, 0, 2, 4, 4]`.

```text
array: [0, 0, 0, 2, 4, 4]
```

**Takeaway:** Only roots are linked; the count drops only when two different roots meet.

### Path compression on a chain

Quick-union left `parent = [1, 2, 3, 4, 4]` (a chain to root 4). Run the two-pass compressing `find(0)` of listing 3, then `find(1)`.

**Step 1.** Pass 1: `0 → 1 → 2 → 3 → 4`, root 4 (4 steps).

```text
tree, children indented under their parent:
4
  3
    2
      1
        0 *
* = highlighted
```

**Step 2.** Pass 2: `parent[0] = 4`, step to 1; `parent[1] = 4`, step to 2; `parent[2] = 4`, step to 3; `parent[3]` is already 4: stop. `parent = [4, 4, 4, 4, 4]`.

```text
tree, children indented under their parent:
4
  0 *
  1 *
  2 *
  3 *
* = highlighted
```

**Step 3.** `find(1)`: one step to 4, nothing left to compress. The expensive walk was paid once; every node it touched is now at depth 1.

**Takeaway:** A long find flattens the path it walks, so it cannot be repeated: that is the intuition behind the amortized bound.

### Why a node's depth can grow only log₂ n times

With union by size on `n = 8`, follow element 7 through the pairing sequence `union(0,1), union(2,3), union(4,5), union(6,7)`, then `union(0,2), union(4,6)`, then `union(0,4)`. Count its depth and the size of its set after each step that moves it.

**Step 1.** `union(6, 7)`: tie, 7 goes under 6. Depth 1, set size 2 (was 1).

**Step 2.** `union(4, 6)`: roots 4 and 6, both size 2, tie: 6 goes under 4. Depth of 7 is now 2, set size 4.

**Step 3.** `union(0, 4)`: both size 4: 4 goes under 0. Depth 3, set size 8. The set doubled every time 7 got deeper; it cannot double a fourth time within 8 elements.

```text
tree, children indented under their parent:
0
  4
    6
      7 *
    5
  2
    3
  1
* = highlighted
```

**Step 4.** If instead a set of size 1 were merged into one of size 4, its member would get deeper but land in a set of 5 ≥ 2 · 1: still at least doubling. The size rule guarantees the doubling in every case, which is the whole proof.

**Takeaway:** Depth +1 ⇒ set size ×2 at least ⇒ depth ≤ log₂ n. Equal sizes at every round are the only way to reach the bound.

### Deletions answered offline by reversing time

Six vertices, edges `e0 = 0–1, e1 = 1–2, e2 = 2–3, e3 = 3–0, e4 = 4–5`, deleted in the order e0, e2, e4, e1. Report the number of components after each deletion, using only unions (listing 6).

**Step 1.** Final graph (after all four deletions): only e3 = 3–0 survives. Start: union(3, 0). Components `{0, 3}, {1}, {2}, {4}, {5}`: count 5.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
3 -- 0
```

**Step 2.** Backwards. Last deletion was e1: record **5**, then add e1 (1–2): count 4. Previous deletion e4: record **4**, add 4–5: count 3.

**Step 3.** Previous e2: record **3**, add 2–3: joins `{1, 2}` and `{0, 3}`, count 2. First deletion e0: record **2**, add 0–1: already connected, count stays 2.

```text
undirected graph, nodes: 0, 1, 2, 3, 4, 5
3 -- 0
1 -- 2
4 -- 5
2 -- 3
```

**Step 4.** Recorded backwards: 5, 4, 3, 2; reversed: **[2, 3, 4, 5]**. Each answer is the count of the graph at that moment, but every operation the structure performed was a merge. Cost `O((m + k) α(n))` for `k` deletions, against a full search after each deletion.

**Takeaway:** If union-find needs to delete, check whether the whole input is known in advance: then run time backwards and deletions become unions.

## Mistakes and edge cases

### Linking the elements instead of their roots

`parent[a] = b` instead of `parent[find(a)] = find(b)` can **cut** `a` out of its old set. Counterexample: `union(0, 1)` sets `parent[0] = 1`; then `union(0, 2)` sets `parent[0] = 2`, and 0 and 1 are no longer connected. Always link root to root.

### Comparing parents instead of roots

`parent[a] == parent[b]` is not "same set": with `parent = [0, 0, 0, 2]`, elements 1 and 3 are in one set but have parents 0 and 2. Compare `find(a) == find(b)`. Likewise, after all unions, count sets by counting roots (`parent[x] == x`) or keep `count`, not by counting distinct `parent` values.

### Updating size on the wrong root, or decrementing count for no merge

After `parent[rb] = ra`, it is `size[ra]` that grows. And `count -= 1` belongs after the "already the same root?" check; decrementing on every call makes `union(0, 1), union(1, 0)` report `n − 2` sets.

### "Union-find is O(1)"

With both heuristics it is `O(α(n))` **amortized**: constant for all practical purposes, but neither worst-case per operation (one find can take `Θ(log n)`) nor a true constant. With only one heuristic it is `O(log n)`. Say "near-constant amortized, inverse Ackermann".

### "Union-find can replace BFS/DFS everywhere"

It cannot give paths or distances, cannot handle directed reachability, and cannot delete. For one static connectivity question both are `O(n + m)`-ish; use what is simpler. Its advantage is edges arriving between questions.

### Labels, coordinates and unknown n

- Elements that are strings or coordinates: map them to ids with a dict on first sight, or use dict-based `parent` with `parent.setdefault(x, x)` inside `find`.
- Self-pairs `union(x, x)` must be harmless (they are: same root).
- Isolated elements are still sets: initialise all `n`, or a dict-based structure will miss them when counting.

### Recursive find without union by size

The recursive compressing find on an unbalanced chain recurses once per node: with 1,000 elements it already raises `RecursionError`. Either balance (depth ≤ 20 for `n ≤ 10⁶`) or write `find` iteratively.

### Not saying why union-find instead of a search

Say the reason: "edges arrive online and we query between them", "we only ever merge groups", or "we sort the edges/queries and add them in order". Then the cost: "union by size plus path compression, `O(α(n))` amortized per operation, `O(n)` space". If the interviewer asks about deleting, answer with the offline reversal or admit that union-find does not support it.

## Summary

- **ADT:** partition of `0 … n − 1` under `find` (representative), `union` (merge), `connected`, count. Sets only merge. Sets = components of the graph of unions so far.
- **Parent forest:** `parent[x]`, roots point to themselves; always link **roots** (`parent[find(a)] = find(b)`), compare `find`s, never parents.
- **Naive:** quick-find `Θ(n)` per union; quick-union chains, `Θ(n)` per find. Path sequence `n = 8000`: 4.92 s / 2.12 s vs 0.0116 s with both fixes.
- **Union by size/rank:** smaller under larger; depth grows only when the set doubles ⇒ height `≤ ⌊log₂ n⌋`, tight (binomial trees from equal-size merges).
- **Path compression / halving:** repoint the walked path at the root (or grandparents); iterative to avoid the recursion limit. Both heuristics: `O(m · α(n))` total, amortized, optimal; `α(n) ≤ 4` in practice.
- **Use it** for online merges and queries, the edge that closes a cycle, equivalence grouping, offline sweeps (sort by threshold) and reversed deletions. **Not** for paths, distances, directed reachability, online deletions.
- **Weighted:** store value(x) relative to parent (difference, ratio, parity); fix the weight before moving the pointer in `find`; check consistency inside one set.

### Templates

#### Union-find (size + halving)

```python
parent, size = list(range(n)), [1] * n

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return False
    if size[ra] < size[rb]:
        ra, rb = rb, ra
    parent[rb] = ra
    size[ra] += size[rb]
    return True
```

#### Offline threshold sweep

```python
edges.sort(key=lambda e: e[2])
order = sorted(range(len(queries)), key=lambda i: queries[i][2])
j = 0
for i in order:
    p, q, limit = queries[i]
    while j < len(edges) and edges[j][2] < limit:
        union(edges[j][0], edges[j][1])
        j += 1
    answer[i] = find(p) == find(q)
```

## Practice problems

### Number of connected components

- Level: beginner
- Patterns: Union-Find, Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/union-find/#pr-union-find-count-components

Given `n` vertices `0 … n − 1` and a list of undirected `edges`, return the number of connected components.

#### Examples

```text
n = 5, edges = [[0, 1], [1, 2], [3, 4]]
=> 2

n = 5, edges = [[0, 1], [1, 2], [2, 3], [3, 4]]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 2000`
- `0 ≤ len(edges) ≤ 5000`
- edges may repeat

#### Hints

1. Start with `n` sets, one per vertex. What does each edge do to the number of sets?
2. An edge between two different sets merges them: count drops by 1. An edge inside one set changes nothing.

#### Brute force

Build adjacency lists and count how many searches are needed to cover every vertex.

```python
def count_components(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * n
    components = 0
    for s in range(n):
        if not seen[s]:
            components += 1
            seen[s] = True
            stack = [s]
            while stack:
                u = stack.pop()
                for v in adj[u]:
                    if not seen[v]:
                        seen[v] = True
                        stack.append(v)
    return components
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Optimized solution

Union-find: start with `n` and subtract one per successful union.

```python
def count_components(n, edges):
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    count = n
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            count -= 1
    return count
```

Time: `O(n + m · α(n))`. Space: `O(n)`.

#### Why it works

Invariant: after processing a prefix of the edges, the sets are exactly the components of the graph made of that prefix, and `count` is their number. Adding an edge `a`–`b` merges the components of `a` and `b` if they differ (count − 1) and changes nothing otherwise. After all edges, the sets are the components. Both solutions are linear in practice; union-find needs only `O(n)` memory (no adjacency lists) and processes edges in a stream.

### Redundant connection

- Level: easy
- Patterns: Union-Find
- On the page: https://sanoy24.github.io/dsa-academy-site/union-find/#pr-union-find-redundant-connection

A tree on vertices `1 … n` had one extra edge added, giving `n` edges. Return an edge whose removal leaves a tree; if several qualify, return the one that appears **last** in the input.

#### Examples

```text
edges = [[1, 2], [1, 3], [2, 3]]
=> [2, 3]

edges = [[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]
=> [1, 4]
```

#### Constraints

- `3 ≤ n ≤ 1000`
- no repeated edges
- the graph is connected

#### Hints

1. Add the edges one by one. Which edge first creates a cycle?
2. An edge creates a cycle exactly when its endpoints are already connected: a union-find query.
3. Why is the first such edge also the last cycle edge in the input?

#### Brute force

From the last edge backwards, remove it and test whether the remaining `n − 1` edges connect all vertices.

```python
def find_redundant_connection(edges):
    n = len(edges)
    for skip in range(n - 1, -1, -1):
        adj = [[] for _ in range(n + 1)]
        for i, (a, b) in enumerate(edges):
            if i != skip:
                adj[a].append(b)
                adj[b].append(a)
        seen, stack = {1}, [1]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if len(seen) == n:             # n - 1 edges connecting n vertices: a tree
            return edges[skip]
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Union the edges in order; return the first edge whose endpoints already share a root.

```python
def find_redundant_connection(edges):
    parent = list(range(len(edges) + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            return [a, b]              # a and b were already connected: this edge closes the cycle
        parent[ra] = rb
```

Time: `O(n · α(n))` (here `O(n log n)` without union by size). Space: `O(n)`.

#### Why it works

A connected graph with `n` vertices and `n` edges has exactly one cycle, and removing an edge leaves a tree exactly when that edge is on the cycle. Processing edges in input order, the forest stays acyclic until the first edge whose endpoints are already connected: that edge closes the cycle, so all other cycle edges came before it, making it the **last** cycle edge in the input, which is the required answer. (The optimized code links without size for brevity; path halving alone already keeps it at `O(log n)` amortized per operation.)

### Accounts merge

- Level: medium
- Patterns: Union-Find, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/union-find/#pr-union-find-accounts-merge

Each account is `[name, email1, email2, …]`. Two accounts belong to the same person if they share an email (and then have the same name). Merge accounts transitively and return each person as `[name, *emails in sorted order]`. Return the list sorted (by name, then emails) so the answer is unique.

#### Examples

```text
accounts = [["John", "a@m", "b@m"], ["John", "c@m"], ["John", "b@m", "d@m"], ["Mary", "e@m"]]
=> [["John", "a@m", "b@m", "d@m"], ["John", "c@m"], ["Mary", "e@m"]]
```

#### Constraints

- `1 ≤ len(accounts) ≤ 1000`
- `2 ≤ len(account) ≤ 10`
- emails are unique strings

#### Hints

1. Same person is an equivalence: shared email links two accounts, and it is transitive.
2. Union account indices: for each email, remember the first account that had it; union later accounts with that one.
3. Group emails by the root of their account, sort, prepend the name.

#### Brute force

Graph of accounts with an edge when two accounts share an email (all pairs compared), then DFS components.

```python
def accounts_merge(accounts):
    k = len(accounts)
    sets = [set(acc[1:]) for acc in accounts]
    adj = [[j for j in range(k) if j != i and sets[i] & sets[j]] for i in range(k)]
    seen, result = [False] * k, []
    for s in range(k):
        if seen[s]:
            continue
        seen[s] = True
        stack, emails = [s], set()
        while stack:
            u = stack.pop()
            emails |= sets[u]
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    stack.append(v)
        result.append([accounts[s][0]] + sorted(emails))
    return sorted(result)
```

Time: `O(k² · a)` for `k` accounts of up to `a` emails. Space: `O(k²)`.

#### Optimized solution

Union-find over account indices, using a dict email → first account index.

```python
def accounts_merge(accounts):
    parent = list(range(len(accounts)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    owner = {}                          # email -> first account index that listed it
    for i, acc in enumerate(accounts):
        for email in acc[1:]:
            if email in owner:
                parent[find(i)] = find(owner[email])
            else:
                owner[email] = i
    groups = {}
    for email, i in owner.items():
        groups.setdefault(find(i), []).append(email)
    return sorted([accounts[root][0]] + sorted(emails) for root, emails in groups.items())
```

Time: `O(E log E)` for `E` emails in total (sorting dominates). Space: `O(E)`.

#### Why it works

Two accounts must end up together exactly when a chain of shared emails connects them: the connected components of the "shares an email" graph. The optimized code adds, for each repeated email, an edge from the current account to the first account with that email; every pair of accounts sharing an email is then connected through that first account, so the components are the same as with all pairwise edges, but there are only `E` unions instead of `k²` comparisons. Each email is assigned to exactly one account (its first owner) and so to exactly one group.

### Number of islands II (land added over time)

- Level: medium
- Patterns: Union-Find, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/union-find/#pr-union-find-islands-ii

An `R × C` grid starts as water. `positions[i] = [r, c]` turns cell `(r, c)` into land (a position may repeat). After each addition, report the number of islands (groups of land connected up, down, left or right).

#### Examples

```text
R = 3, C = 3, positions = [[0, 0], [0, 1], [1, 2], [2, 1]]
=> [1, 1, 2, 3]

R = 1, C = 3, positions = [[0, 0], [0, 2], [0, 1], [0, 1]]
=> [1, 2, 1, 1]
```

#### Constraints

- `1 ≤ R, C ≤ 10⁴`
- `1 ≤ len(positions) ≤ 10⁴`
- `R · C ≤ 10⁴`

#### Hints

1. A new land cell is a new island, then it may merge with up to four neighbouring islands.
2. Each merge of two different islands lowers the count by one: union-find over cell ids `r · C + c`.
3. A repeated position must not add an island again.

#### Brute force

After each addition, count islands from scratch by flood fill.

```python
def num_islands2(R, C, positions):
    land, out = set(), []
    for r, c in positions:
        land.add((r, c))
        seen, islands = set(), 0
        for cell in land:
            if cell in seen:
                continue
            islands += 1
            seen.add(cell)
            stack = [cell]
            while stack:
                x, y = stack.pop()
                for nb in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if nb in land and nb not in seen:
                        seen.add(nb)
                        stack.append(nb)
        out.append(islands)
    return out
```

Time: `O(k · RC)` for `k` additions. Space: `O(RC)`.

#### Optimized solution

Union-find over cell ids; each addition is one new set plus up to four unions.

```python
def num_islands2(R, C, positions):
    parent = {}
    size = {}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    count, out = 0, []
    for r, c in positions:
        cell = r * C + c
        if cell not in parent:
            parent[cell], size[cell] = cell, 1
            count += 1                       # a new island of one cell
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                nb = nr * C + nc
                if 0 <= nr < R and 0 <= nc < C and nb in parent:
                    ra, rb = find(cell), find(nb)
                    if ra != rb:
                        if size[ra] < size[rb]:
                            ra, rb = rb, ra
                        parent[rb] = ra
                        size[ra] += size[rb]
                        count -= 1           # two islands became one
        out.append(count)
    return out
```

Time: `O(k · α(RC))`. Space: `O(k)`.

#### Why it works

Invariant: the sets are exactly the islands of the land added so far, and `count` is their number. A new cell is a new island (+1); each neighbouring island it touches is merged with it, and each merge of two distinct sets is `−1`. Neighbours already merged through an earlier union share a root and are not counted twice. The bounds check comes before the id is used, so `r · C + c` never aliases a cell in another row (without it, `(0, −1)` would map to `−1` and `(1, −1)` to cell `(0, C − 1)`). A repeated position is skipped entirely.

### Evaluate division (ratio union-find)

- Level: hard
- Patterns: Union-Find, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/union-find/#pr-union-find-evaluate-division

`equations[i] = [a, b]` with `values[i] = k` means `a / b = k` (`k > 0`). For each query `[c, d]` return `c / d` if it can be determined, else `−1.0`. Variables are strings; a variable not mentioned in any equation is unknown, even in `x / x`. (Tests round answers to 5 decimals.)

#### Examples

```text
equations = [["a", "b"], ["b", "c"]], values = [2.0, 3.0], queries = [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]]
=> [6.0, 0.5, -1.0, 1.0, -1.0]
```

#### Constraints

- `1 ≤ len(equations) ≤ 20`
- `1 ≤ len(queries) ≤ 20`
- equations are consistent

#### Hints

1. Think of a graph: edge `a → b` with weight `k` and `b → a` with weight `1/k`. A query multiplies weights along a path.
2. Union-find alternative: store `ratio[x] = value(x) / value(parent(x))`. Then `value(x) / value(root)` is the product along the path.
3. Union `a` and `b` with `a / b = k`: if `ra` goes under `rb`, `ratio[ra] = k · ratio[b] / ratio[a]` (after compressing both).

#### Brute force

Build the weighted graph and, for each query, search from `c` multiplying weights until `d` is reached.

```python
def calc_equation(equations, values, queries):
    graph = {}
    for (a, b), k in zip(equations, values):
        graph.setdefault(a, []).append((b, k))
        graph.setdefault(b, []).append((a, 1.0 / k))
    out = []
    for c, d in queries:
        if c not in graph or d not in graph:
            out.append(-1.0)
            continue
        seen, stack, answer = {c}, [(c, 1.0)], -1.0
        while stack:
            u, prod = stack.pop()       # prod = value(c) / value(u)
            if u == d:
                answer = prod
                break
            for v, k in graph[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append((v, prod * k))
        out.append(answer)
    return out
```

Time: `O(q · (V + E))`. Space: `O(V + E)`.

#### Optimized solution

Weighted union-find with multiplicative ratios to the parent, compressed during find.

```python
def calc_equation(equations, values, queries):
    parent, ratio = {}, {}              # ratio[x] = value(x) / value(parent[x])

    def find(x):
        if parent[x] != x:
            p = parent[x]
            root = find(p)
            ratio[x] *= ratio[p]        # now relative to the root
            parent[x] = root
        return parent[x]

    for (a, b), k in zip(equations, values):
        for v in (a, b):
            if v not in parent:
                parent[v], ratio[v] = v, 1.0
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb             # value(ra)/value(rb) = k * ratio[b] / ratio[a]
            ratio[ra] = k * ratio[b] / ratio[a]
    out = []
    for c, d in queries:
        if c not in parent or d not in parent or find(c) != find(d):
            out.append(-1.0)
        else:
            out.append(ratio[c] / ratio[d])
    return out
```

Time: `O((E + q) log V)` amortized (no union by size here). Space: `O(V)`.

#### Why it works

Invariant: `ratio[x] = value(x) / value(parent[x])` for some assignment of values consistent with all equations so far. After `find(x)`, `x` points at its root and `ratio[x] = value(x) / value(root)`, because the parent's ratio was made relative to the root first and ratios multiply along a path. For `a / b = k` in different sets: `value(a) = ratio[a] · value(ra)` and `value(b) = ratio[b] · value(rb)`, so `value(ra) / value(rb) = k · ratio[b] / ratio[a]`, which is what is stored. A query in one set is `value(c)/value(d) = ratio[c] / ratio[d]`; in different sets no equation relates them, so the answer is unknown. The DFS brute force multiplies the same factors along a path, so the two agree up to floating-point rounding. (Recursion depth stays tiny for 20 equations; add union by size for large inputs.)

### Most stones removed with the same row or column

- Level: interview
- Patterns: Union-Find, Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/union-find/#pr-union-find-most-stones-removed

Stones lie at distinct integer points `stones[i] = [x, y]`. A stone may be removed if another stone **still present** shares its row or its column. Return the maximum number of stones that can be removed.

#### Examples

```text
stones = [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1], [2, 2]]
=> 5

stones = [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]]
=> 3

stones = [[0, 0]]
=> 0
```

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ x, y ≤ 10⁴`
- points distinct

#### Hints

1. Join two stones if they share a row or a column. What happens inside one connected component?
2. Claim: a component of size `s` can be reduced to exactly 1 stone, never to 0. So the answer is `n − (number of components)`.
3. To avoid comparing all pairs, union **rows and columns** instead of stones: each stone unions its row `x` with its column `y` (kept apart, e.g. as `("r", x)` and `("c", y)`).

#### Brute force

Compare all pairs of stones to build the graph, count components with DFS, return `n −` components.

```python
def remove_stones(stones):
    n = len(stones)
    seen, components = [False] * n, 0
    for s in range(n):
        if seen[s]:
            continue
        components += 1
        seen[s] = True
        stack = [s]
        while stack:
            u = stack.pop()
            for v in range(n):
                if not seen[v] and (stones[u][0] == stones[v][0] or stones[u][1] == stones[v][1]):
                    seen[v] = True
                    stack.append(v)
    return n - components
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Union-find over rows and columns: each stone joins its row with its column; components = number of distinct roots among the used rows/columns.

```python
def remove_stones(stones):
    parent = {}

    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for x, y in stones:
        parent[find(('r', x))] = find(('c', y))   # the stone links its row and its column
    roots = {find(key) for key in parent}
    return len(stones) - len(roots)
```

Time: `O(n · α(n))` amortized (here `O(n log n)` without size). Space: `O(n)`.

#### Why it works

**At least 1 stone stays per component.** A removal needs a partner in the same row or column that stays, and that partner is in the same component; so the last stone of a component can never be removed. **Exactly 1 can stay.** Take a spanning tree of the component (e.g. a DFS tree) and remove stones in **postorder** (children before parents), leaving the root: when a stone is removed, its tree parent is still present and shares its row or column. So the answer is `n −` (number of components).

**Rows and columns instead of stones.** Two stones are in one component exactly when their rows/columns are connected through stones: a stone at `(x, y)` is an edge between row node `x` and column node `y`, and two stones sharing a row share an endpoint. So stone components correspond one-to-one to components of the row–column graph that contain an edge, and every row/column key in `parent` belongs to some stone. Tagging rows and columns keeps row 3 and column 3 apart.

Next chapter: [Bipartite Graphs](https://sanoy24.github.io/dsa-academy-site/bipartite/index.md)
