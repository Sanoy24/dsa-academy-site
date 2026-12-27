---
title: "Monotonic Stack"
description: "One loop that solves next greater element, largest rectangle in a histogram and sum of subarray minimums in O(n). 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/
chapter: 43
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["stacks"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Monotonic Stack

Next greater element and its many disguises.

Chapter 43 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Compute the **next greater element** of every position in `O(n)` with a stack of indices still waiting for an answer, and prove both that each answer is right and that the loop is linear (**each index is pushed once and popped at most once**).
- Derive all four variants (next/previous × greater/smaller) from one loop, and choose **strict or non-strict** comparisons deliberately when values repeat.
- Handle **circular** arrays by scanning twice, and read the "previous" answer from the top of the stack after popping.
- Use the **contribution technique**: count, for each element, the subarrays in which it is the minimum (or maximum), with a tie-breaking rule that counts every subarray exactly once.
- Solve **largest rectangle in a histogram** and **trapping rain water** with a stack, and prove the histogram method finds the optimum.
- Recognise the stack as a **greedy** tool (remove `k` digits, smallest subsequence of distinct letters) and argue why popping is safe.

**Builds on:**

- [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md): You need push, pop and peek on a Python list (`append`, `pop()`, `[-1]`, all amortized `O(1)`), checking emptiness before reading the top, and the amortized argument from that chapter: a loop that pushes and pops each element at most once is `O(n)` in total even when one step pops many.

## Introduction

Picture people standing in a row, all facing right, each wanting to know who is the first taller person ahead of them. Walk along the row from the left, keeping a line of people who are **still waiting** for an answer. When someone new arrives, everyone in the waiting line who is shorter than the newcomer has their answer: it is the newcomer. They leave the line. Then the newcomer joins it. Nobody who leaves ever comes back, and the people still waiting are always ordered from tallest (first in line) to shortest (last).

That waiting line is a **monotonic stack**: a stack whose values stay sorted because every push first pops whatever would break the order. It answers "next greater", "previous smaller" and their relatives for every position in one pass. The comparison with the obvious double loop depends on the input: on random data the double loop is quick, because a larger value is usually close by, but on a decreasing array of `2 × 10⁴` items it took **11.9 s** in CPython, against **0.003 s** for the stack. The stack is `O(n)` for every input.

**Predict:** For `[2, 1, 2, 4, 3]`, what is the next strictly greater value to the right of the item at index 1 (the value 1)?

**Answer:** 2. **2**, the item at index 2, right next to it. The full answer is `[4, 2, 4, -1, -1]`: the first 2 must look past the other 2 (equal is not greater) to the 4, and nothing to the right of 4 or 3 is larger.

## Next greater element: a stack of waiting indices

**Problem.** For each index `i` of `a`, find the first value to the right of `i` that is strictly greater than `a[i]`, or `−1`. The brute force scans right from every `i`: `O(n²)` in the worst case (a decreasing array, where every scan runs to the end).

**The idea.** Scan left to right. Keep a stack of the indices that have **not yet found** their next greater value. When `x = a[i]` arrives, every waiting index `j` with `a[j] < x` has found it: `x` is the first greater value after `j`. Pop those indices and record `x` for each. Then push `i`, which starts waiting. Indices still on the stack at the end have no greater value to their right (listing 1).

```text
stack, bottom to top: [2, 2]
```

The stack for `[2, 1, 2, 4, 3]` just after index 2 is processed: indices 0 and 2, both holding 2. Index 1 (value 1) was popped by the 2 at index 2, which became its answer. The two 2s wait together: equal is not greater.

> **Invariant and correctness**
>
> **Invariant (after each step):** the stack holds, bottom to top, increasing indices whose values are **non-increasing**, and these are exactly the indices seen so far that have no greater value after them yet. It holds initially (empty). Processing `x` pops exactly the top entries with values `< x`; because values are non-increasing from bottom to top, those are the entries at the top, and the loop stops at the first value `≥ x`. Pushing `i` keeps the order (every value left on top is `≥ x`).
>
> **Each recorded answer is right.** Suppose `j` is popped while processing `i`, so `a[j] < a[i]`. Could some `k` with `j < k < i` have `a[k] > a[j]`? When `k` was processed, `j` was on the stack, and every entry above `j` had value `≤ a[j] < a[k]` (non-increasing order). So the `while` loop at `k` would have popped all of them and then `j`. Contradiction: `j` would not still be waiting at `i`. So `a[i]` is the **first** greater value after `j`.
>
> **Indices left at the end have no answer.** If `j` had a greater value later, at the first such index `k` the same argument shows `j` would be popped. So `−1` is right for every index still on the stack. ∎

> **Why the nested loop is O(n): each index is pushed once and popped at most once**
>
> Every iteration of the inner `while` pops one index. Each index is pushed exactly once (at its own step) and can be popped at most once afterwards. So across the **whole** run there are at most `n` pops, and the total work is `O(n)` for the outer loop plus `O(n)` for all pops together: `O(n)`, amortized `O(1)` per element ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md), aggregate method). One step can pop many indices (the 4 in `[3, 2, 1, 4]` pops three), but those pops are paid for by three earlier pushes. Potential-method view: with `Φ` = stack size, a step that pops `p` indices costs `1 + p` and changes `Φ` by `1 − p`, so its amortized cost is `2`.

Measured in CPython. On random data the brute force stops early (a larger value is usually a few steps away), so its average is fast; its worst case is quadratic (×4.8 when `n` doubles). The stack is linear on every input.

| input (`n`) | double loop | stack |
| --- | --- | --- |
| decreasing, `10⁴` | 2.49 s | 0.0015 s |
| decreasing, `2 × 10⁴` | 11.9 s | 0.0031 s |
| random, `2 × 10⁴` | 0.016 s | 0.0048 s |
| random, `10⁶` | not run | 0.27 s |

## Four variants, one loop, and what to do with ties

Two choices define the variant: the **direction** (next = first to the right, previous = first to the left) and the **relation** (greater or smaller, strict or not). One left-to-right pass produces both directions at once:

- **Next** answers are assigned **when an index is popped**: the element that pops `j` is `j`'s next element satisfying the relation.
- **Previous** answers are read **from the top after popping**: once everything that fails the relation has been popped, the top (if any) is the nearest earlier element that satisfies it (listing 2).

The pop condition is the **negation of what may stay**. For "next greater" a waiting index stays while the newcomer is not greater: `a[top] >= x` stays, so pop on `<`.

