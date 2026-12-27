---
title: "Big O, Ω and Θ, and Best/Average/Worst Case"
description: "What Big O, Omega and Theta really mean, the rules with proofs, and why best, worst and average case are a separate question. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/
chapter: 7
part: "Foundations"
label: Essential
prerequisites: ["time-complexity"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Big O, Ω and Θ, and Best/Average/Worst Case

Bounds versus cases, kept apart precisely.

Chapter 7 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State the precise definitions of `O`, `Ω` and `Θ`, including the roles of the constant `c` and the threshold `n₀`.
- Prove that a function belongs to `O(g)`, `Ω(g)` or `Θ(g)` by exhibiting a **witness** pair `(c, n₀)`, and prove that it does *not* by contradiction.
- Use the rules (constant factors, sums, products, transitivity, polynomials, logarithm bases) and prove each from the definitions.
- Define the **best**, **worst** and **average case** of an algorithm as three different functions of `n`, and compute them for linear search.
- Keep **bounds** (`O`, `Ω`, `Θ`) and **cases** (best, worst, average) apart: decide which combinations of the two are true for a given algorithm.
- State complexities precisely in interviews, with all variables (`O(n + m)`, `O(n log m)`) and the case being described.
- Explain what asymptotic notation hides: constant factors, the threshold `n₀` and crossover points.
- Use limits to compare growth rates, define little-`o` and little-`ω`, and distinguish average-case, expected and amortized time. [Advanced]

**Builds on:**

- [Time Complexity: Counting Work](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md): Counting steps as a function `T(n)`, dropping constants and lower-order terms informally, the common loop shapes, and the idea that early exits make the count depend on the input. This chapter makes all of that precise.

## Introduction

A friend asks how long the drive to the coast takes. You could say "at most three hours" (an **upper bound**), "at least an hour, even with no traffic" (a **lower bound**), or "between an hour and a half and two hours" (both at once, a **tight** bound). Those are three different *kinds* of statement.

There is a second, separate question: *which trip* are you describing? The trip at 3 a.m. with empty roads (the **best case**), the Friday-evening trip (the **worst case**), or a typical trip (the **average case**)? You can give an upper bound on the Friday trip, a lower bound on the 3 a.m. trip, or a tight bound on either. The kind of bound and the choice of trip are independent.

Running times work exactly the same way. `O`, `Ω` and `Θ` are kinds of bound; best, worst and average are choices of case. Most confusion about Big-O, in textbooks, in code reviews and in interviews, comes from mixing those two up. This chapter defines each one precisely, proves the rules you used informally in [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md), and then keeps the two ideas apart for good.

**Predict:** Is the statement "`n ∈ O(n²)`" true or false? (Read it as "`n` grows no faster than `n²`, up to a constant factor".)

**Answer:** true. **True.** `O` is an upper bound, and `n ≤ n²` for every `n ≥ 1`. It is a *loose* bound (the tight statement is `n ∈ Θ(n)`), but a true one. Many people answer "false" because they use `O` to mean "exactly". This chapter shows why that habit causes trouble.

## Why "drop the constants" needs a definition

In [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md) we reduced exact counts to growth rates by dropping constant factors and lower-order terms. That rule works for polynomials, but it leaves real questions unanswered:

- Is `2ⁿ⁺¹` the same growth as `2ⁿ`? It is `2 · 2ⁿ`, a constant factor, so yes. Then is `2²ⁿ` the same as `2ⁿ`? It is `2ⁿ · 2ⁿ`, and `2ⁿ` is not a constant. So no. The informal rule cannot tell these apart without care.
- Is `log₂ n` the same growth as `log₁₀ n`? Is `n log n` "less than" `n^1.5`?
- A function that does `n` steps on odd sizes and `n²` steps on even sizes: what is its growth?

To answer such questions, and to *prove* claims rather than eyeball them, we need definitions. All three definitions below share two ideas:

- **Up to a constant factor.** We compare `f(n)` with `c · g(n)` for some fixed constant `c > 0`, so that machine speed and counting conventions are irrelevant.
- **Eventually.** The comparison only has to hold for all `n ≥ n₀`, some threshold. Small inputs are allowed to misbehave, because we care about how the work grows.

Throughout, `f` and `g` are functions from non-negative integers to non-negative numbers, such as running times and step counts.

## Big O: an upper bound

> **Definition (Big O)**
>
> `f(n) ∈ O(g(n))` if there exist constants `c > 0` and `n₀ ≥ 0` such that
>
> ```text
> 0 ≤ f(n) ≤ c · g(n)    for every n ≥ n₀
> ```
>
> Read: "from some point on, `f` is at most a constant multiple of `g`". The pair `(c, n₀)` is called a **witness**.

`O(g)` is a **set** of functions: all the functions that `g` bounds from above in this sense. So `f ∈ O(g)` ("`f` is in big O of `g`") is the honest notation. Everyone also writes `f = O(g)`; read that "=" as "is", a one-way statement. `n = O(n²)` is fine, but "`O(n²) = n`" is meaningless.

*Interactive figure on the page: Look for a witness. With `g(n) = n²`, find a `c` and `n₀` so that `f(n) = 3n² + 10n + 5` stays on or below `c · n²` for every `n ≥ n₀` (no red dots in the shaded region). Then switch to `g = n` and try to find one.*

### Proving a Big-O claim: exhibit a witness

> **Claim: 3n² + 10n + 5 ∈ O(n²)**
>
> We need `c` and `n₀` with `3n² + 10n + 5 ≤ c · n²` for all `n ≥ n₀`. **Bound each term by a multiple of `n²`.** For `n ≥ 1` we have `n ≤ n²` and `1 ≤ n²`, so `10n ≤ 10n²` and `5 ≤ 5n²`. Adding:
>
> ```text
> 3n² + 10n + 5  ≤  3n² + 10n² + 5n²  =  18n²    for every n ≥ 1
> ```
>
> So `c = 18`, `n₀ = 1` is a witness, and the claim holds. ∎

The witness is **not unique**. A larger `n₀` allows a smaller `c`: with `c = 4` we need `3n² + 10n + 5 ≤ 4n²`, that is `n² ≥ 10n + 5`. That fails at `n = 10` (`100 < 105`) and holds at `n = 11` (`121 ≥ 115`), and for larger `n` the left side grows faster (`n² − 10n − 5 = n(n − 10) − 5` increases with `n` once `n ≥ 5`). So `(4, 11)` is a witness too. Any witness proves the claim; there is no prize for the smallest constants.

And the same function is also in `O(n³)` (since `n² ≤ n³` for `n ≥ 1`, the witness `(18, 1)` still works), and in `O(2ⁿ)`. Upper bounds can be loose. `O(n²)` is the most informative of these, which is why we usually state it, but the others are not false.

### Disproving a Big-O claim: contradiction

> **Claim: n² ∉ O(n)**
>
> Suppose, for contradiction, that some witness `(c, n₀)` exists: `n² ≤ c · n` for every `n ≥ n₀`. For `n ≥ 1` we can divide by `n`, giving `n ≤ c` for every `n ≥ max(n₀, 1)`. But take `n = max(n₀, ⌊c⌋ + 1)`: then `n ≥ n₀` and `n > c`. Contradiction. So no witness exists. ∎

The pattern for every disproof: assume a witness, simplify to "some unbounded quantity is at most a constant", and pick an `n` that breaks it. The quantity here is `n² / n = n`. In general it is the ratio `f(n)/g(n)`: **`f ∈ O(g)` fails exactly when `f/g` is not eventually bounded**.

> **The constant must not depend on n**
>
> "`n² ≤ c · n` with `c = n`" is not a witness: `c` must be one fixed number chosen before `n`. If `c` could grow with `n`, every function would be `O(1)`, and the notation would say nothing.

## Big Omega and Big Theta: lower and tight bounds

> **Definitions (Ω and Θ)**
>
> `f(n) ∈ Ω(g(n))` if there exist `c > 0` and `n₀` such that `f(n) ≥ c · g(n) ≥ 0` for every `n ≥ n₀`. *From some point on, `f` is at least a constant multiple of `g`.*
>
> `f(n) ∈ Θ(g(n))` if there exist `c₁ > 0`, `c₂ > 0` and `n₀` such that `c₁ · g(n) ≤ f(n) ≤ c₂ · g(n)` for every `n ≥ n₀`. *From some point on, `f` is sandwiched between two constant multiples of `g`.*

Directly from the definitions: `f ∈ Θ(g)` **if and only if** `f ∈ O(g)` and `f ∈ Ω(g)`. (Given both, take `n₀` as the larger of the two thresholds.) `Θ` is what people usually *mean* when they say "the running time is `n²`": same growth rate, up to constants, in both directions.

There is also a symmetry: `f ∈ O(g)` if and only if `g ∈ Ω(f)`. If `f ≤ c · g` then `g ≥ (1/c) · f`, and `1/c` is a positive constant.

> **Claim: 3n² + 10n + 5 ∈ Θ(n²)**
>
> **Upper bound:** shown above with `c₂ = 18`, `n ≥ 1`. **Lower bound:** `10n + 5 ≥ 0`, so `3n² + 10n + 5 ≥ 3n²` for all `n ≥ 0`: `c₁ = 3`. Together, `3n² ≤ f(n) ≤ 18n²` for all `n ≥ 1`. ∎

> **Claim: n(n − 1)/2 ∈ Θ(n²) (the number of pairs)**
>
> **Upper:** `n(n − 1)/2 ≤ n · n / 2 = ½ n²` for all `n ≥ 0`. **Lower:** here dropping a term goes the wrong way, so use a threshold. For `n ≥ 2`, `n − 1 ≥ n/2` (equivalent to `n ≥ 2`), hence `n(n − 1)/2 ≥ n · (n/2)/2 = ¼ n²`. So `c₁ = ¼`, `c₂ = ½`, `n₀ = 2`. ∎

Note the asymmetry in technique: for an **upper** bound you may *increase* the function (replace `10n` by `10n²`, drop a negative term); for a **lower** bound you may *decrease* it (drop a positive term, replace `n − 1` by `n/2` when `n` is large enough). Each step must keep the inequality pointing the right way.

The five asymptotic relations. Interviews use the first three; the last two appear in proofs.

| Notation | Meaning | Analogy | Witness |
| --- | --- | --- | --- |
| `f ∈ O(g)` | eventually `f ≤ c · g` | `f ≤ g`, growth-wise | one constant `c` and `n₀` |
| `f ∈ Ω(g)` | eventually `f ≥ c · g` | `f ≥ g`, growth-wise | one constant `c` and `n₀` |
| `f ∈ Θ(g)` | eventually `c₁ g ≤ f ≤ c₂ g` | `f = g`, growth-wise | two constants and `n₀` |
| `f ∈ o(g)` [Advanced] | `f/g → 0` | `f < g`, growth-wise | for *every* `c > 0`, some `n₀` |
| `f ∈ ω(g)` [Advanced] | `f/g → ∞` | `f > g`, growth-wise | for *every* `c > 0`, some `n₀` |

## The rules, proved

Chapter 6 used these rules informally. Each follows in two or three lines from the definitions, and knowing the proof tells you exactly when a rule applies. All functions are non-negative.

1. **Constant factors vanish.** For any constant `k > 0`, `k · f ∈ Θ(f)`. *Proof:* `c₁ = c₂ = k`.
2. **Sum = maximum.** `f + g ∈ Θ(max(f, g))`. *Proof:* `max(f, g) ≤ f + g ≤ 2 · max(f, g)` for every `n`, because both are non-negative. This is why sequential phases cost the most expensive phase: `O(n) + O(n²) = O(n²)`, and why `O(n + m)` and `O(max(n, m))` are the same thing.
3. **Products multiply.** If `f₁ ∈ O(g₁)` and `f₂ ∈ O(g₂)` then `f₁ f₂ ∈ O(g₁ g₂)`. *Proof:* `f₁ ≤ c₁ g₁` for `n ≥ n₁` and `f₂ ≤ c₂ g₂` for `n ≥ n₂`; multiply (both sides non-negative) to get `f₁ f₂ ≤ c₁ c₂ · g₁ g₂` for `n ≥ max(n₁, n₂)`. This is the nested-loop rule. The same holds with `Ω` and `Θ` in place of `O`.
4. **Transitivity.** If `f ∈ O(g)` and `g ∈ O(h)` then `f ∈ O(h)`. *Proof:* `f ≤ c₁ g ≤ c₁ c₂ h` for `n ≥ max(n₁, n₂)`. Same for `Ω` and `Θ`.
5. **Polynomials.** If `p(n) = a_d nᵈ + … + a₁ n + a₀` with `a_d > 0`, then `p ∈ Θ(nᵈ)`. *Proof of the upper bound:* for `n ≥ 1` every `nⁱ ≤ nᵈ`, so `p(n) ≤ (|a_d| + … + |a₀|) · nᵈ`. *Lower bound:* the other terms total at most `A · nᵈ⁻¹` in absolute value, where `A = |a_{d−1}| + … + |a₀|`; once `n ≥ 2A / a_d` that is at most `½ a_d nᵈ`, so `p(n) ≥ ½ a_d nᵈ`.
6. **Log bases do not matter.** For constants `a, b > 1`: `log_a n = log_b n / log_b a`, a constant multiple ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)). So `log_a n ∈ Θ(log_b n)`, and we write just `O(log n)`.
7. **Exponential bases do matter.** For `1 < a < b`: `aⁿ ∈ O(bⁿ)` but `bⁿ ∉ O(aⁿ)`, because `bⁿ/aⁿ = (b/a)ⁿ` is unbounded. In particular `4ⁿ = 2ⁿ · 2ⁿ ∉ O(2ⁿ)`, while `2ⁿ⁺¹ = 2 · 2ⁿ ∈ Θ(2ⁿ)`. A constant *added* to the exponent is a constant factor; a constant *multiplying* the exponent is not.

