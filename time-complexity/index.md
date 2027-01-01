---
title: "Time Complexity: Counting Work"
description: "Learn to find the time complexity of any code: counting steps, reading loops, and spotting costs hidden in a single line. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/time-complexity/
chapter: 6
part: "Foundations"
label: Essential
prerequisites: ["how-programs-run","math-foundations"]
updated: 2027-01-01
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Time Complexity: Counting Work

Counting steps and seeing how they grow with input size.

Chapter 6 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain why algorithms are compared by **counting steps** as a function of input size `n`, not by timing them with a stopwatch.
- Say what the **input size** is for a given problem: the length of a list, the number of digits of a number, or several sizes at once (`n` and `m`).
- Count the steps of straight-line code, loops, nested loops and function calls with four rules: sequences add, loops sum, branches take the worse side, calls cost their body.
- Reduce an exact count such as `3n² + 5n + 2` to its **order of growth** (`n²`), and justify dropping constants and smaller terms with the doubling test.
- Recognize the common loop shapes and their counts: linear, all pairs, distinct pairs, halving, square root, shrinking ranges, and nested loops that are secretly linear.
- Spot the **hidden costs** of single Python lines (`in` on a list, slicing, `insert(0, x)`, string `+`) that turn `O(n)` code into `O(n²)`.
- Use the input constraints to predict which growth rates are fast enough, and check a prediction with a doubling experiment.
- Measure the size of a numeric input in digits, and see why trial division is slow for large numbers. [Advanced]

**Builds on:**

- [How Programs Run: The Machine Model](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md): The **RAM model**: simple operations (arithmetic, comparison, assignment, one memory access) cost one step each, and a loop costs the sum of its iterations. Also the fact that a single Python line can hide a loop (slices, `in`, `+` on lists).
- [Math You Need: Logs, Sums and Growth](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md): The arithmetic series `1 + 2 + … + n = n(n + 1)/2`, the geometric series (halving sums stay below twice the first term), `log₂ n` as a halving count, and the growth ladder `1 < log n < √n < n < n log n < n² < 2ⁿ`.

## Introduction

Two friends each write a program to find duplicates in a list. One runs it on her laptop: 0.2 seconds. The other runs his on an old netbook: 0.9 seconds. Whose algorithm is faster? You cannot tell. The machines differ, the inputs might differ, and a background download might have slowed one of them down. A stopwatch measures the algorithm, the language, the computer and the moment all at once.

A recipe gives a better model. "Crack each egg into the bowl" takes twice as long for 12 eggs as for 6, whoever is cooking. "Compare every egg with every other egg" takes about *four* times as long for 12 eggs as for 6, even in the fastest kitchen in the world. The *shape* of the instructions decides how the work grows, and that shape is a property of the recipe, not the cook.

This chapter turns that idea into a method. You will count the steps an algorithm takes as a formula in the input size `n`, keep only the part of the formula that matters when `n` is large, and read off the result directly from the shape of the code. That single skill is what interviewers mean by "what is the time complexity?", and it is the tool you will use in every chapter from here on.

**Predict:** A function compares every element of a list with every other element. On a list of 1,000 items it takes 2 seconds. Roughly how many seconds will it take on 2,000 items?

**Answer:** 8. **About 8 seconds.** Every-pair work grows with `n²`. Doubling `n` multiplies `n²` by `2² = 4`, so 2 seconds becomes about 8. A single pass over the list would only double (4 seconds). Recognizing this from the code alone is what this chapter teaches.

