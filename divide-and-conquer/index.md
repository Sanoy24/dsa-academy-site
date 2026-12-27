---
title: "Divide and Conquer"
description: "Split, solve and combine: designing divide and conquer algorithms, Karatsuba multiplication and the closest pair of points. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/
chapter: 31
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["recursion","analyzing-recursion"]
updated: 2026-12-22
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Divide and Conquer

Split, solve, combine, and how to analyze it.

Chapter 31 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise the three steps of divide and conquer (divide, conquer, combine), write the recursive skeleton, and prove a divide-and-conquer algorithm correct by strong induction.
- Turn a divide-and-conquer design into a recurrence and predict its running time, including what unbalanced splits and an expensive combine step cost.
- Design the combine step: find the answers that "cross" the split, and **strengthen the return value** so the combine becomes cheap.
- Explain how Karatsuba multiplication and the closest-pair algorithm beat the obvious method by changing the number of subproblems or bounding the combine work. [Advanced]
- Tell when divide and conquer is the wrong tool: overlapping subproblems (use dynamic programming), a simple linear scan, or splits that do not shrink the problem.

**Builds on:**

- [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): You need base cases, trusting the recursive call, strong induction as the proof method, and passing indices instead of slices.
- [Analyzing Recursion: Recurrences and the Master Theorem](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md): You need to write a recurrence from code and solve it with the recursion tree or the Master Theorem: `aT(n/b) + Θ(nᵈ)` compares `a` with `bᵈ`.

## Introduction

A teacher has 600 exam papers to rank. Alone, comparing everyone with everyone, it would take weeks. Instead she splits the pile between two assistants, who split theirs again, until each helper holds a single paper. Then the ranked piles come back up: each helper merges two ranked piles into one. Nobody ever does much work, and the whole job takes a day. The plan has three steps: **divide** the problem into smaller ones of the same kind, **conquer** them recursively, and **combine** their answers.

That is divide and conquer, the design idea behind merge sort, quick sort, binary search, fast multiplication of huge numbers, the fast Fourier transform and many geometry algorithms. Chapter 11 taught how to **analyze** such algorithms with recurrences. This chapter is about **designing** them: how to split, what the combine step must handle, and the trick of returning more than the question asks so that combining becomes cheap.

**Predict:** An algorithm splits a problem of size `n` into a piece of size 1 and a piece of size `n − 1`, solves both recursively, and combines them with `n` steps of work. Is its running time `Θ(n log n)` or `Θ(n²)`?

**Answer:** n^2. **`Θ(n²)`.** The recursion goes `n` levels deep and the combine costs `n + (n − 1) + … + 2 ≈ n²/2`. Splitting only helps when the pieces are a constant fraction of `n`: with halves the same combine gives `Θ(n log n)`. This is exactly why quick sort with a bad pivot is quadratic.

## Divide, conquer, combine

A divide-and-conquer algorithm for a problem on input `P`:

1. **Base case:** if `P` is small enough (often one item or none), solve it directly.
2. **Divide:** split `P` into subproblems `P₁, …, P_a` of the **same kind**, each a constant fraction smaller (often two halves).
3. **Conquer:** solve each subproblem recursively.
4. **Combine:** build the answer for `P` from the subproblems' answers.

Different algorithms put the work in different steps. **Merge sort** divides trivially (cut in the middle) and does its work in the combine (merging). **Quick sort** does its work in the divide (partitioning around a pivot) and its combine is empty. **Binary search** discards one half, so it has a single subproblem; algorithms with one subproblem are often called **decrease and conquer**, and they are the special case `a = 1`.

> **How to prove a divide-and-conquer algorithm correct**
>
> Use **strong induction on the input size** (chapter 10). (1) The base cases return correct answers. (2) Assume the algorithm is correct on every input smaller than `n`. The subproblems are smaller, so their answers are correct; show that the combine step turns correct sub-answers into a correct answer for `P`. (3) Termination: every subproblem is strictly smaller, and sizes are non-negative integers. The work of the proof is almost always step 2, and it usually comes down to one question: **does the combine account for every possible answer, including those that use pieces from more than one subproblem?**

Listing 1 shows the skeleton on the simplest example, the maximum of a list. It makes `n − 1` comparisons, exactly as many as a loop: divide and conquer does not always save work. What it buys here is **independence**: the two halves can be computed in parallel, so with enough processors the time is the recursion depth, `⌈log₂ n⌉` rounds. Parallel reductions, MapReduce and GPU sums all use this shape.

## From design to running time

The design fixes the recurrence: `a` subproblems of size `n/b` plus `f(n)` for dividing and combining gives `T(n) = aT(n/b) + f(n)`, and the Master Theorem ([Analyzing Recursion](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md)) solves it by comparing `a` with `bᵈ` for `f(n) = Θ(nᵈ)`.

Three levers change the running time: how many subproblems (`a`), how fast they shrink (`b`), and what dividing and combining cost (`f`).

| Algorithm | Subproblems | Divide + combine | Recurrence | Time |
| --- | --- | --- | --- | --- |
| binary search | 1 of size `n/2` | `O(1)` | `T(n/2) + 1` | `Θ(log n)` |
| maximum by halves | 2 of size `n/2` | `O(1)` | `2T(n/2) + 1` | `Θ(n)` |
| merge sort | 2 of size `n/2` | `Θ(n)` merge | `2T(n/2) + n` | `Θ(n log n)` |
| max subarray, crossing scan | 2 of size `n/2` | `Θ(n)` scan | `2T(n/2) + n` | `Θ(n log n)` |
| max subarray, 4 return values | 2 of size `n/2` | `O(1)` | `2T(n/2) + 1` | `Θ(n)` |
| closest pair of points | 2 of size `n/2` | `Θ(n)` strip | `2T(n/2) + n` | `Θ(n log n)` |
| schoolbook split multiplication | 4 of size `n/2` | `Θ(n)` additions | `4T(n/2) + n` | `Θ(n²)` |
| Karatsuba multiplication | 3 of size `n/2` | `Θ(n)` additions | `3T(n/2) + n` | `Θ(n^1.585)` |
| Strassen matrix multiplication | 7 of size `n/2` | `Θ(n²)` additions | `7T(n/2) + n²` | `Θ(n^2.807)` |

**Balance matters.** If a split produces pieces of size `1` and `n − 1`, the recursion is `n` levels deep, and a linear combine costs `n + (n − 1) + … = Θ(n²)`. Any split into constant fractions keeps the depth logarithmic: with pieces `n/10` and `9n/10` the depth is `log_(10/9) n ≈ 6.6 log₂ n` and the total is still `Θ(n log n)`, just with a larger constant. Listing 2 counts it: for `n = 512` and combine cost `n`, halves cost 4,608 steps, a `1 : 9` split 9,811, and a `1 : n − 1` split 131,327.

