---
title: "Linear and Binary Search"
description: "One binary search template that always works, the invariant behind it, Python bisect, and rotated arrays. With a visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/binary-search/
chapter: 28
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["arrays","correctness-and-invariants"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Linear and Binary Search

Halving the search space, with invariants that prevent off-by-one bugs.

Chapter 28 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Analyse linear search (best, average and worst case) and decide when sorting first and then binary searching pays for itself.
- Phrase every binary search as "find the first index where a monotone predicate becomes true", and prove the half-open template correct from its invariant.
- Derive lower bound, upper bound, first and last occurrence, counts, floor and ceiling from that one template, and match them to `bisect_left` and `bisect_right`.
- Binary search where the array is not fully sorted: rotated arrays (search and minimum) and peak finding, each with its own invariant; explain why duplicates can force `Θ(n)`.
- Search an unbounded or implicit range: exponential search in `O(log p)`, integer square roots and real-valued bisection with a fixed number of iterations.
- Prove that any comparison-based search of a sorted array needs `⌈log₂(n + 1)⌉` comparisons in the worst case, and avoid the midpoint-overflow bug in languages with fixed-width integers.

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): You need `O(1)` indexing, the fact that searching an unsorted array by value is `O(n)`, and that keeping an array sorted makes each insertion `O(n)`.
- [Proving Code Correct: Invariants and Induction](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md): You need loop invariants and variants, and the two binary searches proved there: the inclusive `while lo <= hi` search and the half-open lower bound `while lo < hi`. This chapter reuses those proofs instead of repeating them.

## Introduction

You are looking for a name in a printed phone book of a million entries. Nobody reads it from the first page. You open it near the middle, see "Mendez", know your "Okafor" comes later, and never look at the first half again. A few more splits and you are on the right page. Twenty splits are enough for a million names, because each split halves what is left and `2²⁰ > 10⁶`.

That only works because the book is **sorted**. A shuffled book leaves no choice but to read entry after entry: **linear search**. This chapter is about both: when the simple scan is the right tool, and how to make binary search correct every time, including the many problems where what you search for is not a value in an array but the point where a yes/no question changes its answer.

Try it first. The cards below are face down and sorted from smallest to largest. Find the one holding the target; every card you turn over costs one look.

*Interactive figure on the page: If you turned over a card near the middle, you saw one card but learned about many: everything on one side of it is too small, or too big. Always halving what is left finds any of 15 cards in at most 4 looks.*

**Predict:** A sorted array holds 1,000,000 numbers. In the worst case, how many elements does binary search look at before it either finds the target or knows it is absent?

**Answer:** 20. **20.** Each comparison at least halves the candidates: after `k` comparisons at most `⌊10⁶ / 2ᵏ⌋` remain, which reaches 0 at `k = 20` since `2²⁰ = 1,048,576 > 10⁶`. Linear search may need all 1,000,000.

## Linear search, and when sorting pays

**Linear search** looks at the elements one by one until it finds the target or runs out. It needs nothing from the data: no order, no hashing, only `==`. That makes it the baseline every other search improves on, and the right answer surprisingly often.

- **Best case** 1 comparison (the target is first). **Worst case** `n` (last, or absent).
- **Average case** for a target that is present, at each position with equal probability: `(1 + 2 + … + n)/n = (n + 1)/2`. If it is absent, always `n`. So linear search is `Θ(n)` in the average and worst cases.
- In Python, `x in a`, `a.index(x)` and `a.count(x)` are linear searches written in C.

**Sorting first** costs `O(n log n)` once; afterwards each lookup is `O(log n)`. For `q` lookups, that beats `q` linear scans when `n log n + q log n < q · n`, roughly when `q` exceeds `log n`. **Measured** (CPython 3.13, `n = 10⁵` random integers): sorting took 54 ms, a linear search for a present element 2.2 ms on average, a `bisect` lookup 0.6 µs. So sorting paid for itself after about **25 lookups**. For a single lookup, sorting is a loss: scan.

Measured time per successful lookup in a sorted list of random integers. Theory says `log n` beats `n`; practice says constants decide below a few dozen elements.

| `n` | `x in a` (C, linear) | `bisect` (C, binary) | binary search in pure Python |
| --- | --- | --- | --- |
| 8 | 0.17 µs | 0.22 µs | 1.1 µs |
| 64 | 0.88 µs | 0.37 µs | 1.5 µs |
| 1,000 | 12 µs | 0.58 µs | 3.1 µs |
| 1,000,000 | 42,000 µs | 3.3 µs | 9.1 µs |

The table separates theory from practice. For 8 elements the C scan beats C binary search. A binary search written in Python loses to the C scan until somewhere between 64 and 1,000 elements, because each Python-level step costs far more than a C-level comparison. Above that, the logarithm wins by orders of magnitude, and no constant factor can rescue the scan.

> **Other ways to avoid scanning**
>
> If you only need membership, a `set` answers in `O(1)` on average without sorting ([Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)). Binary search is the choice when you need **order**: the first element at least `x`, how many are below `x`, the nearest value, a range. A hash table cannot answer those.

## One template: the first index where a predicate is true

The classic binary search from [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) answers "is `x` in the array, and where?". With duplicates it returns **some** occurrence, not a specific one. Most real questions are more precise: the first occurrence, the number of occurrences, where to insert `x` to keep the array sorted, the largest value not above `x`. One reformulation answers all of them.

A **predicate** `pred(i)` (a function returning `True` or `False`) is **monotone** on a range of indices if it is `False` for a (possibly empty) prefix and `True` for the rest: `F F F … F T T … T`. Binary search finds the **boundary**: the first index where it is `True`.

```text
array: [F, F, F, T, T, T, T]
lo -> index 0
hi -> index 7
highlighted indexes: 3
```

`pred(i) = a[i] >= 4` on `a = [1, 2, 3, 4, 4, 6, 9]`. The answer is the first `T`, index 3. `hi = 7 = len(a)` is a valid answer meaning "no `T` at all".

```python
def first_true(lo, hi, pred):
    """Smallest i in [lo, hi) with pred(i), or hi if there is none."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid          # mid may be the answer; keep it
        else:
            lo = mid + 1      # mid and everything left of it are False
    return lo
```

The half-open boundary template. Every binary search in this chapter is an instance of it.

