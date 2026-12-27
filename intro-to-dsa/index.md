---
title: "What DSA Is and How to Learn It"
description: "What data structures and algorithms are, why they matter, and a six-step method for solving problems. For anyone who knows basic Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/
chapter: 1
part: "Foundations"
label: Essential
prerequisites: []
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# What DSA Is and How to Learn It

Why data structures and algorithms matter, and how this course works.

Chapter 1 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Say what a **data structure** is and what an **algorithm** is, and point to each in real code.
- Explain why the same task can be fast with one data structure and slow with another, using `x in list` versus `x in set`.
- Count the basic steps a simple loop performs and describe how that count grows as the input size `n` grows.
- Read the shorthand `O(1)`, `O(n)` and `O(n²)` as descriptions of growth (made precise in [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md)).
- Use a six-step method on any problem: understand, examples, brute force, optimize, code, test.
- Know how this course is organised, how mastery is measured, and how to study for interviews.

## Introduction

A website has 10 million users. Every time someone signs up, it must answer one question: *is this username already taken?*

One engineer stores the usernames in a Python `list` and writes `if name in usernames`. Another stores them in a `set` and writes exactly the same line. Both programs are correct, and on the engineer's laptop, with a few hundred test users, both answer instantly.

In production the first program checks names one by one, so a new username that is *not* taken costs 10 million comparisons. The second jumps almost directly to the one place the name could be. The first takes a noticeable fraction of a second for every single sign-up; the second takes well under a microsecond. Nothing about the line of code changed. Only the **arrangement of the data** changed.

The exact timings depend on the machine. The *ratio* is what matters, and it keeps growing as the number of users grows.

That is what this subject is about. A **data structure** is a way of arranging data so that certain questions are cheap to answer. An **algorithm** is a precise method for answering a question. Choosing them well is the difference between software that scales and software that falls over, and it is exactly what technical interviews test.

**Predict:** A list holds `n` usernames and the name you search for is not in it. How many comparisons does `name in usernames` make when `n` is 1,000,000?

**Answer:** 1000000. A list has no idea where a value might be, so to prove a name is *absent* it must compare against every element: one million comparisons.

## What a data structure is

A **data structure** is a way of organising data in memory together with the operations it supports. The same values can be arranged in different ways, and each arrangement makes some questions cheap and others expensive.

Take five names. Kept in the order people arrived, they form a list: adding a newcomer at the end is instant, but finding a particular name means scanning. Kept in alphabetical order, finding a name is fast (look at the middle one, and half the names are ruled out at once), but adding a name in the middle means shifting everything after it. Kept in a `set`, checking whether a name is present is fast, but the set has no order at all, so "the third name" means nothing.

Same data, different arrangements. No arrangement is best at everything, which is why there are many.

| Arrangement | Cheap | Expensive |
| --- | --- | --- |
| List in arrival order | add at the end; get item by position | find a value; remove from the front |
| Sorted list | find a value by halving; smallest and largest | insert or delete in the middle |
| `set` (a hash table) | is `x` present? add; remove | anything about order: smallest, next, sorted output |
| `dict` (a hash table) | look up the value stored for a key | anything about order of keys |

There is a useful distinction hiding here. An **abstract data type** (ADT) says *what* operations exist: "a set supports add, remove and contains". A **data structure** says *how* they are carried out in memory: Python implements its `set` with a *hash table*. One ADT can have several implementations with different costs, which is why later chapters often teach the ADT and its implementation together.

Python's `list` is a *dynamic array* ([Chapter 13](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md)); `set` and `dict` are *hash tables* ([Chapters 19–20](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)). You can use them well today and learn their insides later.

## What an algorithm is

A **problem** states what output is wanted for each valid input, for example "given a non-empty list of numbers, return the largest". An **algorithm** is a finite, unambiguous sequence of steps that produces the correct output for *every* valid input and then stops. A **program** is an algorithm written in a particular language.

- **Correct for every valid input**, not only for the examples you tried.
- **Finite**: it always stops.
- **Unambiguous**: each step has exactly one meaning, so two people (or a computer) following it get the same result.

The first property is the one beginners skip. Here is a function that passes every test most people would write first.

```python
def find_max(nums):
    best = 0
    for x in nums:
        if x > best:
            best = x
    return best
```

