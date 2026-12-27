---
title: "Math You Need: Logs, Sums and Growth"
description: "The math you need for DSA, from scratch: exponents, logarithms, floors, arithmetic and geometric series, and counting. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/math-foundations/
chapter: 4
part: "Foundations"
label: Essential
prerequisites: []
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Math You Need: Logs, Sums and Growth

Exponents, logarithms, series and floors, from scratch.

Chapter 4 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Use the rules of **exponents**, know the powers of two by heart up to `2¹⁰`, and estimate any power of two with `2¹⁰ ≈ 10³`.
- Explain a **logarithm** three ways: the inverse of a power, the number of halvings from `n` down to 1, and (almost) the number of bits in `n`.
- Apply the log rules (product, quotient, power, change of base) and explain why the base of a log does not matter inside Big-O.
- Work with **floor** and **ceiling**, Python's `//` and `%` (including negative numbers), and count the integers in a range without off-by-one errors.
- Derive and use the **arithmetic series** `1 + 2 + … + n = n(n + 1)/2` and the **geometric series** `1 + r + … + rᵏ`, and recognise each one hiding inside a loop.
- Count pairs, subsets and orderings (`n(n − 1)/2`, `2ⁿ`, `n!`) and use them to judge whether a brute-force search is feasible.
- Rank the common growth rates from `1` to `n!`, and turn an input-size limit into a rough running-time estimate.
- Bound the **harmonic series** and `log(n!)`, two sums behind `O(n log n)` results. [Advanced]

## Introduction

Fold a sheet of paper in half, then in half again, and keep going. After 10 folds the stack is 1,024 sheets thick, about 10 cm. After 42 folds it would reach the Moon. Now run it backwards: start with a pile of a million pages and keep tearing it in half, keeping one half. After only 20 tears a single page is left.

Those two directions, *doubling* and *halving*, are the two halves of one idea: **exponents** and **logarithms**. They explain why binary search needs only about 30 looks to search a billion items, and why trying every subset of 60 items would outlast the universe. Together with a few **sums** that appear whenever loops are nested, they are nearly all the mathematics this course needs.

Nothing here assumes you remember school maths. Every rule is introduced from scratch, justified, and then tied straight to code you will see again and again. If some of it is familiar, read it anyway for the programming connections: the bugs in this area are rarely about the maths and almost always about rounding, off-by-one counts and floating-point numbers.

**Predict:** You halve 1,000,000 again and again, rounding down, until you reach 1. Roughly how many halvings does it take: about 20, about 1,000, or about 500,000?

**Answer:** 20. About **20** (exactly 19 with rounding down). Each halving cuts the remaining amount in half, and `2²⁰` is just over a million. The number of halvings is the **base-2 logarithm** of `n`, and it grows astonishingly slowly.

## Exponents: repeated multiplication

For a whole number `n ≥ 1`, the power `aⁿ` means `a` multiplied by itself `n` times: `2⁵ = 2 × 2 × 2 × 2 × 2 = 32`. The number `a` is the **base** and `n` is the **exponent**. In Python it is written `a ** n`.

Three rules follow directly from that definition. Each one is just counting how many copies of `a` are being multiplied:

The exponent rules, each justified by counting copies of the base.

| Rule | Why it holds | Example |
| --- | --- | --- |
| `aᵐ × aⁿ = aᵐ⁺ⁿ` | `m` copies of `a` followed by `n` more copies is `m + n` copies. | `2³ × 2⁴ = 2⁷ = 128` |
| `(aᵐ)ⁿ = aᵐⁿ` | `n` groups, each of `m` copies, is `m × n` copies. | `(2³)² = 2⁶ = 64` |
| `aᵐ / aⁿ = aᵐ⁻ⁿ` (for `m ≥ n`) | Dividing cancels `n` of the `m` copies. | `2⁷ / 2³ = 2⁴ = 16` |

Two definitions keep the rules working at the edges. `a⁰ = 1`, because `aⁿ / aⁿ` must equal both 1 and `aⁿ⁻ⁿ = a⁰`. And `a⁻ⁿ = 1 / aⁿ`, so `2⁻³ = 1/8`. Python agrees: `2 ** 0` is `1` and `2 ** -3` is `0.125`.

### Powers of two

Computers store everything in bits, so powers of two are everywhere: `k` bits can hold exactly `2ᵏ` different values, because each extra bit doubles the number of patterns. Learn the small ones by heart; the large ones you can rebuild from one approximation.

Powers of two worth knowing. `2¹⁰ ≈ 10³` turns any power of two into a power of ten.

| Power | Value | Where you meet it |
| --- | --- | --- |
| `2⁰ … 2⁵` | 1, 2, 4, 8, 16, 32 | tiny cases; worth knowing instantly |
| `2⁸` | 256 | values in one byte |
| `2¹⁰` | 1,024 ≈ one thousand | the anchor for every estimate below |
| `2¹⁶` | 65,536 | values in 16 bits |
| `2²⁰` | 1,048,576 ≈ one million | `(2¹⁰)² ≈ (10³)²` |
| `2³⁰` | ≈ 1.07 billion | about `10⁹` |
| `2³¹ − 1` | 2,147,483,647 | largest 32-bit signed integer |
| `2⁶³ − 1` | ≈ `9.2 × 10¹⁸` | largest 64-bit signed integer |

> **Estimating with 2¹⁰ ≈ 10³**
>
> Split the exponent into tens: `2³⁴ = 2⁴ × (2¹⁰)³ ≈ 16 × 10⁹`, about 17 billion (the exact value is 17,179,869,184). The error grows slowly, because `2¹⁰` is 2.4% more than `10³`, but for deciding whether something takes a second or a century it is plenty.

Exponential growth is the reason some algorithms are hopeless. Adding *one* to the exponent doubles the result. An algorithm that does `2ⁿ` steps takes twice as long for every single extra input item; going from `n = 30` to `n = 60` multiplies the work not by 2 but by about a billion.

## Logarithms: counting the halvings

A **logarithm** answers the question an exponent poses backwards. The exponent asks: what is `2⁵`? (32.) The logarithm asks: 2 to *what power* is 32? (5.) We write `log₂ 32 = 5`. In general:

```text
log_b(x) = y   exactly when   b^y = x
```

The logarithm base `b` of `x` is the exponent that turns `b` into `x`. Defined for `b > 0`, `b ≠ 1` and `x > 0`.

So `log₂ 8 = 3`, `log₂ 1 = 0` (because `2⁰ = 1`), `log₁₀ 1000 = 3`, and `log₂ 1024 = 10`. When `x` is not an exact power, the logarithm falls between whole numbers: `log₂ 37 ≈ 5.21`, because 37 lies between `2⁵ = 32` and `2⁶ = 64`.

### Three ways to read log₂ n

1. **Halvings.** `log₂ n` is how many times you can halve `n` before reaching 1. Each halving divides by 2, and dividing by 2 a total of `k` times divides by `2ᵏ`; we stop when `n / 2ᵏ = 1`, that is when `2ᵏ = n`.
2. **Doublings.** It is also how many times you must double 1 to reach `n`: the same equation read the other way.
3. **Bits.** A positive integer `n` written in binary has `⌊log₂ n⌋ + 1` digits (the `⌊ ⌋` means "round down", explained in the next section). So `log₂ n` is, give or take one, the number of bits needed to store `n`.

The first reading is the one algorithms use. Binary search halves the part of the list still to be searched on every look, so it needs about `log₂ n` looks. Any algorithm that repeatedly throws away a constant fraction of what remains, half or a third or 90%, takes a logarithmic number of rounds.

