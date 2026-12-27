---
title: "Backtracking"
description: "One backtracking template for subsets, permutations and combinations, handling duplicates, and pruning the search tree. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/backtracking/
chapter: 48
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["recursion"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Backtracking

Subsets, permutations and combinations, with pruning.

Chapter 48 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Model a search as a **state-space tree** (node = partial solution, edge = one choice) and estimate its cost as **number of nodes × work per node**.
- Write any backtracking search from the **choose / explore / unchoose** template, and keep the shared state correct on the way back up (copy when recording, undo every change).
- Generate **subsets** (`2ⁿ`), **combinations** (`C(n, k)`) and **permutations** (`n!`) and justify each bound, including why `Θ(n · n!)` is optimal for listing permutations.
- Remove **duplicate** results from inputs with repeated values by sorting and skipping equal siblings, and prove that every distinct result is produced exactly once.
- Add **pruning** and argue it is safe (the cut subtree contains no solution), with a counterexample showing an unsafe prune (negative numbers).
- Solve constraint problems (n-queens, Sudoku, parentheses, grid word search) with `O(1)` conflict checks, and say honestly when the result is still exponential.

**Builds on:**

- [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): You need the choose / recurse / undo template from that chapter (its "all subsets" interview problem), the rule "record `path[:]`, never `path`", strong induction to prove a recursive function correct, and the cost model "time ≈ number of calls × work per call, stack space = maximum depth".

## Introduction

You are in a maze with no map. At each junction you pick a corridor and walk on. If you hit a dead end, you walk **back to the last junction** and try a corridor you have not tried yet. If every corridor from a junction fails, you walk back further. You never repeat a corridor from the same junction, and you never need a map, only the trail of choices that brought you here. That is **backtracking**: build a solution one choice at a time, and undo the latest choice the moment it cannot lead anywhere.

Many interview problems are this maze in disguise: "all subsets", "all permutations", "place 8 queens", "fill in a Sudoku", "every way to split a string into palindromes". The answers themselves are often exponential in number, so no trick makes them polynomial. What backtracking gives you is a **systematic** search that never misses an answer, never produces one twice, and stops exploring a branch as soon as it is doomed. For 10 queens on a `10 × 10` board, checking all `10! = 3,628,800` queen-per-row-and-column arrangements took **3.99 s** in CPython; backtracking, which abandons a row as soon as two queens attack, visited **35,539** partial boards in **0.075 s**.

**Predict:** How many different orderings (permutations) does the list `[1, 2, 3, 4]` have?

**Answer:** 24. **24** `= 4!`: 4 choices for the first position, then 3, then 2, then 1. Listing all of them is the permutation search of section D, and its tree has exactly `4!` leaves.

## The state-space tree and the template

Every backtracking algorithm searches a tree that is never stored. Its **nodes** are partial solutions (the choices made so far), its **edges** are single choices, and its **leaves** are either complete solutions or dead ends. The recursion walks this tree depth first: the call stack is the path from the root to the current node, so the memory needed is only the **depth**, even when the tree has millions of nodes.

```text
tree, children indented under their parent:
∅
  1
    12
      123
    13
  2
    23
  3
```

Subsets of `[1, 2, 3]` as a tree. A child adds one element whose index is **larger** than every index already chosen, so each subset appears exactly once, in a fixed order. All 8 nodes are answers: `2³ = 8` subsets.

Three questions define any backtracking search. **What is the state?** (the partial solution, plus anything needed to check it quickly). **What are the choices at a node?** (the ways to extend it). **When is a node complete, and when is it dead?** The code is then always the same shape (listing 1 is its first instance):

```text
backtrack(state):
    if state is a complete solution:
        record a COPY of it            # the state keeps changing after this
        return                         # (or keep going, if longer solutions also count)
    for each choice available at state:
        if choice cannot lead to a solution:
            skip it                    # pruning
        CHOOSE:   apply the choice to state
        EXPLORE:  backtrack(state)
        UNCHOOSE: undo exactly what CHOOSE did
```

The choose / explore / unchoose template. The undo step restores the state to what it was before the choice, so the next sibling starts from the same node.

> **Why the template visits every node exactly once**
>
> **Claim:** if `backtrack(state)` is called with the state of node `v`, it visits every node of `v`'s subtree exactly once and returns with the state restored to `v`. **Proof** by strong induction on the height of the subtree. A leaf returns at once, state untouched. Otherwise, for each child `c` in turn: CHOOSE turns the state into `c`'s state, the recursive call (by the induction hypothesis) visits `c`'s subtree once and returns with `c`'s state, and UNCHOOSE turns it back into `v`'s state. So each child starts from the correct state, the subtrees are disjoint, and `v` is restored at the end. ∎ The undo is not optional: without it, the second child starts from the first child's state.

**Cost model.** Time `=` (number of nodes visited) × (work per node) + (cost of recording each solution). Space `=` depth × (state per level) + the output. Pruning only ever **removes** nodes, so the unpruned tree size is always an upper bound, and the number of solutions is always a lower bound (each must be written down). Every estimate in this chapter comes from those two numbers.

## Subsets, combinations, permutations: three trees and their sizes

Almost every enumeration problem is one of three trees, or a filtered version of one. Knowing their exact sizes tells you, before writing code, whether the input size is feasible.

Sizes of the three basic trees. `n = 20` gives `2²⁰ ≈ 10⁶` subsets (fine); `n = 10` gives `10! ≈ 3.6 × 10⁶` permutations (fine); `n = 13` gives `6.2 × 10⁹` permutations (hopeless in Python).

| family | choice at a node | answers | nodes in the tree | time to list all |
| --- | --- | --- | --- | --- |
| subsets of `n` | add any later index (or: include / exclude the next item) | `2ⁿ` | `2ⁿ` (include/exclude tree: `2ⁿ⁺¹ − 1`) | `Θ(n · 2ⁿ)` |
| combinations, size `k` | add a later index while fewer than `k` are chosen | `C(n, k)` | `≤ C(n, 0) + … + C(n, k)` | `O(k · C(n, k))` with pruning |
| permutations of `n` | append any unused item | `n!` | `Σ n!/(n − d)!` over depths `d`, `< e · n!` | `Θ(n · n!)` |

> **Counting the permutation tree**
>
> At depth `d` a node is an ordered choice of `d` distinct items: `n(n − 1)…(n − d + 1) = n!/(n − d)!` nodes. Summing over `d = 0 … n` and writing `j = n − d`: `Σ n!/j! = n! · (1/0! + 1/1! + … + 1/n!) < e · n!`, since `Σ 1/j! = e ≈ 2.718`. So the tree has fewer than `3 · n!` nodes. Each node scans all `n` items to find the unused ones, and each of the `n!` leaves copies a path of length `n`, so the total is `Θ(n · n!)`. That is **optimal** for listing: the output itself has `n!` lists of length `n`.

**Subsets.** With the "add a later index" tree (figure above) every node is a subset, so recording at every node gives all `2ⁿ` with no wasted nodes. Copying each one costs its length, and the average length is `n/2`, so listing all subsets is `Θ(n · 2ⁿ)`, also optimal. Measured: all `2²⁰ = 1,048,576` subsets of 20 items in **0.91 s**; all `9! = 362,880` permutations in **1.04 s** (and `10!` in 9.1 s, the factor 10 the formula predicts). `itertools.permutations`, written in C, lists `9!` tuples in 0.078 s; use it when you need every permutation and no pruning.

> **Combinations: pruning by counting what is left**
>
> To choose `k` of the indices `0 … n − 1`, a node with `|path|` chosen items still needs `need = k − |path|` more, all from indices `≥ i` if the next pick is `i`. Indices `i … n − 1` number `n − i`, so the pick `i` can lead to a solution **only if** `n − i ≥ need`, that is `i ≤ n − need`. Listing 2 stops its loop there. With this bound **every node lies on a path to a leaf** (each node can still be completed), so the tree has at most `k + 1` nodes per answer, plus the root: `O(k · C(n, k))` work including the copies.

## Keeping shared state correct

Backtracking code usually shares **one** mutable `path` (and helpers like a `used` array or a set of occupied columns) between all calls, because copying the state at every node would add a factor of the depth. Sharing has two rules:

1. **Record a copy.** `out.append(path)` stores a reference to the one list, which is empty again when the search ends: every recorded "answer" becomes `[]`. Write `out.append(path[:])` (or `tuple(path)`, or `"".join(path)`).
2. **Undo every change, in reverse order.** If CHOOSE did `path.append(x)`, `used[i] = True` and `cols.add(c)`, UNCHOOSE does `cols.remove(c)`, `used[i] = False`, `path.pop()`. An early `return` between choose and unchoose skips the undo; put the return before CHOOSE or after UNCHOOSE.

**The immutable alternative.** Pass the state as an argument that is rebuilt for each child: `go(i + 1, expr + "+" + s)`. Nothing needs undoing, because the caller's `expr` never changed. The cost is a new object per node (length up to the depth). It is the clearer choice when the state is a short string or a number, as in the mastery challenge; for lists, the shared-path version saves a factor of the depth.

> **The aliasing bug in one line**
>
> ```python
> out, path = [], []
> def go(i):
>     if i == 2:
>         out.append(path)       # BUG: the same list object every time
>         return
>     for x in 'ab':
>         path.append(x); go(i + 1); path.pop()
> go(0)
> print(out)                     # [[], [], [], []]
> ```
>
> Four answers, all the same empty list. With `path[:]` it prints the four strings of length 2.

## Duplicates in the input: sort, then skip equal siblings

For `[1, 2, 2]` the subset tree produces `[1, 2]` twice (with the first 2 or the second 2) and `[2]` twice. Building everything and putting it in a set works but wastes the duplicated subtrees, which can be exponentially many. The standard fix works **inside** the search: sort the input so equal values are adjacent, and at each node never choose the same **value** twice among siblings: `if i > start and a[i] == a[i - 1]: continue` (listing 4).

> **Why each distinct subset is produced exactly once**
>
> Write a sub-multiset of the sorted input as a sorted sequence of values. **At most once:** two different children of a node pick different values (equal siblings are skipped), so they lead to subtrees whose sequences differ at that position; by induction, no sequence is produced twice. **At least once:** a sorted sequence `v₁ ≤ v₂ ≤ …` is produced by always choosing, at each node, the **first** index `≥ start` holding the next value `vₜ`. That index is never skipped, because the element before it (if it is at an index `≥ start`) has a different value. Every later copy of `vₜ` is still available deeper down, since all indices after the chosen one remain. ∎

**Permutations of a multiset** (practice problem 3) use the same idea in another form: sort, and use equal values **left to right**, so a copy may be used only if the previous equal copy is already in the path: skip `i` when `a[i] == a[i - 1] and not used[i - 1]`. Then each distinct arrangement corresponds to exactly one way of assigning the copies, and the tree has one leaf per distinct permutation, `n!/(m₁! m₂! …)` for multiplicities `mᵢ`.

> **`i > start`, not `i > 0`**
>
> The skip compares **siblings**. With `i > 0` the first child of a node is skipped whenever it equals the element just before it, which is a parent's choice, not a sibling: for `[2, 2]` the subset `[2, 2]` would never be produced. Test every duplicate-handling search on an input like `[2, 2]` or `[1, 2, 2]`.

## Pruning, and how to know a prune is safe

**Pruning** means skipping a choice (and its whole subtree) because it cannot lead to an answer. It is what turns a brute-force enumeration into a usable search. There are two kinds: **feasibility** ("this partial solution already breaks a rule, or cannot be completed") and **bounding** in optimisation problems ("even the best completion cannot beat the best answer found so far").

> **The safety rule**
>
> A prune is correct exactly when **no node in the removed subtree is an answer** (or, for bounds, a strictly better answer). Pruning cannot create answers, so the result is a subset of the unpruned answers; safety guarantees it is all of them. In practice you prove safety with a **monotone** quantity: some value that can only move in one direction as the path grows (a sum of positive numbers only grows, the number of free columns only shrinks). If it has already passed the limit, every extension has too.

**Combination sum** (listing 5): choose candidates (reuse allowed) that add up to `target`. All candidates are positive, so the running sum only grows. Sort them; when `cands[i] > remaining`, every later candidate is at least as large, and every deeper choice only adds more, so `break` ends the whole loop, not just this child. On `[2, 3, 6, 7]`, target 7, the search makes 10 calls with the sorted break, 28 without it (both find `[2, 2, 3]` and `[7]`).

> **An unsafe prune: negative numbers**
>
> Subset sum on `[3, -2]` with target 1. Pruning "stop when the sum exceeds the target" cuts the path `[3]` (sum 3 > 1), and with it the only answer `[3, -2]`. The monotone argument fails because a negative item can **decrease** the sum. With negatives you need a different bound (for example, the sum of all remaining negative items), or no sum pruning at all.

**`break` versus `continue`.** `break` is correct only when the loop runs in an order where failure is monotone (sorted candidates, sorted by size). In an unsorted loop a too-large candidate says nothing about the next one; use `continue`. The difference shows up only on some inputs, which is why it is a classic bug: `[7, 2, 3]` unsorted with `break` finds nothing for target 5.

## Constraint search: n-queens

Place `n` queens on an `n × n` board so that no two share a row, a column or a diagonal. Choosing which cells hold queens naively is `C(64, 8) = 4,426,165,368` boards for `n = 8`. Three observations shrink the tree. **One queen per row**, so the state is "rows `0 … r − 1` are filled" and the choice is the column for row `r` (`8⁸ = 16,777,216` leaves). **Columns are distinct**, so this is a permutation (`8! = 40,320`). And **diagonal conflicts are detected as soon as they occur**, so most partial boards die early: backtracking makes only **2,057** calls for `n = 8` and finds all **92** solutions.

The checks are `O(1)` with three sets, using the diagonal labels from [Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md): cells on one "\"-diagonal share `r − c`, cells on one "/"-diagonal share `r + c`. A column `c` is free for row `r` exactly when `c`, `r - c` and `r + c` are all absent from their sets (listing 6).

```text
· Q · ·
· · · Q
Q · · ·
· · Q ·
highlighted (row, column): (0, 1) (1, 3) (2, 0) (3, 2)
```

The first 4-queens solution found, columns `[1, 3, 0, 2]`. Diagonal labels: `r − c` = −1, −2, 2, 1 and `r + c` = 1, 4, 2, 5, all distinct.

Measured in CPython with listing 6. Each node does `O(n)` work (one `O(1)` check per column). The node count grows faster than exponentially; there is no known formula for the number of solutions.

| `n` | solutions | calls (nodes) | time |
| --- | --- | --- | --- |
| 4 | 2 | 17 | < 1 ms |
| 8 | 92 | 2,057 | 0.005 s |
| 10 | 724 | 35,539 | 0.075 s |
| 12 | 14,200 | 856,189 | 2.0 s |

**Honest bound.** Row `r` has at most `n − r` free columns, so the tree is no bigger than the permutation tree: `O(n!)` nodes and `O(n · n!)` time. The measured counts are far below that because diagonal pruning kills most branches, but no polynomial bound is known for listing all solutions, and the number of solutions itself grows exponentially. Finding **one** solution for large `n` has a direct construction, but that is a mathematical trick, not search.

## Generating only valid strings: parentheses and the Catalan numbers

Generate all balanced strings of `n` pairs of parentheses. There are `2²ⁿ` strings of length `2n`; generating them all and filtering visits the full binary tree of `2²ⁿ⁺¹ − 1` nodes. Instead, keep the counts `opened` and `closed` and allow only moves that keep the prefix completable: add `(` if `opened < n`, add `)` if `closed < opened` (listing 7).

```text
tree, children indented under their parent:
·
  (
    ((
      (()
        (()) *
    ()
      ()(
        ()() *
* = highlighted
```

The pruned tree for `n = 2`: 8 nodes, 2 answers (ringed). The unpruned tree of all strings of length 4 has 31 nodes. Every node here can still be completed, so no work is wasted on dead ends.

> **Why the two rules generate exactly the balanced strings**
>
> A string is balanced exactly when every prefix has at least as many `(` as `)` and the totals are equal. The rule `closed < opened` keeps the first condition for every prefix, and `opened ≤ n` with length `2n` forces `opened = closed = n` at the end, so every output is balanced. Conversely, any balanced string satisfies both rules at every step, so its path exists in the tree. And from any node with `closed ≤ opened ≤ n` you can append the missing `(` and then the missing `)`, so **every node lies on a path to an answer**: the tree has at most `2n + 1` nodes per answer. ∎

The number of answers is the **Catalan number** `Cₙ = C(2n, n)/(n + 1)`: 1, 2, 5, 14, 42, 132, 429, 1430 for `n = 1 … 8`. It grows like `4ⁿ/(n^(3/2) · √π)`, so the output is still exponential: about `4ⁿ` up to a polynomial factor. Measured for `n = 10`: 16,796 answers, **82,499** calls, against 2,097,151 nodes in the unpruned tree. Catalan numbers also count binary trees with `n` nodes, ways to triangulate a polygon and ways to fully parenthesise a product, so they appear whenever a search builds a nested structure.

## Backtracking on a grid: word search

**Problem.** Does a word appear in a letter grid as a path of horizontally or vertically adjacent cells, each used at most once? The state is (current cell, index into the word, cells already on the path). From each starting cell, try the four neighbours that hold the next letter. The "used once" rule is the part that needs backtracking: mark the cell when you step onto it and **unmark it when you step back**, because another path may use it legitimately (listing 8).

Marking **in place** (overwrite the letter with `#`, restore it after) avoids a separate visited set and makes the check free: `#` never matches a letter. This is the same choose / explore / unchoose, with the grid itself as the shared state. A grid is an **implicit graph** whose vertices are cells ([Graphs](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md)); graph DFS ([Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md)) visits each cell **once overall**, while word search may revisit a cell along different paths, which is why it unmarks.

**Cost.** From one start, the first step has at most 4 directions and every later step at most 3 (it cannot go back onto the previous cell, which is marked), so a word of length `L` costs `O(4 · 3^(L − 1))` per start and `O(R · C · 3^L)` in total. It is an upper bound: letters that do not match stop most paths at once, and on a small grid the number of self-avoiding paths is far smaller than `3^L`. Many words against one grid is [Tries](https://sanoy24.github.io/dsa-academy-site/tries/index.md)' Word Search II: one search walks the grid and the trie together.

## Search order, memoization and other escapes from the exponential

*Advanced/Optional*

- **Most-constrained choice first.** In Sudoku (practice problem 5), filling the empty cell with the **fewest** allowed digits makes forced cells free and puts the branching where it is smallest. Choice order never changes **which** answers exist, only how many nodes are visited, so any order is correct; a good order can be exponentially faster.
- **When states repeat, memoize.** Backtracking explores paths; if two different paths reach the same **state** (same remaining suffix, same remaining sum) and the answer depends only on that state, the subtree is searched twice. Caching by state turns the search into dynamic programming ([DP Foundations](https://sanoy24.github.io/dsa-academy-site/dp-foundations/index.md)): "can the string be split into dictionary words" is exponential as plain backtracking and `O(n²)` with a memo. The test: does the subtree's answer depend on the path, or only on the state? Listing every answer still costs the output size; DP helps when you need a count, a yes/no or a best value.
- **Bitmask state.** When the state is "which of `n ≤ 20` items are used", store it as an integer mask: `O(1)` copy, hashable for memoization ([Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md), [Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)).
- **Meet in the middle.** Split `n` items into two halves, enumerate the `2^(n/2)` subsets of each half, and combine with sorting or hashing: `O(2^(n/2) · n)` instead of `O(2ⁿ)` for subset-sum questions ([Meet in the Middle](https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/index.md)).
- **Iterative generation.** Subsets are the integers `0 … 2ⁿ − 1` read as masks; the next permutation in lexicographic order can be computed in place (`O(n)` per step, no recursion). These avoid recursion overhead but cannot prune, so they suit "list everything" rather than "search".

## See it

```text
tree, children indented under their parent:
·
  1
    12
      123 *
    13
      132 *
  2
    21
      213 *
    23
      231 *
  3
    31
      312 *
    32
      321 *
* = highlighted
```

Permutation tree of `[1, 2, 3]`: depth `d` has `3!/(3 − d)!` nodes (1, 3, 6, 6), 16 in total, fewer than `e · 3! ≈ 16.3`. The six leaves (ringed) are the answers.

```text
tree, children indented under their parent:
∅
  1
    12
      123
    13
  2
    23
  3
```

The subset tree records an answer at **every** node: `2³ = 8` nodes for 8 subsets, in the order ∅, 1, 12, 123, 13, 2, 23, 3 (preorder).

```text
stack, bottom to top: [r0 c1, r1 c3, r2 c0, r3 c2]
```

The call stack when 4-queens records its first solution: one frame per row, holding that row's column. The stack is the path from the root; its depth is `n`, so memory is `O(n)` however large the tree is.

```text
array: [1, 2, 2]
start -> index 1
i -> index 2
highlighted indexes: 2
```

Subsets of `[1, 2, 2]`: at the node `[1]` (start = 1) the child for index 2 is skipped, because index 1 already chose the value 2 at this level. `[1, 2, 2]` is still produced, deeper, from the node `[1, 2]`.

## The code

### Listing 1: All subsets: an answer at every node

```python
def subsets(a):
    out, path = [], []
    def backtrack(start):
        out.append(path[:])              # every node is a subset: record a copy
        for i in range(start, len(a)):   # children: add any later index
            path.append(a[i])            # choose
            backtrack(i + 1)             # explore
            path.pop()                   # unchoose
    backtrack(0)
    return out

print(subsets([1, 2, 3]))   # [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]
print(len(subsets(list(range(10)))))   # 1024
```

- Line 2: One shared `path` for the whole search; `out` collects copies.
- Line 4: Recording happens at **every** node, before the loop: the node itself is a subset. `path[:]` is a copy; `path` alone would store the same list `2ⁿ` times.
- Lines 5–8: Children add an index **larger** than all chosen ones (`start`), so each subset is built in increasing index order exactly once. Choose, explore, unchoose: after `pop()` the path is back to this node's state for the next sibling.

### Listing 2: Combinations of size k, pruned by counting

```python
def combinations(n, k):
    """All k-element subsets of 1..n, in lexicographic order."""
    out, path = [], []
    def backtrack(start):
        if len(path) == k:
            out.append(path[:])
            return
        need = k - len(path)
        for x in range(start, n - need + 2):   # leave room for the other need - 1 picks
            path.append(x)
            backtrack(x + 1)
            path.pop()
    backtrack(1)
    return out

print(combinations(4, 2))         # [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
print(len(combinations(10, 3)))   # 120
```

- Lines 5–7: A node with `k` items is complete; it has no children.
- Lines 8–9: Values `x … n` number `n − x + 1`; we need at least `need` of them, so `x ≤ n − need + 1`, and `range` stops one past that. Without the bound the search still works but wanders into nodes that cannot be completed (for `n = 4`, `k = 2`: 11 calls instead of 9, counting the root).
- Lines 10–12: The template again. Every node of this pruned tree reaches a leaf, so the cost is `O(k · C(n, k))`.

### Listing 3: All permutations with a used array

```python
def permutations(a):
    out, path = [], []
    used = [False] * len(a)
    def backtrack():
        if len(path) == len(a):
            out.append(path[:])
            return
        for i in range(len(a)):
            if used[i]:
                continue
            used[i] = True; path.append(a[i])     # choose
            backtrack()                           # explore
            path.pop(); used[i] = False           # unchoose, in reverse order
    backtrack()
    return out

print(permutations([1, 2, 3]))   # [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
print(len(permutations([1, 2, 3, 4, 5, 6])))   # 720
```

- Line 3: `used[i]` answers "is item `i` already in the path?" in `O(1)`. Checking `a[i] in path` would cost `O(n)` and fails when values repeat.
- Lines 8–13: Every unused item is a child. CHOOSE changes two things, so UNCHOOSE restores both. Each node scans `n` items: with fewer than `e · n!` nodes and `n!` copies of length `n`, the total is `Θ(n · n!)`.

### Listing 4: Subsets of a multiset: sort and skip equal siblings

```python
def subsets_with_dup(a):
    a = sorted(a)                         # equal values become neighbours
    out, path = [], []
    def backtrack(start):
        out.append(path[:])
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue                  # a sibling already chose this value
            path.append(a[i])
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return out

print(subsets_with_dup([1, 2, 2]))   # [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]
print(len(subsets_with_dup([2, 2, 2, 2])))   # 5
```

- Line 2: Sorting puts equal values next to each other, which the skip test needs. It also makes the output order canonical.
- Lines 7–8: `i > start` means "not the first child of this node". Equal siblings would grow identical subtrees, so only the first copy is tried at each level (proof in section D). Deeper levels can still take the next copy.

### Listing 5: Combination sum: reuse allowed, pruned by sorting

```python
def combination_sum(candidates, target):
    """All multisets of the (distinct, positive) candidates that add up to target."""
    cands = sorted(candidates)
    out, path = [], []
    def backtrack(start, remaining):
        if remaining == 0:
            out.append(path[:])
            return
        for i in range(start, len(cands)):
            if cands[i] > remaining:
                break                     # sorted and positive: every later one is too big
            path.append(cands[i])
            backtrack(i, remaining - cands[i])   # i, not i + 1: the same value may repeat
            path.pop()
    backtrack(0, target)
    return out

print(combination_sum([2, 3, 6, 7], 7))   # [[2, 2, 3], [7]]
print(combination_sum([2, 3, 5], 8))      # [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
```

- Lines 5–8: The state is the start index and the amount still needed; `remaining == 0` is a complete answer.
- Lines 10–11: Safe because of monotonicity: candidates are sorted and positive, so if this one overshoots, so does every later one, and going deeper only adds. `continue` would also be correct, just slower.
- Line 13: Recursing with `i` allows reuse; children never go back to smaller indices, so each multiset is produced once, in non-decreasing order.

### Listing 6: N-queens with O(1) conflict checks

```python
def solve_n_queens(n):
    """All solutions, each as a list of column indices, one per row."""
    out, cols_of_rows = [], []
    cols, diag, anti = set(), set(), set()      # used c, r - c, r + c
    def place(r):
        if r == n:
            out.append(cols_of_rows[:])
            return
        for c in range(n):
            if c in cols or r - c in diag or r + c in anti:
                continue                         # attacked: prune this child
            cols.add(c); diag.add(r - c); anti.add(r + c); cols_of_rows.append(c)
            place(r + 1)
            cols_of_rows.pop(); anti.remove(r + c); diag.remove(r - c); cols.remove(c)
    place(0)
    return out

print(solve_n_queens(4))        # [[1, 3, 0, 2], [2, 0, 3, 1]]
print(len(solve_n_queens(8)))   # 92
```

- Line 4: Three sets replace scanning the board: a queen at `(r, c)` owns column `c`, "\"-diagonal `r − c` and "/"-diagonal `r + c` ([Grids and Matrices](https://sanoy24.github.io/dsa-academy-site/matrices/index.md)).
- Lines 5–8: Row `r` is the depth; reaching row `n` means every row holds a queen with no conflicts.
- Lines 10–11: The prune: a column that is attacked now stays attacked whatever is placed below, so its whole subtree has no solution (safe by monotonicity: queens are only added).
- Lines 12–14: Four changes in CHOOSE, four undos in reverse order.

### Listing 7: Generate balanced parentheses

```python
def generate_parentheses(n):
    out, path = [], []
    def backtrack(opened, closed):
        if len(path) == 2 * n:
            out.append(''.join(path))
            return
        if opened < n:                   # an opening bracket is still available
            path.append('(')
            backtrack(opened + 1, closed)
            path.pop()
        if closed < opened:              # closing keeps every prefix balanced
            path.append(')')
            backtrack(opened, closed + 1)
            path.pop()
    backtrack(0, 0)
    return out

print(generate_parentheses(3))   # ['((()))', '(()())', '(())()', '()(())', '()()()']
print(len(generate_parentheses(8)))   # 1430
```

- Lines 7–14: Two possible children, each guarded by the rule that keeps the prefix completable. No node is a dead end (proof in section D), so the tree has at most `2n + 1` nodes per answer and the cost is `O(n · Cₙ)`.

### Listing 8: Word search in a grid, marking cells in place

```python
def exist(board, word):
    R, C = len(board), len(board[0])
    def dfs(r, c, k):
        """Can word[k:] be matched starting at cell (r, c)?"""
        if board[r][c] != word[k]:
            return False
        if k == len(word) - 1:
            return True
        saved, board[r][c] = board[r][c], '#'          # choose: this cell is on the path
        found = False
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and dfs(nr, nc, k + 1):
                found = True
                break
        board[r][c] = saved                             # unchoose, even on success
        return found
    return any(dfs(r, c, 0) for r in range(R) for c in range(C))

grid = [list('ABCE'), list('SFCS'), list('ADEE')]
print(exist(grid, 'ABCCED'), exist(grid, 'SEE'), exist(grid, 'ABCB'))   # True True False
print(grid[0])   # ['A', 'B', 'C', 'E']
```

- Lines 5–8: A mismatch is a dead end; matching the last letter is success. A cell marked `#` never matches a letter, so the same test also forbids reusing a cell.
- Line 9: CHOOSE: overwrite the cell. Saving the old letter makes the undo exact.
- Line 16: UNCHOOSE runs on every path out of the loop, including success. Returning early without restoring would leave `#` in the caller's grid, which the last print checks.
- Line 18: Try every start cell; `any` stops at the first success.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| all subsets | `Θ(n · 2ⁿ)` | `Θ(n · 2ⁿ)` | `O(n)` + output | `2ⁿ` nodes, each an answer; copying averages `n/2` items. Depth `n`. |
| combinations `C(n, k)` | – | `O(k · C(n, k))` | `O(k)` + output | With the counting bound every node reaches a leaf: at most `k + 1` nodes per answer, plus copies of length `k`. |
| all permutations | – | `Θ(n · n!)` | `O(n)` + output | Fewer than `e · n!` nodes, `O(n)` loop per node, `n!` copies of length `n`. |
| subsets / permutations of a multiset | – | `O(n)` per node; nodes ≤ distinct answers × `(n + 1)` | `O(n)` | The skip rule removes every duplicate subtree; each remaining node lies on a path to a distinct answer. |
| combination sum (positive candidates) | – | exponential in `target/min` | `O(target/min)` depth | The depth is at most `target/min(cands)`; the number of answers can be exponential in it. Sorting + `break` removes overshooting subtrees but not the exponential. |
| n-queens (all solutions) | – | `O(n · n!)` | `O(n)` | Row `r` has at most `n − r` free columns; checks are `O(1)` with sets. Measured far below the bound (2,057 nodes for `n = 8`). |
| balanced parentheses | – | `Θ(n · Cₙ)` | `O(n)` | At most `2n + 1` nodes per answer; `Cₙ ≈ 4ⁿ/(n^(3/2)√π)` answers of length `2n`. |
| word search | – | `O(R · C · 3^L)` | `O(L)` stack | 4 directions for the first step and at most 3 for each later one (the previous cell is marked), from each of `R · C` starts. |

**Theory against practice.** The worst-case bounds of pruned searches (n-queens, Sudoku, word search) are rarely reached; how far below them a search runs depends on the input and the choice order, and can only be measured. Two facts are reliable: the number of answers is a lower bound for listing them, and Python recursion costs roughly a microsecond per call, so about `10⁶`–`10⁷` nodes is the practical limit for an interview-sized time budget. When the bound says `10⁹` nodes, prune harder, memoize repeated states, or change the algorithm.

## Worked examples

### Subsets of [1, 2, 3], call by call

Run listing 1 on `[1, 2, 3]`. Show `path` at each call and the order in which subsets are recorded.

**Step 1.** `backtrack(0)`, path `[]`: record `[]`. Loop `i = 0`: append 1.

```text
stack, bottom to top: []
```

**Step 2.** `backtrack(1)`, path `[1]`: record. `i = 1`: append 2 → `backtrack(2)`, path `[1, 2]`: record. `i = 2`: append 3 → `backtrack(3)`, path `[1, 2, 3]`: record; the loop `range(3, 3)` is empty, return. Pop 3.

```text
stack, bottom to top: [1, 2, 3]
```

**Step 3.** Back in `backtrack(2)`: loop ends, return; pop 2. In `backtrack(1)`, `i = 2`: append 3 → path `[1, 3]`: record, return; pop 3. Return; pop 1.

```text
stack, bottom to top: [1, 3]
```

**Step 4.** In `backtrack(0)`, `i = 1`: path `[2]`: record; its child `[2, 3]`: record. `i = 2`: path `[3]`: record.

```text
stack, bottom to top: [3]
```

**Step 5.** Order: `[]`, `[1]`, `[1, 2]`, `[1, 2, 3]`, `[1, 3]`, `[2]`, `[2, 3]`, `[3]`: a preorder walk of the subset tree. 8 calls, 7 appends, 7 pops; the stack never got deeper than 4 frames.

**Takeaway:** The output order is the preorder of the state-space tree; the path is the current root-to-node route, and every pop returns to the parent exactly.

### Combinations with the counting bound

Trace listing 2 for `n = 4`, `k = 2`. Which nodes does the bound remove?

**Step 1.** Root (path `[]`, need 2): `x` runs over `range(1, 4 - 2 + 2)` = 1, 2, 3. The value 4 is not tried: from `[4]` no second, larger value exists.

```text
array: [1, 2, 3, 4]
highlighted indexes: 3
```

**Step 2.** `[1]` (need 1): `range(2, 5)` = 2, 3, 4 → `[1, 2]`, `[1, 3]`, `[1, 4]` recorded.

**Step 3.** `[2]`: 3, 4 → `[2, 3]`, `[2, 4]`. `[3]`: 4 → `[3, 4]`.

**Step 4.** Calls: root + `[1]`, `[2]`, `[3]` + 6 leaves = **10**. Without the bound the root would also try `[4]`, which has no children: 11 calls. With `k` close to `n` the saving is large: for `n = 20`, `k = 18` the unbounded search makes 1,048,555 calls, the bounded one 1,330 (for 190 answers).

**Takeaway:** Prune with a count of what is left: if there are not enough items to finish, the subtree is empty.

### Four queens, with every dead end

Run listing 6 for `n = 4` until the first solution. Name the conflict that kills each column.

**Step 1.** Row 0, column 0 (owns `c = 0`, `r − c = 0`, `r + c = 0`). Row 1: column 0 shares the column, column 1 shares `r − c = 0`; column 2 is free.

```text
Q · · ·
· · Q ·
· · · ·
· · · ·
highlighted (row, column): (0, 0) (1, 2)
```

**Step 2.** Row 2 after (0,0), (1,2): column 0 (column), 1 (`r + c = 3`, same as (1,2)), 2 (column), 3 (`r − c = −1`, same as (1,2)). **Dead end**: back to row 1, try column 3.

**Step 3.** After (0,0), (1,3): row 2 column 1 is free (`r − c = 1`, `r + c = 3`). Row 3: columns 0, 1, 3 are taken columns, column 2 has `r − c = 1` like (2,1). Dead. Row 2 column 2 has `r − c = 0` like (0,0); column 3 is taken. Dead: row 0 column 0 has **no** solution.

```text
Q · · ·
· · · Q
· Q · ·
· · · ·
highlighted (row, column): (0, 0) (1, 3) (2, 1)
```

**Step 4.** Row 0, column 1. Row 1: column 0 (`r + c = 1`), 1 (column), 2 (`r − c = −1`) fail; column 3 is free. Row 2: column 0 is free. Row 3: column 2 is free (`r − c = 1`, `r + c = 5`). **Solution** `[1, 3, 0, 2]`.

```text
· Q · ·
· · · Q
Q · · ·
· · Q ·
highlighted (row, column): (0, 1) (1, 3) (2, 0) (3, 2)
```

**Step 5.** The full run (both solutions) makes 17 calls; the permutation tree for `n = 4` has 65 nodes. The second solution `[2, 0, 3, 1]` is the mirror image of the first.

**Takeaway:** Each conflict is found the moment the queen is placed, so a doomed partial board is abandoned after one row, not after the board is full.

### Subsets of [1, 2, 2]: where the duplicates would come from

Trace listing 4 on `[1, 2, 2]` and show which children the skip removes. Then explain what goes wrong with `i > 0` instead of `i > start`.

**Step 1.** Sorted: `[1, 2, 2]` (indices 0, 1, 2). Root (start 0): record `[]`. Children: `i = 0` (1), `i = 1` (2), and `i = 2` is **skipped** (`i > 0`, `a[2] == a[1]`).

```text
array: [1, 2, 2]
start -> index 0
i -> index 2
highlighted indexes: 2
```

**Step 2.** Node `[1]` (start 1): record. Children `i = 1` → `[1, 2]`; `i = 2` skipped (sibling of `i = 1` with the same value). Node `[1, 2]` (start 2): record; child `i = 2` is **not** skipped because `i = start` → `[1, 2, 2]`.

```text
array: [1, 2, 2]
start -> index 2
i -> index 2
highlighted indexes: 1, 2
```

**Step 3.** Node `[2]` (start 2): record; child `i = 2` → `[2, 2]`. Result `[[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]`: 6 distinct subsets, 6 calls, against 8 calls (and 2 duplicates) without the skip.

**Step 4.** With `i > 0`: at node `[1, 2]` (start 2), `i = 2` has `a[2] == a[1]`, so it is skipped and `[1, 2, 2]` is lost; likewise `[2, 2]`. The comparison must be between **siblings**, which is what `i > start` expresses.

**Takeaway:** Duplicates come from equal siblings, never from a parent and child taking equal values; skip only the former.

## Mistakes and edge cases

### Recording the shared path instead of a copy

`out.append(path)` stores one list object many times; when the search ends it is empty, so every answer prints as `[]`. Record `path[:]`, `tuple(path)` or `"".join(path)`.

### Forgetting part of the undo, or returning before it

Every change made in CHOOSE must be reversed in UNCHOOSE: the `path`, the `used` flag, the sets of n-queens, the `#` in word search. A `return True` placed between choose and unchoose leaves the state dirty for the caller. In word search that corrupts the grid for the next starting cell; in n-queens a column stays "occupied" forever.

### `break` in an unsorted loop

`break` on "this candidate is too large" is safe only when later candidates are at least as large (sorted) and extensions only increase the sum (positive). `combination_sum([7, 2, 3], 5)` with `break` but without sorting returns `[]` instead of `[[2, 3]]`.

### "Pruning makes it polynomial"

Pruning removes subtrees, often a huge fraction of them, but when the number of answers is exponential (subsets, permutations, Catalan many parenthesizations) so is any algorithm that lists them. State bounds as "`O(n · n!)` in the worst case, much less in practice because of pruning", and measure rather than guess.

### Empty input, k = 0, k > n, target 0

- Subsets and permutations of `[]` are `[[]]`: one empty answer, not none.
- `combinations(n, 0)` is `[[]]`; `combinations(2, 3)` is `[]`.
- Combination sum with target 0 returns `[[]]` (the empty multiset); check what the problem wants.
- Duplicates: always test `[2, 2]`, `[1, 2, 2]` and all-equal inputs.
- Word search: a one-letter word, a word longer than `R · C`, and a word that needs a cell twice (`aaa` on two `a`s must be `False`).

### Not stating the size of the search space first

Before coding, say what the tree is and how big it can get: "each element is in or out, so `2ⁿ` subsets; with `n ≤ 15` that is 32,768, fine." It shows the interviewer you know the result is exponential and that the constraints allow it, and it tells you whether you need pruning, memoization or a different idea. Then name the state, the choices and the completion test, and write the template.

## Summary

- **Backtracking** = depth-first search of an implicit **state-space tree**: node = partial solution, child = one more choice, leaf = complete or dead. Memory is the depth; time is nodes × work per node.
- **Template:** if complete, record a **copy** and return; for each choice: skip it if it cannot lead to an answer, **choose**, **explore**, **unchoose** (undo every change, in reverse order).
- **Sizes:** subsets `2ⁿ` (`Θ(n · 2ⁿ)` to list); combinations `C(n, k)` (bound the loop by what is left); permutations `n!` with fewer than `e · n!` nodes (`Θ(n · n!)`, optimal). Catalan `Cₙ = C(2n, n)/(n + 1) ≈ 4ⁿ` for nested structures.
- **Duplicates:** sort, then skip `i > start and a[i] == a[i - 1]` (subsets) or `a[i] == a[i - 1] and not used[i - 1]` (permutations). Siblings only, never parent and child.
- **Pruning is safe** when the cut subtree has no answer; prove it with a monotone quantity. Negative numbers break sum pruning. `break` needs sorted order; otherwise `continue`.
- **Constraint search:** keep `O(1)` conflict sets (n-queens: columns, `r − c`, `r + c`; Sudoku: rows, columns, boxes) and branch on the most constrained choice.
- **Grids:** mark a cell when entering, restore it when leaving (it may be used by another path).
- Pruning does not change an exponential output size. Repeated states with a count/yes-no answer → memoize (DP); `n ≤ 40` subset sums → meet in the middle.

### Templates

#### Choose / explore / unchoose

```python
out, path = [], []
def backtrack(start):
    if is_complete(path):
        out.append(path[:])              # copy
        return
    for i in range(start, len(items)):
        if not can_extend(path, items[i]):
            continue                     # or break, if failure is monotone in i
        path.append(items[i])            # choose
        backtrack(i + 1)                 # explore (i to allow reuse; 0 + used[] for permutations)
        path.pop()                       # unchoose
backtrack(0)
```

#### Skip equal siblings (sorted input)

```python
for i in range(start, len(a)):
    if i > start and a[i] == a[i - 1]:
        continue
    path.append(a[i]); backtrack(i + 1); path.pop()
```

#### Permutations with a used array

```python
def backtrack():
    if len(path) == len(a):
        out.append(path[:]); return
    for i in range(len(a)):
        if used[i]:
            continue
        used[i] = True; path.append(a[i])
        backtrack()
        path.pop(); used[i] = False
```

## Practice problems

### Letter combinations of a phone number

- Level: beginner
- Patterns: Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/backtracking/#pr-backtracking-phone-letters

Each digit 2–9 maps to letters as on a phone keypad (2: abc, 3: def, 4: ghi, 5: jkl, 6: mno, 7: pqrs, 8: tuv, 9: wxyz). Given a string of such digits, return every string formed by choosing one letter per digit, in keypad order. An empty input gives an empty list.

#### Examples

```text
digits = "23"
=> ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"]

digits = ""
=> []

digits = "7"
=> ["p", "q", "r", "s"]
```

#### Constraints

- `0 ≤ len(digits) ≤ 4`
- digits are in `2..9`

#### Hints

1. Position `i` of the answer comes from digit `i`: the choices at depth `i` are that digit's letters.
2. Complete when the path has one letter per digit. No pruning is needed: every path is an answer.
3. Handle the empty input before searching, or the search returns `[""]`.

#### Brute force

The answers are the Cartesian product of the letter groups: `itertools.product`.

```python
from itertools import product

KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
        '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}

def letter_combinations(digits):
    if not digits:
        return []
    return [''.join(p) for p in product(*(KEYS[d] for d in digits))]
```

Time: `O(n · 4ⁿ)`. Space: `O(n · 4ⁿ)` output.

#### Optimized solution

Backtracking with one level per digit (the same tree `product` walks, written out).

```python
KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
        '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}

def letter_combinations(digits):
    if not digits:
        return []
    out, path = [], []
    def backtrack(i):
        if i == len(digits):
            out.append(''.join(path))
            return
        for ch in KEYS[digits[i]]:
            path.append(ch)
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return out
```

Time: `O(n · 4ⁿ)`. Space: `O(n)` + output.

#### Why it works

The tree has one level per digit and one child per letter of that digit, so its leaves are exactly the sequences with one letter per digit, each once, in keypad order (children are tried in that order). There are at most `4ⁿ` leaves (digits 7 and 9 have four letters) and building each costs `O(n)`, which is also the output size: both versions are optimal; the brute force simply hides the recursion inside `product`.

### Letter case permutation

- Level: easy
- Patterns: Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/backtracking/#pr-backtracking-letter-case

Given a string `s` of letters and digits, return every string obtained by changing each letter independently to lower or upper case. Return them sorted.

#### Examples

```text
s = "a1b2"
=> ["A1B2", "A1b2", "a1B2", "a1b2"]

s = "3z4"
=> ["3Z4", "3z4"]

s = "12345"
=> ["12345"]
```

#### Constraints

- `1 ≤ len(s) ≤ 12`
- letters and digits only

#### Hints

1. Digits have one choice; letters have two. How many answers are there for `ℓ` letters?
2. Recurse over positions: at a letter, branch on lower and upper; at a digit, just move on.

#### Brute force

Try all `2ⁿ` masks over **every** position, flip case where the bit is set, and deduplicate (digits ignore the flip).

```python
def letter_case_permutation(s):
    n = len(s)
    seen = set()
    for mask in range(1 << n):
        t = ''.join(ch.swapcase() if mask >> i & 1 else ch for i, ch in enumerate(s))
        seen.add(t)
    return sorted(seen)
```

Time: `O(n · 2ⁿ)` even with few letters. Space: `O(n · 2^ℓ)`.

#### Optimized solution

Branch only at letters: `2^ℓ` leaves for `ℓ` letters.

```python
def letter_case_permutation(s):
    out, path = [], []
    def backtrack(i):
        if i == len(s):
            out.append(''.join(path))
            return
        options = [s[i].lower(), s[i].upper()] if s[i].isalpha() else [s[i]]
        for ch in options:
            path.append(ch)
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return sorted(out)
```

Time: `O(n · 2^ℓ)`. Space: `O(n)` + output.

#### Why it works

Each position contributes one level; a letter has two children (its two cases), a digit one. So the leaves are exactly the strings with each letter in some case and the digits unchanged, each produced once: `2^ℓ` of them. The brute force spends `2ⁿ` iterations even when only `ℓ < n` positions can change, and needs a set to remove the copies created by flipping digits.

### Distinct permutations of a multiset

- Level: medium
- Patterns: Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/backtracking/#pr-backtracking-permutations-ii

Given `nums`, which may contain duplicates, return all **distinct** permutations, in lexicographic order. Do not generate duplicates and remove them afterwards.

#### Examples

```text
nums = [1, 1, 2]
=> [[1, 1, 2], [1, 2, 1], [2, 1, 1]]

nums = [1, 2, 3]
=> all 6 permutations
```

#### Constraints

- `1 ≤ n ≤ 8`
- `−10 ≤ nums[i] ≤ 10`

#### Hints

1. Sort so that equal values are adjacent.
2. At one node, choosing either of two equal unused values leads to identical subtrees.
3. Use equal copies left to right: skip copy `i` if the previous equal copy is not in the path yet (`a[i] == a[i - 1] and not used[i - 1]`).

#### Brute force

Generate all `n!` permutations and keep the distinct ones in a set.

```python
from itertools import permutations

def permute_unique(nums):
    return [list(p) for p in sorted(set(permutations(nums)))]
```

Time: `O(n · n! + D log D)` for `D` distinct. Space: `O(n · n!)` worst case.

#### Optimized solution

Sorted input, `used` array, and the left-to-right rule for equal copies.

```python
def permute_unique(nums):
    a = sorted(nums)
    out, path = [], []
    used = [False] * len(a)
    def backtrack():
        if len(path) == len(a):
            out.append(path[:])
            return
        for i in range(len(a)):
            if used[i]:
                continue
            if i > 0 and a[i] == a[i - 1] and not used[i - 1]:
                continue                     # use equal copies in index order only
            used[i] = True; path.append(a[i])
            backtrack()
            path.pop(); used[i] = False
    backtrack()
    return out
```

Time: `O(n · D)` nodes × work, `D = n!/(m₁!m₂!…)`. Space: `O(n)` + output.

#### Why it works

**Exactly once.** Label the copies of each value by index. The rule allows copy `i` only after copy `i − 1` of the same value is in the path, so in every generated path the copies of a value appear in increasing index order. For any distinct arrangement of values there is exactly one way to assign copies in increasing order, so each arrangement is produced once. Every node that survives the rule can be completed (the unused items can always be placed in index order), so the tree has `O(n)` nodes per answer and each node scans `n` items. Sorting makes the children of a node try values in increasing order, so the output is lexicographic.

### Palindrome partitioning

- Level: medium
- Patterns: Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/backtracking/#pr-backtracking-palindrome-partitioning

Split `s` into pieces so that every piece is a palindrome. Return all such partitions, each as a list of pieces, in the order of the leftmost differing cut (shorter first piece first).

#### Examples

```text
s = "aab"
=> [["a", "a", "b"], ["aa", "b"]]

s = "a"
=> [["a"]]
```

#### Constraints

- `1 ≤ len(s) ≤ 16`
- lowercase letters

#### Hints

1. The choice at a node is the length of the next piece, starting at the current index.
2. Only extend with a piece that is a palindrome: that is the prune.
3. Precompute `pal[i][j]` (is `s[i..j]` a palindrome) in `O(n²)` so each check is `O(1)`.

#### Brute force

Each of the `n − 1` gaps is cut or not: try all `2^(n − 1)` cut masks and keep the partitions whose pieces are all palindromes.

```python
def partition(s):
    n = len(s)
    out = []
    for mask in range(1 << (n - 1)):
        pieces, start = [], 0
        for g in range(n - 1):
            if mask >> g & 1:
                pieces.append(s[start:g + 1])
                start = g + 1
        pieces.append(s[start:])
        if all(p == p[::-1] for p in pieces):
            out.append(pieces)
    return sorted(out, key=lambda ps: [len(p) for p in ps])
```

Time: `O(n · 2ⁿ)`. Space: `O(n)` + output.

#### Optimized solution

Backtrack over the start index; extend only with palindromic pieces, checked with a precomputed table.

```python
def partition(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1])
    out, path = [], []
    def backtrack(start):
        if start == n:
            out.append(path[:])
            return
        for end in range(start, n):
            if pal[start][end]:              # prune: only palindromic pieces
                path.append(s[start:end + 1])
                backtrack(end + 1)
                path.pop()
    backtrack(0)
    return out
```

Time: `O(n · 2ⁿ)` worst case (all equal letters). Space: `O(n²)` table.

#### Why it works

A partition is a sequence of cut positions; the tree chooses the end of the first piece, then of the next, so every partition appears exactly once, ordered by the first piece's length (shorter `end` is tried first). Discarding a non-palindromic piece is safe: any partition containing it is invalid. The table rule is correct because `s[i..j]` is a palindrome exactly when its ends match and its inside `s[i+1..j−1]` is one (filled for larger `i` first). The worst case is a string of equal letters, where all `2^(n − 1)` partitions are valid, so the output alone is exponential; the backtracking only avoids the invalid ones, which on typical strings are most of them.

### Sudoku solver

- Level: hard
- Patterns: Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/backtracking/#pr-backtracking-sudoku

A Sudoku board is 9 strings of 9 characters, digits `1`–`9` or `.` for empty. Fill the empty cells so that every row, column and `3 × 3` box contains each digit once. Return the solved board as 9 strings, or `None` if no solution exists.

#### Examples

```text
the classic puzzle beginning "53..7....", "6..195...", …
=> ["534678912", "672195348", …, "345286179"]
```

#### Constraints

- `9 × 9` board
- the givens do not repeat a digit in any row, column or box

#### Hints

1. The state is the board; the choice is a digit for one empty cell; the prune is "the digit already appears in that row, column or box".
2. Keep three lists of sets (rows, columns, boxes) so each check is `O(1)`. The box of `(r, c)` is `3(r // 3) + c // 3`.
3. Pick the empty cell with the fewest allowed digits next. A cell with zero options means the current board is dead.

#### Brute force

Plain backtracking in row-major order, re-scanning the row, column and box to validate each digit.

```python
def solve_sudoku(rows):
    b = [list(r) for r in rows]
    def ok(r, c, d):
        if d in b[r] or any(b[i][c] == d for i in range(9)):
            return False
        br, bc = 3 * (r // 3), 3 * (c // 3)
        return all(b[i][j] != d for i in range(br, br + 3) for j in range(bc, bc + 3))
    def go(k):
        if k == 81:
            return True
        r, c = divmod(k, 9)
        if b[r][c] != '.':
            return go(k + 1)
        for d in '123456789':
            if ok(r, c, d):
                b[r][c] = d
                if go(k + 1):
                    return True
                b[r][c] = '.'
        return False
    return [''.join(r) for r in b] if go(0) else None
```

Time: exponential; `O(27)` per check. Space: `O(81)` depth.

#### Optimized solution

Sets per row, column and box for `O(1)` checks, and always branch on the most constrained empty cell.

```python
def solve_sudoku(rows):
    b = [list(r) for r in rows]
    R = [set() for _ in range(9)]; C = [set() for _ in range(9)]; B = [set() for _ in range(9)]
    empty = []
    for r in range(9):
        for c in range(9):
            d = b[r][c]
            if d == '.':
                empty.append((r, c))
            else:
                R[r].add(d); C[c].add(d); B[3 * (r // 3) + c // 3].add(d)
    DIGITS = set('123456789')
    def go():
        if not empty:
            return True
        # most constrained cell: fewest allowed digits
        best = min(range(len(empty)), key=lambda k: len(DIGITS - R[empty[k][0]] - C[empty[k][1]]
                                                         - B[3 * (empty[k][0] // 3) + empty[k][1] // 3]))
        empty[best], empty[-1] = empty[-1], empty[best]
        r, c = empty.pop()
        box = 3 * (r // 3) + c // 3
        for d in sorted(DIGITS - R[r] - C[c] - B[box]):
            b[r][c] = d; R[r].add(d); C[c].add(d); B[box].add(d)          # choose
            if go():
                return True
            R[r].remove(d); C[c].remove(d); B[box].remove(d); b[r][c] = '.'   # unchoose
        empty.append((r, c))                                               # restore the cell list
        return False
    return [''.join(r) for r in b] if go() else None
```

Time: exponential worst case; tiny trees on real puzzles. Space: `O(81)`.

#### Why it works

Every node is a partially filled board that breaks no rule (the sets reject any repeated digit), and the children of a node are all legal digits for one empty cell. A solution must give that cell **some** legal digit, so trying all of them loses nothing; a cell with no legal digit proves the node has no completion, which is the prune. Which cell is chosen does not affect correctness, only the tree size: the most constrained cell often has one option (no branching at all). The `empty` list is restored on failure (the swap only reorders it, and the popped cell is appended back), so the caller sees the same set of empty cells. On the classic puzzle the optimized search fills the board without a single wrong guess; the worst case is still exponential, since Sudoku generalised to `n² × n²` boards is NP-complete.

### Partition into k equal-sum subsets

- Level: interview
- Patterns: Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/backtracking/#pr-backtracking-k-equal-subsets

Can the positive integers `nums` be split into `k` non-empty groups with equal sums? Every number goes into exactly one group.

#### Examples

```text
nums = [4, 3, 2, 3, 5, 2, 1], k = 4
=> True

nums = [1, 2, 3, 4], k = 3
=> False
```

- `(5)`, `(1, 4)`, `(2, 3)`, `(2, 3)`, each summing to 5.

#### Constraints

- `1 ≤ k ≤ n ≤ 16`
- `1 ≤ nums[i] ≤ 10⁴`

#### Hints

1. If the total is not divisible by `k`, or some number exceeds total/`k`, the answer is `False` at once.
2. Place the numbers one at a time into one of `k` buckets, never letting a bucket exceed the target. That is `kⁿ` leaves without more pruning.
3. Sort in decreasing order (big numbers fail fast), and when two buckets currently have the **same** sum, trying the second is pointless: skip it. In particular, an empty bucket is tried once.

#### Brute force

Try every assignment of numbers to buckets (`kⁿ`) and check the sums.

```python
from itertools import product

def can_partition_k_subsets(nums, k):
    total = sum(nums)
    if total % k:
        return False
    target = total // k
    for assign in product(range(k), repeat=len(nums)):
        sums = [0] * k
        for x, g in zip(nums, assign):
            sums[g] += x
        if all(s == target for s in sums):
            return True
    return False
```

Time: `O(n · kⁿ)`. Space: `O(n + k)`.

#### Optimized solution

Bucket backtracking, largest numbers first, skipping buckets whose sum equals one already tried.

```python
def can_partition_k_subsets(nums, k):
    total = sum(nums)
    if total % k:
        return False
    target = total // k
    a = sorted(nums, reverse=True)
    if a[0] > target:
        return False
    buckets = [0] * k
    def place(i):
        if i == len(a):
            return True                      # all sums <= target and total = k * target
        tried = set()
        for b in range(k):
            s = buckets[b]
            if s + a[i] > target or s in tried:
                continue                     # overflow, or same as a bucket already tried
            tried.add(s)
            buckets[b] += a[i]               # choose
            if place(i + 1):
                return True
            buckets[b] -= a[i]               # unchoose
        return False
    return place(0)
```

Time: `O(kⁿ)` worst case, far less in practice. Space: `O(n + k)`.

#### Why it works

**Completion test.** When every number is placed with no bucket above `target`, the bucket sums add to `k · target` and none exceeds `target`, so all equal `target`. **Overflow prune:** a bucket above the target can only grow (numbers are positive), so that subtree has no solution. **Equal-sum skip:** if buckets `b₁` and `b₂` have the same sum `s` when number `i` is placed, the states "put `aᵢ` in `b₁`" and "put `aᵢ` in `b₂`" differ only by swapping the names of the two buckets, and swapping the future contents of `b₁` and `b₂` turns any completion of one into a completion of the other. So if the first failed, the second fails too. **Decreasing order** places the hard items while the buckets are empty, so overflows are found near the root. The worst case is still exponential (the problem is NP-complete), but on the examples the search finishes almost at once.

Next chapter: [Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md)
