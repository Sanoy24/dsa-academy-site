---
title: "Quick Sort and Quickselect"
description: "Lomuto and Hoare partitions, random pivots, three-way partitioning, the worst case, and finding the kth element in linear time. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/quick-sort/
chapter: 33
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["merge-sort"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Quick Sort and Quickselect

Partitioning, pivot choice and expected linear-time selection.

Chapter 33 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Write the **Lomuto** partition, state its loop invariant and prove it, then prove quick sort correct by strong induction.
- Explain the worst case `Θ(n²)` (sorted input with a fixed pivot, all-equal keys with a two-way partition) and why lopsided-but-constant splits such as 1 : 9 are still `Θ(n log n)`.
- Prove that quick sort with a **random pivot** makes `2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n` comparisons in expectation on **every** input, using indicator variables.
- Handle duplicates with a **three-way partition**, bound the stack to `O(log n)` by recursing on the smaller side, and use Hoare's partition correctly. [Hoare: Advanced]
- Explain why quick sort is usually the fastest in-memory array sort despite making more comparisons than merge sort, and what introsort and pdqsort add.
- Find the `k`-th smallest item with **quickselect** in expected `Θ(n)`, prove the bound, and know the worst-case linear median-of-medians algorithm. [Median of medians: Advanced]

**Builds on:**

- [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md): You need the divide-and-conquer skeleton and strong induction as merge sort used them, the recurrence `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`, the comparison table of merge, quick and heap sort, and the `⌈log₂ n!⌉` lower bound (8,530 comparisons for `n = 1000`). The Dutch-flag partition of [Correctness and Invariants](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) returns as the three-way partition.

## Introduction

A teacher has to put 30 exam papers in order of score. One quick way: pick any paper, say one with 62 points, and make two piles: everything below 62 on the left, everything else on the right, with the 62 between them. That paper is now in its **final position**: whatever happens later, it stays between the two piles. Now do the same thing to each pile, and to each pile of those piles, until every pile has at most one paper. Nothing needs combining at the end: the piles are already in order from left to right.

That is **quick sort** (Tony Hoare, 1959). Where merge sort splits trivially and does its work combining, quick sort does its work splitting (**partitioning**) and has nothing left to combine ([Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md)). Partitioning runs in place with two indices sweeping the array, which makes quick sort the fastest general-purpose array sort on most machines. Its weakness is the choice of the pivot: if every pivot is the smallest item, the piles have sizes 0 and `n − 1`, and the running time becomes `Θ(n²)`. Choosing the pivot **at random** makes that unlikely on every input, and this chapter proves how unlikely.

The same partitioning idea answers a second question faster than sorting: "what is the median?", or "what is the 10th largest?". Partition once, and the pivot's position tells you which pile contains the answer. Recurse into that pile only: that is **quickselect**, expected linear time.

**Predict:** Quick sort always picks the **last** item as pivot. It sorts the already sorted list `[1, 2, …, 1000]`. How many comparisons does it make? (Partitioning `m` items compares the pivot with the other `m − 1`.)

**Answer:** 499500. **499,500** `= 999 + 998 + … + 1 = 1000 · 999 / 2`. The pivot is always the largest item, so every partition leaves `m − 1` items on one side and none on the other. Merge sort needs at most 8,977 comparisons on the same list.

## The idea: partition, then recurse

**Partitioning** an array range around a **pivot** value `x` rearranges it into three parts: items smaller than `x`, then `x` itself, then items greater than or equal to `x`. Afterwards the pivot is at the index it will have in the sorted array, because exactly the items to its left are smaller. **Quick sort** partitions the whole array, then sorts the left part and the right part recursively. Since every left item is smaller than every right item, sorting the parts independently sorts the whole: there is no combine step.

- **Divide:** partition `a[lo..hi]` around a pivot; it lands at index `p`. Cost `Θ(m)` for `m` items: one pass.
- **Conquer:** sort `a[lo..p − 1]` and `a[p + 1..hi]` recursively. The pivot is excluded, so each part is strictly smaller than `m`, even when the other part is empty.
- **Combine:** nothing.

This chapter writes ranges as **inclusive** pairs `lo..hi`, the convention of most quick sort code, because the Lomuto partition uses `a[hi]` as the pivot slot. (Merge sort used half-open ranges.) Mixing the two conventions is the most common source of off-by-one bugs in quick sort: decide once per function.

## The Lomuto partition and its invariant

The **Lomuto** partition (listing 1) takes the pivot `x` = `a[hi]` and scans `j` from `lo` to `hi − 1`, keeping a boundary `i`. Items smaller than `x` are swapped to the front region; everything else is left where it is. At the end, the pivot is swapped into position `i`, between the two regions.

```text
array: [2, 1, 3, 8, 7, 5, 6, 4]
i -> index 3
j -> index 6
highlighted indexes: 0, 1, 2
```

Lomuto partition of `[2, 8, 7, 1, 3, 5, 6, 4]` around the pivot 4, midway: `a[lo:i]` = `2 1 3` (highlighted) are smaller than 4, `a[i:j]` = `8 7 5` are at least 4, `a[j:hi]` = `6` is not yet examined, and the pivot waits at `hi`.

> **Invariant and proof**
>
> **Invariant** (at each loop test, for the current `j`): every item of `a[lo:i]` is `< x`, every item of `a[i:j]` is `≥ x`, `a[hi]` `= x`, and the range holds the same multiset of items as before. **Initialization:** `i = j = lo`, both regions empty. **Maintenance:** if `a[j]` `≥ x`, the second region grows by one (`j += 1`) and nothing else changes. If `a[j]` `< x`, swap it with `a[i]`, the first item of the second region (if that region is empty, `i == j` and the swap is a no-op); now `a[lo:i + 1]` is all `< x` and `a[i + 1:j + 1]` is all `≥ x`, so incrementing both keeps the invariant. Swaps never change the multiset. **Termination:** at `j = hi`, `a[lo:i]` `< x ≤` `a[i:hi]`. Swapping `a[i]` (the first `≥ x` item, or the pivot itself if none) with `a[hi]` puts `x` at index `i` with smaller items to its left and items `≥ x` to its right. ∎

- **Cost:** exactly `m − 1` comparisons for `m` items, and at most `m` swaps.
- **Correctness of quick sort:** strong induction on `m`. Ranges with `m ≤ 1` are sorted. For `m ≥ 2`, after partitioning both parts have fewer than `m` items, so they are sorted by the hypothesis; every left item is `< x ≤` every right item and `x` sits between them, so the whole range is sorted.
- **Not stable:** the swap jumps an item over others. In `[(2, 'a'), (2, 'b'), (1, 'c')]` partitioned around the last key 1, the pivot is swapped with `(2, 'a')`, giving `[(1, 'c'), (2, 'b'), (2, 'a')]`, and the order of the two 2s is reversed for good. A stable partition needs `Θ(n)` extra space (practice problem 1).

## Good splits, bad splits, and the worst case

Quick sort's running time depends entirely on where the pivots land. Each partition of `m` items costs `Θ(m)`; what changes is the shape of the recursion tree.

- **Best case: every pivot is the median.** Both parts have about `m/2` items: `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`, the merge sort recurrence.
- **Worst case: every pivot is the minimum or maximum.** One part is empty and the other has `m − 1` items: `T(n) = T(n − 1) + Θ(n)`, which sums to `(n − 1) + (n − 2) + … + 1 = n(n − 1)/2 = Θ(n²)` comparisons. With "last item as pivot", already sorted and reverse-sorted inputs do exactly this. That is the predict question: 499,500 comparisons for `n = 1000`, measured.
- **Constant-ratio splits are fine.** If every pivot splits 1 : 9, `T(n) = T(n/10) + T(9n/10) + Θ(n)`: every level of the recursion tree costs at most `n` and there are `log_(10/9) n ≈ 6.6 log₂ n` levels, so still `Θ(n log n)` ([Analyzing Recursion](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md) solved it). Quick sort does not need perfect pivots, only pivots that are not consistently near the ends.

```text
tree, children indented under their parent:
6
  5
    4
      3
        2
          1
          (empty)
        (empty)
      (empty)
    (empty)
  (empty)
```

Recursion tree for "last item as pivot" on sorted input of 6 items: each node is a subarray size. Every partition peels off one item, so the tree is a path of depth `n − 1` and the total work is `6 + 5 + … + 1`.

> **The worst case also overflows the stack**
>
> A path-shaped recursion tree means recursion depth `n − 1`. Python's default recursion limit is 1,000: the naive recursive version (listing 1) raises `RecursionError` on a sorted list of 2,000 items, measured. Listing 2 fixes the depth independently of the pivots by recursing only into the smaller part.

## Random pivots: expected Θ(n log n) on every input

Any fixed pivot rule (first item, last item, middle item, median of three) has inputs that drive it to `Θ(n²)`, and an adversary who knows the rule can construct them. A **uniformly random pivot** has no bad inputs: for every fixed input, the running time is a random variable whose **expectation** over the algorithm's own coin flips is `Θ(n log n)`. This is an **expected-time** guarantee, not an average over inputs ([Asymptotic Notation](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md)): sorted, reversed and random inputs all get the same bound.

> **Expected number of comparisons, exactly**
>
> Assume distinct items and name them in sorted order `z₁ < z₂ < … < zₙ`. Every comparison is between a pivot and another item of its range, and after its partition the pivot is excluded from all later ranges, so **each pair is compared at most once**. Let `Xᵢⱼ` be 1 if `zᵢ` and `zⱼ` (`i < j`) are ever compared and 0 otherwise; the total is `C = Σ Xᵢⱼ`, and by linearity of expectation `E[C] = Σ P(zᵢ and zⱼ are compared)`.
>
> **When are `zᵢ` and `zⱼ` compared?** Look at the set `Zᵢⱼ = {zᵢ, zᵢ₊₁, …, zⱼ}`. As long as no pivot has been chosen from `Zᵢⱼ`, all of `Zᵢⱼ` stays in one range: every pivot so far was smaller than all of it or larger than all of it, so it sent the whole set to the same side. Consider the **first** pivot chosen from `Zᵢⱼ`. If it is `zᵢ` or `zⱼ`, it is compared with every other item of its range, including the other one. If it is some `zₜ` strictly between them, `zᵢ` goes left and `zⱼ` goes right, and they are never compared. At that moment the pivot is uniform over a range that contains all of `Zᵢⱼ`, so given that it falls in `Zᵢⱼ`, each of its `j − i + 1` items is equally likely. Hence `P(Xᵢⱼ = 1) = 2/(j − i + 1)`.
>
> **Summing.** Group the pairs by their distance `d = j − i`: there are `n − d` pairs at distance `d`, each with probability `2/(d + 1)`. So `E[C] = Σ_(d=1..n−1) (n − d) · 2/(d + 1) = 2(n + 1)Hₙ − 4n`, where `Hₙ = 1 + 1/2 + … + 1/n ≤ ln n + 1`. Therefore `E[C] ≤ 2n ln n + O(n) ≈ 1.386 n log₂ n`. ∎

The exact formula matches the measurement; the asymptotic `2n ln n` overestimates at this size because of the `−4n` term. The distribution is tightly concentrated: in 1,000 runs the worst was 1.3 times the mean, far from the quadratic worst case.

| `n = 1000` | comparisons |
| --- | --- |
| lower bound `⌈log₂ 1000!⌉` (chapter 29) | 8,530 |
| merge sort, random input (chapter 32) | 8,732 |
| randomized quick sort, formula `2(n + 1)Hₙ − 4n` | 10,986 |
| randomized quick sort, mean of 200 runs (measured) | 11,018 |
| 1,000 runs on one input: minimum / median / 99th percentile / maximum | 9,573 / 10,897 / 12,738 / 14,171 |
| asymptotic estimate `2n ln n` | 13,816 |
| fixed last-item pivot on sorted input | 499,500 |

Quick sort makes about 26% more comparisons than merge sort here. It is still usually faster on arrays, for reasons the comparison count ignores: the partition loop is a tight sequential scan, it runs in place (no buffer, no copying back), and it touches memory in cache-friendly order. **Measured** in CPython on `10⁵` random floats: Lomuto quick sort 0.18 s, Hoare 0.15 s, merge sort with one buffer 0.17 s, `list.sort` 0.012 s. In Python the interpreter hides most of the difference; in C, C++, Rust or Go, a tuned quick sort typically beats merge sort on random arrays.

## Duplicates and the three-way partition

Random pivots do not save Lomuto from **equal keys**. If all items are equal, no item is smaller than the pivot, so every partition puts all `m − 1` others on the right: `Θ(n²)` whatever the pivot. The proof above assumed distinct items, and that assumption is exactly what fails. Few distinct values are just as bad, because each block of equal items is sorted quadratically.

The fix is a **three-way partition** (Dijkstra's "Dutch national flag", proved in [Correctness and Invariants](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)): split the range into `< x`, `== x` and `> x`, and recurse only on the outer two. The middle block, however large, is finished in one pass (listing 3). On input with `k` distinct values, three-way quick sort runs in expected `O(n log k)`; on all-equal input it is one linear pass.

Measured in CPython. Lomuto degrades to quadratic on repeated keys; Hoare stays `Θ(n log n)` because it swaps equal items and splits them evenly; three-way is linear when there are few distinct values, at a small cost on distinct keys.

| input (`n` items) | Lomuto, random pivot | Hoare, random pivot | three-way |
| --- | --- | --- | --- |
| `10⁵` random floats | 0.18 s | 0.15 s | 0.21 s |
| `10⁴` all equal | 2.2 s | 0.010 s | 0.0005 s |
| `10⁵` values from {0, 1, 2, 3} | 59 s | 0.15 s | 0.013 s |

## Hoare's original partition

*Advanced/Optional*

Hoare's partition (listing 4) moves two indices towards each other: `i` from the left stops at an item `≥ x`, `j` from the right stops at an item `≤ x`, and the two items are swapped. When the indices cross, it returns `j`, and the guarantee is weaker than Lomuto's: every item of `a[lo..j]` is `≤` every item of `a[j + 1..hi]`, but the pivot is not necessarily at `j`. So the recursion is on `lo..j` and `j + 1..hi`, **including** `j`.

- **Why use it:** fewer swaps: it swaps only pairs that are both on the wrong side (measured on `10⁴` random items: 31,280 swaps against Lomuto's 86,641, 2.8 times fewer), and equal items stop both scans, so they are swapped and split evenly: all-equal input gives balanced splits, `Θ(n log n)`, not `Θ(n²)`.
- **Indices stay in range.** In the first round `i` stops at or before the pivot's position `m` (the pivot is not `< x`) and `j` at or after it. After a swap, `a[i]` `≤ x` and `a[j]` `≥ x` act as stoppers for the next scans, so neither scan runs off the range.
- **Both parts are non-empty**, so the recursion shrinks: the returned `j` satisfies `lo ≤ j < hi`. If the first round ends with `i ≥ j`, then `i = j = m`, and `m = ⌊(lo + hi)/2⌋ < hi`. Otherwise `j` moves left of `hi` after the first swap and keeps decreasing.
- **The pivot choice is part of the proof.** With pivot `a[hi]`, the range `[1, 2]` gives `i = j = hi`, returns `hi`, and recursing on `lo..hi` repeats the same call forever. Use the middle item (as listing 4 does), the first item, or a random item swapped to the front.

## Quick sort in practice: stack depth, cutoffs and introsort

1. **Recurse on the smaller part, loop on the larger** (listing 2). The recursive call handles at most half of the current range, so the recursion depth is at most `log₂ n`, **whatever** the pivots: `O(log n)` extra space in the worst case. The time is unchanged.
2. **Insertion sort for small ranges.** Below 10 to 30 items, insertion sort ([Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md)) is faster than more partitioning.
3. **Better pivots without randomness:** median of three (first, middle, last) makes sorted input fast; Tukey's "ninther" (median of three medians of three) for large ranges. Fixed rules still have adversarial inputs: in 1999 McIlroy published a program that constructs a quadratic input for any deterministic quick sort while it runs.
4. **Introsort** (C++ `std::sort`): quick sort, but if the recursion depth exceeds about `2 log₂ n`, switch that range to heap sort, which is `O(n log n)` in the worst case ([Heap Sort](https://sanoy24.github.io/dsa-academy-site/heap-sort/index.md) implements it). The result is quick sort's speed with a guaranteed `O(n log n)` worst case.
5. **Pattern-defeating quicksort** (pdqsort; Go's `sort` and `slices.Sort` since Go 1.19, and the basis of Rust's `sort_unstable`): introsort plus detection of sorted runs, many duplicates and bad splits, with pivot shuffling when splits are unbalanced. Java sorts primitive arrays with a dual-pivot quick sort (two pivots, three parts).

**Where quick sort is not used.** Python's `list.sort` and Java's object sort are stable merge sorts (Timsort, Powersort), because stability is part of their contract and comparisons of Python objects are expensive: merge sort makes fewer of them. Quick sort fits when stability is not needed, keys are cheap to compare (machine integers, floats), and memory should not grow.

## Quickselect: the k-th smallest in expected linear time

The **selection problem**: given `n` items and `k` (0-based), return the item that would be at index `k` after sorting. `k = 0` is the minimum, `k = n − 1` the maximum, `k = ⌊n/2⌋` a median. Sorting solves it in `O(n log n)` and a heap in `O(n log k)` ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)). **Quickselect** (Hoare, 1961) partitions once; the pivot lands at its sorted index `p`. If `k = p`, done. If `k < p`, the answer is in the left part; otherwise in the right part. Recurse into **one** part only, which makes the loop iterative (listing 5).

**Invariant:** the item of sorted rank `k` lies in the current range, and everything left of the range is `≤` everything in it `≤` everything right of it. Partitioning keeps this, because the item of rank `k` must be on the side that contains index `k`. Listing 5 uses the three-way partition so that duplicates cannot cause the quadratic collapse: if `k` falls in the `== x` block, the answer is `x`.

> **Expected Θ(n): a simple argument**
>
> Call a pivot **good** if its rank lies in the middle half of the current range of `m` items. Then both sides have at most `3m/4` items, so after a good pivot the range shrinks by a factor of `3/4` or more. A uniform random pivot is good with probability about `1/2`. Group the iterations into **phases**: phase `t` lasts while the range has between `(3/4)^(t+1) n` and `(3/4)^t n` items. A phase ends at its first good pivot, so its expected number of iterations is at most 2 (a geometric waiting time with success probability `1/2`), and each iteration in phase `t` costs at most `(3/4)^t n`. By linearity, `E[work] ≤ Σ_t 2 · (3/4)^t n = 2n / (1 − 3/4) = 8n`. ∎
>
> The exact constant is smaller. For the minimum, the expected number of comparisons is `2n − 2H_n ≈ 2n`; for the median it tends to `(2 + 2 ln 2) n ≈ 3.39n`. **Measured:** `3.38n` for the median of `10⁵` random items (mean of 20 runs). The worst case is still `Θ(n²)` (every pivot at the wrong end), with probability vanishing quickly as `n` grows.

**Theory against practice.** In CPython, sorting in C beats a linear-time algorithm written in Python at this size: the constant factor of the interpreter (about 30 times) outweighs the `log n ≈ 20` factor. In compiled languages quickselect wins (C++ `std::nth_element` is introselect). For small `k` a heap is best: `heapq.nlargest(10, a)` took 0.021 s against 0.23 s for quickselect.

| median of `10⁶` random floats (CPython) | time |
| --- | --- |
| `sorted(a)[n // 2]` (Timsort in C, `O(n log n)`) | 0.19 s |
| quickselect, building sublists with comprehensions | 0.27 s |
| quickselect in place (listing 5 style) | 0.33 s |
| median of medians (listing 7), worst-case `O(n)` | 0.54 s |
| `heapq.nsmallest(n // 2, a)[-1]`, `O(n log k)` with `k = n/2` | 3.0 s |

## Median of medians: worst-case linear selection

*Advanced/Optional*

Can selection be done in `O(n)` in the **worst** case? Blum, Floyd, Pratt, Rivest and Tarjan (1973) showed yes, by choosing a pivot that is guaranteed to be near the middle (listing 7):

1. Split the items into groups of 5 and find the median of each group (`O(1)` per group, `O(n)` in total).
2. Recursively select the median `p` of those `⌈n/5⌉` medians.
3. Partition around `p` and recurse into the side that contains rank `k`, as quickselect does.

**Why `p` is a good pivot.** Half of the group medians are `≤ p`, and each of those medians has two more items of its group below it: at least `3 · ⌈⌈n/5⌉/2⌉ − O(1) ≥ 3n/10 − 6` items are `≤ p`. Symmetrically at least `3n/10 − 6` are `≥ p`. So the recursive call in step 3 has at most `7n/10 + 6` items, and `T(n) ≤ T(⌈n/5⌉) + T(7n/10 + 6) + an`.

> **Solving the recurrence**
>
> The two recursive sizes add up to `n/5 + 7n/10 = 9n/10` of the input, less than `n`, so in the recursion tree each level costs at most `9/10` of the level above, and the total is at most `an(1 + 9/10 + (9/10)² + …) = 10an`. Formally, by substitution with the guess `T(n) ≤ cn`: `T(n) ≤ c(n/5 + 1) + c(7n/10 + 6) + an = 9cn/10 + 7c + an`, which is `≤ cn` when `cn/10 − 7c ≥ an`. That holds for all `n ≥ 140` with `c = 20a` (and small `n` are handled by a large enough constant). ∎
>
> **Why groups of 5 and not 3?** With groups of 3, the guarantee becomes "at least `n/3` on each side", so `T(n) ≤ T(n/3) + T(2n/3) + an`. The sizes add up to `n`, every level costs `an`, and the result is `Θ(n log n)`. Groups of 5 (or 7) are the smallest that make the sizes add up to less than `n`.

It is slower in practice than random quickselect (0.54 s against 0.33 s above, and the constant is about 3 to 5 times worse in compiled code), so libraries use quickselect and switch to median of medians only when progress stalls (introselect). Its value is the guarantee, and it answers an interview classic: "can you find the median in worst-case `O(n)`?".

## See it

*Interactive figure on the page: Lomuto partition with a random pivot. Before each comparison, say whether `i` will move. *All equal* shows the weakness of this partition.*

```text
array: [2, 1, 3, 4, 7, 5, 6, 8]
highlighted indexes: 3
```

After the Lomuto partition of `[2, 8, 7, 1, 3, 5, 6, 4]` around 4: the pivot is at index 3, its final sorted position; `2 1 3` (all smaller) are on its left and `7 5 6 8` on its right, each part still unsorted. Worked example 1 traces every step.

```text
tree, children indented under their parent:
15
  7
    3
      1
      1
    3
      1
      1
  7
    3
      1
      1
    3
      1
      1
```

Perfect pivots on 15 items: every partition splits `m − 1` items into two halves. Four levels, each costing at most `n`: `Θ(n log n)`.

```text
tree, children indented under their parent:
6
  5
    4
      3
        2
          1
          (empty)
        (empty)
      (empty)
    (empty)
  (empty)
```

The worst case: a fixed last-item pivot on sorted input peels off one item per partition. Depth `n − 1`, work `n(n − 1)/2`.

```text
array: [1, 1, 2, 2, 2, 2, 3, 5, 4]
lt -> index 2
gt -> index 5
highlighted indexes: 2, 3, 4, 5
```

A three-way partition around 2: `a[lo:lt]` `< 2`, `a[lt:gt + 1]` `= 2` (highlighted, finished), `a[gt + 1:]` `> 2`. Only the outer parts are sorted further.

## The code

### Listing 1: Lomuto partition and the basic quick sort

```python
def partition(a, lo, hi):
    """Partition a[lo..hi] (inclusive) around the pivot a[hi].
    Returns p with a[lo..p-1] < a[p] <= a[p+1..hi]."""
    pivot = a[hi]
    i = lo                             # a[lo:i] holds items < pivot
    for j in range(lo, hi):            # a[i:j] holds items >= pivot
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]          # the pivot goes between the regions
    return i

def quick_sort(a, lo=0, hi=None):
    """Sort a in place. Theta(n log n) on good pivots, Theta(n^2) on bad ones."""
    if hi is None:
        hi = len(a) - 1
    if lo < hi:                        # ranges of 0 or 1 items are sorted
        p = partition(a, lo, hi)
        quick_sort(a, lo, p - 1)       # the pivot itself is excluded
        quick_sort(a, p + 1, hi)
    return a

data = [2, 8, 7, 1, 3, 5, 6, 4]
print(partition(data, 0, 7), data)     # 3 [2, 1, 3, 4, 7, 5, 6, 8]
print(quick_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
```

- Lines 4–5: The pivot value is the last item. `i` is the boundary: everything before it is smaller than the pivot.
- Lines 6–9: Scan every other item once. A smaller item is swapped to position `i`, the first item of the "at least pivot" region, and both regions shift right by one. Larger or equal items stay put. This is the invariant proved in the deep dive.
- Lines 10–11: Swap the pivot into position `i`: smaller items to its left, the rest to its right. `i` is its final sorted index.
- Lines 17–20: Recurse on both sides of the pivot, never including it, so every call is on a strictly smaller range. Correct by strong induction on the range size.
- Lines 23–24: The partition alone already places 4 at index 3. With this fixed pivot rule, sorted input costs `n(n − 1)/2` comparisons and recursion depth `n − 1`.

### Listing 2: Randomized quick sort with an O(log n) stack

```python
import random

def partition(a, lo, hi):
    r = random.randint(lo, hi)         # a uniformly random pivot position
    a[r], a[hi] = a[hi], a[r]
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i

def quick_sort(a):
    """Sort a in place. Expected Theta(n log n) comparisons on every input
    (with distinct keys); recursion depth at most log2(n)."""
    def sort(lo, hi):
        while lo < hi:
            p = partition(a, lo, hi)
            if p - lo < hi - p:        # left part is the smaller one
                sort(lo, p - 1)
                lo = p + 1             # continue with the right part
            else:
                sort(p + 1, hi)
                hi = p - 1             # continue with the left part
    sort(0, len(a) - 1)
    return a

print(quick_sort(list(range(5000))) == list(range(5000)))   # True (no RecursionError)
```

- Lines 4–5: Swap a uniformly random item into the pivot slot, then run the Lomuto partition of listing 1 unchanged. Every input now behaves like a random one, as far as pivots are concerned.
- Lines 18–25: Recursion handles the smaller part; the `while` loop continues with the larger part by moving `lo` or `hi`. This is tail-call elimination done by hand.
- Lines 20–21: The smaller part has at most half of the current range, so each recursive call at least halves the range: depth `≤ log₂ n`, about 13 for 5,000 items and 20 for a million.
- Line 29: Sorted input of 5,000 items, which crashes listing 1 with `RecursionError`, now takes expected `O(n log n)` time and a shallow stack.

### Listing 3: Three-way quick sort for repeated keys

```python
import random

def quick_sort_3way(a):
    """Sort a in place. Expected O(n log k) for k distinct keys."""
    def sort(lo, hi):
        while lo < hi:
            pivot = a[random.randint(lo, hi)]
            lt, i, gt = lo, lo, hi     # < pivot | == pivot | unknown | > pivot
            while i <= gt:
                if a[i] < pivot:
                    a[lt], a[i] = a[i], a[lt]
                    lt += 1
                    i += 1
                elif a[i] > pivot:
                    a[i], a[gt] = a[gt], a[i]
                    gt -= 1            # the swapped-in item is unexamined
                else:
                    i += 1
            # a[lo:lt] < pivot, a[lt:gt+1] == pivot, a[gt+1:hi+1] > pivot
            if lt - lo < hi - gt:
                sort(lo, lt - 1)
                lo = gt + 1
            else:
                sort(gt + 1, hi)
                hi = lt - 1
    sort(0, len(a) - 1)
    return a

print(quick_sort_3way([2, 3, 1, 2, 5, 2, 1, 4, 2]))  # [1, 1, 2, 2, 2, 2, 3, 4, 5]
print(quick_sort_3way([7] * 100000) == [7] * 100000)  # True, in one linear pass
```

- Lines 7–8: The pivot is a **value**, copied out, because the item holding it will move. Three boundaries split the range into four regions: `< pivot` before `lt`, `== pivot` from `lt` to `i`, unknown from `i` to `gt`, `> pivot` after `gt`.
- Lines 9–18: The Dutch-flag loop of chapter 5. A smaller item is swapped to the end of the left region; a larger one is swapped to the right region, and `i` does **not** advance, because the item swapped in from `gt` has not been examined. Each iteration shrinks the unknown region by one: linear time.
- Lines 20–25: Only the strictly smaller and strictly larger parts remain. The equal block, however large, is done. Smaller part first keeps the stack at `O(log n)`.
- Line 29: All-equal input: the first partition puts everything in the equal block and the loop ends. Lomuto would make about `5 × 10⁹` comparisons here.

### Listing 4: Hoare partition (Advanced)

```python
def hoare_partition(a, lo, hi):
    """Returns j with lo <= j < hi and every item of a[lo..j] <= every
    item of a[j+1..hi]. The pivot is not necessarily at j."""
    pivot = a[(lo + hi) // 2]          # never a[hi]: see the pitfalls
    i, j = lo - 1, hi + 1
    while True:
        i += 1
        while a[i] < pivot:            # stops at an item >= pivot
            i += 1
        j -= 1
        while a[j] > pivot:            # stops at an item <= pivot
            j -= 1
        if i >= j:
            return j
        a[i], a[j] = a[j], a[i]        # both were on the wrong side

def quick_sort_hoare(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo < hi:
        j = hoare_partition(a, lo, hi)
        quick_sort_hoare(a, lo, j)     # j is included on the left
        quick_sort_hoare(a, j + 1, hi)
    return a

print(quick_sort_hoare([3, 8, 2, 5, 1, 4, 7, 6]))  # [1, 2, 3, 4, 5, 6, 7, 8]
print(quick_sort_hoare([2] * 8))                   # [2, 2, 2, 2, 2, 2, 2, 2]
```

- Lines 4–5: The middle item as pivot. The indices start one step outside the range because each round begins by moving them.
- Lines 7–12: `i` skips items that already belong left (smaller than the pivot); `j` skips items that belong right. Equal items stop both scans, which is why equal keys are swapped and split evenly.
- Lines 13–15: If the indices have met or crossed, everything up to `j` is `≤` the pivot and everything after is `≥` it. Otherwise `a[i]` belongs right and `a[j]` belongs left: swap them. The swapped items then stop the next scans, so the indices never leave the range.
- Lines 21–23: Unlike Lomuto, the split point `j` belongs to the **left** call. Recursing on `lo..j-1` would skip an item that is not necessarily in place.

### Listing 5: Quickselect with a three-way partition

```python
import random

def quickselect(a, k):
    """The item at index k of sorted(a) (k = 0 is the minimum).
    Reorders a. Expected Theta(n); worst case Theta(n^2)."""
    if not 0 <= k < len(a):
        raise IndexError('k out of range')
    lo, hi = 0, len(a) - 1             # the answer is always in a[lo..hi]
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:                 # three-way partition, as in listing 3
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1                # the answer is smaller than pivot
        elif k > gt:
            lo = gt + 1                # the answer is larger than pivot
        else:
            return pivot               # index k is inside the equal block

nums = [9, 1, 8, 2, 7, 3, 6]
print(quickselect(nums[:], 0), quickselect(nums[:], 3))   # 1 6
print(quickselect([3, 2, 3, 1, 2, 4, 5, 5, 6], 9 - 4))    # 4 (4th largest)
```

- Lines 6–8: Validate `k` first: with an out-of-range `k` the loop would run off the range. The invariant: the item of sorted rank `k` is in `a[lo..hi]`, everything before `lo` is `≤` it and everything after `hi` is `≥` it.
- Lines 10–21: One three-way partition of the current range. Afterwards `a[lt..gt]` holds every copy of the pivot, at exactly the indices those copies have in sorted order.
- Lines 22–27: Keep only the side that contains index `k`. There is no recursion: one part is discarded each time, so the loop needs `O(1)` extra space.
- Line 31: The `k`-th **largest** is the item at index `n − k` in sorted order: here `9 − 4 = 5`, and `sorted(...)` is `[1, 2, 2, 3, 3, 4, 5, 5, 6]`, so the answer is 4.

### Listing 6: Checking the expected comparison count

```python
import random

def comparisons(a):
    """Comparisons made by randomized Lomuto quick sort on a copy of a."""
    a, count = a[:], 0
    def sort(lo, hi):
        nonlocal count
        while lo < hi:
            r = random.randint(lo, hi)
            a[r], a[hi] = a[hi], a[r]
            pivot, i = a[hi], lo
            for j in range(lo, hi):
                count += 1
                if a[j] < pivot:
                    a[i], a[j] = a[j], a[i]
                    i += 1
            a[i], a[hi] = a[hi], a[i]
            if i - lo < hi - i:
                sort(lo, i - 1); lo = i + 1
            else:
                sort(i + 1, hi); hi = i - 1
    sort(0, len(a) - 1)
    return count

def expected(n):                       # 2(n + 1) H_n - 4n
    return 2 * (n + 1) * sum(1 / k for k in range(1, n + 1)) - 4 * n

random.seed(1)
n = 1000
runs = [comparisons(list(range(n))) for _ in range(200)]   # sorted input!
print(round(expected(n)), round(sum(runs) / len(runs)))     # 10986 10998
```

- Lines 3–23: Listing 2 with a counter on the one comparison in the partition loop.
- Lines 25–26: The exact expectation from the indicator-variable proof.
- Lines 30–31: The input is **sorted**, the worst case of listing 1, and the average still matches the formula: with a random pivot the input order does not matter. With `random.seed(1)` it prints 10986 10998; other seeds give averages within about 0.5% of the formula.

### Listing 7: Median of medians: worst-case linear selection (Advanced)

```python
def select(a, k):
    """The item at index k of sorted(a), in worst-case O(n) time."""
    if len(a) <= 5:
        return sorted(a)[k]
    groups = [a[i:i + 5] for i in range(0, len(a), 5)]
    medians = [sorted(g)[len(g) // 2] for g in groups]     # O(1) per group
    pivot = select(medians, len(medians) // 2)              # T(n/5)
    smaller = [x for x in a if x < pivot]
    equal = [x for x in a if x == pivot]
    if k < len(smaller):
        return select(smaller, k)                           # <= 7n/10 + 6 items
    if k < len(smaller) + len(equal):
        return pivot
    larger = [x for x in a if x > pivot]
    return select(larger, k - len(smaller) - len(equal))    # <= 7n/10 + 6 items

print(select([9, 1, 8, 2, 7, 3, 6, 5, 4, 0, 11, 10], 5))   # 5
print(select(list(range(1000, 0, -1)), 499))               # 500
```

- Lines 3–4: Small inputs are sorted directly: constant time.
- Lines 5–7: Medians of groups of five, then the median of those medians, found by the same function recursively. That pivot has at least about `3n/10` items on each side.
- Lines 8–15: Partition into three lists, then recurse into the one containing rank `k`, which has at most `7n/10 + 6` items. `T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n) = O(n)`, because `1/5 + 7/10 < 1`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| partition of `m` items (Lomuto, Hoare or three-way) | `Θ(m)` | `Θ(m)` | `Θ(m)` | `O(1)` | One pass; Lomuto makes exactly `m − 1` comparisons, three-way at most `2(m − 1)`. |
| quick sort, fixed pivot rule | `Θ(n log n)` | `Θ(n log n)` over random inputs | `Θ(n²)` | `O(n)` stack naive | Balanced splits give `2T(n/2) + Θ(n)`; a min or max pivot every time gives `T(n − 1) + Θ(n) = n(n − 1)/2`. Sorted input with last-item pivot: 499,500 comparisons for `n = 1000`. |
| quick sort, random pivot (distinct keys) | `Θ(n log n)` | expected `2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n` | `Θ(n²)`, with vanishing probability | `O(log n)` with smaller side first | Indicator variables: `zᵢ` and `zⱼ` are compared with probability `2/(j − i + 1)`. Measured 11,018 against 10,986 for `n = 1000`. |
| Lomuto on all-equal keys | – | – | `Θ(n²)`, any pivot | `O(log n)` | No item is smaller than the pivot, so every split is `0 : m − 1`. Measured 2.2 s for `10⁴` equal items. |
| three-way quick sort, `k` distinct keys | `Θ(n)` (all equal) | expected `O(n log k)` | – | `O(log n)` | Each partition finishes a whole block of equal keys; there are only `k` blocks. |
| quickselect, random pivot | `Θ(n)` | expected `Θ(n)`: `≈ 3.39n` comparisons for the median | `Θ(n²)` | `O(1)` iterative | Good pivots (middle half) arrive every 2 iterations in expectation and shrink the range by `3/4`: `E ≤ 8n`. |
| median of medians | – | – | `Θ(n)` | `O(n)` (lists) or `O(log n)` in place | `T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n)`; the sizes sum to `9n/10`. |

**Theory against practice.** Randomized quick sort makes 26% more comparisons than merge sort (11,018 against 8,732 at `n = 1000`) and is still the usual choice for arrays in compiled languages: in place, sequential, cache-friendly. In CPython all hand-written sorts are 12 to 15 times slower than `list.sort` (0.15 to 0.21 s against 0.012 s for `10⁵` items), and even selection is faster by sorting in C (0.19 s) than by quickselect in Python (0.33 s) for `10⁶` items. Use the library in Python; know the algorithms for the analysis and for languages where they are the library.

## Worked examples

### One Lomuto partition, step by step

Partition `[2, 8, 7, 1, 3, 5, 6, 4]` with listing 1 (pivot = last item = 4). Track `i`, `j` and the swaps.

**Step 1.** **j = 0:** `a[0] = 2 < 4`: swap `a[0]` with itself, `i = 1`. **j = 1:** 8 ≥ 4, skip. **j = 2:** 7 ≥ 4, skip.

```text
array: [2, 8, 7, 1, 3, 5, 6, 4]
i -> index 1
j -> index 3
highlighted indexes: 0
```

**Step 2.** **j = 3:** `1 < 4`: swap `a[1] = 8` and `a[3] = 1`, `i = 2`. Array `[2, 1, 7, 8, 3, 5, 6, 4]`.

```text
array: [2, 1, 7, 8, 3, 5, 6, 4]
i -> index 2
j -> index 4
highlighted indexes: 0, 1
```

**Step 3.** **j = 4:** `3 < 4`: swap `a[2] = 7` and `a[4] = 3`, `i = 3`. Array `[2, 1, 3, 8, 7, 5, 6, 4]`. **j = 5, 6:** 5 and 6 are `≥ 4`, skip.

```text
array: [2, 1, 3, 8, 7, 5, 6, 4]
i -> index 3
highlighted indexes: 0, 1, 2
```

**Step 4.** **Final swap:** `a[3] = 8` and `a[7] = 4`. Result `[2, 1, 3, 4, 7, 5, 6, 8]`, return 3. Seven comparisons (`m − 1`), three useful swaps.

```text
array: [2, 1, 3, 4, 7, 5, 6, 8]
highlighted indexes: 3
```

**Takeaway:** Lomuto keeps two regions behind the scan, "smaller" and "at least the pivot", and drops the pivot between them at the end. The pivot is then in its final place.

### The worst case, counted

Run listing 1 on the sorted list `[1, 2, 3, 4, 5, 6]`. Count the comparisons and the recursion depth.

**Step 1.** **First partition:** pivot 6; all five others are smaller, so they stay in place and 6 stays at index 5. Five comparisons; the right part is empty, the left part is `[1, 2, 3, 4, 5]`.

**Step 2.** **Next partitions:** pivot 5 (4 comparisons), then 4 (3), 3 (2), 2 (1). Each call leaves one part empty and the other one item shorter.

```text
tree, children indented under their parent:
6
  5
    4
      3
        2
          1
          (empty)
        (empty)
      (empty)
    (empty)
  (empty)
```

**Step 3.** **Total:** `5 + 4 + 3 + 2 + 1 = 15 = 6 · 5 / 2` comparisons, recursion depth 5. For `n` items: `n(n − 1)/2` comparisons, depth `n − 1`.

**Step 4.** **With a random pivot** the expected count for `n = 6` is `2 · 7 · H₆ − 24 = 14 · 2.45 − 24 = 10.3` comparisons, for this input and every other.

**Takeaway:** A pivot that is always an extreme turns the recursion tree into a path: `Θ(n²)` time and `Θ(n)` depth. Randomizing the pivot removes every specific bad input.

### Which pairs get compared? The expected count for n = 5

Randomized quick sort sorts the values 1 to 5. Find the probability that 1 and 5 are compared, that 2 and 3 are compared, and the expected total number of comparisons, using the indicator argument.

**Step 1.** **1 and 5:** `Z = {1, 2, 3, 4, 5}`. They are compared exactly when the first pivot from `Z` is 1 or 5. The first pivot overall is from `Z` and uniform: `P = 2/5`. If it is 3, say, 1 goes left and 5 goes right forever.

**Step 2.** **2 and 3:** `Z = {2, 3}` has no item between them, so whichever of them is chosen first is compared with the other: `P = 2/2 = 1`. Neighbours in sorted order are **always** compared (no other algorithm could tell their order either).

**Step 3.** **All pairs by distance `d`:** 4 pairs at distance 1 (probability 1), 3 at distance 2 (`2/3`), 2 at distance 3 (`2/4`), 1 at distance 4 (`2/5`). `E[C] = 4 + 2 + 1 + 0.4 = 7.4`.

**Step 4.** **Check with the formula:** `2(n + 1)Hₙ − 4n = 12 · (137/60) − 20 = 27.4 − 20 = 7.4`. The lower bound is `⌈log₂ 120⌉ = 7`; the worst case is `5 · 4/2 = 10`.

**Takeaway:** Two items are compared exactly when one of them is the first pivot chosen among the values between them. Far-apart values are rarely compared, which is where the `log n` comes from.

### Quickselect: the 4th smallest

Find the item at sorted index `k = 3` of `[9, 1, 8, 2, 7, 3, 6]` with quickselect. Suppose the random pivots turn out to be 7, then 2, then 6.

**Step 1.** **Pivot 7** on the whole range: smaller `{1, 2, 3, 6}` (4 items) go left, 7 is at index 4, larger `{9, 8}` go right. `k = 3 < 4`: keep the left part, indices 0 to 3. The right part is never touched again.

```text
array: [1, 2, 3, 6, 7, 9, 8]
lo -> index 0
hi -> index 3
highlighted indexes: 0, 1, 2, 3
```

**Step 2.** **Pivot 2** on `[1, 2, 3, 6]` (the exact arrangement depends on the partition): 1 goes left, 2 lands at index 1. `k = 3 > 1`: keep indices 2 to 3, the items `{3, 6}`.

**Step 3.** **Pivot 6** on `{3, 6}`: 3 goes left, 6 lands at index 3 `= k`. **Answer: 6.** Check: `sorted` gives `[1, 2, 3, 6, 7, 8, 9]`, and index 3 holds 6.

```text
array: [1, 2, 3, 6, 7, 9, 8]
highlighted indexes: 3
```

**Step 4.** **Work:** partitions of 7, 4 and 2 items: at most `6 + 3 + 1 = 10` comparisons with Lomuto (the three-way loop of listing 5 makes up to twice as many). Quick sort would also have had to sort `{9, 8}` and `{1}`. In expectation the ranges shrink geometrically, so the total is linear.

**Takeaway:** Quickselect partitions like quick sort but follows only the side that contains index `k`, so the work is a geometric series rather than `log n` full levels.

### Why few distinct values break Lomuto

`10⁵` items, each one of 0, 1, 2, 3 (about 25,000 copies of each). Estimate the comparisons made by randomized Lomuto quick sort and by three-way quick sort, and explain the measured 59 s against 0.013 s.

**Step 1.** **Lomuto, early on:** a random pivot, say 1, splits by "`< 1`" and "`≥ 1`". The 0s go left; the 1s, 2s and 3s go right. Partitioning is fine while different values are mixed: after a few levels, ranges contain a single value.

**Step 2.** **Lomuto on a block of `b` equal items:** nothing is smaller than the pivot, so the pivot lands at the front and the other `b − 1` items stay on one side. The block shrinks by one per partition: `b(b − 1)/2` comparisons. With `b ≈ 25,000`: `3.1 × 10⁸` per value, about `1.25 × 10⁹` for the four blocks.

**Step 3.** **Three-way:** the first partition finishes every copy of its pivot. Each of the four values is a pivot once, on a range of at most `n` items: at most `4n` partition steps, about `4 × 10⁵` iterations.

```text
array: [0, 0, 1, 1, 2, 2, 3, 3]
highlighted indexes: 2, 3
```

**Step 4.** **Measured ratio:** `59 / 0.013 ≈ 4,500`, the same order as `1.25 × 10⁹ / 4 × 10⁵ ≈ 3,000`. (Hoare, 0.15 s, avoids the collapse differently: equal items stop both scans, so they are split evenly and each block costs `Θ(b log b)`.)

**Takeaway:** The expected-time proof assumes distinct keys. Real data has duplicates (ages, ratings, booleans), so a production quick sort must either partition three ways or split equal keys evenly.

## Mistakes and edge cases

### Including the pivot in a recursive call (Lomuto)

`quick_sort(a, lo, p)` instead of `quick_sort(a, lo, p - 1)` recurses on the same range forever when the pivot is the largest item (`p = hi`). After a Lomuto partition, the pivot is in its final place: exclude it from both calls.

### Mixing up Lomuto and Hoare splits

Hoare returns a split point `j`, not the pivot's position. Its recursion is `lo..j` and `j + 1..hi`. Using Lomuto's `lo..j − 1` skips an item that may not be in place: `[2, 3, 1]` comes out as `[2, 1, 3]`. And Hoare with pivot `a[hi]` loops forever on `[1, 2]`: both scans stop at index 1, it returns `hi`, and the left call is the whole range again.

### Forgetting that the pivot value moves

In the three-way partition, comparing against `a[p]` for a stored index `p` is wrong, because the pivot item is swapped during the loop. Copy the pivot **value** first (`pivot = a[r]`), as listings 3 and 5 do.

### "Quick sort is O(n log n)"

Only in expectation (random pivot) or on average over random inputs (fixed pivot). The worst case is `Θ(n²)`. In an interview say "expected `O(n log n)`, worst case `O(n²)`, avoided in practice by random pivots or introsort".

### "A random pivot assumes random input"

It is the other way round. A fixed pivot rule is fast **on average over inputs**, which is useless when the input is sorted, or chosen by an adversary. A random pivot is fast in expectation **for every input**: the randomness is in the algorithm, so no input is bad.

### Duplicates, sorted input, tiny ranges

Test `[]`, one item, two items in both orders, sorted and reverse-sorted input (fixed pivots collapse), all-equal input (Lomuto collapses even with random pivots), and few distinct values. For quickselect also test `k = 0`, `k = n − 1` and `k` inside a block of duplicates.

### k-th largest versus k-th smallest, and 1-based k

Problems usually state `k` 1-based and ask for the `k`-th **largest**: that is index `n − k` of the sorted order (0-based). The 1st largest is index `n − 1`. Off-by-one here returns a neighbour of the right answer, which small tests may not catch. Also state the trade-off: sorting is `O(n log n)` and simplest, a size-`k` heap is `O(n log k)` and works on streams, quickselect is expected `O(n)` but reorders the input.

## Summary

- **Quick sort:** partition around a pivot (it lands in its final place), sort both sides, nothing to combine. Work in the divide; correct by strong induction.
- **Lomuto:** pivot `a[hi]`; invariant `a[lo:i] < x ≤ a[i:j]`; `m − 1` comparisons; recurse on `lo..p−1` and `p+1..hi`. Not stable.
- **Running time** depends on the splits: median pivots `Θ(n log n)`, any constant ratio `Θ(n log n)`, extreme pivots `Θ(n²)` (sorted input with a fixed end pivot: 499,500 comparisons for `n = 1000`).
- **Random pivot:** expected `2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n` comparisons for **every** input. Proof: `zᵢ`, `zⱼ` are compared iff one is the first pivot among `zᵢ..zⱼ`, probability `2/(j − i + 1)`.
- **Duplicates:** Lomuto is `Θ(n²)` on equal keys whatever the pivot; use a **three-way** partition (expected `O(n log k)` for `k` distinct keys) or Hoare (splits equal keys evenly).
- **Stack:** recurse on the smaller side, loop on the larger: depth `≤ log₂ n`. **Production:** cutoff to insertion sort, median-of-three or random pivots, introsort (heap-sort fallback), pdqsort.
- **Quickselect:** partition, follow only the side holding index `k`. Expected `Θ(n)` (`≤ 8n` by the good-pivot argument; ≈ `3.39n` comparisons for the median), worst `Θ(n²)`, `O(1)` extra space. The `k`-th largest is index `n − k`.
- **Median of medians** [Advanced]: groups of 5 give a pivot with `≥ 3n/10 − 6` items on each side; `T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n) = O(n)` worst case.

### Templates

#### Lomuto partition (random pivot)

```python
def partition(a, lo, hi):
    r = random.randint(lo, hi)
    a[r], a[hi] = a[hi], a[r]
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i
```

#### Quick sort, smaller side first

```python
def quick_sort(a):
    def sort(lo, hi):
        while lo < hi:
            p = partition(a, lo, hi)
            if p - lo < hi - p:
                sort(lo, p - 1); lo = p + 1
            else:
                sort(p + 1, hi); hi = p - 1
    sort(0, len(a) - 1)
    return a
```

#### Quickselect (three-way)

```python
def quickselect(a, k):
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]; lt += 1; i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]; gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1
        elif k > gt:
            lo = gt + 1
        else:
            return pivot
```

## Practice problems

### Partition around a pivot, keeping the order

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/quick-sort/#pr-quick-sort-pivot-partition

Given `nums` and a value `pivot`, return a list in which every item smaller than `pivot` comes first, then every item equal to it, then every item larger. Within the smaller group and within the larger group, items must keep their **original relative order**.

#### Examples

```text
nums = [9, 12, 5, 10, 14, 3, 10], pivot = 10
=> [9, 5, 3, 10, 10, 12, 14]

nums = [-3, 4, 3, 2], pivot = 2
=> [-3, 2, 4, 3]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `pivot` occurs in `nums` (but the solution should not depend on it).

#### Hints

1. Would Lomuto's partition keep the original order? Try it on the first example.
2. It does not: swaps jump items over each other. An in-place partition is not stable.
3. Use extra space: collect the three groups in one pass each (or one pass with three lists) and concatenate.

#### Brute force

Sort by the group number `0`, `1` or `2`. Python's sort is stable, so the order inside each group is kept.

```python
def pivot_array(nums, pivot):
    return sorted(nums, key=lambda x: (x > pivot) - (x < pivot))
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Three list comprehensions, one per group, in input order.

```python
def pivot_array(nums, pivot):
    smaller = [x for x in nums if x < pivot]
    equal = [x for x in nums if x == pivot]
    larger = [x for x in nums if x > pivot]
    return smaller + equal + larger
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

Every item satisfies exactly one of `x < pivot`, `x = pivot`, `x > pivot`, so each item lands in exactly one group and the output is a permutation of the input. A comprehension visits `nums` from left to right, so each group lists its items in their original order. The concatenation puts the groups in the required order. This is the "three lists" partition of median of medians; the in-place partitions of this chapter trade this stability for `O(1)` extra space.

### Kth largest element, in expected linear time

- Level: easy
- Patterns: Top-K with a heap
- On the page: https://sanoy24.github.io/dsa-academy-site/quick-sort/#pr-quick-sort-kth-largest

Return the `k`-th largest item of `nums` (1-based `k`, counting duplicates: in `[3, 3, 2]` the 2nd largest is 3). [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) solved this with a size-`k` heap in `O(n log k)`; solve it in expected `O(n)`.

#### Examples

```text
nums = [3, 2, 1, 5, 6, 4], k = 2
=> 5

nums = [3, 2, 3, 1, 2, 4, 5, 5, 6], k = 4
=> 4
```

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`
- `−10⁴ ≤ nums[i] ≤ 10⁴`

#### Hints

1. Which index of the sorted list holds the `k`-th largest?
2. Index `n − k`. Now you need the item of sorted rank `n − k` without sorting.
3. Quickselect: partition with a random pivot and continue only in the side that contains index `n − k`. Use a three-way partition, because the values repeat a lot (only 20,001 possible values).

#### Brute force

Sort and index.

```python
def find_kth_largest(nums, k):
    return sorted(nums)[len(nums) - k]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Quickselect for index `n − k` with random pivots and a three-way partition (listing 5).

```python
import random

def find_kth_largest(nums, k):
    a = nums[:]                        # do not reorder the caller's list
    target = len(a) - k                # sorted index of the k-th largest
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if target < lt:
            hi = lt - 1
        elif target > gt:
            lo = gt + 1
        else:
            return pivot
```

Time: expected `O(n)`, worst `O(n²)`. Space: `O(n)` for the copy (`O(1)` if reordering the input is allowed).

#### Why it works

Exactly `k − 1` items are larger than or tied after the `k`-th largest in sorted order, so it sits at index `n − k`. The loop keeps the invariant of listing 5: the item of sorted rank `target` is in `a[lo..hi]`, with everything before `lo` no larger and everything after `hi` no smaller. After a three-way partition, the copies of the pivot occupy exactly their sorted indices `lt..gt`, so if `target` is among them the answer is the pivot; otherwise the answer is in the side containing `target`. Expected linear time follows from the phase argument: a pivot from the middle half arrives every two iterations in expectation and cuts the range to at most `3/4`. With many duplicates, the three-way split finishes a whole block of equal values at once, which a two-way Lomuto partition would not.

### K closest points to the origin

- Level: medium
- Patterns: Top-K with a heap
- On the page: https://sanoy24.github.io/dsa-academy-site/quick-sort/#pr-quick-sort-k-closest

Given a list of points `[x, y]` and `k`, return the `k` points closest to the origin by Euclidean distance, in any order. The answer is guaranteed to be unique (no tie at the boundary). Aim for expected `O(n)`.

#### Examples

```text
points = [[1, 3], [-2, 2]], k = 1
=> [[-2, 2]]

points = [[3, 3], [5, -1], [-2, 4]], k = 2
=> [[3, 3], [-2, 4]] (any order)
```

- Squared distances 10 and 8.

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁴`
- `−10⁴ ≤ x, y ≤ 10⁴`

#### Hints

1. Compare squared distances `x² + y²`: the square root is monotone, so it does not change the order, and integers avoid rounding.
2. After a partition at index `p`, the `p` items to the left are the `p` closest. If `p = k` you are done.
3. Quickselect on the key, keeping the prefix: when the loop stops, `a[:k]` holds the answer, unordered.

#### Brute force

Sort by squared distance and take the first `k`.

```python
def k_closest(points, k):
    return sorted(points, key=lambda p: p[0] * p[0] + p[1] * p[1])[:k]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Quickselect on the key `x² + y²` (three-way partition of index ranges), then return the first `k` items.

```python
import random

def k_closest(points, k):
    a = [(p[0] * p[0] + p[1] * p[1], p) for p in points]
    lo, hi = 0, len(a) - 1
    while lo < hi:
        pivot = a[random.randint(lo, hi)][0]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i][0] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i][0] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k <= lt:                    # the k closest are inside a[lo:lt]
            hi = lt - 1
        elif k > gt + 1:               # a[:gt+1] is part of the answer
            lo = gt + 1
        else:                          # the boundary falls in the equal block
            break
    return [p for _, p in a[:k]]
```

Time: expected `O(n)`. Space: `O(n)` for the keyed copy.

#### Why it works

We need the **set** of items with the `k` smallest keys, which is everything before index `k` once the item of rank `k − 1` is in place with smaller-or-equal keys to its left. **Invariant:** everything before `lo` has a key `≤` every key in `a[lo..hi]`, everything after `hi` has a key `≥` them, and the boundary index `k` lies in `[lo, hi + 1]`. After partitioning `a[lo..hi]` into `< | == | >`: if `k ≤ lt` the boundary is inside the smaller part; if `k > gt + 1` the whole prefix through `gt` belongs to the answer and the boundary is in the larger part; otherwise the boundary falls in or at the edge of the equal block, so `a[:k]` consists of everything smaller plus some equal keys (with a unique answer, there is no tie across the boundary). The loop also stops when `lo == hi`, a range of one item, which is then the rank-(`k − 1`) item. The expected cost is quickselect's, `O(n)`; the order of the output is arbitrary, which the problem allows.

### Wiggle sort II: strict zig-zag via the median

- Level: hard
- Patterns: Top-K with a heap, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/quick-sort/#pr-quick-sort-wiggle-sort-ii

Reorder `nums` in place so that `nums[0] < nums[1] > nums[2] < nums[3] > …` (strict). A valid answer is guaranteed to exist; return `nums`. Any valid arrangement is accepted: the tests check it with `is_wiggle` and that the items are unchanged. Aim for expected `O(n)` time. (Chapter 30 solved the non-strict version with adjacent swaps; strictness makes that approach fail on duplicates.)

#### Examples

```text
nums = [1, 5, 1, 1, 6, 4]
=> [1, 6, 1, 5, 1, 4] (one valid answer)

nums = [1, 3, 2, 2, 3, 1]
=> [2, 3, 1, 3, 1, 2] (one valid answer)
```

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `0 ≤ nums[i] ≤ 5000`
- A valid answer exists.

#### Hints

1. Put the smaller half of the values on the even indices and the larger half on the odd indices. Then every even item is at most its neighbours. When can it fail to be **strictly** smaller?
2. Only when an even slot and a neighbouring odd slot both hold the median value `m`. Place the copies of `m` as far apart as possible: fill the smaller half **in reverse** (largest first) and the larger half in reverse too.
3. You do not need the halves sorted, only split at the median: find `m` with quickselect, then partition into `< m`, `== m`, `> m`.

#### Brute force

Sort, split at `h = ⌈n/2⌉`, and write the two halves into the even and odd slots, each in reverse.

```python
def wiggle_sort(nums):
    s = sorted(nums)
    h = (len(s) + 1) // 2
    nums[::2] = s[:h][::-1]            # smaller half, largest first
    nums[1::2] = s[h:][::-1]           # larger half, largest first
    return nums

def is_wiggle(a):                      # checker used by the tests
    return all((a[i] < a[i + 1]) if i % 2 == 0 else (a[i] > a[i + 1])
               for i in range(len(a) - 1))
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Replace the sort by quickselect for the median `m` and a three-way partition around it. The reversed-halves placement only needs "every small-half item `≤ m ≤` every large-half item".

```python
import random

def three_way(a, pivot):
    lt, i, gt = 0, 0, len(a) - 1
    while i <= gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            a[i], a[gt] = a[gt], a[i]
            gt -= 1
        else:
            i += 1

def select(a, k):                      # quickselect: the item at sorted index k
    a = a[:]
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1
        elif k > gt:
            lo = gt + 1
        else:
            return pivot

def wiggle_sort(nums):
    n = len(nums)
    h = (n + 1) // 2
    m = select(nums, h - 1)            # small half = sorted indices 0..h-1
    s = nums[:]
    three_way(s, m)                    # s = [< m | == m | > m]
    nums[::2] = s[:h][::-1]
    nums[1::2] = s[h:][::-1]
    return nums

def is_wiggle(a):
    return all((a[i] < a[i + 1]) if i % 2 == 0 else (a[i] > a[i + 1])
               for i in range(len(a) - 1))
```

Time: expected `O(n)`. Space: `O(n)` (an `O(1)`-space version maps indices "virtually"; it is the same idea).

#### Why it works

Let `S` be the first `h = ⌈n/2⌉` items of the partitioned list and `L` the rest. Every item of `S` is `≤ m ≤` every item of `L` (`m` is the item at sorted index `h − 1`, so the partition puts exactly the right items in `S`, up to which copies of `m` go where). Even slots get `S` reversed and odd slots get `L` reversed, so each adjacent pair compares an `S` item with an `L` item and the required inequality holds non-strictly. It fails only if both items equal `m`.

**Copies of `m` never meet.** Reversed, `S` starts with its `a` copies of `m` (they were at its end) and `L` ends with its `b` copies (they were at its start). The even slot `2i` holds `S`'s item `i`, the odd slot `2i + 1` holds `L`'s item `i`. An `m`–`m` neighbour needs some index `i < a` with `i ≥ |L| − b` (slots `2i, 2i + 1`) or `i + 1 < a` with `i ≥ |L| − b` (slots `2i + 1, 2i + 2`); either needs `b ≥ 1` and `a + b ≥ |L| + 1`. In a valid wiggle no two equal items are adjacent, so `m` occurs at most `⌈n/2⌉` times. If `n` is even, `a + b ≤ n/2 = |L|`: no conflict. If `n` is odd and `a + b = ⌈n/2⌉ = |L| + 1`, the copies of `m` must fill every even slot of the valid answer, so no item is smaller than `m`, `S` consists of copies of `m` only (`a = h`) and `b = 0`: again no conflict. ∎

### Nuts and bolts

- Level: interview
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/quick-sort/#pr-quick-sort-nuts-and-bolts

There are `n` nuts and `n` bolts of `n` distinct sizes; each nut fits exactly one bolt. You **cannot** compare two nuts or two bolts with each other, only a nut with a bolt: `fits(nut, bolt)` returns −1 if the nut is too small, 0 if it fits, 1 if it is too large. Return the list of matching `(nut, bolt)` pairs, ordered from the smallest size to the largest, using expected `O(n log n)` calls to `fits`.

#### Examples

```text
nuts = [3, 1, 2], bolts = [2, 3, 1]
=> [(1, 1), (2, 2), (3, 3)]
```

- In the tests, sizes are numbers and `fits` compares them; the solution must only call `fits`.

#### Constraints

- `0 ≤ n ≤ 10⁴`
- Sizes are distinct; each nut has exactly one matching bolt.

#### Hints

1. Trying every bolt for every nut is `O(n²)`. Where have you seen "use one item to split the others in two"?
2. Pick a random nut. With it, partition the bolts into too small, fitting, too large.
3. The fitting bolt now partitions the **nuts** the same way. The small nuts match the small bolts, and the large nuts the large bolts: two independent smaller problems.

#### Brute force

For each nut, try the remaining bolts until one fits. Then order the pairs with a comparator that compares the nut of one pair with the bolt of the other, which the rules allow.

```python
from functools import cmp_to_key

def match(nuts, bolts, fits):
    pairs, left = [], list(bolts)
    for nut in nuts:                   # O(n^2) fits calls
        for i, bolt in enumerate(left):
            if fits(nut, bolt) == 0:
                pairs.append((nut, bolt))
                left.pop(i)
                break
    order = cmp_to_key(lambda p, q: fits(p[0], q[1]))   # nut vs bolt only
    return sorted(pairs, key=order)
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Quick sort on both lists at once: a random nut partitions the bolts, its matching bolt partitions the nuts, recurse on the small and large sides.

```python
import random

def match(nuts, bolts, fits):
    out = []
    def solve(ns, bs):
        if not ns:
            return
        nut = random.choice(ns)
        small_b = [b for b in bs if fits(nut, b) > 0]      # bolt smaller than nut
        large_b = [b for b in bs if fits(nut, b) < 0]
        bolt = next(b for b in bs if fits(nut, b) == 0)
        small_n = [x for x in ns if fits(x, bolt) < 0]     # nut smaller than bolt
        large_n = [x for x in ns if fits(x, bolt) > 0]
        solve(small_n, small_b)
        out.append((nut, bolt))
        solve(large_n, large_b)
    solve(list(nuts), list(bolts))
    return out
```

Time: expected `O(n log n)` calls to `fits`. Space: `O(n)` lists, expected `O(log n)` depth.

#### Why it works

**Correctness** by strong induction on `n`. The chosen nut has size `s`. A bolt is too small for it exactly when its size is `< s`, so `small_b` holds the bolts of size `< s` and `large_b` those `> s`; exactly one bolt fits. That bolt also has size `s`, so it splits the nuts into sizes `< s` (`small_n`) and `> s` (`large_n`). The sizes are distinct and matched one to one, so `small_n` and `small_b` contain the same set of sizes, and likewise for the large side: both are valid smaller instances. Solving the small side, then the pair of size `s`, then the large side lists the pairs in increasing order of size.

**Cost.** Each call does at most about `5m` `fits` calls on `m` pairs (three scans of the bolts, two of the nuts), and the chosen nut is a uniform random pivot, so the recursion tree has the shape of randomized quick sort: expected `O(n log n)` calls. The problem is a classic because no nut-versus-nut comparison is available, so you cannot sort one list first; quick sort works because a pivot of one kind partitions the other kind. A deterministic `O(n log n)` algorithm exists but is far more complicated (Komlós, Ma and Szemerédi, 1998).

Next chapter: [Heap Sort](https://sanoy24.github.io/dsa-academy-site/heap-sort/index.md)