To watch this happen on your own machine, run both kinds of program on [the page with two correct programs](https://sanoy24.github.io/dsa-academy-site/both-correct/). One of them needs hours.

## What we measure, and in terms of what

We want a measure of an algorithm's speed that does not depend on the computer, the language or the moment. The standard choice is the **number of basic steps** the algorithm performs, counted in the RAM model from [Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md): each arithmetic operation, comparison, assignment, or single memory access costs one step.

The count depends on the input. Summing 10 numbers takes fewer steps than summing a million. So the answer is not a number but a **function** of the input size, written `T(n)`: "the number of steps on an input of size `n`". *Time complexity* is the study of how `T(n)` grows as `n` grows.

### What counts as "input size"?

The **input size** is a measure of how big the input is, chosen so that it captures what the work depends on. For most problems the choice is obvious, but it must always be stated:

Input size is a modelling choice. When the work depends on two quantities, keep both.

| Input | Usual size measure | Notation |
| --- | --- | --- |
| a list or string | its length | `n` |
| two lists | both lengths, kept separate | `n` and `m` |
| a grid | rows and columns | `r` and `c` (or `n × m`) |
| a list of words | number of words *and* total characters | `n` and `L` |
| a graph | vertices and edges | `V` and `E` |
| a single integer `N` | its number of digits (or bits), not its value | `d ≈ log₁₀ N` |

The last row surprises people and is revisited in the advanced section below: for a number, the input is its *digits*, so an algorithm that loops up to `N` itself does an amount of work that is exponential in the input size.

> **Why not just time it?**
>
> Timing is useful, and the end of this chapter shows how to do it properly. But a timing answers "how long did this run take here", while a step count answers "how does the work grow", which is the question that decides whether a program survives a 1,000× larger input. The two complement each other: theory predicts the growth, measurement checks it and reveals the constant factors theory hides.

## Counting steps: four rules

You do not need to count every machine instruction. Four rules cover all the code in this course:

1. **Sequence: add.** Statements one after another cost the sum of their costs.
2. **Loop: sum over the iterations.** A loop costs the sum of the costs of its iterations, plus the cost of the loop tests. If every iteration costs the same, that is (number of iterations) × (cost of one iteration).
3. **Branch: take the worse side.** An `if`/`else` costs the test plus the branch that runs. When we do not know which runs, we take the more expensive one (an upper estimate; [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) makes "worst case" precise).
4. **Call: cost of the body.** Calling a function costs what its body costs on those arguments, plus a constant for the call itself. This includes built-ins: `sum(a)` is a loop over `a`, even though you cannot see it.

Here is a complete count for summing a list of length `n`, one step per simple operation:

```python
def total(a):
    s = 0              # 1 step
    for x in a:        # n + 1 steps: n times "get the next x", once "no more items"
        s += x         # n steps (once per iteration)
    return s           # 1 step
```

```text
T(n)  =  1 + (n + 1) + n + 1  =  2n + 3
```

The exact count, under one reasonable convention.

Is `2n + 3` "the" answer? Not really. If we decided `s += x` costs two steps (an addition and an assignment), we would get `3n + 3`. If we counted the call itself, `2n + 4`. The exact constants depend on conventions that nobody agrees on, and on the machine anyway. What every convention agrees on is the **shape**: a constant amount of work per element, plus a constant amount of setup. Double `n` and the work roughly doubles. That shape is what we keep.

A common shortcut is to count only one **key operation**, such as the comparisons in a search or the loop-body executions. As long as every other step happens at most a constant number of times per key operation, the growth is the same.

## From exact counts to growth rates

Suppose one algorithm takes `T(n) = 2n + 3` steps and another takes `Q(n) = 3n² + 5n + 2`. Watch what happens to each when `n` doubles:

The doubling test. As `n` grows, the ratio for `T` approaches 2 and the ratio for `Q` approaches 4.

| `n` | `T(n) = 2n + 3` | ratio to previous | `Q(n) = 3n² + 5n + 2` | ratio to previous |
| --- | --- | --- | --- | --- |
| 10 | 23 | — | 352 | — |
| 20 | 43 | 1.87 | 1,302 | 3.70 |
| 1,000 | 2,003 | — | 3,005,002 | — |
| 2,000 | 4,003 | 1.9985 | 12,010,002 | 3.9967 |

Two things are visible. First, for large `n` the **largest term dominates**: at `n = 1000`, the `3n²` part of `Q` is 3,000,000 out of 3,005,002, more than 99.8% of the total. The `5n + 2` is noise. Second, the **constant factor** in front of the largest term does not change the ratio: `3n²` and `n²` both quadruple when `n` doubles. So for describing growth, we drop:

- **lower-order terms**, because their share of the total shrinks towards zero as `n` grows;
- **constant factors**, because they depend on the machine and the counting convention, and do not change how the work grows.

What is left is the **order of growth**: `T` is *linear*, order `n`; `Q` is *quadratic*, order `n²`. In this chapter we write this with the familiar shorthand `O(n)` and `O(n²)`, read "order `n`" and "order `n²`", and use it to mean exactly this: *the count, with constant factors and smaller terms dropped*.

> **A promise about notation**
>
> Big-O has a precise mathematical definition, and it is subtly different from "drop the constants": strictly, `O` is an *upper bound*, so `n` is also `O(n²)`. [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) gives the definitions of `O`, `Ω` and `Θ` and proves the rules used here. Until then, read `O(f)` as "grows like `f`".

Why is order of growth the right thing to compare? Because for large enough inputs, it decides everything. An algorithm doing `100n` steps beats one doing `n²` steps as soon as `n > 100`, whatever the machines. Constant factors can be won back with a faster computer; a worse growth rate cannot, because the gap itself grows with `n`.

**Predict:** An algorithm does `T(n) = 5n³ + 1000n²` steps. As `n` doubles from one million to two million, by roughly what factor does `T` grow?

**Answer:** 8. **About 8.** For `n` in the millions, `5n³` is thousands of times larger than `1000n²` (their ratio is `5n/1000 = n/200`), so `T` behaves like `5n³`, and doubling `n` multiplies `n³` by `2³ = 8`.

## Reading growth from the shape of loops

Almost all time complexity comes from loops (and, later, recursion). With constant-cost loop bodies, the question is always the same: **how many times does the innermost body run?** The answer depends only on how the loop variables move. Here are the shapes you will meet constantly, each with its count.

### 1. One pass: linear

```python
for i in range(n):
    work()                # runs n times
```

Count: exactly `n`. Order `O(n)`. Any loop whose variable moves by a constant amount through a range of length proportional to `n` (`range(0, n, 2)` runs `⌈n/2⌉` times) is linear.

### 2. Independent nested loops: multiply

```python
for i in range(n):
    for j in range(m):
        work()            # runs n × m times
```

The inner loop runs `m` times for *each* of the `n` outer iterations, so the body runs `n · m` times: `O(nm)`. With `m = n` that is `O(n²)`: every ordered pair `(i, j)`.

### 3. Dependent nested loops: sum the inner counts

```python
for i in range(n):
    for j in range(i + 1, n):
        work()            # every pair i < j
```

Now the inner count depends on `i`: it is `n − 1 − i`. So the total is the sum of the inner counts:

```text
(n − 1) + (n − 2) + … + 1 + 0  =  n(n − 1)/2
```

The arithmetic series from Chapter 4, summed backwards.

That is about `n²/2`: half of the independent version, but the same order, `O(n²)`. Halving does not change growth: doubling `n` still multiplies the work by about 4. This is the "compare every pair" loop, and its count `n(n − 1)/2` is the number of pairs you met in [Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md).

### 4. Halving or doubling: logarithmic

```python
while n > 1:
    n //= 2               # runs floor(log2 n) times

i = 1
while i < n:
    i *= 2                # runs ceil(log2 n) times
```

Each iteration halves (or doubles) the variable, so the number of iterations is the number of halvings from `n` down to 1: `⌊log₂ n⌋`, or `⌈log₂ n⌉` doublings to reach `n`. For `n = 1000` that is 9 and 10. Order `O(log n)`, and the base does not matter for growth because `log₂ n` and `log₁₀ n` differ only by a constant factor ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)). This is the shape of binary search.

### 5. Square-root loops

```python
i = 1
while i * i <= n:
    i += 1                # runs floor(sqrt(n)) times
```

The loop continues while `i² ≤ n`, that is while `i ≤ √n`, and `i` goes up by one each time, so it runs `⌊√n⌋` times: `O(√n)`. For `n = 10⁶` it is 1,000 iterations. Checking divisors only up to `√n` is the classic use.

### 6. Linear work inside a logarithmic loop: n log n

```python
for i in range(n):
    j = n
    while j > 1:
        j //= 2           # floor(log2 n) times for each i
```

The inner loop is the halving loop, independent of `i`, so the total is `n · ⌊log₂ n⌋`: `O(n log n)`. This is the growth rate of good sorting algorithms, and it is only slightly worse than linear: for `n = 10⁶`, `log₂ n ≈ 20`.

### 7. Shrinking ranges: add, do not multiply

```python
while n >= 1:
    for _ in range(n):
        work()            # n, then n/2, then n/4, ...
    n //= 2
```

A quick look says "a log loop around a linear loop, so `n log n`". That is wrong, because the inner loop does not always run `n` times: it runs over a range that halves each time. Adding the actual counts gives a geometric series:

```text
n + n/2 + n/4 + … + 1  <  2n
```

Each term is half the previous one, so the sum stays below twice the first term (Chapter 4).

So the total is `O(n)`. The lesson generalizes: **multiply only when every inner run has the same length.** When the inner length changes, add up the real lengths.

### 8. Sequential loops: add

```python
for x in a:               # n iterations
    work()
for y in b:               # m iterations
    work()
```

One loop after another costs `n + m`, not `n · m`: `O(n + m)`. If both lists have length `n`, that is `2n`, still `O(n)`. When a function does a linear pass and then a quadratic pass, the total is `O(n + n²) = O(n²)`: the most expensive phase decides.

### 9. A nested loop that is secretly linear

The most important exception to "two nested loops means `n²`". Consider finding the length of the longest block of equal neighbours:

```python
i = 0
while i < n:
    j = i
    while j < n and a[j] == a[i]:
        j += 1            # j only ever moves forward
    best = max(best, j - i)
    i = j                 # the outer loop jumps to where j stopped
```

