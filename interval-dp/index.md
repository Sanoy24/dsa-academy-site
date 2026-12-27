---
title: "Interval DP"
description: "Dynamic programming over ranges: matrix-chain multiplication, merging piles and burst balloons, and why length order works. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/interval-dp/
chapter: 74
part: "Dynamic Programming"
label: Advanced/Optional
prerequisites: ["dp-2d"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Interval DP

Solving over ranges: burst balloons, matrix-chain multiplication.

Chapter 74 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise **interval DP**: the state is a contiguous range `[i, j]` of the input, and the answer for a range combines answers for smaller ranges inside it.
- Prove that filling by **increasing length** is a valid evaluation order (a topological order of the state DAG), and show what a wrong order returns.
- Solve **matrix-chain multiplication** with a split point `k`, prove the recurrence, and reconstruct the optimal parenthesization.
- Solve **burst balloons** by choosing the **last** balloon in a range, and explain with numbers why choosing the first balloon does not split into independent subproblems.
- Solve **stone merging** with prefix sums and **palindrome partitioning II** in `O(n²)`, and give a counterexample to the greedy merge.
- Justify the `O(n³)` bound by counting the split evaluations exactly, and know that **Knuth's optimisation** reduces some of these DPs to `O(n²)`.

**Builds on:**

- [2D and Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md): Two-index tables and choosing a fill order from the arrows. An interval table is a two-index table `f[i][j]` used only for `i ≤ j` (its upper triangle), and its arrows point to shorter intervals, so the fill order is by length rather than row by row. The palindromic-subsequence table of [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md) and the interval game of [Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md) were the first examples.

## Introduction

A carpenter has to cut a long plank at several marked places, and the sawmill charges by the length of the piece being cut. Cutting in the middle first means the first cut is expensive but both halves are cheaper afterwards; cutting from one end means every cut is on a long piece. The order matters, and the choice for the whole plank depends on how each piece will later be cut.

This is the shape of interval DP. The problem lives on a line of items (a plank, a row of matrices, a row of balloons, a string), and the natural question about any **contiguous range** of it is "what is the best you can do with just this range?" A range is solved by choosing one decision inside it (where to cut, which multiplication happens last, which balloon goes last), which leaves two smaller ranges that can be solved on their own. With `n` items there are only about `n²/2` ranges, so a table over them, filled from short ranges to long ones, replaces an exponential search over orders.

## The shape: a range, a decision inside it, two smaller ranges

*Advanced/Optional*

**State:** `f(i, j)` = the best answer for the contiguous range of items `i … j`. **Transition:** choose one decision inside the range that separates it into independent parts, usually a **split point** `k` with `i ≤ k < j`:

```text
f(i, j) = best over k of [ f(i, k) ⊕ f(k + 1, j) ⊕ cost(i, k, j) ],   f(i, i) = base
```

Here ⊕ is + for costs and the best is min or max. The answer is `f(0, n − 1)`. Variants of the transition:

- **Split point** (the last operation joins two parts): matrix-chain multiplication, stone merging, polygon triangulation, Boolean parenthesization.
- **Last action** (the element handled last stays a fixed boundary for everything else): burst balloons, cutting a stick viewed from the last cut.
- **Ends** (look at `s[i]` and `s[j]`): palindromic subsequence, strange printer, the interval game.

**When to suspect it.** The input is a sequence; operations combine or remove **adjacent** elements; the cost of an operation depends on the neighbours at the time; and constraints are around `n ≤ 500` (an `O(n³)` budget). If elements could be combined in any order regardless of adjacency, the problem is usually greedy (Huffman coding) or a subset DP instead.

> **Independence is the whole point**
>
> The two smaller ranges must not interact: nothing chosen in `[i, k]` may change the cost of anything in `[k + 1, j]`. Picking the right decision to split on is what makes that true. Burst balloons is the classic case where the obvious decision (which balloon first) breaks independence and the less obvious one (which balloon last) restores it.

## Why increasing length is a valid order

*Advanced/Optional*

Bottom-up DP must compute every state after the states it reads ([Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)): the order must be a topological order of the state DAG.

> **Claim: length order respects every dependency**
>
> `f(i, j)` reads only `f(i, k)` and `f(k + 1, j)` with `i ≤ k < j`. Both ranges are inside `[i, j]` and strictly shorter: `k − i + 1 ≤ j − i` and `j − k ≤ j − i`. So if all ranges of length `< L` are computed before any range of length `L`, every read finds a computed value. The same holds for "last action" and "ends" transitions, which also read proper sub-ranges. Within one length, the ranges do not read each other, so their order is free.

**Another valid order:** `i` from `n − 1` down to 0, and for each `i`, `j` from `i` up. Then `f(i, k)` (same `i`, smaller `j`) is done earlier in the inner loop and `f(k + 1, j)` (larger start) was done in an earlier outer iteration. It is the order used for palindromes in [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md); both orders compute the same values.

> **Row-major order reads empty cells**
>
> Filling `i = 0, 1, …` and `j = i + 1, …` (as for a grid) computes `f(0, 3)` before `f(1, 3)` and `f(2, 3)`. Those cells still hold 0, so the split costs look cheaper than they are. On matrix dimensions `[40, 20, 30, 10, 30]` the row-major fill returns 20000, which no parenthesization achieves; the correct minimum is 26000. Memoized recursion never has this problem: it computes each dependency on demand.

## Matrix-chain multiplication

*Advanced/Optional*

Multiplying a `p × q` matrix by a `q × r` matrix takes `p · q · r` scalar multiplications. Matrix multiplication is associative, so a chain `A₁ A₂ ⋯ Aₙ` can be parenthesized in many ways with the same result but very different costs. With `Aᵢ` of size `d[i − 1] × d[i]` and `d = [10, 30, 5, 60]`: `(A₁ A₂) A₃` costs `10 · 30 · 5 + 10 · 5 · 60 = 4500`, while `A₁ (A₂ A₃)` costs `30 · 5 · 60 + 10 · 30 · 60 = 27000`, six times as much.

**Brute force.** The number of parenthesizations of `n` matrices is the Catalan number `C(n − 1)`: 1, 1, 2, 5, 14, 42, …, about `4ⁿ / n√n` up to a constant. Trying them all is exponential.

**State:** `f(i, j)` = fewest scalar multiplications to compute `Aᵢ ⋯ Aⱼ` (0-based here, `Aᵢ` is `d[i] × d[i + 1]`). **Last decision:** the **last** multiplication performed joins `(Aᵢ ⋯ Aₖ)` and `(Aₖ₊₁ ⋯ Aⱼ)` for some `k`; that product costs `d[i] · d[k + 1] · d[j + 1]` whatever happened inside the two parts.

```text
f(i, i) = 0;   f(i, j) = min over i ≤ k < j of  f(i, k) + f(k + 1, j) + d[i] · d[k + 1] · d[j + 1]
```

> **Optimal substructure by cut and paste**
>
> Every parenthesization of `Aᵢ ⋯ Aⱼ` (`i < j`) has a last multiplication, at some split `k`; its cost is (cost of the left part) + (cost of the right part) + `d[i] d[k + 1] d[j + 1]`, and the two parts are parenthesized independently. If an optimal one used a non-optimal parenthesization of the left part, replacing it by an optimal one would lower the total: a contradiction. So for the optimal split `k` the total is `f(i, k) + f(k + 1, j) + d[i] d[k + 1] d[j + 1]`, and the minimum over `k` finds it. Every candidate is achievable, so the minimum is exact.

**Reconstruction.** Store `split[i][j]` = the best `k`. Print recursively: a single matrix prints its name; a range prints "(" + left + right + ")". For `[40, 20, 30, 10, 30]` the answer is `((A1(A2A3))A4)` with cost 26000.

**The cost, counted.** For length `L` there are `n − L + 1` ranges and `L − 1` splits each. The total number of split evaluations is `Σ` over `L = 2 … n` of `(n − L + 1)(L − 1) = (n³ − n)/6`: `Θ(n³)` time, `Θ(n²)` space. **Measured:** 0.05 s at `n = 100`, 0.42 s at 200, 3.14 s at 400; each doubling multiplies the time by about 8, as a cubic should. A clever `O(n log n)` algorithm exists (Hu and Shing) but is never expected in interviews.

## Merging adjacent piles: prefix sums and a greedy that fails

*Advanced/Optional*

`n` piles of stones stand in a row. Merging two **adjacent** piles costs the total number of stones in them, and the merged pile takes their place. Merge everything into one pile at minimum total cost. The last merge joins a pile made from `[i, k]` with one made from `[k + 1, j]` and costs the total of the whole range, whatever `k` is:

```text
f(i, i) = 0;   f(i, j) = min over i ≤ k < j of f(i, k) + f(k + 1, j)  +  (P[j + 1] − P[i])
```

P is the prefix-sum array, so each range total is O(1).

The range total does not depend on `k`, so it can be added after the minimum. Without prefix sums, summing each range afresh adds an `O(n)` factor per state (`O(n³)` for the sums alone, harmless asymptotically but wasteful); with them, the DP is `(n³ − n)/6` comparisons.

> **Always merging the cheapest adjacent pair**
>
> On `[2, 2, 1, 2]` greedy merges 2 + 1 (cost 3) → [2, 3, 2], then 2 + 3 (5) → [5, 2], then 7: total 15. The DP finds 14: merge 2 + 2 (4) and 1 + 2 (3), then 4 + 3 (7). If **any** two piles could be merged (not just adjacent ones), the greedy rule is optimal: that is Huffman coding ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)). Adjacency is what turns it into an interval problem.

