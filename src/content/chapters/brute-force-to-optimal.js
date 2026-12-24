// Chapter · From Brute Force to Optimal [Essential]. Data only (schema v1).
// A repeatable method: count the brute force, find the repeated, unnecessary or duplicated work,
// remove it, and check against a lower bound. Each problem goes brute → better → optimal with the
// reason for every step and a correctness argument. Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });

export default {
  schemaVersion: 1,
  id: 'brute-force-to-optimal',

  // A — objectives
  objectives: [
    'Write a brute force by naming the **candidates** and the **work per candidate**, and read its cost from that product.',
    'Find the waste in it: work that is **repeated**, **unnecessary** or **duplicated**.',
    'Match each kind of waste with the tools that remove it.',
    'Use **lower bounds** to decide when to stop optimizing.',
    'Argue that the faster version returns the same answers, and check it against the slow one.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'understanding-the-problem': 'You need a precise restatement and the target complexity that the limits imply.',
    'time-complexity': 'You need to count the steps of loops, including the cost hidden inside `sum`, `max` and slicing.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are asked for the total of every page number from 1 to every page of a 500-page book: page 1, then pages 1–2, then 1–3, and so on. Adding each range from scratch means 125,250 additions. Nobody does that. You keep the previous total and add one page: 500 additions.' },
    { t: 'p', text: 'You did not need to be clever. You did the slow thing in your head, **noticed what you were doing again**, and stopped doing it. That is the method of this chapter, and it is worth more in an interview than any memorised solution, because it still works on a problem you have never seen.' },
    { t: 'predict', prompt: 'A loop computes `max(a[:i + 1])` for every index `i` of a list of length `n`. Is the total number of comparisons of order $n$ or of order $n²$?', accept: ['n²', 'n^2', 'n2', 'n squared', 'n*n', 'quadratic'], placeholder: 'n or n²', explain: 'About $n²/2$: each call rescans the whole prefix. One variable holding the maximum so far gives the same results in $n$ comparisons.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'brute', title: 'Start with a brute force you can trust', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **brute force** tries every candidate answer and checks each one directly. Name two things and its cost follows:' },
        { t: 'formula', text: 'cost = (number of candidates) × (work to check one)', caption: 'Plus the work to produce the candidates, if that is not trivial.' },
        { t: 'table', head: ['Candidates', 'How many', 'Example'], rows: [
          ['single positions', '$n$', 'a special element'],
          ['pairs $i < j$', 'about $n²/2$', 'two numbers with a sum'],
          ['subarrays', 'about $n²/2$', 'best contiguous stretch'],
          ['subsets', '$2ⁿ$', 'choose some items'],
          ['orderings', '$n!$', 'best visiting order'],
        ] },
        { t: 'p', text: 'It is worth the minute for three reasons. It proves you understood the question. It is a **baseline** with a stated cost, so "better" means something. And it is a **test oracle**: a slow, obviously correct program that the fast one must agree with.' },
      ],
    },
    {
      id: 'waste', title: 'The three kinds of waste', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **bottleneck** is the part of the algorithm that dominates its running time. Improving anything else changes nothing that matters. Look at the dominant loop and ask three questions.' },
        { t: 'table', head: ['Waste', 'The question', 'Typical remedies'], rows: [
          ['**Repeated**: computed again', 'Did an earlier step already compute most of this?', 'running totals, [prefix sums](#prefix-sums), memoization, incremental window updates'],
          ['**Unnecessary**: cannot matter', 'Can this candidate be ruled out without looking?', 'sorting + [two pointers](#two-pointers), [binary search](#binary-search), monotonic stack, greedy proofs, pruning'],
          ['**Duplicated**: the same thing met twice', 'Do several candidates mean the same answer or share a part?', 'count by contribution, canonical order, skip equal values, [dynamic programming](#dp-foundations)'],
        ] },
        { t: 'p', text: 'A fourth, related question: **is the lookup slow?** "Search the list for a partner" is a data-structure problem: a set, a dict or a heap turns a scan into a lookup.' },
        { t: 'h', text: 'One problem, three speeds' },
        { t: 'p', text: '**Problem:** return the sum of the sums of **all** subarrays. For `[1, 2, 3]` the subarrays sum to 1, 3, 6, 2, 5 and 3: total 20.' },
        { t: 'p', text: '**Brute force, $O(n³)$.** About $n²/2$ subarrays, each summed with a loop of up to $n$. **Repeated work:** the sum of `a[i … j]` is the sum of `a[i … j−1]` plus one element.' },
        { t: 'p', text: '**Better, $O(n²)$.** For each start, keep a running sum while extending the end. Now each subarray costs $O(1)$. Nothing is recomputed, yet we still visit every subarray. **Duplicated work:** the element `a[k]` is added into many subarrays, once for each.' },
        { t: 'p', text: '**Optimal, $O(n)$.** Count instead of adding repeatedly. `a[k]` belongs to the subarrays whose start is in $0 … k$ and whose end is in $k … n−1$: that is $(k + 1)(n − k)$ of them. The answer is $Σ a[k] · (k + 1)(n − k)$.' },
        { t: 'figure', diagram: A([1, 2, 3], [1], { k: 1 }), caption: 'a[1] = 2 lies in (1 + 1)(3 − 1) = 4 subarrays. Contributions 1·3 + 2·4 + 3·3 = 20.' },
        { t: 'callout', tone: 'proof', title: 'Why this is the same number', blocks: [
          { t: 'p', text: 'The brute force computes a double sum: over subarrays, over the elements inside. Swapping the order of a finite sum does not change it: over elements, over the subarrays containing each one. A subarray contains $k$ exactly when its start is $≤ k$ and its end $≥ k$; the two choices are independent, $(k + 1)$ and $(n − k)$. ∎' },
        ] },
        { t: 'p', text: 'This is the **contribution technique**: "for each candidate, add up its parts" becomes "for each part, count its candidates". It cannot be improved in order, because every element affects the answer and must be read: $Ω(n)$.' },
        { t: 'p', text: 'Measured on the machine used for this chapter, $n = 400$: about 0.19 s for the cubic version, 0.007 s quadratic and 0.00007 s linear. At $n = 5000$ the quadratic one took 1.3 s and the linear one 0.001 s.' },
      ],
    },
    {
      id: 'split', title: 'Separating the two ends of a pair', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem:** given scores `v`, choose $i < j$ to maximise $v[i] + v[j] + i − j$ (two sights: their scores, minus the distance between them).' },
        { t: 'p', text: 'The brute force tries all pairs: $O(n²)$. What is repeated? For each `j` we look again for the best partner among all earlier `i`. But the expression **splits** into a part that depends only on `i` and a part that depends only on `j`:' },
        { t: 'formula', text: '(v[i] + i) + (v[j] − j)' },
        { t: 'p', text: 'For a fixed `j` the second part is fixed, so the best `i` is the one with the largest $v[i] + i$, whatever `j` is. One variable remembers it. $O(n)$ time, $O(1)$ space.' },
        { t: 'callout', tone: 'tip', title: 'A habit worth forming', blocks: [
          { t: 'p', text: 'Whenever a condition involves two indices, move everything about `i` to one side and everything about `j` to the other. $P[j] − P[i] = k$ becomes "have I seen $P[j] − k$?"; $a[i] − i = a[j] − j$ becomes "group by $a[i] − i$".' },
        ] },
        { t: 'p', text: 'When it does **not** split (for example `min(v[i], v[j]) * (j − i)`), this trick is unavailable and another kind of argument is needed; there it is elimination with [two pointers](#two-pointers).' },
      ],
    },
    {
      id: 'lower', title: 'Lower bounds: when to stop', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **lower bound** is a cost that **every** correct algorithm for a problem must pay. When your algorithm matches it, no better order of growth exists, and you should spend the remaining minutes on code and tests.' },
        { t: 'table', head: ['Argument', 'Says', 'Example'], rows: [
          ['reading the input', '$Ω(n)$ if any element can change the answer', 'maximum of an unsorted list'],
          ['size of the output', 'at least as long as the answer', 'listing all pairs: $Ω(n²)$ in the worst case'],
          ['comparison sorting', '$Ω(n log n)$ to sort by comparisons', 'returning the values in order'],
          ['adversary', 'an unread value could be changed to break you', 'celebrity: everyone must be checked'],
          ['information', '$k$ yes/no answers separate at most $2^k$ cases', 'binary search: $Ω(log n)$'],
        ] },
        { t: 'p', text: 'Three cautions. A lower bound depends on the **assumptions**: sorted input is searched in $O(log n)$ without reading it all, and small integers are sorted in $O(n + V)$ without comparisons ([linear-time sorts](#linear-time-sorts)). A bound for listing is not a bound for **counting**. And "I cannot think of anything faster" is not a lower bound; say what you actually know.' },
        { t: 'h', text: 'The other reason to stop' },
        { t: 'p', text: 'The limits. If $n ≤ 2,000$, an $O(n²)$ solution that is short and correct is usually the right answer even when $O(n log n)$ exists. Say that the faster one exists, sketch it in a sentence, and ask.' },
      ],
    },
    {
      id: 'loop', title: 'The method as a loop', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**Brute force:** candidates × work. State the cost.',
          '**Target:** from the limits, what cost is needed? If the brute force fits, stop.',
          '**Bottleneck:** which loop or call dominates?',
          '**Waste:** repeated, unnecessary, duplicated, or a slow lookup?',
          '**Remove one kind,** state the new cost and why the answers are unchanged.',
          '**Repeat from 3** until you meet the target or a lower bound.',
          '**Check:** random small inputs, fast against slow.',
        ] },
        { t: 'callout', tone: 'note', title: 'When no waste is visible', blocks: [
          { t: 'list', items: [
            'Do a mid-sized example by hand and notice what **you** skip.',
            'Ask what information would make the inner loop unnecessary.',
            'Change the question: fix one of the unknowns (the end, the middle element, the answer value) and solve the rest.',
            'Sort, and see what order buys.',
            'If the best solution for the first `i` items tells you the best for `i + 1`, it is [dynamic programming](#dp-foundations).',
          ] },
        ] },
      ],
    },
    {
      id: 'trust', title: 'Making sure the fast version is right', label: 'essential',
      blocks: [
        { t: 'p', text: 'Each optimization is a claim: "skipping this changes no answer". Say the claim. Typical forms are an **invariant** ("`best` is the largest $v[i] + i$ over indices before `j`"), a **dominance** argument ("this start can never beat that one"), and a **reordering** of a sum.' },
        { t: 'p', text: 'Then test the claim. A **stress test** runs both versions on many small random inputs and stops at the first difference (Listing 4). Small inputs with few distinct values are best: they produce ties, which is where mistakes hide. In an interview there is no time to write one, but in practice it is the fastest way to find out that your dominance argument was wrong.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A(['O(n³)', 'O(n²)', 'O(n)'], [2]), caption: 'The three versions of the sum of all subarray sums: recompute, then reuse, then count.' },
    { diagram: A([2, 6, 4, 8, 10, 9, 15], [1, 5]), caption: 'Only indices 1 to 5 are out of place: sorting them sorts the whole list.' },
  ],

  // F — code
  code: [
    {
      id: 'sums', title: 'Sum of all subarray sums, three ways',
      code: `def cubic(a):
    n = len(a)
    return sum(sum(a[i:j + 1]) for i in range(n) for j in range(i, n))

def quadratic(a):
    total = 0
    for i in range(len(a)):
        running = 0
        for x in a[i:]:
            running += x                  # sum of the subarray ending here
            total += running
    return total

def linear(a):
    n = len(a)
    return sum(x * (k + 1) * (n - k) for k, x in enumerate(a))

a = [1, 2, 3]
print(cubic(a), quadratic(a), linear(a))  # 20 20 20`,
      walkthrough: [
        { lines: [1, 3], text: 'Every subarray, summed from scratch.' },
        { lines: [7, 11], text: 'For a fixed start, each sum is the previous one plus `x`.' },
        { lines: [14, 16], text: 'Each element times the number of subarrays that contain it.' },
      ],
    },
    {
      id: 'sights', title: 'Best pair: all pairs, then one pass',
      code: `def best_pair_slow(v):
    return max(v[i] + v[j] + i - j
               for j in range(len(v)) for i in range(j))

def best_pair(v):
    left = v[0]                           # largest v[i] + i so far
    best = float("-inf")
    for j in range(1, len(v)):
        best = max(best, left + v[j] - j)
        left = max(left, v[j] + j)
    return best

print(best_pair_slow([8, 1, 5, 2, 6]))  # 11
print(best_pair([8, 1, 5, 2, 6]))       # 11`,
      walkthrough: [
        { lines: [1, 3], text: 'Needs at least two values.' },
        { lines: [6, 7], text: 'Before the loop only index 0 can be the left element.' },
        { lines: [9, 10], text: 'Order matters: `j` is scored against **earlier** indices first, and only then offered as a left element. Swapping the lines would allow $i = j$.' },
      ],
    },
    {
      id: 'unsorted', title: 'Shortest piece to sort: three speeds',
      code: `def by_trying(a):                    # O(n^3 log n): every piece
    n, goal = len(a), sorted(a)
    for size in range(n + 1):
        for i in range(n - size + 1):
            if a[:i] + sorted(a[i:i + size]) + a[i + size:] == goal:
                return size

def by_sorting(a):                   # O(n log n): compare with sorted
    diff = [i for i, (x, y) in enumerate(zip(a, sorted(a))) if x != y]
    return diff[-1] - diff[0] + 1 if diff else 0

def by_scanning(a):                  # O(n): two passes, O(1) space
    n = len(a)
    high, end = float("-inf"), -1
    for i in range(n):
        high = max(high, a[i])
        if a[i] < high:
            end = i                  # something larger lies to the left
    low, start = float("inf"), 0
    for i in range(n - 1, -1, -1):
        low = min(low, a[i])
        if a[i] > low:
            start = i                # something smaller lies to the right
    return end - start + 1 if end >= 0 else 0

data = [2, 6, 4, 8, 10, 9, 15]
print(by_trying(data), by_sorting(data), by_scanning(data))  # 5 5 5`,
      walkthrough: [
        { lines: [1, 6], text: 'Brute force: the first size that works is the smallest.' },
        { lines: [8, 10], text: 'Unnecessary work removed: the answer is forced. Every position that differs from the sorted list must be inside the piece.' },
        { lines: [14, 18], text: 'Position `i` is wrong-side if a larger value precedes it. The last such position is the right end.' },
        { lines: [19, 24], text: 'Mirror image for the left end. On a sorted list `end` stays −1.' },
      ],
    },
    {
      id: 'stress', title: 'A stress test',
      code: `import random

def max_gain_slow(a):
    return max([a[j] - a[i] for j in range(len(a)) for i in range(j)], default=0)

def max_gain(a):
    best, low = None, float("inf")
    for x in a:
        if low != float("inf"):
            best = x - low if best is None else max(best, x - low)
        low = min(low, x)
    return 0 if best is None else best

def stress(trials=2000):
    rng = random.Random(1)
    for _ in range(trials):
        a = [rng.randint(-5, 5) for _ in range(rng.randint(0, 7))]
        if max_gain_slow(a) != max_gain(a):
            return a                      # first counterexample
    return None

print(stress())  # None`,
      walkthrough: [
        { lines: [3, 4], text: 'The oracle: obviously what the question asks (largest `a[j] − a[i]` with $i < j$; here it may be negative).' },
        { lines: [6, 12], text: 'The fast version. `best` starts as `None`, not 0, because every difference may be negative.' },
        { lines: [14, 20], text: 'A fixed seed makes a failure reproducible. Short lists over a small range give many ties.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'sum of all subarray sums, cubic', worst: '$O(n³)$', space: '$O(n)$', why: 'About $n²/2$ slices of average length $n/3$; each slice is a copy.' },
      { operation: 'quadratic', worst: '$O(n²)$', space: '$O(n)$', why: 'One addition per subarray; `a[i:]` copies.' },
      { operation: 'linear', worst: '$O(n)$', space: '$O(1)$', why: 'One term per element.' },
      { operation: 'best pair', worst: '$O(n)$', space: '$O(1)$', why: 'One pass, two variables; the all-pairs version is $O(n²)$.' },
      { operation: 'piece to sort, scanning', worst: '$O(n)$', space: '$O(1)$', why: 'Two passes. Ω(n) is needed: any unread element could be out of place.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Count the new records', level: 'beginner',
      problem: [{ t: 'p', text: 'Count the positions of `[3, 1, 4, 1, 5]` whose value is larger than everything before it.' }],
      steps: [
        { text: 'Brute force: for each `i`, compare with every earlier item. $O(n²)$.' },
        { text: 'Waste: **repeated**. The maximum of the first `i` items is the maximum of the first `i − 1`, updated by one item.' },
        { text: 'Keep `high`. 3 > −∞: record. 1: no. 4 > 3: record.', state: A([3, 1, 4, 1, 5], [0, 2], { high: 2 }) },
        { text: '1: no. 5 > 4: record. Answer 3, in $O(n)$. Every element must be read, so this is optimal.', state: A([3, 1, 4, 1, 5], [0, 2, 4], { high: 4 }) },
      ],
      takeaway: 'Maximum, minimum, sum and count of a prefix never need recomputing.',
    },
    {
      title: 'Best pair, traced', level: 'easy',
      problem: [{ t: 'p', text: '`v = [8, 1, 5, 2, 6]`: maximise $v[i] + v[j] + i − j$.' }],
      steps: [
        { text: 'Start with `left` = 8 + 0 = 8.', state: A([8, 1, 5, 2, 6], [0]) },
        { text: 'j = 1: score 8 + 0 = 8. `left` stays 8. j = 2: score 8 + 3 = 11. `left` stays 8.', state: A([8, 1, 5, 2, 6], [0, 2], { j: 2 }) },
        { text: 'j = 3: score 8 − 1 = 7. j = 4: score 8 + 2 = 10; then `left` = 10, too late to be used.', state: A([8, 1, 5, 2, 6], [], { j: 4 }) },
        { text: 'Answer 11, from indices 0 and 2: 8 + 5 + 0 − 2.' },
      ],
      takeaway: 'Splitting the expression turned "search all earlier i" into "remember one number".',
    },
    {
      title: 'From three nested costs to two passes', level: 'medium',
      problem: [{ t: 'p', text: 'Find the length of the shortest contiguous piece of `[2, 6, 4, 8, 10, 9, 15]` which, once sorted, makes the whole list sorted.' }],
      steps: [
        { text: 'Brute force: try every piece, sort it, compare. $O(n²)$ pieces × $O(n log n)$.' },
        { text: 'Unnecessary: the sorted list is the same whatever piece you pick. Compare once; the first and last differences (indices 1 and 5) bound the piece. $O(n log n)$.', state: A([2, 4, 6, 8, 9, 10, 15], [1, 2, 4, 5]) },
        { text: 'We do not need the sorted list, only which positions are wrong. From the left, the running maximum is 2, 6, 6, 8, 10, 10, 15; the last value below it is 9 at index 5.', state: A([2, 6, 4, 8, 10, 9, 15], [5]) },
        { text: 'From the right, the running minimum finds index 1 (6 > 4). Length 5 − 1 + 1 = 5.', state: A([2, 6, 4, 8, 10, 9, 15], [1, 2, 3, 4, 5]) },
      ],
      takeaway: 'Ask what the expensive step is really used for. Here sorting was used only to locate two indices.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Optimizing what is not the bottleneck', blocks: [
      { t: 'p', text: 'Replacing an $O(n)$ step inside an algorithm that also has an $O(n²)$ loop leaves the cost at $O(n²)$. Find the dominant term first.' },
    ] },
    { kind: 'misconception', title: '"Fewer lines is faster"', blocks: [
      { t: 'p', text: '`sum(a[i:j + 1])` is one line and $O(n)$. `x in some_list` is one line and $O(n)$. Count what a line causes.' },
    ] },
    { kind: 'mistake', title: 'A shortcut without a reason', blocks: [
      { t: 'callout', tone: 'counterexample', blocks: [
        { t: 'p', text: '"The best pair uses the largest value." For `[10, 1, 1, 1, 9, 9]` in the problem above, 10 pairs with the 9 at index 4 for $10 + 9 − 4 = 15$, but the two adjacent 9s give $9 + 9 − 1 = 17$.' },
      ] },
    ] },
    { kind: 'edge-case', title: 'Ties and the empty case', blocks: [
      { t: 'p', text: 'Faster versions often change `<` into `<=` by accident. Stress tests with values from a tiny range, and lengths starting at 0, catch this.' },
    ] },
    { kind: 'interview-pitfall', title: 'Refusing to state the slow solution', blocks: [
      { t: 'p', text: 'Waiting for the optimal idea before saying anything leaves the interviewer with silence. State the brute force in two sentences and improve it aloud.' },
    ] },
    { kind: 'misconception', title: '"Optimal" means fastest in practice', blocks: [
      { t: 'p', text: 'It means the best order of growth under stated assumptions. For small inputs, a simple quadratic loop or a built-in `sorted` may well run faster than a clever linear method in Python.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'prefix-sum', note: 'The usual cure for repeated range sums.' },
    { pattern: 'hash-counting', note: 'The usual cure for a slow lookup.' },
    { pattern: 'two-pointers', note: 'Discards candidates that order proves useless.' },
    { pattern: 'monotonic-stack', note: 'Discards dominated candidates once and for all.' },
    { pattern: 'dp-1d', note: 'Removes duplicated subproblems.' },
  ],

  // K — problems
  problems: [
    {
      id: 'brute-force-to-optimal/side-difference', title: 'Left and right differences', level: 'beginner', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'For each index `i`, let `left` be the sum of the values before it and `right` the sum after it. Return the list of `abs(left − right)`.' }],
      examples: [{ input: 'nums = [10, 4, 8, 3]', output: '[15, 1, 11, 22]' }],
      constraints: ['$1 ≤ len(nums) ≤ 10⁵$', 'Integers.'],
      hints: [
        'What does `sum(nums[:i])` cost?',
        'When `i` grows by one, how do the two sums change?',
        'Start with `right` equal to the total.',
      ],
      bruteForce: {
        idea: 'Sum both sides for every index.',
        code: `def side_difference(nums):
    return [abs(sum(nums[:i]) - sum(nums[i + 1:])) for i in range(len(nums))]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Move each element from the right sum to the left sum once.',
        code: `def side_difference(nums):
    left, right, out = 0, sum(nums), []
    for x in nums:
        right -= x
        out.append(abs(left - right))
        left += x
    return out`,
        time: '$O(n)$', space: '$O(1)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant** at the start of the step for `x`: `left` is the sum of the items before it and `right` the sum from it to the end. Removing `x` from `right` gives the sum after it, which is what the question asks; adding `x` to `left` restores the invariant for the next index. The output has $n$ entries, so $Ω(n)$ is unavoidable.' },
      ],
      tests: [
        { input: 'side_difference([10, 4, 8, 3])', expected: '[15, 1, 11, 22]' },
        { input: 'side_difference([1])', expected: '[0]' },
        { input: 'side_difference([-1, 1])', expected: '[1, 1]' },
      ],
    },
    {
      id: 'brute-force-to-optimal/smaller-than-current', title: 'How many are smaller?', level: 'easy', patterns: ['sorting', 'hash-counting'],
      statement: [{ t: 'p', text: 'For each value of `nums`, return how many values in the list are **strictly** smaller, in the original order.' }],
      examples: [{ input: 'nums = [8, 1, 2, 2, 3]', output: '[4, 0, 1, 1, 3]' }],
      constraints: ['$0 ≤ len(nums) ≤ 10⁵$', 'Integers, any range.'],
      hints: [
        'Counting for one value scans the whole list. Equal values ask the same question again.',
        'In sorted order, where does the first copy of `x` sit?',
        'Map each value to that first position.',
      ],
      bruteForce: {
        idea: 'Count the smaller values for every element.',
        code: `def smaller_counts(nums):
    return [sum(1 for y in nums if y < x) for x in nums]`,
        time: '$O(n²)$', space: '$O(1)$ besides the output',
      },
      optimized: {
        idea: 'Sort once; the first index of a value in sorted order is its count.',
        code: `def smaller_counts(nums):
    first = {}
    for i, x in enumerate(sorted(nums)):
        first.setdefault(x, i)
    return [first[x] for x in nums]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'In sorted order, everything before the first copy of `x` is smaller than `x`, and nothing after it is; so that index is the count. `setdefault` keeps the first index. The dict then answers each of the $n$ questions in expected $O(1)$: the repeated counting is gone.' },
        { t: 'p', text: '**Can it be $O(n)$?** Only with an extra assumption: if values lie in a small range $0 … V$, count how often each occurs and take running totals, $O(n + V)$.' },
      ],
      tests: [
        { input: 'smaller_counts([8, 1, 2, 2, 3])', expected: '[4, 0, 1, 1, 3]' },
        { input: 'smaller_counts([7, 7, 7])', expected: '[0, 0, 0]' },
        { input: 'smaller_counts([])', expected: '[]' },
        { input: 'smaller_counts([0, -5])', expected: '[1, 0]' },
      ],
    },
    {
      id: 'brute-force-to-optimal/longest-mountain', title: 'Longest mountain', level: 'medium', patterns: ['two-pointers', 'dp-1d'],
      statement: [{ t: 'p', text: 'A **mountain** is a contiguous piece of length at least 3 that strictly rises to a peak and then strictly falls. Return the length of the longest one, or 0.' }],
      examples: [{ input: 'a = [2, 1, 4, 7, 3, 2, 5]', output: '5', explanation: '1, 4, 7, 3, 2.' }],
      constraints: ['$0 ≤ len(a) ≤ 10⁵$', 'Integers.'],
      hints: [
        'Brute force: check every subarray. What is rechecked?',
        'Fix the peak. A mountain around it is as long as the rise before it plus the fall after it.',
        'One pass can carry the current rise length and fall length.',
      ],
      bruteForce: {
        idea: 'Test every subarray of length at least 3.',
        code: `def longest_mountain(a):
    best = 0
    for i in range(len(a)):
        for j in range(i + 3, len(a) + 1):
            part = a[i:j]
            p = part.index(max(part))
            if (0 < p < len(part) - 1
                    and all(part[k] < part[k + 1] for k in range(p))
                    and all(part[k] > part[k + 1] for k in range(p, len(part) - 1))):
                best = max(best, len(part))
    return best`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Track the current climb and descent.',
        code: `def longest_mountain(a):
    best = up = down = 0
    for i in range(1, len(a)):
        if a[i] == a[i - 1] or (down and a[i] > a[i - 1]):
            up = down = 0                    # this mountain cannot continue
        if a[i] > a[i - 1]:
            up += 1
        elif a[i] < a[i - 1]:
            down += 1
        if up and down:
            best = max(best, up + down + 1)
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**First improvement, already linear:** only a peak (larger than both neighbours) can be the top, so walk left and right from each peak while the slope holds. Different peaks never share a step on the same side, so all walks together cost $O(n)$. The waste removed was testing pieces with no possible top. **One pass:** `up` and `down` are the lengths of the rising run and of the falling run that follows it, both ending at `i`. A plateau breaks any mountain; a rise after a fall starts a new climb (the valley element is shared, which works because `up` counts steps, not elements). Whenever both are positive, the piece of `up + down + 1` elements ending at `i` is a mountain, and the longest mountain is seen when `i` is its last element.' },
      ],
      tests: [
        { input: 'longest_mountain([2, 1, 4, 7, 3, 2, 5])', expected: '5' },
        { input: 'longest_mountain([2, 2, 2])', expected: '0' },
        { input: 'longest_mountain([1, 2, 3])', expected: '0' },
        { input: 'longest_mountain([1, 3, 2, 4, 1])', expected: '3' },
        { input: 'longest_mountain([])', expected: '0' },
      ],
    },
    {
      id: 'brute-force-to-optimal/unique-letters', title: 'Letters that occur once, over all substrings', level: 'hard', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'For a string, count the letters that occur in it **exactly once**. Return the total of this count over **all** substrings of `s` (equal substrings at different positions count separately). Name the waste you remove at each step.' }],
      examples: [
        { input: 's = "ABC"', output: '10', explanation: 'Every letter of every substring occurs once: 1 + 1 + 1 + 2 + 2 + 3.' },
        { input: 's = "ABA"', output: '8', explanation: 'As above, but in "ABA" only B occurs once.' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁵$', 'Uppercase letters.'],
      hints: [
        'For a fixed start, extending the end by one letter changes the count by a small amount.',
        'Turn the question around: for one **position** `k`, in how many substrings is `s[k]` the only copy of its letter?',
        'Such a substring starts after the previous copy and ends before the next copy.',
      ],
      bruteForce: {
        idea: 'Count the letters of every substring.',
        code: `from collections import Counter

def unique_letters(s):
    n = len(s)
    return sum(1 for i in range(n) for j in range(i + 1, n + 1)
               for times in Counter(s[i:j]).values() if times == 1)`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Add the contribution of each position, once its next copy is known.',
        code: `def unique_letters(s):
    last_two = {}                        # letter -> (previous copy, latest copy)
    total = 0
    for i, letter in enumerate(s):
        p, k = last_two.get(letter, (-1, -1))
        total += (k - p) * (i - k)       # position k, now that i is its next copy
        last_two[letter] = (k, i)
    for p, k in last_two.values():
        total += (k - p) * (len(s) - k)  # no next copy
    return total`,
        time: '$O(n)$', space: '$O(σ)$ for σ distinct letters',
      },
      whyItWorks: [
        { t: 'p', text: '**Repeated work, removed first:** for a fixed start, keep the letter counts and the number of letters with count 1 while the end moves. Each step costs $O(1)$, so $O(n²)$ in total.' },
        { t: 'p', text: '**Duplicated work, removed second:** position `k` is still counted once for each of the many substrings in which it is unique. Count those substrings directly. Let `p` be the previous copy of `s[k]` (or −1) and `q` the next one (or `n`). The letter at `k` is the only copy in `s[i … j]` exactly when $p < i ≤ k$ and $k ≤ j < q$. The two choices are independent, so there are $(k − p)(q − k)$ such substrings.' },
        { t: 'p', text: 'Each letter that occurs once in a substring does so at one position, so adding the contributions of all positions counts every pair (substring, letter) once. In the loop, the first copy of a letter finds $p = k = −1$ and adds 0. The second loop closes the last copies with $q = n$. Every letter must be read, so $Ω(n)$ is a lower bound.' },
      ],
      tests: [
        { input: 'unique_letters("ABC")', expected: '10' },
        { input: 'unique_letters("ABA")', expected: '8' },
        { input: 'unique_letters("AA")', expected: '2' },
        { input: 'unique_letters("Z")', expected: '1' },
        { input: 'unique_letters("LEETCODE")', expected: '92' },
      ],
    },
    {
      id: 'brute-force-to-optimal/fixed-bounds', title: 'Subarrays with a given minimum and maximum', level: 'interview', patterns: ['sliding-window', 'two-pointers'],
      statement: [{ t: 'p', text: 'Count the subarrays whose minimum is exactly `lo` and whose maximum is exactly `hi`. Give a brute force, a quadratic improvement and then a linear solution, saying what waste each removes.' }],
      examples: [
        { input: 'nums = [1, 3, 5, 2, 7, 5], lo = 1, hi = 5', output: '2', explanation: '[1, 3, 5] and [1, 3, 5, 2].' },
        { input: 'nums = [1, 1, 1, 1], lo = 1, hi = 1', output: '10' },
      ],
      constraints: ['$2 ≤ len(nums) ≤ 10⁵$', '$1 ≤ lo ≤ hi ≤ 10⁶$'],
      hints: [
        'A running minimum and maximum per start gives $O(n²)$.',
        'Fix the **end**. Which starts are valid?',
        'A start is valid if it is after the last out-of-range value, and no later than both the last `lo` and the last `hi`.',
      ],
      bruteForce: {
        idea: 'Compute minimum and maximum of every subarray.',
        code: `def count_bounded(nums, lo, hi):
    n = len(nums)
    return sum(1 for i in range(n) for j in range(i + 1, n + 1)
               if min(nums[i:j]) == lo and max(nums[i:j]) == hi)`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For each end, count the valid starts from three remembered positions.',
        code: `def count_bounded(nums, lo, hi):
    total = 0
    bad = last_lo = last_hi = -1
    for i, x in enumerate(nums):
        if x < lo or x > hi:
            bad = i
        if x == lo:
            last_lo = i
        if x == hi:
            last_hi = i
        total += max(0, min(last_lo, last_hi) - bad)
    return total`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The quadratic step keeps `low` and `high` while extending a start, removing the repeated `min` and `max`. The linear step stops looking at starts one by one. A subarray $s … i$ qualifies exactly when (1) it contains no value outside the range, so $s > bad$; (2) it contains `lo`, so $s ≤$ `last_lo`; (3) it contains `hi`, so $s ≤$ `last_hi`. The valid starts are therefore the integers in (`bad`, min of the two], and there are that many, or none. Each subarray is counted once, at its end.' },
      ],
      tests: [
        { input: 'count_bounded([1, 3, 5, 2, 7, 5], 1, 5)', expected: '2' },
        { input: 'count_bounded([1, 1, 1, 1], 1, 1)', expected: '10' },
        { input: 'count_bounded([2, 3], 1, 5)', expected: '0' },
        { input: 'count_bounded([5, 1, 9, 1, 5], 1, 5)', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-waste', prompt: [{ t: 'p', text: 'A solution recomputes the sum of each window of size `k` from scratch. Which waste is that?' }], options: [
        { text: 'Repeated work: the next window’s sum is the last one plus one item minus one.', correct: true, why: 'So each window can be updated in $O(1)$.' },
        { text: 'Unnecessary work: most windows cannot be the answer.', correct: false, why: 'Without looking at its sum, no window can be ruled out.' },
        { text: 'A slow lookup: use a dict.', correct: false, why: 'Nothing is being looked up.' },
        { text: 'No waste: all windows must be summed separately.', correct: false, why: 'All must be considered, but not summed from scratch.' },
      ] },
      { type: 'short', id: 'kc-contrib', prompt: [{ t: 'p', text: 'In a list of length 5, how many subarrays contain the element at index 2?' }], accept: ['9', 'nine'], why: '$(2 + 1)(5 − 2) = 9$.' },
      { type: 'truefalse', id: 'kc-bound', prompt: [{ t: 'p', text: 'Finding the maximum of an unsorted list can be done in less than linear time with a good enough idea.' }], answer: false, why: 'An unread element could be the maximum, so every element must be read: $Ω(n)$.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-split', prompt: [{ t: 'p', text: 'To maximise $a[j] − a[i] + 2j − 2i$ over $i < j$ in one pass, what do you remember while scanning `j`?' }], options: [
        { text: 'the smallest $a[i] + 2i$ so far', correct: true, why: 'The expression is $(a[j] + 2j) − (a[i] + 2i)$.' },
        { text: 'the smallest $a[i]$ so far', correct: false, why: 'It ignores the distance term. In `[1, 0, 5]` it remembers index 1, scoring 5 − 0 + 2 = 7, but index 0 scores 5 − 1 + 4 = 8.' },
        { text: 'the largest $a[i] + 2i$ so far', correct: false, why: 'That term is subtracted, so you want it small.' },
        { text: 'the largest $a[i] − 2i$ so far', correct: false, why: 'Both the sign and the direction are wrong.' },
      ] },
      { type: 'mcq', id: 'mcq-stop', prompt: [{ t: 'p', text: 'You must return all pairs of equal values as index pairs. What is the worst-case lower bound?' }], options: [
        { text: '$Ω(n²)$, because the output can contain about $n²/2$ pairs.', correct: true, why: 'All equal values give every pair.' },
        { text: '$Ω(n)$, because a hash map finds them.', correct: false, why: 'Finding is cheap; writing them all out is not.' },
        { text: '$Ω(n log n)$, because of sorting.', correct: false, why: 'True but weaker than the output bound.' },
        { text: '$Ω(log n)$', correct: false, why: 'Even reading the input takes $n$.' },
      ] },
      { type: 'mcq', id: 'mcq-fit', prompt: [{ t: 'p', text: '$n ≤ 1,000$. You have a clear $O(n²)$ solution and a vague $O(n log n)$ one. What next?' }], options: [
        { text: 'Say that $O(n²)$ fits, mention the other, and ask which to write.', correct: true, why: 'About $5 · 10⁵$ pairs is fast; the interviewer decides whether to push further.' },
        { text: 'Insist on the faster one before writing anything.', correct: false, why: 'It risks having no working code.' },
        { text: 'Write the $O(n²)$ one and do not mention the other.', correct: false, why: 'You lose the chance to show the trade-off.' },
        { text: 'Claim $O(n²)$ is optimal.', correct: false, why: 'Nothing supports that.' },
      ] },
      { type: 'mcq', id: 'mcq-stress', prompt: [{ t: 'p', text: 'Which random inputs are best for a stress test?' }], options: [
        { text: 'Many short lists with values from a small range.', correct: true, why: 'They cover ties and edge cases, run fast, and give a readable counterexample.' },
        { text: 'A few lists of length $10⁶$.', correct: false, why: 'The slow oracle cannot run them, and failures are unreadable.' },
        { text: 'Only sorted lists.', correct: false, why: 'Most cases would never be exercised.' },
        { text: 'Lists with all values distinct.', correct: false, why: 'Ties are where mistakes hide.' },
      ] },
      { type: 'complexity', id: 'cx-slice', prompt: [{ t: 'p', text: 'Worst-case time of this function?' }], code: `def f(a):
    out = []
    for i in range(len(a)):
        out.append(max(a[:i + 1]))
    return out`, options: [
        { text: '$O(n²)$', correct: true, why: 'Slicing and `max` cost $i + 1$ each; the sum is about $n²/2$.' },
        { text: '$O(n)$', correct: false, why: 'The loop is linear but its body is not constant.' },
        { text: '$O(n log n)$', correct: false, why: 'The prefixes grow linearly; nothing halves.' },
        { text: '$O(n³)$', correct: false, why: 'Each iteration is linear, not quadratic.' },
      ] },
    ],
    conceptual: [
      { id: 'con-three', question: 'Name the three kinds of waste and give an example of each with its cure.',
        modelAnswer: [{ t: 'p', text: 'Repeated: re-summing each prefix; keep a running sum. Unnecessary: trying every index in a sorted list; binary search discards half. Duplicated: adding one element into every subarray that holds it; multiply by the number of such subarrays.' }],
        rubric: ['All three named.', 'A correct example each.', 'The cure matches the waste.'] },
      { id: 'con-lower', question: 'What does a lower bound give you in an interview, and what is the mistake to avoid when claiming one?',
        modelAnswer: [{ t: 'p', text: 'It tells you, and shows the interviewer, that no better order exists, so time goes to code and tests. The mistake is to claim it without an argument, or to ignore assumptions: sortedness, small value ranges or counting instead of listing can all allow faster methods.' }],
        rubric: ['Says it ends the search.', 'Gives a valid kind of argument.', 'Mentions assumptions.'] },
      { id: 'con-dominance', question: 'What is a dominance argument? Use "maximise $v[i] + i$" from this chapter.',
        modelAnswer: [{ t: 'p', text: 'It shows that one candidate is at least as good as another in every future situation, so the other can be dropped. For later `j`, the score is $(v[i] + i) + (v[j] − j)$. If $v[p] + p ≥ v[q] + q$, then `p` gives at least as high a score as `q` with every `j` after both, so `q` never needs to be remembered; one best value is enough.' }],
        rubric: ['"At least as good in every future".', 'Applied correctly to the expression.'] },
    ],
    codingExercises: [
      { id: 'ex-pair-diffs', prompt: [{ t: 'p', text: 'Write `pairs_total(a)`: the sum of $|a[i] − a[j]|$ over all pairs $i < j$, in $O(n log n)$. (Sort, then count each element’s contribution.)' }],
        starterCode: `def pairs_total(a):
    pass`,
        solution: `def pairs_total(a):
    total = before = 0
    for i, x in enumerate(sorted(a)):
        total += x * i - before
        before += x
    return total`,
        tests: [
          { input: 'pairs_total([3, 1, 6])', expected: '10' },
          { input: 'pairs_total([])', expected: '0' },
          { input: 'pairs_total([5, 5, 5])', expected: '0' },
          { input: 'pairs_total([-2, 2])', expected: '4' },
        ] },
    ],
    masteryChallenge: {
      id: 'brute-force-to-optimal/width-ramp', title: 'The widest ramp', level: 'interview', patterns: ['monotonic-stack', 'binary-search'],
      statement: [
        { t: 'p', text: 'A **ramp** is a pair $i < j$ with `a[i] <= a[j]`; its width is $j − i$. Return the largest width, or 0.' },
        { t: 'p', text: 'Work through the method and write down every stage: the brute force, an $O(n log n)$ version, an $O(n)$ version, the waste removed at each step, a proof for the last one, and a lower bound.' },
      ],
      examples: [{ input: 'a = [6, 0, 8, 2, 1, 5]', output: '4', explanation: 'Indices 1 and 5: 0 ≤ 5.' }],
      constraints: ['$1 ≤ len(a) ≤ 5 · 10⁴$', 'Integers.'],
      hints: [
        'As a left end, when is index `p` better than a later index `q`?',
        'Only indices that set a new strict minimum can be the left end of a widest ramp. Their values decrease.',
        'Scan right ends from the far right, popping left ends from that stack while they qualify.',
      ],
      bruteForce: {
        idea: 'Check every pair.',
        code: `def widest_ramp(a):
    n = len(a)
    return max((j - i for i in range(n) for j in range(i + 1, n)
                if a[i] <= a[j]), default=0)`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'A decreasing stack of left ends, matched from the right.',
        code: `def widest_ramp(a):
    stack = []
    for i, x in enumerate(a):
        if not stack or x < a[stack[-1]]:
            stack.append(i)
    best = 0
    for j in range(len(a) - 1, -1, -1):
        while stack and a[stack[-1]] <= a[j]:
            best = max(best, j - stack.pop())
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Left ends.** If an earlier index `p` has `a[p] <= a[q]`, every right end that works for `q` works for `p` with more width, so `q` is dominated. The survivors are the strict prefix minima, with decreasing values. **The $O(n log n)$ step:** for each `j`, binary search these survivors for the earliest one with value $≤ a[j]$.' },
        { t: 'p', text: '**The linear step.** Scan `j` from right to left. If the top of the stack (the latest, smallest left end) qualifies, record its width and pop it for good: any `j` still to come is further left and would give less. Each left end of an optimal ramp is therefore popped at its widest `j`. When the top does not qualify, neither do the earlier, larger ones, so stopping is safe. Pushes and pops total at most $2n$. **Lower bound:** $Ω(n)$, since an unread end value could create a wider ramp.' },
      ],
      tests: [
        { input: 'widest_ramp([6, 0, 8, 2, 1, 5])', expected: '4' },
        { input: 'widest_ramp([9, 8, 1, 0, 1, 9, 4, 0, 4, 1])', expected: '7' },
        { input: 'widest_ramp([5, 4, 3])', expected: '0' },
        { input: 'widest_ramp([2, 2])', expected: '1' },
        { input: 'widest_ramp([1])', expected: '0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Brute force** = candidates × work per candidate. Say it, cost it, keep it as the oracle.',
      '**Waste:** repeated (reuse it), unnecessary (rule it out), duplicated (count it once), slow lookup (change the structure).',
      '**Split** expressions in $i$ and $j$; remember the best of the $i$ part.',
      '**Contribution:** count how many candidates each element is in.',
      '**Stop** at a lower bound (input, output, sorting, adversary) or when the limits are met.',
      '**Justify** each step (invariant or dominance) and stress test.',
    ],
    complexity: [
      { operation: 'sum of subarray sums by contribution', worst: '$O(n)$', space: '$O(1)$', why: 'One term per element.' },
      { operation: 'best split pair', worst: '$O(n)$', space: '$O(1)$', why: 'One remembered value.' },
      { operation: 'widest ramp', worst: '$O(n)$', space: '$O(n)$', why: 'Each index pushed and popped at most once.' },
    ],
    templates: [
      { id: 'tpl-split', title: 'Best pair when the score splits', code: `def best_split(a, left_score, right_score):
    best, left = None, None
    for j, x in enumerate(a):
        if left is not None:
            value = left + right_score(x, j)
            best = value if best is None else max(best, value)
        here = left_score(x, j)
        left = here if left is None else max(left, here)
    return best` },
      { id: 'tpl-stress', title: 'Stress test', code: `import random

def stress(slow, fast, trials=2000, size=7, low=-3, high=3):
    for seed in range(trials):
        rng = random.Random(seed)
        a = [rng.randint(low, high) for _ in range(rng.randint(0, size))]
        if slow(list(a)) != fast(list(a)):
            return a
    return None` },
    ],
  },

  flashcards: [
    { id: 'fc-formula', front: 'Cost of a brute force?', back: 'Number of candidates × work to check one.' },
    { id: 'fc-waste', front: 'Three kinds of waste?', back: 'Repeated, unnecessary, duplicated.' },
    { id: 'fc-contrib', front: 'How many subarrays contain index k?', back: '(k + 1)(n − k).' },
    { id: 'fc-split', front: 'A score involves i and j. First move?', back: 'Separate the i terms from the j terms.' },
    { id: 'fc-bounds', front: 'Four lower-bound arguments?', back: 'Read the input, write the output, comparison sorting, adversary.' },
    { id: 'fc-stress', front: 'Best stress-test inputs?', back: 'Many short lists over a small value range, fixed seeds.' },
  ],
};
