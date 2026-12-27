---
title: "Heap Patterns: Top-K, K-Way Merge, Two Heaps"
description: "The three heap patterns for interviews: top k with a size-k heap, k-way merge, and a running median with two heaps. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/heap-patterns/
chapter: 45
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["heaps"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Heap Patterns: Top-K, K-Way Merge, Two Heaps

The three heap patterns that cover most heap problems.

Chapter 45 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise the signal for a heap: **repeatedly take the best item of a set that keeps changing**, and map a problem to one of four patterns: top-k, k-way merge, two heaps, or "best available" scheduling.
- Find the `k` largest items with a **size-k min-heap** in `O(n log k)` time and `O(k)` space, prove its invariant, and choose correctly between it, sorting, heapify-and-pop, `heapq.nlargest`, quickselect and bucket counting.
- Solve **top-k after counting** (most frequent values) and get tie-breaking right, including why a size-k heap needs the tie-break **reversed**.
- Merge `k` sorted sequences in `O(N log k)` with a heap of heads, prove why the smallest remaining item is always a head, and extend the idea to **best-first enumeration** of implicit sorted lists (k smallest pair sums, k-th smallest in a sorted matrix).
- Maintain a **running median** with two heaps, state the two invariants (order and size) and prove the median is read from the tops; handle deletions with **lazy deletion**. [Advanced]
- Use a heap to drive a **simulation or greedy** that keeps choosing the best available option (CPU scheduling, IPO), and know when the greedy choice still needs a proof (chapter 47).

**Builds on:**

- [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md): You need the heapq API (`heappush`, `heappop`, `heapify`, `heapreplace`, `heappushpop`, `nlargest`, `nsmallest`), the costs `O(log n)` push/pop and `O(1)` peek at `h[0]`, heapify in `O(n)` (node heights sum to `n − popcount(n)`), negation for a max-heap, and `(priority, counter, item)` tuples so items are never compared.

## Introduction

A hospital emergency room does not treat patients in arrival order, and it does not sort the whole waiting room every time someone new walks in. It keeps answering one question: **who is the most urgent person waiting right now?** New patients arrive, treated ones leave, and the question is asked again. A heap is the data structure for exactly that question: the best item is at the top in `O(1)`, and adding or removing costs `O(log n)`.

Most heap interview problems are one of four shapes. **Top-k:** keep only the `k` best seen so far, so the weakest of them is the one to evict. **K-way merge:** the next item of a merged order is the smallest of `k` fronts. **Two heaps:** the median sits where a "lower half" heap meets an "upper half" heap. **Best available:** a simulation or greedy repeatedly takes the best option that is currently allowed. Each pattern is a few lines of `heapq`; the skill is seeing which one fits, keeping the heap small, and proving the invariant that makes the top the right answer.

**Predict:** You want the 10 largest of `10⁶` numbers. Which heap should you keep, and how big does it get?

**Answer:** min-heap. A **min-heap of size 10**. It holds the 10 largest seen so far, and its top is the **weakest** of them: the one a new, larger number should replace. Measured in CPython: 0.063 s, against 0.54 s for sorting everything.

## When a heap is the right tool

A heap answers "what is the minimum (or maximum) **right now**?" while items are added and removed. It does **not** keep the items sorted: siblings are unordered, so you cannot list the items in order, search for one, or read the median without extra structure ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)). That limit is also its strength: maintaining only a partial order is why push and pop cost `O(log n)` while keeping a sorted list costs `O(n)` per insertion.

| signal in the problem | pattern | heap holds | cost |
| --- | --- | --- | --- |
| "`k` largest / smallest / most frequent / closest" | top-k | the best `k` so far, weakest on top | `O(n log k)` time, `O(k)` space |
| "merge `k` sorted lists / streams", "`k`-th smallest across sorted rows" | k-way merge | one front item per sequence | `O(N log k)` for `N` items |
| "median of a stream", "balance two halves" | two heaps | lower half (max-heap) and upper half (min-heap) | `O(log n)` per insert, `O(1)` per median |
| "always process the most urgent / cheapest / most profitable available" | best available (scheduling, greedy) | the options currently allowed | `O(log n)` per decision |

