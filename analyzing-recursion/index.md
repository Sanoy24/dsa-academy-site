---
title: "Analyzing Recursion: Recurrences and the Master Theorem"
description: "Solve recurrences four ways: unrolling, recursion trees, substitution and the Master Theorem, with worked examples. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/
chapter: 11
part: "Foundations"
label: Essential
prerequisites: ["recursion","asymptotic-notation"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Analyzing Recursion: Recurrences and the Master Theorem

Recursion trees, substitution and the Master Theorem.

Chapter 11 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Write the **recurrence** for a recursive function: the cost of one call's own work plus the cost of its recursive calls, with a base case.
- Solve simple recurrences by **unrolling** them into a sum, and evaluate the sum with the series from [Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md).
- Draw a **recursion tree**, compute the cost of each level, and recognize the three regimes: the root dominates, every level is equal, or the leaves dominate.
- Prove a guessed bound by **substitution** (induction), strengthen the hypothesis when the first attempt fails, and spot the classic invalid "proof" with Big-O inside the induction.
- State and apply the **Master Theorem** for `T(n) = aT(n/b) + f(n)`, explain why it holds, and recognize the recurrences it does not cover.
- Solve **subtract-and-conquer** recurrences such as `T(n) = 2T(n − 1) + 1` and bound naive Fibonacci between `√2ⁿ` and `2ⁿ`.
- Analyze the **space** of a recursive function with a recurrence that takes the maximum over children, not the sum.
- Handle unequal splits with the recursion tree or Akra–Bazzi, and change variables to solve `T(n) = 2T(√n) + log n`. [Advanced]

**Builds on:**

- [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): Base case, recursive case, the call tree and the difference between the number of calls (time) and the depth (stack space). This chapter turns those counts into formulas.
- [Big O, Ω and Θ, and Best/Average/Worst Case](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md): The definitions of `O`, `Ω` and `Θ` with a witness `(c, n₀)`. Substitution proofs are proofs of exactly these definitions, and the main trap in them is forgetting that `c` must stay fixed.

## Introduction

A manager receives a task, splits it into two halves, hands each half to an assistant, and then spends an hour combining their results. Each assistant does the same with their half, and so on, until a task is small enough to do alone. How long does the whole organization take? You cannot answer by looking at one person: each person's time depends on their assistants' time, which depends on *their* assistants'. The cost is defined in terms of itself.

Recursive code has the same problem. For a loop you counted iterations and multiplied by the cost of the body ([Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md)). For a recursive function, the "body" contains calls to the function itself, so its cost `T(n)` is described by an equation in which `T` appears on both sides, such as `T(n) = 2T(n/2) + n`. Such an equation is called a **recurrence**, and solving it means finding a formula for `T(n)` without `T` on the right.

This chapter teaches four ways to solve recurrences: unrolling, recursion trees, substitution and the Master Theorem. They are the analysis tools for everything recursive in this course: [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md), [Quick Sort](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md), tree algorithms and [Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md) in general.

**Predict:** A function on `n` items makes **two** recursive calls on halves (`n/2` items each) and does **constant** extra work per call. Is its running time `Θ(log n)`, `Θ(n)` or `Θ(n log n)`?

**Answer:** θ(n). **`Θ(n)`.** The calls form a tree: 1 call at the top, then 2, 4, …, down to `n` calls on single items. In total about `2n` calls, each doing constant work. "Divide in half" does not by itself mean a logarithm: one call on a half gives `Θ(log n)` (binary search), two calls on halves with linear extra work give `Θ(n log n)` (merge sort), and two calls with constant extra work give `Θ(n)`.

## From code to a recurrence

Let `T(n)` be the worst-case running time on an input of size `n`. Look at **one** call and split its work into two parts:

- **the recursive calls**: for each one, write `T` of its input size;
- **everything else** the call does itself: comparisons, arithmetic, loops, slicing, merging. Call it `f(n)`.

Then `T(n) = ` (sum of the recursive calls' costs) `+ f(n)`, together with a **base case**, usually `T(n) = Θ(1)` for `n` below some constant. Some examples, with `c` a constant:

The number of recursive calls, their sizes, and the non-recursive work: those three facts are the whole recurrence.

| Function | One call does | Recurrence |
| --- | --- | --- |
| `fact(n)` | one call on `n − 1`, one multiplication | `T(n) = T(n − 1) + c` |
| recursive binary search (indices) | one call on half, one comparison | `T(n) = T(n/2) + c` |
| binary search passing **slices** | one call on half, a slice of `n/2` elements | `T(n) = T(n/2) + cn` |
| `max_halves` ([Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md)) | two calls on halves, one comparison | `T(n) = 2T(n/2) + c` |
| merge sort | two calls on halves, a merge of `n` elements | `T(n) = 2T(n/2) + cn` |
| recursive sum passing `a[1:]` | one call on `n − 1`, a slice of `n − 1` elements | `T(n) = T(n − 1) + cn` |
| Tower of Hanoi | two calls on `n − 1`, one move | `T(n) = 2T(n − 1) + c` |
| naive Fibonacci | calls on `n − 1` and `n − 2`, one addition | `T(n) = T(n − 1) + T(n − 2) + c` |

Three rules keep recurrences honest. **Count every call actually made**: `power(x, n // 2) * power(x, n // 2)` is two calls, `2T(n/2)`, even though they compute the same thing. **Count the hidden work**: a slice, a `+` of lists, `in` on a list or a `sorted` call inside the function belongs to `f(n)`. **Write `n/2` for `⌊n/2⌋` or `⌈n/2⌉`**: for the recurrences in this course rounding does not change the `Θ` answer (the advanced section explains why), and dropping it keeps the algebra readable. When exact values matter, we take `n` to be a power of 2.

## Method 1: unrolling

**Unrolling** (also called the iteration method) substitutes the recurrence into itself until a pattern appears, then follows the pattern down to the base case. It works best when there is one recursive call.

```text
T(n) = T(n − 1) + c = T(n − 2) + 2c = T(n − 3) + 3c = … = T(n − k) + kc
```

After `k` steps. The base case is reached at `k = n`: `T(n) = T(0) + cn = Θ(n)`. This is `fact`.

When the extra work depends on the size, the pattern is a sum. For `T(n) = T(n − 1) + cn` (recursion passing slices):

```text
T(n) = cn + c(n − 1) + c(n − 2) + … + c · 1 + T(0) = c · n(n + 1)/2 + T(0) = Θ(n²)
```

The arithmetic series from [Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md). One innocent slice turns a linear recursion quadratic.

For halving, the size after `k` steps is `n/2ᵏ`, and the base case `n/2ᵏ = 1` is reached at `k = log₂ n`:

```text
T(n) = T(n/2) + c = T(n/4) + 2c = … = T(n/2ᵏ) + kc = T(1) + c · log₂ n = Θ(log n)
```

Binary search with indices.

```text
T(n) = T(n/2) + cn = cn + cn/2 + cn/4 + … + c · 1 ≤ 2cn  ⇒  T(n) = Θ(n)
```

Binary search with slices: a geometric series with ratio 1/2 is less than twice its first term. Slicing makes a `Θ(log n)` search `Θ(n)`.

```text
T(n) = 2T(n − 1) + c = 4T(n − 2) + 3c = 8T(n − 3) + 7c = … = 2ⁿ T(0) + (2ⁿ − 1)c = Θ(2ⁿ)
```

Tower of Hanoi. Two calls on `n − 1` double the work at every step.

> **Check the guess on small values**
>
> Unrolling produces a *pattern*, and a pattern spotted after three steps can be wrong. Before trusting it, compute `T(1), T(2), T(4), T(8)` directly from the recurrence and compare with the formula, or prove the formula by induction (method 3). *The code* section does the comparison by machine.

## Method 2: the recursion tree

When a call makes several recursive calls, unrolling gets messy. Draw the calls instead. A **recursion tree** has one node per call, labelled with the non-recursive work of that call; the children of a node are the calls it makes. The total cost `T(n)` is the sum of all labels. The trick is to add them **level by level**.

```text
tree, children indented under their parent:
n
  n/2
    n/4
    n/4
  n/2
    n/4
    n/4
```

The top of the recursion tree of `T(n) = 2T(n/2) + n` (merge sort). Each node shows its own work. Level 0 costs `n`; level 1 costs `n/2 + n/2 = n`; level 2 costs `4 · n/4 = n`. Every level costs `n`.

For `T(n) = 2T(n/2) + cn`: level `j` has `2ʲ` nodes, each on an input of size `n/2ʲ` doing `c · n/2ʲ` work. The level costs `2ʲ · cn/2ʲ = cn`. Sizes halve until they reach 1, at level `log₂ n`, so there are `log₂ n + 1` levels. Total: `cn(log₂ n + 1) = Θ(n log n)`.

The same tree shape with different labels gives different answers, and the reason is always the **ratio between consecutive levels**:

Three regimes. The levels form a geometric series, and a geometric series is dominated by its largest term, unless all terms are equal, in which case it is (number of levels) × (one term).

| Recurrence | Cost of level `j` | Ratio | Sum | Who dominates |
| --- | --- | --- | --- | --- |
| `2T(n/2) + cn²` | `2ʲ · c(n/2ʲ)² = cn²/2ʲ` | `1/2`, shrinking | `≤ 2cn²` | the **root**: `Θ(n²)` |
| `2T(n/2) + cn` | `2ʲ · cn/2ʲ = cn` | `1`, equal | `cn(log₂ n + 1)` | **all levels**: `Θ(n log n)` |
| `2T(n/2) + c` | `2ʲ · c` | `2`, growing | `c(2n − 1)` | the **leaves**: `Θ(n)` |

> **The one fact behind every recursion tree**
>
> For a geometric series `1 + r + r² + … + rᵏ` with a constant ratio `r > 0`: if `r < 1`, the sum is less than `1/(1 − r)`, a constant, so `Θ(1)` times the **first** term. If `r > 1`, the sum is less than `rᵏ · r/(r − 1)`, so `Θ` of the **last** term. If `r = 1`, the sum is `k + 1` times the common term. ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md) proved the formula.) A recursion tree is solved once you know the ratio between levels.

