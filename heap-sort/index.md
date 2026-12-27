---
title: "Heap Sort"
description: "In-place O(n log n) sorting with a heap: the algorithm, its invariant, bottom-up heap sort, and why quick sort is often faster. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/heap-sort/
chapter: 34
part: "Core Algorithms & Patterns"
label: Advanced/Optional
prerequisites: ["heaps","sorting-fundamentals"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Heap Sort

In-place O(n log n) using a heap.

Chapter 34 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain heap sort as selection sort with a better data structure, and sort with `heapq` in `O(n log n)` when extra memory is allowed.
- Implement **in-place** heap sort with a max-heap and a sorted suffix, and prove it correct with a loop invariant.
- Bound its work exactly: `Θ(n)` to build, at most `2⌊log₂ m⌋` comparisons per extraction, `Θ(n log n)` in the worst case and, for distinct keys, in the best case too; `O(1)` extra space; not stable, not adaptive.
- Implement Floyd's **bottom-up** sift-down and explain why it cuts the comparisons from about `2n log₂ n` to about `n log₂ n`. [Advanced]
- Explain why heap sort is slower than quick sort in practice despite its guarantee (cache behaviour, measured), and where it is used anyway: introsort, partial sorting, memory-tight and real-time systems.

**Builds on:**

- [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md): You need the array layout of a complete binary tree (children `2i + 1`, `2i + 2`, parent `(i − 1) // 2`), sift-down, and bottom-up heapify in `O(n)` (node heights sum to less than `n`). Chapter 26 used min-heaps; this chapter flips every comparison to get a **max**-heap.
- [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md): You need the vocabulary in place / stable / adaptive and the `⌈log₂ n!⌉` comparison lower bound (8,530 for `n = 1000`). Selection sort from [Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md) and quick sort from [Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md) are the comparisons.

## Introduction

Selection sort ([Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md)) is the simplest idea in sorting: find the largest item, put it last, repeat with the rest. It is slow only because "find the largest" scans everything that is left, `Θ(n)` per step and `Θ(n²)` in total. A max-heap answers "what is the largest?" in `O(1)` and removes it in `O(log n)`. Selection sort with a heap is **heap sort** (J. W. J. Williams, 1964; Robert Floyd improved it the same year): `O(n log n)` in the worst case.

The surprising part is that it needs no extra array at all. The heap lives in the front of the array and shrinks by one with every extraction; the freed slot at its end is exactly where the extracted maximum belongs. So heap sort is the one classic algorithm that is both `O(n log n)` in the worst case and in place with `O(1)` extra memory. It is rarely the fastest, as this chapter measures, but it is the safety net inside the sorts that are.

**Predict:** A max-heap is stored in `a[0..9]` (10 items). Heap sort swaps `a[0]` with `a[9]`. Which item is now at index 9, and why can it stay there forever?

**Answer:** the maximum. **The largest item.** The root of a max-heap is its maximum, so after the swap `a[9]` holds the largest of all 10 items, which is exactly where it belongs in ascending order. The heap shrinks to `a[0..8]`, and the item that was moved to the root is sifted down to repair it.

## Selection sort with a heap

With extra memory allowed, sorting with a heap takes three lines in Python (listing 1): `heapq.heapify` the items in `O(n)`, then pop the minimum `n` times, `O(log n)` each. The output comes out in ascending order: `O(n log n)` time, `O(n)` extra space for the output list. This is how [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) sorted, and it is already a correct and efficient sort.

**Doing it in place.** Use a **max**-heap (every parent `≥` its children, so the maximum is at index 0) in the prefix `a[0:end]`. Swap the maximum `a[0]` with `a[end − 1]`, the last item of the heap: the maximum is now in its final sorted position, just before the already sorted suffix. Shrink the heap by one and sift the new root down to restore the heap property. Repeat until the heap has one item (listing 2).

```text
array: [5, 4, 3, 1, 10]
end -> index 4
highlighted indexes: 4
```

Heap sort of `[4, 10, 3, 5, 1]` after one extraction: `a[0:4]` = `5 4 3 1` is a max-heap, and the suffix `a[4:]` = `10` holds the largest item in its final place. Each step moves the boundary `end` one slot to the left.

```text
tree, children indented under their parent:
10 *
  5
    4
    1
  3
* = highlighted
```

The same array right after the build phase, `[10, 5, 3, 4, 1]`, drawn as a tree: every parent is at least its children, so the maximum 10 is at the root, index 0.

## The algorithm and its invariant

1. **Build phase:** turn the whole array into a max-heap with bottom-up heapify: sift down every internal node, from index `⌊n/2⌋ − 1` down to 0. `Θ(n)` ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) proved it: node heights sum to `n − popcount(n) < n`).
2. **Sort phase:** for `end` from `n − 1` down to 1: swap `a[0]` and `a[end]`, then sift down `a[0]` within the heap `a[0:end]`.

> **Invariant and proof**
>
> **Invariant** (at the start of each iteration with boundary `end`, where the heap is `a[0..end]`): (1) `a[0..end]` is a max-heap; (2) `a[end + 1..n − 1]` holds the `n − 1 − end` largest items in ascending order; (3) every item of the heap is `≤` every item of the suffix. **Initialization** (`end = n − 1`): the build phase made the whole array a heap and the suffix is empty. **Maintenance:** by (1) `a[0]` is the maximum of the heap, and by (3) it is `≤` every suffix item. Swapping it into position `end` therefore extends the sorted suffix by one item that is no larger than the rest of the suffix and no smaller than anything still in the heap: (2) and (3) hold for `end − 1`. The swap moved one item into the root; both subtrees of the root are still heaps, and sift-down on such a tree restores the heap property for `a[0..end − 1]` (chapter 26), so (1) holds. **Termination** at `end = 0`: the suffix `a[1..]` holds the `n − 1` largest items sorted, and `a[0]` is no larger than any of them. The array is sorted. ∎

Sift-down must respect the **boundary**: children at indices `≥` `end` belong to the sorted suffix and must be treated as absent. Forgetting the boundary (sifting within the whole array) pulls a sorted maximum back into the heap, and the output is wrong.

## Exact cost, stability and adaptivity