Asking "how many times does the inner loop run per outer iteration?" gives a different answer each time. Ask a better question instead: **how many times can `j += 1` run in total?** `j` starts at 0, only increases, and never exceeds `n`. And `i` jumps to `j`, so the next inner loop continues where the last one stopped. So `j += 1` runs at most `n` times across the *whole* execution, and the total work is `O(n)`. Worked example 4 checks this step by step.

> **Count the total, not the per-iteration maximum**
>
> When an inner loop advances a variable that is never reset, bound the **total** number of advances over the whole run. This is the argument behind two pointers and sliding windows, which look quadratic but are linear. It is a first taste of [amortized analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md).

### The harmonic loop

```python
for i in range(1, n + 1):
    for j in range(i, n + 1, i):
        work()            # floor(n / i) times: the multiples of i up to n
```

The inner loop visits the multiples of `i`, so it runs `⌊n/i⌋` times. The total is `⌊n/1⌋ + ⌊n/2⌋ + … + ⌊n/n⌋ ≤ n(1 + 1/2 + … + 1/n) = n Hₙ`, and the harmonic number `Hₙ` is about `ln n` ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)). So the total is `O(n log n)`, not `O(n²)`. The Sieve of Eratosthenes has this shape.

## Hidden costs: one line is not one step

The four rules work only if you charge each line its true cost. Many single Python lines are loops written in C, and their cost grows with their arguments. The rule from [Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md): **a line costs what it causes.** The ones that catch people most often:

A first price list. Chapter 9 gives the complete one.

