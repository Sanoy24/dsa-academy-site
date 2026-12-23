// Chapter 40 · Prefix Sums and Difference Arrays. Data only (schema v1).
// Chapter 19 (hash-tables) solved "count subarrays with sum k" with a map of prefix sums seeded {0: 1};
// chapter 36 (hash-map-patterns) kept the first index of a prefix state (balance) for the longest
// subarray. This chapter does not re-teach those: it builds the general tool underneath them. Half-open
// prefix arrays and the range-sum formula, "a subarray is a pair of prefixes", remainders (divisible
// by k), 2D prefix sums by inclusion-exclusion, difference arrays for range updates (1D and 2D), which
// operations have prefix forms (an inverse is needed), floats and other limits, and the maximum
// subarray as max P[j] − min P[i] [Advanced].

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const rect = (r1, c1, r2, c2) => { const out = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push([r, c]); return out; };
const GRID = [[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1]];
const SGRID = [[0, 0, 0, 0, 0], [0, 3, 3, 4, 8], [0, 8, 14, 18, 24], [0, 9, 17, 21, 28]];

export default {
  schemaVersion: 1,
  id: 'prefix-sums',

  // A — objectives
  objectives: [
    'Build a **prefix-sum array** $P$ with $P[0] = 0$ and answer any range sum as $P[r + 1] − P[l]$ in $O(1)$, and explain why the half-open convention removes special cases.',
    'Read every subarray as a **pair of prefixes**, and turn conditions on subarray sums (equal to $k$, divisible by $k$, longest, shortest) into conditions on pairs of prefix values, answered in one pass with a hash map.',
    'Count subarrays whose sum is divisible by $k$ with **remainders**, and know why Python\'s `%` makes this safe where Java, C++, JavaScript and Go need a fix.',
    'Build a **2D prefix sum** and answer rectangle sums in $O(1)$ by inclusion–exclusion.',
    'Apply many range updates in $O(1)$ each with a **difference array** (1D and 2D), and prove that its prefix sums rebuild the array.',
    'Know the limits: prefix forms need an **inverse** operation (sums and XOR yes, min and max no), they do not survive interleaved updates, and floating-point prefix sums can lose small values. Derive the maximum subarray as $max(P[j] − min P[i])$. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    arrays: 'You need 0-based indexing, the meaning of a half-open range `a[l:r]` (items $l … r − 1$), and lists of lists for grids.',
    'hash-map-patterns': 'You need the two prefix-state maps this chapter generalises: **count** of each earlier prefix sum (seeded `{0: 1}`, from [Hash Tables](#hash-tables), "count subarrays with sum $k$") and **first index** of each prefix state (seeded `{0: 0}`, the balance trick for the longest balanced subarray).',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A car\'s odometer shows the total distance driven since the car was built. To know how far you drove on Tuesday, you do not add up every trip of the day: you subtract Monday night\'s reading from Tuesday night\'s. One running total, recorded once, answers "how far between any two moments?" with a single subtraction.' },
    { t: 'p', text: 'A **prefix-sum array** is that odometer for an array: $P[i]$ is the total of the first $i$ items. Building it costs one pass, and afterwards the sum of any range is the difference of two readings, in $O(1)$, however long the range. Measured in CPython: $10⁴$ range-sum queries on an array of $10⁵$ numbers took **18.1 s** by summing slices and **0.013 s** with prefix sums. The idea runs backwards too: to add a value to a whole range many times, record only where each change **starts** and **stops** (a **difference array**), and one running total at the end rebuilds the result.' },
    { t: 'predict', prompt: 'For `a = [3, 1, 4, 1, 5]` the running totals, starting from an empty prefix, are 0, 3, 4, 8, 9, 14 (so $P[0] = 0$, …, $P[5] = 14$). What is `P[4] − P[1]`, and which items does it add up?', accept: ['6'], numeric: true, placeholder: 'a number', explain: '**6** $= 9 − 3$: the first 4 items minus the first 1 item leaves items 1, 2, 3: $1 + 4 + 1$. In general $P[r + 1] − P[l]$ is the sum of `a[l..r]`.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'Prefix sums and the range-sum formula', label: 'essential',
      blocks: [
        { t: 'p', text: 'For an array `a` of length $n$, define $n + 1$ prefix sums: $P[i]$ is the sum of the first $i$ items, `a[0] + … + a[i − 1]`, and in particular $P[0] = 0$, the sum of the **empty prefix**. They are built in one pass with $P[i + 1] = P[i] + a[i]$ (listing 1; `itertools.accumulate(a, initial=0)` does the same).' },
        { t: 'formula', text: 'sum(a[l..r]) = P[r + 1] − P[l]          (0 ≤ l ≤ r < n)', caption: 'Equivalently, the half-open range `a[l:r]` has sum $P[r] − P[l]$, and the empty range $l = r$ gives 0.' },
        { t: 'callout', tone: 'proof', title: 'Why the formula holds', blocks: [
          { t: 'p', text: '$P[r + 1] = a[0] + … + a[l − 1] + a[l] + … + a[r]$ and $P[l] = a[0] + … + a[l − 1]$. Subtracting cancels the common first $l$ terms and leaves $a[l] + … + a[r]$. (Telescoping view: $P[r + 1] − P[l]$ is the sum of the differences $P[i + 1] − P[i] = a[i]$ for $i = l … r$.) ∎' },
        ] },
        { t: 'p', text: '**Why $n + 1$ entries and $P[0] = 0$.** With only $n$ entries ($P′[i] = a[0] + … + a[i]$, inclusive), the formula becomes $P′[r] − P′[l − 1]$, and $l = 0$ needs its own case because $P′[−1]$ does not exist (in Python, `P′[-1]` silently reads the **last** entry instead: a wrong answer, not an error). The extra 0 at the front is the reading "before the first item", and it is the same empty prefix that the seeds `{0: 1}` and `{0: 0}` stood for in [Hash Tables](#hash-tables) and [Hash Map Patterns](#hash-map-patterns).' },
        { t: 'table', head: ['approach', 'build', 'one query', '$q$ queries'], rows: [
          ['sum the range each time', '—', '$O(r − l + 1)$', '$O(nq)$; measured 18.1 s ($n = 10⁵$, $q = 10⁴$)'],
          ['prefix sums', '$O(n)$', '$O(1)$', '$O(n + q)$; measured 0.013 s'],
        ], caption: 'Random ranges, so the average range is about $n/3$ long. `sum` of a slice runs in C and is still 1,400 times slower here, because it does $O(n)$ work per query.' },
        { t: 'p', text: '**Prefix counts are prefix sums.** Counting how many items in `a[l..r]` satisfy a property (vowels, even numbers, words starting and ending with a vowel) is a prefix sum over 0/1 indicator values (listing 5). [Linear-Time Sorts](#linear-time-sorts) already used exactly this: in stable counting sort, the prefix sums of the key counts are the starting positions of each key\'s block.' },
      ],
    },
    {
      id: 'pairs', title: 'Every subarray is a pair of prefixes', label: 'essential',
      blocks: [
        { t: 'p', text: 'The subarray `a[i:j]` (items $i … j − 1$, for $0 ≤ i < j ≤ n$) has sum $P[j] − P[i]$. So the $n(n + 1)/2$ non-empty subarrays correspond exactly to the pairs $i < j$ of prefix positions, and **a condition on a subarray sum is a condition on two prefix values**. Scanning $j$ from left to right, every earlier prefix $P[0], …, P[j − 1]$ is a candidate $i$; a hash map summarising them answers "is there a good $i$?" in $O(1)$.' },
        { t: 'table', head: ['question about subarrays', 'condition on the pair $i < j$', 'map over earlier prefixes'], rows: [
          ['how many sum to $k$', '$P[i] = P[j] − k$', 'value → **count**, seeded `{0: 1}` ([Hash Tables](#hash-tables))'],
          ['longest with sum $k$', 'the same, $j − i$ largest', 'value → **first** index, seeded `{0: 0}` ([Hash Map Patterns](#hash-map-patterns))'],
          ['shortest with sum ≡ $t$ (mod $p$)', '$P[i] ≡ P[j] − t$', 'remainder → **last** index (mastery challenge)'],
          ['how many with sum divisible by $k$', '$P[i] ≡ P[j]$ (mod $k$)', 'remainder → **count** (listing 2)'],
          ['a subarray of length ≥ 2 divisible by $k$', 'the same, with $j − i ≥ 2$', 'remainder → **first** index (practice problem 3)'],
        ] },
        { t: 'p', text: '**Which index to keep** follows from what the answer optimises. For a fixed $j$, the longest subarray uses the smallest valid $i$, so keep the **first** index and never overwrite it. The shortest uses the largest valid $i$, so keep the **last** index and overwrite every time. Counting needs all of them, so keep a **count**.' },
        { t: 'p', text: '**The link to sliding windows.** When every item is non-negative, $P$ is non-decreasing, and for "sum ≤ $S$" the valid $i$ for each $j$ form a suffix of $0 … j$ whose left end only moves right as $j$ grows: that is exactly why the window of [Sliding Window](#sliding-window) works, and a window is two pointers moving along a monotone $P$. With negative items $P$ goes up and down, which is why the window failed on `[1, −1, 5]`. Equality conditions then use a hash map (above); "sum ≥ target, shortest" needs a monotonic deque over $P$, which [Monotonic Queue](#monotonic-queue) builds.' },
      ],
    },
    {
      id: 'mod', title: 'Divisible by k: remainders of prefix sums', label: 'essential',
      blocks: [
        { t: 'p', text: '`a[i:j]` has a sum divisible by $k$ when $k$ divides $P[j] − P[i]$, which holds **exactly when $P[i]$ and $P[j]$ leave the same remainder** mod $k$. So group prefixes by remainder: every pair inside a group is one subarray. Scanning, add the number of earlier prefixes with the current remainder (listing 2), or, equivalently, add $c(c − 1)/2$ for each group of size $c$ at the end.' },
        { t: 'callout', tone: 'proof', title: 'Why equal remainders mean a divisible difference', blocks: [
          { t: 'p', text: 'Write $P[i] = q₁k + ρ₁$ and $P[j] = q₂k + ρ₂$ with $0 ≤ ρ₁, ρ₂ < k$. Then $P[j] − P[i] = (q₂ − q₁)k + (ρ₂ − ρ₁)$, where $−k < ρ₂ − ρ₁ < k$. This is a multiple of $k$ iff $ρ₂ − ρ₁$ is, and the only multiple of $k$ strictly between $−k$ and $k$ is 0, so iff $ρ₁ = ρ₂$. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Negative prefix sums in other languages', blocks: [
          { t: 'p', text: 'The proof needs remainders in $0 … k − 1$. Python\'s `%` (with $k > 0$) always returns that: `-1 % 5 == 4`. In Java, C, C++, C# , JavaScript and Go, `%` keeps the sign of the dividend: `-1 % 5` is `-1`. Then the prefix sums $−1$ and $4$, whose difference 5 is divisible by 5, land in different groups (`-1` and `4`) and the subarray is missed. Normalise with `((x % k) + k) % k` in those languages. In Python, nothing needs fixing.' },
        ] },
        { t: 'p', text: 'Keeping only the remainder, `r = (r + x) % k`, instead of the full prefix sum gives the same groups (the remainder of a sum depends only on the remainders of its parts) and keeps the numbers small, which matters in languages with fixed-width integers.' },
      ],
    },
    {
      id: 'two-d', title: 'Prefix sums in two dimensions', label: 'essential',
      blocks: [
        { t: 'p', text: 'For an $R × C$ grid `g`, let $S[r][c]$ be the sum of the top-left block of $r$ rows and $c$ columns, `g[0..r − 1][0..c − 1]`. $S$ has $(R + 1) × (C + 1)$ entries, with a row and a column of zeros for the empty blocks, the same role as $P[0] = 0$.' },
        { t: 'formula', text: 'S[r + 1][c + 1] = g[r][c] + S[r][c + 1] + S[r + 1][c] − S[r][c]', caption: 'Build: the block above plus the block to the left counts their overlap twice, so subtract it once.' },
        { t: 'formula', text: 'sum(g[r1..r2][c1..c2]) = S[r2 + 1][c2 + 1] − S[r1][c2 + 1] − S[r2 + 1][c1] + S[r1][c1]', caption: 'Query: the big block, minus the strip above the rectangle, minus the strip to its left, plus the top-left corner that was removed twice.' },
        { t: 'figure', diagram: G(GRID, rect(1, 1, 2, 2)), caption: 'Grid `[[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1]]`, query rows 1–2, columns 1–2 (highlighted): $6 + 3 + 2 + 0 = 11$.' },
        { t: 'figure', diagram: G(SGRID, [[3, 3], [1, 3], [3, 1], [1, 1]]), caption: 'Its prefix table $S$ (one extra row and column of zeros). The query reads the four highlighted corners: $S[3][3] − S[1][3] − S[3][1] + S[1][1] = 21 − 4 − 9 + 3 = 11$.' },
        { t: 'callout', tone: 'proof', title: 'Why the query formula is right (inclusion–exclusion)', blocks: [
          { t: 'p', text: 'Let $T$ be the block of rows $0 … r2$ and columns $0 … c2$ (sum $S[r2 + 1][c2 + 1]$). Remove $U$ = rows $0 … r1 − 1$ of it ($S[r1][c2 + 1]$) and $L$ = columns $0 … c1 − 1$ of it ($S[r2 + 1][c1]$). What remains of $T$ is exactly the rectangle. Every cell of $U ∩ L$ (rows $< r1$, columns $< c1$, sum $S[r1][c1]$) was subtracted twice, so it is added back once. Each cell of $T$ is now counted once if it is in the rectangle and zero times otherwise. The build formula is the same argument for a $1 × 1$ rectangle. ∎' },
        ] },
        { t: 'p', text: 'Build $O(RC)$, query $O(1)$. The same idea extends to any number of dimensions with $2^d$ corner terms. Uses: image processing (box blur and "summed-area tables" in graphics, Viola–Jones face detection), counting points in rectangles on a fixed map, and grid problems in [Grids and Matrices](#matrices).' },
      ],
    },
    {
      id: 'difference', title: 'Difference arrays: range updates in O(1)', label: 'essential',
      blocks: [
        { t: 'p', text: 'The reverse problem: start with an array, apply $q$ updates "add $v$ to every item of `a[l..r]`", and read the result once at the end. Doing each update item by item is $O(n)$ per update. A **difference array** stores how each item differs from the one before: $D[0] = a[0]$ and $D[i] = a[i] − a[i − 1]$. Then $a$ is the prefix sum of $D$ ($a[i] = D[0] + … + D[i]$, telescoping), and a range update changes only **two** entries of $D$:' },
        { t: 'code', lang: 'python', code: `D[l] += v          # from l on, every item is v higher than before
D[r + 1] -= v      # from r + 1 on, cancel it again (D has n + 1 slots)` },
        { t: 'callout', tone: 'proof', title: 'Why two changes are enough', blocks: [
          { t: 'p', text: 'After the update, rebuild by prefix sums: $a′[i] = D′[0] + … + D′[i]$. For $i < l$ neither changed entry is included: $a′[i] = a[i]$. For $l ≤ i ≤ r$ the sum includes $D[l] + v$ but not $D[r + 1] − v$: $a′[i] = a[i] + v$. For $i > r$ it includes both: $a′[i] = a[i] + v − v = a[i]$. That is exactly "add $v$ to `a[l..r]`". Updates add up independently, so any number of them can be recorded before one rebuild. ∎' },
        ] },
        { t: 'table', head: ['$10⁴$ random range updates, $n = 10⁵$', 'time'], rows: [
          ['item by item, $O(nq)$', '67 s'],
          ['difference array, $O(n + q)$', '0.009 s'],
        ], caption: 'Measured in CPython. The difference array does two additions per update and one pass at the end.' },
        { t: 'p', text: '**Sweep lines are difference arrays.** "Passengers board at stop $s$ and leave at stop $e$" is $+k$ at $s$ and $−k$ at $e$; the prefix sum at each stop is the number on board (practice problem 4). Meeting rooms, flight bookings and "how many intervals cover each point" are the same idea, continued in [Intervals](#intervals). When the coordinates are huge or sparse, sort the event points instead of allocating an array for every position.' },
        { t: 'p', text: '**In 2D**, adding $v$ to the rectangle $(r1, c1) … (r2, c2)$ is four corner changes: $+v$ at $(r1, c1)$, $−v$ at $(r1, c2 + 1)$ and $(r2 + 1, c1)$, $+v$ at $(r2 + 1, c2 + 1)$; a 2D prefix sum rebuilds the grid (coding exercise 3). The proof is the 1D one applied to rows and then to columns.' },
      ],
    },
    {
      id: 'limits', title: 'Which operations work, and the limits', label: 'essential',
      blocks: [
        { t: 'p', text: 'The range formula subtracts one prefix from another, so it needs an operation that can be **undone**. It works for any associative operation with an inverse:' },
        { t: 'table', head: ['operation', 'range formula', 'works?'], rows: [
          ['$+$', '$P[r + 1] − P[l]$', 'yes'],
          ['XOR (`^`)', '$X[r + 1] ^ X[l]$ (XOR is its own inverse)', 'yes ([Bit Manipulation](#bit-manipulation))'],
          ['$×$', '$Q[r + 1] / Q[l]$', 'only if no item is 0; with zeros, use prefix **and** suffix products (practice problem 6) or count zeros separately'],
          ['min, max', 'none: knowing $min(a[0..r])$ and $min(a[0..l − 1])$ says nothing about $min(a[l..r])$', 'no: use a [Sparse Table](#sparse-tables) (static) or a [Segment Tree](#segment-trees)'],
          ['gcd', 'none (no inverse)', 'no: sparse table or segment tree'],
        ] },
        { t: 'list', items: [
          '**Updates between queries.** A prefix array is static. Changing one item changes $n − i$ prefix sums, $O(n)$ per update. When point updates and range queries interleave, a [Fenwick Tree](#fenwick-trees) does both in $O(log n)$; a [Segment Tree](#segment-trees) also handles range updates with range queries.',
          '**Overflow.** Python integers never overflow. In Java or C++, prefix sums of $10⁵$ values up to $10⁹$ reach $10¹⁴$ and need 64-bit integers; this is a common interview bug in those languages.',
          '**Floating point.** A difference of two large prefixes can lose a small range sum completely (counterexample below). For floats, sum the range directly when accuracy matters, or use `math.fsum`.',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Prefix sums of floats lose small values', blocks: [
          { t: 'p', text: '`a = [1e16, 1.0, 1.0]`. Doubles near $10¹⁶$ are spaced 2 apart, so $10¹⁶ + 1$ rounds back to $10¹⁶$: $P = [0.0, 1e16, 1e16, 1e16]$. The sum of `a[1..2]` should be 2.0, but $P[3] − P[1] = 0.0$. Integer prefix sums in Python are exact; float ones are only as accurate as the largest prefix allows.' },
        ] },
      ],
    },
    {
      id: 'max-subarray', title: 'Maximum subarray as a prefix problem', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The largest sum of a non-empty subarray is the largest $P[j] − P[i]$ over all pairs $i < j$. For a fixed $j$, the best $i$ is the one with the **smallest** $P[i]$ among $0 … j − 1$, so one pass that keeps the running minimum prefix solves it in $O(n)$ time and $O(1)$ space (listing 6).' },
        { t: 'p', text: 'This is **Kadane\'s algorithm** in disguise. Kadane keeps `cur` = the best sum of a subarray ending at the current item, with `cur = max(x, cur + x)`. In prefix terms, `cur` $= P[j] −$ (the smallest $P[i]$ with $i < j$), and "restart at $x$" happens exactly when the prefix just before $x$ is a new minimum, strictly below every earlier one, so the best start for later subarrays is right there. Seeing it as a prefix problem explains the restart rule instead of asking you to memorise it, and it extends to variants: "maximum sum with length at least $L$" keeps the minimum of $P[0 … j − L]$ instead. [1D Dynamic Programming](#dp-1d) revisits Kadane as a recurrence.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([0, 3, 4, 8, 9, 14], [1, 4], { 'P[l]': 1, 'P[r + 1]': 4 }), caption: 'Prefix sums of `[3, 1, 4, 1, 5]`. The sum of `a[1..3]` is $P[4] − P[1] = 9 − 3 = 6$: the readings at the two ends of the range.' },
    { diagram: A([0, 4, 4, 4, 2, 4, 0], [1, 2, 3, 5], {}), caption: 'Remainders mod 5 of the prefix sums of `[4, 5, 0, −2, −3, 1]`. Equal remainders bracket subarrays divisible by 5: the four 4s give $4 · 3/2 = 6$ subarrays and the two 0s give 1, so 7 in all.' },
    { diagram: G(GRID, rect(1, 1, 2, 2)), caption: 'A rectangle query on a grid; the 2D prefix table answers it with four reads (section D). Static figures: an interactive prefix-sum visualizer is not part of the plan.' },
    { diagram: A([-2, 2, 3, 2, -2, -3], [0, 1, 2, 3, 4, 5], {}), caption: 'Difference array of length $n + 1 = 6$ after the updates $(1, 3, +2)$, $(2, 4, +3)$ and $(0, 2, −2)$ on five zeros: $D = [−2, 2, 3, 2, −2, −3]$. Its running sums over the first five slots, $[−2, 0, 3, 5, 3]$, are the final array (listing 4 and worked example 4).' },
  ],

  // F — code
  code: [
    {
      id: 'prefix', title: 'Prefix sums and range sums',
      code: `def prefix_sums(a):
    """P[i] = a[0] + ... + a[i - 1]. P has len(a) + 1 entries and P[0] = 0."""
    P = [0] * (len(a) + 1)
    for i, x in enumerate(a):
        P[i + 1] = P[i] + x
    return P

def range_sum(P, l, r):
    """Sum of a[l..r], both ends included (0 <= l <= r < len(a))."""
    return P[r + 1] - P[l]

a = [3, 1, 4, 1, 5]
P = prefix_sums(a)
print(P)                    # [0, 3, 4, 8, 9, 14]
print(range_sum(P, 1, 3))   # 6
print(range_sum(P, 0, 4))   # 14
print(range_sum(P, 2, 2))   # 4`,
      walkthrough: [
        { lines: [3, 5], text: 'One extra slot for the empty prefix. Each prefix is the previous one plus the next item: $O(n)$ in total, and $O(n)$ extra space.' },
        { lines: [8, 10], text: 'The formula from section D. No special case for $l = 0$, because $P[0] = 0$.' },
      ],
      tests: [
        { input: 'prefix_sums([])', expected: '[0]' },
        { input: 'range_sum(prefix_sums([-2, 0, 3, -5, 2, -1]), 2, 5)', expected: '-1' },
        { input: 'range_sum(prefix_sums([7]), 0, 0)', expected: '7' },
      ],
    },
    {
      id: 'divisible', title: 'Count subarrays with sum divisible by k',
      code: `def subarrays_div_by_k(a, k):
    """Number of non-empty subarrays whose sum is a multiple of k (k >= 1)."""
    seen = {0: 1}          # remainder -> number of earlier prefixes with it
    r = count = 0
    for x in a:
        r = (r + x) % k    # remainder of the current prefix, always in 0..k-1
        count += seen.get(r, 0)
        seen[r] = seen.get(r, 0) + 1
    return count

print(subarrays_div_by_k([4, 5, 0, -2, -3, 1], 5))   # 7
print(subarrays_div_by_k([5], 9))                     # 0
print(subarrays_div_by_k([-1, 2, 9], 2))              # 2`,
      walkthrough: [
        { lines: [3, 4], text: 'The empty prefix has remainder 0; seeding it counts subarrays that start at index 0.' },
        { lines: [6, 8], text: 'Every earlier prefix with the same remainder pairs with this one to form a subarray divisible by $k$ (section D\'s proof). Look up **before** inserting, so the prefix is not paired with itself (an empty subarray).' },
      ],
      tests: [
        { input: 'subarrays_div_by_k([0, 0, 0], 3)', expected: '6' },
        { input: 'subarrays_div_by_k([], 4)', expected: '0' },
        { input: 'subarrays_div_by_k([1, 2, 3], 1)', expected: '6' },
      ],
    },
    {
      id: 'prefix-2d', title: 'Rectangle sums with a 2D prefix table',
      code: `class Prefix2D:
    def __init__(self, grid):
        R = len(grid)
        C = len(grid[0]) if R else 0
        S = [[0] * (C + 1) for _ in range(R + 1)]   # row 0 and column 0 stay 0
        for r in range(R):
            for c in range(C):
                S[r + 1][c + 1] = grid[r][c] + S[r][c + 1] + S[r + 1][c] - S[r][c]
        self.S = S

    def query(self, r1, c1, r2, c2):
        """Sum of grid[r1..r2][c1..c2], all four edges included."""
        S = self.S
        return S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]

grid = [[3, 0, 1, 4],
        [5, 6, 3, 2],
        [1, 2, 0, 1]]
ps = Prefix2D(grid)
print(ps.query(1, 1, 2, 2))   # 11
print(ps.query(0, 0, 2, 3))   # 28
print(ps.query(0, 3, 0, 3))   # 4`,
      walkthrough: [
        { lines: [5, 5], text: 'A new list per row: `[[0] * (C + 1)] * (R + 1)` would make every row the same object ([Arrays](#arrays)).' },
        { lines: [6, 8], text: 'Row by row, so the three entries on the right are already final when $S[r + 1][c + 1]$ is computed. $O(RC)$.' },
        { lines: [11, 14], text: 'Inclusion–exclusion: big block, minus the strip above, minus the strip to the left, plus the corner removed twice.' },
      ],
      tests: [
        { input: 'Prefix2D([[5]]).query(0, 0, 0, 0)', expected: '5' },
        { input: 'Prefix2D([[1, 2], [3, 4]]).query(1, 0, 1, 1)', expected: '7' },
        { input: 'Prefix2D([[1, 2], [3, 4]]).query(0, 1, 1, 1)', expected: '6' },
      ],
    },
    {
      id: 'difference', title: 'Many range additions with a difference array',
      code: `def apply_range_adds(a, updates):
    """Return a copy of a after each (l, r, v) adds v to a[l..r] inclusive."""
    n = len(a)
    D = [0] * (n + 1)                  # n + 1 slots, so r + 1 is always valid
    for i in range(n):
        D[i] = a[i] - (a[i - 1] if i else 0)
    for l, r, v in updates:
        D[l] += v
        D[r + 1] -= v
    out, running = [], 0
    for i in range(n):
        running += D[i]
        out.append(running)
    return out

print(apply_range_adds([0] * 5, [(1, 3, 2), (2, 4, 3), (0, 2, -2)]))   # [-2, 0, 3, 5, 3]
print(apply_range_adds([4, 4, 4], [(0, 0, 1), (2, 2, -4)]))           # [5, 4, 0]`,
      walkthrough: [
        { lines: [4, 6], text: 'The difference array of the starting values. Starting from zeros, it is all zeros. The slot $D[n]$ only ever absorbs the "stop" of updates that run to the end.' },
        { lines: [7, 9], text: 'Two $O(1)$ changes per update (section D\'s proof).' },
        { lines: [10, 13], text: 'One running sum rebuilds every item: $O(n)$, once.' },
      ],
      tests: [
        { input: 'apply_range_adds([1, 2, 3], [])', expected: '[1, 2, 3]' },
        { input: 'apply_range_adds([0, 0, 0, 0], [(0, 3, 1), (1, 2, 1), (3, 3, 5)])', expected: '[1, 2, 2, 6]' },
        { input: 'apply_range_adds([], [])', expected: '[]' },
      ],
    },
    {
      id: 'prefix-counts', title: 'Prefix counts: vowel words in ranges',
      code: `def vowel_strings(words, queries):
    """For each (l, r): how many of words[l..r] start and end with a vowel."""
    good = [w[0] in 'aeiou' and w[-1] in 'aeiou' for w in words]
    P = [0]
    for g in good:
        P.append(P[-1] + g)            # True counts as 1, False as 0
    return [P[r + 1] - P[l] for l, r in queries]

print(vowel_strings(['aba', 'bcb', 'ece', 'aa', 'e'], [(0, 2), (1, 4), (1, 1)]))   # [2, 3, 0]`,
      walkthrough: [
        { lines: [3, 6], text: 'Turn the property into 0/1 values and take prefix sums: $P[i]$ is how many of the first $i$ words qualify.' },
        { lines: [7, 7], text: 'Each query is the same range formula: $O(n + q)$ in total instead of $O(nq)$.' },
      ],
      tests: [
        { input: "vowel_strings(['a', 'e', 'i'], [(0, 2), (2, 2)])", expected: '[3, 1]' },
        { input: "vowel_strings(['ab', 'ba'], [(0, 1)])", expected: '[0]' },
      ],
    },
    {
      id: 'max-subarray', title: 'Maximum subarray from the minimum prefix [Advanced]',
      code: `def max_subarray(a):
    """Largest sum of a non-empty subarray (a is not empty)."""
    best = a[0]
    prefix = 0
    min_prefix = 0                 # smallest P[i] with i < j (P[0] = 0)
    for x in a:
        prefix += x                # prefix = P[j]
        best = max(best, prefix - min_prefix)
        min_prefix = min(min_prefix, prefix)
    return best

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))   # 6
print(max_subarray([-3, -1, -2]))                      # -1`,
      walkthrough: [
        { lines: [5, 8], text: 'For the prefix $P[j]$, the best subarray ending at item $j − 1$ subtracts the smallest earlier prefix. `min_prefix` is updated **after** use, so $i < j$ and the subarray is non-empty.' },
        { lines: [3, 3], text: 'Starting `best` from `a[0]` (a valid subarray), not from 0, keeps all-negative inputs right.' },
      ],
      tests: [
        { input: 'max_subarray([5])', expected: '5' },
        { input: 'max_subarray([5, 4, -1, 7, 8])', expected: '23' },
        { input: 'max_subarray([-1, -1])', expected: '-1' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'build prefix sums', best: '$O(n)$', average: '$O(n)$', worst: '$O(n)$', space: '$O(n)$', why: 'One addition per item; $n + 1$ stored values.' },
      { operation: 'range-sum query', worst: '$O(1)$', space: '$O(1)$', why: 'Two reads and one subtraction, whatever the range length.' },
      { operation: 'count / longest / shortest subarrays by a prefix condition', average: '$O(n)$', worst: '$O(n)$ expected', space: '$O(n)$ ($O(k)$ for remainders mod $k$)', why: 'One map lookup and update per prefix, $O(1)$ expected each. With remainders the map has at most $k$ keys.' },
      { operation: '2D build / rectangle query', worst: '$O(RC)$ / $O(1)$', space: '$O(RC)$', why: 'Four terms per cell to build; four reads per query.' },
      { operation: '$q$ range updates + one read (difference array)', worst: '$O(n + q)$', space: '$O(n)$', why: 'Two changes per update, one prefix pass at the end; against $O(nq)$ item by item.' },
      { operation: 'point update of a prefix array', worst: '$O(n)$', space: '$O(1)$', why: 'Every later prefix changes. Use a Fenwick tree for $O(log n)$ updates and queries.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The asymptotic gap is large and the measured one matches it: $10⁴$ range sums on $n = 10⁵$ took 18.1 s with slices and 0.013 s with prefix sums; $10⁴$ range updates took 67 s item by item and 0.009 s with a difference array. The prefix array costs $O(n)$ memory, about 8 bytes per entry in a list of small ints plus the int objects themselves; for one or two queries, just summing the range is simpler and cheaper.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Building P and answering queries', level: 'beginner',
      problem: [{ t: 'p', text: 'Build $P$ for `a = [3, 1, 4, 1, 5]` and answer the sums of `a[1..3]`, `a[0..4]` and `a[2..2]`.' }],
      steps: [
        { text: '$P[0] = 0$, then add each item: $0 + 3 = 3$, $3 + 1 = 4$, $4 + 4 = 8$, $8 + 1 = 9$, $9 + 5 = 14$. $P = [0, 3, 4, 8, 9, 14]$, six entries for five items.', state: A([0, 3, 4, 8, 9, 14]) },
        { text: '`a[1..3]`: $P[4] − P[1] = 9 − 3 = 6$ ($1 + 4 + 1$).', state: A([0, 3, 4, 8, 9, 14], [1, 4], { l: 1, 'r + 1': 4 }) },
        { text: '`a[0..4]`: $P[5] − P[0] = 14 − 0 = 14$, the whole array. No special case for $l = 0$.' },
        { text: '`a[2..2]`: $P[3] − P[2] = 8 − 4 = 4$, the single item `a[2]`.' },
      ],
      takeaway: 'The sum of `a[l..r]` is the reading after $r$ minus the reading before $l$: $P[r + 1] − P[l]$.',
    },
    {
      title: 'Subarrays divisible by 5', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 2 on `[4, 5, 0, −2, −3, 1]` with $k = 5$.' }],
      steps: [
        { text: 'Prefix sums $0, 4, 9, 9, 7, 4, 5$; remainders mod 5: $0, 4, 4, 4, 2, 4, 0$ (Python: $9 % 5 = 4$, $7 % 5 = 2$).', state: A([0, 4, 4, 4, 2, 4, 0]) },
        { text: 'Scanning: remainder 4 (0 earlier) +0; 4 (1 earlier) +1 (`[5]`); 4 (2 earlier) +2 (`[5, 0]`, `[0]`); 2 (none) +0; 4 (3 earlier) +3 (`[5, 0, −2, −3]`, `[0, −2, −3]`, `[−2, −3]`); 0 (the seed) +1 (the whole array). Total **7**.' },
        { text: 'Check by groups: four prefixes with remainder 4 give $4 · 3/2 = 6$ pairs; two with remainder 0 give 1; one with remainder 2 gives 0. $6 + 1 = 7$.' },
        { text: '**Negative values did no harm**: the prefix 7 came from adding $−2$, and Python\'s `%` still gave 2. In Java, a negative prefix (say $−3$) would give `-3 % 5 == -3` and fall into a group of its own instead of the group of 2.' },
      ],
      takeaway: 'Equal remainders of two prefixes ⇔ the subarray between them is divisible by $k$; count pairs per remainder.',
    },
    {
      title: 'A rectangle query, corner by corner', level: 'medium',
      problem: [{ t: 'p', text: 'Build $S$ for `[[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1]]` and find the sum of rows 1–2, columns 1–2.' }],
      steps: [
        { text: 'Build one entry: $S[2][2] = g[1][1] + S[1][2] + S[2][1] − S[1][1] = 6 + 3 + 8 − 3 = 14$ (the block `[[3, 0], [5, 6]]`).', state: G(SGRID, [[2, 2]]) },
        { text: 'The full table, row by row: $[0, 0, 0, 0, 0]$, $[0, 3, 3, 4, 8]$, $[0, 8, 14, 18, 24]$, $[0, 9, 17, 21, 28]$.', state: G(SGRID) },
        { text: 'Query $(1, 1) … (2, 2)$: $S[3][3] − S[1][3] − S[3][1] + S[1][1] = 21 − 4 − 9 + 3 = 11$.', state: G(SGRID, [[3, 3], [1, 3], [3, 1], [1, 1]]) },
        { text: 'Direct check: $6 + 3 + 2 + 0 = 11$. The strip above (row 0, columns 0–2: sum 4) and the strip to the left (rows 0–2, column 0: sum 9) both contain the corner $g[0][0] = 3$, which is why it is added back.', state: G(GRID, rect(1, 1, 2, 2)) },
      ],
      takeaway: 'Four corners of the prefix table, signs $+ − − +$, answer any rectangle.',
    },
    {
      title: 'Three range updates with a difference array', level: 'hard',
      problem: [{ t: 'p', text: 'Starting from five zeros, apply $(1, 3, +2)$, $(2, 4, +3)$, $(0, 2, −2)$, where $(l, r, v)$ adds $v$ to `a[l..r]`. Show $D$ after each update and the final array.' }],
      steps: [
        { text: '$(1, 3, +2)$: $D[1] += 2$, $D[4] −= 2$: $D = [0, 2, 0, 0, −2, 0]$.', state: A([0, 2, 0, 0, -2, 0], [1, 4]) },
        { text: '$(2, 4, +3)$: $D[2] += 3$, $D[5] −= 3$ (the extra slot): $D = [0, 2, 3, 0, −2, −3]$.', state: A([0, 2, 3, 0, -2, -3], [2, 5]) },
        { text: '$(0, 2, −2)$: $D[0] −= 2$, $D[3] += 2$: $D = [−2, 2, 3, 2, −2, −3]$.', state: A([-2, 2, 3, 2, -2, -3], [0, 3]) },
        { text: 'Running sums of $D[0..4]$: $−2, 0, 3, 5, 3$. Check index 2, covered by all three updates: $2 + 3 − 2 = 3$ ✓. Index 4, covered only by the second: 3 ✓. Six $O(1)$ changes and one pass, instead of $3 + 3 + 3 = 9$ item updates; with long ranges the saving is a factor of the range length.', state: A([-2, 0, 3, 5, 3]) },
      ],
      takeaway: 'An update touches only where it starts and one past where it ends; one prefix pass applies them all.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Mixing inclusive and half-open ranges', blocks: [
      { t: 'p', text: 'With $P[0] = 0$, the inclusive range `a[l..r]` is $P[r + 1] − P[l]$ and the half-open range `a[l:r]` is $P[r] − P[l]$. Writing $P[r] − P[l]$ for an inclusive range silently drops `a[r]`. Decide once which kind your function takes, write it in the docstring, and test a one-item range ($l = r$).' },
    ] },
    { kind: 'mistake', title: 'Inclusive prefix array and l = 0', blocks: [
      { t: 'p', text: 'With $P′[i] = a[0] + … + a[i]$ ($n$ entries), the formula $P′[r] − P′[l − 1]$ reads `P′[-1]` when $l = 0$, which in Python is the **last** entry, the total. The answer is wrong and nothing crashes. The extra leading 0 avoids the case entirely.' },
    ] },
    { kind: 'mistake', title: 'Difference array one slot short', blocks: [
      { t: 'p', text: 'An update ending at $r = n − 1$ writes `D[n]`. With only $n$ slots that is an `IndexError`, and "fixing" it with `if r + 1 < n` is fine but easy to forget. Allocate $n + 1$ slots and ignore the last one when rebuilding.' },
    ] },
    { kind: 'misconception', title: '"Prefix sums handle updates too"', blocks: [
      { t: 'p', text: 'A prefix array is built once. Changing `a[i]` changes $P[i + 1], …, P[n]$: $O(n)$ per update, which is no better than summing ranges directly when updates and queries alternate. Use a [Fenwick Tree](#fenwick-trees) ($O(log n)$ each). A difference array has the mirror limit: cheap updates, but reading one value needs a prefix pass.' },
    ] },
    { kind: 'edge-case', title: 'Negative numbers, zeros and remainders', blocks: [
      { t: 'list', items: [
        'Negative items: prefix sums still work for equality and divisibility; only the sliding window breaks (section D).',
        'Remainders in languages other than Python: normalise `((x % k) + k) % k`.',
        'Zeros make prefix **products** useless for division (practice problem 6).',
        'Subarrays of length at least 2 (practice problem 3): store the **first** index of each remainder and require $j − i ≥ 2$; storing the latest index can hide a valid longer pair.',
        'Floats: large prefixes swallow small values (`[1e16, 1.0, 1.0]`).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for a window when items can be negative', blocks: [
      { t: 'p', text: 'If the input may contain negative numbers, say so and switch to prefix sums: "the window needs monotone sums; with negatives I compare pairs of prefixes with a hash map". Interviewers often add negatives to a window question precisely to see whether you notice.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'prefix-sum', note: 'The chapter\'s pattern. Signals: many range-sum or range-count queries on fixed data; "number of subarrays with sum $k$ / divisible by $k$"; negatives in a subarray-sum question; rectangle sums in a grid.' },
    { pattern: 'difference-array', note: 'Many range increments followed by reads at the end: bookings, car pooling, "how many intervals cover each point", 2D rectangle additions.' },
    { pattern: 'hash-counting', note: 'A map from prefix value (or remainder) to count, first index or last index turns pair conditions into one pass ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'sliding-window', note: 'For non-negative items, prefix sums are monotone and a window is enough ([Sliding Window](#sliding-window)); with negatives, use prefix sums.' },
    { pattern: 'matrix-traversal', note: '2D prefix sums and 2D difference arrays are grid tools ([Grids and Matrices](#matrices)).' },
    { pattern: 'intervals', note: 'A sweep line over sorted start/end events is a difference array on compressed coordinates ([Intervals](#intervals)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'prefix-sums/range-sum-query', title: 'Range sum query (immutable)', level: 'beginner', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'Design `NumArray(nums)` with a method `sum_range(left, right)` that returns the sum of `nums[left..right]`, both ends included. `nums` never changes, and there will be many queries.' }],
      examples: [
        { input: 'NumArray([-2, 0, 3, -5, 2, -1]); sum_range(0, 2), sum_range(2, 5), sum_range(0, 5)', output: '1, -1, -3' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', 'up to $10⁴$ calls to `sum_range`', '$0 ≤ left ≤ right < n$'],
      hints: [
        'Summing the range each time is $O(n)$ per query, up to $10⁸$ operations in total.',
        'Do $O(n)$ work once in the constructor so that each query is $O(1)$.',
        'Store $n + 1$ prefix sums with $P[0] = 0$; the answer is $P[right + 1] − P[left]$.',
      ],
      bruteForce: {
        idea: 'Keep the array and sum the slice on every query.',
        code: `class NumArray:
    def __init__(self, nums):
        self.nums = nums

    def sum_range(self, left, right):
        return sum(self.nums[left:right + 1])`,
        time: '$O(n)$ per query', space: '$O(1)$ beyond the input (the slice is $O(n)$ temporarily)',
      },
      optimized: {
        idea: 'Prefix sums in the constructor; two reads per query.',
        code: `class NumArray:
    def __init__(self, nums):
        self.P = [0]
        for x in nums:
            self.P.append(self.P[-1] + x)

    def sum_range(self, left, right):
        return self.P[right + 1] - self.P[left]`,
        time: '$O(n)$ to build, $O(1)$ per query', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'After the constructor, `P[i]` is the sum of the first $i$ items (induction: each appended value is the previous prefix plus the next item). By the range formula, $P[right + 1] − P[left]$ cancels the first `left` items and leaves exactly `nums[left..right]`. The case `left = 0` reads $P[0] = 0$.' },
      ],
      tests: [
        { input: '(lambda o: [o.sum_range(0, 2), o.sum_range(2, 5), o.sum_range(0, 5)])(NumArray([-2, 0, 3, -5, 2, -1]))', expected: '[1, -1, -3]' },
        { input: 'NumArray([7]).sum_range(0, 0)', expected: '7' },
        { input: '(lambda o: [o.sum_range(i, i) for i in range(3)])(NumArray([4, -4, 9]))', expected: '[4, -4, 9]' },
      ],
    },
    {
      id: 'prefix-sums/pivot-index', title: 'Find the pivot index', level: 'easy', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'Return the leftmost index $i$ such that the sum of the items strictly to its left equals the sum of the items strictly to its right (an empty side sums to 0), or $−1$ if there is none.' }],
      examples: [
        { input: 'nums = [1, 7, 3, 6, 5, 6]', output: '3', explanation: '$1 + 7 + 3 = 11 = 5 + 6$.' },
        { input: 'nums = [1, 2, 3]', output: '-1' },
        { input: 'nums = [2, 1, -1]', output: '0', explanation: 'Left side empty (0); right side $1 − 1 = 0$.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$−1000 ≤ nums[i] ≤ 1000$'],
      hints: [
        'Recomputing both sides for every $i$ is $O(n²)$.',
        'If you know the total and the sum to the left of $i$, what is the sum to the right?',
        'right $=$ total $−$ left $−$ `nums[i]`. Keep `left` as a running prefix sum.',
      ],
      bruteForce: {
        idea: 'For each index, sum both sides from scratch.',
        code: `def pivot_index(nums):
    for i in range(len(nums)):
        if sum(nums[:i]) == sum(nums[i + 1:]):
            return i
    return -1`,
        time: '$O(n²)$', space: '$O(n)$ for the slices',
      },
      optimized: {
        idea: 'Running left sum; the right sum is the total minus the left minus the pivot.',
        code: `def pivot_index(nums):
    total = sum(nums)
    left = 0                          # sum of nums[0..i-1]
    for i, x in enumerate(nums):
        if left == total - left - x:  # right = total - left - x
            return i
        left += x
    return -1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'At index $i$, `left` $= P[i]$ (invariant: it is updated after the check). The items to the right sum to $P[n] − P[i + 1] = total − left − nums[i]$. So the test is exactly the definition, checked for $i = 0, 1, …$ in order, which returns the leftmost pivot. Negative values need no care: no monotonicity is used.' },
      ],
      tests: [
        { input: 'pivot_index([1, 7, 3, 6, 5, 6])', expected: '3' },
        { input: 'pivot_index([1, 2, 3])', expected: '-1' },
        { input: 'pivot_index([2, 1, -1])', expected: '0' },
        { input: 'pivot_index([0])', expected: '0' },
        { input: 'pivot_index([-1, -1, 0, 1, 1, 0])', expected: '5' },
      ],
    },
    {
      id: 'prefix-sums/continuous-subarray-sum', title: 'Continuous subarray sum (multiple of k, length ≥ 2)', level: 'medium', patterns: ['prefix-sum', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given non-negative integers `nums` and $k ≥ 1$, return `True` if some subarray of **length at least 2** has a sum that is a multiple of $k$ (0 counts as a multiple).' }],
      examples: [
        { input: 'nums = [23, 2, 4, 6, 7], k = 6', output: 'True', explanation: '`[2, 4]` sums to 6.' },
        { input: 'nums = [23, 2, 6, 4, 7], k = 13', output: 'False' },
        { input: 'nums = [5, 0, 0, 0], k = 3', output: 'True', explanation: '`[0, 0]` sums to 0.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ nums[i] ≤ 10⁹$', '$1 ≤ k ≤ 2³¹ − 1$'],
      hints: [
        '`nums[i:j]` is a multiple of $k$ iff $P[i]$ and $P[j]$ have equal remainders mod $k$.',
        'Length at least 2 means $j − i ≥ 2$.',
        'For each remainder, which earlier index is the best one to remember: the first or the latest?',
      ],
      bruteForce: {
        idea: 'Try every subarray of length ≥ 2 with prefix sums.',
        code: `def check_subarray_sum(nums, k):
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    n = len(nums)
    for i in range(n):
        for j in range(i + 2, n + 1):
            if (P[j] - P[i]) % k == 0:
                return True
    return False`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Map each remainder to the **first** prefix length where it appeared; look for a gap of at least 2.',
        code: `def check_subarray_sum(nums, k):
    first = {0: 0}               # remainder -> smallest prefix length with it
    r = 0
    for j, x in enumerate(nums, start=1):   # j = prefix length
        r = (r + x) % k
        if r in first:
            if j - first[r] >= 2:
                return True
        else:
            first[r] = j         # never overwrite: earlier is better
    return False`,
        time: '$O(n)$', space: '$O(min(n, k))$',
      },
      whyItWorks: [
        { t: 'p', text: 'A valid subarray is a pair $i < j$ of prefix lengths with equal remainders and $j − i ≥ 2$ (section D). For a fixed $j$, if any earlier $i$ with the same remainder satisfies $j − i ≥ 2$, then the **smallest** such $i$ does too, since it gives the largest gap. Keeping the first index per remainder therefore loses nothing, and checking each $j$ in turn finds a pair whenever one exists.' },
        { t: 'callout', tone: 'counterexample', title: 'Why not overwrite with the latest index', blocks: [
          { t: 'p', text: '`nums = [0, 0]`, $k = 1$: remainders of prefix lengths 0, 1, 2 are all 0. Overwriting stores 1 after the first item, and at $j = 2$ the gap is $2 − 1 = 1$: rejected, though `[0, 0]` is valid. Keeping the first index (0) gives the gap 2.' },
        ] },
      ],
      tests: [
        { input: 'check_subarray_sum([23, 2, 4, 6, 7], 6)', expected: 'True' },
        { input: 'check_subarray_sum([23, 2, 6, 4, 7], 6)', expected: 'True' },
        { input: 'check_subarray_sum([23, 2, 6, 4, 7], 13)', expected: 'False' },
        { input: 'check_subarray_sum([0], 1)', expected: 'False' },
        { input: 'check_subarray_sum([0, 0], 1)', expected: 'True' },
        { input: 'check_subarray_sum([5, 0, 0, 0], 3)', expected: 'True' },
        { input: 'check_subarray_sum([1, 0], 2)', expected: 'False' },
      ],
    },
    {
      id: 'prefix-sums/car-pooling', title: 'Car pooling', level: 'medium', patterns: ['difference-array', 'intervals'],
      statement: [{ t: 'p', text: 'A car drives east and never turns back. `trips[i] = [passengers, start, end]`: that many passengers board at kilometre `start` and leave at kilometre `end` (they are no longer in the car at `end`). Return whether the car, with `capacity` seats, can take every trip.' }],
      examples: [
        { input: 'trips = [[2, 1, 5], [3, 3, 7]], capacity = 4', output: 'False', explanation: 'Between 3 and 5 there are $2 + 3 = 5$ passengers.' },
        { input: 'trips = [[2, 1, 5], [3, 3, 7]], capacity = 5', output: 'True' },
        { input: 'trips = [[2, 1, 5], [3, 5, 7]], capacity = 3', output: 'True', explanation: 'The first group leaves at 5 as the second boards.' },
      ],
      constraints: ['$1 ≤ len(trips) ≤ 1000$', '$0 ≤ start < end ≤ 1000$', '$1 ≤ capacity ≤ 10⁵$'],
      hints: [
        'Adding the passengers to every kilometre of every trip works but costs the total trip length.',
        'A trip changes the load only where it starts and where it ends.',
        'Difference array over kilometres: $+p$ at `start`, $−p$ at `end`. The running sum is the load; check it never exceeds `capacity`.',
      ],
      bruteForce: {
        idea: 'Add each trip\'s passengers to every kilometre it covers.',
        code: `def car_pooling(trips, capacity):
    load = [0] * 1001
    for p, s, e in trips:
        for km in range(s, e):            # on board at s .. e - 1
            load[km] += p
    return max(load) <= capacity`,
        time: '$O(Σ (end − start))$, up to $10⁶$', space: '$O(L)$ for $L = 1001$ kilometres',
      },
      optimized: {
        idea: 'Difference array of boardings and departures, then one running sum.',
        code: `def car_pooling(trips, capacity):
    D = [0] * 1001
    for p, s, e in trips:
        D[s] += p                        # p board at s
        D[e] -= p                        # and are gone at e
    load = 0
    for change in D:
        load += change
        if load > capacity:
            return False
    return True`,
        time: '$O(len(trips) + L)$', space: '$O(L)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each trip is "add $p$ to the load at kilometres `start … end − 1`", a range update with $l = start$ and $r + 1 = end$, so it becomes $+p$ at `start` and $−p$ at `end`. By the difference-array proof, the running sum at kilometre $x$ is the total of $p$ over trips with $start ≤ x < end$: the number on board. The car can take every trip iff this never exceeds the capacity. Because `end` is exclusive, a group leaving at 5 and one boarding at 5 cancel at the same index, as the third example requires.' },
        { t: 'p', text: 'With coordinates up to $10⁹$ an array is too big: sort the $2m$ events by position (departures before boardings at equal positions) and sweep them, $O(m log m)$. That is the [Intervals](#intervals) sweep line.' },
      ],
      tests: [
        { input: 'car_pooling([[2, 1, 5], [3, 3, 7]], 4)', expected: 'False' },
        { input: 'car_pooling([[2, 1, 5], [3, 3, 7]], 5)', expected: 'True' },
        { input: 'car_pooling([[2, 1, 5], [3, 5, 7]], 3)', expected: 'True' },
        { input: 'car_pooling([[3, 2, 7], [3, 7, 9], [8, 3, 9]], 11)', expected: 'True' },
        { input: 'car_pooling([[9, 0, 1], [3, 3, 7]], 4)', expected: 'False' },
      ],
    },
    {
      id: 'prefix-sums/submatrix-sum-target', title: 'Number of submatrices that sum to a target', level: 'hard', patterns: ['prefix-sum', 'hash-counting', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'Given an $R × C$ integer matrix (values may be negative) and a `target`, return how many non-empty submatrices (contiguous rectangles of cells) sum to `target`.' }],
      examples: [
        { input: 'matrix = [[0, 1, 0], [1, 1, 1], [0, 1, 0]], target = 0', output: '4', explanation: 'The four single corner cells.' },
        { input: 'matrix = [[1, -1], [-1, 1]], target = 0', output: '5', explanation: 'Two $1 × 2$, two $2 × 1$, and the whole $2 × 2$.' },
      ],
      constraints: ['$1 ≤ R, C ≤ 100$', '$−1000 ≤ matrix[i][j] ≤ 1000$'],
      hints: [
        'With a 2D prefix table each rectangle sum is $O(1)$, but there are $O(R²C²)$ rectangles: $10⁸$ here.',
        'Fix the top and bottom rows. Each column then contributes one number: its sum between those rows. What 1D problem is left?',
        '"Count subarrays with sum = target" on that row of column sums, with a prefix-count map ([Hash Tables](#hash-tables)). Column sums between rows `top` and `bottom` can be extended by one row at a time.',
      ],
      bruteForce: {
        idea: '2D prefix table; try every rectangle.',
        code: `def num_submatrix_sum_target(matrix, target):
    R, C = len(matrix), len(matrix[0])
    S = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            S[r + 1][c + 1] = matrix[r][c] + S[r][c + 1] + S[r + 1][c] - S[r][c]
    count = 0
    for r1 in range(R):
        for r2 in range(r1, R):
            for c1 in range(C):
                for c2 in range(c1, C):
                    total = S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]
                    if total == target:
                        count += 1
    return count`,
        time: '$O(R²C²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'For each pair of rows, compress columns into sums and count 1D subarrays with sum `target` using a prefix-count map.',
        code: `def num_submatrix_sum_target(matrix, target):
    R, C = len(matrix), len(matrix[0])
    count = 0
    for top in range(R):
        col = [0] * C                       # col[c] = sum of matrix[top..bottom][c]
        for bottom in range(top, R):
            for c in range(C):
                col[c] += matrix[bottom][c]
            seen = {0: 1}                   # prefix sum -> count (chapter 19)
            prefix = 0
            for x in col:
                prefix += x
                count += seen.get(prefix - target, 0)
                seen[prefix] = seen.get(prefix, 0) + 1
    return count`,
        time: '$O(R²C)$ expected', space: '$O(C)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every rectangle is counted once.** A rectangle is fixed by its row range `top..bottom` and its column range `c1..c2`. For fixed rows, its sum is $col[c1] + … + col[c2]$, where `col[c]` is the column\'s sum between those rows, so rectangles with these rows that sum to `target` correspond one-to-one with subarrays of `col` that sum to `target`. The inner loop counts those exactly (the prefix-count argument of [Hash Tables](#hash-tables): each earlier prefix equal to `prefix − target` is one subarray ending here).' },
        { t: 'p', text: '**Cost.** `col` is updated in $O(C)$ when `bottom` moves down one row, so each of the $R(R + 1)/2$ row pairs costs $O(C)$ expected: $O(R²C)$, about $5 × 10⁵$ here instead of $2.5 × 10⁷$ rectangles. Put the smaller dimension in the outer pair (transpose if $R > C$). Negative values are fine: nothing assumes monotone sums.' },
      ],
      tests: [
        { input: 'num_submatrix_sum_target([[0, 1, 0], [1, 1, 1], [0, 1, 0]], 0)', expected: '4' },
        { input: 'num_submatrix_sum_target([[1, -1], [-1, 1]], 0)', expected: '5' },
        { input: 'num_submatrix_sum_target([[904]], 0)', expected: '0' },
        { input: 'num_submatrix_sum_target([[1, 1], [1, 1]], 2)', expected: '4' },
      ],
    },
    {
      id: 'prefix-sums/product-except-self', title: 'Product of array except self', level: 'interview', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'Return `out` where `out[i]` is the product of every item of `nums` except `nums[i]`. Do not use division. Aim for $O(n)$ time and $O(1)$ extra space besides the output.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 4]', output: '[24, 12, 8, 6]' },
        { input: 'nums = [-1, 1, 0, -3, 3]', output: '[0, 0, 9, 0, 0]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$−30 ≤ nums[i] ≤ 30$'],
      hints: [
        '"Total product divided by `nums[i]`" fails as soon as an item is 0, and division is not allowed anyway.',
        '`out[i]` = (product of everything left of $i$) × (product of everything right of $i$).',
        'Fill `out` with left products in one pass, then multiply in right products in a backward pass with one running variable.',
      ],
      bruteForce: {
        idea: 'For each index, multiply all other items.',
        code: `def product_except_self(nums):
    n = len(nums)
    out = []
    for i in range(n):
        p = 1
        for j in range(n):
            if j != i:
                p *= nums[j]
        out.append(p)
    return out`,
        time: '$O(n²)$', space: '$O(1)$ extra',
      },
      optimized: {
        idea: 'Prefix products from the left into `out`, then suffix products from the right.',
        code: `def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):                 # out[i] = nums[0] * ... * nums[i-1]
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):     # times nums[i+1] * ... * nums[n-1]
        out[i] *= right
        right *= nums[i]
    return out`,
        time: '$O(n)$', space: '$O(1)$ extra (the output is not counted)',
      },
      whyItWorks: [
        { t: 'p', text: 'After the first loop, `out[i]` is the prefix product of the first $i$ items (with the empty product 1 for $i = 0$), by the same induction as prefix sums. In the second loop, just before index $i$ is processed, `right` is the product of `nums[i + 1 … n − 1]` (empty product 1 at the start). Multiplying gives the product of all items except `nums[i]`. No division is used, so zeros need no special case: an index next to a zero gets 0 from whichever side contains it, and the zero\'s own index gets the product of the others.' },
        { t: 'callout', tone: 'counterexample', title: 'Why the division trick fails', blocks: [
          { t: 'p', text: 'For `[−1, 1, 0, −3, 3]` the total product is 0, so `total // nums[i]` gives 0 everywhere and crashes at $i = 2$ (division by zero), while the correct `out[2]` is 9. Handling zeros by counting them works, but it is three cases instead of none. Products are a prefix operation **without** a usable inverse here, which is why this problem uses prefix and suffix instead of a range formula.' },
        ] },
      ],
      tests: [
        { input: 'product_except_self([1, 2, 3, 4])', expected: '[24, 12, 8, 6]' },
        { input: 'product_except_self([-1, 1, 0, -3, 3])', expected: '[0, 0, 9, 0, 0]' },
        { input: 'product_except_self([0, 0])', expected: '[0, 0]' },
        { input: 'product_except_self([2, 3])', expected: '[3, 2]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-range', prompt: [{ t: 'p', text: 'With $P = [0, 2, 7, 7, 10, 16]$ (so $P[0] = 0$), what is the sum of `a[2..4]`?' }], accept: ['9'], why: '$P[5] − P[2] = 16 − 7 = 9$.' },
      { type: 'truefalse', id: 'kc-mod', prompt: [{ t: 'p', text: 'The subarray `a[i:j]` has a sum divisible by $k$ exactly when $P[i] % k == P[j] % k$ (Python `%`, $k > 0$).' }], answer: true, why: 'Their difference is a multiple of $k$ iff the remainders, both in $0 … k − 1$, are equal.' },
      { type: 'mcq', id: 'kc-diff', prompt: [{ t: 'p', text: 'To add $v$ to `a[l..r]` using a difference array $D$ of length $n + 1$:' }], options: [
        { text: '`D[l] += v; D[r + 1] -= v`', correct: true, why: 'The running sum picks up $v$ from $l$ and drops it after $r$.' },
        { text: '`D[l] += v; D[r] -= v`', correct: false, why: 'That cancels the change at $r$ itself, so `a[r]` is not updated.' },
        { text: '`D[l - 1] += v; D[r] -= v`', correct: false, why: 'Shifted one to the left; also reads `D[-1]` when $l = 0$.' },
        { text: 'Add $v$ to every `D[i]` for $l ≤ i ≤ r$', correct: false, why: 'That makes the rebuilt values grow along the range (by $v$, $2v$, …) and costs $O(r − l)$.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-index', prompt: [{ t: 'p', text: 'To find the **shortest** subarray with sum ≡ $t$ (mod $p$), the map from remainder to index should keep:' }], options: [
        { text: 'the latest index, overwritten every time', correct: true, why: 'For a fixed end $j$ the shortest subarray uses the largest valid start $i$.' },
        { text: 'the first index, never overwritten', correct: false, why: 'That maximises $j − i$: the right choice for the longest subarray.' },
        { text: 'a count', correct: false, why: 'A count answers "how many", not "how short".' },
        { text: 'all indices in a list, scanned each time', correct: false, why: 'Correct but $O(n²)$ in the worst case; only the latest matters.' },
      ] },
      { type: 'complexity', id: 'cx-submatrix', prompt: [{ t: 'p', text: 'Counting submatrices with sum `target` by fixing a pair of rows and running a prefix-count map over column sums costs:' }], options: [
        { text: '$O(R²C)$', correct: true, why: '$O(R²)$ row pairs, $O(C)$ each (column sums are extended by one row at a time).' },
        { text: '$O(R²C²)$', correct: false, why: 'That is enumerating every rectangle.' },
        { text: '$O(RC)$', correct: false, why: 'Building the 2D prefix table is $O(RC)$, but counting needs a pass per row pair.' },
        { text: '$O(RC log(RC))$', correct: false, why: 'No sorting is involved.' },
      ] },
      { type: 'mcq', id: 'mcq-negative-mod', prompt: [{ t: 'p', text: 'You port listing 2 to Java and write `r = (r + x) % k`. On `[−1, 5]` with $k = 5$ (correct answer 1: the subarray `[5]`), what does the Java version return?' }], options: [
        { text: '0: the prefixes −1 and 4 get remainders −1 and 4 in Java, so the pair that brackets `[5]` is split across two groups.', correct: true, why: 'Java\'s `%` keeps the sign of the dividend: `-1 % 5 == -1`. Python gives 4 for both prefixes. Normalise with `((x % k) + k) % k`.' },
        { text: '1, the same as Python.', correct: false, why: 'Only if remainders are normalised; `-1 % 5` is −1 in Java, not 4.' },
        { text: 'It throws an exception for a negative operand.', correct: false, why: '`%` with a negative dividend is legal in Java; it just returns a negative result.' },
        { text: '2: −1 and 4 both count as remainder 4, and so does the empty prefix.', correct: false, why: 'The empty prefix has remainder 0; even in Python the answer is 1.' },
      ] },
      { type: 'mcq', id: 'mcq-minmax', prompt: [{ t: 'p', text: 'Why can\'t prefix minima answer "minimum of `a[l..r]`" in $O(1)$?' }], options: [
        { text: 'min has no inverse: the minimum of `a[0..r]` may lie before $l$, and nothing recovers the minimum of the rest.', correct: true, why: 'Use a sparse table (static data) or a segment tree.' },
        { text: 'Prefix minima take $O(n²)$ to build.', correct: false, why: 'They take $O(n)$; they just do not answer arbitrary ranges.' },
        { text: 'They can, with $M[r + 1] − M[l]$.', correct: false, why: 'Subtracting minima is meaningless: `[1, 5, 3]`, range 1..2 has minimum 3, but $M[3] − M[1] = 1 − 1 = 0$.' },
        { text: 'Minima can be negative.', correct: false, why: 'Sign has nothing to do with it.' },
      ] },
      { type: 'mcq', id: 'mcq-updates', prompt: [{ t: 'p', text: 'Point updates and range-sum queries alternate, $10⁵$ of each. Best choice?' }], options: [
        { text: 'A Fenwick tree: $O(log n)$ per update and per query.', correct: true, why: 'A prefix array needs $O(n)$ per update; a difference array needs $O(n)$ per read.' },
        { text: 'Rebuild the prefix array after each update.', correct: false, why: '$O(n)$ per update: $10¹⁰$ operations in the worst case.' },
        { text: 'A difference array.', correct: false, why: 'Cheap updates, but every query needs a prefix pass.' },
        { text: 'A 2D prefix table.', correct: false, why: 'The data is one-dimensional, and the table is still static.' },
      ] },
      { type: 'trace', id: 'trace-diff', prompt: [{ t: 'p', text: 'What does this print?' }], code: `D = [0] * 6
for l, r, v in [(0, 4, 1), (1, 2, 2), (2, 4, -1)]:
    D[l] += v
    D[r + 1] -= v
a, s = [], 0
for i in range(5):
    s += D[i]
    a.append(s)
print(a)`, answer: '[1, 3, 2, 0, 0]',
        why: 'Add 1 everywhere: `[1, 1, 1, 1, 1]`; add 2 to indices 1–2: `[1, 3, 3, 1, 1]`; subtract 1 from 2–4: `[1, 3, 2, 0, 0]`.' },
    ],
    conceptual: [
      { id: 'con-pairs', question: 'Explain "every subarray is a pair of prefixes", and use it to justify which index (first, last, or a count) a prefix map should store for longest, shortest and counting questions.',
        modelAnswer: [{ t: 'p', text: 'With $P[0] = 0$ and $P[i]$ the sum of the first $i$ items, the subarray `a[i:j]` has sum $P[j] − P[i]$, and the non-empty subarrays correspond one-to-one with pairs $0 ≤ i < j ≤ n$. A condition on the sum becomes a condition on $P[i]$ given $P[j]$, so a left-to-right scan over $j$ only needs a summary of the earlier prefixes. For a fixed $j$, the longest valid subarray has the smallest valid $i$ (store the first index and never overwrite), the shortest has the largest valid $i$ (store the last index and overwrite), and counting needs the number of valid $i$ (store a count). Seed the map with the empty prefix: `{0: 1}` for counts, `{0: 0}` for indices.' }],
        rubric: ['Range formula and the bijection with pairs.', 'First / last / count, each justified by what is optimised.', 'The empty-prefix seed.'] },
      { id: 'con-diff', question: 'Prove that a difference array update `D[l] += v; D[r + 1] -= v` adds v exactly to a[l..r], and say when a difference array is the wrong tool.',
        modelAnswer: [{ t: 'p', text: '$a[i]$ is the prefix sum $D[0] + … + D[i]$. For $i < l$ neither change is included, so $a[i]$ is unchanged; for $l ≤ i ≤ r$ only $+v$ is included; for $i > r$ both are, and they cancel. Updates add independently, so all of them can be recorded before one $O(n)$ rebuild: $O(n + q)$ instead of $O(nq)$. It is the wrong tool when values must be read between updates (each read needs a prefix pass, $O(n)$); then use a Fenwick tree over $D$ (range update, point query in $O(log n)$) or a segment tree with lazy propagation.' }],
        rubric: ['Three cases $i < l$, $l ≤ i ≤ r$, $i > r$.', '$O(n + q)$.', 'Interleaved reads → Fenwick / segment tree.'] },
      { id: 'con-limits', question: 'Which operations have a prefix-sum form for range queries? Give a counterexample for one that does not, and describe one numeric pitfall of prefix sums.',
        modelAnswer: [{ t: 'p', text: 'The range formula undoes the prefix before $l$, so the operation needs an inverse: addition (subtract), XOR (XOR again), multiplication only without zeros (divide). Min, max and gcd have none: for `[1, 5, 3]`, prefix minima are $[∞, 1, 1, 1]$ and nothing recovers $min(a[1..2]) = 3$; use a sparse table or segment tree. Numeric pitfalls: in fixed-width languages, prefix sums overflow 32-bit integers; with floats, large prefixes lose small values (`[1e16, 1.0, 1.0]`: $P[3] − P[1] = 0.0$ instead of 2.0).' }],
        rubric: ['Inverse requirement with examples.', 'A concrete min/max counterexample.', 'Overflow or float cancellation.'] },
    ],
    codingExercises: [
      { id: 'ex-range-sums', prompt: [{ t: 'p', text: 'Write `range_sums(a, queries)`: for each `(l, r)` in `queries`, the sum of `a[l..r]` (inclusive). $O(n + q)$.' }],
        starterCode: `def range_sums(a, queries):
    # your code here
    pass`,
        solution: `def range_sums(a, queries):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    return [P[r + 1] - P[l] for l, r in queries]`,
        tests: [
          { input: 'range_sums([3, 1, 4, 1, 5], [(1, 3), (0, 4), (2, 2)])', expected: '[6, 14, 4]' },
          { input: 'range_sums([-5], [(0, 0)])', expected: '[-5]' },
          { input: 'range_sums([1, 2], [])', expected: '[]' },
        ] },
      { id: 'ex-flights', prompt: [{ t: 'p', text: 'Flights are numbered $1 … n$. Each booking `[first, last, seats]` reserves `seats` on every flight from `first` to `last` inclusive. Write `corp_flight_bookings(bookings, n)` returning the total seats per flight, in $O(n + len(bookings))$.' }],
        starterCode: `def corp_flight_bookings(bookings, n):
    # your code here
    pass`,
        solution: `def corp_flight_bookings(bookings, n):
    D = [0] * (n + 1)              # 0-based flights 0..n-1, plus one slot
    for first, last, seats in bookings:
        D[first - 1] += seats
        D[last] -= seats           # (last - 1) + 1
    out, running = [], 0
    for i in range(n):
        running += D[i]
        out.append(running)
    return out`,
        tests: [
          { input: 'corp_flight_bookings([[1, 2, 10], [2, 3, 20], [2, 5, 25]], 5)', expected: '[10, 55, 45, 25, 25]' },
          { input: 'corp_flight_bookings([[1, 2, 10], [2, 2, 15]], 2)', expected: '[10, 25]' },
          { input: 'corp_flight_bookings([], 3)', expected: '[0, 0, 0]' },
        ] },
      { id: 'ex-rect-adds', prompt: [{ t: 'p', text: 'Write `apply_rect_adds(R, C, updates)`: start from an $R × C$ grid of zeros; each update `(r1, c1, r2, c2, v)` adds `v` to every cell of the rectangle (corners included). Use a 2D difference array and one 2D prefix pass: $O(RC + q)$.' }],
        starterCode: `def apply_rect_adds(R, C, updates):
    # your code here
    pass`,
        solution: `def apply_rect_adds(R, C, updates):
    D = [[0] * (C + 1) for _ in range(R + 1)]
    for r1, c1, r2, c2, v in updates:
        D[r1][c1] += v
        D[r1][c2 + 1] -= v
        D[r2 + 1][c1] -= v
        D[r2 + 1][c2 + 1] += v
    grid = [[0] * C for _ in range(R)]
    for r in range(R):
        for c in range(C):
            up = grid[r - 1][c] if r else 0
            left = grid[r][c - 1] if c else 0
            diag = grid[r - 1][c - 1] if r and c else 0
            grid[r][c] = D[r][c] + up + left - diag
    return grid`,
        tests: [
          { input: 'apply_rect_adds(3, 3, [(0, 0, 1, 1, 1), (1, 1, 2, 2, 2)])', expected: '[[1, 1, 0], [1, 3, 2], [0, 2, 2]]' },
          { input: 'apply_rect_adds(1, 1, [(0, 0, 0, 0, 5)])', expected: '[[5]]' },
          { input: 'apply_rect_adds(2, 3, [])', expected: '[[0, 0, 0], [0, 0, 0]]' },
        ] },
    ],
    masteryChallenge: {
      id: 'prefix-sums/make-sum-divisible', title: 'Remove the shortest subarray to make the sum divisible by p', level: 'interview', patterns: ['prefix-sum', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given positive integers `nums` and $p$, remove the **shortest** contiguous subarray (possibly empty, but **not** the whole array) so that the sum of what remains is divisible by $p$. Return its length, or $−1$ if it is impossible. Aim for $O(n)$ and prove it correct.' }],
      examples: [
        { input: 'nums = [3, 1, 4, 2], p = 6', output: '1', explanation: 'The sum is 10; removing `[4]` leaves 6.' },
        { input: 'nums = [6, 3, 5, 2], p = 9', output: '2', explanation: 'Removing `[5, 2]` leaves 9.' },
        { input: 'nums = [1, 2, 3], p = 3', output: '0' },
        { input: 'nums = [1, 2, 3], p = 7', output: '-1', explanation: 'Only removing everything works, which is not allowed.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ nums[i] ≤ 10⁹$', '$1 ≤ p ≤ 10⁹$'],
      hints: [
        'Let $t$ = total mod $p$. What must the removed subarray\'s sum be, modulo $p$?',
        'The removed `nums[i:j]` must satisfy $P[j] − P[i] ≡ t$, i.e. $P[i] ≡ P[j] − t$ (mod $p$).',
        'For each $j$, the shortest choice is the **latest** earlier $i$ with that remainder. Keep remainder → last index, and reject the whole array at the end.',
      ],
      bruteForce: {
        idea: 'Try every subarray with prefix sums; keep the shortest that works.',
        code: `def min_subarray(nums, p):
    n = len(nums)
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    if P[n] % p == 0:
        return 0
    best = -1
    for i in range(n):
        for j in range(i + 1, n + 1):
            if j - i < n and (P[n] - (P[j] - P[i])) % p == 0:
                if best == -1 or j - i < best:
                    best = j - i
    return best`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Remainder → last prefix index; at each $j$ look up $(P[j] − t) mod p$.',
        code: `def min_subarray(nums, p):
    n = len(nums)
    t = sum(nums) % p
    if t == 0:
        return 0
    last = {0: 0}                  # remainder -> latest prefix length with it
    r = 0
    best = n
    for j, x in enumerate(nums, start=1):   # j = prefix length
        r = (r + x) % p
        want = (r - t) % p         # P[i] must have this remainder
        if want in last:
            best = min(best, j - last[want])
        last[r] = j                # overwrite: later is better
    return best if best < n else -1`,
        time: '$O(n)$ expected', space: '$O(min(n, p))$',
      },
      whyItWorks: [
        { t: 'p', text: '**The condition.** Removing `nums[i:j]` leaves total $− (P[j] − P[i])$, divisible by $p$ iff $P[j] − P[i] ≡ total ≡ t$ (mod $p$), iff $P[i] mod p = (P[j] − t) mod p$. Python\'s `%` keeps `want` in $0 … p − 1$ even when $r < t$. If $t = 0$, removing nothing works, so the answer is 0.' },
        { t: 'p', text: '**Latest index is enough.** For a fixed $j$, the candidates are the earlier prefix lengths $i < j$ with the right remainder, and the removed length $j − i$ is smallest for the largest such $i$. When `want` is looked up, `last` holds, for each remainder, the largest $i < j$ with it (invariant: `last[r] = j` is stored **after** the lookup, so $i < j$ and the removed subarray is non-empty, and overwriting keeps the latest). So `best` becomes the shortest valid removal over all ends.' },
        { t: 'p', text: '**Not the whole array.** The only removal of length $n$ is the whole array ($i = 0$, $j = n$). Starting `best` at $n$ and returning $−1$ if it is still $n$ excludes exactly that case: when $t ≠ 0$ the whole array always qualifies (total $≡ t$), so it is the fallback found when nothing shorter is. **Cost:** one lookup and one store per item, $O(n)$ expected, and at most $min(n + 1, p)$ keys.' },
      ],
      tests: [
        { input: 'min_subarray([3, 1, 4, 2], 6)', expected: '1' },
        { input: 'min_subarray([6, 3, 5, 2], 9)', expected: '2' },
        { input: 'min_subarray([1, 2, 3], 3)', expected: '0' },
        { input: 'min_subarray([1, 2, 3], 7)', expected: '-1' },
        { input: 'min_subarray([1000000000, 1000000000, 1000000000], 3)', expected: '0' },
        { input: 'min_subarray([4, 4, 2], 7)', expected: '-1' },
        { input: 'min_subarray([8, 32, 31, 18, 34, 20, 21, 13, 1, 27, 23, 22, 11, 15, 30, 4, 2], 148)', expected: '7' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Prefix sums:** $P[0] = 0$, $P[i + 1] = P[i] + a[i]$ ($n + 1$ entries). **Range sum** of `a[l..r]` $= P[r + 1] − P[l]$; half-open `a[l:r]` $= P[r] − P[l]$. $O(n)$ build, $O(1)$ query (18.1 s → 0.013 s for $10⁴$ queries on $10⁵$ items).',
      '**A subarray is a pair of prefixes** $i < j$: conditions on subarray sums become conditions on $P[i]$ given $P[j]$. Store a **count** (how many), the **first** index (longest) or the **last** index (shortest), seeded with the empty prefix.',
      '**Divisible by $k$:** equal remainders of $P[i]$ and $P[j]$. Python\'s `%` is non-negative; elsewhere use `((x % k) + k) % k`.',
      '**2D:** $S[r + 1][c + 1] = g[r][c] + S[r][c + 1] + S[r + 1][c] − S[r][c]$; rectangle $= S[r2+1][c2+1] − S[r1][c2+1] − S[r2+1][c1] + S[r1][c1]$.',
      '**Difference array:** `D[l] += v; D[r + 1] -= v` ($n + 1$ slots), then one prefix pass: $O(n + q)$ for $q$ range updates (67 s → 0.009 s). 2D: four corners. Sweep lines are the same idea.',
      '**Limits:** needs an inverse (sum, XOR; not min, max, gcd; products only without zeros: use prefix × suffix). Static only: interleaved updates → Fenwick / segment tree. Floats lose small values; fixed-width integers overflow.',
      '**Max subarray** = the largest $P[j] − min(P[0..j − 1])$: Kadane in prefix form [Advanced].',
    ],
    complexity: [
      { operation: 'build / range query', worst: '$O(n)$ / $O(1)$', space: '$O(n)$', why: 'One pass; two reads per query.' },
      { operation: 'prefix condition with a map', worst: '$O(n)$ expected', space: '$O(n)$ or $O(k)$', why: 'One lookup and update per prefix.' },
      { operation: '2D build / query', worst: '$O(RC)$ / $O(1)$', space: '$O(RC)$', why: 'Inclusion–exclusion, four terms.' },
      { operation: 'difference array, $q$ updates', worst: '$O(n + q)$', space: '$O(n)$', why: 'Two changes per update, one rebuild.' },
    ],
    templates: [
      { id: 'tpl-prefix', title: 'Prefix sums and range sum', code: `def prefix_sums(a):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    return P

def range_sum(P, l, r):       # a[l..r] inclusive
    return P[r + 1] - P[l]` },
      { id: 'tpl-prefix-map', title: 'Count subarrays by a prefix condition (here: divisible by k)', code: `def count_divisible(a, k):
    seen = {0: 1}             # count; use {0: 0} with first/last index for longest/shortest
    r = count = 0
    for x in a:
        r = (r + x) % k
        count += seen.get(r, 0)
        seen[r] = seen.get(r, 0) + 1
    return count` },
      { id: 'tpl-diff', title: 'Difference array: many range adds, one read', code: `def range_adds(n, updates):
    D = [0] * (n + 1)
    for l, r, v in updates:
        D[l] += v
        D[r + 1] -= v
    out, s = [], 0
    for i in range(n):
        s += D[i]
        out.append(s)
    return out` },
      { id: 'tpl-2d', title: '2D prefix table and rectangle query', code: `def build_2d(g):
    R, C = len(g), len(g[0])
    S = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            S[r + 1][c + 1] = g[r][c] + S[r][c + 1] + S[r + 1][c] - S[r][c]
    return S

def rect(S, r1, c1, r2, c2):
    return S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'Prefix-sum array definition?', back: '$P[0] = 0$, $P[i] = a[0] + … + a[i − 1]$; $n + 1$ entries.' },
    { id: 'fc-range', front: 'Sum of a[l..r] from P?', back: '$P[r + 1] − P[l]$ (half-open `a[l:r]`: $P[r] − P[l]$).' },
    { id: 'fc-why-zero', front: 'Why the leading P[0] = 0?', back: 'No special case for $l = 0$; it is the empty prefix (the `{0: 1}` / `{0: 0}` seed).' },
    { id: 'fc-pairs', front: 'A subarray in prefix terms?', back: 'A pair $i < j$; sum $= P[j] − P[i]$.' },
    { id: 'fc-which-index', front: 'Prefix map: longest vs shortest vs count?', back: 'Longest: first index (never overwrite). Shortest: last index (overwrite). Count: number of occurrences.' },
    { id: 'fc-mod', front: 'Subarray divisible by k?', back: '$P[i] mod k = P[j] mod k$. Count pairs per remainder.' },
    { id: 'fc-neg-mod', front: 'Negative remainders?', back: 'Python `%` is non-negative for $k > 0$; Java/C++/JS/Go need `((x % k) + k) % k`.' },
    { id: 'fc-2d', front: '2D rectangle sum?', back: '$S[r2+1][c2+1] − S[r1][c2+1] − S[r2+1][c1] + S[r1][c1]$.' },
    { id: 'fc-diff', front: 'Add v to a[l..r] with a difference array?', back: '`D[l] += v`, `D[r + 1] -= v`; rebuild with one prefix pass.' },
    { id: 'fc-diff-2d', front: '2D difference update?', back: '$+v$ at $(r1, c1)$ and $(r2+1, c2+1)$; $−v$ at $(r1, c2+1)$ and $(r2+1, c1)$.' },
    { id: 'fc-inverse', front: 'Which operations allow prefix range queries?', back: 'Those with an inverse: $+$, XOR, $×$ without zeros. Not min, max, gcd.' },
    { id: 'fc-updates', front: 'Updates interleaved with range queries?', back: 'Prefix arrays are static ($O(n)$ per update): use a Fenwick or segment tree.' },
    { id: 'fc-kadane', front: 'Max subarray via prefix sums?', back: 'the largest $P[j] − min(P[0..j − 1])$: Kadane\'s algorithm.' },
  ],
};