**When not to use one.** If you need the whole order once, sort (`O(n log n)`, and Python's sort runs in C). If you need the `k`-th item once and all data is in memory, quickselect is expected `O(n)` ([Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)). If you need arbitrary deletions, ordered iteration or range queries, use a balanced BST or a sorted container ([Red-Black Trees](https://sanoy24.github.io/dsa-academy-site/red-black-trees/index.md)). If priorities are small integers, an array of buckets beats a heap ([Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)).

## Top-k: a size-k heap of the best so far

To find the `k` **largest** items, scan once and keep the `k` largest seen so far in a **min-heap**. The heap's top is the smallest of the current top `k`: the weakest member, and the only one a newcomer can displace. A new item `x` enters only if `x >` `heap[0]`, by replacing the top (`heapreplace`, one sift-down). The heap never holds more than `k` items (listing 1).

> **Invariant: the heap holds the k largest items seen so far**
>
> **Initialization.** After heapifying `a[0..k − 1]`, the heap holds all `k` items seen, which are trivially the `k` largest of them.
>
> **Maintenance.** Suppose the heap holds a multiset `T` of the `k` largest of `a[0..i − 1]`, with minimum `m` = `heap[0]`, and the next item is `x`. The `k` largest of `a[0..i]` are drawn from `T ∪ {x}` (any item outside `T` is `≤ m`, and `T` already has `k` items at least that large). If `x ≤ m`, then `T` is still a valid top `k` (ties with `m` can be kept either way: the values are the same). If `x > m`, then `m` is the unique smallest of the `k + 1` candidates in value, so the top `k` are `T − {m} + {x}`: exactly what `heapreplace` produces.
>
> **Termination.** After the last item, the heap holds the `k` largest of the whole array. Sorting those `k` costs `O(k log k)`. ∎

**Why a min-heap for the largest.** It is the most common confusion in this pattern. A max-heap of everything works too (heapify all `n`, pop `k` times), but it costs `O(n)` memory and `O(n + k log n)` time and cannot run on a stream. The size-`k` min-heap keeps `O(k)` memory, so it works on data that never fits in memory, and it is the only choice when items arrive one at a time and you are asked for the current top `k` after each (practice problem 1). Mirror rule: for the `k` **smallest**, keep a size-`k` **max**-heap (negate the keys).

**Cost.** Worst case `O(k + (n − k) log k)`: on ascending input every item replaces the top. On input in random order it is much better: item `i + 1` enters only if it is among the `k` largest of the first `i + 1`, which happens with probability `k/(i + 1)`, so the expected number of replacements is about `k · ln(n/k)`. Measured for `n = 10⁶`: 121 replacements for `k = 10` (formula 115) and 6,803 for `k = 1000` (formula 6,908). The scan is then `O(n)` comparisons plus `O(k log(n/k) log k)` heap work.

Measured on `10⁶` random floats in CPython 3.13. `nlargest` is the size-`k` heap written in C, so it wins for small `k`; for `k` near `n/10` it is slower than a plain sort (it decorates items to keep the result stable), and the heap's `log k` factor stops being small. Heapify-and-pop includes building a negated copy for the max-heap.

| method | time | extra space | `k = 10` | `k = 1000` | `k = 10⁵` |
| --- | --- | --- | --- | --- | --- |
| sort everything, take `k` | `O(n log n)` | `O(n)` | 0.54 s | 0.49 s | 0.54 s |
| size-`k` min-heap (listing 1) | `O(n log k)` | `O(k)` | 0.063 s | 0.073 s | 0.45 s |
| `heapq.nlargest(k, a)` | `O(n log k)` | `O(k)` | 0.044 s | 0.051 s | 1.03 s |
| heapify all, pop `k` | `O(n + k log n)` | `O(n)` | 0.17 s | 0.20 s | 0.59 s |
| quickselect, then sort the `k` | `O(n + k log k)` expected | `O(n)` (list version) | 0.14 s | 0.17 s | 0.48 s |

**Choosing.** Small `k`, or a stream: a size-`k` heap (`nlargest` / `nsmallest` in Python). `k` a large fraction of `n`: just sort. Only the `k`-th value, everything in memory, and a guaranteed `O(n)` expected bound wanted: quickselect ([Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md); its worst case is `Θ(n²)` unless the pivot is randomised). Priorities that are small integers, such as frequencies up to `n`: bucket them in `O(n)` ([Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md) solved top-`k` frequent that way).

## Top-k after counting, and tie-breaks

Many top-`k` questions rank **groups**, not items: "the `k` most frequent words", "the `k` users with the most purchases". First aggregate with a hash map in `O(n)` ([Hash Map Patterns](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md)), then run top-`k` over the `m` distinct keys in `O(m log k)`. The ranking usually has a tie-break ("equal counts: alphabetical order"), and the simplest correct code encodes the whole ranking in one key and asks for the smallest `k` (listing 2): `nsmallest(k, count, key=lambda v: (-count[v], v))`.

**The reversed tie-break.** Writing the size-`k` heap by hand, the top must be the **weakest** of the current `k`, the one to evict. For "most frequent, then smallest value", the weakest is the one with the **fewest** occurrences and, among those, the **largest** value. So the heap key is `(count, -value)`, not `(count, value)`:

```python
import heapq
from collections import Counter

nums, k = [3, 3, 1, 1, 2, 2, 5], 2
count = Counter(nums)
heap = []                                  # size-k min-heap; top = weakest of the current k
for v, c in count.items():
    heapq.heappush(heap, (c, -v))          # fewer first; among equal counts, larger value first
    if len(heap) > k:
        heapq.heappop(heap)                # evict the weakest
print(sorted((-c, -nv) for c, nv in heap))   # [(-2, 1), (-2, 2)]
```

With `(c, v)` instead, the ties 1, 2, 3 (each twice) would evict the **smallest** value first and keep 2 and 3: wrong. Strings cannot be negated; either use `nsmallest` with a key, or wrap the string in a tiny class whose `__lt__` is reversed. The ranking key and the eviction key are mirror images, and getting one of them backwards passes every test without ties.

`Counter.most_common(k)` calls `heapq.nlargest` on the counts, and among equal counts it keeps first-seen order, which is rarely the tie-break an interviewer asks for. Use it only when ties do not matter.

## K-way merge: the next item is always a front

To merge `k` sorted sequences with `N` items in total, keep a min-heap holding the **front** (smallest unconsumed item) of each sequence. Pop the smallest front, output it, and push the next item of the sequence it came from (listing 3). [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) introduced this; here is why it is correct and what else it does.

> **Why the smallest remaining item is in the heap**
>
> **Invariant:** the heap holds exactly one entry for each sequence that still has unconsumed items, namely its front, and the output so far is the sorted list of all consumed items, each `≤` every unconsumed item.
>
> Every unconsumed item `y` of sequence `i` satisfies `y ≥` front of `i`, because the sequence is sorted. So the smallest unconsumed item overall is the smallest front, which is `heap[0]`. Appending it keeps the output sorted and keeps "consumed ≤ unconsumed". Replacing it by its successor in sequence `i` restores "one front per non-empty sequence". When the heap is empty, every item has been output in sorted order. ∎

**Cost.** Each of the `N` items is pushed and popped once, on a heap of at most `k` entries: `O(N log k)` time and `O(k)` extra space (plus the output). Compare: concatenating and sorting is `O(N log N)` in the comparison model; merging pairs round by round is also `O(N log k)` ([Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md)); merging one list after another into a growing result is `O(Nk)`.

**The tuple trick.** Entries are `(value, i, j)`: the value, the sequence index and the position. When two values tie, Python compares the next field, the integer `i`, instead of whatever comes after it. With linked-list nodes or dicts as payload, comparing them raises `TypeError`, so the index is not optional. It also makes every entry distinct, because two entries never share `i`.

> **Theory against practice**
>
> Measured on `N = 10⁶` floats in CPython: for `k = 10` lists, listing 3 took 0.92 s, `heapq.merge` 0.71 s, and `sorted` on the concatenation **0.20 s**; for `k = 1000`: 1.47 s, 1.71 s and 0.36 s. Timsort detects the `k` sorted runs and merges them in C, so in memory the "naive" sort wins by a factor of 4 or more (the same data shuffled took 0.69–0.76 s). The heap merge earns its place when the sequences are **streams** or files too large to hold (external sorting), when only the first `m` outputs are needed (`O(k + m log k)`), or when the sequences are implicit and generated on demand (next section).

## Best-first enumeration of implicit sorted lists

Sometimes the sorted sequences are never written down. In an `n × n` matrix whose rows and columns are sorted, each **row** is a sorted list, so the `k`-th smallest entry is the `k`-th output of a `k`-way merge of the rows (listing 5). For two sorted arrays, the pair sums `nums1[i] + nums2[j]` form `n₁` sorted lists, one per `i`, so the `k` smallest pair sums are the first `k` outputs of merging them (practice problem 3). Only the fronts ever exist, so the cost depends on `k`, not on the `n₁ · n₂` candidates.

The general form is **best-first enumeration**: start from the smallest candidate, and when a candidate is popped, push its **successors**, the candidates that can only be larger. The popped order is sorted as long as every candidate has a predecessor that is no larger and is pushed before it, because then the smallest remaining candidate is always on the frontier (the same argument as the merge proof). Two rules keep it correct:

- **Each candidate gets exactly one parent**, or it is pushed twice. In the matrix, pushing both the right and the lower neighbour reaches cell `(1, 1)` from `(0, 1)` and from `(1, 0)`; either keep a `seen` set, or seed the whole first column and only ever move right (listing 5).
- **Seed only what can matter.** The `k`-th smallest is in the first `k` rows, so seed `min(n, k)` rows: `O(k log min(n, k))` in total.

Dijkstra's algorithm ([Dijkstra's Algorithm](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md)) is best-first enumeration of the vertices by distance, and "ugly numbers" or "the `k`-th smallest sum of a sorted-rows matrix" are the same frontier idea. For the sorted-matrix question, [Binary Search on the Answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md) gives a second method: count the entries `≤ x` in `O(n)` along the staircase, and binary search on `x`.

## Two heaps: the running median

To report the median after every insertion, split the items into a **lower half** in a max-heap `low` (stored negated) and an **upper half** in a min-heap `high`. The median sits at the boundary, so it is read from the two tops (listing 4).

- **Order invariant:** every item of `low` is `≤` every item of `high`, that is, `max(low) ≤ min(high)`.
- **Size invariant:** `len(low) = len(high)` or `len(low) = len(high) + 1`.

> **Why the tops give the median**
>
> Let `n` items be stored. By the order invariant, sorting all items puts the items of `low` first, then those of `high`. By the size invariant, `low` holds the first `⌈n/2⌉` positions of that sorted order. If `n` is odd, the median is position `⌈n/2⌉`, the largest of `low`: `-low[0]`. If `n` is even, the two middle positions are the last of `low` and the first of `high`, so the median is their average. ∎
>
> **Insertion keeps both invariants.** Put `x` into `low` if `x ≤ max(low)`, else into `high`: either way the order invariant still holds, because `x` joins the side whose boundary it does not cross. The sizes may now differ by 2 (or `high` may be bigger by 1); moving the top of the oversized heap to the other side fixes that, and moving a **top** keeps the order invariant, because the largest of `low` is `≤` everything in `high` (and symmetrically). Three heap operations: `O(log n)`.

> **Balancing sizes alone is not enough**
>
> A tempting shortcut is "push each new item into the smaller heap". On the stream 3, 1, 2: 3 goes to `low`, 1 to `high`, 2 to `low`. Now `low` = {3, 2}, `high` = {1}, and the reported median is `max(low) = 3`, but the true median of 1, 2, 3 is 2. The order invariant broke when 1 went into `high` below 3. The comparison with the top before choosing a side is what keeps the halves halves.