| Line (`a` is a list of length `n`, `s` a string) | Cost | Why |
| --- | --- | --- |
| `len(a)`, `a[i]`, `a[i] = x`, `a.append(x)`, `a.pop()` | `O(1)` | the length is stored; indexing is address arithmetic; appending is amortized constant ([Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md)) |
| `x in a`, `a.index(x)`, `a.count(x)`, `a.remove(x)` | `O(n)` | a scan from the front, element by element |
| `a.insert(0, x)`, `a.pop(0)` | `O(n)` | every later element shifts one slot |
| `a[i:j]`, `a[:]`, `list(a)`, `a.copy()` | `O(j − i)` or `O(n)` | a new list is built by copying references |
| `a + b` | `O(n + m)` | a new list holding both |
| `sum(a)`, `max(a)`, `min(a)` | `O(n)` | a loop over every element |
| `sorted(a)`, `a.sort()` | `O(n log n)` | comparison sorting ([Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md)) |
| `s + t`, `s[i:j]`, `s.replace(…)` | `O(len(s) + len(t))`, `O(j − i)`, `O(len(s))` | strings are immutable, so every change builds a new string |
| `x in some_set`, `d[key]` | `O(1)` on average | hashing ([Python's Built-ins](https://sanoy24.github.io/dsa-academy-site/python-toolkit/index.md) and [Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md)) |

> **One loop, quadratic time**
>
> ```python
> def unique_slow(a):
>     out = []
>     for x in a:            # n iterations
>         if x not in out:   # scans out: up to n steps
>             out.append(x)
>     return out
> ```
>
> There is only one `for`, but the `in` hides a second loop. When all `n` elements are distinct, `out` has `k` elements during the `(k + 1)`-th iteration, so the scans cost `0 + 1 + … + (n − 1) = n(n − 1)/2`: `O(n²)`. Replacing the list `out` with a `set` for the membership test makes each check `O(1)` on average and the function `O(n)` (see *The code*).

The same trap appears with slices inside loops (`for i in range(n): process(a[i:])` copies `n + (n − 1) + … + 1` elements, `O(n²)`), with `pop(0)` used as a queue, and with string building (`result = result + piece` in a loop can copy the growing string every time). The fixes are always the same: an index instead of a slice, a `deque` instead of `pop(0)`, a list of pieces and one `"".join(pieces)` at the end.

CPython sometimes optimizes `s += t` on a string to avoid the copy, when no other name refers to `s`. That is an implementation detail, not a guarantee; `"".join` is reliably linear.

## The same n, different amounts of work

Not every input of size `n` takes the same number of steps. A loop with an early exit stops as soon as it has its answer:

```python
def index_of(a, target):
    for i in range(len(a)):
        if a[i] == target:
            return i       # stops early
    return -1
```

If the target is first, this does one comparison. If it is last or absent, it does `n`. So "the number of steps on an input of size `n`" is not one number. There are three standard ways to turn it into one function of `n`: the **worst case** (the maximum over all inputs of size `n`), the **best case** (the minimum) and the **average case** (the mean, under some assumption about which inputs are likely).

Unless stated otherwise, **complexity means the worst case**. It is a guarantee: no input of size `n` is slower. In this chapter, when a loop might exit early, count it as if it does not. [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) defines the three cases precisely and shows why "worst case" and "Big-O" are two different ideas that are often confused.

## Theory meets the clock: constraints and experiments

Order of growth is useful because it lets you predict, before writing any code, whether an approach is fast enough. A useful figure for planning: plain Python executes roughly `10⁷` simple steps per second (compiled languages such as C++ or Go manage 10 to 100 times more). Plug the largest allowed `n` into the growth rate and compare:

Read constraints as hints. `n ≤ 10⁵` almost always means "something better than `O(n²)` exists".

| Largest `n` | Growth that fits in about a second (Python) | Typical approach |
| --- | --- | --- |
| about 10 | `O(n!)` | try every ordering |
| about 20 | `O(2ⁿ)` or `O(n · 2ⁿ)` | try every subset |
| about 200 | `O(n³)` | three nested loops |
| about 3,000 | `O(n²)` | every pair |
| about `10⁶` | `O(n log n)` | sort, then a linear pass; binary search per element |
| about `10⁷` | `O(n)` | one pass, with hashing or two pointers |
| `10⁹` and beyond | `O(log n)` or `O(1)` | binary search on the answer, or a formula |

To check a prediction, use a **doubling experiment**: time the code on an input of size `n`, then on `2n`, and look at the ratio. About 2 means linear, about 4 quadratic, about 8 cubic, and a little over 2 means `n log n`. Ratios are much more reliable than raw times, because the machine-dependent constant cancels out. *The code* below runs one.

### What theory leaves out

- **Constant factors.** A built-in such as `sum(a)` or `sorted(a)` loops in C and can be 10 to 50 times faster than the same loop written in Python. Same growth, very different constant.
- **Small inputs.** For small `n` the lower-order terms and constants dominate. A simple `O(n²)` algorithm often beats a clever `O(n log n)` one below a few dozen elements, which is why Python's own sort switches to a simple method for short runs.
- **Memory effects.** Reading memory in order is much faster than jumping around (caches, [Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md)). This changes the constant, never the growth.
- **Measurement noise.** Other programs, warm-up and garbage collection all disturb timings. Repeat each measurement and keep the best time.

So the practical workflow is: predict from the growth rate, choose the algorithm whose growth fits the constraints, and only then let measurements choose between algorithms with the *same* growth.

## When the input is a number

*Advanced/Optional*

Consider testing whether `N` is prime by trying divisors up to `√N`:

```python
def is_prime(N):
    if N < 2:
        return False
    d = 2
    while d * d <= N:      # about sqrt(N) iterations
        if N % d == 0:
            return False
        d += 1
    return True
```

This runs about `√N` iterations in the worst case (when `N` is prime). Is that fast? It depends on what you call the input size. The input is a number written with `d` digits, and `N ≈ 10ᵈ`, so `√N ≈ 10^(d/2)`: **exponential in the number of digits**. A 12-digit number needs about a million iterations; a 24-digit number about a trillion, far beyond any time limit. Adding digits to the input multiplies the work.

Algorithms whose running time is polynomial in the *value* of a number but exponential in its *length* are called **pseudo-polynomial**. They are fine when the value is small (as in many interview constraints, "`N ≤ 10⁶`") and hopeless when it is large. The 0/1 knapsack DP in [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) is the most famous example.

A related fact: Python integers have no fixed size, so arithmetic on huge numbers is not one step. Adding two `d`-digit numbers takes `O(d)` work, and multiplying them more. The RAM model's "one step per arithmetic operation" assumes numbers that fit in a machine word (up to about `2⁶³`), which is true for indices and counters but not for, say, `3¹⁰⁰⁰`.

## See it

```text
· ✓ ✓ ✓ ✓
· · ✓ ✓ ✓
· · · ✓ ✓
· · · · ✓
· · · · ·
highlighted (row, column): (0, 1) (0, 2) (0, 3) (0, 4) (1, 2) (1, 3) (1, 4) (2, 3) (2, 4) (3, 4)
```

The dependent loop `for i in range(5): for j in range(i + 1, 5)`: row `i`, column `j`. It visits the 10 cells above the diagonal, `5 × 4 / 2`. That is half the square, so still order `n²`.

*Interactive figure on the page: A halving loop at scale. A linear loop over `n` items runs `n` times; a halving loop runs about `log₂ n` times. Drag `n` up to a billion and the halving count only reaches 30.*

```text
array: [4, 4, 4, 7, 7, 2]
i -> index 3
j -> index 5
highlighted indexes: 3, 4
```

The secretly linear nested loop (longest block of equal values) in the middle of its run. `j` has scanned the block of 7s and stopped at index 5; next, `i` jumps to `j`. Neither pointer ever moves back, so together they take at most `n` steps forward.

## The code

### Listing 1: Loop shapes, counted by the computer

```python
def single(n):
    count = 0
    for i in range(n):
        count += 1
    return count

def all_pairs(n):              # every ordered pair (i, j)
    count = 0
    for i in range(n):
        for j in range(n):
            count += 1
    return count

def distinct_pairs(n):         # every pair with i < j
    count = 0
    for i in range(n):
        for j in range(i + 1, n):
            count += 1
    return count

def halving(n):
    count = 0
    while n > 1:
        n //= 2
        count += 1
    return count

def square_root(n):
    count = 0
    i = 1
    while i * i <= n:
        i += 1
        count += 1
    return count

def shrink(n):                 # a linear loop over a halving range
    count = 0
    while n >= 1:
        for _ in range(n):
            count += 1
        n //= 2
    return count

n = 1000
print(single(n), all_pairs(n), distinct_pairs(n))   # 1000 1000000 499500
print(halving(n), square_root(n), shrink(n))        # 9 31 1994
```

- Lines 1–5: The baseline: one increment per iteration of a loop over `range(n)`, so the count is exactly `n`. Each function below returns how many times its innermost body ran, so you can compare the count with the formula.
- Lines 7–12: Independent nested loops: the inner loop runs `n` times for each of the `n` outer iterations, `n² = 1,000,000`.
- Lines 14–19: The inner range starts at `i + 1`, so it runs `n − 1 − i` times. Summed over `i`, that is `n(n − 1)/2 = 499,500`: half the square, still quadratic.
- Lines 21–26: Each iteration halves `n` (rounding down). From 1000: 500, 250, 125, 62, 31, 15, 7, 3, 1. Nine halvings, which is `⌊log₂ 1000⌋`.
- Lines 28–34: The loop runs while `i² ≤ n`. The last `i` that passes is `⌊√1000⌋ = 31` (`31² = 961`, `32² = 1024`), so 31 iterations.
- Lines 36–42: The inner loop runs 1000, 500, 250, 125, 62, 31, 15, 7, 3, 1 times: 1994 in total, below `2n = 2000`. A log loop around a linear loop, but the work is linear because the inner ranges shrink geometrically.
- Lines 44–46: Try other values of `n`. Doubling `n` doubles `single` and `shrink`, quadruples the two pair counts, and adds just 1 to `halving`.

### Listing 2: A doubling experiment

```python
import time

def total(a):
    s = 0
    for x in a:
        s += x
    return s

def count_equal_pairs(a):
    count = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] == a[j]:
                count += 1
    return count

def seconds(fn, n, repeats=5):
    """Best time of a few runs of fn on a list of n numbers."""
    a = list(range(n))
    best = float("inf")
    for _ in range(repeats):
        start = time.perf_counter()
        fn(a)
        best = min(best, time.perf_counter() - start)
    return best

for fn, n in [(total, 1_000_000), (count_equal_pairs, 1_500)]:
    t1 = seconds(fn, n)
    t2 = seconds(fn, 2 * n)
    print(f"{fn.__name__}: {t1:.4f}s at n, {t2:.4f}s at 2n, ratio {t2 / t1:.1f}")
# One run on a laptop (your times will differ; the ratios land near 2 and 4):
# total: 0.0534s at n, 0.1057s at 2n, ratio 2.0
# count_equal_pairs: 0.0790s at n, 0.3321s at 2n, ratio 4.2
```

- Lines 3–7: A linear function: one pass, constant work per element.
- Lines 9–15: A quadratic function: every pair `i < j` is compared, `n(n − 1)/2` comparisons.
- Lines 17–25: `time.perf_counter()` is the most precise clock Python offers. Running several times and keeping the **minimum** filters out interruptions by other programs: noise can only make a run slower, never faster.
- Lines 27–30: Time each function at `n` and `2n` and print the ratio. The absolute times depend on your computer; the ratio mostly does not, because the constant factor cancels. Expect about 2 for `total` and about 4 for `count_equal_pairs`.
- Lines 31–33: Real ratios wobble. On a laptop that changes its clock speed to save power, repeated runs of this listing gave ratios from 1.6 to 2.4 and from 3.9 to 6.2. That is why you compare *ratios*, repeat the experiment, and use theory to tell you which number the noise is wobbling around. Larger inputs (longer runs) reduce the noise.

### Listing 3: A hidden loop, and the fix

```python
def unique_slow(a):
    """Distinct values of a, in first-seen order. O(n^2) in the worst case."""
    out = []
    for x in a:
        if x not in out:       # a scan of out: up to len(out) steps
            out.append(x)
    return out

def unique_fast(a):
    """Same result in O(n) on average."""
    out = []
    seen = set()
    for x in a:
        if x not in seen:      # a hash lookup: O(1) on average
            seen.add(x)
            out.append(x)
    return out

print(unique_slow([3, 1, 3, 2, 1]))    # [3, 1, 2]
print(unique_fast([3, 1, 3, 2, 1]))    # [3, 1, 2]
```

- Lines 3–7: The loop runs `n` times, but `x not in out` scans the list `out`. In the worst case (all values distinct) `out` grows by one each iteration, so the scans cost `0 + 1 + … + (n − 1) = n(n − 1)/2` steps.
- Lines 11–12: Keep the list for the output order, and add a `set` used only for the "seen before?" question.
- Lines 14–16: Membership in a set uses hashing: it jumps straight to where `x` would be stored instead of scanning. That is `O(1)` on average (why "on average" is explained in [Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md)), so the function is `O(n)`. The price is extra memory for the set: a time–space trade-off ([Chapter 8](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md)).

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| One pass: `for i in range(n)` | – | `O(n)` | `O(1)` | The body runs exactly `n` times; constant work each time. |
| Independent nested loops over `n` and `m` | – | `O(nm)` | `O(1)` | `m` inner iterations for each of `n` outer ones: `n · m` in total. |
| All pairs `i < j` | – | `O(n²)` | `O(1)` | Inner counts `n − 1, n − 2, …, 0` sum to `n(n − 1)/2`, about `n²/2`. |
| Halving or doubling loop | – | `O(log n)` | `O(1)` | `⌊log₂ n⌋` halvings take `n` to 1; `⌈log₂ n⌉` doublings take 1 to `n`. |
| `while i * i <= n: i += 1` | – | `O(√n)` | `O(1)` | The last value that passes is `⌊√n⌋`, and `i` grows by 1 each time. |
| Linear loop around a halving loop | – | `O(n log n)` | `O(1)` | `n` outer iterations, each running the full `⌊log₂ n⌋`-step inner loop. |
| Linear loop over a halving range | – | `O(n)` | `O(1)` | `n + n/2 + n/4 + … < 2n`: a geometric series, so add the real lengths instead of multiplying. |
| Inner pointer that never moves back (longest run, two pointers) | – | `O(n)` | `O(1)` | The inner pointer advances at most `n` times in total over the whole run, and each outer iteration does constant extra work. |
| Harmonic loop over multiples of `i` [Advanced] | – | `O(n log n)` | `O(1)` | `Σ ⌊n/i⌋ ≤ n Hₙ ≈ n ln n`. |
| `x in lst` inside a loop over `n` items | – | `O(n²)` | `O(1)` | Each membership test scans up to `n` elements; `n` tests. |
| Trial division `is_prime(N)` [Advanced] | `O(1)` (even `N`) | `O(√N)` | `O(1)` | Up to `√N` candidate divisors. In terms of the `d` digits of `N`, that is `10^(d/2)`: exponential in the input length. |

Every row lists the worst case. Several of these loops (searches with an early `return`) can finish sooner on lucky inputs; [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) separates best, worst and average cases properly.

The space column is the extra memory used besides the input. All the loops here keep only a few counters, so it is constant; [Chapter 8](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md) counts space as carefully as this chapter counts time.

## Worked examples

### An exact count, and why its constants do not matter

Count the steps of this function exactly for a list of length `n`, then find its order of growth.

```python
def count_negatives(a):
    count = 0
    for x in a:
        if x < 0:
            count += 1
    return count
```

**Step 1.** **Line by line.** `count = 0`: 1 step. The `for` header: `n + 1` steps (`n` times it fetches the next element, once it finds none left). The comparison `x < 0`: `n` steps, once per element. `return`: 1 step.

**Step 2.** **The branch.** `count += 1` runs only for negative elements, between 0 and `n` times depending on the input. Take the worse side (rule 3): all negative, `n` steps.

**Step 3.** **Add (rule 1).** Worst case: `1 + (n + 1) + n + n + 1 = 3n + 3`. Best case (no negatives): `2n + 3`.

**Step 4.** **Reduce to growth.** Drop the constant term 3 and the factor 3 (or 2): both cases are **linear, `O(n)`**. Check with doubling: from `n = 1000` to `2000`, `3n + 3` goes from 3,003 to 6,003, a ratio of 1.999.

**Step 5.** **Why dropping was safe.** Had we charged 2 steps for `count += 1`, the worst case would be `4n + 3`. Different constant, same conclusion. The constants carry information about conventions and machines; the growth carries information about the algorithm.

**Takeaway:** Count exactly once or twice to see where the numbers come from; after that, count only how often the innermost line runs. The answer is the same.

### Counting a dependent nested loop

How many times does `print` run, as an exact formula in `n`? What is the order of growth?

```python
for i in range(n):
    for j in range(i + 1, n):
        print(i, j)
```

**Step 1.** **Make a table for a small case**, `n = 5`. For `i = 0`, `j` runs over 1, 2, 3, 4: 4 times. For `i = 1`: 3 times. Then 2, 1 and 0. Total `4 + 3 + 2 + 1 + 0 = 10`.

```text
· ✓ ✓ ✓ ✓
· · ✓ ✓ ✓
· · · ✓ ✓
· · · · ✓
· · · · ·
highlighted (row, column): (0, 1) (0, 2) (0, 3) (0, 4) (1, 2) (1, 3) (1, 4) (2, 3) (2, 4) (3, 4)
```

**Step 2.** **Generalize the inner count.** For a given `i`, `range(i + 1, n)` has `n − (i + 1) = n − 1 − i` values ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md): `range(a, b)` has `b − a`).

