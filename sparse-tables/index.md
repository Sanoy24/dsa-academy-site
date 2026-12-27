---
title: "Sparse Tables"
description: "Answer range minimum queries in O(1) with a sparse table, and extend the idea to binary lifting and lowest common ancestor. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/sparse-tables/
chapter: 86
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["prefix-sums","dp-foundations"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Sparse Tables

O(1) range-minimum queries on static arrays.

Chapter 86 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Build a sparse table (answers for all blocks of length `2ᵏ`) in `O(n log n)`, as a small dynamic program.
- Answer range minimum queries on a **static** array in `O(1)` with two overlapping blocks, and **prove** that the overlap is harmless.
- State the exact requirement (associative and **idempotent**), and show with a counterexample why sums and XOR break.
- Handle other associative merges with disjoint blocks: `O(log n)` by powers of two, or `O(1)` with a disjoint sparse table.
- Use the same doubling idea on a tree (**binary lifting**) to find `k`-th ancestors and lowest common ancestors, with proof.
- Reduce the lowest common ancestor to a range minimum over an **Euler tour**.
- Choose between prefix sums, a sparse table, a Fenwick tree and a segment tree from the requirements.

**Builds on:**

- [Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md): You need the principle "precompute once, then answer every query from a few stored values", and its limit: `P[r] − P[l]` needs an inverse, which minimum does not have. The sparse table is the static structure for minimum.
- [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md): You need to define a table entry in words, write a recurrence from smaller entries and fill the table in a valid order. The build of this chapter is exactly that, with the block length as the size of the subproblem.

## Introduction

A weather archive holds one temperature per hour for eleven years, about `10⁵` numbers that will never change. Visitors ask for the coldest temperature between any two moments. Scanning the range takes thousands of steps per question. A [segment tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) needs about 17 levels. But the data is **frozen**, so we may prepare as much as we like. Can a question be answered in a constant number of steps?

Storing the answer for every possible range would need `n²/2 = 5 · 10⁹` entries. The trick is to store only the ranges whose length is a power of two. Any range can then be **covered** by just two of them, laid from its two ends. They will usually overlap in the middle. For a minimum that does not matter: looking at a temperature twice does not make it colder.

Measured on `10⁵` numbers and `10⁵` random ranges: an iterative segment tree took 0.31 s, a sparse table 0.026 s. (Scanning slices took 0.62 s for only 2,000 of the ranges.)

**Predict:** You want to cover a range of 13 elements with two blocks of equal length, a power of two, that stay inside the range. How long is each block?

**Answer:** 8. **8**: the largest power of two that fits into 13. One block starts at the left end, one ends at the right end. Together they have length 16, so they overlap in 3 elements. Blocks of length 4 would leave a gap.

## The table: all blocks of length 2ᵏ

Let `table[k][i]` be the minimum of the block of length `2ᵏ` starting at `i`, that is of `a[i : i + 2ᵏ]`. Row 0 is the array itself. A block of length `2ᵏ` consists of two neighbouring blocks of half the length:

```text
table[k][i] = min(table[k − 1][i], table[k − 1][i + 2ᵏ⁻¹])
```

The two halves of the block, both from the previous row.

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
highlighted (row, column): (0, 4) (0, 5) (1, 3) (1, 5) (2, 3)
```

The table for `a = [5, 2, 4, 7, 1, 3, 6, 8]`. Rows are `k = 0, 1, 2, 3`. `table[2][3]` = 1 covers `a[3:7]` and comes from `table[1][3]` = 1 and `table[1][5]` = 3. Dots: the block would leave the array.

**Correct** by induction on `k`: the two halves are disjoint, neighbouring and together exactly the block. **Order:** row by row, since each row uses only the previous one. This is a dynamic program whose subproblems are the blocks.

**Size.** Row `k` has `n − 2ᵏ + 1` entries and exists while `2ᵏ ≤ n`, so there are `⌊log₂ n⌋ + 1` rows with at most `n` entries each. Build time and memory are `Θ(n log n)`. For `n = 10⁵` that is 17 rows and 1.57 million entries.

**Static only.** One changed element lies in up to `2ᵏ` blocks of row `k`, which adds up to `Θ(n)` entries over all rows. If the array changes, use a [segment tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md).

## The O(1) query, and why the overlap is harmless

For a query `a[l:r]` with length `m = r − l ≥ 1`, let `k = ⌊log₂ m⌋`. Take the block of length `2ᵏ` that **starts at `l`** and the one that **ends at `r`**:

```text
min(a[l:r]) = min(table[k][l], table[k][r − 2ᵏ])
```

In Python, `k` is `(r - l).bit_length() - 1`: exact integer arithmetic, no floating-point logarithm.

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
highlighted (row, column): (2, 1) (2, 3)
```

`a[1:7]` has length 6, so `k = 2`: `table[2][1]` covers `a[1:5]` and `table[2][3]` covers `a[3:7]`. Both contain `a[3]` and `a[4]`.

> **Theorem: the query is correct for every associative and idempotent merge**
>
> A merge `∘` is **idempotent** if `x ∘ x = x`. Minimum, maximum, gcd, bitwise AND and OR, and set union are.
>
> **The two blocks cover the range.** By the choice of `k`, `2ᵏ ≤ m < 2ᵏ⁺¹`. So both blocks lie inside the range, and since `2 · 2ᵏ > m`, the first one ends after the second one begins.
>
> **The overlap does nothing.** Split the range into three consecutive parts: the elements only in the first block, those in both, and those only in the second. Let their merges be `X`, `M` and `Y` (an empty part is simply left out). The first block has the value `X ∘ M`, the second `M ∘ Y`. By associativity
>
> ```text
> (X ∘ M) ∘ (M ∘ Y) = X ∘ (M ∘ M) ∘ Y = X ∘ M ∘ Y
> ```
>
> which is the merge of the whole range. ∎ Commutativity was not needed.

> **Sums and XOR break**
>
> For `[1, 2, 3]` the blocks are `[1, 2]` and `[2, 3]`. Sum: `3 + 5 = 8` instead of 6, because the 2 is counted twice. XOR: `(1 ⊕ 2) ⊕ (2 ⊕ 3) = 1 ⊕ 3 = 2` instead of 0, because the 2 cancels itself. When the length is a power of two the two blocks are the **same** block, and the sum is exactly doubled. So even such a test reveals the mistake.

For sums and XOR there is no loss: they have an inverse, so [prefix sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) already answer in `O(1)` with only `n + 1` entries. Minimum and gcd have no inverse but are idempotent. The two techniques complement each other.

## Merges with neither property: disjoint blocks

*Advanced/Optional*

Matrix products, function composition or "maximum subarray" summaries are associative but neither idempotent nor (in general) invertible. Two methods still work on static data, because their blocks never overlap.

**Powers of two from the left**, `O(log n)` per query (listing 2). Write the length in binary, for example `13 = 8 + 4 + 1`, and walk: a block of 8, then a block of 4, then one of 1. One table lookup per set bit. The same table as before is used, only the query differs.

**The disjoint sparse table**, `O(1)` per query (listing 3). Pad to a power of two. At level `h`, cut the array into blocks of length `2ʰ⁺¹` and store, from the **middle** of each block outwards, the merge of the elements from position `i` to the middle: suffixes on the left half, prefixes on the right half.

> **Why one look at l XOR r finds the right level**
>
> Take the first and the last index `l < r` of the range (inclusive here). Let `h` be the highest bit in which they differ. Above bit `h` they agree, so both lie in the same block of length `2ʰ⁺¹`. In bit `h`, `l` has 0 and `r` has 1, so `l` is in the left half and `r` in the right half. The range is therefore (from `l` to the middle) followed by (from the middle to `r`), and both pieces are stored at level `h`. They are disjoint and in order, so any associative merge works. ∎

The highest differing bit is `(l ^ r).bit_length() - 1`. For `l = r` the answer is the element itself.

## Searching with the table

*Advanced/Optional*

"How far can I extend a range starting at `l` so that a property still holds?" If the property can only be lost and never regained as the range grows ("all values are at least `x`", "the gcd is still a multiple of `k`"), try the block lengths from large to small and accept a block whenever the property survives:

```python
def extend(table, n, l, x):
    """Largest r such that all of a[l:r] is >= x. table = sparse table for min."""
    r = l
    for k in range(len(table) - 1, -1, -1):
        if r + (1 << k) <= n and table[k][r] >= x:
            r += 1 << k
    return r

table = [[5, 2, 4, 7, 1, 3, 6, 8], [2, 2, 4, 1, 1, 3, 6], [2, 1, 1, 1, 1], [1]]
print(extend(table, 8, 0, 2), extend(table, 8, 5, 3), extend(table, 8, 1, 3))   # 4 8 1
```

**Why each length is tried only once.** Let the true extension have length `L`. The loop builds `L` from its highest binary digit down: a block of length `2ᵏ` is accepted exactly when `2ᵏ` still fits into what is left of `L`. After step `k` less than `2ᵏ` is left. (At the start `L ≤ n < 2^(number of rows)`.) So the cost is `O(log n)`, against `O(log n)` separate queries for a binary search, which is the same order but does more work per step.

This "try powers of two from large to small" is the pattern behind the `k`-th item in a [Fenwick tree](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md), behind binary lifting below, and behind many functions of the form "the last position where … still holds".

## Binary lifting: the same table on a tree

Replace "the block of length `2ᵏ` starting at `i`" by "the node reached from `v` after `2ᵏ` steps to the parent". Let `up[k][v]` be the `2ᵏ`-th ancestor of `v`. Two jumps of `2ᵏ⁻¹` make one of `2ᵏ`:

```text
up[k][v] = up[k − 1][ up[k − 1][v] ]
```

Let the root be its own parent, so that jumps beyond the root stay there. With `⌈log₂ n⌉` rows (at least one), the table takes `O(n log n)` time and memory. The **`k`-th ancestor** is found by writing `k` in binary and making one jump per set bit: `13 = 8 + 4 + 1` is three jumps, in any order.

Nothing here uses the tree except "every node has one successor". So the table also answers "where am I after `k` steps?" for any function `f` on `0 … n − 1`, even for `k = 10¹⁸` with 60 rows. And each entry may carry a summary of the `2ᵏ` steps, such as the sum or the maximum of the edge weights: jumps are disjoint, so any associative merge is allowed.

> **Lowest common ancestor by lifting**
>
> The **lowest common ancestor** (LCA) of `u` and `v` is the deepest node that is an ancestor of both (a node counts as its own ancestor). The algorithm (listing 4) has two phases.
>
> **1. Same depth.** Lift the deeper node by the difference in depth. This does not change the LCA, because the LCA is an ancestor of the shallower node, so it is at most as deep. If the nodes are now equal, that node is the answer.
>
> **2. Lift both together.** Now both are at the same distance `d ≥ 1` from the LCA `w`. Their `j`-th ancestors are equal exactly when `j ≥ d`: from `w` upwards the paths coincide, and an equal ancestor below `w` would be a deeper common ancestor. For `k` from large to small: if `up[k][u] != up[k][v]`, make the jump. That happens exactly when `2ᵏ` is less than the current `d`, so the jumps add up to the largest possible number of steps that keeps the nodes different, `d − 1`. At the end the nodes are different children of `w`, and the answer is the parent of either. ∎
>
> Both phases use `O(log n)` jumps. Why jump while **different** rather than until equal? Equal ancestors only say "at or above the LCA"; one could overshoot.

```text
tree, children indented under their parent:
0 *
  1
    3
    4
      6
        8 *
        (empty)
      7
  2
    5 *
    (empty)
* = highlighted
```

LCA(8, 5) = 0: lift 8 by two levels to 4; then 4 and 5 are both at depth 2; one common jump gives 1 and 2, different; their parent 0 is the answer.

**Distances** follow at once: the path from `u` to `v` goes up to `w` and down again, so `dist(u, v) = depth(u) + depth(v) − 2 · depth(w)`.

## LCA as a range minimum: the Euler tour

*Advanced/Optional*

Walk around the tree in a depth-first search and write down the current node **every time** you stand on it: on arrival and after returning from each child. This **Euler tour** has `2n − 1` entries (`n` arrivals and `n − 1` returns). Let `first[v]` be the position of the first occurrence of `v`.

> **Theorem: LCA(u, v) is the shallowest node between first[u] and first[v]**
>
> Let `w` be the LCA, and `first[u] ≤ first[v]`. The entries from the first to the last occurrence of `w` are exactly the visit of the subtree of `w`. Both `first[u]` and `first[v]` lie there, so every entry between them has depth at least `depth(w)`, and only `w` itself has that depth within its subtree.
>
> It remains to see that `w` occurs between them. If `u = w`, it is the first entry. Otherwise `u` and `v` lie in subtrees of two different children of `w`, and the walk can get from one to the other only through `w`. ∎

So an LCA is a range minimum over (depth, node), and a sparse table answers it in `O(1)` after `O(n log n)` preparation (listing 5). For `n = 10⁵` nodes and `10⁵` queries: lifting took 0.09 s to build and 0.44 s to answer; Euler tour and sparse table 0.36 s and 0.10 s. Fewer steps per query, but a table twice as wide.

**The converse is true too.** The **Cartesian tree** of an array, which the [monotonic stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md) builds in `O(n)`, has the minimum at the root and the trees of the left and right parts below. The minimum of `a[l..r]` is the LCA of the nodes `l` and `r`: the first node at which the two positions separate is the minimum of a range containing both, and it lies between them. So range minimum and LCA are the same problem in two costumes. With further tricks both can be solved with `O(n)` preparation and `O(1)` per query (Harel and Tarjan 1984; Bender and Farach-Colton 2000). In practice the `O(n log n)` table is almost always enough.

## Choosing among the four range structures

|  | Prefix sums | Sparse table | Fenwick tree | Segment tree |
| --- | --- | --- | --- | --- |
| build | `O(n)` | `O(n log n)` | `O(n)` | `O(n)` |
| query | `O(1)` | `O(1)` | `O(log n)` | `O(log n)` |
| point update | `O(n)` | `O(n)` | `O(log n)` | `O(log n)` |
| range update | no | no | sums (two trees) | lazy tags |
| the merge needs | an inverse | idempotence | an inverse | associativity |
| typical use | sum, count, XOR | min, max, gcd | sums, ranks | everything else |
| memory | `n + 1` | `≈ n log₂ n` | `n + 1` | `2n` to `4n` |

Ask three questions in this order. **1. Does the array change** between queries? If not, only the first two columns matter. **2. Does the merge have an inverse?** Then prefix sums or a Fenwick tree. **3. Is it idempotent?** Then a sparse table if static. If the answers are "changes" and "no inverse", it is a segment tree.

- **All windows of one fixed length?** A [monotonic queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) needs `O(n)` in total.
- **Nearest smaller element?** A [monotonic stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md), `O(n)` in total.
- **Few queries?** Up to a handful, `min(a[l:r])` is the right answer. The table for `n = 10⁵` took 0.08 s to build.

**Where it is used:** range minimum over the LCP array of a suffix array (comparing any two suffixes in `O(1)`, see [Suffix Arrays](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md)), LCA in phylogenetic trees and in version histories, skipping through frozen time series, and binary lifting in routing and game simulations with many steps.

## See it

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
```

The complete table for `[5, 2, 4, 7, 1, 3, 6, 8]` under min: 8 + 7 + 5 + 1 = 21 entries.

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
highlighted (row, column): (1, 1) (1, 2)
```

Query `a[1:4]` (length 3, `k = 1`): the blocks `a[1:3]` and `a[2:4]` have minima 2 and 4; the answer is 2. `a[2]` is looked at twice.

```text
tree, children indented under their parent:
0
  1
    3
    4
      6
        8
        (empty)
      7
  2
    5
    (empty)
```

The example tree with 9 nodes. `up[0]` = the parents, `up[1][8]` = 4, `up[2][8]` = 0.

```text
array: [0, 1, 3, 1, 4, 6, 8, 6, 4, 7, 4, 1, 0, 2, 5, 2, 0]
highlighted indexes: 2, 3, 4, 5, 6
```

Its Euler tour, 17 entries. Between the first 3 and the first 8 (ringed), the shallowest node is 1: LCA(3, 8) = 1.

## The code

### Listing 1: Sparse table for an idempotent merge

```python
class SparseTable:
    """Static range queries in O(1). op must be associative and idempotent."""
    def __init__(self, a, op=min):
        self.op = op
        self.table = [list(a)]
        n, half = len(a), 1
        while 2 * half <= n:                       # next row: blocks of length 2 * half
            prev = self.table[-1]
            self.table.append([op(prev[i], prev[i + half])
                               for i in range(n - 2 * half + 1)])
            half *= 2

    def query(self, l, r):
        """op over a[l:r]; needs l < r."""
        k = (r - l).bit_length() - 1               # largest k with 2**k <= r - l
        row = self.table[k]
        return self.op(row[l], row[r - (1 << k)])  # from the left end, from the right end

s = SparseTable([5, 2, 4, 7, 1, 3, 6, 8])
print(s.table[1])                                  # [2, 2, 4, 1, 1, 3, 6]
print(s.table[2], s.table[3])                      # [2, 1, 1, 1, 1] [1]
print(s.query(1, 4), s.query(5, 8), s.query(3, 4)) # 2 3 7
print(SparseTable([1, 2, 3], lambda x, y: x + y).query(0, 3))   # 8
```

- Lines 5–11: Row 0 is a copy of the array. Each new row merges two neighbouring blocks of the previous one. Blocks that would leave the array are not stored, so rows get shorter.
- Lines 13–17: `bit_length` gives the exponent exactly. Two lookups and one merge: `O(1)`.
- Line 22: The warning example: with addition the middle element is counted twice, 8 instead of 6.

### Listing 2: Any associative merge in O(log n): disjoint powers of two

```python
class JumpTable:
    """Static range queries for any associative op, in order. No overlap."""
    def __init__(self, a, op):
        self.op = op
        self.table = [list(a)]
        n, half = len(a), 1
        while 2 * half <= n:
            prev = self.table[-1]
            self.table.append([op(prev[i], prev[i + half])
                               for i in range(n - 2 * half + 1)])
            half *= 2

    def query(self, l, r):
        """op over a[l:r]; needs l < r."""
        result, first = None, True
        for k in range(len(self.table) - 1, -1, -1):
            if l + (1 << k) <= r:                  # the next block fits
                piece = self.table[k][l]
                result = piece if first else self.op(result, piece)
                first = False
                l += 1 << k
        return result

add = JumpTable([1, 2, 3, 4, 5, 6, 7], lambda x, y: x + y)
print(add.query(0, 3), add.query(0, 7), add.query(2, 6))   # 6 28 18
word = JumpTable(list('sparse'), lambda x, y: x + y)
print(word.query(1, 6))                                    # parse
```

- Lines 5–11: The same table as in listing 1.
- Lines 15–22: From long to short: a block is used if it fits into what is left. After a block of length `2ᵏ`, less than `2ᵏ` remains, so each length is needed at most once. The pieces are the binary digits of `r − l`.
- Lines 26–27: Order is respected: the pieces are `pars` and `e`.

### Listing 3: Disjoint sparse table: any associative merge in O(1) [Advanced]

```python
class DisjointSparseTable:
    def __init__(self, a, op):
        self.op, self.a = op, list(a)
        n = len(a)
        self.levels = []
        half = 1
        while half < n:                            # blocks of length 2 * half
            row = self.a[:]
            for mid in range(half, n, 2 * half):   # the middle of each block
                for i in range(mid - 2, mid - half - 1, -1):
                    row[i] = op(self.a[i], row[i + 1])     # a[i] .. a[mid - 1]
                for i in range(mid + 1, min(mid + half, n)):
                    row[i] = op(row[i - 1], self.a[i])     # a[mid] .. a[i]
            self.levels.append(row)
            half *= 2

    def query(self, l, r):
        """op over a[l:r]; needs l < r."""
        r -= 1                                     # last index of the range
        if l == r:
            return self.a[l]
        row = self.levels[(l ^ r).bit_length() - 1]
        return self.op(row[l], row[r])

d = DisjointSparseTable([1, 2, 3, 4, 5, 6, 7], lambda x, y: x + y)
print(d.levels[1])                                 # [3, 2, 3, 7, 11, 6, 7]
print(d.query(0, 3), d.query(2, 6), d.query(0, 7)) # 6 18 28
```

- Lines 7–15: Level `h` has blocks of length `2ʰ⁺¹` with their middle at `mid`. To the left, `row[i]` merges everything from `i` up to the middle; to the right, everything from the middle to `i`. No padding is needed: a block without a right half is never asked for at this level.
- Lines 19–23: The highest bit in which `l` and the last index differ selects the level where they lie on different sides of a middle.
- Line 26: Level 1 has blocks of length 4: `[1, 2 | 3, 4]` gives suffixes 3, 2 and prefixes 3, 7; `[5, 6 | 7]` gives 11, 6 and 7.

### Listing 4: Binary lifting: k-th ancestor and LCA

```python
class Lifting:
    """parent[root] == root. Nodes are 0..n-1 in any order."""
    def __init__(self, parent):
        n = len(parent)
        self.up = [list(parent)]
        while 1 << len(self.up) < n:               # depth is at most n - 1
            row = self.up[-1]
            self.up.append([row[row[v]] for v in range(n)])
        self.depth = [-1] * n
        for v in range(n):                         # iterative: walk up to a known depth
            path = []
            while self.depth[v] < 0 and parent[v] != v:
                path.append(v)
                v = parent[v]
            if parent[v] == v:
                self.depth[v] = 0
            d = self.depth[v]
            for u in reversed(path):
                d += 1
                self.depth[u] = d

    def ancestor(self, v, k):
        """The k-th ancestor of v, or -1 if there is none."""
        if k > self.depth[v]:
            return -1
        for j, row in enumerate(self.up):
            if k >> j & 1:
                v = row[v]
        return v

    def lca(self, u, v):
        if self.depth[u] < self.depth[v]:
            u, v = v, u
        u = self.ancestor(u, self.depth[u] - self.depth[v])
        if u == v:
            return u
        for row in reversed(self.up):              # large jumps first
            if row[u] != row[v]:
                u, v = row[u], row[v]
        return self.up[0][u]

t = Lifting([0, 0, 0, 1, 1, 2, 4, 4, 6])
print(t.depth)                                     # [0, 1, 1, 2, 2, 2, 3, 3, 4]
print(t.ancestor(8, 3), t.ancestor(8, 5))          # 1 -1
print(t.lca(8, 5), t.lca(8, 3), t.lca(8, 4))       # 0 1 4
```

- Lines 5–8: Row `j` holds the `2ʲ`-th ancestors. Rows are added until the sum of all jumps, `2^(rows) − 1`, reaches the largest possible depth `n − 1`.
- Lines 9–20: Depths without recursion, for any numbering of the nodes: climb until a known depth, then fill in the path. Each node is on one such path, so this is `O(n)` in total.
- Lines 22–29: One jump per set bit of `k`.
- Lines 31–40: Equalise the depths, then lift both while the ancestors differ. The parent of the final pair is the LCA.

### Listing 5: LCA in O(1): Euler tour and a sparse table [Advanced]

```python
class EulerLCA:
    def __init__(self, children, root=0):
        n = len(children)
        self.first = [-1] * n
        tour = []                                  # (depth, node), 2n - 1 entries
        done = [0] * n                             # children already visited
        stack = [root]
        while stack:
            v = stack[-1]
            if done[v] == 0:
                self.first[v] = len(tour)
            tour.append((len(stack) - 1, v))       # arrival, or return from a child
            if done[v] < len(children[v]):
                stack.append(children[v][done[v]])
                done[v] += 1
            else:
                stack.pop()
        self.table = [tour]
        half = 1
        while 2 * half <= len(tour):
            prev = self.table[-1]
            self.table.append([min(prev[i], prev[i + half])
                               for i in range(len(tour) - 2 * half + 1)])
            half *= 2

    def lca(self, u, v):
        l, r = sorted((self.first[u], self.first[v]))
        k = (r - l + 1).bit_length() - 1
        row = self.table[k]
        return min(row[l], row[r + 1 - (1 << k)])[1]

e = EulerLCA([[1, 2], [3, 4], [5], [], [6, 7], [], [8], [], []])
print([v for _, v in e.table[0]])                  # [0, 1, 3, 1, 4, 6, 8, 6, 4, 7, 4, 1, 0, 2, 5, 2, 0]
print(e.lca(8, 5), e.lca(8, 3), e.lca(8, 4))       # 0 1 4
```

- Lines 8–17: An iterative DFS. Every time a node is on top of the stack it is written down: once on arrival and once after each child. The stack height is the depth.
- Lines 18–24: A minimum table over the pairs. The smallest depth in the relevant range belongs to one node only, so the second component never decides between different nodes.
- Lines 26–30: The range between the two first occurrences, both included.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| sparse table: build | `Θ(n log n)` | `Θ(n log n)` | `Θ(n log n)` | `⌊log₂ n⌋ + 1` rows of at most `n` entries, one merge each. |
| query, idempotent merge | `O(1)` | `O(1)` | `O(1)` | Two lookups and one merge, whatever the length. |
| query, disjoint powers of two | `O(1)` | `O(log n)` | `O(1)` | One block per set bit of the length; finding them scans the rows once. |
| disjoint sparse table | – | build `Θ(n log n)`, query `O(1)` | `Θ(n log n)` | One merge per element and level; a query reads one suffix and one prefix. |
| point update of the array | – | `Θ(n)` | – | Up to `2ᵏ` blocks of each row contain the element, `1 + 2 + 4 + …` in total. |
| binary lifting: build / ancestor / LCA | – | `Θ(n log n)` / `O(log n)` / `O(log n)` | `Θ(n log n)` | One row per power of two; one jump per bit. |
| LCA by Euler tour | – | build `Θ(n log n)`, query `O(1)` | `Θ(n log n)` | A range minimum over `2n − 1` entries. |

**In practice** memory is the limit. A minimum table for `n = 10⁶` has 20 rows and about 19 million references, at 8 bytes each about 160 MB in CPython (the numbers themselves are shared with the array), and took 1.3 s to build.

**The merge counts too:** gcd of large numbers is not `O(1)`; then a query costs a constant number of gcds.

## Worked examples

### Build and query

Build the minimum table for `a = [5, 2, 4, 7, 1, 3, 6, 8]` and answer the queries `a[1:4]` and `a[1:7]`.

**Step 1.** Row 0 is the array. Row 1 takes neighbours: `min(5, 2) = 2`, `min(2, 4) = 2`, `min(4, 7) = 4`, `min(7, 1) = 1`, `min(1, 3) = 1`, `min(3, 6) = 3`, `min(6, 8) = 6`.

**Step 2.** Row 2 takes entries of row 1 at distance 2: `min(2, 4) = 2`, `min(2, 1) = 1`, `min(4, 1) = 1`, `min(1, 3) = 1`, `min(1, 6) = 1`. Row 3: `min(2, 1) = 1`.

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
```

**Step 3.** `a[1:4]`: length 3, so `k = 1`. `table[1][1]` = 2 and `table[1][4 - 2]` = 4. Answer 2.

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
highlighted (row, column): (1, 1) (1, 2)
```

**Step 4.** `a[1:7]`: length 6, so `k = 2`. `table[2][1]` = 1 and `table[2][7 - 4]` = 1. Answer 1.

```text
5 2 4 7 1 3 6 8
2 2 4 1 1 3 6 ·
2 1 1 1 1 · · ·
1 · · · · · · ·
highlighted (row, column): (2, 1) (2, 3)
```

**Takeaway:** Distance in the previous row = half the block length. The second block always starts at `r − 2ᵏ`.

### The same query for a sum

For `a = [1, 2, 3, 4, 5, 6, 7]`, compute the sum of `a[0:7]` with (1) two overlapping blocks, (2) disjoint powers of two, (3) the disjoint sparse table.

**Step 1.** (1) `k = 2`: `a[0:4]` has sum 10 and `a[3:7]` has sum `4 + 5 + 6 + 7 = 22`. Together 32: wrong by 4, the element `a[3]` in the overlap.

```text
array: [1, 2, 3, 4, 5, 6, 7]
highlighted indexes: 3
```

**Step 2.** (2) `7 = 4 + 2 + 1`: `a[0:4]` = 10, `a[4:6]` = 11, `a[6:7]` = 7. Total **28**. Three lookups.

**Step 3.** (3) First index 0 = 000₂, last index 6 = 110₂. They differ first in bit 2, so level 2 with its middle at 4. Its row holds the suffixes `10, 9, 7, 4` up to the middle and the prefixes `5, 11, 18` from it.

```text
array: [10, 9, 7, 4, 5, 11, 18]
highlighted indexes: 0, 6
```

**Step 4.** Answer: `row[0]` + `row[6]` = `10 + 18 =` **28**. For `a[2:6]`: indices 2 = 010₂ and 5 = 101₂, the same level: `7 + 11 = 18 = 3 + 4 + 5 + 6`. ✓

**Takeaway:** Overlap is a privilege of idempotent merges. Without it, cut the range so that the pieces do not touch the same element.

### Lowest common ancestor by lifting

In the tree with parents `[0, 0, 0, 1, 1, 2, 4, 4, 6]`, find LCA(8, 5) and LCA(8, 3) with listing 4.

**Step 1.** Rows: `up[0]` = the parents. `up[1]` = `[0, 0, 0, 0, 0, 0, 1, 1, 4]`. In `up[2]` every node reaches the root: all 0. Depths: 8 has 4; 5 and 3 have 2.

```text
tree, children indented under their parent:
0
  1
    3
    4
      6
        8 *
        (empty)
      7
  2
    5 *
    (empty)
* = highlighted
```

**Step 2.** LCA(8, 5): the depth difference is `2 = 10₂`: one jump with `up[1]`, 8 → 4. Now 4 and 5, both at depth 2.

```text
tree, children indented under their parent:
0
  1
    3
    4 *
      6
        8
        (empty)
      7
  2
    5 *
    (empty)
* = highlighted
```

**Step 3.** Large jumps first: `up[3]`, `up[2]` and `up[1]` lead both to 0: equal, do not jump. `up[0]`: parents 1 and 2 are different: jump.

```text
tree, children indented under their parent:
0
  1 *
    3
    4
      6
        8
        (empty)
      7
  2 *
    5
    (empty)
* = highlighted
```

**Step 4.** The loop is over: the answer is the parent of 1, which is **0**.

```text
tree, children indented under their parent:
0 *
  1
    3
    4
      6
        8
        (empty)
      7
  2
    5
    (empty)
* = highlighted
```

**Step 5.** LCA(8, 3): 8 → 4 again. Then 4 and 3: every row gives equal ancestors (`up[0]`: both 1), so there is no jump, and the answer is their parent **1**. Distance: `4 + 2 − 2 · 1 = 4`, the path 8, 6, 4, 1, 3. ✓

```text
tree, children indented under their parent:
0
  1 *
    3 *
    4
      6
        8 *
        (empty)
      7
  2
    5
    (empty)
* = highlighted
```

**Takeaway:** Jump only while the two ancestors differ. You end just below the LCA, never above it.

### The same LCA from the Euler tour

Write the Euler tour of the same tree with depths, and find LCA(8, 3) and LCA(8, 5) as range minima.

**Step 1.** Tour: 0 1 3 1 4 6 8 6 4 7 4 1 0 2 5 2 0, which is `2 · 9 − 1 = 17` entries.

```text
array: [0, 1, 3, 1, 4, 6, 8, 6, 4, 7, 4, 1, 0, 2, 5, 2, 0]
```

**Step 2.** Depths: 0 1 2 1 2 3 4 3 2 3 2 1 0 1 2 1 0. Neighbouring depths differ by exactly 1. First occurrences: 3 at index 2, 8 at index 6, 5 at index 14.

```text
array: [0, 1, 2, 1, 2, 3, 4, 3, 2, 3, 2, 1, 0, 1, 2, 1, 0]
highlighted indexes: 2, 6, 14
```

**Step 3.** LCA(8, 3): indices 2 to 6 have depths 2, 1, 2, 3, 4. The minimum is 1 at index 3: node **1**.

```text
array: [0, 1, 2, 1, 2, 3, 4, 3, 2, 3, 2, 1, 0, 1, 2, 1, 0]
highlighted indexes: 3
```

**Step 4.** LCA(8, 5): indices 6 to 14 have depths 4, 3, 2, 3, 2, 1, 0, 1, 2. The minimum is 0 at index 12: node **0**. With the table: length 9, `k = 3`, the blocks 6 to 13 and 7 to 14.

**Takeaway:** Going from one subtree to another forces the walk through the common ancestor. The range minimum catches it.

## Mistakes and edge cases

### Using the overlapping query for sums, counts or XOR

It gives 8 for the sum of `[1, 2, 3]`. Before using the `O(1)` query, say aloud: "merging a value with itself changes nothing". If that is false, use prefix sums or disjoint blocks.

### Wrong second block

With half-open ranges the second block starts at `r - 2**k`. With inclusive ranges it is `r - 2**k + 1` and the length is `r - l + 1`. Mixing the two reads one element too many or too few. Test with length 1 and with a length that is a power of two.

### Computing the exponent with floating-point logarithms

`int(math.log2(x))` is wrong for some large integers: for `x = 2⁴⁹ − 1` it returns 49 instead of 48, because the logarithm is rounded up to 49.0. `x.bit_length() - 1` is exact and faster.

### Too few rows in binary lifting

With `j` rows, the largest total jump is `2ʲ − 1`. On a path of `n` nodes a node can have depth `n − 1`, so `2ʲ ≥ n` is needed. With too few rows the LCA on long paths is wrong, while balanced test trees still pass.

### "O(1) queries make the sparse table the best range structure"

Only for static data and an idempotent merge, and at the price of `n log n` memory. For sums, prefix sums are better in every respect. With few queries, building the table costs more than it saves.

### "Binary lifting only works on trees"

It works for every function with one successor per element, cycles included. What needs a tree is the LCA argument.

### Boundaries

- An empty range has no answer here: `bit_length` of 0 would give `k = −1`, and Python would silently read the **last** row. Check `l < r`.
- A single element: only row 0 exists.
- LCA of a node and its own ancestor: the first phase ends with equal nodes. Without that check the loop makes no jump and returns the parent, one level too high.
- The root must be its own parent (or −1 must be handled in every lookup: `row[-1]` silently reads the last node).

### Not asking whether the array changes

The first question for any range-query problem is "are there updates?". Then name the property you rely on: "The array is static and minimum is idempotent, so two overlapping power-of-two blocks answer in `O(1)` after `O(n log n)` preparation. With updates I would switch to a segment tree."

## Summary

- **Sparse table:** `table[k][i]` = merge of `a[i : i + 2ᵏ]`; each row comes from two entries of the previous row. `O(n log n)` time and memory. Static arrays only.
- **Query in `O(1)`:** with `k = ⌊log₂(r − l)⌋`, merge `table[k][l]` and `table[k][r − 2ᵏ]`. The blocks cover the range and may overlap.
- **The overlap is harmless** when the merge is associative and **idempotent** (`x ∘ x = x`): min, max, gcd, AND, OR. `(X ∘ M) ∘ (M ∘ Y) = X ∘ M ∘ Y`. Sums and XOR break: `[1, 2, 3]` gives 8.
- **Other merges:** disjoint powers of two (`O(log n)`), or a disjoint sparse table with suffixes and prefixes around block middles; the level is the highest bit of `l ⊕ r` (`O(1)`).
- **Search:** extend by powers of two from large to small while a monotone property holds.
- **Binary lifting:** `up[k][v] = up[k − 1][up[k − 1][v]]`. The `k`-th ancestor takes one jump per set bit. **LCA:** equalise depths, jump while the ancestors differ, return the parent.
- **Euler tour:** LCA(u, v) = the shallowest entry between the first occurrences, a range minimum: `O(1)` per query.
- **Choose:** static + inverse → prefix sums; static + idempotent → sparse table; updates + inverse → Fenwick; everything else → segment tree.

### Templates

#### Sparse table (min; also max, gcd, &, |)

```python
def build(a, op=min):
    table, half = [list(a)], 1
    while 2 * half <= len(a):
        prev = table[-1]
        table.append([op(prev[i], prev[i + half]) for i in range(len(a) - 2 * half + 1)])
        half *= 2
    return table

def query(table, l, r, op=min):             # a[l:r], l < r
    k = (r - l).bit_length() - 1
    return op(table[k][l], table[k][r - (1 << k)])
```

#### Binary lifting LCA

```python
def make_up(parent):                         # parent[root] == root
    up = [list(parent)]
    while 1 << len(up) < len(parent):
        up.append([up[-1][x] for x in up[-1]])
    return up

def lca(up, depth, u, v):
    if depth[u] < depth[v]:
        u, v = v, u
    diff = depth[u] - depth[v]
    for j, row in enumerate(up):
        if diff >> j & 1:
            u = row[u]
    if u == v:
        return u
    for row in reversed(up):
        if row[u] != row[v]:
            u, v = row[u], row[v]
    return up[0][u]
```

## Practice problems

### Minimum and maximum spread of many ranges

- Level: beginner
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/sparse-tables/#pr-sparse-tables-static-minimum

The list `prices` never changes. For each query `[l, r]` (both inclusive), return the difference between the largest and the smallest price in `prices[l], …, prices[r]`.

#### Examples

```text
prices = [4, 9, 2, 7, 5], queries = [[0, 1], [1, 3], [3, 3], [0, 4]]
=> [5, 7, 0, 7]
```

#### Constraints

- `1 ≤ n, len(queries) ≤ 10⁵`
- `0 ≤ l ≤ r < n`

#### Hints

1. Can prefix minima be subtracted? No. Which ranges would you like to have precomputed?
2. All ranges of length 1, 2, 4, 8, … Two of them cover any range.
3. Two tables, one for the maximum and one for the minimum.

#### Brute force

Scan the slice for each query.

```python
def spreads(prices, queries):
    return [max(prices[l:r + 1]) - min(prices[l:r + 1]) for l, r in queries]
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Two sparse tables.

```python
def spreads(prices, queries):
    def build(op):
        table, half = [list(prices)], 1
        while 2 * half <= len(prices):
            prev = table[-1]
            table.append([op(prev[i], prev[i + half])
                          for i in range(len(prices) - 2 * half + 1)])
            half *= 2
        return table

    low, high = build(min), build(max)
    out = []
    for l, r in queries:
        k = (r - l + 1).bit_length() - 1
        j = r + 1 - (1 << k)                  # start of the block that ends at r
        out.append(max(high[k][l], high[k][j]) - min(low[k][l], low[k][j]))
    return out
```

Time: `O(n log n + q)`. Space: `O(n log n)`.

#### Why it works

With `m = r − l + 1` and `2ᵏ ≤ m < 2ᵏ⁺¹`, the block starting at `l` and the block ending at `r` lie inside the range and cover it. The smallest element of the range is in at least one of the blocks, and no block contains anything smaller, so the smaller of the two block minima is the minimum of the range. The same holds for the maximum.

### Remove a block, keep the gcd

- Level: easy
- Patterns: Prefix sums, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/sparse-tables/#pr-sparse-tables-gcd-without-range

For a list `a` of positive integers and queries `[l, r]` (inclusive), return for each query the greatest common divisor of the elements **inside** `a[l..r]`. Then answer the bonus question for each query: does removing the block leave a list whose gcd is larger than the gcd of the whole list? Return a list of pairs (gcd inside, bonus answer). If nothing is left after the removal, the bonus answer is `False`.

#### Examples

```text
a = [6, 12, 9, 18], queries = [[0, 1], [2, 2], [0, 3]]
=> [(6, True), (9, True), (3, False)]
```

- The whole list has gcd 3. Without 6 and 12: gcd(9, 18) = 9. Without 9: gcd(6, 12, 18) = 6.

#### Constraints

- `1 ≤ n, len(queries) ≤ 10⁵`
- `1 ≤ a[i] ≤ 10⁹`

#### Hints

1. `gcd(x, x) = x`: what does that allow?
2. What is left after the removal is a prefix and a suffix. Which simple arrays give their gcds?
3. 0 is the identity of gcd: `gcd(0, x) = x`. It stands for an empty prefix or suffix.

#### Brute force

Compute each gcd from the slices.

```python
from math import gcd

def block_gcds(a, queries):
    whole = gcd(*a)
    out = []
    for l, r in queries:
        rest = a[:l] + a[r + 1:]
        out.append((gcd(*a[l:r + 1]), bool(rest) and gcd(*rest) > whole))
    return out
```

Time: `O(q · n)` gcd steps. Space: `O(n)`.

#### Optimized solution

Sparse table for the inside; prefix and suffix gcds for the outside.

```python
from math import gcd

def block_gcds(a, queries):
    n = len(a)
    table, half = [a], 1
    while 2 * half <= n:
        prev = table[-1]
        table.append([gcd(prev[i], prev[i + half]) for i in range(n - 2 * half + 1)])
        half *= 2
    prefix, suffix = [0] * (n + 1), [0] * (n + 1)
    for i in range(n):
        prefix[i + 1] = gcd(prefix[i], a[i])         # gcd of a[:i + 1]
    for i in range(n - 1, -1, -1):
        suffix[i] = gcd(a[i], suffix[i + 1])         # gcd of a[i:]
    out = []
    for l, r in queries:
        k = (r - l + 1).bit_length() - 1
        inside = gcd(table[k][l], table[k][r + 1 - (1 << k)])
        out.append((inside, gcd(prefix[l], suffix[r + 1]) > prefix[n]))
    return out
```

Time: `O(n log n + q)` gcd operations. Space: `O(n log n)`.

#### Why it works

gcd is associative and idempotent, so two overlapping blocks give the gcd of the range. For the outside, the remaining elements are `a[:l]` and `a[r + 1:]`; their gcds are stored, and merging them needs no inverse. If both parts are empty, `gcd(0, 0) = 0`, which is not larger than the gcd of the whole list, so the answer is `False` as required.

This shows the division of labour: a **prefix or suffix** needs no special structure for any merge; only ranges in the middle do.

### K-th ancestor queries

- Level: medium
- Patterns: Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/sparse-tables/#pr-sparse-tables-kth-ancestor

A tree has nodes `0 … n − 1` with root 0; `parent[i]` is the parent of node `i` and `parent[0] = -1`. For each query `[v, k]` with `k ≥ 1`, return the `k`-th ancestor of `v` (its parent for `k = 1`), or `−1` if it does not exist.

#### Examples

```text
parent = [-1, 0, 0, 1, 1, 2, 2], queries = [[3, 1], [5, 2], [6, 3]]
=> [1, 0, -1]
```

#### Constraints

- `1 ≤ n, len(queries) ≤ 5 · 10⁴`
- `1 ≤ k ≤ n`

#### Hints

1. Walking up costs up to `n` steps on a path-shaped tree. Which jumps would you like to have precomputed?
2. The `2ʲ`-th ancestor is the `2ʲ⁻¹`-th ancestor of the `2ʲ⁻¹`-th ancestor.
3. Add an artificial node above the root that is its own parent. It means "does not exist".

#### Brute force

Walk up `k` steps.

```python
def kth_ancestors(parent, queries):
    out = []
    for v, k in queries:
        while k > 0 and v != -1:
            v = parent[v]
            k -= 1
        out.append(v)
    return out
```

Time: `O(q · n)`. Space: `O(1)`.

#### Optimized solution

Binary lifting with a sentinel node `n` above the root.

```python
def kth_ancestors(parent, queries):
    n = len(parent)
    row = [p if p >= 0 else n for p in parent] + [n]   # node n = "above the root"
    up = [row]
    while 1 << len(up) <= n:                           # k can be as large as n
        up.append([up[-1][x] for x in up[-1]])
    out = []
    for v, k in queries:
        for j in range(k.bit_length()):
            if k >> j & 1:
                v = up[j][v]
        out.append(v if v < n else -1)
    return out
```

Time: `O((n + q) log n)`. Space: `O(n log n)`.

#### Why it works

Row `j` maps each node to the node `2ʲ` steps above it: true for row 0, and if row `j − 1` is right, then applying it twice makes `2 · 2ʲ⁻¹ = 2ʲ` steps. The sentinel is its own parent, so walking past the root stays at the sentinel, and the result `n` means that the ancestor does not exist. `k` is the sum of its binary digits, so the jumps add up to exactly `k` steps. The rows go up to the highest bit of `n`, which covers every `k ≤ n`.

The comprehension `[up[-1][x] for x in up[-1]]` reads the last row completely before the new one is appended.

### Subarrays whose gcd is k

- Level: medium
- Patterns: Binary search, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/sparse-tables/#pr-sparse-tables-subarrays-with-gcd

Return the number of non-empty contiguous subarrays of `nums` whose greatest common divisor is exactly `k`.

#### Examples

```text
nums = [9, 3, 1, 2, 6, 3], k = 3
=> 4

nums = [4], k = 7
=> 0
```

- [9, 3], [3], [6, 3] and the last [3].

#### Constraints

- `1 ≤ len(nums) ≤ 10⁵`
- `1 ≤ nums[i], k ≤ 10⁹`

#### Hints

1. Fix the left end and let the right end grow. How can the gcd change?
2. It only shrinks, each time to a divisor of itself. "The gcd is a multiple of `k`" holds up to some point and never again.
3. Count the right ends where the gcd is a multiple of `k`, minus those where it is a **larger** multiple of `k`. Find both borders by trying powers of two with the sparse table.

#### Brute force

Extend every left end and count.

```python
from math import gcd

def subarray_gcd(nums, k):
    count = 0
    for l in range(len(nums)):
        g = 0
        for r in range(l, len(nums)):
            g = gcd(g, nums[r])
            count += g == k
    return count
```

Time: `O(n²)` gcd operations. Space: `O(1)`.

#### Optimized solution

For each left end, two searches over a gcd sparse table.

```python
from math import gcd

def subarray_gcd(nums, k):
    n = len(nums)
    table, half = [nums], 1
    while 2 * half <= n:
        prev = table[-1]
        table.append([gcd(prev[i], prev[i + half]) for i in range(n - 2 * half + 1)])
        half *= 2

    def reach(l, keep):
        """Largest r such that the gcd of a[l:r] satisfies keep (0 for r = l)."""
        r, g = l, 0
        for j in range(len(table) - 1, -1, -1):
            if r + (1 << j) <= n:
                candidate = gcd(g, table[j][r])
                if keep(candidate):
                    g = candidate
                    r += 1 << j
        return r

    count = 0
    for l in range(n):
        multiple = reach(l, lambda g: g % k == 0)
        larger = reach(l, lambda g: g % k == 0 and g != k)
        count += multiple - larger
    return count
```

Time: `O(n log n)` gcd operations. Space: `O(n log n)`.

#### Why it works

**Monotone.** For a fixed left end let `g(r)` be the gcd of `nums[l:r]`. Each `g(r + 1)` divides `g(r)`. If `g(r)` is not a multiple of `k`, no divisor of it is, so the first property is never regained. The second property ("a multiple of `k` other than `k`") is not regained either: once `g = k`, later values are divisors of `k`, and the only divisor of `k` that is a multiple of `k` is `k` itself.

So the right ends with property 1 form an initial stretch, and those with property 2 a shorter initial stretch. The difference is exactly the set with `g = k`. `reach` finds the end of a stretch by accepting block lengths from large to small, as in the text. An alternative without a table keeps the at most `log₂ max` different gcds of all subarrays ending at `r`.

### Make all edges on a path equal

- Level: hard
- Patterns: Tree DFS/BFS, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/sparse-tables/#pr-sparse-tables-equal-path-weights

A tree with nodes `0 … n − 1` is given by `edges[i] = [u, v, w]` with weights `1 ≤ w ≤ 26`. For each query `[a, b]`, return the smallest number of edges on the path from `a` to `b` whose weight must be changed so that all edges on this path have the same weight. Queries are independent.

#### Examples

```text
n = 7, edges = [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 2], [4, 5, 2], [5, 6, 2]], queries = [[0, 3], [3, 6], [2, 6], [0, 6]]
=> [0, 0, 1, 3]
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `1 ≤ len(queries) ≤ 2 · 10⁴`