**Space** is the recursion depth times the memory each frame holds, plus any buffers ([Analyzing Recursion](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md): a maximum, not a sum). Balanced splits give `O(log n)` depth, which Python's recursion limit (about 1,000) handles easily; a `1 : n − 1` split can hit the limit at `n ≈ 1000`. Slicing (`a[:mid]`) copies `Θ(n)` items per level: harmless when the combine is already linear, but it turns an `O(log n)` binary search into `Θ(n)`. Pass indices `lo, hi`.

## Designing the combine step: answers that cross the split

The recursive calls answer the question for each half. The combine must also find answers that **use both halves**: a subarray that crosses the middle, an inversion with one item on each side, a pair of points on opposite sides of the dividing line. Designing a divide-and-conquer algorithm is mostly designing this crossing step and making it cheap.

**Example: maximum subarray sum.** The best subarray of `a[lo:hi]` lies entirely in the left half, entirely in the right half, or crosses the middle. A crossing subarray is a **suffix of the left half** joined to a **prefix of the right half**, and the two parts can be chosen independently: take the best suffix sum on the left and the best prefix sum on the right. Scanning for them costs `Θ(n)`, so `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`. (Chapter 11's practice problem built this version.)

> **Strengthen the return value**
>
> The crossing scan recomputes what the halves could have reported. If each call returns **four** numbers about its range, namely the total sum, the best prefix sum, the best suffix sum and the best subarray sum, then the parent computes its own four in `O(1)`:
>
> - `total = L.total + R.total`
> - `prefix = max(L.prefix, L.total + R.prefix)`: a best prefix stays in the left half or covers all of it.
> - `suffix = max(R.suffix, R.total + L.suffix)`
> - `best = max(L.best, R.best, L.suffix + R.prefix)`
>
> Now `T(n) = 2T(n/2) + Θ(1) = Θ(n)`. **Measured** on `10⁶` random integers: crossing scan 3.4 s, four return values 0.45 s, and Kadane's single loop (chapter 5) 0.11 s. The same trick, "return what your parent needs, not just the answer", is the heart of tree DP and of segment trees, where each node stores exactly these four values so that range queries combine in `O(1)` ([Segment Trees](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md)).

```text
tree, children indented under their parent:
b=4 *
  b=2
    2
    −5
  b=4
    3
    1
* = highlighted
```

Four return values on `[2, −5, 3, 1]` (nodes show each call's best, b): the left half reports (total −3, prefix 2, suffix −3, best 2), the right half (4, 4, 4, 4). The root's best is `max(2, 4, −3 + 4) = 4`, the subarray `[3, 1]` (worked example 3).

**Other crossing steps you will meet.** Counting inversions: while merging two sorted halves, each time an item from the right is output, it is smaller than every item still waiting on the left, which counts those crossing inversions in one step ([Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md)). Closest pair: only points near the dividing line can form a closer crossing pair, and a packing argument bounds how many need checking (below). In every case, the recursive calls must return enough structure (a sorted order, a prefix sum) for the crossing step to be fast.

## Fewer subproblems: Karatsuba multiplication

*Advanced/Optional*

Multiplying two `n`-digit numbers the school way costs `n²` digit products. Split each number in half: `x = a · 10^m + b`, `y = c · 10^m + d` with `m = n/2`. Then `xy = ac · 10^(2m) + (ad + bc) · 10^m + bd`: four half-size products and some additions, `T(n) = 4T(n/2) + Θ(n) = Θ(n²)`. No gain.

**Karatsuba's trick (1960):** `(a + b)(c + d) = ac + ad + bc + bd`, so `ad + bc = (a + b)(c + d) − ac − bd`. Three products (`ac`, `bd` and `(a + b)(c + d)`) suffice, at the price of a few more additions: `T(n) = 3T(n/2) + Θ(n) = Θ(n^(log₂ 3)) ≈ Θ(n^1.585)`.

```text
tree, children indented under their parent:
x·y
  ac
  mid *
  bd
* = highlighted
```

Each Karatsuba call makes three half-size multiplications: `ac`, `bd` and mid `= (a + b)(c + d)`, which replaces the two cross products `ad` and `bc`.

- **Counted** (listing 3): for two random 1,024-digit numbers, the four-product version made 895,093 single-digit products and Karatsuba 85,945, about 10 times fewer. (Idealized, `4¹⁰ = 1,048,576` against `3¹⁰ = 59,049`; parts with leading zeros stop early and sums like `a + b` can gain a digit.) The gap widens with `n`: the ratio is `(4/3)^(log₂ n)`.
- **CPython uses Karatsuba** for large integers (above about 70 machine digits of 30 bits). **Measured:** multiplying two 100,000-digit numbers takes 0.041 s, 200,000 digits 0.123 s, 400,000 digits 0.374 s: a factor of 3.0 per doubling, exactly `2^1.585`.
- Faster methods exist: Toom–Cook splits into 3 or more parts (`Θ(n^1.465)` for 3), FFT-based methods are `O(n log n log log n)`, and Harvey and van der Hoeven reached `O(n log n)` in 2019. Libraries such as GMP switch between them by size.
- The same idea, saving one recursive product with extra additions, gives **Strassen's** matrix multiplication: 7 half-size products instead of 8, `Θ(n^2.807)`.

## Bounding the combine: the closest pair of points

*Advanced/Optional*

**Problem:** given `n` points in the plane, find the smallest distance between two of them. Checking all pairs is `Θ(n²)`. **Divide and conquer:** sort the points by `x`, split at the median `x`-coordinate `x_m` into a left and a right half, and recursively find the closest distances `d_L` and `d_R`. Let `d = min(d_L, d_R)`. A closer pair must cross the line, with both points within `d` of it horizontally: keep only the points of the **strip** `|x − x_m| < d`.

The strip could still hold all `n` points. The key is that its points are **sparse**: sort the strip by `y`, and for each point `p` only compare it with the following points whose `y` is less than `p.y + d`.

> **Each strip point needs at most 7 comparisons**
>
> Every point `q` that could be within `d` of `p` and comes after it in `y` order lies in the rectangle of width `2d` (centred on the line) and height `d` above `p`. Cut the left half of that rectangle (`d × d`) into four squares of side `d/2`. Each square has diameter `d/√2 < d`, and all left-half points are at least `d` apart, so each square holds at most one left-half point: at most 4 left points. Likewise at most 4 right points in the right half. So the rectangle holds at most 8 points including `p`, and the inner loop visits at most 7 others before the `y` gap reaches `d`. ∎

So the strip costs `O(n)` once it is sorted by `y`. Re-sorting it at every level would give `O(n log² n)`; instead each call returns its points **sorted by `y`**, and the parent merges the two lists in `O(n)` (the merge sort merge, strengthening the return value again). Total: `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`. **Measured** (pure Python, random points): 4,000 points, all pairs 1.18 s vs divide and conquer 0.017 s; `10⁵` points 0.67 s, where all pairs would take about 12 minutes.

## When divide and conquer is the wrong tool

- **Overlapping subproblems.** If the same subproblem is solved many times, as in naive Fibonacci (`F(n) = F(n − 1) + F(n − 2)`) or in splitting an expression at every operator, plain recursion is exponential. Remember each subproblem's answer (memoization) or fill a table bottom-up: that is **dynamic programming** ([1D Dynamic Programming](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md)). Divide and conquer assumes the subproblems are **disjoint**.
- **A linear scan exists.** Maximum subarray has an `O(n)` loop (Kadane) that is 4 times faster than the best divide-and-conquer version, and the maximum of a list is just a loop. Divide and conquer is a design tool, not a goal.
- **The split does not shrink the problem by a constant fraction.** Size `n − 1` subproblems with a linear combine give `Θ(n²)`, and in Python they also hit the recursion limit.
- **Tiny subproblems are expensive.** A recursive call costs far more than a loop iteration, so practical implementations stop at a **cutoff** (16 to 64 items) and finish with a simple method, like insertion sort inside merge sort ([Bubble, Selection and Insertion Sort](https://sanoy24.github.io/dsa-academy-site/elementary-sorts/index.md)) or schoolbook multiplication inside Karatsuba.

**Where it shines:** when the combine is cheap relative to the work saved (sorting, multiplication, geometry), when subproblems are independent and can run **in parallel** or on different machines (parallel sorting, MapReduce), and when the data is recursive itself (trees, where the left and right subtrees are the natural subproblems). Many tree algorithms in [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md) are divide and conquer: compute an answer for each subtree, then combine at the root.

## See it

```text
tree, children indented under their parent:
b=4 *
  b=2
    2
    −5
  b=4
    3
    1
* = highlighted
```

Maximum subarray with four return values: each node combines its children's (total, prefix, suffix, best) in `O(1)`, so the whole tree costs `Θ(n)`.

```text
tree, children indented under their parent:
x·y
  ac
  mid *
  bd
* = highlighted
```

Karatsuba: three recursive products per call, so level `k` of the recursion tree has `3ᵏ` calls on numbers of `n/2ᵏ` digits; the leaves dominate, `3^(log₂ n) = n^1.585`.

```text
array: [1, 3, 4, 8, |, 9, 12, 13, 17]
max L -> index 3
min R -> index 5
highlighted indexes: 3, 5
```

Closest pair on a line (exercise 3): the closest crossing pair is always the largest left point with the smallest right point, so the 1D combine is `O(1)` on sorted input. In 2D the strip plays this role.

## The code

### Listing 1: The skeleton: maximum by halves

```python
def dc_max(a, lo, hi):
    """Maximum of a[lo:hi], for hi - lo >= 1."""
    if hi - lo == 1:                   # base case: one item
        return a[lo]
    mid = (lo + hi) // 2               # divide
    left = dc_max(a, lo, mid)          # conquer
    right = dc_max(a, mid, hi)
    return left if left >= right else right   # combine: O(1)

nums = [3, 9, 2, 7, 5]
print(dc_max(nums, 0, len(nums)))      # 9
```

- Lines 1–2: Half-open range `a[lo:hi]`, the same convention as slices and as the binary search template of chapter 28. Indices, not slices, so no copying.
- Lines 3–4: Base case. A one-item range is its own maximum. (An empty range has no maximum; the precondition excludes it, and `mid` is always strictly between `lo` and `hi` when `hi - lo >= 2`, so both halves are non-empty.)
- Lines 5–7: Divide in the middle and solve both halves. By the induction hypothesis (smaller ranges), `left` and `right` are correct.
- Line 8: Combine. The maximum of the whole range is in one of the halves, so it is the larger of the two maxima: the crossing case is trivial here. One comparison per internal call, `n − 1` in total.

### Listing 2: Why the split must be balanced

```python
def work(n, split):
    """Total combine cost when a size-n problem costs n to combine
    and is split into pieces of size k = split(n) and n - k."""
    if n <= 1:
        return 0
    k = split(n)
    return n + work(k, split) + work(n - k, split)

n = 512
print(work(n, lambda m: m // 2))                  # halves:   4608
print(work(n, lambda m: max(1, m // 10)))         # 1 : 9:    9811
print(work(n, lambda m: 1))                       # 1 : n-1:  131327
```

- Lines 1–7: A model of any divide-and-conquer algorithm with a linear combine: the cost of a call is its size plus the cost of its pieces.
- Lines 9–10: Halves: `log₂ 512 = 9` levels, each costing 512: `9 × 512 = 4,608 = n log₂ n`.
- Line 11: A lopsided but proportional split, one tenth and nine tenths: deeper (`≈ 6.6 log₂ n` in the worst branch), but still `Θ(n log n)`, here 2.1 times the balanced cost.
- Line 12: Peeling off one item: `512 + 511 + … + 2 = 131,327 ≈ n²/2`, 28 times the balanced cost. The recursion is also 511 calls deep; at `n = 1,100` it would exceed Python's recursion limit.

### Listing 3: Karatsuba multiplication, with a product counter

```python
def karatsuba(x, y, count):
    """x * y for non-negative ints, using 3 half-size products.
    count[0] counts single-digit multiplications."""
    if x < 10 or y < 10:
        count[0] += 1
        return x * y                   # base case: a digit times a number
    m = max(len(str(x)), len(str(y))) // 2
    p = 10 ** m
    a, b = divmod(x, p)                # x = a * 10^m + b
    c, d = divmod(y, p)                # y = c * 10^m + d
    ac = karatsuba(a, c, count)
    bd = karatsuba(b, d, count)
    mid = karatsuba(a + b, c + d, count) - ac - bd   # = ad + bc
    return ac * p * p + mid * p + bd

def four_products(x, y, count):
    """The same split with all four products: Theta(n^2)."""
    if x < 10 or y < 10:
        count[0] += 1
        return x * y
    m = max(len(str(x)), len(str(y))) // 2
    p = 10 ** m
    a, b = divmod(x, p)
    c, d = divmod(y, p)
    return (four_products(a, c, count) * p * p
            + (four_products(a, d, count) + four_products(b, c, count)) * p
            + four_products(b, d, count))

print(karatsuba(1234, 5678, [0]))      # 7006652

import random
random.seed(3)
x = random.randrange(10 ** 1023, 10 ** 1024)
y = random.randrange(10 ** 1023, 10 ** 1024)
k, f = [0], [0]
print(karatsuba(x, y, k) == x * y == four_products(x, y, f))   # True
print(f[0], k[0])                       # 895093 85945
```

- Lines 4–6: Base case: when one factor is a single digit, multiply directly and count it. (Real implementations stop much earlier, at about 70 machine words, because schoolbook multiplication is faster for small numbers.)
- Lines 7–10: Split both numbers at `m` digits from the right. `divmod(x, 10**m)` gives the high part `a` and the low part `b`. (Python uses `divmod` by a power of 10 for clarity; real code splits binary words, which is free.)
- Lines 11–13: The three recursive products. `(a + b)(c + d) − ac − bd = ad + bc`, the middle coefficient, without computing `ad` or `bc`.
- Line 14: Recombine: `xy = ac · 10^(2m) + (ad + bc) · 10^m + bd`. Shifts and additions are `Θ(n)`.
- Lines 16–27: The four-product version for comparison: the same split, `T(n) = 4T(n/2) + Θ(n) = Θ(n²)`.
- Lines 31–37: On two 1,024-digit numbers both agree with Python's `*`. The four-product version made 895,093 single-digit products and Karatsuba 85,945, 10 times fewer. The idealized counts for `n = 2¹⁰` digits are `4¹⁰ = 1,048,576` and `3¹⁰ = 59,049`; real counts differ because parts with leading zeros reach the base case early and sums like `a + b` can gain a digit.

### Listing 4: Closest pair of points in O(n log n) [Advanced]

```python
import math

def brute(pts):
    """Smallest pairwise distance by checking all pairs: Theta(n^2)."""
    return min((math.dist(p, q) for i, p in enumerate(pts) for q in pts[i + 1:]),
               default=math.inf)

def closest_pair(points):
    def solve(px):
        """px sorted by x. Returns (smallest distance, px sorted by y)."""
        n = len(px)
        if n <= 3:
            return brute(px), sorted(px, key=lambda p: p[1])
        mid = n // 2
        xm = px[mid][0]                          # dividing line x = xm
        dl, left_y = solve(px[:mid])
        dr, right_y = solve(px[mid:])
        d = min(dl, dr)
        by_y, i, j = [], 0, 0                    # merge the two y-orders
        while i < len(left_y) and j < len(right_y):
            if left_y[i][1] <= right_y[j][1]:
                by_y.append(left_y[i]); i += 1
            else:
                by_y.append(right_y[j]); j += 1
        by_y += left_y[i:] + right_y[j:]
        strip = [p for p in by_y if abs(p[0] - xm) < d]
        for i in range(len(strip)):
            for j in range(i + 1, len(strip)):   # at most 7 iterations
                if strip[j][1] - strip[i][1] >= d:
                    break
                d = min(d, math.dist(strip[i], strip[j]))
        return d, by_y
    return solve(sorted(points))[0]

import random
random.seed(4)
pts = [(random.random(), random.random()) for _ in range(2000)]
print(closest_pair(pts) == brute(pts))                    # True
print(closest_pair([(0, 0), (5, 5), (1, 1), (9, 0)]))     # 1.4142135623730951
```

- Lines 3–6: The brute force: used for the base case (at most 3 points) and as a checker. `default=math.inf` handles fewer than two points.
- Lines 9–13: `solve` receives the points sorted by `x` and returns **two** things: the answer, and the same points sorted by `y`. The second return value is what keeps the combine linear.
- Lines 14–18: Divide at the median `x` and solve each half. `d` is the best distance that does not cross the line.
- Lines 19–25: Merge the halves' `y`-orders in `O(n)`, the merge step of merge sort. Sorting the strip from scratch at every level would add a `log n` factor.
- Lines 26–31: The crossing step. Only points closer than `d` to the line can be in a closer crossing pair. For each strip point, scan forward in `y` order and stop once the vertical gap reaches `d`; the packing argument shows the inner loop runs at most 7 times.
- Line 33: Sort by `x` once at the start (`O(n log n)`); the recursion is `T(n) = 2T(n/2) + Θ(n)`. Slicing `px[:mid]` copies `Θ(n)` per level, within the same budget.

### Listing 5: Strengthening the return value: maximum subarray in Θ(n)

```python
def max_subarray(a):
    """Largest sum of a non-empty contiguous subarray."""
    def solve(lo, hi):
        """(total, best prefix, best suffix, best) of a[lo:hi]."""
        if hi - lo == 1:
            v = a[lo]
            return v, v, v, v
        mid = (lo + hi) // 2
        lt, lp, ls, lb = solve(lo, mid)
        rt, rp, rs, rb = solve(mid, hi)
        total = lt + rt
        prefix = max(lp, lt + rp)      # stays left, or covers all of the left
        suffix = max(rs, rt + ls)      # stays right, or covers all of the right
        best = max(lb, rb, ls + rp)    # left, right, or crossing the middle
        return total, prefix, suffix, best
    return solve(0, len(a))[3]

print(max_subarray([2, -5, 3, 1]))                        # 4
print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))      # 6
```

- Lines 3–7: Each call returns four facts about its range. For one item all four are that item (subarrays are non-empty).
- Line 11: Sums add.
- Lines 12–13: A best prefix of the whole range either ends inside the left half (then it is the left's best prefix) or covers the whole left half and continues into the right (left total plus the right's best prefix). Suffixes are symmetric.
- Line 14: The crossing case in `O(1)`: a crossing subarray is a left suffix plus a right prefix, and the best of each is already known.
- Line 16: `T(n) = 2T(n/2) + O(1) = Θ(n)`, recursion depth `⌈log₂ n⌉`.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| maximum by halves | `Θ(n)` | `Θ(n)` | `O(log n)` stack | `T(n) = 2T(n/2) + O(1)`: one comparison per internal call, `n − 1` in total; depth `⌈log₂ n⌉`. |
| balanced split, linear combine | – | `Θ(n log n)` | `O(log n)` stack, plus buffers | `log₂ n` levels each costing `Θ(n)` (Master Theorem, `a = bᵈ = 2`). |
| split `1 : n − 1`, linear combine | – | `Θ(n²)` | `O(n)` stack | `n + (n − 1) + … + 2`; depth `n`. |
| split `1 : 9`, linear combine | – | `Θ(n log n)` | `O(log n)` | Each level costs at most `n`; depth `log_(10/9) n`. |
| max subarray, crossing scan / four values | – | `Θ(n log n)` / `Θ(n)` | `O(log n)` | Linear versus constant combine with two halves. |
| Karatsuba multiplication of `n`-digit numbers | – | `Θ(n^(log₂ 3)) ≈ Θ(n^1.585)` | `O(n)` | `3T(n/2) + Θ(n)`: `a = 3 > bᵈ = 2`, the leaves dominate. |
| closest pair of `n` points | – | `Θ(n log n)` | `O(n)` | Sort by `x` once; `2T(n/2) + Θ(n)` with the `y`-order merged and at most 7 checks per strip point. |
| plain recursion with overlapping subproblems | – | often exponential | depth | The same subproblem is solved many times; memoize (dynamic programming). |

**Theory against practice.** The recurrence counts operations, but the constant per call is large in Python. Measured on `10⁶` integers, the `Θ(n)` divide-and-conquer maximum subarray (0.45 s) is still 4 times slower than the `Θ(n)` loop (0.11 s). Asymptotic wins are real when the exponent changes: Karatsuba (`n^1.585`) against `n²`, or `n log n` against `n²` for closest pair, where 4,000 points took 0.017 s instead of 1.18 s.

## Worked examples

### Maximum by halves, call by call

Trace `dc_max` (listing 1) on `[3, 9, 2, 7, 5]`. How many calls and how many comparisons does it make?

**Step 1.** **Root `[0:5]`**, mid 2: left `[3, 9]`, right `[2, 7, 5]`.

```text
array: [3, 9, |, 2, 7, 5]
```

**Step 2.** **Left `[0:2]`**, mid 1: `3` and `9` are base cases; combine → 9 (1 comparison).

**Step 3.** **Right `[2:5]`**, mid 3: base case `2`; `[3:5]` splits into `7` and `5` → 7 (1 comparison); combine `2, 7` → 7 (1 comparison).

**Step 4.** **Root combine:** `max(9, 7) = 9` (1 comparison).

```text
array: [3, 9, 2, 7, 5]
highlighted indexes: 1
```

**Step 5.** **Count:** 5 base-case calls (one per item) and 4 internal calls, 9 calls in all (`2n − 1`); 4 comparisons (`n − 1`), the same as a loop. With 4 processors the depth, 3 rounds of comparisons, is what would matter.

**Takeaway:** The skeleton: base case, split, two recursive calls, combine. A recursion tree on `n` items has `n` leaves and `n − 1` internal nodes.

### Predicting cost from the design

Give the recurrence and running time of each design: (a) split into halves, combine with a sort of the whole range (`Θ(n log n)`); (b) split into **three** thirds, `O(1)` combine; (c) split into halves, but both recursive calls receive slices `a[:mid]`, `a[mid:]`, combine `O(1)`; (d) one recursive call on `n − 1` items, linear combine.

**Step 1.** **(a)** `T(n) = 2T(n/2) + Θ(n log n)`. Level `k` costs `2ᵏ · (n/2ᵏ) log(n/2ᵏ) = n(log n − k)`; summing over `log n` levels gives `Θ(n log² n)`. (The Master Theorem's polynomial form does not cover `n log n`; the recursion tree does.)

**Step 2.** **(b)** `T(n) = 3T(n/3) + Θ(1)`: `a = 3 > b⁰ = 1`, leaves dominate, `Θ(n^(log₃ 3)) = Θ(n)`.

**Step 3.** **(c)** The slices copy `n` items: `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`. A design that "should be" linear became `n log n` by copying. With indices it is `Θ(n)`.

**Step 4.** **(d)** `T(n) = T(n − 1) + Θ(n) = Θ(n²)`, recursion depth `n`: subtract-and-conquer, not divide-and-conquer.

**Takeaway:** Write the recurrence before coding: count the subproblems, their sizes, and every cost of dividing and combining, including copies.

### Strengthening the return value for maximum subarray

Trace listing 5 on `[2, −5, 3, 1]`, writing each call's (total, prefix, suffix, best).

**Step 1.** **Leaves:** `2` → (2, 2, 2, 2); `−5` → (−5, −5, −5, −5); `3` → (3, 3, 3, 3); `1` → (1, 1, 1, 1).

**Step 2.** **`[2, −5]`:** total −3; prefix `max(2, 2 − 5) = 2`; suffix `max(−5, −5 + 2) = −3`; best `max(2, −5, 2 + (−5)) = 2`.

**Step 3.** **`[3, 1]`:** total 4; prefix `max(3, 3 + 1) = 4`; suffix `max(1, 1 + 3) = 4`; best `max(3, 1, 3 + 1) = 4`.

**Step 4.** **Root:** total 1; prefix `max(2, −3 + 4) = 2`; suffix `max(4, 4 + (−3)) = 4`; best `max(2, 4, −3 + 4) = 4`.

```text
tree, children indented under their parent:
b=4 *
  b=2
    2
    −5
  b=4
    3
    1
* = highlighted
```

**Step 5.** **Check:** the best subarray is `[3, 1]` with sum 4. The crossing candidate (left suffix −3 + right prefix 4 = 1, the whole list) lost. Every combine was `O(1)`, so the algorithm is `Θ(n)`.

**Takeaway:** When the combine needs information about the halves, make the halves return it. Prove each returned field correct by the same case split (inside one half, or spanning both).

### Karatsuba by hand

Multiply `1234 × 5678` with one level of Karatsuba, and count how many two-digit products it uses compared with the four-product split.

**Step 1.** **Split** at `m = 2`: `a = 12`, `b = 34`, `c = 56`, `d = 78`, so `x = 12 · 100 + 34` and `y = 56 · 100 + 78`.

**Step 2.** **Three products:** `ac = 12 × 56 = 672`; `bd = 34 × 78 = 2652`; `(a + b)(c + d) = 46 × 134 = 6164`.

**Step 3.** **Middle coefficient:** `6164 − 672 − 2652 = 2840`. Check: `ad + bc = 12 × 78 + 34 × 56 = 936 + 1904 = 2840`. ✓

**Step 4.** **Recombine:** `672 · 10⁴ + 2840 · 10² + 2652 = 6,720,000 + 284,000 + 2,652 = 7,006,652`. Indeed `1234 × 5678 = 7,006,652`.

**Step 5.** **Cost:** 3 products instead of 4 at this level. Applied recursively over `log₂ n` levels, `3^(log₂ n) = n^(log₂ 3)` digit products instead of `4^(log₂ n) = n²`: for `n = 2¹⁰` digits, idealized, 59,049 instead of 1,048,576 (listing 3 counted 85,945 against 895,093 on real numbers).

**Takeaway:** Saving one subproblem changes the exponent, because the number of subproblems (`a`) is multiplied at every level. That beats any constant-factor speed-up of the combine.

## Mistakes and edge cases

### Forgetting the crossing case

Returning `max(left_answer, right_answer)` for maximum subarray, inversions or closest pair misses every answer that uses both halves. For `[−1, 3, 4, −1]`, the halves' best subarrays are `[3]` and `[4]` with sum 4, but the answer is `[3, 4]` = 7. Ask of every combine: what about answers that straddle the split?

### A split that can produce an empty or full piece

With `mid = (lo + hi) // 2` on a range of size 1, one half is empty and the other is the same range: infinite recursion. Make the base case cover every size where the split would not shrink both pieces (`hi - lo <= 1`), and check that `lo < mid < hi` whenever you recurse.

### Slicing in the recursive calls

Passing `a[:mid]` copies `Θ(n)` items per call. With a linear combine it only changes constants; with an `O(1)` combine it changes `Θ(n)` into `Θ(n log n)`, and with one subproblem (binary search) it changes `Θ(log n)` into `Θ(n)`. Pass `lo, hi`.

### "Divide and conquer is always faster than a loop"

Maximum by halves makes exactly as many comparisons as a loop, and the `Θ(n)` divide-and-conquer maximum subarray was measured 4 times slower than Kadane's loop. Divide and conquer wins when the recurrence has a smaller solution than the direct method (sorting, multiplication, closest pair) or when the halves can run in parallel.

### "Any split is fine as long as it recurses"

Peeling off one item per call gives depth `n` and `Θ(n²)` with a linear combine (listing 2: 131,327 steps against 4,608 for halves at `n = 512`). Pieces must shrink by a constant **factor** for logarithmic depth.

### Empty input, one item, odd sizes and duplicates

Decide what the empty input returns before writing the base case (no maximum exists; closest pair of fewer than two points is infinite). Test sizes 1, 2, 3 and odd sizes, where the halves differ by one. For geometry, test duplicate points (distance 0) and many points on the dividing line.

### Missing that subproblems overlap

If the recursion splits at every possible position (every operator of an expression, every cut of a rod), the same subranges are solved over and over. Say so, add `@cache` on `(lo, hi)`, and you have turned divide and conquer into dynamic programming; the interviewer is usually waiting for exactly that remark.

## Summary

- **Divide and conquer:** base case; divide into smaller subproblems of the same kind (a constant fraction smaller); conquer them recursively; combine. With one subproblem it is decrease and conquer (binary search).
- **Correctness:** strong induction on the size. The base cases are right, the sub-answers are right by induction, and the combine must account for every answer, especially those that **cross** the split.
- **Cost:** `T(n) = aT(n/b) + f(n)`, solved by the recursion tree or the Master Theorem. Fewer subproblems change the exponent (Karatsuba: 3 instead of 4 → `n^1.585`); the combine decides the rest.
- **Balance:** constant-fraction splits give `O(log n)` depth; peeling one item gives depth `n` and `Θ(n²)` with a linear combine (listing 2: 131,327 vs 4,608 at `n = 512`). Pass indices, not slices.
- **Strengthen the return value** so the combine is cheap: four values make maximum subarray `Θ(n)`; returning a `y`-sorted list keeps closest pair at `Θ(n log n)`.
- **Closest pair** [Advanced]: split by `x`, recurse, check a strip of width `2d` in `y` order; packing gives at most 7 checks per point. Measured 0.017 s vs 1.18 s (all pairs) at 4,000 points.
- **Not the right tool** when subproblems overlap (memoize: dynamic programming), when a linear scan exists (Kadane was 4× faster than the `Θ(n)` D&C version), or when splits do not shrink by a constant factor. Use a cutoff to a simple method for small pieces.

### Templates

#### Divide and conquer on a range

```python
def solve(lo, hi):                 # answer for a[lo:hi]
    if hi - lo <= 1:                   # base case(s)
        return base(lo, hi)
    mid = (lo + hi) // 2
    left = solve(lo, mid)
    right = solve(mid, hi)
    return combine(left, right)        # include answers that cross mid
```

#### Strengthened return value

```python
def solve(lo, hi):
    if hi - lo == 1:
        v = a[lo]
        return v, v, v, v              # total, prefix, suffix, best
    mid = (lo + hi) // 2
    lt, lp, ls, lb = solve(lo, mid)
    rt, rp, rs, rb = solve(mid, hi)
    return lt + rt, max(lp, lt + rp), max(rs, rt + ls), max(lb, rb, ls + rp)
```

#### When subproblems overlap: memoize

```python
from functools import cache

@cache
def solve(lo, hi):                     # each range solved once
    if lo == hi:
        return base(lo)
    return best(combine(solve(lo, k), solve(k + 1, hi)) for k in range(lo, hi))
```

## Practice problems

### Sorted array to a height-balanced BST

- Level: beginner
- Patterns: Divide and conquer, BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/#pr-divide-and-conquer-sorted-to-bst

Given a sorted list `nums` of distinct integers, build a binary search tree containing exactly these keys whose height is as small as possible, and return its root. Use the `TreeNode` class provided. Any minimum-height BST is accepted: the tests check the inorder keys and the height (in edges, an empty tree has height −1).

#### Examples

```text
nums = [-10, -3, 0, 5, 9]
=> a BST of height 2, e.g. root 0, children -10 and 5

nums = [1, 3]
=> a BST of height 1
```

#### Constraints

- `0 ≤ n ≤ 10⁴`
- `nums` is strictly increasing.

#### Hints

1. Which key should be the root so that the two subtrees are as equal in size as possible?
2. The middle key. Everything left of it forms the left subtree; everything right of it, the right subtree. Both are again sorted lists.
3. Pass index bounds instead of slicing.

#### Brute force

The same recursion with slices: the middle key is the root, and the two halves are built from copied sublists.

```python
from collections import deque

# ---- TreeNode and test helpers (the same in every tree problem) ----
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def build(vals):
    """Level-order list -> tree; None marks a missing child."""
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    queue = deque([root])
    i = 1
    while queue and i < len(vals):
        node = queue.popleft()
        if vals[i] is not None:
            node.left = TreeNode(vals[i])
            queue.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            queue.append(node.right)
        i += 1
    return root

def to_list(root):
    """Tree -> level-order list with None for gaps (the inverse of build)."""
    out, queue = [], deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out

def find(root, val):
    """The first node holding val (root first, then left, then right), or None."""
    if root is None or root.val == val:
        return root
    return find(root.left, val) or find(root.right, val)

def keys_inorder(root):
    """All keys in inorder: strictly increasing exactly when the tree is a BST."""
    out = []
    def go(node):
        if node:
            go(node.left)
            out.append(node.val)
            go(node.right)
    go(root)
    return out

def tree_height(root):
    """Height in edges: a leaf is 0, the empty tree -1."""
    if root is None:
        return -1
    return 1 + max(tree_height(root.left), tree_height(root.right))
# ---- end of helpers ----

def sorted_array_to_bst(nums):
    if not nums:
        return None
    mid = len(nums) // 2
    root = TreeNode(nums[mid])
    root.left = sorted_array_to_bst(nums[:mid])
    root.right = sorted_array_to_bst(nums[mid + 1:])
    return root
```

Time: `Θ(n log n)`: each level of recursion copies about `n` keys. Space: `Θ(n)`.

#### Optimized solution

Recurse on index ranges: build `nums[lo:hi]` by making `nums[mid]` the root, with `mid = (lo + hi) // 2`.

```python
from collections import deque

# ---- TreeNode and test helpers (the same in every tree problem) ----
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def build(vals):
    """Level-order list -> tree; None marks a missing child."""
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    queue = deque([root])
    i = 1
    while queue and i < len(vals):
        node = queue.popleft()
        if vals[i] is not None:
            node.left = TreeNode(vals[i])
            queue.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            queue.append(node.right)
        i += 1
    return root

def to_list(root):
    """Tree -> level-order list with None for gaps (the inverse of build)."""
    out, queue = [], deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out

def find(root, val):
    """The first node holding val (root first, then left, then right), or None."""
    if root is None or root.val == val:
        return root
    return find(root.left, val) or find(root.right, val)

def keys_inorder(root):
    """All keys in inorder: strictly increasing exactly when the tree is a BST."""
    out = []
    def go(node):
        if node:
            go(node.left)
            out.append(node.val)
            go(node.right)
    go(root)
    return out

def tree_height(root):
    """Height in edges: a leaf is 0, the empty tree -1."""
    if root is None:
        return -1
    return 1 + max(tree_height(root.left), tree_height(root.right))
# ---- end of helpers ----

def sorted_array_to_bst(nums):
    def build_range(lo, hi):           # keys nums[lo:hi]
        if lo >= hi:
            return None
        mid = (lo + hi) // 2
        root = TreeNode(nums[mid])
        root.left = build_range(lo, mid)
        root.right = build_range(mid + 1, hi)
        return root
    return build_range(0, len(nums))
```

Time: `Θ(n)`: one node per call, `O(1)` work each. Space: `O(log n)` recursion depth (plus the tree itself).

#### Why it works

**BST property** (strong induction on `n`): the left subtree is built from keys before `mid`, all smaller than `nums[mid]`, and the right subtree from keys after it, all larger; by induction both subtrees are BSTs, so the whole tree is.

**Minimum height.** A binary tree of height `h` has at most `2^(h + 1) − 1` nodes, so `n` keys need height at least `⌈log₂(n + 1)⌉ − 1`. Splitting at the middle gives subtrees of sizes `⌊(n − 1)/2⌋` and `⌈(n − 1)/2⌉`; by induction their heights are minimal for those sizes, and the larger one, `⌈(n − 1)/2⌉`, needs height at most `⌈log₂(n + 1)⌉ − 2`, so the whole tree reaches the lower bound. The recurrence is `T(n) = 2T(n/2) + O(1) = Θ(n)`.

### Majority element by divide and conquer

- Level: easy
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/#pr-divide-and-conquer-majority

The list `nums` has a **majority element**, one that appears more than `n/2` times. Return it using divide and conquer. (Chapter 5 found it in `O(n)` time and `O(1)` space with Boyer–Moore voting; here the point is the combine argument.)

#### Examples

```text
nums = [3, 2, 3]
=> 3

nums = [2, 2, 1, 1, 1, 2, 2]
=> 2
```

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- A majority element always exists.

#### Hints

1. If `x` is a majority of the whole list, must it be a majority of the left half or of the right half?
2. Suppose it were a majority of neither: it appears at most `n₁/2` times on the left and `n₂/2` on the right. Add those up.
3. So the answer is one of the two halves' majorities (if they have one). Count both candidates in the whole range and keep the one that wins.

#### Brute force

For each item, count its occurrences.

```python
def majority_element(nums):
    n = len(nums)
    for x in nums:
        if sum(1 for y in nums if y == x) > n // 2:
            return x
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Recursively find a candidate for each half; if they agree, return it; otherwise count both in the range and return the more frequent.

```python
def majority_element(nums):
    def solve(lo, hi):                 # a candidate for nums[lo:hi]
        if hi - lo == 1:
            return nums[lo]
        mid = (lo + hi) // 2
        left, right = solve(lo, mid), solve(mid, hi)
        if left == right:
            return left
        left_count = sum(1 for i in range(lo, hi) if nums[i] == left)
        right_count = sum(1 for i in range(lo, hi) if nums[i] == right)
        return left if left_count >= right_count else right
    return solve(0, len(nums))
```

Time: `Θ(n log n)`: `T(n) = 2T(n/2) + Θ(n)` counting. Space: `O(log n)` stack.

#### Why it works

**Key lemma:** if `x` occurs more than half the time in a range split into parts of sizes `n₁` and `n₂`, it is a majority of at least one part. Otherwise it occurs at most `n₁/2 + n₂/2 = n/2` times, a contradiction.

**Claim:** `solve(lo, hi)` returns the majority of `nums[lo:hi]` whenever that range has one. Base case: one item is its own majority. Step: if the range has a majority `x`, by the lemma `x` is a majority of some half, and by induction that half returns `x`. So `x` is one of the two candidates; it occurs more than half the time in the range, so it outnumbers the other candidate and is returned. (When the range has no majority, `solve` returns some value, and the claim says nothing about it; the parent re-counts, so that is harmless.) The whole list has a majority by the precondition, so the result is correct.

### All results of adding parentheses

- Level: medium
- Patterns: Divide and conquer, Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/#pr-divide-and-conquer-add-parentheses

Given an expression of non-negative integers and the operators `+`, `-` and `*` (no spaces), return every value obtainable by fully parenthesising it, one per way of parenthesising, **in ascending order** (duplicates kept).

#### Examples

```text
expression = "2-1-1"
=> [0, 2]

expression = "2*3-4*5"
=> [-34, -14, -10, -10, 10]
```

- ((2 − 1) − 1) = 0 and (2 − (1 − 1)) = 2.

#### Constraints

- At most 20 characters; at most 10 operators.
- Numbers are in `0 … 99`.

#### Hints

1. Every full parenthesisation has a **last** operator applied, the one at the root of the expression tree.
2. Split at each operator: every value of the left part combined with every value of the right part.
3. The same sub-expression (for example `3-4`) is evaluated many times. Remember its results by its position range.

#### Brute force

Plain divide and conquer: for each operator, recursively compute all values of the left and right substrings and combine every pair.

```python
def diff_ways(expression):
    def solve(expr):
        if expr.isdigit():
            return [int(expr)]
        out = []
        for i, ch in enumerate(expr):
            if ch in '+-*':
                for x in solve(expr[:i]):
                    for y in solve(expr[i + 1:]):
                        out.append(x + y if ch == '+' else x - y if ch == '-' else x * y)
        return out
    return sorted(solve(expression))
```

Time: exponential: sub-expressions are recomputed, beyond the unavoidable Catalan-sized output. Space: `O(n)` depth plus the output.

#### Optimized solution

Tokenize once, then memoize the list of values for each token range `(lo, hi)`: each sub-expression is solved once.

```python
from functools import cache

def diff_ways(expression):
    tokens, num = [], 0
    for ch in expression:
        if ch.isdigit():
            num = num * 10 + int(ch)
        else:
            tokens += [num, ch]
            num = 0
    tokens.append(num)                 # numbers at even, operators at odd indices

    @cache
    def solve(lo, hi):                 # all values of tokens[lo..hi], numbers at both ends
        if lo == hi:
            return (tokens[lo],)
        out = []
        for k in range(lo + 1, hi, 2):     # the operator applied last
            op = tokens[k]
            for x in solve(lo, k - 1):
                for y in solve(k + 1, hi):
                    out.append(x + y if op == '+' else x - y if op == '-' else x * y)
        return tuple(out)
    return sorted(solve(0, len(tokens) - 1))
```

Time: each of the `O(m²)` ranges is solved once; the total is dominated by the output size, the Catalan number `C_m ≈ 4ᵐ/(m^1.5 √π)` for `m` operators. Space: the memo table of all ranges' value lists.

#### Why it works

**Correctness.** Every full parenthesisation of a range with at least one operator has exactly one operator applied last; to its left and right are full parenthesisations of the two sub-ranges, chosen independently. So the multiset of values of a range is the union, over each operator `k`, of all values `x ∘ y` with `x` a value of the left part and `y` a value of the right part, which is what `solve` computes. Different choices of `k`, left parenthesisation and right parenthesisation give different parenthesisations, so each appears exactly once. By strong induction on the range length, `solve` returns every value with the right multiplicity.

**Why memoization matters.** The number of parenthesisations of `m` operators is the Catalan number `C_m` (1, 1, 2, 5, 14, 42, …; `C₁₀ = 16,796`), so the output itself is exponential. But plain recursion also **recomputes** inner ranges: for 10 operators the short range in the middle is solved once for every way of parenthesising around it. With the cache, each of the `O(m²)` ranges is computed once. Splitting at every position with overlapping subranges is the signature of interval DP ([Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md)).

### The skyline problem

- Level: hard
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/#pr-divide-and-conquer-skyline

Each building is `[left, right, height]`: a rectangle on the ground from `x = ` `left` to `right`. Return the **skyline**: the outline of the union, as key points `[x, h]` sorted by `x`, where each key point is the left end of a horizontal segment of height `h`. The last point always has height 0. Consecutive key points must have different heights.

#### Examples

```text
buildings = [[2, 9, 10], [3, 7, 15], [5, 12, 12], [15, 20, 10], [19, 24, 8]]
=> [[2, 10], [3, 15], [7, 12], [12, 0], [15, 10], [20, 8], [24, 0]]

buildings = [[0, 2, 3], [2, 5, 3]]
=> [[0, 3], [5, 0]]
```

- Touching buildings of equal height form one segment.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `0 ≤ left < right`, `height ≥ 1`
- Buildings may be given in any order.

#### Hints

1. The skyline of one building is `[[left, h], [right, 0]]`.
2. Split the buildings into two halves, compute each half's skyline, then **merge** two skylines. What does the merge look like?
3. Sweep both key-point lists from left to right like the merge in merge sort, tracking the current height of each skyline. At every `x` where either changes, the merged height is the maximum of the two current heights.
4. Only output a point when the merged height actually changes, and handle equal `x` in both lists together.

#### Brute force

Every key point is at some building edge. For each edge `x` (sorted), the height just to the right of `x` is the tallest building with `left <= x < right`; output it when it changes.

```python
def get_skyline(buildings):
    xs = sorted({x for l, r, h in buildings for x in (l, r)})
    out = []
    for x in xs:
        h = max((hb for l, r, hb in buildings if l <= x < r), default=0)
        if not out or out[-1][1] != h:
            out.append([x, h])
    return out
```

Time: `O(n²)`: `2n` edges, each scanning all buildings. Space: `O(n)`.

#### Optimized solution

Divide and conquer: the skyline of a group is the merge of its halves' skylines; merging is a two-pointer sweep taking the maximum of the two current heights.

```python
def get_skyline(buildings):
    def merge(a, b):
        out, i, j, ha, hb = [], 0, 0, 0, 0
        while i < len(a) or j < len(b):
            if j == len(b) or (i < len(a) and a[i][0] < b[j][0]):
                x, ha = a[i]; i += 1
            elif i == len(a) or b[j][0] < a[i][0]:
                x, hb = b[j]; j += 1
            else:                                  # same x in both
                x, ha = a[i]; hb = b[j][1]; i += 1; j += 1
            h = max(ha, hb)                        # merged height right of x
            if not out or out[-1][1] != h:
                out.append([x, h])
        return out

    def solve(lo, hi):                             # skyline of buildings[lo:hi]
        if hi - lo == 1:
            l, r, h = buildings[lo]
            return [[l, h], [r, 0]]
        mid = (lo + hi) // 2
        return merge(solve(lo, mid), solve(mid, hi))

    return solve(0, len(buildings)) if buildings else []
```

Time: `Θ(n log n)`: `T(n) = 2T(n/2) + Θ(n)`, a skyline of `k` buildings has at most `2k` points. Space: `O(n)`.

#### Why it works

**A skyline is a step function** `S(x)` = the tallest building over `x` (0 if none), written as the points where it changes. For a union of two groups, `S(x) = max(S_A(x), S_B(x))`. Both step functions change only at their own key points, so the maximum changes only at the union of those `x` values. The merge visits them in increasing order (the same two-pointer walk as merging sorted lists), maintains `S_A` and `S_B` just to the right of the current `x` (`ha`, `hb`), and emits `max` whenever it changes. Equal `x` in both lists are consumed together so that no zero-width step is emitted.

**Correctness** follows by strong induction on the number of buildings: one building is correct by the base case, and the merge of two correct skylines is correct by the argument above. **Cost:** the skyline of `k` buildings has at most `2k` points (each building contributes at most its two edges), so a merge is linear and `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`. A heap-based sweep line achieves the same bound and is the other standard solution ([Intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md)).

### Longest substring with every character repeated at least k times

- Level: interview
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/#pr-divide-and-conquer-at-least-k

Given a string `s` of lowercase letters and an integer `k`, return the length of the longest substring in which **every** character that appears, appears at least `k` times.

#### Examples

```text
s = "aaabb", k = 3
=> 3

s = "ababbc", k = 2
=> 5
```

- "aaa".
- "ababb": a twice, b three times.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `1 ≤ k ≤ 10⁵`
- Lowercase English letters only.

#### Hints

1. Count the letters of the whole string. Can a valid substring contain a letter that occurs fewer than `k` times in the whole string?
2. No. Such letters split the string into pieces, and every valid substring lies inside one piece.
3. Recurse on each piece (counting its own letters). If a piece has no rare letter, the whole piece is valid.

#### Brute force

For each start, extend the end one letter at a time with running counts, and check validity in `O(26)`.

```python
def longest_substring(s, k):
    best = 0
    for i in range(len(s)):
        count = [0] * 26
        for j in range(i, len(s)):
            count[ord(s[j]) - 97] += 1
            if all(c == 0 or c >= k for c in count):
                best = max(best, j - i + 1)
    return best
```

Time: `O(26 n²)`. Space: `O(26)`.

#### Optimized solution

Divide at the letters that are rare (count < k) in the current range; the answer is the best over the pieces. A range with no rare letter is entirely valid.

```python
from collections import Counter

def longest_substring(s, k):
    def solve(lo, hi):                 # answer within s[lo:hi]
        if hi - lo < k:
            return 0
        count = Counter(s[lo:hi])
        best, start, split = 0, lo, False
        for i in range(lo, hi):
            if count[s[i]] < k:        # s[i] can be in no valid substring here
                split = True
                best = max(best, solve(start, i))
                start = i + 1
        if not split:
            return hi - lo             # every letter occurs >= k times
        return max(best, solve(start, hi))
    return solve(0, len(s))
```

Time: `O(26 n)`: at most 26 levels of recursion, each scanning every letter at most once. Space: `O(n)` for the counts and slices, `O(26)` depth.

#### Why it works

**Splitting is safe.** If letter `c` occurs fewer than `k` times in `s[lo:hi]`, it occurs fewer than `k` times in every substring of that range, so no valid substring contains a position holding `c`. Every valid substring therefore lies inside one of the pieces between such positions, and the answer for the range is the maximum over the pieces. If there is no rare letter, the whole range is valid and is trivially the longest. Strong induction on the length gives correctness.

**Why it is `O(26n)`, not `O(n²)`.** A piece never contains the letter it was split at, and within a piece every recursive level removes at least one more distinct letter (any further split is at a letter rare in that piece, which then disappears from the sub-pieces). With 26 letters the recursion is at most 26 levels deep, and the pieces at one level are disjoint, so each level scans at most `n` letters. This is a divide and conquer where the split points are chosen by the data rather than at the middle; a sliding-window solution that fixes the number of distinct letters (1 to 26) also runs in `O(26n)` ([Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md)).

Next chapter: [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md)
