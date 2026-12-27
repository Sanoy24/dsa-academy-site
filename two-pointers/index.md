---
title: "Two Pointers"
description: "When the two pointers technique works and why: opposite ends, 3Sum, container with most water and in-place edits. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/two-pointers/
chapter: 37
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["arrays","sorting-fundamentals"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Two Pointers

Opposite-end and same-direction pointers on arrays and strings.

Chapter 37 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise the three two-pointer families: **opposite ends** (converging), **same direction** (a reader and a writer), and **one pointer per sequence**.
- Prove a converging scan correct with the **elimination argument**: every move discards a whole row or column of candidate pairs that cannot contain an answer.
- Solve **3Sum** in `O(n²)` by sorting and running two pointers for each fixed item, with a proof that the deduplication skips no triplet and repeats none.
- Use greedy two-pointer moves without a target (container with most water, trapping rain water) and justify each move.
- Compact and partition arrays in place with read/write pointers and the Dutch-flag invariant; walk two sorted sequences together.
- Explain when two pointers fail (unsorted input, non-monotone conditions, needed indices) and when a hash map is the better tool.

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): You need in-place array work: reversing with two indices moving inwards, and the read/write pointer that compacts an array in one pass (move zeroes, remove element). This chapter generalises both.
- [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md): You need the "sort first" pattern: sorting costs `O(n log n)`, loses the original indices unless you keep them, and turns many pair questions into questions about order.

## Introduction

You have a gift card for exactly 10 and a shelf of books sorted by price: 1, 3, 4, 6, 8, 11. You want two books that use the card exactly. Trying every pair means 15 checks. Instead, put your left hand on the cheapest book and your right hand on the most expensive. 1 + 11 = 12 is too much, and since 1 is the cheapest book there is, the 11 cannot be part of any answer: move the right hand down. 1 + 8 = 9 is too little, and since 8 is now the most expensive book still in play, the 1 cannot be part of any answer: move the left hand up. Each comparison throws away one book for good.

That is the **two-pointer** technique: two indices that move through an array (or two arrays) according to a rule, so that every step rules out many candidates at once. It turns many `O(n²)` pair searches into `O(n)` scans with `O(1)` extra space. The rule is never arbitrary: each move needs a reason why the candidates it discards cannot contain the answer, and that reason is what makes the code correct.

**Predict:** On the sorted prices `[1, 3, 4, 6, 8, 11]` with target 10, how many sums does the left/right-hand method compute before it finds the pair?

**Answer:** 5. **5**: 1 + 11 = 12 (right down), 1 + 8 = 9 (left up), 3 + 8 = 11 (right down), 3 + 6 = 9 (left up), 4 + 6 = 10 (found). The brute force checks up to `6 · 5 / 2 = 15` pairs. In general the scan computes at most `n − 1` sums.

## Three families of two-pointer loops

A brute-force pair search examines all `n(n − 1)/2` pairs. A two-pointer loop keeps two indices and, at each step, moves one of them by one position, so it takes at most about `n` steps (or `n + m` for two arrays). That is only correct if the move never skips an answer, which is why every two-pointer algorithm comes with an invariant.

A fourth family, a **window** whose two ends both move right with a condition on what lies between them, gets its own chapter ([Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md)). Pointers that move at different speeds through a linked list are [Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md).

| family | pointers | typical invariant | examples |
| --- | --- | --- | --- |
| opposite ends | `l = 0`, `r = n − 1`, move inwards | any answer lies inside `[l, r]` | pair sum in sorted array, palindrome, container, rain water, Hoare partition |
| same direction | reader `r` and writer `w`, both move right, `w ≤ r` | `a[:w]` is the answer for `a[:r]` | remove duplicates, move zeroes, Lomuto partition, Dutch flag |
| one per sequence | `i` in `a`, `j` in `b` | the output so far is correct for `a[:i]`, `b[:j]` | merge, intersection, is-subsequence, backspace compare |

## Opposite ends: why discarding is safe

**Problem:** in a sorted array `a` (non-decreasing), find indices `i < j` with `a[i] + a[j] == t`. Start with `l = 0`, `r = n − 1` and compare `s = a[l] + a[r]` with `t` (listing 1):

- `s = t`: found.
- `s < t`: move `l` right. Pairing `a[l]` with any other remaining item gives at most `a[l] + a[r]`, which is too small.
- `s > t`: move `r` left. Pairing `a[r]` with any other remaining item gives at least `a[l] + a[r]`, which is too big.

```text
· 4 5 7 9 12
· · 7 9 11 14
· · · 10 12 15
· · · · 14 17
· · · · · 19
highlighted (row, column): (0, 5) (0, 4) (1, 4) (1, 3) (2, 3)
```

All pair sums of `[1, 3, 4, 6, 8, 11]` (row `i`, column `j`, only `i < j`). Rows increase to the right and columns increase downwards because the array is sorted. Starting in the top-right corner (12), each comparison with `t = 10` deletes a whole row (too small: everything to its left is smaller) or a whole column (too big: everything below is bigger). The highlighted path visits 5 of the 15 cells and ends on 10.

> **The elimination argument**
>
> **Invariant:** if a solution pair exists, there is one with both indices in `[l, r]`. It holds at the start (`[0, n − 1]` is everything). Suppose `s < t`. For every `j` with `l < j ≤ r`, `a[l] + a[j] ≤ a[l] + a[r] < t` because `a[j] ≤ a[r]` (sorted). So no solution inside `[l, r]` uses index `l`, and moving to `[l + 1, r]` keeps the invariant. The case `s > t` is symmetric: `a[i] + a[r] ≥ a[l] + a[r] > t` for every `i ≥ l`. **Termination:** `r − l` drops by one each step, so after at most `n − 1` steps either a pair is found or `l == r`, and then `[l, r]` contains no pair at all, so by the invariant no solution exists. ∎

**Counting in bulk.** To count pairs with `a[i] + a[j] < t`, use the same argument the other way round: when `a[l] + a[r] < t`, every `j` in `l + 1 … r` also works with `l`, so add `r − l` at once and move `l` (listing 2). This is how two pointers count up to `n²` pairs in `O(n)` steps; the mastery challenge uses it to count triangles.

Not every opposite-ends loop needs sorting. A **palindrome** check compares `s[l]` with `s[r]` because the definition pairs position `i` with position `n − 1 − i`; the justification is symmetry, not order ([Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md)). Reversing an array in place is the same loop with a swap.

