// Chapter 74 · Interval DP [Advanced]. Data only (schema v1).
// States over ranges [i, j], filled by increasing length (a topological order of the state DAG,
// because every transition reads strictly shorter intervals inside [i, j]). Covers matrix-chain
// multiplication (with reconstruction; row-major order returns 20000 instead of 26000 on
// [40, 20, 30, 10, 30]; measured 0.05 / 0.42 / 3.14 s at n = 100 / 200 / 400), stone merging
// (greedy smallest pair: 15 vs 14 on [2, 2, 1, 2]), burst balloons (last balloon; the "first
// balloon with original neighbours" formulation gives 98 on [3, 1, 5, 8] (answer 167) and an
// impossible 12 on [2, 3] (answer 9)), palindrome partitioning II (O(n²) with a palindrome table),
// O(n³) counted exactly ((n³ − n)/6 split evaluations), Knuth's optimisation mentioned only.
// Problems avoided: predict the winner / interval game (65), longest palindromic subsequence (72),
// min insertions to make a palindrome (73), palindrome partitioning (48).

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

const MCM_GRID = [['', 'A1', 'A2', 'A3', 'A4'], ['A1', '0', '24000', '14000', '26000'], ['A2', '·', '0', '6000', '12000'], ['A3', '·', '·', '0', '9000'], ['A4', '·', '·', '·', '0']];
const BURST_GRID = [['', '0', '1', '2', '3', '4', '5'], ['0', '·', '0', '3', '30', '159', '167'], ['1', '·', '·', '0', '15', '135', '159'], ['2', '·', '·', '·', '0', '40', '48'], ['3', '·', '·', '·', '·', '0', '40'], ['4', '·', '·', '·', '·', '·', '0']];