Looks right. Try it on `[3, 9, 2]`: it returns 9.

> **Counterexample: all negative numbers**
>
> On `[-5, -2, -9]` it returns `0`, which is not even in the list. `best` starts at 0, and no element is greater than 0, so it never changes. The fix is to start from a value that *is* in the list: `best = nums[0]`.
>
> One failing input is enough to prove a method wrong. No number of passing inputs proves it right; that needs an argument, which is what [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) teaches.

The correct version, with the argument for why it works, is below in *The code*. Notice that "every valid input" also forces a decision about inputs that are *not* valid: here, an empty list has no maximum, so the function should say so (raise an error) rather than return something made up.

## Measuring cost by counting steps

How do we say one algorithm is faster than another? Timing it in seconds is unreliable: the same code runs at different speeds on different machines, in different languages, and even on the same machine from one minute to the next. Instead we count **basic steps** (a comparison, an addition, reading one element) and ask how that count **grows** as the input gets bigger. We call the input size `n`.

`find_max` compares each element after the first against `best` once, so it makes `n − 1` comparisons for a list of `n` elements. Double the list and the work doubles. We say its cost grows **linearly**.

Now consider checking a list for a duplicate by comparing every pair of positions. The first element is compared with the `n − 1` elements after it, the second with `n − 2`, and so on down to one comparison for the second-to-last element.

```text
(n − 1) + (n − 2) + … + 2 + 1 = n(n − 1) / 2
```

Write the sum forwards and backwards and add: each of the `n − 1` columns sums to `n`, so twice the sum is `n(n − 1)`.

That count grows like `n²`: double the list and the work roughly *quadruples*. The difference looks small on paper and is enormous in practice.

10⁷ simple steps per second is a rough figure for plain Python loops. The linear column stays under a tenth of a second all the way down.

| `n` | Linear: `n − 1` | All pairs: `n(n − 1)/2` | Pairs at 10⁷ steps per second |
| --- | --- | --- | --- |
| 10 | 9 | 45 | instant |
| 1,000 | 999 | 499,500 | 0.05 s |
| 100,000 | 99,999 | ≈ 5 × 10⁹ | ≈ 8 minutes |
| 1,000,000 | 999,999 | ≈ 5 × 10¹¹ | ≈ 14 hours |

### A shorthand for growth

Because the *growth* matters more than the exact count, we use a shorthand that keeps only the fastest-growing part and drops constant factors: `n − 1` becomes `O(n)`, read "order `n`", and `n(n − 1)/2` becomes `O(n²)`. Work that does not depend on `n` at all, like reading `nums[0]`, is `O(1)`.

For now, read `O(f(n))` as "grows no faster than `f(n)`, up to a constant factor". That informal reading is enough for this chapter. [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md) shows how to count steps in any code, and [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) defines `O`, `Ω` and `Θ` exactly and separates them from best and worst cases.

> **Theory versus practice**
>
> Dropping constants is right for comparing growth, but constants still exist. An `O(n)` algorithm that does 50 steps per element can lose to an `O(n²)` one on tiny inputs. Growth wins once `n` is large, and "large" arrives sooner than people expect. The optional section at the end of this part looks at what real machines add.

## The same task with two structures

Here is the opening story as code. Given a list of numbers, is any value repeated?

The all-pairs method makes up to `n(n − 1)/2` comparisons, which is `O(n²)`. Notice what the inner loop really asks: *"have I seen this value before?"* It answers by searching, one by one, through everything seen so far.

A `set` answers exactly that question in one step on average. So keep a set of values seen so far; for each new value, ask the set, then add the value.

```python
def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:      # one lookup, not a scan
            return True
        seen.add(x)
    return False
```

At most `n` lookups and `n` additions: `O(n)` on average.

Why is `x in seen` fast? A hash table computes, from the value itself, the one place in memory where that value would be stored, and looks only there. The size of the set barely matters. This is an **average** guarantee: in rare worst cases many values compete for the same place and a lookup slows down. [Chapter 20](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) explains when, and why it almost never happens in practice.

Nothing is free. The set stores up to `n` values, so this version uses `O(n)` **extra memory**, where the all-pairs version used `O(1)`. Trading memory for time is the most common trade in this subject.