Recursion trees are the most useful method in practice. They need no formula to memorize, they show *why* the answer is what it is, and they handle shapes the Master Theorem does not (worked example 4 has two calls of different sizes).

## Method 3: substitution (guess and prove)

Unrolling and trees *find* an answer. **Substitution** *proves* one: guess a bound, then prove it by induction on `n`, substituting the guess for the recursive terms. Example: `T(1) = 1` and `T(n) = 2T(n/2) + n` for `n` a power of 2. The tree suggested `n log₂ n + n`.

> **T(n) = n log₂ n + n for every power of two n ≥ 1**
>
> **Base**, `n = 1`: `T(1) = 1` and `1 · log₂ 1 + 1 = 0 + 1 = 1`. ✓
>
> **Step.** Let `n ≥ 2` be a power of 2 and assume the formula for `n/2`. Then `T(n) = 2T(n/2) + n = 2((n/2) log₂(n/2) + n/2) + n = n(log₂ n − 1) + n + n = n log₂ n + n`. ✓ ∎

For a Big-O bound we prove an inequality `T(n) ≤ c · g(n)` for one **fixed** constant `c`. That word *fixed* is where most mistakes happen.

> **An invalid proof that 2T(n/2) + n is O(n)**
>
> "Assume `T(n/2) = O(n/2)`. Then `T(n) = 2 · O(n/2) + n = O(n) + n = O(n)`." Every step looks plausible, and the conclusion is false: `T(n) = n log₂ n + n` is not `O(n)`.
>
> **The flaw:** the statement being proved by induction is "`T(n) ≤ cn`" with a specific `c`. Substituting the hypothesis gives `T(n) ≤ 2c(n/2) + n = cn + n`, and `cn + n ≤ cn` is false. Writing `O(·)` instead of `c` hid that the constant grew by 1 at every level: after `log₂ n` levels it is `log₂ n`, not a constant. **Rule:** inside an induction, never write `O`; write the explicit constant and show the *same* constant comes out.

Sometimes the right bound fails for a technical reason, and the fix is to prove something **stronger**. Take `T(1) = 1`, `T(n) = 2T(n/2) + 1`. The tree says `Θ(n)`. Try `T(n) ≤ cn`: the step gives `2c(n/2) + 1 = cn + 1`, which is not `≤ cn`. The leftover is a constant, one smaller term. Subtract a lower-order term from the guess: **`T(n) ≤ cn − 1`**. Step: `2(c · n/2 − 1) + 1 = cn − 1`. ✓ Base: `T(1) = 1 ≤ c − 1` needs `c ≥ 2`. So `T(n) ≤ 2n − 1`, and in fact `T(n) = 2n − 1` exactly. A stronger statement is easier to prove here because the hypothesis it gives you is stronger too.

## Method 4: the Master Theorem

Most divide-and-conquer recurrences have the form `T(n) = aT(n/b) + f(n)`: `a` calls, each on `1/b` of the input, plus `f(n)` work to divide and combine. The recursion tree of such a recurrence has `a` children per node and depth `log_b n`, so the number of **leaves** is `a^(log_b n) = n^(log_b a)` (both equal `e^(ln a · ln n / ln b)`). The Master Theorem compares the root's work `f(n)` with the leaves' total `n^(log_b a)`; the larger one wins.

> **Master Theorem, simplified form (polynomial f)**
>
> Let `a ≥ 1` and `b > 1` be constants, `d ≥ 0`, and `T(n) = aT(n/b) + Θ(nᵈ)` with `T(n) = Θ(1)` for small `n`. Compare `a` with `bᵈ`:
>
> - `a < bᵈ` (the root dominates): `T(n) = Θ(nᵈ)`.
> - `a = bᵈ` (every level equal): `T(n) = Θ(nᵈ log n)`.
> - `a > bᵈ` (the leaves dominate): `T(n) = Θ(n^(log_b a))`.

> **Why: the levels are a geometric series with ratio a / bᵈ**
>
> Level `j` of the tree has `aʲ` nodes, each of size `n/bʲ` doing `c(n/bʲ)ᵈ` work. The level costs `aʲ · c · nᵈ/bʲᵈ = cnᵈ · (a/bᵈ)ʲ`. So the levels form a geometric series with first term `cnᵈ` and ratio `r = a/bᵈ`, over `log_b n + 1` levels.
>
> **`r < 1`:** the sum is `Θ` of the first term, `Θ(nᵈ)`. **`r = 1`:** every level costs `cnᵈ`, and there are `log_b n + 1` of them: `Θ(nᵈ log n)`. **`r > 1`:** the sum is `Θ` of the last term, `cnᵈ · r^(log_b n) = cnᵈ · a^(log_b n) / (bᵈ)^(log_b n) = cnᵈ · n^(log_b a) / nᵈ = c · n^(log_b a)`: the leaves. ∎

Compare `a` with `bᵈ` as integers. The exponent `log_b a` matters only in the third case.

| Recurrence | `a`, `b`, `d` | Compare | Solution | Example |
| --- | --- | --- | --- | --- |
| `T(n/2) + 1` | 1, 2, 0 | `1 = 2⁰` | `Θ(log n)` | binary search |
| `T(n/2) + n` | 1, 2, 1 | `1 < 2` | `Θ(n)` | binary search with slices |
| `2T(n/2) + 1` | 2, 2, 0 | `2 > 1` | `Θ(n)` | `max_halves`, tree traversal |
| `2T(n/2) + n` | 2, 2, 1 | `2 = 2` | `Θ(n log n)` | merge sort |
| `2T(n/2) + n²` | 2, 2, 2 | `2 < 4` | `Θ(n²)` | a quadratic combine step |
| `3T(n/2) + n` | 3, 2, 1 | `3 > 2` | `Θ(n^(log₂ 3)) ≈ Θ(n^1.585)` | Karatsuba multiplication |
| `4T(n/2) + n` | 4, 2, 1 | `4 > 2` | `Θ(n²)` | schoolbook multiplication split in halves |
| `7T(n/2) + n²` | 7, 2, 2 | `7 > 4` | `Θ(n^(log₂ 7)) ≈ Θ(n^2.807)` | Strassen matrix multiplication |