**Alternatives.** `bisect.insort` into a sorted list is `O(n)` per insertion (memory shifting): measured 1.58 s for `10⁵` insertions with a median after each, and 12.4 s for `3 × 10⁵`, against 0.115 s and 0.37 s for two heaps. An order-statistic tree or a sorted container gives `O(log n)` insertion **and** deletion of arbitrary items; with heaps, deletions need the lazy technique below. If values are bounded small integers, a counting array with a moving pointer is even simpler.

The same two-heap split answers "the `p`-th percentile" (size ratio `p : 1 − p` instead of `1 : 1`) and any problem that keeps "the best half" apart from "the rest", such as IPO (practice problem 6), where one structure holds projects not yet affordable and a heap holds the affordable ones.

## Best available: simulations and greedy choices

A heap is the engine of any process that repeatedly picks "the best option currently allowed". The pattern has two parts: a **sorted list of arrivals** (tasks by release time, projects by required capital, meetings by start) and a **heap of what is available**. Advance time (or capital), move every newly allowed item from the list into the heap, then take the top.

- **Single-threaded CPU** (listing 6): tasks arrive over time; when idle, the CPU takes the available task with the shortest processing time. Sort by arrival, heap by `(processing time, index)`, and jump the clock forward when nothing is available.
- **Meeting rooms:** a min-heap of end times answers "is some room free when this meeting starts?" in `O(log n)` ([Intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md)).
- **IPO** (practice problem 6): with capital `w`, take the most profitable affordable project, `k` times. The heap holds affordable profits.
- **Reorganize a string** (practice problem 4): always place the most frequent letter that differs from the previous one.
- **Huffman coding / connecting ropes:** repeatedly combine the two cheapest ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)).

**The heap does not make the choice correct.** It only makes it fast. "Take the most profitable affordable project" is optimal for IPO, but "take the shortest available task" does not minimise every objective, and "use the largest coin first" fails for some coin systems. Each heap greedy needs its own argument; the practice problems include one each, and [Greedy Algorithms and Their Proofs](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) teaches the proof techniques (exchange arguments, staying ahead) in general.

**Simulation cost.** Each item enters and leaves the heap once: `O(n log n)` including the initial sort. The clock jump matters: stepping time one unit at a time would cost `O(T)` for a time horizon `T` that can be `10⁹`.

## Deleting from the middle: lazy deletion

*Advanced/Optional*

A heap can only remove its top. When an item must leave from somewhere inside (it slid out of a window, a task was cancelled), mark it **dead** and leave it in place; whenever a dead item reaches the top, pop and discard it. [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) introduced the idea; with two heaps, three extra rules keep the median correct (mastery challenge, sliding-window median):

- **Count live items per heap yourself.** `len(low)` includes dead entries, so balancing by `len` is wrong; keep live counters and update them when an item is marked dead.
- **Keep both tops live.** After every change, pop dead entries from both tops, so `low[0]` and `high[0]` are always real window items and can be used to decide sides and read the median.
- **Make entries distinct.** Store `(value, index)`, not bare values. With duplicates, "is the dead 5 in `low` or in `high`?" has no answer for bare values; with indices it is decided exactly by comparing `(value, index)` with the top of `low`.

Dead entries can pile up below the tops, so the heaps may hold `O(n)` entries rather than `O(k)`, and each operation costs `O(log n)`: `O(n log n)` for the whole scan. A balanced BST or sorted container keeps exactly `k` items with `O(log k)` deletions, at the cost of a structure Python does not ship.

## See it

```text
tree, children indented under their parent:
5
  12
  11
```

The size-3 min-heap after scanning `[3, 1, 5, 12, 2, 11]` (worked example 1). The top 5 is the weakest of the three largest: any later item must beat 5 to get in.

```text
array: [1 · 4 · 7, 2 · 5, 0 · 3 · 8 · 9]
highlighted indexes: 2
```

K-way merge: three sorted lists. The heap holds one front from each, `(1, 0, 0)`, `(2, 1, 0)` and `(0, 2, 0)`; the smallest front, 0 from list 2 (highlighted), is output first and replaced by 3.

```text
array: [low: 3 · 1, high: 5 · 15]
highlighted indexes: 0, 1
```

Two heaps after the stream 5, 15, 1, 3: `low` = {1, 3} (max 3) and `high` = {5, 15} (min 5). Sizes are equal, so the median is `(3 + 5)/2 = 4.0`.

```text
3 5 7
9 11 13
13 15 17
highlighted (row, column): (0, 0) (0, 1) (0, 2)
```

The pair sums of `nums1 = [1, 7, 11]` and `nums2 = [2, 4, 6]`: row `i`, column `j` holds `nums1[i] + nums2[j]`. Every row and column is sorted, so a frontier that starts at column 0 of each row pops 3, 5, 7 (highlighted) for `k = 3` without building the grid.

## The code

### Listing 1: The k largest with a size-k min-heap

```python
import heapq

def top_k_largest(a, k):
    """The k largest items of a, largest first (0 <= k <= len(a))."""
    if k == 0:
        return []
    heap = a[:k]                       # a min-heap of the best k seen so far
    heapq.heapify(heap)                # O(k)
    for x in a[k:]:
        if x > heap[0]:                # beats the weakest of the current top k
            heapq.heapreplace(heap, x) # pop the weakest, push x: one sift-down, O(log k)
    return sorted(heap, reverse=True)  # O(k log k)

print(top_k_largest([3, 1, 5, 12, 2, 11], 3))   # [12, 11, 5]
print(top_k_largest([7, 7, 7], 2))              # [7, 7]
print(top_k_largest([4, -1], 0))                # []
```

- Lines 5–6: With `k = 0` there is no top to compare with (`heap[0]` would fail), so return early.
- Lines 7–8: The first `k` items are the top `k` of what has been seen: heapify them in `O(k)`.
- Lines 9–11: The invariant from section D: the heap holds the `k` largest so far, and its top is the weakest of them. Only an item larger than the top changes the answer. `heapreplace` pops and pushes in one sift-down; `heappushpop(heap, x)` would also work and skips the `if`.
- Line 12: The heap is not sorted, so sort the `k` survivors at the end.

### Listing 2: Top k after counting, with a tie-break

```python
from collections import Counter
import heapq

def top_k_frequent(nums, k):
    """The k most frequent values; among equal counts, smaller values first."""
    count = Counter(nums)                       # O(n): value -> occurrences
    # rank by (-count, value): the smallest key is the most frequent, then the smallest value
    return heapq.nsmallest(k, count, key=lambda v: (-count[v], v))   # O(m log k), m distinct

print(top_k_frequent([1, 1, 1, 2, 2, 3], 2))   # [1, 2]
print(top_k_frequent([4, 4, 5, 5, 6], 2))      # [4, 5]
print(top_k_frequent([9], 1))                  # [9]
```

- Line 6: Aggregate first: the ranking is over distinct values, not over the `n` items.
- Lines 7–8: One key encodes the whole ranking, so "most frequent" becomes "smallest key" and ties need no special code. `nsmallest` runs a size-`k` heap internally, with the eviction order reversed for you.

### Listing 3: K-way merge with a heap of fronts

```python
import heapq

def merge_k(lists):
    """Merge k sorted lists into one sorted list."""
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)                    # one front per non-empty list: O(k)
    out = []
    while heap:
        value, i, j = heap[0]              # the smallest unconsumed item
        out.append(value)
        if j + 1 < len(lists[i]):
            heapq.heapreplace(heap, (lists[i][j + 1], i, j + 1))   # its successor
        else:
            heapq.heappop(heap)            # list i is used up
    return out

print(merge_k([[1, 4, 7], [2, 5], [0, 3, 8, 9], []]))   # [0, 1, 2, 3, 4, 5, 7, 8, 9]
print(merge_k([[2, 2], [2]]))                          # [2, 2, 2]
```