> **Hidden loops**
>
> One line of Python can hide a loop over the whole list: `x in my_list`, `my_list.index(x)`, `my_list.remove(x)`, `my_list.insert(0, x)` and `my_list.count(x)` are all `O(n)`. Put one inside a loop over the same list and you have written `O(n²)` without seeing a second `for`.

## How to solve a problem: six steps

Every problem in this course, and every interview problem, can be attacked with the same six steps. They feel slow at first. They are what makes you fast later.

1. **Understand.** Restate the problem in your own words. What exactly is the input, what is the output, and what are the limits on size and values?
2. **Examples.** Work two or three small examples by hand, including edge cases: empty input, one element, all equal, negative numbers, the answer at the very start or end.
3. **Brute force.** Write down the most direct correct method, and its cost. It proves you understand the problem and gives you something to improve.
4. **Optimize.** Find the bottleneck: which work is repeated? Which question is answered by searching that a data structure could answer directly?
5. **Code.** Write it cleanly, with names that say what each variable means.
6. **Test.** Walk your examples through the code line by line, then the edge cases. Fix, then re-test.

Step 1 includes the size limits for a reason: they tell you how fast the solution must be. Multiply out the growth for the largest allowed `n` and compare it with what a computer can do in a second or two.

A rough budget for Python, assuming about 10⁷ simple steps per second and a time limit of a second or two. Treat the boundaries as soft.

| Largest `n` | Affordable growth | Typical method |
| --- | --- | --- |
| ≤ 20 | `O(2ⁿ)` | try every subset |
| ≤ 200 | `O(n³)` | three nested loops |
| ≤ 3,000 | `O(n²)` | all pairs |
| ≤ 10⁶ | `O(n log n)` or `O(n)` | sort once, or one pass with a set or dict |
| larger | `O(log n)` or `O(1)` | halving, or a formula |

> **In interviews**
>
> Say the brute force out loud, with its cost, before optimizing: "Checking every pair works and is `O(n²)`; with `n` up to 10⁵ that is too slow, so I want to avoid the inner search." Interviewers grade the reasoning, not only the final code. Silence followed by a clever trick scores worse than a clear path to the same trick.

## How this course works and how to study

The course has eight parts: foundations, data structures, core algorithms and patterns, graphs, dynamic programming, advanced topics, interview skills, and a final mastery part with timed sets and an exam. Chapters are in dependency order, and each one lists what it builds on.

Material is labelled **[Essential]** when it is interview-critical and **[Advanced/Optional]** when it deepens understanding but is rarely needed in an interview. If time is short, do every Essential section first.

Every chapter has the same shape: an introduction, the explanation in depth, code with a line-by-line walkthrough, costs with the reason for each, worked examples, common mistakes, the patterns it teaches, a one-page summary sheet, practice at five levels, a mastery check and flashcards.

**Reading is never counted as knowing.** A chapter is *mastered* only when you answer its whole mastery check with at least 80% correct and solve its mastery challenge. The dashboard shows what you have mastered and flags chapters where your answers suggest a gap.

### How to study

- **Predict before you look.** When a page asks you to guess, guess. Retrieving an answer, even a wrong one, makes the right one stick far better than rereading.
- **Write code by hand** before running it. Interviews rarely give you a debugger.
- **Explain aloud.** If you cannot explain why a method is correct and what it costs, you do not know it yet.
- **Space it out.** Review flashcards and weak chapters over days, not in one sitting.
- **Mix problems.** Once you know several patterns, practise problems that do not tell you which one applies. Recognising the pattern is half of an interview.

## What step counts leave out

*Advanced/Optional*

Counting steps assumes every basic step costs about the same. Real machines break that assumption in a few predictable ways, and it is worth knowing them so that measurements never confuse you.

- **Built-ins run in C.** `sum(nums)` or `max(nums)` does the same `O(n)` work as a Python loop but is typically several times faster, because each step skips the interpreter. Same growth, smaller constant.
- **Memory layout matters.** Reading values that sit next to each other in memory is much faster than jumping around, because the processor fetches memory in blocks. Two `O(n)` loops can differ several-fold for this reason alone ([Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md)).
- **Small inputs favour simple methods.** For a few dozen elements, a simple `O(n²)` sort can beat an `O(n log n)` one. Python's own sort switches to a simple method for short runs for exactly this reason.

