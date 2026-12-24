// Chapter · Choosing the Pattern and the Data Structure [Essential]. Data only (schema v1).
// Signals in a statement mapped to the course's patterns and chapters, a decision procedure with a
// precondition check, false signals with counterexamples, and choosing a structure from the
// operations required. Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });

export default {
  schemaVersion: 1,
  id: 'choosing-patterns',

  // A — objectives
  objectives: [
    'Read the **signals** in a statement and name two or three candidate patterns.',
    'Check the **precondition** of a pattern before using it, and give a counterexample when it fails.',
    'Follow a decision procedure that works when no signal is obvious.',
    'Choose a data structure from the operations the algorithm needs.',
    'Recognise problems that need two patterns together.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'brute-force-to-optimal': 'You need to find the wasted work in a brute force: the pattern is the tool that removes it.',
    'hash-map-patterns': 'Lookup, counting and grouping in expected $O(1)$.',
    'two-pointers': 'Which discards are justified, and why sorted order is needed for them.',
    'sliding-window': 'The shrink-safe and grow-safe conditions.',
    'heap-patterns': 'Top-k, k-way merge and best-available.',
    'bfs': 'Fewest steps in an unweighted graph, including graphs of states.',
    'dp-foundations': 'State, transition and the difference between greedy and DP.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A doctor hears "headache and fever" and thinks of several illnesses, then asks the question or orders the test that separates them. A good one never treats the first guess before checking it.' },
    { t: 'p', text: 'A **pattern** is a reusable way of organising a solution: a sliding window, a heap of the best k, a BFS over states. A **signal** is a feature of a statement that suggests one. Signals are symptoms, not diagnoses. Each pattern works only when a **precondition** holds, and interview problems are often built so that the obvious signal is the wrong one.' },
    { t: 'predict', prompt: '"Find the longest subarray with sum at most k." The numbers may be negative. Does the standard sliding window work: yes or no?', accept: ['no', 'n'], placeholder: 'yes or no', explain: '**No.** With a negative number, a window that is too large in sum can become valid again by growing, so dropping its left end may lose the answer. "Longest subarray" was the signal; non-negative values were the precondition.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'procedure', title: 'A decision procedure', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**What is asked?** A count, a best value, yes/no, one construction, all constructions, or a class with operations.',
          '**What is the input?** Array, string, intervals, grid, tree, graph, stream, one number.',
          '**What cost do the limits allow?** ([the table](#understanding-the-problem))',
          '**What does the brute force waste?** ([the method](#brute-force-to-optimal))',
          '**Which signals match?** Name two or three candidates, not one.',
          '**Check each precondition.** Say it in a sentence; try to break it with a small input.',
          '**Trace the survivor** on the example before writing code.',
        ] },
        { t: 'p', text: 'Step 6 is the one that gets skipped. A pattern whose precondition fails does not crash: it returns a plausible wrong answer.' },
        { t: 'table', head: ['Asked for', 'First candidates'], rows: [
          ['all subsets, orderings, placements', '[backtracking](#backtracking)'],
          ['number of ways', '[DP](#dp-1d), [counting](#counting-and-combinatorics)'],
          ['best value over sequences of choices', 'DP, or [greedy](#greedy) with a proof'],
          ['fewest moves', '[BFS](#bfs); [Dijkstra](#dijkstra) if moves have weights'],
          ['smallest value that is large enough', '[binary search on the answer](#binary-search-on-answer)'],
          ['a class with fast operations', '[design](#data-structure-design)'],
        ] },
      ],
    },
    {
      id: 'arrays', title: 'Signals: arrays, strings and intervals', label: 'essential',
      blocks: [
        { t: 'table', head: ['Signal', 'Pattern', 'Precondition'], rows: [
          ['seen before, partner, frequency, group', '[hash map](#hash-map-patterns)', 'only equality matters, not order'],
          ['pair or triple in sorted data; in-place partition', '[two pointers](#two-pointers)', 'each move rules candidates out'],
          ['longest or shortest contiguous piece', '[sliding window](#sliding-window)', 'validity is monotone as the window grows or shrinks'],
          ['many range sums; subarray sum equals k', '[prefix sums](#prefix-sums)', 'the quantity can be undone by subtraction'],
          ['many range increments, one read', '[difference array](#prefix-sums)', 'reads come after all updates'],
          ['range queries mixed with updates', '[Fenwick](#fenwick-trees) or [segment tree](#segment-trees)', 'an associative combine'],
          ['sorted or rotated; first position where…', '[binary search](#binary-search)', 'false … false, true … true'],
          ['minimise a maximum; maximise a minimum', '[search on the answer](#binary-search-on-answer)', 'feasibility is monotone'],
          ['next greater or smaller element', '[monotonic stack](#monotonic-stack)', 'dominated items never matter again'],
          ['max or min of every window', '[monotonic queue](#monotonic-queue)', 'items leave in arrival order'],
          ['overlaps, meetings, merging ranges', '[intervals](#intervals)', 'a sort order by start or end'],
          ['k largest, k closest, k most frequent', '[heap](#heap-patterns)', 'k well below n, or a stream'],
          ['merge k sorted sources; running median', '[heaps](#heap-patterns)', 'only the extremes are needed'],
          ['a value among 1…n, or a repeating sequence', '[fast and slow](#fast-slow-pointers)', 'each value has one successor'],
          ['pairs cancel; subsets as masks', '[bits](#bit-manipulation)', 'small universe or XOR structure'],
          ['find a pattern in a text; repeats', '[KMP, Z](#kmp-and-z)', 'exact matching'],
          ['primes, divisors, remainders', '[number theory](#gcd-and-primes)', 'integer structure'],
        ] },
      ],
    },
    {
      id: 'linked', title: 'Signals: lists, stacks, trees, graphs and DP', label: 'essential',
      blocks: [
        { t: 'table', head: ['Signal', 'Pattern', 'Precondition'], rows: [
          ['reverse, reorder or merge nodes', '[linked-list surgery](#linked-lists)', 'keep a reference before rewiring'],
          ['matching, nesting, undo, expressions', '[stack](#stacks)', 'last opened is first closed'],
          ['grid with neighbours, spiral, rotate', '[matrix traversal](#matrices)', 'bounds checked'],
          ['depths, paths, levels of a tree', '[DFS or BFS](#tree-traversals)', 'none beyond being a tree'],
          ['ordered tree: validate, k-th, ancestor', '[BST property](#binary-search-trees)', 'the tree really is a BST'],
          ['prefixes, autocomplete, many words', '[trie](#tries)', 'queries share prefixes'],
          ['islands, components, explore all', '[graph DFS](#dfs)', 'mark visited vertices'],
          ['fewest steps, unweighted', '[BFS](#bfs)', 'every move costs the same'],
          ['cheapest route', '[Dijkstra](#dijkstra)', 'no negative weights'],
          ['prerequisites, build order', '[topological sort](#topological-sort)', 'directed; a cycle means impossible'],
          ['groups that keep merging', '[union-find](#union-find)', 'edges are added, never removed'],
          ['choices along a sequence', '[1D DP](#dp-1d)', 'the state captures the past'],
          ['grid paths; two sequences', '[2D DP](#dp-2d), [string DP](#string-dp)', 'two indices are enough'],
          ['modes: holding, cooling down', '[state-machine DP](#dp-state-machine)', 'few modes'],
          ['capacity or target sum', '[knapsack](#knapsack)', 'capacity small enough to tabulate'],
          ['split or merge a range', '[interval DP](#interval-dp)', 'pieces solve independently'],
          ['best value on a tree', '[tree DP](#tree-dp)', 'children combine independently'],
          ['n about 20, a set of used items', '[bitmask DP](#bitmask-dp)', 'only the set matters, not the order'],
        ] },
      ],
    },
    {
      id: 'false', title: 'False signals', label: 'essential',
      blocks: [
        { t: 'h', text: '"Longest subarray" is not enough for a window' },
        { t: 'p', text: 'The window drops the left end when the condition fails. That is justified only if no longer window starting there could become valid. With negative numbers it can: in `[5, −4]` with sum at most 1, the window `[5]` is invalid but `[5, −4]` is valid. Use [prefix sums](#prefix-sums) instead (Listing 1).' },
        { t: 'h', text: '"Take the best now" is not a proof' },
        { t: 'figure', diagram: A([1, 3, 4], [2]), caption: 'Making 6 from these coins: greedy takes 4 + 1 + 1 (three coins); 3 + 3 uses two.' },
        { t: 'p', text: '[Greedy](#greedy) needs a greedy-choice property, shown by an exchange argument. If you cannot argue it, and a small input breaks it, evaluate all choices with [DP](#dp-foundations).' },
        { t: 'h', text: '"Two numbers" does not mean two pointers' },
        { t: 'p', text: 'Moving a pointer throws a value away for good. In sorted data that is justified: if `a[l] + a[r]` is too small, `a[l]` is too small even with the largest remaining partner. In unsorted data `a[r]` is not the largest remaining value, so nothing is justified.' },
        { t: 'callout', tone: 'counterexample', title: 'A small input where it fails', blocks: [
          { t: 'p', text: '`[9, 1, 3, 5]`, target 4. 9 + 5 = 14 is too big, so the right pointer moves; then 9 + 3 and 9 + 1, still too big. The pointers meet on the 9 and 1 + 3 is never examined. The function answers "no pair", which is wrong.' },
        ] },
        { t: 'p', text: 'Sorting repairs the argument but destroys the original positions. If indices are asked for, a hash map is the better tool.' },
        { t: 'h', text: 'More traps' },
        { t: 'table', head: ['Signal', 'Why it misleads', 'What separates them'], rows: [
          ['"minimum steps" → BFS', 'moves have different costs', 'weights → Dijkstra'],
          ['"sorted" → binary search', 'what you search for is not monotone', 'state the predicate'],
          ['"subsequence" → window', 'items may be skipped', 'contiguous or not'],
          ['"sum equals k" → window', 'negatives, or exact sums', 'prefix sums + hash map'],
          ['"connected" → union-find', 'edges are deleted', 'process in reverse, or search again'],
          ['"tree of choices" → memoize', 'the answer depends on the path taken', 'what must the state contain?'],
          ['"k-th" → heap', 'one query, all data present', 'quickselect or sorting'],
        ] },
      ],
    },
    {
      id: 'structures', title: 'Choose a structure by its operations', label: 'essential',
      blocks: [
        { t: 'p', text: 'Do not ask "which data structure fits this problem?". Ask "which operations does my loop perform, and how often?". The answer picks the structure.' },
        { t: 'table', head: ['The loop needs', 'Use', 'Cost'], rows: [
          ['is x present? count of x', '`set`, `dict`, `Counter`', 'expected $O(1)$'],
          ['newest first', '`list` as a stack', '$O(1)$ amortized'],
          ['oldest first; both ends', '`deque`', '$O(1)$'],
          ['item at position i', '`list`', '$O(1)$'],
          ['smallest now, with insertions', '`heapq`', '$O(log n)$'],
          ['predecessor or successor, data fixed', 'sorted list + `bisect`', '$O(log n)$'],
          ['predecessor or successor, data changing', '[balanced tree](#avl-trees)', '$O(log n)$'],
          ['merge groups, same group?', '[union-find](#union-find)', 'near $O(1)$ amortized'],
          ['range sum with updates', '[Fenwick tree](#fenwick-trees)', '$O(log n)$'],
          ['range min with updates', '[segment tree](#segment-trees)', '$O(log n)$'],
          ['words with a given prefix', '[trie](#tries)', '$O(length)$'],
          ['move a known item to the front', 'doubly linked list + dict', '$O(1)$'],
        ] },
        { t: 'p', text: 'Python has no built-in balanced search tree. In an interview you may say "I would use a sorted container here", or use `bisect.insort`, stating that insertion into a list is $O(n)$, though fast in practice for moderate sizes.' },
      ],
    },
    {
      id: 'combine', title: 'When one pattern is not enough', label: 'essential',
      blocks: [
        { t: 'p', text: 'Harder problems use one pattern to set up another. Common pairs:' },
        { t: 'table', head: ['Combination', 'Division of labour', 'Example'], rows: [
          ['sort + heap', 'sort fixes one quantity; the heap optimises the other', 'best team by speed and efficiency'],
          ['binary search + BFS/DFS', 'the search guesses a limit; the traversal tests it', 'lowest water level to cross a grid'],
          ['prefix sums + binary search', 'turn sums into differences, then search them', 'longest stretch with sum at most k'],
          ['complement + window', 'what you remove is at the ends; what stays is a window', 'fewest removals from the ends'],
          ['hash map + linked list', 'find by key; keep an order', 'LRU cache'],
        ] },
        { t: 'callout', tone: 'tip', title: 'Turn the question around', blocks: [
          { t: 'p', text: 'If the direct form fits no pattern, restate it: count the bad instead of the good; keep the middle instead of removing the ends; fix the minimum and maximise the rest; guess the answer and check it; process deletions backwards as insertions.' },
        ] },
        { t: 'p', text: 'And when nothing matches: return to the brute force. Patterns are shortcuts to the method, not a replacement for it.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'grid', cells: [['≥ 0', 'window'], ['± sum', 'prefix'], ['1 cost', 'BFS'], ['costs', 'Dijk.']] }, caption: 'The precondition picks between neighbours: non-negative values allow a window, signed values need prefix sums; equal move costs allow BFS, unequal ones need Dijkstra.' },
    { diagram: A([5, -4, 2], [0]), caption: 'Sum at most 3: [5] is invalid, but growing it to [5, −4, 2] makes it valid. No window can know this when it drops the 5.' },
  ],

  // F — code
  code: [
    {
      id: 'window-trap', title: 'A window on negative numbers, and the right tool',
      code: `from bisect import bisect_left

def by_window(a, k):                 # correct only if every item is >= 0
    best = total = left = 0
    for right, x in enumerate(a):
        total += x
        while total > k and left <= right:
            total -= a[left]
            left += 1
        best = max(best, right - left + 1)
    return best

def by_prefix(a, k):                 # correct for any signs
    best, total, highs = 0, 0, [0]   # highs[i] = largest prefix sum up to i
    for j, x in enumerate(a, 1):
        total += x
        highs.append(max(highs[-1], total))
        i = bisect_left(highs, total - k)
        best = max(best, j - i)
    return best

print(by_window([5, -4, 2], 3))  # 2
print(by_prefix([5, -4, 2], 3))  # 3`,
      walkthrough: [
        { lines: [3, 11], text: 'The usual longest-window template. It silently returns 2 where the whole list qualifies.' },
        { lines: [14, 17], text: 'A subarray $(i, j]$ has sum `P[j] − P[i]` ≤ k exactly when `P[i] ≥ P[j] − k`. The running maximum of the prefixes never decreases, so it can be binary searched.' },
        { lines: [18, 19], text: 'The first `i` whose running maximum reaches the threshold is the first `i` whose own prefix does: the longest subarray ending at `j`.' },
      ],
    },
    {
      id: 'greedy-trap', title: 'Greedy against DP',
      code: `def greedy(coins, amount):
    used = 0
    for c in sorted(coins, reverse=True):
        take = amount // c
        used += take
        amount -= take * c
    return used if amount == 0 else -1

def fewest(coins, amount):
    best = [0] + [None] * amount
    for v in range(1, amount + 1):
        options = [best[v - c] for c in coins if c <= v and best[v - c] is not None]
        best[v] = 1 + min(options) if options else None
    return -1 if best[amount] is None else best[amount]

print(greedy([1, 3, 4], 6), fewest([1, 3, 4], 6))  # 3 2
print(greedy([3, 4], 6), fewest([3, 4], 6))        # -1 2`,
      walkthrough: [
        { lines: [3, 6], text: 'Takes as many of the largest coin as possible and never reconsiders.' },
        { lines: [10, 13], text: '`best[v]` tries every last coin.' },
        { lines: [16, 17], text: 'Greedy can be not only worse but report that no solution exists.' },
      ],
    },
    {
      id: 'pointer-trap', title: 'Two pointers without sorting',
      code: `def has_pair_pointers(a, t):         # assumes a is sorted
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == t:
            return True
        if s < t:
            l += 1
        else:
            r -= 1
    return False

def has_pair_set(a, t):
    seen = set()
    for x in a:
        if t - x in seen:
            return True
        seen.add(x)
    return False

data = [9, 1, 3, 5]
print(has_pair_pointers(data, 4))          # False
print(has_pair_pointers(sorted(data), 4))  # True
print(has_pair_set(data, 4))               # True`,
      walkthrough: [
        { lines: [1, 11], text: 'Moving `l` or `r` claims that the dropped item cannot take part in any pair, which is true only in sorted order.' },
        { lines: [13, 19], text: 'The set needs no order, at $O(n)$ extra memory.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'window (non-negative items only)', worst: '$O(n)$', space: '$O(1)$', why: 'Each end moves at most n times.' },
      { operation: 'prefix maxima + binary search', worst: '$O(n log n)$', space: '$O(n)$', why: 'One binary search per end.' },
      { operation: 'greedy coins', worst: '$O(c log c)$', space: '$O(c)$', why: 'Sorting the $c$ coins; wrong for general coin sets.' },
      { operation: 'DP coins', worst: '$O(A · c)$', space: '$O(A)$', why: 'For each amount up to $A$, try every coin.' },
      { operation: 'pair with a set', average: '$O(n)$', space: '$O(n)$', why: 'One lookup and one insert per item.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'From signal to structure', level: 'beginner',
      problem: [{ t: 'p', text: '"Return the first character of a string that appears only once."' }],
      steps: [
        { text: 'Asked: one position. Input: a string. "Appears once" means counting: a frequency map.' },
        { text: 'Operations needed: increment a count, then read counts in string order. A `Counter` and a second pass: $O(n)$.' },
        { text: 'Precondition: only equality matters. It does.' },
      ],
      takeaway: 'Name the operations first; the structure follows.',
    },
    {
      title: 'Breaking a tempting greedy', level: 'medium',
      problem: [{ t: 'p', text: '"Pick non-adjacent houses with the largest total value."' }],
      steps: [
        { text: 'Signal: "largest total", so greedy is tempting: take the biggest house first.' },
        { text: 'Try to break it: [3, 4, 3]. Greedy takes 4 and blocks both neighbours: 4. Taking the ends gives 6.', state: A([3, 4, 3], [0, 2]) },
        { text: 'So evaluate both choices per house: skip it, or take it plus the best two back. 1D DP.' },
      ],
      takeaway: 'Three items are often enough to kill a greedy rule.',
    },
    {
      title: 'Two patterns, found by turning the question', level: 'hard',
      problem: [{ t: 'p', text: '"Delete items only from the two ends so that the deleted values sum to x, using as few deletions as possible." All values are positive.' }],
      steps: [
        { text: 'Direct form: choose how many from the left and from the right. $O(n²)$ choices.', state: A([3, 2, 20, 1, 1, 3], [0, 1, 3, 4, 5]) },
        { text: 'Turn it around: what **stays** is one contiguous block with sum `total − x`. Fewest deletions is the longest such block.', state: A([3, 2, 20, 1, 1, 3], [2]) },
        { text: 'Precondition for a window: all values positive. Holds. $O(n)$. This is the medium problem.' },
      ],
      takeaway: 'When the chosen part is awkward, describe the part left over.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Choosing from the title or one keyword', blocks: [
      { t: 'p', text: '"Subarray" does not imply a window, "tree" does not imply DFS, "maximum" does not imply DP. Read the values, the limits and what is returned.' },
    ] },
    { kind: 'misconception', title: '"Every problem has exactly one pattern"', blocks: [
      { t: 'p', text: 'Many have several correct ones (the grid problem below has three) and some have none: simulation or a direct formula.' },
    ] },
    { kind: 'mistake', title: 'Using a heavy structure out of habit', blocks: [
      { t: 'p', text: 'A segment tree for range sums with no updates is more code and more bugs than a prefix array. Pick the weakest structure that supports the operations you need.' },
    ] },
    { kind: 'edge-case', title: 'Preconditions fail on the edges', blocks: [
      { t: 'p', text: 'Zero and negative values, duplicates, k = 0, a disconnected graph, a graph with a cycle. Check which of these the statement allows before committing.' },
    ] },
    { kind: 'interview-pitfall', title: 'Announcing a pattern without a reason', blocks: [
      { t: 'p', text: '"This is sliding window" invites "why?". Say: "Every value is positive, so extending only raises the sum; therefore once a window is too big, its left end can be dropped for good."' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sliding-window', note: 'Only with a monotone validity condition.' },
    { pattern: 'two-pointers', note: 'Only when a move provably discards candidates.' },
    { pattern: 'prefix-sum', note: 'The fallback when signs break a window.' },
    { pattern: 'greedy', note: 'Only with an exchange argument.' },
    { pattern: 'binary-search-answer', note: 'Only with monotone feasibility.' },
    { pattern: 'dp-1d', note: 'When every choice must be compared and subproblems repeat.' },
    { pattern: 'top-k', note: 'A heap holds the current best few.' },
  ],

  // K — problems
  problems: [
    {
      id: 'choosing-patterns/count-successors', title: 'How many have a successor?', level: 'beginner', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Count the elements `x` of `arr` for which `x + 1` also appears in `arr`. Duplicates count separately. Before coding, name the operation the loop needs.' }],
      examples: [{ input: 'arr = [1, 1, 3, 5, 5, 6, 2]', output: '5', explanation: 'Both 1s (2 is present), the 2 (3 is present) and both 5s (6 is present).' }],
      constraints: ['$0 ≤ len(arr) ≤ 10⁵$', 'Integers.'],
      hints: [
        'The loop asks one question for each element. Which?',
        'Membership in a list costs $O(n)$.',
        'Build a set once.',
      ],
      bruteForce: {
        idea: 'Test membership in the list.',
        code: `def count_successors(arr):
    return sum(1 for x in arr if x + 1 in arr)`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Test membership in a set.',
        code: `def count_successors(arr):
    present = set(arr)
    return sum(1 for x in arr if x + 1 in present)`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The set answers the same yes/no question as the list, in expected constant time. Iterating over `arr`, not over the set, keeps duplicates counted separately. Sorting and comparing neighbouring distinct values is the alternative when memory is tight and the input may be reordered.' },
      ],
      tests: [
        { input: 'count_successors([1, 1, 3, 5, 5, 6, 2])', expected: '5' },
        { input: 'count_successors([1, 2, 3])', expected: '2' },
        { input: 'count_successors([])', expected: '0' },
        { input: 'count_successors([1, 1, 1])', expected: '0' },
      ],
    },
    {
      id: 'choosing-patterns/closest-pairs', title: 'All pairs with the smallest difference', level: 'easy', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'The values in `nums` are distinct. Return every pair `[a, b]` with `a < b` whose difference `b − a` is the smallest possible, in ascending order.' }],
      examples: [{ input: 'nums = [4, 2, 1, 3]', output: '[[1, 2], [2, 3], [3, 4]]' }],
      constraints: ['$2 ≤ len(nums) ≤ 10⁵$', '$−10⁹ ≤ nums[i] ≤ 10⁹$, distinct.'],
      hints: [
        'Comparing all pairs is $O(n²)$.',
        'After sorting, where must the closest partner of a value be?',
        'Only neighbours can achieve the minimum.',
      ],
      bruteForce: {
        idea: 'Compute every difference.',
        code: `def closest_pairs(nums):
    pairs = [sorted((a, b)) for i, a in enumerate(nums) for b in nums[i + 1:]]
    gap = min(b - a for a, b in pairs)
    return sorted(p for p in pairs if p[1] - p[0] == gap)`,
        time: '$O(n² log n)$ worst case', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Sort, then look at neighbours only.',
        code: `def closest_pairs(nums):
    a = sorted(nums)
    gap = min(y - x for x, y in zip(a, a[1:]))
    return [[x, y] for x, y in zip(a, a[1:]) if y - x == gap]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If `x < z < y` then `z − x` and `y − z` are both smaller than `y − x`. So a pair that is not adjacent in sorted order can never have the smallest difference. The neighbours are visited in ascending order, so the output is already sorted. A hash map would not help: the question is about **closeness**, which needs order, not equality.' },
      ],
      tests: [
        { input: 'closest_pairs([4, 2, 1, 3])', expected: '[[1, 2], [2, 3], [3, 4]]' },
        { input: 'closest_pairs([10, -10])', expected: '[[-10, 10]]' },
        { input: 'closest_pairs([1, 8, 9, 20, 21])', expected: '[[8, 9], [20, 21]]' },
      ],
    },
    {
      id: 'choosing-patterns/reduce-from-ends', title: 'Fewest removals from the ends', level: 'medium', patterns: ['sliding-window', 'prefix-sum'],
      statement: [{ t: 'p', text: 'In one operation remove the first or last element of `nums` and subtract it from `x`. Return the fewest operations that make `x` exactly 0, or −1.' }],
      examples: [
        { input: 'nums = [3, 2, 20, 1, 1, 3], x = 10', output: '5' },
        { input: 'nums = [5, 6, 7], x = 4', output: '-1' },
      ],
      constraints: ['$1 ≤ len(nums) ≤ 10⁵$', '$1 ≤ nums[i] ≤ 10⁴$', '$1 ≤ x ≤ 10⁹$'],
      hints: [
        'Taking the larger end first is a greedy rule. Find an input that breaks it.',
        'What is left after the removals?',
        'Find the longest subarray with sum `sum(nums) − x`. All values are positive.',
      ],
      bruteForce: {
        idea: 'Try every number of removals from the left and from the right.',
        code: `def min_removals(nums, x):
    n = len(nums)
    best = -1
    for left in range(n + 1):
        for right in range(n - left + 1):
            if sum(nums[:left]) + sum(nums[n - right:]) == x:
                if best == -1 or left + right < best:
                    best = left + right
    return best`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Keep the longest middle block instead.',
        code: `def min_removals(nums, x):
    target = sum(nums) - x
    if target < 0:
        return -1
    longest, total, left = -1, 0, 0
    for right, value in enumerate(nums):
        total += value
        while total > target:
            total -= nums[left]
            left += 1
        if total == target:
            longest = max(longest, right - left + 1)
    return -1 if longest == -1 else len(nums) - longest`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Removing a prefix and a suffix leaves one contiguous block, and every block can be left this way, so the choices correspond one to one. The removed sum is `x` exactly when the block sums to `target`, and fewer removals means a longer block. Because values are positive, a window with a sum above `target` cannot be repaired by growing, so shrinking is safe; after shrinking, `left` is the smallest start whose sum is not above `target`. With `target` = 0 the empty block has length 0, meaning remove everything.' },
      ],
      tests: [
        { input: 'min_removals([3, 2, 20, 1, 1, 3], 10)', expected: '5' },
        { input: 'min_removals([5, 6, 7], 4)', expected: '-1' },
        { input: 'min_removals([1, 1], 2)', expected: '2' },
        { input: 'min_removals([1, 1], 3)', expected: '-1' },
        { input: 'min_removals([4, 1, 3], 3)', expected: '1' },
      ],
    },
    {
      id: 'choosing-patterns/team-performance', title: 'The best team of at most k', level: 'hard', patterns: ['sorting', 'top-k', 'greedy'],
      statement: [{ t: 'p', text: 'Engineer `i` has `speed[i]` and `efficiency[i]`. A team’s performance is the sum of its speeds times the **smallest** efficiency in it. Return the best performance of a team of 1 to `k` engineers.' }],
      examples: [{ input: 'speed = [2, 10, 3, 1, 5, 8], efficiency = [5, 4, 3, 9, 7, 2], k = 2', output: '60', explanation: 'Speeds 10 and 5, smallest efficiency 4: 15 · 4.' }],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$1 ≤ speed[i] ≤ 10⁵$', '$1 ≤ efficiency[i] ≤ 10⁸$'],
      hints: [
        'The minimum is awkward. Can you fix it first?',
        'Sort by efficiency, highest first. When you stand at engineer `i`, who may join a team whose minimum is theirs?',
        'Among those, take the fastest. Keep them in a min-heap of size at most `k`.',
      ],
      bruteForce: {
        idea: 'Every team of size 1 to k.',
        code: `from itertools import combinations

def max_performance(speed, efficiency, k):
    people = list(zip(speed, efficiency))
    return max(sum(s for s, _ in team) * min(e for _, e in team)
               for size in range(1, k + 1)
               for team in combinations(people, size))`,
        time: 'exponential: all teams up to size k', space: '$O(n)$',
      },
      optimized: {
        idea: 'Fix the minimum efficiency by sorting; keep the k largest speeds.',
        code: `from heapq import heappop, heappush

def max_performance(speed, efficiency, k):
    heap, total, best = [], 0, 0
    for e, s in sorted(zip(efficiency, speed), reverse=True):
        heappush(heap, s)
        total += s
        if len(heap) > k:
            total -= heappop(heap)          # drop the slowest
        best = max(best, total * e)
    return best`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Take an optimal team and let `m` be its member that comes **last** in the sorted order; `m` has the smallest efficiency. All members are among the engineers processed up to `m`. At that moment the heap holds the up to `k` largest speeds processed, so `total` is at least the team’s speed, and every one of them has efficiency at least that of `m`. So `total · e` is at least the optimum.' },
        { t: 'p', text: 'It is never more than the optimum: the heap is a real team of at most `k` whose minimum efficiency is at least `e`, even if `m` itself was just dropped, so its true performance is at least `total · e`. Hence the maximum of these values equals the best.' },
      ],
      tests: [
        { input: 'max_performance([2, 10, 3, 1, 5, 8], [5, 4, 3, 9, 7, 2], 2)', expected: '60' },
        { input: 'max_performance([2, 10, 3, 1, 5, 8], [5, 4, 3, 9, 7, 2], 1)', expected: '40' },
        { input: 'max_performance([1], [1], 1)', expected: '1' },
        { input: 'max_performance([5, 5], [3, 3], 2)', expected: '30' },
      ],
    },
    {
      id: 'choosing-patterns/rising-water', title: 'Swim across as the water rises', level: 'interview', patterns: ['shortest-path', 'binary-search-answer', 'union-find'],
      statement: [{ t: 'p', text: 'At time `t` you may stand on any cell of the square `grid` with height at most `t`, and move freely between adjacent such cells. Return the earliest `t` at which you can travel from the top-left to the bottom-right cell. Name at least two different patterns before choosing.' }],
      examples: [{ input: 'grid = [[0, 2], [1, 3]]', output: '3' }],
      constraints: ['$1 ≤ n ≤ 200$ for an $n × n$ grid', '$0 ≤ height < 10⁶$'],
      hints: [
        'For a fixed `t`, how would you test reachability?',
        'If you can cross at time `t`, you can at any later time. What does that allow?',
        'Or grow the reachable region, always adding the lowest boundary cell, and track the largest height used.',
      ],
      bruteForce: {
        idea: 'Raise `t` one unit at a time and search the grid.',
        code: `def earliest_time(grid):
    n = len(grid)

    def crosses(t):
        if grid[0][0] > t:
            return False
        stack, seen = [(0, 0)], {(0, 0)}
        while stack:
            r, c = stack.pop()
            if r == c == n - 1:
                return True
            for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= x < n and 0 <= y < n and (x, y) not in seen and grid[x][y] <= t:
                    seen.add((x, y))
                    stack.append((x, y))
        return False

    t = 0
    while not crosses(t):
        t += 1
    return t`,
        time: '$O(T · n²)$ for answer $T$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Best-first search: always expand the lowest reachable cell.',
        code: `from heapq import heappop, heappush

def earliest_time(grid):
    n = len(grid)
    heap, seen, t = [(grid[0][0], 0, 0)], {(0, 0)}, 0
    while heap:
        h, r, c = heappop(heap)
        t = max(t, h)
        if r == c == n - 1:
            return t
        for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= x < n and 0 <= y < n and (x, y) not in seen:
                seen.add((x, y))
                heappush(heap, (grid[x][y], x, y))`,
        time: '$O(n² log n)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The heap holds the unexpanded neighbours of the expanded region. When the lowest of them is higher than `t`, every way out of the cells reachable at level `t` passes through a cell at least that high, so raising `t` to it is forced. Therefore `t` is never larger than necessary, and when the target is popped the path found uses only heights up to `t`. This is [Dijkstra](#dijkstra) with "highest cell on the path" as the path cost.' },
        { t: 'p', text: '**Alternatives:** [binary search](#binary-search-on-answer) on `t` with a DFS, $O(n² log T)$, since reachability is monotone in `t`; or add cells in height order to a [union-find](#union-find) until the corners connect, $O(n² log n)$ for the sort.' },
      ],
      tests: [
        { input: 'earliest_time([[0, 2], [1, 3]])', expected: '3' },
        { input: 'earliest_time([[7]])', expected: '7' },
        { input: 'earliest_time([[0, 1, 2], [9, 9, 3], [6, 5, 4]])', expected: '4' },
        { input: 'earliest_time([[5, 0], [0, 0]])', expected: '5' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-neg', prompt: [{ t: 'p', text: 'Count the subarrays with sum exactly k; values may be negative. Which pattern?' }], options: [
        { text: 'Prefix sums with a hash map of counts.', correct: true, why: 'Each end needs the number of earlier prefixes equal to `P[j] − k`.' },
        { text: 'Sliding window.', correct: false, why: 'Sums are not monotone with negative values.' },
        { text: 'Two pointers after sorting.', correct: false, why: 'Sorting destroys contiguity.' },
        { text: 'A heap.', correct: false, why: 'No minimum or maximum is needed.' },
      ] },
      { type: 'mcq', id: 'kc-op', prompt: [{ t: 'p', text: 'A loop repeatedly needs the smallest item while new items keep arriving. Which structure?' }], options: [
        { text: 'A heap.', correct: true, why: '$O(log n)$ insert and remove-minimum.' },
        { text: 'A list sorted once at the start.', correct: false, why: 'New arrivals break the order.' },
        { text: 'A set.', correct: false, why: 'It has no order; finding the minimum is $O(n)$.' },
        { text: 'A stack.', correct: false, why: 'It returns the newest, not the smallest.' },
      ] },
      { type: 'truefalse', id: 'kc-uf', prompt: [{ t: 'p', text: 'Union-find directly supports removing an edge from a graph.' }], answer: false, why: 'It can only merge groups. Deletions are often handled by processing them in reverse as additions.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-precondition', prompt: [{ t: 'p', text: 'Which statement is a **precondition** for binary searching on an answer?' }], options: [
        { text: 'If value v is feasible, every larger value is feasible (or every smaller).', correct: true, why: 'Then the feasible values form one block with a single boundary.' },
        { text: 'The input array is sorted.', correct: false, why: 'The search is over answers, not input positions.' },
        { text: 'The answer is small.', correct: false, why: 'Binary search handles huge ranges.' },
        { text: 'The check runs in $O(1)$.', correct: false, why: 'An $O(n)$ check is usual.' },
      ] },
      { type: 'mcq', id: 'mcq-edges', prompt: [{ t: 'p', text: 'Fewest moves on a board where a normal move costs 1 and a jump costs 3. Minimise total cost. What fits?' }], options: [
        { text: 'Dijkstra on the board cells.', correct: true, why: 'Edges have different non-negative weights.' },
        { text: 'Plain BFS.', correct: false, why: 'BFS counts edges, not cost.' },
        { text: 'DFS with memoization over cells.', correct: false, why: 'Moves can form cycles, so there is no evaluation order.' },
        { text: 'Topological sort.', correct: false, why: 'The graph is not acyclic.' },
      ] },
      { type: 'mcq', id: 'mcq-indices', prompt: [{ t: 'p', text: 'Return the **original indices** of two values with a given sum in an unsorted list, in one pass. What fits?' }], options: [
        { text: 'A dict from value to index.', correct: true, why: 'The complement is looked up in expected $O(1)$ and positions are kept.' },
        { text: 'Sort, then two pointers.', correct: false, why: 'Sorting loses positions unless stored, and costs $O(n log n)$.' },
        { text: 'A sliding window.', correct: false, why: 'The two values need not be adjacent.' },
        { text: 'A monotonic stack.', correct: false, why: 'No next-greater relation is involved.' },
      ] },
      { type: 'mcq', id: 'mcq-bits', prompt: [{ t: 'p', text: '$n = 16$ jobs, each assigned in some order; the cost of a job depends on **which** jobs were done before it, not their order. What state?' }], options: [
        { text: 'The set of finished jobs, as a bitmask.', correct: true, why: '$2¹⁶$ states, each trying 16 jobs: about $10⁶$ steps.' },
        { text: 'The number of finished jobs.', correct: false, why: 'Different sets of the same size have different futures.' },
        { text: 'The last job only.', correct: false, why: 'It forgets which jobs remain.' },
        { text: 'The full order of jobs.', correct: false, why: 'Correct but $16!$ states, far too many.' },
      ] },
      { type: 'complexity', id: 'cx-water', prompt: [{ t: 'p', text: 'Binary search on the water level with one DFS per guess, heights below $T$, grid $n × n$. Time?' }], options: [
        { text: '$O(n² log T)$', correct: true, why: 'About log₂ T guesses, each visiting every cell at most once.' },
        { text: '$O(n² T)$', correct: false, why: 'That is raising the level one unit at a time.' },
        { text: '$O(n log T)$', correct: false, why: 'A DFS visits up to $n²$ cells.' },
        { text: '$O(log T)$', correct: false, why: 'Each guess costs a traversal.' },
      ] },
    ],
    conceptual: [
      { id: 'con-window', question: 'State the precondition of the longest-window template and show an input that breaks it.',
        modelAnswer: [{ t: 'p', text: 'Every part of a valid window must be valid (shrink-safe): then, once a window is invalid, no longer window containing it can be valid. "Sum at most 3" on `[5, −4, 2]` breaks it: `[5]` is invalid and `[5, −4, 2]`, which contains it, is valid.' }],
        rubric: ['Monotonicity stated.', 'A correct counterexample.'] },
      { id: 'con-greedy', question: 'You think a greedy rule solves a problem. What do you do before coding it?',
        modelAnswer: [{ t: 'p', text: 'Try small adversarial inputs, three or four items with near-ties, looking for one where taking the best now blocks a better pair. If none is found, give an exchange argument: any optimal solution can be changed to contain the greedy choice without getting worse. If neither works, use DP or search.' }],
        rubric: ['Tries to break it.', 'Names an exchange argument.', 'Has a fallback.'] },
      { id: 'con-structure', question: 'Why is "which operations does the loop need?" a better question than "which structure suits this problem?"',
        modelAnswer: [{ t: 'p', text: 'Problems are described in many ways, but operations are few and each structure has known costs for them. Listing them (find, insert, remove the minimum, merge groups) narrows the choice to one or two, and shows when a single structure cannot do all and two must be combined.' }],
        rubric: ['Operations determine cost.', 'Mentions composing structures.'] },
    ],
    codingExercises: [
      { id: 'ex-first-unique', prompt: [{ t: 'p', text: 'Choose the pattern yourself: return the index of the first character of `s` that occurs exactly once, or −1.' }],
        starterCode: `def first_unique_index(s):
    pass`,
        solution: `from collections import Counter

def first_unique_index(s):
    count = Counter(s)
    return next((i for i, c in enumerate(s) if count[c] == 1), -1)`,
        tests: [
          { input: 'first_unique_index("swiss")', expected: '1' },
          { input: 'first_unique_index("aabb")', expected: '-1' },
          { input: 'first_unique_index("")', expected: '-1' },
          { input: 'first_unique_index("z")', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'choosing-patterns/more-good-days', title: 'More good days than bad', level: 'interview', patterns: ['prefix-sum', 'hash-counting'],
      statement: [
        { t: 'p', text: '`hours[i]` is the time worked on day `i`. A day is **good** if it has more than 8 hours. Return the length of the longest contiguous stretch with **strictly more** good days than other days, or 0.' },
        { t: 'p', text: 'First write down the tempting pattern, its precondition, and an input that breaks it. Then find one that works in $O(n)$ and prove it.' },
      ],
      examples: [
        { input: 'hours = [9, 9, 6, 0, 6, 6, 9]', output: '3', explanation: 'The first three days: two good, one not.' },
        { input: 'hours = [6, 6, 6]', output: '0' },
      ],
      constraints: ['$1 ≤ len(hours) ≤ 10⁴$', '$0 ≤ hours[i] ≤ 16$'],
      hints: [
        'Replace each good day by +1 and every other day by −1. What sum do you want?',
        'With prefix sums `P`, you want the earliest `i` with $P[i] < P[j]$.',
        'The prefix sums move by one step at a time. If $P[j] ≤ 0$, which smaller value is reached first?',
      ],
      bruteForce: {
        idea: 'Every stretch with a running balance.',
        code: `def longest_good_stretch(hours):
    best = 0
    for i in range(len(hours)):
        balance = 0
        for j in range(i, len(hours)):
            balance += 1 if hours[j] > 8 else -1
            if balance > 0:
                best = max(best, j - i + 1)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Prefix sums, and the first position of each prefix value.',
        code: `def longest_good_stretch(hours):
    first = {0: 0}                       # prefix value -> first position
    best = balance = 0
    for j, h in enumerate(hours, 1):
        balance += 1 if h > 8 else -1
        if balance > 0:
            best = j                     # the whole prefix qualifies
        elif balance - 1 in first:
            best = max(best, j - first[balance - 1])
        first.setdefault(balance, j)
    return best`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Why a window fails.** The stretch `[6]` does not qualify, but the longer `[6, 9, 9]` does. An invalid window can become valid by growing, so dropping its left end is not justified.' },
        { t: 'p', text: '**Restated with prefix sums.** The days after position `i` up to `j` have balance $P[j] − P[i]$, so they qualify exactly when $P[i] < P[j]$. For each `j` we want the earliest such `i`. If $P[j] > 0$, position 0 works, because $P[0] = 0$, and nothing is earlier.' },
        { t: 'p', text: '**If $P[j] ≤ 0$,** every value below $P[j]$ is negative. The prefix sums start at 0 and change by 1 per day, so on the way down they reach $P[j] − 1$ before any smaller value. The earliest position below $P[j]$ is therefore the first position of $P[j] − 1$, which the dict holds. If that value has not occurred before `j`, no stretch ending at `j` qualifies. This is what turns "less than" into the equality that a hash map can answer; for arbitrary numbers it would fail, and Listing 1 needs a binary search instead.' },
      ],
      tests: [
        { input: 'longest_good_stretch([9, 9, 6, 0, 6, 6, 9])', expected: '3' },
        { input: 'longest_good_stretch([6, 6, 6])', expected: '0' },
        { input: 'longest_good_stretch([6, 9, 9])', expected: '3' },
        { input: 'longest_good_stretch([6, 6, 9])', expected: '1' },
        { input: 'longest_good_stretch([9])', expected: '1' },
        { input: 'longest_good_stretch([8])', expected: '0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Procedure:** what is asked, what the input is, what cost fits, what is wasted, which signals, **which precondition**, trace.',
      '**Window** needs monotone validity; negatives break sum windows: use prefix sums.',
      '**Greedy** needs an exchange argument; a 3–4 item input often breaks a false one.',
      '**Two pointers** need order that justifies each discard; **BFS** needs equal costs.',
      '**Structures** follow from operations.',
      '**Turn the question around:** complement, fix the minimum, guess and check, reverse time.',
    ],
    complexity: [
      { operation: 'longest subarray, sum ≤ k, any signs', worst: '$O(n log n)$', space: '$O(n)$', why: 'Binary search per end.' },
      { operation: 'sort + size-k heap', worst: '$O(n log n)$', space: '$O(n)$', why: 'One sort, one heap operation per item.' },
      { operation: 'lowest crossing level', worst: '$O(n² log n)$', space: '$O(n²)$', why: 'Each cell pushed once.' },
    ],
    templates: [
      { id: 'tpl-checklist', title: 'Before committing to a pattern', lang: 'text', code: `Window     : does invalid stay invalid when the window grows?
Two ptrs   : which items does this move rule out, and why?
Bin search : what is the predicate, and is it monotone?
Greedy     : can any optimum be changed to include my choice?
BFS        : do all moves cost the same?
DP         : does equal state mean equal future?
Heap       : do I need only the best one, repeatedly?` },
    ],
  },

  flashcards: [
    { id: 'fc-signal', front: 'Signal versus precondition?', back: 'A signal suggests a pattern; the precondition decides whether it is correct.' },
    { id: 'fc-neg', front: 'Sum condition with negative values?', back: 'Prefix sums, not a window.' },
    { id: 'fc-minmax', front: '"Minimise the maximum"?', back: 'Consider binary search on the answer with a monotone check.' },
    { id: 'fc-smallest', front: 'Repeated "smallest now" with arrivals?', back: 'A heap.' },
    { id: 'fc-turn', front: 'Removing from both ends?', back: 'Think about the contiguous block that stays.' },
    { id: 'fc-greedy', front: 'Coins [1, 3, 4], amount 6?', back: 'Greedy 3 coins, optimum 2: compare all choices with DP.' },
  ],
};
