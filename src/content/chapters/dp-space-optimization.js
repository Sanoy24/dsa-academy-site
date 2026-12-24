// Chapter 73 · DP Space Optimization. Data only (schema v1).
// Builds on 2D and Grid DP (69: one row, left to right), Knapsack (70: downward for 0/1, upward for
// unbounded) and String DP (72: LCS, edit distance, distinct subsequences, interleaving). This chapter
// is about the general method: read the stencil, keep only what is still read, choose the direction,
// keep the diagonal in a temporary, and know when compression is impossible.
// Counterexamples (all run): aliasing `prev = cur` gives LCS("ab", "bb") = 2 (answer 1); a one-row
// LCS without the diagonal temp gives LCS("a", "aa") = 2; a rolled edit distance that forgets
// cur[0] = i gives d("ab", "b") = 0; distinct subsequences left to right counts "aa" in "a" once.
// Measured (CPython 3.13.5, random ACGT): LCS 4000 × 4000 full table 240 MB vs two rows 0.20 MB vs
// one row 0.14 MB, same time (3.3 / 3.1 / 3.4 s); 2000 × 2000: 56 MB vs choice bytes 4.1 MB vs
// Hirschberg 0.19 MB (0.93 s vs 0.97 s).
// Problems avoided (used in 64–72): unique paths, min path sum, maximal square, Pascal rows, knapsack
// family, ones and zeroes, stay in place, distinct subsequences / wildcard as problems.

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const A = (values, highlight = []) => ({ kind: 'array', values, highlight });