- **Comparisons per sift-down:** at each level, one comparison picks the larger child and one compares it with the sinking item: at most `2h` on a heap of height `h = ⌊log₂ m⌋` for `m` items.
- **Worst case:** the build phase makes at most `2(n − popcount(n)) < 2n` comparisons, the sort phase at most `Σ_(m=1..n−1) 2⌊log₂ m⌋ ≈ 2n log₂ n`. For `n = 1000`: at most `1,988 + 15,956 = 17,944`.
- **Measured** for `n = 1000` random: **16,849** comparisons on average (30 inputs, range 16,806 to 16,911), 94% of the bound, because the item moved to the root comes from the bottom of the heap and is usually small, so it sinks almost all the way. Sorted input 17,583, reversed 15,965: heap sort is **not adaptive**. The lower bound is 8,530 and merge sort makes 8,732: heap sort makes about twice the minimum.
- **Best case:** with all keys equal, every sift-down stops after two comparisons (no child is larger), so the whole sort is `Θ(n)`: 2,994 comparisons for 1,000 equal items. With **distinct** keys, even the best input needs `Θ(n log n)` (Schaffer and Sedgewick, 1993), which the lower bound would not require on its own.
- **Space:** `O(1)` extra: sift-down is a loop, and the heap and the output share the array.
- **Not stable:** the first swap jumps the root over the whole heap. `[(2, 'a'), (2, 'b')]` (sorted by the number) becomes `[(2, 'b'), (2, 'a')]`: the build phase leaves it unchanged (the root is not smaller than its child), and the first extraction swaps the two. Stability cannot be bought cheaply: making keys unique with `(key, index)` pairs costs `O(n)` extra memory, the thing heap sort was meant to avoid.

Heap sort is the only one with both a worst-case guarantee and `O(1)` extra space. It pays with the most comparisons and the worst memory access pattern.

|  | merge sort | quick sort (random pivot) | heap sort |
| --- | --- | --- | --- |
| worst-case time | `Θ(n log n)` | `Θ(n²)` | `Θ(n log n)` |
| comparisons, `n = 1000` random | 8,732 | ≈ 11,000 | 16,849 (bottom-up: 10,536) |
| extra space | `Θ(n)` | `O(log n)` | `O(1)` |
| stable / adaptive | yes / no (Timsort: yes) | no / no | no / no |
| memory access | sequential | sequential | jumps `i → 2i + 1` |

## Bottom-up heap sort: half the comparisons

*Advanced/Optional*

The standard sift-down spends two comparisons per level, and the second one ("is the sinking item smaller than the larger child?") almost always answers yes, because the item came from the bottom of the heap. **Bottom-up** sift-down (Floyd; analysed by Wegener, 1993) skips that question on the way down (listing 3):

1. **Descend** from the root to a leaf, always to the larger child, moving each larger child up one level. One comparison per level: about `log₂ m`.
2. **Climb** from that leaf back up until the parent is not smaller than the sinking item `x`, moving items back down, then place `x`. Since `x` is usually small, the climb is short: a constant number of comparisons on average.

**Measured:** 10,536 comparisons on average for `n = 1000` random items (1.06 `n log₂ n`) and 1.04 `n log₂ n` for `10⁵`, against 1.69 and 1.82 for the standard version. In CPython it is also faster: 0.18 s against 0.25 s for `10⁵` random floats, because each comparison is an interpreted method call. The worst case is `1.5 n log₂ n + O(n)` comparisons. One trade-off: it always descends to a leaf, so all-equal input costs `Θ(n log n)` (9,966 comparisons for 1,000 equal items) instead of `Θ(n)`.

## Why heap sort loses in practice, and where it wins

**Cache behaviour.** Quick sort and merge sort scan memory sequentially, so each cache line fetched from main memory serves many consecutive items. A sift-down jumps from index `i` to `2i + 1`: once the heap is larger than the cache, every level of every sift-down touches a different cache line. The algorithm is the same at every size; the hardware is not. **Measured** in Node.js (JIT-compiled, typed arrays of random floats, best of three):

**Theory against practice.** Both are `Θ(n log n)` here, yet the gap grows with `n`: at `10⁷` items (80 MB) the heap no longer fits in any cache and heap sort is 3.4 times slower. In CPython the interpreter hides this: heap sort 0.25 s, quick sort 0.15 s, `list.sort` 0.011 s for `10⁵` items.

| `n` | heap sort | quick sort (Hoare, cutoff 16) | heap / quick |
| --- | --- | --- | --- |
| `10⁵` | 11 ms | 7.4 ms | 1.5 |
| `10⁶` | 153 ms | 88 ms | 1.7 |
| `10⁷` | 3,830 ms | 1,113 ms | 3.4 |

- **Introsort** (C++ `std::sort`, .NET `Array.Sort`): quick sort that switches a range to heap sort when the recursion gets too deep. Quick sort's speed on normal inputs, heap sort's `O(n log n)` guarantee on adversarial ones, and still `O(log n)` extra space (listing 5).
- **Partial sorting:** the `k` largest items in sorted order cost `O(n + k log n)`: build the heap and stop after `k` extractions (listing 6). C++ `std::partial_sort` uses a heap.
- **Memory-tight and real-time code:** the Linux kernel's generic `sort()` is a heap sort, because kernel code must not allocate an `O(n)` buffer or risk a deep stack, and a guaranteed bound matters more than the average.
- **Priority queues in general:** the build-then-extract structure is the same one used by schedulers, event simulation and Dijkstra's algorithm ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)).

## Introsort: quick sort with a heap-sort safety net

*Advanced/Optional*

Introsort (Musser, 1997) runs quick sort with a **depth budget** of about `2⌊log₂ n⌋`. Each partition spends one unit of the budget for the ranges it creates. When a range would be partitioned with the budget at zero, it is heap-sorted instead. Ranges below a small cutoff (16 items) are left for insertion sort.

> **Why the worst case is O(n log n)**
>
> **Quick sort part:** the ranges at any one depth are disjoint, so each depth costs `O(n)` partition work in total, and there are at most `2⌊log₂ n⌋` depths: `O(n log n)`. **Heap sort part:** the ranges handed to heap sort are disjoint, with sizes `m₁, m₂, …` summing to at most `n`, so their total cost is `Σ O(mᵢ log mᵢ) ≤ O(n log n)`. **Insertion sort part:** each range has at most 16 items, so at most `16^2 / 2` steps per range and `O(16n)` in total. Everything is `O(n log n)`, against any input, including the inputs that make a fixed-pivot quick sort quadratic. ∎

