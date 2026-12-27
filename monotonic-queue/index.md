---
title: "Monotonic Queue"
description: "How a monotonic deque finds every sliding window maximum in O(n), its invariant, and shortest subarray with sum at least k. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/
chapter: 44
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["queues-and-deques","sliding-window","monotonic-stack"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Monotonic Queue

Sliding-window maximum in O(n).

Chapter 44 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Compute the **maximum (or minimum) of every window** of size `k` in `O(n)` with a deque of indices whose values decrease from front to back, and prove that the front is always the window's maximum.
- Explain the two removal rules: **expire from the front** (the index left the window) and **dominate from the back** (a newer, at-least-as-large value makes an older one useless), and why each index is pushed once and popped at most once.
- Build a general **max-queue** (push, pop, max in amortized `O(1)`) and choose the tie rule that keeps it correct with duplicates.
- Combine deques with the variable windows of [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md): longest subarray with `max − min ≤` limit, counting such subarrays.
- Solve **shortest subarray with sum `≥ k` when items can be negative** with prefix sums and an increasing deque, proving both pop rules.
- Use a deque to speed up recurrences of the form `best[i] = value[i] + max(best[i − k … i − 1])` from `O(nk)` to `O(n)`. [Advanced]

**Builds on:**

- [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md): You need `collections.deque`: `append`, `pop` (back), `popleft` (front), `dq[0]` and `dq[-1]`, all `O(1)`. A plain list would make `pop(0)` `O(n)`.
- [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md): You need the fixed window (add `a[r]`, drop `a[r − k]`) and the variable window (grow `r`, shrink `l` while invalid), the shrink-safe condition that makes the longest template correct, and the reason window maxima did not fit: max has no inverse, so the new maximum is unknown when the old one leaves.
- [Monotonic Stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md): You need the waiting-index idea: pop from the top every index that the new element beats, push the new index, and the amortized bound (each index pushed once, popped at most once). A monotonic queue is the same structure with one more exit at the old end.

## Introduction

A rowing club picks the strongest of the last `k` members to join, every time someone joins. Notice who can **never** be picked again: anyone who joined before a stronger member. The stronger member stays in the group at least as long as they do (members leave in the order they joined), so the older, weaker member is useless from that moment on. The only people worth remembering are those **stronger than everyone who joined after them**, and they form a line ordered from strongest (oldest) to weakest (newest). The strongest of the group is always at the front of that line, unless they have just left the group.

That line is a **monotonic queue**: a deque that removes dominated values from the back, like the monotonic stack, and also removes **expired** values from the front, because a sliding window forgets its oldest items. It gives the maximum of every window in `O(n)` total, whatever `k` is. Measured in CPython on `10⁵` numbers with `k = 10⁴`: taking `max` of every window slice took **19.9 s**, a lazy-deletion heap ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)) **0.076 s**, and the deque **0.057 s**.

**Predict:** For `[1, 3, -1, -3, 5, 3, 6, 7]` and `k = 3`, what is the maximum of the window that starts at index 2 (items −1, −3, 5)?

**Answer:** 5. **5**. All six window maxima are `[3, 3, 5, 5, 6, 7]`. When the 5 arrives, the −1 and −3 before it can never be a window maximum again: they will leave before 5 does.

## Why window maximum needs a new structure

**Problem.** Given `nums` and `1 ≤ k ≤ n`, return the maximum of each window `nums[i − k + 1 … i]` for `i = k − 1 … n − 1`. A sum window updates by adding the new item and subtracting the old one. A maximum cannot be updated that way: when the current maximum leaves, nothing in a single number tells you the next largest ([Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md)).

The slice method grows with `k`; the others do not. In CPython the heap's `log n` factor costs about 1.5× here (`10⁶` items, `k = 1000`: heap 0.88 s, deque 0.60 s), so theory and practice agree in direction, with a modest constant.

| method | time | measured, `n = 10⁵`, `k = 10³` / `k = 10⁴` |
| --- | --- | --- |
| `max` of every slice | `O(nk)` | 2.4 s / 19.9 s |
| max-heap with lazy deletion ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)) | `O(n log n)` | 0.090 s / 0.076 s |
| two-stack max-queue ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)) | `O(n)` amortized | (not timed; about 4 moves per item) |
| monotonic deque | `O(n)` | 0.056 s / 0.057 s |

**The key observation: domination.** If `j < t` are both in the window and `a[j] ≤ a[t]`, then `j` can never be the answer again: every future window that contains `j` also contains `t` (`t` is newer, so it leaves later), and `a[t]` is at least as large. So `j` can be discarded the moment `t` arrives. What survives are the indices that are **larger than everything after them** in the window: a strictly decreasing sequence of values, oldest first.

## The monotonic deque and its invariant

Keep a deque `dq` of indices. For each new index `i` (listing 1):

1. **Dominate from the back:** while `nums[dq[-1]] <= nums[i]`, pop from the back. Those indices are dominated by `i`.
2. **Push** `i` at the back.
3. **Expire from the front:** if `dq[0] <= i - k`, the front index has left the window; pop it from the front.
4. **Read** the answer `nums[dq[0]]` once the first window is complete (`i ≥ k − 1`).

```text
queue, front to back: [3, -1, -3]
```

The deque for `[1, 3, -1, -3, 5, 3, 6, 7]`, `k = 3`, after index 3: indices 1, 2, 3, front first. Values decrease from front to back; the window is indices 1–3, and its maximum 3 is at the front. When the 5 arrives at index 4, it pops all three from the back (the front 3 would also have expired).