> **Why first_true is correct**
>
> Let `L` and `H` be the initial `lo` and `hi`. **Invariant:** `pred` is `False` on every index in `[L, lo)` and `True` on every index in `[hi, H)`. Initially both ranges are empty. **Maintenance:** `lo ≤ mid < hi`. If `pred(mid)` is `True`, then by monotonicity it is `True` on `[mid, H)`, so `hi = mid` keeps the invariant. If it is `False`, it is `False` on `[L, mid]`, so `lo = mid + 1` keeps it. **Variant:** `k = hi − lo` strictly decreases, because `mid < hi` and `mid + 1 > lo`. More precisely, `hi = mid` leaves `⌊k/2⌋` candidates and `lo = mid + 1` leaves `⌈k/2⌉ − 1 ≤ ⌊k/2⌋`, so the loop runs at most `⌊log₂ k⌋ + 1 = ⌈log₂(k + 1)⌉` times. **Exit:** `lo = hi`; everything before it is `False`, everything from it on is `True`, so `lo` is the first `True`, or `H` if there is none. ∎

Three details carry the proof. The range is **half-open**, so the "not found" answer `H` is representable. `hi = mid` (not `mid - 1`) because `mid` might be the answer. And `mid` is computed with floor division, so `mid < hi` whenever `lo < hi`: that is what makes `hi = mid` shrink the range. Swap any of them for its "inclusive" twin and you get the bugs catalogued in Chapter 5.

### Everything else is a choice of predicate

On a sorted array every one of these predicates is monotone, so one loop answers all of them in `O(log n)`.

| Question | Predicate | Answer from `i = first_true(0, n, pred)` |
| --- | --- | --- |
| **lower bound**: first index with `a[i] >= x` | `a[i] >= x` | `i` (= number of elements `< x`) |
| **upper bound**: first index with `a[i] > x` | `a[i] > x` | `i` (= number of elements `≤ x`) |
| first occurrence of `x` | `a[i] >= x` | `i` if `i < n and a[i] == x`, else −1 |
| last occurrence of `x` | `a[i] > x` | `i − 1` if `i > 0 and a[i − 1] == x`, else −1 |
| count of `x` | both of the above | upper bound − lower bound |
| **floor**: largest element `≤ x` | `a[i] > x` | `a[i − 1]` if `i > 0`, else none |
| **ceiling**: smallest element `≥ x` | `a[i] >= x` | `a[i]` if `i < n`, else none |
| elements in `[x, y]` | both | upper bound of `y` − lower bound of `x` |

```text
array: [1, 2, 2, 2, 3, 5]
lb -> index 1
ub -> index 4
highlighted indexes: 1, 2, 3
```

In `[1, 2, 2, 2, 3, 5]`, the lower bound of 2 is index 1 and the upper bound is index 4: the 2s occupy `a[1:4]`, three of them.

## bisect: the template, already written

Python's `bisect` module is the boundary template in C. `bisect_left(a, x)` is the lower bound, `bisect_right(a, x)` (also called `bisect`) the upper bound. Both accept `lo` and `hi` to search a slice without copying it, and since Python 3.10 a `key` function: `bisect_left(people, 30, key=lambda p: p.age)` searches a list sorted **by age** for the first person aged at least 30. The key is applied to the list elements, not to `x`.

- `insort(a, x)` finds the position in `O(log n)` but then inserts, shifting elements: `O(n)`. Many insertions into a sorted list are quadratic; use a heap or a balanced tree when that matters.
- The list must be sorted by the same order (and the same key) the search uses. `bisect` does not check; on unsorted input it returns a position that means nothing.
- In an interview, say "`bisect_left` gives the lower bound" and use it, unless you are asked to write the search. Then write `first_true`.

## Beyond sorted arrays: rotation and peaks

Binary search does not need a sorted array. It needs a way to look at one middle element and **discard a half that cannot contain the answer**. Two classic shapes allow it.

**A rotated sorted array** is a sorted array cut at some point and with the two pieces swapped: `[4, 5, 6, 7, 0, 1, 2]`. With distinct values, the minimum is the only element smaller than its predecessor. Compare the middle with the **last** element of the current range: if `a[mid] > a[hi]`, the drop lies strictly to the right of `mid`, so the minimum is in `a[mid+1..hi]`; otherwise `a[mid..hi]` is increasing, so the minimum is in `a[lo..mid]`.

```text
array: [4, 5, 6, 7, 0, 1, 2]
lo -> index 0
mid -> index 3
hi -> index 6
highlighted indexes: 3
```

`a[3] = 7 > a[6] = 2`: the drop is to the right of `mid`, so the minimum is in `a[4..6]`. (Comparing with `a[lo]` instead does not work: in an unrotated array, `a[mid] > a[lo]` too, and the minimum is on the left.)

To **search** a rotated array for `x`, note that at least one of the halves `a[lo..mid]` and `a[mid..hi]` is sorted (the drop is in at most one of them). Check whether `x` lies within the value range of the sorted half; if so search there, otherwise search the other half (practice problem 3).

> **Duplicates break the logarithm**
>
> With duplicates, `a[mid] == a[hi]` says nothing about which side the drop is on: `[1, 1, 1, 0, 1]` and `[1, 0, 1, 1, 1]` look identical at `lo`, `mid` and `hi`. In fact **no** algorithm can do better than `Θ(n)` in the worst case: in an array of all 1s except a single 0, every rotation is a valid input, and any position not inspected could be the 0. The best you can do is shrink by one (`hi -= 1`) when `a[mid] == a[hi]`, which is safe because `a[mid]` is a copy of `a[hi]` (practice problem 4).

**Peak finding.** A **peak** is an element larger than its neighbours, where positions outside the array count as `−∞`. If adjacent elements are distinct, a peak always exists, and binary search finds one in `O(log n)` even though the array is **not sorted**. At `mid`, if `a[mid] < a[mid + 1]`, walking right from `mid` must eventually go down or hit the end, both of which create a peak, so a peak lies in `a[mid+1..hi]`; otherwise `a[mid] > a[mid + 1]`, and the same argument walking left puts a peak in `a[lo..mid]`.

> **Why peak finding is correct**
>
> **Invariant:** `a[lo..hi]` is non-empty, and `a[lo]` is larger than its left neighbour (or `lo = 0`), and `a[hi]` is larger than its right neighbour (or `hi = n − 1`). Initially true with the `−∞` convention. If `a[mid] < a[mid + 1]`, set `lo = mid + 1`: the new `a[lo]` is larger than its left neighbour `a[mid]`. Otherwise `a[mid] > a[mid + 1]`, set `hi = mid`: the new `a[hi]` is larger than its right neighbour. When `lo = hi`, that single element is larger than both neighbours: a peak. The range at least halves each time, so `O(log n)`. Note the invariant is not "the array is sorted"; it is a guarantee about the **ends** of the range. ∎

## Searching ranges, not arrays: exponential and real-valued search

The predicate in `first_true` takes an **index**, but the index need not point into an array. "The smallest `r` with `r² > n`" is `first_true(0, n + 1, lambda r: r * r > n)`, and `r − 1` is the integer square root. Any question of the form "the smallest value for which a monotone yes/no test says yes" is a binary search over the range of values. That idea, applied to answers such as "minimum capacity" or "smallest maximum", fills a whole chapter later ([Binary Search on the Answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md)).

