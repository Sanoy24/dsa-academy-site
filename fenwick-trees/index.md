---
title: "Fenwick Trees"
description: "Prefix sums under updates in a few lines: why i & −i works, O(n) building, range updates and counting inversions. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/
chapter: 85
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["prefix-sums","bit-manipulation"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Fenwick Trees

Prefix sums under updates, using the lowest set bit.

Chapter 85 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Say exactly which elements slot `i` of a Fenwick tree covers, and why the lowest set bit `i & -i` is the right length.
- Implement `prefix` and `add` in a few lines each, and **prove** that both visit `O(log n)` slots and the right ones.
- Build the tree in `O(n)`, and explain it as a segment tree without its right children.
- Turn the structure around with a **difference array**: range update with point query, and range update with range query using two trees.
- Count inversions, compute ranks and find the **`k`-th smallest** element by binary lifting over the slots.
- Explain why general range queries need an **inverse** operation, with a counterexample for minimum, and choose between a Fenwick tree and a segment tree.

**Builds on:**

- [Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md): You need `P[i]` = the sum of the first `i` elements, the range formula `P[r] − P[l]` for `a[l:r]`, and difference arrays (add `v` at `l`, subtract it at `r`). A Fenwick tree keeps `P` available while the array changes.
- [Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md): You need the lowest set bit: `x & -x` keeps only that bit, for example `12 = 1100₂` gives `4`. Subtracting it clears it: `12 − 4 = 8`. The whole structure rests on these two facts.

## Introduction

A shop wants to know at any time "how much have we sold up to day `i`?", while late corrections to earlier days keep coming in. A list of daily amounts makes corrections easy and totals slow. A list of running totals does the opposite: correcting day 1 changes every later total.

A **Fenwick tree** (also **binary indexed tree**, published by Peter Fenwick in 1994) is a compromise that looks almost like magic: one plain list of `n` numbers, no pointers, two loops of three lines each. Slot `i` holds the total of a block of days ending at day `i`. The length of the block is the lowest set bit of `i`: slot 7 covers one day, slot 6 two days, slot 8 eight days.

To get the total of the first 7 days, split 7 into its binary parts, `7 = 4 + 2 + 1`, and read three slots: the first 4 days, the next 2, the last 1. Any number up to a million has at most 20 binary digits, so any total needs at most 20 reads.

**Predict:** The total of the first 13 days is read from one slot per set bit of 13. How many slots is that?

**Answer:** 3. **3**: `13 = 8 + 4 + 1 = 1101₂`. The slots are 13 (one day), 12 (four days) and 8 (eight days).

## What slot i covers, and why i & −i

Write `low(i) = i & −i` for the lowest set bit of `i ≥ 1`. The slots are numbered from 1, and slot `i` stores the sum of the `low(i)` elements ending with the `i`-th one. In 0-based slices:

```text
tree[i] = sum(a[i − low(i) : i])
```

Slot i covers low(i) elements and ends at the i-th.

```text
1 · 3 · 5 · 7 ·
2 2 · · 6 6 · ·
4 4 4 4 · · · ·
8 8 8 8 8 8 8 8
```

Columns are the elements `a[0]` to `a[7]`. Each row holds the slots with the same lowest bit: 1, 2, 4 and 8. A number `i` is written on every element that slot `i` covers.

**Why this length?** Look at the binary form of `i`. Removing the lowest bit gives `i − low(i)`, which is a number with one bit fewer. So "the first `i` elements" splits into "the first `i − low(i)` elements" and one block that a single slot stores. Repeat until nothing is left: the number of blocks is the number of set bits.

**Why start at 1?** `low(0) = 0`: slot 0 would cover nothing, and the loops below would never move away from it. Shifting by one also makes `prefix(i)` mean "the first `i` elements", exactly `P[i]` from the prefix-sums chapter.

> **A segment tree without its right children**
>
> For `n` a power of two, draw the segment tree of sums and cross out every **right** child. A right child is redundant: it equals its parent minus its left sibling. What remains, the root and all left children, is exactly `n` nodes, and they are the `n` Fenwick slots. This is why the structure needs subtraction, and why it needs half the memory.

```text
tree, children indented under their parent:
38 *
  12 *
    7 *
      2 *
      5
    5
      1 *
      4
  26
    12 *
      9 *
      3
    14
      6 *
      8
* = highlighted
```

The [segment tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) for `a = [2, 5, 1, 4, 9, 3, 6, 8]`. The ringed nodes are the Fenwick slots: read in order of their right ends they give `tree[1:] = [2, 7, 1, 12, 9, 12, 6, 38]`.

## The query path: remove the lowest bit

```python
def prefix(tree, i):          # sum of the first i elements
    total = 0
    while i > 0:
        total += tree[i]
        i -= i & -i           # clear the lowest set bit
    return total

print(prefix([0, 2, 7, 1, 12, 9, 12, 6, 38], 7))   # 30
```

> **The query is correct and reads one slot per set bit**
>
> Invariant: at the top of the loop, `total` + (sum of the first `i` elements, for the current `i`) = the answer. It holds at the start with `total = 0`. One step reads the sum of `a[i - low(i) : i]`, which is the last block of the current prefix, and what is left is the prefix of length `i − low(i)`. At the end `i = 0` and the remaining prefix is empty, so `total` is the answer.
>
> Each step clears one set bit of `i`, so the number of steps is the number of set bits, at most `⌊log₂ n⌋ + 1`. ∎

```text
1 · 3 · 5 · 7 ·
2 2 · · 6 6 · ·
4 4 4 4 · · · ·
8 8 8 8 8 8 8 8
highlighted (row, column): (0, 6) (1, 4) (1, 5) (2, 0) (2, 1) (2, 2) (2, 3)
```

`prefix(7)`: slot 7 (one element), slot 6 (two), slot 4 (four). The three blocks tile the first 7 columns.

**Range sums** come from subtraction, as with prefix sums: the sum of `a[l:r]` is `prefix(r) - prefix(l)`. That is up to twice `log₂ n` reads, on average about `log₂ n` because half of the bits of a random index are 0.

## The update path: add the lowest bit

Adding `x` to one element must change **every slot that covers it**, and no other. The claim is that these slots are found by repeatedly **adding** the lowest bit.

```python
def add(tree, i, x):          # a[i] += x, i is 0-based
    i += 1                    # element i is the (i + 1)-th
    while i < len(tree):
        tree[i] += x
        i += i & -i

t = [0, 2, 7, 1, 12, 9, 12, 6, 38]
add(t, 2, 9)
print(t)                      # [0, 2, 7, 10, 21, 9, 12, 6, 47]
```

> **Theorem: the slots covering position p are p, p + low(p), and so on**
>
> Count positions from 1. Slot `j` covers position `p` when `j − low(j) < p ≤ j`. Slot `p` covers `p`, and no smaller slot does. Let `low(p) = 2ᵏ` and `q = p + 2ᵏ`. We show: **a slot `j > p` covers `p` exactly when it covers `q`.** Then the slots covering `p` are `p` itself plus those covering `q`, and repeating the argument from `q` gives the whole path.
>
> **From p to q.** Let `j > p` cover `p`, with `low(j) = 2ᵐ`. Then `p` lies strictly between `j − 2ᵐ` and `j`, which are neighbouring multiples of `2ᵐ`. So `p` is not a multiple of `2ᵐ`, hence `k < m`. Now `j` is a multiple of `2ᵏ` larger than `p`, and the next one after `p` is `q`, so `q ≤ j`. Also `q > p > j − 2ᵐ`. So `j` covers `q`.
>
> **From q to p.** Let `j` cover `q`, with `low(j) = 2ᵐ`. Adding `2ᵏ` to `p` makes a carry, so `q` is a multiple of `2ᵏ⁺¹`. First, `m > k`: this is clear if `j = q`. If `j > q`, then `q` lies strictly between two neighbouring multiples of `2ᵐ`, so it is not a multiple of `2ᵐ`, which forces `m > k + 1`. Now `j − 2ᵐ` is a multiple of `2ᵏ⁺¹` and is less than `q`, so `j − 2ᵐ ≤ q − 2ᵏ⁺¹ < p`. Together with `p < q ≤ j` this says that `j` covers `p`. ∎

**Cost.** Each step at least doubles the lowest bit (the carry above), and it can double at most `⌊log₂ n⌋` times before the index exceeds `n`. So an update touches at most `⌊log₂ n⌋ + 1` slots.

```text
tree, children indented under their parent:
8 *
  4 *
    2
      1
    3 *
  6
    5
  7
* = highlighted
```

Every slot points to `i + low(i)`. An update of the third element climbs `3 → 4 → 8`. A slot's children are the shorter blocks inside its own block.

> **"add", not "assign"**
>
> The structure stores sums, so it understands changes, not new values. To set `a[i] = x`, keep the array next to the tree and call `add(i, x - a[i])`, then store `x` in `a`.

## Building in O(n)

Calling `add` for each element costs `O(n log n)`. Two linear methods exist, and both follow directly from the definition:

- **Push to the parent.** Start with `tree[i] = a[i - 1]`. For `i = 1, 2, …, n`: add `tree[i]` to `tree[i + low(i)]`. When `i` is reached, all blocks inside its own block belong to smaller indices and have already been added, so `tree[i]` is final. Each slot is passed on once.
- **From prefix sums.** `tree[i] = P[i] - P[i - low(i)]`: the definition itself.

Why is the first one complete? The block of `i` consists of element `i` and the blocks of its children `i − 1`, `i − 2`, `i − 4`, … (all `i − 2ʲ` with `2ʲ < low(i)`). For `i = 8` these are the slots 7, 6 and 4 with lengths 1, 2 and 4, plus the element itself: `1 + 2 + 4 + 1 = 8`. Measured for `n = 10⁶`: `n` calls of `add` 1.29 s, the linear build 0.10 s.

## Range updates with a difference array

Let `D[i] = a[i] − a[i − 1]` be the difference array (with `a[−1] = 0`), so that `a[i] = D[0] + … + D[i]`. Adding `v` to all of `a[l:r]` changes only two differences: `D[l]` by `+v` and `D[r]` by `−v`.

**Range update, point query.** Keep a Fenwick tree **over D**. A range update is two calls of `add`; the value `a[i]` is `prefix(i + 1)`. This is the difference array of [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) without its weakness: values can be read at any moment.

**Range update, range query.** Now we want `P[x] = a[0] + … + a[x − 1]` in terms of `D`. Element `D[d]` is part of `a[d], a[d + 1], …, a[x − 1]`: that is `x − d` times. So

```text
P[x] = Σ D[d] · (x − d) = x · Σ D[d] − Σ D[d] · d
```

All sums run over d = 0 … x − 1.

Neither sum on the right depends on `x` except through its upper limit, so both are prefix sums, one of `D[d]` and one of `D[d] · d`. **Two Fenwick trees** give range updates and range sums in `O(log n)` (listing 3), without any lazy tags. On `n = 10⁵` with `10⁵` range updates and `10⁵` range sums this took 0.65 s, against 5.55 s for the recursive lazy segment tree of the previous chapter.

## A tree of counts: inversions, ranks, k-th smallest

Let `a[v]` be **how many items with value `v`** we have seen. Then `prefix(v)` counts the items smaller than `v`, in `O(log n)`, while items come and go. Values that are large, negative or not integers are first replaced by their ranks (coordinate compression).

**Inversions** (pairs `i < j` with `a[i] > a[j]`): scan from left to right; for each element, count the earlier ones that are larger, then insert it (listing 2). Merge sort does the same job in `O(n log n)`, but the tree also gives the answer **per element** and after every step.

**The `k`-th smallest by binary lifting.** We want the largest `pos` whose first `pos` values contain fewer than `k` items; then the value `pos` is the answer. Build `pos` from its highest bit down: try to add `2ʲ`, and keep it if the block added still leaves fewer than `k` items in total.

> **Why one slot answers each trial**
>
> When bit `j` is tried, `pos` is a sum of higher powers, so it is a multiple of `2ʲ⁺¹`. Hence `low(pos + 2ʲ) = 2ʲ`, and slot `pos + 2ʲ` covers exactly `a[pos : pos + 2ʲ]`: the block we want to add. If that sum is less than the remaining `k`, all of these items come before the `k`-th one: skip them and reduce `k`. Counts are non-negative, so prefix sums never decrease, and the greedy choice of bits finds the largest valid `pos`, just as in binary search. One read per bit: `O(log n)`. ∎

A binary search that calls `prefix` for every probe would cost `O(log² n)`. With `n = 10⁶` and `10⁵` lookups: 2.60 s against 0.30 s for lifting.

> **What interviewers want to hear**
>
> "I need the number of earlier elements smaller than this one, and elements keep arriving. That is a prefix sum over a changing array of counts, so a Fenwick tree over the ranks: `O(n log n)` in total." In Python, mention that a sorted list with `bisect.insort` is a simple alternative with `O(n)` insertion.

## Why min and max do not work in general

A Fenwick tree stores blocks that end at special places. A range `a[l:r]` that starts elsewhere is obtained by **removing** a prefix, which needs an inverse operation. Sum has one (subtraction), and so do XOR (itself) and multiplication by non-zero numbers modulo a prime (division). Minimum, maximum and gcd do not.

> **Two arrays with the same prefix minima**
>
> `[1, 5]` and `[1, 3]` both have the prefix minima 1 and 1. But the minimum of `a[1:2]` is 5 in one and 3 in the other. No formula using only prefix minima can tell them apart.
>
> **Updates fail too.** With `a = [1, 5]`, slot 2 stores `min(1, 5) = 1`. Raise `a[0]` from 1 to 9: slot 2 must become 5, but the stored 1 does not say where it came from or what the second smallest value is.

**What does work:** prefix maxima (or minima) when values only ever **improve**. If every update raises an element, `tree[i] = max(tree[i], x)` along the update path is right, because the old value can never be the maximum of a block after a larger one was written into it. This is enough for many DP problems, such as the longest increasing subsequence (coding exercise 3). For general range minima with updates, use a [segment tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md); without updates, a [sparse table](https://sanoy24.github.io/dsa-academy-site/sparse-tables/index.md).

## Two dimensions

*Advanced/Optional*

Apply the idea to rows and columns at once: slot `(i, j)` stores the sum of the rectangle of the `low(i)` rows ending at `i` and the `low(j)` columns ending at `j`. Both loops are simply nested (listing 5). A prefix rectangle is tiled by (blocks of `i`) × (blocks of `j`), and an element `(p, q)` is covered by slot `(i, j)` exactly when `i` covers `p` and `j` covers `q`. So both proofs carry over, one dimension at a time.

Update and query cost `O(log R · log C)`. A general rectangle needs four prefix queries with inclusion and exclusion, as in the 2D prefix sums. A 2D segment tree has the same bounds and several times the code.

## Fenwick tree or segment tree?

|  | Fenwick tree | Segment tree |
| --- | --- | --- |
| memory | `n + 1` numbers | `2n` (iterative) to `4n` |
| code | two loops of three lines | 20 to 50 lines |
| range query | needs an inverse | any associative merge |
| range update + range query | sums only, two trees | anything that works with lazy tags |
| `k`-th item | binary lifting | descent |
| two dimensions | nested loops | a tree of trees |

Both are `O(log n)` per operation. Measured on `n = 10⁵` with `10⁵` updates and `10⁵` range sums in Python: Fenwick 0.46 s, iterative segment tree 0.90 s, recursive segment tree 1.27 s.

**Rule of thumb:** sums, counts or XOR with point updates: Fenwick. Anything else with updates: segment tree. No updates at all: neither, use prefix sums or a sparse table.

**Real uses.** Fenwick introduced the structure to keep cumulative frequencies for adaptive arithmetic coding in data compression, where symbol counts change after every symbol. Today it appears in rank statistics (Kendall's τ counts inversions), leaderboards with bounded scores, order-book depth by price level, and weighted random sampling with changing weights (a `k`-th item search).

## See it

```text
1 · 3 · 5 · 7 ·
2 2 · · 6 6 · ·
4 4 4 4 · · · ·
8 8 8 8 8 8 8 8
```

Which elements each slot covers for `n = 8`. In column `p`, reading downwards, stand the slots an update of that element must change.

```text
1 · 3 · 5 · 7 ·
2 2 · · 6 6 · ·
4 4 4 4 · · · ·
8 8 8 8 8 8 8 8
highlighted (row, column): (0, 6) (1, 4) (1, 5) (2, 0) (2, 1) (2, 2) (2, 3)
```

Query: `prefix(7)` reads the slots 7, 6 and 4. No two share a column.

```text
1 · 3 · 5 · 7 ·
2 2 · · 6 6 · ·
4 4 4 4 · · · ·
8 8 8 8 8 8 8 8
highlighted (row, column): (0, 2) (2, 2) (3, 2)
```

Update of `a[2]`: the slots in its column are 3, 4 and 8, the path `i → i + low(i)`.

```text
tree, children indented under their parent:
8
  4
    2
      1
    3
  6
    5
  7
```

The slots as a tree with parent `i + low(i)`. The root 8 covers everything.

## The code

### Listing 1: The standard Fenwick tree

```python
class Fenwick:
    """Prefix sums under point updates. a is 0-based; prefix(i) = sum(a[:i])."""
    def __init__(self, a):
        self.n = len(a)
        self.tree = [0] + list(a)          # slot 0 is never used
        for i in range(1, self.n + 1):     # O(n) build: pass each block to its parent
            j = i + (i & -i)
            if j <= self.n:
                self.tree[j] += self.tree[i]

    def add(self, i, x):
        """a[i] += x"""
        i += 1                             # element i is the (i + 1)-th
        while i <= self.n:
            self.tree[i] += x
            i += i & -i                    # the next block that contains it

    def prefix(self, i):
        """sum(a[:i])"""
        total = 0
        while i > 0:
            total += self.tree[i]
            i -= i & -i                    # drop the block just added
        return total

    def range_sum(self, l, r):
        """sum(a[l:r])"""
        return self.prefix(r) - self.prefix(l)

f = Fenwick([2, 5, 1, 4, 9, 3, 6, 8])
print(f.tree)                          # [0, 2, 7, 1, 12, 9, 12, 6, 38]
print(f.prefix(7), f.range_sum(1, 7))  # 30 28
f.add(2, 9)
print(f.range_sum(1, 7), f.tree)       # 37 [0, 2, 7, 10, 21, 9, 12, 6, 47]
```

- Lines 3–9: Slot `i` starts with its own element. By the time the loop reaches `i`, all shorter blocks inside its block have been added, so it is final and can be passed on to `i + low(i)`.
- Lines 11–16: The only place where the 0-based index is shifted. Then climb: adding the lowest bit visits exactly the slots that cover the element.
- Lines 18–24: No shift here: the argument is a **count** of elements. Subtracting the lowest bit walks through the binary parts of `i`.
- Lines 26–28: The inverse at work: a range is a difference of two prefixes.
- Lines 30–34: Slots 3, 4 and 8 changed by 9; all others stayed.

### Listing 2: Counting inversions with a tree of counts

```python
def count_inversions(a):
    rank = {x: i for i, x in enumerate(sorted(set(a)), 1)}   # ranks 1..m, equal values share one
    m = len(rank)
    tree = [0] * (m + 1)
    inversions = 0
    for seen, x in enumerate(a):
        i, not_larger = rank[x], 0
        while i > 0:                       # earlier elements <= x
            not_larger += tree[i]
            i -= i & -i
        inversions += seen - not_larger    # earlier elements > x
        i = rank[x]
        while i <= m:                      # insert x
            tree[i] += 1
            i += i & -i
    return inversions

print(count_inversions([3, 1, 4, 1, 5]))   # 3
print(count_inversions([5, 4, 3, 2, 1]))   # 10
```

- Lines 2–4: Compression: only the order matters, so replace values by ranks. Starting the ranks at 1 lets us use them directly as slots.
- Lines 6–11: `seen` elements came before. Those not larger than `x` are a prefix of the counts; the rest are larger, and each forms an inversion with `x`.
- Lines 12–15: Insert after counting, so that an element is never compared with itself.
- Lines 18–19: The pairs are (3, 1), (3, 1) and (4, 1). Equal elements are not inversions.

### Listing 3: Range update and range sum with two trees

```python
class RangeFenwick:
    """a starts as n zeros. Two trees over the differences D: D[d] and D[d] * d."""
    def __init__(self, n):
        self.n = n
        self.b1 = [0] * (n + 2)
        self.b2 = [0] * (n + 2)

    def _add(self, d, x):                  # D[d] += x
        i, xd = d + 1, x * d
        while i <= self.n + 1:
            self.b1[i] += x
            self.b2[i] += xd
            i += i & -i

    def add(self, l, r, x):
        """a[i] += x for i in range(l, r)"""
        self._add(l, x)
        self._add(r, -x)                   # r may be n: that is why there is one extra slot

    def get(self, i):
        """a[i]: a prefix sum of D"""
        i, total = i + 1, 0
        while i > 0:
            total += self.b1[i]
            i -= i & -i
        return total

    def prefix(self, x):
        """sum(a[:x]) = x * sum(D[:x]) - sum(d * D[d] for d < x)"""
        i, s1, s2 = x, 0, 0
        while i > 0:
            s1 += self.b1[i]
            s2 += self.b2[i]
            i -= i & -i
        return x * s1 - s2

    def range_sum(self, l, r):
        return self.prefix(r) - self.prefix(l)

f = RangeFenwick(5)
f.add(1, 4, 3)                             # a = [0, 3, 3, 3, 0]
f.add(3, 5, 10)                            # a = [0, 3, 3, 13, 10]
print([f.get(i) for i in range(5)])        # [0, 3, 3, 13, 10]
print(f.range_sum(2, 5), f.range_sum(0, 2))   # 26 3
```

- Lines 8–13: One change of `D[d]` updates both trees on the same path: by `x` in the first and by `x · d` in the second.
- Lines 15–18: A range update is two changes of `D`. Changing `D[n]` has no effect on any element, but the slot must exist or be skipped.
- Lines 20–26: If only single values are needed, this and `b1` are the whole structure: range update, point query.
- Lines 28–35: The formula from the text. `s1` and `s2` are read on the same path.

### Listing 4: A sorted multiset of small integers: rank and k-th

```python
class Multiset:
    """Items are integers in range(m)."""
    def __init__(self, m):
        self.m = m
        self.tree = [0] * (m + 1)
        self.top = 1 << m.bit_length() - 1     # the largest power of two <= m

    def add(self, v, times=1):                 # times = -1 removes one copy
        i = v + 1
        while i <= self.m:
            self.tree[i] += times
            i += i & -i

    def rank(self, v):
        """How many items are < v?"""
        total = 0
        while v > 0:
            total += self.tree[v]
            v -= v & -v
        return total

    def kth(self, k):
        """The k-th smallest item, k = 1, 2, ... (k <= number of items)."""
        pos, step = 0, self.top
        while step:
            if pos + step <= self.m and self.tree[pos + step] < k:
                pos += step                    # these items all come before the k-th
                k -= self.tree[pos]
            step //= 2
        return pos

s = Multiset(8)
for v in [2, 7, 0, 7, 3, 2, 5, 7]:
    s.add(v)
print(s.rank(5), s.rank(8))                    # 4 8
print([s.kth(k) for k in range(1, 9)])         # [0, 2, 2, 3, 5, 7, 7, 7]
s.add(2, -1)
print(s.kth(3))                                # 3
```

- Line 6: Subtraction binds tighter than `<<` in Python, so this is `2` to the power (bit length − 1).
- Lines 22–30: Binary lifting from the highest bit down. Slot `pos + step` covers exactly the `step` values after the first `pos`. At the end, `pos` values hold fewer than `k` items and one more value would reach `k`: so the answer is the value `pos`.
- Lines 37–38: Removing an item is adding `−1`. Never remove what is not there: the lifting needs non-negative counts.

### Listing 5: Two dimensions: point update, rectangle sum [Advanced]

```python
class Fenwick2D:
    def __init__(self, R, C):
        self.R, self.C = R, C
        self.tree = [[0] * (C + 1) for _ in range(R + 1)]

    def add(self, r, c, x):
        i = r + 1
        while i <= self.R:
            row, j = self.tree[i], c + 1
            while j <= self.C:             # start again at c + 1 for every row slot
                row[j] += x
                j += j & -j
            i += i & -i

    def prefix(self, r, c):
        """Sum of the first r rows and first c columns."""
        total = 0
        while r > 0:
            row, j = self.tree[r], c
            while j > 0:
                total += row[j]
                j -= j & -j
            r -= r & -r
        return total

    def rect(self, r1, c1, r2, c2):
        """Sum over rows r1..r2-1 and columns c1..c2-1."""
        return (self.prefix(r2, c2) - self.prefix(r1, c2)
                - self.prefix(r2, c1) + self.prefix(r1, c1))

f = Fenwick2D(3, 4)
f.add(0, 0, 5)
f.add(1, 2, 7)
f.add(2, 3, 1)
print(f.prefix(3, 4), f.rect(1, 1, 3, 4), f.rect(0, 1, 2, 3))   # 13 8 7
```

- Lines 6–13: The column index must be reset for each row slot. A single shared `j` that is not reset is the classic mistake here.
- Lines 26–29: Inclusion and exclusion with four prefix rectangles.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| `prefix(i)` | `O(1)` (`i` a power of two) | about `½ log₂ n` reads | `O(log n)` | `O(1)` | One read per set bit of `i`, at most `⌊log₂ n⌋ + 1`. |
| `add(i, x)` | `O(1)` (`i + 1 = n`, for example) | – | `O(log n)` | `O(1)` | The lowest bit at least doubles at each step, until the index passes `n`. |
| build | – | – | `Θ(n)` | `n + 1` numbers | Each slot is passed to its parent once. |
| range update + point or range query | – | – | `O(log n)` | `O(n)`, one or two trees | Two point updates on the difference array; the answer is one or two prefix sums per border. |
| `k`-th item | – | – | `O(log n)` | `O(1)` | One slot is read per power of two. |
| 2D update and query | – | – | `O(log R · log C)` | `Θ(RC)` | A path of rows, and for each row slot a path of columns. |

**In practice:** the constant is small. Counting the inversions of `10⁵` random numbers took 0.17 s with the tree; comparing all pairs took 0.33 s for only `4 000` numbers.

**Large powers of two and caches:** in compiled languages, long paths at power-of-two distances can hit the same cache lines. It matters only for very large trees and is not an issue in Python.

## Worked examples

### One query and one update by hand

For `a = [2, 5, 1, 4, 9, 3, 6, 8]` build the tree, compute `prefix(7)`, then add 9 to `a[2]`.

**Step 1.** Build: slots with odd index hold one element: 2, 1, 9, 6. Slot 2 covers two: `2 + 5 = 7`; slot 6: `9 + 3 = 12`. Slot 4 covers four: `2 + 5 + 1 + 4 = 12`. Slot 8 covers all: 38.

```text
array: [-, 2, 7, 1, 12, 9, 12, 6, 38]
```

**Step 2.** `prefix(7)`: `7 = 111₂`: read `tree[7]` = 6. Clear the lowest bit: `6 = 110₂`: read 12. Clear: `4 = 100₂`: read 12. Clear: 0, stop. Total `6 + 12 + 12 = 30`.

```text
array: [-, 2, 7, 1, 12, 9, 12, 6, 38]
highlighted indexes: 4, 6, 7
```

**Step 3.** Check: `38 − 8 = 30`. ✓

**Step 4.** `add(2, 9)`: position `3 = 011₂`. Slot 3 becomes 10. `3 + 1 = 4`: slot 4 becomes 21. `4 + 4 = 8`: slot 8 becomes 47. `8 + 8 = 16 > 8`, stop.

```text
array: [-, 2, 7, 10, 21, 9, 12, 6, 47]
highlighted indexes: 3, 4, 8
```

**Takeaway:** Queries remove the lowest bit and go down to 0. Updates add it and go up past `n`.

### Counting inversions

Run listing 2 on `[3, 1, 4, 1, 5]`. The ranks are 1 → 1, 3 → 2, 4 → 3, 5 → 4.

**Step 1.** 3 (rank 2): nothing seen, 0 inversions. Insert: counts by rank are 0, 1, 0, 0.

```text
array: [0, 1, 0, 0]
highlighted indexes: 1
```

**Step 2.** 1 (rank 1): 1 seen, 0 of them `≤ 1`: 1 inversion, the pair (3, 1). Counts 1, 1, 0, 0.

```text
array: [1, 1, 0, 0]
highlighted indexes: 0
```

**Step 3.** 4 (rank 3): 2 seen, both `≤ 4`: 0 inversions. Counts 1, 1, 1, 0.

```text
array: [1, 1, 1, 0]
highlighted indexes: 2
```

**Step 4.** 1 (rank 1): 3 seen, one is `≤ 1`: 2 inversions, the pairs (3, 1) and (4, 1). Counts 2, 1, 1, 0.

```text
array: [2, 1, 1, 0]
highlighted indexes: 0
```

**Step 5.** 5 (rank 4): 4 seen, all `≤ 5`: 0. Total **3**. The arrays shown are the logical counts; the tree stores their block sums.

**Takeaway:** Scan the positions in order and let the tree index the values: a two-condition count becomes a loop plus a prefix sum.

### Range update and range sum with two trees

An array of 5 zeros gets `add(1, 4, 3)`. Compute the sums of `a[:3]` and `a[:5]` with the formula `P[x] = x · Σ D[d] − Σ D[d] · d`.

**Step 1.** The array is now `[0, 3, 3, 3, 0]`. Its differences: `D[1] = 3` and `D[4] = −3`, all others 0.

```text
array: [0, 3, 0, 0, -3]
highlighted indexes: 1, 4
```

**Step 2.** The second tree holds `D[d] · d`: `3 · 1 = 3` at `d = 1` and `−3 · 4 = −12` at `d = 4`.

```text
array: [0, 3, 0, 0, -12]
highlighted indexes: 1, 4
```

**Step 3.** `P[3]`: `Σ D = 3` and `Σ D · d = 3` over `d < 3`. So `3 · 3 − 3 = 6 = 0 + 3 + 3`. ✓

**Step 4.** `P[5]`: `Σ D = 0` and `Σ D · d = 3 − 12 = −9`. So `5 · 0 + 9 = 9 = 3 · 3`. ✓ After the end of the range the first term vanishes and the second holds the finished total.

**Takeaway:** Count how often each difference is used, separate the part that depends on `x`, and two ordinary prefix sums remain.

### The k-th smallest by lifting

The multiset {0, 2, 2, 3, 5, 7, 7, 7} has counts `[1, 0, 2, 1, 0, 1, 0, 3]` and slots `tree[1:] = [1, 1, 2, 4, 0, 1, 0, 8]`. Find the 6th smallest item.

**Step 1.** `pos = 0`, `k = 6`, step 8: slot 8 holds 8, which is not less than 6. Do not take it.

```text
array: [-, 1, 1, 2, 4, 0, 1, 0, 8]
highlighted indexes: 8
```

**Step 2.** Step 4: slot 4 holds `4 < 6`. The four items with values 0 to 3 come before the 6th. `pos = 4`, `k = 2`.

```text
array: [-, 1, 1, 2, 4, 0, 1, 0, 8]
highlighted indexes: 4
```

**Step 3.** Step 2: slot `4 + 2 = 6` covers the values 4 and 5 and holds `1 < 2`. `pos = 6`, `k = 1`.

```text
array: [-, 1, 1, 2, 4, 0, 1, 0, 8]
highlighted indexes: 6
```

**Step 4.** Step 1: slot 7 covers the value 6 and holds `0 < 1`. `pos = 7`, `k = 1`. Done: the answer is **7**. The first seven values (0 to 6) contain 5 items, so the 6th is a 7. ✓

```text
array: [-, 1, 1, 2, 4, 0, 1, 0, 8]
highlighted indexes: 7
```

**Takeaway:** Taking a step means "all these items come before the one I want". Compare with strict `<`: if the block reaches `k`, the item is inside it.

## Mistakes and edge cases

### Using index 0 as a slot

`0 & -0` is 0, so `add` starting at slot 0 loops for ever, and a query stopping at 0 never reads it. Shift once inside `add`. If the values of a counting problem start at 0, shift them too.

### Mixing up the two directions

Query: `i -= i & -i`. Update: `i += i & -i`. With both going down, `add` on `[0, 0, 0, 0]` at the third element would change the slots 3 and 2, and `prefix(4)` would still be 0. A way to remember it: a query is about the elements **before** `i`, an update concerns the totals **after** it.

### Assigning with add

`add(i, 10)` increases by 10. To set a value, add the difference to the old one, and remember the new value. Forgetting to store it makes the second assignment to the same index wrong.

### Off by one between "less" and "less or equal"

With a 0-based value `v`, `prefix(v)` counts items `< v` and `prefix(v + 1)` items `≤ v`. With 1-based ranks, `prefix(rank)` counts `≤`. Test with duplicates: `[2, 2, 2]` must have 0 inversions.

### "A Fenwick tree can do everything a segment tree can, only faster"

It handles prefixes, and ranges only through an inverse. Range minimum with arbitrary updates, maximum subarray or range assignment belong to segment trees. In the other direction, everything a Fenwick tree does, a segment tree can do as well, with more code.

### "tree[i] is the prefix sum up to i"

Only when `i` is a power of two. In the example `tree[7]` is 6, the 7th element alone, while the prefix sum is 30.

### Limits and sizes

- Values up to `10⁹`: compress to ranks first, or the list of slots will not fit in memory.
- Range updates change `D[r]` with `r = n` allowed: reserve one extra slot or skip that update.
- In languages with fixed-width integers, sums of `10⁵` values up to `10⁹` need 64 bits.
- Floats: adding and subtracting the same amount may leave a small error behind. Rebuild from time to time if that matters.

### Reciting the loops without knowing why

The usual follow-up is "why does `i & -i` work?". Answer: "Slot `i` stores a block of length `low(i)` ending at `i`. Removing the lowest bit jumps to the end of the block before it, so a query tiles the prefix. Adding the lowest bit jumps to the next larger block that contains this one, so an update reaches every slot covering the element." Then give the bound: one step per bit.

## Summary

- **Fenwick tree:** a list with slots `1 … n`; slot `i` stores the sum of the `low(i) = i & −i` elements ending at the `i`-th, that is `a[i - low(i) : i]`.
- **Query** (`i -= i & -i`): the blocks tile the first `i` elements, one per set bit. **Update** (`i += i & -i`): exactly the slots that cover the element. Both at most `⌊log₂ n⌋ + 1` steps.
- **Build** in `O(n)`: pass each slot once to `i + low(i)`. It is a segment tree without its right children.
- **Range sum** `prefix(r) - prefix(l)` needs an inverse: sum, XOR, counts. Not min, max or gcd. Prefix maxima work if values only increase.
- **Range updates:** tree over the difference array gives point reads; a second tree with `D[d] · d` gives range sums: `P[x] = x · Σ D − Σ D · d`.
- **Tree of counts** over ranks: inversions, "how many smaller so far", the `k`-th smallest by binary lifting in `O(log n)`.
- **Offline trick:** sort by one condition, count with the tree over the other; distinct values in a range = marks at last occurrences.
- **Against a segment tree:** less code, less memory and faster, but fewer operations.

### Templates

#### Fenwick tree

```python
class BIT:
    def __init__(self, n):
        self.n, self.t = n, [0] * (n + 1)

    def add(self, i, x):                 # a[i] += x, 0-based
        i += 1
        while i <= self.n:
            self.t[i] += x
            i += i & -i

    def prefix(self, i):                 # sum(a[:i])
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s
```

#### k-th item by binary lifting (non-negative counts)

```python
def kth(t, n, k):                        # 0-based value of the k-th item, k >= 1
    pos, step = 0, 1 << n.bit_length() - 1
    while step:
        if pos + step <= n and t[pos + step] < k:
            pos += step
            k -= t[pos]
        step //= 2
    return pos
```

#### Ranks for a tree of counts

```python
def slots(a):                            # 1-based ranks, equal values share a slot
    return {x: i for i, x in enumerate(sorted(set(a)), 1)}
```

## Practice problems

### Daily totals with late corrections

- Level: beginner
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-ledger

A ledger has `n` days, all starting at 0. Process the operations in order: `["add", d, x]` adds `x` (possibly negative) to day `d`; `["total", l, r]` asks for the sum over the days `l … r` **inclusive**. Return the answers to all `total` operations.

#### Examples

```text
n = 5, ops = [["add", 0, 10], ["add", 3, 5], ["total", 0, 3], ["add", 0, -4], ["total", 0, 2], ["total", 3, 3]]
=> [15, 6, 5]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ len(ops) ≤ 10⁵`
- `0 ≤ l ≤ r < n`

#### Hints

1. Which running totals does a correction on day `d` change?
2. A Fenwick tree gives the total of the first `i` days. Express the inclusive range with two such totals.
3. Days `l … r` inclusive: `prefix(r + 1) - prefix(l)`.

#### Brute force

Keep the daily amounts and add up the range.

```python
def ledger(n, ops):
    a, out = [0] * n, []
    for kind, x, y in ops:
        if kind == 'add':
            a[x] += y
        else:
            out.append(sum(a[x:y + 1]))
    return out
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Fenwick tree over the days.

```python
def ledger(n, ops):
    tree = [0] * (n + 1)

    def prefix(i):
        total = 0
        while i > 0:
            total += tree[i]
            i -= i & -i
        return total

    out = []
    for kind, x, y in ops:
        if kind == 'add':
            i = x + 1
            while i <= n:
                tree[i] += y
                i += i & -i
        else:
            out.append(prefix(y + 1) - prefix(x))
    return out
```

Time: `O(n + q log n)`. Space: `O(n)`.

#### Why it works

All slots start at 0, which is right for an empty ledger. An `add` changes exactly the slots whose block contains day `d` (the update theorem), so every slot always holds the sum of its block. `prefix(i)` adds up disjoint blocks that tile the first `i` days. The inclusive range is the first `r + 1` days without the first `l`.

### Rank of each arrival

- Level: easy
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-rank-in-stream

Runners cross a checkpoint one after another; `times[i]` is the time of the `i`-th runner on a personal clock, so the times are in no particular order. For each runner, report their rank among the runners seen so far, themselves included: 1 plus the number of earlier runners with a **strictly smaller** time.

#### Examples

```text
times = [50, 40, 60, 40, 45]
=> [1, 1, 3, 1, 3]
```

- For the last runner, 40 and 40 are smaller: rank 3.

#### Constraints

- `0 ≤ len(times) ≤ 10⁵`
- `−10⁹ ≤ times[i] ≤ 10⁹`
- all times are known in advance (the answer for `i` uses only the first `i + 1`)

#### Hints

1. Only the order of the values matters. Replace them by ranks among all values.
2. Keep a count per rank. "Earlier and smaller" is a prefix sum of the counts at that moment.
3. Ask first, then insert.

#### Brute force

Compare each time with all earlier ones.

```python
def ranks(times):
    return [1 + sum(t < x for t in times[:i]) for i, x in enumerate(times)]
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Compress, then a Fenwick tree of counts.

```python
def ranks(times):
    slot = {x: i for i, x in enumerate(sorted(set(times)), 1)}
    m = len(slot)
    tree = [0] * (m + 1)
    out = []
    for x in times:
        i, smaller = slot[x] - 1, 0          # slots strictly below x
        while i > 0:
            smaller += tree[i]
            i -= i & -i
        out.append(smaller + 1)
        i = slot[x]
        while i <= m:
            tree[i] += 1
            i += i & -i
    return out
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

Compression keeps the order: `x < y` exactly when `slot[x] < slot[y]`. Before runner `i` is handled, the counts describe exactly the earlier runners. The slots below `slot[x]` are the values strictly smaller than `x`, so the prefix up to `slot[x] - 1` counts earlier, strictly smaller times. Equal times are excluded because they share the slot of `x`.

### Queries on a permutation (move to front)

- Level: medium
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-move-to-front

A list starts as `1, 2, …, m`. For each query value `q`: report the current 0-based position of `q`, then move `q` to the front of the list. Return all reported positions.

#### Examples

```text
queries = [3, 1, 2, 1], m = 5
=> [2, 1, 2, 1]
```

- [1,2,3,4,5] → [3,1,2,4,5] → [1,3,2,4,5] → [2,1,3,4,5].

#### Constraints

- `1 ≤ m, len(queries) ≤ 10⁵`
- `1 ≤ q ≤ m`

#### Hints

1. Moving to the front of an array shifts everything. What if there were empty places in front?
2. Reserve one empty place in front for every query. Moving means: clear the old place, occupy the next free place in front.
3. The position of `q` is the number of occupied places before it: a prefix sum over 0s and 1s.

#### Brute force

Simulate with a Python list.

```python
def process_queries(queries, m):
    items = list(range(1, m + 1))
    out = []
    for q in queries:
        i = items.index(q)
        out.append(i)
        items.insert(0, items.pop(i))
    return out
```

Time: `O(len(queries) · m)`. Space: `O(m)`.

#### Optimized solution

Places `0 … Q + m − 1`; the first `Q` are free; a Fenwick tree counts occupied places.

```python
def process_queries(queries, m):
    Q = len(queries)
    size = Q + m
    tree = [0] * (size + 1)

    def add(i, x):
        i += 1
        while i <= size:
            tree[i] += x
            i += i & -i

    place = [0] * (m + 1)
    for v in range(1, m + 1):
        place[v] = Q + v - 1
        add(place[v], 1)
    out = []
    for step, q in enumerate(queries):
        i, before = place[q], 0            # occupied places before q
        while i > 0:
            before += tree[i]
            i -= i & -i
        out.append(before)
        add(place[q], -1)
        place[q] = Q - 1 - step            # the next free place in front
        add(place[q], 1)
    return out
```

Time: `O((Q + m) log(Q + m))`. Space: `O(Q + m)`.

#### Why it works

Invariant: reading the occupied places from left to right gives the current list. It holds at the start, when the values `1 … m` fill the last `m` places in order. A query clears the place of `q`, which removes it from the list, and occupies the place `Q − 1 − step`. All places before it are still free, and all occupied ones come after it, so `q` is now first. The relative order of the others does not change. The position in the list is the number of occupied places before `place[q]`, which is what the prefix sum counts.

### Cost of building a sorted list

- Level: medium
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-sorted-instructions

You insert the numbers of `instructions` one by one into an initially empty **sorted** list. Inserting `x` costs the smaller of these two: how many numbers in the list are strictly less than `x`, and how many are strictly greater. Return the total cost.

#### Examples

```text
instructions = [1, 5, 6, 2]
=> 1

instructions = [1, 2, 3, 6, 5, 4]
=> 3
```

- Costs 0, 0, 0 and min(1, 2) = 1.

#### Constraints

- `1 ≤ len(instructions) ≤ 10⁵`
- `1 ≤ instructions[i] ≤ 10⁵`

#### Hints

1. Both numbers are counts over a range of values in the current list.
2. Less than `x`: a prefix. Greater than `x`: everything minus those `≤ x`.
3. Two prefix sums per insertion, then one update.

#### Brute force

Count by scanning the earlier numbers.

```python
def create_sorted_array(instructions):
    cost = 0
    for i, x in enumerate(instructions):
        less = sum(y < x for y in instructions[:i])
        greater = sum(y > x for y in instructions[:i])
        cost += min(less, greater)
    return cost
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Fenwick tree of counts indexed by value.

```python
def create_sorted_array(instructions):
    m = max(instructions)
    tree = [0] * (m + 1)

    def count_up_to(v):                    # inserted numbers <= v
        total = 0
        while v > 0:
            total += tree[v]
            v -= v & -v
        return total

    cost = 0
    for seen, x in enumerate(instructions):
        cost += min(count_up_to(x - 1), seen - count_up_to(x))
        while x <= m:
            tree[x] += 1
            x += x & -x
    return cost
```

Time: `O(n log V)` for values up to `V`. Space: `O(V)`.

#### Why it works

Values start at 1, so they can serve as slots directly. Before `x` is inserted, the tree holds one count per earlier number. `count_up_to(x - 1)` is the number strictly less. Of the `seen` earlier numbers, those not `≤ x` are strictly greater. The cost of each step depends only on the multiset of earlier numbers, never on how they were inserted, so adding the minima is all there is to do.

### Good triplets in two permutations

- Level: hard
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-good-triplets

`nums1` and `nums2` are permutations of `0 … n − 1`. Count the sets of three different values `(x, y, z)` that appear in the order `x, y, z` (not necessarily adjacent) in **both** arrays.

#### Examples

```text
nums1 = [2, 0, 1, 3], nums2 = [0, 1, 2, 3]
=> 1

nums1 = [4, 0, 1, 3, 2], nums2 = [4, 1, 0, 2, 3]
=> 4
```

- Only (0, 1, 3).

#### Constraints

- `3 ≤ n ≤ 10⁵`

#### Hints

1. Fix the middle value `y`. How many choices are there for `x`, and how many for `z`? They are independent.
2. Rename the values by their positions in `nums2`. Then you want increasing triplets in `nums1`.
3. Smaller values before `y`: a tree of counts. Larger values after `y` follow by subtraction, without a second tree.

#### Brute force

Try all triples of positions in the first array.

```python
def good_triplets(nums1, nums2):
    pos = {x: i for i, x in enumerate(nums2)}
    p = [pos[x] for x in nums1]
    n, count = len(p), 0
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if p[i] < p[j] < p[k]:
                    count += 1
    return count
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

For each middle element, (common predecessors) × (common successors), with one Fenwick tree.

```python
def good_triplets(nums1, nums2):
    n = len(nums1)
    pos = [0] * n
    for i, x in enumerate(nums2):
        pos[x] = i
    tree = [0] * (n + 1)
    count = 0
    for i, y in enumerate(nums1):
        p = pos[y]
        before, j = 0, p                   # earlier in nums1 and before p in nums2
        while j > 0:
            before += tree[j]
            j -= j & -j
        after = (n - 1 - p) - (i - before) # behind p in nums2, minus those already seen
        count += before * after
        j = p + 1
        while j <= n:
            tree[j] += 1
            j += j & -j
    return count
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

Every good triplet has exactly one middle value `y`. For a fixed `y`, any `x` before `y` in both arrays can be paired with any `z` after `y` in both arrays, and `x ≠ z` is automatic. So the count is the sum of the products.

`before`: when `y` at index `i` is handled, the tree marks the `nums2` positions of the `i` values that precede it in `nums1`; those at positions below `p` are before `y` in both. `after`: `n − 1 − p` values stand behind `y` in `nums2`. Of these, the ones that come before `y` in `nums1` are the `i` earlier values minus the `before` ones that stand in front of `p`. The remaining ones are after `y` in both.

### Rectangle sums in a changing matrix

- Level: hard
- Patterns: Prefix sums, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-matrix-sums

Given a matrix and operations in order: `["set", r, c, x]` assigns one cell, and `["sum", r1, c1, r2, c2]` asks for the sum of the rectangle with these corners, **both inclusive**. Return the answers of the `sum` operations.

#### Examples

```text
matrix = [[3, 0, 1], [5, 6, 3], [1, 2, 0]], ops = [["sum", 0, 0, 1, 1], ["set", 1, 1, 0], ["sum", 0, 0, 1, 1], ["sum", 1, 1, 2, 2]]
=> [14, 8, 5]
```

#### Constraints

- `1 ≤ R, C ≤ 1000`
- `1 ≤ len(ops) ≤ 10⁴`

#### Hints

1. With a 2D prefix table a single change affects up to `R · C` entries.
2. A Fenwick tree in both directions: nested update loops, nested query loops.
3. Assigning is adding the difference: keep the current matrix.

#### Brute force

Keep the matrix and add up the rectangle.

```python
def matrix_ops(matrix, ops):
    g = [row[:] for row in matrix]
    out = []
    for op in ops:
        if op[0] == 'set':
            _, r, c, x = op
            g[r][c] = x
        else:
            _, r1, c1, r2, c2 = op
            out.append(sum(sum(g[r][c1:c2 + 1]) for r in range(r1, r2 + 1)))
    return out
```

Time: `O(q · RC)`. Space: `O(RC)`.

#### Optimized solution

2D Fenwick tree, built in linear time from 2D prefix sums.

```python
def matrix_ops(matrix, ops):
    g = [row[:] for row in matrix]
    R, C = len(g), len(g[0])
    P = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            P[r + 1][c + 1] = g[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]
    tree = [[0] * (C + 1) for _ in range(R + 1)]
    for i in range(1, R + 1):
        for j in range(1, C + 1):          # the block that slot (i, j) covers
            a, b = i - (i & -i), j - (j & -j)
            tree[i][j] = P[i][j] - P[a][j] - P[i][b] + P[a][b]

    def prefix(i, c):
        total = 0
        while i > 0:
            row, j = tree[i], c
            while j > 0:
                total += row[j]
                j -= j & -j
            i -= i & -i
        return total

    out = []
    for op in ops:
        if op[0] == 'set':
            _, r, c, x = op
            change, g[r][c] = x - g[r][c], x
            i = r + 1
            while i <= R:
                row, j = tree[i], c + 1
                while j <= C:
                    row[j] += change
                    j += j & -j
                i += i & -i
        else:
            _, r1, c1, r2, c2 = op
            out.append(prefix(r2 + 1, c2 + 1) - prefix(r1, c2 + 1)
                       - prefix(r2 + 1, c1) + prefix(r1, c1))
    return out
```

Time: `O(RC + q log R log C)`. Space: `O(RC)`.

#### Why it works

Slot `(i, j)` stores the sum of rows `i − low(i) … i − 1` and columns `j − low(j) … j − 1`. The build reads that rectangle from the prefix table. For a prefix query, the row blocks tile the rows and the column blocks tile the columns, so their products tile the rectangle: each cell is counted once. A change at `(r, c)` concerns the slots whose row block contains `r` and whose column block contains `c`: all pairs from the two update paths. In the tuple assignment for `change`, the right side is evaluated first, so the old value is still used.

### Smallest number with at most k adjacent swaps

- Level: interview
- Patterns: Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/fenwick-trees/#pr-fenwick-trees-k-adjacent-swaps

You are given a string of digits `num` and may swap two **adjacent** digits at most `k` times. Return the smallest number obtainable, as a string of the same length (leading zeros are allowed).

#### Examples

```text
num = "4321", k = 4
=> "1342"

num = "100", k = 1
=> "010"

num = "36789", k = 1000
=> "36789"
```

- Moving 1 to the front costs 3 swaps; the last one turns 432 into 342.

#### Constraints

- `1 ≤ len(num) ≤ 3 · 10⁴`
- `1 ≤ k ≤ 10⁹`

#### Hints

1. The first digit matters most. Which digits can reach the front with `k` swaps, and what does each cost?
2. Take the smallest digit within reach, at its leftmost occurrence, and continue with the rest of the string.
3. The cost is the number of digits still standing before it: its index minus the already removed digits before it. Count those with a Fenwick tree, and keep the positions of each digit in a queue.

#### Brute force

The greedy choice, carried out on an actual list.

```python
def min_integer(num, k):
    digits, out = list(num), []
    while digits:
        reach = digits[:k + 1]
        i = reach.index(min(reach))        # leftmost smallest digit within reach
        out.append(digits.pop(i))
        k -= i
    return ''.join(out)
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

One queue of positions per digit; a Fenwick tree counts the removed positions before a candidate.

```python
from collections import deque

def min_integer(num, k):
    n = len(num)
    where = [deque() for _ in range(10)]
    for i, ch in enumerate(num):
        where[int(ch)].append(i)
    tree = [0] * (n + 1)                   # 1 for every removed position

    out = []
    for _ in range(n):
        for d in range(10):
            if not where[d]:
                continue
            p = where[d][0]                # leftmost remaining d
            i, removed = p, 0
            while i > 0:
                removed += tree[i]
                i -= i & -i
            if p - removed <= k:           # digits still standing before p
                k -= p - removed
                where[d].popleft()
                i = p + 1
                while i <= n:
                    tree[i] += 1
                    i += i & -i
                out.append(str(d))
                break
    return ''.join(out)
```

Time: `O(10 · n log n)`. Space: `O(n)`.

#### Why it works

**The first digit.** All results have the same length, so the smallest number is the lexicographically smallest string: first make the first digit as small as possible. Bringing the digit at index `i` to the front needs at least `i` swaps, because each of the `i` digits before it must be passed, and `i` swaps are enough. So exactly the digits with index `≤ k` can become first; take the smallest.

**Which occurrence?** Let the smallest digit `d` occur at `i < j ≤ k`. Suppose a plan brings the one at `j` to the front, for `j` swaps. Bringing the one at `i` to the front costs `i`, and moving the `d` at `j` left into the old place of `i` costs `j − i − 1` more. The string is now the same as in the plan, for `j − 1` swaps. So the leftmost occurrence is never worse. After the first digit is placed, the rest is the same problem with fewer digits and fewer swaps.

**The count.** The remaining digits keep their relative order, so the current index of position `p` is `p` minus the number of removed positions before `p`. For each digit only the leftmost remaining position is a candidate. The test never fails for all ten digits: the first remaining digit costs 0.

The slower version already uses the greedy idea; it was also checked against a full search over all strings reachable with `k` swaps, on short inputs.

Next chapter: [Sparse Tables](https://sanoy24.github.io/dsa-academy-site/sparse-tables/index.md)
