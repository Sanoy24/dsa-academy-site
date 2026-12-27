---
title: "Counting, Radix and Bucket Sort"
description: "How counting, radix and bucket sort beat the n log n bound by not comparing, and when you can use each one in Python. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/
chapter: 35
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["sorting-fundamentals","hash-tables"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Counting, Radix and Bucket Sort

Beating n log n by not comparing.

Chapter 35 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain exactly which assumption of the `Ω(n log n)` lower bound counting sort, radix sort and bucket sort break, and what they assume about the keys instead.
- Implement **counting sort** for integers in `range(k)` in `Θ(n + k)`, including the **stable** prefix-sum version that sorts records by key.
- Implement **LSD radix sort**, prove it correct by induction on the digits (and show why it needs a stable digit sort), and choose the base: `Θ(d(n + b))` for `d` digits in base `b`.
- Implement **bucket sort** for uniformly distributed reals and prove its expected `Θ(n)` time from `E[nᵢ²] = 2 − 1/n`; know its worst case.
- Use counting and bucketing **without fully sorting**: frequency buckets, H-index, and the pigeonhole argument behind maximum gap.
- Judge when linear-time sorts pay off in practice (measured: counting sort beats `sorted` in Python, radix sort does not; in compiled code radix sort wins by a factor of 6) and sort strings with MSD radix sort. [MSD: Advanced]

**Builds on:**

- [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md): You need the decision-tree lower bound (any **comparison** sort needs `⌈log₂ n!⌉` comparisons in the worst case) and stability, which radix sort depends on completely.
- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): You need counting occurrences with a dictionary or `Counter` in `O(n)` expected time. Counting sort is the same idea with a plain array indexed by the key, which works when keys are small integers.

## Introduction

A teacher has 300 exam papers marked from 0 to 100 and wants them in order of score. Comparing papers two at a time, as every sort so far has done, needs at least `log₂ 300! ≈ 2,050` comparisons. But nobody sorts papers that way. You lay out 101 trays labelled 0 to 100, drop each paper into the tray of its score, and stack the trays in order. Each paper is handled once: 300 steps, plus 101 for the trays. No paper was ever compared with another.

That is **counting sort**, and it does not contradict the lower bound of [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md). The bound is about algorithms that learn about keys **only** by comparing two of them, one yes/no answer at a time. Dropping a paper into tray 73 uses the key itself as an address and learns "which of 101 trays" in one step. The price is an assumption: keys must be small integers (or be turned into them). **Radix sort** stretches the idea to large integers and strings by sorting one digit at a time; **bucket sort** stretches it to real numbers that are spread evenly.

**Predict:** You must sort `10⁶` integers, each between 0 and 999. Counting sort uses one counter per possible value. Roughly how many basic steps does it take: about `10³`, `10⁶`, `2 × 10⁷` or `10⁹`?

**Answer:** 10^6. **About `10⁶`**: one pass over the `n = 10⁶` items to count, one over the `k = 1000` counters, and `n` writes: `Θ(n + k)`. A comparison sort needs about `n log₂ n ≈ 2 × 10⁷` comparisons. Measured in CPython: counting sort 0.054 s, `sorted` 0.133 s.

## Why the lower bound does not apply

The `Ω(n log n)` proof models a sorting algorithm as a **decision tree**: every step asks "is `aᵢ < aⱼ`?" and branches two ways, and a tree with `n!` leaves (one per possible order) has height at least `log₂ n!`. The model fits every algorithm that treats keys as opaque things it can only compare: merge sort, quick sort, heap sort, `sorted` with a custom comparator.

Counting sort does not fit the model. `count[x] += 1` uses the value of `x` as an **array index**, which branches `k` ways in one step, not two. So it is not a comparison sort, and the bound says nothing about it. What it needs instead is knowledge about the keys:

Each one trades the generality of comparison sorts (any keys with an order) for an assumption that lets it compute positions from key values.

| algorithm | assumption about the keys | time |
| --- | --- | --- |
| counting sort | integers in a known small range `range(k)` | `Θ(n + k)` |
| radix sort | integers (or strings) with `d` digits in base `b` | `Θ(d(n + b))` |
| bucket sort | reals spread roughly uniformly over a known interval | expected `Θ(n)` |

> **Linear in what?**
>
> `Θ(n + k)` is linear in `n` only when `k = O(n)`. Sorting 10 items whose values go up to `10⁹` with counting sort allocates a billion counters. Always state both parameters: "`O(n + k)`, which is `O(n)` because `k ≤ 1000`".

## Counting sort

**Plain integers** (listing 1): count how often each value `0 … k − 1` occurs, then write each value as many times as it was counted. Two passes: `Θ(n)` to count, `Θ(n + k)` to write. Extra space `Θ(k)` for the counts plus the output.

**Records sorted by an integer key** (listing 2): writing values back is not enough when items carry other data (students with a grade, edges with a weight). Compute where each key's block **starts** in the output: `start[v]` = number of items with key less than `v`, a running (prefix) sum of the counts. Then scan the input left to right and put each item at `start[key]`, advancing that slot by one.

> **Why the prefix-sum version is correct and stable**
>
> **Correct:** the items with key `v` must occupy output positions `start[v]` to `start[v] + count[v] − 1`, since exactly `start[v]` items have a smaller key. The placement loop writes the items with key `v` into exactly these positions, one each, so every position is filled once and the keys are in order. **Stable:** items with key `v` are written in the order they are scanned, left to right, into increasing positions of their block, so equal keys keep their input order. Stability is not a detail here: it is what makes counting sort usable inside radix sort.

- **Negative or offset keys:** subtract the minimum first: keys in `[lo, hi]` become `0 … hi − lo`, with `k = hi − lo + 1` (coding exercise 1).
- **Characters:** a string over a fixed alphabet is sorted in `Θ(n + σ)` with `σ = 26` or 256 counters; anagram signatures as count tuples ([Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md)) are the same idea.
- **Measured** in CPython, `10⁶` integers in `range(1000)`: plain counting sort 0.054 s, the stable version 0.134 s, `sorted` 0.133 s. The plain version wins even against C, because its loops do almost nothing per item.

```text
array: [0, 1, 3, 4]
```

For keys `[3, 1, 2, 3, 0, 1]` with `k = 4` the counts are `[1, 2, 1, 2]`, so the blocks start at `start = [0, 1, 3, 4]`: each entry is the number of smaller keys. Worked example 1 traces the placement.