export default {
  schemaVersion: 1,
  id: 'dp-space-optimization',

  // A — objectives
  objectives: [
    'Read a DP\'s **stencil** (which cells each cell reads) and keep only the rows or values the rest of the computation still reads.',
    'Roll a two-index table into **two rows**, then into **one row**, and avoid the two classic bugs: aliasing the rows and forgetting the border cell of each new row.',
    'Choose the **iteration direction** of an in-place row from the stencil, and prove it with the overwrite argument (with the counterexample when it is wrong).',
    'Keep the **diagonal** in a temporary so LCS and edit distance run in one row, and put the shorter string along the row for $O(min(m, n))$ space.',
    'Recognise when a table **cannot** be compressed (reconstruction, reads of arbitrary earlier rows) and what to do instead: choice bits, recomputation, or **Hirschberg**\'s linear-space reconstruction [Advanced].',
    'Quote **measured** savings: for LCS on two 4000-character strings, 240 MB for the full table vs 0.2 MB for two rows, in the same time.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-2d': 'Two-index tables filled in an order that follows the arrows, and the one-row version of a grid DP that reads up and left (updated left to right). This chapter generalises that observation to every stencil.',
    'knapsack': 'The 0/1 and unbounded recurrences and their one-row forms (capacity downward vs upward). Here the same direction rule is derived from the stencil, applied to string DPs, and extended with the diagonal temporary. The string DPs themselves (LCS, edit distance, distinct subsequences, interleaving) are from [String DP](#string-dp).',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'When you add two long numbers on paper, you never keep all the intermediate rows of a big table: you keep one carry digit and write each answer digit as you go. A DP table is often the same. Each row is computed from the row above it, and once it is done the row above is never read again. Storing it anyway is like keeping every scrap of paper you ever did arithmetic on.' },
    { t: 'p', text: 'Space optimization is the discipline of throwing those scraps away safely. It rarely changes the running time, but it can change the memory from hundreds of megabytes to a fraction of one: on two 4000-character strings, an LCS table takes 240 MB in Python while two rows take 0.2 MB. The price is that you must know exactly which values are still needed, in which order you overwrite them, and that you give up the table that a reconstruction would walk through. Every one of those points has a bug that passes simple tests, and this chapter shows each one with an input that breaks it.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'stencil', title: 'The stencil decides what to keep', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **stencil** of a DP is the set of offsets that a cell reads. For a cell $(i, j)$ in LCS it is the three cells $(i − 1, j − 1)$, $(i − 1, j)$ and $(i, j − 1)$: up-left, up and left. The rule of space optimization is one sentence:' },
        { t: 'callout', tone: 'note', title: 'The rule', blocks: [
          { t: 'p', text: 'At every moment, keep exactly the values that some **future** cell will still read. Everything else can be discarded or overwritten.' },
        ] },
        { t: 'p', text: 'If every cell of row $i$ reads only rows $i$ and $i − 1$, then once row $i$ is finished, row $i − 1$ is dead: **two rows** suffice. If the reads reach back $k$ rows, keep $k + 1$ rows (index them `i % (k + 1)`). If the row is updated in place, the order of the updates must make sure each cell still finds the old values it needs: that is the **direction** question. The table below lists the common stencils.' },
        { t: 'table', head: ['Cell reads', 'Example', 'Memory', 'In-place order'], rows: [
          ['up, left', 'grid paths ([2D DP](#dp-2d))', 'one row', 'left to right'],
          ['up, up-left (or up and up-far-left)', '0/1 knapsack, distinct subsequences', 'one row', 'right to left'],
          ['up, left-far (same row)', 'unbounded knapsack', 'one row', 'left to right'],
          ['up, left, up-left', 'LCS, edit distance, interleaving', 'one row + 1 temp', 'left to right, save the old value'],
          ['rows $i − 1$ and $i − 2$', 'a recurrence two layers back', 'three rows', 'any, by index $i % 3$'],
          ['any earlier row or interval', 'interval DP split points, LIS', 'cannot roll', '—'],
        ] },
        { t: 'p', text: 'Time is unchanged by rolling: the same cells are computed in the same order. What changes is memory, and with it two practical things: whether the input fits at all, and how much the garbage collector and the CPU cache have to work.' },
      ],
    },
    {
      id: 'two-rows', title: 'Two rows, and the two bugs that come with them', label: 'essential',
      blocks: [
        { t: 'p', text: 'The safest compression keeps `prev` (row $i − 1$) and builds `cur` (row $i$) as a **new list**, then makes `cur` the new `prev`. Every read of row $i − 1$ goes to `prev`, every read of row $i$ (the left neighbour) goes to `cur`, and nothing is overwritten while it is still needed. Memory falls from $(m + 1)(n + 1)$ cells to $2(n + 1)$.' },
        { t: 'code', lang: 'python', caption: 'Edit distance in two rows. `cur[0] = i` is the border cell of row i.', code: `def edit_distance(a, b):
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
# 3 1 3` },
        { t: 'callout', tone: 'counterexample', title: 'Bug 1: forgetting the border of each new row', blocks: [
          { t: 'p', text: 'In the full table, column 0 is filled once before the loops. When rolling, column 0 of each new row must be set again: `cur = [0] * (n + 1)` without `cur[0] = i` silently says "turning $a[:i]$ into the empty string is free". On "ab" → "b" it returns 0 instead of 1, and on "abc" → "" it returns 0 instead of 3 (listing 2). LCS hides this bug because its border is 0 anyway.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Bug 2: aliasing the rows', blocks: [
          { t: 'p', text: 'Allocating two lists once and writing `prev = cur` at the end of each row does not copy anything: both names now refer to the **same** list, so from row 2 on, `prev[j - 1]` reads a value written in the current row. LCS("ab", "bb") then comes out as 2 (the single `b` of "ab" is matched twice); the answer is 1. Either build a new `cur` each row, or swap the two lists with `prev, cur = cur, prev` (and then overwrite every cell of the new `cur`, border included).' },
        ] },
        { t: 'p', text: 'If the recurrence reaches back two rows (state $(i, j)$ reads $(i − 2, ·)$), keep three rows, or index a list of three rows by `i % 3`. In general $k + 1$ rows for a reach of $k$.' },
      ],
    },
    {
      id: 'direction', title: 'One row in place: which direction, and why', label: 'essential',
      blocks: [
        { t: 'p', text: 'With a single list `row`, at the moment cell $j$ of row $i$ is computed, the cells to its **left** (if we sweep left to right) already hold row $i$, and the cells to its **right** still hold row $i − 1$. Sweeping right to left swaps the roles. So:' },
        { t: 'list', items: [
          'If a cell reads **up** and **left** (same row, new value), sweep **left to right**: `row[j]` is still the old "up", `row[j - 1]` already the new "left".',
          'If a cell reads **up** and **up-left** (old values only), sweep **right to left**: then `row[j - 1]` has not been overwritten yet and still holds row $i − 1$.',
          'If it reads **up-left and left** (both rows at the same column $j − 1$), no single direction keeps both: save the old value in a temporary (next section).',
        ] },
        { t: 'p', text: '**Proof of the right-to-left rule.** Invariant during the sweep of row $i$ from $j = n$ down to 1: cells $> j$ hold row $i$ and cells $≤ j$ hold row $i − 1$. Computing cell $j$ reads cells $j$ and $j − w$ (with $w ≥ 1$), both $≤ j$, so both are row $i − 1$, as the recurrence requires; writing cell $j$ restores the invariant for $j − 1$. The left-to-right rule is the mirror image.' },
        { t: 'callout', tone: 'counterexample', title: 'Distinct subsequences swept the wrong way', blocks: [
          { t: 'p', text: 'Distinct subsequences reads up and up-left: $c(i, j) = c(i − 1, j) + [s[i − 1] = t[j − 1]] · c(i − 1, j − 1)$. In one row: `if x == t[j - 1]: c[j] += c[j - 1]`. Count "aa" in "a" (the answer is 0). Start `c = [1, 0, 0]`. Left to right with `x = a`: $j = 1$: `c[1] += c[0]` → 1; $j = 2$: `c[2] += c[1]` → 1, reading the value just written for this same `a`. The single `a` has been used as both letters of "aa". Right to left: $j = 2$ reads the old `c[1] = 0`, then $j = 1$ becomes 1: `c = [1, 1, 0]`, answer 0.' },
        ] },
        { t: 'p', text: 'It is exactly the 0/1 vs unbounded distinction from [Knapsack Problems](#knapsack): reading a new value on the same row means "this item (or this character) may be used again". Sometimes that is what you want (unbounded coins), and then the "wrong" direction is the right one. Decide from the recurrence, not from habit.' },
      ],
    },
    {
      id: 'diagonal', title: 'Keeping the diagonal in a temporary', label: 'essential',
      blocks: [
        { t: 'p', text: 'LCS and edit distance read all three neighbours. Sweeping left to right gives "up" (`row[j]`, still old) and "left" (`row[j - 1]`, already new), but the diagonal, the **old** `row[j - 1]`, was overwritten one step earlier. The fix: before overwriting `row[j]`, save its old value; that saved value is exactly the diagonal of the next cell.' },
        { t: 'code', lang: 'python', caption: 'LCS in one row and one temporary. `diag` always holds the old value of the cell to the left.', code: `def lcs_length(a, b):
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
# 4 1 0` },
        { t: 'p', text: '**Why `diag` is right.** Invariant at the start of iteration $j$: `diag` = $L(i − 1, j − 1)$. At $j = 1$ it is the border value $L(i − 1, 0) = 0$. During iteration $j$ we read `up` = $L(i − 1, j)$ before writing, then set `diag = up`, which is $L(i − 1, (j + 1) − 1)$ for the next iteration. For edit distance the border is not 0: start each row with `diag = row[0]` (the old border, $i − 1$) and then set `row[0] = i`.' },
        { t: 'callout', tone: 'counterexample', title: 'Using row[j - 1] as the diagonal', blocks: [
          { t: 'p', text: 'Writing `row[j] = row[j - 1] + 1` on a match reads the **new** left value, $L(i, j − 1)$, not $L(i − 1, j − 1)$. For LCS("a", "aa") the one `a` matches at $j = 1$ (→ 1) and again at $j = 2$ (→ 1 + 1 = 2): the answer 1 becomes 2, because the same character of $a$ was paired twice.' },
        ] },
        { t: 'p', text: '**Orientation.** Memory is the length of the row, so put the **shorter** string along it: $O(min(m, n))$. For symmetric problems (LCS, edit distance with equal costs, interleaving) swap the arguments; for asymmetric ones (distinct subsequences, matching) the row must run over a specific string, usually the shorter target or pattern anyway.' },
        { t: 'p', text: '**Interval tables roll too, when the stencil is local.** The palindromic-subsequence table $p(i, j)$ reads $(i + 1, j − 1)$, $(i + 1, j)$ and $(i, j − 1)$: the LCS stencil, mirrored. With $i$ descending and $j$ ascending, one row and one `diag` give $O(n)$ space (practice problem 4). Interval DPs with a **split point** read whole rows and columns and cannot be rolled ([Interval DP](#interval-dp)).' },
      ],
    },
    {
      id: 'cannot', title: 'When you cannot compress, and what to do instead', label: 'essential',
      blocks: [
        { t: 'p', text: 'Rolling throws rows away, so anything that needs those rows later breaks.' },
        { t: 'list', items: [
          '**Reconstruction.** The walk back from $(m, n)$ visits cells of every row. With two rows only the last row exists. Options: store a compact **choice table** (one byte or two bits per cell: diagonal, up, left), **recompute** (Hirschberg, below), or keep the full table when it fits.',
          '**Reads of arbitrary earlier states.** LIS reads every earlier $L(j)$; interval DP with a split point reads every shorter interval inside $[i, j]$; such tables have no small window.',
          '**Top-down memoization.** The memo keeps every computed state until the end; there is no point at which a state is known to be dead. Convert to bottom-up first.',
          '**Answers that are not in the last row.** Longest common substring takes the maximum over all cells: still rollable, if the maximum is accumulated as you go. Answers that need a particular cell of an early row must be saved when that row is computed.',
        ] },
        { t: 'p', text: '**Choice bits, measured.** For LCS on two random 2000-character strings, the full table peaked at 56 MB; one row plus a `bytearray` of moves (1 byte per cell) peaked at 4.1 MB and still reconstructs an LCS (listing 4). A Python list cell costs 8 bytes for the pointer alone, and values above 256 are separate int objects, which is why the 4000 × 4000 table reached about 15 bytes per cell.' },
      ],
    },
    {
      id: 'measured', title: 'What the savings are, measured', label: 'essential',
      blocks: [
        { t: 'p', text: 'LCS of two random strings over A, C, G, T (CPython 3.13.5). Memory is the peak traced by `tracemalloc`; times are without tracing.' },
        { t: 'table', head: ['Version', '2000 × 2000', '4000 × 4000', 'Time at 4000'], rows: [
          ['full table', '56 MB', '240 MB', '3.3 s'],
          ['two rows', '0.10 MB', '0.20 MB', '3.1 s'],
          ['one row + `diag`', '0.07 MB', '0.14 MB', '3.4 s'],
          ['one row + choice bytes', '4.1 MB', '≈ 16 MB (one byte per cell)', '≈ same'],
        ] },
        { t: 'p', text: 'Three lessons. **Memory** drops by three orders of magnitude, from quadratic to linear. **Time** does not change in any systematic way (the differences are noise and loop details), because the work is the same $Θ(m n)$ cells. And in CPython the full table is **heavier than the cell count suggests**: 16 million cells took 240 MB, so a 10⁴ × 10⁴ table (about 1.5 GB) would not fit on many machines, while two rows would take half a megabyte.' },
      ],
    },
    {
      id: 'hirschberg', title: 'Hirschberg: an optimal alignment in linear space', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Can we have both linear memory and the actual LCS? Hirschberg\'s algorithm (1975) does it by divide and conquer, recomputing instead of storing.' },
        { t: 'list', ordered: true, items: [
          'Split $a$ at its middle: $a = a₁ a₂$ with $|a₁| = ⌊m/2⌋$.',
          'With the one-row LCS, compute the last row for $a₁$ against $b$: `top[j]` = $LCS(a₁, b[:j])$ for every $j$.',
          'Do the same for the reversed halves: `bottom[j]` = $LCS(reverse(a₂), reverse(b)[:j])$ = $LCS(a₂, b[n − j:])$.',
          'Pick the split $k$ maximising `top[k] + bottom[n - k]`. Recurse on $(a₁, b[:k])$ and $(a₂, b[k:])$ and concatenate.',
        ] },
        { t: 'p', text: '**Why the split is right.** Any common subsequence $Z$ of $a$ and $b$ splits into the part matched inside $a₁$ and the part inside $a₂$; the first part is matched in some prefix $b[:k]$ and the second in $b[k:]$, so $|Z| ≤ LCS(a₁, b[:k]) + LCS(a₂, b[k:])$ for that $k$. Conversely, for any $k$, concatenating an LCS of $(a₁, b[:k])$ and one of $(a₂, b[k:])$ is a common subsequence of $a$ and $b$. So $LCS(a, b) = max over k$ of the sum, and the recursion on the best $k$ returns an optimal LCS.' },
        { t: 'p', text: '**Cost.** The two row computations at the top cost about $m n$ cell updates in total; the two subproblems have sizes $(m/2) · k$ and $(m/2) · (n − k)$, which together are half the area. The total is $m n (1 + 1/2 + 1/4 + …) ≤ 2 m n$: the same $Θ(m n)$ as the table, about twice the work. Memory is $O(n)$ for the rows plus $O(log m)$ recursion depth (and the slices, $O(m + n)$). Measured on 2000 × 2000: 0.97 s and 0.19 MB, against 0.93 s and 56 MB for the table with reconstruction. Edit-distance alignments work the same way (Myers–Miller), and bioinformatics tools use it for long sequences.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G([['', 'j − 1', 'j'], ['i − 1', 'diag', 'up'], ['i', 'left', '(i, j)']], [[2, 2]]), caption: 'The LCS / edit-distance stencil. Up and left survive a left-to-right in-place sweep (up is not yet overwritten, left is already new). The diagonal is the old value of the cell to the left, so it must be saved in a temporary.' },
    { diagram: A(['0', '1', '1', '2', '2', '2'], [0, 1, 2]), caption: 'One LCS row while computing row 4 (prefix "ABCB" against "BDCAB") at j = 3. Highlighted cells 0 to 2 already hold row 4; cells 3 to 5 still hold row 3. The diagonal for j = 3 is the old value of cell 2 (L(3, 2) = 1), saved in diag before cell 2 was overwritten.' },
  ],

  // F — code
  code: [
    {
      id: 'lcs-rolled', title: 'LCS: full table, two rows, one row, and the two broken versions',
      code: `def lcs_full(a, b):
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
# a aa 1 1 1 1 2`,
      walkthrough: [
        { lines: [8, 15], text: 'Two rows: every read of row $i − 1$ goes to `prev`, every read of row $i$ to `cur`, and `cur` is a fresh list, so nothing still needed is overwritten.' },
        { lines: [17, 25], text: 'One row: `up` is read before the write (old value), `row[j - 1]` is the new left, and `diag` carries the old value of the previous cell forward.' },
        { lines: [27, 33], text: 'After the first row `prev` and `cur` are the same list, so `prev[j - 1]` is the value just written in this row: a character can be matched twice.' },
        { lines: [35, 40], text: 'The same mistake without names: the new left value is used where the old one is needed. On ("a", "aa") the one `a` is paired with both letters; the aliased version is only wrong from the second row on, so it survives this input.' },
      ],
      tests: [
        { input: "lcs_one_row('AGGTAB', 'GXTXAYB')", expected: '4' },
        { input: "lcs_two_rows('', 'abc')", expected: '0' },
        { input: "lcs_aliased('ab', 'bb')", expected: '2' },
        { input: "lcs_full('ab', 'bb')", expected: '1' },
      ],
    },
    {
      id: 'edit-rolled', title: 'Edit distance in one row, and the forgotten border',
      code: `def edit_one_row(a, b):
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
# 0 0 2`,
      walkthrough: [
        { lines: [2, 3], text: 'Edit distance with unit costs is symmetric (an insert one way is a delete the other way), so the shorter string can always be the row: $O(min(m, n))$.' },
        { lines: [6, 6], text: 'The border changes every row: save the old `row[0]` ($i − 1$) as the first diagonal, then set the new border $i$. Without this, row $i$ believes $a[:i]$ becomes "" for free.' },
        { lines: [16, 23], text: 'The bug in two-row form. "ab" → "b" should cost 1 (delete a); with a zero border the `a` row costs nothing and the answer is 0. Even "horse" → "ros" becomes 2.' },
      ],
      tests: [
        { input: "edit_one_row('kitten', 'sitting')", expected: '3' },
        { input: "edit_one_row('', '')", expected: '0' },
        { input: "edit_one_row('abc', 'abc')", expected: '0' },
        { input: "edit_one_row('a', 'xyz')", expected: '3' },
      ],
    },
    {
      id: 'distinct-direction', title: 'Distinct subsequences in one row: right to left, and left to right',
      code: `def num_distinct(s, t):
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
# 5 6 1`,
      walkthrough: [
        { lines: [3, 6], text: 'The stencil is up and up-left. Sweeping $j$ downwards, `c[j - 1]` has not been touched in this row, so it is still $c(i − 1, j − 1)$.' },
        { lines: [9, 15], text: 'Upwards, `c[j - 1]` may already include the current character `x`, so one character can stand for two consecutive equal letters of $t$. It is right whenever $t$ has no two equal adjacent letters ("bag"), which is why the bug survives the standard example; "rabbit" and "aa" expose it.' },
      ],
      tests: [
        { input: "num_distinct('aaaaaa', 'aaa')", expected: '20' },
        { input: "num_distinct_wrong('aaaaaa', 'aaa')", expected: '56' },
        { input: "num_distinct('abc', '')", expected: '1' },
      ],
    },
    {
      id: 'choice-bytes', title: 'One row for the values, one byte per cell for the moves',
      code: `def lcs_with_choices(a, b):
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
# BCAB ace ''`,
      walkthrough: [
        { lines: [3, 3], text: 'A flat `bytearray`: one byte per cell, versus 8 bytes for a list pointer plus an int object for larger values. Index $(i, j)$ as `i * (n + 1) + j`.' },
        { lines: [9, 16], text: 'The value recurrence is the one-row LCS; each branch also records which case won. The walk back needs only the moves, never the values.' },
        { lines: [18, 27], text: 'The same walk as with the full table, reading moves instead of comparing values. Measured at 2000 × 2000: 4.1 MB peak instead of 56 MB.' },
      ],
      tests: [
        { input: "lcs_with_choices('AGGTAB', 'GXTXAYB')", expected: "'GTAB'" },
        { input: "lcs_with_choices('aaa', 'aa')", expected: "'aa'" },
      ],
    },
    {
      id: 'hirschberg', title: 'Hirschberg\'s algorithm: an LCS in linear space [Advanced]',
      code: `def lcs_last_row(a, b):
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
# BDAB GTAB ''`,
      walkthrough: [
        { lines: [1, 9], text: 'The one-row LCS, returning the whole last row: the LCS of $a$ with every prefix of $b$.' },
        { lines: [12, 15], text: 'Base cases: an empty side has an empty LCS; a single character is its own LCS if it occurs in $b$.' },
        { lines: [16, 20], text: 'Forward row for the top half, backward row (both reversed) for the bottom half. `bottom[n - j]` is the LCS of the bottom half with $b[j:]$. The best split column $k$ maximises the sum.' },
        { lines: [21, 21], text: 'Recurse on the two independent halves. Total work at most $2 m n$, memory $O(m + n)$. It finds "BDAB" where the table walk found "BCAB": both are optimal.' },
      ],
      tests: [
        { input: "len(hirschberg('ABCBDAB', 'BDCAB'))", expected: '4' },
        { input: "hirschberg('abcde', 'ace')", expected: "'ace'" },
        { input: "hirschberg('', 'a')", expected: "''" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'full table ($m × n$ stencil DP)', best: '$Θ(m n)$', worst: '$Θ(m n)$', space: '$Θ(m n)$', why: 'Every cell stored. Measured 240 MB for 4000 × 4000 in CPython (≈ 15 bytes per cell).' },
      { operation: 'two rows', worst: '$Θ(m n)$', space: '$Θ(n)$', why: 'Same cells, same order; only rows $i − 1$ and $i$ alive.' },
      { operation: 'one row (+ diagonal temp)', worst: '$Θ(m n)$', space: '$Θ(min(m, n))$', why: 'One row of the shorter string; up/left/diagonal from the row, the new left and the temp.' },
      { operation: 'one row + choice bytes', worst: '$Θ(m n)$', space: '$Θ(m n)$ bytes', why: 'Still quadratic, but 1 byte per cell instead of ≈ 15: 4.1 MB vs 56 MB at 2000 × 2000. Allows reconstruction.' },
      { operation: 'Hirschberg reconstruction [Advanced]', worst: '$Θ(m n)$, ≤ 2 m n cells', space: '$O(m + n)$', why: 'Each level halves the area: $m n (1 + 1/2 + …)$. Measured 0.97 s vs 0.93 s for the table.' },
      { operation: '$k$-row window', worst: 'unchanged', space: '$Θ((k + 1) n)$', why: 'A reach of $k$ rows back keeps $k + 1$ rows.' },
    ],
    notes: [
      { t: 'p', text: '**Theory vs practice.** Rolling never changes the asymptotic time; in CPython it did not change the measured time either (3.1 to 3.4 s at 4000 × 4000). In compiled languages a row that fits in the CPU cache can be noticeably faster than a table that does not, but correctness and memory are the reasons to roll, not speed.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Edit distance in two rows', level: 'beginner',
      problem: [{ t: 'p', text: 'Compute $d$("ab", "b") with two rows, then show what happens when the border of each new row is forgotten.' }],
      steps: [
        { text: '`prev` = row 0 = [0, 1] ("" → "", "" → "b").', state: A(['0', '1']) },
        { text: 'Row 1 (x = a): `cur[0] = 1`. $j = 1$: a ≠ b, $1 + min(prev[1], cur[0], prev[0]) = 1 + min(1, 1, 0) = 1$. `cur` = [1, 1].', state: A(['1', '1'], [0]) },
        { text: 'Row 2 (x = b): `cur[0] = 2`. $j = 1$: b = b, `cur[1] = prev[0] = 1`. Answer 1 (delete a).', state: A(['2', '1'], [1]) },
        { text: 'Without the border, row 1 is [0, 1] and row 2 is [0, prev[0] = 0]: answer 0, as if "a" could vanish for free.', state: A(['0', '0'], [1]) },
      ],
      takeaway: 'The border column is part of every row; when the table is rolled, it must be rewritten each time.',
    },
    {
      title: 'Choosing the direction for distinct subsequences', level: 'easy',
      problem: [{ t: 'p', text: 'Count "aa" in "aa" with one row, in both directions.' }],
      steps: [
        { text: 'Start `c = [1, 0, 0]`.', state: A(['1', '0', '0']) },
        { text: 'Right to left, first `a`: $j = 2$: `c[2] += c[1]` → 0; $j = 1$: `c[1] += c[0]` → 1. Second `a`: $j = 2$: `c[2] += c[1]` → 1; $j = 1$: → 2. Answer 1 (the only occurrence uses both positions).', state: A(['1', '2', '1'], [2]) },
        { text: 'Left to right, first `a`: $j = 1$: → 1; $j = 2$: `c[2] += c[1]` → 1 already (one `a` used twice). Second `a`: $j = 1$: → 2; $j = 2$: `c[2] += 2` → 3.', state: A(['1', '2', '3'], [2]) },
        { text: 'The wrong direction counts 3 "occurrences" of "aa" in "aa": positions (0, 0), (0, 1) and (1, 1), two of which reuse a position.' },
      ],
      takeaway: 'Up and up-left only: sweep right to left, so the cell you read has not been overwritten in this row.',
    },
    {
      title: 'Tracing the diagonal temporary', level: 'medium',
      problem: [{ t: 'p', text: 'One-row LCS of $a = $ "AB" and $b = $ "BAB". Show `row` and `diag` after each cell.' }],
      steps: [
        { text: 'Row 0: `row` = [0, 0, 0, 0].', state: A(['0', '0', '0', '0']) },
        { text: 'x = A: $j = 1$ (B): up 0, `row[1] = max(0, 0) = 0`, diag ← 0. $j = 2$ (A): match, `row[2] = diag + 1 = 1`, diag ← 0 (old row[2]). $j = 3$ (B): `row[3] = max(0, 1) = 1`, diag ← 0.', state: A(['0', '0', '1', '1'], [2]) },
        { text: 'x = B: diag = 0. $j = 1$ (B): match, `row[1] = 0 + 1 = 1`, diag ← 0 (old row[1]). $j = 2$ (A): `row[2] = max(1, 1) = 1`, diag ← 1 (old row[2]). $j = 3$ (B): match, `row[3] = diag + 1 = 2`.', state: A(['0', '1', '1', '2'], [3]) },
        { text: 'LCS = 2 ("AB"). Had $j = 3$ used the new `row[2]` as the diagonal, it would also give 2 here; the difference shows up when the new left value is larger than the old diagonal, as in ("a", "aa").' },
      ],
      takeaway: 'Read `up` before writing; it becomes the next cell\'s diagonal.',
    },
    {
      title: 'Out of boundary paths in two layers', level: 'hard',
      problem: [{ t: 'p', text: 'A ball on a 1 × 3 grid starts at column 1 and makes at most 3 moves (up, down, left, right). Count the move sequences that leave the grid. The full state is (moves made, row, column); show that two layers suffice.' }],
      steps: [
        { text: 'Layer $t$ = number of ways to be at each cell after $t$ moves without having left. $t = 0$: [0, 1, 0]. Every move from a cell either stays in the grid (adds to the next layer) or leaves (adds to the answer).', state: A(['0', '1', '0'], [1]) },
        { text: 'Move 1: from column 1, up and down leave (2), left and right stay: layer [1, 0, 1]. Exits so far 2.', state: A(['1', '0', '1']) },
        { text: 'Move 2: column 0 leaves by up, down, left (3), goes right to 1; column 2 the same (3). Layer [0, 2, 0], exits 2 + 6 = 8.', state: A(['0', '2', '0'], [1]) },
        { text: 'Move 3: the 2 ways at column 1 leave by up and down (4). Total 12. Each layer reads only the previous one, so memory is $2 · m · n$ instead of $(maxMove + 1) · m · n$.' },
      ],
      takeaway: 'A time dimension that only steps forward by one is the easiest dimension to roll away.',
    },
    {
      title: 'Hirschberg\'s first split', level: 'interview',
      problem: [{ t: 'p', text: 'For $a = $ "ABCBDAB", $b = $ "BDCAB", find the top-level split of Hirschberg\'s algorithm.' }],
      steps: [
        { text: '$a₁ = $ "ABC", $a₂ = $ "BDAB". `top` = LCS("ABC", b[:k]) for $k = 0 … 5$: [0, 1, 1, 2, 2, 2].', state: A(['0', '1', '1', '2', '2', '2']) },
        { text: '`bottom[j]` = LCS("BDAB", b[5 − j:]) for $j = 0 … 5$ (suffixes "", "B", "AB", "CAB", "DCAB", "BDCAB"): [0, 1, 2, 2, 3, 4].', state: A(['0', '1', '2', '2', '3', '4']) },
        { text: 'Sums `top[k] + bottom[5 - k]`: $k = 0$: 0 + 4 = 4, $k = 1$: 1 + 3 = 4, $k = 2$: 1 + 2, $k = 3$: 2 + 2 = 4, $k = 4$: 2 + 1, $k = 5$: 2 + 0. The maximum 4 = LCS(a, b) is reached at $k = 0$, 1 and 3; `max` returns the first, $k = 0$.' },
        { text: 'Recurse on ("ABC", "") → "" and ("BDAB", "BDCAB") → "BDAB" (the whole bottom half is matched). Result "BDAB", of length 4, using only rows of length 6. With $k = 1$ it would have recursed on ("ABC", "B") and ("BDAB", "DCAB"), giving "B" + "DAB": the same string.' },
      ],
      takeaway: 'The middle row tells you where an optimal path crosses it; recurse on the two independent halves.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Aliasing the rows', blocks: [
      { t: 'p', text: '`prev = cur` with lists allocated once makes both names the same list: LCS("ab", "bb") = 2. Build a new `cur` each row or swap the two lists (`prev, cur = cur, prev`) and overwrite all of `cur`.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the border of the new row', blocks: [
      { t: 'p', text: 'Edit distance needs `cur[0] = i` in every row; without it "ab" → "b" costs 0. Any non-zero column-0 base case (prefix sums of costs, matching row 0) has the same trap.' },
    ] },
    { kind: 'mistake', title: 'The wrong in-place direction', blocks: [
      { t: 'p', text: 'Reading up-left in a left-to-right sweep reads a value from the current row: one character or item is used twice (distinct subsequences "a" for "aa" → 1, 0/1 knapsack behaving as unbounded). Derive the direction from the stencil.' },
    ] },
    { kind: 'mistake', title: 'Using row[j - 1] as the diagonal', blocks: [
      { t: 'p', text: 'In a one-row LCS, `row[j - 1]` is already row $i$. Save the old `row[j]` in a temporary before writing; LCS("a", "aa") = 2 otherwise.' },
    ] },
    { kind: 'misconception', title: '"Rolling makes it faster"', blocks: [
      { t: 'p', text: 'The same cells are computed: 3.3 s full vs 3.1 s two rows vs 3.4 s one row at 4000 × 4000. Memory is what changes (240 MB vs 0.2 MB).' },
    ] },
    { kind: 'edge-case', title: 'The answer is not always the last cell', blocks: [
      { t: 'p', text: 'Longest common substring and similar "maximum over all cells" answers must be accumulated while rolling; an answer at a particular early cell must be saved before its row is discarded.' },
    ] },
    { kind: 'interview-pitfall', title: 'Rolling when the interviewer asks for the solution itself', blocks: [
      { t: 'p', text: 'If the question asks for the edit script or the subsequence, a rolled table cannot produce it. Say so, and offer the full table, a choice table (1 byte per cell), or Hirschberg for $O(m + n)$ space.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-2d', note: 'Every two-index table with a local stencil rolls to one or two rows; read the arrows to choose the direction.' },
    { pattern: 'knapsack', note: 'The 0/1 vs unbounded loop direction is the up-left vs left case of the direction rule.' },
    { pattern: 'dp-subsequence', note: 'LCS, edit distance and interleaving need the diagonal temporary; distinct subsequences sweeps right to left.' },
    { pattern: 'divide-and-conquer', note: 'Hirschberg recovers the solution in linear space by splitting at the middle row and recursing on two independent halves.' },
  ],

  // K — problems
  problems: [
    {
      id: 'dp-space-optimization/edit-distance-small', title: 'Edit distance in O(min(m, n)) memory', level: 'beginner', patterns: ['dp-subsequence', 'dp-2d'],
      statement: [{ t: 'p', text: 'Return the edit distance (insert, delete, replace one character, each costing 1) between `word1` and `word2`, using memory proportional to the shorter word.' }],
      examples: [
        { input: 'word1 = "horse", word2 = "ros"', output: '3' },
        { input: 'word1 = "intention", word2 = "execution"', output: '5' },
      ],
      constraints: ['$0 ≤ m, n ≤ 500$', 'lowercase English letters'],
      hints: [
        'Row $i$ reads only row $i − 1$ and itself: two rows.',
        'Column 0 of row $i$ is $i$; set it every row.',
        'Edit distance is symmetric, so swap the words to make the row the shorter one.',
      ],
      bruteForce: {
        idea: 'The full $(m + 1) × (n + 1)$ table.',
        code: `def min_distance(word1, word2):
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
    return d[m][n]`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      optimized: {
        idea: 'Two rows over the shorter word, rewriting the border each row.',
        code: `def min_distance(word1, word2):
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
    return prev[-1]`,
        time: '$O(m n)$', space: '$O(min(m, n))$',
      },
      whyItWorks: [
        { t: 'p', text: 'Cell $(i, j)$ reads $(i − 1, j − 1)$ and $(i − 1, j)$ from `prev` and $(i, j − 1)$ from `cur`; when row $i$ is complete, row $i − 1$ is never read again, so replacing it loses nothing. The border `cur[0] = i` is the base case $d(i, 0) = i$. Swapping is valid because reversing an edit script (insert ↔ delete, replace ↔ replace) turns a script for $(a, b)$ into one for $(b, a)$ of the same length. Fuzzed against the full table on 3,000 random pairs (alphabet {a, b, c}, lengths ≤ 9).' },
      ],
      tests: [
        { input: "min_distance('horse', 'ros')", expected: '3' },
        { input: "min_distance('intention', 'execution')", expected: '5' },
        { input: "min_distance('', 'abc')", expected: '3' },
        { input: "min_distance('ab', 'b')", expected: '1' },
      ],
    },
    {
      id: 'dp-space-optimization/uncrossed-lines', title: 'Uncrossed lines in one row', level: 'easy', patterns: ['dp-subsequence'],
      statement: [{ t: 'p', text: 'Write `nums1` and `nums2` on two horizontal lines. You may connect `nums1[i]` and `nums2[j]` with a straight line if they are equal, but no two lines may cross and each number is used by at most one line. Return the maximum number of lines, using one row of memory.' }],
      examples: [
        { input: 'nums1 = [1, 4, 2], nums2 = [1, 2, 4]', output: '2', explanation: '1–1 and either 4–4 or 2–2; both would cross.' },
        { input: 'nums1 = [2, 5, 1, 2, 5], nums2 = [10, 5, 2, 1, 5, 2]', output: '3' },
      ],
      constraints: ['$1 ≤ m, n ≤ 500$', '$1 ≤$ values $≤ 2000$'],
      hints: [
        'Non-crossing lines connect equal values in the same order on both sides: a common subsequence.',
        'So the answer is the LCS of the two arrays.',
        'One row, a `diag` temporary, the shorter array along the row.',
      ],
      bruteForce: {
        idea: 'Plain recursion on the last elements (connect them if equal, otherwise drop one).',
        code: `def max_uncrossed_lines(nums1, nums2):
    def f(i, j):
        if i == 0 or j == 0:
            return 0
        if nums1[i - 1] == nums2[j - 1]:
            return f(i - 1, j - 1) + 1
        return max(f(i - 1, j), f(i, j - 1))
    return f(len(nums1), len(nums2))`,
        time: 'exponential', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'LCS in one row with the diagonal temporary.',
        code: `def max_uncrossed_lines(nums1, nums2):
    if len(nums2) > len(nums1):
        nums1, nums2 = nums2, nums1
    row = [0] * (len(nums2) + 1)
    for x in nums1:
        diag = 0
        for j in range(1, len(nums2) + 1):
            up = row[j]
            row[j] = diag + 1 if x == nums2[j - 1] else max(up, row[j - 1])
            diag = up
    return row[-1]`,
        time: '$O(m n)$', space: '$O(min(m, n))$',
      },
      whyItWorks: [
        { t: 'p', text: 'A set of lines is non-crossing iff, sorted by their top endpoint, their bottom endpoints are increasing too; equal values at increasing positions on both sides are exactly a common subsequence, and each common subsequence gives such a set. So the maximum is the LCS. The one-row loop keeps the invariant `diag` = $L(i − 1, j − 1)$ (it is the old `row[j]` saved before the write). Fuzzed against an exhaustive subsequence search on 3,000 random pairs (values 1–3, lengths ≤ 8).' },
      ],
      tests: [
        { input: 'max_uncrossed_lines([1, 4, 2], [1, 2, 4])', expected: '2' },
        { input: 'max_uncrossed_lines([2, 5, 1, 2, 5], [10, 5, 2, 1, 5, 2])', expected: '3' },
        { input: 'max_uncrossed_lines([1, 3, 7, 1, 7, 5], [1, 9, 2, 5, 1])', expected: '2' },
        { input: 'max_uncrossed_lines([1], [2])', expected: '0' },
      ],
    },
    {
      id: 'dp-space-optimization/out-of-boundary', title: 'Out of boundary paths', level: 'medium', patterns: ['dp-2d'],
      statement: [{ t: 'p', text: 'An $m × n$ grid has a ball at `(start_row, start_column)`. In one move the ball goes up, down, left or right, possibly leaving the grid (then it stops). Making at most `max_move` moves, how many move sequences take the ball out of the grid? Return the count modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'm = 2, n = 2, max_move = 2, start_row = 0, start_column = 0', output: '6' },
        { input: 'm = 1, n = 3, max_move = 3, start_row = 0, start_column = 1', output: '12' },
      ],
      constraints: ['$1 ≤ m, n ≤ 50$', '$0 ≤ maxMove ≤ 50$'],
      hints: [
        'State: (moves made, row, column) = number of ways to be at that cell after that many moves, still inside.',
        'Each move from a cell either lands inside (next layer) or leaves (add to the answer).',
        'Layer $t + 1$ reads only layer $t$: two $m × n$ layers instead of $maxMove + 1$.',
      ],
      bruteForce: {
        idea: 'Recurse over every sequence of moves.',
        code: `def find_paths(m, n, max_move, start_row, start_column):
    def go(r, c, k):
        if not (0 <= r < m and 0 <= c < n):
            return 1
        if k == 0:
            return 0
        return sum(go(r + dr, c + dc, k - 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    return go(start_row, start_column, max_move) % (10**9 + 7)`,
        time: '$O(4ᵏ)$ for $k$ = maxMove', space: '$O(maxMove)$ depth',
      },
      optimized: {
        idea: 'Forward over the number of moves with two layers.',
        code: `def find_paths(m, n, max_move, start_row, start_column):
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
    return out`,
        time: '$O(maxMove · m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every exiting sequence is a sequence of inside positions followed by one move out, at some move number $t + 1 ≤ maxMove$. `cur[r][c]` after $t$ moves counts the sequences that are still inside at $(r, c)$; each of them extends by four moves, which either land inside (counted in the next layer) or leave (counted once in `out`, and the ball stops). Distinct sequences stay distinct, so the counts add. Layer $t + 1$ depends only on layer $t$, so the $(maxMove + 1) · m · n$ table (127,500 cells at the maximum constraints) becomes two layers of 2,500. Fuzzed against the plain recursion on 2,000 random grids with $m, n ≤ 3$, $maxMove ≤ 6$; at $m = 8$, $n = 50$, 23 moves from (5, 26) it returns 914,783,380 instantly, where the recursion would explore $4²³ ≈ 7 · 10¹³$ sequences.' },
      ],
      tests: [
        { input: 'find_paths(2, 2, 2, 0, 0)', expected: '6' },
        { input: 'find_paths(1, 3, 3, 0, 1)', expected: '12' },
        { input: 'find_paths(3, 3, 0, 1, 1)', expected: '0' },
        { input: 'find_paths(3, 3, 6, 1, 1)', expected: '436' },
      ],
    },
    {
      id: 'dp-space-optimization/min-insertions-palindrome', title: 'Minimum insertions to make a palindrome, in O(n) memory', level: 'hard', patterns: ['dp-interval', 'dp-subsequence'],
      statement: [{ t: 'p', text: 'Return the minimum number of characters to insert anywhere in `s` to make it a palindrome. Use $O(n)$ memory.' }],
      examples: [
        { input: 's = "zzazz"', output: '0' },
        { input: 's = "mbadm"', output: '2', explanation: '"mbdadbm" or "mdbabdm".' },
        { input: 's = "leetcode"', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 500$', 'lowercase English letters'],
      hints: [
        'Interval state $f(i, j)$ for $s[i … j]$: equal ends → $f(i + 1, j − 1)$; else $1 + min(f(i + 1, j), f(i, j − 1))$.',
        'The stencil is down-left, down and left: the LCS stencil mirrored. Iterate $i$ downwards, $j$ upwards.',
        'One row indexed by $j$, plus a `diag` holding the old `row[j - 1]`, which is $f(i + 1, j − 1)$.',
      ],
      bruteForce: {
        idea: 'Plain recursion on the two ends.',
        code: `def min_insertions(s):
    def f(i, j):
        if i >= j:
            return 0
        if s[i] == s[j]:
            return f(i + 1, j - 1)
        return 1 + min(f(i + 1, j), f(i, j - 1))
    return f(0, len(s) - 1)`,
        time: 'exponential', space: '$O(n)$ depth',
      },
      optimized: {
        idea: 'The interval table rolled into one row with a diagonal temporary.',
        code: `def min_insertions(s):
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
    return row[n - 1]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Recurrence.** If $s[i] = s[j]$, they can be the outer pair of the final palindrome with no insertion. Otherwise one of them gets a new partner inserted on the other side (cost 1) and the rest is a smaller interval; an optimal solution must do one of the two, because the outer pair of the final palindrome cannot be $s[i]$ and $s[j]$ themselves. (Equivalently, the answer is $n − LPS(s)$.)' },
        { t: 'p', text: '**Rolling.** At row $i$ (descending), `row[j]` before its update holds $f(i + 1, j)$ and `row[j - 1]` after its update holds $f(i, j − 1)$. `diag` starts at $f(i + 1, i) = 0$ (empty interval) and is set to the old `row[j]` = $f(i + 1, j)$, which is the next cell\'s $f(i + 1, (j + 1) − 1)$. Cell `row[i]` is never written in row $i$ and holds $f(·, i) = 0$ for the single character. Fuzzed against the recursion and against $n − LPS$ by brute force on 3,000 random strings over {a, b, c}, $n ≤ 11$.' },
      ],
      tests: [
        { input: "min_insertions('zzazz')", expected: '0' },
        { input: "min_insertions('mbadm')", expected: '2' },
        { input: "min_insertions('leetcode')", expected: '5' },
        { input: "min_insertions('a')", expected: '0' },
        { input: "min_insertions('ab')", expected: '1' },
      ],
    },
    {
      id: 'dp-space-optimization/interleave-linear', title: 'Interleaving string with O(min(m, n)) memory', level: 'interview', patterns: ['dp-subsequence', 'dp-2d'],
      statement: [{ t: 'p', text: 'Decide whether `s3` is an interleaving of `s1` and `s2` (all their characters, each string\'s order kept), using memory proportional to the shorter of `s1` and `s2`. This is the usual follow-up to the table solution.' }],
      examples: [
        { input: 's1 = "aabcc", s2 = "dbbca", s3 = "aadbbcbcac"', output: 'True' },
        { input: 's1 = "aabcc", s2 = "dbbca", s3 = "aadbbbaccc"', output: 'False' },
        { input: 's1 = "", s2 = "", s3 = ""', output: 'True' },
      ],
      constraints: ['$0 ≤ m, n ≤ 100$', '$0 ≤ |s3| ≤ 200$'],
      hints: [
        '$V(i, j)$ reads $V(i − 1, j)$ (up) and $V(i, j − 1)$ (left).',
        'Up and left: one row, left to right; `row[j]` is still the old up when you read it.',
        'The problem is symmetric in $s1$ and $s2$: swap to make the row the shorter one.',
      ],
      bruteForce: {
        idea: 'Plain recursion: the next character of $s3$ comes from $s1$ or from $s2$.',
        code: `def is_interleave(s1, s2, s3):
    if len(s1) + len(s2) != len(s3):
        return False
    def go(i, j):
        if i == len(s1) and j == len(s2):
            return True
        k = i + j
        return ((i < len(s1) and s1[i] == s3[k] and go(i + 1, j)) or
                (j < len(s2) and s2[j] == s3[k] and go(i, j + 1)))
    return go(0, 0)`,
        time: 'exponential in the worst case', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'One boolean row over the shorter string, swept left to right.',
        code: `def is_interleave(s1, s2, s3):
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
    return row[n]`,
        time: '$O(m n)$', space: '$O(min(m, n))$',
      },
      whyItWorks: [
        { t: 'p', text: 'The recurrence $V(i, j) = (V(i − 1, j)$ and $s1[i − 1] = s3[i + j − 1])$ or $(V(i, j − 1)$ and $s2[j − 1] = s3[i + j − 1])$ is from [String DP](#string-dp). Swept left to right, `row[j]` is read before being written, so it is still $V(i − 1, j)$, and `row[j - 1]` was written earlier in this row, so it is $V(i, j − 1)$: the up/left stencil needs no temporary. Every cell is written (including `row[0]` from row 1 on), so no stale value survives. Swapping $s1$ and $s2$ does not change the answer: an interleaving is a merge, and merges are symmetric. Fuzzed against the recursion on 3,000 random cases (half of them true interleavings).' },
      ],
      tests: [
        { input: "is_interleave('aabcc', 'dbbca', 'aadbbcbcac')", expected: 'True' },
        { input: "is_interleave('aabcc', 'dbbca', 'aadbbbaccc')", expected: 'False' },
        { input: "is_interleave('', '', '')", expected: 'True' },
        { input: "is_interleave('aab', 'abc', 'abaabc')", expected: 'True' },
        { input: "is_interleave('ab', '', 'ba')", expected: 'False' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-direction', prompt: [{ t: 'p', text: 'A one-row update reads `row[j]` (up) and `row[j - w]` (up, $w$ columns left), both from the **previous** row. Which sweep is correct?' }], options: [
        { text: 'Right to left', correct: true, why: 'Cells $≤ j$ have not been written in this row yet, so both reads see the previous row.' },
        { text: 'Left to right', correct: false, why: '`row[j - w]` would already hold the current row: the item is used twice (unbounded behaviour).' },
        { text: 'Either', correct: false, why: 'Only one direction keeps the cells it reads untouched.' },
        { text: 'Neither; it needs two rows', correct: false, why: 'Right to left works with one row; a temporary is needed only when the stencil reads both the new left and the old diagonal.' },
      ] },
      { type: 'short', id: 'kc-alias', prompt: [{ t: 'p', text: 'An LCS with `prev = cur` aliasing (both lists allocated once). What does it return for ("ab", "bb")? (The correct answer is 1.)' }], accept: ['2'], why: 'From the second row on, `prev[j - 1]` is the value just written in the same row, so the `b` of "ab" is matched with both `b`s.' },
      { type: 'truefalse', id: 'kc-time', prompt: [{ t: 'p', text: 'Rolling an $m × n$ table into one row reduces the running time from $Θ(m n)$ to $Θ(n)$.' }], answer: false, why: 'The same $m n$ cells are computed; only memory falls. Measured: 3.3 s vs 3.4 s at 4000 × 4000.' },
      { type: 'mcq', id: 'kc-cannot', prompt: [{ t: 'p', text: 'Which of these **cannot** be computed from a two-row LCS?' }], options: [
        { text: 'An actual longest common subsequence (its characters)', correct: true, why: 'The walk back needs moves from every row. Keep choice bytes or use Hirschberg.' },
        { text: 'The LCS length', correct: false, why: 'It is the last cell of the last row.' },
        { text: 'The edit distance with only inserts and deletes, $m + n − 2 · LCS$', correct: false, why: 'Only the length is needed.' },
        { text: 'The LCS of $a$ with every prefix of $b$', correct: false, why: 'That is exactly the last row.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-diag', prompt: [{ t: 'p', text: 'In the one-row LCS, why is `diag = up` executed at the end of each iteration?' }], options: [
        { text: '`up` is the old $L(i − 1, j)$, which is the diagonal $L(i − 1, (j + 1) − 1)$ of the next cell', correct: true, why: 'The next cell needs the old value of this cell, which is about to be lost.' },
        { text: 'To reset the diagonal for the next row', correct: false, why: 'The reset to 0 (the border) happens at the start of each row.' },
        { text: 'Because `up` and `diag` are equal on a match', correct: false, why: 'They are not in general.' },
        { text: 'It is an optimization and can be removed', correct: false, why: 'Without it the diagonal is wrong: LCS("a", "aa") = 2.' },
      ] },
      { type: 'mcq', id: 'mcq-orient', prompt: [{ t: 'p', text: 'Edit distance between a 10⁶-character string and a 100-character string, rolled. How much memory, in cells?' }], options: [
        { text: 'About 101, by putting the short string along the row', correct: true, why: 'Edit distance is symmetric, so the row can be over the shorter string: $O(min(m, n))$.' },
        { text: 'About 10⁶', correct: false, why: 'That is the row over the long string; correct but wasteful.' },
        { text: 'About 10⁸', correct: false, why: 'That is the full table.' },
        { text: '2', correct: false, why: 'A row is needed, not just two values.' },
      ] },
      { type: 'complexity', id: 'cx-hirsch', prompt: [{ t: 'p', text: 'Hirschberg\'s algorithm on strings of lengths $m$ and $n$. Time and extra space?' }], options: [
        { text: '$Θ(m n)$ time (at most about $2 m n$ cells), $O(m + n)$ space', correct: true, why: 'Each recursion level costs half the area of the previous one: $m n (1 + 1/2 + …)$; memory is a few rows plus the recursion.' },
        { text: '$Θ(m n log m)$ time', correct: false, why: 'The levels do not each cost $m n$; the areas halve.' },
        { text: '$Θ(m n)$ space', correct: false, why: 'That is the table it avoids.' },
        { text: '$O((m + n) log n)$ time', correct: false, why: 'Every level still computes full rows over its subproblem; the total is quadratic.' },
      ] },
      { type: 'trace', id: 'trace-distinct', prompt: [{ t: 'p', text: 'What does this print?' }], code: `t = 'ab'
c = [1, 0, 0]
for x in 'aab':
    for j in range(len(t), 0, -1):
        if x == t[j - 1]:
            c[j] += c[j - 1]
print(c)`, answer: '[1, 2, 2]', why: 'Right to left. After the first `a`: [1, 1, 0]; after the second `a`: [1, 2, 0]; after `b`: `c[2] += c[1]` → 2. Two occurrences of "ab" in "aab" (one per `a`).' },
      { type: 'truefalse', id: 'tf-memo', prompt: [{ t: 'p', text: 'A top-down memoized solution can be rolled to two rows in the same way as a table.' }], answer: false, why: 'A memo has no point at which a state is known to be dead; convert it to bottom-up with a known order first.' },
    ],
    conceptual: [
      { id: 'con-direction', question: 'State and prove the rule that decides whether an in-place one-row update must sweep left to right or right to left. Give a counterexample for the wrong choice.',
        modelAnswer: [
          { t: 'p', text: 'During a left-to-right sweep of row $i$, cells $< j$ hold row $i$ and cells $≥ j$ hold row $i − 1$; right to left, cells $> j$ hold row $i$ and $≤ j$ hold row $i − 1$. So a stencil reading up and left (new) needs left to right; one reading up and up-left (old) needs right to left; proof by the invariant, which each write maintains. Counterexample: distinct subsequences one-row left to right counts "aa" in "a" as 1 (the answer is 0), because `c[1]` already includes the current `a` when `c[2]` reads it. If both old up-left and new left are needed (LCS), keep the old value in a temporary.' },
        ],
        rubric: ['Invariant for each direction', 'Matching stencil to direction', 'Counterexample with numbers', 'Temporary when both are needed'] },
      { id: 'con-reconstruct', question: 'Why does rolling prevent reconstruction, and what are three ways to get the solution back? Compare their memory.',
        modelAnswer: [
          { t: 'p', text: 'The walk back from the final cell visits a cell in (almost) every row, but rolling keeps only the last one or two rows. (1) Keep the full table: $Θ(m n)$ cells, measured 56 MB at 2000 × 2000. (2) Keep one row for values plus a byte (or two bits) per cell for the winning move: still $Θ(m n)$ but 1 byte per cell, measured 4.1 MB. (3) Hirschberg: split $a$ in the middle, compute the forward row of the top half and the backward row of the bottom half, choose the best split column, recurse; $O(m + n)$ space and at most about twice the time (measured 0.19 MB, 0.97 s vs 0.93 s).' },
        ],
        rubric: ['Why the walk needs old rows', 'Full table', 'Choice bytes', 'Hirschberg with its cost', 'Measured or computed memory'] },
    ],
    codingExercises: [
      { id: 'ex-distinct-row', prompt: [{ t: 'p', text: 'Write `num_distinct(s, t)` (occurrences of `t` as a subsequence of `s`) using a single list of length `len(t) + 1`.' }],
        starterCode: `def num_distinct(s, t):
    # your code here
    pass`,
        solution: `def num_distinct(s, t):
    c = [1] + [0] * len(t)
    for x in s:
        for j in range(len(t), 0, -1):      # up and up-left only: right to left
            if x == t[j - 1]:
                c[j] += c[j - 1]
    return c[-1]`,
        tests: [
          { input: "num_distinct('rabbbit', 'rabbit')", expected: '3' },
          { input: "num_distinct('babgbag', 'bag')", expected: '5' },
          { input: "num_distinct('a', 'aa')", expected: '0' },
          { input: "num_distinct('', '')", expected: '1' },
        ] },
      { id: 'ex-wildcard-rows', prompt: [{ t: 'p', text: 'Write `is_match(s, p)` for wildcard matching (`?` any one character, `*` any sequence) using two rows of length `len(p) + 1`. Remember that row 0 is not all False.' }],
        starterCode: `def is_match(s, p):
    # your code here
    pass`,
        solution: `def is_match(s, p):
    n = len(p)
    prev = [True] + [False] * n              # row 0: "" vs p[:j]
    for j in range(1, n + 1):
        prev[j] = p[j - 1] == '*' and prev[j - 1]
    for x in s:
        cur = [False] * (n + 1)              # column 0: a non-empty s never matches ""
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                cur[j] = cur[j - 1] or prev[j]
            else:
                cur[j] = p[j - 1] in ('?', x) and prev[j - 1]
        prev = cur
    return prev[n]`,
        tests: [
          { input: "is_match('adceb', '*a*b')", expected: 'True' },
          { input: "is_match('acdcb', 'a*c?b')", expected: 'False' },
          { input: "is_match('', '*')", expected: 'True' },
          { input: "is_match('a', '*a')", expected: 'True' },
          { input: "is_match('ab', '')", expected: 'False' },
        ] },
      { id: 'ex-knight', prompt: [{ t: 'p', text: 'Write `knight_probability(n, k, row, column)`: a knight on an $n × n$ board makes $k$ uniformly random knight moves (it may jump off, and then stops). Return the probability that it is still on the board after $k$ moves. Keep only two $n × n$ layers.' }],
        starterCode: `def knight_probability(n, k, row, column):
    # your code here
    pass`,
        solution: `def knight_probability(n, k, row, column):
    moves = ((1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2))
    cur = [[0.0] * n for _ in range(n)]
    cur[row][column] = 1.0
    for _ in range(k):
        nxt = [[0.0] * n for _ in range(n)]
        for r in range(n):
            for c in range(n):
                if cur[r][c]:
                    for dr, dc in moves:
                        nr, nc = r + dr, c + dc
                        if 0 <= nr < n and 0 <= nc < n:
                            nxt[nr][nc] += cur[r][c] / 8
        cur = nxt                              # layer t + 1 reads only layer t
    return sum(map(sum, cur))`,
        tests: [
          { input: 'knight_probability(3, 2, 0, 0)', expected: '0.0625' },
          { input: 'knight_probability(1, 0, 0, 0)', expected: '1.0' },
          { input: 'round(knight_probability(8, 30, 6, 4), 6)', expected: '0.000191' },
        ] },
    ],
    masteryChallenge: {
      id: 'dp-space-optimization/lcs-linear-space', title: 'Return an LCS using O(m + n) memory', level: 'hard', patterns: ['dp-subsequence', 'divide-and-conquer'],
      statement: [
        { t: 'p', text: 'Write `lcs_string(a, b)` returning one longest common subsequence of `a` and `b` (any one, if there are several) while never storing more than a constant number of rows of length $O(n)$, plus recursion. A full $m × n$ table (or a choice table) is not allowed.' },
      ],
      examples: [
        { input: 'a = "ABCBDAB", b = "BDCAB"', output: '"BDAB"', explanation: 'Any LCS of length 4 is accepted ("BCAB", "BCBA" …).' },
        { input: 'a = "abc", b = "xyz"', output: '""' },
      ],
      constraints: ['$0 ≤ m, n ≤ 5000$', 'memory $O(m + n)$'],
      hints: [
        'The one-row LCS gives the LCS of $a$ with **every** prefix of $b$ (the whole last row).',
        'Split $a$ in the middle. Compute the forward row for the top half and the row for the reversed bottom half against reversed $b$.',
        'Choose the column $k$ maximising top[k] + bottom[n − k]; recurse on $(a₁, b[:k])$ and $(a₂, b[k:])$. Base cases: empty side, or a single character.',
      ],
      bruteForce: {
        idea: 'The full table and the usual walk back (uses $Θ(m n)$ memory; the reference to check against).',
        code: `def lcs_string(a, b):
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            L[i][j] = L[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(L[i - 1][j], L[i][j - 1])
    out, i, j = [], m, n
    while i and j:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1]); i -= 1; j -= 1
        elif L[i - 1][j] >= L[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return ''.join(reversed(out))`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      optimized: {
        idea: 'Hirschberg: forward and backward last rows, best split column, recurse.',
        code: `def lcs_string(a, b):
    def last_row(x, y):
        row = [0] * (len(y) + 1)
        for ch in x:
            diag = 0
            for j in range(1, len(y) + 1):
                up = row[j]
                row[j] = diag + 1 if ch == y[j - 1] else max(up, row[j - 1])
                diag = up
        return row
    if not a or not b:
        return ''
    if len(a) == 1:
        return a if a in b else ''
    mid = len(a) // 2
    top = last_row(a[:mid], b)
    bottom = last_row(a[mid:][::-1], b[::-1])
    n = len(b)
    k = max(range(n + 1), key=lambda j: top[j] + bottom[n - j])
    return lcs_string(a[:mid], b[:k]) + lcs_string(a[mid:], b[k:])`,
        time: '$O(m n)$ (≤ about $2 m n$ cell updates)', space: '$O(m + n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every common subsequence of $a$ and $b$ splits into a part matched in $a₁$ and a part matched in $a₂$; since matched positions increase, the first part lies in some $b[:k]$ and the second in $b[k:]$. So $LCS(a, b) = max over k$ of $LCS(a₁, b[:k]) + LCS(a₂, b[k:])$, and concatenating optimal solutions of the two halves at the maximising $k$ is a common subsequence of that length. `top[k]` and `bottom[n - k]` are exactly the two terms (the second via reversal: a common subsequence of two strings, reversed, is a common subsequence of the reversed strings). Induction on $|a|$ proves the result optimal. Area halves at each level, so the time is at most about $2 m n$; only rows and the recursion stack are stored. Fuzzed on 3,000 random pairs (alphabet {a, b, c}, lengths ≤ 9): the output is a common subsequence of both and its length equals the full-table LCS.' },
      ],
      tests: [
        { input: "len(lcs_string('ABCBDAB', 'BDCAB'))", expected: '4' },
        { input: "lcs_string('abc', 'xyz')", expected: "''" },
        { input: "lcs_string('abcde', 'ace')", expected: "'ace'" },
        { input: "lcs_string('', '')", expected: "''" },
        { input: "len(lcs_string('AGGTAB', 'GXTXAYB'))", expected: '4' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Rule:** keep exactly what some future cell still reads. Read the **stencil** first; time does not change, memory does.',
      '**Two rows:** `prev` + a **new** `cur` each row. Bugs: aliasing (`prev = cur` on one list: LCS("ab", "bb") = 2) and forgetting the border (`cur[0] = i`: edit "ab" → "b" = 0).',
      '**One row, direction:** reads up + left (new) → left to right; up + up-left (old) → right to left (invariant: unvisited cells are still the previous row). Wrong way = reuse (distinct "a" for "aa" → 1; 0/1 knapsack turns unbounded).',
      '**Diagonal temp:** LCS / edit distance read up, left and up-left: save `up` before writing, it is the next cell\'s diagonal. Using `row[j - 1]` gives LCS("a", "aa") = 2. Edit distance starts each row with `diag = row[0]`, then `row[0] = i`.',
      '**Orientation:** row over the shorter string, $O(min(m, n))$, for symmetric problems. Interval tables with a local stencil roll too ($i$ down, $j$ up); split-point interval DP does not.',
      '**Cannot roll:** reconstruction, reads of arbitrary earlier states, top-down memos. Use choice bytes (4.1 MB vs 56 MB at 2000²) or **Hirschberg** [Advanced]: middle split, forward + backward rows, best $k$, recurse; ≤ 2 m n time, $O(m + n)$ space.',
      '**Measured:** LCS 4000²: 240 MB table vs 0.20 MB two rows vs 0.14 MB one row; 3.3 / 3.1 / 3.4 s.',
    ],
    complexity: [
      { operation: 'table → two rows → one row', worst: '$Θ(m n)$ each', space: '$Θ(m n)$ → $Θ(n)$ → $Θ(min(m, n))$', why: 'Same cells, fewer stored.' },
      { operation: 'choice bytes', worst: '$Θ(m n)$', space: '$m n$ bytes', why: 'One move per cell, for reconstruction.' },
      { operation: 'Hirschberg', worst: '≤ $2 m n$', space: '$O(m + n)$', why: 'Areas halve per level.' },
    ],
    templates: [
      { id: 'tpl-one-row-diag', title: 'One row with the diagonal temporary (LCS / edit distance shape)', code: `def one_row(a, b):
    row = list(range(len(b) + 1))            # row 0 (edit distance border)
    for i, x in enumerate(a, 1):
        diag, row[0] = row[0], i             # old border, new border
        for j in range(1, len(b) + 1):
            up = row[j]
            row[j] = diag if x == b[j - 1] else 1 + min(up, row[j - 1], diag)
            diag = up
    return row[-1]

print(one_row('horse', 'ros'))
# 3` },
      { id: 'tpl-right-to-left', title: 'One row, right to left (reads up and up-left only)', code: `def count_occurrences(s, t):
    c = [1] + [0] * len(t)
    for x in s:
        for j in range(len(t), 0, -1):
            if x == t[j - 1]:
                c[j] += c[j - 1]
    return c[-1]

print(count_occurrences('babgbag', 'bag'))
# 5` },
    ],
  },

  flashcards: [
    { id: 'fc-rule', front: 'The space-optimization rule?', back: 'Keep exactly the values a future cell still reads. Read the stencil.' },
    { id: 'fc-alias', front: 'Aliasing bug?', back: 'prev = cur on lists allocated once → one list. LCS("ab", "bb") = 2. Build a new cur or swap and overwrite.' },
    { id: 'fc-border', front: 'Border bug in rolled edit distance?', back: 'Forgetting cur[0] = i each row: "ab" → "b" becomes 0.' },
    { id: 'fc-ltr', front: 'When left to right in place?', back: 'Cell reads up (old) and left (new): grid paths, unbounded knapsack.' },
    { id: 'fc-rtl', front: 'When right to left in place?', back: 'Cell reads up and up-left (old only): 0/1 knapsack, distinct subsequences.' },
    { id: 'fc-diag', front: 'LCS in one row?', back: 'Save up = row[j] before writing; diag = up afterwards; match → diag + 1.' },
    { id: 'fc-orient', front: 'O(min(m, n)) space?', back: 'Put the shorter string along the row (symmetric problems: swap the arguments).' },
    { id: 'fc-cannot', front: 'When can a table not be rolled?', back: 'Reconstruction, reads of arbitrary earlier states (split points, LIS), top-down memo.' },
    { id: 'fc-choice', front: 'Reconstruction with little memory?', back: 'One row + choice bytes (1 byte per cell), or Hirschberg (O(m + n)).' },
    { id: 'fc-hirsch', front: 'Hirschberg in one line?', back: 'Split a in half; forward row of top + backward row of bottom; best split k; recurse. ≤ 2mn time, O(m + n) space.' },
    { id: 'fc-measured', front: 'LCS 4000 × 4000 memory in CPython?', back: 'Full table 240 MB; two rows 0.20 MB; one row 0.14 MB; same time ≈ 3.3 s.' },
  ],
};
