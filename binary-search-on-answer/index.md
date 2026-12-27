---
title: "Binary Search on the Answer"
description: "Turn optimization into a yes/no check and binary search the answer: ship packages, split arrays and maximize the minimum. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/
chapter: 42
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["binary-search"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Binary Search on the Answer

Searching a monotone yes/no space instead of an array.

Chapter 42 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise problems whose **answer is a number in a known range** and whose yes/no question "can it be done with value `v`?" is **monotone** in `v`: "minimum speed", "smallest capacity", "minimise the largest part", "maximise the smallest gap", "k-th smallest".
- Turn such a problem into `first_true(lo, hi, feasible)` from [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md), and choose `lo` and `hi` so that the range is guaranteed to contain the answer.
- Prove an answer search correct with **three obligations**: the predicate is monotone, the range contains the optimum, and the check is exact (often a greedy with its own proof).
- Handle both directions: **minimise** (first feasible value) and **maximise** (last feasible value, found as the first infeasible value minus one).
- Find the **k-th smallest** of a huge implicit collection by binary searching on a value with a **counting** predicate, and prove the result is a real element.
- State the cost `O(C · log S)` for a check of cost `C` over a range of size `S`, search real-valued answers with a fixed number of iterations [Advanced], and know when a direct method is better.

**Builds on:**

- [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md): You need the half-open template `first_true(lo, hi, pred)`: it returns the first index in `[lo, hi)` where a monotone predicate is `True`, or `hi` if there is none, and its invariant (`False` on `[L, lo)`, `True` on `[hi, H)`). You also saw that the "index" can be any integer, such as a candidate square root, and that real-valued bisection needs a fixed iteration count.

## Introduction

A shop sells a shelf in heights of 1 to 200 cm, and you want the **lowest** shelf your tallest vase fits on. You do not try every height in order. You try 100 cm: the vase fits, so anything taller fits too, and the answer is at most 100. You try 50: it does not fit, so nothing shorter fits either. Each try settles a whole half of the remaining heights, because "does it fit?" switches from *no* to *yes* exactly once as the height grows.

Many interview problems hide this structure. "What is the slowest eating speed that finishes in `h` hours?", "What is the smallest ship that delivers everything in `d` days?", "How far apart can three routers be placed?" None of them gives you a sorted array, but each has a range of candidate answers and a test that, once it says yes, keeps saying yes. **Binary search on the answer** searches that range with the `first_true` template from [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md). Measured in CPython on `10⁴` piles of up to `10⁴` bananas: trying speeds `1, 2, 3, …` needed **3,301 checks (4.8 s)**; binary search needed **13 checks (0.025 s)**. With piles up to `10⁹`, binary search still needs only **30 checks (0.066 s)**, while the linear scan would need hundreds of millions.

**Predict:** At speed `k` a pile of `p` bananas takes `⌈p / k⌉` hours. For piles `[3, 6, 7, 11]` and `h = 8` hours, what is the smallest integer speed that finishes in time?

**Answer:** 4. **4**: at speed 4 the piles take `1 + 2 + 2 + 3 = 8` hours; at speed 3 they take `1 + 2 + 3 + 4 = 10`. Any speed above 4 also finishes, which is exactly why binary search applies.

## From indices to answers: the feasibility predicate

In [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md), `first_true(lo, hi, pred)` found the first **index** where a monotone predicate became true. Nothing in the template needs an array: `mid` is just an integer, and `pred(mid)` can compute anything. Binary search on the answer applies it to the **candidate answers** of an optimisation problem.

1. **Name the answer** and its type: an integer speed, capacity, distance, day, or a real number.
2. **Write the feasibility predicate** `feasible(v)`: "can the task be done if the answer is allowed to be `v`?" It must be answerable directly, usually by one greedy pass.
3. **Check monotonicity**: if `v` is feasible, is every larger `v` feasible (for "minimise"), or every smaller one (for "maximise")?
4. **Pick bounds** `lo` (no smaller answer can work) and `hi` (a value known to work), and run `first_true`.

**Koko eats bananas** (listing 1). Piles `p₁, …, pₙ`; at speed `k` a pile takes `⌈pᵢ / k⌉` hours, and you have `h ≥ n` hours. The answer is the smallest `k` with `hours(k) = Σ ⌈pᵢ / k⌉ ≤ h`. Speeds below 1 make no sense, and at `k = max(p)` every pile takes one hour, so `hours ≤ n ≤ h`: the answer lies in `[1, max(p)]`.

```text
array: [27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]
k = 4 -> index 3
highlighted indexes: 3, 4, 5, 6, 7, 8, 9, 10
```

Hours needed at speeds `k = 1 … 11` (slot `i` is speed `i + 1`) for piles `[3, 6, 7, 11]`. The values never increase as `k` grows, so "hours ≤ 8" (highlighted) is false, false, false, then true from `k = 4` on.

**Why `hi` can be the known-feasible value.** With the half-open range `[1, max(p))`, `first_true` returns `max(p)` when no smaller speed works, and `max(p)` is feasible by the argument above. So the template never evaluates the predicate at `hi`; `hi` is the guaranteed fallback. The same trick works whenever you know one value that always works.

Each check is one `O(n)` pass. The linear scan is `O(n · answer)`; binary search is `O(n log max(p))`, about 30 passes for any 32-bit input.

| approach | checks | measured (`n = 10⁴`, piles ≤ `10⁴`, `h = 2n`) |
| --- | --- | --- |
| try `k = 1, 2, 3, …` | answer (3,301 here) | 4.8 s |
| binary search on `k` | `⌈log₂ max(p)⌉` (13 here) | 0.025 s |
| binary search, piles ≤ `10⁹` | 30 | 0.066 s |

## Why it is correct: three obligations

Chapter 28 proved that `first_true` returns the first `True` of a predicate that is `False … False, True … True` on the range. So an answer search is correct as soon as three things are shown. Say them out loud in an interview; together they are the proof.

> **Theorem (binary search on the answer)**
>
> Let `feasible` be defined on the integers `lo … hi`. Suppose (1) **monotone**: if `feasible(v)` and `v < w ≤ hi` then `feasible(w)`; (2) **bounds**: no `v < lo` is feasible, and `hi` is feasible; (3) **exact check**: `feasible(v)` is `True` exactly when value `v` can be achieved. Then `first_true(lo, hi, feasible)` returns the optimum `v* = min{v : v feasible}`.
>
> *Proof.* By (2), `v*` exists and `lo ≤ v* ≤ hi`. By (1), every `v` in `[lo, v*)` is infeasible (if one were feasible, `v*` would not be the minimum) and every `v` in `[v*, hi]` is feasible. So on `[lo, hi)` the predicate is `False` before `v*` and `True` from `v*` on, which is exactly the shape `first_true` needs; it returns `v*` if `v* < hi`, and `hi` `= v*` otherwise. By (3), what the code computes is the real feasibility. ∎

**Proving monotonicity** is usually one sentence: "a plan that works for `v` also works for any larger `v`, unchanged". For Koko, `⌈p / k⌉` never increases when `k` grows (eating faster cannot take more hours on any pile), so `hours(k)` is non-increasing and `hours(k) ≤ h` stays true. For shipping, a schedule that fits a ship of capacity `c` fits a ship of capacity `c + 1`.

> **A predicate that is not monotone**
>
> "The smallest `k` with `k mod 5 = 4`" over `[1, 20)`. The predicate is `True` at 4, 9, 14, 19 and `False` in between. `first_true(1, 20, …)` tries 10, 15 and 18 (all false, so `lo` moves past them) and then 19 (true), and returns **19**, although 4 is the answer. The template only finds *a* boundary between a false and a true; without monotonicity there are many boundaries and it can land on any of them. If you cannot argue monotonicity, you cannot binary search.

**The check must be exact in both directions.** A check that sometimes says "feasible" for an infeasible value breaks (3) and makes the search return something too small. A check that misses feasible values returns something too large. The greedy checks in the next section come with their own short proofs for this reason.

## Greedy feasibility checks: ship packages, split arrays

**Capacity to ship packages within `d` days** (listing 2). Packages with weights `w₁, …, wₙ` must ship in the given order; each day the ship carries a contiguous run of them, at most capacity `c` in total. Find the smallest `c` that ships everything in `d` days. The direct question "best capacity?" is hard; the yes/no question "can capacity `c` do it in `d` days?" is easy: load each day greedily until the next package would overflow, and count the days.

> **The greedy uses the fewest days for capacity c (stays ahead)**
>
> Assume `c ≥ max(w)`, so every package fits on some day. Let `g₁ < g₂ < …` be the indices of the last package of each greedy day, and `o₁ < o₂ < …` the same for any valid schedule. Claim: `gⱼ ≥ oⱼ` for every `j` (after `j` days, greedy has shipped at least as many packages). For `j = 1`: greedy takes the longest prefix that fits, and the other schedule's first day is a prefix that fits, so `g₁ ≥ o₁`. For `j > 1`: day `j` of the other schedule carries packages `oⱼ₋₁ + 1 … oⱼ`, which fit. Greedy's day `j` starts at `gⱼ₋₁ + 1 ≥ oⱼ₋₁ + 1`, so the packages `gⱼ₋₁ + 1 … oⱼ` are a sub-run of a run that fits, and fit too; greedy takes at least them, so `gⱼ ≥ oⱼ`. Hence when the other schedule finishes after `m` days, greedy has also finished: greedy uses at most `m` days. ∎

**Bounds.** `lo = max(w)`, because a smaller ship cannot carry the heaviest package at all; `hi = sum(w)`, which ships everything on day one. **Monotone:** the greedy day count never increases when `c` grows (any schedule for `c` is valid for `c + 1`, and greedy is optimal for each). Cost `O(n log(sum(w)))`.

> **The lower bound is part of the check**
>
> The greedy assumes every package fits. With `lo = 1`, a capacity below the heaviest package puts that package on a day of its own, over capacity, and the count can still come out small: for weights `[1, 10]` and `d = 2`, capacity 1 "needs" 2 days, so the search returns **1** instead of 10. Either start at `max(w)` or make the check return `False` when a package is too heavy.

**Split array largest sum** (interview problem) is the same problem in different words: split `nums` into `k` contiguous non-empty parts so that the largest part sum is as small as possible. "Minimise the maximum" is the signal. The dynamic-programming solution is `O(k n²)`; the answer search is `O(n log(sum))`.

## Maximise the minimum: searching for the last feasible value

**Magnetic force between balls** (listing 3): place `m` balls at `m` of the given distinct positions so that the **smallest** distance between two balls is as **large** as possible. Here `feasible(d)` = "`m` balls can be placed with every gap at least `d`", and it is monotone the other way: if gaps of at least `d` are possible, gaps of at least `d − 1` are too (the same placement works). So the predicate reads `True … True, False … False` as `d` grows, and the answer is the **last** `True`.

```text
last feasible d  =  first_true(lo, hi, lambda d: not feasible(d)) − 1
```

`not feasible` is `False … False, True … True`: the template finds the first infeasible `d`, and the answer is one less. The alternative is a mirrored loop with `mid = (lo + hi + 1) // 2` (coding exercise 2), which is easy to get wrong.

> **The greedy placement is exact**
>
> Sort the positions. Greedy places the first ball at the smallest position and each next ball at the first position at least `d` beyond the previous ball. Stays-ahead again: if any placement with gaps ≥ `d` puts its balls at `q₁ < q₂ < … < qₘ`, greedy's `j`-th ball `bⱼ` satisfies `bⱼ ≤ qⱼ`. True for `j = 1` (`b₁` is the smallest position). If `bⱼ₋₁ ≤ qⱼ₋₁`, then `qⱼ ≥ qⱼ₋₁ + d ≥ bⱼ₋₁ + d`, so `qⱼ` is a candidate for greedy's `j`-th ball and greedy chooses one at most `qⱼ`. So greedy places at least `m` balls whenever any placement does. ∎

**Which direction?** Ask what happens to feasibility when the candidate grows. Capacities, speeds and "largest part" bounds become easier as they grow (minimise: first `True`). Gaps, sizes of equal pieces and "smallest part" guarantees become harder as they grow (maximise: last `True`). Getting this wrong flips the predicate and returns an endpoint of the range.

## k-th smallest by counting

To find the `k`-th smallest element of a collection too large to sort, binary search on the **value** `v` with the predicate `count(≤ v) >= k`. Counting how many elements are at most `v` is monotone in `v` automatically (a larger `v` counts at least the same elements), so obligation (1) is free; the work is a fast `count`.

> **The answer is always an element**
>
> Let `v*` be the smallest integer with `count(≤ v*) ≥ k`. Then `count(≤ v* − 1) < k ≤ count(≤ v*)`, so the count increases at `v*`, which means at least one element **equals** `v*`. Fewer than `k` elements are below `v*` and at least `k` are at most `v*`, so in sorted order position `k` holds `v*`. The search never returns a value "between" elements, even though it tries such values along the way. ∎

- **Multiplication table** (listing 4): the `m × n` table `T[i][j] = i · j`. Row `i` contains `min(⌊v / i⌋, n)` entries `≤ v`, so `count` is `O(m)` and the search is `O(m log(mn))`. Measured: the median of a `3 × 10⁴ × 3 × 10⁴` table (`9 × 10⁸` entries, too many to build) took **0.15 s**.
- **Sorted matrix** (practice problem 4): rows and columns sorted; count by walking a staircase from the bottom-left corner in `O(n)`.
- **Pair distances** (practice problem 5): after sorting, the number of pairs with distance `≤ d` is a two-pointer count in `O(n)`.
- **The duplicate in `1 … n`** (listing 5). `n + 1` values from `1 … n` with one value repeated. Let `c(m)` be the number of items `≤ m`. If `m` is below the duplicate `x`, the items `≤ m` are distinct values from `1 … m`, so `c(m) ≤ m`. If `m ≥ x`, the items `> m` are distinct values from `m + 1 … n`, at most `n − m` of them, so `c(m) ≥ (n + 1) − (n − m) = m + 1`. So "`c(m) > m`" is false below `x` and true from `x` on: **the duplicate is `first_true`**. `O(n log n)` time and `O(1)` extra space without modifying the input; [Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md) gets `O(n)` with Floyd's cycle detection.

## Cost, bounds and when not to use it

If the range has `S = hi − lo` candidates and one check costs `C`, the search makes `⌈log₂(S + 1)⌉` checks or fewer: `O(C log S)`. With 64-bit answers that is at most 64 checks, and `10⁹` needs 30. The range barely matters; the check dominates. So spend your effort on making the check `O(n)`, not on squeezing the bounds.

| problem | answer range | check | total |
| --- | --- | --- | --- |
| Koko | `[1, max(p)]` | sum of ceilings, `O(n)` | `O(n log max(p))` |
| ship / split array | `[max(w), sum(w)]` | greedy days, `O(n)` | `O(n log sum(w))` |
| magnetic force | `[1, span]` | greedy placement, `O(n)` | `O(n log n + n log span)` (sort once) |
| k-th in multiplication table | `[1, mn]` | row counts, `O(m)` | `O(m log(mn))` |
| k-th pair distance | `[0, max − min]` | two pointers, `O(n)` | `O(n log n + n log W)` |
| real-valued answer | `[lo, hi]` real | any | `O(C · iterations)` |

**When not to use it.** If the answer has a formula, use the formula (a single pile at speed `⌈p / h⌉` needs no search). If the check costs as much as solving the problem directly, the search only adds a `log` factor. If feasibility is not monotone (the counterexample above), the method is simply wrong; problems with a "sweet spot" in the middle need ternary search on a unimodal function or a different idea. And if the answer must be one of a few given values, sorting those values and binary searching the sorted list (practice problem 3 brute force) is the same idea with fewer checks.

## Real-valued answers: a fixed number of iterations

*Advanced/Optional*

When the answer is a real number, there is no "next value", so the loop keeps an interval `[lo, hi]` with the invariant **`lo` is feasible and the optimum lies in `[lo, hi]`**, and halves it a fixed number of times. As chapter 28 showed, `while hi - lo > eps` can loop forever when `eps` is below the spacing of floats at that magnitude; 100 iterations shrink any double-precision interval to the spacing of adjacent floats.

**Maximum average subarray of length at least `k`** (listing 6). "Is there a subarray of length `≥ k` with average `≥ x`?" is monotone (a smaller `x` is easier), and it has an exact `O(n)` check: the average of a subarray is `≥ x` iff the sum of `(aᵢ − x)` over it is `≥ 0`. With prefix sums `P` of `aᵢ − x`, the best subarray ending at `j` with length `≥ k` is `P[j] − min(P[0 … j − k])`, the minimum-prefix idea from [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md). Direct methods for this problem are much harder; the answer search reduces it to a check you already know.

Floating-point checks can misjudge values extremely close to the optimum, so the result is accurate to roughly the rounding error of the sums, not exactly. Round when printing and compare with a tolerance in tests. When exact answers are needed (fractions), search over the finitely many candidate fractions or use exact arithmetic.

## See it

```text
array: [F, F, F, T, T, T, T, T, T, T, T]
first_true -> index 3
highlighted indexes: 3
```

Koko's predicate "hours ≤ 8" over speeds 1–11 (slot `i` is speed `i + 1`) for piles `[3, 6, 7, 11]`. One switch from F to T: the answer is the first T, speed 4.

```text
array: [1, 2, 3, 4, 7]
ball 1 -> index 0
ball 2 -> index 3
ball 3 -> index 4
highlighted indexes: 0, 3, 4
```

Magnetic force, positions `[1, 2, 3, 4, 7]`, `m = 3`. With `d = 3` greedy places balls at 1, 4 and 7 (highlighted): feasible. With `d = 4` it places 1 and 7 only, so the answer is 3, the **last** feasible `d`.

```text
1 2 3
2 4 6
3 6 9
highlighted (row, column): (0, 0) (0, 1) (0, 2) (1, 0) (2, 0)
```

The `3 × 3` multiplication table. Five entries are `≤ 3` (highlighted) and only three are `≤ 2`, so for `k = 5` the first `v` with `count(≤ v) ≥ 5` is `v = 3`, the 5th smallest entry.

```text
array: [1, 2, 4, 5]
x -> index 2
highlighted indexes: 2, 3
```

Counts `c(m)` of items `≤ m` in `[3, 1, 3, 4, 2]` for `m = 1 … 4`. The test `c(m) > m` first holds at `m = 3` (slot 2): 3 is the duplicate.

## The code

### Listing 1: The template on an answer range: Koko eating bananas

```python
def first_true(lo, hi, pred):
    """Smallest v in [lo, hi) with pred(v) True, or hi if there is none.
    pred must be monotone on [lo, hi): False ... False, True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def min_eating_speed(piles, h):
    """Smallest integer speed k that eats every pile within h hours (h >= len(piles))."""
    def hours(k):
        return sum((p + k - 1) // k for p in piles)   # ceil(p / k) for each pile
    # Speed max(piles) always works (one hour per pile), so it is the fallback hi.
    return first_true(1, max(piles), lambda k: hours(k) <= h)

print(min_eating_speed([3, 6, 7, 11], 8))          # 4
print(min_eating_speed([30, 11, 23, 4, 20], 5))    # 30
print(min_eating_speed([30, 11, 23, 4, 20], 6))    # 23
```

- Lines 1–10: The chapter 28 template, unchanged: half-open `[lo, hi)`, `hi = mid` on `True`, `lo = mid + 1` on `False`. It returns `hi` if no value in the range passes.
- Lines 14–15: The check. `(p + k - 1) // k` is the integer ceiling of `p / k` without floats. One `O(n)` pass per call.
- Lines 16–17: Range `[1, max(piles))` with `max(piles)` as the known-feasible fallback: the template never evaluates `hours(max(piles))`, and returns it if nothing smaller works (the second example).

### Listing 2: Greedy check: capacity to ship packages within d days

```python
def first_true(lo, hi, pred):
    """Smallest v in [lo, hi) with pred(v) True, or hi if there is none.
    pred must be monotone on [lo, hi): False ... False, True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def days_needed(weights, cap):
    """Fewest days to ship weights in order with capacity cap (cap >= max(weights))."""
    days, load = 1, 0
    for w in weights:
        if load + w > cap:       # w does not fit today: start a new day
            days += 1
            load = 0
        load += w
    return days

def ship_within_days(weights, days):
    lo = max(weights)            # a smaller ship cannot carry the heaviest package
    hi = sum(weights)            # everything in one day: always feasible
    return first_true(lo, hi, lambda c: days_needed(weights, c) <= days)

print(ship_within_days([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))   # 15
print(ship_within_days([3, 2, 2, 4, 1, 4], 3))                # 6
print(ship_within_days([1, 2, 3, 1, 1], 4))                   # 3
```

- Lines 12–20: Greedy: keep loading today until the next package would overflow. Section D proves this uses the fewest possible days for this capacity, so the check is exact.
- Lines 23–24: The bounds are part of correctness, not just speed: below `max(weights)` the greedy would put an over-heavy package on its own day and report a wrong (too small) count.
- Line 25: Monotone: a bigger ship never needs more days. Cost: `O(n)` per check, `O(n log(sum))` in total.

### Listing 3: Maximise the minimum: magnetic force between balls

```python
def first_true(lo, hi, pred):
    """Smallest v in [lo, hi) with pred(v) True, or hi if there is none.
    pred must be monotone on [lo, hi): False ... False, True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def can_place(pos, m, d):
    """Greedy: can m balls go on the sorted positions pos with every gap >= d?"""
    count, last = 1, pos[0]          # first ball at the smallest position
    for p in pos[1:]:
        if p - last >= d:
            count += 1
            last = p
    return count >= m

def max_min_distance(position, m):
    """Largest possible smallest gap for m >= 2 balls on distinct positions."""
    pos = sorted(position)
    # can_place is True ... True, False ... False as d grows: find the first False.
    first_bad = first_true(1, pos[-1] - pos[0] + 1, lambda d: not can_place(pos, m, d))
    return first_bad - 1

print(max_min_distance([1, 2, 3, 4, 7], 3))                    # 3
print(max_min_distance([5, 4, 3, 2, 1, 1000000000], 2))        # 999999999
print(max_min_distance([1, 2, 8, 4, 9], 3))                    # 3
```

- Lines 12–19: Greedy placement: always the first position far enough from the previous ball. Section D proves it places as many balls as any placement can.
- Line 23: Sort once, `O(n log n)`; every check reuses the sorted list.
- Lines 24–26: Feasibility is decreasing in `d`, so search for the first **infeasible** gap and subtract one. The range ends at `span + 1`, where 2 balls already cannot fit; if every `d ≤ span` works (`m = 2`), the template returns `span + 1` and the answer is the span.

### Listing 4: k-th smallest by counting: the multiplication table

```python
def first_true(lo, hi, pred):
    """Smallest v in [lo, hi) with pred(v) True, or hi if there is none.
    pred must be monotone on [lo, hi): False ... False, True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def kth_in_table(m, n, k):
    """k-th smallest entry of the m x n table T[i][j] = i * j (1-based rows and columns)."""
    def count_at_most(v):
        return sum(min(v // i, n) for i in range(1, m + 1))   # row i: i, 2i, ..., ni
    # count_at_most(m * n) = m * n >= k, so m * n is a safe fallback.
    return first_true(1, m * n, lambda v: count_at_most(v) >= k)

print(kth_in_table(3, 3, 5))                     # 3
print(kth_in_table(2, 3, 6))                     # 6
print(kth_in_table(30000, 30000, 450000000))     # 168028638
```

- Lines 14–15: Row `i` holds `i, 2i, …, ni`; the ones `≤ v` are the first `min(⌊v / i⌋, n)`. So counting is `O(m)` and never builds the table.
- Lines 16–17: Counting is monotone in `v` for free. The proof in section D shows the first `v` with `count ≥ k` is an actual entry. The last line is the median of `9 × 10⁸` entries in about 0.15 s.

### Listing 5: The duplicate in 1..n by counting

```python
def first_true(lo, hi, pred):
    """Smallest v in [lo, hi) with pred(v) True, or hi if there is none.
    pred must be monotone on [lo, hi): False ... False, True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def find_duplicate(nums):
    """nums holds n + 1 values from 1..n with exactly one value repeated (possibly many times).
    O(n log n) time, O(1) extra space, nums is not modified."""
    n = len(nums) - 1
    def too_many(m):                 # more than m items are <= m
        return sum(1 for x in nums if x <= m) > m
    return first_true(1, n, too_many)

print(find_duplicate([1, 3, 4, 2, 2]))   # 2
print(find_duplicate([3, 1, 3, 4, 2]))   # 3
print(find_duplicate([2, 2, 2, 2, 2]))   # 2
```

- Lines 16–17: `too_many(m)` is false below the duplicate and true from it on (the pigeonhole argument in section D), so the duplicate is the first `True`.
- Line 18: If nothing in `[1, n)` passes, the duplicate is `n`, which is exactly the fallback `hi`.

### Listing 6: Real-valued answer: maximum average of length at least k [Advanced]

```python
def max_average_at_least_k(nums, k):
    """Largest average of a contiguous subarray of length >= k (to about 1e-9)."""
    def some_average_at_least(x):
        # average >= x  <=>  sum of (a - x) >= 0. Best such sum with length >= k:
        # P[j] - min(P[0..j-k]) over prefix sums P of (a - x).
        P = [0.0]
        for a in nums:
            P.append(P[-1] + a - x)
        min_left = float('inf')
        for j in range(k, len(nums) + 1):
            min_left = min(min_left, P[j - k])
            if P[j] - min_left >= 0:
                return True
        return False

    lo, hi = min(nums), max(nums)    # invariant: lo is feasible, the answer is in [lo, hi]
    for _ in range(100):             # fixed count, never "while hi - lo > eps"
        mid = (lo + hi) / 2
        if some_average_at_least(mid):
            lo = mid
        else:
            hi = mid
    return lo

print(round(max_average_at_least_k([1, 12, -5, -6, 50, 3], 4), 5))   # 12.75
print(round(max_average_at_least_k([5], 1), 5))                      # 5.0
print(round(max_average_at_least_k([0, 4, 0, 3, 2], 1), 5))          # 4.0
```

- Lines 3–14: The exact `O(n)` check: subtract `x` from every item, then ask whether some window of length `≥ k` has a non-negative sum, using the running minimum of prefixes that end at least `k` earlier.
- Line 16: Every subarray's average is at least `min(nums)`, so `lo` is feasible; no average exceeds `max(nums)`.
- Lines 17–22: A fixed 100 halvings. A feasible `mid` raises `lo`, an infeasible one lowers `hi`, and the invariant holds throughout.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| answer search, range of size `S`, check cost `C` | `O(C log S)` | `O(C log S)` | `O(C log S)` | the check's space | The template halves the range every step, `⌈log₂(S + 1)⌉` checks at most; its own bookkeeping is `O(1)`. |
| Koko eating bananas | – | – | `O(n log max(p))` | `O(1)` | `O(n)` sum of ceilings per check; about 30 checks for values up to `10⁹`. |
| ship within `d` days / split array | – | – | `O(n log sum(w))` | `O(1)` | One greedy pass per check over the range `[max(w), sum(w)]`. |
| maximise the minimum gap | – | – | `O(n log n + n log span)` | `O(n)` for the sorted copy | Sort once, then one greedy pass per check. |
| k-th smallest by counting | – | – | `O(C · log(value range))` for a count costing `C` | depends on the count | Multiplication table: `O(m)` count; sorted matrix: `O(n)` staircase; pair distances: `O(n)` two pointers after an `O(n log n)` sort. |
| duplicate in `1 … n` by counting | – | – | `O(n log n)` | `O(1)` | `⌈log₂ n⌉` counting passes of `O(n)`, nothing stored. Floyd's method is `O(n)`; a set is `O(n)` time and space. |
| real-valued answer | – | – | `O(C · iterations)` | the check's space | A fixed number of halvings (100 here), each one check. |

**Theory against practice.** The logarithm is tiny in practice: 13 checks for answers up to `10⁴`, 30 up to `10⁹`, 64 up to `10¹⁹`. So the total is "a few dozen passes of the check". Measured on `10⁴` piles: 0.025 s versus 4.8 s for the linear scan over speeds. The check usually allocates nothing, so the space is `O(1)` beyond the input, except where the check needs a sorted copy or prefix sums.

## Worked examples

### Koko, step by step

Run listing 1 on piles `[3, 6, 7, 11]`, `h = 8`. Range `[1, 11)`, fallback 11.

**Step 1.** `lo = 1`, `hi = 11`, `mid = 6`: hours `1 + 1 + 2 + 2 = 6 ≤ 8`, feasible. The answer is at most 6: `hi = 6`.

```text
array: [27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]
lo -> index 0
mid -> index 5
hi -> index 10
highlighted indexes: 5
```

**Step 2.** `mid = (1 + 6) // 2 = 3`: hours `1 + 2 + 3 + 4 = 10 > 8`, infeasible, and so is every slower speed: `lo = 4`.

```text
array: [27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]
lo -> index 0
mid -> index 2
hi -> index 5
highlighted indexes: 2
```

**Step 3.** `mid = (4 + 6) // 2 = 5`: hours `1 + 2 + 2 + 3 = 8`, feasible: `hi = 5`.

```text
array: [27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]
lo -> index 3
mid -> index 4
hi -> index 5
highlighted indexes: 4
```

**Step 4.** `mid = (4 + 5) // 2 = 4`: hours `1 + 2 + 2 + 3 = 8`, feasible: `hi = 4`. Now `lo == hi == 4`: return **4**. Four checks instead of trying 1, 2, 3, 4 in order; for answers near `10⁹` it would be 30 checks instead of `10⁹`.

```text
array: [27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]
lo = hi -> index 3
highlighted indexes: 3
```

**Takeaway:** The template is unchanged from chapter 28; only the predicate is new. Every check discards a whole half of the remaining speeds because feasibility is monotone.

### Ship packages: the greedy check and the search

Weights `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]`, `d = 5` days. Range `[10, 55)`.

**Step 1.** `mid = 32`: greedy days `[1..7]` (28), `[8, 9, 10]` (27): 2 days ≤ 5, `hi = 32`. `mid = 21`: `[1..6]` (21), `[7, 8]`, `[9, 10]`: 3 days, `hi = 21`.

**Step 2.** `mid = 15`: `[1..5]` (15), `[6, 7]` (13), `[8]`, `[9]`, `[10]`: 5 days, `hi = 15`. `mid = 12`: `[1..4]` (10), `[5, 6]`, `[7]`, `[8]`, `[9]`, `[10]`: 6 days, `lo = 13`.

```text
array: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
day 1 -> index 0
day 2 -> index 5
highlighted indexes: 0, 1, 2, 3, 4
```

**Step 3.** `mid = 14`: `[1..4]` (10, adding 5 would make 15), `[5, 6]` (11), `[7]` (7, adding 8 makes 15), `[8]`, `[9]`, `[10]`: 6 days, `lo = 15`. Now `lo == hi`: answer **15**.

**Step 4.** Why 14 fails although the total weight is `55 ≤ 5 · 14 = 70`: packages must stay in order and cannot be split, so averages do not decide feasibility. The greedy check accounts for that exactly.

**Takeaway:** Write the check first, test it on two capacities by hand, then wrap it in the template. The search is the easy part.

### Maximise the minimum gap

Positions `[1, 2, 3, 4, 7]`, `m = 3` balls. Listing 3 searches for the first infeasible `d` in `[1, 7)`.

**Step 1.** `mid = 4`: greedy puts balls at 1, then the first position ≥ 5, which is 7: only 2 balls. Infeasible, so `not can_place` is `True`: `hi = 4`.

```text
array: [1, 2, 3, 4, 7]
highlighted indexes: 0, 4
```

**Step 2.** `mid = 2`: balls at 1, 3, 7: feasible, `not can_place` is `False`: `lo = 3`.

```text
array: [1, 2, 3, 4, 7]
highlighted indexes: 0, 2, 4
```

**Step 3.** `mid = 3`: balls at 1, 4, 7: feasible: `lo = 4`. Now `lo == hi == 4`: the first infeasible gap is 4.

```text
array: [1, 2, 3, 4, 7]
highlighted indexes: 0, 3, 4
```

**Step 4.** Answer `4 − 1 = ` **3**. Returning `first_bad` itself (4) is the classic off-by-one: it is the smallest gap that does **not** work.

**Takeaway:** For "maximise", feasibility decreases as the candidate grows: search for the first failure and step back one.

### The duplicate by counting

Run listing 5 on `[3, 1, 3, 4, 2]` (`n = 4`), and explain why the predicate is monotone even though the array is not sorted.

**Step 1.** Counts of items `≤ m`: `c(1) = 1`, `c(2) = 2`, `c(3) = 4`, `c(4) = 5`. The test `c(m) > m`: F, F, T, T.

```text
array: [1, 2, 4, 5]
highlighted indexes: 2, 3
```

**Step 2.** Search `[1, 4)`: `mid = 2`, `c(2) = 2`, not `> 2`: `lo = 3`. `mid = 3`, `c(3) = 4 > 3`: `hi = 3`. Return **3**.

**Step 3.** Monotone by pigeonhole: below the duplicate `x`, the items `≤ m` are distinct values from `1 … m`, so at most `m` of them. From `x` on, the items `> m` are distinct values from `m + 1 … n`, at most `n − m`, so at least `m + 1` items are `≤ m`.

**Step 4.** Same answer, different trade-offs: a set finds it in `O(n)` with `O(n)` memory; sorting a copy uses `O(n)` memory; this search uses `O(1)` memory and leaves the input untouched, at `O(n log n)`; Floyd's cycle method ([Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md)) gets both `O(n)` time and `O(1)` space.

**Takeaway:** The array need not be sorted: monotonicity lives in the predicate over values, not in the input.

## Mistakes and edge cases

### Binary searching a predicate that is not monotone

The template finds *a* place where false turns into true. If the predicate can turn back to false, the answer it returns is arbitrary (section D: 19 instead of 4). Before writing the loop, write the sentence "if `v` works then `v + 1` works because …". If you cannot finish the sentence, stop.

### A lower bound that the check silently relies on

Greedy checks often assume something about the candidate, such as "every package fits". Starting the ship search at `lo = 1` returns 1 for `[1, 10]` in 2 days. Either derive `lo` from the assumption (`max(weights)`), or make the check reject candidates that break it.

### Off by one in "maximise" problems

Searching for the first infeasible value and returning it, instead of it minus one, gives an answer that does not work. Mirrored loops (`lo = mid`, `hi = mid - 1`) need `mid = (lo + hi + 1) // 2`; with the usual floor, `lo = mid` never moves when `hi = lo + 1` and the loop never ends. Reusing `first_true` on `not feasible` avoids both.

### No feasible answer, or a range of one

- Bouquets (practice problem 3): if `m · k > n` no day works; return `−1` before searching instead of trusting the fallback.
- If `lo == hi`, the template returns `lo` without a single check, so `hi` must really be feasible.
- Negative ranges: Python's `//` floors, so `(lo + hi) // 2` stays inside `[lo, hi)` even for negative values (practice problem 4).

### "Binary search needs a sorted array"

It needs a monotone predicate over an ordered range. Koko's piles, the shipping weights and the duplicate array are all unsorted. Some checks sort a copy (magnetic force, pair distances), but that is part of the check, not a requirement of the search.

### Floating-point answers

Use a fixed number of iterations (100 is plenty for doubles) and round only at the end. Comparing `hi - lo > 1e-9` can loop forever for large magnitudes, and an `eps` that is too large returns an answer that fails the required precision.

### Writing the loop before the check

Interviewers grade the reasoning. Say: "the answer is a capacity between `max(w)` and `sum(w)`; feasibility is monotone because a bigger ship can follow the same schedule; the greedy check is exact by a stays-ahead argument; so binary search gives `O(n log sum)`." Then code the check, test it on two values, and only then add the six-line template.

## Summary

- **Recipe:** name the answer, write `feasible(v)`, prove it **monotone**, choose `lo` (nothing smaller works) and `hi` (known to work), run `first_true(lo, hi, feasible)`.
- **Proof = three obligations:** monotone predicate, bounds that contain the optimum, and an exact check (often greedy with a stays-ahead proof). Non-monotone predicates give arbitrary answers (19 instead of 4).
- **Minimise** (speeds, capacities, largest part): first `True`. **Maximise** (gaps, equal shares, smallest part): first `False` minus one, or a last-true loop with `mid = (lo + hi + 1) // 2`.
- **Bounds protect the check:** shipping must start at `max(w)`; the half-open `hi` can be the known-feasible fallback that is never evaluated.
- **k-th smallest by counting:** first `v` with `count(≤ v) ≥ k`; it is always an element. Multiplication table, sorted matrix (staircase), pair distances (two pointers), duplicate in `1 … n` (`c(m) > m`, pigeonhole).
- **Cost `O(C log S)`:** about 30 checks for `10⁹`, 64 for 64-bit; the check dominates (measured 13 checks / 0.025 s vs 3,301 / 4.8 s for the linear scan).
- **Real-valued answers** [Advanced]: keep "lo feasible, optimum in [lo, hi]", run a fixed 100 iterations, round at the end.

### Templates

#### Minimise: first feasible value

```python
def first_true(lo, hi, pred):       # hi = a value known to be feasible
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

answer = first_true(lo, hi, feasible)
```

#### Maximise: last feasible value

```python
# feasible is True ... True, False ... False on [lo, hi)
first_bad = first_true(lo, hi, lambda v: not feasible(v))
answer = first_bad - 1
```

#### Greedy part count (ship / split)

```python
def parts_needed(a, cap):             # assumes cap >= max(a)
    parts, current = 1, 0
    for x in a:
        if current + x > cap:
            parts += 1
            current = 0
        current += x
    return parts
```

#### k-th smallest by counting

```python
answer = first_true(min_value, max_value, lambda v: count_at_most(v) >= k)
```

#### Real-valued answer

```python
lo, hi = low_feasible, high_bound
for _ in range(100):
    mid = (lo + hi) / 2
    if feasible(mid):
        lo = mid
    else:
        hi = mid
answer = lo
```

## Practice problems

### Smallest divisor under a threshold

- Level: beginner
- Patterns: Binary search on answer
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/#pr-binary-search-on-answer-smallest-divisor

Given positive integers `nums` and `threshold` (with `threshold >= len(nums)`), find the smallest positive integer `d` such that `Σ ⌈nums[i] / d⌉ ≤ threshold`.

#### Examples

```text
nums = [1, 2, 5, 9], threshold = 6
=> 5

nums = [44, 22, 33, 11, 1], threshold = 5
=> 44
```

- With `d = 5`: `1 + 1 + 1 + 2 = 5 ≤ 6`; with `d = 4`: `1 + 1 + 2 + 3 = 7`.

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `1 ≤ nums[i] ≤ 10⁶`
- `n ≤ threshold ≤ 10⁶`

#### Hints

1. Does a larger divisor ever make the sum larger?
2. With `d = max(nums)` every term is 1, so the sum is `n ≤ threshold`.
3. Binary search `d` in `[1, max(nums))` with `max(nums)` as the fallback.

#### Brute force

Try `d = 1, 2, 3, …` until the sum fits.

```python
def smallest_divisor(nums, threshold):
    d = 1
    while sum((x + d - 1) // d for x in nums) > threshold:
        d += 1
    return d
```

Time: `O(n · answer)`, up to `O(n · max(nums))`. Space: `O(1)`.

#### Optimized solution

The sum of ceilings is non-increasing in `d`: binary search the first `d` that fits.

```python
def smallest_divisor(nums, threshold):
    def fits(d):
        return sum((x + d - 1) // d for x in nums) <= threshold
    lo, hi = 1, max(nums)            # max(nums) always fits
    while lo < hi:
        mid = (lo + hi) // 2
        if fits(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Time: `O(n log max(nums))`. Space: `O(1)`.

#### Why it works

**Monotone:** for each `x`, `⌈x / d⌉` is non-increasing in `d`, so the sum is too, and "sum ≤ threshold" stays true once true. **Bounds:** `d ≥ 1` by definition; `d = max(nums)` gives the sum `n ≤ threshold`. **Exact:** `fits` computes the sum itself. By the theorem in section D, the loop returns the smallest fitting `d`.

### Minimum time to complete trips

- Level: easy
- Patterns: Binary search on answer
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/#pr-binary-search-on-answer-trips

Bus `i` takes `time[i]` minutes per trip and starts a new trip as soon as one ends; buses run independently. Return the minimum number of minutes after which all buses together have completed at least `total_trips` trips.

#### Examples

```text
time = [1, 2, 3], total_trips = 5
=> 3

time = [2], total_trips = 1
=> 2
```

- At `t = 3`: `3 + 1 + 1 = 5` trips. At `t = 2`: `2 + 1 + 0 = 3`.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ time[i], total_trips ≤ 10⁷`

#### Hints

1. How many trips are complete at time `t`? Each bus contributes `⌊t / time[i]⌋`.
2. That count only grows with `t`.
3. An upper bound: the fastest bus alone finishes `total_trips` trips by `min(time) * total_trips`.

#### Brute force

Advance the clock one minute at a time and count trips.

```python
def minimum_time(time, total_trips):
    t = 1
    while sum(t // x for x in time) < total_trips:
        t += 1
    return t
```

Time: `O(n · answer)`. Space: `O(1)`.

#### Optimized solution

Binary search the first `t` with `Σ ⌊t / time[i]⌋ ≥ total_trips`.

```python
def minimum_time(time, total_trips):
    def enough(t):
        return sum(t // x for x in time) >= total_trips
    lo, hi = 1, min(time) * total_trips   # the fastest bus alone gets there by hi
    while lo < hi:
        mid = (lo + hi) // 2
        if enough(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Time: `O(n log(min(time) · total_trips))`. Space: `O(1)`.

#### Why it works

Bus `i` completes exactly `⌊t / time[i]⌋` trips by time `t`, so the check is exact. Each term is non-decreasing in `t`, so "enough" is monotone. The fastest bus alone completes `total_trips` trips by `min(time) * total_trips`, so `hi` is feasible, and no `t < 1` completes anything. The search returns the first feasible minute. With `10⁷ × 10⁷ = 10¹⁴` as the largest `hi`, that is at most 47 checks.

### Minimum number of days to make m bouquets

- Level: medium
- Patterns: Binary search on answer, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/#pr-binary-search-on-answer-bouquets

Flower `i` blooms on day `bloom_day[i]` and stays bloomed. A bouquet needs `k` **adjacent** bloomed flowers, and each flower can be in at most one bouquet. Return the minimum day on which `m` bouquets can be made, or `−1` if it is never possible.

#### Examples

```text
bloom_day = [1, 10, 3, 10, 2], m = 3, k = 1
=> 3

bloom_day = [1, 10, 3, 10, 2], m = 3, k = 2
=> -1

bloom_day = [7, 7, 7, 7, 12, 7, 7], m = 2, k = 3
=> 12
```

- `m · k = 6 > 5` flowers.
- On day 7 only the first run of four gives one bouquet; on day 12 all seven flowers are one run of seven: two bouquets.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ bloom_day[i] ≤ 10⁹`
- `1 ≤ m ≤ 10⁶`, `1 ≤ k ≤ n`

#### Hints

1. If `m · k > n`, return `−1` at once. Otherwise the last bloom day always works.
2. For a fixed day, how many bouquets can you make? Scan left to right and count runs of bloomed flowers.
3. A run of `L` consecutive bloomed flowers gives `⌊L / k⌋` bouquets; greedily cutting a bouquet as soon as the run reaches `k` achieves that.

#### Brute force

Try each distinct bloom day in increasing order with the greedy count.

```python
def min_days(bloom_day, m, k):
    if m * k > len(bloom_day):
        return -1
    for day in sorted(set(bloom_day)):
        bouquets = run = 0
        for b in bloom_day:
            run = run + 1 if b <= day else 0
            if run == k:
                bouquets += 1
                run = 0
        if bouquets >= m:
            return day
    return -1
```

Time: `O(n · d)` for `d` distinct days, up to `O(n²)`. Space: `O(n)`.

#### Optimized solution

Binary search the day over `[min(bloom_day), max(bloom_day)]` with the greedy count.

```python
def min_days(bloom_day, m, k):
    if m * k > len(bloom_day):
        return -1
    def can_make(day):
        bouquets = run = 0
        for b in bloom_day:
            run = run + 1 if b <= day else 0     # length of the current bloomed run
            if run == k:                         # cut a bouquet as soon as possible
                bouquets += 1
                run = 0
        return bouquets >= m
    lo, hi = min(bloom_day), max(bloom_day)      # on day max(...) everything has bloomed
    while lo < hi:
        mid = (lo + hi) // 2
        if can_make(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Time: `O(n log max(bloom_day))`. Space: `O(1)`.

#### Why it works

**Exact check.** Bouquets cannot cross an unbloomed flower, so each maximal run of `L` bloomed flowers is independent and holds at most `⌊L / k⌋` disjoint blocks of `k`; the greedy cut achieves exactly that by cutting at `k, 2k, …` along the run. **Monotone:** a flower bloomed on day `d` is still bloomed on `d + 1`, so runs only merge and grow, and the count never drops. **Bounds:** before `min(bloom_day)` nothing has bloomed; on `max(bloom_day)` the whole array is one run of `n ≥ m · k`, giving `⌊n / k⌋ ≥ m` bouquets. The search therefore returns the first feasible day, and the answer is always an actual bloom day (the count only changes on bloom days).

### k-th smallest element in a sorted matrix

- Level: medium
- Patterns: Binary search on answer, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/#pr-binary-search-on-answer-kth-sorted-matrix

Every row and every column of an `n × n` matrix is sorted in non-decreasing order. Return the `k`-th smallest element (counting duplicates). Use less than `O(n²)` memory.

#### Examples

```text
matrix = [[1, 5, 9], [10, 11, 13], [12, 13, 15]], k = 8
=> 13

matrix = [[-5]], k = 1
=> -5
```

- Sorted: 1, 5, 9, 10, 11, 12, 13, 13, 15.

#### Constraints

- `1 ≤ n ≤ 300`
- `−10⁹ ≤ matrix[i][j] ≤ 10⁹`
- `1 ≤ k ≤ n²`

#### Hints

1. Flattening and sorting is `O(n² log n)` time and `O(n²)` memory.
2. Search on the value `v`: the answer is the smallest `v` with at least `k` entries `≤ v`.
3. Count entries `≤ v` in `O(n)`: start at the bottom-left; if the entry is `≤ v`, the whole column above it is too (add `row + 1`, move right); otherwise move up.

#### Brute force

Flatten and sort.

```python
def kth_smallest(matrix, k):
    return sorted(x for row in matrix for x in row)[k - 1]
```

Time: `O(n² log n)`. Space: `O(n²)`.

#### Optimized solution

Binary search on the value with an `O(n)` staircase count.

```python
def kth_smallest(matrix, k):
    n = len(matrix)
    def count_at_most(v):
        count, row, col = 0, n - 1, 0          # start at the bottom-left corner
        while row >= 0 and col < n:
            if matrix[row][col] <= v:
                count += row + 1               # this entry and everything above it
                col += 1
            else:
                row -= 1
        return count
    lo, hi = matrix[0][0], matrix[n - 1][n - 1]   # hi has all n * n entries below it
    while lo < hi:
        mid = (lo + hi) // 2                   # floors correctly for negatives too
        if count_at_most(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Time: `O(n log(max − min))`. Space: `O(1)`.

#### Why it works

**The count.** Invariant: every column left of `col` has been counted, and in columns `col` and later every entry below row `row` is `> v`. If `matrix[row][col]` `≤ v`, the entries above it in that column are no larger (columns are sorted), so exactly `row + 1` entries of column `col` are `≤ v`; add them and move right. If it is `> v`, every entry to its right in that row is at least as large (rows are sorted), so the whole row is `> v` from `col` on; move up. Both moves keep the invariant, and each step moves up or right, so there are at most `2n` steps.

**The search.** `count(≤ v)` is monotone, `lo` = the minimum has count ≥ 1 and `hi` = the maximum has count `n² ≥ k`. The first `v` with `count(≤ v) ≥ k` is the `k`-th smallest, and it is an element of the matrix (section D's argument). Python's `//` floors, so `mid` stays in `[lo, hi)` when values are negative.

### k-th smallest pair distance

- Level: hard
- Patterns: Binary search on answer, Two pointers, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/#pr-binary-search-on-answer-kth-pair-distance

The distance of a pair `i < j` is `|nums[i] − nums[j]|`. Return the `k`-th smallest distance among all `n(n − 1)/2` pairs.

#### Examples

```text
nums = [1, 3, 1], k = 1
=> 0

nums = [1, 6, 1], k = 3
=> 5
```

- Distances 2, 0, 2.

#### Constraints

- `2 ≤ n ≤ 10⁴`
- `0 ≤ nums[i] ≤ 10⁶`
- `1 ≤ k ≤ n(n − 1)/2`

#### Hints

1. All pairs is `5 × 10⁷` distances for `n = 10⁴`: too slow and too big.
2. After sorting, how many pairs have distance `≤ d`? For each right end `j`, the valid left ends form a contiguous block ending at `j − 1`.
3. That left boundary only moves right as `j` grows: a two-pointer count in `O(n)`. Binary search `d` in `[0, max − min]`.

#### Brute force

List every pair distance and sort.

```python
def smallest_distance_pair(nums, k):
    n = len(nums)
    dists = sorted(abs(nums[i] - nums[j]) for i in range(n) for j in range(i + 1, n))
    return dists[k - 1]
```

Time: `O(n² log n)`. Space: `O(n²)`.

#### Optimized solution

Sort, then binary search `d` with a two-pointer count of pairs at distance `≤ d`.

```python
def smallest_distance_pair(nums, k):
    a = sorted(nums)
    n = len(a)
    def pairs_at_most(d):
        count = left = 0
        for right in range(n):
            while a[right] - a[left] > d:   # shrink until the block fits
                left += 1
            count += right - left            # pairs (left..right-1, right)
        return count
    lo, hi = 0, a[-1] - a[0]
    while lo < hi:
        mid = (lo + hi) // 2
        if pairs_at_most(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Time: `O(n log n + n log W)` for `W = max − min`. Space: `O(n)` for the sorted copy.

#### Why it works

**The count is exact.** In sorted order, for a fixed `right`, the pairs with distance `≤ d` are exactly those whose left index is in `[left, right)`, where `left` is the first index with `a[right] − a[left] ≤ d` (all later indices are closer). As `right` grows, `a[right]` grows, so that first index never moves left: `left` only advances, `O(n)` moves in total per count (the [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md) argument).

**The search.** The count is monotone in `d`; `d = 0` is the smallest possible distance and `d = max − min` counts every pair, so the range contains the answer, and the first `d` with `count ≥ k` is an actual distance by the counting argument in section D. Total `O(n log n)` for sorting plus `O(n)` per check over about 20 checks for `W ≤ 10⁶`.

### Split array largest sum

- Level: interview
- Patterns: Binary search on answer, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/#pr-binary-search-on-answer-split-array

Split the non-negative integers `nums` into `k` non-empty contiguous parts so that the largest part sum is as small as possible, and return that sum. Explain why your method is correct.

#### Examples

```text
nums = [7, 2, 5, 10, 8], k = 2
=> 18

nums = [1, 2, 3, 4, 5], k = 2
=> 9

nums = [1, 4, 4], k = 3
=> 4
```

- `[7, 2, 5]` and `[10, 8]`.

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ nums[i] ≤ 10⁶`
- `1 ≤ k ≤ min(50, n)`

#### Hints

1. "Minimise the largest" is the signal. Fix a bound `s`: can the array be split into at most `k` parts with every part sum `≤ s`?
2. Greedy: extend the current part while it stays `≤ s`. It uses the fewest parts (the shipping proof).
3. If greedy needs fewer than `k` parts, can you still make exactly `k`? Splitting a part never increases a part sum.

#### Brute force

Dynamic programming over (start index, parts left), trying every end of the first part.

```python
from functools import lru_cache

def split_array(nums, k):
    n = len(nums)
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    @lru_cache(maxsize=None)
    def best(i, parts):              # nums[i:] into exactly 'parts' non-empty parts
        if parts == 1:
            return P[n] - P[i]
        result = float('inf')
        for j in range(i + 1, n - parts + 2):    # first part is nums[i:j]
            result = min(result, max(P[j] - P[i], best(j, parts - 1)))
        return result
    return best(0, k)
```

Time: `O(k n²)`. Space: `O(k n)`.

#### Optimized solution

Binary search the bound `s` in `[max(nums), sum(nums)]` with the greedy part count.

```python
def split_array(nums, k):
    def parts_needed(s):             # greedy, assumes s >= max(nums)
        parts, current = 1, 0
        for x in nums:
            if current + x > s:
                parts += 1
                current = 0
            current += x
        return parts
    lo, hi = max(nums), sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if parts_needed(mid) <= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
```

Time: `O(n log sum(nums))`. Space: `O(1)`.

#### Why it works

Define `feasible(s)`: "`nums` can be split into exactly `k` non-empty parts, each with sum `≤ s`". **Exact check:** by the stays-ahead proof of section D, greedy uses the fewest parts `g(s)` among all splits with part sums `≤ s`. If `g(s) > k`, no split into `k` parts works. If `g(s) ≤ k`, split some greedy parts further until there are exactly `k` (possible because `k ≤ n`, so there are enough items); splitting never increases a part sum. So `feasible(s)` ⇔ `g(s) ≤ k`.

**Monotone:** a split valid for `s` is valid for `s + 1`. **Bounds:** the part containing the largest item has sum `≥ max(nums)`, so no smaller `s` works; `s = sum(nums)` always works. By the theorem, the search returns the minimum feasible `s`, which is the answer. Compare: the DP is `O(k n²) = 5 × 10⁷` for `n = 1000`, `k = 50`; the search is about 30 passes of `O(n)`.

Next chapter: [Monotonic Stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md)
