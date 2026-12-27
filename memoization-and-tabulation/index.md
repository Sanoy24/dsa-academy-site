---
title: "Memoization and Tabulation"
description: "Two ways to evaluate the same recurrence: how memoization and tabulation compare, and when to pick each one in Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/
chapter: 65
part: "Dynamic Programming"
label: Essential
prerequisites: ["dp-foundations","hash-tables"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Memoization and Tabulation

One recurrence, two evaluation orders: top-down and bottom-up.

Chapter 65 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Implement one recurrence both ways: **top-down** (recursion + memo table) and **bottom-up** (a loop filling a table), and explain why both compute the same values with the same complexity.
- See the **evaluation order** as a **topological order of the state DAG**: memoized recursion discovers it by depth-first search (each state finishes after its dependencies); tabulation must choose it explicitly, and a wrong loop order silently reads unfinished entries.
- Choose between the two with measured trade-offs: top-down computes only **reachable** states (257 of 2 × 10⁹ for the oranges problem) and follows the recurrence directly; bottom-up has no recursion, less overhead (0.11 s against 0.45 s on a 1000 × 1000 interval table) and allows rolling arrays.
- Use Python's tools correctly: `functools.cache` vs a `dict` vs a list; **recursion depth** (a `functools.cache` recursion stopped at depth 998 even with the limit raised to 10⁶, a `dict` memo reached 200,000); hashable arguments, keyword arguments, `lru_cache`'s default size and caches that outlive one input.
- **Reconstruct** an optimal solution (not just its value) by storing the choice made at each state and walking from the answer state, with explicit tie-breaking.
- Reduce **space** by keeping only the states the remaining computation still needs (rolling variables, one row), and get the in-place update order right (Pascal's row right to left); know what reconstruction then costs.

**Builds on:**

- [What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md): The five parts of a DP (state, transition, base cases, answer, order); the **subproblem DAG** (one vertex per state, arrows to the states it uses); time = states × work per state; correctness by induction in evaluation order; memoized functions must depend only on their arguments.
- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): A `dict` gives expected `O(1)` lookup and insert for hashable keys (ints, strings, tuples of hashables); lists and sets are not hashable. A memo is a `dict` from state to value; a list indexed by the state is faster and smaller when states are small integers.

## Introduction

Two students fill in the same multiplication table. The first starts at the cell the teacher asked for, 7 × 8, and whenever she needs a smaller fact she looks it up in her notebook, or works it out and writes it down first. The second fills the table row by row from 1 × 1, never needing anything she has not already written. Same table, same facts, different order. The first is **memoization** (top-down): start from the question, compute what it needs on demand, remember everything. The second is **tabulation** (bottom-up): compute every state in an order where each one's ingredients already exist.

[What Dynamic Programming Is](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md) was about finding a correct recurrence with few states. This chapter is about evaluating it: which order, which container, how deep the recursion goes in Python, how to get the solution and not just its value, and how much memory it takes. These are the decisions that separate a correct recurrence from a program that passes the large tests.

**Predict:** A table `D[i][j]` is defined for `i ≤ j` and computed from `D[i + 1][j]` and `D[i][j − 1]`. A loop fills it with `for i in range(n): for j in range(i, n)`. Is every value it reads already final? Answer yes or no.

**Answer:** no. **No.** `D[i][j]` reads `D[i + 1][j]`, a row the loop has not reached yet (it fills rows in increasing `i`). That entry still holds its initial value, so the result is silently wrong. Rows must go in **decreasing** `i` (or the table by increasing length `j − i`). Listing 3 shows both.

## One recurrence, two evaluation orders

**Running example: the frog.** Stones `0 … n − 1` have heights `h`. A frog on stone `i` may jump to `i + 1` or `i + 2`, paying `abs(h[i] - h[j])` for a jump from `i` to `j`. What is the cheapest way to get from stone 0 to stone `n − 1`? The five parts: state `f(i)` = cheapest cost to reach stone `i`; choice = the last jump came from `i − 1` or `i − 2`; base `f(0) = 0`, `f(1) = |h[1] − h[0]|`; answer `f(n − 1)`; order: increasing `i`.

```text
f(i) = min( f(i − 1) + |h[i] − h[i − 1]|,  f(i − 2) + |h[i] − h[i − 2]| )   for i ≥ 2
```

For h = [10, 30, 40, 20]: f = 0, 20, 30, 30. The answer 30 is the path 0 → 1 → 3.

- **Top-down (memoization).** Write `f` as a recursive function; before computing, look the state up in a memo; after computing, store it. Call `f(n − 1)`. The recursion itself decides the order (listing 1, `frog_memo`).
- **Bottom-up (tabulation).** Allocate a table `f` with one entry per state, set the base entries, and loop over the states in an order where every dependency comes first: `for i in range(2, n)` (listing 1, `frog_table`).

Both evaluate the same recurrence on the same states, so they return the same values and have the same complexity: `n` states × 2 options = `O(n)` time and `O(n)` space. The proof of correctness is the same induction too, because both compute each state only after all the states it reads are final. What differs is everything around that: who chooses the order, which states get computed, how much each step costs, and how deep the call stack goes.

```text
directed graph, nodes: f0, f1, f2, f3
f1 -> f0 (20)
f2 -> f1 (10)
f2 -> f0 (30)
f3 -> f2 (20)
f3 -> f1 (10)
```

State DAG of the frog for h = [10, 30, 40, 20]: an arrow from each state to the states it reads, labelled with the jump cost. Any order that puts f0 before f1 before f2 before f3 works; here it is unique.

## The evaluation order is a topological order of the state DAG

Draw the states as vertices with an arrow from each state to every state it reads (the **dependency** arrows). A state can be computed once all its out-neighbours are final. An order in which every state comes after all the states it reads is a **topological order of the reversed graph** ([Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md)): dependencies first. The recurrence has a well-defined value only if this graph is a **DAG**; a cycle means some state depends on itself.

**Top-down finds the order by DFS.** A memoized recursion is exactly a depth-first search of the state DAG starting from the answer state. A call **finishes** (returns and stores its value) only after all its dependencies have finished, so the order in which states are stored is the DFS **finishing order**, which [Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md) proved is a reverse topological order of the dependency arrows, i.e. dependencies first. The memo doubles as the "visited" set: a state already in the memo is black and is not re-entered. Nothing has to be planned: the recursion discovers a valid order by itself, even when the dependency structure is irregular.

**Bottom-up must choose the order.** For one index with arrows to smaller indices, increasing order. For two indices, look at the arrows:

| reads | valid loop order | examples |
| --- | --- | --- |
| `(i − 1, j)` and `(i, j − 1)` | rows increasing, columns increasing (row-major) | grid paths, edit distance |
| `(i + 1, j)` and `(i, j − 1)`, for `i ≤ j` | `i` **decreasing**, `j` increasing; or by length `j − i` | interval games, palindromes ([Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md)) |
| `(i − 1, j − w)` only (previous row) | rows increasing, any column order | knapsack with a full 2D table |
| `(i, j − w)` in the same row | columns increasing within the row | unbounded coins (sets): `g(i, a − c)` |

> **The wrong order gives a wrong answer, not an error**
>
> The two-player game on `a = [1, 5, 2]` (practice problem 3): `D(i, j)` = best score difference the player to move can force on `a[i..j]`, `D(i, j) = max(a[i] − D(i + 1, j), a[j] − D(i, j − 1))`. With rows in decreasing `i` the table gives `D(0, 2) = −2` (the first player loses by 2). With rows in **increasing** `i`, `D[0][2]` reads `D[1][2]` before row 1 has been filled; it is still 0, and the loop reports `D(0, 2) = 1`: a win. Python raises nothing. Listing 3 prints both.

**When the graph has a cycle.** A state that depends on itself (directly or through others) has no order. A memoized recursion on such a recurrence never finds the value in the memo, because the call is still in progress: it recurses until `RecursionError`. This is what happens if you write "cheapest path in a grid moving in all four directions" as a recurrence over cells. Either it is a shortest-path problem (use [BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) or [Dijkstra](https://sanoy24.github.io/dsa-academy-site/dijkstra/index.md), which discover an order by distance), or adding a dimension that always increases breaks the cycle: (cell, steps taken) is a DAG because steps only go up (the mastery challenge uses exactly this).

## Top-down or bottom-up: the trade-offs, measured

|  | top-down (memoization) | bottom-up (tabulation) |
| --- | --- | --- |
| writing it | the recurrence as code; base cases as `if`s | choose an order, initialize base entries, mind the boundaries |
| states computed | only those **reachable** from the answer | all states in the table |
| order | found automatically (DFS) | must be a valid topological order |
| cost per state | a function call + a hash lookup | a list index |
| depth | the longest dependency chain: `RecursionError` near 1,000 by default | none |
| space optimization | hard (the memo keeps everything) | natural (rolling rows) |
| reconstruction | store choices in a second memo | store choices in a second table |

**Overhead, measured** (CPython 3.13.5, this machine). Frog on `2 × 10⁵` random heights: recursive `dict` memo 0.137 s (recursion limit raised), table 0.048 s, two rolling variables 0.039 s. Interval game on `n = 1000` (`5 × 10⁵` states): recursive `dict` memo keyed on `(i, j)` 0.45 s, table 0.11 s. A factor of 3 to 4 is typical: each memoized state costs a Python call, a tuple key, a hash and a dictionary probe, where the table costs two list indexings.

**Reachable states can win by orders of magnitude.** In the oranges problem (practice problem 4), `f(n)` reads only `f(⌊n/2⌋)` and `f(⌊n/3⌋)`, so the states reached from `n` are numbers of the form `⌊n / (2^a 3^b)⌋`: `O(log² n)` of them. Measured: 257 states for `n = 2 × 10⁹`, where a table indexed `0 … n` would need 2 billion entries. Whenever transitions jump far (divide, skip) or only a few states are reachable, top-down is the natural choice. When almost every state is needed anyway (the frog, grids, most interval DPs), bottom-up is faster and has no depth problem.

**A practical route.** Write the top-down version first: it is the recurrence, so it is the easiest to get right. Test it on small inputs. If depth or speed is a problem, convert it to a table: the states become indices, the base `if`s become initial entries, and the recursion's dependency arrows tell you the loop order.

## Memoization in Python: functools.cache, dict, list and recursion depth

`functools.cache` (Python 3.9+; `lru_cache(maxsize=None)` before) wraps a function in a dictionary keyed by its arguments. It is the shortest correct memo. Its rules come from that dictionary:

- **Arguments must be hashable.** Pass tuples or indices, not lists: `f([1, 2])` raises `TypeError: unhashable type: 'list'`. Better still, pass only the small state (indices) and read the big data from an enclosing scope.
- **Positional and keyword calls are different keys.** `sq(3)` and `sq(n=3)` are two cache misses (listing 7 prints `CacheInfo(hits=0, misses=2, …)`). Harmless for speed in most code, but call memoized functions one consistent way.
- **The cache outlives the input.** A module-level `@cache` function that reads a global list keeps old answers when the list changes (a classic bug across test cases). Define the memoized function **inside** the solving function so each call gets a fresh cache, or call `f.cache_clear()`.
- **`lru_cache()` without arguments keeps only 128 entries.** It evicts the least recently used one, so a DP with more states recomputes evicted ones. Measured on coins `(1, 150, 201)`, amount 500: 1,626 calls with `lru_cache()` against 501 with `cache`. Use `cache` or `lru_cache(maxsize=None)` for DP.
- **On methods**, `self` is part of the key and the cache keeps every instance alive. Memoize an inner function instead.

> **Recursion depth: re-measured for this chapter**
>
> A top-down DP is as deep as its longest dependency chain: the frog on `n` stones recurses `n` deep. CPython's default limit is 1,000 frames. `sys.setrecursionlimit` raises it, and on CPython 3.12+ pure-Python recursion no longer uses the C stack, so a `dict`-memo recursion reached depth 200,000 with the limit at `10⁶` (measured, CPython 3.13.5). But a function decorated with `functools.cache` (or `lru_cache`) recurses through the cache's C wrapper, which has its own limit: with the Python limit at `10⁶` it still raised `RecursionError` at depth 999 and worked at 998, the same number the [DFS](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) chapter measured. Listing 2 shows all four behaviours.

Three ways out when the recursion is deep:

1. **Tabulate** (the usual answer): no recursion at all.
2. **Warm the cache in dependency order**: call `f(0)`, `f(1)`, …, `f(n)` in a loop. Each call finds its dependencies already cached, so the depth stays at 1 or 2. Listing 2 does this for `n = 5000` with `functools.cache`.
3. **Use a `dict` memo and raise the limit** (CPython 3.12+; older versions could crash the interpreter on deep recursion, and other runtimes such as Pyodide in a browser have smaller native stacks). Fine in practice tests, risky in production.

**Memory: dict or list?** A dictionary from `10⁶` ints to ints took about 101 MB (keys, values and the hash table), a list of `10⁶` ints about 39 MB (measured with `tracemalloc`). When states are dense integer ranges, a list (or a list of lists) indexed by the state is smaller and faster; a `dict` is for sparse or non-integer states (strings, tuples, huge ranges).

## Reconstructing the answer: store the choice

The DP computes the **value** of the best solution. To produce the solution itself (which coins, which path), remember at each state **which choice achieved the value**: `choice[x]` (or `parent[x]`, the state the choice leads to). Then start at the answer state and follow choices until a base state. This is the same idea as the `parent` array of [BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) and Dijkstra: shortest paths are a DP, and the parent pointers are its stored choices.

- **Frog:** `parent[i]` is `i − 1` or `i − 2`, whichever gave the minimum. Walk `n − 1, parent[n − 1], …, 0` and reverse (listing 4).
- **Minimum coins:** `choice[a]` is the coin that minimized `1 + f(a − c)`. Output `choice[A]`, then go to `A − choice[A]`, until 0.
- **Without a choice table**, recompute: at state `x`, re-evaluate each option and pick one whose value equals the stored `f(x)`. Same result, no extra memory, slightly more time. This is the only option when the table was not built with choices in mind.

**Ties.** When two choices give the same value, the reconstruction picks whichever the code checks first (or last, with `<=`). If the problem asks for a specific optimal solution (the lexicographically smallest, the one with fewest pieces), the tie rule must be part of the comparison: compare `(value, tie_key)` tuples, or check choices in the preferred order with a strict `<`. Correctness: each step follows a choice that achieves the state's optimal value, so by induction along the walk the assembled solution has exactly the value `f`(answer).

**Cost.** The walk takes one step per piece of the solution: `O(length of the solution)` after the table is built. Storing choices doubles the memory, which matters for the next section: rolling arrays discard old states, so the walk becomes impossible unless choices are kept (or recomputed by a second pass).

## Space: keep only what the rest of the computation reads

A table with one entry per state uses `O(states)` memory. Often the remaining computation only ever reads a small window of states: the frog's `f(i)` needs `f(i − 1)` and `f(i − 2)`, so two variables suffice (`O(1)` space, listing 6). A two-index table whose row `i` reads only row `i − 1` needs two rows; if a row reads itself as well, often one row updated in place.

**In-place updates need the right direction.** Pascal's rule `C(i, j) = C(i − 1, j − 1) + C(i − 1, j)` can be computed in one row: `row[j] += row[j - 1]`. Going **right to left** works, because `row[j - 1]` still holds the previous row's value when `row[j]` is updated. Going left to right reads a `row[j - 1]` that was already overwritten in this pass, and the "binomial coefficients" come out wrong: listing 6 prints `C(5, 2) = 10` for right to left and 14 for left to right. The direction is the same evaluation-order question as before, now asked about overwritten cells. [DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md) and [Knapsack Problems](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) (0/1 vs unbounded) build on exactly this.

**What it costs.** A rolling table forgets the states the reconstruction walk would need. Options: keep a separate compact choice table (often bits or small ints), recompute by a second pass, or, for two-sequence problems, Hirschberg's divide and conquer [Advanced], which recovers an optimal alignment in linear space by splitting at the middle row. Top-down memoization rarely saves space: the memo holds every reachable state until the end.

## Top-down without recursion: an explicit stack

*Advanced/Optional*

When only the reachable states should be computed but the chains are too deep for recursion, simulate the DFS with a stack: push the answer state; on top of the stack, if some dependency is not in the memo, push it and continue; otherwise compute the state from its dependencies, store it and pop. This is the iterative DFS of [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) with the memo as the visited set, and it computes exactly the states the recursion would.

```python
def frog_stack(h):
    deps = lambda i: [j for j in (i - 1, i - 2) if j >= 0]
    memo = {0: 0}
    stack = [len(h) - 1]
    while stack:
        i = stack[-1]
        if i in memo:
            stack.pop()
            continue
        missing = [j for j in deps(i) if j not in memo]
        if missing:
            stack.extend(missing)          # finish dependencies first
        else:
            memo[i] = min(memo[j] + abs(h[i] - h[j]) for j in deps(i))
            stack.pop()
    return memo[len(h) - 1]

print(frog_stack([10, 30, 40, 20]), frog_stack(list(range(100000))))
# 30 99999
```

Iterative top-down: no recursion limit, only reachable states, at the price of more bookkeeping than either standard form.

## See it

*Interactive figure on the page: Tabulation step by step: every entry a cell reads (dashed) was filled earlier. That is what makes this evaluation order valid.*

```text
directed graph, nodes: f0, f1, f2, f3
f1 -> f0 (20)
f2 -> f1 (10)
f2 -> f0 (30)
f3 -> f2 (20)
f3 -> f1 (10)
```

The frog's state DAG for h = [10, 30, 40, 20], dependency arrows labelled with jump costs. Top-down discovers the order f0, f1, f2, f3 by DFS from f3; bottom-up loops over it.

```text
array: [f0:0, f1:20, f2:30, f3:30]
highlighted indexes: 0, 1, 3
```

Frog table with the reconstructed path highlighted: parent[3] = 1 (30 = 20 + 10), parent[1] = 0.

```text
 j=0 j=1 j=2
i=0 1 4 -2
i=1  5 3
i=2   2
highlighted (row, column): (1, 3)
```

Interval-game table D[i][j] for a = [1, 5, 2], filled with i decreasing. D[0][2] = −2 reads D[1][2] = 3 and D[0][1] = 4, both finished before it.

```text
array: [1, 5, 10, 10, 5, 1]
highlighted indexes: 2
```

Pascal's row 5 computed in one array, updating right to left: C(5, 2) = 10. Left to right reuses overwritten cells and gives 14.

## The code

### Listing 1: The frog three ways: dict memo, functools.cache, table

```python
from functools import cache

def frog_memo(h):
    memo = {}
    def f(i):
        if i in memo:
            return memo[i]
        if i == 0:
            result = 0
        elif i == 1:
            result = abs(h[1] - h[0])
        else:
            result = min(f(i - 1) + abs(h[i] - h[i - 1]),
                         f(i - 2) + abs(h[i] - h[i - 2]))
        memo[i] = result
        return result
    return f(len(h) - 1)

def frog_cache(h):
    @cache                                 # defined inside: a fresh cache per input
    def f(i):
        if i == 0:
            return 0
        if i == 1:
            return abs(h[1] - h[0])
        return min(f(i - 1) + abs(h[i] - h[i - 1]),
                   f(i - 2) + abs(h[i] - h[i - 2]))
    return f(len(h) - 1)

def frog_table(h):
    n = len(h)
    f = [0] * n                            # f[0] = 0 is the base
    if n > 1:
        f[1] = abs(h[1] - h[0])
    for i in range(2, n):                  # increasing i: f[i-1], f[i-2] are final
        f[i] = min(f[i - 1] + abs(h[i] - h[i - 1]),
                   f[i - 2] + abs(h[i] - h[i - 2]))
    return f[n - 1]

h = [10, 30, 40, 20]
print(frog_memo(h), frog_cache(h), frog_table(h))
h = [30, 10, 60, 10, 60, 50]
print(frog_memo(h), frog_cache(h), frog_table(h))
# 30 30 30
# 40 40 40
```

- Lines 3–17: Top-down with an explicit `dict`: look up, compute on a miss, store. The base cases are `if` branches. The memo lives inside `frog_memo`, so each input gets a fresh one.
- Lines 19–28: The same recursion with `functools.cache`. Shorter, but depth is limited to about 1,000 by the C wrapper (listing 2).
- Lines 30–38: Bottom-up: the base cases become initial entries, the recursion becomes a loop in increasing `i`, a topological order of the state DAG. No recursion, two list reads per state.

### Listing 2: Recursion depth: functools.cache, dict memo, warm-up and table

```python
import sys
from functools import cache

def try_run(label, fn):
    try:
        fn()
        print(label, 'ok')
    except RecursionError:
        print(label, 'RecursionError')

N = 5000
sys.setrecursionlimit(10**6)               # raise the Python limit a lot

@cache
def depth_cached(i):
    return 0 if i == 0 else depth_cached(i - 1) + 1

memo = {}
def depth_dict(i):
    if i in memo:
        return memo[i]
    memo[i] = 0 if i == 0 else depth_dict(i - 1) + 1
    return memo[i]

def warm_up():
    for i in range(N + 1):                 # dependencies first: depth stays 1
        depth_cached(i)

def table():
    d = [0] * (N + 1)
    for i in range(1, N + 1):
        d[i] = d[i - 1] + 1

try_run('cache, deep call', lambda: depth_cached(N))
depth_cached.cache_clear()
try_run('cache, depth 900', lambda: depth_cached(900))
depth_cached.cache_clear()
try_run('dict memo, deep call', lambda: depth_dict(N))
depth_cached.cache_clear()
try_run('cache after warm-up', lambda: (warm_up(), depth_cached(N)))
try_run('table', table)
# cache, deep call RecursionError
# cache, depth 900 ok
# dict memo, deep call ok
# cache after warm-up ok
# table ok
```

- Lines 11–16: Even with the Python limit at `10⁶`, a recursion through `functools.cache`'s C wrapper is limited separately (measured from the top level: 998 works, 999 fails, CPython 3.13.5). The limit counts every frame on the stack, so inside `try_run` and a `lambda` the listing checks depth 900.
- Lines 18–23: A plain `dict` memo is pure Python recursion. On CPython 3.12+ it does not consume the C stack, so the raised limit applies (measured up to depth 200,000).
- Lines 25–27: Warm-up: calling `depth_cached(0)`, `depth_cached(1)`, … in order means every call finds its dependency cached, so no call is more than two frames deep.
- Lines 29–32: The table has no recursion at all: the robust answer.

### Listing 3: Loop order: the interval game filled correctly and incorrectly

```python
def game_table(a, rows):
    """D[i][j] = best score difference for the player to move on a[i..j]."""
    n = len(a)
    D = [[0] * n for _ in range(n)]
    for i in rows:
        for j in range(i, n):
            if i == j:
                D[i][j] = a[i]
            else:
                D[i][j] = max(a[i] - D[i + 1][j], a[j] - D[i][j - 1])
    return D[0][n - 1]

def game_by_length(a):
    n = len(a)
    D = [[0] * n for _ in range(n)]
    for i in range(n):
        D[i][i] = a[i]
    for length in range(2, n + 1):         # shorter intervals first
        for i in range(n - length + 1):
            j = i + length - 1
            D[i][j] = max(a[i] - D[i + 1][j], a[j] - D[i][j - 1])
    return D[0][n - 1]

a = [1, 5, 2]
n = len(a)
print(game_table(a, range(n - 1, -1, -1)))   # i decreasing: correct
print(game_by_length(a))                     # by length: correct
print(game_table(a, range(n)))               # i increasing: reads unfilled rows
# -2
# -2
# 1
```

- Lines 1–11: `D[i][j]` reads `D[i + 1][j]` (the row below) and `D[i][j - 1]` (left in the same row). So rows must be finished from the bottom up, and each row from left to right.
- Lines 13–22: Another valid order: by interval length. Both dependencies are intervals one shorter, so they are finished.
- Lines 24–28: With increasing `i`, `D[0][2]` reads `D[1][2]`, still 0. The result 1 is wrong and nothing warns about it.

### Listing 4: Reconstruction: the frog's path and the coins used

```python
def frog_path(h):
    n = len(h)
    f = [0] * n
    parent = [None] * n
    for i in range(1, n):
        f[i], parent[i] = f[i - 1] + abs(h[i] - h[i - 1]), i - 1
        if i >= 2 and f[i - 2] + abs(h[i] - h[i - 2]) < f[i]:   # strict: ties keep i - 1
            f[i], parent[i] = f[i - 2] + abs(h[i] - h[i - 2]), i - 2
    path = [n - 1]
    while parent[path[-1]] is not None:
        path.append(parent[path[-1]])
    return f[n - 1], path[::-1]

def min_coins_used(coins, amount):
    INF = float('inf')
    f = [0] + [INF] * amount
    choice = [None] * (amount + 1)
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and f[a - c] + 1 < f[a]:
                f[a], choice[a] = f[a - c] + 1, c
    if f[amount] == INF:
        return None
    used = []
    while amount > 0:                      # follow the stored choices to 0
        used.append(choice[amount])
        amount -= choice[amount]
    return used

print(frog_path([10, 30, 40, 20]))
print(frog_path([30, 10, 60, 10, 60, 50]))
print(min_coins_used([1, 3, 4], 6), min_coins_used([2], 3))
# (30, [0, 1, 3])
# (40, [0, 2, 4, 5])
# [3, 3] None
```

- Lines 1–12: Next to `f[i]`, store `parent[i]`, the stone the best last jump came from. The strict `<` decides ties in favour of `i − 1`. The walk from `n − 1` back to 0 reverses into the path.
- Lines 14–28: `choice[a]` is the coin that achieved the minimum at amount `a`. Following choices from the target down to 0 lists an optimal multiset; each step removes one coin and lands on a state whose value is one less.

### Listing 5: Reachable states: top-down computes only what the answer needs

```python
def oranges_top_down(n):
    memo = {}
    def f(m):
        if m <= 1:
            return m
        if m not in memo:
            memo[m] = 1 + min(m % 2 + f(m // 2), m % 3 + f(m // 3))
        return memo[m]
    return f(n), len(memo)

def oranges_table(n):
    f = [0] * (n + 1)
    if n >= 1:
        f[1] = 1
    for m in range(2, n + 1):
        f[m] = 1 + min(m % 2 + f[m // 2], m % 3 + f[m // 3])
    return f[n], n + 1

print(oranges_top_down(10), oranges_table(10))
print(oranges_top_down(10**6), oranges_table(10**6))
print(oranges_top_down(2 * 10**9))
# (4, 4) (4, 11)
# (20, 106) (20, 1000001)
# (32, 257)
```

- Lines 1–9: Top-down from `n` reaches only numbers `⌊n / (2^a 3^b)⌋`: `O(log² n)` states, and the recursion is only `O(log n)` deep.
- Lines 11–17: The table version computes every `m` from 2 to `n`: correct, but `10⁶` entries for an answer that needs 106, and impossible for `2 × 10⁹`.

### Listing 6: Space: rolling variables and the in-place update direction

```python
def frog_rolling(h):
    if len(h) == 1:
        return 0
    two_back, one_back = 0, abs(h[1] - h[0])  # f[i - 2], f[i - 1]
    for i in range(2, len(h)):
        two_back, one_back = one_back, min(one_back + abs(h[i] - h[i - 1]),
                                           two_back + abs(h[i] - h[i - 2]))
    return one_back

def binomial_row(n, k, right_to_left=True):
    row = [1] + [0] * k                    # row 0 of Pascal's triangle
    for i in range(1, n + 1):
        cols = range(min(i, k), 0, -1) if right_to_left else range(1, min(i, k) + 1)
        for j in cols:
            row[j] += row[j - 1]           # C(i, j) = C(i-1, j) + C(i-1, j-1)
    return row[k]

print(frog_rolling([10, 30, 40, 20]), frog_rolling([30, 10, 60, 10, 60, 50]))
print(binomial_row(5, 2), binomial_row(5, 2, right_to_left=False))
print(binomial_row(30, 15))
# 30 40
# 10 14
# 155117520
```

- Lines 1–8: The frog reads only the last two states, so two variables replace the table: `O(1)` space. The simultaneous assignment shifts the window.
- Lines 10–16: One array holds a row of Pascal's triangle. Right to left, `row[j - 1]` still holds row `i − 1` when `row[j]` is updated. Left to right, it was already overwritten with row `i`.
- Lines 18–20: Right to left gives `C(5, 2) = 10`; left to right gives 14, a silent wrong answer.

### Listing 7: functools gotchas: keyword arguments, unhashable arguments, lru_cache size

```python
import sys
from functools import cache, lru_cache

@cache
def sq(n):
    return n * n

sq(3)
sq(n=3)                                    # a different key: a second miss
print(sq.cache_info())

@cache
def total(values):
    return sum(values)

try:
    total([1, 2, 3])
except TypeError as e:
    print('TypeError:', e)
print(total((1, 2, 3)))                    # tuples are hashable

sys.setrecursionlimit(10000)
def count_calls(decorator, amount=500, coins=(1, 150, 201)):
    calls = 0
    @decorator
    def f(a):
        nonlocal calls
        calls += 1
        if a == 0:
            return 0
        best = float('inf')
        for c in coins:
            if c <= a:
                best = min(best, 1 + f(a - c))
        return best
    return f(amount), calls

print(count_calls(cache), count_calls(lru_cache()))   # lru_cache() keeps only 128
# CacheInfo(hits=0, misses=2, maxsize=None, currsize=2)
# TypeError: unhashable type: 'list'
# 6
# (53, 501) (53, 1626)
```

- Lines 4–10: The cache key includes how the arguments were passed: `sq(3)` and `sq(n=3)` are stored separately.
- Lines 12–20: Arguments become dictionary keys, so lists fail. Pass tuples, or better, indices into data held outside the function.
- Lines 22–38: `lru_cache()` with no arguments has `maxsize=128`. With more states than that, evicted states are recomputed: 1,626 calls instead of 501 here (and far worse when evictions cascade).

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| top-down (memoization) | reachable states × transition cost | same | all states × transition cost | reachable states + recursion depth | Each reachable state is computed once; every other visit is a lookup. Depth = longest dependency chain from the answer. |
| bottom-up (tabulation) | – | – | all states × transition cost | table size (less with rolling arrays) | The loop visits every state of the table once; no recursion. |
| frog (`n` stones) | – | – | `O(n)` | `O(n)` table, `O(1)` rolling | `n` states × 2 options; `f(i)` reads only `f(i − 1)`, `f(i − 2)`. |
| interval game (`n` items) | – | – | `O(n²)` | `O(n²)` table, `O(n)` one row | `n(n + 1)/2` states `(i ≤ j)` × 2 options. Measured `n = 1000`: table 0.11 s, dict memo 0.45 s. |
| oranges top-down | – | – | `O(log² n)` | `O(log² n)`, depth `O(log n)` | Reached states are `⌊n / (2^a 3^b)⌋` with `a ≤ log₂ n`, `b ≤ log₃ n`. Measured 257 states for `2 × 10⁹`. |
| reconstruction walk | – | – | `O(length of solution)` | `O(states)` for the choice table | One stored choice per step from the answer state to a base state. |
| memo lookup | – | `O(1)` expected (dict), `O(1)` (list) | – | dict ≈ 101 MB vs list ≈ 39 MB per `10⁶` int entries (measured) | Hashing a key and probing vs indexing an array. |

**Theory against practice.** Both forms have the same big-O, but the constant differs by a factor of 3 to 4 in CPython (frog `2 × 10⁵`: 0.137 s vs 0.048 s; interval game `n = 1000`: 0.45 s vs 0.11 s), and top-down has a hard depth limit (998 with `functools.cache`). Top-down wins outright only when it computes far fewer states (oranges: 257 instead of `2 × 10⁹`).

## Worked examples

### The frog both ways on h = [10, 30, 40, 20]

Compute `f(3)` top-down and bottom-up, listing the order in which states become final.

**Step 1.** Top-down: call f(3) → needs f(2) → needs f(1) → needs f(0) = 0 (base, stored first). f(1) = 20 (stored second).

```text
array: [f0:0, f1:20, ·, ·]
highlighted indexes: 0, 1
```

**Step 2.** Back in f(2): its second option reads f(0), found. f(2) = min(20 + 10, 0 + 30) = 30 (stored third). Back in f(3): second option reads f(1), found. f(3) = min(30 + 20, 20 + 10) = 30.

```text
array: [f0:0, f1:20, f2:30, f3:30]
highlighted indexes: 2, 3
```

**Step 3.** Stored order: f0, f1, f2, f3, the DFS finishing order: every state after the states it reads.

**Step 4.** Bottom-up: f[0] = 0 and f[1] = 20 set directly; the loop computes f[2] = 30, then f[3] = 30. Same order, same values, no recursion.

```text
array: [0, 20, 30, 30]
highlighted indexes: 3
```

**Takeaway:** Memoized recursion is a DFS whose finishing order is a valid evaluation order; tabulation writes that order as a loop.

### Filling an interval table in a valid order

Two players alternately take a number from either end of `a = [1, 5, 2]`. Fill `D(i, j) = max(a[i] − D(i + 1, j), a[j] − D(i, j − 1))`, `D(i, i) = a[i]`, in a valid order, and decide whether the first player can avoid losing.

**Step 1.** Diagonal (length 1): `D(0,0) = 1`, `D(1,1) = 5`, `D(2,2) = 2`.

```text
 j=0 j=1 j=2
i=0 1  
i=1  5 
i=2   2
highlighted (row, column): (1, 1) (2, 2) (3, 3)
```

**Step 2.** Row `i = 1` (rows go bottom-up): `D(1, 2) = max(5 − 2, 2 − 5) = 3`.

```text
 j=0 j=1 j=2
i=0 1  
i=1  5 3
i=2   2
highlighted (row, column): (2, 3)
```

**Step 3.** Row `i = 0`: `D(0, 1) = max(1 − 5, 5 − 1) = 4`; `D(0, 2) = max(1 − D(1, 2), 2 − D(0, 1)) = max(−2, −2) = −2`.

```text
 j=0 j=1 j=2
i=0 1 4 -2
i=1  5 3
i=2   2
highlighted (row, column): (1, 3)
```

**Step 4.** The first player loses by 2 whatever they do (take 1: the opponent takes 5; take 2: the opponent takes 5). Filling rows top-down instead would read `D(1, 2)` as 0 and report `D(0, 2) = 1`.

**Takeaway:** Read off the dependencies (row below, cell to the left) and choose a loop order that finishes them first: rows decreasing, columns increasing.

### Reconstructing a solution from stored choices

Coins `[1, 3, 4]`, amount 6. Build `f` and `choice` (listing 4) and recover the coins; then do the same for the frog on `[30, 10, 60, 10, 60, 50]`.

**Step 1.** Coins: `f = 0, 1, 2, 1, 1, 2, 2`; `choice` (first coin achieving the strict minimum, coins tried in order 1, 3, 4) `= –, 1, 1, 3, 4, 1, 3`.

```text
array: [–, 1, 1, 3, 4, 1, 3]
highlighted indexes: 6
```

**Step 2.** Walk: at 6 take `choice[6]` = 3 → 3; take `choice[3]` = 3 → 0. Coins [3, 3]: two coins, matching `f(6) = 2`.

```text
array: [–, 1, 1, 3, 4, 1, 3]
highlighted indexes: 3, 6
```

**Step 3.** Frog: `f(2)`: from 1 costs `20 + 50 = 70`, from 0 costs `0 + 30 = 30`: parent 0. `f(3)`: from 2 `30 + 50 = 80`, from 1 `20 + 0 = 20`: parent 1. `f(4)`: from 3 `20 + 50 = 70`, from 2 `30 + 0 = 30`: parent 2. `f(5)`: from 4 `30 + 10 = 40`, from 3 `20 + 40 = 60`: parent 4. So `f = 0, 20, 30, 20, 30, 40` and parents `–, 0, 0, 1, 2, 4`.

```text
array: [0, 20, 30, 20, 30, 40]
highlighted indexes: 0, 2, 4, 5
```

**Step 4.** Walk from 5: 5 ← 4 ← 2 ← 0. Path [0, 2, 4, 5] of cost 30 + 0 + 10 = 40 = `f(5)`. Listing 4 prints the same.

**Takeaway:** Store the winning choice next to each value; one walk from the answer state recovers an optimal solution in time proportional to its length.

### Only the reachable states: oranges for n = 10

Each day you may eat one orange, or eat `n/2` if `n` is even, or eat `2n/3` if `n` is divisible by 3. Using `f(m) = 1 + min(m mod 2 + f(⌊m/2⌋), m mod 3 + f(⌊m/3⌋))`, `f(0) = 0`, `f(1) = 1`, compute `f(10)` top-down and list the states computed.

**Step 1.** `f(10) = 1 + min(0 + f(5), 1 + f(3))`. Needs `f(5)` and `f(3)`.

**Step 2.** `f(5) = 1 + min(1 + f(2), 2 + f(1))`; `f(2) = 1 + min(0 + f(1), 2 + f(0)) = 1 + min(1, 2) = 2`; so `f(5) = 1 + min(3, 3) = 4`.

**Step 3.** `f(3) = 1 + min(1 + f(1), 0 + f(1)) = 1 + 1 = 2`. Then `f(10) = 1 + min(4, 3) = 4`: eat 1 (9 left), eat 6 (3), eat 2 (1), eat 1.

```text
array: [m=10, m=5, m=3, m=2]
highlighted indexes: 0, 2
```

**Step 4.** Memo states: 10, 5, 3, 2 (plus the bases 0 and 1): 4 stored values, against 11 table entries. For `n = 2 × 10⁹` the memo holds 257 values (listing 5). Why the recurrence is correct (never eat single oranges longer than the remainder before dividing) is proved in practice problem 4.

**Takeaway:** When transitions jump far, top-down touches a tiny fraction of the state space; a table would have to allocate all of it.

## Mistakes and edge cases

### A loop order that reads unfinished states

Python does not complain when a table entry is read before it is computed: it holds the initial 0 (or `∞`). The interval game with rows in increasing `i` reports a win (1) instead of a loss (−2). Before writing the loops, list what each state reads and check that the loops reach those states first.

### A module-level cache shared across inputs

A `@cache` function defined at module level that reads a global array keeps answers from the previous input. Online judges that call the solution several times then fail on the second test. Define the memoized function inside the solving function, or `cache_clear()` it.

### `lru_cache()` without `maxsize=None`

The default keeps 128 entries. A DP with more states recomputes evicted ones: 1,626 calls instead of 501 in listing 7, and much worse when an evicted state has a large subtree. Use `@cache` or `@lru_cache(maxsize=None)`.

### Deep recursion on large inputs

A top-down DP over `10⁵` positions recurses `10⁵` deep. With `functools.cache` it fails at depth 999 even with `sys.setrecursionlimit(10**6)` (measured); with a dict memo and a raised limit it works on CPython 3.12+, but not reliably elsewhere. Tabulate, warm the cache in dependency order, or use an explicit stack.

### In-place update in the wrong direction

One-row Pascal (or 0/1 knapsack) updated left to right reads values already overwritten in the same pass: `C(5, 2)` comes out as 14. When a row is reused, the direction must make every read see the previous row's value: right to left when the update reads `row[j - 1]`.

### "Top-down is always slower" (or "always simpler")

It is slower per state (3 to 4 times in the measurements here) but can compute exponentially fewer states (oranges: 257 instead of `2 × 10⁹`). It is simpler to write but harder to space-optimize. Choose by the state space: dense and all needed → table; sparse or far-jumping → memo.

### Boundaries in the table

Base entries must be set before the loop, and the loop must not read outside the table (`f[i - 2]` at `i = 1`, `D[i + 1][j]` at `i = n − 1`). Two common fixes: start the loop after the base cases, or pad the table with a sentinel row or column whose value is the neutral element. The frog with a single stone (`n = 1`) and the game with one item are the usual test cases.

### Not being able to convert between the forms

A common follow-up is "can you do it without recursion?" or "can you reduce the memory?". Answer in three steps: the memo key becomes the table index; the base cases become initial entries; the dependencies give the loop order (and, if they span a fixed window, how many rows to keep). Then state the new space bound.

## Summary

- **Same recurrence, two orders.** Top-down = recursion + memo (lazy, only reachable states); bottom-up = loop over a table in a valid order. Same values, same big-O when all states are needed.
- **Order = topological order of the state DAG** (dependencies first). Memoized recursion is a DFS whose finishing order is valid automatically; a table loop must be chosen by reading the dependencies. A wrong order is silent ([1, 5, 2]: 1 instead of −2). A cycle means no order: add a monotone dimension (steps) or use shortest paths.
- **Trade-offs (measured):** top-down is 3–4× slower per state (interval game `n = 1000`: 0.45 s vs 0.11 s) but can touch far fewer states (oranges `2 × 10⁹`: 257). Tables have no recursion and roll easily.
- **Python:** `@cache` needs hashable args, keys differ for keyword calls, outlives inputs (define inside the solver), `lru_cache()` keeps only 128. **Depth:** `functools.cache` stopped at 998 even with the limit at `10⁶`; a dict memo reached 200,000 (CPython 3.13.5). Tabulate, warm up in order, or use an explicit stack.
- **Memory:** dict ≈ 101 MB vs list ≈ 39 MB per `10⁶` int entries; use lists for dense integer states.
- **Reconstruction:** store the winning choice per state; walk from the answer state to a base state (`O(solution length)`). Encode tie preferences in the comparison.
- **Space:** keep only what is still read (frog: two variables; Pascal: one row). In-place direction matters: right to left when reading `row[j - 1]` (left to right gives `C(5, 2) = 14`). Rolling discards what reconstruction needs.

### Templates

#### Top-down with a fresh cache per input

```python
from functools import cache

def solve(h):
    @cache
    def f(i):                              # state
        if i == 0:
            return 0                       # base
        options = [f(j) + abs(h[i] - h[j]) for j in (i - 1, i - 2) if j >= 0]
        return min(options)                # transition
    return f(len(h) - 1)                   # answer (depth = n: fine for n < 1000)

print(solve([10, 30, 40, 20]))
# 30
```

#### Bottom-up with choices for reconstruction

```python
def solve(h):
    n = len(h)
    f = [0] * n
    choice = [-1] * n
    for i in range(1, n):                  # order: every j < i is final
        for j in (i - 1, i - 2):
            if j >= 0 and (choice[i] == -1 or f[j] + abs(h[i] - h[j]) < f[i]):
                f[i], choice[i] = f[j] + abs(h[i] - h[j]), j
    path, i = [], n - 1
    while i != -1:
        path.append(i)
        i = choice[i]
    return f[n - 1], path[::-1]

print(solve([10, 30, 40, 20]))
# (30, [0, 1, 3])
```

#### Rolling window (value only)

```python
def solve(h):
    if len(h) == 1:
        return 0
    prev2, prev1 = 0, abs(h[1] - h[0])
    for i in range(2, len(h)):
        prev2, prev1 = prev1, min(prev1 + abs(h[i] - h[i - 1]), prev2 + abs(h[i] - h[i - 2]))
    return prev1

print(solve([10, 30, 40, 20]))
# 30
```

## Practice problems

### Binomial coefficient by Pascal's rule

- Level: beginner
- Patterns: 2D / grid DP, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/#pr-memoization-and-tabulation-binomial

Return `C(n, k)`, the number of `k`-element subsets of an `n`-element set, using only Pascal's rule `C(n, k) = C(n − 1, k − 1) + C(n − 1, k)` with `C(n, 0) = C(n, n) = 1` (no factorials). Use `O(k)` extra space.

#### Examples

```text
n = 5, k = 2
=> 10

n = 20, k = 10
=> 184756
```

#### Constraints

- `0 ≤ k ≤ n ≤ 1000`

#### Hints

1. The direct recursion makes `2C(n, k) − 1` calls: try `n = 30`, `k = 15`.
2. States `(i, j)` with `j ≤ min(i, k)`; row `i` reads only row `i − 1`.
3. Keep one row and update it in place. Which direction keeps `row[j - 1]` from the previous row?

#### Brute force

Pascal's rule as a plain recursion, no memo.

```python
def binomial(n, k):
    if k == 0 or k == n:
        return 1
    return binomial(n - 1, k - 1) + binomial(n - 1, k)
```

Time: `Θ(C(n, k))` calls (exponential for `k ≈ n/2`). Space: `O(n)` stack.

#### Optimized solution

Tabulate row by row in one array of length `k + 1`, updating right to left.

```python
def binomial(n, k):
    row = [1] + [0] * k
    for i in range(1, n + 1):
        for j in range(min(i, k), 0, -1):  # right to left: row[j - 1] is still row i - 1
            row[j] += row[j - 1]
    return row[k]
```

Time: `O(n · k)`. Space: `O(k)`.

#### Why it works

**Invariant:** after iteration `i`, `row[j]` `= C(i, j)` for `0 ≤ j ≤ k` (with `C(i, j) = 0` for `j > i`). It holds for `i = 0`. In iteration `i`, when `row[j]` is updated (right to left), `row[j]` still holds `C(i − 1, j)` and `row[j - 1]` still holds `C(i − 1, j − 1)`, because smaller indices are updated later in the same pass; their sum is `C(i, j)` by Pascal's rule. `row[0]` stays 1 `= C(i, 0)`, and entries with `j > i` stay 0 because the loop starts at `min(i, k)`. The brute force has a call tree with one leaf per path in Pascal's triangle, i.e. `C(n, k)` leaves.

### Minimum path sum in a triangle

- Level: easy
- Patterns: 2D / grid DP
- On the page: https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/#pr-memoization-and-tabulation-triangle

Given a triangle as a list of rows (row `r` has `r + 1` numbers), find the minimum sum of a path from the top to the bottom row, where from position `c` in row `r` you may move to position `c` or `c + 1` in row `r + 1`. Use `O(n)` extra space for `n` rows.

#### Examples

```text
triangle = [[2], [3, 4], [6, 5, 7], [4, 1, 8, 3]]
=> 11

triangle = [[-10]]
=> -10
```

- 2 + 3 + 5 + 1.

#### Constraints

- `1 ≤ n ≤ 200`
- `−10⁴ ≤` values `≤ 10⁴`

#### Hints

1. State `f(r, c)` = minimum sum from `(r, c)` down to the bottom. What does it read?
2. `f(r, c) = triangle[r][c] + min(f(r + 1, c), f(r + 1, c + 1))`; the bottom row is the base.
3. Rows go from the bottom up, and row `r` reads only row `r + 1`: one array, updated left to right (position `c` reads `c` and `c + 1`, neither yet overwritten).

#### Brute force

Try every path recursively: `2^(n−1)` paths.

```python
def minimum_total(triangle):
    n = len(triangle)
    def go(r, c):
        if r == n - 1:
            return triangle[r][c]
        return triangle[r][c] + min(go(r + 1, c), go(r + 1, c + 1))
    return go(0, 0)
```

Time: `O(2ⁿ)`. Space: `O(n)` stack.

#### Optimized solution

Bottom-up from the last row in a single array.

```python
def minimum_total(triangle):
    best = list(triangle[-1])              # f(n - 1, c) for every c
    for r in range(len(triangle) - 2, -1, -1):
        for c in range(r + 1):             # left to right: reads best[c], best[c + 1] of row r + 1
            best[c] = triangle[r][c] + min(best[c], best[c + 1])
    return best[0]
```

Time: `O(n²)`. Space: `O(n)`.

#### Why it works

**Recurrence:** a path from `(r, c)` takes its own value and continues from `(r + 1, c)` or `(r + 1, c + 1)`; the best continuation from each is `f` of that cell (optimal substructure: the rest of an optimal path is an optimal path from its start, by cut and paste). **Order:** rows bottom-up; when row `r` is processed, `best` holds row `r + 1`. **In place:** updating `best[c]` left to right reads `best[c]` and `best[c + 1]`; `best[c + 1]` has not been overwritten yet in this pass, and `best[c]` is read before being written. After the pass, `best[0 … r]` holds row `r` (the last entry, `best[r + 1]`, is no longer used). Answer `f(0, 0)` = `best[0]`.

### Predict the winner

- Level: medium
- Patterns: Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/#pr-memoization-and-tabulation-predict-winner

Two players take turns removing a number from either end of the array `nums`, adding it to their own score; player 1 moves first and both play optimally. Return `True` if player 1 ends with a score **at least** player 2's.

#### Examples

```text
nums = [1, 5, 2]
=> False

nums = [1, 5, 233, 7]
=> True
```

- Whatever player 1 takes, player 2 takes 5.
- Player 1 takes 1; whichever end player 2 takes, player 1 gets 233.

#### Constraints

- `1 ≤ len(nums) ≤ 20` (the DP handles thousands)
- `0 ≤ nums[i] ≤ 10⁷`

#### Hints

1. Track the score **difference** (mover minus opponent): then both players maximize the same quantity from their own point of view.
2. `D(i, j)` = best difference the player to move can force on `nums[i..j]`. Taking `nums[i]` leaves the opponent with `D(i + 1, j)`.
3. `D(i, j) = max(nums[i] − D(i + 1, j), nums[j] − D(i, j − 1))`. Answer: `D(0, n − 1) ≥ 0`. Fill rows with decreasing `i`.

#### Brute force

Minimax recursion over every sequence of moves, without memo.

```python
def predict_the_winner(nums):
    def diff(i, j):
        if i > j:
            return 0
        return max(nums[i] - diff(i + 1, j), nums[j] - diff(i, j - 1))
    return diff(0, len(nums) - 1) >= 0
```

Time: `O(2ⁿ)`. Space: `O(n)` stack.

#### Optimized solution

Tabulate `D` over intervals in one array: row `i` (from `n − 1` down to 0) overwrites row `i + 1` left to right.

```python
def predict_the_winner(nums):
    n = len(nums)
    D = list(nums)                         # D[j] = D(j, j): the diagonal
    for i in range(n - 2, -1, -1):
        for j in range(i + 1, n):          # D[j] holds D(i+1, j); D[j-1] already holds D(i, j-1)
            D[j] = max(nums[i] - D[j], nums[j] - D[j - 1])
    return D[n - 1] >= 0
```

Time: `O(n²)`. Space: `O(n)`.

#### Why it works

**Zero-sum recurrence.** Let `D(i, j)` be the best (mover − opponent) difference on `nums[i..j]`. If the mover takes `nums[i]`, the opponent becomes the mover on `nums[i+1..j]` and, playing optimally, achieves `D(i + 1, j)` from their side, so the mover's difference is `nums[i]` `− D(i + 1, j)`; similarly for `nums[j]`. The mover picks the larger (induction on the interval length). Player 1 does at least as well as player 2 iff `D(0, n − 1) ≥ 0`.

**One-array order.** Before row `i` is processed, `D[j]` `= D(i + 1, j)` for every `j > i`, and `D[i]` still holds its initial value `nums[i]` `= D(i, i)`, because the rows processed earlier (larger `i′`) only write indices greater than `i′`. Going left to right, the update of `D[j]` reads `D[j]` `= D(i + 1, j)` (not yet overwritten in this row) and `D[j - 1]` `= D(i, j − 1)` (just written, or `nums[i]` when `j = i + 1`). After the row, `D[j]` `= D(i, j)` for all `j ≥ i`: the invariant for row `i − 1`. At the end `D[n - 1]` `= D(0, n − 1)`. Fuzzed against the brute force on 3,000 random arrays.

### Minimum days to eat n oranges

- Level: hard
- Patterns: 1D DP, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/#pr-memoization-and-tabulation-oranges

You have `n` oranges. Each day you do exactly one of: eat one orange; if the number left is divisible by 2, eat half of them; if it is divisible by 3, eat two thirds of them. Return the minimum number of days to eat all of them.

#### Examples

```text
n = 10
=> 4

n = 6
=> 3
```

- 10 → 9 → 3 → 1 → 0.
- 6 → 3 → 1 → 0 (or 6 → 2 → 1 → 0).

#### Constraints

- `1 ≤ n ≤ 2 × 10⁹`

#### Hints

1. BFS over the counts `n, n − 1, …` is correct but has `n` states: far too many for `2 × 10⁹`.
2. Eating single oranges is only useful to reach a multiple of 2 or 3. Before dividing by 2, eat at most `n mod 2` singles; before dividing by 3, at most `n mod 3`. Why?
3. `f(n) = 1 + min(n mod 2 + f(⌊n/2⌋), n mod 3 + f(⌊n/3⌋))`, `f(0) = 0`, `f(1) = 1`. Memoize top-down: few states are reachable.

#### Brute force

BFS over oranges-left, with the three moves as edges: the first time 0 is reached gives the minimum days.

```python
from collections import deque

def min_days(n):
    dist = {n: 0}
    queue = deque([n])
    while queue:
        m = queue.popleft()
        if m == 0:
            return dist[m]
        moves = [m - 1]
        if m % 2 == 0:
            moves.append(m // 2)
        if m % 3 == 0:
            moves.append(m // 3)
        for x in moves:
            if x not in dist:
                dist[x] = dist[m] + 1
                queue.append(x)
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Top-down memo on the normalized recurrence; only numbers `⌊n / (2^a 3^b)⌋` are reached.

```python
def min_days(n):
    memo = {}
    def f(m):
        if m <= 1:
            return m
        if m not in memo:
            memo[m] = 1 + min(m % 2 + f(m // 2), m % 3 + f(m // 3))
        return memo[m]
    return f(n)
```

Time: `O(log² n)` states, `O(1)` each. Space: `O(log² n)`, depth `O(log n)`.

#### Why it works

**Normalization.** Take an optimal schedule and look at a run of single eats followed by a halving. If the run has `s ≥ 2` singles, replace "two singles, then halve" (`m → m − 2 → (m − 2)/2`, 3 days) by "halve, then one single" (`m → m/2 → m/2 − 1`, 2 days, valid because `m − 2` even means `m` even): fewer days, same result. So in an optimal schedule a run before a halving has fewer than 2 singles, and it must make the count even, so it has exactly `m mod 2`. Likewise "three singles, then divide by 3" (`m − 3 → (m − 3)/3`, 4 days) becomes "divide, then one single" (2 days), so a run before a division by 3 has exactly `m mod 3` singles. A final run of singles down to 0 from `m ≥ 2` is never better than the recurrence's options either: by induction `f(k) ≤ k`, so `1 + m mod 2 + f(⌊m/2⌋) ≤ 2 + ⌊m/2⌋ ≤ m` for `m ≥ 3`, and `f(2) = 2`.

**States and correctness.** So `f(m)` = 1 + the better of "`m mod 2` singles, then halve" and "`m mod 3` singles, then divide by 3"; induction on `m` (every transition goes to a smaller number) proves it. Reached states are of the form `⌊n / (2^a 3^b)⌋` (since `⌊⌊n/x⌋/y⌋ = ⌊n/(xy)⌋`), at most `(log₂ n + 1)(log₃ n + 1)`: 257 for `2 × 10⁹` (measured). A table over `0 … n` would need `n + 1` entries. The BFS brute force is correct by the BFS layer argument and was fuzzed against the memo for every `n ≤ 3000`.

### Largest divisible subset (with reconstruction)

- Level: interview
- Patterns: 1D DP, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/#pr-memoization-and-tabulation-largest-divisible-subset

Given a list of distinct positive integers `nums`, return a largest subset in which every pair `(x, y)` satisfies `x mod y = 0` or `y mod x = 0`. Return its elements in increasing order; if several subsets have the maximum size, any one is accepted.

#### Examples

```text
nums = [1, 2, 3]
=> [1, 2] (or [1, 3])

nums = [1, 2, 4, 8]
=> [1, 2, 4, 8]
```

#### Constraints

- `1 ≤ len(nums) ≤ 1000`
- `1 ≤ nums[i] ≤ 2 × 10⁹`, distinct

#### Hints

1. Sort. In a sorted divisible subset, each element divides the next: it is a **chain**.
2. If `a ∣ b` and `b ∣ c` then `a ∣ c`, so a chain only needs each element to divide the next one. State `f(i)` = size of the longest chain ending at `nums[i]`.
3. `f(i) = 1 + max over j < i with nums[i] mod nums[j] = 0 of f(j)`. Store the `j` that achieved it, then walk back from the best `i`.

#### Brute force

Check every subset, largest first.

```python
from itertools import combinations

def largest_divisible_subset(nums):
    nums = sorted(nums)
    for size in range(len(nums), 0, -1):
        for combo in combinations(nums, size):
            if all(combo[k + 1] % combo[k] == 0 for k in range(size - 1)):
                return list(combo)
    return []
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

Longest-chain DP over the sorted list with parent pointers; reconstruct from the best end.

```python
def largest_divisible_subset(nums):
    nums = sorted(nums)
    n = len(nums)
    size = [1] * n
    parent = [-1] * n
    for i in range(n):
        for j in range(i):
            if nums[i] % nums[j] == 0 and size[j] + 1 > size[i]:
                size[i], parent[i] = size[j] + 1, j
    end = max(range(n), key=lambda i: size[i])
    chain = []
    while end != -1:
        chain.append(nums[end])
        end = parent[end]
    return chain[::-1]
```

Time: `O(n²)`. Space: `O(n)`.

#### Why it works

**Structure.** In sorted order, a set is divisible iff each element divides the next: necessity is immediate (consecutive pairs are pairs), and sufficiency follows from transitivity of divisibility. So the problem is the longest path in the DAG "`j → i` if `j < i` and `nums[j]` divides `nums[i]`", a DP in increasing index order. **Recurrence:** the longest chain ending at `i` is `i` alone or a longest chain ending at some divisor-predecessor `j`, extended by `i` (decomposition: drop the last element of a chain ending at `i`; achievability: extend a chain at `j`, valid by transitivity). **Reconstruction:** `parent[i]` is the `j` achieving `size[i]`, so following parents from the index with the largest size visits a chain of exactly that size, built backwards. **Interview notes:** say why sorting makes pairwise divisibility local; mention that the same "longest chain + parent" template solves LIS in `O(n²)` ([Longest Increasing Subsequence](https://sanoy24.github.io/dsa-academy-site/lis/index.md)).

Next chapter: [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md)