On random input the budget is rarely exhausted, so introsort runs at quick sort's speed and heap sort only takes over when partitioning goes badly. **Measured:** listing 5 (median-of-three pivots) never fell back on `10⁵` or `10⁶` random items; the first-item-pivot version of practice problem 4 fell back 3 times on `10⁵` random items, on 109 items in total.

## See it

*Interactive figure on the page: Heap sort on the array itself: the build phase, then repeated removal of the maximum. Green cells are final.*

```text
tree, children indented under their parent:
10 *
  5
    4
    1
  3
* = highlighted
```

The max-heap built from `[4, 10, 3, 5, 1]`: array `[10, 5, 3, 4, 1]`, maximum at the root.

```text
array: [5, 4, 3, 1, 10]
end -> index 4
highlighted indexes: 4
```

After the first extraction: heap `a[0:4]`, sorted suffix `a[4:]`. The boundary moves left by one per extraction.

```text
tree, children indented under their parent:
5 *
  4 *
    1 *
    (empty)
  3
* = highlighted
```

The repaired heap of size 4: the root 1 (moved from the end) sank along the larger children 5 and then 4. Highlighted: the root-to-leaf path that sift-down walked.

## The code

### Listing 1: Heap sort with heapq (not in place)

```python
import heapq

def heap_sort_copy(items):
    """A new ascending list. O(n log n) time, O(n) extra space."""
    h = list(items)                    # copy, so the caller's list is untouched
    heapq.heapify(h)                   # O(n): min-heap
    return [heapq.heappop(h) for _ in range(len(h))]   # n pops, O(log n) each

print(heap_sort_copy([4, 10, 3, 5, 1]))   # [1, 3, 4, 5, 10]
```

- Lines 5–6: Bottom-up heapify in linear time (chapter 26).
- Line 7: Each pop removes the current minimum, so the minima come out in ascending order. `len(h)` is evaluated once, before the pops shrink the heap.

### Listing 2: In-place heap sort with a max-heap

```python
def sift_down(a, i, end):
    """Sink a[i] within the max-heap a[0:end] (indices >= end are not in the heap)."""
    while True:
        child = 2 * i + 1
        if child >= end:
            return                     # i is a leaf
        if child + 1 < end and a[child + 1] > a[child]:
            child += 1                 # the larger child
        if not a[child] > a[i]:
            return                     # heap property holds at i
        a[i], a[child] = a[child], a[i]
        i = child

def heap_sort(a):
    """Sort a in place. Theta(n log n) worst case, O(1) extra space, not stable."""
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   # build phase: O(n)
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):       # sort phase: n - 1 extractions
        a[0], a[end] = a[end], a[0]       # the maximum goes to its final place
        sift_down(a, 0, end)              # repair the heap a[0:end]
    return a

print(heap_sort([4, 10, 3, 5, 1]))        # [1, 3, 4, 5, 10]
print(heap_sort([2, 2, 1, 3, 1]))         # [1, 1, 2, 2, 3]
```

- Lines 1–6: The heap is `a[0:end]`. A node whose left child index is at least `end` has no children inside the heap: the sorted suffix is invisible to sift-down.
- Lines 7–8: One comparison picks the larger of the two children (the right child exists only if `child + 1 < end`).
- Lines 9–12: One comparison with the sinking item. If the larger child is not larger, the heap property holds and we stop; otherwise swap and continue one level down. At most `2⌊log₂ end⌋` comparisons.
- Lines 17–18: Bottom-up heapify: indices `⌊n/2⌋ − 1` down to 0 are exactly the nodes with children. `Θ(n)` in total.
- Lines 19–21: The invariant: `a[0:end + 1]` is a max-heap and `a[end + 1:]` holds the largest items sorted. Swapping the root into slot `end` and repairing the smaller heap moves the boundary one step left.

### Listing 3: Bottom-up heap sort (Floyd's sift-down, Advanced)

```python
def sift_down_bottom_up(a, end):
    """Replace the root of the max-heap a[0:end] correctly, with about
    log2(end) comparisons on the way down plus a short climb."""
    x = a[0]
    j = 0
    while 2 * j + 2 < end:             # descend: both children exist
        c = 2 * j + 1
        if a[c + 1] > a[c]:
            c += 1
        a[j] = a[c]                    # move the larger child up
        j = c
    if 2 * j + 1 < end:                # a lone left child at the bottom
        a[j] = a[2 * j + 1]
        j = 2 * j + 1
    while j > 0:                       # climb: put x back on the path
        p = (j - 1) // 2
        if not x > a[p]:
            break
        a[j] = a[p]                    # move the path item back down
        j = p
    a[j] = x

def heap_sort_bottom_up(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   # ordinary build phase
        k = i
        while 2 * k + 1 < n:
            c = 2 * k + 1
            if c + 1 < n and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[k]:
                break
            a[k], a[c] = a[c], a[k]
            k = c
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down_bottom_up(a, end)
    return a

print(heap_sort_bottom_up([4, 10, 3, 5, 1, 9, 2]))   # [1, 2, 3, 4, 5, 9, 10]
```

- Lines 4–11: Remember the root item `x` and leave a "hole" at the root. Walk down, always to the larger child, moving it up into the hole: one comparison per level, and no comparison with `x` at all.
- Lines 12–14: The last level may have only a left child; it moves up without a comparison.
- Lines 15–20: The hole is now at a leaf. The items along the path are in decreasing order from the root, so `x` belongs somewhere on it: climb while `x` is larger than the parent, moving each such parent back down. Because `x` came from the bottom of the heap, this usually stops after one or two steps.
- Line 21: Drop `x` into the hole. The result is the same heap the standard sift-down would produce on distinct keys, with about half the comparisons.
- Lines 25–33: The build phase is the ordinary one: there most sift-downs are short, so the bottom-up trick gains little.

### Listing 4: Counting comparisons: standard against bottom-up