### The growth hierarchy

For any constants `k > 0`, `ε > 0` and `b > 1`, each function below is in `O` of the next, and not the other way around:

```text
1  <  log n  <  (log n)ᵏ  <  n^ε  <  n  <  n log n  <  nᵏ⁺¹  <  bⁿ  <  n!  <  nⁿ
```

"`<`" here means "is in `O` of, but not `Ω` of". Proofs use limits (advanced section).

Two consequences that surprise people. **Any power beats any log**: even `√n = n^0.5` eventually exceeds `(log₂ n)³`, although not until `n` passes about `6 × 10⁸`. **Any exponential beats any polynomial**: `1.01ⁿ` eventually exceeds `n¹⁰⁰`, from about `n = 117,000` on, where both are near `10⁵⁰⁷`. Asymptotic statements are true, but "eventually" can be late, or arrive only where the numbers are absurd; the *Theory versus practice* section returns to this.

> **How the rules map to code**
>
> | Code shape | Rule |
> | --- | --- |
> | statements in sequence | sum = maximum |
> | a loop of `n` iterations, each `O(g)` | product: `O(n · g)` |
> | nested loops | repeated product |
> | a call inside a loop | product with the call's cost |
> | "`5n² + 3n log n + 7`" | polynomial-style: keep the dominant term, `Θ(n²)` |