None of this changes which algorithm wins for large `n`. It explains why measured times are never exactly proportional to step counts, and why you should measure when the constant factor matters.

## See it

```text
array: [ana, ben, cy, dee, eli]
i -> index 3
highlighted indexes: 0, 1, 2, 3
```

`'dee' in names` compares positions 0, 1, 2 and 3 in order: four comparisons. A name that is not there costs all five.

```text
 0 1 2 3 4
0 · ✓ ✓ ✓ ✓
1  · ✓ ✓ ✓
2   · ✓ ✓
3    · ✓
4     ·
highlighted (row, column): (1, 2) (1, 3) (1, 4) (1, 5) (2, 3) (2, 4) (2, 5) (3, 4) (3, 5) (4, 5)
```

All-pairs duplicate check for `n = 5`. Row `i`, column `j`: each pair with `i < j` is compared once. That is 4 + 3 + 2 + 1 = 10 = 5 · 4 / 2 comparisons.

*Interactive figure on the page: Work that grows like `n` against work that grows like `log n`. Growth rates, not machines, decide what is possible at scale.*

## The code

### Listing 1: Largest value in a list

```python
def find_max(nums):
    """Return the largest value in a non-empty list."""
    if not nums:
        raise ValueError("find_max() needs at least one number")
    best = nums[0]                  # largest value seen so far
    for i in range(1, len(nums)):
        if nums[i] > best:
            best = nums[i]
    return best
```

- Lines 3–4: An empty list has no maximum. Saying so with an error is correct; returning 0 or `None` would invent an answer.
- Line 5: Start from a real element, never from 0. This is the fix for the all-negative counterexample.
- Lines 6–8: Visit each later element once. Before each check, `best` is the largest of the elements seen so far; the `if` keeps that true after the check. When the loop ends, it has seen them all.
- Line 6: Looping over indices avoids `nums[1:]`, which would copy the list and use `O(n)` extra memory for nothing.

### Listing 2: Duplicate check, all pairs: `O(n²)`

```python
def contains_duplicate_pairs(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):   # only pairs with i < j
            if nums[i] == nums[j]:
                return True
    return False
```

- Lines 3–4: Starting `j` at `i + 1` compares each pair once and never compares an element with itself.
- Lines 5–6: Stop at the first match: in the best case (a repeat in positions 0 and 1) this is a single comparison.
- Line 7: Reaching here means all `n(n − 1)/2` pairs were compared. This is the worst case: no duplicate at all.

### Listing 3: Duplicate check with a set: `O(n)` on average

```python
def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False
```

- Line 2: Invariant: at the top of each iteration, `seen` holds exactly the values before `x`.
- Lines 4–5: So `x in seen` asks "did `x` appear earlier?" in one average-case step, replacing the whole inner loop.
- Line 6: Add after checking, not before, or every value would find itself.

### Listing 4: Measuring growth on your machine

```python
import random
import time

def contains_duplicate_pairs(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False

def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False

for n in [1000, 2000, 4000]:
    nums = random.sample(range(10 * n), n)   # n distinct values: the worst case
    for f in [contains_duplicate_pairs, contains_duplicate]:
        start = time.perf_counter()
        f(nums)
        ms = (time.perf_counter() - start) * 1000
        print(f"n={n:5}  {f.__name__:25} {ms:9.2f} ms")
```

- Line 21: `random.sample` gives distinct values, so neither function can stop early: we measure the worst case on purpose.
- Lines 23–25: `perf_counter` is the clock meant for measuring short intervals.
- Lines 20–26: Look at the ratios as `n` doubles: the pairs version takes about 4× longer each time, the set version about 2×. Your absolute times will differ; the ratios will not.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| `find_max(nums)` | `O(n)` | – | `O(n)` | `O(1)` | Exactly `n − 1` comparisons on every input: skipping any element could skip the maximum, so there is no lucky case. |
| `x in list` | `O(1)` | `O(n)` | `O(n)` | `O(1)` | Scans from the front. Found first: 1 comparison. Absent: all `n`. Present at a random position: about `n/2`, still growing linearly. |
| `x in set`, `key in dict` | – | `O(1)` | `O(n)` | `O(1)` | The hash of `x` leads straight to where it would be. The worst case needs many values to collide, which good hashing makes rare (Chapter 20). |
| Duplicate check, all pairs | `O(1)` | – | `O(n²)` | `O(1)` | A repeat at positions 0 and 1 stops after one comparison; no repeat at all forces `n(n − 1)/2` comparisons. |
| Duplicate check with a set | `O(1)` | `O(n)` | `O(n²)` | `O(n)` | At most `n` lookups and additions, each `O(1)` on average. The set may grow to hold all `n` values. The `O(n²)` worst case needs pathological hashing. |

