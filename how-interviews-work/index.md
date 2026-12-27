---
title: "How Coding Interviews Work"
description: "The stages of a coding interview, what interviewers score, how to spend 45 minutes, and a full round with notes. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/how-interviews-work/
chapter: 92
part: "Interview Mastery"
label: Essential
prerequisites: []
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# How Coding Interviews Work

Formats, what is scored, and how companies differ.

Chapter 92 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Name the common stages of a hiring process and say what to prepare differently for each.
- List the things an interviewer records, and turn each into a behaviour you can practise.
- Run a 45-minute round against a time budget, and recover when you fall behind it.
- Follow a complete round from the first sentence to the follow-up question.
- Write the short list of questions to ask a recruiter before any interview.

## Introduction

A driving test does not ask whether you can reach the destination. The examiner sits beside you and watches **how** you drive: whether you check the mirror, signal before turning, and notice the cyclist. You can arrive and still fail, or take a wrong turn and pass.

A coding interview is that kind of test. The interviewer has one problem, about three quarters of an hour, and a form to fill in afterwards. Their question is not only "did the code work?" but "what did I see this person do, and would I want to work with them?" This chapter shows you what goes on the form.

**Predict:** A candidate writes a correct, optimal solution in complete silence, does not test it, and cannot say why it works. How many of these four can the interviewer give strong marks to: problem solving, coding, verification, communication?

**Answer:** 1. Roughly **one**: coding. The interviewer saw no reasoning, so problem solving is a guess (perhaps a memorised answer), and there was no testing and no explanation. A correct program is one piece of evidence among several.

## The stages of a process

Most hiring processes for software roles are a sequence of filters. Which stages exist, their order and their length differ by employer, team, level and year, so treat the table as **typical**, not promised.

| Stage | What it usually is | Prepare |
| --- | --- | --- |
| Recruiter call | A talk about your background and the role. No coding. | A two-minute summary of your work; your questions. |
| Online assessment | Timed problems in a browser, graded by hidden tests, often with no person present. | Speed, exact input and output, edge cases, time limits. |
| Technical phone or video screen | One or two problems in a shared editor with one engineer. | Talking while coding; tracing by hand. |
| Onsite or virtual onsite | Several rounds in one or two days: coding, often system design, a behavioural round. | Stamina; a different skill per round. |
| Take-home exercise | A small program to build over hours or days. | Readable code, tests, a short explanation. |

**Two terms.** A **round** is one interview with one or two interviewers. The **onsite** is the final block of rounds; the name survives even when it happens over video.

> **Ask the recruiter. They expect it.**
>
> - How many rounds, how long, and which are coding, design or behavioural?
> - Where do I write code? Can I run it? Is autocomplete on?
> - Which languages are allowed?
> - May I look up syntax or use any tool, including AI assistants?
> - Is there anything you recommend I read to prepare?
>
> These answers change your practice. Policies on tools in particular differ and have been changing, so never assume: using something that was not allowed can end the process.

### Online assessment and live round are different skills

|  | Online assessment | Live round |
| --- | --- | --- |
| Who judges | hidden test cases | a person |
| Partial solution | often points per test passed | judged on reasoning too |
| Unclear statement | read the examples and limits | ask |
| A slow but correct answer | some tests time out | a fine first step, then improve |
| Silence | costs nothing | costs a lot |

In an online assessment, submit a correct brute force early if partial credit exists, then improve it. In a live round, **say** the brute force, give its cost, and only write it if you find nothing better or are asked.

## What is scored

Interviewers usually write feedback against several headings and then recommend hire or no hire. The names differ; the four below cover what a coding round can show.

| Dimension | Strong evidence | Weak evidence |
| --- | --- | --- |
| **Problem solving** | asks what matters, works an example, states a simple solution and its cost, names the wasted work, improves it | codes at once; recalls a solution without a reason; stuck with no next move |
| **Coding** | clear names, small helpers, code that matches the stated plan, language used naturally | frequent rewrites, `i`, `j`, `k`, `x2` everywhere, patches on patches |
| **Verification** | traces the code on a small input, tries edge cases, finds and fixes own bug calmly | "I think it works"; waits for the interviewer to find the bug |
| **Communication** | says the plan before coding, answers the question asked, uses hints | long silences, or constant talk with no content; argues with hints |