**Step 3.** **Sum over `i` from 0 to `n − 1`.** The inner counts are `n − 1, n − 2, …, 1, 0`. That is the arithmetic series `1 + 2 + … + (n − 1) = (n − 1)n/2`. Check: `n = 5` gives `4 × 5 / 2 = 10`. ✓

**Step 4.** **Order of growth.** `n(n − 1)/2 = n²/2 − n/2`. Drop the lower-order `n/2` and the factor `½`: **`O(n²)`**. Doubling test: `n = 1000` gives 499,500; `n = 2000` gives 1,999,000. Ratio 4.002.

**Step 5.** **A common wrong answer**: "the inner loop runs fewer times, so it is `O(n log n)`" or "`O(n)`". Shrinking linearly (by one each time) still leaves half the square. Only shrinking *geometrically* (halving) changes the growth, as the next example shows.

**Takeaway:** For a dependent inner loop, write the inner count as a function of the outer variable and sum it. Linear shrinking gives an arithmetic series: still quadratic.

### A loop that looks like n log n but is linear

Find the exact count for `n = 16` and a bound for every `n`. Is this `O(n log n)`?

```python
def shrink(n):
    count = 0
    while n >= 1:
        for _ in range(n):
            count += 1
        n //= 2
    return count
```

**Step 1.** **The tempting answer.** The outer loop halves `n`, so it runs about `log₂ n` times; the inner loop is "a loop over `n`". Multiply: `n log n`. The flaw: the inner loop runs over the *current* `n`, which is not the original `n` after the first round.