- Lines 5–6: Entries are `(value, list index, position)`. Empty lists contribute nothing. The index breaks ties between equal values, so payloads are never compared.
- Lines 9–10: By the invariant, the top is the smallest item not yet output.
- Lines 11–14: Replace the front by its successor in the same list (one sift-down), or drop the list when it is exhausted. The heap never holds more than `k` entries.

### Listing 4: Running median with two heaps

```python
import heapq

class MedianFinder:
    """Running median. low: max-heap (negated) of the smaller half; high: min-heap of the larger."""
    def __init__(self):
        self.low = []     # stores -x, so -low[0] is the largest of the smaller half
        self.high = []

    def add(self, x):
        if self.low and x > -self.low[0]:
            heapq.heappush(self.high, x)
        else:
            heapq.heappush(self.low, -x)
        # restore the size invariant: len(low) == len(high) or len(high) + 1
        if len(self.low) > len(self.high) + 1:
            heapq.heappush(self.high, -heapq.heappop(self.low))
        elif len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):     # at least one item has been added
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2

m = MedianFinder()
out = []
for x in [5, 15, 1, 3, 8]:
    m.add(x)
    out.append(m.median())
print(out)   # [5, 10.0, 5, 4.0, 5]
```

- Lines 5–7: Python has only min-heaps, so the lower half stores negated values: its smallest stored number is the largest real one.
- Lines 10–13: The order invariant: `x` goes to the side whose boundary it does not cross. The very first item goes to `low`.
- Lines 14–18: The size invariant: move one **top** across if a side is too big. Moving a top cannot break the order invariant (section D's proof).
- Lines 20–23: Odd count: the top of `low`. Even count: the average of the two tops (a float, as Python's `/` always gives).

### Listing 5: K-th smallest in a sorted matrix (best-first enumeration)

```python
import heapq

def kth_smallest(matrix, k):
    """k-th smallest (1-based) in an n x n matrix whose rows and columns are sorted."""
    n = len(matrix)
    heap = [(matrix[r][0], r, 0) for r in range(min(n, k))]   # column 0 of the first k rows
    heapq.heapify(heap)
    for _ in range(k - 1):                 # discard the k - 1 smallest
        _, r, c = heapq.heappop(heap)
        if c + 1 < n:
            heapq.heappush(heap, (matrix[r][c + 1], r, c + 1))   # only ever move right
    return heap[0][0]

M = [[1, 5, 9], [10, 11, 13], [12, 13, 15]]
print(kth_smallest(M, 8))   # 13
print(kth_smallest(M, 1))   # 1
```

- Lines 6–7: Each row is a sorted list; this is a `k`-way merge of the rows. For a row `r ≥ k`, the `k` first-column entries above it are no larger than its own first entry (column 0 is sorted), which is its smallest; so row `r` cannot hold a value smaller than the `k`-th smallest. Seed at most `k` rows.
- Lines 8–11: Popping `k − 1` times consumes the `k − 1` smallest in order. Each cell has exactly one parent (its left neighbour), so nothing is pushed twice and no `seen` set is needed.
- Line 12: The top is now the `k`-th smallest. Cost `O(k log min(n, k))`; the column order of the matrix is not even used.

### Listing 6: Best available: a single-threaded CPU

```python
import heapq

def cpu_order(tasks):
    """tasks[i] = (enqueue_time, processing_time). When idle, the CPU takes the available
    task with the shortest processing time (ties: smaller index) and runs it to the end.
    Return the order in which the task indices are processed."""
    order = sorted(range(len(tasks)), key=lambda i: tasks[i][0])   # by arrival
    ready = []                       # (processing_time, index) of tasks that have arrived
    now, j, out = 0, 0, []
    while len(out) < len(tasks):
        if not ready and now < tasks[order[j]][0]:
            now = tasks[order[j]][0]                # idle: jump to the next arrival
        while j < len(order) and tasks[order[j]][0] <= now:
            i = order[j]
            heapq.heappush(ready, (tasks[i][1], i))
            j += 1
        p, i = heapq.heappop(ready)
        now += p
        out.append(i)
    return out

print(cpu_order([(1, 2), (2, 4), (3, 2), (4, 1)]))             # [0, 2, 3, 1]
print(cpu_order([(7, 10), (7, 12), (7, 5), (7, 4), (7, 2)]))   # [4, 3, 2, 0, 1]
```

- Lines 7–9: The two parts of the pattern: arrivals sorted once, and a heap of what is available now. The tuple puts the tie-break (smaller index) into the key.
- Lines 11–12: If nothing is available, jump the clock to the next arrival instead of ticking one unit at a time. When `ready` is empty some task is still unprocessed, so `order[j]` exists.
- Lines 13–16: Move every task that has arrived by `now` into the heap. Each task is pushed once: `O(n log n)` in total.
- Lines 17–19: Run the best available task to completion; the clock advances by its processing time.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| top-`k` with a size-`k` heap | `O(n)` | `O(n + k log k · log(n/k))` (random order) | `O(n log k)` | `O(k)` | One comparison with the top per item; a replacement costs `O(log k)`. Ascending input replaces every time; random order replaces about `k · ln(n/k)` times (measured 121 for `k = 10`, `n = 10⁶`). Plus `O(k log k)` to sort the result. |
| heapify all, pop `k` | – | – | `O(n + k log n)` | `O(n)` | Heapify is `O(n)` because the sift-down work is bounded by the sum of node heights, `n − popcount(n) < n` ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)); each pop is `O(log n)`. |
| quickselect for the `k`-th | – | `O(n)` expected | `O(n²)` | `O(1)` in place | Each partition keeps one side; random pivots shrink it geometrically in expectation ([Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)). |
| top-`k` after counting | – | – | `O(n + m log k)` | `O(m)` | `O(n)` expected to count into `m` distinct keys, then a size-`k` heap over the keys. |
| k-way merge of `N` items | – | – | `O(N log k)` | `O(k)` + output | Every item is pushed and popped once on a heap of at most `k` fronts. The first `m` outputs alone cost `O(k + m log k)`. |
| `k`-th smallest by best-first enumeration | – | – | `O(k log min(n, k))` | `O(min(n, k))` | `k − 1` pops and at most `k − 1` pushes on a frontier seeded with `min(n, k)` entries; each pop adds at most one entry. |
| running median: add / read | – | – | `O(log n)` / `O(1)` | `O(n)` | At most three heap operations per insertion; the median is one or two tops. |
| sliding-window median (lazy deletion) | – | – | `O(n log n)` | `O(n)` | Each index is pushed once and popped at most once (live or dead), plus `O(1)` amortized rebalancing moves per step; dead entries can keep a heap at `O(n)` size. |
| best-available simulation | – | – | `O(n log n)` | `O(n)` | Sort arrivals once; each item enters and leaves the heap once; the clock jumps instead of ticking. |

**Theory against practice.** Constant factors decide more here than in most chapters, because `sorted` and `heapq.nlargest` run in C while a hand-written heap loop runs Python bytecode. On `10⁶` random floats: `nlargest(10)` 0.044 s, a hand-written size-`k` heap 0.063 s, sorting 0.54 s; but for `k = 10⁵`, `nlargest` took 1.03 s, slower than sorting. Merging `10⁶` items from `k = 10` sorted lists took 0.20 s with `sorted` on the concatenation (Timsort finds the runs) and 0.71–0.92 s with a heap. Two heaps beat `insort` by `13×` at `10⁵` items and `34×` at `3 × 10⁵`, as the `O(log n)` against `O(n)` per insertion predicts. Use the heap when the asymptotics require it (streams, small `k`, large `n`, lazy output) and the library call when it already does the work.

## Worked examples

### Top 3 of six numbers with a size-3 heap

Run listing 1 on `[3, 1, 5, 12, 2, 11]` with `k = 3` and show the heap after each step.

