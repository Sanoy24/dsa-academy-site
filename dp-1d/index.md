---
title: "1D DP"
description: "Climbing stairs, house robber, decode ways, Kadane’s algorithm and coin change, solved with one-index DP in Python. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dp-1d/
chapter: 67
part: "Dynamic Programming"
label: Essential
prerequisites: ["dp-states"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# 1D DP

Climbing stairs, house robber, decode ways and coin change.

Chapter 67 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise the five families of **one-index DP**: step counting (climbing stairs, decode ways), take/skip (house robber), "ending at i" (Kadane, maximum product), amount-indexed (coin change) and window transitions (jump game VI).
- Solve **house robber** on a line and on a **circle**, with a proof that splitting the circle into two lines loses no solution.
- Derive **Kadane's algorithm** as an "ending at i" DP, prove it, connect it to the prefix-sum form, and handle all-negative inputs.
- Count coin combinations and coin sequences correctly: explain why **coins in the outer loop counts combinations** and **amounts in the outer loop counts permutations**, with a counterexample (`[1, 2]` at 3: 2 vs 3).
- Solve **decode ways** and **word break** as DPs over splits of a prefix, including the zero cases and the maximum-word-length bound.
- Speed up a transition that takes a maximum over the last `k` states with a **monotonic deque** (jump game VI: `O(n k) → O(n)`, measured 43.7 s → 0.079 s).
- Solve **maximum product subarray** by tracking both the largest and the smallest product ending at `i`, and explain why the maximum alone fails.

**Builds on:**

- [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md): The state method (decisions in order, what the future needs, the future test), the two prefix shapes ("ending at i" with a final maximum, "up to i" with take/skip), adding a dimension when the state is too small, cost = states × transition, and validating against a brute force. Every DP in this chapter is one of those shapes with at most one tiny extra dimension. Kadane's loop also appeared in [Proving Code Correct](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) (with an invariant proof) and in [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) (as "prefix minus smallest earlier prefix"); this chapter re-derives it as a DP. The monotonic deque is from [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md).

## Introduction

Walk along a street of houses with a notebook. At each door you write down one number: the best you could have done if the street ended right here. To write the next number you only look at the last one or two entries, never at the whole street again. When you reach the end, the last entry (or the best entry) is the answer.

That is one-dimensional DP: a single index sweeping over the input, and a state small enough to fit in a notebook line. It covers a surprising share of interview DP: climbing stairs, robbing houses, the best subarray, coin change, decoding messages, splitting strings into words, jumping along an array. Each problem in this chapter is a variation on that sweep, and each one teaches one thing that can go wrong: a missing case, a loop in the wrong order, a stale value, or a negative number that flips the order of everything.

## Five families of one-index DP

A DP is "1D" when its state is one index (a position, a length, an amount) plus at most a constant amount of extra information. The table is a single array, and usually only its last few entries are read. The families below differ in what the index means and where the transition looks.

| Family | State f(i) | Transition looks at | Examples |
| --- | --- | --- | --- |
| step counting | ways (or cost) to reach position `i` | a fixed set of earlier positions (`i − 1`, `i − 2`, …) | climbing stairs, decode ways |
| take/skip ("up to i") | best using items `0 … i − 1` | `f(i − 1)` (skip) and `f(i − 2)` or a jump (take) | house robber, delete and earn |
| ending at i | best structure ending exactly at `i` | `f(i − 1)`, plus "start fresh" | Kadane, maximum product |
| amount-indexed | best (or ways) for amount `a` | `f(a − c)` for each coin `c` | coin change (min and count) |
| window | best ending at `i` | a maximum over the last `k` states | jump game VI |

For each, the five parts from [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md) are written before the code: state in words, transition, base case, answer, order. The order is always increasing index (or decreasing, for suffix states), so the table loop is a single `for`.

## Climbing stairs: counting ordered step sequences

You climb `n` stairs taking 1 or 2 steps at a time. How many different sequences of steps reach the top? **State:** `w(i)` = number of step sequences that reach stair `i` exactly. **Last decision:** the final step was 1 (coming from `i − 1`) or 2 (from `i − 2`). These two cases are disjoint (the last step differs) and exhaustive, so

```text
w(i) = w(i − 1) + w(i − 2),   w(0) = 1,   w(1) = 1
```

w(0) = 1 counts the empty sequence: the one way to be at the bottom. It makes w(2) = 2 come out right (1 + 1 and 2).

These are Fibonacci numbers (`w(n) = F(n + 1)`), but the reasoning generalises to any set of allowed steps `S`: `w(i) = Σ` over `s ∈ S`, `s ≤ i`, of `w(i − s)`. Because different orders of the same steps are different sequences (1 then 2 is not 2 then 1), this counts **ordered** sequences: keep that in mind for coin change below.

**Minimum cost variant** (practice problem 1): step `i` costs `cost[i]` when you stand on it, and you may start on step 0 or 1. Now `f(i)` = cheapest way to stand at position `i` (the top is position `n`): `f(i) = min(f(i − 1) + cost[i − 1], f(i − 2) + cost[i − 2])` with `f(0) = f(1) = 0`. Same shape, `min` instead of `+`.

> **Space**
>
> `w(i)` reads only the last `max(S)` entries, so a rolling window of that size replaces the array: two variables for steps 1 and 2. In Python a tuple assignment `a, b = b, a + b` evaluates the right side first, so it uses the old values (see [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) for what goes wrong when updates are sequential).

## House robber: take or skip, on a line and on a circle

Houses in a row hold `a[i]` money. Robbing two adjacent houses sets off an alarm. Maximise the total. **State** ("up to i"): `f(i)` = the most money from houses `0 … i − 1`. **Last decision:** house `i − 1` is skipped (`f(i − 1)`) or robbed, in which case house `i − 2` is not, and the rest comes from houses `0 … i − 3` (`f(i − 2) + a[i − 1]`).

```text
f(i) = max(f(i − 1), f(i − 2) + a[i − 1]),   f(0) = 0,   f(1) = a[0]
```

**Proof.** Achievability: skipping house `i − 1` leaves any valid choice among the first `i − 1` houses valid; robbing it after a valid choice among the first `i − 2` adds no adjacency, because house `i − 2` is not in that range. Decomposition: an optimal choice among houses `0 … i − 1` either omits house `i − 1` (so it is a valid choice among the first `i − 1`, worth at most `f(i − 1)`) or includes it (so it omits house `i − 2` and the rest is a valid choice among the first `i − 2`, worth at most `f(i − 2)`). Induction on `i`.

> **"Take every other house" is not enough**
>
> It is tempting to compare the even-indexed sum with the odd-indexed sum. On `[2, 1, 1, 2]` those are 3 and 3, but robbing houses 0 and 3 gives 4. An optimal plan may skip two houses in a row; the DP considers that because "skip" can be chosen at any step.

### The circular street

If the houses form a circle, house 0 and house `n − 1` are adjacent too. The trick is to **split the circle into two lines**: robbing within houses `0 … n − 2` (house `n − 1` excluded) or within houses `1 … n − 1` (house 0 excluded). The answer is the larger of the two linear answers.

**Why nothing is lost.** In any valid circular plan, houses 0 and `n − 1` are adjacent, so at least one is not robbed. If house `n − 1` is not robbed, the plan is a valid linear plan on `0 … n − 2` (on that line, the only adjacency removed is the one between `n − 1` and 0, and neither of the line's ends is `n − 1`). Otherwise house 0 is not robbed and the plan is valid on `1 … n − 1`. Conversely, every valid linear plan on either line is a valid circular plan, since it never uses both 0 and `n − 1`. So the circular optimum equals the larger linear optimum. **Edge case:** with one house, both lines are empty; the answer is `a[0]` (the house is not adjacent to itself).

**Predict:** Circular house robber on `[2, 3, 2]`: what is the maximum?

**Answer:** 3. Houses 0 and 2 are adjacent on the circle, so 2 + 2 is not allowed. Line 0 … 1 gives 3; line 1 … 2 gives 3. Answer 3.

## Kadane's algorithm: the best subarray ending at i

Maximum subarray: find the largest sum of a non-empty contiguous subarray of `a`, whose values may be negative. Contiguous, so the state is "ending at i" ([chapter 66](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md)): `f(i)` = the largest sum of a subarray that ends exactly at index `i`.

```text
f(i) = max(a[i], f(i − 1) + a[i]),   f(0) = a[0],   answer = max over i of f(i)
```

**Proof.** A subarray ending at `i` is either `[a[i]]` alone or `a[j … i]` for some `j < i`, which is `a[j … i − 1]` (a subarray ending at `i − 1`) followed by `a[i]`. The largest sum of the second kind is the largest sum ending at `i − 1` plus `a[i]`, that is `f(i − 1) + a[i]`. Taking the better of the two kinds covers every subarray ending at `i`, so `f(i)` is correct by induction. Every subarray ends somewhere, so the answer is the maximum over `i`.

Read the recurrence as a decision: **extend** the best subarray ending at `i − 1`, or **start fresh** at `i`. Starting fresh wins exactly when `f(i − 1) < 0`: a negative prefix only drags the sum down. That is the familiar "reset when the running sum goes negative" rule, but derived rather than guessed.

**Prefix-sum form.** With `P[t]` = sum of the first `t` elements, the sum of `a[j … i]` is `P[i + 1] − P[j]`, so `f(i) = P[i + 1] − min` over `j ≤ i` of `P[j]`. Kadane's `cur` is exactly this difference, maintained without storing `P` ([Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md)). The invariant-based proof of the same loop is in [Proving Code Correct](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md).

> **All-negative arrays**
>
> A common variant resets the running sum to 0 (`cur = max(0, cur + x)`) and starts `best` at 0. That computes the best sum allowing the **empty** subarray, and returns 0 on `[-3, -1, -2]`, where the best non-empty subarray is `[-1]`. Start from `a[0]` and use `max(x, cur + x)` when the subarray must be non-empty.

**Cost:** `n` states, `O(1)` each: `Θ(n)` time, `O(1)` extra space with one running value. Reconstruction: remember where the current run started (the last "start fresh") and record it whenever `best` improves (listing 3).

## Coin change: the minimum, the count, and the order of the loops

**Minimum coins** (from [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md)): `f(a)` = fewest coins summing to `a`, `f(a) = 1 + min` over coins `c ≤ a` of `f(a − c)`, `f(0) = 0`, impossible = `∞`. The order of the coins inside a solution does not matter for a minimum, so a one-parameter state works.

**Counting** is different, because the question "how many ways?" depends on whether 1 + 2 and 2 + 1 are the same way. Both counts use one array `w` over amounts with `w[0] = 1`; they differ only in the order of the two loops.

```python
def count_combinations(coins, amount):
    w = [1] + [0] * amount
    for c in coins:                      # coins outside
        for a in range(c, amount + 1):
            w[a] += w[a - c]
    return w[amount]

def count_sequences(coins, amount):
    w = [1] + [0] * amount
    for a in range(1, amount + 1):       # amounts outside
        for c in coins:
            if c <= a:
                w[a] += w[a - c]
    return w[amount]

print(count_combinations([1, 2], 3), count_sequences([1, 2], 3))
print(count_combinations([1, 2, 5], 5), count_sequences([1, 2, 5], 5))
# 2 3
# 4 9
```

The same array, the same update, two loop orders.

For `[1, 2]` and amount 3, the combinations are {1, 1, 1} and {1, 2}: **2**. The sequences are 1 + 1 + 1, 1 + 2 and 2 + 1: **3** (climbing stairs with steps 1 and 2). Swapping the loops changes the answer, so the order is part of the algorithm, not a style choice.

### Why the coin-outside order counts each combination once

**Invariant:** after the outer loop has processed coins `c₁ … cⱼ`, `w[a]` = the number of multisets of those coins that sum to `a`. Before any coin, only the empty multiset exists: `w[0] = 1`. Processing coin `cⱼ` in increasing `a`, `w[a] += w[a - cⱼ]` adds the multisets that use `cⱼ` at least once: remove one copy of `cⱼ` and what remains is a multiset of `c₁ … cⱼ` summing to `a − cⱼ`, and `w[a - cⱼ]` has *already* been updated for `cⱼ` (increasing `a`), so it counts remainders that use `cⱼ` again. Multisets without `cⱼ` were counted before. The two groups are disjoint, so each multiset is counted once. Each multiset is built in exactly one order (all copies of `c₁`, then all of `c₂`, …), which is why permutations are not counted.

**Why amounts outside counts sequences.** There `w[a]` = number of sequences summing to `a`, split by the **last** coin: a sequence ending in `c` is a sequence for `a − c` followed by `c`. Different last coins give different sequences, so 1 + 2 and 2 + 1 land in different groups and both are counted. This is exactly the climbing-stairs recurrence. The state is the amount alone because, for ordered sequences, the past restricts nothing about the next coin.

> **The state view of the same rule**
>
> Counting combinations is really a two-dimensional DP: `W(j, a)` = multisets of the first `j` coins summing to `a`, with `W(j, a) = W(j − 1, a) + W(j, a − cⱼ)`. The coin-outside loop is that table rolled into one row ([DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md)); the coin index is the dimension that the sequence count does not need. In [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) the same row is updated with `a` **decreasing** to allow each item at most once.

## Splitting a prefix: decode ways and word break

A string problem asks for the ways to split `s` into valid pieces (letters, dictionary words). **State:** `f(i)` about the prefix `s[0 … i − 1]`. **Last decision:** the last piece, which ends at `i` and starts at some `j < i`. `f(i)` combines `f(j)` over every `j` for which `s[j … i − 1]` is a valid piece.

### Decode ways

Digits encode letters A = 1, …, Z = 26. "226" decodes as 2 2 6, 22 6 or 2 26: 3 ways. The last piece has one digit (valid if it is not `0`) or two digits (valid if they form 10 … 26, so no leading zero). With `f(0) = 1` (the empty prefix):

```text
f(i) = [s[i − 1] ≠ 0] · f(i − 1) + [10 ≤ s[i − 2 … i − 1] ≤ 26] · f(i − 2)
```

The brackets are 1 when the condition holds and 0 otherwise.

The zeros are where solutions go wrong: "06" has 0 decodings (6 alone leaves a lone `0`, and 06 is not 10 … 26), "10" has 1, "100" has 0. If both conditions fail at some `i`, `f(i) = 0` and every longer prefix through that point is undecodable too.

### Word break

Can `s` be split into dictionary words? Feasibility instead of counting: `ok(i) = ` any over `j < i` of (`ok(j)` and `s[j … i − 1]` in the dictionary), `ok(0) = ` True. It was a practice problem in [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md); here the point is the cost. Directly, there are `n + 1` states, each tries up to `i` split points, and each check slices and hashes a substring of length up to `n`: `O(n³)` in the worst case.

**Cheaper transitions.** A piece longer than the longest word `L` can never match, so only `j ≥ i − L` are worth trying: `O(n · L)` checks of length at most `L`, `O(n L²)`. **Measured** on `"a" * 3000 + "b"` with words `a`, `aa`, …, `a × 10`: trying every `j` took 5.2 s, trying only the last `L = 10` took 0.002 s, both returning False. Almost all of the difference is the thousands of long slices that could never be words. A [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md) of the reversed words goes further by walking backwards from `i` and stopping as soon as no word continues.

## A maximum over the last k states: jump game VI

You start at index 0 of `nums` and may jump forward 1 to `k` steps at a time; your score is the sum of the values you land on, including the first and the last index. Maximise the score at index `n − 1`. **State** ("ending at i"): `f(i)` = best score of a path from 0 that ends at `i`. **Last decision:** the previous index, one of `i − k … i − 1`.

```text
f(i) = nums[i] + max(f(i − k), …, f(i − 1)),   f(0) = nums[0]
```

Greedy fails here (jumping to the largest reachable value can skip a path that avoids a big negative later), so every predecessor is considered. Directly that is `O(k)` per state, `O(n k)` total: `10¹⁰` steps for `n = k = 10⁵`.

**The transition is a sliding-window maximum** over the array `f`, and [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) computes those in `O(1)` amortized. Keep a deque of indices whose `f` values decrease from front to back. For each `i`: drop the front if it is older than `i − k`; the front is the window maximum, so `f(i) = nums[i] + f(front)`; then pop from the back every index whose `f` is `≤ f(i)` (they are older and no better, so they can never be the maximum again) and push `i`.

**Why the front is the maximum.** Invariant: the deque holds, in increasing index order, exactly the indices in the window `[i − k, i − 1]` that are not *dominated* (an index `j` is dominated if some later index `j' > j` in the window has `f(j') ≥ f(j)`). The maximum of the window is never dominated by an index inside the window except by an equal value that comes later, which is kept instead. Undominated indices have strictly decreasing values, so the front is the largest. Each index is pushed once and popped at most once: `O(n)` total.

**Measured** (`n = 10⁵` random values in `[−10⁴, 10⁴]`): `max(f[i - k:i])` per state took 0.45 s for `k = 100`, 4.56 s for `k = 10³` and 43.7 s for `k = 10⁴`; the deque took 0.06 to 0.08 s for every `k`. This is the pattern "best[i] = value[i] + max over a window of best" from the monotonic-queue chapter, and [Constrained Subsequence Sum](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) there is the same DP with "start fresh" allowed.

## Maximum product subarray: why the minimum matters

Find the largest product of a non-empty contiguous subarray. Kadane's shape suggests `f(i)` = largest product ending at `i`, with `f(i) = max(a[i], f(i − 1) · a[i])`. It is wrong:

> **The maximum alone on [−2, 3, −4]**
>
> `f(0) = −2`; `f(1) = max(3, −6) = 3`; `f(2) = max(−4, 3 · (−4)) = −4`. Best = 3. But the whole array multiplies to `(−2) · 3 · (−4) = 24`. The state forgot that the subarray ending at 1 with the **smallest** product, `−6`, becomes the largest after multiplying by `−4`.

A negative factor reverses the order of all products, so the future needs both extremes. **State:** `hi(i)` and `lo(i)`, the largest and smallest products of subarrays ending at `i`. **Transition:** the candidates are `a[i]` alone, `hi(i − 1) · a[i]` and `lo(i − 1) · a[i]`; `hi(i)` is the largest of the three and `lo(i)` the smallest.

**Proof.** Every subarray ending at `i` of length `≥ 2` has product `p · a[i]`, where `p` ranges over the products of subarrays ending at `i − 1`, all of which lie in `[lo(i − 1), hi(i − 1)]`. The function `p ↦ p · a[i]` is increasing if `a[i] > 0`, decreasing if `a[i] < 0` and constant if `a[i] = 0`, so its maximum and minimum over that set are attained at the endpoints `lo(i − 1)` or `hi(i − 1)`. Adding the length-1 subarray `a[i]` covers everything. Zeros need no special case: they make all three candidates 0 or `a[i]`, which restarts the products.

> **Update both at once**
>
> Writing `hi = max(x, hi * x, lo * x)` and then `lo = min(x, hi * x, lo * x)` computes `lo` from the **new** `hi`. On `[-1, -2, -3]` the stale version returns 12, a product no subarray has, instead of 6 (listing 7). Use a tuple assignment or temporaries; [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) studies this bug in general.

## Linear recurrences in O(log n): matrix powers

*Advanced/Optional*

When `n` is far too large for a loop (climbing stairs with `n = 10¹⁸`, modulo `10⁹ + 7`) but the recurrence is **linear with constant coefficients**, the state vector `(w(i), w(i − 1))` is multiplied by a fixed matrix at each step:

```text
(w(i + 1), w(i)) = M · (w(i), w(i − 1)),   M = [[1, 1], [1, 0]],   so (w(n), w(n − 1)) = Mⁿ⁻¹ · (w(1), w(0))
```

`Mⁿ` by repeated squaring takes `O(log n)` matrix products, each `O(d³)` for a `d × d` matrix: `O(d³ log n)`. For stairs `d = 2`, and the 60 squarings for `n = 10¹⁸` are instant. It applies only to *linear* recurrences: `min`, `max` or conditions on the input (decode ways) break it, except over special algebras such as (min, +), which is beyond this chapter.

```python
MOD = 10**9 + 7

def mat_mul(X, Y):
    return [[sum(X[r][t] * Y[t][c] for t in range(2)) % MOD for c in range(2)] for r in range(2)]

def stairs(n):
    result, M = [[1, 0], [0, 1]], [[1, 1], [1, 0]]
    while n:                                # repeated squaring
        if n & 1:
            result = mat_mul(result, M)
        M = mat_mul(M, M)
        n >>= 1
    return result[0][0]                     # M^n = [[F(n+1), F(n)], [F(n), F(n-1)]]

print([stairs(n) for n in range(8)], stairs(10**18))
# [1, 1, 2, 3, 5, 8, 13, 21] 680057396
```

Ways to climb n stairs with steps 1 and 2, modulo 10⁹ + 7, by matrix power.

## See it

*Interactive figure on the page: The fewest-coins table. Before each step, name the cells it will read.*

```text
array: [0, 2, 7, 11, 11, 12]
highlighted indexes: 5
```

House robber on a = [2, 7, 9, 3, 1]: f(i) = best from the first i houses, f = 0, 2, 7, 11, 11, 12. The answer 12 robs houses 0, 2 and 4.

```text
 a=0 1 2 3 4 5
c=1 1 1 1 1 1 1
c=2 1 1 2 2 3 3
c=5 1 1 2 2 3 4
highlighted (row, column): (3, 6)
```

Counting combinations of [1, 2, 5] by coins in the outer loop: the row after each coin. w[5] = 4: {5}, {2, 2, 1}, {2, 1, 1, 1}, {1 × 5}. With amounts in the outer loop w[5] would be 9 (ordered sequences).

```text
array: [1, 0, -1, 4, -3, 7]
```

Jump game VI on nums = [1, −1, −2, 4, −7, 3], k = 2: f = 1, 0, −1, 4, −3, 7. Each f(i) adds nums[i] to the larger of the two previous values; the deque keeps that maximum at its front.

## The code

### Listing 1: Climbing stairs with any set of steps, and the rolling version

```python
def count_ways(n, steps):
    w = [0] * (n + 1)
    w[0] = 1                             # the empty sequence
    for i in range(1, n + 1):
        w[i] = sum(w[i - s] for s in steps if s <= i)   # split by the last step
    return w[n]

def count_ways_12(n):
    a, b = 1, 1                          # w(i - 1), w(i) for i = 1 (and w(0) = 1)
    for _ in range(n - 1):
        a, b = b, a + b
    return b if n >= 1 else 1

print(count_ways(4, [1, 2]), count_ways(4, [1, 3, 5]), count_ways(0, [1, 2]))
print([count_ways_12(n) for n in range(7)])
# 5 3 1
# [1, 1, 2, 3, 5, 8, 13]
```

- Lines 2–3: State `w(i)` = number of ordered step sequences that land exactly on stair `i`. Base: one way to stand at 0 (take no steps).
- Lines 4–5: Transition: the last step `s` came from stair `i − s`. Different last steps give different sequences, and every sequence has one, so the sum counts each exactly once.
- Lines 8–12: With steps 1 and 2 only the last two values are read; the tuple assignment shifts the window using the old values. `n = 0` is special-cased.

### Listing 2: House robber on a line and on a circle

```python
def rob_line(a):
    prev, cur = 0, 0                     # f(i - 1), f(i), starting with f(0) = 0
    for x in a:
        prev, cur = cur, max(cur, prev + x)   # skip x, or rob x after f(i - 1)
    return cur

def rob_circle(a):
    if len(a) == 1:
        return a[0]                      # one house is not its own neighbour
    return max(rob_line(a[:-1]),         # last house excluded
               rob_line(a[1:]))          # first house excluded

print(rob_line([2, 7, 9, 3, 1]), rob_line([2, 1, 1, 2]))
print(rob_circle([2, 3, 2]), rob_circle([1, 2, 3, 1]), rob_circle([5]))
# 12 4
# 3 4 5
```

- Line 2: Two rolling values: `prev` = `f(i − 1)` and `cur` = `f(i)`, both 0 before any house.
- Lines 3–4: For the next house `x`: skip it (`cur`) or rob it after the best that ends two houses back (`prev + x`). The tuple assignment uses the old `prev` and `cur`.
- Lines 7–11: Circle: at least one of houses 0 and `n − 1` is unused, so the optimum is the better of the two lines that each drop one of them.

### Listing 3: Kadane's algorithm with the subarray's position

```python
def max_subarray(a):
    cur = best = a[0]                    # f(0) = a[0]
    start = best_l = best_r = 0
    for i in range(1, len(a)):
        if cur + a[i] < a[i]:            # f(i - 1) < 0: start fresh at i
            cur, start = a[i], i
        else:
            cur += a[i]                  # extend the best subarray ending at i - 1
        if cur > best:
            best, best_l, best_r = cur, start, i
    return best, (best_l, best_r)

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))
print(max_subarray([-3, -1, -2]), max_subarray([5]))
# (6, (3, 6))
# (-1, (1, 1)) (5, (0, 0))
```

- Lines 2–3: `cur` is `f(i)`, the best sum ending at `i`; `start` is where that subarray begins; `best_l, best_r` locate the best seen so far.
- Lines 5–8: The recurrence `f(i) = max(a[i], f(i − 1) + a[i])` as a decision. Starting fresh is strictly better exactly when `f(i − 1) < 0`; on a tie we extend (either is optimal).
- Lines 9–10: The answer is the maximum over all end positions; record the interval whenever it improves.

### Listing 4: Coin change: fewest coins, combinations and sequences

```python
def min_coins(coins, amount):
    INF = float('inf')
    f = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and f[a - c] + 1 < f[a]:
                f[a] = f[a - c] + 1
    return -1 if f[amount] == INF else f[amount]

def count_combinations(coins, amount):
    w = [1] + [0] * amount
    for c in coins:                      # coin outer: each multiset built in one order
        for a in range(c, amount + 1):
            w[a] += w[a - c]
    return w[amount]

def count_sequences(coins, amount):
    w = [1] + [0] * amount
    for a in range(1, amount + 1):       # amount outer: split by the last coin
        w[a] = sum(w[a - c] for c in coins if c <= a)
    return w[amount]

print(min_coins([1, 2, 5], 11), min_coins([2], 3))
print(count_combinations([1, 2, 5], 5), count_sequences([1, 2, 5], 5))
print(count_combinations([2, 5, 3, 6], 10), count_sequences([2, 5, 3, 6], 10))
# 3 -1
# 4 9
# 5 17
```

- Lines 1–8: Minimum: the order of coins does not matter for a count of coins, so the amount alone is the state. Impossible amounts stay `∞` and become −1 only at the end.
- Lines 10–15: Combinations: the outer loop over coins makes `w[a]` count multisets of the coins seen so far; the increasing inner loop allows each coin to be reused.
- Lines 17–21: Sequences: for each amount, split by the last coin. 1 + 2 and 2 + 1 have different last coins, so both are counted.

### Listing 5: Splitting a prefix: decode ways and word break with the length bound

```python
def num_decodings(s):
    n = len(s)
    f = [0] * (n + 1)
    f[0] = 1                             # the empty prefix
    for i in range(1, n + 1):
        if s[i - 1] != '0':
            f[i] += f[i - 1]             # last piece: one digit
        if i >= 2 and 10 <= int(s[i - 2:i]) <= 26:
            f[i] += f[i - 2]             # last piece: two digits, 10..26
    return f[n]

def word_break(s, words):
    dictionary, L = set(words), max(map(len, words))
    ok = [True] + [False] * len(s)
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - L), i):        # only pieces of length <= L
            if ok[j] and s[j:i] in dictionary:
                ok[i] = True
                break
    return ok[len(s)]

print(num_decodings('226'), num_decodings('06'), num_decodings('11106'), num_decodings('10'))
print(word_break('applepenapple', ['apple', 'pen']), word_break('catsandog', ['cats', 'dog', 'sand', 'and', 'cat']))
# 3 0 2 1
# True False
```

- Lines 3–4: `f(i)` = decodings of the first `i` digits; one way to decode nothing.
- Lines 6–9: The last letter used one digit (not `0`) or two digits forming 10 … 26 (`int` of "06" is 6, so leading zeros are rejected by the range).
- Lines 13–19: Word break: a piece longer than the longest word can never match, so the split point `j` starts at `i − L`. The first success sets `ok[i]` and stops.

### Listing 6: Jump game VI: O(n k) and the monotonic deque in O(n)

```python
from collections import deque
import random
import time

def max_score_slow(nums, k):
    f = [0] * len(nums)
    f[0] = nums[0]
    for i in range(1, len(nums)):
        f[i] = nums[i] + max(f[max(0, i - k):i])      # O(k) per state
    return f[-1]

def max_score(nums, k):
    f = [0] * len(nums)
    f[0] = nums[0]
    window = deque([0])                  # indices, f decreasing front to back
    for i in range(1, len(nums)):
        if window[0] < i - k:            # front rule: left the window
            window.popleft()
        f[i] = nums[i] + f[window[0]]    # front = best of f[i-k .. i-1]
        while window and f[window[-1]] <= f[i]:
            window.pop()                 # back rule: dominated forever
        window.append(i)
    return f[-1]

print(max_score([1, -1, -2, 4, -7, 3], 2), max_score([10, -5, -2, 4, 0, 3], 3), max_score([1, -5, -20, 4, -1, 3, -6, -3], 2))
# 7 17 0

rng = random.Random(5)
nums = [rng.randint(-10**4, 10**4) for _ in range(10**5)]
for k in (100, 1000):
    t0 = time.perf_counter(); a = max_score_slow(nums, k); t1 = time.perf_counter()
    b = max_score(nums, k); t2 = time.perf_counter()
    print(k, a == b, f'slow {t1 - t0:.2f} s, deque {t2 - t1:.3f} s')
```

- Lines 5–10: Direct transition: the best previous index among the last `k`, by scanning a slice. `O(n k)`.
- Line 15: The deque holds indices of the window whose `f` values strictly decrease from front to back.
- Lines 17–19: Front rule, then read: after dropping the index that fell out of the window, the front is the window maximum.
- Lines 20–22: Back rule: an older index with `f ≤ f(i)` can never be the maximum while `i` is in the window, and `i` stays longer. Each index enters and leaves once: `O(n)`.
- Lines 27–32: Measured on CPython 3.13.5: 0.45 s vs 0.067 s for `k = 100`, 4.56 s vs 0.061 s for `k = 1000` (and 43.7 s vs 0.079 s for `k = 10⁴`, not run here).

### Listing 7: Maximum product subarray: both extremes, updated together

```python
def max_product(a):
    hi = lo = best = a[0]
    for x in a[1:]:
        candidates = (x, hi * x, lo * x)
        hi, lo = max(candidates), min(candidates)   # both from the old hi and lo
        best = max(best, hi)
    return best

def max_product_max_only(a):             # wrong: forgets the most negative product
    cur = best = a[0]
    for x in a[1:]:
        cur = max(x, cur * x)
        best = max(best, cur)
    return best

def max_product_stale(a):                # wrong: lo is computed from the new hi
    hi = lo = best = a[0]
    for x in a[1:]:
        hi = max(x, hi * x, lo * x)
        lo = min(x, hi * x, lo * x)
        best = max(best, hi)
    return best

for a in ([2, 3, -2, 4], [-2, 3, -4], [-2, 0, -1], [-1, -2, -3]):
    print(a, max_product(a), max_product_max_only(a), max_product_stale(a))
# [2, 3, -2, 4] 6 6 6
# [-2, 3, -4] 24 3 24
# [-2, 0, -1] 0 0 0
# [-1, -2, -3] 6 2 12
```

- Lines 2–6: `hi`/`lo` = largest/smallest product of a subarray ending at the current index. The three candidates are "start fresh", "extend the largest" and "extend the smallest"; a negative `x` swaps which one wins.
- Lines 9–14: The Kadane-shaped version keeps only the maximum and loses the large negative product that a later negative would flip: 3 instead of 24.
- Lines 16–22: Sequential updates: the `lo` line reads the `hi` just written. On `[-1, -2, -3]`, at index 1 the new `hi = 2` gives `lo = min(−2, 2 · (−2), (−1)(−2)) = −4`, a product no subarray has (the true smallest is −2); at index 2 that phantom −4 becomes `hi = 12`. The stale version prints 12; the answer is 6. On `[-2, 3, -4]` it happens to be right, which is why such bugs survive the examples.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| climbing stairs (steps `S`) | `Θ(n · \|S\|)` | – | `Θ(n · \|S\|)` | `O(n)`, `O(max S)` rolled | `n + 1` states, one term per allowed step. |
| house robber (line or circle) | – | – | `Θ(n)` | `O(1)` | `n` states, two options each; the circle runs two lines. |
| Kadane | – | – | `Θ(n)` | `O(1)` | One "ending at i" state per index, `O(1)` each, plus a running maximum. |
| coin change (min, combinations, sequences) | – | – | `Θ(A · k)` | `O(A)` | `A + 1` amounts × `k` coins, in either loop order. Pseudo-polynomial: `A` is a value, not an input length. |
| decode ways | – | – | `Θ(n)` | `O(1)` rolled | Two possible last pieces per prefix. |
| word break | – | `O(n · L)` checks | `O(n · L²)` | `O(n)` | Only split points within the longest word length `L`; each check slices and hashes up to `L` characters. Unbounded: `O(n³)`. |
| jump game VI | – | – | `Θ(n)` deque, `Θ(n k)` direct | `O(n)` | Each index pushed and popped once. Measured 43.7 s → 0.079 s at `n = 10⁵`, `k = 10⁴`. |
| maximum product subarray | – | – | `Θ(n)` | `O(1)` | Two values (largest, smallest) per index, three candidates each. |
| linear recurrence by matrix power [Advanced] | – | – | `O(d³ log n)` | `O(d²)` | `O(log n)` squarings of a `d × d` matrix. |

**Best = worst** for all the table loops: every state is visited whatever the input. Word break with `break` can stop a state early, but an adversarial input (`"a" * n + "b"`) makes every state fail and try all `L` split points.

**Pseudo-polynomial.** Coin change is `O(A · k)` in the *value* `A`. An input of a few digits can name `A = 10⁹`, so the DP is not polynomial in the input size; this is why coin change and knapsack are not "solved" in general ([Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md)).

## Worked examples

### Minimum cost climbing stairs

`cost = [10, 15, 20]`: standing on step `i` costs `cost[i]`; you start on step 0 or 1 and climb 1 or 2 steps at a time to the top (position 3). Find the minimum cost.

**Step 1.** State `f(i)` = cheapest way to stand at position `i` before paying for it. `f(0) = f(1) = 0` (free start).

```text
array: [0, 0, ·, ·]
highlighted indexes: 0, 1
```

**Step 2.** `f(2) = min(f(1) + 15, f(0) + 10) = 10` (from step 0).

```text
array: [0, 0, 10, ·]
highlighted indexes: 2
```

**Step 3.** `f(3) = min(f(2) + 20, f(1) + 15) = min(30, 15) = 15` (from step 1, jumping 2).

```text
array: [0, 0, 10, 15]
highlighted indexes: 3
```

**Step 4.** Answer 15: start on step 1, pay 15, jump to the top. Always starting on step 0 would cost at least 10 + 20 = 30.

**Takeaway:** Same state and order as counting stairs; the combine is min, and the base cases encode the free start.

### House robber on a circle

Circular street `a = [1, 2, 3, 1]`. Find the maximum.

**Step 1.** Line without the last house, `[1, 2, 3]`: `f = 0, 1, 2, 4`. Best 4 (houses 0 and 2).

```text
array: [0, 1, 2, 4]
highlighted indexes: 3
```

**Step 2.** Line without the first house, `[2, 3, 1]`: `f = 0, 2, 3, 3`. Best 3.

```text
array: [0, 2, 3, 3]
highlighted indexes: 2
```

**Step 3.** Answer `max(4, 3) = 4`: houses 0 and 2, which are not adjacent on the circle (house 3 lies between 2 and 0).

**Step 4.** On `[2, 3, 2]` the two lines are `[2, 3]` and `[3, 2]`, both 3; the linear answer 4 (houses 0 and 2) is invalid on the circle.

**Takeaway:** Break the cycle by excluding one endpoint at a time; every circular plan is valid on one of the two lines.

### The loop order decides what is counted

Coins `[1, 2]`, amount 3. Run both loop orders and list what each counts.

**Step 1.** Coins outside. Start `w = [1, 0, 0, 0]`. Coin 1: `w[a] += w[a - 1]` for `a = 1, 2, 3` gives `[1, 1, 1, 1]` (all-ones multisets).

```text
array: [1, 1, 1, 1]
```

**Step 2.** Coin 2: `a = 2`: `w[2] += w[0]` → 2; `a = 3`: `w[3] += w[1]` → 2. Result 2: {1, 1, 1}, {1, 2}.

```text
array: [1, 1, 2, 2]
highlighted indexes: 3
```

**Step 3.** Amounts outside. `w[1] = w[0] = 1`; `w[2] = w[1] + w[0] = 2` (1 + 1, 2); `w[3] = w[2] + w[1] = 3` (…+1: 1 + 1 + 1, 2 + 1; …+2: 1 + 2).

```text
array: [1, 1, 2, 3]
highlighted indexes: 3
```

**Step 4.** The extra way is 2 + 1, the same multiset as 1 + 2 in a different order. Coins-outside builds each multiset in a fixed coin order; amounts-outside splits by the last coin, which distinguishes orders.

**Takeaway:** Coins outside → combinations (multisets); amounts outside → ordered sequences. Decide which one the problem asks for before writing the loops.

### Jump game VI with the deque

`nums = [1, −1, −2, 4, −7, 3]`, `k = 2`. Compute `f` with the monotonic deque, showing the deque (indices) after each step.

**Step 1.** `i = 0`: `f(0) = 1`; deque [0].

```text
array: [1, ·, ·, ·, ·, ·]
highlighted indexes: 0
```

**Step 2.** `i = 1`: front 0 in window; `f(1) = −1 + 1 = 0`; 0 < 1 so keep 0; deque [0, 1]. `i = 2`: front 0 still in window (`≥ 2 − 2`); `f(2) = −2 + 1 = −1`; deque [0, 1, 2].

```text
array: [1, 0, -1, ·, ·, ·]
highlighted indexes: 2
```

**Step 3.** `i = 3`: front 0 < 1, pop it; front 1: `f(3) = 4 + 0 = 4`; 4 dominates 2 and 1, pop both; deque [3]. `i = 4`: `f(4) = −7 + 4 = −3`; deque [3, 4].

```text
array: [1, 0, -1, 4, -3, ·]
highlighted indexes: 3
```

**Step 4.** `i = 5`: front 3 is in the window [3, 4]; `f(5) = 3 + 4 = 7`. Answer 7: path 0 → 1 → 3 → 5 (1 − 1 + 4 + 3).

```text
array: [1, 0, -1, 4, -3, 7]
highlighted indexes: 5
```

**Takeaway:** The deque turns "max over the last k states" into an amortized O(1) read, so the DP is O(n) for any k.

### Maximum product: tracking the smallest product

Trace `hi` and `lo` on `a = [−2, −3, 2, −4]` and explain why the maximum alone would fail.

**Step 1.** `i = 0`: `hi = lo = −2`, best `−2`.

**Step 2.** `i = 1`, `x = −3`: candidates `−3`, `(−2)(−3) = 6`, `(−2)(−3) = 6`: `hi = 6`, `lo = −3`. Best 6.

**Step 3.** `i = 2`, `x = 2`: candidates 2, 12, −6: `hi = 12`, `lo = −6`. Best 12.

**Step 4.** `i = 3`, `x = −4`: candidates `−4`, `12 · (−4) = −48`, `(−6) · (−4) = 24`: `hi = 24`, `lo = −48`. Best 24, from the subarray `[−3, 2, −4]`: the `lo = −6` of `[−3, 2]` times `−4`. A maximum-only DP would have discarded −6 at index 2 and returned 12.

**Takeaway:** A negative factor turns the smallest product into the largest; the state must carry both extremes, updated together.

## Mistakes and edge cases

### Swapping the coin-change loops

Amounts outside counts ordered sequences, coins outside counts combinations. `[1, 2]` at 3 gives 3 vs 2, `[1, 2, 5]` at 5 gives 9 vs 4. Read the problem: "number of combinations" (Coin Change II) or "number of possible orderings" (Combination Sum IV).

### Resetting Kadane to 0 when the subarray must be non-empty

`cur = max(0, cur + x)` with `best = 0` returns 0 on an all-negative array; the correct answer is the largest element. Initialise from `a[0]` and use `max(x, cur + x)`.

### Keeping only the maximum product

Kadane's shape is not enough for products: `[-2, 3, -4]` gives 3 instead of 24. Track the smallest product too, and compute both from the old values.

### Zeros in decode ways

"0", "06", "100" and "30" all have 0 decodings; "10" and "20" have exactly one. Check the one-digit piece for `0` and the two-digit piece for the range 10 … 26, never "≤ 26" alone (which accepts "06").

### One house on a circle

Splitting `[5]` into two lines gives two empty lines and the answer 0. A single house is not adjacent to itself: return `a[0]`.

### "Even or odd houses" for house robber

`[2, 1, 1, 2]`: even sum 3, odd sum 3, optimum 4. Optimal plans can skip two houses in a row; only the DP considers all of them.

### An O(n k) transition when k can be n

Jump game VI with a slice maximum passes small tests and times out at `n = k = 10⁵` (measured 43.7 s at `k = 10⁴`). When the transition is a max or min over a sliding range of states, say "monotonic deque" and give the `O(n)` argument.

## Summary

- **1D DP** = one index plus a constant-size state, one loop, usually a rolling window. Families: step counting, take/skip ("up to i"), "ending at i", amount-indexed, window transitions.
- **Climbing stairs:** `w(i) = Σ w(i − s)`, `w(0) = 1`; counts **ordered** step sequences. Min-cost variant: same shape with `min` and a free start (`f(0) = f(1) = 0`).
- **House robber:** `f(i) = max(f(i − 1), f(i − 2) + a[i − 1])`. Circle: max of the two lines without house 0 / without house `n − 1` (every circular plan omits one of them); one house → `a[0]`. "Even vs odd" fails on `[2, 1, 1, 2]`.
- **Kadane:** `f(i) = max(a[i], f(i − 1) + a[i])`, answer max over `i`; start fresh iff `f(i − 1) < 0`; equals `P[i + 1] − min P[j]`. Non-empty: start from `a[0]` (all-negative → largest element).
- **Coin counting loop order:** coins outside → combinations (each multiset built in coin order); amounts outside → ordered sequences (split by last coin). `[1, 2]` at 3: 2 vs 3; `[1, 2, 5]` at 5: 4 vs 9.
- **Splits of a prefix:** decode ways (one digit ≠ 0, two digits 10 … 26; "06" → 0); word break with split points only within the longest word length `L` (measured 5.2 s → 0.002 s).
- **Window max transition:** jump game VI `f(i) = nums[i] + max f(i − k … i − 1)` with a monotonic deque: `O(n)` (43.7 s → 0.079 s at `n = 10⁵`, `k = 10⁴`).
- **Max product:** track `hi` and `lo` (a negative flips them), candidates `x`, `hi · x`, `lo · x`, updated together; max-only gives 3 on `[-2, 3, -4]` (answer 24).

### Templates

#### Take/skip with two rolling values (house robber)

```python
def solve(a):
    prev, cur = 0, 0                     # f(i - 1), f(i)
    for x in a:
        prev, cur = cur, max(cur, prev + x)
    return cur

print(solve([2, 7, 9, 3, 1]))
# 12
```

#### "Ending at i" with a running best (Kadane)

```python
def solve(a):
    cur = best = a[0]
    for x in a[1:]:
        cur = max(x, cur + x)            # start fresh or extend
        best = max(best, cur)
    return best

print(solve([-2, 1, -3, 4, -1, 2, 1, -5, 4]))
# 6
```

#### Counting: combinations vs sequences

```python
def combinations(coins, amount):
    w = [1] + [0] * amount
    for c in coins:                      # coins outside
        for a in range(c, amount + 1):
            w[a] += w[a - c]
    return w[amount]

def sequences(coins, amount):
    w = [1] + [0] * amount
    for a in range(1, amount + 1):       # amounts outside
        w[a] = sum(w[a - c] for c in coins if c <= a)
    return w[amount]

print(combinations([1, 2], 3), sequences([1, 2], 3))
# 2 3
```

#### Max over the last k states with a monotonic deque

```python
from collections import deque

def solve(nums, k):
    f = [0] * len(nums)
    f[0] = nums[0]
    q = deque([0])
    for i in range(1, len(nums)):
        if q[0] < i - k:
            q.popleft()
        f[i] = nums[i] + f[q[0]]
        while q and f[q[-1]] <= f[i]:
            q.pop()
        q.append(i)
    return f[-1]

print(solve([1, -1, -2, 4, -7, 3], 2))
# 7
```

## Practice problems

### Minimum cost climbing stairs

- Level: beginner
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-1d/#pr-dp-1d-min-cost-stairs

`cost[i]` is the cost of stepping on stair `i`. After paying it you may climb 1 or 2 stairs. You may start on stair 0 or stair 1. Return the minimum cost to reach the top, the position just past the last stair.

#### Examples

```text
cost = [10, 15, 20]
=> 15

cost = [1, 100, 1, 1, 1, 100, 1, 1, 100, 1]
=> 6
```

- Start on stair 1, pay 15, climb 2.

#### Constraints

- `2 ≤ n ≤ 1000`
- `0 ≤ cost[i] ≤ 999`

#### Hints

1. State `f(i)` = cheapest way to arrive at position `i` (not yet paying for it). The top is position `n`.
2. You arrive at `i` from `i − 1` (paying `cost[i - 1]`) or from `i − 2` (paying `cost[i - 2]`).
3. `f(0) = f(1) = 0` because you may start on either. Keep two variables.

#### Brute force

Recurse over the last step without memoization.

```python
def min_cost_climbing(cost):
    def f(i):
        if i <= 1:
            return 0
        return min(f(i - 1) + cost[i - 1], f(i - 2) + cost[i - 2])
    return f(len(cost))
```

Time: `O(φⁿ)`. Space: `O(n)` depth.

#### Optimized solution

The same recurrence bottom-up with two rolling values.

```python
def min_cost_climbing(cost):
    two_back, one_back = 0, 0            # f(i - 2), f(i - 1) for i = 2
    for i in range(2, len(cost) + 1):
        two_back, one_back = one_back, min(one_back + cost[i - 1], two_back + cost[i - 2])
    return one_back
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Every route to position `i ≥ 2` has a last move, from `i − 1` or from `i − 2`, and pays the cost of the stair it leaves; the rest of the route is a route to that stair. So `f(i)` is the minimum over the two last moves of (best route to the previous stair + its cost), and induction on `i` proves it. Starting on stair 0 or 1 is free, which is exactly `f(0) = f(1) = 0`. Fuzzed against the plain recursion on 2,000 random arrays with `n ≤ 14`.

### House robber

- Level: easy
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-1d/#pr-dp-1d-house-robber

`a[i]` is the money in house `i` of a street. Robbing two adjacent houses triggers the alarm. Return the most money you can rob.

#### Examples

```text
a = [1, 2, 3, 1]
=> 4

a = [2, 7, 9, 3, 1]
=> 12
```

- Houses 0 and 2.
- Houses 0, 2 and 4.

#### Constraints

- `1 ≤ n ≤ 100`
- `0 ≤ a[i] ≤ 400`

#### Hints

1. "Up to i": `f(i)` = best from the first `i` houses. What are the options for house `i − 1`?
2. Skip it: `f(i − 1)`. Rob it: house `i − 2` is skipped, so `f(i − 2) + a[i − 1]`.
3. Only the last two values are needed.

#### Brute force

Try every subset of houses with no two adjacent.

```python
def rob(a):
    n, best = len(a), 0
    for mask in range(1 << n):
        if mask & (mask >> 1) == 0:      # no two adjacent bits
            best = max(best, sum(a[i] for i in range(n) if mask >> i & 1))
    return best
```

Time: `O(2ⁿ · n)`. Space: `O(1)`.

#### Optimized solution

Take/skip with two rolling values.

```python
def rob(a):
    prev, cur = 0, 0
    for x in a:
        prev, cur = cur, max(cur, prev + x)
    return cur
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

The proof in the deep section: an optimal plan for the first `i` houses either omits house `i − 1` (a plan for `i − 1` houses) or robs it and omits house `i − 2` (a plan for `i − 2` houses plus `a[i − 1]`); both kinds are valid plans, so the maximum of the two is optimal. `prev, cur` hold `f(i − 1), f(i)` and the tuple assignment uses old values. The bitmask brute force checks adjacency with `mask & (mask >> 1)`. Fuzzed on 3,000 random arrays with `n ≤ 12`.

### Coin change II: count the combinations

- Level: medium
- Patterns: 1D DP, Knapsack
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-1d/#pr-dp-1d-coin-change-ii

Given distinct coin values `coins` (each available in unlimited supply) and an `amount`, return the number of **combinations** of coins that sum to `amount`. Two combinations are the same if they use the same number of each coin, in any order.

#### Examples

```text
amount = 5, coins = [1, 2, 5]
=> 4

amount = 3, coins = [2]
=> 0

amount = 10, coins = [10]
=> 1
```

- 5; 2 + 2 + 1; 2 + 1 + 1 + 1; 1 + 1 + 1 + 1 + 1.

#### Constraints

- `1 ≤ coins.length ≤ 300`
- `1 ≤ coins[i] ≤ 5000`, all distinct
- `0 ≤ amount ≤ 5000`

#### Hints

1. Counting by "the last coin" counts 1 + 2 and 2 + 1 separately. You need each multiset once.
2. Decide the coins in a fixed order: how many of coin 0, then how many of coin 1, … State (coins considered, amount).
3. Roll it: for each coin (outer), for `a` from `c` upwards (inner), `w[a] += w[a - c]`.

#### Brute force

Recursively choose how many copies of each coin, in coin order.

```python
def change(amount, coins):
    def count(i, rest):
        if rest == 0:
            return 1
        if i == len(coins):
            return 0
        return sum(count(i + 1, rest - m * coins[i]) for m in range(rest // coins[i] + 1))
    return count(0, amount)
```

Time: exponential. Space: `O(k)` depth.

#### Optimized solution

Coins in the outer loop; each multiset is built in one coin order.

```python
def change(amount, coins):
    w = [1] + [0] * amount
    for c in coins:
        for a in range(c, amount + 1):
            w[a] += w[a - c]
    return w[amount]
```

Time: `O(amount · k)`. Space: `O(amount)`.

#### Why it works

Invariant: after processing coins `c₁ … cⱼ`, `w[a]` counts the multisets of those coins summing to `a`. Processing `cⱼ` with increasing `a` adds, to the multisets without `cⱼ` (already counted), those with at least one `cⱼ`: removing one copy leaves a multiset of `c₁ … cⱼ` summing to `a − cⱼ`, counted by the already updated `w[a - cⱼ]`. Disjoint groups, each multiset once. The brute force fixes the multiplicity of each coin in order, which is the same bijection, without memoization. Fuzzed on 2,000 random inputs (amount ≤ 25, up to 4 coins).

Swapping the loops computes ordered sequences instead (`[1, 2, 5]` at 5: 9). The answer can be large; Python integers are exact.

### Decode ways

- Level: medium
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-1d/#pr-dp-1d-decode-ways

A message of letters A–Z was encoded as digits with A = 1, B = 2, …, Z = 26. Given the digit string `s`, return the number of ways to decode it. A piece may not have a leading zero ("06" is not 6).

#### Examples

```text
s = "12"
=> 2

s = "226"
=> 3

s = "06"
=> 0
```

- AB (1 2) or L (12).
- BZ, VF, BBF.

#### Constraints

- `1 ≤ n ≤ 100`
- `s` contains only digits (it may start with 0)

#### Hints

1. State `f(i)` = number of decodings of the first `i` characters. What can the last letter's code be?
2. One digit, if it is not `0`; two digits, if they form a number from 10 to 26.
3. `f(0) = 1`. Roll two variables.

#### Brute force

Recursively peel off a one- or two-digit piece from the front.

```python
def num_decodings(s):
    def count(i):
        if i == len(s):
            return 1
        if s[i] == '0':
            return 0
        ways = count(i + 1)
        if i + 1 < len(s) and int(s[i:i + 2]) <= 26:
            ways += count(i + 2)
        return ways
    return count(0)
```

Time: `O(φⁿ)`. Space: `O(n)` depth.

#### Optimized solution

Prefix state, last piece of one or two digits, two rolling values.

```python
def num_decodings(s):
    two_back, one_back = 1, 1 if s[0] != '0' else 0     # f(0), f(1)
    for i in range(2, len(s) + 1):
        cur = 0
        if s[i - 1] != '0':
            cur += one_back
        if 10 <= int(s[i - 2:i]) <= 26:
            cur += two_back
        two_back, one_back = one_back, cur
    return one_back
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Each decoding of the first `i` digits ends with a letter whose code is the last one or two digits; the cases are disjoint (different lengths of the last piece) and exhaustive. A one-digit piece is valid iff it is not `0`; a two-digit piece iff it is 10 … 26 (which also excludes a leading zero). The rest is a decoding of the shorter prefix, so the counts add. The brute force works from the front (the first piece instead of the last), a different decomposition of the same set. Fuzzed on 3,000 random digit strings (digits biased towards 0, 1, 2, 6), length ≤ 14.

### Jump game VI

- Level: hard
- Patterns: 1D DP, Monotonic queue
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-1d/#pr-dp-1d-jump-game-vi

You start at index 0 of `nums`. In one move you jump forward between 1 and `k` indices (staying inside the array). Your score is the sum of `nums[j]` over every index `j` you visit, including 0 and `n − 1`. Return the maximum score on reaching index `n − 1`.

#### Examples

```text
nums = [1, -1, -2, 4, -7, 3], k = 2
=> 7

nums = [10, -5, -2, 4, 0, 3], k = 3
=> 17

nums = [1, -5, -20, 4, -1, 3, -6, -3], k = 2
=> 0
```

- 0 → 1 → 3 → 5: 1 − 1 + 4 + 3.
- 0 → 3 → 5: 10 + 4 + 3.

#### Constraints

- `1 ≤ n, k ≤ 10⁵`
- `−10⁴ ≤ nums[i] ≤ 10⁴`

#### Hints

1. State `f(i)` = best score of a path from 0 ending at `i`. Which indices could the previous jump start from?
2. `f(i) = nums[i] + max(f(i − k … i − 1))`. Direct: `O(n k)`, too slow for `10⁵ × 10⁵`.
3. The max is over a sliding window of `f`. Keep a deque of indices with decreasing `f`; pop the front when it leaves the window, pop the back while it is `≤ f(i)`.

#### Brute force

Try every jump sequence recursively (no memo).

```python
def max_result(nums, k):
    n = len(nums)
    def best_from(i):
        if i == n - 1:
            return nums[i]
        return nums[i] + max(best_from(j) for j in range(i + 1, min(n, i + k + 1)))
    return best_from(0)
```

Time: exponential. Space: `O(n)` depth.

#### Optimized solution

"Ending at i" DP with a monotonic deque for the window maximum.

```python
from collections import deque

def max_result(nums, k):
    f = [0] * len(nums)
    f[0] = nums[0]
    window = deque([0])
    for i in range(1, len(nums)):
        if window[0] < i - k:
            window.popleft()
        f[i] = nums[i] + f[window[0]]
        while window and f[window[-1]] <= f[i]:
            window.pop()
        window.append(i)
    return f[-1]
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**DP.** A path ending at `i > 0` has a previous index `j ∈ [i − k, i − 1]`, and its score is (score of the path to `j`) + `nums[i]`; the best is `nums[i] + max f(j)` over that window. Induction on `i`.

**Deque.** Invariant before computing `f(i)`: the deque lists, by increasing index, the window indices not dominated by a later index with `f ≥` theirs, so their `f` values strictly decrease and the front is the window maximum. The back rule removes exactly the indices that `i` dominates (they leave the window before `i` and are no better), and the front rule removes the one index that falls out. Each index is pushed and popped at most once: `O(n)`. Measured at `n = 10⁵`: 43.7 s for the slice maximum at `k = 10⁴`, 0.079 s with the deque. Fuzzed against the exhaustive recursion on 2,000 random inputs (`n ≤ 10`) and against the `O(n k)` DP on 300 inputs with `n ≤ 300`.

### Maximum product subarray

- Level: interview
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-1d/#pr-dp-1d-max-product

Return the largest product of a non-empty contiguous subarray of the integer array `a`. Values may be negative or zero.

#### Examples

```text
a = [2, 3, -2, 4]
=> 6

a = [-2, 0, -1]
=> 0

a = [-2, 3, -4]
=> 24
```

- [2, 3].
- The whole array.

#### Constraints

- `1 ≤ n ≤ 2 × 10⁴`
- `−10 ≤ a[i] ≤ 10`

#### Hints

1. Contiguous: "ending at i". Is the largest product ending at `i − 1` enough to find the largest ending at `i`?
2. Not when `a[i] < 0`: then the smallest (most negative) product ending at `i − 1` gives the largest.
3. Track `hi` and `lo`; candidates `a[i]`, `hi · a[i]`, `lo · a[i]`; update both from the old values.

#### Brute force

Multiply out every subarray.

```python
def max_product(a):
    best = a[0]
    for i in range(len(a)):
        p = 1
        for j in range(i, len(a)):
            p *= a[j]
            best = max(best, p)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Largest and smallest product ending at `i`, updated together.

```python
def max_product(a):
    hi = lo = best = a[0]
    for x in a[1:]:
        hi, lo = max(x, hi * x, lo * x), min(x, hi * x, lo * x)
        best = max(best, hi)
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

The products of subarrays ending at `i − 1` lie between `lo(i − 1)` and `hi(i − 1)`, and multiplying by `a[i]` is monotone (increasing, decreasing or constant), so the extremes of the products `p · a[i]` are attained at those two endpoints. With the length-1 subarray `a[i]`, the three candidates contain both the largest and the smallest product ending at `i`. Both new values are computed in one tuple assignment from the old pair. The maximum-only version fails on `[-2, 3, -4]` (3 vs 24). Fuzzed against the `O(n²)` brute force on 3,000 random arrays with values in `[−4, 4]` including zeros.

Next chapter: [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md)