```python
import random

class Key:
    """A number that counts how often it is compared."""
    count = 0
    __slots__ = ('v',)
    def __init__(self, v):
        self.v = v
    def __lt__(self, other):
        Key.count += 1
        return self.v < other.v
    def __gt__(self, other):
        Key.count += 1
        return self.v > other.v

def comparisons(sort_fn, values):
    """Comparisons sort_fn makes on values (checks the result too)."""
    keys = [Key(v) for v in values]
    Key.count = 0
    sort_fn(keys)
    assert [k.v for k in keys] == sorted(values), 'not sorted'
    return Key.count

def random_values(n, seed):
    rng = random.Random(seed)
    return [rng.random() for _ in range(n)]

def sift_down(a, i, end):
    while 2 * i + 1 < end:
        c = 2 * i + 1
        if c + 1 < end and a[c + 1] > a[c]:
            c += 1
        if not a[c] > a[i]:
            return
        a[i], a[c] = a[c], a[i]
        i = c

def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(a, 0, end)

def heap_sort_bottom_up(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        x, a[end] = a[end], a[0]       # the old root goes to its final place
        j = 0
        while 2 * j + 2 < end:
            c = 2 * j + 1
            if a[c + 1] > a[c]:
                c += 1
            a[j] = a[c]
            j = c
        if 2 * j + 1 < end:
            a[j] = a[2 * j + 1]
            j = 2 * j + 1
        while j > 0 and x > a[(j - 1) // 2]:
            a[j] = a[(j - 1) // 2]
            j = (j - 1) // 2
        a[j] = x

values = random_values(1000, seed=5)
print(comparisons(heap_sort, values), comparisons(heap_sort_bottom_up, values))   # 16818 10489
print(comparisons(heap_sort, [1] * 1000), comparisons(heap_sort_bottom_up, [1] * 1000))   # 2994 9966
```

- Lines 3–14: `Key` wraps a number and counts every `<` and `>`; Python calls these methods for each comparison the sort makes.
- Lines 16–22: `comparisons` sorts wrapped keys, checks the result and returns the count.
- Lines 50–65: Bottom-up extraction, written inline: the old root goes to `a[end]` and the former last item `x` is placed by "descend to a leaf, then climb".
- Lines 67–69: On random input the bottom-up version needs about 37% fewer comparisons (16,818 against 10,489 for these values). On equal keys the standard version wins: it stops at once, while bottom-up still descends every time (about 3,000 against 10,000).

### Listing 5: Introsort: quick sort, heap sort fallback, insertion sort (Advanced)

```python
def insertion_sort(a, lo, hi):          # sorts a[lo..hi] inclusive
    for i in range(lo + 1, hi + 1):
        x, j = a[i], i - 1
        while j >= lo and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x

def heap_sort_range(a, lo, hi):         # heap sort of a[lo..hi], offset by lo
    n = hi - lo + 1
    def sift(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[lo + c + 1] > a[lo + c]:
                c += 1
            if not a[lo + c] > a[lo + i]:
                return
            a[lo + i], a[lo + c] = a[lo + c], a[lo + i]
            i = c
    for i in range(n // 2 - 1, -1, -1):
        sift(i, n)
    for end in range(n - 1, 0, -1):
        a[lo], a[lo + end] = a[lo + end], a[lo]
        sift(0, end)

def median_of_three(a, lo, hi):
    mid = (lo + hi) // 2
    return sorted([a[lo], a[mid], a[hi]])[1]

def intro_sort(a):
    """Sort a in place. O(n log n) worst case, O(log n) extra space."""
    def sort(lo, hi, budget):
        while hi - lo + 1 > 16:
            if budget == 0:
                heap_sort_range(a, lo, hi)     # quick sort is going badly
                return
            budget -= 1
            pivot = median_of_three(a, lo, hi)
            i, j = lo - 1, hi + 1              # Hoare partition (chapter 33)
            while True:
                i += 1
                while a[i] < pivot:
                    i += 1
                j -= 1
                while a[j] > pivot:
                    j -= 1
                if i >= j:
                    break
                a[i], a[j] = a[j], a[i]
            if j - lo < hi - j:                # smaller side first
                sort(lo, j, budget)
                lo = j + 1
            else:
                sort(j + 1, hi, budget)
                hi = j
        insertion_sort(a, lo, hi)
    sort(0, len(a) - 1, 2 * max(len(a), 1).bit_length())
    return a

print(intro_sort([9, 3, 7, 1, 8, 2, 6, 4, 5, 0] * 3)[:12])   # [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]
```

- Lines 1–7: Insertion sort on an inclusive range, for the small ranges at the end ([Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md)).
- Lines 9–24: Listing 2 applied to the slice `a[lo..hi]` without copying it: heap index `i` lives at array index `lo + i`.
- Lines 30–36: The budget starts at about `2 log₂ n` (`bit_length` is `⌊log₂ n⌋ + 1`). Each partition level spends one unit; a range reached with no budget left is heap-sorted, which caps the work at `O(m log m)` for that range.
- Lines 37–53: Median-of-three pivot and the Hoare partition of chapter 33, with the smaller side handled by recursion so the stack stays `O(log n)`.
- Line 54: Ranges of at most 16 items fall out of the loop and are insertion-sorted.

### Listing 6: Partial heap sort: the k largest in order

```python
def top_k_sorted(nums, k):
    """The k largest items in descending order. O(n + k log n) time."""
    a = list(nums)
    n = len(a)
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    for i in range(n // 2 - 1, -1, -1):   # O(n) build
        sift_down(i, n)
    out = []
    for end in range(n - 1, n - 1 - k, -1):   # only k extractions
        out.append(a[0])
        a[0] = a[end]
        sift_down(0, end)
    return out

print(top_k_sorted([4, 10, 3, 5, 1, 9, 2], 3))   # [10, 9, 5]
```

- Lines 14–15: The full build costs `Θ(n)`, whatever `k` is.
- Lines 17–20: Stop after `k` extractions: `O(k log n)`. Total `O(n + k log n)`, which is `O(n)` when `k ≤ n / log n`. `heapq.nlargest` instead keeps a size-`k` min-heap: `O(n log k)`, better when `k` is small and the input is a stream.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| build max-heap | `Θ(n)` | – | `Θ(n)`, `< 2n` comparisons | `O(1)` | Sift-down from each internal node; heights sum to `n − popcount(n)`. Measured 1.85 comparisons per item. |
| one extraction from a heap of `m` | – | – | `≤ 2⌊log₂ m⌋` comparisons | `O(1)` | Two comparisons per level on one root-to-leaf path. |
| heap sort, distinct keys | `Θ(n log n)` | `≈ 2n log₂ n` comparisons | `Θ(n log n)` | `O(1)` | The item moved to the root usually sinks most of the way. Measured 16,849 for `n = 1000` (bound 17,944). |
| heap sort, all keys equal | `Θ(n)` | – | – | `O(1)` | Every sift-down stops at once (no child is larger). Measured 2,994 for `n = 1000`. |
| bottom-up heap sort | – | `≈ n log₂ n + O(n)` | `≤ 1.5 n log₂ n + O(n)` | `O(1)` | One comparison per level on the way down, a short climb. Measured 1.04 `n log₂ n` for `10⁵`. |
| partial heap sort (top `k` in order) | – | – | `O(n + k log n)` | `O(1)` in place | Full build, then only `k` extractions. |
| introsort | – | `Θ(n log n)` (quick sort speed) | `Θ(n log n)` | `O(log n)` | Depth budget `2⌊log₂ n⌋` caps quick sort; heap sort finishes the ranges that exceed it. |