**Exponential (galloping) search.** When the range has no known end (a huge or unbounded sorted sequence, a stream read by index) or the answer is likely near the start, probe positions 1, 2, 4, 8, … until `a[bound] >= x` (or the end), then binary search between `bound // 2` and `bound`. If the answer is at position `p`, the doubling takes about `log₂ p` probes and the final search another `log₂ p`: `O(log p)`, which is better than `O(log n)` when `p ≪ n`. Timsort uses this "galloping" when merging runs ([Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md)).

**Real-valued bisection.** To solve `f(x) = c` for an increasing `f` on `[lo, hi]`, repeat `mid = (lo + hi) / 2` and keep the half where the crossing is. Each step halves the interval, so 100 steps shrink any double-precision range below the spacing between adjacent floats. Use a **fixed number of iterations**, not `while hi - lo > eps`: when `eps` is smaller than the float spacing at that magnitude, `mid` can equal `lo` or `hi` and the loop never ends.

## Why log n is optimal

Can any algorithm search a sorted array faster than binary search, using only comparisons between `x` and array elements? No, and the argument is the same one that later proves sorting needs `Ω(n log n)` comparisons ([Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md)).

> **Any comparison search needs ⌈log₂(n + 1)⌉ comparisons in the worst case**
>
> Consider the lower-bound problem: report how many elements are smaller than `x`. There are `n + 1` possible answers (`0, 1, …, n`), and each is the correct answer for some input. An algorithm that only learns about the input through yes/no comparisons is a **decision tree**: each comparison branches two ways, and each leaf announces an answer. Different answers need different leaves, so the tree has at least `n + 1` leaves. A binary tree of height `k` has at most `2ᵏ` leaves, so `2ᵏ ≥ n + 1`, that is `k ≥ ⌈log₂(n + 1)⌉`. Some input follows the longest path, so some input forces that many comparisons. Binary search achieves the bound. ∎

The proof is about **comparison-based** algorithms. Hashing escapes it for membership (it computes an address instead of comparing), and so does interpolation search on uniformly spread keys, which uses the values themselves to guess a position.

## The midpoint bug in other languages

Python integers never overflow, so `(lo + hi) // 2` is always right. In languages with fixed-width integers it is a famous bug: Java's `Arrays.binarySearch` computed `(low + high) / 2` for nine years until, in 2006, arrays with more than `2³⁰` elements made the sum exceed `2³¹ − 1` and turn negative. The fix is `lo + (hi − lo) / 2`, which never exceeds `hi`.

JavaScript and TypeScript look safe, because numbers are doubles and exact up to `2⁵³`. But the common shortcut `(lo + hi) >> 1` converts the sum to a **32-bit** integer first. Searching over **values** up to `3 × 10⁹` (not indices) breaks it.

```typescript
// First x in [0, 3e9) with x * x >= target.
function firstSquareAtLeast(target: number): number {
  let lo = 0, hi = 3_000_000_000;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;          // BUG: >> truncates to 32 bits
    if (mid * mid >= target) hi = mid; else lo = mid + 1;
  }
  return lo;
}
// firstSquareAtLeast(100) returns 0 (should be 10): (0 + 3e9) >> 1 is negative.
// firstSquareAtLeast(4e18) never terminates.
// Fix: const mid = Math.floor((lo + hi) / 2);   // exact while lo + hi < 2 ** 53
```

Measured in Node: the first call returns 0 after one step; the second loops forever because the negative midpoints never shrink the range.

```go
// From Go's standard library, sort.Search:
h := int(uint(i+j) >> 1) // avoid overflow when computing h
```

Go's `int` is 64 bits on 64-bit platforms, but the library still guards the midpoint: as an unsigned integer, the sum of two non-negative `int`s cannot overflow.

## Interpolation, ternary search and the memory hierarchy

*Advanced/Optional*

- **Interpolation search** guesses `mid = lo + (x − a[lo]) · (hi − lo) // (a[hi] − a[lo])`, like opening a dictionary near the end for a word starting with "w". On keys drawn uniformly at random it takes `O(log log n)` probes on average, but on skewed data it degrades to `Θ(n)`: in `[1, 2, 3, …, 999, 10⁹]`, every guess for 999 lands near the start and advances by one.
- **Ternary search** finds the maximum of a unimodal function (increasing, then decreasing) by comparing values at the thirds. Comparing `f(m)` with `f(m + 1)` and keeping one half, exactly as in peak finding, does the same job with fewer evaluations.
- **Cache effects.** Binary search jumps across memory, and on huge arrays each probe may miss the cache. Layouts such as the Eytzinger (BFS-order) array or B-tree nodes keep the first probes close together, and databases search B-trees rather than sorted arrays for this reason. The Big-O is unchanged; the constants are not.

## See it

*Interactive figure on the page: The classic search from Chapter 5 on an array **with duplicates**. Searching for 2 stops at index 2 and for 8 at index 8, but the first occurrences are at 1 and 7. "Found" is not "first": that is what the boundary template fixes.*

```text
array: [1, 2, 2, 2, 3, 5]
lb -> index 1
ub -> index 4
highlighted indexes: 1, 2, 3
```

Lower and upper bound of 2 in `[1, 2, 2, 2, 3, 5]`: indices 1 and 4. Their difference, 3, counts the 2s.

```text
array: [4, 5, 6, 7, 0, 1, 2]
lo -> index 4
hi -> index 4
highlighted indexes: 4
```

Finding the minimum of the rotated array `[4, 5, 6, 7, 0, 1, 2]` ends with `lo = hi = 4`: the minimum 0, the point where the rotation cut the sorted array.

```text
array: [1, 2, 1, 3, 5, 6, 4]
lo -> index 5
hi -> index 5
highlighted indexes: 5
```

Peak finding in an unsorted array ends at index 5 (value 6, larger than 5 and 4). Index 1 (value 2) is also a peak; the algorithm promises *a* peak, not a particular one.

## The code

### Listing 1: Linear search and its comparison count

```python
def linear_search(a, x):
    """Index of the first x in a, or -1. Needs no order."""
    for i, v in enumerate(a):
        if v == x:
            return i
    return -1

def comparisons(a, x):
    """How many elements linear search looks at."""
    i = linear_search(a, x)
    return i + 1 if i >= 0 else len(a)

a = [7, 3, 9, 3, 1]
print(linear_search(a, 3), linear_search(a, 4))                # 1 -1
print(comparisons(a, 7), comparisons(a, 1), comparisons(a, 4)) # 1 5 5
n = 1000
data = list(range(n))
print(sum(comparisons(data, x) for x in data) / n)             # 500.5
```