The last three rows show why the theorem matters for algorithm design. Multiplying two `n`-digit numbers by splitting each in half needs four half-size products, `4T(n/2) + n = Θ(n²)`: no better than school. Karatsuba found a way to use **three**, and `3T(n/2) + n = Θ(n^1.585)`. Reducing `a` by one changed the exponent. Python itself uses Karatsuba to multiply large integers.

### The general form

For any `f(n)`, compare it with `n^(log_b a)`. (1) If `f(n) = O(n^(log_b a − ε))` for some `ε > 0`, then `T(n) = Θ(n^(log_b a))`. (2) If `f(n) = Θ(n^(log_b a) logᵏ n)` with `k ≥ 0`, then `T(n) = Θ(n^(log_b a) logᵏ⁺¹ n)`. (3) If `f(n) = Ω(n^(log_b a + ε))` for some `ε > 0` **and** `a f(n/b) ≤ k f(n)` for some constant `k < 1` and all large `n` (the *regularity condition*: the root really is heavier than its children together), then `T(n) = Θ(f(n))`. Case 2 with `k ≥ 1` covers, for example, `2T(n/2) + n log n = Θ(n log² n)`.

### When the Master Theorem does not apply

- **Subtract, not divide:** `T(n) = T(n − 1) + n` or `2T(n − 1) + 1`. There is no `b`. Unroll instead (next section).
- **Unequal parts:** `T(n) = T(n/3) + T(2n/3) + n`. Use a recursion tree (worked example 4) or Akra–Bazzi.
- **`a` not a constant, or `a < 1`:** `T(n) = √n · T(√n) + n`, or `T(n) = ½ T(n/2) + n` (not a real recursion).
- **`f(n)` in a gap between the cases:** `T(n) = 2T(n/2) + n / log n`. Here `f(n)` is smaller than `n^(log₂ 2) = n`, but not by a polynomial factor `n^ε`, so case 1 does not apply; the tree gives `Θ(n log log n)`.

## Subtract-and-conquer recurrences

Recurrences that shrink by subtraction, `T(n) = a T(n − b) + f(n)`, are solved by unrolling. There are two regimes, and the difference between them is enormous:

- **One call (`a = 1`):** the recursion is a chain of `n/b` calls, and `T(n)` is the sum of `f` along the chain. For `f(n) = Θ(nᵈ)`: `T(n) = Θ(nᵈ⁺¹)`. So `T(n − 1) + 1 = Θ(n)` and `T(n − 1) + n = Θ(n²)`.
- **Several calls (`a > 1`):** the number of calls multiplies by `a` every time the size drops by `b`, so it reaches `a^(n/b)`: exponential. `2T(n − 1) + 1 = Θ(2ⁿ)` (Hanoi), `3T(n − 1) + 1 = Θ(3ⁿ)`. For `f(n) = O(nᵈ)` the bound is `O(nᵈ a^(n/b))`.

**Naive Fibonacci**, `T(n) = T(n − 1) + T(n − 2) + c`, has two calls of different sizes. It can be **sandwiched**. `T` is increasing, so replacing `T(n − 2)` by the larger `T(n − 1)` gives an upper bound, and replacing `T(n − 1)` by the smaller `T(n − 2)` gives a lower bound:

```text
2T(n − 2) + c  ≤  T(n)  ≤  2T(n − 1) + c    ⇒    Ω(2^(n/2))  ≤  T(n)  ≤  O(2ⁿ)
```

The lower recurrence halves the depth: `2^(n/2) = √2ⁿ ≈ 1.414ⁿ`. The upper one is Hanoi.

So naive Fibonacci is exponential, with base between 1.414 and 2. The exact answer is `Θ(φⁿ)` with `φ = (1 + √5)/2 ≈ 1.618`: with `c = 1` and `T(0) = T(1) = 1` (counting calls), `U(n) = T(n) + 1` satisfies `U(n) = U(n − 1) + U(n − 2)` with `U(0) = U(1) = 2`, so `U(n) = 2F(n + 1)` and `T(n) = 2F(n + 1) − 1`, the call count found in [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md). Sandwiching is the general tool when an exact solution is out of reach: two simpler recurrences, one above and one below.

## Space recurrences: a maximum, not a sum

Time adds up over **all** calls. Space does not, because a call's recursive calls run **one after another**: when the second starts, the first has returned and its memory has been freed ([Chapter 8](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md)). So the peak space of a call is its own memory plus the **largest** peak among its children:

```text
S(n) = (memory held by this call while its children run) + max over children of S(child size)
```

For constant-size frames this is just (maximum depth) × (frame size).

- **Naive Fibonacci:** `S(n) = c + max(S(n − 1), S(n − 2)) = c + S(n − 1) = Θ(n)`, although `T(n)` is exponential.
- **`max_halves`:** `S(n) = c + S(n/2) = Θ(log n)`, although `T(n) = Θ(n)`.
- **Merge sort with slices:** while the second recursive call runs, the call holds its two slices and the finished left half, `Θ(n)` references. `S(n) = cn + S(n/2) = Θ(n)`, not `Θ(n log n)`: the slices along *one* path are `n + n/2 + n/4 + … ≤ 2n`.
- **Binary search with slices:** `S(n) = cn + S(n/2) = Θ(n)`, against `Θ(log n)` stack (or `O(1)` for the loop) with indices.

The common error is to multiply the space per call by the number of calls, which treats memory like time. Ask instead: *at the deepest moment, what is alive?* One root-to-leaf path of frames, plus whatever each frame on that path is still holding.

## Theory versus practice: checking an analysis

A recurrence solution predicts how cost **grows**, which you can test with the doubling ratio from [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md): measure (or count) the cost at `n` and `2n` and divide.

For `T(n) = aT(n/2) + f(n)` with the leaves dominating, the doubling ratio tends to `a`, the number of recursive calls.

| Solution | Cost ratio when `n` doubles | Why |
| --- | --- | --- |
| `Θ(log n)` | adds a constant (ratio → 1) | `log(2n) = log n + 1` |
| `Θ(n)` | 2 | linear |
| `Θ(n log n)` | slightly above 2, approaching 2 | `2n log(2n) / (n log n) = 2(1 + 1/log₂ n)` |
| `Θ(n^1.585)` | about 3 | `2^(log₂ 3) = 3`: the number of subproblems |
| `Θ(n²)` | 4 | `2² = 4` |
| `Θ(2ⁿ)` | squares (adding 1 to `n` doubles it) | exponential |

Two cautions. First, the Master Theorem hides constants just as Big-O does. Strassen's `Θ(n^2.807)` matrix multiplication beats the `Θ(n³)` schoolbook method only for large matrices (practical crossovers are in the hundreds or thousands, depending on the machine), and CPython switches from schoolbook to Karatsuba multiplication only for integers above 70 internal 30-bit digits (about 630 decimal digits), because below that the simpler method is faster. Second, these analyses count arithmetic operations as `O(1)` (the word-RAM model of [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md)). When the numbers themselves grow, as in the mastery challenge, each operation's cost grows too, and the recurrence must include it.

## Unequal splits, rounding and Akra–Bazzi

*Advanced/Optional*

**Rounding.** Real code recurses on `⌊n/2⌋` and `⌈n/2⌉`. For the recurrences here this does not change the answer: `T` is non-decreasing, so `T(n)` lies between its values at the powers of 2 just below and above `n`, which differ by at most a constant factor when `T` grows polynomially (for `n log n`, the factor tends to 2). The answer for powers of 2 therefore holds, up to constants, for all `n`.