| you want | stack values (bottom → top) | pop while `a[top] … x` | answer |
| --- | --- | --- | --- |
| next strictly greater | non-increasing | `<` | at pop |
| next greater or equal | strictly decreasing | `<=` | at pop |
| next strictly smaller | non-decreasing | `>` | at pop |
| next smaller or equal | strictly increasing | `>=` | at pop |
| previous strictly greater | strictly decreasing | `<=` | top after popping |
| previous strictly smaller | strictly increasing | `>=` | top after popping |

> **Why the top after popping is the previous strictly smaller element**
>
> Pop while `a[top] >= x`, then read the top. Let `p` be the largest index `< i` with `a[p] < x`. Every `k` with `p < k < i` has `a[k] ≥ x > a[p]`, so no index between `p` and `i` ever popped `p` (popping `p` needs a value `≤ a[p]`). And `x` does not pop it (`a[p] < x`). So `p` is on the stack. Every index above `p` on the stack is larger than `p`, so by the choice of `p` its value is `≥ x`, and it is popped now. Hence the top is `p`, or the stack is empty when there is no such `p`. ∎

**Ties.** With equal values the strict and non-strict variants give different answers, and both appear in problems. For `[2, 1, 2]`, the next strictly greater of index 0 is `−1`, but its next greater-or-equal is index 2. Decide which one the problem means before choosing `<` or `<=`, and test an input with repeated values.

## Circular arrays: scan twice

In a circular array the element after the last is the first. The next greater of `j` may then lie to its left, "around the corner". Scan the indices `0 … 2n − 1` and read `a[i % n]`: the second pass lets every waiting index see the elements before it. **Push only in the first pass** (`i < n`), so each index is pushed once; pops can happen in either pass (listing 3).

**Why two passes are enough.** The circular "next" of `j` is among the `n − 1` elements that follow it around the circle, which are positions `j + 1 … j + n − 1` of the doubled sequence, all before `2n`. The single-pass proof applies to the doubled sequence. **Cost:** `2n` outer steps and at most `n` pops: `O(n)`. An element equal to the maximum keeps `−1`, since nothing anywhere is strictly larger.

## Contribution technique: sum of subarray minimums

**Problem.** Sum `min(sub)` over all `n(n + 1)/2` contiguous subarrays. Enumerating them is `O(n²)`. Instead, turn the sum around: **each element contributes its value once for every subarray in which it is the minimum.** If `a[i]` is the minimum of exactly `cᵢ` subarrays, the answer is `Σ a[i] · cᵢ`.

Let `L` be the index of the previous element that is smaller and `R` the index of the next one (or `−1` and `n`). Then `a[i]` is the minimum of exactly the subarrays that start in `(L, i]` and end in `[i, R)`: `cᵢ = (i − L) · (R − i)`. Both `L` and `R` for every `i` come from one stack pass (listing 2), so the whole sum is `O(n)` (listing 5).

> **Ties: strict on one side, non-strict on the other**
>
> For `[2, 2]` the subarrays are `[2]`, `[2]`, `[2, 2]`: the answer is 6. If both sides stop only at **strictly** smaller values, both 2s claim `[2, 2]`: `2 · 1 · 2 + 2 · 2 · 1 = 8`. If both sides stop at smaller **or equal** values, neither claims it: `2 + 2 = 4`. The fix: previous **strictly** smaller on the left, next smaller **or equal** on the right.

> **With that rule, every subarray is counted exactly once**
>
> With `L` = previous strictly smaller and `R` = next smaller-or-equal, index `i` is counted for `[s, e]` exactly when `L < s ≤ i ≤ e < R`: every item in `[s, i)` is `≥ a[i]` and every item in `(i, e]` is `> a[i]`. So `i` is a minimum of `[s, e]` and every minimum to its right is excluded: `i` is the **rightmost** position of the minimum. Conversely, the rightmost minimum of any subarray satisfies those conditions. Every subarray has exactly one rightmost minimum, so it is counted exactly once. ∎

The same idea gives the sum of subarray **maximums** (flip the comparisons), the sum of **ranges** `max − min` (practice problem 3), and "for how many subarrays is `a[i]` the minimum?" in general. Results can be large: interview versions often ask for the answer modulo `10⁹ + 7`; Python integers do not overflow, so take the remainder only at the end.

## Largest rectangle in a histogram

Bars of width 1 have heights `h`. The largest axis-aligned rectangle under the bars has some bar as its **shortest** bar, and then it extends left and right exactly as far as the bars stay at least that tall. So for each bar the best rectangle where it is the minimum has width `R − L − 1`, with `L`, `R` its nearest strictly lower bars on each side: the contribution idea again, maximised instead of summed.

Listing 4 does it in **one pass**. Keep indices with increasing heights. When a bar of height `h` arrives, every bar on top with height `≥ h` has found its right boundary (the current index); after popping it, the new top is its left boundary. A sentinel bar of height 0 at the end flushes every remaining bar. Each bar is pushed and popped once: `O(n)`. Measured: `n = 5000`, trying every range took **2.5 s** against **0.002 s** for the stack.

> **Why the one-pass version finds the optimum, even with equal heights**
>
> A bar popped by an **equal** bar gets a right boundary that is too close, so its own rectangle is too narrow. That is harmless. Take an optimal rectangle of height `H` over bars `[s, e]`, extended as far as possible (so `h[s − 1] < H` and `h[e + 1] < H`, or those are the ends). Let `j` be the **rightmost** bar in `[s, e]` with height `H`. To its right inside the range all bars are `> H`, and `h[e + 1] < H`, so `j` is popped exactly at index `e + 1` (or by the sentinel). Its left boundary is the previous strictly lower bar (the previous proof), which is `s − 1` because every bar in `[s, j)` is `≥ H`. So when `j` is popped the code evaluates `H · (e − s + 1)`, the optimum. ∎

**Maximal rectangle of 1s in a binary matrix** (practice problem 5) reduces to this: for each row, the heights are the numbers of consecutive 1s ending at that row in each column, and the answer is the best histogram over all rows: `O(R · C)`.

## Trapping rain water, layer by layer

[Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) solved trapping rain water by columns: the water above position `i` is `min(Lᵢ, Rᵢ) − h[i]`, where `Lᵢ`, `Rᵢ` are the tallest bars on each side. A monotonic stack computes the same total by **horizontal layers** (listing 6). Keep bars with **decreasing** heights. When a taller bar `h` arrives at `i` and pops a bar `bottom`, the bar below it on the stack (`left`) and the new bar form the two walls of a basin over `bottom`: width `i − left − 1`, depth `min(h[left], h) − h[bottom]`. If nothing is left after popping, there is no left wall and no water.

