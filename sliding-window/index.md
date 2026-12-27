---
title: "Sliding Window"
description: "Sliding window templates for fixed, longest and shortest windows, counting windows, and when the technique fails. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/sliding-window/
chapter: 38
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["two-pointers","hash-map-patterns"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Sliding Window

Fixed and variable windows over contiguous ranges.

Chapter 38 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise a sliding-window problem: a **contiguous** subarray or substring, a condition on its contents, and a request for the longest, the shortest, or the number of such ranges.
- Maintain a **fixed-size** window's sum or letter counts in `O(1)` per step instead of recomputing it.
- Apply the **longest** template (grow right, shrink while invalid) and the **shortest** template (grow right, shrink while valid), and prove each correct from the right **monotonicity** property.
- Prove the `O(n)` running time with the amortized argument: each pointer moves at most `n` times in total.
- Count valid windows with `r − l + 1` per step, and count **exactly** `k` as `atMost(k) − atMost(k − 1)`.
- Explain why windows fail with negative numbers and for window maxima, and what to use instead; understand the never-shrinking window. [Advanced]

**Builds on:**

- [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md): You need same-direction pointers with an invariant, and the habit of justifying each move by showing that the candidates it discards cannot be answers.
- [Hash Map Patterns: Counting, Lookup, Grouping](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md): You need frequency maps updated one item at a time, and the rule that a key whose count drops to 0 must be deleted when `len(counts)` stands for "number of distinct values".

## Introduction

A train passes a platform, and you see exactly five carriages through the window at a time. To know how many passengers are in view, you do not recount all five carriages each time the train moves: one carriage leaves on the left, one enters on the right, so you subtract one number and add one. A **sliding window** is that idea for arrays and strings: a contiguous range `a[l..r]` whose summary (a sum, a set of counts) is updated as its ends move, instead of being recomputed.

There are `n(n + 1)/2` contiguous ranges in an array of length `n`, so checking each one is at least `O(n²)`, and `O(n³)` if each check rescans the range. A window visits them in a disciplined order: the right end moves forward one step at a time, and the left end only ever moves forward too. Each end moves at most `n` times, so the whole scan is `O(n)`. Why it is allowed to skip most ranges is the interesting part, and it depends on one property of the condition: **monotonicity**.

**Predict:** In `"abcabcbb"`, what is the length of the longest substring with no repeated character?

**Answer:** 3. **3** (`"abc"`, `"bca"`, `"cab"`). The window grows while its characters are distinct; when a repeat enters, the left end jumps past the earlier copy. Practice problem 3 proves that this never misses the answer.

## What makes a problem a window problem

Three signals together point to a window:

- **Contiguous:** "subarray", "substring", "consecutive", "window of size `k`". Subsequences (which may skip items) are not windows; they are usually [Dynamic Programming](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md).
- **A condition on the contents** that can be updated when one item enters or leaves: a sum, counts of characters, the number of distinct values, the number of zeros.
- **An extreme or a count:** the longest or shortest range satisfying the condition, or how many ranges satisfy it, or the best value over all ranges of a fixed length.

| kind | size | what moves | example |
| --- | --- | --- | --- |
| fixed | exactly `k` | `r` advances; `l = r − k + 1` follows | maximum sum of `k` consecutive items, anagram positions |
| longest | variable | `r` advances; `l` advances **while the window is invalid** | longest substring without repeats, at most `k` distinct |
| shortest | variable | `r` advances; `l` advances **while the window is valid** | shortest subarray with sum ≥ target, minimum window substring |
| counting | variable | as for longest; add `r − l + 1` per step | subarrays with product < `k`, exactly `k` distinct |

## Fixed-size windows

For a window of exactly `k` items, the summary of `a[r − k + 1 .. r]` is obtained from that of the previous window by adding `a[r]` and removing `a[r − k]` (listing 1). Each step is `O(1)`, so all `n − k + 1` windows cost `O(n)` instead of `O(nk)`.

Measured in CPython. The slice-and-sum version runs its inner loop in C, so it looks fine for small `k`, but its cost grows with `k`; the sliding version does not depend on `k` at all.

| maximum sum of `k` consecutive items, `n = 10⁵` | `k = 10` | `k = 1000` |
| --- | --- | --- |
| `max(sum(a[i:i + k]) for i in …)`, `O(nk)` | 0.09 s | 1.91 s |
| sliding sum (listing 1), `O(n)` | 0.025 s | 0.025 s |

**Counts in a fixed window.** To find every position where a window of `s` is an anagram of `p` (listing 2), keep the letter counts of the current window and compare them with those of `p`. Comparing two 26-slot arrays costs 26 steps per window, which is `O(26n)`, fine. A sharper method keeps one extra number, `matched` = how many of the 26 letters have equal counts in the window and in `p`; each entering or leaving letter changes one count and therefore changes `matched` by at most one, so each step is `O(1)` and the window is an anagram exactly when `matched == 26`.

## The longest valid window

Many window conditions have this property: **if a window is valid, every window inside it is valid too** ("at most `k` distinct values", "no repeated character", "at most `k` zeros", "sum ≤ `S` with non-negative items"). Call such a condition **shrink-safe**. For a shrink-safe condition, the longest valid window is found by this template (listing 3):

```python
l = 0
for r in range(len(a)):
    add a[r] to the window
    while the window a[l..r] is invalid:
        remove a[l] from the window
        l += 1
    best = max(best, r - l + 1)
```

> **Why the template finds the longest window**
>
> For each end `r`, let `mᵣ` be the **smallest** start such that `a[mᵣ..r]` is valid (if no non-empty window ending at `r` is valid, `mᵣ = r + 1`, the empty window). **Claim:** after the `while` loop at step `r`, `l` `= mᵣ`. Then `r − l + 1` is the length of the longest valid window ending at `r`, and the maximum over all `r` is the answer.
>
> **Step 1, the starts never go backwards: `mᵣ₋₁ ≤ mᵣ`.** If `a[i..r]` is valid, then its sub-window `a[i..r − 1]` is valid (shrink-safe), so `i ≥ mᵣ₋₁`. Applying this to `i = mᵣ` gives `mᵣ ≥ mᵣ₋₁`. (If `mᵣ = r + 1` the inequality holds trivially, since `mᵣ₋₁ ≤ r`.)
>
> **Step 2, induction.** Before step `r`, `l` `= mᵣ₋₁ ≤ mᵣ` (with `m₋₁ = 0`). The `while` loop moves `l` forward while `a[l..r]` is invalid. Every start below `mᵣ` is invalid by the definition of `mᵣ`, so the loop does not stop before `mᵣ`; and it stops at `mᵣ` because `a[mᵣ..r]` is valid. So `l` `= mᵣ`. Skipping the starts below `mᵣ₋₁` was safe because Step 1 showed none of them can be valid for any later end. ∎

> **Why it is O(n): an amortized argument**
>
> The `while` loop can run many times in one step, so a single step is not `O(1)`. But `l` only increases, never beyond `n`, so the `while` loop body runs at most `n` times **in total** over the whole scan. With the `n` steps of `r`, the scan does at most `2n` add/remove operations: `O(n)` when each add, remove and validity test is `O(1)` (as with counts in a hash map). This is the same aggregate argument as in [Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md): bound the total, not each step.

**Jumping instead of stepping.** When the invalidity has a known cause, `l` can jump. For "no repeated character", the window becomes invalid only when `a[r]` repeats an item inside it, and the first valid start is one past that earlier copy: store the last index of each item and set `l = max(l, last[a[r]] + 1)` (practice problem 3). The `max` matters: an earlier copy left of `l` is outside the window and must not pull `l` back.

## The shortest valid window

Other conditions have the opposite property: **if a window is valid, every window containing it is valid too** ("sum ≥ target with positive items", "contains every character of `t`", "at least `k` distinct"). Call such a condition **grow-safe**. For the shortest valid window, shrink **while the window is valid**, recording each valid length before shrinking (listing 4):

```python
l = 0
for r in range(len(a)):
    add a[r] to the window
    while the window a[l..r] is valid:
        best = min(best, r - l + 1)
        remove a[l] from the window
        l += 1
```

> **Why the template finds the shortest window**
>
> For each end `r`, let `Mᵣ` be the **largest** start with `a[Mᵣ..r]` valid, if there is one. By grow-safety every start `i ≤ Mᵣ` is valid too, so the shortest valid window ending at `r` has length `r − Mᵣ + 1`. **The largest start never goes backwards:** for an earlier end `r′ < r` with a valid window, `a[Mᵣ′..r]` contains the valid `a[Mᵣ′..r′]`, so it is valid and `Mᵣ ≥ Mᵣ′`.
>
> **What the loop does at step `r`.** Before the step, `l` is `Mᵣ′ + 1` for the latest earlier end `r′` that had a valid window (or 0 if none had), so `l` `≤ Mᵣ + 1`. If `l` `≤ Mᵣ`, the loop passes through the valid starts `l, …, Mᵣ`, recording each length, the last being `r − Mᵣ + 1`, and stops at `Mᵣ + 1`, which is invalid by maximality. If `l` `= Mᵣ + 1`, nothing is recorded at this step, but then `Mᵣ = Mᵣ′` and the window `a[Mᵣ..r′]`, which is shorter, was recorded at step `r′`. Either way, for every end the shortest valid window ending there is recorded or beaten by a recorded one, so the minimum is correct. The amortized argument gives `O(n)`. ∎

## Counting windows, and exactly k

**Counting with a shrink-safe condition.** After the longest template's `while` loop at step `r`, the valid windows ending at `r` are exactly those starting at `mᵣ, mᵣ + 1, …, r`: there are `r − l + 1` of them. Adding that number at every step counts all valid windows in `O(n)`, even though there can be `Θ(n²)` of them (listing 5 counts subarrays with product less than `k`).

**Exactly `k`.** "Exactly `k` distinct values" is neither shrink-safe (a sub-window can have fewer) nor grow-safe (a larger window can have more), so no single window handles it. But "at most `k`" is shrink-safe, and a window has exactly `k` distinct values iff it has at most `k` but not at most `k − 1`. The windows with at most `k − 1` are a subset of those with at most `k`, so:

```text
exactly(k) = atMost(k) − atMost(k − 1)
```

Two linear scans; the same trick counts subarrays with exactly `k` odd numbers, or with sum exactly `S` when all items are non-negative.

## When a window does not work

Both templates rely on a monotone condition. A condition on sums is monotone only when every item has the same sign: adding a positive item can only increase the sum. With negative items, removing an item from the left may increase the sum, so neither template's skipping is justified.

> **Shortest subarray with sum ≥ 5 in [1, −1, 5]**
>
> The shortest template reads 1 (sum 1), −1 (sum 0), 5 (sum 5 ≥ 5: record length 3, remove 1, sum 4 < 5, stop). It answers 3. But `[5]` alone has sum 5: the answer is **1**. Removing the 1 made the window invalid, and the template stopped, but removing the −1 as well would have made it valid again (listing 6 runs both). With negatives, use [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md): a subarray sum is a difference of two prefix sums, and the shortest one with sum ≥ target is found in `O(n)` with a monotonic deque of prefix sums ([Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md)), or in `O(n log n)` with binary search.

- **Exact sums with negatives** ("count subarrays with sum `k`") are prefix sums with a hash map ([Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md) solved it), not windows.
- **The maximum of every window of size `k`** cannot be updated in `O(1)` by subtracting: when the maximum leaves, the new maximum is unknown. A heap gives `O(n log n)` ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)); a monotonic deque gives `O(n)` ([Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md)).
- **Non-contiguous selections** (subsequences, subsets) are not windows at all.

