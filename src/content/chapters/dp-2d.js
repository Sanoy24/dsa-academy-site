// Chapter 69 · 2D and Grid DP. Data only (schema v1).
// Two-index states: grid paths (counting, obstacles, minimum cost, reconstruction), how the loop
// order follows from the dependency arrows (row-major, column-major, anti-diagonals, backwards),
// one-row rolling, the dungeon game (why it must run backwards; forward counterexample
// [[1, -3, 3], [0, -2, 0], [-3, -3, -3]]: forward 5, true 3), maximal square with a two-direction
// proof, two-sequence tables as a preview of String DP (LCS), and two walkers at once [Advanced]
// (cherry pickup; two greedy passes give 5 where 6 is possible). Static diagrams (the dp-table
// visualizer is Stage 4); tables stay within 8 columns. Measured on CPython 3.13.5.

// Grid figure: cells is a list of rows; highlight is a list of [row, col] in the cells array.
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

// Unique-paths table for 3 rows × 4 columns.
const PATHS = [[1, 1, 1, 1], [1, 2, 3, 4], [1, 3, 6, 10]];
// Minimum path sum on [[1, 3, 1], [1, 5, 1], [4, 2, 1]].
const MPS_GRID = [[1, 3, 1], [1, 5, 1], [4, 2, 1]];
const MPS_TABLE = [[1, 4, 5], [2, 7, 6], [6, 8, 7]];
// Dungeon [[-2, -3, 3], [-5, -10, 1], [10, 30, -5]]: need[r][c], filled from the bottom-right.
const DUNGEON = [[-2, -3, 3], [-5, -10, 1], [10, 30, -5]];
const NEED = [[7, 5, 2], [6, 11, 5], [1, 1, 6]];
// Maximal square on a 4 × 5 matrix and its side table.
const SQ = [[1, 0, 1, 0, 0], [1, 0, 1, 1, 1], [1, 1, 1, 1, 1], [1, 0, 0, 1, 0]];
const SQ_TABLE = [[1, 0, 1, 0, 0], [1, 0, 1, 1, 1], [1, 1, 1, 2, 2], [1, 0, 0, 1, 0]];
// LCS table for a = "ABCB" (rows), b = "BDCB" (columns), with a header row and column.
const LCS = [
  ['', '·', 'B', 'D', 'C', 'B'],
  ['·', 0, 0, 0, 0, 0],
  ['A', 0, 0, 0, 0, 0],
  ['B', 0, 1, 1, 1, 1],
  ['C', 0, 1, 1, 2, 2],
  ['B', 0, 1, 1, 2, 3],
];