## Best, worst and average case

An algorithm does not have *one* running time for each `n`; it has one for each *input*. Let `I_n` be the set of all inputs of size `n` and `T(x)` the steps taken on input `x`. Then there are three standard functions of `n`:

Three functions of `n`. Each is a perfectly ordinary function that can be bounded with `O`, `Ω` or `Θ`.

| Case | Definition | What it tells you |
| --- | --- | --- |
| **Worst case** | `T_worst(n) = max { T(x) : x ∈ I_n }` | a guarantee: no input of size `n` takes longer |
| **Best case** | `T_best(n) = min { T(x) : x ∈ I_n }` | what lucky inputs cost; rarely useful alone |
| **Average case** | `T_avg(n) = Σ Pr(x) · T(x)` over `x ∈ I_n` | the typical cost, *under an assumed distribution of inputs* |

### Linear search, all three cases

```python
def index_of(a, target):
    for i in range(len(a)):
        if a[i] == target:      # count these comparisons
            return i
    return -1
```

- **Best case:** the target is at index 0. One comparison. `T_best(n) = 1 ∈ Θ(1)`.
- **Worst case:** the target is last, or absent. `n` comparisons. `T_worst(n) = n ∈ Θ(n)`.
- **Average case**, assuming the target is present and equally likely to be at each of the `n` positions: at position `i` (0-based) the search makes `i + 1` comparisons, each with probability `1/n`, so

```text
T_avg(n)  =  (1/n)(1 + 2 + … + n)  =  (1/n) · n(n + 1)/2  =  (n + 1)/2
```

Half the list on average, using the arithmetic series.

Change the assumption and the answer changes. If the target is absent with probability `½` (and otherwise uniform), the average is `½ · (n + 1)/2 + ½ · n = (3n + 1)/4`. Both are `Θ(n)`, but the constants differ. **An average case is meaningless until you say what is being averaged over.** Real inputs are rarely uniformly random, which is why the worst case is the default.

> **Which case to state**
>
> Default to the worst case, and say so when it matters: "`O(n)` worst case; `O(1)` if the element is near the front." For hash tables and randomized algorithms, the standard figure is an average or expected one, and you must say so: "`O(1)` average per lookup, `O(n)` worst case."

## Bounds and cases are independent

Here is the most common confusion in the whole subject: "Big O is the worst case, Omega is the best case, Theta is the average case." **This is false.** `O`, `Ω`, `Θ` are *kinds of bound*; best, worst, average are *functions being bounded*. Every combination makes sense. Take a function with very different best and worst cases:

```python
def has_duplicate(a):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] == a[j]:        # count these comparisons
                return True
    return False
```

For `n ≥ 2`: the **best case** is `a[0] == a[1]`, one comparison: `T_best(n) = 1`. The **worst case** is a list with no duplicates, every pair compared: `T_worst(n) = n(n − 1)/2`. Now judge each statement:

Nine statements, one algorithm. "The running time" with no case named means: for every input of size `n`.

| Statement | True? | Why |
| --- | --- | --- |
| The worst case is `O(n²)` | yes | `n(n − 1)/2 ≤ n²` |
| The worst case is `Ω(n²)` | yes | `n(n − 1)/2 ≥ n²/4` for `n ≥ 2` |
| The worst case is `Θ(n²)` | yes | both of the above: the tight worst-case bound |
| The best case is `Θ(1)` | yes | exactly one comparison |
| The best case is `O(n²)` | yes, but useless | an upper bound need not be tight |
| The worst case is `O(n³)` | yes, but loose | `n²` grows no faster than `n³` |
| The running time is `O(n²)` | yes | every input costs at most the worst case |
| The running time is `Ω(n²)` | **no** | the best case is constant, so not *every* input costs `n²` |
| The running time is `Θ(n²)` | **no** | it would need `Ω(n²)` for every input |
| The running time is `Ω(1)` | yes | every input costs at least one step (for `n ≥ 2`) |

Read the last four rows carefully. A statement about "the running time" with no case named is a statement about **all inputs**. "`O(f)`" then means *no input* is slower than `f`, so it is the same as "the worst case is `O(f)`". "`Ω(f)`" means *no input* is faster than `f`: the same as "the best case is `Ω(f)`". So the algorithm has a single `Θ` running time only when its best and worst cases have the same growth. `find_max` (always `n − 1` comparisons) is `Θ(n)`; `has_duplicate` is not `Θ` of anything.

> **Why "O = worst case" breaks**
>
> If `O` meant "worst case", then "the best case of `has_duplicate` is `O(1)`" would be a contradiction in terms. It is a true and useful statement. And "linear search's worst case is `Ω(n)`" is a lower bound on a worst case: it says that some input of each size really does force `n` comparisons. Lower bounds on worst cases are how we prove an algorithm cannot be improved.

So when someone says "binary search is `O(log n)`", they mean "its worst case is `Θ(log n)`" (and therefore every input is `O(log n)`). In industry, "`O`" is very often used to mean `Θ` of the worst case. That usage is fine in conversation; just be ready to be precise when precision is asked for.

## Several variables

When the work depends on several sizes, the definitions extend naturally: `f(n, m) ∈ O(g(n, m))` if `f ≤ c · g` whenever *all* the variables are at least some threshold. In practice you just keep every variable that matters:

Do not collapse `n` and `m` into one variable unless the problem says they are equal.

| Code | Complexity | Why not simpler? |
| --- | --- | --- |
| loop over `a`, then loop over `b` | `O(n + m)` | either list can be the long one |
| for each of `n` queries, scan a list of `m` | `O(nm)` | `m` might be 5 or `10⁶` |
| for each of `n` items, binary search a sorted list of `m` | `O(n log m)` | the log is of the *searched* size |
| sort `n` strings, each of length at most `k` | `O(k · n log n)` | `O(n log n)` comparisons, and comparing two strings can take up to `k` character checks |
| BFS over a graph | `O(V + E)` | sparse and dense graphs differ hugely |

Writing `O(n²)` for a nested loop over two different lists is a common interview slip: it hides the fact that making one list small makes the algorithm fast.

## Theory versus practice: what the notation hides

Asymptotic notation deliberately throws away two things, the constant `c` and the threshold `n₀`, and both can matter in practice.

**Constants and crossovers.** Suppose a simple algorithm does `n²` steps and a clever one does `100 n log₂ n`. The clever one is asymptotically better: `n log n ∈ o(n²)`. But it only does less work once `n² > 100 n log₂ n`, which first happens at `n = 997` (*The code* computes it). Below that, the "worse" algorithm is faster. This is why real sorting libraries, Python's included, switch to a simple quadratic method for short runs of a few dozen elements.

**Late thresholds.** "Eventually" can mean "beyond any input you will see". `(log₂ n)³ ∈ o(√n)`, yet `(log₂ n)³` is the *larger* of the two for every `n` from about 10 up to `6 × 10⁸`. And comparing `n¹⁰⁰` with `1.01ⁿ` is meaningless in practice: the crossover is at `n ≈ 117,000`, where both are about `10⁵⁰⁷` steps and neither would ever finish. Some algorithms with the best known asymptotic bounds (for multiplying matrices, for instance) have constants so large that they are never used; they are sometimes called *galactic* algorithms.