**Real uses:** rate limiters (requests in the last 60 seconds), moving averages in monitoring and finance, TCP's sliding window of unacknowledged packets, rolling checksums in `rsync` and in [Rabin-Karp](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md) string matching, and streaming analytics over time windows.

## The never-shrinking window

*Advanced/Optional*

When only the **length** of the longest valid window is wanted, the window does not have to shrink to validity: it is enough that it never gets shorter. Replace the `while` with an `if`: when the window is invalid, move `l` forward by one, so the length stays the same as before the step. The window then slides at its current length until a valid window one longer appears, and the final length is the answer.

This matters for **longest repeating character replacement** (practice problem 6): a window can be turned into one repeated letter with at most `k` changes iff `length − (count of its most frequent letter) ≤ k`. Keeping the exact maximum count as the window shrinks needs a scan of the 26 counts. The never-shrinking version keeps `maxf`, the largest count ever seen, and **never decreases it**, even when it is stale. That looks wrong, but it is not: the window only grows when a count reaches a new maximum, and the proof in practice problem 6 shows the reported length is exactly the answer. It is a good example of an invariant that is weaker than "the window is valid" and still strong enough.

## See it

*Interactive figure on the page: The three window kinds, step by step. Before each step, predict which pointer moves next. In *Longest valid*, try the many-shrinks example: one step of `r` can move `l` several times, yet the total number of pointer moves never exceeds `2n`. In *Shortest valid*, the negatives example shows the template returning a wrong answer.*

