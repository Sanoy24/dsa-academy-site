---
title: "Recognizing DP Problems"
description: "Signals that a problem needs DP, how far to trust them, and a decision procedure that separates DP from greedy and graphs. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/
chapter: 80
part: "Dynamic Programming"
label: Essential
prerequisites: ["knapsack","lis","string-dp","tree-dp","dp-state-machine"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Recognizing DP Problems

Signals, a decision procedure and the main DP families side by side.

Chapter 80 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Apply a fixed **decision procedure** to a new problem: question type, decisions, state, overlap, cycles, greedy check, budget.
- Read the **signals** in a statement that suggest DP, and know which of them are unreliable on their own.
- Separate DP from **greedy**, **backtracking**, **graph search** and other techniques by comparing twin problems that differ in one detail.
- Infer the target complexity, and often the state, from the **constraints**.
- Map a problem shape to a **DP family** and to the chapter that teaches it.
- Spot problems that look like DP but have a simpler or a different solution, and DP problems that do not look like DP.

**Builds on:**

- [Knapsack Problems](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md): Items under a budget, and why greedy by ratio fails for whole items.
- [Longest Increasing Subsequence](https://sanoy24.github.io/dsa-academy-site/lis/index.md): The "best chain ending at `i`" state and the sort-then-chain idea.
- [String DP: LCS, Edit Distance, Palindromes](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md): Two-index states over prefixes of two sequences.
- [Tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md): States attached to the vertices of a tree, combined from the children.
- [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md): A position plus a small mode.

## Introduction

A doctor does not try every treatment in turn. They ask a few questions in a fixed order, and each answer removes whole groups of explanations: "How long have you had it? Does it hurt when you press here?" Only then do they choose a treatment. The questions are simple, but the order matters, and an experienced doctor also knows which symptoms mislead.

In an interview nobody tells you "this is a knapsack". You see a story about ice cream, robots or stones, and the first five minutes decide the rest. The previous chapters taught the treatments. This one teaches the diagnosis: which questions to ask, in which order, and which look-alikes to rule out. You will classify many problems **before** writing any code, because choosing the wrong technique costs far more time than writing the right one.

## The decision procedure

Work through seven questions. Each has a possible exit to another technique.

If you pass all seven, write the recurrence.

| Ask | If the answer is … | then |
| --- | --- | --- |
| 1. What is asked? | every solution, listed | [backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md): the output itself is exponential |
|  | best value, number of ways, or possible? | continue |
| 2. What are the decisions, in what order? | no order you can fix | sort first, or think of sets, intervals or graphs |
| 3. What do the remaining decisions need to know? | the entire history | backtracking, or a mask if `n ≤ 20` |
|  | a few small facts | that is the state |
| 4. Do different histories meet in one state? | never | plain recursion or divide and conquer |
| 5. Can a state be reached again from itself? | yes | graph search: BFS, 0-1 BFS or Dijkstra |
| 6. Is one choice provably safe? | yes, with a proof | [greedy](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) |
| 7. States × transitions within budget? | no | smaller state or faster transition |

**Why this order.** Question 1 is free and removes a whole category. Questions 2 and 3 produce the state, which is needed anyway. Question 5 comes before the greedy check because a cycle makes the recurrence meaningless, not just slow. Question 6 comes late on purpose: a greedy idea is easy to have and hard to prove, and with the recurrence in hand you own a correct reference to test it against.

> **What questions 3 and 4 really test**
>
> They are the two conditions of [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md). "The remaining decisions need only the state" gives **optimal substructure**: the best completion does not depend on how the state was reached. "Different histories meet" is **overlapping subproblems**. Without the first, DP is wrong; without the second it is merely pointless.

## Signals in the statement, and how far to trust them

| Signal | Suggests | Trust |
| --- | --- | --- |
| "number of ways", often "modulo `10⁹ + 7`" | counting DP | high; sometimes a formula |
| "minimum/maximum" + a sequence of choices | DP or greedy | medium: do question 6 |
| "is it possible to …" with sums or splits | feasibility DP | medium |
| "subsequence" | DP over prefixes or endings | high |
| "subarray", "substring" | window, prefix sums, Kadane | low for a table DP |
| two strings or two sequences | two-index DP | high |
| "both players play optimally" | game DP (or a formula) | high |
| "at most `k` times", "cooldown" | an extra dimension or mode | high |
| "print all", "return every" | backtracking | high (not DP) |
| "fewest moves/steps" between configurations | BFS | high (not DP) if moves are reversible |

The strongest signal is not a word but a structure: **a choice now changes which choices are available or what they cost later**, and the change can be described by something small. If a choice has no later effect, take the best one now (greedy). If the effect cannot be summarised, search.

**Predict:** "Return all ways to split a string into dictionary words." One word: which technique produces the output?

**Answer:** backtracking. The list itself can be exponentially long, so backtracking generates it. A DP that answers "can this suffix be split?" is still useful to prune dead ends. If the question were "how many ways", DP alone would do.

## Twin problems: one changed word, another algorithm

Comparing near-identical statements is the best training, because it isolates the detail that decides.

| Story | Version A | Version B |
| --- | --- | --- |
| Buy items with a budget | most **items** → greedy, cheapest first | most **value** → [knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) |
| Cross a grid of costs | only right/down → [grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md) | all four directions → [Dijkstra](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md) |
| Choose compatible meetings | most meetings → greedy by end | most value → DP over sorted ends |
| Merge piles two at a time | any two piles → Huffman (greedy) | only neighbours → [interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md) |
| Reach a sum | **contiguous** positives → sliding window | any **subset** → subset-sum DP |
| Permutations with a rule | list them → backtracking | count them, `n ≤ 20` → [bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md) |
| Take weight from goods | fractions allowed → greedy by ratio | whole items → knapsack |

**Greedy versus DP.** Both make a sequence of choices. Greedy commits to one choice without looking at the rest and needs a proof (an exchange or stays-ahead argument, see [Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)). DP evaluates all choices. In doubt, DP is the safe option, because it needs no such proof.

> **Cheapest first stops working when values appear**
>
> With costs 1, 2 and 4 and budget 4, cheapest first buys two items (cost 3). That is the maximum **number**. Give the items values 1, 2 and 9: cheapest first collects 3, but the single item of cost 4 is worth 9. In version A an exchange proof works because all items count the same; values destroy it.

**Backtracking versus DP.** Both explore choices recursively. Write the recursion and look at its arguments: if the result depends only on a small argument list, add a cache and the backtracking **becomes** DP. If the function needs the whole partial solution (a board, a path), it stays backtracking.

**Graph search versus DP.** Both have states and transitions. DP needs an order in which every state is final before it is used. A move that can be undone (step left after stepping right, +1 after −1) creates a cycle, and then there is no order. BFS and Dijkstra find a correct order while running: by distance.

## The cycle check

Look for a quantity that **strictly increases** (or decreases) with every transition: the index, the remaining amount, the length of the interval, the number of chosen items. If there is one, the state graph is a DAG and DP works. If you cannot name one, suspect a cycle.

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5
1 -> 0
0 -> 5
5 -> 4
4 -> 3
3 -> 2
1 -> 2
2 -> 4
highlighted nodes: 1, 2, 4, 3
```

A machine shows a value mod 6. Buttons: +5 and ×2. (Left out for readability: 2 → 1, 3 → 0, 4 → 2 and 0 → 0.) The circle 2 → 4 → 3 → 2 shows that "fewest presses" has no DP order. Shortest route from 1 to 3: 1 → 2 → 4 → 3.

> **Memoizing a cyclic state graph**
>
> Fewest presses from 1 to 3 on this machine. A memoized DFS that marks states in progress as "infinite" returns 4; BFS returns 3. The DFS first follows 1 → 0 → 5 → 4. While 1 and 4 are unfinished it evaluates 2, whose two moves lead exactly to 1 and 4, so it stores "infinite" for 2. Back at 1, the route through 2 looks impossible, although it is the best one. Memoization is exact only on a DAG.

**Repairs.** (a) Use BFS for unit costs or Dijkstra for non-negative costs. (b) Add a counter that grows, such as "moves used so far", to the state: that is DP again, with more states ([Bellman-Ford](https://sanoy24.github.io/dsa-academy-site/bellman-ford/index.md) and "ways to stay in place" do this). It is the right choice when the number of moves is **given**. (c) For expected values, solve linear equations ([Advanced DP](https://sanoy24.github.io/dsa-academy-site/advanced-dp/index.md)).

## Reading the target complexity from the constraints

Constraints are chosen so that the intended solution passes and the obvious slower one does not. They are a strong hint about the state. A rough budget is `10⁷` to `10⁸` simple steps for compiled languages and about `10⁷` for CPython, which did about 4.3 million simple DP updates per second in [Designing States](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md).

| Constraint | Affordable | Typical state |
| --- | --- | --- |
| `n ≤ 12` | `n!`, `3ⁿ` | permutations, submasks: brute force is fine |
| `n ≤ 20` | `2ⁿ · n` | a set of used items (bitmask) |
| `n ≤ 40` | `2^(n/2)` | not a DP: meet in the middle |
| `n ≤ 100` to `500` | `n³` | intervals `[i, j]` with a split; all pairs |
| `n ≤ 5000` | `n²` | two indices, or one index with a scan |
| `n ≤ 10⁵` or more | `n log n`, `n` | one index with `O(1)` or `O(log n)` transition; or greedy |
| sum or capacity `≤ 10⁴ … 10⁵` | `n · W` | the amount is a dimension (knapsack) |
| a value up to `10⁹ … 10¹⁸` | `log` | digits, matrix power, formula; never a table over the value |
| grid `≤ 300 × 300` plus small `k` | `r · c · k` | position and a counter |

**Use every number.** An unusual small limit names a dimension. "At most `k ≤ 10` removals", "colours `≤ 20`", "digits only": each is a state component waiting to be used. If your solution ignores a constraint, ask why it was given.

**Limits of the hint.** Small constraints may only mean that the authors were generous. And `n ≤ 1000` does not prove that `n²` is needed; a linear greedy also passes. Constraints rule techniques **out** more reliably than they rule them in.

**Predict:** You must choose a subset of `n ≤ 200` items with total weight at most `W ≤ 10⁹`, and values `≤ 50` each. A table over weight is impossible. What can index the table besides the item? (one word)

**Answer:** value. Total value is at most 200 · 50 = 10,000. Let the state be (item, value) and store the **smallest weight** that reaches it: about 2 million updates. Swapping what is stored and what is indexed is a standard move when one quantity is huge.

## From problem shape to DP family

Once DP is likely, find the family by asking "what does a partial solution look like?".

| Partial solution | State | Family |
| --- | --- | --- |
| a prefix of one sequence | `f(i)` | [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md) |
| a prefix, plus a mode | `f(i, mode)` | [State-machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) |
| a chain ending at an element | best ending at `i` | [LIS](https://sanoy24.github.io/dsa-academy-site/lis/index.md) |
| a cell of a grid | `f(r, c)` | [Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md) |
| prefixes of two sequences | `f(i, j)` | [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md) |
| chosen items and a budget | `f(i, amount)` | [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) |
| a prefix cut into `k` groups | `f(k, i)` + last cut | 1D DP with layers; [faster](https://sanoy24.github.io/dsa-academy-site/advanced-dp/index.md) |
| a contiguous range | `f(i, j)` by length | [Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md) |
| a subtree | `f(v, choice)` | [Tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md) |
| a set of used items | `f(mask, …)` | [Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md) |
| a prefix of digits below a bound | `f(pos, tight, …)` | [Digit DP](https://sanoy24.github.io/dsa-academy-site/digit-dp/index.md) |
| a vertex of a DAG | `f(v)` | [DP on a DAG](https://sanoy24.github.io/dsa-academy-site/advanced-dp/index.md) |
| allowed intermediate vertices | `f(k, i, j)` | [Floyd-Warshall](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md) |
| a position in a game | best margin for the player to move | game DP: this chapter |

**Families combine.** "Shortest path visiting all rooms with at most two keys" is a position plus a mask. Name the parts and multiply the sizes.

**Games.** When two players alternate and both play optimally, store the best **difference** (player to move minus opponent) from each position. After my move the opponent faces a position worth `f(next)` to them, so it is worth `−f(next)` to me:

```text
f(position) = max over moves of ( gain(move) − f(position after the move) )
```

One function serves both players because the roles are symmetric.

## It looks like DP, but …

- **A greedy proof exists.** Most ice cream bars for your money; fewest jumps to the end of an array; most meetings in one room. The DP is correct but too slow for `n = 10⁵`.
- **The states form a cycle.** Fewest moves on a board, fewest operations with an "undo" among them. BFS or Dijkstra.
- **The answer has a closed form.** Paths in an empty grid are `C(r + c − 2, r − 1)`. Splitting `n` into a sum with maximum product uses mostly 3s (coding exercise 1). DP on small cases is a good way to **discover** such a formula.
- **"Minimise the largest part."** Splitting an array into `k` parts with the smallest maximum sum has a correct `O(k n²)` DP. [Binary search on the answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md) needs only `O(n log S)`.
- **Contiguous and monotone.** "Shortest subarray with sum at least `t`" with positive numbers is a sliding window.
- **No overlap.** In a balanced divide and conquer, every subproblem is different, so a cache never hits.

> **A slower DP is not a failure**
>
> For the first and fourth type, the DP is correct. State it, compare its cost with the constraints, and then improve. It also serves as the oracle for a greedy you are not sure about.

**The reverse: it does not look like DP, but it is.**

- **Assign + or − to numbers** to reach a target: a subset-sum in disguise ([Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md)).
- **Scheduling jobs over days** with a cost per day: cutting a prefix into groups (problem 5).
- **Two optimal players:** a DP over positions with alternating signs (problem 6).
- **Stacking boxes** in three dimensions: sort, then a longest-chain DP (mastery challenge).
- **"Longest subsequence" that a greedy seems to solve:** without a proof, the table is safer.

## The first five minutes of an interview

1. **Restate** the problem with a small example, and ask for the constraints if they are missing.
2. **Classify aloud:** "We want a maximum over a sequence of choices. A choice affects later costs only through the last column. That suggests DP over (row, column)."
3. **Rule out the neighbours:** one sentence each on greedy (with a counterexample if you have one) and graph search ("rows only increase, so there is no cycle").
4. **Write the recurrence** in words and symbols: state, transition, base, answer.
5. **Compute the cost** and compare it with the constraints. Improve the transition only now.
6. **Code**, then trace the small example.

If you are stuck at step 2, write the brute-force recursion. Its arguments are the candidates for the state, and removing arguments that never influence the result is exactly state design. The recursion with a cache is already an acceptable solution in most interviews.

**Checking a greedy in one minute.** Try inputs with two or three elements in which the locally best choice blocks something better: one big item against two small ones, a cheap step before an expensive one, ties. If no small counterexample appears, try to prove an exchange. If that also fails, use DP.

## Drills: classify before coding

For each statement, decide on the technique before opening the answer. Say the state or the reason, not just a name.

**Predict:** **1.** Fewest moves to turn one combination of a 5-wheel lock into another, where each move turns one wheel by one step and some combinations are forbidden. DP, greedy, backtracking or BFS?

**Answer:** bfs. Every move can be undone, so the states form cycles. Unit cost: BFS over the `10⁵` combinations.

**Predict:** **2.** `n ≤ 10⁵` children with greed factors and `m` cookies: satisfy as many children as possible. DP or greedy?

**Answer:** greedy. Sort both and give the smallest sufficient cookie to the least greedy child. An exchange argument proves it, and `10⁵` rules out a two-index table.

**Predict:** **3.** In how many ways can you climb exactly `n` steps with jumps of 1, 3 or 4, for `n ≤ 10¹⁵`? Which tool replaces the 1D table? (two words)

**Answer:** matrix exponentiation. It is a 1D counting DP with constant coefficients, but the table would need `10¹⁵` entries. A 4 × 4 matrix power takes about 50 squarings.

**Predict:** **4.** Given two DNA strings of length 2000, find the longest string that can be obtained from both by deleting characters. Which DP family? (chapter name or abbreviation)

**Answer:** lcs. Deleting characters means subsequence; two strings mean two prefix indices. `2000² = 4 · 10⁶` cells.

**Predict:** **5.** Assign 15 workers to 15 tasks with a cost table, one task each, minimum total cost. Which DP family?

**Answer:** bitmask. 15 is the hint: the state is the set of tasks already used, `2¹⁵ · 15 ≈ 5 · 10⁵` transitions. (The Hungarian algorithm handles larger sizes.)

**Predict:** **6.** A tree of `10⁵` offices: choose offices for a party so that no one attends with their direct boss, maximising total fun. Which DP family?

**Answer:** tree. For each vertex keep two values: best with the vertex and best without it. Children are independent once the choice at the parent is fixed.

**Predict:** **7.** Shortest contiguous block of a **positive** array whose sum is at least `t`, `n ≤ 10⁵`. DP or sliding window?

**Answer:** sliding window. Contiguous, and extending the block only increases the sum: the window start never moves back.

## See it

```text
tree, children indented under their parent:
all? *
  list
  few? *
    loop *
      BFS
      safe *
        GR
        DP *
    set
* = highlighted
```

The procedure as a tree. "all?": must all solutions be listed (left: backtracking)? "few?": do a few facts suffice as the state (right: set of items, or search)? "loop": can a state repeat (left: BFS/Dijkstra)? "safe": is one choice provably safe (left: GR, greedy)? What remains is DP.

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5
1 -> 0
0 -> 5
5 -> 4
4 -> 3
3 -> 2
1 -> 2
2 -> 4
highlighted nodes: 1, 2, 4, 3
```

A cyclic state graph (value mod 6, buttons +5 and ×2). No quantity grows with every move, so there is no order for a DP; BFS finds 1 → 2 → 4 → 3.

```text
 4 1 3 2
1 day 4 4 4 4
2 days · 5 7 6
highlighted (row, column): (2, 4) (1, 3)
```

Job difficulties [4, 1, 3, 2] over 2 days (problem 5). Rows are layers (number of days), columns are prefixes. 6 = first three jobs on day 1 (4) + last job on day 2 (2).

## The code

### Listing 1: Do histories meet? Counting calls and distinct states

```python
def profile(moves, start):
    """Explore the plain recursion from start. Returns (calls, distinct states)."""
    calls, seen = 0, set()
    def go(state):
        nonlocal calls
        calls += 1
        seen.add(state)
        for nxt in moves(state):
            go(nxt)
    go(start)
    return calls, len(seen)

# ways to climb 18 steps with jumps 1, 2, 3: the state is what is left
climb = lambda left: [left - j for j in (1, 2, 3) if j <= left]
print(profile(climb, 18))

# permutations of 7 items, state = the order so far / the set of used items
order = lambda used: [used + (x,) for x in range(7) if x not in used]
subset = lambda used: [used | {x} for x in range(7) if x not in used]
print(profile(order, ()), profile(subset, frozenset()))

# merge sort's subproblems never repeat
halves = lambda r: [(r[0], sum(r) // 2), (sum(r) // 2, r[1])] if r[1] - r[0] > 1 else []
print(profile(halves, (0, 64)))
# (78652, 19)
# (13700, 13700) (13700, 128)
# (127, 127)
```

- Lines 1–11: Run the brute-force recursion on a small input and count. Many calls on few states means a cache will help.
- Lines 13–15: Climbing: 78,652 calls, 19 states. A clear DP.
- Lines 17–20: The same recursion with two state designs. With the full order nothing repeats; with the set of used items, `2⁷ = 128` states. The state decides whether there is overlap.
- Lines 22–24: Divide and conquer: 127 calls, 127 different ranges. Caching gains nothing.

### Listing 2: Is the state graph a DAG?

```python
from collections import deque

def has_cycle(moves, start):
    """Can some state reachable from start be reached again from itself?"""
    GREY, BLACK = 1, 2
    colour = {start: GREY}
    stack = [(start, iter(moves(start)))]
    while stack:
        state, it = stack[-1]
        for nxt in it:
            if colour.get(nxt) == GREY:
                return True                   # an edge back into the current path
            if nxt not in colour:
                colour[nxt] = GREY
                stack.append((nxt, iter(moves(nxt))))
                break
        else:
            colour[state] = BLACK
            stack.pop()
    return False

def fewest_bfs(moves, start, target):         # right for unit costs, cycles or not
    dist = {start: 0}
    queue = deque([start])
    while queue:
        s = queue.popleft()
        if s == target:
            return dist[s]
        for nxt in moves(s):
            if nxt not in dist:
                dist[nxt] = dist[s] + 1
                queue.append(nxt)
    return -1

def fewest_memo(moves, start, target):        # wrong on cycles
    memo = {}
    def go(s):
        if s == target:
            return 0
        if s not in memo:
            memo[s] = float('inf')            # "in progress"
            memo[s] = 1 + min((go(n) for n in moves(s)), default=float('inf'))
        return memo[s]
    return go(start)

buttons = lambda v: [(v + 5) % 6, v * 2 % 6]
down = lambda n: [m for m in (n - 1, n // 2, n // 3) if 0 <= m < n]
print(has_cycle(buttons, 1), fewest_memo(buttons, 1, 3), fewest_bfs(buttons, 1, 3))
print(has_cycle(down, 100), fewest_memo(down, 100, 0), fewest_bfs(down, 100, 0))
# True 4 3
# False 5 5
```

- Lines 3–20: The three-colour DFS of [Cycle Detection](https://sanoy24.github.io/dsa-academy-site/cycle-detection/index.md), on an implicit graph given by a `moves` function. Use it on a small instance when you are unsure.
- Lines 35–44: The usual patch. On the button machine it stores a value computed while another state was unfinished.
- Lines 46–49: Every move of `down` makes the number smaller, so that graph is a DAG and both methods agree.

### Listing 3: Refute a greedy automatically

```python
from itertools import product

def first_disagreement(candidate, oracle, inputs):
    for x in inputs:
        got, want = candidate(*x), oracle(*x)
        if got != want:
            return x, got, want
    return None

def best_value(items, budget):                # oracle: DP over the budget
    best = [0] * (budget + 1)
    for cost, value in items:
        for b in range(budget, cost - 1, -1):
            best[b] = max(best[b], best[b - cost] + value)
    return best[budget]

def cheapest_first(items, budget):
    total = 0
    for cost, value in sorted(items):
        if cost <= budget:
            budget -= cost
            total += value
    return total

pairs = list(product((1, 2, 3), (1, 2, 3)))   # (cost, value)
with_values = (([a, b], w) for a in pairs for b in pairs for w in range(1, 6))
counting = (([(a, 1), (b, 1), (c, 1)], w) for a, b, c in product((1, 2, 3), repeat=3) for w in range(1, 8))
print(first_disagreement(cheapest_first, best_value, with_values))
print(first_disagreement(cheapest_first, best_value, counting))
# (([(1, 1), (1, 2)], 1), 1, 2)
# None
```

- Lines 3–8: Compare a candidate with a correct reference on all tiny inputs, in order, and return the first difference.
- Lines 25–26: With values, a two-item counterexample appears at once: two items of cost 1 with values 1 and 2, budget 1.
- Lines 27–29: With all values equal to 1 (just counting items) no difference is found. That is evidence, not a proof; the exchange argument in problem 1 is the proof.

### Listing 4: The game family: best margin for the player to move

```python
def best_margin(piles, max_take=3):
    """Players alternately take 1..max_take piles from the front. First player's margin."""
    n = len(piles)
    f = [0] * (n + 1)                         # f[i]: margin for the player to move at pile i
    for i in range(n - 1, -1, -1):
        gain, best = 0, float('-inf')
        for take in range(1, min(max_take, n - i) + 1):
            gain += piles[i + take - 1]
            best = max(best, gain - f[i + take])
        f[i] = best
    return f[0]

def greedy_margin(piles, max_take=3):         # wrong: always take the largest prefix sum
    margin, sign, i = 0, 1, 0
    while i < len(piles):
        options = [sum(piles[i:i + t]) for t in range(1, min(max_take, len(piles) - i) + 1)]
        t = options.index(max(options)) + 1
        margin += sign * max(options)
        sign, i = -sign, i + t
    return margin

print(best_margin([-1, -1, -3]), greedy_margin([-1, -1, -3]))
print(best_margin([1, 2, 3, 7]))
# 1 -3
# -1
```

- Lines 4–10: The front index only grows, so there is no cycle. The minus sign switches to the opponent's point of view.
- Lines 13–20: Greedy takes −1 (the largest prefix sum) and is left with the −3 in the end. Taking −1 and −1 leaves −3 to the opponent: margin `−2 − (−3) = 1`.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| any DP | states × transitions | states (or fewer when rolled) | Each state is computed once and scans its choices once. This one product answers question 7 of the procedure. |
| plain recursion on the same choices | choices^depth | depth | Without a cache every history is explored separately. |
| greedy | usually `O(n log n)` | `O(1)` to `O(n)` | One pass after sorting. Only correct with a proof. |
| BFS over states | `O(states + moves)` | `O(states)` | Same order of cost as a DP over these states, and it tolerates cycles (unit costs). |
| Dijkstra over states | `O(moves · log states)` | `O(states)` | A heap finds the order that a DAG would give for free. |
| backtracking | `O(solutions · size)` at least | depth | It must write every solution, so no method can be faster than the output. |

**Estimating before coding.** Multiply the sizes of the state components, then the number of choices. Example: `f(k, i)` with `k ≤ 10` days, `i ≤ 300` jobs and `O(i)` cuts: `10 · 300 · 300 / 2 = 4.5 · 10⁵` steps, about 0.1 s in CPython at 4.3 million updates per second. If the product exceeds the budget by a factor of `n`, improve the transition; if by a factor of `10⁶`, the state is wrong.

## Worked examples

### Most bars or most joy?

Ice cream bars cost 1, 2 and 4. You have 4 coins. (a) Buy as many bars as possible. (b) The bars give joy 1, 2 and 9; maximise joy. Classify both.

**Step 1.** **Question:** a maximum, not a list. **Decisions:** for each bar, buy or not. **State:** coins left. Both versions look like a 0/1 knapsack.

**Step 2.** **Cycle?** No: the bar index grows.

**Step 3.** **Safe choice in (a)?** Take the cheapest bar. If an optimal set does not contain it, swap it for any bar in the set: the count is unchanged and the cost does not rise. So greedy is safe: bars 1 and 2, count 2.

**Step 4.** **Safe choice in (b)?** The swap now changes the joy. Cheapest first gives 3; the bar of cost 4 alone gives 9. Knapsack it is.

```text
coins 0 1 2 3 4
bars 0 1 1 2 2
joy 0 1 2 3 9
highlighted (row, column): (1, 5) (2, 5)
```

**Takeaway:** The exchange argument is the test. If the swapped objects count equally, greedy may work; if they carry values, it usually does not.

### Counting strings built from blocks

Build a string by repeatedly appending "0" (one character) or "11" (two characters). How many different strings have length 2 or 3?

**Step 1.** **Question:** number of ways → counting DP is likely.

**Step 2.** **Decisions:** the last block. **State:** only the current length matters for the future.

**Step 3.** **Recurrence:** `f(len) = f(len − 1) + f(len − 2)`, `f(0) = 1`. Different block sequences give different strings, because a string of 0s and pairs of 1s can be read back uniquely from the left.

**Step 4.** `f`: 1, 1, 2, 3. Answer `f(2) + f(3) = 5`: 00, 11, 000, 011, 110.

```text
len 0 1 2 3
f 1 1 2 3
highlighted (row, column): (1, 3) (1, 4)
```

**Takeaway:** For counting, check that each object is produced exactly once: disjoint and exhaustive last steps.

### The tempting recurrence on a machine with two buttons

A display shows a value mod 6. Button A adds 5, button B doubles (both mod 6). Fewest presses from 1 to 3?

**Step 1.** It reads like coin change: `f(v) = 1 + min(f(v + 5), f(2v))`, `f(3) = 0`.

**Step 2.** **Cycle check:** is there a quantity that grows with every press? Values wrap around: 1 → 0 → 5 → 4 → 3 → 2 → 1. No. So `f` is circularly defined.

```text
directed graph, nodes: 0, 1, 2, 3, 4, 5
1 -> 0
0 -> 5
5 -> 4
4 -> 3
3 -> 2
1 -> 2
2 -> 4
highlighted nodes: 1, 2, 4, 3
```

**Step 3.** The memoized version with "infinite while in progress" returns 4 (1 → 0 → 5 → 4 → 3).

**Step 4.** **BFS:** distance 0: {1}. Distance 1: {0, 2}. Distance 2: {5, 4}. Distance 3: {3}. Answer 3, by 1 → 2 → 4 → 3.

**Takeaway:** Ask for the quantity that always grows. If there is none, use graph search over the same states.

### A schedule that is really a partition

Jobs with difficulties [4, 1, 3, 2] must be done in order, over exactly 2 days, at least one job a day. A day costs its hardest job. Minimise the total.

**Step 1.** The word "schedule" suggests greedy or a heap. But the order is fixed, so the only decision is **where to cut**: a prefix split into groups.

**Step 2.** **State:** `f(d, i)` = least cost for the first `i` jobs in `d` days. The future needs nothing about earlier days. **Transition:** the last day does jobs `j … i − 1`: `f(d − 1, j) + max(jobs[j … i − 1])`.

**Step 3.** One day: prefix maxima 4, 4, 4, 4.

**Step 4.** Two days: `f(2, 2) = 4 + 1 = 5`. `f(2, 3) = min(4 + max(1, 3), 4 + 3) = 7`. `f(2, 4) = min(4 + 3, 4 + 3, 4 + 2) = 6`.

```text
i 1 2 3 4
d = 1 4 4 4 4
d = 2 · 5 7 6
highlighted (row, column): (2, 4) (1, 3)
```

**Step 5.** **Budget:** `n ≤ 300`, `d ≤ 10`: `d n²/2 = 4.5 · 10⁵`. Fine.

**Takeaway:** Translate the story into its decisions. "Fixed order, consecutive groups" is the partition family whatever the words are.

### Thinking aloud: maximum points with a moving cost

"Pick one cell per row of an `m × n` grid. You gain its points, and pay `|c₁ − c₂|` for the columns of consecutive rows. Maximise the total; `m · n ≤ 10⁵`." Go from statement to algorithm.

**Step 1.** **Classify:** a maximum over one choice per row. A choice affects the future only through its column. State: (row, column). Rows increase, so there is no cycle.

**Step 2.** **Greedy?** Taking each row's largest value ignores the distance. On [[0, 0, 3], [4, 0, 0]] both row maxima give `3 + 4 − 2 = 5`, still the best here; with [[2, 0, 3], [4, 0, 0]] they give 5, but column 0 twice gives 6. Refuted.

**Step 3.** **Recurrence:** `f(r, c) = p[r][c] + max` over `k` of `f(r − 1, k) − |c − k|`. Cost `O(m n²)`: two rows of 50,000 columns need `2.5 · 10⁹` steps. Too slow by a factor of `n`: improve the transition.

**Step 4.** **Split the absolute value:** for `k ≤ c` the term is `(f(k) + k) − c`. The best from the left satisfies `L(c) = max(f(c), L(c − 1) − 1)`, and symmetrically from the right. Two sweeps per row.

```text
k 0 1 2
f 2 0 3
L 2 1 3
R 2 2 3
max 2 2 3
highlighted (row, column): (4, 1)
```

**Step 5.** **Result:** `O(m n)` time, `O(n)` space. For the second row [4, 0, 0]: 6, 2, 3 → answer 6.

**Takeaway:** Correct recurrence first, cost second, optimisation third, each justified by the constraints.

## Mistakes and edge cases

### "Minimum or maximum means DP"

Greedy, binary search on the answer, BFS, Dijkstra and flows also optimise. The words say what is wanted, not how the choices interact. Run the procedure.

### Trusting a greedy because the samples pass

Statement examples are small and friendly. On [−1, −1, −3] the "take the most now" player loses by 3 where the optimal player wins by 1. Either prove the exchange or test against an exhaustive solution on all tiny inputs.

### Memoizing over a cyclic state graph

The function does not crash if you mark states in progress, it returns wrong values (4 instead of 3 presses). Name the quantity that grows; if you cannot, use BFS or Dijkstra.

### Putting the history into the state

A cache keyed by the path so far never hits. In the first listing the ordered version makes as many different states as calls, the set version has 128. Ask which part of the history still matters.

### "Subarray and subsequence are the same"

A subarray is contiguous: `n²/2` candidates, often solved by a window or prefix sums. A subsequence may skip elements: `2ⁿ` candidates, usually DP. Confirm which one is meant before anything else.

### Impossible instances

More days than jobs, no reachable target, an empty input: decide what to return and keep infinity (not 0) for unreachable states. A 0 would look like a very good solution to a minimum.

### Naming a family instead of explaining the state

"It is a knapsack" is a label. The interviewer wants "after the first `i` items only the remaining capacity matters, because …". The label can be wrong in a detail; the explanation shows it.

## Summary

- **Procedure:** (1) list, optimise, count or decide? (2) decisions in an order; (3) what does the future need; (4) do histories meet; (5) can a state recur; (6) is one choice provably safe; (7) states × transitions within budget.
- **Exits:** list all → backtracking. Full history needed → search or mask. States recur → BFS/Dijkstra. Safe choice with a proof → greedy. No overlap → divide and conquer.
- **The core signal** is structural: a choice changes later options or costs, and the change has a small description. Words like "minimum" prove nothing.
- **Cycle check:** name a quantity that grows with every transition (index, length, amount, set size). A memo over a cyclic graph returned 4 presses instead of 3.
- **Greedy check:** look for a two- or three-element counterexample, compare with an exhaustive oracle, prove an exchange. Counting items: greedy; values: knapsack.
- **Constraints → state:** `n ≤ 20` masks; `≤ 500` intervals; `≤ 5000` pairs; `≤ 10⁵` one index or greedy; bounded sums index a table; `10¹⁸` means digits, matrix powers or a formula.
- **Shape → family:** prefix, prefix + mode, chain, grid cell, two prefixes, items + budget, `k` groups, range, subtree, set, digits, DAG vertex, game position (best margin, minus sign for the opponent).
- **Look-alikes:** "minimise the maximum part" → binary search on the answer; contiguous + positive → window; undoable moves → BFS. **Disguises:** signs, schedules, games, stacking boxes.

### Templates

#### Classification checklist

```text
ASK        list all? -> backtracking        best / count / possible? -> go on
DECISIONS  what is chosen, in which fixed order?  (sort first if there is none)
STATE      what do the remaining decisions need?  (i, small facts...)
OVERLAP    do different histories reach the same state?  no -> plain recursion
CYCLE      which quantity grows with every move?  none -> BFS / Dijkstra
GREEDY     is one choice always safe?  proof -> greedy, counterexample -> DP
BUDGET     states x transitions   vs   ~10^7 steps (CPython), ~10^8 (compiled)
FAMILY     prefix | +mode | chain | grid | two prefixes | items+budget | k groups
           range | subtree | set | digits | DAG vertex | game position
```

#### From brute force to DP: cache the recursion

```python
from functools import cache

def solve(jobs, days):
    n = len(jobs)

    @cache
    def go(i, d):                         # least cost for jobs[i:] in exactly d days
        if d == 0:
            return 0 if i == n else float('inf')
        best, hardest = float('inf'), 0
        for j in range(i, n):             # today does jobs i..j
            hardest = max(hardest, jobs[j])
            best = min(best, hardest + go(j + 1, d - 1))
        return best
    answer = go(0, days)
    return answer if answer < float('inf') else -1

print(solve((4, 1, 3, 2), 2), solve((6, 5, 4, 3, 2, 1), 2), solve((9, 9), 3))
# 6 7 -1
```

#### Two optimal players: margin DP

```python
from functools import cache

def margin(piles):                        # take from the front, 1 to 3 piles
    @cache
    def f(i):                             # best (mine - theirs) from pile i on
        return max((sum(piles[i:i + t]) - f(i + t)
                    for t in range(1, 4) if i + t <= len(piles)), default=0)
    return f(0)

print(margin((1, 2, 3, 7)), margin((-1, -1, -3)))
# -1 1
```

## Practice problems

### Maximum ice cream bars

- Level: beginner
- Patterns: Greedy, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-ice-cream

Bar `i` costs `costs[i]` and you have `coins`. Return the largest number of bars you can buy (each at most once). **First classify:** which technique do the constraints allow?

#### Examples

```text
costs = [1, 3, 2, 4, 1], coins = 7
=> 4

costs = [10, 6, 8], coins = 5
=> 0
```

- 1 + 1 + 2 + 3 = 7.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `1 ≤ costs[i] ≤ 10⁵`
- `1 ≤ coins ≤ 10⁸`

#### Hints

1. It looks like 0/1 knapsack with value 1 per item. How large would the table be?
2. `n · coins = 10¹³`: impossible. Which bar can always be part of an optimal purchase?
3. Sort and buy the cheapest while the money lasts.

#### Brute force

Treat it as a knapsack: a DP over the money. Correct, but far too large for the constraints.

```python
def max_ice_cream(costs, coins):
    best = [0] * (coins + 1)
    for c in costs:
        for b in range(coins, c - 1, -1):
            best[b] = max(best[b], best[b - c] + 1)
    return best[coins]
```

Time: `O(n · coins)`. Space: `O(coins)`.

#### Optimized solution

Cheapest first.

```python
def max_ice_cream(costs, coins):
    bought = 0
    for c in sorted(costs):
        if c > coins:
            break
        coins -= c
        bought += 1
    return bought
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

**Exchange.** Let an optimal purchase have `k` bars. Replace its bars, in sorted order, by the `k` cheapest bars: the `i`-th cheapest bar of all costs at most as much as the `i`-th cheapest bar of the purchase. The total does not rise, so the `k` cheapest bars are affordable, and greedy buys at least `k`. The argument uses that every bar counts 1. With different values it fails, and the problem becomes a real knapsack. The lesson: the DP was correct, but the constraints (`10¹³` cells) said that something simpler exists.

### Count ways to build good strings

- Level: easy
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-good-strings

Start with an empty string. Repeatedly append either `zero` characters "0" or `one` characters "1". A string is good if its length is between `low` and `high`. Return the number of different good strings, modulo `10⁹ + 7`.

#### Examples

```text
low = 3, high = 3, zero = 1, one = 1
=> 8

low = 2, high = 3, zero = 1, one = 2
=> 5
```

- 00, 11, 000, 110, 011.

#### Constraints

- `1 ≤ low ≤ high ≤ 10⁵`
- `1 ≤ zero, one ≤ low`

#### Hints

1. "Number of different strings, modulo …": a counting DP.
2. The future depends only on the current length.
3. `f(len) = f(len − zero) + f(len − one)`; add up `f(low … high)`.

#### Brute force

Generate all strings and put them into a set.

```python
def count_good_strings(low, high, zero, one):
    good = set()
    def build(s):
        if len(s) > high:
            return
        if len(s) >= low:
            good.add(s)
        build(s + '0' * zero)
        build(s + '1' * one)
    build('')
    return len(good) % (10**9 + 7)
```

Time: `O(2^(high))`. Space: `O(2^(high))`.

#### Optimized solution

1D counting DP over the length.

```python
def count_good_strings(low, high, zero, one):
    MOD = 10**9 + 7
    f = [1] + [0] * high                  # f[0] = 1: the empty string
    for length in range(1, high + 1):
        if length >= zero:
            f[length] += f[length - zero]
        if length >= one:
            f[length] += f[length - one]
        f[length] %= MOD
    return sum(f[low:high + 1]) % MOD
```

Time: `O(high)`. Space: `O(high)`.

#### Why it works

Split the strings of a given length by their last block. The two groups are disjoint, because the last character differs, and together they cover everything. So the numbers of **block sequences** add. They equal the numbers of **strings** because a string has only one block sequence: its last character tells which block was last; remove it and repeat. Without this uniqueness (for example blocks "0" and "00") the DP would count some strings twice.

### The two-button machine

- Level: medium
- Patterns: Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-button-machine

A display shows an integer from 0 to `m − 1`. Button A changes `v` to `(v + a)` mod `m`, button B changes it to `(v · b)` mod `m`. Return the fewest presses to get from `start` to `target`, or −1. **First classify:** why is `f(v) = 1 + min(f(v + a), f(v · b))` not a DP?

#### Examples

```text
m = 6, start = 1, target = 3, a = 5, b = 2
=> 3

m = 10, start = 1, target = 4, a = 2, b = 3
=> -1
```

- 1 → 2 → 4 → 3.
- From an odd value both buttons lead to an odd value.

#### Constraints

- `1 ≤ m ≤ 10⁵`
- `0 ≤ start, target, a, b < m`

#### Hints

1. Which quantity grows with every press? None: values wrap around.
2. There are only `m` states with two moves each. The recurrence is a system on a graph with cycles.
3. All presses cost 1: BFS from `start`.

#### Brute force

Try all press sequences by increasing length. A shortest one never repeats a value, so its length is at most m − 1.

```python
from itertools import product

def fewest_presses(m, start, target, a, b):
    for length in range(m):
        for presses in product('AB', repeat=length):
            v = start
            for p in presses:
                v = (v + a) % m if p == 'A' else v * b % m
            if v == target:
                return length
    return -1
```

Time: `O(2^m · m)`. Space: `O(m)`.

#### Optimized solution

Breadth-first search over the values.

```python
from collections import deque

def fewest_presses(m, start, target, a, b):
    dist = [-1] * m
    dist[start] = 0
    queue = deque([start])
    while queue:
        v = queue.popleft()
        if v == target:
            return dist[v]
        for w in ((v + a) % m, v * b % m):
            if dist[w] == -1:
                dist[w] = dist[v] + 1
                queue.append(w)
    return -1
```

Time: `O(m)`. Space: `O(m)`.

#### Why it works

The states are the `m` values, the moves are edges of cost 1. BFS reaches states in order of distance ([Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)), so the first time the target leaves the queue its distance is minimal. The recurrence is a true statement about the distances, but it gives no order of evaluation: 1 → 0 → 5 → 4 → 3 → 2 → 1 is a cycle. A memoized version with "infinite while in progress" returns 4 on the first example. BFS costs the same as a DP over these states would.

### Longest arithmetic subsequence

- Level: medium
- Patterns: Subsequence DP, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-longest-arithmetic

Return the length of the longest subsequence of `nums` whose consecutive elements all differ by the same amount (which may be negative or 0).

#### Examples

```text
nums = [3, 6, 9, 12]
=> 4

nums = [20, 1, 15, 3, 10, 5, 8]
=> 4
```

- 20, 15, 10, 5.

#### Constraints

- `2 ≤ n ≤ 1000`
- `0 ≤ nums[i] ≤ 500`

#### Hints

1. "Subsequence": DP. Is "longest ending at `i`" enough to decide what may follow?
2. No: the next element depends on the difference. Add it to the state.
3. `f(i, d) = 1 + f(j, d)` for `j < i` and `d = nums[i] − nums[j]`, where a missing entry counts as 1.

#### Brute force

Check every subsequence.

```python
from itertools import combinations

def longest_arithmetic(nums):
    for size in range(len(nums), 2, -1):
        for seq in combinations(nums, size):
            if len({y - x for x, y in zip(seq, seq[1:])}) == 1:
                return size
    return min(2, len(nums))
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

For every index, a dictionary from difference to best length ending there.

```python
def longest_arithmetic(nums):
    f = []                                # f[i][d]: longest ending at i with difference d
    best = 1
    for i, x in enumerate(nums):
        f.append({})
        for j in range(i):
            d = x - nums[j]
            f[i][d] = max(f[i].get(d, 0), f[j].get(d, 1) + 1)
            best = max(best, f[i][d])
    return best
```

Time: `O(n²)`. Space: `O(n²)` (at most 1001 differences per index).

#### Why it works

**State.** "Longest ending at `i`" as in [LIS](https://sanoy24.github.io/dsa-academy-site/lis/index.md) fails the future test: with nums 1, 5, 9 and then 13 or 10, what may follow 9 depends on the difference used so far. With `(i, d)` the next element is determined. **Transition.** A subsequence with difference `d` ending at `i` either has length 2 (previous element `j`, no entry yet: `1 + 1`) or extends one ending at `j`. All `j < i` are tried. **Budget.** `1000²/2 = 5 · 10⁵` dictionary updates. The value limit 500 means at most 1001 differences, so an array would also do.

### Minimum difficulty of a job schedule

- Level: hard
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-job-difficulty

Jobs must be done in the given order over exactly `days` days, at least one per day. The difficulty of a day is its hardest job. Return the minimum sum of daily difficulties, or −1 if there are fewer jobs than days.

#### Examples

```text
jobs = [6, 5, 4, 3, 2, 1], days = 2
=> 7

jobs = [9, 9, 9], days = 4
=> -1
```

- Five jobs on day 1 (6), the last on day 2 (1).

#### Constraints

- `1 ≤ n ≤ 300`
- `1 ≤ days ≤ 10`
- `0 ≤ jobs[i] ≤ 1000`

#### Hints

1. The order is fixed. What exactly do you decide?
2. Only the positions of the cuts: a prefix is split into groups. State: (days used, jobs done).
3. Scan the start of the last day from right to left and update the maximum on the way: `O(1)` per cut.

#### Brute force

Try every set of cut positions.

```python
from itertools import combinations

def min_difficulty(jobs, days):
    n, best = len(jobs), float('inf')
    for cuts in combinations(range(1, n), days - 1):
        ends = (0,) + cuts + (n,)
        best = min(best, sum(max(jobs[a:b]) for a, b in zip(ends, ends[1:])))
    return best if n >= days else -1
```

Time: `O(C(n − 1, days − 1) · n)`. Space: `O(n)`.

#### Optimized solution

Layered partition DP.

```python
def min_difficulty(jobs, days):
    n = len(jobs)
    if n < days:
        return -1
    INF = float('inf')
    f = [0] + [INF] * n                   # 0 days: only 0 jobs possible
    for _ in range(days):
        g = [INF] * (n + 1)
        for i in range(1, n + 1):
            hardest = 0
            for j in range(i - 1, -1, -1):           # the last day does jobs j..i-1
                hardest = max(hardest, jobs[j])
                g[i] = min(g[i], f[j] + hardest)
        f = g
    return f[n]
```

Time: `O(days · n²)`. Space: `O(n)`.

#### Why it works

Every schedule has a last day, which does some non-empty block `j … i − 1`; the earlier days form a schedule of the first `j` jobs in one day less. Their costs add and do not influence each other, so an optimal schedule contains an optimal earlier part (cut and paste). Infinity marks prefixes that cannot be split into that many days. `10 · 300²/2 = 4.5 · 10⁵` steps. A monotonic stack reduces this to `O(days · n)`, which these constraints do not require.

### Stone game III

- Level: hard
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-stone-game-iii

Alice and Bob alternately take 1, 2 or 3 stones from the **front** of the row `values` (values may be negative) and add them to their score. Alice starts, both play optimally. Return "Alice", "Bob" or "Tie".

#### Examples

```text
values = [1, 2, 3, 7]
=> "Bob"

values = [1, 2, 3, -9]
=> "Alice"
```

- Alice takes at most 6, Bob gets the 7.

#### Constraints

- `1 ≤ n ≤ 5 · 10⁴`
- `−1000 ≤ values[i] ≤ 1000`

#### Hints

1. "Both play optimally": a DP over positions. What describes a position?
2. Only the index of the first remaining stone. The scores so far do not change the best play.
3. `f(i) = max` over 1 to 3 stones of (their sum) `− f(next)`.

#### Brute force

Play out the game tree with both scores.

```python
def stone_game_iii(values):
    n = len(values)
    def play(i, scores, turn):            # final (alice, bob) under optimal play
        if i == n:
            return scores
        results = []
        for take in range(1, min(3, n - i) + 1):
            s = list(scores)
            s[turn] += sum(values[i:i + take])
            results.append(play(i + take, tuple(s), 1 - turn))
        return max(results, key=lambda r: r[turn] - r[1 - turn])
    a, b = play(0, (0, 0), 0)
    return 'Alice' if a > b else 'Bob' if b > a else 'Tie'
```

Time: `O(3ⁿ)`. Space: `O(n)`.

#### Optimized solution

Margin DP from the end; only three values are kept.

```python
def stone_game_iii(values):
    f1 = f2 = f3 = 0                      # margins at i + 1, i + 2, i + 3
    n = len(values)
    for i in range(n - 1, -1, -1):
        best = values[i] - f1
        if i + 1 < n:
            best = max(best, values[i] + values[i + 1] - f2)
        if i + 2 < n:
            best = max(best, values[i] + values[i + 1] + values[i + 2] - f3)
        f1, f2, f3 = best, f1, f2
    return 'Alice' if f1 > 0 else 'Bob' if f1 < 0 else 'Tie'
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

The final margin is (points so far) + (margin from the rest). The first part is fixed, so both players play the rest as if starting fresh: the index is a sufficient state. For the player to move, taking stones of total `s` and handing over position `k` gives `s − f(k)`, because the opponent then secures `f(k)` for themselves. The index grows with every move, so the state graph is a DAG. Greedy (take the largest prefix sum) fails: on `[−1, −1, −3]` it ends at −3 instead of +1.

### Maximum number of points with cost

- Level: interview
- Patterns: 2D / grid DP
- On the page: https://sanoy24.github.io/dsa-academy-site/recognizing-dp/#pr-recognizing-dp-points-with-cost

Pick exactly one cell in each row of the grid `points`. You gain the cell values and lose `|c₁ − c₂|` for every pair of consecutive rows with chosen columns `c₁` and `c₂`. Return the maximum total.

#### Examples

```text
points = [[1, 2, 3], [1, 5, 1], [3, 1, 1]]
=> 9

points = [[1, 5], [2, 3], [4, 2]]
=> 11
```

- 3 + 5 + 3 − 1 − 1.
- 5 + 3 + 4 − 0 − 1.

#### Constraints

- `1 ≤ m, n` and `m · n ≤ 10⁵`
- `0 ≤ points[r][c] ≤ 10⁵`

#### Hints

1. State: (row, column). The plain transition scans all previous columns: `O(m n²)`.
2. Treat previous columns to the left and to the right separately; then the absolute value disappears.
3. From the left: `L(c) = max(f(c), L(c − 1) − 1)`. From the right likewise.

#### Brute force

Try every choice of columns.

```python
from itertools import product

def max_points(points):
    best = float('-inf')
    for cols in product(range(len(points[0])), repeat=len(points)):
        total = sum(row[c] for row, c in zip(points, cols))
        total -= sum(abs(a - b) for a, b in zip(cols, cols[1:]))
        best = max(best, total)
    return best
```

Time: `O(n^m · m)`. Space: `O(m)`.

#### Optimized solution

Row by row, with one sweep from each side.

```python
def max_points(points):
    n = len(points[0])
    f = points[0][:]
    for row in points[1:]:
        reach = f[:]                      # best f[k] - |c - k| over all k
        for c in range(1, n):
            reach[c] = max(reach[c], reach[c - 1] - 1)
        for c in range(n - 2, -1, -1):
            reach[c] = max(reach[c], reach[c + 1] - 1)
        f = [p + r for p, r in zip(row, reach)]
    return max(f)
```

Time: `O(m · n)`. Space: `O(n)`.

#### Why it works

After choosing a cell in row `r`, the future depends only on its column, so `f(r, c)` is a sufficient state. The transition needs `max` over `k` of `f(k) − |c − k|`. The left sweep computes the maximum over `k ≤ c`: moving one column further away costs 1 more for every candidate alike, so their order never changes. The right sweep, applied to the same array, adds the candidates `k > c`. A value that travels left and then right (or the reverse) only pays a longer detour, so it never exceeds the true value, and the direct route is always included. This is exact. Each row costs three passes.

Next chapter: [GCD, LCM, Primes and Sieves](https://sanoy24.github.io/dsa-academy-site/gcd-and-primes/index.md)
