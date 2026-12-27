---
title: "Grids and Matrices"
description: "Work with grids in Python: neighbours, diagonals, rotating in place, spiral order, and searching a sorted matrix. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/matrices/
chapter: 41
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["arrays"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Grids and Matrices

Indexing, neighbors, rotation, spiral order and in-place tricks.

Chapter 41 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Work with a grid as a list of rows, `g[r][c]` with `R` rows and `C` columns, copy it correctly, and keep the (row, column) convention straight when a problem speaks of `(x, y)`.
- Visit the 4 or 8 neighbours of a cell with a **direction list** and one bounds check, and avoid Python's silent negative-index wrap-around.
- Identify diagonals by `r − c` and anti-diagonals by `r + c`.
- **Transpose** and **rotate** a square matrix in place, and prove each transformation from where it sends a cell `(r, c)`.
- Produce **spiral order** with four shrinking boundaries, and prove that no cell is visited twice, including single rows and columns.
- Use the matrix itself as scratch space (**marker rows**, **two states in one cell**) to reach `O(1)` extra space, and search sorted matrices: flat binary search in `O(log(RC))` and the **staircase** in `O(R + C)`, with its elimination proof and lower bound. [Advanced: the lower bound]

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): You need lists of lists, row-major order (`r × C + c` and `divmod(i, C)`), the `[[0] * C] * R` aliasing bug and its fix `[[0] * C for _ in range(R)]`, and in-place reversal of a list.

## Introduction

A spreadsheet, a chessboard, the pixels of a photo, the map in a video game, the seats in a cinema: all are **grids**, values arranged in rows and columns. Two numbers name every cell (which row, which column), and most grid questions are about **moving** between cells: to a neighbour, along a diagonal, round the edge, or to where the cell lands when the picture is turned.

The data structure is simple, a list of lists, and so the difficulty is almost entirely in the **index arithmetic**. A rotation that turns the picture the wrong way, a spiral that prints one cell twice, a neighbour check that quietly reads the last row instead of failing: these are the bugs grid questions are designed to expose. The cure in this chapter is the same each time: write down where a cell `(r, c)` goes, and prove the code does exactly that.

**Predict:** A `3 × 3` matrix is rotated 90° clockwise. The value in the top-right corner, cell `(0, 2)`, moves to which corner? Answer as a cell `(row, col)`.

**Answer:** (2, 2). **(2, 2)**, the bottom-right corner. Turning clockwise, the top edge becomes the right edge, read from top to bottom, so the right end of the top row goes to the bottom of the right column. In general `(r, c) → (c, n − 1 − r)`: `(0, 2) → (2, 2)`.

## Rows, columns and copies

In Python a grid is a list of row lists: `g[r]` is row `r` and `g[r][c]` is the cell in row `r`, column `c`. Rows are counted **downwards** from 0 and columns **rightwards** from 0. The dimensions are `R` = `len(g)` (rows) and `C` = `len(g[0])` (columns). [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md) covered how this is laid out in memory and why row-by-row loops are faster than column-by-column ones (1.05 s against 2.55 s for `3000 × 3000`).

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (1, 2)
```

A `3 × 4` grid (`R = 3` rows, `C = 4` columns). The highlighted cell is `g[1][2] = 7`: row 1, column 2.

- **`(r, c)` versus `(x, y)`.** Geometry puts `x` first and horizontal, so the point `(x, y)` is the cell `g[y][x]`. Problems mix both conventions; translate once at the boundary of your code and use `r, c` everywhere inside.
- **Copies.** `g.copy()` and `g[:]` copy only the outer list: the rows are shared, so writing into the copy changes the original. Copy every row: `[row[:] for row in g]` (or `copy.deepcopy(g)`, slower but general).
- **Shapes.** `len(g[0])` fails on an empty grid `[]`; and a grid `[[]]` has one row and no columns. Check `if not g or not g[0]` when either can happen. Problems normally guarantee rectangular grids (every row the same length); do not assume a square one unless told.

A **matrix** is the same structure seen as a mathematical object: square (`n × n`) matrices can be transposed and rotated in place, and the main diagonal is the set of cells with `r = c`. For heavy numeric work, NumPy stores a matrix as one contiguous block and runs whole-matrix operations in C; interview problems expect plain lists.

## Neighbours and bounds

The **4-neighbours** of `(r, c)` are up, down, left and right; the **8-neighbours** add the four diagonal cells. Instead of writing four (or eight) almost identical `if` blocks, list the offsets once and loop over them with a single bounds check (listing 1):

```python
DIRS4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]       # up, down, left, right
for dr, dc in DIRS4:
    nr, nc = r + dr, c + dc
    if 0 <= nr < R and 0 <= nc < C:
        ...                                       # (nr, nc) is a real neighbour