**Theory against practice.** Heap sort has the best guarantees of the three classic `O(n log n)` sorts (worst case and space) and the worst constants: about twice the comparisons of merge sort and a memory access pattern that defeats caches. Measured in Node.js it is 1.5 times slower than quick sort at `10⁵` items and 3.4 times slower at `10⁷`. That is why libraries keep it as a fallback rather than the main sort.

## Worked examples

### Building the max-heap

Turn `[4, 10, 3, 5, 1]` into a max-heap with bottom-up heapify.

**Step 1.** **Internal nodes:** `n = 5`, so indices `⌊5/2⌋ − 1 = 1` down to 0. The leaves 3, 5, 1 (indices 2 to 4) are heaps already.

```text
tree, children indented under their parent:
4
  10
    5
    1
  3
```

**Step 2.** **i = 1** (value 10): children 5 and 1. The larger child 5 is not larger than 10, so nothing moves. Two comparisons.

**Step 3.** **i = 0** (value 4): children 10 and 3; 10 is larger than 4, swap: `[10, 4, 3, 5, 1]`. Continue at index 1: children 5 and 1; 5 is larger than 4, swap: `[10, 5, 3, 4, 1]`. Index 3 is a leaf: stop.

```text
tree, children indented under their parent:
10 *
  5 *
    4 *
    1
  3
* = highlighted
```

**Step 4.** **Result:** `[10, 5, 3, 4, 1]`, every parent at least its children. Six comparisons in total, below the bound `2(n − popcount(n)) = 2(5 − 2) = 6`.

**Takeaway:** Bottom-up heapify sifts down every internal node from the last one to the root. Most nodes are near the bottom, so most sift-downs are short: `O(n)` in total.

### The sort phase, extraction by extraction

Continue from the heap `[10, 5, 3, 4, 1]` and finish heap sort. Show the array after each swap and sift-down.

**Step 1.** **end = 4:** swap 10 and 1: `[1, 5, 3, 4 | 10]`. Sift 1 down in `a[0:4]`: larger child 5, swap; then child 4, swap: `[5, 4, 3, 1 | 10]`.

```text
array: [5, 4, 3, 1, 10]
end -> index 4
highlighted indexes: 4
```

**Step 2.** **end = 3:** swap 5 and 1: `[1, 4, 3 | 5, 10]`. Sift: larger child 4, swap: `[4, 1, 3 | 5, 10]`.

```text
array: [4, 1, 3, 5, 10]
end -> index 3
highlighted indexes: 3, 4
```

**Step 3.** **end = 2:** swap 4 and 3: `[3, 1 | 4, 5, 10]`. Sift: child 1 is not larger than 3, stop.

**Step 4.** **end = 1:** swap 3 and 1: `[1 | 3, 4, 5, 10]`. The heap has one item: done. `[1, 3, 4, 5, 10]`.

```text
array: [1, 3, 4, 5, 10]
highlighted indexes: 0, 1, 2, 3, 4
```

**Takeaway:** Each extraction moves the current maximum into the slot just freed at the end of the heap, so the sorted suffix grows from the right while the heap shrinks.

### Why heap sort is not stable

Sort `[(2, 'a'), (2, 'b'), (1, 'c')]` by the number with heap sort. Are the two 2s still in the order a, b?

**Step 1.** **Build:** the root `(2, a)` has children `(2, b)` and `(1, c)`; no child is larger, so nothing moves.

**Step 2.** **end = 2:** swap the root `(2, a)` with `(1, c)`: `[(1, c), (2, b) | (2, a)]`. Sift: child `(2, b)` is larger than `(1, c)`, swap: `[(2, b), (1, c) | (2, a)]`.

**Step 3.** **end = 1:** swap `(2, b)` with `(1, c)`: `[(1, c), (2, b), (2, a)]`. The equal keys came out as b, a: **reversed**.

**Step 4.** **Why:** the first equal item extracted is the one at the root, and it goes to the **end** of the array, behind the other one. Long-distance swaps are what make heap sort (and quick sort) unstable.