**Step 2.** **List the real inner lengths** for `n = 16`: 16, 8, 4, 2, 1, then `n` becomes 0 and the outer loop stops. Total `16 + 8 + 4 + 2 + 1 = 31 = 2 × 16 − 1`.

**Step 3.** **Bound it for every `n`.** After `k` halvings the value is `⌊n/2ᵏ⌋ ≤ n/2ᵏ`. So the total is at most `n + n/2 + n/4 + … `, a geometric series with ratio `½`, whose sum is less than `n/(1 − ½) = 2n` ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)).

**Step 4.** **And from below:** the first round alone is `n`. So the count is between `n` and `2n`: **`O(n)`**, linear. For `n = 1000` the count is 1,994; the `n log n` guess would predict about 10,000.

**Step 5.** **Contrast** with the loop that recomputes the full range each time (`j = n` inside, shape 6 in the deep dive): there every inner run has length `n`, and `n log n` is correct. The difference is whether the inner length shrinks.

**Takeaway:** Multiply only when every inner run has the same length. When inner lengths shrink geometrically, the first (largest) run dominates and the total is a constant multiple of it.

### Nested loops that are linear: count the total moves

Trace this on `[4, 4, 4, 7, 7, 2]` and prove that it is `O(n)` for every input, although it has a loop inside a loop.

```python
def longest_run(a):
    best = 0
    i = 0
    while i < len(a):
        j = i
        while j < len(a) and a[j] == a[i]:
            j += 1
        best = max(best, j - i)
        i = j
    return best
```

**Step 1.** **Round 1**, `i = 0`. `j` moves 0 → 1 → 2 → 3 (three moves); `a[3] = 7 ≠ 4` stops it. `best = 3`, and `i` jumps to 3.

```text
array: [4, 4, 4, 7, 7, 2]
i -> index 0
j -> index 3
highlighted indexes: 0, 1, 2
```

**Step 2.** **Round 2**, `i = 3`. `j` moves 3 → 4 → 5 (two moves); `a[5] = 2 ≠ 7`. `best` stays 3; `i = 5`.

```text
array: [4, 4, 4, 7, 7, 2]
i -> index 3
j -> index 5
highlighted indexes: 3, 4
```

**Step 3.** **Round 3**, `i = 5`. `j` moves 5 → 6 (one move) and stops at the end. `i = 6`, the outer loop ends. Answer 3. Total moves of `j`: `3 + 2 + 1 = 6 = n`.

```text
array: [4, 4, 4, 7, 7, 2]
i -> index 5
highlighted indexes: 5
```

**Step 4.** **The proof for any input.** `j` starts each round where the previous round ended (because `i = j`), so across the whole run `j` only moves forward, from 0 to at most `n`. Hence `j += 1` executes **at most `n` times in total**.

**Step 5.** **Count the rest.** Each round does constant work besides its moves: one failed inner test, the `max`, the jump. And each round moves `j` at least once (`a[i] == a[i]`, so the first test always passes), so there are at most `n` rounds. Total: at most `n` moves + `n` rounds × constant = `O(n)`.

**Step 6.** **Contrast** with a version that restarts the scan from `i + 1` instead of jumping to `j`: then `j` moves back, the block of length `k` is rescanned `k` times, and an all-equal list costs `n + (n − 1) + … + 1 = O(n²)`. One line decides the growth.

**Takeaway:** When an inner pointer is never reset, bound its total number of moves over the whole execution. This "total work" argument is why two pointers and sliding windows are linear.

## Mistakes and edge cases

### "Two nested loops means O(n²)"

Nesting tells you to *think*, not what the answer is. `longest_run` and two-pointer loops are `O(n)` because the inner pointer never moves back; `shrink` is `O(n)` because the inner range halves; a loop around a halving loop is `O(n log n)`. Always ask how many times the innermost line runs in total.

### "One loop means O(n)"

A single loop with `x in some_list`, `a.index(x)`, `a.insert(0, x)`, a slice or `s = s + t` inside it is usually `O(n²)`. Price every line by what it does, not by how short it looks.

### Multiplying loops that run one after another

Two loops in sequence cost the *sum*: `O(n + m)`, not `O(nm)`. Multiplication is only for nesting. Conversely, do not merge different sizes: a loop over `a` (length `n`) nested in a loop over `b` (length `m`) is `O(nm)`, and calling it `O(n²)` hides that `m` might be tiny or huge.

### "Constant factors never matter"

They do not change *growth*, which is what decides large inputs. But between two algorithms with the same growth, or for small `n`, constants decide everything: a C built-in can be 30× faster than the same loop in Python. Use growth to rule approaches in or out, then constants (and measurements) to choose among the survivors.

### Timing once, on a tiny input

A single run on 100 elements measures mostly noise and start-up cost. Time at least two sizes that differ by a factor of 2 or more, repeat each, keep the minimum, and compare the ratio.

### Loops that run zero times

`while n > 1` runs 0 times for `n = 1`, and `range(i + 1, n)` is empty for the last `i`. Exact formulas such as `⌊log₂ n⌋` and `n(n − 1)/2` already include these cases (both give 0 for `n = 1`), which is a good way to check a formula: try `n = 0`, `1`, `2`.

### The size of a number is its length

A loop up to the *value* `N`, or up to `√N`, is exponential in the number of digits. Fine for `N ≤ 10⁷`, hopeless for an 18-digit `N`. When the input is a number, ask how big it can be before choosing a loop over its value. [Advanced]

### A complexity without its variables

Saying "it is `O(n)`" is incomplete if the interviewer does not know what `n` is. Say "`O(n + m)` where `n` and `m` are the two list lengths", or "`O(L)` where `L` is the total number of characters". Also state time *and* space, and mention when a bound is average rather than worst case (hash maps).

## Summary

- Compare algorithms by **counting basic steps** as a function `T(n)` of the input size, not by timing: counts describe the algorithm, timings describe the algorithm plus the machine.
- State the input size: list length `n`; two sizes `n` and `m` kept separate; for a number, its **digits**, not its value.
- Four rules: **sequences add**, **loops sum over their iterations**, **branches take the worse side**, **calls cost their body** (built-ins included).
- Keep the **order of growth**: drop constant factors (conventions and hardware) and lower-order terms (a vanishing share). Doubling `n`: linear ×2, `n log n` a bit over ×2, quadratic ×4, cubic ×8.
- Loop shapes: one pass `O(n)`; nested independent `O(nm)`; pairs `i < j`: `n(n − 1)/2 = O(n²)`; halving/doubling `O(log n)`; `i * i <= n`: `O(√n)`; linear around halving `O(n log n)`.
- **Multiply only when every inner run has the same length.** Shrinking-by-half ranges sum to under `2n`; a pointer that never resets moves at most `n` times in total.
- **A line costs what it causes**: `x in list`, `index`, `insert(0, x)`, `pop(0)`, slices, `a + b` and string `+` are `O(n)`. Hidden scans turn one loop into `O(n²)`.
- Default to the **worst case** when the work depends on the input (early exits).
- Constraints predict the target: `n ≤ 20` → `2ⁿ`, `≈ 3000` → `n²`, `≈ 10⁶` → `n log n`, `≈ 10⁷` → `n`, larger → `log n`. Python does about `10⁷` simple steps per second. Check with a doubling experiment.
- [Advanced] Loops over a number's value are exponential in its digits (pseudo-polynomial); big-integer arithmetic is not one step.