**What stays true.** For the input sizes of interview problems and most real systems (`10⁵` and up), growth rate dominates: no constant factor rescues `n²` against `n log n` at `n = 10⁶`. The practical rule: use asymptotics to choose the *family* of algorithm, then constants, measurements and memory behaviour to choose within it.

## Comparing growth with limits; little o and little ω

*Advanced/Optional*

Finding witnesses by hand gets tedious for functions like `n log n` against `n^1.5`. Limits do it mechanically. If the limit `L = lim (n→∞) f(n)/g(n)` exists (possibly `∞`), then:

| Limit of `f/g` | Conclusion |
| --- | --- |
| `L = 0` | `f ∈ o(g)`: so `f ∈ O(g)` but `f ∉ Ω(g)` |
| `0 < L < ∞` | `f ∈ Θ(g)` |
| `L = ∞` | `f ∈ ω(g)`: so `f ∈ Ω(g)` but `f ∉ O(g)` |

> **Why the middle row holds**
>
> If `f/g → L` with `0 < L < ∞`, then by the definition of a limit (with tolerance `L/2`) there is an `n₀` such that `L/2 ≤ f(n)/g(n) ≤ 3L/2` for all `n ≥ n₀`. Multiply by `g(n)`: `(L/2) g ≤ f ≤ (3L/2) g`. That is `Θ` with `c₁ = L/2`, `c₂ = 3L/2`. ∎ The other rows are similar.

**Little o** is the strict version of `O`: `f ∈ o(g)` if for **every** `c > 0` there is an `n₀` with `f(n) ≤ c · g(n)` for all `n ≥ n₀`, which (for positive `g`) is the same as `f/g → 0`. "`f` grows strictly slower than `g`." **Little ω** is the strict version of `Ω`. Note the change of quantifier: `O` needs *some* `c`, `o` needs *every* `c`.

**Examples.** `lim (log n)/n = 0` by L'Hôpital's rule (differentiate both: `(1/(n ln 2))/1 → 0`), so `log n ∈ o(n)`, and multiplying by `n`, `n log n ∈ o(n²)`. Similarly `nᵏ / bⁿ → 0` for `b > 1` (apply L'Hôpital `k` times; the numerator becomes a constant while the denominator stays `bⁿ (ln b)ᵏ`), which proves "any exponential beats any polynomial".

> **When the limit does not exist**
>
> The test is sufficient, not necessary. `f(n) = n(2 + sin n)` oscillates, so `f(n)/n = 2 + sin n` has no limit; yet `n ≤ f(n) ≤ 3n`, so `f ∈ Θ(n)` by the definition directly.
>
> Worse, some pairs are not comparable at all. Let `f(n) = n` for odd `n` and `n²` for even `n`. Then `f ∈ O(n²)` and `f ∈ Ω(n)`, but `f ∉ O(n)` (the even values) and `f ∉ Ω(n²)` (the odd values). So `f` is not `Θ` of `n`, of `n²`, or of anything in between. Unlike numbers, growth rates are not totally ordered.

## Average, expected and amortized time

*Advanced/Optional*

Three different ideas sound alike. Each answers "what does it usually cost?" in a different sense:

Only amortized bounds are worst-case guarantees; expected bounds hold for every input but only on average over randomness.

| Term | Averaged over | Guarantee | Example |
| --- | --- | --- | --- |
| **Average case** | a probability distribution of *inputs* | only if real inputs follow that distribution | linear search with a uniformly placed target: `(n + 1)/2` |
| **Expected time** | the algorithm's own *random choices*, for each fixed input | for **every** input, the mean over coin flips | quicksort with a random pivot: expected `O(n log n)` on any input ([Quick Sort](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md)) |
| **Amortized time** | a *sequence of operations*, no probability at all | the total for any `m` operations is at most `m ×` the amortized cost | `list.append`: amortized `O(1)`, although one append occasionally costs `O(n)` ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)) |

Hash-table lookups are usually quoted as "`O(1)` average": that is an average over the hash function's behaviour on the keys, and adversarial keys can push it to `O(n)`. [Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) treats this carefully.

## See it

*Interactive figure on the page: A lower bound. `f(n) = 3n² + 10n + 5` must stay **on or above** `c · n²` for every `n ≥ n₀`. With `c = 4` it fails from `n = 11` on, however large `n₀` is; lower `c` to 3 and it holds everywhere. Then try `g = n³`: no `c` works, because `f/n³ → 0`.*

```text
array: [1, 2, 1, 3, 5, 6, 4]
lo -> index 4
mid -> index 4
hi -> index 5
highlighted indexes: 4, 5
```

The mastery challenge (find a peak in `O(log n)`) midway: the search has narrowed to indices 4..5. Because `a[4] = 5 < a[5] = 6`, a peak must lie to the right of `mid`. Each step halves the range: `Θ(log n)` in the worst case.

## The code

### Listing 1: Searching for a counterexample to a witness

```python
def first_violation(f, g, c, n0, up_to=100_000):
    """First n in n0..up_to with f(n) > c * g(n), or None.
    A finite check: evidence for f in O(g), never a proof."""
    for n in range(n0, up_to + 1):
        if f(n) > c * g(n):
            return n
    return None

def f(n):
    return 3 * n * n + 10 * n + 5

def square(n):
    return n * n

def linear(n):
    return n

print(first_violation(f, square, 18, 1))     # None: (c, n0) = (18, 1) works
print(first_violation(f, square, 4, 1))      # 1: 4n^2 is too small at first
print(first_violation(f, square, 4, 11))     # None: (4, 11) works too
print(first_violation(f, linear, 1000, 1))   # 330: no c works for g(n) = n
```

- Lines 1–7: The definition of `O` says "`f(n) ≤ c · g(n)` for **every** `n ≥ n₀`". A computer can only check finitely many `n`, so this function looks for a counterexample up to a limit. Finding one disproves the witness; finding none is only evidence. The proof must come from algebra, as in the deep dive ([Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md): tests find bugs, arguments rule them out).
- Lines 9–16: The functions being compared, written as ordinary functions so they can be passed as arguments.
- Lines 18–20: The two witnesses proved in the text: `(18, 1)` and `(4, 11)`. With `c = 4` and `n₀ = 1`, the check fails immediately: `f(1) = 18 > 4`.
- Line 21: Against `g(n) = n`, even `c = 1000` fails, at `n = 330`: `f(330) = 330,005 > 330,000`. A bigger `c` only moves the failure further out, because `f(n)/n = 3n + 10 + 5/n` grows without bound.

### Listing 2: Best, worst and average case, measured

```python
def index_of(a, target):
    """Linear search that also reports its number of comparisons."""
    comparisons = 0
    for i in range(len(a)):
        comparisons += 1
        if a[i] == target:
            return i, comparisons
    return -1, comparisons

def has_duplicate(a):
    comparisons = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            comparisons += 1
            if a[i] == a[j]:
                return True, comparisons
    return False, comparisons

n = 1000
a = list(range(n))
costs = [index_of(a, t)[1] for t in a]          # the target at every position
print(min(costs), max(costs), sum(costs) / n)    # 1 1000 500.5
print(index_of(a, -7)[1])                        # 1000: absent is a worst case too

print(has_duplicate([5, 5] + list(range(n - 2))))   # (True, 1): best case
print(has_duplicate(list(range(n))))                # (False, 499500): worst case
```

