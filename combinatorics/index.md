---
title: "Combinatorics for Counting Problems"
description: "Permutations, combinations, Pascal’s triangle, nCr modulo a prime, stars and bars, and inclusion-exclusion in Python. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/combinatorics/
chapter: 83
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["modular-arithmetic","backtracking"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Combinatorics for Counting Problems

Permutations, combinations and inclusion-exclusion, computed mod p.

Chapter 83 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Count with the **sum, product and division rules**, and detect overcounting by asking how many times each object is produced.
- Derive permutations, combinations and multiset arrangements, and prove **Pascal's identity**.
- Compute `C(n, k)` modulo a prime with factorials and inverse factorials in `O(1)` per query, and know when another method is better.
- Apply **stars and bars** to "distribute identical items" problems, with lower and upper limits.
- State, prove and use **inclusion–exclusion**, including for Euler's `φ` and for derangements.
- Recognize **Catalan numbers**, prove their formula by reflection, and use the **pigeonhole principle** to prove that something must exist.

**Builds on:**

- [Modular Arithmetic and Fast Exponentiation](https://sanoy24.github.io/dsa-academy-site/modular-arithmetic/index.md): You need reduction after every step, the modular inverse, and Fermat's `a⁻¹ ≡ a^(p − 2)` for a prime `p` not dividing `a`. Division of counts modulo `p` is done with inverses.
- [Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md): You need to have seen subsets, permutations and combinations being **listed**. This chapter counts them without listing. The recursion trees there are the product rule in action.

## Introduction

A robot stands in the corner of a grid and walks to the opposite corner, 10 steps right and 10 steps down in some order. How many routes are there? You could write a search and wait while it lists them. Or you could notice that a route is a sequence of 20 steps, fixed completely by **which 10 of the 20** go right. So the answer is the number of ways to choose 10 things out of 20: 184,756. No search, no table, one formula.

That is the move this chapter teaches: describe the objects by a sequence of independent choices, and count the choices. Interview problems signal it with "how many ways" plus a constraint so large that not even a DP is fast enough, usually together with "modulo `10⁹ + 7`".

Counting has one characteristic danger. A wrong program usually crashes or fails a test, while a wrong count looks just as convincing as a right one. The most frequent error is counting some objects **more than once**. So every formula below comes with an argument for why each object is counted exactly once, and you should check every formula of your own on a tiny case by brute force.

**Predict:** Five friends each shake hands once with every other friend. How many handshakes are there?

**Answer:** 10. **10**. Each of 5 people shakes 4 hands, which makes 20, but every handshake was counted by **both** participants. So divide by 2. This is `C(5, 2)`, and "count with repetition, then divide by the repetition" is the division rule.

## Three rules: sum, product, division

- **Sum rule.** If the objects split into cases that do **not overlap**, add the counts of the cases. Overlap needs inclusion–exclusion (below).
- **Product rule.** If an object is built by a sequence of choices, with `a` options for the first, then `b` options for the second **whatever the first was**, and so on, there are `a · b · …` objects, provided different choice sequences give different objects.
- **Division rule.** If a procedure produces every object exactly `d` times, divide its count by `d`.
- **Complement.** Count everything and subtract what you do not want. This is often the way to handle "at least one".

```text
tree, children indented under their parent:
·
  1
    2
    3
  2
    1
    3
  3
    1
    2
```

Two-digit numbers with different digits from {1, 2, 3}: three choices, then two whatever came first. The options differ (after 1 they are 2 and 3, after 2 they are 1 and 3), but their **number** does not, and that is all the product rule needs.

> **Overcounting that looks reasonable**
>
> Choose a committee of 3 from 4 women and 3 men, with at least one man. Tempting: pick a man (3 ways), then any 2 of the remaining 6 people (15 ways), total 45. But there are only `C(7, 3) = 35` committees in all! The committee {Ali, Ben, Eve} was built twice: with Ali as "the man" and Ben among the others, and the other way round. Committees with three men are built three times, so not even a division repairs it.
>
> Use the complement: all committees minus those without men, `35 − C(4, 3) = 31`. **Test for any product count:** given a finished object, can you tell which choice was made at each step? If not, you are overcounting.

## Permutations, combinations and Pascal's triangle

**Ordered, without repetition.** The first of `k` positions has `n` options, the next `n − 1`, and so on: `P(n, k) = n(n − 1) … (n − k + 1) = n!/(n − k)!`. With `k = n` this is `n!`, and `0! = 1`, as there is exactly one way to arrange nothing.

**Unordered, without repetition.** Each set of `k` elements appears `k!` times among the ordered selections, once per order. The division rule gives

```text
C(n, k) = n! / (k! · (n − k)!)     for 0 ≤ k ≤ n,   and 0 otherwise
```

Read "n choose k", the binomial coefficient. Taking 0 outside the range keeps later formulas free of special cases.

Ask two questions of any selection problem: does order matter, and may an item be chosen again?

| choose `k` from `n` | order matters | order does not matter |
| --- | --- | --- |
| without repetition | `n!/(n − k)!` | `C(n, k)` |
| with repetition | `nᵏ` | `C(n + k − 1, k)` (stars and bars) |

**Arrangements with equal items.** The letters of `MISSISSIPPI` (4 I, 4 S, 2 P, 1 M) can be permuted in `11!` ways if we label equal letters. Each visible word arises `4! · 4! · 2!` times, so there are `11!/(4! · 4! · 2!) = 34,650` words. In general it is `n!/(c₁! · c₂! · …)` for multiplicities `cᵢ`, the **multinomial coefficient**.

### Identities, each proved by counting one thing in two ways

- **Symmetry:** `C(n, k) = C(n, n − k)`. Choosing who comes is choosing who stays.
- **Row sum:** `C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ`. Both sides count all subsets: by size, or by one yes/no decision per element.
- **Pascal's identity:** `C(n, k) = C(n − 1, k − 1) + C(n − 1, k)` for `1 ≤ k ≤ n`. Look at one fixed element: the `k`-sets containing it need `k − 1` more from the other `n − 1`, those without it need `k`. The two cases do not overlap and cover everything.
- **Binomial theorem:** `(x + y)ⁿ = Σ C(n, k) · xᵏ · yⁿ⁻ᵏ`. Expanding `n` brackets, a term `xᵏyⁿ⁻ᵏ` arises for every choice of the `k` brackets that supply `x`. With `x = −1`, `y = 1` and `n ≥ 1` it says `C(n, 0) − C(n, 1) + C(n, 2) − … = 0`, which we need shortly.

```text
1      
1 1     
1 2 1    
1 3 3 1   
1 4 6 4 1  
1 5 10 10 5 1 
1 6 15 20 15 6 1
highlighted (row, column): (4, 1) (4, 2) (5, 2)
```

Pascal's triangle, row `n`, column `k`, both from 0. Highlighted: `C(5, 2) = C(4, 1) + C(4, 2) = 4 + 6 = 10`.

## Computing C(n, k), exactly and modulo a prime

Binomials get large quickly: `C(1000, 500)` has 300 digits. Which method fits depends on how many you need and whether there is a modulus.

**One exact value: multiply and divide alternately.** Start with 1 and for `i = 0, 1, …, k − 1` do `result = result * (n - i) // (i + 1)`. After step `i` the result is `C(n, i + 1)`, an integer, so every division is exact. Replace `k` by `min(k, n − k)` first. Python's `math.comb` does this faster. Do **not** reduce modulo `M` inside this loop: the `//` would then divide a residue, which is meaningless.

**Pascal's triangle.** Only additions, so it works for **every** modulus, prime or not. It costs `O(n²)` time and memory for all values up to row `n` (0.87 s for `n = 2000` in Python, about 2 million cells).

**Factorial tables, for a prime `p > n`.** Precompute `fact[i]` `= i! mod p` and `inv_fact[i]` `= (i!)⁻¹ mod p`. Then

```text
C(n, k) ≡ fact[n] · inv_fact[k] · inv_fact[n − k]   (mod p)
```

A single inverse is enough for the whole table. Compute `inv_fact[N]` by Fermat, then go **down** with `(i − 1)!⁻¹ = i!⁻¹ · i`, because `i! = (i − 1)! · i` (listing 2). Measured for `N = 10⁶` and `p = 10⁹ + 7`: tables in 0.32 s, then 100,000 queries in 0.02 s. By comparison, `math.comb(10**5, 5 * 10**4) % p` took 0.22 s for **one** value, since it builds a number of 99,992 bits first.

> **The condition n < p**
>
> If `n ≥ p`, then `n!` contains the factor `p`, so `fact[n]` is 0, and the inverse of a factorial that is 0 does not exist. With `p = 10⁹ + 7` and tables of size `10⁶` this never happens. For small primes such as 7 or 13, use Lucas's theorem (last section) or Pascal's triangle.

| situation | method | cost |
| --- | --- | --- |
| a few exact values | `math.comb`, or multiply/divide | `O(k)` big-integer steps |
| `n ≤` about 2000, any modulus | Pascal's triangle | `O(n²)` once |
| many queries, `n` up to about `10⁶`–`10⁷`, prime `p > n` | factorial tables | `O(n + log p)` once, `O(1)` each |
| huge `n`, small `k`, prime `p > k` | `n(n − 1) … (n − k + 1)` times `inv_fact[k]` | `O(k + log p)` |
| `n ≥ p`, small prime `p` | Lucas [Advanced] | `O(p)` once, `O(log n)` each (base `p`) |

## Stars and bars: distributing identical items

How many ways are there to give 5 identical sweets to 3 children, if a child may get none? In other words: how many solutions has `x₁ + x₂ + x₃ = 5` in integers `xᵢ ≥ 0`?

```text
array: [★, ★, |, |, ★, ★, ★]
highlighted indexes: 2, 3
```

The distribution (2, 0, 3): stars are sweets, bars are borders between children. Two neighbouring bars mean that the middle child gets nothing.

> **n items, k boxes: C(n + k − 1, k − 1)**
>
> Write the solution as `x₁` stars, a bar, `x₂` stars, a bar, …, `xₖ` stars. This is a row of `n + k − 1` symbols containing exactly `k − 1` bars. Conversely, every row with `n` stars and `k − 1` bars gives one solution: read off the group sizes. So solutions and rows correspond one to one, and a row is fixed by the positions of its bars. ∎ For the sweets: `C(7, 2) = 21`.

**Lower limits.** If everyone must get at least 1, hand out one each first and distribute the remaining `n − k` freely: `C(n − 1, k − 1)`. In general, with `xᵢ ≥ aᵢ`, substitute `yᵢ = xᵢ − aᵢ ≥ 0` and reduce `n` by the sum of the `aᵢ`.

**At most `n` in total** (`x₁ + … + xₖ ≤ n`): add one extra box for the unused items and get `C(n + k, k)`.

**Upper limits** (`xᵢ ≤ L`) cannot be substituted away. They are the standard use of inclusion–exclusion, next.

> **Identical or distinct?**
>
> Stars and bars needs **identical** items and **distinct** boxes. With 5 *different* books for 3 children, each book chooses its child, giving `3⁵ = 243` ways. The word "identical", or only the amounts being mentioned, is the signal.

## Inclusion–exclusion

How many numbers from 1 to 100 are divisible by 2 or by 3? There are 50 multiples of 2 and 33 multiples of 3, but adding them counts the 16 multiples of 6 twice. So `50 + 33 − 16 = 67`. For three sets, subtracting the pairwise overlaps removes the triple overlap once too often, and you add it back. The pattern continues:

```text
|A₁ ∪ … ∪ Aₙ|  =  Σ |Aᵢ|  −  Σ |Aᵢ ∩ Aⱼ|  +  Σ |Aᵢ ∩ Aⱼ ∩ Aₖ|  −  …
```

One term for every non-empty choice of sets: plus for an odd number of sets, minus for an even number.

> **Proof: every element is counted exactly once**
>
> Take an element that lies in exactly `t ≥ 1` of the sets. An intersection of `j` sets contains it exactly when all `j` are among those `t`, so it is counted in `C(t, j)` of the terms with `j` sets. Its total contribution is `C(t, 1) − C(t, 2) + C(t, 3) − …`. By the binomial theorem, `C(t, 0) − C(t, 1) + C(t, 2) − … = 0`, so the contribution equals `C(t, 0) = 1`. An element in none of the sets contributes 0 everywhere. ∎

It is most useful in the complementary form. Let `Aᵢ` be the objects that violate condition `i`. The number of objects violating **none** is

```text
Σ over all sets S of conditions   (−1)^|S| · (objects violating at least every condition in S)
```

The empty set S contributes the total number of objects.

It helps when "violating at least these" is easy to count while "violating exactly these" is not. There are `2ⁿ` terms, fine for up to about 20 conditions. If all intersections of the same size have equal counts, the terms collapse to `n + 1`, each multiplied by `C(n, j)`.

### Use 1: upper limits in stars and bars

Count the solutions of `x₁ + … + xₖ = n` with `0 ≤ xᵢ ≤ L`. "Violating condition `i`" means `xᵢ ≥ L + 1`, a lower limit, and those can be substituted. If `j` given variables violate, `n − j(L + 1)` items remain. The answer is `Σ (−1)ʲ · C(k, j) · C(n − j(L + 1) + k − 1, k − 1)` over all `j` with `j(L + 1) ≤ n` (listing 3).

### Use 2: Euler's φ

[Modular Arithmetic](https://sanoy24.github.io/dsa-academy-site/modular-arithmetic/index.md) promised a proof of `φ(m) = m · Π (1 − 1/p)`. A number in `1 … m` is coprime to `m` when no prime factor `p₁, …, pₜ` of `m` divides it. For a set `S` of these primes with product `d`, there are exactly `m/d` multiples of `d` up to `m`, because `d | m`. So `φ(m) = Σ (−1)^|S| · m/d`. Expanding the product `m(1 − 1/p₁)(1 − 1/p₂) …` gives the same terms: each bracket contributes either 1 or `−1/pᵢ`. ∎ For `m = 12`: `12 − 6 − 4 + 2 = 4`.

## The pigeonhole principle

**If `n + 1` objects are put into `n` boxes, some box holds at least two.** Otherwise there would be at most `n` objects. More generally, `N` objects in `k` boxes force a box with at least `⌈N/k⌉`. It counts nothing, but it proves that something **exists**, which is often the key step of an algorithm. The skill lies in choosing the boxes.

> **A block with a sum divisible by n**
>
> **Claim:** every list of `n` integers has a non-empty contiguous block whose sum is divisible by `n`. Take the `n + 1` prefix sums `X[0], …, X[n]` (objects) and their remainders mod `n` (boxes). Two prefixes, `X[i]` and `X[j]` with `i < j`, share a remainder. So the block `a[i..j-1]`, with sum `X[j] − X[i]`, is divisible by `n`. ∎

You have already used it: a sequence `x → f(x)` on a finite set must repeat ([Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md)); a list of `n + 1` numbers from `1 … n` contains a duplicate; the remainders of repunits must return ([Modular Arithmetic](https://sanoy24.github.io/dsa-academy-site/modular-arithmetic/index.md)); and a hash function with more keys than buckets must have collisions ([Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md)).

Do not confuse it with likelihood. A **guaranteed** shared birthday takes 367 people (366 possible days). But with 23 people the probability already exceeds one half (0.507, for 365 equally likely days), because there are `C(23, 2) = 253` pairs. That "birthday paradox" is why hash collisions appear long before a table is full.

## Derangements

`n` people put their hats in a box and each draws one at random. In how many ways does **nobody** get their own hat? Such a permutation without fixed points is called a **derangement**; the number is written `D(n)`.

> **Formula by inclusion–exclusion**
>
> Condition `i` is violated if person `i` gets their own hat. If `j` given people get their own hats, the others can be permuted freely: `(n − j)!` ways. There are `C(n, j)` such groups, and `C(n, j) · (n − j)! = n!/j!`. So
>
> ```text
> D(n) = n! · (1 − 1/1! + 1/2! − 1/3! + … ± 1/n!)
> ```
>
> The bracket is the beginning of the series for `1/e ≈ 0.3679`. So the chance that nobody gets their own hat is about 37%, almost independent of `n`. ∎

> **Recurrence: D(n) = (n − 1) · (D(n − 1) + D(n − 2))**
>
> Person 1 gets the hat of some person `i ≠ 1`: `n − 1` options. **Case A:** person `i` gets hat 1. The other `n − 2` people derange among themselves: `D(n − 2)`. **Case B:** person `i` does not get hat 1. Then everyone except person 1 still has exactly one forbidden hat among the `n − 1` remaining: their own, or for person `i` hat 1. That is a derangement of `n − 1`: `D(n − 1)`. ∎ With `D(0) = 1` and `D(1) = 0` the sequence is 1, 0, 1, 2, 9, 44, 265, 1854, …

The recurrence needs no division and works for every modulus. **Exactly `k` fixed points:** choose them and derange the rest, `C(n, k) · D(n − k)`.

## Catalan numbers and the reflection trick

How many correct bracket strings are there with `n` pairs? For `n = 3` there are 5: `((()))`, `(()())`, `(())()`, `()(())`, `()()()`. Read `(` as a step up and `)` as a step down. The string is correct exactly when the path starts and ends at height 0 and **never goes below 0**.

> **Cat(n) = C(2n, n) − C(2n, n + 1) = C(2n, n) / (n + 1)**
>
> **All paths** with `n` ups and `n` downs: `C(2n, n)`. Subtract the **bad** ones, which reach height `−1` at some point.
>
> **Reflect.** Take a bad path and the first moment it touches `−1`. After that moment swap every up with down. Before the swap the rest led from `−1` to 0, a net `+1`; now it has net `−1`, so the new path ends at `−2` and has `n − 1` ups and `n + 1` downs.
>
> **This is a one-to-one correspondence** between the bad paths and **all** paths ending at `−2`. Any path from 0 to `−2` must touch `−1`, as it moves in steps of 1. Swapping after its first touch gives back a bad path, and swapping twice changes nothing. So there are `C(2n, n + 1)` bad paths.
>
> **Simplify:** `C(2n, n + 1) = C(2n, n) · n/(n + 1)`, so the difference is `C(2n, n) · (1 − n/(n + 1)) = C(2n, n)/(n + 1)`. ∎

```text
array: [0, 1, 0, -1, 0, 1, 0]
hit -> index 3
highlighted indexes: 3
```

Heights of the bad string `())(()`, which first touches `−1` after three symbols. Swapping the remaining `(()` gives `))(`, and the path continues `−2, −3, −2`. It ends at `−2`, as the proof says.

**Recurrence.** In a non-empty correct string the first `(` closes somewhere: the string is `(` `X` `)` `Y` with `X` and `Y` correct. If `X` has `i` pairs, `Y` has `n − 1 − i`. So `Cat(n) = Σ Cat(i) · Cat(n − 1 − i)` over `i = 0 … n − 1`, with `Cat(0) = 1`. The sequence is 1, 1, 2, 5, 14, 42, 132, 429, 1430, …, growing like `4ⁿ/n^1.5`.

Whenever a structure splits into "one piece inside, the rest after", the same recurrence appears, and so do the same numbers:

- binary trees with `n` nodes, hence binary search trees on the keys `1 … n` (left subtree, right subtree);
- ways to parenthesize a product of `n + 1` factors ([Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md) optimizes over exactly these);
- triangulations of a convex polygon with `n + 2` sides;
- orders in which `n` items can leave a stack if they enter as `1, 2, …, n`;
- grid paths from corner to corner of an `n × n` square that never cross the diagonal.

## Lucas's theorem

*Advanced/Optional*

For a small prime `p ≤ n` the factorial tables break down. **Lucas's theorem** computes `C(n, k) mod p` from the base-`p` digits `nᵢ` and `kᵢ` of `n` and `k`:

```text
C(n, k)  ≡  C(n₀, k₀) · C(n₁, k₁) · C(n₂, k₂) · …   (mod p)
```

> **Proof with polynomials**
>
> For `0 < j < p` the prime `p` divides `C(p, j) = p!/(j!(p − j)!)`: it divides the numerator, but none of the factors in the denominator. So `(1 + x)ᵖ ≡ 1 + xᵖ (mod p)`. Applying this repeatedly, `(1 + x)^(pⁱ) ≡ 1 + x^(pⁱ)`.
>
> Write `n = Σ nᵢpⁱ`. Then `(1 + x)ⁿ ≡ Π (1 + x^(pⁱ))^nᵢ`. Compare the coefficients of `xᵏ`. On the left it is `C(n, k)`. On the right, the `i`-th bracket contributes `x^(jᵢpⁱ)` with coefficient `C(nᵢ, jᵢ)`, where `0 ≤ jᵢ ≤ nᵢ < p`. The exponents must add up to `k = Σ jᵢpⁱ`, and base-`p` representations are unique, so `jᵢ = kᵢ`. Only one term remains, the product of the `C(nᵢ, kᵢ)`. ∎

Example: `C(10, 3) = 120 ≡ 1 (mod 7)`. In base 7, `10 = 13₇` and `3 = 03₇`, and `C(1, 0) · C(3, 3) = 1` ✓. If some digit `kᵢ > nᵢ`, that factor is 0, and so is the whole product.

For `p = 2` this gives a neat test: `C(n, k)` is **odd exactly when every binary 1 of `k` is also a 1 of `n`**, that is, `n & k == k`. With precomputed factorials below `p` (listing 5), a query takes one step per digit, `O(log n)` in base `p`.

## See it

```text
1      
1 1     
1 2 1    
1 3 3 1   
1 4 6 4 1  
1 5 10 10 5 1 
1 6 15 20 15 6 1
```

Rows 0–6 of Pascal's triangle. Every entry is the sum of the one above and the one above-left. Row 6 adds up to 64.

```text
array: [★, |, ★, ★, ★, |, ★]
highlighted indexes: 1, 5
```

Stars and bars for `x₁ + x₂ + x₃ = 5`: this row means `(1, 3, 1)`. There are `C(7, 2) = 21` ways to place the two bars.

```text
array: [0, 1, 2, 1, 2, 1, 0]
highlighted indexes: 0, 6
```

Heights of the correct string `(()())`: never below 0, and back at 0. There are `Cat(3) = 5` such paths among the `C(6, 3) = 20` paths with three ups and three downs.

```text
n 0 1 2 3 4 5 6
D(n) 1 0 1 2 9 44 265
Cat(n) 1 1 2 5 14 42 132
```

Two sequences worth recognizing when your brute force prints them.

## The code

### Listing 1: Exact binomials, and checking formulas by listing

```python
from itertools import combinations, permutations
from math import comb, factorial, perm

def choose(n, k):
    """Exact C(n, k), without huge factorials."""
    if k < 0 or k > n:
        return 0
    k = min(k, n - k)
    result = 1
    for i in range(k):
        result = result * (n - i) // (i + 1)    # now result == C(n, i + 1): exact
    return result

print(choose(20, 10), comb(20, 10), choose(3, 5))                    # 184756 184756 0
print(perm(5, 2), len(list(permutations(range(5), 2))))              # 20 20
print(comb(5, 2), len(list(combinations(range(5), 2))))              # 10 10
print(factorial(11) // (factorial(4) * factorial(4) * factorial(2)))   # 34650
print(len(set(permutations("AABB"))), factorial(4) // (2 * 2))       # 6 6
```

- Lines 6–7: Out of range means 0 ways, not an error.
- Line 8: Symmetry: at most `n/2` iterations.
- Line 11: Multiply **before** dividing. `C(n, i) · (n − i)/(i + 1) = C(n, i + 1)` is an integer, so `//` loses nothing. `result // (i + 1) * (n - i)` would.
- Lines 15–18: The habit to copy: compare every formula with `itertools` on a small case.

### Listing 2: C(n, k) modulo a prime with factorial tables

```python
M = 10**9 + 7

def build_factorials(n, p=M):
    """fact[i] = i! and inv_fact[i] = 1/i! modulo the prime p, for 0 <= i <= n < p."""
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % p
    inv_fact = [1] * (n + 1)
    inv_fact[n] = pow(fact[n], p - 2, p)          # the only exponentiation
    for i in range(n, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % p     # 1/(i-1)! = i / i!
    return fact, inv_fact

FACT, INV_FACT = build_factorials(2000)

def ncr(n, k):
    if k < 0 or k > n:
        return 0
    return FACT[n] * INV_FACT[k] % M * INV_FACT[n - k] % M

print(ncr(5, 2), ncr(20, 10), ncr(3, 4))     # 10 184756 0
print(ncr(1000, 500))                        # 159835829
```

- Lines 5–7: Factorials going up. None is 0 modulo `p`, since every factor is below the prime `p`.
- Lines 9–11: One inverse at the top, then back down with one multiplication each: `O(n + log p)` instead of `O(n log p)`.
- Lines 17–18: This guard is essential in Python: `INV_FACT[n - k]` with a negative index would silently read from the end of the list.
- Line 19: Reduce between the multiplications. Python would tolerate one large product, a 64-bit language would not.

### Listing 3: Stars and bars with upper limits, and counting multiples

```python
from math import comb, lcm

def distribute(n, boxes, limit):
    """Solutions of x1 + ... + x_boxes = n with 0 <= xi <= limit (boxes >= 1)."""
    total = 0
    for j in range(boxes + 1):                    # j boxes are forced over the limit
        rest = n - j * (limit + 1)
        if rest < 0:
            break
        total += (-1) ** j * comb(boxes, j) * comb(rest + boxes - 1, boxes - 1)
    return total

def divisible_by_any(n, divisors):
    """How many x in 1..n are divisible by at least one of the divisors."""
    total = 0
    for mask in range(1, 1 << len(divisors)):
        common = lcm(*(d for i, d in enumerate(divisors) if mask >> i & 1))
        sign = 1 if mask.bit_count() % 2 else -1
        total += sign * (n // common)
    return total

print(distribute(5, 3, 5), distribute(5, 3, 2))     # 21 3
print(divisible_by_any(100, [2, 3]))                # 67
print(100 - divisible_by_any(100, [2, 3, 5]))       # 26
```

- Lines 6–10: Terms with the same number `j` of violated limits are equal, so there are only `boxes + 1` of them, weighted by `C(boxes, j)`.
- Lines 16–19: Here the terms differ, so all non-empty subsets are visited as masks. The numbers divisible by all chosen divisors are the multiples of their **lcm**, not of their product.
- Lines 22–24: With limit 2, the three solutions are the arrangements of 2, 2, 1.

### Listing 4: Derangements and Catalan numbers

```python
from math import comb

def derangements(n):
    """[D(0), ..., D(n)] by D(i) = (i - 1) * (D(i - 1) + D(i - 2))."""
    d = [1, 0] + [0] * (n - 1)
    for i in range(2, n + 1):
        d[i] = (i - 1) * (d[i - 1] + d[i - 2])
    return d[: n + 1]

def catalan(n):
    return comb(2 * n, n) // (n + 1)

def catalans_by_recurrence(n):
    cat = [1] + [0] * n
    for size in range(1, n + 1):
        cat[size] = sum(cat[i] * cat[size - 1 - i] for i in range(size))
    return cat

print(derangements(7))                     # [1, 0, 1, 2, 9, 44, 265, 1854]
print([catalan(n) for n in range(9)])      # [1, 1, 2, 5, 14, 42, 132, 429, 1430]
print(catalans_by_recurrence(8))           # [1, 1, 2, 5, 14, 42, 132, 429, 1430]
```

- Lines 5–8: The final slice handles `n = 0`. Only additions and multiplications, so you may reduce modulo anything after each step.
- Lines 10–11: Exact arithmetic. Modulo a prime use `ncr(2n, n) - ncr(2n, n + 1)`, which avoids the division altogether.
- Lines 13–17: The split `(X)Y`: `O(n²)`, but this form generalizes to problems with extra conditions.

### Listing 5: [Advanced] Lucas's theorem

```python
def lucas(n, k, p):
    """C(n, k) mod p for a (small) prime p and any n, k >= 0."""
    fact = [1] * p
    for i in range(1, p):
        fact[i] = fact[i - 1] * i % p
    result = 1
    while n or k:
        a, b = n % p, k % p                 # lowest base-p digits
        if b > a:
            return 0
        result = result * fact[a] * pow(fact[b] * fact[a - b], p - 2, p) % p
        n //= p
        k //= p
    return result

print(lucas(10, 3, 7), 120 % 7)                                 # 1 1
print(lucas(10**18, 10**17, 13))                                # 0
print(["".join(".#"[lucas(n, k, 2)] for k in range(n + 1)) for n in range(4)])   # ['#', '##', '#.#', '####']
```

- Lines 3–5: Digits are below `p`, so factorials up to `(p − 1)!` suffice, and none of them is 0 mod `p`.
- Lines 9–10: A digit of `k` exceeding the digit of `n` makes one factor, hence the product, 0. This also covers `k > n`.
- Line 11: `C(a, b)` with Fermat's inverse. For `p = 2` the exponent is 0 and the value 1, which is right: the only non-zero residue is its own inverse.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| `choose(n, k)`, exact | `O(1)` for `k = 0` or `n` | `Θ(min(k, n − k))` multiplications | `O(1)` big numbers | One multiplication and one division per step, on numbers of up to `n` bits (since `C(n, k) ≤ 2ⁿ`). |
| Pascal's triangle to row `n` | – | `Θ(n²)` | `Θ(n²)`, or `Θ(n)` for one row | One addition for each of about `n²/2` entries. |
| factorial tables | – | `Θ(n + log p)` | `Θ(n)` | Two passes with one multiplication per entry, and one exponentiation. |
| `ncr(n, k)` from the tables | – | `O(1)` | `O(1)` | Two modular multiplications. |
| inclusion–exclusion, general | – | `Θ(2ᵏ)` terms for `k` conditions | `O(1)` | One term for every subset of the conditions. |
| inclusion–exclusion, symmetric | – | `Θ(k)` terms | `O(1)` | All `C(k, j)` terms with `j` conditions are equal. |
| derangements `D(0) … D(n)` | – | `Θ(n)` | `O(n)`, or `O(1)` | The recurrence looks back two values. |
| `Cat(n)`: formula / recurrence | – | `O(1)` with tables to `2n` / `Θ(n²)` | `O(1)` / `Θ(n)` | Two binomials, against a sum of length `i` for every `i ≤ n`. |
| [Advanced] `lucas(n, k, p)` | – | `O(p + log n)` | `O(p)` | A factorial table below `p`, then one step per base-`p` digit. Each step has one inverse of cost `O(log p)`, and digits times `log p` is `O(log n + log p)`. |

**Theory against practice.** "Counting" rows treat a multiplication as `O(1)`, which holds modulo `p` but not for exact values: `math.comb(10**5, 5 * 10**4)` works on numbers of about 100,000 bits and took 0.22 s, while a table lookup takes about 0.2 µs. If you need exact values and many of them, reuse neighbours, as listing 1 does along a row. If you need only one binomial, building tables of size `10⁶` is a waste.

## Worked examples

### Poker hands: full house and two pairs

From a deck of 52 cards (13 ranks, 4 suits), how many 5-card hands are a full house (three of one rank, two of another)? How many are exactly two pairs (two of one rank, two of another, one of a third)?

**Step 1.** **Full house.** Rank of the triple: 13. Its suits: `C(4, 3) = 4`. Rank of the pair: 12. Its suits: `C(4, 2) = 6`. Product: `13 · 4 · 12 · 6 = 3744`.

**Step 2.** Overcounting test: given a hand such as K K K 5 5, the triple is the kings and the pair the fives. Every choice can be read off, so each hand is counted once ✓.

**Step 3.** **Two pairs, first attempt.** First pair: `13 · 6`; second pair: `12 · 6`; last card: 44 (the 11 other ranks). Product: 247,104.

**Step 4.** Test: given K K 5 5 2, which pair was "first"? It cannot be told: the hand is built twice. Divide by 2: 123,552.

**Step 5.** Or avoid the order from the start: choose the **set** of two pair ranks, `C(13, 2) = 78`, so `78 · 6 · 6 · 44 = 123,552` ✓.

**Takeaway:** In the full house the two ranks have different roles, so order matters. The two pairs have the same role, so it does not. Same shape, different count.

### C(10, 3) modulo 13 with inverse factorials

Compute `C(10, 3) mod 13` from factorials mod 13 only, and check the result against the exact value.

**Step 1.** Factorials mod 13: `3! = 6`. `7! = 5040 = 387 · 13 + 9 ≡ 9`. `8! ≡ 72 ≡ 7`, `9! ≡ 63 ≡ 11`, `10! ≡ 110 ≡ 6`.

```text
array: [1, 1, 2, 6, 11, 3, 5, 9, 7, 11, 6]
k -> index 3
n-k -> index 7
n -> index 10
highlighted indexes: 3, 7, 10
```

**Step 2.** Inverse of 6: `6 · 11 = 66 = 5 · 13 + 1`, so 11. Inverse of 9: `9 · 3 = 27 ≡ 1`, so 3.

**Step 3.** `6 · 11 · 3 = 198 = 15 · 13 + 3`. So `C(10, 3) ≡ 3 (mod 13)`.

**Step 4.** Exactly: `C(10, 3) = 120 = 9 · 13 + 3` ✓.

**Step 5.** With modulus 7 the method fails: `10! ≡ 0` and `7! ≡ 0` has no inverse. Lucas: digits `13₇` and `03₇`, `C(1, 0) · C(3, 3) = 1`, and `120 = 17 · 7 + 1` ✓.

**Takeaway:** Residues of factorials replace numbers of any size, as long as the prime is larger than `n`.

### Numbers up to 100 not divisible by 2, 3 or 5

Count them with inclusion–exclusion, and follow the number 60 through the calculation.

**Step 1.** Single conditions: `⌊100/2⌋ + ⌊100/3⌋ + ⌊100/5⌋ = 50 + 33 + 20 = 103`. That is already more than 100: many numbers are counted twice.

**Step 2.** Pairs: `⌊100/6⌋ + ⌊100/10⌋ + ⌊100/15⌋ = 16 + 10 + 6 = 32`. Triple: `⌊100/30⌋ = 3`.

**Step 3.** Union: `103 − 32 + 3 = 74`. Not divisible by any: `100 − 74 = 26`.

**Step 4.** 60 is divisible by 2, 3 and 5. It is counted 3 times in the first sum, subtracted 3 times in the second, and added once in the third: `3 − 3 + 1 = 1` ✓. The number 10 has `2 − 1 = 1` ✓.

**Step 5.** Why not `100 · (1/2) · (2/3) · (4/5) = 26.67`, the formula for `φ`? 100 is not a multiple of 30, so the divisions leave remainders. The product form is exact only for multiples of `2 · 3 · 5`: up to 90 it gives 24 exactly.

**Takeaway:** Alternate the signs, use floors, and test one element with several properties: its contributions must add up to 1.

### Reflection by hand for n = 3

Of the 20 strings with three `(` and three `)`, how many are incorrect? Trace the bijection for `())(()`, and count.

**Step 1.** Heights of `())(()`: 0, 1, 0, −1, 0, 1, 0. The first touch of `−1` is after the third symbol.

```text
array: [0, 1, 0, -1, 0, 1, 0]
hit -> index 3
highlighted indexes: 3
```

**Step 2.** Keep the first three symbols `())` and swap the rest: `(()` becomes `))(`. The new string `())))(` has two `(` and four `)`, and ends at `−2`.

```text
array: [0, 1, 0, -1, -2, -3, -2]
hit -> index 3
end -> index 6
highlighted indexes: 3, 6
```

**Step 3.** Back again: in `())))(` the first touch of `−1` is still after the third symbol, because the first three symbols did not change. Swapping the rest restores the original.

**Step 4.** So the bad strings are as many as the strings with two `(` and four `)`: `C(6, 2) = 15`. Correct strings: `20 − 15 = 5` ✓, the five listed in section D. The formula gives `20/4 = 5` ✓.

**Takeaway:** A bijection turns a condition on the whole path ("never below 0") into a condition on its end point, which a single binomial counts. The trick also solves "candidate A stays ahead during the whole count".

## Mistakes and edge cases

### Counting "at least one" by picking one first

"Pick one required item, then fill up freely" counts an object once for **every** required item it contains. Use the complement, or split by the exact number of required items: `C(3, 1) · C(4, 2) + C(3, 2) · C(4, 1) + C(3, 3) = 18 + 12 + 1 = 31`, the same as for the committees in section D.

### Reducing before an exact division

`comb(2 * n, n) % M // (n + 1)` is not `Cat(n) mod M`. Divide the exact value first, use `pow(n + 1, -1, M)`, or subtract two binomials.

### Missing the range check in ncr

With `k > n`, `INV_FACT[n - k]` has a negative index. Python reads an element from the end of the list and returns a plausible non-zero number. Return 0 for `k < 0` or `k > n` first.

### "C(n, k) mod p always works with factorials"

Only if `n < p` and `p` is prime. For `n ≥ p` the table contains zeros and the formula always yields 0: `C(10, 3) mod 7` is 1, but the tables give 0.

### "Stars and bars works for any distribution"

It needs identical items and distinguishable boxes. Distinct items into distinct boxes: `kⁿ`. If the boxes are identical as well, you are counting **partitions**, which have no simple formula and are computed by DP, like coin change.

### Zero and one

- `0! = 1`, `C(n, 0) = 1`, `C(0, 0) = 1`: there is one way to do nothing.
- `D(0) = 1` but `D(1) = 0`. `Cat(0) = 1`, the empty string.
- Stars and bars with zero boxes: 1 solution if `n = 0`, otherwise none. The formula has to be guarded.
- Tables for `Cat(n)` or `C(n + k, k)` need size `2n` or `n + k`, not `n`.
- After subtracting residues, the final `% M` brings the value back into range (and in Java or Go, add `M` first).

### Presenting a formula without a check

State the bijection in one sentence ("a route is fixed by which steps go right"), then verify the smallest interesting case aloud: "for a 2 × 2 grid that gives `C(4, 2) = 6`, and I can list them". If you have a computer, print the brute force for `n = 1 … 6` and compare. The sequences 1, 2, 5, 14, 42 and 1, 2, 9, 44 are worth recognizing.

## Summary

- **Rules:** add over disjoint cases, multiply along independent choices, divide by a **uniform** repetition, or subtract the complement. Test: can each choice be read off the finished object? If not, you overcount.
- **Binomial** `C(n, k) = n!/(k!(n − k)!)`, 0 outside `0 ≤ k ≤ n`. Pascal: `C(n, k) = C(n − 1, k − 1) + C(n − 1, k)`. Row sum `2ⁿ`, alternating sum 0. With equal items: `n!/(c₁! c₂! …)`.
- **Modulo a prime `p > n`:** tables of `i!` and `1/i!`, with a single inverse at the top, then `1/(i − 1)! = i/i!`. `O(n)` once, `O(1)` per query. Check `k > n` first.
- **Stars and bars:** `n` identical items into `k` distinct boxes: `C(n + k − 1, k − 1)`. Lower limits: hand out first. Upper limits: inclusion–exclusion.
- **Inclusion–exclusion:** objects violating no condition `= Σ (−1)^|S| · ` (violating at least `S`). An element in `t` sets contributes `C(t, 1) − C(t, 2) + … = 1`. `2ᵏ` terms, or `k + 1` if symmetric.
- **Pigeonhole:** more objects than boxes means two share a box. Use it with remainders to prove existence.
- **Derangements:** `D(n) = (n − 1)(D(n − 1) + D(n − 2))`, about `n!/e`. 1, 0, 1, 2, 9, 44.
- **Catalan:** `Cat(n) = C(2n, n) − C(2n, n + 1) = C(2n, n)/(n + 1)`: 1, 1, 2, 5, 14, 42. Bracket strings, binary trees, triangulations, stack orders.
- [Advanced] **Lucas:** `C(n, k) mod p` is the product of the binomials of the base-`p` digits.

### Templates

#### C(n, k) modulo a prime

```python
M = 10**9 + 7
fact = [1] * (N + 1)
for i in range(1, N + 1):
    fact[i] = fact[i - 1] * i % M
inv_fact = [1] * (N + 1)
inv_fact[N] = pow(fact[N], M - 2, M)
for i in range(N, 0, -1):
    inv_fact[i - 1] = inv_fact[i] * i % M

def ncr(n, k):
    if k < 0 or k > n:
        return 0
    return fact[n] * inv_fact[k] % M * inv_fact[n - k] % M
```

#### Stars and bars, with an upper limit

```python
def distribute(n, boxes, limit):
    total = 0
    for j in range(boxes + 1):
        rest = n - j * (limit + 1)
        if rest < 0:
            break
        total += (-1) ** j * comb(boxes, j) * comb(rest + boxes - 1, boxes - 1)
    return total
```

#### General inclusion–exclusion

```python
none_violated = 0
for mask in range(1 << k):                 # sets of violated conditions
    sign = -1 if mask.bit_count() % 2 else 1
    none_violated += sign * count_violating_at_least(mask)
```

## Practice problems

### Numbers with unique digits

- Level: beginner
- Patterns: Math / number theory, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-unique-digits

Return how many integers `x` with `0 ≤ x < 10ⁿ` have no repeated digit in their decimal representation.

#### Examples

```text
n = 2
=> 91

n = 0
=> 1
```

- All 100 numbers except 11, 22, …, 99.
- Only 0.

#### Constraints

- `0 ≤ n ≤ 8`

#### Hints

1. Split by the number of digits. These cases do not overlap.
2. For a number with `d` digits: how many options has the first digit? The second?
3. 9 for the first (not 0), then 9 (0 is allowed now, the first digit is not), then 8, 7, …

#### Brute force

Test every number.

```python
def count_unique_digits(n):
    return sum(len(set(str(x))) == len(str(x)) for x in range(10 ** n))
```

Time: `O(n · 10ⁿ)`. Space: `O(n)`.

#### Optimized solution

Sum rule over lengths, product rule within a length.

```python
def count_unique_digits(n):
    total, ways = 1, 9              # x = 0; one-digit numbers 1..9
    for length in range(1, n + 1):
        total += ways               # numbers with exactly this many digits
        ways *= 10 - length         # options for one more digit
    return total
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

A number with exactly `d ≥ 1` digits (0 is counted separately) has 9 options for the leading digit. Position `i + 1` must avoid the `i` different digits already used, which leaves `10 − i` options, however they were chosen. So the product rule applies, and the digits of a number reveal each choice, so nothing is counted twice. For `d > 10` a factor is 0, which is right: eleven digits cannot all differ (pigeonhole).

### One row of Pascal's triangle

- Level: easy
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-pascal-row

Return row `n` (from 0) of Pascal's triangle, `[C(n, 0), …, C(n, n)]`, in `O(n)` arithmetic operations and without `math.comb`.

#### Examples

```text
n = 4
=> [1, 4, 6, 4, 1]

n = 0
=> [1]
```

#### Constraints

- `0 ≤ n ≤ 500`

#### Hints

1. Building all rows costs `O(n²)`.
2. What is the ratio `C(n, k + 1) / C(n, k)`?
3. Multiply by `n − k` first, then divide by `k + 1`.

#### Brute force

Build every row from the previous one.

```python
def pascal_row(n):
    row = [1]
    for _ in range(n):
        row = [a + b for a, b in zip([0] + row, row + [0])]
    return row
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Walk along the row with the ratio of neighbours.

```python
def pascal_row(n):
    row = [1]
    for k in range(n):
        row.append(row[-1] * (n - k) // (k + 1))
    return row
```

Time: `O(n)` arithmetic operations. Space: `O(n)` output.

#### Why it works

From the factorial formula, `C(n, k + 1)/C(n, k) = (k! (n − k)!)/((k + 1)! (n − k − 1)!) = (n − k)/(k + 1)`. So `row[-1] * (n - k)` equals `(k + 1) · C(n, k + 1)`, a multiple of `k + 1`, and the integer division is exact. The brute force uses only additions. That makes it the version to use modulo a number that is not prime.

### Reach a position in exactly k steps

- Level: medium
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-reach-position

On the integer line you start at `start`. Each step moves 1 left or 1 right. Return the number of different step sequences of length exactly `k` that finish at `end`, modulo `10⁹ + 7`.

#### Examples

```text
start = 1, end = 2, k = 3
=> 3

start = 2, end = 5, k = 10
=> 0
```

- RRL, RLR, LRR.
- Parity: 10 steps change the position by an even amount.

#### Constraints

- `1 ≤ start, end ≤ 1000`
- `1 ≤ k ≤ 10⁶`

#### Hints

1. Let `r` be the number of steps to the right and `l` to the left. Which two equations hold?
2. `r + l = k` and `r − l = end − start`. So `r` is determined.
3. A sequence is fixed by which `r` of the `k` steps go right.

#### Brute force

A DP over positions, step by step.

```python
def ways_to_reach(start, end, k):
    M = 10**9 + 7
    ways = {start: 1}
    for _ in range(k):
        after = {}
        for x, w in ways.items():
            for y in (x - 1, x + 1):
                after[y] = (after.get(y, 0) + w) % M
        ways = after
    return ways.get(end, 0)
```

Time: `O(k²)`. Space: `O(k)`.

#### Optimized solution

One binomial, computed modulo a prime with a single inverse.

```python
def ways_to_reach(start, end, k):
    M = 10**9 + 7
    d = abs(end - start)
    if d > k or (k - d) % 2:
        return 0
    r = (k - d) // 2                    # steps away from the target: the smaller side
    top = bottom = 1
    for i in range(1, r + 1):           # C(k, r) = k(k-1)...(k-r+1) / r!
        top = top * (k - r + i) % M
        bottom = bottom * i % M
    return top * pow(bottom, M - 2, M) % M
```

Time: `O(k + log M)`. Space: `O(1)`.

#### Why it works

By symmetry assume `end ≥ start`, and let `d` be the distance. From `r + l = k` and `r − l = d` we get `l = (k − d)/2`. That is a non-negative integer exactly when `d ≤ k` and `k − d` is even; otherwise no sequence exists. If it is, **every** arrangement of `l` left and `r` right steps ends at the target, and different arrangements are different sequences. So there are `C(k, l)` of them. The denominator `l!` has only factors below the prime `M`, so it has an inverse.

### k-th permutation

- Level: medium
- Patterns: Math / number theory, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-kth-permutation

List all permutations of the digits `1 … n` in lexicographic order. Return the `k`-th one (counting from 1) as a string.

#### Examples

```text
n = 3, k = 3
=> "213"

n = 4, k = 9
=> "2314"
```

- 123, 132, 213, …

#### Constraints

- `1 ≤ n ≤ 9`
- `1 ≤ k ≤ n!`

#### Hints

1. How many permutations begin with 1? With 2?
2. The permutations form blocks of `(n − 1)!` by their first digit. In which block is index `k − 1`?
3. Use quotient and remainder, remove the chosen digit, and repeat with the next smaller factorial.

#### Brute force

Generate the permutations in order and take the `k`-th.

```python
from itertools import islice, permutations

def get_permutation(n, k):
    digits = "123456789"[:n]
    return "".join(next(islice(permutations(digits), k - 1, None)))
```

Time: `O(n · k)`, up to `O(n · n!)`. Space: `O(n)`.

#### Optimized solution

Skip whole blocks: each digit is the quotient by the next factorial.

```python
from math import factorial

def get_permutation(n, k):
    digits = list("123456789"[:n])
    k -= 1                                   # 0-based index
    out = []
    for remaining in range(n - 1, -1, -1):
        block = factorial(remaining)         # permutations per choice of this digit
        i, k = divmod(k, block)
        out.append(digits.pop(i))
    return "".join(out)
```

Time: `O(n²)` because of `pop`. Space: `O(n)`.

#### Why it works

**Invariant:** `k` is the 0-based position of the answer among all arrangements of the remaining digits, in lexicographic order. These arrangements come in blocks with the same first digit, in increasing order of that digit, each with `(m − 1)!` members for `m` remaining digits. So the first digit has index `⌊k/(m − 1)!⌋` in the sorted list of remaining digits, and `k mod (m − 1)!` is the position within the block. `digits` stays sorted after `pop`, so the argument applies again.

The quotients are the digits of `k` in the **factorial number system**. Computing them in the other direction gives the rank of a permutation: the sum of (number of smaller unused digits) times `(m − 1)!`.

### Distribute candies among children

- Level: medium
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-candies-with-limit

Return the number of ways to distribute `n` identical candies among 3 children so that no child gets more than `limit` candies. A child may get none.

#### Examples

```text
n = 5, limit = 2
=> 3

n = 3, limit = 3
=> 10
```

- (1, 2, 2), (2, 1, 2), (2, 2, 1).

#### Constraints

- `1 ≤ n ≤ 10⁸`
- `1 ≤ limit ≤ 10⁸`

#### Hints

1. Without the limit it is stars and bars: `C(n + 2, 2)`.
2. Count the distributions in which a given child gets **more** than the limit: hand that child `limit + 1` candies first.
3. Two children over the limit are subtracted twice. Add them back.

#### Brute force

Try all amounts for the first two children.

```python
def distribute_candies(n, limit):
    ways = 0
    for a in range(min(n, limit) + 1):
        for b in range(min(n - a, limit) + 1):
            if n - a - b <= limit:
                ways += 1
    return ways
```

Time: `O(min(n, limit)²)`. Space: `O(1)`.

#### Optimized solution

Inclusion–exclusion over the number of children forced over the limit.

```python
def distribute_candies(n, limit):
    def free(m):                             # x + y + z = m without upper limits
        return (m + 2) * (m + 1) // 2 if m >= 0 else 0
    over = limit + 1
    return free(n) - 3 * free(n - over) + 3 * free(n - 2 * over) - free(n - 3 * over)
```

Time: `O(1)`. Space: `O(1)`.

#### Why it works

Let `Aᵢ` be the distributions in which child `i` gets at least `limit + 1`. Give those candies to child `i` first. The rest is distributed freely, so `|Aᵢ| = free(n − over)`, and likewise two or three given children leave `n − 2 · over` or `n − 3 · over`. There are 3 single sets, 3 pairs and 1 triple. Inclusion–exclusion gives the number of distributions in none of the sets, which are the allowed ones.

**The guard `m >= 0` is necessary.** For `m = −1` and `m = −2` the polynomial happens to be 0, but for `m = −3` it gives `(−1)(−2)/2 = 1`, a phantom solution.

### Count anagrams of a sentence

- Level: hard
- Patterns: Math / number theory, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-count-anagrams

`s` consists of words separated by single spaces. A string is an anagram of `s` if its `i`-th word is a permutation of the `i`-th word of `s`, for every `i`. Return the number of **distinct** anagrams of `s`, modulo `10⁹ + 7`.

#### Examples

```text
s = "too hot"
=> 18

s = "aa"
=> 1
```

- 3 arrangements of "too" times 6 of "hot".

#### Constraints

- `1 ≤ |s| ≤ 10⁵`
- lowercase letters and single spaces

#### Hints

1. The words are independent. Which rule combines them?
2. A word of length `L` has `L!` arrangements if all its letters differ. What do equal letters change?
3. Multiply all numerators and all denominators separately. One inverse at the end is enough.

#### Brute force

Generate the set of permutations of every word.

```python
from itertools import permutations

def count_anagrams(s):
    result = 1
    for word in s.split():
        result = result * len(set(permutations(word))) % (10**9 + 7)
    return result
```

Time: `O(L · L!)` for the longest word length `L`. Space: `O(L · L!)`.

#### Optimized solution

Multinomial per word, built letter by letter; one modular inverse in total.

```python
def count_anagrams(s):
    M = 10**9 + 7
    top = bottom = 1
    for word in s.split():
        count = {}
        for i, ch in enumerate(word, 1):
            count[ch] = count.get(ch, 0) + 1
            top = top * i % M                  # ends as len(word)!
            bottom = bottom * count[ch] % M    # ends as the product of count! per letter
    return top * pow(bottom, M - 2, M) % M
```

Time: `O(|s| + log M)`. Space: `O(1)`: at most 26 counters.

#### Why it works

**One word.** Label equal letters to make them different: `L!` arrangements. Permuting the labels of equal letters does not change the visible word, so each visible word arises exactly `c₁! · c₂! · …` times. By the division rule there are `L!/(c₁! c₂! …)` words. When a letter appears for the `j`-th time, the loop multiplies `bottom` by `j`, which builds `c!` for each letter.

**The sentence.** The words are chosen independently: product rule. `bottom` is a product of numbers of at most `10⁵`, none divisible by the prime `M`, so its inverse exists. The product of all quotients is the quotient of the products, so a single inverse is enough.

### Reorder an array to get the same BST

- Level: interview
- Patterns: Math / number theory, Tree DP, BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/combinatorics/#pr-combinatorics-same-bst

`nums` is a permutation of `1 … n`. Inserting its elements in order into an empty binary search tree gives some tree. Return the number of **other** orders of `nums` that give the same tree, modulo `10⁹ + 7`.

#### Examples

```text
nums = [2, 1, 3]
=> 1

nums = [3, 4, 5, 1, 2]
=> 5

nums = [1, 2, 3]
=> 0
```

- [2, 3, 1] gives the same tree.

#### Constraints

- `1 ≤ n ≤ 1000`

#### Hints

1. Which element must be first in every such order?
2. The smaller elements go to the left subtree and the larger ones to the right. Do they influence each other?
3. If the left part can be ordered in `a` ways and the right part in `b` ways, in how many ways can the two sequences be interleaved?

#### Brute force

Build the tree for every permutation and compare.

```python
from itertools import permutations

def num_of_ways(nums):
    def shape(order):
        if not order:
            return None
        root = order[0]
        return (root, shape([x for x in order if x < root]),
                      shape([x for x in order if x > root]))
    target = shape(nums)
    return (sum(shape(p) == target for p in permutations(nums)) - 1) % (10**9 + 7)
```

Time: `O(n! · n²)`. Space: `O(n²)`.

#### Optimized solution

Every node contributes a factor `C(size − 1, left size)`, the number of ways to interleave its two subtrees.

```python
def num_of_ways(nums):
    M, n = 10**9 + 7, len(nums)
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % M
    inv = [1] * (n + 1)
    inv[n] = pow(fact[n], M - 2, M)
    for i in range(n, 0, -1):
        inv[i - 1] = inv[i] * i % M

    ways, stack = 1, [nums]                  # explicit stack: a sorted input has depth n
    while stack:
        order = stack.pop()
        if len(order) <= 2:                  # only one order possible
            continue
        root = order[0]
        left = [x for x in order if x < root]
        right = [x for x in order if x > root]
        a, b = len(left), len(right)
        ways = ways * fact[a + b] % M * inv[a] % M * inv[b] % M   # C(a + b, a)
        stack += [left, right]
    return (ways - 1) % M
```

Time: `O(n²)` worst case for a chain, `O(n log n)` for a balanced tree. Space: `O(n)` to `O(n²)` for the partial lists on the stack.

#### Why it works

The first element becomes the root, so it is fixed. An order of the rest gives the same tree exactly when its smaller elements, read in order, build the same left subtree and its larger elements build the same right subtree: an insertion on one side never looks at the other side. So an order is described uniquely by three independent choices: a valid left order, a valid right order, and the set of positions among the `a + b` remaining ones that belong to the left elements. That gives `f = C(a + b, a) · f(left) · f(right)`.

Unrolling the recursion, `f` is the product of `C(a + b, a)` over all nodes, in any sequence, so a stack replaces recursion. Recursion would exceed Python's default limit for a sorted array of 1,000 elements. A part with at most 2 elements has one order: with two, the second is a child of the first. Subtract 1 for the given order. The `% M` makes the result non-negative even if `ways` is reduced to 0.

Next chapter: [Segment Trees](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md)
