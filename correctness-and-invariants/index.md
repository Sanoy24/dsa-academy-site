---
title: "Proving Code Correct: Invariants and Induction"
description: "Learn to prove an algorithm correct with loop invariants, induction and termination arguments, using short Python examples. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/
chapter: 5
part: "Foundations"
label: Essential
prerequisites: ["math-foundations"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Proving Code Correct: Invariants and Induction

Loop invariants and induction as everyday tools.

Chapter 5 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State what it means for code to be **correct**: a specification made of a **precondition** and a **postcondition**, plus **termination**.
- Explain why tests can show a bug but never its absence, and use a **counterexample** to refute a claim.
- Write a proof by **mathematical induction**: base case, inductive hypothesis, inductive step.
- Prove a loop correct with a **loop invariant** in three parts: initialization, maintenance and termination.
- Prove a loop **terminates** with a **variant**: a non-negative integer that strictly decreases on every iteration.
- Design loops *from* an invariant (the meaning of each pointer first, the code second), and so avoid off-by-one errors.
- Check invariants in practice with `assert` and **stress testing** against a brute-force solution.
- Use strong induction and the smallest-counterexample argument, and see how they prove recursive code correct. [Advanced]

**Builds on:**

- [Math You Need: Logs, Sums and Growth](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md): The arithmetic and geometric series (proved again here by induction), floors and the count `b − a + 1` of an inclusive range (used for the variant of binary search), and `log₂ n` as a halving count.

## Introduction

A bridge engineer does not build a bridge, drive 50 trucks over it and declare it safe. They *calculate* that every beam can carry its load, for every load the bridge is designed for. The trucks are a check on the calculation, not a replacement for it.

Programmers usually stop at the trucks. We run a few examples, they pass, and we move on, until an input nobody tried (an empty list, a negative number, the target in the very last position) breaks the code in production or in an interview. This chapter gives you the calculation: short, practical arguments that a piece of code is right for **every** valid input.

There are only two tools, and they are really one. **Induction** proves that a statement holds for `n = 0, 1, 2, …` by showing the first case and showing that each case carries over to the next, like dominoes. A **loop invariant** is induction applied to a loop: a fact that is true before the first iteration and that every iteration keeps true. Used well, they do more than prove code correct after the fact. They tell you how to write it, and they make off-by-one errors almost impossible.

**Predict:** The formula `n² + n + 41` gives a prime number for `n = 0, 1, 2, …, 39`: forty cases in a row. Is it prime for every `n ≥ 0`? Answer yes or no.

**Answer:** no. **No.** At `n = 40` it gives `1600 + 40 + 41 = 1681 = 41 × 41`. Forty passing cases proved nothing; one counterexample settles it. Code is the same: passing tests is evidence, not proof.

## What "correct" means: specifications

Code can only be correct *with respect to* something: a statement of what it is supposed to do. That statement is a **specification**, and it has two halves.

- **Precondition:** what the caller promises about the input. *"`a` is a non-empty list of numbers."*
- **Postcondition:** what the function promises about the result, whenever the precondition held. *"The return value is an element of `a`, and no element of `a` is larger."*

A function is **correct** if, for *every* input that satisfies the precondition, it finishes and the postcondition holds. That splits into two separate claims, proved in different ways:

Correctness has two halves. A loop that never stops is "partially correct" but useless.

| Claim | Meaning | Proved with |
| --- | --- | --- |
| **Partial correctness** | if the function returns, the answer satisfies the postcondition | invariants and induction |
| **Termination** | the function does return, on every valid input | a variant: something that shrinks |
| **Total correctness** | both together | both together |

Writing the specification down is half the work, because most bugs are disagreements about it. Does "find the maximum" accept an empty list? If two elements tie, which index is returned? Is the list allowed to contain duplicates? A function cannot be right or wrong until these questions are answered.

> **Clarify the specification first**
>
> Before writing code in an interview, ask about the precondition and postcondition out loud: "Can the list be empty? Can values be negative? If there are several answers, which one do you want?" Interviewers deliberately leave these open, and asking is part of what they score.

What about inputs that break the precondition? The specification says nothing about them, so the function may do anything. In practice, good code either rejects them clearly (raise a `ValueError`) or the docstring says plainly what is assumed. Silently returning a wrong value is the one bad choice.

## Tests find bugs; arguments rule them out

A test checks one input. A function on lists has infinitely many possible inputs. So no finite number of passing tests can show that the function is right for all of them, as `n² + n + 41` showed above. But a single failing input proves the function is wrong. That asymmetry is the whole story:

- To show a claim is **false**, one **counterexample** is enough: an input that satisfies the precondition but breaks the postcondition.
- To show a claim is **true** for all inputs, you need an **argument**: a reason that does not depend on which input you picked.

> **A function that passes every obvious test**
>
> ```python
> def find_max(a):
>     best = 0
>     for x in a:
>         if x > best:
>             best = x
>     return best
> ```
>
> `find_max([3, 1, 4])` is 4, `find_max([7])` is 7, `find_max([2, 9, 9])` is 9. All correct. But `find_max([-5, -2])` returns 0, which is not even in the list. The bug is the assumption, hidden in `best = 0`, that some element is at least 0. The precondition never promised that.

Testing still matters: arguments can contain mistakes, and tests catch them. The practical method is both. Reason about why the code works, then test the inputs where that reasoning is most likely to be wrong:

Where to aim your tests: the places reasoning most often goes wrong.

| Edge case | Typical bug it exposes |
| --- | --- |
| empty input | reading `a[0]`, dividing by `len(a)` |
| one element; two elements | loops that run zero times, pointers that start equal |
| all elements equal; duplicates | `<` versus `<=`, which index is returned |
| negative numbers, zero | starting values like `best = 0` |
| already sorted; reverse sorted | the best or worst case of the algorithm |
| answer at the first or last position | off-by-one loop bounds |
| largest allowed input | too slow, or (in other languages) overflow |

## Mathematical induction

Induction proves that a statement `P(n)` is true for every integer `n ≥ n₀`. Think of an infinite row of dominoes, one for each `n`. To be sure they all fall, you need exactly two facts:

1. **Base case:** the first domino falls. Prove `P(n₀)` directly.
2. **Inductive step:** whenever one domino falls, the next one falls too. Prove that for every `k ≥ n₀`, *if* `P(k)` is true *then* `P(k + 1)` is true. The assumption "`P(k)` is true" is called the **inductive hypothesis**.

Why is that enough? `P(n₀)` holds by the base case. The step with `k = n₀` turns it into `P(n₀ + 1)`. The step with `k = n₀ + 1` gives `P(n₀ + 2)`, and so on: every `n` is reached after finitely many steps. Notice what the step does *not* do: it does not assume what we want to prove. It proves an implication, "if `k` then `k + 1`", for an arbitrary `k`.

> **Proof: 1 + 2 + … + n = n(n + 1)/2 for every n ≥ 1**
>
> **Base case** `n = 1`: the left side is 1 and the right side is `1 × 2 / 2 = 1`. Equal.
>
> **Inductive step.** Assume, for some `k ≥ 1`, that `1 + … + k = k(k + 1)/2` (the inductive hypothesis). Then
>
> ```text
> 1 + … + k + (k + 1)  =  k(k + 1)/2 + (k + 1)  =  (k + 1)(k/2 + 1)  =  (k + 1)(k + 2)/2
> ```
>
> The first equality uses the hypothesis; the rest is algebra (factor out `k + 1`). The result is the formula with `n = k + 1`. So `P(k)` implies `P(k + 1)`, and by induction the formula holds for all `n ≥ 1`. ∎

This is a second proof of the formula from [Chapter 4](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md), and it shows a typical feature of induction: it *verifies* a formula you already have, but it does not tell you how to find one. Gauss's pairing found it; induction checks it with no cleverness at all.

> **Proof: 1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1 for every k ≥ 0**
>
> **Base** `k = 0`: `1 = 2¹ − 1`. **Step:** assume `1 + … + 2ᵏ = 2ᵏ⁺¹ − 1`. Adding the next term, `2ᵏ⁺¹ − 1 + 2ᵏ⁺¹ = 2 × 2ᵏ⁺¹ − 1 = 2ᵏ⁺² − 1`, which is the claim for `k + 1`. ∎

An induction proof has a fixed shape, and writing out that shape is most of the work: state `P(n)` precisely, prove the base, write "assume `P(k)`", and aim at `P(k + 1)`. If you cannot say exactly what `P(n)` is, the proof will not go through.

## Loop invariants

A **loop invariant** is a statement about the program's variables that is true every time execution reaches the top of the loop, just before the loop condition is checked. Proving a loop correct with an invariant takes three steps, and they are an induction on the number of iterations:

The three parts of an invariant proof. The third is the reason for choosing that invariant.

| Step | What you show | Induction equivalent |
| --- | --- | --- |
| **Initialization** | the invariant is true before the first iteration | base case |
| **Maintenance** | if it is true before an iteration, it is still true before the next | inductive step |
| **Termination** | when the loop stops, the invariant *plus the reason it stopped* gives the postcondition | using the result |

Here is a correct maximum function, with the invariant as a comment:

```python
def find_max(a):            # precondition: a is non-empty
    best = a[0]
    for i in range(1, len(a)):
        # Invariant: best == max(a[0..i-1])
        if a[i] > best:
            best = a[i]
    return best
```

- **Initialization.** Before the first iteration `i = 1`, and `best` is `a[0]`, the maximum of the one-element prefix `a[0..0]`. True.
- **Maintenance.** Suppose `best` is the maximum of `a[0..i-1]`. The maximum of `a[0..i]` is the larger of that and `a[i]`. The `if` sets `best` to exactly that: it changes only when `a[i]` is larger. So before the next iteration (`i + 1`), `best` is the maximum of `a[0..i]`. True.
- **Termination.** The loop ends when `i` has run through `len(a) - 1`, so the next value would be `i = len(a)`. The invariant then says `best` is the maximum of `a[0..len(a)-1]`, the whole list. That is the postcondition. ∎

Compare the broken version with `best = 0`: its maintenance step is fine, but **initialization fails**. Before the loop, 0 is not the maximum of anything in the list. The proof shows exactly where the bug is, and it points straight at the counterexample: a list whose elements are all below 0.

### Choosing an invariant

Almost every useful invariant has the same form: *it says what the loop has achieved on the part of the input it has already processed.* "`total` is the sum of the first `i` elements." "Everything left of `lo` is smaller than the target." "`a[:w]` holds the kept elements, in order." Two tests tell you whether a candidate is good:

- **Strong enough?** At exit, together with the stopping condition, does it imply the postcondition? "`best` is an element of the list" is a true invariant of `find_max`, but too weak to prove anything useful.
- **Maintainable?** Can one iteration restore it using only the invariant itself? If you need to know more than it says, strengthen it.

Indices in invariants are where off-by-one errors hide. This course writes `a[0..i-1]` for an inclusive range and `a[:i]` (Python slice notation) for the half-open one; they mean the same elements.

## Termination: something must shrink

A `for` loop over a list or a `range` stops by itself: it has a fixed number of iterations. A `while` loop needs a proof. The standard one is a **variant** (also called a measure or bound function): an expression in the program's variables that

1. is an **integer**,
2. is **at least 0** whenever the loop is about to run another iteration, and
3. **strictly decreases** (by at least 1) on every iteration.

If a variant exists, the loop terminates: a non-negative integer cannot decrease forever, so after at most (its starting value) iterations the loop must stop. As a bonus, the starting value is an upper bound on the number of iterations, which is often the first step of a running-time analysis.

Variants for common loops. Finding one is usually a matter of asking "what gets smaller?"

| Loop | Variant | Why it shrinks |
| --- | --- | --- |
| `while i < n: … i += 1` | `n − i` | `i` grows by 1, so `n − i` falls by 1 |
| `while n > 1: n //= 2` | `n` | `⌊n/2⌋ < n` for `n ≥ 1`: at least 1 smaller |
| binary search `while lo <= hi` | `hi − lo + 1`, the number of candidates | each step moves `lo` above `mid` or `hi` below it |
| `while b > 0: a, b = b, a % b` (Euclid) | `b` | `a % b` is always less than `b` |

> **A loop nobody can prove terminates**
>
> ```python
> def collatz_steps(n):
>     steps = 0
>     while n != 1:
>         n = n // 2 if n % 2 == 0 else 3 * n + 1
>         steps += 1
>     return steps
> ```
>
> `n` sometimes goes up (`3n + 1`) and sometimes down, so it is not a variant. Every number anyone has tried reaches 1 (`collatz_steps(27)` is 111, after climbing as high as 9,232), but whether this loop stops for *every* `n ≥ 1` is the **Collatz conjecture**, open since 1937. Without a variant, testing billions of cases still proves nothing.

Most infinite loops in practice come from an update that sometimes fails to shrink the variant. The classic one is `lo = mid` in a binary search: when `hi = lo + 1`, `mid` equals `lo`, so `lo = mid` changes nothing and the loop spins forever. Checking that every branch strictly decreases the variant catches this before running anything.

## Designing with invariants

Invariants are most useful *before* the code exists. Decide what each variable means, write that down as the invariant, and the code is nearly forced: the initial values must make the invariant true, each update must keep it true, and the loop must stop exactly when the invariant implies the answer.

**Example: put every even number before every odd number, in place.** Picture the list split into three regions by two indices `w` (write) and `i` (read):

```text
a[0 .. w−1] all even   |   a[w .. i−1] all odd   |   a[i .. n−1] not yet seen
```

The invariant, as a picture. Each iteration moves one element out of the "not seen" region.

- **Initialization** forces `w = 0` and `i = 0`: the even and odd regions are then empty, and an empty region satisfies any "all" statement.
- **Maintenance** forces the body. Look at `a[i]`. If it is odd, it already belongs at the end of the odd region: just advance `i`. If it is even, swap it with `a[w]` (the first odd element, or `a[i]` itself if the odd region is empty), then advance both `w` and `i`.
- **Termination** forces the loop bound: stop when the unseen region is empty, `i = n`. The invariant then says the list is evens followed by odds.

```python
def evens_first(a):
    w = 0
    for i in range(len(a)):
        # Invariant: a[:w] all even, a[w:i] all odd
        if a[i] % 2 == 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    return a
```

Nothing here was guessed. Even the subtle case, an empty odd region where `w == i` and the swap exchanges an element with itself, is covered by the maintenance argument. The same three-region idea, with one more region, solves the Dutch national flag problem in Practice, and it is the heart of the partition step of [Quick Sort and Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md).

### Inclusive or half-open: pick one and say it

For two pointers that fence in a range, the single most important design decision is whether the range is **inclusive** (`a[lo..hi]`, loop `while lo <= hi`, empty when `lo > hi`) or **half-open** (`a[lo:hi]`, loop `while lo < hi`, empty when `lo == hi`). Either works. Mixing them, such as an inclusive `hi = len(a) - 1` with a half-open loop test `lo < hi`, is the most common binary-search bug of all: it silently skips the last candidate. Write the choice in a comment.

## Checking in practice: assertions and stress tests

A proof on paper can have a mistake, and code can drift from its proof. Two cheap tools connect them.

### Assertions

`assert condition, message` raises `AssertionError` if the condition is false. Putting the invariant in an `assert` at the top of the loop turns your proof into a check that runs on every iteration of every test:

```python
for i in range(1, len(a)):
    assert best == max(a[:i]), (i, best)     # the invariant, checked
    if a[i] > best:
        best = a[i]
```

Keep two costs in mind. The check `max(a[:i])` is `O(i)`, so it turns an `O(n)` loop into `O(n²)`: use it while developing, then delete or comment it out. And Python skips every `assert` when run with `python -O`, so never use one to validate user input; raise an exception for that.

### Stress testing

A **stress test** compares the fast solution with a slow solution that is obviously correct (usually the brute force), on thousands of small random inputs, and stops at the first disagreement. Small inputs matter: a counterexample of length 3 is easy to trace by hand, while one of length 10,000 is not. When you are unsure whether an idea is right, five minutes of stress testing is the quickest way to find out. The listing *Stress-testing a binary search* in The code shows the whole method.

> **In interviews**
>
> You cannot stress test in an interview, but you can do the same thing by hand: state the invariant, then trace the code on the smallest edge cases (empty, one element, target at either end). Saying "the invariant is that the answer, if it exists, is in `a[lo..hi]`" is one of the clearest signals of strong reasoning you can give.

## Strong induction, smallest counterexamples and recursion

*Advanced/Optional*

In ordinary induction the step uses only `P(k)` to prove `P(k + 1)`. Sometimes the next case depends on a case further back. **Strong induction** allows the step to assume *all* earlier cases: prove `P(k + 1)` from `P(n₀), P(n₀ + 1), …, P(k)`. It is no stronger logically (the dominoes still fall in order), just more convenient.

> **Every integer n ≥ 2 is a product of primes**
>
> **Base:** 2 is prime, so it is a product of one prime. **Step:** take `k + 1 ≥ 3` and assume every integer from 2 to `k` is a product of primes. If `k + 1` is prime, done. Otherwise `k + 1 = a × b` with `2 ≤ a, b ≤ k`. By the hypothesis, `a` and `b` are each products of primes, so their product is too. ∎ Ordinary induction would not work: knowing about `k` says nothing about `k + 1`, but knowing about `a` and `b` (which can be anything below `k + 1`) does.

### The smallest counterexample

An equivalent way to run an induction is by contradiction. Suppose the claim fails for some `n`. Then there is a *smallest* failing `n` (every non-empty set of non-negative integers has a smallest member: the **well-ordering principle**). Show that this smallest failure implies a smaller one, which is impossible. This form is especially natural for greedy algorithms and is how many proofs in [Greedy Algorithms and Their Proofs](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) are written.

### Recursion is induction

A recursive function is proved correct by strong induction on the size of its input. Base case: the function's base case returns the right answer. Step: assuming every recursive call on a *smaller* input returns the right answer (the inductive hypothesis), show the function combines them into the right answer. This is what "trust the recursive call" means in [Chapter 10](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): it is not faith, it is the inductive hypothesis. Termination needs a variant too: the input size must shrink on every call and the base case must catch the smallest sizes.

In the research literature a specification is often written as a **Hoare triple** `{P} S {Q}`: if precondition `P` holds before statement `S` runs, then postcondition `Q` holds after it. The loop-invariant method is the rule for proving triples about `while` loops.

## See it

*Interactive figure on the page: Step through binary search and watch the invariant: **if the target is in the list, it is inside `lo..hi`**. Every step discards only positions that cannot hold the target, and `hi − lo + 1` strictly shrinks, so the search ends.*

```text
array: [2, 4, 7, 5, 6, 3]
w -> index 2
i -> index 4
highlighted indexes: 0, 1
```

`evens_first` midway. `a[:w]` (highlighted) is all even, `a[w:i]` = 7, 5 is all odd, and `a[i:]` has not been looked at. Next, 6 is even: swap it with `a[w]` = 7 and advance both pointers.

```text
array: [0, 0, 1, 1, 2, 0, 1, 2, 2]
lo -> index 2
i -> index 4
hi -> index 6
highlighted indexes: 4, 5, 6
```

The Dutch national flag invariant: `a[:lo]` are 0, `a[lo:i]` are 1, `a[i..hi]` (highlighted) is unsorted, and `a[hi+1:]` are 2. Each step shrinks the unsorted middle by one.

## The code

### Listing 1: An invariant, stated and checked

```python
def find_max(a):
    """Largest element of a non-empty list."""
    if not a:
        raise ValueError("find_max needs a non-empty list")
    best = a[0]
    for i in range(1, len(a)):
        # Invariant: best == max(a[:i])
        if a[i] > best:
            best = a[i]
    # Exit: i reached len(a) - 1, so best == max(a[:len(a)])
    return best

def find_max_checked(a):
    """Same function with its invariant asserted: O(n^2), for testing only."""
    best = a[0]
    for i in range(1, len(a)):
        assert best == max(a[:i]), (i, best)
        if a[i] > best:
            best = a[i]
    assert best == max(a)
    return best

print(find_max([3, 1, 4, 1, 5]))     # 5
print(find_max([-5, -2]))            # -2
print(find_max_checked([2, 9, 9]))   # 9
```

- Lines 3–4: The precondition, enforced. Reading `a[0]` on an empty list would raise a confusing `IndexError`; a clear `ValueError` states which promise the caller broke.
- Line 5: **Initialization:** `best` starts as the maximum of the prefix `a[:1]`. Starting from 0 instead would break the invariant before the loop even begins.
- Lines 6–9: **Maintenance:** the maximum of `a[:i+1]` is the larger of `max(a[:i])` (that is `best`) and `a[i]`. The `if` computes exactly that.
- Lines 10–11: **Termination:** the loop has covered every index, so the invariant now describes the whole list: the postcondition.
- Lines 13–21: The same loop with its invariant asserted on every iteration. If a later edit breaks the reasoning, the first failing test pinpoints the iteration and the value.

### Listing 2: Binary search, with its invariant and variant

```python
def binary_search(a, target):
    """Index of target in the sorted list a, or -1 if it is absent."""
    lo, hi = 0, len(a) - 1
    # Invariant: if target is in a, its index is in lo..hi (inclusive).
    # Variant:   hi - lo + 1, the number of remaining candidates.
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1     # a[lo..mid] are all < target: none can be it
        else:
            hi = mid - 1     # a[mid..hi] are all > target: none can be it
    return -1                # lo > hi: no candidates left

print(binary_search([3, 8, 12, 17, 21], 17))   # 3
print(binary_search([3, 8, 12, 17, 21], 10))   # -1
print(binary_search([], 5))                    # -1
```

- Lines 3–5: `lo..hi` starts as the whole list (`0..len(a)-1`), so the invariant holds trivially: every index is a candidate. For an empty list, `hi = -1` and the range is already empty.
- Lines 6–7: Inclusive range, so the loop runs while it is non-empty: `lo <= hi`. Then `lo ≤ mid ≤ hi`, so `mid` is always a real candidate.
- Lines 10–11: If `a[mid] < target`, the list is sorted, so `a[lo..mid]` are all `≤ a[mid] < target`. Discarding them keeps the invariant. `lo = mid + 1` strictly increases `lo`, so the variant falls.
- Lines 12–13: The mirror case: `a[mid..hi]` are all `> target`. `hi = mid - 1` strictly decreases `hi`.
- Line 14: **Termination:** the loop stops when `lo > hi`, so `lo..hi` is empty. By the invariant, if the target were in the list its index would be in an empty range: impossible. So returning -1 is correct.

### Listing 3: Fast exponentiation, proved by its invariant

```python
def power(x, n):
    """x ** n for an integer n >= 0, using O(log n) multiplications."""
    result, base, e = 1, x, n
    # Invariant: result * base ** e == x ** n
    # Variant:   e
    while e > 0:
        if e % 2 == 1:
            result *= base       # use up one factor of base
            e -= 1
        else:
            base *= base         # base**e == (base*base)**(e//2) when e is even
            e //= 2
    return result                # e == 0, so result == x ** n

print(power(3, 13))     # 1594323
print(power(2, 10))     # 1024
print(power(5, 0))      # 1
```

- Lines 3–4: **Initialization:** with `result = 1`, `base = x`, `e = n`, the invariant reads `1 × xⁿ = xⁿ`. True.
- Lines 7–9: **Odd `e`:** `base^e = base × base^(e−1)`, so moving one factor of `base` into `result` and lowering `e` by 1 leaves `result * base ** e` unchanged.
- Lines 10–12: **Even `e`:** `base^e = (base²)^(e/2)`. Squaring the base and halving `e` leaves `base ** e`, and so the invariant, unchanged.
- Line 6: **Termination:** `e` is a non-negative integer that strictly decreases in both branches (by 1, or from `e` to `e/2` with `e ≥ 2`). An odd step makes `e` even, so at least every second step halves it: at most about `2 log₂ n` iterations.
- Line 13: At exit `e == 0`, so the invariant becomes `result * base ** 0 == x ** n`, that is, `result == x ** n`. The postcondition.

### Listing 4: Stress-testing a binary search

```python
import random

def linear_search(a, target):          # slow but obviously correct
    for i, x in enumerate(a):
        if x == target:
            return i
    return -1

def binary_search(a, target):          # inclusive lo..hi
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

def buggy_search(a, target):           # one character different: lo < hi
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

def stress(fast, slow, trials=10_000):
    """Return the smallest input where fast and slow disagree, or None."""
    random.seed(1)
    found = []
    for _ in range(trials):
        a = sorted(random.sample(range(20), random.randint(0, 6)))   # distinct values
        target = random.randint(-1, 20)
        if fast(a, target) != slow(a, target):
            found.append((a, target))
    return min(found, key=lambda case: len(case[0])) if found else None

print(stress(binary_search, linear_search))   # None
print(stress(buggy_search, linear_search))    # ([12], 12): one candidate, never checked
```

- Lines 3–7: The reference solution: so simple that its correctness is obvious. It is slow, which does not matter on lists of length 6.
- Lines 21–31: A plausible bug: the inclusive range `lo..hi` is paired with the half-open test `lo < hi`. When one candidate is left (`lo == hi`), the loop stops without looking at it.
- Lines 33–42: Ten thousand random small cases. Values are distinct, so the correct index is unique and the two answers can be compared directly. Keeping the *shortest* disagreement makes it easy to trace by hand.
- Lines 44–45: The correct search agrees on every case. The buggy one fails on a tiny list, exactly as the invariant analysis predicts: the target is the last remaining candidate, and the loop never checks it.

### Listing 5: Designing a partition from its invariant

```python
def evens_first(a):
    """Rearrange a in place: every even number before every odd one."""
    w = 0
    for i in range(len(a)):
        # Invariant: a[:w] all even, a[w:i] all odd
        if a[i] % 2 == 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    # Exit: i == len(a), so a[:w] even and a[w:] odd
    return a

print(evens_first([3, 2, 5, 4]))         # [2, 4, 5, 3]
print(evens_first([1, 3, 5]))            # [1, 3, 5]
print(evens_first([2, 4, 1, 6, 7, 8]))   # [2, 4, 6, 8, 7, 1]
```

- Lines 3–4: Both regions start empty (`w = i = 0`), so the invariant holds: there is nothing in them to be wrong.
- Lines 6–8: An even `a[i]` swaps with `a[w]`, the first element of the odd region. The even region grows by one, and the odd region shifts one place right. If the odd region is empty, `w == i` and the swap is harmless.
- Lines 9–10: An odd `a[i]` needs no work: advancing `i` extends the odd region. At exit, the unseen region is empty and the invariant is the postcondition.
- Lines 12–14: The odd elements do not keep their original order (5, 3 from 3, 5): the specification did not ask for that. Practice problem 2 (*Move zeros*) needs a stronger invariant, because it does.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| `find_max` (one pass with an invariant) | `O(n)` | `O(n)` | `O(n)` | `O(1)` | Exactly `n − 1` comparisons for every input: the loop has no early exit, and each iteration does constant work. |
| Binary search | `O(1)` | `O(log n)` | `O(log n)` | `O(1)` | Best: the first `mid` is the target. Worst: the variant `hi − lo + 1` at least halves each step (the new range is at most `⌊(hi − lo + 1)/2⌋`), so after `⌊log₂ n⌋ + 1` steps it reaches 0. |
| Fast exponentiation `power(x, n)` | `O(log n)` multiplications | – | `O(log n)` multiplications | `O(1)` numbers | Every even step halves `e` and an odd step is always followed by an even one (or the end), so there are at most `2⌊log₂ n⌋ + 1` steps. With big Python integers each multiplication itself costs more as the numbers grow. |
| `evens_first` partition | `O(n)` | – | `O(n)` | `O(1)` | One pass; each iteration does at most one swap. In place: only two indices are stored. |
| Checking an invariant with `assert` each iteration | adds `O(cost of check)` per iteration | – | `O(n²)` for `max(a[:i])` | `O(n)` for the slice | The check recomputes what the loop maintains incrementally. That is why checked versions are for testing only. |
| Stress test | — | – | `O(T × (cost of slow + cost of fast))` | one input at a time | `T` random trials, each running both solutions on a small input. Small inputs keep even a brute force cheap. |

A variant does double duty: proving termination and bounding the number of iterations. For binary search, the variant halving each time is the whole running-time analysis; for `power`, the variant is `e` itself. [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md) builds on this habit of counting iterations through what shrinks.

## Worked examples

### Writing an induction proof from scratch

Prove that `1 + 3 + 5 + … + (2n − 1) = n²` for every `n ≥ 1`. (The sum of the first `n` odd numbers.)

**Step 1.** **State `P(n)` precisely.** `P(n)`: "the sum of the first `n` odd numbers, `1 + 3 + … + (2n − 1)`, equals `n²`." Check a few cases first: `1 = 1`, `1 + 3 = 4`, `1 + 3 + 5 = 9`. Plausible.

**Step 2.** **Base case, `n = 1`.** The sum has one term, 1, and `1² = 1`. True.

**Step 3.** **Inductive hypothesis.** Assume `P(k)` for some `k ≥ 1`: `1 + 3 + … + (2k − 1) = k²`.

**Step 4.** **Inductive step.** The sum for `k + 1` has one more term, the `(k + 1)`-th odd number `2(k + 1) − 1 = 2k + 1`. So it equals `k² + (2k + 1)`, using the hypothesis for the first `k` terms. And `k² + 2k + 1 = (k + 1)²`. That is `P(k + 1)`.

**Step 5.** **Conclude.** `P(1)` holds and `P(k)` implies `P(k + 1)` for every `k ≥ 1`, so `P(n)` holds for all `n ≥ 1`. ∎

**Takeaway:** Write `P(n)`, check small cases, prove the base, then rewrite the `(k + 1)` case so that the `k` case appears inside it. The hypothesis is used exactly once, to replace that inner part.

### A loop invariant for summing a list

Prove that this returns the sum of `a` for every list `a`, including the empty list.

```python
def total(a):
    s = 0
    i = 0
    while i < len(a):
        s += a[i]
        i += 1
    return s
```

**Step 1.** **Choose the invariant** by asking what the loop has achieved so far: "`s` is the sum of `a[:i]`, and `0 ≤ i ≤ len(a)`." (The sum of an empty slice is 0.)

**Step 2.** **Initialization.** Before the first test, `i = 0` and `s = 0`, the sum of the empty slice `a[:0]`. And `0 ≤ 0 ≤ len(a)`. True, also when `a` is empty.

**Step 3.** **Maintenance.** Suppose the invariant holds and the test `i < len(a)` passes. The body adds `a[i]`, so `s` becomes the sum of `a[:i]` plus `a[i]`, the sum of `a[:i+1]`; then `i` becomes `i + 1 ≤ len(a)`. The invariant holds for the new `i`.

**Step 4.** **Termination.** Variant `len(a) − i`: an integer, non-negative by the invariant, decreasing by 1 per iteration. So the loop stops, and it stops when `i < len(a)` is false. Together with `i ≤ len(a)` from the invariant, that means `i = len(a)` exactly.

**Step 5.** **Postcondition.** With `i = len(a)`, the invariant says `s` is the sum of `a[:len(a)]`, the whole list. ∎ Note why the invariant included `i ≤ len(a)`: without it, "the loop stopped" would only give `i ≥ len(a)`, not equality.

**Takeaway:** An invariant sometimes needs a "bookkeeping" part (here `0 ≤ i ≤ len(a)`) so that the stopping condition pins down the variables exactly at exit.

### Proving binary search, and breaking it on purpose

Prove that the binary search in *The code* is correct and terminates. Then show, with counterexamples, what goes wrong if the loop test is `lo < hi`, or if the update is `lo = mid` instead of `lo = mid + 1`.

**Step 1.** **Invariant:** "if `target` is in `a`, its index is in `lo..hi`." **Initialization:** `lo..hi` is `0..len(a)-1`, every index. True.

**Step 2.** **Maintenance.** In the loop, `lo ≤ mid ≤ hi`. If `a[mid] == target`, we return a correct index. If `a[mid] < target`, then since `a` is sorted, every `a[j]` with `j ≤ mid` is `≤ a[mid] < target`, so the target is not at any index in `lo..mid`; setting `lo = mid + 1` keeps every index it could be at. The `else` case is symmetric.

**Step 3.** **Termination.** Variant `hi − lo + 1`: it is `≥ 1` inside the loop, and both updates move a bound strictly past `mid`, removing at least one candidate. At exit `lo > hi`, the range is empty, so by the invariant the target is not in `a`, and -1 is correct. ∎

**Step 4.** **Break it: `while lo < hi`.** Take `a = [5]`, `target = 5`. Then `lo = hi = 0`, the test `0 < 0` fails at once, and the function returns -1. The invariant was fine, but the termination step fails: exiting with `lo == hi` leaves one candidate unchecked, so "range empty" does not follow.

```text
array: [5]
lo=hi -> index 0
highlighted indexes: 0
```

**Step 5.** **Break it: `lo = mid`.** Take `a = [1, 3]`, `target = 3`. `lo = 0`, `hi = 1`, `mid = 0`, `a[0] = 1 < 3`, so `lo = mid = 0`: nothing changed, and the loop repeats forever. The invariant survives, but the **variant does not decrease** when `mid == lo`, which happens whenever `hi = lo + 1`.

```text
array: [1, 3]
lo=mid -> index 0
hi -> index 1
highlighted indexes: 0
```

**Takeaway:** Each bug breaks exactly one part of the proof: `lo < hi` breaks termination-implies-postcondition, `lo = mid` breaks the variant. Checking all three parts finds both bugs without running anything.

### An invariant that is not about a prefix: fast exponentiation

Trace `power(3, 13)` from *The code*, check the invariant `result * base ** e == x ** n` at every step, and count the multiplications. Compare with the naive loop that multiplies 13 times.

**Step 1.** Start: `result = 1`, `base = 3`, `e = 13`. Invariant: `1 × 3¹³ = 3¹³`. ✓

**Step 2.** `e` odd → `result = 3`, `e = 12`. Check: `3 × 3¹² = 3¹³`. ✓ Then `e` even → `base = 9`, `e = 6`. Check: `3 × 9⁶ = 3 × 3¹² = 3¹³`. ✓

**Step 3.** `e` even → `base = 81`, `e = 3`. Check: `3 × 81³ = 3 × 3¹² = 3¹³`. ✓ Then `e` odd → `result = 243`, `e = 2`. Check: `243 × 81² = 3⁵ × 3⁸ = 3¹³`. ✓

**Step 4.** `e` even → `base = 6561`, `e = 1`. Check: `243 × 6561 = 3⁵ × 3⁸`. ✓ Then `e` odd → `result = 243 × 6561 = 1,594,323`, `e = 0`. The loop stops.

**Step 5.** At exit `e = 0`, so the invariant reads `result == 3 ** 13`: 1,594,323. Six multiplications instead of 12 (the naive loop multiplies 13 times starting from 1, or 12 starting from 3). For `n = 10⁶` it is about 30 against a million: `O(log n)` against `O(n)`.

**Step 6.** Notice the invariant is not "`result` is the answer so far". Neither `result` nor `base` alone means anything simple; only the combination `result * base ** e` stays fixed. Invariants of this kind, "this quantity never changes", are common in mathematical algorithms (Euclid's algorithm keeps `gcd(a, b)` fixed).

**Takeaway:** An invariant can be a conserved quantity rather than a statement about a processed prefix. Choose one that equals the answer once the loop variable reaches its final value.

## Mistakes and edge cases

### Initializing with a "safe" value like 0

`best = 0` for a maximum, `smallest = 0` for a minimum, `best = 10**9` for a minimum: each one secretly adds a precondition about the values. Initialize from the data (`best = a[0]`) or with a true identity (`float("-inf")`, or `None` handled explicitly). The invariant's initialization step exposes the problem immediately.

### "It passes all my tests, so it is correct"

`n² + n + 41` is prime for 40 cases in a row and then fails. Tests sample a few inputs; a proof covers all of them. Use tests to look for counterexamples, especially on the edge cases, and an argument to be sure.

### An induction that "proves" all horses are the same colour

*Claim:* in any group of `n ≥ 1` horses, all have the same colour. *Base:* one horse, trivially. *"Step":* given `k + 1` horses, the first `k` are one colour by hypothesis, and so are the last `k`; the two groups overlap, so all `k + 1` match.

The step is false for `k = 1`: with two horses, "the first 1" and "the last 1" are different horses and do not overlap, so nothing links their colours. The inductive step must work for **every** `k ≥ n₀`, including the smallest; check it there explicitly.

### An invariant that is true but too weak

"`lo ≤ hi + 1`" is a true invariant of binary search, and so is "`best` is some element of `a`" for `find_max`. Neither, combined with the exit condition, gives the postcondition. If the termination step does not go through, the invariant is missing information: strengthen it until it says what the loop has achieved.

### Mixing inclusive and half-open ranges

`hi = len(a) - 1` (inclusive) with `while lo < hi` (half-open) skips the last candidate: `binary_search([5], 5)` returns -1. `hi = len(a)` (half-open) with `while lo <= hi` reads `a[len(a)]` and crashes. Decide the range type, write it next to the initialization, and derive the loop test and every update from it.

### An update that does not shrink the variant

If any branch can leave the variant unchanged, the loop can run forever: `lo = mid` when `mid == lo`, a two-pointer loop where neither pointer moves on some input, or a `while` loop that `continue`s before its increment. Check each branch separately.

### Empty input and the first iteration

Initialization is where empty inputs bite: `best = a[0]` crashes on `[]`. Either state "non-empty" as a precondition and check it, or choose an initialization that is valid for the empty case too (as `total` does with `s = 0`). The loop proof is not complete until you have said which.

### Not saying what your pointers mean

Most two-pointer and binary-search bugs in interviews come from pointers whose meaning drifts halfway through the code. Say the invariant before you write the loop ("everything left of `lo` is smaller than the target, everything from `hi` on is at least the target"), and check each line against it. Interviewers notice, and the code comes out right.

## Summary

- A **specification** = precondition (what the caller promises) + postcondition (what the function promises). **Correct** = for every valid input, it terminates and the postcondition holds.
- Tests can only find bugs: one **counterexample** disproves, no number of passing tests proves. Aim tests at edge cases; use an argument for certainty.
- **Induction:** prove the base case `P(n₀)`, then prove `P(k) ⇒ P(k + 1)` for every `k ≥ n₀`. The step must work for the smallest `k` too.
- **Loop invariant:** true at every loop test. Prove *initialization*, *maintenance*, and *termination* (invariant + exit condition ⇒ postcondition).
- Good invariants describe what has been achieved on the processed part of the input, or a quantity the loop conserves. Too weak = the termination step fails.
- **Variant:** a non-negative integer that strictly decreases every iteration. It proves termination and bounds the iteration count.
- Design from the invariant: decide what each pointer means (inclusive `a[lo..hi]` or half-open `a[lo:hi]`) and derive initialization, loop test and updates from it.
- Check with `assert` while developing and **stress test** against a brute force on many small random inputs.
- [Advanced] Strong induction assumes all smaller cases; recursion is proved correct by strong induction on input size.

### Templates

#### A loop with its proof in comments

```python
# Precondition:  ...
# Postcondition: ...
state = initial_value            # makes the invariant true
i = 0
while i < n:                     # variant: n - i
    # Invariant: state describes a[:i]
    state = update(state, a[i])  # restores the invariant for i + 1
    i += 1
# Exit: i == n, so the invariant describes all of a
```

#### Half-open binary search (first index with a[i] >= target)

```python
lo, hi = 0, len(a)
# Invariant: a[:lo] < target, a[hi:] >= target
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < target:
        lo = mid + 1
    else:
        hi = mid
# lo == hi == number of elements < target
```

#### Stress test against a brute force

```python
import random
for trial in range(10_000):
    case = make_random_small_input()
    if fast(case) != slow(case):
        print("counterexample:", case)
        break
```

## Practice problems

### Index of the first minimum

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/#pr-correctness-and-invariants-index-of-min

Write `index_of_min(a)` that returns the index of the smallest element of a non-empty list. If the smallest value appears more than once, return the **first** index. State the loop invariant you use.

#### Examples

```text
a = [4, 2, 7, 2]
=> 1

a = [5]
=> 0

a = [-1, -3, -3, 0]
=> 1
```

- 2 is the minimum; its first occurrence is at index 1.

#### Constraints

- `1 ≤ len(a) ≤ 10⁵`
- Values are any integers.

#### Hints

1. Keep the index of the best element seen so far. What should it start as?
2. Invariant: "`best` is the first index of the minimum of `a[:i]`." What comparison keeps the *first* index when there is a tie?
3. With `<`, a later equal value does not replace the earlier one. With `<=`, it would.

#### Brute force

For each index in order, check whether its value is at most every value; return the first that is.

```python
def index_of_min(a):
    for i in range(len(a)):
        if all(a[i] <= x for x in a):
            return i
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

One pass, keeping the index of the first minimum of the prefix seen so far.

```python
def index_of_min(a):
    best = 0
    for i in range(1, len(a)):
        # Invariant: best is the first index of min(a[:i])
        if a[i] < a[best]:
            best = i
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Initialization:** for the prefix `a[:1]`, index 0 is the first (and only) index of its minimum. **Maintenance:** if `a[i] < a[best]`, then `a[i]` is the new strict minimum of `a[:i+1]` and `i` is its first occurrence (no earlier element equals it, since all were `≥ a[best] > a[i]`). Otherwise `a[i] ≥ a[best]`, so the minimum of `a[:i+1]` is unchanged and its first index is still `best`. **Termination:** after the last index the prefix is the whole list. ∎

The tie rule is decided by one character: replacing `<` with `<=` gives the *last* index of the minimum, and the maintenance argument would need to change accordingly. This is why the invariant should name which index it tracks.

### Move zeros to the end

- Level: easy
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/#pr-correctness-and-invariants-move-zeros

Write `move_zeros(a)` that moves every `0` in `a` to the end **in place**, keeping the non-zero elements in their original order, and returns `a`. Use `O(1)` extra space.

#### Examples

```text
a = [0, 1, 0, 3, 12]
=> [1, 3, 12, 0, 0]

a = [0]
=> [0]

a = [4, 5]
=> [4, 5]
```

- No zeros: nothing moves.

#### Constraints

- `0 ≤ len(a) ≤ 10⁵`

#### Hints

1. Building a new list of the non-zeros and padding with zeros is easy but uses `O(n)` space. Can you write the non-zeros into the front of the same list?
2. Use a write index `w` and a read index `i`. What should `a[:w]` contain after reading `a[:i]`?
3. Invariant: `a[:w]` is the non-zeros of the original `a[:i]`, in order, and `a[w:i]` are all zeros. Swapping `a[w]` and `a[i]` when `a[i] != 0` maintains it.

#### Brute force

Collect the non-zeros, count the zeros, and copy the result back into `a`.

```python
def move_zeros(a):
    kept = [x for x in a if x != 0]
    a[:] = kept + [0] * (len(a) - len(kept))
    return a
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Read every element once; swap each non-zero into the next write position.

```python
def move_zeros(a):
    w = 0
    for i in range(len(a)):
        # Invariant: a[:w] = non-zeros of the original a[:i], in order;
        #            a[w:i] are all zeros
        if a[i] != 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    return a
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Initialization:** both regions are empty. **Maintenance:** if `a[i]` is 0, advancing `i` extends the zero region `a[w:i]`. If `a[i]` is non-zero, it is the next non-zero in original order; `a[w]` is either a zero (the first of the zero region) or `a[i]` itself (when the zero region is empty and `w == i`). The swap puts `a[i]` at position `w`, right after the earlier non-zeros, and moves the zero to position `i`, the end of the zero region. Both parts hold for `w + 1` and `i + 1`. **Termination:** with `i == len(a)`, the list is the non-zeros in order followed by zeros. ∎

Why the invariant needs "in order": `evens_first` from The code uses the same swap and does *not* preserve order among the odds. Here the order of the non-zeros is preserved because they are only ever moved left, past zeros, never past each other. The element moved right is always a zero, so its order does not matter.

### Sort three colours in one pass (Dutch national flag)

- Level: medium
- Patterns: Two pointers, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/#pr-correctness-and-invariants-dutch-flag

A list contains only the values 0, 1 and 2. Write `sort_colors(a)` that sorts it **in place, in one pass**, with `O(1)` extra space, and returns `a`.

#### Examples

```text
a = [2, 0, 2, 1, 1, 0]
=> [0, 0, 1, 1, 2, 2]

a = [2, 0, 1]
=> [0, 1, 2]

a = [1]
=> [1]
```

#### Constraints

- `0 ≤ len(a) ≤ 10⁵`
- Every value is 0, 1 or 2.

#### Hints

1. Counting the 0s, 1s and 2s and then overwriting takes two passes. For one pass, keep four regions: 0s, 1s, unknown, 2s.
2. Use `lo`, `i` and `hi`. Invariant: `a[:lo]` are 0, `a[lo:i]` are 1, `a[i..hi]` unknown, `a[hi+1:]` are 2. When does the loop stop?
3. If `a[i]` is 2, swap it with `a[hi]` and decrease `hi`, but do **not** advance `i`: the element swapped in has not been examined yet.

#### Brute force

Use a general sort.

```python
def sort_colors(a):
    a.sort()
    return a
```

Time: `O(n log n)`. Space: `O(n)` (Python's sort may use extra memory).

#### Optimized solution

Three pointers maintaining four regions. Each step classifies one unknown element.

```python
def sort_colors(a):
    lo, i, hi = 0, 0, len(a) - 1
    # Invariant: a[:lo] == 0s, a[lo:i] == 1s, a[i..hi] unknown, a[hi+1:] == 2s
    while i <= hi:
        if a[i] == 0:
            a[lo], a[i] = a[i], a[lo]
            lo += 1
            i += 1
        elif a[i] == 1:
            i += 1
        else:
            a[i], a[hi] = a[hi], a[i]
            hi -= 1
    return a
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Initialization:** `lo = i = 0` and `hi = len(a) - 1` make the 0, 1 and 2 regions empty and everything unknown.

**Maintenance**, by the value of `a[i]` (the first unknown): **0**: `a[lo]` is the first 1 if the 1-region is non-empty, or `a[i]` itself if it is empty. Swapping puts the 0 at the end of the 0-region and the 1 at the end of the 1-region; advance `lo` and `i`. **1**: it already extends the 1-region; advance `i`. **2**: swap it with `a[hi]`, the last unknown, which makes it the first element of the 2-region; decrease `hi`. The element now at `i` came from the unknown region, so `i` must not advance.

**Termination:** the variant `hi − i + 1` (the number of unknowns) falls by exactly 1 in every branch. The loop stops when it is 0, that is `i == hi + 1`: no unknowns remain, so the list is 0s, then 1s, then 2s. ∎

**Counterexample to a tempting bug:** also advancing `i` in the 2-branch. On `[1, 2, 0]`: the 1 extends the 1-region (`i = 1`); the 2 swaps with the 0 at the end, giving `[1, 0, 2]` and `hi = 1`; if `i` now advances to 2, the loop stops (`i > hi`) without ever examining the 0. The result `[1, 0, 2]` is unsorted. The invariant says why: the element swapped in from `hi` is still unknown.

### Majority element in constant space

- Level: hard
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/#pr-correctness-and-invariants-majority

A list `a` of length `n` has a **majority element**: a value that appears more than `n/2` times. Write `majority(a)` that returns it, in `O(n)` time and `O(1)` extra space, and prove your algorithm correct.

#### Examples

```text
a = [3, 2, 3]
=> 3

a = [2, 2, 1, 1, 1, 2, 2]
=> 2

a = [7]
=> 7
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- A majority element is guaranteed to exist.

#### Hints

1. A dictionary of counts solves it in `O(n)` time but `O(n)` space. To use `O(1)` space you can only keep a few variables.
2. Imagine pairing up two *different* values and throwing both away. Can the majority element be eliminated completely?
3. Keep a `candidate` and a `count`. A new value equal to the candidate adds 1; a different value cancels one copy (subtracts 1). When `count` is 0, the next value becomes the candidate.
4. For the proof, find an invariant about how the prefix `a[:i]` splits into cancelled pairs and uncancelled copies of the candidate.

#### Brute force

Count every value with a dictionary and return the one with count above `n/2`.

```python
def majority(a):
    counts = {}
    for x in a:
        counts[x] = counts.get(x, 0) + 1
    for x, c in counts.items():
        if c > len(a) // 2:
            return x
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Boyer–Moore voting: cancel pairs of different values; the survivor is the majority.

```python
def majority(a):
    candidate, count = None, 0
    for x in a:
        # Invariant: the elements seen so far split into pairs of
        # different values, plus count copies of candidate.
        if count == 0:
            candidate, count = x, 1
        elif x == candidate:
            count += 1
        else:
            count -= 1
    return candidate
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** after processing `a[:i]`, its elements can be split into some number `p` of *pairs of unequal values*, plus exactly `count` copies of `candidate` that are not paired. **Initialization:** the empty prefix is 0 pairs and 0 copies. **Maintenance:** if `count == 0`, the prefix is all pairs, and the new element starts a pile of 1 copy of itself. If `x == candidate`, it joins the pile. Otherwise `x` differs from the candidate, so pair `x` with one copy from the pile: still a pair of unequal values, and the pile shrinks by 1.

**Termination: why the survivor is the majority.** At the end, `n = 2p + count`. Let `m` be the majority value, appearing more than `n/2` times. Each pair holds two *different* values, so at most one copy of `m`. Suppose the final candidate were not `m` (or `count` were 0). Then every copy of `m` is inside a pair, so `m` appears at most `p ≤ n/2` times, contradicting "more than `n/2`". So the candidate is `m`. ∎

**The precondition matters.** On `[1, 2, 3]`, which has no majority, the function returns 3, a value that appears once. If a majority is not guaranteed, add a second pass that counts the candidate and checks it exceeds `n/2`; that keeps `O(n)` time and `O(1)` space. This is a good example of an invariant that is easy to state but whose *use* at termination needs a separate counting argument.

### Search insert position

- Level: interview
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/#pr-correctness-and-invariants-search-insert

Given a sorted list of **distinct** integers `a` and a `target`, return the index of `target` if it is present; otherwise return the index where it would be inserted to keep `a` sorted. Run in `O(log n)` time. In other words, return the number of elements smaller than `target`.

#### Examples

```text
a = [1, 3, 5, 6], target = 5
=> 2

a = [1, 3, 5, 6], target = 2
=> 1

a = [1, 3, 5, 6], target = 7
=> 4

a = [], target = 3
=> 0
```

- After every element: the answer can be `len(a)`.

#### Constraints

- `0 ≤ len(a) ≤ 10⁴`
- Values are distinct and sorted ascending.

#### Hints

1. The answer can be `len(a)`, one past the last index. An inclusive range `0..len(a)-1` cannot hold that answer. Try a half-open range.
2. Use `lo = 0`, `hi = len(a)` with the invariant: everything in `a[:lo]` is `< target`, and everything in `a[hi:]` is `>= target`.
3. If `a[mid] < target`, which side does `mid` belong to? If `a[mid] >= target`? Stop when `lo == hi`: the answer is then forced.

#### Brute force

Scan from the left for the first element that is at least `target`.

```python
def search_insert(a, target):
    for i, x in enumerate(a):
        if x >= target:
            return i
    return len(a)
```

Time: `O(n)`. Space: `O(1)`.

#### Optimized solution

Binary search on a half-open range whose invariant separates "smaller than target" from "at least target".

```python
def search_insert(a, target):
    lo, hi = 0, len(a)
    # Invariant: a[:lo] all < target, a[hi:] all >= target
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo
```

Time: `O(log n)`. Space: `O(1)`.

#### Why it works

**Initialization:** `a[:0]` and `a[len(a):]` are empty, so both halves of the invariant hold. **Maintenance:** in the loop `lo ≤ mid < hi` (because `lo < hi` and the division rounds down). If `a[mid] < target`, sortedness gives `a[:mid+1]` all `< target`, so `lo = mid + 1` keeps the first half. Otherwise `a[mid] >= target`, so `a[mid:]` are all `>= target` and `hi = mid` keeps the second half.

**Termination:** the variant `hi − lo` strictly decreases in both branches, because `mid + 1 > lo` and `mid < hi`. Note that `hi = mid` is safe here precisely because `mid < hi`; it is the half-open range that makes it so. At exit `lo = hi`, so the invariant says `a[:lo]` are all smaller and `a[lo:]` are all at least the target: `lo` is the number of smaller elements, which is both the index of `target` if present and its insertion point. ∎

**What to say in the interview:** name the range type and the invariant before coding, point out that the answer can be `len(a)` (which is why `hi` starts there), and test `[]`, a target below everything and a target above everything. Python's `bisect.bisect_left(a, target)` computes exactly this.

Next chapter: [Time Complexity: Counting Work](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md)
