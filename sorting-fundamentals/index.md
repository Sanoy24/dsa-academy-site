---
title: "Sorting Fundamentals"
description: "What stable, in-place and adaptive mean, why comparison sorting needs n log n steps, and how Python sorts with Timsort. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/
chapter: 29
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["arrays","asymptotic-notation"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Sorting Fundamentals

Stability, in-place sorting, the Ω(n log n) bound and Python sorting.

Chapter 29 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State the sorting problem precisely (the output is an ordered **permutation** of the input) and write a checker that catches both ways a sort can be wrong.
- Explain what a comparison must satisfy for sorting to be well defined, and see what breaks when it does not (NaN, inconsistent comparators).
- Define stability, in-place, adaptive and online, classify the standard algorithms by them, and use stability to sort by several keys.
- Use inversions to measure disorder, prove that sorting by adjacent swaps needs exactly as many swaps as there are inversions, and that a random permutation has `n(n − 1)/4` on average.
- Prove that every comparison sort needs `⌈log₂ n!⌉ = Θ(n log n)` comparisons in the worst case (and on average), and explain why counting sort does not contradict it.
- Describe how Python's Timsort exploits existing order, use `key=` and `cmp_to_key` correctly, and recognise "sort first" as a problem-solving pattern.

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): You need in-place operations on lists (swaps, reads and writes by index) and the cost of shifting elements.
- [Big O, Ω and Θ, and Best/Average/Worst Case](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md): You need `O`, `Ω` and `Θ`, worst versus average case, and the growth order `n < n log n < n²`. The lower-bound proof uses `log₂` of a product.

## Introduction

A librarian receives a cart of returned books and has to shelve them in call-number order. Some carts arrive almost in order, because people returned a whole series together. Some arrive completely shuffled. Two copies of the same book may come back, and it does not matter which copy goes first, unless the library also tracks which copy was returned earlier. And if the call-number system were inconsistent (book A before B, B before C, but C before A), no shelf order could satisfy it at all.

Those are the questions of this chapter: what exactly "sorted" means, what a comparison must guarantee, which properties of a sorting algorithm matter (keeping equal items in their original order, using extra memory, running faster on nearly sorted input), and how fast sorting can possibly be. The answer to the last one is a theorem: any method that only compares items needs about `n log₂ n` comparisons. The next chapters build the algorithms; this one sets the rules they are measured by.

**Predict:** Any algorithm that sorts by comparing pairs of items must be able to produce every possible ordering of the input. How many different orderings are there of 10 distinct items?

**Answer:** 3628800. **10! = 3,628,800.** Each comparison has two outcomes, so `k` comparisons can tell apart at most `2ᵏ` cases. Since `2²¹ = 2,097,152 < 3,628,800 ≤ 2²² `, some input forces at least **22** comparisons, whatever the algorithm. That counting argument is the whole lower-bound proof.

## The sorting problem, precisely

**Input:** a sequence `a₀, a₁, …, aₙ₋₁` of items and a way to order them. **Output:** a sequence `b₀, …, bₙ₋₁` that is (1) **in order**, `b₀ ≤ b₁ ≤ … ≤ bₙ₋₁`, and (2) a **permutation** of the input: the same items, each as many times as it appeared. Both conditions are needed.

> **Sorted is not enough**
>
> A "sort" that returns `[1, 1, 1]` for input `[3, 1, 2]` produces an ordered list, and so does one that returns `[]`. A sort that loses or duplicates an element during swapping is a classic bug that an "is it ascending?" check alone never catches. A correct checker tests order **and** compares the multisets (`Counter(a) == Counter(b)`), as in listing 1.

Sorting is the most used algorithmic building block there is, because order makes other problems easy: binary search needs it ([Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)); duplicates become neighbours; the closest pair of numbers is an adjacent pair; the median is the middle element; intervals can be merged in one sweep; two sorted lists merge in linear time. Many interview solutions begin with "sort the input", turning an `O(n²)` pairwise search into `O(n log n)` plus a linear pass.

## What a comparison must guarantee

A sort only ever asks "is `x` less than `y`?". For the answers to describe a single order, the relation `<` must be a **strict weak order**:

- **Irreflexive:** `x < x` is never true.
- **Transitive:** `x < y` and `y < z` imply `x < z`.
- **Transitive incomparability:** if neither `x < y` nor `y < x` (call them **equivalent**, "tied"), and `y` and `z` are tied, then `x` and `z` are tied.

Numbers, strings (by code point), and tuples of those (element by element) all qualify. Ordering records by a **key** (by age, by length) qualifies too: records with the same key are tied but need not be equal. Ties are why sorted output is not unique, and why stability matters (next section).