```text
array: [2, 1, 5, 1, 3, 2]
l -> index 1
r -> index 3
highlighted indexes: 1, 2, 3
```

A fixed window of size 3 over `[2, 1, 5, 1, 3, 2]`, at `l = 1`, `r = 3`: `[1, 5, 1]`, sum 7. At the next step `a[1] = 1` leaves and `a[4] = 3` enters: `7 − 1 + 3 = 9`, the maximum.

```text
array: [e, c, e, b, a]
l -> index 0
r -> index 2
highlighted indexes: 0, 1, 2
```

Longest window with at most 2 distinct characters in `"eceba"`: `"ece"` (`l = 0`, `r = 2`). When `b` enters, the window has 3 distinct characters and `l` moves until one of them is gone (to `l = 2`, window `"eb"`).

```text
array: [2, 3, 1, 2, 4, 3]
l -> index 4
r -> index 5
highlighted indexes: 4, 5
```

Shortest subarray with sum ≥ 7 in `[2, 3, 1, 2, 4, 3]`: the window shrinks while it is still valid, ending with `[4, 3]` (length 2).

## The code

### Listing 1: Maximum sum of k consecutive items

```python
def max_window_sum(a, k):
    """Largest sum of a[i..i + k - 1]; requires 1 <= k <= len(a)."""
    window = sum(a[:k])                # the first window
    best = window
    for r in range(k, len(a)):
        window += a[r] - a[r - k]      # a[r] enters, a[r - k] leaves
        best = max(best, window)
    return best

print(max_window_sum([2, 1, 5, 1, 3, 2], 3))   # 9
print(max_window_sum([-3, -1, -2], 2))         # -3
```

- Lines 3–4: Compute the first window directly (`O(k)`). Initialising `best` from it, not from 0, keeps all-negative inputs correct.
- Lines 5–7: The window ending at `r` is `a[r − k + 1 .. r]`. It differs from the previous one by one item at each end: `O(1)` per step, `O(n)` in total.

### Listing 2: All anagram positions with an O(1) match counter

```python
def find_anagrams(s, p):
    """Start indices i such that s[i:i + len(p)] is an anagram of p (lowercase)."""
    k = len(p)
    if k > len(s):
        return []
    need, have = [0] * 26, [0] * 26
    for ch in p:
        need[ord(ch) - 97] += 1
    matched = 26                       # letters whose counts agree (all 0 now)
    for i in range(26):
        if need[i] != 0:
            matched -= 1

    def change(i, delta):
        nonlocal matched
        if have[i] == need[i]:
            matched -= 1               # was equal, is about to differ
        have[i] += delta
        if have[i] == need[i]:
            matched += 1               # now equal

    out = []
    for r, ch in enumerate(s):
        change(ord(ch) - 97, +1)       # s[r] enters
        if r >= k:
            change(ord(s[r - k]) - 97, -1)   # s[r - k] leaves
        if r >= k - 1 and matched == 26:
            out.append(r - k + 1)
    return out

print(find_anagrams('cbaebabacd', 'abc'))   # [0, 6]
print(find_anagrams('abab', 'ab'))          # [0, 1, 2]
```

- Lines 6–12: `need` holds the counts of `p`; `matched` counts the letters whose window count equals their `need`. With an empty window, exactly the letters not in `p` match.
- Lines 14–20: Changing one count can only break or create one match. Test before and after the change: an equal count that changes stops matching; a count that becomes equal starts matching.
- Lines 23–28: Each step adds one letter and, once the window has `k` letters, removes one, so the window is always `s[r − k + 1 .. r]`. All 26 counts agree exactly when it is an anagram. `O(1)` per step, `O(n + m)` in total.