```text
array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]
highlighted indexes: 2, 4, 5, 6, 9
```

Heights `[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]`: 6 units of water, above the highlighted bars (1 at index 2, 1 at 4, 2 at 5, 1 at 6, 1 at 9). The stack adds them as four layers: at index 3, 1 unit over index 2; at index 6, 1 over index 5; at index 7, a layer of width 3 and depth 1 over indices 4–6; at index 10, 1 over index 9.

**Why the layers add up to the column total.** Each pop settles one horizontal band: between the walls `left` and `i`, from the floor's height up to the lower wall. Bars inside a basin are popped from the lowest level upwards, and each band starts where the previous band of that basin ended, so the bands never overlap and together they fill exactly the water above each column. Both methods are `O(n)`; two pointers uses `O(1)` space, the stack `O(n)`. The stack version also works **online**, when bars arrive one at a time and you never see the right end in advance.

## The stack as a greedy: remove k digits

**Problem.** Remove `k` digits from the number string `num` so that the result is as small as possible. Numbers with the same length compare by their first differing digit, so the leftmost digits matter most. The rule: **if a digit is followed by a smaller digit, remove it.** A stack applies the rule in one pass (listing 7): while the top is larger than the incoming digit and removals remain, pop it.

> **Why the first descent is the right digit to remove**
>
> Removing exactly one digit from `d₁d₂…dₘ`: let `p` be the first position with `dₚ > dₚ₊₁` (or `p = m` if the digits never decrease). Removing `dₚ` puts `dₚ₊₁` at position `p` and leaves positions `1 … p − 1` unchanged. Removing an earlier digit `dᵣ` (`r < p`) puts `dᵣ₊₁ ≥ dᵣ` at position `r`: no better, because the digits before `p` never decrease. Removing a later digit keeps `dₚ` at position `p`, larger than the `dₚ₊₁` the first choice put there. So removing the first descent is an optimal single removal. For `k` removals, an exchange argument shows that some optimal set of `k` removals contains this digit, so repeating the single step `k` times is optimal. The stack performs these steps in order without rescanning: a pop happens exactly when "the kept digit before me is larger". ∎

If removals remain at the end, the stack is non-decreasing, so the best digits to drop are the last ones. Strip leading zeros and return `"0"` for an empty result. **Smallest subsequence with each distinct letter once** (practice problem 4) is the same greedy with one more condition: pop a larger letter only if it appears again later.

## Cartesian trees and when to use something else

*Advanced/Optional*

The previous-smaller / next-smaller pairs describe a tree. The **Cartesian tree** of an array (distinct values) has the minimum at the root, the part to its left as the left subtree and the part to its right as the right subtree, recursively. The parent of each element is the **larger** of its previous smaller and next smaller elements, and the monotonic stack builds the whole tree in `O(n)`: the last element popped while processing `i` becomes `i`'s left child, and `i` becomes the right child of the new top. The tree turns range-minimum queries into lowest-common-ancestor queries, the basis of the theoretically optimal range-minimum structures.