> **Invariant: the deque holds exactly the window's undominated indices, front = maximum**
>
> **Invariant (after step `i`):** `dq` holds, in increasing order of index, exactly the indices `j` in the window `[i − k + 1, i]` such that `a[j] > a[t]` for every `t` with `j < t ≤ i`. Their values are therefore strictly decreasing from front to back.
>
> **It is maintained.** Before step `i` it holds for the window ending at `i − 1`. An old index `j` stays undominated after `a[i]` arrives iff `a[j] > a[i]`; the back pops remove exactly those with `a[j] ≤ a[i]`, and they are at the back because values decrease towards the back (the loop stops at the first value `> a[i]`, and everything in front of it is larger still). Index `i` itself is undominated (nothing after it) and is pushed. The only index that leaves the window is `i − k`; if it is still in the deque it is the oldest, hence at the front, and the expiry check removes it. So after step `i` the deque is exactly the undominated set of the new window.
>
> **The front is the maximum.** Let `j` be the **last** index in the window holding the window's maximum value `M`. Everything after `j` in the window is `< M`, so `j` is undominated and in the deque. Any index in front of `j` in the deque would have a value `> a[j] = M`, which is impossible. So `j` is the front, and `nums[dq[0]]` `= M`. ∎

> **O(n) total: each index is pushed once and popped at most once**
>
> Each index enters the deque once (step 2) and leaves at most once, either from the back (dominated) or from the front (expired). So all `while` iterations together do at most `n` pops: `O(n)` time overall, `O(1)` amortized per item, independent of `k`. The deque holds at most `k` indices (all in the window), so the extra space is `O(k)`, plus the output. The worst case for space is a strictly decreasing input, where nothing is ever dominated.

**Minimum instead of maximum:** reverse the comparison (`>=` in the back pop), and the deque's values increase from front to back. **Ties:** with `<=` an older equal value is dropped, which is fine here because the answer is read as a value and the newer equal value lives longer. The general queue below needs the other choice.

## A general max-queue, and the tie rule

The window loop knows which index leaves (always `i − k`). A **max-queue** offers the same power to any FIFO usage: `push(x)` at the back, `pop()` from the front, `max()` of everything currently inside, each `O(1)` amortized (listing 2). It keeps the real queue `items` plus a deque `cand` of maximum candidates. Push appends to `items` and pops smaller candidates from the back of `cand`. Pop removes the front of `items`, and also the front of `cand` **if it is the same value**.

> **Why the back pop must be strict (`<`, not `<=`)**
>
> Push 2, then 2. With `<=`, the second 2 pops the first from `cand`, so `cand = [2]` holds only the **second** copy. Now `pop()` removes the first 2 from `items`, sees that it equals `cand[0]`, and removes it from `cand` as well. The queue still holds a 2, but `cand` is empty and `max()` fails. With `<`, equal values are both kept (`cand = [2, 2]`), and each pop removes exactly one copy.

> **Why "pop the front of cand if it equals the removed value" is right**
>
> With strict pops, `cand` holds (in queue order) exactly the items that are `≥` every item behind them, and `cand[0]` is the maximum. Let `x` be the item being removed, the oldest one. If `x` is still in `cand`, it is the oldest element of `cand`, i.e. its front, and it must be removed. If `x` is not in `cand`, it was removed by a later push of some `y > x`; then `cand[0]` is the maximum, which is at least `y > x`, so the comparison `x == cand[0]` is false and nothing is removed. So the test removes `x` from `cand` exactly when it is there. ∎

**Compared with the two-stack max-queue** of [Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md): both are `O(1)` amortized. The deque version is shorter and touches each item at most twice; the two-stack version generalises to any associative summary (gcd, min and max together) where domination does not apply.

## Variable windows with two deques: max − min ≤ limit

**Longest subarray with `max − min ≤ limit`** (listing 3). The condition is **shrink-safe**: removing items from either end never raises the maximum or lowers the minimum, so a sub-window of a valid window is valid. That is exactly what the longest-window template of [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md) needs. The missing piece was reading the window's max and min in `O(1)` while the left end moves; two deques provide it, one decreasing (max at the front) and one increasing (min at the front).

When `left` moves past the front index of a deque, that front has expired and is popped. Because `left` moves by one at a time, checking only the fronts is enough: every other index in a deque is newer than its front. Each index enters each deque once and leaves at most once, and `left` moves at most `n` times in total, so the whole run is `O(n)`.

**Counting** subarrays with `max − min ≤ limit` (practice problem 3) uses the same window and adds `right - left + 1` at each step: every valid window ending at `right` starts somewhere in `[left, right]`, exactly the counting rule from [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md).

## Shortest subarray with sum ≥ k when items can be negative

[Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md) showed that the shortest-window template breaks with negative items (`[1, −1, 5]`, target 5), and [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) rewrote subarray sums as `P[j] − P[i]`. Combining them: for each end `j` we want the **largest** start `i < j` with `P[i] ≤ P[j] − k`. Listing 4 keeps a deque of prefix indices with **increasing** `P` values and applies two rules at each `j`:

1. **Front rule (done):** while `P[j] − P[dq[0]] ≥ k`, record `j − dq[0]` and pop the front. That start has found its best partner.
2. **Back rule (dominated):** while `P[dq[-1]] ≥ P[j]`, pop the back. Then push `j`.

> **Both rules are safe, and the optimum is found**
>
> **Front rule.** If `P[j] − P[i] ≥ k` for the front `i`, then any later end `j′ > j` that also works with `i` gives a longer subarray `j′ − i > j − i`. So `i` cannot improve the answer any more and can be dropped after recording `j − i`.
>
> **Back rule.** If `t < j` and `P[t] ≥ P[j]`, then for any future end `j′`: `P[j′] − P[j] ≥ P[j′] − P[t]` (start `j` gives at least as large a sum) and `j′ − j < j′ − t` (and a shorter subarray). So `t` is dominated by `j` forever and can be dropped.
>
> **Optimality.** Fix an end `j` and let `i*` be the largest `i < j` with `P[i] ≤ P[j] − k`, if any. `i*` was not removed by the back rule: that would need some `t` with `i* < t < j` and `P[t] ≤ P[i*] ≤ P[j] − k`, contradicting the choice of `i*`. If the front rule removed it at an earlier end `j₀ < j`, the shorter length `j₀ − i*` was already recorded. Otherwise `i*` is in the deque at step `j`, and every index in front of it has a smaller `P` (the deque is increasing), so the front rule pops them all and then `i*`, recording `j − i*`. Every end therefore has its best length recorded or beaten, and the minimum over all ends is the answer. Each prefix index is pushed and popped once: `O(n)`. ∎