*Best*, *average* and *worst* describe different inputs of the same size; `O` describes how a count grows. They are separate ideas that are easy to blur, and [Chapter 7](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md) keeps them apart precisely. In interviews, state the worst case unless asked otherwise, and say "on average" whenever you rely on hashing.

## Worked examples

### Counting the comparisons in find_max

Trace `find_max([3, 9, 2, 9, 5])`. How many comparisons does it make, and which 9 does it keep?

**Step 1.** Start with `best = nums[0]`, which is 3. No comparisons yet: one element seen, and it is the largest seen.

```text
array: [3, 9, 2, 9, 5]
best -> index 0
highlighted indexes: 0
```

**Step 2.** `i = 1`: is 9 > 3? Yes, so `best = 9`. Comparisons: 1.

```text
array: [3, 9, 2, 9, 5]
i best -> index 1
highlighted indexes: 1
```

**Step 3.** `i = 2`: is 2 > 9? No. Comparisons: 2.

```text
array: [3, 9, 2, 9, 5]
best -> index 1
i -> index 2
highlighted indexes: 1
```

**Step 4.** `i = 3`: is 9 > 9? No: the test is *strictly* greater, so `best` keeps the first 9. Comparisons: 3.

```text
array: [3, 9, 2, 9, 5]
best -> index 1
i -> index 3
highlighted indexes: 1
```

**Step 5.** `i = 4`: is 5 > 9? No. Comparisons: 4. The loop ends and returns 9.

```text
array: [3, 9, 2, 9, 5]
best -> index 1
i -> index 4
highlighted indexes: 1
```

**Takeaway:** Five elements, four comparisons: `n − 1` in general, on every input. The count depends only on `n`, never on the values.

### Contains duplicate, two ways, by hand

Check `[4, 1, 7, 1]` for a repeat with the all-pairs method and with the set method. Count the work each does.

**Step 1.** Pairs, `i = 0`: compare 4 with 1, 7 and 1. Three comparisons, no match.

```text
array: [4, 1, 7, 1]
i -> index 0
j -> index 3
highlighted indexes: 0
```

**Step 2.** Pairs, `i = 1`: compare 1 with 7 (no), then 1 with 1: match. Total: 5 comparisons.

```text
array: [4, 1, 7, 1]
i -> index 1
j -> index 3
highlighted indexes: 1, 3
```

**Step 3.** Set: `seen` starts empty. 4 is not in it, add. 1 is not in it, add. 7 is not in it, add. Three lookups; `seen = {4, 1, 7}`.

```text
array: [4, 1, 7, 1]
x -> index 2
highlighted indexes: 0, 1, 2
```

**Step 4.** Set: 1 *is* in `seen`. Return `True` after 4 lookups.

```text
array: [4, 1, 7, 1]
x -> index 3
highlighted indexes: 3
```

**Step 5.** At scale, with 100,000 distinct values: pairs makes 100,000 × 99,999 / 2 = 4,999,950,000 comparisons; the set makes 100,000 lookups. Same answer, fifty thousand times less work.

**Takeaway:** The set turns "search everything seen so far" into one lookup. Replacing a repeated search with a set or dict is the most common optimization in interviews.

### Reading the constraints before writing code

A problem guarantees `1 ≤ len(nums) ≤ 100,000` and asks whether two numbers add up to a target. Your first idea checks every pair. Is that fast enough in Python, and if not, what should you aim for?

**Step 1.** Count the worst case: no valid pair, so all `n(n − 1)/2` pairs are checked. For `n` = 10⁵ that is about 5 × 10⁹ checks.