- Lines 1–6: The whole algorithm: look at each element in order and stop at the first match. It returns the **first** occurrence, because it scans from the left.
- Lines 8–11: A found element at index `i` costs `i + 1` comparisons; a missing one costs all `n`.
- Lines 13–15: Best case 1 (7 is first), worst case 5 (1 is last, or 4 is absent).
- Lines 16–18: Averaged over every present target: `(1 + 2 + … + n)/n = (n + 1)/2 = 500.5`. The average case of a successful search is half the worst case, still `Θ(n)`.

### Listing 2: The boundary template and everything built on it

```python
def first_true(lo, hi, pred):
    """Smallest i in [lo, hi) with pred(i), or hi if none.
    pred must be monotone: False ... False True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def lower_bound(a, x):                 # first i with a[i] >= x
    return first_true(0, len(a), lambda i: a[i] >= x)

def upper_bound(a, x):                 # first i with a[i] > x
    return first_true(0, len(a), lambda i: a[i] > x)

def first_occurrence(a, x):
    i = lower_bound(a, x)
    return i if i < len(a) and a[i] == x else -1

def last_occurrence(a, x):
    i = upper_bound(a, x) - 1
    return i if i >= 0 and a[i] == x else -1

def floor_value(a, x):                 # largest element <= x, or None
    i = upper_bound(a, x)
    return a[i - 1] if i > 0 else None

def ceiling_value(a, x):               # smallest element >= x, or None
    i = lower_bound(a, x)
    return a[i] if i < len(a) else None

a = [1, 2, 2, 2, 3, 5]
print(lower_bound(a, 2), upper_bound(a, 2))                      # 1 4
print(first_occurrence(a, 2), last_occurrence(a, 2), first_occurrence(a, 4))  # 1 3 -1
print(floor_value(a, 4), ceiling_value(a, 4), floor_value(a, 0))  # 3 5 None
print(lower_bound(a, 9), first_true(0, 101, lambda r: r * r > 50) - 1)        # 6 7
```

- Lines 1–10: The template proved in the deep dive. Half-open range, `hi = mid` when the predicate holds, `lo = mid + 1` when it does not, and the answer is `lo` when the range is empty.
- Lines 12–16: Lower and upper bound differ only in `>=` against `>`. The lower bound is also the number of elements smaller than `x`; the upper bound is the number of elements at most `x`.
- Lines 18–24: First occurrence: the lower bound, if something equal to `x` is there. Last occurrence: one before the upper bound, if that element equals `x`. Both checks guard the cases "every element is smaller" (`i == len(a)`) and "every element is larger" (`i == 0`).
- Lines 26–32: Floor and ceiling (also called predecessor and successor): the element just before the upper bound, and the element at the lower bound.
- Lines 34–38: The 2s occupy indices 1 to 3. 4 is absent: its floor is 3 and its ceiling 5. 9 is above everything: the lower bound is `len(a)` = 6. The last call searches **values**: the first `r` with `r² > 50` is 8, so the integer square root of 50 is 7.

### Listing 3: Using bisect

```python
import bisect

a = [1, 2, 2, 2, 3, 5]
print(bisect.bisect_left(a, 2), bisect.bisect_right(a, 2))   # 1 4
print(bisect.bisect_right(a, 2) - bisect.bisect_left(a, 2))  # 3: count of 2s

# Elements in the closed range [2, 4]
lo, hi = bisect.bisect_left(a, 2), bisect.bisect_right(a, 4)
print(a[lo:hi])                                             # [2, 2, 2, 3]

# Search only part of the list, without slicing
print(bisect.bisect_left(a, 2, lo=2, hi=5))                 # 2

# A key function (Python 3.10+): the list must be sorted by that key
people = [("ana", 25), ("bo", 30), ("cy", 30), ("di", 41)]
i = bisect.bisect_left(people, 30, key=lambda p: p[1])
print(people[i:])                                           # [('bo', 30), ('cy', 30), ('di', 41)]

grades = "FDCBA"
cutoffs = [60, 70, 80, 90]
print([grades[bisect.bisect_right(cutoffs, s)] for s in [55, 60, 89, 90, 100]])  # ['F', 'D', 'B', 'A', 'A']
```

- Lines 3–5: `bisect_left` is the lower bound, `bisect_right` the upper bound. Their difference counts copies of `x`.
- Lines 7–9: A closed value range `[2, 4]`: from the lower bound of 2 to the upper bound of 4. Two binary searches, then a slice.
- Lines 11–12: `lo` and `hi` restrict the search to `a[2:5]` without copying the list. Slicing first would cost `O(n)` and give an index relative to the slice.
- Lines 14–17: With `key=`, the key is applied to the list elements, and `x` is already a key (30, not a tuple). The list must be sorted by age for the answer to mean anything.
- Lines 19–21: A classic use: map a score to a grade. `bisect_right` counts the cutoffs at most the score, so a score exactly on a cutoff (60, 90) gets the higher grade.

### Listing 4: Minimum of a rotated sorted array

```python
def find_min(a):
    """Minimum of a rotated sorted array of distinct values."""
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] > a[hi]:
            lo = mid + 1        # the drop is right of mid
        else:
            hi = mid            # a[mid..hi] is increasing
    return a[lo]

print(find_min([4, 5, 6, 7, 0, 1, 2]))   # 0
print(find_min([1, 2, 3, 4, 5]))         # 1: not rotated at all
print(find_min([2, 1]), find_min([7]))   # 1 7
```

- Lines 3–4: An **inclusive** range `a[lo..hi]` that always contains the minimum, and a loop that runs while more than one candidate remains. The array is non-empty, so the answer always exists.
- Lines 5–7: If the middle is larger than the last element of the range, the values must drop somewhere after `mid`, and the minimum is right after the drop. `mid` itself is not the minimum (it is larger than `a[hi]`).
- Lines 8–9: Otherwise `a[mid] < a[hi]` (values are distinct), so there is no drop in `a[mid..hi]`: it is increasing, and its smallest element `a[mid]` is a candidate. Keep `mid` with `hi = mid`.
- Line 10: When one candidate is left, it is the minimum. The variant `hi − lo` strictly decreases because `mid < hi`; `O(log n)`.
- Lines 12–14: The unrotated array never triggers `lo = mid + 1`, so `hi` walks down to 0.

### Listing 5: Finding a peak in an unsorted array

```python
def find_peak(a):
    """Index of some element larger than its neighbours
    (outside the array counts as -infinity). Adjacent values differ."""
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < a[mid + 1]:
            lo = mid + 1        # going uphill to the right: a peak is right of mid
        else:
            hi = mid            # going downhill: a peak is at mid or left of it
    return lo

a = [1, 2, 1, 3, 5, 6, 4]
i = find_peak(a)
print(i, a[i])                            # 5 6
print(find_peak([1, 2, 3]), find_peak([3, 2, 1]), find_peak([5]))   # 2 0 0
```