### Listing 3: Longest window with at most k distinct values

```python
from collections import Counter

def longest_at_most_k(a, k):
    counts = Counter()
    l = best = 0
    for r, x in enumerate(a):
        counts[x] += 1                 # a[r] enters
        while len(counts) > k:         # invalid: shrink until valid again
            counts[a[l]] -= 1
            if counts[a[l]] == 0:
                del counts[a[l]]       # keep len(counts) == distinct values
            l += 1
        best = max(best, r - l + 1)    # longest valid window ending at r
    return best

print(longest_at_most_k('eceba', 2))           # 3 ("ece")
print(longest_at_most_k([1, 2, 1, 2, 3], 2))   # 4
```

- Line 7: Add the new item. The condition "at most `k` distinct" is shrink-safe: removing items never adds a distinct value.
- Lines 8–12: Shrink while invalid. Deleting zero counts keeps `len(counts)` equal to the number of distinct values in the window; without it, `len` would never decrease.
- Line 13: After the loop, `l` is the smallest valid start for this `r` (section D proof), so `r − l + 1` is the longest valid window ending here. `l` only increases: `O(n)` in total.

### Listing 4: Shortest subarray with sum at least target (positive items)

```python
def min_len_at_least(a, target):
    """Length of the shortest subarray with sum >= target, or 0. Items must be > 0."""
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x
        while window >= target:        # valid: record, then try a shorter one
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return 0 if best == float('inf') else best

print(min_len_at_least([2, 3, 1, 2, 4, 3], 7))   # 2: [4, 3]
print(min_len_at_least([1, 1, 1], 5))            # 0
```

- Line 6: With positive items, a longer window has a larger sum: "sum ≥ target" is grow-safe.
- Lines 7–10: Record before removing, then shrink. The loop stops one past the largest valid start for this `r`, having recorded the shortest valid window ending at `r`.
- Line 11: `inf` means no window was ever valid. `O(n)`: `l` and `r` each advance at most `n` times.

### Listing 5: Count subarrays with product less than k

```python
def count_product_less(a, k):
    """Number of contiguous subarrays with product < k. Items are positive integers."""
    if k <= 1:
        return 0                       # every product is >= 1
    l, prod, count = 0, 1, 0
    for r, x in enumerate(a):
        prod *= x
        while prod >= k:               # shrink-safe: sub-windows have smaller products
            prod //= a[l]
            l += 1
        count += r - l + 1             # a[l..r], a[l+1..r], ..., a[r..r]
    return count

print(count_product_less([10, 5, 2, 6], 100))   # 8
```

- Lines 3–4: With `k ≤ 1` no product of positive integers qualifies, and the `while` loop would run `l` past `r`.
- Lines 8–10: Integer division undoes the multiplication exactly. With `k > 1`, a single item that is `≥ k` empties the window (`l = r + 1`, `prod = 1`), which is correct: no window ends there.
- Line 11: Every start from `l` to `r` gives a valid window ending at `r`: `r − l + 1` of them. Summing gives all valid subarrays without listing them.

### Listing 6: Why negatives break the shortest template

```python
def window_answer(a, target):
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x
        while l <= r and window >= target:
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return best

def true_answer(a, target):
    n = len(a)
    return min((j - i + 1 for i in range(n) for j in range(i, n)
                if sum(a[i:j + 1]) >= target), default=float('inf'))

print(window_answer([1, -1, 5], 5), true_answer([1, -1, 5], 5))   # 3 1
```

- Lines 1–10: The shortest template from listing 4 (with a guard so `l` cannot pass `r`).
- Lines 12–15: Brute force over all `O(n²)` subarrays.
- Line 17: After recording length 3 and removing the 1, the sum is 4: invalid, so the template stops. Removing the −1 too would give `[5]`, valid with length 1. The condition is not grow-safe when items can be negative.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| fixed window of size `k`, `O(1)` summary update | – | – | `O(n)` | `O(1)` (sum) or `O(σ)` (counts) | One add and one remove per step; versus `O(nk)` for recomputing each window. |
| longest / shortest / counting template | `O(n)` | `O(n)` | `O(n)` | `O(d)` for `d` distinct values in the window | Amortized: `l` and `r` each increase at most `n` times, so at most `2n` add/remove operations, each `O(1)` expected with a hash map. |
| exactly `k` by subtraction | – | – | `O(n)` | `O(d)` | Two counting scans. |
| brute force over all windows | – | – | `O(n²)` with incremental updates, `O(n³)` recomputing | `O(d)` | `n(n + 1)/2` windows. |
| shortest sum ≥ target **with negatives** | – | – | `O(n)` with prefix sums and a monotonic deque | `O(n)` | The window templates are wrong here; see section D. |

**Theory against practice.** The `O(n)` bound counts window operations; their cost depends on the summary. A running sum is a few nanoseconds per step; a `Counter` with deletions is a few hash operations. Measured: the at-most-`k`-distinct counting scan over `10⁶` integers took 1.1 s in CPython, and the longest-without-repeats window over 20,000 items took 0.007 s against 0.217 s for the brute force that restarts at every position.

## Worked examples

### A fixed window, step by step

Run listing 1 on `[2, 1, 5, 1, 3, 2]` with `k = 3`.

**Step 1.** First window `[2, 1, 5]`: sum 8, best 8.

```text
array: [2, 1, 5, 1, 3, 2]
l -> index 0
r -> index 2
highlighted indexes: 0, 1, 2
```

**Step 2.** `r = 3`: 1 enters, 2 leaves: `8 + 1 − 2 = 7`.