**Step 2.** Budget: plain Python does roughly 10⁷ simple steps per second, so 5 × 10⁹ steps take about 500 seconds. Typical limits are one or two seconds. Too slow by a factor of hundreds.

**Step 3.** Target: `n` = 10⁵ steps is instant, and even `n log₂ n` ≈ 1.7 × 10⁶ is fine. Aim for `O(n)` or `O(n log n)`.

**Step 4.** Find the repeated work: for each number `x` the inner loop searches for its partner, `target − x`. A dict of the numbers seen so far answers "is the partner here?" in one average step, giving `O(n)`. This is the Two Sum problem in Practice below.

**Takeaway:** Multiply out the growth for the largest allowed `n` before writing code. The constraints often tell you which complexity, and so which idea, the problem wants.

## Mistakes and edge cases

### "A faster computer will fix it"

A computer 100 times faster lets an `O(n)` algorithm handle 100 times more data in the same time. An `O(n²)` algorithm gets only 10 times more, because `(10n)² = 100n²`. Better hardware buys a constant factor; a better algorithm changes the growth.

### A hidden loop inside a loop

`for x in a: if x in b: ...` looks like one loop. If `b` is a list, `x in b` is a second loop, so the whole thing is `O(len(a) × len(b))`. Converting `b` to a set once, before the loop, makes each check `O(1)` on average.

### Empty and single-element inputs

Ask of every function: what happens with `[]`? With one element? `nums[0]` crashes on an empty list; a maximum of nothing is undefined. Decide the behaviour deliberately (raise an error, or return a stated default) and test it.

### "`O(1)` means fast"

`O(1)` means the cost does not grow with `n`. A step that always takes one second is `O(1)`. Big-O compares how costs grow; it does not give times, and it hides constant factors on purpose.

### Jumping to a clever solution in silence

Interviewers assess how you think. State the brute force and its cost, name the bottleneck, then improve it, talking as you go. A memorised trick with no reasoning is weak evidence; a clear path to a good solution is strong evidence, even if you need a hint.

## Summary

- A **data structure** arranges data so some operations are cheap; an **algorithm** is a precise method that is correct for every valid input and always stops.
- No arrangement is best at everything: a list is cheap to append to but slow to search; a set is fast to search but has no order.
- Measure cost by counting basic steps as a function of the input size `n`, and focus on how that count **grows**.
- `O(1)`, `O(n)`, `O(n²)`: growth with constant factors dropped. Growth decides what is possible at scale; constants matter only among equals.
- The most common optimization: replace a repeated search with a set or dict lookup, trading `O(n)` memory for time.
- Watch for hidden loops: `in`, `index`, `remove`, `insert(0, …)` on a list are all `O(n)`.
- Six steps for any problem: understand, examples, brute force, optimize, code, test. Read the constraints to choose a target complexity.

### Templates

#### Seen-before with a set

```python
seen = set()
for x in items:
    if x in seen:      # the question a nested loop would answer slowly
        ...            # handle the repeat
    seen.add(x)
```

## Practice problems

### Largest number in a list

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/#pr-intro-to-dsa-find-max

Given a non-empty list of integers `nums`, return the largest value. Do not use the built-in `max`.

#### Examples

```text
nums = [3, 9, 2]
=> 9

nums = [-5, -2, -9]
=> -2

nums = [7]
=> 7
```

- Starting from 0 would wrongly return 0.

#### Constraints

- 1 ≤ len(nums) ≤ 10⁵
- −10⁹ ≤ nums[i] ≤ 10⁹

#### Hints

1. Walk through the list once, remembering the largest value seen so far.
2. What should "largest so far" start as? Think about a list where every number is negative.

#### Brute force

A value is the maximum if no other value is bigger. Test each value against all the others.

```python
def find_max(nums):
    for x in nums:
        is_max = True
        for y in nums:
            if y > x:
                is_max = False
                break
        if is_max:
            return x
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

One pass. Keep `best`, the largest value seen so far, starting from the first element; replace it whenever a bigger value appears.

```python
def find_max(nums):
    best = nums[0]
    for i in range(1, len(nums)):
        if nums[i] > best:
            best = nums[i]
    return best
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** before checking index `i`, `best` equals the largest of `nums[0..i−1]`. It holds at the start (`i = 1`, `best = nums[0]`). If it holds before index `i`, then after the `if`, `best` is the larger of the old maximum and `nums[i]`, which is the maximum of `nums[0..i]`. When the loop ends, `i` has passed the last index, so `best` is the maximum of the whole list.

