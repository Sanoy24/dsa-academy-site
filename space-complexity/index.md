---
title: "Space Complexity"
description: "How to measure space complexity: auxiliary space, call stack memory, in-place algorithms and time-space trade-offs. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/space-complexity/
chapter: 8
part: "Foundations"
label: Essential
prerequisites: ["time-complexity","memory-and-references"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Space Complexity

Auxiliary space, input space and the call stack.

Chapter 8 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define **space complexity** as the peak amount of memory in use at any one time, as a function of the input size `n`.
- Separate **input space**, **auxiliary space** and **output space**, and say which one a stated complexity refers to.
- Identify what uses space in Python: new lists, dicts, sets and strings, slices and copies, `sorted`, comprehensions, and the **call stack**.
- Explain why space is a *peak*, not a running total: memory that is released can be reused, and CPython frees an object as soon as its last reference disappears.
- Count the call-stack space of nested and recursive calls as (maximum depth) × (space per frame), and recognize the recursion limit.
- Write **in-place** algorithms with `O(1)` auxiliary space, and say when modifying the input is acceptable.
- Recognize **time–space trade-offs** (sets for lookups, prefix sums, caches) and choose deliberately between them.
- Estimate real memory use of Python objects, and explain streaming algorithms and the word-size assumption behind "`O(1)` space". [Advanced]

**Builds on:**

- [Time Complexity: Counting Work](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md): Counting as a function of `n`, dropping constants and lower-order terms, and the habit of pricing each line by what it causes. Space is counted the same way, with memory cells in place of steps.
- [Memory, References and Mutability in Python](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md): Names refer to objects; assignment never copies; slices and `list(a)` do copy (shallow); mutating an object is seen through every alias. These decide what a line of Python allocates.

## Introduction

You are doing a long calculation on paper. One way is to write every intermediate result on a new sheet and keep all the sheets. Another is to keep one scratch sheet, cross out what you no longer need, and write over it. Both reach the same answer in about the same time. The first needs a stack of paper that grows with the problem; the second needs one sheet. That difference is **space complexity**.

Memory is cheaper than time, so space is often treated as an afterthought. It should not be. A program that needs `O(n²)` memory runs out of it at sizes where an `O(n²)`-time program merely runs slowly: a `10⁵ × 10⁵` table of 8-byte numbers is 80 gigabytes. Interviewers ask "and the space?" after almost every answer, and a recursive solution that looks memory-free can crash on a long input because of a resource you cannot see in the code: the call stack.

This chapter counts memory with the same tools [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md) used for steps, and adds the two ideas that are special to space: memory is measured at its **peak**, because it can be reused, and every active function call holds memory of its own.

**Predict:** A loop runs `n` times. On every iteration it builds a new list of `n` zeros, `row = [0] * n`, and discards the previous one. Is its space complexity `O(n)` or `O(n²)`?

**Answer:** o(n). **`O(n)`.** It allocates `n²` cells *in total*, but only one row exists at a time: when `row` is rebound, the previous list loses its last reference and Python frees it. Space is the peak in use at once, not the sum of everything ever allocated. (Its time is `O(n²)`.)

## What space complexity measures

**Space complexity** `S(n)` is the largest amount of memory an algorithm has in use **at any one moment** during its run, on an input of size `n`, counted in *memory cells* (one cell holds a number of fixed size, a reference, or a character). As with time, we keep the order of growth and, by default, the worst case over inputs of size `n`.

Not all of that memory is the algorithm's doing. Three parts are usually distinguished:

Total space = input + auxiliary (+ output). Interview answers usually mean auxiliary space.

| Part | What it is | Example for `sorted(a)` |
| --- | --- | --- |
| **Input space** | the memory holding the input | the list `a`: `n` cells |
| **Output space** | the memory holding the result returned | the new sorted list: `n` cells |
| **Auxiliary space** | everything else the algorithm uses while running: variables, temporary containers, the call stack | temporary buffers of the sort: up to about `n/2` cells |

When someone says "this uses `O(1)` space", they almost always mean **auxiliary space**: the input is given and does not count. Whether the **output** counts varies. An algorithm that must return a list of `n` items needs `Θ(n)` space for it no matter how clever it is, so many problems say explicitly "the output array does not count as extra space" (the mastery challenge is one). When it is not said, state your convention: "`O(1)` extra space besides the output".

> **Space can never exceed time**
>
> In the RAM model, each memory cell an algorithm uses has to be written at least once, and each write is a step. So an algorithm that runs in `O(T(n))` time uses `O(T(n))` space at most (beyond the input). In Python this is especially clear: creating a list of `n` elements takes `O(n)` time. A useful sanity check: if your time analysis says `O(n)` and your space analysis says `O(n²)`, one of them is wrong.

## What uses space in Python

From [Chapter 3](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md): assigning a name creates a reference, not a copy. So `b = a` costs `O(1)` space whatever `a` is. Space is used when a line **creates new objects**. Learn to see these:

A price list for memory. "`O(1)` space" code uses only rows of the first, second and lazy kinds.

| Code | Auxiliary space | Why |
| --- | --- | --- |
| `x = 0`, `i, j = 0, n - 1`, `best = a[0]` | `O(1)` | a fixed number of names and small values |
| `b = a` | `O(1)` | a second reference to the same list |
| `a[i:j]`, `a[:]`, `list(a)`, `a.copy()`, `a[::-1]` | `O(j − i)` or `O(n)` | a new list of references (a shallow copy) |
| `a + b`, `[0] * n`, `[f(x) for x in a]` | `O(n + m)`, `O(n)`, `O(n)` | a new list is built |
| `set(a)`, `dict.fromkeys(a)`, `Counter(a)` | `O(n)` (number of distinct items) | one entry per distinct item |
| `sorted(a)` | `O(n)` | a new list, plus the sort's buffers |
| `a.sort()` | `O(n)` worst case | in place, but Python's merge-based sort uses a buffer of up to `n/2` references |
| `" ".join(words)`, `s + t`, `s.split()` | `O(length)` | strings are immutable: every result is a new string |
| `range(n)`, `enumerate(a)`, `zip(a, b)`, `(x * x for x in a)` | `O(1)` | lazy: they produce one item at a time instead of storing all of them |
| `list(range(n))` | `O(n)` | storing all the items is what costs |
| a call nested `d` levels deep | `O(d)` frames | every active call keeps its own frame (below) |

The lazy row deserves attention. `sum([i * i for i in range(n)])` first builds a list of `n` squares, then adds them: `O(n)` space. `sum(i * i for i in range(n))` (a **generator expression**, no square brackets) hands `sum` one square at a time: `O(1)` space, same result, same `O(n)` time. *The code* measures both: about 39 MB against nothing at all for `n = 10⁶`.

`a.sort()` is often called "in place", and it is: it rearranges `a` itself, and every alias sees the change. But "in place" (no copy of the input is returned) and "`O(1)` auxiliary space" are different claims. Python's sort needs up to `n/2` extra references while merging.

## Space is a peak, not a total

Time accumulates: every step ever taken counts. Memory does not: once an object is no longer reachable, its memory is released and can be reused. In CPython this happens immediately, through **reference counting**: every object counts the references to it, and when that count drops to zero the object is freed on the spot. So what matters is the largest amount alive **at the same time**.

```python
def row_sums(n):
    best = 0
    for i in range(n):
        row = [i * j for j in range(n)]   # a new list of n numbers
        best = max(best, sum(row))
    return best
```

Over the whole run this allocates `n` lists of `n` numbers, `n²` cells in total. But when `row` is rebound on the next iteration, the previous list loses its only reference and is freed. At any moment at most one row (and briefly a second while the new one is being built) is alive. **Space: `O(n)`. Time: `O(n²)`.** Compare with storing every row in a grid, `rows.append(row)`: then all `n` rows stay reachable and the space becomes `O(n²)`.

The rule for analysis: **find the moment when the most memory is alive, and count it.** Usually that is the deepest point of recursion, or the point just before a big container is discarded, or the end of the run if nothing is ever discarded.

> **Unreachable is not the same as unused**
>
> An object stays alive while *anything* refers to it: a variable in an outer function, an element of a list, a default argument, a closure, a cached result. A list you "no longer need" but still hold in a variable counts toward the peak. If memory matters, drop the reference (`big = None`) or keep the data in a narrower scope.

## The call stack: memory you cannot see

[Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md) described the **call stack**: each function call gets a **frame** holding its local variables and where to return to, the frame is pushed when the call starts and popped when it returns. A function calling another keeps its own frame while it waits. So the memory used by calls is

```text
stack space  =  (maximum number of calls active at once)  ×  (space per frame)
```

The maximum number of active calls is the depth of nesting.

Most of the time the depth is a small constant (`main` calls `solve`, which calls `helper`), and the stack can be ignored. It matters when a function calls **itself**, which is called **recursion**. [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md) teaches it properly; here we only need one example, to count its frames:

```python
def sum_to(n):
    """1 + 2 + ... + n, computed by calling itself on a smaller n."""
    if n == 0:
        return 0
    return n + sum_to(n - 1)    # this frame waits for sum_to(n - 1)
```

`sum_to(3)` cannot finish until `sum_to(2)` returns, which waits for `sum_to(1)`, which waits for `sum_to(0)`. At the deepest point, four frames are alive at once: one for each of `n = 3, 2, 1, 0`. In general `n + 1` frames, each holding a constant amount (`n` and a return address). **Space: `O(n)`**, although the code never creates a list. The loop version (`total = 0; for k in range(1, n + 1): total += k`) uses `O(1)`.

```text
stack, bottom to top: [sum_to(3), sum_to(2), sum_to(1), sum_to(0)]
```

The call stack at the deepest point of `sum_to(3)`. Each frame waits for the one above it. Depth `n + 1`, so `O(n)` stack space.

Depth depends on how fast the argument shrinks. A function that calls itself on `n − 1` has depth about `n`. One that calls itself on `n // 2` has depth about `log₂ n`, so `O(log n)` stack space: this is why recursive binary search uses `O(log n)` space while the loop version uses `O(1)`.

> **Python's recursion limit**
>
> Python refuses to nest more than about **1,000 calls** by default (`sys.getrecursionlimit()`) and raises `RecursionError` beyond it. So an `O(n)`-depth recursion fails for `n` in the low thousands, long before memory runs out. `sys.setrecursionlimit` can raise the limit, but each frame really does use memory, and a very deep stack can crash the interpreter. For deep linear recursion, prefer a loop.

## In-place algorithms

An **in-place** algorithm transforms its input using only `O(1)` auxiliary space (some authors allow `O(log n)`, for a recursion stack). It rearranges or overwrites the input instead of building a new structure. Reversing a list is the standard example:

```python
def reverse_in_place(a):
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]     # swap the two ends
        i += 1
        j -= 1
    return a
```

Two indices and a swap: `O(1)` auxiliary space. `a[::-1]` gives the same values in `O(n)` space, as a new list. Three things to keep in mind:

- **In place changes the caller's data.** Every alias of the list sees the change ([Chapter 3](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)). If the caller still needs the original, in place is wrong. In an interview, ask: "May I modify the input?"
- **`a[:] = something` is not `O(1)` space.** It keeps the identity of `a` (aliases see the new contents), but the right-hand side is built first as a whole new list: `O(n)` auxiliary space.
- **In place often costs time or clarity.** Building a new list is sometimes simpler and just as fast. Choose in place when memory is the constraint, or when the problem demands it.

## Time–space trade-offs

Many speed-ups are paid for in memory: you store something so you do not have to recompute or search for it. And many memory savings are paid for in time. Recognizing the trade-off, and saying it out loud, is part of every good complexity discussion.

Neither side is free. State which one you are buying.

| Technique | Time gained | Space paid | Seen in |
| --- | --- | --- | --- |
| a **set** or **dict** for "seen before?" | each lookup `O(n)` → `O(1)` average | `O(n)` | Two sum ([Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md)) |
| **prefix sums** | each range sum `O(n)` → `O(1)` | `O(n)` | Range sum queries |
| **caching** results (memoization) | repeated work removed, often exponential → polynomial | one entry per distinct subproblem | [Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md) |
| **sorting a copy** to keep the original | nothing; safety | `O(n)` | `sorted(a)` versus `a.sort()` |
| **recomputing** instead of storing | slower | saves the table | rolling variables in place of a full DP table |
| **streaming**: one pass, keep a summary | one pass only | `O(1)` | running max, majority vote (below) |

A typical interview dialogue: "The brute force is `O(n²)` time and `O(1)` space. With a hash set it becomes `O(n)` time and `O(n)` space. If memory is tight, sorting in place gives `O(n log n)` time and `O(1)` extra space, if I may modify the input." Three points on the trade-off curve, each correct for some constraints.

## Theory versus practice: what an object really costs

Big-O counts cells; real memory counts bytes, and Python objects are large. On 64-bit CPython (3.12 and 3.13), `sys.getsizeof` reports:

Sizes for 64-bit CPython. Python compiled to 32-bit WebAssembly (as when it runs in a browser) uses 4-byte references, so most sizes are smaller.

| Object | Size | Note |
| --- | --- | --- |
| empty list | 56 bytes | header |
| list of 1,000 elements | 8,056 bytes | 8 bytes per reference, plus the header; the elements themselves are separate |
| an `int` such as `10⁶` | 28 bytes | every int is a full object; up to about `2³⁰` fits in 28 bytes |
| a string of 100 ASCII characters | 141 bytes | about 1 byte per character plus a 41-byte header |
| `range(10**6)` | 48 bytes | lazy: it stores only start, stop and step |

So a list of a million distinct integers takes about **36 MB**: 8 MB of references plus 28 MB of int objects, roughly 36 bytes per number where C would use 4 or 8. (Small integers from −5 to 256 are cached and shared, so `[0] * 10**6` costs only the 8 MB of references.) Two practical consequences:

- Online judges often allow 256 MB. An `O(n)`-space Python solution with `n = 10⁷` objects can exceed that even though its Big-O is fine. The constant factor is real.
- When memory is tight, compact containers help without changing the algorithm: the `array` module or `bytearray` store raw numbers (1–8 bytes each) instead of references to objects.

As with time, use the order of growth to choose the approach, and the constants to check that it fits.

## Streaming algorithms and O(1) space

*Advanced/Optional*

Some data is too large to store, or arrives one item at a time: log lines, sensor readings, network packets. A **streaming algorithm** reads the input once, in order, and keeps only a small summary. Many statistics have `O(1)`-space streaming versions: the count, sum, mean, minimum and maximum (keep a running value), and the second largest (keep two values; the *easy* problem).

Some are more surprising. If one value occupies **more than half** of a stream, the **Boyer–Moore majority vote** finds it with two variables: a candidate and a counter. Each time a different value arrives, it "cancels" one copy of the candidate; a majority value cannot be cancelled out completely. The *hard* problem proves it.

And some statistics provably need more memory: an exact count of distinct values, or the exact median, cannot be computed in one pass with `o(n)` memory in general. Approximate answers in small memory (sketches such as HyperLogLog for distinct counts) are a field of their own.

## What "O(1) space" assumes

*Advanced/Optional*

A counter that goes up to `n` needs about `log₂ n` **bits**. So strictly, "`O(1)` space" means `O(1)` memory **words**, where a word is big enough to hold an index or a count for inputs of size `n`, about `log n` bits. This is the same **word-RAM** assumption as "arithmetic costs one step" in [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md), and it is what everyone means in practice.

Python hides the word size: its integers grow as needed. A loop that keeps a product like `p *= x` over `n` numbers can build an integer with `Θ(n)` digits, so the "`O(1)` space" algorithm actually uses `Θ(n)` bits. Watch for values that grow with `n` (products, factorials, powers); counts and indices are fine.

## See it

```text
stack, bottom to top: [sum_to(4), sum_to(3), sum_to(2), sum_to(1), sum_to(0)]
```

Recursion depth is stack space. `sum_to(4)` has five frames alive at its deepest point, one per value from 4 down to 0. No list is ever created, yet the space is `O(n)`.

```text
array: [7, 6, 5, 4, 3, 2, 1]
first k -> index 0
highlighted indexes: 0, 1, 2
```

Rotating `[1, 2, 3, 4, 5, 6, 7]` right by 3, in place. Step 1: reverse the whole list (shown). Step 2: reverse the first 3 → `5, 6, 7`. Step 3: reverse the remaining 4 → `1, 2, 3, 4`. Three in-place reversals, `O(1)` extra space.

```text
array: [1, 2, 3, 0, 5, 6]
i -> index 2
k -> index 3
highlighted indexes: 4, 5
```

Merging `b = [2, 5, 6]` into `a = [1, 2, 3, _, _, _]` from the back (interview problem). The highlighted tail already holds the largest values in order; the write position `k` is always to the right of the next unread element `i`, so nothing unread is overwritten.

## The code

### Listing 1: Measuring peak memory: list versus generator

```python
import tracemalloc

def peak_kib(fn, n):
    """Peak memory (in KiB) newly allocated while fn(n) runs."""
    tracemalloc.start()
    fn(n)
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return peak // 1024

def with_list(n):
    return sum([i * i for i in range(n)])    # builds all n squares first

def with_generator(n):
    return sum(i * i for i in range(n))      # one square at a time

def with_loop(n):
    total = 0
    for i in range(n):
        total += i * i
    return total

for fn in (with_list, with_generator, with_loop):
    print(fn.__name__, peak_kib(fn, 1_000_000), "KiB")
# On 64-bit CPython 3.13:
# with_list 39500 KiB
# with_generator 0 KiB
# with_loop 0 KiB
```

- Lines 1–9: `tracemalloc` (standard library) records memory allocations. `get_traced_memory()` returns the current and the **peak** amount allocated since `start()`. The peak is exactly what space complexity measures.
- Lines 11–12: The square brackets build a list of all `n` squares before `sum` starts: `n` references (8 MB) plus `n` int objects (about 32 bytes each for numbers this large). About 39 MB for a million squares: `O(n)`.
- Lines 14–15: Without brackets this is a generator expression: `sum` pulls one square at a time and each is freed after it is added. `O(1)` space; the reported peak rounds down to 0 KiB.
- Lines 17–21: The explicit loop is the same as the generator: one running total. All three take `O(n)` time; only their space differs.
- Lines 23–28: Your numbers will differ by Python version and platform (in the browser, Python runs as 32-bit WebAssembly and objects are smaller). The **ratio** between the versions is the point.

### Listing 2: Recursion, slices and the call stack

```python
import sys
import tracemalloc

def sum_slices(a):
    """Recursive sum that passes a slice: O(n^2) time and O(n^2) space."""
    if not a:
        return 0
    return a[0] + sum_slices(a[1:])

def sum_from(a, i=0):
    """Recursive sum that passes an index: O(n) time, O(n) stack space."""
    if i == len(a):
        return 0
    return a[i] + sum_from(a, i + 1)

def sum_loop(a):
    """The loop: O(n) time, O(1) auxiliary space."""
    total = 0
    for x in a:
        total += x
    return total

def peak_kib(fn, a):
    tracemalloc.start()
    fn(a)
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return peak // 1024

a = list(range(900))
for fn in (sum_slices, sum_from, sum_loop):
    print(fn.__name__, fn(a), peak_kib(fn, a), "KiB")
# sum_slices 404550 3205 KiB
# sum_from 404550 20 KiB
# sum_loop 404550 0 KiB

print(sys.getrecursionlimit())         # 1000 by default
try:
    sum_from(list(range(5000)))
except RecursionError:
    print("RecursionError: 5000 nested calls is too deep")
```

- Lines 4–8: `a[1:]` copies all but the first element into a new list, and the copy is passed down. Every frame keeps its own slice alive while it waits, so at the deepest point the slices have lengths `n, n − 1, …, 1, 0` all at once: `n(n + 1)/2` references, `O(n²)` space. Making the copies also takes `O(n²)` time.
- Lines 10–14: Passing the list and an index shares one list among all frames. The frames still pile up (`n + 1` of them, `O(n)` stack space), but nothing is copied.
- Lines 16–21: A loop needs no frames beyond its own: `O(1)` auxiliary space.
- Lines 30–35: Measured for `n = 900` (below the recursion limit): about 3.2 MB for the slicing version, which matches `900 × 901 / 2` references of 8 bytes, against almost nothing for the others. `tracemalloc` sees the slices clearly; most of the frames' own memory is managed separately by the interpreter, so `sum_from`'s `O(n)` stack shows up only partly.
- Lines 37–41: The stack is limited by count, not just by bytes: 5,000 nested calls exceed Python's default limit of 1,000 and raise `RecursionError`, while `sum_loop` handles any length.

### Listing 3: In place versus a copy

```python
def reversed_copy(a):
    return a[::-1]                   # O(n) auxiliary: a brand-new list

def reverse_in_place(a):
    i, j = 0, len(a) - 1
    while i < j:                     # O(1) auxiliary: two indices
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
    return a

a = [1, 2, 3, 4]
alias = a
b = reversed_copy(a)
print(b, a, b is a)                  # [4, 3, 2, 1] [1, 2, 3, 4] False
reverse_in_place(a)
print(a, alias, alias is a)          # [4, 3, 2, 1] [4, 3, 2, 1] True
```

- Lines 1–2: A slice with step −1 builds a new reversed list. The original is untouched: safe, but `O(n)` extra memory.
- Lines 4–10: Swap the two ends and move inward. Only `i` and `j` are stored: `O(1)` auxiliary space, `O(n)` time. The invariant (from [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)): `a[:i]` and `a[j+1:]` already hold their final values.
- Lines 12–15: The copy is a different object (`b is a` is `False`), and `a` is unchanged.
- Lines 16–17: In place modifies the one list that both `a` and `alias` refer to. That is the price of `O(1)` space: the caller's data changes. Ask before doing it to someone else's list.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| Loop with a few variables (`total`, `best`, indices) | `O(n)` time | `O(1)` | A fixed number of names, each holding one value or reference, regardless of `n`. |
| Building a list of results (`[f(x) for x in a]`) | `O(n)` time | `O(n)` (output) | One new element per input element. Often counted as output, not auxiliary, space. |
| Storing all pairs | `O(n²)` time | `O(n²)` | `n(n − 1)/2` tuples alive at the end. |
| A temporary list rebuilt each iteration | `O(n²)` time | `O(n)` | Only one (briefly two) alive at a time; the old one is freed when its name is rebound. |
| `set(a)` / dict of counts | `O(n)` average time | `O(d)`, `d ≤ n` distinct | One entry per distinct value. |
| `sorted(a)`; `a.sort()` | `O(n log n)` time | `O(n)`; up to `n/2` buffer | `sorted` returns a new list; Python's sort merges runs using a temporary buffer. |
| Recursion on `n − 1` (`sum_to`) | `O(n)` time | `O(n)` stack | `n + 1` frames alive at the deepest point, each of constant size. |
| Recursion on `n // 2` | `O(log n)` time | `O(log n)` stack | The depth is the number of halvings, `⌊log₂ n⌋ + 1`. |
| Recursion passing slices `a[1:]` | `O(n²)` time | `O(n²)` | Each of the `n` waiting frames keeps its own slice; lengths `n, n − 1, …, 0`. |
| In-place reverse / rotate / two-pointer partition | `O(n)` time | `O(1)` | Only indices and one temporary for swaps. |

All space figures are auxiliary space, the convention used in interviews, unless marked "output". Space is the peak alive at once, so it never exceeds the time (each cell must be written at least once).

## Worked examples

### Four functions, four space bounds

Give the auxiliary space of each function for a list `a` of length `n`, and say whether the output should count.

```python
def total(a):
    s = 0
    for x in a:
        s += x
    return s

def squares(a):
    return [x * x for x in a]

def all_pairs(a):
    return [(a[i], a[j]) for i in range(len(a)) for j in range(i + 1, len(a))]

def median(a):
    b = sorted(a)
    return b[len(b) // 2]
```

**Step 1.** **`total`**: two names, `s` and `x`, whatever `n` is. Auxiliary space `O(1)`. (The integer `s` could in principle grow large; for normal values it is one cell.)

**Step 2.** **`squares`**: builds a list of `n` results and returns it. Apart from the output, it uses `O(1)`. Counting the output, `O(n)`. Say which: "`O(n)` for the output, `O(1)` extra".

**Step 3.** **`all_pairs`**: the output has `n(n − 1)/2` tuples, so its space is `Θ(n²)`, and here it is hard to call that "just output": it is the dominating cost, and for `n = 10⁵` it is `5 × 10⁹` tuples, far more than any computer's memory.

**Step 4.** **`median`**: `sorted(a)` builds a full copy, `O(n)` auxiliary space, although the function only returns one number. Sorting `a` in place with `a.sort()` would avoid the copy (though not the sort's own buffer) and would change the caller's list.

**Step 5.** **Pattern.** Space comes from *new containers*. Read each line and ask "does this create a new list, set, dict or string, and how big can it get?"

**Takeaway:** Auxiliary space is what the function allocates besides input and output. Always say whether you are counting the output; when the output itself is huge, it is the real cost.

### Peak versus total allocation

`lines` is a list of `n` strings, with `L` characters in total and at most `k` characters per line. What is the auxiliary space of this function?

```python
def longest_word(lines):
    best = ""
    for line in lines:
        words = line.split()        # a new list of new strings
        for w in words:
            if len(w) > len(best):
                best = w
    return best
```

**Step 1.** **Total allocation.** Every line is split once, so over the whole run the function creates word strings with up to `L` characters in total. If we added everything up we would say `O(L)`.

**Step 2.** **But space is a peak.** On each iteration `words` is rebound to the new line's list. The previous list loses its last reference and is freed, along with every word in it **except** the one `best` still refers to.

**Step 3.** **At the peak**, the live objects are: the current line's `words` (at most `k` characters of words, plus one reference per word), the previous list for a moment while the new one is built, and `best` (at most `k` characters). That is `O(k)`.

**Step 4.** **Answer: `O(k)` auxiliary space**, the length of the longest line, not `O(L)`. For a 10 GB log file read line by line with lines under 1 KB, this function needs about a kilobyte of working memory.

**Step 5.** **What would change it.** Collecting all words first (`all_words = [w for line in lines for w in line.split()]`) keeps everything reachable: `O(L)`. The algorithm is the same; the space is not.

**Takeaway:** Find the moment with the most memory alive. Objects that are rebound or go out of scope are freed; only what is still referenced counts.

### Counting stack frames

Find the stack space of each function. Which one fails with `RecursionError` for `n = 10⁶`?

```python
def sum_to(n):
    if n == 0:
        return 0
    return n + sum_to(n - 1)

def bits(n):
    """Number of binary digits of n >= 1."""
    if n == 1:
        return 1
    return 1 + bits(n // 2)
```

**Step 1.** **`sum_to(4)`.** It calls `sum_to(3)` and must wait for its result before it can add 4, so its frame stays on the stack. Likewise for 3, 2, 1. At the moment `sum_to(0)` runs, five frames are alive.

```text
stack, bottom to top: [sum_to(4), sum_to(3), sum_to(2), sum_to(1), sum_to(0)]
```

**Step 2.** **In general**, `sum_to(n)` reaches depth `n + 1`, and each frame stores a constant amount (the value of `n` and where to return). Stack space `Θ(n)`. For `n = 10⁶` that is a million frames: far beyond the default limit of 1,000, so `RecursionError`.

**Step 3.** **`bits(16)`.** The argument halves each time: 16, 8, 4, 2, 1. Five frames at the deepest point.

```text
stack, bottom to top: [bits(16), bits(8), bits(4), bits(2), bits(1)]
```

**Step 4.** **In general**, `bits(n)` has depth `⌊log₂ n⌋ + 1` (the number of halvings, plus the base call): `Θ(log n)` stack space. For `n = 10⁶` only 20 frames; for `n = 10¹⁸`, 60. No limit is ever reached.

**Step 5.** **Both are linear-time in their depth** (constant work per frame), so `sum_to` is `O(n)` time and `O(n)` space, `bits` is `O(log n)` time and `O(log n)` space. The loop versions use `O(1)` space; for `sum_to` the loop is the right choice in Python.

**Takeaway:** Recursion space = maximum depth × frame size. Shrinking by 1 gives linear depth (and hits Python's limit near 1,000); halving gives logarithmic depth.

### The hidden quadratic: slices in recursion

Analyse the time and space of this recursive maximum, then fix it so that it uses `O(n)` time and no copies.

```python
def rmax(a):
    """Largest element of a non-empty list."""
    if len(a) == 1:
        return a[0]
    rest = rmax(a[1:])
    return a[0] if a[0] > rest else rest
```

**Step 1.** **Depth.** Each call recurses on a list one shorter, so for a list of length `n` the recursion has `n` levels: calls on lengths `n, n − 1, …, 1`.

**Step 2.** **What each frame holds.** The frame for length `m` keeps its parameter `a`, a list of `m` references. That list was created by the caller's slice `a[1:]`, and it stays alive as long as this frame is waiting for its own recursive call.

**Step 3.** **The peak.** At the deepest point all `n` frames are waiting, holding lists of lengths `n, n − 1, …, 1` (the outermost one is the caller's original list, which is input). Auxiliary: `(n − 1) + (n − 2) + … + 1 = n(n − 1)/2` references, **`Θ(n²)` space**, plus `Θ(n)` frames.

**Step 4.** **Time.** Creating a slice of length `m − 1` costs `Θ(m)`, so the copies alone cost `Θ(n²)` time. A function that does one comparison per element runs in quadratic time and memory because of one innocent-looking `a[1:]`.

**Step 5.** **The fix: pass an index instead of a slice.** All frames share one list, so nothing is copied:

**Step 6.** `def rmax(a, i=0):` / `if i == len(a) - 1: return a[i]` / `rest = rmax(a, i + 1)` / `return a[i] if a[i] > rest else rest`. Time `Θ(n)`, auxiliary space `Θ(n)` for the frames. And since the depth is still `n`, Python fails above about 1,000 elements; the loop `best = a[0]; for x in a: …` is `Θ(n)` time and `O(1)` space with no limit.

**Takeaway:** A slice inside recursion multiplies: depth `n` × a copy of size up to `n` = `O(n²)` time and space. Pass indices, and prefer a loop when the recursion is linear.

## Mistakes and edge cases

### Forgetting the call stack

"My recursive solution uses no extra data structures, so it is `O(1)` space" is wrong: `d` nested calls use `O(d)` frames. Recursive DFS on a path-shaped tree or graph of `n` nodes has depth `n`. State the stack space explicitly, and remember Python's 1,000-call limit.

### Slices in loops and recursion

`a[1:]`, `s[i:]`, `a[:mid]` each copy. Inside a loop or recursion they add `O(n)` per use, often turning `O(n)` into `O(n²)` for both time and space. Pass `lo` and `hi` indices instead.

### "Space is the total memory allocated"

Space is the peak in use at once. A loop that builds and discards an `n`-element list `n` times is `O(n)` space. Conversely, a list that is never discarded keeps counting, even if the code never reads it again.

### "In place" means "O(1) space"

`a.sort()` sorts in place but uses up to `n/2` extra references; `a[:] = sorted(a)` keeps the same list object but builds a full copy first. "In place" describes *where the result ends up*; "`O(1)` auxiliary space" describes *how much extra memory is used*. Claim the one you mean.

### Not saying whether the output counts

A function returning `n` items cannot use less than `Θ(n)` total space. If you call it "`O(1)` space", say "auxiliary, excluding the output". If you call it "`O(n)`", an interviewer may ask whether you could do better; the precise answer is "`O(1)` beyond the output".

### Generators can only be used once

Replacing a list with a generator saves memory, but a generator is consumed by one pass: `g = (x * x for x in a); sum(g); max(g)` fails on the second use (`max` of an empty sequence). If you need several passes, either store a list or recreate the generator.

### O(n) can still be too much memory

At about 36 bytes per Python int in a list, `10⁷` numbers take about 360 MB. Big-O says the space is linear; the memory limit says it does not fit. Use `array`/`bytearray`, process in chunks, or stream.

### Answering only the time question

Always give both: "`O(n)` time, `O(n)` extra space for the set". Then offer the trade-off if one exists: "or `O(n log n)` time and `O(1)` extra space by sorting in place, if I may modify the input." Asking whether the input may be modified is itself a good signal.

## Summary

- **Space complexity** = the peak memory in use at any one moment, as a function of `n`, in cells (numbers, references, characters). Default: worst case, order of growth.
- Input + **auxiliary** + output. "`O(1)` space" normally means auxiliary; say whether the output counts.
- Space comes from **new objects**: slices, copies, `a + b`, comprehensions, `set`/`dict`, `sorted`, string building. Assignment (`b = a`) copies nothing. `range`, generators, `enumerate` and `zip` are lazy: `O(1)`.
- **Peak, not total:** CPython frees an object when its last reference goes. A list rebuilt each iteration is `O(n)` space even after `n²` total allocation. Anything still referenced keeps counting.
- **Call stack:** space = max depth × frame size. Recursion on `n − 1`: `O(n)` (and `RecursionError` past about 1,000). Recursion on `n // 2`: `O(log n)`.
- Slices inside recursion multiply: `f(a[1:])` is `O(n²)` time *and* space. Pass indices.
- **In place** = transform the input with `O(1)` (sometimes `O(log n)`) extra. It changes the caller's data; ask first. `a.sort()` is in place but not `O(1)`; `a[:] = …` builds a copy first.
- **Time–space trade-offs:** sets and dicts, prefix sums and caches buy time with memory; streaming and rolling variables buy memory with passes or recomputation. State both complexities.
- Space ≤ time: every cell used must be written. Real Python costs: about 36 bytes per int in a list, 8 bytes per reference, 56-byte list header (64-bit CPython).
- [Advanced] "`O(1)` space" means `O(1)` words of about `log n` bits; growing Python integers (products, powers) can break it. Streaming algorithms such as Boyer–Moore use `O(1)` space in one pass.

### Templates

#### Measure peak memory

```python
import tracemalloc

tracemalloc.start()
result = solve(data)
current, peak = tracemalloc.get_traced_memory()
tracemalloc.stop()
print(f"peak: {peak / 1024:.0f} KiB")
```

#### Replace a table by rolling variables

```python
# Before: O(n) space
# f = [0] * (n + 1); f[1] = 1
# for i in range(2, n + 1): f[i] = f[i - 1] + f[i - 2]

# After: O(1) space, because each value needs only the previous two
prev, cur = 0, 1
for _ in range(n):
    prev, cur = cur, prev + cur
# prev is the n-th value
```

#### Recursion with indices instead of slices

```python
def solve(a, lo, hi):        # work on a[lo..hi] without copying
    if lo > hi:
        return base_value
    mid = (lo + hi) // 2
    left = solve(a, lo, mid - 1)
    right = solve(a, mid + 1, hi)
    return combine(left, a[mid], right)
```

## Practice problems

### Sum of squares without a list

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/space-complexity/#pr-space-complexity-sum-of-squares

Write `sum_of_squares(n)` that returns `1² + 2² + … + n²` for `n ≥ 0`, using `O(1)` auxiliary space. State the space of the obvious list-based version.

#### Examples

```text
n = 3
=> 14

n = 0
=> 0

n = 10
=> 385
```

- `1 + 4 + 9`.

#### Constraints

- `0 ≤ n ≤ 10⁶`

#### Hints

1. The one-liner `sum([i * i for i in range(1, n + 1)])` works. What does the list inside it cost?
2. Remove the square brackets: a generator expression feeds `sum` one value at a time.
3. Optional: there is also a closed formula, `n(n + 1)(2n + 1)/6`, which is `O(1)` time as well.

#### Brute force

Build the list of squares, then sum it.

```python
def sum_of_squares(n):
    squares = [i * i for i in range(1, n + 1)]
    return sum(squares)
```

Time: `O(n)`. Space: `O(n)` for the list.

#### Optimized solution

Keep a running total; never store the squares.

```python
def sum_of_squares(n):
    total = 0
    for i in range(1, n + 1):
        total += i * i
    return total
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Both versions add the same numbers in the same order, so they return the same value. The difference is *when* each square exists: the list version keeps all `n` alive until `sum` finishes (about 39 MB for `n = 10⁶` on 64-bit CPython), while the loop keeps only `total` and the current `i`. `range` is lazy, so it adds nothing. `sum(i * i for i in range(1, n + 1))` is the same `O(1)`-space idea as a one-liner.

The formula `n(n + 1)(2n + 1)/6` is even better, `O(1)` time and space; it can be proved by induction exactly as in [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md).

### Second largest in one pass

- Level: easy
- On the page: https://sanoy24.github.io/dsa-academy-site/space-complexity/#pr-space-complexity-second-largest

Return the second largest **distinct** value in `a`, or `None` if there are fewer than two distinct values. Use one pass and `O(1)` auxiliary space.

#### Examples

```text
a = [3, 1, 4, 1, 5]
=> 4

a = [2, 9, 9, 4]
=> 4

a = [5, 5]
=> None
```

- Distinct values: 9 is the largest, 4 the second.

#### Constraints

- `0 ≤ len(a) ≤ 10⁶`
- Values may be negative.

#### Hints

1. `sorted(set(a))[-2]` is short. What does it allocate?
2. Keep two variables: `first` (largest so far) and `second` (largest so far that is strictly below `first`).
3. A new maximum pushes the old `first` down into `second`. A value equal to `first` changes nothing. Start both as `None`, not 0: values can be negative.

#### Brute force

Deduplicate with a set, sort, and take the second from the end.

```python
def second_largest(a):
    values = sorted(set(a))
    return values[-2] if len(values) >= 2 else None
```

Time: `O(n log n)`. Space: `O(n)` for the set and the sorted list.

#### Optimized solution

One pass keeping the top two distinct values.

```python
def second_largest(a):
    first = second = None
    for x in a:
        if first is None or x > first:
            first, second = x, first
        elif x != first and (second is None or x > second):
            second = x
    return second
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** after processing a prefix, `first` is its largest value and `second` is its largest value strictly less than `first` (`None` if there is none). **A new maximum** `x > first`: the old `first` is now the largest value below `x`, because every other earlier value was at most `first`. **`x == first`**: neither changes (distinct values). **`x < first`**: only `second` can change, to `x` if it is larger. At the end, `second` is the answer.

Starting with `None` rather than 0 matters: `[-1, -2]` must give `-2`. The brute force answers correctly too, but holds a set and a sorted list of up to `n` values; for a stream too large to store, only the two-variable version works.

### Rotate a list in place

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/space-complexity/#pr-space-complexity-rotate

Rotate `a` to the right by `k` steps **in place** (the last `k` elements move to the front, in order) with `O(1)` auxiliary space, and return `a`. `k` may be larger than `len(a)`.

#### Examples

```text
a = [1, 2, 3, 4, 5, 6, 7], k = 3
=> [5, 6, 7, 1, 2, 3, 4]

a = [1, 2], k = 3
=> [2, 1]

a = [], k = 2
=> []
```

- Rotating by 3 is the same as rotating by `3 mod 2 = 1`.

#### Constraints

- `0 ≤ len(a) ≤ 10⁵`
- `0 ≤ k ≤ 10⁹`

#### Hints

1. First reduce `k`: rotating by `len(a)` changes nothing, so use `k % len(a)` (careful with an empty list).
2. `a[:] = a[-k:] + a[:-k]` works, but builds new lists. Can reversals do the job, since reversing in place is `O(1)` space?
3. Reverse the whole list, then reverse the first `k` elements, then reverse the rest.

#### Brute force

Build the rotated list from two slices and copy it back.

```python
def rotate(a, k):
    if a:
        k %= len(a)
        a[:] = a[len(a) - k:] + a[:len(a) - k]
    return a
```

Time: `O(n)`. Space: `O(n)` for the slices and their concatenation.

#### Optimized solution

Three in-place reversals.

```python
def rotate(a, k):
    def reverse(lo, hi):            # reverse a[lo..hi] in place
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]
            lo += 1
            hi -= 1

    n = len(a)
    if n == 0:
        return a
    k %= n
    reverse(0, n - 1)               # whole list
    reverse(0, k - 1)               # the first k
    reverse(k, n - 1)               # the rest
    return a
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Write the list as `A B`, where `B` is the last `k` elements and `A` the first `n − k`. The goal is `B A`. Reversing the whole list gives `Bᴿ Aᴿ` (reversal flips the order of the blocks *and* each block). The first `k` positions now hold `Bᴿ`; reversing them gives `B`. The remaining positions hold `Aᴿ`; reversing them gives `A`. Result: `B A`. ∎

Each element is swapped at most twice, so `O(n)` time; only `lo`, `hi` and the swap use memory, so `O(1)` auxiliary space. `k %= n` handles `k ≥ n`, and when `k = 0` the two inner reversals undo the first one. The brute force has the same `O(n)` time; it differs only in space, which is exactly the point of the problem.

### Majority element in O(1) space

- Level: hard
- On the page: https://sanoy24.github.io/dsa-academy-site/space-complexity/#pr-space-complexity-majority

A list `a` contains a value that occurs **more than** `len(a) // 2` times. Return it, in one pass, with `O(1)` auxiliary space.

#### Examples

```text
a = [3, 2, 3]
=> 3

a = [2, 2, 1, 1, 1, 2, 2]
=> 2

a = [1]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 10⁶`
- A majority value is guaranteed to exist.

#### Hints

1. Counting every value in a dictionary is `O(n)` time but `O(n)` space. With only two variables, what could you track?
2. Imagine pairing up two *different* values and throwing both away. Can the majority value disappear completely?
3. Keep a `candidate` and a `count`. A value equal to the candidate adds one; a different value cancels one. When `count` is 0, the next value becomes the candidate.

#### Brute force

Count every value, return the one with the largest count.

```python
def majority(a):
    counts = {}
    for x in a:
        counts[x] = counts.get(x, 0) + 1
    return max(counts, key=counts.get)
```

Time: `O(n)` average. Space: `O(d)` for `d` distinct values, up to `O(n)`.

#### Optimized solution

Boyer–Moore majority vote: cancel pairs of different values.

```python
def majority(a):
    candidate, count = None, 0
    for x in a:
        if count == 0:
            candidate = x
        count += 1 if x == candidate else -1
    return candidate
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** the processed prefix can be split into `P` *cancelled pairs*, each made of two different values, plus `count` leftover elements that all equal `candidate`. Initially `P = 0` and `count = 0`. ✓ When `count == 0` a new element becomes the candidate with count 1. When `count > 0` and `x == candidate`, `x` joins the leftovers. When `x` differs, it is paired with one leftover copy of the candidate (two different values), `count` drops by 1 and `P` grows by 1. Each case keeps the invariant.

**At the end**, `n = 2P + count`. Let `m` be the majority value, occurring more than `n/2 = P + count/2` times. A cancelled pair holds two different values, so it contains at most one copy of `m`: at most `P` copies are in pairs. So more than `count/2 ≥ 0` copies of `m` are among the leftovers. In particular there is at least one, so `count > 0`, and since all leftovers equal `candidate`, `candidate` `= m`. ∎

The guarantee matters: on `[1, 2, 3]` (no majority) the algorithm returns 3, a meaningless answer. If a majority is not guaranteed, a second pass counting `candidate` checks it, still `O(1)` space. The dictionary version is simpler and also linear in time; Boyer–Moore wins only on memory, which is why it is a streaming classic.

### Merge two sorted lists in place

- Level: interview
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/space-complexity/#pr-space-complexity-merge-in-place

`a` has length `m + n`: its first `m` elements are sorted, and its last `n` slots are placeholders (zeros). `b` is a sorted list of length `n`. Merge `b` into `a` so that `a` becomes one sorted list of length `m + n`, using `O(1)` auxiliary space, and return `a`.

#### Examples

```text
a = [1, 2, 3, 0, 0, 0], m = 3, b = [2, 5, 6], n = 3
=> [1, 2, 2, 3, 5, 6]

a = [1], m = 1, b = [], n = 0
=> [1]

a = [0], m = 0, b = [1], n = 1
=> [1]
```

#### Constraints

- `0 ≤ m, n ≤ 200`
- `len(a) = m + n`

#### Hints

1. Merging from the front would overwrite elements of `a` that have not been read yet. Where is there free space?
2. The free space is at the back. The largest remaining element of the merged list is the larger of `a[i]` and `b[j]`, the last unread elements.
3. Fill position `k = m + n - 1` downward. Stop when `b` is used up: whatever is left of `a` is already in place.

#### Brute force

Concatenate the valid parts, sort, and copy back.

```python
def merge(a, m, b, n):
    a[:] = sorted(a[:m] + b)
    return a
```

Time: `O((m + n) log(m + n))`. Space: `O(m + n)`.

#### Optimized solution

Merge from the back, writing the largest remaining element into the last free slot.

```python
def merge(a, m, b, n):
    i, j, k = m - 1, n - 1, m + n - 1
    # Invariant: a[k+1:] holds the largest m+n-1-k elements, sorted,
    #            and k == i + j + 1
    while j >= 0:
        if i >= 0 and a[i] > b[j]:
            a[k] = a[i]
            i -= 1
        else:
            a[k] = b[j]
            j -= 1
        k -= 1
    return a
```

Time: `O(m + n)`. Space: `O(1)`.

#### Why it works

**Nothing unread is overwritten.** Initially `k = (m − 1) + (n − 1) + 1 = i + j + 1`, and every iteration decreases `k` and exactly one of `i`, `j` by 1, so `k = i + j + 1` always. Inside the loop `j ≥ 0`, so `k ≥ i + 1 > i`: the write position is strictly to the right of every unread element of `a`.

**Each write is correct.** `a[i]` and `b[j]` are the largest unread elements of their (sorted) lists, so the larger of them is the largest of everything unread, and it belongs at position `k`, just left of the larger elements already placed. **Termination:** when `j < 0`, `b` is used up, `k = i`, and `a[:i+1]` holds the remaining elements of `a`, already sorted and already in their final positions. ∎

**In the interview:** the key observation is *where the free space is*. Merging from the front needs a buffer (`O(m)` space) to save the elements of `a` it would overwrite; merging from the back needs none. Using strict `>` takes `b[j]` on ties, which keeps equal elements of `a` before those of `b` (a stable merge).

Next chapter: [Python's Built-ins and What They Cost](https://sanoy24.github.io/dsa-academy-site/python-toolkit/index.md)