- Lines 1–8: Linear search, instrumented: it returns the comparison count with the answer, so we can measure each case instead of arguing about it.
- Lines 10–17: The pair search from the deep dive, instrumented the same way.
- Lines 19–22: Put the target at each of the `n` positions in turn. The minimum over positions is the best case (1), the maximum is the worst case (`n`), and the plain mean is the average case **under the uniform assumption**: `500.5 = (n + 1)/2`, matching the formula.
- Line 23: An absent target also costs `n` comparisons. The worst case is a maximum over *all* inputs of size `n`, including these.
- Lines 25–26: Same `n`, wildly different costs: 1 comparison when the first two elements match, `n(n − 1)/2 = 499,500` when nothing matches. This algorithm has no single `Θ` running time, only a `Θ(1)` best case and a `Θ(n²)` worst case.

### Listing 3: Where asymptotically better becomes actually better

```python
import math

def cost_simple(n):
    return n * n                      # a quadratic algorithm, small constant

def cost_clever(n):
    return 100 * n * math.log2(n)     # an n log n algorithm, big constant

n = 2
while cost_simple(n) <= cost_clever(n):
    n += 1
print(n)                              # 997

for size in [10, 100, 1000, 10**6]:
    print(size, round(cost_clever(size) / cost_simple(size), 3))
# 10 33.219       the clever one does 33x more work
# 100 6.644
# 1000 0.997      about even
# 1000000 0.002   the clever one does 500x less work
```

- Lines 3–7: Two cost models. Asymptotically, `100 n log₂ n ∈ o(n²)`: the second is strictly better. The factor 100 stands for everything the notation ignores: more complicated code, more memory traffic, function-call overhead.
- Lines 9–12: Find the first size where the quadratic algorithm does more work. It is 997: for every smaller `n ≥ 2`, the "worse" algorithm wins.
- Lines 14–19: The ratio of the two costs. At `n = 10` the clever algorithm is 33 times slower; at a million it is 500 times faster, and the gap keeps growing. Asymptotics tell you who wins for large `n`; the constants tell you where "large" starts.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Linear search | `Θ(1)` | `Θ(n)`: `(n + 1)/2` if present and uniform | `Θ(n)` | `O(1)` | Best: target first. Worst: last or absent, `n` comparisons. Average: the arithmetic series over `n` equally likely positions. |
| `has_duplicate` (all pairs, early exit) | `Θ(1)` | – | `Θ(n²)` | `O(1)` | Best: `a[0] == a[1]`. Worst: no duplicates, all `n(n − 1)/2` pairs. So the running time is `O(n²)` and `Ω(1)`, but not `Θ` of anything. |
| Binary search | `Θ(1)` | `Θ(log n)` | `Θ(log n)` | `O(1)` | Best: the first middle element matches. Worst: the range halves until empty, `⌊log₂ n⌋ + 1` steps ([Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)). |
| `find_max` | `Θ(n)` | `Θ(n)` | `Θ(n)` | `O(1)` | Always exactly `n − 1` comparisons: no early exit. Best = worst, so the running time is simply `Θ(n)`. |
| `is_sorted` with early exit | `Θ(1)` | – | `Θ(n)` | `O(1)` | Stops at the first descent (`a[0] > a[1]` costs one comparison); a sorted list needs all `n − 1`. |
| Min and max by pairs (hard problem) | `Θ(n)` | – | `Θ(n)` | `O(1)` | About `3n/2` comparisons on every input, against `2n − 2` for two separate scans: same `Θ`, different constant. |
| Staircase search in a sorted `r × c` matrix | `Θ(1)` | – | `Θ(r + c)` | `O(1)` | Each step discards a whole row or column, so at most `r + c − 1` steps. |

Every entry is a tight bound on one *case*. To state the running time of an algorithm in one breath, give the worst case: "`O(n²)` worst case". To claim `Θ` for the algorithm as a whole, best and worst must match, as for `find_max`.

## Worked examples

### Proving 5n + 20 ∈ Θ(n)

Give witnesses showing `5n + 20 ∈ O(n)` and `5n + 20 ∈ Ω(n)`, and conclude.

**Step 1.** **Write down what is needed.** Upper: `c`, `n₀` with `5n + 20 ≤ c · n` for all `n ≥ n₀`. Lower: `c`, `n₀` with `5n + 20 ≥ c · n` for all `n ≥ n₀`.

**Step 2.** **Upper bound, first witness.** For `n ≥ 1`, `20 ≤ 20n`, so `5n + 20 ≤ 25n`. Witness `(25, 1)`.

**Step 3.** **Upper bound, second witness.** Trade a smaller `c` for a larger `n₀`: for `n ≥ 20`, `20 ≤ n`, so `5n + 20 ≤ 6n`. Witness `(6, 20)`. Both are valid; either proves the claim.

**Step 4.** **Lower bound.** `20 ≥ 0`, so `5n + 20 ≥ 5n` for all `n ≥ 0`. Witness `(5, 0)`.

**Step 5.** **Conclude.** `5n ≤ 5n + 20 ≤ 25n` for all `n ≥ 1`, so `5n + 20 ∈ Θ(n)` with `c₁ = 5`, `c₂ = 25`, `n₀ = 1`. ∎

**Takeaway:** For an upper bound, enlarge each term to a multiple of `g`; for a lower bound, drop non-negative terms. Then read off `c` and `n₀`.

### A lower bound that needs a threshold

Prove that `n²/2 − 3n ∈ Θ(n²)`. (The negative term makes the lower bound the interesting half.)

**Step 1.** **Upper bound.** Dropping the negative term only increases the value: `n²/2 − 3n ≤ n²/2` for all `n ≥ 0`. So `c₂ = ½`.

**Step 2.** **Lower bound: what goes wrong without a threshold.** At `n = 4` the function is `8 − 12 = −4`. No positive `c` makes `−4 ≥ c · 16`. So the bound can only hold *eventually*: we need `n₀`.

**Step 3.** **Make the negative term small relative to `n²`.** Aim for `n²/2 − 3n ≥ n²/4`. Rearranging: `n²/4 ≥ 3n`, that is `n ≥ 12` (dividing by `n > 0`).

**Step 4.** **Conclude.** For every `n ≥ 12`: `¼ n² ≤ n²/2 − 3n ≤ ½ n²`. Witness `c₁ = ¼`, `c₂ = ½`, `n₀ = 12`. Check at `n = 12`: `72 − 36 = 36 = 144/4`. ✓ ∎

**Step 5.** **Why the function was negative at all.** Running times are never negative, but formulas from analysis can be for tiny `n` (or describe something else, like a profit). The definitions only care about `n ≥ n₀`, which is exactly what lets us ignore such small cases.

**Takeaway:** To lower-bound a sum with negative terms, give up part of the leading term (here half of it) to absorb them, and solve for the `n₀` where that works.

### Six claims: true or false, with proof

Decide each, with a witness or a disproof: (a) `n log₂ n ∈ O(n²)`; (b) `2ⁿ⁺¹ ∈ Θ(2ⁿ)`; (c) `4ⁿ ∈ O(2ⁿ)`; (d) `log₂(n²) ∈ Θ(log₂ n)`; (e) `√n ∈ O(log₂ n)`; (f) `2ⁿ ∈ Ω(n³)`.

**Step 1.** **(a) True.** `log₂ n ≤ n` for all `n ≥ 1` (a number is larger than its number of halvings). Multiply by `n`: `n log₂ n ≤ n²`. Witness `(1, 1)`. It is not tight: `n log n ∈ o(n²)`.