- Lines 4–5: Inclusive range, loop while at least two candidates remain. Since `mid < hi`, `a[mid + 1]` is always inside the range.
- Lines 6–10: Compare `mid` with its right neighbour. Uphill means the left end of `a[mid+1..hi]` is larger than its left neighbour; downhill means the right end of `a[lo..mid]` is larger than its right neighbour. Either way the invariant from the deep dive holds for the new range.
- Line 11: One element left: it is larger than both neighbours, a peak.
- Lines 13–16: Both index 1 and index 5 are peaks of `a`; this run finds 5. An increasing array peaks at its end, a decreasing one at its start.

### Listing 6: Exponential search and real-valued bisection

```python
def exponential_search(a, x):
    """Lower bound of x in sorted a, in O(log p) where p is the answer."""
    if not a or a[0] >= x:
        return 0
    bound = 1
    while bound < len(a) and a[bound] < x:
        bound *= 2
    # Now a[bound // 2] < x, and bound >= len(a) or a[bound] >= x.
    lo, hi = bound // 2 + 1, min(bound, len(a))
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo

def sqrt_bisect(c, iterations=100):
    """Square root of c >= 0 by bisection on f(x) = x * x."""
    lo, hi = 0.0, max(1.0, c)
    for _ in range(iterations):          # fixed count: no epsilon loop
        mid = (lo + hi) / 2
        if mid * mid < c:
            lo = mid
        else:
            hi = mid
    return hi

a = list(range(0, 2000, 2))              # 0, 2, 4, ..., 1998
print(exponential_search(a, 10), exponential_search(a, 11), exponential_search(a, 5000))  # 5 6 1000
print(round(sqrt_bisect(2), 12), sqrt_bisect(0.25), round(sqrt_bisect(9), 12))   # 1.414213562373 0.5 3.0
```

- Lines 3–4: If the first element already reaches `x`, the answer is 0. From here on we know `a[0] < x`.
- Lines 5–7: Double `bound` while `a[bound]` is still smaller than `x`. Each doubling keeps "everything up to `bound // 2` is smaller than `x`". If the answer is `p`, this loop stops once `bound` `≥ p`: about `log₂ p` probes.
- Lines 8–16: The answer is in `(bound // 2, min(bound, len(a))]`, a range of at most `bound // 2` positions. The lower-bound template on `[bound // 2 + 1, min(bound, len(a)))`, with that `hi` as the "none" answer, finds it in another `O(log p)`.
- Lines 18–27: Bisection on the reals: `lo * lo < c <= hi * hi` throughout. After 100 halvings the interval is narrower than the float spacing, so further steps change nothing. A loop `while hi - lo > 1e-18` on `c = 10**10` would spin forever, since floats near `10⁵` are about `1.5 × 10⁻¹¹` apart.
- Lines 29–31: 10 is at index 5; 11 would be inserted at 6; 5000 is larger than everything, so the answer is `len(a)`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| linear search | `O(1)` | `(n + 1)/2` comparisons if present | `Θ(n)` | `O(1)` | One comparison per element until a match; absent targets read everything. |
| binary search / `first_true` / `bisect` | `O(log n)` (the template always runs to the end) | – | `Θ(log n)` | `O(1)` | The range at least halves each step; it starts at `n + 1` possible answers, so at most `⌈log₂(n + 1)⌉` steps. The classic `==` search can stop early: best case `O(1)`. |
| sort, then `q` lookups | – | – | `O((n + q) log n)` | `O(n)` for the sort | Against `O(qn)` for `q` scans. Pays off when `q` exceeds roughly `log n`; measured break-even about 25 lookups for `n = 10⁵`. |
| count / range in a sorted array | – | – | `O(log n)` (+ `k` to list `k` items) | `O(1)` | Two boundary searches; the elements between them are the answer. |
| minimum / search in a rotated array | – | – | `Θ(log n)` distinct; `Θ(n)` with duplicates | `O(1)` | Comparing with `a[hi]` discards half when values differ; with duplicates `a[mid] == a[hi]` gives no information and no algorithm can avoid inspecting every position in the worst case. |
| peak finding | – | – | `Θ(log n)` | `O(1)` | The invariant on the range ends survives keeping either half. |
| exponential search | – | – | `O(log p)` for answer `p` | `O(1)` | `log₂ p` doublings, then a binary search over a range of size below `p`. |
| real-valued bisection | – | – | `O(k)` evaluations for `k` iterations | `O(1)` | Each iteration halves the interval: `k` iterations give width `(hi − lo)/2ᵏ`. |

**Lower bound.** Every comparison-based search of a sorted array needs `⌈log₂(n + 1)⌉` comparisons in the worst case (decision-tree argument in the deep dive), so binary search is optimal in that model. **In practice**, for a few dozen elements a C-level linear scan can beat it (measured: 0.17 µs against 0.22 µs at `n = 8`), and pure-Python binary search only overtakes `x in a` between 64 and 1,000 elements.

## Worked examples

### Linear search or sort first?

An unsorted list has `n = 10⁵` numbers. You must answer `q` membership-and-position questions ("where is `x`?"). Compare scanning each time with sorting once and using binary search, for `q = 1`, `q = 20` and `q = 1000`.

**Step 1.** **Scanning:** each question costs up to `n` comparisons, `(n + 1)/2` on average when present. Total about `q · 5 × 10⁴`.

**Step 2.** **Sorting first:** about `n log₂ n ≈ 1.7 × 10⁶` comparisons once, then `log₂ n ≈ 17` per question. Total about `1.7 × 10⁶ + 17q`.

**Step 3.** **Compare:** `q = 1`: 50,000 against 1.7 million, scan. `q = 20`: 1 million against 1.7 million, still scan. `q = 1000`: 50 million against 1.72 million, sort. The comparison-count break-even is around `q ≈ 34`.

**Step 4.** **Check with measurements:** sorting `10⁵` integers took 54 ms; a scan 2.2 ms; a `bisect` 0.6 µs. Break-even `54 / 2.2 ≈ 25` questions: same order as the count. (Note: sorting loses the original positions; sort `(value, index)` pairs if you must report them.)

**Takeaway:** Sort when the number of lookups exceeds roughly `log n`; for one or two lookups, scan. And if only membership matters, a set beats both.

### Lower and upper bound by hand

Trace `lower_bound` and `upper_bound` for `x = 2` on `a = [1, 2, 2, 2, 3, 5]`, and count the 2s.

**Step 1.** **Lower bound** (`a[i] >= 2`): `lo = 0, hi = 6`. `mid = 3`: `a[3] = 2 >= 2`, True → `hi = 3`.

```text
array: [1, 2, 2, 2, 3, 5]
lo -> index 0
mid -> index 3
hi -> index 6
```