**Step 1.** Heapify the first three, `[3, 1, 5]`: the smallest, 1, rises to the top. Heap `[1, 3, 5]`: the top 3 so far, weakest on top.

```text
tree, children indented under their parent:
1 *
  3
  5
* = highlighted
```

**Step 2.** 12 > 1: `heapreplace` puts 12 at the root and sifts it down past the smaller child 3. Heap `[3, 12, 5]`; 1 is gone for good.

```text
tree, children indented under their parent:
3 *
  12
  5
* = highlighted
```

**Step 3.** 2 ≤ 3: skipped. It cannot be among the top 3, because three items (3, 5, 12) are already larger.

```text
tree, children indented under their parent:
3 *
  12
  5
* = highlighted
```

**Step 4.** 11 > 3: replace the root with 11 and sift down past the smaller child 5. Heap `[5, 12, 11]`.

```text
tree, children indented under their parent:
5 *
  12
  11
* = highlighted
```

**Step 5.** Sort the survivors descending: `[12, 11, 5]`. Two replacements, one skip, and the heap never held more than 3 items.

**Takeaway:** For the k largest, the top of a size-k min-heap is the bar a newcomer must clear.

### Merging three sorted lists

Run listing 3 on `[[1, 4, 7], [2, 5], [0, 3, 8, 9]]` for the first five outputs.

**Step 1.** Fronts: `(1, 0, 0)`, `(2, 1, 0)`, `(0, 2, 0)`. The top is `(0, 2, 0)`: output **0**, replace it with `(3, 2, 1)`.

```text
array: [1 · 4 · 7, 2 · 5, 0 · 3 · 8 · 9]
highlighted indexes: 2
```

**Step 2.** Fronts 1, 2, 3. Output **1** (list 0), push `(4, 0, 1)`. Fronts 2, 3, 4.

```text
array: [1 · 4 · 7, 2 · 5, 0 · 3 · 8 · 9]
highlighted indexes: 0
```

**Step 3.** Output **2** (list 1), push `(5, 1, 1)`. Fronts 3, 4, 5. Output **3** (list 2), push `(8, 2, 2)`. Fronts 4, 5, 8.

**Step 4.** Output **4** (list 0), push `(7, 0, 2)`. Fronts 5, 7, 8. Every output was the smallest front, and every unconsumed item sits behind a front no larger than it.

**Step 5.** Continuing: 5 (list 1 is now empty and leaves the heap), 7 (list 0 empty), 8, 9. Nine items, nine pops, heap size never above 3: `O(N log k)`.

**Takeaway:** The next item of the merged order is always one of the k fronts, so a heap of k entries is enough.

### A running median, step by step

Feed 5, 15, 1, 3, 8 into listing 4 and report the median after each.

**Step 1.** 5: `low` is empty, so 5 goes to `low`. Sizes 1/0. Median: top of `low` = **5**.

```text
array: [low: 5, high: —]
```

**Step 2.** 15 > max(low) = 5: into `high`. Sizes 1/1. Median `(5 + 15)/2` = **10.0**.

```text
array: [low: 5, high: 15]
```

**Step 3.** 1 ≤ 5: into `low`. Sizes 2/1 (allowed). Median: **5**.

```text
array: [low: 5 · 1, high: 15]
```

**Step 4.** 3 ≤ 5: into `low`. Sizes 3/1: too big, so move the top of `low` (5) into `high`. `low` = {3, 1}, `high` = {5, 15}. Median `(3 + 5)/2` = **4.0**.

```text
array: [low: 3 · 1, high: 5 · 15]
highlighted indexes: 0, 1
```

**Step 5.** 8 > 3: into `high`. Sizes 2/3: move the top of `high` (5) into `low`. `low` = {5, 3, 1}, `high` = {8, 15}. Median **5**. Check: sorted 1, 3, 5, 8, 15 has middle 5.

```text
array: [low: 5 · 3 · 1, high: 8 · 15]
highlighted indexes: 0
```

**Takeaway:** Compare with the top to pick a side (order), then move one top to fix the sizes; the median is always at the tops.

### The k smallest pair sums without building all pairs

`nums1 = [1, 7, 11]`, `nums2 = [2, 4, 6]`, `k = 3`. Find the three pairs with the smallest sums using a frontier (practice problem 3).

**Step 1.** Row `i` of the sum grid is the sorted list `nums1[i] + nums2[0], nums1[i] + nums2[1], …`. Seed each row's first entry: `(3, 0, 0)`, `(9, 1, 0)`, `(13, 2, 0)`.

```text
3 5 7
9 11 13
13 15 17
highlighted (row, column): (0, 0) (1, 0) (2, 0)
```

**Step 2.** Pop `(3, 0, 0)`: pair **(1, 2)**. Push its right neighbour `(5, 0, 1)`. Frontier 5, 9, 13.

```text
3 5 7
9 11 13
13 15 17
highlighted (row, column): (0, 1) (1, 0) (2, 0)
```

**Step 3.** Pop `(5, 0, 1)`: pair **(1, 4)**. Push `(7, 0, 2)`. Frontier 7, 9, 13.

**Step 4.** Pop `(7, 0, 2)`: pair **(1, 6)**. Done after `k = 3` pops. Only 5 of the 9 sums were ever computed; for `n₁ = n₂ = 10⁵` and `k = 10` that is about 20 sums instead of `10¹⁰`.

**Step 5.** Why it is right: every cell's left neighbour is no larger and is pushed before it, so the smallest unpopped cell is always on the frontier: the merge proof again.

**Takeaway:** Implicit sorted lists: push only fronts and successors, and the cost depends on k, not on the number of candidates.

## Mistakes and edge cases

### "The k largest need a max-heap"

A max-heap of all `n` items works but uses `O(n)` memory and cannot run on a stream. The size-`k` heap for the `k` largest is a **min**-heap, because the item to evict is the smallest of the current top `k`. For the `k` smallest, keep a size-`k` max-heap.

### Tuples that compare their payloads

`heappush(h, (node.val, node))` works until two values tie; then Python compares the nodes and raises `TypeError: '<' not supported`. Put a unique integer (the list index, or a counter) before the payload: `(node.val, i, node)`. Tests without duplicates will not catch this.

### Tie-breaks in the wrong direction

In a hand-written size-`k` heap, the key orders items from **weakest** to strongest, the reverse of the ranking. "Most frequent, then smallest value" needs the heap key `(count, -value)`. With `(count, value)`, ties evict the wrong items. Prefer `nsmallest(k, items, key=ranking)`, which states the ranking directly.

### Mixing signs in the max-heap

The lower half stores `−x`. Every read must negate (`-low[0]`), every push must negate (`heappush(low, -x)`), and moving an item between the heaps negates once. A missing minus sign still gives plausible-looking medians on small tests; test with negative numbers and with a stream whose median moves both ways.

### Two heaps balanced by size only

"Push into the smaller heap" breaks the order invariant: on 3, 1, 2 it reports 3 instead of 2 (section D). Decide the side by comparing with `-low[0]`, then rebalance by moving a top.

### Edges to test

- `k = 0` (reading `heap[0]` fails) and `k = n` (everything is kept).
- Empty lists in a `k`-way merge: skip them when seeding.
- Duplicates: equal values in the top `k`, equal fronts in a merge (the index breaks the tie), equal values entering and leaving a window (lazy deletion must use indices).
- An even count for the median: the average is a float, `(3 + 5) / 2 == 4.0`.
- Idle time in a simulation: no task is available, so jump the clock.

### Not saying what k and n are

State the costs in both parameters: "`O(n log k)` time and `O(k)` space, against `O(n log n)` for sorting", and say why it matters (a stream, or `k ≪ n`). Then mention the alternatives an interviewer may push for: quickselect for expected `O(n)` if the data is in memory and order does not matter, and buckets when the keys are small integers. Saying "heapq is a min-heap, so I negate for the max side" up front prevents half the bugs above.

## Summary

