---
title: "Arrays"
description: "How arrays work in memory, why indexing is O(1), what insert and delete cost, and in-place techniques in Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/arrays/
chapter: 12
part: "Data Structures"
label: Essential
prerequisites: ["python-toolkit"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Arrays

Contiguous memory, O(1) indexing and the cost of shifting.

Chapter 12 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define an array by its three properties (one contiguous block, a fixed number of slots, equal-size slots) and explain what each property buys and costs.
- Derive the address formula `base + i × s` and use it to prove that indexing is `O(1)` for every index.
- Implement insertion and deletion at any position by shifting, in the correct direction, and prove their `O(n − i)` cost and `Θ(n)` average.
- Use the in-place techniques every later chapter relies on: swapping from both ends, the read/write pointer for compaction, and rotation by three reversals.
- Explain how a Python list differs from a textbook array (it stores references), and when `array.array` or `bytearray` is the better tool.
- Store a 2D grid in one flat array with row-major indexing, and avoid the `[[0] * m] * n` aliasing bug.
- Explain why sequential access is faster than scattered access on real hardware, and separate that constant factor from the Big-O. [Advanced]

**Builds on:**

- [Python's Built-ins and What They Cost](https://sanoy24.github.io/dsa-academy-site/python-toolkit/index.md): The price list for `list`: indexing and `append` are cheap, `insert(i, x)` and `pop(i)` shift, `x in a` scans. This chapter explains *why* by building an array by hand, and the next one explains how `append` stays cheap.

## Introduction

A street of identical houses numbered 0, 1, 2, … has a useful property: if every plot is 20 metres wide and the street starts at the corner, house 37 is exactly `37 × 20 = 740` metres from the corner. You do not need to walk past houses 0 to 36 to find it. You compute where it is and go straight there.

An **array** is that street in memory: a row of equal-size slots laid out one after another, so the position of any slot is a single multiplication away. That one property, finding element `i` without looking at any other element, is why the array is the most used data structure in computing, and why almost every other structure in this course (dynamic arrays, heaps, hash tables, matrices, DP tables) is built on top of one.

The same street also shows the array's weakness. To fit a new house between numbers 3 and 4, every house from 4 onward must move one plot down the street. Arrays are superb at **finding** a position and poor at **making room** in the middle. This chapter makes both facts precise and teaches the techniques that work with the layout instead of against it.

**Predict:** An array holds 1,000 elements and has room for more. Inserting a new element at index 0 means some elements must move. How many?

**Answer:** 1000. **All 1,000.** Index 0 is occupied, so the element there moves to index 1, which pushes the element at 1 to 2, and so on to the end. Inserting at index `i` moves the `n − i` elements from `i` onward; at the front that is all `n`. Inserting at the end moves none.

## What an array is

An **array** is a sequence of elements stored in **one contiguous block of memory**, divided into **slots of equal size**, with a **fixed number of slots** chosen when the block is created. Each slot is identified by its **index**: the first slot is index 0, the last is index `n − 1`.

Every cost in this chapter follows from one of these three properties.

| Property | What it buys | What it costs |
| --- | --- | --- |
| **Contiguous**: one block, no gaps | The position of slot `i` is computable; the hardware reads neighbouring slots fast | Making room in the middle means moving elements; growing means finding a new, larger block |
| **Equal-size slots** | Every slot is the same distance from the next, so one formula finds them all | Elements of different sizes cannot be stored directly (store fixed-size *references* to them instead) |
| **Fixed number of slots** | No bookkeeping: the block never changes size | You must know the capacity in advance; when it is full, you cannot add (the next chapter solves this) |

Two numbers describe an array at any moment: its **capacity** (how many slots the block has) and its **size** or **length** (how many of them currently hold elements, always the first `size` slots). In a strict textbook array, size equals capacity. In practice, most arrays keep some free slots at the end so that adding an element is cheap; that is how this chapter's code works, and it is the starting point of [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md).

```text
array: [10, 20, 30, 40, ·, ·]
size = 4 -> index 3
highlighted indexes: 4, 5
```

Capacity 6, size 4. Slots 0 to 3 hold elements; the highlighted slots 4 and 5 are allocated but unused. Elements always occupy a prefix: there are no holes in the middle.

## Why indexing is O(1): the address formula

Memory is a long row of numbered bytes ([Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md)). Suppose the array starts at byte address `base` and every slot is `s` bytes wide. Slot 0 occupies bytes `base` to `base + s − 1`, slot 1 starts right after it at `base + s`, slot 2 at `base + 2s`, and in general:

```text
address(i) = base + i × s
```

The address of slot `i`. One multiplication and one addition, whatever `i` and `n` are.

An array of 8-byte slots starting at byte 1000.

| Index | 0 | 1 | 2 | 3 | … | i |
| --- | --- | --- | --- | --- | --- | --- |
| Address (base = 1000, s = 8) | 1000 | 1008 | 1016 | 1024 | … | 1000 + 8i |

**Claim:** reading or writing `a[i]` costs `O(1)`. **Proof:** computing `base + i × s` is a constant number of arithmetic operations, and in the machine model reading or writing one word at a known address is one step. Neither depends on `i` or on `n`, so the cost is bounded by a constant. ∎ Contrast a linked list ([Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md)), where element `i` can only be reached by following `i` links from the start: `O(i)`.

> **Why indices start at 0**
>
> With 0-based indices the formula is `base + i × s`. With 1-based indices it would be `base + (i − 1) × s`: an extra subtraction on every access. Zero-based indexing makes the index mean "how many slots past the start", which is also why `a[i:j]` has `j − i` elements and why `range(n)` is `0 … n − 1`.

**Bounds.** The formula happily computes an address for `i = n` or `i = −5`, but that memory belongs to something else. Languages like C do not check, and reading past the end is a classic source of bugs and security holes. Python checks every index and raises `IndexError`, with one twist: **negative indices count from the end**, so `a[-1]` is the last element. That is convenient, and it also means an index computed as `i − 1` at `i = 0` silently reads the last element instead of failing (see Pitfalls).

## Operations and their costs: search, insert, delete

### Search by value

The address formula finds a *position*. It cannot find a *value*: nothing about the layout says where 42 is. In an unsorted array the only option is **linear search**, checking slots `0, 1, 2, …` until a match: `O(1)` in the best case (found at index 0), `O(n)` in the worst (absent, or last). If the array is **sorted**, binary search halves the range each step and needs only `O(log n)` ([Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)). Keeping an array sorted is therefore a trade: faster search, but every insertion must put the new element in its place.

### Insert at index i

Slots `i` to `n − 1` are occupied and there must be no hole, so each of those `n − i` elements moves one slot right, and then the new element is written into slot `i`. The shifting must go **from the end backwards**: copy slot `n − 1` into slot `n`, then `n − 2` into `n − 1`, and so on down to `i`. Going forwards would copy slot `i` into `i + 1` first and overwrite the element that was there before it had been moved.

```text
array: [A, B, X, C, D, ·]
i = 2 -> index 2
highlighted indexes: 3, 4
```

Inserting `X` at index 2 into `[A, B, C, D]`: `D` moved from 3 to 4, then `C` from 2 to 3 (highlighted), then `X` was written into slot 2. Two moves: `n − i = 4 − 2`.

### Delete at index i

Removing the element in slot `i` leaves a hole, which is closed by moving each of the `n − i − 1` elements after it one slot **left**, this time **from the gap forwards**: copy `i + 1` into `i`, then `i + 2` into `i + 1`, and so on.

### The costs, and the average case

A fixed-capacity array of size `n`. Inserting into a full array is impossible without a bigger block: see [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md).

| Operation | Best | Worst | Why |
| --- | --- | --- | --- |
| Read / write `a[i]` | `O(1)` | `O(1)` | address formula |
| Search by value (unsorted) | `O(1)` | `O(n)` | linear scan until found |
| Search by value (sorted) | `O(1)` | `O(log n)` | binary search halves the range |
| Insert at the end (room left) | `O(1)` | `O(1)` | nothing to shift |
| Insert at index `i` | `O(1)` (`i = n`) | `O(n)` (`i = 0`) | `n − i` elements shift right |
| Delete at index `i` | `O(1)` (`i = n − 1`) | `O(n)` (`i = 0`) | `n − i − 1` elements shift left |

**Average case.** If the insertion position is equally likely to be any of the `n + 1` positions `0, 1, …, n`, the expected number of moves is the average of `n, n − 1, …, 0`:

```text
(1/(n + 1)) × (0 + 1 + … + n) = (1/(n + 1)) × n(n + 1)/2 = n/2
```

Expected shifts for a uniformly random insertion position. `n/2` is still `Θ(n)`: on average, half the array moves.

Measured on CPython 3.13 (50,000 insertions into a growing list): always at the front 1.34 s, always in the middle 0.70 s, always at the end 4.5 ms. The middle costs half the front, as the formula predicts; the end is about 300 times faster because nothing moves.

## Working in place: swaps, read/write pointers and reversals

An algorithm is **in place** if it uses only `O(1)` extra memory beyond its input: a few index variables, no second array. Since shifting is expensive and copying costs memory, the classic array techniques rearrange elements *within* the array by moving each one a small, bounded number of times. Three of them recur through the whole course.

### 1. Two indices moving towards each other

To reverse an array, swap the first and last elements, then the second and second-to-last, moving `lo` right and `hi` left until they meet. Each swap puts two elements in their final place, so `⌊n/2⌋` swaps reverse the whole array: `O(n)` time, `O(1)` extra space. This is the simplest form of the [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) pattern.

### 2. The read/write pointer (compaction)

To remove every element that fails a test while keeping the order of the rest, do not delete them one by one: each deletion shifts the tail, and `k` deletions cost `O(nk)`. Instead, scan once with a **read** index, and copy each element you want to keep to a **write** index that only advances when something is kept. Elements are moved at most once, so the pass is `O(n)`.

**Invariant:** after the read index has passed position `r`, slots `a[0:write]` hold exactly the kept elements of `a[0:r+1]`, in their original order. It holds at the start (nothing read, nothing kept) and each step preserves it (a kept element is appended at `write`; a dropped one is skipped). When the scan ends, `a[0:write]` is the answer. Because `write ≤ read` always, the write never overwrites an element that has not been read yet.

### 3. Rotation by three reversals

Rotating right by `k` moves the last `k` elements to the front: `[1, 2, 3, 4, 5, 6, 7]` rotated by 3 is `[5, 6, 7, 1, 2, 3, 4]`. The in-place method: reverse the whole array, then reverse the first `k` elements, then reverse the rest. Worked example 3 traces it and proves it correct. It costs `O(n)` time (each element is swapped at most twice) and `O(1)` extra space, against `O(n)` extra space for `a[-k:] + a[:-k]`.

> **In place is not free of cost, and not always required**
>
> In place saves memory, but it destroys the input, which the caller may still need. In Python, a fresh list built by a comprehension is often clearer and, because the loop runs in C, sometimes faster. Use in-place techniques when the problem demands `O(1)` extra space (interviewers often do) or when the data is too large to copy.

## Arrays in Python: list, array.array and bytearray

Python has no built-in type called "array" in the textbook sense. The **list** is an array, but its slots hold **references** (8-byte addresses on a 64-bit machine), not the values themselves. The objects live elsewhere in memory ([Memory and References](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)). That is how a list holds values of different types and sizes: every slot is the same size because every slot holds an address.

```text
tree, children indented under their parent:
list
  s0
    7
  s1
    "hi"
  s2
    3.5
```

The list `[7, "hi", 3.5]`: three equal-size slots (`s0`–`s2`, the middle row) in one block, each holding a reference to an object stored somewhere else. Indexing finds the slot in `O(1)`; following the reference is one more step.

This costs memory. A list of a million distinct integers uses about **40 MB** measured with `tracemalloc`: 8 MB for the slots, plus about 32 bytes for each integer object. The standard-library **`array.array`** stores the values themselves in the slots, like a C array, so all elements must have one numeric type (`'i'` for C ints, `'q'` for 64-bit ints, `'d'` for floats). The same million 64-bit integers take about **8 MB**. **`bytearray`** is the same idea for bytes (values 0–255), mutable, one byte per slot.

Measured on 64-bit CPython 3.13. All four index in `O(1)` and insert in the middle in `O(n)`: they are all arrays.

| Type | Slots hold | Element types | Memory for `10⁶` ints | Use for |
| --- | --- | --- | --- | --- |
| `list` | references | anything, mixed | ≈ 40 MB | almost everything in interviews and everyday code |
| `array.array('q')` | the values | one numeric type | ≈ 8 MB | large homogeneous numeric data in pure Python |
| `bytearray` | bytes | 0–255 | 1 MB per `10⁶` bytes | binary data, mutable byte buffers |
| `tuple` | references | anything | as `list`, no spare slots | fixed records, dict keys |

For numerical work, the third-party library **NumPy** provides arrays of values with operations that loop in C; it is the reason Python is used for scientific computing. Interviews and this course use plain lists. The asymptotic costs are the same for all of them; the differences are memory and constant factors.

## Two-dimensional arrays: row-major layout

A grid of `R` rows and `C` columns can be stored in **one** array of `R × C` slots by laying the rows end to end: row 0 first, then row 1, and so on. This is **row-major** order. Cell `(r, c)` is preceded by `r` full rows of `C` cells and then `c` cells of its own row, so:

```text
index(r, c) = r × C + c        and back:  r = index // C,  c = index % C
```

Row-major indexing for an `R × C` grid. Still `O(1)` per access.

```text
array: [0,0, 0,1, 0,2, 1,0, 1,1, 1,2]
index(1, 1) = 4 -> index 4
highlighted indexes: 3, 4, 5
```

A `2 × 3` grid flattened row by row. Cell `(1, 1)` is at `1 × 3 + 1 = 4`. Row 1 (highlighted) is one contiguous run of slots.

In Python the usual representation is a **list of lists**, `grid[r][c]`: an outer list of references to row lists. Each row is contiguous, the rows are not adjacent to each other, and access is two `O(1)` indexings. The flat form saves the outer list and keeps everything in one block; the list of lists is easier to read. Both are fine; [Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md) uses the list of lists.

> **`[[0] * C] * R` makes R references to one row**
>
> `[0] * C` builds one row. Multiplying the *outer* list copies the **reference** to that row `R` times, so every "row" is the same list object, and writing one cell changes the whole column:
>
> ```python
> grid = [[0] * 3] * 2
> grid[0][0] = 9
> print(grid)            # [[9, 0, 0], [9, 0, 0]]  both rows changed
>
> grid = [[0] * 3 for _ in range(2)]   # a new list per row
> grid[0][0] = 9
> print(grid)            # [[9, 0, 0], [0, 0, 0]]
> ```
>
> `[0] * C` itself is safe because integers are immutable: assigning to a cell replaces the reference in that slot, it does not change the shared `0` object.

## Strengths, weaknesses, alternatives and real uses

| Strengths | Weaknesses |
| --- | --- |
| `O(1)` access to any index | `O(n)` insertion and deletion except at the end |
| Compact: no per-element pointers (for value arrays) | Fixed capacity; growing needs a new block and a copy |
| Sequential scans are very fast on real hardware (caches) | Search by value is `O(n)` unless the array is kept sorted |
| Simple, and the base of most other structures | Inserting into a sorted array to keep it sorted is `O(n)` per insertion |

**Use an array** when you access elements by position, scan them in order, or add and remove mostly at the end. That describes most data. **Look elsewhere** when the workload is dominated by something an array is slow at:

| If you need… | Use | Chapter |
| --- | --- | --- |
| fast insert and remove at both ends | `collections.deque` | [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md) |
| fast insert and remove in the middle, given a position | a linked list | [Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md) |
| "is this value present?" in `O(1)` | a hash set | [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md) |
| the smallest element, repeatedly, under insertions | a heap | [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) |
| sorted order under insertions and deletions | a balanced search tree | [Balanced Trees](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md) |

**Real uses:** image pixels (a flat row-major array of colour values), audio samples, the buffer behind every string, network packets (`bytearray`), lookup tables indexed by a small integer (counting sort, a 26-slot letter count), the storage of heaps and hash tables, and every DP table. Whenever the key is a small integer, an array indexed by it is the fastest map there is.

## Theory versus practice: caches reward contiguity

*Advanced/Optional*

The RAM model says every memory access costs one step. Real hardware does not: the processor keeps small, fast **caches** close to it and fetches memory in **cache lines** of 64 bytes at a time. Reading `a[i]` from main memory brings `a[i + 1]`, `a[i + 2]`, … (whatever fits in the line) into the cache as a side effect, so a sequential scan pays the slow trip roughly once per 64 bytes. Hardware **prefetchers** also notice sequential patterns and fetch ahead. Scattered accesses, as in following linked-list pointers, can pay the full trip every time.

You can see this even through Python's interpreter overhead. Summing a `3000 × 3000` list of lists of floats **row by row** took 1.05 s; the same loop **column by column** (`for c …: for r …: grid[r][c]`) took 2.55 s. Same number of additions, same `Θ(R × C)`; the column order jumps to a different row list on every access. In C, where the interpreter cost disappears, the gap is often 5–10×.

The lesson is the one from [Chapter 9](https://sanoy24.github.io/dsa-academy-site/python-toolkit/index.md): Big-O decides how cost *grows*; constant factors, including memory layout, decide which of two algorithms with the same growth is faster. Traverse arrays in storage order, and prefer arrays to pointer-based structures when both have the same complexity.

## See it

*Interactive figure on the page: Step through two pointers on an array. The **Reverse in place** tab runs `reverse_range`; **Move zeroes** shows the read and write pointers of compaction (a practice problem below: try it first if you want to solve it unaided).*

```text
array: [12, 7, 3, 9, 5]
base + 3 × 8 -> index 3
highlighted indexes: 3
```

Indexing: `a[3]` is found at `base + 3 × 8` without looking at slots 0–2.

```text
array: [3, 1, 3, 2, 3, 4]
write -> index 2
read -> index 4
highlighted indexes: 0, 1
```

Compaction, removing every 3 from `[3, 1, 3, 2, 3, 4]`. The read index has reached 4; the kept values 1 and 2 have been copied to slots 0 and 1 (highlighted), and `write` = 2 is where the next kept value goes. `write ≤ read` always.

```text
array: [7, 6, 5, 1, 2, 3, 4]
k = 3 -> index 2
highlighted indexes: 0, 1, 2
```

Rotation by 3, midway. After reversing everything (`[7, 6, 5, 4, 3, 2, 1]`) and then the last four (`[1, 2, 3, 4]`), one reversal remains: the first three, `7 6 5` → `5 6 7`, giving `[5, 6, 7, 1, 2, 3, 4]`.

```text
0 1 2 3
4 5 6 7
8 9 10 11
highlighted (row, column): (1, 2)
```

Row-major numbering of a `3 × 4` grid: each cell shows its flat index. Cell `(1, 2)` is `1 × 4 + 2 = 6`; going back, `6 // 4 = 1` and `6 % 4 = 2`.

## The code

### Listing 1: A fixed-capacity array, built by hand

```python
class FixedArray:
    """An array of fixed capacity. Slots 0 .. size-1 hold the elements."""

    def __init__(self, capacity):
        self.slots = [None] * capacity      # one block, allocated once
        self.size = 0

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self.slots[i]

    def insert(self, i, x):
        if self.size == len(self.slots):
            raise OverflowError("array is full")
        if not 0 <= i <= self.size:
            raise IndexError(i)
        for j in range(self.size, i, -1):   # shift right, from the end
            self.slots[j] = self.slots[j - 1]
        self.slots[i] = x
        self.size += 1

    def delete(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        x = self.slots[i]
        for j in range(i, self.size - 1):   # shift left, from the gap
            self.slots[j] = self.slots[j + 1]
        self.size -= 1
        self.slots[self.size] = None        # clear the vacated slot
        return x

    def find(self, x):
        for j in range(self.size):          # linear search
            if self.slots[j] == x:
                return j
        return -1

a = FixedArray(5)
for x in [10, 20, 40]:
    a.insert(a.size, x)                     # append: nothing shifts
a.insert(2, 30)                             # 40 moves right
print(a.slots, a.size)                      # [10, 20, 30, 40, None] 4
print(a.delete(0), a.slots)                 # 10 [20, 30, 40, None, None]
print(a.find(40), a.find(99))               # 2 -1
```

- Lines 4–6: `[None] * capacity` allocates every slot at once; the block never grows. `size` counts the slots in use, always a prefix `0 .. size − 1`.
- Lines 8–11: Indexing checks the bounds, then reads one slot: `O(1)`. The check uses `size`, not the capacity: slots past `size` exist but hold no element.
- Lines 13–17: Insertion can fail two ways: the array is full, or `i` is outside `0 … size`. Note `i == size` is allowed: that is an append.
- Lines 18–21: The shift runs `j = size, size − 1, …, i + 1`, copying slot `j − 1` into slot `j`. Going **backwards** matters: each slot is copied before it is overwritten. That is `size − i` moves, then one write: `O(n − i)`.
- Lines 23–31: Deletion saves the element, then copies `j + 1` into `j` for `j = i … size − 2`, **forwards** from the gap: `size − i − 1` moves. Clearing the old last slot is not needed for correctness, but it drops the reference so the object can be freed.
- Lines 33–37: Search by value has no shortcut in an unsorted array: check each slot. `O(1)` if found first, `O(n)` if absent.
- Lines 39–45: Inserting 30 at index 2 moves only 40 (one element after the position). Deleting index 0 moves the three elements after it.

### Listing 2: In place: reverse, compact and rotate

```python
def reverse_range(a, lo, hi):
    """Reverse a[lo..hi] (inclusive) in place."""
    while lo < hi:
        a[lo], a[hi] = a[hi], a[lo]
        lo += 1
        hi -= 1

def remove_all(a, val):
    """Remove every val from a in place, keeping order. Returns the new length."""
    write = 0
    for read in range(len(a)):
        if a[read] != val:
            a[write] = a[read]          # keep it: copy down to write
            write += 1
    del a[write:]                       # drop the leftover tail once
    return write

def rotate_right(a, k):
    """Rotate a right by k positions in place."""
    n = len(a)
    if n == 0:
        return
    k %= n                              # rotating by n changes nothing
    reverse_range(a, 0, n - 1)          # whole array
    reverse_range(a, 0, k - 1)          # first k
    reverse_range(a, k, n - 1)          # the rest

nums = [1, 2, 3, 4, 5, 6, 7]
rotate_right(nums, 3)
print(nums)                             # [5, 6, 7, 1, 2, 3, 4]
vals = [3, 1, 3, 2, 3, 4]
print(remove_all(vals, 3), vals)        # 3 [1, 2, 4]
```

- Lines 1–6: Swap the two ends and move both indices inwards. Each swap fixes two elements; the loop stops when the indices meet or cross. `⌊(hi − lo + 1)/2⌋` swaps, `O(1)` extra space. Python's tuple assignment `a[lo], a[hi] = a[hi], a[lo]` swaps without a temporary variable you have to name.
- Lines 8–16: The read/write pointer. `read` visits every slot once; `write` advances only for kept values, so `write ≤ read` and nothing unread is overwritten. Each element is copied at most once: `O(n)`. `del a[write:]` removes the stale tail in one `O(n − write)` operation, instead of one deletion per removed value.
- Lines 18–26: `k %= n` handles `k ≥ n` (rotating by `n` is the identity) and makes `k = 0` a no-op: `reverse_range(a, 0, −1)` does nothing because `lo < hi` fails. Three reversals, each element swapped at most twice: `O(n)` time, `O(1)` extra space. Worked example 3 proves the result is correct.

### Listing 3: A grid stored in one flat array

```python
class Grid:
    """An R x C grid stored row by row (row-major) in one flat list."""

    def __init__(self, rows, cols, fill=0):
        self.rows, self.cols = rows, cols
        self.cells = [fill] * (rows * cols)

    def _index(self, r, c):
        if not (0 <= r < self.rows and 0 <= c < self.cols):
            raise IndexError((r, c))
        return r * self.cols + c

    def get(self, r, c):
        return self.cells[self._index(r, c)]

    def set(self, r, c, value):
        self.cells[self._index(r, c)] = value

    def row(self, r):
        start = r * self.cols
        return self.cells[start:start + self.cols]   # one contiguous slice

g = Grid(2, 3)
g.set(1, 1, 5)
g.set(0, 2, 7)
print(g.cells)          # [0, 0, 7, 0, 5, 0]
print(g.row(1))         # [0, 5, 0]
print(divmod(4, 3))     # (1, 1): flat index 4 is cell (1, 1)
```

- Lines 4–6: One list of `R × C` slots. Because `fill` is shared by every slot, use an immutable value (a number, `None`); the aliasing danger of `[[0] * C] * R` does not arise here because there are no row lists to share.
- Lines 8–11: The bounds check must test `r` and `c` separately. Checking only `0 <= r * C + c < R * C` would accept `(0, C)`, which is really `(1, 0)`: the flat index wraps into the next row.
- Lines 19–21: A row is a contiguous run of `C` slots starting at `r × C`, so it can be sliced out directly (`O(C)` for the copy). A column is not contiguous: its cells are `C` slots apart.
- Line 28: `divmod(i, C)` returns `(i // C, i % C)`, the inverse of the formula: flat index back to `(r, c)`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Read or write `a[i]` | `O(1)` | `O(1)` | `O(1)` | `O(1)` | The address `base + i × s` takes a constant number of operations for any `i`. |
| Search by value, unsorted | `O(1)` | `Θ(n)` | `O(n)` | `O(1)` | Linear scan. Best: found at index 0. If the target is at a uniformly random position, about `n/2` checks on average; absent means all `n`. |
| Search by value, sorted | `O(1)` | – | `O(log n)` | `O(1)` | Binary search halves the candidate range each step ([Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)). |
| Insert at the end (room left) | `O(1)` | – | `O(1)` | `O(1)` | Write into slot `size`; nothing shifts. If the array is full, a fixed array cannot grow: see Dynamic Arrays. |
| Insert at index `i` | `O(1)` at the end | `Θ(n)` | `O(n)` at the front | `O(1)` | `n − i` elements shift right. A uniformly random position shifts `n/2` on average. |
| Delete at index `i` | `O(1)` at the end | `Θ(n)` | `O(n)` at the front | `O(1)` | `n − i − 1` elements shift left to close the gap. |
| Reverse; rotate by `k` (three reversals) | – | – | `O(n)` | `O(1)` | `⌊n/2⌋` swaps; rotation is three reversals, each element swapped at most twice. |
| Remove all matches (read/write compaction) | – | – | `O(n)` | `O(1)` | One pass; each element is copied at most once. Deleting matches one by one would be `O(nk)` for `k` matches. |
| Grid cell `(r, c)`, row-major | – | – | `O(1)` | `O(R × C)` total | Index `r × C + c`, then an ordinary array access. |

`n` is the number of elements. "Average" here assumes the position (or the target's position) is uniformly random; it is a statement about inputs, not about luck in the algorithm. Space is *extra* space beyond the array itself, which takes `Θ(n)`.

## Worked examples

### Tracing an insertion, and why the shift goes backwards

An array of capacity 6 holds `[A, B, C, D]`. Insert `X` at index 1. Trace the shifting, count the moves, and show what goes wrong if you shift forwards.

**Step 1.** **Start.** size = 4. The elements at indices 1, 2, 3 (`B`, `C`, `D`) must each move one slot right: `n − i = 4 − 1 = 3` moves.

```text
array: [A, B, C, D, ·, ·]
i -> index 1
```

**Step 2.** **j = 4:** copy slot 3 into slot 4. `D` now appears twice; that is fine, slot 3 will be overwritten next.

```text
array: [A, B, C, D, D, ·]
highlighted indexes: 4
```

**Step 3.** **j = 3, j = 2:** copy `C` into slot 3, then `B` into slot 2.

```text
array: [A, B, B, C, D, ·]
highlighted indexes: 2, 3
```

**Step 4.** **Write:** `X` into slot 1, size becomes 5. Three moves and one write, as predicted.

```text
array: [A, X, B, C, D, ·]
highlighted indexes: 1
```

**Step 5.** **Counterexample: shifting forwards.** Copy slot 1 into 2 first: `[A, B, B, D]`. `C` is gone before it was moved. Continuing, slot 2 into 3 gives `[A, B, B, B]`, and so on: every element after the position becomes `B`. Copy **away from** the gap's direction of growth: when making room on the right, start at the right end.

```text
array: [A, B, B, B, B, ·]
highlighted indexes: 2, 3, 4
```

**Takeaway:** Insertion at `i` costs `n − i` moves. Shift right from the end; shift left (deletion) from the gap. The rule: never overwrite a slot before its element has been copied.

### Remove duplicates from a sorted array, in place

Given a **sorted** list `a`, keep one copy of each value at the front, in order, using `O(1)` extra space. Return the number of distinct values `k`; the first `k` slots must hold them. Trace `a = [1, 1, 2, 3, 3, 3, 4]`.

**Step 1.** **Idea.** Because the list is sorted, equal values are adjacent, so a value is new exactly when it differs from the last value *kept*. Use the read/write pointer: `write` is the number of distinct values kept so far; the last kept value is `a[write − 1]`. Start with `write = 1` (the first element is always kept; an empty list returns 0).

```text
array: [1, 1, 2, 3, 3, 3, 4]
write -> index 1
read -> index 1
```

**Step 2.** **read = 1:** `a[1] = 1` equals the last kept `a[0] = 1`: skip. **read = 2:** `2 ≠ 1`: copy to slot 1, write = 2.

```text
array: [1, 2, 2, 3, 3, 3, 4]
write -> index 2
read -> index 2
highlighted indexes: 1
```

**Step 3.** **read = 3:** `3 ≠ 2`: copy to slot 2, write = 3. **read = 4, 5:** both 3, equal to the last kept: skip.

```text
array: [1, 2, 3, 3, 3, 3, 4]
write -> index 3
read -> index 5
highlighted indexes: 2
```

**Step 4.** **read = 6:** `4 ≠ 3`: copy to slot 3, write = 4. Done: `k = 4`, and `a[0:4] = [1, 2, 3, 4]`. The rest of the list is leftover and can be ignored or deleted with `del a[4:]`.

```text
array: [1, 2, 3, 4, 3, 3, 4]
write -> index 4
highlighted indexes: 0, 1, 2, 3
```

**Step 5.** **Why it is correct.** Invariant: after reading position `r`, `a[0:write]` holds each distinct value of `a[0:r+1]` once, in order. A value equal to `a[write − 1]` is a repeat (sorted input puts all copies together), and one that differs is larger than everything kept, so appending it keeps the order. **Cost:** one pass, `O(n)` time, `O(1)` extra space. Calling `a.pop(i)` on each duplicate instead would cost `O(n)` per duplicate, `O(n²)` for a list of mostly duplicates.

**Takeaway:** When an array operation would shift the tail many times, look for a single pass that moves each element once. The read/write pointer is that pass.

### Rotation by three reversals, with a proof

Rotate `a = [1, 2, 3, 4, 5, 6, 7]` right by `k = 3` in place, giving `[5, 6, 7, 1, 2, 3, 4]`. Trace the three-reversal method and prove it works for every `n` and `k`.

**Step 1.** **Name the two blocks.** Split `a` into `X` = the first `n − k` elements and `Y` = the last `k`: `X = [1, 2, 3, 4]`, `Y = [5, 6, 7]`. The array is `XY`; the goal is `YX`.

**Step 2.** **Reverse everything.** Reversing a concatenation reverses the order of the blocks *and* each block: `rev(XY) = rev(Y) rev(X)`. Result: `[7, 6, 5, 4, 3, 2, 1]`.

```text
array: [7, 6, 5, 4, 3, 2, 1]
highlighted indexes: 0, 1, 2
```

**Step 3.** **Reverse the first `k`.** The first `k` slots hold `rev(Y)`; reversing it gives `Y`: `[5, 6, 7, 4, 3, 2, 1]`.

```text
array: [5, 6, 7, 4, 3, 2, 1]
highlighted indexes: 3, 4, 5, 6
```

**Step 4.** **Reverse the rest.** The last `n − k` slots hold `rev(X)`; reversing gives `X`: `[5, 6, 7, 1, 2, 3, 4]` = `YX`. ∎

```text
array: [5, 6, 7, 1, 2, 3, 4]
```

**Step 5.** **Proof in general.** The only fact used is `rev(XY) = rev(Y) rev(X)`: in `XY` the last element is the last of `Y`, which reversal puts first, and so on; the `k` elements of `Y` end up, reversed, in the first `k` slots. Then `rev(rev(Y)) = Y` and `rev(rev(X)) = X`. Nothing depends on the values, on `n` or on `k`, as long as `0 ≤ k < n`, which `k %= n` guarantees. **Edge cases:** `k = 0` gives `Y` empty, and all three reversals together restore the original; `n = 0` returns early.

**Step 6.** **Cost.** The three reversals perform `⌊n/2⌋ + ⌊k/2⌋ + ⌊(n − k)/2⌋ ≤ n` swaps: `O(n)` time, `O(1)` extra. **Alternatives:** `a[:] = a[-k:] + a[:-k]` is `O(n)` time but `O(n)` extra space; rotating by one position `k` times is `O(nk)`, which is `O(n²)` when `k ≈ n/2`.

**Takeaway:** Rotation is "swap two blocks", and two blocks can be swapped in place by reversing the whole and then each part. The proof is one identity: `rev(XY) = rev(Y) rev(X)`.

### Deleting many positions: one at a time versus one pass

A list of `n` readings must have every position in a set `bad` removed, `|bad| = k`. A colleague writes `for i in sorted(bad, reverse=True): del a[i]`. Analyse it, explain why it deletes from the back, and give a better method.

**Step 1.** **Why reverse order?** Deleting index `i` shifts every later element one slot left, so every index *greater* than `i` in `bad` would now point at the wrong element. Deleting the largest index first only shifts elements that come after it, which have already been dealt with. **Counterexample in forward order:** `a = [10, 20, 30]`, `bad = {0, 1}`: `del a[0]` gives `[20, 30]`, then `del a[1]` removes 30 instead of 20.

**Step 2.** **Cost.** `del a[i]` costs `n − i − 1` shifts (where `n` is the current length). If the bad positions are spread evenly, each deletion shifts about half of what remains: `Θ(n)` per deletion, `Θ(nk)` in total. When `k` is a constant fraction of `n` (say every second reading), that is `Θ(n²)`.

**Step 3.** **One pass instead.** Build the result with the read/write pointer, or in Python with a comprehension: `a[:] = [x for i, x in enumerate(a) if i not in bad]`. `bad` must be a set so that `i not in bad` is `O(1)` on average; with a list it would be `O(k)` and the "one pass" would be `O(nk)` again.

**Step 4.** **Cost of the pass.** `n` iterations, each `O(1)` average: `O(n)` time. The comprehension uses `O(n)` extra space for the new list; the read/write version uses `O(1)`.

**Step 5.** **Measured** (CPython 3.13, `n = 200,000`, every second index bad): one-by-one deletion 6.5 s, the comprehension 0.037 s. A 175-fold difference, and the gap grows linearly with `n`.

**Takeaway:** Repeated middle deletions cost `Θ(n)` each. When many elements must go, rebuild in one pass, and keep the "which ones?" test `O(1)` with a set.

## Mistakes and edge cases

### "Arrays have O(1) insertion"

Only at the end, and only when there is room. Insertion at index `i` shifts `n − i` elements: `O(n)` at the front, `Θ(n)` on average. `O(1)` insertion *at a known position* belongs to linked lists, which pay with `O(n)` indexing instead.

### Shifting in the wrong direction

Making room by copying slot `i` into `i + 1` first overwrites the element at `i + 1` before it moves (worked example 1). Shift right starting from the end; shift left starting from the gap.

### Removing from a list while iterating over it

`for x in a: if x < 0: a.remove(x)` skips elements: after a removal, everything shifts left and the loop's internal index moves past the element that slid into the current slot. On `[-1, -2, 3]` it leaves `[-2, 3]`. It is also `O(n²)`. Build a new list, or use the read/write pointer.

```python
a = [-1, -2, 3]
for x in a:
    if x < 0:
        a.remove(x)
print(a)    # [-2, 3]   -2 slid into slot 0 and was never examined
```

### `[[0] * C] * R`

All `R` rows are the same list object; writing `grid[0][0]` changes every row. Use `[[0] * C for _ in range(R)]`.

### Negative indices wrap silently

In Python `a[-1]` is the last element, so an off-by-one such as `a[i - 1]` at `i = 0` reads the end of the array instead of raising an error. When you look at a neighbour, check the bound explicitly: `if i > 0 and a[i - 1] …`.

### Empty arrays, k ≥ n and k = 0

Rotation by `k ≥ n` must reduce `k` modulo `n`, and `n = 0` must be handled before the modulo (division by zero). Compaction on an empty list returns 0. "Remove duplicates" on an empty list must not read `a[0]`. Test these three inputs on every array function.

### Slicing inside a loop or a recursion

`a[1:]` copies `n − 1` references. A recursion that passes `a[1:]` down does `(n − 1) + (n − 2) + … = Θ(n²)` copying, and a loop that slices each iteration is quadratic too. Pass indices (`lo`, `hi`) instead of slices.

### Ignoring the "in place, O(1) extra space" requirement

Many array questions say "modify the array in place". Building a new list and returning it, or `a = new_list` (which only rebinds the local name, [Chapter 3](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)), does not satisfy it. If you must build a new list, copy back with `a[:] = new_list`, and say that it uses `O(n)` extra space.

## Summary

- An **array** is one contiguous block of equal-size slots with a fixed number of slots. Elements occupy a prefix `0 … size − 1`; **capacity** is the number of slots allocated.
- **Indexing is `O(1)`** because `address(i) = base + i × s`: arithmetic, not search. Python checks bounds; negative indices count from the end.
- **Search by value** is `O(n)` unsorted, `O(log n)` sorted. Keeping an array sorted makes each insertion `O(n)`.
- **Insert at `i`** shifts `n − i` elements right (from the end backwards); **delete at `i`** shifts `n − i − 1` left (from the gap forwards). `O(1)` at the end, `O(n)` at the front, `n/2` on average.
- **In place** = `O(1)` extra space. Three techniques: swap from both ends (reverse), read/write pointer (compaction, `O(n)` instead of `O(nk)`), rotation by three reversals.
- A **Python list** stores references (≈ 40 bytes per int including the object); `array.array` stores values (8 bytes per 64-bit int); `bytearray` stores bytes.
- **Row-major**: cell `(r, c)` of an `R × C` grid is at `r × C + c`; back with `divmod(i, C)`. Build grids with `[[0] * C for _ in range(R)]`, never `[[0] * C] * R`.
- Never remove from a list while iterating over it, and never slice inside a loop or recursion when indices will do.
- Real hardware rewards sequential access (cache lines); traverse in storage order. It changes constants, not Big-O. [Advanced]

### Templates

#### Two indices from both ends

```python
lo, hi = 0, len(a) - 1
while lo < hi:
    a[lo], a[hi] = a[hi], a[lo]     # or: compare, then move one side
    lo += 1
    hi -= 1
```

#### Read/write compaction

```python
write = 0
for read in range(len(a)):
    if keep(a[read]):
        a[write] = a[read]
        write += 1
del a[write:]          # optional: drop the tail
```

#### Rotate right by k in place

```python
k %= n                   # after checking n > 0
reverse(a, 0, n - 1)
reverse(a, 0, k - 1)
reverse(a, k, n - 1)
```

#### Grid creation and row-major index

```python
grid = [[0] * C for _ in range(R)]     # independent rows
flat_index = r * C + c
r, c = divmod(flat_index, C)
```

## Practice problems

### Reverse an array in place

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/arrays/#pr-arrays-reverse-in-place

Reverse the list `a` in place, using `O(1)` extra space. Do not use `a.reverse()`, `reversed` or slicing. Return nothing.

#### Examples

```text
a = [1, 2, 3, 4, 5]
=> a becomes [5, 4, 3, 2, 1]

a = ["h", "i"]
=> a becomes ["i", "h"]

a = []
=> a stays []
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Where does `a[0]` end up? And `a[n − 1]`?
2. Swap the two ends, then move inwards. When do you stop?
3. Stop when the two indices meet or cross; the middle element of an odd-length list stays put.

#### Brute force

Build a reversed copy, then copy it back into `a`.

```python
def reverse_in_place(a):
    n = len(a)
    copy = [a[n - 1 - i] for i in range(n)]
    for i in range(n):
        a[i] = copy[i]
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Swap a[lo] and a[hi] and move the indices towards each other until they meet.

```python
def reverse_in_place(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        a[lo], a[hi] = a[hi], a[lo]
        lo += 1
        hi -= 1
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** at the start of each iteration, the elements outside `lo..hi` are already in their reversed positions, and `a[lo..hi]` is the original middle segment, unchanged. Initially the outside is empty. A swap places the original `a[lo]` at position `hi` and vice versa, which are their reversed positions (`i ↔ n − 1 − i`, and `lo + hi = n − 1` throughout), so the invariant holds after the indices move. When `lo ≥ hi`, at most one element remains in the middle, and a single element is its own reverse. ∎

`⌊n/2⌋` swaps, each `O(1)`: `O(n)` time, two integer variables: `O(1)` space. For `n = 0`, `hi = −1` and the loop never runs.

### Remove element

- Level: easy
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/arrays/#pr-arrays-remove-element

Remove every occurrence of `val` from `a` **in place**. Return `k`, the number of elements that are not equal to `val`; the first `k` slots of `a` must hold them in their original order. What is left after slot `k` does not matter. Use `O(1)` extra space.

#### Examples

```text
a = [3, 2, 2, 3], val = 3
=> 2, a starts with [2, 2]

a = [0, 1, 2, 2, 3, 0, 4, 2], val = 2
=> 5, a starts with [0, 1, 3, 0, 4]

a = [], val = 1
=> 0
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Deleting each match with `a.pop(i)` works. What does it cost when most elements match?
2. You never need to move a kept element more than once. Where should the next kept element go?
3. Keep a `write` index: the number of kept elements so far. Scan with `read`; copy kept elements to `write`.

#### Brute force

Scan; whenever a[i] == val, pop it (everything after shifts left) and do not advance i.

```python
def remove_element(a, val):
    i = 0
    while i < len(a):
        if a[i] == val:
            a.pop(i)          # O(n - i) shift
        else:
            i += 1
    return len(a)
```

Time: `O(n²)` worst (e.g. every element matches near the front). Space: `O(1)`.

#### Optimized solution

Read/write pointer: copy each kept element down to the write index.

```python
def remove_element(a, val):
    write = 0
    for read in range(len(a)):
        if a[read] != val:
            a[write] = a[read]
            write += 1
    return write
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** after processing `a[0..read]`, slots `a[0:write]` hold exactly the elements of `a[0..read]` that differ from `val`, in order. Each kept element is written to slot `write` and `write` increases; a match is skipped. Since `write ≤ read`, the slot being written has already been read, so no unread element is lost. At the end, `a[0:write]` is the answer and `k` = `write`. ∎

Each element is read once and written at most once: `O(n)`. The brute force is correct too, but each `pop(i)` shifts the tail; with `m` matches it costs up to `O(nm)`, which is `O(n²)` when `m` grows with `n`.

### Move zeroes to the end

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/arrays/#pr-arrays-move-zeroes

Move all zeros in `a` to the end, **in place**, keeping the relative order of the non-zero elements. Use `O(1)` extra space and `O(n)` time.

#### Examples

```text
a = [0, 1, 0, 3, 12]
=> a becomes [1, 3, 12, 0, 0]

a = [0]
=> a stays [0]

a = [4, 0, 5, 0, 0, 6]
=> a becomes [4, 5, 6, 0, 0, 0]
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Compare with "remove element" with `val = 0`. What is different?
2. After compaction, the first `k` slots hold the non-zeros in order. What should the remaining slots hold?
3. Alternatively, swap `a[read]` with `a[write]` instead of copying: each zero is pushed right as the non-zeros are pulled left.

#### Brute force

Collect the non-zeros, count the zeros, and write both back.

```python
def move_zeroes(a):
    nonzero = [x for x in a if x != 0]
    zeros = len(a) - len(nonzero)
    a[:] = nonzero + [0] * zeros
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Read/write pointer that swaps: every non-zero is swapped down to the write index.

```python
def move_zeroes(a):
    write = 0
    for read in range(len(a)):
        if a[read] != 0:
            a[write], a[read] = a[read], a[write]
            write += 1
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** after processing position `read`, `a[0:write]` holds the non-zeros of the original `a[0..read]` in order, and `a[write..read]` holds only zeros. Initially both are empty. If `a[read]` is non-zero, it is swapped with `a[write]`, which is a zero (it lies in the all-zero region) unless `write == read`, in which case the swap does nothing. Either way the non-zero joins the prefix and the zero region shifts one to the right. If `a[read]` is zero, the zero region simply grows. At the end, the prefix holds every non-zero in order and the rest is all zeros. ∎

One pass, at most one swap per element: `O(n)` time, `O(1)` space. Order is preserved because non-zeros are placed at `write` in the order they are read. A tempting wrong answer, swapping each zero with the *last* element, is `O(n)` but breaks the order: `[0, 1, 2]` becomes `[2, 1, 0]`.

### First missing positive

- Level: hard
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/arrays/#pr-arrays-first-missing-positive

Given an unsorted list `a` of integers, return the smallest positive integer that does **not** appear in it. Your solution must run in `O(n)` time and use `O(1)` extra space (you may modify `a`).

#### Examples

```text
a = [1, 2, 0]
=> 3

a = [3, 4, -1, 1]
=> 2

a = [7, 8, 9, 11, 12]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `−2³¹ ≤ a[i] ≤ 2³¹ − 1`

#### Hints

1. With a set this is easy: try `1, 2, 3, …` until one is missing. What extra space does that use?
2. The answer is at most `n + 1`. Why? So only values in `1 … n` matter.
3. Use the array itself as the set: try to put each value `v` in `1 … n` at index `v − 1`. Then scan for the first index `i` with `a[i] != i + 1`.
4. Place values by swapping `a[i]` into its home `a[a[i] − 1]`, repeating at the same `i` until `a[i]` is out of range or its home already holds the right value.

#### Brute force

Put the values in a set and test 1, 2, 3, … in turn.

```python
def first_missing_positive(a):
    present = set(a)
    k = 1
    while k in present:
        k += 1
    return k
```

Time: `O(n)` average. Space: `O(n)`.

#### Optimized solution

Cyclic placement: swap each value v in 1..n to index v − 1, then the first index whose value is wrong gives the answer.

```python
def first_missing_positive(a):
    n = len(a)
    for i in range(n):
        while 1 <= a[i] <= n and a[a[i] - 1] != a[i]:
            home = a[i] - 1
            a[i], a[home] = a[home], a[i]
    for i in range(n):
        if a[i] != i + 1:
            return i + 1
    return n + 1
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**The answer is in `1 … n + 1`.** `n` values can cover at most the `n` numbers `1 … n`. If they all appear, the answer is `n + 1`; otherwise it is the smallest missing one in `1 … n`. Values `≤ 0` or `> n` can never be the answer and never block it, so they can be ignored.

**After the placement loop, every value `v` in `1 … n` that occurs in `a` sits at index `v − 1`.** The `while` stops at position `i` only when `a[i]` is out of range or `a[a[i] − 1]` already equals `a[i]`. Each swap puts a value at its home index, where it stays forever (a value at home fails the `while` condition, so it is never swapped away). Hence when the loop ends, every in-range value has been placed at home, or a copy of it is already there. The second loop then returns the first `i` whose home does not hold `i + 1`, which is the smallest missing positive. ∎

**Why `O(n)` despite the nested loop:** every swap puts at least one value at its home index permanently, and there are only `n` homes, so the total number of swaps over the *whole* run is at most `n`. The `while` tests that fail cost one per outer iteration. Total: `O(n)`. (This "count the total work, not the work per iteration" argument is [Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md), the chapter after next.) The condition `a[a[i] − 1] != a[i]` (not `a[i] != i + 1`) is what stops an infinite loop on duplicates: with `[1, 1]`, at `i = 1` the home of 1 already holds 1, so we stop.

### Product of array except self

- Level: interview
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/arrays/#pr-arrays-product-except-self

Given a list `a` of `n ≥ 2` integers, return a list `out` where `out[i]` is the product of every element of `a` **except** `a[i]`. Do it in `O(n)` time **without using division**. Follow-up: use `O(1)` extra space besides the output list.

#### Examples

```text
a = [1, 2, 3, 4]
=> [24, 12, 8, 6]

a = [-1, 1, 0, -3, 3]
=> [0, 0, 9, 0, 0]

a = [2, 3]
=> [3, 2]
```

#### Constraints

- `2 ≤ n ≤ 10⁵`
- Every product fits in a 32-bit integer (in Python, ints never overflow anyway).

#### Hints

1. The brute force multiplies `n − 1` numbers for each `i`. What work is repeated between neighbouring `i`?
2. Why is "total product divided by `a[i]`" not allowed, and what breaks when `a` contains a zero?
3. `out[i]` = (product of everything left of `i`) × (product of everything right of `i`). Can you compute all the left products in one pass?
4. Fill `out` with left products in a forward pass, then sweep backwards with a running right product, multiplying it in.

#### Brute force

For each i, multiply every other element.

```python
def product_except_self(a):
    n = len(a)
    out = []
    for i in range(n):
        p = 1
        for j in range(n):
            if j != i:
                p *= a[j]
        out.append(p)
    return out
```

Time: `O(n²)`. Space: `O(1)` besides the output.

#### Optimized solution

Prefix products from the left into out, then multiply in suffix products with one running variable from the right.

```python
def product_except_self(a):
    n = len(a)
    out = [1] * n
    left = 1
    for i in range(n):          # out[i] = a[0] * ... * a[i-1]
        out[i] = left
        left *= a[i]
    right = 1
    for i in range(n - 1, -1, -1):   # times a[i+1] * ... * a[n-1]
        out[i] *= right
        right *= a[i]
    return out
```

Time: `O(n)`. Space: `O(1)` besides the output.

#### Why it works

**Decomposition.** The product of all elements except `a[i]` is `L_i × R_i`, where `L_i = a[0] ⋯ a[i − 1]` (empty product 1 for `i = 0`) and `R_i = a[i + 1] ⋯ a[n − 1]` (1 for `i = n − 1`). Multiplication is commutative and associative, so grouping the left and right parts separately gives the same product.

**First loop invariant:** at the top of iteration `i`, `left` `= L_i`. True for `i = 0`; after `left *= a[i]` it is `L_(i+1)`. So `out[i]` `= L_i`. **Second loop invariant:** at the top of iteration `i` (going down), `right` `= R_i`; after the loop body `out[i]` `= L_i × R_i`. ∎

**Why not division?** `total // a[i]` fails when `a[i] = 0` (division by zero), and with one zero every other entry must be 0 while the entry at the zero is the product of the rest, so a division solution needs special cases for zero, one zero and two or more zeros. The prefix/suffix method needs none. **Space:** the output list is required anyway; besides it, only `left` and `right`.

Next chapter: [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md)
