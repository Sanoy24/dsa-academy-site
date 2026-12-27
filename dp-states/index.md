---
title: "Designing States and Transitions"
description: "A repeatable method for DP: choose the state, write the transition, set base cases, pick the order and read the answer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dp-states/
chapter: 66
part: "Dynamic Programming"
label: Essential
prerequisites: ["memoization-and-tabulation"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Designing States and Transitions

A repeatable method: state, transition, base case, order, answer.

Chapter 66 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Design a DP state with a repeatable method: describe a solution as a **sequence of decisions**, then ask what the **remaining decisions need to know** about the ones already made. That summary is the state.
- Test a candidate state with the **future test** (two partial solutions with the same state must have the same best completion) and find a **distinguishing pair** when it fails.
- Choose between the two prefix shapes: **"ending exactly at i"** (contiguous structures: runs, subarrays, substrings) and **"using items up to i"** (take/skip selections), and convert one into the other.
- Add the missing **dimension** when a state is too small, and explain with a counterexample why the smaller state gives a wrong answer (paint house `[[1, 2], [1, 10]]`: 11 instead of 3).
- Compute a DP's cost as **number of states × cost of one transition**, and reduce the transition cost without changing the states (Paint House II: `O(n k²) → O(n k)`, measured 0.643 s → 0.0097 s).
- Read the likely state and complexity from the **constraints** (`n ≤ 20`, `n ≤ 5000`, `n ≤ 10⁵`, sums up to `10⁴`), using a measured Python budget of about 4 million simple updates per second.
- Validate a state in practice by comparing the DP with an exhaustive search on many small random inputs.

**Builds on:**

- [Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md): The five parts of a DP (state, transition, base case, answer, order) from [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md), the "same state ⇒ same futures" test, and both evaluation styles: top-down with a memo and bottom-up with a table filled in a topological order. Time = states × work per state. This chapter is about the first of the five parts, which is the one that decides everything else.

## Introduction

You are halfway through a long hike and want to know the fastest way to finish. Which facts about the first half matter? Your position, certainly. How much water you have left, if the route has no springs. Whether it is getting dark, if some trails are unsafe at night. What you had for breakfast, or the exact path you took to get here, do not matter at all. The facts that matter form your **state**: everything about the past that can still change the best future, and nothing else.

Dynamic programming lives or dies by this choice. Leave out a fact that matters (the water) and the plan you compute is wrong: two hikers at the same spot are treated as identical although one of them is about to run dry. Put in facts that do not matter (the exact path) and every hiker is a different case, so nothing is ever reused and the DP is as slow as trying everything.

This chapter turns the choice into a method you can apply to a problem you have never seen. The examples are small on purpose (painting houses, increasing runs, scheduling jobs, rolling dice), because the method, not the problem, is what you will reuse in [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md), [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) and every DP chapter after them.

## The state question: what does the rest of the problem need to know?

Almost every DP problem can be read as a **sequence of decisions**: which colour for house 0, then house 1, and so on; whether to take job 1, then job 2; which face the next die shows. A complete solution is one full sequence. A **partial solution** is a prefix of it: the decisions made so far.

A DP state is a **summary of a partial solution** that is enough to decide everything that is still open. The method has four steps:

1. **Decisions.** Describe a solution as decisions made in a fixed order (left to right over the input is the usual order).
2. **What the future needs.** After `i` decisions, list what the remaining decisions depend on: which choices are still allowed, and what they will cost. That list is the candidate state. Always include *how far you are* (the index `i`).
3. **Future test.** Two partial solutions with the same state must allow exactly the same completions at the same costs. If you can find two partial solutions with the same state but different best completions (a **distinguishing pair**), the state is too small: the difference between them is the missing fact.
4. **Minimality.** Drop every fact that never changes which completions are allowed or what they cost. Each fact you keep multiplies the number of states.

Once the state is fixed, the other four parts follow almost mechanically: the **transition** is "make one more decision" (or "undo the last one"), the **base case** is the state with no decisions made (or nothing left to decide), the **answer** is the start state (or the best over final states), and the **order** is "fewer decisions first" (or the reverse).

> **Running example: paint house**
>
> There are `n` houses in a row and `k` colours. Painting house `i` with colour `c` costs `costs[i][c]`. Adjacent houses must have different colours. Minimise the total cost.
>
> **Decisions:** the colour of house 0, then house 1, … **What the future needs** after houses `0 … i` are painted: house `i + 1` may use any colour except the colour of house `i`. Nothing else about the past matters (the colour of house `i − 1` cannot affect house `i + 1`, and costs already paid are fixed). So the state is **(i, colour of house i)**: `n · k` states.

The state is not "the cheapest way to paint houses `0 … i`". That is the *value* stored for a state. The state is the set of facts the value is indexed by; two states with different facts get separate values even if one is cheaper. The rest of this chapter is about getting those facts right.

## Two prefix shapes: "ending exactly at i" and "using items up to i"

Most one-dimensional states are prefixes of the input, and there are two different ways to read "prefix `i`". Choosing the wrong one is the most common state bug in interviews.

| Shape | Meaning of f(i) | Typical problems | Answer |
| --- | --- | --- | --- |
| **ending at i** | best structure that **ends exactly at** index `i` (uses `a[i]` as its last element) | runs, subarrays, substrings (anything contiguous); subsequences whose next element depends on the last one ([LIS](https://sanoy24.github.io/dsa-academy-site/lis/index.md)) | `max` (or sum) of `f(i)` over all `i` |
| **up to i** | best solution that uses only items `0 … i − 1` (or `0 … i`), whether or not it uses the last of them | take/skip selections: robbing houses ([1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md)), scheduling jobs, knapsack | `f(n)` |

### Why contiguous structures need "ending at i"

Find the length of the longest strictly increasing **run** (contiguous subarray) of `a`. Try the "up to i" state first: `g(i)` = the longest run inside `a[0 … i]`. To compute `g(i)` we need to know whether `a[i]` can extend the best run so far, and that depends on whether that run *ends at* `i − 1`. The future test finds the distinguishing pair at once:

- Prefix `[1, 2, 3, 0]` has `g = 3` (the run 1, 2, 3, which does not reach the end).
- Prefix `[0, 1, 2, 3]` has `g = 3` (the run 0, 1, 2, 3, which ends at the last element).
- Append 4: the first becomes `[1, 2, 3, 0, 4]` with `g = 3`; the second becomes `[0, 1, 2, 3, 4]` with `g = 5`. Same state (`i`, `g = 3`, next element 4), different futures.

The missing fact is "how long is the run that ends at the last element". Make that the state: `f(i)` = length of the longest increasing run **ending at** `i`. Then `f(i) = f(i − 1) + 1` if `a[i − 1] < a[i]`, else `f(i) = 1` (the run restarts at `i`), and the answer is `max f(i)`. Each run ends somewhere, so taking the maximum over all end positions covers every run.

```text
up(i) = max(up(i − 1), end(i))
```

Converting: the best structure inside a[0 … i] either ends at i or lies inside a[0 … i − 1]. Keep the "ending at" value as the state and the "up to" value as a running maximum.

### Why take/skip selections use "up to i"

In a selection problem, each item is taken or skipped, and the constraint between chosen items is "local" in a way the index alone captures. Weighted job scheduling (practice problem 4) sorts jobs by end time and uses `f(i)` = the best profit using jobs `0 … i − 1`: skip job `i − 1` (`f(i − 1)`) or take it and continue with the jobs that end before it starts (`profit + f(p)`). Here "ending at" would be wasteful: the answer does not care which job is chosen last, and "up to" needs no maximum at the end.

> **Choosing the shape**
>
> - Does the structure have to be **contiguous**, or does the next choice depend on **which element was chosen last**? Use "ending at i" and take the max at the end.
> - Is each item simply **taken or skipped**, with the constraint captured by jumping back to a compatible index? Use "up to i" with a skip branch.
> - Unsure? Write the transition for both. The wrong shape fails the future test, usually because the transition needs a fact the state does not hold.

**Predict:** With `f(i)` = the longest increasing run ending at `i`, what is `f` for `a = [3, 4, 1, 2, 5]`? Write the five values separated by commas.

**Answer:** 1, 2, 1, 2, 3. 3 starts a run (1); 4 > 3 extends (2); 1 < 4 restarts (1); 2 > 1 extends (2); 5 > 2 extends (3). The answer is max f = 3.

## When the state is too small: add a dimension

The commonest way to get a DP wrong is a state that leaves out a fact the future needs. The code still runs and usually passes the examples; it fails on inputs where the missing fact matters.

> **Paint house with the state "i" alone**
>
> Suppose we store only `best(i)` = the cheapest way to paint houses `0 … i`, together with the colour that cheapest way used on house `i`, and extend it: house `i + 1` takes the cheapest colour different from that one. Take `costs = [[1, 2], [1, 10]]` (2 houses, 2 colours).
>
> - House 0: cheapest is colour 0 (cost 1).
> - House 1 must avoid colour 0, so it takes colour 1 (cost 10). Total **11**.
> - Optimal: house 0 colour 1 (2), house 1 colour 0 (1). Total **3**.
>
> The distinguishing pair: "house 0 red, cost 1" and "house 0 blue, cost 2". The small state keeps only the first, because it is cheaper. But its future is worse (house 1 cannot use the cheap colour), and the difference is exactly the colour of the last house.

The fix is the state we derived in the first section: `f(i, c)` = the minimum cost of painting houses `0 … i` **with house `i` painted `c`**. Two partial solutions that end in different colours are now different states, and neither is discarded.

```text
f(i, c) = costs[i][c] + min over d ≠ c of f(i − 1, d),   f(0, c) = costs[0][c],   answer = min over c of f(n − 1, c)
```

**Correctness.** Achievability: each candidate is a valid colouring of houses `0 … i − 1` ending in `d ≠ c`, extended by colour `c` on house `i`. Decomposition: any valid colouring of `0 … i` ending in `c` has some colour `d ≠ c` on house `i − 1`, and its first `i` houses form a valid colouring ending in `d` that costs at least `f(i − 1, d)`. So the minimum over `d` is exactly the best, and induction on `i` finishes the proof.

### What to add: the part of the past that constrains the next decision

The extra dimension is almost always one of a few kinds of fact. Recognising the kind tells you its range, and the range tells you the cost.

| Fact the future needs | Example | Extra dimension (range) |
| --- | --- | --- |
| the last choice | paint house (last colour); no two adjacent 1s (last bit) | colour or symbol (`k`) |
| the direction of the last step | turbulent subarray (last comparison up or down) | 2 |
| how long the current streak is | dice rolls with a cap on repeats (mastery challenge) | run length (cap) |
| a mode you are in | holding a stock or not, in cooldown ([State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md)) | number of modes |
| how much budget is left | capacity ([Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md)), transactions left, deletions left | budget + 1 |
| how much time has passed | ways to stay in place after `s` steps ([chapter 65](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)) | steps |
| which items are used | visiting every city once ([Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)) | `2ⁿ` |

**Too big is wrong too, in a different way.** Storing the whole colour sequence is a correct state (two identical sequences have identical futures), but every partial solution is its own state, so there are `kⁿ` of them and nothing is shared: the DP has become backtracking. The goal is the **smallest** state that passes the future test.

> **Finding the missing fact**
>
> When a DP gives a wrong answer, do not stare at the recurrence. Find (or let a brute force find, see the last section) a small input where it fails, then find the two partial solutions that the state merged. Whatever differs between them, and matters for the rest, is the dimension to add.

## The cost of a DP: states × transition

Every DP computes each state once, and computing one state means evaluating its transition: looping over the choices. So

```text
time = (number of states) × (cost of one transition),   space = number of states (fewer if rolled)
```

If transitions differ in cost, add them up: time = Σ over states of the transition cost.

For paint house with `k` colours: `n · k` states, and each takes a minimum over the other `k − 1` colours of the previous house, `O(k)`. Total `O(n k²)`. For three colours that is nothing; for `k = 200` it is `8 × 10⁶` inner steps for `n = 200`.

### Two separate levers

- **Fewer states**: drop a fact that is not needed, or replace a large fact by a smaller equivalent one (practice problem 1 needs only the last bit, not the whole string).
- **Cheaper transitions**: keep the same states but compute the "min over choices" faster. For paint house, the minimum over `d ≠ c` is the overall minimum of the previous row unless `c` is the colour that achieves it, in which case it is the second smallest. Computing the smallest and second smallest once per row makes each transition `O(1)`: `O(n k)` in total (practice problem 5).

**Measured** (CPython 3.13.5, `n = k = 200`, random costs 1 … 100): the `O(n k²)` version took 0.643 s and the `O(n k)` version 0.0097 s, 66 times faster, with the same answer (228). The other common ways to make a transition cheaper are a running prefix minimum or sum, a [monotonic queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) over a sliding window of states (jump game VI in [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md)), and binary search over sorted states (job scheduling, practice problem 4).

> **Count transitions, not just states**
>
> "There are `n` states, so it is `O(n)`" is wrong whenever a transition loops. Word break has `n + 1` states, but each one tries every split point: `O(n²)` substring checks, each costing up to `O(n)` to slice and hash. Always write the two factors separately before multiplying.

## Reading the state from the constraints

Problem setters choose input limits so that the intended solution fits in about a second. Read backwards, the limits tell you how many states × transitions you can afford, and often which dimension to add.

**A Python budget, measured.** A table loop doing one addition and one modulo per entry (`f[i] = (f[i - 1] + f[i - 2]) % MOD`) ran `10⁶` entries in 0.22 s and `10⁷` in 2.3 s on CPython 3.13.5: about **4.3 million simple updates per second**. The same loop in Node.js (a JIT-compiled language) ran `10⁷` entries in 0.20 s, about 12 times faster, and compiled C++ is faster still, which is why limits written with C++ in mind can be tight in Python. Treat the table below as a guide, not a law.

| Constraint | Affordable work | Likely state |
| --- | --- | --- |
| `n ≤ 10` to 12 | `n!` | permutations: backtracking, not DP |
| `n ≤ 20` | `2ⁿ · n ≈ 2 × 10⁷` | a subset of items as a bitmask ([Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)) |
| `n ≤ 100` to 500 | `n³` | intervals `(i, j)` with a split point ([Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md)) |
| `n ≤ 5000` | `n²` | two indices `(i, j)`, or `i` with an `O(n)` transition |
| `n ≤ 10⁵` to `10⁶` | `n` or `n log n` | index `i` (plus a small dimension) with `O(1)` or `O(log n)` transitions |
| values or sums `≤ 10⁴`, `n ≤ 100` | `n · S` | the value as a dimension: (item, remaining sum) ([Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md)) |
| a small extra parameter (`k ≤ 100`, `≤ 15` repeats) | multiply by it | that parameter as a dimension (transactions left, run length) |

**Example.** "`n ≤ 5000` dice rolls, each face may repeat at most 15 times in a row" (the mastery challenge): `n × 6 × 15 = 450,000` states, affordable with `O(1)` transitions, so the state is (rolls made, last face, current run length). If the limit were `n ≤ 10⁹`, no table over `n` could work and you would look for matrix exponentiation instead (not covered here).

> **Theory versus practice**
>
> Big-O counts states and transitions; the constant factor depends on what one update does. A dict-keyed memo costs about 3 to 4 times a list index ([chapter 65](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)), and tuples as keys cost more. When a Python solution is near the budget, the same states in a list of lists, filled bottom-up, are the usual fix.

## Writing the transition: last decision, pull and push

With the state fixed, the transition answers one question: **what was the last decision?** (or, for a suffix state, the next one). List every possible last decision; each leads to a smaller state. The recurrence combines them: min/max for optimisation, sum for counting, or for feasibility.

For **counting**, the cases must be **exhaustive and disjoint**: every solution has exactly one last decision, so it is counted exactly once. For **optimisation**, overlap is harmless (a minimum does not care if a candidate appears twice) but every candidate must be achievable.

### Pull and push

The same recurrence can be evaluated in two directions. **Pull**: compute `f(i, c)` by reading the states it comes from. **Push**: once `f(i, c)` is final, offer it to every state it leads to, keeping the best offer. Both are correct when states are processed in a topological order; push is handy when it is easier to list where a state goes than where it came from (the state graphs of [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md), or jumps of varying length).

```python
INF = float('inf')

def paint_pull(costs):
    n, k = len(costs), len(costs[0])
    f = [costs[0][:]] + [[INF] * k for _ in range(n - 1)]
    for i in range(1, n):
        for c in range(k):               # read the states this one comes from
            f[i][c] = costs[i][c] + min(f[i - 1][d] for d in range(k) if d != c)
    return min(f[n - 1])

def paint_push(costs):
    n, k = len(costs), len(costs[0])
    f = [costs[0][:]] + [[INF] * k for _ in range(n - 1)]
    for i in range(n - 1):
        for c in range(k):               # f[i][c] is final: offer it forward
            for d in range(k):
                if d != c:
                    f[i + 1][d] = min(f[i + 1][d], f[i][c] + costs[i + 1][d])
    return min(f[n - 1])

costs = [[17, 2, 17], [16, 16, 5], [14, 3, 19]]
print(paint_pull(costs), paint_push(costs))
# 10 10
```

Paint house in pull and push form: the same states, the same values.

In push form a state must be final before it pushes: every state that pushes into it has already been processed. Here that holds because row `i` is only pushed into from row `i − 1`, which the outer loop finishes first.

## Validating a state with a brute force

A proof is the real guarantee, but in practice (and in interviews, when you have a laptop) the fastest way to catch a too-small state is to compare the DP with an exhaustive search on many tiny random inputs. The brute force tries every complete decision sequence, so it is slow but obviously correct.

Listing 3 does this for the too-small paint-house state. With seed 1, random instances of 1 to 4 houses and 2 or 3 colours, it finds a counterexample on the **11th** trial: `[[9, 6, 6], [8, 5, 9]]`, where the small state returns 14 and the optimum is 11. The correct state survives 1,000 trials.

> **Make the brute force small and obvious**
>
> - Enumerate complete solutions directly (`itertools.product`, subsets by bitmask), check validity, take the best. No cleverness.
> - Keep inputs tiny (3 to 6 items, values up to 10): bugs show up on small cases, and small cases are easy to trace by hand.
> - Print the first failing input and shrink it by hand. The failing input usually points straight at the merged pair of partial solutions.

## Smaller equivalent states: symmetry and dominance

*Advanced/Optional*

Sometimes a fact matters, but only part of it does. Two refinements keep the state correct while shrinking it.

- **Symmetry.** When all colours (or faces, or letters) behave identically, a counting DP often needs only *how the last choice relates to the previous one*, not which one it was. Counting fence colourings with `k` colours where no three posts in a row share a colour needs only "the last two posts are the same / different": 2 states instead of `k` ([State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) works this out). Paint house cannot do this, because the costs make colours different.
- **Dominance.** If state `A` is at least as good as state `B` in value *and* every future open to `B` is open to `A` at no higher cost, `B` can be dropped. Example: in a take/skip DP where the only constraint is "the next chosen item must start after the last one ends", it is never worse to have finished earlier, so a state can record just the best value for each finishing time and discard finishing times that are both later and worse. This is the idea behind the `O(n log n)` methods in [LIS](https://sanoy24.github.io/dsa-academy-site/lis/index.md).

Both refinements need their own short proof (every completion of the dropped or merged state is matched by one of the kept state). Without it they are a common source of subtle wrong answers.

## See it

```text
array: [3, 4, 1, 2, 5]
highlighted indexes: 4
```

Longest increasing run ending at each index for a = [3, 4, 1, 2, 5] is 1, 2, 1, 2, 3; the answer is the maximum, 3, ending at the highlighted index.

```text
 c0 c1
h0 1 2
h1 3 11
highlighted (row, column): (2, 1)
```

Paint house costs [[1, 2], [1, 10]] with the state (house, colour): f(1, c0) = 1 + f(0, c1) = 3 and f(1, c1) = 10 + f(0, c0) = 11. Keeping only the cheaper row-0 entry (1) would have forced 11.

```text
 red blue green
h0 17 2 17
h1 18 33 7
h2 21 10 37
highlighted (row, column): (1, 2) (2, 3) (3, 2)
```

Full table for costs [[17, 2, 17], [16, 16, 5], [14, 3, 19]]. The highlighted cells trace the optimum 2 + 5 + 3 = 10 (blue, green, blue).

## The code

### Listing 1: The "ending at i" state: longest increasing run

```python
def longest_run(a):
    if not a:
        return 0
    f = [1] * len(a)                    # f[i] = longest increasing run ending at i
    for i in range(1, len(a)):
        if a[i - 1] < a[i]:
            f[i] = f[i - 1] + 1          # extend the run that ends at i - 1
        # else f[i] stays 1: a run restarts at i
    return max(f)                        # every run ends somewhere

print(longest_run([3, 4, 1, 2, 5]), longest_run([1, 2, 3, 0, 4]), longest_run([5, 5, 5]), longest_run([]))
# 3 3 1 0
```

- Lines 2–3: An empty array has no run; returning 0 avoids `max` of an empty list.
- Line 4: Base case for every index: the run consisting of `a[i]` alone has length 1.
- Lines 5–7: Transition: the last decision is "does the run ending at `i` include `a[i − 1]`?". It can only if `a[i − 1] < a[i]`, and then the best such run is the best run ending at `i − 1` plus one.
- Line 9: Answer: the longest run ends at some index, so it is the maximum over all `f(i)`.

### Listing 2: Paint house: a state that is too small, and the fixed state

```python
def paint_too_small(costs):
    # state = i only: keep one cheapest colouring of houses 0..i and its last colour
    total, last = 0, -1
    for row in costs:
        c = min((x for x in range(len(row)) if x != last), key=lambda x: row[x])
        total += row[c]
        last = c
    return total

def paint(costs):
    # state = (i, colour of house i)
    prev = costs[0][:]                   # f(0, c) = costs[0][c]
    for row in costs[1:]:
        k = len(row)
        prev = [row[c] + min(prev[d] for d in range(k) if d != c) for c in range(k)]
    return min(prev)

print(paint_too_small([[1, 2], [1, 10]]), paint([[1, 2], [1, 10]]))
print(paint([[17, 2, 17], [16, 16, 5], [14, 3, 19]]), paint([[7, 6, 2]]))
# 11 3
# 10 2
```

- Lines 1–8: The too-small state remembers one partial solution per index: the cheapest, plus the colour it ended in. It merges partial solutions that differ in their last colour and keeps the cheaper, which is wrong when the cheaper one blocks a cheap next colour.
- Line 12: Base: one value per colour of house 0.
- Lines 13–15: One row per house: `f(i, c) = costs[i][c] + min` over `d ≠ c` of `f(i − 1, d)`. Only the previous row is read, so only it is kept.
- Line 16: Answer: house `n − 1` may end in any colour.

### Listing 3: Validating a state against an exhaustive search

```python
import itertools
import random

def paint_too_small(costs):
    total, last = 0, -1
    for row in costs:
        c = min((x for x in range(len(row)) if x != last), key=lambda x: row[x])
        total += row[c]
        last = c
    return total

def paint(costs):
    prev = costs[0][:]
    for row in costs[1:]:
        prev = [row[c] + min(prev[d] for d in range(len(row)) if d != c) for c in range(len(row))]
    return min(prev)

def paint_brute(costs):
    k, best = len(costs[0]), float('inf')
    for colours in itertools.product(range(k), repeat=len(costs)):
        if all(colours[i] != colours[i + 1] for i in range(len(colours) - 1)):
            best = min(best, sum(costs[i][c] for i, c in enumerate(colours)))
    return best

def first_failure(solver, trials=1000, seed=1):
    rng = random.Random(seed)
    for trial in range(1, trials + 1):
        n, k = rng.randint(1, 4), rng.randint(2, 3)
        costs = [[rng.randint(1, 9) for _ in range(k)] for _ in range(n)]
        if solver(costs) != paint_brute(costs):
            return trial, costs, solver(costs), paint_brute(costs)
    return None

print(first_failure(paint_too_small))
print(first_failure(paint))
# (11, [[9, 6, 6], [8, 5, 9]], 14, 11)
# None
```

- Lines 18–23: The brute force tries all `kⁿ` colour sequences, keeps the valid ones and takes the cheapest. Slow, but correct by inspection.
- Lines 25–32: Random tiny instances with a fixed seed (so the run is reproducible). The first disagreement is returned with both answers.
- Lines 34–35: The too-small state fails on trial 11; the (house, colour) state survives all 1,000 trials.

### Listing 4: Measuring the Python budget for a table loop

```python
import time

def table(n):
    MOD = 10**9 + 7
    f = [0] * (n + 1)
    f[0] = f[1] = 1
    for i in range(2, n + 1):
        f[i] = (f[i - 1] + f[i - 2]) % MOD   # one simple update per state
    return f[n]

for n in (10**5, 10**6):
    start = time.perf_counter()
    table(n)
    seconds = time.perf_counter() - start
    print(n, f'{seconds:.3f} s', f'{n / seconds / 1e6:.1f} million updates/s')
```

- Lines 7–8: Each state does one read of two neighbours, an addition, a modulo and a store: the cheapest kind of transition.
- Lines 11–15: Timing on CPython 3.13.5 gave 0.22 s for `10⁶` and 2.3 s for `10⁷`: about 4.3 million updates per second. Your machine will differ; the ratio to the limits is what matters.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| any DP | – | – | states × transition cost | states (or the rows still read) | Each state is computed once; computing it loops over its choices. |
| longest increasing run | `Θ(n)` | `Θ(n)` | `Θ(n)` | `O(n)`, `O(1)` rolled | `n` states "ending at i", one comparison each; the final max is one more pass. |
| paint house, `k` colours, direct | – | – | `Θ(n k²)` | `O(k)` rolled | `n k` states, each a min over `k − 1` previous colours. Measured 0.643 s at `n = k = 200`. |
| paint house, smallest + second smallest | – | – | `Θ(n k)` | `O(k)` | Two passes over the previous row give both minima; then each state is `O(1)`. Measured 0.0097 s at `n = k = 200`. |
| weighted job scheduling | – | – | `O(n log n)` | `O(n)` | Sorting, then `n` "up to i" states, each with one binary search for the last compatible job. |
| brute-force validator | – | – | `O(kⁿ · n)` | `O(n)` | Every complete decision sequence is generated and checked: fine for `n ≤ 6`. |

**Best and worst coincide** for table DPs: the loops visit every state whatever the input. Top-down memoization can be faster on inputs that reach few states, but the worst case is the full table.

**Theory against practice.** States × transition predicts growth; the constant depends on the update. In CPython a simple list update runs at roughly 4 million per second (measured), so `10⁷` cheap updates is about the limit for a 2-second budget.

## Worked examples

### Choosing the shape: longest increasing run

Find the longest strictly increasing contiguous run of `a = [1, 2, 3, 0, 1, 2, 3, 4]`, and show why "longest run inside a[0 … i]" cannot be the state.

**Step 1.** Try `g(i)` = longest run inside `a[0 … i]`: `g = 1, 2, 3, 3, 3, 3, 4, ?`. At `i = 7` (`a = 4`), does 4 extend a run of length 4? Only if that run ends at `i − 1`. `g` does not say; it fails the future test (prefixes `[1, 2, 3, 0]` and `[0, 1, 2, 3]` both have `g = 3`).

**Step 2.** Use `f(i)` = longest run ending at `i`. `f(0) = 1`. `a[1] = 2 > 1`: `f(1) = 2`. `a[2] = 3 > 2`: `f(2) = 3`. `a[3] = 0 < 3`: restart, `f(3) = 1`.

```text
array: [1, 2, 3, 1, ·, ·, ·, ·]
highlighted indexes: 3
```

**Step 3.** `a[4] = 1 > 0`: `f(4) = 2`; then `f(5) = 3`, `f(6) = 4`, `f(7) = 5`.

```text
array: [1, 2, 3, 1, 2, 3, 4, 5]
highlighted indexes: 7
```

**Step 4.** Answer `max f = 5` (the run 0, 1, 2, 3, 4). The "up to" value is the running maximum: `1, 2, 3, 3, 3, 3, 4, 5`.

**Takeaway:** Contiguous structures need "ending exactly at i": the transition must know whether the last element is part of the structure.

### Adding the missing dimension: paint house

Three houses, three colours, `costs = [[17, 2, 17], [16, 16, 5], [14, 3, 19]]`. Fill `f(i, c)` and recover the colouring.

**Step 1.** Row 0 is the costs: `f(0, ·) = 17, 2, 17`.

```text
 red blue green
h0 17 2 17
h1   
h2   
highlighted (row, column): (1, 1) (1, 2) (1, 3)
```

**Step 2.** Row 1: red `16 + min(2, 17) = 18`; blue `16 + min(17, 17) = 33`; green `5 + min(17, 2) = 7`.

```text
 red blue green
h0 17 2 17
h1 18 33 7
h2   
highlighted (row, column): (2, 1) (2, 2) (2, 3)
```

**Step 3.** Row 2: red `14 + min(33, 7) = 21`; blue `3 + min(18, 7) = 10`; green `19 + min(18, 33) = 37`. Answer `min = 10`.

```text
 red blue green
h0 17 2 17
h1 18 33 7
h2 21 10 37
highlighted (row, column): (3, 2)
```

**Step 4.** Walk back: house 2 blue (10) came from house 1 green (7), which came from house 0 blue (2). Blue, green, blue: `2 + 5 + 3 = 10`. A state without the colour would have kept the row-0 minimum (blue) and then forced the greedy path, which happens to work here; on `[[1, 2], [1, 10]]` it does not (11 vs 3).

**Takeaway:** The extra dimension is the part of the last decision that restricts the next one: here, the last colour.

### "Up to i" with a jump: weighted job scheduling

Jobs (start, end, profit): (1, 3, 50), (2, 4, 10), (3, 5, 40), (3, 6, 70). A job ending at time `t` is compatible with one starting at `t`. Maximise the total profit of compatible jobs.

**Step 1.** Sort by end: ends = 3, 4, 5, 6. State `f(i)` = best profit using the first `i` jobs. `f(0) = 0`. For job `i − 1`, let `p` = how many jobs end at or before its start (binary search in `ends`).

**Step 2.** `f(1)`: job (1, 3, 50), `p = 0`: `max(f(0), 50 + f(0)) = 50`. `f(2)`: job (2, 4, 10), `p = 0`: `max(50, 10) = 50`.

```text
array: [0, 50, 50, ·, ·]
highlighted indexes: 1, 2
```

**Step 3.** `f(3)`: job (3, 5, 40), start 3, ends ≤ 3: one job, `p = 1`: `max(50, 40 + f(1)) = 90`. `f(4)`: job (3, 6, 70), `p = 1`: `max(90, 70 + 50) = 120`.

```text
array: [0, 50, 50, 90, 120]
highlighted indexes: 4
```

**Step 4.** Answer `f(4) = 120`: jobs (1, 3) and (3, 6). The state never needed "which job was last": after sorting by end, jumping back to `p` captures compatibility exactly.

**Takeaway:** Take/skip selections use "up to i"; the take branch jumps to the last state compatible with the item taken.

### Reading the constraints: which state fits?

For each limit, name the state and the expected complexity: (a) `n ≤ 18` tasks, assign each to one of `n` workers; (b) `n ≤ 10⁵` houses, `k ≤ 10⁵` colours, `n · k ≤ 10⁵`, adjacent colours differ; (c) `n ≤ 100` items with weights summing to at most `10⁴`, choose a subset of maximum value under capacity `W`.

**Step 1.** (a) `n ≤ 18` signals `2ⁿ`: the state is the set of workers already used (which also tells how many tasks are assigned). `2¹⁸ × 18 ≈ 4.7 × 10⁶` transitions. ([Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md).)

**Step 2.** (b) `n · k ≤ 10⁵` means the `n k` states (house, colour) fit, but `O(k)` per transition could be `10¹⁰` when `k` is large: use the smallest + second-smallest trick for `O(n k)`.

**Step 3.** (c) Weights summing to `10⁴` signal a value dimension: (item index, capacity left), `100 × 10⁴ = 10⁶` states, 2 choices each. ([Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md).)

**Step 4.** In each case the limit on the *unusual* parameter (18, the product `n k`, the weight sum) pointed at the dimension to add, and states × transition confirmed it fits the measured budget.

**Takeaway:** Constraints are a hint about the intended state: a tiny n means subsets, a bounded sum means a value dimension, a bounded product means the transition must be cheap.

## Mistakes and edge cases

### A state that leaves out a fact the future needs

The code runs and passes the examples, then fails on inputs where the omitted fact matters: paint house without the last colour returns 11 on `[[1, 2], [1, 10]]` instead of 3. Apply the future test before coding, and a brute-force comparison after.

### "Ending at i" without the final maximum

With `f(i)` = best structure ending at `i`, the answer is `max f(i)`, not `f(n − 1)`. `[1, 2, 3, 0]` has `f(3) = 1` but the answer is 3.

### "More information in the state is always safer"

Extra facts never make the answer wrong, but each one multiplies the state count. Storing the whole decision sequence gives `kⁿ` states and no reuse: correct and exponential. Keep only what passes the minimality check.

### Counting with overlapping cases

For counting, the cases of the transition must be disjoint and exhaustive. Splitting by "the last decision" guarantees both; splitting by a property that two cases can share counts some solutions twice.

### Empty inputs and one-element inputs

An "ending at" DP over an empty array has no states, and `max([])` raises. A row DP with one house never enters the loop and must still return the minimum of row 0. Decide the base case for the smallest legal input first.

### Coding the recurrence before saying the state in words

Interviewers ask "what does `dp[i][j]` mean?". Say it as a sentence ("the cheapest way to paint houses 0 to `i` with house `i` in colour `j`") before writing any loop. If you cannot say it, the transition and base case will be guesses.

## Summary

- **A state is a summary of a partial solution** that fixes which completions are allowed and what they cost. Method: decisions in order → what the remaining decisions need → future test → drop what never matters.
- **Future test:** two partial solutions with the same state must have the same best completion. A **distinguishing pair** proves a state too small and names the missing fact.
- **Two prefix shapes:** "ending at i" for contiguous structures (answer = max over `i`); "up to i" for take/skip selections (answer = `f(n)`). `up(i) = max(up(i − 1), end(i))`.
- **Too small → wrong:** paint house without the last colour returns 11 on `[[1, 2], [1, 10]]` (optimum 3). Add the part of the last decision that constrains the next: last choice, direction, run length, mode, budget left, time, used set.
- **Too big → exponential:** the full decision history is correct but shares nothing. Aim for the smallest state that passes the test (symmetry and dominance shrink it further, with proof).
- **Cost = states × transition.** Two levers: fewer states, or cheaper transitions with the same states (two minima: Paint House II `O(n k²) → O(n k)`, 0.643 s → 0.0097 s at `n = k = 200`).
- **Constraints point to the state:** `n ≤ 20` subsets, `n ≤ 500` intervals, `n ≤ 5000` pairs, `n ≤ 10⁵` one index, bounded sums a value dimension. CPython ≈ 4.3 million simple updates per second (measured).
- **Transitions:** split by the last decision (disjoint and exhaustive for counting). Pull and push give the same values in topological order. **Validate** with an exhaustive search on tiny random inputs (the too-small paint state fails on trial 11).

### Templates

#### State design checklist

```text
DECISIONS   a solution = decisions d0, d1, ... in a fixed order
STATE       after i decisions, what do the remaining ones need?  -> (i, facts...)
FUTURE TEST same state => same allowed completions at the same costs
            find two partial solutions with equal state but different best futures?
            -> add what differs between them
MINIMAL     drop every fact that never changes the future
SHAPE       contiguous -> "ending at i", answer = max over i
            take/skip  -> "up to i", answer = f(n)
TRANSITION  split by the last decision (disjoint + exhaustive when counting)
COST        (#states) x (transition cost); compare with the constraints
VALIDATE    compare with an exhaustive search on tiny random inputs
```

#### An extra dimension for the last choice, rolled to one row

```python
def solve(costs):
    prev = costs[0][:]                     # f(0, c)
    k = len(prev)
    for row in costs[1:]:
        prev = [row[c] + min(prev[d] for d in range(k) if d != c) for c in range(k)]
    return min(prev)                       # best over the last choice

print(solve([[1, 2], [1, 10]]))
# 3
```

#### "Up to i" with take/skip and a jump back

```python
from bisect import bisect_right

def solve(items):                          # items: (end, start, value)
    items.sort()
    ends = [e for e, _, _ in items]
    f = [0] * (len(items) + 1)
    for i, (e, s, v) in enumerate(items, start=1):
        f[i] = max(f[i - 1], v + f[bisect_right(ends, s, 0, i - 1)])
    return f[-1]

print(solve([(3, 1, 50), (4, 2, 10), (5, 3, 40), (6, 3, 70)]))
# 120
```

## Practice problems

### Binary strings with no two adjacent 1s

- Level: beginner
- Patterns: 1D DP, State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-states/#pr-dp-states-no-consecutive-ones

Return the number of binary strings of length `n` that contain no two adjacent `1` characters.

#### Examples

```text
n = 3
=> 5

n = 1
=> 2
```

- 000, 001, 010, 100, 101.

#### Constraints

- `1 ≤ n ≤ 90` (the answer fits easily in a Python int)

#### Hints

1. Decisions: the characters from left to right. After choosing `i` characters, what does the next character need to know?
2. Only the last character: a `1` may follow only a `0`. State `(i, last)`.
3. `z(i)` = strings of length `i` ending in 0, `o(i)` = ending in 1. `z(i) = z(i − 1) + o(i − 1)`, `o(i) = z(i − 1)`, `z(1) = o(1) = 1`.

#### Brute force

Generate all `2ⁿ` strings and count those without "11".

```python
import itertools

def count_strings(n):
    return sum('11' not in ''.join(bits) for bits in itertools.product('01', repeat=n))
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

State (length, last character); roll two counters.

```python
def count_strings(n):
    zero, one = 1, 1                     # length 1: "0" and "1"
    for _ in range(n - 1):
        zero, one = zero + one, zero     # a 1 may only follow a 0
    return zero + one
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Future test.** Whether a string can be extended by `1` depends only on its last character, and nothing else about it affects which extensions are valid. So strings with the same length and last character have the same completions: `(i, last)` is a valid state, and `i` alone is not (it cannot tell whether a `1` may follow).

**Counting.** Every valid string of length `i` ending in 0 is a valid string of length `i − 1` (ending in either) plus `0`; every one ending in 1 is a valid string ending in 0 plus `1`. The cases are disjoint (by last character) and exhaustive, so the sums count each string once. The simultaneous assignment `zero, one = zero + one, zero` uses the old `zero` on both sides, which is what the recurrence requires. The totals are Fibonacci numbers (`F(n + 2)`); fuzzed against the brute force for `n ≤ 16`.

### Paint house (three colours)

- Level: easy
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-states/#pr-dp-states-paint-house

`costs[i]` lists the cost of painting house `i` red, blue and green. Paint every house so that no two adjacent houses share a colour, at minimum total cost.

#### Examples

```text
costs = [[17, 2, 17], [16, 16, 5], [14, 3, 19]]
=> 10

costs = [[7, 6, 2]]
=> 2
```

- Blue, green, blue: 2 + 5 + 3.

#### Constraints

- `1 ≤ n ≤ 100`
- `costs[i].length == 3`
- `1 ≤ costs[i][j] ≤ 20`

#### Hints

1. What does house `i + 1` need to know about how houses `0 … i` were painted?
2. Only the colour of house `i`. State `(i, c)`.
3. `f(i, c) = costs[i][c] + min` over `d ≠ c` of `f(i − 1, d)`; keep one row.

#### Brute force

Try all `3ⁿ` colour sequences, keep the valid ones.

```python
import itertools

def min_cost(costs):
    best = float('inf')
    for colours in itertools.product(range(3), repeat=len(costs)):
        if all(colours[i] != colours[i + 1] for i in range(len(costs) - 1)):
            best = min(best, sum(costs[i][c] for i, c in enumerate(colours)))
    return best
```

Time: `O(3ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

State (house, colour), one rolling row of three values.

```python
def min_cost(costs):
    r, b, g = costs[0]
    for cr, cb, cg in costs[1:]:
        r, b, g = cr + min(b, g), cb + min(r, g), cg + min(r, b)
    return min(r, b, g)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

House `i + 1` is constrained only by the colour of house `i`, so `(i, c)` passes the future test; `i` alone does not (`[[1, 2], [1, 10]]`: 11 vs 3). The transition considers every legal colour of the previous house (decomposition) and each candidate is a legal colouring (achievability), so induction on `i` gives `f(i, c)` exactly. The tuple assignment computes all three new values from the old ones. Fuzzed against the brute force on 2,000 random inputs with `n ≤ 6`.

### Longest turbulent subarray

- Level: medium
- Patterns: 1D DP, State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-states/#pr-dp-states-turbulent

A subarray is **turbulent** if the comparison sign flips between every pair of adjacent elements: `a[i] > a[i + 1] < a[i + 2] > …` or `a[i] < a[i + 1] > a[i + 2] < …`. Return the length of the longest turbulent subarray. A single element is turbulent; two equal neighbours never are.

#### Examples

```text
a = [9, 4, 2, 10, 7, 8, 8, 1, 9]
=> 5

a = [4, 8, 12, 16]
=> 2

a = [100]
=> 1
```

- [4, 2, 10, 7, 8]: 4 > 2 < 10 > 7 < 8.

#### Constraints

- `1 ≤ n ≤ 4 × 10⁴`
- `0 ≤ a[i] ≤ 10⁹`

#### Hints

1. Contiguous: the state should be "ending at i". Is the length of the best turbulent subarray ending at `i` enough to extend it?
2. No: extending by `a[i + 1]` needs the *direction* of the last comparison. Add it: up(i) ends with `a[i − 1] < a[i]`, down(i) with `a[i − 1] > a[i]`.
3. up(i) = down(i − 1) + 1 if `a[i − 1] < a[i]`, else 1; down(i) = up(i − 1) + 1 if `a[i − 1] > a[i]`, else 1.

#### Brute force

Check every subarray directly.

```python
def max_turbulence(a):
    n, best = len(a), 1
    for i in range(n):
        for j in range(i + 1, n):
            ok = all((a[t] - a[t + 1]) * (a[t + 1] - a[t + 2]) < 0 for t in range(i, j - 1))
            if ok and a[i] != a[i + 1]:
                best = max(best, j - i + 1)
    return best
```

Time: `O(n³)`. Space: `O(1)`.

#### Optimized solution

Two "ending at i" states by the direction of the last step.

```python
def max_turbulence(a):
    up = down = best = 1
    for i in range(1, len(a)):
        if a[i - 1] < a[i]:
            up, down = down + 1, 1
        elif a[i - 1] > a[i]:
            up, down = 1, up + 1
        else:
            up = down = 1
        best = max(best, up, down)
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**State.** A turbulent subarray ending at `i` can be extended by `a[i + 1]` only if the new comparison has the opposite sign to the last one, so the future needs (end index, direction of the last step). up(i) is the longest ending at `i` with `a[i − 1] < a[i]`; down(i) the same with `>`; a subarray of length 1 has no direction and counts as 1 in both.

**Transition.** If `a[i − 1] < a[i]`, a turbulent subarray ending at `i` with an up step is either `[a[i − 1], a[i]]` or a turbulent subarray ending at `i − 1` with a down step, extended: up(i) = down(i − 1) + 1 (down(i − 1) ≥ 1 covers the length-2 case). No subarray of length ≥ 2 ending at `i` goes down, so down(i) = 1. Symmetric for `>`; equal neighbours reset both. Every turbulent subarray ends somewhere, so the maximum over `i` is the answer. Fuzzed against the `O(n³)` check on 3,000 random arrays.

### Maximum profit in job scheduling

- Level: hard
- Patterns: 1D DP, Binary search, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-states/#pr-dp-states-job-scheduling

Job `i` runs from `start[i]` to `end[i]` and earns `profit[i]`. Choose jobs with no overlapping time ranges (a job that ends at time `t` is compatible with one that starts at `t`) to maximise the total profit.

#### Examples

```text
start = [1, 2, 3, 3], end = [3, 4, 5, 6], profit = [50, 10, 40, 70]
=> 120

start = [1, 2, 3, 4, 6], end = [3, 5, 10, 6, 9], profit = [20, 20, 100, 70, 60]
=> 150

start = [1, 1, 1], end = [2, 3, 4], profit = [5, 6, 4]
=> 6
```

- Jobs (1, 3) and (3, 6).
- Jobs (1, 3), (4, 6), (6, 9).

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `1 ≤ start[i] < end[i] ≤ 10⁹`
- `1 ≤ profit[i] ≤ 10⁴`

#### Hints

1. Greedy by earliest end time maximises the *number* of jobs ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)), not the profit. Try a heavy job that overlaps two light ones.
2. Sort by end time. State `f(i)` = best profit using only the first `i` jobs in that order ("up to i"). The last job is taken or skipped.
3. If job `i − 1` is taken, the other jobs must end by its start: they are the first `p` jobs, where `p` = `bisect_right(ends, start)`. `f(i) = max(f(i − 1), profit + f(p))`.

#### Brute force

Try every subset of jobs; keep those with no overlap.

```python
def job_scheduling(start, end, profit):
    n, best = len(start), 0
    for mask in range(1 << n):
        chosen = sorted((start[i], end[i]) for i in range(n) if mask >> i & 1)
        if all(chosen[t][1] <= chosen[t + 1][0] for t in range(len(chosen) - 1)):
            best = max(best, sum(profit[i] for i in range(n) if mask >> i & 1))
    return best
```

Time: `O(2ⁿ · n log n)`. Space: `O(n)`.

#### Optimized solution

Sort by end; "up to i" state with a binary search for the take branch.

```python
from bisect import bisect_right

def job_scheduling(start, end, profit):
    jobs = sorted(zip(end, start, profit))
    ends = [e for e, _, _ in jobs]
    f = [0] * (len(jobs) + 1)            # f[i] = best using the first i jobs
    for i, (e, s, p) in enumerate(jobs, start=1):
        compatible = bisect_right(ends, s, 0, i - 1)   # jobs ending at or before s
        f[i] = max(f[i - 1], p + f[compatible])
    return f[-1]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

**State.** Sort jobs by end time. In any optimal set restricted to the first `i` jobs, job `i − 1` (the one ending last) is either absent, leaving a best set of the first `i − 1` jobs, or present, in which case every other chosen job `j` ends at or before its start `s`: `j` comes earlier in the sorted order, so `eⱼ ≤ e`, and if `eⱼ > s` then `sⱼ < eⱼ ≤ e` and `eⱼ > s` make the two ranges overlap. So the others come from the jobs with end `≤ s`, which form a prefix of the sorted order: the first `p` jobs. Any compatible set of those plus job `i − 1` is valid. Hence `f(i) = max(f(i − 1), profit + f(p))`.

**Why not greedy.** Earliest end first is optimal for counting jobs but not for profit: start = [1, 2], end = [3, 4], profit = [1, 100]: greedy takes the first job (1) and then cannot take the second; the optimum is 100. **Cost:** sorting `O(n log n)`, then `n` states with one `O(log n)` binary search each. The `hi = i − 1` bound is a safety net: since `s < e`, no job ending at time `≥ e` is counted anyway. Fuzzed against the subset brute force on 2,000 random inputs with `n ≤ 8`.

### Paint house II: k colours in O(n k)

- Level: interview
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-states/#pr-dp-states-paint-house-k

Same as paint house, but with `k` colours: `costs[i][c]` for `0 ≤ c < k`. Return the minimum total cost so that adjacent houses differ. The interviewer's follow-up: can you do it in `O(n k)` time?

#### Examples

```text
costs = [[1, 5, 3], [2, 9, 4]]
=> 5

costs = [[1, 3], [2, 4]]
=> 5
```

- Colour 0 then colour 2 (1 + 4), or colour 2 then colour 0 (3 + 2).

#### Constraints

- `1 ≤ n ≤ 100`
- `2 ≤ k ≤ 20` (follow-up: much larger `k`)
- `1 ≤ costs[i][c] ≤ 20`

#### Hints

1. The state is still (house, colour): `n k` states. The direct transition is a minimum over `k − 1` values.
2. For a fixed previous row, "min over `d ≠ c`" takes only two possible values. Which?
3. Compute the smallest value `m₁` (at colour `c₁`) and the second smallest `m₂` of the previous row. Then the transition is `m₂` when `c = c₁`, else `m₁`.

#### Brute force

The direct `O(n k²)` DP (itself validated against exhaustive search).

```python
def min_cost_k(costs):
    prev = costs[0][:]
    k = len(prev)
    for row in costs[1:]:
        prev = [row[c] + min(prev[d] for d in range(k) if d != c) for c in range(k)]
    return min(prev)
```

Time: `O(n k²)`. Space: `O(k)`.

#### Optimized solution

Same states; each transition reads the smallest or second-smallest of the previous row.

```python
def min_cost_k(costs):
    prev = costs[0][:]
    k = len(prev)
    for row in costs[1:]:
        c1 = min(range(k), key=prev.__getitem__)          # colour of the smallest
        m1 = prev[c1]
        m2 = min(prev[d] for d in range(k) if d != c1)    # second smallest
        prev = [row[c] + (m2 if c == c1 else m1) for c in range(k)]
    return min(prev)
```

Time: `O(n k)`. Space: `O(k)`.

#### Why it works

**The transition has two possible values.** For colour `c`, the minimum of the previous row over `d ≠ c` is the overall minimum `m₁` if its colour `c₁ ≠ c`. If `c = c₁`, the minimum over the rest is the second smallest value `m₂` (which equals `m₁` when the minimum is tied, since then another colour also achieves it). So each of the `k` new values is `O(1)` after two `O(k)` passes. The states are unchanged; only the transition is cheaper.

**Measured** at `n = k = 200`: 0.643 s direct, 0.0097 s with the two minima, same answer (228). Fuzzed against the exhaustive search and the direct DP on 2,000 random inputs with ties (values 1 … 5). With `k = 1` and `n ≥ 2` no valid colouring exists; the constraints exclude it.

Next chapter: [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md)