## Burst balloons: choose the last balloon, not the first

*Advanced/Optional*

Balloons with numbers `nums` stand in a row. Bursting balloon `k` earns (left neighbour) · `nums[k]` · (right neighbour), where the neighbours are the **current** adjacent balloons (1 past either end); then it disappears and its neighbours become adjacent. Maximise the total. On `[3, 1, 5, 8]` the best is 167: burst 1 (3 · 1 · 5 = 15), then 5 (3 · 5 · 8 = 120), then 3 (1 · 3 · 8 = 24), then 8 (1 · 8 · 1 = 8).

> **The "first balloon" formulation**
>
> The natural attempt: in a range, choose the balloon `k` to burst **first**, earn `nums[k − 1] · nums[k] · nums[k + 1]`, then solve the left part and the right part separately. But after `k` is gone, `k − 1` and `k + 1` are **neighbours**: the last balloon of the left part will be multiplied by a balloon of the right part. The parts are not independent, and pretending they are produces wrong numbers in both directions. On `[2, 3]`: burst 2 first (1 · 2 · 3 = 6), then the "right part" [3] is scored with its original neighbours 2 and 1 (6): total 12, but 2 is already gone, so 3 really earns 1 · 3 · 1 = 3, and the true maximum is 9. On `[3, 1, 5, 8]` the same formulation returns 98 instead of 167.

**The fix: the last balloon.** Pad the row with a 1 at each end: `v = [1] + nums + [1]`. Let `f(i, j)` = the most coins from bursting **all** balloons strictly between `i` and `j` (exclusive), while `i` and `j` themselves are still standing. Choose the balloon `k` (`i < k < j`) that is burst **last** in this range. When it bursts, everything else between `i` and `j` is gone, so its neighbours are exactly `v[i]` and `v[j]`. And while the balloons between `i` and `k` are being burst, `k` is still standing, so it is a fixed wall: that part never sees anything right of `k`. The two sides are independent.

```text
f(i, j) = 0 if j = i + 1;   f(i, j) = max over i < k < j of f(i, k) + v[i] · v[k] · v[j] + f(k, j);   answer f(0, n + 1)
```

> **Why the last-balloon recurrence is exact**
>
> Take any order of bursting the balloons strictly inside `(i, j)`, and let `k` be the last one. Every balloon in `(i, k)` is burst while `k` and `i` stand, so its neighbours always lie in `[i, k]`: the coins from that side form a valid sequence for `f(i, k)`, and likewise for `(k, j)`. Finally `k` earns `v[i] v[k] v[j]`. So every order is worth at most the recurrence for its `k`. Conversely, any two optimal sequences for the sides, interleaved in any way and followed by `k`, form a valid order with exactly that value (the sides never see each other through the wall `k`). Induction on `j − i`.