**Step 2.** `mid = 1`: `a[1] = 2 >= 2`, True → `hi = 1`. `mid = 0`: `a[0] = 1`, False → `lo = 1`. Now `lo = hi = 1`: lower bound **1**.

**Step 3.** **Upper bound** (`a[i] > 2`): `lo = 0, hi = 6`. `mid = 3`: `2 > 2` is False → `lo = 4`. `mid = 5`: `5 > 2` True → `hi = 5`. `mid = 4`: `3 > 2` True → `hi = 4`. `lo = hi = 4`: upper bound **4**.

```text
array: [1, 2, 2, 2, 3, 5]
lb -> index 1
ub -> index 4
highlighted indexes: 1, 2, 3
```

**Step 4.** **Count:** `4 − 1 = 3`. Note that `mid = 3` landed on a 2 both times, and neither search stopped there: the template never stops early, which is exactly why it finds the boundary and not just some match.

**Takeaway:** Lower bound and upper bound bracket all copies of `x`; their difference is the count. Both searches always run to an empty range.

### Minimum of a rotated array

Trace `find_min` on `[4, 5, 6, 7, 0, 1, 2]`, and show why comparing with `a[lo]` instead of `a[hi]` would fail.

**Step 1.** `lo = 0, hi = 6`, `mid = 3`: `a[3] = 7 > a[6] = 2`, so the drop is right of 3 → `lo = 4`.

```text
array: [4, 5, 6, 7, 0, 1, 2]
lo -> index 0
mid -> index 3
hi -> index 6
highlighted indexes: 3
```

**Step 2.** `lo = 4, hi = 6`, `mid = 5`: `a[5] = 1 < a[6] = 2`, so `a[5..6]` is increasing → `hi = 5`.

```text
array: [4, 5, 6, 7, 0, 1, 2]
lo -> index 4
mid -> index 5
hi -> index 6
highlighted indexes: 5
```

**Step 3.** `lo = 4, hi = 5`, `mid = 4`: `a[4] = 0 < a[5] = 1` → `hi = 4`. `lo = hi = 4`: the minimum is **0**, three probes.

```text
array: [4, 5, 6, 7, 0, 1, 2]
lo -> index 4
hi -> index 4
highlighted indexes: 4
```

**Step 4.** **Why not `a[lo]`?** "`a[mid] > a[lo]` means the minimum is to the right" is true for `[4, 5, 6, 7, 0, 1, 2]` but false for the unrotated `[1, 2, 3, 4, 5]`, where `a[mid] > a[lo]` and the minimum is `a[lo]` itself. `a[hi]` has no such ambiguity: if `a[mid] > a[hi]` there **must** be a drop after `mid`.

**Takeaway:** Choose the comparison that discards a half in every case, including the unrotated one. For rotated arrays that is the comparison with the right end.

### Peak finding on an unsorted array

Trace `find_peak` on `[1, 2, 1, 3, 5, 6, 4]` and check the invariant at each step: the left end of the range rises from its left neighbour, the right end falls to its right neighbour.

**Step 1.** `lo = 0, hi = 6`: both ends satisfy the invariant through the `−∞` convention. `mid = 3`: `a[3] = 3 < a[4] = 5`, uphill → `lo = 4`. New left end `a[4] = 5 > a[3] = 3`. ✓

```text
array: [1, 2, 1, 3, 5, 6, 4]
lo -> index 0
mid -> index 3
hi -> index 6
highlighted indexes: 3, 4
```

**Step 2.** `lo = 4, hi = 6`, `mid = 5`: `a[5] = 6 > a[6] = 4`, downhill → `hi = 5`. New right end `a[5] = 6 > a[6] = 4`. ✓

```text
array: [1, 2, 1, 3, 5, 6, 4]
lo -> index 4
mid -> index 5
hi -> index 6
highlighted indexes: 5, 6
```

**Step 3.** `lo = 4, hi = 5`, `mid = 4`: `a[4] = 5 < a[5] = 6`, uphill → `lo = 5`. `lo = hi = 5`: `a[5] = 6` rises from 5 and falls to 4. A peak.

```text
array: [1, 2, 1, 3, 5, 6, 4]
lo -> index 5
hi -> index 5
highlighted indexes: 5
```

**Step 4.** **What was discarded.** The first step threw away indices 0–3, which contain the other peak (index 1). That is fine: the invariant guarantees a peak in what remains, not that every peak is kept. An algorithm for "find **the highest** peak" could not do this; it would need `Θ(n)`.

**Takeaway:** Binary search needs a reason to discard half, not a sorted array. Here the reason is an invariant on the two ends of the range.

## Mistakes and edge cases

### Binary searching unsorted data

`bisect_left([3, 1, 2], 1)` returns 0, and `1` is at index 1. Nothing raises an error: the result is just wrong. Binary search needs a monotone predicate; for an unsorted list, sort it (keeping indices if needed) or scan.

### "Binary search returns the first occurrence"

The classic `==` search returns whichever copy a midpoint lands on: in `[2, 2, 2]` it returns index 1. For the first or last occurrence, or a count, use the boundary template (or `bisect_left` / `bisect_right`), which never stops early.

### Mixing the template's parts

The half-open template is `hi = len(a)`, `while lo < hi`, `hi = mid`, `lo = mid + 1`. Changing one part breaks it: `hi = mid - 1` can skip the answer, `lo = mid` loops forever when `hi = lo + 1`, and `hi = len(a) - 1` makes "not found" unrepresentable (Chapter 5 has a counterexample for each). Pick a template, prove it once, and reuse it unchanged.

### Midpoint overflow outside Python

In Java, C, C++ and Go with 32-bit integers, `(lo + hi) / 2` overflows when the sum exceeds `2³¹ − 1`; in JavaScript, `(lo + hi) >> 1` does the same at `2³¹`. Write `lo + (hi - lo) / 2`, or `Math.floor((lo + hi) / 2)` in JavaScript.

### Empty arrays, targets outside the range, all duplicates

Test `[]`, a target below the first element (answer 0), above the last (answer `len(a)`), and an array where every element equals the target. Code that reads `a[lo]` after the loop must first check `lo < len(a)`.

### Floating-point loops that never end

`while hi - lo > 1e-12` fails to terminate when `10⁻¹²` is below the spacing of floats near the answer (around `10⁵` the spacing is `1.5 × 10⁻¹¹`): `mid` rounds to `lo` or `hi` and the interval stops shrinking. Run a fixed number of iterations (60–100), or use a relative tolerance.

### Not stating the invariant before coding

Interviewers watch binary searches closely because off-by-one errors are so common. Say the invariant first ("everything left of `lo` is too small, everything from `hi` on is big enough"), derive the loop from it, then test the empty array, one element, and targets below, between and above the elements. For rotated arrays, say which comparison discards half and why it works when the array is not rotated.

## Summary

