// Chapter 71 · Longest Increasing Subsequence. Data only (schema v1).
// The O(n²) DP over "ending at i" (why the state must fix the last element), reconstruction with
// parents, the O(n log n) patience / tails method with its invariant and proof (tails is sorted;
// tails is not itself a subsequence: [3, 1, 4, 1, 5, 9, 2, 6] → tails [1, 2, 5, 6]), reconstruction
// in O(n log n), strict vs non-strict (bisect_left vs bisect_right; [2, 2, 2] and [1, 2, 2, 3]),
// number of LIS, Russian doll envelopes (width ascending, height descending; counterexample
// [(1, 1), (1, 2)]), chain variants (pairs, string chains, earlier: divisible subset), and Dilworth /
// patience piles [Advanced] with Erdős–Szekeres. Measured on CPython 3.13.5: n = 10⁴ O(n²) 4.8 s vs
// 0.0035 s; 10⁶ in 0.48 s; random LIS ≈ 2√n (194 at 10⁴, 1,982 at 10⁶). Static diagrams.

const A = (values, highlight = [], pointers) => (pointers ? { kind: 'array', values, highlight, pointers } : { kind: 'array', values, highlight });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

// Running example a = [3, 1, 4, 1, 5, 9, 2, 6].
const RUN = [3, 1, 4, 1, 5, 9, 2, 6];
const RUN_TABLE = G([
  ['i=0', 'i=1', 'i=2', 'i=3', 'i=4', 'i=5', 'i=6', 'i=7'],
  RUN,
  [1, 1, 2, 1, 3, 4, 2, 4],
  ['–', '–', 0, '–', 2, 4, 1, 4],
], [[2, 5], [2, 7]]);

