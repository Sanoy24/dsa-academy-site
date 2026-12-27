---
title: "Meet in the Middle"
description: "Split an exponential search into two halves and combine them: when it helps, its memory cost, and how it compares with DP. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/
chapter: 91
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["backtracking","binary-search","bit-manipulation"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Meet in the Middle

Splitting exponential searches into two halves.

Chapter 91 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Turn a search over `2ⁿ` subsets into two searches over `2^(n/2)` and a fast **combine** step.
- Generate all sums of one half in time proportional to their number.
- Combine halves for **existence**, **counting**, **closest** and **range** questions with a hash map, two pointers or `bisect`, and justify the choice.
- Recognize when the technique does **not** apply, and when subset-sum DP or plain brute force is better.
- Count the memory cost, usually the real limit.
- Apply the same idea to shortest paths (**bidirectional BFS**) and to discrete logarithms.

**Builds on:**

- [Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md): You need to enumerate all subsets and to see them as a tree of take/skip decisions with `2ⁿ` leaves.
- [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md): You need lower and upper bound on a sorted list: `bisect_left` and `bisect_right`.
- [Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md): You need a bit mask as the name of a subset: bit `i` set means item `i` is chosen.

## Introduction

You have 40 gift cards with odd balances in the millions and want to know whether some of them add up to exactly the price of a purchase. Trying all subsets means `2⁴⁰ ≈ 10¹²` sums. The usual dynamic program needs a table as large as the price itself, hundreds of millions of entries.

Now split the cards into two piles of 20. Two friends each list every total they can make from their own pile: about a million totals each. Then the only question is whether some number on the first list and some number on the second add up to the price, and for that nobody needs to try all pairs: look up "price minus mine" on the other list. Two million totals instead of a trillion. In Python the whole job takes about half a second.

**Predict:** With 30 items, how many subset sums do you list in total if you split them 15 + 15?

**Answer:** 65536. `2 · 2¹⁵ = 65,536`, against `2³⁰ ≈ 1.07 · 10⁹` for the whole set. The exponent is halved, so the count is about the **square root** of the original.

## The idea: split, enumerate, match

Cut the items into a left part and a right part. Every subset of all items is **exactly one** pair (subset of the left, subset of the right), and its sum is `sL + sR`. So

```text
"is there a subset with sum T?"  =  "are there sL ∈ L and sR ∈ R with sL + sR = T?"
```

L and R are the lists of all subset sums of the two halves.

So far nothing is gained: there are still `|L| · |R| = 2ⁿ` pairs. The gain comes from the fact that the pairs need not be tried one by one. For a given `sL` the partner is **determined**, `sR = T − sL`, and finding a known number in a prepared collection is cheap: one hash lookup, or a binary search.

1. **Split** into halves of `n/2` items.
2. **Enumerate** each half completely: `2^(n/2)` results each.
3. **Prepare** one side (hash or sort).
4. **Match**: for each result of the other side, search for its partner.

Total about `2^(n/2)` work, up to a factor `n`. The method needs both ingredients: independent halves, and a matching condition that can be **searched** instead of tested pair by pair.

**Why split in the middle?** The cost is about `2ᵃ + 2^(n − a)` for a left part of size `a`. Moving one item from one side to the other doubles one term and halves the other, so the sum is smallest when the sizes are equal.

## Listing the sums of one half

Start with the empty sum. For each item, every existing sum appears twice: without it (already there) and with it.

```python
def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]     # the list on the right is built first
    return sums

print(half_sums([3, 5, 9]))           # [0, 3, 5, 8, 9, 12, 14, 17]
```

By induction, after `k` items the list holds the sums of all `2ᵏ` subsets of those items, one entry per subset, so equal sums appear several times. The work is `1 + 2 + 4 + … + 2^(m − 1) = 2ᵐ − 1` additions for `m` items: `O(2ᵐ)`, not `O(m · 2ᵐ)`.

The position in the list is the mask of the subset: entry 5 = 101₂ is items 0 and 2, `3 + 9 = 12`. That is how a solution can be recovered. Summing bit by bit for every mask costs a factor `m` more: for 20 items measured 1.8 s against 0.06 s.

## Combining the two lists

What to prepare depends on the question.

| Question | Prepare `R` as | Per `sL` | Total |
| --- | --- | --- | --- |
| does a sum equal `T`? | a set | look up `T − sL` | `O(2^(n/2))` expected |
| **how many** subsets sum to `T`? | a `Counter` | add its count of `T − sL` | `O(2^(n/2))` expected |
| largest sum `≤ T`, or closest to `T` | sorted list | binary search | `O(n · 2^(n/2))` |
| how many sums lie in `[lo, hi]`? | sorted list | two binary searches | `O(n · 2^(n/2))` |

A hash table answers only "exactly this key". As soon as the question is about **neighbours** (at most, closest, between), you need order: sort one side. For counting, the counts matter: two different right subsets with the same sum are two solutions, so a set would undercount.

### Two pointers instead of binary search

If both lists are sorted, walk `L` upwards from the smallest and `R` downwards from the largest. If `L[i] + R[j] > T`, then `R[j]` is too large even with the smallest remaining left value: discard it. If the sum is too small, discard `L[i]`. Every step removes one element, and no pair that could be better than what was already recorded is lost, so it takes at most `|L| + |R|` steps. This is the [two pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) pair search on two lists.

Sorting still costs `O(n · 2^(n/2))`. It can be avoided: a sorted list of half sums can be **built** by merging the sorted list with its shifted copy for each item (coding exercise), `O(2^(n/2))` in total.

Measured for 40 items with no solution: set lookups 0.43 s, one side sorted plus `bisect` 0.50 s, both sorted plus two pointers 0.83 s (a Python loop is slower than the C-level `bisect`).

> **The empty subset**
>
> "Is there a **non-empty** subset with sum 0?" Both lists contain 0 (the empty sum), so `0 + 0` always matches. Remove the empty entry from the combination, or count and subtract 1. Likewise "partition into two non-empty groups".

## When it helps, and when it does not

The signal is `n` around **30 to 45** together with values too large for a table. Rough guide:

| `n` | all subsets `2ⁿ` | two halves | What to use |
| --- | --- | --- | --- |
| 20 | `10⁶` | `2 · 10³` | brute force is fine |
| 30 | `10⁹` | `7 · 10⁴` | meet in the middle |
| 40 | `10¹²` | `2 · 10⁶` | meet in the middle |
| 60 | `10¹⁸` | `2 · 10⁹` | too large: look for other structure |
| 1,000 | hopeless | hopeless | DP over small values, or approximation |

Measured in CPython: listing all `2²⁴` sums of 24 items took 1.1 s, so `2⁴⁰` would take most of a day and could not be stored. Meet in the middle took 0.009 s for 30 items, 0.1 s for 36, 0.56 s for 40 and 2.5 s for 44: **two more items double** the cost.

### When the split does not help

- **No searchable matching condition.** If whether a left and a right choice are compatible can only be tested pair by pair (an arbitrary function of both), you are back to `2ⁿ` tests. Example: "choose items so that no chosen pair is in a given conflict list, maximizing value". A right subset is allowed if it avoids all items blocked by the left one, a subset condition, not a key. It can still be solved, but only with an extra DP over subsets that precomputes the best compatible choice for every blocked set.
- **Order or adjacency across the cut.** Arrangements (permutations, paths) do not split into independent halves. They split only if the halves communicate through a small **interface**: here the set of items used and the meeting point, which then become the matching key.
- **Small numbers.** If the values are small, the DP over sums is both simpler and faster (below).
- **Pruning solves it.** Backtracking with good bounds often finishes quickly on friendly data, but has no useful worst-case guarantee.

## Compared with subset-sum DP

The [knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) DP records which sums up to `T` are reachable: `O(n · T)` time, `O(T)` memory (non-negative integers). Meet in the middle does not care how large the numbers are.

|  | DP over sums | Meet in the middle |
| --- | --- | --- |
| time | `O(n · T)` | `O(2^(n/2))` expected |
| memory | `O(T)` | `O(2^(n/2))` |
| limited by | the **size** of the values | the **number** of items |
| negative numbers | need an offset | no change |
| floats or fractions | no table index | work with sorted lists |

Measured with 40 random items up to `M` and `T` = half their total, against 0.13 to 0.25 s for meet in the middle:

| `M` | DP with a `set` | DP with an int bitset |
| --- | --- | --- |
| `10³` | 0.02 s | under 0.001 s |
| `10⁵` | 1.7 s | 0.003 s |
| `10⁶` | not run | 0.05 s |
| `10⁷` | not run | 0.39 s |

The bitset trick (`bits |= bits << x`, one bit per sum, handled by C code) moves the crossover far out: here meet in the middle only wins for values near `10⁷`, and at `10¹²` it is the only one of the two that runs at all. It answers existence only; counting needs a real table.

**[Advanced] Less memory.** The Schroeppel–Shamir method splits into four quarters and produces the two half lists in sorted order on the fly with heaps: still about `2^(n/2)` time, but about `2^(n/4)` memory. For the general subset sum problem no method with a smaller worst-case time exponent than `n/2` is known.

## Memory is the real price

Both half lists exist in memory. Measured for one half of 20 items (`2²⁰` large integers): the list took 46 MB, and a set on top of it another 34 MB. For 50 items each half has `2²⁵` entries, 32 times as many: several gigabytes.

- Store only **one** side; generate the other on the fly (recursion or a generator) and look each value up.
- Deduplicate: a `set` or `Counter` of small values can be far smaller than `2^(n/2)`.
- Make the **stored** half smaller and the streamed half larger if memory is the limit: stored `2ᵃ`, time `2ᵃ + 2^(n − a)`.
- Use `array` module or NumPy for millions of machine integers: 8 bytes each instead of an object.

## The same idea for paths: bidirectional BFS

*Advanced/Optional*

[BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) with `b` choices per state reaches about `bᵈ` states at distance `d`. If the **goal is known** and moves can be undone, search from both ends and stop when the two meet: about `2 · b^(d/2)` states. Each round expands one whole layer of the side with the smaller frontier (listing 4).

> **Why the first contact gives the shortest distance**
>
> Side A has found all states within distance `rᴀ` of the start, side B all within `rʙ` of the goal, and no state is in both (or we would have stopped). Then the true distance is `d > rᴀ + rʙ`: otherwise some state on a shortest path would lie in both. Now A expands its outer layer. If a neighbour `v` of `u` is known to B, there is a path of length `rᴀ + 1 + dist(v, goal) ≤ rᴀ + rʙ + 1 ≤ d`. No path is shorter than `d`, so its length is exactly `d` and may be returned at once. Conversely, if `d = rᴀ + rʙ + 1`, the shortest path leaves A's outer layer into B's region, so the contact is found. ∎

Measured on the pancake puzzle with 9 pancakes (flip any prefix; `9! = 362,880` states, hardest instance 10 flips): one-sided BFS stored all 362,880 states in 1.7 s, the two-sided search 16,404 states in 0.007 s.

## And for exponents: baby-step giant-step

*Advanced/Optional*

Find the smallest `x` with `aˣ ≡ b (mod p)`, `p` prime (`a` not a multiple of `p`). Trying `x = 0, 1, 2, …` costs up to `p` steps. Write `x = i·m − j` with `m ≈ √p` and `0 ≤ j < m`. Then `aˣ ≡ b` becomes `(aᵐ)ⁱ ≡ b · aʲ`: the unknowns are separated, one on each side. Store the right side for all `j`, then try `i`.

```python
from math import isqrt

def discrete_log(a, b, p):
    if b % p == 1:
        return 0
    m = isqrt(p - 1) + 1
    baby, value = {}, b % p
    for j in range(m):
        baby[value] = j                  # value = b * a^j; keep the largest j
        value = value * a % p
    giant, value = pow(a, m, p), 1
    for i in range(1, m + 1):
        value = value * giant % p        # a^(i*m)
        if value in baby:
            return i * m - baby[value]
    return -1

print(discrete_log(2, 9, 11), discrete_log(3, 5, 7))   # 6 5
print(discrete_log(4, 3, 7))                           # -1
```

`O(√p)` time and memory. Every `x` from 1 to `m²` has exactly one such form with `i = ⌈x/m⌉`; the first `i` that matches, with the largest stored `j`, is the smallest `x`. Since the powers of `a` repeat with a period below `p`, no match within this range means there is no solution.

## See it

```text
array: [0, 3, 5, 8, 9, 12, 14, 17]
highlighted indexes: 4, 5, 6, 7
```

Half sums of [3, 5, 9]. The last item copies the first four entries, adding 9 (highlighted).

```text
tree, children indented under their parent:
40
  20
    2²⁰
  20
    2²⁰
```

40 items split into two groups of 20, each enumerated to about a million sums. The two lists are then matched by lookup.

## The code

### Listing 1: Subset sum: does a subset with sum target exist?

```python
def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def subset_sum_exists(nums, target):
    mid = len(nums) // 2
    left = half_sums(nums[:mid])
    right = set(half_sums(nums[mid:]))
    return any(target - s in right for s in left)

nums = [3, 34, 4, 12, 5, 2]
print(subset_sum_exists(nums, 9), subset_sum_exists(nums, 30))    # True False
big = [10**12 + 7 * i * i for i in range(30)]
print(subset_sum_exists(big, sum(big[::3])))                      # True
```

- Lines 1–5: All `2ᵐ` subset sums of one half, by doubling.
- Lines 8–10: Split in the middle. One side is kept as a list to walk over, the other as a set to search.
- Line 11: Every subset is one pair. `any` stops at the first match.
- Lines 15–16: Values around `10¹²` are no problem; no table over sums could hold them.

### Listing 2: Counting the subsets

```python
from collections import Counter

def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def count_subsets(nums, target):
    """Number of index subsets (the empty one included) with this sum."""
    mid = len(nums) // 2
    right = Counter(half_sums(nums[mid:]))
    return sum(right[target - s] for s in half_sums(nums[:mid]))

print(count_subsets([1, 1, 1, 1], 2))          # 6
print(count_subsets([0, 0, 0], 0))             # 8
print(count_subsets([2, 4, 6, 8], 7))          # 0
```

- Line 12: How often each right-hand sum occurs, not just whether it occurs.
- Line 13: Each left subset with sum `s` pairs with every right subset with sum `target - s`. A missing key counts 0 and is not inserted.

### Listing 3: Closest subset sum (two pointers)

```python
def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def closest_subset_sum(nums, target):
    """The subset sum nearest to target (the empty subset counts)."""
    mid = len(nums) // 2
    left = sorted(half_sums(nums[:mid]))
    right = sorted(half_sums(nums[mid:]))
    best, i, j = 0, 0, len(right) - 1
    while i < len(left) and j >= 0:
        s = left[i] + right[j]
        if abs(s - target) < abs(best - target):
            best = s
        if s < target:
            i += 1                  # left[i] is too small for every remaining partner
        elif s > target:
            j -= 1                  # right[j] is too large for every remaining partner
        else:
            break
    return best

print(closest_subset_sum([7, -9, 15, -2], -5))       # -4
print(closest_subset_sum([5, 6, 7], 100))            # 18
```

- Lines 10–12: Both lists sorted; one index at each end. The start value 0 is the empty subset.
- Lines 13–16: Record the best pair seen.
- Lines 17–22: Too small: no partner of `left[i]` can do better than `right[j]` did, the others are smaller. Symmetrically for too large.

### Listing 4: Bidirectional BFS

```python
def meet_in_bfs(start, goal, neighbors):
    """Fewest moves in an undirected state graph, or -1."""
    if start == goal:
        return 0
    dist_a, dist_b = {start: 0}, {goal: 0}
    front_a, front_b = [start], [goal]
    while front_a and front_b:
        if len(front_a) > len(front_b):            # grow the smaller side
            front_a, front_b = front_b, front_a
            dist_a, dist_b = dist_b, dist_a
        layer = []
        for u in front_a:
            for v in neighbors(u):
                if v in dist_b:
                    return dist_a[u] + 1 + dist_b[v]
                if v not in dist_a:
                    dist_a[v] = dist_a[u] + 1
                    layer.append(v)
        front_a = layer
    return -1

def flips(s):
    return [s[:k][::-1] + s[k:] for k in range(2, len(s) + 1)]

print(meet_in_bfs('3142', '1234', flips))          # 4
print(meet_in_bfs('975281463', '123456789', flips))   # 10
```

- Lines 8–10: The search is symmetric, so the two sides can be swapped freely.
- Lines 11–19: One complete layer. Contact with the other side is checked on every edge, before the own-side test.
- Line 20: One side has no new states: its whole component is explored without contact.

## What it costs

| Operation | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| half sums of `m` items | – | `Θ(2ᵐ)` | `Θ(2ᵐ)` | Each item doubles the list; `1 + 2 + … + 2^(m − 1)` additions. |
| existence / counting with a hash map | `O(2^(n/2))` | `O(2ⁿ)` | `O(2^(n/2))` | One lookup per left sum. The worst case needs adversarial hash collisions. |
| sort + binary search or two pointers | – | `O(n · 2^(n/2))` | `O(2^(n/2))` | Sorting `2^(n/2)` values costs `2^(n/2) · log(2^(n/2)) = 2^(n/2) · n/2`. |
| brute force over all subsets | – | `Θ(2ⁿ)` | `O(n)` | One leaf per subset. |
| subset-sum DP | – | `Θ(n · T)` | `Θ(T)` | One entry per item and sum. |
| bidirectional BFS | – | `O(b^(d/2))` states, `b` tries each | – | Two balls of radius about `d/2` instead of one of radius `d` (with a branching factor `b`; on a small graph at most `V` states). |

"Square root of brute force" is a statement about the exponent. `n · 2^(n/2)` for `n = 40` is `4 · 10⁷`, against `10¹²`. It is still exponential: each pair of extra items doubles time and memory.

## Worked examples

### Is there a subset with sum 9?

`nums = [3, 34, 4, 12, 5, 2]`, target 9.

**Step 1.** Left half [3, 34, 4]. Its sums by doubling:

```text
array: [0, 3, 34, 37, 4, 7, 38, 41]
```

**Step 2.** Right half [12, 5, 2], kept as a set:

```text
array: [0, 12, 5, 17, 2, 14, 7, 19]
```

**Step 3.** For each left sum `s` look for `9 − s`: `s = 0` needs 9 (no), 3 needs 6 (no), 34 and 37 need negatives (no), 4 needs 5: **yes**.

**Step 4.** Recover the subset from the positions: 4 is at index 4 = 100₂ of the left list (third item, 4), 5 is at index 2 = 010₂ of the right list (second item, 5). `4 + 5 = 9`. ✓

**Takeaway:** Sixteen sums and a few lookups instead of 64 subsets; the index in a half list is the mask.

### The closest sum with two pointers

`nums = [7, -9, 15, -2]`, target −5.

**Step 1.** Left sums of [7, −9], sorted: −9, −2, 0, 7. Right sums of [15, −2], sorted: −2, 0, 13, 15. Pointer `i` starts at the left of the first, `j` at the right of the second.

```text
array: [-9, -2, 0, 7]
i -> index 0
highlighted indexes: 0
```

**Step 2.** `−9 + 15 = 6`: best 6. Too large, `j` moves down. `−9 + 13 = 4`: best 4. Too large, `j` down.

```text
array: [-2, 0, 13, 15]
j -> index 1
highlighted indexes: 1
```

**Step 3.** `−9 + 0 = −9`: distance 4, best −9. Too small, `i` moves up.

```text
array: [-9, -2, 0, 7]
i -> index 1
highlighted indexes: 1
```

**Step 4.** `−2 + 0 = −2`: distance 3, best −2; `j` down. `−2 − 2 = −4`: distance 1, best **−4**; `j` runs out.

**Takeaway:** Each step discards one value that cannot take part in a better pair.

### Counting with repeated values

How many index subsets of `[1, 1, 1, 1]` have sum 2?

**Step 1.** Each half [1, 1] has the sums 0, 1, 1, 2: as a `Counter`, {0: 1, 1: 2, 2: 1}.

```text
array: [0, 1, 1, 2]
```

**Step 2.** Left 0 needs right 2: `1 · 1 = 1`. Left 1 (twice) needs right 1: `2 · 2 = 4`. Left 2 needs right 0: `1 · 1 = 1`.

**Step 3.** Total **6** `= C(4, 2)`, the number of ways to choose two of four positions. ✓ With a set instead of counts the answer would be 4.

**Takeaway:** Counting multiplies: every left solution half pairs with every matching right half.

## Mistakes and edge cases

### Testing all pairs after splitting

`any(a + b == T for a in left for b in right)` performs `2^(n/2) · 2^(n/2) = 2ⁿ` tests: the split gained nothing. One side must be searched, not scanned.

### Building the set inside the loop

`any(T - s in set(right) for s in left)` rebuilds the set for every `s`. Build it once before the loop.

### Using a set where counts are needed

Equal sums from different subsets are different solutions. Use a `Counter`, or in a sorted list `bisect_right - bisect_left`.

### Checking only one neighbour after a binary search

For "closest", `bisect_left` gives the first value `≥` the wanted one. The value just before it may be closer: check both, and guard the ends.

### "Meet in the middle makes it polynomial"

It halves the exponent. `n = 100` is as hopeless as before.

### Boundaries

- Fewer than two items: one half is empty, its only sum is 0. The code needs no special case.
- The empty subset is in both lists; exclude it when "non-empty" is required.
- Odd `n`: halves of different size. Store the smaller one.
- Bidirectional BFS: start equals goal; no path; directed moves (the backward side must use reversed edges).

### Not reading the constraints

Say it aloud: "`n ≤ 40` and values up to `10⁹`: `2⁴⁰` is too slow and a DP table too large, but two halves give `2²⁰` each." Then state the memory: two lists of a million entries.

## Summary

- **Meet in the middle:** split the items, enumerate each half (`2^(n/2)` results), then **search** one side for the partner of each result of the other. Never test all pairs.
- **Half sums:** `sums += [s + x for s in sums]`, `O(2ᵐ)`; the index is the subset mask.
- **Combine:** exists → set; count → `Counter`; closest, at most, range → sorted list with `bisect` or two pointers.
- **Use it** for `n` about 30–45 with values too large for a DP table; DP wins for small values, brute force for `n ≤ 20`.
- **It needs** independent halves and a searchable matching condition.
- **Memory** `2^(n/2)` is the usual limit: store one side only, the smaller one.
- **Same idea:** bidirectional BFS (`2 · b^(d/2)`), baby-step giant-step (`√p`).

### Templates

#### Split, enumerate, search

```python
from bisect import bisect_right

def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def best_at_most(nums, limit):
    """Largest subset sum <= limit, or None."""
    mid = len(nums) // 2
    right = sorted(half_sums(nums[mid:]))
    best = None
    for s in half_sums(nums[:mid]):
        i = bisect_right(right, limit - s)
        if i and (best is None or s + right[i - 1] > best):
            best = s + right[i - 1]
    return best
```

## Practice problems

### Pairs across two lists

- Level: beginner
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/#pr-meet-in-the-middle-two-list-pairs

This is the combine step on its own. Return the number of index pairs `(i, j)` with `left[i] + right[j] == target`.

#### Examples

```text
left = [1, 4, 4, 6], right = [2, 5, 5], target = 9
=> 4
```

- Each of the two 4s pairs with each of the two 5s.

#### Constraints

- `0 ≤ len(left), len(right) ≤ 10⁵`
- Integers of any size.

#### Hints

1. For a given left value, which right value do you need?
2. You need to know how many times it occurs.
3. Count the right list once.

#### Brute force

Try every pair.

```python
def count_pairs(left, right, target):
    return sum(a + b == target for a in left for b in right)
```

Time: `O(L · R)`. Space: `O(1)`.

#### Optimized solution

Count one side, look up the complement.

```python
from collections import Counter

def count_pairs(left, right, target):
    seen = Counter(right)
    return sum(seen[target - a] for a in left)
```

Time: `O(L + R)` expected. Space: `O(R)`.

#### Why it works

The pairs can be grouped by `i`. For a fixed `i` the matching `j` are exactly the positions of the value `target - left[i]` in `right`, and there are `seen[...]` of them. Summing over `i` counts every pair once.

### Four lists, sum zero

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/#pr-meet-in-the-middle-four-sum-count

Given four integer lists of length `n`, count the tuples `(i, j, k, l)` with `a[i] + b[j] + c[k] + d[l] == 0`.

#### Examples

```text
a = [1, 2], b = [-2, -1], c = [-1, 2], d = [0, 2]
=> 2
```

#### Constraints

- `1 ≤ n ≤ 200`

#### Hints

1. Four nested loops are `n⁴`. Where can you cut?
2. Two lists on each side.
3. Count all sums `a + b`, then look up `−(c + d)`.

#### Brute force

Four loops.

```python
from itertools import product

def four_sum_count(a, b, c, d):
    return sum(sum(t) == 0 for t in product(a, b, c, d))
```

Time: `O(n⁴)`. Space: `O(n)`.

#### Optimized solution

Meet in the middle: pair sums on each side.

```python
from collections import Counter

def four_sum_count(a, b, c, d):
    first = Counter(x + y for x in a for y in b)
    return sum(first[-(z + w)] for z in c for w in d)
```

Time: `O(n²)` expected. Space: `O(n²)`.

#### Why it works

A tuple is one pair `(i, j)` and one pair `(k, l)`, and the condition is `a[i] + b[j] = −(c[k] + d[l])`: an exact match between a value of the left side and a value of the right side. The counter holds how many `(i, j)` give each value. The exponent is halved, from `n⁴` to `n²`, exactly as with subsets.

### Subsets with a sum in a range

- Level: medium
- Patterns: Binary search, Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/#pr-meet-in-the-middle-subsets-in-range

Count the subsets of `nums` (by index, the empty one included) whose sum lies in `[lo, hi]`.

#### Examples

```text
nums = [1, -2, 3], lo = -1, hi = 2
=> 5
```

- The sums −1, 0, 1, 1 and 2.

#### Constraints

- `0 ≤ len(nums) ≤ 36`
- `|nums[i]| ≤ 10⁹`
- `lo ≤ hi`

#### Hints

1. A hash map can only find exact values.
2. For a left sum `s`, which right sums are allowed?
3. Those in `[lo − s, hi − s]`: two binary searches in the sorted right sums.

#### Brute force

Test every subset.

```python
def count_in_range(nums, lo, hi):
    sums = [0]
    for x in nums:
        sums += [s + x for s in sums]
    return sum(lo <= s <= hi for s in sums)
```

Time: `O(2ⁿ)`. Space: `O(2ⁿ)`.

#### Optimized solution

Sorted right half, two bisects per left sum.

```python
from bisect import bisect_left, bisect_right

def count_in_range(nums, lo, hi):
    def half_sums(items):
        sums = [0]
        for x in items:
            sums += [s + x for s in sums]
        return sums

    mid = len(nums) // 2
    right = sorted(half_sums(nums[mid:]))
    return sum(bisect_right(right, hi - s) - bisect_left(right, lo - s)
               for s in half_sums(nums[:mid]))
```

Time: `O(n · 2^(n/2))`. Space: `O(2^(n/2))`.

#### Why it works

`lo ≤ s + r ≤ hi` is the same as `lo − s ≤ r ≤ hi − s`. In the sorted list, `bisect_right(right, hi - s)` counts the values `≤ hi − s` and `bisect_left(right, lo - s)` those `< lo − s`; the difference counts the values in the closed interval, with multiplicity. Each subset is counted once, under its left part.

### Two equal-sized teams

- Level: hard
- Patterns: Binary search, Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/#pr-meet-in-the-middle-equal-halves

Split `skills`, which has `2n` entries, into two teams of exactly `n` so that the difference of their total skill is as small as possible. Return that difference.

#### Examples

```text
skills = [3, 9, 7, 3]
=> 2
```

- [3, 9] against [7, 3].

#### Constraints

- `1 ≤ n ≤ 15`
- `|skills[i]| ≤ 10⁷`

#### Hints

1. If one team has sum `x` and everyone sums to `S`, the difference is `|S − 2x|`.
2. Split the `2n` players into two halves of `n`. A team takes `k` from the first and `n − k` from the second.
3. Group the sums of each half by the number of players used, then search the matching group.

#### Brute force

Try every team of size `n`.

```python
from itertools import combinations

def min_difference(skills):
    n, total = len(skills) // 2, sum(skills)
    return min(abs(total - 2 * sum(team)) for team in combinations(skills, n))
```

Time: `O(C(2n, n) · n)`. Space: `O(n)`.

#### Optimized solution

Group half sums by size and binary search.

```python
from bisect import bisect_left
from itertools import combinations

def min_difference(skills):
    n, total = len(skills) // 2, sum(skills)
    first, second = skills[:n], skills[n:]
    best = float('inf')
    for k in range(n + 1):
        partners = sorted(map(sum, combinations(second, n - k)))
        for x in map(sum, combinations(first, k)):
            want = (total - 2 * x) // 2            # ideal partner sum
            i = bisect_left(partners, want)
            for y in partners[max(0, i - 1):i + 2]:
                best = min(best, abs(total - 2 * (x + y)))
    return best
```

Time: `O(n · 2ⁿ)`. Space: `O(2ⁿ)`.

#### Why it works

Every team of `n` players is made of some `k` from the first half and `n − k` from the second, so looping over `k` covers all teams, and only teams of the right size are formed. For a fixed left sum `x` the difference `|total − 2x − 2y|` grows as `y` moves away from `(total − 2x)/2` in either direction, so the best `y` is a neighbour of that value in sorted order. The slice contains the last value below `want`, the first one at or above it, and one more, which covers the rounding of `want`.

**Cost.** The groups of one half have `Σ C(n, k) = 2ⁿ` sums in total, out of `2n` players: the square root of `4ⁿ`. Each sum is built in `O(n)`.

### Largest subset sum modulo m

- Level: interview
- Patterns: Binary search, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/#pr-meet-in-the-middle-max-mod

Return the largest value of (sum of a subset of `nums`) mod `m`. The empty subset is allowed.

#### Examples

```text
nums = [5, 2, 4, 1], m = 4
=> 3
```

#### Constraints

- `1 ≤ len(nums) ≤ 35`
- `1 ≤ m ≤ 10⁹`
- `0 ≤ nums[i] ≤ 10⁹`

#### Hints

1. A DP over residues needs `m = 10⁹` entries.
2. Reduce each half's sums mod `m`. A combined sum is then below `2m`.
3. For a left residue `x`, either stay below `m` (largest `y ≤ m − 1 − x`) or wrap around (largest `y` of all).

#### Brute force

All subsets, keeping residues.

```python
def max_mod(nums, m):
    residues = [0]
    for x in nums:
        residues += [(r + x) % m for r in residues]
    return max(residues)
```

Time: `O(2ⁿ)`. Space: `O(2ⁿ)`.

#### Optimized solution

Residue sets for both halves; two candidates per left value.

```python
from bisect import bisect_right

def max_mod(nums, m):
    def residues(items):
        found = {0}
        for x in items:
            found |= {(r + x) % m for r in found}
        return found

    mid = len(nums) // 2
    right = sorted(residues(nums[mid:]))
    best = 0
    for x in residues(nums[:mid]):
        y = right[bisect_right(right, m - 1 - x) - 1]     # largest without wrapping
        best = max(best, x + y, (x + right[-1]) % m)
    return best
```

Time: `O(n · 2^(n/2))`. Space: `O(2^(n/2))`.

#### Why it works

Residues add: the residue of a subset is `(x + y) mod m` with `x, y` the residues of its two parts. Both are in `[0, m − 1]`. If `x + y < m` the value is `x + y`, best for the largest `y ≤ m − 1 − x`; it exists because 0 is always present. If `x + y ≥ m` the value is `x + y − m`, which grows with `y`, so the largest residue of all is best; and if even that one does not reach `m`, then `(x + right[-1]) % m` is just `x + right[-1]`, a legal candidate. Every case is covered and every candidate is a real subset.

Using sets removes duplicates: when `m` is small the lists have at most `m` entries.

Next chapter: [How Coding Interviews Work](https://sanoy24.github.io/dsa-academy-site/how-interviews-work/index.md)