Measured in CPython. On data that is already sorted, two pointers win on both time and space. On unsorted data the sort costs `O(n log n)` first, and the hash set (`O(n)` expected) becomes the faster choice unless memory is tight.

| sorted pair sum, `10⁶` items, no pair exists | time | extra space |
| --- | --- | --- |
| two pointers (listing 1) | 0.43 s | `O(1)` |
| hash set, look up then insert | 0.55 s | `O(n)`, about 34 MB |
| binary search for each complement | `O(n log n)` | `O(1)` |

## 3Sum, deduplication and k-sum

**3Sum:** find all distinct triplets of values `(x, y, z)` at three different indices with `x + y + z = 0`. Sort the array; for each index `i`, the problem "find `l < r` after `i` with `a[l] + a[r] = −a[i]`" is the pair-sum scan on `a[i + 1:]`. That is `n` scans of `O(n)`: `O(n²)` time after an `O(n log n)` sort, and `O(1)` extra space besides the output (listing 3).

**Distinct triplets** are the subtle part. The array may contain many equal values, and the same value triplet must be reported once. Two skips achieve this:

- **Skip equal first items:** if `a[i] == a[i − 1]`, skip `i`. Every triplet starting with this value was already found when `i − 1` was the first item, because the scan from `i − 1` sees a superset of the items.
- **After a match, skip equal second items:** move `l` and `r` inwards, then advance `l` while `a[l] == a[l − 1]`. A second match with the same `a[l]` would need the same `a[r]` (the sum is fixed), so it would be the same triplet.

> **Skipping in the wrong direction loses answers**
>
> Writing the first skip as "skip `i` if `a[i] == a[i + 1]`" looks equivalent, but it skips the **first** of the equal values, whose scan is the one that sees both copies. On `[-1, -1, 2]` it skips index 0, and the scan from index 1 sees only `[2]`: the triplet `(−1, −1, 2)` is lost. Comparing with the previous item keeps the first copy and its larger range.

Measured in CPython. Doubling `n` multiplies the brute force by about 8 and the `O(n²)` methods by about 4. The two `O(n²)` methods differ by a constant factor: the two-pointer scan does integer comparisons, the hash version hashes and allocates.

| 3Sum on random integers | `n = 300` | `n = 600` | `n = 2000` | `n = 4000` |
| --- | --- | --- | --- | --- |
| brute force, three loops, `O(n³)` | 0.63 s | 5.28 s | — | — |
| sort + two pointers, `O(n²)` | 0.006 s | 0.029 s | 0.32 s | 1.45 s |
| sort + hash set per first item, `O(n²)` expected | 0.010 s | 0.045 s | 0.64 s | 2.32 s |

**k-sum:** fix the first `k − 2` items with nested loops and finish with a two-pointer scan: `O(n^(k−1))`. For `k = 4` with all solutions, that is `O(n³)`; when only a count is needed, meet in the middle with a hash map gives `O(n²)` ([Hash Map Patterns](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md)).

> **Is O(n²) optimal for 3Sum? [Advanced/Optional]**
>
> Nobody knows an algorithm that is `O(n^(2 − ε))` for any fixed `ε > 0`; the best known algorithms shave only logarithmic factors. The **3SUM conjecture** says none exists, and many geometry problems (are three points collinear? does one polygon fit through a gap?) are proved "3SUM-hard": a fast algorithm for them would give a fast 3Sum. In an interview, `O(n²)` is the expected answer.

## Opposite ends without a target: container and rain water

**Container with most water:** vertical lines of heights `h[0 … n − 1]` stand at positions `0 … n − 1`. Two lines and the x-axis form a container holding `(r − l) · min(h[l], h[r])`. Find the maximum. There is no target to compare with, but the elimination argument still works (listing 4):

> **Move the shorter line**
>
> Suppose `h[l] ≤ h[r]`. Every other container that uses line `l` with a partner `j` inside the range has `l < j < r`: its width `j − l` is less than `r − l`, and its height `min(h[l], h[j]) ≤ h[l] = min(h[l], h[r])`. So its area is at most the area of `(l, r)`, which we have just measured. Line `l` can therefore be discarded without losing the maximum. Moving the **taller** line instead could discard the optimum: in `[1, 8, 6, 2, 5, 4, 8, 3, 7]` the best container uses the lines of heights 8 and 7 (area 49), and moving `r` away from 7 at the first step would lose it. ∎

**Trapping rain water** (practice problem 5) uses the same shape. The water above position `i` is `min(Lᵢ, Rᵢ) − h[i]`, where `Lᵢ` and `Rᵢ` are the tallest bars at or left of `i` and at or right of `i`. Two pointers keep `lmax` (tallest bar seen from the left) and `rmax` (from the right); whenever `lmax ≤ rmax`, the true `Rₗ` (tallest bar at or right of `l`) is at least `rmax`, so the level at `l` is already decided by `lmax` and position `l` can be settled and passed. The precomputed version needs two extra arrays; the two-pointer version needs `O(1)` extra space.

## Same direction: a reader and a writer

To filter an array **in place**, let a reader `r` visit every item and a writer `w` mark the end of the kept part. **Invariant:** `a[:w]` is exactly the output for the input `a[:r]`, in order. Each item the reader accepts is copied to `a[w]` and `w` moves on. Since `w ≤ r` always, the writer never overwrites an item the reader has not seen. One pass, `O(1)` extra space, and the kept items keep their order (it is **stable**).

**Remove duplicates from a sorted array, keeping at most `k` copies** (listing 5): accept `a[r]` if `w < k` or `a[r] != a[w − k]`. The kept part is sorted, so if `a[r]` equals `a[w − k]`, then `a[w − k] … a[w − 1]` are all equal to `a[r]`: `k` copies are already kept. With `k = 1` this is the classic "remove duplicates".

### Partitions are two-pointer loops

- **Lomuto partition** ([Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)) is the same-direction form: items smaller than the pivot are swapped to the writer's position. Swapping instead of copying keeps the other items, but loses stability.
- **Hoare partition** is the opposite-ends form: `l` stops at an item that belongs on the right, `r` at one that belongs on the left, and they swap.
- **Dutch national flag** (three-way partition, listing 6) uses three pointers. Invariant: `a[:lo]` are 0s, `a[lo:mid]` are 1s, `a[mid:hi + 1]` are not yet examined, `a[hi + 1:]` are 2s. Each step examines `a[mid]` and shrinks the unexamined part by one, so it ends after `n` steps.