Measured: `n = 5000` with no valid subarray (every pair must be tried), trying all pairs took 1.22 s; the deque took 0.0036 s. With only non-negative items `P` is non-decreasing, the back rule never fires except on equal prefixes, and the method reduces to the ordinary shortest window.

## Deques inside recurrences: jump game VI

*Advanced/Optional*

**Jump game VI** (listing 5): start at index 0, each move jumps forward between 1 and `k` positions, and the score is the sum of the values on every index you land on, including the first and the last. Let `best[i]` be the highest score of a path from 0 that ends at `i`. The last jump into `i` came from some `j` in `[i − k, i − 1]`, and the path up to `j` should itself be as good as possible, so

```text
best[i] = nums[i] + max(best[j] for j in [i − k, i − 1]),     best[0] = nums[0]
```

A **recurrence**: each answer is built from earlier answers. Later chapters call this dynamic programming ([1D Dynamic Programming](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md)); here it is enough that the values are computed left to right.

Computed directly, each `best[i]` scans `k` earlier values: `O(nk)`, up to `10¹⁰` for `n = k = 10⁵`. But the `max` is over a window of the `best` array that slides by one each step: exactly the window maximum. Keep a decreasing deque of indices into `best`; expire indices older than `i − k`; read the front; then push `i` with the back rule. Total `O(n)`. The same trick applies to any recurrence that takes the max or min of the previous `k` values; [Advanced DP](https://sanoy24.github.io/dsa-academy-site/advanced-dp/index.md) calls it the **monotonic-queue optimisation**. The hard practice problem and the interview problem are two more instances.

## See it

*Interactive figure on the page: Step through the window maximum. Indices leave the back when dominated and the front when expired, each at most once.*

```text
array: [1, 3, -1, -3, 5, 3, 6, 7]
l -> index 1
r -> index 3
highlighted indexes: 1, 2, 3
```

Window indices 1–3 of `[1, 3, -1, -3, 5, 3, 6, 7]` (`k = 3`). Every index in it is undominated (3 > −1 > −3), so the deque holds all three, and the maximum 3 is at the front.

```text
queue, front to back: [5, 3]
```

After index 5 the deque holds indices 4 and 5 (values 5 and 3): the 5 popped −3, −1 and 3 from the back when it arrived (each was older and not larger). The window 3–5 has maximum 5, at the front.

```text
array: [0, 2, 1, 3]
dq front -> index 1
highlighted indexes: 1, 3
```

Prefix sums of `[2, −1, 2]` are `P = [0, 2, 1, 3]`. With `k = 3`, only `P[3] − P[0] = 3` reaches `k`, giving length 3. When `P[2] = 1` arrived, it removed `P[1] = 2` from the back: a later start with a smaller prefix is better for every future end.

## The code

### Listing 1: Sliding window maximum with a monotonic deque

```python
from collections import deque

def max_sliding_window(nums, k):
    """Maximum of every window of k consecutive items, left to right (1 <= k <= len(nums))."""
    dq = deque()                   # indices; their values strictly decrease from front to back
    out = []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()               # dominated: x is newer and at least as large
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()           # the front index has left the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out

print(max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3))   # [3, 3, 5, 5, 6, 7]
print(max_sliding_window([9, 8, 7, 6], 2))                 # [9, 8, 7]
print(max_sliding_window([4], 1))                          # [4]
```

- Line 5: Indices, not values: the expiry test needs to know **where** the front came from.
- Lines 8–10: Back rule: an older index whose value is not larger than `x` can never be a window maximum again, because `x` stays in every future window at least as long. Then push `i`.
- Lines 11–12: Front rule: the only index that leaves at step `i` is `i - k`. If it survived the back pops it is the oldest in the deque, so it is at the front; `if` is enough because at most one index expires per step.
- Lines 13–14: The front is the window maximum (proof in section D). Every index is pushed once and popped at most once: `O(n)` for any `k`.

### Listing 2: A FIFO queue with O(1) amortized max

```python
from collections import deque

class MaxQueue:
    def __init__(self):
        self.items = deque()           # the queue itself
        self.cand = deque()            # maximum candidates, non-increasing front to back

    def push(self, x):
        self.items.append(x)
        while self.cand and self.cand[-1] < x:   # strict: equal values are both kept
            self.cand.pop()
        self.cand.append(x)

    def pop(self):
        x = self.items.popleft()       # raises IndexError when empty, like deque
        if x == self.cand[0]:
            self.cand.popleft()        # x was the oldest candidate
        return x

    def max(self):
        return self.cand[0]            # raises IndexError when empty

    def __len__(self):
        return len(self.items)

q = MaxQueue()
for x in [1, 3, 2]:
    q.push(x)
print(q.max(), q.pop(), q.max(), q.pop(), q.max())   # 3 1 3 3 2
```

- Lines 8–12: Push: drop candidates that are **strictly** smaller than `x` (they leave before `x` and are smaller). Equal values stay, so each copy has its own entry.
- Lines 14–18: Pop: the removed item is the oldest. It is in `cand` exactly when it equals `cand[0]` (proof in section D), and then it is `cand`'s front.
- Lines 20–21: The front of `cand` is the maximum of everything still queued.

### Listing 3: Longest subarray with max − min ≤ limit (two deques)

```python
from collections import deque

def longest_subarray(nums, limit):
    """Length of the longest contiguous subarray whose max - min <= limit."""
    maxq, minq = deque(), deque()      # indices: values decreasing / increasing front to back
    left = best = 0
    for right, x in enumerate(nums):
        while maxq and nums[maxq[-1]] <= x:
            maxq.pop()
        maxq.append(right)
        while minq and nums[minq[-1]] >= x:
            minq.pop()
        minq.append(right)
        while nums[maxq[0]] - nums[minq[0]] > limit:   # invalid: shrink from the left
            left += 1
            if maxq[0] < left:
                maxq.popleft()
            if minq[0] < left:
                minq.popleft()
        best = max(best, right - left + 1)
    return best

print(longest_subarray([8, 2, 4, 7], 4))                  # 2
print(longest_subarray([10, 1, 2, 4, 7, 2], 5))           # 4
print(longest_subarray([4, 2, 2, 2, 4, 4, 2, 2], 0))      # 3
```

- Lines 8–13: Add `nums[right]` to both deques with the back rule: the max deque drops values `≤ x`, the min deque values `≥ x`.
- Lines 14–19: The longest-window template: while the window is invalid, move `left`. Only a front can expire when `left` moves by one (the fronts are the oldest indices). The loop ends at the latest when `left == right`, where max − min is 0.
- Line 20: The window is now the longest valid one ending at `right` (shrink-safe condition). `O(n)` in total.

### Listing 4: Shortest subarray with sum ≥ k, negatives allowed

```python
from collections import deque

def shortest_subarray(nums, k):
    """Length of the shortest non-empty subarray with sum >= k, or -1. Items may be negative."""
    P = [0]
    for x in nums:
        P.append(P[-1] + x)            # P[j] - P[i] = sum of nums[i:j]
    best = len(nums) + 1
    dq = deque()                       # prefix indices with increasing P values
    for j in range(len(P)):
        while dq and P[j] - P[dq[0]] >= k:
            best = min(best, j - dq.popleft())   # that start is done: later ends are longer
        while dq and P[dq[-1]] >= P[j]:
            dq.pop()                   # j is later and no larger: a better start forever
        dq.append(j)
    return best if best <= len(nums) else -1

print(shortest_subarray([2, -1, 2], 3))                 # 3
print(shortest_subarray([1, 2], 4))                     # -1
print(shortest_subarray([84, -37, 32, 40, 95], 167))    # 3
print(shortest_subarray([1, -1, 5], 5))                 # 1
```

- Lines 5–7: Prefix sums with `P[0] = 0` ([Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md)): a subarray is a pair of prefixes.
- Lines 11–12: Front rule: the oldest start that works with `j` has found its shortest partner, because any later end is farther away. Record and drop it; repeat for the next front.
- Lines 13–15: Back rule: a start `t < j` with `P[t] ≥ P[j]` is worse than `j` for every future end (smaller sum and longer). Then push `j`; the deque stays increasing in `P`.
- Line 16: If nothing was recorded, `best` is still `n + 1`. The last example is the window counterexample from chapter 38: the answer is `[5]`, length 1.

### Listing 5: Jump game VI: a deque inside a recurrence [Advanced]

```python
from collections import deque

def max_result(nums, k):
    """Start at index 0, jump 1..k positions forward each move, finish at the last index.
    Return the largest possible sum of the values you land on."""
    n = len(nums)
    best = [0] * n                     # best[i] = best score of a path from 0 ending at i
    best[0] = nums[0]
    dq = deque([0])                    # indices into best, values decreasing front to back
    for i in range(1, n):
        if dq[0] < i - k:
            dq.popleft()               # too far back to jump from
        best[i] = nums[i] + best[dq[0]]
        while dq and best[dq[-1]] <= best[i]:
            dq.pop()
        dq.append(i)
    return best[-1]

print(max_result([1, -1, -2, 4, -7, 3], 2))           # 7
print(max_result([10, -5, -2, 4, 0, 3], 3))           # 17
print(max_result([1, -5, -20, 4, -1, 3, -6, -3], 2))  # 0
```

- Lines 7–8: The recurrence from section D: the only way to start is at index 0.
- Lines 11–13: The window of possible previous positions is `[i − k, i − 1]`; after expiring the front, the front holds the largest `best` in it.
- Lines 14–16: The back rule on `best` values, then push. `O(n)` instead of `O(nk)`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| window maximum / minimum (deque) | `Θ(n)` | `Θ(n)` | `Θ(n)` | `O(k)` + output | Each index is pushed once and popped at most once (from the back if dominated, from the front if expired). The deque only holds indices of the current window. |
| max-queue push / pop / max | – | – | `O(1)` amortized (push), `O(1)` (pop, max) | `O(n)` | A push can pop many candidates, but each candidate is popped at most once after its own push. |
| longest / count windows with max − min ≤ limit | – | – | `Θ(n)` | `O(n)` | Two deques, each index in and out of each once; `left` moves at most `n` times. |
| shortest subarray with sum ≥ k (negatives) | – | – | `Θ(n)` | `O(n)` | `n + 1` prefix indices, each pushed and popped at most once. |
| recurrence over the last `k` values | – | – | `Θ(n)` | `O(n)` | Window maximum over the computed values; direct evaluation is `Θ(nk)`. |
| window maximum by slices / heap | – | – | `Θ(nk)` / `O(n log n)` | `O(k)` / `O(n)` | Slices rescan `k` items per window. The lazy heap keeps stale entries until they reach the top, so it can hold up to `n` items. |

**Theory against practice.** The deque is the only method whose time does not depend on `k` and has no `log` factor, and the measurements agree: 0.056 s and 0.057 s for `k = 10³` and `10⁴` on `10⁵` items, against 2.4 s and 19.9 s for slices. The heap is within a factor of about 1.5 in CPython (0.88 s vs 0.60 s for `10⁶` items), so in an interview the heap is an acceptable first answer and the deque is the expected optimum. The deque's worst-case memory is `k` indices (a decreasing input); on random input it holds only about `ln k + 0.58` on average (measured 7.46 for `k = 1000`).

## Worked examples

### Window maximum, step by step

Run listing 1 on `[1, 3, -1, -3, 5, 3, 6, 7]`, `k = 3`. Show the deque (values, with indices) after each step.

**Step 1.** `i = 0` (1): push. `i = 1` (3): 1 ≤ 3, pop it; push. Deque `3(1)`. `i = 2` (−1): push. Deque `3(1) −1(2)`; first window complete: output **3**.

```text
queue, front to back: [3, -1]
```

**Step 2.** `i = 3` (−3): push. Front index 1 > `3 − 3 = 0`, not expired. Deque `3(1) −1(2) −3(3)`; output **3**.

```text
queue, front to back: [3, -1, -3]
```

**Step 3.** `i = 4` (5): pops −3, −1 and 3 from the back; push. Deque `5(4)`; output **5**. (Index 1 would have expired now anyway.)

```text
queue, front to back: [5]
```

**Step 4.** `i = 5` (3): push, deque `5(4) 3(5)`, output **5**. `i = 6` (6): pops 3 and 5; deque `6(6)`, output **6**. `i = 7` (7): pops 6; output **7**. Result `[3, 3, 5, 5, 6, 7]`.

```text
queue, front to back: [7]
```

**Takeaway:** The deque only ever holds values that could still be a future maximum; the front is the current one.

### The tie rule in a max-queue

Push 2, 2, 1 into listing 2's `MaxQueue`, then pop twice and read `max()` each time. Then redo it with `<=` in the back pop.

**Step 1.** With `<`: push 2 → `cand = [2]`; push 2 (2 is not `< 2`) → `[2, 2]`; push 1 → `[2, 2, 1]`.

```text
queue, front to back: [2, 2, 1]
```

**Step 2.** `pop()` removes the first 2; it equals `cand[0]`, so `cand = [2, 1]`; `max()` = 2 ✓ (a 2 is still queued). `pop()` removes the second 2; `cand = [1]`; `max()` = 1 ✓.

```text
queue, front to back: [1]
```

**Step 3.** With `<=`: the second 2 pops the first, `cand = [2]`, then 1 is pushed: `cand = [2, 1]`. The first `pop()` removes the first 2, and because it equals `cand[0]` it removes the **second** copy's entry: `cand = [1]`. `max()` = 1, but a 2 is still in the queue. ✗

```text
queue, front to back: [1]
```

**Step 4.** The window loop of listing 1 can use `<=` safely, because it compares **indices** when expiring, not values.

**Takeaway:** When removal is decided by comparing values, keep equal values as separate candidates.

### Shortest subarray with a negative number

Run listing 4 on `[2, −1, 2]` with `k = 3`. Prefix sums `P = [0, 2, 1, 3]`.

**Step 1.** `j = 0` (`P = 0`): push. Deque `[0]` (prefix values `0`).

```text
array: [0, 2, 1, 3]
j -> index 0
highlighted indexes: 0
```

**Step 2.** `j = 1` (`P = 2`): `2 − 0 < 3`, no front pop; `0 < 2`, no back pop; push. Deque `[0, 1]` (values `0, 2`).

```text
array: [0, 2, 1, 3]
j -> index 1
highlighted indexes: 0, 1
```

**Step 3.** `j = 2` (`P = 1`): `1 − 0 < 3`; back: `P[1] = 2 ≥ 1`, pop index 1 (a later start with a smaller prefix is better). Push. Deque `[0, 2]` (values `0, 1`).

```text
array: [0, 2, 1, 3]
j -> index 2
highlighted indexes: 0, 2
```

**Step 4.** `j = 3` (`P = 3`): front `3 − 0 ≥ 3`: record length 3, pop. Next front `3 − 1 = 2 < 3`, stop. Answer **3**, the whole array. A plain window would have dropped the 2 at the start as soon as the sum fell, and could not be sure of anything shorter.

```text
array: [0, 2, 1, 3]
i -> index 0
j -> index 3
highlighted indexes: 0, 3
```

**Takeaway:** With negatives, compare prefix sums: the deque keeps only starts that are both later and smaller than everything before them.

### Jump game VI: the recurrence and the deque

Run listing 5 on `[1, −1, −2, 4, −7, 3]` with `k = 2`.

**Step 1.** `best[0] = 1`. `i = 1`: window {0}: `best[1] = −1 + 1 = 0`. Deque (by best values) `1(0) 0(1)`.

```text
array: [1, 0, , , , ]
highlighted indexes: 0, 1
```

**Step 2.** `i = 2`: window {0, 1}, front index 0: `best[2] = −2 + 1 = −1`. Push: deque `1(0) 0(1) −1(2)`.

```text
array: [1, 0, -1, , , ]
highlighted indexes: 0, 1, 2
```

**Step 3.** `i = 3`: index 0 < `3 − 2` expires; front index 1: `best[3] = 4 + 0 = 4`; it pops −1 and 0. Deque `4(3)`. `i = 4`: `best[4] = −7 + 4 = −3`; deque `4(3) −3(4)`.

```text
array: [1, 0, -1, 4, -3, ]
highlighted indexes: 3, 4
```

**Step 4.** `i = 5`: front 3 is still in `[3, 4]`: `best[5] = 3 + 4 = 7`. Answer **7** (path 0 → 1 → 3 → 5: `1 − 1 + 4 + 3`). Direct evaluation would compare `k` values per step; the deque reads one.

```text
array: [1, 0, -1, 4, -3, 7]
highlighted indexes: 5
```

**Takeaway:** Any recurrence that needs the best of the last `k` computed values is a window maximum in disguise.

## Mistakes and edge cases

### Storing values instead of indices in the window deque

The expiry test `dq[0] <= i - k` needs the front's position. With values only, you cannot tell whether the front has left the window (and with duplicates you cannot tell which copy it is). Store indices; read `nums[dq[0]]`.

### Reading the front before expiring it

Expire first, then read. Reading `nums[dq[0]]` before the front check can report a maximum that is no longer in the window, for example `[9, 1, 1]` with `k = 2` would output 9 for the window `[1, 1]`.

### Wrong tie rule in a value-based max-queue

If `pop()` decides by comparing values, the back pop must be strict (`<`), or a duplicate maximum disappears too early (section D counterexample). The index-based window loop can use either.

### "A monotonic stack is enough for windows"

A stack only removes at one end. In a window the **oldest** element must also leave, from the other end, so you need a deque. Conversely, if nothing ever expires (next greater element), a stack suffices.

### k = 1, k = n, duplicates, all decreasing

- `k = 1`: every window is one item; the deque holds one index and the output equals the input.
- `k = n`: one window; the output is `[max(nums)]`.
- All equal: with `<=` every new item pops the previous one, the deque has size 1.
- Strictly decreasing input: nothing is dominated, so the deque grows to `k` and only expiry removes items: the space worst case.
- Shortest sum ≥ k: return `−1` when nothing works, and handle a single item `≥ k` (length 1).

### Stopping at the heap

The lazy heap is a fine first answer ("`O(n log n)`: push `(-value, index)`, pop stale tops"). Then improve: "an older value that is not larger than a newer one can never be the maximum again, so I keep a decreasing deque of indices; each index is pushed once and popped at most once, so it is `O(n)`, and the front is the maximum." Naming the domination argument is what interviewers look for.

## Summary

- **Monotonic queue:** a deque of indices with values decreasing (for max) from front to back. **Back rule:** pop indices whose value is `≤` the new one (dominated forever). **Front rule:** pop the front when it leaves the window. **Read** the front.
- **Invariant:** the deque holds exactly the window's undominated indices; the last occurrence of the window maximum is the front.
- **`O(n)` for any `k`:** each index pushed once, popped at most once. Space `O(k)` (worst case a decreasing input). Measured: 0.057 s vs 19.9 s for slices (`n = 10⁵`, `k = 10⁴`); heap 1.5× slower.
- **Max-queue for any FIFO:** a candidate deque beside the real queue; pop the candidate front when it equals the removed value, so the back pop must be **strict** (`<`) to keep duplicates.
- **Variable windows:** two deques (max and min) make "`max − min ≤ limit`" an ordinary shrink-safe window: longest, or count with `right − left + 1`.
- **Shortest sum `≥ k` with negatives:** prefix sums + an increasing deque; front rule (record and drop), back rule (drop `t` if `P[t] ≥ P[j]`).
- **Recurrences over the last `k` values** (`best[i] = value[i] + max(best[i − k … i − 1])`): window maximum over `best`, `O(nk) → O(n)`. [Advanced]

### Templates

#### Maximum of every window of size k

```python
from collections import deque

dq, out = deque(), []
for i, x in enumerate(nums):
    while dq and nums[dq[-1]] <= x:      # >= for the minimum
        dq.pop()
    dq.append(i)
    if dq[0] <= i - k:
        dq.popleft()
    if i >= k - 1:
        out.append(nums[dq[0]])
```

#### Max-queue (value-based, duplicates safe)

```python
def push(x):
    items.append(x)
    while cand and cand[-1] < x:         # strict
        cand.pop()
    cand.append(x)

def pop():
    x = items.popleft()
    if x == cand[0]:
        cand.popleft()
    return x
```

#### Shortest subarray with sum ≥ k (negatives allowed)

```python
dq = deque()
for j in range(len(P)):                  # P = prefix sums with P[0] = 0
    while dq and P[j] - P[dq[0]] >= k:
        best = min(best, j - dq.popleft())
    while dq and P[dq[-1]] >= P[j]:
        dq.pop()
    dq.append(j)
```

#### Recurrence over the last k values

```python
best[0] = value[0]
dq = deque([0])
for i in range(1, n):
    if dq[0] < i - k:
        dq.popleft()
    best[i] = value[i] + best[dq[0]]
    while dq and best[dq[-1]] <= best[i]:
        dq.pop()
    dq.append(i)
```

## Practice problems

### Sliding window minimum

- Level: beginner
- Patterns: Monotonic queue, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/#pr-monotonic-queue-window-min

Return the minimum of every window of `k` consecutive items of `nums`, from left to right (`1 ≤ k ≤ n`).

#### Examples

```text
nums = [4, 2, 12, 3, 8, 1, 7], k = 3
=> [2, 2, 3, 1, 1]

nums = [5, 5, 5], k = 2
=> [5, 5]
```

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`

#### Hints

1. Mirror listing 1: which older values can never be the minimum again?
2. An older value `≥` a newer one is dominated. Keep values increasing from front to back.

#### Brute force

Take `min` of every window slice.

```python
def min_sliding_window(nums, k):
    return [min(nums[i:i + k]) for i in range(len(nums) - k + 1)]
```

Time: `O(nk)`. Space: `O(k)` per slice.

#### Optimized solution

Increasing deque of indices: back pop on `>=`, expire the front, read the front.

```python
from collections import deque

def min_sliding_window(nums, k):
    dq, out = deque(), []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] >= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out
