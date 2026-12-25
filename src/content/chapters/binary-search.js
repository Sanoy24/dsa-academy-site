// Chapter 28 · Linear and Binary Search. Data only (schema v1): no functions in the exported data, no markup.
// Chapter 5 (correctness-and-invariants) already proved the classic inclusive search and the
// half-open lower bound; this chapter builds the general boundary template on top of them.

const A = (values, pointers = {}, highlight = []) => ({ kind: 'array', values, pointers, highlight });
const DUP = [1, 2, 2, 2, 3, 5];          // the running example for bounds
const ROT = [4, 5, 6, 7, 0, 1, 2];       // the running example for rotation

export default {
  schemaVersion: 1,
  id: 'binary-search',

  // A — objectives
  objectives: [
    'Analyse linear search (best, average and worst case) and decide when sorting first and then binary searching pays for itself.',
    'Phrase every binary search as "find the first index where a monotone predicate becomes true", and prove the half-open template correct from its invariant.',
    'Derive lower bound, upper bound, first and last occurrence, counts, floor and ceiling from that one template, and match them to `bisect_left` and `bisect_right`.',
    'Binary search where the array is not fully sorted: rotated arrays (search and minimum) and peak finding, each with its own invariant; explain why duplicates can force $Θ(n)$.',
    'Search an unbounded or implicit range: exponential search in $O(log p)$, integer square roots and real-valued bisection with a fixed number of iterations.',
    'Prove that any comparison-based search of a sorted array needs $⌈log₂(n + 1)⌉$ comparisons in the worst case, and avoid the midpoint-overflow bug in languages with fixed-width integers.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'arrays': 'You need $O(1)$ indexing, the fact that searching an unsorted array by value is $O(n)$, and that keeping an array sorted makes each insertion $O(n)$.',
    'correctness-and-invariants': 'You need loop invariants and variants, and the two binary searches proved there: the inclusive `while lo <= hi` search and the half-open lower bound `while lo < hi`. This chapter reuses those proofs instead of repeating them.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are looking for a name in a printed phone book of a million entries. Nobody reads it from the first page. You open it near the middle, see "Mendez", know your "Okafor" comes later, and never look at the first half again. A few more splits and you are on the right page. Twenty splits are enough for a million names, because each split halves what is left and $2²⁰ > 10⁶$.' },
    { t: 'p', text: 'That only works because the book is **sorted**. A shuffled book leaves no choice but to read entry after entry: **linear search**. This chapter is about both: when the simple scan is the right tool, and how to make binary search correct every time, including the many problems where what you search for is not a value in an array but the point where a yes/no question changes its answer.' },
    { t: 'p', text: 'Try it first. The cards below are face down and sorted from smallest to largest. Find the one holding the target; every card you turn over costs one look.' },
    { t: 'viz', id: 'find-game', state: { n: 15 }, wide: true, caption: 'If you turned over a card near the middle, you saw one card but learned about many: everything on one side of it is too small, or too big. Always halving what is left finds any of 15 cards in at most 4 looks.' },
    { t: 'predict', prompt: 'A sorted array holds 1,000,000 numbers. In the worst case, how many elements does binary search look at before it either finds the target or knows it is absent?', accept: ['20'], numeric: true, placeholder: 'a number', explain: '**20.** Each comparison at least halves the candidates: after $k$ comparisons at most $⌊10⁶ / 2ᵏ⌋$ remain, which reaches 0 at $k = 20$ since $2²⁰ = 1,048,576 > 10⁶$. Linear search may need all 1,000,000.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'linear', title: 'Linear search, and when sorting pays', label: 'essential',
      blocks: [
        { t: 'p', text: '**Linear search** looks at the elements one by one until it finds the target or runs out. It needs nothing from the data: no order, no hashing, only `==`. That makes it the baseline every other search improves on, and the right answer surprisingly often.' },
        { t: 'list', items: [
          '**Best case** 1 comparison (the target is first). **Worst case** $n$ (last, or absent).',
          '**Average case** for a target that is present, at each position with equal probability: $(1 + 2 + … + n)/n = (n + 1)/2$. If it is absent, always $n$. So linear search is $Θ(n)$ in the average and worst cases.',
          'In Python, `x in a`, `a.index(x)` and `a.count(x)` are linear searches written in C.',
        ] },
        { t: 'p', text: '**Sorting first** costs $O(n log n)$ once; afterwards each lookup is $O(log n)$. For $q$ lookups, that beats $q$ linear scans when $n log n + q log n < q · n$, roughly when $q$ exceeds $log n$. **Measured** (CPython 3.13, $n = 10⁵$ random integers): sorting took 54 ms, a linear search for a present element 2.2 ms on average, a `bisect` lookup 0.6 µs. So sorting paid for itself after about **25 lookups**. For a single lookup, sorting is a loss: scan.' },
        { t: 'table', head: ['$n$', '`x in a` (C, linear)', '`bisect` (C, binary)', 'binary search in pure Python'], rows: [
          ['8', '0.17 µs', '0.22 µs', '1.1 µs'],
          ['64', '0.88 µs', '0.37 µs', '1.5 µs'],
          ['1,000', '12 µs', '0.58 µs', '3.1 µs'],
          ['1,000,000', '42,000 µs', '3.3 µs', '9.1 µs'],
        ], caption: 'Measured time per successful lookup in a sorted list of random integers. Theory says $log n$ beats $n$; practice says constants decide below a few dozen elements.' },
        { t: 'p', text: 'The table separates theory from practice. For 8 elements the C scan beats C binary search. A binary search written in Python loses to the C scan until somewhere between 64 and 1,000 elements, because each Python-level step costs far more than a C-level comparison. Above that, the logarithm wins by orders of magnitude, and no constant factor can rescue the scan.' },
        { t: 'callout', tone: 'note', title: 'Other ways to avoid scanning', blocks: [
          { t: 'p', text: 'If you only need membership, a `set` answers in $O(1)$ on average without sorting ([Hash Maps and Hash Sets](#hash-tables)). Binary search is the choice when you need **order**: the first element at least $x$, how many are below $x$, the nearest value, a range. A hash table cannot answer those.' },
        ] },
      ],
    },
    {
      id: 'boundary', title: 'One template: the first index where a predicate is true', label: 'essential',
      blocks: [
        { t: 'p', text: 'The classic binary search from [Chapter 5](#correctness-and-invariants) answers "is $x$ in the array, and where?". With duplicates it returns **some** occurrence, not a specific one. Most real questions are more precise: the first occurrence, the number of occurrences, where to insert $x$ to keep the array sorted, the largest value not above $x$. One reformulation answers all of them.' },
        { t: 'p', text: 'A **predicate** `pred(i)` (a function returning `True` or `False`) is **monotone** on a range of indices if it is `False` for a (possibly empty) prefix and `True` for the rest: `F F F … F T T … T`. Binary search finds the **boundary**: the first index where it is `True`.' },
        { t: 'figure', diagram: A(['F', 'F', 'F', 'T', 'T', 'T', 'T'], { lo: 0, hi: 7 }, [3]), caption: '`pred(i) = a[i] >= 4` on `a = [1, 2, 3, 4, 4, 6, 9]`. The answer is the first `T`, index 3. `hi = 7 = len(a)` is a valid answer meaning "no `T` at all".' },
        { t: 'code', lang: 'python', call: 'first_true(0, 10, lambda i: i * i >= 20)', code: `def first_true(lo, hi, pred):
    """Smallest i in [lo, hi) with pred(i), or hi if there is none."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid          # mid may be the answer; keep it
        else:
            lo = mid + 1      # mid and everything left of it are False
    return lo`, caption: 'The half-open boundary template. Every binary search in this chapter is an instance of it.' },
        { t: 'callout', tone: 'proof', title: 'Why first_true is correct', blocks: [
          { t: 'p', text: 'Let $L$ and $H$ be the initial `lo` and `hi`. **Invariant:** `pred` is `False` on every index in $[L, lo)$ and `True` on every index in $[hi, H)$. Initially both ranges are empty. **Maintenance:** $lo ≤ mid < hi$. If `pred(mid)` is `True`, then by monotonicity it is `True` on $[mid, H)$, so `hi = mid` keeps the invariant. If it is `False`, it is `False` on $[L, mid]$, so `lo = mid + 1` keeps it. **Variant:** $k = hi − lo$ strictly decreases, because $mid < hi$ and $mid + 1 > lo$. More precisely, `hi = mid` leaves $⌊k/2⌋$ candidates and `lo = mid + 1` leaves $⌈k/2⌉ − 1 ≤ ⌊k/2⌋$, so the loop runs at most $⌊log₂ k⌋ + 1 = ⌈log₂(k + 1)⌉$ times. **Exit:** $lo = hi$; everything before it is `False`, everything from it on is `True`, so `lo` is the first `True`, or $H$ if there is none. ∎' },
        ] },
        { t: 'p', text: 'Three details carry the proof. The range is **half-open**, so the "not found" answer $H$ is representable. `hi = mid` (not `mid - 1`) because `mid` might be the answer. And `mid` is computed with floor division, so $mid < hi$ whenever $lo < hi$: that is what makes `hi = mid` shrink the range. Swap any of them for its "inclusive" twin and you get the bugs catalogued in Chapter 5.' },
        { t: 'h', text: 'Everything else is a choice of predicate' },
        { t: 'table', head: ['Question', 'Predicate', 'Answer from `i = first_true(0, n, pred)`'], rows: [
          ['**lower bound**: first index with `a[i] >= x`', '`a[i] >= x`', '`i` (= number of elements $< x$)'],
          ['**upper bound**: first index with `a[i] > x`', '`a[i] > x`', '`i` (= number of elements $≤ x$)'],
          ['first occurrence of `x`', '`a[i] >= x`', '`i` if `i < n and a[i] == x`, else −1'],
          ['last occurrence of `x`', '`a[i] > x`', '`i − 1` if `i > 0 and a[i − 1] == x`, else −1'],
          ['count of `x`', 'both of the above', 'upper bound − lower bound'],
          ['**floor**: largest element $≤ x$', '`a[i] > x`', '`a[i − 1]` if `i > 0`, else none'],
          ['**ceiling**: smallest element $≥ x$', '`a[i] >= x`', '`a[i]` if `i < n`, else none'],
          ['elements in $[x, y]$', 'both', 'upper bound of $y$ − lower bound of $x$'],
        ], caption: 'On a sorted array every one of these predicates is monotone, so one loop answers all of them in $O(log n)$.' },
        { t: 'figure', diagram: A(DUP, { lb: 1, ub: 4 }, [1, 2, 3]), caption: 'In `[1, 2, 2, 2, 3, 5]`, the lower bound of 2 is index 1 and the upper bound is index 4: the 2s occupy `a[1:4]`, three of them.' },
      ],
    },
    {
      id: 'bisect', title: 'bisect: the template, already written', label: 'essential',
      blocks: [
        { t: 'p', text: 'Python\'s `bisect` module is the boundary template in C. `bisect_left(a, x)` is the lower bound, `bisect_right(a, x)` (also called `bisect`) the upper bound. Both accept `lo` and `hi` to search a slice without copying it, and since Python 3.10 a `key` function: `bisect_left(people, 30, key=lambda p: p.age)` searches a list sorted **by age** for the first person aged at least 30. The key is applied to the list elements, not to `x`.' },
        { t: 'list', items: [
          '`insort(a, x)` finds the position in $O(log n)$ but then inserts, shifting elements: $O(n)$. Many insertions into a sorted list are quadratic; use a heap or a balanced tree when that matters.',
          'The list must be sorted by the same order (and the same key) the search uses. `bisect` does not check; on unsorted input it returns a position that means nothing.',
          'In an interview, say "`bisect_left` gives the lower bound" and use it, unless you are asked to write the search. Then write `first_true`.',
        ] },
      ],
    },
    {
      id: 'not-sorted', title: 'Beyond sorted arrays: rotation and peaks', label: 'essential',
      blocks: [
        { t: 'p', text: 'Binary search does not need a sorted array. It needs a way to look at one middle element and **discard a half that cannot contain the answer**. Two classic shapes allow it.' },
        { t: 'p', text: '**A rotated sorted array** is a sorted array cut at some point and with the two pieces swapped: `[4, 5, 6, 7, 0, 1, 2]`. With distinct values, the minimum is the only element smaller than its predecessor. Compare the middle with the **last** element of the current range: if `a[mid] > a[hi]`, the drop lies strictly to the right of `mid`, so the minimum is in `a[mid+1..hi]`; otherwise `a[mid..hi]` is increasing, so the minimum is in `a[lo..mid]`.' },
        { t: 'figure', diagram: A(ROT, { lo: 0, mid: 3, hi: 6 }, [3]), caption: '`a[3] = 7 > a[6] = 2`: the drop is to the right of `mid`, so the minimum is in `a[4..6]`. (Comparing with `a[lo]` instead does not work: in an unrotated array, `a[mid] > a[lo]` too, and the minimum is on the left.)' },
        { t: 'p', text: 'To **search** a rotated array for $x$, note that at least one of the halves `a[lo..mid]` and `a[mid..hi]` is sorted (the drop is in at most one of them). Check whether $x$ lies within the value range of the sorted half; if so search there, otherwise search the other half (practice problem 3).' },
        { t: 'callout', tone: 'counterexample', title: 'Duplicates break the logarithm', blocks: [
          { t: 'p', text: 'With duplicates, `a[mid] == a[hi]` says nothing about which side the drop is on: `[1, 1, 1, 0, 1]` and `[1, 0, 1, 1, 1]` look identical at `lo`, `mid` and `hi`. In fact **no** algorithm can do better than $Θ(n)$ in the worst case: in an array of all 1s except a single 0, every rotation is a valid input, and any position not inspected could be the 0. The best you can do is shrink by one (`hi -= 1`) when `a[mid] == a[hi]`, which is safe because `a[mid]` is a copy of `a[hi]` (practice problem 4).' },
        ] },
        { t: 'p', text: '**Peak finding.** A **peak** is an element larger than its neighbours, where positions outside the array count as $−∞$. If adjacent elements are distinct, a peak always exists, and binary search finds one in $O(log n)$ even though the array is **not sorted**. At `mid`, if `a[mid] < a[mid + 1]`, walking right from `mid` must eventually go down or hit the end, both of which create a peak, so a peak lies in `a[mid+1..hi]`; otherwise `a[mid] > a[mid + 1]`, and the same argument walking left puts a peak in `a[lo..mid]`.' },
        { t: 'callout', tone: 'proof', title: 'Why peak finding is correct', blocks: [
          { t: 'p', text: '**Invariant:** `a[lo..hi]` is non-empty, and `a[lo]` is larger than its left neighbour (or `lo = 0`), and `a[hi]` is larger than its right neighbour (or `hi = n − 1`). Initially true with the $−∞$ convention. If `a[mid] < a[mid + 1]`, set `lo = mid + 1`: the new `a[lo]` is larger than its left neighbour `a[mid]`. Otherwise `a[mid] > a[mid + 1]`, set `hi = mid`: the new `a[hi]` is larger than its right neighbour. When `lo = hi`, that single element is larger than both neighbours: a peak. The range at least halves each time, so $O(log n)$. Note the invariant is not "the array is sorted"; it is a guarantee about the **ends** of the range. ∎' },
        ] },
      ],
    },
    {
      id: 'implicit', title: 'Searching ranges, not arrays: exponential and real-valued search', label: 'essential',
      blocks: [
        { t: 'p', text: 'The predicate in `first_true` takes an **index**, but the index need not point into an array. "The smallest $r$ with $r² > n$" is `first_true(0, n + 1, lambda r: r * r > n)`, and $r − 1$ is the integer square root. Any question of the form "the smallest value for which a monotone yes/no test says yes" is a binary search over the range of values. That idea, applied to answers such as "minimum capacity" or "smallest maximum", fills a whole chapter later ([Binary Search on the Answer](#binary-search-on-answer)).' },
        { t: 'p', text: '**Exponential (galloping) search.** When the range has no known end (a huge or unbounded sorted sequence, a stream read by index) or the answer is likely near the start, probe positions 1, 2, 4, 8, … until `a[bound] >= x` (or the end), then binary search between `bound // 2` and `bound`. If the answer is at position $p$, the doubling takes about $log₂ p$ probes and the final search another $log₂ p$: $O(log p)$, which is better than $O(log n)$ when $p ≪ n$. Timsort uses this "galloping" when merging runs ([Sorting Fundamentals](#sorting-fundamentals)).' },
        { t: 'p', text: '**Real-valued bisection.** To solve $f(x) = c$ for an increasing $f$ on $[lo, hi]$, repeat `mid = (lo + hi) / 2` and keep the half where the crossing is. Each step halves the interval, so 100 steps shrink any double-precision range below the spacing between adjacent floats. Use a **fixed number of iterations**, not `while hi - lo > eps`: when `eps` is smaller than the float spacing at that magnitude, `mid` can equal `lo` or `hi` and the loop never ends.' },
      ],
    },
    {
      id: 'lower-bound', title: 'Why log n is optimal', label: 'essential',
      blocks: [
        { t: 'p', text: 'Can any algorithm search a sorted array faster than binary search, using only comparisons between $x$ and array elements? No, and the argument is the same one that later proves sorting needs $Ω(n log n)$ comparisons ([Sorting Fundamentals](#sorting-fundamentals)).' },
        { t: 'callout', tone: 'proof', title: 'Any comparison search needs ⌈log₂(n + 1)⌉ comparisons in the worst case', blocks: [
          { t: 'p', text: 'Consider the lower-bound problem: report how many elements are smaller than $x$. There are $n + 1$ possible answers ($0, 1, …, n$), and each is the correct answer for some input. An algorithm that only learns about the input through yes/no comparisons is a **decision tree**: each comparison branches two ways, and each leaf announces an answer. Different answers need different leaves, so the tree has at least $n + 1$ leaves. A binary tree of height $k$ has at most $2ᵏ$ leaves, so $2ᵏ ≥ n + 1$, that is $k ≥ ⌈log₂(n + 1)⌉$. Some input follows the longest path, so some input forces that many comparisons. Binary search achieves the bound. ∎' },
        ] },
        { t: 'p', text: 'The proof is about **comparison-based** algorithms. Hashing escapes it for membership (it computes an address instead of comparing), and so does interpolation search on uniformly spread keys, which uses the values themselves to guess a position.' },
      ],
    },
    {
      id: 'overflow', title: 'The midpoint bug in other languages', label: 'essential',
      blocks: [
        { t: 'p', text: 'Python integers never overflow, so `(lo + hi) // 2` is always right. In languages with fixed-width integers it is a famous bug: Java\'s `Arrays.binarySearch` computed `(low + high) / 2` for nine years until, in 2006, arrays with more than $2³⁰$ elements made the sum exceed $2³¹ − 1$ and turn negative. The fix is `lo + (hi − lo) / 2`, which never exceeds `hi`.' },
        { t: 'p', text: 'JavaScript and TypeScript look safe, because numbers are doubles and exact up to $2⁵³$. But the common shortcut `(lo + hi) >> 1` converts the sum to a **32-bit** integer first. Searching over **values** up to $3 × 10⁹$ (not indices) breaks it.' },
        { t: 'code', lang: 'typescript', code: `// First x in [0, 3e9) with x * x >= target.
function firstSquareAtLeast(target: number): number {
  let lo = 0, hi = 3_000_000_000;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;          // BUG: >> truncates to 32 bits
    if (mid * mid >= target) hi = mid; else lo = mid + 1;
  }
  return lo;
}
// firstSquareAtLeast(100) returns 0 (should be 10): (0 + 3e9) >> 1 is negative.
// firstSquareAtLeast(4e18) never terminates.
// Fix: const mid = Math.floor((lo + hi) / 2);   // exact while lo + hi < 2 ** 53`, caption: 'Measured in Node: the first call returns 0 after one step; the second loops forever because the negative midpoints never shrink the range.' },
        { t: 'code', lang: 'go', code: `// From Go's standard library, sort.Search:
h := int(uint(i+j) >> 1) // avoid overflow when computing h`, caption: 'Go\'s `int` is 64 bits on 64-bit platforms, but the library still guards the midpoint: as an unsigned integer, the sum of two non-negative `int`s cannot overflow.' },
      ],
    },
    {
      id: 'variants', title: 'Interpolation, ternary search and the memory hierarchy', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**Interpolation search** guesses `mid = lo + (x − a[lo]) · (hi − lo) // (a[hi] − a[lo])`, like opening a dictionary near the end for a word starting with "w". On keys drawn uniformly at random it takes $O(log log n)$ probes on average, but on skewed data it degrades to $Θ(n)$: in `[1, 2, 3, …, 999, 10⁹]`, every guess for 999 lands near the start and advances by one.',
          '**Ternary search** finds the maximum of a unimodal function (increasing, then decreasing) by comparing values at the thirds. Comparing `f(m)` with `f(m + 1)` and keeping one half, exactly as in peak finding, does the same job with fewer evaluations.',
          '**Cache effects.** Binary search jumps across memory, and on huge arrays each probe may miss the cache. Layouts such as the Eytzinger (BFS-order) array or B-tree nodes keep the first probes close together, and databases search B-trees rather than sorted arrays for this reason. The Big-O is unchanged; the constants are not.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'bs-stepper', state: { values: [1, 2, 2, 2, 2, 3, 5, 8, 8, 9, 12], targets: [2, 8] }, caption: 'The classic search from Chapter 5 on an array **with duplicates**. Searching for 2 stops at index 2 and for 8 at index 8, but the first occurrences are at 1 and 7. "Found" is not "first": that is what the boundary template fixes.' },
    { diagram: A(DUP, { lb: 1, ub: 4 }, [1, 2, 3]), caption: 'Lower and upper bound of 2 in `[1, 2, 2, 2, 3, 5]`: indices 1 and 4. Their difference, 3, counts the 2s.' },
    { diagram: A(ROT, { lo: 4, hi: 4 }, [4]), caption: 'Finding the minimum of the rotated array `[4, 5, 6, 7, 0, 1, 2]` ends with `lo = hi = 4`: the minimum 0, the point where the rotation cut the sorted array.' },
    { diagram: A([1, 2, 1, 3, 5, 6, 4], { lo: 5, hi: 5 }, [5]), caption: 'Peak finding in an unsorted array ends at index 5 (value 6, larger than 5 and 4). Index 1 (value 2) is also a peak; the algorithm promises *a* peak, not a particular one.' },
  ],

  // F — code
  code: [
    {
      id: 'linear', title: 'Linear search and its comparison count',
      code: `def linear_search(a, x):
    """Index of the first x in a, or -1. Needs no order."""
    for i, v in enumerate(a):
        if v == x:
            return i
    return -1

def comparisons(a, x):
    """How many elements linear search looks at."""
    i = linear_search(a, x)
    return i + 1 if i >= 0 else len(a)

a = [7, 3, 9, 3, 1]
print(linear_search(a, 3), linear_search(a, 4))                # 1 -1
print(comparisons(a, 7), comparisons(a, 1), comparisons(a, 4)) # 1 5 5
n = 1000
data = list(range(n))
print(sum(comparisons(data, x) for x in data) / n)             # 500.5`,
      walkthrough: [
        { lines: [1, 6], text: 'The whole algorithm: look at each element in order and stop at the first match. It returns the **first** occurrence, because it scans from the left.' },
        { lines: [8, 11], text: 'A found element at index $i$ costs $i + 1$ comparisons; a missing one costs all $n$.' },
        { lines: [13, 15], text: 'Best case 1 (7 is first), worst case 5 (1 is last, or 4 is absent).' },
        { lines: [16, 18], text: 'Averaged over every present target: $(1 + 2 + … + n)/n = (n + 1)/2 = 500.5$. The average case of a successful search is half the worst case, still $Θ(n)$.' },
      ],
      tests: [
        { input: 'linear_search([], 1)', expected: '-1' },
        { input: 'linear_search([2, 2, 2], 2)', expected: '0' },
        { input: 'comparisons([5, 6, 7], 6)', expected: '2' },
      ],
    },
    {
      id: 'boundary', title: 'The boundary template and everything built on it',
      code: `def first_true(lo, hi, pred):
    """Smallest i in [lo, hi) with pred(i), or hi if none.
    pred must be monotone: False ... False True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def lower_bound(a, x):                 # first i with a[i] >= x
    return first_true(0, len(a), lambda i: a[i] >= x)

def upper_bound(a, x):                 # first i with a[i] > x
    return first_true(0, len(a), lambda i: a[i] > x)

def first_occurrence(a, x):
    i = lower_bound(a, x)
    return i if i < len(a) and a[i] == x else -1

def last_occurrence(a, x):
    i = upper_bound(a, x) - 1
    return i if i >= 0 and a[i] == x else -1

def floor_value(a, x):                 # largest element <= x, or None
    i = upper_bound(a, x)
    return a[i - 1] if i > 0 else None

def ceiling_value(a, x):               # smallest element >= x, or None
    i = lower_bound(a, x)
    return a[i] if i < len(a) else None

a = [1, 2, 2, 2, 3, 5]
print(lower_bound(a, 2), upper_bound(a, 2))                      # 1 4
print(first_occurrence(a, 2), last_occurrence(a, 2), first_occurrence(a, 4))  # 1 3 -1
print(floor_value(a, 4), ceiling_value(a, 4), floor_value(a, 0))  # 3 5 None
print(lower_bound(a, 9), first_true(0, 101, lambda r: r * r > 50) - 1)        # 6 7`,
      walkthrough: [
        { lines: [1, 10], text: 'The template proved in the deep dive. Half-open range, `hi = mid` when the predicate holds, `lo = mid + 1` when it does not, and the answer is `lo` when the range is empty.' },
        { lines: [12, 16], text: 'Lower and upper bound differ only in `>=` against `>`. The lower bound is also the number of elements smaller than `x`; the upper bound is the number of elements at most `x`.' },
        { lines: [18, 24], text: 'First occurrence: the lower bound, if something equal to `x` is there. Last occurrence: one before the upper bound, if that element equals `x`. Both checks guard the cases "every element is smaller" (`i == len(a)`) and "every element is larger" (`i == 0`).' },
        { lines: [26, 32], text: 'Floor and ceiling (also called predecessor and successor): the element just before the upper bound, and the element at the lower bound.' },
        { lines: [34, 38], text: 'The 2s occupy indices 1 to 3. 4 is absent: its floor is 3 and its ceiling 5. 9 is above everything: the lower bound is `len(a)` = 6. The last call searches **values**: the first $r$ with $r² > 50$ is 8, so the integer square root of 50 is 7.' },
      ],
      tests: [
        { input: '[lower_bound([], 3), upper_bound([], 3)]', expected: '[0, 0]' },
        { input: '[lower_bound([1, 3, 5], x) for x in range(7)]', expected: '[0, 0, 1, 1, 2, 2, 3]' },
        { input: '[upper_bound([1, 3, 5], x) for x in range(7)]', expected: '[0, 1, 1, 2, 2, 3, 3]' },
        { input: '(first_occurrence([7, 7, 7], 7), last_occurrence([7, 7, 7], 7))', expected: '(0, 2)' },
        { input: 'ceiling_value([1, 3, 5], 6)', expected: 'None' },
      ],
    },
    {
      id: 'bisect', title: 'Using bisect',
      code: `import bisect

a = [1, 2, 2, 2, 3, 5]
print(bisect.bisect_left(a, 2), bisect.bisect_right(a, 2))   # 1 4
print(bisect.bisect_right(a, 2) - bisect.bisect_left(a, 2))  # 3: count of 2s

# Elements in the closed range [2, 4]
lo, hi = bisect.bisect_left(a, 2), bisect.bisect_right(a, 4)
print(a[lo:hi])                                             # [2, 2, 2, 3]

# Search only part of the list, without slicing
print(bisect.bisect_left(a, 2, lo=2, hi=5))                 # 2

# A key function (Python 3.10+): the list must be sorted by that key
people = [("ana", 25), ("bo", 30), ("cy", 30), ("di", 41)]
i = bisect.bisect_left(people, 30, key=lambda p: p[1])
print(people[i:])                                           # [('bo', 30), ('cy', 30), ('di', 41)]

grades = "FDCBA"
cutoffs = [60, 70, 80, 90]
print([grades[bisect.bisect_right(cutoffs, s)] for s in [55, 60, 89, 90, 100]])  # ['F', 'D', 'B', 'A', 'A']`,
      walkthrough: [
        { lines: [3, 5], text: '`bisect_left` is the lower bound, `bisect_right` the upper bound. Their difference counts copies of `x`.' },
        { lines: [7, 9], text: 'A closed value range $[2, 4]$: from the lower bound of 2 to the upper bound of 4. Two binary searches, then a slice.' },
        { lines: [11, 12], text: '`lo` and `hi` restrict the search to `a[2:5]` without copying the list. Slicing first would cost $O(n)$ and give an index relative to the slice.' },
        { lines: [14, 17], text: 'With `key=`, the key is applied to the list elements, and `x` is already a key (30, not a tuple). The list must be sorted by age for the answer to mean anything.' },
        { lines: [19, 21], text: 'A classic use: map a score to a grade. `bisect_right` counts the cutoffs at most the score, so a score exactly on a cutoff (60, 90) gets the higher grade.' },
      ],
      tests: [
        { input: 'bisect.bisect_left([], 5)', expected: '0' },
        { input: '[grades[bisect.bisect_right(cutoffs, s)] for s in [0, 69, 70, 79]]', expected: "['F', 'D', 'C', 'C']" },
      ],
    },
    {
      id: 'rotated-min', title: 'Minimum of a rotated sorted array',
      code: `def find_min(a):
    """Minimum of a rotated sorted array of distinct values."""
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] > a[hi]:
            lo = mid + 1        # the drop is right of mid
        else:
            hi = mid            # a[mid..hi] is increasing
    return a[lo]

print(find_min([4, 5, 6, 7, 0, 1, 2]))   # 0
print(find_min([1, 2, 3, 4, 5]))         # 1: not rotated at all
print(find_min([2, 1]), find_min([7]))   # 1 7`,
      walkthrough: [
        { lines: [3, 4], text: 'An **inclusive** range `a[lo..hi]` that always contains the minimum, and a loop that runs while more than one candidate remains. The array is non-empty, so the answer always exists.' },
        { lines: [5, 7], text: 'If the middle is larger than the last element of the range, the values must drop somewhere after `mid`, and the minimum is right after the drop. `mid` itself is not the minimum (it is larger than `a[hi]`).' },
        { lines: [8, 9], text: 'Otherwise `a[mid] < a[hi]` (values are distinct), so there is no drop in `a[mid..hi]`: it is increasing, and its smallest element `a[mid]` is a candidate. Keep `mid` with `hi = mid`.' },
        { lines: [10, 10], text: 'When one candidate is left, it is the minimum. The variant `hi − lo` strictly decreases because $mid < hi$; $O(log n)$.' },
        { lines: [12, 14], text: 'The unrotated array never triggers `lo = mid + 1`, so `hi` walks down to 0.' },
      ],
      tests: [
        { input: 'find_min([3, 4, 5, 1, 2])', expected: '1' },
        { input: 'find_min([11, 13, 15, 17])', expected: '11' },
        { input: 'find_min([2, 3, 4, 5, 1])', expected: '1' },
        { input: 'all(find_min(list(range(k, 9)) + list(range(k))) == 0 for k in range(9))', expected: 'True' },
      ],
    },
    {
      id: 'peak', title: 'Finding a peak in an unsorted array',
      code: `def find_peak(a):
    """Index of some element larger than its neighbours
    (outside the array counts as -infinity). Adjacent values differ."""
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < a[mid + 1]:
            lo = mid + 1        # going uphill to the right: a peak is right of mid
        else:
            hi = mid            # going downhill: a peak is at mid or left of it
    return lo

a = [1, 2, 1, 3, 5, 6, 4]
i = find_peak(a)
print(i, a[i])                            # 5 6
print(find_peak([1, 2, 3]), find_peak([3, 2, 1]), find_peak([5]))   # 2 0 0`,
      walkthrough: [
        { lines: [4, 5], text: 'Inclusive range, loop while at least two candidates remain. Since $mid < hi$, `a[mid + 1]` is always inside the range.' },
        { lines: [6, 10], text: 'Compare `mid` with its right neighbour. Uphill means the left end of `a[mid+1..hi]` is larger than its left neighbour; downhill means the right end of `a[lo..mid]` is larger than its right neighbour. Either way the invariant from the deep dive holds for the new range.' },
        { lines: [11, 11], text: 'One element left: it is larger than both neighbours, a peak.' },
        { lines: [13, 16], text: 'Both index 1 and index 5 are peaks of `a`; this run finds 5. An increasing array peaks at its end, a decreasing one at its start.' },
      ],
      tests: [
        { input: '(lambda a, i: (i == 0 or a[i - 1] < a[i]) and (i == len(a) - 1 or a[i] > a[i + 1]))([1, 2, 1, 3, 5, 6, 4], find_peak([1, 2, 1, 3, 5, 6, 4]))', expected: 'True' },
        { input: 'find_peak([1, 3, 2])', expected: '1' },
        { input: 'find_peak([2, 1])', expected: '0' },
      ],
    },
    {
      id: 'exp-real', title: 'Exponential search and real-valued bisection',
      code: `def exponential_search(a, x):
    """Lower bound of x in sorted a, in O(log p) where p is the answer."""
    if not a or a[0] >= x:
        return 0
    bound = 1
    while bound < len(a) and a[bound] < x:
        bound *= 2
    # Now a[bound // 2] < x, and bound >= len(a) or a[bound] >= x.
    lo, hi = bound // 2 + 1, min(bound, len(a))
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo

def sqrt_bisect(c, iterations=100):
    """Square root of c >= 0 by bisection on f(x) = x * x."""
    lo, hi = 0.0, max(1.0, c)
    for _ in range(iterations):          # fixed count: no epsilon loop
        mid = (lo + hi) / 2
        if mid * mid < c:
            lo = mid
        else:
            hi = mid
    return hi

a = list(range(0, 2000, 2))              # 0, 2, 4, ..., 1998
print(exponential_search(a, 10), exponential_search(a, 11), exponential_search(a, 5000))  # 5 6 1000
print(round(sqrt_bisect(2), 12), sqrt_bisect(0.25), round(sqrt_bisect(9), 12))   # 1.414213562373 0.5 3.0`,
      walkthrough: [
        { lines: [3, 4], text: 'If the first element already reaches `x`, the answer is 0. From here on we know `a[0] < x`.' },
        { lines: [5, 7], text: 'Double `bound` while `a[bound]` is still smaller than `x`. Each doubling keeps "everything up to `bound // 2` is smaller than `x`". If the answer is $p$, this loop stops once `bound` $≥ p$: about $log₂ p$ probes.' },
        { lines: [8, 16], text: 'The answer is in `(bound // 2, min(bound, len(a))]`, a range of at most `bound // 2` positions. The lower-bound template on `[bound // 2 + 1, min(bound, len(a)))`, with that `hi` as the "none" answer, finds it in another $O(log p)$.' },
        { lines: [18, 27], text: 'Bisection on the reals: `lo * lo < c <= hi * hi` throughout. After 100 halvings the interval is narrower than the float spacing, so further steps change nothing. A loop `while hi - lo > 1e-18` on `c = 10**10` would spin forever, since floats near $10⁵$ are about $1.5 × 10⁻¹¹$ apart.' },
        { lines: [29, 31], text: '10 is at index 5; 11 would be inserted at 6; 5000 is larger than everything, so the answer is `len(a)`.' },
      ],
      tests: [
        { input: 'all(exponential_search(a, x) == min(max((x + 1) // 2, 0), 1000) for x in range(-3, 2003))', expected: 'True' },
        { input: 'exponential_search([], 3)', expected: '0' },
        { input: 'abs(sqrt_bisect(10 ** 10) - 10 ** 5) < 1e-6', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'linear search', best: '$O(1)$', average: '$(n + 1)/2$ comparisons if present', worst: '$Θ(n)$', space: '$O(1)$', why: 'One comparison per element until a match; absent targets read everything.' },
      { operation: 'binary search / `first_true` / `bisect`', best: '$O(log n)$ (the template always runs to the end)', worst: '$Θ(log n)$', space: '$O(1)$', why: 'The range at least halves each step; it starts at $n + 1$ possible answers, so at most $⌈log₂(n + 1)⌉$ steps. The classic `==` search can stop early: best case $O(1)$.' },
      { operation: 'sort, then $q$ lookups', worst: '$O((n + q) log n)$', space: '$O(n)$ for the sort', why: 'Against $O(qn)$ for $q$ scans. Pays off when $q$ exceeds roughly $log n$; measured break-even about 25 lookups for $n = 10⁵$.' },
      { operation: 'count / range in a sorted array', worst: '$O(log n)$ (+ $k$ to list $k$ items)', space: '$O(1)$', why: 'Two boundary searches; the elements between them are the answer.' },
      { operation: 'minimum / search in a rotated array', worst: '$Θ(log n)$ distinct; $Θ(n)$ with duplicates', space: '$O(1)$', why: 'Comparing with `a[hi]` discards half when values differ; with duplicates `a[mid] == a[hi]` gives no information and no algorithm can avoid inspecting every position in the worst case.' },
      { operation: 'peak finding', worst: '$Θ(log n)$', space: '$O(1)$', why: 'The invariant on the range ends survives keeping either half.' },
      { operation: 'exponential search', worst: '$O(log p)$ for answer $p$', space: '$O(1)$', why: '$log₂ p$ doublings, then a binary search over a range of size below $p$.' },
      { operation: 'real-valued bisection', worst: '$O(k)$ evaluations for $k$ iterations', space: '$O(1)$', why: 'Each iteration halves the interval: $k$ iterations give width $(hi − lo)/2ᵏ$.' },
    ],
    notes: [
      { t: 'p', text: '**Lower bound.** Every comparison-based search of a sorted array needs $⌈log₂(n + 1)⌉$ comparisons in the worst case (decision-tree argument in the deep dive), so binary search is optimal in that model. **In practice**, for a few dozen elements a C-level linear scan can beat it (measured: 0.17 µs against 0.22 µs at $n = 8$), and pure-Python binary search only overtakes `x in a` between 64 and 1,000 elements.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Linear search or sort first?', level: 'beginner',
      problem: [{ t: 'p', text: 'An unsorted list has $n = 10⁵$ numbers. You must answer $q$ membership-and-position questions ("where is $x$?"). Compare scanning each time with sorting once and using binary search, for $q = 1$, $q = 20$ and $q = 1000$.' }],
      steps: [
        { text: '**Scanning:** each question costs up to $n$ comparisons, $(n + 1)/2$ on average when present. Total about $q · 5 × 10⁴$.' },
        { text: '**Sorting first:** about $n log₂ n ≈ 1.7 × 10⁶$ comparisons once, then $log₂ n ≈ 17$ per question. Total about $1.7 × 10⁶ + 17q$.' },
        { text: '**Compare:** $q = 1$: 50,000 against 1.7 million, scan. $q = 20$: 1 million against 1.7 million, still scan. $q = 1000$: 50 million against 1.72 million, sort. The comparison-count break-even is around $q ≈ 34$.' },
        { text: '**Check with measurements:** sorting $10⁵$ integers took 54 ms; a scan 2.2 ms; a `bisect` 0.6 µs. Break-even $54 / 2.2 ≈ 25$ questions: same order as the count. (Note: sorting loses the original positions; sort `(value, index)` pairs if you must report them.)' },
      ],
      takeaway: 'Sort when the number of lookups exceeds roughly $log n$; for one or two lookups, scan. And if only membership matters, a set beats both.',
    },
    {
      title: 'Lower and upper bound by hand', level: 'easy',
      problem: [{ t: 'p', text: 'Trace `lower_bound` and `upper_bound` for $x = 2$ on `a = [1, 2, 2, 2, 3, 5]`, and count the 2s.' }],
      steps: [
        { text: '**Lower bound** (`a[i] >= 2`): `lo = 0, hi = 6`. `mid = 3`: `a[3] = 2 >= 2`, True → `hi = 3`.', state: A(DUP, { lo: 0, mid: 3, hi: 6 }) },
        { text: '`mid = 1`: `a[1] = 2 >= 2`, True → `hi = 1`. `mid = 0`: `a[0] = 1`, False → `lo = 1`. Now `lo = hi = 1`: lower bound **1**.' },
        { text: '**Upper bound** (`a[i] > 2`): `lo = 0, hi = 6`. `mid = 3`: `2 > 2` is False → `lo = 4`. `mid = 5`: `5 > 2` True → `hi = 5`. `mid = 4`: `3 > 2` True → `hi = 4`. `lo = hi = 4`: upper bound **4**.', state: A(DUP, { lb: 1, ub: 4 }, [1, 2, 3]) },
        { text: '**Count:** $4 − 1 = 3$. Note that `mid = 3` landed on a 2 both times, and neither search stopped there: the template never stops early, which is exactly why it finds the boundary and not just some match.' },
      ],
      takeaway: 'Lower bound and upper bound bracket all copies of $x$; their difference is the count. Both searches always run to an empty range.',
    },
    {
      title: 'Minimum of a rotated array', level: 'medium',
      problem: [{ t: 'p', text: 'Trace `find_min` on `[4, 5, 6, 7, 0, 1, 2]`, and show why comparing with `a[lo]` instead of `a[hi]` would fail.' }],
      steps: [
        { text: '`lo = 0, hi = 6`, `mid = 3`: `a[3] = 7 > a[6] = 2`, so the drop is right of 3 → `lo = 4`.', state: A(ROT, { lo: 0, mid: 3, hi: 6 }, [3]) },
        { text: '`lo = 4, hi = 6`, `mid = 5`: `a[5] = 1 < a[6] = 2`, so `a[5..6]` is increasing → `hi = 5`.', state: A(ROT, { lo: 4, mid: 5, hi: 6 }, [5]) },
        { text: '`lo = 4, hi = 5`, `mid = 4`: `a[4] = 0 < a[5] = 1` → `hi = 4`. `lo = hi = 4`: the minimum is **0**, three probes.', state: A(ROT, { lo: 4, hi: 4 }, [4]) },
        { text: '**Why not `a[lo]`?** "`a[mid] > a[lo]` means the minimum is to the right" is true for `[4, 5, 6, 7, 0, 1, 2]` but false for the unrotated `[1, 2, 3, 4, 5]`, where `a[mid] > a[lo]` and the minimum is `a[lo]` itself. `a[hi]` has no such ambiguity: if `a[mid] > a[hi]` there **must** be a drop after `mid`.' },
      ],
      takeaway: 'Choose the comparison that discards a half in every case, including the unrotated one. For rotated arrays that is the comparison with the right end.',
    },
    {
      title: 'Peak finding on an unsorted array', level: 'hard',
      problem: [{ t: 'p', text: 'Trace `find_peak` on `[1, 2, 1, 3, 5, 6, 4]` and check the invariant at each step: the left end of the range rises from its left neighbour, the right end falls to its right neighbour.' }],
      steps: [
        { text: '`lo = 0, hi = 6`: both ends satisfy the invariant through the $−∞$ convention. `mid = 3`: `a[3] = 3 < a[4] = 5`, uphill → `lo = 4`. New left end `a[4] = 5 > a[3] = 3`. ✓', state: A([1, 2, 1, 3, 5, 6, 4], { lo: 0, mid: 3, hi: 6 }, [3, 4]) },
        { text: '`lo = 4, hi = 6`, `mid = 5`: `a[5] = 6 > a[6] = 4`, downhill → `hi = 5`. New right end `a[5] = 6 > a[6] = 4`. ✓', state: A([1, 2, 1, 3, 5, 6, 4], { lo: 4, mid: 5, hi: 6 }, [5, 6]) },
        { text: '`lo = 4, hi = 5`, `mid = 4`: `a[4] = 5 < a[5] = 6`, uphill → `lo = 5`. `lo = hi = 5`: `a[5] = 6` rises from 5 and falls to 4. A peak.', state: A([1, 2, 1, 3, 5, 6, 4], { lo: 5, hi: 5 }, [5]) },
        { text: '**What was discarded.** The first step threw away indices 0–3, which contain the other peak (index 1). That is fine: the invariant guarantees a peak in what remains, not that every peak is kept. An algorithm for "find **the highest** peak" could not do this; it would need $Θ(n)$.' },
      ],
      takeaway: 'Binary search needs a reason to discard half, not a sorted array. Here the reason is an invariant on the two ends of the range.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Binary searching unsorted data', blocks: [
      { t: 'p', text: '`bisect_left([3, 1, 2], 1)` returns 0, and `1` is at index 1. Nothing raises an error: the result is just wrong. Binary search needs a monotone predicate; for an unsorted list, sort it (keeping indices if needed) or scan.' },
    ] },
    { kind: 'misconception', title: '"Binary search returns the first occurrence"', blocks: [
      { t: 'p', text: 'The classic `==` search returns whichever copy a midpoint lands on: in `[2, 2, 2]` it returns index 1. For the first or last occurrence, or a count, use the boundary template (or `bisect_left` / `bisect_right`), which never stops early.' },
    ] },
    { kind: 'mistake', title: 'Mixing the template\'s parts', blocks: [
      { t: 'p', text: 'The half-open template is `hi = len(a)`, `while lo < hi`, `hi = mid`, `lo = mid + 1`. Changing one part breaks it: `hi = mid - 1` can skip the answer, `lo = mid` loops forever when `hi = lo + 1`, and `hi = len(a) - 1` makes "not found" unrepresentable (Chapter 5 has a counterexample for each). Pick a template, prove it once, and reuse it unchanged.' },
    ] },
    { kind: 'mistake', title: 'Midpoint overflow outside Python', blocks: [
      { t: 'p', text: 'In Java, C, C++ and Go with 32-bit integers, `(lo + hi) / 2` overflows when the sum exceeds $2³¹ − 1$; in JavaScript, `(lo + hi) >> 1` does the same at $2³¹$. Write `lo + (hi - lo) / 2`, or `Math.floor((lo + hi) / 2)` in JavaScript.' },
    ] },
    { kind: 'edge-case', title: 'Empty arrays, targets outside the range, all duplicates', blocks: [
      { t: 'p', text: 'Test `[]`, a target below the first element (answer 0), above the last (answer `len(a)`), and an array where every element equals the target. Code that reads `a[lo]` after the loop must first check `lo < len(a)`.' },
    ] },
    { kind: 'edge-case', title: 'Floating-point loops that never end', blocks: [
      { t: 'p', text: '`while hi - lo > 1e-12` fails to terminate when $10⁻¹²$ is below the spacing of floats near the answer (around $10⁵$ the spacing is $1.5 × 10⁻¹¹$): `mid` rounds to `lo` or `hi` and the interval stops shrinking. Run a fixed number of iterations (60–100), or use a relative tolerance.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not stating the invariant before coding', blocks: [
      { t: 'p', text: 'Interviewers watch binary searches closely because off-by-one errors are so common. Say the invariant first ("everything left of `lo` is too small, everything from `hi` on is big enough"), derive the loop from it, then test the empty array, one element, and targets below, between and above the elements. For rotated arrays, say which comparison discards half and why it works when the array is not rotated.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'binary-search', note: 'Sorted or rotated data, or "the first/last position where …": write the predicate, check that it is monotone, and run the boundary template (or `bisect`).' },
    { pattern: 'binary-search-answer', note: 'When the answer is a number and "is $v$ enough?" is monotone in $v$, binary search over values: integer square roots here, capacities and maximums in [Binary Search on the Answer](#binary-search-on-answer).' },
    { pattern: 'sorting', note: 'Sorting once turns many $O(n)$ searches into $O(log n)$ ones; worth it once the number of lookups exceeds roughly $log n$ ([Sorting Fundamentals](#sorting-fundamentals)).' },
    { pattern: 'two-pointers', note: 'On a sorted array, a pair search can use binary search per element ($O(n log n)$) or two pointers from both ends ($O(n)$) ([Two Pointers](#two-pointers)).' },
    { pattern: 'design', note: 'Time-keyed stores and "latest value at time $t$" queries keep sorted timestamps per key and search them with `bisect` (practice problem 5).' },
  ],

  // K — problems
  problems: [
    {
      id: 'binary-search/guess-number', title: 'Guess the number', level: 'beginner', patterns: ['binary-search'],
      statement: [{ t: 'p', text: 'A number `pick` was chosen from $1 … n$. You may call `guess(x)`, which returns `0` if `x == pick`, `-1` if `x` is too high (`pick < x`) and `1` if `x` is too low. Write `guess_number(n, guess)` that returns `pick` using $O(log n)$ calls.' }],
      examples: [
        { input: 'n = 10, pick = 6', output: '6' },
        { input: 'n = 1, pick = 1', output: '1' },
      ],
      constraints: ['$1 ≤ pick ≤ n ≤ 2³¹ − 1$'],
      hints: [
        'Trying $1, 2, 3, …$ costs up to $n$ calls: two billion in the worst case.',
        'Each answer tells you which side of `x` the number is on. Keep an inclusive range of candidates.',
      ],
      bruteForce: {
        idea: 'Try every number from 1 up.',
        code: `def guess_number(n, guess):
    for x in range(1, n + 1):
        if guess(x) == 0:
            return x`,
        time: '$O(n)$ calls', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search on the inclusive range `1..n`, using the three-way answer.',
        code: `def guess_number(n, guess):
    lo, hi = 1, n
    while lo <= hi:
        mid = (lo + hi) // 2
        g = guess(mid)
        if g == 0:
            return mid
        if g < 0:
            hi = mid - 1       # mid is too high
        else:
            lo = mid + 1       # mid is too low`,
        time: '$O(log n)$ calls (at most 31)', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'This is the classic inclusive search from Chapter 5. **Invariant:** `pick` is in `lo..hi`. A "too high" answer excludes `mid` and everything above it; "too low" excludes `mid` and everything below. Each step removes `mid` and at least half of the rest, so after at most $⌊log₂ n⌋ + 1 = 31$ calls for $n < 2³¹$ the range would be empty; since `pick` is always in it, the loop returns first.' },
      ],
      tests: [
        { input: 'guess_number(10, lambda x: (6 > x) - (6 < x))', expected: '6' },
        { input: 'guess_number(1, lambda x: (1 > x) - (1 < x))', expected: '1' },
        { input: 'guess_number(2, lambda x: (2 > x) - (2 < x))', expected: '2' },
        { input: 'guess_number(100, lambda x: (1 > x) - (1 < x))', expected: '1' },
      ],
    },
    {
      id: 'binary-search/first-last', title: 'First and last position of a target', level: 'easy', patterns: ['binary-search'],
      statement: [{ t: 'p', text: 'Given a sorted list `nums` and a `target`, return `[first, last]`, the indices of the first and last occurrence of `target`, or `[-1, -1]` if it is absent. Use $O(log n)$ time.' }],
      examples: [
        { input: 'nums = [5, 7, 7, 8, 8, 10], target = 8', output: '[3, 4]' },
        { input: 'nums = [5, 7, 7, 8, 8, 10], target = 6', output: '[-1, -1]' },
        { input: 'nums = [], target = 0', output: '[-1, -1]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '`nums` is sorted in non-decreasing order'],
      hints: [
        'Finding one occurrence and expanding left and right is $O(n)$ when the target fills the array.',
        'The first occurrence is the first index with `nums[i] >= target`; the last is one before the first index with `nums[i] > target`.',
      ],
      bruteForce: {
        idea: 'Scan for the first and last match.',
        code: `def search_range(nums, target):
    idx = [i for i, v in enumerate(nums) if v == target]
    return [idx[0], idx[-1]] if idx else [-1, -1]`,
        time: '$O(n)$', space: '$O(n)$ for the index list',
      },
      optimized: {
        idea: 'Two boundary searches: lower bound and upper bound.',
        code: `def search_range(nums, target):
    def first_true(pred):
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if pred(nums[mid]):
                hi = mid
            else:
                lo = mid + 1
        return lo

    lo = first_true(lambda v: v >= target)
    if lo == len(nums) or nums[lo] != target:
        return [-1, -1]
    hi = first_true(lambda v: v > target) - 1
    return [lo, hi]`,
        time: '$O(log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Both predicates are monotone on a sorted array, so `first_true` returns their boundaries (proof in the deep dive). The lower bound is the first index whose value is at least `target`; if that value is not `target`, nothing is. Otherwise all copies lie in `[lower bound, upper bound)`, so the last copy is at upper bound − 1. Two searches of $O(log n)$ each. (`bisect_left` and `bisect_right` would do the same in two lines.)' },
      ],
      tests: [
        { input: 'search_range([5, 7, 7, 8, 8, 10], 8)', expected: '[3, 4]' },
        { input: 'search_range([5, 7, 7, 8, 8, 10], 6)', expected: '[-1, -1]' },
        { input: 'search_range([], 0)', expected: '[-1, -1]' },
        { input: 'search_range([2, 2, 2, 2], 2)', expected: '[0, 3]' },
        { input: 'search_range([1], 1)', expected: '[0, 0]' },
        { input: 'search_range([1, 3], 4)', expected: '[-1, -1]' },
      ],
    },
    {
      id: 'binary-search/search-rotated', title: 'Search in a rotated sorted array', level: 'medium', patterns: ['binary-search'],
      statement: [{ t: 'p', text: 'A sorted list of **distinct** integers was rotated at an unknown index (for example `[0, 1, 2, 4, 5, 6, 7]` became `[4, 5, 6, 7, 0, 1, 2]`). Return the index of `target`, or −1. Use $O(log n)$ time.' }],
      examples: [
        { input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0', output: '4' },
        { input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 3', output: '-1' },
        { input: 'nums = [1], target = 0', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 5000$', 'values are distinct'],
      hints: [
        'Split the range at `mid`. Can both halves contain the rotation point?',
        'At least one half is sorted. Which comparison tells you which one?',
        'If `nums[lo] <= nums[mid]`, the left half is sorted: the target is there exactly when `nums[lo] <= target < nums[mid]`.',
      ],
      bruteForce: {
        idea: 'Linear scan.',
        code: `def search(nums, target):
    for i, v in enumerate(nums):
        if v == target:
            return i
    return -1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Inclusive binary search; at each step decide which half is sorted and whether the target lies in its value range.',
        code: `def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:                  # left half sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                      # right half sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1`,
        time: '$O(log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '`nums[lo..hi]` is itself a rotated sorted array, with at most one drop. If `nums[lo] <= nums[mid]`, there is no drop in `nums[lo..mid]` (a drop would make some later element smaller than `nums[lo]`, and `nums[mid]` would be below `nums[lo]`), so that half is sorted and contains exactly the values in `[nums[lo], nums[mid]]`; the target is in it exactly when `nums[lo] <= target < nums[mid]` (equality with `nums[mid]` was already checked). Otherwise the drop is in the left half, so `nums[mid..hi]` is sorted and the symmetric test applies. **Invariant:** if the target is present, it is in `nums[lo..hi]`. Each step removes `mid` and one half. With duplicates `nums[lo] <= nums[mid]` no longer proves the left half is sorted (`[1, 3, 1, 1, 1]`), which is why that version needs a linear fallback.' },
      ],
      tests: [
        { input: 'search([4, 5, 6, 7, 0, 1, 2], 0)', expected: '4' },
        { input: 'search([4, 5, 6, 7, 0, 1, 2], 3)', expected: '-1' },
        { input: 'search([1], 0)', expected: '-1' },
        { input: 'search([1, 3], 3)', expected: '1' },
        { input: 'search([3, 1], 1)', expected: '1' },
        { input: 'search([5, 1, 3], 5)', expected: '0' },
        { input: 'search([6, 7, 1, 2, 3, 4, 5], 7)', expected: '1' },
      ],
    },
    {
      id: 'binary-search/rotated-min-dup', title: 'Minimum of a rotated array with duplicates', level: 'hard', patterns: ['binary-search'],
      statement: [{ t: 'p', text: 'A sorted list that **may contain duplicates** was rotated. Return its minimum. Make it $O(log n)$ when the values are distinct, and explain the worst case.' }],
      examples: [
        { input: 'nums = [2, 2, 2, 0, 1]', output: '0' },
        { input: 'nums = [1, 3, 5]', output: '1' },
        { input: 'nums = [10, 1, 10, 10, 10]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 5000$'],
      hints: [
        'Start from `find_min` (listing 4). Which comparison outcome is new when duplicates are allowed?',
        'When `nums[mid] == nums[hi]`, you cannot tell which side the drop is on: `[1, 1, 1, 0, 1]` against `[1, 0, 1, 1, 1]`.',
        'You can still safely drop `nums[hi]`: `nums[mid]` holds the same value and stays in the range.',
      ],
      bruteForce: {
        idea: 'Take the minimum of everything.',
        code: `def find_min(nums):
    return min(nums)`,
        time: '$Θ(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search comparing with `nums[hi]`, shrinking `hi` by one on ties.',
        code: `def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1          # the drop is right of mid
        elif nums[mid] < nums[hi]:
            hi = mid              # nums[mid..hi] is non-decreasing
        else:
            hi -= 1               # nums[hi] has a copy at mid: safe to drop
    return nums[lo]`,
        time: '$O(log n)$ when ties are rare; $Θ(n)$ in the worst case', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the minimum value occurs in `nums[lo..hi]`. If `nums[mid] > nums[hi]`, some drop lies after `mid` and every element up to `mid` is at least `nums[lo]`, which exceeds the minimum found after the drop, so discarding `lo..mid` is safe. If `nums[mid] < nums[hi]`, the part `nums[mid..hi]` contains no drop, so its minimum is `nums[mid]`, which stays. If they are equal, removing index `hi` cannot lose the minimum value, since an equal value remains at `mid < hi`. Each step decreases `hi − lo` by at least one, so the loop ends. **Worst case:** on `[1, 1, …, 1, 0, 1, …, 1]` every comparison is a tie, giving $n − 1$ steps, and the adversary argument in the deep dive shows no algorithm can do better: any unread position could hold the single 0.' },
      ],
      tests: [
        { input: 'find_min([2, 2, 2, 0, 1])', expected: '0' },
        { input: 'find_min([1, 3, 5])', expected: '1' },
        { input: 'find_min([10, 1, 10, 10, 10])', expected: '1' },
        { input: 'find_min([3, 1, 3])', expected: '1' },
        { input: 'find_min([1, 1, 1, 0, 1])', expected: '0' },
        { input: 'find_min([1])', expected: '1' },
        { input: 'find_min([3, 3, 1, 3])', expected: '1' },
      ],
    },
    {
      id: 'binary-search/time-map', title: 'Time-based key-value store', level: 'interview', patterns: ['binary-search', 'design'],
      statement: [
        { t: 'p', text: 'Design `TimeMap` with `set(key, value, timestamp)` and `get(key, timestamp)`. `get` returns the value stored for `key` with the **largest timestamp at most `timestamp`**, or `""` if there is none. For each key, `set` is called with strictly increasing timestamps.' },
      ],
      examples: [
        { input: 'set("foo", "bar", 1); get("foo", 1); get("foo", 3); set("foo", "bar2", 4); get("foo", 4); get("foo", 5); get("foo", 0)', output: '"bar", "bar", "bar2", "bar2", ""' },
      ],
      constraints: ['$1 ≤ timestamp ≤ 10⁷$', 'up to $2 × 10⁵$ calls'],
      hints: [
        'Store each key\'s history as a list. Because timestamps arrive in increasing order, what do you get for free?',
        'Appending keeps each list sorted by timestamp. "Largest timestamp ≤ t" is a floor query.',
        '`bisect_right(times, t) − 1` is the index of the floor, or −1 if every timestamp is larger than `t`.',
      ],
      bruteForce: {
        idea: 'Keep each key\'s `(timestamp, value)` pairs and scan them on every `get`.',
        code: `class TimeMap:
    def __init__(self):
        self.data = {}

    def set(self, key, value, timestamp):
        self.data.setdefault(key, []).append((timestamp, value))

    def get(self, key, timestamp):
        best = ""
        for t, v in self.data.get(key, []):
            if t <= timestamp:
                best = v
        return best`,
        time: '$O(1)$ set, $O(h)$ get for a history of $h$ entries', space: '$O(total entries)$',
      },
      optimized: {
        idea: 'Two parallel lists per key, sorted by timestamp because of the append order; `get` is a floor query with `bisect_right`.',
        code: `import bisect

class TimeMap:
    def __init__(self):
        self.times = {}            # key -> increasing timestamps
        self.values = {}           # key -> values in the same order

    def set(self, key, value, timestamp):
        self.times.setdefault(key, []).append(timestamp)
        self.values.setdefault(key, []).append(value)

    def get(self, key, timestamp):
        times = self.times.get(key)
        if not times:
            return ""
        i = bisect.bisect_right(times, timestamp) - 1
        return self.values[key][i] if i >= 0 else ""`,
        time: '$O(1)$ amortized set, $O(log h)$ get', space: '$O(total entries)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each key\'s timestamp list is sorted because timestamps arrive in increasing order and are appended. `bisect_right(times, t)` is the number of timestamps at most `t` (the upper bound), so the entry just before it, index `bisect_right − 1`, has the largest timestamp at most `t`; if that index is −1, every stored timestamp is later than `t`. Values are stored at the same index. The brute force scans the same history and keeps the last qualifying value, so both agree. In an interview, say why the lists stay sorted: if `set` could arrive out of order, appends would no longer work and you would need `insort` ($O(h)$) or a balanced tree.' },
      ],
      tests: [
        { input: '(lambda m: (m.set("foo", "bar", 1), m.get("foo", 1), m.get("foo", 3), m.set("foo", "bar2", 4), m.get("foo", 4), m.get("foo", 5), m.get("foo", 0)))(TimeMap())[1:]', expected: "('bar', 'bar', None, 'bar2', 'bar2', '')" },
        { input: 'TimeMap().get("missing", 10)', expected: "''" },
        { input: '(lambda m: ([m.set("k", str(t), t) for t in [5, 10, 20]], [m.get("k", t) for t in [4, 5, 9, 10, 25]])[1])(TimeMap())', expected: "['', '5', '5', '10', '20']" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-first', prompt: [{ t: 'p', text: 'On an array with duplicates, the classic `while lo <= hi` binary search that returns when `a[mid] == x` always returns the first occurrence of `x`.' }], answer: false,
        why: 'It returns whichever copy a midpoint lands on first. On `[2, 2, 2]` it returns index 1. Use the lower bound for the first occurrence.' },
      { type: 'short', id: 'kc-upper', prompt: [{ t: 'p', text: 'What is `bisect.bisect_right([1, 2, 2, 2, 3, 5], 2)`?' }], accept: ['4'],
        why: 'The upper bound: the first index whose value is greater than 2, which is also the number of elements at most 2.' },
      { type: 'mcq', id: 'kc-monotone', prompt: [{ t: 'p', text: 'What does `first_true(lo, hi, pred)` require of `pred`?' }], options: [
        { text: 'That it is `False` on a prefix of the range and `True` on the rest.', correct: true, why: 'Monotonicity is what makes discarding a half safe after looking at one index.' },
        { text: 'That it is `True` for exactly one index.', correct: false, why: 'Exactly-one predicates are not monotone in general, and the template would not find the index.' },
        { text: 'That the array is sorted.', correct: false, why: 'Sortedness makes predicates like `a[i] >= x` monotone, but the template works for any monotone predicate, even with no array (square roots).' },
        { text: 'Nothing: it works for any predicate.', correct: false, why: 'On `T F T` it can return an index whose left neighbour is `True`, which is not the first `True`.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-million', prompt: [{ t: 'p', text: 'What is the maximum number of loop iterations of `first_true(0, 10**6, pred)`?' }], options: [
        { text: '20', correct: true, why: 'The number of possible answers is $10⁶ + 1$, which needs $⌈log₂(10⁶ + 1)⌉ = 20$ halvings.' },
        { text: '1,000,000', correct: false, why: 'That is linear search.' },
        { text: '6', correct: false, why: 'That is $log₁₀$; binary search halves, it does not divide by ten.' },
        { text: '40', correct: false, why: 'One predicate call per iteration, not two.' },
      ] },
      { type: 'mcq', id: 'mcq-breakeven', prompt: [{ t: 'p', text: 'You have an unsorted list of $10⁶$ numbers and must answer **three** "is $x$ present?" queries. What is the best plan?' }], options: [
        { text: 'Scan three times: $3 × 10⁶$ comparisons beat sorting\'s $≈ 2 × 10⁷$.', correct: true, why: 'Sorting pays off only once the number of queries exceeds roughly $log₂ n ≈ 20$.' },
        { text: 'Sort, then binary search: binary search is always faster.', correct: false, why: 'The lookups are faster, but the sort costs more than all three scans together.' },
        { text: 'Build a heap, then search it.', correct: false, why: 'A heap cannot be searched faster than $O(n)$.' },
        { text: 'Sort with `bisect.insort` one element at a time.', correct: false, why: 'That is $O(n²)$ shifting: far worse than both.' },
      ] },
      { type: 'trace', id: 'trace-first-true', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def first_true(lo, hi, pred):
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

a = [3, 5, 8, 8, 13]
print(first_true(0, 5, lambda i: a[i] >= 8),
      first_true(0, 5, lambda i: a[i] > 8),
      first_true(0, 5, lambda i: a[i] > 20))`, answer: '2 4 5',
        why: 'The first index with a value at least 8 is 2; with a value above 8, 4; and nothing exceeds 20, so the answer is `hi` = 5.' },
      { type: 'complexity', id: 'cx-dup', prompt: [{ t: 'p', text: 'What is the worst-case time to find the minimum of a rotated sorted array that may contain duplicates?' }], options: [
        { text: '$Θ(n)$, for every algorithm.', correct: true, why: 'With all 1s and one 0, any position not inspected could be the 0; the tie-shrinking search meets this bound.' },
        { text: '$Θ(log n)$', correct: false, why: 'True for distinct values only. Ties `a[mid] == a[hi]` give no information about the drop.' },
        { text: '$Θ(log² n)$', correct: false, why: 'There is no way to recover a logarithmic bound with any power: the adversary argument forces $n$ inspections.' },
        { text: '$Θ(n log n)$', correct: false, why: 'A single scan with `min` is $Θ(n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-js', prompt: [{ t: 'p', text: 'In TypeScript, `const mid = (lo + hi) >> 1` with `lo = 0`, `hi = 3_000_000_000`. What happens?' }], options: [
        { text: '`>>` converts the sum to a 32-bit signed integer, so `mid` becomes negative.', correct: true, why: '$3 × 10⁹ > 2³¹ − 1$: it wraps to −1,294,967,296, and shifting gives −647,483,648.' },
        { text: 'Nothing: JavaScript numbers are 64-bit doubles.', correct: false, why: 'Doubles are exact up to $2⁵³$, but the bitwise operators work on 32-bit integers.' },
        { text: 'It throws a `RangeError`.', correct: false, why: 'JavaScript never throws on integer wrap-around; it silently gives a wrong number.' },
        { text: '`mid` becomes `Infinity`.', correct: false, why: 'Overflow to `Infinity` only happens beyond about $1.8 × 10³⁰⁸$, and not with bitwise operators.' },
      ] },
      { type: 'mcq', id: 'mcq-peak', prompt: [{ t: 'p', text: 'Why can binary search find a peak in an **unsorted** array?' }], options: [
        { text: 'If `a[mid] < a[mid + 1]`, the values must eventually stop rising to the right (or the array ends), so a peak exists in `a[mid+1..]`; symmetrically for the left.', correct: true, why: 'The invariant is about the ends of the range, not about order inside it.' },
        { text: 'Because a peak is always the maximum, and the maximum can be found by halving.', correct: false, why: 'Finding the maximum needs $Θ(n)$; a peak is only a local maximum.' },
        { text: 'It cannot; the array must be sorted first.', correct: false, why: 'Sorting would destroy the positions, and a sorted array\'s only peak is its last element.' },
        { text: 'Because adjacent values differ, the array is effectively sorted.', correct: false, why: 'Distinct neighbours only guarantee that "rising" and "falling" are well defined.' },
      ] },
      { type: 'mcq', id: 'mcq-lower-bound', prompt: [{ t: 'p', text: 'The proof that comparison-based search needs $⌈log₂(n + 1)⌉$ comparisons rests on which fact?' }], options: [
        { text: 'There are $n + 1$ possible answers, and $k$ yes/no comparisons can distinguish at most $2ᵏ$.', correct: true, why: 'A decision tree with $n + 1$ leaves has height at least $log₂(n + 1)$.' },
        { text: 'Each comparison removes exactly half the elements.', correct: false, why: 'That describes binary search, not every algorithm; the bound must hold for all of them.' },
        { text: 'The array has $n$ elements, so some must be compared twice.', correct: false, why: 'Repeated comparisons are not the issue; the number of distinguishable outcomes is.' },
        { text: 'Hashing is impossible on sorted arrays.', correct: false, why: 'Hashing is excluded by the model (comparisons only), not impossible.' },
      ] },
      { type: 'mcq', id: 'mcq-rotated-cmp', prompt: [{ t: 'p', text: 'In `find_min` on a rotated array, why compare `a[mid]` with `a[hi]` rather than with `a[lo]`?' }], options: [
        { text: '`a[mid] > a[hi]` always implies a drop after `mid`; `a[mid] > a[lo]` holds both for rotated arrays (minimum to the right) and unrotated ones (minimum at `lo`).', correct: true, why: 'Only the `a[hi]` comparison decides the side in every case.' },
        { text: 'It makes no difference; either comparison works.', correct: false, why: 'On `[1, 2, 3, 4, 5]`, the `a[lo]` rule moves right and misses the minimum at index 0.' },
        { text: 'Because `a[hi]` is always the maximum.', correct: false, why: 'In `[4, 5, 6, 7, 0, 1, 2]`, `a[hi] = 2` is not the maximum.' },
        { text: 'To avoid an index error at `lo`.', correct: false, why: '`a[lo]` is always a valid index inside the loop.' },
      ] },
      { type: 'complexity', id: 'cx-exp', prompt: [{ t: 'p', text: 'Exponential search on a sorted array of size $n$ whose answer is at position $p$ costs…' }], options: [
        { text: '$O(log p)$', correct: true, why: 'About $log₂ p$ doublings to pass $p$, then a binary search on fewer than $p$ positions.' },
        { text: '$O(log n)$ always', correct: false, why: 'The doubling never goes much past $p$, so $n$ does not appear.' },
        { text: '$O(p)$', correct: false, why: 'Probes double, they do not step by one.' },
        { text: '$O(log n · log p)$', correct: false, why: 'The two phases add, they do not multiply.' },
      ] },
    ],
    conceptual: [
      { id: 'con-template', question: 'State the half-open boundary template, prove it correct with an invariant and a variant, and derive from it the first occurrence, the last occurrence and the count of $x$ in a sorted array.',
        modelAnswer: [{ t: 'p', text: '`first_true(lo, hi, pred)`: while `lo < hi`, set `mid = (lo + hi) // 2`; if `pred(mid)`, `hi = mid`, else `lo = mid + 1`; return `lo`. It requires `pred` to be monotone (`False` then `True`). Invariant: `pred` is `False` on $[L, lo)$ and `True` on $[hi, H)$. Both are empty initially; if `pred(mid)` holds, monotonicity makes it hold on $[mid, H)$, so `hi = mid` preserves the invariant; otherwise it fails on $[L, mid]$, so `lo = mid + 1` preserves it. Variant `hi − lo` strictly decreases because $lo ≤ mid < hi$, and it at least halves, giving $O(log n)$. At exit `lo = hi`, so `lo` is the first `True`, or $H$ if none. First occurrence: `i = first_true(0, n, a[i] >= x)`, valid if `i < n and a[i] == x`. Last occurrence: `j = first_true(0, n, a[i] > x) − 1`, valid if `j >= 0 and a[j] == x`. Count: the upper bound minus the lower bound.' }],
        rubric: ['States the template with the half-open range and `hi = mid`.', 'Invariant with initialization, maintenance and exit.', 'Variant and $O(log n)$ bound, noting $mid < hi$.', 'Correct first/last/count derivations including the guards.'] },
      { id: 'con-dup', question: 'Explain why the minimum of a rotated sorted array can be found in $O(log n)$ when values are distinct, and why no algorithm can guarantee $o(n)$ when duplicates are allowed.',
        modelAnswer: [{ t: 'p', text: 'With distinct values, comparing `a[mid]` with `a[hi]` always decides a side: if larger, there is a drop after `mid` and the minimum follows it; if smaller, `a[mid..hi]` is increasing and `a[mid]` is the smallest there. Either way half the range goes, so $O(log n)$. With duplicates, `a[mid] == a[hi]` is possible and is consistent with the drop being on either side (`[1, 1, 1, 0, 1]` and `[1, 0, 1, 1, 1]`). Lower bound: consider arrays of $n − 1$ ones and a single zero; each of the $n$ rotations is a valid input with a different minimum position. An algorithm that inspects fewer than $n$ positions on the all-ones answers it has seen leaves some position unread; an adversary places the 0 there (or answers 1 everywhere if the algorithm claims a 0), so the algorithm is wrong on some input. Hence $Ω(n)$ in the worst case, matched by shrinking `hi` by one on ties.' }],
        rubric: ['Explains why the `a[hi]` comparison decides a side for distinct values.', 'Shows the tie ambiguity with a concrete pair.', 'Gives the adversary argument for $Ω(n)$.', 'Notes the tie-shrinking algorithm matches the bound.'] },
    ],
    codingExercises: [
      { id: 'ex-count',
        prompt: [{ t: 'p', text: 'Write `count_in_range(a, lo_val, hi_val)`: the number of elements $v$ of the sorted list `a` with `lo_val <= v <= hi_val`, in $O(log n)$. You may use `bisect`.' }],
        starterCode: `import bisect

def count_in_range(a, lo_val, hi_val):
    pass`,
        solution: `import bisect

def count_in_range(a, lo_val, hi_val):
    if lo_val > hi_val:
        return 0
    return bisect.bisect_right(a, hi_val) - bisect.bisect_left(a, lo_val)`,
        tests: [
          { input: 'count_in_range([1, 2, 2, 2, 3, 5], 2, 2)', expected: '3' },
          { input: 'count_in_range([1, 2, 2, 2, 3, 5], 2, 4)', expected: '4' },
          { input: 'count_in_range([1, 2, 2, 2, 3, 5], 6, 9)', expected: '0' },
          { input: 'count_in_range([], 0, 10)', expected: '0' },
          { input: 'count_in_range([1, 2, 3], 3, 1)', expected: '0' },
        ] },
      { id: 'ex-isqrt',
        prompt: [{ t: 'p', text: 'Write `isqrt(n)`: the largest integer $r$ with $r² ≤ n$, for $0 ≤ n ≤ 10¹⁸$, using binary search (no `math.isqrt`, no floats).' }],
        starterCode: `def isqrt(n):
    pass`,
        solution: `def isqrt(n):
    lo, hi = 0, n + 1                 # first r in [0, n + 1) with r * r > n
    while lo < hi:
        mid = (lo + hi) // 2
        if mid * mid > n:
            hi = mid
        else:
            lo = mid + 1
    return lo - 1`,
        tests: [
          { input: '[isqrt(n) for n in [0, 1, 2, 3, 4, 8, 9, 10]]', expected: '[0, 1, 1, 1, 2, 2, 3, 3]' },
          { input: 'isqrt(10 ** 18)', expected: '1000000000' },
          { input: 'isqrt(10 ** 18 - 1)', expected: '999999999' },
          { input: 'all(isqrt(n) ** 2 <= n < (isqrt(n) + 1) ** 2 for n in range(2000))', expected: 'True' },
        ] },
      { id: 'ex-single',
        prompt: [{ t: 'p', text: 'In a sorted list, every value appears exactly twice except one, which appears once. Write `single_non_duplicate(a)` returning that value in $O(log n)$. (Hint: before the single element, each pair starts at an even index; after it, at an odd index.)' }],
        starterCode: `def single_non_duplicate(a):
    pass`,
        solution: `def single_non_duplicate(a):
    lo, hi = 0, len(a) - 1            # the answer's index is in [lo, hi], and it is even
    while lo < hi:
        mid = (lo + hi) // 2
        if mid % 2 == 1:
            mid -= 1                  # look at the pair starting at an even index
        if a[mid] == a[mid + 1]:
            lo = mid + 2              # pairs are intact up to mid + 1
        else:
            hi = mid                  # the single element is at mid or before
    return a[lo]`,
        tests: [
          { input: 'single_non_duplicate([1, 1, 2, 3, 3, 4, 4, 8, 8])', expected: '2' },
          { input: 'single_non_duplicate([3, 3, 7, 7, 10, 11, 11])', expected: '10' },
          { input: 'single_non_duplicate([5])', expected: '5' },
          { input: 'single_non_duplicate([1, 2, 2])', expected: '1' },
          { input: 'single_non_duplicate([1, 1, 2])', expected: '2' },
        ] },
    ],
    masteryChallenge: {
      id: 'binary-search/median-two-sorted', title: 'Median of two sorted arrays', level: 'interview', patterns: ['binary-search'],
      statement: [
        { t: 'p', text: 'Given two sorted lists `A` and `B` of sizes $m$ and $n$ (not both empty), return the median of all $m + n$ values as a float. Aim for $O(log min(m, n))$.' },
      ],
      examples: [
        { input: 'A = [1, 3], B = [2]', output: '2.0' },
        { input: 'A = [1, 2], B = [3, 4]', output: '2.5' },
      ],
      constraints: ['$0 ≤ m, n ≤ 1000$', '$m + n ≥ 1$'],
      hints: [
        'Merging is $O(m + n)$. The median only needs to know which values form the smaller half.',
        'Take $i$ elements from the front of `A` and $j = ⌊(m + n + 1)/2⌋ − i$ from the front of `B`: together, the left half. When is that split correct?',
        'It is correct exactly when `A[i−1] <= B[j]` and `B[j−1] <= A[i]` (with $±∞$ beyond the ends). If `A[i−1] > B[j]`, $i$ is too large; otherwise it is too small. That is monotone in $i$: binary search it over the shorter array.',
      ],
      bruteForce: {
        idea: 'Merge (here: sort the concatenation) and read the middle.',
        code: `def find_median(A, B):
    c = sorted(A + B)
    k = len(c)
    if k % 2:
        return float(c[k // 2])
    return (c[k // 2 - 1] + c[k // 2]) / 2`,
        time: '$O((m + n) log(m + n))$ (a linear merge gives $O(m + n)$)', space: '$O(m + n)$',
      },
      optimized: {
        idea: 'Binary search the number $i$ of elements taken from the shorter array for the left half; $j$ follows. Check the two cross conditions.',
        code: `def find_median(A, B):
    if len(A) > len(B):
        A, B = B, A                      # search over the shorter array
    m, n = len(A), len(B)
    half = (m + n + 1) // 2              # size of the left half
    INF = float("inf")
    lo, hi = 0, m
    while lo <= hi:
        i = (lo + hi) // 2               # elements of A in the left half
        j = half - i                     # elements of B in the left half
        a_left = A[i - 1] if i > 0 else -INF
        a_right = A[i] if i < m else INF
        b_left = B[j - 1] if j > 0 else -INF
        b_right = B[j] if j < n else INF
        if a_left <= b_right and b_left <= a_right:
            if (m + n) % 2:
                return float(max(a_left, b_left))
            return (max(a_left, b_left) + min(a_right, b_right)) / 2
        if a_left > b_right:
            hi = i - 1                   # took too many from A
        else:
            lo = i + 1                   # took too few from A`,
        time: '$O(log min(m, n))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The split.** For $0 ≤ i ≤ m$, let the left half be `A[:i]` plus `B[:j]` with $j = half − i$; swapping so that $m ≤ n$ guarantees $0 ≤ j ≤ n$. Both pieces are sorted, so the left half contains only values at most the right half exactly when `A[i−1] <= B[j]` and `B[j−1] <= A[i]` (the conditions inside each array hold automatically). Then the left half is the $half$ smallest values: its maximum is the median for odd $m + n$, and the average of its maximum and the right half\'s minimum for even $m + n$. The $±∞$ sentinels handle empty pieces.' },
        { t: 'p', text: '**Monotonicity.** As $i$ grows, `A[i−1]` grows and `B[j]` shrinks (since $j$ falls), so "`A[i−1] > B[j]`" (too many from A) is `False` then `True` in $i$; similarly "`B[j−1] > A[i]`" (too few from A) is `True` then `False`. A correct $i$ exists (the true split of the merged array) and lies between the two regions, so each failed check discards every $i$ on its side. The loop is the inclusive search over $0..m$: $O(log m)$ iterations of $O(1)$ work. **Measured check:** brute force and this function agree on 20,000 random pairs, including empty arrays and heavy duplicates.' },
      ],
      tests: [
        { input: 'find_median([1, 3], [2])', expected: '2.0' },
        { input: 'find_median([1, 2], [3, 4])', expected: '2.5' },
        { input: 'find_median([], [1])', expected: '1.0' },
        { input: 'find_median([2], [])', expected: '2.0' },
        { input: 'find_median([1, 2, 3], [4, 5, 6, 7, 8])', expected: '4.5' },
        { input: 'find_median([0, 0], [0, 0])', expected: '0.0' },
        { input: 'find_median([-5, 3, 6, 12, 15], [-12, -10, -6, -3, 4, 10])', expected: '3.0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Linear search** needs no order: best 1, average $(n + 1)/2$ if present, worst $n$. Sorting first pays off after roughly $log n$ lookups (measured: about 25 for $n = 10⁵$); for membership alone, use a set.',
      '**Boundary template:** `first_true(lo, hi, pred)` on a half-open range finds the first index where a monotone predicate becomes `True`, or `hi`. Invariant: `False` on $[L, lo)$, `True` on $[hi, H)$. `hi = mid`, `lo = mid + 1`.',
      '**One predicate per question:** lower bound `a[i] >= x`, upper bound `a[i] > x`; first occurrence, last occurrence (upper − 1), count (upper − lower), floor, ceiling and ranges all follow.',
      '**bisect:** `bisect_left` = lower bound = count of values $< x$; `bisect_right` = upper bound = count $≤ x$. `lo`/`hi` limit the range; `key=` (3.10+) needs the list sorted by that key; `insort` is $O(n)$.',
      '**No sorted array needed**, only a reason to discard half: rotated arrays (compare with `a[hi]`), peaks (compare with `a[mid + 1]`). Duplicates in rotated arrays force $Θ(n)$ in the worst case.',
      '**Search values, not just indices:** integer square roots, exponential search ($O(log p)$), real-valued bisection with a fixed iteration count; this becomes [Binary Search on the Answer](#binary-search-on-answer).',
      '**Optimal:** comparison-based search needs $⌈log₂(n + 1)⌉$ comparisons (decision tree with $n + 1$ leaves).',
      '**Midpoint overflow** in fixed-width languages: use `lo + (hi − lo) / 2`; in JavaScript avoid `(lo + hi) >> 1` for values past $2³¹$.',
    ],
    complexity: [
      { operation: 'linear search', worst: '$Θ(n)$', why: 'Every element may be inspected.' },
      { operation: 'binary search / bisect', worst: '$Θ(log n)$', why: 'Halving $n + 1$ possible answers.' },
      { operation: 'rotated min / search (distinct)', worst: '$Θ(log n)$', why: 'One comparison decides the side.' },
      { operation: 'rotated min with duplicates', worst: '$Θ(n)$', why: 'Ties carry no information.' },
      { operation: 'exponential search', worst: '$O(log p)$', why: 'Doubling, then a short binary search.' },
    ],
    templates: [
      { id: 'tpl-first-true', title: 'First index where a monotone predicate holds', code: `lo, hi = 0, len(a)              # half-open; hi means "none"
while lo < hi:
    mid = (lo + hi) // 2
    if pred(mid):                # e.g. a[mid] >= x
        hi = mid
    else:
        lo = mid + 1
# lo is the first index with pred True, or len(a)` },
      { id: 'tpl-bisect', title: 'Counts and ranges with bisect', code: `import bisect
lower = bisect.bisect_left(a, x)        # values < x
upper = bisect.bisect_right(a, x)       # values <= x
count = upper - lower
floor_i = upper - 1                     # largest index with a[i] <= x (if >= 0)
ceil_i = lower                          # smallest index with a[i] >= x (if < len(a))` },
      { id: 'tpl-rotated', title: 'Minimum of a rotated array', code: `lo, hi = 0, len(a) - 1
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] > a[hi]:
        lo = mid + 1
    elif a[mid] < a[hi]:
        hi = mid
    else:
        hi -= 1                  # duplicates only
# a[lo] is the minimum` },
    ],
  },

  flashcards: [
    { id: 'fc-linear', front: 'Linear search: best, average, worst?', back: '1, $(n + 1)/2$ (present, uniform), $n$. Needs no order.' },
    { id: 'fc-breakeven', front: 'When does sorting before searching pay?', back: 'After roughly $log n$ lookups ($n log n$ once vs $n$ per scan). Measured ≈ 25 for $n = 10⁵$.' },
    { id: 'fc-template', front: 'The boundary template?', back: '`lo, hi = 0, n`; `while lo < hi`: `mid = (lo + hi) // 2`; `hi = mid` if `pred(mid)` else `lo = mid + 1`. Returns the first True, or `n`.' },
    { id: 'fc-invariant', front: 'Invariant of first_true?', back: '`pred` is False on $[L, lo)$ and True on $[hi, H)$.' },
    { id: 'fc-bounds', front: 'Lower vs upper bound?', back: 'Lower: first `a[i] >= x` (count of $< x$). Upper: first `a[i] > x` (count of $≤ x$).' },
    { id: 'fc-last', front: 'Last occurrence of x?', back: 'Upper bound − 1, if that index is ≥ 0 and holds `x`.' },
    { id: 'fc-bisect-key', front: '`bisect` with `key=`?', back: 'Python 3.10+. The key applies to list elements; `x` is already a key; the list must be sorted by that key.' },
    { id: 'fc-rotated', front: 'Minimum of a rotated array: which comparison?', back: '`a[mid] > a[hi]` → `lo = mid + 1`; else `hi = mid`. Ties (duplicates) → `hi -= 1`, worst $Θ(n)$.' },
    { id: 'fc-peak', front: 'Why does peak finding work unsorted?', back: 'Invariant on the range ends: left end rises from its neighbour, right end falls to its neighbour.' },
    { id: 'fc-exp', front: 'Exponential search?', back: 'Probe 1, 2, 4, … until `a[b] >= x`, then binary search in $(b/2, b]$: $O(log p)$.' },
    { id: 'fc-lower', front: 'Lower bound for comparison search?', back: '$⌈log₂(n + 1)⌉$: $n + 1$ answers need a decision tree of that height.' },
    { id: 'fc-overflow', front: 'Safe midpoint in Java/C/Go/JS?', back: '`lo + (hi - lo) / 2`; in JS `Math.floor((lo + hi) / 2)`, never `(lo + hi) >> 1` past $2³¹$.' },
    { id: 'fc-float', front: 'Real-valued bisection: loop condition?', back: 'A fixed number of iterations (60–100), not `while hi - lo > eps`.' },
  ],
};