Logarithms grow extremely slowly. `log₂` of a thousand is about 10, of a million about 20, of a billion about 30, and of the number of atoms in the observable universe (about `10⁸⁰`) only about 266. For practical inputs, a `log n` factor is somewhere between 1 and 40.

### The log rules

Each log rule is an exponent rule read backwards. Here is the first one proved, to show the method. Suppose `log_b x = p` and `log_b y = q`, which means `b^p = x` and `b^q = y`. Then `xy = b^p × b^q = b^(p+q)` by the first exponent rule, so by the definition, `log_b(xy) = p + q`.

The log rules. Each follows from the matching exponent rule.

| Rule | Read it as | Example |
| --- | --- | --- |
| `log_b(xy) = log_b x + log_b y` | multiplying adds exponents | `log₂(8 × 4) = 3 + 2 = 5` |
| `log_b(x/y) = log_b x − log_b y` | dividing subtracts them | `log₂(64/4) = 6 − 2 = 4` |
| `log_b(xᵏ) = k · log_b x` | a power multiplies the exponent | `log₂(n³) = 3 log₂ n` |
| `log_b x = log_c x / log_c b` | change of base: divide by a constant | `log₁₀ n = log₂ n / log₂ 10 ≈ 0.301 log₂ n` |
| `log_b b = 1`, `log_b 1 = 0` | the edges | `log₂ 2 = 1` |

> **Why the base does not matter in Big-O**
>
> By the change-of-base rule, `log₁₀ n = log₂ n / log₂ 10`, and `log₂ 10 ≈ 3.32` is a fixed number. So logs in different bases differ only by a constant factor, and Big-O ignores constant factors ([Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) makes that precise). That is why complexities are written `O(log n)` with no base. When a base matters, as in an exact count of loop iterations, this course writes it.

You will also meet the **natural logarithm** `ln n`, which uses base `e ≈ 2.718`. It appears when sums are approximated with calculus (see *Harmonic series* below). In Python, `math.log2(x)`, `math.log10(x)` and `math.log(x)` (natural log) compute these, and `math.log(x, b)` uses any base. In computer science, an unlabelled "log" almost always means `log₂`.

## Floors, ceilings and integer division

Algorithms work on whole positions and whole counts, so fractions have to be rounded, and rounding is where off-by-one bugs live. Two roundings are used everywhere:

- **Floor** `⌊x⌋`: the largest integer that is `≤ x`. `⌊3.7⌋ = 3`, `⌊5⌋ = 5`, `⌊−3.5⌋ = −4`.
- **Ceiling** `⌈x⌉`: the smallest integer that is `≥ x`. `⌈3.2⌉ = 4`, `⌈5⌉ = 5`, `⌈−3.5⌉ = −3`.

Note the negative cases: floor always moves *down* the number line, towards minus infinity, not towards zero. That distinction matters in Python.

### Python's // and %

For integers, `a // b` is exactly `⌊a / b⌋`, computed without any floating-point number, so it is exact for integers of any size. The remainder `a % b` is defined so that this identity always holds:

```text
a == (a // b) * b + a % b
```

For `b > 0`, the remainder `a % b` is always in `0 … b − 1`, even when `a` is negative.