```

Time: `O(n)`. Space: `O(k)`.

#### Why it works

Section D's proof with every comparison reversed: an older index whose value is `≥` a newer one in the window can never be a window minimum again, so the deque holds exactly the indices smaller than everything after them in the window, in increasing order of value. The front is the last occurrence of the minimum. Each index is pushed and popped at most once.

### Largest spread in a window of size k

- Level: easy
- Patterns: Monotonic queue, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/#pr-monotonic-queue-window-spread

The spread of a window is its maximum minus its minimum. Return the largest spread over all windows of exactly `k` consecutive items.

#### Examples

```text
nums = [1, 5, 2, 8, 3], k = 2
=> 6

nums = [4, 4, 4], k = 3
=> 0
```

- Window `[2, 8]`.

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`
- `−10⁹ ≤ nums[i] ≤ 10⁹`

#### Hints

1. You need the max **and** the min of each window.
2. Run a decreasing deque and an increasing deque side by side, with the same expiry index.

#### Brute force

Compute max and min of every window slice.

```python
def max_spread(nums, k):
    return max(max(nums[i:i + k]) - min(nums[i:i + k]) for i in range(len(nums) - k + 1))
```

Time: `O(nk)`. Space: `O(k)`.

#### Optimized solution

Two monotonic deques over the same fixed window.