**Akra–Bazzi** generalizes the Master Theorem to several calls of different fractions: `T(n) = Σ aᵢ T(bᵢ n) + f(n)` with constants `aᵢ > 0` and `0 < bᵢ < 1`. Find the number `p` with `Σ aᵢ bᵢᵖ = 1`. Then

```text
T(n) = Θ( nᵖ · (1 + ∫₁ⁿ f(u) / u^(p+1) du) )
```

For "nice" `f`, polynomial growth with small perturbations (rounding, `± O(n / log² n)`) allowed.

- `T(n/3) + T(2n/3) + n`: `(1/3)ᵖ + (2/3)ᵖ = 1` at `p = 1`; the integral is `∫ u/u² du = ln n`; so `Θ(n log n)`, as worked example 4 finds by hand.
- `T(n/5) + T(7n/10) + n` (the median-of-medians selection algorithm): `1/5 + 7/10 = 0.9 < 1`, so `p < 1` (about 0.84); the integral is `Θ(n^(1−p))`; so `T(n) = Θ(nᵖ · n^(1−p)) = Θ(n)`. Because the parts add up to less than the whole, the level costs shrink geometrically and the root dominates.

**Changing variables.** `T(n) = 2T(√n) + log₂ n` fits no form above. Substitute `m = log₂ n`, so `√n = 2^(m/2)`, and let `S(m) = T(2ᵐ)`: then `S(m) = 2S(m/2) + m = Θ(m log m)` by the Master Theorem, so `T(n) = Θ(log n · log log n)`.

## See it

```text
tree, children indented under their parent:
n
  n/2
    n/4
    n/4
  n/2
    n/4
    n/4
```

**Balanced:** `T(n) = 2T(n/2) + n`. Levels cost `n`, `n`, `n`, … for `log₂ n + 1` levels: `Θ(n log n)`. With labels `n²`, `n²/4`, `n²/16` instead (work `n²` per call), the levels would cost `n²`, `n²/2`, `n²/4`: the root dominates, `Θ(n²)`.

```text
tree, children indented under their parent:
n
  n/2
    n/4
    n/4
    n/4
  n/2
    n/4
    n/4
    n/4
  n/2
    n/4
    n/4
    n/4
```

**Leaf-heavy:** `T(n) = 3T(n/2) + n` (Karatsuba). Levels cost `n`, `3n/2`, `9n/4`, …: ratio `3/2 > 1`, so the last level wins. It has `3^(log₂ n) = n^(log₂ 3) ≈ n^1.585` leaves: `Θ(n^1.585)`.

```text
tree, children indented under their parent:
n
  n/3
    n/9
    2n/9
  2n/3
    2n/9
    4n/9
```

**Unequal split:** `T(n) = T(n/3) + T(2n/3) + n`. Full levels cost exactly `n`; the left side runs out after `log₃ n` levels and the right side after `log_(3/2) n`. Every level costs at most `n`: `Θ(n log n)` (worked example 4).

## The code

### Listing 1: Counting work to confirm three recurrences

```python
import math

def merge_sort(a, work):
    """Sorted copy of a. work[0] counts elements written by merges."""
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid], work)
    right = merge_sort(a[mid:], work)
    merged, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    work[0] += len(a)                  # this call's merge wrote n elements
    return merged

def max_halves(a, lo, hi, calls):
    calls[0] += 1
    if lo == hi:
        return a[lo]
    mid = (lo + hi) // 2
    return max(max_halves(a, lo, mid, calls), max_halves(a, mid + 1, hi, calls))

def search(a, x, lo, hi, calls):
    """Recursive binary search on a[lo..hi] with indices."""
    calls[0] += 1
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        return search(a, x, mid + 1, hi, calls)
    return search(a, x, lo, mid - 1, calls)

for k in (4, 10, 16):
    n = 2 ** k
    a = list(range(n, 0, -1))
    w, c, s = [0], [0], [0]
    merge_sort(a, w)
    max_halves(a, 0, n - 1, c)
    search(sorted(a), n + 1, 0, n - 1, s)   # a missing value: worst case
    print(n, w[0], n * k, "|", c[0], 2 * n - 1, "|", s[0], k + 2)
# 16 64 64 | 31 31 | 6 6
# 1024 10240 10240 | 2047 2047 | 12 12
# 65536 1048576 1048576 | 131071 131071 | 18 18
```

- Lines 3–21: Merge sort ([Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md) teaches it in full): sort each half, then merge the two sorted halves by repeatedly taking the smaller front element. Its merge writes exactly `len(a)` elements, so the merge work satisfies `W(n) = 2W(n/2) + n`, `W(1) = 0`, whose solution for `n = 2ᵏ` is `nk = n log₂ n`.
- Lines 23–28: Two calls on halves and constant extra work: `C(n) = 2C(n/2) + 1`, `C(1) = 1`, solved by `C(n) = 2n − 1` (the substitution proof in the deep dive).
- Lines 30–40: One call on half and constant work: `S(n) = S(n/2) + 1`. Searching for a value larger than everything always goes right; the sizes are `n, n/2, …, 1`, then the empty range: `k + 1` calls with a range plus one that finds it empty, `log₂ n + 2` in total.
- Lines 42–52: Each column pair is (measured, predicted). They agree exactly for powers of 2: the recurrences describe the code, and their solutions are right. Multiplying `n` by 64 multiplies the merge work by 102.4 (that is `64 × 16/10`: the `n` and the `log n` both grow), the `max_halves` calls by 64, and adds 6 to the search calls.

### Listing 2: Evaluating recurrences directly

```python
from functools import cache

def make_T(a, b, f):
    """T(n) = a*T(n // b) + f(n), with T(1) = 1."""
    @cache
    def T(n):
        if n <= 1:
            return 1
        return a * T(n // b) + f(n)
    return T

cases = {
    "T(n/2) + 1":    make_T(1, 2, lambda n: 1),
    "2T(n/2) + 1":   make_T(2, 2, lambda n: 1),
    "2T(n/2) + n":   make_T(2, 2, lambda n: n),
    "3T(n/2) + n":   make_T(3, 2, lambda n: n),
    "2T(n/2) + n^2": make_T(2, 2, lambda n: n * n),
}
n = 2 ** 20
for name, T in cases.items():
    print(f"{name:14} T(2n)/T(n) = {T(2 * n) / T(n):.3f}")
# T(n/2) + 1     T(2n)/T(n) = 1.048
# 2T(n/2) + 1    T(2n)/T(n) = 2.000
# 2T(n/2) + n    T(2n)/T(n) = 2.095
# 3T(n/2) + n    T(2n)/T(n) = 3.000
# 2T(n/2) + n^2  T(2n)/T(n) = 4.000
```

- Lines 3–10: A recurrence is a recursive definition, so it can be evaluated by a recursive function. `@cache` stores each `T(n)` once; only about `log₂ n` distinct values are needed. `n // b` is the floor, as in real code.
- Lines 12–18: Five recurrences, one from each row of the Master Theorem table that matters most. `lambda n: 1` is a tiny function returning 1: the extra work `f(n)`.
- Lines 19–26: Doubling ratios at `n = 2²⁰`. `Θ(log n)`: the value grows by 1 out of 21, ratio 1.048. `Θ(n)`: 2. `Θ(n log n)`: `2 · 22/21 = 2.095`, a little above 2. `Θ(n^(log₂ 3))`: 3, the number of calls. `Θ(n²)`: 4. The recurrence alone, with no code to time, confirms each solution.

### Listing 3: The cost of slicing in a halving recursion