- **Signal:** repeatedly take the best of a changing set. Four patterns: **top-k**, **k-way merge**, **two heaps**, **best available** (simulation / greedy).
- **Top-k largest:** a size-`k` **min**-heap, top = weakest member; replace it when a newcomer beats it. `O(n log k)` worst, about `k ln(n/k)` replacements in random order, `O(k)` space. `k` smallest: size-`k` max-heap.
- **Choose:** small `k` or a stream → heap (`nlargest`/`nsmallest`); large `k` → sort; one `k`-th, in memory → quickselect (expected `O(n)`); small integer keys → buckets. Measured `10⁶` items, `k = 10`: heap 0.044–0.063 s, sort 0.54 s.
- **Top-k after counting:** `Counter`, then `nsmallest(k, count, key=lambda v: (-count[v], v))`. A hand-written size-`k` heap needs the tie-break **reversed** (`(count, -value)`).
- **K-way merge:** heap of `(value, list index, position)` fronts; the global minimum is always a front. `O(N log k)`, `O(k)`. In memory, Timsort on the concatenation is often faster; the heap wins for streams, partial output and implicit lists.
- **Best-first enumeration:** push successors of popped candidates; correct when every candidate has one no-larger parent. `k` smallest pair sums and `k`-th in a sorted matrix in `O(k log min(n, k))`.
- **Two heaps:** `low` max-heap, `high` min-heap; order `max(low) ≤ min(high)`, sizes equal or `low` one bigger; median from the tops. Pick the side by comparing, then move a top. Deletions: lazy deletion with live counts, pruned tops and `(value, index)` entries. [Advanced]
- **Best available:** arrivals sorted once + a heap of what is allowed now; jump the clock when idle. The heap makes a greedy fast, not correct: prove the choice ([Greedy](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)).

### Templates

#### Top-k largest (size-k min-heap)

```python
import heapq

def top_k(a, k):
    if k == 0:
        return []
    heap = []
    for x in a:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:
            heapq.heapreplace(heap, x)
    return sorted(heap, reverse=True)
```

#### K-way merge of sorted lists

```python
import heapq

def merge_k(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)
    out = []
    while heap:
        v, i, j = heapq.heappop(heap)
        out.append(v)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
    return out
```

#### Two heaps: add and median

```python
import heapq

low, high = [], []                 # low stores negated values

def add(x):
    if low and x > -low[0]:
        heapq.heappush(high, x)
    else:
        heapq.heappush(low, -x)
    if len(low) > len(high) + 1:
        heapq.heappush(high, -heapq.heappop(low))
    elif len(high) > len(low):
        heapq.heappush(low, -heapq.heappop(high))

def median():
    return -low[0] if len(low) > len(high) else (-low[0] + high[0]) / 2
```

#### Best available: arrivals sorted once + a heap

```python
import heapq

def process(tasks):
    """tasks: (arrival, duration, id). Each time, run the shortest task that has arrived."""
    tasks = sorted(tasks)
    heap, i, now, order = [], 0, 0, []
    while i < len(tasks) or heap:
        if not heap and now < tasks[i][0]:
            now = tasks[i][0]              # idle: jump to the next arrival
        while i < len(tasks) and tasks[i][0] <= now:
            arrival, duration, ident = tasks[i]
            heapq.heappush(heap, (duration, ident))
            i += 1
        duration, ident = heapq.heappop(heap)
        now += duration
        order.append(ident)
    return order
```

## Practice problems

### K-th largest element in a stream

- Level: beginner
- Patterns: Top-K with a heap
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-patterns/#pr-heap-patterns-kth-largest-stream

Design `KthLargest(k, nums)`, where `nums` are the first items of a stream, with a method `add(val)` that adds `val` to the stream and returns the `k`-th largest item so far (counting duplicates). After every `add` the stream holds at least `k` items.

#### Examples

```text
KthLargest(3, [4, 5, 8, 2]); add(3), add(5), add(10), add(9), add(4)
=> 4, 5, 5, 8, 8
```

- After add(3) the stream is 2, 3, 4, 5, 8: the third largest is 4.

#### Constraints

- `1 ≤ k ≤ 10⁴`
- `0 ≤ len(nums) ≤ 10⁴`
- up to `10⁴` calls to `add`

#### Hints

1. Sorting after every `add` is `O(n log n)` per call.
2. Only the `k` largest items so far can ever be the answer. Which of them is the answer?
3. Keep a size-`k` min-heap: its top is the `k`-th largest. A new value enters only if it beats the top (or the heap is not full yet).

#### Brute force

Store everything; sort on every call.

```python
class KthLargest:
    def __init__(self, k, nums):
        self.k = k
        self.nums = list(nums)

    def add(self, val):
        self.nums.append(val)
        return sorted(self.nums, reverse=True)[self.k - 1]
```

Time: `O(n log n)` per `add`. Space: `O(n)`.

#### Optimized solution

A min-heap of the `k` largest so far; its top is the answer.

```python
import heapq

class KthLargest:
    def __init__(self, k, nums):
        self.k = k
        self.heap = list(nums)
        heapq.heapify(self.heap)                # O(n)
        while len(self.heap) > k:
            heapq.heappop(self.heap)            # keep only the k largest

    def add(self, val):
        if len(self.heap) < self.k:
            heapq.heappush(self.heap, val)
        elif val > self.heap[0]:
            heapq.heapreplace(self.heap, val)
        return self.heap[0]
```

Time: `O(n + (n − k) log n)` to build, `O(log k)` per `add`. Space: `O(k)` after construction.

#### Why it works

**Invariant:** the heap holds `min(k, L)` largest items, where `L` is the number of items seen so far, of the stream. The constructor establishes it by popping the smallest until `k` remain. In `add`, a heap with fewer than `k` items keeps everything; a full heap admits `val` only if it beats the current smallest member, exactly as in section D's proof. When the heap holds the `k` largest, the smallest of them, `heap[0]`, is by definition the `k`-th largest.

### The k weakest rows in a matrix

- Level: easy
- Patterns: Top-K with a heap, Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-patterns/#pr-heap-patterns-k-weakest-rows

Each row of the binary matrix `mat` has all its 1s (soldiers) before its 0s. Row `i` is **weaker** than row `j` if it has fewer soldiers, or the same number and `i < j`. Return the indices of the `k` weakest rows, weakest first.

#### Examples

```text
mat = [[1,1,0,0,0],[1,1,1,1,0],[1,0,0,0,0],[1,1,0,0,0],[1,1,1,1,1]], k = 3
=> [2, 0, 3]
```

- Soldier counts 2, 4, 1, 2, 5; rows 0 and 3 tie at 2, and 0 comes first.

#### Constraints

- `m` rows, `n` columns, `2 ≤ n, m ≤ 100`
- `1 ≤ k ≤ m`

#### Hints

1. Counting soldiers by summing a row is `O(n)`; the 1s-then-0s shape allows a binary search for the first 0.
2. The ranking key is `(soldiers, index)`. For the `k` smallest keys, which heap of size `k` do you keep?
3. A max-heap of size `k` (negate both fields): its top is the strongest of the current `k` weakest, the one to evict.

#### Brute force

Count every row by summing, sort all rows by `(count, index)`, take `k`.

```python
def k_weakest_rows(mat, k):
    return sorted(range(len(mat)), key=lambda i: (sum(mat[i]), i))[:k]
```

Time: `O(mn + m log m)`. Space: `O(m)`.

#### Optimized solution

Binary search each row for its first 0; keep a size-`k` max-heap of `(count, index)`.

```python
import heapq

def soldiers(row):
    lo, hi = 0, len(row)             # first index holding 0 (half-open boundary search)
    while lo < hi:
        mid = (lo + hi) // 2
        if row[mid] == 0:
            hi = mid
        else:
            lo = mid + 1
    return lo

def k_weakest_rows(mat, k):
    heap = []                        # max-heap of the k weakest so far, as (-soldiers, -index)
    for i, row in enumerate(mat):
        heapq.heappush(heap, (-soldiers(row), -i))
        if len(heap) > k:
            heapq.heappop(heap)      # drop the strongest of the k + 1
    return [-i for _, i in sorted(heap, reverse=True)]
```