**Takeaway:** Heap sort is not stable. If equal keys must keep their order, use merge sort (or Python's `sorted`), or sort `(key, index)` pairs at the cost of `O(n)` memory.

### Comparisons for 1,000 items, against the bounds

Bound the comparisons of heap sort on `n = 1000` distinct items, and compare with the measured average 16,849 and the lower bound 8,530.

**Step 1.** **Build phase:** each sift-down from a node of height `h` makes at most `2h` comparisons, and node heights sum to `n − popcount(n) = 1000 − 6 = 994`: at most 1,988.

**Step 2.** **Sort phase:** extracting from a heap of `m` items costs at most `2⌊log₂ m⌋`, for `m = 999` down to 1. The sum `Σ 2⌊log₂ m⌋` is 15,956 (about 500 heaps have `⌊log₂ m⌋ = 9`, and so on).

**Step 3.** **Total bound:** 17,944. **Measured:** 16,849 on average, 94% of the bound: the sinking item comes from the bottom and nearly always sinks most of the way down again.

**Step 4.** **Against the others:** lower bound 8,530, merge sort 8,732, random quick sort ≈ 11,000, bottom-up heap sort 10,536. Heap sort's guarantee costs about twice the minimum number of comparisons.

**Takeaway:** Heap sort is `≈ 2n log₂ n` on almost every input; the bottom-up variant removes most of the second comparison per level.

### Introsort against a fixed-pivot killer

A quick sort with pivot "first item" receives sorted input of `n = 10⁶` items. Compare its cost with introsort using the same pivot rule and a depth budget of `2⌊log₂ n⌋ = 38`.

**Step 1.** **Plain quick sort:** every pivot is the minimum, so each partition peels off one item: `n(n − 1)/2 ≈ 5 × 10¹¹` comparisons and recursion depth `10⁶`. Days of work, and a stack overflow long before that.

**Step 2.** **Introsort, first 38 levels:** the same bad partitions, but only 38 of them, each costing at most `n`: about `3.8 × 10⁷` comparisons. The remaining range still has `10⁶ − 38` items.

**Step 3.** **Budget exhausted:** that range is heap-sorted: about `2n log₂ n ≈ 4 × 10⁷` comparisons. Total about `8 × 10⁷`, four orders of magnitude less than plain quick sort.

**Step 4.** **On random input** the budget is almost never used up (listing 5 never fell back on `10⁵` or `10⁶` random items, measured), so introsort costs the same as quick sort: the fallback is cheap insurance. This is the design of C++ `std::sort`.

**Takeaway:** Introsort turns quick sort's rare worst case into heap sort's guaranteed `O(n log n)`, while keeping quick sort's speed whenever things go normally.

## Mistakes and edge cases

### Sifting past the heap boundary

Calling `sift_down(a, 0, n)` instead of `sift_down(a, 0, end)` in the sort phase lets the sinking item swap with items in the sorted suffix: on `[3, 1, 2]` the output is not sorted. Pass the current heap size and check `child < end` for both children.

### A min-heap for ascending in-place order

In-place heap sort with a **min**-heap puts the minimum at the end first, producing **descending** order. For ascending order use a max-heap (or reverse at the end, practice problem 2). With `heapq`, which is min-heap only, use the copying version of listing 1.

### Building with n pushes

Building the heap by sifting items up one at a time is correct but `Θ(n log n)` in the worst case (coding exercise 3). Bottom-up heapify (sift down from `⌊n/2⌋ − 1` to 0) is `Θ(n)`. Starting that loop at `n − 1` only wastes time on leaves; starting it one index too low, at `⌊n/2⌋ − 2`, skips the last internal node and can leave a broken heap: on `[1, 2, 3, 4]` only index 0 is sifted, giving `[3, 2, 1, 4]`, where 2 is the parent of 4: not a heap.

### "O(n log n) worst case means heap sort is the fastest choice"

Asymptotic guarantees hide constants. Heap sort makes twice the comparisons of merge sort and, on large arrays, misses the cache at almost every level of every sift-down (3.4 times slower than quick sort at `10⁷` items, measured). It is chosen for its **space** and **guarantee**, not for speed.

### Empty input, one item, two items, duplicates

For `n ≤ 1` both loops run zero times, which is correct. Test two items in both orders (the boundary checks), all-equal input (no swaps should happen in sift-down), and an odd heap size where the last internal node has only a left child.

### Answering "sort in O(1) extra space with an O(n log n) guarantee"

The answer is heap sort; say why the alternatives fail the constraints: merge sort needs `Θ(n)` extra on arrays, quick sort is `Θ(n²)` in the worst case (and uses `O(log n)` stack, which interviewers usually accept as "in place"). Mention that it is unstable and not adaptive, and that in practice `sorted` or introsort would be used.

## Summary

- **Heap sort = selection sort with a heap:** the maximum comes from a max-heap in `O(log n)` instead of a `Θ(n)` scan.
- **In place:** build a max-heap bottom-up (`Θ(n)`), then repeatedly swap the root with the last heap item and sift down within the shrinking heap `a[0:end]`. Max-heap for ascending order.
- **Invariant:** heap prefix, sorted suffix of the largest items, every heap item `≤` every suffix item.
- **Cost:** `< 2n` to build, `≤ 2⌊log₂ m⌋` per extraction: `Θ(n log n)` worst case and, for distinct keys, best case; measured 16,849 comparisons for `n = 1000` (merge sort 8,732). All-equal keys: `Θ(n)`. `O(1)` extra space.
- **Not stable** (the root jumps to the end), **not adaptive** (sorted input costs the same).
- **Bottom-up sift-down** [Advanced]: descend to a leaf along larger children, then climb: `≈ n log₂ n` comparisons instead of `≈ 2n log₂ n`.
- **In practice** it loses to quick sort because sift-down jumps `i → 2i + 1` and misses the cache (measured 1.5× slower at `10⁵`, 3.4× at `10⁷`). It lives on as the **introsort** fallback, in **partial sorts** (`O(n + k log n)` for the top `k` in order) and in memory-tight code.

### Templates

#### In-place heap sort

```python
def heap_sort(a):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)
    return a
```

#### Heap sort with heapq (extra memory)

```python
import heapq

def heap_sort_copy(items):
    h = list(items)
    heapq.heapify(h)
    return [heapq.heappop(h) for _ in range(len(h))]
```

## Practice problems

### Build a max-heap in place

- Level: beginner
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-sort/#pr-heap-sort-build-max-heap

Rearrange `a` in place into a max-heap (for every `i`, `a[i] >= a[2*i + 1]` and `a[i] >= a[2*i + 2]` when those children exist) and return it. Many arrangements are valid; the tests check the property with `is_max_heap` and that the items are unchanged.

#### Examples

```text
a = [4, 10, 3, 5, 1]
=> [10, 5, 3, 4, 1] (one valid heap)

a = [1, 2, 3]
=> [3, 2, 1] (one valid heap)
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Is a list sorted in **descending** order a max-heap?
2. Yes: every parent index is smaller than its children's indices, so its value is at least theirs. That gives an `O(n log n)` solution. Can you do it in `O(n)`?
3. Sift down every internal node, from index `n // 2 − 1` down to 0.

#### Brute force

Sort in descending order: parents come before children, so every parent is at least its children.

```python
def build_max_heap(a):
    a.sort(reverse=True)
    return a

def is_max_heap(a):                    # test helper
    return all(a[(i - 1) // 2] >= a[i] for i in range(1, len(a)))
```

Time: `O(n log n)`. Space: `O(1)` extra (Timsort may use up to `n/2`).

#### Optimized solution

Bottom-up heapify with a max-heap sift-down.

```python
def build_max_heap(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        j = i
        while 2 * j + 1 < n:
            c = 2 * j + 1
            if c + 1 < n and a[c + 1] > a[c]:
                c += 1
            if a[c] <= a[j]:
                break
            a[j], a[c] = a[c], a[j]
            j = c
    return a

def is_max_heap(a):                    # test helper
    return all(a[(i - 1) // 2] >= a[i] for i in range(1, len(a)))
```

Time: `Θ(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** before processing index `i`, every node with index greater than `i` is the root of a max-heap. Initially true, since indices `≥ n // 2` are leaves. Processing `i`: both its subtrees are heaps by the invariant, and sift-down on a node whose subtrees are heaps makes its whole subtree a heap. After `i = 0`, the root's subtree, which is the whole array, is a max-heap. **Cost:** a node at height `h` sifts at most `h` levels; the heights sum to less than `n`, so `Θ(n)`, as chapter 26 proved for min-heaps.

### Sort descending in place with a min-heap

- Level: easy
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-sort/#pr-heap-sort-descending-min-heap

Sort `a` in **descending** order in place with `O(1)` extra space and `O(n log n)` worst-case time, and return it. Do not call `sort`, `sorted` or `heapq`.

#### Examples

```text
a = [3, 1, 4, 1, 5]
=> [5, 4, 3, 1, 1]

a = []
=> []
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Insertion or selection sort would work in `O(n²)`.
2. In-place heap sort with a max-heap gives ascending order. What happens if every comparison is flipped?
3. A min-heap's root is the minimum; swapping it to the end of the heap builds the suffix from the smallest item leftwards: descending order.

#### Brute force

Selection sort for the maximum, front to back.

```python
def sort_descending(a):
    for i in range(len(a)):
        m = max(range(i, len(a)), key=a.__getitem__)
        a[i], a[m] = a[m], a[i]
    return a
```

Time: `Θ(n²)`. Space: `O(1)`.

#### Optimized solution

Heap sort with every comparison reversed: a min-heap in the prefix, the extracted minima collect at the end.

```python
def sort_descending(a):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] < a[c]:
                c += 1                 # the smaller child
            if not a[c] < a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]    # the minimum goes last
        sift_down(0, end)
    return a