```python
from collections import deque

def max_spread(nums, k):
    maxq, minq = deque(), deque()
    best = 0
    for i, x in enumerate(nums):
        while maxq and nums[maxq[-1]] <= x:
            maxq.pop()
        maxq.append(i)
        while minq and nums[minq[-1]] >= x:
            minq.pop()
        minq.append(i)
        if maxq[0] <= i - k:
            maxq.popleft()
        if minq[0] <= i - k:
            minq.popleft()
        if i >= k - 1:
            best = max(best, nums[maxq[0]] - nums[minq[0]])
    return best
```

Time: `O(n)`. Space: `O(k)`.

#### Why it works

Each deque independently satisfies section D's invariant for the current window, so after expiry `nums[maxq[0]]` is the window maximum and `nums[minq[0]]` the window minimum. The spread of each window is read in `O(1)` and the best is kept; the spread is never negative, so starting `best` at 0 is safe. Each index enters and leaves each deque at most once: `O(n)`.

### Count subarrays with max − min ≤ limit

- Level: medium
- Patterns: Monotonic queue, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/#pr-monotonic-queue-continuous-subarrays

Count the non-empty contiguous subarrays of `nums` in which the largest and the smallest value differ by at most `limit`.

#### Examples

```text
nums = [5, 4, 2, 4], limit = 2
=> 8

nums = [1, 2, 3], limit = 2
=> 6
```