**Lower bound:** any correct method must look at every element at least once, because an unread element could be the largest. So `O(n)` is the best possible.

### Contains duplicate

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/#pr-intro-to-dsa-contains-duplicate

Given a list of integers `nums`, return `True` if any value appears at least twice, and `False` if every value is distinct.

#### Examples

```text
nums = [1, 2, 3, 1]
=> True

nums = [1, 2, 3, 4]
=> False

nums = []
=> False
```

- No values, so no repeats.

#### Constraints

- 0 ≤ len(nums) ≤ 10⁵
- −10⁹ ≤ nums[i] ≤ 10⁹

#### Hints

1. The direct method compares every pair. What does its inner loop really ask?
2. It asks "have I seen this value before?". Which built-in structure answers that in one step?
3. Keep a set of values seen so far. Check before you add.

#### Brute force

Compare every pair of positions `i < j`.

```python
def contains_duplicate(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

One pass with a set of the values seen so far. A value already in the set is a repeat.

```python
def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False
```

Time: `O(n)` average. Space: `O(n)`.

#### Why it works

At the top of each iteration, `seen` contains exactly the values that appear before the current position. If some value occurs twice, then when the loop reaches its *second* occurrence the first is already in `seen`, so the function returns `True`. If it returns `False`, every value was absent from `seen` when it arrived, so no value appeared earlier: all are distinct.

A third option sorts first (`nums.sort()`) and checks neighbours: `O(n log n)` time and `O(1)` extra space, but it reorders the caller's list, which you should mention in an interview.

### Two Sum

- Level: medium
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/#pr-intro-to-dsa-two-sum

Given a list of integers `nums` and an integer `target`, return the indices `[i, j]` of the two different positions whose values add up to `target`, with `i < j`. Exactly one such pair exists.

#### Examples

```text
nums = [2, 7, 11, 15], target = 9
=> [0, 1]

nums = [3, 2, 4], target = 6
=> [1, 2]

nums = [3, 3], target = 6
=> [0, 1]
```

- `[0, 0]` would use the 3 twice, which is not allowed.

#### Constraints

- 2 ≤ len(nums) ≤ 10⁵
- −10⁹ ≤ nums[i], target ≤ 10⁹
- Exactly one valid answer exists.

#### Hints

1. For a value `x`, which value would complete the pair?
2. Its partner is `target − x`. Can you check "have I already seen the partner?" in one step?
3. Store each value's index in a dict, but check for the partner *before* storing the current value.

#### Brute force

Try every pair `i < j`.

```python
def two_sum(nums, target):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

One pass with a dict from value to index. For each `x` at index `j`, if `target − x` is already in the dict, its index and `j` are the answer.

```python
def two_sum(nums, target):
    index_of = {}                  # value -> index where it was seen
    for j, x in enumerate(nums):
        need = target - x
        if need in index_of:
            return [index_of[need], j]
        index_of[x] = j
    return []                      # unreachable when an answer is guaranteed
```

Time: `O(n)` average. Space: `O(n)`.

#### Why it works

Let the answer be positions `i < j`. When the loop reaches `j`, it has already stored `nums[i]` (perhaps overwritten by a later equal value, which is still a valid partner with an index below `j`). So `need = target − nums[j] = nums[i]` is found, and the pair is returned.

Checking *before* storing is what prevents pairing an element with itself: for `[3, 2, 4]` and target 6, at index 0 the dict is empty, so 3 cannot be matched with itself.

### Longest consecutive sequence

- Level: hard
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/#pr-intro-to-dsa-longest-consecutive

Given an unsorted list of integers `nums`, return the length of the longest run of consecutive integers that can be formed from its values (for example 1, 2, 3, 4). The run does not need to be contiguous in the list. Aim for `O(n)` time.

#### Examples

```text
nums = [100, 4, 200, 1, 3, 2]
=> 4

nums = [0, 3, 7, 2, 5, 8, 4, 6, 0, 1]
=> 9

nums = []
=> 0
```