```

Time: `Θ(n log n)`. Space: `O(1)`.

#### Why it works

This is listing 2 with `<` and `>` exchanged, so the same invariant holds with "smallest" in place of "largest": `a[0:end + 1]` is a min-heap, and the suffix `a[end + 1:]` holds the smallest items in **descending** order, each no larger than every heap item. Each extraction places the heap's minimum, which is at least every item already in the suffix, just before the suffix. At the end, the array is in descending order. The cost is that of heap sort: `Θ(n)` to build, `O(log n)` per extraction.

### The k largest, in descending order

- Level: medium
- Patterns: Top-K with a heap
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-sort/#pr-heap-sort-top-k-sorted

Return the `k` largest items of `nums` in descending order. Aim for `O(n + k log n)` time; you may reorder a copy of the list. Compare your approach with `heapq.nlargest`, which runs in `O(n log k)`.

#### Examples

```text
nums = [4, 10, 3, 5, 1, 9, 2], k = 3
=> [10, 9, 5]

nums = [1, 1, 1], k = 2
=> [1, 1]
```

#### Constraints

- `0 ≤ k ≤ n ≤ 10⁵`

#### Hints

1. Sorting gives `O(n log n)`. Do you need the whole order?
2. Build a max-heap in `O(n)`. How much does each of the next `k` extractions cost?
3. Stop heap sort after `k` extractions, collecting the roots.

#### Brute force

Sort descending and take a prefix.

```python
def top_k_sorted(nums, k):
    return sorted(nums, reverse=True)[:k]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Partial heap sort: bottom-up build, then `k` extractions (listing 6).

```python
def top_k_sorted(nums, k):
    a = list(nums)
    n = len(a)
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    out = []
    for end in range(n - 1, n - 1 - k, -1):
        out.append(a[0])
        a[0] = a[end]
        sift_down(0, end)
    return out
```

Time: `O(n + k log n)`. Space: `O(n)` for the copy.

#### Why it works

After the build, `a[0:n]` is a max-heap. The loop keeps the invariant that `out` holds the largest `len(out)` items in descending order and `a[0:end + 1]` is a max-heap of the remaining items: the root is the largest remaining item, so appending it keeps `out` correct, and moving the last heap item to the root and sifting it down repairs the smaller heap. (The extracted root is not written back into the array; it is not needed there.) After `k` iterations `out` is the answer. **Cost:** `Θ(n)` to build plus `k` sift-downs of `O(log n)`. When is which better? `n + k log n` against `nlargest`'s `n log k`: for `k = 10` and `n = 10⁶` both are about linear; for `k = n/2` the partial sort is `O(n log n)` with a small constant while `nlargest` is `Θ(n log n)` with a larger one.

### Make quick sort safe: introsort

- Level: hard
- Patterns: Divide and conquer, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-sort/#pr-heap-sort-introsort

Write `intro_sort(a)`: an in-place sort that uses quick sort with the **first item** as pivot (a deliberately bad, deterministic rule) but guarantees `O(n log n)` comparisons on every input, by heap-sorting any range reached after `2⌊log₂ n⌋ + 2` levels of partitioning. Ranges of at most 16 items are insertion-sorted. The tests count comparisons with the provided `comparisons(sort_fn, values)` helper (the `Key` class counts `<` and `>`), so compare items only with `<` and `>`.

#### Examples

```text
intro_sort([5, 2, 9, 1, 5, 6])
=> [1, 2, 5, 5, 6, 9]

comparisons(intro_sort, list(range(2000)))
=> well under 100,000 (plain first-pivot quick sort: 1,999,000 and a RecursionError)
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- No randomness; no library sort.

#### Hints

1. Write the three pieces separately: a Lomuto partition with pivot `a[lo]`, a heap sort of a sub-range `a[lo..hi]`, an insertion sort of a sub-range.
2. Give the recursive function a `depth` argument that decreases with each partition. When it reaches 0, heap-sort the range and return.
3. Recurse on the smaller side and loop on the larger, so even the quick-sort part has an `O(log n)` stack.

#### Brute force

Plain quick sort with the first item as pivot: correct, but `Θ(n²)` and recursion depth `n` on sorted input (it fails the comparison-budget test).

```python
import random

class Key:
    """A number that counts how often it is compared."""
    count = 0
    __slots__ = ('v',)
    def __init__(self, v):
        self.v = v
    def __lt__(self, other):
        Key.count += 1
        return self.v < other.v
    def __gt__(self, other):
        Key.count += 1
        return self.v > other.v

def comparisons(sort_fn, values):
    """Comparisons sort_fn makes on values (checks the result too)."""
    keys = [Key(v) for v in values]
    Key.count = 0
    sort_fn(keys)
    assert [k.v for k in keys] == sorted(values), 'not sorted'
    return Key.count

def random_values(n, seed):
    rng = random.Random(seed)
    return [rng.random() for _ in range(n)]

