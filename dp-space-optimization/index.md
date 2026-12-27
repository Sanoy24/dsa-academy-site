---
title: "DP Space Optimization"
description: "Cut a DP table to two rows or one: which direction to loop, how to keep the diagonal, and when you cannot compress. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/
chapter: 73
part: "Dynamic Programming"
label: Essential
prerequisites: ["dp-2d","knapsack"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# DP Space Optimization

Rolling arrays and iteration order.

Chapter 73 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Read a DP's **stencil** (which cells each cell reads) and keep only the rows or values the rest of the computation still reads.
- Roll a two-index table into **two rows**, then into **one row**, and avoid the two classic bugs: aliasing the rows and forgetting the border cell of each new row.
- Choose the **iteration direction** of an in-place row from the stencil, and prove it with the overwrite argument (with the counterexample when it is wrong).
- Keep the **diagonal** in a temporary so LCS and edit distance run in one row, and put the shorter string along the row for `O(min(m, n))` space.
- Recognise when a table **cannot** be compressed (reconstruction, reads of arbitrary earlier rows) and what to do instead: choice bits, recomputation, or **Hirschberg**'s linear-space reconstruction [Advanced].
- Quote **measured** savings: for LCS on two 4000-character strings, 240 MB for the full table vs 0.2 MB for two rows, in the same time.

**Builds on:**

- [2D and Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md): Two-index tables filled in an order that follows the arrows, and the one-row version of a grid DP that reads up and left (updated left to right). This chapter generalises that observation to every stencil.
- [Knapsack Problems](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md): The 0/1 and unbounded recurrences and their one-row forms (capacity downward vs upward). Here the same direction rule is derived from the stencil, applied to string DPs, and extended with the diagonal temporary. The string DPs themselves (LCS, edit distance, distinct subsequences, interleaving) are from [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md).

## Introduction

When you add two long numbers on paper, you never keep all the intermediate rows of a big table: you keep one carry digit and write each answer digit as you go. A DP table is often the same. Each row is computed from the row above it, and once it is done the row above is never read again. Storing it anyway is like keeping every scrap of paper you ever did arithmetic on.

Space optimization is the discipline of throwing those scraps away safely. It rarely changes the running time, but it can change the memory from hundreds of megabytes to a fraction of one: on two 4000-character strings, an LCS table takes 240 MB in Python while two rows take 0.2 MB. The price is that you must know exactly which values are still needed, in which order you overwrite them, and that you give up the table that a reconstruction would walk through. Every one of those points has a bug that passes simple tests, and this chapter shows each one with an input that breaks it.

## The stencil decides what to keep

The **stencil** of a DP is the set of offsets that a cell reads. For a cell `(i, j)` in LCS it is the three cells `(i − 1, j − 1)`, `(i − 1, j)` and `(i, j − 1)`: up-left, up and left. The rule of space optimization is one sentence:

> **The rule**
>
> At every moment, keep exactly the values that some **future** cell will still read. Everything else can be discarded or overwritten.

If every cell of row `i` reads only rows `i` and `i − 1`, then once row `i` is finished, row `i − 1` is dead: **two rows** suffice. If the reads reach back `k` rows, keep `k + 1` rows (index them `i % (k + 1)`). If the row is updated in place, the order of the updates must make sure each cell still finds the old values it needs: that is the **direction** question. The table below lists the common stencils.

| Cell reads | Example | Memory | In-place order |
| --- | --- | --- | --- |
| up, left | grid paths ([2D DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md)) | one row | left to right |
| up, up-left (or up and up-far-left) | 0/1 knapsack, distinct subsequences | one row | right to left |
| up, left-far (same row) | unbounded knapsack | one row | left to right |
| up, left, up-left | LCS, edit distance, interleaving | one row + 1 temp | left to right, save the old value |
| rows `i − 1` and `i − 2` | a recurrence two layers back | three rows | any, by index `i % 3` |
| any earlier row or interval | interval DP split points, LIS | cannot roll | — |

Time is unchanged by rolling: the same cells are computed in the same order. What changes is memory, and with it two practical things: whether the input fits at all, and how much the garbage collector and the CPU cache have to work.

## Two rows, and the two bugs that come with them

The safest compression keeps `prev` (row `i − 1`) and builds `cur` (row `i`) as a **new list**, then makes `cur` the new `prev`. Every read of row `i − 1` goes to `prev`, every read of row `i` (the left neighbour) goes to `cur`, and nothing is overwritten while it is still needed. Memory falls from `(m + 1)(n + 1)` cells to `2(n + 1)`.

```python
def edit_distance(a, b):
    prev = list(range(len(b) + 1))          # row 0: j inserts
    for i, x in enumerate(a, 1):
        cur = [i] + [0] * len(b)            # border: i deletes
        for j in range(1, len(b) + 1):
            if x == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[-1]

print(edit_distance('horse', 'ros'), edit_distance('ab', 'b'), edit_distance('abc', ''))
# 3 1 3
```

Edit distance in two rows. `cur[0] = i` is the border cell of row i.

> **Bug 1: forgetting the border of each new row**
>
> In the full table, column 0 is filled once before the loops. When rolling, column 0 of each new row must be set again: `cur = [0] * (n + 1)` without `cur[0] = i` silently says "turning `a[:i]` into the empty string is free". On "ab" → "b" it returns 0 instead of 1, and on "abc" → "" it returns 0 instead of 3 (listing 2). LCS hides this bug because its border is 0 anyway.

> **Bug 2: aliasing the rows**
>
> Allocating two lists once and writing `prev = cur` at the end of each row does not copy anything: both names now refer to the **same** list, so from row 2 on, `prev[j - 1]` reads a value written in the current row. LCS("ab", "bb") then comes out as 2 (the single `b` of "ab" is matched twice); the answer is 1. Either build a new `cur` each row, or swap the two lists with `prev, cur = cur, prev` (and then overwrite every cell of the new `cur`, border included).

If the recurrence reaches back two rows (state `(i, j)` reads `(i − 2, ·)`), keep three rows, or index a list of three rows by `i % 3`. In general `k + 1` rows for a reach of `k`.

## One row in place: which direction, and why

With a single list `row`, at the moment cell `j` of row `i` is computed, the cells to its **left** (if we sweep left to right) already hold row `i`, and the cells to its **right** still hold row `i − 1`. Sweeping right to left swaps the roles. So:

- If a cell reads **up** and **left** (same row, new value), sweep **left to right**: `row[j]` is still the old "up", `row[j - 1]` already the new "left".
- If a cell reads **up** and **up-left** (old values only), sweep **right to left**: then `row[j - 1]` has not been overwritten yet and still holds row `i − 1`.
- If it reads **up-left and left** (both rows at the same column `j − 1`), no single direction keeps both: save the old value in a temporary (next section).

**Proof of the right-to-left rule.** Invariant during the sweep of row `i` from `j = n` down to 1: cells `> j` hold row `i` and cells `≤ j` hold row `i − 1`. Computing cell `j` reads cells `j` and `j − w` (with `w ≥ 1`), both `≤ j`, so both are row `i − 1`, as the recurrence requires; writing cell `j` restores the invariant for `j − 1`. The left-to-right rule is the mirror image.

> **Distinct subsequences swept the wrong way**
>
> Distinct subsequences reads up and up-left: `c(i, j) = c(i − 1, j) + [s[i − 1] = t[j − 1]] · c(i − 1, j − 1)`. In one row: `if x == t[j - 1]: c[j] += c[j - 1]`. Count "aa" in "a" (the answer is 0). Start `c = [1, 0, 0]`. Left to right with `x = a`: `j = 1`: `c[1] += c[0]` → 1; `j = 2`: `c[2] += c[1]` → 1, reading the value just written for this same `a`. The single `a` has been used as both letters of "aa". Right to left: `j = 2` reads the old `c[1] = 0`, then `j = 1` becomes 1: `c = [1, 1, 0]`, answer 0.

It is exactly the 0/1 vs unbounded distinction from [Knapsack Problems](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md): reading a new value on the same row means "this item (or this character) may be used again". Sometimes that is what you want (unbounded coins), and then the "wrong" direction is the right one. Decide from the recurrence, not from habit.

## Keeping the diagonal in a temporary

LCS and edit distance read all three neighbours. Sweeping left to right gives "up" (`row[j]`, still old) and "left" (`row[j - 1]`, already new), but the diagonal, the **old** `row[j - 1]`, was overwritten one step earlier. The fix: before overwriting `row[j]`, save its old value; that saved value is exactly the diagonal of the next cell.

```python
def lcs_length(a, b):
    if len(b) > len(a):
        a, b = b, a                          # shorter string along the row
    row = [0] * (len(b) + 1)
    for x in a:
        diag = 0                             # old row[0]: the border
        for j in range(1, len(b) + 1):
            up = row[j]                      # old value = L(i - 1, j)
            if x == b[j - 1]:
                row[j] = diag + 1            # L(i - 1, j - 1) + 1
            else:
                row[j] = max(up, row[j - 1]) # up (old) vs left (new)
            diag = up                        # becomes the diagonal of j + 1
    return row[-1]

print(lcs_length('ABCBDAB', 'BDCAB'), lcs_length('a', 'aa'), lcs_length('', 'x'))
# 4 1 0
```

LCS in one row and one temporary. `diag` always holds the old value of the cell to the left.

**Why `diag` is right.** Invariant at the start of iteration `j`: `diag` = `L(i − 1, j − 1)`. At `j = 1` it is the border value `L(i − 1, 0) = 0`. During iteration `j` we read `up` = `L(i − 1, j)` before writing, then set `diag = up`, which is `L(i − 1, (j + 1) − 1)` for the next iteration. For edit distance the border is not 0: start each row with `diag = row[0]` (the old border, `i − 1`) and then set `row[0] = i`.

> **Using row[j - 1] as the diagonal**
>
> Writing `row[j] = row[j - 1] + 1` on a match reads the **new** left value, `L(i, j − 1)`, not `L(i − 1, j − 1)`. For LCS("a", "aa") the one `a` matches at `j = 1` (→ 1) and again at `j = 2` (→ 1 + 1 = 2): the answer 1 becomes 2, because the same character of `a` was paired twice.

**Orientation.** Memory is the length of the row, so put the **shorter** string along it: `O(min(m, n))`. For symmetric problems (LCS, edit distance with equal costs, interleaving) swap the arguments; for asymmetric ones (distinct subsequences, matching) the row must run over a specific string, usually the shorter target or pattern anyway.

**Interval tables roll too, when the stencil is local.** The palindromic-subsequence table `p(i, j)` reads `(i + 1, j − 1)`, `(i + 1, j)` and `(i, j − 1)`: the LCS stencil, mirrored. With `i` descending and `j` ascending, one row and one `diag` give `O(n)` space (practice problem 4). Interval DPs with a **split point** read whole rows and columns and cannot be rolled ([Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md)).

## When you cannot compress, and what to do instead

Rolling throws rows away, so anything that needs those rows later breaks.

- **Reconstruction.** The walk back from `(m, n)` visits cells of every row. With two rows only the last row exists. Options: store a compact **choice table** (one byte or two bits per cell: diagonal, up, left), **recompute** (Hirschberg, below), or keep the full table when it fits.
- **Reads of arbitrary earlier states.** LIS reads every earlier `L(j)`; interval DP with a split point reads every shorter interval inside `[i, j]`; such tables have no small window.
- **Top-down memoization.** The memo keeps every computed state until the end; there is no point at which a state is known to be dead. Convert to bottom-up first.
- **Answers that are not in the last row.** Longest common substring takes the maximum over all cells: still rollable, if the maximum is accumulated as you go. Answers that need a particular cell of an early row must be saved when that row is computed.

**Choice bits, measured.** For LCS on two random 2000-character strings, the full table peaked at 56 MB; one row plus a `bytearray` of moves (1 byte per cell) peaked at 4.1 MB and still reconstructs an LCS (listing 4). A Python list cell costs 8 bytes for the pointer alone, and values above 256 are separate int objects, which is why the 4000 × 4000 table reached about 15 bytes per cell.

## What the savings are, measured

LCS of two random strings over A, C, G, T (CPython 3.13.5). Memory is the peak traced by `tracemalloc`; times are without tracing.

| Version | 2000 × 2000 | 4000 × 4000 | Time at 4000 |
| --- | --- | --- | --- |
| full table | 56 MB | 240 MB | 3.3 s |
| two rows | 0.10 MB | 0.20 MB | 3.1 s |
| one row + `diag` | 0.07 MB | 0.14 MB | 3.4 s |
| one row + choice bytes | 4.1 MB | ≈ 16 MB (one byte per cell) | ≈ same |

Three lessons. **Memory** drops by three orders of magnitude, from quadratic to linear. **Time** does not change in any systematic way (the differences are noise and loop details), because the work is the same `Θ(m n)` cells. And in CPython the full table is **heavier than the cell count suggests**: 16 million cells took 240 MB, so a 10⁴ × 10⁴ table (about 1.5 GB) would not fit on many machines, while two rows would take half a megabyte.

## Hirschberg: an optimal alignment in linear space

*Advanced/Optional*

Can we have both linear memory and the actual LCS? Hirschberg's algorithm (1975) does it by divide and conquer, recomputing instead of storing.

1. Split `a` at its middle: `a = a₁ a₂` with `|a₁| = ⌊m/2⌋`.
2. With the one-row LCS, compute the last row for `a₁` against `b`: `top[j]` = `LCS(a₁, b[:j])` for every `j`.
3. Do the same for the reversed halves: `bottom[j]` = `LCS(reverse(a₂), reverse(b)[:j])` = `LCS(a₂, b[n − j:])`.
4. Pick the split `k` maximising `top[k] + bottom[n - k]`. Recurse on `(a₁, b[:k])` and `(a₂, b[k:])` and concatenate.

**Why the split is right.** Any common subsequence `Z` of `a` and `b` splits into the part matched inside `a₁` and the part inside `a₂`; the first part is matched in some prefix `b[:k]` and the second in `b[k:]`, so `|Z| ≤ LCS(a₁, b[:k]) + LCS(a₂, b[k:])` for that `k`. Conversely, for any `k`, concatenating an LCS of `(a₁, b[:k])` and one of `(a₂, b[k:])` is a common subsequence of `a` and `b`. So `LCS(a, b) = max over k` of the sum, and the recursion on the best `k` returns an optimal LCS.

**Cost.** The two row computations at the top cost about `m n` cell updates in total; the two subproblems have sizes `(m/2) · k` and `(m/2) · (n − k)`, which together are half the area. The total is `m n (1 + 1/2 + 1/4 + …) ≤ 2 m n`: the same `Θ(m n)` as the table, about twice the work. Memory is `O(n)` for the rows plus `O(log m)` recursion depth (and the slices, `O(m + n)`). Measured on 2000 × 2000: 0.97 s and 0.19 MB, against 0.93 s and 56 MB for the table with reconstruction. Edit-distance alignments work the same way (Myers–Miller), and bioinformatics tools use it for long sequences.

## See it

```text
 j − 1 j
i − 1 diag up
i left (i, j)
highlighted (row, column): (2, 2)
```

The LCS / edit-distance stencil. Up and left survive a left-to-right in-place sweep (up is not yet overwritten, left is already new). The diagonal is the old value of the cell to the left, so it must be saved in a temporary.

```text
array: [0, 1, 1, 2, 2, 2]
highlighted indexes: 0, 1, 2
```

One LCS row while computing row 4 (prefix "ABCB" against "BDCAB") at j = 3. Highlighted cells 0 to 2 already hold row 4; cells 3 to 5 still hold row 3. The diagonal for j = 3 is the old value of cell 2 (L(3, 2) = 1), saved in diag before cell 2 was overwritten.

## The code

### Listing 1: LCS: full table, two rows, one row, and the two broken versions

```python
def lcs_full(a, b):
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            L[i][j] = L[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(L[i - 1][j], L[i][j - 1])
    return L[-1][-1]

def lcs_two_rows(a, b):
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0] * (len(b) + 1)             # a new list every row
        for j in range(1, len(b) + 1):
            cur[j] = prev[j - 1] + 1 if x == b[j - 1] else max(prev[j], cur[j - 1])
        prev = cur
    return prev[-1]

def lcs_one_row(a, b):
    row = [0] * (len(b) + 1)
    for x in a:
        diag = 0
        for j in range(1, len(b) + 1):
            up = row[j]
            row[j] = diag + 1 if x == b[j - 1] else max(up, row[j - 1])
            diag = up
    return row[-1]

def lcs_aliased(a, b):                       # wrong: prev and cur are one list
    prev, cur = [0] * (len(b) + 1), [0] * (len(b) + 1)
    for x in a:
        for j in range(1, len(b) + 1):
            cur[j] = prev[j - 1] + 1 if x == b[j - 1] else max(prev[j], cur[j - 1])
        prev = cur
    return prev[-1]

def lcs_no_temp(a, b):                       # wrong: reads the new left as the diagonal
    row = [0] * (len(b) + 1)
    for x in a:
        for j in range(1, len(b) + 1):
            row[j] = row[j - 1] + 1 if x == b[j - 1] else max(row[j], row[j - 1])
    return row[-1]

for a, b in (('ABCBDAB', 'BDCAB'), ('ab', 'bb'), ('a', 'aa')):
    print(a, b, lcs_full(a, b), lcs_two_rows(a, b), lcs_one_row(a, b), lcs_aliased(a, b), lcs_no_temp(a, b))
# ABCBDAB BDCAB 4 4 4 4 4
# ab bb 1 1 1 2 2
# a aa 1 1 1 1 2
```

- Lines 8–15: Two rows: every read of row `i − 1` goes to `prev`, every read of row `i` to `cur`, and `cur` is a fresh list, so nothing still needed is overwritten.
- Lines 17–25: One row: `up` is read before the write (old value), `row[j - 1]` is the new left, and `diag` carries the old value of the previous cell forward.
- Lines 27–33: After the first row `prev` and `cur` are the same list, so `prev[j - 1]` is the value just written in this row: a character can be matched twice.
- Lines 35–40: The same mistake without names: the new left value is used where the old one is needed. On ("a", "aa") the one `a` is paired with both letters; the aliased version is only wrong from the second row on, so it survives this input.

### Listing 2: Edit distance in one row, and the forgotten border

```python
def edit_one_row(a, b):
    if len(b) > len(a):
        a, b = b, a                          # symmetric: shorter string along the row
    row = list(range(len(b) + 1))            # row 0
    for i, x in enumerate(a, 1):
        diag, row[0] = row[0], i             # old border is the first diagonal
        for j in range(1, len(b) + 1):
            up = row[j]
            if x == b[j - 1]:
                row[j] = diag
            else:
                row[j] = 1 + min(up, row[j - 1], diag)
            diag = up
    return row[-1]

def edit_forgot_border(a, b):                # wrong: column 0 stays 0
    prev = list(range(len(b) + 1))
    for x in a:
        cur = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            cur[j] = prev[j - 1] if x == b[j - 1] else 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[-1]

print(edit_one_row('horse', 'ros'), edit_one_row('intention', 'execution'), edit_one_row('', 'abc'))
print(edit_forgot_border('ab', 'b'), edit_forgot_border('abc', ''), edit_forgot_border('horse', 'ros'))
# 3 5 3
# 0 0 2
```

- Lines 2–3: Edit distance with unit costs is symmetric (an insert one way is a delete the other way), so the shorter string can always be the row: `O(min(m, n))`.
- Line 6: The border changes every row: save the old `row[0]` (`i − 1`) as the first diagonal, then set the new border `i`. Without this, row `i` believes `a[:i]` becomes "" for free.
- Lines 16–23: The bug in two-row form. "ab" → "b" should cost 1 (delete a); with a zero border the `a` row costs nothing and the answer is 0. Even "horse" → "ros" becomes 2.

### Listing 3: Distinct subsequences in one row: right to left, and left to right

```python
def num_distinct(s, t):
    c = [1] + [0] * len(t)                   # c[j]: occurrences of t[:j]
    for x in s:
        for j in range(len(t), 0, -1):       # right to left: c[j - 1] is still old
            if x == t[j - 1]:
                c[j] += c[j - 1]
    return c[-1]

def num_distinct_wrong(s, t):
    c = [1] + [0] * len(t)
    for x in s:
        for j in range(1, len(t) + 1):       # left to right: c[j - 1] already new
            if x == t[j - 1]:
                c[j] += c[j - 1]
    return c[-1]

print(num_distinct('babgbag', 'bag'), num_distinct('rabbbit', 'rabbit'), num_distinct('a', 'aa'))
print(num_distinct_wrong('babgbag', 'bag'), num_distinct_wrong('rabbbit', 'rabbit'), num_distinct_wrong('a', 'aa'))
# 5 3 0
# 5 6 1
```

- Lines 3–6: The stencil is up and up-left. Sweeping `j` downwards, `c[j - 1]` has not been touched in this row, so it is still `c(i − 1, j − 1)`.
- Lines 9–15: Upwards, `c[j - 1]` may already include the current character `x`, so one character can stand for two consecutive equal letters of `t`. It is right whenever `t` has no two equal adjacent letters ("bag"), which is why the bug survives the standard example; "rabbit" and "aa" expose it.

### Listing 4: One row for the values, one byte per cell for the moves

```python
def lcs_with_choices(a, b):
    m, n = len(a), len(b)
    choice = bytearray((m + 1) * (n + 1))    # 0 diagonal, 1 up, 2 left
    row = [0] * (n + 1)
    for i in range(1, m + 1):
        diag = 0
        for j in range(1, n + 1):
            up = row[j]
            if a[i - 1] == b[j - 1]:
                row[j] = diag + 1
            elif up >= row[j - 1]:
                row[j] = up
                choice[i * (n + 1) + j] = 1
            else:
                row[j] = row[j - 1]
                choice[i * (n + 1) + j] = 2
            diag = up
    out, i, j = [], m, n
    while i > 0 and j > 0:
        move = choice[i * (n + 1) + j]
        if move == 0:
            out.append(a[i - 1])
            i, j = i - 1, j - 1
        elif move == 1:
            i -= 1
        else:
            j -= 1
    return ''.join(reversed(out))

print(lcs_with_choices('ABCBDAB', 'BDCAB'), lcs_with_choices('abcde', 'ace'), repr(lcs_with_choices('ab', '')))
# BCAB ace ''
```

- Line 3: A flat `bytearray`: one byte per cell, versus 8 bytes for a list pointer plus an int object for larger values. Index `(i, j)` as `i * (n + 1) + j`.
- Lines 9–16: The value recurrence is the one-row LCS; each branch also records which case won. The walk back needs only the moves, never the values.
- Lines 18–27: The same walk as with the full table, reading moves instead of comparing values. Measured at 2000 × 2000: 4.1 MB peak instead of 56 MB.

### Listing 5: Hirschberg's algorithm: an LCS in linear space [Advanced]

```python
def lcs_last_row(a, b):
    row = [0] * (len(b) + 1)
    for x in a:
        diag = 0
        for j in range(1, len(b) + 1):
            up = row[j]
            row[j] = diag + 1 if x == b[j - 1] else max(up, row[j - 1])
            diag = up
    return row                               # row[j] = LCS(a, b[:j])

def hirschberg(a, b):
    if not a or not b:
        return ''
    if len(a) == 1:
        return a if a in b else ''
    mid = len(a) // 2
    top = lcs_last_row(a[:mid], b)                    # LCS(a1, b[:k])
    bottom = lcs_last_row(a[mid:][::-1], b[::-1])     # LCS(a2, b[n - k':])
    n = len(b)
    k = max(range(n + 1), key=lambda j: top[j] + bottom[n - j])
    return hirschberg(a[:mid], b[:k]) + hirschberg(a[mid:], b[k:])

print(hirschberg('ABCBDAB', 'BDCAB'), hirschberg('AGGTAB', 'GXTXAYB'), repr(hirschberg('abc', 'xyz')))
# BDAB GTAB ''
```

- Lines 1–9: The one-row LCS, returning the whole last row: the LCS of `a` with every prefix of `b`.
- Lines 12–15: Base cases: an empty side has an empty LCS; a single character is its own LCS if it occurs in `b`.
- Lines 16–20: Forward row for the top half, backward row (both reversed) for the bottom half. `bottom[n - j]` is the LCS of the bottom half with `b[j:]`. The best split column `k` maximises the sum.
- Line 21: Recurse on the two independent halves. Total work at most `2 m n`, memory `O(m + n)`. It finds "BDAB" where the table walk found "BCAB": both are optimal.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| full table (`m × n` stencil DP) | `Θ(m n)` | `Θ(m n)` | `Θ(m n)` | Every cell stored. Measured 240 MB for 4000 × 4000 in CPython (≈ 15 bytes per cell). |
| two rows | – | `Θ(m n)` | `Θ(n)` | Same cells, same order; only rows `i − 1` and `i` alive. |
| one row (+ diagonal temp) | – | `Θ(m n)` | `Θ(min(m, n))` | One row of the shorter string; up/left/diagonal from the row, the new left and the temp. |
| one row + choice bytes | – | `Θ(m n)` | `Θ(m n)` bytes | Still quadratic, but 1 byte per cell instead of ≈ 15: 4.1 MB vs 56 MB at 2000 × 2000. Allows reconstruction. |
| Hirschberg reconstruction [Advanced] | – | `Θ(m n)`, ≤ 2 m n cells | `O(m + n)` | Each level halves the area: `m n (1 + 1/2 + …)`. Measured 0.97 s vs 0.93 s for the table. |
| `k`-row window | – | unchanged | `Θ((k + 1) n)` | A reach of `k` rows back keeps `k + 1` rows. |

**Theory vs practice.** Rolling never changes the asymptotic time; in CPython it did not change the measured time either (3.1 to 3.4 s at 4000 × 4000). In compiled languages a row that fits in the CPU cache can be noticeably faster than a table that does not, but correctness and memory are the reasons to roll, not speed.

## Worked examples

### Edit distance in two rows

Compute `d`("ab", "b") with two rows, then show what happens when the border of each new row is forgotten.

**Step 1.** `prev` = row 0 = [0, 1] ("" → "", "" → "b").

```text
array: [0, 1]
```

**Step 2.** Row 1 (x = a): `cur[0] = 1`. `j = 1`: a ≠ b, `1 + min(prev[1], cur[0], prev[0]) = 1 + min(1, 1, 0) = 1`. `cur` = [1, 1].

```text
array: [1, 1]
highlighted indexes: 0
```

**Step 3.** Row 2 (x = b): `cur[0] = 2`. `j = 1`: b = b, `cur[1] = prev[0] = 1`. Answer 1 (delete a).

```text
array: [2, 1]
highlighted indexes: 1
```

**Step 4.** Without the border, row 1 is [0, 1] and row 2 is [0, prev[0] = 0]: answer 0, as if "a" could vanish for free.

```text
array: [0, 0]
highlighted indexes: 1
```

**Takeaway:** The border column is part of every row; when the table is rolled, it must be rewritten each time.

### Choosing the direction for distinct subsequences

Count "aa" in "aa" with one row, in both directions.

**Step 1.** Start `c = [1, 0, 0]`.

```text
array: [1, 0, 0]
```

**Step 2.** Right to left, first `a`: `j = 2`: `c[2] += c[1]` → 0; `j = 1`: `c[1] += c[0]` → 1. Second `a`: `j = 2`: `c[2] += c[1]` → 1; `j = 1`: → 2. Answer 1 (the only occurrence uses both positions).

```text
array: [1, 2, 1]
highlighted indexes: 2
```

**Step 3.** Left to right, first `a`: `j = 1`: → 1; `j = 2`: `c[2] += c[1]` → 1 already (one `a` used twice). Second `a`: `j = 1`: → 2; `j = 2`: `c[2] += 2` → 3.

```text
array: [1, 2, 3]
highlighted indexes: 2
```

**Step 4.** The wrong direction counts 3 "occurrences" of "aa" in "aa": positions (0, 0), (0, 1) and (1, 1), two of which reuse a position.

**Takeaway:** Up and up-left only: sweep right to left, so the cell you read has not been overwritten in this row.

### Tracing the diagonal temporary

One-row LCS of `a = ` "AB" and `b = ` "BAB". Show `row` and `diag` after each cell.

**Step 1.** Row 0: `row` = [0, 0, 0, 0].

```text
array: [0, 0, 0, 0]
```

**Step 2.** x = A: `j = 1` (B): up 0, `row[1] = max(0, 0) = 0`, diag ← 0. `j = 2` (A): match, `row[2] = diag + 1 = 1`, diag ← 0 (old row[2]). `j = 3` (B): `row[3] = max(0, 1) = 1`, diag ← 0.

```text
array: [0, 0, 1, 1]
highlighted indexes: 2
```

**Step 3.** x = B: diag = 0. `j = 1` (B): match, `row[1] = 0 + 1 = 1`, diag ← 0 (old row[1]). `j = 2` (A): `row[2] = max(1, 1) = 1`, diag ← 1 (old row[2]). `j = 3` (B): match, `row[3] = diag + 1 = 2`.

```text
array: [0, 1, 1, 2]
highlighted indexes: 3
```

**Step 4.** LCS = 2 ("AB"). Had `j = 3` used the new `row[2]` as the diagonal, it would also give 2 here; the difference shows up when the new left value is larger than the old diagonal, as in ("a", "aa").

**Takeaway:** Read `up` before writing; it becomes the next cell's diagonal.

### Out of boundary paths in two layers

A ball on a 1 × 3 grid starts at column 1 and makes at most 3 moves (up, down, left, right). Count the move sequences that leave the grid. The full state is (moves made, row, column); show that two layers suffice.

**Step 1.** Layer `t` = number of ways to be at each cell after `t` moves without having left. `t = 0`: [0, 1, 0]. Every move from a cell either stays in the grid (adds to the next layer) or leaves (adds to the answer).

```text
array: [0, 1, 0]
highlighted indexes: 1
```

**Step 2.** Move 1: from column 1, up and down leave (2), left and right stay: layer [1, 0, 1]. Exits so far 2.

```text
array: [1, 0, 1]
```

**Step 3.** Move 2: column 0 leaves by up, down, left (3), goes right to 1; column 2 the same (3). Layer [0, 2, 0], exits 2 + 6 = 8.

```text
array: [0, 2, 0]
highlighted indexes: 1
```

**Step 4.** Move 3: the 2 ways at column 1 leave by up and down (4). Total 12. Each layer reads only the previous one, so memory is `2 · m · n` instead of `(maxMove + 1) · m · n`.

**Takeaway:** A time dimension that only steps forward by one is the easiest dimension to roll away.

### Hirschberg's first split

For `a = ` "ABCBDAB", `b = ` "BDCAB", find the top-level split of Hirschberg's algorithm.

**Step 1.** `a₁ = ` "ABC", `a₂ = ` "BDAB". `top` = LCS("ABC", b[:k]) for `k = 0 … 5`: [0, 1, 1, 2, 2, 2].

```text
array: [0, 1, 1, 2, 2, 2]
```

**Step 2.** `bottom[j]` = LCS("BDAB", b[5 − j:]) for `j = 0 … 5` (suffixes "", "B", "AB", "CAB", "DCAB", "BDCAB"): [0, 1, 2, 2, 3, 4].

```text
array: [0, 1, 2, 2, 3, 4]
```

**Step 3.** Sums `top[k] + bottom[5 - k]`: `k = 0`: 0 + 4 = 4, `k = 1`: 1 + 3 = 4, `k = 2`: 1 + 2, `k = 3`: 2 + 2 = 4, `k = 4`: 2 + 1, `k = 5`: 2 + 0. The maximum 4 = LCS(a, b) is reached at `k = 0`, 1 and 3; `max` returns the first, `k = 0`.

**Step 4.** Recurse on ("ABC", "") → "" and ("BDAB", "BDCAB") → "BDAB" (the whole bottom half is matched). Result "BDAB", of length 4, using only rows of length 6. With `k = 1` it would have recursed on ("ABC", "B") and ("BDAB", "DCAB"), giving "B" + "DAB": the same string.

**Takeaway:** The middle row tells you where an optimal path crosses it; recurse on the two independent halves.

## Mistakes and edge cases

### Aliasing the rows

`prev = cur` with lists allocated once makes both names the same list: LCS("ab", "bb") = 2. Build a new `cur` each row or swap the two lists (`prev, cur = cur, prev`) and overwrite all of `cur`.

### Forgetting the border of the new row

Edit distance needs `cur[0] = i` in every row; without it "ab" → "b" costs 0. Any non-zero column-0 base case (prefix sums of costs, matching row 0) has the same trap.

### The wrong in-place direction

Reading up-left in a left-to-right sweep reads a value from the current row: one character or item is used twice (distinct subsequences "a" for "aa" → 1, 0/1 knapsack behaving as unbounded). Derive the direction from the stencil.

### Using row[j - 1] as the diagonal

In a one-row LCS, `row[j - 1]` is already row `i`. Save the old `row[j]` in a temporary before writing; LCS("a", "aa") = 2 otherwise.

### "Rolling makes it faster"

The same cells are computed: 3.3 s full vs 3.1 s two rows vs 3.4 s one row at 4000 × 4000. Memory is what changes (240 MB vs 0.2 MB).

### The answer is not always the last cell

Longest common substring and similar "maximum over all cells" answers must be accumulated while rolling; an answer at a particular early cell must be saved before its row is discarded.

### Rolling when the interviewer asks for the solution itself

If the question asks for the edit script or the subsequence, a rolled table cannot produce it. Say so, and offer the full table, a choice table (1 byte per cell), or Hirschberg for `O(m + n)` space.

## Summary

- **Rule:** keep exactly what some future cell still reads. Read the **stencil** first; time does not change, memory does.
- **Two rows:** `prev` + a **new** `cur` each row. Bugs: aliasing (`prev = cur` on one list: LCS("ab", "bb") = 2) and forgetting the border (`cur[0] = i`: edit "ab" → "b" = 0).
- **One row, direction:** reads up + left (new) → left to right; up + up-left (old) → right to left (invariant: unvisited cells are still the previous row). Wrong way = reuse (distinct "a" for "aa" → 1; 0/1 knapsack turns unbounded).
- **Diagonal temp:** LCS / edit distance read up, left and up-left: save `up` before writing, it is the next cell's diagonal. Using `row[j - 1]` gives LCS("a", "aa") = 2. Edit distance starts each row with `diag = row[0]`, then `row[0] = i`.
- **Orientation:** row over the shorter string, `O(min(m, n))`, for symmetric problems. Interval tables with a local stencil roll too (`i` down, `j` up); split-point interval DP does not.
- **Cannot roll:** reconstruction, reads of arbitrary earlier states, top-down memos. Use choice bytes (4.1 MB vs 56 MB at 2000²) or **Hirschberg** [Advanced]: middle split, forward + backward rows, best `k`, recurse; ≤ 2 m n time, `O(m + n)` space.
- **Measured:** LCS 4000²: 240 MB table vs 0.20 MB two rows vs 0.14 MB one row; 3.3 / 3.1 / 3.4 s.

### Templates

#### One row with the diagonal temporary (LCS / edit distance shape)

```python
def one_row(a, b):
    row = list(range(len(b) + 1))            # row 0 (edit distance border)
    for i, x in enumerate(a, 1):
        diag, row[0] = row[0], i             # old border, new border
        for j in range(1, len(b) + 1):
            up = row[j]
            row[j] = diag if x == b[j - 1] else 1 + min(up, row[j - 1], diag)
            diag = up
    return row[-1]

print(one_row('horse', 'ros'))
# 3
```

#### One row, right to left (reads up and up-left only)

```python
def count_occurrences(s, t):
    c = [1] + [0] * len(t)
    for x in s:
        for j in range(len(t), 0, -1):
            if x == t[j - 1]:
                c[j] += c[j - 1]
    return c[-1]

print(count_occurrences('babgbag', 'bag'))
# 5
```

## Practice problems

### Edit distance in O(min(m, n)) memory

- Level: beginner
- Patterns: Subsequence DP, 2D / grid DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/#pr-dp-space-optimization-edit-distance-small

Return the edit distance (insert, delete, replace one character, each costing 1) between `word1` and `word2`, using memory proportional to the shorter word.

#### Examples

```text
word1 = "horse", word2 = "ros"
=> 3

word1 = "intention", word2 = "execution"
=> 5
```

#### Constraints

- `0 ≤ m, n ≤ 500`
- lowercase English letters

#### Hints

1. Row `i` reads only row `i − 1` and itself: two rows.
2. Column 0 of row `i` is `i`; set it every row.
3. Edit distance is symmetric, so swap the words to make the row the shorter one.

#### Brute force

The full `(m + 1) × (n + 1)` table.

```python
def min_distance(word1, word2):
    m, n = len(word1), len(word2)
    d = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        d[i][0] = i
    for j in range(n + 1):
        d[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = 1 + min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1])
    return d[m][n]
```

Time: `O(m n)`. Space: `O(m n)`.

#### Optimized solution

Two rows over the shorter word, rewriting the border each row.

```python
def min_distance(word1, word2):
    if len(word2) > len(word1):
        word1, word2 = word2, word1
    prev = list(range(len(word2) + 1))
    for i, x in enumerate(word1, 1):
        cur = [i] + [0] * len(word2)
        for j in range(1, len(word2) + 1):
            if x == word2[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[-1]
```

Time: `O(m n)`. Space: `O(min(m, n))`.

#### Why it works

Cell `(i, j)` reads `(i − 1, j − 1)` and `(i − 1, j)` from `prev` and `(i, j − 1)` from `cur`; when row `i` is complete, row `i − 1` is never read again, so replacing it loses nothing. The border `cur[0] = i` is the base case `d(i, 0) = i`. Swapping is valid because reversing an edit script (insert ↔ delete, replace ↔ replace) turns a script for `(a, b)` into one for `(b, a)` of the same length. Fuzzed against the full table on 3,000 random pairs (alphabet {a, b, c}, lengths ≤ 9).

### Uncrossed lines in one row

- Level: easy
- Patterns: Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/#pr-dp-space-optimization-uncrossed-lines

Write `nums1` and `nums2` on two horizontal lines. You may connect `nums1[i]` and `nums2[j]` with a straight line if they are equal, but no two lines may cross and each number is used by at most one line. Return the maximum number of lines, using one row of memory.

#### Examples

```text
nums1 = [1, 4, 2], nums2 = [1, 2, 4]
=> 2

nums1 = [2, 5, 1, 2, 5], nums2 = [10, 5, 2, 1, 5, 2]
=> 3
```

- 1–1 and either 4–4 or 2–2; both would cross.

#### Constraints

- `1 ≤ m, n ≤ 500`
- `1 ≤` values `≤ 2000`

#### Hints

1. Non-crossing lines connect equal values in the same order on both sides: a common subsequence.
2. So the answer is the LCS of the two arrays.
3. One row, a `diag` temporary, the shorter array along the row.

#### Brute force

Plain recursion on the last elements (connect them if equal, otherwise drop one).

```python
def max_uncrossed_lines(nums1, nums2):
    def f(i, j):
        if i == 0 or j == 0:
            return 0
        if nums1[i - 1] == nums2[j - 1]:
            return f(i - 1, j - 1) + 1
        return max(f(i - 1, j), f(i, j - 1))
    return f(len(nums1), len(nums2))
```

Time: exponential. Space: `O(m + n)` depth.

#### Optimized solution

LCS in one row with the diagonal temporary.

```python
def max_uncrossed_lines(nums1, nums2):
    if len(nums2) > len(nums1):
        nums1, nums2 = nums2, nums1
    row = [0] * (len(nums2) + 1)
    for x in nums1:
        diag = 0
        for j in range(1, len(nums2) + 1):
            up = row[j]
            row[j] = diag + 1 if x == nums2[j - 1] else max(up, row[j - 1])
            diag = up
    return row[-1]
```

Time: `O(m n)`. Space: `O(min(m, n))`.

#### Why it works

A set of lines is non-crossing iff, sorted by their top endpoint, their bottom endpoints are increasing too; equal values at increasing positions on both sides are exactly a common subsequence, and each common subsequence gives such a set. So the maximum is the LCS. The one-row loop keeps the invariant `diag` = `L(i − 1, j − 1)` (it is the old `row[j]` saved before the write). Fuzzed against an exhaustive subsequence search on 3,000 random pairs (values 1–3, lengths ≤ 8).

### Out of boundary paths

- Level: medium
- Patterns: 2D / grid DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/#pr-dp-space-optimization-out-of-boundary

An `m × n` grid has a ball at `(start_row, start_column)`. In one move the ball goes up, down, left or right, possibly leaving the grid (then it stops). Making at most `max_move` moves, how many move sequences take the ball out of the grid? Return the count modulo `10⁹ + 7`.

#### Examples

```text
m = 2, n = 2, max_move = 2, start_row = 0, start_column = 0
=> 6

m = 1, n = 3, max_move = 3, start_row = 0, start_column = 1
=> 12
```

#### Constraints

- `1 ≤ m, n ≤ 50`
- `0 ≤ maxMove ≤ 50`

#### Hints

1. State: (moves made, row, column) = number of ways to be at that cell after that many moves, still inside.
2. Each move from a cell either lands inside (next layer) or leaves (add to the answer).
3. Layer `t + 1` reads only layer `t`: two `m × n` layers instead of `maxMove + 1`.

#### Brute force

Recurse over every sequence of moves.

```python
def find_paths(m, n, max_move, start_row, start_column):
    def go(r, c, k):
        if not (0 <= r < m and 0 <= c < n):
            return 1
        if k == 0:
            return 0
        return sum(go(r + dr, c + dc, k - 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    return go(start_row, start_column, max_move) % (10**9 + 7)
```

Time: `O(4ᵏ)` for `k` = maxMove. Space: `O(maxMove)` depth.

#### Optimized solution

Forward over the number of moves with two layers.

```python
def find_paths(m, n, max_move, start_row, start_column):
    MOD = 10**9 + 7
    cur = [[0] * n for _ in range(m)]
    cur[start_row][start_column] = 1
    out = 0
    for _ in range(max_move):
        nxt = [[0] * n for _ in range(m)]
        for r in range(m):
            for c in range(n):
                w = cur[r][c]
                if w:
                    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if 0 <= nr < m and 0 <= nc < n:
                            nxt[nr][nc] = (nxt[nr][nc] + w) % MOD
                        else:
                            out = (out + w) % MOD     # this move leaves the grid
        cur = nxt
    return out
```

Time: `O(maxMove · m n)`. Space: `O(m n)`.

#### Why it works

Every exiting sequence is a sequence of inside positions followed by one move out, at some move number `t + 1 ≤ maxMove`. `cur[r][c]` after `t` moves counts the sequences that are still inside at `(r, c)`; each of them extends by four moves, which either land inside (counted in the next layer) or leave (counted once in `out`, and the ball stops). Distinct sequences stay distinct, so the counts add. Layer `t + 1` depends only on layer `t`, so the `(maxMove + 1) · m · n` table (127,500 cells at the maximum constraints) becomes two layers of 2,500. Fuzzed against the plain recursion on 2,000 random grids with `m, n ≤ 3`, `maxMove ≤ 6`; at `m = 8`, `n = 50`, 23 moves from (5, 26) it returns 914,783,380 instantly, where the recursion would explore `4²³ ≈ 7 · 10¹³` sequences.

### Minimum insertions to make a palindrome, in O(n) memory

- Level: hard
- Patterns: Interval DP, Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/#pr-dp-space-optimization-min-insertions-palindrome

Return the minimum number of characters to insert anywhere in `s` to make it a palindrome. Use `O(n)` memory.

#### Examples

```text
s = "zzazz"
=> 0

s = "mbadm"
=> 2

s = "leetcode"
=> 5
```

- "mbdadbm" or "mdbabdm".

#### Constraints

- `1 ≤ n ≤ 500`
- lowercase English letters

#### Hints

1. Interval state `f(i, j)` for `s[i … j]`: equal ends → `f(i + 1, j − 1)`; else `1 + min(f(i + 1, j), f(i, j − 1))`.
2. The stencil is down-left, down and left: the LCS stencil mirrored. Iterate `i` downwards, `j` upwards.
3. One row indexed by `j`, plus a `diag` holding the old `row[j - 1]`, which is `f(i + 1, j − 1)`.

#### Brute force

Plain recursion on the two ends.

```python
def min_insertions(s):
    def f(i, j):
        if i >= j:
            return 0
        if s[i] == s[j]:
            return f(i + 1, j - 1)
        return 1 + min(f(i + 1, j), f(i, j - 1))
    return f(0, len(s) - 1)
```

Time: exponential. Space: `O(n)` depth.

#### Optimized solution

The interval table rolled into one row with a diagonal temporary.

```python
def min_insertions(s):
    n = len(s)
    row = [0] * n                            # row[j] = f(i + 1, j) before the update
    for i in range(n - 2, -1, -1):
        diag = 0                             # f(i + 1, i): the empty middle
        for j in range(i + 1, n):
            up = row[j]                      # f(i + 1, j)
            if s[i] == s[j]:
                row[j] = diag                # f(i + 1, j - 1)
            else:
                row[j] = 1 + min(up, row[j - 1])   # row[j - 1] is f(i, j - 1)
            diag = up
    return row[n - 1]
```

Time: `O(n²)`. Space: `O(n)`.

#### Why it works

**Recurrence.** If `s[i] = s[j]`, they can be the outer pair of the final palindrome with no insertion. Otherwise one of them gets a new partner inserted on the other side (cost 1) and the rest is a smaller interval; an optimal solution must do one of the two, because the outer pair of the final palindrome cannot be `s[i]` and `s[j]` themselves. (Equivalently, the answer is `n − LPS(s)`.)

**Rolling.** At row `i` (descending), `row[j]` before its update holds `f(i + 1, j)` and `row[j - 1]` after its update holds `f(i, j − 1)`. `diag` starts at `f(i + 1, i) = 0` (empty interval) and is set to the old `row[j]` = `f(i + 1, j)`, which is the next cell's `f(i + 1, (j + 1) − 1)`. Cell `row[i]` is never written in row `i` and holds `f(·, i) = 0` for the single character. Fuzzed against the recursion and against `n − LPS` by brute force on 3,000 random strings over {a, b, c}, `n ≤ 11`.

### Interleaving string with O(min(m, n)) memory

- Level: interview
- Patterns: Subsequence DP, 2D / grid DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/#pr-dp-space-optimization-interleave-linear

Decide whether `s3` is an interleaving of `s1` and `s2` (all their characters, each string's order kept), using memory proportional to the shorter of `s1` and `s2`. This is the usual follow-up to the table solution.

#### Examples

```text
s1 = "aabcc", s2 = "dbbca", s3 = "aadbbcbcac"
=> True

s1 = "aabcc", s2 = "dbbca", s3 = "aadbbbaccc"
=> False

s1 = "", s2 = "", s3 = ""
=> True
```

#### Constraints

- `0 ≤ m, n ≤ 100`
- `0 ≤ |s3| ≤ 200`

#### Hints

1. `V(i, j)` reads `V(i − 1, j)` (up) and `V(i, j − 1)` (left).
2. Up and left: one row, left to right; `row[j]` is still the old up when you read it.
3. The problem is symmetric in `s1` and `s2`: swap to make the row the shorter one.

#### Brute force

Plain recursion: the next character of `s3` comes from `s1` or from `s2`.

```python
def is_interleave(s1, s2, s3):
    if len(s1) + len(s2) != len(s3):
        return False
    def go(i, j):
        if i == len(s1) and j == len(s2):
            return True
        k = i + j
        return ((i < len(s1) and s1[i] == s3[k] and go(i + 1, j)) or
                (j < len(s2) and s2[j] == s3[k] and go(i, j + 1)))
    return go(0, 0)
```

Time: exponential in the worst case. Space: `O(m + n)` depth.

#### Optimized solution

One boolean row over the shorter string, swept left to right.

```python
def is_interleave(s1, s2, s3):
    if len(s1) + len(s2) != len(s3):
        return False
    if len(s2) > len(s1):
        s1, s2 = s2, s1                      # row over the shorter string
    n = len(s2)
    row = [False] * (n + 1)
    for i in range(len(s1) + 1):
        for j in range(n + 1):
            if i == 0 and j == 0:
                row[0] = True
                continue
            from_s1 = i > 0 and row[j] and s1[i - 1] == s3[i + j - 1]     # old row[j]
            from_s2 = j > 0 and row[j - 1] and s2[j - 1] == s3[i + j - 1] # new row[j - 1]
            row[j] = from_s1 or from_s2
    return row[n]
```

Time: `O(m n)`. Space: `O(min(m, n))`.

#### Why it works

The recurrence `V(i, j) = (V(i − 1, j)` and `s1[i − 1] = s3[i + j − 1])` or `(V(i, j − 1)` and `s2[j − 1] = s3[i + j − 1])` is from [String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md). Swept left to right, `row[j]` is read before being written, so it is still `V(i − 1, j)`, and `row[j - 1]` was written earlier in this row, so it is `V(i, j − 1)`: the up/left stencil needs no temporary. Every cell is written (including `row[0]` from row 1 on), so no stale value survives. Swapping `s1` and `s2` does not change the answer: an interleaving is a merge, and merges are symmetric. Fuzzed against the recursion on 3,000 random cases (half of them true interleavings).

Next chapter: [Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md)