Time: `O(m log n + m log k)`. Space: `O(k)`.

#### Why it works

**Counting.** Each row is non-increasing (1s then 0s), so "`row[mid] == 0`" is false then true along the row; the boundary search of [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md) returns the first 0, which equals the number of 1s.

**Selecting.** Negating both fields turns Python's min-heap into a max-heap on `(soldiers, index)`. After each push-then-pop, the heap holds the `k` smallest keys seen (mirror of the top-`k` invariant: the popped item is the largest key among `k + 1`, so it cannot be among the `k` smallest). Keys are distinct because indices are, so ties are resolved exactly as specified. Sorting the negated tuples in descending order lists the smallest real keys first.

### K pairs with the smallest sums

- Level: medium
- Patterns: K-way merge, Top-K with a heap
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-patterns/#pr-heap-patterns-k-smallest-pairs

`nums1` and `nums2` are sorted in non-decreasing order. A pair takes one item from each, by index `(i, j)`. Return the `k` pairs `[nums1[i], nums2[j]]` with the smallest sums, ordered by sum and, for equal sums, by `i` and then `j`. If there are fewer than `k` pairs, return them all.

#### Examples

```text
nums1 = [1, 7, 11], nums2 = [2, 4, 6], k = 3
=> [[1, 2], [1, 4], [1, 6]]

nums1 = [1, 1, 2], nums2 = [1, 2, 3], k = 2
=> [[1, 1], [1, 1]]
```

- Sum 2 from `(0, 0)` and from `(1, 0)`.

#### Constraints

- `1 ≤ n₁, n₂ ≤ 10⁵`
- `1 ≤ k ≤ 10⁴`
- `−10⁹ ≤` items `≤ 10⁹`

#### Hints

1. All `n₁ n₂` pairs is up to `10¹⁰`: too many to build.
2. Fix `i`: the sums `nums1[i] + nums2[j]` for `j = 0, 1, …` are sorted. You have `n₁` sorted lists.
3. Merge them lazily: seed `(sum, i, 0)` for the first `min(n₁, k)` values of `i`; after popping `(i, j)`, push `(i, j + 1)`.

#### Brute force

Build every pair, sort by `(sum, i, j)`, take `k`.

```python
def k_smallest_pairs(nums1, nums2, k):
    keyed = sorted((a + b, i, j) for i, a in enumerate(nums1) for j, b in enumerate(nums2))
    return [[nums1[i], nums2[j]] for _, i, j in keyed[:k]]
```

Time: `O(n₁ n₂ log(n₁ n₂))`. Space: `O(n₁ n₂)`.

#### Optimized solution

K-way merge of the `n₁` implicit rows, seeded with column 0.

```python
import heapq

def k_smallest_pairs(nums1, nums2, k):
    heap = [(a + nums2[0], i, 0) for i, a in enumerate(nums1[:k])]   # rows beyond k cannot matter
    heapq.heapify(heap)
    out = []
    while heap and len(out) < k:
        _, i, j = heapq.heappop(heap)
        out.append([nums1[i], nums2[j]])
        if j + 1 < len(nums2):
            heapq.heappush(heap, (nums1[i] + nums2[j + 1], i, j + 1))
    return out
```

Time: `O(k log min(n₁, k))`. Space: `O(min(n₁, k))`.

#### Why it works

**Order.** Give each pair the key `(nums1[i] + nums2[j], i, j)`. For `j ≥ 1`, the pair `(i, j − 1)` has a key no larger (its sum is `≤` because `nums2` is sorted, and on a tie its `j` is smaller), and it is the only way `(i, j)` enters the heap. **Invariant:** every unpopped pair is either in the heap or has an unpopped predecessor chain leading to a heap entry with a smaller key. So the smallest unpopped key is in the heap, and pops come out in exactly the required order. Each pair is pushed at most once (one parent), so there are no duplicates.

**Seeding only `k` rows.** For `i ≥ k`, the pairs `(0, 0), …, (k − 1, 0)` all have keys smaller than `(i, 0)` (sums no larger because `nums1` is sorted, smaller `i` on ties), and `(i, 0)` is the smallest key in row `i`. So no pair of row `i` is among the first `k`. **Cost:** at most `k` pops and `k` pushes on a heap of at most `min(n₁, k) + k` entries.

### Reorganize a string so no two neighbours match

- Level: medium
- Patterns: Greedy, Top-K with a heap, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-patterns/#pr-heap-patterns-reorganize-string

Rearrange the letters of `s` so that no two adjacent letters are equal, and return any such arrangement, or `""` if none exists. (Many answers can be valid, so the tests check the answer with `is_valid`, defined in the solution code.)

#### Examples

```text
s = "aab"
=> "aba"

s = "aaab"
=> ""
```

- Three a's need two separators; there is only one b.

#### Constraints

- `1 ≤ len(s) ≤ 500`
- lowercase English letters

#### Hints

1. When is it impossible? Think about the most frequent letter and the `⌈n/2⌉` odd positions.
2. Build the answer left to right. Which letter is the safest to place next?
3. Place the most frequent letter that differs from the previous one. Keep the letter you just used out of the heap for one step, then push it back.

#### Brute force

Try permutations until one has no equal neighbours (only for tiny inputs).

```python
from itertools import permutations

from collections import Counter

def is_valid(s, t):
    if t == '':
        return max(Counter(s).values()) > (len(s) + 1) // 2
    return sorted(t) == sorted(s) and all(a != b for a, b in zip(t, t[1:]))

def reorganize(s):
    for p in set(permutations(s)):
        if all(a != b for a, b in zip(p, p[1:])):
            return ''.join(p)
    return ''
```

Time: `O(n! · n)`. Space: `O(n! · n)`.

#### Optimized solution

Max-heap of counts; always place the most frequent letter other than the previous one.

```python
import heapq
from collections import Counter

def is_valid(s, t):
    """t is a valid answer for s: '' only when impossible, otherwise a good rearrangement."""
    if t == '':
        return max(Counter(s).values()) > (len(s) + 1) // 2
    return sorted(t) == sorted(s) and all(a != b for a, b in zip(t, t[1:]))

def reorganize(s):
    heap = [(-c, ch) for ch, c in Counter(s).items()]   # max-heap by count
    heapq.heapify(heap)
    out = []
    held = None                      # the letter just placed, kept out for one step
    while heap:
        c, ch = heapq.heappop(heap)  # most remaining among the letters allowed now
        out.append(ch)
        if held:
            heapq.heappush(heap, held)
        held = (c + 1, ch) if c + 1 < 0 else None   # one fewer left (counts are negated)
    return ''.join(out) if len(out) == len(s) else ''
```

Time: `O(n log σ)` for an alphabet of `σ` letters. Space: `O(σ)`.

#### Why it works

**Impossible case.** If some letter occurs more than `⌈n/2⌉` times, two of its copies must be adjacent (pigeonhole on the pairs of neighbouring positions), so `""` is correct.

**Invariant.** Say `m` letters remain and `L` is the letter just placed. Call the state **good** if every letter has count `≤ ⌈m/2⌉` and `L` has count `≤ ⌊m/2⌋` (`L` cannot go first, so it can use at most the even positions). Initially there is no `L` and the first condition is exactly "possible". The greedy places `x`, the most frequent letter other than `L` (one exists: if only `L` remained, its count `m` would exceed `⌊m/2⌋`). Afterwards, with `m − 1` left and `x` as the new last letter: `x` has `count(x) − 1 ≤ ⌈m/2⌉ − 1 = ⌊(m − 1)/2⌋`. `L` has `≤ ⌊m/2⌋ = ⌈(m − 1)/2⌉`. Any other `y` has `count(y) ≤ count(x)`; if `m` is odd and `count(y) = (m + 1)/2`, then `count(x) ≥ (m + 1)/2` too and the two alone exceed `m`, impossible, so `count(y) ≤ ⌈(m − 1)/2⌉`. The state stays good, so the loop never gets stuck and places all `n` letters with no equal neighbours.

