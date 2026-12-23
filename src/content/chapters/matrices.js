// Chapter 41 · Grids and Matrices. Data only (schema v1).
// Chapter 12 (arrays) already taught row-major layout, the [[0] * C] * R aliasing bug and the
// row-versus-column locality measurement; this chapter does not repeat them. It covers the (r, c)
// convention and copying, neighbours with direction lists and one bounds check (grids as implicit
// graphs), diagonals as r − c and r + c, transpose and rotation with coordinate proofs, spiral order
// with a boundary invariant, in-place marker and bit-encoding tricks, searching sorted matrices (flat
// binary search, the staircase with its elimination proof) and the Ω(n) lower bound [Advanced].

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const M3 = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
const M34 = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]];
const SORTED = [[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]];

export default {
  schemaVersion: 1,
  id: 'matrices',

  // A — objectives
  objectives: [
    'Work with a grid as a list of rows, `g[r][c]` with $R$ rows and $C$ columns, copy it correctly, and keep the (row, column) convention straight when a problem speaks of $(x, y)$.',
    'Visit the 4 or 8 neighbours of a cell with a **direction list** and one bounds check, and avoid Python\'s silent negative-index wrap-around.',
    'Identify diagonals by $r − c$ and anti-diagonals by $r + c$.',
    '**Transpose** and **rotate** a square matrix in place, and prove each transformation from where it sends a cell $(r, c)$.',
    'Produce **spiral order** with four shrinking boundaries, and prove that no cell is visited twice, including single rows and columns.',
    'Use the matrix itself as scratch space (**marker rows**, **two states in one cell**) to reach $O(1)$ extra space, and search sorted matrices: flat binary search in $O(log(RC))$ and the **staircase** in $O(R + C)$, with its elimination proof and lower bound. [Advanced: the lower bound]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    arrays: 'You need lists of lists, row-major order ($r × C + c$ and `divmod(i, C)`), the `[[0] * C] * R` aliasing bug and its fix `[[0] * C for _ in range(R)]`, and in-place reversal of a list.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A spreadsheet, a chessboard, the pixels of a photo, the map in a video game, the seats in a cinema: all are **grids**, values arranged in rows and columns. Two numbers name every cell (which row, which column), and most grid questions are about **moving** between cells: to a neighbour, along a diagonal, round the edge, or to where the cell lands when the picture is turned.' },
    { t: 'p', text: 'The data structure is simple, a list of lists, and so the difficulty is almost entirely in the **index arithmetic**. A rotation that turns the picture the wrong way, a spiral that prints one cell twice, a neighbour check that quietly reads the last row instead of failing: these are the bugs grid questions are designed to expose. The cure in this chapter is the same each time: write down where a cell $(r, c)$ goes, and prove the code does exactly that.' },
    { t: 'predict', prompt: 'A $3 × 3$ matrix is rotated 90° clockwise. The value in the top-right corner, cell $(0, 2)$, moves to which corner? Answer as a cell `(row, col)`.', accept: ['(2, 2)', '(2,2)', '2,2', '2, 2', 'bottom-right', 'bottom right'], placeholder: '(row, col)', explain: '**(2, 2)**, the bottom-right corner. Turning clockwise, the top edge becomes the right edge, read from top to bottom, so the right end of the top row goes to the bottom of the right column. In general $(r, c) → (c, n − 1 − r)$: $(0, 2) → (2, 2)$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'representation', title: 'Rows, columns and copies', label: 'essential',
      blocks: [
        { t: 'p', text: 'In Python a grid is a list of row lists: `g[r]` is row $r$ and `g[r][c]` is the cell in row $r$, column $c$. Rows are counted **downwards** from 0 and columns **rightwards** from 0. The dimensions are $R$ = `len(g)` (rows) and $C$ = `len(g[0])` (columns). [Arrays](#arrays) covered how this is laid out in memory and why row-by-row loops are faster than column-by-column ones (1.05 s against 2.55 s for $3000 × 3000$).' },
        { t: 'figure', diagram: G(M34, [[1, 2]]), caption: 'A $3 × 4$ grid ($R = 3$ rows, $C = 4$ columns). The highlighted cell is `g[1][2] = 7`: row 1, column 2.' },
        { t: 'list', items: [
          '**$(r, c)$ versus $(x, y)$.** Geometry puts $x$ first and horizontal, so the point $(x, y)$ is the cell `g[y][x]`. Problems mix both conventions; translate once at the boundary of your code and use `r, c` everywhere inside.',
          '**Copies.** `g.copy()` and `g[:]` copy only the outer list: the rows are shared, so writing into the copy changes the original. Copy every row: `[row[:] for row in g]` (or `copy.deepcopy(g)`, slower but general).',
          '**Shapes.** `len(g[0])` fails on an empty grid `[]`; and a grid `[[]]` has one row and no columns. Check `if not g or not g[0]` when either can happen. Problems normally guarantee rectangular grids (every row the same length); do not assume a square one unless told.',
        ] },
        { t: 'p', text: 'A **matrix** is the same structure seen as a mathematical object: square ($n × n$) matrices can be transposed and rotated in place, and the main diagonal is the set of cells with $r = c$. For heavy numeric work, NumPy stores a matrix as one contiguous block and runs whole-matrix operations in C; interview problems expect plain lists.' },
      ],
    },
    {
      id: 'neighbours', title: 'Neighbours and bounds', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **4-neighbours** of $(r, c)$ are up, down, left and right; the **8-neighbours** add the four diagonal cells. Instead of writing four (or eight) almost identical `if` blocks, list the offsets once and loop over them with a single bounds check (listing 1):' },
        { t: 'code', lang: 'python', code: `DIRS4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]       # up, down, left, right
for dr, dc in DIRS4:
    nr, nc = r + dr, c + dc
    if 0 <= nr < R and 0 <= nc < C:
        ...                                       # (nr, nc) is a real neighbour` },
        { t: 'callout', tone: 'counterexample', title: 'Negative indices do not fail, they wrap', blocks: [
          { t: 'p', text: 'Forgetting the lower bound does not raise an error in Python. The "up" neighbour of $(0, 2)$ is $(−1, 2)$, and `g[-1][2]` is the cell in the **last** row. A flood fill that omits `0 <= nr` silently leaks from the top edge into the bottom row. Only the upper bound raises (`IndexError`), so the bug shows on one side of the grid and not the other. Always check both bounds.' },
        ] },
        { t: 'p', text: 'A corner has 2 four-neighbours (3 eight-neighbours), an edge cell 3 (5), an inner cell 4 (8). An alternative to bounds checks is a **sentinel border**: pad the grid with one ring of a value that never matches (like the sentinels of [Linked Lists](#linked-lists)). It costs $O(R + C)$ extra space and removes the check from the inner loop.' },
        { t: 'p', text: '**A grid is a graph.** Each cell is a vertex and each neighbour pair an edge, at most 4 per cell, so a grid of $RC$ cells has fewer than $2RC$ edges and a full traversal is $O(RC)$. Counting islands, flood fill and shortest paths in a maze are graph searches on this implicit graph: [Breadth-First Search](#bfs) and [Depth-First Search](#dfs) treat them in full. This chapter is about the grid itself: indices, transformations and in-place tricks.' },
      ],
    },
    {
      id: 'diagonals', title: 'Diagonals: r − c and r + c', label: 'essential',
      blocks: [
        { t: 'p', text: 'Moving one step down and right changes $(r, c)$ to $(r + 1, c + 1)$, which keeps $r − c$ the same. So **all cells on one top-left-to-bottom-right diagonal share the value $r − c$**, and different diagonals have different values. Moving down and left, $(r + 1, c − 1)$, keeps $r + c$: **anti-diagonals** share $r + c$.' },
        { t: 'table', head: ['line', 'invariant', 'values', 'how many'], rows: [
          ['diagonal (↘)', '$r − c$', '$−(C − 1) … R − 1$', '$R + C − 1$'],
          ['anti-diagonal (↙)', '$r + c$', '$0 … R + C − 2$', '$R + C − 1$'],
          ['main diagonal (square)', '$r = c$', '$r − c = 0$', '1'],
          ['secondary diagonal (square)', '$r + c = n − 1$', '—', '1'],
        ] },
        { t: 'p', text: 'Uses: a **Toeplitz** matrix has every diagonal constant (practice problem 2); a zigzag traversal walks the anti-diagonals in order (coding exercise 3); and in the $n$-queens puzzle ([Backtracking](#backtracking)) two queens attack along a diagonal exactly when they share $r − c$ or $r + c$, so two sets of those values replace any scan of the board.' },
      ],
    },
    {
      id: 'transform', title: 'Transpose and rotation', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every whole-grid transformation is best described by **where it sends a cell**. For an $n × n$ matrix (indices $0 … n − 1$):' },
        { t: 'table', head: ['transformation', '$(r, c)$ goes to', 'code (in place)'], rows: [
          ['transpose (mirror in the main diagonal)', '$(c, r)$', 'swap `m[r][c]` with `m[c][r]` for $c > r$'],
          ['flip left–right (reverse each row)', '$(r, n − 1 − c)$', '`for row in m: row.reverse()`'],
          ['flip top–bottom (reverse the row order)', '$(n − 1 − r, c)$', '`m.reverse()`'],
          ['rotate 90° clockwise', '$(c, n − 1 − r)$', 'transpose, then reverse each row'],
          ['rotate 90° counterclockwise', '$(n − 1 − c, r)$', 'transpose, then reverse the row order'],
          ['rotate 180°', '$(n − 1 − r, n − 1 − c)$', 'reverse the row order and each row'],
        ] },
        { t: 'callout', tone: 'proof', title: 'Why "transpose, then reverse each row" rotates clockwise', blocks: [
          { t: 'p', text: '**What clockwise rotation does.** Row $r$ of the original becomes column $n − 1 − r$ of the result (the top row becomes the rightmost column), read in the same order from top to bottom (its $c$-th item ends up in row $c$). So $(r, c) → (c, n − 1 − r)$.' },
          { t: 'p', text: '**What the code does.** The transpose sends $(r, c)$ to $(c, r)$. Reversing each row then sends a cell $(a, b)$ to $(a, n − 1 − b)$; applied to $(c, r)$ it gives $(c, n − 1 − r)$. The composition is exactly the rotation. Both steps are permutations of the cells done by swaps, so no value is lost or duplicated. ∎' },
          { t: 'p', text: '**Order matters.** Reversing each row first and then transposing gives $(r, c) → (r, n − 1 − c) → (n − 1 − c, r)$: the **counterclockwise** rotation. The two steps do not commute.' },
        ] },
        { t: 'p', text: '**The in-place transpose loops over half the matrix.** Swapping `m[r][c]` with `m[c][r]` for **every** pair would swap each pair twice and undo itself; looping over $c > r$ (strictly above the diagonal) swaps each pair once. A non-square $R × C$ matrix cannot be transposed in place as a list of lists (the result is $C × R$, a different shape), so build a new one: `[list(col) for col in zip(*m)]`. `zip(*m)` passes the rows as separate arguments, and `zip` yields their first items together, then their second items, …: exactly the columns.' },
        { t: 'p', text: '**Theory against practice.** Both transposes are $Θ(RC)$, but for a $1000 × 1000$ matrix `zip(*m)` took 0.06 s and a nested comprehension 0.17 s: `zip` does its loop in C. The in-place rotation (transpose with tuple swaps, then `reverse`) took 0.10 s and needs no second matrix.' },
        { t: 'p', text: '**Another in-place rotation.** Each cell lies on a cycle of four positions, $(r, c) → (c, n − 1 − r) → (n − 1 − r, n − 1 − c) → (n − 1 − c, r) → (r, c)$; rotating the four values along it with one temporary handles them in one move. Looping over $r < n/2$ and $r ≤ c < n − 1 − r$ visits each cycle once (practice problem 4 shows both versions).' },
      ],
    },
    {
      id: 'spiral', title: 'Spiral order and boundaries', label: 'essential',
      blocks: [
        { t: 'p', text: 'Reading a matrix in spiral order (right along the top, down the right side, left along the bottom, up the left side, then the same one ring further in) is done with four boundaries `top`, `bottom`, `left`, `right` that close in after each side (listing 3). The whole proof is one invariant:' },
        { t: 'formula', text: 'unvisited cells = rows top..bottom × columns left..right', caption: 'Before each side is read, the cells not yet output form exactly this rectangle, and the output so far is the spiral order of everything outside it.' },
        { t: 'callout', tone: 'proof', title: 'Why each cell is output exactly once', blocks: [
          { t: 'p', text: 'Initially the rectangle is the whole matrix. **Top side:** output row `top` from `left` to `right`, then `top += 1`; the rectangle loses exactly that row. **Right side:** output column `right` for rows `top … bottom` (possibly none), then `right -= 1`. **Bottom side:** only if `top <= bottom`: output row `bottom` from `right` to `left`, then `bottom -= 1`. **Left side:** only if `left <= right`: column `left` from `bottom` to `top`, then `left += 1`. Each side outputs a full edge of the current rectangle and removes it, so the invariant holds after each side. The loop runs while the rectangle is non-empty, and every pass removes at least one row, so it ends with every cell output once. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Without the two checks, cells repeat', blocks: [
          { t: 'p', text: 'On the single row `[[1, 2, 3]]`, the top side outputs 1, 2, 3 and sets `top = 1 > bottom = 0`: the rectangle is empty. Without the check, the bottom side reads row 0 again from right to left: the output is `[1, 2, 3, 2, 1]`. On the $3 × 4$ matrix `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]` the unchecked version outputs `…, 5, 6, 7, 6`: in the second ring the middle row is both the top and the bottom side. A single column `[[1], [2], [3]]` gives `[1, 2, 3, 2]`. Test spirals on $1 × n$, $n × 1$ and $3 × 4$, not only on squares.' },
        ] },
        { t: 'p', text: 'An alternative is **simulation**: walk in the current direction and turn right when the next cell is outside the grid or already visited. It is easy to get right but needs an $R × C$ `visited` grid (practice problem 3 uses it as the brute force). The same layer-by-layer idea generates a spiral (fill $1 … n²$) and rotates rings.' },
      ],
    },
    {
      id: 'in-place', title: 'Using the matrix as its own scratch space', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many grid updates must read the **old** values while writing new ones. The easy fix is a copy ($O(RC)$ extra space). Two tricks avoid it:' },
        { t: 'list', items: [
          '**Markers in the first row and column** (practice problem 6, set matrix zeroes). To remember "row $r$ must be cleared" and "column $c$ must be cleared", use `m[r][0]` and `m[0][c]` as flags, plus two booleans for the first row and column themselves. Order matters: read the flags before you overwrite the cells that hold them, so the first row and column are cleared **last**.',
          '**Two states in one cell** (practice problem 5, Game of Life). Cells hold 0 or 1. Store the new state in bit 1 (`cell |= 2` means "alive next"), keep reading the old state as `cell & 1`, and when every cell is done shift all cells right by one. Reads always see the old state because writes only touch bit 1.',
        ] },
        { t: 'p', text: 'Both are a form of the reader/writer discipline of [Two Pointers](#two-pointers): know exactly which part of the storage still holds input and which already holds output, and never let a write destroy input that a later read needs. The cost is clarity: comment the encoding, and decode every cell before returning.' },
      ],
    },
    {
      id: 'search', title: 'Searching sorted matrices', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two different "sorted matrix" promises call for two different searches:' },
        { t: 'list', items: [
          '**Fully sorted** (each row sorted, and each row starts after the previous one ends): reading row by row gives one sorted list of $RC$ items. Binary search over the flat index $i ∈ [0, RC)$ and read the cell `divmod(i, C)` ([Arrays](#arrays) row-major indexing, [Binary Search](#binary-search)): $O(log(RC))$ (listing 6).',
          '**Rows sorted and columns sorted** (but a row may start below the end of the previous one): there is no single sorted order. Start at the **top-right** corner. If the value is too big, nothing below it in its column can be the target, so move left; if too small, nothing left of it in its row can be, so move down. $O(R + C)$ (the mastery challenge).',
        ] },
        { t: 'figure', diagram: G(SORTED, [[0, 3], [0, 2], [1, 2], [2, 2]]), caption: 'Rows and columns sorted. Searching for 9 from the top-right: 11 > 9 (left), 7 < 9 (down), 8 < 9 (down), 9 found. Each step discards a whole row or a whole column.' },
        { t: 'p', text: 'The staircase is the elimination argument of [Two Pointers](#two-pointers) (the pair-sum matrix) in its original setting: the top-right cell is the largest in its row and the smallest in its column, so one comparison always rules out a full line. Starting at the top-**left** would not work: there both neighbours are larger, and a "too small" comparison does not tell you which way to go.' },
      ],
    },
    {
      id: 'lower-bound', title: 'Why O(R + C) is the best possible', label: 'advanced',
      blocks: [
        { t: 'p', text: 'For an $n × n$ matrix with sorted rows and columns, no algorithm can do better than $Ω(n)$ comparisons in the worst case. Fill cell $(r, c)$ with $r + c$, except on the anti-diagonal $r + c = n − 1$, and search for $n − 1$. Each anti-diagonal cell is bounded by its neighbours $n − 2$ (left, above) and $n$ (right, below), so it can be set to $n − 1.5$, $n − 1$ or $n − 0.5$ **independently of the others** without breaking sortedness. An algorithm that has not looked at some anti-diagonal cell cannot know whether that cell is the target. So it must inspect all $n$ of them, and the staircase\'s $2n − 1$ steps are optimal up to a constant factor. Binary search on each row, $O(n log n)$, is worse; for very thin matrices ($R ≪ C$), $R$ binary searches, $O(R log C)$, beat the staircase\'s $O(R + C)$.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G(M34, [[0, 2], [1, 1], [1, 3], [2, 2]]), caption: 'The four neighbours of `g[1][2] = 7` in a $3 × 4$ grid: up `g[0][2]`, left `g[1][1]`, right `g[1][3]`, down `g[2][2]`. The interactive grid visualizers come with the graph-search chapters; these figures are static.' },
    { diagram: G([[7, 4, 1], [8, 5, 2], [9, 6, 3]], [[0, 2], [2, 2]]), caption: '`[[1, 2, 3], [4, 5, 6], [7, 8, 9]]` rotated 90° clockwise. The first row `1, 2, 3` is now the last column, top to bottom; the old top-right 3 is at the bottom-right.' },
    { diagram: G(M34, [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [2, 0], [1, 0]]), caption: 'The outer ring of a $3 × 4$ spiral: `1 2 3 4 8 12 11 10 9 5`. The inner rectangle is the single row `6 7`, which the next pass outputs as its top side; the checks stop it from being output again as a bottom side.' },
    { diagram: G(SORTED, [[0, 3], [0, 2], [1, 2], [2, 2]]), caption: 'Staircase search for 9: left, down, down. Each comparison removes a column or a row.' },
  ],

  // F — code
  code: [
    {
      id: 'neighbours', title: 'Neighbours with a direction list',
      code: `DIRS4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]               # up, down, left, right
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
print(grid[0 - 1][2])                                      # 0   (row -1 is the last row!)`,
      walkthrough: [
        { lines: [1, 2], text: 'The offsets once, as data. Changing to 8-connectivity or to knight moves is a change of list, not of code.' },
        { lines: [6, 10], text: 'Both bounds, every time. `0 <= nr < R` is Python\'s chained comparison: `0 <= nr and nr < R`.' },
        { lines: [18, 18], text: 'The trap from section D: index $−1$ silently reads the last row (`[1, 1, 0]`, column 2 is 0).' },
      ],
      tests: [
        { input: 'sorted(neighbors([[0] * 4 for _ in range(3)], 1, 3))', expected: '[(0, 3), (1, 2), (2, 3)]' },
        { input: 'list(neighbors([[5]], 0, 0, DIRS8))', expected: '[]' },
        { input: 'len(list(neighbors([[0] * 3 for _ in range(3)], 0, 1, DIRS8)))', expected: '5' },
      ],
    },
    {
      id: 'transform', title: 'Transpose and rotate in place',
      code: `def transpose(m):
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
print(m)                                   # [[7, 4, 1], [8, 5, 2], [9, 6, 3]]`,
      walkthrough: [
        { lines: [1, 3], text: '`zip(*m)` yields the columns of `m` as tuples; `list` turns each into a row of the result. The shape changes from $R × C$ to $C × R$, so it cannot be done in place for a list of lists.' },
        { lines: [7, 10], text: 'In-place transpose of a square: each pair $(r, c)$, $(c, r)$ with $c > r$ is swapped once. Looping over all $c$ would swap each pair twice and restore the original.' },
        { lines: [11, 12], text: 'Reversing each row completes the rotation: $(r, c) → (c, r) → (c, n − 1 − r)$ (proof in section D).' },
      ],
      tests: [
        { input: 'transpose([[1]])', expected: '[[1]]' },
        { input: 'transpose([[1, 2]])', expected: '[[1], [2]]' },
        { input: '(lambda m: (rotate_clockwise(m), m)[1])([[1, 2], [3, 4]])', expected: '[[3, 1], [4, 2]]' },
        { input: '(lambda m: (rotate_clockwise(m), rotate_clockwise(m), rotate_clockwise(m), rotate_clockwise(m), m)[-1])([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '[[1, 2, 3], [4, 5, 6], [7, 8, 9]]' },
      ],
    },
    {
      id: 'spiral', title: 'Spiral order with four boundaries',
      code: `def spiral_order(m):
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
print(spiral_order([[1, 2, 3]]))                         # [1, 2, 3]`,
      walkthrough: [
        { lines: [4, 6], text: 'The unvisited cells are rows `top..bottom` × columns `left..right` (the invariant of section D). The loop runs while that rectangle is non-empty.' },
        { lines: [7, 12], text: 'The top side always exists inside the loop. The right side may be empty (when `top` just passed `bottom`); `range` then produces nothing.' },
        { lines: [13, 20], text: 'The two checks: without them a single remaining row or column is output a second time, backwards.' },
      ],
      tests: [
        { input: 'spiral_order([[1], [2], [3]])', expected: '[1, 2, 3]' },
        { input: 'spiral_order([])', expected: '[]' },
        { input: 'spiral_order([[1, 2], [3, 4], [5, 6]])', expected: '[1, 2, 4, 6, 5, 3]' },
        { input: 'spiral_order([[7]])', expected: '[7]' },
      ],
    },
    {
      id: 'diagonals', title: 'Grouping cells by diagonal',
      code: `def diagonals(g):
    """Values on each top-left-to-bottom-right diagonal, by increasing r - c."""
    groups = {}
    for r, row in enumerate(g):
        for c, x in enumerate(row):
            groups.setdefault(r - c, []).append(x)
    return [groups[d] for d in sorted(groups)]

print(diagonals([[1, 2, 3], [4, 5, 6]]))   # [[3], [2, 6], [1, 5], [4]]`,
      walkthrough: [
        { lines: [4, 6], text: 'Rows are scanned top to bottom, so each diagonal\'s values come out from top-left to bottom-right. Use `r + c` as the key for anti-diagonals.' },
        { lines: [7, 7], text: '$r − c$ runs from $−(C − 1)$ (top-right corner) to $R − 1$ (bottom-left corner): $R + C − 1$ diagonals.' },
      ],
      tests: [
        { input: 'diagonals([[1]])', expected: '[[1]]' },
        { input: 'diagonals([[1, 2], [3, 4]])', expected: '[[2], [1, 4], [3]]' },
        { input: 'len(diagonals([[0] * 5 for _ in range(3)]))', expected: '7' },
      ],
    },
    {
      id: 'zeroes', title: 'Marker row and column: set matrix zeroes in O(1) space',
      code: `def set_zeroes(m):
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
print(m)   # [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]`,
      walkthrough: [
        { lines: [4, 5], text: 'Row 0 and column 0 are about to be used as flags, so remember first whether they need clearing themselves.' },
        { lines: [6, 10], text: 'After this phase, `m[r][0] == 0` (for $r ≥ 1$) iff row $r$ held a zero, and `m[0][c] == 0` iff column $c$ did. Only row 0 and column 0 are written; inner cells are only read.' },
        { lines: [11, 20], text: 'Inner cells are cleared from the flags, which phase 2 never changes. Row 0 and column 0 are cleared last, because they held the flags.' },
      ],
      tests: [
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1, 1, 1], [1, 0, 1], [1, 1, 1]])', expected: '[[1, 0, 1], [0, 0, 0], [1, 0, 1]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1, 2], [3, 4]])', expected: '[[1, 2], [3, 4]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1, 0]])', expected: '[[0, 0]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1], [0], [3]])', expected: '[[0], [0], [0]]' },
      ],
    },
    {
      id: 'flat-search', title: 'Binary search in a fully sorted matrix',
      code: `def search_sorted_matrix(m, target):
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
print(search_sorted_matrix(m, 3), search_sorted_matrix(m, 13))   # True False`,
      walkthrough: [
        { lines: [6, 9], text: 'Reading row by row gives one sorted sequence of $RC$ items; flat index $i$ is cell `divmod(i, C)`. No list is built: each step reads one cell.' },
        { lines: [7, 16], text: 'Ordinary binary search ([Binary Search](#binary-search)): $⌈log₂(RC + 1)⌉$ iterations at most.' },
      ],
      tests: [
        { input: 'search_sorted_matrix([[1]], 1)', expected: 'True' },
        { input: 'search_sorted_matrix([[1, 3]], 2)', expected: 'False' },
        { input: 'search_sorted_matrix([[1], [3], [5]], 5)', expected: 'True' },
        { input: 'search_sorted_matrix([], 5)', expected: 'False' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'visit every cell / neighbours of one cell', worst: '$Θ(RC)$ / $O(1)$', space: '$O(1)$', why: 'Each cell once; at most 4 (or 8) offsets per cell.' },
      { operation: 'transpose', worst: '$Θ(RC)$', space: '$O(1)$ extra in place (square); $Θ(RC)$ for a new $C × R$ matrix', why: 'Every cell moves (except the diagonal); about $n²/2$ swaps for a square.' },
      { operation: 'rotate 90° (square, in place)', worst: '$Θ(n²)$', space: '$O(1)$', why: '$n(n − 1)/2$ swaps for the transpose plus $n · ⌊n/2⌋$ for the row reversals.' },
      { operation: 'spiral order', worst: '$Θ(RC)$', space: '$O(1)$ extra (output not counted)', why: 'Each cell is output once; the boundaries are four integers. Simulation needs an $R × C$ visited grid.' },
      { operation: 'set zeroes with markers / Game of Life with bit encoding', worst: '$Θ(RC)$', space: '$O(1)$ extra', why: 'A constant number of passes over the grid; the flags live inside it.' },
      { operation: 'search: fully sorted (flat binary search)', best: '$O(1)$', worst: '$O(log(RC))$', space: '$O(1)$', why: 'Binary search over $RC$ flat indices, one `divmod` per step.' },
      { operation: 'search: rows and columns sorted (staircase)', best: '$O(1)$', worst: '$O(R + C)$', space: '$O(1)$', why: 'Each step removes a row or a column: at most $R + C − 1$ steps. Optimal up to a constant for square matrices (section D [Advanced]).' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Constant factors in grid code come from Python overhead and memory order. Measured on $1000 × 1000$: transposing with `zip(*m)` 0.06 s against 0.17 s for nested loops; rotating in place 0.10 s. From [Arrays](#arrays): row-by-row traversal 1.05 s against 2.55 s column by column on $3000 × 3000$. Prefer row-major loops in the inner position (`for r …: for c …:`) and C-level helpers (`zip`, `sum`, slicing) where they fit.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Neighbours of a corner, an edge and the middle', level: 'beginner',
      problem: [{ t: 'p', text: 'In the $3 × 4$ grid `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]`, list the 4-neighbours of $(0, 0)$, $(0, 2)$ and $(1, 1)$ using `DIRS4 = up, down, left, right`.' }],
      steps: [
        { text: '$(0, 0)$: up $(−1, 0)$ fails `0 <= nr`; down $(1, 0)$ = 5 ✓; left $(0, −1)$ fails `0 <= nc`; right $(0, 1)$ = 2 ✓. **Two** neighbours: 5 and 2.', state: G(M34, [[1, 0], [0, 1]]) },
        { text: '$(0, 2)$: up fails; down $(1, 2)$ = 7; left $(0, 1)$ = 2; right $(0, 3)$ = 4. **Three** neighbours.', state: G(M34, [[1, 2], [0, 1], [0, 3]]) },
        { text: '$(1, 1)$: up 2, down 10, left 5, right 7. **Four** neighbours.', state: G(M34, [[0, 1], [2, 1], [1, 0], [1, 2]]) },
        { text: '**Without the lower-bound check**, "up" from $(0, 2)$ reads `g[-1][2]` = 11, a cell in the bottom row that is not adjacent at all, and no error is raised.' },
      ],
      takeaway: 'One direction list and one two-sided bounds check handle corners, edges and inner cells alike.',
    },
    {
      title: 'Rotating a 3 × 3 matrix step by step', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 2\'s `rotate_clockwise` on `[[1, 2, 3], [4, 5, 6], [7, 8, 9]]`.' }],
      steps: [
        { text: '**Start.** The value 3 is at $(0, 2)$; the rotation formula says it must end at $(2, 2)$.', state: G(M3, [[0, 2]]) },
        { text: '**Transpose:** swap $(0, 1)↔(1, 0)$, $(0, 2)↔(2, 0)$, $(1, 2)↔(2, 1)$: `[[1, 4, 7], [2, 5, 8], [3, 6, 9]]`. Three swaps, $n(n − 1)/2$; the diagonal 1, 5, 9 stays. 3 is now at $(2, 0)$.', state: G([[1, 4, 7], [2, 5, 8], [3, 6, 9]], [[2, 0]]) },
        { text: '**Reverse each row:** `[[7, 4, 1], [8, 5, 2], [9, 6, 3]]`. 3 is at $(2, 2)$, as predicted: $(0, 2) → (2, 0) → (2, 2)$.', state: G([[7, 4, 1], [8, 5, 2], [9, 6, 3]], [[2, 2]]) },
        { text: '**Check another cell with the formula** $(r, c) → (c, n − 1 − r)$: 4 was at $(1, 0)$ and should be at $(0, 1)$; it is. Rotating four times returns the original (listing 2\'s last test).' },
      ],
      takeaway: 'Name the cell map first; then pick the composition of simple steps that produces it.',
    },
    {
      title: 'A 3 × 4 spiral and its boundaries', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 3 on `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]` and track `top, bottom, left, right`.' }],
      steps: [
        { text: '**Pass 1.** Start `(0, 2, 0, 3)`. Top: 1 2 3 4, `top = 1`. Right (rows 1–2, column 3): 8 12, `right = 2`. Bottom (`1 ≤ 2`, row 2, columns 2→0): 11 10 9, `bottom = 1`. Left (`0 ≤ 2`, column 0, rows 1→1): 5, `left = 1`.', state: G(M34, [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [2, 0], [1, 0]]) },
        { text: '**Pass 2.** Boundaries `(1, 1, 1, 2)`: one row, columns 1–2. Top: 6 7, `top = 2`. Right: rows 2–1, none; `right = 1`.', state: G(M34, [[1, 1], [1, 2]]) },
        { text: '**The checks.** Bottom: `top = 2 > bottom = 1`, skipped (without the check it would output row 1 again from column 1 to 1: a second 6). Left: `left = 1 ≤ right = 1`, so it runs, but its range is rows `bottom = 1` down to `top = 2`, empty. Then the loop condition `top ≤ bottom` fails.' },
        { text: 'Output `[1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]`: 12 values, each once. The rectangle shrank by one side each time, exactly as the invariant says.' },
      ],
      takeaway: 'Keep the unvisited rectangle explicit; test spirals on non-square shapes, where the last ring is a single row or column.',
    },
    {
      title: 'Staircase search, found and not found', level: 'hard',
      problem: [{ t: 'p', text: 'In `[[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]]` (rows and columns sorted), search for 9 and for 15 from the top-right corner.' }],
      steps: [
        { text: '**Target 9.** $(0, 3) = 11 > 9$: column 3 below 11 is all ≥ 11, discard it, go left. $(0, 2) = 7 < 9$: row 0 left of 7 is all ≤ 7, discard it, go down. $(1, 2) = 8 < 9$: down. $(2, 2) = 9$: **found** in 4 steps.', state: G(SORTED, [[0, 3], [0, 2], [1, 2], [2, 2]]) },
        { text: '**Target 15.** $11 < 15$ down; $12 < 15$ down; $16 > 15$ left; $(2, 2) = 9 < 15$ down; $(3, 2) = 14 < 15$ down: row 4 does not exist, so **not found**, after 5 steps.', state: G(SORTED, [[0, 3], [1, 3], [2, 3], [2, 2], [3, 2]]) },
        { text: '**Why nothing was missed (invariant):** if the target is in the matrix, it is in rows `r..R − 1` and columns `0..c`. Each move removes a row or column that cannot contain it, so when the region becomes empty the target is absent. At most $R + C − 1 = 7$ steps here.' },
        { text: '**Why not start top-left?** At $(0, 0) = 1 < 15$, both the right neighbour and the one below are larger; nothing tells you which line to discard. The top-right corner is the largest of its row and the smallest of its column, which is what makes each comparison decisive.' },
      ],
      takeaway: 'Start where one comparison eliminates a whole line; the region of possible answers then shrinks by a row or column per step.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Swapping R and C', blocks: [
      { t: 'p', text: '`R = len(g[0])` or looping `for c in range(len(g))` works on every square test and fails on the first rectangle. Name them once (`R, C = len(g), len(g[0])`) and always include a non-square test such as $2 × 3$.' },
    ] },
    { kind: 'mistake', title: 'A one-sided bounds check', blocks: [
      { t: 'p', text: '`if nr < R and nc < C` lets $−1$ through, and Python reads the last row or column instead of failing. Use `0 <= nr < R and 0 <= nc < C`.' },
    ] },
    { kind: 'mistake', title: 'Shallow copies of a grid', blocks: [
      { t: 'p', text: '`new = g[:]` (or `g.copy()`, `list(g)`) copies the list of row references, not the rows. Writing `new[0][0] = 9` changes `g` too. Use `[row[:] for row in g]`. The same family of bug as `[[0] * C] * R` ([Arrays](#arrays)).' },
    ] },
    { kind: 'misconception', title: '"Reverse the rows, then transpose" is the same rotation', blocks: [
      { t: 'p', text: 'The steps do not commute. Transpose then reverse each row is clockwise, $(r, c) → (c, n − 1 − r)$; reverse each row then transpose is counterclockwise, $(r, c) → (n − 1 − c, r)$. On `[[1, 2], [3, 4]]` the first gives `[[3, 1], [4, 2]]` and the second `[[2, 4], [1, 3]]`. Check one corner against the formula.' },
    ] },
    { kind: 'edge-case', title: 'Empty, single-row, single-column and 1 × 1 grids', blocks: [
      { t: 'list', items: [
        '`[]` and `[[]]`: `len(g[0])` fails on the first; loops over the second do nothing. Guard with `if not g or not g[0]`.',
        'Single row or column: spirals repeat cells without the two checks; the staircase still works; rotation needs a square.',
        'In-place transpose of a non-square matrix is impossible as a list of lists; return a new one.',
        'Set zeroes when the zero is in row 0 or column 0: the two booleans must be computed before any marker is written.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Mixing (x, y) with g[r][c]', blocks: [
      { t: 'p', text: 'When a problem says "point $(x, y)$" or "move east", state your convention aloud: "I\'ll use row $r$ = $y$ and column $c$ = $x$, so east is $(0, +1)$ in `(dr, dc)`". Most grid bugs in interviews are a transposed index, and saying the convention once prevents them and shows care.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'matrix-traversal', note: 'The chapter\'s pattern. Signals: a 2D grid; neighbours, diagonals, rotation, spiral or layer order; "in place" on a matrix.' },
    { pattern: 'bfs', note: 'Fewest moves in a grid: a grid is an implicit graph with neighbours from a direction list ([Breadth-First Search](#bfs)).' },
    { pattern: 'dfs', note: 'Islands, flood fill and connected regions ([Depth-First Search](#dfs)).' },
    { pattern: 'binary-search', note: 'A fully sorted matrix is a sorted array under row-major indexing ([Binary Search](#binary-search)).' },
    { pattern: 'two-pointers', note: 'The staircase search is the elimination argument of opposite-end pointers ([Two Pointers](#two-pointers)).' },
    { pattern: 'prefix-sum', note: 'Rectangle sums and rectangle updates in $O(1)$ ([Prefix Sums](#prefix-sums)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'matrices/diagonal-sum', title: 'Matrix diagonal sum', level: 'beginner', patterns: ['matrix-traversal'],
      statement: [{ t: 'p', text: 'Given a square matrix `mat`, return the sum of its main diagonal and its secondary diagonal. A cell on both (the centre of an odd-sized matrix) is counted once.' }],
      examples: [
        { input: 'mat = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]', output: '25', explanation: '$1 + 5 + 9 + 3 + 7$; the centre 5 once.' },
        { input: 'mat = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]', output: '8' },
      ],
      constraints: ['$1 ≤ n ≤ 100$'],
      hints: [
        'Main diagonal: $r = c$. Secondary: $r + c = n − 1$.',
        'You do not need to look at every cell: row $i$ has exactly one cell on each diagonal.',
        'When are the two cells of row $i$ the same cell?',
      ],
      bruteForce: {
        idea: 'Scan every cell and test both diagonal conditions.',
        code: `def diagonal_sum(mat):
    n = len(mat)
    total = 0
    for r in range(n):
        for c in range(n):
            if r == c or r + c == n - 1:
                total += mat[r][c]
    return total`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Two cells per row; subtract the centre once if $n$ is odd.',
        code: `def diagonal_sum(mat):
    n = len(mat)
    total = 0
    for i in range(n):
        total += mat[i][i] + mat[i][n - 1 - i]
    if n % 2 == 1:
        total -= mat[n // 2][n // 2]   # added twice above
    return total`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Row $i$ meets the main diagonal at $(i, i)$ and the secondary one at $(i, n − 1 − i)$. These are the same cell iff $i = n − 1 − i$, i.e. $i = (n − 1)/2$, which exists only for odd $n$: the centre. Every diagonal cell is therefore added once, except the centre, added twice and corrected. The brute force tests the definition on every cell.' },
      ],
      tests: [
        { input: 'diagonal_sum([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '25' },
        { input: 'diagonal_sum([[1] * 4 for _ in range(4)])', expected: '8' },
        { input: 'diagonal_sum([[5]])', expected: '5' },
        { input: 'diagonal_sum([[1, 2], [3, 4]])', expected: '10' },
      ],
    },
    {
      id: 'matrices/toeplitz', title: 'Toeplitz matrix', level: 'easy', patterns: ['matrix-traversal'],
      statement: [{ t: 'p', text: 'A matrix is **Toeplitz** if every top-left-to-bottom-right diagonal holds a single value. Return whether `m` is Toeplitz, using $O(1)$ extra space.' }],
      examples: [
        { input: 'm = [[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]]', output: 'True' },
        { input: 'm = [[1, 2], [2, 2]]', output: 'False', explanation: 'The diagonal `1, 2` has two values.' },
      ],
      constraints: ['$1 ≤ R, C ≤ 20$'],
      hints: [
        'Cells on one diagonal share $r − c$.',
        'Grouping by $r − c$ in a dict works, but needs $O(R + C)$ space.',
        'A diagonal is constant iff each of its cells equals the one up-left of it.',
      ],
      bruteForce: {
        idea: 'Group the values by $r − c$ and check each group has one distinct value.',
        code: `def is_toeplitz(m):
    groups = {}
    for r, row in enumerate(m):
        for c, x in enumerate(row):
            groups.setdefault(r - c, set()).add(x)
    return all(len(s) == 1 for s in groups.values())`,
        time: '$O(RC)$', space: '$O(RC)$ in the worst case',
      },
      optimized: {
        idea: 'Compare every cell with its up-left neighbour.',
        code: `def is_toeplitz(m):
    for r in range(1, len(m)):
        for c in range(1, len(m[0])):
            if m[r][c] != m[r - 1][c - 1]:
                return False
    return True`,
        time: '$O(RC)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A diagonal is a chain of cells $(r, c), (r + 1, c + 1), …$, each the down-right neighbour of the previous one. All values in a chain are equal iff each consecutive pair is equal (equality is transitive). The loop checks exactly the consecutive pairs: every cell with $r ≥ 1$ and $c ≥ 1$ against its predecessor on the same diagonal. Cells in row 0 or column 0 start a diagonal and have no predecessor.' },
      ],
      tests: [
        { input: 'is_toeplitz([[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]])', expected: 'True' },
        { input: 'is_toeplitz([[1, 2], [2, 2]])', expected: 'False' },
        { input: 'is_toeplitz([[7]])', expected: 'True' },
        { input: 'is_toeplitz([[1, 2, 3]])', expected: 'True' },
        { input: 'is_toeplitz([[1], [2], [1]])', expected: 'True' },
      ],
    },
    {
      id: 'matrices/spiral-matrix', title: 'Spiral matrix', level: 'medium', patterns: ['matrix-traversal'],
      statement: [{ t: 'p', text: 'Return all values of an $R × C$ matrix in spiral order: clockwise from the top-left, ring by ring.' }],
      examples: [
        { input: 'm = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]', output: '[1, 2, 3, 6, 9, 8, 7, 4, 5]' },
        { input: 'm = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]', output: '[1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 10$'],
      hints: [
        'Simulate: walk right, turn when you hit the edge or a visited cell.',
        'To avoid a visited grid, keep four boundaries of the unvisited rectangle.',
        'After the top and right sides, the bottom row and left column may no longer exist. Check before reading them.',
      ],
      bruteForce: {
        idea: 'Simulation with a visited grid; turn right when blocked.',
        code: `def spiral_order(m):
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
    return out`,
        time: '$O(RC)$', space: '$O(RC)$ for `seen`',
      },
      optimized: {
        idea: 'Four shrinking boundaries with the two emptiness checks.',
        code: `def spiral_order(m):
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
    return out`,
        time: '$O(RC)$', space: '$O(1)$ extra',
      },
      whyItWorks: [
        { t: 'p', text: '**Optimized:** the invariant of section D (unvisited = the rectangle `top..bottom × left..right`) holds after each side, each side outputs one full edge of the rectangle, and the checks skip a side whose row or column was already taken. So each cell is output once, in spiral order.' },
        { t: 'p', text: '**Simulation:** turning right when blocked always finds a free cell while unvisited cells remain, because the visited cells form a spiral prefix, and the free cell after a turn is the start of the next side. The loop runs exactly $RC$ times; after the last cell it may compute an out-of-range `(nr, nc)` but never reads it.' },
      ],
      tests: [
        { input: 'spiral_order([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '[1, 2, 3, 6, 9, 8, 7, 4, 5]' },
        { input: 'spiral_order([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]])', expected: '[1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]' },
        { input: 'spiral_order([[1, 2, 3]])', expected: '[1, 2, 3]' },
        { input: 'spiral_order([[1], [2], [3]])', expected: '[1, 2, 3]' },
        { input: 'spiral_order([[1, 2], [3, 4], [5, 6], [7, 8]])', expected: '[1, 2, 4, 6, 8, 7, 5, 3]' },
      ],
    },
    {
      id: 'matrices/rotate-image', title: 'Rotate an image in place', level: 'medium', patterns: ['matrix-traversal'],
      statement: [{ t: 'p', text: 'Rotate an $n × n$ matrix 90° clockwise **in place** (do not allocate another matrix).' }],
      examples: [
        { input: 'm = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]', output: '[[7, 4, 1], [8, 5, 2], [9, 6, 3]]' },
        { input: 'm = [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]', output: '[[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]' },
      ],
      constraints: ['$1 ≤ n ≤ 20$'],
      hints: [
        'Write down where $(r, c)$ goes: $(c, n − 1 − r)$.',
        'Which two simple in-place operations compose to that map?',
        'Transpose (swap across the main diagonal), then reverse each row. Or rotate each four-cell cycle directly.',
      ],
      bruteForce: {
        idea: 'Build the rotated matrix in a new grid, then copy it back.',
        code: `def rotate(m):
    n = len(m)
    out = [[0] * n for _ in range(n)]
    for r in range(n):
        for c in range(n):
            out[c][n - 1 - r] = m[r][c]
    for r in range(n):
        m[r][:] = out[r]                 # write back into the same row lists`,
        time: '$O(n²)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Rotate each four-cell cycle with one temporary (the alternative to transpose + reverse).',
        code: `def rotate(m):
    n = len(m)
    for r in range(n // 2):                  # ring r
        for c in range(r, n - 1 - r):        # each cycle of the ring once
            tmp = m[r][c]
            m[r][c] = m[n - 1 - c][r]                    # left  -> top
            m[n - 1 - c][r] = m[n - 1 - r][n - 1 - c]    # bottom -> left
            m[n - 1 - r][n - 1 - c] = m[c][n - 1 - r]    # right -> bottom
            m[c][n - 1 - r] = tmp                        # top   -> right`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The cycle.** Applying $(r, c) → (c, n − 1 − r)$ repeatedly gives $(r, c) → (c, n − 1 − r) → (n − 1 − r, n − 1 − c) → (n − 1 − c, r) → (r, c)$: four positions. Each assignment moves a value one step along this cycle (the value at $(n − 1 − c, r)$ goes to $(r, c)$, and so on), with `tmp` holding the first value until its destination is free.' },
        { t: 'p', text: '**Each cycle once.** Ring $r$ is the border of the square from $(r, r)$ to $(n − 1 − r, n − 1 − r)$. Its top side, columns $r … n − 2 − r$ (all but the last cell), contains exactly one position of each of the ring\'s cycles: the other three positions lie on the right, bottom and left sides. For odd $n$, the centre is its own cycle and is never touched, which is correct. Transpose + reverse (listing 2) is the other valid answer, proved in section D.' },
        { t: 'p', text: '**Brute force:** `m[r][:] = out[r]` writes into the existing row lists. `m[:] = out` would also be accepted by most judges, but rebinding `m = out` inside the function would change nothing for the caller.' },
      ],
      tests: [
        { input: '(lambda m: (rotate(m), m)[1])([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '[[7, 4, 1], [8, 5, 2], [9, 6, 3]]' },
        { input: '(lambda m: (rotate(m), m)[1])([[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]])', expected: '[[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]' },
        { input: '(lambda m: (rotate(m), m)[1])([[1]])', expected: '[[1]]' },
        { input: '(lambda m: (rotate(m), m)[1])([[1, 2], [3, 4]])', expected: '[[3, 1], [4, 2]]' },
      ],
    },
    {
      id: 'matrices/game-of-life', title: 'Game of Life, in place', level: 'hard', patterns: ['matrix-traversal'],
      statement: [
        { t: 'p', text: 'Each cell of `board` is live (1) or dead (0) and has up to 8 neighbours. All cells update **simultaneously**:' },
        { t: 'list', items: ['a live cell with 2 or 3 live neighbours stays live; otherwise it dies;', 'a dead cell with exactly 3 live neighbours becomes live.'] },
        { t: 'p', text: 'Update `board` to the next state in place, with $O(1)$ extra space.' },
      ],
      examples: [
        { input: 'board = [[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]]', output: '[[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]]' },
        { input: 'board = [[1, 1], [1, 0]]', output: '[[1, 1], [1, 1]]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 25$', 'cells are 0 or 1'],
      hints: [
        'Updating cells one at a time is wrong: later cells would count neighbours that already changed.',
        'A copy of the board fixes that, at $O(RC)$ extra space.',
        'A cell holds 0 or 1, but an int has more bits. Keep the old state in bit 0 and write the new state into bit 1.',
      ],
      bruteForce: {
        idea: 'Count neighbours on a copy of the old board.',
        code: `def game_of_life(board):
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
                board[r][c] = 1 if live == 3 else 0`,
        time: '$O(RC)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Bit 0 = old state, bit 1 = new state; shift at the end.',
        code: `def game_of_life(board):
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
            board[r][c] >>= 1                          # new state -> bit 0`,
        time: '$O(RC)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every read sees the old state.** During the first pass, a cell\'s value is either its original 0/1 (not yet processed) or that plus 2 (processed, alive next). In both cases `& 1` is the original state, because the pass only ever sets bit 1. So each cell\'s neighbour count is computed on the old board, as the simultaneous rule requires, and bit 1 records exactly the rule\'s outcome.' },
        { t: 'p', text: '**Decoding.** After the pass, bit 1 of every cell is its new state and bit 0 its old one; `>>= 1` drops the old state, leaving 0 or 1. The brute force does the same with an explicit copy. Each pass is $O(RC)$ with 8 neighbours per cell; the extra space is a few integers.' },
      ],
      tests: [
        { input: '(lambda b: (game_of_life(b), b)[1])([[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]])', expected: '[[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]]' },
        { input: '(lambda b: (game_of_life(b), b)[1])([[1, 1], [1, 0]])', expected: '[[1, 1], [1, 1]]' },
        { input: '(lambda b: (game_of_life(b), b)[1])([[1]])', expected: '[[0]]' },
        { input: '(lambda b: (game_of_life(b), b)[1])([[0, 0, 0], [1, 1, 1], [0, 0, 0]])', expected: '[[0, 1, 0], [0, 1, 0], [0, 1, 0]]' },
      ],
    },
    {
      id: 'matrices/set-matrix-zeroes', title: 'Set matrix zeroes in O(1) space', level: 'interview', patterns: ['matrix-traversal'],
      statement: [{ t: 'p', text: 'If a cell of `m` is 0, set its entire row and column to 0. Do it in place with $O(1)$ extra space, and explain why the order of the passes matters.' }],
      examples: [
        { input: 'm = [[1, 1, 1], [1, 0, 1], [1, 1, 1]]', output: '[[1, 0, 1], [0, 0, 0], [1, 0, 1]]' },
        { input: 'm = [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]', output: '[[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$'],
      hints: [
        'Zeroing as soon as you see a 0 is wrong: the new zeros would spread further than they should.',
        'Two sets (rows to clear, columns to clear) work in $O(R + C)$ space.',
        'Store those sets inside the matrix: row 0 for columns, column 0 for rows. Two booleans say whether row 0 and column 0 themselves need clearing. Clear them last.',
      ],
      bruteForce: {
        idea: 'Record zero rows and columns in two sets, then clear.',
        code: `def set_zeroes(m):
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
                m[r][c] = 0`,
        time: '$O(RC)$', space: '$O(R + C)$',
      },
      optimized: {
        idea: 'The first row and column hold the flags; two booleans for themselves; clear them last.',
        code: `def set_zeroes(m):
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
            m[r][0] = 0`,
        time: '$O(RC)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The flags are exact.** After phase 1, for $r ≥ 1$, `m[r][0] == 0` iff row $r$ contained a zero: either an inner zero set it, or `m[r][0]` was already 0, which is itself a zero in row $r$. Likewise `m[0][c] == 0` iff column $c$ ($c ≥ 1$) contained a zero. Phase 1 writes only into row 0 and column 0 and reads only inner cells, which it never changes, so it sees the original inner values.' },
        { t: 'p', text: '**The order.** Phase 2 writes only inner cells and reads only flags, which it never changes, so every inner cell is cleared iff its row or column had a zero. Row 0 and column 0 are cleared last from the booleans, computed before anything was written. If row 0 were cleared first (say because `first_row` is true), every `m[0][c]` would read 0 and phase 2 would wipe every column: the order is what makes the in-place version correct.' },
        { t: 'callout', tone: 'counterexample', title: 'Zeroing immediately', blocks: [
          { t: 'p', text: 'Clearing a row and column as soon as a 0 is found, in one scan of `[[1, 0, 1], [1, 1, 1], [1, 1, 1]]`, turns `m[1][1]` into 0 when column 1 is cleared; the scan then finds it and clears row 1 and column 1 again, and so on: the whole matrix becomes 0, while the correct answer clears only row 0 and column 1.' },
        ] },
      ],
      tests: [
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1, 1, 1], [1, 0, 1], [1, 1, 1]])', expected: '[[1, 0, 1], [0, 0, 0], [1, 0, 1]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]])', expected: '[[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1, 0, 1], [1, 1, 1], [1, 1, 1]])', expected: '[[0, 0, 0], [1, 0, 1], [1, 0, 1]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[1, 2, 3, 4], [5, 0, 7, 8], [0, 10, 11, 12], [13, 14, 15, 0]])', expected: '[[0, 0, 3, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]' },
        { input: '(lambda m: (set_zeroes(m), m)[1])([[5]])', expected: '[[5]]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-rotate-cell', prompt: [{ t: 'p', text: 'A $4 × 4$ matrix is rotated 90° clockwise. Where does the value at $(1, 0)$ go? Answer as `(row, col)`.' }], accept: ['(0, 2)', '(0,2)', '0,2', '0, 2'], why: '$(r, c) → (c, n − 1 − r) = (0, 4 − 1 − 1) = (0, 2)$.' },
      { type: 'truefalse', id: 'kc-diag', prompt: [{ t: 'p', text: 'Cells $(2, 5)$ and $(4, 7)$ lie on the same top-left-to-bottom-right diagonal.' }], answer: true, why: 'Both have $r − c = −3$.' },
      { type: 'mcq', id: 'kc-bounds', prompt: [{ t: 'p', text: 'A flood fill checks `if nr < R and nc < C` before reading `g[nr][nc]`. What happens at the top edge?' }], options: [
        { text: 'It reads row −1, which in Python is the last row, so the fill leaks to the bottom edge without any error.', correct: true, why: 'Negative indices count from the end.' },
        { text: 'An `IndexError`.', correct: false, why: 'Only indices $≥ R$ (or $< −R$) raise.' },
        { text: 'Nothing: −1 is simply skipped.', correct: false, why: 'Nothing skips it; it is a valid index.' },
        { text: 'It reads row 0 again.', correct: false, why: '`g[-1]` is the last row, not the first.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-ccw', prompt: [{ t: 'p', text: 'Which in-place steps rotate a square matrix 90° **counterclockwise**?' }], options: [
        { text: 'Transpose, then reverse the order of the rows (`m.reverse()`).', correct: true, why: '$(r, c) → (c, r) → (n − 1 − c, r)$, the counterclockwise map.' },
        { text: 'Transpose, then reverse each row.', correct: false, why: 'That is clockwise: $(c, n − 1 − r)$.' },
        { text: 'Reverse each row, then reverse the order of the rows.', correct: false, why: 'That is a 180° rotation: $(n − 1 − r, n − 1 − c)$.' },
        { text: 'Transpose twice.', correct: false, why: 'Transposing twice is the identity.' },
      ] },
      { type: 'mcq', id: 'mcq-transpose-loop', prompt: [{ t: 'p', text: 'An in-place transpose swaps `m[r][c]` and `m[c][r]` for **all** `r` and `c`. The result is:' }], options: [
        { text: 'The original matrix: each off-diagonal pair is swapped twice.', correct: true, why: 'Once at $(r, c)$ and once at $(c, r)$. Loop over $c > r$ only.' },
        { text: 'The transpose.', correct: false, why: 'The second swap undoes the first.' },
        { text: 'A rotation.', correct: false, why: 'No row reversal happens.' },
        { text: 'An `IndexError` on non-square input only.', correct: false, why: 'On square input it runs and silently does nothing.' },
      ] },
      { type: 'complexity', id: 'cx-staircase', prompt: [{ t: 'p', text: 'Worst-case cost of the staircase search on an $R × C$ matrix with sorted rows and columns?' }], options: [
        { text: '$O(R + C)$', correct: true, why: 'Each step removes a row or a column.' },
        { text: '$O(log(RC))$', correct: false, why: 'That needs a fully sorted matrix (one sorted order), which this is not.' },
        { text: '$O(R log C)$', correct: false, why: 'That is a binary search in every row, a different algorithm (better only when $R ≪ C$).' },
        { text: '$O(RC)$', correct: false, why: 'That is a full scan; the staircase never revisits a line.' },
      ] },
      { type: 'mcq', id: 'mcq-life', prompt: [{ t: 'p', text: 'In the in-place Game of Life, why is it safe to read neighbours as `board[nr][nc] & 1` after some cells have been updated?' }], options: [
        { text: 'The pass only sets bit 1, so bit 0 still holds every cell\'s old state.', correct: true, why: 'Old and new states live in different bits until the final shift.' },
        { text: 'Cells are updated in an order that never revisits a neighbour.', correct: false, why: 'Every cell is a neighbour of later cells; order alone cannot help.' },
        { text: '`& 1` reads the new state, which is what the rule needs.', correct: false, why: 'The rule needs the old state for every cell (simultaneous update).' },
        { text: 'It is not safe; a copy is required.', correct: false, why: 'The encoding replaces the copy.' },
      ] },
      { type: 'mcq', id: 'mcq-copy', prompt: [{ t: 'p', text: '`b = g[:]` followed by `b[0][0] = 9`. What happens to `g`?' }], options: [
        { text: '`g[0][0]` is 9 too: `g[:]` copied the outer list, but the rows are shared.', correct: true, why: 'Use `[row[:] for row in g]` for an independent grid.' },
        { text: 'Nothing: `g[:]` is a full copy.', correct: false, why: 'It is a shallow copy.' },
        { text: '`g[0]` is replaced by a new list.', correct: false, why: 'The assignment writes into the shared row.' },
        { text: 'A `TypeError`.', correct: false, why: 'Assignment into a list is legal.' },
      ] },
      { type: 'trace', id: 'trace-spiral', prompt: [{ t: 'p', text: 'What does this print? (`spiral_order` is listing 3.)' }], code: `def spiral_order(m):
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

print(spiral_order([[1, 2], [3, 4], [5, 6]]))`, answer: '[1, 2, 4, 6, 5, 3]',
        why: 'Top 1 2; right 4 6; bottom (row 2, right to left after `right = 0`) 5; left (column 0, rows 1→1) 3. Then `top = 1`, `bottom = 1`, `left = 1 > right = 0`: stop.' },
    ],
    conceptual: [
      { id: 'con-rotation', question: 'Derive the cell map of a 90° clockwise rotation and prove that "transpose, then reverse each row" implements it. What does the other order do?',
        modelAnswer: [{ t: 'p', text: 'Clockwise, row $r$ becomes column $n − 1 − r$ with its items in the same top-to-bottom order, so $(r, c) → (c, n − 1 − r)$. Transposing sends $(r, c) → (c, r)$; reversing each row sends $(a, b) → (a, n − 1 − b)$; composed: $(c, n − 1 − r)$. Both steps are done by swaps, so the result is a permutation of the values. The other order sends $(r, c) → (r, n − 1 − c) → (n − 1 − c, r)$: counterclockwise.' }],
        rubric: ['Correct clockwise map with a reason.', 'Composition of the two maps.', 'Other order is counterclockwise.'] },
      { id: 'con-staircase', question: 'Prove that the staircase search from the top-right corner is correct for a matrix with sorted rows and columns, and explain why starting at the top-left fails.',
        modelAnswer: [{ t: 'p', text: 'Invariant: if the target is present, it is in rows $r … R − 1$ and columns $0 … c$. Initially true. The current cell $x$ is the largest of its row segment (columns $0 … c$) and the smallest of its column segment (rows $r … R − 1$). If $x >$ target, every cell below it in column $c$ is $≥ x >$ target, so column $c$ can be removed ($c −= 1$). If $x <$ target, every cell left of it in row $r$ is $≤ x <$ target, so row $r$ can be removed ($r += 1$). When the region is empty the target is absent. Each step removes a line: $O(R + C)$. At the top-left, both neighbours are larger, so "$x <$ target" does not say which line to remove.' }],
        rubric: ['Invariant on the remaining region.', 'Both elimination cases justified by sortedness.', 'Termination and $O(R + C)$.', 'Why top-left fails.'] },
      { id: 'con-inplace', question: 'Explain two techniques for updating a matrix in place when the new values depend on old ones, and what must be true for each to be correct.',
        modelAnswer: [{ t: 'p', text: '(1) Markers: store the information that drives later writes (which rows and columns to clear) in a part of the matrix, here the first row and column, with extra booleans for that part itself; correctness needs every read of the markers to happen before they are overwritten, so the marker region is processed last. (2) Bit encoding: when cells use fewer bits than an int holds, store the new value in spare bits (bit 1) and keep reading the old value from bit 0; correctness needs every read to mask out the new bits until a final decoding pass. Both are reader/writer discipline: never destroy input a later step still needs.' }],
        rubric: ['Marker technique with the ordering requirement.', 'Bit encoding with masking and final decode.', 'States the shared principle.'] },
    ],
    codingExercises: [
      { id: 'ex-count-negatives', prompt: [{ t: 'p', text: 'Each row and each column of `grid` is sorted in **non-increasing** order. Write `count_negatives(grid)` in $O(R + C)$.' }],
        starterCode: `def count_negatives(grid):
    # your code here
    pass`,
        solution: `def count_negatives(grid):
    R, C = len(grid), len(grid[0])
    r, c = R - 1, 0                 # bottom-left: largest of its row, smallest of its column
    count = 0
    while r >= 0 and c < C:
        if grid[r][c] < 0:
            count += C - c          # the rest of row r is negative too
            r -= 1
        else:
            c += 1
    return count`,
        tests: [
          { input: 'count_negatives([[4, 3, 2, -1], [3, 2, 1, -1], [1, 1, -1, -2], [-1, -1, -2, -3]])', expected: '8' },
          { input: 'count_negatives([[3, 2], [1, 0]])', expected: '0' },
          { input: 'count_negatives([[-1]])', expected: '1' },
          { input: 'count_negatives([[5, 1, 0], [-5, -5, -5]])', expected: '3' },
        ] },
      { id: 'ex-rotate-ccw', prompt: [{ t: 'p', text: 'Write `rotate_ccw(m)`: rotate a square matrix 90° counterclockwise **in place**.' }],
        starterCode: `def rotate_ccw(m):
    # your code here
    pass`,
        solution: `def rotate_ccw(m):
    n = len(m)
    for r in range(n):
        for c in range(r + 1, n):
            m[r][c], m[c][r] = m[c][r], m[r][c]   # transpose
    m.reverse()                                   # reverse the order of the rows`,
        tests: [
          { input: '(lambda m: (rotate_ccw(m), m)[1])([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '[[3, 6, 9], [2, 5, 8], [1, 4, 7]]' },
          { input: '(lambda m: (rotate_ccw(m), m)[1])([[1, 2], [3, 4]])', expected: '[[2, 4], [1, 3]]' },
          { input: '(lambda m: (rotate_ccw(m), m)[1])([[1]])', expected: '[[1]]' },
        ] },
      { id: 'ex-zigzag', prompt: [{ t: 'p', text: 'Write `diagonal_order(mat)`: the values of an $R × C$ matrix along its anti-diagonals ($r + c = 0, 1, 2, …$), alternating direction: the first anti-diagonal goes up-right, the next down-left, and so on.' }],
        starterCode: `def diagonal_order(mat):
    # your code here
    pass`,
        solution: `def diagonal_order(mat):
    R, C = len(mat), len(mat[0])
    out = []
    for d in range(R + C - 1):                  # anti-diagonal r + c = d
        cells = [mat[r][d - r] for r in range(max(0, d - C + 1), min(R - 1, d) + 1)]
        if d % 2 == 0:
            cells.reverse()                     # even d runs up-right (r decreasing)
        out.extend(cells)
    return out`,
        tests: [
          { input: 'diagonal_order([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '[1, 2, 4, 7, 5, 3, 6, 8, 9]' },
          { input: 'diagonal_order([[1, 2], [3, 4]])', expected: '[1, 2, 3, 4]' },
          { input: 'diagonal_order([[1, 2, 3]])', expected: '[1, 2, 3]' },
          { input: 'diagonal_order([[1], [2], [3]])', expected: '[1, 2, 3]' },
        ] },
    ],
    masteryChallenge: {
      id: 'matrices/search-2d-matrix-ii', title: 'Search a matrix with sorted rows and columns', level: 'interview', patterns: ['matrix-traversal', 'two-pointers'],
      statement: [{ t: 'p', text: 'Each row of `m` is sorted left to right and each column top to bottom (rows may overlap in value). Return whether `target` occurs. Aim for $O(R + C)$, and prove that your search cannot miss the target.' }],
      examples: [
        { input: 'm = [[1, 4, 7, 11, 15], [2, 5, 8, 12, 19], [3, 6, 9, 16, 22], [10, 13, 14, 17, 24], [18, 21, 23, 26, 30]], target = 5', output: 'True' },
        { input: 'the same m, target = 20', output: 'False' },
      ],
      constraints: ['$1 ≤ R, C ≤ 300$', 'values and target in $[−10⁹, 10⁹]$'],
      hints: [
        'The matrix is not one sorted list when read row by row (row 1 starts at 2, below row 0\'s end), so a flat binary search does not apply.',
        'Look for a corner where one comparison tells you which line (row or column) cannot contain the target.',
        'At the top-right corner: too big → the column is out; too small → the row is out.',
      ],
      bruteForce: {
        idea: 'Binary search in every row.',
        code: `from bisect import bisect_left

def search_matrix(m, target):
    for row in m:
        i = bisect_left(row, target)
        if i < len(row) and row[i] == target:
            return True
    return False`,
        time: '$O(R log C)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Staircase from the top-right corner: left when too big, down when too small.',
        code: `def search_matrix(m, target):
    if not m or not m[0]:
        return False
    r, c = 0, len(m[0]) - 1
    while r < len(m) and c >= 0:
        x = m[r][c]
        if x == target:
            return True
        if x > target:
            c -= 1              # all of column c from row r down is >= x > target
        else:
            r += 1              # all of row r from column c leftwards is <= x < target
    return False`,
        time: '$O(R + C)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** if `target` is in `m`, it is in the region rows $r … R − 1$, columns $0 … c$. It holds at the start (the whole matrix). In the region, $x = m[r][c]$ is the largest value of row $r$ (sorted rows, $c$ is the region\'s last column) and the smallest of column $c$ (sorted columns, $r$ is the region\'s first row).' },
        { t: 'p', text: '**Each step keeps it.** If $x >$ target, every region cell of column $c$ is $≥ x >$ target, so the target is not in column $c$: dropping it ($c −= 1$) keeps the invariant. If $x <$ target, every region cell of row $r$ is $≤ x <$ target, so dropping row $r$ ($r += 1$) keeps it. If the loop ends, the region is empty, so the target is not in `m`. Each step removes a row or a column, so there are at most $R + C − 1$ steps.' },
        { t: 'p', text: '**Optimality and the alternative.** For square matrices $Ω(n)$ comparisons are necessary (the anti-diagonal argument of section D [Advanced]), so the staircase is optimal up to a constant. Per-row binary search is $O(R log C)$: better only when $R$ is much smaller than $C / log C$.' },
      ],
      tests: [
        { input: 'search_matrix([[1, 4, 7, 11, 15], [2, 5, 8, 12, 19], [3, 6, 9, 16, 22], [10, 13, 14, 17, 24], [18, 21, 23, 26, 30]], 5)', expected: 'True' },
        { input: 'search_matrix([[1, 4, 7, 11, 15], [2, 5, 8, 12, 19], [3, 6, 9, 16, 22], [10, 13, 14, 17, 24], [18, 21, 23, 26, 30]], 20)', expected: 'False' },
        { input: 'search_matrix([[-5]], -5)', expected: 'True' },
        { input: 'search_matrix([[1, 1]], 2)', expected: 'False' },
        { input: 'search_matrix([[1], [3], [5]], 0)', expected: 'False' },
        { input: 'search_matrix([[1, 4], [2, 5]], 2)', expected: 'True' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Convention:** `g[r][c]`, $R$ = `len(g)` rows (down), $C$ = `len(g[0])` columns (right). Point $(x, y)$ is `g[y][x]`. Copy with `[row[:] for row in g]`; `g[:]` shares the rows.',
      '**Neighbours:** loop over a direction list with `0 <= nr < R and 0 <= nc < C`. A missing lower bound reads row $−1$ = the last row, silently. A grid is a graph with $≤ 4$ edges per cell.',
      '**Diagonals:** $r − c$ constant (↘), $r + c$ constant (↙); $R + C − 1$ of each.',
      '**Rotate clockwise:** $(r, c) → (c, n − 1 − r)$ = transpose (loop $c > r$) then reverse each row. Counterclockwise: transpose then reverse the row order. Or rotate four-cell cycles ring by ring.',
      '**Spiral:** four boundaries; unvisited = `top..bottom × left..right`; check `top <= bottom` and `left <= right` before the bottom and left sides (else `[[1, 2, 3]]` gives `[1, 2, 3, 2, 1]`).',
      '**In place:** markers in row 0 / column 0, cleared last; or old state in bit 0, new in bit 1, then shift.',
      '**Sorted matrices:** fully sorted → flat binary search with `divmod`, $O(log(RC))$. Rows and columns sorted → staircase from the top-right, $O(R + C)$, optimal for squares [Advanced].',
    ],
    complexity: [
      { operation: 'traverse / transpose / rotate / spiral', worst: '$Θ(RC)$', space: '$O(1)$ extra in place', why: 'Each cell handled a constant number of times.' },
      { operation: 'fully sorted search', worst: '$O(log(RC))$', space: '$O(1)$', why: 'Binary search over flat indices.' },
      { operation: 'staircase search', worst: '$O(R + C)$', space: '$O(1)$', why: 'One row or column removed per step.' },
    ],
    templates: [
      { id: 'tpl-neighbours', title: 'Neighbours with bounds', code: `DIRS4 = [(-1, 0), (1, 0), (0, -1), (0, 1)]

def neighbors(g, r, c):
    R, C = len(g), len(g[0])
    for dr, dc in DIRS4:
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C:
            yield nr, nc` },
      { id: 'tpl-rotate', title: 'Rotate clockwise in place', code: `def rotate(m):
    n = len(m)
    for r in range(n):
        for c in range(r + 1, n):
            m[r][c], m[c][r] = m[c][r], m[r][c]
    for row in m:
        row.reverse()` },
      { id: 'tpl-spiral', title: 'Spiral order', code: `def spiral(m):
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
    return out` },
      { id: 'tpl-staircase', title: 'Staircase search', code: `def staircase(m, target):
    r, c = 0, len(m[0]) - 1
    while r < len(m) and c >= 0:
        if m[r][c] == target:
            return True
        if m[r][c] > target:
            c -= 1
        else:
            r += 1
    return False` },
    ],
  },

  flashcards: [
    { id: 'fc-dims', front: 'R and C of a grid g?', back: '$R$ = `len(g)` (rows), $C$ = `len(g[0])` (columns). `g[r][c]`.' },
    { id: 'fc-xy', front: 'Point (x, y) as a grid cell?', back: '`g[y][x]`: $x$ is the column.' },
    { id: 'fc-copy', front: 'Copy a grid safely?', back: '`[row[:] for row in g]`; `g[:]` shares the rows.' },
    { id: 'fc-bounds', front: 'Why check 0 <= nr as well as nr < R?', back: 'Negative indices wrap: `g[-1]` is the last row, no error.' },
    { id: 'fc-diag', front: 'Same diagonal? Same anti-diagonal?', back: 'Equal $r − c$ (↘); equal $r + c$ (↙).' },
    { id: 'fc-cw', front: '90° clockwise cell map and steps?', back: '$(r, c) → (c, n − 1 − r)$: transpose, then reverse each row.' },
    { id: 'fc-ccw', front: '90° counterclockwise steps?', back: 'Transpose, then reverse the order of the rows: $(r, c) → (n − 1 − c, r)$.' },
    { id: 'fc-transpose-half', front: 'In-place transpose loop bounds?', back: '`for c in range(r + 1, n)`: each pair once; all pairs would swap back.' },
    { id: 'fc-spiral', front: 'Spiral: the two checks?', back: '`top <= bottom` before the bottom side, `left <= right` before the left side.' },
    { id: 'fc-zeroes', front: 'Set zeroes in O(1) space?', back: 'Flags in row 0 / column 0, two booleans for them, clear row 0 / column 0 last.' },
    { id: 'fc-life', front: 'Game of Life in place?', back: 'Old state in bit 0 (`& 1`), new in bit 1 (`|= 2`), then `>>= 1`.' },
    { id: 'fc-staircase', front: 'Search a row- and column-sorted matrix?', back: 'Top-right: too big → left, too small → down. $O(R + C)$.' },
    { id: 'fc-flat', front: 'Search a fully sorted matrix?', back: 'Binary search on $0 … RC − 1$, cell `divmod(i, C)`: $O(log(RC))$.' },
  ],
};