#### Hints

1. Which common weight is best for one path? The one that occurs most often on it.
2. So you need, for each of the 26 weights, how often it occurs on the path. Counts have an inverse: use "from the root to `v`" counts, a prefix sum on the tree.
3. The path goes through the LCA `w`: count = `cnt[a] + cnt[b] - 2 * cnt[w]` for each weight.

#### Brute force

Search the path for each query and count its weights.

```python
def min_operations(n, edges, queries):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    out = []
    for a, b in queries:
        came, stack = {a: None}, [a]
        while stack:
            u = stack.pop()
            for v, w in adj[u]:
                if v not in came:
                    came[v] = (u, w)
                    stack.append(v)
        weights = []
        while came[b] is not None:
            b, w = came[b]
            weights.append(w)
        out.append(len(weights) - max((weights.count(w) for w in weights), default=0))
    return out
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Counts per weight from the root, and LCA by binary lifting.

```python
def min_operations(n, edges, queries):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    parent, depth, cnt = [0] * n, [-1] * n, [None] * n
    depth[0], cnt[0] = 0, [0] * 27
    order = [0]
    for u in order:                          # BFS: the list grows while we read it
        for v, w in adj[u]:
            if depth[v] < 0:
                depth[v], parent[v] = depth[u] + 1, u
                cnt[v] = cnt[u][:]
                cnt[v][w] += 1               # edges of weight w between the root and v
                order.append(v)
    up = [parent]
    while 1 << len(up) < n:
        up.append([up[-1][x] for x in up[-1]])

    def lca(a, b):
        if depth[a] < depth[b]:
            a, b = b, a
        diff = depth[a] - depth[b]
        for j, row in enumerate(up):
            if diff >> j & 1:
                a = row[a]
        if a == b:
            return a
        for row in reversed(up):
            if row[a] != row[b]:
                a, b = row[a], row[b]
        return up[0][a]

    out = []
    for a, b in queries:
        w = lca(a, b)
        length = depth[a] + depth[b] - 2 * depth[w]
        most = max(x + y - 2 * z for x, y, z in zip(cnt[a], cnt[b], cnt[w]))
        out.append(length - most)
    return out
