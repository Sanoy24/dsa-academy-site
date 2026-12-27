---
title: "Prefix Sums and Difference Arrays"
description: "Range sums in O(1), counting subarrays with a given sum, 2D prefix sums, and range updates with difference arrays. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/prefix-sums/
chapter: 40
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["arrays","hash-map-patterns"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Prefix Sums and Difference Arrays

O(1) range sums and O(1) range updates.

Chapter 40 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Build a **prefix-sum array** `P` with `P[0] = 0` and answer any range sum as `P[r + 1] − P[l]` in `O(1)`, and explain why the half-open convention removes special cases.
- Read every subarray as a **pair of prefixes**, and turn conditions on subarray sums (equal to `k`, divisible by `k`, longest, shortest) into conditions on pairs of prefix values, answered in one pass with a hash map.
- Count subarrays whose sum is divisible by `k` with **remainders**, and know why Python's `%` makes this safe where Java, C++, JavaScript and Go need a fix.
- Build a **2D prefix sum** and answer rectangle sums in `O(1)` by inclusion–exclusion.
- Apply many range updates in `O(1)` each with a **difference array** (1D and 2D), and prove that its prefix sums rebuild the array.
- Know the limits: prefix forms need an **inverse** operation (sums and XOR yes, min and max no), they do not survive interleaved updates, and floating-point prefix sums can lose small values. Derive the maximum subarray as `max(P[j] − min P[i])`. [Advanced]

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): You need 0-based indexing, the meaning of a half-open range `a[l:r]` (items `l … r − 1`), and lists of lists for grids.
- [Hash Map Patterns: Counting, Lookup, Grouping](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md): You need the two prefix-state maps this chapter generalises: **count** of each earlier prefix sum (seeded `{0: 1}`, from [Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md), "count subarrays with sum `k`") and **first index** of each prefix state (seeded `{0: 0}`, the balance trick for the longest balanced subarray).

## Introduction

A car's odometer shows the total distance driven since the car was built. To know how far you drove on Tuesday, you do not add up every trip of the day: you subtract Monday night's reading from Tuesday night's. One running total, recorded once, answers "how far between any two moments?" with a single subtraction.

A **prefix-sum array** is that odometer for an array: `P[i]` is the total of the first `i` items. Building it costs one pass, and afterwards the sum of any range is the difference of two readings, in `O(1)`, however long the range. Measured in CPython: `10⁴` range-sum queries on an array of `10⁵` numbers took **18.1 s** by summing slices and **0.013 s** with prefix sums. The idea runs backwards too: to add a value to a whole range many times, record only where each change **starts** and **stops** (a **difference array**), and one running total at the end rebuilds the result.

**Predict:** For `a = [3, 1, 4, 1, 5]` the running totals, starting from an empty prefix, are 0, 3, 4, 8, 9, 14 (so `P[0] = 0`, …, `P[5] = 14`). What is `P[4] − P[1]`, and which items does it add up?

**Answer:** 6. **6** `= 9 − 3`: the first 4 items minus the first 1 item leaves items 1, 2, 3: `1 + 4 + 1`. In general `P[r + 1] − P[l]` is the sum of `a[l..r]`.

## Prefix sums and the range-sum formula

For an array `a` of length `n`, define `n + 1` prefix sums: `P[i]` is the sum of the first `i` items, `a[0] + … + a[i − 1]`, and in particular `P[0] = 0`, the sum of the **empty prefix**. They are built in one pass with `P[i + 1] = P[i] + a[i]` (listing 1; `itertools.accumulate(a, initial=0)` does the same).

```text
sum(a[l..r]) = P[r + 1] − P[l]          (0 ≤ l ≤ r < n)
```

Equivalently, the half-open range `a[l:r]` has sum `P[r] − P[l]`, and the empty range `l = r` gives 0.

> **Why the formula holds**
>
> `P[r + 1] = a[0] + … + a[l − 1] + a[l] + … + a[r]` and `P[l] = a[0] + … + a[l − 1]`. Subtracting cancels the common first `l` terms and leaves `a[l] + … + a[r]`. (Telescoping view: `P[r + 1] − P[l]` is the sum of the differences `P[i + 1] − P[i] = a[i]` for `i = l … r`.) ∎

**Why `n + 1` entries and `P[0] = 0`.** With only `n` entries (`P′[i] = a[0] + … + a[i]`, inclusive), the formula becomes `P′[r] − P′[l − 1]`, and `l = 0` needs its own case because `P′[−1]` does not exist (in Python, `P′[-1]` silently reads the **last** entry instead: a wrong answer, not an error). The extra 0 at the front is the reading "before the first item", and it is the same empty prefix that the seeds `{0: 1}` and `{0: 0}` stood for in [Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md) and [Hash Map Patterns](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md).

Random ranges, so the average range is about `n/3` long. `sum` of a slice runs in C and is still 1,400 times slower here, because it does `O(n)` work per query.

| approach | build | one query | `q` queries |
| --- | --- | --- | --- |
| sum the range each time | — | `O(r − l + 1)` | `O(nq)`; measured 18.1 s (`n = 10⁵`, `q = 10⁴`) |
| prefix sums | `O(n)` | `O(1)` | `O(n + q)`; measured 0.013 s |

**Prefix counts are prefix sums.** Counting how many items in `a[l..r]` satisfy a property (vowels, even numbers, words starting and ending with a vowel) is a prefix sum over 0/1 indicator values (listing 5). [Linear-Time Sorts](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md) already used exactly this: in stable counting sort, the prefix sums of the key counts are the starting positions of each key's block.

## Every subarray is a pair of prefixes

The subarray `a[i:j]` (items `i … j − 1`, for `0 ≤ i < j ≤ n`) has sum `P[j] − P[i]`. So the `n(n + 1)/2` non-empty subarrays correspond exactly to the pairs `i < j` of prefix positions, and **a condition on a subarray sum is a condition on two prefix values**. Scanning `j` from left to right, every earlier prefix `P[0], …, P[j − 1]` is a candidate `i`; a hash map summarising them answers "is there a good `i`?" in `O(1)`.