```

> **Negative indices do not fail, they wrap**
>
> Forgetting the lower bound does not raise an error in Python. The "up" neighbour of `(0, 2)` is `(−1, 2)`, and `g[-1][2]` is the cell in the **last** row. A flood fill that omits `0 <= nr` silently leaks from the top edge into the bottom row. Only the upper bound raises (`IndexError`), so the bug shows on one side of the grid and not the other. Always check both bounds.

A corner has 2 four-neighbours (3 eight-neighbours), an edge cell 3 (5), an inner cell 4 (8). An alternative to bounds checks is a **sentinel border**: pad the grid with one ring of a value that never matches (like the sentinels of [Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md)). It costs `O(R + C)` extra space and removes the check from the inner loop.

**A grid is a graph.** Each cell is a vertex and each neighbour pair an edge, at most 4 per cell, so a grid of `RC` cells has fewer than `2RC` edges and a full traversal is `O(RC)`. Counting islands, flood fill and shortest paths in a maze are graph searches on this implicit graph: [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) and [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) treat them in full. This chapter is about the grid itself: indices, transformations and in-place tricks.

## Diagonals: r − c and r + c

Moving one step down and right changes `(r, c)` to `(r + 1, c + 1)`, which keeps `r − c` the same. So **all cells on one top-left-to-bottom-right diagonal share the value `r − c`**, and different diagonals have different values. Moving down and left, `(r + 1, c − 1)`, keeps `r + c`: **anti-diagonals** share `r + c`.

| line | invariant | values | how many |
| --- | --- | --- | --- |
| diagonal (↘) | `r − c` | `−(C − 1) … R − 1` | `R + C − 1` |
| anti-diagonal (↙) | `r + c` | `0 … R + C − 2` | `R + C − 1` |
| main diagonal (square) | `r = c` | `r − c = 0` | 1 |
| secondary diagonal (square) | `r + c = n − 1` | — | 1 |

Uses: a **Toeplitz** matrix has every diagonal constant (practice problem 2); a zigzag traversal walks the anti-diagonals in order (coding exercise 3); and in the `n`-queens puzzle ([Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md)) two queens attack along a diagonal exactly when they share `r − c` or `r + c`, so two sets of those values replace any scan of the board.

## Transpose and rotation

Every whole-grid transformation is best described by **where it sends a cell**. For an `n × n` matrix (indices `0 … n − 1`):

| transformation | `(r, c)` goes to | code (in place) |
| --- | --- | --- |
| transpose (mirror in the main diagonal) | `(c, r)` | swap `m[r][c]` with `m[c][r]` for `c > r` |
| flip left–right (reverse each row) | `(r, n − 1 − c)` | `for row in m: row.reverse()` |
| flip top–bottom (reverse the row order) | `(n − 1 − r, c)` | `m.reverse()` |
| rotate 90° clockwise | `(c, n − 1 − r)` | transpose, then reverse each row |
| rotate 90° counterclockwise | `(n − 1 − c, r)` | transpose, then reverse the row order |
| rotate 180° | `(n − 1 − r, n − 1 − c)` | reverse the row order and each row |

> **Why "transpose, then reverse each row" rotates clockwise**
>
> **What clockwise rotation does.** Row `r` of the original becomes column `n − 1 − r` of the result (the top row becomes the rightmost column), read in the same order from top to bottom (its `c`-th item ends up in row `c`). So `(r, c) → (c, n − 1 − r)`.
>
> **What the code does.** The transpose sends `(r, c)` to `(c, r)`. Reversing each row then sends a cell `(a, b)` to `(a, n − 1 − b)`; applied to `(c, r)` it gives `(c, n − 1 − r)`. The composition is exactly the rotation. Both steps are permutations of the cells done by swaps, so no value is lost or duplicated. ∎
>
> **Order matters.** Reversing each row first and then transposing gives `(r, c) → (r, n − 1 − c) → (n − 1 − c, r)`: the **counterclockwise** rotation. The two steps do not commute.

**The in-place transpose loops over half the matrix.** Swapping `m[r][c]` with `m[c][r]` for **every** pair would swap each pair twice and undo itself; looping over `c > r` (strictly above the diagonal) swaps each pair once. A non-square `R × C` matrix cannot be transposed in place as a list of lists (the result is `C × R`, a different shape), so build a new one: `[list(col) for col in zip(*m)]`. `zip(*m)` passes the rows as separate arguments, and `zip` yields their first items together, then their second items, …: exactly the columns.

**Theory against practice.** Both transposes are `Θ(RC)`, but for a `1000 × 1000` matrix `zip(*m)` took 0.06 s and a nested comprehension 0.17 s: `zip` does its loop in C. The in-place rotation (transpose with tuple swaps, then `reverse`) took 0.10 s and needs no second matrix.

**Another in-place rotation.** Each cell lies on a cycle of four positions, `(r, c) → (c, n − 1 − r) → (n − 1 − r, n − 1 − c) → (n − 1 − c, r) → (r, c)`; rotating the four values along it with one temporary handles them in one move. Looping over `r < n/2` and `r ≤ c < n − 1 − r` visits each cycle once (practice problem 4 shows both versions).

## Spiral order and boundaries

Reading a matrix in spiral order (right along the top, down the right side, left along the bottom, up the left side, then the same one ring further in) is done with four boundaries `top`, `bottom`, `left`, `right` that close in after each side (listing 3). The whole proof is one invariant:

```text
unvisited cells = rows top..bottom × columns left..right
```

Before each side is read, the cells not yet output form exactly this rectangle, and the output so far is the spiral order of everything outside it.

> **Why each cell is output exactly once**
>
> Initially the rectangle is the whole matrix. **Top side:** output row `top` from `left` to `right`, then `top += 1`; the rectangle loses exactly that row. **Right side:** output column `right` for rows `top … bottom` (possibly none), then `right -= 1`. **Bottom side:** only if `top <= bottom`: output row `bottom` from `right` to `left`, then `bottom -= 1`. **Left side:** only if `left <= right`: column `left` from `bottom` to `top`, then `left += 1`. Each side outputs a full edge of the current rectangle and removes it, so the invariant holds after each side. The loop runs while the rectangle is non-empty, and every pass removes at least one row, so it ends with every cell output once. ∎

> **Without the two checks, cells repeat**
>
> On the single row `[[1, 2, 3]]`, the top side outputs 1, 2, 3 and sets `top = 1 > bottom = 0`: the rectangle is empty. Without the check, the bottom side reads row 0 again from right to left: the output is `[1, 2, 3, 2, 1]`. On the `3 × 4` matrix `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]` the unchecked version outputs `…, 5, 6, 7, 6`: in the second ring the middle row is both the top and the bottom side. A single column `[[1], [2], [3]]` gives `[1, 2, 3, 2]`. Test spirals on `1 × n`, `n × 1` and `3 × 4`, not only on squares.

An alternative is **simulation**: walk in the current direction and turn right when the next cell is outside the grid or already visited. It is easy to get right but needs an `R × C` `visited` grid (practice problem 3 uses it as the brute force). The same layer-by-layer idea generates a spiral (fill `1 … n²`) and rotates rings.

## Using the matrix as its own scratch space

Many grid updates must read the **old** values while writing new ones. The easy fix is a copy (`O(RC)` extra space). Two tricks avoid it:

- **Markers in the first row and column** (practice problem 6, set matrix zeroes). To remember "row `r` must be cleared" and "column `c` must be cleared", use `m[r][0]` and `m[0][c]` as flags, plus two booleans for the first row and column themselves. Order matters: read the flags before you overwrite the cells that hold them, so the first row and column are cleared **last**.
- **Two states in one cell** (practice problem 5, Game of Life). Cells hold 0 or 1. Store the new state in bit 1 (`cell |= 2` means "alive next"), keep reading the old state as `cell & 1`, and when every cell is done shift all cells right by one. Reads always see the old state because writes only touch bit 1.

Both are a form of the reader/writer discipline of [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md): know exactly which part of the storage still holds input and which already holds output, and never let a write destroy input that a later read needs. The cost is clarity: comment the encoding, and decode every cell before returning.

## Searching sorted matrices

Two different "sorted matrix" promises call for two different searches:

- **Fully sorted** (each row sorted, and each row starts after the previous one ends): reading row by row gives one sorted list of `RC` items. Binary search over the flat index `i ∈ [0, RC)` and read the cell `divmod(i, C)` ([Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md) row-major indexing, [Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)): `O(log(RC))` (listing 6).
- **Rows sorted and columns sorted** (but a row may start below the end of the previous one): there is no single sorted order. Start at the **top-right** corner. If the value is too big, nothing below it in its column can be the target, so move left; if too small, nothing left of it in its row can be, so move down. `O(R + C)` (the mastery challenge).

```text
1 4 7 11
2 5 8 12
3 6 9 16
10 13 14 17
highlighted (row, column): (0, 3) (0, 2) (1, 2) (2, 2)
```

Rows and columns sorted. Searching for 9 from the top-right: 11 > 9 (left), 7 < 9 (down), 8 < 9 (down), 9 found. Each step discards a whole row or a whole column.

The staircase is the elimination argument of [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) (the pair-sum matrix) in its original setting: the top-right cell is the largest in its row and the smallest in its column, so one comparison always rules out a full line. Starting at the top-**left** would not work: there both neighbours are larger, and a "too small" comparison does not tell you which way to go.

## Why O(R + C) is the best possible

*Advanced/Optional*

For an `n × n` matrix with sorted rows and columns, no algorithm can do better than `Ω(n)` comparisons in the worst case. Fill cell `(r, c)` with `r + c`, except on the anti-diagonal `r + c = n − 1`, and search for `n − 1`. Each anti-diagonal cell is bounded by its neighbours `n − 2` (left, above) and `n` (right, below), so it can be set to `n − 1.5`, `n − 1` or `n − 0.5` **independently of the others** without breaking sortedness. An algorithm that has not looked at some anti-diagonal cell cannot know whether that cell is the target. So it must inspect all `n` of them, and the staircase's `2n − 1` steps are optimal up to a constant factor. Binary search on each row, `O(n log n)`, is worse; for very thin matrices (`R ≪ C`), `R` binary searches, `O(R log C)`, beat the staircase's `O(R + C)`.

## See it

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (0, 2) (1, 1) (1, 3) (2, 2)
```

