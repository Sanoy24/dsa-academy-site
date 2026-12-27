---
title: "Writing and Testing Code Under Pressure"
description: "Outline first, name things well, write loops from invariants, dry run with a table and debug calmly in an interview. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/interview-code/
chapter: 97
part: "Interview Mastery"
label: Essential
prerequisites: ["understanding-the-problem"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Writing and Testing Code Under Pressure

Clean structure, dry runs, test cases and live debugging.

Chapter 97 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Write a solution **top-down**: a short main function first, then the helpers it names.
- Choose names that let a listener follow the code while you type it.
- Write a loop **from its invariant**, so that the bounds and the update order are decided, not guessed.
- Run a **dry run** as a table of variable values, and use it to find bugs before running anything.
- Pick five or six test inputs that each target a different kind of mistake.
- Debug a failing program systematically: reproduce, shrink, trace to the first broken fact, fix the cause.
- Recover when you are stuck or short of time, and say clearly what is and is not finished.

**Builds on:**

- [Reading and Clarifying the Problem](https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/index.md): You need a restated problem with its input types, limits and a small example, **before** any code is written.

## Introduction

A cook in a busy kitchen does not improvise the order of work. Ingredients are set out first, the main steps are known, and each dish is tasted before it leaves. Nothing about this makes the cook slower: it removes the moments where a mistake costs the whole plate.

Coding in an interview is similar. You have little time, somebody is watching, and often no test runner. A small set of habits decides what you do next when your head is full: write the outline, name things, keep one fact true, check with a small input. This chapter teaches those habits on concrete code.

**Predict:** A function returns the start index of the longest run of equal values. You may test it with one input only. Which is more likely to find a bug: a long random list, or a three-element list whose longest run is at the very end?

**Answer:** three. The **short list with the run at the end**. A frequent bug is to update the best answer only when a run is broken by a different value; a run that reaches the end is never recorded. A targeted input of three elements catches it, and you can also trace it by hand.

## Top-down: outline first, helpers second

**Top-down** writing means that the first thing you type is the main function, written as if the pieces it needs already existed. A **helper** is a small function that does one of those pieces. You write the helpers afterwards.

Take this task: given a sentence, reverse the letters of each word but keep the words in place. The outline is four lines.

```python
def reverse_each_word(sentence):
    words = split_words(sentence)
    return ' '.join(reverse(word) for word in words)

def split_words(sentence):
    return sentence.split()

def reverse(word):
    return word[::-1]

print(reverse_each_word('to  be or'))          # ot eb ro
```

This gives you three things. The interviewer sees your whole plan after twenty seconds and can object **before** you build the wrong thing. Each helper has a small contract you can check alone. And if time runs out, you have a readable solution with one named gap rather than half of a long function.

Notice also what the run printed: two spaces between "to" and "be" became one, because `split()` with no argument drops empty pieces. That is a decision about the specification, and the helper is where you say it aloud: "should repeated spaces be preserved?"

| Make a helper when | Keep it inline when |
| --- | --- |
| the same few lines appear twice | it is one line used once |
| a condition needs a sentence to explain | a good variable name already explains it |
| a step can be postponed ("assume `is_valid` works") | splitting would force you to pass five variables around |
| it has its own edge cases (parsing, bounds) | the helper name would just repeat its body |

> **Say the contract as you write the call**
>
> "`neighbours(r, c)` will yield the cells inside the grid that touch this one; I will write it in a minute." If the interviewer is happy, you may even be told to skip it.

## Names that carry meaning

A name is good when it says what the value **is**, so that a wrong line looks wrong. Compare the two versions. They compute the same thing: the largest sum of `k` neighbouring values.

```python
def f(a, k):
    s = sum(a[:k])
    m = s
    for i in range(k, len(a)):
        s += a[i] - a[i - k]
        m = max(m, s)
    return m

def max_window_sum(values, size):
    window_sum = sum(values[:size])
    best_sum = window_sum
    for right in range(size, len(values)):
        entering, leaving = values[right], values[right - size]
        window_sum += entering - leaving
        best_sum = max(best_sum, window_sum)
    return best_sum

print(f([2, 1, 5, 1, 3, 2], 3), max_window_sum([2, 1, 5, 1, 3, 2], 3))   # 9 9
```

- `left`, `right`, `slow`, `fast` for positions; `count_of`, `index_of`, `seen` for lookups. A name like `index_of[value]` reads as a sentence.
- Plural for collections (`words`), singular for one item (`word`).
- `i`, `j`, `r`, `c` are fine for plain counters and grid coordinates. They are not fine for two different meanings in one function.
- Booleans read as claims: `is_valid`, `has_cycle`, `found`.
- Do not spend time on long names: `best` and `total` are clear in a ten-line function.

## Write the loop from its invariant

A **loop invariant** is a sentence about the variables that is true every time the loop is about to test its condition (see [invariants](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)). Say it **before** writing the loop. Then each line has a single job: make the sentence true at the start, keep it true, and read the answer from it at the end.

Task: move all zeros to the end of a list, keeping the order of the other values, in place.

> **The invariant**
>
> "`values[0 … write−1]` holds, in order, all the non-zero values among `values[0 … read−1]`, and `values[write … read−1]` holds only zeros."

| Question | Answer from the sentence | Code |
| --- | --- | --- |
| How does it start true? | nothing read, both ranges empty | `write = 0` |
| What does one step do? | take `values[read]` into the read part | `for read in …` |
| If it is zero? | the zero range grows by itself | do nothing |
| If it is not zero? | swap it with the first zero | `swap`, `write += 1` |
| What do we know at the end? | `read` = n: non-zeros first, zeros after | nothing to return |

```python
def move_zeros(values):
    write = 0
    for read in range(len(values)):
        if values[read] != 0:
            values[write], values[read] = values[read], values[write]
            write += 1

data = [0, 3, 0, 0, 7, 2]
move_zeros(data)
print(data)                                    # [3, 7, 2, 0, 0, 0]
```

When `write == read` there are no zeros between them, and the swap exchanges an element with itself. That is harmless, so no special case is needed. The invariant told you: you did not have to test it to decide.

## The dry run: a table, not a reading

A **dry run** is executing your code by hand on a chosen input. The mistake is to read the code and agree with yourself: you see what you meant. Instead, make a table with one column per variable and one row per iteration, and compute each cell from the **line of code**, not from your intention.

Dry run of move_zeros on [0, 3, 0, 0, 7, 2].

| read | values[read] | action | write after | list after |
| --- | --- | --- | --- | --- |
| 0 | 0 | skip | 0 | 0 3 0 0 7 2 |
| 1 | 3 | swap 0↔1 | 1 | 3 0 0 0 7 2 |
| 2 | 0 | skip | 1 | 3 0 0 0 7 2 |
| 3 | 0 | skip | 1 | 3 0 0 0 7 2 |
| 4 | 7 | swap 1↔4 | 2 | 3 7 0 0 0 2 |
| 5 | 2 | swap 2↔5 | 3 | 3 7 2 0 0 0 |

- Choose an input of 3 to 6 elements that still reaches every branch.
- Write the initial values as a row before the first iteration.
- Check the invariant on one middle row, and the loop condition on the last.
- Say the values aloud. It takes about a minute and it is the cheapest test you have.

## A small test set that catches the most bugs

More tests are not the goal; **different** tests are. Each input below attacks a different kind of mistake, so together they cover far more than six random lists.

| Test | Targets | For a list problem |
| --- | --- | --- |
| typical | the basic logic | `[4, 1, 3, 2]` |
| empty | indexing element 0, wrong initial answer | `[]` |
| one element | loops that need two, off-by-one | `[5]` |
| all equal | handling of ties and duplicates | `[2, 2, 2]` |
| answer at the edge | last group never processed | the answer is the final item |
| extreme values | sentinels such as 0 or −1 as "nothing" | negatives, zero |

Here is the evidence for merging overlapping intervals. Four plausible wrong versions of the same function are run against five tests.

```python
def make(sort=True, touch=True, keep_max=True, last=True):
    def merge(intervals):
        items = sorted(intervals) if sort else intervals
        merged, current = [], None
        for start, end in items:
            if current is None:
                current = [start, end]
            elif start < current[1] or (touch and start == current[1]):
                current[1] = max(current[1], end) if keep_max else end
            else:
                merged.append(current)
                current = [start, end]
        if last and current is not None:
            merged.append(current)
        return merged
    return merge

right = make()
bugs = {'no sort': make(sort=False), 'touching': make(touch=False),
        'end = end': make(keep_max=False), 'no last': make(last=False)}
tests = {'plain': [[1, 3], [2, 4]], 'unsorted': [[5, 6], [1, 2]],
         'nested': [[1, 10], [2, 3]], 'touching': [[1, 2], [2, 3]],
         'empty': []}

def exposed(name):
    data = tests[name]
    return [bug for bug, f in bugs.items() if f(data) != right(data)]

print('plain', exposed('plain'))              # plain ['no last']
print('unsorted', exposed('unsorted'))        # unsorted ['no sort', 'no last']
print('nested', exposed('nested'))            # nested ['end = end', 'no last']
print('touching', exposed('touching'))        # touching ['touching', 'no last']
print('empty', exposed('empty'))              # empty []

caught = [bug for bug, f in bugs.items() if f(tests['plain']) == right(tests['plain'])]
print(len(caught), 'of', len(bugs), 'bugs survive the plain test')   # 3 of 4 bugs survive the plain test
```

The output of the script above. The "plain" test alone lets three of the four bugs through.

| Test | Exposes |
| --- | --- |
| plain | no last |
| unsorted | no sort, no last |
| nested | end = end, no last |
| touching | touching, no last |
| empty | none |

The empty test finds nothing **here** because every version happens to handle it. It still belongs in the set: it costs seconds, and it kills the common version that starts with `current = intervals[0]`.

> **Derive tests from the decisions**
>
> Every comparison in your code is a decision. For `start <= current_end`, test a value just below, equal, and just above. For "sort first", give unsorted input. For "after the loop", make the answer depend on the last element.

## Live debugging: a procedure

When a test fails in front of an interviewer, the tempting move is to change `<` to `<=` and hope. That is guessing: it can hide the bug on this input and leave it on others. Follow a procedure instead.

1. **State the failure:** input, expected output, actual output. "For [1, 3, 5] and target 5 I expect 2 and get −1."
2. **Shrink** the input while it still fails. Fewer elements mean a shorter trace.
3. **Recall the invariant:** what should be true at the top of each iteration?
4. **Trace** until the first row where it is false. The bug is in the lines run just before that row.
5. **Explain the cause** in one sentence, then change the code.
6. **Retest** the failing input **and** the ones that passed before.

### Bug 1: a search that misses the last element

```python
def search(values, target):
    lo, hi = 0, len(values) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

print(search([1, 3, 5], 3))                    # 1
print(search([1, 3, 5], 5))                    # -1
```

Buggy. The first call passes, so a single test would have accepted it.

**Shrink:** `search([5], 5)` also returns −1. One element is the smallest failing case. **Invariant:** "if the target is present, it is in `values[lo … hi]`, both ends included". **Trace** of `[1, 3, 5]`, target 5:

| lo | hi | range still to check | what happens |
| --- | --- | --- | --- |
| 0 | 2 | 1 3 5 | mid 1, value 3 < 5, lo = 2 |
| 2 | 2 | 5 | `lo < hi` is false: loop ends, returns −1 |

**Cause:** the range `[lo … hi]` with `lo == hi` still holds one candidate, but the condition stops there. The condition must match the meaning of `hi`: with an inclusive `hi`, continue while `lo <= hi`.

```python
def search(values, target):
    lo, hi = 0, len(values) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

print(search([1, 3, 5], 5), search([5], 5), search([], 5))    # 2 0 -1
```

Fixed.

### Bug 2: a window that moves backwards

Longest substring without a repeated character.

```python
def longest_unique(text):
    last_seen, left, best = {}, 0, 0
    for right, ch in enumerate(text):
        if ch in last_seen:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best

print(longest_unique('abcabcbb'))              # 3
print(longest_unique('abba'))                  # 3
```

Buggy: the correct answer for "abba" is 2.

**Invariant:** "`text[left … right]` has no repeated character", so `left` must never move back. **Trace** of "abba":

| right | ch | left after | window | best |
| --- | --- | --- | --- | --- |
| 0 | a | 0 | a | 1 |
| 1 | b | 0 | ab | 2 |
| 2 | b | 2 | b | 2 |
| 3 | a | **1** | bba | 3 |

In the last row the window is "bba": the invariant is broken for the first time, and `left` went from 2 to 1. **Cause:** `last_seen[ch]` may point to a position already outside the window. **Fix:** move `left` only forwards.

```python
def longest_unique(text):
    last_seen, left, best = {}, 0, 0
    for right, ch in enumerate(text):
        if ch in last_seen:
            left = max(left, last_seen[ch] + 1)
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best

print(longest_unique('abba'), longest_unique('abcabcbb'), longest_unique(''))   # 2 3 0
```

Fixed.

### Bug 3: the last group disappears

```python
def run_lengths(text):
    groups, count = [], 1
    for i in range(1, len(text)):
        if text[i] == text[i - 1]:
            count += 1
        else:
            groups.append((text[i - 1], count))
            count = 1
    return groups

print(run_lengths('aaab'))                     # [('a', 3)]
```

Buggy: ('b', 1) is missing.

A group is recorded only when a **different** character follows it. The last group has no follower. The same shape of bug appears in merging intervals, summing runs and tokenizing. Two fixes: record once more after the loop (and guard the empty string), or let the loop go one step past the end.

```python
def run_lengths(text):
    groups, start = [], 0
    for end in range(1, len(text) + 1):
        if end == len(text) or text[end] != text[start]:
            groups.append((text[start], end - start))
            start = end
    return groups

print(run_lengths('aaab'))                     # [('a', 3), ('b', 1)]
print(run_lengths(''), run_lengths('z'))       # [] [('z', 1)]
```

Fixed: end runs one past the last index, so every group is closed inside the loop.

### When you cannot find it by eye

In a setting where you can run code, **compare against a slow, obviously correct version** on many tiny random inputs. This is called **random testing** (or differential testing). The first mismatch, kept small, is your failing input. Here it finds bug 2 without any insight:

```python
import random

def buggy(text):
    last_seen, left, best = {}, 0, 0
    for right, ch in enumerate(text):
        if ch in last_seen:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best

def brute(text):
    n = len(text)
    return max((j - i for i in range(n) for j in range(i + 1, n + 1)
                if len(set(text[i:j])) == j - i), default=0)

def smallest_failure(trials=5000, seed=1):
    rng, found = random.Random(seed), None
    for _ in range(trials):
        text = ''.join(rng.choice('ab') for _ in range(rng.randint(0, 6)))
        if buggy(text) != brute(text) and (found is None or len(text) < len(found)):
            found = text
    return found

print(smallest_failure())                      # abba
```

A two-letter alphabet and short strings are deliberate: bugs about repeats need repeats, and a short failure is easy to trace.

## Stuck, or running out of time

Being stuck is normal. What is judged is what you do then. Use this ladder, one step at a time, saying which step you are on.

| Symptom | Next action |
| --- | --- |
| No idea at all | work a small example by hand and write down **what you did** at each step |
| Only a slow idea | say it with its cost, then ask what work is repeated ([brute force to optimal](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md)) |
| Idea, but the code will not come | write the outline with helper names and fill the easiest one |
| A loop bound you cannot decide | write the invariant as a comment |
| A detail you forgot | say so, use a clear placeholder, ask if it is acceptable |
| Still nothing after a few minutes | ask a **specific** question: "I can find the best pair ending here if I know the smallest earlier value. Is that the right direction?" |

**Short of time.** Decide what the interviewer can still learn from you, and protect that.

- **Fifteen minutes left, no optimal idea:** implement the brute force. Working slow code shows more than an unfinished clever one.
- **Five minutes left, code unfinished:** finish the main path, mark the rest with a comment naming the case ("empty input: return []").
- **Two minutes left:** stop typing. State what works, what is missing, the complexity, and the test you would run next.

> **Never pretend**
>
> Do not say "this works" about code you have not traced, and do not hide a known failure. "This fails when all values are negative; the fix is to start `best` at the first element" is a strong sentence, even with no time to type it.

## See it

```text
array: [3, 7, 0, 0, 0, 2]
wr -> index 2
rd -> index 5
highlighted indexes: 2, 3, 4
```

The invariant of move_zeros, just before read = 5 is processed: non-zeros, then zeros (highlighted), then the unread part. wr marks write, rd marks read.

```text
array: [a, b, b, a]
L -> index 1
R -> index 3
highlighted indexes: 1, 2, 3
```

Bug 2 on "abba": left moved back to 1, so the window holds two b characters. L and R are left and right.

```text
array: [1, 3, 5]
lo -> index 2
hi -> index 2
highlighted indexes: 2
```

Bug 1: one candidate is left (lo = hi), but the condition lo < hi stops the search.

## The code

### Listing 1: A top-down solution: valid Sudoku rows, columns and boxes

```python
def is_valid_board(board):                 # 9x9 lists, '.' means empty
    groups = rows(board) + columns(board) + boxes(board)
    return all(has_no_repeat(group) for group in groups)

def rows(board):
    return [list(row) for row in board]

def columns(board):
    return [list(column) for column in zip(*board)]

def boxes(board):
    return [[board[r + dr][c + dc] for dr in range(3) for dc in range(3)]
            for r in (0, 3, 6) for c in (0, 3, 6)]

def has_no_repeat(group):
    digits = [cell for cell in group if cell != '.']
    return len(digits) == len(set(digits))

empty = [['.'] * 9 for _ in range(9)]
print(is_valid_board(empty))                   # True
empty[0][0] = empty[1][1] = '5'                # same box, different row and column
print(is_valid_board(empty))                   # False
```

- Lines 1–3: The whole plan: collect the 27 groups, check each. It can be read and approved before any helper exists.
- Lines 5–9: Rows are given. `zip(*board)` turns the columns into tuples.
- Lines 11–13: The top-left corner of a box is (r, c); the offsets walk its nine cells. This is the only index arithmetic, and it is isolated here.
- Lines 15–17: Empty cells are removed first, or the many dots would count as repeats.
- Lines 19–22: Two tests that target different things: the dot handling, and a clash that only the box rule can see.

### Listing 2: Writing from an invariant: remove duplicates from a sorted list

```python
def compact(values):                       # sorted list, changed in place
    write = 0                              # values[:write] = distinct values seen
    for value in values:
        if write == 0 or value != values[write - 1]:
            values[write] = value
            write += 1
    del values[write:]
    return write

data = [1, 1, 2, 2, 2, 3]
print(compact(data), data)                     # 3 [1, 2, 3]
```

- Line 2: The invariant, as a comment. It is true at the start: nothing seen, empty prefix.
- Lines 4–6: A value is new exactly when it differs from the last kept one, because equal values are adjacent in a sorted list. `write == 0` covers the first element.
- Lines 7–8: At the end everything has been seen, so the prefix is the answer. Writing never overtakes reading, so no unread value is destroyed.

### Listing 3: A tiny test harness you can type in two minutes

```python
def check(function, cases):
    failures = 0
    for args, expected in cases:
        actual = function(*args)
        if actual != expected:
            failures += 1
            print('FAIL', args, 'expected', expected, 'got', actual)
    return failures

def second_largest(values):                # second largest distinct value, or None
    distinct = sorted(set(values))
    return distinct[-2] if len(distinct) >= 2 else None

cases = [(([3, 1, 2],), 2), (([],), None), (([5],), None),
         (([4, 4, 4],), None), (([-1, -2],), -2)]
print(check(second_largest, cases))            # 0
```

- Lines 1–8: Each case is a pair: the arguments as a tuple, and the expected value. A failure prints all three facts that the debugging procedure needs.
- Lines 14–16: Typical, empty, one element, all equal, negative: the set from the table above.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| dry run of one loop over `n` items | `O(n)` rows | — | One row per iteration. That is why the input is kept to 3–6 elements. |
| random testing, `T` trials of size ≤ `m` | `O(T · (f(m) + g(m)))` | `O(m)` | Each trial runs both the fast and the slow version, of costs `f` and `g`. A small `m` keeps even a cubic brute force cheap. |
| substring brute force used as the oracle | `O(n³)` | `O(n)` | About n²/2 substrings, each turned into a set in up to n steps. |
| sliding-window fix (bug 2) | `O(n)` | `O(σ)` | One pass with constant expected work per character; the dict holds at most one entry per distinct character (σ of them). |

Testing time is part of the interview. A common division for a 45-minute round is a few minutes on understanding, a few on the approach, about half on code, and the rest on testing and follow-ups; real rounds differ, so ask if you are unsure.

## Worked examples

### From outline to tested code: is it a palindrome, ignoring punctuation?

Return whether a string reads the same both ways, counting only letters and digits and ignoring case.

**Step 1.** **Outline aloud.** "Keep the useful characters in lower case, then compare with the reverse." Ask: "Is O(n) extra memory acceptable?" Assume yes.

**Step 2.** **Write it:** build `cleaned` from the characters where `isalnum()` holds, lower-cased, then `return cleaned == cleaned[::-1]`.

**Step 3.** **Tests chosen by target:** "A man, a plan, a canal: Panama" (typical), "" (empty), ".," (nothing left after cleaning), "ab" (smallest false case), "0P" (a digit and a letter that are not equal).

**Step 4.** **Dry run** "ab": cleaned = [a, b], reversed = [b, a], so False. "." gives [] == [], so True. Is that what we want? **Ask**, do not assume; the usual convention is True.

```text
array: [a, b]
highlighted indexes: 0, 1
```

**Step 5.** **Follow-up:** O(1) memory. Two pointers from both ends that skip useless characters. The same tests apply unchanged, which is why you chose them by behaviour, not by implementation.

**Takeaway:** Choose tests from the specification; they survive a rewrite.

### Debugging live: product of all other elements

For each index return the product of all values except that one, without division. The first attempt returns wrong values: `left[i] = left[i-1] * values[i]` for the prefix products, starting from `left[0] = 1`. The suffix products are right.

**Step 1.** **State the failure.** For [2, 3, 4] expect [12, 8, 6]; the code gives [12, 12, 12]: `left` = [1, 3, 12] times `right` = [12, 4, 1].

**Step 2.** **Invariant.** "`left[i]` is the product of everything **before** index i", so `left` should be [1, 2, 6].

```text
array: [1, 2, 6]
highlighted indexes: 0
```

**Step 3.** **Trace.** The code computes `left[1] = left[0] * values[1]` = 3. The invariant says 2 = `values[0]`. First broken row: i = 1.

**Step 4.** **Cause.** The prefix includes the current element. **Fix:** `left[i] = left[i-1] * values[i-1]`. The suffix already follows the mirror image, `right[i] = right[i+1] * values[i+1]`.

```text
array: [2, 3, 4]
i -> index 1
highlighted indexes: 0
```

**Step 5.** **Retest** [2, 3, 4], then [0, 5] (expect [5, 0]) and [0, 0] (expect [0, 0]).

**Takeaway:** Name what each array cell means; the index in the update follows from the name.

### Recovering with twelve minutes left

You are on "longest subarray with sum at most k" with non-negative values. Your prefix-sum plus binary search idea has bugs and 12 minutes remain.

**Step 1.** **Say it.** "My current version is not correct yet. Rather than patch it, I would switch to a simpler method that works for non-negative values: a sliding window."

**Step 2.** **Outline:** grow `right`; while the sum exceeds k, shrink from `left`; record the length. Six lines.

**Step 3.** **Test** [2, 1, 3], k = 3: the window goes [2], [2, 1], then [3] after removing 2 and 1. Best length 2.

```text
array: [2, 1, 3]
L -> index 0
R -> index 1
highlighted indexes: 0, 1
```

**Step 4.** **Say the limit:** "With negative values the window argument fails, because removing an element may raise the sum. Then I would return to prefix sums."

**Takeaway:** Switching to a simpler correct method is progress, if you say why it is correct and where it stops being correct.

## Mistakes and edge cases

### Changing operators until the test passes

A fix without a cause often moves the failure elsewhere. In bug 1, changing only `hi = mid - 1` to `hi = mid` with `while lo < hi` looks plausible and still misses `[5]`.

### "I read my code, so I tested it"

Reading confirms what you intended. A dry run computes what the lines do. Only the table with values counts.

### Code after the loop

Any loop that emits something when a group ends must handle the final group. Use a test whose answer is in the last position.

### Silent typing for ten minutes

The interviewer cannot credit a plan they never heard. Say the outline before writing, and a sentence at each new block ([explaining your reasoning](https://sanoy24.github.io/dsa-academy-site/communicating/index.md)).

### Optimising names or style before it works

Get a correct version first. Rename and tidy while you dry run, when you are reading each line anyway.

## Summary

- **Top-down:** write the main function first, naming helpers you fill in later.
- **Names** say what a value is, so wrong lines look wrong.
- **Invariant first:** it fixes the start values, the loop condition, the updates and the answer.
- **Dry run** as a table of values computed from the code, not from intention.
- **Six tests:** typical, empty, one element, all equal, answer at the edge, extreme values.
- **Debug:** state the failure, shrink, find the first broken invariant, explain, fix, retest.
- **Stuck:** hand-run an example, outline with helpers, ask a specific question. **Out of time:** say what works and what does not.

### Templates

#### Test table and random comparison

```python
import random

def check(function, cases):
    return [(args, want, function(*args))
            for args, want in cases if function(*args) != want]

def compare(fast, slow, make_input, trials=2000, seed=1):
    rng = random.Random(seed)
    for _ in range(trials):
        data = make_input(rng)
        if fast(list(data)) != slow(list(data)):
            return data                    # first failing input
    return None
```

#### Read/write loop from its invariant

```python
def keep(values, wanted):
    write = 0                              # values[:write] = kept so far
    for value in values:
        if wanted(value):
            values[write] = value
            write += 1
    del values[write:]
    return values
```

## Practice problems

### Summarize sorted numbers as ranges

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/interview-code/#pr-interview-code-summary-ranges

Given a sorted list of **distinct** integers, return the smallest list of ranges covering exactly these numbers. A range of one number is `"a"`; a longer run is `"a->b"`.

#### Examples

```text
nums = [0, 1, 2, 4, 5, 7]
=> ['0->2', '4->5', '7']
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- Values are distinct and ascending, possibly negative.

#### Hints

1. When does a range end?
2. At the last element, or when the next number is not one larger.
3. Remember where the current range started and close it inside the loop for every case, including the last.

#### Brute force

For every number without a predecessor, walk forward by searching the list.

```python
def summary_ranges(nums):
    result = []
    for start in nums:
        if start - 1 not in nums:          # linear search in a list
            end = start
            while end + 1 in nums:
                end += 1
            result.append(str(start) if start == end else f'{start}->{end}')
    return result
```

Time: `O(n²)`: each membership test scans the list. Space: `O(1)` beyond the output.

#### Optimized solution

One pass; `start` marks the first index of the current run, which is closed when the next value is not consecutive.

```python
def summary_ranges(nums):
    result, start = [], 0
    for i in range(len(nums)):
        if i + 1 == len(nums) or nums[i + 1] != nums[i] + 1:
            first, last = nums[start], nums[i]
            result.append(str(first) if first == last else f'{first}->{last}')
            start = i + 1
    return result
```

Time: `O(n)`. Space: `O(1)` beyond the output.

#### Why it works

**Invariant:** before processing index `i`, `nums[start … i]` is consecutive and all earlier numbers are already in `result` as maximal ranges. The run is closed exactly when it cannot be extended, so each range is maximal. The condition `i + 1 == len(nums)` closes the final run inside the loop (bug 3 cannot occur), and short-circuit evaluation protects the index.

### Roman numeral to integer

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/interview-code/#pr-interview-code-roman-to-integer

Convert a valid Roman numeral to an integer. Symbols I, V, X, L, C, D, M are 1, 5, 10, 50, 100, 500, 1000. A smaller symbol before a larger one is subtracted (`IV` = 4, `XC` = 90).

#### Examples

```text
s = 'MCMXCIV'
=> 1994
```

#### Constraints

- `1 ≤ len(s) ≤ 15`
- The numeral is valid, value in 1 … 3999.

#### Hints

1. Add the values left to right. When does that give the wrong total?
2. A symbol is subtracted exactly when the **next** symbol is larger.
3. Guard the last symbol, which has no next one.

#### Brute force

Generate the numeral of every number from 1 to 3999 and find the match.

```python
def to_roman(n):
    pairs = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'),
             (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'),
             (5, 'V'), (4, 'IV'), (1, 'I')]
    out = []
    for value, symbol in pairs:
        while n >= value:
            out.append(symbol)
            n -= value
    return ''.join(out)

def roman_to_int(s):
    return next(n for n in range(1, 4000) if to_roman(n) == s)
```

Time: `O(1)` for bounded input but up to 3999 conversions. Space: `O(1)`.

#### Optimized solution

One pass, subtracting a symbol that is smaller than its successor.

```python
VALUE = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}

def roman_to_int(s):
    total = 0
    for i, symbol in enumerate(s):
        value = VALUE[symbol]
        if i + 1 < len(s) and value < VALUE[s[i + 1]]:
            total -= value
        else:
            total += value
    return total
```

Time: `O(len(s))`. Space: `O(1)`: the table has seven entries.

#### Why it works

In a valid numeral the symbols are non-increasing in value except for the six subtractive pairs, and in each of those the smaller symbol stands directly before the larger one. So "smaller than the next" identifies exactly the symbols that subtract.

### String to 32-bit integer

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/interview-code/#pr-interview-code-atoi

Parse an integer from the start of a string: skip leading spaces, read an optional `+` or `-`, then read digits until the first non-digit. With no digits, return 0. Clamp the result to the range −2³¹ … 2³¹ − 1.

#### Examples

```text
s = '   -42abc'
=> -42
```

#### Constraints

- `0 ≤ len(s) ≤ 200`
- Any printable ASCII characters.

#### Hints

1. List the stages in order; each consumes some characters.
2. Keep one index `i` that only moves forward.
3. Treat "no digits" as the natural result of an empty loop: value stays 0.

#### Brute force

Try every prefix (after the spaces) and keep the longest one that has the right shape.

```python
def my_atoi(s):
    text = s.lstrip(' ')
    best = 0
    for end in range(1, len(text) + 1):
        prefix = text[:end]
        body = prefix[1:] if prefix[0] in '+-' else prefix
        if body and all(c in '0123456789' for c in body):
            best = int(prefix)
    return max(-2**31, min(best, 2**31 - 1))
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

One index moving forward through three stages: spaces, sign, digits.

```python
def my_atoi(s):
    i, n, sign, value = 0, len(s), 1, 0
    while i < n and s[i] == ' ':
        i += 1
    if i < n and s[i] in '+-':
        sign = -1 if s[i] == '-' else 1
        i += 1
    while i < n and s[i] in '0123456789':
        value = value * 10 + int(s[i])
        i += 1
    return max(-2**31, min(sign * value, 2**31 - 1))
```

Time: `O(n)`. Space: `O(1)` apart from the integer.

#### Why it works

Each stage starts where the previous one stopped and every index test comes before the character test, so no read is out of range. Digits are tested with an explicit list rather than `isdigit()`, which also accepts characters such as superscript digits that `int` rejects. Python integers do not overflow, so clamping once at the end is correct; in a fixed-width language the check must happen **before** each multiplication ([edge cases](https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/index.md)).

### Justify text into lines

- Level: hard
- Patterns: Two pointers, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/interview-code/#pr-interview-code-text-justification

Given words and a line width `width`, pack as many words as fit on each line (greedily), and pad each line to exactly `width` characters. Spread spaces between words as evenly as possible, giving the extra ones to the **left** gaps. A line with one word, and the **last** line, are left-aligned.

#### Examples

```text
words = ['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], width = 16
=> ['This    is    an', 'example  of text', 'justification.  ']
```

#### Constraints

- `1 ≤ len(words) ≤ 300`
- `1 ≤ len(word) ≤ width ≤ 100`

#### Hints

1. Separate two decisions: which words go on a line, and how a line is padded.
2. Words fit if their total length plus one space per gap is at most `width`.
3. For `gaps` gaps and `spaces` spaces, `divmod(spaces, gaps)` gives the base size and how many left gaps get one more.

#### Brute force

Pad by repeatedly adding one space to the next gap, cycling from the left.

```python
def justify(words, width):
    lines, line = [], []
    for word in words:
        if line and len(' '.join(line + [word])) > width:
            lines.append(line)
            line = []
        line.append(word)
    result = []
    for full in lines:
        parts = list(full)
        gap = 0
        while len(full) > 1 and len(' '.join(parts)) < width:
            parts[gap] += ' '
            gap = (gap + 1) % (len(full) - 1)
        result.append(' '.join(parts).ljust(width))
    result.append(' '.join(line).ljust(width))      # the unfinished last line
    return result
```

Time: `O(n · width²)` in the worst case: every added space rebuilds the line. Space: `O(total length)`.

#### Optimized solution

A main function that splits the words into lines, and one helper that pads a line.

```python
def justify(words, width):
    lines, line, letters = [], [], 0
    for word in words:
        if letters + len(word) + len(line) > width:    # len(line) = gaps needed
            lines.append(pad(line, letters, width))
            line, letters = [], 0
        line.append(word)
        letters += len(word)
    lines.append(' '.join(line).ljust(width))          # last line: left-aligned
    return lines

def pad(line, letters, width):
    if len(line) == 1:
        return line[0].ljust(width)
    base, extra = divmod(width - letters, len(line) - 1)
    pieces = []
    for i, word in enumerate(line[:-1]):
        pieces.append(word + ' ' * (base + (i < extra)))
    return ''.join(pieces) + line[-1]
```

Time: `O(total characters output)`. Space: `O(total characters output)`.

#### Why it works

`line` with `letters` letters can take `word` if letters + the word + one space per existing word fits, which is the test with `len(line)` gaps. The first word always fits since no word exceeds `width`, so `pad` never receives an empty line. In `pad`, the gap sizes are `base + 1` for the first `extra` gaps and `base` for the rest, so they add to exactly `width − letters` and differ by at most one, larger on the left.

### Spreadsheet column title

- Level: interview
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/interview-code/#pr-interview-code-column-title

Column 1 is `A`, column 26 is `Z`, column 27 is `AA`, column 28 is `AB`, and so on. Return the title of column `number`. Explain what differs from ordinary base 26.

#### Examples

```text
number = 701
=> 'ZY'
```

#### Constraints

- `1 ≤ number ≤ 2³¹ − 1`

#### Hints

1. Ordinary base 26 has digits 0 … 25. Which digits does this system have?
2. The digits are 1 … 26: there is no zero.
3. Subtract 1 before each `divmod` so that 1 … 26 map to 0 … 25.

#### Brute force

Count upwards from A, incrementing the title like an odometer.

```python
def column_title(number):
    title = ['A']
    for _ in range(number - 1):
        i = len(title) - 1
        while i >= 0 and title[i] == 'Z':
            title[i] = 'A'
            i -= 1
        if i < 0:
            title.insert(0, 'A')
        else:
            title[i] = chr(ord(title[i]) + 1)
    return ''.join(title)
```

Time: `O(number)`, amortized `O(1)` per increment. Space: `O(log number)`.

#### Optimized solution

Peel digits from the right, shifting by one each time.

```python
def column_title(number):
    letters = []
    while number > 0:
        number, digit = divmod(number - 1, 26)
        letters.append(chr(ord('A') + digit))
    return ''.join(reversed(letters))
```

Time: `O(log₂₆ number)`. Space: `O(log₂₆ number)`.

#### Why it works

The number with digits d_k … d_0, each in 1 … 26, is Σ dᵢ · 26ⁱ. So the last digit satisfies (number − 1) mod 26 = d_0 − 1, and (number − 1) // 26 is the number formed by the remaining digits. That is what one `divmod` returns; induction on the number of digits gives the rest. Without the `− 1`, column 26 gives remainder 0, which has no letter: that is the bug an interviewer expects to see found by the test 26.

Next chapter: [Edge Cases and Common Traps](https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/index.md)