```

Time: `O((n + q)(W + log n))` with `W = 26`. Space: `O(n (W + log n))`.

#### Why it works

**The rule.** If the common weight is `c`, exactly the edges with another weight must change: length minus the number of edges of weight `c`. The best `c` is the most frequent one.

**The counts.** Let `w` be the LCA. The edges from the root to `a` are those from the root to `w` plus those from `w` to `a`, and the same holds for `b`. Adding both and subtracting the root part twice leaves the edges from `w` to `a` and from `w` to `b`: the path. This works for each weight separately, because counting has an inverse. The empty path (`a = b`) gives `0 − 0 = 0`.

### The leftmost building where two people can meet

- Level: interview
- Patterns: Binary search, Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/sparse-tables/#pr-sparse-tables-meeting-building

Buildings `0 … n − 1` stand in a row with the given `heights`. From building `i` one can move to building `j` if `i < j` and `heights[i] < heights[j]`. For each query `[a, b]`, person A starts at `a` and person B at `b`. Return the leftmost building where both can be (without moving, or after one or more moves), or `−1`.

#### Examples

```text
heights = [6, 4, 8, 5, 2, 7], queries = [[0, 1], [0, 3], [2, 4], [3, 4], [2, 2]]
=> [2, 5, -1, 5, 2]
```

#### Constraints

- `1 ≤ n, len(queries) ≤ 5 · 10⁴`
- `1 ≤ heights[i] ≤ 10⁹`

#### Hints

1. Let `a ≤ b`. When is `b` itself the answer?
2. Otherwise both must move to a building right of `b` that is higher than both, and then `heights[a] ≥ heights[b]`. What exactly are you looking for?
3. The first index `> b` with a height `> heights[a]`. Skip blocks whose maximum is too small, from large to small.

#### Brute force

Test every building from `b` on.

```python
def leftmost_building(heights, queries):
    def reach(i, j):
        return i == j or (i < j and heights[i] < heights[j])

    out = []
    for a, b in queries:
        out.append(next((j for j in range(max(a, b), len(heights))
                         if reach(a, j) and reach(b, j)), -1))
    return out