```python
def search_slices(a, x, copied):
    """Binary search that passes slices: T(n) = T(n/2) + n."""
    if not a:
        return False
    mid = len(a) // 2
    if a[mid] == x:
        return True
    half = a[mid + 1:] if a[mid] < x else a[:mid]
    copied[0] += len(half)
    return search_slices(half, x, copied)

def search_indices(a, x, lo, hi, steps):
    """Binary search that passes indices: T(n) = T(n/2) + 1."""
    steps[0] += 1
    if lo > hi:
        return False
    mid = (lo + hi) // 2
    if a[mid] == x:
        return True
    if a[mid] < x:
        return search_indices(a, x, mid + 1, hi, steps)
    return search_indices(a, x, lo, mid - 1, steps)

for n in (1_000, 1_000_000):
    a = list(range(n))
    copied, steps = [0], [0]
    search_slices(a, n, copied)               # n is missing: worst case
    search_indices(a, n, 0, n - 1, steps)
    print(n, "elements copied:", copied[0], " calls:", steps[0])
# 1000 elements copied: 985  calls: 11
# 1000000 elements copied: 999974  calls: 21
```

- Lines 1–10: Each call copies half of its list before recursing. The copies have sizes about `n/2, n/4, …, 1`, which sum to about `n`: this is `T(n) = T(n/2) + Θ(n) = Θ(n)`. A linear scan would have been as fast.
- Lines 12–22: The same algorithm with indices does `O(1)` work per call: `T(n) = T(n/2) + Θ(1) = Θ(log n)`.
- Lines 24–31: For a million elements: about a million element copies against 21 calls. The recursion was logarithmic in both versions; the hidden `f(n)` decided the cost. Space follows the same recurrences: the slicing version keeps up to `n` copied references alive along the path, `Θ(n)`; the index version `Θ(log n)` frames.

## What it costs

| Operation | Worst | Why |
| --- | --- | --- |
| `T(n) = T(n − 1) + Θ(1)` | `Θ(n)` | Unroll: `n` steps of constant work. `fact`, linear recursion with indices. |
| `T(n) = T(n − 1) + Θ(n)` | `Θ(n²)` | Unroll: `n + (n − 1) + … + 1 = n(n + 1)/2`. Linear recursion that slices. |
| `T(n) = T(n/2) + Θ(1)` | `Θ(log n)` | `log₂ n` halvings, constant work each. Master: `a = 1 = 2⁰`. Binary search, fast power. |
| `T(n) = T(n/2) + Θ(n)` | `Θ(n)` | Geometric series `n + n/2 + … ≤ 2n`; the root dominates. Binary search with slices. |
| `T(n) = 2T(n/2) + Θ(1)` | `Θ(n)` | Levels cost `1, 2, 4, …, n`: the leaves dominate; exactly `2n − 1` calls. Tree traversal, `max_halves`. |
| `T(n) = 2T(n/2) + Θ(n)` | `Θ(n log n)` | Every one of the `log₂ n + 1` levels costs `n`. Merge sort. |
| `T(n) = 2T(n/2) + Θ(n²)` | `Θ(n²)` | Levels shrink by half: the root dominates. |
| `T(n) = 3T(n/2) + Θ(n)` | `Θ(n^(log₂ 3)) ≈ Θ(n^1.585)` | Levels grow by `3/2`: the `n^(log₂ 3)` leaves dominate. Karatsuba. |
| `T(n) = 2T(n − 1) + Θ(1)` | `Θ(2ⁿ)` | Unroll: `1 + 2 + … + 2ⁿ⁻¹`. Tower of Hanoi. |
| `T(n) = T(n − 1) + T(n − 2) + Θ(1)` | `Θ(φⁿ)`, `φ ≈ 1.618` | Sandwiched between `2^(n/2)` and `2ⁿ`; exactly `2F(n + 1) − 1` calls. Naive Fibonacci. |
| `T(n) = T(n/3) + T(2n/3) + Θ(n)` | `Θ(n log n)` | Each level costs at most `n`; depth between `log₃ n` and `log_(3/2) n`. |

All with `T(n) = Θ(1)` for small `n`. **Space** uses a different recurrence, with a maximum over the children in place of a sum: `S(n) = ` (memory held by one call) `+ S`(largest child).

## Worked examples

### Code → recurrence → answer: two binary searches

Write and solve the recurrence for each version, for a sorted list of length `n`, in the worst case.

```python
def bs(a, x, lo, hi):              # version A: indices
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        return bs(a, x, mid + 1, hi)
    return bs(a, x, lo, mid - 1)

def contains(a, x):                # version B: slices
    if not a:
        return False
    mid = len(a) // 2
    if a[mid] == x:
        return True
    return contains(a[mid + 1:], x) if a[mid] < x else contains(a[:mid], x)
```

**Step 1.** **Version A, one call.** It makes at most **one** recursive call, on a range of at most `n/2` elements (the range `lo..hi` loses its middle element and one half). Its own work is a few comparisons and an addition: constant.

**Step 2.** **Recurrence A:** `T(n) = T(n/2) + c`, `T(0) = c`. Unrolling: `T(n) = T(n/2ᵏ) + kc`, and after about `log₂ n + 1` halvings the range is empty: `T(n) = Θ(log n)`.

**Step 3.** **Version B, one call.** Also one recursive call on about `n/2` elements. But before the call, `a[mid + 1:]` or `a[:mid]` **copies** about `n/2` references: the call's own work is `Θ(n)`, not constant.

**Step 4.** **Recurrence B:** `T(n) = T(n/2) + cn`. Unrolling: `cn + cn/2 + cn/4 + … ≤ 2cn`, so `T(n) = Θ(n)`. The Master Theorem agrees: `a = 1`, `b = 2`, `d = 1`, `1 < 2¹`, root dominates, `Θ(n¹)`.

**Step 5.** **Space.** A: `log₂ n` frames, `Θ(log n)` (the loop version is `O(1)`). B: the waiting frames keep their slices, `n/2 + n/4 + … ≤ n` references, plus the frames: `Θ(n)`. Same algorithm, same number of calls; the slice changed both bounds.

