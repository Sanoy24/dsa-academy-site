---
title: "Choosing the Pattern and the Data Structure"
description: "Match the signals in a problem to the right pattern and data structure, and learn to spot the signals that mislead. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/choosing-patterns/
chapter: 95
part: "Interview Mastery"
label: Essential
prerequisites: ["brute-force-to-optimal","hash-map-patterns","two-pointers","sliding-window","heap-patterns","bfs","dp-foundations"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Choosing the Pattern and the Data Structure

Mapping problem signals to techniques.

Chapter 95 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Read the **signals** in a statement and name two or three candidate patterns.
- Check the **precondition** of a pattern before using it, and give a counterexample when it fails.
- Follow a decision procedure that works when no signal is obvious.
- Choose a data structure from the operations the algorithm needs.
- Recognise problems that need two patterns together.

**Builds on:**

- [From Brute Force to Optimal](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md): You need to find the wasted work in a brute force: the pattern is the tool that removes it.
- [Hash Map Patterns: Counting, Lookup, Grouping](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md): Lookup, counting and grouping in expected `O(1)`.
- [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md): Which discards are justified, and why sorted order is needed for them.
- [Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md): The shrink-safe and grow-safe conditions.
- [Heap Patterns: Top-K, K-Way Merge, Two Heaps](https://sanoy24.github.io/dsa-academy-site/heap-patterns/index.md): Top-k, k-way merge and best-available.
- [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md): Fewest steps in an unweighted graph, including graphs of states.
- [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md): State, transition and the difference between greedy and DP.

## Introduction

A doctor hears "headache and fever" and thinks of several illnesses, then asks the question or orders the test that separates them. A good one never treats the first guess before checking it.

A **pattern** is a reusable way of organising a solution: a sliding window, a heap of the best k, a BFS over states. A **signal** is a feature of a statement that suggests one. Signals are symptoms, not diagnoses. Each pattern works only when a **precondition** holds, and interview problems are often built so that the obvious signal is the wrong one.

**Predict:** "Find the longest subarray with sum at most k." The numbers may be negative. Does the standard sliding window work: yes or no?

**Answer:** no. **No.** With a negative number, a window that is too large in sum can become valid again by growing, so dropping its left end may lose the answer. "Longest subarray" was the signal; non-negative values were the precondition.

## A decision procedure

1. **What is asked?** A count, a best value, yes/no, one construction, all constructions, or a class with operations.
2. **What is the input?** Array, string, intervals, grid, tree, graph, stream, one number.
3. **What cost do the limits allow?** ([the table](https://sanoy24.github.io/dsa-academy-site/understanding-the-problem/index.md))
4. **What does the brute force waste?** ([the method](https://sanoy24.github.io/dsa-academy-site/brute-force-to-optimal/index.md))
5. **Which signals match?** Name two or three candidates, not one.
6. **Check each precondition.** Say it in a sentence; try to break it with a small input.
7. **Trace the survivor** on the example before writing code.

Step 6 is the one that gets skipped. A pattern whose precondition fails does not crash: it returns a plausible wrong answer.

| Asked for | First candidates |
| --- | --- |
| all subsets, orderings, placements | [backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md) |
| number of ways | [DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md), [counting](https://sanoy24.github.io/dsa-academy-site/combinatorics/index.md) |
| best value over sequences of choices | DP, or [greedy](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) with a proof |
| fewest moves | [BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md); [Dijkstra](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) if moves have weights |
| smallest value that is large enough | [binary search on the answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md) |
| a class with fast operations | [design](https://sanoy24.github.io/dsa-academy-site/data-structure-design/index.md) |

## Signals: arrays, strings and intervals

| Signal | Pattern | Precondition |
| --- | --- | --- |
| seen before, partner, frequency, group | [hash map](https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/index.md) | only equality matters, not order |
| pair or triple in sorted data; in-place partition | [two pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) | each move rules candidates out |
| longest or shortest contiguous piece | [sliding window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md) | validity is monotone as the window grows or shrinks |
| many range sums; subarray sum equals k | [prefix sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) | the quantity can be undone by subtraction |
| many range increments, one read | [difference array](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) | reads come after all updates |
| range queries mixed with updates | [Fenwick](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md) or [segment tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) | an associative combine |
| sorted or rotated; first position where… | [binary search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md) | false … false, true … true |
| minimise a maximum; maximise a minimum | [search on the answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md) | feasibility is monotone |
| next greater or smaller element | [monotonic stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md) | dominated items never matter again |
| max or min of every window | [monotonic queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) | items leave in arrival order |
| overlaps, meetings, merging ranges | [intervals](https://sanoy24.github.io/dsa-academy-site/intervals/index.md) | a sort order by start or end |
| k largest, k closest, k most frequent | [heap](https://sanoy24.github.io/dsa-academy-site/heap-patterns/index.md) | k well below n, or a stream |
| merge k sorted sources; running median | [heaps](https://sanoy24.github.io/dsa-academy-site/heap-patterns/index.md) | only the extremes are needed |
| a value among 1…n, or a repeating sequence | [fast and slow](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md) | each value has one successor |
| pairs cancel; subsets as masks | [bits](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md) | small universe or XOR structure |
| find a pattern in a text; repeats | [KMP, Z](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md) | exact matching |
| primes, divisors, remainders | [number theory](https://sanoy24.github.io/dsa-academy-site/gcd-and-primes/index.md) | integer structure |

## Signals: lists, stacks, trees, graphs and DP

| Signal | Pattern | Precondition |
| --- | --- | --- |
| reverse, reorder or merge nodes | [linked-list surgery](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md) | keep a reference before rewiring |
| matching, nesting, undo, expressions | [stack](https://sanoy24.github.io/dsa-academy-site/stacks/index.md) | last opened is first closed |
| grid with neighbours, spiral, rotate | [matrix traversal](https://sanoy24.github.io/dsa-academy-site/matrices/index.md) | bounds checked |
| depths, paths, levels of a tree | [DFS or BFS](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md) | none beyond being a tree |
| ordered tree: validate, k-th, ancestor | [BST property](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md) | the tree really is a BST |
| prefixes, autocomplete, many words | [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md) | queries share prefixes |
| islands, components, explore all | [graph DFS](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) | mark visited vertices |
| fewest steps, unweighted | [BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) | every move costs the same |
| cheapest route | [Dijkstra](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) | no negative weights |
| prerequisites, build order | [topological sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md) | directed; a cycle means impossible |
| groups that keep merging | [union-find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) | edges are added, never removed |
| choices along a sequence | [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md) | the state captures the past |
| grid paths; two sequences | [2D DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md), [string DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md) | two indices are enough |
| modes: holding, cooling down | [state-machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) | few modes |
| capacity or target sum | [knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) | capacity small enough to tabulate |
| split or merge a range | [interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md) | pieces solve independently |
| best value on a tree | [tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md) | children combine independently |
| n about 20, a set of used items | [bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md) | only the set matters, not the order |

## False signals

### "Longest subarray" is not enough for a window

The window drops the left end when the condition fails. That is justified only if no longer window starting there could become valid. With negative numbers it can: in `[5, −4]` with sum at most 1, the window `[5]` is invalid but `[5, −4]` is valid. Use [prefix sums](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) instead (Listing 1).

### "Take the best now" is not a proof

```text
array: [1, 3, 4]
highlighted indexes: 2
```

Making 6 from these coins: greedy takes 4 + 1 + 1 (three coins); 3 + 3 uses two.

[Greedy](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) needs a greedy-choice property, shown by an exchange argument. If you cannot argue it, and a small input breaks it, evaluate all choices with [DP](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md).

### "Two numbers" does not mean two pointers

Moving a pointer throws a value away for good. In sorted data that is justified: if `a[l] + a[r]` is too small, `a[l]` is too small even with the largest remaining partner. In unsorted data `a[r]` is not the largest remaining value, so nothing is justified.

> **A small input where it fails**
>
> `[9, 1, 3, 5]`, target 4. 9 + 5 = 14 is too big, so the right pointer moves; then 9 + 3 and 9 + 1, still too big. The pointers meet on the 9 and 1 + 3 is never examined. The function answers "no pair", which is wrong.

Sorting repairs the argument but destroys the original positions. If indices are asked for, a hash map is the better tool.

### More traps

| Signal | Why it misleads | What separates them |
| --- | --- | --- |
| "minimum steps" → BFS | moves have different costs | weights → Dijkstra |
| "sorted" → binary search | what you search for is not monotone | state the predicate |
| "subsequence" → window | items may be skipped | contiguous or not |
| "sum equals k" → window | negatives, or exact sums | prefix sums + hash map |
| "connected" → union-find | edges are deleted | process in reverse, or search again |
| "tree of choices" → memoize | the answer depends on the path taken | what must the state contain? |
| "k-th" → heap | one query, all data present | quickselect or sorting |

## Choose a structure by its operations

Do not ask "which data structure fits this problem?". Ask "which operations does my loop perform, and how often?". The answer picks the structure.

| The loop needs | Use | Cost |
| --- | --- | --- |
| is x present? count of x | `set`, `dict`, `Counter` | expected `O(1)` |
| newest first | `list` as a stack | `O(1)` amortized |
| oldest first; both ends | `deque` | `O(1)` |
| item at position i | `list` | `O(1)` |
| smallest now, with insertions | `heapq` | `O(log n)` |
| predecessor or successor, data fixed | sorted list + `bisect` | `O(log n)` |
| predecessor or successor, data changing | [balanced tree](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md) | `O(log n)` |
| merge groups, same group? | [union-find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) | near `O(1)` amortized |
| range sum with updates | [Fenwick tree](https://sanoy24.github.io/dsa-academy-site/fenwick-trees/index.md) | `O(log n)` |
| range min with updates | [segment tree](https://sanoy24.github.io/dsa-academy-site/segment-trees/index.md) | `O(log n)` |
| words with a given prefix | [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md) | `O(length)` |
| move a known item to the front | doubly linked list + dict | `O(1)` |

Python has no built-in balanced search tree. In an interview you may say "I would use a sorted container here", or use `bisect.insort`, stating that insertion into a list is `O(n)`, though fast in practice for moderate sizes.

## When one pattern is not enough

Harder problems use one pattern to set up another. Common pairs:

| Combination | Division of labour | Example |
| --- | --- | --- |
| sort + heap | sort fixes one quantity; the heap optimises the other | best team by speed and efficiency |
| binary search + BFS/DFS | the search guesses a limit; the traversal tests it | lowest water level to cross a grid |
| prefix sums + binary search | turn sums into differences, then search them | longest stretch with sum at most k |
| complement + window | what you remove is at the ends; what stays is a window | fewest removals from the ends |
| hash map + linked list | find by key; keep an order | LRU cache |

> **Turn the question around**
>
> If the direct form fits no pattern, restate it: count the bad instead of the good; keep the middle instead of removing the ends; fix the minimum and maximise the rest; guess the answer and check it; process deletions backwards as insertions.

And when nothing matches: return to the brute force. Patterns are shortcuts to the method, not a replacement for it.

## See it

```text
≥ 0 window
± sum prefix
1 cost BFS
costs Dijk.
```

The precondition picks between neighbours: non-negative values allow a window, signed values need prefix sums; equal move costs allow BFS, unequal ones need Dijkstra.

```text
array: [5, -4, 2]
highlighted indexes: 0
```

Sum at most 3: [5] is invalid, but growing it to [5, −4, 2] makes it valid. No window can know this when it drops the 5.

## The code

### Listing 1: A window on negative numbers, and the right tool

```python
from bisect import bisect_left

def by_window(a, k):                 # correct only if every item is >= 0
    best = total = left = 0
    for right, x in enumerate(a):
        total += x
        while total > k and left <= right:
            total -= a[left]
            left += 1
        best = max(best, right - left + 1)
    return best

def by_prefix(a, k):                 # correct for any signs
    best, total, highs = 0, 0, [0]   # highs[i] = largest prefix sum up to i
    for j, x in enumerate(a, 1):
        total += x
        highs.append(max(highs[-1], total))
        i = bisect_left(highs, total - k)
        best = max(best, j - i)
    return best

print(by_window([5, -4, 2], 3))  # 2
print(by_prefix([5, -4, 2], 3))  # 3
```

- Lines 3–11: The usual longest-window template. It silently returns 2 where the whole list qualifies.
- Lines 14–17: A subarray `(i, j]` has sum `P[j] − P[i]` ≤ k exactly when `P[i] ≥ P[j] − k`. The running maximum of the prefixes never decreases, so it can be binary searched.
- Lines 18–19: The first `i` whose running maximum reaches the threshold is the first `i` whose own prefix does: the longest subarray ending at `j`.

### Listing 2: Greedy against DP

```python
def greedy(coins, amount):
    used = 0
    for c in sorted(coins, reverse=True):
        take = amount // c
        used += take
        amount -= take * c
    return used if amount == 0 else -1

def fewest(coins, amount):
    best = [0] + [None] * amount
    for v in range(1, amount + 1):
        options = [best[v - c] for c in coins if c <= v and best[v - c] is not None]
        best[v] = 1 + min(options) if options else None
    return -1 if best[amount] is None else best[amount]

print(greedy([1, 3, 4], 6), fewest([1, 3, 4], 6))  # 3 2
print(greedy([3, 4], 6), fewest([3, 4], 6))        # -1 2
```

- Lines 3–6: Takes as many of the largest coin as possible and never reconsiders.
- Lines 10–13: `best[v]` tries every last coin.
- Lines 16–17: Greedy can be not only worse but report that no solution exists.

### Listing 3: Two pointers without sorting

```python
def has_pair_pointers(a, t):         # assumes a is sorted
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == t:
            return True
        if s < t:
            l += 1
        else:
            r -= 1
    return False

def has_pair_set(a, t):
    seen = set()
    for x in a:
        if t - x in seen:
            return True
        seen.add(x)
    return False

data = [9, 1, 3, 5]
print(has_pair_pointers(data, 4))          # False
print(has_pair_pointers(sorted(data), 4))  # True
print(has_pair_set(data, 4))               # True
```

- Lines 1–11: Moving `l` or `r` claims that the dropped item cannot take part in any pair, which is true only in sorted order.
- Lines 13–19: The set needs no order, at `O(n)` extra memory.

## What it costs

| Operation | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| window (non-negative items only) | – | `O(n)` | `O(1)` | Each end moves at most n times. |
| prefix maxima + binary search | – | `O(n log n)` | `O(n)` | One binary search per end. |
| greedy coins | – | `O(c log c)` | `O(c)` | Sorting the `c` coins; wrong for general coin sets. |
| DP coins | – | `O(A · c)` | `O(A)` | For each amount up to `A`, try every coin. |
| pair with a set | `O(n)` | – | `O(n)` | One lookup and one insert per item. |

## Worked examples

### From signal to structure

"Return the first character of a string that appears only once."

**Step 1.** Asked: one position. Input: a string. "Appears once" means counting: a frequency map.

**Step 2.** Operations needed: increment a count, then read counts in string order. A `Counter` and a second pass: `O(n)`.

**Step 3.** Precondition: only equality matters. It does.

**Takeaway:** Name the operations first; the structure follows.

### Breaking a tempting greedy

"Pick non-adjacent houses with the largest total value."

**Step 1.** Signal: "largest total", so greedy is tempting: take the biggest house first.

**Step 2.** Try to break it: [3, 4, 3]. Greedy takes 4 and blocks both neighbours: 4. Taking the ends gives 6.

```text
array: [3, 4, 3]
highlighted indexes: 0, 2
```

**Step 3.** So evaluate both choices per house: skip it, or take it plus the best two back. 1D DP.

**Takeaway:** Three items are often enough to kill a greedy rule.

### Two patterns, found by turning the question

"Delete items only from the two ends so that the deleted values sum to x, using as few deletions as possible." All values are positive.

**Step 1.** Direct form: choose how many from the left and from the right. `O(n²)` choices.

```text
array: [3, 2, 20, 1, 1, 3]
highlighted indexes: 0, 1, 3, 4, 5
```

**Step 2.** Turn it around: what **stays** is one contiguous block with sum `total − x`. Fewest deletions is the longest such block.

```text
array: [3, 2, 20, 1, 1, 3]
highlighted indexes: 2
```

**Step 3.** Precondition for a window: all values positive. Holds. `O(n)`. This is the medium problem.

**Takeaway:** When the chosen part is awkward, describe the part left over.

## Mistakes and edge cases

### Choosing from the title or one keyword

"Subarray" does not imply a window, "tree" does not imply DFS, "maximum" does not imply DP. Read the values, the limits and what is returned.

### "Every problem has exactly one pattern"

Many have several correct ones (the grid problem below has three) and some have none: simulation or a direct formula.

### Using a heavy structure out of habit

A segment tree for range sums with no updates is more code and more bugs than a prefix array. Pick the weakest structure that supports the operations you need.

### Preconditions fail on the edges

Zero and negative values, duplicates, k = 0, a disconnected graph, a graph with a cycle. Check which of these the statement allows before committing.

### Announcing a pattern without a reason

"This is sliding window" invites "why?". Say: "Every value is positive, so extending only raises the sum; therefore once a window is too big, its left end can be dropped for good."

## Summary

- **Procedure:** what is asked, what the input is, what cost fits, what is wasted, which signals, **which precondition**, trace.
- **Window** needs monotone validity; negatives break sum windows: use prefix sums.
- **Greedy** needs an exchange argument; a 3–4 item input often breaks a false one.
- **Two pointers** need order that justifies each discard; **BFS** needs equal costs.
- **Structures** follow from operations.
- **Turn the question around:** complement, fix the minimum, guess and check, reverse time.

### Templates

#### Before committing to a pattern

```text
Window     : does invalid stay invalid when the window grows?
Two ptrs   : which items does this move rule out, and why?
Bin search : what is the predicate, and is it monotone?
Greedy     : can any optimum be changed to include my choice?
BFS        : do all moves cost the same?
DP         : does equal state mean equal future?
Heap       : do I need only the best one, repeatedly?
```

## Practice problems

### How many have a successor?

- Level: beginner
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/choosing-patterns/#pr-choosing-patterns-count-successors

Count the elements `x` of `arr` for which `x + 1` also appears in `arr`. Duplicates count separately. Before coding, name the operation the loop needs.

#### Examples

```text
arr = [1, 1, 3, 5, 5, 6, 2]
=> 5
```

- Both 1s (2 is present), the 2 (3 is present) and both 5s (6 is present).

#### Constraints

- `0 ≤ len(arr) ≤ 10⁵`
- Integers.

#### Hints

1. The loop asks one question for each element. Which?
2. Membership in a list costs `O(n)`.
3. Build a set once.

#### Brute force

Test membership in the list.

```python
def count_successors(arr):
    return sum(1 for x in arr if x + 1 in arr)
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Test membership in a set.

```python
def count_successors(arr):
    present = set(arr)
    return sum(1 for x in arr if x + 1 in present)
```

Time: `O(n)` expected. Space: `O(n)`.

#### Why it works

The set answers the same yes/no question as the list, in expected constant time. Iterating over `arr`, not over the set, keeps duplicates counted separately. Sorting and comparing neighbouring distinct values is the alternative when memory is tight and the input may be reordered.

### All pairs with the smallest difference

- Level: easy
- Patterns: Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/choosing-patterns/#pr-choosing-patterns-closest-pairs

The values in `nums` are distinct. Return every pair `[a, b]` with `a < b` whose difference `b − a` is the smallest possible, in ascending order.

#### Examples

```text
nums = [4, 2, 1, 3]
=> [[1, 2], [2, 3], [3, 4]]
```

#### Constraints

- `2 ≤ len(nums) ≤ 10⁵`
- `−10⁹ ≤ nums[i] ≤ 10⁹`, distinct.

#### Hints

1. Comparing all pairs is `O(n²)`.
2. After sorting, where must the closest partner of a value be?
3. Only neighbours can achieve the minimum.

#### Brute force

Compute every difference.

```python
def closest_pairs(nums):
    pairs = [sorted((a, b)) for i, a in enumerate(nums) for b in nums[i + 1:]]
    gap = min(b - a for a, b in pairs)
    return sorted(p for p in pairs if p[1] - p[0] == gap)
```

Time: `O(n² log n)` worst case. Space: `O(n²)`.

#### Optimized solution

Sort, then look at neighbours only.

```python
def closest_pairs(nums):
    a = sorted(nums)
    gap = min(y - x for x, y in zip(a, a[1:]))
    return [[x, y] for x, y in zip(a, a[1:]) if y - x == gap]
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

If `x < z < y` then `z − x` and `y − z` are both smaller than `y − x`. So a pair that is not adjacent in sorted order can never have the smallest difference. The neighbours are visited in ascending order, so the output is already sorted. A hash map would not help: the question is about **closeness**, which needs order, not equality.

### Fewest removals from the ends

- Level: medium
- Patterns: Sliding window, Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/choosing-patterns/#pr-choosing-patterns-reduce-from-ends

In one operation remove the first or last element of `nums` and subtract it from `x`. Return the fewest operations that make `x` exactly 0, or −1.

#### Examples

```text
nums = [3, 2, 20, 1, 1, 3], x = 10
=> 5

nums = [5, 6, 7], x = 4
=> -1
```

#### Constraints

- `1 ≤ len(nums) ≤ 10⁵`
- `1 ≤ nums[i] ≤ 10⁴`
- `1 ≤ x ≤ 10⁹`

#### Hints

1. Taking the larger end first is a greedy rule. Find an input that breaks it.
2. What is left after the removals?
3. Find the longest subarray with sum `sum(nums) − x`. All values are positive.

#### Brute force

Try every number of removals from the left and from the right.

```python
def min_removals(nums, x):
    n = len(nums)
    best = -1
    for left in range(n + 1):
        for right in range(n - left + 1):
            if sum(nums[:left]) + sum(nums[n - right:]) == x:
                if best == -1 or left + right < best:
                    best = left + right
    return best
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Keep the longest middle block instead.

```python
def min_removals(nums, x):
    target = sum(nums) - x
    if target < 0:
        return -1
    longest, total, left = -1, 0, 0
    for right, value in enumerate(nums):
        total += value
        while total > target:
            total -= nums[left]
            left += 1
        if total == target:
            longest = max(longest, right - left + 1)
    return -1 if longest == -1 else len(nums) - longest
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Removing a prefix and a suffix leaves one contiguous block, and every block can be left this way, so the choices correspond one to one. The removed sum is `x` exactly when the block sums to `target`, and fewer removals means a longer block. Because values are positive, a window with a sum above `target` cannot be repaired by growing, so shrinking is safe; after shrinking, `left` is the smallest start whose sum is not above `target`. With `target` = 0 the empty block has length 0, meaning remove everything.

### The best team of at most k

- Level: hard
- Patterns: Sort first, Top-K with a heap, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/choosing-patterns/#pr-choosing-patterns-team-performance

Engineer `i` has `speed[i]` and `efficiency[i]`. A team’s performance is the sum of its speeds times the **smallest** efficiency in it. Return the best performance of a team of 1 to `k` engineers.

#### Examples

```text
speed = [2, 10, 3, 1, 5, 8], efficiency = [5, 4, 3, 9, 7, 2], k = 2
=> 60
```

- Speeds 10 and 5, smallest efficiency 4: 15 · 4.

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁵`
- `1 ≤ speed[i] ≤ 10⁵`
- `1 ≤ efficiency[i] ≤ 10⁸`

#### Hints

1. The minimum is awkward. Can you fix it first?
2. Sort by efficiency, highest first. When you stand at engineer `i`, who may join a team whose minimum is theirs?
3. Among those, take the fastest. Keep them in a min-heap of size at most `k`.

#### Brute force

Every team of size 1 to k.

```python
from itertools import combinations

def max_performance(speed, efficiency, k):
    people = list(zip(speed, efficiency))
    return max(sum(s for s, _ in team) * min(e for _, e in team)
               for size in range(1, k + 1)
               for team in combinations(people, size))
```

Time: exponential: all teams up to size k. Space: `O(n)`.

#### Optimized solution

Fix the minimum efficiency by sorting; keep the k largest speeds.

```python
from heapq import heappop, heappush

def max_performance(speed, efficiency, k):
    heap, total, best = [], 0, 0
    for e, s in sorted(zip(efficiency, speed), reverse=True):
        heappush(heap, s)
        total += s
        if len(heap) > k:
            total -= heappop(heap)          # drop the slowest
        best = max(best, total * e)
    return best
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

Take an optimal team and let `m` be its member that comes **last** in the sorted order; `m` has the smallest efficiency. All members are among the engineers processed up to `m`. At that moment the heap holds the up to `k` largest speeds processed, so `total` is at least the team’s speed, and every one of them has efficiency at least that of `m`. So `total · e` is at least the optimum.

It is never more than the optimum: the heap is a real team of at most `k` whose minimum efficiency is at least `e`, even if `m` itself was just dropped, so its true performance is at least `total · e`. Hence the maximum of these values equals the best.

### Swim across as the water rises

- Level: interview
- Patterns: Weighted shortest path, Binary search on answer, Union-Find
- On the page: https://sanoy24.github.io/dsa-academy-site/choosing-patterns/#pr-choosing-patterns-rising-water

At time `t` you may stand on any cell of the square `grid` with height at most `t`, and move freely between adjacent such cells. Return the earliest `t` at which you can travel from the top-left to the bottom-right cell. Name at least two different patterns before choosing.

#### Examples

```text
grid = [[0, 2], [1, 3]]
=> 3
```

#### Constraints

- `1 ≤ n ≤ 200` for an `n × n` grid
- `0 ≤ height < 10⁶`

#### Hints

1. For a fixed `t`, how would you test reachability?
2. If you can cross at time `t`, you can at any later time. What does that allow?
3. Or grow the reachable region, always adding the lowest boundary cell, and track the largest height used.

#### Brute force

Raise `t` one unit at a time and search the grid.

```python
def earliest_time(grid):
    n = len(grid)

    def crosses(t):
        if grid[0][0] > t:
            return False
        stack, seen = [(0, 0)], {(0, 0)}
        while stack:
            r, c = stack.pop()
            if r == c == n - 1:
                return True
            for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= x < n and 0 <= y < n and (x, y) not in seen and grid[x][y] <= t:
                    seen.add((x, y))
                    stack.append((x, y))
        return False

    t = 0
    while not crosses(t):
        t += 1
    return t
```

Time: `O(T · n²)` for answer `T`. Space: `O(n²)`.

#### Optimized solution

Best-first search: always expand the lowest reachable cell.

```python
from heapq import heappop, heappush

def earliest_time(grid):
    n = len(grid)
    heap, seen, t = [(grid[0][0], 0, 0)], {(0, 0)}, 0
    while heap:
        h, r, c = heappop(heap)
        t = max(t, h)
        if r == c == n - 1:
            return t
        for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= x < n and 0 <= y < n and (x, y) not in seen:
                seen.add((x, y))
                heappush(heap, (grid[x][y], x, y))
```

Time: `O(n² log n)`. Space: `O(n²)`.

#### Why it works

The heap holds the unexpanded neighbours of the expanded region. When the lowest of them is higher than `t`, every way out of the cells reachable at level `t` passes through a cell at least that high, so raising `t` to it is forced. Therefore `t` is never larger than necessary, and when the target is popped the path found uses only heights up to `t`. This is [Dijkstra](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) with "highest cell on the path" as the path cost.

**Alternatives:** [binary search](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md) on `t` with a DFS, `O(n² log T)`, since reachability is monotone in `t`; or add cells in height order to a [union-find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) until the corners connect, `O(n² log n)` for the sort.

Next chapter: [Designing Data Structures: LRU, Min Stack and More](https://sanoy24.github.io/dsa-academy-site/data-structure-design/index.md)
