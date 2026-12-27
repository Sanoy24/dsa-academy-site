---
title: "Digit DP"
description: "Count the numbers in a range that satisfy a digit rule: the tight flag, leading zeros and the full recurrence in Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/digit-dp/
chapter: 78
part: "Dynamic Programming"
label: Advanced/Optional
prerequisites: ["dp-states"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Digit DP

Counting numbers in a range that satisfy a digit property.

Chapter 78 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Turn "how many integers in `[L, R]` have property P?" into a **prefix count** `C(R) − C(L − 1)`, and compute `C(N)` by placing digits from left to right.
- Explain the **tight** flag, prove that it counts exactly the integers up to `N`, and show the wrong answers produced without it.
- Explain the **started** flag (leading zeros), decide from the property whether it is needed, and give a counterexample for omitting it.
- Choose the smallest digit state (last digit, digit sum, remainder, set of used digits) with the future test, and justify the state count.
- Explain why tight states must never be shared between different bounds in a cache, and which states can be shared.
- Write the memoized version, the iterative version and the prefix-walk version, and extend counting to **sums** by carrying a (count, total) pair.

**Builds on:**

- [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md): A state must pass the **future test**: two partial solutions with the same state have the same completions. Here a partial solution is a prefix of digits, and both flags of this chapter are found by applying that test.

## Introduction

Imagine a car odometer that has to pass every reading from 000 to 325, and you are asked how many of those readings contain no digit 4. You would not list them. You would say: "If the first wheel shows 0, 1 or 2, the other two wheels can show anything, so that is 3 × 9 × 9 readings. If the first wheel shows 3, the second wheel can only go up to 2 …" You have just separated the readings into large blocks in which the remaining wheels are **free**, plus one narrow path that follows the limit 325 itself.

Digit DP is that argument made systematic. An integer up to `N` is a string of at most `log₁₀ N + 1` digits, so instead of looping over `N` integers we loop over about 19 digit positions, remembering only what the property needs. Counting the integers up to `10¹⁸` with no digit 4 takes a loop over `10¹⁸` numbers by brute force and well under a millisecond this way.

## From a range to a prefix, from integers to digits

*Advanced/Optional*

**The problem shape.** "How many integers `x` with `L ≤ x ≤ R` satisfy P(x)?", where P depends on the **digits** of `x` and the bounds are huge (`10⁹`, `10¹⁸`, or strings of 100 digits). The size of the bounds rules out visiting every integer; the word "digits" says there is structure to use.

**Step 1: subtract.** Let `C(N)` = the number of integers in `0 … N` with property P. Every integer up to `R` is either at most `L − 1` or in `[L, R]`, never both, so:

```text
count(L, R) = C(R) − C(L − 1),   C(−1) = 0
```

This is the prefix-sum idea of [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) with a computed prefix. Now there is one bound instead of two. If the property excludes 0, or the problem starts at 1, `0` is in both terms and cancels, as long as both calls treat it the same way.

**Step 2: digits as decisions.** Let `N` have `n` digits `D[0] … D[n − 1]`. Every integer in `0 … N` corresponds to exactly one string of `n` digits, padded with leading zeros (with `n = 3`, 7 is 007). So `C(N)` counts digit strings: `n` decisions, each with at most 10 options. The two things to get right are "which strings are `≤ N`?" (the tight flag) and "is a leading zero a digit?" (the started flag).

> **Why left to right**
>
> Two numbers with the same number of digits are ordered by their **first** differing digit. Going from the most significant digit, the comparison with `N` is settled at that first difference and never reopens, so one bit is enough to track it.

## The tight flag

*Advanced/Optional*

Suppose the first `i` digits have been chosen and the prefix is not larger than `N`'s prefix. There are two cases:

- **Tight:** the prefix **equals** `D[0 … i − 1]`. The next digit may be at most `D[i]`. Choosing exactly `D[i]` stays tight; choosing less makes the prefix smaller.
- **Free:** the prefix is already **smaller** than `N`'s. The number will be smaller than `N` whatever follows, so every digit 0 to 9 is allowed, and it stays free.

```text
top = D[i] if tight else 9;   next tight = tight and (d == top)
```

```text
tree, children indented under their parent:
· *
  0
    0–9
  1
    0–9
  2 *
    0–4
    5 *
* = highlighted
```

N = 25. The highlighted path is the only tight one: ·, 2, 5. Every branch that leaves it (0, 1, or 2 then 0–4) is free: all remaining digits are allowed.

> **Claim: the rule generates exactly the strings ≤ N, each once**
>
> **Every generated string is `≤ N`.** Either it stayed tight to the end and equals `N`, or it left at some position `i` with `d < D[i]` after an equal prefix, which makes it smaller. **Every string `s ≤ N` is generated.** If `s = N`, follow the tight path. Otherwise let `i` be the first position where they differ; `s < N` forces `s[i] < D[i]`, which is allowed in the tight state, and after it every digit is allowed. **Once each,** because a string determines its own sequence of choices.

> **Two ways to lose the bound**
>
> Count the integers in `0 … 25` with no digit 4. There are 26 integers, and 4, 14 and 24 are bad: the answer is 23.
>
> - **No bound at all** (always allow 0 to 9): counts every 2-digit string without a 4, `9 · 9 = 81`.
> - **Cap each digit separately** (first ≤ 2, second ≤ 5, whatever the first was): `3 · 5 = 15`. This loses 06 to 09 and 16 to 19. The cap applies to the second digit only when the first **equals** 2.

**The future test.** Prefixes 1 and 2 of `N = 25` both contain no 4, yet prefix 1 has 9 good completions and prefix 2 has 5 (0, 1, 2, 3, 5). Same property information, different futures: the state needs one more bit, and it is exactly "does the prefix equal `N`'s?".

## The started flag: leading zeros are not digits

*Advanced/Optional*

Padding 7 to 007 is convenient, but the property is about 7. For some properties the two extra zeros change the answer. The **started** flag records whether a non-zero digit has been placed. While it is false, choosing 0 means "the number has not begun": the property state is left untouched.

> **Distinct digits up to 100**
>
> How many integers in `1 … 100` have all digits different? The one-digit numbers: 9. Two-digit numbers without a repeat: `9 · 9 = 81`. And 100 repeats its 0. Total 90. Without the started flag, 5 is seen as 005 and rejected for "repeating" 0. Only strings with three different digits survive: 0 followed by two different non-zero digits, `9 · 8 = 72`. The answer 72 is missing all nine one-digit numbers and 10, 20, …, 90.

**When is it unnecessary?** When extra zeros in front never change the property. Test your property with 7 and 007:

| Property | 7 vs 007 | Needs started? |
| --- | --- | --- |
| no digit 4 | same | no |
| digit sum, digit sum mod `k` | same (adds 0) | no |
| value mod `k` | same (`0 · 10 + 0 = 0`) | no |
| all digits distinct | 007 repeats 0 | **yes** |
| adjacent digits differ by 1 | 0, 0, 7 fails | **yes** |
| number of zeros, number of even digits | 007 has 2 zeros | **yes** |
| every digit from a set without 0 | 0 not allowed | **yes** |

Adding the flag when it is not needed is harmless and costs almost nothing (one extra state per position, as the next section but one shows). Leaving it out when it is needed is a silent bug that small tests with one-digit answers reveal at once.

**What does the number 0 return?** The all-zeros string ends with started = false. Return 1 if 0 should count, 0 if the range starts at 1. Decide it explicitly.

**Predict:** How many integers in `1 … 20` have all digits different?

**Answer:** 19. Only 11 repeats a digit. 10 and 20 are fine: their digits are different.

## The full recurrence and the property state

*Advanced/Optional*

Let `go(i, p, tight, started)` = the number of ways to choose digits `i … n − 1` so that the finished number is `≤ N` and has property P, given what the prefix looks like. The value `p` is the **property state**: what the remaining digits need to know about the digits so far.

```text
go(n, p, tight, started) = 1 if the finished number is accepted, else 0
go(i, p, tight, started) = sum over d in 0..top of
    go(i + 1, p,          tight and d == top, False)  if not started and d == 0
    go(i + 1, step(p, d), tight and d == top, True)   otherwise, if d is allowed
```

The recurrence is correct by the splitting argument used for every counting DP: the choices of `d` are disjoint and exhaustive, so the counts add. Common property states:

| Property | State `p` | Values |
| --- | --- | --- |
| avoid or require some digits | nothing, or one bit "seen" | 1–2 |
| adjacent digits (stepping, no repeats) | last digit | 10 |
| digit sum in a range | sum so far | ≤ `9n + 1` |
| divisible by `k` | value mod `k` | `k` |
| as many even digits as odd | evens − odds | `2n + 1` |
| all digits distinct | set of used digits (bitmask) | `2¹⁰` |

Several conditions combine as a tuple, and the numbers of values multiply. For divisibility, appending `d` turns a value `v` into `10v + d`, so `(10 · rem + d)` mod `k` is all that is needed.

**When it does not work.** The property must be checkable by a machine with a small memory reading the digits once. "Is prime" has no such state: two prefixes with the same digit sum, remainder and last digit still have different prime completions. Digit DP cannot count primes. Products of digits are borderline: there are few distinct products (only factors 2, 3, 5, 7), so a dictionary-based state works.

## How many states? Exactly one tight state per level

*Advanced/Optional*

The usual quick bound multiplies everything: `n` positions × `S` property values × 2 × 2, each with 10 transitions, so `O(n · S · 10)`. That is a correct upper bound. The flags cost much less than the factor 4 suggests.

> **Claim: at most one tight state and one not-started state per position**
>
> At position `i`, tight means the prefix is **equal** to `D[0 … i − 1]`. That is one specific prefix, so it has one specific property value (and one value of started). Likewise not started means the prefix is `00…0`: one prefix again. All other reachable states are free and started. So the number of states is at most `n · S` free ones plus 2 per level.

**Measured.** For "divisible by 20 with as many even as odd digits" and an 18-digit bound, the recursion visits 5,834 states; 19 of them are tight and 19 are not started: one per level, counting the final one. The whole count takes 12 ms.

This has two consequences. The tight path does not need a memo at all, because each of its states is visited once. And the free states do not depend on `N`, only on how many digits remain, which is the key to answering many queries quickly.

## Why tight states must not be shared across bounds

*Advanced/Optional*

A range query calls `C(R)` and `C(L − 1)`. It is tempting to keep one global cache for both. The meaning of a tight state is "the number of completions not exceeding **the rest of N**", and `N` is not part of the key.

> **One cache, three bounds**
>
> Count integers with no digit 4, cache keyed by `(i, tight)` and never cleared. `C(25)` gives 23, correctly. Then `C(14)` looks up `(0, tight)` and returns 23 again; the true value is 13. `C(300)` also returns 23; the true value is 244. The error is silent, and it depends on the order of the calls: each one alone is right.
>
> Caching only the free states, but keyed by the position `i` **from the left**, is still wrong when the bounds have different lengths. After `C(25)`, "free at position 1" is stored as 9 (one digit left). In `C(300)` position 1 has two digits left, worth 81. The result is 28 instead of 244.

**The rules.** Either create a new cache inside each call (a nested function with `@cache`, as in the listings here), or share only **free** states, keyed by the number of **remaining** digits together with the property state. A free, started state with `m` digits left means the same thing for every bound.

**The payoff of sharing.** Precompute `ways[m][p]` for all `m` once. Each query then walks along the digits of `N`: at position `i`, for every `d < D[i]`, leave the tight path and add `ways[n − 1 − i][…]`; finally check `N` itself. For 10,000 random bounds up to `10¹⁸` and "digit sum divisible by 7": a fresh memo per query took 2.5 s, the iterative version 0.83 s, and the shared table with the walk 0.085 s.

## The iterative version

*Advanced/Optional*

Forward (push) DP over positions: keep an array `free[p]` = number of prefixes of the current length that are already smaller than `N`'s prefix and have property state `p`, and one scalar `tight` = the property state of `N`'s own prefix. For each digit `x` of `N`:

1. every free prefix extends by all 10 digits and stays free;
2. the single tight prefix extends by `d < x` and **becomes free**: one new free prefix per `d`;
3. the tight prefix extended by `x` stays tight: update the scalar.

At the end, sum `free[p]` over accepted `p` and add 1 if `N` itself is accepted. Forgetting that last 1 counts the numbers **strictly below** `N`, a common off-by-one (and a neat way to count `x < N` on purpose). The memory is `O(S)` and there is no recursion. With a started flag, the all-zeros prefix is one more scalar: from position 1 on, it adds one new free prefix for each first digit 1 to 9.

## From counting to summing

*Advanced/Optional*

"What is the **total** of all digit sums in `0 … N`?" or "how many times is the digit 1 written?" asks for a sum over the numbers, not for how many there are. Return a pair from each state: (number of completions, total contributed by the remaining digits). Choosing digit `d` and then a completion adds `value(d)` once **per completion**:

```text
count(state) = Σ count(next);   total(state) = Σ [ total(next) + value(d) · count(next) ]
```

The alternative is to put the running sum in the state and add it at the end. That is correct too, but it multiplies the number of states by the number of possible sums. The pair works because the total is **additive**: the prefix contributes the same amount to each completion, so it need not be remembered.

## When to use it, and the alternatives

*Advanced/Optional*

**Use it** when the question counts or sums over an integer range with bounds far beyond `10⁷` and the property reads digits in some base. Binary works the same way with digits 0 and 1 (coding exercise 2).

- **Small bounds:** a loop is simpler. Checking `10⁷` integers for a digit 4 took 0.70 s. Use the loop as the oracle for testing in any case.
- **Closed forms:** when all digits are independent, free blocks are plain powers (`9^m`), and a single pass over `N`'s digits is enough (problem 1).
- **Enumeration:** if very few numbers qualify (stepping numbers up to `10⁹` are only a few thousand), generate them directly by DFS and filter.
- **"Find the k-th such number":** binary search on `C(N)`, which is non-decreasing ([Binary Search on the Answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md)); coding exercise 3.
- **Fixed length, no bound:** this is ordinary [state-machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) over strings. The tight flag is the only new part.

**Real uses** are mostly in number theory, combinatorics and competitive programming, plus practical relatives: how many identifiers in a numeric range avoid confusing digits, or how many check-digit-valid codes exist below a limit. In interviews it is rare and rated hard; what is tested is whether you can define the flags precisely.

## See it

```text
tree, children indented under their parent:
· *
  0
    0–9
  1
    0–9
  2 *
    0–4
    5 *
* = highlighted
```

The digit tree for N = 25. Only the ringed path is tight. A node "0–9" stands for ten free leaves; the 26 leaves are the integers 00 to 25.

```text
N = 325 3 2 5
free d 0 1 2 0 1 0–3, 5
left 2 1 0
adds 3 · 81 2 · 9 5 · 1
highlighted (row, column): (0, 1) (0, 2) (0, 3)
```

Counting 0 … 325 without the digit 4 by walking along N ("left" = digits still free). In each column we leave the tight path with a smaller digit (or, in the last column, also stay on it with 5). 243 + 18 + 5 = 266.

## The code

### Listing 1: The basic form: tight flag only

```python
from functools import cache

def count_no_four(N):
    """Integers in 0..N whose decimal form contains no digit 4."""
    if N < 0:
        return 0
    digits = [int(c) for c in str(N)]
    n = len(digits)

    @cache                                    # a new cache for every N
    def go(i, tight):
        if i == n:
            return 1                          # one finished number
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            if d != 4:
                total += go(i + 1, tight and d == top)
        return total

    return go(0, True)

def count_range(lo, hi):
    return count_no_four(hi) - count_no_four(lo - 1)

print(count_no_four(25), count_no_four(325), count_range(10, 25))
print(count_no_four(10**18))
# 23 266 14
# 150094635296999122
```

- Lines 5–6: `C(−1) = 0`, so that `count_range(0, hi)` works.
- Lines 7–8: The digits of the bound, most significant first. Positions run over `n` digits; shorter numbers are padded with zeros.
- Lines 10–11: The state is (position, tight). `go` and its cache are created inside the call, so nothing survives from one bound to the next.
- Lines 12–13: All `n` digits are placed and every rule was checked on the way: this is one valid integer.
- Lines 14–18: A tight prefix may use digits up to `digits[i]`; a free one up to 9. We stay tight only if we were tight and chose the top digit. (If `tight` is False, the expression is False.)
- Lines 23–24: The range by subtraction: note `lo - 1`, not `lo`.

### Listing 2: With the started flag: integers with distinct digits

```python
from functools import cache

def count_distinct(N):
    """Integers in 1..N whose digits are all different."""
    if N <= 0:
        return 0
    digits = [int(c) for c in str(N)]
    n = len(digits)

    @cache
    def go(i, used, tight, started):          # used: bitmask of digits placed so far
        if i == n:
            return int(started)               # the all-zeros string is 0: not counted
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            next_tight = tight and d == top
            if not started and d == 0:        # still a leading zero
                total += go(i + 1, 0, next_tight, False)
            elif not used >> d & 1:
                total += go(i + 1, used | 1 << d, next_tight, True)
        return total

    return go(0, 0, True, False)

print(count_distinct(100), count_distinct(20), count_distinct(320))
print(count_distinct(10**18) == count_distinct(10**10))
# 90 19 251
# True
```

- Lines 11–13: The property state is the set of used digits as a bitmask ([Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md)). `started` decides whether 0 counts at the end.
- Lines 18–19: A zero before the first non-zero digit is not a digit of the number: the mask stays empty.
- Lines 20–21: Otherwise the digit must be new. After the start, 0 is an ordinary digit and is recorded.
- Line 27: A number with more than 10 digits must repeat one (pigeonhole), so the count stops growing at `10¹⁰`: a quick sanity check.

### Listing 3: What goes wrong without each piece

```python
def no_four_unbounded(N):                    # no tight flag: every digit 0..9
    return 9 ** len(str(N))

def no_four_capped(N):                       # each digit capped on its own
    total = 1
    for c in str(N):
        total *= sum(1 for d in range(int(c) + 1) if d != 4)
    return total

shared = {}                                  # one cache for all bounds
def no_four_shared(N):
    digits = [int(c) for c in str(N)]
    def go(i, tight):
        if i == len(digits):
            return 1
        if (i, tight) not in shared:
            top = digits[i] if tight else 9
            shared[i, tight] = sum(go(i + 1, tight and d == top)
                                   for d in range(top + 1) if d != 4)
        return shared[i, tight]
    return go(0, True)

def distinct_no_started(N):                  # leading zeros treated as digits
    width = len(str(N))
    return sum(len(set(str(x).zfill(width))) == width for x in range(1, N + 1))

print('no tight:', no_four_unbounded(25), no_four_capped(25), 'true 23')
print('shared cache:', no_four_shared(25), no_four_shared(14), no_four_shared(300), 'true 23 13 244')
print('no started:', distinct_no_started(100), 'true 90')
# no tight: 81 15 true 23
# shared cache: 23 23 23 true 23 13 244
# no started: 72 true 90
```

- Lines 1–8: Without a bound, 81. With independent caps, 15: the second digit is limited to 5 even after a first digit 0 or 1.
- Lines 10–21: The shared cache answers every later bound with the first bound's value, because the key does not mention `N`.
- Lines 23–25: Reading 5 as 005 rejects it for repeating 0. (This version loops over the integers to isolate the leading-zero error.)

### Listing 4: Iterative: one array of free prefixes and one tight prefix

```python
def count_sum_divisible(N, k):
    """Integers in 0..N whose digit sum is divisible by k."""
    free = [0] * k                            # free[r]: prefixes below N's, digit sum = r mod k
    tight = 0                                 # digit sum mod k of N's own prefix
    for x in map(int, str(N)):
        new = [0] * k
        for r in range(k):
            for d in range(10):               # a free prefix takes any digit
                new[(r + d) % k] += free[r]
        for d in range(x):                    # the tight prefix drops below N here
            new[(tight + d) % k] += 1
        tight = (tight + x) % k               # ... or keeps following N
        free = new
    return free[0] + (tight == 0)             # the last term is N itself

print(count_sum_divisible(20, 7), count_sum_divisible(10**6, 7))
# 3 142880
```

- Lines 3–4: At the start there is one empty prefix and it is tight, so `free` is all zeros and the scalar holds the empty sum.
- Lines 7–9: Rule 1: free prefixes stay free under all ten digits.
- Lines 10–12: Rules 2 and 3: `x` smaller digits create one free prefix each; the digit `x` itself keeps the path tight.
- Line 14: Without `(tight == 0)` this would count integers strictly below `N`.

### Listing 5: Many queries: share the free states and walk along N

```python
def make_counter(k, max_digits=19):
    # ways[m][r]: strings of m digits (leading zeros allowed) with digit sum = r mod k
    ways = [[0] * k for _ in range(max_digits + 1)]
    ways[0][0] = 1
    for m in range(1, max_digits + 1):
        for r in range(k):
            ways[m][r] = sum(ways[m - 1][(r - d) % k] for d in range(10))

    def count(N):                             # integers in 0..N, digit sum divisible by k
        if N < 0:
            return 0
        digits = [int(c) for c in str(N)]
        n, total, s = len(digits), 0, 0       # s: digit sum of N's prefix
        for i, x in enumerate(digits):
            for d in range(x):                # leave the tight path with d < x
                total += ways[n - 1 - i][(-s - d) % k]
            s += x
        return total + (s % k == 0)           # N itself
    return count

count = make_counter(7)
print(count(20), count(10**6), count(20) - count(9))
# 3 142880 1
```

- Lines 2–7: The free states, indexed by the number of **remaining** digits. They never mention `N`, so one table serves every query.
- Lines 14–16: After the prefix with sum `s` and the digit `d`, the rest must bring the sum to 0 mod `k`: residue `−s − d`. Python's `%` returns a value in `0 … k − 1` for negative operands too.
- Lines 17–18: Follow `N`, and at the end test `N` itself.

### Listing 6: Summing instead of counting: (count, total) pairs

```python
from functools import cache

def total_digit_sum(N):
    """Sum of the digit sums of all integers in 0..N."""
    digits = [int(c) for c in str(N)]
    n = len(digits)

    @cache
    def go(i, tight):                         # (completions, digit total they add)
        if i == n:
            return 1, 0
        top = digits[i] if tight else 9
        count = total = 0
        for d in range(top + 1):
            c, t = go(i + 1, tight and d == top)
            count += c
            total += t + d * c                # d is written once per completion
        return count, total

    return go(0, True)[1]

print(total_digit_sum(9), total_digit_sum(25), total_digit_sum(10**15))
# 45 127 67500000000000001
```

- Lines 9–11: A finished number is one completion that adds nothing more.
- Lines 15–17: The digit `d` appears in all `c` numbers below this branch, so it adds `d · c` to the total.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| digit DP with `S` property values | `Θ(n)` | `O(10 · n · S)` | `O(n · S)` | `n = ⌊log₁₀ N⌋ + 1` positions, at most `S` free states each, plus one tight and one not-started state per level; every state tries at most 10 digits. |
| iterative version | – | `O(10 · n · S)` | `O(S)` | The same transitions, but only the previous position is kept. |
| shared table, then one query | – | `O(10 · n · S)` once, `O(10 · n)` per query | `O(n · S)` | A query leaves the tight path at most 9 times per position and reads one table entry each time. |
| distinct digits (bitmask) | – | `O(10 · n · 2¹⁰)` | `O(n · 2¹⁰)` | The property state is a subset of the ten digits. Fewer are reachable: 5,111 states for `N = 10⁹ − 1`. |
| brute force over the range | – | `Θ((R − L + 1) · n)` | `O(n)` | Every integer is converted and checked. In terms of the input **length** `n` this is exponential, `10ⁿ`. |

**Why the gain is exponential.** `N` is given by its `n` digits. A loop to `N` costs `10ⁿ`; the DP costs `10 n S`. It is the same distinction as pseudo-polynomial versus polynomial in [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md), this time in our favour. When the state is a remainder mod `k`, the cost is linear in the **value** of `k`, so `k ≤ 10⁴` is realistic and `k ≈ 10⁹` is not.

**In practice.** With Python integers the counts stay exact (about `10¹⁸` fits in 64 bits, but 100-digit bounds do not). In Java or C++, use the modulus given in the problem, and remember to add it back after the subtraction `C(R) − C(L − 1)`, which can become negative.

## Worked examples

### No digit 4 up to 325, by hand

Count the integers in `0 … 325` that do not contain the digit 4.

**Step 1.** Free block: a position with no bound has 9 allowed digits, so `m` free positions have `9^m` fillings: 1, 9, 81.

**Step 2.** First digit: 0, 1 or 2 makes the prefix smaller than 3, leaving two free positions: `3 · 81 = 243`. Or choose 3 and stay tight.

**Step 3.** Second digit (after 3): 0 or 1 becomes free with one position left: `2 · 9 = 18`. Or choose 2 and stay tight.

**Step 4.** Third digit (after 32): 0, 1, 2, 3 and 5 are allowed, 4 is not: 5 numbers, the last being 325 itself.

```text
digit 3 2 5
leave with 0 1 2 0 1 0 1 2 3
adds 243 18 4
stay ok ok +1
highlighted (row, column): (3, 3)
```

**Step 5.** Total `243 + 18 + 5 = 266` (this includes 0).

**Takeaway:** There is one tight path; everything that leaves it is a free block whose size does not depend on N.

### The iterative version on N = 20, digit sum divisible by 7

Run `count_sum_divisible(20, 7)` and list the numbers it counts.

**Step 1.** Start: `free` is all zeros, `tight = 0`.

**Step 2.** Digit `x = 2`: no free prefixes yet. The tight prefix drops below with 0 and 1: `free[0] = 1`, `free[1] = 1`. Tight sum becomes 2.

```text
r 0 1 2 3 4 5 6
free 1 1 0 0 0 0 0
highlighted (row, column): (1, 1) (1, 2)
```

**Step 3.** Digit `x = 0`: the free prefix 0 reaches residue 0 with `d = 0` and `d = 7` (numbers 0 and 7): 2. The free prefix 1 reaches it with `d = 6` (number 16): 1. No digit is smaller than 0, so nothing leaves the tight path. Tight sum stays 2.

**Step 4.** `free[0] = 3` and `tight = 2 ≠ 0`, so 20 itself is not counted. Answer 3: the numbers 0, 7 and 16.

**Takeaway:** The iterative version keeps one count per property value plus a single tight prefix, and checks N separately at the end.

### Distinct digits up to 320

Count the integers in `1 … 320` whose digits are all different, using the structure of the DP.

**Step 1.** **Not started after position 0** (numbers below 100). One-digit: 9. Two-digit: first digit 1–9, second any of the other 9: 81. Together 90.

**Step 2.** **First digit 1 or 2** (free, started, one digit used): `9 · 8 = 72` completions each, 144.

**Step 3.** **First digit 3, tight.** Second digit below 2: 0 or 1, both new; the third digit is then free with 2 digits used: 8 each, 16.

**Step 4.** **Prefix 32, tight.** Third digit at most 0: 0 is new, giving 320 itself: 1.

```text
block < 100 1xx, 2xx 30x, 31x 320
count 90 144 16 1
highlighted (row, column): (1, 4)
```

**Step 5.** Total `90 + 144 + 16 + 1 = 251`, matching the listing. In the DP, the two blocks 1xx and 2xx have different masks but equal counts: by symmetry only the **number** of used digits matters once the number has started.

**Takeaway:** The started flag creates the "< 100" block; without it, those 90 numbers would be judged with false zeros.

### How often is the digit 1 written from 1 to 113?

Use (count, total) pairs to find how many times the digit 1 is written when listing `1, 2, …, 113`.

**Step 1.** Free blocks: `m` free digits form `10^m` strings, and each of the `m` positions is 1 in a tenth of them: total `m · 10^(m−1)`. So `m = 1`: (10, 1); `m = 2`: (100, 20).

**Step 2.** First digit 0: free with two digits left: count 100, total 20. (Leading zeros are not 1s, so no started flag is needed.)

**Step 3.** First digit 1 (tight). Its completions are 00 … 13: 14 numbers, so this digit adds 14.

**Step 4.** Second digit 0: (10, 1) → total 1. Second digit 1 (tight): completions 0 … 3, 4 numbers, adds 4. Third digit 0 … 3: the digit 1 appears once.

```text
source 0xx 1 (first) 10x 1 (second) 11x
ones 20 14 1 4 1
```

**Step 5.** Total `20 + 14 + 1 + 4 + 1 = 40`. Check by position: units 12, tens 14, hundreds 14.

**Takeaway:** A digit contributes once for every completion below it, so counts are needed to compute totals.

### Designing the state in an interview

"Count the integers in `[L, R]`, `R ≤ 10¹⁵`, that are divisible by `k ≤ 20` and have as many even digits as odd digits." Derive the state aloud.

**Step 1.** **Scale:** `10¹⁵` rules out a loop; "digits" and "integers in a range" suggest digit DP. Answer `= C(R) − C(L − 1)`.

**Step 2.** **Property state:** divisibility needs the value mod `k`. The balance condition needs evens − odds. Neither can be derived from the other: prefixes 12 and 11 with `k = 1` have the same remainder and different balances (0 and −2).

**Step 3.** **Flags:** tight, always. Started: 7 as 007 would have two even digits, so yes.

**Step 4.** **State count:** `16` positions × at most 31 balances × 20 remainders ≈ 10,000 free states × 10 digits ≈ `10⁵` steps. The two flags add only 2 states per level.

**Step 5.** **Accept:** started, balance 0, remainder 0. **Test:** compare with a loop for all `N ≤ 2000` and several `k` before trusting it. This is the mastery challenge.

**Takeaway:** Say the flags, the property state, the count and the acceptance test in that order; the code is then mechanical.

## Mistakes and edge cases

### Capping every digit by the bound's digit

Requiring `d ≤ D[i]` at every position forbids 19 when `N = 25`. For "no digit 4 up to 25" it gives 15 instead of 23. The cap holds only while the prefix equals `N`'s.

### Reusing a cache across bounds

A module-level `@cache` on `go(i, …, tight, …)` makes `C(L − 1)` return pieces of `C(R)`. With no digit 4: `C(25) = 23`, then `C(14)` also gives 23 (true 13). Define the cached function inside the call, or clear it, or share only free states keyed by remaining length.

### Treating leading zeros as digits

Distinct digits up to 100: 72 instead of 90. Ask whether 7 and 007 give the same property state; if not, add `started`.

### Subtracting C(L) instead of C(L − 1)

`C(R) − C(L)` drops `L` itself. When the bounds are strings too long for a machine integer, either compute the decimal string of `L − 1` or use `C(R) − C(L)` plus a direct check of `L`.

### Zero, L = 0 and one-digit bounds

Decide whether 0 counts. `C(−1)` must return 0, because `str(-1)` contains a minus sign. Test `N = 0`, `N = 9`, `N = 10` and an all-nines bound.

### "The flags multiply the states by 4"

They are cheap: only one prefix per level is tight and only one is not started. In the 18-digit example, 38 of 5,834 states have an unusual flag. Never drop a needed flag to save time.

### A modular difference that goes negative

With answers mod `10⁹ + 7`, `C(R)` mod `p` can be smaller than `C(L − 1)` mod `p`. Python's `%` fixes the sign; in C++, Java or JavaScript write `(a − b + p)` mod `p`.

## Summary

- **Signal:** count (or sum over) integers in `[L, R]` with huge bounds and a property of the **digits**. Answer `= C(R) − C(L − 1)` with `C(−1) = 0`.
- **Tight:** the prefix equals `N`'s prefix. Then the next digit is at most `D[i]`; otherwise 0 to 9. Next tight = tight and `d = top`. Without it: 81 (or 15 with separate caps) instead of 23 for "no 4 up to 25".
- **Started:** a non-zero digit has been placed. Before that, 0 leaves the property state untouched. Needed iff 7 and 007 would give different states. Without it: 72 instead of 90 for distinct digits up to 100.
- **Property state:** the smallest summary that passes the future test: last digit, digit sum, value mod `k`, balance, or mask of used digits. No small summary (primes) means no digit DP.
- **State count:** `n · S` free states plus one tight and one not-started state per level; 10 transitions each.
- **Cache rule:** tight states belong to one bound. Use a new cache per call, or share only free states keyed by **remaining** digits. A shared cache returned 23 for `C(14)` (true 13).
- **Iterative:** an array of free prefixes by property, one tight scalar, and the final check of `N` itself. **Many queries:** precompute `ways[m][p]` and walk along `N` (0.085 s vs 2.5 s for 10,000 queries).
- **Sums:** return (count, total); a digit adds `value(d) · count`. **k-th number:** binary search on `C(N)`.

### Templates

#### Memoized digit DP with both flags

```python
from functools import cache

def count_upto(N, start, step, accept):
    """Integers in 0..N accepted by the property automaton.
    step(p, d) returns the next property state, or None to reject."""
    if N < 0:
        return 0
    digits = [int(c) for c in str(N)]

    @cache                                    # one cache per bound
    def go(i, p, tight, started):
        if i == len(digits):
            return int(accept(p, started))
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            now = started or d > 0
            q = step(p, d) if now else p      # leading zeros leave p alone
            if q is not None:
                total += go(i + 1, q, tight and d == top, now)
        return total

    return go(0, start, True, False)

# strictly increasing digits, 1..200: the state is the last digit
print(count_upto(200, 0, lambda p, d: d if d > p else None, lambda p, s: s))
# 73
```

#### Iterative digit DP (no started flag)

```python
def count_upto(N, S, start, step, accept):
    free, tight = [0] * S, start              # states 0..S-1; every step allowed
    for x in map(int, str(N)):
        new = [0] * S
        for p in range(S):
            for d in range(10):
                new[step(p, d)] += free[p]
        for d in range(x):
            new[step(tight, d)] += 1
        tight, free = step(tight, x), new
    return sum(free[p] for p in range(S) if accept(p)) + accept(tight)

# multiples of 13 in 0..1000
print(count_upto(1000, 13, 0, lambda p, d: (10 * p + d) % 13, lambda p: p == 0))
# 77
```

## Practice problems

### The odometer that skips 4

- Level: beginner
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/digit-dp/#pr-digit-dp-skipping-odometer

A faulty odometer never shows the digit 4: each wheel goes from 3 straight to 5. So after 3 it shows 5, and after 39 it shows 50. It started at 0. Given the current `reading` (which contains no 4), return the true distance travelled.

#### Examples

```text
reading = 5
=> 4

reading = 50
=> 36
```

- 0, 1, 2, 3, 5: four steps.
- 36 readings come before it: 0–39 without the 4s.

#### Constraints

- `0 ≤ reading ≤ 10¹⁸`
- `reading` contains no digit 4

#### Hints

1. The distance is the number of valid readings **smaller** than the current one.
2. Walk along the digits: with `m` positions to the right, each smaller allowed digit opens `9^m` readings.
3. So the reading is a base-9 number whose digits are 0, 1, 2, 3, 5, 6, 7, 8, 9.

#### Brute force

Drive the odometer one step at a time.

```python
def true_distance(reading):
    shown = steps = 0
    while shown != reading:
        shown += 1
        while '4' in str(shown):          # skip readings that contain a 4
            shown += 1
        steps += 1
    return steps
```

Time: `O(reading · log reading)`. Space: `O(log reading)`.

#### Optimized solution

Read the display as a base-9 number after closing the gap at 4.

```python
def true_distance(reading):
    total = 0
    for c in str(reading):
        d = int(c)
        total = total * 9 + (d - 1 if d > 4 else d)   # rank of d among allowed digits
    return total
```

Time: `O(log reading)`. Space: `O(log reading)` for the string.

#### Why it works

The distance is the number of valid strings below the reading. Leave the reading's own path at position `i` with a smaller allowed digit: there are `rank(D[i])` of those, where the rank is `d` for `d < 4` and `d − 1` for `d > 4`. The `m` remaining positions are free, `9^m` fillings. The sum `Σ rank(D[i]) · 9^m` is exactly the value of the ranks in base 9, evaluated here by Horner's rule. This is digit DP with a property state of size 1, so the free blocks have a closed form. Leading zeros have rank 0 and add nothing.

### Numbers at most N given a digit set

- Level: easy
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/digit-dp/#pr-digit-dp-digit-set

Given a sorted list `digits` of distinct characters from "1" to "9", return how many **positive** integers at most `n` can be written using only those digits, each as often as you like.

#### Examples

```text
digits = ["1", "3", "5", "7"], n = 100
=> 20

digits = ["1", "4", "9"], n = 1000000000
=> 29523
```

- 4 one-digit and 16 two-digit numbers.

#### Constraints

- `1 ≤ |digits| ≤ 9`
- `1 ≤ n ≤ 10¹⁸`

#### Hints

1. 0 is not in the set, so padding with zeros is not allowed: shorter numbers must be counted separately.
2. With `k` digits in the set there are `k^m` numbers of length exactly `m`; all lengths shorter than `n`'s are entirely below `n`.
3. For the full length, walk along `n`: count set digits smaller than `D[i]`, times `k^(rest)`; stop as soon as `D[i]` is not in the set.

#### Brute force

Test every integer up to n.

```python
def at_most_n(digits, n):
    allowed = set(digits)
    return sum(1 for x in range(1, n + 1) if set(str(x)) <= allowed)
```

Time: `O(n log n)`. Space: `O(log n)`.

#### Optimized solution

Shorter lengths in closed form, then one walk along the tight path.

```python
def at_most_n(digits, n):
    s, k = str(n), len(digits)
    total = sum(k ** m for m in range(1, len(s)))     # shorter numbers: all below n
    for i, c in enumerate(s):
        smaller = sum(d < c for d in digits)
        total += smaller * k ** (len(s) - 1 - i)      # leave the tight path here
        if c not in digits:                           # n's own prefix is not allowed
            return total
    return total + 1                                  # n itself
```

Time: `O(|digits| · log n)`. Space: `O(log n)`.

#### Why it works

The "not started" prefix is handled by the first sum: a number that starts at position `j > 0` has length `n − j` and is below `n` automatically. For full-length numbers the tight argument applies: a valid number other than `n` differs from it first at some position `i`, with a smaller set digit there, an identical (hence allowed) prefix before, and free set digits after. If `D[i]` is not in the set, no valid number shares a longer prefix, so the walk stops. Comparing characters works because all of them are single digits.

### Rotated digits

- Level: medium
- Patterns: Math / number theory, State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/digit-dp/#pr-digit-dp-rotated-digits

Rotate each digit of `x` by 180° in place. 0, 1 and 8 stay the same; 2 ↔ 5 and 6 ↔ 9 swap; 3, 4 and 7 become invalid. `x` is **good** if the result is a valid number **different** from `x`. Return how many integers in `1 … n` are good.

#### Examples

```text
n = 10
=> 4

n = 857
=> 247
```

- 2, 5, 6, 9.

#### Constraints

- `1 ≤ n ≤ 10¹⁸`

#### Hints

1. Good means: no digit from {3, 4, 7} and at least one from {2, 5, 6, 9}.
2. "At least one" needs one bit of memory: has a changing digit been placed?
3. Zeros in front rotate to themselves, so no started flag is needed. 0 itself has no changing digit and is not counted.

#### Brute force

Check every number.

```python
def rotated_digits(n):
    def good(x):
        s = set(str(x))
        return not s & set('347') and bool(s & set('2569'))
    return sum(good(x) for x in range(1, n + 1))
```

Time: `O(n log n)`. Space: `O(log n)`.

#### Optimized solution

Digit DP with the state (position, changed, tight).

```python
from functools import cache

def rotated_digits(n):
    digits = [int(c) for c in str(n)]

    @cache
    def go(i, changed, tight):
        if i == len(digits):
            return int(changed)
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            if d not in (3, 4, 7):
                total += go(i + 1, changed or d in (2, 5, 6, 9), tight and d == top)
        return total

    return go(0, False, True)
```

Time: `O(log n)` (at most 4 states per position, 10 digits each). Space: `O(log n)`.

#### Why it works

Rotation acts on each digit alone, so the result is valid iff every digit is, and it differs from `x` iff some digit changes. The future only needs to know whether a change has already happened. The tight rule enumerates each integer in `0 … n` exactly once, and `changed` is false for 0. An independent check: good = (strings over {0, 1, 2, 5, 6, 8, 9}) − (strings over {0, 1, 8}), so for `n = 999` the answer is `7³ − 3³ = 316`.

### Count stepping numbers in a range

- Level: hard
- Patterns: Math / number theory, State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/digit-dp/#pr-digit-dp-stepping-numbers

A **stepping number** is a positive integer whose adjacent digits differ by exactly 1 (one-digit numbers qualify). Given `low` and `high` as decimal **strings**, return the number of stepping numbers in `[low, high]`, modulo `10⁹ + 7`.

#### Examples

```text
low = "1", high = "11"
=> 10

low = "90", high = "101"
=> 2
```

- 1 to 9, and 10.
- 98 and 101.

#### Constraints

- `1 ≤ low ≤ high < 10¹⁰⁰`
- no leading zeros

#### Hints

1. The next digit depends on the last one only: that is the property state.
2. 0 followed by 1 is a legal step **inside** a number (101) but a leading 0 is not a digit, so a started flag is needed.
3. In Python, `int(low) - 1` handles 100 digits. Elsewhere, count up to `low` and check `low` itself separately.

#### Brute force

Test every integer in the range.

```python
def count_stepping(low, high):
    def stepping(x):
        s = str(x)
        return all(abs(int(a) - int(b)) == 1 for a, b in zip(s, s[1:]))
    return sum(stepping(x) for x in range(int(low), int(high) + 1)) % (10**9 + 7)
```

Time: `O((high − low) · log high)`. Space: `O(log high)`.

#### Optimized solution

Iterative digit DP: free prefixes by last digit, one tight prefix, and one not-started prefix.

```python
def count_stepping(low, high):
    MOD = 10**9 + 7

    def count(N):                                 # stepping numbers in 1..N
        if N <= 0:
            return 0
        digits = [int(c) for c in str(N)]
        free = [0] * 10                           # free[d]: started, below N, last digit d
        tight = True                              # is N's own prefix stepping?
        for i, x in enumerate(digits):
            new = [0] * 10
            for d in range(10):
                if d > 0:
                    new[d] += free[d - 1]
                if d < 9:
                    new[d] += free[d + 1]
            if i > 0:                             # leading zeros so far: start here
                for d in range(1, 10):
                    new[d] += 1
            if tight:                             # leave N's prefix with d < x
                for d in range(x):
                    if (i == 0 and d > 0) or (i > 0 and abs(d - digits[i - 1]) == 1):
                        new[d] += 1
                if i > 0 and abs(x - digits[i - 1]) != 1:
                    tight = False
            free = [v % MOD for v in new]
        return (sum(free) + tight) % MOD

    return (count(int(high)) - count(int(low) - 1)) % MOD
```

Time: `O(10 · log high)`. Space: `O(10)`.

#### Why it works

Every stepping number in `1 … N` is in exactly one class at each position: still leading zeros, equal to `N`'s prefix, or started and smaller. A free prefix ending in `d` comes from one ending in `d − 1` or `d + 1`. A number that starts at position `i > 0` is shorter than `N` and therefore free at once; at position 0 the first digit must be below `x` (free) or equal to it (tight). `N`'s own prefix survives only while its adjacent digits differ by 1. In the code, `tight` therefore means "equal to `N`'s prefix **and** valid", and the final `+ tight` counts `N` itself. The subtraction is reduced mod `p` after the difference, which Python keeps non-negative.

### How many times is a digit written?

- Level: interview
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/digit-dp/#pr-digit-dp-digit-occurrences

Write out all integers from 1 to `n`. Return how many times the digit `d` (`0 ≤ d ≤ 9`) is written in total. For example, 11 contains the digit 1 twice, and leading zeros are never written.

#### Examples

```text
n = 13, d = 1
=> 6

n = 100, d = 0
=> 11
```

- 1, 10, 11 (twice), 12, 13.
- 10, 20, …, 90 and twice in 100.

#### Constraints

- `0 ≤ n ≤ 10¹⁸`
- `0 ≤ d ≤ 9`

#### Hints

1. This is a sum over numbers, not a count of numbers: return (completions, occurrences).
2. When the chosen digit equals `d`, it is written once in **each** completion.
3. For `d = 0`, leading zeros must not be counted: use the started flag.

#### Brute force

Write every number and count.

```python
def count_digit(n, d):
    return sum(str(x).count(str(d)) for x in range(1, n + 1))
```

Time: `O(n log n)`. Space: `O(log n)`.

#### Optimized solution

Digit DP that returns a (count, total) pair.

```python
from functools import cache

def count_digit(n, d):
    digits = [int(c) for c in str(n)]

    @cache
    def go(i, tight, started):                # (completions, times d is written in them)
        if i == len(digits):
            return 1, 0
        top = digits[i] if tight else 9
        count = total = 0
        for x in range(top + 1):
            now = started or x > 0
            c, t = go(i + 1, tight and x == top, now)
            count += c
            total += t + (c if now and x == d else 0)
        return count, total

    return go(0, True, False)[1]
```

Time: `O(log n)` (at most 4 states per position). Space: `O(log n)`.

#### Why it works

Occurrences are additive over positions: the total for a state is the total in the remaining digits, plus one for the current position in every completion where the chosen digit is `d` and is really written. The factor `c` counts those completions. For `d = 0` the condition `now` excludes padding zeros. The integer 0 is included as a completion with no written digits, which adds nothing, matching "from 1 to n". There is also a closed form that treats each position separately (for each power of ten, count the higher parts and compare the digit with `d`); it is shorter but easier to get wrong for `d = 0`.

Next chapter: [Advanced DP: DAGs, Probability and Optimizations](https://sanoy24.github.io/dsa-academy-site/advanced-dp/index.md)