- Four of length 1, three of length 2, one of length 3 (`[4, 2, 4]`).

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ limit ≤ 10⁹`

#### Hints

1. The condition is shrink-safe: a sub-window of a valid window is valid.
2. For each `right`, find the smallest valid `left`; then every start in `[left, right]` works.
3. Track the window's max and min with two deques while `left` moves.

#### Brute force

Extend each start to the right with a running max and min, stopping at the first violation.

```python
def count_subarrays(nums, limit):
    count = 0
    for i in range(len(nums)):
        lo = hi = nums[i]
        for j in range(i, len(nums)):
            lo, hi = min(lo, nums[j]), max(hi, nums[j])
            if hi - lo > limit:
                break
            count += 1
    return count
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Longest-window template with two deques; add `right - left + 1` per step.

```python
from collections import deque

def count_subarrays(nums, limit):
    maxq, minq = deque(), deque()
    left = count = 0
    for right, x in enumerate(nums):
        while maxq and nums[maxq[-1]] <= x:
            maxq.pop()
        maxq.append(right)
        while minq and nums[minq[-1]] >= x:
            minq.pop()
        minq.append(right)
        while nums[maxq[0]] - nums[minq[0]] > limit:
            left += 1
            if maxq[0] < left:
                maxq.popleft()
            if minq[0] < left:
                minq.popleft()
        count += right - left + 1           # windows [s, right] for s in [left, right]
    return count
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Shrink-safe:** removing items cannot raise the max or lower the min, so if `[s, right]` is valid, so is `[s′, right]` for every `s′ ≥ s`. The valid starts for a fixed `right` therefore form an interval `[left, right]`, and as `right` grows the smallest valid start never moves left: if `[s, right + 1]` is valid then its sub-window `[s, right]` is valid too, so `s` is at least the old `left`. The loop finds that `left` and adds the `right − left + 1` windows ending at `right`. The deques give the window's max and min in `O(1)` (section D). Every index enters and leaves each deque once and `left` moves at most `n` times: `O(n)`.

### Maximum sum circular subarray

- Level: medium
- Patterns: Monotonic queue, Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/#pr-monotonic-queue-circular-max-subarray

`nums` is circular: after the last item comes the first. Return the largest sum of a non-empty subarray, where a subarray may wrap around but may use each item at most once (length at most `n`).

#### Examples

```text
nums = [5, -3, 5]
=> 10