### Templates

#### Let the computer check your count

```python
def count_body_runs(n):
    count = 0
    # paste the loop structure here, with the body replaced by:
    #     count += 1
    return count

for n in [10, 20, 40, 80]:
    print(n, count_body_runs(n))   # compare with your formula; check the ratios
```

#### Doubling experiment

```python
import time

def best_time(fn, arg, repeats=5):
    best = float("inf")
    for _ in range(repeats):
        start = time.perf_counter()
        fn(arg)
        best = min(best, time.perf_counter() - start)
    return best

t1 = best_time(f, make_input(n))
t2 = best_time(f, make_input(2 * n))
print(t2 / t1)    # ~2 linear, ~4 quadratic, ~8 cubic
```

## Practice problems

### How many times does the body run?

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/time-complexity/#pr-time-complexity-body-count

Write `body_count(n)` that returns exactly how many times `work()` runs in this loop, **without running the loop**. Then state the order of growth.

```python
for i in range(n):
    for j in range(i):
        work()
```

#### Examples

```text
n = 4
=> 6

n = 1
=> 0

n = 10
=> 45
```

- `i = 0, 1, 2, 3` give inner counts 0, 1, 2, 3.

#### Constraints

- `0 ≤ n ≤ 10¹⁸` (so simulating the loop is not an option for large `n`)

#### Hints

1. For a fixed `i`, how many values does `range(i)` have?
2. Write the total as a sum over `i` from 0 to `n − 1` and recognize the series.
3. `0 + 1 + … + (n − 1) = n(n − 1)/2`. Use integer division `//` so the answer is an exact integer.

#### Brute force

Simulate the loop and count. Correct, but it does `n(n − 1)/2` increments: hopeless for large `n`.

```python
def body_count(n):
    count = 0
    for i in range(n):
        for j in range(i):
            count += 1
    return count
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

The inner loop runs `i` times, so the total is the arithmetic series `0 + 1 + … + (n − 1)`.

```python
def body_count(n):
    return n * (n - 1) // 2
```

Time: `O(1)` arithmetic operations. Space: `O(1)`.

#### Why it works

`range(i)` has exactly `i` values, so iteration `i` of the outer loop runs the body `i` times. Summing over `i = 0, …, n − 1` gives `0 + 1 + … + (n − 1)`, which is the formula `k(k + 1)/2` from [Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md) with `k = n − 1`: `(n − 1)n/2`. One of `n` and `n − 1` is even, so the product is even and `//` is exact. It also gives 0 for `n = 0` and `n = 1`, where the loop does nothing.