export default {
  schemaVersion: 1,
  id: 'dp-2d',

  // A — objectives
  objectives: [
    'Design DP states with **two indices**: a cell $(r, c)$ of a grid, or a pair of prefix lengths $(i, j)$ of two sequences, and write the transition, base cases and answer for each.',
    'Count grid paths (unique paths, with obstacles) and optimize them (minimum path sum), handle the borders with explicit base rows or a **sentinel** row and column, and **reconstruct** the optimal path.',
    'Derive a valid **evaluation order** from the dependency arrows (row-major, column-major or by anti-diagonals when a cell reads up and left; backwards when it reads down and right), and roll the table into **one row**.',
    'Explain why the dungeon game must run **backwards**: the forward state would need two numbers that are not comparable, shown by a counterexample where the forward rule answers 5 and the truth is 3.',
    'Solve maximal square with $side(r, c) = 1 + min(up, left, diagonal)$ and prove both directions of the recurrence.',
    'Recognize two-sequence tables ($O(n · m)$ over prefix pairs) as the same shape as grid DP, as a preview of [String DP](#string-dp).',
    '[Advanced] Move **two walkers at once** (cherry pickup) and show why two greedy passes fail.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-1d': 'A DP over one index: a state, a transition that reads earlier states, base cases, an evaluation order and the answer state; rolling a table into a few variables. This chapter adds a second index; the method is the same.',
    'matrices': 'The grid convention `g[r][c]` with $R$ = `len(g)` rows and $C$ = `len(g[0])` columns, bounds checks `0 <= r < R`, the silent `g[-1]` wrap to the last row, and building a table with `[[0] * C for _ in range(R)]` (never `[[0] * C] * R`, which shares one row).',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A courier in a city laid out in blocks must walk from the north-west corner to the south-east corner, always heading south or east. How many different routes are there? Listing them is hopeless for a large city (a 14 × 14 grid of crossings already has 10,400,600). But every route to a crossing arrives either from the crossing to its north or from the one to its west, so the number of routes to it is the sum of those two numbers. Write the numbers on a map, row by row, and the answer appears in the corner. That map is a **two-dimensional DP table**: one entry per crossing, each computed from two neighbours that were filled earlier.' },
    { t: 'p', text: 'One index was enough for a sequence ([1D DP](#dp-1d)). A grid needs two, and so does any question about **two sequences at once** (how similar are two strings?), because a subproblem is then described by a position in each. The method does not change: define the state, find the choice that leads into it, set the base cases, pick an order in which every state comes after the states it reads, and read off the answer. What is new is the shape: the dependencies are arrows in a plane, and the loop order has to respect all of them.' },
    { t: 'predict', prompt: 'A robot stands in the top-left cell of a grid with 3 rows and 3 columns and may move only right or down. How many different paths reach the bottom-right cell?', accept: ['6'], numeric: true, placeholder: 'a number', explain: '**6.** Every path makes exactly 2 down moves and 2 right moves, in some order: choose which 2 of the 4 moves are down, $C(4, 2) = 6$. The table gives the same number: row 0 and column 0 are all 1, then $f(1, 1) = 2$, $f(1, 2) = f(2, 1) = 3$, $f(2, 2) = 3 + 3 = 6$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'grid-paths', title: 'From one index to two: counting grid paths', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem (unique paths).** A grid has $R$ rows and $C$ columns. A robot starts at $(0, 0)$ and may move only **right** $(r, c) → (r, c + 1)$ or **down** $(r, c) → (r + 1, c)$. How many paths reach $(R − 1, C − 1)$?' },
        { t: 'list', items: [
          '**State.** $f(r, c)$ = number of paths from $(0, 0)$ to $(r, c)$. A subproblem needs both coordinates, so the state has two indices.',
          '**Choice (last move).** A path into $(r, c)$ arrives from above, $(r − 1, c)$, or from the left, $(r, c − 1)$. Look at the **last** move: that is the decision that splits the paths into groups.',
          '**Transition.** $f(r, c) = f(r − 1, c) + f(r, c − 1)$ for $r, c ≥ 1$.',
          '**Base cases.** $f(0, c) = 1$ (only right moves along the top row) and $f(r, 0) = 1$ (only down moves along the left column).',
          '**Answer.** $f(R − 1, C − 1)$. **Order:** each cell reads the cell above and the cell to its left, so rows top to bottom, each row left to right.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the sum counts every path exactly once', blocks: [
          { t: 'p', text: 'Group the paths into $(r, c)$ by their last move. **Disjoint:** a path cannot end with both a down move and a right move. **Exhaustive:** every path into a cell with $r, c ≥ 1$ has a last move, and it is one of the two. **Bijection:** removing the last down move turns the paths ending with "down" into exactly the paths into $(r − 1, c)$, and appending a down move turns them back; the same for "right" and $(r, c − 1)$. So the group sizes are $f(r − 1, c)$ and $f(r, c − 1)$ and the total is their sum. By induction in row-major order (both cells read come earlier), every entry is correct.' },
        ] },
        { t: 'figure', diagram: G(PATHS, [[2, 3]]), caption: 'f(r, c) for 3 rows and 4 columns. Each entry is the one above plus the one to the left; the corner holds 10 = C(5, 2).' },
        { t: 'p', text: '**A check from combinatorics.** Every path makes $R − 1$ down moves and $C − 1$ right moves in some order, so there are $C(R + C − 2, R − 1)$ of them. The table agrees (listing 1 checks it against `math.comb`). The formula is faster, but it is specific to an empty grid; the table survives obstacles, costs and every other change in this chapter.' },
        { t: 'p', text: '**Measured** (CPython 3.13.5). The plain recursion $f(r, c) = f(r − 1, c) + f(r, c − 1)$ without a memo makes $2 · f(R − 1, C − 1) − 1$ calls: 97,239 for a 10 × 10 grid and 20,801,199 (3.3 s) for 14 × 14. The table computes $R · C = 196$ entries in about 50 µs. The answer grows fast: for 100 × 100 it has 59 digits, which Python\'s integers handle exactly; in a fixed-width language the problem would come with "modulo $10⁹ + 7$".' },
      ],
    },
    {
      id: 'obstacles-costs', title: 'Obstacles, costs and the borders of the table', label: 'essential',
      blocks: [
        { t: 'p', text: '**Obstacles** (unique paths II). Some cells are blocked. A blocked cell has no paths into it, so $f(r, c) = 0$ there, and everything else is unchanged. The one trap is the base row: in an empty grid the top row is all 1, but with an obstacle at $(0, 2)$ the cells $(0, 3), (0, 4), …$ cannot be reached at all, so they are 0, not 1. Writing "top row = 1" as a base case silently counts paths that walk through the obstacle.' },
        { t: 'p', text: '**A sentinel row and column** remove the special cases. Allocate an $(R + 1) × (C + 1)$ table whose row 0 and column 0 are a border of zeros, and put the grid cell $(r, c)$ at table position $(r + 1, c + 1)$. Seed a single 1 just outside the start (at table position $(0, 1)$), and then **every** cell uses the same rule, borders and obstacles included. The border cells play the role of "no path from outside the grid".' },
        { t: 'p', text: '**Costs** (minimum path sum). Each cell has a non-negative cost and a path pays for every cell it visits. Now the question is optimization, so the sum becomes a minimum and the neutral element changes: the border must be $∞$ (a move from outside the grid is never the best option), except for the seed, which is 0.' },
        { t: 'formula', text: 'best(r, c) = g[r][c] + min( best(r − 1, c), best(r, c − 1) )', caption: 'For [[1, 3, 1], [1, 5, 1], [4, 2, 1]] the table is 1 4 5 / 2 7 6 / 6 8 7: the minimum is 7, along 1 → 3 → 1 → 1 → 1.' },
        { t: 'figure', diagram: G(MPS_TABLE, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]), caption: 'Minimum path sum table for [[1, 3, 1], [1, 5, 1], [4, 2, 1]], with the reconstructed path highlighted.' },
        { t: 'p', text: '**Correctness** (cut and paste). The last move into $(r, c)$ comes from above or from the left. If an optimal path arrives from above, its part up to $(r − 1, c)$ must itself be a cheapest path to $(r − 1, c)$: otherwise swap in a cheaper one and the whole path gets cheaper. So the best path into $(r, c)$ costs $g[r][c]$ plus the cheaper of the two neighbours\' optimal costs, which is the formula.' },
        { t: 'p', text: '**Reconstruction.** Keep the full table and walk back from the corner: at each cell, step to whichever neighbour (up or left) has the smaller value, because that neighbour is the one the minimum came from. Ties may go either way; both give an optimal path. Listing 2 returns the path. The walk takes $R + C − 2$ steps.' },
      ],
    },
    {
      id: 'order', title: 'The loop order comes from the dependency arrows', label: 'essential',
      blocks: [
        { t: 'p', text: 'In a table, a state can be computed only after the states it reads. Draw an arrow from each cell to the cells it reads; a valid loop order visits every cell after the cells its arrows point to. For "read up and left" there are several such orders, and all of them give the same table:' },
        { t: 'table', head: ['cell $(r, c)$ reads', 'valid orders', 'used for'], rows: [
          ['$(r − 1, c)$, $(r, c − 1)$', 'row-major (rows down, columns right); column-major (columns right, rows down); anti-diagonals $r + c = 0, 1, 2, …$', 'grid paths, minimum path sum, LCS'],
          ['$(r − 1, c)$, $(r, c − 1)$, $(r − 1, c − 1)$', 'the same three: the diagonal is above and to the left', 'maximal square, edit distance'],
          ['$(r + 1, c)$, $(r, c + 1)$', 'rows **up**, columns **left** (start at the bottom-right)', 'dungeon game, "paths to the target"'],
          ['row $r − 1$ only, any columns', 'rows down, any column order', 'falling path sum, cherry pickup II'],
        ] },
        { t: 'p', text: '**Why anti-diagonals work.** Both cells read by $(r, c)$ have $r + c$ one smaller, so finishing diagonal $d − 1$ before diagonal $d$ finishes every dependency. This order matters when the cells of one diagonal are independent of each other (they can be computed in parallel, or, as in cherry pickup, when two walkers that have made the same number of moves must be on the same diagonal).' },
        { t: 'callout', tone: 'counterexample', title: 'A wrong order is silent', blocks: [
          { t: 'p', text: 'Fill the 3 × 4 unique-paths table with rows **bottom to top** (reading up and left as before). Row 2 is computed while row 1 still holds its initial 0s, so $f(2, c)$ gets only the left-neighbour term and stays 1; the corner comes out as 1 instead of 10. Python raises nothing. Listing 3 prints 10, 10, 10 for the three valid orders and 1 for the wrong one.' },
        ] },
        { t: 'p', text: '**One row is enough.** Row $r$ reads only row $r − 1$ and itself. Keep one array `f` of length $C$ and update it left to right: when `f[c]` is about to be overwritten it still holds the value from row $r − 1$ (the cell **above**), and `f[c - 1]` was already updated in this pass, so it holds the cell to the **left** in row $r$. That is exactly what the recurrence needs: `f[c] += f[c - 1]`. Space drops from $R · C$ to $C$ (choose the shorter dimension as the row). Measured on a random 1000 × 1000 minimum path sum: full table 0.11 s and 40 MB, one row 0.12 s and 0.04 MB. The price is reconstruction: the one-row version forgets which way each minimum came from. [DP Space Optimization](#dp-space-optimization) treats the general technique; note that the direction here is left to right, the opposite of Pascal\'s row in [Memoization and Tabulation](#memoization-and-tabulation), because here the update must read the **new** left neighbour.' },
        { t: 'callout', tone: 'warning', title: 'When the moves form a cycle, it is not a grid DP', blocks: [
          { t: 'p', text: 'Right and down moves only go forward, so the cells form a DAG and an order exists. If the robot may move in all four directions, the cheapest cost of a cell depends on its neighbours, which depend on it: there is no evaluation order. That is a shortest-path problem: [BFS](#bfs) for unit costs, [Dijkstra](#dijkstra) for non-negative costs. A grid DP is the special case where the moves never come back.' },
        ] },
      ],
    },
    {
      id: 'backwards', title: 'Running backwards: the dungeon game', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** A knight starts at the top-left cell of a dungeon and must reach the princess in the bottom-right, moving only right or down. Each cell changes his health by `g[r][c]` (negative: a demon; positive: a potion), including the first and last cells. If his health ever drops to 0 or below he dies. What is the minimum initial health that lets him reach the princess?' },
        { t: 'p', text: '**The tempting forward DP fails.** Going forward from the start, the obvious state is "the best path so far into $(r, c)$". But a partial path is described by **two** numbers: its current health change (the running sum) and its lowest point so far (the minimum prefix sum, which determines the health needed up to here). Neither ordering of these pairs is the right one, because which partial path is better depends on what comes after.' },
        { t: 'callout', tone: 'counterexample', title: 'Forward with "best lowest point" answers 5; the truth is 3', blocks: [
          { t: 'p', text: 'Dungeon `[[1, -3, 3], [0, -2, 0], [-3, -3, -3]]`. Two partial paths reach $(1, 2)$: **A** = right, right, down with running sums 1, −2, 1, 1 (lowest point −2, current sum 1), and **B** = down, right, right with sums 1, 1, −1, −1 (lowest point −1, current sum −1). A forward rule that keeps the path with the higher lowest point keeps **B**. The only continuation is down into −3: B\'s sum drops to −4 (needs health 5), while A\'s drops to −2 (needs 3). The true answer, over all six paths, is 3 along A. Keeping the path with the larger current sum fails on other grids (listing 4 searches random grids and finds them). The pair (lowest point, sum) has no total order that respects the future, so no single forward value per cell works.' },
        ] },
        { t: 'p', text: '**Backwards, one number suffices.** Define $need(r, c)$ = the minimum health the knight must have **on entering** $(r, c)$ to reach the princess alive. This depends only on the cells from $(r, c)$ to the end, not on how he got here. After the cell changes his health he must still be at least 1, and at least the requirement of the cell he moves to next (he picks the cheaper of the two):' },
        { t: 'formula', text: 'need(r, c) = max( 1,  min( need(r + 1, c), need(r, c + 1) ) − g[r][c] )', caption: 'Base: on leaving the last cell he needs 1, so need(R − 1, C − 1) = max(1, 1 − g[R − 1][C − 1]). Out-of-grid neighbours count as ∞. Answer: need(0, 0).' },
        { t: 'callout', tone: 'proof', title: 'Why the backward recurrence is right', blocks: [
          { t: 'p', text: 'Let $h$ be his health on entering $(r, c)$. After the cell it is $h + g[r][c]$, which must be ≥ 1. From there he can finish exactly when $h + g[r][c] ≥ need$ of the next cell he chooses, and he chooses the smaller requirement. So the feasible $h$ are those with $h + g[r][c] ≥ max(1, min(need(r + 1, c), need(r, c + 1)))$, and the smallest is that bound minus $g[r][c]$; it is at least 1 automatically except when a huge potion makes it smaller, which the outer `max(1, …)` handles (he must be alive on entering). Monotonicity is the key fact: more health never hurts, so "the minimum feasible health" is a single number that summarizes the entire future. Induction in the order rows up, columns left completes the proof.' },
        ] },
        { t: 'figure', diagram: G(NEED, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]), caption: 'need(r, c) for the dungeon [[−2, −3, 3], [−5, −10, 1], [10, 30, −5]], filled from the bottom-right. The answer is 7, along right, right, down, down (worked example 3).' },
        { t: 'p', text: '**The general lesson.** Choose the direction in which the state is a **single comparable value** that does not depend on the other side. Here the past is messy (two numbers) and the future is clean (one threshold), so the DP is defined over the future: "from $(r, c)$ to the end". Many problems are symmetric and work either way (minimum path sum does), but whenever the forward state would need "the best so far **and** something else", try defining it backwards. Binary search on the initial health with a forward feasibility check also works ($O(R · C · log H)$; [Binary Search on the Answer](#binary-search-on-answer)), because survival is monotone in the starting health, but the backward DP is direct and $O(R · C)$.' },
      ],
    },
    {
      id: 'maximal-square', title: 'Maximal square: a three-neighbour recurrence', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** In a 0/1 matrix, find the area of the largest square containing only 1s. Trying every top-left corner and every size is $O(R · C · min(R, C)²)$ even with a quick check. The DP state fixes one corner: $side(r, c)$ = side length of the largest all-1 square whose **bottom-right** corner is $(r, c)$.' },
        { t: 'formula', text: 'side(r, c) = 0 if g[r][c] = 0,  else 1 + min( side(r − 1, c), side(r, c − 1), side(r − 1, c − 1) )', caption: 'Cells outside the matrix count as 0. Answer: (max over all cells of side)².' },
        { t: 'callout', tone: 'proof', title: 'Both directions', blocks: [
          { t: 'p', text: 'Let $k = min(side(r − 1, c), side(r, c − 1), side(r − 1, c − 1))$ and $g[r][c] = 1$. **A square of side $k + 1$ exists:** the three squares of side $k$ ending above, left and diagonally cover every cell of the $(k + 1) × (k + 1)$ square ending at $(r, c)$ except $(r, c)$ itself, which is 1. (The one above covers rows $r − k … r − 1$, columns $c − k + 1 … c$; the left one covers rows $r − k + 1 … r$, columns $c − k … c − 1$; the diagonal one covers the top-left $k × k$ block, which includes the corner $(r − k, c − k)$.) **No larger square exists:** an all-1 square of side $s$ ending at $(r, c)$ contains all-1 squares of side $s − 1$ ending at $(r − 1, c)$, $(r, c − 1)$ and $(r − 1, c − 1)$, so each of the three is ≥ $s − 1$, hence $k ≥ s − 1$ and $s ≤ k + 1$.' },
        ] },
        { t: 'figure', diagram: G(SQ_TABLE, [[1, 2], [1, 3], [2, 2], [2, 3]]), caption: 'side(r, c) for [[1,0,1,0,0], [1,0,1,1,1], [1,1,1,1,1], [1,0,0,1,0]]. The largest value is 2, at (2, 3) and (2, 4): area 4. The highlighted block is the square ending at (2, 3).' },
        { t: 'p', text: 'Two by-products: the **number** of all-1 square submatrices is the sum of all $side$ values (a square ending at $(r, c)$ exists for every size $1 … side(r, c)$), a coding exercise below; and the recurrence reads three neighbours above and to the left, so it rolls into one row plus one saved diagonal value. For the largest all-1 **rectangle**, this DP does not work (a rectangle is not determined by one side length); the standard solution runs the histogram method of [Monotonic Stack](#monotonic-stack) on each row.' },
      ],
    },
    {
      id: 'two-sequences', title: 'Two sequences, one table (a preview)', label: 'essential',
      blocks: [
        { t: 'p', text: 'The second family of two-index states is not about grids at all. For two sequences `a` (length $n$) and `b` (length $m$), a subproblem is "the first $i$ items of `a` against the first $j$ items of `b`": state $(i, j)$ with $0 ≤ i ≤ n$, $0 ≤ j ≤ m$. Row 0 and column 0 are the **empty prefixes**, the natural base cases (and the reason these tables have one more row and column than the inputs). The transition looks at the **last** items `a[i - 1]` and `b[j - 1]`: use both, or drop one of them. That reads $(i − 1, j − 1)$, $(i − 1, j)$ and $(i, j − 1)$: up-left, up and left, exactly a grid DP\'s dependencies.' },
        { t: 'p', text: '**Example: longest common subsequence (LCS)** of `"ABCB"` and `"BDCB"`. $L(i, j)$ = LCS length of the prefixes. If the last items match, $L(i, j) = L(i − 1, j − 1) + 1$; otherwise $L(i, j) = max(L(i − 1, j), L(i, j − 1))$. The table below gives 3 (`"BCB"`).' },
        { t: 'figure', diagram: G(LCS, [[4, 5], [3, 4], [2, 1]]), caption: 'LCS table for a = ABCB (rows) and b = BDCB (columns); "·" marks the empty prefix. The corner is 3. Highlighted: the matches that build "BCB".' },
        { t: 'code', lang: 'python', code: `def lcs_length(a, b):
    n, m = len(a), len(b)
    L = [[0] * (m + 1) for _ in range(n + 1)]   # row 0, column 0: empty prefixes
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    return L[n][m]

print(lcs_length("ABCB", "BDCB"), lcs_length("abc", "def"))
# 3 0`, caption: 'Same loops as a grid DP: $O(n · m)$ time and space.' },
        { t: 'p', text: 'A useful picture: a path through this table from $(0, 0)$ to $(n, m)$ with moves right, down and diagonal is an **alignment** of the two sequences, so two-sequence DP is grid-path DP on an implicit grid. [String DP](#string-dp) develops this family in depth: the proof of the LCS recurrence, edit distance, reconstruction of alignments, palindromic subsequences and space-saving versions.' },
      ],
    },
    {
      id: 'two-walkers', title: 'Two walkers at once: cherry pickup', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Problem.** In an $n × n$ grid of cherries (1), empty cells (0) and thorns (−1, impassable), walk from $(0, 0)$ to $(n − 1, n − 1)$ moving right or down, then back moving left or up, picking each cherry the first time a cell is visited. Maximize the cherries. (Mastery challenge.)' },
        { t: 'callout', tone: 'counterexample', title: 'Two greedy passes are not optimal', blocks: [
          { t: 'p', text: 'Take the best single path, remove its cherries, then take the best path again. On the 4 × 4 grid with cherries at $(0, 2)$, $(1, 0)$, $(1, 1)$, $(1, 2)$, $(1, 3)$, $(2, 1)$ (found by exhaustive search over all 0/1 grids of that size), the best single path collects 4 along row 1; the cherries left, $(0, 2)$ and $(2, 1)$, need a path that goes right then left, so the second pass gets 1: total 5. Two paths chosen together, (1,0) → (1,1) → (2,1) and (0,2) → (1,2) → (1,3), get all 6. Every best first path leads to 5. The first choice blocks a better combination: the greedy-choice property fails.' },
        ] },
        { t: 'p', text: '**The fix: move both walkers together.** The return trip reversed is just a second forward path, so the problem is "two forward paths, a shared cell counted once". Move them in lockstep: after $t$ moves each walker is on the anti-diagonal $r + c = t$, so the state is $(t, r₁, r₂)$ (their columns are $t − r₁$ and $t − r₂$). From each state both walkers make one of their two moves: 4 combinations. If $r₁ = r₂$ they are on the same cell and its cherry counts once. That is $O(n³)$ states with $O(1)$ work each. The lockstep order is what makes "same cell" detectable: two walkers can share a cell only if they reach it after the same number of moves, which is exactly when they are on it in the same state.' },
        { t: 'p', text: 'A simpler relative is practice problem 6 (cherry pickup II): two robots start in the top corners and move down one row per step, so the row is shared automatically and the state is $(row, c₁, c₂)$.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'dp-table', state: { mode: 'paths' }, caption: 'Minimum path sum, then the walk back that recovers the route. The small number in a cell is its cost; the large one is the best total to reach it.' },
    { diagram: G(PATHS, [[1, 2], [2, 2], [2, 3], [1, 3]]), caption: 'Unique paths, 3 × 4: the corner 10 = 6 + 4 reads the cell above (4) and to the left (6).' },
    { diagram: G(MPS_GRID, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]), caption: 'The minimum path sum grid [[1, 3, 1], [1, 5, 1], [4, 2, 1]] with its optimal path (cost 7).' },
    { diagram: G(DUNGEON, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]), caption: 'The dungeon whose need table is shown in the deep dive. Path right, right, down, down: running sums −2, −5, −2, −1, −6; the lowest is −6, so the knight needs 7.' },
    { diagram: G(SQ, [[1, 2], [1, 3], [2, 2], [2, 3]]), caption: 'The 0/1 matrix for maximal square; the highlighted 2 × 2 block is one largest square.' },
  ],

  // F — code
  code: [
    {
      id: 'unique-paths', title: 'Unique paths: plain recursion, full table, one row',
      code: `import math

def paths_recursive(r, c):                 # no memo: exponential
    if r == 0 or c == 0:
        return 1
    return paths_recursive(r - 1, c) + paths_recursive(r, c - 1)

def paths_table(R, C):
    f = [[0] * C for _ in range(R)]
    for r in range(R):
        for c in range(C):
            if r == 0 or c == 0:
                f[r][c] = 1                # base: top row and left column
            else:
                f[r][c] = f[r - 1][c] + f[r][c - 1]
    return f[R - 1][C - 1]

def paths_row(R, C):
    f = [1] * C                            # row 0
    for r in range(1, R):
        for c in range(1, C):              # f[c] = above (old) + left (new)
            f[c] += f[c - 1]
    return f[C - 1]

print(paths_recursive(2, 3), paths_table(3, 4), paths_row(3, 4))
print(paths_table(10, 10), math.comb(18, 9))
print(len(str(paths_row(100, 100))))
# 10 10 10
# 48620 48620
# 59`,
      walkthrough: [
        { lines: [3, 6], text: 'The recurrence as a plain recursion. Correct, but it re-solves the same cells: $2 · f − 1$ calls (20,801,199 for 14 × 14, measured).' },
        { lines: [8, 16], text: 'The table: base cases are the top row and left column, every other cell is the sum of the cell above and the cell to the left. Row-major order finishes both before they are read.' },
        { lines: [18, 23], text: 'One row. Before `f[c] += f[c - 1]`, `f[c]` still holds row $r − 1$ (the cell above) and `f[c - 1]` already holds row $r$ (the cell to the left). Column 0 stays 1.' },
        { lines: [25, 27], text: 'Checks: all three agree, the table matches $C(18, 9)$, and the 100 × 100 answer has 59 digits.' },
      ],
      tests: [
        { input: 'paths_table(1, 1), paths_row(1, 1)', expected: '(1, 1)' },
        { input: 'paths_table(1, 7), paths_row(7, 1)', expected: '(1, 1)' },
        { input: 'paths_row(3, 7)', expected: '28' },
      ],
    },
    {
      id: 'min-path', title: 'Minimum path sum with a sentinel border and reconstruction',
      code: `def min_path(g):
    R, C = len(g), len(g[0])
    INF = float('inf')
    best = [[INF] * (C + 1) for _ in range(R + 1)]   # row 0, column 0: border
    best[0][1] = 0                                    # seed just above the start
    for r in range(R):
        for c in range(C):
            best[r + 1][c + 1] = g[r][c] + min(best[r][c + 1], best[r + 1][c])
    path = [(R - 1, C - 1)]                           # walk back from the corner
    r, c = R - 1, C - 1
    while (r, c) != (0, 0):
        if c == 0 or (r > 0 and best[r][c + 1] <= best[r + 1][c]):
            r -= 1                                    # came from above
        else:
            c -= 1                                    # came from the left
        path.append((r, c))
    return best[R][C], path[::-1]

print(min_path([[1, 3, 1], [1, 5, 1], [4, 2, 1]]))
print(min_path([[5]]))
# (7, [(0, 0), (0, 1), (0, 2), (1, 2), (2, 2)])
# (5, [(0, 0)])`,
      walkthrough: [
        { lines: [4, 5], text: 'An $(R + 1) × (C + 1)$ table: grid cell $(r, c)$ lives at `best[r + 1][c + 1]`. The border is $∞$ ("no way in from outside"), except one 0 above the start so that the start cell gets cost `g[0][0]`.' },
        { lines: [6, 8], text: 'Every cell, including the first row and column, uses the same rule; the border handles the edges.' },
        { lines: [9, 16], text: 'Reconstruction: from the corner, step to the neighbour the minimum came from (up on ties). In table coordinates, the cell above $(r, c)$ is `best[r][c + 1]` and the cell to the left is `best[r + 1][c]`.' },
      ],
      tests: [
        { input: 'min_path([[1, 2, 3], [4, 5, 6]])[0]', expected: '12' },
        { input: 'min_path([[1], [2], [3]])', expected: '(6, [(0, 0), (1, 0), (2, 0)])' },
        { input: 'min_path([[0, 0], [0, 0]])[0]', expected: '0' },
      ],
    },
    {
      id: 'orders', title: 'Three valid loop orders and one wrong one',
      code: `def fill(R, C, cells):
    f = [[0] * C for _ in range(R)]
    for r, c in cells:
        if r == 0 or c == 0:
            f[r][c] = 1
        else:
            f[r][c] = f[r - 1][c] + f[r][c - 1]
    return f[R - 1][C - 1]

R, C = 3, 4
row_major = [(r, c) for r in range(R) for c in range(C)]
col_major = [(r, c) for c in range(C) for r in range(R)]
diagonals = [(r, d - r) for d in range(R + C - 1)
             for r in range(R) if 0 <= d - r < C]
bottom_up = [(r, c) for r in range(R - 1, -1, -1) for c in range(C)]
print(*[fill(R, C, order) for order in (row_major, col_major, diagonals, bottom_up)])
# 10 10 10 1`,
      walkthrough: [
        { lines: [1, 8], text: 'The same recurrence evaluated in whatever order `cells` lists the cells.' },
        { lines: [11, 14], text: 'Row-major, column-major and anti-diagonal ($r + c = d$ for increasing $d$) orders: each visits $(r − 1, c)$ and $(r, c − 1)$ before $(r, c)$.' },
        { lines: [15, 15], text: 'Rows bottom to top: row 2 is computed while row 1 is still 0, so the corner reads a 0 from above and returns 1. No error is raised.' },
      ],
      tests: [
        { input: 'fill(2, 2, [(0, 0), (0, 1), (1, 0), (1, 1)])', expected: '2' },
      ],
    },
    {
      id: 'dungeon', title: 'Dungeon game: backward DP, and a forward rule that fails',
      code: `import random

def min_health(g):
    R, C = len(g), len(g[0])
    INF = float('inf')
    need = [[INF] * (C + 1) for _ in range(R + 1)]   # row R, column C: outside
    need[R][C - 1] = need[R - 1][C] = 1              # after the last cell: alive
    for r in range(R - 1, -1, -1):                   # rows up, columns left
        for c in range(C - 1, -1, -1):
            need[r][c] = max(1, min(need[r + 1][c], need[r][c + 1]) - g[r][c])
    return need[0][0]

def forward_guess(g, key):
    """Keep ONE partial path per cell: the best (lowest point, sum) pair by key."""
    R, C = len(g), len(g[0])
    keep = [[None] * C for _ in range(R)]
    for r in range(R):
        for c in range(C):
            options = [(0, 0)] if r == c == 0 else []
            if r > 0:
                options.append(keep[r - 1][c])
            if c > 0:
                options.append(keep[r][c - 1])
            extended = [(min(low, s + g[r][c]), s + g[r][c]) for low, s in options]
            keep[r][c] = max(extended, key=key)
    return max(1, 1 - keep[R - 1][C - 1][0])

by_low = lambda pair: pair                       # higher lowest point, then larger sum
by_sum = lambda pair: (pair[1], pair[0])         # larger sum, then higher lowest point
g = [[1, -3, 3], [0, -2, 0], [-3, -3, -3]]
print(min_health(g), forward_guess(g, by_low))
print(min_health([[-2, -3, 3], [-5, -10, 1], [10, 30, -5]]))

random.seed(7)
wrong_low = wrong_sum = 0
for _ in range(2000):
    grid = [[random.randint(-5, 5) for _ in range(3)] for _ in range(3)]
    wrong_low += forward_guess(grid, by_low) != min_health(grid)
    wrong_sum += forward_guess(grid, by_sum) != min_health(grid)
print(wrong_low > 0, wrong_sum > 0)
# 3 5
# 7
# True True`,
      walkthrough: [
        { lines: [3, 11], text: 'Backward DP. `need[r][c]` = minimum health on entering $(r, c)$. The two cells just past the princess (below and to the right of the corner) hold 1: after the last cell he must be alive. Everything else outside the grid is $∞$.' },
        { lines: [10, 10], text: 'After the cell he needs the cheaper of the next requirements; before it, that minus `g[r][c]`, but never less than 1.' },
        { lines: [13, 26], text: 'A forward rule that keeps one partial path per cell, chosen by `key`. A partial path is a pair (lowest running sum, current sum).' },
        { lines: [28, 32], text: 'On the counterexample, keeping the higher lowest point gives 5; the truth is 3.' },
        { lines: [34, 40], text: 'Random 3 × 3 grids: both forward keys are wrong on some of them, so no choice of one pair per cell fixes the forward DP.' },
      ],
      tests: [
        { input: 'min_health([[0]])', expected: '1' },
        { input: 'min_health([[-5]])', expected: '6' },
        { input: 'min_health([[100]])', expected: '1' },
        { input: 'min_health([[1, -3, 3], [0, -2, 0], [-3, -3, -3]])', expected: '3' },
      ],
    },
    {
      id: 'max-square', title: 'Maximal square: full table and one row',
      code: `def maximal_square(g):
    R, C = len(g), len(g[0])
    side = [[0] * (C + 1) for _ in range(R + 1)]     # border of zeros
    best = 0
    for r in range(R):
        for c in range(C):
            if g[r][c] == 1:
                side[r + 1][c + 1] = 1 + min(side[r][c + 1],   # above
                                             side[r + 1][c],   # left
                                             side[r][c])       # diagonal
                best = max(best, side[r + 1][c + 1])
    return best * best

def maximal_square_row(g):
    C = len(g[0])
    side = [0] * (C + 1)
    best = 0
    for row in g:
        diag = 0                                     # side of (r - 1, c - 1)
        for c in range(1, C + 1):
            above = side[c]                          # still row r - 1
            side[c] = 1 + min(above, side[c - 1], diag) if row[c - 1] == 1 else 0
            diag = above
            best = max(best, side[c])
    return best * best

m = [[1, 0, 1, 0, 0], [1, 0, 1, 1, 1], [1, 1, 1, 1, 1], [1, 0, 0, 1, 0]]
print(maximal_square(m), maximal_square_row(m))
print(maximal_square([[0, 1], [1, 0]]), maximal_square([[0]]))
# 4 4
# 1 0`,
      walkthrough: [
        { lines: [3, 11], text: 'The table with a zero border; a 1-cell extends the smallest of its three neighbours\' squares by one.' },
        { lines: [14, 25], text: 'One row: before overwriting `side[c]`, save it (it is the cell above); after the update, it becomes the next cell\'s diagonal. `side[c - 1]` is already the new left neighbour.' },
      ],
      tests: [
        { input: 'maximal_square([[1, 1], [1, 1]]), maximal_square_row([[1, 1], [1, 1]])', expected: '(4, 4)' },
        { input: 'maximal_square([[1, 1, 1], [1, 1, 1], [1, 1, 0]])', expected: '4' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'unique paths / with obstacles', worst: '$Θ(R · C)$', space: '$O(R · C)$ table, $O(min(R, C))$ one row', why: 'One state per cell, two reads each. Rolling keeps only the previous row (choose the shorter side as the row).' },
      { operation: 'plain recursion for unique paths', worst: '$Θ(C(R + C − 2, R − 1))$ calls', space: '$O(R + C)$ stack', why: 'Exactly $2f − 1$ calls, one leaf per path. Measured 20,801,199 calls (3.3 s) for 14 × 14.' },
      { operation: 'minimum path sum + reconstruction', worst: '$Θ(R · C)$', space: '$O(R · C)$ (one row if only the value is needed)', why: 'Each cell: one min of two; the walk back is $R + C − 2$ steps. Measured 1000 × 1000: table 0.11 s / 40 MB, one row 0.12 s / 0.04 MB.' },
      { operation: 'dungeon game (backward)', worst: '$Θ(R · C)$', space: '$O(R · C)$ or $O(C)$', why: 'One threshold per cell from two neighbours below and to the right.' },
      { operation: 'maximal square', worst: '$Θ(R · C)$', space: '$O(C)$ with one row + a diagonal variable', why: 'Three neighbours per cell. The brute force over corners and sizes is $O(R · C · min(R, C)²)$ with an $O(s²)$ check per square.' },
      { operation: 'two sequences (LCS shape)', worst: '$Θ(n · m)$', space: '$O(n · m)$, $O(min(n, m))$ for the value', why: '$(n + 1)(m + 1)$ prefix pairs, constant work each.' },
      { operation: 'cherry pickup (two walkers)', worst: '$Θ(n³)$', space: '$O(n³)$, or $O(n²)$ by rolling over $t$', why: '$2n − 1$ diagonals × $n²$ pairs of rows, 4 move combinations each.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** All the grid DPs here are linear in the number of cells; what differs is the constant. In CPython, the one-row version is not faster than the full table (0.12 s vs 0.11 s on 1000 × 1000; both do the same arithmetic), but it uses a thousand times less memory, which is what matters when $R · C$ reaches $10⁷$ or more.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Unique paths with an obstacle', level: 'beginner',
      problem: [{ t: 'p', text: 'Grid of 3 rows and 3 columns with an obstacle at the centre $(1, 1)$. Count the right/down paths from $(0, 0)$ to $(2, 2)$.' }],
      steps: [
        { text: 'Base row and column: $(0, 0)$ = 1, the top row is 1 1 1 and the left column is 1 1 1 (no obstacle on them).', state: G([[1, 1, 1], [1, '#', '·'], [1, '·', '·']], [[0, 0]]) },
        { text: '$(1, 1)$ is blocked: 0. $(1, 2) = f(0, 2) + f(1, 1) = 1 + 0 = 1$.', state: G([[1, 1, 1], [1, 0, 1], [1, '·', '·']], [[1, 2]]) },
        { text: '$(2, 1) = f(1, 1) + f(2, 0) = 0 + 1 = 1$; $(2, 2) = f(1, 2) + f(2, 1) = 1 + 1 = 2$.', state: G([[1, 1, 1], [1, 0, 1], [1, 1, 2]], [[2, 2]]) },
        { text: 'Check by hand: of the 6 paths in the empty grid, the 4 that pass through the centre are gone; only "right, right, down, down" and "down, down, right, right" remain. Answer 2.' },
      ],
      takeaway: 'An obstacle is a cell whose count is 0; the recurrence is otherwise unchanged. The base row and column must also respect obstacles.',
    },
    {
      title: 'Minimum path sum and the path itself', level: 'easy',
      problem: [{ t: 'p', text: 'Grid `[[1, 3, 1], [1, 5, 1], [4, 2, 1]]`. Fill $best$ and reconstruct a cheapest path.' }],
      steps: [
        { text: 'Row 0: 1, 1 + 3 = 4, 4 + 1 = 5 (only from the left).', state: G([[1, 4, 5], ['·', '·', '·'], ['·', '·', '·']], [[0, 2]]) },
        { text: 'Row 1: $(1, 0) = 1 + 1 = 2$; $(1, 1) = 5 + min(4, 2) = 7$; $(1, 2) = 1 + min(5, 7) = 6$.', state: G([[1, 4, 5], [2, 7, 6], ['·', '·', '·']], [[1, 1], [1, 2]]) },
        { text: 'Row 2: $(2, 0) = 4 + 2 = 6$; $(2, 1) = 2 + min(7, 6) = 8$; $(2, 2) = 1 + min(6, 8) = 7$.', state: G(MPS_TABLE, [[2, 2]]) },
        { text: 'Walk back from $(2, 2)$: above is 6, left is 8, go up to $(1, 2)$; above 5, left 7, go up to $(0, 2)$; then left, left. Path $(0,0) → (0,1) → (0,2) → (1,2) → (2,2)$: $1 + 3 + 1 + 1 + 1 = 7$.', state: G(MPS_TABLE, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]) },
      ],
      takeaway: 'Optimization replaces the sum by a minimum; the full table lets you walk back along the choices that produced each minimum.',
    },
    {
      title: 'The dungeon game, backwards', level: 'medium',
      problem: [{ t: 'p', text: 'Dungeon `[[-2, -3, 3], [-5, -10, 1], [10, 30, -5]]`. Compute $need$ from the bottom-right corner.' }],
      steps: [
        { text: 'Corner: after the −5 he must have 1, so he needs $max(1, 1 − (−5)) = 6$ on entering.', state: G([['·', '·', '·'], ['·', '·', '·'], ['·', '·', 6]], [[2, 2]]) },
        { text: 'Bottom row: $(2, 1)$: $max(1, 6 − 30) = 1$; $(2, 0)$: $max(1, 1 − 10) = 1$. Right column: $(1, 2)$: $max(1, 6 − 1) = 5$; $(0, 2)$: $max(1, 5 − 3) = 2$.', state: G([['·', '·', 2], ['·', '·', 5], [1, 1, 6]], [[2, 0], [2, 1], [1, 2], [0, 2]]) },
        { text: '$(1, 1)$: $max(1, min(1, 5) − (−10)) = 11$. $(1, 0)$: $max(1, min(1, 11) + 5) = 6$. $(0, 1)$: $max(1, min(11, 2) + 3) = 5$.', state: G([['·', 5, 2], [6, 11, 5], [1, 1, 6]], [[1, 1], [1, 0], [0, 1]]) },
        { text: '$(0, 0)$: $max(1, min(6, 5) + 2) = 7$. Answer 7, along right, right, down, down. Forward check: sums −2, −5, −2, −1, −6; the lowest is −6, and $1 − (−6) = 7$.', state: G(NEED, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]) },
      ],
      takeaway: 'When the future can be summarized by one number (a threshold) and the past cannot, define the state over the future and fill the table backwards.',
    },
    {
      title: 'Maximal square on a 4 × 5 matrix', level: 'hard',
      problem: [{ t: 'p', text: 'Matrix `[[1,0,1,0,0], [1,0,1,1,1], [1,1,1,1,1], [1,0,0,1,0]]`. Compute $side$ and the largest area, and explain why $(2, 4)$ is only 2 and not 3.' }],
      steps: [
        { text: 'Row 0 and column 0 copy the matrix (their neighbours outside are 0). Row 1: $(1, 2) = 1 + min(1, 0, 0) = 1$, $(1, 3) = 1 + min(0, 1, 1) = 1$, $(1, 4) = 1 + min(0, 1, 0) = 1$.', state: G([[1, 0, 1, 0, 0], [1, 0, 1, 1, 1], ['·', '·', '·', '·', '·'], ['·', '·', '·', '·', '·']], [[1, 2], [1, 3], [1, 4]]) },
        { text: 'Row 2: $(2, 1) = 1 + min(0, 1, 1) = 1$; $(2, 2) = 1 + min(1, 1, 0) = 1$; $(2, 3) = 1 + min(1, 1, 1) = 2$; $(2, 4) = 1 + min(1, 2, 1) = 2$.', state: G([[1, 0, 1, 0, 0], [1, 0, 1, 1, 1], [1, 1, 1, 2, 2], ['·', '·', '·', '·', '·']], [[2, 3], [2, 4]]) },
        { text: 'Row 3: $(3, 0) = 1$, $(3, 3) = 1 + min(2, 0, 1) = 1$, the rest 0. Maximum 2: area 4.', state: G(SQ_TABLE, [[2, 3], [2, 4]]) },
        { text: 'Why not 3 at $(2, 4)$: a 3 × 3 square ending there would cover rows 0–2, columns 2–4, which contain $(0, 3) = 0$. The recurrence sees it through the neighbour above: $side(1, 4) = 1$, so the minimum is 1 and the result is 2.' },
      ],
      takeaway: 'Fixing one corner of the square turns a two-parameter search (corner and size) into one number per cell, computed from three neighbours.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Base row and column set to 1 despite obstacles', blocks: [
      { t: 'p', text: 'With an obstacle on the top row, the cells to its right are unreachable (0). Initializing the whole top row to 1 counts paths through the obstacle. Either propagate (each base cell = previous base cell, or 0 if blocked) or use the sentinel border so that the base cases are ordinary cells.' },
    ] },
    { kind: 'mistake', title: 'Reading `g[r - 1][c]` at row 0', blocks: [
      { t: 'p', text: 'In Python, `f[-1]` is the **last** row, not an error. A loop that starts at $r = 0$ and reads `f[r - 1][c]` silently uses the bottom row\'s values. Start the loops at 1 after setting base cases, or pad the table with a border row and column and shift indices by one.' },
    ] },
    { kind: 'mistake', title: '`[[0] * C] * R`', blocks: [
      { t: 'p', text: 'This builds one row and $R$ references to it: writing `f[1][2]` changes every row. Build tables with `[[0] * C for _ in range(R)]` ([Matrices](#matrices)).' },
    ] },
    { kind: 'misconception', title: '"Any grid problem is a forward DP from the start"', blocks: [
      { t: 'p', text: 'The dungeon game has no correct forward DP with one value per cell: on `[[1, -3, 3], [0, -2, 0], [-3, -3, -3]]` the forward rule answers 5 and the truth is 3. Ask what the state must summarize; if the past needs two incomparable numbers and the future needs one, go backwards.' },
    ] },
    { kind: 'misconception', title: '"Two best paths = best path twice"', blocks: [
      { t: 'p', text: 'Cherry pickup by two greedy passes gets 5 where 6 is possible: the first path can take cherries that a coordinated pair would have split. Plan both walkers in one DP.' },
    ] },
    { kind: 'edge-case', title: 'Start or end blocked, one row, one column', blocks: [
      { t: 'p', text: 'A blocked start or end means 0 paths (or "no answer" for costs). A single row or column has exactly one path. A $1 × 1$ grid: the start is the end. Test all of them; the sentinel-border versions handle them without special cases.' },
    ] },
    { kind: 'edge-case', title: '$∞$ in integer tables', blocks: [
      { t: 'p', text: '`float(\'inf\')` mixes with ints in Python (`inf + 3` is `inf`, `min(inf, 5)` is 5), but the answer may then be a float if only infinities reached a cell. Return a sentinel such as −1 for "unreachable" explicitly. In fixed-width languages, a large constant like $10⁹$ must leave room for additions without overflow.' },
    ] },
    { kind: 'interview-pitfall', title: 'Four-direction movement treated as a DP', blocks: [
      { t: 'p', text: 'If moves can go up or left as well, states depend on each other in cycles and any loop order reads unfinished cells. Recognize it as a shortest path ([BFS](#bfs), [Dijkstra](#dijkstra)) and say why: grid DP needs a DAG of moves.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-2d', note: 'State = (row, column) or (prefix of a, prefix of b). Transition from the last move or the last items; base = first row/column or empty prefixes; order from the dependency arrows.' },
    { pattern: 'matrix-traversal', note: 'Grid conventions, bounds and sentinel borders; a grid with right/down moves is a DAG, with four-way moves a general graph.' },
    { pattern: 'dp-subsequence', note: 'Two-sequence tables (LCS, edit distance) have the same shape and loop order as grid DP; [String DP](#string-dp) covers them in depth.' },
    { pattern: 'shortest-path', note: 'Minimum path sum is a shortest path in the DAG of right/down moves; with cycles (four directions) use Dijkstra.' },
    { pattern: 'monotonic-stack', note: 'Maximal square is a DP, but maximal rectangle is a histogram per row solved with a monotonic stack.' },
  ],

  // K — problems
  problems: [
    {
      id: 'dp-2d/unique-paths', title: 'Unique paths', level: 'beginner', patterns: ['dp-2d'],
      statement: [{ t: 'p', text: 'A robot starts in the top-left cell of an $R × C$ grid and can only move right or down. Return the number of different paths to the bottom-right cell. Use $O(C)$ extra space.' }],
      examples: [
        { input: 'R = 3, C = 7', output: '28' },
        { input: 'R = 3, C = 2', output: '3', explanation: 'right-down-down, down-right-down, down-down-right.' },
      ],
      constraints: ['$1 ≤ R, C ≤ 100$'],
      hints: [
        'How can a path enter cell $(r, c)$? Only from above or from the left.',
        '$f(r, c) = f(r − 1, c) + f(r, c − 1)$, with the top row and left column all 1.',
        'Row $r$ only needs row $r − 1$: one array updated left to right, `f[c] += f[c - 1]`.',
      ],
      bruteForce: {
        idea: 'Enumerate every path recursively: try down and right from each cell.',
        code: `def unique_paths(R, C):
    def go(r, c):
        if r == R - 1 and c == C - 1:
            return 1
        total = 0
        if r + 1 < R:
            total += go(r + 1, c)
        if c + 1 < C:
            total += go(r, c + 1)
        return total
    return go(0, 0)`,
        time: '$Θ(C(R + C − 2, R − 1))$: one leaf per path', space: '$O(R + C)$ stack',
      },
      optimized: {
        idea: 'Tabulate the counts row by row in one array.',
        code: `def unique_paths(R, C):
    f = [1] * C                            # row 0: one path to each cell
    for _ in range(1, R):
        for c in range(1, C):
            f[c] += f[c - 1]               # above (old f[c]) + left (new f[c - 1])
    return f[C - 1]`,
        time: '$O(R · C)$', space: '$O(C)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Group the paths into $(r, c)$ by their last move: from above or from the left. The groups are disjoint, cover every path, and are in bijection with the paths into $(r − 1, c)$ and $(r, c − 1)$ (drop or append the last move), so $f(r, c)$ is the sum. The top row and left column have exactly one path each. **In place:** before the update, `f[c]` holds $f(r − 1, c)$, and `f[c - 1]` was already updated to $f(r, c − 1)$, so after it `f[c]` $= f(r, c)$; `f[0]` stays 1. By induction over rows, after the last row `f[C - 1]` $= f(R − 1, C − 1)$, which also equals $C(R + C − 2, R − 1)$.' },
      ],
      tests: [
        { input: 'unique_paths(3, 7)', expected: '28' },
        { input: 'unique_paths(3, 2)', expected: '3' },
        { input: 'unique_paths(1, 1)', expected: '1' },
        { input: 'unique_paths(1, 9), unique_paths(9, 1)', expected: '(1, 1)' },
        { input: 'unique_paths(7, 7)', expected: '924' },
      ],
    },
    {
      id: 'dp-2d/unique-paths-obstacles', title: 'Unique paths with obstacles', level: 'easy', patterns: ['dp-2d'],
      statement: [{ t: 'p', text: 'Same robot, but `grid[r][c] == 1` marks an obstacle the robot cannot enter (0 is free). Return the number of paths from the top-left to the bottom-right cell.' }],
      examples: [
        { input: 'grid = [[0, 0, 0], [0, 1, 0], [0, 0, 0]]', output: '2' },
        { input: 'grid = [[0, 1], [0, 0]]', output: '1' },
        { input: 'grid = [[1]]', output: '0', explanation: 'The start is blocked.' },
      ],
      constraints: ['$1 ≤ R, C ≤ 100$', '`grid[r][c]` is 0 or 1'],
      hints: [
        'An obstacle cell has 0 paths into it; everything else is the usual sum.',
        'Careful with the top row and left column: after an obstacle they are 0, not 1.',
        'One array: `f[c] = 0` on an obstacle, else `f[c] += f[c - 1]` (for $c > 0$). Start with `f[0] = 1` before row 0 and let row 0 use the same rule.',
      ],
      bruteForce: {
        idea: 'Recursive enumeration that refuses to enter obstacles.',
        code: `def unique_paths_with_obstacles(grid):
    R, C = len(grid), len(grid[0])
    def go(r, c):
        if r >= R or c >= C or grid[r][c] == 1:
            return 0
        if r == R - 1 and c == C - 1:
            return 1
        return go(r + 1, c) + go(r, c + 1)
    return go(0, 0)`,
        time: 'exponential: up to $C(R + C − 2, R − 1)$ leaves', space: '$O(R + C)$ stack',
      },
      optimized: {
        idea: 'One row; obstacles force 0; the seed `f[0] = 1` makes row 0 an ordinary row.',
        code: `def unique_paths_with_obstacles(grid):
    C = len(grid[0])
    f = [0] * C
    f[0] = 1                               # one way to "arrive" at the start
    for row in grid:
        for c in range(C):
            if row[c] == 1:
                f[c] = 0
            elif c > 0:
                f[c] += f[c - 1]
    return f[C - 1]`,
        time: '$O(R · C)$', space: '$O(C)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Same last-move decomposition as unique paths, with $f = 0$ on obstacles because no path ends in one. **Invariant:** after processing row $r$, `f[c]` = number of obstacle-free paths from the start to $(r, c)$. For row 0, the seed 1 plays the role of "the cell above the start": `f[0]` stays 1 unless the start is blocked, and each later cell gets its left neighbour\'s count (0 after an obstacle). For later rows, `f[c]` holds the count above and `f[c - 1]` the new count to the left. Column 0 is never added to, so it keeps the count from above (or becomes 0 at an obstacle), which is right because it can only be entered from above.' },
      ],
      tests: [
        { input: 'unique_paths_with_obstacles([[0, 0, 0], [0, 1, 0], [0, 0, 0]])', expected: '2' },
        { input: 'unique_paths_with_obstacles([[0, 1], [0, 0]])', expected: '1' },
        { input: 'unique_paths_with_obstacles([[1]])', expected: '0' },
        { input: 'unique_paths_with_obstacles([[0, 0], [0, 1]])', expected: '0' },
        { input: 'unique_paths_with_obstacles([[0, 0, 1, 0]])', expected: '0' },
        { input: 'unique_paths_with_obstacles([[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0]])', expected: '3' },
      ],
    },
    {
      id: 'dp-2d/min-path-sum', title: 'Minimum path sum, with the path', level: 'medium', patterns: ['dp-2d'],
      statement: [{ t: 'p', text: 'Given an $R × C$ grid of non-negative integers, return `(cost, moves)`: the minimum sum of a right/down path from the top-left to the bottom-right cell (both included), and the moves of one such path as a string of `"R"` and `"D"`. On ties prefer `"D"` as the **last** move (walk back preferring up).' }],
      examples: [
        { input: 'grid = [[1, 3, 1], [1, 5, 1], [4, 2, 1]]', output: '(7, "RRDD")' },
        { input: 'grid = [[1, 2, 3], [4, 5, 6]]', output: '(12, "RRD")' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$', '$0 ≤$ `grid[r][c]` $≤ 100$'],
      hints: [
        '$best(r, c) = g[r][c] + min(best(r − 1, c), best(r, c − 1))$, neighbours outside the grid count as $∞$.',
        'Keep the full table: the path is found by walking back from the corner.',
        'At $(r, c)$, step to the neighbour with the smaller $best$; record the move you undid, then reverse the string.',
      ],
      bruteForce: {
        idea: 'Enumerate all paths with their move strings; keep the cheapest, breaking ties by the required rule (compare reversed move strings, preferring "D" latest).',
        code: `def min_path_sum(grid):
    R, C = len(grid), len(grid[0])
    best = None
    def go(r, c, cost, moves):
        nonlocal best
        cost += grid[r][c]
        if r == R - 1 and c == C - 1:
            key = (cost, moves[::-1].replace('D', '0').replace('R', '1'))
            if best is None or key < best[0]:
                best = (key, cost, moves)
            return
        if c + 1 < C:
            go(r, c + 1, cost, moves + 'R')
        if r + 1 < R:
            go(r + 1, c, cost, moves + 'D')
    go(0, 0, 0, '')
    return best[1], best[2]`,
        time: 'exponential in $R + C$', space: '$O(R + C)$',
      },
      optimized: {
        idea: 'Fill the table with a sentinel border, then walk back from the corner preferring up on ties.',
        code: `def min_path_sum(grid):
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    best = [[INF] * (C + 1) for _ in range(R + 1)]
    best[0][1] = 0
    for r in range(R):
        for c in range(C):
            best[r + 1][c + 1] = grid[r][c] + min(best[r][c + 1], best[r + 1][c])
    moves = []
    r, c = R, C                            # table coordinates of the corner
    while (r, c) != (1, 1):
        if best[r - 1][c] <= best[r][c - 1]:
            moves.append('D')
            r -= 1
        else:
            moves.append('R')
            c -= 1
    return best[R][C], ''.join(reversed(moves))`,
        time: '$O(R · C)$', space: '$O(R · C)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Value:** cut and paste: the prefix of an optimal path up to its second-to-last cell is optimal for that cell, so the table recurrence is exact (deep dive). **Path:** at table cell $(r, c)$, $best[r][c] = g + min(above, left)$, so the neighbour with the smaller value (up on ties) is one the minimum came from, and an optimal path into it, extended by this move, is optimal here. The border values are $∞$, so the walk never leaves the grid, and on reaching $(1, 1)$ (the start) it stops. **Tie rule:** walking back from the corner records the moves last to first; preferring up whenever it is optimal makes the reversed move string the smallest with "D" < "R" among optimal paths, greedily from the last move: at each step back, "D" is chosen exactly when some optimal path ends (from here) with it. The brute force applies the same rule by comparing reversed strings.' },
      ],
      tests: [
        { input: 'min_path_sum([[1, 3, 1], [1, 5, 1], [4, 2, 1]])', expected: "(7, 'RRDD')" },
        { input: 'min_path_sum([[1, 2, 3], [4, 5, 6]])', expected: "(12, 'RRD')" },
        { input: 'min_path_sum([[0]])', expected: "(0, '')" },
        { input: 'min_path_sum([[1, 1], [1, 1]])', expected: "(3, 'RD')" },
        { input: 'min_path_sum([[5], [1], [2]])', expected: "(8, 'DD')" },
      ],
    },
    {
      id: 'dp-2d/maximal-square', title: 'Maximal square', level: 'medium', patterns: ['dp-2d', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'Given an $R × C$ matrix of characters `"0"` and `"1"`, return the area of the largest square containing only `"1"`s.' }],
      examples: [
        { input: 'matrix = [["1","0","1","0","0"], ["1","0","1","1","1"], ["1","1","1","1","1"], ["1","0","0","1","0"]]', output: '4' },
        { input: 'matrix = [["0","1"], ["1","0"]]', output: '1' },
        { input: 'matrix = [["0"]]', output: '0' },
      ],
      constraints: ['$1 ≤ R, C ≤ 300$'],
      hints: [
        'Fix the bottom-right corner of the square. What is the largest square ending there?',
        'It is limited by the largest squares ending above, to the left and diagonally above-left.',
        '$side = 1 + min(above, left, diagonal)$ for a "1"; keep one row plus the old diagonal value.',
      ],
      bruteForce: {
        idea: 'For every top-left corner, grow the square while its new bottom row and right column are all "1".',
        code: `def maximal_square(matrix):
    R, C = len(matrix), len(matrix[0])
    best = 0
    for r in range(R):
        for c in range(C):
            k = 0
            while r + k < R and c + k < C and \\
                    all(matrix[r + k][c + j] == '1' for j in range(k + 1)) and \\
                    all(matrix[r + i][c + k] == '1' for i in range(k + 1)):
                k += 1
            best = max(best, k)
    return best * best`,
        time: '$O(R · C · min(R, C)²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'side(r, c) = 1 + min of three neighbours, in one row plus a diagonal variable.',
        code: `def maximal_square(matrix):
    C = len(matrix[0])
    side = [0] * (C + 1)
    best = 0
    for row in matrix:
        diag = 0
        for c in range(1, C + 1):
            above = side[c]
            if row[c - 1] == '1':
                side[c] = 1 + min(above, side[c - 1], diag)
                best = max(best, side[c])
            else:
                side[c] = 0
            diag = above
    return best * best`,
        time: '$O(R · C)$', space: '$O(C)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The deep dive proves $side(r, c) = 1 + min(side(r − 1, c), side(r, c − 1), side(r − 1, c − 1))$ in both directions: the three smaller squares cover the bigger one except its corner, and any square ending at $(r, c)$ contains three squares one smaller ending at the neighbours. Every square has a bottom-right corner, so the maximum over all cells is the answer. **Rolling:** when `side[c]` is updated, it still holds the cell above, `side[c - 1]` holds the new left cell, and `diag` holds the old `side[c - 1]`, i.e. the above-left cell, saved one step earlier. The brute force grows a square from each top-left corner as long as the new row and column are all "1", which finds the largest square at each corner.' },
      ],
      tests: [
        { input: 'maximal_square([list("10100"), list("10111"), list("11111"), list("10010")])', expected: '4' },
        { input: 'maximal_square([["0", "1"], ["1", "0"]])', expected: '1' },
        { input: 'maximal_square([["0"]])', expected: '0' },
        { input: 'maximal_square([list("1111"), list("1111"), list("1111")])', expected: '9' },
        { input: 'maximal_square([list("0111"), list("1111"), list("1111"), list("0111")])', expected: '9' },
      ],
    },
    {
      id: 'dp-2d/dungeon-game', title: 'Dungeon game', level: 'hard', patterns: ['dp-2d'],
      statement: [
        { t: 'p', text: 'A knight starts at the top-left cell of an $R × C$ dungeon and moves only right or down to the bottom-right cell. Entering a cell adds `dungeon[r][c]` to his health (both the first and last cells count). His health must stay **at least 1** at all times. Return the minimum initial health.' },
        { t: 'p', text: 'Explain why a forward DP over "the best path so far" does not work.' },
      ],
      examples: [
        { input: 'dungeon = [[-2, -3, 3], [-5, -10, 1], [10, 30, -5]]', output: '7' },
        { input: 'dungeon = [[0]]', output: '1' },
        { input: 'dungeon = [[1, -3, 3], [0, -2, 0], [-3, -3, -3]]', output: '3' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$', '$−1000 ≤$ `dungeon[r][c]` $≤ 1000$'],
      hints: [
        'Going forward, a partial path has a current sum and a lowest point. Can you always tell which of two partial paths is better without knowing the future?',
        'Going backwards, define $need(r, c)$ = minimum health on entering $(r, c)$ to finish alive. It depends only on the cells after it.',
        '$need(r, c) = max(1, min(need(r + 1, c), need(r, c + 1)) − dungeon[r][c])$, with 1 just past the end and $∞$ outside.',
      ],
      bruteForce: {
        idea: 'Try every path; a path needs $max(1, 1 − lowest prefix sum)$; take the minimum.',
        code: `def calculate_minimum_hp(dungeon):
    R, C = len(dungeon), len(dungeon[0])
    best = float('inf')
    def go(r, c, total, lowest):
        nonlocal best
        total += dungeon[r][c]
        lowest = min(lowest, total)
        if r == R - 1 and c == C - 1:
            best = min(best, max(1, 1 - lowest))
            return
        if r + 1 < R:
            go(r + 1, c, total, lowest)
        if c + 1 < C:
            go(r, c + 1, total, lowest)
    go(0, 0, 0, 0)
    return best`,
        time: 'exponential: one call per path', space: '$O(R + C)$',
      },
      optimized: {
        idea: 'Backward DP over the minimum entering health, in one row filled right to left, rows bottom to top.',
        code: `def calculate_minimum_hp(dungeon):
    R, C = len(dungeon), len(dungeon[0])
    INF = float('inf')
    need = [INF] * (C + 1)                 # need[c] for the row below; need[C] = outside
    need[C - 1] = 1                        # just below the princess: alive
    for r in range(R - 1, -1, -1):
        for c in range(C - 1, -1, -1):
            nxt = min(need[c], need[c + 1])     # below (old row) and right (new row)
            need[c] = max(1, nxt - dungeon[r][c])
        need[C] = INF
    return need[0]`,
        time: '$O(R · C)$', space: '$O(C)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Why not forward:** a partial path is a pair (current sum, lowest point), and which pair is better depends on the rest of the path: on `[[1, -3, 3], [0, -2, 0], [-3, -3, -3]]` keeping the higher lowest point at $(1, 2)$ answers 5 where 3 is possible (listing 4 shows that keeping the larger sum fails too). **Backward correctness:** with health $h$ on entering $(r, c)$, he is alive after the cell iff $h + d ≥ 1$, and can finish iff additionally $h + d ≥$ the requirement of the next cell he picks; he picks the smaller one. So the least feasible $h$ is $max(1, min(next)) − d$, and since he must be alive on entering, at least 1: that is the recurrence (note $max(1, min(next) − d)$ equals $max(1 − d, min(next) − d, 1)$ and $min(next) ≥ 1$ makes the $1 − d$ term redundant). More health is never worse, so the single threshold summarizes the future completely. **Rolling:** processing row $r$ right to left, `need[c]` holds the row below until it is overwritten and `need[c + 1]` already holds row $r$; before the first row, `need[C - 1] = 1` acts as the cell below the princess. After each row `need[C]` is reset to $∞$ (it is outside the grid).' },
      ],
      tests: [
        { input: 'calculate_minimum_hp([[-2, -3, 3], [-5, -10, 1], [10, 30, -5]])', expected: '7' },
        { input: 'calculate_minimum_hp([[0]])', expected: '1' },
        { input: 'calculate_minimum_hp([[1, -3, 3], [0, -2, 0], [-3, -3, -3]])', expected: '3' },
        { input: 'calculate_minimum_hp([[100]])', expected: '1' },
        { input: 'calculate_minimum_hp([[0, -5], [-1, 0]])', expected: '2' },
        { input: 'calculate_minimum_hp([[3, -20, 30], [-3, 4, 0]])', expected: '1' },
      ],
    },
    {
      id: 'dp-2d/cherry-pickup-ii', title: 'Cherry pickup II: two robots moving down', level: 'interview', patterns: ['dp-2d'],
      statement: [
        { t: 'p', text: 'An $R × C$ grid holds cherry counts. Robot A starts at $(0, 0)$, robot B at $(0, C − 1)$. In each step both move to the next row, each to column $c − 1$, $c$ or $c + 1$ (staying inside the grid). Each robot collects the cherries of the cells it visits; if both are on the same cell, its cherries are collected once. Both must reach the bottom row. Return the maximum total.' },
        { t: 'p', text: 'Explain the state, why one robot at a time does not work, and the complexity.' },
      ],
      examples: [
        { input: 'grid = [[3, 1, 1], [2, 5, 1], [1, 5, 5], [2, 1, 1]]', output: '24', explanation: 'A: 3, 2, 5, 2. B: 1, 5, 5, 1.' },
        { input: 'grid = [[1, 0, 0, 0, 0, 0, 1], [2, 0, 0, 0, 0, 3, 0], [2, 0, 9, 0, 0, 0, 0], [0, 3, 0, 5, 4, 0, 0], [1, 0, 2, 3, 0, 0, 6]]', output: '28' },
      ],
      constraints: ['$2 ≤ R, C ≤ 70$', '$0 ≤$ `grid[r][c]` $≤ 100$'],
      hints: [
        'Both robots are always on the same row. What do you need to know about the present to plan the future?',
        'State $(r, c₁, c₂)$: the best total from row $r$ downward with the robots at columns $c₁$ and $c₂$.',
        'Nine move combinations per state; count a shared cell once. Roll over rows: two $C × C$ layers.',
      ],
      bruteForce: {
        idea: 'Recursively try all 9 move pairs at every row.',
        code: `def cherry_pickup(grid):
    R, C = len(grid), len(grid[0])
    def go(r, a, b):
        if not (0 <= a < C and 0 <= b < C):
            return float('-inf')
        here = grid[r][a] + (grid[r][b] if a != b else 0)
        if r == R - 1:
            return here
        return here + max(go(r + 1, a + da, b + db)
                          for da in (-1, 0, 1) for db in (-1, 0, 1))
    return go(0, 0, C - 1)`,
        time: '$O(9^R)$', space: '$O(R)$ stack',
      },
      optimized: {
        idea: 'Bottom-up over rows with a $C × C$ layer of best totals for each pair of columns.',
        code: `def cherry_pickup(grid):
    R, C = len(grid), len(grid[0])
    NEG = float('-inf')
    below = [[NEG] * C for _ in range(C)]
    for r in range(R - 1, -1, -1):
        cur = [[NEG] * C for _ in range(C)]
        for a in range(C):
            for b in range(C):
                here = grid[r][a] + (grid[r][b] if a != b else 0)
                if r == R - 1:
                    cur[a][b] = here
                    continue
                nxt = NEG
                for na in (a - 1, a, a + 1):
                    for nb in (b - 1, b, b + 1):
                        if 0 <= na < C and 0 <= nb < C:
                            nxt = max(nxt, below[na][nb])
                cur[a][b] = here + nxt
        below = cur
    return below[0][C - 1]`,
        time: '$O(R · C² · 9)$', space: '$O(C²)$',
      },
      whyItWorks: [
        { t: 'p', text: '**One at a time fails** for the same reason as cherry pickup: a robot that takes the best path for itself can take cherries the other would have collected anyway, while leaving cherries nobody reaches; the pair must be planned jointly. **State:** both robots move down one row per step, so after $r$ steps they are both on row $r$, and the future depends only on $(r, c₁, c₂)$: the cherries above are already counted and cannot be counted again (the robots never return to a row). **Recurrence:** the value of a state is the cherries of the two current cells (once if shared) plus the best of the 9 successor states, the standard optimal-substructure argument. The order is rows from the bottom up; each layer reads only the layer below, so two layers suffice. Every state is reachable from some start only if $c₁ ≤ r$ and $c₂ ≥ C − 1 − r$; unreachable states are computed but never read from the start, so they do no harm.' },
      ],
      tests: [
        { input: 'cherry_pickup([[3, 1, 1], [2, 5, 1], [1, 5, 5], [2, 1, 1]])', expected: '24' },
        { input: 'cherry_pickup([[1, 0, 0, 0, 0, 0, 1], [2, 0, 0, 0, 0, 3, 0], [2, 0, 9, 0, 0, 0, 0], [0, 3, 0, 5, 4, 0, 0], [1, 0, 2, 3, 0, 0, 6]])', expected: '28' },
        { input: 'cherry_pickup([[1, 1], [1, 1]])', expected: '4' },
        { input: 'cherry_pickup([[0, 5, 0], [0, 9, 0]])', expected: '9' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-state', prompt: [{ t: 'p', text: 'For unique paths, which decision splits the paths into $(r, c)$ into the two groups the recurrence adds?' }], options: [
        { text: 'The last move: from above or from the left', correct: true, why: 'Disjoint, exhaustive, and each group is in bijection with the paths into one neighbour.' },
        { text: 'The first move: right or down', correct: false, why: 'That also splits the paths, but into paths from $(0, 1)$ and $(1, 0)$ to $(r, c)$: a different state (paths from a cell to a target), not $f(r − 1, c)$ and $f(r, c − 1)$.' },
        { text: 'Whether the path passes the diagonal', correct: false, why: 'Not a clean split into smaller instances of the same state.' },
        { text: 'The number of right moves', correct: false, why: 'Every path into $(r, c)$ has exactly $c$ right moves; it does not split anything.' },
      ] },
      { type: 'truefalse', id: 'kc-obstacle-row', prompt: [{ t: 'p', text: 'With obstacles, the cells of the top row can still all be initialized to 1, because there is only one way to move along a row.' }], answer: false, why: 'Cells to the right of an obstacle in the top row are unreachable: 0 paths, not 1.' },
      { type: 'mcq', id: 'kc-order', prompt: [{ t: 'p', text: 'Cell $(r, c)$ reads $(r + 1, c)$ and $(r, c + 1)$. Which loop order is valid?' }], options: [
        { text: 'Rows from $R − 1$ down to 0, columns from $C − 1$ down to 0', correct: true, why: 'Both dependencies (below and right) are finished first.' },
        { text: 'Rows from 0 up, columns from 0 up', correct: false, why: 'The cell below has not been computed yet.' },
        { text: 'Rows from $R − 1$ down to 0, columns from 0 up', correct: false, why: 'The cell to the right in the same row is not finished.' },
        { text: 'Anti-diagonals with $r + c$ increasing', correct: false, why: 'Dependencies have larger $r + c$; diagonals must go in decreasing order.' },
      ] },
      { type: 'short', id: 'kc-square', prompt: [{ t: 'p', text: 'In maximal square, a "1" cell has neighbours with sides 3 (above), 2 (left) and 4 (diagonal). What is its side?' }], accept: ['3'], why: '$1 + min(3, 2, 4) = 3$: the left neighbour limits it.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-dungeon', prompt: [{ t: 'p', text: 'Why does the dungeon game DP run from the bottom-right corner?' }], options: [
        { text: 'The future from a cell is summarized by one number (minimum entering health), while the past needs two incomparable numbers', correct: true, why: 'Forward, a partial path is (sum, lowest point); no rule for keeping one pair per cell is always right (5 instead of 3 on the counterexample).' },
        { text: 'Because the princess is in the bottom-right', correct: false, why: 'The target position does not decide the direction; minimum path sum works both ways.' },
        { text: 'Because the values can be negative', correct: false, why: 'Negative values alone are fine (minimum path sum with negatives works forward); the threshold structure is the issue.' },
        { text: 'Forward works too, it is just slower', correct: false, why: 'Forward with one value per cell gives wrong answers, not slow ones.' },
      ] },
      { type: 'mcq', id: 'mcq-rolling', prompt: [{ t: 'p', text: 'Unique paths in one array with `f[c] += f[c - 1]`, columns left to right. What do `f[c]` and `f[c - 1]` hold just before the update in row $r$?' }], options: [
        { text: '`f[c]` = cell above (row $r − 1$), `f[c - 1]` = cell to the left (row $r$)', correct: true, why: '`f[c]` has not been touched in this pass; `f[c - 1]` was just updated.' },
        { text: 'Both hold row $r − 1$', correct: false, why: 'That would be the case going right to left (Pascal), which gives a different recurrence.' },
        { text: 'Both hold row $r$', correct: false, why: '`f[c]` is about to be computed; it still holds the old value.' },
        { text: '`f[c]` = left, `f[c - 1]` = above', correct: false, why: 'Swapped: index $c − 1$ is the left column.' },
      ] },
      { type: 'complexity', id: 'cx-cherry', prompt: [{ t: 'p', text: 'Cherry pickup with two walkers moving in lockstep on an $n × n$ grid, state $(t, r₁, r₂)$ with 4 move combinations. Time:' }], options: [
        { text: '$O(n³)$', correct: true, why: '$2n − 1$ values of $t$ × $n$ × $n$ rows, constant work each.' },
        { text: '$O(n⁴)$', correct: false, why: 'That would be storing both full positions $(r₁, c₁, r₂, c₂)$; lockstep makes the columns follow from $t$.' },
        { text: '$O(n²)$', correct: false, why: 'Two walkers need two row coordinates per diagonal.' },
        { text: '$O(4^n)$', correct: false, why: 'That is enumerating move sequences; the DP shares states.' },
      ] },
      { type: 'mcq', id: 'mcq-four-dir', prompt: [{ t: 'p', text: 'A robot may move up, down, left or right; each cell has a non-negative cost. Which method finds the cheapest path?' }], options: [
        { text: 'Dijkstra on the grid graph', correct: true, why: 'Four-way moves create cycles, so there is no DP order; non-negative weights call for Dijkstra.' },
        { text: 'Row-major grid DP reading all four neighbours', correct: false, why: 'The cells below and to the right are not final when read: wrong answers.' },
        { text: 'Two passes of grid DP (top-left then bottom-right)', correct: false, why: 'Paths can snake back and forth many times; a fixed number of passes is not enough in general.' },
        { text: 'BFS', correct: false, why: 'BFS minimizes the number of moves, not the sum of different costs.' },
      ] },
      { type: 'trace', id: 'trace-lcs', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def f(a, b):
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    return L[-1]

print(f("ab", "bab"))`, answer: '[0, 1, 1, 2]', why: 'The last row holds the LCS length of the whole of "ab" against each prefix of "bab": "" → 0, "b" → 1, "ba" → 1 (either "a" or "b", not both, because their order differs), "bab" → 2 ("ab").' },
      { type: 'truefalse', id: 'tf-square-rect', prompt: [{ t: 'p', text: 'The maximal-square recurrence also finds the largest all-1 rectangle if you track width and height separately with the same min rule.' }], answer: false, why: 'A rectangle is not determined by one number per corner: the widest and the tallest rectangles ending at a cell can be different shapes, and combining neighbours\' maxima loses that. The standard method is a histogram per row with a monotonic stack.' },
    ],
    conceptual: [
      { id: 'con-order', question: 'Explain how to derive a valid loop order for a two-index DP from its recurrence. Give the valid orders when a cell reads up and left, and when it reads down and right, and show what goes wrong with an invalid order.',
        modelAnswer: [
          { t: 'p', text: 'Draw an arrow from each state to the states it reads; an order is valid when every state comes after all the states its arrows point to (a topological order of the dependencies). If $(r, c)$ reads $(r − 1, c)$ and $(r, c − 1)$, row-major (rows down, columns right), column-major and anti-diagonals with increasing $r + c$ are all valid. If it reads $(r + 1, c)$ and $(r, c + 1)$, go rows up and columns left (or decreasing $r + c$). An invalid order reads entries that still hold their initial value, and Python does not complain: filling unique paths 3 × 4 bottom to top gives 1 instead of 10. For rolling arrays, the same question decides the direction of the in-place update: left to right when the update needs the new left neighbour and the old cell above.' },
        ],
        rubric: ['Dependencies first = topological order', 'Up/left: row-major, column-major, anti-diagonals', 'Down/right: reversed', 'Silent wrong answer with an invalid order, with an example', 'Rolling direction follows from the same reasoning'] },
      { id: 'con-dungeon', question: 'Why does the dungeon game have no correct forward DP with one value per cell, while minimum path sum does? What property makes the backward state work?',
        modelAnswer: [
          { t: 'p', text: 'In minimum path sum the future cost from a cell does not depend on how you got there, and the past is summarized by one comparable number (the cost so far): a cheaper prefix is always at least as good. In the dungeon game the requirement of a full path is determined by its lowest prefix sum, so a partial path must be described by two numbers, its current sum and its lowest point. Neither dominates the other: a path with a higher lowest point but a lower current sum may be better or worse depending on what follows (the counterexample `[[1, -3, 3], [0, -2, 0], [-3, -3, -3]]` gives 5 instead of 3 when keeping the higher lowest point). Backwards, the state "minimum health needed on entering $(r, c)$" is one number, and it is monotone: any health at least that value finishes. So it composes: $need = max(1, min(need of next) − g)$.' },
        ],
        rubric: ['Past needs two numbers (sum and lowest point)', 'Neither ordering of pairs is safe; counterexample', 'Future is one monotone threshold', 'States the backward recurrence', 'Contrast with minimum path sum'] },
      { id: 'con-two-walkers', question: 'In cherry pickup, why do two greedy passes fail, why does moving the two walkers in lockstep make the DP possible, and what is the state?',
        modelAnswer: [
          { t: 'p', text: 'The first greedy pass may collect cherries that the second walker could have collected anyway while making the other cherries unreachable as a set: on the 4 × 4 example the best single path takes 4 along a row and leaves two cherries that no single right/down path can both reach, giving 5 instead of 6. The two paths must be chosen jointly. A joint DP needs to know when both walkers are on the same cell (to count it once). If the walkers move one step each per stage, after $t$ steps both are on the anti-diagonal $r + c = t$, and they can only share a cell at the same $t$. So the state $(t, r₁, r₂)$ determines both positions, the "same cell" test is $r₁ = r₂$, and each state has 4 successors: $O(n³)$ in total.' },
        ],
        rubric: ['Concrete failure of two greedy passes', 'Return trip = second forward path', 'Lockstep: same t ⇒ same diagonal', 'State (t, r1, r2), shared cell counted once', 'O(n³)'] },
    ],
    codingExercises: [
      { id: 'ex-falling', prompt: [{ t: 'p', text: 'Write `min_falling_path_sum(matrix)`: an $n × n$ matrix; a falling path starts at any cell of the first row and moves to the next row at column $c − 1$, $c$ or $c + 1$. Return the minimum sum of a falling path. $O(n²)$ time, $O(n)$ extra space.' }],
        starterCode: `def min_falling_path_sum(matrix):
    # your code here
    pass`,
        solution: `def min_falling_path_sum(matrix):
    n = len(matrix)
    prev = list(matrix[0])
    for r in range(1, n):
        cur = [0] * n
        for c in range(n):
            best = prev[c]
            if c > 0:
                best = min(best, prev[c - 1])
            if c + 1 < n:
                best = min(best, prev[c + 1])
            cur[c] = matrix[r][c] + best
        prev = cur                         # a new row: cur[c] must not overwrite prev[c - 1] early
    return min(prev)`,
        tests: [
          { input: 'min_falling_path_sum([[2, 1, 3], [6, 5, 4], [7, 8, 9]])', expected: '13' },
          { input: 'min_falling_path_sum([[-19, 57], [-40, -5]])', expected: '-59' },
          { input: 'min_falling_path_sum([[7]])', expected: '7' },
          { input: 'min_falling_path_sum([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', expected: '12' },
        ] },
      { id: 'ex-count-squares', prompt: [{ t: 'p', text: 'Write `count_squares(matrix)`: the number of square submatrices (of any size) containing only 1s, for a 0/1 integer matrix.' }],
        starterCode: `def count_squares(matrix):
    # your code here
    pass`,
        solution: `def count_squares(matrix):
    R, C = len(matrix), len(matrix[0])
    side = [[0] * (C + 1) for _ in range(R + 1)]
    total = 0
    for r in range(R):
        for c in range(C):
            if matrix[r][c] == 1:
                side[r + 1][c + 1] = 1 + min(side[r][c + 1], side[r + 1][c], side[r][c])
                total += side[r + 1][c + 1]    # squares of sizes 1 .. side end here
    return total`,
        tests: [
          { input: 'count_squares([[0, 1, 1, 1], [1, 1, 1, 1], [0, 1, 1, 1]])', expected: '15' },
          { input: 'count_squares([[1, 0, 1], [1, 1, 0], [1, 1, 0]])', expected: '7' },
          { input: 'count_squares([[0]])', expected: '0' },
          { input: 'count_squares([[1, 1], [1, 1]])', expected: '5' },
        ] },
      { id: 'ex-paths-mod-k', prompt: [{ t: 'p', text: 'Write `paths_divisible(grid, k)`: the number of right/down paths from the top-left to the bottom-right cell whose sum of visited values is divisible by `k`, modulo $10⁹ + 7$. Hint: the cell alone is not enough state; add the sum modulo $k$.' }],
        starterCode: `def paths_divisible(grid, k):
    # your code here
    pass`,
        solution: `def paths_divisible(grid, k):
    MOD = 10**9 + 7
    R, C = len(grid), len(grid[0])
    # ways[r][c][m] = paths to (r, c) whose sum is m modulo k
    ways = [[[0] * k for _ in range(C)] for _ in range(R)]
    ways[0][0][grid[0][0] % k] = 1
    for r in range(R):
        for c in range(C):
            if r == 0 and c == 0:
                continue
            v = grid[r][c]
            for m in range(k):
                total = 0
                if r > 0:
                    total += ways[r - 1][c][m]
                if c > 0:
                    total += ways[r][c - 1][m]
                ways[r][c][(m + v) % k] = (ways[r][c][(m + v) % k] + total) % MOD
    return ways[R - 1][C - 1][0]`,
        tests: [
          { input: 'paths_divisible([[5, 2, 4], [3, 0, 5], [0, 7, 2]], 3)', expected: '2' },
          { input: 'paths_divisible([[0, 0]], 5)', expected: '1' },
          { input: 'paths_divisible([[7, 3, 4, 9], [2, 3, 6, 2], [2, 3, 7, 0]], 1)', expected: '10' },
          { input: 'paths_divisible([[1, 1], [1, 1]], 2)', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'dp-2d/cherry-pickup', title: 'Cherry pickup: there and back', level: 'hard', patterns: ['dp-2d'],
      statement: [
        { t: 'p', text: 'An $n × n$ grid has cells 1 (a cherry), 0 (empty) and −1 (a thorn, impassable). Walk from $(0, 0)$ to $(n − 1, n − 1)$ moving only right or down through non-thorn cells, then back to $(0, 0)$ moving only left or up. A cherry is picked the first time its cell is visited. Return the maximum number of cherries, or 0 if $(n − 1, n − 1)$ cannot be reached.' },
        { t: 'p', text: 'Explain why two greedy passes fail, how to turn the round trip into two forward walkers, why moving them in lockstep lets you detect a shared cell, and the complexity.' },
      ],
      examples: [
        { input: 'grid = [[0, 1, -1], [1, 0, -1], [1, 1, 1]]', output: '5' },
        { input: 'grid = [[1, 1, -1], [1, -1, 1], [-1, 1, 1]]', output: '0', explanation: 'The corner is unreachable.' },
        { input: 'grid = [[0, 0, 1, 0], [1, 1, 1, 1], [0, 1, 0, 0], [0, 0, 0, 0]]', output: '6', explanation: 'Two greedy passes get 5.' },
      ],
      constraints: ['$1 ≤ n ≤ 50$', '`grid[0][0]` and `grid[n − 1][n − 1]` are not −1'],
      hints: [
        'Reverse the return trip: it is a second right/down path from $(0, 0)$ to $(n − 1, n − 1)$.',
        'Move both walkers one step at a time. After $t$ steps, each is on the diagonal $r + c = t$, so a state $(t, r₁, r₂)$ fixes both cells.',
        'Value of a state: best cherries collected from here to the end. Cherries of the two current cells (once if $r₁ = r₂$), plus the best of 4 successors; thorns and out-of-grid cells are $−∞$. Answer $max(0, f(0, 0, 0))$.',
      ],
      bruteForce: {
        idea: 'Enumerate every forward path; for each, remove its cherries and find the best second path with a simple grid DP; keep the best total.',
        code: `def cherry_pickup(grid):
    n = len(grid)
    NEG = float('-inf')
    def best_single(g):                    # max cherries on one right/down path
        f = [[NEG] * (n + 1) for _ in range(n + 1)]
        f[0][1] = 0
        for r in range(n):
            for c in range(n):
                if g[r][c] != -1:
                    f[r + 1][c + 1] = g[r][c] + max(f[r][c + 1], f[r + 1][c])
        return f[n][n]
    best = 0
    def go(r, c, cells):
        nonlocal best
        if grid[r][c] == -1:
            return
        cells.append((r, c))
        if r == n - 1 and c == n - 1:
            g = [row[:] for row in grid]
            taken = 0
            for (pr, pc) in cells:
                taken += g[pr][pc]
                g[pr][pc] = 0
            best = max(best, taken + best_single(g))
        else:
            if r + 1 < n:
                go(r + 1, c, cells)
            if c + 1 < n:
                go(r, c + 1, cells)
        cells.pop()
    go(0, 0, [])
    return best`,
        time: '$O(C(2n − 2, n − 1) · n²)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Two walkers in lockstep, state $(t, r₁, r₂)$, filled from the last diagonal backwards, one $n × n$ layer per diagonal.',
        code: `def cherry_pickup(grid):
    n = len(grid)
    NEG = float('-inf')
    last = 2 * n - 2
    nxt = None                             # layer for diagonal t + 1
    for t in range(last, -1, -1):
        cur = [[NEG] * n for _ in range(n)]
        for r1 in range(max(0, t - n + 1), min(n - 1, t) + 1):
            c1 = t - r1
            if grid[r1][c1] == -1:
                continue
            for r2 in range(r1, min(n - 1, t) + 1):     # r1 <= r2 by symmetry
                c2 = t - r2
                if grid[r2][c2] == -1:
                    continue
                here = grid[r1][c1] + (grid[r2][c2] if r1 != r2 else 0)
                if t == last:
                    cur[r1][r2] = here
                    continue
                best = NEG
                for a in (r1, r1 + 1):                  # walker 1: right or down
                    for b in (r2, r2 + 1):              # walker 2: right or down
                        if a < n and b < n:
                            lo, hi = min(a, b), max(a, b)
                            best = max(best, nxt[lo][hi])
                cur[r1][r2] = here + best
        nxt = cur
    return max(0, nxt[0][0])`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Greedy fails:** on `[[0, 0, 1, 0], [1, 1, 1, 1], [0, 1, 0, 0], [0, 0, 0, 0]]` every best single path takes the 4 cherries of row 1; the two left over, at $(0, 2)$ and $(2, 1)$, cannot both lie on one right/down path, so the total is 5, while the paths $(1,0) → (1,1) → (2,1)$ and $(0,2) → (1,2) → (1,3)$ (each extended to the corners) collect 6. **Reduction:** a round trip is a pair of right/down paths (reverse the return), and the cherries collected are those on the union of their cells. **Lockstep:** cell $(r, c)$ is visited by a right/down walker exactly after $r + c$ moves, so two walkers can share a cell only at the same step $t$; in state $(t, r₁, r₂)$ they share a cell iff $r₁ = r₂$, and counting it once there counts every cell of the union exactly once. **Recurrence:** $f(t, r₁, r₂)$ = cherries on the two current cells (once if shared) + max over the 4 move pairs of $f(t + 1, ·, ·)$; thorns and cells outside the grid are $−∞$, so infeasible pairs never win. The future depends only on the two current cells (cells on later diagonals are untouched), so optimal substructure holds. **Symmetry:** swapping the walkers gives the same value, so only $r₁ ≤ r₂$ is stored (successors are sorted before lookup). **Unreachable:** if no pair of paths exists (in particular if no single path exists), $f(0, 0, 0) = −∞$ and the answer is 0. $2n − 1$ diagonals × at most $n²/2$ pairs × 4 moves: $O(n³)$ time; one layer is kept per diagonal: $O(n²)$ space.' },
      ],
      tests: [
        { input: 'cherry_pickup([[0, 1, -1], [1, 0, -1], [1, 1, 1]])', expected: '5' },
        { input: 'cherry_pickup([[1, 1, -1], [1, -1, 1], [-1, 1, 1]])', expected: '0' },
        { input: 'cherry_pickup([[0, 0, 1, 0], [1, 1, 1, 1], [0, 1, 0, 0], [0, 0, 0, 0]])', expected: '6' },
        { input: 'cherry_pickup([[1]])', expected: '1' },
        { input: 'cherry_pickup([[1, 1, 1, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0, 1], [1, 0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 1, 1, 1]])', expected: '15' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Two-index states:** a grid cell $(r, c)$, or prefix lengths $(i, j)$ of two sequences. Transition from the **last** move or the last items; base = first row/column (grids) or empty prefixes (sequences).',
      '**Unique paths:** $f(r, c) = f(r − 1, c) + f(r, c − 1)$, borders 1; equals $C(R + C − 2, R − 1)$. Obstacles are 0, including on the base row. Plain recursion: $2f − 1$ calls (20,801,199 for 14 × 14).',
      '**Optimization:** sum → min, neutral 0 → $∞$. A **sentinel border** (table of $(R + 1) × (C + 1)$, one seed) removes special cases. **Reconstruct** by walking back to the neighbour the min came from.',
      '**Order from the arrows:** reads up/left → row-major, column-major or anti-diagonals; reads down/right → reversed. A wrong order is silent (3 × 4 bottom-up: 1 instead of 10). Four-way moves = cycles = shortest path, not DP.',
      '**One row:** `f[c]` = above (old), `f[c - 1]` = left (new): update left to right. Same time, $C$ instead of $R · C$ memory (1000 × 1000: 0.04 MB vs 40 MB), but no reconstruction.',
      '**Backwards when the past needs two numbers:** dungeon game, $need = max(1, min(next) − g)$ from the bottom-right. Forward "best lowest point" gives 5 instead of 3 on `[[1, -3, 3], [0, -2, 0], [-3, -3, -3]]`.',
      '**Maximal square:** $side = 1 + min(up, left, diag)$, proved both ways; sum of sides counts all squares. Rectangles need a histogram + monotonic stack.',
      '**Two sequences:** LCS-shaped tables over prefix pairs, $O(n · m)$; details in [String DP](#string-dp).',
      '[Advanced] **Two walkers:** plan both at once; lockstep $(t, r₁, r₂)$, shared cell when $r₁ = r₂$, $O(n³)$. Two greedy passes: 5 instead of 6.',
    ],
    complexity: [
      { operation: 'grid DP, $O(1)$ reads per cell', worst: '$Θ(R · C)$', space: '$O(R · C)$, or $O(min(R, C))$ rolled', why: 'One state per cell.' },
      { operation: 'two sequences', worst: '$Θ(n · m)$', space: '$O(n · m)$, or $O(min(n, m))$ for the value', why: 'One state per prefix pair.' },
      { operation: 'two walkers (cherry pickup)', worst: '$Θ(n³)$', space: '$O(n²)$ rolled over $t$', why: '$2n − 1$ diagonals × $n²$ row pairs × 4 moves.' },
    ],
    templates: [
      { id: 'tpl-grid', title: 'Grid DP with a sentinel border (minimum cost, right/down moves)', code: `def grid_dp(g):
    R, C = len(g), len(g[0])
    INF = float('inf')
    best = [[INF] * (C + 1) for _ in range(R + 1)]
    best[0][1] = 0                         # seed: the start costs g[0][0]
    for r in range(R):                     # reads up and left: row-major
        for c in range(C):
            best[r + 1][c + 1] = g[r][c] + min(best[r][c + 1], best[r + 1][c])
    return best[R][C]

print(grid_dp([[1, 3, 1], [1, 5, 1], [4, 2, 1]]))
# 7` },
      { id: 'tpl-backward', title: 'Backward grid DP (threshold from the end)', code: `def backward(g):
    R, C = len(g), len(g[0])
    INF = float('inf')
    need = [[INF] * (C + 1) for _ in range(R + 1)]
    need[R][C - 1] = need[R - 1][C] = 1
    for r in range(R - 1, -1, -1):         # reads down and right
        for c in range(C - 1, -1, -1):
            need[r][c] = max(1, min(need[r + 1][c], need[r][c + 1]) - g[r][c])
    return need[0][0]

print(backward([[-2, -3, 3], [-5, -10, 1], [10, 30, -5]]))
# 7` },
      { id: 'tpl-two-seq', title: 'Two-sequence table over prefixes', code: `def two_seq(a, b):
    n, m = len(a), len(b)
    T = [[0] * (m + 1) for _ in range(n + 1)]   # row 0 / column 0: empty prefix
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                T[i][j] = T[i - 1][j - 1] + 1
            else:
                T[i][j] = max(T[i - 1][j], T[i][j - 1])
    return T[n][m]

print(two_seq("ABCB", "BDCB"))
# 3` },
    ],
  },

  flashcards: [
    { id: 'fc-paths', front: 'Unique paths recurrence?', back: 'f(r, c) = f(r − 1, c) + f(r, c − 1); top row and left column 1; equals C(R + C − 2, R − 1).' },
    { id: 'fc-obstacle', front: 'Obstacles in unique paths?', back: 'Blocked cell = 0. The base row/column become 0 after an obstacle, not 1.' },
    { id: 'fc-sentinel', front: 'Why a sentinel border?', back: 'An (R + 1) × (C + 1) table with neutral border values (0 for counts, ∞ for min) and one seed makes every cell use the same rule.' },
    { id: 'fc-order', front: 'Valid orders when a cell reads up and left?', back: 'Row-major, column-major, or anti-diagonals with r + c increasing.' },
    { id: 'fc-wrong-order', front: 'What does a wrong loop order do?', back: 'Reads unfinished entries silently: 3 × 4 unique paths bottom-up gives 1 instead of 10.' },
    { id: 'fc-row', front: 'One-row grid DP: which direction?', back: 'Left to right: f[c] is the old cell above, f[c − 1] the new cell to the left.' },
    { id: 'fc-dungeon', front: 'Dungeon game recurrence?', back: 'need(r, c) = max(1, min(need below, need right) − g[r][c]), filled from the bottom-right.' },
    { id: 'fc-forward', front: 'Why not forward in the dungeon game?', back: 'A partial path needs (sum, lowest point), which are not comparable; forward gives 5 instead of 3 on [[1,−3,3],[0,−2,0],[−3,−3,−3]].' },
    { id: 'fc-square', front: 'Maximal square recurrence?', back: 'side = 1 + min(above, left, diagonal) on a 1, else 0. Answer: max side squared.' },
    { id: 'fc-two-seq', front: 'Two-sequence DP state?', back: '(i, j) = first i items of a and first j of b; row/column 0 are empty prefixes; O(n · m).' },
    { id: 'fc-cherry', front: 'Cherry pickup state?', back: '(t, r₁, r₂) with both walkers t steps in; same cell iff r₁ = r₂; O(n³).' },
    { id: 'fc-cycle', front: 'Grid with four-way moves?', back: 'Not a DP (cycles). Shortest path: BFS for unit costs, Dijkstra for non-negative costs.' },
  ],
};