Notice that every strong entry is something that can be **seen or heard**. "Be a good problem solver" is not advice; "before coding, say one example and the cost of the obvious approach" is.

### Hints are part of the test

A **hint** is any nudge: "what if the list were sorted?", or "are you sure about the empty case?". Needing one is normal. What is recorded is what you do with it. Weak: ignore it and continue. Strong: stop, repeat it in your own words, and follow it: "Sorted by time, the three requests would be neighbours, so I only compare each entry with the one two places earlier."

### Level changes the bar

For an entry-level role, a clean working solution with sensible testing is the core. For more senior roles the same solution is expected to come faster, with trade-offs raised by you, not drawn out of you. Ask the recruiter which level you are interviewing for.

> **The behavioural round**
>
> Many processes include a round about past work: a conflict, a mistake, a project you are proud of. Prepare a few true stories with your own actions and a result. It is covered in [Explaining Your Reasoning and Complexity](https://sanoy24.github.io/dsa-academy-site/communicating/index.md).

## A time budget for 45 minutes

A "45-minute interview" rarely gives 45 minutes of work: greetings come first and your questions come last. Plan for about **35 working minutes**.

A default, not a rule. Harder problems move minutes from testing to design; two-problem rounds halve everything.

| Clock | Phase | You leave this phase with |
| --- | --- | --- |
| 0–3 | introductions | a short summary of yourself, already rehearsed |
| 3–8 | understand | your restatement confirmed, constraints, one worked example |
| 8–15 | design | a brute force with its cost, a better idea with its cost, a yes to start coding |
| 15–30 | code | a complete function |
| 30–37 | test | a traced example and the edge cases; bugs fixed |
| 37–40 | analyse and follow up | time, space, and a sentence on trade-offs |
| 40–45 | your questions | one or two real questions about the team |

The budget is useful because of the **checkpoints**: decisions you take when the clock says so.

- **Minute 15 and no better idea than brute force:** say so, and offer to code the brute force. "I have a correct `O(n²)` solution and have not found better. May I write it and think further if there is time?" A working slow program shows coding and testing; an unfinished clever one shows neither.
- **Minute 25 and the code is half done:** stop polishing. Replace a fiddly detail with a named helper, say you will fill it in, and finish the main path.
- **Minute 35 with a bug you cannot find:** explain how you are narrowing it down (which value is wrong first). The search itself is evidence.

### When you are stuck

1. Say what you are stuck on, precisely: "I can find the pair, but not without checking all pairs."
2. Work a slightly larger example by hand and watch what **you** do.
3. Ask which part of the brute force repeats work ([the method](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md)).
4. Try a data structure or ordering: would sorting help? a dict? a stack?
5. If a minute passes with nothing new, ask: "Could you point me in a direction?"

## A whole round, annotated

The problem, as the interviewer types it: *"Given request logs, find users who are making too many requests."* It is vague on purpose. **I** is the interviewer, **C** the candidate.

### Understand (minutes 3–8)

**C:** Let me check the input. Is each log entry a user id and a time in seconds? — **I:** Yes, a list of `(time, user)` pairs.

**C:** What counts as too many? — **I:** Three or more within 60 seconds.

**C:** Is that inclusive? Requests at 0, 30 and 60: flagged or not? — **I:** Flagged.

**C:** Are the logs sorted by time? — **I:** Don’t assume it. — **C:** How many entries? — **I:** Up to a million. — **C:** So I return the set of flagged users, each once. Example: user `a` at 0, 30, 60 is flagged; user `b` at 0, 61, 62 is not, because no three fit in 60 seconds. — **I:** Correct.

> **What was recorded**
>
> Every question changed something: the threshold, the comparison (≤ 60 or < 60), whether a sort is needed, which complexity is affordable. The example was chosen to test the boundary.

### Design (minutes 8–15)

**C:** The direct way: for every entry, count the entries of the same user that are at most 60 seconds later. That is `O(n²)`, about `10¹²` pair checks for a million entries: far too slow.

**C:** The waste is comparing entries of different users, and times far apart. If I group times by user and sort each group, then three requests within 60 seconds exist exactly when some three **consecutive** times do. So I compare each time with the one two places before it. Grouping is `O(n)`, sorting `O(n log n)` in total, the scan `O(n)`. — **I:** Why consecutive? — **C:** If any three fit in a window, the earliest of them and the two times right after it in sorted order are no later than the other two, so they fit too. — **I:** Go ahead.

### Code (minutes 15–27)

```python
from collections import defaultdict

def heavy_users(logs, limit=3, window=60):
    times = defaultdict(list)
    for t, user in logs:
        times[user].append(t)
    flagged = set()
    for user, ts in times.items():
        ts.sort()
        for i in range(limit - 1, len(ts)):
            if ts[i] - ts[i - limit + 1] <= window:
                flagged.add(user)
                break
    return flagged
```

**C** (while typing): I pass the 3 and the 60 as parameters so they are named. `limit - 1` is the distance between the first and last of `limit` requests, here 2.

### Test (minutes 27–34)

**C:** Trace `a` at 60, 0, 30 and `b` at 0, 61, 62. After sorting, `a` is [0, 30, 60]; at `i = 2`, 60 − 0 = 60 ≤ 60, flagged. `b` is [0, 61, 62]; 62 − 0 = 62, not flagged. Edge cases: empty logs give an empty set; a user with two requests never enters the inner loop; three identical times give 0 ≤ 60, flagged, which I assume is right. — **I:** It is.

### Follow-up (minutes 34–40)

**I:** Now the logs arrive one at a time, in time order, and you must flag a user the moment they cross the line. — **C:** I only need each user’s last two times. When a third arrives, I compare it with the older of the two. A `deque` with `maxlen=2` per user does it: `O(1)` per request, memory `O(users)`. If there are too many users, I would drop those quiet for more than 60 seconds, since their old requests can no longer count.

> **Why this was a strong round**
>
> Not because the problem was hard. The candidate turned a vague sentence into a specification, showed the cost of the obvious answer, gave a reason for the faster one, wrote code that matched the plan, tested the boundary unprompted and reused the idea for the follow-up.

## How employers differ, and how to adapt

| Difference | Range you may meet | What to practise |
| --- | --- | --- |
| Editor | runs code · plain shared document · physical whiteboard | writing without running; tracing by hand |
| Problem style | short puzzle · one growing practical task · debugging existing code | reading unfamiliar code; extending your own |
| Emphasis | optimal algorithm · clean design and tests · product sense | the headings above, weighted as the recruiter says |
| Number of problems | one deep · two or three quick | timed sets of both kinds |
| Who decides | the hiring team · a panel that reads written feedback | leaving clear evidence in every round |
| Level | intern to senior and above | design rounds become more important with level |

Smaller companies often use tasks close to their daily work; large ones tend to standardise rounds so that candidates can be compared. These are tendencies with many exceptions. The reliable source is the description you were given and the person who gave it.

> **A rejection is a noisy measurement**
>
> One problem in one hour is a small sample of what you can do. Write down the problem, where time went and what you would do differently **the same day**, then practise that. Do not conclude from one result that you cannot do this.

## Practising the round, not only the problem

Solving problems silently with no clock trains one dimension of four. Add the others on purpose.

1. Set a 35-minute timer.
2. Speak aloud, or record yourself. Listen back for silences and for sentences that say nothing.
3. Write the plan in two comment lines before any code.
4. Trace your code by hand **before** running it. Count the bugs the run finds that the trace missed.
5. Score yourself on the four headings, one line of evidence each.
6. Once a week or so, have another person ask the problem ([mock interviews](https://sanoy24.github.io/dsa-academy-site/mock-interviews/index.md)).

The next chapters take the phases in order: [understanding the problem](https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/index.md), [improving a brute force](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md), [choosing a technique](https://sanoy24.github.io/dsa-academy-site/choosing-patterns/index.md), then [writing and testing code](https://sanoy24.github.io/dsa-academy-site/interview-code/index.md) and [edge cases](https://sanoy24.github.io/dsa-academy-site/edge-cases-and-traps/index.md).

## See it

```text
array: [intro, ask, plan, code, test, Q&A]
highlighted indexes: 1, 2
```

The order of a round. The two highlighted phases are the ones most often skipped under pressure.

```text
array: [0, 30, 60, 90]
i -> index 2
highlighted indexes: 0, 2
```

One user’s sorted request times. The entry at i is compared with the one two places earlier: 60 − 0 ≤ 60.

## The code

### Listing 1: The brute force the candidate described

```python
def heavy_users_brute(logs, limit=3, window=60):
    flagged = set()
    for start, user in logs:                  # try each entry as the first one
        inside = 0
        for t, other in logs:
            if other == user and 0 <= t - start <= window:
                inside += 1
        if inside >= limit:
            flagged.add(user)
    return flagged

print(heavy_users_brute([(60, "a"), (0, "a"), (30, "a"), (0, "b"), (61, "b")]))  # {'a'}
```

- Line 3: Every entry is tried as the earliest request of a window.
- Lines 4–7: Count this user’s requests in the closed interval from `start` to `start + window`: one full pass.
- Lines 8–9: Enough requests in that window flags the user. Total: `n` passes of length `n`.

### Listing 2: Group, sort, compare neighbours

```python
from collections import defaultdict

def heavy_users(logs, limit=3, window=60):
    times = defaultdict(list)                 # user -> request times
    for t, user in logs:
        times[user].append(t)
    flagged = set()
    for user, ts in times.items():
        ts.sort()
        for i in range(limit - 1, len(ts)):
            if ts[i] - ts[i - limit + 1] <= window:
                flagged.add(user)
                break                         # one window is enough
    return flagged

logs = [(60, "a"), (0, "a"), (30, "a"), (0, "b"), (61, "b"), (62, "b")]
print(heavy_users(logs))  # {'a'}
```

- Lines 4–6: A dict of lists: one bucket per user. Entries of different users are never compared again.
- Line 9: Sorting makes the closest requests neighbours.
- Lines 10–13: `ts[i - limit + 1]` to `ts[i]` are `limit` consecutive requests; they fit if the ends are at most `window` apart.

### Listing 3: The follow-up: requests arrive in time order

```python
from collections import defaultdict, deque

class RateWatcher:
    def __init__(self, limit=3, window=60):    # limit >= 2
        self.window = window
        self.recent = defaultdict(lambda: deque(maxlen=limit - 1))

    def request(self, t, user):
        """Record a request; True if it is the limit-th one inside the window."""
        q = self.recent[user]
        heavy = len(q) == q.maxlen and t - q[0] <= self.window
        q.append(t)                            # a full deque drops its oldest
        return heavy

w = RateWatcher()
print([w.request(t, "a") for t in (0, 30, 60, 121, 130)])  # [False, False, True, False, False]
```

- Line 6: Each user keeps only the last `limit − 1` times.
- Line 11: The new request and the oldest remembered one bracket `limit` requests.
- Lines 12–13: `maxlen` discards the oldest automatically, so memory per user is constant.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| brute force | – | – | `O(n²)` | `O(u)` | One full pass of the `n` entries for each entry. The set holds at most `u` users. |
| group and sort | `O(n)` | `O(n log n)` | `O(n log n)` | `O(n)` | Grouping is one pass. Sorting groups of sizes `k` costs Σ k log k ≤ n log n. Already sorted groups cost Timsort only `O(k)`, hence the best case. |
| stream, per request | – | `O(1)` | – | `O(u · limit)` | A dict lookup (expected constant) and a deque read and append. |

Here `n` is the number of log entries and `u` the number of users. In the interview, define your letters before using them.

## Worked examples

### Using the clock at minute 15

It is minute 15. You have a correct `O(n²)` idea and a half-formed idea for `O(n)` that you cannot yet justify. What do you do?

**Step 1.** State both honestly: "I can do `O(n²)` for certain. I suspect a dict gives `O(n)` but I have not checked what it should store."

**Step 2.** Give the new idea a fixed, short trial on the example: two minutes, out loud. Either you can say what the dict maps to what, or you cannot.

**Step 3.** If you can, state the plan and code it. If not, propose coding the `O(n²)` version and ask if the interviewer is happy with that.

**Takeaway:** Make the decision visible. An interviewer can often give a hint at exactly this moment, but only if they know what you are deciding.

### Writing the feedback yourself

A candidate said nothing for six minutes, then wrote correct code. Asked "does it handle an empty list?", they ran it and said "yes". Fill in the four headings.

**Step 1.** Problem solving: reached an optimal solution; no visible reasoning, so the interviewer cannot tell insight from memory.

**Step 2.** Coding: correct and clean. Strong.

**Step 3.** Verification: tested only when prompted, by running rather than reasoning. Weak.

**Step 4.** Communication: long silence, plan never stated. Weak.

**Takeaway:** The same solution with two minutes of narration and one unprompted trace would have changed three of the four lines.

### Turning a hint into progress

You are grouping log entries by checking the whole list for each user. The interviewer asks: "How many times do you read each entry?"

**Step 1.** Do not defend the code. Answer the question: "Once per user, so up to `u` times."

**Step 2.** Name what that implies: "That is `O(n · u)`, and it is repeated work, because one read already tells me whose entry it is."

**Step 3.** Propose the change and its cost: "One pass that appends each time to that user’s list: `O(n)`."

**Takeaway:** A hint usually points at the bottleneck. Answer it literally first; the improvement tends to follow from the answer.

## Mistakes and edge cases

### "If the code works, I pass"

Code is one heading of several. It also works the other way: a small unfinished detail after clear reasoning and testing is not automatically a failure.

### Coding before agreeing on the problem

Had the candidate above assumed `< 60`, or sorted input, the whole solution would have answered a different question. Restate, give one example, get a yes.

### Narrating keystrokes instead of decisions

"Now I write a for loop over the logs" says what the screen already shows. Say **why**: "one pass to group by user, so that I never compare different users."

### Pretending a known problem is new

If you have seen the problem, say so. The interviewer may switch or may continue; either is better than a performed discovery that collapses at the first follow-up.

### Treating the interviewer as an opponent

They usually want you to succeed: a candidate who shows their skill is easier to write up. Questions, hints and follow-ups are openings, not traps.

### The environment fails

Editor or call problems happen. Say so at once, and ask how to continue. Before the day, check the camera, microphone and the editor if a practice link exists.

## Summary

- **Stages** are filters and differ by employer: ask the recruiter about format, editor, language and permitted tools.
- **Four headings:** problem solving, coding, verification, communication. Each needs evidence that can be seen or heard.
- **45 minutes is about 35:** understand 5, design 7, code 15, test 7, follow-up 3.
- **Checkpoints:** no better idea by minute 15 → code the brute force; say what you are deciding.
- **Hints** are information; answer them literally, then use them.
- **Practise the round:** timer, speaking, trace before running, score yourself.

### Templates

#### The script of a round

```text
1. "So the input is ... and I return ..."      restate
2. "Can it be empty / repeated / negative?"    clarify
3. "For example ... gives ..."                 one example, get a yes
4. "Simplest way: ... costing ..."             baseline
5. "The waste is ... so instead ..."           improve, give cost
6. "Shall I code that?"                        agree
7. code, saying decisions
8. trace an example, then edge cases           before being asked
9. "Time ..., space ..., trade-off ..."        close
```

## Practice problems

### Longest common prefix

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/how-interviews-work/#pr-how-interviews-work-longest-common-prefix

Return the longest string that **every** word of the non-empty list `words` starts with. It may be the empty string. **As a round:** ask one question and state an example whose answer is empty before you write anything.

#### Examples

```text
words = ["flower", "flow", "flight"]
=> 'fl'

words = ["dog", "car"]
=> ''
```

- The first letters already differ.

#### Constraints

- `1 ≤ len(words) ≤ 200`
- `0 ≤ len(word) ≤ 200`, lowercase letters.

#### Hints

1. The answer is a prefix of the first word. How many candidates does that leave?
2. If the words disagree at position `i`, what do you know about every longer prefix?
3. Compare the words column by column and stop at the first disagreement or the first word that ends.

#### Brute force

Try every prefix of the first word, longest first.

```python
def common_prefix(words):
    first = words[0]
    for size in range(len(first), -1, -1):
        if all(w.startswith(first[:size]) for w in words):
            return first[:size]
```

Time: `O(n · L²)` for `n` words of length up to `L`. Space: `O(L)`.

#### Optimized solution

Compare one column at a time.

```python
def common_prefix(words):
    first = words[0]
    for i, letter in enumerate(first):
        for w in words:
            if i == len(w) or w[i] != letter:
                return first[:i]
    return first
```

Time: `O(n · L)`. Space: `O(1)` besides the output.

#### Why it works

**Invariant:** when column `i` is reached, all words agree on positions `0 … i − 1`, so `first[:i]` is a common prefix. If some word ends at `i` or differs there, no longer prefix can be common, so `first[:i]` is the longest. If the loop finishes, the whole first word is common, and nothing longer can be a prefix of it. The brute force checks the early columns again for every length; this version reads each at most once.

**Likely follow-up:** "many prefix queries on the same words?" Then build a [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md) once.

### Shortest stretch with the same degree

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/how-interviews-work/#pr-how-interviews-work-degree-of-array

The **degree** of a list is the largest number of times any value occurs in it. Return the length of the shortest contiguous part of `nums` that has the same degree as the whole list. **As a round:** use an example in which two values tie for most frequent.

#### Examples

```text
nums = [1, 2, 2, 3, 1]
=> 2
```

- 1 and 2 both occur twice. [2, 2] is shorter than the whole list.

#### Constraints

- `1 ≤ len(nums) ≤ 5 · 10⁴`
- Integers.

#### Hints

1. Which values can give a part its degree?
2. For one such value, what is the shortest part that holds all its occurrences?
3. Remember the first position and the count of each value.

#### Brute force

From every start, extend until some value has occurred often enough.

```python
from collections import Counter

def shortest_same_degree(nums):
    degree = max(Counter(nums).values())
    best = len(nums)
    for i in range(len(nums)):
        count = Counter()
        for j in range(i, len(nums)):
            count[nums[j]] += 1
            if count[nums[j]] == degree:
                best = min(best, j - i + 1)
                break
    return best
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

One pass with first positions and counts.

```python
def shortest_same_degree(nums):
    first, count = {}, {}
    degree = best = 0
    for i, x in enumerate(nums):
        first.setdefault(x, i)
        count[x] = count.get(x, 0) + 1
        length = i - first[x] + 1
        if count[x] > degree:
            degree, best = count[x], length
        elif count[x] == degree:
            best = min(best, length)
    return best
```

Time: `O(n)` expected. Space: `O(n)`.

#### Why it works

A part has the full degree `d` only if it contains all `d` occurrences of some value that occurs `d` times. The shortest such part for that value runs from its first to its last occurrence, so the answer is the smallest of these spans. In the loop, a value reaches the final degree exactly at its last occurrence, where `length` is its span. Lengths recorded for a smaller degree are overwritten as soon as the degree grows.

### Next permutation

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/how-interviews-work/#pr-how-interviews-work-next-permutation

Return the arrangement of `nums` that comes next in lexicographic (dictionary) order. If `nums` is the last arrangement, return the first (sorted) one. Use `O(1)` extra space apart from the returned copy. **As a round:** work `[1, 3, 2]` by hand before designing.

#### Examples

```text
nums = [1, 3, 2]
=> [2, 1, 3]

nums = [3, 2, 1]
=> [1, 2, 3]
```

#### Constraints

- `1 ≤ len(nums) ≤ 10⁵`
- Values may repeat.

#### Hints

1. To get the **next** arrangement, keep the longest possible prefix unchanged.
2. A suffix that never increases is already the last arrangement of its values. Find the element just before that suffix.
3. Swap it with the smallest larger value in the suffix, then reverse the suffix.

#### Brute force

List every distinct arrangement in order and take the one after `nums`.

```python
from itertools import permutations

def next_permutation(nums):
    every = sorted(set(permutations(nums)))
    i = every.index(tuple(nums))
    return list(every[(i + 1) % len(every)])
```

Time: `O(n! · n log(n!))`. Space: `O(n! · n)`.

#### Optimized solution

Find the pivot, swap, reverse the tail.

```python
def next_permutation(nums):
    a = list(nums)
    i = len(a) - 2
    while i >= 0 and a[i] >= a[i + 1]:
        i -= 1                               # a[i+1:] never increases
    if i >= 0:
        j = len(a) - 1
        while a[j] <= a[i]:
            j -= 1                           # rightmost value above the pivot
        a[i], a[j] = a[j], a[i]
    l, r = i + 1, len(a) - 1
    while l < r:
        a[l], a[r] = a[r], a[l]
        l, r = l + 1, r - 1
    return a
```

Time: `O(n)`. Space: `O(1)` extra.

#### Why it works

Let `i` be the last index with `a[i] < a[i + 1]`. The suffix after it never increases, so no rearrangement of that suffix alone is larger: position `i` must grow. It should grow as little as possible, to the smallest suffix value above `a[i]`; scanning from the right finds it. After the swap the suffix still never increases, so reversing it gives its smallest order. If no `i` exists, the whole list is the last arrangement and reversing gives the first.

Duplicates are handled by the two comparisons: `>=` skips equal neighbours, and `<=` refuses to swap equal values.

### When is everybody free?

- Level: hard
- Patterns: Intervals / sweep line, K-way merge
- On the page: https://sanoy24.github.io/dsa-academy-site/how-interviews-work/#pr-how-interviews-work-employee-free-time

`schedules[p]` lists the busy intervals `(start, end)` of person `p`, sorted and not overlapping each other. Return, in order, every gap of positive length **between** busy times in which nobody is busy. The unlimited free time before the first and after the last interval is not reported.

**As a round:** settle what happens when one interval ends exactly where another starts, and use the fact that each list is already sorted.

#### Examples

```text
schedules = [[(1, 3), (6, 7)], [(2, 4)], [(2, 5), (9, 12)]]
=> [(5, 6), (7, 9)]
```

#### Constraints

- `1 ≤ len(schedules) ≤ 50` people, up to 50 intervals each.
- `0 ≤ start < end ≤ 10⁸`
- A person may have no intervals.

#### Hints

1. Does it matter whose interval it is?
2. Walk all intervals in order of start. When is there a gap before the next one?
3. Compare the next start with the **largest end so far**, not with the previous end. The lists are sorted, so merge them instead of sorting again.

#### Brute force

Cut time at every start and end; test each piece against every interval.

```python
def free_time(schedules):
    busy = [slot for person in schedules for slot in person]
    points = sorted({p for slot in busy for p in slot})
    return [(a, b) for a, b in zip(points, points[1:])
            if not any(start <= a and b <= end for start, end in busy)]
```

Time: `O(N²)` for `N` intervals in total. Space: `O(N)`.

#### Optimized solution

Merge the sorted lists and keep the largest end seen.

```python
from heapq import merge

def free_time(schedules):
    free, busy_until = [], None
    for start, end in merge(*schedules):      # all intervals by start
        if busy_until is None:
            busy_until = end
            continue
        if start > busy_until:
            free.append((busy_until, start))
        busy_until = max(busy_until, end)
    return free
```

Time: `O(N log k)` for `k` people. Space: `O(k)` besides the output.

#### Why it works

**Invariant:** `busy_until` is the largest end among the intervals processed. The next interval has the smallest start of all that remain. If that start is later than `busy_until`, no processed interval reaches past `busy_until` and no remaining one begins before `start`, so exactly the time between them is free. If it is not later, there is no gap here. The strict `>` drops gaps of length zero.

Comparing with the **previous** end fails on `(1, 10), (2, 3), (5, 6)`: it would report (3, 5) although the first interval is still running. `heapq.merge` keeps one waiting interval per person in a heap, hence the factor `log k` instead of `log N`.

### Snake

- Level: interview
- Patterns: Data-structure design, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/how-interviews-work/#pr-how-interviews-work-snake-game

Design `SnakeGame(width, height, food)` with `move(d)`, where `d` is `U`, `D`, `L` or `R`. The snake starts as one cell at (row 0, column 0). `food` lists cells; one piece is on the board at a time, and the next appears when it is eaten. Eating makes the snake one cell longer: its tail stays where it is for that move. `move` returns the number of pieces eaten so far, or −1 if the snake leaves the board or runs into itself, which ends the game.

**As a round:** ask whether the head may enter the cell that the tail is leaving in the same move. Here it **may**.

#### Examples

```text
width = 3, height = 2, food = [(1, 2), (0, 1)], moves = "RDRULU"
=> [0, 0, 1, 1, 2, -1]
```

#### Constraints

- `1 ≤ width, height ≤ 10⁴`
- Up to `10⁴` moves.
- Food never appears on the snake.

#### Hints

1. Per move, one cell joins the snake at the head and at most one leaves at the tail. Which structure does that?
2. What else do you need? "Is this cell part of the snake?" That is a different structure.
3. Remove the tail **before** testing for a collision, unless the snake eats.

#### Brute force

Keep the body in one list, head first.

```python
STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class SnakeGame:
    def __init__(self, width, height, food):
        self.width, self.height, self.food = width, height, food
        self.body, self.eaten = [(0, 0)], 0

    def move(self, d):
        r, c = self.body[0][0] + STEP[d][0], self.body[0][1] + STEP[d][1]
        if not (0 <= r < self.height and 0 <= c < self.width):
            return -1
        if self.eaten < len(self.food) and self.food[self.eaten] == (r, c):
            self.eaten += 1
        else:
            self.body.pop()
        if (r, c) in self.body:
            return -1
        self.body.insert(0, (r, c))
        return self.eaten

def play(width, height, food, moves):
    game, out = SnakeGame(width, height, food), []
    for d in moves:
        out.append(game.move(d))
        if out[-1] == -1:
            break
    return out
```

Time: `O(s)` per move for a snake of `s` cells: the scan and the shift. Space: `O(s)`.

#### Optimized solution

A deque for the order of the cells and a set for membership.

```python
from collections import deque

STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class SnakeGame:
    def __init__(self, width, height, food):
        self.width, self.height, self.food = width, height, food
        self.body = deque([(0, 0)])            # head on the left
        self.cells = {(0, 0)}                  # the same cells, for lookup
        self.eaten = 0

    def move(self, d):
        r, c = self.body[0][0] + STEP[d][0], self.body[0][1] + STEP[d][1]
        if not (0 <= r < self.height and 0 <= c < self.width):
            return -1
        if self.eaten < len(self.food) and self.food[self.eaten] == (r, c):
            self.eaten += 1                    # grow: the tail stays
        else:
            self.cells.remove(self.body.pop())
        if (r, c) in self.cells:
            return -1
        self.body.appendleft((r, c))
        self.cells.add((r, c))
        return self.eaten

def play(width, height, food, moves):
    game, out = SnakeGame(width, height, food), []
    for d in moves:
        out.append(game.move(d))
        if out[-1] == -1:
            break
    return out
```

Time: `O(1)` expected per move. Space: `O(s)`.

#### Why it works

**Invariant** between moves: `body` lists the snake’s cells from head to tail and `cells` holds exactly the same cells. The loop needs two kinds of operation, add and remove at the ends and "is this cell occupied?". No single structure does both in constant time, so two are kept in step.

The order inside `move` follows the rule in the statement. The tail leaves first, so entering its old cell is legal; when the snake eats, the tail stays and still counts as an obstacle. A snake of four cells going round a 2 × 2 board shows the difference: every move enters the cell the tail has just left.

Next chapter: [Reading and Clarifying the Problem](https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/index.md)