**The code.** `held` is `L`, kept out of the heap, so popping the maximum gives the most frequent letter other than `L`. If the heap is empty while a letter is still held, the output is short and the function returns `""`; by the invariant this happens only in the impossible case.

### Smallest range covering k sorted lists

- Level: hard
- Patterns: K-way merge
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-patterns/#pr-heap-patterns-smallest-range

You have `k` non-empty lists of integers, each sorted in non-decreasing order. Find the smallest range `[a, b]` that contains at least one number from every list. A range is smaller if `b − a` is smaller, or if the widths are equal and `a` is smaller. Return `[a, b]`.

#### Examples

```text
lists = [[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]]
=> [20, 24]

lists = [[1, 2, 3], [1, 2, 3], [1, 2, 3]]
=> [1, 1]
```

- 24 from list 0, 20 from list 1, 22 from list 2.

#### Constraints

- `1 ≤ k ≤ 3500`
- `1 ≤` list length `≤ 50`
- values in `[−10⁵, 10⁵]`

#### Hints

1. A range touching every list can be described by one chosen item per list: it is [min of the chosen, max of the chosen].
2. Start with every list's first item. To shrink the range, which chosen item can you usefully change?
3. Only advancing the list that holds the **minimum** can help. Keep the fronts in a heap, track the maximum, and stop when the minimum's list runs out.

#### Brute force

Try every pair of values `a ≤ b` from the input; keep the best range that meets every list.

```python
def smallest_range(lists):
    values = sorted({x for lst in lists for x in lst})
    best = None
    for a in values:
        for b in values:
            if b < a:
                continue
            if all(any(a <= x <= b for x in lst) for lst in lists):
                if best is None or (b - a, a) < (best[1] - best[0], best[0]):
                    best = [a, b]
                break                  # larger b only widens the range
    return best
```

Time: `O(V² · N)` for `V` distinct values and `N` items. Space: `O(V)`.

#### Optimized solution

K-way merge of the lists; the current range is [smallest front, largest front].

```python
import heapq

def smallest_range(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists)]
    heapq.heapify(heap)
    hi = max(lst[0] for lst in lists)       # largest front
    best = [heap[0][0], hi]
    while True:
        lo, i, j = heapq.heappop(heap)      # smallest front
        if hi - lo < best[1] - best[0]:
            best = [lo, hi]
        if j + 1 == len(lists[i]):
            return best                     # list i has nothing larger: no range can start later
        nxt = lists[i][j + 1]
        hi = max(hi, nxt)
        heapq.heappush(heap, (nxt, i, j + 1))
```

Time: `O(N log k)`. Space: `O(k)`.

#### Why it works

**Every recorded range is valid.** When a front `lo` is popped, the heap (with it) holds one item from each list, all in `[lo, hi]`, because `lo` is the smallest front and `hi` the largest (`hi` is the largest value ever pushed, and every pushed value that is no longer a front was popped, so it was at most the current minimum).

**The optimum is recorded.** Let `[a, b]` be an optimal range, and for each list `i` let `eᵢ` be its first item `≥ a`; it exists and `eᵢ ≤ b`. A list's pointer only passes an item after popping it. Consider the first pop with value `≥ a`. It happens: the algorithm stops only after popping the last item of a list, which is `≥ eᵢ ≥ a`. Before it, every popped value was `< a`, so no pointer has passed any `eᵢ`. At that pop every front is `≥ a` (the smallest front is), and no front is beyond `eᵢ`, so the fronts are exactly the `eᵢ`. The recorded range is `[lo, hi]` with `lo ≥ a` and `hi = max eᵢ ≤ b`: width at most `b − a`, so it is also optimal, and if its width equals `b − a` then `lo = a` (otherwise `hi > b`).

**Ties and stopping.** Popped values never decrease (it is a merge), and `best` is replaced only by a strictly narrower range, so among equally narrow ranges the one with the smallest start is kept. When the popped front is the last of its list, any later range would need a value from that list `≥` the current minimum, and there is none beyond it, so stopping is safe. Each item is pushed and popped once: `O(N log k)`.

### IPO: maximise capital with k projects

- Level: interview
- Patterns: Two heaps, Greedy, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/heap-patterns/#pr-heap-patterns-ipo

You start with capital `w`. Project `i` needs capital `capital[i]` to start (it is not spent) and adds `profits[i]` `≥ 0` to your capital when done. You may complete at most `k` distinct projects, one after another. Return the largest final capital.

#### Examples

```text
k = 2, w = 0, profits = [1, 2, 3], capital = [0, 1, 1]
=> 4

k = 3, w = 0, profits = [1, 2, 3], capital = [0, 1, 2]
=> 6
```

- Only project 0 is affordable (capital 0 → 1); then project 2 (1 → 4).

#### Constraints

- `1 ≤ k ≤ 10⁵`
- `0 ≤ w ≤ 10⁹`
- `1 ≤ n ≤ 10⁵`
- `0 ≤` profits[i] `≤ 10⁴`
- `0 ≤` capital[i] `≤ 10⁹`

#### Hints

1. Trying every order of projects is exponential. Which project should come first?
2. Among the projects you can afford now, taking the most profitable one never hurts. Why?
3. Sort projects by required capital; as `w` grows, move newly affordable profits into a max-heap and take the top, `k` times.

#### Brute force

Search every sequence of affordable projects up to length `k` (small inputs only).

```python
def find_max_capital(k, w, profits, capital):
    n = len(profits)
    def best(k, w, used):
        result = w
        if k == 0:
            return result
        for i in range(n):
            if not used & (1 << i) and capital[i] <= w:
                result = max(result, best(k - 1, w + profits[i], used | (1 << i)))
        return result
    return best(k, w, 0)
```

Time: `O(nᵏ)`. Space: `O(k)` recursion.

#### Optimized solution

Projects sorted by capital feed a max-heap of affordable profits; take the top `k` times.

```python
import heapq

def find_max_capital(k, w, profits, capital):
    projects = sorted(zip(capital, profits))      # by required capital
    available = []                                # max-heap of affordable profits (negated)
    i = 0
    for _ in range(k):
        while i < len(projects) and projects[i][0] <= w:
            heapq.heappush(available, -projects[i][1])
            i += 1
        if not available:
            break                                 # nothing affordable: capital cannot grow
        w -= heapq.heappop(available)             # adds the largest profit
    return w
```

Time: `O(n log n + k log n)`. Space: `O(n)`.

#### Why it works

**Greedy choice (exchange argument).** Let `g` be the most profitable project affordable with capital `w`, and take any optimal plan `o₁, …, oₜ` (`t ≤ k`). Profits are non-negative, so capital never decreases along a plan, and a project affordable earlier stays affordable later. If the plan contains `g`, move `g` to the front: `g` is affordable at `w`, and every other project now starts with at least the capital it had before (the projects that preceded `g` gain `g`'s profit earlier). If the plan does not contain `g` and `t ≥ 1`, replace `o₁` by `g`: `o₁` was affordable at `w`, so `g`'s profit `≥ o₁`'s, and every later project starts with at least as much capital. If `t = 0`, prepend `g`. In each case the plan stays feasible and its final capital does not drop, so some optimal plan starts with `g`.

**Induction.** After taking `g`, what remains is the same problem with capital `w + profit(g)`, `k − 1` projects and `g` removed, which the loop solves optimally by induction on `k`. **The code.** Sorting by capital lets the pointer `i` move each project into the heap once, at the moment it becomes affordable (capital only grows, so it stays affordable). If the heap is empty, no project will ever become affordable, so stopping early is correct.

Next chapter: [Intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md)
