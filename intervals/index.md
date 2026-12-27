---
title: "Intervals"
description: "Merge overlapping intervals, pick the most non-overlapping ones, and count meeting rooms with sweep lines and heaps. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/intervals/
chapter: 46
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["sorting-fundamentals","heaps"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Intervals

Sorting by start, merging, overlap and sweep lines.

Chapter 46 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Choose and state an interval convention (**closed** `[s, e]` or **half-open** `[s, e)`), and prove the overlap test: two intervals overlap exactly when each starts before the other ends.
- **Sort by start** to merge overlapping intervals, insert into a sorted disjoint list, intersect two lists and remove covered intervals, each with an invariant that proves it.
- **Sort by end** to choose the most non-overlapping intervals (activity selection) and the fewest points that stab every interval; prove the choice with a "greedy stays ahead" argument, and refute earliest-start, shortest-first and fewest-conflicts with counterexamples.
- Compute the rooms needed for a set of meetings as the **maximum depth**, by a sweep over start/end events (a difference array on sorted coordinates) or by a min-heap of end times; prove depth is both a lower bound and achievable, and get ties right.
- Recognise sweep-line problems (union length, free time, point of maximum overlap, offline queries, the skyline [Advanced]) and know when a dynamic interval set needs a balanced BST instead.

**Builds on:**

- [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md): You need sorting with a key (`sorted(iv, key=lambda x: x[1])`), the fact that tuples and lists sort field by field (so `sorted(intervals)` orders by start, then end), and that sorting costs `O(n log n)`, usually the dominant term here.
- [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md): You need a min-heap with `heapq` (push, pop, peek at `h[0]` in `O(1)`) and `(key, tiebreak)` tuples. Meeting rooms keeps the end times of rooms in use in a heap; the skyline and offline queries use lazy deletion ([Heap Patterns](https://sanoy24.github.io/dsa-academy-site/heap-patterns/index.md) covers the patterns).

## Introduction

A calendar is a list of intervals. "Can I fit a 30-minute call?", "how many conference rooms does this schedule need?", "when is everyone free?" and "which meetings can I attend without overlap if I want as many as possible?" are all questions about intervals, and so are reservations, CPU time slices, genome segments, TCP sequence ranges and the time ranges of log files.

Nearly every interval algorithm starts the same way: **sort**, then sweep once from left to right keeping a tiny amount of state. The sort key is the decision that matters. Sorting by **start** makes overlapping intervals neighbours, which is what merging needs. Sorting by **end** puts first the interval that frees the timeline soonest, which is what choosing the most intervals needs. Picking the wrong key gives code that passes the examples and fails on the counterexamples in this chapter.

**Predict:** Meetings `[1, 5)` and `[5, 10)`: one ends at 5, the other starts at 5. Half-open intervals: does one room suffice?

**Answer:** yes. **Yes.** A half-open meeting `[1, 5)` includes 1 but not 5, so it is over when the next one starts. With closed intervals `[1, 5]` and `[5, 10]` they would share the point 5 and overlap. The convention changes the answer, so say which one you use before you write the overlap test.

## Conventions and the overlap test

An interval is a pair `[start, end]` with `start ≤ end`. Two conventions are common, and problems rarely say which they use, so decide and say it:

| convention | contains `x` when | touching `[1, 5]` and `[5, 9]` | typical use |
| --- | --- | --- | --- |
| closed `[s, e]` | `s ≤ x ≤ e` | overlap (they share 5) | merge intervals, balloons, day ranges ("days 3 to 7") |
| half-open `[s, e)` | `s ≤ x < e` | do not overlap | meetings, bookings, time slices, Python ranges `range(s, e)` |

```text
half-open:  [a, b) and [c, d) overlap  ⇔  a < d and c < b
```

```text
closed:  [a, b] and [c, d] overlap  ⇔  a ≤ d and c ≤ b
```

Each starts before the other ends. The only difference is strict against non-strict comparison.

> **Why the test is right**
>
> Take non-empty half-open intervals. They are **disjoint** exactly when one lies entirely to the left of the other: either `[a, b)` ends by the time `[c, d)` starts (`b ≤ c`), or the reverse (`d ≤ a`). (If neither holds, the larger of the two starts, `max(a, c)`, is smaller than both ends and so lies in both.) Overlap is the negation: `not(b ≤ c or d ≤ a)`, which is `c < b` and `a < d`. For closed intervals the same argument with "ends before the other starts" meaning `b < c` gives `a ≤ d` and `c ≤ b`. ∎

Two consequences are used everywhere below. The **intersection** of two overlapping intervals is `[max(a, c), min(b, d)]` (with the same brackets). Interval `[c, d]` **covers** `[a, b]` when `c ≤ a` and `b ≤ d`. And once intervals are sorted by start, an interval can only overlap later intervals that start **before it ends**, which is why one pass suffices.

**Integer endpoints.** If the problem talks about whole days, "days 3 to 7" is the closed `[3, 7]`, which is the half-open `[3, 8)`. Converting to half-open (add 1 to every end) lets one overlap test and one tie rule serve every problem; many bugs are mixed conventions inside one solution.

## Sort by start: merging overlapping intervals

To merge a set of intervals into the fewest disjoint blocks with the same union, sort by start and keep the merged blocks in a list. Each new interval either overlaps the **last** block, which it extends, or starts after the last block ends, which opens a new block (listing 1). Only the last block is ever compared.

> **Invariant: the blocks are the merged union of what was processed**
>
> After processing the first `i` intervals in sorted order, `out` is a list of blocks, sorted, with a gap between consecutive blocks (each ends strictly before the next starts), whose union equals the union of those `i` intervals.
>
> **Maintenance.** The next interval `[s, e]` starts at or after every processed start, in particular at or after the start of the last block. It cannot meet any earlier block: those end strictly before the last block starts, which is `≤ s`. So only the last block can overlap it. If `s ≤` the last end, their union is one interval, `[last start, max(last end, e)]`. Otherwise `s` is beyond the last end, the new interval forms a block of its own, and a gap separates them. Both keep the invariant. **Termination:** after all `n`, the blocks are disjoint and cover exactly the union, and no two can be merged, so their number is the smallest possible. ∎

> **Two tempting shortcuts**
>
> **Comparing with the previous interval instead of the merged block.** On `[[1, 10], [2, 3], [4, 5]]`, `[4, 5]` does not overlap the previous interval `[2, 3]`, so the shortcut opens a new block and returns three blocks. But `[4, 5]` is inside `[1, 10]`: the answer is `[[1, 10]]`. The merged block's end, `max` of all ends so far, is the right comparison.
>
> **Writing the end as `e` instead of `max(last end, e)`.** Same input: merging `[2, 3]` into `[1, 10]` would shrink the block to `[1, 3]`. An interval that overlaps can lie entirely inside the block.

**Cost:** `O(n log n)` for the sort plus `O(n)` for the pass; `O(n)` for the output. Without sorting, merging needs repeated passes or comparisons of every pair, `O(n²)`. Measured on `10⁶` random intervals in CPython: sorting the list of `[s, e]` pairs alone took 2.5 s, the merge pass after it about 0.9 s. Sorting pairs is slower than sorting numbers because each comparison compares two lists.

**Insert into a sorted, disjoint list** (listing 2) needs no sort: copy the intervals that end before the new one starts, absorb every interval that starts by the (growing) new end, then copy the rest. `O(n)`, and `O(n)` is also the output size. A binary search finds the two boundaries in `O(log n)`, but building the new list is still `O(n)`; when bookings arrive one at a time and must be checked fast, keep them in a balanced BST keyed by start ([Red-Black Trees](https://sanoy24.github.io/dsa-academy-site/red-black-trees/index.md) solved My Calendar that way in `O(log n)` per booking).

**Sorted, disjoint lists combine with two pointers.** To intersect two such lists, compare the current interval of each; record their intersection if they overlap; then advance the one that **ends first**, because it cannot meet anything later in the other list (practice problem 4). Union and difference work the same way.

## Sort keys with a second field

`sorted(intervals)` orders by start and, for equal starts, by end. Some problems need a different tie order. To remove every interval covered by another (practice problem 2), sort by start ascending and **end descending**: then among intervals with the same start, the longest comes first, and an interval is covered exactly when its end is `≤` the largest end seen so far.

> **Why the tie order matters**
>
> With `[[1, 2], [1, 4]]` sorted by `(start, end)`, `[1, 2]` comes first and sets the largest end to 2; then `[1, 4]` has end `4 > 2` and is kept, and `[1, 2]` was already kept: 2 intervals. But `[1, 4]` covers `[1, 2]`, so the answer is 1. With `key=lambda iv: (iv[0], -iv[1])`, `[1, 4]` comes first, and `[1, 2]` is recognised as covered.

The general lesson: before writing the sweep, ask which interval must be seen **first** when keys tie, and encode it in the key. The same question decides the order of start and end events at equal times in a sweep line (below).

## Sort by end: the most non-overlapping intervals

**Activity selection:** from `n` half-open intervals, choose as many as possible with no two overlapping. The greedy rule: sort by **end**; scan; take an interval whenever it starts at or after the end of the last one taken (listing 3). Intuition: the interval that ends first leaves the most room for everything else.

```text
■ ■ ■ ■ ■ ■ ■ ■
· ■ ■ · · · · ·
· · · ■ ■ · · ·
· · · · · ■ ■ ·
· · · · · · · ■
highlighted (row, column): (1, 1) (1, 2) (2, 3) (2, 4) (3, 5) (3, 6) (4, 7)
```

Five half-open intervals on a timeline (each ■ is one time unit). Sorted by end, the greedy takes `[1, 3)`, `[3, 5)`, `[5, 7)`, `[7, 8)` (highlighted): four. Sorted by start, it would take `[0, 8)` first and nothing else fits: one.

> **Greedy stays ahead**
>
> Let the greedy choose `g₁, g₂, …, gₖ` and let `o₁, o₂, …, oₘ` be any optimal choice, both listed by end time (disjoint intervals listed by end are also listed by start). **Claim:** `end(gᵣ) ≤ end(oᵣ)` for every `r ≤ min(k, m)`.
>
> **Base.** `g₁` is the interval with the smallest end of all, so `end(g₁) ≤ end(o₁)`. **Step.** Suppose `end(gᵣ) ≤ end(oᵣ)`. Then `start(oᵣ₊₁) ≥ end(oᵣ) ≥ end(gᵣ)`, so `oᵣ₊₁` is compatible with `gᵣ`, and it ends after `gᵣ` (non-empty: `end(oᵣ₊₁) > start(oᵣ₊₁) ≥ end(gᵣ)`), so the scan reaches it after taking `gᵣ`. The greedy takes the first compatible interval it reaches, so `end(gᵣ₊₁) ≤ end(oᵣ₊₁)`.
>
> **Conclusion.** If `m > k`, then `oₖ₊₁` starts at or after `end(oₖ) ≥ end(gₖ)` and the greedy would have taken some interval after `gₖ`: a contradiction. So `k ≥ m`, and the greedy is optimal. ∎ (This is the template for chapter 47's "stays ahead" proofs.)

> **Three plausible rules that fail**
>
> - **Earliest start first.** `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`: takes `[0, 8)`, then nothing fits: 1 against the optimum 4 (the figure above).
> - **Shortest first.** `[[1, 5], [4, 7], [6, 10]]`: the shortest, `[4, 7)`, overlaps both others: 1 against the optimum 2 (`[1, 5)` and `[6, 10)`).
> - **Fewest conflicts first.** Take four touching intervals `[0, 3), [3, 6), [6, 9), [9, 12)`, a short `[5, 7)` that overlaps only the middle two, three copies of `[2, 4)` and three copies of `[8, 10)`. `[5, 7)` has the fewest conflicts (2) and is taken first, which removes `[3, 6)` and `[6, 9)`; whatever the tie-break, the greedy then gets 3 in all, against the optimum 4. (Checked by computer with four different tie-breaks: always 3. A random search over 400,000 instances of up to 9 intervals, ties broken by earliest end, found no failure at all, which shows how rare the bad cases can be and why passing tests do not prove a greedy.)

**Two problems with the same answer.** "Remove the fewest intervals so the rest do not overlap" is `n −` (the most non-overlapping), so the same greedy solves it. "Shoot the fewest arrows (points) so that every **closed** interval contains one" (practice problem 3) is solved by sorting by end and shooting at the end of the first unpierced interval. The number of arrows equals the maximum number of pairwise disjoint intervals: any set of disjoint intervals needs one arrow each (lower bound), and the greedy's arrows sit at the ends of intervals that are pairwise disjoint (each one starts after the previous arrow), so it meets the bound.

## Meeting rooms: depth, sweep lines and heaps

How many rooms does a set of half-open meetings need? Define the **depth** at time `t` as the number of meetings in progress at `t`, and the depth of the set as its maximum over all `t`. **Theorem: the minimum number of rooms equals the depth.**

```text
■ ■ ■ · · · · ·
· ■ ■ · · · · ·
· · ■ ■ ■ · · ·
· · · · ■ ■ ■ ·
· · · · · ■ ■ ■
1 2 3 1 2 2 2 1
highlighted (row, column): (0, 0) (0, 1) (0, 2) (1, 1) (1, 2) (2, 2) (2, 3) (2, 4)
```

Meetings `[[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]`; the last row counts the meetings in progress in each time unit. The maximum, 3 at time 2 (highlighted rows), is the number of rooms needed.

> **Rooms = depth**
>
> **Lower bound.** At a time `t` of maximum depth `d`, `d` meetings are all in progress, pairwise overlapping, so no two can share a room: at least `d` rooms.
>
> **Achievable.** Process meetings by start time, and reuse a room whenever one is free (listing 5). A new room is opened for a meeting starting at `s` only when every open room is busy at `s`: if `r` rooms are open, `r` earlier meetings are in progress at `s`, and with the new one the depth at `s` is `r + 1`. So the number of rooms never exceeds the depth. ∎

**Method 1: sweep line** (listing 4). Turn each meeting into two events, `(s, +1)` and `(e, −1)`, sort them, and keep a running total: it is the number of meetings in progress, and its maximum is the depth. This is exactly the **difference array** of [Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) ("`+1` at the start, `−1` just after the end, then a running sum") on sorted coordinates instead of an array index per time unit, so it works for times up to `10⁹`.

> **Ties decide the answer**
>
> At equal times, the order of events changes the running maximum. For half-open meetings, an end at time 5 frees the room **before** a start at 5 uses it, so `−1` must come first. The tuples `(5, -1)` and `(5, 1)` sort exactly that way, so `events.sort()` is correct; sorting `(time, +1 for start, 0 for end)`-style keys the other way reports 2 rooms for `[[1, 5], [5, 10]]`. For **closed** intervals the opposite holds: starts first, because `[1, 5]` and `[5, 10]` share the point 5 (coding exercise 3).

**Method 2: a min-heap of end times** (listing 5). Process meetings by start; the heap holds the end times of rooms in use; if the earliest end is `≤` the new start, that room is free: reuse it, otherwise open a new room. The heap's final size is the number of rooms, and storing `(end, room)` also tells you **which** room each meeting gets, which the sweep cannot. Both are `O(n log n)`. Measured on `10⁶` meetings: sweep (two sorts of numbers) 1.9 s, heap (one sort of pairs plus heap operations) 4.4 s; the quadratic "count the meetings containing each start" took 0.58 s at `n = 2,500` and 2.34 s at `n = 5,000`, against 0.002 s and 0.005 s.

Variants: "can one person attend all meetings?" is depth `≤ 1`, checked by sorting and comparing neighbours (practice problem 1); "the point covered by the most intervals" is the time where the sweep reaches its maximum; car pooling and flight bookings ([Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md)) are sweeps with weights instead of `±1`; "meeting rooms III" (practice problem 6) adds a rule for which room is chosen and needs two heaps.

## Sweep lines in general

A **sweep line** moves across the coordinate axis and stops only at **events** (starts, ends, queries), sorted once. Between two consecutive events nothing changes, so the state is updated only at events: `O(n log n)` for the sort and `O(n)` or `O(n log n)` for the scan, independent of how large the coordinates are.

| question | state kept during the sweep | cost |
| --- | --- | --- |
| total length covered by the union | merged blocks (merge, then sum lengths) | `O(n log n)` |
| free time common to everyone | merged busy blocks; answer = the gaps between them | `O(n log n)` |
| point covered by the most intervals | running count of open intervals | `O(n log n)` |
| for each query point, the smallest interval containing it | heap of intervals started so far, lazily dropping ended ones (practice problem 5) | `O((n + q) log n)` |
| outline of overlapping rectangles (skyline) | heap of active heights, lazily dropping ended buildings [Advanced] | `O(n log n)` |

**Offline queries.** When all queries are known in advance, sort them too and answer them in sweep order, then put the answers back in the original order (keep each query's index). An interval that ended before the current query can be discarded for good, because later queries are further right: that one-way property is what makes lazy deletion from a heap correct.

## The skyline by sweeping with a heap

*Advanced/Optional*

[Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md) built the skyline by merging two half-skylines. The sweep version is often easier to write correctly (listing 6). Events are the left edges `(left, −height, right)` and the right edges `(right, 0, 0)`, sorted. A max-heap holds the **active** buildings as `(−height, right)`, with a ground entry of height 0 that never ends. At each event, first pop buildings whose right edge is `≤ x` (lazy deletion: they may have ended long ago but stayed in the heap until they reached the top), then push the building if this is a left edge, and emit `[x, height]` if the tallest active height changed.

**Why the event order works.** At equal `x`, left edges sort before right edges (their second field is negative), and taller left edges first. So when a building ends at `x` where another begins, the beginning one is pushed before the height is read, and there is no false dip to the lower height; and only the tallest start at an `x` can change the outline, so each `x` produces at most one key point. Each building is pushed and popped once: `O(n log n)`.

**Dynamic interval sets.** Everything above sorts a fixed set. When intervals are inserted and deleted between queries, use a balanced BST keyed by start (floor/ceiling to find neighbours, [Red-Black Trees](https://sanoy24.github.io/dsa-academy-site/red-black-trees/index.md)), an **interval tree** (a BST augmented with the maximum end in each subtree, answering "any interval overlapping `q`?" in `O(log n)`), or a [Segment Tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) over compressed coordinates for counts and maxima over ranges.

## See it

```text
■ ■ ■ ■ ■ ■ ■ ■
· ■ ■ · · · · ·
· · · ■ ■ · · ·
· · · · · ■ ■ ·
· · · · · · · ■
highlighted (row, column): (1, 1) (1, 2) (2, 3) (2, 4) (3, 5) (3, 6) (4, 7)
```

Activity selection on `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`: sorted by end, the greedy takes the four short intervals (highlighted). The long interval that starts first blocks all of them.

```text
■ ■ ■ · · · · ·
· ■ ■ · · · · ·
· · ■ ■ ■ · · ·
· · · · ■ ■ ■ ·
· · · · · ■ ■ ■
1 2 3 1 2 2 2 1
highlighted (row, column): (0, 0) (0, 1) (0, 2) (1, 1) (1, 2) (2, 2) (2, 3) (2, 4)
```

Depth of `[[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]`: the bottom row counts meetings in progress per time unit. Its maximum, 3, is the number of rooms (section D proves it).

```text
array: [(0, +1), (1, +1), (2, +1), (3, −1), (3, −1), (4, +1), (5, −1), (5, +1), (7, −1), (8, −1)]
highlighted indexes: 2
```

The same meetings as sorted events. The running total is 1, 2, **3**, 2, 1, 2, 1, 2, 1, 0. At time 5, the end `(5, −1)` sorts before the start `(5, +1)`: the room frees first.

```text
array: [[1, 3], [2, 6], [8, 10], [15, 18]]
highlighted indexes: 0, 1
```

Merging closed intervals sorted by start: `[2, 6]` starts before the last block `[1, 3]` ends, so they merge into `[1, 6]`; `[8, 10]` and `[15, 18]` each start after the last block ends and open new blocks.

## The code

### Listing 1: Merge overlapping intervals

```python
def merge_intervals(intervals):
    """Merge overlapping closed intervals [s, e]; touching ones ([1, 4], [4, 5]) merge too."""
    out = []
    for s, e in sorted(intervals):                 # by start (then end)
        if out and s <= out[-1][1]:                # overlaps the last merged block
            out[-1][1] = max(out[-1][1], e)        # extend it (e may lie inside it)
        else:
            out.append([s, e])                     # a gap: start a new block
    return out

print(merge_intervals([[1, 3], [2, 6], [8, 10], [15, 18]]))   # [[1, 6], [8, 10], [15, 18]]
print(merge_intervals([[1, 4], [4, 5]]))                      # [[1, 5]]
print(merge_intervals([[1, 10], [2, 3], [4, 5]]))             # [[1, 10]]
```

- Line 4: `sorted` returns a new list ordered by start, then end; the input is not changed. `O(n log n)`.
- Lines 5–6: Closed intervals: touching (`s` equal to the last end) counts as overlap, hence `<=`. Only the **last** block can meet the new interval (section D's invariant). `max` keeps the block from shrinking when the new interval lies inside it.
- Lines 7–8: Otherwise there is a gap. A new list `[s, e]` is appended, so later extensions never modify the caller's intervals.

### Listing 2: Insert into a sorted, disjoint list

```python
def insert_interval(intervals, new):
    """intervals: sorted by start, pairwise disjoint (closed). Insert new and merge."""
    out, i, n = [], 0, len(intervals)
    s, e = new
    while i < n and intervals[i][1] < s:          # 1. ends before new starts: unchanged
        out.append(intervals[i])
        i += 1
    while i < n and intervals[i][0] <= e:         # 2. overlaps the growing new interval
        s = min(s, intervals[i][0])
        e = max(e, intervals[i][1])
        i += 1
    out.append([s, e])
    out.extend(intervals[i:])                     # 3. starts after new ends: unchanged
    return out

print(insert_interval([[1, 3], [6, 9]], [2, 5]))                              # [[1, 5], [6, 9]]
print(insert_interval([[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]))   # [[1, 2], [3, 10], [12, 16]]
print(insert_interval([], [5, 7]))                                            # [[5, 7]]
```

- Lines 5–7: Phase 1. The list is disjoint and sorted by start, so it is also sorted by end: once an interval ends at or after `s`, so do all later ones.
- Lines 8–11: Phase 2. Every remaining interval ends at or after `s`, so it overlaps `[s, e]` exactly when it starts by `e`. Absorbing it can raise `e`, and the next comparison uses the raised `e`.
- Lines 12–13: Phase 3. The first interval that starts after `e`, and all later ones, are untouched. `O(n)` in total, which is also the size of the output.

### Listing 3: The most non-overlapping intervals (sort by end)

```python
def max_non_overlapping(intervals):
    """Most pairwise non-overlapping half-open intervals [s, e) (s < e) that can be chosen."""
    count, last_end = 0, float('-inf')
    for s, e in sorted(intervals, key=lambda iv: iv[1]):   # by end
        if s >= last_end:              # compatible with everything chosen so far
            count += 1
            last_end = e
    return count

def erase_overlap_intervals(intervals):
    """Fewest removals so that the remaining intervals do not overlap."""
    return len(intervals) - max_non_overlapping(intervals)

print(max_non_overlapping([[1, 2], [2, 3], [3, 4], [1, 3]]))      # 3
print(erase_overlap_intervals([[1, 2], [2, 3], [3, 4], [1, 3]]))  # 1
print(erase_overlap_intervals([[1, 2], [1, 2], [1, 2]]))          # 2
```

- Line 4: The key decision: **end**, not start. Ties in the end can go in any order: taking any one of them leaves the same `last_end`.
- Lines 5–7: Half-open, so an interval starting exactly at `last_end` is compatible. Only the end of the last chosen interval matters, because everything chosen earlier ends even sooner.
- Lines 10–12: Keeping the most is the same as removing the fewest.

### Listing 4: Meeting rooms by a sweep over events

```python
def min_meeting_rooms(meetings):
    """Fewest rooms for half-open meetings [s, e): the most in progress at once."""
    events = []
    for s, e in meetings:
        events.append((s, 1))      # a meeting starts: +1
        events.append((e, -1))     # a meeting ends: -1
    events.sort()                  # at equal times, (t, -1) sorts before (t, 1): free first
    rooms = best = 0
    for _, delta in events:
        rooms += delta             # meetings in progress just after this event
        best = max(best, rooms)
    return best

print(min_meeting_rooms([[0, 30], [5, 10], [15, 20]]))   # 2
print(min_meeting_rooms([[1, 5], [5, 10]]))              # 1
print(min_meeting_rooms([[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]))   # 3
```

- Lines 3–6: Each meeting becomes a `+1` and a `−1`: a difference array on the event times ([Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md)).
- Line 7: Sorting tuples orders by time, then by the second field, so an end (`−1`) at time `t` comes before a start (`+1`) at `t`: exactly the half-open rule. For closed intervals the starts would have to come first.
- Lines 8–11: The running total is the depth just after each event; its maximum is the number of rooms (theorem in section D).

### Listing 5: Assigning rooms with a min-heap of end times

```python
import heapq

def assign_rooms(meetings):
    """Give each half-open meeting a room number, using as few rooms as possible."""
    order = sorted(range(len(meetings)), key=lambda i: meetings[i][0])   # by start
    busy = []                  # (end, room) for the rooms in use
    room_of = [0] * len(meetings)
    rooms = 0
    for i in order:
        s, e = meetings[i]
        if busy and busy[0][0] <= s:       # the room that frees first is free by s
            _, r = heapq.heappop(busy)
        else:
            r, rooms = rooms, rooms + 1    # every room is busy: open a new one
        room_of[i] = r
        heapq.heappush(busy, (e, r))
    return rooms, room_of

print(assign_rooms([[0, 30], [5, 10], [15, 20]]))   # (2, [0, 1, 1])
print(assign_rooms([[1, 5], [5, 10]]))              # (1, [0, 0])
```

- Line 5: Process by start time, but remember original positions so the answer lines up with the input.
- Lines 11–14: If even the earliest-ending room is still busy at `s`, all are: `r` meetings are in progress, so the depth is at least `r + 1` and a new room is justified (section D's proof).
- Lines 15–16: The room is busy until `e`. `O(log n)` per meeting.

### Listing 6: The skyline by a sweep with a heap [Advanced]

```python
import heapq

def skyline(buildings):
    """buildings: [left, right, height]. Key points [x, height] of the outline."""
    events = sorted([(l, -h, r) for l, r, h in buildings] + [(r, 0, 0) for _, r, _ in buildings])
    live = [(0, float('inf'))]          # max-heap of (-height, right); the ground never ends
    out = []
    for x, neg_h, r in events:
        while live[0][1] <= x:          # lazily drop buildings that have ended by x
            heapq.heappop(live)
        if neg_h:                       # a left edge: the building becomes active
            heapq.heappush(live, (neg_h, r))
        top = -live[0][0]
        if not out or out[-1][1] != top:
            out.append([x, top])
    return out

print(skyline([[2, 9, 10], [3, 7, 15], [5, 12, 12], [15, 20, 10], [19, 24, 8]]))
# [[2, 10], [3, 15], [7, 12], [12, 0], [15, 10], [20, 8], [24, 0]]
```

- Line 5: Left edges carry `−h` (so taller ones sort first and before right edges at the same `x`); right edges carry 0.
- Lines 9–10: Lazy deletion: a building that ended stays in the heap until it reaches the top. Only the top matters, so buried dead entries do no harm.
- Lines 13–15: Emit a key point only when the tallest active height changes.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| merge `n` intervals | `O(n log n)` | `O(n log n)` | `O(n log n)` | `O(n)` | The sort dominates; the pass is `O(n)` because each interval is compared once, with the last block only. Already sorted input: Timsort makes the sort `O(n)`. |
| insert into a sorted disjoint list | – | – | `O(n)` | `O(n)` | Each interval is copied or absorbed once. Binary search finds the boundaries in `O(log n)`, but the new list is `O(n)` to build. |
| intersect two sorted disjoint lists | – | – | `O(m + n)` | `O(m + n)` output | Each step advances one pointer. |
| activity selection / arrows | – | – | `O(n log n)` | `O(n)` for the sorted copy | Sort by end, then one pass with `O(1)` state. |
| meeting rooms (sweep) | – | – | `O(n log n)` | `O(n)` | `2n` events sorted once; `O(1)` per event. Independent of the size of the time values. |
| meeting rooms (heap) with assignment | – | – | `O(n log n)` | `O(n)` | One sort, then at most one push and one pop per meeting on a heap of at most `n` rooms. |
| offline queries with a heap | – | – | `O((n + q) log(n + q))` | `O(n + q)` | Sort intervals and queries; each interval is pushed and popped at most once. |
| brute force: compare every pair | – | – | `O(n²)` | `O(1)` | Measured for rooms: 0.58 s at `n = 2,500`, 2.34 s at `5,000` (×4 per doubling), against 0.002 s / 0.005 s for the sweep. |

**Theory against practice.** In Python the sort is usually most of the time, and what is sorted matters: on `10⁶` intervals, sorting the `[s, e]` lists took 2.5 s, while the sweep, which sorts `2 × 10⁶` plain numbers, took 1.9 s in total. When only counts are needed, sort the starts and the ends separately (or as tuples of numbers) rather than lists of lists.

## Worked examples

### Merging four intervals

Merge the closed intervals `[[8, 10], [1, 3], [15, 18], [2, 6]]` with listing 1.

**Step 1.** Sort by start: `[1, 3], [2, 6], [8, 10], [15, 18]`.

```text
array: [[1, 3], [2, 6], [8, 10], [15, 18]]
```

**Step 2.** `[1, 3]`: no blocks yet, so it becomes the first block.

```text
array: [[1, 3], [2, 6], [8, 10], [15, 18]]
highlighted indexes: 0
```

**Step 3.** `[2, 6]`: `2 ≤ 3`, so it overlaps the last block; extend to `[1, max(3, 6)] = [1, 6]`.

```text
array: [[1, 6], [8, 10], [15, 18]]
highlighted indexes: 0
```

**Step 4.** `[8, 10]`: `8 > 6`, a gap: new block. `[15, 18]`: `15 > 10`: new block.

```text
array: [[1, 6], [8, 10], [15, 18]]
highlighted indexes: 1, 2
```

**Step 5.** Result `[[1, 6], [8, 10], [15, 18]]`. Each interval was compared once, with the last block only.

**Takeaway:** Sorted by start, an interval can only overlap the last merged block, so one comparison per interval suffices.

### Inserting into a calendar

Insert `[4, 8]` into the sorted, disjoint `[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]]` (closed intervals).

**Step 1.** Phase 1: `[1, 2]` ends at `2 < 4`: copy it. `[3, 5]` ends at `5 ≥ 4`: stop.

```text
array: [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]]
highlighted indexes: 0
```

**Step 2.** Phase 2: `[3, 5]` starts at `3 ≤ 8`: absorb, new interval `[3, 8]`. `[6, 7]`: `6 ≤ 8`: absorb, still `[3, 8]`. `[8, 10]`: `8 ≤ 8` (closed, touching): absorb, `[3, 10]`.

```text
array: [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]]
highlighted indexes: 1, 2, 3
```

**Step 3.** `[12, 16]` starts at `12 > 10`: phase 2 ends. Append `[3, 10]`.

**Step 4.** Phase 3: copy `[12, 16]`. Result `[[1, 2], [3, 10], [12, 16]]`.

```text
array: [[1, 2], [3, 10], [12, 16]]
highlighted indexes: 1
```

**Takeaway:** In a sorted disjoint list, the intervals that meet the new one are consecutive: before, overlapping, after.

### Why sort by end, not by start

Choose the most non-overlapping half-open intervals from `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`, first sorting by start, then by end.

**Step 1.** By start: `[0, 8)` comes first and is taken. Every other interval starts before 8, so none is compatible. Total **1**.

```text
■ ■ ■ ■ ■ ■ ■ ■
· ■ ■ · · · · ·
· · · ■ ■ · · ·
· · · · · ■ ■ ·
· · · · · · · ■
highlighted (row, column): (0, 0) (0, 1) (0, 2) (0, 3) (0, 4) (0, 5) (0, 6) (0, 7)
```

**Step 2.** By end: the order is `[1, 3), [3, 5), [5, 7), [0, 8), [7, 8)` (ends 3, 5, 7, 8, 8). Take `[1, 3)`; `[3, 5)` starts at `3 ≥ 3`: take; `[5, 7)`: take; `[0, 8)` starts at `0 < 7`: skip; `[7, 8)`: take. Total **4**.

```text
■ ■ ■ ■ ■ ■ ■ ■
· ■ ■ · · · · ·
· · · ■ ■ · · ·
· · · · · ■ ■ ·
· · · · · · · ■
highlighted (row, column): (1, 1) (1, 2) (2, 3) (2, 4) (3, 5) (3, 6) (4, 7)
```

**Step 3.** Stays ahead: after each choice the greedy's last end (`3, 5, 7, 8`) is no later than the matching interval of any other valid choice, so it always has at least as much room left.

**Takeaway:** The interval that ends first leaves the most room; the one that starts first may block everything.

### Rooms by sweep, and the tie that changes the answer

Run listing 4 on `[[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]`, then on `[[1, 5], [5, 10]]` with the tie order reversed.

**Step 1.** Events sorted: `(0, +1), (1, +1), (2, +1), (3, −1), (3, −1), (4, +1), (5, −1), (5, +1), (7, −1), (8, −1)`.

```text
array: [(0, +1), (1, +1), (2, +1), (3, −1), (3, −1), (4, +1), (5, −1), (5, +1), (7, −1), (8, −1)]
```

**Step 2.** Running total: 1, 2, **3**, 2, 1, 2, 1, 2, 1, 0. The maximum is 3, reached at time 2, when `[0, 3)`, `[1, 3)` and `[2, 5)` are all in progress.

```text
■ ■ ■ · · · · ·
· ■ ■ · · · · ·
· · ■ ■ ■ · · ·
· · · · ■ ■ ■ ·
· · · · · ■ ■ ■
1 2 3 1 2 2 2 1
highlighted (row, column): (0, 0) (0, 1) (0, 2) (1, 1) (1, 2) (2, 2) (2, 3) (2, 4)
```

**Step 3.** At time 5, `[2, 5)` ends and `[5, 8)` starts: the end sorts first, the total goes `2 → 1 → 2`, and the same room is reused.

**Step 4.** `[[1, 5], [5, 10]]` with ends first: `(1, +1), (5, −1), (5, +1), (10, −1)`: totals 1, 0, 1, 0: **1** room (correct). With starts first: `(1, +1), (5, +1), (5, −1), (10, −1)`: totals 1, **2**, 1, 0: 2 rooms, wrong for half-open meetings.

**Takeaway:** Rooms = maximum depth; at equal times, process ends before starts for half-open intervals (starts first for closed).

## Mistakes and edge cases

### Mixing closed and half-open in one solution

Writing `s < last_end` in one place and `s <= last_end` in another treats touching intervals differently in two steps. Decide once (closed: touching overlaps; half-open: it does not), write it in the docstring, and test a touching pair such as `[1, 5], [5, 9]`. Converting closed integer ranges to half-open (`e + 1`) avoids the question.

### Comparing with the previous interval instead of the merged block

`[[1, 10], [2, 3], [4, 5]]` merges to `[[1, 10]]`; comparing `[4, 5]` with `[2, 3]` gives three blocks, and overwriting the end with `e` instead of `max(...)` shrinks the block to `[1, 3]`.

### "Sort by start" for selecting intervals

Sorting by start is right for merging and for rooms, and wrong for choosing the most non-overlapping intervals: `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]` gives 1 instead of 4. Shortest-first and fewest-conflicts-first fail too (section D). Sort by **end**, and back the choice with the stays-ahead proof.

### Event ties in the wrong order

For half-open intervals, ends must be processed before starts at the same time; for closed intervals, starts before ends. With `(time, delta)` tuples, `−1` sorts before `+1`, which is the half-open rule; encode the other rule explicitly when needed.

### Mutating the input while merging

`intervals.sort()` reorders the caller's list, and `out.append(iv)` followed by `out[-1][1] = …` changes the caller's inner lists. Use `sorted(...)` and append fresh `[s, e]` lists unless modifying the input is allowed.

### Edges to test

- No intervals; one interval.
- Touching intervals (`e = s` of the next), under both conventions.
- One interval containing all the others.
- Identical intervals (duplicates).
- Zero-length intervals `[5, 5]`: a point when closed, empty when half-open (the greedy proofs above assume non-empty intervals).
- Unsorted input, when the algorithm assumes sorted input (insert assumes it; merge does not).

### Not asking the two questions

Ask "do touching intervals overlap?" and "is the input sorted?" before coding; both change the code. Then name the sort key and why ("by end, because the interval that frees the timeline first is always safe to take"), and mention the cost of the sort, which usually dominates.

## Summary

- **Conventions:** closed `[s, e]` (touching overlaps) or half-open `[s, e)` (touching does not). **Overlap:** each starts before the other ends: `a < d` and `c < b` (half-open), `≤` for closed. Intersection `[max(starts), min(ends)]`.
- **Sort by start** to merge (compare with the last merged block, extend with `max`), insert into a sorted disjoint list (`O(n)`, three phases), intersect two lists (advance the one that ends first) and remove covered intervals (start ascending, end **descending**).
- **Sort by end** to select the most non-overlapping intervals (take each compatible one): proved by **greedy stays ahead**. Earliest start, shortest first and fewest conflicts all fail. Erase-overlap = `n −` max; fewest stabbing points (arrows) = max disjoint, arrow at each first end.
- **Rooms = maximum depth:** lower bound from pairwise-overlapping meetings at the deepest time; reuse-a-free-room achieves it. Compute by a **sweep** over `(s, +1)`, `(e, −1)` events (a difference array on sorted coordinates) or a **min-heap of end times** (also assigns rooms).
- **Ties:** half-open: ends before starts at equal times (`(t, -1)` sorts first); closed: starts first.
- **Sweep lines:** visit only events, sorted once; offline queries sorted too, with lazy deletion from a heap because later queries are further right. Skyline: heap of active heights [Advanced]. Dynamic sets: balanced BST, interval tree, segment tree.
- **Costs:** the sort dominates, `O(n log n)`; brute force pairs is `O(n²)` (2.34 s against 0.005 s at `n = 5,000` for rooms).

### Templates

#### Merge (closed intervals)

```python
def merge(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
```

#### Most non-overlapping (half-open), sort by end

```python
def max_non_overlapping(intervals):
    count, last_end = 0, float('-inf')
    for s, e in sorted(intervals, key=lambda iv: iv[1]):
        if s >= last_end:
            count += 1
            last_end = e
    return count
```

#### Sweep: maximum depth (half-open)

```python
def max_depth(intervals):
    events = sorted([(s, 1) for s, _ in intervals] + [(e, -1) for _, e in intervals])
    cur = best = 0
    for _, d in events:
        cur += d
        best = max(best, cur)
    return best
```

#### Rooms with a min-heap of end times

```python
import heapq

def min_rooms(intervals):
    ends = []
    for s, e in sorted(intervals):
        if ends and ends[0] <= s:
            heapq.heapreplace(ends, e)
        else:
            heapq.heappush(ends, e)
    return len(ends)
```

## Practice problems

### Can one person attend every meeting?

- Level: beginner
- Patterns: Intervals / sweep line, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/intervals/#pr-intervals-can-attend

Given half-open meeting times `[start, end)`, return `True` if no two meetings overlap.

#### Examples

```text
[[0, 30], [5, 10], [15, 20]]
=> False

[[7, 10], [2, 4]]
=> True

[[1, 5], [5, 8]]
=> True
```

- Half-open: the first meeting is over at 5.

#### Constraints

- `0 ≤ n ≤ 10⁴`
- `0 ≤ start < end ≤ 10⁶`

#### Hints

1. Checking every pair is `O(n²)`.
2. After sorting by start, which pairs can overlap if any pair does?
3. Some pair overlaps exactly when some meeting starts before the previous one (in start order) ends.

#### Brute force

Test every pair with the overlap test.

```python
def can_attend(meetings):
    for i in range(len(meetings)):
        for j in range(i + 1, len(meetings)):
            a, b = meetings[i]
            c, d = meetings[j]
            if a < d and c < b:
                return False
    return True
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Sort by start; compare each meeting with the one before it.

```python
def can_attend(meetings):
    ms = sorted(meetings)
    for i in range(1, len(ms)):
        if ms[i][0] < ms[i - 1][1]:      # starts before the previous one ends
            return False
    return True
```

Time: `O(n log n)`. Space: `O(n)` for the sorted copy.

#### Why it works

If neighbours in start order never overlap, then each meeting ends by the time the next one starts, so `end₀ ≤ start₁ < end₁ ≤ start₂ < …`, and any two meetings `i < j` satisfy `endᵢ ≤ startⱼ`: no overlap anywhere. Conversely, an overlapping neighbour pair is an overlapping pair. So checking `n − 1` neighbours is equivalent to checking all pairs.

### Remove covered intervals

- Level: easy
- Patterns: Intervals / sweep line, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/intervals/#pr-intervals-remove-covered

Given **distinct** intervals `[a, b)`, remove every interval that is covered by another one (`[c, d)` covers `[a, b)` when `c ≤ a` and `b ≤ d`). Return how many remain.

#### Examples

```text
[[1, 4], [3, 6], [2, 8]]
=> 2

[[1, 2], [1, 4]]
=> 1
```

- `[3, 6)` is covered by `[2, 8)`.

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ a < b ≤ 10⁵`
- all intervals distinct

#### Hints

1. Testing each interval against all others is `O(n²)`.
2. Sort by start. If an interval is covered, by which earlier interval could it be?
3. Sort by start ascending and end **descending**; an interval is covered exactly when its end is `≤` the largest end seen so far.

#### Brute force

For each interval, look for another that covers it.

```python
def remove_covered(intervals):
    keep = 0
    for i, (a, b) in enumerate(intervals):
        if not any(j != i and c <= a and b <= d for j, (c, d) in enumerate(intervals)):
            keep += 1
    return keep
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Sort by (start, −end); count intervals whose end beats the running maximum.

```python
def remove_covered(intervals):
    keep, max_end = 0, float('-inf')
    for a, b in sorted(intervals, key=lambda iv: (iv[0], -iv[1])):
        if b > max_end:          # not covered by anything earlier
            keep += 1
            max_end = b
    return keep
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

In the sorted order, an interval `[a, b)` can only be covered by an interval that comes **earlier**: a coverer has start `c ≤ a`, and if `c = a` it has `d ≥ b`, so with ends descending it sorts first (distinct intervals: `d > b`). Every earlier interval has start `≤ a`, so one of them covers `[a, b)` exactly when some earlier end is `≥ b`, that is, when `b ≤` `max_end`. Otherwise it is kept and raises `max_end`. Covered intervals never raise it, so ignoring them is safe (whatever they would cover, their coverer covers too).

### Minimum arrows to burst balloons

- Level: medium
- Patterns: Intervals / sweep line, Greedy, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/intervals/#pr-intervals-min-arrows

Each balloon spans the **closed** interval `[x_start, x_end]` on a line. An arrow shot at `x` bursts every balloon with `x_start` `≤ x ≤` `x_end`. Return the fewest arrows that burst all balloons.

#### Examples

```text
[[10, 16], [2, 8], [1, 6], [7, 12]]
=> 2

[[1, 2], [2, 3], [3, 4], [4, 5]]
=> 2
```

- Shoot at 6 (bursts `[2, 8]`, `[1, 6]`) and at 12 (bursts `[10, 16]`, `[7, 12]`).
- Closed: an arrow at 2 bursts `[1, 2]` and `[2, 3]`.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `−2³¹ ≤` `x_start` `≤` `x_end` `< 2³¹`

#### Hints

1. Consider the balloon that ends first. Some arrow must hit it; where is the best place for that arrow?
2. At its right end: that arrow hits every balloon that starts by then, and moving it left could only lose balloons.
3. Sort by end; shoot at the end of the first balloon not yet burst; skip every balloon that starts at or before that arrow.

#### Brute force

Some optimal arrow set uses only right endpoints; try sets of 1, 2, … endpoints.

```python
from itertools import combinations

def min_arrows(points):
    ends = sorted({e for _, e in points})
    for k in range(1, len(ends) + 1):
        for arrows in combinations(ends, k):
            if all(any(s <= x <= e for x in arrows) for s, e in points):
                return k
```

Time: exponential. Space: `O(n)`.

#### Optimized solution

Sort by end; each new arrow goes at the end of the first balloon it must burst.

```python
def min_arrows(points):
    arrows, arrow = 0, None
    for s, e in sorted(points, key=lambda p: p[1]):
        if arrow is None or s > arrow:   # not burst by the last arrow (closed: s == arrow is burst)
            arrows += 1
            arrow = e
    return arrows
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

**Lower bound.** The balloons at which the greedy shoots, call them `b₁, b₂, …, bₖ`, are pairwise disjoint: each `bᵢ₊₁` starts after the arrow at `end(bᵢ)`, and every later `b` ends even later. Disjoint balloons need distinct arrows, so every solution uses at least `k` arrows.

**The greedy bursts everything.** A balloon `[s, e]` that is skipped has `s ≤` the current arrow `a`; and `a` is the end of a balloon sorted no later than it, so `a ≤ e`. So `s ≤ a ≤ e`: the arrow bursts it. Hence `k` arrows suffice and are needed. (The brute force relies on the same exchange: any arrow can slide right to the nearest right endpoint of a balloon it hits without losing a balloon.)

### Interval list intersections

- Level: medium
- Patterns: Intervals / sweep line, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/intervals/#pr-intervals-intersections

`A` and `B` are lists of **closed** intervals, each sorted and pairwise disjoint. Return the intersection of the two sets of points as a sorted list of closed intervals (a single shared point `[x, x]` counts).

#### Examples

```text
A = [[0, 2], [5, 10], [13, 23], [24, 25]], B = [[1, 5], [8, 12], [15, 24], [25, 26]]
=> [[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]]

A = [[1, 3]], B = []
=> []
```

#### Constraints

- `0 ≤ m, n ≤ 1000`
- endpoints in `[0, 10⁹]`

#### Hints

1. Intersecting every pair is `O(mn)`.
2. Two closed intervals intersect in `[max(starts), min(ends)]` when that is non-empty.
3. After comparing `A[i]` and `B[j]`, the one that ends first cannot meet anything later in the other list: advance it.

#### Brute force

Intersect every pair; the pieces are disjoint, so sorting them gives the answer.

```python
def interval_intersection(A, B):
    out = []
    for a1, a2 in A:
        for b1, b2 in B:
            lo, hi = max(a1, b1), min(a2, b2)
            if lo <= hi:
                out.append([lo, hi])
    return sorted(out)
```

Time: `O(mn + k log k)`. Space: `O(k)`.

#### Optimized solution

Two pointers; record the overlap, advance the interval that ends first.

```python
def interval_intersection(A, B):
    i = j = 0
    out = []
    while i < len(A) and j < len(B):
        lo = max(A[i][0], B[j][0])
        hi = min(A[i][1], B[j][1])
        if lo <= hi:
            out.append([lo, hi])
        if A[i][1] < B[j][1]:
            i += 1
        else:
            j += 1
    return out
```

Time: `O(m + n)`. Space: `O(m + n)` output.

#### Why it works

Suppose `A[i]` ends first (`A[i].end ≤ B[j].end`; ties go either way). Every later interval of `B` starts after `B[j]` ends, so after `A[i]` ends: none of them meets `A[i]`. So after recording `A[i] ∩ B[j]`, `A[i]` has no intersections left and can be dropped. Each step drops one interval, and no intersecting pair is skipped (each pair is compared before either is dropped, by induction on the steps). Pieces come out sorted because both pointers only move forward and each piece starts at `max(starts)`, which never decreases. When one list runs out, nothing remains to intersect.

### Smallest interval containing each query

- Level: hard
- Patterns: Intervals / sweep line, Top-K with a heap, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/intervals/#pr-intervals-min-interval-queries

Given closed intervals `[l, r]` of size `r − l + 1` and a list of query points, return for each query the size of the smallest interval that contains it, or `−1` if none does. Answers are in the original query order.

#### Examples

```text
intervals = [[1, 4], [2, 4], [3, 6], [4, 4]], queries = [2, 3, 4, 5]
=> [3, 3, 1, 4]

intervals = [[2, 3], [2, 5], [1, 8], [20, 25]], queries = [2, 19, 5, 22]
=> [2, -1, 4, 6]
```

#### Constraints

- `1 ≤ n, q ≤ 10⁵`
- `1 ≤ l ≤ r ≤ 10⁷`

#### Hints

1. Scanning every interval per query is `O(nq)`, up to `10¹⁰`.
2. Answer the queries in increasing order (offline), remembering where each answer goes.
3. Sweep: add every interval with `l ≤ q` to a min-heap keyed by size; pop tops whose `r < q` (they can never help a later, larger query); the top is the answer.

#### Brute force

For each query, scan all intervals.

```python
def min_interval(intervals, queries):
    out = []
    for q in queries:
        sizes = [r - l + 1 for l, r in intervals if l <= q <= r]
        out.append(min(sizes) if sizes else -1)
    return out
```

Time: `O(nq)`. Space: `O(n)`.

#### Optimized solution

Sort intervals by start and queries by value; sweep with a heap of (size, right) and lazy deletion.

```python
import heapq

def min_interval(intervals, queries):
    ivs = sorted(intervals)
    ans = [-1] * len(queries)
    heap = []                       # (size, right) of intervals with l <= current query
    i = 0
    for qi in sorted(range(len(queries)), key=lambda k: queries[k]):
        q = queries[qi]
        while i < len(ivs) and ivs[i][0] <= q:
            l, r = ivs[i]
            heapq.heappush(heap, (r - l + 1, r))
            i += 1
        while heap and heap[0][1] < q:   # ended before q: useless for this and later queries
            heapq.heappop(heap)
        if heap:
            ans[qi] = heap[0][0]
    return ans
```

Time: `O((n + q) log(n + q))`. Space: `O(n + q)`.

#### Why it works

**Invariant** when query `q` is answered: the heap contains every interval with `l ≤ q` except some with `r <` an earlier (hence `≤ q`) query, i.e. only intervals that cannot contain `q` were removed. An interval contains `q` iff `l ≤ q` (it was pushed) and `r ≥ q`. After popping tops with `r < q`, the top has `r ≥ q` and `l ≤ q`, so it contains `q`; and every interval containing `q` is still in the heap (it has `r ≥ q`, so it was never popped), so the top's size is the minimum among them. Dead intervals left below the top do not matter because only the top is read.

**Why popping forever is safe.** Queries are processed in increasing order, so an interval with `r < q` also has `r <` every later query. **Cost:** each interval is pushed and popped at most once; sorting dominates.

### Meeting rooms III: the most booked room

- Level: interview
- Patterns: Intervals / sweep line, Top-K with a heap
- On the page: https://sanoy24.github.io/dsa-academy-site/intervals/#pr-intervals-meeting-rooms-iii

There are `n` rooms numbered `0 … n − 1` and meetings `[start, end)` with **distinct** start times. Meetings are handled in order of start time. Each goes to the **lowest-numbered** room free at its start. If no room is free, it waits until a room frees, keeps its duration, and takes the room that frees **first** (lowest number among rooms that free at the same time). Return the room that held the most meetings (lowest number on ties).

#### Examples

```text
n = 2, meetings = [[0, 10], [1, 5], [2, 7], [3, 4]]
=> 0

n = 3, meetings = [[1, 20], [2, 10], [3, 5], [4, 9], [6, 8]]
=> 1
```

- Room 0: [0, 10); room 1: [1, 5); [2, 7) waits for room 1 → [5, 10); [3, 4) waits: both rooms free at 10, it takes room 0 → [10, 11). Counts 2 and 2: room 0.

#### Constraints

- `1 ≤ n ≤ 100`
- `1 ≤` meetings `≤ 10⁵`
- `0 ≤ start < end ≤ 5 × 10⁵`
- starts distinct

#### Hints

1. Simulate in start order. You need two different "best" choices: the lowest-numbered free room, and the room that frees first.
2. Two heaps: free room numbers, and `(end_time, room)` for busy rooms. Before placing a meeting at time `s`, move every room with end `≤ s` to the free heap.
3. If no room is free, pop the busy room with the smallest `(end, room)` and push it back with end + duration.

#### Brute force

Track each room's free-at time in a list and scan the rooms for every meeting.

```python
def most_booked(n, meetings):
    free_at = [0] * n
    count = [0] * n
    for s, e in sorted(meetings):
        free = [r for r in range(n) if free_at[r] <= s]
        if free:
            r = free[0]                              # lowest-numbered free room
            free_at[r] = e
        else:
            r = min(range(n), key=lambda x: (free_at[x], x))
            free_at[r] += e - s                      # starts when the room frees
        count[r] += 1
    return count.index(max(count))
```

Time: `O(m log m + mn)`. Space: `O(n)`.

#### Optimized solution

A min-heap of free room numbers and a min-heap of (end, room) for busy rooms.

```python
import heapq

def most_booked(n, meetings):
    free = list(range(n))                  # free room numbers (a sorted list is a valid heap)
    busy = []                              # (end_time, room)
    count = [0] * n
    for s, e in sorted(meetings):
        while busy and busy[0][0] <= s:    # release every room that is free by s
            _, r = heapq.heappop(busy)
            heapq.heappush(free, r)
        if free:
            r = heapq.heappop(free)
            heapq.heappush(busy, (e, r))
        else:                              # wait for the room that frees first
            end, r = heapq.heappop(busy)
            heapq.heappush(busy, (end + e - s, r))
        count[r] += 1
    return count.index(max(count))
```

Time: `O(m log m + m log n)`. Space: `O(n)`.

#### Why it works

**The two heaps hold the right sets.** Invariant before placing a meeting with start `s`: `free` contains exactly the rooms that are free by `s`, and `busy` the rooms still occupied at `s`, keyed by when they free. The release loop establishes it: rooms whose end is `≤ s` move to `free`; since meetings are processed in increasing start order, a room released for one meeting is also free for every later one.

**The choices match the rules.** If some room is free, the smallest number in `free` is the lowest-numbered free room. If none is, the meeting waits; the room it gets is the one with the smallest end time, lowest number on ties: exactly the minimum `(end, room)` in `busy`. It then runs for its original duration `e − s` from that end time. A delayed meeting starts later than its own `s`, but every later meeting has a larger start and is placed after it, so the processing order also respects "earlier original start first" when rooms free up. Each meeting costs `O(log n)` heap work, plus the sort.

Next chapter: [Greedy Algorithms and Their Proofs](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)