```text
array: [2, 1, 5, 1, 3, 2]
l -> index 1
r -> index 3
highlighted indexes: 1, 2, 3
```

**Step 3.** `r = 4`: 3 enters, 1 leaves: `7 + 3 − 1 = 9`, best 9.

```text
array: [2, 1, 5, 1, 3, 2]
l -> index 2
r -> index 4
highlighted indexes: 2, 3, 4
```

**Step 4.** `r = 5`: 2 enters, 5 leaves: `9 + 2 − 5 = 6`. Answer **9**: four windows, each updated in two arithmetic operations.

```text
array: [2, 1, 5, 1, 3, 2]
l -> index 3
r -> index 5
highlighted indexes: 3, 4, 5
```

**Takeaway:** A fixed window costs one add and one remove per step, whatever `k` is.

### Longest window with at most 2 distinct characters

Run listing 3 on `"eceba"` with `k = 2` and show `l` after every step.

**Step 1.** `r = 0, 1, 2` (`e`, `c`, `e`): counts `{e: 2, c: 1}`, 2 distinct, valid. `l = 0`, best 3.

```text
array: [e, c, e, b, a]
l -> index 0
r -> index 2
highlighted indexes: 0, 1, 2
```

**Step 2.** `r = 3` (`b`): 3 distinct. Remove `e` (count 1), `l = 1`: still 3. Remove `c` (count 0, deleted), `l = 2`: `{e: 1, b: 1}`, valid. Length 2.

```text
array: [e, c, e, b, a]
l -> index 2
r -> index 3
highlighted indexes: 2, 3
```

**Step 3.** `r = 4` (`a`): 3 distinct. Remove `e` (deleted), `l = 3`: `{b: 1, a: 1}`, valid. Length 2. Answer **3**.

```text
array: [e, c, e, b, a]
l -> index 3
r -> index 4
highlighted indexes: 3, 4
```

**Step 4.** **What was skipped:** no window starting at 0 or 1 was examined for `r ≥ 3`. Each of them contains `c`, `e` and `b`, so each is invalid, and Step 1 of the proof says exactly this: a start that is invalid for one end stays invalid for every later end.

**Takeaway:** The left end only moves forward; the starts it passes are invalid for every later end as well.

### Shortest subarray with sum at least 7

Run listing 4 on `[2, 3, 1, 2, 4, 3]` with target 7.

**Step 1.** `r = 0 … 2`: sums 2, 5, 6, all below 7. `r = 3`: sum 8 ≥ 7: record 4 (`[2, 3, 1, 2]`), remove 2: sum 6, `l = 1`, stop.

```text
array: [2, 3, 1, 2, 4, 3]
l -> index 0
r -> index 3
highlighted indexes: 0, 1, 2, 3
```

**Step 2.** `r = 4`: sum 10: record 4 (`[3, 1, 2, 4]`), remove 3: 7 ≥ 7: record 3 (`[1, 2, 4]`), remove 1: 6, `l = 3`, stop.

```text
array: [2, 3, 1, 2, 4, 3]
l -> index 2
r -> index 4
highlighted indexes: 2, 3, 4
```

**Step 3.** `r = 5`: sum 9: record 3 (`[2, 4, 3]`), remove 2: 7: record **2** (`[4, 3]`), remove 4: 3, `l = 5`, stop.

```text
array: [2, 3, 1, 2, 4, 3]
l -> index 4
r -> index 5
highlighted indexes: 4, 5
```

**Step 4.** Answer **2**. `l` advanced 5 times and `r` 6 times: 11 moves for 21 possible subarrays, and the gap grows with `n`.

**Takeaway:** For a grow-safe condition, shrink while valid and record before each shrink.

### Exactly k distinct by subtraction

Count subarrays of `[1, 2, 1, 2, 3]` with exactly 2 distinct values.

**Step 1.** **At most 2**, adding `r − l + 1` per step: `r = 0…3` keep `l = 0` (values 1 and 2 only): 1 + 2 + 3 + 4. At `r = 4` (value 3), `l` moves to 3 (window `[2, 3]`): + 2. Total **12**.

**Step 2.** **At most 1**: every window is a single run of equal values; here no two neighbours are equal, so `l = r` each time: 1 + 1 + 1 + 1 + 1 = **5**.

**Step 3.** **Exactly 2** = 12 − 5 = **7**: `[1, 2]`, `[2, 1]`, `[1, 2]`, `[2, 3]`, `[1, 2, 1]`, `[2, 1, 2]`, `[1, 2, 1, 2]`. Checking by hand confirms 7.

**Step 4.** **Why not one window?** A window that is "exactly 2" can lose a value when shrunk (`[1, 2]` → `[2]`) and gain one when grown, so neither template's skipping argument applies.

**Takeaway:** When a condition is not monotone, express it as the difference of two monotone ones.

## Mistakes and edge cases

### Shrinking with if instead of while

In the longest and shortest templates, one removal may not restore (or break) validity: `"abcc"` with "no repeats" needs `l` to move from 0 to 3. An `if` leaves an invalid window and reports a wrong length. (The never-shrinking window uses `if` on purpose, and needs its own proof.)

### Leaving zero counts in the map

After `counts[x] -= 1` reaches 0, `x` is still a key, so `len(counts)` overstates the number of distinct values and the "at most `k` distinct" loop never stops shrinking correctly. Delete the key at 0, or keep a separate `distinct` counter.

### Letting the left end move backwards

In the last-index version of "no repeated character", `l = last[x] + 1` without `max(l, …)` moves `l` back when the earlier copy of `x` is already left of the window. `"abba"`: at the final `a`, `last[a] = 0`, and `l` would drop from 2 to 1, giving the invalid window `"bba"`.

