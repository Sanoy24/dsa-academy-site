// Chapter · Meet in the Middle [Advanced]. Data only (schema v1).
// Builds on backtracking (enumerating subsets), binary-search (bisect) and bit-manipulation (masks).
// Contents: splitting 2ⁿ into two halves of 2^(n/2); generating half sums; combining for existence,
// counting, closest and range questions (hash map, two pointers, bisect); when the split helps and
// when it does not; comparison with subset-sum DP; memory; recovering a subset; bidirectional BFS and
// baby-step giant-step.
// Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });

export default {
  schemaVersion: 1,
  id: 'meet-in-the-middle',

  // A — objectives
  objectives: [
    'Turn a search over $2ⁿ$ subsets into two searches over $2^(n/2)$ and a fast **combine** step.',
    'Generate all sums of one half in time proportional to their number.',
    'Combine halves for **existence**, **counting**, **closest** and **range** questions with a hash map, two pointers or `bisect`, and justify the choice.',
    'Recognize when the technique does **not** apply, and when subset-sum DP or plain brute force is better.',
    'Count the memory cost, usually the real limit.',
    'Apply the same idea to shortest paths (**bidirectional BFS**) and to discrete logarithms.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'backtracking': 'You need to enumerate all subsets and to see them as a tree of take/skip decisions with $2ⁿ$ leaves.',
    'binary-search': 'You need lower and upper bound on a sorted list: `bisect_left` and `bisect_right`.',
    'bit-manipulation': 'You need a bit mask as the name of a subset: bit $i$ set means item $i$ is chosen.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You have 40 gift cards with odd balances in the millions and want to know whether some of them add up to exactly the price of a purchase. Trying all subsets means $2⁴⁰ ≈ 10¹²$ sums. The usual dynamic program needs a table as large as the price itself, hundreds of millions of entries.' },
    { t: 'p', text: 'Now split the cards into two piles of 20. Two friends each list every total they can make from their own pile: about a million totals each. Then the only question is whether some number on the first list and some number on the second add up to the price, and for that nobody needs to try all pairs: look up "price minus mine" on the other list. Two million totals instead of a trillion. In Python the whole job takes about half a second.' },
    { t: 'predict', prompt: 'With 30 items, how many subset sums do you list in total if you split them 15 + 15?', accept: ['65536', '65,536', '2^16'], numeric: true, placeholder: 'a number', explain: '$2 · 2¹⁵ = 65,536$, against $2³⁰ ≈ 1.07 · 10⁹$ for the whole set. The exponent is halved, so the count is about the **square root** of the original.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'The idea: split, enumerate, match', label: 'essential',
      blocks: [
        { t: 'p', text: 'Cut the items into a left part and a right part. Every subset of all items is **exactly one** pair (subset of the left, subset of the right), and its sum is $sL + sR$. So' },
        { t: 'formula', text: '"is there a subset with sum T?"  =  "are there sL ∈ L and sR ∈ R with sL + sR = T?"', caption: 'L and R are the lists of all subset sums of the two halves.' },
        { t: 'p', text: 'So far nothing is gained: there are still $|L| · |R| = 2ⁿ$ pairs. The gain comes from the fact that the pairs need not be tried one by one. For a given $sL$ the partner is **determined**, $sR = T − sL$, and finding a known number in a prepared collection is cheap: one hash lookup, or a binary search.' },
        { t: 'list', ordered: true, items: [
          '**Split** into halves of $n/2$ items.',
          '**Enumerate** each half completely: $2^(n/2)$ results each.',
          '**Prepare** one side (hash or sort).',
          '**Match**: for each result of the other side, search for its partner.',
        ] },
        { t: 'p', text: 'Total about $2^(n/2)$ work, up to a factor $n$. The method needs both ingredients: independent halves, and a matching condition that can be **searched** instead of tested pair by pair.' },
        { t: 'p', text: '**Why split in the middle?** The cost is about $2ᵃ + 2^(n − a)$ for a left part of size $a$. Moving one item from one side to the other doubles one term and halves the other, so the sum is smallest when the sizes are equal.' },
      ],
    },
    {
      id: 'sums', title: 'Listing the sums of one half', label: 'essential',
      blocks: [
        { t: 'p', text: 'Start with the empty sum. For each item, every existing sum appears twice: without it (already there) and with it.' },
        { t: 'code', code: `def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]     # the list on the right is built first
    return sums

print(half_sums([3, 5, 9]))           # [0, 3, 5, 8, 9, 12, 14, 17]` },
        { t: 'p', text: 'By induction, after $k$ items the list holds the sums of all $2ᵏ$ subsets of those items, one entry per subset, so equal sums appear several times. The work is $1 + 2 + 4 + … + 2^(m − 1) = 2ᵐ − 1$ additions for $m$ items: $O(2ᵐ)$, not $O(m · 2ᵐ)$.' },
        { t: 'p', text: 'The position in the list is the mask of the subset: entry 5 = 101₂ is items 0 and 2, $3 + 9 = 12$. That is how a solution can be recovered. Summing bit by bit for every mask costs a factor $m$ more: for 20 items measured 1.8 s against 0.06 s.' },
      ],
    },
    {
      id: 'combine', title: 'Combining the two lists', label: 'essential',
      blocks: [
        { t: 'p', text: 'What to prepare depends on the question.' },
        { t: 'table', head: ['Question', 'Prepare $R$ as', 'Per $sL$', 'Total'], rows: [
          ['does a sum equal $T$?', 'a set', 'look up $T − sL$', '$O(2^(n/2))$ expected'],
          ['**how many** subsets sum to $T$?', 'a `Counter`', 'add its count of $T − sL$', '$O(2^(n/2))$ expected'],
          ['largest sum $≤ T$, or closest to $T$', 'sorted list', 'binary search', '$O(n · 2^(n/2))$'],
          ['how many sums lie in $[lo, hi]$?', 'sorted list', 'two binary searches', '$O(n · 2^(n/2))$'],
        ] },
        { t: 'p', text: 'A hash table answers only "exactly this key". As soon as the question is about **neighbours** (at most, closest, between), you need order: sort one side. For counting, the counts matter: two different right subsets with the same sum are two solutions, so a set would undercount.' },
        { t: 'h', text: 'Two pointers instead of binary search' },
        { t: 'p', text: 'If both lists are sorted, walk $L$ upwards from the smallest and $R$ downwards from the largest. If $L[i] + R[j] > T$, then $R[j]$ is too large even with the smallest remaining left value: discard it. If the sum is too small, discard $L[i]$. Every step removes one element, and no pair that could be better than what was already recorded is lost, so it takes at most $|L| + |R|$ steps. This is the [two pointers](#two-pointers) pair search on two lists.' },
        { t: 'p', text: 'Sorting still costs $O(n · 2^(n/2))$. It can be avoided: a sorted list of half sums can be **built** by merging the sorted list with its shifted copy for each item (coding exercise), $O(2^(n/2))$ in total.' },
        { t: 'p', text: 'Measured for 40 items with no solution: set lookups 0.43 s, one side sorted plus `bisect` 0.50 s, both sorted plus two pointers 0.83 s (a Python loop is slower than the C-level `bisect`).' },
        { t: 'callout', tone: 'counterexample', title: 'The empty subset', blocks: [
          { t: 'p', text: '"Is there a **non-empty** subset with sum 0?" Both lists contain 0 (the empty sum), so $0 + 0$ always matches. Remove the empty entry from the combination, or count and subtract 1. Likewise "partition into two non-empty groups".' },
        ] },
      ],
    },
    {
      id: 'when', title: 'When it helps, and when it does not', label: 'essential',
      blocks: [
        { t: 'p', text: 'The signal is $n$ around **30 to 45** together with values too large for a table. Rough guide:' },
        { t: 'table', head: ['$n$', 'all subsets $2ⁿ$', 'two halves', 'What to use'], rows: [
          ['20', '$10⁶$', '$2 · 10³$', 'brute force is fine'],
          ['30', '$10⁹$', '$7 · 10⁴$', 'meet in the middle'],
          ['40', '$10¹²$', '$2 · 10⁶$', 'meet in the middle'],
          ['60', '$10¹⁸$', '$2 · 10⁹$', 'too large: look for other structure'],
          ['1,000', 'hopeless', 'hopeless', 'DP over small values, or approximation'],
        ] },
        { t: 'p', text: 'Measured in CPython: listing all $2²⁴$ sums of 24 items took 1.1 s, so $2⁴⁰$ would take most of a day and could not be stored. Meet in the middle took 0.009 s for 30 items, 0.1 s for 36, 0.56 s for 40 and 2.5 s for 44: **two more items double** the cost.' },
        { t: 'h', text: 'When the split does not help' },
        { t: 'list', items: [
          '**No searchable matching condition.** If whether a left and a right choice are compatible can only be tested pair by pair (an arbitrary function of both), you are back to $2ⁿ$ tests. Example: "choose items so that no chosen pair is in a given conflict list, maximizing value". A right subset is allowed if it avoids all items blocked by the left one, a subset condition, not a key. It can still be solved, but only with an extra DP over subsets that precomputes the best compatible choice for every blocked set.',
          '**Order or adjacency across the cut.** Arrangements (permutations, paths) do not split into independent halves. They split only if the halves communicate through a small **interface**: here the set of items used and the meeting point, which then become the matching key.',
          '**Small numbers.** If the values are small, the DP over sums is both simpler and faster (below).',
          '**Pruning solves it.** Backtracking with good bounds often finishes quickly on friendly data, but has no useful worst-case guarantee.',
        ] },
      ],
    },
    {
      id: 'dp', title: 'Compared with subset-sum DP', label: 'essential',
      blocks: [
        { t: 'p', text: 'The [knapsack](#knapsack) DP records which sums up to $T$ are reachable: $O(n · T)$ time, $O(T)$ memory (non-negative integers). Meet in the middle does not care how large the numbers are.' },
        { t: 'table', head: ['', 'DP over sums', 'Meet in the middle'], rows: [
          ['time', '$O(n · T)$', '$O(2^(n/2))$ expected'],
          ['memory', '$O(T)$', '$O(2^(n/2))$'],
          ['limited by', 'the **size** of the values', 'the **number** of items'],
          ['negative numbers', 'need an offset', 'no change'],
          ['floats or fractions', 'no table index', 'work with sorted lists'],
        ] },
        { t: 'p', text: 'Measured with 40 random items up to $M$ and $T$ = half their total, against 0.13 to 0.25 s for meet in the middle:' },
        { t: 'table', head: ['$M$', 'DP with a `set`', 'DP with an int bitset'], rows: [
          ['$10³$', '0.02 s', 'under 0.001 s'],
          ['$10⁵$', '1.7 s', '0.003 s'],
          ['$10⁶$', 'not run', '0.05 s'],
          ['$10⁷$', 'not run', '0.39 s'],
        ] },
        { t: 'p', text: 'The bitset trick (`bits |= bits << x`, one bit per sum, handled by C code) moves the crossover far out: here meet in the middle only wins for values near $10⁷$, and at $10¹²$ it is the only one of the two that runs at all. It answers existence only; counting needs a real table.' },
        { t: 'p', text: '**[Advanced] Less memory.** The Schroeppel–Shamir method splits into four quarters and produces the two half lists in sorted order on the fly with heaps: still about $2^(n/2)$ time, but about $2^(n/4)$ memory. For the general subset sum problem no method with a smaller worst-case time exponent than $n/2$ is known.' },
      ],
    },
    {
      id: 'memory', title: 'Memory is the real price', label: 'essential',
      blocks: [
        { t: 'p', text: 'Both half lists exist in memory. Measured for one half of 20 items ($2²⁰$ large integers): the list took 46 MB, and a set on top of it another 34 MB. For 50 items each half has $2²⁵$ entries, 32 times as many: several gigabytes.' },
        { t: 'list', items: [
          'Store only **one** side; generate the other on the fly (recursion or a generator) and look each value up.',
          'Deduplicate: a `set` or `Counter` of small values can be far smaller than $2^(n/2)$.',
          'Make the **stored** half smaller and the streamed half larger if memory is the limit: stored $2ᵃ$, time $2ᵃ + 2^(n − a)$.',
          'Use `array` module or NumPy for millions of machine integers: 8 bytes each instead of an object.',
        ] },
      ],
    },
    {
      id: 'bfs', title: 'The same idea for paths: bidirectional BFS', label: 'advanced',
      blocks: [
        { t: 'p', text: '[BFS](#bfs) with $b$ choices per state reaches about $bᵈ$ states at distance $d$. If the **goal is known** and moves can be undone, search from both ends and stop when the two meet: about $2 · b^(d/2)$ states. Each round expands one whole layer of the side with the smaller frontier (listing 4).' },
        { t: 'callout', tone: 'proof', title: 'Why the first contact gives the shortest distance', blocks: [
          { t: 'p', text: 'Side A has found all states within distance $rᴀ$ of the start, side B all within $rʙ$ of the goal, and no state is in both (or we would have stopped). Then the true distance is $d > rᴀ + rʙ$: otherwise some state on a shortest path would lie in both. Now A expands its outer layer. If a neighbour $v$ of $u$ is known to B, there is a path of length $rᴀ + 1 + dist(v, goal) ≤ rᴀ + rʙ + 1 ≤ d$. No path is shorter than $d$, so its length is exactly $d$ and may be returned at once. Conversely, if $d = rᴀ + rʙ + 1$, the shortest path leaves A\'s outer layer into B\'s region, so the contact is found. ∎' },
        ] },
        { t: 'p', text: 'Measured on the pancake puzzle with 9 pancakes (flip any prefix; $9! = 362,880$ states, hardest instance 10 flips): one-sided BFS stored all 362,880 states in 1.7 s, the two-sided search 16,404 states in 0.007 s.' },
      ],
    },
    {
      id: 'bsgs', title: 'And for exponents: baby-step giant-step', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Find the smallest $x$ with $aˣ ≡ b (mod p)$, $p$ prime ($a$ not a multiple of $p$). Trying $x = 0, 1, 2, …$ costs up to $p$ steps. Write $x = i·m − j$ with $m ≈ √p$ and $0 ≤ j < m$. Then $aˣ ≡ b$ becomes $(aᵐ)ⁱ ≡ b · aʲ$: the unknowns are separated, one on each side. Store the right side for all $j$, then try $i$.' },
        { t: 'code', code: `from math import isqrt

def discrete_log(a, b, p):
    if b % p == 1:
        return 0
    m = isqrt(p - 1) + 1
    baby, value = {}, b % p
    for j in range(m):
        baby[value] = j                  # value = b * a^j; keep the largest j
        value = value * a % p
    giant, value = pow(a, m, p), 1
    for i in range(1, m + 1):
        value = value * giant % p        # a^(i*m)
        if value in baby:
            return i * m - baby[value]
    return -1

print(discrete_log(2, 9, 11), discrete_log(3, 5, 7))   # 6 5
print(discrete_log(4, 3, 7))                           # -1` },
        { t: 'p', text: '$O(√p)$ time and memory. Every $x$ from 1 to $m²$ has exactly one such form with $i = ⌈x/m⌉$; the first $i$ that matches, with the largest stored $j$, is the smallest $x$. Since the powers of $a$ repeat with a period below $p$, no match within this range means there is no solution.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([0, 3, 5, 8, 9, 12, 14, 17], [4, 5, 6, 7]), caption: 'Half sums of [3, 5, 9]. The last item copies the first four entries, adding 9 (highlighted).' },
    { diagram: { kind: 'tree', root: 'r', nodes: [
      { id: 'r', label: '40', children: ['a', 'b'] },
      { id: 'a', label: '20', children: ['c'] }, { id: 'b', label: '20', children: ['d'] },
      { id: 'c', label: '2²⁰' }, { id: 'd', label: '2²⁰' },
    ] }, caption: '40 items split into two groups of 20, each enumerated to about a million sums. The two lists are then matched by lookup.' },
  ],

  // F — code
  code: [
    {
      id: 'exists', title: 'Subset sum: does a subset with sum target exist?',
      code: `def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def subset_sum_exists(nums, target):
    mid = len(nums) // 2
    left = half_sums(nums[:mid])
    right = set(half_sums(nums[mid:]))
    return any(target - s in right for s in left)

nums = [3, 34, 4, 12, 5, 2]
print(subset_sum_exists(nums, 9), subset_sum_exists(nums, 30))    # True False
big = [10**12 + 7 * i * i for i in range(30)]
print(subset_sum_exists(big, sum(big[::3])))                      # True`,
      walkthrough: [
        { lines: [1, 5], text: 'All $2ᵐ$ subset sums of one half, by doubling.' },
        { lines: [8, 10], text: 'Split in the middle. One side is kept as a list to walk over, the other as a set to search.' },
        { lines: [11, 11], text: 'Every subset is one pair. `any` stops at the first match.' },
        { lines: [15, 16], text: 'Values around $10¹²$ are no problem; no table over sums could hold them.' },
      ],
      tests: [
        { input: 'subset_sum_exists([], 0)', expected: 'True' },
        { input: 'subset_sum_exists([], 1)', expected: 'False' },
        { input: 'subset_sum_exists([-7, 3, 10, -2], -9)', expected: 'True' },
      ],
    },
    {
      id: 'count', title: 'Counting the subsets',
      code: `from collections import Counter

def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def count_subsets(nums, target):
    """Number of index subsets (the empty one included) with this sum."""
    mid = len(nums) // 2
    right = Counter(half_sums(nums[mid:]))
    return sum(right[target - s] for s in half_sums(nums[:mid]))

print(count_subsets([1, 1, 1, 1], 2))          # 6
print(count_subsets([0, 0, 0], 0))             # 8
print(count_subsets([2, 4, 6, 8], 7))          # 0`,
      walkthrough: [
        { lines: [12, 12], text: 'How often each right-hand sum occurs, not just whether it occurs.' },
        { lines: [13, 13], text: 'Each left subset with sum $s$ pairs with every right subset with sum `target - s`. A missing key counts 0 and is not inserted.' },
      ],
      tests: [
        { input: 'count_subsets([], 0)', expected: '1' },
        { input: 'count_subsets([3, -3, 3, -3], 0)', expected: '6' },
      ],
    },
    {
      id: 'closest', title: 'Closest subset sum (two pointers)',
      code: `def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def closest_subset_sum(nums, target):
    """The subset sum nearest to target (the empty subset counts)."""
    mid = len(nums) // 2
    left = sorted(half_sums(nums[:mid]))
    right = sorted(half_sums(nums[mid:]))
    best, i, j = 0, 0, len(right) - 1
    while i < len(left) and j >= 0:
        s = left[i] + right[j]
        if abs(s - target) < abs(best - target):
            best = s
        if s < target:
            i += 1                  # left[i] is too small for every remaining partner
        elif s > target:
            j -= 1                  # right[j] is too large for every remaining partner
        else:
            break
    return best

print(closest_subset_sum([7, -9, 15, -2], -5))       # -4
print(closest_subset_sum([5, 6, 7], 100))            # 18`,
      walkthrough: [
        { lines: [10, 12], text: 'Both lists sorted; one index at each end. The start value 0 is the empty subset.' },
        { lines: [13, 16], text: 'Record the best pair seen.' },
        { lines: [17, 22], text: 'Too small: no partner of `left[i]` can do better than `right[j]` did, the others are smaller. Symmetrically for too large.' },
      ],
      tests: [
        { input: 'closest_subset_sum([], 5)', expected: '0' },
        { input: 'closest_subset_sum([10, 20, 30], 35)', expected: '30' },
        { input: 'closest_subset_sum([1, 2, 3, 4, 5], 11)', expected: '11' },
      ],
    },
    {
      id: 'bibfs', title: 'Bidirectional BFS',
      code: `def meet_in_bfs(start, goal, neighbors):
    """Fewest moves in an undirected state graph, or -1."""
    if start == goal:
        return 0
    dist_a, dist_b = {start: 0}, {goal: 0}
    front_a, front_b = [start], [goal]
    while front_a and front_b:
        if len(front_a) > len(front_b):            # grow the smaller side
            front_a, front_b = front_b, front_a
            dist_a, dist_b = dist_b, dist_a
        layer = []
        for u in front_a:
            for v in neighbors(u):
                if v in dist_b:
                    return dist_a[u] + 1 + dist_b[v]
                if v not in dist_a:
                    dist_a[v] = dist_a[u] + 1
                    layer.append(v)
        front_a = layer
    return -1

def flips(s):
    return [s[:k][::-1] + s[k:] for k in range(2, len(s) + 1)]

print(meet_in_bfs('3142', '1234', flips))          # 4
print(meet_in_bfs('975281463', '123456789', flips))   # 10`,
      walkthrough: [
        { lines: [8, 10], text: 'The search is symmetric, so the two sides can be swapped freely.' },
        { lines: [11, 19], text: 'One complete layer. Contact with the other side is checked on every edge, before the own-side test.' },
        { lines: [20, 20], text: 'One side has no new states: its whole component is explored without contact.' },
      ],
      tests: [
        { input: 'meet_in_bfs(0, 0, lambda x: [x + 1])', expected: '0' },
        { input: 'meet_in_bfs(0, 7, lambda x: [y for y in (x - 1, x + 1) if 0 <= y <= 9])', expected: '7' },
        { input: 'meet_in_bfs(0, 3, lambda x: [x ^ 4])', expected: '-1' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'half sums of $m$ items', worst: '$Θ(2ᵐ)$', space: '$Θ(2ᵐ)$', why: 'Each item doubles the list; $1 + 2 + … + 2^(m − 1)$ additions.' },
      { operation: 'existence / counting with a hash map', average: '$O(2^(n/2))$', worst: '$O(2ⁿ)$', space: '$O(2^(n/2))$', why: 'One lookup per left sum. The worst case needs adversarial hash collisions.' },
      { operation: 'sort + binary search or two pointers', worst: '$O(n · 2^(n/2))$', space: '$O(2^(n/2))$', why: 'Sorting $2^(n/2)$ values costs $2^(n/2) · log(2^(n/2)) = 2^(n/2) · n/2$.' },
      { operation: 'brute force over all subsets', worst: '$Θ(2ⁿ)$', space: '$O(n)$', why: 'One leaf per subset.' },
      { operation: 'subset-sum DP', worst: '$Θ(n · T)$', space: '$Θ(T)$', why: 'One entry per item and sum.' },
      { operation: 'bidirectional BFS', worst: '$O(b^(d/2))$ states, $b$ tries each', why: 'Two balls of radius about $d/2$ instead of one of radius $d$ (with a branching factor $b$; on a small graph at most $V$ states).' },
    ],
    notes: [
      { t: 'p', text: '"Square root of brute force" is a statement about the exponent. $n · 2^(n/2)$ for $n = 40$ is $4 · 10⁷$, against $10¹²$. It is still exponential: each pair of extra items doubles time and memory.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Is there a subset with sum 9?', level: 'easy',
      problem: [{ t: 'p', text: '`nums = [3, 34, 4, 12, 5, 2]`, target 9.' }],
      steps: [
        { text: 'Left half [3, 34, 4]. Its sums by doubling:', state: A([0, 3, 34, 37, 4, 7, 38, 41]) },
        { text: 'Right half [12, 5, 2], kept as a set:', state: A([0, 12, 5, 17, 2, 14, 7, 19]) },
        { text: 'For each left sum $s$ look for $9 − s$: $s = 0$ needs 9 (no), 3 needs 6 (no), 34 and 37 need negatives (no), 4 needs 5: **yes**.' },
        { text: 'Recover the subset from the positions: 4 is at index 4 = 100₂ of the left list (third item, 4), 5 is at index 2 = 010₂ of the right list (second item, 5). $4 + 5 = 9$. ✓' },
      ],
      takeaway: 'Sixteen sums and a few lookups instead of 64 subsets; the index in a half list is the mask.',
    },
    {
      title: 'The closest sum with two pointers', level: 'medium',
      problem: [{ t: 'p', text: '`nums = [7, -9, 15, -2]`, target −5.' }],
      steps: [
        { text: 'Left sums of [7, −9], sorted: −9, −2, 0, 7. Right sums of [15, −2], sorted: −2, 0, 13, 15. Pointer `i` starts at the left of the first, `j` at the right of the second.', state: A([-9, -2, 0, 7], [0], { i: 0 }) },
        { text: '$−9 + 15 = 6$: best 6. Too large, `j` moves down. $−9 + 13 = 4$: best 4. Too large, `j` down.', state: A([-2, 0, 13, 15], [1], { j: 1 }) },
        { text: '$−9 + 0 = −9$: distance 4, best −9. Too small, `i` moves up.', state: A([-9, -2, 0, 7], [1], { i: 1 }) },
        { text: '$−2 + 0 = −2$: distance 3, best −2; `j` down. $−2 − 2 = −4$: distance 1, best **−4**; `j` runs out.' },
      ],
      takeaway: 'Each step discards one value that cannot take part in a better pair.',
    },
    {
      title: 'Counting with repeated values', level: 'medium',
      problem: [{ t: 'p', text: 'How many index subsets of `[1, 1, 1, 1]` have sum 2?' }],
      steps: [
        { text: 'Each half [1, 1] has the sums 0, 1, 1, 2: as a `Counter`, {0: 1, 1: 2, 2: 1}.', state: A([0, 1, 1, 2]) },
        { text: 'Left 0 needs right 2: $1 · 1 = 1$. Left 1 (twice) needs right 1: $2 · 2 = 4$. Left 2 needs right 0: $1 · 1 = 1$.' },
        { text: 'Total **6** $= C(4, 2)$, the number of ways to choose two of four positions. ✓ With a set instead of counts the answer would be 4.' },
      ],
      takeaway: 'Counting multiplies: every left solution half pairs with every matching right half.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Testing all pairs after splitting', blocks: [
      { t: 'p', text: '`any(a + b == T for a in left for b in right)` performs $2^(n/2) · 2^(n/2) = 2ⁿ$ tests: the split gained nothing. One side must be searched, not scanned.' },
    ] },
    { kind: 'mistake', title: 'Building the set inside the loop', blocks: [
      { t: 'p', text: '`any(T - s in set(right) for s in left)` rebuilds the set for every `s`. Build it once before the loop.' },
    ] },
    { kind: 'mistake', title: 'Using a set where counts are needed', blocks: [
      { t: 'p', text: 'Equal sums from different subsets are different solutions. Use a `Counter`, or in a sorted list `bisect_right - bisect_left`.' },
    ] },
    { kind: 'mistake', title: 'Checking only one neighbour after a binary search', blocks: [
      { t: 'p', text: 'For "closest", `bisect_left` gives the first value $≥$ the wanted one. The value just before it may be closer: check both, and guard the ends.' },
    ] },
    { kind: 'misconception', title: '"Meet in the middle makes it polynomial"', blocks: [
      { t: 'p', text: 'It halves the exponent. $n = 100$ is as hopeless as before.' },
    ] },
    { kind: 'edge-case', title: 'Boundaries', blocks: [
      { t: 'list', items: [
        'Fewer than two items: one half is empty, its only sum is 0. The code needs no special case.',
        'The empty subset is in both lists; exclude it when "non-empty" is required.',
        'Odd $n$: halves of different size. Store the smaller one.',
        'Bidirectional BFS: start equals goal; no path; directed moves (the backward side must use reversed edges).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not reading the constraints', blocks: [
      { t: 'p', text: 'Say it aloud: "$n ≤ 40$ and values up to $10⁹$: $2⁴⁰$ is too slow and a DP table too large, but two halves give $2²⁰$ each." Then state the memory: two lists of a million entries.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'backtracking', note: 'Small $n$ exponential search that is just too big: enumerate each half, then match.' },
    { pattern: 'hash-counting', note: 'Matching an exact complement is the two-sum lookup on a list of half sums.' },
    { pattern: 'two-pointers', note: 'Sorted half lists, one walked up and one down, answer closest and at-most questions.' },
    { pattern: 'binary-search', note: 'For each left sum, search the sorted right sums for the best or for a range.' },
    { pattern: 'knapsack', note: 'With few items and huge weights, this replaces the table over capacities.' },
    { pattern: 'bfs', note: 'With a known goal and reversible moves, search from both ends.' },
  ],

  // K — problems
  problems: [
    {
      id: 'meet-in-the-middle/two-list-pairs', title: 'Pairs across two lists', level: 'beginner', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'This is the combine step on its own. Return the number of index pairs $(i, j)$ with `left[i] + right[j] == target`.' }],
      examples: [{ input: 'left = [1, 4, 4, 6], right = [2, 5, 5], target = 9', output: '4', explanation: 'Each of the two 4s pairs with each of the two 5s.' }],
      constraints: ['$0 ≤ len(left), len(right) ≤ 10⁵$', 'Integers of any size.'],
      hints: [
        'For a given left value, which right value do you need?',
        'You need to know how many times it occurs.',
        'Count the right list once.',
      ],
      bruteForce: {
        idea: 'Try every pair.',
        code: `def count_pairs(left, right, target):
    return sum(a + b == target for a in left for b in right)`,
        time: '$O(L · R)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Count one side, look up the complement.',
        code: `from collections import Counter

def count_pairs(left, right, target):
    seen = Counter(right)
    return sum(seen[target - a] for a in left)`,
        time: '$O(L + R)$ expected', space: '$O(R)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The pairs can be grouped by $i$. For a fixed $i$ the matching $j$ are exactly the positions of the value `target - left[i]` in `right`, and there are `seen[...]` of them. Summing over $i$ counts every pair once.' },
      ],
      tests: [
        { input: 'count_pairs([1, 4, 4, 6], [2, 5, 5], 9)', expected: '4' },
        { input: 'count_pairs([], [1], 1)', expected: '0' },
        { input: 'count_pairs([0, 0, 0], [0, 0], 0)', expected: '6' },
      ],
    },
    {
      id: 'meet-in-the-middle/four-sum-count', title: 'Four lists, sum zero', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given four integer lists of length $n$, count the tuples $(i, j, k, l)$ with `a[i] + b[j] + c[k] + d[l] == 0`.' }],
      examples: [{ input: 'a = [1, 2], b = [-2, -1], c = [-1, 2], d = [0, 2]', output: '2' }],
      constraints: ['$1 ≤ n ≤ 200$'],
      hints: [
        'Four nested loops are $n⁴$. Where can you cut?',
        'Two lists on each side.',
        'Count all sums $a + b$, then look up $−(c + d)$.',
      ],
      bruteForce: {
        idea: 'Four loops.',
        code: `from itertools import product

def four_sum_count(a, b, c, d):
    return sum(sum(t) == 0 for t in product(a, b, c, d))`,
        time: '$O(n⁴)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Meet in the middle: pair sums on each side.',
        code: `from collections import Counter

def four_sum_count(a, b, c, d):
    first = Counter(x + y for x in a for y in b)
    return sum(first[-(z + w)] for z in c for w in d)`,
        time: '$O(n²)$ expected', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A tuple is one pair $(i, j)$ and one pair $(k, l)$, and the condition is $a[i] + b[j] = −(c[k] + d[l])$: an exact match between a value of the left side and a value of the right side. The counter holds how many $(i, j)$ give each value. The exponent is halved, from $n⁴$ to $n²$, exactly as with subsets.' },
      ],
      tests: [
        { input: 'four_sum_count([1, 2], [-2, -1], [-1, 2], [0, 2])', expected: '2' },
        { input: 'four_sum_count([0], [0], [0], [0])', expected: '1' },
        { input: 'four_sum_count([1, 1], [-1, -1], [5, -5], [-5, 5])', expected: '8' },
      ],
    },
    {
      id: 'meet-in-the-middle/subsets-in-range', title: 'Subsets with a sum in a range', level: 'medium', patterns: ['binary-search', 'bit-manipulation'],
      statement: [{ t: 'p', text: 'Count the subsets of `nums` (by index, the empty one included) whose sum lies in $[lo, hi]$.' }],
      examples: [{ input: 'nums = [1, -2, 3], lo = -1, hi = 2', output: '5', explanation: 'The sums −1, 0, 1, 1 and 2.' }],
      constraints: ['$0 ≤ len(nums) ≤ 36$', '$|nums[i]| ≤ 10⁹$', '$lo ≤ hi$'],
      hints: [
        'A hash map can only find exact values.',
        'For a left sum $s$, which right sums are allowed?',
        'Those in $[lo − s, hi − s]$: two binary searches in the sorted right sums.',
      ],
      bruteForce: {
        idea: 'Test every subset.',
        code: `def count_in_range(nums, lo, hi):
    sums = [0]
    for x in nums:
        sums += [s + x for s in sums]
    return sum(lo <= s <= hi for s in sums)`,
        time: '$O(2ⁿ)$', space: '$O(2ⁿ)$',
      },
      optimized: {
        idea: 'Sorted right half, two bisects per left sum.',
        code: `from bisect import bisect_left, bisect_right

def count_in_range(nums, lo, hi):
    def half_sums(items):
        sums = [0]
        for x in items:
            sums += [s + x for s in sums]
        return sums

    mid = len(nums) // 2
    right = sorted(half_sums(nums[mid:]))
    return sum(bisect_right(right, hi - s) - bisect_left(right, lo - s)
               for s in half_sums(nums[:mid]))`,
        time: '$O(n · 2^(n/2))$', space: '$O(2^(n/2))$',
      },
      whyItWorks: [
        { t: 'p', text: '$lo ≤ s + r ≤ hi$ is the same as $lo − s ≤ r ≤ hi − s$. In the sorted list, `bisect_right(right, hi - s)` counts the values $≤ hi − s$ and `bisect_left(right, lo - s)` those $< lo − s$; the difference counts the values in the closed interval, with multiplicity. Each subset is counted once, under its left part.' },
      ],
      tests: [
        { input: 'count_in_range([1, -2, 3], -1, 2)', expected: '5' },
        { input: 'count_in_range([], 0, 0)', expected: '1' },
        { input: 'count_in_range([5, 5, 5], 5, 10)', expected: '6' },
      ],
    },
    {
      id: 'meet-in-the-middle/equal-halves', title: 'Two equal-sized teams', level: 'hard', patterns: ['binary-search', 'bit-manipulation'],
      statement: [{ t: 'p', text: 'Split `skills`, which has $2n$ entries, into two teams of exactly $n$ so that the difference of their total skill is as small as possible. Return that difference.' }],
      examples: [{ input: 'skills = [3, 9, 7, 3]', output: '2', explanation: '[3, 9] against [7, 3].' }],
      constraints: ['$1 ≤ n ≤ 15$', '$|skills[i]| ≤ 10⁷$'],
      hints: [
        'If one team has sum $x$ and everyone sums to $S$, the difference is $|S − 2x|$.',
        'Split the $2n$ players into two halves of $n$. A team takes $k$ from the first and $n − k$ from the second.',
        'Group the sums of each half by the number of players used, then search the matching group.',
      ],
      bruteForce: {
        idea: 'Try every team of size $n$.',
        code: `from itertools import combinations

def min_difference(skills):
    n, total = len(skills) // 2, sum(skills)
    return min(abs(total - 2 * sum(team)) for team in combinations(skills, n))`,
        time: '$O(C(2n, n) · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Group half sums by size and binary search.',
        code: `from bisect import bisect_left
from itertools import combinations

def min_difference(skills):
    n, total = len(skills) // 2, sum(skills)
    first, second = skills[:n], skills[n:]
    best = float('inf')
    for k in range(n + 1):
        partners = sorted(map(sum, combinations(second, n - k)))
        for x in map(sum, combinations(first, k)):
            want = (total - 2 * x) // 2            # ideal partner sum
            i = bisect_left(partners, want)
            for y in partners[max(0, i - 1):i + 2]:
                best = min(best, abs(total - 2 * (x + y)))
    return best`,
        time: '$O(n · 2ⁿ)$', space: '$O(2ⁿ)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every team of $n$ players is made of some $k$ from the first half and $n − k$ from the second, so looping over $k$ covers all teams, and only teams of the right size are formed. For a fixed left sum $x$ the difference $|total − 2x − 2y|$ grows as $y$ moves away from $(total − 2x)/2$ in either direction, so the best $y$ is a neighbour of that value in sorted order. The slice contains the last value below `want`, the first one at or above it, and one more, which covers the rounding of `want`.' },
        { t: 'p', text: '**Cost.** The groups of one half have $Σ C(n, k) = 2ⁿ$ sums in total, out of $2n$ players: the square root of $4ⁿ$. Each sum is built in $O(n)$.' },
      ],
      tests: [
        { input: 'min_difference([3, 9, 7, 3])', expected: '2' },
        { input: 'min_difference([-36, 36])', expected: '72' },
        { input: 'min_difference([2, -1, 0, 4, -2, -9])', expected: '0' },
        { input: 'min_difference([1, 1, 1, 100])', expected: '99' },
      ],
    },
    {
      id: 'meet-in-the-middle/max-mod', title: 'Largest subset sum modulo m', level: 'interview', patterns: ['binary-search', 'two-pointers'],
      statement: [{ t: 'p', text: 'Return the largest value of (sum of a subset of `nums`) mod $m$. The empty subset is allowed.' }],
      examples: [{ input: 'nums = [5, 2, 4, 1], m = 4', output: '3' }],
      constraints: ['$1 ≤ len(nums) ≤ 35$', '$1 ≤ m ≤ 10⁹$', '$0 ≤ nums[i] ≤ 10⁹$'],
      hints: [
        'A DP over residues needs $m = 10⁹$ entries.',
        'Reduce each half\'s sums mod $m$. A combined sum is then below $2m$.',
        'For a left residue $x$, either stay below $m$ (largest $y ≤ m − 1 − x$) or wrap around (largest $y$ of all).',
      ],
      bruteForce: {
        idea: 'All subsets, keeping residues.',
        code: `def max_mod(nums, m):
    residues = [0]
    for x in nums:
        residues += [(r + x) % m for r in residues]
    return max(residues)`,
        time: '$O(2ⁿ)$', space: '$O(2ⁿ)$',
      },
      optimized: {
        idea: 'Residue sets for both halves; two candidates per left value.',
        code: `from bisect import bisect_right

def max_mod(nums, m):
    def residues(items):
        found = {0}
        for x in items:
            found |= {(r + x) % m for r in found}
        return found

    mid = len(nums) // 2
    right = sorted(residues(nums[mid:]))
    best = 0
    for x in residues(nums[:mid]):
        y = right[bisect_right(right, m - 1 - x) - 1]     # largest without wrapping
        best = max(best, x + y, (x + right[-1]) % m)
    return best`,
        time: '$O(n · 2^(n/2))$', space: '$O(2^(n/2))$',
      },
      whyItWorks: [
        { t: 'p', text: 'Residues add: the residue of a subset is $(x + y) mod m$ with $x, y$ the residues of its two parts. Both are in $[0, m − 1]$. If $x + y < m$ the value is $x + y$, best for the largest $y ≤ m − 1 − x$; it exists because 0 is always present. If $x + y ≥ m$ the value is $x + y − m$, which grows with $y$, so the largest residue of all is best; and if even that one does not reach $m$, then `(x + right[-1]) % m` is just $x + right[-1]$, a legal candidate. Every case is covered and every candidate is a real subset.' },
        { t: 'p', text: 'Using sets removes duplicates: when $m$ is small the lists have at most $m$ entries.' },
      ],
      tests: [
        { input: 'max_mod([5, 2, 4, 1], 4)', expected: '3' },
        { input: 'max_mod([7], 7)', expected: '0' },
        { input: 'max_mod([1, 2, 3, 4, 5], 1000)', expected: '15' },
        { input: 'max_mod([8, 8, 8], 11)', expected: '8' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-sums', prompt: [{ t: 'p', text: 'What does this print?' }], code: `sums = [0]
for x in [4, 1, 6]:
    sums += [s + x for s in sums]
print(sums, sums[6])`, answer: '[0, 4, 1, 5, 6, 10, 7, 11] 7',
        why: 'Each item appends the old list shifted by it. Index 6 = 110₂ means items 1 and 2: $1 + 6 = 7$.' },
      { type: 'truefalse', id: 'kc-pairs', prompt: [{ t: 'p', text: 'After splitting 40 items into two halves, checking every pair of half sums is already much faster than brute force.' }], answer: false, why: 'There are $2²⁰ · 2²⁰ = 2⁴⁰$ pairs, exactly as many as subsets. The gain comes only from searching one side.' },
      { type: 'mcq', id: 'kc-struct', prompt: [{ t: 'p', text: 'You need the largest subset sum that does not exceed a budget. What do you prepare on the right side?' }], options: [
        { text: 'A sorted list', correct: true, why: 'For each left sum, binary search for the largest value $≤ budget − s$.' },
        { text: 'A set', correct: false, why: 'A set finds exact values only, not the nearest one below.' },
        { text: 'A `Counter`', correct: false, why: 'Counts do not help with order.' },
        { text: 'A min-heap', correct: false, why: 'A heap gives only the smallest element; searching it costs a scan.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-choose', prompt: [{ t: 'p', text: '$n = 200$ items with values up to 100; is there a subset with sum $T$?' }], options: [
        { text: 'DP over sums', correct: true, why: '$T ≤ 20,000$, so $n · T ≤ 4 · 10⁶$.' },
        { text: 'Meet in the middle', correct: false, why: '$2¹⁰⁰$ sums per half.' },
        { text: 'Backtracking over all subsets', correct: false, why: '$2²⁰⁰$ in the worst case.' },
        { text: 'Sort and take the largest items greedily', correct: false, why: 'Greedy fails: for {6, 5, 5} and $T = 10$ it takes 6 and stops.' },
      ] },
      { type: 'complexity', id: 'cx-sorted', prompt: [{ t: 'p', text: 'Time of meet in the middle with sorting and binary search on $n$ items?' }], options: [
        { text: '$O(n · 2^(n/2))$', correct: true, why: '$2^(n/2)$ values, each sorted or searched in $log 2^(n/2) = n/2$.' },
        { text: '$O(2^(n/2))$', correct: false, why: 'That is the hashing version on average; sorting adds the factor $n$ (unless the lists are built by merging).' },
        { text: '$O(2ⁿ)$', correct: false, why: 'That is checking all pairs.' },
        { text: '$O(n² )$', correct: false, why: 'The half lists alone are exponential.' },
      ] },
      { type: 'mcq', id: 'mcq-split', prompt: [{ t: 'p', text: 'Why are the two halves made equal in size?' }], options: [
        { text: '$2ᵃ + 2^(n − a)$ is smallest at $a = n/2$', correct: true, why: 'Any imbalance makes the larger term grow faster than the smaller shrinks.' },
        { text: 'Otherwise some subsets are missed', correct: false, why: 'Any split represents every subset exactly once.' },
        { text: 'Two pointers require lists of equal length', correct: false, why: 'They work for any lengths.' },
        { text: 'So that the hash has no collisions', correct: false, why: 'The split has nothing to do with hashing quality.' },
      ] },
      { type: 'mcq', id: 'mcq-bibfs', prompt: [{ t: 'p', text: 'What does bidirectional BFS require that ordinary BFS does not?' }], options: [
        { text: 'A known goal state and the ability to step backwards from it', correct: true, why: 'The second search starts at the goal and follows edges in reverse.' },
        { text: 'A tree instead of a graph', correct: false, why: 'It works on general graphs with visited sets.' },
        { text: 'Edge weights', correct: false, why: 'It is for unweighted steps.' },
        { text: 'A heuristic distance estimate', correct: false, why: 'That is A*.' },
      ] },
    ],
    conceptual: [
      { id: 'con-why', question: 'Explain why splitting helps for subset sum, although there are still $2ⁿ$ pairs of half solutions.',
        modelAnswer: [{ t: 'p', text: 'The pairs are never listed. For each left sum the needed right sum is fixed, so one search in a prepared set or sorted list decides about all $2^(n/2)$ partners at once. The cost is the size of the halves (times a logarithm), not their product.' }],
        rubric: ['Complement is determined.', 'Search instead of scan.', 'Cost about 2^(n/2).'] },
      { id: 'con-not', question: 'Give a problem over subsets where meet in the middle does not apply directly, and say why.',
        modelAnswer: [{ t: 'p', text: 'Maximum value of a set of items with no conflicting pair, for an arbitrary conflict list. Compatibility of a left and a right part is a condition between their members, not equality or order of one number, so there is no key to look up. It needs an extra structure, such as a DP giving the best right subset inside every allowed set.' }],
        rubric: ['Names a cross-half interaction.', 'No searchable key.', 'Possible repair or alternative.'] },
      { id: 'con-dp', question: 'When would you use DP over sums, and when meet in the middle?',
        modelAnswer: [{ t: 'p', text: 'DP costs $n · T$: good for many items with small non-negative integer values. Meet in the middle costs about $2^(n/2)$: good for up to about 40 items with huge, negative or fractional values. Both also differ in memory, $T$ against $2^(n/2)$.' }],
        rubric: ['Values against item count.', 'Both time formulas.', 'Memory.'] },
    ],
    codingExercises: [
      { id: 'ex-sorted', prompt: [{ t: 'p', text: 'Write `sorted_sums(items)`: all subset sums in non-decreasing order, in $O(2ᵐ)$ time. Do not call `sort` or `sorted`: merge the list with its shifted copy.' }],
        starterCode: `def sorted_sums(items):
    # your code here
    pass`,
        solution: `from heapq import merge

def sorted_sums(items):
    sums = [0]
    for x in items:
        sums = list(merge(sums, [s + x for s in sums]))   # both are sorted
    return sums`,
        tests: [
          { input: 'sorted_sums([3, -5, 4])', expected: '[-5, -2, -1, 0, 2, 3, 4, 7]' },
          { input: 'sorted_sums([])', expected: '[0]' },
          { input: 'sorted_sums([2, 2])', expected: '[0, 2, 2, 4]' },
        ] },
      { id: 'ex-zero', prompt: [{ t: 'p', text: 'Write `has_zero_subset(nums)`: is there a **non-empty** subset with sum 0? Handle up to 36 numbers.' }],
        starterCode: `def has_zero_subset(nums):
    # your code here
    pass`,
        solution: `def has_zero_subset(nums):
    def half_sums(items):
        sums = [0]
        for x in items:
            sums += [s + x for s in sums]
        return sums[1:]                     # drop the empty subset

    mid = len(nums) // 2
    left, right = half_sums(nums[:mid]), set(half_sums(nums[mid:]))
    if 0 in left or 0 in right:             # one half alone
        return True
    return any(-s in right for s in left)   # both halves non-empty`,
        tests: [
          { input: 'has_zero_subset([1, 2, 3])', expected: 'False' },
          { input: 'has_zero_subset([5, -2, -3])', expected: 'True' },
          { input: 'has_zero_subset([0])', expected: 'True' },
          { input: 'has_zero_subset([])', expected: 'False' },
        ] },
      { id: 'ex-xor', prompt: [{ t: 'p', text: 'Write `count_xor(nums, k)`: the number of index subsets (the empty one included) whose XOR is $k$, for up to 36 numbers.' }],
        starterCode: `def count_xor(nums, k):
    # your code here
    pass`,
        solution: `from collections import Counter

def count_xor(nums, k):
    def half(items):
        values = [0]
        for x in items:
            values += [v ^ x for v in values]
        return values

    mid = len(nums) // 2
    right = Counter(half(nums[mid:]))
    return sum(right[v ^ k] for v in half(nums[:mid]))    # v ^ r == k`,
        tests: [
          { input: 'count_xor([1, 2, 3], 0)', expected: '2' },
          { input: 'count_xor([5, 5, 5], 5)', expected: '4' },
          { input: 'count_xor([], 1)', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'meet-in-the-middle/huge-knapsack', title: 'Knapsack with huge weights', level: 'interview', patterns: ['knapsack', 'binary-search'],
      statement: [
        { t: 'p', text: 'Given at most 36 items `(weight, value)` and a capacity up to $10¹⁵$, return the largest total value of a set of items whose total weight does not exceed the capacity.' },
        { t: 'p', text: 'A table over capacities is impossible. Handle the fact that the right half must now be searched for the **best value** among all weights that still fit, and prove your method.' },
      ],
      examples: [{ input: 'items = [(6, 30), (3, 14), (4, 16), (2, 9)], capacity = 10', output: '46' }],
      constraints: ['$0 ≤ len(items) ≤ 36$', '$1 ≤ weight ≤ 10¹⁵$', '$0 ≤ value ≤ 10⁹$', '$0 ≤ capacity ≤ 10¹⁵$'],
      hints: [
        'Each half subset now has two numbers, a weight and a value.',
        'For a left subset, you want the maximum value among right subsets with weight at most the remaining capacity.',
        'Sort the right subsets by weight and store the running maximum of the value.',
      ],
      bruteForce: {
        idea: 'All subsets.',
        code: `def best_value(items, capacity):
    subsets = [(0, 0)]
    for w, v in items:
        subsets += [(a + w, b + v) for a, b in subsets]
    return max(v for w, v in subsets if w <= capacity)`,
        time: '$O(2ⁿ)$', space: '$O(2ⁿ)$',
      },
      optimized: {
        idea: 'Right half sorted by weight with prefix maxima; binary search per left subset.',
        code: `from bisect import bisect_right
from itertools import accumulate

def best_value(items, capacity):
    def subsets(part):
        out = [(0, 0)]
        for w, v in part:
            out += [(a + w, b + v) for a, b in out]
        return out

    mid = len(items) // 2
    right = sorted(subsets(items[mid:]))
    weights = [w for w, _ in right]
    best_up_to = list(accumulate((v for _, v in right), max))
    best = 0
    for w, v in subsets(items[:mid]):
        if w <= capacity:
            i = bisect_right(weights, capacity - w) - 1   # >= 0: the empty set fits
            best = max(best, v + best_up_to[i])
    return best`,
        time: '$O(n · 2^(n/2))$', space: '$O(2^(n/2))$',
      },
      whyItWorks: [
        { t: 'p', text: 'A feasible set is a left part $(w, v)$ with $w ≤ capacity$ and a right part with weight at most $capacity − w$. For a fixed left part the best completion is the right part of **maximum value** among those light enough. In the list sorted by weight these form a prefix, its end found by `bisect_right`, and `best_up_to[i]` is the maximum value of the first $i + 1$ entries. The empty right set has weight 0, so the prefix is never empty.' },
        { t: 'p', text: 'Keeping only right subsets that are worth more than every lighter one (the Pareto front) would give the same answers; the running maximum does that implicitly.' },
      ],
      tests: [
        { input: 'best_value([(6, 30), (3, 14), (4, 16), (2, 9)], 10)', expected: '46' },
        { input: 'best_value([], 5)', expected: '0' },
        { input: 'best_value([(10**15, 7), (1, 3)], 10**15)', expected: '7' },
        { input: 'best_value([(5, 10), (4, 40), (6, 30), (3, 50)], 10)', expected: '90' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Meet in the middle:** split the items, enumerate each half ($2^(n/2)$ results), then **search** one side for the partner of each result of the other. Never test all pairs.',
      '**Half sums:** `sums += [s + x for s in sums]`, $O(2ᵐ)$; the index is the subset mask.',
      '**Combine:** exists → set; count → `Counter`; closest, at most, range → sorted list with `bisect` or two pointers.',
      '**Use it** for $n$ about 30–45 with values too large for a DP table; DP wins for small values, brute force for $n ≤ 20$.',
      '**It needs** independent halves and a searchable matching condition.',
      '**Memory** $2^(n/2)$ is the usual limit: store one side only, the smaller one.',
      '**Same idea:** bidirectional BFS ($2 · b^(d/2)$), baby-step giant-step ($√p$).',
    ],
    complexity: [
      { operation: 'exists / count (hash)', average: '$O(2^(n/2))$', space: '$O(2^(n/2))$', why: 'One lookup per half sum.' },
      { operation: 'closest / range (sorted)', worst: '$O(n · 2^(n/2))$', space: '$O(2^(n/2))$', why: 'Sorting and binary search.' },
    ],
    templates: [
      { id: 'tpl-mitm', title: 'Split, enumerate, search', code: `from bisect import bisect_right

def half_sums(items):
    sums = [0]
    for x in items:
        sums += [s + x for s in sums]
    return sums

def best_at_most(nums, limit):
    """Largest subset sum <= limit, or None."""
    mid = len(nums) // 2
    right = sorted(half_sums(nums[mid:]))
    best = None
    for s in half_sums(nums[:mid]):
        i = bisect_right(right, limit - s)
        if i and (best is None or s + right[i - 1] > best):
            best = s + right[i - 1]
    return best` },
    ],
  },

  flashcards: [
    { id: 'fc-signal', front: 'Which constraints suggest meet in the middle?', back: '$n$ around 30–45, values too large for a DP table.' },
    { id: 'fc-gen', front: 'All subset sums of a half in one line per item?', back: '`sums += [s + x for s in sums]`, $O(2ᵐ)$.' },
    { id: 'fc-count', front: 'Counting instead of existence: what changes?', back: 'Store a `Counter` of the right sums and add up counts.' },
    { id: 'fc-closest', front: 'Closest sum to $T$?', back: 'Sort; two pointers from opposite ends, or `bisect` and check both neighbours.' },
    { id: 'fc-pairs', front: 'Why not test all pairs of half results?', back: 'That is $2ⁿ$ again.' },
    { id: 'fc-empty', front: 'Non-empty subset with sum 0: the trap?', back: 'Both half lists contain the empty sum 0.' },
    { id: 'fc-bibfs', front: 'Bidirectional BFS: when to stop?', back: 'Expanding whole layers, at the first edge into the other side\'s visited set.' },
    { id: 'fc-mem', front: 'What limits the method in practice?', back: 'Memory, $2^(n/2)$ entries.' },
  ],
};