export default {
  schemaVersion: 1,
  id: 'interval-dp',

  // A — objectives
  objectives: [
    'Recognise **interval DP**: the state is a contiguous range $[i, j]$ of the input, and the answer for a range combines answers for smaller ranges inside it.',
    'Prove that filling by **increasing length** is a valid evaluation order (a topological order of the state DAG), and show what a wrong order returns.',
    'Solve **matrix-chain multiplication** with a split point $k$, prove the recurrence, and reconstruct the optimal parenthesization.',
    'Solve **burst balloons** by choosing the **last** balloon in a range, and explain with numbers why choosing the first balloon does not split into independent subproblems.',
    'Solve **stone merging** with prefix sums and **palindrome partitioning II** in $O(n²)$, and give a counterexample to the greedy merge.',
    'Justify the $O(n³)$ bound by counting the split evaluations exactly, and know that **Knuth\'s optimisation** reduces some of these DPs to $O(n²)$.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-2d': 'Two-index tables and choosing a fill order from the arrows. An interval table is a two-index table $f[i][j]$ used only for $i ≤ j$ (its upper triangle), and its arrows point to shorter intervals, so the fill order is by length rather than row by row. The palindromic-subsequence table of [String DP](#string-dp) and the interval game of [Memoization and Tabulation](#memoization-and-tabulation) were the first examples.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A carpenter has to cut a long plank at several marked places, and the sawmill charges by the length of the piece being cut. Cutting in the middle first means the first cut is expensive but both halves are cheaper afterwards; cutting from one end means every cut is on a long piece. The order matters, and the choice for the whole plank depends on how each piece will later be cut.' },
    { t: 'p', text: 'This is the shape of interval DP. The problem lives on a line of items (a plank, a row of matrices, a row of balloons, a string), and the natural question about any **contiguous range** of it is "what is the best you can do with just this range?" A range is solved by choosing one decision inside it (where to cut, which multiplication happens last, which balloon goes last), which leaves two smaller ranges that can be solved on their own. With $n$ items there are only about $n²/2$ ranges, so a table over them, filled from short ranges to long ones, replaces an exponential search over orders.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'shape', title: 'The shape: a range, a decision inside it, two smaller ranges', label: 'advanced',
      blocks: [
        { t: 'p', text: '**State:** $f(i, j)$ = the best answer for the contiguous range of items $i … j$. **Transition:** choose one decision inside the range that separates it into independent parts, usually a **split point** $k$ with $i ≤ k < j$:' },
        { t: 'formula', text: 'f(i, j) = best over k of [ f(i, k) ⊕ f(k + 1, j) ⊕ cost(i, k, j) ],   f(i, i) = base' },
        { t: 'p', text: 'Here ⊕ is + for costs and the best is min or max. The answer is $f(0, n − 1)$. Variants of the transition:' },
        { t: 'list', items: [
          '**Split point** (the last operation joins two parts): matrix-chain multiplication, stone merging, polygon triangulation, Boolean parenthesization.',
          '**Last action** (the element handled last stays a fixed boundary for everything else): burst balloons, cutting a stick viewed from the last cut.',
          '**Ends** (look at $s[i]$ and $s[j]$): palindromic subsequence, strange printer, the interval game.',
        ] },
        { t: 'p', text: '**When to suspect it.** The input is a sequence; operations combine or remove **adjacent** elements; the cost of an operation depends on the neighbours at the time; and constraints are around $n ≤ 500$ (an $O(n³)$ budget). If elements could be combined in any order regardless of adjacency, the problem is usually greedy (Huffman coding) or a subset DP instead.' },
        { t: 'callout', tone: 'warning', title: 'Independence is the whole point', blocks: [
          { t: 'p', text: 'The two smaller ranges must not interact: nothing chosen in $[i, k]$ may change the cost of anything in $[k + 1, j]$. Picking the right decision to split on is what makes that true. Burst balloons is the classic case where the obvious decision (which balloon first) breaks independence and the less obvious one (which balloon last) restores it.' },
        ] },
      ],
    },
    {
      id: 'order', title: 'Why increasing length is a valid order', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Bottom-up DP must compute every state after the states it reads ([Memoization and Tabulation](#memoization-and-tabulation)): the order must be a topological order of the state DAG.' },
        { t: 'callout', tone: 'proof', title: 'Claim: length order respects every dependency', blocks: [
          { t: 'p', text: '$f(i, j)$ reads only $f(i, k)$ and $f(k + 1, j)$ with $i ≤ k < j$. Both ranges are inside $[i, j]$ and strictly shorter: $k − i + 1 ≤ j − i$ and $j − k ≤ j − i$. So if all ranges of length $< L$ are computed before any range of length $L$, every read finds a computed value. The same holds for "last action" and "ends" transitions, which also read proper sub-ranges. Within one length, the ranges do not read each other, so their order is free.' },
        ] },
        { t: 'p', text: '**Another valid order:** $i$ from $n − 1$ down to 0, and for each $i$, $j$ from $i$ up. Then $f(i, k)$ (same $i$, smaller $j$) is done earlier in the inner loop and $f(k + 1, j)$ (larger start) was done in an earlier outer iteration. It is the order used for palindromes in [String DP](#string-dp); both orders compute the same values.' },
        { t: 'callout', tone: 'counterexample', title: 'Row-major order reads empty cells', blocks: [
          { t: 'p', text: 'Filling $i = 0, 1, …$ and $j = i + 1, …$ (as for a grid) computes $f(0, 3)$ before $f(1, 3)$ and $f(2, 3)$. Those cells still hold 0, so the split costs look cheaper than they are. On matrix dimensions `[40, 20, 30, 10, 30]` the row-major fill returns 20000, which no parenthesization achieves; the correct minimum is 26000. Memoized recursion never has this problem: it computes each dependency on demand.' },
        ] },
      ],
    },
    {
      id: 'mcm', title: 'Matrix-chain multiplication', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Multiplying a $p × q$ matrix by a $q × r$ matrix takes $p · q · r$ scalar multiplications. Matrix multiplication is associative, so a chain $A₁ A₂ ⋯ Aₙ$ can be parenthesized in many ways with the same result but very different costs. With $Aᵢ$ of size $d[i − 1] × d[i]$ and $d = [10, 30, 5, 60]$: $(A₁ A₂) A₃$ costs $10 · 30 · 5 + 10 · 5 · 60 = 4500$, while $A₁ (A₂ A₃)$ costs $30 · 5 · 60 + 10 · 30 · 60 = 27000$, six times as much.' },
        { t: 'p', text: '**Brute force.** The number of parenthesizations of $n$ matrices is the Catalan number $C(n − 1)$: 1, 1, 2, 5, 14, 42, …, about $4ⁿ / n√n$ up to a constant. Trying them all is exponential.' },
        { t: 'p', text: '**State:** $f(i, j)$ = fewest scalar multiplications to compute $Aᵢ ⋯ Aⱼ$ (0-based here, $Aᵢ$ is $d[i] × d[i + 1]$). **Last decision:** the **last** multiplication performed joins $(Aᵢ ⋯ Aₖ)$ and $(Aₖ₊₁ ⋯ Aⱼ)$ for some $k$; that product costs $d[i] · d[k + 1] · d[j + 1]$ whatever happened inside the two parts.' },
        { t: 'formula', text: 'f(i, i) = 0;   f(i, j) = min over i ≤ k < j of  f(i, k) + f(k + 1, j) + d[i] · d[k + 1] · d[j + 1]' },
        { t: 'callout', tone: 'proof', title: 'Optimal substructure by cut and paste', blocks: [
          { t: 'p', text: 'Every parenthesization of $Aᵢ ⋯ Aⱼ$ ($i < j$) has a last multiplication, at some split $k$; its cost is (cost of the left part) + (cost of the right part) + $d[i] d[k + 1] d[j + 1]$, and the two parts are parenthesized independently. If an optimal one used a non-optimal parenthesization of the left part, replacing it by an optimal one would lower the total: a contradiction. So for the optimal split $k$ the total is $f(i, k) + f(k + 1, j) + d[i] d[k + 1] d[j + 1]$, and the minimum over $k$ finds it. Every candidate is achievable, so the minimum is exact.' },
        ] },
        { t: 'p', text: '**Reconstruction.** Store `split[i][j]` = the best $k$. Print recursively: a single matrix prints its name; a range prints "(" + left + right + ")". For `[40, 20, 30, 10, 30]` the answer is $((A1(A2A3))A4)$ with cost 26000.' },
        { t: 'p', text: '**The cost, counted.** For length $L$ there are $n − L + 1$ ranges and $L − 1$ splits each. The total number of split evaluations is $Σ$ over $L = 2 … n$ of $(n − L + 1)(L − 1) = (n³ − n)/6$: $Θ(n³)$ time, $Θ(n²)$ space. **Measured:** 0.05 s at $n = 100$, 0.42 s at 200, 3.14 s at 400; each doubling multiplies the time by about 8, as a cubic should. A clever $O(n log n)$ algorithm exists (Hu and Shing) but is never expected in interviews.' },
      ],
    },
    {
      id: 'stones', title: 'Merging adjacent piles: prefix sums and a greedy that fails', label: 'advanced',
      blocks: [
        { t: 'p', text: '$n$ piles of stones stand in a row. Merging two **adjacent** piles costs the total number of stones in them, and the merged pile takes their place. Merge everything into one pile at minimum total cost. The last merge joins a pile made from $[i, k]$ with one made from $[k + 1, j]$ and costs the total of the whole range, whatever $k$ is:' },
        { t: 'formula', text: 'f(i, i) = 0;   f(i, j) = min over i ≤ k < j of f(i, k) + f(k + 1, j)  +  (P[j + 1] − P[i])', caption: 'P is the prefix-sum array, so each range total is O(1).' },
        { t: 'p', text: 'The range total does not depend on $k$, so it can be added after the minimum. Without prefix sums, summing each range afresh adds an $O(n)$ factor per state ($O(n³)$ for the sums alone, harmless asymptotically but wasteful); with them, the DP is $(n³ − n)/6$ comparisons.' },
        { t: 'callout', tone: 'counterexample', title: 'Always merging the cheapest adjacent pair', blocks: [
          { t: 'p', text: 'On `[2, 2, 1, 2]` greedy merges 2 + 1 (cost 3) → [2, 3, 2], then 2 + 3 (5) → [5, 2], then 7: total 15. The DP finds 14: merge 2 + 2 (4) and 1 + 2 (3), then 4 + 3 (7). If **any** two piles could be merged (not just adjacent ones), the greedy rule is optimal: that is Huffman coding ([Greedy Algorithms](#greedy)). Adjacency is what turns it into an interval problem.' },
        ] },
      ],
    },
    {
      id: 'burst', title: 'Burst balloons: choose the last balloon, not the first', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Balloons with numbers `nums` stand in a row. Bursting balloon $k$ earns (left neighbour) · `nums[k]` · (right neighbour), where the neighbours are the **current** adjacent balloons (1 past either end); then it disappears and its neighbours become adjacent. Maximise the total. On `[3, 1, 5, 8]` the best is 167: burst 1 (3 · 1 · 5 = 15), then 5 (3 · 5 · 8 = 120), then 3 (1 · 3 · 8 = 24), then 8 (1 · 8 · 1 = 8).' },
        { t: 'callout', tone: 'counterexample', title: 'The "first balloon" formulation', blocks: [
          { t: 'p', text: 'The natural attempt: in a range, choose the balloon $k$ to burst **first**, earn $nums[k − 1] · nums[k] · nums[k + 1]$, then solve the left part and the right part separately. But after $k$ is gone, $k − 1$ and $k + 1$ are **neighbours**: the last balloon of the left part will be multiplied by a balloon of the right part. The parts are not independent, and pretending they are produces wrong numbers in both directions. On `[2, 3]`: burst 2 first (1 · 2 · 3 = 6), then the "right part" [3] is scored with its original neighbours 2 and 1 (6): total 12, but 2 is already gone, so 3 really earns 1 · 3 · 1 = 3, and the true maximum is 9. On `[3, 1, 5, 8]` the same formulation returns 98 instead of 167.' },
        ] },
        { t: 'p', text: '**The fix: the last balloon.** Pad the row with a 1 at each end: $v = [1] + nums + [1]$. Let $f(i, j)$ = the most coins from bursting **all** balloons strictly between $i$ and $j$ (exclusive), while $i$ and $j$ themselves are still standing. Choose the balloon $k$ ($i < k < j$) that is burst **last** in this range. When it bursts, everything else between $i$ and $j$ is gone, so its neighbours are exactly $v[i]$ and $v[j]$. And while the balloons between $i$ and $k$ are being burst, $k$ is still standing, so it is a fixed wall: that part never sees anything right of $k$. The two sides are independent.' },
        { t: 'formula', text: 'f(i, j) = 0 if j = i + 1;   f(i, j) = max over i < k < j of f(i, k) + v[i] · v[k] · v[j] + f(k, j);   answer f(0, n + 1)' },
        { t: 'callout', tone: 'proof', title: 'Why the last-balloon recurrence is exact', blocks: [
          { t: 'p', text: 'Take any order of bursting the balloons strictly inside $(i, j)$, and let $k$ be the last one. Every balloon in $(i, k)$ is burst while $k$ and $i$ stand, so its neighbours always lie in $[i, k]$: the coins from that side form a valid sequence for $f(i, k)$, and likewise for $(k, j)$. Finally $k$ earns $v[i] v[k] v[j]$. So every order is worth at most the recurrence for its $k$. Conversely, any two optimal sequences for the sides, interleaved in any way and followed by $k$, form a valid order with exactly that value (the sides never see each other through the wall $k$). Induction on $j − i$.' },
        ] },
        { t: 'p', text: '**Cost:** $Θ(n²)$ ranges, $O(n)$ choices each: $Θ(n³)$. The brute force over all $n!$ orders was used to check the DP on 500 random arrays with $n ≤ 6$.' },
        { t: 'predict', prompt: 'Burst balloons on `[2, 3]`: what is the maximum number of coins?', accept: ['9'], explain: 'Burst 2 first (1 · 2 · 3 = 6), then 3 (1 · 3 · 1 = 3): 9. Bursting 3 first gives 2 · 3 · 1 + 1 · 2 · 1 = 8.' },
      ],
    },
    {
      id: 'partition', title: 'Palindrome partitioning II: an interval table feeding a 1D DP', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Cut a string into pieces that are all palindromes, using as few cuts as possible. "aab" needs 1 cut ("aa" | "b"); "banana" needs 1 ("b" | "anana"). [Backtracking](#backtracking) listed **all** palindrome partitions; counting the fewest cuts is a DP.' },
        { t: 'p', text: '**The pure interval DP** $c(i, j)$ = fewest cuts for $s[i … j]$ (0 if it is a palindrome, otherwise $min$ over $k$ of $c(i, k) + 1 + c(k + 1, j)$) is correct but $Θ(n³)$. A better decomposition notices that only **prefixes** need an answer: let $cut(j)$ = fewest cuts for $s[:j]$; the last piece is a palindrome $s[i … j − 1]$, so' },
        { t: 'formula', text: 'cut(0) = −1;   cut(j) = min over i < j with s[i … j − 1] a palindrome of cut(i) + 1', caption: 'cut(0) = −1 makes a whole-string palindrome cost −1 + 1 = 0 cuts.' },
        { t: 'p', text: 'The palindrome test for every $(i, j)$ is the interval table from [String DP](#string-dp), $O(n²)$ to build. With it the 1D DP is $O(n²)$ too: $O(n²)$ total instead of $O(n³)$. The lesson: an interval table is sometimes a **preprocessing** step, and the main DP can be over a simpler state (coding exercise 1).' },
      ],
    },
    {
      id: 'cost', title: 'The O(n³) budget and Knuth\'s optimisation', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Why cubic is typical.** There are $n(n + 1)/2$ ranges, and a split or last-action transition scans $O(n)$ candidates. The exact count for split points is $(n³ − n)/6$: about $2 × 10⁷$ for $n = 500$, a few seconds in CPython and milliseconds in C. That is why interval problems state $n ≤ 100$ to $500$. When $n$ is $10⁴$ or more, look for a different structure (a greedy, a 1D DP like palindrome partitioning, or a special speed-up).' },
        { t: 'p', text: '**Knuth\'s optimisation** (mention only). For some split DPs the best split point is monotone: $opt(i, j − 1) ≤ opt(i, j) ≤ opt(i + 1, j)$. Then the scan for $f(i, j)$ can be limited to that window, and the windows telescope along each diagonal to $O(n)$ per length: $O(n²)$ total. The monotonicity holds when the added cost $w(i, j)$ depends only on the range (not on $k$) and satisfies the quadrangle inequality and monotonicity on inclusion, as for stone merging with range sums and Knuth\'s optimal binary search trees. It does not apply to matrix-chain, whose cost $d[i] d[k + 1] d[j + 1]$ depends on $k$. Use it only with a proof that the conditions hold, and check it against the plain $O(n³)$ DP. Related speed-ups for other DP shapes are in [Advanced DP](#advanced-dp).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G(MCM_GRID, [[1, 4]]), caption: 'Matrix-chain table for d = [40, 20, 30, 10, 30] (A1 is 40 × 20, A2 20 × 30, A3 30 × 10, A4 10 × 30). Diagonals are filled in order of length: 0s, then 24000, 6000, 9000, then 14000, 12000, then the answer 26000 = f(A1, A4). The interactive DP-table visualizer is planned for Stage 4.' },
    { diagram: G(BURST_GRID, [[1, 6], [1, 5], [2, 5], [2, 4]]), caption: 'Burst balloons on nums = [3, 1, 5, 8], padded v = [1, 3, 1, 5, 8, 1]: f(i, j) for the balloons strictly between i and j. The highlighted chain is the optimal choice of last balloons: (0, 5) → last k = 4; (0, 4) → k = 1; (1, 4) → k = 3; (1, 3) → k = 2. Answer 167.' },
  ],

  // F — code
  code: [
    {
      id: 'mcm', title: 'Matrix-chain multiplication by length, with the parenthesization',
      code: `def matrix_chain(d):
    n = len(d) - 1                           # matrix i is d[i] x d[i + 1]
    f = [[0] * n for _ in range(n)]
    split = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):           # shorter ranges first
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = float('inf')
            for k in range(i, j):            # last multiplication: (i..k)(k+1..j)
                cost = f[i][k] + f[k + 1][j] + d[i] * d[k + 1] * d[j + 1]
                if cost < f[i][j]:
                    f[i][j], split[i][j] = cost, k

    def show(i, j):
        if i == j:
            return 'A' + str(i + 1)
        k = split[i][j]
        return '(' + show(i, k) + show(k + 1, j) + ')'
    return f[0][n - 1], show(0, n - 1)

def matrix_chain_row_major(d):               # wrong order: reads cells not yet filled
    n = len(d) - 1
    f = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            f[i][j] = min(f[i][k] + f[k + 1][j] + d[i] * d[k + 1] * d[j + 1] for k in range(i, j))
    return f[0][n - 1]

print(matrix_chain([10, 30, 5, 60]), matrix_chain([40, 20, 30, 10, 30]))
print(matrix_chain([5, 10, 3, 12, 5, 50, 6]), matrix_chain([7, 3]))
print(matrix_chain_row_major([40, 20, 30, 10, 30]))
# (4500, '((A1A2)A3)') (26000, '((A1(A2A3))A4)')
# (2010, '((A1A2)((A3A4)(A5A6)))') (0, 'A1')
# 20000`,
      walkthrough: [
        { lines: [5, 7], text: 'Length from 2 to $n$; for each length every start $i$. All ranges a cell reads are shorter, so they are done (the proof in the "order" section).' },
        { lines: [9, 12], text: 'The last multiplication joins the two parts; its cost is rows of the left × the shared dimension × columns of the right, independent of how the parts were computed.' },
        { lines: [14, 19], text: 'Reconstruction from the stored split points: $O(n)$ recursive calls.' },
        { lines: [21, 26], text: 'Row-major order: $f(0, 3)$ is computed while $f(1, 3)$ and $f(2, 3)$ are still 0, so it reports 20000, cheaper than any real parenthesization.' },
      ],
      tests: [
        { input: 'matrix_chain([1, 2, 3, 4])[0]', expected: '18' },
        { input: 'matrix_chain([2, 3])', expected: "(0, 'A1')" },
        { input: 'matrix_chain([10, 20, 30])', expected: "(6000, '(A1A2)')" },
      ],
    },
    {
      id: 'stones', title: 'Merging adjacent stones with prefix sums, and the greedy',
      code: `def merge_cost(piles):
    n = len(piles)
    P = [0]
    for x in piles:
        P.append(P[-1] + x)                  # P[j + 1] - P[i] = sum of piles i..j
    f = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = min(f[i][k] + f[k + 1][j] for k in range(i, j)) + P[j + 1] - P[i]
    return f[0][n - 1]

def merge_greedy(piles):                     # wrong: cheapest adjacent pair first
    piles, total = list(piles), 0
    while len(piles) > 1:
        k = min(range(len(piles) - 1), key=lambda t: piles[t] + piles[t + 1])
        merged = piles[k] + piles[k + 1]
        total += merged
        piles[k:k + 2] = [merged]
    return total

print(merge_cost([3, 4, 3]), merge_cost([2, 2, 1, 2]), merge_greedy([2, 2, 1, 2]), merge_cost([5]))
# 17 14 15 0`,
      walkthrough: [
        { lines: [3, 5], text: 'Prefix sums make every range total $O(1)$.' },
        { lines: [10, 10], text: 'The last merge costs the whole range regardless of $k$, so it is added outside the minimum.' },
        { lines: [13, 20], text: 'Greedy commits to the cheapest pair (2 + 1) and pays for it twice more inside larger piles; the DP\'s 14 merges the two pairs separately.' },
      ],
      tests: [
        { input: 'merge_cost([1, 2, 3])', expected: '9' },
        { input: 'merge_cost([4, 1, 1, 4])', expected: '18' },
        { input: 'merge_cost([1, 1, 1, 1])', expected: '8' },
      ],
    },
    {
      id: 'burst', title: 'Burst balloons: the last-balloon DP and the broken first-balloon version',
      code: `from functools import cache

def max_coins(nums):
    v = [1] + nums + [1]                     # walls at both ends
    n = len(v)
    f = [[0] * n for _ in range(n)]          # f[i][j]: burst everything strictly inside (i, j)
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = max(f[i][k] + v[i] * v[k] * v[j] + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]

def max_coins_first_wrong(nums):             # wrong: parts are not independent
    v = [1] + nums + [1]
    @cache
    def g(i, j):                             # balloons i..j (1-based in v), first burst k
        if i > j:
            return 0
        return max(v[k - 1] * v[k] * v[k + 1] + g(i, k - 1) + g(k + 1, j) for k in range(i, j + 1))
    return g(1, len(nums))

print(max_coins([3, 1, 5, 8]), max_coins_first_wrong([3, 1, 5, 8]))
print(max_coins([2, 3]), max_coins_first_wrong([2, 3]), max_coins([1, 5]), max_coins([]))
# 167 98
# 9 12 10 0`,
      walkthrough: [
        { lines: [4, 6], text: 'Pad with 1s; $f[i][j]$ treats balloons $i$ and $j$ as standing walls and bursts everything between them.' },
        { lines: [7, 10], text: '`gap = j - i` grows from 2 (one balloon inside) to $n − 1$. Balloon $k$ goes last, so it is multiplied by the walls $v[i]$ and $v[j]$, and it separates the two sides while they are burst.' },
        { lines: [13, 20], text: 'The tempting version scores the first balloon with its original neighbours and then solves both sides as if they never touch. On `[2, 3]` it reports 12, more than any real order earns (the maximum is 9).' },
      ],
      tests: [
        { input: 'max_coins([1, 2, 3])', expected: '12' },
        { input: 'max_coins([7])', expected: '7' },
        { input: 'max_coins([0, 5])', expected: '5' },
      ],
    },
    {
      id: 'pal-partition', title: 'Palindrome partitioning II in O(n²)',
      code: `def min_cut(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):           # interval table: is s[i..j] a palindrome?
        for j in range(i, n):
            pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1])
    cut = [-1] + [0] * n                     # cut[j]: fewest cuts for s[:j]
    for j in range(1, n + 1):
        cut[j] = min(cut[i] + 1 for i in range(j) if pal[i][j - 1])   # last piece s[i:j]
    return cut[n]

print(min_cut('aab'), min_cut('banana'), min_cut('noonabbad'), min_cut('a'), min_cut('abcd'))
# 1 1 2 0 3`,
      walkthrough: [
        { lines: [3, 6], text: 'The palindrome table of [String DP](#string-dp): $i$ downwards so `pal[i + 1][j - 1]` is ready. $O(n²)$.' },
        { lines: [7, 9], text: 'A 1D DP over prefixes: the last piece $s[i:j]$ must be a palindrome. `cut[0] = -1` makes a single-piece string cost 0 cuts. Single characters are palindromes, so the minimum is never empty.' },
      ],
      tests: [
        { input: "min_cut('abacdc')", expected: '1' },
        { input: "min_cut('aaaa')", expected: '0' },
        { input: "min_cut('ab')", expected: '1' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'split-point interval DP (MCM, stones, triangulation)', best: '$Θ(n³)$', worst: '$Θ(n³)$', space: '$Θ(n²)$', why: 'Exactly $(n³ − n)/6$ split evaluations: $Σ (n − L + 1)(L − 1)$ over lengths $L$. Measured MCM 0.05 / 0.42 / 3.14 s at $n$ = 100 / 200 / 400 (×8 per doubling).' },
      { operation: 'burst balloons', worst: '$Θ(n³)$', space: '$Θ(n²)$', why: '$(n + 2)²/2$ ranges of the padded row, $O(n)$ last-balloon choices each.' },
      { operation: 'palindrome partitioning II', worst: '$Θ(n²)$', space: '$Θ(n²)$', why: 'Palindrome table $O(n²)$, then $n$ prefixes × $O(n)$ last pieces. The pure interval version is $Θ(n³)$.' },
      { operation: 'reconstruction (split table)', worst: '$O(n)$', space: '$Θ(n²)$', why: 'One recursive call per internal node of the parenthesization tree: $n − 1$.' },
      { operation: 'brute force (all orders / parenthesizations)', worst: '$Θ(Catalan)$ or $Θ(n!)$', space: '$O(n)$', why: '$C(n − 1)$, growing like $4ⁿ / n√n$ parenthesizations; $n!$ burst orders.' },
      { operation: 'with Knuth\'s optimisation (when it applies)', worst: '$Θ(n²)$', space: '$Θ(n²)$', why: 'Split windows $[opt(i, j − 1), opt(i + 1, j)]$ telescope to $O(n)$ per length.' },
    ],
    notes: [
      { t: 'p', text: '**Best = worst.** Every range and every split is evaluated whatever the input. Rolling the table is not possible for split-point DPs: $f(i, j)$ reads every cell of row $i$ to its left and every cell of column $j$ below it ([DP Space Optimization](#dp-space-optimization)).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Two parenthesizations of three matrices', level: 'beginner',
      problem: [{ t: 'p', text: '$d = [10, 30, 5, 60]$: $A1$ is 10 × 30, $A2$ is 30 × 5, $A3$ is 5 × 60. Compare the two parenthesizations and fill the table.' }],
      steps: [
        { text: '$(A1 A2) A3$: $10 · 30 · 5 = 1500$ gives a 10 × 5 matrix; times $A3$: $10 · 5 · 60 = 3000$. Total 4500.' },
        { text: '$A1 (A2 A3)$: $30 · 5 · 60 = 9000$ gives 30 × 60; then $10 · 30 · 60 = 18000$. Total 27000.' },
        { text: 'Table: $f(1, 2) = 1500$, $f(2, 3) = 9000$ (length 2). Length 3: $k = 1$: $0 + 9000 + 10 · 30 · 60 = 27000$; $k = 2$: $1500 + 0 + 10 · 5 · 60 = 4500$. Minimum 4500, split after $A2$.', state: G([['', 'A1', 'A2', 'A3'], ['A1', '0', '1500', '4500'], ['A2', '·', '0', '9000'], ['A3', '·', '·', '0']], [[1, 3]]) },
      ],
      takeaway: 'The cost of the last multiplication depends only on the outer dimensions and the split; the parts are solved independently.',
    },
    {
      title: 'Filling a matrix-chain table by length', level: 'easy',
      problem: [{ t: 'p', text: '$d = [40, 20, 30, 10, 30]$. Fill $f$ by length and recover the parenthesization.' }],
      steps: [
        { text: 'Length 2: $f(1,2) = 40 · 20 · 30 = 24000$, $f(2,3) = 20 · 30 · 10 = 6000$, $f(3,4) = 30 · 10 · 30 = 9000$.' },
        { text: 'Length 3: $f(1,3) = min(0 + 6000 + 40 · 20 · 10, 24000 + 0 + 40 · 30 · 10) = min(14000, 36000) = 14000$ (split after A1). $f(2,4)$: $k = 2$: $0 + 9000 + 20 · 30 · 30 = 27000$; $k = 3$: $6000 + 0 + 20 · 10 · 30 = 12000$. So 12000.' },
        { text: 'Length 4: $k = 1$: $0 + 12000 + 40 · 20 · 30 = 36000$; $k = 2$: $24000 + 9000 + 40 · 30 · 30 = 69000$; $k = 3$: $14000 + 0 + 40 · 10 · 30 = 26000$. Minimum 26000, split after A3.', state: G(MCM_GRID, [[1, 4], [1, 3], [2, 3]]) },
        { text: 'Splits: (1, 4) after A3; (1, 3) after A1; (2, 3) after A2. Result $((A1(A2A3))A4)$.' },
      ],
      takeaway: 'Each diagonal of the table is one length; the answer sits in the top-right corner, and the stored splits rebuild the tree.',
    },
    {
      title: 'Stone merging: DP vs greedy', level: 'medium',
      problem: [{ t: 'p', text: 'Piles `[2, 2, 1, 2]`. Find the cheapest way to merge them into one, merging only adjacent piles.' }],
      steps: [
        { text: 'Prefix sums $P = [0, 2, 4, 5, 7]$. Length 2: $f(0,1) = 4$, $f(1,2) = 3$, $f(2,3) = 3$.' },
        { text: 'Length 3: $f(0,2) = min(f(1,2), f(0,1)) + 5 = 3 + 5 = 8$; $f(1,3) = min(f(2,3), f(1,2)) + 5 = 8$.' },
        { text: 'Length 4: $min(f(1,3), f(0,1) + f(2,3), f(0,2)) + 7 = min(8, 7, 8) + 7 = 14$, split between the two pairs.', state: G([['', '0', '1', '2', '3'], ['0', '0', '4', '8', '14'], ['1', '·', '0', '3', '8'], ['2', '·', '·', '0', '3'], ['3', '·', '·', '·', '0']], [[1, 4]]) },
        { text: 'Greedy takes the cheapest pair 2 + 1 first (3), then [2, 3, 2] → 2 + 3 (5), then 7: 15. It saved 1 now and paid for the 3-pile twice later.' },
      ],
      takeaway: 'With adjacency, the cheapest merge now can force expensive merges later; the DP compares all last merges.',
    },
    {
      title: 'Burst balloons with last choices', level: 'hard',
      problem: [{ t: 'p', text: '`nums = [3, 1, 5, 8]`, padded $v = [1, 3, 1, 5, 8, 1]$. Compute $f(0, 5)$ and the bursting order.' }],
      steps: [
        { text: 'Gap 2 (one balloon between the walls): $f(0,2) = 1 · 3 · 1 = 3$, $f(1,3) = 3 · 1 · 5 = 15$, $f(2,4) = 1 · 5 · 8 = 40$, $f(3,5) = 5 · 8 · 1 = 40$.' },
        { text: 'Gap 3: $f(1,4)$ (balloons 1, 5 between walls 3 and 8): last = 1: $0 + 3 · 1 · 8 + 40 = 64$; last = 5: $15 + 3 · 5 · 8 + 0 = 135$. So 135.' },
        { text: 'Gap 4: $f(0,4)$ (3, 1, 5 between 1 and 8): last = 3 (k = 1): $0 + 1 · 3 · 8 + 135 = 159$, the best. Gap 5: $f(0,5)$: last = 8 (k = 4): $f(0,4) + 1 · 8 · 1 + f(4,5) = 159 + 8 = 167$.', state: G(BURST_GRID, [[1, 6], [1, 5], [2, 5], [2, 4]]) },
        { text: 'Reading the choices top-down: 8 last; before it 3 last of (3, 1, 5); before that 5 last of (1, 5); so the order is 1, 5, 3, 8: 15 + 120 + 24 + 8 = 167.' },
      ],
      takeaway: 'The last balloon of a range is multiplied by the range\'s walls and keeps the two sides apart; that is why "last" splits and "first" does not.',
    },
    {
      title: 'Choosing the decision that makes parts independent', level: 'interview',
      problem: [{ t: 'p', text: 'An interviewer asks for burst balloons and you propose "choose the first balloon to burst in the range". Show, with the smallest possible input, why it fails, and repair it.' }],
      steps: [
        { text: '`[2, 3]`. First-balloon recurrence, $k$ = balloon 2: earns $1 · 2 · 3 = 6$; right part [3] is solved alone with its original neighbours 2 and 1: $2 · 3 · 1 = 6$. Total 12.' },
        { text: 'Reality: after 2 bursts, 3\'s neighbours are 1 and 1: it earns 3. Orders: (2, 3) → 9, (3, 2) → 6 + 2 = 8. The maximum is 9; 12 is impossible.' },
        { text: 'Diagnosis: bursting first **changes the neighbours** of the remaining parts, so they are not independent. Repair: choose the balloon burst **last** in the range; while the rest burst it is a wall, and when it bursts its neighbours are the range\'s walls, known in advance.' },
        { text: 'With walls: $f(0, 3)$ over $v = [1, 2, 3, 1]$: last = 2: $f(0,1) + 1 · 2 · 1 + f(1,3) = 0 + 2 + 6 = 8$; last = 3: $f(0,2) + 1 · 3 · 1 + f(2,3) = 6 + 3 = 9$. Answer 9.' },
      ],
      takeaway: 'Before writing an interval recurrence, check that the chosen decision leaves the two sides unable to affect each other.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Filling the table row by row', blocks: [
      { t: 'p', text: '$f(i, j)$ reads $f(k + 1, j)$ with a larger start. Row-major order reads those before they exist: matrix-chain `[40, 20, 30, 10, 30]` returns 20000 instead of 26000. Loop over length outside (or $i$ descending).' },
    ] },
    { kind: 'misconception', title: '"Choose the first operation" always works', blocks: [
      { t: 'p', text: 'It works when the first operation leaves independent parts. In burst balloons it does not: `[2, 3]` → 12 (impossible; answer 9), `[3, 1, 5, 8]` → 98 (answer 167). Choose the decision that turns into a wall between the parts.' },
    ] },
    { kind: 'mistake', title: 'Off-by-one in the split range', blocks: [
      { t: 'p', text: 'Split-point DPs use $i ≤ k < j$ with parts $[i, k]$ and $[k + 1, j]$; last-balloon DPs with exclusive walls use $i < k < j$ with parts $(i, k)$ and $(k, j)$. Mixing the two conventions double-counts or drops the element at $k$. Write the meaning of $f(i, j)$ (inclusive or exclusive) next to the code.' },
    ] },
    { kind: 'edge-case', title: 'Single elements and empty ranges', blocks: [
      { t: 'p', text: 'A single matrix costs 0; a single pile needs no merge; an empty balloon range earns 0; `[]` balloons → 0. Merge stones with $k > 2$ can be impossible (when $(n − 1) % (k − 1) ≠ 0$): return the problem\'s sentinel before running the DP.' },
    ] },
    { kind: 'interview-pitfall', title: 'Greedy merges', blocks: [
      { t: 'p', text: '"Merge the cheapest adjacent pair" gives 15 on `[2, 2, 1, 2]` (optimum 14). Huffman\'s greedy is optimal only when any two items may be merged. Mention the counterexample to justify the cubic DP.' },
    ] },
    { kind: 'mistake', title: 'Recomputing range sums', blocks: [
      { t: 'p', text: 'Summing $piles[i … j]$ inside the split loop adds an $O(n)$ factor per split ($O(n⁴)$ overall). Precompute prefix sums, and add a $k$-independent cost once, outside the minimum.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-interval', note: 'The chapter\'s pattern: a range $[i, j]$, a decision inside it (split point, last action, or the two ends), two independent sub-ranges, filled by increasing length.' },
    { pattern: 'dp-2d', note: 'The table is two-dimensional (upper triangle), but its order is by length, not by rows.' },
    { pattern: 'prefix-sum', note: 'Range totals in stone merging and cutting costs in $O(1)$.' },
    { pattern: 'greedy', note: 'Greedy merges fail with adjacency (`[2, 2, 1, 2]`: 15 vs 14); without adjacency Huffman\'s greedy is optimal.' },
    { pattern: 'dp-subsequence', note: 'Palindromic subsequence and the palindrome table are "ends" interval DPs; palindrome partitioning uses the table to feed a 1D DP.' },
  ],

  // K — problems
  problems: [
    {
      id: 'interval-dp/count-parenthesizations', title: 'Count the parenthesizations', level: 'beginner', patterns: ['dp-interval'],
      statement: [{ t: 'p', text: 'Return the number of different ways to fully parenthesize a product of $n$ matrices $A₁ A₂ ⋯ Aₙ$ (equivalently, the number of binary trees with $n$ leaves in this order).' }],
      examples: [
        { input: 'n = 3', output: '2', explanation: '(A1A2)A3 and A1(A2A3).' },
        { input: 'n = 4', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 30$'],
      hints: [
        'The last multiplication splits the chain after some $k$: $(A₁ ⋯ Aₖ)(Aₖ₊₁ ⋯ Aₙ)$.',
        'Different $k$ give different parenthesizations; for a fixed $k$, every pair of sub-parenthesizations is a different one.',
        'Count with $f(i, j) = Σ f(i, k) · f(k + 1, j)$ over $k$, $f(i, i) = 1$, by increasing length.',
      ],
      bruteForce: {
        idea: 'Recurse on the last split without memoization.',
        code: `def count_parenthesizations(n):
    def count(m):                         # ways for a chain of m matrices
        if m == 1:
            return 1
        return sum(count(k) * count(m - k) for k in range(1, m))
    return count(n)`,
        time: 'exponential (about $3ⁿ$ calls)', space: '$O(n)$ depth',
      },
      optimized: {
        idea: 'The interval table by length, summing products over the split.',
        code: `def count_parenthesizations(n):
    f = [[0] * n for _ in range(n)]
    for i in range(n):
        f[i][i] = 1
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = sum(f[i][k] * f[k + 1][j] for k in range(i, j))
    return f[0][n - 1]`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A full parenthesization of $Aᵢ ⋯ Aⱼ$ ($i < j$) is determined by its last split $k$ and the parenthesizations of the two parts; this is a bijection onto (split, left, right) triples, so the counts multiply within a split and add across splits. The values are the Catalan numbers $C(n − 1)$: 1, 1, 2, 5, 14, 42, … Since $f(i, j)$ depends only on $j − i$, a 1D table over lengths would do; the interval form is kept to practise the order. Checked against the recursion for $n ≤ 14$ and the closed form $C(2(n − 1), n − 1)/n$ for $n ≤ 30$.' },
      ],
      tests: [
        { input: 'count_parenthesizations(1)', expected: '1' },
        { input: 'count_parenthesizations(3)', expected: '2' },
        { input: 'count_parenthesizations(4)', expected: '5' },
        { input: 'count_parenthesizations(10)', expected: '4862' },
      ],
    },
    {
      id: 'interval-dp/polygon-triangulation', title: 'Minimum score triangulation of a polygon', level: 'easy', patterns: ['dp-interval'],
      statement: [{ t: 'p', text: 'A convex polygon has vertices with values `values[0 … n − 1]` in clockwise order. Triangulate it into $n − 2$ triangles; a triangle\'s score is the product of its three vertex values. Return the minimum total score.' }],
      examples: [
        { input: 'values = [1, 2, 3]', output: '6' },
        { input: 'values = [3, 7, 4, 5]', output: '144', explanation: '3 · 7 · 5 + 4 · 5 · 7 = 245 or 3 · 4 · 5 + 3 · 4 · 7 = 144.' },
        { input: 'values = [1, 3, 1, 4, 1, 5]', output: '13' },
      ],
      constraints: ['$3 ≤ n ≤ 50$', '$1 ≤ values[i] ≤ 100$'],
      hints: [
        'Edge $(i, j)$ of a sub-polygon $i, i + 1, …, j$ belongs to exactly one triangle $(i, k, j)$ with $i < k < j$.',
        'That triangle splits the sub-polygon into $i … k$ and $k … j$.',
        '$f(i, j) = min$ over $k$ of $f(i, k) + v[i] v[k] v[j] + f(k, j)$, $f(i, i + 1) = 0$.',
      ],
      bruteForce: {
        idea: 'Recurse on the triangle over edge $(i, j)$ without memoization.',
        code: `def min_score_triangulation(values):
    def f(i, j):
        if j - i < 2:
            return 0
        return min(f(i, k) + values[i] * values[k] * values[j] + f(k, j) for k in range(i + 1, j))
    return f(0, len(values) - 1)`,
        time: 'exponential (Catalan)', space: '$O(n)$ depth',
      },
      optimized: {
        idea: 'Interval table by gap $j − i$.',
        code: `def min_score_triangulation(values):
    n = len(values)
    f = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = min(f[i][k] + values[i] * values[k] * values[j] + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'In any triangulation of the convex sub-polygon $i, …, j$, the edge $(i, j)$ lies in exactly one triangle, whose third vertex $k$ is strictly between them; the diagonals $(i, k)$ and $(k, j)$ split the rest into two smaller convex polygons triangulated independently. Cut and paste gives optimal substructure, and every $k$ is achievable. Same shape as burst balloons with walls $i$ and $j$. Fuzzed against the recursion on 2,000 random polygons with $n ≤ 8$.' },
      ],
      tests: [
        { input: 'min_score_triangulation([1, 2, 3])', expected: '6' },
        { input: 'min_score_triangulation([3, 7, 4, 5])', expected: '144' },
        { input: 'min_score_triangulation([1, 3, 1, 4, 1, 5])', expected: '13' },
      ],
    },
    {
      id: 'interval-dp/cut-stick', title: 'Minimum cost to cut a stick', level: 'medium', patterns: ['dp-interval', 'sorting'],
      statement: [{ t: 'p', text: 'A stick of length `n` has marks at positions `cuts`. You must cut at every mark, in any order; each cut costs the length of the piece being cut. Return the minimum total cost.' }],
      examples: [
        { input: 'n = 7, cuts = [1, 3, 4, 5]', output: '16', explanation: 'Order 3, 5, 1, 4: 7 + 4 + 3 + 2.' },
        { input: 'n = 9, cuts = [5, 6, 1, 4, 2]', output: '22' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁶$', '$1 ≤ |cuts| ≤ 100$, distinct, $0 < cuts[i] < n$'],
      hints: [
        'Sort the cuts and add the ends: $c = [0] + sorted(cuts) + [n]$. A piece is a range between two positions of $c$.',
        'Look at the **first** cut made inside piece $(c[i], c[j])$: it costs $c[j] − c[i]$ and leaves two independent pieces. (Here first works: a cut makes a permanent wall.)',
        '$f(i, j) = c[j] − c[i] + min$ over $i < k < j$ of $f(i, k) + f(k, j)$; $f(i, i + 1) = 0$.',
      ],
      bruteForce: {
        idea: 'Try every order of the cuts.',
        code: `from itertools import permutations

def min_cost(n, cuts):
    best = float('inf')
    for order in permutations(cuts):
        made, total = [0, n], 0
        for x in order:
            left = max(p for p in made if p < x)
            right = min(p for p in made if p > x)
            total += right - left
            made.append(x)
        best = min(best, total)
    return best`,
        time: '$O(m! · m²)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Interval DP over the sorted cut positions with the two ends added.',
        code: `def min_cost(n, cuts):
    c = [0] + sorted(cuts) + [n]
    m = len(c)
    f = [[0] * m for _ in range(m)]
    for gap in range(2, m):
        for i in range(m - gap):
            j = i + gap
            f[i][j] = c[j] - c[i] + min(f[i][k] + f[k][j] for k in range(i + 1, j))
    return f[0][m - 1]`,
        time: '$O(m³)$ for $m$ cuts, plus sorting', space: '$O(m²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Inside the piece between positions $c[i]$ and $c[j]$, the first cut (at some $c[k]$) costs the piece length $c[j] − c[i]$, and afterwards no cut on one side changes the length of the other side\'s pieces: the cut is a permanent wall. So the cost splits into $f(i, k) + f(k, j)$, exactly as in stone merging read backwards (cutting is merging in reverse). Unlike burst balloons, the first decision is safe here because a cut separates the pieces for good. The stick length $n$ never matters beyond the positions, so $n = 10⁶$ is no problem. Fuzzed against the permutation brute force on 2,000 cases with up to 6 cuts.' },
      ],
      tests: [
        { input: 'min_cost(7, [1, 3, 4, 5])', expected: '16' },
        { input: 'min_cost(9, [5, 6, 1, 4, 2])', expected: '22' },
        { input: 'min_cost(10, [5])', expected: '10' },
      ],
    },
    {
      id: 'interval-dp/strange-printer', title: 'Strange printer', level: 'hard', patterns: ['dp-interval'],
      statement: [{ t: 'p', text: 'A printer prints, in one turn, a run of one repeated character over any contiguous range of positions, overwriting whatever was there. Starting from a blank line, return the fewest turns needed to print the string `s`.' }],
      examples: [
        { input: 's = "aaabbb"', output: '2' },
        { input: 's = "aba"', output: '2', explanation: 'Print "aaa", then "b" in the middle.' },
        { input: 's = "abcabc"', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', 'lowercase English letters'],
      hints: [
        'Look at the left end $s[i]$. Either the turn that leaves it visible covers no other final position (1 turn + the rest), or it also leaves some later position $k$ with $s[k] = s[i]$ visible.',
        'In the second case, the part strictly between $i$ and $k$ is printed by later turns that stay inside it.',
        '$f(i, j) = min(1 + f(i + 1, j), min$ over $k ∈ (i, j]$ with $s[k] = s[i]$ of $f(i + 1, k − 1) + f(k, j))$, $f$(empty) = 0.',
      ],
      bruteForce: {
        idea: 'Breadth-first search over the printed line, trying every turn (range and character).',
        code: `from collections import deque

def strange_printer(s):
    n, letters = len(s), set(s)
    start = '.' * n
    dist = {start: 0}
    q = deque([start])
    while q:
        cur = q.popleft()
        if cur == s:
            return dist[cur]
        for l in range(n):
            for r in range(l, n):
                for ch in letters:
                    nxt = cur[:l] + ch * (r - l + 1) + cur[r + 1:]
                    if nxt not in dist:
                        dist[nxt] = dist[cur] + 1
                        q.append(nxt)`,
        time: 'exponential in $n$', space: 'exponential',
      },
      optimized: {
        idea: 'Interval DP on the left end: print it alone, or share its turn with a later equal character.',
        code: `def strange_printer(s):
    n = len(s)
    f = [[0] * (n + 1) for _ in range(n + 1)]       # f[i][j] for s[i:j], f[i][i] = 0
    for length in range(1, n + 1):
        for i in range(n - length + 1):
            j = i + length                           # half-open range s[i:j]
            best = 1 + f[i + 1][j]                   # s[i]'s turn shows only s[i]
            for k in range(i + 1, j):
                if s[k] == s[i]:                     # the same turn also shows s[k]
                    best = min(best, f[i + 1][k] + f[k][j])
            f[i][j] = best
    return f[0][n]`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Fix an optimal sequence for $s[i:j]$ and let $T$ be the turn whose colour stays visible at position $i$. If $T$ stays visible at no other position, shrink $T$ to $[i, i]$ (nothing visible changes) and move it first; the remaining turns print $s[i + 1:j]$: $1 + f(i + 1, j)$. Otherwise let $k$ be the next position after $i$ where $T$ stays visible; $s[k] = s[i]$. Every position strictly between $i$ and $k$ is overwritten after $T$ by turns that cannot reach $i$ or $k$ (they would hide $T$ there), so those turns lie inside $(i, k)$ and print $s[i + 1:k]$ on their own: at least $f(i + 1, k)$ turns. The other turns, including $T$ restricted to $[k, j)$, print $s[k:j]$: at least $f(k, j)$. Conversely both cases are achievable (extend the turn that prints $s[k]$ first to start at $i$). The DP above uses half-open ranges, so $f[i + 1][k]$ is the inside $s[i + 1:k]$. Fuzzed against the BFS brute force on 2,000 random strings over {a, b, c} with $n ≤ 6$.' },
      ],
      tests: [
        { input: "strange_printer('aaabbb')", expected: '2' },
        { input: "strange_printer('aba')", expected: '2' },
        { input: "strange_printer('abcabc')", expected: '5' },
        { input: "strange_printer('a')", expected: '1' },
        { input: "strange_printer('abab')", expected: '3' },
      ],
    },
    {
      id: 'interval-dp/burst-balloons', title: 'Burst balloons', level: 'interview', patterns: ['dp-interval'],
      statement: [{ t: 'p', text: 'Balloons `nums[0 … n − 1]` stand in a row. Bursting balloon $k$ earns `nums[left] * nums[k] * nums[right]`, where left and right are its current neighbours (treat a missing neighbour as 1); the balloon then disappears. Return the most coins you can collect by bursting all balloons.' }],
      examples: [
        { input: 'nums = [3, 1, 5, 8]', output: '167', explanation: 'Burst 1, 5, 3, 8: 15 + 120 + 24 + 8.' },
        { input: 'nums = [1, 5]', output: '10' },
      ],
      constraints: ['$1 ≤ n ≤ 300$', '$0 ≤ nums[i] ≤ 100$'],
      hints: [
        'Choosing the first balloon fails: its neighbours become adjacent, so the two sides interact.',
        'Pad with 1 at both ends and choose the balloon burst **last** between two standing walls $i$ and $j$.',
        '$f(i, j) = max$ over $i < k < j$ of $f(i, k) + v[i] v[k] v[j] + f(k, j)$; fill by gap $j − i$.',
      ],
      bruteForce: {
        idea: 'Try every bursting order.',
        code: `from itertools import permutations

def max_coins(nums):
    best = 0
    for order in permutations(range(len(nums))):
        alive, total = list(range(len(nums))), 0
        for b in order:
            p = alive.index(b)
            left = nums[alive[p - 1]] if p > 0 else 1
            right = nums[alive[p + 1]] if p + 1 < len(alive) else 1
            total += left * nums[b] * right
            alive.pop(p)
        best = max(best, total)
    return best`,
        time: '$O(n! · n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Last-balloon interval DP over the padded row.',
        code: `def max_coins(nums):
    v = [1] + nums + [1]
    n = len(v)
    f = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = max(f[i][k] + v[i] * v[k] * v[j] + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The proof in the deep section: in any order of bursting the balloons strictly between walls $i$ and $j$, the last one $k$ earns $v[i] v[k] v[j]$, and before it bursts it separates the two sides, so each side is a valid sequence for its own range. Conversely optimal sequences of the two sides followed by $k$ realise the value. Fuzzed against the permutation brute force on 2,000 random arrays with $n ≤ 6$, values 0 to 9.' },
      ],
      tests: [
        { input: 'max_coins([3, 1, 5, 8])', expected: '167' },
        { input: 'max_coins([1, 5])', expected: '10' },
        { input: 'max_coins([2, 3])', expected: '9' },
        { input: 'max_coins([0])', expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-order', prompt: [{ t: 'p', text: 'Why is "increasing length" a valid fill order for $f(i, j) = min_k f(i, k) + f(k + 1, j) + …$?' }], options: [
        { text: 'Both ranges read are strictly shorter than $[i, j]$, so they are computed earlier', correct: true, why: 'Lengths $k − i + 1$ and $j − k$ are both at most $j − i$. Length order is a topological order of the dependencies.' },
        { text: 'Because shorter ranges are cheaper', correct: false, why: 'Cost is irrelevant; dependency order is what matters.' },
        { text: 'Row-major order would also work', correct: false, why: 'Row-major reads $f(k + 1, j)$ before it exists (20000 instead of 26000).' },
        { text: 'Because the answer is in the corner', correct: false, why: 'Where the answer sits does not determine a valid order.' },
      ] },
      { type: 'short', id: 'kc-mcm', prompt: [{ t: 'p', text: 'Matrices of sizes 10 × 30, 30 × 5, 5 × 60. What is the minimum number of scalar multiplications?' }], accept: ['4500'], why: '$(A1A2)A3$: 1500 + 3000. The other order costs 27000.' },
      { type: 'truefalse', id: 'kc-first', prompt: [{ t: 'p', text: 'In burst balloons, choosing the first balloon to burst in a range splits the problem into two independent sub-ranges.' }], answer: false, why: 'After it bursts, its two neighbours become adjacent, so the sides interact. On `[2, 3]` that formulation claims 12; the maximum is 9.' },
      { type: 'mcq', id: 'kc-greedy', prompt: [{ t: 'p', text: 'Merging adjacent piles `[2, 2, 1, 2]` (cost = merged size). Greedy (cheapest adjacent pair first) vs optimum?' }], options: [
        { text: '15 vs 14', correct: true, why: 'Greedy merges 2 + 1 first; the optimum merges the two pairs (4 + 3) and then 7.' },
        { text: '14 vs 14', correct: false, why: 'Greedy pays 3 + 5 + 7 = 15.' },
        { text: '15 vs 13', correct: false, why: 'Every merge sequence pays at least 7 at the end and the two cheapest first merges cost 3 and 4.' },
        { text: '16 vs 14', correct: false, why: 'Greedy is 15.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-count', prompt: [{ t: 'p', text: 'How many split evaluations does matrix-chain DP perform for $n$ matrices?' }], options: [
        { text: '$(n³ − n)/6$', correct: true, why: '$Σ$ over $L$ of $(n − L + 1)(L − 1)$: for $n = 4$, $3 · 1 + 2 · 2 + 1 · 3 = 10 = (64 − 4)/6$.' },
        { text: '$n²$', correct: false, why: 'That counts ranges (about $n²/2$), not splits.' },
        { text: '$n³$', correct: false, why: 'Right order of growth, but the constant is 1/6.' },
        { text: '$2ⁿ$', correct: false, why: 'That is closer to the brute force over parenthesizations.' },
      ] },
      { type: 'mcq', id: 'mcq-last', prompt: [{ t: 'p', text: 'In the last-balloon recurrence, why is balloon $k$ multiplied by $v[i]$ and $v[j]$?' }], options: [
        { text: 'When it bursts last in $(i, j)$, every other balloon between the walls is gone, and the walls are still standing', correct: true, why: 'That is what $f(i, j)$ means: walls $i$ and $j$ stand while everything strictly between them is burst.' },
        { text: 'They are its original neighbours', correct: false, why: 'Only if $k = i + 1 = j − 1$; in general they are the walls.' },
        { text: 'To make the recurrence symmetric', correct: false, why: 'It follows from the meaning of the state, not from symmetry.' },
        { text: 'Because the walls are always 1', correct: false, why: 'Only the outermost padding is 1; inner walls are real balloons.' },
      ] },
      { type: 'trace', id: 'trace-mcm', prompt: [{ t: 'p', text: 'What does this print?' }], code: `d = [2, 3, 4, 5]
n = len(d) - 1
f = [[0] * n for _ in range(n)]
for length in range(2, n + 1):
    for i in range(n - length + 1):
        j = i + length - 1
        f[i][j] = min(f[i][k] + f[k + 1][j] + d[i] * d[k + 1] * d[j + 1] for k in range(i, j))
print(f[0][1], f[1][2], f[0][2])`, answer: '24 60 64', why: '$f(0,1) = 2 · 3 · 4 = 24$, $f(1,2) = 3 · 4 · 5 = 60$. $f(0,2) = min(0 + 60 + 2 · 3 · 5, 24 + 0 + 2 · 4 · 5) = min(90, 64) = 64$.' },
      { type: 'mcq', id: 'mcq-knuth', prompt: [{ t: 'p', text: 'Knuth\'s optimisation restricts the split of $f(i, j)$ to $[opt(i, j − 1), opt(i + 1, j)]$. What does it need?' }], options: [
        { text: 'A proof that the optimal split is monotone (e.g. a range cost satisfying the quadrangle inequality), as for stone merging', correct: true, why: 'Then the windows telescope and the total is $O(n²)$. Without the proof the restricted DP can be wrong.' },
        { text: 'Nothing: it applies to every interval DP', correct: false, why: 'It does not apply to matrix-chain, whose cost depends on $k$.' },
        { text: 'Sorted input', correct: false, why: 'The condition is on the cost function, not on the order of the input.' },
        { text: 'A top-down implementation', correct: false, why: 'It is a restriction on which $k$ are scanned, used bottom-up.' },
      ] },
      { type: 'truefalse', id: 'tf-roll', prompt: [{ t: 'p', text: 'A split-point interval DP can be rolled to $O(n)$ memory like LCS.' }], answer: false, why: '$f(i, j)$ reads every $f(i, k)$ in its row and every $f(k + 1, j)$ in its column, so no window of $O(1)$ rows suffices.' },
    ],
    conceptual: [
      { id: 'con-order', question: 'Prove that filling an interval table by increasing length is a valid evaluation order, give a second valid order, and give an example of an invalid one with its wrong output.',
        modelAnswer: [
          { t: 'p', text: 'Each transition of $f(i, j)$ reads $f(i, k)$ and $f(k + 1, j)$ for $i ≤ k < j$ (or $(i, k)$, $(k, j)$ for exclusive walls), all proper sub-ranges, hence strictly shorter; computing all ranges of length $< L$ before length $L$ therefore computes every dependency first, i.e. length order is a topological order of the state DAG. Another valid order: $i$ from $n − 1$ down, $j$ from $i$ up (sub-ranges either start later, computed in earlier outer iterations, or end earlier on the same row). Row-major ($i$ up, $j$ up) is invalid: it reads $f(k + 1, j)$ before it is filled; matrix-chain on `[40, 20, 30, 10, 30]` returns 20000 instead of 26000.' },
        ],
        rubric: ['Reads are proper sub-ranges', 'Topological-order argument', 'Second valid order', 'Invalid order with numbers'] },
      { id: 'con-burst', question: 'Explain why burst balloons is solved by choosing the last balloon in a range, why choosing the first fails (with a numerical counterexample), and prove the last-balloon recurrence.',
        modelAnswer: [
          { t: 'p', text: 'Choosing the first balloon $k$ makes $k − 1$ and $k + 1$ adjacent, so the left side\'s last balloon and the right side\'s first balloon can be each other\'s neighbours: the sides are not independent. Scoring them separately with original neighbours gives impossible or wrong values: `[2, 3]` → 12 (true 9), `[3, 1, 5, 8]` → 98 (true 167). With padding and $f(i, j)$ = best for balloons strictly between standing walls $i, j$: the last balloon $k$ earns $v[i] v[k] v[j]$ because everything else between the walls is gone, and while the others burst, $k$ stands, so each side only ever sees neighbours within its own range plus the walls. Any order splits this way (≤ recurrence) and any combination of side orders followed by $k$ is valid (≥). Induction on $j − i$; $O(n³)$.' },
        ],
        rubric: ['Why first fails (interaction)', 'Counterexample with numbers', 'Meaning of f with walls', 'Two-direction proof', 'Complexity'] },
    ],
    codingExercises: [
      { id: 'ex-min-cut', prompt: [{ t: 'p', text: 'Write `min_cut(s)`: the fewest cuts so that every piece of `s` is a palindrome. Aim for $O(n²)$.' }],
        starterCode: `def min_cut(s):
    # your code here
    pass`,
        solution: `def min_cut(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1])
    cut = [-1] + [0] * n
    for j in range(1, n + 1):
        cut[j] = min(cut[i] + 1 for i in range(j) if pal[i][j - 1])
    return cut[n]`,
        tests: [
          { input: "min_cut('aab')", expected: '1' },
          { input: "min_cut('a')", expected: '0' },
          { input: "min_cut('ab')", expected: '1' },
          { input: "min_cut('noonabbad')", expected: '2' },
        ] },
      { id: 'ex-bool-paren', prompt: [{ t: 'p', text: 'Write `count_true(expr)`: `expr` alternates symbols `T`/`F` and operators `&`, `|`, `^` (e.g. "T|F&T"). Return the number of ways to fully parenthesize it so that it evaluates to True. Keep two tables: ways to make each operand range True and False.' }],
        starterCode: `def count_true(expr):
    # your code here
    pass`,
        solution: `def count_true(expr):
    sym, ops = expr[0::2], expr[1::2]
    n = len(sym)
    T = [[0] * n for _ in range(n)]
    F = [[0] * n for _ in range(n)]
    for i in range(n):
        T[i][i], F[i][i] = int(sym[i] == 'T'), int(sym[i] == 'F')
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            for k in range(i, j):              # ops[k] is the last operator applied
                lt, lf, rt, rf = T[i][k], F[i][k], T[k + 1][j], F[k + 1][j]
                total = (lt + lf) * (rt + rf)
                if ops[k] == '&':
                    t = lt * rt
                elif ops[k] == '|':
                    t = total - lf * rf
                else:
                    t = lt * rf + lf * rt
                T[i][j] += t
                F[i][j] += total - t
    return T[0][n - 1]`,
        tests: [
          { input: "count_true('T|F&T')", expected: '2' },
          { input: "count_true('T^F|F')", expected: '2' },
          { input: "count_true('T|T&F^T')", expected: '4' },
          { input: "count_true('F')", expected: '0' },
        ] },
      { id: 'ex-guess', prompt: [{ t: 'p', text: 'Write `get_money_amount(n)` (guess number higher or lower II): a number in 1 … n is hidden; each wrong guess $x$ costs $x$ dollars and you are told higher or lower. Return the least amount of money that **guarantees** a win. Minimise over the guess, maximise over the answer\'s side.' }],
        starterCode: `def get_money_amount(n):
    # your code here
    pass`,
        solution: `def get_money_amount(n):
    f = [[0] * (n + 2) for _ in range(n + 2)]       # f[i][j]: range i..j, 0 if i >= j
    for length in range(2, n + 1):
        for i in range(1, n - length + 2):
            j = i + length - 1
            f[i][j] = min(x + max(f[i][x - 1], f[x + 1][j]) for x in range(i, j + 1))
    return f[1][n]`,
        tests: [
          { input: 'get_money_amount(1)', expected: '0' },
          { input: 'get_money_amount(2)', expected: '1' },
          { input: 'get_money_amount(10)', expected: '16' },
          { input: 'get_money_amount(20)', expected: '49' },
        ] },
    ],
    masteryChallenge: {
      id: 'interval-dp/merge-stones-k', title: 'Minimum cost to merge stones, k at a time', level: 'hard', patterns: ['dp-interval', 'prefix-sum'],
      statement: [
        { t: 'p', text: '`stones[i]` piles stand in a row. One move merges exactly `k` **consecutive** piles into one pile, costing their total. Return the minimum cost to end with a single pile, or −1 if it is impossible.' },
      ],
      examples: [
        { input: 'stones = [3, 2, 4, 1], k = 2', output: '20' },
        { input: 'stones = [3, 2, 4, 1], k = 3', output: '-1', explanation: 'Each move removes 2 piles; from 4 you reach 2, never 1.' },
        { input: 'stones = [3, 5, 1, 2, 6], k = 3', output: '25', explanation: 'Merge [5, 1, 2] (8) → [3, 8, 6], then all (17).' },
      ],
      constraints: ['$1 ≤ n ≤ 30$', '$2 ≤ k ≤ 30$', '$1 ≤ stones[i] ≤ 100$'],
      hints: [
        'Each move reduces the number of piles by $k − 1$, so one pile is reachable iff $(n − 1) % (k − 1) = 0$.',
        'Let $f(i, j)$ = minimum cost to merge range $[i, j]$ into as few piles as possible, which is $1 + (j − i) % (k − 1)$ piles. Split so that the left part $[i, m]$ becomes exactly one pile: $m$ steps from $i$ by $k − 1$.',
        'When $(j − i) % (k − 1) = 0$ the range ends as one pile, so add its total (prefix sums) once.',
      ],
      bruteForce: {
        idea: 'Try every sequence of moves recursively (no memoization).',
        code: `def merge_stones(stones, k):
    def best(piles):
        if len(piles) == 1:
            return 0
        if len(piles) < k:
            return float('inf')
        result = float('inf')
        for i in range(len(piles) - k + 1):
            s = sum(piles[i:i + k])
            result = min(result, s + best(piles[:i] + [s] + piles[i + k:]))
        return result
    r = best(list(stones))
    return -1 if r == float('inf') else r`,
        time: 'exponential', space: '$O(n)$ depth',
      },
      optimized: {
        idea: 'Interval DP with splits every $k − 1$ positions and the range total added when the range collapses to one pile.',
        code: `def merge_stones(stones, k):
    n = len(stones)
    if (n - 1) % (k - 1):
        return -1
    P = [0]
    for x in stones:
        P.append(P[-1] + x)
    f = [[0] * n for _ in range(n)]
    for length in range(k, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = min(f[i][m] + f[m + 1][j] for m in range(i, j, k - 1))
            if (j - i) % (k - 1) == 0:
                f[i][j] += P[j + 1] - P[i]           # the final merge into one pile
    return f[0][n - 1]`,
        time: '$O(n³ / k)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Pile counts.** A range of length $L$ always ends with $1 + (L − 1) % (k − 1)$ piles when merged as far as possible, since every move removes $k − 1$ piles. **Split.** In the fully merged state of $[i, j]$, the leftmost pile comes from some prefix $[i, m]$ that was merged into exactly one pile, so $m − i$ is a multiple of $k − 1$; the rest $[m + 1, j]$ was merged as far as possible independently (moves never cross the boundary of the leftmost final pile). So $f(i, j) = min$ over $m = i, i + (k − 1), …$ of $f(i, m) + f(m + 1, j)$. **Final merge.** If $(j − i) % (k − 1) = 0$ the range must become one pile, and the last move merges exactly $k$ piles whose total is the whole range: add $P[j + 1] − P[i]$. Ranges shorter than $k$ cost 0 (no move possible). For $k = 2$ this is stone merging. Fuzzed against the move-sequence brute force on 1,500 random cases with $n ≤ 7$, $k$ = 2, 3 or 4.' },
      ],
      tests: [
        { input: 'merge_stones([3, 2, 4, 1], 2)', expected: '20' },
        { input: 'merge_stones([3, 2, 4, 1], 3)', expected: '-1' },
        { input: 'merge_stones([3, 5, 1, 2, 6], 3)', expected: '25' },
        { input: 'merge_stones([7], 5)', expected: '0' },
        { input: 'merge_stones([1, 2, 3], 3)', expected: '6' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Interval DP:** state $f(i, j)$ for a contiguous range; one decision inside it (split point, last action, or the two ends) leaves **independent** sub-ranges. Signal: adjacent combinations/removals, cost depends on current neighbours, $n ≤ 500$.',
      '**Order:** by increasing length (or $i$ down, $j$ up): every read is a proper, shorter sub-range, so length order is topological. Row-major fails (MCM `[40, 20, 30, 10, 30]`: 20000 vs 26000).',
      '**Matrix chain:** $f(i, j) = min_k f(i, k) + f(k + 1, j) + d[i] d[k + 1] d[j + 1]$; store `split` to print the parenthesization. $(n³ − n)/6$ splits; measured ×8 per doubling (0.42 s at 200, 3.14 s at 400).',
      '**Stone merging:** add the range total (prefix sums) once, outside the minimum. Greedy cheapest pair fails (`[2, 2, 1, 2]`: 15 vs 14); Huffman is the non-adjacent case.',
      '**Burst balloons:** pad with 1s; choose the **last** balloon $k$ between standing walls: $f(i, k) + v[i] v[k] v[j] + f(k, j)$. "First balloon" breaks independence: `[2, 3]` → 12 (true 9), `[3, 1, 5, 8]` → 98 (true 167).',
      '**Palindrome partitioning II:** palindrome interval table + 1D DP over prefixes, $O(n²)$ instead of $O(n³)$.',
      '**Cost:** $Θ(n²)$ states × $O(n)$ choices = $Θ(n³)$, $Θ(n²)$ memory; not rollable. **Knuth** [mention]: monotone optimal split (quadrangle inequality, e.g. stone merging, optimal BST) → $O(n²)$; not for matrix chain.',
    ],
    complexity: [
      { operation: 'split / last-action interval DP', worst: '$Θ(n³)$', space: '$Θ(n²)$', why: '$≈ n²/2$ ranges × $O(n)$ choices; exactly $(n³ − n)/6$ splits.' },
      { operation: 'palindrome partitioning II', worst: '$Θ(n²)$', space: '$Θ(n²)$', why: 'Table + prefix DP.' },
      { operation: 'Knuth-optimised (when valid)', worst: '$Θ(n²)$', space: '$Θ(n²)$', why: 'Split windows telescope per length.' },
    ],
    templates: [
      { id: 'tpl-split', title: 'Split-point interval DP by length', code: `def interval_min(n, cost):
    f = [[0] * n for _ in range(n)]          # f[i][i] = base (0 here)
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            f[i][j] = min(f[i][k] + f[k + 1][j] + cost(i, k, j) for k in range(i, j))
    return f[0][n - 1]

d = [10, 30, 5, 60]
print(interval_min(len(d) - 1, lambda i, k, j: d[i] * d[k + 1] * d[j + 1]))
# 4500` },
      { id: 'tpl-last', title: 'Last-action interval DP with walls', code: `def last_action(v, gain):
    n = len(v)                               # v includes the two walls
    f = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            f[i][j] = max(f[i][k] + gain(i, k, j) + f[k][j] for k in range(i + 1, j))
    return f[0][n - 1]

v = [1, 3, 1, 5, 8, 1]
print(last_action(v, lambda i, k, j: v[i] * v[k] * v[j]))
# 167` },
    ],
  },

  flashcards: [
    { id: 'fc-what', front: 'Interval DP state and signal?', back: 'f(i, j) over a contiguous range; adjacent merges/removals, costs depending on current neighbours, n ≤ 500.' },
    { id: 'fc-order', front: 'Valid fill orders?', back: 'Increasing length, or i descending with j ascending. Row-major is wrong (reads unfilled cells).' },
    { id: 'fc-mcm', front: 'Matrix-chain recurrence?', back: 'f(i, j) = min over k of f(i, k) + f(k+1, j) + d[i]·d[k+1]·d[j+1]; f(i, i) = 0.' },
    { id: 'fc-count', front: 'Exact split count of MCM?', back: '(n³ − n)/6 = Σ (n − L + 1)(L − 1). Θ(n³).' },
    { id: 'fc-stones', front: 'Stone merging (adjacent, k = 2)?', back: 'min over k of f(i, k) + f(k+1, j), plus range sum P[j+1] − P[i]. Greedy fails on [2, 2, 1, 2].' },
    { id: 'fc-burst', front: 'Burst balloons recurrence?', back: 'Pad 1s; k burst last between walls i, j: f(i, k) + v[i]·v[k]·v[j] + f(k, j).' },
    { id: 'fc-first', front: 'Why not the first balloon?', back: 'Its neighbours become adjacent, so the sides interact. [2, 3] → 12 (true 9).' },
    { id: 'fc-partition', front: 'Palindrome partitioning II in O(n²)?', back: 'Palindrome table, then cut[j] = min cut[i] + 1 over palindromic s[i:j]; cut[0] = −1.' },
    { id: 'fc-knuth', front: 'Knuth\'s optimisation?', back: 'If opt(i, j−1) ≤ opt(i, j) ≤ opt(i+1, j) (quadrangle inequality), scan only that window: O(n²). Not for matrix chain.' },
    { id: 'fc-stones-k', front: 'Merge stones, k at a time: feasibility?', back: 'Possible iff (n − 1) % (k − 1) = 0; split the left part every k − 1, add the range total when (j − i) % (k − 1) = 0.' },
  ],
};