The four neighbours of `g[1][2] = 7` in a `3 × 4` grid: up `g[0][2]`, left `g[1][1]`, right `g[1][3]`, down `g[2][2]`.

```text
7 4 1
8 5 2
9 6 3
highlighted (row, column): (0, 2) (2, 2)
```

`[[1, 2, 3], [4, 5, 6], [7, 8, 9]]` rotated 90° clockwise. The first row `1, 2, 3` is now the last column, top to bottom; the old top-right 3 is at the bottom-right.

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (0, 0) (0, 1) (0, 2) (0, 3) (1, 3) (2, 3) (2, 2) (2, 1) (2, 0) (1, 0)
```

The outer ring of a `3 × 4` spiral: `1 2 3 4 8 12 11 10 9 5`. The inner rectangle is the single row `6 7`, which the next pass outputs as its top side; the checks stop it from being output again as a bottom side.

```text
1 4 7 11
2 5 8 12
3 6 9 16
10 13 14 17
highlighted (row, column): (0, 3) (0, 2) (1, 2) (2, 2)
```

Staircase search for 9: left, down, down. Each comparison removes a column or a row.

## The code

### Listing 1: Neighbours with a direction list

```python
DIRS4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]               # up, down, left, right
DIRS8 = DIRS4 + [(-1, -1), (-1, 1), (1, -1), (1, 1)]     # plus the diagonals

def neighbors(grid, r, c, dirs=DIRS4):
    """Yield the in-bounds neighbours (nr, nc) of cell (r, c)."""
    R, C = len(grid), len(grid[0])
    for dr, dc in dirs:
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C:
            yield nr, nc

grid = [[1, 0, 1],
        [0, 1, 1],
        [1, 1, 0]]
print(list(neighbors(grid, 0, 0)))                         # [(1, 0), (0, 1)]
print(len(list(neighbors(grid, 1, 1, DIRS8))))             # 8
print(sum(grid[nr][nc] for nr, nc in neighbors(grid, 1, 1)))   # 2
print(grid[0 - 1][2])                                      # 0   (row -1 is the last row!)
```

- Lines 1–2: The offsets once, as data. Changing to 8-connectivity or to knight moves is a change of list, not of code.
- Lines 6–10: Both bounds, every time. `0 <= nr < R` is Python's chained comparison: `0 <= nr and nr < R`.
- Line 18: The trap from section D: index `−1` silently reads the last row (`[1, 1, 0]`, column 2 is 0).

### Listing 2: Transpose and rotate in place

```python
def transpose(m):
    """A new C x R matrix; works for any rectangular m."""
    return [list(col) for col in zip(*m)]

def rotate_clockwise(m):
    """Rotate a square matrix 90 degrees clockwise, in place."""
    n = len(m)
    for r in range(n):
        for c in range(r + 1, n):          # strictly above the diagonal
            m[r][c], m[c][r] = m[c][r], m[r][c]
    for row in m:
        row.reverse()                      # (r, c) -> (r, n - 1 - c)

print(transpose([[1, 2, 3], [4, 5, 6]]))   # [[1, 4], [2, 5], [3, 6]]
m = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
rotate_clockwise(m)
print(m)                                   # [[7, 4, 1], [8, 5, 2], [9, 6, 3]]
```

- Lines 1–3: `zip(*m)` yields the columns of `m` as tuples; `list` turns each into a row of the result. The shape changes from `R × C` to `C × R`, so it cannot be done in place for a list of lists.
- Lines 7–10: In-place transpose of a square: each pair `(r, c)`, `(c, r)` with `c > r` is swapped once. Looping over all `c` would swap each pair twice and restore the original.
- Lines 11–12: Reversing each row completes the rotation: `(r, c) → (c, r) → (c, n − 1 − r)` (proof in section D).

### Listing 3: Spiral order with four boundaries

```python
def spiral_order(m):
    if not m or not m[0]:
        return []
    top, bottom, left, right = 0, len(m) - 1, 0, len(m[0]) - 1
    out = []
    while top <= bottom and left <= right:
        for c in range(left, right + 1):          # top side, left to right
            out.append(m[top][c])
        top += 1
        for r in range(top, bottom + 1):          # right side, top to bottom
            out.append(m[r][right])
        right -= 1
        if top <= bottom:                         # a bottom row is left
            for c in range(right, left - 1, -1):
                out.append(m[bottom][c])
            bottom -= 1
        if left <= right:                         # a left column is left
            for r in range(bottom, top - 1, -1):
                out.append(m[r][left])
            left += 1
    return out

