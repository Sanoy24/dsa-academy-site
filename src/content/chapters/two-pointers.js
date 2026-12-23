// Chapter 37 · Two Pointers. Data only (schema v1).
// Chapter 12 introduced in-place work with swaps from both ends and read/write pointers; chapter 15
// checked palindromes from both ends; chapter 32's merge and chapter 33's partitions are two-pointer
// loops. This chapter names the three families (opposite ends, same direction, one pointer per
// sequence), proves the converging scan by elimination, and covers 3Sum with deduplication,
// container / rain water, in-place compaction, partitions, and when the technique fails.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const SUMS = (highlight) => ({ kind: 'grid', cells: [
  ['·', 4, 5, 7, 9, 12],
  ['·', '·', 7, 9, 11, 14],
  ['·', '·', '·', 10, 12, 15],
  ['·', '·', '·', '·', 14, 17],
  ['·', '·', '·', '·', '·', 19],
], highlight });

export default {
  schemaVersion: 1,
  id: 'two-pointers',

  // A — objectives
  objectives: [
    'Recognise the three two-pointer families: **opposite ends** (converging), **same direction** (a reader and a writer), and **one pointer per sequence**.',
    'Prove a converging scan correct with the **elimination argument**: every move discards a whole row or column of candidate pairs that cannot contain an answer.',
    'Solve **3Sum** in $O(n²)$ by sorting and running two pointers for each fixed item, with a proof that the deduplication skips no triplet and repeats none.',
    'Use greedy two-pointer moves without a target (container with most water, trapping rain water) and justify each move.',
    'Compact and partition arrays in place with read/write pointers and the Dutch-flag invariant; walk two sorted sequences together.',
    'Explain when two pointers fail (unsorted input, non-monotone conditions, needed indices) and when a hash map is the better tool.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'arrays': 'You need in-place array work: reversing with two indices moving inwards, and the read/write pointer that compacts an array in one pass (move zeroes, remove element). This chapter generalises both.',
    'sorting-fundamentals': 'You need the "sort first" pattern: sorting costs $O(n log n)$, loses the original indices unless you keep them, and turns many pair questions into questions about order.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You have a gift card for exactly 10 and a shelf of books sorted by price: 1, 3, 4, 6, 8, 11. You want two books that use the card exactly. Trying every pair means 15 checks. Instead, put your left hand on the cheapest book and your right hand on the most expensive. 1 + 11 = 12 is too much, and since 1 is the cheapest book there is, the 11 cannot be part of any answer: move the right hand down. 1 + 8 = 9 is too little, and since 8 is now the most expensive book still in play, the 1 cannot be part of any answer: move the left hand up. Each comparison throws away one book for good.' },
    { t: 'p', text: 'That is the **two-pointer** technique: two indices that move through an array (or two arrays) according to a rule, so that every step rules out many candidates at once. It turns many $O(n²)$ pair searches into $O(n)$ scans with $O(1)$ extra space. The rule is never arbitrary: each move needs a reason why the candidates it discards cannot contain the answer, and that reason is what makes the code correct.' },
    { t: 'predict', prompt: 'On the sorted prices `[1, 3, 4, 6, 8, 11]` with target 10, how many sums does the left/right-hand method compute before it finds the pair?', accept: ['5', 'five'], placeholder: 'a number', explain: '**5**: 1 + 11 = 12 (right down), 1 + 8 = 9 (left up), 3 + 8 = 11 (right down), 3 + 6 = 9 (left up), 4 + 6 = 10 (found). The brute force checks up to $6 · 5 / 2 = 15$ pairs. In general the scan computes at most $n − 1$ sums.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'families', title: 'Three families of two-pointer loops', label: 'essential',
      blocks: [
        { t: 'p', text: 'A brute-force pair search examines all $n(n − 1)/2$ pairs. A two-pointer loop keeps two indices and, at each step, moves one of them by one position, so it takes at most about $n$ steps (or $n + m$ for two arrays). That is only correct if the move never skips an answer, which is why every two-pointer algorithm comes with an invariant.' },
        { t: 'table', head: ['family', 'pointers', 'typical invariant', 'examples'], rows: [
          ['opposite ends', '`l = 0`, `r = n − 1`, move inwards', 'any answer lies inside `[l, r]`', 'pair sum in sorted array, palindrome, container, rain water, Hoare partition'],
          ['same direction', 'reader `r` and writer `w`, both move right, `w ≤ r`', '`a[:w]` is the answer for `a[:r]`', 'remove duplicates, move zeroes, Lomuto partition, Dutch flag'],
          ['one per sequence', '`i` in `a`, `j` in `b`', 'the output so far is correct for `a[:i]`, `b[:j]`', 'merge, intersection, is-subsequence, backspace compare'],
        ], caption: 'A fourth family, a **window** whose two ends both move right with a condition on what lies between them, gets its own chapter ([Sliding Window](#sliding-window)). Pointers that move at different speeds through a linked list are [Fast and Slow Pointers](#fast-slow-pointers).' },
      ],
    },
    {
      id: 'opposite', title: 'Opposite ends: why discarding is safe', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem:** in a sorted array `a` (non-decreasing), find indices $i < j$ with `a[i] + a[j] == t`. Start with `l = 0`, `r = n − 1` and compare `s = a[l] + a[r]` with $t$ (listing 1):' },
        { t: 'list', items: [
          '$s = t$: found.',
          '$s < t$: move `l` right. Pairing `a[l]` with any other remaining item gives at most `a[l] + a[r]`, which is too small.',
          '$s > t$: move `r` left. Pairing `a[r]` with any other remaining item gives at least `a[l] + a[r]`, which is too big.',
        ] },
        { t: 'figure', diagram: SUMS([[0, 5], [0, 4], [1, 4], [1, 3], [2, 3]]), caption: 'All pair sums of `[1, 3, 4, 6, 8, 11]` (row $i$, column $j$, only $i < j$). Rows increase to the right and columns increase downwards because the array is sorted. Starting in the top-right corner (12), each comparison with $t = 10$ deletes a whole row (too small: everything to its left is smaller) or a whole column (too big: everything below is bigger). The highlighted path visits 5 of the 15 cells and ends on 10.' },
        { t: 'callout', tone: 'proof', title: 'The elimination argument', blocks: [
          { t: 'p', text: '**Invariant:** if a solution pair exists, there is one with both indices in `[l, r]`. It holds at the start (`[0, n − 1]` is everything). Suppose $s < t$. For every $j$ with $l < j ≤ r$, `a[l] + a[j] ≤ a[l] + a[r] < t` because `a[j] ≤ a[r]` (sorted). So no solution inside `[l, r]` uses index $l$, and moving to `[l + 1, r]` keeps the invariant. The case $s > t$ is symmetric: `a[i] + a[r] ≥ a[l] + a[r] > t` for every $i ≥ l$. **Termination:** `r − l` drops by one each step, so after at most $n − 1$ steps either a pair is found or `l == r`, and then `[l, r]` contains no pair at all, so by the invariant no solution exists. ∎' },
        ] },
        { t: 'p', text: '**Counting in bulk.** To count pairs with `a[i] + a[j] < t`, use the same argument the other way round: when `a[l] + a[r] < t`, every `j` in `l + 1 … r` also works with `l`, so add `r − l` at once and move `l` (listing 2). This is how two pointers count up to $n²$ pairs in $O(n)$ steps; the mastery challenge uses it to count triangles.' },
        { t: 'p', text: 'Not every opposite-ends loop needs sorting. A **palindrome** check compares `s[l]` with `s[r]` because the definition pairs position $i$ with position $n − 1 − i$; the justification is symmetry, not order ([Strings](#strings)). Reversing an array in place is the same loop with a swap.' },
        { t: 'table', head: ['sorted pair sum, $10⁶$ items, no pair exists', 'time', 'extra space'], rows: [
          ['two pointers (listing 1)', '0.43 s', '$O(1)$'],
          ['hash set, look up then insert', '0.55 s', '$O(n)$, about 34 MB'],
          ['binary search for each complement', '$O(n log n)$', '$O(1)$'],
        ], caption: 'Measured in CPython. On data that is already sorted, two pointers win on both time and space. On unsorted data the sort costs $O(n log n)$ first, and the hash set ($O(n)$ expected) becomes the faster choice unless memory is tight.' },
      ],
    },
    {
      id: 'k-sum', title: '3Sum, deduplication and k-sum', label: 'essential',
      blocks: [
        { t: 'p', text: '**3Sum:** find all distinct triplets of values $(x, y, z)$ at three different indices with $x + y + z = 0$. Sort the array; for each index `i`, the problem "find `l < r` after `i` with `a[l] + a[r] = −a[i]`" is the pair-sum scan on `a[i + 1:]`. That is $n$ scans of $O(n)$: $O(n²)$ time after an $O(n log n)$ sort, and $O(1)$ extra space besides the output (listing 3).' },
        { t: 'p', text: '**Distinct triplets** are the subtle part. The array may contain many equal values, and the same value triplet must be reported once. Two skips achieve this:' },
        { t: 'list', items: [
          '**Skip equal first items:** if `a[i] == a[i − 1]`, skip `i`. Every triplet starting with this value was already found when `i − 1` was the first item, because the scan from `i − 1` sees a superset of the items.',
          '**After a match, skip equal second items:** move `l` and `r` inwards, then advance `l` while `a[l] == a[l − 1]`. A second match with the same `a[l]` would need the same `a[r]` (the sum is fixed), so it would be the same triplet.',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Skipping in the wrong direction loses answers', blocks: [
          { t: 'p', text: 'Writing the first skip as "skip `i` if `a[i] == a[i + 1]`" looks equivalent, but it skips the **first** of the equal values, whose scan is the one that sees both copies. On `[-1, -1, 2]` it skips index 0, and the scan from index 1 sees only `[2]`: the triplet $(−1, −1, 2)$ is lost. Comparing with the previous item keeps the first copy and its larger range.' },
        ] },
        { t: 'table', head: ['3Sum on random integers', '$n = 300$', '$n = 600$', '$n = 2000$', '$n = 4000$'], rows: [
          ['brute force, three loops, $O(n³)$', '0.63 s', '5.28 s', '—', '—'],
          ['sort + two pointers, $O(n²)$', '0.006 s', '0.029 s', '0.32 s', '1.45 s'],
          ['sort + hash set per first item, $O(n²)$ expected', '0.010 s', '0.045 s', '0.64 s', '2.32 s'],
        ], caption: 'Measured in CPython. Doubling $n$ multiplies the brute force by about 8 and the $O(n²)$ methods by about 4. The two $O(n²)$ methods differ by a constant factor: the two-pointer scan does integer comparisons, the hash version hashes and allocates.' },
        { t: 'p', text: '**k-sum:** fix the first $k − 2$ items with nested loops and finish with a two-pointer scan: $O(n^(k−1))$. For $k = 4$ with all solutions, that is $O(n³)$; when only a count is needed, meet in the middle with a hash map gives $O(n²)$ ([Hash Map Patterns](#hash-map-patterns)).' },
        { t: 'callout', tone: 'note', title: 'Is O(n²) optimal for 3Sum? [Advanced/Optional]', blocks: [
          { t: 'p', text: 'Nobody knows an algorithm that is $O(n^(2 − ε))$ for any fixed $ε > 0$; the best known algorithms shave only logarithmic factors. The **3SUM conjecture** says none exists, and many geometry problems (are three points collinear? does one polygon fit through a gap?) are proved "3SUM-hard": a fast algorithm for them would give a fast 3Sum. In an interview, $O(n²)$ is the expected answer.' },
        ] },
      ],
    },
    {
      id: 'greedy-moves', title: 'Opposite ends without a target: container and rain water', label: 'essential',
      blocks: [
        { t: 'p', text: '**Container with most water:** vertical lines of heights `h[0 … n − 1]` stand at positions $0 … n − 1$. Two lines and the x-axis form a container holding $(r − l) · min(h[l], h[r])$. Find the maximum. There is no target to compare with, but the elimination argument still works (listing 4):' },
        { t: 'callout', tone: 'proof', title: 'Move the shorter line', blocks: [
          { t: 'p', text: 'Suppose `h[l] ≤ h[r]`. Every other container that uses line $l$ with a partner $j$ inside the range has $l < j < r$: its width $j − l$ is less than $r − l$, and its height $min(h[l], h[j]) ≤ h[l] = min(h[l], h[r])$. So its area is at most the area of $(l, r)$, which we have just measured. Line $l$ can therefore be discarded without losing the maximum. Moving the **taller** line instead could discard the optimum: in `[1, 8, 6, 2, 5, 4, 8, 3, 7]` the best container uses the lines of heights 8 and 7 (area 49), and moving `r` away from 7 at the first step would lose it. ∎' },
        ] },
        { t: 'p', text: '**Trapping rain water** (practice problem 5) uses the same shape. The water above position $i$ is $min(Lᵢ, Rᵢ) − h[i]$, where $Lᵢ$ and $Rᵢ$ are the tallest bars at or left of $i$ and at or right of $i$. Two pointers keep `lmax` (tallest bar seen from the left) and `rmax` (from the right); whenever `lmax ≤ rmax`, the true $Rₗ$ (tallest bar at or right of `l`) is at least `rmax`, so the level at `l` is already decided by `lmax` and position `l` can be settled and passed. The precomputed version needs two extra arrays; the two-pointer version needs $O(1)$ extra space.' },
      ],
    },
    {
      id: 'same-direction', title: 'Same direction: a reader and a writer', label: 'essential',
      blocks: [
        { t: 'p', text: 'To filter an array **in place**, let a reader `r` visit every item and a writer `w` mark the end of the kept part. **Invariant:** `a[:w]` is exactly the output for the input `a[:r]`, in order. Each item the reader accepts is copied to `a[w]` and `w` moves on. Since `w ≤ r` always, the writer never overwrites an item the reader has not seen. One pass, $O(1)$ extra space, and the kept items keep their order (it is **stable**).' },
        { t: 'p', text: '**Remove duplicates from a sorted array, keeping at most $k$ copies** (listing 5): accept `a[r]` if `w < k` or `a[r] != a[w − k]`. The kept part is sorted, so if `a[r]` equals `a[w − k]`, then `a[w − k] … a[w − 1]` are all equal to `a[r]`: $k$ copies are already kept. With $k = 1$ this is the classic "remove duplicates".' },
        { t: 'h', text: 'Partitions are two-pointer loops' },
        { t: 'list', items: [
          '**Lomuto partition** ([Quick Sort and Quickselect](#quick-sort)) is the same-direction form: items smaller than the pivot are swapped to the writer\'s position. Swapping instead of copying keeps the other items, but loses stability.',
          '**Hoare partition** is the opposite-ends form: `l` stops at an item that belongs on the right, `r` at one that belongs on the left, and they swap.',
          '**Dutch national flag** (three-way partition, listing 6) uses three pointers. Invariant: `a[:lo]` are 0s, `a[lo:mid]` are 1s, `a[mid:hi + 1]` are not yet examined, `a[hi + 1:]` are 2s. Each step examines `a[mid]` and shrinks the unexamined part by one, so it ends after $n$ steps.',
        ] },
        { t: 'figure', diagram: A([0, 0, 1, 1, '?', '?', '?', 2], [4], { lo: 2, mid: 4, hi: 6 }), caption: 'The Dutch-flag invariant in the middle of a run: 0s before `lo`, 1s from `lo` to `mid − 1`, unexamined items from `mid` to `hi`, 2s after `hi`. A 2 at `mid` is swapped with `a[hi]` and `hi` moves left, but `mid` stays, because the item that arrives from `hi` has not been examined yet.' },
      ],
    },
    {
      id: 'two-sequences', title: 'One pointer per sequence', label: 'essential',
      blocks: [
        { t: 'p', text: 'With two sorted sequences, one pointer in each walks forward and the smaller current item decides which pointer moves. That is the **merge** of [Merge Sort](#merge-sort), and the same loop gives the intersection (move the smaller; on equal items, output and move both: practice problem 2), the union and the difference of sorted lists in $O(n + m)$. Databases call it a **sort-merge join**.' },
        { t: 'p', text: '**Is `s` a subsequence of `t`?** (coding exercise 2) Walk `t` with `j`; whenever `t[j] == s[i]`, advance `i`. Matching each character of `s` at the **earliest** possible position is safe: if any embedding of `s` exists, the greedy one exists too, because matching earlier leaves at least as much of `t` for the rest of `s`.' },
        { t: 'p', text: '**Backspace compare** (listing 7): `#` deletes the previous character; are the two typed strings equal? Building both results costs $O(n + m)$ space. Scanning **from the end** needs none: walking right to left, a `#` means "skip the next real character", so keep a skip count, find the next character that survives in each string, and compare them. Reading in the direction in which the information is complete is a recurring two-pointer trick.' },
      ],
    },
    {
      id: 'when-not', title: 'When two pointers fail, and the alternatives', label: 'essential',
      blocks: [
        { t: 'p', text: 'The converging scan relies on one fact: moving a pointer changes the quantity in a **known direction** (moving `l` right never decreases the sum). Without that monotonicity, discarding is not safe.' },
        { t: 'callout', tone: 'counterexample', title: 'Three ways to break it', blocks: [
          { t: 'list', items: [
            '**Unsorted input.** `[3, 1, 2]` with target 3: 3 + 2 = 5 (move `r`), 3 + 1 = 4 (move `r`), `l == r`: "no pair". But $1 + 2 = 3$ at indices 1 and 2. Sort first, or use a hash map.',
            '**A condition that is not monotone.** Pair with product 5 in the sorted `[-5, -1, 2, 3]`: −5 · 3 = −15 (too small, move `l`), −1 · 3 = −3 (move `l`), 2 · 3 = 6 (too big, move `r`), done: "no pair". But $(−5) · (−1) = 5$. With negative numbers, a larger factor can make the product smaller.',
            '**Answers that need original indices.** Sorting reorders the array, so the indices a two-pointer scan returns are positions in the sorted copy. Sort `(value, index)` pairs, or use a hash map, when the problem asks for the original positions (classic two sum).',
          ] },
        ] },
        { t: 'table', head: ['', 'hash map', 'sort + two pointers'], rows: [
          ['time for pair sum', '$O(n)$ expected', '$O(n log n)$, or $O(n)$ if already sorted'],
          ['extra space', '$O(n)$', '$O(1)$ (plus the sort\'s)'],
          ['original indices', 'kept', 'lost unless stored'],
          ['closest / at most / count below', 'no', 'yes'],
          ['all distinct triplets (3Sum)', '$O(n²)$ plus a set to deduplicate', '$O(n²)$, sorted output, no set'],
        ] },
        { t: 'p', text: '**Real uses:** merging sorted runs (external sorting, log-structured databases), sort-merge joins, `diff`-style comparison of sorted listings, deduplicating sorted streams, partitioning in quick sort, and copying garbage collectors (Cheney\'s algorithm keeps a scan pointer chasing a free pointer through the new memory region).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([1, 3, 4, 6, 8, 11], [2, 3], { l: 2, r: 3 }), caption: 'Pair sum with target 10 on `[1, 3, 4, 6, 8, 11]`, at the last step: `l` and `r` have converged on 4 + 6 = 10. The interactive array-pointers visualizer arrives with the other visualizers; these figures are static.' },
    { diagram: SUMS([[0, 5], [0, 4], [1, 4], [1, 3], [2, 3]]), caption: 'The same search as a walk through the sorted matrix of pair sums: start top-right, go left when the sum is too big, down when it is too small. At most $n − 1$ moves, because each removes a row or a column.' },
    { diagram: A([1, 1, 2, 2, 3, 3, 3, 3, 4], [0, 1, 2, 3, 4, 5], { w: 6, r: 8 }), caption: 'Keeping at most 2 copies of each value in `[1, 1, 1, 2, 2, 3, 3, 3, 4]` (listing 5), just before the last step. The kept part `a[:w]` (highlighted) is `[1, 1, 2, 2, 3, 3]`; positions 6 and 7 are leftovers. The reader is at 4, which differs from `a[w − 2] = 3`, so it is written at position 6 and the result is `[1, 1, 2, 2, 3, 3, 4]`.' },
  ],

  // F — code
  code: [
    {
      id: 'pair-sum', title: 'Pair with a given sum in a sorted array',
      code: `def pair_sum_sorted(a, target):
    """Indices (i, j), i < j, with a[i] + a[j] == target, or None. a is sorted."""
    l, r = 0, len(a) - 1
    while l < r:                       # two distinct indices remain
        s = a[l] + a[r]
        if s == target:
            return l, r
        if s < target:
            l += 1                     # a[l] is too small with every partner
        else:
            r -= 1                     # a[r] is too big with every partner
    return None

print(pair_sum_sorted([1, 3, 4, 6, 8, 11], 10))   # (2, 3)
print(pair_sum_sorted([1, 3, 4, 6, 8, 11], 2))    # None`,
      walkthrough: [
        { lines: [3, 4], text: '`[l, r]` is the range that may still contain an answer. `l < r`, not `l <= r`: with `l == r` the "pair" would use one item twice.' },
        { lines: [8, 9], text: '`a[l] + a[j] ≤ a[l] + a[r] < target` for every `j ≤ r`, so index `l` is in no remaining solution: discard it.' },
        { lines: [10, 11], text: 'Symmetric: `a[i] + a[r] ≥ a[l] + a[r] > target` for every `i ≥ l`. Each iteration shrinks `r − l` by one: at most $n − 1$ iterations, $O(1)$ extra space.' },
      ],
      tests: [
        { input: 'pair_sum_sorted([], 5)', expected: 'None' },
        { input: 'pair_sum_sorted([5], 10)', expected: 'None' },
        { input: 'pair_sum_sorted([2, 2], 4)', expected: '(0, 1)' },
        { input: 'pair_sum_sorted([-3, 0, 1, 5], 2)', expected: '(0, 3)' },
      ],
    },
    {
      id: 'count-less', title: 'Count pairs with sum below a target, in bulk',
      code: `def count_pairs_less(nums, target):
    """Number of pairs i < j with nums[i] + nums[j] < target."""
    a = sorted(nums)
    l, r = 0, len(a) - 1
    count = 0
    while l < r:
        if a[l] + a[r] < target:
            count += r - l             # a[l] works with every a[l+1..r]
            l += 1
        else:
            r -= 1                     # a[r] is too big with every a[l..r-1]
    return count

print(count_pairs_less([-1, 1, 2, 3, 1], 2))   # 3: (-1,1), (-1,2), (-1,1)`,
      walkthrough: [
        { lines: [3, 3], text: 'Pairs of values do not depend on order, so sorting is allowed here; the answer is a count, not indices.' },
        { lines: [7, 9], text: 'If `a[l] + a[r] < target`, then `a[l] + a[j] ≤ a[l] + a[r]` for every `j` in `l + 1 … r`: all `r − l` pairs with first index `l` count. Then `l` is finished.' },
        { lines: [10, 11], text: 'Otherwise `a[r]` fails with `a[l]` and therefore with every larger `a[i]`: no pair with second index `r` remains. $O(n log n)$ for the sort, $O(n)$ for the scan.' },
      ],
      tests: [
        { input: 'count_pairs_less([], 0)', expected: '0' },
        { input: 'count_pairs_less([1, 1, 1], 3)', expected: '3' },
        { input: 'count_pairs_less([5, 6], 3)', expected: '0' },
        { input: 'count_pairs_less([-6, 2, 5, -2, -7, -1, 3], -2)', expected: '10' },
      ],
    },
    {
      id: 'three-sum', title: '3Sum: all distinct triplets with sum 0',
      code: `def three_sum(nums):
    a = sorted(nums)
    n, out = len(a), []
    for i in range(n - 2):
        if i > 0 and a[i] == a[i - 1]:
            continue                   # same first value: already done
        if a[i] > 0:
            break                      # three positives cannot sum to 0
        l, r = i + 1, n - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                out.append([a[i], a[l], a[r]])
                l += 1
                r -= 1
                while l < r and a[l] == a[l - 1]:
                    l += 1             # same second value: same triplet
    return out

print(three_sum([-1, 0, 1, 2, -1, -4]))   # [[-1, -1, 2], [-1, 0, 1]]`,
      walkthrough: [
        { lines: [2, 2], text: 'Sorting enables both the two-pointer scan and the deduplication, and it makes each triplet come out in non-decreasing order.' },
        { lines: [5, 6], text: 'Compare with the **previous** item: the first copy of a value runs the scan over the largest range, so later copies can only find triplets it already found.' },
        { lines: [7, 8], text: 'Sorted, so if the smallest of the three is positive the sum is positive, for this and every later `i`.' },
        { lines: [10, 15], text: 'Listing 1 with target `−a[i]` on `a[i + 1:]`: $O(n)$ per `i`, $O(n²)$ in all.' },
        { lines: [16, 21], text: 'After a match both pointers move (keeping either would need the other value to repeat, giving the same triplet). Skipping equal `a[l]` values prevents duplicates; `a[r]` needs no skip, because a new `a[l]` with the same sum forces a new `a[r]`.' },
      ],
      tests: [
        { input: 'three_sum([0, 0, 0, 0])', expected: '[[0, 0, 0]]' },
        { input: 'three_sum([0, 1, 1])', expected: '[]' },
        { input: 'three_sum([-1, -1, 2])', expected: '[[-1, -1, 2]]' },
        { input: 'three_sum([-2, 0, 1, 1, 2])', expected: '[[-2, 0, 2], [-2, 1, 1]]' },
      ],
    },
    {
      id: 'container', title: 'Container with most water',
      code: `def max_area(h):
    l, r = 0, len(h) - 1
    best = 0
    while l < r:
        best = max(best, (r - l) * min(h[l], h[r]))
        if h[l] <= h[r]:
            l += 1                     # line l cannot do better with anyone inside
        else:
            r -= 1
    return best

print(max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]))   # 49`,
      walkthrough: [
        { lines: [5, 5], text: 'Measure the current container: width times the shorter line.' },
        { lines: [6, 9], text: 'Every other container using the shorter line is narrower and no taller, so it is no better: discard the shorter line. On a tie, either may go; both are bounded by the same height.' },
      ],
      tests: [
        { input: 'max_area([1, 1])', expected: '1' },
        { input: 'max_area([4, 3, 2, 1, 4])', expected: '16' },
        { input: 'max_area([1, 2, 1])', expected: '2' },
      ],
    },
    {
      id: 'dedupe', title: 'Keep at most k copies of each value, in place',
      code: `def keep_at_most(a, k):
    """a is sorted. Rearranges a in place; returns w, the length of the result a[:w]."""
    w = 0
    for r in range(len(a)):
        if w < k or a[r] != a[w - k]:
            a[w] = a[r]                # accept: copy to the writer's slot
            w += 1
    return w

a = [1, 1, 1, 2, 2, 3, 3, 3, 4]
w = keep_at_most(a, 2)
print(w, a[:w])   # 7 [1, 1, 2, 2, 3, 3, 4]`,
      walkthrough: [
        { lines: [3, 4], text: 'Invariant: `a[:w]` is the correct result for the items `a[:r]` read so far. `w ≤ r`, so the write never destroys an unread item.' },
        { lines: [5, 5], text: 'The kept part is sorted and ends with its largest values. If `a[r] == a[w − k]`, the last $k$ kept items all equal `a[r]`, so this copy would be number $k + 1$: reject. Otherwise accept.' },
        { lines: [6, 7], text: 'Copy, not swap: the result is stable, and items after `w` are leftovers the caller ignores.' },
      ],
      tests: [
        { input: 'keep_at_most([], 2)', expected: '0' },
        { input: 'keep_at_most([1, 1, 1], 1)', expected: '1' },
        { input: 'keep_at_most([0, 0, 1, 1, 1, 1, 2, 3, 3], 2)', expected: '7' },
        { input: 'keep_at_most([1, 2, 3], 2)', expected: '3' },
      ],
    },
    {
      id: 'dutch-flag', title: 'Dutch national flag: sort 0s, 1s and 2s in one pass',
      code: `def sort_colors(a):
    lo, mid, hi = 0, 0, len(a) - 1
    while mid <= hi:                   # a[mid..hi] is still unexamined
        if a[mid] == 0:
            a[lo], a[mid] = a[mid], a[lo]
            lo += 1
            mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[hi] = a[hi], a[mid]
            hi -= 1                    # do not advance mid: a[mid] is new
    return a

print(sort_colors([2, 0, 2, 1, 1, 0]))   # [0, 0, 1, 1, 2, 2]`,
      walkthrough: [
        { lines: [2, 3], text: 'Invariant: `a[:lo]` = 0s, `a[lo:mid]` = 1s, `a[mid:hi + 1]` unexamined, `a[hi + 1:]` = 2s. Initially everything is unexamined.' },
        { lines: [4, 7], text: 'A 0 swaps with the first 1 (at `lo`), or with itself when there are no 1s yet. The item that comes back to `mid` is a 1 (or the same 0), already examined, so `mid` advances.' },
        { lines: [10, 12], text: 'A 2 goes to the end. The item swapped in from `hi` has not been examined, so `mid` stays. Each step shrinks `hi − mid` by one: exactly $n$ steps, $O(1)$ space. Not stable.' },
      ],
      tests: [
        { input: 'sort_colors([])', expected: '[]' },
        { input: 'sort_colors([2, 2, 0])', expected: '[0, 2, 2]' },
        { input: 'sort_colors([1, 0, 1, 2, 0, 1])', expected: '[0, 0, 1, 1, 1, 2]' },
      ],
    },
    {
      id: 'backspace', title: 'Backspace compare from the end, in O(1) space',
      code: `def next_char(s, i):
    """Index of the last character of s[:i + 1] that survives the backspaces, or -1."""
    skip = 0
    while i >= 0:
        if s[i] == '#':
            skip += 1
        elif skip > 0:
            skip -= 1                  # deleted by a later '#'
        else:
            return i
        i -= 1
    return -1

def backspace_equal(s, t):
    i, j = len(s) - 1, len(t) - 1
    while True:
        i, j = next_char(s, i), next_char(t, j)
        if i < 0 or j < 0:
            return i < 0 and j < 0     # equal only if both are used up
        if s[i] != t[j]:
            return False
        i, j = i - 1, j - 1

print(backspace_equal('ab#c', 'ad#c'))   # True: both are "ac"
print(backspace_equal('a#c', 'b'))       # False`,
      walkthrough: [
        { lines: [3, 11], text: 'Reading right to left, a `#` is seen **before** the characters it deletes, so a counter of pending deletions is all the state needed.' },
        { lines: [16, 19], text: 'Find the next surviving character in each string. If either string has none left, they are equal only if both have none.' },
        { lines: [20, 22], text: 'Compare and step past. Every index of each string is visited once across all calls: $O(n + m)$ time, $O(1)$ space.' },
      ],
      tests: [
        { input: "backspace_equal('ab##', 'c#d#')", expected: 'True' },
        { input: "backspace_equal('a##c', '#a#c')", expected: 'True' },
        { input: "backspace_equal('', '#')", expected: 'True' },
        { input: "backspace_equal('xy#z', 'xzz#')", expected: 'True' },
        { input: "backspace_equal('bxj##tw', 'bxo#j##tw')", expected: 'True' },
        { input: "backspace_equal('a', 'aa#a')", expected: 'False' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'pair sum / count pairs on a sorted array', best: '$O(1)$', average: '$O(n)$', worst: '$O(n)$', space: '$O(1)$', why: 'Each step shrinks `r − l` by one, so at most $n − 1$ steps; the best case finds the pair at once. Add $O(n log n)$ if the input must be sorted first.' },
      { operation: '3Sum (all distinct triplets)', worst: '$O(n²)$', space: '$O(1)$ beyond the sort and the output', why: '$n$ scans of $O(n)$ after an $O(n log n)$ sort; the skips only shorten scans.' },
      { operation: 'k-sum by nesting', worst: '$O(n^(k−1))$', space: '$O(k)$ beyond the output', why: '$k − 2$ nested loops around one linear scan.' },
      { operation: 'container / rain water', worst: '$O(n)$', space: '$O(1)$', why: 'One pointer moves per step; each position is settled once.' },
      { operation: 'read/write compaction, Dutch flag', worst: '$O(n)$', space: '$O(1)$', why: 'The reader visits each item once (Dutch flag: `hi − mid` shrinks by one per step).' },
      { operation: 'merge / intersect two sorted sequences', worst: '$O(n + m)$', space: '$O(1)$ beyond the output', why: 'Each step advances at least one pointer.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Two pointers usually beat hashing by a constant factor (no hashing, no allocation, sequential memory access): measured 0.43 s against 0.55 s for a pair search over $10⁶$ sorted items, and 1.45 s against 2.32 s for 3Sum at $n = 4000$. When the input is unsorted, the $O(n log n)$ sort is the real cost; in Python it is cheap because `sorted` runs in C, so "sort, then two pointers" is often the fastest Python solution even when a hash map has the better Big-O.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Pair sum, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Find two items with sum 10 in the sorted `[1, 3, 4, 6, 8, 11]` (listing 1).' }],
      steps: [
        { text: '`l = 0`, `r = 5`: 1 + 11 = 12 > 10. Every pair with 11 is at least 12: discard 11, `r = 4`.', state: A([1, 3, 4, 6, 8, 11], [0, 5], { l: 0, r: 5 }) },
        { text: '1 + 8 = 9 < 10. Every pair with 1 among the remaining items is at most 9: discard 1, `l = 1`.', state: A([1, 3, 4, 6, 8, 11], [0, 4], { l: 0, r: 4 }) },
        { text: '3 + 8 = 11 > 10: discard 8, `r = 3`. Then 3 + 6 = 9 < 10: discard 3, `l = 2`.', state: A([1, 3, 4, 6, 8, 11], [1, 3], { l: 1, r: 3 }) },
        { text: '4 + 6 = 10: return `(2, 3)`. Five sums instead of up to fifteen, and every discarded item was proved useless at the moment it was discarded.', state: A([1, 3, 4, 6, 8, 11], [2, 3], { l: 2, r: 3 }) },
      ],
      takeaway: 'Each comparison removes one item from consideration, with a one-line reason; the reasons together are the correctness proof.',
    },
    {
      title: 'Compaction with a reader and a writer', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 5 with $k = 2$ on `[1, 1, 1, 2, 2, 3]` and track `w` and the array.' }],
      steps: [
        { text: '`r = 0, 1`: `w < 2`, accept both 1s. `a[:2] = [1, 1]`, `w = 2`.' },
        { text: '`r = 2`: `a[2] = 1 == a[w − 2] = a[0] = 1`: two 1s are kept already, reject.' },
        { text: '`r = 3`: `a[3] = 2 ≠ a[0] = 1`: accept, `a[2] = 2`, `w = 3`. `r = 4`: `2 ≠ a[1] = 1`: accept, `a[3] = 2`, `w = 4`.' },
        { text: '`r = 5`: `3 ≠ a[2] = 2`: accept, `a[4] = 3`, `w = 5`. Result `a[:5] = [1, 1, 2, 2, 3]`. Note that `a[w − k]` is read from the **kept** part, which the writer has already overwritten. Comparing with the input neighbour `a[r − k]` instead is wrong exactly because of those overwrites: on `[0, 0, 0, 1, 1]` the first 1 is written over `a[2]`, so at `r = 4` the test `a[4] != a[2]` sees 1 = 1 and rejects the second 1, returning `[0, 0, 1]`.', state: A([1, 1, 2, 2, 3, 3], [0, 1, 2, 3, 4], { w: 5 }) },
      ],
      takeaway: 'The writer\'s side is the output; decisions must be made against the output, not against the input.',
    },
    {
      title: '3Sum with duplicates', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 3 on `[-1, 0, 1, 2, -1, -4]`.' }],
      steps: [
        { text: '**Sort:** `[-4, -1, -1, 0, 1, 2]`. `i = 0` (−4): need `a[l] + a[r] = 4` in `[-1, -1, 0, 1, 2]`; the largest pair is 1 + 2 = 3 < 4, so `l` walks up to `r`: nothing.', state: A([-4, -1, -1, 0, 1, 2], [0], { i: 0 }) },
        { text: '`i = 1` (−1): need 1 in `[-1, 0, 1, 2]`. `l = 2, r = 5`: −1 + 2 = 1: **found** `[-1, -1, 2]`. Move both: `l = 3, r = 4`: 0 + 1 = 1: **found** `[-1, 0, 1]`. Move both: `l = 4 > r = 3`, done.', state: A([-4, -1, -1, 0, 1, 2], [1, 2, 5], { i: 1, l: 2, r: 5 }) },
        { text: '`i = 2` (−1 again): equal to `a[1]`, **skipped**. Its scan would see `[0, 1, 2]` and find `[-1, 0, 1]` a second time.' },
        { text: '`i = 3` (0): need 0 in `[1, 2]`: 1 + 2 = 3 > 0, `r` moves, done. `range(n − 2)` makes `i = 3` the last start. Result: `[[-1, -1, 2], [-1, 0, 1]]`.' },
      ],
      takeaway: 'Sorted order makes duplicates adjacent, so "skip a value equal to the previous one" at each level removes repeated triplets without a set.',
    },
    {
      title: 'Container with most water: the moves and the proof', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 4 on `h = [1, 8, 6, 2, 5, 4, 8, 3, 7]` and explain why the optimum is never discarded.' }],
      steps: [
        { text: '`(0, 8)`: width 8, height 1: area 8. `h[0] = 1` is shorter: every container with line 0 is at most 1 high and narrower, so discard it. `l = 1`.', state: A([1, 8, 6, 2, 5, 4, 8, 3, 7], [0, 8], { l: 0, r: 8 }) },
        { text: '`(1, 8)`: width 7, height 7: **area 49**. `h[8] = 7 < 8`: discard line 8. `(1, 7)`: 6 · 3 = 18, discard 7. `(1, 6)`: 5 · 8 = 40; tie at 8, discard `l` (line 1).', state: A([1, 8, 6, 2, 5, 4, 8, 3, 7], [1, 8], { l: 1, r: 8 }) },
        { text: '`(2, 6)`: 4 · 6 = 24, discard 2. `(3, 6)`: 3 · 2 = 6, discard 3. `(4, 6)`: 2 · 5 = 10, discard 4. `(5, 6)`: 1 · 4 = 4, discard 5. `l == r`: stop. Maximum **49**.' },
        { text: '**Why the optimum is never lost:** the optimal pair $(1, 8)$ was measured at the second step. In general, look at the first step that discards a line of an optimal pair. At that moment the pointers are at that line and some partner, and the dominance argument says every container using the discarded line inside the range is no larger than the one being measured. So the optimum is no larger than a measured container, and `best` holds the maximum.' },
      ],
      takeaway: 'Without a target, a two-pointer move needs a dominance argument: every discarded container is no better than one already measured.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Converging on unsorted input', blocks: [
      { t: 'p', text: '`[3, 1, 2]` with target 3 returns "no pair" although $1 + 2 = 3$. The discard step assumes `a[j] ≤ a[r]` for every remaining `j`, which only sorting guarantees. Sort first (and keep indices if you need them) or use a hash map.' },
    ] },
    { kind: 'mistake', title: 'Deduplicating 3Sum against the next item', blocks: [
      { t: 'p', text: '`if a[i] == a[i + 1]: continue` skips the first copy, whose scan is the only one that sees both copies: `[-1, -1, 2]` loses $(−1, −1, 2)$. Compare with `a[i − 1]`. After a match, skip equal `a[l]` values only after moving `l` past the match.' },
    ] },
    { kind: 'mistake', title: 'Comparing against the input instead of the output', blocks: [
      { t: 'p', text: 'In read/write loops, test against what the writer has kept (`a[w − k]`), not against neighbours in the original input (`a[r − k]`), which may have been rejected. Because the writer overwrites slots as it goes, `a[r − k]` may no longer hold the input value: with `[0, 0, 0, 1, 1]` and $k = 2$ the wrong test returns `[0, 0, 1]`, dropping a 1 that should be kept.' },
    ] },
    { kind: 'misconception', title: '"Two pointers only works on sorted arrays"', blocks: [
      { t: 'p', text: 'Sortedness is one source of monotonicity. Palindromes (symmetry), container with most water (a dominance argument), backspace compare (reading in the right direction) and Dutch flag (an invariant on regions) need no sorted input. What every version needs is a reason why a move cannot skip an answer.' },
    ] },
    { kind: 'edge-case', title: 'Equal pointers, empty arrays and repeated values', blocks: [
      { t: 'list', items: [
        '`while l < r` for pairs of distinct indices; `while l <= r` when the middle item must be processed too (rain water, Dutch flag uses `mid <= hi`).',
        'Empty input: `r = −1`, and the loop must not run.',
        'All equal values: pair sum `[2, 2, 2]`, target 4 returns `(0, 2)`; 3Sum `[0, 0, 0, 0]` must return one triplet.',
        'Non-monotone conditions (products with negatives, absolute values) break the discard rule.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Claiming O(n) and forgetting the sort', blocks: [
      { t: 'p', text: 'If the input is not already sorted, "sort, then two pointers" is $O(n log n)$, and the sort may need $O(n)$ space (Python\'s Timsort does). Say both, and compare with the hash map: $O(n)$ expected time, $O(n)$ space, indices kept.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'two-pointers', note: 'The chapter\'s pattern. Signals: sorted input; pairs or triplets with a sum or difference; "in place" with $O(1)$ extra space; palindromes; merging or comparing two sequences; partitioning.' },
    { pattern: 'sorting', note: 'Sorting first creates the monotonicity the converging scan needs, at $O(n log n)$; keep `(value, index)` pairs when the answer needs positions.' },
    { pattern: 'sliding-window', note: 'Same-direction pointers with a condition on the items **between** them form a window ([Sliding Window](#sliding-window)).' },
    { pattern: 'hash-counting', note: 'The alternative for exact pair matches on unsorted data, $O(n)$ expected time but $O(n)$ space ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'fast-slow', note: 'Two pointers at different speeds through a linked list or a sequence: cycles, middles ([Fast and Slow Pointers](#fast-slow-pointers)).' },
    { pattern: 'greedy', note: 'Boats to save people and container with most water are greedy choices made with two pointers; the proofs are exchange and dominance arguments ([Greedy](#greedy)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'two-pointers/valid-palindrome', title: 'Valid palindrome, ignoring punctuation and case', level: 'beginner', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Given a string `s`, return `True` if it reads the same forwards and backwards after keeping only letters and digits and ignoring case.' }],
      examples: [
        { input: 's = "A man, a plan, a canal: Panama"', output: 'True' },
        { input: 's = "race a car"', output: 'False' },
        { input: 's = " "', output: 'True', explanation: 'Nothing is left, and the empty string is a palindrome.' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 2 × 10⁵$', 'printable ASCII'],
      hints: [
        'Building a cleaned copy and comparing it with its reverse works, with $O(n)$ extra space.',
        'Compare from both ends instead, skipping characters that do not count.',
        'Skip with inner loops that also check `l < r`.',
      ],
      bruteForce: {
        idea: 'Clean, lowercase, compare with the reverse.',
        code: `def is_palindrome(s):
    clean = [ch.lower() for ch in s if ch.isalnum()]
    return clean == clean[::-1]`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two pointers from both ends, skipping non-alphanumeric characters.',
        code: `def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum():
            l += 1
        while l < r and not s[r].isalnum():
            r -= 1
        if s[l].lower() != s[r].lower():
            return False
        l, r = l + 1, r - 1
    return True`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $c$ be the cleaned string. It is a palindrome iff `c[i] == c[m − 1 − i]` for every $i$, where $m$ = `len(c)`. **Invariant:** the characters of $c$ before `s[l]` have been matched with the characters of $c$ after `s[r]`, in mirror order. The skip loops move `l` and `r` to the next characters that belong to $c$, which are exactly the next mirror pair; comparing them (lowercased) checks one more pair. When `l ≥ r`, at most one counted character remains in the middle, which mirrors itself. The `l < r` guards stop the skips from crossing, so a string with no letters at all returns `True`.' },
      ],
      tests: [
        { input: "is_palindrome('A man, a plan, a canal: Panama')", expected: 'True' },
        { input: "is_palindrome('race a car')", expected: 'False' },
        { input: "is_palindrome(' ')", expected: 'True' },
        { input: "is_palindrome('0P')", expected: 'False' },
        { input: "is_palindrome('.,a,.')", expected: 'True' },
      ],
    },
    {
      id: 'two-pointers/sorted-intersection', title: 'Intersection of two sorted arrays, with multiplicity', level: 'easy', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Given two arrays sorted in non-decreasing order, return their intersection as a sorted list: each value appears as many times as it occurs in **both** arrays (the smaller of its two counts).' }],
      examples: [
        { input: 'a = [1, 2, 2, 3, 5], b = [2, 2, 2, 5, 7]', output: '[2, 2, 5]' },
        { input: 'a = [1, 1], b = [2]', output: '[]' },
      ],
      constraints: ['$0 ≤ len(a), len(b) ≤ 10⁵$', 'both arrays sorted'],
      hints: [
        'Removing each matched item from a list is $O(m)$ per item.',
        'Compare the two current items: the smaller one cannot appear later in the other array.',
        'On equal items, output one and advance both pointers.',
      ],
      bruteForce: {
        idea: 'For each item of `a`, find and remove a copy in a list copy of `b`.',
        code: `def intersect_sorted(a, b):
    rest = list(b)
    out = []
    for x in a:
        if x in rest:                  # O(m) search
            rest.remove(x)             # O(m) removal
            out.append(x)
    return out`,
        time: '$O(n · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'One pointer per array; the smaller item advances.',
        code: `def intersect_sorted(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1                     # a[i] is smaller than everything left in b
        elif a[i] > b[j]:
            j += 1
        else:
            out.append(a[i])           # one matched pair of copies
            i += 1
            j += 1
    return out`,
        time: '$O(n + m)$', space: '$O(1)$ beyond the output',
      },
      whyItWorks: [
        { t: 'p', text: 'If `a[i] < b[j]`, then `a[i]` is smaller than every remaining item of `b` (sorted), so it has no unmatched partner left: discarding it is safe. Symmetrically for `b[j]`. On equality, matching these two copies is safe: copies of the same value are interchangeable, so pairing the current ones loses nothing. Each value $v$ is therefore output once per pair of copies until one array runs out of $v$: as many times as the smaller of its counts in `a` and `b`, in sorted order because both pointers only move forward.' },
      ],
      tests: [
        { input: 'intersect_sorted([1, 2, 2, 3, 5], [2, 2, 2, 5, 7])', expected: '[2, 2, 5]' },
        { input: 'intersect_sorted([1, 1], [2])', expected: '[]' },
        { input: 'intersect_sorted([], [1])', expected: '[]' },
        { input: 'intersect_sorted([4, 4, 4], [4, 4])', expected: '[4, 4]' },
      ],
    },
    {
      id: 'two-pointers/three-sum-closest', title: '3Sum closest', level: 'medium', patterns: ['two-pointers', 'sorting'],
      statement: [{ t: 'p', text: 'Given integers `nums` ($n ≥ 3$) and a `target`, return the sum of three items at different indices that is closest to `target`. Assume the closest sum is unique.' }],
      examples: [
        { input: 'nums = [-1, 2, 1, -4], target = 1', output: '2', explanation: '$−1 + 2 + 1 = 2$.' },
        { input: 'nums = [0, 0, 0], target = 1', output: '0' },
      ],
      constraints: ['$3 ≤ n ≤ 500$', '$−1000 ≤ nums[i] ≤ 1000$', '$−10⁴ ≤ target ≤ 10⁴$'],
      hints: [
        '"Closest" is an order question: a hash map cannot help, but sorting can.',
        'Fix the smallest item `a[i]`; the remaining question is a pair with sum closest to `target − a[i]`.',
        'Move `l` up when the sum is too small and `r` down when it is too big, recording the best sum seen.',
      ],
      bruteForce: {
        idea: 'Every triple.',
        code: `def three_sum_closest(nums, target):
    n = len(nums)
    best = None
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                s = nums[i] + nums[j] + nums[k]
                if best is None or abs(s - target) < abs(best - target):
                    best = s
    return best`,
        time: '$O(n³)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sort; for each `i`, a converging scan that records the closest sum.',
        code: `def three_sum_closest(nums, target):
    a = sorted(nums)
    n = len(a)
    best = a[0] + a[1] + a[2]
    for i in range(n - 2):
        l, r = i + 1, n - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if abs(s - target) < abs(best - target):
                best = s
            if s < target:
                l += 1
            elif s > target:
                r -= 1
            else:
                return s               # cannot get closer than exact
    return best`,
        time: '$O(n²)$', space: '$O(1)$ beyond the sort',
      },
      whyItWorks: [
        { t: 'p', text: 'Fix `i` and consider the triples `(i, l, r)` with `l < r` in `[i + 1, n − 1]`. If `s < target`, every triple `(i, l, j)` with `j < r` has a sum $≤ s < target$, so it is at least as far from the target as $s$ (all on the same side, and smaller): none can beat $s$, which has been recorded. Discarding `l` is safe. The case `s > target` is symmetric. So every triple that could be closer than all recorded ones is still inside the scan range, and by the time `l == r` every triple with first index `i` has been either measured or dominated by a measured one. Over all `i`, `best` is the closest sum.' },
      ],
      tests: [
        { input: 'three_sum_closest([-1, 2, 1, -4], 1)', expected: '2' },
        { input: 'three_sum_closest([0, 0, 0], 1)', expected: '0' },
        { input: 'three_sum_closest([1, 1, 1, 0], 100)', expected: '3' },
        { input: 'three_sum_closest([4, 0, 5, -5, 3, 3, 0, -4, -5], -2)', expected: '-2' },
      ],
    },
    {
      id: 'two-pointers/palindrome-one-delete', title: 'Palindrome after at most one deletion', level: 'medium', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Given a string `s`, return `True` if it can be made a palindrome by deleting **at most one** character.' }],
      examples: [
        { input: 's = "aba"', output: 'True' },
        { input: 's = "abca"', output: 'True', explanation: 'Delete `b` or `c`.' },
        { input: 's = "abc"', output: 'False' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁵$', 'lowercase letters'],
      hints: [
        'Trying every deletion and checking costs $O(n²)$.',
        'Compare from both ends. Up to the first mismatch, nothing needs deleting.',
        'At the first mismatch `s[l] ≠ s[r]`, one of these two characters must go. Check both remaining ranges.',
      ],
      bruteForce: {
        idea: 'Try the string itself and every single deletion.',
        code: `def valid_palindrome(s):
    if s == s[::-1]:
        return True
    for k in range(len(s)):
        t = s[:k] + s[k + 1:]
        if t == t[::-1]:
            return True
    return False`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Converge until the first mismatch, then test the two candidate deletions.',
        code: `def valid_palindrome(s):
    def is_pal(l, r):
        while l < r:
            if s[l] != s[r]:
                return False
            l, r = l + 1, r - 1
        return True

    l, r = 0, len(s) - 1
    while l < r:
        if s[l] != s[r]:
            return is_pal(l + 1, r) or is_pal(l, r - 1)
        l, r = l + 1, r - 1
    return True`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If the scan finds no mismatch, `s` is a palindrome. Otherwise let `l < r` be the first mismatch: `s[i] = s[n − 1 − i]` for all $i < l$, and $r = n − 1 − l$. Suppose deleting index $k$ gives a palindrome; we show deleting $l$ or $r$ also does. **$l < k < r$:** the outer parts still match, so the middle `s[l..r]` minus $k$ must be a palindrome, but it starts with `s[l]` and ends with `s[r]`, which differ: impossible. **$k < l$:** in the shortened string, mirror positions force `s[i + 1] = s[n − 1 − i]` for $k ≤ i < l$, and the scan gave `s[i] = s[n − 1 − i]` for those $i$; together `s[k] = s[k + 1] = … = s[l]`. Deleting any one character of a run of equal characters gives the same string, so deleting $l$ works. **$k > r$:** symmetric, deleting $r$ works. So testing the two ranges `s[l + 1..r]` and `s[l..r − 1]` (the outer parts already match) decides the question in $O(n)$.' },
      ],
      tests: [
        { input: "valid_palindrome('aba')", expected: 'True' },
        { input: "valid_palindrome('abca')", expected: 'True' },
        { input: "valid_palindrome('abc')", expected: 'False' },
        { input: "valid_palindrome('deeee')", expected: 'True' },
        { input: "valid_palindrome('eeccccbebaeeabebccceea')", expected: 'False' },
      ],
    },
    {
      id: 'two-pointers/trapping-rain-water', title: 'Trapping rain water', level: 'hard', patterns: ['two-pointers', 'monotonic-stack'],
      statement: [{ t: 'p', text: 'Bars of width 1 have heights `h[0 … n − 1]`. After rain, water collects between bars. Return the total amount of trapped water.' }],
      examples: [
        { input: 'h = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]', output: '6' },
        { input: 'h = [4, 2, 0, 3, 2, 5]', output: '9' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', '$0 ≤ h[i] ≤ 10⁵$'],
      hints: [
        'Water above bar $i$ rises to the lower of the tallest bar on its left and the tallest bar on its right (both including $i$).',
        'Precomputing both maxima in two arrays gives $O(n)$ time and $O(n)$ space. Can you avoid the arrays?',
        'Keep `lmax` and `rmax` from both ends. If `lmax ≤ rmax`, the water at `l` is decided by `lmax` alone.',
      ],
      bruteForce: {
        idea: 'For each bar, scan left and right for the tallest bars.',
        code: `def trap(h):
    n, water = len(h), 0
    for i in range(n):
        left = max(h[:i + 1])
        right = max(h[i:])
        water += min(left, right) - h[i]
    return water`,
        time: '$O(n²)$', space: '$O(n)$ for the slices',
      },
      optimized: {
        idea: 'Two pointers with running maxima; settle the side with the smaller maximum.',
        code: `def trap(h):
    l, r = 0, len(h) - 1
    lmax = rmax = water = 0
    while l <= r:
        if lmax <= rmax:
            lmax = max(lmax, h[l])
            water += lmax - h[l]       # level at l is decided by lmax
            l += 1
        else:
            rmax = max(rmax, h[r])
            water += rmax - h[r]
            r -= 1
    return water`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $Lᵢ$ and $Rᵢ$ be the tallest bars in `h[0..i]` and `h[i..n − 1]`; the water above $i$ is $min(Lᵢ, Rᵢ) − h[i] ≥ 0$. **Invariant:** `lmax` is the tallest bar in `h[0..l − 1]` and `rmax` the tallest in `h[r + 1..n − 1]` (0 for an empty range), and every bar outside `[l, r]` has been counted correctly. Suppose `lmax ≤ rmax` and we settle `l`. After the update, `lmax` $= Lₗ$. Since `h[r + 1..]` lies to the right of `l`, $Rₗ ≥$ `rmax` $≥$ the old `lmax`. If `h[l]` ≤ old `lmax`, then $Lₗ$ = old `lmax` $≤ Rₗ$, so the water is $Lₗ − h[l]$, which is what is added. If `h[l]` > old `lmax`, then $Lₗ = h[l]$ and the added amount is 0, which is right because $min(Lₗ, Rₗ) ≥ h[l]$ is $h[l]$ when $Lₗ = h[l]$. The other branch is symmetric (there `rmax < lmax`, so $Lᵣ ≥$ `lmax` $>$ `rmax`). Each step settles one bar, so the loop ends after $n$ steps with every bar counted.' },
      ],
      tests: [
        { input: 'trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1])', expected: '6' },
        { input: 'trap([4, 2, 0, 3, 2, 5])', expected: '9' },
        { input: 'trap([5])', expected: '0' },
        { input: 'trap([1, 2, 3])', expected: '0' },
        { input: 'trap([3, 0, 3])', expected: '3' },
      ],
    },
    {
      id: 'two-pointers/boats', title: 'Boats to save people', level: 'interview', patterns: ['two-pointers', 'greedy', 'sorting'],
      statement: [{ t: 'p', text: '`people[i]` is the weight of person $i$. Each boat carries at most two people with total weight at most `limit` (every single person fits). Return the minimum number of boats.' }],
      examples: [
        { input: 'people = [3, 2, 2, 1], limit = 3', output: '3', explanation: '(1, 2), (2), (3).' },
        { input: 'people = [3, 5, 3, 4], limit = 5', output: '4' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$1 ≤ people[i] ≤ limit ≤ 3 × 10⁴$'],
      hints: [
        'The heaviest person must take some boat. Who, if anyone, should share it?',
        'If the heaviest can share with anyone, they can share with the lightest.',
        'Sort; pair the heaviest with the lightest when they fit, otherwise send the heaviest alone.',
      ],
      bruteForce: {
        idea: 'The heaviest remaining person goes alone or with any partner who fits; try every choice recursively.',
        code: `def num_boats(people, limit):
    def best(rest):                    # rest: sorted tuple of people left
        if not rest:
            return 0
        heavy, others = rest[-1], rest[:-1]
        options = [best(others)]       # heaviest goes alone
        for k, w in enumerate(others):
            if heavy + w <= limit:
                options.append(best(others[:k] + others[k + 1:]))
        return 1 + min(options)
    return best(tuple(sorted(people)))`,
        time: 'exponential', space: '$O(n²)$ for the tuples on the stack',
      },
      optimized: {
        idea: 'Sort; heaviest with lightest if they fit, else heaviest alone.',
        code: `def num_boats(people, limit):
    a = sorted(people)
    l, r = 0, len(a) - 1
    boats = 0
    while l <= r:
        if a[l] + a[r] <= limit:
            l += 1                     # the lightest rides with the heaviest
        r -= 1                         # the heaviest always leaves
        boats += 1
    return boats`,
        time: '$O(n log n)$', space: '$O(n)$ for the sorted copy',
      },
      whyItWorks: [
        { t: 'p', text: '**Exchange argument.** Let $H$ be the heaviest person and $L$ the lightest. **If $H + L >$ limit**, $H$ fits with nobody (everyone else weighs at least $L$), so every solution sends $H$ alone, as the greedy does. **If $H + L ≤$ limit**, some optimal solution puts $H$ and $L$ in one boat. Take any optimal solution where they are apart. If $H$ is alone, move $L$ into $H$\'s boat: $L$\'s old boat loses a person (or disappears), so the count does not grow. If $H$ rides with $X$ and $L$ is alone, swap $X$ and $L$: same count. If $H$ rides with $X$ and $L$ with $Y$, swap $X$ and $L$, giving boats $(H, L)$ and $(X, Y)$: $H + L ≤$ limit, and $X + Y ≤ X + H ≤$ limit because $Y ≤ H$ ($H$ is the heaviest). Every case keeps the solution valid with no more boats.' },
        { t: 'p', text: '**Induction.** In both cases the greedy\'s first boat agrees with some optimal solution; removing the people in it leaves a smaller instance whose optimum is the original optimum minus one, and the greedy solves that optimally by induction on $n$. The two pointers implement exactly this: `r` is the heaviest person left, `l` the lightest. $O(n)$ after the $O(n log n)$ sort.' },
      ],
      tests: [
        { input: 'num_boats([3, 2, 2, 1], 3)', expected: '3' },
        { input: 'num_boats([3, 5, 3, 4], 5)', expected: '4' },
        { input: 'num_boats([1, 2], 3)', expected: '1' },
        { input: 'num_boats([5], 5)', expected: '1' },
        { input: 'num_boats([1, 1, 1, 1], 2)', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-why-move', prompt: [{ t: 'p', text: 'In the sorted pair-sum scan, `a[l] + a[r] < target`. Why is it safe to discard index `l`?' }], options: [
        { text: 'Every remaining partner `a[j]` has `a[j] ≤ a[r]`, so every pair with `l` is also too small.', correct: true, why: 'That is the elimination argument: one comparison rules out a whole row of pairs.' },
        { text: 'Because `a[l]` is the smallest item in the array.', correct: false, why: 'It is the smallest remaining item, but that alone does not rule it out; the bound by `a[r]` does.' },
        { text: 'Because moving `r` would loop forever.', correct: false, why: 'Moving `r` would be wrong (it could discard the answer), not non-terminating.' },
        { text: 'It is not safe; both pointers should move.', correct: false, why: 'Moving both could skip a pair that uses `r` with a larger `l`.' },
      ] },
      { type: 'truefalse', id: 'kc-unsorted', prompt: [{ t: 'p', text: 'The converging pair-sum scan is correct on unsorted input as long as a pair exists.' }], answer: false, why: '`[3, 1, 2]`, target 3: it discards 2 and then 1 and reports no pair, though $1 + 2 = 3$.' },
      { type: 'short', id: 'kc-dutch', prompt: [{ t: 'p', text: 'In the Dutch-flag loop, after swapping a 2 at `mid` with `a[hi]` and decrementing `hi`, by how much does `mid` change?' }], accept: ['0', 'zero', 'it does not change', 'none'], why: '**0.** The item swapped in from `hi` has not been examined, so `mid` must look at it next.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-dedupe', prompt: [{ t: 'p', text: 'In 3Sum, which first-item skip loses the triplet $(−1, −1, 2)$ on the sorted input `[-1, -1, 2]`?' }], options: [
        { text: '`if a[i] == a[i + 1]: continue`', correct: true, why: 'It skips index 0; the scan from index 1 only sees `[2]`.' },
        { text: '`if i > 0 and a[i] == a[i - 1]: continue`', correct: false, why: 'This is the correct skip: index 0 runs and finds the triplet.' },
        { text: 'No skip at all', correct: false, why: 'Without a skip the triplet is found (possibly several times on other inputs).' },
        { text: '`if a[i] > 0: break`', correct: false, why: '`a[0] = −1`, so the loop does not break.' },
      ] },
      { type: 'complexity', id: 'cx-three-sum', prompt: [{ t: 'p', text: '3Sum by sorting and running a two-pointer scan for every first index takes:' }], options: [
        { text: '$O(n²)$ time, $O(1)$ extra space besides the sort and the output', correct: true, why: '$n$ scans of $O(n)$ dominate the $O(n log n)$ sort.' },
        { text: '$O(n log n)$', correct: false, why: 'Each of up to $n$ first items needs a linear scan.' },
        { text: '$O(n³)$', correct: false, why: 'That is the three-loop brute force.' },
        { text: '$O(n²)$ time and $O(n²)$ space', correct: false, why: 'No table of pairs is stored.' },
      ] },
      { type: 'mcq', id: 'mcq-container', prompt: [{ t: 'p', text: 'In container with most water, why move the pointer at the **shorter** line?' }], options: [
        { text: 'Every other container using the shorter line is narrower and no taller, so it cannot beat the one just measured.', correct: true, why: 'The dominance argument discards the shorter line safely.' },
        { text: 'The shorter line is always on the left.', correct: false, why: 'Either pointer can be at the shorter line.' },
        { text: 'It makes the width larger.', correct: false, why: 'Every move makes the width smaller.' },
        { text: 'Moving the taller line could also work.', correct: false, why: 'On `[1, 8, 6, 2, 5, 4, 8, 3, 7]` moving the taller line (7) first loses the optimum 49.' },
      ] },
      { type: 'mcq', id: 'mcq-product', prompt: [{ t: 'p', text: 'Why does the converging scan fail for "pair with product $t$" on a sorted array with negative numbers?' }], options: [
        { text: 'The product is not monotone in each pointer: a larger factor can make the product smaller.', correct: true, why: '`[-5, -1, 2, 3]`, target 5: the scan moves past −5 and misses $(−5)(−1) = 5$.' },
        { text: 'Products overflow in Python.', correct: false, why: 'Python integers do not overflow.' },
        { text: 'The scan needs two arrays.', correct: false, why: 'It runs on one array.' },
        { text: 'It works; only zeros are a problem.', correct: false, why: 'The counterexample has no zeros.' },
      ] },
      { type: 'mcq', id: 'mcq-choose', prompt: [{ t: 'p', text: 'Unsorted array, find **indices** of two items with an exact sum, memory not limited. Best choice?' }], options: [
        { text: 'Hash map, $O(n)$ expected: indices are kept and no sort is needed.', correct: true, why: 'Two pointers would need an $O(n log n)$ sort of `(value, index)` pairs.' },
        { text: 'Sort and two pointers on the values.', correct: false, why: 'Correct values, but the indices are positions in the sorted copy.' },
        { text: 'Brute force.', correct: false, why: '$O(n²)$ is avoidable.' },
        { text: 'Binary search without sorting.', correct: false, why: 'Binary search needs sorted input.' },
      ] },
      { type: 'trace', id: 'trace-count', prompt: [{ t: 'p', text: 'What does this print?' }], code: `a = [1, 2, 3, 4, 5]
l, r, count = 0, len(a) - 1, 0
while l < r:
    if a[l] + a[r] <= 6:
        count += r - l
        l += 1
    else:
        r -= 1
print(count)`, answer: '6',
        why: '1 + 5 ≤ 6: add 4 (pairs of 1 with 2, 3, 4, 5), `l = 1`. 2 + 5 > 6: `r = 3`. 2 + 4 ≤ 6: add 2 (2 with 3, 4), `l = 2`. 3 + 4 > 6: `r = 2`. Stop. Total 6: (1,2), (1,3), (1,4), (1,5), (2,3), (2,4).' },
    ],
    conceptual: [
      { id: 'con-elimination', question: 'Prove that the converging scan finds a pair with sum $t$ in a sorted array whenever one exists. State the invariant and use it for termination.',
        modelAnswer: [{ t: 'p', text: 'Invariant: if any solution exists, one has both indices in `[l, r]`. Initially `[0, n − 1]`. If `a[l] + a[r] < t`, then for every `j` in `(l, r]`, `a[l] + a[j] ≤ a[l] + a[r] < t`, so no solution in the range uses `l`; dropping it keeps the invariant. If `> t`, symmetric with `a[i] + a[r] ≥ a[l] + a[r]` for `i ≥ l`. Each step reduces `r − l` by 1, so the loop ends within $n − 1$ steps, either with a found pair or with `l == r`, when the range holds no pair; by the invariant, no solution exists.' }],
        rubric: ['Invariant on the range.', 'Uses sortedness for both cases.', 'Termination and the empty-range conclusion.'] },
      { id: 'con-families', question: 'Name the three two-pointer families, give an invariant typical of each, and one problem for each.',
        modelAnswer: [{ t: 'p', text: '**Opposite ends:** any answer lies in `[l, r]` (pair sum in a sorted array, container, palindrome). **Same direction, reader/writer:** `a[:w]` is the output for `a[:r]` (remove duplicates, move zeroes, Lomuto partition; Dutch flag with three regions). **One pointer per sequence:** the output so far is correct for the consumed prefixes `a[:i]`, `b[:j]` (merge, intersection, is-subsequence, backspace compare from the end).' }],
        rubric: ['All three families.', 'A correct invariant for each.', 'A fitting example for each.'] },
      { id: 'con-vs-hash', question: 'Compare a hash map and sort-plus-two-pointers for pair problems. When does each win?',
        modelAnswer: [{ t: 'p', text: 'Hash map: $O(n)$ expected time, $O(n)$ space, keeps original indices, works only for exact matches. Sort + two pointers: $O(n log n)$ (or $O(n)$ if already sorted), $O(1)$ extra space besides the sort, loses indices unless stored, and handles order questions: closest sum, counts below a bound, all distinct triplets without a deduplication set. The hash map wins for exact matches on unsorted data needing indices; two pointers win for sorted data, memory limits, order questions and $k$-sum enumeration. In CPython two pointers were also faster by a constant factor on sorted data (0.43 s vs 0.55 s for $10⁶$ items).' }],
        rubric: ['Time and space of both.', 'Indices.', 'Exact vs order questions.', 'A situation where each wins.'] },
    ],
    codingExercises: [
      { id: 'ex-reverse-vowels', prompt: [{ t: 'p', text: 'Write `reverse_vowels(s)`: reverse only the vowels (`aeiouAEIOU`) of `s`, leaving other characters in place.' }],
        starterCode: `def reverse_vowels(s):
    # your code here
    pass`,
        solution: `def reverse_vowels(s):
    chars = list(s)
    vowels = set('aeiouAEIOU')
    l, r = 0, len(chars) - 1
    while l < r:
        if chars[l] not in vowels:
            l += 1
        elif chars[r] not in vowels:
            r -= 1
        else:
            chars[l], chars[r] = chars[r], chars[l]
            l, r = l + 1, r - 1
    return ''.join(chars)`,
        tests: [
          { input: "reverse_vowels('hello')", expected: "'holle'" },
          { input: "reverse_vowels('leetcode')", expected: "'leotcede'" },
          { input: "reverse_vowels('')", expected: "''" },
          { input: "reverse_vowels('xyz')", expected: "'xyz'" },
        ] },
      { id: 'ex-subsequence', prompt: [{ t: 'p', text: 'Write `is_subsequence(s, t)`: `True` if the characters of `s` appear in `t` in order (not necessarily adjacent), in $O(len(t))$.' }],
        starterCode: `def is_subsequence(s, t):
    # your code here
    pass`,
        solution: `def is_subsequence(s, t):
    i = 0
    for ch in t:
        if i < len(s) and s[i] == ch:
            i += 1                     # match s[i] as early as possible
    return i == len(s)`,
        tests: [
          { input: "is_subsequence('abc', 'ahbgdc')", expected: 'True' },
          { input: "is_subsequence('axc', 'ahbgdc')", expected: 'False' },
          { input: "is_subsequence('', 'abc')", expected: 'True' },
          { input: "is_subsequence('aa', 'a')", expected: 'False' },
        ] },
      { id: 'ex-pair-diff', prompt: [{ t: 'p', text: 'Write `has_pair_with_diff(a, k)`: `a` is sorted and $k ≥ 0$; return `True` if there are indices $i ≠ j$ with `a[j] − a[i] == k`. Use two pointers moving in the **same** direction, $O(n)$ time, $O(1)$ space.' }],
        starterCode: `def has_pair_with_diff(a, k):
    # your code here
    pass`,
        solution: `def has_pair_with_diff(a, k):
    i, j = 0, 1
    while j < len(a):
        if i == j:
            j += 1                     # the two indices must differ
            continue
        d = a[j] - a[i]
        if d == k:
            return True
        if d < k:
            j += 1                     # need a bigger difference
        else:
            i += 1                     # need a smaller difference
    return False`,
        tests: [
          { input: 'has_pair_with_diff([1, 3, 5, 8], 4)', expected: 'True' },
          { input: 'has_pair_with_diff([1, 3, 5, 8], 6)', expected: 'False' },
          { input: 'has_pair_with_diff([2, 2], 0)', expected: 'True' },
          { input: 'has_pair_with_diff([2], 0)', expected: 'False' },
          { input: 'has_pair_with_diff([1, 2, 3, 10], 9)', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'two-pointers/triangle-count', title: 'Count the triangles', level: 'interview', patterns: ['two-pointers', 'sorting'],
      statement: [{ t: 'p', text: 'Given non-negative integers `nums`, return the number of index triples $i < j < k$ whose values can be the side lengths of a triangle with positive area (each side shorter than the sum of the other two). Aim for $O(n²)$.' }],
      examples: [
        { input: 'nums = [2, 2, 3, 4]', output: '3', explanation: '(2, 3, 4) twice (either 2) and (2, 2, 3).' },
        { input: 'nums = [4, 2, 3, 4]', output: '4' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$0 ≤ nums[i] ≤ 1000$'],
      hints: [
        'With sides $x ≤ y ≤ z$, two of the three triangle inequalities hold automatically. Which one remains?',
        'Sort. Fix the largest side `a[k]`, and count pairs `i < j < k` with `a[i] + a[j] > a[k]`.',
        'Counting pairs with a sum above a bound: when `a[l] + a[r] > a[k]`, every `l′` in `l … r − 1` works with `r`. Add `r − l` at once.',
      ],
      bruteForce: {
        idea: 'Check all triples.',
        code: `def triangle_count(nums):
    n, count = len(nums), 0
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                x, y, z = sorted((nums[i], nums[j], nums[k]))
                if x + y > z:
                    count += 1
    return count`,
        time: '$O(n³)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sort; for each largest side, a converging scan that counts in bulk.',
        code: `def triangle_count(nums):
    a = sorted(nums)
    count = 0
    for k in range(len(a) - 1, 1, -1):     # a[k] is the largest side
        l, r = 0, k - 1
        while l < r:
            if a[l] + a[r] > a[k]:
                count += r - l             # every a[l..r-1] works with a[r]
                r -= 1
            else:
                l += 1                     # a[l] is too short with every a[j <= r]
    return count`,
        time: '$O(n²)$', space: '$O(1)$ beyond the sort',
      },
      whyItWorks: [
        { t: 'p', text: '**One inequality suffices.** For sides $x ≤ y ≤ z$ the three conditions are $x + y > z$, $x + z > y$ and $y + z > x$. If $x + y > z$, then $x > z − y ≥ 0$, so $x > 0$; hence $x + z > z ≥ y$, and $y + z ≥ y + x > x$. So $x + y > z$ alone is equivalent to all three (and it rules out zero sides automatically). Sorting the values only renames the indices, so counting index triples $i < j < k$ of the sorted array, where `a[i] ≤ a[j] ≤ a[k]`, counts the same triangles.' },
        { t: 'p', text: '**The scan counts every pair once.** Fix $k$; we count pairs $l < r < k$ with `a[l] + a[r] > a[k]`. Invariant: every pair outside the current range `[l, r]` has been counted if valid. If `a[l] + a[r] > a[k]`, then for every $l′$ with $l ≤ l′ < r$, `a[l′] + a[r] ≥ a[l] + a[r] > a[k]`: all $r − l$ pairs with second index $r$ are valid, so count them and drop $r$. Otherwise, for every $j ≤ r$, `a[l] + a[j] ≤ a[l] + a[r] ≤ a[k]`: no remaining pair uses $l$, drop it. Each step shrinks the range, so the scan takes $O(k)$ and the total is $O(n²)$.' },
      ],
      tests: [
        { input: 'triangle_count([2, 2, 3, 4])', expected: '3' },
        { input: 'triangle_count([4, 2, 3, 4])', expected: '4' },
        { input: 'triangle_count([0, 0, 0])', expected: '0' },
        { input: 'triangle_count([1, 1, 2])', expected: '0' },
        { input: 'triangle_count([7])', expected: '0' },
        { input: 'triangle_count([0, 1, 1, 1])', expected: '1' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Two pointers** replace an $O(n²)$ pair search with an $O(n)$ scan by discarding, at every step, candidates that provably cannot be the answer. No proof of the discard, no algorithm.',
      '**Three families:** opposite ends (answer inside `[l, r]`), same direction (reader/writer: `a[:w]` is the output for `a[:r]`), one pointer per sequence (merge-like walks).',
      '**Elimination:** in a sorted array, `a[l] + a[r] < t` rules out every pair with `l`; `> t` rules out every pair with `r`. Each step removes a row or column of the pair matrix. Count in bulk with `r − l`.',
      '**3Sum** in $O(n²)$: sort, fix `i`, scan the rest. Skip `a[i] == a[i − 1]` (not `a[i + 1]`), and after a match skip equal `a[l]`. k-sum: $O(n^(k−1))$.',
      '**No target needed:** container (move the shorter line: dominance), rain water (settle the side with the smaller running maximum).',
      '**In place:** reader/writer compaction is stable and $O(1)$ space; decide against the output (`a[w − k]`). Dutch flag: four regions, do not advance `mid` after swapping with `hi`.',
      '**Fails** on unsorted input, non-monotone conditions (products with negatives) and when original indices are needed; a hash map then fits better.',
    ],
    complexity: [
      { operation: 'pair sum / bulk count (sorted)', worst: '$O(n)$', space: '$O(1)$', why: '`r − l` shrinks by one per step.' },
      { operation: '3Sum', worst: '$O(n²)$', space: '$O(1)$ + sort', why: '$n$ linear scans.' },
      { operation: 'compaction / Dutch flag', worst: '$O(n)$', space: '$O(1)$', why: 'One pass.' },
      { operation: 'two sorted sequences', worst: '$O(n + m)$', space: '$O(1)$ + output', why: 'A pointer advances every step.' },
    ],
    templates: [
      { id: 'tpl-converge', title: 'Converging scan on a sorted array', code: `def converge(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return l, r
        if s < target:
            l += 1                     # a[l] too small with every partner
        else:
            r -= 1                     # a[r] too big with every partner
    return None` },
      { id: 'tpl-reader-writer', title: 'Reader/writer compaction', code: `def compact(a, keep):
    w = 0
    for r in range(len(a)):
        if keep(a, w, r):              # decide against the kept part a[:w]
            a[w] = a[r]
            w += 1
    return w                           # result is a[:w]` },
      { id: 'tpl-merge-walk', title: 'Walk two sorted sequences', code: `def walk(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1
        elif a[i] > b[j]:
            j += 1
        else:
            out.append(a[i])           # change this branch for union/difference
            i += 1
            j += 1
    return out` },
    ],
  },

  flashcards: [
    { id: 'fc-families', front: 'Three two-pointer families?', back: 'Opposite ends; same direction (reader/writer); one pointer per sequence.' },
    { id: 'fc-elimination', front: 'Sorted pair sum: why move `l` when the sum is too small?', back: 'Every partner `a[j] ≤ a[r]`, so every pair with `l` is too small.' },
    { id: 'fc-bulk', front: 'Count pairs with sum < t in O(n) after sorting?', back: 'If `a[l] + a[r] < t`, add `r − l` and move `l`; else move `r`.' },
    { id: 'fc-3sum', front: '3Sum complexity and dedupe rules?', back: '$O(n²)$. Skip `a[i] == a[i − 1]`; after a match move both, skip equal `a[l]`.' },
    { id: 'fc-container', front: 'Container with most water: which pointer moves?', back: 'The shorter line: every other container with it is narrower and no taller.' },
    { id: 'fc-rain', front: 'Rain water with two pointers?', back: 'If `lmax ≤ rmax`, water at `l` is `lmax − h[l]` (after updating `lmax`); else settle `r`.' },
    { id: 'fc-writer', front: 'Reader/writer invariant?', back: '`a[:w]` is the output for `a[:r]`; `w ≤ r`; stable; decide against `a[:w]`.' },
    { id: 'fc-dutch', front: 'Dutch flag: why not advance `mid` after swapping with `hi`?', back: 'The item from `hi` has not been examined yet.' },
    { id: 'fc-backspace', front: 'Backspace compare in O(1) space?', back: 'Scan both strings from the end with a skip counter.' },
    { id: 'fc-fail', front: 'When does the converging scan fail?', back: 'Unsorted input, non-monotone conditions (products with negatives), or when original indices are needed.' },
    { id: 'fc-boats', front: 'Boats to save people?', back: 'Sort; heaviest with lightest if they fit, else heaviest alone. $O(n log n)$.' },
    { id: 'fc-triangles', front: 'Count triangles in O(n²)?', back: 'Sort; fix largest `a[k]`; if `a[l] + a[r] > a[k]`, add `r − l`, `r −= 1`; else `l += 1`.' },
  ],
};