nums = [1, -2, 3, -2]
=> 3

nums = [-3, -2, -3]
=> -2
```

- `[5, 5]` wrapping around.

#### Constraints

- `1 ≤ n ≤ 3 × 10⁴`
- `−3 × 10⁴ ≤ nums[i] ≤ 3 × 10⁴`

#### Hints

1. Write the array twice. Every circular subarray is an ordinary subarray of the doubled array with length at most `n`.
2. With prefix sums `P` of the doubled array, the best subarray ending at `j` is `P[j] − min(P[i])` over `j − n ≤ i < j`.
3. That minimum is over a sliding window of prefix indices: an increasing deque.

#### Brute force

Try every start and every length up to `n`.

```python
def max_subarray_circular(nums):
    n = len(nums)
    best = nums[0]
    for i in range(n):
        s = 0
        for length in range(1, n + 1):
            s += nums[(i + length - 1) % n]
            best = max(best, s)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Prefix sums of the doubled array and a window-minimum deque of prefix indices.

```python
from collections import deque

def max_subarray_circular(nums):
    n = len(nums)
    P = [0]
    for i in range(2 * n):
        P.append(P[-1] + nums[i % n])
    best = nums[0]
    dq = deque([0])                     # prefix indices, increasing P values
    for j in range(1, 2 * n + 1):
        if dq[0] < j - n:
            dq.popleft()                # start too far back: length would exceed n
        best = max(best, P[j] - P[dq[0]])
        while dq and P[dq[-1]] >= P[j]:
            dq.pop()
        dq.append(j)
    return best
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

A circular subarray starting at `s` with length `L ≤ n` is the subarray `[s, s + L)` of the doubled array, with sum `P[s + L] − P[s]`. Conversely every subarray of the doubled array of length `≤ n` is a circular subarray. So the answer is the maximum of `P[j] − P[i]` over `j − n ≤ i < j`. For each `j` the deque front is the index of the smallest `P[i]` in that window (the minimum version of section D's invariant, with expiry at `j − n`). The front is read **before** `j` is pushed, so `i < j` and the subarray is non-empty. Each prefix index is pushed and popped once: `O(n)`. (Kadane's algorithm with "total minus the minimum subarray" also works in `O(1)` space, but needs a special case when every item is negative; the deque version needs none.)

### Constrained subsequence sum

- Level: hard
- Patterns: Monotonic queue, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/#pr-monotonic-queue-constrained-subsequence

Choose a non-empty subsequence of `nums` such that any two **consecutive chosen** indices are at most `k` apart. Return the largest possible sum.

#### Examples

```text
nums = [10, 2, -10, 5, 20], k = 2
=> 37