**Step 2.** **(b) True.** `2ⁿ⁺¹ = 2 · 2ⁿ`, a constant multiple: `c₁ = c₂ = 2`. A constant *added* to an exponent is a constant factor.

**Step 3.** **(c) False.** Suppose `4ⁿ ≤ c · 2ⁿ` for all `n ≥ n₀`. Divide by `2ⁿ`: `2ⁿ ≤ c` for all `n ≥ n₀`, impossible since `2ⁿ` is unbounded. A constant *multiplying* the exponent (`4ⁿ = 2²ⁿ`) is not a constant factor.

**Step 4.** **(d) True.** `log₂(n²) = 2 log₂ n` by the power rule ([Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)), a constant multiple. Squaring inside a log only doubles it.

**Step 5.** **(e) False.** Suppose `√n ≤ c · log₂ n` for all `n ≥ n₀`. Try `n = 4ᵏ`: `√n = 2ᵏ` and `log₂ n = 2k`, so we would need `2ᵏ ≤ 2ck` for all large `k`. But `2ᵏ/k` is unbounded (exponential beats linear), so some large `k` breaks it. Any power of `n` beats any log.

**Step 6.** **(f) True**, although small cases disagree: `2ⁿ < n³` for `2 ≤ n ≤ 9` (`2⁹ = 512 < 729`), but `2¹⁰ = 1024 ≥ 1000`, and from `n = 10` on, `2ⁿ` doubles while `n³` grows by the factor `((n + 1)/n)³ ≤ 1.1³ < 2`. So `2ⁿ ≥ n³` for all `n ≥ 10` (by induction): witness `(1, 10)`.

**Takeaway:** Disproofs divide by `g` and show the ratio is unbounded; proofs bound the ratio. Exponents and logs need care: constants added to an exponent are factors, constants multiplying it are not, and powers inside a log become factors.

### Untangling bounds and cases for binary search

Binary search on a sorted list of length `n` makes between 1 and `⌊log₂ n⌋ + 1` loop iterations. For each statement, decide whether it is true, and why: (1) binary search is `O(log n)`; (2) binary search is `Θ(log n)`; (3) its best case is `Θ(1)`; (4) its worst case is `Ω(log n)`; (5) its running time is `Ω(log n)`; (6) no algorithm that only compares elements can beat its worst case.

**Step 1.** **(1) True.** With no case named, it means every input. Every input takes at most `⌊log₂ n⌋ + 1 ≤ 2 log₂ n` iterations for `n ≥ 2`, so the running time is `O(log n)`.

**Step 2.** **(2) False as stated, true for the worst case.** "The running time is `Θ(log n)`" would require every input to take at least `c · log n` steps, but finding the target at the first middle takes 1. The correct statement is "its worst case is `Θ(log n)`". In conversation people say (2) and mean exactly that, which is acceptable once you know the difference.

**Step 3.** **(3) True.** The target is at the first middle position: one iteration, for every `n`.

**Step 4.** **(4) True.** For each `n` there is an input (an absent target, for example) that forces `⌊log₂ n⌋ + 1` iterations, since each iteration only halves the candidate range. So `T_worst(n) ≥ log₂ n`: a lower bound on the worst case.

**Step 5.** **(5) False.** The best case is constant, so not every input costs `Ω(log n)`. Compare with (4): a lower bound on the *worst* case says *some* input is slow; a lower bound on the *running time* says *every* input is slow.

**Step 6.** **(6) True** (proof sketch). Each comparison has at most three outcomes (`<`, `=`, `>`), so `k` comparisons distinguish at most `3ᵏ` outcomes. An algorithm must distinguish `n + 1` answers (each index or "absent"), so some input needs `k ≥ log₃(n + 1)` comparisons. That is a lower bound `Ω(log n)` on the worst case of **every** comparison-based search: a lower bound on a *problem*, not on one algorithm. [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md) uses the same counting argument to prove that comparison sorting needs `Ω(n log n)`.

**Takeaway:** Ask two questions about every complexity claim: which function is being bounded (best, worst, average, or all inputs), and what kind of bound it is (`O`, `Ω`, `Θ`). Lower bounds on worst cases are what prove optimality.

## Mistakes and edge cases

### "Big O means worst case; Ω means best case"

Bounds and cases are independent. The best case of linear search is `O(1)`; the worst case of linear search is `Ω(n)`. `O`/`Ω`/`Θ` say *how* you bound a function; best/worst/average say *which* function. Mixing them up leads to statements like "insertion sort is `Ω(n²)`", which is false (its best case is linear).

### "O(f) means exactly f"

`O` is an upper bound, so `n ∈ O(n²)` and `n ∈ O(2ⁿ)` are both true. For "exactly this growth", the symbol is `Θ`. In casual talk `O` is often used for `Θ`; in proofs, exams and precise discussions, use the right one.

### Letting the constant depend on n

"`n² ≤ c · n`, take `c = n`" proves nothing: `c` must be a single number fixed before `n` varies. The same mistake hides in "each iteration is `O(1)`, and there are `O(n)` of them, so `O(1) · O(n) …`" when the "constant" per iteration secretly grows with `n`.

### Treating "=" in f = O(g) as equality

`n = O(n²)` and `n² = O(n²)` do not imply `n = n²`. The "=" is a one-way "is a member of". Write `∈` when it matters, and never flip the sides: "`O(n²) = n`" is meaningless.

### Dropping constants inside exponents

`2²ⁿ = 4ⁿ` is not `Θ(2ⁿ)`, and `n^(2k)` is not `Θ(nᵏ)`. Constants can be dropped as *factors* (and log bases are factors), but not from inside an exponent. Adding a constant to an exponent (`2ⁿ⁺³ = 8 · 2ⁿ`) is fine.

### "Average case" means "expected time"

Average case averages over an assumed *input distribution*; expected time averages over the algorithm's *own random choices* and holds for every input. Randomized quicksort is expected `O(n log n)` on every input; deterministic quicksort is average `O(n log n)` only if inputs are random orderings. [Advanced]

### Small n and the threshold

Asymptotic claims say nothing about `n < n₀`. `2ⁿ < n³` for `2 ≤ n ≤ 9`; `n²` beats `100 n log n` below 997. For tiny inputs, measure; do not argue from Big-O.

### Not saying which case, or which variables

Say "`O(n log n)` worst case, `O(n)` extra space", "`O(1)` average, `O(n)` worst case for the hash lookups", "`O(r + c)` for an `r × c` matrix". Precision costs a few words and prevents the follow-up question "is that the worst case?"

## Summary