print(spiral_order([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))   # [1, 2, 3, 6, 9, 8, 7, 4, 5]
print(spiral_order([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]))   # [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]
print(spiral_order([[1, 2, 3]]))                         # [1, 2, 3]
```

- Lines 4–6: The unvisited cells are rows `top..bottom` × columns `left..right` (the invariant of section D). The loop runs while that rectangle is non-empty.
- Lines 7–12: The top side always exists inside the loop. The right side may be empty (when `top` just passed `bottom`); `range` then produces nothing.
- Lines 13–20: The two checks: without them a single remaining row or column is output a second time, backwards.

### Listing 4: Grouping cells by diagonal

```python
def diagonals(g):
    """Values on each top-left-to-bottom-right diagonal, by increasing r - c."""
    groups = {}
    for r, row in enumerate(g):
        for c, x in enumerate(row):
            groups.setdefault(r - c, []).append(x)
    return [groups[d] for d in sorted(groups)]

print(diagonals([[1, 2, 3], [4, 5, 6]]))   # [[3], [2, 6], [1, 5], [4]]
```

- Lines 4–6: Rows are scanned top to bottom, so each diagonal's values come out from top-left to bottom-right. Use `r + c` as the key for anti-diagonals.
- Line 7: `r − c` runs from `−(C − 1)` (top-right corner) to `R − 1` (bottom-left corner): `R + C − 1` diagonals.

### Listing 5: Marker row and column: set matrix zeroes in O(1) space

```python
def set_zeroes(m):
    """If a cell is 0, set its whole row and column to 0. In place, O(1) extra."""
    R, C = len(m), len(m[0])
    first_row = any(m[0][c] == 0 for c in range(C))   # read before overwriting
    first_col = any(m[r][0] == 0 for r in range(R))
    for r in range(1, R):                  # 1. record each zero in row 0 / column 0
        for c in range(1, C):
            if m[r][c] == 0:
                m[r][0] = 0
                m[0][c] = 0
    for r in range(1, R):                  # 2. clear inner cells from the markers
        for c in range(1, C):
            if m[r][0] == 0 or m[0][c] == 0:
                m[r][c] = 0
    if first_row:                          # 3. the marker row and column last
        for c in range(C):
            m[0][c] = 0
    if first_col:
        for r in range(R):
            m[r][0] = 0

m = [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]
set_zeroes(m)
print(m)   # [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]
```

- Lines 4–5: Row 0 and column 0 are about to be used as flags, so remember first whether they need clearing themselves.
- Lines 6–10: After this phase, `m[r][0] == 0` (for `r ≥ 1`) iff row `r` held a zero, and `m[0][c] == 0` iff column `c` did. Only row 0 and column 0 are written; inner cells are only read.
- Lines 11–20: Inner cells are cleared from the flags, which phase 2 never changes. Row 0 and column 0 are cleared last, because they held the flags.

### Listing 6: Binary search in a fully sorted matrix

```python
def search_sorted_matrix(m, target):
    """Rows sorted, and each row starts after the previous one ends."""
    if not m or not m[0]:
        return False
    R, C = len(m), len(m[0])
    lo, hi = 0, R * C - 1                  # flat indices, row-major
    while lo <= hi:
        mid = (lo + hi) // 2
        r, c = divmod(mid, C)              # flat index -> cell
        x = m[r][c]
        if x == target:
            return True
        if x < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False

m = [[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]]
print(search_sorted_matrix(m, 3), search_sorted_matrix(m, 13))   # True False
```

- Lines 6–9: Reading row by row gives one sorted sequence of `RC` items; flat index `i` is cell `divmod(i, C)`. No list is built: each step reads one cell.
- Lines 7–16: Ordinary binary search ([Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)): `⌈log₂(RC + 1)⌉` iterations at most.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| visit every cell / neighbours of one cell | – | `Θ(RC)` / `O(1)` | `O(1)` | Each cell once; at most 4 (or 8) offsets per cell. |
| transpose | – | `Θ(RC)` | `O(1)` extra in place (square); `Θ(RC)` for a new `C × R` matrix | Every cell moves (except the diagonal); about `n²/2` swaps for a square. |
| rotate 90° (square, in place) | – | `Θ(n²)` | `O(1)` | `n(n − 1)/2` swaps for the transpose plus `n · ⌊n/2⌋` for the row reversals. |
| spiral order | – | `Θ(RC)` | `O(1)` extra (output not counted) | Each cell is output once; the boundaries are four integers. Simulation needs an `R × C` visited grid. |
| set zeroes with markers / Game of Life with bit encoding | – | `Θ(RC)` | `O(1)` extra | A constant number of passes over the grid; the flags live inside it. |
| search: fully sorted (flat binary search) | `O(1)` | `O(log(RC))` | `O(1)` | Binary search over `RC` flat indices, one `divmod` per step. |
| search: rows and columns sorted (staircase) | `O(1)` | `O(R + C)` | `O(1)` | Each step removes a row or a column: at most `R + C − 1` steps. Optimal up to a constant for square matrices (section D [Advanced]). |

**Theory against practice.** Constant factors in grid code come from Python overhead and memory order. Measured on `1000 × 1000`: transposing with `zip(*m)` 0.06 s against 0.17 s for nested loops; rotating in place 0.10 s. From [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): row-by-row traversal 1.05 s against 2.55 s column by column on `3000 × 3000`. Prefer row-major loops in the inner position (`for r …: for c …:`) and C-level helpers (`zip`, `sum`, slicing) where they fit.

## Worked examples

### Neighbours of a corner, an edge and the middle

In the `3 × 4` grid `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]`, list the 4-neighbours of `(0, 0)`, `(0, 2)` and `(1, 1)` using `DIRS4 = up, down, left, right`.

**Step 1.** `(0, 0)`: up `(−1, 0)` fails `0 <= nr`; down `(1, 0)` = 5 ✓; left `(0, −1)` fails `0 <= nc`; right `(0, 1)` = 2 ✓. **Two** neighbours: 5 and 2.

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (1, 0) (0, 1)
```