**Cost:** `Θ(n²)` ranges, `O(n)` choices each: `Θ(n³)`. The brute force over all `n!` orders was used to check the DP on 500 random arrays with `n ≤ 6`.

**Predict:** Burst balloons on `[2, 3]`: what is the maximum number of coins?

**Answer:** 9. Burst 2 first (1 · 2 · 3 = 6), then 3 (1 · 3 · 1 = 3): 9. Bursting 3 first gives 2 · 3 · 1 + 1 · 2 · 1 = 8.

## Palindrome partitioning II: an interval table feeding a 1D DP

*Advanced/Optional*

Cut a string into pieces that are all palindromes, using as few cuts as possible. "aab" needs 1 cut ("aa" | "b"); "banana" needs 1 ("b" | "anana"). [Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md) listed **all** palindrome partitions; counting the fewest cuts is a DP.

**The pure interval DP** `c(i, j)` = fewest cuts for `s[i … j]` (0 if it is a palindrome, otherwise `min` over `k` of `c(i, k) + 1 + c(k + 1, j)`) is correct but `Θ(n³)`. A better decomposition notices that only **prefixes** need an answer: let `cut(j)` = fewest cuts for `s[:j]`; the last piece is a palindrome `s[i … j − 1]`, so

```text
cut(0) = −1;   cut(j) = min over i < j with s[i … j − 1] a palindrome of cut(i) + 1
```

cut(0) = −1 makes a whole-string palindrome cost −1 + 1 = 0 cuts.

The palindrome test for every `(i, j)` is the interval table from [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md), `O(n²)` to build. With it the 1D DP is `O(n²)` too: `O(n²)` total instead of `O(n³)`. The lesson: an interval table is sometimes a **preprocessing** step, and the main DP can be over a simpler state (coding exercise 1).

## The O(n³) budget and Knuth's optimisation

*Advanced/Optional*

**Why cubic is typical.** There are `n(n + 1)/2` ranges, and a split or last-action transition scans `O(n)` candidates. The exact count for split points is `(n³ − n)/6`: about `2 × 10⁷` for `n = 500`, a few seconds in CPython and milliseconds in C. That is why interval problems state `n ≤ 100` to `500`. When `n` is `10⁴` or more, look for a different structure (a greedy, a 1D DP like palindrome partitioning, or a special speed-up).