> **NaN breaks sorting silently**
>
> Every comparison with `float("nan")` is `False`, so NaN is "tied" with everything, and tied-ness stops being transitive (3 is tied with NaN, NaN with 1, but 3 and 1 are not tied). **Measured:** `sorted([3, nan, 1, 2])` returns `[3, nan, 1, 2]` unchanged, and `sorted([3, 1, nan, 2])` returns `[1, nan, 2, 3]`. No error is raised. (Python's sort scans for an existing ascending run first; "is the next item smaller than the previous one?" is false at every step of the first list, so it looks already sorted.) Remove NaNs, or sort with a key that places them explicitly, such as `key=lambda x: (x != x, x)`.

A hand-written **comparator** `cmp(x, y)` (negative, zero or positive, wrapped with `functools.cmp_to_key`) must satisfy the same rules. "Usually right" comparators, such as "x before y if x is within 0.1 of y", are not transitive, and the result depends on the input order. When you design a comparator, prove it comes from a key or check transitivity (practice problem 3 does this for "largest number").

## Stable, in-place, adaptive, online

Running time is only one way sorting algorithms differ. Four properties decide which one fits a job.

- **Stable:** items with equal keys keep their original relative order. Sorting cards by number, `3♠ 1♥ 3♥ 2♣` becomes `1♥ 2♣ 3♠ 3♥` with a stable sort; an unstable sort may give `3♥ 3♠`.
- **In place:** uses `O(1)` extra memory besides the input (some authors allow `O(log n)` for a recursion stack).
- **Adaptive:** runs faster when the input is already partly sorted, for example in `O(n)` on sorted input.
- **Online:** can sort items as they arrive, keeping a sorted prefix, without seeing the whole input first.

```text
array: [3♠, 1♥, 3♥, 2♣]
```

Input: four cards, sorted by number only.

```text
array: [1♥, 2♣, 3♠, 3♥]
highlighted indexes: 2, 3
```

A **stable** sort keeps 3♠ before 3♥, as in the input. Swapping them would still be "sorted by number", but not stable.

**Why stability matters: sorting by several keys.** To sort students by grade, and by name within each grade, sort by name first, then **stably** by grade. The second sort only reorders students with different grades, so within a grade the name order from the first pass survives. In general, sort by the least important key first and the most important last. (A tuple key `(grade, name)` in one sort does the same; stability is what makes the multi-pass method and radix sort ([Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)) work.)

A preview of Part III. Each row is proved in its own chapter: [Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md), [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md), [Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md), [Heap Sort](https://sanoy24.github.io/dsa-academy-site/heap-sort/index.md), [Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md).

| Algorithm | Worst | Best | Stable | In place | Adaptive |
| --- | --- | --- | --- | --- | --- |
| selection sort | `Θ(n²)` | `Θ(n²)` | no (array version) | yes | no |
| insertion sort | `Θ(n²)` | `Θ(n)` | yes | yes | yes: `Θ(n + inversions)`; also online |
| bubble sort (early exit) | `Θ(n²)` | `Θ(n)` | yes | yes | yes |
| merge sort | `Θ(n log n)` | `Θ(n log n)` | yes | no: `Θ(n)` extra | no |
| quick sort | `Θ(n²)`, expected `Θ(n log n)` | `Θ(n log n)` | no | yes, `O(log n)` stack | no |
| heap sort | `Θ(n log n)` | `Θ(n log n)` (distinct keys) | no | yes, `O(1)` | no |
| counting / radix sort | `Θ(n + k)` / `Θ(d(n + b))` | same | yes | no | no |
| Timsort (Python, Java objects) | `Θ(n log n)` | `Θ(n)` | yes | no: up to `n/2` extra | yes |

Any sort can be made stable by sorting `(key, original_index)` pairs: ties on the key are broken by the index, so equal keys keep their input order. It costs `O(n)` extra memory.

## Inversions: how unsorted is a list?

An **inversion** is a pair of positions `i < j` with `a[i] > a[j]`: two items in the wrong order relative to each other. A sorted list has 0 inversions; a list in strictly decreasing order has all `n(n − 1)/2` pairs inverted. `[3, 1, 2]` has two: (3, 1) and (3, 2). The inversion count measures how far a list is from sorted, and it controls the running time of the simplest sorts.

```text
array: [3, 1, 2]
highlighted indexes: 0
```

`[3, 1, 2]`: 3 forms an inversion with both later items. Equal items never form an inversion (the definition uses `>`, not `≥`).

> **Adjacent swaps remove exactly one inversion each**
>
> Swap two **neighbours** `a[i]` and `a[i + 1]` with `a[i] > a[i + 1]`. Every pair other than these two keeps its relative order (any third item stays on the same side of both), so its inversion status is unchanged. The pair itself goes from inverted to not inverted. So the count drops by exactly 1. A sorted list has 0 inversions, so **any algorithm that only swaps adjacent items needs at least as many swaps as the input has inversions**, and insertion sort and bubble sort use exactly that many.

> **A random permutation has n(n − 1)/4 inversions on average**
>
> Pair each permutation of `n` distinct items with its **reverse**. Each of the `n(n − 1)/2` position pairs is inverted in exactly one of the two (reversal flips the relative order of every pair). So the two inversion counts add up to `n(n − 1)/2`, and averaging over all pairs of permutations gives `n(n − 1)/4`. (Checked for `n = 6`: the 720 permutations average 7.5 inversions, and `6 · 5/4 = 7.5`.) **Consequence:** adjacent-swap sorts take `Θ(n²)` swaps not only in the worst case but **on average**. To beat `n²`, a sort must move items far in one step, which is what merge sort, quick sort and heap sort do.

Counting inversions directly takes `O(n²)`; a modified merge sort counts them in `O(n log n)` ([Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md)). The count of inversions between two rankings is also a standard measure of how much they disagree (Kendall's tau distance).

## Why comparison sorting needs n log n

A **comparison sort** learns about the input only by comparing two items at a time. Merge sort, quick sort, heap sort, insertion sort and Timsort are all comparison sorts. Every such algorithm can be drawn as a **decision tree**: each internal node is a comparison, its two children are the two outcomes, and each leaf is the final arrangement the algorithm outputs on the inputs that reach it.

```text
tree, children indented under their parent:
a<b
  b<c
    abc *
    a<c
      acb *
      cab *
  a<c
    bac *
    b<c
      bca *
      cba *
* = highlighted
```

A decision tree that sorts three items `a, b, c` (left branch: yes; right branch: no). Ringed leaves are the six possible output orders, so some input needs 3 comparisons. The run on `b < a` and `a < c` stops after two comparisons with "bac".

> **Every comparison sort makes at least ⌈log₂ n!⌉ comparisons in the worst case**
>
> Take inputs that are the `n!` orderings of `n` distinct items. Each needs a different rearrangement to become sorted, so they must end at different leaves: the tree has at least `n!` leaves. A binary tree of height `h` has at most `2ʰ` leaves, so `2ʰ ≥ n!`, that is `h ≥ ⌈log₂ n!⌉`. The height is the worst-case number of comparisons. ∎
>
> **How big is `log₂ n!`?** Upper: `n! ≤ nⁿ`, so `log₂ n! ≤ n log₂ n`. Lower: the largest `n/2` factors of `n!` are each at least `n/2`, so `n! ≥ (n/2)^(n/2)` and `log₂ n! ≥ (n/2) log₂(n/2)`, which is at least `(n/4) log₂ n` for `n ≥ 4`. Hence `log₂ n! = Θ(n log n)`. (Stirling's formula gives the sharper `log₂ n! = n log₂ n − 1.4427n + O(log n)`.)

The bound is not just asymptotic: on 1,000 random items, Python's sort used only 1.4% more comparisons than the theoretical minimum.

| `n` | `⌈log₂ n!⌉` | `n log₂ n` | Timsort, measured |
| --- | --- | --- | --- |
| 10 | 22 | 33 |  |
| 1,000 | 8,530 | 9,966 | 8,650 on a random permutation |
| 1,000,000 | 18,488,885 | 19,931,569 |  |

- **The average case is also `Ω(n log n)`.** In a binary tree with `N` leaves at depths `d₁, …, d_N`, the leaves satisfy `Σ 2^(−dᵢ) ≤ 1` (each leaf "uses up" a `2^(−d)` share of the root). By the AM–GM inequality, `2^(−average depth) ≤ (1/N) Σ 2^(−dᵢ) ≤ 1/N`, so the average depth is at least `log₂ N = log₂ n!`. [Advanced]
- **What the bound does not cover.** It is about comparisons. Counting sort and radix sort look at the digits of keys and use them as array indices, so they are not comparison sorts and can run in `O(n)` when keys are small integers ([Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)).
- **Exact optimum.** The bound is not always achievable: for 12 items it says 29 comparisons, but the true minimum is 30 (proved by exhaustive search in 1965). [Advanced]

## How Python sorts: Timsort

`sorted` and `list.sort` use **Timsort** (Tim Peters, 2002), a merge sort that exploits order already present in real data. Since Python 3.11 its merge policy is the one from **Powersort**, which keeps the same guarantees and merges more evenly.

- **Runs.** It scans for **natural runs**: maximal non-decreasing stretches, or strictly decreasing ones, which it reverses in place. Only *strictly* decreasing runs are reversed, so equal items never swap order: that keeps the sort stable.
- **Minimum run length.** Short runs are extended to a length between 32 and 64 (`minrun`) with binary insertion sort, which is fast on small pieces.
- **Merging.** Runs go on a stack and are merged with neighbours under rules that keep the stack balanced, giving `O(n log n)` in the worst case. A merge needs temporary space for the smaller of the two runs: up to `n/2` items.
- **Galloping.** When one run wins many comparisons in a row, the merge switches to exponential search to find how many items to copy at once ([Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)): long blocks are moved with `O(log)` comparisons instead of one each.

**Measured** (CPython 3.13, `n = 10⁶` floats): random order 0.55 s, already sorted 0.062 s, reversed 0.068 s, only four distinct values 0.13 s. On `n = 1000`, counting comparisons: sorted, reversed and all-equal input each took exactly **999** comparisons (one run, found in `n − 1` steps); ten ascending runs took 4,398; a random permutation 8,650.

**Keys and comparators.** `key=f` calls `f` **once per item** and sorts by the results, so an expensive key costs `n` calls, not `n log n`. `functools.cmp_to_key(cmp)` wraps an old-style comparator; it is called on every comparison and runs as Python code. **Measured** for `10⁵` integers in descending order: `reverse=True` 0.044 s, `key=lambda x: -x` 0.071 s, a `cmp_to_key` comparator 0.48 s. Prefer `reverse`, then a key; use a comparator only when the order is not expressible as a key (or when deriving the key is harder than comparing pairs).

## Sorting in other languages

The same ideas, different defaults. Knowing them prevents two famous bugs: an unstable sort where stability was assumed, and JavaScript's default order.

```typescript
const xs = [10, 9, 1, 100];
xs.sort();                    // [1, 10, 100, 9]: compares as strings!
xs.sort((a, b) => a - b);     // [1, 9, 10, 100]: numeric comparator
// Array.prototype.sort is stable (guaranteed since ES2019).
```

Measured in Node. Without a comparator, JavaScript converts items to strings and compares those, so "100" < "9".

For primitive values, stability cannot be observed (equal numbers are indistinguishable), so Java uses a faster unstable sort for them.

| Language | Default sort | Stable? | Stable option |
| --- | --- | --- | --- |
| Python | `sorted`, `list.sort`: Timsort / Powersort | yes | (always) |
| Java | `Arrays.sort`: dual-pivot quicksort for primitives, TimSort for objects | objects yes; primitives no (unobservable) | `Collections.sort`, `List.sort` |
| C++ | `std::sort`: introsort | no | `std::stable_sort` |
| Go | `sort.Slice`, `slices.Sort`: pattern-defeating quicksort | no | `sort.SliceStable`, `slices.SortStableFunc` |
| JavaScript | `Array.prototype.sort` | yes (since ES2019) | (always); give a comparator for numbers |

## The "sort first" pattern

When a problem talks about pairs, neighbours, duplicates, overlaps or "the `k`-th", ask whether it becomes easy on sorted data. Typical transformations:

| Problem | After sorting | Cost |
| --- | --- | --- |
| any duplicate? | duplicates are adjacent: one pass | `O(n log n)` (a set gives `O(n)` average) |
| closest pair of numbers | the closest pair is adjacent | `O(n log n)`, against `O(n²)` pairs |
| pair with sum `t` | two pointers from both ends ([Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md)) | `O(n log n)` |
| merge overlapping intervals | sort by start, one sweep ([Intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md)) | `O(n log n)` |
| group anagrams | sort each word's letters as a canonical key | `O(Σ L log L)` |
| greedy scheduling | process by deadline or end time ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)) | `O(n log n)` |

Two cautions. Sorting destroys the original positions; if you need them, sort indices (`sorted(range(n), key=a.__getitem__)`) or `(value, index)` pairs. And sorting is overkill when only a few extremes are needed: the `k` smallest take `O(n log k)` with a heap ([Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)), the `k`-th smallest expected `O(n)` with quickselect ([Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)).

## External sorting and sorting at scale

*Advanced/Optional*

- **External sorting.** Data larger than memory is sorted in two phases: read chunks that fit in memory, sort each, write them out as sorted runs; then merge all runs with a `k`-way merge using a heap of their current heads ([Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)). The cost is dominated by disk passes, so large `k` (few passes) wins. Databases and the Unix `sort` command work this way.
- **Sorting networks** fix the sequence of compare-and-swap operations in advance, independent of the data, which suits hardware and SIMD instructions. Practical libraries (for example, recent C++ standard library implementations) use small networks for tiny subarrays.
- **Parallel sorting** splits the data, sorts pieces on separate cores, and merges; sample sort chooses splitters so the pieces are balanced.

## See it

*Interactive figure on the page: Six sorting algorithms on the same input. The last step lists how many comparisons each one needed; try your own array and predict the order first.*

```text
tree, children indented under their parent:
a<b
  b<c
    abc *
    a<c
      acb *
      cab *
  a<c
    bac *
    b<c
      bca *
      cba *
* = highlighted
```

The decision tree for sorting three items: 6 leaves (one per ordering) force height `⌈log₂ 6⌉ = 3`.

```text
array: [1♥, 2♣, 3♠, 3♥]
highlighted indexes: 2, 3
```

Stable sort of `3♠ 1♥ 3♥ 2♣` by number: the two 3s keep their input order.

```text
array: [5, 4, 3, 2, 1]
```

A strictly decreasing list: every one of the `5 · 4/2 = 10` pairs is an inversion, the most possible. Adjacent-swap sorts need 10 swaps here; Timsort reverses it in one pass.

## The code

### Listing 1: A correct sort checker, and a stress test

```python
import random
from collections import Counter

def is_sorted(b):
    return all(b[i] <= b[i + 1] for i in range(len(b) - 1))

def is_correct_sort(a, b):
    """b is a correct sort of a: in order AND the same multiset."""
    return is_sorted(b) and Counter(a) == Counter(b)

def buggy_sort(a):
    """Looks right, but loses an item when the first two are equal."""
    b = sorted(set(a[:2])) + sorted(a[2:])
    return sorted(b)

def stress(sort_fn, trials=2000):
    for _ in range(trials):
        a = [random.randint(0, 3) for _ in range(random.randint(0, 6))]
        if not is_correct_sort(a, sort_fn(a)):
            return a                     # a counterexample
    return None

random.seed(0)
print(is_correct_sort([3, 1, 2], [1, 2, 3]), is_correct_sort([3, 1, 2], [1, 1, 1]))  # True False
print(stress(sorted), stress(buggy_sort) is not None)                               # None True
```

- Lines 4–5: Order check: every adjacent pair is in order. By transitivity this implies the whole list is in order, so `n − 1` comparisons suffice.
- Lines 7–9: The permutation check compares the multisets of items. `Counter` counts each value: `O(n)` on average. Without it, `[1, 1, 1]` would pass as a sort of `[3, 1, 2]`.
- Lines 11–14: A plausible-looking bug: deduplicating a piece of the input. Every output is ascending, so an order check alone would never catch it.
- Lines 16–21: Stress testing (Chapter 5): many small random inputs with **few distinct values**, so duplicates (where this bug lives) appear often. Returns the first failing input.
- Lines 23–25: The checker accepts the real sort and rejects `[1, 1, 1]`; the stress test finds a counterexample for the buggy sort and none for `sorted`.

### Listing 2: Keys, stability and comparators

```python
from functools import cmp_to_key

students = [("ana", "B"), ("bo", "A"), ("cy", "B"), ("di", "A"), ("ed", "C")]

# Stability: equal grades keep their input order
print(sorted(students, key=lambda s: s[1]))
# [('bo', 'A'), ('di', 'A'), ('ana', 'B'), ('cy', 'B'), ('ed', 'C')]

# Two keys by two stable passes: least important key first
by_name_desc = sorted(students, key=lambda s: s[0], reverse=True)
print([s[0] for s in sorted(by_name_desc, key=lambda s: s[1])])
# ['di', 'bo', 'cy', 'ana', 'ed']: grade ascending, name descending

# The same order with one tuple key is impossible directly (strings
# cannot be negated), so two passes or a comparator are the tools.
def cmp(x, y):
    if x[1] != y[1]:
        return -1 if x[1] < y[1] else 1      # grade ascending
    return -1 if x[0] > y[0] else (1 if x[0] < y[0] else 0)  # name descending
print([s[0] for s in sorted(students, key=cmp_to_key(cmp))])
# ['di', 'bo', 'cy', 'ana', 'ed']

# Making ties explicit: sort indices, keep positions
a = [30, 10, 20, 10]
order = sorted(range(len(a)), key=lambda i: a[i])
print(order)                                  # [1, 3, 2, 0]
```

- Lines 3–7: Sorting by grade alone. bo and di (both A) appear in input order, as do ana and cy (both B): that is stability, guaranteed by Python.
- Lines 9–12: Grade ascending, name **descending**: first sort by the secondary key (name, reversed), then stably by the primary key (grade). The second pass reorders only students with different grades. `reverse=True` keeps stability too: it is not "sort then reverse".
- Lines 14–20: When the mix of directions cannot be expressed as one key, a three-way comparator does it in one pass. It must be consistent (a strict weak order): here it is the lexicographic combination of two orders, which is.
- Lines 23–26: Sorting **indices** by value keeps the original positions available. The two 10s (positions 1 and 3) stay in index order because the sort is stable.

### Listing 3: Inversions and adjacent swaps

```python
import itertools

def inversions(a):
    """Number of pairs i < j with a[i] > a[j]. O(n^2)."""
    n = len(a)
    return sum(1 for i in range(n) for j in range(i + 1, n) if a[i] > a[j])

def adjacent_swap_sort(a):
    """Sort a copy using only swaps of neighbours; return (result, swaps)."""
    a, swaps = list(a), 0
    for i in range(1, len(a)):
        j = i
        while j > 0 and a[j - 1] > a[j]:      # move a[i] left past larger items
            a[j - 1], a[j] = a[j], a[j - 1]
            swaps += 1
            j -= 1
    return a, swaps

print(inversions([3, 1, 2]), adjacent_swap_sort([3, 1, 2]))   # 2 ([1, 2, 3], 2)
print(inversions([5, 4, 3, 2, 1]), inversions([1, 1, 1]))      # 10 0

n = 6
perms = list(itertools.permutations(range(n)))
print(sum(map(inversions, perms)) / len(perms), n * (n - 1) / 4)   # 7.5 7.5
```

- Lines 3–6: The definition, directly: check every pair. `n(n − 1)/2` comparisons. Equal items are not inversions because the test is strict.
- Lines 8–17: Each new item moves left by swapping with larger neighbours (this is insertion sort, studied in the next chapter). Each swap fixes exactly one inverted pair and creates none, so `swaps` ends equal to the inversion count.
- Lines 19–20: `[3, 1, 2]` has 2 inversions and needs 2 adjacent swaps. A decreasing list of 5 has all `5 · 4/2 = 10`.
- Lines 22–24: Average over all `6! = 720` permutations: exactly `n(n − 1)/4`, as the reversal-pairing proof predicts.

### Listing 4: Counting comparisons against the lower bound

```python
import math
import random

class Counted:
    """A value that counts how often it is compared."""
    comparisons = 0

    def __init__(self, v):
        self.v = v

    def __lt__(self, other):
        Counted.comparisons += 1
        return self.v < other.v

def comparisons_to_sort(values):
    Counted.comparisons = 0
    sorted(Counted(v) for v in values)
    return Counted.comparisons

def lower_bound(n):
    """ceil(log2(n!)), computed exactly with integers."""
    return (math.factorial(n) - 1).bit_length()

n = 1000
random.seed(5)
shuffled = list(range(n))
random.shuffle(shuffled)
print(lower_bound(n), round(n * math.log2(n)))           # 8530 9966
print(comparisons_to_sort(range(n)), comparisons_to_sort(range(n, 0, -1)))   # 999 999
print(comparisons_to_sort(shuffled))                      # 8650
print([lower_bound(k) for k in [2, 3, 4, 5, 10, 12]])     # [1, 3, 5, 7, 22, 29]
```

- Lines 4–13: Python's sort only uses `<`, so wrapping values in a class whose `__lt__` increments a counter counts every comparison exactly.
- Lines 20–22: `⌈log₂ m⌉` for an integer `m ≥ 1` is the bit length of `m − 1`: no floating point, so the bound is exact even for huge `n!`.
- Lines 24–30: On already sorted or strictly decreasing input, Timsort finds one run with `n − 1` comparisons and stops (reversing costs no comparisons). On a random permutation it uses 8,650, just 1.4% above the minimum possible 8,530.
- Line 31: The bound for small `n`: 3 items need 3 comparisons, as the decision-tree figure shows; 12 items need at least 29 (the true optimum is 30).

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| any comparison sort, worst case | – | – | `Ω(n log n)`: at least `⌈log₂ n!⌉` comparisons | – | A decision tree with `n!` leaves has height at least `log₂ n!`, and `log₂ n! = Θ(n log n)`. |
| any comparison sort, average case | – | `Ω(n log n)` | – | – | The average leaf depth of a binary tree with `N` leaves is at least `log₂ N` (Kraft inequality and AM–GM). |
| sorting by adjacent swaps | `Θ(n)` checks, 0 swaps (sorted) | `n(n − 1)/4` swaps | `n(n − 1)/2` swaps | `O(1)` | Each adjacent swap removes exactly one inversion; random permutations average `n(n − 1)/4` inversions (reversal pairing). |
| Python `sorted` / `list.sort` | `Θ(n)` (one run) | `Θ(n log n)` | `Θ(n log n)` | `O(n)`: up to `n/2` for merging, `n` for `sorted`'s copy | Run detection is `n − 1` comparisons; balanced merging of runs is `O(n log n)`. Measured: 999 comparisons on sorted 1,000 items, 8,650 on random. |
| `key=f` overhead | – | – | `n` calls of `f` | `O(n)` keys | Keys are computed once per item and stored, not recomputed per comparison. |
| `cmp_to_key(cmp)` overhead | – | – | `Θ(n log n)` Python calls | `O(n)` wrappers | The comparator runs on every comparison: measured 6.7 times slower than a key for `10⁵` integers. |
| checking a sort | – | – | `O(n)` average | `O(n)` | `n − 1` adjacent comparisons plus a `Counter` comparison of the multisets. |
| counting inversions | – | – | `O(n²)` directly; `O(n log n)` with merge sort | `O(1)` / `O(n)` | All pairs, or count cross-inversions while merging (Merge Sort chapter). |

**Theory against practice.** The lower bound counts comparisons, and Timsort comes within a few percent of it on random data. Real running time also depends on data movement and on the cost of a comparison: comparing Python objects goes through `__lt__`, which is why `sorted` on `10⁶` random floats takes 0.55 s while the 0.062 s for sorted input is almost all scanning. A non-comparison sort beats `n log n` only when keys are small integers or fixed-length digit strings.

## Worked examples

### Which outputs are correct sorts?

The input is `[3, 1, 3, 2]`. Which of these outputs are correct sorts: (a) `[1, 2, 3, 3]`, (b) `[1, 2, 3]`, (c) `[1, 3, 2, 3]`, (d) `[1, 2, 3, 3, 3]`?

**Step 1.** **(a)** In order (1 ≤ 2 ≤ 3 ≤ 3) and the same multiset {1, 2, 3, 3}: correct.

```text
array: [1, 2, 3, 3]
```

**Step 2.** **(b)** In order, but one 3 is missing: wrong. An "is it ascending?" check would accept it.

**Step 3.** **(c)** The same multiset, but 3 > 2 at positions 1 and 2: not in order, wrong.

**Step 4.** **(d)** In order, but it has three 3s: wrong. Lost and duplicated items are the two failures that order checks miss.

**Takeaway:** A sort is correct only if the output is in order **and** a permutation of the input. Check both.

### Sorting by two keys with stable passes

Sort the records (name, team) `(Lu, Red) (Ann, Blue) (Kim, Red) (Bo, Blue) (Al, Red)` by team, and within a team by name, using only stable single-key sorts.

**Step 1.** **Pass 1, by the secondary key (name):** Al, Ann, Bo, Kim, Lu. Teams: Red, Blue, Blue, Red, Red.

```text
array: [Al·R, Ann·B, Bo·B, Kim·R, Lu·R]
```

**Step 2.** **Pass 2, stably by the primary key (team):** Blue before Red. Within Blue, Ann and Bo keep their pass-1 order; within Red, Al, Kim, Lu keep theirs.

```text
array: [Ann·B, Bo·B, Al·R, Kim·R, Lu·R]
```

**Step 3.** **Why this order of passes:** the **last** pass decides the main order. Sorting by team first and then by name would end ordered by name only, with teams mixed: Al, Ann, Bo, Kim, Lu.

**Step 4.** **With an unstable second pass**, Al, Kim and Lu could come out as Kim, Al, Lu: still grouped by team, but the name order from pass 1 would be lost. In Python, one call with `key=lambda r: (r.team, r.name)` gives the same result.

**Takeaway:** Multi-key sorting with single-key passes: least important key first, most important last, and every pass after the first must be stable.

### Counting inversions and adjacent swaps

Count the inversions of `[4, 2, 3, 1]`, then sort it by adjacent swaps and check that the number of swaps matches.

**Step 1.** **Pairs:** (4, 2), (4, 3), (4, 1), (2, 1), (3, 1) are inverted; (2, 3) is not. **5 inversions**, out of `4 · 3/2 = 6` pairs.

```text
array: [4, 2, 3, 1]
highlighted indexes: 0
```

**Step 2.** **Insert 2:** swap with 4 → `[2, 4, 3, 1]`, 1 swap. **Insert 3:** swap with 4 → `[2, 3, 4, 1]`, 1 swap (3 > 2 stops it).

**Step 3.** **Insert 1:** swap past 4, 3, 2 → `[1, 2, 3, 4]`, 3 swaps. Total `1 + 1 + 3 = 5` = the inversion count.

```text
array: [1, 2, 3, 4]
```

**Step 4.** **Why it must be 5 for any adjacent-swap method:** each such swap changes the inversion count by exactly one, and it has to go from 5 to 0. A method allowed to swap 4 and 1 directly (positions 0 and 3) sorts this list with **one** swap: long-distance moves are how faster sorts beat `n²`.

**Takeaway:** Inversions = the minimum number of adjacent swaps to sort. Since random inputs have `n(n − 1)/4` of them, adjacent-swap sorts are `Θ(n²)` on average.

### The lower bound for five items

How many comparisons must any comparison sort make, in the worst case, to sort 5 distinct items? Then check the general estimate `(n/2) log₂(n/2) ≤ log₂ n! ≤ n log₂ n` for `n = 5`.

**Step 1.** **Count the outputs:** the input could be any of `5! = 120` orderings, and each needs a different rearrangement, so the decision tree needs at least 120 leaves.

**Step 2.** **Height:** `2⁶ = 64 < 120 ≤ 128 = 2⁷`, so a binary tree with 120 leaves has height at least 7. **Some input forces 7 comparisons.** (Seven is achievable: there is a clever 7-comparison method for five items.)

**Step 3.** **Check the estimate:** `log₂ 120 ≈ 6.91`. Lower estimate `(5/2) log₂(5/2) ≈ 2.5 × 1.32 = 3.30`; upper `5 log₂ 5 ≈ 11.6`. Indeed `3.30 ≤ 6.91 ≤ 11.6`. The estimates are loose for small `n`, but both are `Θ(n log n)`, which is all the asymptotic claim needs.

**Step 4.** **Compare with simple methods:** insertion sort can need `5 · 4/2 = 10` comparisons on a reversed input; merge sort needs at most 8 for `n = 5`. The bound says no method can guarantee fewer than 7.

**Takeaway:** `⌈log₂ n!⌉` is a hard floor for every comparison sort: count the possible outputs, and a binary tree with that many leaves cannot be shallower.

## Mistakes and edge cases

### `a = a.sort()`

`list.sort()` sorts in place and returns `None`; this line replaces the list with `None`. Use `a.sort()` alone, or `a = sorted(a)` (a new list, `O(n)` extra memory).

### Inconsistent comparators and NaN

A comparator that is not transitive, or data containing NaN, gives output that depends on the input order, with no error. `sorted([3, nan, 1, 2])` returns the list unchanged. Filter NaNs, or use a key such as `(x != x, x)` that puts them last.

### "Sorting is always O(n log n), so it is never the bottleneck"

For one membership query, sorting (`n log n`) costs more than a scan (`n`). For top-`k` with small `k`, a heap is `O(n log k)`. For the median, quickselect is expected `O(n)`. Sort when you need the whole order or many queries on it.

### "The lower bound means nothing sorts faster than n log n"

It applies to **comparison** sorts. Counting sort sorts `10⁶` ages in `O(n + 150)`, and radix sort sorts 32-bit integers in a few linear passes. Also, adaptive sorts are `O(n)` on inputs with few runs or inversions; the bound is about the worst (and average) case.

### Assuming stability in the wrong language

Python and JavaScript sorts are stable; C++ `std::sort` and Go `sort.Slice` are not. A two-pass multi-key sort ported from Python to C++ with `std::sort` silently breaks; use `std::stable_sort` or a combined key. And in JavaScript, never call `.sort()` on numbers without a comparator.

### Empty lists, one item, all equal, already sorted

Every sort must handle `[]` and `[x]`; an all-equal list and an already sorted list are where unstable or quadratic implementations misbehave (some quicksorts go quadratic on all-equal input). Include them in every stress test.

### Sorting away information you still need

Problems that ask for original indices (two sum returning positions, "rank of each element") break if you sort the values alone. Sort indices or `(value, index)` pairs, and say so. Also say what sorting costs: "`O(n log n)` time, `O(n)` extra for `sorted` or the merge buffer", not just "sort it".

## Summary

- **Sorting** returns the input's items, each as often as it appeared, in non-decreasing order. Check both conditions: order and the same multiset (`Counter`).
- The comparison must be a **strict weak order** (irreflexive, transitive, ties transitive). NaN and "approximately equal" comparators violate it and break sorting silently.
- **Stable:** equal keys keep input order. **In place:** `O(1)` extra. **Adaptive:** faster on partly sorted input. **Online:** sorts as items arrive. Multi-key sorting by stable passes goes from the least to the most important key.
- **Inversions** (pairs `i < j` with `a[i] > a[j]`) measure disorder: 0 sorted, `n(n − 1)/2` reversed, `n(n − 1)/4` on average. An adjacent swap removes exactly one, so adjacent-swap sorts are `Θ(n²)` on average.
- **Lower bound:** a comparison sort is a decision tree with `≥ n!` leaves, so it needs `⌈log₂ n!⌉ = Θ(n log n)` comparisons in the worst case (and on average). Non-comparison sorts (counting, radix) escape it.
- **Python's sort** is Timsort (Powersort merging since 3.11): stable, `Θ(n)` on one run, `Θ(n log n)` worst, up to `n/2` extra memory. Measured 8,650 comparisons for 1,000 random items against the minimum 8,530.
- **Keys:** `key=` runs once per item; `reverse=True` keeps stability; `cmp_to_key` runs per comparison (measured 6.7× slower than a key). In JavaScript, always pass a comparator for numbers; in C++ and Go, the default sort is unstable.
- **Sort first** when pairs, neighbours, duplicates, overlaps or greedy orders matter; keep indices if positions matter; prefer heaps or quickselect when only the top `k` or the `k`-th is needed.

### Templates

#### Sorting by several keys

```python
# One pass with a tuple key (negate numbers to reverse them)
rows.sort(key=lambda r: (r.dept, -r.salary, r.name))

# Or stable passes, least important key first
rows.sort(key=lambda r: r.name)
rows.sort(key=lambda r: r.salary, reverse=True)
rows.sort(key=lambda r: r.dept)
```

#### Sort while keeping original positions

```python
order = sorted(range(len(a)), key=lambda i: a[i])   # indices by value
ranked = sorted((v, i) for i, v in enumerate(a))     # (value, index) pairs
```

#### A comparator when no key fits

```python
from functools import cmp_to_key

def cmp(x, y):          # negative: x first; positive: y first; 0: tie
    return -1 if x + y > y + x else (1 if x + y < y + x else 0)

pieces.sort(key=cmp_to_key(cmp))    # must be a strict weak order!
```

## Practice problems

### Contains duplicate

- Level: beginner
- Patterns: Sort first, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/#pr-sorting-fundamentals-contains-duplicate

Return `True` if some value appears at least twice in `nums`, and `False` if all values are distinct. Solve it by sorting, then compare with a hash set.

#### Examples

```text
nums = [1, 2, 3, 1]
=> True

nums = [1, 2, 3, 4]
=> False
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Comparing every pair works but costs `n(n − 1)/2` comparisons.
2. In a sorted list, where are equal values?

#### Brute force

Compare every pair.

```python
def contains_duplicate(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Sort a copy; equal values become adjacent, so one pass over neighbours finds a duplicate.

```python
def contains_duplicate(nums):
    s = sorted(nums)
    return any(s[i] == s[i + 1] for i in range(len(s) - 1))
```

Time: `O(n log n)`. Space: `O(n)` for the copy (`O(1)` extra if sorting in place is allowed).

#### Why it works

In a sorted list, if `x` appears at positions `i < j`, then every position between them holds a value `v` with `x ≤ v ≤ x`, that is `x`; so `s[i] = s[i + 1]`. Conversely an equal adjacent pair is a duplicate. One sort plus `n − 1` comparisons. **Alternative:** `len(set(nums)) < len(nums)` is `O(n)` on average with `O(n)` memory, usually the best answer in Python; the sorting version uses `O(1)` extra memory when the input may be sorted in place, and works for values that are comparable but not hashable.

### Sort by increasing frequency

- Level: easy
- Patterns: Sort first, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/#pr-sorting-fundamentals-frequency-sort

Sort `nums` so that values appearing fewer times come first. Values with the same frequency appear in **decreasing** order of value.

#### Examples

```text
nums = [1, 1, 2, 2, 2, 3]
=> [3, 1, 1, 2, 2, 2]

nums = [2, 3, 1, 3, 2]
=> [1, 3, 3, 2, 2]
```

- 2 and 3 both appear twice, so 3 comes first.

#### Constraints

- `1 ≤ n ≤ 100`
- `−100 ≤ nums[i] ≤ 100`

#### Hints

1. This is a sort with a two-part key. What is the primary key, and what the secondary?
2. Frequency ascending, then value descending. Negating a number reverses its order.
3. Counting each value with `nums.count` inside the key is `O(n)` per item. Count once.

#### Brute force

Recount each value inside the key.

```python
def frequency_sort(nums):
    return sorted(nums, key=lambda x: (nums.count(x), -x))
```

Time: `O(n²)` (`n` keys, each an `O(n)` count). Space: `O(n)`.

#### Optimized solution

Count once with `Counter`, then sort by the tuple key `(frequency, −value)`.

```python
from collections import Counter

def frequency_sort(nums):
    freq = Counter(nums)
    return sorted(nums, key=lambda x: (freq[x], -x))
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

Tuples compare element by element, so the key orders first by frequency (ascending) and, among equal frequencies, by `−x` ascending, which is `x` descending. All copies of one value have the same key, so they end up together. The key function is called once per item (`n` dictionary lookups), and the sort is `O(n log n)`. The brute force computes the same keys, but each `count` scans the whole list.

### Largest number

- Level: medium
- Patterns: Sort first, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/#pr-sorting-fundamentals-largest-number

Given non-negative integers, arrange them so that their concatenation is the largest possible number, and return it as a string (without leading zeros).

#### Examples

```text
nums = [10, 2]
=> "210"

nums = [3, 30, 34, 5, 9]
=> "9534330"

nums = [0, 0]
=> "0"
```

#### Constraints

- `1 ≤ n ≤ 100`
- `0 ≤ nums[i] ≤ 10⁹`

#### Hints

1. Sorting the numbers in decreasing numeric order fails: 10 before 2 gives "102", not "210".
2. Sorting the strings in decreasing lexicographic order fails too: "3" > "30" works, but what about "34" and "3"? And "12" against "121"?
3. Decide the order of two pieces `a` and `b` by comparing the strings `a + b` and `b + a`. Then prove that comparison is transitive.

#### Brute force

Try every arrangement (only feasible for tiny inputs).

```python
from itertools import permutations

def largest_number(nums):
    best = max("".join(p) for p in permutations(map(str, nums)))
    return str(int(best))
```

Time: `O(n! · n · d)` for `d` digits per number. Space: `O(n · d)`.

#### Optimized solution

Sort with the comparator "a before b if a + b > b + a", then join; return "0" if the result starts with 0.

```python
from functools import cmp_to_key

def largest_number(nums):
    s = [str(x) for x in nums]

    def cmp(a, b):
        if a + b > b + a:
            return -1              # a goes first
        if a + b < b + a:
            return 1
        return 0

    s.sort(key=cmp_to_key(cmp))
    out = "".join(s)
    return "0" if out[0] == "0" else out
```

Time: `O(n log n · d)`: each comparison builds two strings of length up to `2d`. Space: `O(n · d)`.

#### Why it works

**The comparator is a strict weak order.** For a piece `a` with `|a|` digits, `a + b` as a number equals `a · 10^|b| + b`. So `ab > ba` exactly when `a(10^|b| − 1) > b(10^|a| − 1)`, that is, when `a/(10^|a| − 1) > b/(10^|b| − 1)`. The comparator therefore orders pieces by the real number `a/(10^|a| − 1)` (decreasing). Ordering by a key is always transitive, so sorting is well defined. (Example: 3 → 3/9 = 0.333…, 30 → 30/99 = 0.303…, 34 → 34/99 = 0.343…: order 34, 3, 30.)

**The sorted order is optimal (exchange argument).** If some arrangement has adjacent pieces `x, y` with `yx > xy`, swapping them changes only that stretch of digits and makes the whole number larger, at the same length. So an optimal arrangement has no such pair, i.e. it is sorted by the comparator. Any two sorted arrangements differ only in the order of tied pieces (`xy = yx`), and swapping adjacent tied pieces does not change the string, so every sorted arrangement gives the same, optimal string. If the first piece is "0", every piece is "0", and the answer is "0".

### Minimum swaps to sort

- Level: hard
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/#pr-sorting-fundamentals-min-swaps

Given a list of **distinct** integers, return the minimum number of swaps (of any two positions, not necessarily adjacent) needed to sort it in increasing order.

#### Examples

```text
a = [4, 3, 2, 1]
=> 2

a = [1, 5, 4, 3, 2]
=> 2

a = [2, 8, 5, 4]
=> 1
```

- Swap 4 and 1, then 3 and 2.
- Swap 8 and 4.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- values are distinct

#### Hints

1. Inversions count **adjacent** swaps; here any two positions may be swapped, so the answer can be much smaller.
2. Sort a copy to learn where each value belongs. Draw an arrow from each position to the position its value belongs at. What shapes do the arrows form?
3. They form cycles. A cycle of length `L` needs `L − 1` swaps, and no swap can do better. The answer is `n` minus the number of cycles.

#### Brute force

Breadth-first search over arrangements: each state branches into all `n(n − 1)/2` swaps; the first time the sorted list appears, its distance is the answer.

```python
from collections import deque

def min_swaps(a):
    start, goal = tuple(a), tuple(sorted(a))
    dist = {start: 0}
    q = deque([start])
    while q:
        cur = q.popleft()
        if cur == goal:
            return dist[cur]
        for i in range(len(cur)):
            for j in range(i + 1, len(cur)):
                nxt = list(cur)
                nxt[i], nxt[j] = nxt[j], nxt[i]
                nxt = tuple(nxt)
                if nxt not in dist:
                    dist[nxt] = dist[cur] + 1
                    q.append(nxt)
```

Time: `O(n! · n³)`: only for `n ≤ 7`. Space: `O(n! · n)`.

#### Optimized solution

Find where each value belongs by sorting indices; count the cycles of the "goes to" mapping; answer `n −` cycles.

```python
def min_swaps(a):
    n = len(a)
    order = sorted(range(n), key=lambda i: a[i])   # order[k]: index of the k-th smallest
    seen = [False] * n
    cycles = 0
    for start in range(n):
        if not seen[start]:
            cycles += 1
            k = start
            while not seen[k]:
                seen[k] = True
                k = order[k]          # follow: position k should receive a[order[k]]
    return n - cycles
```

Time: `O(n log n)` for the sort, `O(n)` for the cycles. Space: `O(n)`.

#### Why it works

**Cycles.** Sorting must move the value at position `order[k]` to position `k`. The map `k ↦` `order[k]` is a permutation of the positions, so it splits into disjoint cycles (follow it from any position and you must return). A position already holding the right value is a cycle of length 1. The sorted list is exactly the arrangement with `n` cycles of length 1.

**A swap changes the number of cycles by exactly one.** Swapping two positions in the same cycle splits it into two; swapping positions in different cycles joins them into one. So each swap increases the cycle count by at most one, and going from `c` cycles to `n` needs at least `n − c` swaps. **Achievable:** in any cycle of length `L > 1`, swap a value into its final place; that splits off a fixed point and leaves a cycle of length `L − 1`, so `L − 1` swaps finish it, `n − c` in total. The brute force confirms it on every permutation of up to 6 items.

### Car fleets

- Level: interview
- Patterns: Sort first, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/#pr-sorting-fundamentals-car-fleet

`n` cars drive towards `target` on a one-lane road. Car `i` starts at `position[i]` (all distinct, below `target`) with constant `speed[i]`. A car can never pass another: when it catches up with a slower car ahead, it slows down and they drive on together as a **fleet** (a car that catches up exactly at `target` also joins). How many fleets arrive at `target`?

#### Examples

```text
target = 12, position = [10, 8, 0, 5, 3], speed = [2, 4, 1, 1, 3]
=> 3

target = 100, position = [0, 2, 4], speed = [4, 2, 1]
=> 1
```

- Cars at 10 and 8 meet at 12; the car at 0 is alone; cars at 5 and 3 meet at 6.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 < target ≤ 10⁶`
- `0 < speed[i] ≤ 10⁶`

#### Hints

1. Simulating time steps is slow and has precision trouble. What single number per car decides whether it catches the car ahead?
2. Its arrival time **if it were alone**: `(target − position)/speed`. A car catches up with someone ahead exactly when it would arrive no later than them.
3. Process cars from the one nearest the target backwards. A car starts a new fleet only if its solo arrival time is **greater** than the slowest time of every fleet ahead of it.

#### Brute force

A car leads its own fleet unless some car ahead of it would arrive at the same time or later (it would catch that car, or the fleet that car is in). Check all cars ahead: `O(n²)`.

```python
def car_fleet(target, position, speed):
    n = len(position)
    time = [(target - position[i]) / speed[i] for i in range(n)]
    fleets = 0
    for i in range(n):
        caught = any(position[j] > position[i] and time[j] >= time[i]
                     for j in range(n))
        if not caught:
            fleets += 1
    return fleets
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Sort cars by position, nearest to the target first; keep the arrival time of the last fleet; a car with a strictly later solo time starts a new fleet.

```python
def car_fleet(target, position, speed):
    cars = sorted(zip(position, speed), reverse=True)     # nearest first
    fleets, slowest = 0, 0.0
    for p, s in cars:
        t = (target - p) / s
        if t > slowest:          # cannot catch any fleet ahead
            fleets += 1
            slowest = t          # it becomes the fleet everyone behind meets
    return fleets
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

A fleet moves at the speed of its slowest member, so it arrives at the latest solo time of its members, and that is the time of the car that leads it. **Claim:** a car joins someone ahead iff its solo time is at most the maximum solo time among cars ahead. If some car ahead has a solo time `≥` its own, our car reaches the target no later than that car would, so it must catch it (or the fleet holding it) on the way, since it cannot pass. If every car ahead arrives strictly earlier, even the fleets ahead (which arrive at the latest of their members' times) are gone before our car arrives, so it never catches anyone. Scanning from the front, `slowest` is exactly the maximum time ahead, so counting the cars with `t > slowest` counts fleets. **Exactness:** a time `d/s` is at most `10⁶/s`, so rounding it to a float changes it by less than `10⁶/s · 2⁻⁵³ < 1.2 × 10⁻¹⁰/s`. Two different times `d₁/s₁` and `d₂/s₂` differ by at least `1/(s₁ s₂)`, which is at least `10⁻⁶/s₁` and at least `10⁻⁶/s₂`; so each rounding error is below `10⁻⁴` of the gap, and float comparisons give the exact answer. Equal times are equal fractions and round identically. (Cross-multiplying integers avoids the question entirely.)

Next chapter: [Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md)