**Step 2.** `(0, 2)`: up fails; down `(1, 2)` = 7; left `(0, 1)` = 2; right `(0, 3)` = 4. **Three** neighbours.

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (1, 2) (0, 1) (0, 3)
```

**Step 3.** `(1, 1)`: up 2, down 10, left 5, right 7. **Four** neighbours.

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (0, 1) (2, 1) (1, 0) (1, 2)
```

**Step 4.** **Without the lower-bound check**, "up" from `(0, 2)` reads `g[-1][2]` = 11, a cell in the bottom row that is not adjacent at all, and no error is raised.

**Takeaway:** One direction list and one two-sided bounds check handle corners, edges and inner cells alike.

### Rotating a 3 × 3 matrix step by step

Run listing 2's `rotate_clockwise` on `[[1, 2, 3], [4, 5, 6], [7, 8, 9]]`.

**Step 1.** **Start.** The value 3 is at `(0, 2)`; the rotation formula says it must end at `(2, 2)`.

```text
1 2 3
4 5 6
7 8 9
highlighted (row, column): (0, 2)
```

**Step 2.** **Transpose:** swap `(0, 1)↔(1, 0)`, `(0, 2)↔(2, 0)`, `(1, 2)↔(2, 1)`: `[[1, 4, 7], [2, 5, 8], [3, 6, 9]]`. Three swaps, `n(n − 1)/2`; the diagonal 1, 5, 9 stays. 3 is now at `(2, 0)`.

```text
1 4 7
2 5 8
3 6 9
highlighted (row, column): (2, 0)
```

**Step 3.** **Reverse each row:** `[[7, 4, 1], [8, 5, 2], [9, 6, 3]]`. 3 is at `(2, 2)`, as predicted: `(0, 2) → (2, 0) → (2, 2)`.

```text
7 4 1
8 5 2
9 6 3
highlighted (row, column): (2, 2)
```

**Step 4.** **Check another cell with the formula** `(r, c) → (c, n − 1 − r)`: 4 was at `(1, 0)` and should be at `(0, 1)`; it is. Rotating four times returns the original (listing 2's last test).

**Takeaway:** Name the cell map first; then pick the composition of simple steps that produces it.

### A 3 × 4 spiral and its boundaries

Run listing 3 on `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]` and track `top, bottom, left, right`.

**Step 1.** **Pass 1.** Start `(0, 2, 0, 3)`. Top: 1 2 3 4, `top = 1`. Right (rows 1–2, column 3): 8 12, `right = 2`. Bottom (`1 ≤ 2`, row 2, columns 2→0): 11 10 9, `bottom = 1`. Left (`0 ≤ 2`, column 0, rows 1→1): 5, `left = 1`.

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (0, 0) (0, 1) (0, 2) (0, 3) (1, 3) (2, 3) (2, 2) (2, 1) (2, 0) (1, 0)
```

**Step 2.** **Pass 2.** Boundaries `(1, 1, 1, 2)`: one row, columns 1–2. Top: 6 7, `top = 2`. Right: rows 2–1, none; `right = 1`.

```text
1 2 3 4
5 6 7 8
9 10 11 12
highlighted (row, column): (1, 1) (1, 2)
```

**Step 3.** **The checks.** Bottom: `top = 2 > bottom = 1`, skipped (without the check it would output row 1 again from column 1 to 1: a second 6). Left: `left = 1 ≤ right = 1`, so it runs, but its range is rows `bottom = 1` down to `top = 2`, empty. Then the loop condition `top ≤ bottom` fails.

**Step 4.** Output `[1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]`: 12 values, each once. The rectangle shrank by one side each time, exactly as the invariant says.

**Takeaway:** Keep the unvisited rectangle explicit; test spirals on non-square shapes, where the last ring is a single row or column.

### Staircase search, found and not found

In `[[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]]` (rows and columns sorted), search for 9 and for 15 from the top-right corner.

**Step 1.** **Target 9.** `(0, 3) = 11 > 9`: column 3 below 11 is all ≥ 11, discard it, go left. `(0, 2) = 7 < 9`: row 0 left of 7 is all ≤ 7, discard it, go down. `(1, 2) = 8 < 9`: down. `(2, 2) = 9`: **found** in 4 steps.

```text
1 4 7 11
2 5 8 12
3 6 9 16
10 13 14 17
highlighted (row, column): (0, 3) (0, 2) (1, 2) (2, 2)
```

**Step 2.** **Target 15.** `11 < 15` down; `12 < 15` down; `16 > 15` left; `(2, 2) = 9 < 15` down; `(3, 2) = 14 < 15` down: row 4 does not exist, so **not found**, after 5 steps.

```text
1 4 7 11
2 5 8 12
3 6 9 16
10 13 14 17
highlighted (row, column): (0, 3) (1, 3) (2, 3) (2, 2) (3, 2)
```

**Step 3.** **Why nothing was missed (invariant):** if the target is in the matrix, it is in rows `r..R − 1` and columns `0..c`. Each move removes a row or column that cannot contain it, so when the region becomes empty the target is absent. At most `R + C − 1 = 7` steps here.

**Step 4.** **Why not start top-left?** At `(0, 0) = 1 < 15`, both the right neighbour and the one below are larger; nothing tells you which line to discard. The top-right corner is the largest of its row and the smallest of its column, which is what makes each comparison decisive.

**Takeaway:** Start where one comparison eliminates a whole line; the region of possible answers then shrinks by a row or column per step.

## Mistakes and edge cases

### Swapping R and C

`R = len(g[0])` or looping `for c in range(len(g))` works on every square test and fails on the first rectangle. Name them once (`R, C = len(g), len(g[0])`) and always include a non-square test such as `2 × 3`.

### A one-sided bounds check

`if nr < R and nc < C` lets `−1` through, and Python reads the last row or column instead of failing. Use `0 <= nr < R and 0 <= nc < C`.

### Shallow copies of a grid

`new = g[:]` (or `g.copy()`, `list(g)`) copies the list of row references, not the rows. Writing `new[0][0] = 9` changes `g` too. Use `[row[:] for row in g]`. The same family of bug as `[[0] * C] * R` ([Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md)).

### "Reverse the rows, then transpose" is the same rotation

The steps do not commute. Transpose then reverse each row is clockwise, `(r, c) → (c, n − 1 − r)`; reverse each row then transpose is counterclockwise, `(r, c) → (n − 1 − c, r)`. On `[[1, 2], [3, 4]]` the first gives `[[3, 1], [4, 2]]` and the second `[[2, 4], [1, 3]]`. Check one corner against the formula.

### Empty, single-row, single-column and 1 × 1 grids

- `[]` and `[[]]`: `len(g[0])` fails on the first; loops over the second do nothing. Guard with `if not g or not g[0]`.
- Single row or column: spirals repeat cells without the two checks; the staircase still works; rotation needs a square.
- In-place transpose of a non-square matrix is impossible as a list of lists; return a new one.
- Set zeroes when the zero is in row 0 or column 0: the two booleans must be computed before any marker is written.

### Mixing (x, y) with g[r][c]

When a problem says "point `(x, y)`" or "move east", state your convention aloud: "I'll use row `r` = `y` and column `c` = `x`, so east is `(0, +1)` in `(dr, dc)`". Most grid bugs in interviews are a transposed index, and saying the convention once prevents them and shows care.

## Summary

- **Convention:** `g[r][c]`, `R` = `len(g)` rows (down), `C` = `len(g[0])` columns (right). Point `(x, y)` is `g[y][x]`. Copy with `[row[:] for row in g]`; `g[:]` shares the rows.
- **Neighbours:** loop over a direction list with `0 <= nr < R and 0 <= nc < C`. A missing lower bound reads row `−1` = the last row, silently. A grid is a graph with `≤ 4` edges per cell.
- **Diagonals:** `r − c` constant (↘), `r + c` constant (↙); `R + C − 1` of each.
- **Rotate clockwise:** `(r, c) → (c, n − 1 − r)` = transpose (loop `c > r`) then reverse each row. Counterclockwise: transpose then reverse the row order. Or rotate four-cell cycles ring by ring.
- **Spiral:** four boundaries; unvisited = `top..bottom × left..right`; check `top <= bottom` and `left <= right` before the bottom and left sides (else `[[1, 2, 3]]` gives `[1, 2, 3, 2, 1]`).
- **In place:** markers in row 0 / column 0, cleared last; or old state in bit 0, new in bit 1, then shift.
- **Sorted matrices:** fully sorted → flat binary search with `divmod`, `O(log(RC))`. Rows and columns sorted → staircase from the top-right, `O(R + C)`, optimal for squares [Advanced].

### Templates

#### Neighbours with bounds

```python
DIRS4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]