### "Any subarray-sum problem is a window problem"

Only when the condition is monotone, which for sums means non-negative (or non-positive) items. `[1, −1, 5]` with target 5 makes the shortest template answer 3 instead of 1. Exact sums and sums with negatives belong to prefix sums.

### Windows larger than the input, k = 0, empty windows

- Fixed window with `k > n`: no window exists; return an empty result before computing `sum(a[:k])`.
- "At most 0 distinct": only the empty window is valid; the template correctly reports 0 because `l` overtakes `r`.
- Product less than `k ≤ 1`: return 0 before the loop, or `l` runs past `r` with `prod` divided by items not in the window.
- Initialise maxima from the first window, not from 0, when all values may be negative.

### Not stating which property makes the window valid

Say it out loud: "the condition is shrink-safe, so the left end never needs to move back, and each pointer moves at most `n` times: `O(n)`." Interviewers probe exactly this, often by adding negative numbers to the input and asking whether the solution still works.

## Summary

- **Signals:** contiguous range + a condition on its contents that updates in `O(1)` when one item enters or leaves + longest, shortest, count, or best of fixed size.
- **Fixed window:** add `a[r]`, remove `a[r − k]`: `O(n)` regardless of `k` (measured 0.025 s vs 1.9 s for `k = 1000`). A match counter compares 26 counts in `O(1)`.
- **Longest** (shrink-safe condition: sub-windows of valid windows are valid): grow `r`, shrink `l` **while invalid**, record `r − l + 1`. `l` is the smallest valid start, which never moves back.
- **Shortest** (grow-safe condition: super-windows of valid windows are valid): grow `r`, **while valid** record then shrink.
- **Amortized `O(n)`:** `l` and `r` each move at most `n` times in total, whatever the inner loops look like.
- **Counting:** add `r − l + 1` per step (shrink-safe). **Exactly `k`** = atMost(`k`) − atMost(`k − 1`).
- **Not a window:** sums with negatives, exact sums (prefix sums + hash map), window maxima (monotonic deque), subsequences (DP). Counterexample: `[1, −1, 5]`, target 5.
- **Never-shrinking window** [Advanced]: when only the maximum length matters, slide instead of shrinking; a stale maximum count is safe (longest repeating replacement).

### Templates

#### Fixed window of size k

```python
def fixed_window(a, k):
    window = sum(a[:k])
    best = window
    for r in range(k, len(a)):
        window += a[r] - a[r - k]
        best = max(best, window)
    return best
```

#### Longest valid window (shrink-safe condition)

```python
from collections import Counter

def longest(a, k):
    counts, l, best = Counter(), 0, 0
    for r, x in enumerate(a):
        counts[x] += 1                 # add a[r]
        while len(counts) > k:         # invalid: shrink
            counts[a[l]] -= 1
            if counts[a[l]] == 0:
                del counts[a[l]]
            l += 1
        best = max(best, r - l + 1)    # for counting: total += r - l + 1
    return best
```

#### Shortest valid window (grow-safe condition)

```python
def shortest(a, target):
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x                    # add a[r]
        while window >= target:        # valid: record, then shrink
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return 0 if best == float('inf') else best
```

## Practice problems

### Maximum average of k consecutive items

- Level: beginner
- Patterns: Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/sliding-window/#pr-sliding-window-max-average

Given integers `nums` and `k` (`1 ≤ k ≤ n`), return the maximum average of any `k` consecutive items.

#### Examples

```text
nums = [1, 12, -5, -6, 50, 3], k = 4
=> 12.75

nums = [5], k = 1
=> 5.0
```

- `(12 − 5 − 6 + 50) / 4`.

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`
- `−10⁴ ≤ nums[i] ≤ 10⁴`

#### Hints

1. The largest average is the largest sum divided by `k`.
2. Recomputing every window's sum costs `O(nk)`.
3. Slide: add the item entering, subtract the item leaving.

#### Brute force

Sum every window from scratch.

```python
def find_max_average(nums, k):
    return max(sum(nums[i:i + k]) for i in range(len(nums) - k + 1)) / k
```

Time: `O(nk)`. Space: `O(k)` for the slice.

#### Optimized solution

Sliding sum; divide once at the end.

```python
def find_max_average(nums, k):
    window = sum(nums[:k])
    best = window
    for r in range(k, len(nums)):
        window += nums[r] - nums[r - k]
        best = max(best, window)
    return best / k
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

All windows have the same length `k`, so the one with the largest sum has the largest average, and dividing once at the end avoids rounding in the loop. The window ending at `r` is `nums[r − k + 1 .. r]`; its sum equals the previous window's sum plus `nums[r]` minus `nums[r − k]`, so after each update `window` is the exact sum of the current window. Every one of the `n − k + 1` windows is visited once.

### Most vowels in a substring of length k

- Level: easy
- Patterns: Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/sliding-window/#pr-sliding-window-max-vowels

Given a lowercase string `s` and `k`, return the largest number of vowels (`a e i o u`) in any substring of length `k`.

#### Examples

```text
s = "abciiidef", k = 3
=> 3

s = "leetcode", k = 3
=> 2
```

- `"iii"`.

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`

#### Hints

1. The summary of a window is just one number: its vowel count.
2. When the window slides, only the entering and leaving characters can change the count.
3. Stop early if the count reaches `k`.

#### Brute force

Count vowels in every window.

```python
def max_vowels(s, k):
    vowels = set('aeiou')
    return max(sum(ch in vowels for ch in s[i:i + k]) for i in range(len(s) - k + 1))