| question about subarrays | condition on the pair `i < j` | map over earlier prefixes |
| --- | --- | --- |
| how many sum to `k` | `P[i] = P[j] − k` | value → **count**, seeded `{0: 1}` ([Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)) |
| longest with sum `k` | the same, `j − i` largest | value → **first** index, seeded `{0: 0}` ([Hash Map Patterns](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md)) |
| shortest with sum ≡ `t` (mod `p`) | `P[i] ≡ P[j] − t` | remainder → **last** index (mastery challenge) |
| how many with sum divisible by `k` | `P[i] ≡ P[j]` (mod `k`) | remainder → **count** (listing 2) |
| a subarray of length ≥ 2 divisible by `k` | the same, with `j − i ≥ 2` | remainder → **first** index (practice problem 3) |

**Which index to keep** follows from what the answer optimises. For a fixed `j`, the longest subarray uses the smallest valid `i`, so keep the **first** index and never overwrite it. The shortest uses the largest valid `i`, so keep the **last** index and overwrite every time. Counting needs all of them, so keep a **count**.

**The link to sliding windows.** When every item is non-negative, `P` is non-decreasing, and for "sum ≤ `S`" the valid `i` for each `j` form a suffix of `0 … j` whose left end only moves right as `j` grows: that is exactly why the window of [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md) works, and a window is two pointers moving along a monotone `P`. With negative items `P` goes up and down, which is why the window failed on `[1, −1, 5]`. Equality conditions then use a hash map (above); "sum ≥ target, shortest" needs a monotonic deque over `P`, which [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) builds.

## Divisible by k: remainders of prefix sums

`a[i:j]` has a sum divisible by `k` when `k` divides `P[j] − P[i]`, which holds **exactly when `P[i]` and `P[j]` leave the same remainder** mod `k`. So group prefixes by remainder: every pair inside a group is one subarray. Scanning, add the number of earlier prefixes with the current remainder (listing 2), or, equivalently, add `c(c − 1)/2` for each group of size `c` at the end.

> **Why equal remainders mean a divisible difference**
>
> Write `P[i] = q₁k + ρ₁` and `P[j] = q₂k + ρ₂` with `0 ≤ ρ₁, ρ₂ < k`. Then `P[j] − P[i] = (q₂ − q₁)k + (ρ₂ − ρ₁)`, where `−k < ρ₂ − ρ₁ < k`. This is a multiple of `k` iff `ρ₂ − ρ₁` is, and the only multiple of `k` strictly between `−k` and `k` is 0, so iff `ρ₁ = ρ₂`. ∎

> **Negative prefix sums in other languages**
>
> The proof needs remainders in `0 … k − 1`. Python's `%` (with `k > 0`) always returns that: `-1 % 5 == 4`. In Java, C, C++, C# , JavaScript and Go, `%` keeps the sign of the dividend: `-1 % 5` is `-1`. Then the prefix sums `−1` and `4`, whose difference 5 is divisible by 5, land in different groups (`-1` and `4`) and the subarray is missed. Normalise with `((x % k) + k) % k` in those languages. In Python, nothing needs fixing.

Keeping only the remainder, `r = (r + x) % k`, instead of the full prefix sum gives the same groups (the remainder of a sum depends only on the remainders of its parts) and keeps the numbers small, which matters in languages with fixed-width integers.

## Prefix sums in two dimensions

For an `R × C` grid `g`, let `S[r][c]` be the sum of the top-left block of `r` rows and `c` columns, `g[0..r − 1][0..c − 1]`. `S` has `(R + 1) × (C + 1)` entries, with a row and a column of zeros for the empty blocks, the same role as `P[0] = 0`.

```text
S[r + 1][c + 1] = g[r][c] + S[r][c + 1] + S[r + 1][c] − S[r][c]
```

Build: the block above plus the block to the left counts their overlap twice, so subtract it once.

```text
sum(g[r1..r2][c1..c2]) = S[r2 + 1][c2 + 1] − S[r1][c2 + 1] − S[r2 + 1][c1] + S[r1][c1]
```

Query: the big block, minus the strip above the rectangle, minus the strip to its left, plus the top-left corner that was removed twice.

```text
3 0 1 4
5 6 3 2
1 2 0 1
highlighted (row, column): (1, 1) (1, 2) (2, 1) (2, 2)
```

Grid `[[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1]]`, query rows 1–2, columns 1–2 (highlighted): `6 + 3 + 2 + 0 = 11`.

```text
0 0 0 0 0
0 3 3 4 8
0 8 14 18 24
0 9 17 21 28
highlighted (row, column): (3, 3) (1, 3) (3, 1) (1, 1)
```

Its prefix table `S` (one extra row and column of zeros). The query reads the four highlighted corners: `S[3][3] − S[1][3] − S[3][1] + S[1][1] = 21 − 4 − 9 + 3 = 11`.

> **Why the query formula is right (inclusion–exclusion)**
>
> Let `T` be the block of rows `0 … r2` and columns `0 … c2` (sum `S[r2 + 1][c2 + 1]`). Remove `U` = rows `0 … r1 − 1` of it (`S[r1][c2 + 1]`) and `L` = columns `0 … c1 − 1` of it (`S[r2 + 1][c1]`). What remains of `T` is exactly the rectangle. Every cell of `U ∩ L` (rows `< r1`, columns `< c1`, sum `S[r1][c1]`) was subtracted twice, so it is added back once. Each cell of `T` is now counted once if it is in the rectangle and zero times otherwise. The build formula is the same argument for a `1 × 1` rectangle. ∎

Build `O(RC)`, query `O(1)`. The same idea extends to any number of dimensions with `2^d` corner terms. Uses: image processing (box blur and "summed-area tables" in graphics, Viola–Jones face detection), counting points in rectangles on a fixed map, and grid problems in [Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md).

## Difference arrays: range updates in O(1)

The reverse problem: start with an array, apply `q` updates "add `v` to every item of `a[l..r]`", and read the result once at the end. Doing each update item by item is `O(n)` per update. A **difference array** stores how each item differs from the one before: `D[0] = a[0]` and `D[i] = a[i] − a[i − 1]`. Then `a` is the prefix sum of `D` (`a[i] = D[0] + … + D[i]`, telescoping), and a range update changes only **two** entries of `D`:

```python
D[l] += v          # from l on, every item is v higher than before
D[r + 1] -= v      # from r + 1 on, cancel it again (D has n + 1 slots)
```

> **Why two changes are enough**
>
> After the update, rebuild by prefix sums: `a′[i] = D′[0] + … + D′[i]`. For `i < l` neither changed entry is included: `a′[i] = a[i]`. For `l ≤ i ≤ r` the sum includes `D[l] + v` but not `D[r + 1] − v`: `a′[i] = a[i] + v`. For `i > r` it includes both: `a′[i] = a[i] + v − v = a[i]`. That is exactly "add `v` to `a[l..r]`". Updates add up independently, so any number of them can be recorded before one rebuild. ∎