def neighbors(g, r, c):
    R, C = len(g), len(g[0])
    for dr, dc in DIRS4:
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C:
            yield nr, nc
```

#### Rotate clockwise in place

```python
def rotate(m):
    n = len(m)
    for r in range(n):
        for c in range(r + 1, n):
            m[r][c], m[c][r] = m[c][r], m[r][c]
    for row in m:
        row.reverse()
```

#### Spiral order

```python
def spiral(m):
    top, bottom, left, right = 0, len(m) - 1, 0, len(m[0]) - 1
    out = []
    while top <= bottom and left <= right:
        out += [m[top][c] for c in range(left, right + 1)]
        top += 1
        out += [m[r][right] for r in range(top, bottom + 1)]
        right -= 1
        if top <= bottom:
            out += [m[bottom][c] for c in range(right, left - 1, -1)]
            bottom -= 1
        if left <= right:
            out += [m[r][left] for r in range(bottom, top - 1, -1)]
            left += 1
    return out
```

#### Staircase search

```python
def staircase(m, target):
    r, c = 0, len(m[0]) - 1
    while r < len(m) and c >= 0:
        if m[r][c] == target:
            return True
        if m[r][c] > target:
            c -= 1
        else:
            r += 1
    return False
```

## Practice problems

### Matrix diagonal sum

- Level: beginner
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/matrices/#pr-matrices-diagonal-sum

Given a square matrix `mat`, return the sum of its main diagonal and its secondary diagonal. A cell on both (the centre of an odd-sized matrix) is counted once.

#### Examples

```text
mat = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
=> 25

mat = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]
=> 8
```

- `1 + 5 + 9 + 3 + 7`; the centre 5 once.

#### Constraints

- `1 ≤ n ≤ 100`

#### Hints

1. Main diagonal: `r = c`. Secondary: `r + c = n − 1`.
2. You do not need to look at every cell: row `i` has exactly one cell on each diagonal.
3. When are the two cells of row `i` the same cell?

#### Brute force

Scan every cell and test both diagonal conditions.

```python
def diagonal_sum(mat):
    n = len(mat)
    total = 0
    for r in range(n):
        for c in range(n):
            if r == c or r + c == n - 1:
                total += mat[r][c]
    return total
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Two cells per row; subtract the centre once if `n` is odd.

```python
def diagonal_sum(mat):
    n = len(mat)
    total = 0
    for i in range(n):
        total += mat[i][i] + mat[i][n - 1 - i]
    if n % 2 == 1:
        total -= mat[n // 2][n // 2]   # added twice above
    return total
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Row `i` meets the main diagonal at `(i, i)` and the secondary one at `(i, n − 1 − i)`. These are the same cell iff `i = n − 1 − i`, i.e. `i = (n − 1)/2`, which exists only for odd `n`: the centre. Every diagonal cell is therefore added once, except the centre, added twice and corrected. The brute force tests the definition on every cell.

### Toeplitz matrix

- Level: easy
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/matrices/#pr-matrices-toeplitz

A matrix is **Toeplitz** if every top-left-to-bottom-right diagonal holds a single value. Return whether `m` is Toeplitz, using `O(1)` extra space.

#### Examples

```text
m = [[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]]
=> True

m = [[1, 2], [2, 2]]
=> False
```

- The diagonal `1, 2` has two values.

#### Constraints

- `1 ≤ R, C ≤ 20`

#### Hints

1. Cells on one diagonal share `r − c`.
2. Grouping by `r − c` in a dict works, but needs `O(R + C)` space.
3. A diagonal is constant iff each of its cells equals the one up-left of it.

#### Brute force

Group the values by `r − c` and check each group has one distinct value.

```python
def is_toeplitz(m):
    groups = {}
    for r, row in enumerate(m):
        for c, x in enumerate(row):
            groups.setdefault(r - c, set()).add(x)
    return all(len(s) == 1 for s in groups.values())