So `7 // 2` is `3` and `7 % 2` is `1`, while `-7 // 2` is `-4` (the floor of `−3.5`) and `-7 % 2` is `1` (because `−4 × 2 + 1 = −7`). Many other languages (C, Java, Go, JavaScript's `Math.trunc`) instead **truncate towards zero**, giving `−3` and `−1`. Python's `int(-7 / 2)` also truncates and gives `-3`. The `%` that never goes negative is what makes `i % n` safe for wrapping around a circular buffer, even when `i` is negative.

### Exact halving counts

Here is the precise version of "`log₂ n` halvings". Take the loop `while n > 1: n //= 2`. If `2ᵏ ≤ n < 2ᵏ⁺¹`, then halving and rounding down gives `2ᵏ⁻¹ ≤ ⌊n/2⌋ < 2ᵏ`: the value moves down exactly one "power-of-two band". After `k` halvings it is in the band `[1, 2)`, which contains only the integer 1, and the loop stops. Since `k = ⌊log₂ n⌋` exactly when `2ᵏ ≤ n < 2ᵏ⁺¹`, the loop runs exactly `⌊log₂ n⌋` times.

Python gives this number without floating point: `n.bit_length()` is the number of binary digits, `⌊log₂ n⌋ + 1` for `n ≥ 1`, so `n.bit_length() - 1` is `⌊log₂ n⌋`.

### Identities that save bugs

Small identities that turn rounding guesses into certainties.

| Fact | Use it for |
| --- | --- |
| `⌈a/b⌉ = ⌊(a + b − 1)/b⌋` for integers `a ≥ 0`, `b > 0`; in Python also `-(-a // b)` for any integer `a` | number of pages, batches or rows needed for `a` items, `b` per group |
| `⌊⌊n/a⌋/b⌋ = ⌊n/(ab)⌋` for integers `n ≥ 0` and `a, b > 0` | halving `j` times in a row equals `n // 2**j` |
| The integers `a, a + 1, …, b` number `b − a + 1` | inclusive ranges, like `lo..hi` in binary search |
| `range(a, b)` has `b − a` elements | half-open ranges: the end is excluded |
| The multiples of `d` in `1 … n` number `⌊n/d⌋` | counting, and the trailing-zeros problem in Practice |

> **Keep floats out of exact integer work**
>
> A Python float holds about 15 to 17 significant digits. `math.ceil(a / b)` first turns `a / b` into a float, and for `a` above about `2⁵³ ≈ 9 × 10¹⁵` the float can be off by one or more. Likewise `math.log(1000, 10)` returns `2.9999999999999996`, so `int(math.log(1000, 10))` is `2`, not `3`. Use `//`, `%`, `-(-a // b)`, `n.bit_length()` and `math.isqrt(n)` (exact integer square root) whenever the answer must be an exact integer.

## Sums: arithmetic and geometric series

When one loop runs inside another and the inner loop's length changes, the total work is a **sum**. Two kinds of sum cover almost every loop in this course. Mathematicians write sums with `Σ` (capital sigma, "add up"): `Σᵢ₌₁ⁿ i` means `1 + 2 + … + n`.

### The arithmetic series

```text
1 + 2 + 3 + … + n = n(n + 1) / 2
```

Check: `n = 4` gives `1 + 2 + 3 + 4 = 10 = 4 × 5 / 2`.

**Proof (Gauss's pairing).** Call the sum `S`. Write it forwards and backwards, then add the two lines column by column:

```text
  S =   1   +   2   + ... + (n-1) +   n
  S =   n   + (n-1) + ... +   2   +   1
 2S = (n+1) + (n+1) + ... + (n+1) + (n+1)     <- n columns, each n + 1
```

Every column adds to `n + 1`, and there are `n` columns, so `2S = n(n + 1)` and `S = n(n + 1)/2`. The product `n(n + 1)` is always even (one of two consecutive integers is even), so the result is a whole number and `n * (n + 1) // 2` is exact. [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) proves the same formula a second way, by induction.

The same pairing works for any **arithmetic series**, where each term is the previous one plus a fixed step: the sum is `(first + last) × count / 2`. For example `3 + 5 + 7 + … + 21` has `(21 − 3)/2 + 1 = 10` terms, so it is `(3 + 21) × 10 / 2 = 120`.

Why it matters: `n(n + 1)/2 = n²/2 + n/2`. Its biggest part is `n²/2`, so a loop whose inner part does `1, 2, …, n` steps does quadratic work, half as much as a full `n × n` grid of steps but still `O(n²)`.

### The geometric series

In a **geometric series**, each term is the previous one *multiplied* by a fixed ratio `r`:

```text
1 + r + r² + … + rᵏ = (rᵏ⁺¹ − 1) / (r − 1)     for r ≠ 1
```

Check: `r = 2`, `k = 3` gives `1 + 2 + 4 + 8 = 15 = (16 − 1)/1`.

**Proof.** Call the sum `S`. Multiplying by `r` shifts every term up one place: `rS = r + r² + … + rᵏ⁺¹`. Subtract the original: everything cancels except the last term of `rS` and the first term of `S`, so `rS − S = rᵏ⁺¹ − 1`, and dividing by `r − 1` gives the formula.

Two cases matter far more than the formula itself:

- **Doubling (`r = 2`):** `1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1`. The total is less than *twice the last term*. Half of everything is in the last term alone.
- **Halving (`r = 1/2`):** `n + n/2 + n/4 + … < 2n`. The total is less than *twice the first term*, however many terms there are. (Use the formula with `r = 1/2`: the sum of `1 + 1/2 + 1/4 + …` never reaches 2.)

> **Rule of thumb**
>
> A geometric series is about as big as its **largest term**: within a factor of `1/(1 − 1/r)` for `r > 1`, which is 2 when `r = 2`. So doubling or halving work across levels costs the same, in Big-O terms, as the biggest level alone. This one fact explains why a growing Python list has `O(1)` amortized `append` ([Chapter 13](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md)) and why building a heap takes `O(n)` rather than `O(n log n)`.

One more sum is worth recognising, without proof for now: `1² + 2² + … + n² = n(n + 1)(2n + 1)/6`, about `n³/3`. It is the work of three nested loops shaped like a pyramid. [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) proves it by induction as an exercise.

## Counting: pairs, subsets and orderings

A brute-force algorithm tries every candidate answer, so its cost is the number of candidates. Three counts cover most brute forces. All three come from one principle, the **product rule**: if a choice is made in steps, and step 1 has `a` options and step 2 has `b` options whatever step 1 chose, there are `a × b` outcomes.

The counts behind brute-force searches. `C(n, 2)` is the unordered-pair count.

| What you choose | How many | Why |
| --- | --- | --- |
| an ordered pair `(i, j)`, repeats allowed | `n²` | `n` choices for `i`, times `n` for `j` |
| an unordered pair {i, j} with `i ≠ j` | `n(n − 1)/2` | `n(n − 1)` ordered pairs with `i ≠ j`, and each unordered pair appears twice |
| a subset of `n` items | `2ⁿ` | each item is either in or out: `2 × 2 × … × 2` |
| an ordering (permutation) of `n` items | `n! = n × (n − 1) × … × 1` | `n` choices for first, `n − 1` for second, … |
| a subset of exactly `k` items | `C(n, k) = n! / (k!(n − k)!)` | orderings of the chosen `k` and of the rest do not matter |

The unordered-pair count is the arithmetic series again: element 0 pairs with `n − 1` later elements, element 1 with `n − 2`, and so on, so the total is `(n − 1) + (n − 2) + … + 0 = n(n − 1)/2`. That is exactly the work of the classic loop `for i in range(n): for j in range(i + 1, n)`.

Pairs stay manageable; subsets explode around `n = 30`; orderings explode around `n = 12`.

| `n` | Pairs `n(n−1)/2` | Subsets `2ⁿ` | Orderings `n!` |
| --- | --- | --- | --- |
| 10 | 45 | 1,024 | 3,628,800 |
| 20 | 190 | 1,048,576 | ≈ `2.4 × 10¹⁸` |
| 40 | 780 | ≈ `1.1 × 10¹²` | ≈ `8.2 × 10⁴⁷` |
| 1,000 | 499,500 | astronomical | astronomical |

This table is a decision tool. If an interview problem gives `n ≤ 20`, trying all `2ⁿ` subsets (about a million) may be the intended solution. If it gives `n ≤ 10⁵`, even all pairs (about `5 × 10⁹`) is too many, and the problem wants something near `O(n)` or `O(n log n)`.

## Growth rates and estimating running time

Everything above combines into a ladder of growth rates. Each rung eventually leaves the one below it far behind, however large the constants in front:

```text
1  <  log n  <  √n  <  n  <  n log n  <  n²  <  n³  <  2ⁿ  <  n!
```

"Eventually" matters: for small `n` the order of two neighbours can be the other way round.

How the common rates compare as `n` grows. Each column is the number of basic steps.

| `n` | `log₂ n` | `n log₂ n` | `n²` | `2ⁿ` |
| --- | --- | --- | --- | --- |
| 10 | 3.3 | 33 | 100 | 1,024 |
| 100 | 6.6 | 664 | 10,000 | ≈ `1.3 × 10³⁰` |
| 1,000 | 10 | ≈ 10,000 | `10⁶` | ≈ `10³⁰¹` |
| `10⁶` | 20 | ≈ `2 × 10⁷` | `10¹²` | unthinkable |

### From steps to seconds

[Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md) measured plain Python at roughly `10⁷` simple loop steps per second; compiled languages manage roughly `10⁸` to `10⁹`. Dividing a step count by that rate gives a time estimate good to a factor of a few, which is enough to choose an approach before writing it.

Rough limits at `10⁷` steps per second. Each row solves "steps ≈ 10⁷" for `n`.

| Complexity | Largest `n` for about 1 second in Python | Typical source |
| --- | --- | --- |
| `O(log n)` | any `n` you can store | binary search |
| `O(n)` | ≈ `10⁷` | one pass |
| `O(n log n)` | ≈ `5 × 10⁵` | sorting |
| `O(n²)` | ≈ 3,000 | all pairs |
| `O(n³)` | ≈ 200 | three nested loops |
| `O(2ⁿ)` | ≈ 23 | all subsets |
| `O(n!)` | ≈ 10 | all orderings |

> **In interviews**
>
> Read the constraints first. `n ≤ 10` invites `O(n!)`, `n ≤ 20` invites `O(2ⁿ)`, `n ≤ 500` allows `O(n³)`, `n ≤ 5000` allows `O(n²)`, and `n ≤ 10⁵` or more demands `O(n log n)` or better. Saying this out loud ("with `n` up to `10⁵`, quadratic is `10¹⁰` steps, too slow, so I need `n log n`") is exactly the reasoning interviewers want to hear.

Theory and practice part ways at small sizes. For `n = 16`, `n²` is 256 and `n log₂ n` is 64, so an `O(n²)` method with a constant four times smaller does equally well. Library sorts switch to the quadratic insertion sort for short runs for exactly this reason. The ladder tells you what happens as `n` grows; for a fixed small `n`, measure.

## Two sums behind n log n: the harmonic series and log(n!)

*Advanced/Optional*

The **harmonic series** `Hₙ = 1 + 1/2 + 1/3 + … + 1/n` appears when the inner loop shrinks like `n/i`: for example, visiting every multiple of `i` up to `n`, for each `i` from 1 to `n`, costs `n/1 + n/2 + … + n/n = n · Hₙ`.

**Claim:** `Hₙ` is between about `½ log₂ n` and `log₂ n + 1`, so `Hₙ = Θ(log n)`. **Proof by grouping.** Put the terms into blocks that start at powers of two: `[1]`, `[1/2, 1/3]`, `[1/4 … 1/7]`, `[1/8 … 1/15]`, and so on. Block `j` holds `2ʲ` terms, each at most `1/2ʲ` and more than `1/2ʲ⁺¹`, so the block adds up to at most 1 and more than ½. Reaching `n` takes `⌊log₂ n⌋ + 1` blocks (the last possibly incomplete), which gives the upper bound `Hₙ ≤ log₂ n + 1`. For the lower bound, the first `⌊log₂ n⌋` blocks are complete (block `j` ends at `2ʲ⁺¹ − 1 ≤ n`), and each adds more than ½, so `Hₙ > ½⌊log₂ n⌋`.

A finer estimate, from calculus, is `Hₙ ≈ ln n + 0.577`. So the "every multiple of every `i`" loop does about `n ln n` steps: `O(n log n)`.

### log(n!) = Θ(n log n)

Sorting by comparisons cannot beat `log₂(n!)` comparisons (proved in [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md)), so it pays to know its size. **Upper bound:** each of the `n` factors of `n!` is at most `n`, so `n! ≤ nⁿ` and `log(n!) ≤ n log n`. **Lower bound:** the largest `n/2` factors are each at least `n/2`, so `n! ≥ (n/2)^(n/2)` and `log(n!) ≥ (n/2) log(n/2)`, which is a constant times `n log n` for `n ≥ 4`. Both bounds are `n log n` up to a constant, so `log(n!) = Θ(n log n)`, by the log rule `log(xy) = log x + log y` applied to the product.

## See it

*Interactive figure on the page: Drag the slider: checking items one by one grows like `n`, while halving grows like `log₂ n`. Doubling `n` adds just one more halving.*

```text
array: [37, 18, 9, 4, 2, 1]
start -> index 0
stop -> index 5
highlighted indexes: 5
```

Halving 37 with `//= 2`: 37 → 18 → 9 → 4 → 2 → 1. Five halvings, and `⌊log₂ 37⌋ = 5` because `2⁵ = 32 ≤ 37 < 64 = 2⁶`.

```text
A B B B B
A A B B B
A A A B B
A A A A B
highlighted (row, column): (0, 0) (1, 0) (1, 1) (2, 0) (2, 1) (2, 2) (3, 0) (3, 1) (3, 2) (3, 3)
```

Gauss's pairing as a picture. The A staircase is `1 + 2 + 3 + 4`; the B staircase is the same sum turned around. Together they fill a `4 × 5` rectangle, so each is `4 × 5 / 2 = 10`.

```text
tree, children indented under their parent:
1
  2
    4
      8 *
      9 *
    5
      10 *
      11 *
  3
    6
      12 *
      13 *
    7
      14 *
      15 *
* = highlighted
```

A doubling series as a tree: levels of 1, 2, 4 and 8 nodes, `15 = 2⁴ − 1` in all. The highlighted bottom level alone (8) outnumbers every level above it (7): a geometric series is dominated by its largest term.

## The code

### Listing 1: Powers of two and counting halvings

```python
import math

for k in [0, 1, 10, 20, 30]:
    print(k, 2 ** k)          # 1, 2, 1024, 1048576, 1073741824

def halvings(n):
    """How many times can n >= 1 be halved, rounding down, before it is 1?"""
    count = 0
    while n > 1:
        n //= 2
        count += 1
    return count

for n in [1, 2, 37, 1000, 10**6]:
    print(n, halvings(n), n.bit_length() - 1, round(math.log2(n), 2))
# 1 0 0 0.0
# 2 1 1 1.0
# 37 5 5 5.21
# 1000 9 9 9.97
# 1000000 19 19 19.93
```

- Lines 3–4: Each step up in the exponent doubles the value. `2¹⁰` is just over a thousand, `2²⁰` just over a million, `2³⁰` just over a billion.
- Lines 6–12: The halving loop. `n //= 2` is floor division, so `n` stays an integer. The loop body runs once per halving, and the loop stops when `n` reaches 1.
- Lines 14–15: Three ways to get the same number: count the halvings, use `bit_length() - 1` (exact, no floats), or round down `math.log2(n)`. The log itself is usually not a whole number; the loop count is its floor.
- Lines 16–20: A million needs only 19 halvings, because `2¹⁹ = 524,288 ≤ 10⁶ < 2²⁰`. Prefer `bit_length` to `math.log2` in real code: floats can round the wrong way for very large `n`.

### Listing 2: Floor, ceiling, remainder and counting ranges

```python
import math

print(7 // 2, -7 // 2)        # 3 -4   // rounds DOWN, towards minus infinity
print(7 % 2, -7 % 2)          # 1 1    a == (a // b) * b + a % b always holds
print(int(-7 / 2))            # -3     int() truncates towards zero instead

def ceil_div(a, b):
    """Ceiling of a / b for integers, b > 0. Exact: no floats involved."""
    return -(-a // b)

print(ceil_div(7, 2), ceil_div(8, 2), ceil_div(-7, 2))    # 4 4 -3

big = 10**18 + 1
print(math.ceil(big / 1) == big)    # False: big / 1 is a float and lost the + 1
print(ceil_div(big, 1) == big)      # True

def count_multiples(a, b, d):
    """How many multiples of d (d > 0) lie in a..b inclusive?"""
    return b // d - (a - 1) // d

print(count_multiples(1, 100, 7))    # 14
print(count_multiples(10, 20, 5))    # 3: 10, 15 and 20
print(len(range(3, 10)))             # 7: half-open, 10 - 3
print(len(range(3, 10 + 1)))         # 8: inclusive 3..10, 10 - 3 + 1
```

- Lines 3–5: `//` is the floor of the true quotient, so `−3.5` becomes `−4`. `%` is whatever makes the identity hold, which keeps it in `0 … b − 1`. `int()` truncates instead, the behaviour of C and Java: never mix the two.
- Lines 7–9: Ceiling from floor: `⌈x⌉ = −⌊−x⌋`. Negate, floor-divide, negate back. It works for negative `a` too, and uses only integers.
- Lines 13–15: The float version fails. `10¹⁸ + 1` has 19 digits; a float keeps about 16, so the `+ 1` vanishes before `ceil` even runs.
- Lines 17–19: The multiples of `d` up to `b` number `b // d`. Subtract those below `a` (up to `a - 1`) to count the ones in `a..b`.
- Lines 23–24: The two range conventions. Half-open `range(a, b)` has `b - a` elements; the inclusive range `a..b` has `b - a + 1`. Most fencepost bugs mix these up.

### Listing 3: The series formulas, checked against loops

```python
def arithmetic_sum(n):
    """1 + 2 + ... + n."""
    return n * (n + 1) // 2

def geometric_sum(r, k):
    """1 + r + r**2 + ... + r**k, for an integer ratio r >= 2."""
    return (r ** (k + 1) - 1) // (r - 1)

# Check each formula against the slow, obvious loop.
for n in range(200):
    assert arithmetic_sum(n) == sum(range(1, n + 1))
for r in range(2, 6):
    for k in range(30):
        assert geometric_sum(r, k) == sum(r ** i for i in range(k + 1))

print(arithmetic_sum(100))     # 5050
print(geometric_sum(2, 9))     # 1023 = 2**10 - 1

# Halving series: n + n//2 + n//4 + ... stays below 2n.
n = 1000
total, x = 0, n
while x > 0:
    total += x
    x //= 2
print(total, 2 * n)            # 1994 2000
```

- Lines 1–3: Gauss's formula. `n * (n + 1)` is always even, so `// 2` loses nothing: the result is exact for any size of `n`.
- Lines 5–7: The geometric formula. With an integer ratio, `rᵏ⁺¹ − 1` is always divisible by `r − 1`, so integer division is exact.
- Lines 9–14: A formula is a claim; the brute-force loop is the definition. Checking one against the other on hundreds of inputs catches typos and off-by-one errors. It is evidence, not proof: the proofs are in the text above.
- Lines 19–25: The halving series. Even though the loop runs about `log₂ n` times, the *total* added is under `2n`: the first term dominates. This is the shape of the work in many "halve and repeat" algorithms.

### Listing 4: Counting pairs, subsets and orderings

```python
from itertools import combinations, permutations
from math import comb, factorial

items = ["a", "b", "c", "d"]
n = len(items)

pairs = list(combinations(items, 2))      # unordered, no repeats
print(len(pairs), n * (n - 1) // 2, comb(n, 2))      # 6 6 6

subsets = [[]]
for x in items:
    subsets = subsets + [s + [x] for s in subsets]   # each item doubles the count
print(len(subsets), 2 ** n)                           # 16 16

print(len(list(permutations(items))), factorial(n))   # 24 24
```

- Lines 7–8: `combinations(items, 2)` produces each unordered pair once. Its count matches `n(n − 1)/2` and the library's `comb(n, 2)`.
- Lines 10–13: Building subsets one item at a time: every existing subset appears twice in the new list, once without `x` and once with it. Doubling `n` times from one empty subset gives `2ⁿ`, the product rule in code.
- Line 15: `n!` orderings. For 4 items that is 24; for 12 items it is already 479,001,600.

### Listing 5: A growth table, and a back-of-envelope timer

```python
import math

def show(n):
    log_n = math.log2(n)
    print(f"n={n:>9,}  log2 n={log_n:5.1f}  n log2 n={n * log_n:14,.0f}  n^2={n * n:18,}")

for n in [10, 100, 1000, 10**6]:
    show(n)

def seconds(steps, per_second=10**7):
    """Rough running time for a plain-Python step count."""
    return steps / per_second

n = 10**5
print(f"O(n log n): {seconds(n * math.log2(n)):.2f} s")   # about 0.17 s
print(f"O(n^2):     {seconds(n * n):.0f} s")              # about 1000 s
```

- Lines 3–8: Print the main growth rates side by side. Down each column, watch how differently they respond when `n` grows by 10×: `log n` adds about 3.3, `n log n` grows a bit over 10×, `n²` grows 100×.
- Lines 10–12: Divide steps by a rough rate. `10⁷` per second is a plain-Python ballpark from Chapter 2; change it for other languages.
- Lines 14–16: For `n = 10⁵`: sorting-like work takes a fraction of a second, all-pairs work takes a quarter of an hour. The estimate is crude, but the gap is a factor of 6,000, far beyond any error in the estimate.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| Halving loop: `while n > 1: n //= 2` | `⌊log₂ n⌋` iterations | `⌊log₂ n⌋` iterations | `O(1)` | Each pass moves `n` down one power-of-two band, from `[2ᵏ, 2ᵏ⁺¹)` to `[2ᵏ⁻¹, 2ᵏ)`; there are `⌊log₂ n⌋` bands above 1. No branch depends on the data, so best equals worst: `O(log n)`. |
| Doubling loop: `i = 1; while i < n: i *= 2` | `⌈log₂ n⌉` iterations | `⌈log₂ n⌉` iterations | `O(1)` | After `k` passes `i = 2ᵏ`; the loop stops at the first `k` with `2ᵏ ≥ n`, which is `⌈log₂ n⌉`. Doubling up and halving down are the same count, read in opposite directions. |
| Triangle loop: `for i in range(n): for j in range(i)` | `n(n − 1)/2` | `n(n − 1)/2` | `O(1)` | The inner loop runs `0 + 1 + … + (n − 1)` times in total: the arithmetic series, about `n²/2`. Halving the square does not change the growth: `O(n²)`. |
| Doubling outer, linear inner: `i = 1; while i < n: (i steps); i *= 2` | `< 2n` | `< 2n` | `O(1)` | Inner work is `1 + 2 + 4 + … + 2ᵏ` with `2ᵏ < n`: a doubling geometric series, less than `2 × 2ᵏ < 2n`. So `O(n)`, not the `O(n log n)` that "log n passes of up to n steps" suggests. |
| Halving work: `n + n/2 + n/4 + …` | `< 2n` | `< 2n` | `O(1)` | A geometric series with ratio ½ is less than twice its first term, however many terms: `O(n)`. |
| Harmonic loop: `for i in 1..n: for j in range(0, n, i)` [Advanced] | `≈ n ln n` | `≈ n ln n` | `O(1)` | The inner loop runs `⌈n/i⌉` times, so the total is about `n(1 + 1/2 + … + 1/n) = n · Hₙ`, and `Hₙ = Θ(log n)`: `O(n log n)`. |
| Enumerate all pairs / subsets / orderings | `n(n−1)/2` / `2ⁿ` / `n!` candidates | same | up to `O(n)` per candidate if stored | Each count follows from the product rule. Time is the number of candidates times the work per candidate; listing every subset in full costs `O(n · 2ⁿ)`. |

These are loop *shapes*, not data structures, so best and worst case coincide: nothing in them depends on the input values, only on `n`. [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md) uses exactly these sums to count the work of real algorithms, and [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) defines precisely what it means to drop the constants and lower-order terms.

## Worked examples

### Estimating a logarithm in your head

Without a calculator, estimate `log₂ 1,000,000` and `log₂ 5,000,000,000`. How many looks would binary search need for lists of those sizes?

**Step 1.** Use `2¹⁰ ≈ 10³`. A million is `10⁶ = (10³)² ≈ (2¹⁰)² = 2²⁰`. So `log₂ 10⁶ ≈ 20` (precisely 19.93).

**Step 2.** Five billion is `5 × 10⁹ ≈ 5 × 2³⁰`. And `5` lies between `2² = 4` and `2³ = 8`, a bit above 4, so `5 ≈ 2^2.3`. Adding exponents: `log₂(5 × 10⁹) ≈ 30 + 2.3 = 32.3` (precisely 32.2).

**Step 3.** Binary search on a sorted list of size `n` needs at most `⌊log₂ n⌋ + 1` looks: about 20 for a million items and 33 for five billion. Multiplying the list size by 5,000 added only 13 looks.

**Takeaway:** Write the number as a power of ten, convert with `2¹⁰ ≈ 10³`, and add the exponents of the leftover factors. Logarithms turn multiplication into addition.

### Counting the iterations of a halving loop exactly

How many times does the body run for `n = 37`, and for a general `n ≥ 1`? What does the function return?

```python
def f(n):
    steps = 0
    while n > 1:
        n = n // 2
        steps += 1
    return steps
```

**Step 1.** Trace `n = 37`: 37 → 18 → 9 → 4 → 2 → 1. The body ran 5 times, so `f(37)` returns 5.

```text
array: [37, 18, 9, 4, 2, 1]
n -> index 0
highlighted indexes: 5
```

**Step 2.** Locate 37 among the powers of two: `2⁵ = 32 ≤ 37 < 64 = 2⁶`. So `log₂ 37` is between 5 and 6, and `⌊log₂ 37⌋ = 5`: it matches.

**Step 3.** General case: if `2ᵏ ≤ n < 2ᵏ⁺¹`, one halving gives `2ᵏ⁻¹ ≤ ⌊n/2⌋ < 2ᵏ`. Each pass drops exactly one band, and the loop ends in the band `[1, 2)`, so it runs `k = ⌊log₂ n⌋` times.

**Step 4.** Edge cases: `n = 1` returns 0 (already in the lowest band), and `n = 2` returns 1. A power of two `n = 2ᵏ` returns exactly `k`; one less, `2ᵏ − 1`, returns `k − 1`.

**Takeaway:** Find the power-of-two band that `n` sits in. A halving loop costs one pass per band, so it runs `⌊log₂ n⌋` times: `O(log n)`. In code, that number is `n.bit_length() - 1`.

### The work of a triangle-shaped loop

Exactly how many times does `count += 1` run? What is the complexity?

```python
count = 0
for i in range(n):
    for j in range(i, n):
        count += 1
```

**Step 1.** For a fixed `i`, the inner loop is `range(i, n)`, which has `n − i` elements (half-open: end minus start).

**Step 2.** List the inner counts as `i` goes from 0 to `n − 1`: `n, n − 1, n − 2, …, 1`. The last one is `i = n - 1`, where `range(n - 1, n)` has 1 element.

**Step 3.** The total is `n + (n − 1) + … + 1`, the arithmetic series in reverse: `n(n + 1)/2`. For `n = 4`: `4 + 3 + 2 + 1 = 10 = 4 × 5 / 2`.

```text
• • • •
 • • •
  • •
   •
highlighted (row, column): (0, 0) (1, 1) (2, 2) (3, 3)
```

**Step 4.** Complexity: `n(n + 1)/2 = n²/2 + n/2`. The largest part grows like `n²`; the ½ and the `n/2` do not change that. So `O(n²)`, about half the work of a full `n × n` double loop.

**Step 5.** Counterexample check against a tempting shortcut: "the inner loop gets shorter, so maybe it is `O(n log n)`". No: the inner lengths shrink by *one* each time (arithmetic), not by *half* (geometric). Half the iterations of `i` still have an inner loop of at least `n/2`, which alone is `n/2 × n/2 = n²/4` steps.

**Takeaway:** A loop whose inner length changes by a fixed amount each time is an arithmetic series: still quadratic. Only a geometric change (halving or doubling) collapses the total.

### A loop that looks like n log n but is linear

The outer loop runs about `log₂ n` times and the inner loop can run up to `n` times. Is this `O(n log n)`?

```python
work = 0
size = 1
while size < n:
    for _ in range(size):
        work += 1
    size *= 2
```

**Step 1.** The outer loop: `size` takes the values `1, 2, 4, …` and stops at the first power of two that is `≥ n`. It runs `⌈log₂ n⌉` times. That part of the guess is right.

**Step 2.** The inner loop is not "up to `n`" each time; it runs exactly `size` times. So the total is `1 + 2 + 4 + … + 2ᵏ`, where `2ᵏ` is the last `size` that was still less than `n`.

**Step 3.** That is a doubling geometric series: `1 + 2 + … + 2ᵏ = 2ᵏ⁺¹ − 1 < 2 × 2ᵏ < 2n`.

**Step 4.** Check with `n = 100`: `size` takes 1, 2, 4, 8, 16, 32, 64, so `work` is `127 = 2⁷ − 1`, below `2n = 200`. For `n = 10⁶`, `work` is `2²⁰ − 1 = 1,048,575`, about `n`, while `n log₂ n` would be about `2 × 10⁷`.

**Step 5.** So the loop is `O(n)`. "Number of outer passes × largest inner pass" is an *upper bound*, `O(n log n)`, but not a tight one. Adding up the actual inner lengths gives the true answer.

**Takeaway:** Multiplying the outer count by the worst inner count only gives an upper bound. When the inner work grows geometrically, sum it: the largest term dominates and the total is linear. The same argument proves `O(1)` amortized `append` and `O(n)` heap building.

## Mistakes and edge cases

### Using floating-point logs for exact counts

`int(math.log(1000, 10))` is `2`, because the float result is `2.9999999999999996`. And for `n` above about `2⁵³`, `math.log2(n)` may round so that `int()` of it is off by one. For the exact number of halvings or bits, use `n.bit_length()`; to test for a power of two, use `n > 0 and n & (n - 1) == 0` (see [Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md)) or compare against `1 << k`.

### `math.ceil(a / b)` on large integers

`a / b` is a float, and a float cannot hold every integer above `2⁵³`. `math.ceil((10**18 + 1) / 1)` returns `10¹⁸`. The integer-only forms `-(-a // b)` and `(a + b - 1) // b` (for `a ≥ 0`) are exact at every size.

### Negative numbers with `//` and `%`

In Python `-7 // 2` is `-4` and `-7 % 2` is `1`; in C, Java and Go they are `-3` and `-1`. When porting code, or when an index might be negative, know which rule your language uses. Python's version is the useful one for wrapping: `(i - 1) % n` is always a valid index, even when `i` is 0.

### Fencepost errors in counting

A fence 10 metres long with a post every metre has 11 posts, not 10. The inclusive range `a … b` has `b − a + 1` integers; the half-open `range(a, b)` has `b − a`. Decide which kind of range a variable describes, write it in a comment (`# a[lo..hi] inclusive`), and count accordingly.

### "Nested loops always multiply"

Outer count × biggest inner count is an upper bound, not the answer. If the inner work doubles each time (Worked example 4), the total is `O(n)`, not `O(n log n)`. If it shrinks like `n/i`, the total is `O(n log n)`, not `O(n²)`. Sum the real inner lengths.

### "The base of a logarithm never matters"

It does not matter as a *factor*: `log₁₀ n = 0.301 log₂ n`, a constant multiple. It matters in an *exponent*: `2^(log₂ n) = n`, but `4^(log₂ n) = (2²)^(log₂ n) = (2^(log₂ n))² = n²`. A recursion tree with `4` branches per level and `log₂ n` levels has `n²` leaves, not `n`. [Chapter 11](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md) uses exactly this.

### Overflow in languages with fixed-size integers

Python integers never overflow, so it is easy to forget that most interview languages' do. In Java or C++, `(lo + hi) / 2` overflows when `lo + hi` exceeds `2³¹ − 1`; write `lo + (hi - lo) / 2`. And in `n * (n + 1) / 2` the product `n * (n + 1)` overflows a 32-bit integer once `n` passes about 46,340, even though the final result would still fit up to about 65,535. Mention it even when coding in Python: it shows you know where the formula breaks.

### Logs of 0 and 1

`log 0` is undefined (no power of 2 equals 0), and `math.log2(0)` raises `ValueError`. `log 1 = 0`, so a formula like "steps `= log₂ n`" says a 1-element binary search takes 0 steps, while the real search makes 1 comparison: the exact count is `⌊log₂ n⌋ + 1`. Check `n = 0` and `n = 1` separately whenever a log appears.

## Summary

- **Exponents** count copies: `aᵐaⁿ = aᵐ⁺ⁿ`, `(aᵐ)ⁿ = aᵐⁿ`, `a⁰ = 1`. `k` bits hold `2ᵏ` values. Estimate with `2¹⁰ ≈ 10³`.
- **Logarithm**: `log_b x = y ⟺ bʸ = x`. `log₂ n` is the number of halvings from `n` to 1; `⌊log₂ n⌋ + 1` is the number of bits (`n.bit_length()`).
- Log rules: products add, quotients subtract, powers multiply, change of base divides by a constant. So the base is irrelevant in Big-O, but not inside an exponent.
- **Floor** rounds down (towards −∞), **ceiling** up. Python `//` is floor division, `%` keeps the sign of the divisor. Ceiling: `-(-a // b)`. Never use floats for exact integer answers.
- Inclusive `a … b` has `b − a + 1` integers; `range(a, b)` has `b − a`. Multiples of `d` in `1 … n`: `⌊n/d⌋`.
- **Arithmetic series** `1 + … + n = n(n + 1)/2`: quadratic work. **Geometric series** `1 + r + … + rᵏ = (rᵏ⁺¹ − 1)/(r − 1)`: about its largest term, so doubling or halving work is linear in the biggest stage.
- Counting: pairs `n(n − 1)/2`, subsets `2ⁿ`, orderings `n!`. Use them to judge brute force against the constraints.
- Growth ladder: `1 < log n < √n < n < n log n < n² < 2ⁿ < n!`. Plain Python does about `10⁷` simple steps per second.
- [Advanced] `Hₙ = 1 + 1/2 + … + 1/n ≈ ln n`; `log(n!) = Θ(n log n)`.

### Templates

#### Exact integer helpers

```python
def ceil_div(a, b):            # b > 0
    return -(-a // b)

def floor_log2(n):             # n >= 1
    return n.bit_length() - 1

def count_in_range(a, b):      # inclusive a..b
    return b - a + 1

def range_sum(a, b):           # a + (a+1) + ... + b
    return (a + b) * (b - a + 1) // 2
```

#### The halving loop

```python
steps = 0
while n > 1:          # runs floor(log2 n) times
    n //= 2
    steps += 1
```

## Practice problems

### Sum of a range

- Level: beginner
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/math-foundations/#pr-math-foundations-range-sum

Write `range_sum(a, b)` that returns `a + (a + 1) + … + b` for integers `a ≤ b`. Both ends are included.

#### Examples

```text
a = 1, b = 100
=> 5050

a = 3, b = 7
=> 25

a = 5, b = 5
=> 5

a = -3, b = 3
=> 0
```

- `3 + 4 + 5 + 6 + 7 = 25`.
- A range of one number.

#### Constraints

- `−10¹² ≤ a ≤ b ≤ 10¹²`

#### Hints

1. With ranges this large, a loop would take hours. Which formula from the chapter sums consecutive integers?
2. For an arithmetic series, sum = (first + last) × count / 2. How many integers are in `a … b`, inclusive?
3. The count is `b − a + 1`. Is `(a + b)(b − a + 1)` always even, so `// 2` is exact?

#### Brute force

Add the numbers one by one.

```python
def range_sum(a, b):
    total = 0
    for x in range(a, b + 1):    # b + 1: the end is included
        total += x
    return total
```

Time: `O(b − a)`. Space: `O(1)`.

#### Optimized solution

Gauss's pairing: pair the first with the last, the second with the second-last, and so on. Each pair sums to `a + b`, and there are `(b − a + 1)/2` pairs.

```python
def range_sum(a, b):
    count = b - a + 1
    return (a + b) * count // 2
```

Time: `O(1)`. Space: `O(1)`.

#### Why it works

Write the sum forwards and backwards and add column by column, exactly as in the proof of `1 + … + n`: each of the `count = b − a + 1` columns adds to `a + b`, so twice the sum is `(a + b) · count`.

**Why `// 2` is exact:** if `count` is even, it is divisible by 2. If `count` is odd, then `b − a` is even, so `a` and `b` have the same parity and `a + b` is even. Either way the product is even, so integer division loses nothing, also for negative values.

With `b − a` up to `2 × 10¹²`, the loop would need about a day in Python; the formula needs three arithmetic operations.

### Next power of two

- Level: easy
- Patterns: Bit manipulation, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/math-foundations/#pr-math-foundations-next-power-of-two

Write `next_pow2(n)` that returns the smallest power of two that is `≥ n`, for an integer `n ≥ 1`. (Growable arrays and hash tables often round their capacity this way.)

#### Examples

```text
n = 5
=> 8

n = 8
=> 8

n = 1
=> 1

n = 1025
=> 2048
```

- 8 is already a power of two.
- `2⁰ = 1`.

#### Constraints

- `1 ≤ n ≤ 10¹⁸`
- Do not use floating point.

#### Hints

1. Start from 1 and keep doubling until you reach at least `n`. How many doublings is that?
2. The answer is `2ᵏ` with `k = ⌈log₂ n⌉`. Which exact integer tool gives `⌊log₂ m⌋ + 1` for a positive integer `m`?
3. Try `(n - 1).bit_length()`. What does it equal when `n` is a power of two, and when it is not?

#### Brute force

Double from 1 until the value reaches `n`.

```python
def next_pow2(n):
    p = 1
    while p < n:
        p *= 2
    return p
```

Time: `O(log n)`. Space: `O(1)`.

#### Optimized solution

Let `k` be the number of bits in `n − 1`. Then `2ᵏ` is the first power of two above `n − 1`, which is the first power of two that is `≥ n`.

```python
def next_pow2(n):
    return 1 << (n - 1).bit_length()
```

Time: `O(1)` for word-sized `n`. Space: `O(1)`.

#### Why it works

For `m ≥ 1`, `m.bit_length()` is the `k` with `2ᵏ⁻¹ ≤ m < 2ᵏ`. Put `m = n − 1`: then `n − 1 < 2ᵏ`, so `n ≤ 2ᵏ`; and `2ᵏ⁻¹ ≤ n − 1 < n`, so the next smaller power of two is too small. Hence `2ᵏ` is the smallest power of two `≥ n`. For `n = 1`, `m = 0` has bit length 0 and the answer is `2⁰ = 1`, which is also right.

`1 << k` shifts a single 1 bit left by `k` places, which is `2ᵏ` computed exactly. The brute force is already fast (`≤ 60` doublings for `n ≤ 10¹⁸`); the point of the optimized version is that it needs no loop and no float. A version with `2 ** math.ceil(math.log2(n))` is wrong for some large `n`, because the float log can round across a whole number.

### Staircase of coins

- Level: medium
- Patterns: Math / number theory, Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/math-foundations/#pr-math-foundations-arrange-coins

You have `n` coins and build a staircase: row 1 has 1 coin, row 2 has 2 coins, row `k` has `k` coins. The last row may be incomplete. Write `complete_rows(n)` that returns the number of **complete** rows.

#### Examples

```text
n = 5
=> 2

n = 8
=> 3

n = 0
=> 0

n = 10
=> 4
```

- Rows of 1 and 2 use 3 coins; the third row has only 2 of its 3 coins.
- `1 + 2 + 3 = 6 ≤ 8`, but `6 + 4 = 10 > 8`.
- `1 + 2 + 3 + 4 = 10` exactly.

#### Constraints

- `0 ≤ n ≤ 10¹⁸`
- Answer exactly: no floating point.

#### Hints

1. `k` complete rows need `1 + 2 + … + k` coins. Write that as a formula.
2. You want the largest `k` with `k(k + 1)/2 ≤ n`. A loop adding rows works, but how many rows can there be for `n = 10¹⁸`?
3. About `√(2n) ≈ 1.4 × 10⁹` rows: too many to loop. Either binary search on `k`, or solve the inequality for `k`.
4. Multiply `k(k + 1)/2 ≤ n` by 8 and add 1: `4k² + 4k + 1 ≤ 8n + 1`, which is `(2k + 1)² ≤ 8n + 1`. `math.isqrt` computes `⌊√x⌋` exactly.

#### Brute force

Build the rows one at a time while enough coins remain.

```python
def complete_rows(n):
    k = 0
    while n >= k + 1:     # enough coins for the next row?
        k += 1
        n -= k
    return k
```

Time: `O(√n)`. Space: `O(1)`.

#### Optimized solution

Rewrite `k(k + 1)/2 ≤ n` as `(2k + 1)² ≤ 8n + 1` and take an exact integer square root.

```python
import math

def complete_rows(n):
    return (math.isqrt(8 * n + 1) - 1) // 2
```

Time: `O(1)` for word-sized `n` (`isqrt` is `O(log n)` in general). Space: `O(1)`.

#### Why it works

**The condition.** `k` rows are complete exactly when the first `k` rows fit: `1 + … + k = k(k + 1)/2 ≤ n`. That sum grows with `k`, so the answer is the largest `k` satisfying it.

**The algebra.** For integers `k ≥ 0`: `k(k + 1)/2 ≤ n ⟺ 4k² + 4k ≤ 8n ⟺ (2k + 1)² ≤ 8n + 1`. For a non-negative integer `m`, `m² ≤ N ⟺ m ≤ ⌊√N⌋`, which is `math.isqrt(N)`. So the condition is `2k + 1 ≤ isqrt(8n + 1)`, that is `k ≤ (isqrt(8n + 1) − 1)/2`, and the largest integer `k` is the floor: `(isqrt(8 * n + 1) - 1) // 2`.

**Why not floats.** `int((math.sqrt(8 * n + 1) - 1) / 2)` gives the wrong answer for some `n` near `10¹⁸`, because `math.sqrt` works on a float that has already lost the low digits of `8n + 1`. `math.isqrt` works on the exact integer. A binary search for the largest `k` with `k(k + 1)/2 ≤ n` is a correct `O(log n)` alternative that needs no algebra.

**Brute-force cost.** `k` rows use about `k²/2` coins, so `k ≈ √(2n)` rows: `O(√n)`, about `1.4 × 10⁹` iterations for `n = 10¹⁸`.

### Trailing zeros of n!

- Level: hard
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/math-foundations/#pr-math-foundations-factorial-zeros

Write `trailing_zeros(n)` that returns how many zeros `n!` ends with, for `n ≥ 0`. For example `10! = 3,628,800` ends with 2 zeros.

#### Examples

```text
n = 5
=> 1

n = 10
=> 2

n = 25
=> 6

n = 0
=> 0
```

- `5! = 120`.
- Not 5: 25 contributes two factors of 5.
- `0! = 1`.

#### Constraints

- `0 ≤ n ≤ 10¹⁸`

#### Hints

1. A trailing zero is a factor of 10, and `10 = 2 × 5`. Among `1 … n` there are far more factors of 2 than of 5. So what do you really need to count?
2. Count the factors of 5 in `n!`. How many of `1 … n` are multiples of 5? (The floors section has a formula.)
3. Multiples of 25 contain a *second* factor of 5, multiples of 125 a third. Add `⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ + …`
4. How many terms are non-zero? Stop when the power of 5 exceeds `n`.

#### Brute force

Compute `n!` exactly and count the zeros at the end.

```python
def trailing_zeros(n):
    f = 1
    for i in range(2, n + 1):
        f *= i
    zeros = 0
    while f % 10 == 0:
        f //= 10
        zeros += 1
    return zeros
```

Time: `n` big-number multiplications on numbers of up to `O(n log n)` digits: roughly `O(n² log n)` digit work. Space: `O(n log n)` digits.

#### Optimized solution

Count factors of 5: one for each multiple of 5, another for each multiple of 25, another for each multiple of 125, and so on.

```python
def trailing_zeros(n):
    zeros = 0
    power = 5
    while power <= n:
        zeros += n // power     # multiples of power in 1..n
        power *= 5
    return zeros
```

Time: `O(log₅ n)`. Space: `O(1)`.

#### Why it works

**Zeros are pairs of 2 and 5.** The number of trailing zeros of an integer is the largest `z` with `10ᶻ` dividing it. Since `10 = 2 × 5`, that is the smaller of the counts of factor 2 and factor 5 in `n!`. Every second number contributes a 2 but only every fifth contributes a 5, so 5s are the scarce factor and `z` = the number of factors of 5 in `n!`.

**Counting each factor of 5 exactly once.** Suppose `i ≤ n` contains exactly `e` factors of 5 (`i = 5ᵉ × m` with `m` not divisible by 5). Then `i` is a multiple of `5, 25, …, 5ᵉ` and of no higher power of 5. So `i` is counted once in each of the first `e` terms of `⌊n/5⌋ + ⌊n/25⌋ + …`, exactly `e` times in total. Adding over all `i`, the sum counts every factor of 5 in `n!` exactly once. (This is **Legendre's formula**.)

**Counterexample to the naive answer.** `⌊n/5⌋` alone gives 5 for `n = 25`, but `25 = 5 × 5` contributes two factors: the right answer is `5 + 1 = 6`.

**Cost.** The loop multiplies `power` by 5 until it passes `n`: `⌊log₅ n⌋` iterations, 25 for `n = 10¹⁸`. The brute force cannot even finish computing `n!` for `n = 10⁶` in reasonable time.

### Missing number

- Level: interview
- Patterns: Math / number theory, Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/math-foundations/#pr-math-foundations-missing-number

A list `nums` holds `n` distinct integers taken from `0, 1, …, n`: exactly one number in that range is missing. Return it, using `O(n)` time and `O(1)` extra space.

#### Examples

```text
nums = [3, 0, 1]
=> 2

nums = [0, 1]
=> 2

nums = [1]
=> 0

nums = [9, 6, 4, 2, 3, 5, 7, 0, 1]
=> 8
```

- `n = 3`, so the range is 0…3 and 2 is absent.
- The missing number can be `n` itself.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- All values are distinct and in `0 … n`.

#### Hints

1. What would the sum of all numbers `0 … n` be if none were missing?
2. The full range sums to `n(n + 1)/2`. How does the actual sum of `nums` differ from it?
3. In a language with 32-bit integers, can the sum overflow? XOR has a similar "cancel everything present" property and cannot overflow.

#### Brute force

For each candidate `0 … n`, check whether it is in the list.

```python
def missing_number(nums):
    n = len(nums)
    for x in range(n + 1):
        if x not in nums:       # a linear scan each time
            return x
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

The full range `0 … n` sums to `n(n + 1)/2`; subtracting the actual sum leaves exactly the missing number.

```python
def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Let `m` be the missing number. `nums` contains every number of `0 … n` except `m`, each once, so `sum(nums) = (0 + 1 + … + n) − m = n(n + 1)/2 − m`. Rearranging, `m = n(n + 1)/2 − sum(nums)`. The distinctness constraint is essential: with a duplicate, the difference would mix up the missing and repeated values.

**In the interview,** mention the trade-offs: a `set` of `nums` gives `O(n)` time but `O(n)` space; sorting gives `O(n log n)`; the formula gives `O(n)` time and `O(1)` space. In Java or C++ the sum of `10⁵` values up to `10⁵` fits in 64 bits but can overflow 32 bits, so either use a 64-bit type or the XOR version: XOR every index `0 … n` with every value, and since `x ⊕ x = 0`, everything present cancels and only `m` remains.

```python
def missing_number_xor(nums):
    acc = len(nums)                  # covers the index n, which range(len) misses
    for i, x in enumerate(nums):
        acc ^= i ^ x
    return acc
```

Next chapter: [Proving Code Correct: Invariants and Induction](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)