- `f ∈ O(g)`: **exists** `c > 0`, `n₀` with `f(n) ≤ c · g(n)` for all `n ≥ n₀`. Upper bound, up to a constant, eventually. `(c, n₀)` is a **witness**; it is not unique.
- `f ∈ Ω(g)`: eventually `f ≥ c · g`. `f ∈ Θ(g)`: eventually `c₁ g ≤ f ≤ c₂ g`, i.e. both `O` and `Ω`. `f ∈ O(g) ⟺ g ∈ Ω(f)`.
- Prove with a witness (enlarge terms for `O`, drop non-negative terms for `Ω`); disprove by contradiction: `f/g` unbounded means no `c` works. `c` may never depend on `n`.
- Rules: constant factors vanish; `f + g ∈ Θ(max(f, g))`; products multiply; transitivity; degree-`d` polynomial `∈ Θ(nᵈ)`; log bases are constant factors; exponential bases are not (`4ⁿ ∉ O(2ⁿ)`, `2ⁿ⁺¹ ∈ Θ(2ⁿ)`).
- Hierarchy: `1 < log n < (log n)ᵏ < n^ε < n < n log n < nᵏ < bⁿ < n! `. Every power beats every log; every exponential beats every polynomial, eventually.
- **Cases** are functions: worst = max over inputs of size `n`, best = min, average = mean under a stated distribution. Linear search: 1, `n`, `(n + 1)/2`.
- **Bounds and cases are independent.** "The running time is `O(f)`" = worst case `O(f)`; "is `Ω(f)`" = best case `Ω(f)`; a single `Θ` only when best and worst match.
- Keep every variable: `O(n + m)`, `O(n log m)`, `O(r + c)`. Do not collapse to `n`.
- Notation hides `c` and `n₀`: `n²` beats `100 n log n` below `n = 997`. Use growth to pick the family, measurements to pick within it.
- [Advanced] Limit test: `f/g → 0` ⇒ `o`; positive constant ⇒ `Θ`; `∞` ⇒ `ω`. Growth rates are not totally ordered. Average (inputs) ≠ expected (coin flips) ≠ amortized (sequences).

### Templates

#### Shape of a Big-O proof

```text
Claim:   f(n) in O(g(n))
Choose:  n0 = ...        (often 1)
Bound:   for n >= n0, each term of f is <= (constant) * g(n)
Add:     f(n) <= (sum of constants) * g(n) = c * g(n)
So (c, n0) is a witness.
```

#### Shape of a disproof

```text
Claim:   f(n) not in O(g(n))
Assume:  f(n) <= c * g(n) for all n >= n0
Divide:  f(n) / g(n) <= c for all n >= n0
Break:   f(n) / g(n) is unbounded, so pick n >= n0 with f(n) / g(n) > c
Contradiction.
```

## Practice problems

### Best, worst and average of linear search

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/#pr-asymptotic-notation-search-stats

Linear search scans a list of `n` distinct items from the front and makes one comparison per item until it finds the target. Write `search_stats(n)` that returns a tuple `(best, worst, average)`: the fewest, the most and the mean number of comparisons, over the `n` equally likely positions of a target that is present. `n ≥ 1`.

#### Examples

```text
n = 4
=> (1, 4, 2.5)

n = 1
=> (1, 1, 1.0)
```

- Positions 0..3 cost 1, 2, 3, 4 comparisons; the mean is 10/4.

#### Constraints

- `1 ≤ n ≤ 10⁹`

#### Hints

1. How many comparisons does a target at index `i` (0-based) cost?
2. The costs are `1, 2, …, n`. Which series gives their sum?
3. The mean is `(1 + … + n)/n = (n + 1)/2`.

#### Brute force

Simulate a search for every position and collect the counts.

```python
def search_stats(n):
    costs = []
    for target in range(n):          # the target is at index target
        comparisons = 0
        for i in range(n):
            comparisons += 1
            if i == target:
                break
        costs.append(comparisons)
    return (min(costs), max(costs), sum(costs) / n)
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Use the formulas: best 1, worst `n`, average `(n + 1)/2`.

```python
def search_stats(n):
    return (1, n, (n + 1) / 2)
```

Time: `O(1)`. Space: `O(1)`.

#### Why it works

A target at index `i` is found on the `(i + 1)`-th comparison, so the costs over the `n` positions are exactly `1, 2, …, n`. The minimum is 1 (index 0), the maximum is `n` (the last index), and with each position having probability `1/n` the mean is `(1/n) · n(n + 1)/2 = (n + 1)/2`.

So `T_best(n) ∈ Θ(1)`, `T_worst(n) ∈ Θ(n)` and `T_avg(n) ∈ Θ(n)`: the average is half the worst case, the same growth. The average depends on the assumption; if the target might be absent, it changes (to `(3n + 1)/4` when absence has probability ½).

### Is it sorted? Bound each case

- Level: easy
- On the page: https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/#pr-asymptotic-notation-is-sorted

Write `is_sorted(a)` that returns whether `a` is in non-decreasing order. Then give a tight bound for its best case and for its worst case, and compare with the one-liner `a == sorted(a)`.

#### Examples

```text
a = [1, 2, 2, 5]
=> True

a = [9, 1, 2, 3]
=> False

a = []
=> True
```

- An early-exit version answers after one comparison.

#### Constraints

- `0 ≤ len(a) ≤ 10⁶`

#### Hints

1. A list is sorted exactly when every adjacent pair is in order.
2. As soon as one pair `a[i - 1] > a[i]` is out of order, the answer is known.
3. Best case: the first pair is out of order. Worst case: the list is sorted, so every pair must be checked.

#### Brute force

Sort a copy and compare.

```python
def is_sorted(a):
    return a == sorted(a)
```

Time: `O(n log n)` worst case (Python's sort is `O(n)` on already-sorted input); always `Ω(n)`, because it copies the whole list. Space: `O(n)` for the sorted copy.

#### Optimized solution

Check adjacent pairs and stop at the first one out of order.

```python
def is_sorted(a):
    for i in range(1, len(a)):
        if a[i - 1] > a[i]:
            return False
    return True
```

Time: best `Θ(1)`, worst `Θ(n)`. Space: `O(1)`.

#### Why it works

**Correctness.** Non-decreasing order is defined by the adjacent pairs: if every `a[i - 1] <= a[i]`, chaining the inequalities gives `a[i] <= a[j]` for all `i < j`. The loop invariant is "`a[:i]` is sorted" ([Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)); the first out-of-order pair is a counterexample, so returning `False` there is right.

**Cases.** Best case (`n ≥ 2`, `a[0] > a[1]`): one comparison, `Θ(1)`. Worst case (a sorted list): `n − 1` comparisons, `Θ(n)`. So the running time is `O(n)` and `Ω(1)`; it is not `Θ(n)` as a statement about all inputs.

**The one-liner** is never better: it copies and sorts even when the first two elements already decide the answer, so even its best case is `Ω(n)`, and it uses `O(n)` extra memory. Same answer, worse best case, worse worst case.

### Duplicate within distance k

- Level: medium
- Patterns: Sliding window, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/#pr-asymptotic-notation-nearby-duplicate

Return `True` if there are two indices `i ≠ j` with `a[i] == a[j]` and `|i − j| ≤ k`, and `False` otherwise. State the complexity of your solutions in terms of **both** `n` and `k`.

#### Examples

```text
a = [1, 2, 3, 1], k = 3
=> True

a = [1, 0, 1, 1], k = 1
=> True

a = [1, 2, 3, 1, 2, 3], k = 2
=> False
```

- Indices 0 and 3.
- Indices 2 and 3.
- Equal values are always 3 apart.

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `0 ≤ k ≤ 10⁵`

#### Hints

1. The direct method compares each index with the next `k` indices. What is its cost, as a function of `n` and `k`? When is that fine, and when is it not?
2. At index `i`, the only partners that matter are the previous `k` values. Keep exactly those in a set.
3. After adding `a[i]`, if the set holds more than `k` values, remove `a[i - k]`, the one that just left the window.

#### Brute force

Compare each element with the next `k` elements.

```python
def contains_nearby_duplicate(a, k):
    n = len(a)
    for i in range(n):
        for j in range(i + 1, min(i + k, n - 1) + 1):
            if a[i] == a[j]:
                return True
    return False