```

Time: `O(RC)`. Space: `O(RC)` in the worst case.

#### Optimized solution

Compare every cell with its up-left neighbour.

```python
def is_toeplitz(m):
    for r in range(1, len(m)):
        for c in range(1, len(m[0])):
            if m[r][c] != m[r - 1][c - 1]:
                return False
    return True
```

Time: `O(RC)`. Space: `O(1)`.

#### Why it works

A diagonal is a chain of cells `(r, c), (r + 1, c + 1), …`, each the down-right neighbour of the previous one. All values in a chain are equal iff each consecutive pair is equal (equality is transitive). The loop checks exactly the consecutive pairs: every cell with `r ≥ 1` and `c ≥ 1` against its predecessor on the same diagonal. Cells in row 0 or column 0 start a diagonal and have no predecessor.

### Spiral matrix

- Level: medium
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/matrices/#pr-matrices-spiral-matrix

Return all values of an `R × C` matrix in spiral order: clockwise from the top-left, ring by ring.

#### Examples

```text
m = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
=> [1, 2, 3, 6, 9, 8, 7, 4, 5]

m = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]
=> [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]
```

#### Constraints

- `1 ≤ R, C ≤ 10`

#### Hints

1. Simulate: walk right, turn when you hit the edge or a visited cell.
2. To avoid a visited grid, keep four boundaries of the unvisited rectangle.
3. After the top and right sides, the bottom row and left column may no longer exist. Check before reading them.

#### Brute force

Simulation with a visited grid; turn right when blocked.

```python
def spiral_order(m):
    R, C = len(m), len(m[0])
    seen = [[False] * C for _ in range(R)]
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]      # right, down, left, up
    r = c = d = 0
    out = []
    for _ in range(R * C):
        out.append(m[r][c])
        seen[r][c] = True
        nr, nc = r + dirs[d][0], c + dirs[d][1]
        if not (0 <= nr < R and 0 <= nc < C) or seen[nr][nc]:
            d = (d + 1) % 4                        # blocked: turn right
            nr, nc = r + dirs[d][0], c + dirs[d][1]
        r, c = nr, nc
    return out
```

Time: `O(RC)`. Space: `O(RC)` for `seen`.

#### Optimized solution

Four shrinking boundaries with the two emptiness checks.

```python
def spiral_order(m):
    top, bottom, left, right = 0, len(m) - 1, 0, len(m[0]) - 1
    out = []
    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            out.append(m[top][c])
        top += 1
        for r in range(top, bottom + 1):
            out.append(m[r][right])
        right -= 1
        if top <= bottom:
            for c in range(right, left - 1, -1):
                out.append(m[bottom][c])
            bottom -= 1
        if left <= right:
            for r in range(bottom, top - 1, -1):
                out.append(m[r][left])
            left += 1
    return out
```

Time: `O(RC)`. Space: `O(1)` extra.

#### Why it works

**Optimized:** the invariant of section D (unvisited = the rectangle `top..bottom × left..right`) holds after each side, each side outputs one full edge of the rectangle, and the checks skip a side whose row or column was already taken. So each cell is output once, in spiral order.

**Simulation:** turning right when blocked always finds a free cell while unvisited cells remain, because the visited cells form a spiral prefix, and the free cell after a turn is the start of the next side. The loop runs exactly `RC` times; after the last cell it may compute an out-of-range `(nr, nc)` but never reads it.

### Rotate an image in place

- Level: medium
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/matrices/#pr-matrices-rotate-image

Rotate an `n × n` matrix 90° clockwise **in place** (do not allocate another matrix).

#### Examples

```text
m = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
=> [[7, 4, 1], [8, 5, 2], [9, 6, 3]]

m = [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]
=> [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]
```

#### Constraints

- `1 ≤ n ≤ 20`

#### Hints

1. Write down where `(r, c)` goes: `(c, n − 1 − r)`.
2. Which two simple in-place operations compose to that map?
3. Transpose (swap across the main diagonal), then reverse each row. Or rotate each four-cell cycle directly.

#### Brute force

Build the rotated matrix in a new grid, then copy it back.

```python
def rotate(m):
    n = len(m)
    out = [[0] * n for _ in range(n)]
    for r in range(n):
        for c in range(n):
            out[c][n - 1 - r] = m[r][c]
    for r in range(n):
        m[r][:] = out[r]                 # write back into the same row lists