```

Time: `O(nk)`. Space: `O(k)`.

#### Optimized solution

Fixed window with a running vowel count.

```python
def max_vowels(s, k):
    vowels = set('aeiou')
    count = sum(ch in vowels for ch in s[:k])
    best = count
    for r in range(k, len(s)):
        count += (s[r] in vowels) - (s[r - k] in vowels)
        best = max(best, count)
        if best == k:
            break                      # cannot do better than all k
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

`count` is always the number of vowels in `s[r − k + 1 .. r]`: true for the first window, and each step adds 1 if the entering character is a vowel and subtracts 1 if the leaving one is (booleans are 0 or 1 in Python). Every window of length `k` is visited, so `best` is the maximum; the early exit is safe because no window can have more than `k` vowels.

### Longest substring without repeating characters

- Level: medium
- Patterns: Sliding window, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/sliding-window/#pr-sliding-window-longest-no-repeat

Given a string `s`, return the length of the longest substring in which no character occurs twice.

#### Examples

```text
s = "abcabcbb"
=> 3

s = "bbbbb"
=> 1

s = "pwwkew"
=> 3
```

- `"wke"`. `"pwke"` is a subsequence, not a substring.

#### Constraints

- `0 ≤ n ≤ 5 × 10⁴`
- any characters

#### Hints

1. "No repeats" is shrink-safe: any part of a repeat-free substring is repeat-free.
2. When `s[r]` is already inside the window, where must the window start for it to be valid again?
3. Store the last index of each character, and never let `l` move backwards.

#### Brute force

From every start, extend until a repeat.

```python
def length_of_longest(s):
    best = 0
    for i in range(len(s)):
        seen = set()
        for j in range(i, len(s)):
            if s[j] in seen:
                break
            seen.add(s[j])
        best = max(best, len(seen))
    return best
```

Time: `O(n · min(n, σ))`. Space: `O(σ)`.

#### Optimized solution

Window with a last-index map; jump `l` past the earlier copy.

```python
def length_of_longest(s):
    last = {}
    l = best = 0
    for r, ch in enumerate(s):
        if ch in last and last[ch] >= l:
            l = last[ch] + 1           # first start without two copies of ch
        last[ch] = r
        best = max(best, r - l + 1)
    return best
```

Time: `O(n)`. Space: `O(σ)`.

#### Why it works

**Invariant:** after step `r`, `s[l..r]` has no repeats and `l` is the smallest such start (the `mᵣ` of section D). Assume it after step `r − 1`. The window `s[l..r]` can only contain a repeat involving `s[r]`, because `s[l..r − 1]` has none. If the previous copy of `s[r]` is at index `p ≥ l`, any start `≤ p` contains both copies, and the start `p + 1` gives `s[p + 1..r]`, part of the repeat-free `s[l..r − 1]` plus a single copy of `s[r]`: so the smallest valid start is `p + 1`. If `p < l` (or there is no copy), `s[l..r]` is already repeat-free and starts below `l` are invalid by the induction hypothesis (they were invalid for `r − 1`, and adding `s[r]` cannot fix them). The `last[ch] >= l` test is exactly this case split; dropping it would move `l` backwards on inputs like `"abba"`.

### Longest run of ones with at most k flips

- Level: medium
- Patterns: Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/sliding-window/#pr-sliding-window-max-ones-k-flips

Given a binary list `nums` and `k ≥ 0`, return the length of the longest contiguous subarray that contains only 1s after flipping at most `k` zeros to 1.

#### Examples

```text
nums = [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], k = 2
=> 6

nums = [0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], k = 3
=> 10
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ k ≤ n`

#### Hints

1. Rephrase: the longest window containing at most `k` zeros.
2. Is "at most `k` zeros" shrink-safe?
3. Keep a count of zeros in the window; shrink while it exceeds `k`.

#### Brute force

Every start, extend while the zero count allows.

```python
def longest_ones(nums, k):
    best = 0
    for i in range(len(nums)):
        zeros = 0
        for j in range(i, len(nums)):
            zeros += nums[j] == 0
            if zeros > k:
                break
            best = max(best, j - i + 1)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Longest template with a zero counter.

```python
def longest_ones(nums, k):
    l = zeros = best = 0
    for r, x in enumerate(nums):
        zeros += x == 0
        while zeros > k:
            zeros -= nums[l] == 0
            l += 1
        best = max(best, r - l + 1)
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

A subarray can be made all 1s with at most `k` flips iff it contains at most `k` zeros. That condition is shrink-safe (a sub-window has no more zeros), so the longest template applies: after the `while` loop, `l` is the smallest start with at most `k` zeros in `nums[l..r]` (section D proof), and `r − l + 1` is the longest valid window ending at `r`. `zeros` is kept equal to the number of zeros in the window by adding the entering item's test and subtracting the leaving item's.

### Subarrays with exactly k distinct values

- Level: hard
- Patterns: Sliding window, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/sliding-window/#pr-sliding-window-exactly-k-distinct

Given integers `nums` and `k ≥ 1`, return the number of contiguous subarrays with exactly `k` distinct values.

#### Examples

```text
nums = [1, 2, 1, 2, 3], k = 2
=> 7

nums = [1, 2, 1, 3, 4], k = 3
=> 3
```

- `[1, 2, 1, 3]`, `[2, 1, 3]`, `[1, 3, 4]`.

#### Constraints

- `1 ≤ n ≤ 2 × 10⁴`
- `1 ≤ nums[i], k ≤ n`

#### Hints