The order of growth is `O(n²)`: `n²/2 − n/2` with the constant and the lower-order term dropped. (For `n` near `10¹⁸`, Python's big integers make the multiplication itself take a few steps more than a machine word would; still constant for practical purposes.)

### The missing number

- Level: easy
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/time-complexity/#pr-time-complexity-missing-number

A list `a` contains `n` distinct numbers taken from `0, 1, …, n`, so exactly one number in that range is missing. Return it. Aim for `O(n)` time and `O(1)` extra space.

#### Examples

```text
a = [3, 0, 1]
=> 2

a = [0, 1]
=> 2

a = [9, 6, 4, 2, 3, 5, 7, 0, 1]
=> 8
```

- `n = 2`, range `0 … 2`: the missing one is the largest.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- All values distinct, each in `0 … n`.

#### Hints

1. The obvious approach checks each candidate `v` with `v not in a`. What does each check cost?
2. You know exactly which numbers *should* be there. What is their total?
3. The sum of `0 … n` is `n(n + 1)/2`. Subtract the actual sum.

#### Brute force

Try each candidate in order and return the first one that is not in the list. The `in` is a hidden scan.

```python
def missing_number(a):
    n = len(a)
    for v in range(n + 1):
        if v not in a:
            return v
```

Time: `O(n²)`: up to `n + 1` candidates, each checked with an `O(n)` scan. Space: `O(1)`.

#### Optimized solution

The expected total minus the actual total is the missing number.

```python
def missing_number(a):
    n = len(a)
    return n * (n + 1) // 2 - sum(a)
```

Time: `O(n)`: one pass inside `sum`. Space: `O(1)`.

#### Why it works

The list holds every number of `0 … n` except one, call it `m`. So `sum(a)` `= (0 + 1 + … + n) − m = n(n + 1)/2 − m`, and rearranging gives `m = n(n + 1)/2 − ` `sum(a)`. Python integers do not overflow, so the subtraction is exact. (In a language with fixed-size integers, XOR-ing all indices and values is the overflow-free alternative.)

The brute force has one visible loop, but each `v not in a` scans up to `n` elements; in the worst case (missing number `n`) that is `n + 1` scans of `n` elements. For `n = 10⁵`, about `10¹⁰` steps against `10⁵`.

### Range sum queries

- Level: medium
- Patterns: Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/time-complexity/#pr-time-complexity-range-sums

Given a list `a` of `n` integers and a list of `q` queries, each a pair `(l, r)` with `0 ≤ l ≤ r < n`, return a list with the sum of `a[l..r]` (inclusive) for each query, in order.

#### Examples

```text
a = [2, -1, 3, 5], queries = [(0, 3), (1, 2), (2, 2)]
=> [9, 2, 3]

a = [7], queries = [(0, 0), (0, 0)]
=> [7, 7]
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ q ≤ 10⁵`
- `−10⁴ ≤ a[i] ≤ 10⁴`

#### Hints

1. Summing each range directly costs up to `n` per query. What is the worst-case total for `n = q = 10⁵`?
2. Many queries share work. Can you precompute something once so that each query is cheap?
3. Let `prefix[k]` be the sum of the first `k` elements, `a[:k]`. Then the sum of `a[l..r]` is `prefix[r + 1] - prefix[l]`.

#### Brute force

Sum each requested slice directly.

```python
def range_sums(a, queries):
    return [sum(a[l:r + 1]) for l, r in queries]
```

Time: `O(n · q)` in the worst case (every query covers the whole list). Space: `O(n)` for each temporary slice, plus the output.

#### Optimized solution

Build the prefix sums in one pass; answer each query with one subtraction.

```python
def range_sums(a, queries):
    prefix = [0] * (len(a) + 1)
    for i, x in enumerate(a):
        prefix[i + 1] = prefix[i] + x      # prefix[k] = sum(a[:k])
    return [prefix[r + 1] - prefix[l] for l, r in queries]
```

Time: `O(n + q)`. Space: `O(n)` for the prefix list, plus the output.

#### Why it works

**The table is right.** By induction on `i` (the loop invariant from [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)): `prefix[0] = 0` is the sum of the empty prefix, and if `prefix[i]` is the sum of `a[:i]`, then `prefix[i] + a[i]` is the sum of `a[:i+1]`.

**Each answer is right.** `a[:r+1]` consists of `a[:l]` followed by `a[l..r]`, so `prefix[r + 1] = prefix[l] + sum(a[l..r])`. Subtracting gives the range sum. The case `l = 0` works because `prefix[0] = 0`.

**The cost.** The brute force is `O(n · q)`: up to `10¹⁰` steps at the limits. The prefix version pays `O(n)` once, then `O(1)` per query: about `2 × 10⁵`. This is the general move "precompute once, answer many times cheaply", and it costs `O(n)` extra memory: a time–space trade-off. See [Prefix Sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) for the full pattern.

### Pairs with sum at most t

- Level: hard
- Patterns: Two pointers, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/time-complexity/#pr-time-complexity-pairs-at-most

Given a list of integers `a` and an integer `t`, return the number of index pairs `i < j` with `a[i] + a[j] <= t`. The order of `a` does not matter for the answer.

#### Examples

```text
a = [1, 2, 3, 4], t = 5
=> 4

a = [3, 1, 2], t = 4
=> 2

a = [5, 5, 5], t = 9
=> 0
```

- 1+2, 1+3, 1+4, 2+3.
- 3+1 and 1+2.

#### Constraints

- `0 ≤ len(a) ≤ 10⁵`
- `−10⁹ ≤ a[i], t ≤ 10⁹`

#### Hints

1. Checking every pair is `n(n − 1)/2`, about `5 × 10⁹` for `n = 10⁵`. Too slow. The answer does not depend on the order, so you may sort.
2. In a sorted list, fix the smallest remaining value `b[lo]` and the largest `b[hi]`. If their sum is at most `t`, what can you say about `b[lo]` paired with *every* element between them?
3. If `b[lo] + b[hi] <= t`, all `hi - lo` pairs `(lo, j)` with `lo < j <= hi` are valid: count them and move `lo` up. Otherwise `b[hi]` is too big to pair with anything left: move `hi` down.
4. Each step moves one pointer inward, so there are fewer than `n` steps after sorting.

#### Brute force

Check every pair `i < j`.

```python
def count_pairs_at_most(a, t):
    count = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] <= t:
                count += 1
    return count
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Sort, then move two pointers inward; each step settles every pair involving one index.

```python
def count_pairs_at_most(a, t):
    b = sorted(a)
    lo, hi = 0, len(b) - 1
    count = 0
    while lo < hi:
        if b[lo] + b[hi] <= t:
            count += hi - lo      # b[lo] pairs with every b[j], lo < j <= hi
            lo += 1
        else:
            hi -= 1               # b[hi] is too big for every remaining partner
    return count
```

Time: `O(n log n)`: the sort; the loop is `O(n)`. Space: `O(n)` for the sorted copy.

#### Why it works

**Invariant:** `count` equals the number of valid pairs that use at least one index outside `lo..hi`, and no pair inside `lo..hi` has been counted. Initially `lo..hi` is everything and `count = 0`. ✓

**Case `b[lo] + b[hi] <= t`.** For every `j` with `lo < j ≤ hi`, `b[j] ≤ b[hi]` (sorted), so `b[lo] + b[j] ≤ t`: all `hi - lo` pairs of `lo` with the remaining indices are valid, and they are added exactly once. Pairs of `lo` with indices already removed were counted when those were removed. So discarding `lo` keeps the invariant.

**Case `b[lo] + b[hi] > t`.** For every remaining `i` with `lo ≤ i < hi`, `b[i] ≥ b[lo]`, so `b[i] + b[hi] > t`: `hi` forms no valid pair with any remaining index. Discarding it adds nothing, correctly.

**Termination and cost.** `hi − lo` drops by 1 each step, so the loop runs fewer than `n` times. When `lo >= hi`, at most one index remains, which forms no pair, so `count` is the total. The loop looks like it might need nested work, but the total-moves argument makes it linear; the sort (`O(n log n)`) dominates. See [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md).

### Two sum, sized by the constraints

- Level: interview
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/time-complexity/#pr-time-complexity-two-sum

Given a list of integers `a` and an integer `target`, return the indices `[i, j]` with `i < j` such that `a[i] + a[j] == target`. Exactly one such pair exists. `n` can be up to `10⁵`.

In an interview, also say *why* the obvious solution is not enough for these constraints.

#### Examples

```text
a = [2, 7, 11, 15], target = 9
=> [0, 1]

a = [3, 2, 4], target = 6
=> [1, 2]

a = [3, 3], target = 6
=> [0, 1]
```

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `−10⁹ ≤ a[i], target ≤ 10⁹`
- Exactly one valid answer.

#### Hints

1. The pair loop is `n(n − 1)/2 ≈ 5 × 10⁹` checks at `n = 10⁵`. At about `10⁷` steps per second, that is minutes. You need roughly `O(n)` or `O(n log n)`.
2. For each `a[j]`, the partner you need is exactly `target - a[j]`. The question becomes "have I already seen that value, and where?"
3. A dictionary from value to index answers "seen before, and where?" in `O(1)` on average. Check *before* inserting `a[j]`, so an element is never paired with itself.

#### Brute force

Try every pair `i < j`.

```python
def two_sum(a, target):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                return [i, j]
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

One pass. For each value, look up its complement among the values already seen.

```python
def two_sum(a, target):
    seen = {}                       # value -> index where it appeared
    for j, x in enumerate(a):
        if target - x in seen:
            return [seen[target - x], j]
        seen[x] = j
```

Time: `O(n)` on average. Space: `O(n)` for the dictionary.

#### Why it works

**Invariant:** at the start of iteration `j`, `seen` maps every value of `a[:j]` to an index where it occurs. If the answer is the pair `(i, j)`, then when the loop reaches `j`, `a[i] = target - a[j]` is already in `seen` (because `i < j`), so the function returns. It cannot return a wrong pair, because it only returns when the two values really add to `target`, and `seen` only holds earlier indices, so `i < j` and `i ≠ j`.

The duplicate case `[3, 3]` works because of the order of the two lines: at `j = 0` the lookup fails and 3 is stored; at `j = 1` the lookup finds index 0. Inserting first would pair an element with itself when `target = 2 × a[j]`.

**What to say in the interview:** "The brute force is `O(n²)`, around `5 × 10⁹` operations here, so it would time out. A hash map turns the inner search into an average `O(1)` lookup: `O(n)` time and `O(n)` space. Alternatively, sorting with original indices and using two pointers gives `O(n log n)` time." Naming the trade-off and the constraint that forces it is what scores.

Next chapter: [Big O, Ω and Θ, and Best/Average/Worst Case](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md)
