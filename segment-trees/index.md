---
title: "Segment Trees"
description: "Range queries and updates in O(log n): build a segment tree, know what it can merge, and add range updates. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/segment-trees/
chapter: 84
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["trees","divide-and-conquer","prefix-sums"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Segment Trees

Range queries with point and range updates in O(log n).

Chapter 84 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain why prefix sums cannot handle interleaved **updates and range queries**, and what a tree of intervals does instead.
- Implement **build, point update and range query** recursively, and prove that the array needs fewer than `4n` slots.
- Prove that a query visits at most **four nodes per level**, so it costs `O(log n)`.
- State what the merge operation must satisfy (**associative, with an identity**), and show with counterexamples what breaks otherwise.
- Write the short **iterative bottom-up** version and prove it correct for every `n`, including merges where order matters.
- Add **lazy propagation** for range updates, state its invariant, and show what goes wrong when a push-down is forgotten.
- **Descend** the tree to find the first position satisfying a condition in `O(log n)`, and use coordinate compression when positions are huge.

**Builds on:**

- [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md): You need height, leaves and internal nodes, the recursion template that combines two subtree answers, and the array layout of a binary tree. Here the root sits at index 1, so the children of `v` are `2v` and `2v + 1`.
- [Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md): You need the idea of splitting a range in halves and **combining** two answers, and the four-value maximum subarray. A segment tree is that recursion with every intermediate answer kept in memory.
- [Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md): You need `P[r] − P[l]` as the sum of `a[l:r]` and its two limits: it needs an operation that can be undone, and it needs an array that does not change. This chapter removes both limits, at the price of `O(log n)` per query.

## Introduction

A company has offices in towns along one road. Head office constantly asks "what is the total staff from town 12 to town 480?", and every few minutes some town hires or fires. Adding up 469 numbers for every question is slow. Keeping running totals from town 1 makes questions instant, but one hire in town 1 changes **every** running total after it.

Real organisations solve this with a hierarchy. Each manager covers a stretch of road and knows its total; above two managers sits another who covers both stretches. A hire is reported up one chain of command: a handful of people. And a question about towns 12 to 480 is answered by a few managers whose stretches fit together exactly. That hierarchy is a **segment tree**.

Measured on `n = 10⁵` numbers with 1,000 updates and 1,000 range sums interleaved: adding slices took 0.48 s, rebuilding prefix sums after every update 3.39 s, and a segment tree 0.048 s.

**Predict:** An array of 8 numbers has prefix sums `P[0] … P[8]`, where `P[i]` is the sum of the first `i` numbers. You change `a[2]`. How many of the nine entries of `P` must change?

**Answer:** 6. **6**: `P[3], P[4], …, P[8]` all include `a[2]`. In general a change at index `i` touches `n − i` entries, `Θ(n)` on average. A segment tree over 8 numbers changes only 4 nodes.

## The problem: queries and updates, interleaved

We keep an array `a` of length `n` and receive a mix of two operations, in any order: **update** (`a[i] = x`) and **query** (combine `a[l:r]` with some operation such as sum, minimum or maximum). The two obvious structures are each perfect at one operation and hopeless at the other:

| Structure | Update | Query | Why |
| --- | --- | --- | --- |
| plain array | `O(1)` | `O(n)` | nothing is precomputed |
| prefix sums | `O(n)` | `O(1)` | a change at `i` is inside every later prefix |
| **segment tree** | `O(log n)` | `O(log n)` | each element is inside only `O(log n)` stored intervals, and any range is made of `O(log n)` of them |

The last row states the whole design. Prefix sums store `n` intervals, but element 0 is inside all of them. We want a family of stored intervals with two properties at once: **few contain any given element** (cheap updates), and **every range is a disjoint union of few** (cheap queries). Repeated halving gives both.

There is a second gain. A prefix answer must be **undone** to get a range answer (`P[r] − P[l]`), which is impossible for a minimum: from "the minimum of the first 5 is 1" and "of the first 2 is 1" nothing follows about elements 2 to 4. A segment tree only ever **combines** disjoint pieces and never subtracts, so it works for minimum, maximum, gcd and much more.

## The structure: a tree of halved intervals

The root stands for the whole array `a[0:n]`. A node for `a[lo:hi]` with more than one element has two children, `a[lo:mid]` and `a[mid:hi]`, where `mid = ⌊(lo + hi) / 2⌋`. A node with one element is a leaf. Every node stores the combined value of its interval.

```text
tree, children indented under their parent:
0:8
  0:4
    0:2
      0:1
      1:2
    2:4
      2:3
      3:4
  4:8
    4:6
      4:5
      5:6
    6:8
      6:7
      7:8
```

The intervals for `n = 8`, written like slices: `0:8` is the root. Each level cuts the array into disjoint pieces.

```text
tree, children indented under their parent:
38
  12
    7
      2
      5
    5
      1
      4
  26
    12
      9
      3
    14
      6
      8
```

The stored sums for `a = [2, 5, 1, 4, 9, 3, 6, 8]`. Each internal node is the sum of its two children.

**How many nodes?** Every internal node has exactly two children and there are `n` leaves, so there are `n − 1` internal nodes and `2n − 1` nodes in total. Storing the answers of all intervals costs only about twice the array.

**Array layout.** As in a heap, no pointers are needed. Put the root at index 1 and the children of `v` at `2v` and `2v + 1`. When `n` is not a power of two, some indices stay unused, so the array must be longer than `2n − 1`.

> **An array of length 4n is always enough**
>
> Halving an interval of length `m` leaves pieces of length at most `⌈m/2⌉`, so after `H = ⌈log₂ n⌉` halvings every piece has length 1: the depth of the tree is at most `H`. A node at depth `d` has an index below `2ᵈ⁺¹` (the root is `1 < 2`, and going to a child at most doubles and adds one). So every index is below `2ᴴ⁺¹ = 2 · 2ᴴ`. Since `H` is the logarithm rounded up, `2ᴴ < 2n`. Therefore every index is below `4n`. ∎

**`2n` is not enough for this layout.** With `n = 5` the right half `2:5` has three elements and its right half `3:5` has two, so the last leaf sits at index `15 = 4n − 5`, far past `2n = 10`.

```text
tree, children indented under their parent:
1
  2
    4
    5
  3
    6
    7
      14
      15 *
* = highlighted
```

Indices for `n = 5`: 9 nodes, but the largest index is 15. Indices 8 to 13 are never used.

## Build, update, query, and why a query is O(log n)

- **Build** (listing 1): build both children, then combine. One visit per node: `Θ(n)`.
- **Update** `a[i] = x`: walk down to the leaf `i`, write `x`, and recompute each node on the way back up. Only the nodes whose interval contains `i` can change, and there is one per level: `⌈log₂ n⌉ + 1` nodes at most.
- **Query** `a[l:r]`: at a node with interval `[lo, hi)` there are three cases. **Disjoint** from the query: contribute nothing. **Contained** in the query: return the stored value and stop. **Partial**: ask both children and combine.

```text
tree, children indented under their parent:
38
  12
    7
      2
      5 *
    5 *
      1
      4
  26
    12 *
      9
      3
    14
      6 *
      8
* = highlighted
```

Query `a[1:7]` = 5 + 5 + 12 + 6 = 28. The ringed nodes are the pieces `1:2`, `2:4`, `4:6` and `6:7`: disjoint, in order, and together exactly `1:7`.

**Correctness of the query.** By induction on the length of the interval, the call at a node returns the combination of the elements of its interval that lie in the query. Disjoint and contained intervals are immediate; in the partial case, the interval is the left half followed by the right half, so combining the two answers in that order gives the answer for the node. A leaf is never partial, so the recursion ends.

> **Theorem: a query visits at most 4 nodes per level**
>
> Only **partial** nodes make further calls. If `[lo, hi)` is partial, it meets the query but is not inside it, so one of the query's borders cuts strictly through it: `lo < l < hi` or `lo < r < hi`. The intervals on one level are disjoint, so at most one of them is cut by `l` and at most one by `r`. Hence each level has **at most 2 partial nodes**.
>
> Every visited node except the root is a child of a partial node one level up, so each level has at most `2 · 2 = 4` visited nodes. With `⌈log₂ n⌉ + 1` levels, a query visits at most `4⌈log₂ n⌉ + 1` nodes: `O(log n)`. ∎
>
> **How many pieces are combined?** A partial node cannot have two contained children, because then it would be contained itself. So each level contributes at most 2 pieces, at most `2⌈log₂ n⌉` altogether.

Checked over all 524,800 non-empty queries for `n = 1024`: the worst one visits 39 nodes (the bound gives 41) and combines 18 pieces (the bound gives 20).

> **Forgetting to stop at a contained node**
>
> If the "contained" case is missing and only leaves return values, the answers stay correct but a full query visits all `2n − 1` nodes. The stored values are the whole point: a query must stop as soon as a stored answer applies.

## What can be merged: associativity, identity and order

Write `x ∘ y` for the merge. The tree computes the combination with brackets placed by the shape of the tree, and the bracketing differs from query to query. The answer is well defined only if brackets do not matter: `(x ∘ y) ∘ z = x ∘ (y ∘ z)`, that is, `∘` is **associative**.

It also helps to have an **identity** `e` with `e ∘ x = x ∘ e = x`: the answer for an empty or disjoint range. For a sum it is 0, for a minimum `+∞`, for a maximum `−∞`, for gcd 0, for a product 1, for string concatenation the empty string.

> **A merge that is not associative: the average**
>
> Let each node store the average of its two children, for `a = [0, 0, 6]`. The tree splits into `0:1` and `1:3`, so the root gets `avg(0, avg(0, 6)) = avg(0, 3) = 1.5`. The true average is 2. Subtraction fails in the same way: for `[10, 4, 3, 2]` the tree computes `(10 − 4) − (3 − 2) = 5`, while left to right it is 1.
>
> **The repair is always the same: store more.** Store the pair (sum, count) and merge componentwise, which is associative; divide only at the very end.

**Order may matter, and that is allowed.** Associative does not mean commutative (`x ∘ y = y ∘ x`). String concatenation and matrix products are associative but not commutative. A segment tree handles them, provided the left piece is always the left argument. The next section shows where that is easy to get wrong.

**A node can store a summary.** The question to ask is: *what must I know about two neighbouring halves to know it about the whole?* For the maximum subarray, the best value alone is not enough, but the four values (total, best prefix, best suffix, best) from [Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md) are (listing 5):

| Value | From left `L` and right `R` |
| --- | --- |
| total | `L.total + R.total` |
| prefix | `max(L.prefix, L.total + R.prefix)` |
| suffix | `max(R.suffix, R.total + L.suffix)` |
| best | `max(L.best, R.best, L.suffix + R.prefix)` |

Such a merge is automatically associative when the summary describes the **sequence** the node stands for: both bracketings describe the same concatenated sequence `XYZ`, so they must be equal. That is the quickest way to check a merge you have invented.

## The iterative bottom-up version

For point updates there is a much shorter version (listing 2). Leaf `i` lives at index `n + i` and the parent of `v` is `⌊v / 2⌋`. The array has exactly `2n` slots, and `n` need not be a power of two.

- **Update:** write the leaf, then repeatedly halve the index and recompute `t[p]` from `t[2p]` and `t[2p + 1]`.
- **Query:** start with the leaves `l + n` and `r + n` and move both borders up. If `l` is odd it is a **right** child: its parent also covers something left of the range, so take `t[l]` now and step `l` to the right. If `r` is odd, then `r − 1` is a **left** child whose parent sticks out on the right, so step `r` back and take `t[r]`. Then halve both.

> **Why it is correct for every n and every associative merge**
>
> The only fact needed is `t[p] = t[2p] ∘ t[2p + 1]` for `1 ≤ p < n`. Claim: at the start of every round, the answer equals `left ∘ (t[l] ∘ t[l + 1] ∘ … ∘ t[r − 1]) ∘ right`.
>
> **Start:** the nodes `l + n … r + n − 1` are the leaves of the range, and both accumulators are the identity. **Taking an odd border:** `t[l]` is the first factor of the middle, so appending it to the **right end** of `left` keeps the product; `t[r − 1]` is the last factor, so putting it at the **front** of `right` does too. **Halving:** now `l` and `r` are even, so the middle consists of whole sibling pairs `t[2p] ∘ t[2p + 1]`, and each pair equals `t[p]`. Replacing the pairs by their parents gives the nodes `l/2 … r/2 − 1`.
>
> **End:** when `l = r` the middle is empty and the answer is `left ∘ right`. The distance `r − l` at least halves each round, so there are at most `⌊log₂ n⌋ + 1` rounds with at most two merges each. Nothing assumed that `n` is a power of two. ∎

> **One accumulator instead of two**
>
> Many short versions keep a single `res` and merge every piece into it. For sum, minimum and gcd that is fine. For concatenation over `["a", "b", "c", "d"]`, the query `[0:3]` first meets the right border, takes `"c"`, and only then `"ab"`: the result is `"cab"`, not `"abc"`. Two accumulators cost nothing and are always right.

> **t[1] is not always the whole array**
>
> If `n` is not a power of two, the leaves are not all on one level and `t[1]` may combine them in a rotated order. For `["a", "b", "c"]` we get `t[1] = "bca"`. For a commutative merge that is harmless, but otherwise call `query(0, n)`. The proof above explains why queries are still right: they never use a node that mixes the end of the array with its beginning.

Fewer calls make it faster too: `10⁵` updates and `10⁵` sums on `n = 10⁵` took 1.72 s with listing 1 and 0.72 s with listing 2.

## Range updates: lazy propagation

*Advanced/Optional*

Now let an update change a whole range: "add 10 to every element of `a[l:r]`". Doing it leaf by leaf costs `O(n)`. But the range splits into the same `O(log n)` pieces as a query, and for a piece of length `m` the new sum is known at once: `sum + 10m`. So update the stored sum of each piece, and leave a note there: **"everything below me still has to get +10"**. The note is a **lazy tag**. It is passed on only if some later operation needs to look below that node.

> **The invariant of the lazy tree**
>
> `sum[v]` already includes the tag `lazy[v]` of its own node. `lazy[v]` is what the **children** of `v` have not been told yet. So the true sum of a node's interval is its stored `sum[v]` plus its length times the sum of the tags of its **proper ancestors**.

**Push-down.** Before going from `v` to its children, hand the tag to both: each child adds `tag · length` to its sum and `tag` to its own lazy, and `lazy[v]` becomes 0. For every node below `v` the total of the ancestor tags plus its own update is unchanged, so the invariant is preserved. Because every operation pushes on the way down, **when a node is visited, all its proper ancestors have tag 0**, so its stored sum is exact. After an update returns from the children, recompute `sum[v]` from them.

> **Forgetting the push-down**
>
> `a = [0, 0, 0, 0]`. First `add(0, 4, 5)`: the root is fully covered, so it gets sum 20 and tag 5, and nothing below changes. **In a query:** `query(0, 1)` without a push walks to leaf 0 and returns 0 instead of 5. **In an update it is worse:** `add(0, 1, 1)` without a push sets leaf 0 to 1, and the recomputation on the way up writes `1 + 0 = 1` into the root. The 20 is lost for good, although the root was right before.

**Cost.** An update visits the same nodes as a query, and a push touches two children: `O(log n)` per operation. Measured on `n = 10⁵` with 1,000 random range additions and 1,000 range sums: plain loops 1.58 s, lazy tree 0.053 s.

**What a lazy tree needs.** Two things must work: (1) the effect of a tag on a stored summary must be computable from the summary and the length, without looking at the elements; (2) two tags in sequence must combine into one tag.

| Update, query | Effect on the node | New tag after old tag |
| --- | --- | --- |
| add `x`, sum | `sum + x · length` | old `+ x` |
| add `x`, min or max | `min + x` | old `+ x` |
| assign `x`, sum | `x · length` | `x` replaces old |
| flip bits, count ones | `length − ones` | flips cancel in pairs |

With **two kinds** of update the order matters: "assign 3, then add 2" is "assign 5", while "add 2, then assign 3" is "assign 3". A single tag `(m, c)` meaning `x → m · x + c` covers both: assign is `(0, c)`, add is `(1, c)`, and applying `(m₂, c₂)` after `(m₁, c₁)` gives `(m₂ m₁, m₂ c₁ + c₂)`.

**When no push-down is needed.** If the updates commute and the query is simple, tags can stay where they are ("permanent tags") and queries add up the tags they pass. The practice problem on falling squares and the mastery challenge use this shorter form.

## Descending: find the first position

*Advanced/Optional*

"Where is the first element `≥ x`?" or "at which index does the running total reach `k`?" A binary search over range queries costs `O(log² n)`. But the tree **is** a binary search: at each node look at the left child, and decide which way to go.

- **First index with `a[i] >= x`** in a maximum tree: if the left child's maximum is at least `x`, some element there qualifies, and any position there comes before every position on the right: go left. Otherwise nothing on the left qualifies: go right.
- **The `k`-th item** in a tree of counts (or the first prefix sum `≥ k` with non-negative values): if the left sum is at least `k`, go left; otherwise subtract the left sum from `k` and go right.

```python
def kth(t, size, k):
    """t: sum tree of counts with 'size' leaves (a power of two). Index of the k-th item, k >= 1."""
    v = 1
    while v < size:
        v *= 2                 # look at the left child
        if t[v] < k:
            k -= t[v]          # skip everything on the left
            v += 1
    return v - size

counts = [0, 2, 0, 1]          # the multiset {1, 1, 3}
t = [0, 0, 0, 0] + counts
for p in range(3, 0, -1):
    t[p] = t[2 * p] + t[2 * p + 1]
print([kth(t, 4, k) for k in (1, 2, 3)])   # [1, 1, 3]
```

```text
tree, children indented under their parent:
9
  4
    3
      3
      1
    4
      4
      1
  9 *
    9 *
      5
      9 *
    6
      2
      6
* = highlighted
```

A maximum tree over `[3, 1, 4, 1, 5, 9, 2, 6]`. First index with a value `≥ 6`: the left half has maximum 4, so go right (9), then left (9), then the left leaf is 5, so go right: leaf 13, index 5.

**Starting from a position `l`** (listing 4): start at leaf `l`. While the current node is a left child, climb to its parent, which begins at the same position and covers more. If the node's maximum reaches `x`, descend inside it; otherwise skip the whole node and continue with the next one to the right. The skipped nodes grow and the walk goes up once and down once: `O(log n)`.

Here the tree should be a perfect one (pad the leaves to a power of two with the identity), so that every node is one contiguous interval.

## Huge coordinates, and versions of the past

*Advanced/Optional*

**Coordinate compression.** If positions go up to `10⁹` but only `q` of them are ever mentioned, sort the distinct ones and use their ranks `0 … q − 1` as indices. `bisect_left` turns a position into a rank. This needs all positions **in advance** (offline). When the leaves stand for stretches between consecutive coordinates, remember that `c` coordinates make `c − 1` stretches with different lengths.

**Dynamic (implicit) trees.** Online, create nodes only when an update walks through them (listing 6). A missing child stands for an interval that is still empty, and contributes the identity. Each update creates at most `⌈log₂ U⌉` nodes for a coordinate range of size `U`: with `U = 10⁹` at most 30. After `10⁵` random insertions the tree had 1.44 million nodes.

**Persistent trees.** A point update changes only the `O(log n)` nodes on one path. Instead of overwriting them, copy them and let the copies point to the unchanged subtrees. The old root still describes the old array, the new root the new one, and every version stays available for `O(log n)` extra memory per update. The classic use is "the `k`-th smallest value in `a[l:r]`": insert the elements one by one into a tree of counts, keep all `n + 1` roots, and descend in version `r` minus version `l`. It is the prefix-sum idea with whole trees as the summands.

**Two dimensions.** A tree of trees answers rectangle queries in `O(log² n)`. For sums the two-dimensional [Fenwick tree](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md) is far simpler.

## When to use it, when not, and where it is used

| Situation | Use |
| --- | --- |
| sums, no updates | [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md): `O(1)` per query |
| minimum or maximum, no updates | [Sparse Table](https://sanoy24.github.io/dsa-academy-site/sparse-tables/index.md): `O(1)` per query |
| sums (or anything with an inverse), point updates | [Fenwick Tree](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md): shorter, less memory |
| minimum, maximum, summaries, with updates | **segment tree** |
| range updates with range queries | **segment tree with lazy tags** (for sums, two Fenwick trees also work) |
| a window that only slides | [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md): `O(1)` amortized |
| insertions in the middle of the sequence | a balanced tree keyed by position; a segment tree has fixed positions |

**Strengths:** the most general of the range structures; everything is worst case `O(log n)`, not amortized; the same skeleton serves dozens of problems by changing the summary. **Weaknesses:** more code than the alternatives, a noticeable constant factor in Python, and a fixed set of positions.

**In real systems** the same idea, aggregates stored on a hierarchy of intervals, appears as time-series roll-ups (minute, hour, day), as the per-subtree summaries of B-tree variants and text ropes (length and line counts per node), and in sweep-line geometry. In interviews it is a hard-round tool: say first which simpler structure fails and why.

## See it

```text
tree, children indented under their parent:
38
  12
    7
      2
      5
    5
      1
      4
  26
    12
      9
      3
    14
      6
      8
```

The sum tree of `[2, 5, 1, 4, 9, 3, 6, 8]`. In the array layout it is `t[1:16]`, level by level.

```text
tree, children indented under their parent:
38
  12
    7
      2
      5 *
    5 *
      1
      4
  26
    12 *
      9
      3
    14
      6 *
      8
* = highlighted
```

The four pieces of the query `1:7`: at most two per level.

```text
tree, children indented under their parent:
47 *
  21 *
    7
      2
      5
    14 *
      10 *
      4
  26
    12
      9
      3
    14
      6
      8
* = highlighted
```

After `a[2] = 10`: only the four ringed nodes changed (10, 14, 21 and 47).

```text
array: [38, 12, 26, 7, 5, 12, 14, 2, 5, 1, 4, 9, 3, 6, 8]
```

The same tree as an array, starting at index 1. Children of `v` are at `2v` and `2v + 1`; the leaves are the last 8 entries.

## The code

### Listing 1: Recursive segment tree: build, update, query

```python
class SegmentTree:
    """Range sums with point updates. Ranges are half-open, like slices."""
    def __init__(self, a):
        self.n = len(a)                      # n >= 1
        self.t = [0] * (4 * self.n)
        self._build(1, 0, self.n, a)

    def _build(self, v, lo, hi, a):
        if hi - lo == 1:                     # a leaf stands for one element
            self.t[v] = a[lo]
            return
        mid = (lo + hi) // 2
        self._build(2 * v, lo, mid, a)
        self._build(2 * v + 1, mid, hi, a)
        self.t[v] = self.t[2 * v] + self.t[2 * v + 1]

    def update(self, i, x):
        """a[i] = x"""
        self._update(1, 0, self.n, i, x)

    def _update(self, v, lo, hi, i, x):
        if hi - lo == 1:
            self.t[v] = x
            return
        mid = (lo + hi) // 2
        if i < mid:
            self._update(2 * v, lo, mid, i, x)
        else:
            self._update(2 * v + 1, mid, hi, i, x)
        self.t[v] = self.t[2 * v] + self.t[2 * v + 1]

    def query(self, l, r):
        """sum(a[l:r])"""
        return self._query(1, 0, self.n, l, r)

    def _query(self, v, lo, hi, l, r):
        if r <= lo or hi <= l:               # disjoint: the identity
            return 0
        if l <= lo and hi <= r:              # contained: use the stored value
            return self.t[v]
        mid = (lo + hi) // 2                 # partial: combine both halves
        return self._query(2 * v, lo, mid, l, r) + self._query(2 * v + 1, mid, hi, l, r)

s = SegmentTree([2, 5, 1, 4, 9, 3, 6, 8])
print(s.t[1:16])                 # [38, 12, 26, 7, 5, 12, 14, 2, 5, 1, 4, 9, 3, 6, 8]
print(s.query(1, 7))             # 28
s.update(2, 10)
print(s.query(1, 7), s.t[1])     # 37 47
```

- Lines 3–6: Length `4n` is always enough (proved above). The tree is built once, from the root down and back up.
- Lines 8–15: The node index `v` and its interval `[lo, hi)` travel together as arguments; the interval is never stored. Each internal node combines its children after both are done.
- Lines 21–30: Only the half containing `i` is visited. Line 30 repairs the node after its child changed: one node per level.
- Lines 36–42: The three cases. The order of the tests matters for speed, not correctness: both tests must come before the split, so that leaves are never split.
- Lines 44–48: The update added 9 to `a[2]`, so the range sum and the root both grow by 9.

### Listing 2: Iterative bottom-up tree for any associative merge

```python
class SegTree:
    """Point update, range query for any associative op with an identity."""
    def __init__(self, a, op, identity):
        self.n, self.op, self.identity = len(a), op, identity
        self.t = [identity] * self.n + list(a)       # leaf i is at n + i
        for p in range(self.n - 1, 0, -1):
            self.t[p] = op(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        t, p = self.t, i + self.n
        t[p] = x
        p //= 2
        while p >= 1:
            t[p] = self.op(t[2 * p], t[2 * p + 1])   # left child first
            p //= 2

    def query(self, l, r):
        """op over a[l:r], in order."""
        t, op = self.t, self.op
        left = right = self.identity
        l += self.n
        r += self.n
        while l < r:
            if l % 2 == 1:                 # l is a right child: take it, move on
                left = op(left, t[l])
                l += 1
            if r % 2 == 1:                 # r - 1 is a left child: take it
                r -= 1
                right = op(t[r], right)
            l //= 2
            r //= 2
        return op(left, right)

s = SegTree([5, 3, 8, 6, 2, 7], min, float('inf'))
print(s.query(0, 4), s.query(2, 4), s.query(3, 6))   # 3 6 2
s.update(4, 9)
print(s.query(3, 6))                                 # 6
w = SegTree(list('abc'), lambda x, y: x + y, '')
print(w.query(0, 3), w.query(1, 3), w.t[1])          # abc bc bca
```

- Lines 3–7: Exactly `2n` slots; `t[0]` is unused. Parents are filled from the highest index down, so children are always ready.
- Lines 9–15: Write the leaf, then recompute its ancestors. The even child is always the left argument.
- Lines 20–32: `left` grows at its right end and `right` at its left end, so the pieces stay in array order. When the two borders meet, join the two parts.
- Lines 38–39: With `n = 3` the root combines the leaves in the order b, c, a. Queries are still correct; only reading `t[1]` directly would be wrong here.

### Listing 3: Lazy propagation: range add, range sum [Advanced]

```python
class RangeAddSum:
    def __init__(self, a):
        self.n = len(a)
        self.sum = [0] * (4 * self.n)
        self.lazy = [0] * (4 * self.n)       # owed to the children, already in sum[v]
        self._build(1, 0, self.n, a)

    def _build(self, v, lo, hi, a):
        if hi - lo == 1:
            self.sum[v] = a[lo]
            return
        mid = (lo + hi) // 2
        self._build(2 * v, lo, mid, a)
        self._build(2 * v + 1, mid, hi, a)
        self.sum[v] = self.sum[2 * v] + self.sum[2 * v + 1]

    def _apply(self, v, length, x):          # add x to every element of node v
        self.sum[v] += x * length
        self.lazy[v] += x

    def _push(self, v, lo, mid, hi):         # hand the tag to both children
        if self.lazy[v]:
            self._apply(2 * v, mid - lo, self.lazy[v])
            self._apply(2 * v + 1, hi - mid, self.lazy[v])
            self.lazy[v] = 0

    def add(self, l, r, x, v=1, lo=0, hi=None):
        """a[i] += x for every i in range(l, r)"""
        if hi is None:
            hi = self.n
        if r <= lo or hi <= l:
            return
        if l <= lo and hi <= r:
            self._apply(v, hi - lo, x)
            return
        mid = (lo + hi) // 2
        self._push(v, lo, mid, hi)           # before touching the children
        self.add(l, r, x, 2 * v, lo, mid)
        self.add(l, r, x, 2 * v + 1, mid, hi)
        self.sum[v] = self.sum[2 * v] + self.sum[2 * v + 1]

    def query(self, l, r, v=1, lo=0, hi=None):
        if hi is None:
            hi = self.n
        if r <= lo or hi <= l:
            return 0
        if l <= lo and hi <= r:
            return self.sum[v]
        mid = (lo + hi) // 2
        self._push(v, lo, mid, hi)
        return self.query(l, r, 2 * v, lo, mid) + self.query(l, r, 2 * v + 1, mid, hi)

s = RangeAddSum([1, 2, 3, 4])
s.add(0, 3, 10)
print(s.sum[1:8], s.lazy[1:4])     # [40, 23, 17, 1, 2, 13, 4] [0, 10, 0]
print(s.query(1, 4))               # 29
print(s.sum[1:8], s.lazy[1:4])     # [40, 23, 17, 11, 12, 13, 4] [0, 0, 0]
```

- Lines 17–19: Applying an update to a whole node needs only its length. The node's own sum is now right; the children are not told yet.
- Lines 21–25: Push-down: both children receive the tag exactly as if the update had been applied to them, and the debt is cleared.
- Lines 27–40: Same three cases as a query. The push comes before the children are touched, and line 40 recomputes this node after them.
- Lines 42–51: Queries push too: they are about to read the children, whose sums would be stale otherwise.
- Lines 54–57: After the add, the node `0:2` holds 23 with tag 10 and its leaves still say 1 and 2. The query goes through that node, so the tag moves down and the leaves become 11 and 12.

### Listing 4: First index at or after l with a value ≥ x [Advanced]

```python
class MaxTree:
    def __init__(self, a):
        self.size = 1
        while self.size < len(a):
            self.size *= 2                    # a perfect tree: pad to a power of two
        pad = [float('-inf')] * (self.size - len(a))
        self.t = [0] * self.size + list(a) + pad
        for p in range(self.size - 1, 0, -1):
            self.t[p] = max(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        p = i + self.size
        self.t[p] = x
        while p > 1:
            p //= 2
            self.t[p] = max(self.t[2 * p], self.t[2 * p + 1])

    def first_at_least(self, l, x):
        """Smallest i >= l with a[i] >= x, or -1. Needs l < len(a)."""
        t, v = self.t, l + self.size
        while True:
            while v % 2 == 0:                 # a left child: the parent starts here too
                v //= 2
            if t[v] >= x:                     # the answer is inside node v
                while v < self.size:
                    v *= 2
                    if t[v] < x:              # not in the left half
                        v += 1
                return v - self.size
            v += 1                            # nothing in v: jump over it
            if v & (v - 1) == 0:              # past the right edge of this level
                return -1

m = MaxTree([3, 1, 4, 1, 5, 9, 2, 6])
print(m.first_at_least(0, 6))        # 5
print(m.first_at_least(6, 5))        # 7
print(m.first_at_least(6, 7))        # -1
m.update(1, 8)
print(m.first_at_least(0, 6))        # 1
```

- Lines 3–7: Padding with `−∞` can never satisfy the condition, so an answer is always a real index.
- Lines 21–23: Climbing from a left child to its parent keeps the start position and enlarges the interval. An odd `v` is a right child (or the root), where climbing would include positions before `l`.
- Lines 24–29: Node `v` contains an answer. Prefer the left half; if its maximum is too small, the answer is in the right half.
- Lines 30–32: Everything in node `v` is below `x`. The node to its right starts just after it. A power of two is the first index of a level, so reaching one means there was nothing further right.

### Listing 5: A summary node: maximum subarray of any range

```python
def leaf(x):
    return (x, x, x, x)                       # total, best prefix, best suffix, best

def merge(L, R):
    if L is None:                             # None is the identity (an empty range)
        return R
    if R is None:
        return L
    return (L[0] + R[0],
            max(L[1], L[0] + R[1]),
            max(R[2], R[0] + L[2]),
            max(L[3], R[3], L[2] + R[1]))

class MaxSubarray:
    def __init__(self, a):
        self.n = len(a)
        self.t = [None] * self.n + [leaf(x) for x in a]
        for p in range(self.n - 1, 0, -1):
            self.t[p] = merge(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        p = i + self.n
        self.t[p] = leaf(x)
        while p > 1:
            p //= 2
            self.t[p] = merge(self.t[2 * p], self.t[2 * p + 1])

    def query(self, l, r):
        """Largest sum of a non-empty subarray inside a[l:r] (l < r)."""
        left = right = None
        l += self.n
        r += self.n
        while l < r:
            if l % 2:
                left = merge(left, self.t[l])
                l += 1
            if r % 2:
                r -= 1
                right = merge(self.t[r], right)
            l //= 2
            r //= 2
        return merge(left, right)[3]

m = MaxSubarray([2, -5, 3, 4, -1, 2, -9, 6])
print(m.query(0, 8), m.query(0, 3), m.query(1, 2))   # 8 3 -5
m.update(6, -1)
print(m.query(0, 8))                                 # 13
```

- Lines 4–12: The merge is the crossing step of divide and conquer: a best subarray lies in the left half, in the right half, or is a suffix of the left joined to a prefix of the right.
- Lines 30–42: This merge depends on order, so the two accumulators are essential here.
- Lines 44–47: The best range is `[3, 4, -1, 2]` = 8. Weakening the `−9` to `−1` lets it extend to the end: 8 − 1 + 6 = 13.

### Listing 6: A tree over 10⁹ positions, created on demand [Advanced]

```python
class SparseSum:
    """a[0:size] starts as zeros; nodes exist only where something was added."""
    def __init__(self, size):
        self.size = size
        self.left, self.right, self.total = [0, 0], [0, 0], [0, 0]   # node 0 = empty, 1 = root

    def add(self, i, x):
        v, lo, hi = 1, 0, self.size
        while True:
            self.total[v] += x               # node v covers i
            if hi - lo == 1:
                return
            mid = (lo + hi) // 2
            side = self.left if i < mid else self.right
            if side[v] == 0:                 # create the missing child
                side[v] = len(self.total)
                self.left.append(0)
                self.right.append(0)
                self.total.append(0)
            v = side[v]
            if i < mid:
                hi = mid
            else:
                lo = mid

    def query(self, l, r, v=1, lo=0, hi=None):
        if hi is None:
            hi = self.size
        if v == 0 or r <= lo or hi <= l:     # an empty node contributes 0
            return 0
        if l <= lo and hi <= r:
            return self.total[v]
        mid = (lo + hi) // 2
        return self.query(l, r, self.left[v], lo, mid) + self.query(l, r, self.right[v], mid, hi)

s = SparseSum(10**9)
s.add(5, 2)
s.add(999_999_999, 7)
s.add(1000, 1)
print(s.query(0, 1000), s.query(0, 1001), s.query(1000, 10**9))   # 2 3 8
print(len(s.total) - 1)                                           # 72
```

- Line 5: Three parallel lists replace the heap layout, whose indices would run into the billions. Node 0 means "nothing here".
- Lines 7–24: Every node on the way down covers `i`, so its total grows by `x`. At most one new node per level.
- Lines 26–34: The usual query, with one extra case: an absent node is an all-zero interval.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| build | `Θ(n)` | `Θ(n)` | `Θ(n)`: `4n` or `2n` slots | There are `2n − 1` nodes and each is computed once from its two children. |
| point update | `Θ(log n)` | `Θ(log n)` | `O(log n)` stack, `O(1)` iterative | Exactly the nodes whose interval contains `i` change: one per level. |
| range query | `O(1)` (the whole array) | `Θ(log n)` | `O(log n)` stack, `O(1)` iterative | At most 2 nodes per level are cut by a border of the query, so at most 4 per level are visited. |
| range update with lazy tags | `O(1)` (the whole array) | `Θ(log n)` | `Θ(n)` for the tags | Stops at the same pieces as a query; each visited node pushes to two children in `O(1)`. |
| descent (first position, `k`-th) | – | `Θ(log n)` | `O(1)` | One child is discarded per level, and climbing goes up at most once. |
| dynamic tree, `q` updates over `U` positions | – | `O(log U)` each | `O(q log U)` | At most one new node per level and update. |

**These bounds count merges.** If a merge is not `O(1)` (concatenating strings, merging sorted lists), multiply by its cost. A tree whose nodes store sorted lists needs `Θ(n log n)` memory, for example.

**In practice**, for `n = 10⁵` and `2 · 10⁵` operations: recursive 1.72 s, iterative 0.72 s. For small arrays nothing beats `sum(a[l:r])`: with `n = 100`, a slice sum took 0.36 µs on average and an iterative tree query 1.0 µs.

## Worked examples

### One query, one update

For `a = [2, 5, 1, 4, 9, 3, 6, 8]`, compute the sum of `a[1:7]`, then set `a[2] = 10` and list the nodes that change.

**Step 1.** The root `0:8` is partial. Both halves are partial too: `0:4` is cut at 1 and `4:8` is cut at 7.

```text
tree, children indented under their parent:
38
  12
    7
      2
      5
    5
      1
      4
  26
    12
      9
      3
    14
      6
      8
```

**Step 2.** In `0:4`: `0:2` is partial, giving leaf `0:1` (disjoint, 0) and leaf `1:2` (5); `2:4` is contained, giving 5. In `4:8`: `4:6` is contained (12); `6:8` is partial, giving leaf `6:7` (6) and a disjoint leaf.

```text
tree, children indented under their parent:
38
  12
    7
      2
      5 *
    5 *
      1
      4
  26
    12 *
      9
      3
    14
      6 *
      8
* = highlighted
```

**Step 3.** Total: `5 + 5 + 12 + 6 = 28`. Visited: 1 + 2 + 4 + 4 = 11 nodes, never more than 4 on a level.

**Step 4.** Update index 2: leaf 10 becomes 10 (was 1); its parent `10 + 4 = 14`; then `7 + 14 = 21`; then the root `21 + 26 = 47`. Four nodes, one per level.

```text
tree, children indented under their parent:
47 *
  21 *
    7
      2
      5
    14 *
      10 *
      4
  26
    12
      9
      3
    14
      6
      8
* = highlighted
```

**Takeaway:** A query is cut out of a few stored pieces; an update repairs one path.

### Order matters: the iterative query on strings

A tree with `op` = concatenation over `["a", "b", "c", "d"]` has `t[4:8] = a, b, c, d`, `t[2] = ab`, `t[3] = cd`. Trace `query(0, 3)` in listing 2.

**Step 1.** Start: `l = 0 + 4 = 4`, `r = 3 + 4 = 7`. The middle is nodes 4, 5, 6: a, b, c.

```text
array: [-, abcd, ab, cd, a, b, c, d]
l -> index 4
r -> index 7
highlighted indexes: 4, 5, 6
```

**Step 2.** `l = 4` is even: leave it. `r = 7` is odd: `r = 6`, take `t[6]`: `right = "c"`. Halve: `l = 2`, `r = 3`. The middle is node 2.

```text
array: [-, abcd, ab, cd, a, b, c, d]
l -> index 2
r -> index 3
highlighted indexes: 2
```

**Step 3.** `l = 2` is even. `r = 3` is odd: `r = 2`, take `t[2]` **in front**: `right = "ab" + "c" = "abc"`. Halve: `l = r = 1`, stop.

**Step 4.** Result: `left + right = "" + "abc" = "abc"`. A single accumulator that appends every piece would have produced `"c"` and then `"cab"`.

**Takeaway:** Pieces from the right border arrive in reverse order, so each goes in front of the previous ones.

### A lazy tag travels down

Run listing 3 on `[1, 2, 3, 4]`: `add(0, 3, 10)`, then `query(1, 4)`. The nodes are 1 (`0:4`), 2 (`0:2`), 3 (`2:4`) and leaves 4 to 7.

**Step 1.** Build: `sum[1:8] = [10, 3, 7, 1, 2, 3, 4]`, all tags 0.

```text
tree, children indented under their parent:
10
  3
    1
    2
  7
    3
    4
```

**Step 2.** `add(0, 3, 10)`: the root is partial (nothing to push). Node 2 is contained: sum `3 + 10 · 2 = 23`, tag 10; its leaves are not touched. Node 3 is partial: leaf 6 becomes 13. Back up: node 3 is `13 + 4 = 17`, the root `23 + 17 = 40`.

```text
tree, children indented under their parent:
40
  23 *
    1
    2
  17
    13 *
    4
* = highlighted
```

**Step 3.** `query(1, 4)`: node 3 is contained: 17. Node 2 is partial, so **push**: leaves 4 and 5 become 11 and 12, tag 2 is cleared. Leaf 5 is contained: 12.

```text
tree, children indented under their parent:
40
  23
    11 *
    12 *
  17
    13
    4
* = highlighted
```

**Step 4.** Answer: `12 + 17 = 29`, and indeed `12 + 13 + 4 = 29`. Without the push, leaf 5 would have answered 2 and the result would be 19.

**Takeaway:** A tag may wait at a node forever, but it must move down before anyone looks below that node.

### Finding the next big enough value

In the maximum tree of `[3, 1, 4, 1, 5, 9, 2, 6]` (8 leaves at indices 8 to 15), run `first_at_least(1, 6)` of listing 4.

**Step 1.** Start at leaf `v = 1 + 8 = 9` (value 1). It is odd, so no climbing. `1 < 6`: skip it, `v = 10`.

```text
tree, children indented under their parent:
9
  4
    3
      3
      1 *
    4
      4
      1
  9
    9
      5
      9
    6
      2
      6
* = highlighted
```

**Step 2.** `v = 10` is even: climb to 5 (interval `2:4`, still starting at 2). Its maximum `4 < 6`: skip, `v = 6`.

```text
tree, children indented under their parent:
9
  4
    3
      3
      1
    4 *
      4
      1
  9
    9
      5
      9
    6
      2
      6
* = highlighted
```

**Step 3.** `v = 6` is even: climb to 3 (interval `4:8`). Its maximum `9 ≥ 6`: the answer is inside.

```text
tree, children indented under their parent:
9
  4
    3
      3
      1
    4
      4
      1
  9 *
    9
      5
      9
    6
      2
      6
* = highlighted
```

**Step 4.** Descend: left child 6 has maximum `9 ≥ 6`, stay. Its left child 12 holds `5 < 6`, so go to 13. That is a leaf: index `13 − 8 = 5`.

```text
tree, children indented under their parent:
9
  4
    3
      3
      1
    4
      4
      1
  9 *
    9 *
      5
      9 *
    6
      2
      6
* = highlighted
```

**Step 5.** The values at indices 1, 2 and 3 were ruled out by looking at two nodes, and the descent ruled out index 4 on the way down. On `n = 10⁶` elements the walk takes at most about 40 steps, against up to `10⁶` for a scan.

**Takeaway:** Climb while the start position stays the same, skip nodes that cannot contain the answer, then descend with "left first".

## Mistakes and edge cases

### Mixing closed and half-open ranges

Many problem statements ask about `left..right` inclusive. This chapter's trees take `[l, r)`. Convert once, at the call: `query(left, right + 1)`. Converting inside the tree in one place and not in another is the most common segment-tree bug.

### Allocating 2n slots for the recursive layout

For `n = 5` the recursive tree uses index 15. An array of 10 raises `IndexError`. Use `4n`, or twice the next power of two. The iterative version is a different layout and really does fit in `2n`.

### Wrong identity

Returning 0 for a disjoint range in a **minimum** tree makes almost every answer 0: for `[5, 3]`, the query `[0:1]` becomes `min(5, 0) = 0`. The identity of min is `+∞`. If no natural identity exists, use `None` and handle it in the merge (listing 5).

### Pushing too late, or not at all

The push belongs right before the recursion into the children, in **both** update and query. Pushing after the recursive calls adds the tag to children that were already changed or read. A second classic slip is `lazy[child] = lazy[v]` instead of `+=`, which discards a tag the child was still carrying.

### "A segment tree node must store the answer"

It must store enough to **merge**. The answer is often one field of a larger summary (best subarray), or is computed from the summary at the end (average from sum and count).

### "Any array problem with ranges needs a segment tree"

Without updates, prefix sums or a sparse table are shorter and faster. If all updates come first and one read follows, a difference array is enough. Reach for this tree when updates and queries interleave and nothing simpler fits.

### Boundaries to test

- `n = 1`: the root is a leaf. `n = 0`: the recursive build would never reach length 1; handle it before building.
- Empty query `l == r`: must return the identity.
- Query of the whole array, and queries touching index `0` and `n − 1`.
- `n` that is not a power of two: 3, 5, 6 and 7 reveal layout mistakes that 4 and 8 hide.

### Starting to code before naming the summary

Say it in this order: "Updates and range queries are interleaved, so prefix sums cost `O(n)` per update. I will use a segment tree. Each node stores ⟨summary⟩; two neighbours merge like this; the identity is ⟨e⟩. Both operations are `O(log n)`." Then write the iterative version unless you need range updates. If the operation is a plain sum, offer a Fenwick tree as the shorter option.

## Summary

- **Segment tree:** the array halved again and again; every node stores the merged value of its interval. Update and query are both `O(log n)`; build is `Θ(n)`.
- **Why it works:** each element is in one interval per level (cheap updates), and every range is a disjoint union of at most two intervals per level (cheap queries). At most 4 visited nodes per level, because only nodes cut by `l` or `r` branch.
- **Layout:** recursive, children `2v` and `2v + 1`, array of `4n` (index 15 is used for `n = 5`). Iterative, leaves at `n + i`, exactly `2n`.
- **The merge must be associative** and should have an identity. Order may matter: keep the left piece on the left (two accumulators). If a merge is not associative, store more: (sum, count) for averages, (total, prefix, suffix, best) for the maximum subarray.
- **Lazy tags:** `sum[v]` includes its own tag; the tag is what the children are still owed. Push before touching the children, in updates **and** queries; recompute the parent afterwards.
- **Descent:** first position with a property, or the `k`-th item, in `O(log n)` by looking at the left child at each level.
- **Huge positions:** compress coordinates offline, or create nodes on demand. Persistent trees copy one path per update.
- **Choose something simpler if you can:** prefix sums or a sparse table without updates, a Fenwick tree for sums, a difference array when all updates come first.

### Templates

#### Iterative tree (point update, range query)

```python
def build(a, op, e):
    n = len(a)
    t = [e] * n + list(a)
    for p in range(n - 1, 0, -1):
        t[p] = op(t[2 * p], t[2 * p + 1])
    return t

def update(t, n, op, i, x):
    p = i + n
    t[p] = x
    while p > 1:
        p //= 2
        t[p] = op(t[2 * p], t[2 * p + 1])

def query(t, n, op, e, l, r):        # a[l:r]
    left = right = e
    l, r = l + n, r + n
    while l < r:
        if l % 2:
            left = op(left, t[l])
            l += 1
        if r % 2:
            r -= 1
            right = op(t[r], right)
        l, r = l // 2, r // 2
    return op(left, right)
```

#### Lazy skeleton (range add, range max)

```python
class RangeAddMax:
    def __init__(self, n):
        self.n = n
        self.best, self.tag = [0] * (4 * n), [0] * (4 * n)

    def _apply(self, v, x):
        self.best[v] += x                # for sums: x * length
        self.tag[v] += x

    def _push(self, v):
        self._apply(2 * v, self.tag[v])
        self._apply(2 * v + 1, self.tag[v])
        self.tag[v] = 0

    def add(self, l, r, x, v=1, lo=0, hi=None):
        hi = self.n if hi is None else hi
        if r <= lo or hi <= l:
            return
        if l <= lo and hi <= r:
            return self._apply(v, x)
        mid = (lo + hi) // 2
        self._push(v)
        self.add(l, r, x, 2 * v, lo, mid)
        self.add(l, r, x, 2 * v + 1, mid, hi)
        self.best[v] = max(self.best[2 * v], self.best[2 * v + 1])

    def query(self, l, r, v=1, lo=0, hi=None):
        hi = self.n if hi is None else hi
        if r <= lo or hi <= l:
            return float('-inf')
        if l <= lo and hi <= r:
            return self.best[v]
        mid = (lo + hi) // 2
        self._push(v)
        return max(self.query(l, r, 2 * v, lo, mid), self.query(l, r, 2 * v + 1, mid, hi))
```

#### Descent in a perfect tree

```python
def first_leaf(t, size, x):          # first i with a[i] >= x in a max tree
    if t[1] < x:
        return -1
    v = 1
    while v < size:
        v *= 2
        if t[v] < x:                 # nothing on the left
            v += 1
    return v - size
```

## Practice problems

### Range sums with point updates

- Level: beginner
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/segment-trees/#pr-segment-trees-range-sum-mutable

Given a list `a` and a list of operations, process them in order. `["set", i, x]` assigns `a[i] = x`. `["sum", l, r]` asks for the sum of `a[l:r]` (half-open). Return the answers of all `sum` operations.

#### Examples

```text
a = [1, 3, 5], ops = [["sum", 0, 3], ["set", 1, 2], ["sum", 0, 3], ["sum", 1, 2]]
=> [9, 8, 2]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ len(ops) ≤ 10⁵`
- `0 ≤ l ≤ r ≤ n`
- the input list must not be modified

#### Hints

1. With prefix sums, how many entries does one `set` change?
2. Store the sums of halves, quarters, eighths, … Which of them contain index `i`?
3. Leaves at `n + i`, parents at `⌊v / 2⌋`: write the leaf and repair its ancestors.

#### Brute force

Keep a copy of the list and add up the slice for every query.

```python
def run_ops(a, ops):
    a = list(a)
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            a[x] = y
        else:
            out.append(sum(a[x:y]))
    return out
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Iterative segment tree of sums.

```python
def run_ops(a, ops):
    n = len(a)
    t = [0] * n + list(a)
    for p in range(n - 1, 0, -1):
        t[p] = t[2 * p] + t[2 * p + 1]
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            p = x + n
            t[p] = y
            while p > 1:
                p //= 2
                t[p] = t[2 * p] + t[2 * p + 1]
        else:
            l, r, total = x + n, y + n, 0
            while l < r:
                if l % 2:
                    total += t[l]
                    l += 1
                if r % 2:
                    r -= 1
                    total += t[r]
                l //= 2
                r //= 2
            out.append(total)
    return out
```

Time: `O(n + q log n)`. Space: `O(n)`.

#### Why it works

After the build and after every `set`, `t[p] = t[2p] + t[2p + 1]` holds for all `1 ≤ p < n`: an assignment to one leaf can only break it at that leaf's ancestors, and exactly those are recomputed, from the bottom up. The query loop keeps "`total` plus the sum of the nodes `l … r − 1` equals the answer": odd borders are moved into `total`, and whole sibling pairs are replaced by their parents. Addition is commutative, so one accumulator is enough.

### Minimum of a range, and how often it occurs

- Level: easy
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/segment-trees/#pr-segment-trees-min-and-count

Process operations on a list `a`: `["set", i, x]` assigns, and `["min", l, r]` with `l < r` asks for the pair (minimum of `a[l:r]`, number of positions in the range holding it). Return the list of pairs.

#### Examples

```text
a = [3, 1, 2, 1, 1], ops = [["min", 0, 5], ["min", 0, 2], ["set", 1, 4], ["min", 0, 3]]
=> [(1, 3), (1, 1), (2, 1)]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ len(ops) ≤ 10⁵`

#### Hints

1. Suppose you know (minimum, count) for two neighbouring halves. What is the pair for both together?
2. Three cases: the left minimum is smaller, the right one is smaller, or they are equal.
3. The identity is `(+∞, 0)`.

#### Brute force

Take the slice, its minimum, and count.

```python
def min_and_count(a, ops):
    a = list(a)
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            a[x] = y
        else:
            piece = a[x:y]
            low = min(piece)
            out.append((low, piece.count(low)))
    return out
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Segment tree whose nodes store the pair (minimum, count).

```python
def min_and_count(a, ops):
    def merge(p, q):
        if p[0] != q[0]:
            return p if p[0] < q[0] else q
        return (p[0], p[1] + q[1])

    n = len(a)
    t = [None] * n + [(x, 1) for x in a]
    for p in range(n - 1, 0, -1):
        t[p] = merge(t[2 * p], t[2 * p + 1])
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            p = x + n
            t[p] = (y, 1)
            while p > 1:
                p //= 2
                t[p] = merge(t[2 * p], t[2 * p + 1])
        else:
            res = (float('inf'), 0)
            l, r = x + n, y + n
            while l < r:
                if l % 2:
                    res = merge(res, t[l])
                    l += 1
                if r % 2:
                    r -= 1
                    res = merge(res, t[r])
                l //= 2
                r //= 2
            out.append(res)
    return out
```

Time: `O(n + q log n)`. Space: `O(n)`.

#### Why it works

Each pair describes a set of positions: its minimum and how many positions attain it. For two disjoint sets the minimum of the union is the smaller of the two minima, and the positions attaining it are those of the side with the smaller minimum, or of both sides on a tie. So the merge is exactly the summary of the union, which makes it associative and commutative. The count cannot be recovered from the minimum alone, which is why both are stored.

### Longest increasing subsequence with a bounded step

- Level: medium
- Patterns: 1D DP, Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/segment-trees/#pr-segment-trees-lis-with-gap

Return the length of the longest **strictly increasing** subsequence of `nums` in which neighbouring elements differ by at most `k`.

#### Examples

```text
nums = [4, 2, 1, 4, 3, 4, 5, 8, 15], k = 3
=> 5

nums = [1, 5], k = 1
=> 1
```

- For example 1, 3, 4, 5, 8. The step 8 → 15 is too large.

#### Constraints

- `1 ≤ len(nums) ≤ 10⁵`
- `1 ≤ nums[i], k ≤ 10⁵`

#### Hints

1. Let `best[v]` be the length of the longest valid subsequence so far that ends with the value `v`.
2. A new element `x` extends the best subsequence ending in one of the values `x − k … x − 1`.
3. That is a range maximum over **values**, followed by a point update at `x`.

#### Brute force

Quadratic DP over positions: extend the best earlier element that is smaller by at most `k`.

```python
def length_of_lis(nums, k):
    dp = []
    for i, x in enumerate(nums):
        best = 0
        for j in range(i):
            if 0 < x - nums[j] <= k:
                best = max(best, dp[j])
        dp.append(best + 1)
    return max(dp)
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Maximum tree indexed by value: `best[x] = 1 + max(best[x - k : x])`.

```python
def length_of_lis(nums, k):
    n = max(nums) + 1                  # one leaf per value 0..max
    t = [0] * (2 * n)
    answer = 0
    for x in nums:
        l, r, best = max(0, x - k) + n, x + n, 0
        while l < r:                   # maximum over the values x-k .. x-1
            if l % 2:
                best = max(best, t[l])
                l += 1
            if r % 2:
                r -= 1
                best = max(best, t[r])
            l //= 2
            r //= 2
        best += 1
        answer = max(answer, best)
        p = x + n
        while p >= 1 and t[p] < best:  # ancestors already >= best need no change
            t[p] = best
            p //= 2
    return answer
```

Time: `O(n log V)` for values up to `V`. Space: `O(V)`.

#### Why it works

Invariant: before reading element `x`, leaf `v` holds the length of the longest valid subsequence of the elements read so far that ends with the value `v` (0 if none). A valid subsequence ending with this `x` is `x` alone or extends one ending with a value in `x − k … x − 1`, and only the ending value matters for the extension. So its length is one more than the maximum over that value range.

The leaf keeps the larger of its old and new values. The update loop stops early when a node already holds at least `best`: then all its ancestors, being maxima over larger intervals, do too. The patience method of the LIS chapter does not carry over, because "the smallest tail is always best" fails: a small tail may be too far below the next element.

### Falling squares

- Level: hard
- Patterns: Intervals / sweep line
- On the page: https://sanoy24.github.io/dsa-academy-site/segment-trees/#pr-segment-trees-falling-squares

Squares fall one after another onto the `x`-axis. `positions[i] = [left, side]` is a square of the given side covering `left ≤ x < left + side`. It falls until it lands on the ground or on top of an earlier square that it overlaps in `x` (touching edges do not hold it up). After each square, report the greatest height reached by any square so far.

#### Examples

```text
positions = [[1, 2], [2, 3], [6, 1]]
=> [2, 5, 5]

positions = [[100, 100], [200, 100]]
=> [100, 100]
```

- The second square rests on the first: 2 + 3 = 5. The third lands on the ground.

#### Constraints

- `1 ≤ len(positions) ≤ 1000` (make it work for `10⁵`)
- `1 ≤ left ≤ 10⁸`
- `1 ≤ side ≤ 10⁶`

#### Hints

1. The new top is `side` plus the current maximum height over the square's range. Then the whole range gets that height.
2. Range maximum plus range assignment. Coordinates are huge, but only `2n` of them matter.
3. The new height is at least everything it covers, so "assign" is the same as "raise to at least `h`". Such tags never need to be pushed down.

#### Brute force

Compare each new square with all earlier ones.

```python
def falling_squares(positions):
    tops, out = [], []                  # tops[j] = height of the top of square j
    for i, (left, side) in enumerate(positions):
        base = 0
        for j in range(i):
            l2, s2 = positions[j]
            if left < l2 + s2 and l2 < left + side:
                base = max(base, tops[j])
        tops.append(base + side)
        out.append(max(tops))
    return out
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Compress the coordinates; maximum tree with permanent "raise to at least `h`" tags.

```python
def falling_squares(positions):
    xs = sorted({x for left, side in positions for x in (left, left + side)})
    rank = {x: i for i, x in enumerate(xs)}
    size = len(xs) - 1                  # leaf i is the stretch xs[i] .. xs[i + 1]
    best = [0] * (4 * size)             # max height inside the node
    whole = [0] * (4 * size)            # every point of the node is at least this high

    def raise_to(v, lo, hi, l, r, h):
        if r <= lo or hi <= l:
            return
        best[v] = max(best[v], h)
        if l <= lo and hi <= r:
            whole[v] = max(whole[v], h)
            return
        mid = (lo + hi) // 2
        raise_to(2 * v, lo, mid, l, r, h)
        raise_to(2 * v + 1, mid, hi, l, r, h)

    def top(v, lo, hi, l, r):
        if r <= lo or hi <= l:
            return 0
        if l <= lo and hi <= r:
            return best[v]
        mid = (lo + hi) // 2
        return max(whole[v], top(2 * v, lo, mid, l, r), top(2 * v + 1, mid, hi, l, r))

    out = []
    for left, side in positions:
        l, r = rank[left], rank[left + side]
        h = top(1, 0, size, l, r) + side
        raise_to(1, 0, size, l, r, h)
        out.append(best[1])
    return out
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

**Reduction.** Let `H(x)` be the height of the pile at `x`. A square over `[left, left + side)` rests on the highest point below it, so its top is `h = side + max H` over the range, and afterwards `H(x) = h` there. Between two consecutive coordinates `H` is constant, so one leaf per stretch is enough. Half-open stretches give the touching rule: a square ending at 200 and one starting at 200 share no leaf.

**Tags without push-down.** Because `h` is larger than every height in the range, assigning `h` equals `H(x) = max(H(x), h)`, and such updates commute. Invariant: `H(x)` is the maximum of `whole` over all nodes containing `x`, and `best[v]` is the maximum of the updates that reached some point of `v` from `v` or below. A query that stops at a contained node uses `best`, and at every partial node above it adds `whole`, the updates that covered all of that node. The nodes strictly above a contained node are exactly the partial ones on the path, so nothing is missed.

### Longest run of one letter, under edits

- Level: hard
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/segment-trees/#pr-segment-trees-longest-repeating

You get a string `s`, a string `chars` and a list `indices` of the same length `q`. Edit `i` replaces `s[indices[i]]` by `chars[i]`; edits accumulate. Return, after each edit, the length of the longest substring made of one repeated letter.

#### Examples

```text
s = "babacc", chars = "bcb", indices = [1, 3, 3]
=> [3, 3, 4]

s = "abyzz", chars = "aa", indices = [2, 1]
=> [2, 3]
```

- bbbacc, bbbccc, bbbbcc.

#### Constraints

- `1 ≤ len(s), q ≤ 10⁵`
- lowercase letters

#### Hints

1. Rescanning costs `O(n)` per edit. What summary of two halves gives the longest run of the whole?
2. A run may cross the middle. You need the run that touches the left end and the run that touches the right end of each half.
3. The prefix run of the whole extends into the right half only if the left half is entirely one run.

#### Brute force

Apply the edit and scan the whole string.

```python
def longest_repeating(s, chars, indices):
    s, out = list(s), []
    for c, i in zip(chars, indices):
        s[i] = c
        best = run = 1
        for j in range(1, len(s)):
            run = run + 1 if s[j] == s[j - 1] else 1
            best = max(best, run)
        out.append(best)
    return out
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Each node stores the prefix run, the suffix run and the best run of its interval.

```python
def longest_repeating(s, chars, indices):
    s, n = list(s), len(s)
    pre, suf, best = [1] * (4 * n), [1] * (4 * n), [1] * (4 * n)

    def pull(v, lo, mid, hi):
        a, b = 2 * v, 2 * v + 1
        joined = s[mid - 1] == s[mid]          # does a run cross the middle?
        pre[v] = pre[a] + (pre[b] if joined and pre[a] == mid - lo else 0)
        suf[v] = suf[b] + (suf[a] if joined and suf[b] == hi - mid else 0)
        best[v] = max(best[a], best[b], suf[a] + pre[b] if joined else 0)

    def build(v, lo, hi):
        if hi - lo > 1:
            mid = (lo + hi) // 2
            build(2 * v, lo, mid)
            build(2 * v + 1, mid, hi)
            pull(v, lo, mid, hi)

    def update(v, lo, hi, i):
        if hi - lo > 1:
            mid = (lo + hi) // 2
            if i < mid:
                update(2 * v, lo, mid, i)
            else:
                update(2 * v + 1, mid, hi, i)
            pull(v, lo, mid, hi)

    build(1, 0, n)
    out = []
    for c, i in zip(chars, indices):
        s[i] = c
        update(1, 0, n, i)
        out.append(best[1])
    return out
```

Time: `O(n + q log n)`. Space: `O(n)`.

#### Why it works

**The merge.** The longest run of an interval lies in the left half, in the right half, or crosses the middle. A crossing run exists only if the two letters at the middle are equal, and then it is the longest suffix run of the left joined to the longest prefix run of the right. The prefix run of the whole is the prefix run of the left, unless that fills the left half completely and continues across the middle; the suffix run is symmetric.

**The update.** An edit at `i` changes the comparison `s[mid - 1] == s[mid]` only at nodes whose interval contains both positions, so in particular contains `i`. All nodes containing `i` are recomputed from the leaf up, and no other node can change. A leaf always has all three values 1, so nothing is written there.

### Booking concert tickets in groups

- Level: interview
- Patterns: Data-structure design, Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/segment-trees/#pr-segment-trees-concert-tickets

A hall has `n` rows of `m` seats, numbered from 0. Seats in a row are always sold from left to right. Two kinds of requests arrive, each for `k` people who accept only rows `0 … maxRow`:

- `["gather", k, maxRow]`: all `k` must sit side by side in one row. Choose the smallest row with enough room, sell the seats, and answer `[row, first seat]`. If no row fits, sell nothing and answer `[]`.
- `["scatter", k, maxRow]`: they may be split up. If rows `0 … maxRow` have at least `k` free seats in total, sell the smallest free (row, seat) pairs and answer `True`; otherwise sell nothing and answer `False`.

Write `run_show(n, m, ops)` returning all answers in order.

#### Examples

```text
n = 2, m = 5, ops = [["gather", 4, 0], ["gather", 2, 0], ["scatter", 5, 1], ["scatter", 5, 1]]
=> [[0, 0], [], True, False]
```

- The scatter takes the last seat of row 0 and four seats of row 1. Then one seat is left.

#### Constraints

- `1 ≤ n ≤ 5 · 10⁴`
- `1 ≤ m, k ≤ 10⁹`
- `0 ≤ maxRow < n`
- `1 ≤ len(ops) ≤ 5 · 10⁴`

#### Hints

1. Only the number of free seats per row matters. `gather` asks for the first row with `free >= k`; `scatter` asks for a prefix sum.
2. Keep two values per node: the maximum and the sum of free seats. `gather` is a descent in the maximum.
3. `scatter` fills rows from the front. A full row stays full: remember the first row that is not full, and each row is skipped once in total.

#### Brute force

Keep free seats per row in a list and scan it for each request.

```python
def run_show(n, m, ops):
    free, out = [m] * n, []
    for kind, k, max_row in ops:
        if kind == 'gather':
            answer = []
            for row in range(max_row + 1):
                if free[row] >= k:
                    answer = [row, m - free[row]]
                    free[row] -= k
                    break
            out.append(answer)
        elif sum(free[:max_row + 1]) < k:
            out.append(False)
        else:
            row = 0
            while k > 0:
                taken = min(k, free[row])
                free[row] -= taken
                k -= taken
                row += 1
            out.append(True)
    return out
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

One perfect tree with a maximum and a sum per node: descent for `gather`, prefix sum plus a moving first-open-row pointer for `scatter`.

```python
def run_show(n, m, ops):
    size = 1
    while size < n:
        size *= 2
    most = [0] * size + [m] * n + [0] * (size - n)
    total = most[:]
    for p in range(size - 1, 0, -1):
        most[p] = max(most[2 * p], most[2 * p + 1])
        total[p] = total[2 * p] + total[2 * p + 1]

    def sell(row, k):
        p = row + size
        most[p] -= k
        while p >= 1:
            total[p] -= k
            if p > 1:
                most[p // 2] = max(most[p], most[p ^ 1])   # p ^ 1 is the sibling
            p //= 2

    def prefix(r):                       # free seats in rows 0 .. r - 1
        p, s = r + size, 0
        while p > 1:
            if p % 2:
                s += total[p - 1]        # the left sibling lies inside the prefix
            p //= 2
        return s

    first_open, out = 0, []
    for kind, k, max_row in ops:
        if kind == 'gather':
            v = 1
            if most[1] >= k:
                while v < size:
                    v *= 2
                    if most[v] < k:
                        v += 1
            row = v - size
            if most[1] < k or row > max_row:
                out.append([])
            else:
                out.append([row, m - most[v]])
                sell(row, k)
        elif prefix(max_row) + total[max_row + size] < k:
            out.append(False)
        else:
            while k > 0:
                free = most[first_open + size]
                taken = min(k, free)
                if taken:
                    sell(first_open, taken)
                k -= taken
                if taken == free:
                    first_open += 1      # this row is full for ever
            out.append(True)
    return out
```

Time: `O(n + q log n)` in total. Space: `O(n)`.

#### Why it works

**gather.** The descent finds the smallest row in the whole hall with at least `k` free seats: if the left half has such a row, every row there comes before the right half. If that row is beyond `maxRow`, then no allowed row fits, because it is the smallest one that does. Its free seats are the last ones, so the group starts at seat `m − free`.

**scatter.** The prefix sum decides whether there is room. The seats to sell are the smallest free pairs, which means filling rows in order starting with the first row that is not full. Rows never regain seats, so every row before `first_open` stays full and the pointer never moves back. The total room was checked, so the loop stays within rows `0 … maxRow`.

**Cost.** Each pass of the `scatter` loop either finishes the request or completes a row. That is at most `n + q` passes over the whole run, each `O(log n)`: an amortized argument on top of a worst-case structure. One request alone can still cost `O(n log n)`.

Next chapter: [Fenwick Trees](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md)