def intro_sort(a):
    def sort(lo, hi):
        if lo >= hi:
            return
        pivot, i = a[lo], lo + 1
        for j in range(lo + 1, hi + 1):
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[lo], a[i - 1] = a[i - 1], a[lo]
        sort(lo, i - 2)
        sort(i, hi)
    sort(0, len(a) - 1)
    return a
```

Time: `Θ(n²)` worst case. Space: `O(n)` stack.

#### Optimized solution

Introsort: partition while the depth budget lasts, heap-sort a range when it runs out, insertion-sort small ranges.

```python
import random

class Key:
    """A number that counts how often it is compared."""
    count = 0
    __slots__ = ('v',)
    def __init__(self, v):
        self.v = v
    def __lt__(self, other):
        Key.count += 1
        return self.v < other.v
    def __gt__(self, other):
        Key.count += 1
        return self.v > other.v

def comparisons(sort_fn, values):
    """Comparisons sort_fn makes on values (checks the result too)."""
    keys = [Key(v) for v in values]
    Key.count = 0
    sort_fn(keys)
    assert [k.v for k in keys] == sorted(values), 'not sorted'
    return Key.count

def random_values(n, seed):
    rng = random.Random(seed)
    return [rng.random() for _ in range(n)]

def intro_sort(a):
    def insertion(lo, hi):
        for i in range(lo + 1, hi + 1):
            x, j = a[i], i - 1
            while j >= lo and a[j] > x:
                a[j + 1] = a[j]
                j -= 1
            a[j + 1] = x

    def heap_range(lo, hi):
        n = hi - lo + 1
        def sift(i, end):
            while 2 * i + 1 < end:
                c = 2 * i + 1
                if c + 1 < end and a[lo + c + 1] > a[lo + c]:
                    c += 1
                if not a[lo + c] > a[lo + i]:
                    return
                a[lo + i], a[lo + c] = a[lo + c], a[lo + i]
                i = c
        for i in range(n // 2 - 1, -1, -1):
            sift(i, n)
        for end in range(n - 1, 0, -1):
            a[lo], a[lo + end] = a[lo + end], a[lo]
            sift(0, end)

    def sort(lo, hi, depth):
        while hi - lo + 1 > 16:
            if depth == 0:
                heap_range(lo, hi)
                return
            depth -= 1
            pivot, i = a[lo], lo + 1   # Lomuto with the first item as pivot
            for j in range(lo + 1, hi + 1):
                if a[j] < pivot:
                    a[i], a[j] = a[j], a[i]
                    i += 1
            p = i - 1
            a[lo], a[p] = a[p], a[lo]
            if p - lo < hi - p:
                sort(lo, p - 1, depth)
                lo = p + 1
            else:
                sort(p + 1, hi, depth)
                hi = p - 1
        insertion(lo, hi)

    n = len(a)
    sort(0, n - 1, 2 * (max(n, 1).bit_length() - 1) + 2)
    return a
```

Time: `Θ(n log n)` worst case. Space: `O(log n)` stack.

#### Why it works

**Correctness:** every range is finished by exactly one of three correct procedures: partitioning plus recursion (correct by strong induction as in chapter 33), heap sort of the range, or insertion sort of a range of at most 16 items. **Worst-case cost:** ranges at the same partitioning depth are disjoint, so each of the at most `2⌊log₂ n⌋ + 2` depths costs at most `n` comparisons; the ranges handed to heap sort are disjoint, so they cost `Σ O(mᵢ log mᵢ) = O(n log n)`; insertion sort costs at most `16²/2` per range on disjoint ranges, `O(n)`. On sorted input of 2,000 items the plain version makes 1,999,000 comparisons (and needs recursion depth 2,000); introsort spends its 22 levels peeling off one item each (43,747 comparisons) and then heap-sorts the remaining 1,978 items (38,801 more): 82,548 in total, measured.

### Sort an array: O(n log n) worst case, O(1) extra space

- Level: interview
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-sort/#pr-heap-sort-sort-array

An interviewer asks: "Sort this list of integers without any built-in sort. Your solution must be `O(n log n)` in the **worst** case and use `O(1)` extra space." Implement `sort_array(nums)` (in place, return it), and be ready to say why merge sort and quick sort do not meet the constraints as stated.

#### Examples

```text
nums = [5, 2, 3, 1]
=> [1, 2, 3, 5]

nums = [5, 1, 1, 2, 0, 0]
=> [0, 0, 1, 1, 2, 5]
```

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `−5 × 10⁴ ≤ nums[i] ≤ 5 × 10⁴`

#### Hints

1. Merge sort is `O(n log n)` worst case but needs `Θ(n)` extra memory on arrays. Quick sort is in place but `Θ(n²)` in the worst case.
2. Which `O(n log n)` sort keeps its data structure inside the array being sorted?
3. Heap sort: a max-heap in the prefix, the sorted suffix behind it.

#### Brute force

Insertion sort: in place and simple, but `Θ(n²)` in the worst case.

```python
def sort_array(nums):
    for i in range(1, len(nums)):
        x, j = nums[i], i - 1
        while j >= 0 and nums[j] > x:
            nums[j + 1] = nums[j]
            j -= 1
        nums[j + 1] = x
    return nums
```

Time: `Θ(n²)`. Space: `O(1)`.

#### Optimized solution

In-place heap sort (listing 2).

```python
def sort_array(nums):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and nums[c + 1] > nums[c]:
                c += 1
            if not nums[c] > nums[i]:
                return
            nums[i], nums[c] = nums[c], nums[i]
            i = c
    n = len(nums)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        nums[0], nums[end] = nums[end], nums[0]
        sift_down(0, end)
    return nums
```

Time: `Θ(n log n)` worst case. Space: `O(1)`.

#### Why it works

Correct by the heap-sort invariant (max-heap prefix, sorted suffix of the largest items, every heap item `≤` every suffix item). Worst case: `< 2n` comparisons to build plus at most `2⌊log₂ m⌋` per extraction, so `Θ(n log n)` on every input; the only memory used is a few indices, and sift-down is iterative, so not even a recursion stack. **What to say in the interview:** merge sort meets the time bound but needs a `Θ(n)` buffer on arrays; quick sort is in place (with an `O(log n)` stack if written carefully) but has a `Θ(n²)` worst case unless it falls back to heap sort, which is introsort. Heap sort is unstable and not adaptive, which this problem does not care about, and in production you would call the library sort.

Next chapter: [Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)