**Takeaway:** The recurrence is: (number of calls) × `T`(their size) + (this call's own work). Getting the own-work term right is most of the job.

### The recursion tree of merge sort, level by level

Solve `T(n) = 2T(n/2) + cn` with `T(1) = c`, for `n` a power of 2, using a recursion tree. Give the exact value, not only the order of growth.

**Step 1.** **Level 0** is the root: one call on `n` elements, own work `cn`.

**Step 2.** **Level 1:** two calls on `n/2` elements, each with own work `cn/2`. Level total: `cn`. **Level 2:** four calls on `n/4`, each `cn/4`: total `cn`.

```text
tree, children indented under their parent:
cn
  cn/2
    cn/4
    cn/4
  cn/2
    cn/4
    cn/4
```

**Step 3.** **Level `j`** in general: `2ʲ` calls on `n/2ʲ` elements, each `c · n/2ʲ`: total `cn`. The pattern is exact because the number of calls doubles exactly as their size halves.

**Step 4.** **The leaves.** Sizes reach 1 when `n/2ʲ = 1`, at `j = log₂ n`. That level has `n` leaves, each costing `T(1) = c`: total `cn`, the same as every other level.

**Step 5.** **Sum:** `log₂ n + 1` levels (numbered `0` to `log₂ n`), each costing `cn`. `T(n) = cn(log₂ n + 1) = cn log₂ n + cn = Θ(n log n)`. For `c = 1` this is the formula proved by substitution in the deep dive, and the merge counts of *the code* match it (`n log₂ n`, since there the leaves do no merging).

**Takeaway:** Add the tree by levels: (calls on the level) × (work per call). When every level costs the same, the answer is (that cost) × (number of levels).

### Master Theorem: five recurrences, one trap

Solve each, or explain why the Master Theorem does not apply: (a) `T(n) = 9T(n/3) + n`; (b) `T(n) = T(2n/3) + 1`; (c) `T(n) = 3T(n/4) + n²`; (d) `T(n) = 8T(n/2) + n³`; (e) `T(n) = 2T(n − 1) + n`.

**Step 1.** **(a)** `a = 9`, `b = 3`, `d = 1`. `bᵈ = 3 < 9`: the leaves dominate. `log₃ 9 = 2`, so `T(n) = Θ(n²)`. (Level costs grow by `9/3 = 3` per level.)

**Step 2.** **(b)** `a = 1`, `b = 3/2` (dividing by `3/2` is multiplying by `2/3`), `d = 0`. `bᵈ = 1 = a`: balanced. `T(n) = Θ(n⁰ log n) = Θ(log n)`. The base of the logarithm, `3/2`, is a constant factor and disappears.

**Step 3.** **(c)** `a = 3`, `b = 4`, `d = 2`. `bᵈ = 16 > 3`: the root dominates. `T(n) = Θ(n²)`. Each level costs `3/16` of the previous one.

**Step 4.** **(d)** `a = 8`, `b = 2`, `d = 3`. `bᵈ = 8 = a`: balanced, `T(n) = Θ(n³ log n)`. Compare `8T(n/2) + n²`: `4 < 8`, leaves, `Θ(n^(log₂ 8)) = Θ(n³)`. The combine step decides whether the log factor appears.

**Step 5.** **(e)** The input shrinks by **subtraction**, so there is no `b` and the theorem does not apply. Unroll instead: `T(n) = n + 2(n − 1) + 4(n − 2) + … = Σ 2ⁱ (n − i)`, for `i` from 0 to `n − 1`. Writing `j = n − i`: `2ⁿ Σ j/2ʲ ≤ 2ⁿ · 2`. So `T(n) = Θ(2ⁿ)`: the exponential number of calls swamps the linear work in each.

**Takeaway:** Identify `a`, `b`, `d`; compare `a` with `bᵈ`; the larger side wins, and a tie adds a `log n`. First check the input is *divided* by a constant, not reduced by one.

### An unequal split: T(n) = T(n/3) + T(2n/3) + n

A partition step splits `n` items into parts of sizes `n/3` and `2n/3` in linear time, and recurses on both. The Master Theorem does not apply (two different sizes). Prove `T(n) = Θ(n log n)` with a recursion tree, giving both bounds.

**Step 1.** **The tree.** The root costs `n`. Its children have sizes `n/3` and `2n/3`: level 1 costs `n/3 + 2n/3 = n`. Their children have sizes `n/9, 2n/9, 2n/9, 4n/9`: level 2 costs `n` again. As long as no branch has reached the base case, each level's sizes add up to exactly `n`.

```text
tree, children indented under their parent:
n
  n/3
    n/9
    2n/9
  2n/3
    2n/9
    4n/9
```

**Step 2.** **Depth.** The fastest-shrinking path always takes `1/3`: it reaches size 1 after `log₃ n` levels. The slowest path always takes `2/3`: it reaches size 1 after `log_(3/2) n` levels. So the tree is **full** down to level `log₃ n` and **ragged** between `log₃ n` and `log_(3/2) n`.

**Step 3.** **Upper bound.** Every level costs **at most** `n`: once some branches stop, the remaining sizes add up to less than `n`. There are at most `log_(3/2) n + 1` levels. So `T(n) ≤ n(log_(3/2) n + 1) = O(n log n)`, since `log_(3/2) n = log₂ n / log₂(3/2) ≈ 1.71 log₂ n`.

**Step 4.** **Lower bound.** The first `log₃ n` levels are full, and each costs exactly `n`. Ignoring everything below them can only make the sum smaller: `T(n) ≥ n log₃ n = Ω(n log n)`, since `log₃ n ≈ 0.63 log₂ n`.

**Step 5.** **Conclusion:** `Ω(n log n)` and `O(n log n)`, so `T(n) = Θ(n log n)`. ∎ This is why [Quick Sort](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md) is still `Θ(n log n)` when its pivot always splits 1 : 2, or even 1 : 9; only a split that leaves a *constant* number of items on one side (like `0 : n − 1`) breaks it, giving `T(n) = T(n − 1) + n = Θ(n²)`.

**Takeaway:** When parts have different sizes, bound the tree twice: every level costs at most `n` times the maximum depth (upper), and the full levels cost exactly `n` times the minimum depth (lower). If both depths are `Θ(log n)`, so is the answer's log factor.

## Mistakes and edge cases

### Big-O inside an induction

"Assume `T(n/2) = O(n/2)`, so `T(n) = 2 · O(n/2) + n = O(n)`" proves a false statement. Induction must keep one explicit constant: assume `T(k) ≤ ck`, derive `T(n) ≤ c'n`, and check `c' = c`. If it comes out as `cn + n`, the guess is wrong (or needs strengthening).

### Forgetting the hidden work in f(n)

A slice, a list concatenation, `x in some_list`, `sorted`, `max` of a sublist: all belong to the call's own work. Binary search is `T(n/2) + 1 = Θ(log n)` with indices and `T(n/2) + n = Θ(n)` with slices. Read every line of the function body, not just the recursive calls.

### Counting distinct subproblems instead of calls

`power(x, n // 2) * power(x, n // 2)` makes two calls: `a = 2`, `T(n) = 2T(n/2) + 1 = Θ(n)`, although both compute the same value. `a` is the number of calls the code *makes*. (With memoization or a variable, it becomes `a = 1` and `Θ(log n)`.)

### "Divide and conquer is always n log n"

It depends on `a`, `b` and `f`: binary search is `Θ(log n)`, tree traversal `Θ(n)`, merge sort `Θ(n log n)`, Karatsuba `Θ(n^1.585)`, a quadratic combine `Θ(n²)`. Write the recurrence; do not guess from the shape.

### "Space is the sum over the recursion tree"

Sibling calls run one after another, so their memory is reused. Space is a **maximum** over children plus what the current call holds: merge sort with slices uses `Θ(n)` space, not `Θ(n log n)`; naive Fibonacci uses `Θ(n)`, not exponential.

### Applying the Master Theorem where it does not fit

It needs `a ≥ 1` constant, `b > 1` constant, and one subproblem size. `T(n − 1) + n`, `T(n/3) + T(2n/3) + n` and `√n · T(√n) + n` are all outside it. Also check the gap: `2T(n/2) + n/log n` is neither case 1 nor case 2.

### Deciding the case with floating-point logarithms

`math.log(125, 5)` is `3.0000000000000004`, not 3, so code that compares `d == math.log(a, b)` misclassifies `125T(n/5) + n³`. Compare **integers**: `a` against `b ** d` (the coding exercise).

### Stating a bound without the recurrence

For any recursive solution, say the recurrence aloud: "two calls on halves plus a linear merge, `T(n) = 2T(n/2) + O(n)`, so `O(n log n)`; the recursion depth is `log n`, and the merge buffer makes the space `O(n)`." It shows the reasoning, and it catches your own mistakes before the interviewer does.

## Summary

- **Recurrence** = (calls made) × `T`(their sizes) + `f(n)`, the call's own work, plus a base case. Count every call made and every hidden cost (slices, scans, merges).
- **Unrolling:** substitute until a pattern appears, then sum. `T(n − 1) + c = Θ(n)`; `T(n − 1) + n = Θ(n²)`; `T(n/2) + c = Θ(log n)`; `T(n/2) + n = Θ(n)`.
- **Recursion tree:** add by levels. The levels are a geometric series: shrinking → the root dominates; equal → (level cost) × (levels); growing → the leaves dominate.
- **Substitution:** guess, then prove by induction with one explicit constant. Never write `O` inside the induction. If the step leaves a lower-order excess, strengthen the guess (e.g. `cn − 1`).
- **Master Theorem** for `aT(n/b) + Θ(nᵈ)`: `a < bᵈ` → `Θ(nᵈ)`; `a = bᵈ` → `Θ(nᵈ log n)`; `a > bᵈ` → `Θ(n^(log_b a))`. Leaves: `n^(log_b a)`. Compare as integers.
- Not covered by the Master Theorem: subtraction (`T(n − 1)`), unequal parts, non-constant `a` or `b`, `f` in a gap (`n/log n`).
- **Subtract and conquer:** one call sums `f` along a chain (`T(n − 1) + Θ(nᵈ) = Θ(nᵈ⁺¹)`); `a > 1` calls give exponential `Θ(a^(n/b))`. Fibonacci is sandwiched between `√2ⁿ` and `2ⁿ`; exactly `Θ(φⁿ)`.
- **Space:** `S(n) = ` (memory one call holds) `+ S`(largest child). A maximum, not a sum: merge sort with slices is `Θ(n)` space.
- Check an analysis by the **doubling ratio**: about 2 for `n`, slightly above 2 for `n log n`, 3 for `n^1.585`, 4 for `n²`; or evaluate the recurrence directly.
- [Advanced] Unequal splits: bound the tree above (max depth) and below (full levels), or use Akra–Bazzi. Change variables for `T(√n)`: `m = log n`.

### Templates

#### Recursion-tree worksheet

```text
Recurrence:  T(n) = a T(n/b) + f(n)
Level j:     a^j calls, each on size n / b^j
Level cost:  a^j * f(n / b^j)
Levels:      j = 0 .. log_b(n)
Ratio r between consecutive level costs:
  r < 1  -> root dominates:    T(n) = Θ(f(n))
  r = 1  -> all levels equal:  T(n) = Θ(f(n) * log n)
  r > 1  -> leaves dominate:   T(n) = Θ(n^(log_b a))
```

#### Master Theorem (polynomial f), as code

```python
def master(a, b, d):
    """T(n) = a*T(n/b) + Θ(n^d). Integers: avoid float logs."""
    if a < b ** d:
        return "Θ(n^d)"
    if a == b ** d:
        return "Θ(n^d log n)"
    return "Θ(n^(log_b a))"
```

#### Check a solution numerically

```python
from functools import cache

@cache
def T(n):
    return 1 if n <= 1 else 2 * T(n // 2) + n   # your recurrence

for k in (10, 15, 20):
    n = 2 ** k
    print(n, T(2 * n) / T(n))                    # compare with the predicted ratio
```

## Practice problems

### Sum by halves

- Level: beginner
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/#pr-analyzing-recursion-sum-halves

Write a recursive `total(a)` that sums a list by splitting it into two halves, summing each recursively, and adding the results. Give its recurrence and its running time. Then explain why the version that passes slices is slower.

#### Examples

```text
a = [1, 2, 3, 4, 5]
=> 15

a = []
=> 0

a = [7]
=> 7
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Use indices `lo` and `hi` for the current piece. What are the base cases?
2. Each call makes two calls on halves and does one addition. What is the recurrence?
3. For the slicing version, each call copies its whole piece into two halves. What does that add to `f(n)`?

#### Brute force

Split with slices and recurse on the copies.

```python
def total(a):
    if not a:
        return 0
    if len(a) == 1:
        return a[0]
    mid = len(a) // 2
    return total(a[:mid]) + total(a[mid:])
```

Time: `Θ(n log n)`: `T(n) = 2T(n/2) + Θ(n)`. Space: `Θ(n)`.

#### Optimized solution

Split with indices; no copies.

```python
def total(a, lo=0, hi=None):
    if hi is None:
        hi = len(a)                 # half-open range a[lo:hi]
    if hi - lo == 0:
        return 0
    if hi - lo == 1:
        return a[lo]
    mid = (lo + hi) // 2
    return total(a, lo, mid) + total(a, mid, hi)
```

Time: `Θ(n)`: `T(n) = 2T(n/2) + Θ(1)`. Space: `Θ(log n)` stack.

#### Why it works

**Correctness:** by strong induction on `hi − lo`. Empty and one-element ranges are the base cases. Otherwise `lo < mid < hi`, so both halves are non-empty and smaller, their sums are correct by hypothesis, and the sum of the whole is the sum of the halves. ∎

**Cost with indices:** `T(n) = 2T(n/2) + c`. Master: `a = 2`, `b = 2`, `d = 0`; `2 > 2⁰`: leaves dominate, `Θ(n)`. Exactly, the tree has `n` leaves and `n − 1` internal calls. **With slices:** `a[:mid]` and `a[mid:]` copy `n` references per call, so `T(n) = 2T(n/2) + cn = Θ(n log n)`: balanced levels, each copying `n` in total. **Space:** depth `log₂ n`; with slices, the pieces held along one path total about `2n`: `Θ(n)`. A loop or `sum(a)` is `Θ(n)` time and `O(1)` space; the point of this problem is reading the recurrence, not beating `sum`.

### Recursive binary search that returns the index

- Level: easy
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/#pr-analyzing-recursion-recursive-bsearch

Given a sorted list `a` of **distinct** integers and a target `x`, return the index of `x` in `a`, or `-1`. Write it recursively in `O(log n)` time, and state the recurrence.

#### Examples

```text
a = [1, 3, 5, 7, 9], x = 7
=> 3

a = [1, 3, 5, 7, 9], x = 4
=> -1

a = [], x = 1
=> -1
```

#### Constraints

- `0 ≤ n ≤ 10⁶`
- `a` is sorted, values distinct.

#### Hints

1. A version that recurses on `a[mid + 1:]` must add an offset to the index it gets back. Is it still `O(log n)`?
2. Pass `lo` and `hi` instead, so indices never need translating.
3. Recurrence: one call on half the range, constant work.

#### Brute force

Recurse on slices, translating indices from the right half.

```python
def index_of(a, x):
    if not a:
        return -1
    mid = len(a) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        r = index_of(a[mid + 1:], x)
        return -1 if r == -1 else mid + 1 + r
    return index_of(a[:mid], x)
```

Time: `Θ(n)`: `T(n) = T(n/2) + Θ(n)`. Space: `Θ(n)`.

#### Optimized solution

Recurse on an index range; each call does constant work.

```python
def index_of(a, x, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        return index_of(a, x, mid + 1, hi)
    return index_of(a, x, lo, mid - 1)
```

Time: `Θ(log n)`: `T(n) = T(n/2) + Θ(1)`. Space: `Θ(log n)` stack.

#### Why it works

**Invariant:** if `x` is in `a`, it is in `a[lo..hi]`. Initially that is the whole list. If `a[mid] < x`, every element at or left of `mid` is smaller than `x` (the list is sorted), so `x` can only be in `a[mid+1..hi]`; symmetrically for `a[mid] > x`. When `lo > hi` the range is empty, so `x` is absent. **Variant:** `hi − lo + 1`, which at least halves. ∎

**Cost:** one call on at most half the range plus constant work: Master with `a = 1`, `b = 2`, `d = 0` gives `Θ(log n)`, about 21 calls for `n = 10⁶`. The slicing version has the same number of calls but copies `n/2 + n/4 + … ≈ n` elements: `Θ(n)`, no better than `a.index(x)`. In production, use the loop of [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) or `bisect_left` ([Chapter 9](https://sanoy24.github.io/dsa-academy-site/python-toolkit/index.md)): `O(1)` space.

### Maximum subarray by divide and conquer

- Level: medium
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/#pr-analyzing-recursion-max-subarray-dc

Return the largest sum of a non-empty contiguous subarray of `a`. Solve it by **divide and conquer** in `O(n log n)`, and justify the bound with a recurrence.

#### Examples

```text
a = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
=> 6

a = [1]
=> 1

a = [-3, -1, -2]
=> -1
```

- `[4, -1, 2, 1]`.
- The subarray must be non-empty, so the best is `[-1]`.

#### Constraints

- `1 ≤ n ≤ 10⁵`

#### Hints

1. The brute force tries every start and end, keeping a running sum: `O(n²)`.
2. Split at the middle. The best subarray lies entirely in the left half, entirely in the right half, or **crosses** the middle.
3. The best crossing subarray is (best sum ending at `mid`, scanning left) + (best sum starting at `mid + 1`, scanning right): `O(n)`. Recurrence?

#### Brute force

Every start, with a running sum over every end.

```python
def max_subarray(a):
    best = a[0]
    for i in range(len(a)):
        s = 0
        for j in range(i, len(a)):
            s += a[j]
            best = max(best, s)
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Best of: left half, right half, best crossing the middle.

```python
def max_subarray(a):
    def best(lo, hi):                  # a[lo..hi], non-empty
        if lo == hi:
            return a[lo]
        mid = (lo + hi) // 2
        s, left_best = 0, float("-inf")
        for i in range(mid, lo - 1, -1):   # sums ending at mid
            s += a[i]
            left_best = max(left_best, s)
        s, right_best = 0, float("-inf")
        for j in range(mid + 1, hi + 1):   # sums starting at mid + 1
            s += a[j]
            right_best = max(right_best, s)
        return max(best(lo, mid), best(mid + 1, hi), left_best + right_best)
    return best(0, len(a) - 1)
```

Time: `Θ(n log n)`. Space: `Θ(log n)` stack.

#### Why it works

**Correctness** by strong induction on the length. One element: the only subarray. Otherwise every subarray of `a[lo..hi]` either ends at or before `mid` (inside the left half), starts at or after `mid + 1` (inside the right half), or contains both `mid` and `mid + 1`. The first two kinds are handled by the recursive calls (correct by hypothesis). A crossing subarray is `a[i..j]` with `i ≤ mid < j`, and its sum splits into `sum(a[i..mid]) + sum(a[mid+1..j])`; the two parts can be chosen independently, so the best crossing sum is the best left part plus the best right part, which the two scans compute. The maximum of the three is the answer. ∎

**Cost:** two calls on halves, plus two scans covering the range once: `T(n) = 2T(n/2) + Θ(n)`. Master: `a = 2 = 2¹ = bᵈ`, balanced, `Θ(n log n)`. Space: depth `log₂ n`, constant per frame. **Not the best possible:** Kadane's algorithm, a one-pass dynamic program (`cur = max(x, cur + x)`; `best = max(best, cur)`), solves it in `Θ(n)` and `O(1)` space; see [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md). Divide and conquer is the method to *know* here, because the same split-and-cross structure solves problems where no linear trick exists.

### Count inversions

- Level: hard
- Patterns: Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/#pr-analyzing-recursion-count-inversions

An **inversion** in `a` is a pair of positions `i < j` with `a[i] > a[j]`. Count the inversions of `a` in `O(n log n)`. (The count measures how far a list is from sorted: 0 when sorted, `n(n − 1)/2` when reversed.)

#### Examples

```text
a = [2, 4, 1, 3, 5]
=> 3

a = [5, 4, 3, 2, 1]
=> 10

a = [1, 1, 1]
=> 0
```

- `(2, 1)`, `(4, 1)`, `(4, 3)`.
- Equal values are not inversions.

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Checking every pair is `O(n²)`: 5 billion pairs for `n = 10⁵`.
2. Split in halves. Inversions are inside the left half, inside the right half, or **split** (one element in each). Count split inversions while merging the two **sorted** halves.
3. During the merge, when an element of the right half is taken before the remaining left elements, it is smaller than all of them: that is `len(left) - i` split inversions at once.

#### Brute force

Check every pair.

```python
def count_inversions(a):
    n = len(a)
    return sum(1 for i in range(n) for j in range(i + 1, n) if a[i] > a[j])
```

Time: `Θ(n²)`. Space: `O(1)`.

#### Optimized solution

Merge sort that counts split inversions during each merge.

```python
def count_inversions(a):
    def sort_count(b):
        """Return (sorted copy of b, number of inversions in b)."""
        if len(b) <= 1:
            return b, 0
        mid = len(b) // 2
        left, x = sort_count(b[:mid])
        right, y = sort_count(b[mid:])
        merged, i, j, split = [], 0, 0, 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1
                split += len(left) - i     # right[j-1] < left[i:]
        merged.extend(left[i:])
        merged.extend(right[j:])
        return merged, x + y + split
    return sort_count(list(a))[1]
```

Time: `Θ(n log n)`. Space: `Θ(n)`.

#### Why it works

**Split inversions are counted exactly once.** Sorting each half does not change which pairs are split inversions: a split pair is one element from the left half and one from the right, and its status depends only on the two values. While merging, suppose `right[j]` is taken while `left[i:]` remains. Since `left[i] > right[j]` (otherwise `left[i]` would have been taken; ties take the left element, so equal values are not counted) and `left` is sorted, **every** element of `left[i:]` is greater than `right[j]`: exactly `len(left) - i` split inversions involve `right[j]`, and all are counted at this moment. Left elements taken never add anything, because the right elements still waiting are all at least as large. So the total is (inversions in left) + (in right) + (split), correct by induction. ∎

**Cost:** two calls on halves plus a merge and two slices, all `Θ(n)`: `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`, about `1.7 × 10⁶` steps for `n = 10⁵` instead of `5 × 10⁹`. **Space:** `S(n) = Θ(n) + S(n/2) = Θ(n)`. The idea, doing extra counting inside the combine step without changing its order of growth, is the general way divide and conquer answers questions about pairs.

### Find a peak element

- Level: interview
- Patterns: Binary search, Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/#pr-analyzing-recursion-find-peak

A **peak** is an element strictly greater than its neighbours; positions outside the list count as `−∞`, so an end element only needs to beat its one neighbour. In `a`, adjacent elements are never equal. Return the index of **any** peak in `O(log n)`, and prove that your method always finds one.

#### Examples

```text
a = [1, 2, 3, 1]
=> 2

a = [1, 2, 1, 3, 5, 6, 4]
=> 1 or 5

a = [7]
=> 0
```

- Both 2 (index 1) and 6 (index 5) are peaks; either is accepted.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `a[i] != a[i + 1]` for every `i`.

#### Hints

1. A linear scan for the first `i` with `a[i] > a[i + 1]` works. Why must such a peak exist?
2. Look at the middle and its right neighbour. If `a[mid] < a[mid + 1]`, the values rise to the right. Can the right part be peak-free?
3. Keep a range `lo..hi` that always contains a peak. Compare `a[mid]` with `a[mid + 1]` and keep the uphill side. The recurrence is the one for binary search.

#### Brute force

Scan for the first position where the next value is smaller.

```python
def find_peak(a):
    for i in range(len(a) - 1):
        if a[i] > a[i + 1]:
            return i
    return len(a) - 1
```

Time: `O(n)`. Space: `O(1)`.

#### Optimized solution

Binary search toward the uphill side.

```python
def find_peak(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo == hi:
        return lo
    mid = (lo + hi) // 2               # mid < hi, so a[mid + 1] exists
    if a[mid] < a[mid + 1]:
        return find_peak(a, mid + 1, hi)
    return find_peak(a, lo, mid)
```

Time: `Θ(log n)`. Space: `Θ(log n)` stack.

#### Why it works

**Invariant:** `a[lo..hi]` is non-empty, and either `lo = 0` or `a[lo - 1] < a[lo]`, and either `hi = n − 1` or `a[hi] > a[hi + 1]`. In words: the range is entered "uphill" from both sides. **Such a range contains a peak of the whole list:** take its largest element `a[m]`. Inside the range its neighbours are smaller. At `m = lo`, the outside neighbour `a[lo - 1]` (if it exists) is smaller by the invariant; likewise at `m = hi`. So `a[m]` is a peak.

**Maintenance.** Initially `lo = 0` and `hi = n − 1`. ✓ If `a[mid] < a[mid + 1]`, the new range `mid+1..hi` has `a[(mid+1) - 1] < a[mid+1]`: entered uphill from the left; the right side is unchanged. ✓ Otherwise `a[mid] > a[mid + 1]` (they are never equal), and `lo..mid` is entered uphill from the right. ✓ **Termination:** with `lo < hi`, `mid < hi`, so both new ranges are strictly smaller. When `lo = hi`, the single element is the largest in its range, hence a peak by the argument above. ∎

**Cost:** one call on about half the range with `O(1)` work: `T(n) = T(n/2) + O(1) = Θ(log n)`, at most 17 calls for `n = 10⁵`. The surprise is that a problem with no sorted input still allows binary search: what binary search really needs is a test that tells you which half **must** contain an answer. This is the idea behind [Binary Search on the Answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md).

Next chapter: [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md)