1. Counting subarrays with **at most** `k` distinct values is a shrink-safe window: add `r − l + 1` per step.
2. "Exactly `k`" is not monotone. How do "at most `k`" and "at most `k − 1`" relate to it?
3. Return `at_most(k) − at_most(k − 1)`.

#### Brute force

Every start, extend with a set, count windows with exactly `k` values.

```python
def subarrays_with_k_distinct(nums, k):
    count = 0
    for i in range(len(nums)):
        seen = set()
        for j in range(i, len(nums)):
            seen.add(nums[j])
            if len(seen) > k:
                break
            if len(seen) == k:
                count += 1
    return count
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Two counting windows: at most `k` minus at most `k − 1`.

```python
from collections import Counter

def subarrays_with_k_distinct(nums, k):
    def at_most(m):
        counts = Counter()
        l = total = 0
        for r, x in enumerate(nums):
            counts[x] += 1
            while len(counts) > m:
                counts[nums[l]] -= 1
                if counts[nums[l]] == 0:
                    del counts[nums[l]]
                l += 1
            total += r - l + 1         # windows ending at r with <= m values
        return total
    return at_most(k) - at_most(k - 1)
```

Time: `O(n)`. Space: `O(k)`.

#### Why it works

**Counting at most `m`.** "At most `m` distinct" is shrink-safe, so after the `while` loop `l` is the smallest start with at most `m` distinct values in `nums[l..r]`, and by shrink-safety every start in `l..r` is valid too while every start below `l` is not. So exactly `r − l + 1` valid windows end at `r`, and the sum counts every valid window once (by its end). **Subtraction.** Every window with at most `k − 1` distinct values also has at most `k`; the windows counted by `at_most(k)` but not by `at_most(k − 1)` are exactly those with `k` distinct values. With `k − 1 = 0`, `at_most(0)` is 0 because only the empty window qualifies, which is not counted (`l` passes `r`).

### Longest repeating character replacement

- Level: interview
- Patterns: Sliding window, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/sliding-window/#pr-sliding-window-char-replacement

Given an uppercase string `s` and `k ≥ 0`, you may change at most `k` characters to any other uppercase letter. Return the length of the longest substring that can be made of one repeated letter.

#### Examples

```text
s = "ABAB", k = 2
=> 4

s = "AABABBA", k = 1
=> 4
```

- `"BABB"` (indices 2–5): change the `A` to get `"BBBB"`. `"AABA"` (indices 0–3) works too.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ k ≤ n`
- uppercase letters

#### Hints

1. A window can be fixed with at most `k` changes iff `length − (count of its most frequent letter) ≤ k`.
2. Is that condition shrink-safe? (Removing one character lowers the length by 1 and the maximum count by at most 1.)
3. For an `O(n)` answer with no scan of the 26 counts: keep the largest count ever seen and let the window slide without shrinking when it is invalid.

#### Brute force

Every window, with counts updated as it extends.

```python
def character_replacement(s, k):
    best = 0
    for i in range(len(s)):
        counts = [0] * 26
        top = 0
        for j in range(i, len(s)):
            c = ord(s[j]) - 65
            counts[c] += 1
            top = max(top, counts[c])
            if (j - i + 1) - top <= k:
                best = max(best, j - i + 1)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Never-shrinking window; `maxf` only grows.

```python
def character_replacement(s, k):
    counts = [0] * 26
    l = maxf = 0
    for r, ch in enumerate(s):
        c = ord(ch) - 65
        counts[c] += 1
        maxf = max(maxf, counts[c])    # largest count ever seen; never lowered
        if (r - l + 1) - maxf > k:     # too long for maxf: slide, do not grow
            counts[ord(s[l]) - 65] -= 1
            l += 1
    return len(s) - l                  # the window's final length
```

Time: `O(n)`. Space: `O(1)` (26 counts).

#### Why it works

Call a window **valid** if `length − (its true top count) ≤ k`; this condition is shrink-safe (removing one character lowers the length by 1 and the top count by at most 1). Let `w` be the window length after each step and `w′` the length after the next. **(a)** Each step adds one character and removes at most one, so `w ≤ w′ ≤ w + 1`. **(b) Invariant `w ≤` `maxf` `+ k`.** After the first step `w = 1 ≤ 1 + k`. At a step where `maxf` does not change, the slide fires exactly when `w + 1` would exceed `maxf` `+ k`, so the invariant is kept. At a step where `maxf` grows, it grows by at least 1, so `w + 1 ≤` old `maxf` `+ k + 1 ≤` new `maxf` `+ k`: the slide does not fire and the invariant holds. **(c)** `maxf` is never below the true top count of the current window: every current count was reached at some increment, and `maxf` is the largest value ever reached.

**Upper bound, `w ≤` answer.** At the step where the final `maxf` was reached, by (b) the window did not slide, and it contained `maxf` copies of one letter. Any window of length `min(n,` `maxf` `+ k)` that contains it has at least `maxf` copies and so needs at most `k` changes: the answer is at least `min(n,` `maxf` `+ k) ≥ w`. **Lower bound, `w ≥` answer.** Claim: after step `j`, `w` is at least the length of every valid window ending at or before `j`. Take a valid window `s[a..b]` of length `L`. Its sub-window `s[a..b − 1]` is valid (shrink-safe), so by induction `w ≥ L − 1` after step `b − 1`. If `w ≥ L`, (a) finishes the argument. Otherwise `w = L − 1`, and the window after step `b − 1` ends at `b − 1` with that length, so it is `s[a..b − 1]`. At step `b` it becomes `s[a..b]`, and by (c) `L − maxf ≤ L − (true top count) ≤ k`: no slide, and `w = L`. So the final `w = n − l` equals the answer.

Next chapter: [Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md)