- The run 1, 2, 3, 4.
- 0 through 8; the repeated 0 counts once.

#### Constraints

- 0 ≤ len(nums) ≤ 10⁵
- −10⁹ ≤ nums[i] ≤ 10⁹

#### Hints

1. Sorting solves it in `O(n log n)`. To do better, avoid sorting entirely.
2. Put the values in a set so "is `x + 1` present?" is one step.
3. Counting upward from every value repeats work. Only start counting from a value that begins a run: one whose predecessor `x − 1` is absent.

#### Brute force

For each value, count upward while the next integer is in the list.

```python
def longest_consecutive(nums):
    best = 0
    for x in nums:
        length = 1
        while x + length in nums:    # list membership: a hidden loop
            length += 1
        best = max(best, length)
    return best
```

Time: `O(n³)` worst case. Space: `O(1)`.

#### Optimized solution

Load the values into a set. Count a run only from its first value (no predecessor in the set), walking up one value at a time.

```python
def longest_consecutive(nums):
    values = set(nums)
    best = 0
    for x in values:
        if x - 1 in values:          # x is inside a run, not its start
            continue
        length = 1
        while x + length in values:
            length += 1
        best = max(best, length)
    return best
```

Time: `O(n)` average. Space: `O(n)`.

#### Why it works

**Correctness:** every maximal run has exactly one start, its smallest value, which has no predecessor in the set. Counting up from that start measures the whole run, and every run is measured once, so `best` ends as the longest.

**Why it is linear, despite a loop inside a loop:** the inner `while` only runs from a run's start, and walks each value of that run once. Runs do not share values, so across the whole outer loop the inner loop takes at most `n` steps in total. Adding the `n` outer iterations gives `O(n)` set operations, each `O(1)` on average. Counting the *total* work of an inner loop like this, rather than multiplying worst cases, is the idea behind [amortized analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md).

The brute force is `O(n³)` in the worst case, for example on 1, 2, …, `n`: each start counts up to `n` values and each membership test scans up to `n` list elements.

### Missing number

- Level: interview
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/#pr-intro-to-dsa-missing-number

A list `nums` holds `n` distinct integers taken from the range 0 to `n` inclusive, so exactly one number in that range is missing. Return it.

Follow-up an interviewer will ask: can you do it in `O(n)` time with `O(1)` extra space?

#### Examples

```text
nums = [3, 0, 1]
=> 2

nums = [0, 1]
=> 2

nums = [9, 6, 4, 2, 3, 5, 7, 0, 1]
=> 8
```

- `n = 2`, so the range is 0 to 2 and 2 is missing.

#### Constraints

- 1 ≤ n ≤ 10⁴
- 0 ≤ nums[i] ≤ n
- All values are distinct.

#### Hints

1. A set of the values gives `O(n)` time but `O(n)` space. What do you know about the numbers 0 to `n` as a whole?
2. You know their sum exactly.
3. The sum of 0 to `n` is `n(n + 1)/2`. Subtract what is actually there.

#### Brute force

Try each candidate 0, 1, …, `n` and return the first one not in the list.

```python
def missing_number(nums):
    n = len(nums)
    for candidate in range(n + 1):
        if candidate not in nums:    # scans the list each time
            return candidate
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

The full range 0 to `n` sums to `n(n + 1)/2`. The list is that range minus one number, so the difference between the two sums is the missing number.

```python
def missing_number(nums):
    n = len(nums)
    expected = n * (n + 1) // 2     # 0 + 1 + ... + n
    return expected - sum(nums)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Pair the numbers 0 to `n` from both ends: 0 with `n`, 1 with `n − 1`, and so on. Written forwards and backwards, each of the `n + 1` columns sums to `n`, so twice the total is `n(n + 1)` and the total is `n(n + 1)/2`. The list contains every number in the range except the missing one `m`, so `sum(nums)` is that total minus `m`.

In an interview, mention three solutions and their trade-offs: a set (`O(n)` space), the sum formula, and XOR (every present number cancels with its index, leaving `m`). Python integers never overflow; in Java or C++ the sum can, which is the usual reason to prefer XOR there.

Next chapter: [How Programs Run: The Machine Model](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md)
