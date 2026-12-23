// Chapter 35 · Counting, Radix and Bucket Sort. Data only (schema v1).
// Chapter 29 proved the Ω(n log n) bound for comparison sorts and noted that counting and radix sort
// escape it; chapter 19 taught counting with hash maps. This chapter: why indexing by key escapes the
// bound, counting sort (simple and stable), LSD radix sort with its proof and base choice, MSD radix
// for strings [Advanced], bucket sort with the expected-linear proof, and bucketing without sorting
// (pigeonhole: maximum gap, frequency buckets, H-index).

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

export default {
  schemaVersion: 1,
  id: 'linear-time-sorts',

  // A — objectives
  objectives: [
    'Explain exactly which assumption of the $Ω(n log n)$ lower bound counting sort, radix sort and bucket sort break, and what they assume about the keys instead.',
    'Implement **counting sort** for integers in `range(k)` in $Θ(n + k)$, including the **stable** prefix-sum version that sorts records by key.',
    'Implement **LSD radix sort**, prove it correct by induction on the digits (and show why it needs a stable digit sort), and choose the base: $Θ(d(n + b))$ for $d$ digits in base $b$.',
    'Implement **bucket sort** for uniformly distributed reals and prove its expected $Θ(n)$ time from $E[nᵢ²] = 2 − 1/n$; know its worst case.',
    'Use counting and bucketing **without fully sorting**: frequency buckets, H-index, and the pigeonhole argument behind maximum gap.',
    'Judge when linear-time sorts pay off in practice (measured: counting sort beats `sorted` in Python, radix sort does not; in compiled code radix sort wins by a factor of 6) and sort strings with MSD radix sort. [MSD: Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'sorting-fundamentals': 'You need the decision-tree lower bound (any **comparison** sort needs $⌈log₂ n!⌉$ comparisons in the worst case) and stability, which radix sort depends on completely.',
    'hash-tables': 'You need counting occurrences with a dictionary or `Counter` in $O(n)$ expected time. Counting sort is the same idea with a plain array indexed by the key, which works when keys are small integers.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A teacher has 300 exam papers marked from 0 to 100 and wants them in order of score. Comparing papers two at a time, as every sort so far has done, needs at least $log₂ 300! ≈ 2,050$ comparisons. But nobody sorts papers that way. You lay out 101 trays labelled 0 to 100, drop each paper into the tray of its score, and stack the trays in order. Each paper is handled once: 300 steps, plus 101 for the trays. No paper was ever compared with another.' },
    { t: 'p', text: 'That is **counting sort**, and it does not contradict the lower bound of [Sorting Fundamentals](#sorting-fundamentals). The bound is about algorithms that learn about keys **only** by comparing two of them, one yes/no answer at a time. Dropping a paper into tray 73 uses the key itself as an address and learns "which of 101 trays" in one step. The price is an assumption: keys must be small integers (or be turned into them). **Radix sort** stretches the idea to large integers and strings by sorting one digit at a time; **bucket sort** stretches it to real numbers that are spread evenly.' },
    { t: 'predict', prompt: 'You must sort $10⁶$ integers, each between 0 and 999. Counting sort uses one counter per possible value. Roughly how many basic steps does it take: about $10³$, $10⁶$, $2 × 10⁷$ or $10⁹$?', accept: ['10^6', '1e6', '10⁶', '1000000', '1,000,000', 'a million', 'million', '10**6'], placeholder: 'an order of magnitude', explain: '**About $10⁶$**: one pass over the $n = 10⁶$ items to count, one over the $k = 1000$ counters, and $n$ writes: $Θ(n + k)$. A comparison sort needs about $n log₂ n ≈ 2 × 10⁷$ comparisons. Measured in CPython: counting sort 0.054 s, `sorted` 0.133 s.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'beyond-bound', title: 'Why the lower bound does not apply', label: 'essential',
      blocks: [
        { t: 'p', text: 'The $Ω(n log n)$ proof models a sorting algorithm as a **decision tree**: every step asks "is $aᵢ < aⱼ$?" and branches two ways, and a tree with $n!$ leaves (one per possible order) has height at least $log₂ n!$. The model fits every algorithm that treats keys as opaque things it can only compare: merge sort, quick sort, heap sort, `sorted` with a custom comparator.' },
        { t: 'p', text: 'Counting sort does not fit the model. `count[x] += 1` uses the value of $x$ as an **array index**, which branches $k$ ways in one step, not two. So it is not a comparison sort, and the bound says nothing about it. What it needs instead is knowledge about the keys:' },
        { t: 'table', head: ['algorithm', 'assumption about the keys', 'time'], rows: [
          ['counting sort', 'integers in a known small range `range(k)`', '$Θ(n + k)$'],
          ['radix sort', 'integers (or strings) with $d$ digits in base $b$', '$Θ(d(n + b))$'],
          ['bucket sort', 'reals spread roughly uniformly over a known interval', 'expected $Θ(n)$'],
        ], caption: 'Each one trades the generality of comparison sorts (any keys with an order) for an assumption that lets it compute positions from key values.' },
        { t: 'callout', tone: 'warning', title: 'Linear in what?', blocks: [
          { t: 'p', text: '$Θ(n + k)$ is linear in $n$ only when $k = O(n)$. Sorting 10 items whose values go up to $10⁹$ with counting sort allocates a billion counters. Always state both parameters: "$O(n + k)$, which is $O(n)$ because $k ≤ 1000$".' },
        ] },
      ],
    },
    {
      id: 'counting', title: 'Counting sort', label: 'essential',
      blocks: [
        { t: 'p', text: '**Plain integers** (listing 1): count how often each value $0 … k − 1$ occurs, then write each value as many times as it was counted. Two passes: $Θ(n)$ to count, $Θ(n + k)$ to write. Extra space $Θ(k)$ for the counts plus the output.' },
        { t: 'p', text: '**Records sorted by an integer key** (listing 2): writing values back is not enough when items carry other data (students with a grade, edges with a weight). Compute where each key\'s block **starts** in the output: `start[v]` = number of items with key less than $v$, a running (prefix) sum of the counts. Then scan the input left to right and put each item at `start[key]`, advancing that slot by one.' },
        { t: 'callout', tone: 'proof', title: 'Why the prefix-sum version is correct and stable', blocks: [
          { t: 'p', text: '**Correct:** the items with key $v$ must occupy output positions `start[v]` to `start[v] + count[v] − 1`, since exactly `start[v]` items have a smaller key. The placement loop writes the items with key $v$ into exactly these positions, one each, so every position is filled once and the keys are in order. **Stable:** items with key $v$ are written in the order they are scanned, left to right, into increasing positions of their block, so equal keys keep their input order. Stability is not a detail here: it is what makes counting sort usable inside radix sort.' },
        ] },
        { t: 'list', items: [
          '**Negative or offset keys:** subtract the minimum first: keys in $[lo, hi]$ become $0 … hi − lo$, with $k = hi − lo + 1$ (coding exercise 1).',
          '**Characters:** a string over a fixed alphabet is sorted in $Θ(n + σ)$ with $σ = 26$ or 256 counters; anagram signatures as count tuples ([Strings](#strings)) are the same idea.',
          '**Measured** in CPython, $10⁶$ integers in `range(1000)`: plain counting sort 0.054 s, the stable version 0.134 s, `sorted` 0.133 s. The plain version wins even against C, because its loops do almost nothing per item.',
        ] },
        { t: 'figure', diagram: A([0, 1, 3, 4], [], {}), caption: 'For keys `[3, 1, 2, 3, 0, 1]` with $k = 4$ the counts are `[1, 2, 1, 2]`, so the blocks start at `start = [0, 1, 3, 4]`: each entry is the number of smaller keys. Worked example 1 traces the placement.' },
      ],
    },
    {
      id: 'radix', title: 'Radix sort: one digit at a time', label: 'essential',
      blocks: [
        { t: 'p', text: 'Counting sort fails for 32-bit integers: $k = 2³² ≈ 4 × 10⁹$ counters. **Radix sort** writes each key in base $b$ with $d$ digits and runs a stable counting sort on **one digit at a time**, from the **least significant** digit to the most significant (LSD radix sort, listing 3). Each pass needs only $b$ counters. It is how punched-card sorting machines worked from the early 1900s: one pass of the sorter per card column, least significant column first.' },
        { t: 'figure', diagram: A([170, 90, 802, 2, 24, 45, 75, 66], [], {}), caption: '`[170, 45, 75, 90, 802, 24, 2, 66]` after the first pass (stable sort by the last decimal digit): 0, 0, 2, 2, 4, 5, 5, 6. Items with the same last digit (170 and 90; 802 and 2) keep their input order. Worked example 3 completes the sort.' },
        { t: 'callout', tone: 'proof', title: 'Correctness by induction on the digits', blocks: [
          { t: 'p', text: '**Claim:** after pass $t$ (digits $0 … t − 1$, counting from the least significant), the list is sorted by the number formed by the last $t$ digits. **Base** $t = 1$: one counting sort by the last digit. **Step:** pass $t + 1$ sorts by digit $t$. Take two keys $x$, $y$ and compare their last $t + 1$ digits. If their digit $t$ differs, the pass puts them in the right order directly. If digit $t$ is equal, their order by the last $t + 1$ digits is their order by the last $t$ digits, which is how they were arranged before this pass (induction hypothesis), and the **stable** pass keeps that order. After $d$ passes the list is sorted by all digits, that is, by value. ∎' },
          { t: 'p', text: '**Counterexample without stability:** start from `[12, 11]`. The units pass gives `[11, 12]`. Both keys have tens digit 1, so an unstable tens pass is free to output `[12, 11]`, which is wrong. The induction step uses stability exactly in this equal-digit case.' },
        ] },
        { t: 'p', text: '**Cost:** $d$ passes of a counting sort with $b$ counters: $Θ(d(n + b))$. For keys below $U$ in base $b$, $d = ⌈log_b U⌉$. **Choosing the base** is a trade-off: a larger $b$ means fewer passes but more counters per pass. Taking $b ≈ n$ gives $d = ⌈log_n U⌉$ passes; when keys are below $n^c$, that is $c$ passes of $Θ(n)$: **linear time for polynomially bounded integers** (practice problem 5 sorts keys below $n³$ in three passes). For machine words, $b = 2⁸$ (4 passes over 32 bits) or $2¹⁶$ (2 passes) are typical, with digits extracted by shifts and masks.' },
        { t: 'table', head: ['$10⁶$ random 32-bit integers', 'time'], rows: [
          ['CPython radix sort, base $2⁴$ (8 passes)', '1.91 s'],
          ['CPython radix sort, base $2⁸$ (4 passes)', '0.87 s'],
          ['CPython radix sort, base $2¹⁶$ (2 passes)', '0.73 s'],
          ['CPython `sorted` (Timsort in C)', '0.28 s'],
          ['Node.js radix sort, base $2¹⁶$, typed arrays ($10⁶$ / $10⁷$ items)', '9.3 ms / 120 ms'],
          ['Node.js built-in `Uint32Array.sort` ($10⁶$ / $10⁷$ items)', '64 ms / 798 ms'],
        ], caption: '**Theory against practice.** In compiled code radix sort is 6 to 7 times faster than the built-in comparison sort for large arrays of integers, which is why databases, GPU libraries and suffix-array builders use it. In CPython each pass is an interpreted loop over all items, and `sorted` in C wins by a factor of 2.6.' },
      ],
    },
    {
      id: 'msd', title: 'MSD radix sort for strings', label: 'advanced',
      blocks: [
        { t: 'p', text: 'LSD radix sort needs all keys to have the same number of digits. For strings of different lengths, sort from the **most significant** character instead (MSD, listing 5): split the strings into buckets by their first character, with strings that have ended placed first (`"car"` before `"cart"`), then sort each bucket recursively by the next character. Buckets never need merging: everything in bucket `a` precedes everything in bucket `b`.' },
        { t: 'list', items: [
          '**Cost:** $O(N + n · σ)$ in the worst case for $n$ strings of total length $N$ over an alphabet of $σ$ characters, but it reads only the characters needed to tell strings apart: the **distinguishing prefixes**. Random strings are separated after about $log_σ n$ characters each.',
          '**It is a trie built on the fly:** each recursive call is a trie node and the buckets are its children ([Tries](#tries)). Small buckets should switch to insertion sort, because allocating $σ$ buckets for 3 strings is wasteful.',
          '**Uses:** sorting large string sets (American flag sort is an in-place MSD variant), and building suffix arrays, where radix sorting of ranks is the standard tool.',
        ] },
      ],
    },
    {
      id: 'bucket', title: 'Bucket sort for evenly spread reals', label: 'essential',
      blocks: [
        { t: 'p', text: 'For $n$ real numbers in $[0, 1)$, create $n$ buckets, put $x$ into bucket $⌊n x⌋$, sort each bucket (with insertion sort, since buckets are tiny), and concatenate the buckets in order (listing 4). Bucket $i$ holds the values in $[i/n, (i + 1)/n)$, so all of bucket $i$ precedes all of bucket $i + 1$, and sorting within buckets finishes the job.' },
        { t: 'callout', tone: 'proof', title: 'Expected Θ(n) for uniform input', blocks: [
          { t: 'p', text: 'Assume the $n$ values are independent and uniform on $[0, 1)$. Distributing and concatenating cost $Θ(n)$; insertion sort on a bucket of $nᵢ$ items costs $O(nᵢ²)$, so the expected total is $Θ(n) + Σ_i O(E[nᵢ²])$. Each value lands in bucket $i$ with probability $p = 1/n$, independently, so $nᵢ$ is binomial with mean $np = 1$ and variance $np(1 − p) = 1 − 1/n$. Hence $E[nᵢ²] = Var(nᵢ) + E[nᵢ]² = (1 − 1/n) + 1 = 2 − 1/n$, and the expected sorting work is $n(2 − 1/n) = 2n − 1 = Θ(n)$. ∎ (Simulated with $n = 1000$ over 2,000 trials: mean $Σ nᵢ² = 1,998.6$, formula 1,999.)' },
        ] },
        { t: 'list', items: [
          '**Worst case:** if the values are not spread out, most of them land in a few buckets. All in one bucket with insertion sort: $Θ(n²)$. Measured with values $u⁸$ for uniform $u$ (bunched near 0): 0.126 s against 0.003 s for uniform values at $n = 10⁴$, and 0.44 s against 0.007 s at $2 × 10⁴$, growing quadratically. Sorting buckets with an $O(m log m)$ sort caps the worst case at $O(n log n)$.',
          '**Other distributions:** if the distribution is known, choose bucket boundaries at its quantiles so each bucket is equally likely. Unknown data can be sampled first (this is how sample sort and many parallel sorts choose their splitters).',
          '**Practice:** in CPython bucket sort of $10⁶$ uniform floats took 1.20 s against 0.17 s for `sorted`: it allocates a million small lists. Its importance is as an idea: distribute by value, then handle small groups.',
        ] },
      ],
    },
    {
      id: 'no-sort', title: 'Counting and bucketing without sorting', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many interview problems that look like sorting problems need only part of the order, and the counting idea answers them in linear time without producing a sorted list at all:' },
        { t: 'list', items: [
          '**Frequency buckets:** to find the $k$ most frequent values, count with a dictionary, then put each value into bucket `freq` (frequencies are between 1 and $n$) and read the buckets from high to low: $O(n)$, against $O(n log n)$ for sorting by frequency (practice problem 3).',
          '**Capped counting:** the H-index needs, for each $h$, how many papers have at least $h$ citations. Citations above $n$ can be treated as $n$, so $n + 1$ counters suffice even if citations reach $10⁹$ (practice problem 4).',
          '**Pigeonhole buckets:** to find the largest gap between consecutive values in sorted order, $n$ values spread over $[lo, hi]$ must have some gap at least $(hi − lo)/(n − 1)$. With buckets narrower than that, the largest gap is never inside a bucket, so only each bucket\'s minimum and maximum matter: $O(n)$ without sorting (mastery challenge).',
          '**Checking against a sorted order:** "how many students stand in the wrong place?" needs the sorted heights only implicitly, which a counting array provides in $O(n + k)$ (practice problem 1).',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([1, 2, 1, 2], [], {}), caption: 'Counting sort of `[3, 1, 2, 3, 0, 1]` with $k = 4$: the count array (index = value) is `[1, 2, 1, 2]`. Writing value $v$ `count[v]` times gives `[0, 1, 1, 2, 3, 3]`. The interactive sorting visualizer arrives with the other visualizers; these figures are static.' },
    { diagram: A([0, 1, 3, 4], [], {}), caption: 'The prefix sums of those counts, `start = [0, 1, 3, 4]`: the block of key $v$ starts at the number of keys smaller than $v$. The stable version places each record at `start[key]` and advances it.' },
    { diagram: A([2, 24, 45, 66, 75, 90, 170, 802], [], {}), caption: 'LSD radix sort of `[170, 45, 75, 90, 802, 24, 2, 66]` in base 10 after the third and last pass: three stable passes (units, tens, hundreds) sort three-digit keys.' },
    { diagram: { kind: 'array', values: ['.04 .07', '.13', '', '.35 .41', '.52', '.59', '.70', '', '.90 .95'], highlight: [0, 3, 8] }, caption: 'Bucket sort of ten values in $[0, 1)$ with 9 buckets (bucket $i$ = values in $[i/9, (i + 1)/9)$) drawn as cells: a few buckets get two items, most get one or none, so sorting inside them is cheap. On uniform input the expected sum of squared bucket sizes is $2n − 1$.' },
  ],

  // F — code
  code: [
    {
      id: 'counting', title: 'Counting sort for integers in range(k)',
      code: `def counting_sort(nums, k):
    """Sort integers from range(k). Theta(n + k) time, Theta(n + k) space."""
    count = [0] * k
    for x in nums:
        count[x] += 1                  # how many times each value occurs
    out = []
    for v in range(k):
        out.extend([v] * count[v])     # write value v count[v] times
    return out

print(counting_sort([3, 1, 2, 3, 0, 1], 4))   # [0, 1, 1, 2, 3, 3]
print(counting_sort([], 5))                    # []`,
      walkthrough: [
        { lines: [3, 5], text: 'One counter per possible value, indexed by the value itself: no comparisons. $Θ(k)$ to allocate, $Θ(n)$ to count.' },
        { lines: [6, 8], text: 'Visit the values in increasing order and write each one as many times as it occurred. The loop runs $k$ times and writes $n$ items in total: $Θ(n + k)$.' },
        { lines: [11, 11], text: 'An index outside `range(k)` raises `IndexError`; a negative one silently counts the wrong value (Python wraps negative indices). Validate or offset keys first.' },
      ],
      tests: [
        { input: 'counting_sort([2, 0, 2, 1], 3)', expected: '[0, 1, 2, 2]' },
        { input: 'counting_sort([0, 0, 0], 1)', expected: '[0, 0, 0]' },
        { input: 'counting_sort([9, 1, 5], 10)', expected: '[1, 5, 9]' },
      ],
    },
    {
      id: 'stable', title: 'Stable counting sort of records by key (prefix sums)',
      code: `def counting_sort_by_key(items, key, k):
    """Stable sort of items whose key(item) is an integer in range(k)."""
    start = [0] * (k + 1)
    for it in items:
        start[key(it) + 1] += 1        # start[v + 1] counts key v
    for v in range(k):
        start[v + 1] += start[v]       # now start[v] = number of keys < v
    out = [None] * len(items)
    for it in items:                   # left to right: equal keys keep order
        v = key(it)
        out[start[v]] = it
        start[v] += 1                  # the next free slot for key v
    return out

students = [('Ana', 2), ('Ben', 0), ('Cy', 2), ('Di', 1), ('Ed', 0)]
print(counting_sort_by_key(students, lambda s: s[1], 3))
# [('Ben', 0), ('Ed', 0), ('Di', 1), ('Ana', 2), ('Cy', 2)]`,
      walkthrough: [
        { lines: [3, 5], text: 'Count key $v$ in slot $v + 1$; the shift by one makes the next loop produce starting positions directly.' },
        { lines: [6, 7], text: 'Running sum: afterwards `start[v]` is the number of items with key smaller than $v$, which is exactly where the block of key $v$ begins in the output.' },
        { lines: [9, 12], text: 'Place every item at the next free slot of its key\'s block. Scanning left to right fills each block in input order: stable. Ana stays before Cy, Ben before Ed.' },
      ],
      tests: [
        { input: 'counting_sort_by_key([], lambda x: x, 3)', expected: '[]' },
        { input: 'counting_sort_by_key(["bb", "a", "cc", "d"], len, 3)', expected: "['a', 'd', 'bb', 'cc']" },
        { input: 'counting_sort_by_key([(1, "x"), (0, "y"), (1, "z")], lambda p: p[0], 2)', expected: "[(0, 'y'), (1, 'x'), (1, 'z')]" },
      ],
    },
    {
      id: 'radix', title: 'LSD radix sort for non-negative integers',
      code: `def radix_sort(nums, base=256):
    """LSD radix sort of non-negative integers: Theta(d(n + base)),
    where d is the number of base-\`base\` digits of the largest key."""
    a = list(nums)
    if not a:
        return a
    largest, place = max(a), 1
    while place <= largest:            # one pass per digit of the largest key
        count = [0] * (base + 1)
        for x in a:
            count[(x // place) % base + 1] += 1
        for d in range(base):
            count[d + 1] += count[d]   # start of each digit's block
        out = [0] * len(a)
        for x in a:                    # stable counting sort by this digit
            d = (x // place) % base
            out[count[d]] = x
            count[d] += 1
        a = out
        place *= base                  # next, more significant digit
    return a

print(radix_sort([170, 45, 75, 90, 802, 24, 2, 66], base=10))
# [2, 24, 45, 66, 75, 90, 170, 802]
print(radix_sort([2**40, 7, 2**20, 0]))   # [0, 7, 1048576, 1099511627776]`,
      walkthrough: [
        { lines: [7, 8], text: '`place` is $b^t$ for pass $t$, so `(x // place) % base` is digit $t$ of $x$. The loop stops once `place` exceeds the largest key: $d = ⌈log_b(max + 1)⌉$ passes.' },
        { lines: [9, 18], text: 'Listing 2 with "digit $t$" as the key. Its stability is what the correctness proof needs.' },
        { lines: [19, 20], text: 'The output of one pass is the input of the next. After the last pass the list is sorted by every digit, least significant first, which is sorted by value.' },
        { lines: [25, 25], text: 'Base 256: $2⁴⁰$ has 6 base-256 digits, so 6 passes of 256 counters each. In base 2 it would take 41 passes; with one counter per value, $2⁴⁰$ counters.' },
      ],
      tests: [
        { input: 'radix_sort([])', expected: '[]' },
        { input: 'radix_sort([0, 0, 0])', expected: '[0, 0, 0]' },
        { input: 'radix_sort([5, 3, 9, 3], base=2)', expected: '[3, 3, 5, 9]' },
        { input: 'radix_sort(list(range(1000, 0, -7))) == sorted(range(1000, 0, -7))', expected: 'True' },
      ],
    },
    {
      id: 'bucket', title: 'Bucket sort for values in [0, 1)',
      code: `def insertion_sort(b):
    for i in range(1, len(b)):
        x, j = b[i], i - 1
        while j >= 0 and b[j] > x:
            b[j + 1] = b[j]
            j -= 1
        b[j + 1] = x

def bucket_sort(values):
    """Sort reals in [0, 1). Expected Theta(n) if they are uniform."""
    n = len(values)
    buckets = [[] for _ in range(n)]
    for x in values:
        buckets[int(n * x)].append(x)  # bucket i holds [i/n, (i+1)/n)
    out = []
    for b in buckets:
        insertion_sort(b)              # tiny on average: E[size^2] = 2 - 1/n
        out.extend(b)
    return out

print(bucket_sort([0.78, 0.17, 0.39, 0.26, 0.72, 0.94, 0.21, 0.12, 0.23, 0.68]))
# [0.12, 0.17, 0.21, 0.23, 0.26, 0.39, 0.68, 0.72, 0.78, 0.94]`,
      walkthrough: [
        { lines: [12, 14], text: '$n$ buckets for $n$ values. `int(n * x)` is in `range(n)` because $0 ≤ x < 1$. A value of exactly 1.0 would overflow the last bucket: the input contract matters.' },
        { lines: [16, 18], text: 'Every value in bucket $i$ is smaller than every value in bucket $i + 1$, so sorting each bucket and concatenating them in order sorts everything.' },
        { lines: [17, 17], text: 'Insertion sort costs $O(nᵢ²)$ on a bucket of $nᵢ$ items. On uniform input $E[nᵢ²] = 2 − 1/n$, so all buckets together cost expected $2n − 1$ steps. On bunched input one bucket may get almost everything: $Θ(n²)$.' },
      ],
      tests: [
        { input: 'bucket_sort([])', expected: '[]' },
        { input: 'bucket_sort([0.5])', expected: '[0.5]' },
        { input: 'bucket_sort([0.9, 0.1, 0.5, 0.1])', expected: '[0.1, 0.1, 0.5, 0.9]' },
        { input: 'bucket_sort([0.0, 0.999, 0.25])', expected: '[0.0, 0.25, 0.999]' },
      ],
    },
    {
      id: 'msd', title: 'MSD radix sort for strings (Advanced)',
      code: `def msd_sort(words, d=0):
    """Sort strings by bucketing on character d, then recursing on d + 1."""
    if len(words) <= 1:
        return list(words)
    out = [w for w in words if len(w) == d]   # ended strings come first
    buckets = {}
    for w in words:
        if len(w) > d:
            buckets.setdefault(w[d], []).append(w)
    for ch in sorted(buckets):         # at most alphabet-size distinct keys
        out += msd_sort(buckets[ch], d + 1)
    return out

print(msd_sort(['she', 'sells', 'sea', 'shells', 'by', 'the', 'sea', 'shore']))
# ['by', 'sea', 'sea', 'sells', 'she', 'shells', 'shore', 'the']`,
      walkthrough: [
        { lines: [5, 5], text: 'A string of length $d$ has no character $d$: it is a prefix of everything else in this bucket, so it comes first (`"car"` < `"cart"`).' },
        { lines: [6, 9], text: 'Distribute the remaining strings by their character at position $d$, keeping input order inside each bucket (stable).' },
        { lines: [10, 11], text: 'Buckets in character order, each sorted recursively on the next position. `sorted(buckets)` orders at most $σ$ distinct characters; with a fixed alphabet, an array of $σ$ buckets indexed by `ord(ch)` avoids even that comparison sort.' },
      ],
      tests: [
        { input: 'msd_sort([])', expected: '[]' },
        { input: "msd_sort(['b', 'ab', 'a', ''])", expected: "['', 'a', 'ab', 'b']" },
        { input: "msd_sort(['cart', 'car', 'cat', 'ca'])", expected: "['ca', 'car', 'cart', 'cat']" },
      ],
    },
    {
      id: 'simulate', title: 'Checking E[sum of squared bucket sizes] = 2n − 1',
      code: `import random
from collections import Counter

def sum_squares(n, rng):
    """Sum of squared bucket sizes when n uniform values go into n buckets."""
    sizes = Counter(int(n * rng.random()) for _ in range(n))
    return sum(s * s for s in sizes.values())

rng = random.Random(1)
n, trials = 1000, 2000
mean = sum(sum_squares(n, rng) for _ in range(trials)) / trials
print(round(mean, 1), 2 * n - 1)       # 1998.3 1999`,
      walkthrough: [
        { lines: [4, 7], text: 'Empty buckets contribute 0, so counting only the non-empty ones is enough.' },
        { lines: [9, 12], text: 'The average over 2,000 trials lands within about 0.1% of $2n − 1$, the value derived from $E[nᵢ²] = 2 − 1/n$.' },
      ],
      tests: [
        { input: 'sum_squares(1, random.Random(0))', expected: '1' },
        { input: 'sum_squares(5, random.Random(0)) >= 5', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'counting sort, keys in `range(k)`', best: '$Θ(n + k)$', average: '$Θ(n + k)$', worst: '$Θ(n + k)$', space: '$Θ(n + k)$', why: 'One pass to count, one over the $k$ counters, $n$ writes. Linear when $k = O(n)$; useless when $k ≫ n$.' },
      { operation: 'stable counting sort (prefix sums)', worst: '$Θ(n + k)$', space: '$Θ(n + k)$', why: 'Count, running sum over $k$ slots, place each item once.' },
      { operation: 'LSD radix sort, $d$ digits in base $b$', worst: '$Θ(d(n + b))$', space: '$Θ(n + b)$', why: '$d$ stable counting-sort passes with $b$ counters. Keys below $n^c$ in base $n$: $c$ passes, $Θ(cn)$.' },
      { operation: 'MSD radix sort, $n$ strings, total length $N$', worst: '$O(N + nσ)$', space: '$O(n + σ · depth)$', why: 'Each character of each distinguishing prefix is read once; each bucket level costs $σ$ buckets.' },
      { operation: 'bucket sort, $n$ values in $[0, 1)$', best: '$Θ(n)$', average: 'expected $Θ(n)$ (uniform input)', worst: '$Θ(n²)$ with insertion sort in buckets', space: '$Θ(n)$', why: '$E[Σ nᵢ²] = n(2 − 1/n) = 2n − 1$; all values in one bucket gives $n²$.' },
      { operation: 'frequency buckets / capped counting / pigeonhole gaps', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Values, frequencies or capped counts index an array of size $O(n)$; no sorted output is needed.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** All of these are linear only under assumptions on the keys, and their constant factors depend on memory traffic. Measured: in CPython, plain counting sort of $10⁶$ small integers (0.054 s) beats `sorted` (0.133 s), but radix sort (0.73 s) and bucket sort (1.20 s) lose to it, because their per-item work runs in the interpreter. In compiled code (Node.js, typed arrays) radix sort of $10⁷$ 32-bit integers took 120 ms against 798 ms for the built-in sort.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Counting sort with prefix sums', level: 'beginner',
      problem: [{ t: 'p', text: 'Sort the keys `[3, 1, 2, 3, 0, 1]` ($k = 4$) with the stable version (listing 2), tracking `start`.' }],
      steps: [
        { text: '**Count** (shifted by one): key 3 twice, 1 twice, 2 once, 0 once, so `start = [0, 1, 2, 1, 2]`.', state: A([0, 1, 2, 1, 2]) },
        { text: '**Running sum:** `start = [0, 1, 3, 4, 6]`. Key 0 starts at position 0, key 1 at 1, key 2 at 3, key 3 at 4 (and 6 is the total).', state: A([0, 1, 3, 4, 6]) },
        { text: '**Place, left to right:** 3 → position 4 (`start[3] = 5`); 1 → 1 (`start[1] = 2`); 2 → 3; 3 → 5; 0 → 0; 1 → 2.' },
        { text: '**Output:** positions 0 to 5 hold `[0, 1, 1, 2, 3, 3]`. The first 3 of the input went to position 4, the second to 5: input order kept, stable. 6 + 4 steps, no comparisons.', state: A([0, 1, 1, 2, 3, 3]) },
      ],
      takeaway: 'Prefix sums of the counts turn "how many of each key" into "where each key\'s block starts". Placing items left to right then sorts them stably.',
    },
    {
      title: 'Sorting records stably by a small key', level: 'easy',
      problem: [{ t: 'p', text: 'Orders have a priority 0 (urgent), 1 or 2 and arrive in time order: `[(A, 2), (B, 0), (C, 1), (D, 0), (E, 2), (F, 1)]`. Sort by priority, keeping time order within each priority, in linear time.' }],
      steps: [
        { text: '**Counts** per priority: 0 → 2 (B, D), 1 → 2 (C, F), 2 → 2 (A, E). **Starts:** 0, 2, 4.' },
        { text: '**Place in arrival order:** A → 4, B → 0, C → 2, D → 1, E → 5, F → 3.' },
        { text: '**Result:** `[B, D, C, F, A, E]`. Within each priority the arrival order (B before D, C before F, A before E) is kept, because items are placed in scan order.' },
        { text: '**Why not `count[v] += 1` and rewrite the keys?** That loses the orders\' other fields. Records need positions, which the prefix sums provide. And an unstable method would break the "first come, first served" rule within a priority.' },
      ],
      takeaway: 'For records with an integer key in a small range, stable counting sort is a linear-time `sorted(..., key=...)`.',
    },
    {
      title: 'LSD radix sort, pass by pass', level: 'medium',
      problem: [{ t: 'p', text: 'Sort `[170, 45, 75, 90, 802, 24, 2, 66]` with LSD radix sort in base 10. Show the list after each pass.' }],
      steps: [
        { text: '**Pass 1 (units):** digits 0, 5, 5, 0, 2, 4, 2, 6. Stable sort: `[170, 90, 802, 2, 24, 45, 75, 66]`.', state: A([170, 90, 802, 2, 24, 45, 75, 66]) },
        { text: '**Pass 2 (tens):** digits 7, 9, 0, 0, 2, 4, 7, 6. Stable sort: `[802, 2, 24, 45, 66, 170, 75, 90]`. 802 stays before 2 (both tens digit 0, and 802 came first after pass 1); the list is now sorted by the last two digits: 02, 02, 24, 45, 66, 70, 75, 90.', state: A([802, 2, 24, 45, 66, 170, 75, 90]) },
        { text: '**Pass 3 (hundreds):** digits 8, 0, 0, 0, 0, 1, 0, 0. Stable sort: `[2, 24, 45, 66, 75, 90, 170, 802]`. Among the keys with hundreds digit 0, the order from pass 2 (2, 24, 45, 66, 75, 90) is kept.', state: A([2, 24, 45, 66, 75, 90, 170, 802]) },
        { text: '**Cost:** 3 passes of $n + b = 8 + 10$ steps. For $n$ keys below 1000, always 3 passes, whatever $n$ is: linear.' },
      ],
      takeaway: 'After pass $t$ the list is sorted by the last $t$ digits; stability carries the earlier passes\' work through the later ones.',
    },
    {
      title: 'When bucket sort is fast, and when it is not', level: 'medium',
      problem: [{ t: 'p', text: 'Bucket sort with $n$ buckets and insertion sort inside them. Estimate the bucket-sorting work for $n = 10⁴$ uniform values, and for $n = 10⁴$ values of the form $u⁸$ ($u$ uniform). The measured times were 0.003 s and 0.126 s.' }],
      steps: [
        { text: '**Uniform:** each value goes to each bucket with probability $1/n$, so $E[nᵢ²] = 2 − 1/n$ and the total is $E[Σ nᵢ²] = 2n − 1 ≈ 20,000$ steps.' },
        { text: '**Skewed:** $u⁸ < 1/n$ means $u < n^(−1/8) = 10^(−0.5) ≈ 0.316$. So about 32% of all values, roughly 3,200, land in bucket 0 alone.' },
        { text: '**Cost of that bucket:** insertion sort on 3,200 random items: about $3,200² / 4 ≈ 2.5 × 10⁶$ shifts, 100 times more than all the uniform buckets together. Doubling $n$ doubles the size of bucket 0 and quadruples its cost (measured 0.44 s at $2 × 10⁴$).' },
        { text: '**Fixes:** use bucket boundaries that match the distribution (here, bucket $⌊n · x^(1/8)⌋$ would be uniform again), or sort buckets with an $O(m log m)$ sort to cap the damage at $O(n log n)$.' },
      ],
      takeaway: 'Bucket sort\'s linear time is an expectation over a **distribution of the input**, not a guarantee: it is only as good as the match between the buckets and the data.',
    },
    {
      title: 'Choosing a radix', level: 'hard',
      problem: [{ t: 'p', text: 'You must sort $n = 10⁸$ unsigned 32-bit integers. Compare LSD radix sort with bases $2⁸$ and $2¹⁶$, and a comparison sort, by the number of passes over the data and the work per pass.' }],
      steps: [
        { text: '**Comparison sort:** at least $log₂ n! ≈ n(log₂ n − 1.44) ≈ 2.5 × 10⁹$ comparisons, and merge sort or quick sort reads and writes the array about $log₂ n ≈ 27$ times.' },
        { text: '**Base $2⁸$:** $32 / 8 = 4$ passes. Each pass reads the $n$ keys twice (count, place) and writes them once: about $12n = 1.2 × 10⁹$ memory operations, with only 256 counters, which stay in the fastest cache.' },
        { text: '**Base $2¹⁶$:** 2 passes, half the memory traffic, but 65,536 counters per pass (256 KB as 32-bit ints). They no longer fit the smallest cache, and the "place" step writes to 65,536 different output positions in turn, which causes cache misses. In the Node.js measurement $2¹⁶$ was still slightly faster at $10⁷$ (120 ms against 132 ms), but on many machines base $2⁸$ to $2¹¹$ wins.' },
        { text: '**Choice:** a radix of 8 to 16 bits, tuned by measurement. Either beats the comparison sort (6 to 7 times in the measurement) because it touches the data a handful of times instead of 27.' },
      ],
      takeaway: 'The base trades passes against counters: $d = ⌈w / log₂ b⌉$ passes of cost $n + b$. Theory says "larger $b$ until $b ≈ n$"; caches say "keep the counters and write streams small".',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Radix sort with an unstable digit sort', blocks: [
      { t: 'p', text: 'Each pass must keep the order of keys with equal current digits, because that order encodes the earlier (less significant) digits. Sorting each digit with an unstable method, or placing items right to left after computing start positions, scrambles them. If you place right to left, you must use **end** positions and decrement, which is also stable.' },
    ] },
    { kind: 'mistake', title: 'Counting sort with negative keys or a forgotten maximum', blocks: [
      { t: 'p', text: 'In Python, `count[-1] += 1` silently counts the value $k − 1$. Offset keys by the minimum ($k = max − min + 1$) and check the range. A key equal to $k$ raises `IndexError`: `range(k)` excludes $k$.' },
    ] },
    { kind: 'mistake', title: 'Most significant digit first, with LSD logic', blocks: [
      { t: 'p', text: 'Running stable digit passes from the **most** significant digit down leaves the list sorted by the **least** significant digit only, since the last pass dominates. MSD radix sort works differently: it splits into buckets and recurses **inside** each bucket.' },
    ] },
    { kind: 'misconception', title: '"Radix sort is O(n), so it is always faster"', blocks: [
      { t: 'p', text: '$Θ(d(n + b))$ hides $d$, which grows with the key width: for 64-bit keys in base $2⁸$, 8 passes over the data. In CPython radix sort lost to `sorted` by 2.6 times (measured). Radix sort wins for very large arrays of fixed-width keys in compiled code; for most Python code, `sorted` is the right answer.' },
    ] },
    { kind: 'misconception', title: '"Bucket sort is linear time"', blocks: [
      { t: 'p', text: 'Only in expectation, and only when the input distribution matches the buckets. Unlike randomized quick sort, the randomness is in the **data**, so an adversary or merely skewed data (measured: 42 times slower at $n = 10⁴$) breaks it.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, all-equal keys, the value 1.0', blocks: [
      { t: 'p', text: 'Test `[]` (`max([])` raises, which is why listing 3 checks for it first), all-zero keys (zero radix passes, which is still correct), keys of very different lengths, and in bucket sort the boundary value: `int(n * 1.0)` is $n$, one past the last bucket.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not noticing the small range in the constraints', blocks: [
      { t: 'p', text: 'Constraints like "$0 ≤ nums[i] ≤ 100$", "lowercase letters only" or "heights from 1 to 100" are hints that counting beats sorting. State the bound in terms of both parameters: "$O(n + k)$ with $k = 101$, so $O(n)$". Conversely, do not reach for counting sort when values go up to $10⁹$ and $n$ is small.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'hash-counting', note: 'Counting sort is frequency counting with an array instead of a dictionary; frequency buckets ("top $k$ frequent") combine a hash-map count with an array of buckets indexed by frequency ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'sorting', note: 'Before sorting, read the constraints: small integer keys → counting sort; fixed-width integers at huge $n$ → radix sort; uniformly spread reals → bucket sort; anything else → the library sort.' },
    { pattern: 'top-k', note: 'When the "score" is a count bounded by $n$, frequency buckets give the top $k$ in $O(n)$, beating heaps ($O(n log k)$) and quickselect (expected $O(n)$, but more complex).' },
    { pattern: 'prefix-sum', note: 'The stable counting sort turns counts into starting positions with a running sum, the same transformation as [Prefix Sums](#prefix-sums).' },
  ],

  // K — problems
  problems: [
    {
      id: 'linear-time-sorts/height-checker', title: 'Height checker', level: 'beginner', patterns: ['sorting', 'hash-counting'],
      statement: [{ t: 'p', text: 'Students stand in a line with heights `heights`. The expected order is non-decreasing by height. Return the number of positions where the current height differs from the height in the expected order. Heights are between 1 and 100.' }],
      examples: [
        { input: 'heights = [1, 1, 4, 2, 1, 3]', output: '3', explanation: 'Expected `[1, 1, 1, 2, 3, 4]`; positions 2, 4 and 5 differ.' },
        { input: 'heights = [5, 1, 2, 3, 4]', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$1 ≤ heights[i] ≤ 100$'],
      hints: [
        'Sorting a copy and comparing position by position works in $O(n log n)$.',
        'The heights come from only 100 possible values. Can you produce the expected order without comparisons?',
        'Count each height, then walk through the line while also walking through the counts from the smallest height upwards.',
      ],
      bruteForce: {
        idea: 'Sort a copy and compare.',
        code: `def height_checker(heights):
    expected = sorted(heights)
    return sum(a != b for a, b in zip(heights, expected))`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Counting sort, generating the expected order on the fly.',
        code: `def height_checker(heights):
    count = [0] * 101
    for h in heights:
        count[h] += 1
    mismatches, h = 0, 0
    for x in heights:
        while count[h] == 0:           # next height in the expected order
            h += 1
        if x != h:
            mismatches += 1
        count[h] -= 1
    return mismatches`,
        time: '$O(n + k)$ with $k = 101$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The expected (sorted) order lists height 1 `count[1]` times, then height 2 `count[2]` times, and so on. The inner `while` advances `h` past heights whose copies are used up, so at position $i$ the variable `h` is exactly the $i$-th item of the sorted order, and `count[h] -= 1` consumes it. Comparing it with `heights[i]` counts the mismatches. `h` only increases, up to 100, so all the inner loops together take $O(k)$ steps: $O(n + k)$ in total.' },
      ],
      tests: [
        { input: 'height_checker([1, 1, 4, 2, 1, 3])', expected: '3' },
        { input: 'height_checker([5, 1, 2, 3, 4])', expected: '5' },
        { input: 'height_checker([1, 2, 3, 4, 5])', expected: '0' },
        { input: 'height_checker([7])', expected: '0' },
      ],
    },
    {
      id: 'linear-time-sorts/relative-sort', title: 'Relative sort array', level: 'easy', patterns: ['hash-counting', 'sorting'],
      statement: [{ t: 'p', text: 'Given `arr1` and `arr2`, where the items of `arr2` are distinct and all appear in `arr1`, sort `arr1` so that its items appear in the order given by `arr2`, followed by the items not in `arr2` in ascending order. Values are between 0 and 1000.' }],
      examples: [
        { input: 'arr1 = [2, 3, 1, 3, 2, 4, 6, 7, 9, 2, 19], arr2 = [2, 1, 4, 3, 9, 6]', output: '[2, 2, 2, 1, 4, 3, 3, 9, 6, 7, 19]' },
        { input: 'arr1 = [28, 6, 22, 8, 44, 17], arr2 = [22, 28, 8, 6]', output: '[22, 28, 8, 6, 17, 44]' },
      ],
      constraints: ['$1 ≤ len(arr1), len(arr2) ≤ 1000$', '$0 ≤ values ≤ 1000$'],
      hints: [
        'A custom key works: position in `arr2` for items in it, and something larger for the rest. That is $O(n log n)$.',
        'Values are at most 1000. Count every value of `arr1` first.',
        'Emit the values of `arr2` in order, each as often as counted, then the remaining values from 0 to 1000.',
      ],
      bruteForce: {
        idea: 'Sort with a key: `(0, position)` for items of `arr2`, `(1, value)` for the others.',
        code: `def relative_sort(arr1, arr2):
    pos = {v: i for i, v in enumerate(arr2)}
    return sorted(arr1, key=lambda x: (0, pos[x]) if x in pos else (1, x))`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Counting sort over the 1001 possible values, emitting `arr2`\'s values first.',
        code: `def relative_sort(arr1, arr2):
    count = [0] * 1001
    for x in arr1:
        count[x] += 1
    out = []
    for v in arr2:                     # the prescribed order first
        out.extend([v] * count[v])
        count[v] = 0
    for v in range(1001):              # then the rest, ascending
        out.extend([v] * count[v])
    return out`,
        time: '$O(n + m + k)$ with $k = 1001$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every value of `arr1` is counted once. The first loop writes each value of `arr2` in `arr2`\'s order, as many times as it occurs in `arr1`, and zeroes its count so it is not written again. The second loop writes the remaining values (those not in `arr2`) in ascending order, as in counting sort. Every item of `arr1` is therefore written exactly once, in the required order. The cost is one pass over each list plus one over the 1001 counters.' },
      ],
      tests: [
        { input: 'relative_sort([2, 3, 1, 3, 2, 4, 6, 7, 9, 2, 19], [2, 1, 4, 3, 9, 6])', expected: '[2, 2, 2, 1, 4, 3, 3, 9, 6, 7, 19]' },
        { input: 'relative_sort([28, 6, 22, 8, 44, 17], [22, 28, 8, 6])', expected: '[22, 28, 8, 6, 17, 44]' },
        { input: 'relative_sort([5, 0, 5], [5])', expected: '[5, 5, 0]' },
        { input: 'relative_sort([3, 1], [3, 1])', expected: '[3, 1]' },
      ],
    },
    {
      id: 'linear-time-sorts/top-k-frequent', title: 'Top k frequent elements in O(n)', level: 'medium', patterns: ['top-k', 'hash-counting'],
      statement: [{ t: 'p', text: 'Return the $k$ most frequent values of `nums`, in any order. The answer is guaranteed to be unique. Do better than $O(n log n)$.' }],
      examples: [
        { input: 'nums = [1, 1, 1, 2, 2, 3], k = 2', output: '[1, 2]' },
        { input: 'nums = [4], k = 1', output: '[4]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ k ≤$ number of distinct values', 'The answer is unique.'],
      hints: [
        'Count with a dictionary. Sorting the distinct values by count is $O(u log u)$; a size-$k$ heap is $O(u log k)$.',
        'What is the largest possible count? It is $n$. Counts are small integers.',
        'Put each value into the bucket of its count, then read buckets from $n$ down to 1 until $k$ values are collected.',
      ],
      bruteForce: {
        idea: 'Count, then sort the values by count.',
        code: `from collections import Counter

def top_k_frequent(nums, k):
    freq = Counter(nums)
    return sorted(freq, key=freq.get, reverse=True)[:k]`,
        time: '$O(n + u log u)$ for $u$ distinct values', space: '$O(u)$',
      },
      optimized: {
        idea: 'Bucket the values by frequency (an array of $n + 1$ buckets) and read from the highest frequency down.',
        code: `from collections import Counter

def top_k_frequent(nums, k):
    freq = Counter(nums)
    buckets = [[] for _ in range(len(nums) + 1)]
    for v, f in freq.items():
        buckets[f].append(v)           # 1 <= f <= n
    out = []
    for f in range(len(nums), 0, -1):
        for v in buckets[f]:
            out.append(v)
            if len(out) == k:
                return out
    return out`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Counting is $O(n)$ expected. Every frequency is an integer between 1 and $n$, so it can index an array of $n + 1$ buckets: a counting sort of the distinct values by frequency. Reading the buckets from frequency $n$ downwards visits values in non-increasing order of frequency, so the first $k$ collected are the $k$ most frequent (uniqueness guarantees no tie at the boundary). The bucket array has $n + 1$ entries and holds $u ≤ n$ values in total: $O(n)$ time and space.' },
      ],
      tests: [
        { input: 'sorted(top_k_frequent([1, 1, 1, 2, 2, 3], 2))', expected: '[1, 2]' },
        { input: 'top_k_frequent([4], 1)', expected: '[4]' },
        { input: 'sorted(top_k_frequent([5, 3, 5, 3, 5, 7, 3, 9], 2))', expected: '[3, 5]' },
        { input: 'sorted(top_k_frequent([-1, -1, 2], 1))', expected: '[-1]' },
      ],
    },
    {
      id: 'linear-time-sorts/h-index', title: 'H-index in linear time', level: 'medium', patterns: ['hash-counting', 'sorting'],
      statement: [{ t: 'p', text: 'A researcher\'s `citations[i]` is the citation count of paper $i$. The **h-index** is the largest $h$ such that at least $h$ papers have at least $h$ citations each. Return it in $O(n)$ time, although citations can be as large as $10⁹$.' }],
      examples: [
        { input: 'citations = [3, 0, 6, 1, 5]', output: '3', explanation: 'Three papers (3, 6, 5) have at least 3 citations; there are not four with at least 4.' },
        { input: 'citations = [1, 3, 1]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 5000$', '$0 ≤ citations[i] ≤ 10⁹$'],
      hints: [
        'Sort in descending order; then $h$ is the largest index where `c[h − 1] >= h`.',
        'The answer is at most $n$. Does it matter whether a paper has $n$ or $10⁹$ citations?',
        'Cap every count at $n$ and count how many papers have each capped value. Then scan $h$ from $n$ down, accumulating the papers with at least $h$ citations.',
      ],
      bruteForce: {
        idea: 'Sort descending and find the largest $h$ with `c[h - 1] >= h`.',
        code: `def h_index(citations):
    c = sorted(citations, reverse=True)
    h = 0
    while h < len(c) and c[h] >= h + 1:
        h += 1
    return h`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Counting with a cap: `count[min(c, n)]`, then a suffix sum from $n$ down.',
        code: `def h_index(citations):
    n = len(citations)
    count = [0] * (n + 1)
    for c in citations:
        count[min(c, n)] += 1          # citations above n behave like n
    papers = 0
    for h in range(n, -1, -1):
        papers += count[h]             # papers with at least h citations
        if papers >= h:
            return h`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The h-index is at most $n$ (there are only $n$ papers). For any $h ≤ n$, "paper has at least $h$ citations" is unchanged when its count is replaced by $min(c, n)$, so capping loses nothing and keeps the counter array at $n + 1$ entries. Scanning $h$ downwards, `papers` is the number of papers with capped count $≥ h$, a running suffix sum. The first (largest) $h$ with `papers >= h` is the h-index by definition; $h = 0$ always qualifies, so the loop returns. One pass to count, one over at most $n + 1$ counters: $O(n)$.' },
      ],
      tests: [
        { input: 'h_index([3, 0, 6, 1, 5])', expected: '3' },
        { input: 'h_index([1, 3, 1])', expected: '1' },
        { input: 'h_index([0, 0])', expected: '0' },
        { input: 'h_index([1000000000] * 4)', expected: '4' },
        { input: 'h_index([100])', expected: '1' },
      ],
    },
    {
      id: 'linear-time-sorts/sort-below-n-cubed', title: 'Sort n integers below n³ in O(n)', level: 'hard', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Given $n$ integers, each in the range $0 … n³ − 1$, return them sorted in $O(n)$ time. (Counting sort would need $n³$ counters; a comparison sort needs $Ω(n log n)$.)' }],
      examples: [
        { input: 'nums = [26, 0, 13, 9]', output: '[0, 9, 13, 26]', explanation: '$n = 4$, so values are below 64.' },
        { input: 'nums = [7, 1]', output: '[1, 7]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$0 ≤ nums[i] < n³$'],
      hints: [
        'Write each number in some base $b$. How many digits does a number below $n³$ have in base $n$?',
        'Three: $x = d₂ n² + d₁ n + d₀$ with each digit in $0 … n − 1$.',
        'Three passes of stable counting sort with $n$ counters each: $Θ(3(n + n))$.',
      ],
      bruteForce: {
        idea: 'Counting sort with one counter per possible value: correct, but $Θ(n + n³)$ time and space.',
        code: `def sort_cubed(nums):
    n = len(nums)
    count = [0] * max(n ** 3, 1)
    for x in nums:
        count[x] += 1
    out = []
    for v, c in enumerate(count):
        out.extend([v] * c)
    return out`,
        time: '$Θ(n³)$', space: '$Θ(n³)$',
      },
      optimized: {
        idea: 'LSD radix sort in base $n$: exactly three stable counting-sort passes.',
        code: `def sort_cubed(nums):
    n = len(nums)
    base = max(n, 2)                   # base 1 makes no sense; n <= 1 is trivial
    a = list(nums)
    place = 1
    for _ in range(3):                 # values < n^3 = base^3: three digits
        count = [0] * (base + 1)
        for x in a:
            count[(x // place) % base + 1] += 1
        for d in range(base):
            count[d + 1] += count[d]
        out = [0] * n
        for x in a:
            d = (x // place) % base
            out[count[d]] = x
            count[d] += 1
        a = out
        place *= base
    return a`,
        time: '$Θ(n)$', space: '$Θ(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'For $n ≥ 2$, every value $x < n³$ has a unique representation $x = d₂ n² + d₁ n + d₀$ with digits $0 ≤ dᵢ < n$, and `(x // place) % base` extracts $d₀$, $d₁$, $d₂$ for `place` $= 1, n, n²$. Each pass is a stable counting sort with $n$ counters, $Θ(n + n) = Θ(n)$. By the LSD correctness argument (induction on the digits, using stability), after the three passes the list is sorted by $(d₂, d₁, d₀)$, which is sorted by value. For $n ≤ 1$ the input has at most one item (and must be 0), and base 2 handles it. Generally, keys below $n^c$ take $c$ passes in base $n$: linear time for any constant $c$.' },
      ],
      tests: [
        { input: 'sort_cubed([26, 0, 13, 9])', expected: '[0, 9, 13, 26]' },
        { input: 'sort_cubed([7, 1])', expected: '[1, 7]' },
        { input: 'sort_cubed([])', expected: '[]' },
        { input: 'sort_cubed([0])', expected: '[0]' },
        { input: 'sort_cubed([124, 0, 64, 64, 3]) == [0, 3, 64, 64, 124]', expected: 'True' },
      ],
    },
    {
      id: 'linear-time-sorts/min-time-difference', title: 'Minimum time difference', level: 'interview', patterns: ['sorting', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given a list of clock times `"HH:MM"` (24-hour), return the minimum difference in minutes between any two of them. The clock wraps around: `"23:59"` and `"00:00"` are 1 minute apart. Then tell the interviewer what happens when the list has 20,000 entries.' }],
      examples: [
        { input: 'times = ["23:59", "00:00"]', output: '1' },
        { input: 'times = ["00:00", "23:59", "00:00"]', output: '0' },
        { input: 'times = ["01:10", "03:00", "22:40"]', output: '110', explanation: '`01:10` to `03:00` is 110 minutes; `22:40` to `01:10` across midnight is 150.' },
      ],
      constraints: ['$2 ≤ n ≤ 2 × 10⁴$', 'Times are valid `"HH:MM"` strings.'],
      hints: [
        'Convert every time to minutes since midnight. After sorting, the closest pair is adjacent in sorted order, or the last and the first across midnight.',
        'How many different minute values are there? Only 1,440. What does that tell you when $n > 1440$?',
        'Pigeonhole: more than 1,440 times means two are equal, and the answer is 0. Otherwise mark the minutes in a 1,440-slot array and scan it once.',
      ],
      bruteForce: {
        idea: 'Convert to minutes, sort, compare neighbours and the wrap-around pair.',
        code: `def min_difference(times):
    m = sorted(int(t[:2]) * 60 + int(t[3:]) for t in times)
    best = m[0] + 1440 - m[-1]          # across midnight
    for a, b in zip(m, m[1:]):
        best = min(best, b - a)
    return best`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'A 1,440-slot presence array (counting sort with $k = 1440$), with an early exit by the pigeonhole principle.',
        code: `def min_difference(times):
    if len(times) > 1440:
        return 0                       # pigeonhole: some minute repeats
    seen = [False] * 1440
    for t in times:
        m = int(t[:2]) * 60 + int(t[3:])
        if seen[m]:
            return 0                   # an exact duplicate
        seen[m] = True
    first = prev = None
    best = 1440
    for m in range(1440):              # minutes in increasing order
        if seen[m]:
            if prev is None:
                first = m
            else:
                best = min(best, m - prev)
            prev = m
    return min(best, first + 1440 - prev)`,
        time: '$O(n + 1440) = O(n)$, and $O(1)$ after the pigeonhole check', space: '$O(1440) = O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Closest pair is adjacent.** On a sorted list of minutes, the difference between non-adjacent items $mᵢ < mⱼ$ is at least the difference between $mᵢ$ and $mᵢ₊₁$, so the smallest difference is between neighbours; on the circular clock, the extra neighbour pair is the last and the first, with difference $first + 1440 − last$. **Linear time.** Scanning the presence array from 0 to 1,439 visits the distinct minutes in increasing order, which is a counting sort with $k = 1440$, so `prev` and `m` are exactly the neighbouring pairs. Duplicates give 0 immediately. **Pigeonhole.** With more than 1,440 times, two must share a minute, so the answer is 0 without reading the times at all. Interview talking point: the input size is effectively bounded by 1,440, so even the sort-based solution is $O(1440 log 1440)$ after that check; recognising the bounded key space is the insight.' },
      ],
      tests: [
        { input: 'min_difference(["23:59", "00:00"])', expected: '1' },
        { input: 'min_difference(["00:00", "23:59", "00:00"])', expected: '0' },
        { input: 'min_difference(["01:10", "03:00", "22:40"])', expected: '110' },
        { input: 'min_difference(["12:00", "00:00"])', expected: '720' },
        { input: 'min_difference(["%02d:%02d" % (i // 60, i % 60) for i in range(0, 1440, 7)])', expected: '5' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-bound', prompt: [{ t: 'p', text: 'Why does counting sort not contradict the $Ω(n log n)$ lower bound for sorting?' }], options: [
        { text: 'The bound covers only algorithms that access keys by comparing them; counting sort uses keys as array indices.', correct: true, why: 'An index lookup branches $k$ ways at once; the decision-tree model allows only two-way branches.' },
        { text: 'Counting sort is not correct for all inputs.', correct: false, why: 'It is correct for every input that satisfies its assumption (integer keys in `range(k)`).' },
        { text: 'The bound is about the average case only.', correct: false, why: 'It holds for the worst case and for the average case of comparison sorts.' },
        { text: 'Counting sort uses $Θ(n log n)$ time after all.', correct: false, why: 'It uses $Θ(n + k)$.' },
      ] },
      { type: 'complexity', id: 'kc-k-large', prompt: [{ t: 'p', text: 'Counting sort of $n = 100$ integers whose values range up to $10⁹$:' }], options: [
        { text: '$Θ(n + k)$ with $k ≈ 10⁹$: a billion counters, far worse than sorting', correct: true, why: 'Counting sort is linear only when $k = O(n)$.' },
        { text: '$Θ(n)$, since $n = 100$', correct: false, why: 'The $k$ term dominates.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Counting sort makes no comparisons; its cost is $n + k$.' },
        { text: '$Θ(log k)$', correct: false, why: 'Every counter is allocated and scanned.' },
      ] },
      { type: 'truefalse', id: 'kc-stable', prompt: [{ t: 'p', text: 'LSD radix sort still sorts correctly if each digit pass uses an unstable sort.' }], answer: false,
        why: '`[11, 12]`: an unstable tens pass may output `[12, 11]`. Stability carries the order established by the less significant digits.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-radix', prompt: [{ t: 'p', text: 'LSD radix sort of $n$ keys with $d$ digits in base $b$, using counting sort per digit, takes:' }], options: [
        { text: '$Θ(d(n + b))$', correct: true, why: '$d$ passes, each $Θ(n)$ for the items and $Θ(b)$ for the counters.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Radix sort makes no comparisons between keys.' },
        { text: '$Θ(n + b^d)$', correct: false, why: 'That is counting sort on the whole key ($k = b^d$).' },
        { text: '$Θ(dn log b)$', correct: false, why: 'Counting sort per digit costs $n + b$, not $n log b$.' },
      ] },
      { type: 'mcq', id: 'mcq-base', prompt: [{ t: 'p', text: 'You radix-sort 32-bit integers. Moving from base $2⁸$ to base $2¹⁶$:' }], options: [
        { text: 'halves the number of passes (4 → 2) but needs 65,536 counters per pass instead of 256.', correct: true, why: 'Fewer passes, more counters; which is faster depends on $n$ and the cache (measured: slightly faster at $10⁶$ to $10⁷$ items in Node.js).' },
        { text: 'makes the sort unstable.', correct: false, why: 'Stability comes from the counting sort, not the base.' },
        { text: 'changes the result for negative numbers only.', correct: false, why: 'Unsigned keys are sorted correctly in any base.' },
        { text: 'is always slower because of larger digits.', correct: false, why: 'Each digit is still extracted with one shift and mask.' },
      ] },
      { type: 'mcq', id: 'mcq-bucket-worst', prompt: [{ t: 'p', text: 'Bucket sort ($n$ buckets, insertion sort inside) on $n$ values that all fall into the same bucket runs in:' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'One insertion sort on all $n$ items.' },
        { text: '$Θ(n)$', correct: false, why: 'That is the expectation for uniform input, not a guarantee.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Only if buckets are sorted with an $O(m log m)$ sort.' },
        { text: 'It fails.', correct: false, why: 'It is still correct, just slow.' },
      ] },
      { type: 'short', id: 'sh-eni2', prompt: [{ t: 'p', text: 'Bucket sort puts $n = 100$ uniform values into 100 buckets. What is the expected sum of the squared bucket sizes, $E[Σ nᵢ²]$?' }], accept: ['199'],
        why: '$E[nᵢ²] = 2 − 1/n = 1.99$ per bucket, times 100 buckets: $2n − 1 = 199$.' },
      { type: 'trace', id: 'trace-prefix', prompt: [{ t: 'p', text: 'What does this print?' }], code: `keys = [2, 0, 2, 1, 0, 2]
start = [0] * 4
for v in keys:
    start[v + 1] += 1
for v in range(3):
    start[v + 1] += start[v]
print(start)`, answer: '[0, 2, 3, 6]',
        why: 'Counts shifted by one: `[0, 2, 1, 3]` (two 0s, one 1, three 2s). Running sums: `[0, 2, 3, 6]`. Key 0 starts at 0, key 1 at 2, key 2 at 3; 6 is the total.' },
      { type: 'mcq', id: 'mcq-msd', prompt: [{ t: 'p', text: 'Why does sorting strings of different lengths call for MSD rather than LSD radix sort?' }], options: [
        { text: 'LSD needs all keys to have the same number of digits, aligned from the right; MSD buckets by the first character and handles ended strings first.', correct: true, why: 'Padding short strings for LSD is possible but wastes passes on padding.' },
        { text: 'LSD radix sort is not stable.', correct: false, why: 'It is stable if each pass is.' },
        { text: 'MSD radix sort makes no recursive calls.', correct: false, why: 'It recurses into every bucket.' },
        { text: 'Strings cannot be used as array indices.', correct: false, why: 'Characters can: `ord(ch)`.' },
      ] },
      { type: 'mcq', id: 'mcq-python', prompt: [{ t: 'p', text: 'In CPython you need to sort $10⁶$ random 32-bit integers. Measured: radix sort 0.73 s, `sorted` 0.28 s. What explains it?' }], options: [
        { text: 'Radix sort\'s per-item work runs in the interpreter; `sorted` runs in C, which outweighs the $log n$ factor.', correct: true, why: 'In compiled code the same radix sort is 6 to 7 times faster than the built-in comparison sort.' },
        { text: 'Radix sort is $Θ(n log n)$ in Python.', correct: false, why: 'Its complexity is the same in every language: $Θ(d(n + b))$.' },
        { text: 'Python integers cannot be split into digits.', correct: false, why: 'Shifts, masks and `//`, `%` work on them.' },
        { text: '`sorted` uses radix sort internally.', correct: false, why: 'It uses Timsort/Powersort, a comparison sort.' },
      ] },
    ],
    conceptual: [
      { id: 'con-lsd', question: 'Prove that LSD radix sort is correct, and point out exactly where stability is used.',
        modelAnswer: [{ t: 'p', text: 'Induction on the number of passes $t$. Claim: after pass $t$, the keys are sorted by the number formed by their $t$ least significant digits. After pass 1 this holds because pass 1 sorts by digit 0. Suppose it holds after pass $t$, and pass $t + 1$ sorts stably by digit $t$. For any two keys $x$ and $y$: if their digit $t$ differs, the pass orders them by it, which is their order by the last $t + 1$ digits. If digit $t$ is equal, their order by the last $t + 1$ digits equals their order by the last $t$ digits, which by the hypothesis is their relative order before the pass; because the pass is **stable**, it keeps that order. This second case is the only place stability is needed. After $d$ passes the keys are sorted by all $d$ digits, which is numerical order. Counterexample without stability: `[11, 12]` can become `[12, 11]` in the tens pass.' }],
        rubric: ['Correct induction claim (sorted by the last $t$ digits).', 'Case split on the current digit.', 'Identifies the equal-digit case as the use of stability.', 'A counterexample for the unstable version.'] },
      { id: 'con-bucket', question: 'Prove that bucket sort with $n$ buckets and insertion sort runs in expected $Θ(n)$ on $n$ independent uniform values in $[0, 1)$, and explain what "expected" means here compared with randomized quick sort.',
        modelAnswer: [{ t: 'p', text: 'Distributing and concatenating are $Θ(n)$. Insertion sort on bucket $i$ costs $O(nᵢ²)$, so the expected cost is $Θ(n) + O(Σ E[nᵢ²])$. Each value falls into bucket $i$ with probability $1/n$ independently, so $nᵢ$ is binomial$(n, 1/n)$: mean 1, variance $1 − 1/n$, and $E[nᵢ²] = Var + mean² = 2 − 1/n$. Summing over $n$ buckets gives $2n − 1$, so the expected total is $Θ(n)$. The expectation is over the **input distribution**: if the data is not uniform (bunched values, an adversary), the bound fails, and with all values in one bucket the cost is $Θ(n²)$. Randomized quick sort\'s expectation is over the algorithm\'s **own** coin flips and holds for every input.' }],
        rubric: ['Reduces the cost to $Σ E[nᵢ²]$.', 'Binomial variance and $E[nᵢ²] = 2 − 1/n$.', 'Total $2n − 1$.', 'Contrasts input randomness with algorithmic randomness.'] },
      { id: 'con-choose', question: 'Given a sorting task, how do you decide between a comparison sort and counting, radix or bucket sort? Give examples where each wins.',
        modelAnswer: [{ t: 'p', text: 'Check the keys. **Small integer range** ($k = O(n)$, e.g. grades 0 to 100, letters, ages): counting sort in $Θ(n + k)$, and counting may even make sorting unnecessary (frequency buckets, H-index). **Fixed-width integers or fixed-length strings at very large $n$** (database columns, 64-bit IDs, GPU workloads): radix sort, $Θ(d(n + b))$ with a base of 8 to 16 bits, which in compiled code beats comparison sorts several times over. **Reals with a known, roughly uniform distribution:** bucket sort, expected linear, but only as good as the distribution assumption. **Anything else** (arbitrary objects, custom orders, small inputs, Python code in general): the library comparison sort, which is $O(n log n)$, stable, adaptive, and implemented in C. Measured in CPython, counting sort beat `sorted` (0.054 s against 0.133 s for $10⁶$ small integers) while radix sort lost (0.73 s against 0.28 s).' }],
        rubric: ['Decides by key type and range.', 'One correct example per algorithm.', 'Mentions the hidden parameters ($k$, $d$, distribution).', 'Notes the practical constant factors (Python versus compiled).'] },
    ],
    codingExercises: [
      { id: 'ex-negative', prompt: [{ t: 'p', text: 'Write `counting_sort_any(nums)`: counting sort for any list of integers, including negatives, in $O(n + k)$ where $k = max − min + 1$. Return a new sorted list (`[]` for empty input).' }],
        starterCode: `def counting_sort_any(nums):
    # your code here
    pass`,
        solution: `def counting_sort_any(nums):
    if not nums:
        return []
    lo, hi = min(nums), max(nums)
    count = [0] * (hi - lo + 1)
    for x in nums:
        count[x - lo] += 1             # shift so the minimum maps to 0
    out = []
    for i, c in enumerate(count):
        out.extend([i + lo] * c)
    return out`,
        tests: [
          { input: 'counting_sort_any([3, -1, 0, -1, 2])', expected: '[-1, -1, 0, 2, 3]' },
          { input: 'counting_sort_any([])', expected: '[]' },
          { input: 'counting_sort_any([-5])', expected: '[-5]' },
          { input: 'counting_sort_any([4, 4, 4])', expected: '[4, 4, 4]' },
        ] },
      { id: 'ex-lsd-strings', prompt: [{ t: 'p', text: 'Write `lsd_strings(words, w)`: sort strings that all have length exactly `w`, using one stable counting-sort pass per character position, from the last position to the first (256 counters, keyed by `ord`). Return a new list.' }],
        starterCode: `def lsd_strings(words, w):
    # your code here
    pass`,
        solution: `def lsd_strings(words, w):
    a = list(words)
    for pos in range(w - 1, -1, -1):   # least significant character first
        start = [0] * 257
        for s in a:
            start[ord(s[pos]) + 1] += 1
        for c in range(256):
            start[c + 1] += start[c]
        out = [None] * len(a)
        for s in a:
            c = ord(s[pos])
            out[start[c]] = s
            start[c] += 1
        a = out
    return a`,
        tests: [
          { input: "lsd_strings(['dab', 'cab', 'fad', 'bad', 'dad', 'ebb', 'ace'], 3)", expected: "['ace', 'bad', 'cab', 'dab', 'dad', 'ebb', 'fad']" },
          { input: 'lsd_strings([], 2)', expected: '[]' },
          { input: "lsd_strings(['ba', 'ab', 'aa'], 2)", expected: "['aa', 'ab', 'ba']" },
        ] },
      { id: 'ex-sort-letters', prompt: [{ t: 'p', text: 'Write `sort_letters(s)`: return the lowercase string `s` with its letters in alphabetical order, in $O(n + 26)$ with a count array (no `sorted`).' }],
        starterCode: `def sort_letters(s):
    # your code here
    pass`,
        solution: `def sort_letters(s):
    count = [0] * 26
    for ch in s:
        count[ord(ch) - ord('a')] += 1
    return ''.join(chr(ord('a') + i) * c for i, c in enumerate(count))`,
        tests: [
          { input: "sort_letters('banana')", expected: "'aaabnn'" },
          { input: "sort_letters('')", expected: "''" },
          { input: "sort_letters('zyx')", expected: "'xyz'" },
        ] },
    ],
    masteryChallenge: {
      id: 'linear-time-sorts/maximum-gap', title: 'Maximum gap', level: 'interview', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Given an unsorted list of non-negative integers, return the largest difference between two **successive** values in its sorted order (0 if there are fewer than two values). Your solution must run in $O(n)$ time and $O(n)$ space, even though values can be up to $10⁹$.' }],
      examples: [
        { input: 'nums = [3, 6, 9, 1]', output: '3', explanation: 'Sorted `[1, 3, 6, 9]`: gaps 2, 3, 3.' },
        { input: 'nums = [10]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ nums[i] ≤ 10⁹$'],
      hints: [
        'Sorting is $O(n log n)$; counting sort needs $10⁹$ counters; radix sort works in $O(n)$ with a few passes. Is there something simpler that does not sort?',
        'With $n$ values between `lo` and `hi`, the $n − 1$ gaps add up to $hi − lo$. What does that say about the largest gap?',
        'The largest gap is at least $(hi − lo)/(n − 1)$. Use buckets of width at most that: then two values in the same bucket can never form the largest gap.',
        'Keep only the minimum and maximum of each bucket. The answer is the largest difference between a bucket\'s minimum and the previous non-empty bucket\'s maximum.',
      ],
      bruteForce: {
        idea: 'Sort and scan neighbouring pairs.',
        code: `def maximum_gap(nums):
    s = sorted(nums)
    return max((b - a for a, b in zip(s, s[1:])), default=0)`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Pigeonhole buckets of width $max(1, ⌊(hi − lo)/(n − 1)⌋)$; only bucket minima and maxima matter.',
        code: `def maximum_gap(nums):
    n = len(nums)
    if n < 2:
        return 0
    lo, hi = min(nums), max(nums)
    if lo == hi:
        return 0
    width = max(1, (hi - lo) // (n - 1))   # <= the smallest possible max gap
    count = (hi - lo) // width + 1
    mins = [None] * count
    maxs = [None] * count
    for x in nums:
        b = (x - lo) // width
        mins[b] = x if mins[b] is None else min(mins[b], x)
        maxs[b] = x if maxs[b] is None else max(maxs[b], x)
    best, prev = 0, lo
    for b in range(count):
        if mins[b] is None:
            continue                   # empty bucket: the gap spans it
        best = max(best, mins[b] - prev)
        prev = maxs[b]
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The largest gap is at least the width.** In sorted order the $n − 1$ successive gaps sum to $hi − lo$, so the largest is at least the average $(hi − lo)/(n − 1)$, hence at least $⌊(hi − lo)/(n − 1)⌋$, and at least 1 because the values are integers with $hi > lo$. So the largest gap is $≥$ `width`.' },
        { t: 'p', text: '**It never lies inside a bucket.** Bucket $b$ holds values in $[lo + b · width, lo + (b + 1) · width − 1]$, so two values in one bucket differ by at most $width − 1$, less than the largest gap. Therefore the two values forming the largest gap are in different buckets, with only empty buckets between them: the smaller one is the **maximum** of its bucket and the larger one the **minimum** of the next non-empty bucket. The final loop examines exactly these pairs (and the first non-empty bucket starts at `lo`, giving a harmless 0). **Cost:** `count` $≤ (hi − lo)/width + 1 ≤ 2(n − 1) + 1$ buckets when $width ≥ 1$ comes from the division, and $≤ n$ buckets when the width is forced to 1 (then $hi − lo < n − 1$). Either way $O(n)$ time and space, with no sorting.' },
      ],
      tests: [
        { input: 'maximum_gap([3, 6, 9, 1])', expected: '3' },
        { input: 'maximum_gap([10])', expected: '0' },
        { input: 'maximum_gap([1, 1, 1])', expected: '0' },
        { input: 'maximum_gap([1, 1000000000])', expected: '999999999' },
        { input: 'maximum_gap([1, 3, 100, 2, 4])', expected: '96' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**The lower bound is about comparisons.** Using a key as an array index branches $k$ ways in one step, so counting, radix and bucket sort can be linear, at the price of an assumption about the keys.',
      '**Counting sort:** keys in `range(k)`: count, then write each value `count[v]` times. $Θ(n + k)$ time and space; linear only if $k = O(n)$. Offset negative keys by the minimum.',
      '**Stable counting sort:** prefix sums turn counts into block starts (`start[v]` = number of smaller keys); place items left to right. Needed for records and for radix sort.',
      '**LSD radix sort:** stable counting sort on each digit, least significant first. Correct by induction on digits (stability handles equal digits). $Θ(d(n + b))$; base $b ≈ n$ sorts keys below $n^c$ in $c$ linear passes.',
      '**MSD radix sort** [Advanced]: bucket by the first character, recurse per bucket, ended strings first; reads only distinguishing prefixes; a trie built on the fly.',
      '**Bucket sort:** $n$ uniform values in $[0, 1)$ into $n$ buckets, insertion-sort each: expected $Θ(n)$ since $E[nᵢ²] = 2 − 1/n$. Worst case $Θ(n²)$; the expectation is over the input, not the algorithm.',
      '**Often no sort is needed:** frequency buckets (top $k$ frequent in $O(n)$), capped counting (H-index), pigeonhole buckets (maximum gap).',
      '**In practice:** counting sort beat `sorted` in CPython (0.054 s vs 0.133 s, $10⁶$ keys below 1000); radix sort lost (0.73 s vs 0.28 s) but won 6.7× in compiled code at $10⁷$.',
    ],
    complexity: [
      { operation: 'counting sort', worst: '$Θ(n + k)$', space: '$Θ(n + k)$', why: 'Count, scan counters, write.' },
      { operation: 'LSD radix sort', worst: '$Θ(d(n + b))$', space: '$Θ(n + b)$', why: '$d$ stable counting passes.' },
      { operation: 'bucket sort (uniform)', average: 'expected $Θ(n)$', worst: '$Θ(n²)$', space: '$Θ(n)$', why: '$E[Σ nᵢ²] = 2n − 1$.' },
      { operation: 'frequency buckets / pigeonhole', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Indices bounded by $n$.' },
    ],
    templates: [
      { id: 'tpl-stable-counting', title: 'Stable counting sort by key', code: `def counting_sort_by_key(items, key, k):
    start = [0] * (k + 1)
    for it in items:
        start[key(it) + 1] += 1
    for v in range(k):
        start[v + 1] += start[v]
    out = [None] * len(items)
    for it in items:
        v = key(it)
        out[start[v]] = it
        start[v] += 1
    return out` },
      { id: 'tpl-radix', title: 'LSD radix sort (non-negative integers)', code: `def radix_sort(nums, base=256):
    a = list(nums)
    if not a:
        return a
    largest, place = max(a), 1
    while place <= largest:
        a = counting_sort_by_key(a, lambda x: (x // place) % base, base)
        place *= base
    return a` },
      { id: 'tpl-freq-buckets', title: 'Frequency buckets', code: `from collections import Counter

def by_frequency_desc(nums):
    freq = Counter(nums)
    buckets = [[] for _ in range(len(nums) + 1)]
    for v, f in freq.items():
        buckets[f].append(v)
    return [v for f in range(len(nums), 0, -1) for v in buckets[f]]` },
    ],
  },

  flashcards: [
    { id: 'fc-bound', front: 'Why can counting sort beat Ω(n log n)?', back: 'The bound covers comparison sorts; counting sort indexes an array by the key ($k$-way branch per step).' },
    { id: 'fc-counting', front: 'Counting sort time and space?', back: '$Θ(n + k)$ for keys in `range(k)`; linear only when $k = O(n)$.' },
    { id: 'fc-prefix', front: 'What does `start[v]` hold in stable counting sort?', back: 'The number of keys smaller than $v$: where the block of key $v$ begins.' },
    { id: 'fc-stable-why', front: 'Why place items left to right in stable counting sort?', back: 'Equal keys fill their block in input order: stable. Right to left needs end positions and decrements.' },
    { id: 'fc-radix', front: 'LSD radix sort cost?', back: '$Θ(d(n + b))$: $d$ digits in base $b$, one stable counting pass per digit.' },
    { id: 'fc-radix-order', front: 'LSD radix: which digit first, and why must passes be stable?', back: 'Least significant first; stability keeps the order from earlier digits when current digits tie.' },
    { id: 'fc-polynomial', front: 'Sort n integers below n³ in O(n)?', back: 'Radix sort in base $n$: 3 passes of $Θ(n)$.' },
    { id: 'fc-msd', front: 'MSD radix sort?', back: 'Bucket by first character (ended strings first), recurse per bucket; for variable-length strings.' },
    { id: 'fc-bucket', front: 'Bucket sort expected time and why?', back: 'Expected $Θ(n)$ on uniform input: $E[nᵢ²] = 2 − 1/n$, sum $2n − 1$. Worst case $Θ(n²)$.' },
    { id: 'fc-top-k-freq', front: 'Top k frequent in O(n)?', back: 'Count, bucket values by frequency (1..n), read buckets from high to low.' },
    { id: 'fc-h-index', front: 'H-index in O(n)?', back: 'Cap citations at $n$, count, suffix-sum from $h = n$ down; first $h$ with at least $h$ papers.' },
    { id: 'fc-max-gap', front: 'Maximum gap in O(n)?', back: 'Buckets of width ≤ $(hi − lo)/(n − 1)$; the max gap is between one bucket\'s max and the next non-empty bucket\'s min.' },
  ],
};
