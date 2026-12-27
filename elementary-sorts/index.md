---
title: "Bubble, Selection and Insertion Sort"
description: "Three simple sorts side by side: how each works, why they are quadratic, and when insertion sort still wins. With a visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/elementary-sorts/
chapter: 30
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["sorting-fundamentals","correctness-and-invariants"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Bubble, Selection and Insertion Sort

Three quadratic sorts and when insertion sort still wins.

Chapter 30 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Implement selection sort, insertion sort and bubble sort from memory, each driven by a loop invariant you can state and prove.
- Count exactly what each algorithm does (comparisons, swaps or shifts, passes) on sorted, reversed and random input, and justify each count.
- Explain why insertion sort runs in `Θ(n + I)` for `I` inversions, why it is stable, adaptive and online, and why selection sort is none of these.
- Explain why bubble sort is the slowest of the three in practice ("turtles"), even though its swap count equals insertion sort's.
- Decide when a quadratic sort is the right tool: tiny inputs, nearly sorted data, expensive writes, and the base case of hybrid sorts like Timsort.

**Builds on:**

- [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md): You need the definitions of **stable**, **in place**, **adaptive** and **online**, the **inversion** count, and the theorem that an adjacent swap removes exactly one inversion.
- [Proving Code Correct: Invariants and Induction](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md): You need loop invariants (initialization, maintenance, termination) and variants. Every algorithm here is proved with one.

## Introduction

Pick up a hand of playing cards one at a time. Most people slide each new card left past the bigger ones until it sits in place: the cards already in the hand stay sorted, and each new card is **inserted**. That is insertion sort. A different person might spread all the cards on the table, find the smallest, put it first, then find the smallest of the rest, and so on: **selection** sort. A third might sweep left to right, swapping any neighbouring pair that is out of order, and repeat the sweep until nothing changes: **bubble** sort.

All three take time proportional to `n²` on random input, so none of them sorts a million items. They are still worth mastering. They are the cleanest examples of invariant-driven code, they show how the same `Θ(n²)` hides very different real costs, and one of them, insertion sort, runs inside every fast library sort for small or nearly sorted pieces.

**Predict:** Insertion sort makes one shift per inversion. How many shifts does it make on `[5, 1, 2, 3, 4]`? And on `[2, 3, 4, 5, 1]`?

**Answer:** 4 and 4. **4 and 4.** In the first list, 5 is inverted with each of the four later items; in the second, 1 is inverted with each of the four earlier items. Insertion sort does the same work on both. Bubble sort does not: it fixes the first list in one pass but needs four passes for the second, because the small item at the end moves only one step left per pass (worked example 3).

## Selection sort: place the minimum, repeatedly

**Idea.** For `i = 0, 1, …, n − 2`: find the position `m` of the smallest item in `a[i:]` and swap `a[i]` with `a[m]`. After step `i`, positions `0 … i` hold the `i + 1` smallest items in order, and they never move again.

> **Invariant and proof**
>
> **Invariant** (at the top of the outer loop, with index `i`): `a[0:i]` is sorted, and every item in `a[0:i]` is `≤` every item in `a[i:]`. **Initialization:** `i = 0`, the prefix is empty, both claims hold vacuously. **Maintenance:** the step moves a minimum `x` of `a[i:]` to position `i`. `x` is `≥` everything in the prefix (by the invariant, it was in the suffix), so `a[0:i + 1]` is sorted; and `x ≤` everything left in `a[i + 1:]` because it was the minimum. Swapping only exchanges two items, so the list stays a permutation of the input. **Termination:** at `i = n − 1` the prefix `a[0:n − 1]` is sorted and `≤ a[n − 1]`, so the whole list is sorted. ∎

**Cost.** The inner loop compares `a[j]` with the current minimum for `j = i + 1 … n − 1`: `n − 1 − i` comparisons. Summed over `i`: `(n − 1) + (n − 2) + … + 1 = n(n − 1)/2` comparisons, **on every input**: sorted, reversed or random. Selection sort cannot notice that the list is already sorted, so it is **not adaptive**. It makes at most `n − 1` swaps (one per step), fewer than any other common sort. **Measured** for `n = 1000`: 499,500 comparisons for every input, and 991 swaps on a random permutation, 500 on a reversed one, 0 on a sorted one.

> **Selection sort is not stable**
>
> On `[2a, 2b, 1]` (two items with key 2, labelled by their input order), step 0 swaps the minimum `1` with `2a`: `[1, 2b, 2a]`. The rest is already in order, so `2b` now precedes `2a`. The long-distance swap jumped `2a` over an equal item. A stable variant moves the minimum to position `i` by **shifting** the items between right by one (exercise 2); that costs `Θ(n²)` writes and gives up selection sort's one advantage.

**When it is the right choice.** When **writes are far more expensive than reads**: sorting records on flash memory that wears with each write, or physically moving heavy objects. Selection sort guarantees at most `n − 1` swaps. (Cycle sort, from chapter 29's minimum-swaps problem, reaches the true minimum number of writes.) Otherwise it is dominated by insertion sort.

## Insertion sort: grow a sorted prefix

**Idea.** For `i = 1, …, n − 1`: take `x = a[i]`, shift each larger item of the sorted prefix `a[0:i]` one position right, and write `x` into the gap. Shifting (one write per step) is cheaper than swapping (two writes per step), and it is the version every library uses.

> **Invariant and proof**
>
> **Invariant** (top of the outer loop, index `i`): `a[0:i]` holds the **original** first `i` items, in sorted order; `a[i:]` is untouched. **Initialization:** `i = 1`; a one-item prefix is sorted. **Maintenance:** the inner loop moves right, one step each, exactly the prefix items greater than `x` (they form a contiguous block at the end of the sorted prefix), and stops at the first item `≤ x` or at the left end. Writing `x` into the gap leaves everything left of it `≤ x` and everything right of it `> x`: `a[0:i + 1]` is the original first `i + 1` items, sorted. **Termination:** at `i = n` the whole list is sorted. ∎

**Exact cost.** When `x = a[i]` is inserted, the items it passes are exactly the earlier items greater than `x`: the inversions `(j, i)` ending at `i`. So the **total number of shifts is the inversion count `I`**, and each inner loop makes one more comparison than its shifts unless it runs off the left end. Hence `I ≤` comparisons `≤ I + (n − 1)`, and the running time is `Θ(n + I)`.

- **Best case** (sorted input, `I = 0`): `n − 1` comparisons, 0 shifts: `Θ(n)`. Measured: 999 comparisons for `n = 1000`.
- **Worst case** (reversed, `I = n(n − 1)/2`): `n(n − 1)/2` comparisons and shifts: `Θ(n²)`. Measured: 499,500 of each.
- **Average case** (random permutation, `E[I] = n(n − 1)/4` from chapter 29): about `n²/4` comparisons and shifts: `Θ(n²)`, half the worst case. Measured: 251,387 comparisons and 250,393 shifts (= the inversions) for `n = 1000`.
- **Nearly sorted** input, where every item is within `k` positions of its final place: each item has at most `k` inversions to its left, so `I ≤ nk` and the time is `O(nk)`, linear for constant `k` (practice problem 3).

**Properties.** **Stable:** an item only passes items strictly greater than it (`a[j] > x`, not `>=`), so equal items never cross. **In place:** one temporary variable. **Adaptive:** `Θ(n + I)`. **Online:** it never looks at `a[i + 1:]` before finishing `a[0:i + 1]`, so it can sort a stream, keeping the prefix sorted as items arrive.

> **Binary insertion sort**
>
> The insertion point can be found by binary search in the sorted prefix (`bisect.bisect_right`, which keeps it stable), cutting comparisons to `O(n log n)`. The shifts are still `I`, so the time stays `Θ(n²)` in the worst case. It pays off when comparisons are expensive (Python objects with a slow `__lt__`) and the shift is a fast block move: with slice assignment, **measured** 0.041 s for 4,000 random items against 0.57 s for the plain loop. Timsort uses binary insertion sort to extend short runs.

## Bubble sort: swap neighbours until nothing changes

**Idea.** A **pass** walks `j = 0 … n − 2` and swaps `a[j]` and `a[j + 1]` whenever `a[j] > a[j + 1]`. The largest item is carried ("bubbles") to the end in the first pass, the second largest in the second, and so on. **Early exit:** if a pass makes no swap, the list is sorted and we stop.

> **Invariant and proof**
>
> **Inner invariant** (during a pass, before comparing at `j`): `a[j]` is a maximum of `a[0:j + 1]`. It holds at `j = 0`, and the compare-and-swap keeps the larger of `a[j], a[j + 1]` at `j + 1`. So after the pass, a maximum of the unsorted part sits at its last position. **Outer invariant** (after `p` passes): the last `p` positions hold the `p` largest items in sorted order, so pass `p + 1` need only scan `a[0:n − p]`. After `n − 1` passes the list is sorted. **Early exit is correct:** a pass with no swaps found `a[j] ≤ a[j + 1]` for every adjacent pair it checked, and the rest is already final, so the list is sorted. ∎

**Cost.** Swaps: every swap is an adjacent swap of an inverted pair, so (by chapter 29) there are exactly `I` swaps, the same as insertion sort's shifts. Comparisons: pass `p` compares `n − p` pairs, so up to `n(n − 1)/2`. Best case (sorted): one pass, `n − 1` comparisons, `Θ(n)`. Worst and average: `Θ(n²)`. It is **stable** (only strictly greater items are swapped) and **in place**.

> **Rabbits and turtles: why bubble sort is slow**
>
> A large item near the front (a "rabbit") is carried to its place in one pass. A small item near the end (a "turtle") moves only **one position left per pass**, so a single turtle at the end of an otherwise sorted list forces `n − 1` passes and about `n²/2` comparisons. Insertion sort moves that item home in one inner loop. **Measured** on 10,000 sorted items with 10 random pairs swapped: insertion sort 0.013 s, bubble sort 4.07 s, 300 times slower, with the same number of swaps. The difference is comparisons: bubble sort re-scans the whole unsorted part every pass.

The exact pass count is known: bubble sort with early exit makes `min(M + 1, n − 1)` passes, where `M` is the largest number of larger items standing before any single item (the mastery challenge proves it). Variants reduce the waste: remembering the position of the last swap (everything after it is final), or **cocktail shaker sort**, which alternates left-to-right and right-to-left passes so turtles also move fast. None of them changes the `Θ(n²)` average. Bubble sort survives as a teaching example and in one real niche: checking whether data is sorted and fixing a few adjacent swaps (for example, re-sorting particles by depth each frame in graphics, where they barely move).

## The three side by side: theory and measurement

`I` is the number of inversions: 0 for sorted input, `n(n − 1)/2` for reversed, `n(n − 1)/4` on average.

|  | Selection | Insertion | Bubble (early exit) |
| --- | --- | --- | --- |
| comparisons, any input | `n(n − 1)/2` always | `I` to `I + n − 1` | up to `n(n − 1)/2`; `n − 1` if sorted |
| swaps / shifts | `≤ n − 1` swaps | `I` shifts (1 write each) | `I` swaps (2 writes each) |
| best case | `Θ(n²)` | `Θ(n)` | `Θ(n)` |
| average, worst | `Θ(n²)` | `Θ(n²)` | `Θ(n²)` |
| stable | no | yes | yes |
| adaptive | no | yes, `Θ(n + I)` | partly (turtles) |
| online | no | yes | no |
| extra space | `O(1)` | `O(1)` | `O(1)` |

Measured in CPython 3.13, pure-Python loops. Doubling `n` multiplies the quadratic sorts' time by about 4, as `Θ(n²)` predicts. On sorted input of 4,000 items: selection 0.49 s (it cannot tell), insertion 0.0007 s, bubble 0.0003 s.

| `n` (random) | selection | insertion | bubble | binary insertion | `sorted` |
| --- | --- | --- | --- | --- | --- |
| 1,000 | 0.035 s | 0.031 s | 0.073 s | 0.003 s | 0.0002 s |
| 2,000 | 0.126 s | 0.125 s | 0.297 s | 0.010 s | 0.0004 s |
| 4,000 | 0.49 s | 0.57 s | 1.16 s | 0.041 s | 0.0009 s |

**Theory against practice.** All three are `Θ(n²)` on average, yet bubble sort is about twice as slow as the others: it makes the same `≈ n²/4` exchanges as insertion sort, but each costs a full swap, and it compares about `n²/2` pairs. Selection sort makes `n²/2` comparisons but almost no writes; insertion sort makes about `n²/4` of each. In Python, where every comparison and write is an interpreted bytecode, these constant factors decide the ranking.

## When a quadratic sort is the right tool

- **Tiny inputs.** For small `n`, `n²` with a tiny constant beats `n log n` with recursion and buffer overhead. **Measured** (pure Python, random floats): insertion sort 3.4 µs vs merge sort 10.1 µs at `n = 8`, 34 µs vs 50 µs at `n = 32`, but 134 µs vs 112 µs at `n = 64`. The crossover is near 50 here; compiled libraries place it between 16 and 64.
- **Hybrid sorts.** So fast sorts switch to insertion sort for small pieces: Timsort extends runs shorter than its minimum run length (32 to 64) with binary insertion sort; introsort (C++ `std::sort`) finishes subarrays of 16 or fewer with insertion sort; Java's dual-pivot quicksort uses insertion sort below 47 elements.
- **Nearly sorted data.** A sorted list with a few appended items, a log that is almost in timestamp order, a leaderboard after one score changes: `Θ(n + I)` is close to linear.
- **Streams** of items that must stay sorted as they arrive (insertion sort is online), as long as the total stays small. For many items use a balanced tree or `bisect.insort`, whose search is `O(log n)` even though the shift is `O(n)`.
- **Expensive writes:** selection sort's `n − 1` swaps.
- **Simplicity and memory:** no recursion, `O(1)` extra space, a few lines that are easy to verify, which matters in embedded code.

**When not to.** Anything with more than a few thousand items in random order: `10⁵` random items would take insertion sort about 6 minutes in pure Python (`n²/4 = 2.5 × 10⁹` steps) and `sorted` about 0.03 s. Use `sorted`/`list.sort` unless a problem asks you to implement a sort or exploits one of the cases above.

## Shell sort: insertion sort with long jumps

*Advanced/Optional*

Insertion sort is slow because each shift removes only one inversion. **Shell sort** (Donald Shell, 1959) first runs insertion sort on items `g` apart (a "`g`-sort") for a decreasing sequence of **gaps** `g`, ending with `g = 1`, which is plain insertion sort. A long-gap pass moves an item far in one step, removing many inversions at once, so the final pass has little left to do.

- **Correct for any gap sequence ending in 1**, because the last pass is a full insertion sort. The other passes only change how much work remains.
- A `g`-sorted list stays `g`-sorted after an `h`-sort (a theorem of Knuth), so the passes do not undo each other.
- **Gaps decide the complexity.** Halving (`n/2, n/4, …`) is `Θ(n²)` worst case; Knuth's `1, 4, 13, 40, …` (`3g + 1`) is `O(n^1.5)`; Pratt's `2ⁱ3ʲ` gives `Θ(n log² n)`. No sequence is known to reach `O(n log n)`, and the best sequences (Ciura: 1, 4, 10, 23, 57, 132, 301, 701, 1750) were found experimentally.
- **Measured** on `10⁵` random floats: Ciura 3.74 million comparisons in 0.86 s, Knuth 3.90 million, halving 4.43 million; plain insertion sort on just `10⁴` items took 3.59 s.
- It is in place, not stable (long jumps cross equal items), and still used where code size and memory matter: embedded systems, small C libraries (uClibc's `qsort`), and the block sorter of `bzip2` for small groups.

## See it

*Interactive figure on the page: Step through the three quadratic sorts. Run *Already sorted* and then *Reversed* in each, and compare the counters before reading the explanation of why they differ.*

```text
array: [1, 2, 4, 5, 3]
highlighted indexes: 0, 1
```

Selection sort on `[5, 2, 4, 1, 3]` after two steps: the highlighted prefix holds the two smallest items and is final.

```text
array: [2, 4, ·, 5, 6]
gap -> index 2
highlighted indexes: 3, 4
```

Insertion sort inserting `x = 3` (taken out of index 4) into the sorted prefix `[2, 4, 5, 6]`: 6 and 5 have shifted right, leaving a gap. Next 4 shifts, the loop stops at 2, and 3 fills the gap at index 1.

```text
array: [2, 3, 4, 5, 1]
highlighted indexes: 4
```

A turtle: one small item at the end. Insertion sort fixes it with one inner loop (4 shifts); bubble sort needs 4 passes, moving it one step per pass.

## The code

### Listing 1: Selection sort

```python
def selection_sort(a):
    """Sort list a in place. At most n - 1 swaps; not stable."""
    n = len(a)
    for i in range(n - 1):
        m = i                          # index of the smallest item seen in a[i:]
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]    # place the minimum at position i
    return a

print(selection_sort([5, 2, 4, 1, 3]))   # [1, 2, 3, 4, 5]
print(selection_sort([]))                # []
```

- Line 4: Position `i` is the next slot to fill. The loop stops at `n − 2`: when `n − 1` slots hold the smallest items, the last one is automatically the largest.
- Lines 5–8: Scan the unsorted suffix for its minimum. Strict `<` keeps the **first** minimum, which does not make the sort stable (the swap does the damage), but it avoids needless swaps between equal items.
- Lines 9–10: One swap per step at most. After it, the invariant holds for `i + 1`: the prefix is sorted and no larger than anything after it.
- Line 11: Returning the list is a convenience for tests; the sort itself is in place, like `list.sort`.

### Listing 2: Insertion sort (shifting, not swapping)

```python
def insertion_sort(a):
    """Sort list a in place. Stable, adaptive: Theta(n + inversions)."""
    for i in range(1, len(a)):
        x = a[i]                       # the item to insert
        j = i - 1
        while j >= 0 and a[j] > x:     # strict >: equal items never cross
            a[j + 1] = a[j]            # shift the larger item right
            j -= 1
        a[j + 1] = x                   # drop x into the gap
    return a

print(insertion_sort([4, 2, 5, 1]))      # [1, 2, 4, 5]
pairs = [(2, 'a'), (1, 'b'), (2, 'c'), (1, 'd')]
print(insertion_sort(pairs[:]) == sorted(pairs))   # True
```

- Line 3: The prefix `a[0:i]` is sorted at the top of every iteration (a one-item prefix is sorted, so start at `i = 1`).
- Lines 4–5: Copy the item out: its slot `a[i]` becomes free and the shifts can overwrite it. `j` walks left through the sorted prefix.
- Lines 6–8: The guard `j >= 0` must come first (short-circuit `and`): otherwise `a[-1]` would silently read the **last** item in Python. Each iteration moves one larger item right: one write, where a swap would need two. The loop runs exactly once per inversion that `x` forms with earlier items.
- Line 9: The loop stopped at an item `≤ x` (or ran off the left end); position `j + 1` is the gap. Everything left of it is `≤ x`, everything right of it `> x`.
- Lines 12–14: Stability check on tuples: insertion sort compares whole tuples here, so this checks correctness. A key-based stability check is in worked example 2.

### Listing 3: Bubble sort with early exit and a shrinking range

```python
def bubble_sort(a):
    """Sort list a in place. Stable; Theta(n) on sorted input."""
    end = len(a) - 1                   # compare pairs (j, j + 1) with j < end
    while end > 0:
        last_swap = 0
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                last_swap = j          # a[j + 1:] is now final
        end = last_swap                # no swap at all: end = 0, stop
    return a

print(bubble_sort([5, 1, 4, 2, 8]))     # [1, 2, 4, 5, 8]
print(bubble_sort([1, 2, 3]))           # [1, 2, 3], one pass
```

- Lines 3–4: `end` bounds the unsorted part: pairs at `j < end` still need checking. The loop ends when nothing is left to compare.
- Lines 6–9: One pass. A swap only exchanges an inverted adjacent pair (strict `>` keeps it stable), so each swap removes exactly one inversion.
- Lines 9–10: Improvement over the textbook "shrink by one": no swap happened after position `last_swap`, so `a[last_swap + 1:]` is sorted and holds the largest items. The next pass stops there. A pass with no swaps sets `end = 0`: that is the early exit.

### Listing 4: Counting the work, to check the analysis

```python
import random

def count_selection(a):
    a, comps, swaps = a[:], 0, 0
    for i in range(len(a) - 1):
        m = i
        for j in range(i + 1, len(a)):
            comps += 1
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]
            swaps += 1
    return comps, swaps

def count_insertion(a):
    a, comps, shifts = a[:], 0, 0
    for i in range(1, len(a)):
        x, j = a[i], i - 1
        while j >= 0:
            comps += 1
            if a[j] <= x:
                break
            a[j + 1] = a[j]
            shifts += 1
            j -= 1
        a[j + 1] = x
    return comps, shifts

def inversions(a):
    return sum(a[i] > a[j] for i in range(len(a)) for j in range(i + 1, len(a)))

random.seed(1)
n = 1000
r = random.sample(range(n), n)
print(count_selection(r), count_insertion(r), inversions(r))
# (499500, 991) (251387, 250393) 250393
print(count_insertion(list(range(n))), count_insertion(list(range(n, 0, -1))))
# (999, 0) (499500, 499500)
```

- Lines 3–14: Selection sort with counters. The comparison count does not depend on the data at all: `n(n − 1)/2 = 499,500` for `n = 1000`.
- Lines 16–28: Insertion sort with counters; the loop is rewritten with an explicit `break` so each comparison is counted once.
- Lines 30–31: The `O(n²)` definition of the inversion count, as a reference. (Merge sort counts them in `O(n log n)`: [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md).)
- Lines 33–39: The output confirms the analysis: shifts = inversions = 250,393, close to `n(n − 1)/4 = 249,750`; comparisons are between `I` and `I + n − 1`; sorted input costs `n − 1` comparisons; reversed input costs `n(n − 1)/2` of each.

### Listing 5: Binary insertion sort and a stability check

```python
from bisect import bisect_right

def binary_insertion_sort(a, key=lambda x: x):
    """Stable. O(n log n) comparisons, but still Theta(n^2) moves."""
    keys = []                          # keys of the sorted prefix
    for i in range(len(a)):
        x, k = a[i], key(a[i])
        pos = bisect_right(keys, k)    # after equal keys: stable
        keys.insert(pos, k)
        a[pos + 1:i + 1] = a[pos:i]    # shift the block right in one step
        a[pos] = x
    return a

cards = ['3S', '1H', '3H', '2C', '1S']
print(binary_insertion_sort(cards[:], key=lambda c: c[0]))
# ['1H', '1S', '2C', '3S', '3H']: equal numbers keep input order
```

- Line 5: A parallel list of keys, so `bisect` compares keys (Python 3.10+ can pass `key=` to `bisect` directly).
- Lines 8–9: `bisect_right` returns the position **after** all equal keys, so a new item goes behind its equals: stability. `bisect_left` would put it in front of them and break stability.
- Lines 10–11: Slice assignment moves the block `a[pos:i]` one step right as a single C-level memory move. It is still `O(i)` work, which is why the worst case stays quadratic, but with a much smaller constant than a Python loop.
- Lines 14–16: Cards sorted by number only: `3S` stays before `3H` and `1H` before `1S`, as in the input.

### Listing 6: Shell sort with Ciura's gaps [Advanced]

```python
def shell_sort(a):
    """In place, not stable. Gaps found experimentally by Ciura (2001)."""
    gaps = [1750, 701, 301, 132, 57, 23, 10, 4, 1]
    n = len(a)
    for g in gaps:
        if g >= n:
            continue
        for i in range(g, n):          # insertion sort on items g apart
            x, j = a[i], i
            while j >= g and a[j - g] > x:
                a[j] = a[j - g]
                j -= g
            a[j] = x
    return a

import random
random.seed(2)
data = [random.random() for _ in range(10000)]
print(shell_sort(data[:]) == sorted(data))   # True
```

- Line 3: Decreasing gaps ending in 1. For lists far longer than `10⁵`, extend the sequence by multiplying by about 2.25.
- Lines 8–13: This is the insertion sort of listing 2 with every `1` replaced by `g`: it sorts each of the `g` interleaved sublists `a[r::g]`. When `g = 1` it is exactly insertion sort, so correctness does not depend on the other gaps.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| selection sort | `Θ(n²)` | `Θ(n²)` | `Θ(n²)` | `O(1)` | Exactly `n(n − 1)/2` comparisons on every input (the scan for the minimum cannot stop early); at most `n − 1` swaps. |
| insertion sort | `Θ(n)` (sorted) | `Θ(n²)`, about `n²/4` shifts | `Θ(n²)` (reversed) | `O(1)` | Shifts = inversions `I`, comparisons between `I` and `I + n − 1`: `Θ(n + I)`. `I` is 0, `n(n − 1)/4` on average, `n(n − 1)/2` at most. |
| bubble sort, early exit | `Θ(n)` (sorted: one pass) | `Θ(n²)` | `Θ(n²)` | `O(1)` | Swaps = `I` (each removes one inversion). Pass `p` compares up to `n − p` pairs; a turtle forces `n − 1` passes. |
| insertion sort, every item within `k` of its place | – | – | `O(nk)` | `O(1)` | Each item has at most `k` larger items before it, so `I ≤ nk`. |
| binary insertion sort | `Θ(n log n)` comparisons | – | `O(n log n)` comparisons, `Θ(n²)` moves | `O(1)` | Binary search finds the slot in `O(log i)`; shifting the block is still `O(i)`. |
| Shell sort (Ciura / Knuth gaps) | – | about `n^1.3` (measured) | `O(n^1.5)` for Knuth's gaps | `O(1)` | Long-gap passes remove many inversions per move; the proven bounds depend on the gap sequence. |

**Theory against practice.** The three sorts share `Θ(n²)`, but measured times differ by 2× (bubble sort's extra comparisons and two-write swaps) and by 300× on nearly sorted data with turtles. For small `n` the `n²` term is not the whole story: insertion sort beats merge sort below about 50 items in pure Python, which is why real sorts use it for small pieces.

## Worked examples

### Selection sort, step by step

Trace selection sort on `[5, 2, 4, 1, 3]`. Count comparisons and swaps.

**Step 1.** **`i = 0`:** the minimum of `[5, 2, 4, 1, 3]` is 1 at index 3 (4 comparisons). Swap with 5.

```text
array: [1, 2, 4, 5, 3]
highlighted indexes: 0
```

**Step 2.** **`i = 1`:** the minimum of `[2, 4, 5, 3]` is 2, already in place (3 comparisons, no swap).

```text
array: [1, 2, 4, 5, 3]
highlighted indexes: 0, 1
```

**Step 3.** **`i = 2`:** the minimum of `[4, 5, 3]` is 3 at index 4 (2 comparisons). Swap with 4.

```text
array: [1, 2, 3, 5, 4]
highlighted indexes: 0, 1, 2
```

**Step 4.** **`i = 3`:** the minimum of `[5, 4]` is 4 (1 comparison). Swap. The last item is automatically the largest.

```text
array: [1, 2, 3, 4, 5]
highlighted indexes: 0, 1, 2, 3, 4
```

**Step 5.** **Totals:** `4 + 3 + 2 + 1 = 10 = 5 · 4/2` comparisons, 3 swaps. The same 10 comparisons would be made on `[1, 2, 3, 4, 5]`.

**Takeaway:** Selection sort always makes `n(n − 1)/2` comparisons and at most `n − 1` swaps; after step `i`, positions `0 … i` are final.

### Insertion sort keeps equal keys in order

Sort the cards `3♠ 1♥ 3♥ 2♣` by number with insertion sort. Show each insertion and confirm the result is stable.

**Step 1.** **Insert 1♥:** 3♠ > 1, shift it; left end reached. `1♥ 3♠ 3♥ 2♣` (1 shift).

```text
array: [1♥, 3♠, 3♥, 2♣]
highlighted indexes: 0, 1
```

**Step 2.** **Insert 3♥:** 3♠ > 3 is **false**, so the loop stops at once: 3♥ stays behind 3♠ (0 shifts).

```text
array: [1♥, 3♠, 3♥, 2♣]
highlighted indexes: 0, 1, 2
```

**Step 3.** **Insert 2♣:** shift 3♥ and 3♠ (both > 2), stop at 1♥. `1♥ 2♣ 3♠ 3♥` (2 shifts).

```text
array: [1♥, 2♣, 3♠, 3♥]
highlighted indexes: 0, 1, 2, 3
```

**Step 4.** **Check:** 3 shifts in total, and the input has 3 inversions (3♠ with 1♥ and 2♣, 3♥ with 2♣). 3♠ is still before 3♥: stable. If the loop test were `a[j] >= x`, inserting 3♥ would shift 3♠ and swap the two threes.

**Takeaway:** Strict `>` in the inner loop is what makes insertion sort stable; the shift count equals the inversion count.

### Rabbits and turtles in bubble sort

Run bubble sort (early exit) on `[5, 1, 2, 3, 4]` and on `[2, 3, 4, 5, 1]`. Both have 4 inversions. Count passes and comparisons, and compare with insertion sort.

**Step 1.** **`[5, 1, 2, 3, 4]`, pass 1:** 5 is carried right by four swaps: `[1, 2, 3, 4, 5]` (4 comparisons). Pass 2 compares the remaining 3 pairs and finds no swap: 2 passes, 7 comparisons. The rabbit moves home in one pass.

```text
array: [1, 2, 3, 4, 5]
```

**Step 2.** **`[2, 3, 4, 5, 1]`, pass 1:** only the last pair swaps: `[2, 3, 4, 1, 5]`. The 1 moved one step left.

```text
array: [2, 3, 4, 1, 5]
highlighted indexes: 3
```

**Step 3.** **Passes 2, 3, 4:** `[2, 3, 1, 4, 5]`, `[2, 1, 3, 4, 5]`, `[1, 2, 3, 4, 5]`. The turtle needs 4 passes: `4 + 3 + 2 + 1 = 10` comparisons, the maximum for `n = 5`, for only 4 swaps.

```text
array: [1, 2, 3, 4, 5]
highlighted indexes: 0
```

**Step 4.** **Insertion sort on both:** 4 shifts each. On the turtle list, inserting 3, 4 and 5 costs one comparison each, and inserting 1 shifts 5, 4, 3, 2 in one inner loop of 4 comparisons: 7 in total.

**Takeaway:** Bubble sort moves an item left by only one position per pass, so a small item near the end costs `n − 1` passes. Same swaps as insertion sort, far more comparisons.

### Which elementary sort, and why?

Pick a sort for each case and justify it with a count: (a) 50,000 log lines already sorted by time except that about 20 lines arrived up to 5 positions late; (b) 200 large records stored on flash memory, where each write costs 1,000 times a read; (c) a list that grows by one item at a time and must stay sorted after every arrival, at most 300 items; (d) 10⁶ random integers.

**Step 1.** **(a) Insertion sort.** Each late line has at most 5 larger lines before it, so `I ≤ 20 × 5 = 100`, and the cost is about `n + I ≈ 50,100` steps: linear. Bubble sort could need up to 6 passes here (each late line must move up to 5 steps left), about `6 × 50,000` comparisons, and in general a turtle that is far from home costs a pass per position.

**Step 2.** **(b) Selection sort.** At most 199 swaps (398 writes) against `n(n − 1)/2 = 19,900` comparisons. Insertion sort on random data makes about `n²/4 ≈ 10,000` shifts, each a write: roughly 25 times more write cost. Writes dominate, so the extra comparisons are cheap.

**Step 3.** **(c) Insertion sort, online.** Each arrival is one inner loop over the sorted list: `O(n)`, at most 300 steps. In Python, `bisect.insort` does the same with a binary search and a C-level shift. Re-sorting the whole list after each arrival would cost `O(n log n)` each time (Timsort would detect the long run, but still scan it).

**Step 4.** **(d) None of them.** `n²/4 = 2.5 × 10¹¹` steps. Use `sorted` (Timsort, `O(n log n)`, well under a second), or a counting/radix sort if the integers are small ([Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)).

**Takeaway:** Choose by counting what the input forces: inversions for insertion sort, writes for selection sort, and `n²` alone rules all three out at large `n`.

## Mistakes and edge cases

### Testing `a[j] > x` before `j >= 0`

`while a[j] > x and j >= 0` evaluates `a[-1]` when `j` reaches −1. In Python that is the **last** item, not an error, so the loop may continue or stop for the wrong reason, and `a[j + 1] = x` can overwrite `a[0]` incorrectly. Put the bound check first: `while j >= 0 and a[j] > x`.

### Using `>=` and losing stability

In insertion sort or bubble sort, `a[j] >= x` (or swapping on `>=`) moves an item past its equals: still sorted, no longer stable, and with extra work. Use strict `>`.

### Swapping inside selection sort's scan

Swapping every time a smaller item is found ("swap a[i] with a[j] if a[j] < a[i]") still sorts, but makes up to `n²/2` swaps and scrambles the suffix. Remember the index `m` of the minimum and swap once per step.

### "All `Θ(n²)` sorts are equally slow"

Asymptotic class hides both constants and adaptivity. Insertion sort is `Θ(n)` on sorted input and `O(nk)` on `k`-sorted input; selection sort is `Θ(n²)` always; bubble sort was measured 300 times slower than insertion sort on nearly sorted data with a few far-moved items.

### "Binary insertion sort is O(n log n)"

Only its **comparisons** are. Each insertion still shifts up to `i` items, so a reversed input costs `n(n − 1)/2` moves: `Θ(n²)` time. It is faster in practice because the shift is a block move.

### Empty, single-item, all-equal and already sorted lists

All three loops must do nothing on `[]` and `[x]` (`range(1, 0)` and `range(-1)` are empty). On all-equal input, insertion and bubble sort make `n − 1` comparisons and no moves; selection sort still makes `n(n − 1)/2` comparisons. Bubble sort without early exit makes `n(n − 1)/2` comparisons even on sorted input.

### Reaching for bubble sort when asked to "implement a sort"

If an interviewer asks for a simple sort, write insertion sort and say why: stable, in place, `Θ(n)` on sorted input, the standard small-case sort inside library sorts. If they ask for a fast sort, the answer is merge sort, quick sort or heap sort, not an elementary one. Always state the complexity in terms of `n` **and** inversions when nearly sorted input is mentioned.

## Summary

- **Selection sort:** put the minimum of the suffix at position `i`. Invariant: the prefix is sorted and `≤` the suffix. Always `n(n − 1)/2` comparisons, at most `n − 1` swaps; not stable, not adaptive. Use it only when writes are expensive.
- **Insertion sort:** insert `a[i]` into the sorted prefix by shifting larger items right. Shifts = inversions `I`; time `Θ(n + I)`: `Θ(n)` sorted, `Θ(n²)` average and worst, `O(nk)` if every item is within `k` of its place. Stable (strict `>`), in place, adaptive, online.
- **Bubble sort:** swap inverted neighbours in passes; the maximum bubbles to the end each pass. Swaps = `I`, best case `Θ(n)` with early exit, but turtles move one step per pass, so it is the slowest of the three in practice.
- Loop guards: `while j >= 0 and a[j] > x`, bound first. Strict comparisons keep insertion and bubble sort stable.
- Measured (pure Python, random): selection 0.49 s, insertion 0.57 s, bubble 1.16 s for 4,000 items; `sorted` 0.0009 s. On nearly sorted data with far-moved items, bubble sort was 300× slower than insertion sort.
- Binary insertion sort cuts comparisons to `O(n log n)` but not moves: still `Θ(n²)`. Shell sort ([Advanced]) inserts with long gaps first: about `n^1.3` comparisons measured with Ciura's gaps.
- Insertion sort is the small-case sort inside Timsort, introsort and Java's sort (below 16 to 64 items), and the right choice for tiny, nearly sorted or streaming input. For anything large and random, use `sorted`.

### Templates

#### Insertion sort

```python
for i in range(1, len(a)):
    x, j = a[i], i - 1
    while j >= 0 and a[j] > x:
        a[j + 1] = a[j]
        j -= 1
    a[j + 1] = x
```

#### Selection sort

```python
for i in range(len(a) - 1):
    m = min(range(i, len(a)), key=a.__getitem__)   # index of the minimum
    a[i], a[m] = a[m], a[i]
```

#### Keep a list sorted as items arrive

```python
from bisect import insort
items = []
for x in stream:
    insort(items, x)       # O(log n) search + O(n) shift; stable (after equals)
```

## Practice problems

### Selection sort in place

- Level: beginner
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/elementary-sorts/#pr-elementary-sorts-selection-in-place

Sort the list `nums` in ascending order **in place** using selection sort, and return the number of swaps made (count a swap only when the minimum is not already at position `i`).

#### Examples

```text
nums = [5, 2, 4, 1, 3]
=> 3 (nums becomes [1, 2, 3, 4, 5])

nums = [1, 2, 3]
=> 0
```

- Worked example 1.

#### Constraints

- `0 ≤ n ≤ 1000`
- Do not use `sorted`, `sort`, `min` or a second list.

#### Hints

1. Position `i` should receive the smallest item of `nums[i:]`.
2. Track the **index** of the minimum while scanning, not its value; swap once after the scan.

#### Brute force

Lean on built-ins: at each step copy the suffix `nums[i:]`, find its minimum with `min` and its position with `index`. Same result, but every step allocates a new list, and three passes over the suffix replace one.

```python
def selection_sort_count(nums):
    swaps = 0
    for i in range(len(nums) - 1):
        rest = nums[i:]                      # a copy: O(n - i) memory
        m = i + rest.index(min(rest))        # first minimum
        if m != i:
            nums[i], nums[m] = nums[m], nums[i]
            swaps += 1
    return swaps
```

Time: `O(n²)`, with about three times the work of one scan. Space: `O(n)` for each slice.

#### Optimized solution

Classic selection sort: scan `nums[i:]` for the index of the minimum, swap it into position `i` if it is elsewhere.

```python
def selection_sort_count(nums):
    swaps = 0
    n = len(nums)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            if nums[j] < nums[m]:
                m = j
        if m != i:
            nums[i], nums[m] = nums[m], nums[i]
            swaps += 1
    return swaps
```

Time: `Θ(n²)`: exactly `n(n − 1)/2` comparisons. Space: `O(1)`.

#### Why it works

Invariant: before step `i`, `nums[:i]` is sorted and no larger than any item of `nums[i:]`. Moving a minimum of the suffix to position `i` keeps it true; at `i = n − 1` the list is sorted (deep dive, selection sort). Each step swaps at most once, so `swaps` `≤ n − 1`. The brute force shows why the in-place version matters: it needs a second list of size `n`.

### Insertion sort on a linked list

- Level: easy
- Patterns: Linked-list surgery, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/elementary-sorts/#pr-elementary-sorts-insertion-sort-list

Given the head of a singly linked list, sort it in ascending order with insertion sort and return the new head. Reuse the existing nodes (do not create a node per value).

#### Examples

```text
head = [4, 2, 1, 3]
=> [1, 2, 3, 4]

head = [-1, 5, 3, 4, 0]
=> [-1, 0, 3, 4, 5]
```

#### Constraints

- `0 ≤ n ≤ 5000`
- `−5000 ≤ val ≤ 5000`

#### Hints

1. Keep a separate sorted list, starting empty, behind a **dummy** head node so inserting at the front is not a special case.
2. Detach each node from the input, walk the sorted list from the dummy to find the last node with value `≤` the new value, and splice the node in after it.
3. A singly linked list cannot be walked backwards, so you search the sorted part from the front, not from the back as in the array version.

#### Brute force

Copy the values into a Python list, sort it, and write the values back into the nodes in order.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    head = None
    for v in reversed(vals):
        head = ListNode(v, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def insertion_sort_list(head):
    vals = to_list(head)
    vals.sort()
    node = head
    for v in vals:
        node.val = v
        node = node.next
    return head
```

Time: `O(n log n)`. Space: `O(n)` for the copy; also changes values instead of moving nodes, which is not allowed when nodes carry other data.

#### Optimized solution

Build a sorted list behind a dummy head: take each node off the input and splice it in after the last sorted node with a value `≤` its own.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    head = None
    for v in reversed(vals):
        head = ListNode(v, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def insertion_sort_list(head):
    dummy = ListNode()                 # dummy.next is the sorted list
    while head:
        node, head = head, head.next   # detach the next input node
        prev = dummy
        while prev.next and prev.next.val <= node.val:
            prev = prev.next           # stop after the last value <= node.val
        node.next = prev.next          # splice node after prev
        prev.next = node
    return dummy.next
```

Time: `O(n²)` worst case; `O(n)` if the input is in **decreasing** order. Space: `O(1)`.

#### Why it works

**Invariant:** `dummy.next` is a sorted list of exactly the nodes already taken from the input, and equal values are in input order. The inner loop stops at the first sorted node with a value `>` `node.val` (or the end), so splicing there keeps the list sorted. Using `<=` places a new node **after** its equals, so the sort is stable. Every node is moved, none is created.

**Adaptivity flips.** Because the search starts at the front, an input in increasing order is the worst case (each node walks to the end: `n²/2` steps) and a decreasing input is the best (each node goes to the front). An optimization keeps a pointer to the last inserted node and starts from it when the new value is not smaller, which makes sorted input linear. For long lists, merge sort is `O(n log n)` with `O(1)` extra memory on lists ([Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md)).

### Sort a nearly sorted array

- Level: medium
- Patterns: Top-K with a heap, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/elementary-sorts/#pr-elementary-sorts-k-sorted

Every item of `nums` is at most `k` positions away from where it belongs in sorted order. Return the sorted list. Aim for better than `O(n log n)` when `k` is small.

#### Examples

```text
nums = [6, 5, 3, 2, 8, 10, 9], k = 3
=> [2, 3, 5, 6, 8, 9, 10]

nums = [2, 1, 4, 3, 6, 5], k = 1
=> [1, 2, 3, 4, 5, 6]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ k < n`
- The input really is `k`-sorted.

#### Hints

1. How many inversions can an item have with earlier items, if it is at most `k` positions from its place?
2. Insertion sort is therefore `O(nk)`. Can you do `O(n log k)`?
3. The smallest remaining item is always among the next `k + 1` unplaced items. Keep those in a min-heap.

#### Brute force

Ignore the structure and sort.

```python
def sort_k_sorted(nums, k):
    return sorted(nums)
```

Time: `O(n log n)` (Timsort is in fact adaptive and fast here, but the guarantee is `n log n`). Space: `O(n)`.

#### Optimized solution

A min-heap of the first `k + 1` items; repeatedly pop the minimum into the output and push the next input item.

```python
import heapq

def sort_k_sorted(nums, k):
    heap = nums[:k + 1]
    heapq.heapify(heap)
    out = []
    for x in nums[k + 1:]:
        out.append(heapq.heappushpop(heap, x))   # push x, pop the minimum
    while heap:
        out.append(heapq.heappop(heap))
    return out
```

Time: `O(n log k)`. Space: `O(k)` for the heap (plus the output).

#### Why it works

**Insertion sort is `O(nk)`.** Let `y` stand before `x` (positions `i_y < i_x`) with `y > x`, so in sorted order `y` comes after `x`: `p_y > p_x`. Both are within `k` of their sorted places, so `i_y ≥ p_y − k > p_x − k ≥ i_x − 2k`. Every larger item before `x` therefore lies among the `2k` positions just before `x`: each item has at most `2k` inversions to its left, `I ≤ 2kn`, and insertion sort runs in `Θ(n + I) = O(nk)`.

**Heap correctness.** The item that belongs at output position `t` stands at some input position `≤ t + k`. When we pop for position `t`, the heap holds every not-yet-output item among input positions `0 … t + k`, so it contains that item, and since everything still unplaced is `≥` it, it is the heap minimum. Each push and pop costs `O(log k)`, so the total is `O(n log k)`: for `k = 10` and `n = 10⁵`, about `3.5 × 10⁵` steps instead of `1.7 × 10⁶` for a full sort.

### Pancake sorting

- Level: hard
- Patterns: Greedy, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/elementary-sorts/#pr-elementary-sorts-pancake

The only operation allowed on `arr` (a permutation of `1 … n`) is a **flip** of a prefix: choose `k` and reverse `arr[:k]`. Return a list of `k` values that sorts `arr` in ascending order using at most `2n` flips. Any valid answer is accepted; the tests apply your flips with `apply_flips`.

#### Examples

```text
arr = [3, 2, 4, 1]
=> [3, 4, 2, 3, 2] (one valid answer)

arr = [1, 2, 3]
=> []
```

- Flip 3: [4, 2, 3, 1]; flip 4: [1, 3, 2, 4]; flip 2: [3, 1, 2, 4]; flip 3: [2, 1, 3, 4]; flip 2: [1, 2, 3, 4].

#### Constraints

- `1 ≤ n ≤ 100`
- `arr` is a permutation of `1 … n`
- At most `2n` flips.

#### Hints

1. Think selection sort, but filling the list from the **end**: put `n` last, then `n − 1`, and so on.
2. Two flips move any item to position `m − 1`: one brings it to the front, the next carries it to the back of `arr[:m]`.
3. Items already in place at the end are never touched again, because every later flip has `k < m`.

#### Brute force

Breadth-first search over arrangements, where each flip is a move. Finds the shortest flip sequence, but the state space has `n!` arrangements.

```python
from collections import deque

def pancake_sort(arr):
    start, goal = tuple(arr), tuple(sorted(arr))
    prev = {start: None}
    queue = deque([start])
    while queue:
        s = queue.popleft()
        if s == goal:
            break
        for k in range(2, len(s) + 1):
            t = s[:k][::-1] + s[k:]
            if t not in prev:
                prev[t] = (s, k)
                queue.append(t)
    flips, s = [], goal
    while prev[s] is not None:
        s, k = prev[s]
        flips.append(k)
    return flips[::-1]

def apply_flips(arr, flips):           # test helper
    a = arr[:]
    for k in flips:
        a[:k] = a[:k][::-1]
    return a
```

Time: `O(n! · n²)`. Space: `O(n! · n)`.

#### Optimized solution

For `m = n, n − 1, …, 2`: find the maximum `m` of `arr[:m]` at index `i`; if it is not already at `m − 1`, flip `i + 1` (bring it to the front, skipped if `i = 0`) and then flip `m` (send it to position `m − 1`).

```python
def pancake_sort(arr):
    arr = arr[:]
    flips = []
    for m in range(len(arr), 1, -1):   # value m belongs at index m - 1
        i = arr.index(m)
        if i == m - 1:
            continue                   # already in place
        if i > 0:
            arr[:i + 1] = arr[:i + 1][::-1]
            flips.append(i + 1)        # m is now at the front
        arr[:m] = arr[:m][::-1]
        flips.append(m)                # m is now at index m - 1
    return flips

def apply_flips(arr, flips):           # test helper
    a = arr[:]
    for k in flips:
        a[:k] = a[:k][::-1]
    return a
```

Time: `O(n²)`: `n` rounds, each an `O(n)` search and flips. Space: `O(n)` for the copy.

#### Why it works

**Invariant** (before the round for `m`): `arr[m:]` is `[m + 1, …, n]`, in place. The round only flips prefixes of length `≤ m`, so the tail is untouched; the first flip moves value `m` to index 0, the second reverses `arr[:m]`, which sends index 0 to index `m − 1`. So after the round `arr[m − 1:]` is in place. After the round `m = 2`, the remaining item 1 is at index 0. Each round adds at most 2 flips, `2(n − 1) ≤ 2n` in total.

This is selection sort with a different "swap": a pair of flips. Finding the **fewest** flips is NP-hard (shown in 2011), which is why the brute force is exponential; the greedy method guarantees at most `2n − 3` (the round for `m = 2` needs one flip). The best known bounds lie between `15n/14` and `18n/11` flips in the worst case. [Advanced]

### Wiggle sort in one pass

- Level: interview
- Patterns: Greedy, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/elementary-sorts/#pr-elementary-sorts-wiggle-sort

Reorder `nums` in place so that `nums[0] <= nums[1] >= nums[2] <= nums[3] >= …`, and return it. Any valid arrangement is accepted; the tests check it with `is_wiggle` and that the items are unchanged. Can you do it in one pass, without sorting?

#### Examples

```text
nums = [3, 5, 2, 1, 6, 4]
=> [3, 5, 1, 6, 2, 4] (one valid answer)

nums = [6, 6, 5, 6, 3, 8]
=> [6, 6, 5, 6, 3, 8]
```

- Already valid: 6 ≤ 6 ≥ 5 ≤ 6 ≥ 3 ≤ 8.

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- Equal neighbours are allowed (`<=` and `>=`).

#### Hints

1. Sorting and then swapping pairs `(1, 2), (3, 4), …` works in `O(n log n)`. Why?
2. Walk left to right. At each `i`, only the relation between `nums[i]` and `nums[i + 1]` matters. If it is wrong, swap them.
3. Does that swap break the relation you already fixed between `nums[i − 1]` and `nums[i]`?

#### Brute force

Sort, then swap each pair `(1, 2), (3, 4), …`: in a sorted list `a ≤ b ≤ c`, swapping `b, c` gives `a ≤ c ≥ b`.

```python
def wiggle_sort(nums):
    nums.sort()
    for i in range(1, len(nums) - 1, 2):
        nums[i], nums[i + 1] = nums[i + 1], nums[i]
    return nums

def is_wiggle(a):                      # test helper
    return all((a[i] <= a[i + 1]) if i % 2 == 0 else (a[i] >= a[i + 1])
               for i in range(len(a) - 1))
```

Time: `O(n log n)`. Space: `O(1)` extra (in-place sort).

#### Optimized solution

One left-to-right pass: at even `i` we need `nums[i] <= nums[i + 1]`, at odd `i` `nums[i] >= nums[i + 1]`; swap the pair whenever the relation fails.

```python
def wiggle_sort(nums):
    for i in range(len(nums) - 1):
        if (i % 2 == 0) == (nums[i] > nums[i + 1]):
            nums[i], nums[i + 1] = nums[i + 1], nums[i]
    return nums

def is_wiggle(a):                      # test helper
    return all((a[i] <= a[i + 1]) if i % 2 == 0 else (a[i] >= a[i + 1])
               for i in range(len(a) - 1))
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

The condition on line 3 is true exactly when the pair is wrong: at even `i` when `nums[i] > nums[i + 1]`, at odd `i` when `nums[i] <= nums[i + 1]` (swapping equals is harmless). **Invariant:** after step `i`, the prefix `nums[0 … i + 1]` wiggles. Step `i` fixes the relation at `i`. **It does not break the relation at `i − 1`:** say `i` is odd, so we already have `nums[i − 1] <= nums[i]`, and we swap because `nums[i] <= nums[i + 1]`. The new `nums[i]` is the old `nums[i + 1]`, which is **at least** the old `nums[i]`, so `nums[i − 1] <= nums[i]` still holds. The even case is symmetric: the new `nums[i]` is smaller, which keeps `nums[i − 1] >= nums[i]`.

Like bubble sort, this swaps adjacent pairs, but a single pass suffices because the target is a local pattern, not a total order. The strict version (`<` and `>`, LeetCode "Wiggle Sort II") is much harder: it needs the median (quickselect, [Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)) and a three-way partition.

Next chapter: [Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md)