**When a stack is not the tool.** "Nearest greater" questions with arbitrary ranges or updates (the minimum of `a[l..r]` for many `(l, r)`) need a [Sparse Table](https://sanoy24.github.io/dsa-academy-site/sparse-tables/index.md) or a [Segment Tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md). Questions about a **window** that slides need removals at the old end too: that is the deque of [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md). And "next greater" with respect to a different order than array position (closest larger value anywhere) is a sorted-structure question, not a stack one.

## See it

*Interactive figure on the page: Step through next greater element. One value can pop many indices, yet the total number of pops never exceeds `n`.*

```text
array: [2, 1, 2, 4, 3]
i -> index 3
highlighted indexes: 3
```

Next greater for `[2, 1, 2, 4, 3]`. When the 4 at index 3 arrives, the waiting indices 2 and 0 (values 2, 2) are popped and get the answer 4; index 1 was already answered by index 2. Result `[4, 2, 4, -1, -1]`.

```text
stack, bottom to top: [3, 2, 1]
```

For `[3, 2, 1, 4]`, the stack before index 3 holds three waiting indices (0, 1, 2) with decreasing values, the smallest on top. The 4 pops all three in one step; this is the "one step pops many" case that the amortized argument pays for with three earlier pushes.

```text
array: [2, 1, 5, 6, 2, 3]
L -> index 1
R -> index 4
highlighted indexes: 2, 3
```

Histogram `[2, 1, 5, 6, 2, 3]`. The bar of height 5 has previous lower bar at index 1 and next lower bar at index 4, so its rectangle spans indices 2–3: `5 × 2 = 10`, the maximum.

```text
array: [3, 1, 2, 4]
L -> index -1
R -> index 4
highlighted indexes: 1
```

Sum of subarray minimums for `[3, 1, 2, 4]`. The 1 at index 1 has no smaller element on either side (`L = −1`, `R = 4`), so it is the minimum of `(1 − (−1)) · (4 − 1) = 6` subarrays and contributes 6 of the total 17.

## The code

### Listing 1: Next greater element with a monotonic stack

```python
def next_greater(a):
    """ans[i] = the first value to the right of a[i] that is strictly larger, or -1."""
    ans = [-1] * len(a)
    stack = []                     # indices still waiting; their values never increase upward
    for i, x in enumerate(a):
        while stack and a[stack[-1]] < x:
            ans[stack.pop()] = x   # x is the first larger value after that index
        stack.append(i)            # i waits for its own answer
    return ans                     # indices left on the stack keep -1

print(next_greater([2, 1, 2, 4, 3]))   # [4, 2, 4, -1, -1]
print(next_greater([5, 4, 3, 2, 1]))   # [-1, -1, -1, -1, -1]
print(next_greater([1, 3, 2, 4]))      # [3, 4, 4, -1]
```

- Lines 3–4: Every answer starts as `−1`, so indices that never get popped need no special handling. The stack holds **indices**, not values: we need to know where to write the answer, and indices also give distances (daily temperatures).
- Lines 6–7: Pop while the waiting top is **smaller** than the newcomer. Because the stack values are non-increasing upward, these are exactly the waiting indices with a value below `x`, and `x` is the first larger value after each of them (proof in section D).
- Line 8: Push after popping, so the stack stays sorted. Each index is pushed once and popped at most once: at most `2n` stack operations in total, `O(n)`.

### Listing 2: Previous and next smaller in one pass

```python
def smaller_neighbours(a):
    """left[i]  = index of the previous strictly smaller value, or -1.
    right[i] = index of the next smaller-or-equal value, or len(a)."""
    n = len(a)
    left, right = [-1] * n, [n] * n
    stack = []                         # indices with strictly increasing values
    for i, x in enumerate(a):
        while stack and a[stack[-1]] >= x:
            right[stack.pop()] = i     # x is the first value <= a[j] after j
        left[i] = stack[-1] if stack else -1   # the top is now the previous strictly smaller
        stack.append(i)
    return left, right

print(smaller_neighbours([3, 1, 4, 1, 5]))   # ([-1, -1, 1, -1, 3], [1, 3, 3, 5, 5])
print(smaller_neighbours([2, 2]))            # ([-1, -1], [1, 2])
```

- Lines 1–3: The asymmetric pair (strict on the left, non-strict on the right) is exactly what the contribution technique needs to count each subarray once.
- Lines 8–9: Popping on `>=` assigns each popped index its **next smaller-or-equal** element.
- Line 10: After popping everything `≥ x`, the top is the **previous strictly smaller** element (proof in section D). One pass, two answers per index, `O(n)`.

### Listing 3: Next greater in a circular array

```python
def next_greater_circular(a):
    """Like next_greater, but the search may wrap around from the end to the start."""
    n = len(a)
    ans = [-1] * n
    stack = []
    for i in range(2 * n):             # walk the array twice
        x = a[i % n]
        while stack and a[stack[-1]] < x:
            ans[stack.pop()] = x
        if i < n:
            stack.append(i)            # push each index only during the first pass
    return ans

print(next_greater_circular([1, 2, 1]))         # [2, -1, 2]
print(next_greater_circular([1, 2, 3, 4, 3]))   # [2, 3, 4, -1, 4]
```

- Lines 6–7: Indices `n … 2n − 1` stand for the array again; `i % n` reads the same values. They are the elements "after the corner".
- Lines 10–11: Pushing only in the first pass keeps `n` pushes in total. Second-pass elements only answer indices that are still waiting.

### Listing 4: Largest rectangle in a histogram

```python
def largest_rectangle(heights):
    stack = []                                    # indices of bars, heights increasing upward
    best = 0
    for i, h in enumerate(heights + [0]):         # a 0-height sentinel flushes the stack
        while stack and heights[stack[-1]] >= h:
            top = stack.pop()                     # i is top's right boundary
            left = stack[-1] if stack else -1     # previous strictly lower bar
            best = max(best, heights[top] * (i - left - 1))
        stack.append(i)
    return best

print(largest_rectangle([2, 1, 5, 6, 2, 3]))   # 10
print(largest_rectangle([2, 4]))               # 4
print(largest_rectangle([3, 3, 3]))            # 9
```

- Line 4: The extra bar of height 0 is lower than every real bar, so at the end it pops all of them and their rectangles are evaluated. Without it you need a second loop over what is left.
- Lines 5–8: When `top` is popped, the bars strictly between `left` and `i` are all at least `heights[top]`, so the rectangle of that height spans width `i - left - 1`. Section D shows that equal heights cannot hide the optimum.
- Line 9: Every index is pushed and popped once: `O(n)` time, `O(n)` stack.

### Listing 5: Sum of subarray minimums by contribution

```python
def sum_subarray_mins(a):
    """Sum of min(sub) over all non-empty contiguous subarrays of a."""
    n = len(a)
    left, right = [-1] * n, [n] * n
    stack = []
    for i, x in enumerate(a):
        while stack and a[stack[-1]] >= x:
            right[stack.pop()] = i               # next smaller-or-equal
        left[i] = stack[-1] if stack else -1     # previous strictly smaller
        stack.append(i)
    # a[i] is the rightmost minimum of (i - left[i]) * (right[i] - i) subarrays.
    return sum(a[i] * (i - left[i]) * (right[i] - i) for i in range(n))

print(sum_subarray_mins([3, 1, 2, 4]))           # 17
print(sum_subarray_mins([11, 81, 94, 43, 3]))    # 444
print(sum_subarray_mins([2, 2]))                 # 6
```

- Lines 4–10: The neighbour pass of listing 2: strict on the left, non-strict on the right.
- Lines 11–12: Starts in `(left[i], i]` times ends in `[i, right[i])`. The tie rule makes `i` the rightmost minimum of each of those subarrays, so no subarray is counted twice or missed.

### Listing 6: Trapping rain water with a stack

```python
def trap(height):
    stack = []                         # indices of bars, heights decreasing upward
    water = 0
    for i, h in enumerate(height):
        while stack and height[stack[-1]] < h:
            bottom = stack.pop()       # the floor of a basin
            if not stack:
                break                  # no wall on the left: water would run off
            left = stack[-1]
            width = i - left - 1
            depth = min(height[left], h) - height[bottom]
            water += width * depth     # one horizontal layer
        stack.append(i)
    return water

print(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]))   # 6
print(trap([4, 2, 0, 3, 2, 5]))                     # 9
```

- Lines 5–6: A taller bar arrives: the popped bar is the floor of a basin whose right wall is `i`.
- Lines 7–8: With nothing below it on the stack there is no left wall, so no water above it. Leaving the `while` is safe: the stack is empty, and `i` is pushed next.
- Lines 9–12: The layer between the walls, above the floor, up to the lower wall. Equal heights give depth 0 and add nothing.

### Listing 7: Remove k digits: the stack as a greedy

```python
def remove_k_digits(num, k):
    """Smallest number (as a string) after removing k digits from num."""
    stack = []
    for d in num:
        while k and stack and stack[-1] > d:
            stack.pop()                # a larger digit before a smaller one: drop it
            k -= 1
        stack.append(d)
    if k:
        del stack[-k:]                 # the stack is non-decreasing: drop from the end
    return ''.join(stack).lstrip('0') or '0'

print(remove_k_digits('1432219', 3))   # 1219
print(remove_k_digits('10200', 1))     # 200
print(remove_k_digits('10', 2))        # 0
```

- Lines 5–7: The greedy rule from section D: while removals remain and the previous kept digit is larger than this one, removing it makes the number smaller at the earliest possible position.
- Lines 9–10: Leftover removals come off the end. The guard matters: `del stack[-0:]` would delete everything.
- Line 11: Leading zeros are not digits of a number; an empty result is `"0"`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| next/previous greater or smaller (any variant) | `Θ(n)` | `Θ(n)` | `Θ(n)` | `O(n)` | Each index is pushed once and popped at most once, so at most `2n` stack operations; the stack holds up to `n` indices (a decreasing array for next greater). |
| circular next greater | – | – | `Θ(n)` | `O(n)` | `2n` outer steps, `n` pushes, at most `n` pops. |
| sum of subarray minimums / ranges | – | – | `Θ(n)` | `O(n)` | One neighbour pass (two for ranges), then one `O(1)` product per index. |
| largest rectangle in a histogram | – | – | `Θ(n)` | `O(n)` | One pass with a sentinel; each bar pushed and popped once. |
| maximal rectangle in an `R × C` binary matrix | – | – | `Θ(RC)` | `O(C)` | One histogram pass of `O(C)` per row. |
| trapping rain water (stack) | – | – | `Θ(n)` | `O(n)` | Each bar popped once; two pointers do it in `O(1)` space. |
| remove `k` digits | – | – | `Θ(n)` | `O(n)` | Each digit pushed once and popped at most once. |
| brute force nearest greater | `Θ(n)` | – | `Θ(n²)` | `O(1)` | Best when the answer is always adjacent (increasing input); worst on a decreasing array, where every scan runs to the end. |

**Theory against practice.** The brute force is `Θ(n²)` only in the worst case; on random data its average is close to linear, because a larger value appears after a few steps on average (measured 0.016 s for `2 × 10⁴` random items versus 11.9 s for a decreasing array). Interview inputs and adversarial tests include the bad case, so the guarantee matters. The stack processes `10⁶` random items in about 0.27 s in CPython.

## Worked examples

### Next greater, step by step

Run listing 1 on `[2, 1, 2, 4, 3]`. Show the stack (as values, with indices) after each step.

**Step 1.** `i = 0`, `x = 2`: stack empty, push 0. Stack: `2(0)`.

```text
stack, bottom to top: [2]
```

**Step 2.** `i = 1`, `x = 1`: top value 2 is not `< 1`, push. Stack: `2(0) 1(1)`.

```text
stack, bottom to top: [2, 1]
```

**Step 3.** `i = 2`, `x = 2`: top 1 `< 2`, pop index 1, `ans[1] = 2`. Top 2 is not `< 2` (equal), stop. Push 2. Stack: `2(0) 2(2)`.

```text
stack, bottom to top: [2, 2]
```

**Step 4.** `i = 3`, `x = 4`: pop index 2 (`ans[2] = 4`), pop index 0 (`ans[0] = 4`). Push 3. Stack: `4(3)`.

```text
stack, bottom to top: [4]
```

**Step 5.** `i = 4`, `x = 3`: 4 is not `< 3`, push. End: indices 3 and 4 keep `−1`. Answer `[4, 2, 4, -1, -1]`, with 3 pops and 5 pushes in total.

```text
stack, bottom to top: [4, 3]
```

**Takeaway:** An index leaves the stack exactly when its answer arrives; whatever is left at the end has no answer.

### Sum of subarray minimums by contribution

Compute the sum of subarray minimums of `[3, 1, 2, 4]` with the contribution formula, and check it against the list of subarrays.

**Step 1.** Neighbours (previous strictly smaller, next smaller-or-equal): index 0 (3): `L = −1`, `R = 1`. Index 1 (1): `L = −1`, `R = 4`. Index 2 (2): `L = 1`, `R = 4`. Index 3 (4): `L = 2`, `R = 4`.

```text
array: [3, 1, 2, 4]
```

**Step 2.** Counts `(i − L)(R − i)`: `1 · 1 = 1`, `2 · 3 = 6`, `1 · 2 = 2`, `1 · 1 = 1`. They add to `10 = 4 · 5/2`, the number of subarrays: every subarray is counted once.

**Step 3.** Contributions: `3 · 1 + 1 · 6 + 2 · 2 + 4 · 1 = 3 + 6 + 4 + 4 = 17`.

**Step 4.** Check by listing: length 1: `3 + 1 + 2 + 4 = 10`; length 2: `min(3,1) + min(1,2) + min(2,4) = 1 + 1 + 2 = 4`; length 3: `1 + 1 = 2`; length 4: 1. Total `10 + 4 + 2 + 1 = 17` ✓.

**Takeaway:** Sum over subarrays = sum over elements of value × number of subarrays it wins. The counts must add up to `n(n + 1)/2`; that is a cheap self-check.

### Largest rectangle with the sentinel

Run listing 4 on `[2, 1, 5, 6, 2, 3]` and list every rectangle it evaluates.

**Step 1.** `i = 1` (h 1): pop bar 0 (h 2), left `−1`: area `2 · 1 = 2`. Push 1. Then push 2 (5) and 3 (6).

```text
array: [2, 1, 5, 6, 2, 3]
i -> index 1
highlighted indexes: 0
```

**Step 2.** `i = 4` (h 2): pop bar 3 (6), left 2: `6 · 1 = 6`. Pop bar 2 (5), left 1: `5 · 2 = 10`. Bar 1 (1) stays. Push 4, then push 5 (3).

```text
array: [2, 1, 5, 6, 2, 3]
left -> index 1
i -> index 4
highlighted indexes: 2, 3
```

**Step 3.** Sentinel `i = 6` (h 0): pop bar 5 (3), left 4: `3 · 1 = 3`. Pop bar 4 (2), left 1: `2 · 4 = 8`. Pop bar 1 (1), left `−1`: `1 · 6 = 6`.

```text
array: [2, 1, 5, 6, 2, 3]
left -> index 1
highlighted indexes: 2, 3, 4, 5
```

**Step 4.** Best of `2, 6, 10, 3, 8, 6`: **10** (height 5 over bars 2–3). Six bars, six pops, seven pushes counting the sentinel.

**Takeaway:** Each popped bar is evaluated as the shortest bar of the widest rectangle around it; the sentinel makes sure every bar is popped.

### Remove k digits

Run listing 7 on `num = "1432219"`, `k = 3`, and explain each removal.

**Step 1.** `1`: push. `4`: push (1 < 4). `3`: top 4 > 3, pop 4 (`k = 2`); push 3. Stack `1 3`. Removing the 4 makes the second digit 3 instead of 4.

```text
stack, bottom to top: [1, 3]
```

**Step 2.** `2`: top 3 > 2, pop (`k = 1`); top 1 < 2, push. Stack `1 2`. `2`: equal, push. Stack `1 2 2`.

```text
stack, bottom to top: [1, 2, 2]
```

**Step 3.** `1`: top 2 > 1, pop (`k = 0`). No removals left, so push 1. Stack `1 2 1`. `9`: push. Stack `1 2 1 9`.

```text
stack, bottom to top: [1, 2, 1, 9]
```

**Step 4.** Result **"1219"**. Note the stack is not monotone at the end: once `k` reaches 0 the greedy stops popping. Checking all `C(7, 3) = 35` ways to remove three digits confirms 1219 is the minimum.

**Takeaway:** A monotonic stack can enforce a greedy rule ("never keep a larger digit before a smaller one") with a budget; each pop spends one removal.

## Mistakes and edge cases

### Storing values instead of indices

With values on the stack you cannot write `ans[j]`, compute distances (daily temperatures) or widths (histogram), and duplicates become ambiguous. Store indices and read `a[stack[-1]]` for the value.

### The wrong comparison for ties

`<` versus `<=` changes the answer whenever values repeat: next strictly greater of `[2, 1, 2]` at index 0 is `−1`, next greater-or-equal is index 2. In contribution problems, using strict (or non-strict) on **both** sides double-counts (or misses) subarrays with repeated minimums: `[2, 2]` gives 8 or 4 instead of 6. Always test with duplicates.

### Forgetting what is left on the stack

Indices still on the stack after the loop have no answer in that direction. Either initialise answers to the "none" value (`−1`, `n`, 0 days) or flush with a sentinel (histogram). Forgetting the flush is the classic histogram bug: `[1, 2, 3, 4, 5]` returns 0 instead of 9.

### "A while inside a for is O(n²)"

Count the pops, not the loops: each index is pushed once and popped at most once, so the inner loop runs at most `n` times in total. State this in interviews; it is the whole complexity argument.

### Empty input, one element, all equal, sorted input

- Empty and single-element arrays: the loop should simply return the "none" answers.
- All equal: with strict pops nothing is popped and the stack grows to `n`; with non-strict pops each element pops the previous one.
- Increasing input: every step pops exactly one index (next greater); decreasing input: nothing is popped until the end. Both are `O(n)`.
- Circular arrays: push only in the first pass. Pushing `i % n` again doubles the stack work for nothing, and pushing the raw `i` reads `a[i]` past the end of the array.

### Not recognising the disguise

The signal is "for each element, the nearest element to the left or right that is larger or smaller", even when the story is about temperatures, stock prices, buildings with a view, car fleets or people in a queue. Say: "for each position I need the first larger value to the right; a monotonic stack gives all of them in `O(n)` because each index is pushed and popped once." Then decide strictness from the statement.

## Summary

- **Monotonic stack:** a stack of indices kept sorted by value; each new element first pops everything that breaks the order. Popped indices get their **next** answer (the new element); the top after popping is the new element's **previous** answer.
- **Correctness:** an index waits until the first element that beats it; anything between would have popped it earlier. Indices left at the end have no answer.
- **`O(n)`:** each index is pushed once and popped at most once (aggregate), or `Φ` = stack size (potential). Brute force is `Θ(n²)` on a decreasing array (11.9 s vs 0.003 s at `2 × 10⁴`).
- **Variants:** pop on `<` for next strictly greater, `<=` for next greater-or-equal, `>`/`>=` for smaller. Decide strictness from the problem and test duplicates.
- **Circular:** loop `range(2 * n)` with `a[i % n]`, push only when `i < n`.
- **Contribution:** the sum of subarray minimums is `Σ a[i] · (i − L)(R − i)` with previous **strictly** smaller and next smaller-**or-equal** (each subarray counted at its rightmost minimum). Ranges = maxes − mins.
- **Histogram:** pop bars `≥ h`; width `i − left − 1`; a 0 sentinel flushes. Maximal rectangle = a histogram per row. **Rain water:** layers between walls (two pointers do columns in `O(1)` space).
- **Greedy:** remove `k` digits pops a larger digit before a smaller one; smallest distinct subsequence pops only letters that appear again.

### Templates

#### Next greater (answer at pop time)

```python
ans = [-1] * len(a)
stack = []                            # indices
for i, x in enumerate(a):
    while stack and a[stack[-1]] < x: # < : strictly greater;  <= : greater or equal
        ans[stack.pop()] = x          # or i - j for a distance, or i for an index
    stack.append(i)
```

#### Previous strictly smaller (answer from the top)

```python
left = []
stack = []
for i, x in enumerate(a):
    while stack and a[stack[-1]] >= x:
        stack.pop()
    left.append(stack[-1] if stack else -1)
    stack.append(i)
```

#### Contribution: sum over subarrays of the minimum

```python
left, right = [-1] * n, [n] * n
stack = []
for i, x in enumerate(a):
    while stack and a[stack[-1]] >= x:
        right[stack.pop()] = i               # next smaller-or-equal
    left[i] = stack[-1] if stack else -1     # previous strictly smaller
    stack.append(i)
total = sum(a[i] * (i - left[i]) * (right[i] - i) for i in range(n))
```

#### Largest rectangle in a histogram

```python
stack, best = [], 0
for i, h in enumerate(heights + [0]):
    while stack and heights[stack[-1]] >= h:
        top = stack.pop()
        left = stack[-1] if stack else -1
        best = max(best, heights[top] * (i - left - 1))
    stack.append(i)
```

## Practice problems

### Next greater element I

- Level: beginner
- Patterns: Monotonic stack, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/#pr-monotonic-stack-next-greater-i

`nums2` has distinct values, and `nums1` is a subset of `nums2`. For each `x` in `nums1`, find the first value to the right of `x` **in `nums2`** that is greater than `x`, or `−1`.

#### Examples

```text
nums1 = [4, 1, 2], nums2 = [1, 3, 4, 2]
=> [-1, 3, -1]

nums1 = [2, 4], nums2 = [1, 2, 3, 4]
=> [3, -1]
```

#### Constraints

- `1 ≤ len(nums1) ≤ len(nums2) ≤ 1000`
- values distinct, `0 ≤` value `≤ 10⁴`

#### Hints

1. Finding `x` in `nums2` and scanning right is `O(mn)`.
2. Compute the next greater of **every** value of `nums2` once.
3. Values are distinct, so a dict from value to its next greater answers each query in `O(1)`.

#### Brute force

For each query, locate it in `nums2` and scan to the right.

```python
def next_greater_element(nums1, nums2):
    out = []
    for x in nums1:
        j = nums2.index(x)
        ans = -1
        for y in nums2[j + 1:]:
            if y > x:
                ans = y
                break
        out.append(ans)
    return out
```

Time: `O(m · n)`. Space: `O(n)` for the slice.

#### Optimized solution

One monotonic-stack pass over `nums2` into a dict, then look up each query.

```python
def next_greater_element(nums1, nums2):
    greater = {}
    stack = []                          # values waiting (distinct, so values are enough)
    for x in nums2:
        while stack and stack[-1] < x:
            greater[stack.pop()] = x
        stack.append(x)
    return [greater.get(x, -1) for x in nums1]
```

Time: `O(m + n)`. Space: `O(n)`.

#### Why it works

The loop is listing 1 over `nums2`, so by the correctness proof each popped value gets its first greater value to the right, and values never popped have none (`get` returns `−1`). Because values are distinct, a value identifies its position, so the stack can hold values and the dict can be keyed by value. Each value is pushed and popped at most once: `O(n)`, plus `O(1)` per query.

### Daily temperatures

- Level: easy
- Patterns: Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/#pr-monotonic-stack-daily-temperatures

For each day `i` of `temps`, return how many days you have to wait after day `i` for a strictly warmer temperature, or 0 if it never comes.

#### Examples

```text
temps = [73, 74, 75, 71, 69, 72, 76, 73]
=> [1, 1, 4, 2, 1, 1, 0, 0]

temps = [30, 60, 90]
=> [1, 1, 0]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `30 ≤ temps[i] ≤ 100`

#### Hints

1. This is next strictly greater, but the answer is a distance.
2. Keep indices on the stack: the distance is `i - j` when `j` is popped by `i`.

#### Brute force

Scan forward from each day.

```python
def daily_temperatures(temps):
    n = len(temps)
    out = [0] * n
    for i in range(n):
        for j in range(i + 1, n):
            if temps[j] > temps[i]:
                out[i] = j - i
                break
    return out
```

Time: `O(n²)` worst case. Space: `O(1)` extra.

#### Optimized solution

Monotonic stack of waiting days; record the distance at pop time.

```python
def daily_temperatures(temps):
    out = [0] * len(temps)
    stack = []                              # days waiting for a warmer day
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            out[j] = i - j
        stack.append(i)
    return out
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

Listing 1 with the answer replaced by the distance: the day that pops `j` is the first strictly warmer day after `j`, so `i - j` is the wait. Days never popped keep 0. With temperatures limited to 30–100, the brute force is also fine on random data, but a long cooling streak (a decreasing sequence) makes it quadratic; the stack is `O(n)` always.

### Sum of subarray ranges

- Level: medium
- Patterns: Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/#pr-monotonic-stack-subarray-ranges

The range of a subarray is its largest value minus its smallest. Return the sum of the ranges of all non-empty contiguous subarrays of `nums`, in `O(n)`.

#### Examples

```text
nums = [1, 2, 3]
=> 4

nums = [1, 3, 3]
=> 4

nums = [4, -2, -3, 4, 1]
=> 59
```

- Ranges 0, 0, 0, 1, 1, 2.

#### Constraints

- `1 ≤ n ≤ 1000` (the `O(n)` method handles `10⁵`)
- `−10⁹ ≤ nums[i] ≤ 10⁹`

#### Hints

1. Extending a subarray to the right updates its min and max in `O(1)`: an `O(n²)` method.
2. Sum of ranges = (sum of subarray maximums) − (sum of subarray minimums).
3. Compute each sum by contribution with the tie rule (strict on one side, non-strict on the other).

#### Brute force

For each start, extend right keeping a running min and max.

```python
def sub_array_ranges(nums):
    total = 0
    for i in range(len(nums)):
        lo = hi = nums[i]
        for j in range(i, len(nums)):
            lo = min(lo, nums[j])
            hi = max(hi, nums[j])
            total += hi - lo
    return total
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Contribution twice: once for maximums, once for minimums.

```python
def sub_array_ranges(nums):
    n = len(nums)
    def total_of_extremes(better):
        # Sum over subarrays of the extreme value, where better(x, y) means x wins over y.
        left, right = [-1] * n, [n] * n
        stack = []
        for i, x in enumerate(nums):
            while stack and not better(nums[stack[-1]], x):   # top does not strictly win
                right[stack.pop()] = i
            left[i] = stack[-1] if stack else -1
            stack.append(i)
        return sum(nums[i] * (i - left[i]) * (right[i] - i) for i in range(n))
    sum_max = total_of_extremes(lambda x, y: x > y)
    sum_min = total_of_extremes(lambda x, y: x < y)
    return sum_max - sum_min
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

The sum of `max − min` over subarrays splits into `Σ max − Σ min`. For minimums, `better` is "strictly smaller": a top that is not strictly smaller than `x` is popped, giving next smaller-or-equal on the right and, from the top, previous strictly smaller on the left, which is listing 5's tie rule. For maximums the same code with "strictly larger" counts each subarray at its rightmost maximum. Each pass is `O(n)` (each index pushed and popped once).

### Smallest subsequence of distinct letters

- Level: medium
- Patterns: Monotonic stack, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/#pr-monotonic-stack-remove-duplicate-letters

Return the lexicographically smallest subsequence of `s` that contains every distinct letter of `s` exactly once.

#### Examples

```text
s = "bcabc"
=> "abc"

s = "cbacdcbc"
=> "acdb"
```

#### Constraints

- `1 ≤ len(s) ≤ 10⁴`
- lowercase English letters

#### Hints

1. Like remove `k` digits: a larger letter before a smaller one should go, but only if you can still take it later.
2. Record the last index of each letter. Pop the top if it is larger than the current letter **and** appears again later.
3. Skip a letter that is already in the stack: keeping its earlier copy is never worse.

#### Brute force

Try every subsequence that uses each distinct letter once and keep the smallest (exponential; small inputs only).

```python
from itertools import combinations

def smallest_subsequence(s):
    k = len(set(s))
    best = None
    for idx in combinations(range(len(s)), k):
        t = ''.join(s[i] for i in idx)
        if len(set(t)) == k and (best is None or t < best):
            best = t
    return best
```

Time: `O(C(n, k) · k)`, exponential. Space: `O(n)`.

#### Optimized solution

Monotonic stack of letters with a "still available later" condition on popping.

```python
def smallest_subsequence(s):
    last = {c: i for i, c in enumerate(s)}     # last index of each letter
    stack, in_stack = [], set()
    for i, c in enumerate(s):
        if c in in_stack:
            continue
        while stack and stack[-1] > c and last[stack[-1]] > i:
            in_stack.discard(stack.pop())      # it can be taken again later
        stack.append(c)
        in_stack.add(c)
    return ''.join(stack)
```

Time: `O(n)`. Space: `O(σ)` for an alphabet of `σ` letters.

#### Why it works

**Invariant:** the stack is the smallest valid way to start the answer using the letters seen so far, under the constraint that every letter still has to appear. When `c` arrives and the top `t > c` occurs again later, replacing the current position of `t` by `c` makes the result smaller at that position, and `t` can still be placed later, so popping is safe (the remove-`k`-digits exchange argument). If `t` does not occur later, it must stay, and nothing below it can be popped either. A letter already in the stack is skipped: its earlier copy is followed only by letters that were not worth popping it for, so moving it later cannot help. Each letter is pushed and popped at most once per occurrence: `O(n)`.

### Maximal rectangle of 1s

- Level: hard
- Patterns: Monotonic stack, Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/#pr-monotonic-stack-maximal-rectangle

Given a binary matrix of `"0"` and `"1"` characters, return the area of the largest rectangle containing only `"1"`s.

#### Examples

```text
matrix = [["1","0","1","0","0"], ["1","0","1","1","1"], ["1","1","1","1","1"], ["1","0","0","1","0"]]
=> 6

matrix = [["0"]]
=> 0
```

#### Constraints

- `1 ≤ R, C ≤ 200`

#### Hints

1. Checking every rectangle is `O(R²C²)` even with prefix sums.
2. Fix the bottom row of the rectangle. For each column, how many consecutive 1s end at that row?
3. Those counts are a histogram. The answer is the largest histogram rectangle over all rows.

#### Brute force

Try every pair of corners and test with a 2D prefix sum.

```python
def maximal_rectangle(matrix):
    R, C = len(matrix), len(matrix[0])
    S = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            S[r + 1][c + 1] = (matrix[r][c] == '1') + S[r][c + 1] + S[r + 1][c] - S[r][c]
    best = 0
    for r1 in range(R):
        for r2 in range(r1, R):
            for c1 in range(C):
                for c2 in range(c1, C):
                    area = (r2 - r1 + 1) * (c2 - c1 + 1)
                    ones = S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]
                    if ones == area:
                        best = max(best, area)
    return best
```

Time: `O(R²C²)`. Space: `O(RC)`.

#### Optimized solution

Row by row, update column heights and run the histogram stack.

```python
def maximal_rectangle(matrix):
    C = len(matrix[0])
    heights = [0] * C
    best = 0
    for row in matrix:
        for c in range(C):
            heights[c] = heights[c] + 1 if row[c] == '1' else 0
        stack = []
        for i, h in enumerate(heights + [0]):        # histogram pass with a sentinel
            while stack and heights[stack[-1]] >= h:
                top = stack.pop()
                left = stack[-1] if stack else -1
                best = max(best, heights[top] * (i - left - 1))
            stack.append(i)
    return best
```

Time: `O(RC)`. Space: `O(C)`.

#### Why it works

Every all-1 rectangle has a bottom row `r`. In that row, column `c` has `heights[c]` consecutive 1s ending at `r`, so a rectangle with bottom row `r`, columns `c1 … c2` and height `t` consists of 1s exactly when `t ≤ min(heights[c1..c2])`. The largest such rectangle is the largest rectangle under the histogram `heights`, which the stack pass finds (section D proof). Taking the best over all rows covers every rectangle. Updating heights is `O(C)` per row and so is the histogram pass: `O(RC)` in total.

### 132 pattern

- Level: interview
- Patterns: Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/monotonic-stack/#pr-monotonic-stack-132-pattern

Return `True` if there are indices `i < j < k` with `nums[i] < nums[k] < nums[j]` (a "132" shape), and argue that your method finds one whenever one exists.

#### Examples

```text
nums = [1, 2, 3, 4]
=> False

nums = [3, 1, 4, 2]
=> True

nums = [-1, 3, 2, 0]
=> True
```

- 1, 4, 2.

#### Constraints

- `1 ≤ n ≤ 2 × 10⁵`
- `−10⁹ ≤ nums[i] ≤ 10⁹`

#### Hints

1. Fix `j` as the "3". You want the smallest value to its left, and some value to its right that lies strictly between.
2. Scan from the right with a stack of candidates for the "3". Whenever the current value pops smaller values, each popped value is a valid "2" with a larger "3" (the current value) to its left; remember the largest such "2".
3. If the current value is below that remembered "2", you have found the "1".

#### Brute force

For each `j`, track the minimum to its left, then look for a `k` to its right in between.

```python
def find_132_pattern(nums):
    n = len(nums)
    low = float('inf')                      # min of nums[0..j-1]
    for j in range(n):
        for k in range(j + 1, n):
            if low < nums[k] < nums[j]:
                return True
        low = min(low, nums[j])
    return False
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Right-to-left monotonic stack; `two` is the largest popped value, a "2" with a larger "3" before it.

```python
def find_132_pattern(nums):
    stack = []                     # candidates for the "3", non-increasing upward
    two = float('-inf')            # best "2" so far: a value with a larger value to its left
    for x in reversed(nums):
        if x < two:
            return True            # x is the "1"
        while stack and stack[-1] < x:
            two = stack.pop()      # x is a "3" for the popped value
        stack.append(x)
    return False
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Soundness.** `two` is only ever set to a value `v = nums[k]` popped by some `x = nums[j]` with `j < k` and `v < nums[j]`. If a later (further left) `nums[i] < two`, then `i < j < k` and `nums[i] < nums[k] < nums[j]`: a real 132 pattern.

**`two` never decreases.** After each step every stack value is at least `two` (popped values are below `x`, so `two` `< x`, and what remains is `≥ x`), so any later pop yields a value `≥` the current `two`.

**Completeness.** Suppose `i < j < k` is a pattern. If `nums[k]` was popped before `j` is processed, then `two` `≥ nums[k]` already. Otherwise `nums[k]` is on the stack when `j` is processed; everything above it is `≤ nums[k] < nums[j]`, so `j` pops all of it and then `nums[k]`, and `two` `≥ nums[k]`. Either way, when `i` is reached (or earlier), `two` `≥ nums[k] > nums[i]`, so the method returns `True`. Each value is pushed and popped once: `O(n)`. ∎

Next chapter: [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md)