```text
array: [0, 0, 1, 1, ?, ?, ?, 2]
lo -> index 2
mid -> index 4
hi -> index 6
highlighted indexes: 4
```

The Dutch-flag invariant in the middle of a run: 0s before `lo`, 1s from `lo` to `mid − 1`, unexamined items from `mid` to `hi`, 2s after `hi`. A 2 at `mid` is swapped with `a[hi]` and `hi` moves left, but `mid` stays, because the item that arrives from `hi` has not been examined yet.

## One pointer per sequence

With two sorted sequences, one pointer in each walks forward and the smaller current item decides which pointer moves. That is the **merge** of [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md), and the same loop gives the intersection (move the smaller; on equal items, output and move both: practice problem 2), the union and the difference of sorted lists in `O(n + m)`. Databases call it a **sort-merge join**.

**Is `s` a subsequence of `t`?** (coding exercise 2) Walk `t` with `j`; whenever `t[j] == s[i]`, advance `i`. Matching each character of `s` at the **earliest** possible position is safe: if any embedding of `s` exists, the greedy one exists too, because matching earlier leaves at least as much of `t` for the rest of `s`.

**Backspace compare** (listing 7): `#` deletes the previous character; are the two typed strings equal? Building both results costs `O(n + m)` space. Scanning **from the end** needs none: walking right to left, a `#` means "skip the next real character", so keep a skip count, find the next character that survives in each string, and compare them. Reading in the direction in which the information is complete is a recurring two-pointer trick.

## When two pointers fail, and the alternatives

The converging scan relies on one fact: moving a pointer changes the quantity in a **known direction** (moving `l` right never decreases the sum). Without that monotonicity, discarding is not safe.

> **Three ways to break it**
>
> - **Unsorted input.** `[3, 1, 2]` with target 3: 3 + 2 = 5 (move `r`), 3 + 1 = 4 (move `r`), `l == r`: "no pair". But `1 + 2 = 3` at indices 1 and 2. Sort first, or use a hash map.
> - **A condition that is not monotone.** Pair with product 5 in the sorted `[-5, -1, 2, 3]`: −5 · 3 = −15 (too small, move `l`), −1 · 3 = −3 (move `l`), 2 · 3 = 6 (too big, move `r`), done: "no pair". But `(−5) · (−1) = 5`. With negative numbers, a larger factor can make the product smaller.
> - **Answers that need original indices.** Sorting reorders the array, so the indices a two-pointer scan returns are positions in the sorted copy. Sort `(value, index)` pairs, or use a hash map, when the problem asks for the original positions (classic two sum).

