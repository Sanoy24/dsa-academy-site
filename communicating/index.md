---
title: "Explaining Your Reasoning and Complexity"
description: "What to say while you code: explaining decisions, stating complexity, comparing trade-offs, using hints, and behavioral rounds. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/communicating/
chapter: 99
part: "Interview Mastery"
label: Essential
prerequisites: ["brute-force-to-optimal"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Explaining Your Reasoning and Complexity

Thinking aloud, stating trade-offs and the behavioral round.

Chapter 99 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Narrate your thinking with short sentences that carry **decisions and reasons**, not a transcript of keystrokes.
- State time and space complexity **with the justification**, saying what each variable means and which case you mean.
- Compare two approaches by their trade-offs and recommend one for the stated constraints.
- Use a hint well, and disagree with an interviewer politely and with evidence.
- Say "I do not know" in a way that moves the conversation forward.
- Tell a behavioral story with a clear situation, your own actions, and a result.

**Builds on:**

- [From Brute Force to Optimal](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md): You need to produce a correct first solution, find its bottleneck and name what removes it; this chapter is about saying that aloud.

## Introduction

Imagine two mechanics who both fix your car. One disappears under it for an hour and returns with keys. The other says: "The noise comes on only when you brake, so I am checking the pads first; if they are fine, the next suspect is the disc." Both may be right. Only the second lets you follow, correct them ("it also happens when I turn") and trust the result.

An interviewer cannot see your reasoning. What you say is the only evidence of it, and also the channel through which they can help you. Saying too little hides your skill; saying everything buries it.

**Predict:** Which is the stronger way to report a cost? (a) "It is O of n." (b) "Time is O(n), because each index enters and leaves the window once; space is O(k) for the counts, where k is the number of distinct characters."

**Answer:** b. **(b)**. It names the variables, justifies each bound and includes space. It also invites a precise follow-up instead of "why?".

## Thinking aloud: say decisions, not keystrokes

Three kinds of sentences are worth saying: **what I am about to do**, **why**, and **what I just learned**. A fourth, "give me a moment", is fine: announced silence is very different from unexplained silence.

| Phase | A script you can adapt | Avoid |
| --- | --- | --- |
| restate | "So I get a list of intervals and need the fewest rooms. Touching meetings can share a room?" | starting to code immediately |
| example | "Let me try [[0,30],[5,10],[15,20]]: two rooms." | an example with only one case |
| first idea | "Simplest: for each start, count overlapping meetings. That is O(n²). It is correct, so it is my fallback." | hiding it because it is slow |
| improvement | "The repeated work is recounting overlaps. If I sort the start and end times, I can sweep once." | "I think I remember this one" |
| before coding | "Plan: sort both, walk with two indices, track the current count. Shall I write it?" | writing without agreement |
| while coding | "This branch is a meeting ending, so the count drops." | reading the syntax aloud |
| testing | "I will run the example, then a case where one ends exactly when another starts." | "looks right to me" |

> **The rhythm**
>
> A sentence or two, then work. After a block of code, one sentence about what it does. If you have been silent for half a minute, say where you are: "I am checking the boundary when the two times are equal."

**Invite correction.** End a plan with a real question ("does that sound reasonable?") and wait. An interviewer who sees a flaw will usually say so here, which is far cheaper than after twenty lines.

## Stating complexity with its justification

A complexity claim has four parts: **what the variables are**, **the bound**, **why**, and **which case** (worst, expected or amortized). Space has the same parts, and includes the recursion stack and the output if it matters.

| Say this | Not this |
| --- | --- |
| "n is the length of the list. Sorting is O(n log n) and dominates the single O(n) pass." | "It is n log n." |
| "Expected O(n): each element does one dict lookup and one insert, which are O(1) on average." | "Hash maps are O(1)." |
| "O(n) amortized: each index is pushed and popped at most once, although one step can pop many." | "The nested loop makes it O(n²)." |
| "O(h) space for the recursion, h the height; O(n) in the worst case of a chain." | "Constant space, I only use a few variables." |
| "O(rows × cols): every cell is queued once and looked at from at most four neighbours." | "BFS is linear." |

- **Nested loops are not automatically quadratic:** argue about how often the inner body runs **in total** ([amortized analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)).
- **A loop around a costly call multiplies:** `x in list` or slicing inside a loop adds a factor of n.
- **Two inputs need two letters:** O(n + m), not O(n).
- **Strings:** comparing or hashing a string of length L costs O(L), so a set of n words costs O(n · L) to build.

### The check

Ask yourself: "If the input doubles, what happens to the work?" O(n) doubles, O(n log n) slightly more than doubles, O(n²) quadruples. If your stated bound disagrees with your code’s behaviour on this test, find out why before saying it.

## Comparing trade-offs and recommending

A **trade-off** is a gain in one quality paid for with another: time against memory, speed against simplicity, preprocessing against query speed. Present two options, say what each costs, and **recommend one for this problem’s constraints**. A list with no recommendation is not an answer.

Sentence frame: "**A** costs X and needs Y; **B** costs less X but more Z. Given that n is up to N and we do this many queries, I would take …, unless ….

| Question: find the k largest of n numbers | Time | Extra space | Choose when |
| --- | --- | --- | --- |
| sort and slice | O(n log n) | O(n) for the copy | n is small; simplest to read |
| min-heap of size k | O(n log k) | O(k) | k much smaller than n, or a stream |
| quickselect | expected O(n), worst O(n²) | O(n) as usually written | all data in memory, one query |

Note the difference between the theory and what runs: the built-in sort is implemented in C, so for moderate n it can beat a Python-level algorithm with a better bound. Say "asymptotically better" when that is what you mean.

> **A complete recommendation**
>
> "I would use the heap: the data arrives as a stream, so sorting would need all of it, and k is 10 while n is up to 10⁷. If we could not afford even k items, or k were close to n, I would think again."

## Hints, and disagreeing well

A hint is information, not a verdict. It costs less to use it well than to ignore it.

- **Repeat it in your own words:** "You are suggesting I keep the last position of each character."
- **Say what it unlocks:** "Then the left edge can jump instead of stepping."
- **Check it on your example** before building on it.
- **Say thanks once** and continue. Do not apologise repeatedly.
- If you do not follow it: "I see the word *monotonic*, but not yet which values must stay ordered. Could you say which?"

### Disagreeing

Interviewers are sometimes wrong, sometimes testing you, and often right in a way you have not seen. All three call for the same behaviour: **test the claim on a concrete input.**

| Situation | Reply |
| --- | --- |
| "I think this fails on duplicates." | "Let me check [2, 2] … it returns [0, 1], which I believe is right. Do you have a different expected output in mind?" |
| They are right | "You are right: on [2, 2] it uses the same index twice. The fix is to look up before inserting." |
| "Use a heap here." You think sorting is better | "A heap works in O(n log k). Since we get all n at once and need them ordered anyway, sorting at O(n log n) is shorter. If the data were streamed I would use the heap. Which would you like?" |

State your reason once, clearly, with the example. If they still prefer their way and it is correct, take it: the interview is partly about working with others.

## Saying "I do not know" well

A bluff can be tested with one question, and a failed bluff damages everything you said before it. A useful "I do not know" has three parts: **what I do know**, **the boundary**, and **how I would find out**.

| Weak | Useful |
| --- | --- |
| "I don’t know how dicts work." | "I know lookups are O(1) on average because keys are hashed to slots. I am not sure how CPython resolves collisions; I believe by probing other slots. I would check the documentation or source." |
| "No idea." | "I have not used a skip list. From the name and your description, it layers linked lists to skip ahead; is that the idea you mean?" |
| "It is probably O(log n)." (guessing) | "I am not certain of that bound. Let me derive it: each step halves the range, so at most about log₂ n steps." |

Flag guesses as guesses: "my guess, which I have not verified, is …". It is honest, and it shows you know the difference.

## The behavioral round

A **behavioral** question asks about something you actually did: "Tell me about a time you disagreed with a teammate." The assumption is that past behaviour is better evidence than a description of what you would do. Formats and weight differ between companies, so ask the recruiter what to expect.

A common structure for the answer is **STAR**: **S**ituation (where and when, in two sentences), **T**ask (what you in particular had to achieve), **A**ction (what **you** did, step by step, with the reasons; this is most of the answer), **R**esult (what happened, and how you know). Add what you learned or would do differently.

### A weak answer and a strong one

Both are invented examples to show the shape. Use your own, true stories.

> **Weak: "Tell me about a bug you found"**
>
> "We had a lot of problems with our system once. It was really stressful, but the team worked together and we debugged everything, and in the end it was fine. I am very good at debugging."
>
> Nothing to check: no situation, no own action ("we" throughout), no method, a vague result, and a self-judgment in place of evidence.

> **Strong: the same question**
>
> **Situation:** "In a course project, our booking service sometimes charged a user twice. It appeared about once in a few hundred test bookings, and we were due to demonstrate it that week."
>
> **Task:** "I owned the payment step, so finding it was my job."
>
> **Action:** "I wrote down the two log entries of a double charge and saw both came from the same request ID, about two seconds apart, which matched our client’s retry timeout. So my hypothesis was a retry while the first request was still running, not two clicks. I reproduced it by adding a delay to the handler. Then I made the handler record the request ID before charging and reject a repeated ID, and I added a test that sends the request twice at once."
>
> **Result:** "The test failed before the change and passed after it, and we saw no double charge in the demo runs. I learned that a retry is a normal event, so writes need to be safe to repeat; I now ask that in design reviews."

| What makes it strong | Where it shows |
| --- | --- |
| a specific situation with a consequence | double charges, a deadline |
| your own role | "I owned the payment step" |
| reasoning, not only activity | same request ID and timeout → hypothesis |
| evidence for the result | the test failed before and passed after |
| honest size | a course project, no inflated impact |

### Prepare a small story bank

Write down five or six real episodes, each in bullet points, then map each to the themes questions often probe: disagreement, a mistake you made, a tight deadline, learning something new, helping someone, a decision with incomplete information. One story can serve several themes. Practise telling each in about two minutes, then stop and let them ask.

- Say "I" for what you did and "we" for what the team did; do not take credit for others’ work.
- A failure story must end with what changed in your behaviour. "My weakness is that I work too hard" convinces nobody.
- Keep confidential details of real employers out: describe the problem in general terms.

## See it

```text
read -> try -> plan -> code -> test -> None
```

The spoken phases of a coding round. Say one sentence at each arrow: what is next and why.

```text
S -> T -> A -> R -> None
```

A behavioral answer: Situation, Task, Action, Result. Most of the time belongs to Action.

```text
array: [0, 30, 5, 10, 15, 20]
s1 -> index 0
e1 -> index 1
highlighted indexes: 2, 3
```

An example small enough to say aloud: meetings [0,30], [5,10] and [15,20] need two rooms.

## The code

### Listing 1: A solution written with the narration as comments

```python
def min_rooms(meetings):              # "I get (start, end) pairs, end exclusive."
    starts = sorted(s for s, _ in meetings)     # "Sorting costs n log n ..."
    ends = sorted(e for _, e in meetings)
    rooms = best = 0
    j = 0                                       # "j: next meeting to end."
    for start in starts:                        # "... and then I sweep once."
        while j < len(ends) and ends[j] <= start:
            rooms -= 1                          # "a room is freed first,"
            j += 1
        rooms += 1                              # "then this meeting takes one."
        best = max(best, rooms)
    return best                                 # "Space is n for the two lists."

print(min_rooms([(0, 30), (5, 10), (15, 20)]))  # 2
print(min_rooms([(1, 5), (5, 9)]))              # 1
print(min_rooms([]))                            # 0
```

- Lines 1–3: State the convention first: every meeting has start < end, and with an exclusive end, a meeting ending at 5 frees its room for one starting at 5.
- Lines 6–9: Freeing before occupying is what implements that convention. `j` only moves forward, so all the inner steps together are at most n.
- Line 12: Time O(n log n) for the sorts plus O(n) for the sweep; space O(n). Say both and why.

### Listing 2: Check a complexity claim by counting work

```python
def inner_steps(values):
    """Count how often the inner while body runs in a monotonic stack."""
    stack, pops = [], 0
    for i, v in enumerate(values):
        while stack and values[stack[-1]] < v:
            stack.pop()
            pops += 1
        stack.append(i)
    return pops

def falling_then_big(n):                 # nothing pops until the last item
    return list(range(n, 0, -1)) + [10**9]

print(inner_steps(falling_then_big(10)), inner_steps(list(range(10))))       # 10 9
print(inner_steps(falling_then_big(1000)), inner_steps(list(range(1000))))   # 1000 999
```

- Lines 3–9: A loop inside a loop, with a counter on the inner body.
- Lines 11–15: One input makes a single step pop n items; another makes each step pop one. Each total stays at most the number of pushes, so the nested loop is linear overall.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| sweep in `min_rooms` | `O(n log n)` | `O(n)` | Two sorts dominate; the sweep moves each of two indices forward n times at most. |
| monotonic stack scan | `O(n)` | `O(n)` | Each index is pushed once and popped at most once, so the inner loop runs at most n times in total. |
| heap of size k over n items | `O(n log k)` | `O(k)` | n pushes or replacements on a heap of at most k items. |

State which case you mean. "O(1) lookup" for a hash table is expected; "O(1) append" for a list is amortized; "O(n²) quicksort" is the worst case while the expected time is O(n log n).

## Worked examples

### A full narration of an easy problem

"Return the index of the first character that appears exactly once in a string, or −1."

**Step 1.** **You:** "Only lower-case letters, or any characters? Can the string be empty? I assume any characters and −1 for none." **Interviewer:** "Fine."

**Step 2.** **You:** "For 'aabc' the answer is 2. The direct way checks each character against all others, O(n²). The repeated work is counting, so I will count once."

```text
array: [a, a, b, c]
highlighted indexes: 2
```

**Step 3.** **You:** "One pass to count into a dict, a second pass to find the first count of 1. Shall I write it?"

**Step 4.** **You, after writing:** "Testing '' gives −1, 'aa' gives −1, 'z' gives 0. Time O(n), expected, since dict operations are O(1) on average; space O(k) for k distinct characters, at most n."

**Takeaway:** Question, example, slow idea, improvement, plan, test, cost: the same order every time.

### Being told you are wrong, and checking

You wrote the window solution for "longest substring without repeats". The interviewer says: "I think your left edge can move backwards."

**Step 1.** **Do not defend yet.** "Good point to check. When would that happen? A repeat whose previous position is left of the window."

```text
array: [a, b, b, a]
L -> index 2
highlighted indexes: 3
```

**Step 2.** **Test it:** on "abba", at the last a, `last[a] + 1` = 1 is smaller than left = 2.

**Step 3.** **Concede precisely:** "Yes, you are right: left drops to 1 and the window contains two b characters. I need `left = max(left, last[ch] + 1)`."

**Step 4.** **Close the loop:** "With that change, abba gives 2, and the earlier test abcabcbb still gives 3."

**Takeaway:** Turn a claim into an input; then the answer is not a matter of opinion.

### Recommending between two designs

"Many queries: is value x in this list of 10⁶ sorted numbers, and how many are below it?"

**Step 1.** **Options:** a set answers membership in expected O(1) but cannot count smaller values. Binary search on the sorted list answers both in O(log n) with no extra memory.

**Step 2.** **Recommendation:** "Binary search, because we need the rank and the data is already sorted; a set would add memory and solve only half."

**Step 3.** **State the condition:** "If there were only membership queries on unsorted data, I would take the set."

**Step 4.** **Follow-up, "what if numbers are inserted often?":** "Then a sorted list costs O(n) per insert; I would look at a balanced tree or a Fenwick tree over compressed values."

**Takeaway:** Recommendation, reason from the constraints, and the condition that would change it.

## Mistakes and edge cases

### Narrating syntax

"Now I type a for loop, i in range n" says nothing. Say what the loop is for.

### Memorised-pattern announcements

"This is a classic sliding window" skips the reason. Say why: "all values are positive, so growing the window only raises the sum".

### Complexity without variables

"Linear" of what? With two inputs or a grid it is ambiguous.

### "Silence looks like concentration"

It may, but the interviewer cannot tell it from being lost, and cannot help. Announce it: "I want a minute to think about the invariant."

### A story about the team only

If every verb is "we", the listener learns nothing about you. Name your own actions.

## Summary

- Say **what you will do, why, and what you learned**; announce silences.
- Order: restate, example, simple idea with cost, improvement, plan, code, test, cost.
- Complexity = variables + bound + reason + case, for time **and** space.
- A trade-off answer ends with a recommendation and the condition that would change it.
- Hints: restate, apply, check. Disagreements: run a concrete input.
- "I do not know": what I know, where it ends, how I would find out.
- Behavioral: STAR, mostly your actions, with evidence for the result.

### Templates

#### A speaking checklist

```text
1. "I get ... and must return ..."     (restate, ask about edges)
2. "For example ..."                    (one normal, one odd case)
3. "Simplest: ... costs O(...) because ..."
4. "The repeated work is ..., so ..."
5. "My plan is ... Shall I code it?"
6. "Testing with ... gives ..."
7. "Time O(...) because ..., space O(...) because ..."
```

## Practice problems

### Add two binary strings

- Level: beginner
- Patterns: Two pointers, Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/communicating/#pr-communicating-add-binary

Return the sum of two binary strings as a binary string. **Say aloud:** what you would answer if the interviewer forbids converting to integers, and why the question exists even though Python integers are unbounded.

#### Examples

```text
a = '1010', b = '1011'
=> '10101'
```

#### Constraints

- `1 ≤ len(a), len(b) ≤ 10⁴`
- Only 0 and 1, no leading zeros except "0".

#### Hints

1. This is the addition you learned at school, in base 2.
2. Walk both strings from the right with a carry.
3. Keep going while either string has digits **or** the carry is 1.

#### Brute force

Let the language do it: convert, add, format. Short and fine in Python; in a fixed-width language it overflows.

```python
def add_binary(a, b):
    return bin(int(a, 2) + int(b, 2))[2:]
```

Time: `O(n)` for conversion of base-2 strings and addition. Space: `O(n)`.

#### Optimized solution

Add digit by digit with a carry; works with any width.

```python
def add_binary(a, b):
    i, j, carry, out = len(a) - 1, len(b) - 1, 0, []
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:
            total += int(a[i])
            i -= 1
        if j >= 0:
            total += int(b[j])
            j -= 1
        carry, digit = divmod(total, 2)
        out.append(str(digit))
    return ''.join(reversed(out))
```

Time: `O(max(len(a), len(b)))`. Space: `O(max(len(a), len(b)))` for the output.

#### Why it works

After processing k columns, `out` holds the k low bits of the sum and `carry` is the amount still owed to column k. Each column adds at most 1 + 1 + 1 = 3, so the carry stays 0 or 1. The loop condition includes the carry, so a final carry becomes a leading 1. Saying why the loop condition has three parts is worth more than the code.

### K-th missing positive number

- Level: easy
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/communicating/#pr-communicating-kth-missing

Given a strictly increasing list of positive integers and `k ≥ 1`, return the k-th positive integer that is **not** in the list. **Say aloud:** the O(n) solution first, then why binary search applies.

#### Examples

```text
values = [2, 3, 4, 7, 11], k = 5
=> 9
```

#### Constraints

- `1 ≤ n ≤ 10³`
- `1 ≤ values[i] ≤ 10³`
- `1 ≤ k ≤ 10³`

#### Hints

1. How many positive integers are missing before `values[i]`?
2. It is `values[i] - (i + 1)`, and it never decreases as i grows.
3. Find the first index where that count reaches k; the answer is that index plus k.

#### Brute force

Walk the integers, counting those absent from a set.

```python
def kth_missing(values, k):
    present, n = set(values), 0
    while k:
        n += 1
        if n not in present:
            k -= 1
    return n
```

Time: `O(n + k + max value)`. Space: `O(n)`.

#### Optimized solution

Binary search for the first index with at least k numbers missing before it.

```python
def kth_missing(values, k):
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] - (mid + 1) < k:
            lo = mid + 1
        else:
            hi = mid
    return lo + k
```

Time: `O(log n)`. Space: `O(1)`.

#### Why it works

Among 1 … values[i] there are values[i] numbers, i + 1 of them present, so values[i] − (i + 1) are missing. This is non-decreasing because the list is strictly increasing. Let `lo` be the first index with at least k missing. Then exactly `lo` list values lie before the answer, which makes it k + lo: counting 1 … k + lo gives k absent numbers. If the list is exhausted, lo = n and the same formula holds.

### Compare version numbers

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/communicating/#pr-communicating-compare-versions

Versions are dot-separated numbers such as `"1.01.3"`. Compare two of them: return −1, 0 or 1. Missing parts count as 0 and leading zeros do not matter. **Say aloud:** the trade-off between splitting the strings and scanning them with two indices.

#### Examples

```text
a = '1.01', b = '1.001'
=> 0
```

#### Constraints

- `1 ≤ len(a), len(b) ≤ 500`
- Digits and dots; each part is non-empty.

#### Hints

1. Split at dots and compare part by part.
2. Pad the shorter list with zeros.
3. To use constant space, read one number from each string at a time.

#### Brute force

Split, convert, pad, compare lists. Clear, with O(n) extra memory.

```python
def compare(a, b):
    x = [int(part) for part in a.split('.')]
    y = [int(part) for part in b.split('.')]
    length = max(len(x), len(y))
    x += [0] * (length - len(x))
    y += [0] * (length - len(y))
    return (x > y) - (x < y)
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Optimized solution

Two indices; parse one number from each string and stop at the first difference.

```python
def compare(a, b):
    i = j = 0
    while i < len(a) or j < len(b):
        x = y = 0
        while i < len(a) and a[i] != '.':
            x = x * 10 + int(a[i])
            i += 1
        while j < len(b) and b[j] != '.':
            y = y * 10 + int(b[j])
            j += 1
        if x != y:
            return 1 if x > y else -1
        i += 1
        j += 1
    return 0
```

Time: `O(n + m)`. Space: `O(1)` extra (ignoring the size of a very long number).

#### Why it works

Each round compares the next part of both versions; an exhausted string yields 0, which implements the padding. All earlier parts were equal, so the first difference decides. Recommendation to say: split unless memory matters, because it is shorter and easier to check; the scan stops early and uses no extra memory.

### Three non-overlapping windows with the largest sum

- Level: hard
- Patterns: Prefix sums, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/communicating/#pr-communicating-three-windows

Given positive integers and `k`, choose three non-overlapping blocks of length `k` with the largest total sum. Return their start indices; among ties return the lexicographically smallest. **Say aloud:** fix the middle block, then what you need on each side.

#### Examples

```text
values = [1, 2, 1, 2, 6, 7, 5, 1], k = 2
=> [0, 3, 5]
```

#### Constraints

- `1 ≤ k`
- `3k ≤ n ≤ 2·10⁴`
- `1 ≤ values[i] ≤ 10⁶`

#### Hints

1. Compute the sum of every window first.
2. If the middle window starts at j, the left one starts at most at j − k and the right one at least at j + k.
3. Precompute the best left start for each prefix and the best right start for each suffix; keep ties on the smallest index.

#### Brute force

Try every triple of starts.

```python
def three_windows(values, k):
    sums = [sum(values[i:i + k]) for i in range(len(values) - k + 1)]
    m = len(sums)
    best, answer = -1, None
    for a in range(m):
        for b in range(a + k, m):
            for c in range(b + k, m):
                total = sums[a] + sums[b] + sums[c]
                if total > best:
                    best, answer = total, [a, b, c]
    return answer
```

Time: `O(n³ + nk)`. Space: `O(n)`.

#### Optimized solution

For each middle start, combine the best window to its left and to its right.

```python
def three_windows(values, k):
    sums = [sum(values[:k])]
    for i in range(k, len(values)):
        sums.append(sums[-1] + values[i] - values[i - k])
    m = len(sums)
    left, best = [], 0
    for i in range(m):
        if sums[i] > sums[best]:          # strict: keep the earliest
            best = i
        left.append(best)
    right, best = [0] * m, m - 1
    for i in range(m - 1, -1, -1):
        if sums[i] >= sums[best]:         # not strict: prefer the earlier
            best = i
        right[i] = best
    total, answer = -1, None
    for j in range(k, m - k):
        a, c = left[j - k], right[j + k]
        value = sums[a] + sums[j] + sums[c]
        if value > total:
            total, answer = value, [a, j, c]
    return answer
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

For a fixed middle start j the two sides are independent: the best left block is the best among starts 0 … j − k, and the best right one among j + k … end. So scanning all j covers every valid triple. Ties: `left` keeps the earliest index, `right` moves to an earlier index when equal (it scans right to left), and `>` keeps the smallest j; for a fixed j this gives the smallest a and c, so the triple is lexicographically smallest.

### Hit counter for the last five minutes

- Level: interview
- Patterns: Data-structure design, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/communicating/#pr-communicating-hit-counter

Design `hit(t)` and `get_hits(t)`, where `t` is a time in seconds and calls arrive in non-decreasing order of `t`. `get_hits(t)` counts hits with times in (t − 300, t]. **Say aloud:** what changes if there are a million hits per second, and what changes if timestamps can arrive out of order.

#### Examples

```text
ops = [("hit", 1), ("hit", 2), ("hit", 3), ("get_hits", 4), ("hit", 300), ("get_hits", 300), ("get_hits", 301)]
=> [None, None, None, 3, None, 4, 3]
```

#### Constraints

- `t ≥ 1`
- Up to `10⁵` calls.

#### Hints

1. Which old hits can never matter again?
2. Keep a queue of hits and drop those at or before t − 300.
3. Merge hits with the same second into one entry with a count.

#### Brute force

Keep every hit and count those in range.

```python
class HitCounter:
    def __init__(self):
        self.times = []

    def hit(self, t):
        self.times.append(t)

    def get_hits(self, t):
        return sum(1 for x in self.times if t - 300 < x <= t)

def run(ops):
    counter = HitCounter()
    return [getattr(counter, name)(*args) for name, *args in ops]
```

Time: `O(h)` per query for h hits ever. Space: `O(h)`, never freed.

#### Optimized solution

A queue of (second, count) with a running total; expire from the front.

```python
from collections import deque

class HitCounter:
    def __init__(self):
        self.buckets, self.total = deque(), 0

    def _expire(self, t):
        while self.buckets and self.buckets[0][0] <= t - 300:
            self.total -= self.buckets.popleft()[1]

    def hit(self, t):
        self._expire(t)
        if self.buckets and self.buckets[-1][0] == t:
            self.buckets[-1][1] += 1
        else:
            self.buckets.append([t, 1])
        self.total += 1

    def get_hits(self, t):
        self._expire(t)
        return self.total

def run(ops):
    counter = HitCounter()
    return [getattr(counter, name)(*args) for name, *args in ops]
```

Time: `O(1)` amortized per call. Space: `O(300)`: at most one entry per second in the window.

#### Why it works

**Invariant:** after `_expire(t)`, the queue holds exactly the seconds in (t − 300, t] that had hits, in order, and `total` is the sum of their counts. Times never decrease, so an expired second can never be needed again. At most 300 distinct integer seconds fit in the window, so memory is bounded however many hits arrive. Out-of-order timestamps would break the queue order. If hits are late by less than 300 seconds, use 300 slots keyed by `t % 300`, each storing its second and count, and ignore a hit older than the second its slot holds; otherwise use a sorted structure.

Next chapter: [Mock Interviews](https://sanoy24.github.io/dsa-academy-site/mock-interviews/index.md)