## Radix sort: one digit at a time

Counting sort fails for 32-bit integers: `k = 2³² ≈ 4 × 10⁹` counters. **Radix sort** writes each key in base `b` with `d` digits and runs a stable counting sort on **one digit at a time**, from the **least significant** digit to the most significant (LSD radix sort, listing 3). Each pass needs only `b` counters. It is how punched-card sorting machines worked from the early 1900s: one pass of the sorter per card column, least significant column first.

```text
array: [170, 90, 802, 2, 24, 45, 75, 66]
```

`[170, 45, 75, 90, 802, 24, 2, 66]` after the first pass (stable sort by the last decimal digit): 0, 0, 2, 2, 4, 5, 5, 6. Items with the same last digit (170 and 90; 802 and 2) keep their input order. Worked example 3 completes the sort.

> **Correctness by induction on the digits**
>
> **Claim:** after pass `t` (digits `0 … t − 1`, counting from the least significant), the list is sorted by the number formed by the last `t` digits. **Base** `t = 1`: one counting sort by the last digit. **Step:** pass `t + 1` sorts by digit `t`. Take two keys `x`, `y` and compare their last `t + 1` digits. If their digit `t` differs, the pass puts them in the right order directly. If digit `t` is equal, their order by the last `t + 1` digits is their order by the last `t` digits, which is how they were arranged before this pass (induction hypothesis), and the **stable** pass keeps that order. After `d` passes the list is sorted by all digits, that is, by value. ∎
>
> **Counterexample without stability:** start from `[12, 11]`. The units pass gives `[11, 12]`. Both keys have tens digit 1, so an unstable tens pass is free to output `[12, 11]`, which is wrong. The induction step uses stability exactly in this equal-digit case.

**Cost:** `d` passes of a counting sort with `b` counters: `Θ(d(n + b))`. For keys below `U` in base `b`, `d = ⌈log_b U⌉`. **Choosing the base** is a trade-off: a larger `b` means fewer passes but more counters per pass. Taking `b ≈ n` gives `d = ⌈log_n U⌉` passes; when keys are below `n^c`, that is `c` passes of `Θ(n)`: **linear time for polynomially bounded integers** (practice problem 5 sorts keys below `n³` in three passes). For machine words, `b = 2⁸` (4 passes over 32 bits) or `2¹⁶` (2 passes) are typical, with digits extracted by shifts and masks.

**Theory against practice.** In compiled code radix sort is 6 to 7 times faster than the built-in comparison sort for large arrays of integers, which is why databases, GPU libraries and suffix-array builders use it. In CPython each pass is an interpreted loop over all items, and `sorted` in C wins by a factor of 2.6.

| `10⁶` random 32-bit integers | time |
| --- | --- |
| CPython radix sort, base `2⁴` (8 passes) | 1.91 s |
| CPython radix sort, base `2⁸` (4 passes) | 0.87 s |
| CPython radix sort, base `2¹⁶` (2 passes) | 0.73 s |
| CPython `sorted` (Timsort in C) | 0.28 s |
| Node.js radix sort, base `2¹⁶`, typed arrays (`10⁶` / `10⁷` items) | 9.3 ms / 120 ms |
| Node.js built-in `Uint32Array.sort` (`10⁶` / `10⁷` items) | 64 ms / 798 ms |

## MSD radix sort for strings

*Advanced/Optional*

LSD radix sort needs all keys to have the same number of digits. For strings of different lengths, sort from the **most significant** character instead (MSD, listing 5): split the strings into buckets by their first character, with strings that have ended placed first (`"car"` before `"cart"`), then sort each bucket recursively by the next character. Buckets never need merging: everything in bucket `a` precedes everything in bucket `b`.