Measured in CPython. The difference array does two additions per update and one pass at the end.

| `10⁴` random range updates, `n = 10⁵` | time |
| --- | --- |
| item by item, `O(nq)` | 67 s |
| difference array, `O(n + q)` | 0.009 s |

**Sweep lines are difference arrays.** "Passengers board at stop `s` and leave at stop `e`" is `+k` at `s` and `−k` at `e`; the prefix sum at each stop is the number on board (practice problem 4). Meeting rooms, flight bookings and "how many intervals cover each point" are the same idea, continued in [Intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md). When the coordinates are huge or sparse, sort the event points instead of allocating an array for every position.

**In 2D**, adding `v` to the rectangle `(r1, c1) … (r2, c2)` is four corner changes: `+v` at `(r1, c1)`, `−v` at `(r1, c2 + 1)` and `(r2 + 1, c1)`, `+v` at `(r2 + 1, c2 + 1)`; a 2D prefix sum rebuilds the grid (coding exercise 3). The proof is the 1D one applied to rows and then to columns.

## Which operations work, and the limits

The range formula subtracts one prefix from another, so it needs an operation that can be **undone**. It works for any associative operation with an inverse:

| operation | range formula | works? |
| --- | --- | --- |
| `+` | `P[r + 1] − P[l]` | yes |
| XOR (`^`) | `X[r + 1] ^ X[l]` (XOR is its own inverse) | yes ([Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md)) |
| `×` | `Q[r + 1] / Q[l]` | only if no item is 0; with zeros, use prefix **and** suffix products (practice problem 6) or count zeros separately |
| min, max | none: knowing `min(a[0..r])` and `min(a[0..l − 1])` says nothing about `min(a[l..r])` | no: use a [Sparse Table](https://sanoy24.github.io/dsa-academy-site/sparse-tables/index.md) (static) or a [Segment Tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) |
| gcd | none (no inverse) | no: sparse table or segment tree |

- **Updates between queries.** A prefix array is static. Changing one item changes `n − i` prefix sums, `O(n)` per update. When point updates and range queries interleave, a [Fenwick Tree](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md) does both in `O(log n)`; a [Segment Tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) also handles range updates with range queries.
- **Overflow.** Python integers never overflow. In Java or C++, prefix sums of `10⁵` values up to `10⁹` reach `10¹⁴` and need 64-bit integers; this is a common interview bug in those languages.
- **Floating point.** A difference of two large prefixes can lose a small range sum completely (counterexample below). For floats, sum the range directly when accuracy matters, or use `math.fsum`.

> **Prefix sums of floats lose small values**
>
> `a = [1e16, 1.0, 1.0]`. Doubles near `10¹⁶` are spaced 2 apart, so `10¹⁶ + 1` rounds back to `10¹⁶`: `P = [0.0, 1e16, 1e16, 1e16]`. The sum of `a[1..2]` should be 2.0, but `P[3] − P[1] = 0.0`. Integer prefix sums in Python are exact; float ones are only as accurate as the largest prefix allows.

## Maximum subarray as a prefix problem

*Advanced/Optional*

The largest sum of a non-empty subarray is the largest `P[j] − P[i]` over all pairs `i < j`. For a fixed `j`, the best `i` is the one with the **smallest** `P[i]` among `0 … j − 1`, so one pass that keeps the running minimum prefix solves it in `O(n)` time and `O(1)` space (listing 6).

This is **Kadane's algorithm** in disguise. Kadane keeps `cur` = the best sum of a subarray ending at the current item, with `cur = max(x, cur + x)`. In prefix terms, `cur` `= P[j] −` (the smallest `P[i]` with `i < j`), and "restart at `x`" happens exactly when the prefix just before `x` is a new minimum, strictly below every earlier one, so the best start for later subarrays is right there. Seeing it as a prefix problem explains the restart rule instead of asking you to memorise it, and it extends to variants: "maximum sum with length at least `L`" keeps the minimum of `P[0 … j − L]` instead. [1D Dynamic Programming](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md) revisits Kadane as a recurrence.

## See it

```text
array: [0, 3, 4, 8, 9, 14]
P[l] -> index 1
P[r + 1] -> index 4
highlighted indexes: 1, 4
```

Prefix sums of `[3, 1, 4, 1, 5]`. The sum of `a[1..3]` is `P[4] − P[1] = 9 − 3 = 6`: the readings at the two ends of the range.

```text
array: [0, 4, 4, 4, 2, 4, 0]
highlighted indexes: 1, 2, 3, 5
```

Remainders mod 5 of the prefix sums of `[4, 5, 0, −2, −3, 1]`. Equal remainders bracket subarrays divisible by 5: the four 4s give `4 · 3/2 = 6` subarrays and the two 0s give 1, so 7 in all.

```text
3 0 1 4
5 6 3 2
1 2 0 1
highlighted (row, column): (1, 1) (1, 2) (2, 1) (2, 2)
```

A rectangle query on a grid; the 2D prefix table answers it with four reads (section D).

```text
array: [-2, 2, 3, 2, -2, -3]
highlighted indexes: 0, 1, 2, 3, 4, 5
```

Difference array of length `n + 1 = 6` after the updates `(1, 3, +2)`, `(2, 4, +3)` and `(0, 2, −2)` on five zeros: `D = [−2, 2, 3, 2, −2, −3]`. Its running sums over the first five slots, `[−2, 0, 3, 5, 3]`, are the final array (listing 4 and worked example 4).

## The code

### Listing 1: Prefix sums and range sums

```python
def prefix_sums(a):
    """P[i] = a[0] + ... + a[i - 1]. P has len(a) + 1 entries and P[0] = 0."""
    P = [0] * (len(a) + 1)
    for i, x in enumerate(a):
        P[i + 1] = P[i] + x
    return P

def range_sum(P, l, r):
    """Sum of a[l..r], both ends included (0 <= l <= r < len(a))."""
    return P[r + 1] - P[l]

a = [3, 1, 4, 1, 5]
P = prefix_sums(a)
print(P)                    # [0, 3, 4, 8, 9, 14]
print(range_sum(P, 1, 3))   # 6
print(range_sum(P, 0, 4))   # 14
print(range_sum(P, 2, 2))   # 4
```

- Lines 3–5: One extra slot for the empty prefix. Each prefix is the previous one plus the next item: `O(n)` in total, and `O(n)` extra space.
- Lines 8–10: The formula from section D. No special case for `l = 0`, because `P[0] = 0`.

### Listing 2: Count subarrays with sum divisible by k

```python
def subarrays_div_by_k(a, k):
    """Number of non-empty subarrays whose sum is a multiple of k (k >= 1)."""
    seen = {0: 1}          # remainder -> number of earlier prefixes with it
    r = count = 0
    for x in a:
        r = (r + x) % k    # remainder of the current prefix, always in 0..k-1
        count += seen.get(r, 0)
        seen[r] = seen.get(r, 0) + 1
    return count

print(subarrays_div_by_k([4, 5, 0, -2, -3, 1], 5))   # 7
print(subarrays_div_by_k([5], 9))                     # 0
print(subarrays_div_by_k([-1, 2, 9], 2))              # 2
```

- Lines 3–4: The empty prefix has remainder 0; seeding it counts subarrays that start at index 0.
- Lines 6–8: Every earlier prefix with the same remainder pairs with this one to form a subarray divisible by `k` (section D's proof). Look up **before** inserting, so the prefix is not paired with itself (an empty subarray).

### Listing 3: Rectangle sums with a 2D prefix table

```python
class Prefix2D:
    def __init__(self, grid):
        R = len(grid)
        C = len(grid[0]) if R else 0
        S = [[0] * (C + 1) for _ in range(R + 1)]   # row 0 and column 0 stay 0
        for r in range(R):
            for c in range(C):
                S[r + 1][c + 1] = grid[r][c] + S[r][c + 1] + S[r + 1][c] - S[r][c]
        self.S = S

    def query(self, r1, c1, r2, c2):
        """Sum of grid[r1..r2][c1..c2], all four edges included."""
        S = self.S
        return S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]

grid = [[3, 0, 1, 4],
        [5, 6, 3, 2],
        [1, 2, 0, 1]]
ps = Prefix2D(grid)
print(ps.query(1, 1, 2, 2))   # 11
print(ps.query(0, 0, 2, 3))   # 28
print(ps.query(0, 3, 0, 3))   # 4
```

- Line 5: A new list per row: `[[0] * (C + 1)] * (R + 1)` would make every row the same object ([Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md)).
- Lines 6–8: Row by row, so the three entries on the right are already final when `S[r + 1][c + 1]` is computed. `O(RC)`.
- Lines 11–14: Inclusion–exclusion: big block, minus the strip above, minus the strip to the left, plus the corner removed twice.

### Listing 4: Many range additions with a difference array

```python
def apply_range_adds(a, updates):
    """Return a copy of a after each (l, r, v) adds v to a[l..r] inclusive."""
    n = len(a)
    D = [0] * (n + 1)                  # n + 1 slots, so r + 1 is always valid
    for i in range(n):
        D[i] = a[i] - (a[i - 1] if i else 0)
    for l, r, v in updates:
        D[l] += v
        D[r + 1] -= v
    out, running = [], 0
    for i in range(n):
        running += D[i]
        out.append(running)
    return out

print(apply_range_adds([0] * 5, [(1, 3, 2), (2, 4, 3), (0, 2, -2)]))   # [-2, 0, 3, 5, 3]
print(apply_range_adds([4, 4, 4], [(0, 0, 1), (2, 2, -4)]))           # [5, 4, 0]
```

- Lines 4–6: The difference array of the starting values. Starting from zeros, it is all zeros. The slot `D[n]` only ever absorbs the "stop" of updates that run to the end.
- Lines 7–9: Two `O(1)` changes per update (section D's proof).
- Lines 10–13: One running sum rebuilds every item: `O(n)`, once.

### Listing 5: Prefix counts: vowel words in ranges

```python
def vowel_strings(words, queries):
    """For each (l, r): how many of words[l..r] start and end with a vowel."""
    good = [w[0] in 'aeiou' and w[-1] in 'aeiou' for w in words]
    P = [0]
    for g in good:
        P.append(P[-1] + g)            # True counts as 1, False as 0
    return [P[r + 1] - P[l] for l, r in queries]

print(vowel_strings(['aba', 'bcb', 'ece', 'aa', 'e'], [(0, 2), (1, 4), (1, 1)]))   # [2, 3, 0]
```

- Lines 3–6: Turn the property into 0/1 values and take prefix sums: `P[i]` is how many of the first `i` words qualify.
- Line 7: Each query is the same range formula: `O(n + q)` in total instead of `O(nq)`.

### Listing 6: Maximum subarray from the minimum prefix [Advanced]

```python
def max_subarray(a):
    """Largest sum of a non-empty subarray (a is not empty)."""
    best = a[0]
    prefix = 0
    min_prefix = 0                 # smallest P[i] with i < j (P[0] = 0)
    for x in a:
        prefix += x                # prefix = P[j]
        best = max(best, prefix - min_prefix)
        min_prefix = min(min_prefix, prefix)
    return best

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))   # 6
print(max_subarray([-3, -1, -2]))                      # -1
```

- Lines 5–8: For the prefix `P[j]`, the best subarray ending at item `j − 1` subtracts the smallest earlier prefix. `min_prefix` is updated **after** use, so `i < j` and the subarray is non-empty.
- Line 3: Starting `best` from `a[0]` (a valid subarray), not from 0, keeps all-negative inputs right.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| build prefix sums | `O(n)` | `O(n)` | `O(n)` | `O(n)` | One addition per item; `n + 1` stored values. |
| range-sum query | – | – | `O(1)` | `O(1)` | Two reads and one subtraction, whatever the range length. |
| count / longest / shortest subarrays by a prefix condition | – | `O(n)` | `O(n)` expected | `O(n)` (`O(k)` for remainders mod `k`) | One map lookup and update per prefix, `O(1)` expected each. With remainders the map has at most `k` keys. |
| 2D build / rectangle query | – | – | `O(RC)` / `O(1)` | `O(RC)` | Four terms per cell to build; four reads per query. |
| `q` range updates + one read (difference array) | – | – | `O(n + q)` | `O(n)` | Two changes per update, one prefix pass at the end; against `O(nq)` item by item. |
| point update of a prefix array | – | – | `O(n)` | `O(1)` | Every later prefix changes. Use a Fenwick tree for `O(log n)` updates and queries. |

**Theory against practice.** The asymptotic gap is large and the measured one matches it: `10⁴` range sums on `n = 10⁵` took 18.1 s with slices and 0.013 s with prefix sums; `10⁴` range updates took 67 s item by item and 0.009 s with a difference array. The prefix array costs `O(n)` memory, about 8 bytes per entry in a list of small ints plus the int objects themselves; for one or two queries, just summing the range is simpler and cheaper.

## Worked examples

### Building P and answering queries

Build `P` for `a = [3, 1, 4, 1, 5]` and answer the sums of `a[1..3]`, `a[0..4]` and `a[2..2]`.

**Step 1.** `P[0] = 0`, then add each item: `0 + 3 = 3`, `3 + 1 = 4`, `4 + 4 = 8`, `8 + 1 = 9`, `9 + 5 = 14`. `P = [0, 3, 4, 8, 9, 14]`, six entries for five items.

```text
array: [0, 3, 4, 8, 9, 14]
```

**Step 2.** `a[1..3]`: `P[4] − P[1] = 9 − 3 = 6` (`1 + 4 + 1`).

```text
array: [0, 3, 4, 8, 9, 14]
l -> index 1
r + 1 -> index 4
highlighted indexes: 1, 4
```

**Step 3.** `a[0..4]`: `P[5] − P[0] = 14 − 0 = 14`, the whole array. No special case for `l = 0`.

**Step 4.** `a[2..2]`: `P[3] − P[2] = 8 − 4 = 4`, the single item `a[2]`.

**Takeaway:** The sum of `a[l..r]` is the reading after `r` minus the reading before `l`: `P[r + 1] − P[l]`.

### Subarrays divisible by 5

Run listing 2 on `[4, 5, 0, −2, −3, 1]` with `k = 5`.

**Step 1.** Prefix sums `0, 4, 9, 9, 7, 4, 5`; remainders mod 5: `0, 4, 4, 4, 2, 4, 0` (Python: `9 % 5 = 4`, `7 % 5 = 2`).

```text
array: [0, 4, 4, 4, 2, 4, 0]
```

**Step 2.** Scanning: remainder 4 (0 earlier) +0; 4 (1 earlier) +1 (`[5]`); 4 (2 earlier) +2 (`[5, 0]`, `[0]`); 2 (none) +0; 4 (3 earlier) +3 (`[5, 0, −2, −3]`, `[0, −2, −3]`, `[−2, −3]`); 0 (the seed) +1 (the whole array). Total **7**.

**Step 3.** Check by groups: four prefixes with remainder 4 give `4 · 3/2 = 6` pairs; two with remainder 0 give 1; one with remainder 2 gives 0. `6 + 1 = 7`.

**Step 4.** **Negative values did no harm**: the prefix 7 came from adding `−2`, and Python's `%` still gave 2. In Java, a negative prefix (say `−3`) would give `-3 % 5 == -3` and fall into a group of its own instead of the group of 2.

**Takeaway:** Equal remainders of two prefixes ⇔ the subarray between them is divisible by `k`; count pairs per remainder.

### A rectangle query, corner by corner

Build `S` for `[[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1]]` and find the sum of rows 1–2, columns 1–2.

**Step 1.** Build one entry: `S[2][2] = g[1][1] + S[1][2] + S[2][1] − S[1][1] = 6 + 3 + 8 − 3 = 14` (the block `[[3, 0], [5, 6]]`).

```text
0 0 0 0 0
0 3 3 4 8
0 8 14 18 24
0 9 17 21 28
highlighted (row, column): (2, 2)
```

**Step 2.** The full table, row by row: `[0, 0, 0, 0, 0]`, `[0, 3, 3, 4, 8]`, `[0, 8, 14, 18, 24]`, `[0, 9, 17, 21, 28]`.

```text
0 0 0 0 0
0 3 3 4 8
0 8 14 18 24
0 9 17 21 28
```

**Step 3.** Query `(1, 1) … (2, 2)`: `S[3][3] − S[1][3] − S[3][1] + S[1][1] = 21 − 4 − 9 + 3 = 11`.

```text
0 0 0 0 0
0 3 3 4 8
0 8 14 18 24
0 9 17 21 28
highlighted (row, column): (3, 3) (1, 3) (3, 1) (1, 1)
```

**Step 4.** Direct check: `6 + 3 + 2 + 0 = 11`. The strip above (row 0, columns 0–2: sum 4) and the strip to the left (rows 0–2, column 0: sum 9) both contain the corner `g[0][0] = 3`, which is why it is added back.

```text
3 0 1 4
5 6 3 2
1 2 0 1
highlighted (row, column): (1, 1) (1, 2) (2, 1) (2, 2)
```

**Takeaway:** Four corners of the prefix table, signs `+ − − +`, answer any rectangle.

### Three range updates with a difference array

Starting from five zeros, apply `(1, 3, +2)`, `(2, 4, +3)`, `(0, 2, −2)`, where `(l, r, v)` adds `v` to `a[l..r]`. Show `D` after each update and the final array.

**Step 1.** `(1, 3, +2)`: `D[1] += 2`, `D[4] −= 2`: `D = [0, 2, 0, 0, −2, 0]`.

```text
array: [0, 2, 0, 0, -2, 0]
highlighted indexes: 1, 4
```

**Step 2.** `(2, 4, +3)`: `D[2] += 3`, `D[5] −= 3` (the extra slot): `D = [0, 2, 3, 0, −2, −3]`.

```text
array: [0, 2, 3, 0, -2, -3]
highlighted indexes: 2, 5
```

**Step 3.** `(0, 2, −2)`: `D[0] −= 2`, `D[3] += 2`: `D = [−2, 2, 3, 2, −2, −3]`.

```text
array: [-2, 2, 3, 2, -2, -3]
highlighted indexes: 0, 3
```

**Step 4.** Running sums of `D[0..4]`: `−2, 0, 3, 5, 3`. Check index 2, covered by all three updates: `2 + 3 − 2 = 3` ✓. Index 4, covered only by the second: 3 ✓. Six `O(1)` changes and one pass, instead of `3 + 3 + 3 = 9` item updates; with long ranges the saving is a factor of the range length.

```text
array: [-2, 0, 3, 5, 3]
```

**Takeaway:** An update touches only where it starts and one past where it ends; one prefix pass applies them all.

## Mistakes and edge cases

### Mixing inclusive and half-open ranges

With `P[0] = 0`, the inclusive range `a[l..r]` is `P[r + 1] − P[l]` and the half-open range `a[l:r]` is `P[r] − P[l]`. Writing `P[r] − P[l]` for an inclusive range silently drops `a[r]`. Decide once which kind your function takes, write it in the docstring, and test a one-item range (`l = r`).

### Inclusive prefix array and l = 0

With `P′[i] = a[0] + … + a[i]` (`n` entries), the formula `P′[r] − P′[l − 1]` reads `P′[-1]` when `l = 0`, which in Python is the **last** entry, the total. The answer is wrong and nothing crashes. The extra leading 0 avoids the case entirely.

### Difference array one slot short

An update ending at `r = n − 1` writes `D[n]`. With only `n` slots that is an `IndexError`, and "fixing" it with `if r + 1 < n` is fine but easy to forget. Allocate `n + 1` slots and ignore the last one when rebuilding.

### "Prefix sums handle updates too"

A prefix array is built once. Changing `a[i]` changes `P[i + 1], …, P[n]`: `O(n)` per update, which is no better than summing ranges directly when updates and queries alternate. Use a [Fenwick Tree](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md) (`O(log n)` each). A difference array has the mirror limit: cheap updates, but reading one value needs a prefix pass.

### Negative numbers, zeros and remainders

- Negative items: prefix sums still work for equality and divisibility; only the sliding window breaks (section D).
- Remainders in languages other than Python: normalise `((x % k) + k) % k`.
- Zeros make prefix **products** useless for division (practice problem 6).
- Subarrays of length at least 2 (practice problem 3): store the **first** index of each remainder and require `j − i ≥ 2`; storing the latest index can hide a valid longer pair.
- Floats: large prefixes swallow small values (`[1e16, 1.0, 1.0]`).

### Reaching for a window when items can be negative

If the input may contain negative numbers, say so and switch to prefix sums: "the window needs monotone sums; with negatives I compare pairs of prefixes with a hash map". Interviewers often add negatives to a window question precisely to see whether you notice.

## Summary

- **Prefix sums:** `P[0] = 0`, `P[i + 1] = P[i] + a[i]` (`n + 1` entries). **Range sum** of `a[l..r]` `= P[r + 1] − P[l]`; half-open `a[l:r]` `= P[r] − P[l]`. `O(n)` build, `O(1)` query (18.1 s → 0.013 s for `10⁴` queries on `10⁵` items).
- **A subarray is a pair of prefixes** `i < j`: conditions on subarray sums become conditions on `P[i]` given `P[j]`. Store a **count** (how many), the **first** index (longest) or the **last** index (shortest), seeded with the empty prefix.
- **Divisible by `k`:** equal remainders of `P[i]` and `P[j]`. Python's `%` is non-negative; elsewhere use `((x % k) + k) % k`.
- **2D:** `S[r + 1][c + 1] = g[r][c] + S[r][c + 1] + S[r + 1][c] − S[r][c]`; rectangle `= S[r2+1][c2+1] − S[r1][c2+1] − S[r2+1][c1] + S[r1][c1]`.
- **Difference array:** `D[l] += v; D[r + 1] -= v` (`n + 1` slots), then one prefix pass: `O(n + q)` for `q` range updates (67 s → 0.009 s). 2D: four corners. Sweep lines are the same idea.
- **Limits:** needs an inverse (sum, XOR; not min, max, gcd; products only without zeros: use prefix × suffix). Static only: interleaved updates → Fenwick / segment tree. Floats lose small values; fixed-width integers overflow.
- **Max subarray** = the largest `P[j] − min(P[0..j − 1])`: Kadane in prefix form [Advanced].

### Templates

#### Prefix sums and range sum

```python
def prefix_sums(a):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    return P

def range_sum(P, l, r):       # a[l..r] inclusive
    return P[r + 1] - P[l]
```

#### Count subarrays by a prefix condition (here: divisible by k)

```python
def count_divisible(a, k):
    seen = {0: 1}             # count; use {0: 0} with first/last index for longest/shortest
    r = count = 0
    for x in a:
        r = (r + x) % k
        count += seen.get(r, 0)
        seen[r] = seen.get(r, 0) + 1
    return count
```

#### Difference array: many range adds, one read

```python
def range_adds(n, updates):
    D = [0] * (n + 1)
    for l, r, v in updates:
        D[l] += v
        D[r + 1] -= v
    out, s = [], 0
    for i in range(n):
        s += D[i]
        out.append(s)
    return out
```

#### 2D prefix table and rectangle query

```python
def build_2d(g):
    R, C = len(g), len(g[0])
    S = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            S[r + 1][c + 1] = g[r][c] + S[r][c + 1] + S[r + 1][c] - S[r][c]
    return S

def rect(S, r1, c1, r2, c2):
    return S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]
```

## Practice problems

### Range sum query (immutable)

- Level: beginner
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/prefix-sums/#pr-prefix-sums-range-sum-query

Design `NumArray(nums)` with a method `sum_range(left, right)` that returns the sum of `nums[left..right]`, both ends included. `nums` never changes, and there will be many queries.

#### Examples

```text
NumArray([-2, 0, 3, -5, 2, -1]); sum_range(0, 2), sum_range(2, 5), sum_range(0, 5)
=> 1, -1, -3
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- up to `10⁴` calls to `sum_range`
- `0 ≤ left ≤ right < n`

#### Hints

1. Summing the range each time is `O(n)` per query, up to `10⁸` operations in total.
2. Do `O(n)` work once in the constructor so that each query is `O(1)`.
3. Store `n + 1` prefix sums with `P[0] = 0`; the answer is `P[right + 1] − P[left]`.

#### Brute force

Keep the array and sum the slice on every query.

```python
class NumArray:
    def __init__(self, nums):
        self.nums = nums

    def sum_range(self, left, right):
        return sum(self.nums[left:right + 1])
```

Time: `O(n)` per query. Space: `O(1)` beyond the input (the slice is `O(n)` temporarily).

#### Optimized solution

Prefix sums in the constructor; two reads per query.

```python
class NumArray:
    def __init__(self, nums):
        self.P = [0]
        for x in nums:
            self.P.append(self.P[-1] + x)

    def sum_range(self, left, right):
        return self.P[right + 1] - self.P[left]
```

Time: `O(n)` to build, `O(1)` per query. Space: `O(n)`.

#### Why it works

After the constructor, `P[i]` is the sum of the first `i` items (induction: each appended value is the previous prefix plus the next item). By the range formula, `P[right + 1] − P[left]` cancels the first `left` items and leaves exactly `nums[left..right]`. The case `left = 0` reads `P[0] = 0`.

### Find the pivot index

- Level: easy
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/prefix-sums/#pr-prefix-sums-pivot-index

Return the leftmost index `i` such that the sum of the items strictly to its left equals the sum of the items strictly to its right (an empty side sums to 0), or `−1` if there is none.

#### Examples

```text
nums = [1, 7, 3, 6, 5, 6]
=> 3

nums = [1, 2, 3]
=> -1

nums = [2, 1, -1]
=> 0
```

- `1 + 7 + 3 = 11 = 5 + 6`.
- Left side empty (0); right side `1 − 1 = 0`.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `−1000 ≤ nums[i] ≤ 1000`

#### Hints

1. Recomputing both sides for every `i` is `O(n²)`.
2. If you know the total and the sum to the left of `i`, what is the sum to the right?
3. right `=` total `−` left `−` `nums[i]`. Keep `left` as a running prefix sum.

#### Brute force

For each index, sum both sides from scratch.

```python
def pivot_index(nums):
    for i in range(len(nums)):
        if sum(nums[:i]) == sum(nums[i + 1:]):
            return i
    return -1
```

Time: `O(n²)`. Space: `O(n)` for the slices.

#### Optimized solution

Running left sum; the right sum is the total minus the left minus the pivot.

```python
def pivot_index(nums):
    total = sum(nums)
    left = 0                          # sum of nums[0..i-1]
    for i, x in enumerate(nums):
        if left == total - left - x:  # right = total - left - x
            return i
        left += x
    return -1
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

At index `i`, `left` `= P[i]` (invariant: it is updated after the check). The items to the right sum to `P[n] − P[i + 1] = total − left − nums[i]`. So the test is exactly the definition, checked for `i = 0, 1, …` in order, which returns the leftmost pivot. Negative values need no care: no monotonicity is used.

### Continuous subarray sum (multiple of k, length ≥ 2)

- Level: medium
- Patterns: Prefix sums, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/prefix-sums/#pr-prefix-sums-continuous-subarray-sum

Given non-negative integers `nums` and `k ≥ 1`, return `True` if some subarray of **length at least 2** has a sum that is a multiple of `k` (0 counts as a multiple).

#### Examples

```text
nums = [23, 2, 4, 6, 7], k = 6
=> True

nums = [23, 2, 6, 4, 7], k = 13
=> False

nums = [5, 0, 0, 0], k = 3
=> True
```

- `[2, 4]` sums to 6.
- `[0, 0]` sums to 0.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ nums[i] ≤ 10⁹`
- `1 ≤ k ≤ 2³¹ − 1`

#### Hints

1. `nums[i:j]` is a multiple of `k` iff `P[i]` and `P[j]` have equal remainders mod `k`.
2. Length at least 2 means `j − i ≥ 2`.
3. For each remainder, which earlier index is the best one to remember: the first or the latest?

#### Brute force

Try every subarray of length ≥ 2 with prefix sums.

```python
def check_subarray_sum(nums, k):
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    n = len(nums)
    for i in range(n):
        for j in range(i + 2, n + 1):
            if (P[j] - P[i]) % k == 0:
                return True
    return False
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Map each remainder to the **first** prefix length where it appeared; look for a gap of at least 2.

```python
def check_subarray_sum(nums, k):
    first = {0: 0}               # remainder -> smallest prefix length with it
    r = 0
    for j, x in enumerate(nums, start=1):   # j = prefix length
        r = (r + x) % k
        if r in first:
            if j - first[r] >= 2:
                return True
        else:
            first[r] = j         # never overwrite: earlier is better
    return False
```

Time: `O(n)`. Space: `O(min(n, k))`.

#### Why it works

A valid subarray is a pair `i < j` of prefix lengths with equal remainders and `j − i ≥ 2` (section D). For a fixed `j`, if any earlier `i` with the same remainder satisfies `j − i ≥ 2`, then the **smallest** such `i` does too, since it gives the largest gap. Keeping the first index per remainder therefore loses nothing, and checking each `j` in turn finds a pair whenever one exists.

> **Why not overwrite with the latest index**
>
> `nums = [0, 0]`, `k = 1`: remainders of prefix lengths 0, 1, 2 are all 0. Overwriting stores 1 after the first item, and at `j = 2` the gap is `2 − 1 = 1`: rejected, though `[0, 0]` is valid. Keeping the first index (0) gives the gap 2.

### Car pooling

- Level: medium
- Patterns: Difference array, Intervals / sweep line
- On the page: https://sanoy24.github.io/dsa-academy-site/prefix-sums/#pr-prefix-sums-car-pooling

A car drives east and never turns back. `trips[i] = [passengers, start, end]`: that many passengers board at kilometre `start` and leave at kilometre `end` (they are no longer in the car at `end`). Return whether the car, with `capacity` seats, can take every trip.

#### Examples

```text
trips = [[2, 1, 5], [3, 3, 7]], capacity = 4
=> False

trips = [[2, 1, 5], [3, 3, 7]], capacity = 5
=> True

trips = [[2, 1, 5], [3, 5, 7]], capacity = 3
=> True
```

- Between 3 and 5 there are `2 + 3 = 5` passengers.
- The first group leaves at 5 as the second boards.

#### Constraints

- `1 ≤ len(trips) ≤ 1000`
- `0 ≤ start < end ≤ 1000`
- `1 ≤ capacity ≤ 10⁵`

#### Hints

1. Adding the passengers to every kilometre of every trip works but costs the total trip length.
2. A trip changes the load only where it starts and where it ends.
3. Difference array over kilometres: `+p` at `start`, `−p` at `end`. The running sum is the load; check it never exceeds `capacity`.

#### Brute force

Add each trip's passengers to every kilometre it covers.

```python
def car_pooling(trips, capacity):
    load = [0] * 1001
    for p, s, e in trips:
        for km in range(s, e):            # on board at s .. e - 1
            load[km] += p
    return max(load) <= capacity
```

Time: `O(Σ (end − start))`, up to `10⁶`. Space: `O(L)` for `L = 1001` kilometres.

#### Optimized solution

Difference array of boardings and departures, then one running sum.

```python
def car_pooling(trips, capacity):
    D = [0] * 1001
    for p, s, e in trips:
        D[s] += p                        # p board at s
        D[e] -= p                        # and are gone at e
    load = 0
    for change in D:
        load += change
        if load > capacity:
            return False
    return True
```

Time: `O(len(trips) + L)`. Space: `O(L)`.

#### Why it works

Each trip is "add `p` to the load at kilometres `start … end − 1`", a range update with `l = start` and `r + 1 = end`, so it becomes `+p` at `start` and `−p` at `end`. By the difference-array proof, the running sum at kilometre `x` is the total of `p` over trips with `start ≤ x < end`: the number on board. The car can take every trip iff this never exceeds the capacity. Because `end` is exclusive, a group leaving at 5 and one boarding at 5 cancel at the same index, as the third example requires.

With coordinates up to `10⁹` an array is too big: sort the `2m` events by position (departures before boardings at equal positions) and sweep them, `O(m log m)`. That is the [Intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md) sweep line.

### Number of submatrices that sum to a target

- Level: hard
- Patterns: Prefix sums, Hash map counting / lookup, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/prefix-sums/#pr-prefix-sums-submatrix-sum-target

Given an `R × C` integer matrix (values may be negative) and a `target`, return how many non-empty submatrices (contiguous rectangles of cells) sum to `target`.

#### Examples

```text
matrix = [[0, 1, 0], [1, 1, 1], [0, 1, 0]], target = 0
=> 4

matrix = [[1, -1], [-1, 1]], target = 0
=> 5
```

- The four single corner cells.
- Two `1 × 2`, two `2 × 1`, and the whole `2 × 2`.

#### Constraints

- `1 ≤ R, C ≤ 100`
- `−1000 ≤ matrix[i][j] ≤ 1000`

#### Hints

1. With a 2D prefix table each rectangle sum is `O(1)`, but there are `O(R²C²)` rectangles: `10⁸` here.
2. Fix the top and bottom rows. Each column then contributes one number: its sum between those rows. What 1D problem is left?
3. "Count subarrays with sum = target" on that row of column sums, with a prefix-count map ([Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)). Column sums between rows `top` and `bottom` can be extended by one row at a time.

#### Brute force

2D prefix table; try every rectangle.

```python
def num_submatrix_sum_target(matrix, target):
    R, C = len(matrix), len(matrix[0])
    S = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            S[r + 1][c + 1] = matrix[r][c] + S[r][c + 1] + S[r + 1][c] - S[r][c]
    count = 0
    for r1 in range(R):
        for r2 in range(r1, R):
            for c1 in range(C):
                for c2 in range(c1, C):
                    total = S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]
                    if total == target:
                        count += 1
    return count
```

Time: `O(R²C²)`. Space: `O(RC)`.

#### Optimized solution

For each pair of rows, compress columns into sums and count 1D subarrays with sum `target` using a prefix-count map.

```python
def num_submatrix_sum_target(matrix, target):
    R, C = len(matrix), len(matrix[0])
    count = 0
    for top in range(R):
        col = [0] * C                       # col[c] = sum of matrix[top..bottom][c]
        for bottom in range(top, R):
            for c in range(C):
                col[c] += matrix[bottom][c]
            seen = {0: 1}                   # prefix sum -> count (chapter 19)
            prefix = 0
            for x in col:
                prefix += x
                count += seen.get(prefix - target, 0)
                seen[prefix] = seen.get(prefix, 0) + 1
    return count
```

Time: `O(R²C)` expected. Space: `O(C)`.

#### Why it works

**Every rectangle is counted once.** A rectangle is fixed by its row range `top..bottom` and its column range `c1..c2`. For fixed rows, its sum is `col[c1] + … + col[c2]`, where `col[c]` is the column's sum between those rows, so rectangles with these rows that sum to `target` correspond one-to-one with subarrays of `col` that sum to `target`. The inner loop counts those exactly (the prefix-count argument of [Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): each earlier prefix equal to `prefix − target` is one subarray ending here).

**Cost.** `col` is updated in `O(C)` when `bottom` moves down one row, so each of the `R(R + 1)/2` row pairs costs `O(C)` expected: `O(R²C)`, about `5 × 10⁵` here instead of `2.5 × 10⁷` rectangles. Put the smaller dimension in the outer pair (transpose if `R > C`). Negative values are fine: nothing assumes monotone sums.

### Product of array except self

- Level: interview
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/prefix-sums/#pr-prefix-sums-product-except-self

Return `out` where `out[i]` is the product of every item of `nums` except `nums[i]`. Do not use division. Aim for `O(n)` time and `O(1)` extra space besides the output.

#### Examples

```text
nums = [1, 2, 3, 4]
=> [24, 12, 8, 6]

nums = [-1, 1, 0, -3, 3]
=> [0, 0, 9, 0, 0]
```

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `−30 ≤ nums[i] ≤ 30`

#### Hints

1. "Total product divided by `nums[i]`" fails as soon as an item is 0, and division is not allowed anyway.
2. `out[i]` = (product of everything left of `i`) × (product of everything right of `i`).
3. Fill `out` with left products in one pass, then multiply in right products in a backward pass with one running variable.

#### Brute force

For each index, multiply all other items.

```python
def product_except_self(nums):
    n = len(nums)
    out = []
    for i in range(n):
        p = 1
        for j in range(n):
            if j != i:
                p *= nums[j]
        out.append(p)
    return out
```

Time: `O(n²)`. Space: `O(1)` extra.

#### Optimized solution

Prefix products from the left into `out`, then suffix products from the right.

```python
def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):                 # out[i] = nums[0] * ... * nums[i-1]
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):     # times nums[i+1] * ... * nums[n-1]
        out[i] *= right
        right *= nums[i]
    return out
```

Time: `O(n)`. Space: `O(1)` extra (the output is not counted).

#### Why it works

After the first loop, `out[i]` is the prefix product of the first `i` items (with the empty product 1 for `i = 0`), by the same induction as prefix sums. In the second loop, just before index `i` is processed, `right` is the product of `nums[i + 1 … n − 1]` (empty product 1 at the start). Multiplying gives the product of all items except `nums[i]`. No division is used, so zeros need no special case: an index next to a zero gets 0 from whichever side contains it, and the zero's own index gets the product of the others.

> **Why the division trick fails**
>
> For `[−1, 1, 0, −3, 3]` the total product is 0, so `total // nums[i]` gives 0 everywhere and crashes at `i = 2` (division by zero), while the correct `out[2]` is 9. Handling zeros by counting them works, but it is three cases instead of none. Products are a prefix operation **without** a usable inverse here, which is why this problem uses prefix and suffix instead of a range formula.

Next chapter: [Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md)