**Knuth's optimisation** (mention only). For some split DPs the best split point is monotone: `opt(i, j − 1) ≤ opt(i, j) ≤ opt(i + 1, j)`. Then the scan for `f(i, j)` can be limited to that window, and the windows telescope along each diagonal to `O(n)` per length: `O(n²)` total. The monotonicity holds when the added cost `w(i, j)` depends only on the range (not on `k`) and satisfies the quadrangle inequality and monotonicity on inclusion, as for stone merging with range sums and Knuth's optimal binary search trees. It does not apply to matrix-chain, whose cost `d[i] d[k + 1] d[j + 1]` depends on `k`. Use it only with a proof that the conditions hold, and check it against the plain `O(n³)` DP. Related speed-ups for other DP shapes are in [Advanced DP](https://sanoy24.github.io/dsa-academy-site/advanced-dp/index.md).

## See it

```text
 A1 A2 A3 A4
A1 0 24000 14000 26000
A2 · 0 6000 12000
A3 · · 0 9000
A4 · · · 0
highlighted (row, column): (1, 4)
```

Matrix-chain table for d = [40, 20, 30, 10, 30] (A1 is 40 × 20, A2 20 × 30, A3 30 × 10, A4 10 × 30). Diagonals are filled in order of length: 0s, then 24000, 6000, 9000, then 14000, 12000, then the answer 26000 = f(A1, A4).

```text
 0 1 2 3 4 5
0 · 0 3 30 159 167
1 · · 0 15 135 159
2 · · · 0 40 48
3 · · · · 0 40
4 · · · · · 0
highlighted (row, column): (1, 6) (1, 5) (2, 5) (2, 4)
```

Burst balloons on nums = [3, 1, 5, 8], padded v = [1, 3, 1, 5, 8, 1]: f(i, j) for the balloons strictly between i and j. The highlighted chain is the optimal choice of last balloons: (0, 5) → last k = 4; (0, 4) → k = 1; (1, 4) → k = 3; (1, 3) → k = 2. Answer 167.

## The code

### Listing 1: Matrix-chain multiplication by length, with the parenthesization

```python
def matrix_chain(d):
    n = len(d) - 1                           # matrix i is d[i] x d[i + 1]
    f = [[0] * n for _ in range(n)]
    split = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):           # shorter ranges first
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = float('inf')
            for k in range(i, j):            # last multiplication: (i..k)(k+1..j)
                cost = f[i][k] + f[k + 1][j] + d[i] * d[k + 1] * d[j + 1]
                if cost < f[i][j]:
                    f[i][j], split[i][j] = cost, k

    def show(i, j):
        if i == j:
            return 'A' + str(i + 1)
        k = split[i][j]
        return '(' + show(i, k) + show(k + 1, j) + ')'
    return f[0][n - 1], show(0, n - 1)

def matrix_chain_row_major(d):               # wrong order: reads cells not yet filled
    n = len(d) - 1
    f = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            f[i][j] = min(f[i][k] + f[k + 1][j] + d[i] * d[k + 1] * d[j + 1] for k in range(i, j))
    return f[0][n - 1]

print(matrix_chain([10, 30, 5, 60]), matrix_chain([40, 20, 30, 10, 30]))
print(matrix_chain([5, 10, 3, 12, 5, 50, 6]), matrix_chain([7, 3]))
print(matrix_chain_row_major([40, 20, 30, 10, 30]))
# (4500, '((A1A2)A3)') (26000, '((A1(A2A3))A4)')
# (2010, '((A1A2)((A3A4)(A5A6)))') (0, 'A1')
# 20000
```

- Lines 5–7: Length from 2 to `n`; for each length every start `i`. All ranges a cell reads are shorter, so they are done (the proof in the "order" section).
- Lines 9–12: The last multiplication joins the two parts; its cost is rows of the left × the shared dimension × columns of the right, independent of how the parts were computed.
- Lines 14–19: Reconstruction from the stored split points: `O(n)` recursive calls.
- Lines 21–26: Row-major order: `f(0, 3)` is computed while `f(1, 3)` and `f(2, 3)` are still 0, so it reports 20000, cheaper than any real parenthesization.

### Listing 2: Merging adjacent stones with prefix sums, and the greedy

```python
def merge_cost(piles):
    n = len(piles)
    P = [0]
    for x in piles:
        P.append(P[-1] + x)                  # P[j + 1] - P[i] = sum of piles i..j
    f = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = min(f[i][k] + f[k + 1][j] for k in range(i, j)) + P[j + 1] - P[i]
    return f[0][n - 1]

def merge_greedy(piles):                     # wrong: cheapest adjacent pair first
    piles, total = list(piles), 0
    while len(piles) > 1:
        k = min(range(len(piles) - 1), key=lambda t: piles[t] + piles[t + 1])
        merged = piles[k] + piles[k + 1]
        total += merged
        piles[k:k + 2] = [merged]
    return total

print(merge_cost([3, 4, 3]), merge_cost([2, 2, 1, 2]), merge_greedy([2, 2, 1, 2]), merge_cost([5]))
# 17 14 15 0
```

- Lines 3–5: Prefix sums make every range total `O(1)`.
- Line 10: The last merge costs the whole range regardless of `k`, so it is added outside the minimum.
- Lines 13–20: Greedy commits to the cheapest pair (2 + 1) and pays for it twice more inside larger piles; the DP's 14 merges the two pairs separately.

### Listing 3: Burst balloons: the last-balloon DP and the broken first-balloon version

```python
from functools import cache

def max_coins(nums):
    v = [1] + nums + [1]                     # walls at both ends
    n = len(v)
    f = [[0] * n for _ in range(n)]          # f[i][j]: burst everything strictly inside (i, j)
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = max(f[i][k] + v[i] * v[k] * v[j] + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]

def max_coins_first_wrong(nums):             # wrong: parts are not independent
    v = [1] + nums + [1]
    @cache
    def g(i, j):                             # balloons i..j (1-based in v), first burst k
        if i > j:
            return 0
        return max(v[k - 1] * v[k] * v[k + 1] + g(i, k - 1) + g(k + 1, j) for k in range(i, j + 1))
    return g(1, len(nums))

print(max_coins([3, 1, 5, 8]), max_coins_first_wrong([3, 1, 5, 8]))
print(max_coins([2, 3]), max_coins_first_wrong([2, 3]), max_coins([1, 5]), max_coins([]))
# 167 98
# 9 12 10 0
```

- Lines 4–6: Pad with 1s; `f[i][j]` treats balloons `i` and `j` as standing walls and bursts everything between them.
- Lines 7–10: `gap = j - i` grows from 2 (one balloon inside) to `n − 1`. Balloon `k` goes last, so it is multiplied by the walls `v[i]` and `v[j]`, and it separates the two sides while they are burst.
- Lines 13–20: The tempting version scores the first balloon with its original neighbours and then solves both sides as if they never touch. On `[2, 3]` it reports 12, more than any real order earns (the maximum is 9).

### Listing 4: Palindrome partitioning II in O(n²)

```python
def min_cut(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):           # interval table: is s[i..j] a palindrome?
        for j in range(i, n):
            pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1])
    cut = [-1] + [0] * n                     # cut[j]: fewest cuts for s[:j]
    for j in range(1, n + 1):
        cut[j] = min(cut[i] + 1 for i in range(j) if pal[i][j - 1])   # last piece s[i:j]
    return cut[n]

print(min_cut('aab'), min_cut('banana'), min_cut('noonabbad'), min_cut('a'), min_cut('abcd'))
# 1 1 2 0 3
```

- Lines 3–6: The palindrome table of [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md): `i` downwards so `pal[i + 1][j - 1]` is ready. `O(n²)`.
- Lines 7–9: A 1D DP over prefixes: the last piece `s[i:j]` must be a palindrome. `cut[0] = -1` makes a single-piece string cost 0 cuts. Single characters are palindromes, so the minimum is never empty.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| split-point interval DP (MCM, stones, triangulation) | `Θ(n³)` | `Θ(n³)` | `Θ(n²)` | Exactly `(n³ − n)/6` split evaluations: `Σ (n − L + 1)(L − 1)` over lengths `L`. Measured MCM 0.05 / 0.42 / 3.14 s at `n` = 100 / 200 / 400 (×8 per doubling). |
| burst balloons | – | `Θ(n³)` | `Θ(n²)` | `(n + 2)²/2` ranges of the padded row, `O(n)` last-balloon choices each. |
| palindrome partitioning II | – | `Θ(n²)` | `Θ(n²)` | Palindrome table `O(n²)`, then `n` prefixes × `O(n)` last pieces. The pure interval version is `Θ(n³)`. |
| reconstruction (split table) | – | `O(n)` | `Θ(n²)` | One recursive call per internal node of the parenthesization tree: `n − 1`. |
| brute force (all orders / parenthesizations) | – | `Θ(Catalan)` or `Θ(n!)` | `O(n)` | `C(n − 1)`, growing like `4ⁿ / n√n` parenthesizations; `n!` burst orders. |
| with Knuth's optimisation (when it applies) | – | `Θ(n²)` | `Θ(n²)` | Split windows `[opt(i, j − 1), opt(i + 1, j)]` telescope to `O(n)` per length. |

**Best = worst.** Every range and every split is evaluated whatever the input. Rolling the table is not possible for split-point DPs: `f(i, j)` reads every cell of row `i` to its left and every cell of column `j` below it ([DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md)).

## Worked examples

### Two parenthesizations of three matrices

`d = [10, 30, 5, 60]`: `A1` is 10 × 30, `A2` is 30 × 5, `A3` is 5 × 60. Compare the two parenthesizations and fill the table.

**Step 1.** `(A1 A2) A3`: `10 · 30 · 5 = 1500` gives a 10 × 5 matrix; times `A3`: `10 · 5 · 60 = 3000`. Total 4500.

**Step 2.** `A1 (A2 A3)`: `30 · 5 · 60 = 9000` gives 30 × 60; then `10 · 30 · 60 = 18000`. Total 27000.

**Step 3.** Table: `f(1, 2) = 1500`, `f(2, 3) = 9000` (length 2). Length 3: `k = 1`: `0 + 9000 + 10 · 30 · 60 = 27000`; `k = 2`: `1500 + 0 + 10 · 5 · 60 = 4500`. Minimum 4500, split after `A2`.

```text
 A1 A2 A3
A1 0 1500 4500
A2 · 0 9000
A3 · · 0
highlighted (row, column): (1, 3)
```

**Takeaway:** The cost of the last multiplication depends only on the outer dimensions and the split; the parts are solved independently.

### Filling a matrix-chain table by length

`d = [40, 20, 30, 10, 30]`. Fill `f` by length and recover the parenthesization.

**Step 1.** Length 2: `f(1,2) = 40 · 20 · 30 = 24000`, `f(2,3) = 20 · 30 · 10 = 6000`, `f(3,4) = 30 · 10 · 30 = 9000`.

**Step 2.** Length 3: `f(1,3) = min(0 + 6000 + 40 · 20 · 10, 24000 + 0 + 40 · 30 · 10) = min(14000, 36000) = 14000` (split after A1). `f(2,4)`: `k = 2`: `0 + 9000 + 20 · 30 · 30 = 27000`; `k = 3`: `6000 + 0 + 20 · 10 · 30 = 12000`. So 12000.

**Step 3.** Length 4: `k = 1`: `0 + 12000 + 40 · 20 · 30 = 36000`; `k = 2`: `24000 + 9000 + 40 · 30 · 30 = 69000`; `k = 3`: `14000 + 0 + 40 · 10 · 30 = 26000`. Minimum 26000, split after A3.

```text
 A1 A2 A3 A4
A1 0 24000 14000 26000
A2 · 0 6000 12000
A3 · · 0 9000
A4 · · · 0
highlighted (row, column): (1, 4) (1, 3) (2, 3)
```

**Step 4.** Splits: (1, 4) after A3; (1, 3) after A1; (2, 3) after A2. Result `((A1(A2A3))A4)`.

**Takeaway:** Each diagonal of the table is one length; the answer sits in the top-right corner, and the stored splits rebuild the tree.

### Stone merging: DP vs greedy

Piles `[2, 2, 1, 2]`. Find the cheapest way to merge them into one, merging only adjacent piles.

**Step 1.** Prefix sums `P = [0, 2, 4, 5, 7]`. Length 2: `f(0,1) = 4`, `f(1,2) = 3`, `f(2,3) = 3`.

**Step 2.** Length 3: `f(0,2) = min(f(1,2), f(0,1)) + 5 = 3 + 5 = 8`; `f(1,3) = min(f(2,3), f(1,2)) + 5 = 8`.

**Step 3.** Length 4: `min(f(1,3), f(0,1) + f(2,3), f(0,2)) + 7 = min(8, 7, 8) + 7 = 14`, split between the two pairs.

```text
 0 1 2 3
0 0 4 8 14
1 · 0 3 8
2 · · 0 3
3 · · · 0
highlighted (row, column): (1, 4)
```

**Step 4.** Greedy takes the cheapest pair 2 + 1 first (3), then [2, 3, 2] → 2 + 3 (5), then 7: 15. It saved 1 now and paid for the 3-pile twice later.

**Takeaway:** With adjacency, the cheapest merge now can force expensive merges later; the DP compares all last merges.

### Burst balloons with last choices

`nums = [3, 1, 5, 8]`, padded `v = [1, 3, 1, 5, 8, 1]`. Compute `f(0, 5)` and the bursting order.

**Step 1.** Gap 2 (one balloon between the walls): `f(0,2) = 1 · 3 · 1 = 3`, `f(1,3) = 3 · 1 · 5 = 15`, `f(2,4) = 1 · 5 · 8 = 40`, `f(3,5) = 5 · 8 · 1 = 40`.

**Step 2.** Gap 3: `f(1,4)` (balloons 1, 5 between walls 3 and 8): last = 1: `0 + 3 · 1 · 8 + 40 = 64`; last = 5: `15 + 3 · 5 · 8 + 0 = 135`. So 135.

**Step 3.** Gap 4: `f(0,4)` (3, 1, 5 between 1 and 8): last = 3 (k = 1): `0 + 1 · 3 · 8 + 135 = 159`, the best. Gap 5: `f(0,5)`: last = 8 (k = 4): `f(0,4) + 1 · 8 · 1 + f(4,5) = 159 + 8 = 167`.

```text
 0 1 2 3 4 5
0 · 0 3 30 159 167
1 · · 0 15 135 159
2 · · · 0 40 48
3 · · · · 0 40
4 · · · · · 0
highlighted (row, column): (1, 6) (1, 5) (2, 5) (2, 4)
```

**Step 4.** Reading the choices top-down: 8 last; before it 3 last of (3, 1, 5); before that 5 last of (1, 5); so the order is 1, 5, 3, 8: 15 + 120 + 24 + 8 = 167.

**Takeaway:** The last balloon of a range is multiplied by the range's walls and keeps the two sides apart; that is why "last" splits and "first" does not.

### Choosing the decision that makes parts independent

An interviewer asks for burst balloons and you propose "choose the first balloon to burst in the range". Show, with the smallest possible input, why it fails, and repair it.

**Step 1.** `[2, 3]`. First-balloon recurrence, `k` = balloon 2: earns `1 · 2 · 3 = 6`; right part [3] is solved alone with its original neighbours 2 and 1: `2 · 3 · 1 = 6`. Total 12.

**Step 2.** Reality: after 2 bursts, 3's neighbours are 1 and 1: it earns 3. Orders: (2, 3) → 9, (3, 2) → 6 + 2 = 8. The maximum is 9; 12 is impossible.

**Step 3.** Diagnosis: bursting first **changes the neighbours** of the remaining parts, so they are not independent. Repair: choose the balloon burst **last** in the range; while the rest burst it is a wall, and when it bursts its neighbours are the range's walls, known in advance.

**Step 4.** With walls: `f(0, 3)` over `v = [1, 2, 3, 1]`: last = 2: `f(0,1) + 1 · 2 · 1 + f(1,3) = 0 + 2 + 6 = 8`; last = 3: `f(0,2) + 1 · 3 · 1 + f(2,3) = 6 + 3 = 9`. Answer 9.

**Takeaway:** Before writing an interval recurrence, check that the chosen decision leaves the two sides unable to affect each other.

## Mistakes and edge cases

### Filling the table row by row

`f(i, j)` reads `f(k + 1, j)` with a larger start. Row-major order reads those before they exist: matrix-chain `[40, 20, 30, 10, 30]` returns 20000 instead of 26000. Loop over length outside (or `i` descending).

### "Choose the first operation" always works

It works when the first operation leaves independent parts. In burst balloons it does not: `[2, 3]` → 12 (impossible; answer 9), `[3, 1, 5, 8]` → 98 (answer 167). Choose the decision that turns into a wall between the parts.

### Off-by-one in the split range

Split-point DPs use `i ≤ k < j` with parts `[i, k]` and `[k + 1, j]`; last-balloon DPs with exclusive walls use `i < k < j` with parts `(i, k)` and `(k, j)`. Mixing the two conventions double-counts or drops the element at `k`. Write the meaning of `f(i, j)` (inclusive or exclusive) next to the code.

### Single elements and empty ranges

A single matrix costs 0; a single pile needs no merge; an empty balloon range earns 0; `[]` balloons → 0. Merge stones with `k > 2` can be impossible (when `(n − 1) % (k − 1) ≠ 0`): return the problem's sentinel before running the DP.

### Greedy merges

"Merge the cheapest adjacent pair" gives 15 on `[2, 2, 1, 2]` (optimum 14). Huffman's greedy is optimal only when any two items may be merged. Mention the counterexample to justify the cubic DP.

### Recomputing range sums

Summing `piles[i … j]` inside the split loop adds an `O(n)` factor per split (`O(n⁴)` overall). Precompute prefix sums, and add a `k`-independent cost once, outside the minimum.

## Summary

- **Interval DP:** state `f(i, j)` for a contiguous range; one decision inside it (split point, last action, or the two ends) leaves **independent** sub-ranges. Signal: adjacent combinations/removals, cost depends on current neighbours, `n ≤ 500`.
- **Order:** by increasing length (or `i` down, `j` up): every read is a proper, shorter sub-range, so length order is topological. Row-major fails (MCM `[40, 20, 30, 10, 30]`: 20000 vs 26000).
- **Matrix chain:** `f(i, j) = min_k f(i, k) + f(k + 1, j) + d[i] d[k + 1] d[j + 1]`; store `split` to print the parenthesization. `(n³ − n)/6` splits; measured ×8 per doubling (0.42 s at 200, 3.14 s at 400).
- **Stone merging:** add the range total (prefix sums) once, outside the minimum. Greedy cheapest pair fails (`[2, 2, 1, 2]`: 15 vs 14); Huffman is the non-adjacent case.
- **Burst balloons:** pad with 1s; choose the **last** balloon `k` between standing walls: `f(i, k) + v[i] v[k] v[j] + f(k, j)`. "First balloon" breaks independence: `[2, 3]` → 12 (true 9), `[3, 1, 5, 8]` → 98 (true 167).
- **Palindrome partitioning II:** palindrome interval table + 1D DP over prefixes, `O(n²)` instead of `O(n³)`.
- **Cost:** `Θ(n²)` states × `O(n)` choices = `Θ(n³)`, `Θ(n²)` memory; not rollable. **Knuth** [mention]: monotone optimal split (quadrangle inequality, e.g. stone merging, optimal BST) → `O(n²)`; not for matrix chain.

### Templates

#### Split-point interval DP by length

```python
def interval_min(n, cost):
    f = [[0] * n for _ in range(n)]          # f[i][i] = base (0 here)
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = min(f[i][k] + f[k + 1][j] + cost(i, k, j) for k in range(i, j))
    return f[0][n - 1]

d = [10, 30, 5, 60]
print(interval_min(len(d) - 1, lambda i, k, j: d[i] * d[k + 1] * d[j + 1]))
# 4500
```

#### Last-action interval DP with walls

```python
def last_action(v, gain):
    n = len(v)                               # v includes the two walls
    f = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = max(f[i][k] + gain(i, k, j) + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]

v = [1, 3, 1, 5, 8, 1]
print(last_action(v, lambda i, k, j: v[i] * v[k] * v[j]))
# 167
```

## Practice problems

### Count the parenthesizations

- Level: beginner
- Patterns: Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/interval-dp/#pr-interval-dp-count-parenthesizations

Return the number of different ways to fully parenthesize a product of `n` matrices `A₁ A₂ ⋯ Aₙ` (equivalently, the number of binary trees with `n` leaves in this order).

#### Examples

```text
n = 3
=> 2

n = 4
=> 5
```

- (A1A2)A3 and A1(A2A3).

#### Constraints

- `1 ≤ n ≤ 30`

#### Hints

1. The last multiplication splits the chain after some `k`: `(A₁ ⋯ Aₖ)(Aₖ₊₁ ⋯ Aₙ)`.
2. Different `k` give different parenthesizations; for a fixed `k`, every pair of sub-parenthesizations is a different one.
3. Count with `f(i, j) = Σ f(i, k) · f(k + 1, j)` over `k`, `f(i, i) = 1`, by increasing length.

#### Brute force

Recurse on the last split without memoization.

```python
def count_parenthesizations(n):
    def count(m):                         # ways for a chain of m matrices
        if m == 1:
            return 1
        return sum(count(k) * count(m - k) for k in range(1, m))
    return count(n)
```

Time: exponential (about `3ⁿ` calls). Space: `O(n)` depth.

#### Optimized solution

The interval table by length, summing products over the split.

```python
def count_parenthesizations(n):
    f = [[0] * n for _ in range(n)]
    for i in range(n):
        f[i][i] = 1
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = sum(f[i][k] * f[k + 1][j] for k in range(i, j))
    return f[0][n - 1]
```

Time: `O(n³)`. Space: `O(n²)`.

#### Why it works

A full parenthesization of `Aᵢ ⋯ Aⱼ` (`i < j`) is determined by its last split `k` and the parenthesizations of the two parts; this is a bijection onto (split, left, right) triples, so the counts multiply within a split and add across splits. The values are the Catalan numbers `C(n − 1)`: 1, 1, 2, 5, 14, 42, … Since `f(i, j)` depends only on `j − i`, a 1D table over lengths would do; the interval form is kept to practise the order. Checked against the recursion for `n ≤ 14` and the closed form `C(2(n − 1), n − 1)/n` for `n ≤ 30`.

### Minimum score triangulation of a polygon

- Level: easy
- Patterns: Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/interval-dp/#pr-interval-dp-polygon-triangulation

A convex polygon has vertices with values `values[0 … n − 1]` in clockwise order. Triangulate it into `n − 2` triangles; a triangle's score is the product of its three vertex values. Return the minimum total score.

#### Examples

```text
values = [1, 2, 3]
=> 6

values = [3, 7, 4, 5]
=> 144

values = [1, 3, 1, 4, 1, 5]
=> 13
```

- 3 · 7 · 5 + 4 · 5 · 7 = 245 or 3 · 4 · 5 + 3 · 4 · 7 = 144.

#### Constraints

- `3 ≤ n ≤ 50`
- `1 ≤ values[i] ≤ 100`

#### Hints

1. Edge `(i, j)` of a sub-polygon `i, i + 1, …, j` belongs to exactly one triangle `(i, k, j)` with `i < k < j`.
2. That triangle splits the sub-polygon into `i … k` and `k … j`.
3. `f(i, j) = min` over `k` of `f(i, k) + v[i] v[k] v[j] + f(k, j)`, `f(i, i + 1) = 0`.

#### Brute force

Recurse on the triangle over edge `(i, j)` without memoization.

```python
def min_score_triangulation(values):
    def f(i, j):
        if j - i < 2:
            return 0
        return min(f(i, k) + values[i] * values[k] * values[j] + f(k, j) for k in range(i + 1, j))
    return f(0, len(values) - 1)
```

Time: exponential (Catalan). Space: `O(n)` depth.

#### Optimized solution

Interval table by gap `j − i`.

```python
def min_score_triangulation(values):
    n = len(values)
    f = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = min(f[i][k] + values[i] * values[k] * values[j] + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]
```

Time: `O(n³)`. Space: `O(n²)`.

#### Why it works

In any triangulation of the convex sub-polygon `i, …, j`, the edge `(i, j)` lies in exactly one triangle, whose third vertex `k` is strictly between them; the diagonals `(i, k)` and `(k, j)` split the rest into two smaller convex polygons triangulated independently. Cut and paste gives optimal substructure, and every `k` is achievable. Same shape as burst balloons with walls `i` and `j`. Fuzzed against the recursion on 2,000 random polygons with `n ≤ 8`.

### Minimum cost to cut a stick

- Level: medium
- Patterns: Interval DP, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/interval-dp/#pr-interval-dp-cut-stick

A stick of length `n` has marks at positions `cuts`. You must cut at every mark, in any order; each cut costs the length of the piece being cut. Return the minimum total cost.

#### Examples

```text
n = 7, cuts = [1, 3, 4, 5]
=> 16

n = 9, cuts = [5, 6, 1, 4, 2]
=> 22
```

- Order 3, 5, 1, 4: 7 + 4 + 3 + 2.

#### Constraints

- `2 ≤ n ≤ 10⁶`
- `1 ≤ |cuts| ≤ 100`, distinct, `0 < cuts[i] < n`

#### Hints

1. Sort the cuts and add the ends: `c = [0] + sorted(cuts) + [n]`. A piece is a range between two positions of `c`.
2. Look at the **first** cut made inside piece `(c[i], c[j])`: it costs `c[j] − c[i]` and leaves two independent pieces. (Here first works: a cut makes a permanent wall.)
3. `f(i, j) = c[j] − c[i] + min` over `i < k < j` of `f(i, k) + f(k, j)`; `f(i, i + 1) = 0`.

#### Brute force

Try every order of the cuts.

```python
from itertools import permutations

def min_cost(n, cuts):
    best = float('inf')
    for order in permutations(cuts):
        made, total = [0, n], 0
        for x in order:
            left = max(p for p in made if p < x)
            right = min(p for p in made if p > x)
            total += right - left
            made.append(x)
        best = min(best, total)
    return best
```

Time: `O(m! · m²)`. Space: `O(m)`.

#### Optimized solution

Interval DP over the sorted cut positions with the two ends added.

```python
def min_cost(n, cuts):
    c = [0] + sorted(cuts) + [n]
    m = len(c)
    f = [[0] * m for _ in range(m)]
    for gap in range(2, m):
        for i in range(m - gap):
            j = i + gap
            f[i][j] = c[j] - c[i] + min(f[i][k] + f[k][j] for k in range(i + 1, j))
    return f[0][m - 1]
```

Time: `O(m³)` for `m` cuts, plus sorting. Space: `O(m²)`.

#### Why it works

Inside the piece between positions `c[i]` and `c[j]`, the first cut (at some `c[k]`) costs the piece length `c[j] − c[i]`, and afterwards no cut on one side changes the length of the other side's pieces: the cut is a permanent wall. So the cost splits into `f(i, k) + f(k, j)`, exactly as in stone merging read backwards (cutting is merging in reverse). Unlike burst balloons, the first decision is safe here because a cut separates the pieces for good. The stick length `n` never matters beyond the positions, so `n = 10⁶` is no problem. Fuzzed against the permutation brute force on 2,000 cases with up to 6 cuts.

### Strange printer

- Level: hard
- Patterns: Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/interval-dp/#pr-interval-dp-strange-printer

A printer prints, in one turn, a run of one repeated character over any contiguous range of positions, overwriting whatever was there. Starting from a blank line, return the fewest turns needed to print the string `s`.

#### Examples

```text
s = "aaabbb"
=> 2

s = "aba"
=> 2

s = "abcabc"
=> 5
```

- Print "aaa", then "b" in the middle.

#### Constraints

- `1 ≤ n ≤ 100`
- lowercase English letters

#### Hints

1. Look at the left end `s[i]`. Either the turn that leaves it visible covers no other final position (1 turn + the rest), or it also leaves some later position `k` with `s[k] = s[i]` visible.
2. In the second case, the part strictly between `i` and `k` is printed by later turns that stay inside it.
3. `f(i, j) = min(1 + f(i + 1, j), min` over `k ∈ (i, j]` with `s[k] = s[i]` of `f(i + 1, k − 1) + f(k, j))`, `f`(empty) = 0.

#### Brute force

Breadth-first search over the printed line, trying every turn (range and character).

```python
from collections import deque

def strange_printer(s):
    n, letters = len(s), set(s)
    start = '.' * n
    dist = {start: 0}
    q = deque([start])
    while q:
        cur = q.popleft()
        if cur == s:
            return dist[cur]
        for l in range(n):
            for r in range(l, n):
                for ch in letters:
                    nxt = cur[:l] + ch * (r - l + 1) + cur[r + 1:]
                    if nxt not in dist:
                        dist[nxt] = dist[cur] + 1
                        q.append(nxt)
```

Time: exponential in `n`. Space: exponential.

#### Optimized solution

Interval DP on the left end: print it alone, or share its turn with a later equal character.

```python
def strange_printer(s):
    n = len(s)
    f = [[0] * (n + 1) for _ in range(n + 1)]       # f[i][j] for s[i:j], f[i][i] = 0
    for length in range(1, n + 1):
        for i in range(n - length + 1):
            j = i + length                           # half-open range s[i:j]
            best = 1 + f[i + 1][j]                   # s[i]'s turn shows only s[i]
            for k in range(i + 1, j):
                if s[k] == s[i]:                     # the same turn also shows s[k]
                    best = min(best, f[i + 1][k] + f[k][j])
            f[i][j] = best
    return f[0][n]
```

Time: `O(n³)`. Space: `O(n²)`.

#### Why it works

Fix an optimal sequence for `s[i:j]` and let `T` be the turn whose colour stays visible at position `i`. If `T` stays visible at no other position, shrink `T` to `[i, i]` (nothing visible changes) and move it first; the remaining turns print `s[i + 1:j]`: `1 + f(i + 1, j)`. Otherwise let `k` be the next position after `i` where `T` stays visible; `s[k] = s[i]`. Every position strictly between `i` and `k` is overwritten after `T` by turns that cannot reach `i` or `k` (they would hide `T` there), so those turns lie inside `(i, k)` and print `s[i + 1:k]` on their own: at least `f(i + 1, k)` turns. The other turns, including `T` restricted to `[k, j)`, print `s[k:j]`: at least `f(k, j)`. Conversely both cases are achievable (extend the turn that prints `s[k]` first to start at `i`). The DP above uses half-open ranges, so `f[i + 1][k]` is the inside `s[i + 1:k]`. Fuzzed against the BFS brute force on 2,000 random strings over {a, b, c} with `n ≤ 6`.

### Burst balloons

- Level: interview
- Patterns: Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/interval-dp/#pr-interval-dp-burst-balloons

Balloons `nums[0 … n − 1]` stand in a row. Bursting balloon `k` earns `nums[left] * nums[k] * nums[right]`, where left and right are its current neighbours (treat a missing neighbour as 1); the balloon then disappears. Return the most coins you can collect by bursting all balloons.

#### Examples

```text
nums = [3, 1, 5, 8]
=> 167

nums = [1, 5]
=> 10
```

- Burst 1, 5, 3, 8: 15 + 120 + 24 + 8.

#### Constraints

- `1 ≤ n ≤ 300`
- `0 ≤ nums[i] ≤ 100`

#### Hints

1. Choosing the first balloon fails: its neighbours become adjacent, so the two sides interact.
2. Pad with 1 at both ends and choose the balloon burst **last** between two standing walls `i` and `j`.
3. `f(i, j) = max` over `i < k < j` of `f(i, k) + v[i] v[k] v[j] + f(k, j)`; fill by gap `j − i`.

#### Brute force

Try every bursting order.

```python
from itertools import permutations

def max_coins(nums):
    best = 0
    for order in permutations(range(len(nums))):
        alive, total = list(range(len(nums))), 0
        for b in order:
            p = alive.index(b)
            left = nums[alive[p - 1]] if p > 0 else 1
            right = nums[alive[p + 1]] if p + 1 < len(alive) else 1
            total += left * nums[b] * right
            alive.pop(p)
        best = max(best, total)
    return best
```

Time: `O(n! · n²)`. Space: `O(n)`.

#### Optimized solution

Last-balloon interval DP over the padded row.

```python
def max_coins(nums):
    v = [1] + nums + [1]
    n = len(v)
    f = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = max(f[i][k] + v[i] * v[k] * v[j] + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]
```

Time: `O(n³)`. Space: `O(n²)`.

#### Why it works

The proof in the deep section: in any order of bursting the balloons strictly between walls `i` and `j`, the last one `k` earns `v[i] v[k] v[j]`, and before it bursts it separates the two sides, so each side is a valid sequence for its own range. Conversely optimal sequences of the two sides followed by `k` realise the value. Fuzzed against the permutation brute force on 2,000 random arrays with `n ≤ 6`, values 0 to 9.

Next chapter: [Tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md)