```

Time: `O(n · min(n, k))`. Space: `O(1)`.

#### Optimized solution

Slide a window of the last `k` values, stored in a set.

```python
def contains_nearby_duplicate(a, k):
    window = set()                 # the values a[i-k .. i-1]
    for i, x in enumerate(a):
        if x in window:
            return True
        window.add(x)
        if len(window) > k:
            window.remove(a[i - k])
    return False
```

Time: `O(n)` on average, independent of `k`. Space: `O(min(n, k))`.

#### Why it works

**Invariant:** at the start of iteration `i`, `window` is exactly the set of values in `a[max(0, i − k) : i]`, and they are all distinct. A duplicate within distance `k` that ends at `i` exists exactly when `a[i]` is in that range, which the `in` test checks. If it is absent, `a[i]` is added; the window then covers `a[max(0, i − k) : i + 1]`, which has more than `k` elements only when `a[i - k]` is in it, so removing `a[i - k]` restores the invariant for `i + 1`. (Distinctness is what makes `len(window)` the window length.)

**Two variables.** The brute force is `O(n · min(n, k))`. For `k = 3` that is linear and perfectly fine; for `k = n` it is quadratic. Writing just "`O(n²)`" would hide that. The window version is `O(n)` average for every `k`, at the price of `O(min(n, k))` memory. With `k = 0`, the set is emptied every step and the answer is always `False`, as it should be (`i ≠ j` is impossible at distance 0).

### Minimum and maximum in 3n/2 comparisons

- Level: hard
- On the page: https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/#pr-asymptotic-notation-min-max

Write `min_max(a)` that returns `(smallest, largest)` for a non-empty list, using at most `⌈3n/2⌉ − 2` comparisons between elements (two separate scans use `2n − 2`).

Both versions are `Θ(n)`. Explain why the improvement is still worth something, and why no algorithm can be `o(n)`.

#### Examples

```text
a = [3, 1, 4, 1, 5]
=> (1, 5)

a = [7]
=> (7, 7)

a = [9, 2, 8, 3]
=> (2, 9)
```

#### Constraints

- `1 ≤ n ≤ 10⁶`

#### Hints

1. Two scans compare every element with the current minimum *and* the current maximum: 2 comparisons per element.
2. Take the elements two at a time. One comparison tells you which of the pair is smaller.
3. The smaller of a pair can only be the new minimum, and the larger can only be the new maximum. That is 3 comparisons per 2 elements.
4. Start with the first element (odd `n`) or the first pair (even `n`) so the rest splits into pairs.

#### Brute force

One scan for the minimum, one for the maximum.

```python
def min_max(a):
    lo = hi = a[0]
    for x in a[1:]:
        if x < lo:
            lo = x
    for x in a[1:]:
        if x > hi:
            hi = x
    return lo, hi
```

Time: `Θ(n)`: `2n − 2` comparisons. Space: `O(n)` for the slices (use indices to make it `O(1)`).

#### Optimized solution

Process pairs: order the pair with one comparison, then compare the smaller with the minimum and the larger with the maximum.

```python
def min_max(a):
    n = len(a)
    if n % 2 == 1:
        lo = hi = a[0]
        start = 1
    else:
        lo, hi = (a[0], a[1]) if a[0] < a[1] else (a[1], a[0])
        start = 2
    for i in range(start, n - 1, 2):
        x, y = a[i], a[i + 1]
        if x > y:
            x, y = y, x            # now x <= y
        if x < lo:
            lo = x
        if y > hi:
            hi = y
    return lo, hi
```

Time: `Θ(n)`: `⌈3n/2⌉ − 2` comparisons. Space: `O(1)`.

#### Why it works

**Correctness. Invariant:** before each pair, `lo` and `hi` are the minimum and maximum of `a[:i]`. Initialization covers `a[:1]` or `a[:2]`. For a pair with `x ≤ y`: the new minimum of `a[:i+2]` is `min(lo, x, y) = min(lo, x)` because `x ≤ y`, and the new maximum is `max(hi, y)` for the same reason. After the loop, `i` has reached `n` (the starts were chosen so that `n − start` is even), so `a[:n]` is covered.

**Counting.** Odd `n`: `(n − 1)/2` pairs × 3 = `(3n − 3)/2`. Even `n`: 1 for the first pair plus `(n − 2)/2 × 3` = `3n/2 − 2`. Both equal `⌈3n/2⌉ − 2`. For `n = 10⁶` that is `1.5 × 10⁶` comparisons against `2 × 10⁶`: 25% fewer. Same `Θ(n)`, better constant. When comparisons are expensive (comparing long strings, or a network call), constants are money.

**Lower bounds.** No algorithm is `o(n)`: an element that is never examined could be the maximum (an adversary can make it so), so every element must be looked at, `Ω(n)`. In fact a sharper adversary argument shows that `⌈3n/2⌉ − 2` comparisons are necessary, so this algorithm is exactly optimal; that proof is beyond this chapter.

### Search a row- and column-sorted matrix

- Level: interview
- Patterns: Matrix traversal, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/#pr-asymptotic-notation-sorted-matrix

An `r × c` matrix has each row sorted left to right and each column sorted top to bottom. Return whether `target` occurs in it. Compare three approaches by their complexity in `r` and `c`.

#### Examples

```text
matrix = [[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]], target = 5
=> True

same matrix, target = 15
=> False
```

#### Constraints

- `0 ≤ r, c ≤ 300`
- Rows and columns non-decreasing.

#### Hints

1. Scanning every cell is `O(rc)`. Binary searching every row is `O(r log c)`. Can you use the column order too?
2. Look at the top-right corner. Everything to its left in that row is smaller; everything below it in that column is larger.
3. If the corner is larger than the target, the whole column can be discarded. If smaller, the whole row. Each step discards a row or a column.

#### Brute force

Check every cell.

```python
def search_matrix(matrix, target):
    for row in matrix:
        for x in row:
            if x == target:
                return True
    return False
```

Time: `O(rc)`. Space: `O(1)`.

#### Optimized solution

Staircase search from the top-right corner: each comparison discards a row or a column.

```python
def search_matrix(matrix, target):
    if not matrix or not matrix[0]:
        return False
    row, col = 0, len(matrix[0]) - 1
    while row < len(matrix) and col >= 0:
        x = matrix[row][col]
        if x == target:
            return True
        if x > target:
            col -= 1        # everything below x in this column is >= x > target
        else:
            row += 1        # everything left of x in this row is <= x < target
    return False
```

Time: `O(r + c)` worst case. Space: `O(1)`.

#### Why it works

**Invariant:** if the target is in the matrix, it lies in rows `row..r-1` and columns `0..col`. Initially that is the whole matrix. If `x > target`, every entry below `x` in column `col` is `≥ x >` target (columns sorted), so column `col` can be dropped. If `x < target`, every entry left of `x` in row `row` is `≤ x <` target (rows sorted), so the row can be dropped. When the region is empty, the target is absent.

**Complexity.** `row` only increases (at most `r` times) and `col` only decreases (at most `c` times), so there are at most `r + c − 1` iterations: `O(r + c)`. For `r = c = 300`: about 600 steps, against 90,000 for the scan and about `300 × 9 = 2,700` for row-by-row binary search.

**Which is best depends on the shape.** If `r = 1` and `c = 10⁶`, the staircase is `O(c)` but one binary search is `O(log c)`; then `O(r log c)` wins. Saying "`O(r + c)` versus `O(r log c)`" in the interview, and noting that the better one depends on whether `r` is much smaller than `c`, is exactly the kind of precision this chapter is about.

Next chapter: [Space Complexity](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md)