- **Linear search** needs no order: best 1, average `(n + 1)/2` if present, worst `n`. Sorting first pays off after roughly `log n` lookups (measured: about 25 for `n = 10⁵`); for membership alone, use a set.
- **Boundary template:** `first_true(lo, hi, pred)` on a half-open range finds the first index where a monotone predicate becomes `True`, or `hi`. Invariant: `False` on `[L, lo)`, `True` on `[hi, H)`. `hi = mid`, `lo = mid + 1`.
- **One predicate per question:** lower bound `a[i] >= x`, upper bound `a[i] > x`; first occurrence, last occurrence (upper − 1), count (upper − lower), floor, ceiling and ranges all follow.
- **bisect:** `bisect_left` = lower bound = count of values `< x`; `bisect_right` = upper bound = count `≤ x`. `lo`/`hi` limit the range; `key=` (3.10+) needs the list sorted by that key; `insort` is `O(n)`.
- **No sorted array needed**, only a reason to discard half: rotated arrays (compare with `a[hi]`), peaks (compare with `a[mid + 1]`). Duplicates in rotated arrays force `Θ(n)` in the worst case.
- **Search values, not just indices:** integer square roots, exponential search (`O(log p)`), real-valued bisection with a fixed iteration count; this becomes [Binary Search on the Answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md).
- **Optimal:** comparison-based search needs `⌈log₂(n + 1)⌉` comparisons (decision tree with `n + 1` leaves).
- **Midpoint overflow** in fixed-width languages: use `lo + (hi − lo) / 2`; in JavaScript avoid `(lo + hi) >> 1` for values past `2³¹`.

### Templates

#### First index where a monotone predicate holds

```python
lo, hi = 0, len(a)              # half-open; hi means "none"
while lo < hi:
    mid = (lo + hi) // 2
    if pred(mid):                # e.g. a[mid] >= x
        hi = mid
    else:
        lo = mid + 1
# lo is the first index with pred True, or len(a)
```

#### Counts and ranges with bisect

```python
import bisect
lower = bisect.bisect_left(a, x)        # values < x
upper = bisect.bisect_right(a, x)       # values <= x
count = upper - lower
floor_i = upper - 1                     # largest index with a[i] <= x (if >= 0)
ceil_i = lower                          # smallest index with a[i] >= x (if < len(a))
```

#### Minimum of a rotated array

```python
lo, hi = 0, len(a) - 1
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] > a[hi]:
        lo = mid + 1
    elif a[mid] < a[hi]:
        hi = mid
    else:
        hi -= 1                  # duplicates only
# a[lo] is the minimum
```

## Practice problems

### Guess the number

- Level: beginner
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search/#pr-binary-search-guess-number

A number `pick` was chosen from `1 … n`. You may call `guess(x)`, which returns `0` if `x == pick`, `-1` if `x` is too high (`pick < x`) and `1` if `x` is too low. Write `guess_number(n, guess)` that returns `pick` using `O(log n)` calls.

#### Examples

```text
n = 10, pick = 6
=> 6

n = 1, pick = 1
=> 1
```

#### Constraints

- `1 ≤ pick ≤ n ≤ 2³¹ − 1`

#### Hints

1. Trying `1, 2, 3, …` costs up to `n` calls: two billion in the worst case.
2. Each answer tells you which side of `x` the number is on. Keep an inclusive range of candidates.

#### Brute force

Try every number from 1 up.

```python
def guess_number(n, guess):
    for x in range(1, n + 1):
        if guess(x) == 0:
            return x
```

Time: `O(n)` calls. Space: `O(1)`.

#### Optimized solution

Binary search on the inclusive range `1..n`, using the three-way answer.

```python
def guess_number(n, guess):
    lo, hi = 1, n
    while lo <= hi:
        mid = (lo + hi) // 2
        g = guess(mid)
        if g == 0:
            return mid
        if g < 0:
            hi = mid - 1       # mid is too high
        else:
            lo = mid + 1       # mid is too low
```

Time: `O(log n)` calls (at most 31). Space: `O(1)`.

#### Why it works

This is the classic inclusive search from Chapter 5. **Invariant:** `pick` is in `lo..hi`. A "too high" answer excludes `mid` and everything above it; "too low" excludes `mid` and everything below. Each step removes `mid` and at least half of the rest, so after at most `⌊log₂ n⌋ + 1 = 31` calls for `n < 2³¹` the range would be empty; since `pick` is always in it, the loop returns first.

### First and last position of a target

- Level: easy
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search/#pr-binary-search-first-last

Given a sorted list `nums` and a `target`, return `[first, last]`, the indices of the first and last occurrence of `target`, or `[-1, -1]` if it is absent. Use `O(log n)` time.

#### Examples

```text
nums = [5, 7, 7, 8, 8, 10], target = 8
=> [3, 4]

nums = [5, 7, 7, 8, 8, 10], target = 6
=> [-1, -1]

nums = [], target = 0
=> [-1, -1]
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `nums` is sorted in non-decreasing order

#### Hints

1. Finding one occurrence and expanding left and right is `O(n)` when the target fills the array.
2. The first occurrence is the first index with `nums[i] >= target`; the last is one before the first index with `nums[i] > target`.

#### Brute force

Scan for the first and last match.

```python
def search_range(nums, target):
    idx = [i for i, v in enumerate(nums) if v == target]
    return [idx[0], idx[-1]] if idx else [-1, -1]
```

Time: `O(n)`. Space: `O(n)` for the index list.

#### Optimized solution

Two boundary searches: lower bound and upper bound.

```python
def search_range(nums, target):
    def first_true(pred):
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if pred(nums[mid]):
                hi = mid
            else:
                lo = mid + 1
        return lo

    lo = first_true(lambda v: v >= target)
    if lo == len(nums) or nums[lo] != target:
        return [-1, -1]
    hi = first_true(lambda v: v > target) - 1
    return [lo, hi]
```

Time: `O(log n)`. Space: `O(1)`.

#### Why it works

Both predicates are monotone on a sorted array, so `first_true` returns their boundaries (proof in the deep dive). The lower bound is the first index whose value is at least `target`; if that value is not `target`, nothing is. Otherwise all copies lie in `[lower bound, upper bound)`, so the last copy is at upper bound − 1. Two searches of `O(log n)` each. (`bisect_left` and `bisect_right` would do the same in two lines.)

### Search in a rotated sorted array

- Level: medium
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search/#pr-binary-search-search-rotated

A sorted list of **distinct** integers was rotated at an unknown index (for example `[0, 1, 2, 4, 5, 6, 7]` became `[4, 5, 6, 7, 0, 1, 2]`). Return the index of `target`, or −1. Use `O(log n)` time.

#### Examples

```text
nums = [4, 5, 6, 7, 0, 1, 2], target = 0
=> 4

nums = [4, 5, 6, 7, 0, 1, 2], target = 3
=> -1