- **Cost:** `O(N + n · σ)` in the worst case for `n` strings of total length `N` over an alphabet of `σ` characters, but it reads only the characters needed to tell strings apart: the **distinguishing prefixes**. Random strings are separated after about `log_σ n` characters each.
- **It is a trie built on the fly:** each recursive call is a trie node and the buckets are its children ([Tries](https://sanoy24.github.io/dsa-academy-site/tries/index.md)). Small buckets should switch to insertion sort, because allocating `σ` buckets for 3 strings is wasteful.
- **Uses:** sorting large string sets (American flag sort is an in-place MSD variant), and building suffix arrays, where radix sorting of ranks is the standard tool.

## Bucket sort for evenly spread reals

For `n` real numbers in `[0, 1)`, create `n` buckets, put `x` into bucket `⌊n x⌋`, sort each bucket (with insertion sort, since buckets are tiny), and concatenate the buckets in order (listing 4). Bucket `i` holds the values in `[i/n, (i + 1)/n)`, so all of bucket `i` precedes all of bucket `i + 1`, and sorting within buckets finishes the job.

> **Expected Θ(n) for uniform input**
>
> Assume the `n` values are independent and uniform on `[0, 1)`. Distributing and concatenating cost `Θ(n)`; insertion sort on a bucket of `nᵢ` items costs `O(nᵢ²)`, so the expected total is `Θ(n) + Σ_i O(E[nᵢ²])`. Each value lands in bucket `i` with probability `p = 1/n`, independently, so `nᵢ` is binomial with mean `np = 1` and variance `np(1 − p) = 1 − 1/n`. Hence `E[nᵢ²] = Var(nᵢ) + E[nᵢ]² = (1 − 1/n) + 1 = 2 − 1/n`, and the expected sorting work is `n(2 − 1/n) = 2n − 1 = Θ(n)`. ∎ (Simulated with `n = 1000` over 2,000 trials: mean `Σ nᵢ² = 1,998.6`, formula 1,999.)

- **Worst case:** if the values are not spread out, most of them land in a few buckets. All in one bucket with insertion sort: `Θ(n²)`. Measured with values `u⁸` for uniform `u` (bunched near 0): 0.126 s against 0.003 s for uniform values at `n = 10⁴`, and 0.44 s against 0.007 s at `2 × 10⁴`, growing quadratically. Sorting buckets with an `O(m log m)` sort caps the worst case at `O(n log n)`.
- **Other distributions:** if the distribution is known, choose bucket boundaries at its quantiles so each bucket is equally likely. Unknown data can be sampled first (this is how sample sort and many parallel sorts choose their splitters).
- **Practice:** in CPython bucket sort of `10⁶` uniform floats took 1.20 s against 0.17 s for `sorted`: it allocates a million small lists. Its importance is as an idea: distribute by value, then handle small groups.

## Counting and bucketing without sorting

Many interview problems that look like sorting problems need only part of the order, and the counting idea answers them in linear time without producing a sorted list at all:

- **Frequency buckets:** to find the `k` most frequent values, count with a dictionary, then put each value into bucket `freq` (frequencies are between 1 and `n`) and read the buckets from high to low: `O(n)`, against `O(n log n)` for sorting by frequency (practice problem 3).
- **Capped counting:** the H-index needs, for each `h`, how many papers have at least `h` citations. Citations above `n` can be treated as `n`, so `n + 1` counters suffice even if citations reach `10⁹` (practice problem 4).
- **Pigeonhole buckets:** to find the largest gap between consecutive values in sorted order, `n` values spread over `[lo, hi]` must have some gap at least `(hi − lo)/(n − 1)`. With buckets narrower than that, the largest gap is never inside a bucket, so only each bucket's minimum and maximum matter: `O(n)` without sorting (mastery challenge).
- **Checking against a sorted order:** "how many students stand in the wrong place?" needs the sorted heights only implicitly, which a counting array provides in `O(n + k)` (practice problem 1).

## See it

```text
array: [1, 2, 1, 2]
```

Counting sort of `[3, 1, 2, 3, 0, 1]` with `k = 4`: the count array (index = value) is `[1, 2, 1, 2]`. Writing value `v` `count[v]` times gives `[0, 1, 1, 2, 3, 3]`.

```text
array: [0, 1, 3, 4]
```

The prefix sums of those counts, `start = [0, 1, 3, 4]`: the block of key `v` starts at the number of keys smaller than `v`. The stable version places each record at `start[key]` and advances it.

```text
array: [2, 24, 45, 66, 75, 90, 170, 802]
```

LSD radix sort of `[170, 45, 75, 90, 802, 24, 2, 66]` in base 10 after the third and last pass: three stable passes (units, tens, hundreds) sort three-digit keys.

```text
array: [.04 .07, .13, , .35 .41, .52, .59, .70, , .90 .95]
highlighted indexes: 0, 3, 8
```

Bucket sort of ten values in `[0, 1)` with 9 buckets (bucket `i` = values in `[i/9, (i + 1)/9)`) drawn as cells: a few buckets get two items, most get one or none, so sorting inside them is cheap. On uniform input the expected sum of squared bucket sizes is `2n − 1`.

## The code

### Listing 1: Counting sort for integers in range(k)

```python
def counting_sort(nums, k):
    """Sort integers from range(k). Theta(n + k) time, Theta(n + k) space."""
    count = [0] * k
    for x in nums:
        count[x] += 1                  # how many times each value occurs
    out = []
    for v in range(k):
        out.extend([v] * count[v])     # write value v count[v] times
    return out

print(counting_sort([3, 1, 2, 3, 0, 1], 4))   # [0, 1, 1, 2, 3, 3]
print(counting_sort([], 5))                    # []
```

- Lines 3–5: One counter per possible value, indexed by the value itself: no comparisons. `Θ(k)` to allocate, `Θ(n)` to count.
- Lines 6–8: Visit the values in increasing order and write each one as many times as it occurred. The loop runs `k` times and writes `n` items in total: `Θ(n + k)`.
- Line 11: An index outside `range(k)` raises `IndexError`; a negative one silently counts the wrong value (Python wraps negative indices). Validate or offset keys first.

### Listing 2: Stable counting sort of records by key (prefix sums)

```python
def counting_sort_by_key(items, key, k):
    """Stable sort of items whose key(item) is an integer in range(k)."""
    start = [0] * (k + 1)
    for it in items:
        start[key(it) + 1] += 1        # start[v + 1] counts key v
    for v in range(k):
        start[v + 1] += start[v]       # now start[v] = number of keys < v
    out = [None] * len(items)
    for it in items:                   # left to right: equal keys keep order
        v = key(it)
        out[start[v]] = it
        start[v] += 1                  # the next free slot for key v
    return out

students = [('Ana', 2), ('Ben', 0), ('Cy', 2), ('Di', 1), ('Ed', 0)]
print(counting_sort_by_key(students, lambda s: s[1], 3))
# [('Ben', 0), ('Ed', 0), ('Di', 1), ('Ana', 2), ('Cy', 2)]
```

- Lines 3–5: Count key `v` in slot `v + 1`; the shift by one makes the next loop produce starting positions directly.
- Lines 6–7: Running sum: afterwards `start[v]` is the number of items with key smaller than `v`, which is exactly where the block of key `v` begins in the output.
- Lines 9–12: Place every item at the next free slot of its key's block. Scanning left to right fills each block in input order: stable. Ana stays before Cy, Ben before Ed.

### Listing 3: LSD radix sort for non-negative integers

```python
def radix_sort(nums, base=256):
    """LSD radix sort of non-negative integers: Theta(d(n + base)),
    where d is the number of base-`base` digits of the largest key."""
    a = list(nums)
    if not a:
        return a
    largest, place = max(a), 1
    while place <= largest:            # one pass per digit of the largest key
        count = [0] * (base + 1)
        for x in a:
            count[(x // place) % base + 1] += 1
        for d in range(base):
            count[d + 1] += count[d]   # start of each digit's block
        out = [0] * len(a)
        for x in a:                    # stable counting sort by this digit
            d = (x // place) % base
            out[count[d]] = x
            count[d] += 1
        a = out
        place *= base                  # next, more significant digit
    return a

print(radix_sort([170, 45, 75, 90, 802, 24, 2, 66], base=10))
# [2, 24, 45, 66, 75, 90, 170, 802]
print(radix_sort([2**40, 7, 2**20, 0]))   # [0, 7, 1048576, 1099511627776]
```

- Lines 7–8: `place` is `b^t` for pass `t`, so `(x // place) % base` is digit `t` of `x`. The loop stops once `place` exceeds the largest key: `d = ⌈log_b(max + 1)⌉` passes.
- Lines 9–18: Listing 2 with "digit `t`" as the key. Its stability is what the correctness proof needs.
- Lines 19–20: The output of one pass is the input of the next. After the last pass the list is sorted by every digit, least significant first, which is sorted by value.
- Line 25: Base 256: `2⁴⁰` has 6 base-256 digits, so 6 passes of 256 counters each. In base 2 it would take 41 passes; with one counter per value, `2⁴⁰` counters.

### Listing 4: Bucket sort for values in [0, 1)

```python
def insertion_sort(b):
    for i in range(1, len(b)):
        x, j = b[i], i - 1
        while j >= 0 and b[j] > x:
            b[j + 1] = b[j]
            j -= 1
        b[j + 1] = x

def bucket_sort(values):
    """Sort reals in [0, 1). Expected Theta(n) if they are uniform."""
    n = len(values)
    buckets = [[] for _ in range(n)]
    for x in values:
        buckets[int(n * x)].append(x)  # bucket i holds [i/n, (i+1)/n)
    out = []
    for b in buckets:
        insertion_sort(b)              # tiny on average: E[size^2] = 2 - 1/n
        out.extend(b)
    return out

print(bucket_sort([0.78, 0.17, 0.39, 0.26, 0.72, 0.94, 0.21, 0.12, 0.23, 0.68]))
# [0.12, 0.17, 0.21, 0.23, 0.26, 0.39, 0.68, 0.72, 0.78, 0.94]
```

- Lines 12–14: `n` buckets for `n` values. `int(n * x)` is in `range(n)` because `0 ≤ x < 1`. A value of exactly 1.0 would overflow the last bucket: the input contract matters.
- Lines 16–18: Every value in bucket `i` is smaller than every value in bucket `i + 1`, so sorting each bucket and concatenating them in order sorts everything.
- Line 17: Insertion sort costs `O(nᵢ²)` on a bucket of `nᵢ` items. On uniform input `E[nᵢ²] = 2 − 1/n`, so all buckets together cost expected `2n − 1` steps. On bunched input one bucket may get almost everything: `Θ(n²)`.

### Listing 5: MSD radix sort for strings (Advanced)

```python
def msd_sort(words, d=0):
    """Sort strings by bucketing on character d, then recursing on d + 1."""
    if len(words) <= 1:
        return list(words)
    out = [w for w in words if len(w) == d]   # ended strings come first
    buckets = {}
    for w in words:
        if len(w) > d:
            buckets.setdefault(w[d], []).append(w)
    for ch in sorted(buckets):         # at most alphabet-size distinct keys
        out += msd_sort(buckets[ch], d + 1)
    return out

print(msd_sort(['she', 'sells', 'sea', 'shells', 'by', 'the', 'sea', 'shore']))
# ['by', 'sea', 'sea', 'sells', 'she', 'shells', 'shore', 'the']
```

- Line 5: A string of length `d` has no character `d`: it is a prefix of everything else in this bucket, so it comes first (`"car"` < `"cart"`).
- Lines 6–9: Distribute the remaining strings by their character at position `d`, keeping input order inside each bucket (stable).
- Lines 10–11: Buckets in character order, each sorted recursively on the next position. `sorted(buckets)` orders at most `σ` distinct characters; with a fixed alphabet, an array of `σ` buckets indexed by `ord(ch)` avoids even that comparison sort.

### Listing 6: Checking E[sum of squared bucket sizes] = 2n − 1

```python
import random
from collections import Counter

def sum_squares(n, rng):
    """Sum of squared bucket sizes when n uniform values go into n buckets."""
    sizes = Counter(int(n * rng.random()) for _ in range(n))
    return sum(s * s for s in sizes.values())

rng = random.Random(1)
n, trials = 1000, 2000
mean = sum(sum_squares(n, rng) for _ in range(trials)) / trials
print(round(mean, 1), 2 * n - 1)       # 1998.3 1999
```

- Lines 4–7: Empty buckets contribute 0, so counting only the non-empty ones is enough.
- Lines 9–12: The average over 2,000 trials lands within about 0.1% of `2n − 1`, the value derived from `E[nᵢ²] = 2 − 1/n`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| counting sort, keys in `range(k)` | `Θ(n + k)` | `Θ(n + k)` | `Θ(n + k)` | `Θ(n + k)` | One pass to count, one over the `k` counters, `n` writes. Linear when `k = O(n)`; useless when `k ≫ n`. |
| stable counting sort (prefix sums) | – | – | `Θ(n + k)` | `Θ(n + k)` | Count, running sum over `k` slots, place each item once. |
| LSD radix sort, `d` digits in base `b` | – | – | `Θ(d(n + b))` | `Θ(n + b)` | `d` stable counting-sort passes with `b` counters. Keys below `n^c` in base `n`: `c` passes, `Θ(cn)`. |
| MSD radix sort, `n` strings, total length `N` | – | – | `O(N + nσ)` | `O(n + σ · depth)` | Each character of each distinguishing prefix is read once; each bucket level costs `σ` buckets. |
| bucket sort, `n` values in `[0, 1)` | `Θ(n)` | expected `Θ(n)` (uniform input) | `Θ(n²)` with insertion sort in buckets | `Θ(n)` | `E[Σ nᵢ²] = n(2 − 1/n) = 2n − 1`; all values in one bucket gives `n²`. |
| frequency buckets / capped counting / pigeonhole gaps | – | – | `Θ(n)` | `Θ(n)` | Values, frequencies or capped counts index an array of size `O(n)`; no sorted output is needed. |

**Theory against practice.** All of these are linear only under assumptions on the keys, and their constant factors depend on memory traffic. Measured: in CPython, plain counting sort of `10⁶` small integers (0.054 s) beats `sorted` (0.133 s), but radix sort (0.73 s) and bucket sort (1.20 s) lose to it, because their per-item work runs in the interpreter. In compiled code (Node.js, typed arrays) radix sort of `10⁷` 32-bit integers took 120 ms against 798 ms for the built-in sort.

## Worked examples

### Counting sort with prefix sums

Sort the keys `[3, 1, 2, 3, 0, 1]` (`k = 4`) with the stable version (listing 2), tracking `start`.

**Step 1.** **Count** (shifted by one): key 3 twice, 1 twice, 2 once, 0 once, so `start = [0, 1, 2, 1, 2]`.

```text
array: [0, 1, 2, 1, 2]
```

**Step 2.** **Running sum:** `start = [0, 1, 3, 4, 6]`. Key 0 starts at position 0, key 1 at 1, key 2 at 3, key 3 at 4 (and 6 is the total).

```text
array: [0, 1, 3, 4, 6]
```

**Step 3.** **Place, left to right:** 3 → position 4 (`start[3] = 5`); 1 → 1 (`start[1] = 2`); 2 → 3; 3 → 5; 0 → 0; 1 → 2.

**Step 4.** **Output:** positions 0 to 5 hold `[0, 1, 1, 2, 3, 3]`. The first 3 of the input went to position 4, the second to 5: input order kept, stable. 6 + 4 steps, no comparisons.

```text
array: [0, 1, 1, 2, 3, 3]
```

**Takeaway:** Prefix sums of the counts turn "how many of each key" into "where each key's block starts". Placing items left to right then sorts them stably.

### Sorting records stably by a small key

Orders have a priority 0 (urgent), 1 or 2 and arrive in time order: `[(A, 2), (B, 0), (C, 1), (D, 0), (E, 2), (F, 1)]`. Sort by priority, keeping time order within each priority, in linear time.

**Step 1.** **Counts** per priority: 0 → 2 (B, D), 1 → 2 (C, F), 2 → 2 (A, E). **Starts:** 0, 2, 4.

**Step 2.** **Place in arrival order:** A → 4, B → 0, C → 2, D → 1, E → 5, F → 3.

**Step 3.** **Result:** `[B, D, C, F, A, E]`. Within each priority the arrival order (B before D, C before F, A before E) is kept, because items are placed in scan order.

**Step 4.** **Why not `count[v] += 1` and rewrite the keys?** That loses the orders' other fields. Records need positions, which the prefix sums provide. And an unstable method would break the "first come, first served" rule within a priority.

**Takeaway:** For records with an integer key in a small range, stable counting sort is a linear-time `sorted(..., key=...)`.

### LSD radix sort, pass by pass

Sort `[170, 45, 75, 90, 802, 24, 2, 66]` with LSD radix sort in base 10. Show the list after each pass.

**Step 1.** **Pass 1 (units):** digits 0, 5, 5, 0, 2, 4, 2, 6. Stable sort: `[170, 90, 802, 2, 24, 45, 75, 66]`.

```text
array: [170, 90, 802, 2, 24, 45, 75, 66]
```

**Step 2.** **Pass 2 (tens):** digits 7, 9, 0, 0, 2, 4, 7, 6. Stable sort: `[802, 2, 24, 45, 66, 170, 75, 90]`. 802 stays before 2 (both tens digit 0, and 802 came first after pass 1); the list is now sorted by the last two digits: 02, 02, 24, 45, 66, 70, 75, 90.

```text
array: [802, 2, 24, 45, 66, 170, 75, 90]
```

**Step 3.** **Pass 3 (hundreds):** digits 8, 0, 0, 0, 0, 1, 0, 0. Stable sort: `[2, 24, 45, 66, 75, 90, 170, 802]`. Among the keys with hundreds digit 0, the order from pass 2 (2, 24, 45, 66, 75, 90) is kept.

```text
array: [2, 24, 45, 66, 75, 90, 170, 802]
```

**Step 4.** **Cost:** 3 passes of `n + b = 8 + 10` steps. For `n` keys below 1000, always 3 passes, whatever `n` is: linear.

**Takeaway:** After pass `t` the list is sorted by the last `t` digits; stability carries the earlier passes' work through the later ones.

### When bucket sort is fast, and when it is not

Bucket sort with `n` buckets and insertion sort inside them. Estimate the bucket-sorting work for `n = 10⁴` uniform values, and for `n = 10⁴` values of the form `u⁸` (`u` uniform). The measured times were 0.003 s and 0.126 s.

**Step 1.** **Uniform:** each value goes to each bucket with probability `1/n`, so `E[nᵢ²] = 2 − 1/n` and the total is `E[Σ nᵢ²] = 2n − 1 ≈ 20,000` steps.

**Step 2.** **Skewed:** `u⁸ < 1/n` means `u < n^(−1/8) = 10^(−0.5) ≈ 0.316`. So about 32% of all values, roughly 3,200, land in bucket 0 alone.

**Step 3.** **Cost of that bucket:** insertion sort on 3,200 random items: about `3,200² / 4 ≈ 2.5 × 10⁶` shifts, 100 times more than all the uniform buckets together. Doubling `n` doubles the size of bucket 0 and quadruples its cost (measured 0.44 s at `2 × 10⁴`).

**Step 4.** **Fixes:** use bucket boundaries that match the distribution (here, bucket `⌊n · x^(1/8)⌋` would be uniform again), or sort buckets with an `O(m log m)` sort to cap the damage at `O(n log n)`.

**Takeaway:** Bucket sort's linear time is an expectation over a **distribution of the input**, not a guarantee: it is only as good as the match between the buckets and the data.

### Choosing a radix

You must sort `n = 10⁸` unsigned 32-bit integers. Compare LSD radix sort with bases `2⁸` and `2¹⁶`, and a comparison sort, by the number of passes over the data and the work per pass.

**Step 1.** **Comparison sort:** at least `log₂ n! ≈ n(log₂ n − 1.44) ≈ 2.5 × 10⁹` comparisons, and merge sort or quick sort reads and writes the array about `log₂ n ≈ 27` times.

**Step 2.** **Base `2⁸`:** `32 / 8 = 4` passes. Each pass reads the `n` keys twice (count, place) and writes them once: about `12n = 1.2 × 10⁹` memory operations, with only 256 counters, which stay in the fastest cache.

**Step 3.** **Base `2¹⁶`:** 2 passes, half the memory traffic, but 65,536 counters per pass (256 KB as 32-bit ints). They no longer fit the smallest cache, and the "place" step writes to 65,536 different output positions in turn, which causes cache misses. In the Node.js measurement `2¹⁶` was still slightly faster at `10⁷` (120 ms against 132 ms), but on many machines base `2⁸` to `2¹¹` wins.

**Step 4.** **Choice:** a radix of 8 to 16 bits, tuned by measurement. Either beats the comparison sort (6 to 7 times in the measurement) because it touches the data a handful of times instead of 27.

**Takeaway:** The base trades passes against counters: `d = ⌈w / log₂ b⌉` passes of cost `n + b`. Theory says "larger `b` until `b ≈ n`"; caches say "keep the counters and write streams small".

## Mistakes and edge cases

### Radix sort with an unstable digit sort

Each pass must keep the order of keys with equal current digits, because that order encodes the earlier (less significant) digits. Sorting each digit with an unstable method, or placing items right to left after computing start positions, scrambles them. If you place right to left, you must use **end** positions and decrement, which is also stable.

### Counting sort with negative keys or a forgotten maximum

In Python, `count[-1] += 1` silently counts the value `k − 1`. Offset keys by the minimum (`k = max − min + 1`) and check the range. A key equal to `k` raises `IndexError`: `range(k)` excludes `k`.

### Most significant digit first, with LSD logic

Running stable digit passes from the **most** significant digit down leaves the list sorted by the **least** significant digit only, since the last pass dominates. MSD radix sort works differently: it splits into buckets and recurses **inside** each bucket.

### "Radix sort is O(n), so it is always faster"

`Θ(d(n + b))` hides `d`, which grows with the key width: for 64-bit keys in base `2⁸`, 8 passes over the data. In CPython radix sort lost to `sorted` by 2.6 times (measured). Radix sort wins for very large arrays of fixed-width keys in compiled code; for most Python code, `sorted` is the right answer.

### "Bucket sort is linear time"

Only in expectation, and only when the input distribution matches the buckets. Unlike randomized quick sort, the randomness is in the **data**, so an adversary or merely skewed data (measured: 42 times slower at `n = 10⁴`) breaks it.

### Empty input, all-equal keys, the value 1.0

Test `[]` (`max([])` raises, which is why listing 3 checks for it first), all-zero keys (zero radix passes, which is still correct), keys of very different lengths, and in bucket sort the boundary value: `int(n * 1.0)` is `n`, one past the last bucket.

### Not noticing the small range in the constraints

Constraints like "`0 ≤ nums[i] ≤ 100`", "lowercase letters only" or "heights from 1 to 100" are hints that counting beats sorting. State the bound in terms of both parameters: "`O(n + k)` with `k = 101`, so `O(n)`". Conversely, do not reach for counting sort when values go up to `10⁹` and `n` is small.

## Summary

- **The lower bound is about comparisons.** Using a key as an array index branches `k` ways in one step, so counting, radix and bucket sort can be linear, at the price of an assumption about the keys.
- **Counting sort:** keys in `range(k)`: count, then write each value `count[v]` times. `Θ(n + k)` time and space; linear only if `k = O(n)`. Offset negative keys by the minimum.
- **Stable counting sort:** prefix sums turn counts into block starts (`start[v]` = number of smaller keys); place items left to right. Needed for records and for radix sort.
- **LSD radix sort:** stable counting sort on each digit, least significant first. Correct by induction on digits (stability handles equal digits). `Θ(d(n + b))`; base `b ≈ n` sorts keys below `n^c` in `c` linear passes.
- **MSD radix sort** [Advanced]: bucket by the first character, recurse per bucket, ended strings first; reads only distinguishing prefixes; a trie built on the fly.
- **Bucket sort:** `n` uniform values in `[0, 1)` into `n` buckets, insertion-sort each: expected `Θ(n)` since `E[nᵢ²] = 2 − 1/n`. Worst case `Θ(n²)`; the expectation is over the input, not the algorithm.
- **Often no sort is needed:** frequency buckets (top `k` frequent in `O(n)`), capped counting (H-index), pigeonhole buckets (maximum gap).
- **In practice:** counting sort beat `sorted` in CPython (0.054 s vs 0.133 s, `10⁶` keys below 1000); radix sort lost (0.73 s vs 0.28 s) but won 6.7× in compiled code at `10⁷`.

### Templates

#### Stable counting sort by key

```python
def counting_sort_by_key(items, key, k):
    start = [0] * (k + 1)
    for it in items:
        start[key(it) + 1] += 1
    for v in range(k):
        start[v + 1] += start[v]
    out = [None] * len(items)
    for it in items:
        v = key(it)
        out[start[v]] = it
        start[v] += 1
    return out
```

#### LSD radix sort (non-negative integers)

```python
def radix_sort(nums, base=256):
    a = list(nums)
    if not a:
        return a
    largest, place = max(a), 1
    while place <= largest:
        a = counting_sort_by_key(a, lambda x: (x // place) % base, base)
        place *= base
    return a
```

#### Frequency buckets

```python
from collections import Counter

def by_frequency_desc(nums):
    freq = Counter(nums)
    buckets = [[] for _ in range(len(nums) + 1)]
    for v, f in freq.items():
        buckets[f].append(v)
    return [v for f in range(len(nums), 0, -1) for v in buckets[f]]
```

## Practice problems

### Height checker

- Level: beginner
- Patterns: Sort first, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/#pr-linear-time-sorts-height-checker

Students stand in a line with heights `heights`. The expected order is non-decreasing by height. Return the number of positions where the current height differs from the height in the expected order. Heights are between 1 and 100.

#### Examples

```text
heights = [1, 1, 4, 2, 1, 3]
=> 3

heights = [5, 1, 2, 3, 4]
=> 5
```

- Expected `[1, 1, 1, 2, 3, 4]`; positions 2, 4 and 5 differ.

#### Constraints

- `1 ≤ n ≤ 100`
- `1 ≤ heights[i] ≤ 100`

#### Hints

1. Sorting a copy and comparing position by position works in `O(n log n)`.
2. The heights come from only 100 possible values. Can you produce the expected order without comparisons?
3. Count each height, then walk through the line while also walking through the counts from the smallest height upwards.

#### Brute force

Sort a copy and compare.

```python
def height_checker(heights):
    expected = sorted(heights)
    return sum(a != b for a, b in zip(heights, expected))
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Counting sort, generating the expected order on the fly.

```python
def height_checker(heights):
    count = [0] * 101
    for h in heights:
        count[h] += 1
    mismatches, h = 0, 0
    for x in heights:
        while count[h] == 0:           # next height in the expected order
            h += 1
        if x != h:
            mismatches += 1
        count[h] -= 1
    return mismatches
```

Time: `O(n + k)` with `k = 101`. Space: `O(k)`.

#### Why it works

The expected (sorted) order lists height 1 `count[1]` times, then height 2 `count[2]` times, and so on. The inner `while` advances `h` past heights whose copies are used up, so at position `i` the variable `h` is exactly the `i`-th item of the sorted order, and `count[h] -= 1` consumes it. Comparing it with `heights[i]` counts the mismatches. `h` only increases, up to 100, so all the inner loops together take `O(k)` steps: `O(n + k)` in total.

### Relative sort array

- Level: easy
- Patterns: Hash map counting / lookup, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/#pr-linear-time-sorts-relative-sort

Given `arr1` and `arr2`, where the items of `arr2` are distinct and all appear in `arr1`, sort `arr1` so that its items appear in the order given by `arr2`, followed by the items not in `arr2` in ascending order. Values are between 0 and 1000.

#### Examples

```text
arr1 = [2, 3, 1, 3, 2, 4, 6, 7, 9, 2, 19], arr2 = [2, 1, 4, 3, 9, 6]
=> [2, 2, 2, 1, 4, 3, 3, 9, 6, 7, 19]

arr1 = [28, 6, 22, 8, 44, 17], arr2 = [22, 28, 8, 6]
=> [22, 28, 8, 6, 17, 44]
```

#### Constraints

- `1 ≤ len(arr1), len(arr2) ≤ 1000`
- `0 ≤ values ≤ 1000`

#### Hints

1. A custom key works: position in `arr2` for items in it, and something larger for the rest. That is `O(n log n)`.
2. Values are at most 1000. Count every value of `arr1` first.
3. Emit the values of `arr2` in order, each as often as counted, then the remaining values from 0 to 1000.

#### Brute force

Sort with a key: `(0, position)` for items of `arr2`, `(1, value)` for the others.

```python
def relative_sort(arr1, arr2):
    pos = {v: i for i, v in enumerate(arr2)}
    return sorted(arr1, key=lambda x: (0, pos[x]) if x in pos else (1, x))
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Counting sort over the 1001 possible values, emitting `arr2`'s values first.

```python
def relative_sort(arr1, arr2):
    count = [0] * 1001
    for x in arr1:
        count[x] += 1
    out = []
    for v in arr2:                     # the prescribed order first
        out.extend([v] * count[v])
        count[v] = 0
    for v in range(1001):              # then the rest, ascending
        out.extend([v] * count[v])
    return out
```

Time: `O(n + m + k)` with `k = 1001`. Space: `O(k)`.

#### Why it works

Every value of `arr1` is counted once. The first loop writes each value of `arr2` in `arr2`'s order, as many times as it occurs in `arr1`, and zeroes its count so it is not written again. The second loop writes the remaining values (those not in `arr2`) in ascending order, as in counting sort. Every item of `arr1` is therefore written exactly once, in the required order. The cost is one pass over each list plus one over the 1001 counters.

### Top k frequent elements in O(n)

- Level: medium
- Patterns: Top-K with a heap, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/#pr-linear-time-sorts-top-k-frequent

Return the `k` most frequent values of `nums`, in any order. The answer is guaranteed to be unique. Do better than `O(n log n)`.

#### Examples

```text
nums = [1, 1, 1, 2, 2, 3], k = 2
=> [1, 2]

nums = [4], k = 1
=> [4]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ k ≤` number of distinct values
- The answer is unique.

#### Hints

1. Count with a dictionary. Sorting the distinct values by count is `O(u log u)`; a size-`k` heap is `O(u log k)`.
2. What is the largest possible count? It is `n`. Counts are small integers.
3. Put each value into the bucket of its count, then read buckets from `n` down to 1 until `k` values are collected.

#### Brute force

Count, then sort the values by count.

```python
from collections import Counter

def top_k_frequent(nums, k):
    freq = Counter(nums)
    return sorted(freq, key=freq.get, reverse=True)[:k]
```

Time: `O(n + u log u)` for `u` distinct values. Space: `O(u)`.

#### Optimized solution

Bucket the values by frequency (an array of `n + 1` buckets) and read from the highest frequency down.

```python
from collections import Counter

def top_k_frequent(nums, k):
    freq = Counter(nums)
    buckets = [[] for _ in range(len(nums) + 1)]
    for v, f in freq.items():
        buckets[f].append(v)           # 1 <= f <= n
    out = []
    for f in range(len(nums), 0, -1):
        for v in buckets[f]:
            out.append(v)
            if len(out) == k:
                return out
    return out
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

Counting is `O(n)` expected. Every frequency is an integer between 1 and `n`, so it can index an array of `n + 1` buckets: a counting sort of the distinct values by frequency. Reading the buckets from frequency `n` downwards visits values in non-increasing order of frequency, so the first `k` collected are the `k` most frequent (uniqueness guarantees no tie at the boundary). The bucket array has `n + 1` entries and holds `u ≤ n` values in total: `O(n)` time and space.

### H-index in linear time

- Level: medium
- Patterns: Hash map counting / lookup, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/#pr-linear-time-sorts-h-index

A researcher's `citations[i]` is the citation count of paper `i`. The **h-index** is the largest `h` such that at least `h` papers have at least `h` citations each. Return it in `O(n)` time, although citations can be as large as `10⁹`.

#### Examples

```text
citations = [3, 0, 6, 1, 5]
=> 3

citations = [1, 3, 1]
=> 1
```

- Three papers (3, 6, 5) have at least 3 citations; there are not four with at least 4.

#### Constraints

- `1 ≤ n ≤ 5000`
- `0 ≤ citations[i] ≤ 10⁹`

#### Hints

1. Sort in descending order; then `h` is the largest index where `c[h − 1] >= h`.
2. The answer is at most `n`. Does it matter whether a paper has `n` or `10⁹` citations?
3. Cap every count at `n` and count how many papers have each capped value. Then scan `h` from `n` down, accumulating the papers with at least `h` citations.

#### Brute force

Sort descending and find the largest `h` with `c[h - 1] >= h`.

```python
def h_index(citations):
    c = sorted(citations, reverse=True)
    h = 0
    while h < len(c) and c[h] >= h + 1:
        h += 1
    return h
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Counting with a cap: `count[min(c, n)]`, then a suffix sum from `n` down.

```python
def h_index(citations):
    n = len(citations)
    count = [0] * (n + 1)
    for c in citations:
        count[min(c, n)] += 1          # citations above n behave like n
    papers = 0
    for h in range(n, -1, -1):
        papers += count[h]             # papers with at least h citations
        if papers >= h:
            return h
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

The h-index is at most `n` (there are only `n` papers). For any `h ≤ n`, "paper has at least `h` citations" is unchanged when its count is replaced by `min(c, n)`, so capping loses nothing and keeps the counter array at `n + 1` entries. Scanning `h` downwards, `papers` is the number of papers with capped count `≥ h`, a running suffix sum. The first (largest) `h` with `papers >= h` is the h-index by definition; `h = 0` always qualifies, so the loop returns. One pass to count, one over at most `n + 1` counters: `O(n)`.

### Sort n integers below n³ in O(n)

- Level: hard
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/#pr-linear-time-sorts-sort-below-n-cubed

Given `n` integers, each in the range `0 … n³ − 1`, return them sorted in `O(n)` time. (Counting sort would need `n³` counters; a comparison sort needs `Ω(n log n)`.)

#### Examples

```text
nums = [26, 0, 13, 9]
=> [0, 9, 13, 26]

nums = [7, 1]
=> [1, 7]
```

- `n = 4`, so values are below 64.

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `0 ≤ nums[i] < n³`

#### Hints

1. Write each number in some base `b`. How many digits does a number below `n³` have in base `n`?
2. Three: `x = d₂ n² + d₁ n + d₀` with each digit in `0 … n − 1`.
3. Three passes of stable counting sort with `n` counters each: `Θ(3(n + n))`.

#### Brute force

Counting sort with one counter per possible value: correct, but `Θ(n + n³)` time and space.

```python
def sort_cubed(nums):
    n = len(nums)
    count = [0] * max(n ** 3, 1)
    for x in nums:
        count[x] += 1
    out = []
    for v, c in enumerate(count):
        out.extend([v] * c)
    return out
```

Time: `Θ(n³)`. Space: `Θ(n³)`.

#### Optimized solution

LSD radix sort in base `n`: exactly three stable counting-sort passes.

```python
def sort_cubed(nums):
    n = len(nums)
    base = max(n, 2)                   # base 1 makes no sense; n <= 1 is trivial
    a = list(nums)
    place = 1
    for _ in range(3):                 # values < n^3 = base^3: three digits
        count = [0] * (base + 1)
        for x in a:
            count[(x // place) % base + 1] += 1
        for d in range(base):
            count[d + 1] += count[d]
        out = [0] * n
        for x in a:
            d = (x // place) % base
            out[count[d]] = x
            count[d] += 1
        a = out
        place *= base
    return a
```

Time: `Θ(n)`. Space: `Θ(n)`.

#### Why it works

For `n ≥ 2`, every value `x < n³` has a unique representation `x = d₂ n² + d₁ n + d₀` with digits `0 ≤ dᵢ < n`, and `(x // place) % base` extracts `d₀`, `d₁`, `d₂` for `place` `= 1, n, n²`. Each pass is a stable counting sort with `n` counters, `Θ(n + n) = Θ(n)`. By the LSD correctness argument (induction on the digits, using stability), after the three passes the list is sorted by `(d₂, d₁, d₀)`, which is sorted by value. For `n ≤ 1` the input has at most one item (and must be 0), and base 2 handles it. Generally, keys below `n^c` take `c` passes in base `n`: linear time for any constant `c`.

### Minimum time difference

- Level: interview
- Patterns: Sort first, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/#pr-linear-time-sorts-min-time-difference

Given a list of clock times `"HH:MM"` (24-hour), return the minimum difference in minutes between any two of them. The clock wraps around: `"23:59"` and `"00:00"` are 1 minute apart. Then tell the interviewer what happens when the list has 20,000 entries.

#### Examples

```text
times = ["23:59", "00:00"]
=> 1

times = ["00:00", "23:59", "00:00"]
=> 0

times = ["01:10", "03:00", "22:40"]
=> 110
```

- `01:10` to `03:00` is 110 minutes; `22:40` to `01:10` across midnight is 150.

#### Constraints

- `2 ≤ n ≤ 2 × 10⁴`
- Times are valid `"HH:MM"` strings.

#### Hints

1. Convert every time to minutes since midnight. After sorting, the closest pair is adjacent in sorted order, or the last and the first across midnight.
2. How many different minute values are there? Only 1,440. What does that tell you when `n > 1440`?
3. Pigeonhole: more than 1,440 times means two are equal, and the answer is 0. Otherwise mark the minutes in a 1,440-slot array and scan it once.

#### Brute force

Convert to minutes, sort, compare neighbours and the wrap-around pair.

```python
def min_difference(times):
    m = sorted(int(t[:2]) * 60 + int(t[3:]) for t in times)
    best = m[0] + 1440 - m[-1]          # across midnight
    for a, b in zip(m, m[1:]):
        best = min(best, b - a)
    return best
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

A 1,440-slot presence array (counting sort with `k = 1440`), with an early exit by the pigeonhole principle.

```python
def min_difference(times):
    if len(times) > 1440:
        return 0                       # pigeonhole: some minute repeats
    seen = [False] * 1440
    for t in times:
        m = int(t[:2]) * 60 + int(t[3:])
        if seen[m]:
            return 0                   # an exact duplicate
        seen[m] = True
    first = prev = None
    best = 1440
    for m in range(1440):              # minutes in increasing order
        if seen[m]:
            if prev is None:
                first = m
            else:
                best = min(best, m - prev)
            prev = m
    return min(best, first + 1440 - prev)
```

Time: `O(n + 1440) = O(n)`, and `O(1)` after the pigeonhole check. Space: `O(1440) = O(1)`.

#### Why it works

**Closest pair is adjacent.** On a sorted list of minutes, the difference between non-adjacent items `mᵢ < mⱼ` is at least the difference between `mᵢ` and `mᵢ₊₁`, so the smallest difference is between neighbours; on the circular clock, the extra neighbour pair is the last and the first, with difference `first + 1440 − last`. **Linear time.** Scanning the presence array from 0 to 1,439 visits the distinct minutes in increasing order, which is a counting sort with `k = 1440`, so `prev` and `m` are exactly the neighbouring pairs. Duplicates give 0 immediately. **Pigeonhole.** With more than 1,440 times, two must share a minute, so the answer is 0 without reading the times at all. Interview talking point: the input size is effectively bounded by 1,440, so even the sort-based solution is `O(1440 log 1440)` after that check; recognising the bounded key space is the insight.

Next chapter: [Hash Map Patterns: Counting, Lookup, Grouping](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md)