```

Time: `O(n²)`. Space: `O(n²)`.

#### Optimized solution

Rotate each four-cell cycle with one temporary (the alternative to transpose + reverse).

```python
def rotate(m):
    n = len(m)
    for r in range(n // 2):                  # ring r
        for c in range(r, n - 1 - r):        # each cycle of the ring once
            tmp = m[r][c]
            m[r][c] = m[n - 1 - c][r]                    # left  -> top
            m[n - 1 - c][r] = m[n - 1 - r][n - 1 - c]    # bottom -> left
            m[n - 1 - r][n - 1 - c] = m[c][n - 1 - r]    # right -> bottom
            m[c][n - 1 - r] = tmp                        # top   -> right
```

Time: `O(n²)`. Space: `O(1)`.

#### Why it works

**The cycle.** Applying `(r, c) → (c, n − 1 − r)` repeatedly gives `(r, c) → (c, n − 1 − r) → (n − 1 − r, n − 1 − c) → (n − 1 − c, r) → (r, c)`: four positions. Each assignment moves a value one step along this cycle (the value at `(n − 1 − c, r)` goes to `(r, c)`, and so on), with `tmp` holding the first value until its destination is free.

**Each cycle once.** Ring `r` is the border of the square from `(r, r)` to `(n − 1 − r, n − 1 − r)`. Its top side, columns `r … n − 2 − r` (all but the last cell), contains exactly one position of each of the ring's cycles: the other three positions lie on the right, bottom and left sides. For odd `n`, the centre is its own cycle and is never touched, which is correct. Transpose + reverse (listing 2) is the other valid answer, proved in section D.

**Brute force:** `m[r][:] = out[r]` writes into the existing row lists. `m[:] = out` would also be accepted by most judges, but rebinding `m = out` inside the function would change nothing for the caller.

### Game of Life, in place

- Level: hard
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/matrices/#pr-matrices-game-of-life

Each cell of `board` is live (1) or dead (0) and has up to 8 neighbours. All cells update **simultaneously**:

- a live cell with 2 or 3 live neighbours stays live; otherwise it dies;
- a dead cell with exactly 3 live neighbours becomes live.

Update `board` to the next state in place, with `O(1)` extra space.

#### Examples

```text
board = [[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]]
=> [[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]]

board = [[1, 1], [1, 0]]
=> [[1, 1], [1, 1]]
```

#### Constraints

- `1 ≤ R, C ≤ 25`
- cells are 0 or 1

#### Hints

1. Updating cells one at a time is wrong: later cells would count neighbours that already changed.
2. A copy of the board fixes that, at `O(RC)` extra space.
3. A cell holds 0 or 1, but an int has more bits. Keep the old state in bit 0 and write the new state into bit 1.

#### Brute force

Count neighbours on a copy of the old board.

```python
def game_of_life(board):
    R, C = len(board), len(board[0])
    old = [row[:] for row in board]
    for r in range(R):
        for c in range(C):
            live = 0
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    nr, nc = r + dr, c + dc
                    if (dr or dc) and 0 <= nr < R and 0 <= nc < C:
                        live += old[nr][nc]
            if old[r][c] == 1:
                board[r][c] = 1 if live in (2, 3) else 0
            else:
                board[r][c] = 1 if live == 3 else 0
```

Time: `O(RC)`. Space: `O(RC)`.

#### Optimized solution

Bit 0 = old state, bit 1 = new state; shift at the end.

```python
def game_of_life(board):
    R, C = len(board), len(board[0])
    for r in range(R):
        for c in range(C):
            live = 0
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    nr, nc = r + dr, c + dc
                    if (dr or dc) and 0 <= nr < R and 0 <= nc < C:
                        live += board[nr][nc] & 1      # old state only
            alive = board[r][c] & 1
            if (alive and live in (2, 3)) or (not alive and live == 3):
                board[r][c] |= 2                       # alive next round
    for r in range(R):
        for c in range(C):
            board[r][c] >>= 1                          # new state -> bit 0
```

Time: `O(RC)`. Space: `O(1)`.

#### Why it works

**Every read sees the old state.** During the first pass, a cell's value is either its original 0/1 (not yet processed) or that plus 2 (processed, alive next). In both cases `& 1` is the original state, because the pass only ever sets bit 1. So each cell's neighbour count is computed on the old board, as the simultaneous rule requires, and bit 1 records exactly the rule's outcome.

**Decoding.** After the pass, bit 1 of every cell is its new state and bit 0 its old one; `>>= 1` drops the old state, leaving 0 or 1. The brute force does the same with an explicit copy. Each pass is `O(RC)` with 8 neighbours per cell; the extra space is a few integers.

### Set matrix zeroes in O(1) space

- Level: interview
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/matrices/#pr-matrices-set-matrix-zeroes

If a cell of `m` is 0, set its entire row and column to 0. Do it in place with `O(1)` extra space, and explain why the order of the passes matters.

#### Examples

```text
m = [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
=> [[1, 0, 1], [0, 0, 0], [1, 0, 1]]

m = [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]
=> [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]
```

#### Constraints

- `1 ≤ R, C ≤ 200`

#### Hints

1. Zeroing as soon as you see a 0 is wrong: the new zeros would spread further than they should.
2. Two sets (rows to clear, columns to clear) work in `O(R + C)` space.
3. Store those sets inside the matrix: row 0 for columns, column 0 for rows. Two booleans say whether row 0 and column 0 themselves need clearing. Clear them last.

#### Brute force

Record zero rows and columns in two sets, then clear.

```python
def set_zeroes(m):
    R, C = len(m), len(m[0])
    rows, cols = set(), set()
    for r in range(R):
        for c in range(C):
            if m[r][c] == 0:
                rows.add(r)
                cols.add(c)
    for r in range(R):
        for c in range(C):
            if r in rows or c in cols:
                m[r][c] = 0
```

Time: `O(RC)`. Space: `O(R + C)`.

#### Optimized solution

The first row and column hold the flags; two booleans for themselves; clear them last.

```python
def set_zeroes(m):
    R, C = len(m), len(m[0])
    first_row = any(m[0][c] == 0 for c in range(C))
    first_col = any(m[r][0] == 0 for r in range(R))
    for r in range(1, R):
        for c in range(1, C):
            if m[r][c] == 0:
                m[r][0] = 0
                m[0][c] = 0
    for r in range(1, R):
        for c in range(1, C):
            if m[r][0] == 0 or m[0][c] == 0:
                m[r][c] = 0
    if first_row:
        for c in range(C):
            m[0][c] = 0
    if first_col:
        for r in range(R):
            m[r][0] = 0
```

Time: `O(RC)`. Space: `O(1)`.

#### Why it works

**The flags are exact.** After phase 1, for `r ≥ 1`, `m[r][0] == 0` iff row `r` contained a zero: either an inner zero set it, or `m[r][0]` was already 0, which is itself a zero in row `r`. Likewise `m[0][c] == 0` iff column `c` (`c ≥ 1`) contained a zero. Phase 1 writes only into row 0 and column 0 and reads only inner cells, which it never changes, so it sees the original inner values.

**The order.** Phase 2 writes only inner cells and reads only flags, which it never changes, so every inner cell is cleared iff its row or column had a zero. Row 0 and column 0 are cleared last from the booleans, computed before anything was written. If row 0 were cleared first (say because `first_row` is true), every `m[0][c]` would read 0 and phase 2 would wipe every column: the order is what makes the in-place version correct.

> **Zeroing immediately**
>
> Clearing a row and column as soon as a 0 is found, in one scan of `[[1, 0, 1], [1, 1, 1], [1, 1, 1]]`, turns `m[1][1]` into 0 when column 1 is cleared; the scan then finds it and clears row 1 and column 1 again, and so on: the whole matrix becomes 0, while the correct answer clears only row 0 and column 1.

Next chapter: [Binary Search on the Answer](https://sanoy24.github.io/dsa-academy-site/binary-search-on-answer/index.md)
