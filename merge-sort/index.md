---
title: "Merge Sort"
description: "How merge sort works, why it is always O(n log n) and stable, bottom-up and linked list versions, and counting inversions. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/merge-sort/
chapter: 32
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["divide-and-conquer","elementary-sorts"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Merge Sort

Guaranteed O(n log n), stable, and the merge step.

Chapter 32 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Write the **merge** of two sorted lists, prove it correct with a loop invariant, and explain why taking ties from the left makes merge sort stable.
- Implement merge sort top-down (with one auxiliary buffer instead of slices), bottom-up, and on a linked list, and prove it correct by strong induction.
- Count its work exactly: `Θ(n log n)` in every case, at most `n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1` comparisons, `Θ(n)` extra memory, and compare with the `⌈log₂ n!⌉` lower bound.
- Apply the practical optimizations (insertion-sort cutoff, skip the merge when the halves are already in order, copy only one half) and explain how they lead to Timsort.
- Use the merge step to **count pairs across the two halves** in `O(n log n)`: inversions, reverse pairs, range sums.
- Explain why merge sort is the algorithm for linked lists and for data that does not fit in memory (external sorting with a `k`-way merge). [Advanced]

**Builds on:**

- [Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md): You need the divide–conquer–combine skeleton, proofs by strong induction, and the idea that the recursive calls may return extra structure (here: a sorted order) to make the combine cheap.
- [Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md): You need insertion sort (used as the base case for small ranges) and the vocabulary stable / in place / adaptive, with chapter 29's inversion count and `⌈log₂ n!⌉` lower bound.

## Introduction

Two librarians each hold a stack of index cards in alphabetical order, and they need one combined stack. Neither has to think hard: look at the top card of each stack, move the one that comes first to the output, repeat. When one stack runs out, put the rest of the other on top. Each step moves one card, so merging stacks of 300 and 400 cards takes at most 700 steps. That operation, **merging**, is the whole idea of merge sort.

Merge sort splits the list in half, sorts each half recursively, and merges the two sorted halves. It was one of the first programs written for a stored-program computer (John von Neumann, 1945). It is guaranteed `Θ(n log n)` on every input, it is stable, it sorts linked lists without extra memory, and it sorts data far bigger than memory. Python's Timsort is a merge sort at heart. Its one real cost is `Θ(n)` extra memory for arrays.

**Predict:** Merging two sorted lists of 4 items each, how many comparisons are needed at least, and at most?

**Answer:** 4 and 7. **At least 4, at most 7.** If every item of one list is smaller than every item of the other, 4 comparisons empty the first list and the rest is copied without comparing. If the lists interleave (`[1, 3, 5, 7]` and `[2, 4, 6, 8]`), every output item except the last needs a comparison: `4 + 4 − 1 = 7`.

## The merge step

**Input:** two sorted lists `left` (length `m`) and `right` (length `k`). **Output:** one sorted list of all `m + k` items. Keep an index into each list; repeatedly compare the two front items, output the smaller and advance past it; when one list is exhausted, output the rest of the other (listing 1).

> **Invariant and proof**
>
> **Invariant** (at each loop test): `out` contains `left[:i]` and `right[:j]`, in sorted order, and every item in `out` is `≤` every item not yet output. **Initialization:** all empty. **Maintenance:** suppose `left[i] <= right[j]`. Since both lists are sorted, `left[i]` is `≤` every remaining item of `left`, and `≤` `right[j]` `≤` every remaining item of `right`. So it is a smallest remaining item; appending it keeps `out` sorted (by the invariant it is `≥` everything in `out`) and keeps the second clause. The other case is symmetric. **Termination:** each iteration outputs one item, so the loop ends when a list is empty; the remaining items of the other list are sorted and `≥` everything in `out`, so appending them gives a sorted list of all `m + k` items. ∎

- **Comparisons:** between `min(m, k)` (one list is entirely smaller) and `m + k − 1` (the lists interleave, and every item except the last is output after a comparison).
- **Time:** `Θ(m + k)`: every item is copied once.
- **Stability:** on a tie, `left[i] <= right[j]` takes the **left** item. The left list holds items that came earlier in the input, so equal items keep their input order. Writing `<` instead silently makes merge sort unstable.

The merge is useful far beyond sorting: merging two sorted logs, the intersection or union of two sorted lists, the "squares of a sorted array" problem (practice problem 1), merging `k` sorted streams (with a heap, [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)), and the skyline merge of chapter 31.

## Merge sort, top-down

To sort `a`: if it has at most one item, it is sorted. Otherwise sort `a[:mid]` and `a[mid:]` recursively, with `mid = len(a) // 2`, and merge the results (listing 2). **Correctness** is strong induction on `n`: lists of length 0 and 1 are sorted; for `n ≥ 2` both halves are strictly shorter (since `1 ≤ mid < n`), so by induction the recursive calls return sorted permutations of the halves, and the merge of two sorted lists is a sorted permutation of their union, which is the whole input.

```text
tree, children indented under their parent:
1..7
  2457
    25
      5
      2
    47
      4
      7
  1236
    13
      1
      3
    26
      2
      6
```

Merge sort on `[5, 2, 4, 7, 1, 3, 2, 6]`. Leaves are single items; each node is the merge of its children, written as its sorted digits (the root is `1 2 2 3 4 5 6 7`). Three levels of merging, each touching all 8 items.

**Running time.** Dividing is `O(1)` with indices and merging is `Θ(n)`, so `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)` ([Analyzing Recursion](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md)): `⌈log₂ n⌉` levels, each merging all `n` items. This holds for **every** input, sorted or not: merge sort is not adaptive, which is both its guarantee and its weakness.

> **Exactly how many comparisons? [Advanced]**
>
> Let `W(n)` be the worst-case number of comparisons. A merge of sizes `⌈n/2⌉` and `⌊n/2⌋` makes at most `n − 1`, so `W(n) = W(⌈n/2⌉) + W(⌊n/2⌋) + n − 1` with `W(1) = 0`. Its solution is `W(n) = n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1`, less than `n log₂ n`. (Proof by strong induction; checked against every permutation for `n ≤ 8`, where the formula gives 0, 1, 3, 5, 8, 11, 14, 17.) The best case is a merge where one half is entirely smaller: for `n = 2ᵏ`, `(n/2) log₂ n` comparisons, exactly half the worst.

Merge sort is within 5% of the theoretical minimum even in its worst case. It still makes about `(n/2) log₂ n` comparisons on sorted input, where insertion sort and Timsort make `n − 1`.

| `n = 1000` | comparisons |
| --- | --- |
| lower bound `⌈log₂ 1000!⌉` (chapter 29) | 8,530 |
| merge sort, random permutation (measured) | 8,732 |
| merge sort, worst case `W(1000)` | 8,977 |
| merge sort, sorted input (measured) | 4,932 |
| merge sort, reversed input (measured) | 5,044 |
| insertion sort, random (chapter 30) | 251,387 |

## Memory: one buffer instead of slices

Listing 2 slices (`a[:mid]`) and builds a new list in every merge. That is clear but allocates `Θ(n log n)` memory in total over the run (freed as it goes, so the **peak** is `Θ(n)`). A real implementation allocates **one** auxiliary buffer of size `n` once and works on index ranges (listing 3): each merge copies `a[lo:hi]` into the buffer and merges back into `a`.

- **Extra space:** `Θ(n)` for the buffer plus `O(log n)` for the recursion stack (depth `⌈log₂ n⌉`, 20 for a million items). Merge sort on arrays is **not in place**. In-place stable merging exists but is complicated and slow in practice [Advanced].
- **Measured** (CPython, random floats): `10⁵` items, slicing 1.00 s, one buffer 0.64 s; `10⁶` items, 12.3 s against 8.7 s. Python's built-in `list.sort` (Timsort in C) takes 0.043 s and 0.63 s: interpreted Python loops cost about 15 times more than the same algorithm in C.
- **Copy only one half** (listing 6): copy `a[lo:mid]` to the buffer and merge it with `a[mid:hi]` in place. The write position `k` never overtakes the read position `j` of the right half (because `k = lo + (i − lo) + (j − mid) < j` while `i < mid`), so no unread right item is overwritten. This halves the copying, and the buffer needs only `n/2` slots, which is what Timsort does.

## Bottom-up merge sort: no recursion

Instead of splitting from the top, start from the bottom: treat the list as `n` sorted runs of length 1, merge neighbouring runs into runs of length 2, then 4, 8, … until one run remains (listing 4). The last run of a round may be shorter; merging handles unequal lengths. **Invariant:** before the round with width `w`, every block `a[lo:lo + w]` with `lo` a multiple of `w` is sorted. Merging pairs of blocks makes every block of width `2w` sorted; after `⌈log₂ n⌉` rounds the width is at least `n`, so the whole list is sorted.

- **Same cost:** `⌈log₂ n⌉` rounds of `Θ(n)` merging, `Θ(n log n)`. When `n` is not a power of two the splits differ from top-down (blocks are powers of two from the left), so the comparison counts differ slightly.
- **No recursion**, so no stack and no recursion limit. It alternates between two arrays ("ping-pong") so that each round reads one and writes the other, avoiding a copy per merge. Measured: 0.59 s for `10⁵` random items, the fastest of the Python versions.
- **Natural merge sort:** instead of starting from runs of length 1, start from the **runs already present** in the input (maximal ascending stretches). Sorted input is one run: `n − 1` comparisons and done. That is the first idea of Timsort ([Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md)).

## Merge sort on linked lists

Merge sort is **the** sorting algorithm for linked lists. Merging two sorted lists needs no buffer: relink the nodes, taking the smaller head each time ([Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md) did this as "merge two sorted lists"). Splitting needs the middle, which the fast/slow pointer walk finds in one pass. The result (listing 5, practice problem 2) is `Θ(n log n)` time with `O(log n)` stack space and **no** extra nodes; a bottom-up version even makes the extra space `O(1)`.

The alternatives fit lists badly. Quick sort and heap sort rely on jumping to arbitrary positions, which costs `O(n)` per jump in a list; insertion sort is `Θ(n²)`. Copying the values into an array, sorting and writing them back works in `O(n)` extra memory, but it is not allowed when nodes carry other data that must move with them.

## Practical optimizations, and the road to Timsort

1. **Insertion sort for small ranges.** Below a cutoff (16 to 64 items) recursion overhead dominates, and insertion sort is faster ([Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md) measured the crossover near 50 in pure Python). It also stays stable.
2. **Skip the merge if the halves are already in order:** if `a[mid − 1] <= a[mid]`, the range is sorted. One comparison per call makes sorted input linear. **Measured** on `10⁶` sorted items: 6.3 s without the test, 0.38 s with it.
3. **Copy only the left half** into the buffer (previous section).
4. **Merge existing runs** instead of fixed halves (natural merge sort), choose the merge order carefully so merges stay balanced, and **gallop** (exponential search, chapter 28) when one run keeps winning, so that merging `[1 … 1000]` with `[2000 … 3000]` takes about `log` comparisons instead of 1,000. Together these are **Timsort** (Python, Java objects, Android, V8) and its successor Powersort (Python 3.11+).

**Theory against practice.** In Python the cutoff barely changes random-input time (0.63 s against 0.64 s for `10⁵` items), because insertion sort's inner loop is interpreted too; the "skip if ordered" test, by contrast, changes the complexity on sorted input from `Θ(n log n)` to `Θ(n)`. Measure before believing an optimization.

Merge sort wins when you need a guarantee, stability, a linked list or sequential access; quick sort wins on raw speed for arrays in memory ([Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md), [Heap Sort](https://sanoy24.github.io/dsa-academy-site/heap-sort/index.md)).

|  | merge sort | quick sort | heap sort |
| --- | --- | --- | --- |
| worst case | `Θ(n log n)` | `Θ(n²)` (expected `Θ(n log n)`) | `Θ(n log n)` |
| stable | yes | no | no |
| extra space (arrays) | `Θ(n)` | `O(log n)` stack | `O(1)` |
| linked lists | natural, `O(log n)` or `O(1)` extra | awkward | no |
| external / parallel | yes: sequential access, independent halves | partly | no |
| typical speed on arrays | good | usually fastest (cache-friendly, in place) | slower (scattered accesses) |

## Counting pairs across the split

Many counting problems ask for the number of pairs `i < j` satisfying some condition on `a[i]` and `a[j]`. Checking all pairs is `Θ(n²)`. Merge sort divides the pairs into three groups: both in the left half, both in the right half (counted recursively), and **cross pairs** with `i` in the left and `j` in the right. For cross pairs only the **values** matter, not their positions inside each half, because every left index is smaller than every right index. So both halves may be sorted first, and in sorted halves the cross pairs can be counted with two pointers in linear time.

**Inversions** (`a[i] > a[j]`): during the merge, when the right item `right[j]` is output before `left[i]`, it is smaller than `left[i]` and every later left item: that is `len(left) − i` cross inversions at once (listing 7; chapter 11 used it as a practice problem). The same skeleton counts **reverse pairs** (`a[i] > 2a[j]`, practice problem 4), pairs of prefix sums in a range (**count of range sum**, the mastery challenge), and "smaller numbers after self" (sort indices instead of values).

> **Count before you merge when the condition is not the sort order**
>
> For inversions the condition "`left[i] > right[j]`" is exactly the merge's comparison, so counting can happen inside the merge. For `a[i] > 2a[j]` it is not: an item may be output before the pair is decided. Count in a **separate** two-pointer pass over the two sorted halves, then merge. Both passes are linear, so the total stays `Θ(n log n)`.

## External sorting and k-way merging

*Advanced/Optional*

To sort 100 GB on a machine with 1 GB of memory, merge sort's sequential access pattern is exactly right. **Phase 1:** read 1 GB at a time, sort it in memory, write it out as a sorted **run**: 100 runs. **Phase 2:** merge all 100 runs at once with a min-heap holding the current front item of each run (`k`-way merge, `O(log k)` per item, [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)), reading each run through a small buffer. Each phase reads and writes the data once: two passes, about 400 GB of I/O, and `≈ log₂ 100 ≈ 6.6` comparisons per item in the merge.

- Merging pairs of runs instead would take `⌈log₂ 100⌉ = 7` merge passes, 3.5 times the I/O. Disk and network time dominate, so external sorts merge as many runs at once as memory buffers allow.
- In Python, `heapq.merge(*runs)` is a lazy `k`-way merge of sorted iterables: it holds one item per run and yields the output in order, so it works on files.
- Databases (sort-merge join, index builds), `sort` on the command line (GNU sort spills runs to temporary files), and MapReduce's shuffle phase all work this way. Parallel merge sort sorts the halves on different cores or machines, since they are independent.

## See it

*Interactive figure on the page: Merge sort step by step. In each merge, predict which side supplies the next item before pressing *Next step*.*

```text
tree, children indented under their parent:
1..7
  2457
    25
      5
      2
    47
      4
      7
  1236
    13
      1
      3
    26
      2
      6
```

The recursion tree of merge sort on 8 items: `log₂ 8 = 3` levels of merges, each level touching every item once, `Θ(n log n)` in total.

```text
array: [1, 4, 7, |, 2, 3, 8, 9]
i -> index 0
j -> index 4
highlighted indexes: 0, 4
```

Merging `[1, 4, 7]` with `[2, 3, 8, 9]`: compare the fronts, output the smaller, advance its index. Worked example 1 traces it.

```text
array: [2, 3, 5, |, 1, 4]
highlighted indexes: 0, 1, 2, 3
```

Counting inversions while merging: when 1 (right) is output first, it is smaller than all three remaining left items, so 3 cross inversions are counted at once.

## The code

### Listing 1: Merging two sorted lists

```python
def merge(left, right):
    """One sorted list from two sorted lists. Stable: ties come from left."""
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:        # <= keeps equal items in input order
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    out.extend(left[i:])               # at most one of these is non-empty
    out.extend(right[j:])
    return out

print(merge([1, 4, 7], [2, 3, 8, 9]))    # [1, 2, 3, 4, 7, 8, 9]
print(merge([], [5]), merge([2, 2], [2]))  # [5] [2, 2, 2]
```

- Line 3: `i` and `j` mark the first item of each list not yet output.
- Lines 4–10: While both lists have items, the smaller front item is a smallest remaining item overall (both lists are sorted), so it goes next. Each iteration makes one comparison and outputs one item.
- Line 5: `<=`, not `<`: on a tie the left item goes first. Since the left list holds earlier input items, this is what makes merge sort stable.
- Lines 11–12: One list is exhausted; the rest of the other is sorted and no smaller than anything output, so it is appended without comparisons.

### Listing 2: Merge sort, top-down (the clear version)

```python
def merge(left, right):
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

def merge_sort(a):
    """A new sorted list. Stable; Theta(n log n) on every input."""
    if len(a) <= 1:
        return a[:]                    # base case: already sorted (copy)
    mid = len(a) // 2
    return merge(merge_sort(a[:mid]), merge_sort(a[mid:]))

print(merge_sort([5, 2, 4, 7, 1, 3, 2, 6]))   # [1, 2, 2, 3, 4, 5, 6, 7]
print(merge_sort([]), merge_sort([1]))        # [] [1]
```

- Lines 1–8: The merge of listing 1, compressed.
- Lines 12–13: Lists of 0 or 1 items are sorted. Returning a copy keeps the function's contract ("a new list") for every input.
- Lines 14–15: Divide at the middle (`1 ≤ mid < n` for `n ≥ 2`, so both halves are strictly smaller), conquer both halves, combine with the merge. Correct by strong induction on `n`.
- Line 15: The slices copy `n` items per level, which the `Θ(n)` merge already pays for, so the total stays `Θ(n log n)`; but each call allocates new lists, which listing 3 avoids.

### Listing 3: Merge sort with one auxiliary buffer

```python
def merge_sort(a):
    """Sort list a in place (using one buffer of size n). Stable."""
    aux = [None] * len(a)              # allocated once

    def sort(lo, hi):                  # sorts a[lo:hi]
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        sort(lo, mid)
        sort(mid, hi)
        aux[lo:hi] = a[lo:hi]          # copy both sorted halves
        i, j = lo, mid
        for k in range(lo, hi):        # merge aux[lo:mid], aux[mid:hi] into a
            if i < mid and (j >= hi or aux[i] <= aux[j]):
                a[k] = aux[i]
                i += 1
            else:
                a[k] = aux[j]
                j += 1

    sort(0, len(a))
    return a

data = [5, 2, 4, 7, 1, 3, 2, 6]
merge_sort(data)
print(data)                            # [1, 2, 2, 3, 4, 5, 6, 7]
```

- Line 3: The only allocation: `n` slots. Total extra memory is `Θ(n)` plus the `O(log n)` stack.
- Lines 5–10: Half-open ranges, the same convention as chapter 31. A range of size 0 or 1 is sorted.
- Line 11: Copy the two sorted halves out, so the merge can overwrite `a[lo:hi]` freely.
- Lines 13–19: Fill each output position `k` with the smaller front item. The condition reads: take from the left if the left still has items **and** (the right is exhausted **or** the left front is `≤` the right front). The `<=` keeps it stable. One `for` loop replaces the "copy the leftovers" step of listing 1.

### Listing 4: Bottom-up merge sort (iterative, ping-pong buffers)

```python
def merge_sort_bottom_up(a):
    """Sort list a in place without recursion. Stable."""
    n = len(a)
    src, dst = a[:], [None] * n
    width = 1                          # src consists of sorted blocks of this width
    while width < n:
        for lo in range(0, n, 2 * width):
            mid, hi = min(lo + width, n), min(lo + 2 * width, n)
            i, j = lo, mid
            for k in range(lo, hi):    # merge src[lo:mid] and src[mid:hi] into dst
                if i < mid and (j >= hi or src[i] <= src[j]):
                    dst[k] = src[i]
                    i += 1
                else:
                    dst[k] = src[j]
                    j += 1
        src, dst = dst, src            # the merged round becomes the source
        width *= 2
    a[:] = src
    return a

print(merge_sort_bottom_up([5, 2, 4, 7, 1, 3, 2]))   # [1, 2, 2, 3, 4, 5, 7]
```

- Lines 4–5: Two arrays: every round reads `src` and writes `dst`. Initially every block of width 1 is sorted.
- Lines 7–8: Merge each pair of neighbouring blocks. `min(…, n)` clips the last pair: the right block may be short or empty (`mid == hi`), in which case the loop just copies the left block.
- Lines 17–18: Swap the roles instead of copying back: "ping-pong". After the round, blocks of width `2 * width` are sorted.
- Line 19: After `⌈log₂ n⌉` rounds, `src` is one sorted block; copy it into the caller's list.

### Listing 5: Merge sort on a singly linked list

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

def sort_list(head):
    """Sort by relinking nodes. O(n log n) time, O(log n) stack."""
    if head is None or head.next is None:
        return head
    slow, fast = head, head.next       # find the end of the first half
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    second, slow.next = slow.next, None    # cut the list in two
    left, right = sort_list(head), sort_list(second)
    dummy = tail = ListNode()
    while left and right:              # merge by relinking
        if left.val <= right.val:
            tail.next, left = left, left.next
        else:
            tail.next, right = right, right.next
        tail = tail.next
    tail.next = left or right          # attach the leftover run
    return dummy.next

print(to_list(sort_list(build([4, 2, 1, 3]))))   # [1, 2, 3, 4]
```

- Lines 1–17: The `ListNode` class and the test helpers `build` (Python list → linked list) and `to_list` (back).
- Lines 22–24: Fast/slow pointers: `fast` moves two steps per `slow` step, so when `fast` reaches the end, `slow` is at the end of the first half. Starting `fast` at `head.next` makes a two-node list split 1 + 1 (starting both at `head` would split it 2 + 0 and recurse forever).
- Lines 25–26: Cut after `slow` and sort both halves. Python evaluates the right side of a multiple assignment first, so `second` gets the old `slow.next` before it is set to `None`.
- Lines 27–35: Merge by relinking: no new nodes except the dummy head. `<=` keeps it stable. When one list ends, the other is attached in one step.

### Listing 6: Optimized: insertion cutoff, skip ordered halves, copy one half

```python
def merge_sort_fast(a, cutoff=24):
    aux = [None] * (len(a) // 2 + 1)   # only the left half is ever copied

    def insertion(lo, hi):
        for i in range(lo + 1, hi):
            x, j = a[i], i - 1
            while j >= lo and a[j] > x:
                a[j + 1] = a[j]
                j -= 1
            a[j + 1] = x

    def sort(lo, hi):
        if hi - lo <= cutoff:
            insertion(lo, hi)
            return
        mid = (lo + hi) // 2
        sort(lo, mid)
        sort(mid, hi)
        if a[mid - 1] <= a[mid]:       # already in order: nothing to merge
            return
        size = mid - lo
        aux[:size] = a[lo:mid]         # copy the left half only
        i, j, k = 0, mid, lo
        while i < size and j < hi:
            if aux[i] <= a[j]:
                a[k] = aux[i]; i += 1
            else:
                a[k] = a[j]; j += 1
            k += 1
        a[k:k + size - i] = aux[i:size]    # leftover left items; right ones are in place

    sort(0, len(a))
    return a

import random
random.seed(8)
data = [random.randint(0, 50) for _ in range(1000)]
print(merge_sort_fast(data[:]) == sorted(data))     # True
```

- Line 2: The buffer only ever holds a left half, so about `n/2` slots suffice, half of listing 3.
- Lines 12–15: Small ranges go to insertion sort (stable, fast for tiny `n`).
- Lines 19–20: If the last item of the left half is `≤` the first of the right, the range is already sorted. On sorted input every call stops here after one comparison: `Θ(n)` in total.
- Lines 21–29: Merge the copied left half with the right half, which stays in `a`. The write index `k` equals `lo + i + (j - mid)`, which is less than `j` while `i < size`, so an unread right item is never overwritten.
- Line 30: If the left half runs out first, the remaining right items are already in their final places. If the right runs out first, copy the remaining left items.

### Listing 7: Counting cross pairs: inversions in O(n log n)

```python
def sort_count(a):
    """(sorted copy of a, number of inversions i < j with a[i] > a[j])."""
    if len(a) <= 1:
        return a[:], 0
    mid = len(a) // 2
    left, inv_left = sort_count(a[:mid])
    right, inv_right = sort_count(a[mid:])
    merged, i, j, cross = [], 0, 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i]); i += 1
        else:                          # right[j] < left[i], left[i+1], ...
            cross += len(left) - i
            merged.append(right[j]); j += 1
    merged += left[i:] + right[j:]
    return merged, inv_left + inv_right + cross

print(sort_count([2, 3, 5, 1, 4]))     # ([1, 2, 3, 4, 5], 4)
```

- Lines 6–7: Inversions inside each half, counted recursively. The halves come back sorted.
- Lines 12–14: When `right[j]` is output first, it is smaller than `left[i]` and therefore smaller than every remaining left item: `len(left) - i` cross inversions. Equal items are not inversions, which `<=` on line 10 respects.
- Line 16: Every pair `i < j` is in the left half, the right half, or crosses: the three counts add up. `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`.

### Listing 8: Checking the comparison count against the formula

```python
import math
import random
from itertools import permutations

def comparisons(a):
    """Comparisons made by top-down merge sort (listing 2) on a."""
    count = 0
    def sort(a):
        nonlocal count
        if len(a) <= 1:
            return a
        mid = len(a) // 2
        left, right = sort(a[:mid]), sort(a[mid:])
        out, i, j = [], 0, 0
        while i < len(left) and j < len(right):
            count += 1
            if left[i] <= right[j]:
                out.append(left[i]); i += 1
            else:
                out.append(right[j]); j += 1
        return out + left[i:] + right[j:]
    sort(a)
    return count

def worst(n):                          # n * ceil(log2 n) - 2^ceil(log2 n) + 1
    if n <= 1:
        return 0
    L = math.ceil(math.log2(n))
    return n * L - 2 ** L + 1

print(all(max(comparisons(list(p)) for p in permutations(range(n))) == worst(n)
          for n in range(1, 8)))                        # True
random.seed(5)
n = 1000
print(comparisons(random.sample(range(n), n)), worst(n),
      math.ceil(math.lgamma(n + 1) / math.log(2)))      # 8732 8977 8530
```

- Lines 5–23: Listing 2 with a counter on the comparison.
- Lines 25–29: The closed form of `W(n) = W(⌈n/2⌉) + W(⌊n/2⌋) + n − 1`.
- Lines 31–32: Exhaustive check: for every `n ≤ 7`, the worst permutation needs exactly `W(n)` comparisons.
- Lines 33–36: On 1,000 random items: 8,732 comparisons, between the lower bound `⌈log₂ 1000!⌉ = 8,530` (computed with `lgamma`, since `log n! = lgamma(n + 1)`) and the worst case 8,977.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| merge of sizes `m` and `k` | `min(m, k)` comparisons | – | `m + k − 1` comparisons | `Θ(m + k)` output | Each comparison outputs one item; the leftovers of the other list need none. |
| merge sort, arrays | `Θ(n log n)` | `Θ(n log n)` | `Θ(n log n)` | `Θ(n)` buffer + `O(log n)` stack | `T(n) = 2T(n/2) + Θ(n)` on every input: `⌈log₂ n⌉` levels, each merging `n` items. |
| comparisons, exactly | `(n/2) log₂ n` for `n = 2ᵏ` | – | `n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1` | – | Solution of `W(n) = W(⌈n/2⌉) + W(⌊n/2⌋) + n − 1`; best when one half is always entirely smaller. Measured 8,732 random, 4,932 sorted for `n = 1000`. |
| with "skip if `a[mid−1] <= a[mid]`" | `Θ(n)` (sorted input) | – | `Θ(n log n)` | `Θ(n)` | One comparison per call when every range is already in order. Measured 0.38 s vs 6.3 s on `10⁶` sorted items. |
| bottom-up merge sort | – | – | `Θ(n log n)` | `Θ(n)`, no stack | `⌈log₂ n⌉` rounds of merging all `n` items. |
| linked list merge sort | – | – | `Θ(n log n)` | `O(log n)` top-down, `O(1)` bottom-up | Merging relinks nodes; the split walks half the list per call, `Θ(n)` per level. |
| counting cross pairs (inversions, reverse pairs, range sums) | – | – | `Θ(n log n)` | `Θ(n)` | A linear two-pointer pass over the two sorted halves per call. |
| `k`-way merge of `N` items | – | – | `O(N log k)` | `O(k)` heap | Each item enters and leaves a heap of `k` fronts once. |

**Theory against practice.** Merge sort is within 5% of the comparison lower bound, yet pure-Python merge sort is 15 times slower than `list.sort` (0.64 s against 0.043 s for `10⁵` items): the gap is interpretation overhead, not the algorithm. And because merge sort is not adaptive, Timsort beats it by orders of magnitude on nearly sorted data, where it needs only `n − 1` comparisons.

## Worked examples

### Merging step by step

Merge `[1, 4, 7]` and `[2, 3, 8, 9]`. Count the comparisons.

**Step 1.** **1 vs 2:** output 1 (left). **4 vs 2:** output 2 (right). **4 vs 3:** output 3 (right).

```text
array: [1, 4, 7, |, 2, 3, 8, 9]
i -> index 1
j -> index 6
highlighted indexes: 1, 6
```

**Step 2.** **4 vs 8:** output 4. **7 vs 8:** output 7. The left list is empty after 5 comparisons.

**Step 3.** **Leftovers:** append `[8, 9]` without comparing. Output `[1, 2, 3, 4, 7, 8, 9]`.

```text
array: [1, 2, 3, 4, 7, 8, 9]
```

**Step 4.** **Count:** 5 comparisons, between `min(3, 4) = 3` and `3 + 4 − 1 = 6`. Every comparison output one item; the last two items came free.

**Takeaway:** A merge outputs one item per comparison until one list is empty; the cost is linear in the total length.

### Top-down merge sort on eight items

Trace merge sort on `[5, 2, 4, 7, 1, 3, 2, 6]` level by level, and count comparisons per level.

**Step 1.** **Split** down to single items: `5 | 2 | 4 | 7 | 1 | 3 | 2 | 6`.

**Step 2.** **Level 3 (pairs):** `[2, 5]`, `[4, 7]`, `[1, 3]`, `[2, 6]`: 4 merges, 1 comparison each, 4 in total.

```text
array: [2 5, 4 7, 1 3, 2 6]
```

**Step 3.** **Level 2:** `[2, 5] + [4, 7]` → `[2, 4, 5, 7]` (2 vs 4, 5 vs 4, 5 vs 7: 3 comparisons); `[1, 3] + [2, 6]` → `[1, 2, 3, 6]` (3 comparisons). 6 in total.

```text
array: [2 4 5 7, 1 2 3 6]
```

**Step 4.** **Level 1:** `[2, 4, 5, 7] + [1, 2, 3, 6]`: 2 vs 1 → 1; 2 vs 2 → **left 2** (tie, stable); 4 vs 2 → 2; 4 vs 3 → 3; 4 vs 6 → 4; 5 vs 6 → 5; 7 vs 6 → 6; then 7. 7 comparisons.

```text
tree, children indented under their parent:
1..7
  2457
    25
      5
      2
    47
      4
      7
  1236
    13
      1
      3
    26
      2
      6
```

**Step 5.** **Total:** `4 + 6 + 7 = 17` comparisons, exactly the worst case `W(8) = 8 · 3 − 8 + 1 = 17`. Three levels, each touching all 8 items: `n log₂ n = 24` item moves.

**Takeaway:** Merge sort does `⌈log₂ n⌉` levels of merging, each linear: `Θ(n log n)` regardless of the input order.

### Counting inversions while merging

Count the inversions of `[3, 1, 2, 5, 4]` with `sort_count` (listing 7), showing the cross count at each merge.

**Step 1.** **Split:** `[3, 1]` and `[2, 5, 4]`; then `[3] | [1]` and `[2] | [5, 4]`, and `[5] | [4]`.

**Step 2.** **`[3] + [1]`:** 1 is output before 3: cross `1 − 0 = 1`. Result `[1, 3]`, 1 inversion (3, 1).

**Step 3.** **`[5] + [4]`:** 4 first: cross 1. **`[2] + [4, 5]`:** 2 first, then 4, 5: cross 0. Right half `[2, 4, 5]`, 1 inversion (5, 4).

**Step 4.** **Top merge `[1, 3] + [2, 4, 5]`:** 1 (left); 2 (right) beats 3: cross += `2 − 1 = 1` (the pair (3, 2)); 3 (left); 4, 5 copied. Cross 1.

```text
array: [1, 3, |, 2, 4, 5]
highlighted indexes: 1, 3
```

**Step 5.** **Total:** `1 + 1 + 1 = 3`: (3, 1), (3, 2), (5, 4). A direct check of all 10 pairs agrees. `Θ(n log n)` instead of `Θ(n²)`.

**Takeaway:** Every pair is inside the left half, inside the right half, or crosses. Sorted halves let you count crossing pairs in bulk.

### Planning an external sort

Sort 200 GB of records on a machine with 2 GB of usable memory. How many sorted runs do you create, how many merge passes are needed with a 100-way merge, and how does that compare with merging two runs at a time?

**Step 1.** **Phase 1 (run creation):** read 2 GB, sort in memory, write a run. `200 / 2 = 100` runs of 2 GB. Cost: read and write 200 GB once.

**Step 2.** **Phase 2 with a 100-way merge:** keep a heap of the 100 run fronts and a 20 MB read buffer per run (2 GB / 100). One pass: read and write 200 GB again. Total I/O: `2 × 400 = 800` GB moved (two reads and two writes of everything). Comparisons in the merge: about `log₂ 100 ≈ 6.6` per record.

**Step 3.** **Two-way merging instead:** `⌈log₂ 100⌉ = 7` passes of 400 GB I/O each (2,800 GB), plus phase 1: 3,200 GB, four times as much. At 500 MB/s that is about 1.8 hours against 27 minutes.

**Step 4.** **Why not more ways?** With `k` runs the per-run buffer is `2 GB / k`. Very small buffers turn sequential reads into many small random reads, which disks handle poorly. 100 buffers of 20 MB are still large sequential reads, so one pass is ideal here.

**Takeaway:** For data larger than memory, cost is passes over the data: create memory-sized sorted runs, then merge as many as the buffers allow, ideally in one pass.

## Mistakes and edge cases

### Using `<` in the merge

`if left[i] < right[j]` takes the right item on ties: the output is still sorted, but equal items from the right half jump ahead of those from the left, and the sort is no longer stable. Multi-key sorts that rely on stability then break silently. Use `<=`.

### Forgetting the leftovers

Stopping when either list is empty without appending the rest of the other loses items: `merge([1, 5], [2])` would return `[1, 2]`. Append both remainders (at most one is non-empty), or use a single loop over the output positions as in listing 3.

### A split that does not shrink

With half-open ranges, `mid = (lo + hi) // 2` and the base case `hi - lo <= 1`, both halves are non-empty. Using inclusive ranges with `sort(lo, mid)` and `sort(mid, hi)` (instead of `mid + 1`) recurses forever on a range of size 2. In linked lists, starting both fast and slow pointers at `head` splits two nodes as 2 + 0: the same infinite recursion.

### "Merge sort is in place"

On arrays it needs `Θ(n)` extra memory for merging (listing 6 reduces it to `n/2`). It sorts in place only on linked lists, where merging relinks nodes. If memory is tight and stability is not needed, heap sort is in place with `O(1)` extra.

### "Merge sort is fast on sorted input"

Plain merge sort is not adaptive: on sorted input it still makes about `(n/2) log₂ n` comparisons and copies everything at every level (measured 6.3 s for `10⁶` sorted items). Only the "skip if `a[mid − 1] <= a[mid]`" test or run detection (natural merge sort, Timsort) makes it linear.

### Empty input, one item, all equal, odd lengths

Test `[]`, `[x]`, two items in both orders, all-equal lists (stability and no lost duplicates), and odd lengths where the halves differ by one. In counting problems, test equal values: whether they count as pairs depends on `<` versus `<=` in the condition.

### Counting inside the merge when the condition differs

For reverse pairs (`a[i] > 2a[j]`) or range sums, counting while merging gives wrong answers, because the merge order is decided by `a[i]` versus `a[j]`, not by your condition. Count with a separate two-pointer pass over the sorted halves, then merge. Also watch Python's `sorted(...)` inside the recursion: it is correct but makes each level `O(n log n)`, so the total becomes `O(n log² n)`; say so if you use it.

## Summary

- **Merge:** repeatedly output the smaller front item of two sorted lists, then append the leftovers. `Θ(m + k)` time, between `min(m, k)` and `m + k − 1` comparisons. `<=` (ties from the left) makes merge sort **stable**.
- **Merge sort:** split at the middle, sort both halves, merge. Correct by strong induction; `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)` on **every** input; at most `n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1` comparisons, within 5% of the `⌈log₂ n!⌉` lower bound.
- **Memory:** `Θ(n)` buffer + `O(log n)` stack on arrays; allocate one buffer, not slices (measured 0.64 s vs 1.00 s for `10⁵`); copying only the left half needs `n/2`. Not in place on arrays.
- **Bottom-up:** merge runs of width 1, 2, 4, …; no recursion. **Natural** merge sort starts from existing runs: linear on sorted input, the first idea of Timsort.
- **Linked lists:** fast/slow split and relinking merge: `Θ(n log n)` with `O(log n)` stack (or `O(1)` bottom-up). The standard list sort.
- **Optimizations:** insertion sort below a cutoff, skip the merge if `a[mid − 1] <= a[mid]` (`Θ(n)` on sorted input: 0.38 s vs 6.3 s for `10⁶`), copy one half, gallop. Together with run detection: Timsort.
- **Counting cross pairs:** pairs inside each half are counted recursively; cross pairs depend only on values, so count them in the sorted halves with forward-moving pointers. Inversions, reverse pairs, range sums: `Θ(n log n)`.
- **External sorting** [Advanced]: sort memory-sized runs, then one `k`-way heap merge; cost is measured in passes over the data.

### Templates

#### Merge two sorted lists

```python
def merge(left, right):
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:           # <= : stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]
```

#### Merge sort with one buffer

```python
def merge_sort(a):
    aux = [None] * len(a)
    def sort(lo, hi):
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        sort(lo, mid); sort(mid, hi)
        aux[lo:hi] = a[lo:hi]
        i, j = lo, mid
        for k in range(lo, hi):
            if i < mid and (j >= hi or aux[i] <= aux[j]):
                a[k] = aux[i]; i += 1
            else:
                a[k] = aux[j]; j += 1
    sort(0, len(a))
    return a
```

#### Count cross pairs, then merge

```python
def solve(a):                         # (sorted a, count of pairs i < j with cond)
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    left, cl = solve(a[:mid])
    right, cr = solve(a[mid:])
    cross, j = 0, 0
    for x in left:                    # monotone condition: j only moves forward
        while j < len(right) and cond(x, right[j]):
            j += 1
        cross += j
    return merge(left, right), cl + cr + cross
```

## Practice problems

### Squares of a sorted array

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/merge-sort/#pr-merge-sort-squares-sorted

Given `nums` sorted in non-decreasing order (it may contain negatives), return the squares of its items, also sorted in non-decreasing order. Aim for `O(n)`.

#### Examples

```text
nums = [-4, -1, 0, 3, 10]
=> [0, 1, 9, 16, 100]

nums = [-7, -3, 2, 3, 11]
=> [4, 9, 9, 49, 121]
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `−10⁴ ≤ nums[i] ≤ 10⁴`
- `nums` is sorted.

#### Hints

1. Squaring and sorting works in `O(n log n)`. What structure does the list of squares have?
2. The negative part, squared, is **decreasing**; the non-negative part, squared, is increasing. That is two sorted sequences.
3. The largest square is at one of the two ends. Fill the output from the back with two pointers.

#### Brute force

Square everything and sort.

```python
def sorted_squares(nums):
    return sorted(x * x for x in nums)
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

A merge from the outside in: compare the absolute values at both ends, place the larger square at the back of the output, move that pointer inward.

```python
def sorted_squares(nums):
    n = len(nums)
    out = [0] * n
    lo, hi = 0, n - 1
    for k in range(n - 1, -1, -1):     # fill from the largest square down
        if abs(nums[lo]) > abs(nums[hi]):
            out[k] = nums[lo] * nums[lo]
            lo += 1
        else:
            out[k] = nums[hi] * nums[hi]
            hi -= 1
    return out
```

Time: `O(n)`. Space: `O(n)` for the output.

#### Why it works

**Invariant:** `out[k + 1:]` holds the largest `n − 1 − k` squares in sorted order, and `nums[lo:hi + 1]` holds the items not yet placed. The largest remaining square belongs to an item with the largest absolute value among `nums[lo:hi + 1]`. Because `nums` is sorted, absolute values decrease from the left end towards zero and increase from zero to the right end, so that item is at `lo` or at `hi`. Placing its square at position `k` keeps the invariant. This is the merge step, run backwards, on the two sorted sequences "negatives reversed" and "non-negatives".

### Sort a linked list in O(n log n)

- Level: easy
- Patterns: Linked-list surgery, Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/merge-sort/#pr-merge-sort-sort-list

Sort a singly linked list in ascending order in `O(n log n)` time, by relinking its nodes (do not create a node per value), and return the new head.

#### Examples

```text
head = [4, 2, 1, 3]
=> [1, 2, 3, 4]

head = [-1, 5, 3, 4, 0]
=> [-1, 0, 3, 4, 5]
```

#### Constraints

- `0 ≤ n ≤ 5 × 10⁴`
- `−10⁵ ≤ val ≤ 10⁵`

#### Hints

1. Insertion sort (chapter 30) is `O(n²)`. Which `O(n log n)` sort needs no random access?
2. Find the middle with fast and slow pointers and cut the list there.
3. Sort both halves recursively and merge by relinking, using a dummy head.

#### Brute force

Insertion sort into a sorted list with a dummy head (chapter 30's practice problem).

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

def sort_list(head):
    dummy = ListNode()
    while head:
        node, head = head, head.next
        prev = dummy
        while prev.next and prev.next.val <= node.val:
            prev = prev.next
        node.next, prev.next = prev.next, node
    return dummy.next
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Top-down merge sort: fast/slow split, recurse, relinking merge (listing 5).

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

def sort_list(head):
    if head is None or head.next is None:
        return head
    slow, fast = head, head.next
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    second, slow.next = slow.next, None
    left, right = sort_list(head), sort_list(second)
    dummy = tail = ListNode()
    while left and right:
        if left.val <= right.val:
            tail.next, left = left, left.next
        else:
            tail.next, right = right, right.next
        tail = tail.next
    tail.next = left or right
    return dummy.next
```

Time: `Θ(n log n)`. Space: `O(log n)` recursion stack.

#### Why it works

**Split:** with `fast` starting one node ahead, the loop stops with `slow` at node `⌈n/2⌉`, so for `n ≥ 2` both halves are non-empty and strictly shorter: the recursion terminates. **Merge:** the relinking merge is listing 1 with pointers; its invariant is that `dummy.next … tail` is a sorted chain of all nodes already taken, each `≤` every remaining node. **Whole algorithm:** strong induction on `n`, as for arrays. **Cost:** each level of recursion walks and merges all `n` nodes once, over `⌈log₂ n⌉` levels. A bottom-up version (merge runs of length 1, 2, 4, … by walking the list) avoids the stack entirely: `O(1)` extra space, the strict reading of "constant space" in this classic problem.

### Merge k sorted lists, round by round

- Level: medium
- Patterns: K-way merge, Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/merge-sort/#pr-merge-sort-merge-k-rounds

Given `lists`, a list of `k` sorted Python lists with `N` items in total, return one sorted list of all items. Do it in `O(N log k)` time **without a heap**, using only the two-list merge. (The heap solution is in [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md).)

#### Examples

```text
lists = [[1, 4, 5], [1, 3, 4], [2, 6]]
=> [1, 1, 2, 3, 4, 4, 5, 6]

lists = []
=> []
```

#### Constraints

- `0 ≤ k ≤ 10⁴`
- `0 ≤ N ≤ 10⁵`
- Each list is sorted; lists may be empty.

#### Hints

1. Merging the lists one after another into a growing result: how many times is an item of the first list copied?
2. Up to `k` times, so `O(kN)`. Instead, merge the lists in pairs, then the results in pairs, like bottom-up merge sort.
3. Each round halves the number of lists and copies every item once.

#### Brute force

Merge each list into an accumulated result, one after another.

```python
def merge(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]

def merge_k(lists):
    result = []
    for lst in lists:
        result = merge(result, lst)
    return result
```

Time: `O(kN)` worst case: early items are re-copied in every later merge. Space: `O(N)`.

#### Optimized solution

Rounds of pairwise merges: lists 0+1, 2+3, …; repeat until one list remains.

```python
def merge(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]

def merge_k(lists):
    if not lists:
        return []
    while len(lists) > 1:
        lists = [merge(lists[i], lists[i + 1]) if i + 1 < len(lists) else lists[i]
                 for i in range(0, len(lists), 2)]
    return lists[0]
```

Time: `O(N log k)`: `⌈log₂ k⌉` rounds, each `O(N)` (plus `O(k)` list overhead). Space: `O(N)`.

#### Why it works

**Correctness:** every round replaces pairs of sorted lists by their merges, which are sorted and contain the same items, so after the last round the single list is a sorted arrangement of all items. **Cost:** in each round every item takes part in exactly one merge (or is carried over), so a round costs `O(N)`; the number of lists goes from `k` to `⌈k/2⌉`, so there are `⌈log₂ k⌉` rounds. **Why the sequential version is slow:** with `k` lists of `N/k` items each, the `i`-th merge copies about `iN/k` items, and summing over `i = 1 … k` gives about `kN/2`. This is the difference between a balanced merge tree (depth `log k`) and a lopsided one (depth `k`), the balance lesson of chapter 31.

### Reverse pairs

- Level: hard
- Patterns: Divide and conquer, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/merge-sort/#pr-merge-sort-reverse-pairs

Count the pairs of indices `i < j` with `nums[i] > 2 * nums[j]`.

#### Examples

```text
nums = [1, 3, 2, 3, 1]
=> 2

nums = [2, 4, 3, 5, 1]
=> 3
```

- (3, 1) at indices (1, 4) and (3, 4).
- (4, 1), (3, 1) and (5, 1). The pair (2, 1) does not count: 2 > 2 · 1 is false.

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- Values fit in 32-bit integers (negative allowed).

#### Hints

1. Checking every pair is `O(n²)`. Split the list in halves: which pairs are not counted inside the halves?
2. Cross pairs depend only on values: a left value `x` and a right value `y` form a pair if `x > 2y`. Sort both halves first.
3. In sorted halves, as `x` increases, the set of right values with `2y < x` only grows. One pointer into the right half, moving forward, counts them all in linear time.
4. Count first, then merge: the merge order (`x` versus `y`) is not the counting condition (`x` versus `2y`).

#### Brute force

Check every pair.

```python
def reverse_pairs(nums):
    n = len(nums)
    return sum(1 for i in range(n) for j in range(i + 1, n) if nums[i] > 2 * nums[j])
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Merge sort; before each merge, count cross pairs with a forward-moving pointer into the sorted right half.

```python
def reverse_pairs(nums):
    def solve(a):                      # (sorted a, number of reverse pairs in a)
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, cl = solve(a[:mid])
        right, cr = solve(a[mid:])
        cross, j = 0, 0
        for x in left:                 # x increases, so j only moves forward
            while j < len(right) and x > 2 * right[j]:
                j += 1
            cross += j                 # right[:j] all satisfy x > 2y
        merged, i, k = [], 0, 0
        while i < len(left) and k < len(right):
            if left[i] <= right[k]:
                merged.append(left[i]); i += 1
            else:
                merged.append(right[k]); k += 1
        return merged + left[i:] + right[k:], cl + cr + cross
    return solve(nums)[1]
```

Time: `Θ(n log n)`. Space: `Θ(n)`.

#### Why it works

**Decomposition.** Every pair `i < j` lies in the left half, the right half, or crosses; the first two kinds are counted recursively. For a crossing pair, the index condition `i < j` holds automatically, so only the values matter, and reordering each half (sorting it) does not change the number of crossing pairs.

**Counting in sorted halves.** For a left value `x`, the right values with `2y < x` form a **prefix** of the sorted right half (if `2y < x` and `y′ ≤ y`, then `2y′ < x`). As `x` grows, the condition gets weaker, so the prefix only grows: the pointer `j` never moves back. The loop costs `O(len(left) + len(right))`, the merge the same, so `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`. Negative numbers need no special case: the prefix argument only uses that `y ↦ 2y` is increasing. (Python integers do not overflow; in Java or C++, compute `2 * right[j]` in 64 bits.)

### Global and local inversions

- Level: interview
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/merge-sort/#pr-merge-sort-global-local

`nums` is a permutation of `0, 1, …, n − 1`. A **global inversion** is a pair `i < j` with `nums[i] > nums[j]`; a **local inversion** is an index `i` with `nums[i] > nums[i + 1]`. Return `True` if the number of global inversions equals the number of local inversions. Can you do it in `O(n)`?

#### Examples

```text
nums = [1, 0, 2]
=> True

nums = [1, 2, 0]
=> False
```

- One global inversion (1, 0), which is also local.
- Global: (1, 0), (2, 0). Local: only (2, 0).

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `nums` is a permutation of `0 … n − 1`.

#### Hints

1. Counting global inversions with merge sort and comparing works in `O(n log n)`. Can you avoid counting?
2. Every local inversion is a global one. So the counts are equal exactly when there is **no** global inversion between positions at least 2 apart.
3. Where can the value `v` stand if no item is inverted with anything two or more positions away?
4. Show the condition is equivalent to `|nums[i] − i| ≤ 1` for every `i`.

#### Brute force

Count global inversions with merge sort (listing 7), count local ones directly, compare.

```python
def is_ideal_permutation(nums):
    def sort_count(a):
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, x = sort_count(a[:mid])
        right, y = sort_count(a[mid:])
        merged, i, j, cross = [], 0, 0, 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i]); i += 1
            else:
                cross += len(left) - i
                merged.append(right[j]); j += 1
        return merged + left[i:] + right[j:], x + y + cross
    local = sum(1 for i in range(len(nums) - 1) if nums[i] > nums[i + 1])
    return sort_count(nums)[1] == local
```

Time: `Θ(n log n)`. Space: `Θ(n)`.

#### Optimized solution

The counts are equal if and only if every value is at most one position away from its sorted position: `|nums[i] − i| ≤ 1`.

```python
def is_ideal_permutation(nums):
    return all(abs(v - i) <= 1 for i, v in enumerate(nums))
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Reduction.** Local inversions are the global inversions with `j = i + 1`. So "global = local" means: no inversion `(i, j)` with `j ≥ i + 2` (call it a **far** inversion).

**If some `|nums[i] − i| ≥ 2`, there is a far inversion.** Case `v = nums[i] ≥ i + 2`: there are `v ≥ i + 2` values smaller than `v`, but only `i` positions before `i`, so at least 2 smaller values stand after position `i`; they cannot both be at `i + 1`, so one is at a position `≥ i + 2`: a far inversion. Case `v ≤ i − 2`: there are `n − 1 − v ≥ n − i + 1` larger values but only `n − 1 − i` positions after `i`, so at least 2 larger values stand before `i`, one of them at position `≤ i − 2`: a far inversion.

**If every `|nums[i] − i| ≤ 1`, there is no far inversion.** For `j ≥ i + 2`: `nums[i] ≤ i + 1 ≤ j − 1 ≤ nums[j]`, so `nums[i] < nums[j]` (they are distinct). ∎ The brute force is the merge-sort count of this chapter; the interview answer is noticing that you only need to know **whether** a far inversion exists, not how many inversions there are. (An equivalent `O(n)` test: `max(nums[:i]) < nums[i + 1]` for every `i`, checked with a running maximum.)

Next chapter: [Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)