```

Time: `O(q · n)`. Space: `O(1)`.

#### Optimized solution

Maximum sparse table; skip blocks in which every height is at most `heights[a]`.

```python
def leftmost_building(heights, queries):
    n = len(heights)
    table, half = [heights], 1
    while 2 * half <= n:
        prev = table[-1]
        table.append([max(prev[i], prev[i + half]) for i in range(n - 2 * half + 1)])
        half *= 2
    out = []
    for a, b in queries:
        if a > b:
            a, b = b, a
        if a == b or heights[a] < heights[b]:
            out.append(b)
            continue
        j = b + 1                               # first building with height > heights[a]
        for k in range(len(table) - 1, -1, -1):
            if j + (1 << k) <= n and table[k][j] <= heights[a]:
                j += 1 << k                     # the whole block is too low
        out.append(j if j < n else -1)
    return out
```

Time: `O((n + q) log n)`. Space: `O(n log n)`.

#### Why it works

**One move is enough.** Several moves go to ever larger indices and heights, so their end could be reached in one move as well.

**The cases.** Let `a ≤ b`. The meeting place is at least `b`, because nobody moves left. If `a = b`, or if `a` can move to `b`, the answer is `b`. Otherwise `heights[a] ≥ heights[b]` and both must move to some `j > b` higher than both starting buildings, that is higher than `heights[a]`. The leftmost such `j` is wanted.

**The search.** The buildings from `b + 1` on that are at most `heights[a]` high form an initial stretch, and its end is the answer. The loop finds the length of the stretch from its highest binary digit down. A solution without a table sorts the queries by `b` and binary searches on a decreasing [monotonic stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md) from right to left; that needs only `O(n)` memory but all queries in advance.

Next chapter: [Rolling Hash and Rabin-Karp](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md)
