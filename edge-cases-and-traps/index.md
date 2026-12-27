---
title: "Edge Cases and Common Traps"
description: "Edge cases to test by input type, off-by-one errors, duplicates and ties, integer overflow and common Python traps. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/
chapter: 98
part: "Interview Mastery"
label: Essential
prerequisites: ["interview-code"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Edge Cases and Common Traps

Empty input, overflow-style limits, duplicates and off-by-one errors.

Chapter 98 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Go through a fixed **checklist by input type** and turn each item into a test.
- Decide loop bounds from **half-open intervals** and invariants instead of adjusting them by trial.
- State what your solution does with **duplicates**, ties and repeated answers.
- Explain **overflow** in fixed-width languages, why Python integers do not overflow, and what that hides.
- Recognise and fix the Python traps: aliasing, mutable defaults, recursion depth, negative `//` and `%`, float comparison, mutation during iteration.

**Builds on:**

- [Writing and Testing Code Under Pressure](https://sanoy24.github.io/dsa-academy-site/interview-code/index.md): You need dry runs, a small targeted test set and the debugging procedure.

## Introduction

A lift that works with one to seven passengers is not finished. What happens with none, with eight, or when two buttons are pressed at once? These are **edge cases**: inputs at the boundary of what is allowed, where the ordinary reasoning stops applying.

A **trap** is slightly different: a line that looks right but means something else in this language. Both are cheap to prevent when you have a list to walk through, and expensive to discover when someone else finds them.

**Predict:** In Python, what does `-7 // 2` evaluate to?

**Answer:** -4. It is **−4**. `//` rounds **down** (towards minus infinity), not towards zero. Code ported from C, Java or Go, where −7 / 2 is −3, silently changes meaning.

## The checklist, by input type

Do this after you have restated the problem and **before** you write code: walk the row for each input type, and for each entry either say what should happen or ask.

| Input | Check | Typical failure |
| --- | --- | --- |
| any list | empty; one item; two items | `values[0]` on an empty list |
| any list | all equal; already sorted; reversed | ties lose or duplicate an answer |
| integers | zero, negative, very large | "best = 0" when all values are negative |
| index or `k` | 0, 1, `n`, larger than `n` | slice silently shorter than expected |
| string | empty; one character; spaces; upper/lower case; non-letters | splitting gives empty pieces |
| grid | no rows; one row; one column; not square | swapping rows and columns |
| linked list | empty; one node; change at the head | losing the head |
| tree | empty; one node; a single long chain | recursion depth |
| graph | no edges; disconnected; self-loop; cycle; repeated edge | infinite loop, unvisited parts |
| intervals | touching ends; nested; unsorted; zero length | `<` versus `<=` |

Two further questions apply to every problem: **can there be no answer** (and what do you return then), and **can there be several** (and which do you return)?

> **The sentinel that is also a value**
>
> A function returns the largest value and starts with `best = 0`:
>
> ```python
> def largest(values):
>     best = 0
>     for value in values:
>         best = max(best, value)
>     return best
>
> print(largest([-5, -2, -9]))                   # 0
> ```
>
> 0 is not in the list. Start from the first element, or from `float("-inf")` when the list may be empty and that is a meaningful result, or return `None`. The rule: a sentinel must be a value that **cannot occur** as data, or must be tested for explicitly.

## Off-by-one: think in half-open ranges

An **off-by-one error** is a bound that is wrong by one: one element too few, too many, or an index one past the end. The cure is one convention used everywhere. A **half-open** range `[lo, hi)` includes `lo` and excludes `hi`; Python’s `range(lo, hi)` and `values[lo:hi]` already follow it.

| Fact about [lo, hi) | Why it helps |
| --- | --- |
| it has `hi − lo` items | no `+1` to remember |
| it is empty exactly when `lo == hi` | the loop condition is `lo < hi` |
| `[lo, mid)` + `[mid, hi)` = `[lo, hi)` | splits lose and repeat nothing |
| the whole list is `[0, n)` | one convention for start and end |

```text
array: [0, 1, 2, 3, 4, 5]
lo -> index 2
hi -> index 5
highlighted indexes: 2, 3, 4
```

The half-open range [2, 5) holds the three cells 2, 3, 4. Cell 5 is the first one outside.

Count things with the same care. There are `n − k + 1` windows of size `k` in a list of `n` (start positions `0 … n − k`), `n − 1` gaps between `n` items, and `b − a + 1` integers from `a` to `b` **inclusive**. When unsure, test the smallest case: for `n = 3, k = 3` there is exactly one window.

### Bounds from the invariant: first position with value ≥ x

State it first: "everything in `values[0 … lo)` is less than x, and everything in `values[hi … n)` is at least x". Start with `lo = 0, hi = n`: both claimed ranges are empty, so it is true. The loop ends when `lo == hi`, and then the two ranges cover the list.

```python
def first_at_least(values, x):
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2          # lo <= mid < hi
        if values[mid] < x:
            lo = mid + 1              # mid belongs to the small side
        else:
            hi = mid                  # mid belongs to the large side
    return lo

data = [2, 4, 4, 4, 7]
print(first_at_least(data, 4), first_at_least(data, 5), first_at_least(data, 9))   # 1 4 5
print(first_at_least([], 1))                                                       # 0
```

- **Termination:** `mid < hi`, so `hi = mid` shrinks the range, and `lo = mid + 1` does too.
- **Correct update:** `mid` itself is moved to a side only when its value proves it belongs there.
- **No special cases:** the empty list and "x larger than everything" (answer `n`) come out of the same lines.

`hi = mid - 1` would be wrong here. It claims that `values[mid - 1]` is also at least x, which nobody has checked. For [1, 3] and x = 3, `mid` is 1, `hi` becomes 0 and the function returns 0 instead of 1. With `hi = mid`, position `mid` is already outside the unknown range and can still be returned, because the answer is `lo == hi`.

## Duplicates and ties

A **duplicate** is a value that occurs more than once. Many solutions are correct only for distinct values, and interviewers often ask "what if there are repeats?" Decide each of these:

- Does an answer count **positions** or **distinct values**? "Third largest" of [2, 2, 1] is different under the two readings.
- Must results be **unique**? Two-sum pairs or subsets from a list with repeats need a skip rule.
- May the **same element** be used twice? `values[i] + values[i]` is often forbidden.
- Which of **equal** candidates wins: first, last, any? This decides `<` versus `<=`.

```python
def two_sum_wrong(values, target):
    index_of = {v: i for i, v in enumerate(values)}
    for i, v in enumerate(values):
        if target - v in index_of:
            return [i, index_of[target - v]]

def two_sum(values, target):
    index_of = {}
    for i, v in enumerate(values):
        if target - v in index_of:          # only earlier positions
            return [index_of[target - v], i]
        index_of[v] = i

print(two_sum_wrong([3, 2, 4], 6))          # [0, 0]
print(two_sum([3, 2, 4], 6), two_sum([3, 3], 6))     # [1, 2] [0, 1]
```

The wrong version uses index 0 twice, because the lookup table already contains the element itself. Looking up **before** inserting makes "a different, earlier element" true by construction.

## Overflow: fixed-width integers and Python

In Java, C++ and Go, an `int` or `int64` occupies a fixed number of bits. A signed 32-bit integer holds −2³¹ … 2³¹ − 1, about ±2.1 billion. A result outside that range does not grow: in Java and Go it **wraps around** to the other end; in C++ signed overflow is undefined behaviour, so nothing is promised.

Python’s `int` has arbitrary precision: it grows as needed, limited by memory. So overflow cannot make your Python answer wrong. It can still matter: the problem may say "assume a 32-bit machine", the interviewer may ask about Java, and huge integers make arithmetic slower than O(1).

We can imitate 32-bit signed wrap-around to see what a Java program would compute:

```python
def to_int32(x):
    return (x + 2**31) % 2**32 - 2**31

lo, hi = 1_500_000_000, 2_000_000_000
print((lo + hi) // 2)                              # 1750000000
print(to_int32(lo + hi) // 2)                      # -397483648
print(to_int32(lo + (hi - lo) // 2))               # 1750000000
print(to_int32(-(-2**31)))                         # -2147483648
```

- **Midpoint:** `(lo + hi) / 2` overflows for large indices; `lo + (hi - lo) / 2` cannot, since the difference fits.
- **Products and sums:** the area of two 10⁵ sides is 10¹⁰: use a 64-bit type before multiplying.
- **Negating or `abs` of the minimum:** 2³¹ does not exist in 32 bits, so `-(-2147483648)` stays negative.
- **Check before, not after:** to see whether `value * 10 + d` will exceed the maximum `M`, test `value > (M - d) // 10`. After the overflow, the information is gone.

> **What to say**
>
> "Python integers do not overflow. In Java I would compute this sum in a `long`, because n can be 10⁵ and each value 10⁹, so the total can reach 10¹⁴."

## Python trap: two names, one object

Assignment binds a name to an object; it never copies (see [references](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)). `*` on a list repeats **references**.

```python
grid = [[0] * 3] * 3          # three references to ONE row
grid[0][0] = 1
print(grid)                    # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]

good = [[0] * 3 for _ in range(3)]
good[0][0] = 1
print(good)                    # [[1, 0, 0], [0, 0, 0], [0, 0, 0]]

path, results = [], []
for x in (1, 2):
    path.append(x)
    results.append(path)       # the same list, twice
print(results)                 # [[1, 2], [1, 2]]
```

In the last loop, both entries of `results` are the one list `path`. In backtracking, store a copy: `results.append(path[:])`. A shallow copy copies the outer list only, so for nested lists copy each row (`[row[:] for row in grid]`).

### Mutable default arguments

A default value is evaluated **once**, when the `def` statement runs, and shared by every later call that omits it.

```python
def add(item, box=[]):
    box.append(item)
    return box

first = add('a')
second = add('b')
print(first, second, first is second)     # ['a', 'b'] ['a', 'b'] True

def add_fixed(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box

print(add_fixed('a'), add_fixed('b'))     # ['a'] ['b']
```

This bites memoised helpers written as `def solve(i, memo={})`: the memo survives into the next test with a different input, and returns answers from the previous one.

## Python trap: recursion depth

Each call uses a stack frame, and CPython refuses to go deeper than a **recursion limit** (1,000 by default, see [recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md)). A solution that is correct on small tests raises `RecursionError` on a chain of 10⁵ nodes.

```python
def depth(n):
    return 0 if n == 0 else 1 + depth(n - 1)

def depth_loop(n):
    stack, total = [n], 0
    while stack:
        k = stack.pop()
        if k:
            total += 1
            stack.append(k - 1)
    return total

try:
    depth(100_000)
    print('ok')
except RecursionError:
    print('RecursionError')                # RecursionError
print(depth_loop(100_000))                 # 100000
```

Fixes, in order of preference: rewrite with an explicit stack; or raise the limit with `sys.setrecursionlimit`, which does not enlarge the thread’s memory and can then crash the interpreter. Say which you would do when the input size allows deep recursion: a degenerate tree, a long linked list, a grid flood fill of 10⁶ cells.

## Python trap: negative division and floats

`a // b` is the **floor** of the quotient, and `a % b` has the sign of **b**, so that `a == (a // b) * b + a % b` always holds. C, Java and Go truncate towards zero instead, and their remainder has the sign of a.

| Expression | Python | C / Java / Go |
| --- | --- | --- |
| `7 // 2`, `7 % 2` | 3, 1 | 3, 1 |
| `-7 // 2`, `-7 % 2` | −4, 1 | −3, −1 |
| `7 // -2`, `7 % -2` | −4, −1 | −3, 1 |

```python
def trunc_div(a, b):                  # like C: round towards zero
    q = abs(a) // abs(b)
    return q if (a < 0) == (b < 0) else -q

print(-7 // 2, -7 % 2)                  # -4 1
print(int(-7 / 2), trunc_div(-7, 2))    # -3 -3
print((-1 - 1) % 5)                     # 3
n = 10**18 + 1
print(int(n / 1), n)                    # 1000000000000000000 1000000000000000001
```

Python’s `%` is convenient for circular indices: `(i - 1) % n` is never negative for `n > 0`. But `int(a / b)` is wrong for large integers, as the last line shows: `/` converts to a float, which holds only 53 bits of precision. Use `trunc_div` or `//`.

### Comparing floats

A binary float cannot represent most decimal fractions exactly, so equal-looking results differ in the last bits.

```python
import math

print(0.1 + 0.2 == 0.3)                              # False
print(0.1 + 0.2)                                     # 0.30000000000000004
print(math.isclose(0.1 + 0.2, 0.3))                  # True
print(math.isclose(1e-12, 0.0))                      # False
print(math.isclose(1e-12, 0.0, abs_tol=1e-9))        # True
```

Compare with a tolerance. `math.isclose` uses a **relative** tolerance, which is useless near zero, so pass `abs_tol` there. Better, avoid floats: compare `a * d == c * b` instead of `a / b == c / d` (for nonzero denominators), use `math.isqrt` instead of `int(n ** 0.5)`, and keep money in cents.

## Python trap: changing a collection while looping over it

A list iterator only remembers an index. Removing an item shifts the rest left, so the next one is skipped.

```python
def drop_evens_wrong(values):
    for v in values:
        if v % 2 == 0:
            values.remove(v)
    return values

def drop_evens(values):
    return [v for v in values if v % 2]

print(drop_evens_wrong([2, 4, 5, 6, 8]))    # [4, 5, 8]
print(drop_evens([2, 4, 5, 6, 8]))          # [5]

seen = {1: 'a', 2: 'b'}
try:
    for key in seen:
        del seen[key]
except RuntimeError as error:
    print(error)                            # dictionary changed size during iteration
```

Fixes: build a new list; iterate over a copy (`for key in list(seen)`); or use the read/write-index loop from [writing code under pressure](https://sanoy24.github.io/dsa-academy-site/interview-code/index.md). Dicts and sets raise an error, lists fail silently, which is worse.

### Three smaller ones

- `values.sort()` and `values.reverse()` return `None`; `sorted(values)` returns a new list.
- `is` compares identity, not value. Use `==` for numbers and strings; keep `is` for `None`.
- Truthiness: `if not x` is true for `None`, 0, `""` and `[]`. When 0 is a valid value, write `if x is None`.

## See it

```text
array: [2, 4, 4, 4, 7]
lo -> index 1
hi -> index 4
highlighted indexes: 1, 2, 3, 4
```

The invariant of first_at_least for x = 4: cells before lo are smaller, cells from hi on are at least x. Unknown: indices lo … hi − 1.

```text
array: [0, 1, 2, 3, 4]
lo -> index 0
hi -> index 3
highlighted indexes: 0, 1, 2
```

The half-open range [0, 3) holds 3 − 0 = 3 cells; cell 3 is outside.

```text
1 0 0
1 0 0
1 0 0
highlighted (row, column): (0, 0) (1, 0) (2, 0)
```

After grid = [[0] * 3] * 3 and one assignment, grid[0][0] = 1: all three rows show the 1, because they are the same list.

## The code

### Listing 1: Guarding every boundary: best window sum

```python
def best_window_sum(values, k):
    n = len(values)
    if k <= 0 or k > n:
        return None                        # no window exists
    window = sum(values[:k])
    best = window                          # a real window, not 0
    for right in range(k, n):              # windows end at k .. n-1
        window += values[right] - values[right - k]
        best = max(best, window)
    return best

print(best_window_sum([-5, -2, -9], 2))    # -7
print(best_window_sum([4, 1], 2))          # 5
print(best_window_sum([4, 1], 3))          # None
print(best_window_sum([], 1))              # None
```

- Lines 3–4: The cases without an answer are decided first, and the return value says so. `None` cannot be confused with a sum.
- Lines 5–6: The best starts as the first real window, so negative data works.
- Lines 7–9: There are n − k further windows, ending at indices k … n − 1. Each step adds the entering value and removes the leaving one.

### Listing 2: An edge-input probe you can reuse

```python
def probe(function, inputs):
    report = []
    for data in inputs:
        try:
            outcome = function(list(data))     # copy: the function may mutate
        except Exception as error:
            outcome = type(error).__name__
        report.append(f'{data} -> {outcome}')
    return report

def average(values):
    return sum(values) / len(values)

LIST_EDGES = [[], [5], [2, 2, 2], [-3, -1]]

print(probe(average, LIST_EDGES[:2]))   # ['[] -> ZeroDivisionError', '[5] -> 5.0']
```

- Lines 1–9: Each input is run on a copy and the outcome, a value or an exception name, is recorded next to it. Read the report and ask of each line: is that what the specification wants?
- Lines 11–16: The empty list is the first case to fail. Decide what an average of nothing means: raise a clear error, or return `None`.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| `first_at_least` | `O(log n)` | `O(1)` | The range [lo, hi) at least halves each iteration. |
| `best_window_sum` | `O(n)` | `O(k)` for the first slice | One pass after summing k items; the slice copies k references. `sum(values[i] for i in range(k))` avoids it. |
| `values.remove(v)` in a loop | `O(n²)` | `O(1)` | Each removal searches and shifts up to n items; a comprehension is `O(n)`. |
| arithmetic on a b-bit Python int | add `O(b)`, multiply more than `O(b)` | `O(b)` | A big integer is stored in pieces that are processed one by one. For values that fit a machine word, treat it as constant. |

## Worked examples

### Walking the checklist: "find the two smallest values"

Return the two smallest values of a list, in ascending order.

**Step 1.** **Empty or one item:** there are not two values. Ask: raise, or return what exists? Say you return `None`.

**Step 2.** **Duplicates:** for [3, 3, 5] is the answer (3, 3) or (3, 5)? "Two smallest **values**" suggests positions; "distinct" would not. Ask.

```text
array: [3, 3, 5]
highlighted indexes: 0, 1
```

**Step 3.** **Negatives:** do not start with 0. Start with infinity or with the sorted first two items.

**Step 4.** **Code:** `if len(values) < 2: return None` and then `a, b = sorted(values[:2])`, followed by a loop over `values[2:]` updating a and b. `sorted(values)[:2]` is `O(n log n)` but shorter; offer it.

**Step 5.** **Tests:** [], [1], [2, 1], [3, 3, 5], [-4, -9, 0].

**Takeaway:** The checklist produces questions before code and tests after it.

### An off-by-one, settled by counting

Print every substring of length k. The loop `for i in range(len(s) - k)` loses the last one. Why?

**Step 1.** **Count:** start positions are 0 … n − k inclusive, that is `n − k + 1` of them.

```text
array: [a, b, c, d]
highlighted indexes: 2, 3
```

**Step 2.** `range(n − k)` yields only `n − k` positions, so the window "cd" (n = 4, k = 2) is missed.

**Step 3.** **Fix:** `range(n - k + 1)`. **Boundary:** if k = n there is one window (start 0). If k > n, `range` of a non-positive number is empty, which is correct.

**Step 4.** **Test** "abcd", k = 2: ab, bc, cd. k = 4: abcd. k = 5: nothing.

**Takeaway:** Count the valid start positions, then write the range to produce that many.

### Negative remainders in a prefix-sum problem

Count subarrays whose sum is divisible by k, using prefix sums modulo k. A colleague’s Java solution fails on negative input, while the same lines in Python work. Explain.

**Step 1.** Two prefixes with the **same remainder** differ by a multiple of k, so their subarray counts.

**Step 2.** For prefix sums −1 and 4 with k = 5: Python gives −1 % 5 = 4 and 4 % 5 = 4, the same group.

**Step 3.** Java gives −1 % 5 = −1, a different key from 4, so the pair is lost.

**Step 4.** **Fix in Java:** `((s % k) + k) % k`, which always lands in 0 … k − 1. Python needs nothing.

**Takeaway:** When a solution uses `%` as a key, ask what the language does with negatives.

## Mistakes and edge cases

### Listing edge cases but never testing them

Saying "empty input" is not handling it. Run it through the code, out loud, and state the result.

### "More special cases make safer code"

A special case is a second program to test. Prefer conventions (half-open ranges, sentinels that cannot be data) that make the edge case fall out of the general code, as in `first_at_least`.

### Slices that hide an error

`values[5:]` on a list of 3 is `[]`, not an error, and `values[-1]` on a non-empty list is the last item. A negative index computed by mistake silently reads from the end.

### Input order and mutation

If you sort the input, the caller’s list changes and original indices are lost. Use `sorted(values)` or remember positions, and say which you do.

## Summary

- Walk the checklist by input type; for each item decide the behaviour, then test it.
- Use half-open ranges: length `hi − lo`, empty when `lo == hi`, splits `[lo, mid)` and `[mid, hi)`.
- Choose loop bounds from a stated invariant, not by trial.
- Decide about duplicates, ties and "no answer" explicitly.
- Fixed-width integers wrap or are undefined; Python integers grow. Check limits **before** the operation.
- Python: copy when storing, `None` for mutable defaults, explicit stacks for deep recursion, `//` floors, compare floats with a tolerance, never mutate what you iterate over.

### Templates

#### First index with value ≥ x (half-open)

```python
def first_at_least(values, x):
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] < x:
            lo = mid + 1
        else:
            hi = mid
    return lo
```

#### C-style division and safe midpoint

```python
def trunc_div(a, b):
    q = abs(a) // abs(b)
    return q if (a < 0) == (b < 0) else -q

def mid_of(lo, hi):
    return lo + (hi - lo) // 2
```

## Practice problems

### Third largest distinct value

- Level: beginner
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/#pr-edge-cases-and-traps-third-max

Return the third largest **distinct** value of a non-empty list; if there are fewer than three distinct values, return the largest.

#### Examples

```text
values = [2, 2, 3, 1]
=> 1
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- Any 32-bit integers, including −2³¹.

#### Hints

1. What should a repeat of the current largest do?
2. Keep three variables: first, second, third, starting as "nothing".
3. Do not use a number as "nothing": `None` can never be data.

#### Brute force

Remove duplicates, sort, index from the end.

```python
def third_max(values):
    distinct = sorted(set(values), reverse=True)
    return distinct[2] if len(distinct) >= 3 else distinct[0]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Keep the three best distinct values seen.

```python
def third_max(values):
    first = second = third = None
    for v in values:
        if v in (first, second, third):
            continue
        if first is None or v > first:
            first, second, third = v, first, second
        elif second is None or v > second:
            second, third = v, second
        elif third is None or v > third:
            third = v
    return first if third is None else third
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** first > second > third are the largest distinct values seen (missing ones are `None`). A repeat of one of them is skipped, so it cannot occupy two places. A new value slides in at its rank, pushing the smaller ones down. Testing `third is None` instead of truthiness matters when the third value is 0.

### Is it a perfect square?

- Level: easy
- Patterns: Binary search, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/#pr-edge-cases-and-traps-perfect-square

Return `True` if the positive integer `num` is the square of an integer, without using any square-root function. Aim for `O(log num)`.

#### Examples

```text
num = 16
=> True
```

#### Constraints

- `1 ≤ num ≤ 2³¹ − 1`

#### Hints

1. Which integers can be the root?
2. Binary search the root in an inclusive range, or find the largest `r` with `r * r <= num`.
3. Include `num = 1` in the range: the root can equal `num`.

#### Brute force

Try every root in turn.

```python
def is_square(num):
    root = 1
    while root * root < num:
        root += 1
    return root * root == num
```

Time: `O(√num)`. Space: `O(1)`.

#### Optimized solution

Binary search over the inclusive range of roots.

```python
def is_square(num):
    lo, hi = 1, num                     # the root, if any, is in [lo, hi]
    while lo <= hi:
        mid = (lo + hi) // 2
        square = mid * mid
        if square == num:
            return True
        if square < num:
            lo = mid + 1
        else:
            hi = mid - 1
    return False
```

Time: `O(log num)`. Space: `O(1)`.

#### Why it works

Squares increase with the root, so comparing `mid²` with `num` discards all roots on one side. The range is inclusive, matching `lo <= hi` and `mid ± 1`. It shrinks every step, so the loop ends. In a 32-bit language `mid * mid` overflows: compare `mid` with `num / mid` or use a 64-bit type; `int(num ** 0.5)` is not safe for very large integers because it goes through a float.

### Reverse the digits of a 32-bit integer

- Level: medium
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/#pr-edge-cases-and-traps-reverse-integer

Reverse the digits of a signed 32-bit integer `x`, keeping the sign. Return 0 if the result leaves the signed 32-bit range. Assume the machine cannot store wider integers: check **before** the number gets too big.

#### Examples

```text
x = -120
=> -21
```

#### Constraints

- `−2³¹ ≤ x ≤ 2³¹ − 1`

#### Hints

1. Work with `abs(x)` and restore the sign; Python’s `%` of a negative number would surprise you.
2. Append digits: `result = result * 10 + digit`.
3. Before appending, compare `result` with `(limit − digit) // 10`.

#### Brute force

Reverse the decimal string, then range-check.

```python
def reverse_int(x):
    sign = -1 if x < 0 else 1
    result = sign * int(str(abs(x))[::-1])
    return result if -2**31 <= result <= 2**31 - 1 else 0
```

Time: `O(d)` for d digits. Space: `O(d)`.

#### Optimized solution

Take digits one at a time and refuse the step that would overflow.

```python
def reverse_int(x):
    sign = -1 if x < 0 else 1
    limit = 2**31 - 1 if sign == 1 else 2**31
    x, result = abs(x), 0
    while x:
        x, digit = divmod(x, 10)
        if result > (limit - digit) // 10:
            return 0
        result = result * 10 + digit
    return sign * result
```

Time: `O(d)`. Space: `O(1)`.

#### Why it works

For integers, `result * 10 + digit > limit` is equivalent to `result > (limit − digit) // 10`, so the test is exact and no intermediate value exceeds the limit. The negative side gets the larger limit 2³¹. Trailing zeros of `x` become leading zeros and vanish.

### Divide without multiply, divide or modulo

- Level: hard
- Patterns: Bit manipulation, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/#pr-edge-cases-and-traps-divide-integers

Return `dividend / divisor` truncated towards zero, using only addition, subtraction and shifts. Clamp the result to the signed 32-bit range (only one input pair can leave it).

#### Examples

```text
dividend = -7, divisor = 3
=> -2
```

#### Constraints

- `−2³¹ ≤ dividend, divisor ≤ 2³¹ − 1`
- `divisor` is not 0.

#### Hints

1. Decide the sign first and divide absolute values.
2. Subtracting the divisor once per step is too slow for a quotient of 2³¹.
3. Subtract the largest shifted divisor `divisor << k` that still fits, for k from high to low; add `1 << k` to the quotient.

#### Brute force

Subtract repeatedly. Its running time is proportional to the quotient, so it is only usable for small quotients (the tests avoid −2³¹ / −1).

```python
def divide(dividend, divisor):
    negative = (dividend < 0) != (divisor < 0)
    a, b, q = abs(dividend), abs(divisor), 0
    while a >= b:
        a -= b
        q += 1
    q = -q if negative else q
    return max(-2**31, min(q, 2**31 - 1))
```

Time: `O(|quotient|)`. Space: `O(1)`.

#### Optimized solution

Binary long division: try the powers of two from largest to smallest.

```python
def divide(dividend, divisor):
    negative = (dividend < 0) != (divisor < 0)
    a, b, q = abs(dividend), abs(divisor), 0
    for k in range(31, -1, -1):
        if (b << k) <= a:
            a -= b << k
            q += 1 << k
    q = -q if negative else q
    return max(-2**31, min(q, 2**31 - 1))
```

Time: `O(32)`, that is `O(1)` for 32-bit inputs. Space: `O(1)`.

#### Why it works

The quotient `|dividend| // |divisor|` is at most 2³¹, so it has a binary form using bits 0 … 31. Going from high to low, bit k is set exactly when the remaining `a` still holds `b · 2ᵏ`; after processing bit k, `a < b · 2ᵏ`, so at the end `a < b`. Truncation towards zero comes from dividing magnitudes and then applying the sign, which `//` would not do. In a 32-bit language, `abs(−2³¹)` and `b << k` overflow: implementations work with negative values or a 64-bit type.

### Fraction to recurring decimal

- Level: interview
- Patterns: Hash map counting / lookup, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/#pr-edge-cases-and-traps-fraction-to-decimal

Return the decimal form of `numerator / denominator` as a string. If the fraction part repeats, enclose the repeating block in parentheses.

#### Examples

```text
numerator = 4, denominator = 333
=> '0.(012)'

numerator = -50, denominator = 8
=> '-6.25'
```

#### Constraints

- `−2³¹ ≤ numerator, denominator ≤ 2³¹ − 1`
- `denominator` ≠ 0
- The answer is shorter than 10⁴ characters.

#### Hints

1. List the edge cases first: zero numerator, negative operands, no fraction part.
2. Long division: the next digit depends only on the current remainder.
3. So the digits repeat exactly when a remainder returns. Record where each remainder first appeared.

#### Brute force

Long division, searching a list of earlier remainders for a repeat.

```python
def fraction_to_decimal(numerator, denominator):
    sign = '-' if numerator * denominator < 0 else ''
    n, d = abs(numerator), abs(denominator)
    whole, r = divmod(n, d)
    result, seen, digits = sign + str(whole), [], []
    if r == 0:
        return result
    while r and r not in seen:
        seen.append(r)
        digit, r = divmod(r * 10, d)
        digits.append(str(digit))
    if r:
        i = seen.index(r)
        digits.insert(i, '(')
        digits.append(')')
    return result + '.' + ''.join(digits)
```

Time: `O(L²)` for L digits. Space: `O(L)`.

#### Optimized solution

The same, with a dict from remainder to digit position.

```python
def fraction_to_decimal(numerator, denominator):
    sign = '-' if numerator * denominator < 0 else ''
    n, d = abs(numerator), abs(denominator)
    whole, r = divmod(n, d)
    result = sign + str(whole)
    if r == 0:
        return result
    first_at, digits = {}, []
    while r and r not in first_at:
        first_at[r] = len(digits)
        digit, r = divmod(r * 10, d)
        digits.append(str(digit))
    if r:
        digits.insert(first_at[r], '(')
        digits.append(')')
    return result + '.' + ''.join(digits)
```

Time: `O(L)` expected, L ≤ |denominator| before a repeat. Space: `O(L)`.

#### Why it works

Each digit and next remainder are a function of the current remainder alone. Remainders lie in 0 … d − 1, so within d steps one is 0 (the expansion ends) or one repeats, and from then on the digits cycle from the first position of that remainder. Edge cases: a zero numerator gives product 0, so no minus sign ("0", not "-0"); dividing magnitudes avoids floor behaviour on negatives.

Next chapter: [Explaining Your Reasoning and Complexity](https://sanoy24.github.io/dsa-academy-site/communicating/index.md)