nums = [-1, -2, -3], k = 1
=> -1

nums = [10, -2, -10, -5, 20], k = 2
=> 23
```

- 10, 2, 5, 20.
- 10, −2, −5, 20.

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`
- `−10⁴ ≤ nums[i] ≤ 10⁴`

#### Hints

1. Let `best[i]` be the largest sum of a valid subsequence that **ends** at `i`.
2. Either `i` is the first chosen index, or the previous chosen index is within `[i − k, i − 1]`: `best[i] = nums[i] + max(0, max(best[i − k … i − 1]))`.
3. The inner max is a sliding window maximum over `best`.

#### Brute force

Evaluate the recurrence directly, scanning the last `k` values each time.

```python
def constrained_subset_sum(nums, k):
    n = len(nums)
    best = [0] * n
    for i in range(n):
        prev = max(best[max(0, i - k):i], default=0)
        best[i] = nums[i] + max(prev, 0)
    return max(best)
```

Time: `O(nk)`. Space: `O(n)`.

#### Optimized solution

Same recurrence with a decreasing deque over `best`.

```python
from collections import deque

def constrained_subset_sum(nums, k):
    best = []
    dq = deque()                        # indices into best, values decreasing
    for i, x in enumerate(nums):
        if dq and dq[0] < i - k:
            dq.popleft()
        prev = best[dq[0]] if dq else 0
        best.append(x + max(prev, 0))   # start fresh if every earlier option is negative
        while dq and best[dq[-1]] <= best[i]:
            dq.pop()
        dq.append(i)
    return max(best)
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**The recurrence.** In an optimal subsequence ending at `i`, either `i` is the only element (`nums[i]`) or the previous chosen index `j` satisfies `i − k ≤ j < i`, and the part ending at `j` must itself be optimal (otherwise replacing it would improve the total). So `best[i] = nums[i] + max(0, max over the window of best[j])`, and the answer is the largest `best[i]` over all possible last indices.

**The deque.** Before computing `best[i]`, the deque holds the undominated indices among `[i − k, i − 1]` (after expiring index `i − k − 1`), so its front is the window maximum (section D). Using `max(prev, 0)` both handles an empty window (`i = 0`) and "start fresh". Each index is pushed and popped once: `O(n)` instead of `O(nk)`.

### Maximum value of an equation

- Level: interview
- Patterns: Monotonic queue, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-queue/#pr-monotonic-queue-max-equation

`points` is a list of `[x, y]` sorted by strictly increasing `x`. Return the maximum of `yᵢ + yⱼ + |xᵢ − xⱼ|` over pairs `i < j` with `|xᵢ − xⱼ| ≤ k`. At least one such pair exists. Explain why one pass suffices.

#### Examples

```text
points = [[1, 3], [2, 0], [5, 10], [6, -10]], k = 1
=> 4

points = [[0, 0], [3, 0], [9, 2]], k = 3
=> 3
```

- Pairs (1, 2): `3 + 0 + 1 = 4`; (5, 6): `10 − 10 + 1 = 1`.

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `−10⁸ ≤ x, y ≤ 10⁸`
- `0 ≤ k ≤ 2 × 10⁸`

#### Hints

1. With `i < j` and increasing `x`, `|xᵢ − xⱼ| = xⱼ − xᵢ`. Rewrite the expression as `(yⱼ + xⱼ) + (yᵢ − xᵢ)`.
2. For a fixed `j`, you need the largest `yᵢ − xᵢ` among earlier points with `xᵢ ≥ xⱼ − k`.
3. That set is a sliding window by `x`: a decreasing deque of `y − x` values, expiring by `x`.

#### Brute force

Try every pair within distance `k`.

```python
def find_max_value_of_equation(points, k):
    best = float('-inf')
    for j in range(len(points)):
        xj, yj = points[j]
        for i in range(j):
            xi, yi = points[i]
            if xj - xi <= k:
                best = max(best, yi + yj + xj - xi)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Rewrite as `(yⱼ + xⱼ) + max(yᵢ − xᵢ)` over a window by `x`; keep that maximum with a deque.

```python
from collections import deque

def find_max_value_of_equation(points, k):
    dq = deque()                       # (x, y - x), with y - x decreasing front to back
    best = float('-inf')
    for x, y in points:
        while dq and dq[0][0] < x - k:
            dq.popleft()               # too far to the left
        if dq:
            best = max(best, y + x + dq[0][1])
        while dq and dq[-1][1] <= y - x:
            dq.pop()                   # dominated: farther left and no better
        dq.append((x, y - x))
    return best
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Rewriting.** For `i < j`, `xᵢ < xⱼ`, so the expression is `(yⱼ + xⱼ) + (yᵢ − xᵢ)`, and the constraint is `xᵢ ≥ xⱼ − k`. For a fixed `j` the first part is a constant, so the best partner is the earlier point with the largest `yᵢ − xᵢ` inside the window `[xⱼ − k, xⱼ)`.

**The deque.** The window's left end `xⱼ − k` only moves right as `j` advances, so expired points leave from the front, exactly like index expiry. A point `i` is dominated by a later point `t` whose value `y − x` is at least `yᵢ − xᵢ`: `t` stays in the window at least as long and is at least as good. So the deque holds undominated points with decreasing `y − x`, and the front is the window maximum (section D). Reading the front **before** pushing point `j` ensures `i < j`. Each point is pushed and popped once: `O(n)`, against `O(n²)` for all pairs.

Next chapter: [Heap Patterns: Top-K, K-Way Merge, Two Heaps](https://sanoy24.github.io/dsa-academy-site/heap-patterns/index.md)
