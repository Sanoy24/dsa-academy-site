---
title: "Mock Interviews"
description: "Four full mock interview rounds, worked through and scored with a rubric, from a strong one to one that goes badly. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/mock-interviews/
chapter: 100
part: "Interview Mastery"
label: Essential
prerequisites: ["choosing-patterns","interview-code","communicating"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Mock Interviews

Full simulated rounds with a scoring rubric.

Chapter 100 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Run a timed mock interview alone or with a partner, with a fixed structure.
- Score a round on five dimensions using **observable evidence**, and combine the scores into one number.
- Act as an interviewer: give hints in steps, record what you saw, and debrief without rescuing too early.
- Recover when your first approach is wrong, and handle follow-up questions.
- Turn a score into a specific practice plan for the weakest dimension.

**Builds on:**

- [Choosing the Pattern and the Data Structure](https://sanoy24.github.io/dsa-academy-site/choosing-patterns/index.md): You need to read signals from a problem statement and limits and pick a data structure or pattern.
- [Writing and Testing Code Under Pressure](https://sanoy24.github.io/dsa-academy-site/interview-code/index.md): You need top-down code, a small targeted test set and the debugging procedure.
- [Explaining Your Reasoning and Complexity](https://sanoy24.github.io/dsa-academy-site/communicating/index.md): You need to narrate decisions, state complexity with reasons and use hints.

## Introduction

Athletes do not meet their first match on the day of the championship. They play practice matches under the real rules, watch the recording and work on the one thing that cost them points. A **mock interview** is your practice match: a timed problem, spoken aloud, judged by a written rubric.

Its value lies in the parts that solving problems alone never trains: talking while thinking, starting before you are sure, noticing your own bug with someone watching, and stopping on time.

**Predict:** A candidate writes a perfect optimal solution in silence, never tests it, and answers "it is fast" when asked for the complexity. Do they get the top score on the rubric below? Answer yes or no.

**Answer:** no. **No.** Three of the five dimensions (testing, communication and complexity, and part of understanding) have nothing to credit. Correct code is necessary, not sufficient.

## The scoring rubric

This rubric is a **practice tool** of this course. Companies use their own criteria and wording, which differ, so treat a score as feedback on habits, not as a forecast of a particular result.

[How Coding Interviews Work](https://sanoy24.github.io/dsa-academy-site/how-interviews-work/index.md) listed four headings: problem solving, coding, verification and communication. Here problem solving is split in two, **understanding** and **approach**, because they are practised differently.

Score each of the five dimensions **1 to 4**. Pick the highest level whose evidence you actually observed.

| Dimension (weight) | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| **U** Understanding (15%) | solves a different problem | right problem, but starts without checking it, or misses a key constraint | restates, and checks it with a useful question or example | as 3, and finds an ambiguity or limit that changes the design |
| **A** Approach (25%) | no workable method | brute force only, or the key idea came only after a direction or a stronger hint | efficient method, at most a light hint; costs correct | efficient without hints, justifies correctness unasked |
| **C** Code (25%) | does not solve the main case | largely right, but a bug in the key step was left in or found only at the end | correct and readable after fixing small slips | correct first time, clean names and structure |
| **T** Testing (15%) | no test | runs only the given example | traces an example and an edge case | as 3, unprompted, and the tests reach every branch and boundary |
| **S** Speaking (20%) | silent, or cannot say costs | partial narration, costs without reasons | clear narration, costs with reasons | as 3, compares trade-offs and uses feedback well |

### Combining

```text
total = 0.15·U + 0.25·A + 0.25·C + 0.15·T + 0.20·S
```

The weights add to 1, so the total also lies between 1.00 and 4.00.

| Total | Verdict |
| --- | --- |
| 3.50 – 4.00 | strong pass |
| 3.00 – 3.49 | pass |
| 2.50 – 2.99 | borderline |
| below 2.50 | not yet |

**The gate:** if **any** dimension scores 1, the verdict is at most "borderline", whatever the total. A round with no working code is not a pass however well it was narrated.

The calculation in Python, using integer hundredths so that no float rounding decides a verdict:

```python
WEIGHTS = {'U': 15, 'A': 25, 'C': 25, 'T': 15, 'S': 20}

def total_hundredths(scores):
    return sum(WEIGHTS[k] * scores[k] for k in WEIGHTS)

def verdict(scores):
    points = total_hundredths(scores)
    if points >= 350:
        label = 'strong pass'
    elif points >= 300:
        label = 'pass'
    elif points >= 250:
        label = 'borderline'
    else:
        label = 'not yet'
    if 1 in scores.values() and points >= 300:
        label = 'borderline'
    return f'{points / 100:.2f}', label

def card(u, a, c, t, s):
    return verdict({'U': u, 'A': a, 'C': c, 'T': t, 'S': s})

print(card(4, 3, 4, 3, 4))          # ('3.60', 'strong pass')
print(card(2, 2, 3, 3, 3))          # ('2.60', 'borderline')
print(card(4, 4, 3, 3, 3))          # ('3.40', 'pass')
print(card(3, 3, 2, 2, 3))          # ('2.60', 'borderline')
print(card(4, 4, 1, 3, 4))          # ('3.10', 'borderline')
```

The first four lines are the four rounds below. The last shows the gate.

## How to run a mock

A mock has no introductions and no closing questions, so all 45 minutes are work. In a real 45-minute round those take roughly ten minutes ([the budget](https://sanoy24.github.io/dsa-academy-site/how-interviews-work/index.md)); set the timer to 35 to practise that. A suggested budget for the full 45:

| Minutes | Phase |
| --- | --- |
| 0 – 5 | restate, questions, examples |
| 5 – 12 | approach, cost, agreement |
| 12 – 30 | code |
| 30 – 40 | test and fix |
| 40 – 45 | follow-ups |

### Alone

1. Choose a problem you have **not seen**: draw from the practice sets of this course without reading the hints, or ask a friend to pick.
2. Set a timer. Open a plain editor without autocompletion, and speak every decision aloud.
3. Record yourself (voice is enough). Do not run the code until the timer ends.
4. After a short break, listen back and score each dimension **from the recording**, quoting what you said. Then run the code.
5. Write one sentence: "next time I will …", about the lowest dimension.

### With a partner

One plays interviewer, one candidate; swap afterwards. The interviewer needs a solved copy of the problem and this sheet.

| Interviewer does | Why |
| --- | --- |
| reads the statement, then says little | the candidate must drive |
| notes times and quotes, not opinions | evidence for scoring |
| gives hints in **steps**: a question, then a direction, then the idea | so the score can reflect how much help was needed |
| waits about a minute of silence before the first hint | thinking is allowed |
| asks "what happens with …?" instead of "that is wrong" | lets the candidate find the bug |
| debriefs: scores, two strengths, one priority | feedback that can be acted on |

Keep a hint log: each hint with its time and level. A question about the candidate’s own work ("what is repeated?") is a **light** hint. Pointing at where to look ("what is left after you take the cards?") is a **direction**. Naming the technique is a **strong** hint.

## Round 1: one edit apart (a strong round)

**Problem given:** "Given two strings, return whether you can turn one into the other with **exactly one** edit: insert, delete or replace a single character."

- **00:00 · Interviewer:** reads the statement.
- **00:40 · You:** "Exactly one, so equal strings are False? Case sensitive? Any length, including empty?"
- **01:30 · Interviewer:** "Yes, False. Case sensitive. Length up to 10⁵."
- **02:00 · You:** "Examples: pale, ple is True (one delete); pale, bake is False (two replaces); '' and a is True."
- **04:00 · You:** "A table of edit distances is O(n·m), about 10¹⁰ here. But we only ask about distance one. If lengths differ by more than 1, stop. Otherwise find the first mismatch; after it the rest must match exactly."
- **05:30 · Interviewer:** "Why is looking at the first mismatch enough?"
- **05:45 · You:** "Before it the strings agree, so no edit is needed there. The single edit must fix this position: replace it if lengths are equal, otherwise skip one character of the longer string. Then everything left must be identical, because no edit remains."
- **07:00 · You:** "Plan: make s the shorter one, then one loop. O(n) time; slices copy, O(n) space, and I can index instead if you prefer."
- **15:00 · You:** finishes the code, naming the convention as it goes.
- **17:00 · You:** "Tests: equal strings, empty and a, a longer string with the extra letter at the end, two replacements." Traces each.
- **22:00 · Interviewer:** "Now you have a dictionary of 100,000 words and many queries: which words are one edit from q?"
- **23:00 · You:** "Comparing q with every word costs 10⁵ comparisons per query. I would index each word under itself and under each string made by deleting one character. For q, look up the same keys, then verify the candidates with this function. A substitution gives a shared deletion at the same position; an insertion or deletion makes one word a deletion of the other."
- **27:00 · You:** "The index holds L + 1 keys per word of length L, each of length about L: O(N·L²) characters. A query makes L + 1 lookups plus the checks of the candidates."

```python
def one_edit_apart(s, t):
    if abs(len(s) - len(t)) > 1 or s == t:
        return False
    if len(s) > len(t):
        s, t = t, s                      # s is never the longer one
    for i in range(len(s)):
        if s[i] != t[i]:
            if len(s) == len(t):
                return s[i + 1:] == t[i + 1:]     # replace
            return s[i:] == t[i + 1:]             # insert into s
    return len(t) == len(s) + 1          # the extra letter is at the end

print(one_edit_apart('pale', 'ple'), one_edit_apart('pale', 'bake'))   # True False
print(one_edit_apart('', 'a'), one_edit_apart('abc', 'abc'))           # True False
```

The solution written in the round.

```python
def build_index(words):
    index = {}
    for word in words:
        for key in neighbours(word):
            index.setdefault(key, set()).add(word)
    return index

def neighbours(word):                    # the word and every single deletion
    return {word} | {word[:i] + word[i + 1:] for i in range(len(word))}

def one_edit_words(index, query):
    candidates = set()
    for key in neighbours(query):
        candidates |= index.get(key, set())
    return sorted(w for w in candidates if is_one_edit(w, query))

def is_one_edit(a, b):
    if a == b or abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        return sum(x != y for x, y in zip(a, b)) == 1
    short, long = sorted((a, b), key=len)
    return any(long[:i] + long[i + 1:] == short for i in range(len(long)))

index = build_index(['pale', 'ple', 'bake', 'pales', 'sale'])
print(one_edit_words(index, 'pale'))     # ['pales', 'ple', 'sale']
```

The follow-up, written out after the round.

> **Interviewer’s notes**
>
> - Asked about equality, case and size before designing: that fixed the "exactly one" trap.
> - Rejected the quadratic table with a number from the limits.
> - Correctness argument given when asked; follow-up structured without help.

Weighted total 0.60 + 0.75 + 1.00 + 0.45 + 0.80 = 3.60: strong pass.

| Dimension (weight) | Score | Evidence from this round |
| --- | --- | --- |
| U (15%) | 4 | asked the question that changes the answer on equal strings |
| A (25%) | 3 | efficient, but the why came only when asked |
| C (25%) | 4 | correct first time; shorter-string convention stated |
| T (15%) | 3 | targeted tests, traced; no letter missing mid-word, so one `return` was never reached |
| S (20%) | 4 | narrated, costs with reasons, offered the index instead of slices |

## Round 2: cards from the ends (goes badly, recovered)

**Problem given:** "Cards lie in a row with positive values. Take exactly k cards, each from the left or the right end. What is the largest total?"

- **00:00 · You:** "So each turn I take an end." Starts straight away: "Greedy: always take the larger end." Codes it.
- **06:00 · Interviewer:** "Try [1, 100, 3, 2] with k = 2."
- **07:00 · You:** traces: takes 2, then 3, total 5. "But taking 1 then 100 gives 101. So greedy is wrong: a small card can hide a big one. I did not check that; let me step back."
- **09:00 · You:** "Recursion: try both ends at each of k turns. That is up to 2^k paths; with k = 10⁵ that is far too slow, but it is correct."
- **11:00 · Interviewer:** "Before improving the search, what is left after you have taken the cards?"
- **12:00 · You:** long pause, then: "A block in the middle! Whatever order I take, the cards left are n − k **consecutive** cards. So I maximise the total by minimising the sum of a block of length n − k."
- **14:00 · You:** "A sliding window of fixed size n − k. Each card enters and leaves the window at most once, so O(n) time; I keep two sums, so O(1) space."
- **21:00 · You:** finishes, with `smallest = 0`.
- **22:00 · You:** "Test [1, 100, 3, 2], k = 2: windows 101, 103, 5, so the answer should be 106 − 5 = 101. My code gives 106: smallest stays 0, because every window is positive. It must start at the first window."
- **25:00 · You:** "Edges: k = n leaves an empty block of size 0, sum 0, answer is the total. k = 0 leaves everything, answer 0." Checks both.
- **29:00 · Interviewer:** "Could you do it from the taken side instead?"
- **30:00 · You:** "Yes: start with the k left cards and swap them one by one for right cards, keeping the maximum. O(k) instead of O(n)."

```python
def max_score(cards, k):
    size = len(cards) - k                  # length of the block left behind
    window = sum(cards[i] for i in range(size))
    smallest = window                      # not 0: all windows are positive
    for right in range(size, len(cards)):
        window += cards[right] - cards[right - size]
        smallest = min(smallest, window)
    return sum(cards) - smallest

print(max_score([1, 100, 3, 2], 2))        # 101
print(max_score([5, 4, 3], 3))             # 12
print(max_score([5, 4, 3], 0))             # 0
```

The recovered solution.

```text
array: [1, 100, 3, 2]
highlighted indexes: 2, 3
```

With k = 2 the block left behind has n − k = 2 cards. The smallest such block is [3, 2].

> **Interviewer’s notes**
>
> - Coded before testing the idea; greedy stated without a reason.
> - Accepted the counterexample calmly and explained **why** greedy fails: the best sign of the round.
> - Needed a direction hint (think of what remains), then finished alone, found own initialisation bug.

Weighted total 0.30 + 0.50 + 0.75 + 0.45 + 0.60 = 2.60: borderline.

| Dimension (weight) | Score | Evidence from this round |
| --- | --- | --- |
| U (15%) | 2 | right problem, but no question or example before coding |
| A (25%) | 2 | first method wrong; key idea came after a direction |
| C (25%) | 3 | correct after one self-found fix |
| T (15%) | 3 | traced, found the bug, checked k = 0 and k = n |
| S (20%) | 3 | recovered openly and explained; early narration thin |

> **What one habit would have changed it**
>
> Ten seconds of "greedy takes the larger end; can a small card hide a big one?" would have found [1, 100, 3, 2] before any code. A recovered round shows resilience; an unnecessary wrong turn still costs time and points.

## Round 3: board game (follow-ups)

**Problem given:** "A board has squares 1 to n. Each turn you roll 1 to 6 and move forward that many. Some squares have a ladder or snake that moves you elsewhere. What is the fewest rolls from 1 to n?"

- **00:00 · You:** "Do I apply a jump only once, or does landing on a ladder’s top which starts another ladder jump again? Must the roll not pass n? Can the answer be impossible?"
- **02:00 · Interviewer:** "Once. Rolls beyond n are not allowed. Yes, return −1."
- **04:00 · You:** "Squares are vertices, each roll is an edge of cost 1: the fewest rolls is a shortest path in an unweighted graph, so **breadth-first search**. Greedy on the farthest jump fails, because a shorter move may reach a better ladder."
- **06:00 · You:** "O(n) squares × 6 edges, so O(n) time and space. Coding."
- **17:00 · You:** "Trace n = 10 with a ladder 2 → 9: one roll of 1 to reach 2, land on 9, then one roll to 10. My check stops at `square + die >= n`, so it refuses that last roll; it must be `> n`. Fixed: 2 rolls. A snake over every square 2 to 7 back to 1 should give −1."
- **22:00 · Interviewer:** "Also return the squares visited."
- **23:00 · You:** "Store for each square the square it was reached from, then walk back from n and reverse. Same complexity."
- **28:00 · Interviewer:** "Now you may pay one coin to climb a ladder, or stay at its foot. Snakes are free. Fewest rolls with at most c coins?"
- **29:00 · You:** "The state becomes (square, coins left): a square reached with more coins is not the same situation. BFS over n·(c + 1) states, at most 12 moves from each, so O(n·(c + 1))."

```python
from collections import deque

def min_rolls(n, jumps):                  # jumps: {from_square: to_square}
    rolls = {1: 0}
    queue = deque([1])
    while queue:
        square = queue.popleft()
        if square == n:
            return rolls[square]
        for die in range(1, 7):
            if square + die > n:
                break
            landing = jumps.get(square + die, square + die)    # once
            if landing not in rolls:
                rolls[landing] = rolls[square] + 1
                queue.append(landing)
    return -1

print(min_rolls(10, {2: 9}))                             # 2
print(min_rolls(10, {s: 1 for s in range(2, 8)}))        # -1
print(min_rolls(1, {}))                                  # 0
```

The solution written in the round.

```python
from collections import deque

def shortest_route(n, jumps):
    parent = {1: None}
    queue = deque([1])
    while queue:
        square = queue.popleft()
        if square == n:
            route = []
            while square is not None:
                route.append(square)
                square = parent[square]
            return route[::-1]
        for die in range(1, 7):
            if square + die > n:
                break
            landing = jumps.get(square + die, square + die)
            if landing not in parent:
                parent[landing] = square
                queue.append(landing)
    return []

print(shortest_route(10, {2: 9}))                        # [1, 9, 10]
```

Follow-up 1: parents record the route.

> **Interviewer’s notes**
>
> - Asked about chaining and overshooting: both change the answer.
> - Named BFS with its justification and dismissed greedy with a reason.
> - Both follow-ups answered by changing the state, not by restarting.

Weighted total 0.60 + 1.00 + 0.75 + 0.45 + 0.60 = 3.40: pass.

| Dimension (weight) | Score | Evidence from this round |
| --- | --- | --- |
| U (15%) | 4 | questions on chaining, overshoot and impossibility |
| A (25%) | 4 | BFS justified, greedy refuted, no hints |
| C (25%) | 3 | correct; small slip in the bounds check, fixed while tracing |
| T (15%) | 3 | two traced tests; did not test n = 1 |
| S (20%) | 3 | clear, costs with reasons; compared no trade-offs |

## Round 4: hiring workers (hard, short of time)

**Problem given:** "Worker i has a quality q[i] and a minimum wage w[i]. Hire exactly k. Wages must be proportional to quality within the group, and nobody may get less than their minimum. Find the least total cost."

- **00:00 · You:** "Proportional means there is one price per unit of quality?"
- **01:00 · Interviewer:** "Yes."
- **06:00 · You:** "Then the price must be at least w/q for every hired worker, so it is the **largest** such ratio in the group. Cost = that ratio × total quality."
- **10:00 · You:** "Trying every group of k is exponential. If I sort workers by ratio and fix the worker who sets the price, I should pick the k − 1 smallest qualities among those before."
- **14:00 · Interviewer:** "And how do you keep those smallest qualities?"
- **16:00 · You:** "A heap holding at most k qualities, evicting the **largest**. In Python I push negated values."
- **33:00 · You:** finishes; the code pushes `q`, not `-q`.
- **36:00 · You:** "Test q = [10, 20, 5], w = [70, 50, 30], k = 2: I expect 105 and get 150." Traces the heap: after the third worker it removed quality 5, the smallest.
- **40:00 · You:** "The heap is a min-heap: I must push −q and add the popped (negative) value to the total." Fixes it.
- **43:00 · You:** "105 now. I have not tested k = 1 or equal ratios. The sort and n heap operations each cost O(n log n) time at most; space O(n)."

```python
import heapq

def min_cost_buggy(quality, wage, k):
    workers = sorted((w / q, q) for q, w in zip(quality, wage))
    heap, total, best = [], 0, float('inf')
    for ratio, q in workers:
        heapq.heappush(heap, q)                # min-heap: wrong end
        total += q
        if len(heap) > k:
            total -= heapq.heappop(heap)       # drops the smallest
        if len(heap) == k:
            best = min(best, ratio * total)
    return best

print(min_cost_buggy([10, 20, 5], [70, 50, 30], 2))     # 150.0
```

The bug as written: the answer should be 105.0.

```python
import heapq

def min_cost(quality, wage, k):
    workers = sorted((w / q, q) for q, w in zip(quality, wage))
    heap, total, best = [], 0, float('inf')
    for ratio, q in workers:
        heapq.heappush(heap, -q)               # largest quality on top
        total += q
        if len(heap) > k:
            total += heapq.heappop(heap)       # popped value is negative
        if len(heap) == k:
            best = min(best, ratio * total)
    return best

print(min_cost([10, 20, 5], [70, 50, 30], 2))             # 105.0
print(min_cost([3, 1, 10, 10, 1], [4, 8, 2, 2, 7], 3))    # 30.666666666666664
print(min_cost([4], [8], 1))                              # 8.0
```

Fixed. The values are floats: compare them with a tolerance.

> **Why sorting by ratio and keeping the smallest qualities works**
>
> Any group costs R · Q, where R is the largest ratio in it and Q its total quality. Process workers by increasing ratio. For the worker with ratio R, the cheapest group in which they set the price takes, besides them, the k − 1 smallest qualities among the earlier workers. The heap holds the k smallest qualities seen so far. If the current worker is among them, this is exactly that group. If they are not (they were evicted at once), the heap holds k earlier workers whose total is smaller and whose price is at most R, so the recorded value is at most that of any group priced by the current worker, and it is achievable because paying at rate R satisfies them all.

> **Interviewer’s notes**
>
> - Found the key formulation alone and justified it: strong.
> - Code took long; the heap direction was decided aloud and then not implemented.
> - Testing found the bug, but only one test; no time for follow-ups.

Weighted total 0.45 + 0.75 + 0.50 + 0.30 + 0.60 = 2.60: borderline.

| Dimension (weight) | Score | Evidence from this round |
| --- | --- | --- |
| U (15%) | 3 | asked the one question that fixes the model |
| A (25%) | 3 | efficient, with a light question about the heap |
| C (25%) | 2 | bug survived until a late test |
| T (15%) | 2 | only the given example was traced; the listed gaps were honest |
| S (20%) | 3 | clear reasoning and honest about what was untested |

The one priority: practise **coding a decision immediately after saying it**, and trace a second input before time runs out.

## See it

```text
ask -> plan -> code -> test -> more -> None
```

The five phases of a round: questions, plan, code, tests, follow-ups.

```text
R1 4 3 4 3 4
R2 2 2 3 3 3
R3 4 4 3 3 3
R4 3 3 2 2 3
```

The four rounds, columns U, A, C, T, S. Weighted totals 3.60, 2.60, 3.40, 2.60.

```text
U 15%
A 25%
C 25%
T 15%
S 20%
```

The weights: approach and code carry half of the score together.

## The code

### Listing 1: A mock kit: draw a problem and keep time

```python
import random

PHASES = [(0, 'questions and examples'), (5, 'approach and cost'),
          (12, 'code'), (30, 'test and fix'), (40, 'follow-ups')]

def phase_at(minute):
    name = PHASES[0][1]
    for start, label in PHASES:
        if minute >= start:
            name = label
    return name

def draw(problem_ids, done, seed=None):
    fresh = [pid for pid in problem_ids if pid not in done]
    if not fresh:
        return None
    return random.Random(seed).choice(fresh)

pool = ['two-sum', 'merge-intervals', 'word-search']
print(phase_at(0), '|', phase_at(29))     # questions and examples | code
print(draw(pool, {'two-sum', 'word-search'}))    # merge-intervals
print(draw(pool, set(pool)))              # None
```

- Lines 3–4: The phase budget as data: the start minute of each phase. Change the numbers to match your round length.
- Lines 6–11: The last phase whose start has passed is the current one.
- Lines 13–17: Choose only problems you have not done; `seed` makes a draw repeatable.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| round 1: `one_edit_apart` | `O(n)` | `O(n)` for slices | One pass to the first mismatch, then one suffix comparison. |
| round 1 follow-up: deletion index | build `O(N · L²)` | `O(N · L²)` | Each of N words produces L + 1 keys of length at most L; each key costs O(L) to build and hash. |
| round 2: `max_score` | `O(n)` | `O(1)` | One sum, one sliding window. |
| round 3: `min_rolls` | `O(n)` | `O(n)` | Each square enters the queue at most once and tries six moves. |
| round 4: `min_cost` | `O(n log n)` | `O(n)` | The sort, plus n heap operations on at most k + 1 items. |

## Worked examples

### Scoring a short transcript

A candidate solves "two sum": restates it and asks about duplicates; proposes a dict after a question from the interviewer about repeated work; writes correct code; runs the given example only; explains steps but says just "O(n)". Score it.

**Step 1.** **U = 3:** restated and asked a useful question; no ambiguity found that changes the design beyond that.

**Step 2.** **A = 3:** efficient method after one light hint.

**Step 3.** **C = 4:** correct first time with clean names (the transcript says nothing contrary).

**Step 4.** **T = 2:** only the given example.

**Step 5.** **S = 2:** narration present, but the cost came without a reason.

**Step 6.** **Total:** 0.15·3 + 0.25·3 + 0.25·4 + 0.15·2 + 0.20·2 = 0.45 + 0.75 + 1.00 + 0.30 + 0.40 = 2.90: **borderline**. The cheapest improvements are T and S, both habits.

```text
array: [3, 3, 4, 2, 2]
highlighted indexes: 3, 4
```

**Takeaway:** Correct code alone can land at borderline; testing and justification are worth real weight.

### From scores to a practice plan

After four mocks your averages are U 3.5, A 2.5, C 3.0, T 2.0, S 3.0. What do you practise?

**Step 1.** **Weighted average:** 0.15·3.5 + 0.25·2.5 + 0.25·3.0 + 0.15·2.0 + 0.20·3.0 = 0.525 + 0.625 + 0.75 + 0.30 + 0.60 = 2.80.

**Step 2.** **Gain per level:** raising a dimension by one level adds its weight: A +0.25, C +0.25, U +0.15, T +0.15, S +0.20.

**Step 3.** **Two targets:** A (weight 0.25, at 2.5) and T (lowest score, and cheap to change). For A: for each new problem write the brute force, then the repeated work, before looking for a pattern. For T: write five targeted inputs before running anything.

**Step 4.** **Check again** after four more mocks, not after one: a single round is noisy.

**Takeaway:** Pick the improvement by weight and ease, and measure over several rounds.

## Mistakes and edge cases

### Mocking only problems you know

A recalled solution scores high and teaches nothing. Draw from problems you have not seen, or at least not solved in the last weeks.

### "I passed the problem, so I passed the interview"

The rubric has five dimensions. A silent, untested correct answer can be borderline.

### Interviewer who rescues

A partner who fills every silence removes the practice. Wait, then give the smallest hint that restarts progress, and write it down.

### Scoring from memory and mood

Score against the table with quotes. "It felt fine" and "it was a disaster" are both usually wrong.

## Summary

- Five dimensions, 1–4: Understanding 15, Approach 25, Code 25, Testing 15, Speaking 20.
- Total = weighted sum; ≥ 3.50 strong pass, ≥ 3.00 pass, ≥ 2.50 borderline; any 1 caps at borderline.
- Score from evidence: quotes and times, not memory of how it felt.
- Budget: questions 5, approach 7, code 18, test 10, follow-ups 5 minutes (adjust to your format).
- Interviewer: wait, then hint in steps, and record each hint.
- Improve one or two habits per batch of mocks and measure again.

### Templates

#### Mock score sheet

```text
Problem: ________      Date: ______     Length: __ min
Hints (time, level): ______________________
U __  A __  C __  T __  S __
Total = .15U + .25A + .25C + .15T + .20S = ____
Any 1? (cap: borderline)   Verdict: ________
Two strengths (with quotes): ______________
One priority for next time: _______________
```

## Practice problems

### Is the list monotonic?

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/mock-interviews/#pr-mock-interviews-monotonic-array

Return whether a list never decreases or never increases. **Mock drill (10 minutes):** ask about equal neighbours and short lists before coding.

#### Examples

```text
values = [1, 2, 2, 3]
=> True
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- Integers.

#### Hints

1. When is a list of length 0 or 1 monotonic?
2. Track two facts while scanning: has it gone up, has it gone down.
3. It fails only if both happened.

#### Brute force

Compare with the sorted list in both directions.

```python
def is_monotonic(values):
    return values == sorted(values) or values == sorted(values, reverse=True)
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

One pass, two flags.

```python
def is_monotonic(values):
    up = down = False
    for i in range(1, len(values)):
        if values[i] > values[i - 1]:
            up = True
        elif values[i] < values[i - 1]:
            down = True
    return not (up and down)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

A list is non-decreasing exactly when no adjacent pair goes down, and non-increasing when none goes up. It is monotonic if at least one holds, that is, unless both kinds of step occur. Empty and one-element lists have no pairs and are monotonic.

### Plant flowers without neighbours

- Level: easy
- Patterns: Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/mock-interviews/#pr-mock-interviews-plant-flowers

A flowerbed is a list of 0 (empty) and 1 (planted); no two planted plots may touch. Return whether `n` more flowers can be planted. **Mock drill (15 minutes):** argue why planting as early as possible is safe.

#### Examples

```text
bed = [1, 0, 0, 0, 1], n = 1
=> True
```

#### Constraints

- `1 ≤ len(bed) ≤ 2·10⁴`
- The input already obeys the rule.
- `0 ≤ n ≤ len(bed)`

#### Hints

1. When is a plot free to use?
2. Both neighbours (if they exist) and the plot itself must be empty.
3. Plant greedily from the left and count.

#### Brute force

Recursively try planting or skipping each plot and keep the maximum.

```python
def can_plant(bed, n):
    def most(i, previous):
        if i >= len(bed):
            return 0
        if bed[i] == 1:
            return most(i + 1, 1)
        best = most(i + 1, 0)
        right = bed[i + 1] if i + 1 < len(bed) else 0
        if previous == 0 and right == 0:
            best = max(best, 1 + most(i + 1, 1))
        return best
    return most(0, 0) >= n
```

Time: `O(2^n)`. Space: `O(n)`.

#### Optimized solution

Greedy scan, planting in every free plot.

```python
def can_plant(bed, n):
    plots = list(bed)
    for i in range(len(plots)):
        left = plots[i - 1] if i > 0 else 0
        right = plots[i + 1] if i + 1 < len(plots) else 0
        if n > 0 and plots[i] == left == right == 0:
            plots[i] = 1
            n -= 1
    return n == 0
```

Time: `O(len(bed))`. Space: `O(len(bed))` for the copy.

#### Why it works

Exchange argument. Let i be the first plot greedy plants, and take a largest valid planting. Greedy planted nothing before i, so every plot before i was unusable from the start (planted, or next to a fixed flower). The largest planting therefore adds nothing before i either, and plot i − 1 stays empty in it. If it does not use i and has a flower at i + 1 (one that is not fixed in the input), move that flower to i: the count is unchanged and nothing touches. If it has no flower at i + 1 either, it could have added one at i, so it was not largest. So some largest planting uses i; repeat on the rest. The copy avoids mutating the caller’s list.

### Count and say

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/mock-interviews/#pr-mock-interviews-count-and-say

The sequence starts with `"1"`. Each next term reads out the previous one in runs: "1" is "one 1" → `"11"`, then "two 1s" → `"21"`, then `"1211"`. Return term `n`. **Mock drill (20 minutes):** state the cost in terms of the length of the output.

#### Examples

```text
n = 4
=> '1211'
```

#### Constraints

- `1 ≤ n ≤ 30`

#### Hints

1. Write a helper that reads one term.
2. Each run becomes its length followed by its digit.
3. Remember the last run.

#### Brute force

Build each term by appending to a string while counting.

```python
def count_and_say(n):
    term = '1'
    for _ in range(n - 1):
        result, count = '', 1
        for i in range(1, len(term) + 1):
            if i < len(term) and term[i] == term[i - 1]:
                count += 1
            else:
                result = result + str(count) + term[i - 1]
                count = 1
        term = result
    return term
```

Time: `O(total length²)` in the worst case, if each concatenation copies. Space: `O(length of term n)`.

#### Optimized solution

Group runs and collect the pieces in a list.

```python
def count_and_say(n):
    term = '1'
    for _ in range(n - 1):
        term = read(term)
    return term

def read(term):
    pieces, start = [], 0
    for end in range(1, len(term) + 1):
        if end == len(term) or term[end] != term[start]:
            pieces.append(str(end - start) + term[start])
            start = end
    return ''.join(pieces)
```

Time: `O(sum of the lengths of the terms)`. Space: `O(length of term n)`.

#### Why it works

`read` scans one past the end, so the final run is closed inside the loop. Applying it n − 1 times to "1" follows the definition. Each character of each term is processed once. CPython often makes `+=` on a string fast in place, but that is an implementation detail; joining a list is the reliable linear way.

### Count atoms in a formula

- Level: hard
- Patterns: Stack simulation, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/mock-interviews/#pr-mock-interviews-count-atoms

Given a chemical formula such as `"K4(ON(SO3)2)2"`, return the counts in the form `"K4N2O14S4"`: element names (one upper-case letter, then lower-case letters) in alphabetical order, each followed by its count if greater than 1. Groups in parentheses may have a multiplier. **Mock drill (35 minutes):** write helpers for reading a name and a number first.

#### Examples

```text
formula = 'Mg(OH)2'
=> 'H2MgO2'
```

#### Constraints

- `1 ≤ len(formula) ≤ 1000`
- The formula is valid; total counts fit in 32 bits.

#### Hints

1. A multiplier applies to everything inside the parentheses before it.
2. Use a stack of counters: "(" pushes a new one.
3. On ")", read the number, multiply the top counter and merge it into the one below.

#### Brute force

Recursive descent that returns a fully expanded list of atoms for every group.

```python
def count_atoms(formula):
    def number(i):
        j = i
        while j < len(formula) and formula[j].isdigit():
            j += 1
        return (int(formula[i:j]) if j > i else 1), j

    def group(i):
        atoms = []
        while i < len(formula) and formula[i] != ')':
            if formula[i] == '(':
                inner, i = group(i + 1)
                times, i = number(i + 1)
            else:
                j = i + 1
                while j < len(formula) and formula[j].islower():
                    j += 1
                inner = [formula[i:j]]
                times, i = number(j)
            atoms += inner * times
        return atoms, i

    atoms = group(0)[0]
    parts = []
    for name in sorted(set(atoms)):
        c = atoms.count(name)
        parts.append(name + (str(c) if c > 1 else ''))
    return ''.join(parts)
```

Time: `O(T·e)` for T expanded atoms and e distinct names, plus expansion; T can be far larger than the input. Space: `O(T)`.

#### Optimized solution

Stack of dicts: merge multiplied counts instead of expanding.

```python
def count_atoms(formula):
    def number(i):
        j = i
        while j < len(formula) and formula[j].isdigit():
            j += 1
        return (int(formula[i:j]) if j > i else 1), j

    stack, i = [{}], 0
    while i < len(formula):
        c = formula[i]
        if c == '(':
            stack.append({})
            i += 1
        elif c == ')':
            times, i = number(i + 1)
            inner = stack.pop()
            for name, count in inner.items():
                stack[-1][name] = stack[-1].get(name, 0) + count * times
        else:
            j = i + 1
            while j < len(formula) and formula[j].islower():
                j += 1
            name = formula[i:j]
            count, i = number(j)
            stack[-1][name] = stack[-1].get(name, 0) + count
    parts = []
    for name in sorted(stack[0]):
        count = stack[0][name]
        parts.append(name + (str(count) if count > 1 else ''))
    return ''.join(parts)
```

Time: `O(n²)` worst case (merging dicts at deep nesting) plus `O(e log e)`. Space: `O(n)`.

#### Why it works

**Invariant:** `stack[i]` holds the counts of the atoms seen so far inside the i-th currently open group. A "(" opens a new one; a ")" closes it, applies its multiplier and adds it to the parent. Because addition and multiplication by a constant can be applied group by group, no expansion is needed. Each merge handles at most the names in the inner group, at most n of them, over at most n closings, hence the quadratic bound; typical formulas are far cheaper.

### Who was leading at time t?

- Level: interview
- Patterns: Binary search, Hash map counting / lookup, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/mock-interviews/#pr-mock-interviews-top-voted

Vote i is for candidate `persons[i]` at time `times[i]` (strictly increasing). Build a structure that answers `leader(t)`: the candidate with the most votes among those cast at times ≤ t; on a tie, the one voted for most recently. **Mock drill (30 minutes):** there are many queries, so discuss preprocessing against query time.

#### Examples

```text
persons = [0, 1, 1, 0, 0, 1, 0], times = [0, 5, 10, 15, 20, 25, 30], queries = [3, 12, 25, 15, 24, 8]
=> [0, 1, 1, 0, 0, 1]
```

#### Constraints

- `1 ≤ n ≤ 5000`
- `times` strictly increasing.
- `times[0] ≤ t`
- Up to `10⁴` queries.

#### Hints

1. The leader changes only at vote times.
2. Scan the votes once and record the leader after each.
3. For a query, binary search the last vote time that is ≤ t.

#### Brute force

Recount all votes up to t for every query.

```python
def top_voted(persons, times, queries):
    answers = []
    for t in queries:
        count, leader, best = {}, None, 0
        for person, when in zip(persons, times):
            if when > t:
                break
            count[person] = count.get(person, 0) + 1
            if count[person] >= best:          # ties: the latest wins
                leader, best = person, count[person]
        answers.append(leader)
    return answers
```

Time: `O(q · n)`. Space: `O(n)` per query.

#### Optimized solution

Precompute the leader after every vote; binary search per query.

```python
from bisect import bisect_right

def top_voted(persons, times, queries):
    count, leaders, leader, best = {}, [], None, 0
    for person in persons:
        count[person] = count.get(person, 0) + 1
        if count[person] >= best:
            leader, best = person, count[person]
        leaders.append(leader)
    return [leaders[bisect_right(times, t) - 1] for t in queries]
```

Time: `O(n + q log n)` expected. Space: `O(n)`.

#### Why it works

After each vote the only count that changed belongs to that person, so the leader changes only if that count reaches the maximum. `>=` gives ties to the most recent vote. `bisect_right(times, t)` counts the vote times ≤ t, so index − 1 is the last such vote, which exists because t ≥ times[0].