export default {
  schemaVersion: 1,
  id: 'lis',

  // A — objectives
  objectives: [
    'Define the **longest increasing subsequence** (LIS) and solve it with an $O(n²)$ DP whose state is "the longest increasing subsequence **ending at** index $i$", explaining why a state that does not fix the last element fails.',
    '**Reconstruct** an LIS with parent pointers, in both the $O(n²)$ and the fast method.',
    'Derive the $O(n log n)$ **patience (tails) method**: `tails[k]` is the smallest possible last value of an increasing subsequence of length $k + 1$; prove that `tails` is sorted and that one binary search per element maintains the invariant, and know why `tails` is not itself an LIS.',
    'Switch between **strictly increasing** (`bisect_left`) and **non-decreasing** (`bisect_right`) subsequences, with a counterexample for each wrong choice.',
    'Count the number of longest increasing subsequences, and reduce two-dimensional problems to LIS: **Russian doll envelopes** (sort width ascending, height descending, and why), chains of pairs and of words.',
    '[Advanced] Connect LIS to **Dilworth\'s theorem**: the fewest non-increasing subsequences that cover a sequence equals its LIS length (patience piles), and the Erdős–Szekeres bound.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-1d': 'A DP over one index with a state, a transition over earlier states, base cases, an evaluation order and an answer; reading the answer as the best state rather than the last one. The LIS state is one index, but its transition looks at **every** earlier index.',
    'binary-search': 'The boundary template on a sorted array: `bisect_left(a, x)` = first index with `a[i] >= x` (number of values $< x$), `bisect_right(a, x)` = first index with `a[i] > x`. The fast LIS method is one such search per element.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A climber looks at a ridge of peaks of heights 3, 1, 4, 1, 5, 9, 2, 6 from west to east and wants to plan a route that visits peaks in order, each higher than the last, skipping any she likes. The longest such route has 4 peaks (for example 1, 4, 5, 9). With 8 peaks she can try every route, but there are $2ⁿ$ subsets of peaks, so for a ridge of 50 peaks that is over $10¹⁵$ routes. The way out is a question she can answer peak by peak: what is the longest route that **ends** on this peak? It uses the answers for the peaks to the west.' },
    { t: 'p', text: 'That is the **longest increasing subsequence** problem: choose elements of a sequence, keep their order, make them strictly increasing, maximize how many. It is a DP classic for two reasons. First, its natural state teaches a lesson about states (the subproblem must remember the last element). Second, it has a beautiful speed-up: by keeping, for each length, only the smallest possible ending value, the $O(n²)$ DP becomes $O(n log n)$ with one binary search per element. Many interview problems (nesting envelopes, stacking boxes, chains of words, mountain arrays) are LIS after a clever sort.' },
    { t: 'predict', prompt: 'What is the length of the longest **strictly** increasing subsequence of `[2, 2, 2, 2]`?', accept: ['1'], numeric: true, placeholder: 'a number', explain: '**1.** Strictly increasing forbids equal neighbours, so any single 2 is the best. The longest **non-decreasing** subsequence is 4. The fast method distinguishes them by one character: `bisect_left` for strict, `bisect_right` for non-decreasing. Using the wrong one is a classic bug.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'quadratic', title: 'The O(n²) DP: fix the last element', label: 'essential',
      blocks: [
        { t: 'p', text: '**Definitions.** A **subsequence** of `a` keeps some elements in their original order (indices $i₁ < i₂ < … < i_k$); a **subarray** must be contiguous. A subsequence is **strictly increasing** if each element is larger than the previous one. The LIS problem asks for the largest $k$. Brute force tries all $2ⁿ$ subsets; the counting arguments of [What Dynamic Programming Is](#dp-foundations) apply.' },
        { t: 'p', text: '**The tempting state fails.** "$f(i)$ = LIS length of the prefix `a[0..i]`" is a correct quantity, but it cannot be computed from smaller $f$: to know whether `a[i]` extends the best subsequence of the prefix you need its **last value**, and two subsequences of the same length with different last values have different futures. On `[1, 5, 2, 3]`, $f$ of `[1, 5]` is 2, ending at 5, and 2 does not extend it; but `[1, 2]` (also length 2, ending at 2) can be extended by 3. A state that forgets the last value cannot tell them apart.' },
        { t: 'list', items: [
          '**State.** $L(i)$ = length of the longest strictly increasing subsequence that **ends at index $i$** (uses `a[i]` as its last element). Fixing the last element is exactly the information the future needs.',
          '**Choice.** The element before `a[i]` in such a subsequence is some `a[j]` with $j < i$ and `a[j] < a[i]`, or there is none.',
          '**Transition.** $L(i) = 1 + max(L(j) : j < i, a[j] < a[i])$, with $max$ of nothing $= 0$.',
          '**Base.** Implicit: an element alone is a subsequence of length 1. **Order:** increasing $i$. **Answer:** $max over i of L(i)$ (the LIS ends **somewhere**, not necessarily at the last index), 0 for an empty sequence.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the recurrence is right', blocks: [
          { t: 'p', text: '**Decomposition:** an increasing subsequence ending at $i$ with at least two elements has a previous element at some $j < i$ with `a[j] < a[i]`; removing `a[i]` leaves an increasing subsequence ending at $j$, of length at most $L(j)$. So its length is at most $1 + L(j)$. **Achievability:** for any such $j$, appending `a[i]` to a longest subsequence ending at $j$ keeps it increasing (its last value is `a[j] < a[i]`) and gives length $1 + L(j)$. Strong induction on $i$ completes the proof; every LIS ends at some index, so the answer is the maximum.' },
        ] },
        { t: 'figure', diagram: RUN_TABLE, caption: 'a = [3, 1, 4, 1, 5, 9, 2, 6]. Rows: index, value, L(i), and the parent j that achieved it (– for none). The maximum L is 4, at i = 5 and i = 7.' },
        { t: 'p', text: '**Cost.** $n$ states, each scanning all earlier indices: $O(n²)$ time, $O(n)$ space. **Measured** (CPython 3.13.5, random values): $n = 10³$ in 0.044 s, $n = 10⁴$ in 4.8 s. Fine for $n$ up to a few thousand, too slow for $10⁵$.' },
        { t: 'p', text: '**Reconstruction.** Store `parent[i]` = the $j$ that achieved the maximum (or −1). Start at an index with the largest $L$ and follow parents; reverse. On the running example: start at 7 (value 6), parent 4 (5), parent 2 (4), parent 0 (3): the LIS `[3, 4, 5, 6]`. [Memoization and Tabulation](#memoization-and-tabulation) used the same pattern for the largest divisible subset, which is an LIS under the relation "divides" instead of "<".' },
      ],
    },
    {
      id: 'tails', title: 'The O(n log n) patience method: smallest tails', label: 'essential',
      blocks: [
        { t: 'p', text: 'The $O(n²)$ DP keeps one value per **index**. The fast method keeps one value per **length**: for each $k$, among all increasing subsequences of length $k + 1$ seen so far, the **smallest last value**. A small last value is never worse than a large one, since anything that can extend the larger can extend the smaller. So for each length only the smallest tail matters.' },
        { t: 'formula', text: 'tails[k] = the smallest last value of a strictly increasing subsequence of length k + 1 in the prefix processed so far', caption: 'The answer is len(tails) at the end.' },
        { t: 'p', text: '**Update for a new element $x$:** let $k$ = `bisect_left(tails, x)`, the first position with `tails[k] >= x`. If $k$ = `len(tails)`, append $x$ (it extends the longest subsequence); otherwise set `tails[k] = x`. One binary search per element: **$O(n log n)$ time, $O(n)$ space**. The name comes from the card game patience: `tails` holds the top cards of the piles (section on Dilworth).' },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**`tails` is strictly increasing.** Take a subsequence of length $k + 2$ whose last value is `tails[k + 1]`. Its first $k + 1$ elements form an increasing subsequence of length $k + 1$ whose last value is smaller than `tails[k + 1]`; so the smallest tail for length $k + 1$, `tails[k]`, is smaller still. This is why binary search applies.' },
          { t: 'p', text: '**The update keeps the invariant.** Let $k$ be the first index with `tails[k] >= x`. (1) **Length $k + 1$:** if $k = 0$, $x$ alone is a subsequence of length 1; if $k > 0$, `tails[k − 1] < x`, so appending $x$ to the subsequence ending in `tails[k − 1]` gives length $k + 1$ ending in $x$. Hence the new smallest tail for length $k + 1$ is $min(tails[k], x) = x$ (or $x$ is appended when $k$ = `len(tails)`). (2) **Shorter lengths** $j < k$: a subsequence ending in $x$ has last value $x > $ `tails[j]`, so it cannot improve `tails[j]`. (3) **Longer lengths** $j > k$: ending a subsequence of length $j + 1$ with $x$ needs one of length $j$ ending below $x$, i.e. `tails[j − 1] < x`; but $j − 1 ≥ k$ and `tails[j − 1] >= tails[k] >= x`. So nothing else changes. By induction over the elements, the invariant holds at the end, and `len(tails)` is the length of the LIS.' },
        ] },
        { t: 'table', head: ['x', 'k = bisect_left', 'tails after', 'what happened'], rows: [
          ['3', '0', '[3]', 'append'],
          ['1', '0', '[1]', 'a length-1 subsequence can end in 1'],
          ['4', '1', '[1, 4]', 'append: extends 1'],
          ['1', '0', '[1, 4]', 'replace 1 by 1: no change'],
          ['5', '2', '[1, 4, 5]', 'append'],
          ['9', '3', '[1, 4, 5, 9]', 'append'],
          ['2', '1', '[1, 2, 5, 9]', 'length 2 can now end in 2'],
          ['6', '3', '[1, 2, 5, 6]', 'length 4 can now end in 6'],
        ], caption: 'a = [3, 1, 4, 1, 5, 9, 2, 6]: len(tails) = 4.' },
        { t: 'callout', tone: 'counterexample', title: '`tails` is not an increasing subsequence', blocks: [
          { t: 'p', text: 'At the end, `tails = [1, 2, 5, 6]`, but in `a` the 2 (index 6) comes **after** the 5 (index 4): `[1, 2, 5, 6]` is not a subsequence at all. Each entry is the best tail for its length **separately**, possibly from different subsequences. Only the length is guaranteed. Shorter example: `[3, 4, 1]` ends with `tails = [1, 4]`, and 1 comes after 4. To output an actual LIS, record parents (next section).' },
        ] },
        { t: 'p', text: '**Measured:** $n = 10⁴$ in 0.0035 s (against 4.8 s for the $O(n²)$ DP, a factor of about 1,400), $n = 10⁵$ in 0.042 s, $n = 10⁶$ in 0.48 s. A side observation: on random distinct values the LIS has length close to $2√n$ (194 at $n = 10⁴$, 622 at $10⁵$, 1,982 at $10⁶$), a theorem of Vershik–Kerov and Logan–Shepp [Advanced].' },
      ],
    },
    {
      id: 'reconstruct-fast', title: 'Reconstruction in O(n log n)', label: 'essential',
      blocks: [
        { t: 'p', text: 'Store indices instead of values: `tail_idx[k]` = index of the element that is currently `tails[k]`. When element $i$ lands at position $k$, its predecessor in some subsequence of length $k + 1$ is the element currently at position $k − 1$: set `parent[i] = tail_idx[k - 1]` (or −1 if $k = 0$). At the end, start from `tail_idx[-1]` and follow parents.' },
        { t: 'callout', tone: 'proof', title: 'Why the walk gives a valid LIS', blocks: [
          { t: 'p', text: 'Claim: when element $i$ is placed at position $k$, following parents from $i$ gives an increasing subsequence of length $k + 1$ ending at $i$. At that moment `tail_idx[k − 1]` = $p$ is an earlier index with `a[p]` = `tails[k − 1]` < `a[i]` (that is what `bisect_left` guarantees), and by induction the parent chain from $p$ has length $k$. Later changes to `tails` do not affect `parent[i]` or the chain behind it, because parents are never rewritten. The last element ever placed at the final position has a chain of the full length.' },
        ] },
        { t: 'p', text: 'On the running example the walk starts at index 7 (value 6) with parents 4 (5), 2 (4), 1 (1): `[1, 4, 5, 6]`, a different LIS from the one the $O(n²)$ DP found (`[3, 4, 5, 6]`), equally valid. If a specific LIS is required (lexicographically smallest values, smallest indices), the tie rule must be designed in; the plain method returns whichever one its updates produce.' },
      ],
    },
    {
      id: 'strict', title: 'Strictly increasing or non-decreasing?', label: 'essential',
      blocks: [
        { t: 'p', text: 'For a **non-decreasing** subsequence (equal values allowed), `tails[k]` is the smallest last value of a non-decreasing subsequence of length $k + 1$, and $x$ can extend any subsequence ending in a value **≤ $x$**. So $x$ goes to the first position with `tails[k] > x`: `bisect_right`. The proof is the same with $<$ replaced by $≤$ in the right places.' },
        { t: 'table', head: ['subsequence', 'can x follow v?', 'search', 'in the $O(n²)$ DP'], rows: [
          ['strictly increasing', '$v < x$', '`bisect_left(tails, x)`', '`a[j] < a[i]`'],
          ['non-decreasing', '$v ≤ x$', '`bisect_right(tails, x)`', '`a[j] <= a[i]`'],
          ['strictly decreasing', 'reverse the sequence, or negate values', '`bisect_left` on negated values', '`a[j] > a[i]`'],
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Both wrong choices fail on tiny inputs', blocks: [
          { t: 'p', text: '**`bisect_right` for strict:** on `[2, 2, 2]` each 2 is placed after the previous one (the first position with `tails[k] > 2` is the end), so `tails` grows to `[2, 2, 2]` and the answer is 3; the strict LIS is 1. **`bisect_left` for non-decreasing:** on `[1, 2, 2, 3]` the second 2 replaces the first instead of extending it, giving `[1, 2, 3]` and answer 3; the longest non-decreasing subsequence is the whole sequence, 4. Listing 3 prints both.' },
        ] },
        { t: 'p', text: '**Uses of non-decreasing.** "Fewest changes to make the sequence sorted" is $n$ minus the longest non-decreasing subsequence (keep it, rewrite the rest); the interview problem in this chapter applies that to $k$ interleaved sequences.' },
      ],
    },
    {
      id: 'counting', title: 'Counting the longest increasing subsequences', label: 'essential',
      blocks: [
        { t: 'p', text: 'To count LIS (as index sets: equal values at different positions are different subsequences), keep two arrays: `length[i]` = $L(i)$ and `count[i]` = number of increasing subsequences of length $L(i)$ ending at $i$. For each $j < i$ with `a[j] < a[i]`: if `length[j] + 1 > length[i]`, a longer option was found, so `length[i] = length[j] + 1` and `count[i] = count[j]`; if it is **equal**, add: `count[i] += count[j]`. Start with `length[i] = count[i] = 1`. The answer sums `count[i]` over the indices with the maximum length.' },
        { t: 'p', text: '**Why the counts add.** The longest subsequences ending at $i$ are grouped by their second-to-last index $j$; different $j$ give different subsequences (disjoint groups), and for a fixed $j$ they are exactly a longest one ending at $j$ with `a[i]` appended, so the group has `count[j]` members, but only if `length[j] + 1` is the maximum. Running example: `count = [1, 1, 2, 1, 2, 2, 2, 2]`, maximum length 4 at indices 5 and 7, total $2 + 2 = 4$ (`3 4 5 9`, `1 4 5 9`, `3 4 5 6`, `1 4 5 6`). This is $O(n²)$; an $O(n log n)$ version exists with a Fenwick or segment tree over values storing (best length, count) pairs [Advanced].' },
      ],
    },
    {
      id: 'two-d', title: 'Two dimensions: Russian doll envelopes', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** Envelopes $(w, h)$; one fits inside another if **both** its width and height are strictly smaller. What is the largest number of envelopes that can be nested? This is a longest chain in a two-dimensional order. Sorting by width puts every chain in left-to-right order; then the heights along a chain must strictly increase, so it looks like LIS on heights. The trap is **equal widths**: two envelopes with the same width cannot nest, but their heights may increase.' },
        { t: 'callout', tone: 'counterexample', title: 'Sorting heights ascending within equal widths', blocks: [
          { t: 'p', text: '`[(1, 1), (1, 2)]` sorted by (width, height ascending) has heights `[1, 2]`, an increasing subsequence of length 2; but the two envelopes have the same width and do not nest: the answer is 1. With heights **descending** within a width, the heights are `[2, 1]` and the LIS is 1, correct.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Why width ascending, height descending works', blocks: [
          { t: 'p', text: 'Sort by width ascending and, for equal widths, height descending; let $h$ be the heights in this order. **Every chain is an increasing subsequence of $h$:** a nesting chain has strictly increasing widths and heights, so its envelopes appear in sorted order with strictly increasing heights. **Every strictly increasing subsequence of $h$ is a chain:** two envelopes with equal width appear with non-increasing heights, so a strictly increasing subsequence contains at most one per width; its widths therefore strictly increase along the order, and its heights strictly increase by assumption, so each envelope fits in the next. So the answer is the strict LIS of $h$, $O(n log n)$ with `bisect_left`.' },
        ] },
        { t: 'p', text: '**Three dimensions and beyond** (stacking boxes that can be rotated, cuboids): sort by one dimension and use the $O(n²)$ "ending at $i$" DP with a full comparison; the 2D trick does not extend, because LIS handles only one remaining coordinate. **Chains of pairs** $(a, b)$ where $b < c$ links $(a, b)$ to $(c, d)$: either LIS-style DP after sorting, or the greedy "earliest end first" from [Intervals](#intervals), which is optimal by the same stays-ahead argument as activity selection (practice problem 2).' },
      ],
    },
    {
      id: 'dilworth', title: 'Patience piles and Dilworth\'s theorem', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Deal the sequence like cards: put each card on the **leftmost** pile whose top card is ≥ it, or start a new pile on the right. Each pile is non-increasing from bottom to top. The pile tops, read left to right, are exactly the `tails` array (the leftmost top ≥ $x$ is `bisect_left(tails, x)`), so the number of piles is the LIS length.' },
        { t: 'callout', tone: 'proof', title: 'Fewest non-increasing subsequences = longest increasing subsequence', blocks: [
          { t: 'p', text: '**At least $L$:** two elements of a strictly increasing subsequence can never be in the same non-increasing subsequence, so a cover by non-increasing subsequences needs one per element of an LIS: at least $L$. **At most $L$:** the patience deal produces exactly $L$ non-increasing piles. So the minimum number of non-increasing subsequences that partition the sequence is exactly the strict LIS length. Swapping roles: the fewest **strictly decreasing** subsequences equals the longest **non-decreasing** subsequence (use `bisect_right`).' },
        ] },
        { t: 'p', text: 'This is a special case of **Dilworth\'s theorem**: in any finite partial order, the minimum number of chains needed to cover it equals the maximum size of an antichain (and the dual, Mirsky\'s theorem, which is the version proved above). A consequence is the **Erdős–Szekeres theorem**: a sequence of $n$ distinct numbers can be split into $L$ decreasing subsequences, one of which has at least $n / L$ elements, so $L · D ≥ n$ for the longest increasing ($L$) and decreasing ($D$) lengths, and one of them is at least $√n$. Interview form: "minimum number of interceptor systems if each can only hit missiles at non-increasing heights" is the LIS (coding exercise 3).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: RUN_TABLE, caption: 'O(n²) DP on a = [3, 1, 4, 1, 5, 9, 2, 6]: L(i) and parents. The interactive DP-table visualizer is planned for Stage 4; these figures are static.' },
    { diagram: A(['1', '4', '5', '9'], [1]), caption: 'tails after 3, 1, 4, 1, 5, 9. Next, x = 2: bisect_left finds k = 1 (first tail ≥ 2 is 4).' },
    { diagram: A(['1', '2', '5', '9'], [1]), caption: 'After x = 2: a length-2 subsequence can end in 2. Then x = 6 replaces 9: tails = [1, 2, 5, 6], length 4, though [1, 2, 5, 6] is not a subsequence of a.' },
    { diagram: G([['P1', 'P2', 'P3', 'P4'], [3, 4, 5, 9], [1, 2, '', ''], [1, '', '', '']], [[3, 0], [2, 1], [1, 2], [2, 3]]), caption: 'Patience piles for the same sequence, each read downward in dealing order: [3, 1, 1], [4, 2], [5], [9, 6]. Each pile is non-increasing; the highlighted tops 1, 2, 5, 6 are the final tails. Four piles = LIS length 4.' },
  ],

  // F — code
  code: [
    {
      id: 'quadratic', title: 'O(n²) DP with reconstruction',
      code: `def lis_quadratic(a):
    n = len(a)
    if n == 0:
        return 0, []
    length = [1] * n                       # L(i): longest ending at i
    parent = [-1] * n
    for i in range(n):
        for j in range(i):
            if a[j] < a[i] and length[j] + 1 > length[i]:
                length[i] = length[j] + 1
                parent[i] = j
    end = max(range(n), key=lambda i: length[i])   # first index with the max
    seq = []
    while end != -1:
        seq.append(a[end])
        end = parent[end]
    return max(length), seq[::-1]

print(lis_quadratic([3, 1, 4, 1, 5, 9, 2, 6]))
print(lis_quadratic([10, 9, 2, 5, 3, 7, 101, 18]))
# (4, [3, 4, 5, 9])
# (4, [2, 5, 7, 101])`,
      walkthrough: [
        { lines: [5, 11], text: 'For each $i$, look at every earlier $j$ with a smaller value and keep the best extension. The strict `>` keeps the first $j$ that achieved the maximum.' },
        { lines: [12, 16], text: 'Start at an index with the largest $L$ (the first such index) and follow parents back to the beginning.' },
      ],
      tests: [
        { input: 'lis_quadratic([])', expected: '(0, [])' },
        { input: 'lis_quadratic([5, 4, 3])', expected: '(1, [5])' },
        { input: 'lis_quadratic([7, 7, 7])', expected: '(1, [7])' },
      ],
    },
    {
      id: 'tails', title: 'O(n log n): tails with indices and parents',
      code: `from bisect import bisect_left

def lis_fast(a):
    tails = []                             # tails[k]: smallest tail of length k + 1
    tail_idx = []                          # index in a of that tail
    parent = [-1] * len(a)
    for i, x in enumerate(a):
        k = bisect_left(tails, x)          # first tail >= x (strict LIS)
        if k == len(tails):
            tails.append(x)
            tail_idx.append(i)
        else:
            tails[k] = x
            tail_idx[k] = i
        parent[i] = tail_idx[k - 1] if k > 0 else -1
    seq = []
    i = tail_idx[-1] if tail_idx else -1
    while i != -1:
        seq.append(a[i])
        i = parent[i]
    return len(tails), seq[::-1], tails

print(lis_fast([3, 1, 4, 1, 5, 9, 2, 6]))
print(lis_fast([3, 4, 1]))
# (4, [1, 4, 5, 6], [1, 2, 5, 6])
# (2, [3, 4], [1, 4])`,
      walkthrough: [
        { lines: [7, 14], text: 'One binary search per element. Append when $x$ is larger than every tail; otherwise it becomes the smaller tail for length $k + 1$.' },
        { lines: [15, 15], text: 'The parent is the element currently ending a subsequence of length $k$, which is smaller than $x$ and earlier in `a`.' },
        { lines: [16, 21], text: 'Walk back from the last element placed at the final position. The returned `tails` shows it is not itself a subsequence: `[1, 2, 5, 6]` and `[1, 4]`.' },
      ],
      tests: [
        { input: 'lis_fast([])[:2]', expected: '(0, [])' },
        { input: 'lis_fast([10, 9, 2, 5, 3, 7, 101, 18])[:2]', expected: '(4, [2, 3, 7, 18])' },
        { input: 'lis_fast([0, 1, 0, 3, 2, 3])[:2]', expected: '(4, [0, 1, 2, 3])' },
      ],
    },
    {
      id: 'strict', title: 'Strict vs non-decreasing: one character',
      code: `from bisect import bisect_left, bisect_right

def longest(a, search):
    tails = []
    for x in a:
        k = search(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(tails)

for a in ([2, 2, 2], [1, 2, 2, 3]):
    print(a, 'strict', longest(a, bisect_left), 'non-decreasing', longest(a, bisect_right))
# [2, 2, 2] strict 1 non-decreasing 3
# [1, 2, 2, 3] strict 3 non-decreasing 4`,
      walkthrough: [
        { lines: [3, 11], text: 'The same loop for both problems; only the search differs.' },
        { lines: [13, 14], text: '`bisect_left` gives the strict answers (1 and 3), `bisect_right` the non-decreasing ones (3 and 4). Swapping them gives each wrong answer from the counterexample.' },
      ],
      tests: [
        { input: 'longest([5, 1, 5, 1, 5], bisect_left), longest([5, 1, 5, 1, 5], bisect_right)', expected: '(2, 3)' },
      ],
    },
    {
      id: 'count', title: 'Number of longest increasing subsequences',
      code: `def count_lis(a):
    n = len(a)
    length = [1] * n
    count = [1] * n
    for i in range(n):
        for j in range(i):
            if a[j] < a[i]:
                if length[j] + 1 > length[i]:
                    length[i], count[i] = length[j] + 1, count[j]
                elif length[j] + 1 == length[i]:
                    count[i] += count[j]
    best = max(length, default=0)
    return sum(c for l, c in zip(length, count) if l == best)

print(count_lis([3, 1, 4, 1, 5, 9, 2, 6]), count_lis([1, 3, 5, 4, 7]), count_lis([2, 2, 2, 2]))
# 4 2 4`,
      walkthrough: [
        { lines: [5, 11], text: 'A longer extension resets the count; an equal one adds its count. Each longest subsequence ending at $i$ is counted once, under its second-to-last index.' },
        { lines: [12, 13], text: 'Sum the counts at every index where a longest subsequence ends. With all values equal, each single element is an LIS: 4.' },
      ],
      tests: [
        { input: 'count_lis([])', expected: '0' },
        { input: 'count_lis([1, 2, 3])', expected: '1' },
      ],
    },
    {
      id: 'envelopes', title: 'Russian doll envelopes: the sort decides everything',
      code: `from bisect import bisect_left

def lis_strict(values):
    tails = []
    for x in values:
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(tails)

def max_envelopes(envelopes):
    order = sorted(envelopes, key=lambda e: (e[0], -e[1]))   # width up, height down
    return lis_strict([h for _, h in order])

def max_envelopes_wrong(envelopes):
    order = sorted(envelopes)                                # width up, height up
    return lis_strict([h for _, h in order])

print(max_envelopes([(1, 1), (1, 2)]), max_envelopes_wrong([(1, 1), (1, 2)]))
print(max_envelopes([(5, 4), (6, 4), (6, 7), (2, 3)]))
# 1 2
# 3`,
      walkthrough: [
        { lines: [13, 15], text: 'Heights descending within a width: two envelopes of the same width can never both be in a strictly increasing run of heights.' },
        { lines: [17, 19], text: 'Heights ascending: `(1, 1)` then `(1, 2)` looks increasing, but equal widths do not nest.' },
        { lines: [22, 22], text: '`(2, 3)` ⊂ `(5, 4)` ⊂ `(6, 7)`: 3.' },
      ],
      tests: [
        { input: 'max_envelopes([(1, 1), (1, 1), (1, 1)])', expected: '1' },
        { input: 'max_envelopes([(4, 5), (4, 6), (6, 7), (2, 3), (1, 1)])', expected: '4' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'brute force over subsequences', worst: '$Θ(2ⁿ · n)$', space: '$O(n)$', why: 'Every subset, checked in $O(n)$.' },
      { operation: 'O(n²) DP (ending at i)', best: '$Θ(n²)$', average: '$Θ(n²)$', worst: '$Θ(n²)$', space: '$O(n)$', why: 'For each $i$, all $j < i$ are scanned regardless of the input: $n(n − 1)/2$ comparisons. Measured $n = 10⁴$: 4.8 s.' },
      { operation: 'tails (patience) method', best: '$Θ(n)$ for a decreasing input (`tails` stays length 1)', average: '$Θ(n log L)$', worst: '$Θ(n log n)$', space: '$O(L)$ (+ $O(n)$ for parents)', why: 'One binary search on a sorted list of length at most $L$ (the LIS length) per element. Measured $n = 10⁴$: 0.0035 s; $10⁶$: 0.48 s.' },
      { operation: 'reconstruction', worst: '$O(L)$ after the main pass', space: '$O(n)$ parents', why: 'One step per element of the LIS.' },
      { operation: 'number of LIS', worst: '$Θ(n²)$', space: '$O(n)$', why: 'Same scan as the $O(n²)$ DP with a count per index; $O(n log n)$ needs a Fenwick tree over values [Advanced].' },
      { operation: 'Russian doll envelopes', worst: '$Θ(n log n)$', space: '$O(n)$', why: 'One sort plus the tails method on heights.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The ratio between the two methods grows with $n$: about 150× at $n = 10³$ (0.044 s vs 0.0003 s) and about 1,400× at $10⁴$. On random data $L ≈ 2√n$, so the binary searches run on lists of length about $2√n$, and the fast method is closer to $n log √n = (n/2) log n$. `bisect` is implemented in C, which makes each search far cheaper than a Python loop over $j$.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'The O(n²) table by hand', level: 'beginner',
      problem: [{ t: 'p', text: 'Compute $L(i)$ and parents for `a = [3, 1, 4, 1, 5, 9, 2, 6]` and recover an LIS.' }],
      steps: [
        { text: '$L(0) = 1$ (3), $L(1) = 1$ (1: nothing smaller before it). $L(2)$: 4 > 3 and 4 > 1, both length 1, so $L(2) = 2$ with parent 0 (the first one found).', state: A(['1', '1', '2', '·', '·', '·', '·', '·'], [2]) },
        { text: '$L(3) = 1$ (the second 1: nothing strictly smaller). $L(4)$: 5 exceeds 3, 1, 4, 1; the best is $L(2) = 2$, so $L(4) = 3$, parent 2. $L(5)$: 9 exceeds everything; best $L(4) = 3$: $L(5) = 4$, parent 4.', state: A(['1', '1', '2', '1', '3', '4', '·', '·'], [5]) },
        { text: '$L(6)$: 2 exceeds only the 1s: $L(6) = 2$, parent 1. $L(7)$: 6 exceeds 3, 1, 4, 1, 5, 2; best $L(4) = 3$: $L(7) = 4$, parent 4.', state: A(['1', '1', '2', '1', '3', '4', '2', '4'], [5, 7]) },
        { text: 'Maximum 4, first at index 5. Parents 5 → 4 → 2 → 0: `[3, 4, 5, 9]`. From index 7 instead: `[3, 4, 5, 6]`.' },
      ],
      takeaway: 'The state fixes the last element; the answer is the best state anywhere, and parents give the subsequence.',
    },
    {
      title: 'The tails method on the same sequence', level: 'easy',
      problem: [{ t: 'p', text: 'Run the tails method on `[3, 1, 4, 1, 5, 9, 2, 6]`, recording parents, and reconstruct.' }],
      steps: [
        { text: '3 → `[3]`. 1 → position 0: `[1]`. 4 → append: `[1, 4]`, parent of index 2 = index 1 (the 1). 1 (index 3) → position 0: `[1, 4]`, `tail_idx[0]` = 3.', state: A(['1', '4'], [1]) },
        { text: '5 → append, parent = index 2 (the 4): `[1, 4, 5]`. 9 → append, parent = index 4: `[1, 4, 5, 9]`.', state: A(['1', '4', '5', '9'], [3]) },
        { text: '2 → position 1 (first tail ≥ 2 is 4), parent = `tail_idx[0]` = index 3: `[1, 2, 5, 9]`. 6 → position 3, parent = `tail_idx[2]` = index 4: `[1, 2, 5, 6]`.', state: A(['1', '2', '5', '6'], [1, 3]) },
        { text: 'Length 4. Walk from `tail_idx[3]` = 7: 6 ← 5 (index 4) ← 4 (index 2) ← 1 (index 1): `[1, 4, 5, 6]`. Not `tails`, which is not a subsequence.' },
      ],
      takeaway: 'tails gives the length; parents recorded at insertion time give an actual subsequence.',
    },
    {
      title: 'Strict vs non-decreasing on [1, 3, 3, 2, 3]', level: 'medium',
      problem: [{ t: 'p', text: 'Compute the longest strictly increasing and the longest non-decreasing subsequence of `[1, 3, 3, 2, 3]` with the tails method.' }],
      steps: [
        { text: 'Strict (`bisect_left`): 1 → `[1]`; 3 → `[1, 3]`; 3 → position 1 (first ≥ 3), replace: `[1, 3]`; 2 → position 1: `[1, 2]`; 3 → append: `[1, 2, 3]`. Length 3 (1, 2, 3).', state: A(['1', '2', '3'], [2]) },
        { text: 'Non-decreasing (`bisect_right`): 1 → `[1]`; 3 → `[1, 3]`; 3 → first > 3 is the end: `[1, 3, 3]`; 2 → first > 2 is position 1: `[1, 2, 3]`; 3 → first > 3 is the end: `[1, 2, 3, 3]`. Length 4 (1, 3, 3, 3).', state: A(['1', '2', '3', '3'], [3]) },
        { text: 'Fewest changes to make the sequence non-decreasing: $5 − 4 = 1$ (change the 2 to 3).' },
      ],
      takeaway: 'Equal values extend a non-decreasing subsequence, so they must be placed after equal tails: bisect_right.',
    },
    {
      title: 'Russian doll envelopes with ties', level: 'hard',
      problem: [{ t: 'p', text: 'Envelopes `[(5, 4), (6, 4), (6, 7), (2, 3)]`. Sort correctly and compute the answer; then show what goes wrong with heights ascending on `[(2, 3), (2, 5), (3, 4), (3, 6)]`.' }],
      steps: [
        { text: 'Sort by (width ascending, height descending): `(2, 3), (5, 4), (6, 7), (6, 4)`. Heights `[3, 4, 7, 4]`.', state: A(['3', '4', '7', '4']) },
        { text: 'Strict LIS of the heights: 3 → `[3]`; 4 → `[3, 4]`; 7 → `[3, 4, 7]`; 4 → position 1, replace: `[3, 4, 7]`. Answer 3: `(2, 3) ⊂ (5, 4) ⊂ (6, 7)`.', state: A(['3', '4', '7'], [2]) },
        { text: 'Second set, heights ascending: order `(2, 3), (2, 5), (3, 4), (3, 6)`, heights `[3, 5, 4, 6]`, LIS 3 (3, 5, 6). Wrong: only two distinct widths exist, so no chain has more than 2 envelopes; 3, 5, 6 uses two width-2 envelopes and two width-3 ones.', state: A(['3', '5', '4', '6'], [0, 1, 3]) },
        { text: 'Heights descending: order `(2, 5), (2, 3), (3, 6), (3, 4)`, heights `[5, 3, 6, 4]`: tails 5 → `[5]`, 3 → `[3]`, 6 → `[3, 6]`, 4 → `[3, 4]`. Answer 2, for example `(2, 3) ⊂ (3, 4)`.', state: A(['5', '3', '6', '4'], [1, 3]) },
      ],
      takeaway: 'The secondary sort key makes equal widths "decreasing", so a strictly increasing run can use at most one envelope per width.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Answer = L(n − 1)', blocks: [
      { t: 'p', text: '$L(i)$ is the longest subsequence **ending at** $i$; the LIS may end anywhere. On `[1, 2, 3, 0]`, $L(3) = 1$ but the answer is 3. Return the maximum over all $i$.' },
    ] },
    { kind: 'mistake', title: 'bisect_left vs bisect_right swapped', blocks: [
      { t: 'p', text: 'Strict needs `bisect_left` (equal values replace), non-decreasing needs `bisect_right` (equal values extend). Wrong choice: `[2, 2, 2]` gives 3 for strict, `[1, 2, 2, 3]` gives 3 for non-decreasing.' },
    ] },
    { kind: 'misconception', title: '"tails is an LIS"', blocks: [
      { t: 'p', text: 'Only its length is meaningful. `[3, 4, 1]` ends with `tails = [1, 4]`, and 1 comes after 4. Use parent pointers to output a subsequence.' },
    ] },
    { kind: 'mistake', title: 'Envelopes sorted with heights ascending', blocks: [
      { t: 'p', text: 'Equal widths then look nestable: `[(1, 1), (1, 2)]` gives 2 instead of 1. Sort with key `(w, -h)`.' },
    ] },
    { kind: 'misconception', title: '"Subsequence" read as "subarray"', blocks: [
      { t: 'p', text: 'A subsequence may skip elements; a subarray may not. The longest increasing **subarray** is a one-pass scan ($O(n)$), not this DP. Check the wording, and ask in an interview.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, all equal, sorted, reversed', blocks: [
      { t: 'p', text: 'Empty → 0 (and `max([])` raises: use `default=0`). All equal → 1 strict, $n$ non-decreasing. Sorted → $n$. Strictly decreasing → 1, and the tails method is $O(n)$ there because `tails` has length 1.' },
    ] },
    { kind: 'mistake', title: 'Counting with a reset on equal lengths', blocks: [
      { t: 'p', text: 'In number of LIS, an equal-length extension must **add** its count, and only a strictly longer one resets it. Resetting on ties undercounts (`[1, 3, 5, 4, 7]` gives 1 instead of 2).' },
    ] },
    { kind: 'interview-pitfall', title: 'Stopping at O(n²)', blocks: [
      { t: 'p', text: 'Interviewers usually ask for the $O(n log n)$ follow-up. Be ready to state the invariant ("smallest tail for each length"), why `tails` is sorted, and what `bisect_left` finds; that explanation is what is being graded, not the five lines of code.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-1d', note: 'State "ending at $i$" with a transition over all earlier $j$: $O(n²)$; also used for chains under any relation (divisibility, word predecessors).' },
    { pattern: 'binary-search', note: 'The tails method is one `bisect_left` (strict) or `bisect_right` (non-decreasing) per element on a sorted array of smallest tails.' },
    { pattern: 'sorting', note: 'Sort first to turn 2D problems into LIS: envelopes by (width up, height down), pairs by end, words by length.' },
    { pattern: 'greedy', note: 'Keeping the smallest tail for each length is a greedy exchange (a smaller tail is never worse); chains of pairs are solved greedily by earliest end.' },
    { pattern: 'dp-subsequence', note: 'LIS is the one-sequence relative of LCS; LIS of a permutation equals LCS with the sorted sequence (String DP).' },
  ],

  // K — problems
  problems: [
    {
      id: 'lis/length', title: 'Longest increasing subsequence', level: 'beginner', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'Given an integer list `nums`, return the length of its longest **strictly** increasing subsequence. An $O(n²)$ solution is expected; the $O(n log n)$ method is in listing 2.' }],
      examples: [
        { input: 'nums = [10, 9, 2, 5, 3, 7, 101, 18]', output: '4', explanation: '[2, 3, 7, 101].' },
        { input: 'nums = [0, 1, 0, 3, 2, 3]', output: '4' },
        { input: 'nums = [7, 7, 7, 7]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 2500$', '$−10⁴ ≤$ `nums[i]` $≤ 10⁴$'],
      hints: [
        'Why does "LIS of the prefix" not lead to a recurrence? What would you need to know about the best subsequence so far?',
        '$L(i)$ = longest increasing subsequence ending at $i$. It extends one ending at some $j < i$ with a smaller value.',
        '$L(i) = 1 + max(L(j))$ over valid $j$; the answer is $max(L)$.',
      ],
      bruteForce: {
        idea: 'Recursively decide, for each element, whether to take it (if larger than the last taken).',
        code: `def length_of_lis(nums):
    def go(i, last):
        if i == len(nums):
            return 0
        best = go(i + 1, last)                       # skip nums[i]
        if last is None or nums[i] > last:
            best = max(best, 1 + go(i + 1, nums[i]))
        return best
    return go(0, None)`,
        time: '$O(2ⁿ)$', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'Ending-at-$i$ DP over all earlier indices.',
        code: `def length_of_lis(nums):
    L = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                L[i] = max(L[i], L[j] + 1)
    return max(L)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Decomposition: an increasing subsequence ending at $i$ is `nums[i]` alone or a subsequence ending at some $j < i$ with `nums[j] < nums[i]`, extended by `nums[i]`; achievability: any such extension is increasing. So $L(i) = 1 + max(L(j))$ (strong induction on $i$). Every increasing subsequence ends somewhere, so the answer is the maximum of $L$. The brute force explores every take/skip choice with the last taken value, which enumerates every increasing subsequence.' },
      ],
      tests: [
        { input: 'length_of_lis([10, 9, 2, 5, 3, 7, 101, 18])', expected: '4' },
        { input: 'length_of_lis([0, 1, 0, 3, 2, 3])', expected: '4' },
        { input: 'length_of_lis([7, 7, 7, 7])', expected: '1' },
        { input: 'length_of_lis([5])', expected: '1' },
        { input: 'length_of_lis([1, 2, 3, 0])', expected: '3' },
        { input: 'length_of_lis([4, 10, 4, 3, 8, 9])', expected: '3' },
      ],
    },
    {
      id: 'lis/pair-chain', title: 'Maximum length of a pair chain', level: 'easy', patterns: ['greedy', 'sorting'],
      statement: [{ t: 'p', text: 'Given pairs `[a, b]` with $a < b$, a pair `[c, d]` can follow `[a, b]` if $b < c$. Return the length of the longest chain (pairs may be used in any order, each at most once).' }],
      examples: [
        { input: 'pairs = [[1, 2], [2, 3], [3, 4]]', output: '2', explanation: '[1, 2] → [3, 4].' },
        { input: 'pairs = [[1, 2], [7, 8], [4, 5]]', output: '3' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$−1000 ≤ a < b ≤ 1000$'],
      hints: [
        'Sort the pairs so that any chain appears in order. By what?',
        'LIS-style DP after sorting by start: $L(i) = 1 + max L(j)$ over $j$ with $b_j < a_i$.',
        'Faster: like activity selection, always take the pair that ends earliest among those that can follow.',
      ],
      bruteForce: {
        idea: 'Sort by start, then the $O(n²)$ "chain ending at $i$" DP.',
        code: `def find_longest_chain(pairs):
    pairs = sorted(pairs)
    L = [1] * len(pairs)
    for i in range(len(pairs)):
        for j in range(i):
            if pairs[j][1] < pairs[i][0]:
                L[i] = max(L[i], L[j] + 1)
    return max(L)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Greedy by earliest end.',
        code: `def find_longest_chain(pairs):
    count, end = 0, float('-inf')
    for a, b in sorted(pairs, key=lambda p: p[1]):
        if a > end:                        # can follow the last chosen pair
            count += 1
            end = b
    return count`,
        time: '$O(n log n)$', space: '$O(n)$ for the sort',
      },
      whyItWorks: [
        { t: 'p', text: '**DP:** in a chain, each pair starts after the previous one ends, hence also after it starts; sorting by start puts every chain in order, and the ending-at-$i$ recurrence applies. **Greedy (stays ahead):** let the greedy choose pairs $g₁, g₂, …$ by earliest end and let $o₁, o₂, …$ be any chain sorted in order. By induction $end(gₖ) ≤ end(oₖ)$: for $k = 1$ the greedy picks the earliest end overall; if $end(gₖ) ≤ end(oₖ) < start(oₖ₊₁)$, then $oₖ₊₁$ is a candidate after $gₖ$, so the greedy\'s next choice ends no later. Hence the greedy never runs out before the optimal chain does, and its length is at least the optimum ([Greedy Algorithms](#greedy), activity selection).' },
      ],
      tests: [
        { input: 'find_longest_chain([[1, 2], [2, 3], [3, 4]])', expected: '2' },
        { input: 'find_longest_chain([[1, 2], [7, 8], [4, 5]])', expected: '3' },
        { input: 'find_longest_chain([[5, 6]])', expected: '1' },
        { input: 'find_longest_chain([[-10, -8], [8, 9], [-5, 0], [6, 10], [-6, -4], [1, 7], [9, 10], [-4, 7]])', expected: '4' },
      ],
    },
    {
      id: 'lis/number-of-lis', title: 'Number of longest increasing subsequences', level: 'medium', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'Return the number of longest strictly increasing subsequences of `nums`. Subsequences are different if their index sets differ.' }],
      examples: [
        { input: 'nums = [1, 3, 5, 4, 7]', output: '2', explanation: '[1, 3, 4, 7] and [1, 3, 5, 7].' },
        { input: 'nums = [2, 2, 2, 2, 2]', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$−10⁶ ≤$ `nums[i]` $≤ 10⁶$'],
      hints: [
        'Alongside $L(i)$, keep $C(i)$ = how many longest subsequences end at $i$.',
        'For each valid $j$: a longer extension replaces $(L, C)$; an equally long one adds $C(j)$.',
        'Sum $C(i)$ over all $i$ with $L(i) = max L$.',
      ],
      bruteForce: {
        idea: 'Enumerate all index subsets; keep the length and count of the longest increasing ones.',
        code: `from itertools import combinations

def find_number_of_lis(nums):
    n = len(nums)
    for size in range(n, 0, -1):
        count = sum(1 for idx in combinations(range(n), size)
                    if all(nums[idx[k]] < nums[idx[k + 1]] for k in range(size - 1)))
        if count:
            return count
    return 0`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Length and count per index; add counts on ties.',
        code: `def find_number_of_lis(nums):
    n = len(nums)
    length = [1] * n
    count = [1] * n
    for i in range(n):
        for j in range(i):
            if nums[j] < nums[i]:
                if length[j] + 1 > length[i]:
                    length[i], count[i] = length[j] + 1, count[j]
                elif length[j] + 1 == length[i]:
                    count[i] += count[j]
    best = max(length)
    return sum(c for l, c in zip(length, count) if l == best)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing $i$, `length[i]` $= L(i)$ and `count[i]` = number of increasing subsequences of length $L(i)$ ending at $i$. Such a subsequence is `nums[i]` alone (when $L(i) = 1$; the initial count 1) or a longest-possible subsequence ending at its second-to-last index $j$ followed by `nums[i]`; it must then have $L(j) = L(i) − 1$. Different $j$ give disjoint groups, and the group for $j$ has `count[j]` members. The update keeps exactly the $j$ with maximal `length[j] + 1`: a strictly longer option discards the groups collected so far, an equal one adds its group. (When $L(i) > 1$, the initial count 1 for "alone" is discarded by the first strictly longer option, as it should be.) Every longest subsequence of the whole list ends at some $i$ with $L(i) = max$, and is counted once there.' },
      ],
      tests: [
        { input: 'find_number_of_lis([1, 3, 5, 4, 7])', expected: '2' },
        { input: 'find_number_of_lis([2, 2, 2, 2, 2])', expected: '5' },
        { input: 'find_number_of_lis([3, 1, 4, 1, 5, 9, 2, 6])', expected: '4' },
        { input: 'find_number_of_lis([1, 2, 4, 3, 5, 4, 7, 2])', expected: '3' },
        { input: 'find_number_of_lis([5])', expected: '1' },
      ],
    },
    {
      id: 'lis/string-chain', title: 'Longest string chain', level: 'medium', patterns: ['dp-1d', 'hash-counting', 'sorting'],
      statement: [{ t: 'p', text: 'Word $u$ is a **predecessor** of $v$ if inserting exactly one letter anywhere into $u$ gives $v$. A chain is a sequence of words where each is a predecessor of the next. Given a list of distinct words, return the length of the longest chain.' }],
      examples: [
        { input: 'words = ["a", "b", "ba", "bca", "bda", "bdca"]', output: '4', explanation: 'a → ba → bda → bdca.' },
        { input: 'words = ["xbc", "pcxbcf", "xb", "cxbc", "pcxbc"]', output: '5' },
        { input: 'words = ["abcd", "dbqca"]', output: '1' },
      ],
      constraints: ['$1 ≤$ `len(words)` $≤ 1000$', '$1 ≤$ word length $≤ 16$, lowercase letters'],
      hints: [
        'A predecessor is exactly one letter shorter. Process words by increasing length.',
        'State: $best(w)$ = longest chain ending with word $w$.',
        'The predecessors of $w$ are among the strings obtained by deleting one letter: look them up in a dictionary.',
      ],
      bruteForce: {
        idea: 'LIS-style DP over pairs: sort by length and test every earlier word for being a predecessor.',
        code: `def longest_str_chain(words):
    def is_pred(u, v):
        return len(v) == len(u) + 1 and any(v[:k] + v[k + 1:] == u for k in range(len(v)))
    words = sorted(words, key=len)
    best = [1] * len(words)
    for i in range(len(words)):
        for j in range(i):
            if is_pred(words[j], words[i]):
                best[i] = max(best[i], best[j] + 1)
    return max(best)`,
        time: '$O(n² · ℓ²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'By increasing length, generate the $ℓ$ one-letter deletions of each word and look them up.',
        code: `def longest_str_chain(words):
    best = {}
    for w in sorted(words, key=len):
        best[w] = 1 + max((best.get(w[:k] + w[k + 1:], 0) for k in range(len(w))), default=0)
    return max(best.values())`,
        time: '$O(n log n + n · ℓ²)$', space: '$O(n · ℓ)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The predecessor relation strictly increases length, so it defines a DAG and sorting by length is a topological order. $best(w) = 1 + max(best(u))$ over predecessors $u$ of $w$ is the ending-at-$w$ recurrence of LIS with "<" replaced by "is a predecessor of" (decomposition: drop the last word of a chain; achievability: append $w$ to a chain ending at a predecessor). The predecessors of $w$ are exactly the words in the list equal to $w$ with one letter deleted, so trying all $ℓ$ deletions finds them all (missing ones count 0). Each deletion costs $O(ℓ)$ to build and hash.' },
      ],
      tests: [
        { input: 'longest_str_chain(["a", "b", "ba", "bca", "bda", "bdca"])', expected: '4' },
        { input: 'longest_str_chain(["xbc", "pcxbcf", "xb", "cxbc", "pcxbc"])', expected: '5' },
        { input: 'longest_str_chain(["abcd", "dbqca"])', expected: '1' },
        { input: 'longest_str_chain(["a", "ab", "ac", "bd", "abc", "abd", "abdd"])', expected: '4' },
      ],
    },
    {
      id: 'lis/russian-doll', title: 'Russian doll envelopes', level: 'hard', patterns: ['binary-search', 'sorting'],
      statement: [
        { t: 'p', text: 'Envelopes are given as `[w, h]`. One envelope fits into another if both its width and height are strictly smaller (no rotation). Return the maximum number of envelopes that can be nested one inside the other. $n$ up to $10⁵$, so $O(n²)$ is too slow.' },
        { t: 'p', text: 'Justify the sort order with a proof and a counterexample for the obvious alternative.' },
      ],
      examples: [
        { input: 'envelopes = [[5, 4], [6, 4], [6, 7], [2, 3]]', output: '3' },
        { input: 'envelopes = [[1, 1], [1, 1], [1, 1]]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ w, h ≤ 10⁵$'],
      hints: [
        'Sort by width; then a chain is an increasing subsequence of heights. What about equal widths?',
        'Equal widths must not both appear in a strictly increasing run of heights. Which secondary order guarantees that?',
        'Sort by `(w, -h)` and run the strict tails method on the heights.',
      ],
      bruteForce: {
        idea: 'Sort by width, then the $O(n²)$ DP comparing both dimensions.',
        code: `def max_envelopes(envelopes):
    env = sorted(envelopes)
    L = [1] * len(env)
    for i in range(len(env)):
        for j in range(i):
            if env[j][0] < env[i][0] and env[j][1] < env[i][1]:
                L[i] = max(L[i], L[j] + 1)
    return max(L)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Width ascending, height descending; strict LIS of heights with `bisect_left`.',
        code: `from bisect import bisect_left

def max_envelopes(envelopes):
    tails = []
    for _, h in sorted(envelopes, key=lambda e: (e[0], -e[1])):
        k = bisect_left(tails, h)
        if k == len(tails):
            tails.append(h)
        else:
            tails[k] = h
    return len(tails)`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Deep dive proof: after sorting by $(w, −h)$, nesting chains correspond exactly to strictly increasing subsequences of the heights (a chain has increasing widths and heights, so it appears in order with increasing heights; conversely, equal widths come with non-increasing heights, so a strictly increasing run has at most one envelope per width and hence strictly increasing widths). Counterexample for `(w, h)` ascending: `[[1, 1], [1, 2]]` gives heights `[1, 2]` and the answer 2, but equal widths do not nest (true answer 1). The tails method computes the strict LIS ($O(n log n)$, proved in the deep dive). The brute force checks both dimensions directly, so it needs no tie rule.' },
      ],
      tests: [
        { input: 'max_envelopes([[5, 4], [6, 4], [6, 7], [2, 3]])', expected: '3' },
        { input: 'max_envelopes([[1, 1], [1, 1], [1, 1]])', expected: '1' },
        { input: 'max_envelopes([[1, 1], [1, 2]])', expected: '1' },
        { input: 'max_envelopes([[4, 5], [4, 6], [6, 7], [2, 3], [1, 1]])', expected: '4' },
        { input: 'max_envelopes([[2, 100], [3, 200], [4, 300], [5, 500], [5, 400], [5, 250], [6, 370], [6, 360], [7, 380]])', expected: '5' },
      ],
    },
    {
      id: 'lis/k-increasing', title: 'Minimum operations to make an array K-increasing', level: 'interview', patterns: ['binary-search', 'dp-1d'],
      statement: [
        { t: 'p', text: 'An array `arr` is **K-increasing** if `arr[i - k] <= arr[i]` for every $i ≥ k$. In one operation you may change any element to any positive integer. Return the minimum number of operations to make `arr` K-increasing.' },
        { t: 'p', text: 'Explain the decomposition, why the condition is non-decreasing (and which `bisect` follows), and prove that $n$ minus the kept elements is optimal.' },
      ],
      examples: [
        { input: 'arr = [5, 4, 3, 2, 1], k = 1', output: '4' },
        { input: 'arr = [4, 1, 5, 2, 6, 2], k = 2', output: '0' },
        { input: 'arr = [4, 1, 5, 2, 6, 2], k = 3', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤$ `arr[i]`, $k ≤ n$'],
      hints: [
        'The condition only compares elements whose indices differ by $k$. Split the array into $k$ independent sequences.',
        'Each sequence `arr[r], arr[r + k], arr[r + 2k], …` must be non-decreasing. Which elements can you keep unchanged?',
        'Keep a longest **non-decreasing** subsequence of each (tails with `bisect_right`), change the rest.',
      ],
      bruteForce: {
        idea: 'For each residue class, try every subset of elements to keep (largest first) and check that it is non-decreasing.',
        code: `from itertools import combinations

def k_increasing(arr, k):
    ops = 0
    for r in range(k):
        seq = arr[r::k]
        for size in range(len(seq), -1, -1):
            if any(all(seq[c[t]] <= seq[c[t + 1]] for t in range(size - 1))
                   for c in combinations(range(len(seq)), size)):
                ops += len(seq) - size
                break
    return ops`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For each residue class: length minus its longest non-decreasing subsequence (`bisect_right`).',
        code: `from bisect import bisect_right

def k_increasing(arr, k):
    ops = 0
    for r in range(k):
        tails = []
        seq = arr[r::k]
        for x in seq:
            j = bisect_right(tails, x)     # non-decreasing: equal values extend
            if j == len(tails):
                tails.append(x)
            else:
                tails[j] = x
        ops += len(seq) - len(tails)
    return ops`,
        time: '$O(n log(n / k))$', space: '$O(n / k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Decomposition.** Each condition `arr[i - k] <= arr[i]` links two indices with the same remainder mod $k$, so the classes are independent and each class, read in order, must be **non-decreasing** (the condition uses `<=`). **Lower bound:** the unchanged elements of a class must themselves be non-decreasing, so at most its longest non-decreasing subsequence (LNDS) is kept, and at least `len − LNDS` are changed. **Achievable:** keep an LNDS and set every other element to the nearest kept value before it (or the first kept value, for elements before it; any positive value if nothing is kept). The result is non-decreasing because each changed element equals a neighbouring kept value and kept values are non-decreasing. **Search:** equal values extend a non-decreasing subsequence, so `bisect_right` (with `bisect_left`, `[2, 2, 2]` would count as needing 2 operations). Each class of size $m ≈ n/k$ costs $O(m log m)$.' },
      ],
      tests: [
        { input: 'k_increasing([5, 4, 3, 2, 1], 1)', expected: '4' },
        { input: 'k_increasing([4, 1, 5, 2, 6, 2], 2)', expected: '0' },
        { input: 'k_increasing([4, 1, 5, 2, 6, 2], 3)', expected: '2' },
        { input: 'k_increasing([2, 2, 2, 2], 1)', expected: '0' },
        { input: 'k_increasing([12, 6, 12, 6, 14, 2, 13, 17, 3, 8, 11, 7, 4, 11, 18, 8, 8, 3], 1)', expected: '12' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-state', prompt: [{ t: 'p', text: 'Why is the $O(n²)$ state "LIS **ending at** $i$" rather than "LIS of the prefix up to $i$"?' }], options: [
        { text: 'Whether a later element can extend a subsequence depends on its last value, which the prefix state forgets', correct: true, why: 'On [1, 5, 2, 3], both [1, 5] and [1, 2] have length 2, but only the second can be extended by 3.' },
        { text: 'The prefix version is slower but also correct', correct: false, why: 'There is no recurrence for it from smaller prefix values alone.' },
        { text: 'The LIS always ends at the last index', correct: false, why: 'It may end anywhere: [1, 2, 3, 0].' },
        { text: 'To allow binary search', correct: false, why: 'The binary search belongs to the tails method, a different state.' },
      ] },
      { type: 'truefalse', id: 'kc-tails', prompt: [{ t: 'p', text: 'At the end of the tails method, `tails` is a longest increasing subsequence of the input.' }], answer: false, why: 'Only its length is guaranteed: [3, 4, 1] ends with tails [1, 4], and 1 comes after 4.' },
      { type: 'mcq', id: 'kc-bisect', prompt: [{ t: 'p', text: 'Which search computes the longest **non-decreasing** subsequence with the tails method?' }], options: [
        { text: '`bisect_right`', correct: true, why: 'An equal value can follow, so $x$ goes after equal tails.' },
        { text: '`bisect_left`', correct: false, why: 'That replaces an equal tail: [1, 2, 2, 3] gives 3 instead of 4.' },
        { text: 'Either; they only differ for duplicates', correct: false, why: 'Duplicates are exactly the case that matters.' },
        { text: 'Linear search from the left', correct: false, why: 'Correct only with the right comparison, and $O(n)$ per element.' },
      ] },
      { type: 'short', id: 'kc-tails-run', prompt: [{ t: 'p', text: 'Run the strict tails method on `[2, 6, 3, 4, 1]`. What is `tails` at the end? Write it as a Python list.' }], accept: ['[1, 3, 4]', '[1,3,4]'], why: '2 → [2]; 6 → [2, 6]; 3 → [2, 3]; 4 → [2, 3, 4]; 1 → [1, 3, 4]. Length 3 (2, 3, 4).' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-invariant', prompt: [{ t: 'p', text: 'In the tails method, element $x$ is placed at $k$ = `bisect_left(tails, x)`. Why can it not improve `tails[j]` for $j > k$?' }], options: [
        { text: 'Ending a length-$(j + 1)$ subsequence needs a length-$j$ one ending below $x$, but `tails[j − 1] ≥ tails[k] ≥ x`', correct: true, why: 'Sortedness of tails plus the definition of $k$.' },
        { text: 'Because $x$ is smaller than every tail', correct: false, why: 'Not necessarily; only `tails[k] ≥ x`.' },
        { text: 'Because each element may change only one entry by definition', correct: false, why: 'That is a property to be proved, not an assumption.' },
        { text: 'It can; the algorithm is a heuristic', correct: false, why: 'It is exact; the proof covers all three ranges of $j$.' },
      ] },
      { type: 'mcq', id: 'mcq-envelope', prompt: [{ t: 'p', text: 'For Russian doll envelopes, why sort heights **descending** within equal widths?' }], options: [
        { text: 'So a strictly increasing subsequence of heights contains at most one envelope per width', correct: true, why: 'Equal widths cannot nest; descending heights make them unusable together.' },
        { text: 'To make the sort stable', correct: false, why: 'Stability is irrelevant to correctness here.' },
        { text: 'Because larger envelopes should come first', correct: false, why: 'Widths still go ascending.' },
        { text: 'It does not matter', correct: false, why: '[(1, 1), (1, 2)] gives 2 with ascending heights; the answer is 1.' },
      ] },
      { type: 'complexity', id: 'cx-tails', prompt: [{ t: 'p', text: 'The tails method on a strictly **decreasing** input of length $n$. Time:' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'tails never grows beyond length 1, so each binary search is $O(1)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is the worst case, for inputs whose LIS is long (sorted input).' },
        { text: '$Θ(n²)$', correct: false, why: 'That is the quadratic DP.' },
        { text: '$Θ(log n)$', correct: false, why: 'Every element is processed.' },
      ] },
      { type: 'trace', id: 'trace-count', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def f(a):
    n = len(a)
    length, count = [1] * n, [1] * n
    for i in range(n):
        for j in range(i):
            if a[j] < a[i]:
                if length[j] + 1 > length[i]:
                    length[i], count[i] = length[j] + 1, count[j]
                elif length[j] + 1 == length[i]:
                    count[i] += count[j]
    return length, count

print(f([1, 2, 1, 3]))`, answer: '([1, 2, 1, 3], [1, 1, 1, 1])', why: 'Index 1 extends index 0: length 2, count 1. Index 2 (value 1) has no strictly smaller value before it: length 1, count 1. Index 3: from index 0 → length 2 (count 1); from index 1 → length 3, which resets the count to 1; from index 2 → length 2, shorter, ignored. One LIS of length 3: [1, 2, 3].' },
      { type: 'mcq', id: 'mcq-dilworth', prompt: [{ t: 'p', text: '[Advanced] Each interceptor can hit a sequence of missiles whose heights never increase. What is the fewest interceptors needed for heights `[5, 3, 4, 2, 6, 1]`?' }], options: [
        { text: '3 (the strict LIS length, e.g. 3, 4, 6)', correct: true, why: 'Fewest non-increasing subsequences = strict LIS (Dilworth/Mirsky). Piles: [5, 3, 2, 1], [4], [6].' },
        { text: '2', correct: false, why: '3, 4, 6 must go to three different interceptors.' },
        { text: '4 (the longest non-increasing subsequence)', correct: false, why: 'That is how many missiles one interceptor can hit at most, not how many interceptors are needed.' },
        { text: '6', correct: false, why: 'Interceptors can share missiles in non-increasing order.' },
      ] },
      { type: 'truefalse', id: 'tf-subarray', prompt: [{ t: 'p', text: 'The longest strictly increasing **subarray** (contiguous) can also be found in $O(n)$ with one scan.' }], answer: true, why: 'Keep the length of the current increasing run and reset it to 1 when `a[i] <= a[i − 1]`. Contiguity removes the choice that makes the subsequence version a DP.' },
    ],
    conceptual: [
      { id: 'con-tails', question: 'State the invariant of the tails method, prove that tails stays strictly increasing, and prove that one bisect_left update per element maintains the invariant. Why is tails not an LIS?',
        modelAnswer: [
          { t: 'p', text: '**Invariant:** `tails[k]` is the smallest last value of a strictly increasing subsequence of length $k + 1$ in the processed prefix. **Sorted:** a subsequence of length $k + 2$ ending at `tails[k + 1]` has a length-$(k + 1)$ prefix ending at a smaller value, so `tails[k]` < `tails[k + 1]`. **Update:** $k$ = first index with `tails[k] ≥ x`. For length $k + 1$, $x$ ends one (extend the subsequence ending at `tails[k − 1] < x`, or $x$ alone if $k = 0$), and $x ≤$ `tails[k]`, so it becomes the new smallest tail. For shorter lengths $x$ is too large to improve. For longer lengths it would need a length-$j$ subsequence ending below $x$, but those all end at ≥ `tails[k]` ≥ $x$. So exactly one entry changes (or one is appended), and `len(tails)` is the LIS length. **Not an LIS:** the entries can come from different subsequences: `[3, 4, 1]` gives `[1, 4]`, which is not a subsequence. Parent pointers recorded at insertion fix that.' },
        ],
        rubric: ['Correct invariant (smallest tail per length)', 'Proof that tails is strictly increasing', 'Three-case proof of the update', 'Counterexample showing tails is not a subsequence'] },
      { id: 'con-envelopes', question: 'Reduce Russian doll envelopes to LIS. Prove that the reduction is correct and give a counterexample for sorting heights ascending within equal widths.',
        modelAnswer: [
          { t: 'p', text: 'Sort by width ascending and height descending, then take the strict LIS of the heights. Every nesting chain has strictly increasing widths and heights, so it appears in this order with strictly increasing heights: an increasing subsequence. Conversely, in an increasing subsequence two envelopes of the same width cannot both appear (their heights are non-increasing in the order), so the widths strictly increase as well, and each envelope nests in the next. So the maximum chain equals the LIS. With heights ascending, `[(1, 1), (1, 2)]` has increasing heights 1, 2 and gives 2, but equal widths do not nest: the answer is 1.' },
        ],
        rubric: ['Correct sort key (w asc, h desc)', 'Chain ⇒ increasing subsequence', 'Increasing subsequence ⇒ chain (one per width)', 'Counterexample with equal widths'] },
      { id: 'con-strict', question: 'Explain when to use bisect_left and when bisect_right in the tails method, and give a problem whose answer depends on the choice.',
        modelAnswer: [
          { t: 'p', text: 'The search finds where $x$ goes: the first tail that $x$ cannot follow. For a strictly increasing subsequence, $x$ can follow only smaller values, so it goes to the first tail ≥ $x$: `bisect_left`. For non-decreasing, $x$ can follow equal values, so it goes to the first tail > $x$: `bisect_right`. `[2, 2, 2]`: strict 1, non-decreasing 3; using `bisect_right` for strict gives 3. Problems: Russian doll envelopes needs strict (equal heights do not nest), while "fewest changes to make an array sorted" or K-increasing needs non-decreasing (equal neighbours are allowed), where `bisect_left` would change elements that could stay.' },
        ],
        rubric: ['Strict → bisect_left, non-decreasing → bisect_right with the reason', 'Concrete counterexample', 'One problem of each kind'] },
    ],
    codingExercises: [
      { id: 'ex-sequence', prompt: [{ t: 'p', text: 'Write `lis_sequence(a)`: return one longest strictly increasing subsequence of `a` (as a list of values) in $O(n log n)$, using tails with indices and parent pointers.' }],
        starterCode: `def lis_sequence(a):
    # your code here
    pass`,
        solution: `from bisect import bisect_left

def lis_sequence(a):
    tails, tail_idx = [], []
    parent = [-1] * len(a)
    for i, x in enumerate(a):
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
            tail_idx.append(i)
        else:
            tails[k] = x
            tail_idx[k] = i
        parent[i] = tail_idx[k - 1] if k else -1
    seq, i = [], (tail_idx[-1] if tail_idx else -1)
    while i != -1:
        seq.append(a[i])
        i = parent[i]
    return seq[::-1]`,
        tests: [
          { input: 'len(lis_sequence([10, 9, 2, 5, 3, 7, 101, 18]))', expected: '4' },
          { input: '(lambda s: all(x < y for x, y in zip(s, s[1:])) and len(s))(lis_sequence([3, 1, 4, 1, 5, 9, 2, 6]))', expected: '4' },
          { input: '(lambda a, s: all(x < y for x, y in zip(s, s[1:])) and (lambda it: all(v in it for v in s))(iter(a)) and len(s))([5, 1, 6, 2, 7, 3, 8], lis_sequence([5, 1, 6, 2, 7, 3, 8]))', expected: '4' },
          { input: 'lis_sequence([])', expected: '[]' },
        ] },
      { id: 'ex-lnds', prompt: [{ t: 'p', text: 'Write `min_deletions_to_sort(a)`: the fewest elements to delete so that the rest is non-decreasing, in $O(n log n)$.' }],
        starterCode: `def min_deletions_to_sort(a):
    # your code here
    pass`,
        solution: `from bisect import bisect_right

def min_deletions_to_sort(a):
    tails = []
    for x in a:
        k = bisect_right(tails, x)         # equal values may stay together
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(a) - len(tails)`,
        tests: [
          { input: 'min_deletions_to_sort([1, 3, 3, 2, 3])', expected: '1' },
          { input: 'min_deletions_to_sort([5, 4, 3])', expected: '2' },
          { input: 'min_deletions_to_sort([2, 2, 2])', expected: '0' },
          { input: 'min_deletions_to_sort([])', expected: '0' },
        ] },
      { id: 'ex-interceptors', prompt: [{ t: 'p', text: '[Advanced] Write `interceptors(heights)`: each interceptor shoots down missiles in the given order, and each missile it hits must be no higher than the previous one it hit. Return the fewest interceptors that can shoot down all missiles (Dilworth: the strict LIS length). Use patience piles.' }],
        starterCode: `def interceptors(heights):
    # your code here
    pass`,
        solution: `from bisect import bisect_left

def interceptors(heights):
    tops = []                              # top (last hit) of each pile, increasing
    for h in heights:
        k = bisect_left(tops, h)           # leftmost pile whose top >= h
        if k == len(tops):
            tops.append(h)                 # no interceptor can take it: a new one
        else:
            tops[k] = h
    return len(tops)`,
        tests: [
          { input: 'interceptors([5, 3, 4, 2, 6, 1])', expected: '3' },
          { input: 'interceptors([389, 207, 155, 300, 299, 170, 158, 65])', expected: '2' },
          { input: 'interceptors([4, 4, 4])', expected: '1' },
          { input: 'interceptors([1, 2, 3, 4])', expected: '4' },
        ] },
    ],
    masteryChallenge: {
      id: 'lis/mountain-removals', title: 'Minimum removals to make a mountain array', level: 'hard', patterns: ['binary-search', 'dp-1d'],
      statement: [
        { t: 'p', text: 'An array is a **mountain** if it has length at least 3 and there is an index $p$ with $0 < p < len − 1$ such that the elements strictly increase up to $p$ and strictly decrease after it. Given `nums` (guaranteed to contain a mountain as a subsequence), return the minimum number of elements to remove so that the rest is a mountain. Aim for $O(n log n)$.' },
        { t: 'p', text: 'Explain the state for each possible peak, why both sides must have length at least 2, and how to get "LIS ending at $i$" from the tails method.' },
      ],
      examples: [
        { input: 'nums = [1, 3, 1]', output: '0' },
        { input: 'nums = [2, 1, 1, 5, 6, 2, 3, 1]', output: '3', explanation: 'Keep [1, 5, 6, 3, 1] (or [1, 5, 6, 2, 1]).' },
        { input: 'nums = [4, 3, 2, 1, 1, 2, 3, 1]', output: '4' },
      ],
      constraints: ['$3 ≤ n ≤ 10⁵$', '$1 ≤$ `nums[i]` $≤ 10⁹$', 'a mountain subsequence exists'],
      hints: [
        'Fix the peak $p$. The kept left part is an increasing subsequence ending at $p$; the right part a decreasing one starting at $p$. They are independent.',
        '$up(i)$ = LIS ending at $i$; $down(i)$ = longest strictly decreasing subsequence starting at $i$ = LIS ending at $i$ of the reversed array. Keep $up(p) + down(p) − 1$ elements.',
        'A peak needs $up(p) ≥ 2$ and $down(p) ≥ 2$. In the tails method, the position $k$ where element $i$ lands means $up(i) = k + 1$.',
      ],
      bruteForce: {
        idea: 'Try every subsequence, largest first, and test whether it is a mountain.',
        code: `from itertools import combinations

def minimum_mountain_removals(nums):
    def is_mountain(s):
        if len(s) < 3:
            return False
        p = s.index(max(s))
        return (0 < p < len(s) - 1 and
                all(s[i] < s[i + 1] for i in range(p)) and
                all(s[i] > s[i + 1] for i in range(p, len(s) - 1)))
    n = len(nums)
    for size in range(n, 2, -1):
        for idx in combinations(range(n), size):
            if is_mountain([nums[i] for i in idx]):
                return n - size
    return n`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Tails method left to right gives $up(i)$; right to left gives $down(i)$; maximize $up + down − 1$ over valid peaks.',
        code: `from bisect import bisect_left

def ending_lengths(a):
    """length of the longest strictly increasing subsequence ending at each i"""
    tails, out = [], []
    for x in a:
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
        out.append(k + 1)
    return out

def minimum_mountain_removals(nums):
    n = len(nums)
    up = ending_lengths(nums)
    down = ending_lengths(nums[::-1])[::-1]
    keep = max(up[p] + down[p] - 1 for p in range(n) if up[p] >= 2 and down[p] >= 2)
    return n - keep`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Peak decomposition.** In a mountain subsequence with peak at original index $p$, the elements before the peak form a strictly increasing subsequence ending at $p$, and the elements after it a strictly decreasing subsequence starting at $p$. The two parts use disjoint index ranges (before and after $p$), so they can be chosen independently, and the best mountain with peak $p$ keeps $up(p) + down(p) − 1$ elements (the peak counted once). Conversely, any increasing subsequence ending at $p$ followed by any decreasing one starting at $p$ is a mountain, provided both have at least 2 elements (the peak may not be at either end). Maximizing over $p$ gives the most elements kept; the answer is $n$ minus that.' },
        { t: 'p', text: '**$up(i)$ from tails.** When element $i$ lands at position $k$, the invariant says that `tails[k − 1]` $<$ `nums[i]` is the last value of some increasing subsequence of length $k$ before $i$, so a subsequence of length $k + 1$ ends at $i$; and none of length $k + 2$ does, since that would need one of length $k + 1$ ending below `nums[i]`, i.e. `tails[k]` $<$ `nums[i]`, contradicting the choice of $k$. So $up(i) = k + 1$. $down(i)$ is the same quantity on the reversed array (a strictly decreasing subsequence starting at $i$ read backwards is strictly increasing ending at $i$). Two passes of $O(n log n)$ and one linear scan.' },
      ],
      tests: [
        { input: 'minimum_mountain_removals([1, 3, 1])', expected: '0' },
        { input: 'minimum_mountain_removals([2, 1, 1, 5, 6, 2, 3, 1])', expected: '3' },
        { input: 'minimum_mountain_removals([4, 3, 2, 1, 1, 2, 3, 1])', expected: '4' },
        { input: 'minimum_mountain_removals([1, 2, 3, 4, 4, 3, 2, 1])', expected: '1' },
        { input: 'minimum_mountain_removals([100, 92, 89, 77, 74, 66, 64, 66, 64])', expected: '6' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**LIS:** longest strictly increasing subsequence (not subarray). State $L(i)$ = longest **ending at** $i$ (the future needs the last value); $L(i) = 1 + max L(j)$ over $j < i$, $a[j] < a[i]$; answer $max L$. $O(n²)$ (measured 4.8 s at $n = 10⁴$).',
      '**Reconstruction:** parent = the $j$ that achieved the max; walk back from the best end.',
      '**Tails method:** `tails[k]` = smallest last value of an increasing subsequence of length $k + 1$. Strictly increasing; $x$ goes to `bisect_left(tails, x)` (replace or append). $O(n log n)$ (0.0035 s at $10⁴$, 0.48 s at $10⁶$). `tails` is **not** an LIS (`[3, 4, 1]` → `[1, 4]`); record `parent[i] = tail_idx[k − 1]` at insertion.',
      '**Strict vs non-decreasing:** `bisect_left` vs `bisect_right`. Wrong choice: `[2, 2, 2]` → 3 for strict; `[1, 2, 2, 3]` → 3 for non-decreasing.',
      '**Counting LIS:** (length, count) per index; a longer extension resets, an equal one adds. $O(n²)$.',
      '**Envelopes:** sort by `(w, -h)`, strict LIS on heights; ascending heights fail on `[(1, 1), (1, 2)]`. Chains: pairs (greedy by end), words (predecessor DAG by length), divisible subsets.',
      '**Fewest changes / deletions to sort** = $n − $ longest non-decreasing; K-increasing does it per residue class.',
      '[Advanced] **Patience piles = tails:** fewest non-increasing subsequences covering the sequence = strict LIS (Dilworth/Mirsky); $L · D ≥ n$ (Erdős–Szekeres). Random inputs: $L ≈ 2√n$ (measured 1,982 at $10⁶$).',
    ],
    complexity: [
      { operation: 'O(n²) DP', worst: '$Θ(n²)$', space: '$O(n)$', why: 'All earlier $j$ for every $i$.' },
      { operation: 'tails method', worst: '$Θ(n log n)$', space: '$O(n)$', why: 'One binary search on a sorted list of length ≤ $L$ per element.' },
      { operation: 'number of LIS', worst: '$Θ(n²)$', space: '$O(n)$', why: 'Length and count per index.' },
    ],
    templates: [
      { id: 'tpl-quadratic', title: 'O(n²) LIS, any "can follow" relation', code: `def longest_chain(items, follows):
    """follows(x, y): y may come right after x. items in a valid order."""
    L = [1] * len(items)
    for i in range(len(items)):
        for j in range(i):
            if follows(items[j], items[i]):
                L[i] = max(L[i], L[j] + 1)
    return max(L, default=0)

print(longest_chain([3, 1, 4, 1, 5, 9, 2, 6], lambda x, y: x < y))
# 4` },
      { id: 'tpl-tails', title: 'Tails method (strict; bisect_right for non-decreasing)', code: `from bisect import bisect_left

def lis_length(a):
    tails = []
    for x in a:
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(tails)

print(lis_length([10, 9, 2, 5, 3, 7, 101, 18]))
# 4` },
      { id: 'tpl-envelopes', title: '2D chain: sort, then LIS on the second key', code: `from bisect import bisect_left

def nest(pairs):
    tails = []
    for _, h in sorted(pairs, key=lambda p: (p[0], -p[1])):
        k = bisect_left(tails, h)
        tails[k:k + 1] = [h]               # replace or append
    return len(tails)

print(nest([(5, 4), (6, 4), (6, 7), (2, 3)]))
# 3` },
    ],
  },

  flashcards: [
    { id: 'fc-state', front: 'O(n²) LIS state and recurrence?', back: 'L(i) = longest ending at i = 1 + max L(j) over j < i with a[j] < a[i]; answer max L.' },
    { id: 'fc-why-end', front: 'Why "ending at i"?', back: 'Extending a subsequence depends on its last value; the prefix-LIS value forgets it.' },
    { id: 'fc-tails', front: 'What is tails[k]?', back: 'The smallest last value of an increasing subsequence of length k + 1 seen so far.' },
    { id: 'fc-sorted', front: 'Why is tails sorted?', back: 'A length-(k+2) subsequence ending at tails[k+1] has a length-(k+1) prefix ending lower.' },
    { id: 'fc-update', front: 'Tails update for x?', back: 'k = bisect_left(tails, x): append if k = len, else tails[k] = x. O(log n).' },
    { id: 'fc-not-lis', front: 'Is tails an LIS?', back: 'No: [3, 4, 1] → tails [1, 4]. Use parent[i] = tail_idx[k − 1].' },
    { id: 'fc-strict', front: 'Strict vs non-decreasing in the tails method?', back: 'bisect_left vs bisect_right. [2,2,2]: 1 vs 3.' },
    { id: 'fc-count', front: 'Counting LIS?', back: 'length and count per i; longer → reset count, equal → add count; sum counts at max length.' },
    { id: 'fc-env', front: 'Russian doll sort key?', back: '(w ascending, h descending), then strict LIS on h. Ascending h fails on [(1,1),(1,2)].' },
    { id: 'fc-dilworth', front: 'Fewest non-increasing subsequences to cover a sequence?', back: 'The strict LIS length (patience piles; Dilworth/Mirsky).' },
    { id: 'fc-speed', front: 'Measured LIS speeds (CPython)?', back: 'n = 10⁴: O(n²) 4.8 s vs tails 0.0035 s; 10⁶ tails 0.48 s.' },
    { id: 'fc-random', front: 'LIS of a random sequence?', back: 'About 2√n (measured 194 at 10⁴, 1,982 at 10⁶).' },
  ],
};
