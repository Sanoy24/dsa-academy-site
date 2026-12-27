---
title: "Reading and Clarifying the Problem"
description: "How to restate a problem, which questions are worth asking, and how input limits reveal the complexity you need. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/
chapter: 93
part: "Interview Mastery"
label: Essential
prerequisites: ["how-interviews-work"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Reading and Clarifying the Problem

Restating, clarifying questions and pinning down constraints.

Chapter 93 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Restate a problem as **input, output, rules and limits** in your own words.
- Tell a clarifying question that can change the algorithm from one that only uses up time.
- Turn input limits into a target complexity, and show the arithmetic.
- Build a small example by hand that would expose a wrong reading.
- Spot ambiguous words (second, overlap, subarray, pair) and resolve them before coding.

**Builds on:**

- [How Coding Interviews Work](https://sanoy24.github.io/dsa-academy-site/how-interviews-work/index.md): You need the phases of a round and the time budget: this chapter is the first five minutes of it.

## Introduction

A tailor who cuts the cloth first and asks about sleeve length afterwards wastes the cloth. The measuring takes five minutes and decides everything that follows.

Interview statements are often short on purpose. "Find the second largest number" sounds complete until the list is `[5, 5, 3]`. Is the answer 5 or 3? Both readings are reasonable, they need different code, and only one person in the room knows which is meant.

**Predict:** Meetings `[1, 2]` and `[2, 3]`, in hours. How many rooms are needed?

**Answer:** 1. It depends on whether a meeting **includes** its end time. If it does not (half-open), one room is enough. If it does (closed), the two share the instant 2 and need two rooms. The statement must say, or you must ask.

## Restate: input, output, rules, limits

To **restate** a problem is to say it back in your own words, precisely enough that someone could write tests from your sentence. Use four slots.

| Slot | Ask yourself | For "find the second largest" |
| --- | --- | --- |
| **Input** | types, shape, order | a list of integers, any order |
| **Output** | value, index, count, list, yes/no? which one if several? | one value |
| **Rules** | what counts; ties; reuse of an element | largest value **strictly below** the maximum |
| **Limits** | sizes, value ranges, empty and missing cases | up to 10⁵ numbers; return `None` if none exists |

Said aloud: "Given up to a hundred thousand integers in any order, I return the largest value strictly smaller than the maximum, or `None` if all values are equal. Is that right?" The final question matters: a restatement is a **proposal**, and you want a yes before you build on it.

Do not repeat the statement word for word. Changing the words is what exposes the gap: you cannot say "strictly smaller" without having decided it.

## Which questions are worth asking

A question is worth asking when **two possible answers would lead you to write different code**. Test it silently: "if yes, I would …; if no, I would …". If both end the same way, skip it or state an assumption in passing.

| Question | If yes | If no |
| --- | --- | --- |
| Is the list sorted? | binary search or two pointers | sort first, or hash |
| Can values be negative? | sliding window on sums fails | sliding window works |
| Can values repeat? | skip duplicates, count them | simpler comparisons |
| Is the graph directed? | cycle test needs three states | parent check or union-find |
| Many queries on fixed data? | preprocess, then answer fast | one pass is enough |
| May I modify the input? | in-place, `O(1)` extra space | copy, `O(n)` extra |
| Are all characters lowercase a–z? | 26 counters | a dict |

### Questions that waste time

- "Should I use a for loop or a while loop?" Your decision.
- "Can the input be `None`?" when the statement says it is a list of length at least 1.
- "What if the numbers do not fit in memory?" for 1,000 numbers.
- Ten edge cases in a row before showing that you understood the main case.
- "Is this a dynamic programming problem?" The interviewer is there to learn whether you can tell.

### An order that works

1. **Shape:** what is the input and what exactly is returned?
2. **Meaning:** define the fuzzy words.
3. **Size:** how large can it be, and how large can the values be?
4. **Degenerate cases:** empty, one element, no answer, several answers.

Two or three questions are usually enough. When an answer is "your choice", choose, say what you chose, and move on: "I will return the leftmost one."

> **Online assessments**
>
> Nobody can answer you, so the statement’s **examples and limits** are your interviewer. Recompute each example by hand. If your reading gives a different result, your reading is wrong.

## From limits to a target complexity

The input limit `n` tells you how much work a solution may do. The method: pick a candidate complexity, **put the largest `n` into it**, and compare the number of steps with what fits in the time allowed.

This course uses a working figure of about `10⁷` simple Python steps per second ([time complexity](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md)). On the machine used to write this chapter, an inner loop doing a single comparison ran about `2 · 10⁷` times per second, and one doing a dict lookup and some arithmetic about `6 · 10⁶`; compiled languages are far faster. So treat `10⁷` as a safe planning figure, not a law.

Read a row as "if n can be this large, this is about the slowest that fits". Smaller n also allows everything below.

| Largest `n` | Affordable | The arithmetic | Typical tools |
| --- | --- | --- | --- |
| 10 | `O(n!)` | 10! ≈ 3.6 · 10⁶ | all orderings |
| 20 | `O(2ⁿ · n)` | 2²⁰ · 20 ≈ 2 · 10⁷ | subsets, bitmask DP |
| 40 | `O(2^(n/2))` | 2²⁰ ≈ 10⁶ per half | meet in the middle |
| 500 | `O(n³)` | 500³ / 6 ≈ 2 · 10⁷ triples | all triples, interval DP |
| 5,000 | `O(n²)` | 5,000² / 2 ≈ 1.25 · 10⁷ pairs | all pairs, 2D DP |
| 10⁵ – 10⁶ | `O(n log n)` | 10⁶ · 20 = 2 · 10⁷ | sort, heap, binary search |
| 10⁷ | `O(n)` | 10⁷ steps | one pass, little per item |
| 10¹² | `O(√n)` | √(10¹²) = 10⁶ | trial division |
| 10¹⁸ | `O(log n)` | log₂ 10¹⁸ ≈ 60 | binary search, fast power |

**Read the table in the other direction too.** A tiny limit is a signal: `n ≤ 20` suggests that the intended solution is exponential, and that hunting for a polynomial one may be a mistake.

> **n is not the only limit**
>
> Subset sum with `n = 1000` looks hopeless for `2ⁿ`. But if each value is at most 100, the sum is at most `10⁵`, and a table over (item, sum) has `10⁸` cells, which bit operations on a Python integer handle quickly. Conversely, `n = 100` with a target up to `10¹⁵` rules that table out. Always ask for the **value range** as well as the count.

Also count the **output**. "List all subsets" of 20 items must produce about `10⁶` lists, so no cleverness makes it polynomial. "Count the subsets" might be.

## Examples by hand

An example does three jobs: it checks your reading, it shows you how **you** solve the problem, and it becomes a test. A good one is small enough to do by hand (5–8 items) and awkward enough to separate readings.

- **Put in a tie or a duplicate.** `[5, 3, 5]` separates two readings of "second largest"; `[1, 2, 3]` does not.
- **Put the boundary on the boundary.** For "within 60 seconds" use exactly 60.
- **Make the obvious greedy fail.** For making 6 from coins, try [1, 3, 4] ([why](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)).
- **Include a case with no answer.**

```text
array: [5, 3, 5]
highlighted indexes: 0, 2
```

One example that decides a question: second largest distinct value (3) or second element in sorted order (5)?

While solving it by hand, notice your own steps. If you kept "the best so far" in your head, you need a variable. If you looked back for a partner, you need a set or a dict. If you had to restart from every position, you have just seen the brute force.

## Words that hide two problems

| Word | Reading A | Reading B | An input where they differ |
| --- | --- | --- | --- |
| second largest | distinct values | positions | [5, 5, 3] → 3 or 5 |
| overlap | ends included | ends excluded | [1, 2], [2, 3] → yes or no |
| longest increasing … | subarray (contiguous) | subsequence | [1, 3, 2, 4] → 2 or 3 |
| two numbers adding to t | two different positions | may reuse one | [3], t = 6 → no or yes |
| count the pairs | by index | by value | [1, 1, 1] → 3 or 1 |
| word | split on single spaces | runs of non-spaces | "a  b" → 3 pieces or 2 |
| shortest path | fewest edges | least total weight | weights 5 direct, 1 + 1 round |

**Terms.** A **subarray** (or substring) is a contiguous run. A **subsequence** keeps the order but may skip items. A **subset** ignores order.

These are not small differences in code. Longest increasing subarray is one pass; longest increasing subsequence is a different algorithm ([1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md), or binary search on tails).

## Two minutes of clarifying, worked

Statement: *"Given a list of numbers and k, find the smallest stretch that adds up to k."* **I** is the interviewer, **C** the candidate.

**C:** By stretch, do you mean consecutive elements? — **I:** Yes.

**C:** "Adds up to k": exactly k, or at least k? — **I:** At least.

**C:** Can numbers be negative? — **I:** Why does it matter? — **C:** If all are positive, extending a stretch only increases its sum, so I can slide two ends forward. With negatives that is false, and I need something else. — **I:** They can be negative.

**C:** How long is the list? — **I:** Up to 10⁵. — **C:** Then `O(n²)`, about `5 · 10⁹` stretches, is out; I need `O(n log n)` or better. I return the length, or −1 if no stretch reaches k. For `[2, −1, 2]` with `k = 3` the answer is 3.

> **Each question moved the algorithm**
>
> "Consecutive" chose subarray over subset. "At least" rules out the exact-sum hash map. "Negative" rules out the sliding window. The length rules out brute force. The method for it is in [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md).

## See it

```text
IN list
OUT value
RULE ties?
LIMIT 10⁵
```

The four slots of a restatement. An empty slot is a question to ask.

```text
array: [2, -1, 2]
highlighted indexes: 0, 1, 2
```

With negative numbers a stretch can dip and recover: only the whole list reaches 3.

## The code

### Listing 1: One sentence, two programs

```python
def second_largest_value(nums):
    """Largest value strictly below the maximum, or None."""
    top = second = None
    for x in nums:
        if top is None or x > top:
            top, second = x, top
        elif x != top and (second is None or x > second):
            second = x
    return second

def second_largest_position(nums):
    """What sits second when the list is sorted from high to low, or None."""
    return sorted(nums, reverse=True)[1] if len(nums) > 1 else None

print(second_largest_value([5, 5, 3]))     # 3
print(second_largest_position([5, 5, 3]))  # 5
```

- Line 3: `None` means "not seen yet", so negative numbers need no special starting value.
- Lines 5–6: A new maximum pushes the old one down to second place.
- Lines 7–8: `x != top` is the whole difference between the two readings: a repeat of the maximum is ignored.
- Lines 11–13: The positional reading keeps duplicates. It is shorter, and it answers another question.

### Listing 2: Do meetings include their end?

```python
def rooms(meetings, end_included):
    events = []
    for start, end in meetings:
        events.append((start, 0, 1))                       # arrive
        events.append((end, 1 if end_included else -1, -1))  # leave
    busy = best = 0
    for _, _, change in sorted(events):
        busy += change
        best = max(best, busy)
    return best

print(rooms([(1, 2), (2, 3)], end_included=False))  # 1
print(rooms([(1, 2), (2, 3)], end_included=True))   # 2
```

- Lines 4–5: At equal times the middle field decides the order. Leaving sorts **before** arriving (−1 < 0) when ends are excluded, and **after** (1 > 0) when they are included.
- Lines 6–10: Walk through time and record the largest number of meetings in progress.

### Listing 3: Check a plan against the limit

```python
from math import factorial, isqrt, log2

COSTS = {
    "log n": lambda n: log2(n),
    "sqrt n": lambda n: isqrt(n),
    "n": lambda n: n,
    "n log n": lambda n: n * log2(n),
    "n^2": lambda n: n * n,
    "n^3": lambda n: n ** 3,
    "2^n": lambda n: 2 ** n,
    "n!": lambda n: factorial(n),
}

def fits(n, cost, budget=10**8):
    return COSTS[cost](n) <= budget

print(fits(5000, "n^2"))        # True
print(fits(100_000, "n^2"))     # False
print(fits(100_000, "n log n")) # True
```

- Lines 3–12: Each complexity as a function of `n`, constants ignored.
- Lines 14–15: A budget of `10⁸` is ten seconds of the planning figure: a rough upper line. The point is the order of magnitude, not the exact value.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| second largest value | `O(n)` | `O(1)` | One pass, two variables. Sorting first would cost `O(n log n)` for no gain. |
| second by position (sorted) | `O(n log n)` | `O(n)` | `sorted` builds and orders a copy. |
| rooms needed | `O(n log n)` | `O(n)` | Two events per meeting, sorted once, then one pass. |

Here `n` is the number of values or meetings.

## Worked examples

### Choosing a target from the limits

"Count the pairs with difference k." The list has up to `2 · 10⁵` integers. What must the solution cost?

**Step 1.** Try `O(n²)`: `(2 · 10⁵)² / 2 = 2 · 10¹⁰` pairs. At `10⁷` per second that is over half an hour. Out.

**Step 2.** Try `O(n log n)`: `2 · 10⁵ · 18 ≈ 3.6 · 10⁶`. Fits easily. So does `O(n)`.

**Step 3.** So: sort plus two pointers, or a `Counter`. Now ask: pairs by index or by value? Can k be 0 or negative? Those decide the details.

**Takeaway:** Estimate before designing: it removes whole families of ideas in ten seconds.

### An example that separates two readings

"Return the number of unique pairs that sum to 4." Is `[2, 2, 2, 2]` one pair or six?

**Step 1.** By index: choose 2 of 4 positions, `4 · 3 / 2 = 6`.

**Step 2.** By value: only the pair (2, 2) exists, so 1.

**Step 3.** By index, disjoint pairs (each element used once): 2. "Unique" could even mean this.

**Step 4.** Show the input, give the candidate answers and ask which is wanted.

```text
array: [2, 2, 2, 2]
```

**Takeaway:** Offer concrete answers to choose from. It is faster than asking "what do you mean by unique?".

### When a limit reveals the intended method

"Split these numbers into two groups with sums as close as possible." `n ≤ 30`, values up to `10⁹`.

**Step 1.** Table over sums: the total can reach `3 · 10¹⁰`. Far too many cells.

**Step 2.** All subsets: `2³⁰ ≈ 10⁹`. Too slow in Python.

**Step 3.** Two halves of 15: `2¹⁵ = 32,768` sums each, sort one and binary search: about `5 · 10⁵` steps. That is [meet in the middle](https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/index.md).

**Takeaway:** An odd limit such as 30 or 40 is rarely accidental.

## Mistakes and edge cases

### Assuming the friendly version

Sorted, positive, distinct, non-empty: each assumption makes the problem easier, and each may be false. State any you rely on.

### "More questions look more careful"

A question is scored by what it can change. A long list of irrelevant ones spends the time budget and suggests you cannot tell what matters.

### Ignoring what to return when there is no answer

−1, `None`, 0, an empty list and an exception are all common, and hidden tests expect exactly one of them. Note that 0 and −1 can be legal answers, so they cannot also mean "none".

### Value ranges bite even in Python

Python integers do not overflow, but a statement may require clamping to 32 bits, and converting an enormous digit string with `int` is slow and, by default, refused above 4,300 digits.

### Solving the problem you remember

A familiar title can carry a changed rule: "at least k" for "exactly k", values that may be negative. Restate from **this** statement, not from memory.

## Summary

- **Restate** as input, output, rules, limits, and get a yes.
- **Ask only what can change the code:** order, sign, duplicates, size, value range, queries, what to return when there is no answer.
- **Estimate:** put the largest `n` into the cost and compare with about `10⁷` Python steps per second.
- **Limits are hints:** `n ≤ 20` subsets, ≤ 5,000 pairs, ≤ 10⁶ `n log n`, `10¹⁸` logarithmic.
- **Examples** should contain a tie, a boundary and a no-answer case.
- **Fuzzy words:** second, overlap, subarray or subsequence, pair, word, shortest.

### Templates

#### The first two minutes

```text
Restate:  "Given ___, I return ___, where ___."
Meaning:  "By ___ do you mean ___ or ___?"
Size:     "How long, and how large can the values be?"
No-answer:"What should I return if there is none?"
Example:  "So for ___ the answer is ___. Correct?"
Target:   "n is ___, so I want about O(___)."
```

## Practice problems

### Ranks with ties

- Level: beginner
- Patterns: Sort first, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/#pr-understanding-the-problem-dense-rank

Give each score its rank: the largest score has rank 1, equal scores share a rank, and the next lower score gets the **next** rank with no gap (a **dense** rank). Return the ranks in the original order. Before solving, say what `[50, 30, 50, 20]` gives under this rule, and under the sports rule where two winners are followed by rank 3.

#### Examples

```text
scores = [50, 30, 50, 20]
=> [1, 2, 1, 3]
```

- The sports rule ("competition ranking") would give [1, 3, 1, 4].

#### Constraints

- `0 ≤ len(scores) ≤ 10⁵`
- Integers.

#### Hints

1. The dense rank of `x` depends on how many **distinct** scores are larger.
2. Every copy of a score has the same answer, so compute it once.
3. Sort the distinct scores from high to low and number them.

#### Brute force

For each score, collect the distinct larger ones.

```python
def dense_ranks(scores):
    return [1 + len({y for y in scores if y > x}) for x in scores]
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Number the distinct scores once, then look up.

```python
def dense_ranks(scores):
    ordered = sorted(set(scores), reverse=True)
    rank = {x: i for i, x in enumerate(ordered, 1)}
    return [rank[x] for x in scores]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

In `ordered`, the scores before `x` are exactly the distinct scores larger than `x`. With numbering from 1, the number of `x` is therefore one more than their count, which is the definition of the dense rank. For the sports rule, sort **without** removing duplicates and give each value the number of its first copy: one word in the statement, one `set` in the code.

### How many words?

- Level: easy
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/#pr-understanding-the-problem-count-words

A **word** is a longest run of characters that are not spaces. Return how many words `s` contains. Before solving, decide what `"  a  b "` gives under this rule and under "the pieces between single spaces".

#### Examples

```text
s = "  a  b "
=> 2

s = "   "
=> 0
```

- Cutting at every single space would give six pieces, four of them empty.

#### Constraints

- `0 ≤ len(s) ≤ 10⁵`
- Only the character `" "` counts as a space.

#### Hints

1. Counting spaces fails. On which input?
2. Each word has exactly one first character.
3. A character starts a word if it is not a space and there is no character, or a space, before it.

#### Brute force

Cut at every space and count the non-empty pieces.

```python
def count_words(s):
    return sum(1 for piece in s.split(" ") if piece)
```

Time: `O(n)`. Space: `O(n)` for the pieces.

#### Optimized solution

Count the characters that start a word.

```python
def count_words(s):
    words = 0
    previous = " "                      # pretend a space comes first
    for c in s:
        if c != " " and previous == " ":
            words += 1
        previous = c
    return words
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Words and first characters match one to one: a run of non-spaces has one first character, and that is the only one in the run with a space, or nothing, before it. The imaginary space in front removes the special case for index 0. Both versions are linear, so the gain is memory: the second also works on text read one character at a time.

### The n-th digit of 123456789101112…

- Level: medium
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/#pr-understanding-the-problem-nth-digit

Write the positive integers one after another: 1234567891011121314… Return the digit at position `n`, counting positions from 1.

**Before coding,** settle two points: is it the `n`-th **digit** or the `n`-th **number**, and can you afford to build the string for the largest `n`?

#### Examples

```text
n = 3
=> 3

n = 11
=> 0
```

- Positions 10 and 11 are the 1 and the 0 of the number 10.

#### Constraints

- `1 ≤ n ≤ 2³¹ − 1`

#### Hints

1. Two billion digits are too many to write down. Can you skip whole groups?
2. There are 9 one-digit numbers, 90 two-digit numbers, 900 three-digit numbers, and so on.
3. Subtract whole groups until `n` falls inside one. Then division gives the number and the remainder gives the digit in it.

#### Brute force

Walk the numbers, subtracting the length of each.

```python
def nth_digit(n):
    number = 1
    while n > len(str(number)):
        n -= len(str(number))
        number += 1
    return int(str(number)[n - 1])
```

Time: `O(n / log n)` numbers visited, hundreds of millions at the limit. Space: `O(log n)`.

#### Optimized solution

Skip all numbers of equal length at once.

```python
def nth_digit(n):
    length, first = 1, 1                 # numbers of this length start at first
    while n > length * 9 * first:
        n -= length * 9 * first
        length += 1
        first *= 10
    number = first + (n - 1) // length
    return int(str(number)[(n - 1) % length])
```

Time: `O(log n)`. Space: `O(log n)`.

#### Why it works

There are `9 * first` numbers with `length` digits, and together they fill `length * 9 * first` positions. **Invariant:** the digit wanted is the `n`-th one in the text that starts at the number `first`. Skipping a whole group keeps this true. When the loop ends, the position lies inside the current group, where every number takes exactly `length` positions. With the zero-based offset `n − 1`, the quotient counts the complete numbers before ours and the remainder is the index inside it.

Each round makes the group more than ten times larger, so there are about `log₁₀ n` rounds, nine at the limit. The usual mistake is to divide `n` instead of `n − 1`: it fails when the digit is the last one of a number, for example `n = 11`.

### Fewest numbers to add

- Level: hard
- Patterns: Greedy, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/#pr-understanding-the-problem-min-patches

`nums` is a sorted list of positive integers. Add as few positive integers as possible so that **every** value from 1 to `n` is the sum of some of the numbers, each number being used at most once per sum. Return how many you must add.

**Before coding,** answer from the statement: may one number be used twice in a sum? May you add a value that is already present? What does the limit on `n` rule out?

#### Examples

```text
nums = [1, 3], n = 6
=> 1

nums = [1, 5, 10], n = 20
=> 2
```

- Sums so far: 1, 3, 4. Adding 2 gives every value from 1 to 6.
- Add 2 and 4.

#### Constraints

- `0 ≤ len(nums) ≤ 1000`
- `1 ≤ nums[i] ≤ 10⁴`
- `1 ≤ n ≤ 2³¹ − 1`

#### Hints

1. A table of reachable sums has `n` cells: two billion. What shorter description of the reachable sums would do?
2. Suppose every value from 0 to `reach − 1` can be made. What does a number `x ≤ reach` add?
3. If the next number is larger than `reach`, then `reach` itself cannot be made without an addition. Which addition helps most?

#### Brute force

Try 0 additions, then 1, then 2, …, with every choice of values.

```python
from itertools import combinations_with_replacement, count

def min_patches(nums, n):
    def covers(values):
        sums = {0}
        for v in values:
            sums |= {s + v for s in sums}
        return all(x in sums for x in range(1, n + 1))

    for size in count():
        for extra in combinations_with_replacement(range(1, n + 1), size):
            if covers(nums + list(extra)):
                return size
```

Time: exponential in the number of additions. Space: exponential in the worst case.

#### Optimized solution

Keep one number: the first value that cannot be made yet.

```python
def min_patches(nums, n):
    reach, i, added = 1, 0, 0            # every value in 0 .. reach-1 can be made
    while reach <= n:
        if i < len(nums) and nums[i] <= reach:
            reach += nums[i]
            i += 1
        else:
            added += 1                   # add the number reach itself
            reach *= 2
    return added
```

Time: `O(len(nums) + log n)`. Space: `O(1)`.

#### Why it works

**Invariant:** with the numbers used so far, every value in `0 … reach − 1` can be made. A new number `x ≤ reach` adds the values `x … x + reach − 1`, which join the old range without a hole, so everything below `reach + x` can be made.

**An addition is forced.** If every remaining given number is larger than `reach`, none of them can take part in the sum `reach`, and the numbers used so far do not produce it. So some number of size at most `reach` must be added.

**Adding `reach` itself is best.** Any added `x ≤ reach` extends the range to `reach + x`, which is largest for `x = reach`. A larger range is never worse: every number usable with the smaller range is usable with the larger one, and the ranges stay in that order after each step. So no plan gets past `n` with fewer additions. Each addition doubles `reach`, hence at most about 31 of them.

### The n-th number divisible by a or b

- Level: interview
- Patterns: Binary search on answer, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/#pr-understanding-the-problem-nth-magical

A positive integer is **magical** if it is divisible by `a` or by `b`. Return the `n`-th smallest one, modulo `10⁹ + 7`. Before coding, settle two points: is a number divisible by both counted once, and what do the limits forbid?

#### Examples

```text
n = 4, a = 2, b = 3
=> 6

n = 3, a = 6, b = 4
=> 8
```

- Magical numbers: 2, 3, 4, 6. Six is counted once.

#### Constraints

- `1 ≤ n ≤ 10⁹`
- `2 ≤ a, b ≤ 4 · 10⁴`

#### Hints

1. Listing magical numbers one at a time takes at least `n` steps: up to `10⁹`.
2. Flip the question: how many magical numbers are at most `x`?
3. `x // a + x // b − x // lcm(a, b)` counts them, and it never decreases as `x` grows. Binary search for the first `x` with count `≥ n`.

#### Brute force

Walk the integers and count.

```python
def nth_magical(n, a, b):
    x = 0
    while n:
        x += 1
        if x % a == 0 or x % b == 0:
            n -= 1
    return x % (10**9 + 7)
```

Time: `O(n · min(a, b))`. Space: `O(1)`.

#### Optimized solution

Binary search on the value, counting multiples by formula.

```python
from math import lcm

def nth_magical(n, a, b):
    both = lcm(a, b)
    lo, hi = 1, n * min(a, b)
    while lo < hi:
        mid = (lo + hi) // 2
        if mid // a + mid // b - mid // both >= n:
            hi = mid
        else:
            lo = mid + 1
    return lo % (10**9 + 7)
```

Time: `O(log(n · min(a, b)))`. Space: `O(1)`.

#### Why it works

Let `count(x)` be the magical numbers up to `x`. Multiples of both are multiples of the least common multiple and were counted twice, hence the subtraction. `count` never decreases and grows by at most 1 per integer, so the smallest `x` with `count(x) ≥ n` has `count(x) = n` and is itself magical: the `n`-th. The multiples of the smaller divisor alone give `n` magical numbers by `n · min(a, b)`, so the answer lies in the search range. Apply the modulus only to the final value, never to `x` during the search.

Next chapter: [From Brute Force to Optimal](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md)
