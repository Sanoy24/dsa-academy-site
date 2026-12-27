---
title: "From Brute Force to Optimal"
description: "A method for improving a brute force: find the wasted work, remove it, and know from lower bounds when to stop. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/
chapter: 94
part: "Interview Mastery"
label: Essential
prerequisites: ["understanding-the-problem","time-complexity"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# From Brute Force to Optimal

Start correct, then find the bottleneck and remove it.

Chapter 94 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Write a brute force by naming the **candidates** and the **work per candidate**, and read its cost from that product.
- Find the waste in it: work that is **repeated**, **unnecessary** or **duplicated**.
- Match each kind of waste with the tools that remove it.
- Use **lower bounds** to decide when to stop optimizing.
- Argue that the faster version returns the same answers, and check it against the slow one.

**Builds on:**

- [Reading and Clarifying the Problem](https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/index.md): You need a precise restatement and the target complexity that the limits imply.
- [Time Complexity: Counting Work](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md): You need to count the steps of loops, including the cost hidden inside `sum`, `max` and slicing.

## Introduction

You are asked for the total of every page number from 1 to every page of a 500-page book: page 1, then pages 1–2, then 1–3, and so on. Adding each range from scratch means 125,250 additions. Nobody does that. You keep the previous total and add one page: 500 additions.

You did not need to be clever. You did the slow thing in your head, **noticed what you were doing again**, and stopped doing it. That is the method of this chapter, and it is worth more in an interview than any memorised solution, because it still works on a problem you have never seen.

**Predict:** A loop computes `max(a[:i + 1])` for every index `i` of a list of length `n`. Is the total number of comparisons of order `n` or of order `n²`?

**Answer:** n². About `n²/2`: each call rescans the whole prefix. One variable holding the maximum so far gives the same results in `n` comparisons.

## Start with a brute force you can trust

A **brute force** tries every candidate answer and checks each one directly. Name two things and its cost follows:

```text
cost = (number of candidates) × (work to check one)
```

Plus the work to produce the candidates, if that is not trivial.

| Candidates | How many | Example |
| --- | --- | --- |
| single positions | `n` | a special element |
| pairs `i < j` | about `n²/2` | two numbers with a sum |
| subarrays | about `n²/2` | best contiguous stretch |
| subsets | `2ⁿ` | choose some items |
| orderings | `n!` | best visiting order |

It is worth the minute for three reasons. It proves you understood the question. It is a **baseline** with a stated cost, so "better" means something. And it is a **test oracle**: a slow, obviously correct program that the fast one must agree with.

## The three kinds of waste

A **bottleneck** is the part of the algorithm that dominates its running time. Improving anything else changes nothing that matters. Look at the dominant loop and ask three questions.

| Waste | The question | Typical remedies |
| --- | --- | --- |
| **Repeated**: computed again | Did an earlier step already compute most of this? | running totals, [prefix sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md), memoization, incremental window updates |
| **Unnecessary**: cannot matter | Can this candidate be ruled out without looking? | sorting + [two pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md), [binary search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md), monotonic stack, greedy proofs, pruning |
| **Duplicated**: the same thing met twice | Do several candidates mean the same answer or share a part? | count by contribution, canonical order, skip equal values, [dynamic programming](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md) |

A fourth, related question: **is the lookup slow?** "Search the list for a partner" is a data-structure problem: a set, a dict or a heap turns a scan into a lookup.

### One problem, three speeds

**Problem:** return the sum of the sums of **all** subarrays. For `[1, 2, 3]` the subarrays sum to 1, 3, 6, 2, 5 and 3: total 20.

**Brute force, `O(n³)`.** About `n²/2` subarrays, each summed with a loop of up to `n`. **Repeated work:** the sum of `a[i … j]` is the sum of `a[i … j−1]` plus one element.

**Better, `O(n²)`.** For each start, keep a running sum while extending the end. Now each subarray costs `O(1)`. Nothing is recomputed, yet we still visit every subarray. **Duplicated work:** the element `a[k]` is added into many subarrays, once for each.

**Optimal, `O(n)`.** Count instead of adding repeatedly. `a[k]` belongs to the subarrays whose start is in `0 … k` and whose end is in `k … n−1`: that is `(k + 1)(n − k)` of them. The answer is `Σ a[k] · (k + 1)(n − k)`.

```text
array: [1, 2, 3]
k -> index 1
highlighted indexes: 1
```

a[1] = 2 lies in (1 + 1)(3 − 1) = 4 subarrays. Contributions 1·3 + 2·4 + 3·3 = 20.

> **Why this is the same number**
>
> The brute force computes a double sum: over subarrays, over the elements inside. Swapping the order of a finite sum does not change it: over elements, over the subarrays containing each one. A subarray contains `k` exactly when its start is `≤ k` and its end `≥ k`; the two choices are independent, `(k + 1)` and `(n − k)`. ∎

This is the **contribution technique**: "for each candidate, add up its parts" becomes "for each part, count its candidates". It cannot be improved in order, because every element affects the answer and must be read: `Ω(n)`.

Measured on the machine used for this chapter, `n = 400`: about 0.19 s for the cubic version, 0.007 s quadratic and 0.00007 s linear. At `n = 5000` the quadratic one took 1.3 s and the linear one 0.001 s.

## Separating the two ends of a pair

**Problem:** given scores `v`, choose `i < j` to maximise `v[i] + v[j] + i − j` (two sights: their scores, minus the distance between them).

The brute force tries all pairs: `O(n²)`. What is repeated? For each `j` we look again for the best partner among all earlier `i`. But the expression **splits** into a part that depends only on `i` and a part that depends only on `j`:

```text
(v[i] + i) + (v[j] − j)
```

For a fixed `j` the second part is fixed, so the best `i` is the one with the largest `v[i] + i`, whatever `j` is. One variable remembers it. `O(n)` time, `O(1)` space.

> **A habit worth forming**
>
> Whenever a condition involves two indices, move everything about `i` to one side and everything about `j` to the other. `P[j] − P[i] = k` becomes "have I seen `P[j] − k`?"; `a[i] − i = a[j] − j` becomes "group by `a[i] − i`".

When it does **not** split (for example `min(v[i], v[j]) * (j − i)`), this trick is unavailable and another kind of argument is needed; there it is elimination with [two pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md).

## Lower bounds: when to stop

A **lower bound** is a cost that **every** correct algorithm for a problem must pay. When your algorithm matches it, no better order of growth exists, and you should spend the remaining minutes on code and tests.

| Argument | Says | Example |
| --- | --- | --- |
| reading the input | `Ω(n)` if any element can change the answer | maximum of an unsorted list |
| size of the output | at least as long as the answer | listing all pairs: `Ω(n²)` in the worst case |
| comparison sorting | `Ω(n log n)` to sort by comparisons | returning the values in order |
| adversary | an unread value could be changed to break you | celebrity: everyone must be checked |
| information | `k` yes/no answers separate at most `2^k` cases | binary search: `Ω(log n)` |

Three cautions. A lower bound depends on the **assumptions**: sorted input is searched in `O(log n)` without reading it all, and small integers are sorted in `O(n + V)` without comparisons ([linear-time sorts](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)). A bound for listing is not a bound for **counting**. And "I cannot think of anything faster" is not a lower bound; say what you actually know.

### The other reason to stop

The limits. If `n ≤ 2,000`, an `O(n²)` solution that is short and correct is usually the right answer even when `O(n log n)` exists. Say that the faster one exists, sketch it in a sentence, and ask.

## The method as a loop

1. **Brute force:** candidates × work. State the cost.
2. **Target:** from the limits, what cost is needed? If the brute force fits, stop.
3. **Bottleneck:** which loop or call dominates?
4. **Waste:** repeated, unnecessary, duplicated, or a slow lookup?
5. **Remove one kind,** state the new cost and why the answers are unchanged.
6. **Repeat from 3** until you meet the target or a lower bound.
7. **Check:** random small inputs, fast against slow.

> **When no waste is visible**
>
> - Do a mid-sized example by hand and notice what **you** skip.
> - Ask what information would make the inner loop unnecessary.
> - Change the question: fix one of the unknowns (the end, the middle element, the answer value) and solve the rest.
> - Sort, and see what order buys.
> - If the best solution for the first `i` items tells you the best for `i + 1`, it is [dynamic programming](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md).

## Making sure the fast version is right

Each optimization is a claim: "skipping this changes no answer". Say the claim. Typical forms are an **invariant** ("`best` is the largest `v[i] + i` over indices before `j`"), a **dominance** argument ("this start can never beat that one"), and a **reordering** of a sum.

Then test the claim. A **stress test** runs both versions on many small random inputs and stops at the first difference (Listing 4). Small inputs with few distinct values are best: they produce ties, which is where mistakes hide. In an interview there is no time to write one, but in practice it is the fastest way to find out that your dominance argument was wrong.

## See it

```text
array: [O(n³), O(n²), O(n)]
highlighted indexes: 2
```

The three versions of the sum of all subarray sums: recompute, then reuse, then count.

```text
array: [2, 6, 4, 8, 10, 9, 15]
highlighted indexes: 1, 5
```

Only indices 1 to 5 are out of place: sorting them sorts the whole list.

## The code

### Listing 1: Sum of all subarray sums, three ways

```python
def cubic(a):
    n = len(a)
    return sum(sum(a[i:j + 1]) for i in range(n) for j in range(i, n))

def quadratic(a):
    total = 0
    for i in range(len(a)):
        running = 0
        for x in a[i:]:
            running += x                  # sum of the subarray ending here
            total += running
    return total

def linear(a):
    n = len(a)
    return sum(x * (k + 1) * (n - k) for k, x in enumerate(a))

a = [1, 2, 3]
print(cubic(a), quadratic(a), linear(a))  # 20 20 20
```

- Lines 1–3: Every subarray, summed from scratch.
- Lines 7–11: For a fixed start, each sum is the previous one plus `x`.
- Lines 14–16: Each element times the number of subarrays that contain it.

### Listing 2: Best pair: all pairs, then one pass

```python
def best_pair_slow(v):
    return max(v[i] + v[j] + i - j
               for j in range(len(v)) for i in range(j))

def best_pair(v):
    left = v[0]                           # largest v[i] + i so far
    best = float("-inf")
    for j in range(1, len(v)):
        best = max(best, left + v[j] - j)
        left = max(left, v[j] + j)
    return best

print(best_pair_slow([8, 1, 5, 2, 6]))  # 11
print(best_pair([8, 1, 5, 2, 6]))       # 11
```

- Lines 1–3: Needs at least two values.
- Lines 6–7: Before the loop only index 0 can be the left element.
- Lines 9–10: Order matters: `j` is scored against **earlier** indices first, and only then offered as a left element. Swapping the lines would allow `i = j`.

### Listing 3: Shortest piece to sort: three speeds

```python
def by_trying(a):                    # O(n^3 log n): every piece
    n, goal = len(a), sorted(a)
    for size in range(n + 1):
        for i in range(n - size + 1):
            if a[:i] + sorted(a[i:i + size]) + a[i + size:] == goal:
                return size

def by_sorting(a):                   # O(n log n): compare with sorted
    diff = [i for i, (x, y) in enumerate(zip(a, sorted(a))) if x != y]
    return diff[-1] - diff[0] + 1 if diff else 0

def by_scanning(a):                  # O(n): two passes, O(1) space
    n = len(a)
    high, end = float("-inf"), -1
    for i in range(n):
        high = max(high, a[i])
        if a[i] < high:
            end = i                  # something larger lies to the left
    low, start = float("inf"), 0
    for i in range(n - 1, -1, -1):
        low = min(low, a[i])
        if a[i] > low:
            start = i                # something smaller lies to the right
    return end - start + 1 if end >= 0 else 0

data = [2, 6, 4, 8, 10, 9, 15]
print(by_trying(data), by_sorting(data), by_scanning(data))  # 5 5 5
```

- Lines 1–6: Brute force: the first size that works is the smallest.
- Lines 8–10: Unnecessary work removed: the answer is forced. Every position that differs from the sorted list must be inside the piece.
- Lines 14–18: Position `i` is wrong-side if a larger value precedes it. The last such position is the right end.
- Lines 19–24: Mirror image for the left end. On a sorted list `end` stays −1.

### Listing 4: A stress test

```python
import random

def max_gain_slow(a):
    return max([a[j] - a[i] for j in range(len(a)) for i in range(j)], default=0)

def max_gain(a):
    best, low = None, float("inf")
    for x in a:
        if low != float("inf"):
            best = x - low if best is None else max(best, x - low)
        low = min(low, x)
    return 0 if best is None else best

def stress(trials=2000):
    rng = random.Random(1)
    for _ in range(trials):
        a = [rng.randint(-5, 5) for _ in range(rng.randint(0, 7))]
        if max_gain_slow(a) != max_gain(a):
            return a                      # first counterexample
    return None

print(stress())  # None
```

- Lines 3–4: The oracle: obviously what the question asks (largest `a[j] − a[i]` with `i < j`; here it may be negative).
- Lines 6–12: The fast version. `best` starts as `None`, not 0, because every difference may be negative.
- Lines 14–20: A fixed seed makes a failure reproducible. Short lists over a small range give many ties.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| sum of all subarray sums, cubic | `O(n³)` | `O(n)` | About `n²/2` slices of average length `n/3`; each slice is a copy. |
| quadratic | `O(n²)` | `O(n)` | One addition per subarray; `a[i:]` copies. |
| linear | `O(n)` | `O(1)` | One term per element. |
| best pair | `O(n)` | `O(1)` | One pass, two variables; the all-pairs version is `O(n²)`. |
| piece to sort, scanning | `O(n)` | `O(1)` | Two passes. Ω(n) is needed: any unread element could be out of place. |

## Worked examples

### Count the new records

Count the positions of `[3, 1, 4, 1, 5]` whose value is larger than everything before it.

**Step 1.** Brute force: for each `i`, compare with every earlier item. `O(n²)`.

**Step 2.** Waste: **repeated**. The maximum of the first `i` items is the maximum of the first `i − 1`, updated by one item.

**Step 3.** Keep `high`. 3 > −∞: record. 1: no. 4 > 3: record.

```text
array: [3, 1, 4, 1, 5]
high -> index 2
highlighted indexes: 0, 2
```

**Step 4.** 1: no. 5 > 4: record. Answer 3, in `O(n)`. Every element must be read, so this is optimal.

```text
array: [3, 1, 4, 1, 5]
high -> index 4
highlighted indexes: 0, 2, 4
```

**Takeaway:** Maximum, minimum, sum and count of a prefix never need recomputing.

### Best pair, traced

`v = [8, 1, 5, 2, 6]`: maximise `v[i] + v[j] + i − j`.

**Step 1.** Start with `left` = 8 + 0 = 8.

```text
array: [8, 1, 5, 2, 6]
highlighted indexes: 0
```

**Step 2.** j = 1: score 8 + 0 = 8. `left` stays 8. j = 2: score 8 + 3 = 11. `left` stays 8.

```text
array: [8, 1, 5, 2, 6]
j -> index 2
highlighted indexes: 0, 2
```

**Step 3.** j = 3: score 8 − 1 = 7. j = 4: score 8 + 2 = 10; then `left` = 10, too late to be used.

```text
array: [8, 1, 5, 2, 6]
j -> index 4
```

**Step 4.** Answer 11, from indices 0 and 2: 8 + 5 + 0 − 2.

**Takeaway:** Splitting the expression turned "search all earlier i" into "remember one number".

### From three nested costs to two passes

Find the length of the shortest contiguous piece of `[2, 6, 4, 8, 10, 9, 15]` which, once sorted, makes the whole list sorted.

**Step 1.** Brute force: try every piece, sort it, compare. `O(n²)` pieces × `O(n log n)`.

**Step 2.** Unnecessary: the sorted list is the same whatever piece you pick. Compare once; the first and last differences (indices 1 and 5) bound the piece. `O(n log n)`.

```text
array: [2, 4, 6, 8, 9, 10, 15]
highlighted indexes: 1, 2, 4, 5
```

**Step 3.** We do not need the sorted list, only which positions are wrong. From the left, the running maximum is 2, 6, 6, 8, 10, 10, 15; the last value below it is 9 at index 5.

```text
array: [2, 6, 4, 8, 10, 9, 15]
highlighted indexes: 5
```

**Step 4.** From the right, the running minimum finds index 1 (6 > 4). Length 5 − 1 + 1 = 5.

```text
array: [2, 6, 4, 8, 10, 9, 15]
highlighted indexes: 1, 2, 3, 4, 5
```

**Takeaway:** Ask what the expensive step is really used for. Here sorting was used only to locate two indices.

## Mistakes and edge cases

### Optimizing what is not the bottleneck

Replacing an `O(n)` step inside an algorithm that also has an `O(n²)` loop leaves the cost at `O(n²)`. Find the dominant term first.

### "Fewer lines is faster"

`sum(a[i:j + 1])` is one line and `O(n)`. `x in some_list` is one line and `O(n)`. Count what a line causes.

### A shortcut without a reason

> **Counterexample**
>
> "The best pair uses the largest value." For `[10, 1, 1, 1, 9, 9]` in the problem above, 10 pairs with the 9 at index 4 for `10 + 9 − 4 = 15`, but the two adjacent 9s give `9 + 9 − 1 = 17`.

### Ties and the empty case

Faster versions often change `<` into `<=` by accident. Stress tests with values from a tiny range, and lengths starting at 0, catch this.

### Refusing to state the slow solution

Waiting for the optimal idea before saying anything leaves the interviewer with silence. State the brute force in two sentences and improve it aloud.

### "Optimal" means fastest in practice

It means the best order of growth under stated assumptions. For small inputs, a simple quadratic loop or a built-in `sorted` may well run faster than a clever linear method in Python.

## Summary

- **Brute force** = candidates × work per candidate. Say it, cost it, keep it as the oracle.
- **Waste:** repeated (reuse it), unnecessary (rule it out), duplicated (count it once), slow lookup (change the structure).
- **Split** expressions in `i` and `j`; remember the best of the `i` part.
- **Contribution:** count how many candidates each element is in.
- **Stop** at a lower bound (input, output, sorting, adversary) or when the limits are met.
- **Justify** each step (invariant or dominance) and stress test.

### Templates

#### Best pair when the score splits

```python
def best_split(a, left_score, right_score):
    best, left = None, None
    for j, x in enumerate(a):
        if left is not None:
            value = left + right_score(x, j)
            best = value if best is None else max(best, value)
        here = left_score(x, j)
        left = here if left is None else max(left, here)
    return best
```

#### Stress test

```python
import random

def stress(slow, fast, trials=2000, size=7, low=-3, high=3):
    for seed in range(trials):
        rng = random.Random(seed)
        a = [rng.randint(low, high) for _ in range(rng.randint(0, size))]
        if slow(list(a)) != fast(list(a)):
            return a
    return None
```

## Practice problems

### Left and right differences

- Level: beginner
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/#pr-brute-force-to-optimal-side-difference

For each index `i`, let `left` be the sum of the values before it and `right` the sum after it. Return the list of `abs(left − right)`.

#### Examples

```text
nums = [10, 4, 8, 3]
=> [15, 1, 11, 22]
```

#### Constraints

- `1 ≤ len(nums) ≤ 10⁵`
- Integers.

#### Hints

1. What does `sum(nums[:i])` cost?
2. When `i` grows by one, how do the two sums change?
3. Start with `right` equal to the total.

#### Brute force

Sum both sides for every index.

```python
def side_difference(nums):
    return [abs(sum(nums[:i]) - sum(nums[i + 1:])) for i in range(len(nums))]
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Move each element from the right sum to the left sum once.

```python
def side_difference(nums):
    left, right, out = 0, sum(nums), []
    for x in nums:
        right -= x
        out.append(abs(left - right))
        left += x
    return out
```

Time: `O(n)`. Space: `O(1)` besides the output.

#### Why it works

**Invariant** at the start of the step for `x`: `left` is the sum of the items before it and `right` the sum from it to the end. Removing `x` from `right` gives the sum after it, which is what the question asks; adding `x` to `left` restores the invariant for the next index. The output has `n` entries, so `Ω(n)` is unavoidable.

### How many are smaller?

- Level: easy
- Patterns: Sort first, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/#pr-brute-force-to-optimal-smaller-than-current

For each value of `nums`, return how many values in the list are **strictly** smaller, in the original order.

#### Examples

```text
nums = [8, 1, 2, 2, 3]
=> [4, 0, 1, 1, 3]
```

#### Constraints

- `0 ≤ len(nums) ≤ 10⁵`
- Integers, any range.

#### Hints

1. Counting for one value scans the whole list. Equal values ask the same question again.
2. In sorted order, where does the first copy of `x` sit?
3. Map each value to that first position.

#### Brute force

Count the smaller values for every element.

```python
def smaller_counts(nums):
    return [sum(1 for y in nums if y < x) for x in nums]
```

Time: `O(n²)`. Space: `O(1)` besides the output.

#### Optimized solution

Sort once; the first index of a value in sorted order is its count.

```python
def smaller_counts(nums):
    first = {}
    for i, x in enumerate(sorted(nums)):
        first.setdefault(x, i)
    return [first[x] for x in nums]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

In sorted order, everything before the first copy of `x` is smaller than `x`, and nothing after it is; so that index is the count. `setdefault` keeps the first index. The dict then answers each of the `n` questions in expected `O(1)`: the repeated counting is gone.

**Can it be `O(n)`?** Only with an extra assumption: if values lie in a small range `0 … V`, count how often each occurs and take running totals, `O(n + V)`.

### Longest mountain

- Level: medium
- Patterns: Two pointers, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/#pr-brute-force-to-optimal-longest-mountain

A **mountain** is a contiguous piece of length at least 3 that strictly rises to a peak and then strictly falls. Return the length of the longest one, or 0.

#### Examples

```text
a = [2, 1, 4, 7, 3, 2, 5]
=> 5
```

- 1, 4, 7, 3, 2.

#### Constraints

- `0 ≤ len(a) ≤ 10⁵`
- Integers.

#### Hints

1. Brute force: check every subarray. What is rechecked?
2. Fix the peak. A mountain around it is as long as the rise before it plus the fall after it.
3. One pass can carry the current rise length and fall length.

#### Brute force

Test every subarray of length at least 3.

```python
def longest_mountain(a):
    best = 0
    for i in range(len(a)):
        for j in range(i + 3, len(a) + 1):
            part = a[i:j]
            p = part.index(max(part))
            if (0 < p < len(part) - 1
                    and all(part[k] < part[k + 1] for k in range(p))
                    and all(part[k] > part[k + 1] for k in range(p, len(part) - 1))):
                best = max(best, len(part))
    return best
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Track the current climb and descent.

```python
def longest_mountain(a):
    best = up = down = 0
    for i in range(1, len(a)):
        if a[i] == a[i - 1] or (down and a[i] > a[i - 1]):
            up = down = 0                    # this mountain cannot continue
        if a[i] > a[i - 1]:
            up += 1
        elif a[i] < a[i - 1]:
            down += 1
        if up and down:
            best = max(best, up + down + 1)
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**First improvement, already linear:** only a peak (larger than both neighbours) can be the top, so walk left and right from each peak while the slope holds. Different peaks never share a step on the same side, so all walks together cost `O(n)`. The waste removed was testing pieces with no possible top. **One pass:** `up` and `down` are the lengths of the rising run and of the falling run that follows it, both ending at `i`. A plateau breaks any mountain; a rise after a fall starts a new climb (the valley element is shared, which works because `up` counts steps, not elements). Whenever both are positive, the piece of `up + down + 1` elements ending at `i` is a mountain, and the longest mountain is seen when `i` is its last element.

### Letters that occur once, over all substrings

- Level: hard
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/#pr-brute-force-to-optimal-unique-letters

For a string, count the letters that occur in it **exactly once**. Return the total of this count over **all** substrings of `s` (equal substrings at different positions count separately). Name the waste you remove at each step.

#### Examples

```text
s = "ABC"
=> 10

s = "ABA"
=> 8
```

- Every letter of every substring occurs once: 1 + 1 + 1 + 2 + 2 + 3.
- As above, but in "ABA" only B occurs once.

#### Constraints

- `1 ≤ len(s) ≤ 10⁵`
- Uppercase letters.

#### Hints

1. For a fixed start, extending the end by one letter changes the count by a small amount.
2. Turn the question around: for one **position** `k`, in how many substrings is `s[k]` the only copy of its letter?
3. Such a substring starts after the previous copy and ends before the next copy.

#### Brute force

Count the letters of every substring.

```python
from collections import Counter

def unique_letters(s):
    n = len(s)
    return sum(1 for i in range(n) for j in range(i + 1, n + 1)
               for times in Counter(s[i:j]).values() if times == 1)
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Add the contribution of each position, once its next copy is known.

```python
def unique_letters(s):
    last_two = {}                        # letter -> (previous copy, latest copy)
    total = 0
    for i, letter in enumerate(s):
        p, k = last_two.get(letter, (-1, -1))
        total += (k - p) * (i - k)       # position k, now that i is its next copy
        last_two[letter] = (k, i)
    for p, k in last_two.values():
        total += (k - p) * (len(s) - k)  # no next copy
    return total
```

Time: `O(n)`. Space: `O(σ)` for σ distinct letters.

#### Why it works

**Repeated work, removed first:** for a fixed start, keep the letter counts and the number of letters with count 1 while the end moves. Each step costs `O(1)`, so `O(n²)` in total.

**Duplicated work, removed second:** position `k` is still counted once for each of the many substrings in which it is unique. Count those substrings directly. Let `p` be the previous copy of `s[k]` (or −1) and `q` the next one (or `n`). The letter at `k` is the only copy in `s[i … j]` exactly when `p < i ≤ k` and `k ≤ j < q`. The two choices are independent, so there are `(k − p)(q − k)` such substrings.

Each letter that occurs once in a substring does so at one position, so adding the contributions of all positions counts every pair (substring, letter) once. In the loop, the first copy of a letter finds `p = k = −1` and adds 0. The second loop closes the last copies with `q = n`. Every letter must be read, so `Ω(n)` is a lower bound.

### Subarrays with a given minimum and maximum

- Level: interview
- Patterns: Sliding window, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/#pr-brute-force-to-optimal-fixed-bounds

Count the subarrays whose minimum is exactly `lo` and whose maximum is exactly `hi`. Give a brute force, a quadratic improvement and then a linear solution, saying what waste each removes.

#### Examples

```text
nums = [1, 3, 5, 2, 7, 5], lo = 1, hi = 5
=> 2

nums = [1, 1, 1, 1], lo = 1, hi = 1
=> 10
```

- [1, 3, 5] and [1, 3, 5, 2].

#### Constraints

- `2 ≤ len(nums) ≤ 10⁵`
- `1 ≤ lo ≤ hi ≤ 10⁶`

#### Hints

1. A running minimum and maximum per start gives `O(n²)`.
2. Fix the **end**. Which starts are valid?
3. A start is valid if it is after the last out-of-range value, and no later than both the last `lo` and the last `hi`.

#### Brute force

Compute minimum and maximum of every subarray.

```python
def count_bounded(nums, lo, hi):
    n = len(nums)
    return sum(1 for i in range(n) for j in range(i + 1, n + 1)
               if min(nums[i:j]) == lo and max(nums[i:j]) == hi)
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

For each end, count the valid starts from three remembered positions.

```python
def count_bounded(nums, lo, hi):
    total = 0
    bad = last_lo = last_hi = -1
    for i, x in enumerate(nums):
        if x < lo or x > hi:
            bad = i
        if x == lo:
            last_lo = i
        if x == hi:
            last_hi = i
        total += max(0, min(last_lo, last_hi) - bad)
    return total
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

The quadratic step keeps `low` and `high` while extending a start, removing the repeated `min` and `max`. The linear step stops looking at starts one by one. A subarray `s … i` qualifies exactly when (1) it contains no value outside the range, so `s > bad`; (2) it contains `lo`, so `s ≤` `last_lo`; (3) it contains `hi`, so `s ≤` `last_hi`. The valid starts are therefore the integers in (`bad`, min of the two], and there are that many, or none. Each subarray is counted once, at its end.

Next chapter: [Choosing the Pattern and the Data Structure](https://sanoy24.github.io/dsa-academy-site/choosing-patterns/index.md)