|  | hash map | sort + two pointers |
| --- | --- | --- |
| time for pair sum | `O(n)` expected | `O(n log n)`, or `O(n)` if already sorted |
| extra space | `O(n)` | `O(1)` (plus the sort's) |
| original indices | kept | lost unless stored |
| closest / at most / count below | no | yes |
| all distinct triplets (3Sum) | `O(n²)` plus a set to deduplicate | `O(n²)`, sorted output, no set |

**Real uses:** merging sorted runs (external sorting, log-structured databases), sort-merge joins, `diff`-style comparison of sorted listings, deduplicating sorted streams, partitioning in quick sort, and copying garbage collectors (Cheney's algorithm keeps a scan pointer chasing a free pointer through the new memory region).

## See it

*Interactive figure on the page: The converging scan, with every pair drawn as a cell. Each move crosses out a whole row or column, and the line under the figure says why that is safe. **Container with most water** uses the same argument on areas.*

```text
· 4 5 7 9 12
· · 7 9 11 14
· · · 10 12 15
· · · · 14 17
· · · · · 19
highlighted (row, column): (0, 5) (0, 4) (1, 4) (1, 3) (2, 3)
```

The same search as a walk through the sorted matrix of pair sums: start top-right, go left when the sum is too big, down when it is too small. At most `n − 1` moves, because each removes a row or a column.

```text
array: [1, 1, 2, 2, 3, 3, 3, 3, 4]
w -> index 6
r -> index 8
highlighted indexes: 0, 1, 2, 3, 4, 5
```

Keeping at most 2 copies of each value in `[1, 1, 1, 2, 2, 3, 3, 3, 4]` (listing 5), just before the last step. The kept part `a[:w]` (highlighted) is `[1, 1, 2, 2, 3, 3]`; positions 6 and 7 are leftovers. The reader is at 4, which differs from `a[w − 2] = 3`, so it is written at position 6 and the result is `[1, 1, 2, 2, 3, 3, 4]`.

## The code

### Listing 1: Pair with a given sum in a sorted array

```python
def pair_sum_sorted(a, target):
    """Indices (i, j), i < j, with a[i] + a[j] == target, or None. a is sorted."""
    l, r = 0, len(a) - 1
    while l < r:                       # two distinct indices remain
        s = a[l] + a[r]
        if s == target:
            return l, r
        if s < target:
            l += 1                     # a[l] is too small with every partner
        else:
            r -= 1                     # a[r] is too big with every partner
    return None

print(pair_sum_sorted([1, 3, 4, 6, 8, 11], 10))   # (2, 3)
print(pair_sum_sorted([1, 3, 4, 6, 8, 11], 2))    # None
```

- Lines 3–4: `[l, r]` is the range that may still contain an answer. `l < r`, not `l <= r`: with `l == r` the "pair" would use one item twice.
- Lines 8–9: `a[l] + a[j] ≤ a[l] + a[r] < target` for every `j ≤ r`, so index `l` is in no remaining solution: discard it.
- Lines 10–11: Symmetric: `a[i] + a[r] ≥ a[l] + a[r] > target` for every `i ≥ l`. Each iteration shrinks `r − l` by one: at most `n − 1` iterations, `O(1)` extra space.

### Listing 2: Count pairs with sum below a target, in bulk

```python
def count_pairs_less(nums, target):
    """Number of pairs i < j with nums[i] + nums[j] < target."""
    a = sorted(nums)
    l, r = 0, len(a) - 1
    count = 0
    while l < r:
        if a[l] + a[r] < target:
            count += r - l             # a[l] works with every a[l+1..r]
            l += 1
        else:
            r -= 1                     # a[r] is too big with every a[l..r-1]
    return count

print(count_pairs_less([-1, 1, 2, 3, 1], 2))   # 3: (-1,1), (-1,2), (-1,1)
```

- Line 3: Pairs of values do not depend on order, so sorting is allowed here; the answer is a count, not indices.
- Lines 7–9: If `a[l] + a[r] < target`, then `a[l] + a[j] ≤ a[l] + a[r]` for every `j` in `l + 1 … r`: all `r − l` pairs with first index `l` count. Then `l` is finished.
- Lines 10–11: Otherwise `a[r]` fails with `a[l]` and therefore with every larger `a[i]`: no pair with second index `r` remains. `O(n log n)` for the sort, `O(n)` for the scan.

### Listing 3: 3Sum: all distinct triplets with sum 0

```python
def three_sum(nums):
    a = sorted(nums)
    n, out = len(a), []
    for i in range(n - 2):
        if i > 0 and a[i] == a[i - 1]:
            continue                   # same first value: already done
        if a[i] > 0:
            break                      # three positives cannot sum to 0
        l, r = i + 1, n - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                out.append([a[i], a[l], a[r]])
                l += 1
                r -= 1
                while l < r and a[l] == a[l - 1]:
                    l += 1             # same second value: same triplet
    return out

print(three_sum([-1, 0, 1, 2, -1, -4]))   # [[-1, -1, 2], [-1, 0, 1]]
```

- Line 2: Sorting enables both the two-pointer scan and the deduplication, and it makes each triplet come out in non-decreasing order.
- Lines 5–6: Compare with the **previous** item: the first copy of a value runs the scan over the largest range, so later copies can only find triplets it already found.
- Lines 7–8: Sorted, so if the smallest of the three is positive the sum is positive, for this and every later `i`.
- Lines 10–15: Listing 1 with target `−a[i]` on `a[i + 1:]`: `O(n)` per `i`, `O(n²)` in all.
- Lines 16–21: After a match both pointers move (keeping either would need the other value to repeat, giving the same triplet). Skipping equal `a[l]` values prevents duplicates; `a[r]` needs no skip, because a new `a[l]` with the same sum forces a new `a[r]`.

### Listing 4: Container with most water

```python
def max_area(h):
    l, r = 0, len(h) - 1
    best = 0
    while l < r:
        best = max(best, (r - l) * min(h[l], h[r]))
        if h[l] <= h[r]:
            l += 1                     # line l cannot do better with anyone inside
        else:
            r -= 1
    return best

print(max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]))   # 49
```

- Line 5: Measure the current container: width times the shorter line.
- Lines 6–9: Every other container using the shorter line is narrower and no taller, so it is no better: discard the shorter line. On a tie, either may go; both are bounded by the same height.

### Listing 5: Keep at most k copies of each value, in place

```python
def keep_at_most(a, k):
    """a is sorted. Rearranges a in place; returns w, the length of the result a[:w]."""
    w = 0
    for r in range(len(a)):
        if w < k or a[r] != a[w - k]:
            a[w] = a[r]                # accept: copy to the writer's slot
            w += 1
    return w

a = [1, 1, 1, 2, 2, 3, 3, 3, 4]
w = keep_at_most(a, 2)
print(w, a[:w])   # 7 [1, 1, 2, 2, 3, 3, 4]
```

- Lines 3–4: Invariant: `a[:w]` is the correct result for the items `a[:r]` read so far. `w ≤ r`, so the write never destroys an unread item.
- Line 5: The kept part is sorted and ends with its largest values. If `a[r] == a[w − k]`, the last `k` kept items all equal `a[r]`, so this copy would be number `k + 1`: reject. Otherwise accept.
- Lines 6–7: Copy, not swap: the result is stable, and items after `w` are leftovers the caller ignores.

### Listing 6: Dutch national flag: sort 0s, 1s and 2s in one pass

```python
def sort_colors(a):
    lo, mid, hi = 0, 0, len(a) - 1
    while mid <= hi:                   # a[mid..hi] is still unexamined
        if a[mid] == 0:
            a[lo], a[mid] = a[mid], a[lo]
            lo += 1
            mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[hi] = a[hi], a[mid]
            hi -= 1                    # do not advance mid: a[mid] is new
    return a

print(sort_colors([2, 0, 2, 1, 1, 0]))   # [0, 0, 1, 1, 2, 2]
```

- Lines 2–3: Invariant: `a[:lo]` = 0s, `a[lo:mid]` = 1s, `a[mid:hi + 1]` unexamined, `a[hi + 1:]` = 2s. Initially everything is unexamined.
- Lines 4–7: A 0 swaps with the first 1 (at `lo`), or with itself when there are no 1s yet. The item that comes back to `mid` is a 1 (or the same 0), already examined, so `mid` advances.
- Lines 10–12: A 2 goes to the end. The item swapped in from `hi` has not been examined, so `mid` stays. Each step shrinks `hi − mid` by one: exactly `n` steps, `O(1)` space. Not stable.

### Listing 7: Backspace compare from the end, in O(1) space

```python
def next_char(s, i):
    """Index of the last character of s[:i + 1] that survives the backspaces, or -1."""
    skip = 0
    while i >= 0:
        if s[i] == '#':
            skip += 1
        elif skip > 0:
            skip -= 1                  # deleted by a later '#'
        else:
            return i
        i -= 1
    return -1

def backspace_equal(s, t):
    i, j = len(s) - 1, len(t) - 1
    while True:
        i, j = next_char(s, i), next_char(t, j)
        if i < 0 or j < 0:
            return i < 0 and j < 0     # equal only if both are used up
        if s[i] != t[j]:
            return False
        i, j = i - 1, j - 1

print(backspace_equal('ab#c', 'ad#c'))   # True: both are "ac"
print(backspace_equal('a#c', 'b'))       # False
```

- Lines 3–11: Reading right to left, a `#` is seen **before** the characters it deletes, so a counter of pending deletions is all the state needed.
- Lines 16–19: Find the next surviving character in each string. If either string has none left, they are equal only if both have none.
- Lines 20–22: Compare and step past. Every index of each string is visited once across all calls: `O(n + m)` time, `O(1)` space.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| pair sum / count pairs on a sorted array | `O(1)` | `O(n)` | `O(n)` | `O(1)` | Each step shrinks `r − l` by one, so at most `n − 1` steps; the best case finds the pair at once. Add `O(n log n)` if the input must be sorted first. |
| 3Sum (all distinct triplets) | – | – | `O(n²)` | `O(1)` beyond the sort and the output | `n` scans of `O(n)` after an `O(n log n)` sort; the skips only shorten scans. |
| k-sum by nesting | – | – | `O(n^(k−1))` | `O(k)` beyond the output | `k − 2` nested loops around one linear scan. |
| container / rain water | – | – | `O(n)` | `O(1)` | One pointer moves per step; each position is settled once. |
| read/write compaction, Dutch flag | – | – | `O(n)` | `O(1)` | The reader visits each item once (Dutch flag: `hi − mid` shrinks by one per step). |
| merge / intersect two sorted sequences | – | – | `O(n + m)` | `O(1)` beyond the output | Each step advances at least one pointer. |

**Theory against practice.** Two pointers usually beat hashing by a constant factor (no hashing, no allocation, sequential memory access): measured 0.43 s against 0.55 s for a pair search over `10⁶` sorted items, and 1.45 s against 2.32 s for 3Sum at `n = 4000`. When the input is unsorted, the `O(n log n)` sort is the real cost; in Python it is cheap because `sorted` runs in C, so "sort, then two pointers" is often the fastest Python solution even when a hash map has the better Big-O.

## Worked examples

### Pair sum, step by step

Find two items with sum 10 in the sorted `[1, 3, 4, 6, 8, 11]` (listing 1).

**Step 1.** `l = 0`, `r = 5`: 1 + 11 = 12 > 10. Every pair with 11 is at least 12: discard 11, `r = 4`.

```text
array: [1, 3, 4, 6, 8, 11]
l -> index 0
r -> index 5
highlighted indexes: 0, 5
```

**Step 2.** 1 + 8 = 9 < 10. Every pair with 1 among the remaining items is at most 9: discard 1, `l = 1`.

```text
array: [1, 3, 4, 6, 8, 11]
l -> index 0
r -> index 4
highlighted indexes: 0, 4
```

**Step 3.** 3 + 8 = 11 > 10: discard 8, `r = 3`. Then 3 + 6 = 9 < 10: discard 3, `l = 2`.

```text
array: [1, 3, 4, 6, 8, 11]
l -> index 1
r -> index 3
highlighted indexes: 1, 3
```

**Step 4.** 4 + 6 = 10: return `(2, 3)`. Five sums instead of up to fifteen, and every discarded item was proved useless at the moment it was discarded.

```text
array: [1, 3, 4, 6, 8, 11]
l -> index 2
r -> index 3
highlighted indexes: 2, 3
```

**Takeaway:** Each comparison removes one item from consideration, with a one-line reason; the reasons together are the correctness proof.

### Compaction with a reader and a writer

Run listing 5 with `k = 2` on `[1, 1, 1, 2, 2, 3]` and track `w` and the array.

**Step 1.** `r = 0, 1`: `w < 2`, accept both 1s. `a[:2] = [1, 1]`, `w = 2`.

**Step 2.** `r = 2`: `a[2] = 1 == a[w − 2] = a[0] = 1`: two 1s are kept already, reject.

**Step 3.** `r = 3`: `a[3] = 2 ≠ a[0] = 1`: accept, `a[2] = 2`, `w = 3`. `r = 4`: `2 ≠ a[1] = 1`: accept, `a[3] = 2`, `w = 4`.

**Step 4.** `r = 5`: `3 ≠ a[2] = 2`: accept, `a[4] = 3`, `w = 5`. Result `a[:5] = [1, 1, 2, 2, 3]`. Note that `a[w − k]` is read from the **kept** part, which the writer has already overwritten. Comparing with the input neighbour `a[r − k]` instead is wrong exactly because of those overwrites: on `[0, 0, 0, 1, 1]` the first 1 is written over `a[2]`, so at `r = 4` the test `a[4] != a[2]` sees 1 = 1 and rejects the second 1, returning `[0, 0, 1]`.

```text
array: [1, 1, 2, 2, 3, 3]
w -> index 5
highlighted indexes: 0, 1, 2, 3, 4
```

**Takeaway:** The writer's side is the output; decisions must be made against the output, not against the input.

### 3Sum with duplicates

Run listing 3 on `[-1, 0, 1, 2, -1, -4]`.

**Step 1.** **Sort:** `[-4, -1, -1, 0, 1, 2]`. `i = 0` (−4): need `a[l] + a[r] = 4` in `[-1, -1, 0, 1, 2]`; the largest pair is 1 + 2 = 3 < 4, so `l` walks up to `r`: nothing.

```text
array: [-4, -1, -1, 0, 1, 2]
i -> index 0
highlighted indexes: 0
```

**Step 2.** `i = 1` (−1): need 1 in `[-1, 0, 1, 2]`. `l = 2, r = 5`: −1 + 2 = 1: **found** `[-1, -1, 2]`. Move both: `l = 3, r = 4`: 0 + 1 = 1: **found** `[-1, 0, 1]`. Move both: `l = 4 > r = 3`, done.

```text
array: [-4, -1, -1, 0, 1, 2]
i -> index 1
l -> index 2
r -> index 5
highlighted indexes: 1, 2, 5
```

**Step 3.** `i = 2` (−1 again): equal to `a[1]`, **skipped**. Its scan would see `[0, 1, 2]` and find `[-1, 0, 1]` a second time.

**Step 4.** `i = 3` (0): need 0 in `[1, 2]`: 1 + 2 = 3 > 0, `r` moves, done. `range(n − 2)` makes `i = 3` the last start. Result: `[[-1, -1, 2], [-1, 0, 1]]`.

**Takeaway:** Sorted order makes duplicates adjacent, so "skip a value equal to the previous one" at each level removes repeated triplets without a set.

### Container with most water: the moves and the proof

Run listing 4 on `h = [1, 8, 6, 2, 5, 4, 8, 3, 7]` and explain why the optimum is never discarded.

**Step 1.** `(0, 8)`: width 8, height 1: area 8. `h[0] = 1` is shorter: every container with line 0 is at most 1 high and narrower, so discard it. `l = 1`.

```text
array: [1, 8, 6, 2, 5, 4, 8, 3, 7]
l -> index 0
r -> index 8
highlighted indexes: 0, 8
```

**Step 2.** `(1, 8)`: width 7, height 7: **area 49**. `h[8] = 7 < 8`: discard line 8. `(1, 7)`: 6 · 3 = 18, discard 7. `(1, 6)`: 5 · 8 = 40; tie at 8, discard `l` (line 1).

```text
array: [1, 8, 6, 2, 5, 4, 8, 3, 7]
l -> index 1
r -> index 8
highlighted indexes: 1, 8
```

**Step 3.** `(2, 6)`: 4 · 6 = 24, discard 2. `(3, 6)`: 3 · 2 = 6, discard 3. `(4, 6)`: 2 · 5 = 10, discard 4. `(5, 6)`: 1 · 4 = 4, discard 5. `l == r`: stop. Maximum **49**.

**Step 4.** **Why the optimum is never lost:** the optimal pair `(1, 8)` was measured at the second step. In general, look at the first step that discards a line of an optimal pair. At that moment the pointers are at that line and some partner, and the dominance argument says every container using the discarded line inside the range is no larger than the one being measured. So the optimum is no larger than a measured container, and `best` holds the maximum.

**Takeaway:** Without a target, a two-pointer move needs a dominance argument: every discarded container is no better than one already measured.

## Mistakes and edge cases

### Converging on unsorted input

`[3, 1, 2]` with target 3 returns "no pair" although `1 + 2 = 3`. The discard step assumes `a[j] ≤ a[r]` for every remaining `j`, which only sorting guarantees. Sort first (and keep indices if you need them) or use a hash map.

### Deduplicating 3Sum against the next item

`if a[i] == a[i + 1]: continue` skips the first copy, whose scan is the only one that sees both copies: `[-1, -1, 2]` loses `(−1, −1, 2)`. Compare with `a[i − 1]`. After a match, skip equal `a[l]` values only after moving `l` past the match.

### Comparing against the input instead of the output

In read/write loops, test against what the writer has kept (`a[w − k]`), not against neighbours in the original input (`a[r − k]`), which may have been rejected. Because the writer overwrites slots as it goes, `a[r − k]` may no longer hold the input value: with `[0, 0, 0, 1, 1]` and `k = 2` the wrong test returns `[0, 0, 1]`, dropping a 1 that should be kept.

### "Two pointers only works on sorted arrays"

Sortedness is one source of monotonicity. Palindromes (symmetry), container with most water (a dominance argument), backspace compare (reading in the right direction) and Dutch flag (an invariant on regions) need no sorted input. What every version needs is a reason why a move cannot skip an answer.

### Equal pointers, empty arrays and repeated values

- `while l < r` for pairs of distinct indices; `while l <= r` when the middle item must be processed too (rain water, Dutch flag uses `mid <= hi`).
- Empty input: `r = −1`, and the loop must not run.
- All equal values: pair sum `[2, 2, 2]`, target 4 returns `(0, 2)`; 3Sum `[0, 0, 0, 0]` must return one triplet.
- Non-monotone conditions (products with negatives, absolute values) break the discard rule.

### Claiming O(n) and forgetting the sort

If the input is not already sorted, "sort, then two pointers" is `O(n log n)`, and the sort may need `O(n)` space (Python's Timsort does). Say both, and compare with the hash map: `O(n)` expected time, `O(n)` space, indices kept.

## Summary

- **Two pointers** replace an `O(n²)` pair search with an `O(n)` scan by discarding, at every step, candidates that provably cannot be the answer. No proof of the discard, no algorithm.
- **Three families:** opposite ends (answer inside `[l, r]`), same direction (reader/writer: `a[:w]` is the output for `a[:r]`), one pointer per sequence (merge-like walks).
- **Elimination:** in a sorted array, `a[l] + a[r] < t` rules out every pair with `l`; `> t` rules out every pair with `r`. Each step removes a row or column of the pair matrix. Count in bulk with `r − l`.
- **3Sum** in `O(n²)`: sort, fix `i`, scan the rest. Skip `a[i] == a[i − 1]` (not `a[i + 1]`), and after a match skip equal `a[l]`. k-sum: `O(n^(k−1))`.
- **No target needed:** container (move the shorter line: dominance), rain water (settle the side with the smaller running maximum).
- **In place:** reader/writer compaction is stable and `O(1)` space; decide against the output (`a[w − k]`). Dutch flag: four regions, do not advance `mid` after swapping with `hi`.
- **Fails** on unsorted input, non-monotone conditions (products with negatives) and when original indices are needed; a hash map then fits better.

### Templates

#### Converging scan on a sorted array

```python
def converge(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return l, r
        if s < target:
            l += 1                     # a[l] too small with every partner
        else:
            r -= 1                     # a[r] too big with every partner
    return None
```

#### Reader/writer compaction

```python
def compact(a, keep):
    w = 0
    for r in range(len(a)):
        if keep(a, w, r):              # decide against the kept part a[:w]
            a[w] = a[r]
            w += 1
    return w                           # result is a[:w]
```

#### Walk two sorted sequences

```python
def walk(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1
        elif a[i] > b[j]:
            j += 1
        else:
            out.append(a[i])           # change this branch for union/difference
            i += 1
            j += 1
    return out
```

## Practice problems

### Valid palindrome, ignoring punctuation and case

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/two-pointers/#pr-two-pointers-valid-palindrome

Given a string `s`, return `True` if it reads the same forwards and backwards after keeping only letters and digits and ignoring case.

#### Examples

```text
s = "A man, a plan, a canal: Panama"
=> True

s = "race a car"
=> False

s = " "
=> True
```

- Nothing is left, and the empty string is a palindrome.

#### Constraints

- `1 ≤ len(s) ≤ 2 × 10⁵`
- printable ASCII

#### Hints

1. Building a cleaned copy and comparing it with its reverse works, with `O(n)` extra space.
2. Compare from both ends instead, skipping characters that do not count.
3. Skip with inner loops that also check `l < r`.

#### Brute force

Clean, lowercase, compare with the reverse.

```python
def is_palindrome(s):
    clean = [ch.lower() for ch in s if ch.isalnum()]
    return clean == clean[::-1]
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Two pointers from both ends, skipping non-alphanumeric characters.

```python
def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum():
            l += 1
        while l < r and not s[r].isalnum():
            r -= 1
        if s[l].lower() != s[r].lower():
            return False
        l, r = l + 1, r - 1
    return True
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Let `c` be the cleaned string. It is a palindrome iff `c[i] == c[m − 1 − i]` for every `i`, where `m` = `len(c)`. **Invariant:** the characters of `c` before `s[l]` have been matched with the characters of `c` after `s[r]`, in mirror order. The skip loops move `l` and `r` to the next characters that belong to `c`, which are exactly the next mirror pair; comparing them (lowercased) checks one more pair. When `l ≥ r`, at most one counted character remains in the middle, which mirrors itself. The `l < r` guards stop the skips from crossing, so a string with no letters at all returns `True`.

### Intersection of two sorted arrays, with multiplicity

- Level: easy
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/two-pointers/#pr-two-pointers-sorted-intersection

Given two arrays sorted in non-decreasing order, return their intersection as a sorted list: each value appears as many times as it occurs in **both** arrays (the smaller of its two counts).

#### Examples

```text
a = [1, 2, 2, 3, 5], b = [2, 2, 2, 5, 7]
=> [2, 2, 5]

a = [1, 1], b = [2]
=> []
```

#### Constraints

- `0 ≤ len(a), len(b) ≤ 10⁵`
- both arrays sorted

#### Hints

1. Removing each matched item from a list is `O(m)` per item.
2. Compare the two current items: the smaller one cannot appear later in the other array.
3. On equal items, output one and advance both pointers.

#### Brute force

For each item of `a`, find and remove a copy in a list copy of `b`.

```python
def intersect_sorted(a, b):
    rest = list(b)
    out = []
    for x in a:
        if x in rest:                  # O(m) search
            rest.remove(x)             # O(m) removal
            out.append(x)
    return out
```

Time: `O(n · m)`. Space: `O(m)`.

#### Optimized solution

One pointer per array; the smaller item advances.

```python
def intersect_sorted(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1                     # a[i] is smaller than everything left in b
        elif a[i] > b[j]:
            j += 1
        else:
            out.append(a[i])           # one matched pair of copies
            i += 1
            j += 1
    return out
```

Time: `O(n + m)`. Space: `O(1)` beyond the output.

#### Why it works

If `a[i] < b[j]`, then `a[i]` is smaller than every remaining item of `b` (sorted), so it has no unmatched partner left: discarding it is safe. Symmetrically for `b[j]`. On equality, matching these two copies is safe: copies of the same value are interchangeable, so pairing the current ones loses nothing. Each value `v` is therefore output once per pair of copies until one array runs out of `v`: as many times as the smaller of its counts in `a` and `b`, in sorted order because both pointers only move forward.

### 3Sum closest

- Level: medium
- Patterns: Two pointers, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/two-pointers/#pr-two-pointers-three-sum-closest

Given integers `nums` (`n ≥ 3`) and a `target`, return the sum of three items at different indices that is closest to `target`. Assume the closest sum is unique.

#### Examples

```text
nums = [-1, 2, 1, -4], target = 1
=> 2

nums = [0, 0, 0], target = 1
=> 0
```

- `−1 + 2 + 1 = 2`.

#### Constraints

- `3 ≤ n ≤ 500`
- `−1000 ≤ nums[i] ≤ 1000`
- `−10⁴ ≤ target ≤ 10⁴`

#### Hints

1. "Closest" is an order question: a hash map cannot help, but sorting can.
2. Fix the smallest item `a[i]`; the remaining question is a pair with sum closest to `target − a[i]`.
3. Move `l` up when the sum is too small and `r` down when it is too big, recording the best sum seen.

#### Brute force

Every triple.

```python
def three_sum_closest(nums, target):
    n = len(nums)
    best = None
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                s = nums[i] + nums[j] + nums[k]
                if best is None or abs(s - target) < abs(best - target):
                    best = s
    return best
```

Time: `O(n³)`. Space: `O(1)`.

#### Optimized solution

Sort; for each `i`, a converging scan that records the closest sum.

```python
def three_sum_closest(nums, target):
    a = sorted(nums)
    n = len(a)
    best = a[0] + a[1] + a[2]
    for i in range(n - 2):
        l, r = i + 1, n - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if abs(s - target) < abs(best - target):
                best = s
            if s < target:
                l += 1
            elif s > target:
                r -= 1
            else:
                return s               # cannot get closer than exact
    return best
```

Time: `O(n²)`. Space: `O(1)` beyond the sort.

#### Why it works

Fix `i` and consider the triples `(i, l, r)` with `l < r` in `[i + 1, n − 1]`. If `s < target`, every triple `(i, l, j)` with `j < r` has a sum `≤ s < target`, so it is at least as far from the target as `s` (all on the same side, and smaller): none can beat `s`, which has been recorded. Discarding `l` is safe. The case `s > target` is symmetric. So every triple that could be closer than all recorded ones is still inside the scan range, and by the time `l == r` every triple with first index `i` has been either measured or dominated by a measured one. Over all `i`, `best` is the closest sum.

### Palindrome after at most one deletion

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/two-pointers/#pr-two-pointers-palindrome-one-delete

Given a string `s`, return `True` if it can be made a palindrome by deleting **at most one** character.

#### Examples

```text
s = "aba"
=> True

s = "abca"
=> True

s = "abc"
=> False
```

- Delete `b` or `c`.

#### Constraints

- `1 ≤ len(s) ≤ 10⁵`
- lowercase letters

#### Hints

1. Trying every deletion and checking costs `O(n²)`.
2. Compare from both ends. Up to the first mismatch, nothing needs deleting.
3. At the first mismatch `s[l] ≠ s[r]`, one of these two characters must go. Check both remaining ranges.

#### Brute force

Try the string itself and every single deletion.

```python
def valid_palindrome(s):
    if s == s[::-1]:
        return True
    for k in range(len(s)):
        t = s[:k] + s[k + 1:]
        if t == t[::-1]:
            return True
    return False
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Converge until the first mismatch, then test the two candidate deletions.

```python
def valid_palindrome(s):
    def is_pal(l, r):
        while l < r:
            if s[l] != s[r]:
                return False
            l, r = l + 1, r - 1
        return True

    l, r = 0, len(s) - 1
    while l < r:
        if s[l] != s[r]:
            return is_pal(l + 1, r) or is_pal(l, r - 1)
        l, r = l + 1, r - 1
    return True
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

If the scan finds no mismatch, `s` is a palindrome. Otherwise let `l < r` be the first mismatch: `s[i] = s[n − 1 − i]` for all `i < l`, and `r = n − 1 − l`. Suppose deleting index `k` gives a palindrome; we show deleting `l` or `r` also does. **`l < k < r`:** the outer parts still match, so the middle `s[l..r]` minus `k` must be a palindrome, but it starts with `s[l]` and ends with `s[r]`, which differ: impossible. **`k < l`:** in the shortened string, mirror positions force `s[i + 1] = s[n − 1 − i]` for `k ≤ i < l`, and the scan gave `s[i] = s[n − 1 − i]` for those `i`; together `s[k] = s[k + 1] = … = s[l]`. Deleting any one character of a run of equal characters gives the same string, so deleting `l` works. **`k > r`:** symmetric, deleting `r` works. So testing the two ranges `s[l + 1..r]` and `s[l..r − 1]` (the outer parts already match) decides the question in `O(n)`.

### Trapping rain water

- Level: hard
- Patterns: Two pointers, Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/two-pointers/#pr-two-pointers-trapping-rain-water

Bars of width 1 have heights `h[0 … n − 1]`. After rain, water collects between bars. Return the total amount of trapped water.

#### Examples

```text
h = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]
=> 6

h = [4, 2, 0, 3, 2, 5]
=> 9
```

#### Constraints

- `1 ≤ n ≤ 2 × 10⁴`
- `0 ≤ h[i] ≤ 10⁵`

#### Hints

1. Water above bar `i` rises to the lower of the tallest bar on its left and the tallest bar on its right (both including `i`).
2. Precomputing both maxima in two arrays gives `O(n)` time and `O(n)` space. Can you avoid the arrays?
3. Keep `lmax` and `rmax` from both ends. If `lmax ≤ rmax`, the water at `l` is decided by `lmax` alone.

#### Brute force

For each bar, scan left and right for the tallest bars.

```python
def trap(h):
    n, water = len(h), 0
    for i in range(n):
        left = max(h[:i + 1])
        right = max(h[i:])
        water += min(left, right) - h[i]
    return water
```

Time: `O(n²)`. Space: `O(n)` for the slices.

#### Optimized solution

Two pointers with running maxima; settle the side with the smaller maximum.

```python
def trap(h):
    l, r = 0, len(h) - 1
    lmax = rmax = water = 0
    while l <= r:
        if lmax <= rmax:
            lmax = max(lmax, h[l])
            water += lmax - h[l]       # level at l is decided by lmax
            l += 1
        else:
            rmax = max(rmax, h[r])
            water += rmax - h[r]
            r -= 1
    return water
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Let `Lᵢ` and `Rᵢ` be the tallest bars in `h[0..i]` and `h[i..n − 1]`; the water above `i` is `min(Lᵢ, Rᵢ) − h[i] ≥ 0`. **Invariant:** `lmax` is the tallest bar in `h[0..l − 1]` and `rmax` the tallest in `h[r + 1..n − 1]` (0 for an empty range), and every bar outside `[l, r]` has been counted correctly. Suppose `lmax ≤ rmax` and we settle `l`. After the update, `lmax` `= Lₗ`. Since `h[r + 1..]` lies to the right of `l`, `Rₗ ≥` `rmax` `≥` the old `lmax`. If `h[l]` ≤ old `lmax`, then `Lₗ` = old `lmax` `≤ Rₗ`, so the water is `Lₗ − h[l]`, which is what is added. If `h[l]` > old `lmax`, then `Lₗ = h[l]` and the added amount is 0, which is right because `min(Lₗ, Rₗ) ≥ h[l]` is `h[l]` when `Lₗ = h[l]`. The other branch is symmetric (there `rmax < lmax`, so `Lᵣ ≥` `lmax` `>` `rmax`). Each step settles one bar, so the loop ends after `n` steps with every bar counted.

### Boats to save people

- Level: interview
- Patterns: Two pointers, Greedy, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/two-pointers/#pr-two-pointers-boats

`people[i]` is the weight of person `i`. Each boat carries at most two people with total weight at most `limit` (every single person fits). Return the minimum number of boats.

#### Examples

```text
people = [3, 2, 2, 1], limit = 3
=> 3

people = [3, 5, 3, 4], limit = 5
=> 4
```

- (1, 2), (2), (3).

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `1 ≤ people[i] ≤ limit ≤ 3 × 10⁴`

#### Hints

1. The heaviest person must take some boat. Who, if anyone, should share it?
2. If the heaviest can share with anyone, they can share with the lightest.
3. Sort; pair the heaviest with the lightest when they fit, otherwise send the heaviest alone.

#### Brute force

The heaviest remaining person goes alone or with any partner who fits; try every choice recursively.

```python
def num_boats(people, limit):
    def best(rest):                    # rest: sorted tuple of people left
        if not rest:
            return 0
        heavy, others = rest[-1], rest[:-1]
        options = [best(others)]       # heaviest goes alone
        for k, w in enumerate(others):
            if heavy + w <= limit:
                options.append(best(others[:k] + others[k + 1:]))
        return 1 + min(options)
    return best(tuple(sorted(people)))
```

Time: exponential. Space: `O(n²)` for the tuples on the stack.

#### Optimized solution

Sort; heaviest with lightest if they fit, else heaviest alone.

```python
def num_boats(people, limit):
    a = sorted(people)
    l, r = 0, len(a) - 1
    boats = 0
    while l <= r:
        if a[l] + a[r] <= limit:
            l += 1                     # the lightest rides with the heaviest
        r -= 1                         # the heaviest always leaves
        boats += 1
    return boats
```

Time: `O(n log n)`. Space: `O(n)` for the sorted copy.

#### Why it works

**Exchange argument.** Let `H` be the heaviest person and `L` the lightest. **If `H + L >` limit**, `H` fits with nobody (everyone else weighs at least `L`), so every solution sends `H` alone, as the greedy does. **If `H + L ≤` limit**, some optimal solution puts `H` and `L` in one boat. Take any optimal solution where they are apart. If `H` is alone, move `L` into `H`'s boat: `L`'s old boat loses a person (or disappears), so the count does not grow. If `H` rides with `X` and `L` is alone, swap `X` and `L`: same count. If `H` rides with `X` and `L` with `Y`, swap `X` and `L`, giving boats `(H, L)` and `(X, Y)`: `H + L ≤` limit, and `X + Y ≤ X + H ≤` limit because `Y ≤ H` (`H` is the heaviest). Every case keeps the solution valid with no more boats.

**Induction.** In both cases the greedy's first boat agrees with some optimal solution; removing the people in it leaves a smaller instance whose optimum is the original optimum minus one, and the greedy solves that optimally by induction on `n`. The two pointers implement exactly this: `r` is the heaviest person left, `l` the lightest. `O(n)` after the `O(n log n)` sort.

Next chapter: [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md)