nums = [1], target = 0
=> -1
```

#### Constraints

- `1 ≤ n ≤ 5000`
- values are distinct

#### Hints

1. Split the range at `mid`. Can both halves contain the rotation point?
2. At least one half is sorted. Which comparison tells you which one?
3. If `nums[lo] <= nums[mid]`, the left half is sorted: the target is there exactly when `nums[lo] <= target < nums[mid]`.

#### Brute force

Linear scan.

```python
def search(nums, target):
    for i, v in enumerate(nums):
        if v == target:
            return i
    return -1
```

Time: `O(n)`. Space: `O(1)`.

#### Optimized solution

Inclusive binary search; at each step decide which half is sorted and whether the target lies in its value range.

```python
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:                  # left half sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                      # right half sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
```

Time: `O(log n)`. Space: `O(1)`.

#### Why it works

`nums[lo..hi]` is itself a rotated sorted array, with at most one drop. If `nums[lo] <= nums[mid]`, there is no drop in `nums[lo..mid]` (a drop would make some later element smaller than `nums[lo]`, and `nums[mid]` would be below `nums[lo]`), so that half is sorted and contains exactly the values in `[nums[lo], nums[mid]]`; the target is in it exactly when `nums[lo] <= target < nums[mid]` (equality with `nums[mid]` was already checked). Otherwise the drop is in the left half, so `nums[mid..hi]` is sorted and the symmetric test applies. **Invariant:** if the target is present, it is in `nums[lo..hi]`. Each step removes `mid` and one half. With duplicates `nums[lo] <= nums[mid]` no longer proves the left half is sorted (`[1, 3, 1, 1, 1]`), which is why that version needs a linear fallback.

### Minimum of a rotated array with duplicates

- Level: hard
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search/#pr-binary-search-rotated-min-dup

A sorted list that **may contain duplicates** was rotated. Return its minimum. Make it `O(log n)` when the values are distinct, and explain the worst case.

#### Examples

```text
nums = [2, 2, 2, 0, 1]
=> 0

nums = [1, 3, 5]
=> 1

nums = [10, 1, 10, 10, 10]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 5000`

#### Hints

1. Start from `find_min` (listing 4). Which comparison outcome is new when duplicates are allowed?
2. When `nums[mid] == nums[hi]`, you cannot tell which side the drop is on: `[1, 1, 1, 0, 1]` against `[1, 0, 1, 1, 1]`.
3. You can still safely drop `nums[hi]`: `nums[mid]` holds the same value and stays in the range.

#### Brute force

Take the minimum of everything.

```python
def find_min(nums):
    return min(nums)
```

Time: `Θ(n)`. Space: `O(1)`.

#### Optimized solution

Binary search comparing with `nums[hi]`, shrinking `hi` by one on ties.

```python
def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1          # the drop is right of mid
        elif nums[mid] < nums[hi]:
            hi = mid              # nums[mid..hi] is non-decreasing
        else:
            hi -= 1               # nums[hi] has a copy at mid: safe to drop
    return nums[lo]
```

Time: `O(log n)` when ties are rare; `Θ(n)` in the worst case. Space: `O(1)`.

#### Why it works

**Invariant:** the minimum value occurs in `nums[lo..hi]`. If `nums[mid] > nums[hi]`, some drop lies after `mid` and every element up to `mid` is at least `nums[lo]`, which exceeds the minimum found after the drop, so discarding `lo..mid` is safe. If `nums[mid] < nums[hi]`, the part `nums[mid..hi]` contains no drop, so its minimum is `nums[mid]`, which stays. If they are equal, removing index `hi` cannot lose the minimum value, since an equal value remains at `mid < hi`. Each step decreases `hi − lo` by at least one, so the loop ends. **Worst case:** on `[1, 1, …, 1, 0, 1, …, 1]` every comparison is a tie, giving `n − 1` steps, and the adversary argument in the deep dive shows no algorithm can do better: any unread position could hold the single 0.

### Time-based key-value store

- Level: interview
- Patterns: Binary search, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search/#pr-binary-search-time-map

Design `TimeMap` with `set(key, value, timestamp)` and `get(key, timestamp)`. `get` returns the value stored for `key` with the **largest timestamp at most `timestamp`**, or `""` if there is none. For each key, `set` is called with strictly increasing timestamps.

#### Examples

```text
set("foo", "bar", 1); get("foo", 1); get("foo", 3); set("foo", "bar2", 4); get("foo", 4); get("foo", 5); get("foo", 0)
=> "bar", "bar", "bar2", "bar2", ""
```

#### Constraints

- `1 ≤ timestamp ≤ 10⁷`
- up to `2 × 10⁵` calls

#### Hints

1. Store each key's history as a list. Because timestamps arrive in increasing order, what do you get for free?
2. Appending keeps each list sorted by timestamp. "Largest timestamp ≤ t" is a floor query.
3. `bisect_right(times, t) − 1` is the index of the floor, or −1 if every timestamp is larger than `t`.

#### Brute force

Keep each key's `(timestamp, value)` pairs and scan them on every `get`.

```python
class TimeMap:
    def __init__(self):
        self.data = {}

    def set(self, key, value, timestamp):
        self.data.setdefault(key, []).append((timestamp, value))

    def get(self, key, timestamp):
        best = ""
        for t, v in self.data.get(key, []):
            if t <= timestamp:
                best = v
        return best
```

Time: `O(1)` set, `O(h)` get for a history of `h` entries. Space: `O(total entries)`.

#### Optimized solution

Two parallel lists per key, sorted by timestamp because of the append order; `get` is a floor query with `bisect_right`.

```python
import bisect

class TimeMap:
    def __init__(self):
        self.times = {}            # key -> increasing timestamps
        self.values = {}           # key -> values in the same order

    def set(self, key, value, timestamp):
        self.times.setdefault(key, []).append(timestamp)
        self.values.setdefault(key, []).append(value)

    def get(self, key, timestamp):
        times = self.times.get(key)
        if not times:
            return ""
        i = bisect.bisect_right(times, timestamp) - 1
        return self.values[key][i] if i >= 0 else ""
```

Time: `O(1)` amortized set, `O(log h)` get. Space: `O(total entries)`.

#### Why it works

Each key's timestamp list is sorted because timestamps arrive in increasing order and are appended. `bisect_right(times, t)` is the number of timestamps at most `t` (the upper bound), so the entry just before it, index `bisect_right − 1`, has the largest timestamp at most `t`; if that index is −1, every stored timestamp is later than `t`. Values are stored at the same index. The brute force scans the same history and keeps the last qualifying value, so both agree. In an interview, say why the lists stay sorted: if `set` could arrive out of order, appends would no longer work and you would need `insort` (`O(h)`) or a balanced tree.

Next chapter: [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md)
