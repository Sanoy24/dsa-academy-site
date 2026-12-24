// Chapter 29 · Sorting Fundamentals. Data only (schema v1): no functions in the exported data, no markup.
// Chapter 9 (python-toolkit) already taught sorted/sort/key/reverse and multi-criteria sorting as usage;
// this chapter is the theory: specification, orders, properties, inversions, the lower bound, Timsort.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

// Decision tree for sorting three items a, b, c. Left child = "yes", right child = "no".
const DT = {
  kind: 'tree', root: 'ab', highlight: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'], nodes: [
    { id: 'ab', label: 'a<b', children: ['bc', 'ac2'] },
    { id: 'bc', label: 'b<c', children: ['l1', 'ac'] },
    { id: 'ac', label: 'a<c', children: ['l2', 'l3'] },
    { id: 'ac2', label: 'a<c', children: ['l4', 'bc2'] },
    { id: 'bc2', label: 'b<c', children: ['l5', 'l6'] },
    { id: 'l1', label: 'abc' }, { id: 'l2', label: 'acb' }, { id: 'l3', label: 'cab' },
    { id: 'l4', label: 'bac' }, { id: 'l5', label: 'bca' }, { id: 'l6', label: 'cba' },
  ],
};

export default {
  schemaVersion: 1,
  id: 'sorting-fundamentals',

  // A — objectives
  objectives: [
    'State the sorting problem precisely (the output is an ordered **permutation** of the input) and write a checker that catches both ways a sort can be wrong.',
    'Explain what a comparison must satisfy for sorting to be well defined, and see what breaks when it does not (NaN, inconsistent comparators).',
    'Define stability, in-place, adaptive and online, classify the standard algorithms by them, and use stability to sort by several keys.',
    'Use inversions to measure disorder, prove that sorting by adjacent swaps needs exactly as many swaps as there are inversions, and that a random permutation has $n(n − 1)/4$ on average.',
    'Prove that every comparison sort needs $⌈log₂ n!⌉ = Θ(n log n)$ comparisons in the worst case (and on average), and explain why counting sort does not contradict it.',
    'Describe how Python\'s Timsort exploits existing order, use `key=` and `cmp_to_key` correctly, and recognise "sort first" as a problem-solving pattern.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'arrays': 'You need in-place operations on lists (swaps, reads and writes by index) and the cost of shifting elements.',
    'asymptotic-notation': 'You need $O$, $Ω$ and $Θ$, worst versus average case, and the growth order $n < n log n < n²$. The lower-bound proof uses $log₂$ of a product.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A librarian receives a cart of returned books and has to shelve them in call-number order. Some carts arrive almost in order, because people returned a whole series together. Some arrive completely shuffled. Two copies of the same book may come back, and it does not matter which copy goes first, unless the library also tracks which copy was returned earlier. And if the call-number system were inconsistent (book A before B, B before C, but C before A), no shelf order could satisfy it at all.' },
    { t: 'p', text: 'Those are the questions of this chapter: what exactly "sorted" means, what a comparison must guarantee, which properties of a sorting algorithm matter (keeping equal items in their original order, using extra memory, running faster on nearly sorted input), and how fast sorting can possibly be. The answer to the last one is a theorem: any method that only compares items needs about $n log₂ n$ comparisons. The next chapters build the algorithms; this one sets the rules they are measured by.' },
    { t: 'predict', prompt: 'Any algorithm that sorts by comparing pairs of items must be able to produce every possible ordering of the input. How many different orderings are there of 10 distinct items?', accept: ['3628800', '3,628,800', '10!'], placeholder: 'a number', explain: '**10! = 3,628,800.** Each comparison has two outcomes, so $k$ comparisons can tell apart at most $2ᵏ$ cases. Since $2²¹ = 2,097,152 < 3,628,800 ≤ 2²² $, some input forces at least **22** comparisons, whatever the algorithm. That counting argument is the whole lower-bound proof.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'problem', title: 'The sorting problem, precisely', label: 'essential',
      blocks: [
        { t: 'p', text: '**Input:** a sequence $a₀, a₁, …, aₙ₋₁$ of items and a way to order them. **Output:** a sequence $b₀, …, bₙ₋₁$ that is (1) **in order**, $b₀ ≤ b₁ ≤ … ≤ bₙ₋₁$, and (2) a **permutation** of the input: the same items, each as many times as it appeared. Both conditions are needed.' },
        { t: 'callout', tone: 'counterexample', title: 'Sorted is not enough', blocks: [
          { t: 'p', text: 'A "sort" that returns `[1, 1, 1]` for input `[3, 1, 2]` produces an ordered list, and so does one that returns `[]`. A sort that loses or duplicates an element during swapping is a classic bug that an "is it ascending?" check alone never catches. A correct checker tests order **and** compares the multisets (`Counter(a) == Counter(b)`), as in listing 1.' },
        ] },
        { t: 'p', text: 'Sorting is the most used algorithmic building block there is, because order makes other problems easy: binary search needs it ([Linear and Binary Search](#binary-search)); duplicates become neighbours; the closest pair of numbers is an adjacent pair; the median is the middle element; intervals can be merged in one sweep; two sorted lists merge in linear time. Many interview solutions begin with "sort the input", turning an $O(n²)$ pairwise search into $O(n log n)$ plus a linear pass.' },
      ],
    },
    {
      id: 'order', title: 'What a comparison must guarantee', label: 'essential',
      blocks: [
        { t: 'p', text: 'A sort only ever asks "is $x$ less than $y$?". For the answers to describe a single order, the relation `<` must be a **strict weak order**:' },
        { t: 'list', items: [
          '**Irreflexive:** $x < x$ is never true.',
          '**Transitive:** $x < y$ and $y < z$ imply $x < z$.',
          '**Transitive incomparability:** if neither $x < y$ nor $y < x$ (call them **equivalent**, "tied"), and $y$ and $z$ are tied, then $x$ and $z$ are tied.',
        ] },
        { t: 'p', text: 'Numbers, strings (by code point), and tuples of those (element by element) all qualify. Ordering records by a **key** (by age, by length) qualifies too: records with the same key are tied but need not be equal. Ties are why sorted output is not unique, and why stability matters (next section).' },
        { t: 'callout', tone: 'warning', title: 'NaN breaks sorting silently', blocks: [
          { t: 'p', text: 'Every comparison with `float("nan")` is `False`, so NaN is "tied" with everything, and tied-ness stops being transitive (3 is tied with NaN, NaN with 1, but 3 and 1 are not tied). **Measured:** `sorted([3, nan, 1, 2])` returns `[3, nan, 1, 2]` unchanged, and `sorted([3, 1, nan, 2])` returns `[1, nan, 2, 3]`. No error is raised. (Python\'s sort scans for an existing ascending run first; "is the next item smaller than the previous one?" is false at every step of the first list, so it looks already sorted.) Remove NaNs, or sort with a key that places them explicitly, such as `key=lambda x: (x != x, x)`.' },
        ] },
        { t: 'p', text: 'A hand-written **comparator** `cmp(x, y)` (negative, zero or positive, wrapped with `functools.cmp_to_key`) must satisfy the same rules. "Usually right" comparators, such as "x before y if x is within 0.1 of y", are not transitive, and the result depends on the input order. When you design a comparator, prove it comes from a key or check transitivity (practice problem 3 does this for "largest number").' },
      ],
    },
    {
      id: 'properties', title: 'Stable, in-place, adaptive, online', label: 'essential',
      blocks: [
        { t: 'p', text: 'Running time is only one way sorting algorithms differ. Four properties decide which one fits a job.' },
        { t: 'list', items: [
          '**Stable:** items with equal keys keep their original relative order. Sorting cards by number, `3♠ 1♥ 3♥ 2♣` becomes `1♥ 2♣ 3♠ 3♥` with a stable sort; an unstable sort may give `3♥ 3♠`.',
          '**In place:** uses $O(1)$ extra memory besides the input (some authors allow $O(log n)$ for a recursion stack).',
          '**Adaptive:** runs faster when the input is already partly sorted, for example in $O(n)$ on sorted input.',
          '**Online:** can sort items as they arrive, keeping a sorted prefix, without seeing the whole input first.',
        ] },
        { t: 'figure', diagram: A(['3♠', '1♥', '3♥', '2♣']), caption: 'Input: four cards, sorted by number only.' },
        { t: 'figure', diagram: A(['1♥', '2♣', '3♠', '3♥'], [2, 3]), caption: 'A **stable** sort keeps 3♠ before 3♥, as in the input. Swapping them would still be "sorted by number", but not stable.' },
        { t: 'p', text: '**Why stability matters: sorting by several keys.** To sort students by grade, and by name within each grade, sort by name first, then **stably** by grade. The second sort only reorders students with different grades, so within a grade the name order from the first pass survives. In general, sort by the least important key first and the most important last. (A tuple key `(grade, name)` in one sort does the same; stability is what makes the multi-pass method and radix sort ([Counting, Radix and Bucket Sort](#linear-time-sorts)) work.)' },
        { t: 'table', head: ['Algorithm', 'Worst', 'Best', 'Stable', 'In place', 'Adaptive'], rows: [
          ['selection sort', '$Θ(n²)$', '$Θ(n²)$', 'no (array version)', 'yes', 'no'],
          ['insertion sort', '$Θ(n²)$', '$Θ(n)$', 'yes', 'yes', 'yes: $Θ(n + inversions)$; also online'],
          ['bubble sort (early exit)', '$Θ(n²)$', '$Θ(n)$', 'yes', 'yes', 'yes'],
          ['merge sort', '$Θ(n log n)$', '$Θ(n log n)$', 'yes', 'no: $Θ(n)$ extra', 'no'],
          ['quick sort', '$Θ(n²)$, expected $Θ(n log n)$', '$Θ(n log n)$', 'no', 'yes, $O(log n)$ stack', 'no'],
          ['heap sort', '$Θ(n log n)$', '$Θ(n log n)$ (distinct keys)', 'no', 'yes, $O(1)$', 'no'],
          ['counting / radix sort', '$Θ(n + k)$ / $Θ(d(n + b))$', 'same', 'yes', 'no', 'no'],
          ['Timsort (Python, Java objects)', '$Θ(n log n)$', '$Θ(n)$', 'yes', 'no: up to $n/2$ extra', 'yes'],
        ], caption: 'A preview of Part III. Each row is proved in its own chapter: [Bubble, Selection and Insertion Sort](#elementary-sorts), [Merge Sort](#merge-sort), [Quick Sort and Quickselect](#quick-sort), [Heap Sort](#heap-sort), [Counting, Radix and Bucket Sort](#linear-time-sorts).' },
        { t: 'p', text: 'Any sort can be made stable by sorting `(key, original_index)` pairs: ties on the key are broken by the index, so equal keys keep their input order. It costs $O(n)$ extra memory.' },
      ],
    },
    {
      id: 'inversions', title: 'Inversions: how unsorted is a list?', label: 'essential',
      blocks: [
        { t: 'p', text: 'An **inversion** is a pair of positions $i < j$ with $a[i] > a[j]$: two items in the wrong order relative to each other. A sorted list has 0 inversions; a list in strictly decreasing order has all $n(n − 1)/2$ pairs inverted. `[3, 1, 2]` has two: (3, 1) and (3, 2). The inversion count measures how far a list is from sorted, and it controls the running time of the simplest sorts.' },
        { t: 'figure', diagram: A([3, 1, 2], [0]), caption: '`[3, 1, 2]`: 3 forms an inversion with both later items. Equal items never form an inversion (the definition uses $>$, not $≥$).' },
        { t: 'callout', tone: 'proof', title: 'Adjacent swaps remove exactly one inversion each', blocks: [
          { t: 'p', text: 'Swap two **neighbours** $a[i]$ and $a[i + 1]$ with $a[i] > a[i + 1]$. Every pair other than these two keeps its relative order (any third item stays on the same side of both), so its inversion status is unchanged. The pair itself goes from inverted to not inverted. So the count drops by exactly 1. A sorted list has 0 inversions, so **any algorithm that only swaps adjacent items needs at least as many swaps as the input has inversions**, and insertion sort and bubble sort use exactly that many.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'A random permutation has n(n − 1)/4 inversions on average', blocks: [
          { t: 'p', text: 'Pair each permutation of $n$ distinct items with its **reverse**. Each of the $n(n − 1)/2$ position pairs is inverted in exactly one of the two (reversal flips the relative order of every pair). So the two inversion counts add up to $n(n − 1)/2$, and averaging over all pairs of permutations gives $n(n − 1)/4$. (Checked for $n = 6$: the 720 permutations average 7.5 inversions, and $6 · 5/4 = 7.5$.) **Consequence:** adjacent-swap sorts take $Θ(n²)$ swaps not only in the worst case but **on average**. To beat $n²$, a sort must move items far in one step, which is what merge sort, quick sort and heap sort do.' },
        ] },
        { t: 'p', text: 'Counting inversions directly takes $O(n²)$; a modified merge sort counts them in $O(n log n)$ ([Merge Sort](#merge-sort)). The count of inversions between two rankings is also a standard measure of how much they disagree (Kendall\'s tau distance).' },
      ],
    },
    {
      id: 'lower-bound', title: 'Why comparison sorting needs n log n', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **comparison sort** learns about the input only by comparing two items at a time. Merge sort, quick sort, heap sort, insertion sort and Timsort are all comparison sorts. Every such algorithm can be drawn as a **decision tree**: each internal node is a comparison, its two children are the two outcomes, and each leaf is the final arrangement the algorithm outputs on the inputs that reach it.' },
        { t: 'figure', diagram: DT, caption: 'A decision tree that sorts three items $a, b, c$ (left branch: yes; right branch: no). Ringed leaves are the six possible output orders, so some input needs 3 comparisons. The run on $b < a$ and $a < c$ stops after two comparisons with "bac".' },
        { t: 'callout', tone: 'proof', title: 'Every comparison sort makes at least ⌈log₂ n!⌉ comparisons in the worst case', blocks: [
          { t: 'p', text: 'Take inputs that are the $n!$ orderings of $n$ distinct items. Each needs a different rearrangement to become sorted, so they must end at different leaves: the tree has at least $n!$ leaves. A binary tree of height $h$ has at most $2ʰ$ leaves, so $2ʰ ≥ n!$, that is $h ≥ ⌈log₂ n!⌉$. The height is the worst-case number of comparisons. ∎' },
          { t: 'p', text: '**How big is $log₂ n!$?** Upper: $n! ≤ nⁿ$, so $log₂ n! ≤ n log₂ n$. Lower: the largest $n/2$ factors of $n!$ are each at least $n/2$, so $n! ≥ (n/2)^(n/2)$ and $log₂ n! ≥ (n/2) log₂(n/2)$, which is at least $(n/4) log₂ n$ for $n ≥ 4$. Hence $log₂ n! = Θ(n log n)$. (Stirling\'s formula gives the sharper $log₂ n! = n log₂ n − 1.4427n + O(log n)$.)' },
        ] },
        { t: 'table', head: ['$n$', '$⌈log₂ n!⌉$', '$n log₂ n$', 'Timsort, measured'], rows: [
          ['10', '22', '33', ''],
          ['1,000', '8,530', '9,966', '8,650 on a random permutation'],
          ['1,000,000', '18,488,885', '19,931,569', ''],
        ], caption: 'The bound is not just asymptotic: on 1,000 random items, Python\'s sort used only 1.4% more comparisons than the theoretical minimum.' },
        { t: 'list', items: [
          '**The average case is also $Ω(n log n)$.** In a binary tree with $N$ leaves at depths $d₁, …, d_N$, the leaves satisfy $Σ 2^(−dᵢ) ≤ 1$ (each leaf "uses up" a $2^(−d)$ share of the root). By the AM–GM inequality, $2^(−average depth) ≤ (1/N) Σ 2^(−dᵢ) ≤ 1/N$, so the average depth is at least $log₂ N = log₂ n!$. [Advanced]',
          '**What the bound does not cover.** It is about comparisons. Counting sort and radix sort look at the digits of keys and use them as array indices, so they are not comparison sorts and can run in $O(n)$ when keys are small integers ([Counting, Radix and Bucket Sort](#linear-time-sorts)).',
          '**Exact optimum.** The bound is not always achievable: for 12 items it says 29 comparisons, but the true minimum is 30 (proved by exhaustive search in 1965). [Advanced]',
        ] },
      ],
    },
    {
      id: 'python', title: 'How Python sorts: Timsort', label: 'essential',
      blocks: [
        { t: 'p', text: '`sorted` and `list.sort` use **Timsort** (Tim Peters, 2002), a merge sort that exploits order already present in real data. Since Python 3.11 its merge policy is the one from **Powersort**, which keeps the same guarantees and merges more evenly.' },
        { t: 'list', items: [
          '**Runs.** It scans for **natural runs**: maximal non-decreasing stretches, or strictly decreasing ones, which it reverses in place. Only *strictly* decreasing runs are reversed, so equal items never swap order: that keeps the sort stable.',
          '**Minimum run length.** Short runs are extended to a length between 32 and 64 (`minrun`) with binary insertion sort, which is fast on small pieces.',
          '**Merging.** Runs go on a stack and are merged with neighbours under rules that keep the stack balanced, giving $O(n log n)$ in the worst case. A merge needs temporary space for the smaller of the two runs: up to $n/2$ items.',
          '**Galloping.** When one run wins many comparisons in a row, the merge switches to exponential search to find how many items to copy at once ([Linear and Binary Search](#binary-search)): long blocks are moved with $O(log)$ comparisons instead of one each.',
        ] },
        { t: 'p', text: '**Measured** (CPython 3.13, $n = 10⁶$ floats): random order 0.55 s, already sorted 0.062 s, reversed 0.068 s, only four distinct values 0.13 s. On $n = 1000$, counting comparisons: sorted, reversed and all-equal input each took exactly **999** comparisons (one run, found in $n − 1$ steps); ten ascending runs took 4,398; a random permutation 8,650.' },
        { t: 'p', text: '**Keys and comparators.** `key=f` calls `f` **once per item** and sorts by the results, so an expensive key costs $n$ calls, not $n log n$. `functools.cmp_to_key(cmp)` wraps an old-style comparator; it is called on every comparison and runs as Python code. **Measured** for $10⁵$ integers in descending order: `reverse=True` 0.044 s, `key=lambda x: -x` 0.071 s, a `cmp_to_key` comparator 0.48 s. Prefer `reverse`, then a key; use a comparator only when the order is not expressible as a key (or when deriving the key is harder than comparing pairs).' },
      ],
    },
    {
      id: 'languages', title: 'Sorting in other languages', label: 'essential',
      blocks: [
        { t: 'p', text: 'The same ideas, different defaults. Knowing them prevents two famous bugs: an unstable sort where stability was assumed, and JavaScript\'s default order.' },
        { t: 'code', lang: 'typescript', code: `const xs = [10, 9, 1, 100];
xs.sort();                    // [1, 10, 100, 9]: compares as strings!
xs.sort((a, b) => a - b);     // [1, 9, 10, 100]: numeric comparator
// Array.prototype.sort is stable (guaranteed since ES2019).`, caption: 'Measured in Node. Without a comparator, JavaScript converts items to strings and compares those, so "100" < "9".' },
        { t: 'table', head: ['Language', 'Default sort', 'Stable?', 'Stable option'], rows: [
          ['Python', '`sorted`, `list.sort`: Timsort / Powersort', 'yes', '(always)'],
          ['Java', '`Arrays.sort`: dual-pivot quicksort for primitives, TimSort for objects', 'objects yes; primitives no (unobservable)', '`Collections.sort`, `List.sort`'],
          ['C++', '`std::sort`: introsort', 'no', '`std::stable_sort`'],
          ['Go', '`sort.Slice`, `slices.Sort`: pattern-defeating quicksort', 'no', '`sort.SliceStable`, `slices.SortStableFunc`'],
          ['JavaScript', '`Array.prototype.sort`', 'yes (since ES2019)', '(always); give a comparator for numbers'],
        ], caption: 'For primitive values, stability cannot be observed (equal numbers are indistinguishable), so Java uses a faster unstable sort for them.' },
      ],
    },
    {
      id: 'sort-first', title: 'The "sort first" pattern', label: 'essential',
      blocks: [
        { t: 'p', text: 'When a problem talks about pairs, neighbours, duplicates, overlaps or "the $k$-th", ask whether it becomes easy on sorted data. Typical transformations:' },
        { t: 'table', head: ['Problem', 'After sorting', 'Cost'], rows: [
          ['any duplicate?', 'duplicates are adjacent: one pass', '$O(n log n)$ (a set gives $O(n)$ average)'],
          ['closest pair of numbers', 'the closest pair is adjacent', '$O(n log n)$, against $O(n²)$ pairs'],
          ['pair with sum $t$', 'two pointers from both ends ([Two Pointers](#two-pointers))', '$O(n log n)$'],
          ['merge overlapping intervals', 'sort by start, one sweep ([Intervals](#intervals))', '$O(n log n)$'],
          ['group anagrams', 'sort each word\'s letters as a canonical key', '$O(Σ L log L)$'],
          ['greedy scheduling', 'process by deadline or end time ([Greedy Algorithms](#greedy))', '$O(n log n)$'],
        ] },
        { t: 'p', text: 'Two cautions. Sorting destroys the original positions; if you need them, sort indices (`sorted(range(n), key=a.__getitem__)`) or `(value, index)` pairs. And sorting is overkill when only a few extremes are needed: the $k$ smallest take $O(n log k)$ with a heap ([Heaps and Priority Queues](#heaps)), the $k$-th smallest expected $O(n)$ with quickselect ([Quick Sort and Quickselect](#quick-sort)).' },
      ],
    },
    {
      id: 'beyond', title: 'External sorting and sorting at scale', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**External sorting.** Data larger than memory is sorted in two phases: read chunks that fit in memory, sort each, write them out as sorted runs; then merge all runs with a $k$-way merge using a heap of their current heads ([Heaps and Priority Queues](#heaps)). The cost is dominated by disk passes, so large $k$ (few passes) wins. Databases and the Unix `sort` command work this way.',
          '**Sorting networks** fix the sequence of compare-and-swap operations in advance, independent of the data, which suits hardware and SIMD instructions. Practical libraries (for example, recent C++ standard library implementations) use small networks for tiny subarrays.',
          '**Parallel sorting** splits the data, sorts pieces on separate cores, and merges; sample sort chooses splitters so the pieces are balanced.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'sorting', state: { mode: 'selection' }, caption: 'Six sorting algorithms on the same input. The last step lists how many comparisons each one needed; try your own array and predict the order first.' },
    { diagram: DT, caption: 'The decision tree for sorting three items: 6 leaves (one per ordering) force height $⌈log₂ 6⌉ = 3$.' },
    { diagram: A(['1♥', '2♣', '3♠', '3♥'], [2, 3]), caption: 'Stable sort of `3♠ 1♥ 3♥ 2♣` by number: the two 3s keep their input order.' },
    { diagram: A([5, 4, 3, 2, 1]), caption: 'A strictly decreasing list: every one of the $5 · 4/2 = 10$ pairs is an inversion, the most possible. Adjacent-swap sorts need 10 swaps here; Timsort reverses it in one pass.' },
  ],

  // F — code
  code: [
    {
      id: 'checker', title: 'A correct sort checker, and a stress test',
      code: `import random
from collections import Counter

def is_sorted(b):
    return all(b[i] <= b[i + 1] for i in range(len(b) - 1))

def is_correct_sort(a, b):
    """b is a correct sort of a: in order AND the same multiset."""
    return is_sorted(b) and Counter(a) == Counter(b)

def buggy_sort(a):
    """Looks right, but loses an item when the first two are equal."""
    b = sorted(set(a[:2])) + sorted(a[2:])
    return sorted(b)

def stress(sort_fn, trials=2000):
    for _ in range(trials):
        a = [random.randint(0, 3) for _ in range(random.randint(0, 6))]
        if not is_correct_sort(a, sort_fn(a)):
            return a                     # a counterexample
    return None

random.seed(0)
print(is_correct_sort([3, 1, 2], [1, 2, 3]), is_correct_sort([3, 1, 2], [1, 1, 1]))  # True False
print(stress(sorted), stress(buggy_sort) is not None)                               # None True`,
      walkthrough: [
        { lines: [4, 5], text: 'Order check: every adjacent pair is in order. By transitivity this implies the whole list is in order, so $n − 1$ comparisons suffice.' },
        { lines: [7, 9], text: 'The permutation check compares the multisets of items. `Counter` counts each value: $O(n)$ on average. Without it, `[1, 1, 1]` would pass as a sort of `[3, 1, 2]`.' },
        { lines: [11, 14], text: 'A plausible-looking bug: deduplicating a piece of the input. Every output is ascending, so an order check alone would never catch it.' },
        { lines: [16, 21], text: 'Stress testing (Chapter 5): many small random inputs with **few distinct values**, so duplicates (where this bug lives) appear often. Returns the first failing input.' },
        { lines: [23, 25], text: 'The checker accepts the real sort and rejects `[1, 1, 1]`; the stress test finds a counterexample for the buggy sort and none for `sorted`.' },
      ],
      tests: [
        { input: 'is_correct_sort([], [])', expected: 'True' },
        { input: 'is_correct_sort([2, 1], [1, 2, 2])', expected: 'False' },
        { input: 'is_sorted([1, 1, 2])', expected: 'True' },
        { input: 'buggy_sort([4, 4, 1])', expected: '[1, 4]' },
      ],
    },
    {
      id: 'keys', title: 'Keys, stability and comparators',
      code: `from functools import cmp_to_key

students = [("ana", "B"), ("bo", "A"), ("cy", "B"), ("di", "A"), ("ed", "C")]

# Stability: equal grades keep their input order
print(sorted(students, key=lambda s: s[1]))
# [('bo', 'A'), ('di', 'A'), ('ana', 'B'), ('cy', 'B'), ('ed', 'C')]

# Two keys by two stable passes: least important key first
by_name_desc = sorted(students, key=lambda s: s[0], reverse=True)
print([s[0] for s in sorted(by_name_desc, key=lambda s: s[1])])
# ['di', 'bo', 'cy', 'ana', 'ed']: grade ascending, name descending

# The same order with one tuple key is impossible directly (strings
# cannot be negated), so two passes or a comparator are the tools.
def cmp(x, y):
    if x[1] != y[1]:
        return -1 if x[1] < y[1] else 1      # grade ascending
    return -1 if x[0] > y[0] else (1 if x[0] < y[0] else 0)  # name descending
print([s[0] for s in sorted(students, key=cmp_to_key(cmp))])
# ['di', 'bo', 'cy', 'ana', 'ed']

# Making ties explicit: sort indices, keep positions
a = [30, 10, 20, 10]
order = sorted(range(len(a)), key=lambda i: a[i])
print(order)                                  # [1, 3, 2, 0]`,
      walkthrough: [
        { lines: [3, 7], text: 'Sorting by grade alone. bo and di (both A) appear in input order, as do ana and cy (both B): that is stability, guaranteed by Python.' },
        { lines: [9, 12], text: 'Grade ascending, name **descending**: first sort by the secondary key (name, reversed), then stably by the primary key (grade). The second pass reorders only students with different grades. `reverse=True` keeps stability too: it is not "sort then reverse".' },
        { lines: [14, 20], text: 'When the mix of directions cannot be expressed as one key, a three-way comparator does it in one pass. It must be consistent (a strict weak order): here it is the lexicographic combination of two orders, which is.' },
        { lines: [23, 26], text: 'Sorting **indices** by value keeps the original positions available. The two 10s (positions 1 and 3) stay in index order because the sort is stable.' },
      ],
      tests: [
        { input: 'sorted([("x", 2), ("y", 1), ("z", 2)], key=lambda p: p[1])', expected: "[('y', 1), ('x', 2), ('z', 2)]" },
        { input: 'sorted(["bb", "a", "ccc", "dd"], key=len)', expected: "['a', 'bb', 'dd', 'ccc']" },
        { input: 'sorted(students, key=cmp_to_key(cmp)) == sorted(by_name_desc, key=lambda s: s[1])', expected: 'True' },
      ],
    },
    {
      id: 'inversions', title: 'Inversions and adjacent swaps',
      code: `import itertools

def inversions(a):
    """Number of pairs i < j with a[i] > a[j]. O(n^2)."""
    n = len(a)
    return sum(1 for i in range(n) for j in range(i + 1, n) if a[i] > a[j])

def adjacent_swap_sort(a):
    """Sort a copy using only swaps of neighbours; return (result, swaps)."""
    a, swaps = list(a), 0
    for i in range(1, len(a)):
        j = i
        while j > 0 and a[j - 1] > a[j]:      # move a[i] left past larger items
            a[j - 1], a[j] = a[j], a[j - 1]
            swaps += 1
            j -= 1
    return a, swaps

print(inversions([3, 1, 2]), adjacent_swap_sort([3, 1, 2]))   # 2 ([1, 2, 3], 2)
print(inversions([5, 4, 3, 2, 1]), inversions([1, 1, 1]))      # 10 0

n = 6
perms = list(itertools.permutations(range(n)))
print(sum(map(inversions, perms)) / len(perms), n * (n - 1) / 4)   # 7.5 7.5`,
      walkthrough: [
        { lines: [3, 6], text: 'The definition, directly: check every pair. $n(n − 1)/2$ comparisons. Equal items are not inversions because the test is strict.' },
        { lines: [8, 17], text: 'Each new item moves left by swapping with larger neighbours (this is insertion sort, studied in the next chapter). Each swap fixes exactly one inverted pair and creates none, so `swaps` ends equal to the inversion count.' },
        { lines: [19, 20], text: '`[3, 1, 2]` has 2 inversions and needs 2 adjacent swaps. A decreasing list of 5 has all $5 · 4/2 = 10$.' },
        { lines: [22, 24], text: 'Average over all $6! = 720$ permutations: exactly $n(n − 1)/4$, as the reversal-pairing proof predicts.' },
      ],
      tests: [
        { input: 'all(adjacent_swap_sort(p)[1] == inversions(p) for p in itertools.permutations([1, 2, 2, 3, 4]))', expected: 'True' },
        { input: 'inversions([])', expected: '0' },
        { input: 'adjacent_swap_sort([2, 1, 2, 1])', expected: '([1, 1, 2, 2], 3)' },
      ],
    },
    {
      id: 'counting', title: 'Counting comparisons against the lower bound',
      code: `import math
import random

class Counted:
    """A value that counts how often it is compared."""
    comparisons = 0

    def __init__(self, v):
        self.v = v

    def __lt__(self, other):
        Counted.comparisons += 1
        return self.v < other.v

def comparisons_to_sort(values):
    Counted.comparisons = 0
    sorted(Counted(v) for v in values)
    return Counted.comparisons

def lower_bound(n):
    """ceil(log2(n!)), computed exactly with integers."""
    return (math.factorial(n) - 1).bit_length()

n = 1000
random.seed(5)
shuffled = list(range(n))
random.shuffle(shuffled)
print(lower_bound(n), round(n * math.log2(n)))           # 8530 9966
print(comparisons_to_sort(range(n)), comparisons_to_sort(range(n, 0, -1)))   # 999 999
print(comparisons_to_sort(shuffled))                      # 8650
print([lower_bound(k) for k in [2, 3, 4, 5, 10, 12]])     # [1, 3, 5, 7, 22, 29]`,
      walkthrough: [
        { lines: [4, 13], text: 'Python\'s sort only uses `<`, so wrapping values in a class whose `__lt__` increments a counter counts every comparison exactly.' },
        { lines: [20, 22], text: '$⌈log₂ m⌉$ for an integer $m ≥ 1$ is the bit length of $m − 1$: no floating point, so the bound is exact even for huge $n!$.' },
        { lines: [24, 30], text: 'On already sorted or strictly decreasing input, Timsort finds one run with $n − 1$ comparisons and stops (reversing costs no comparisons). On a random permutation it uses 8,650, just 1.4% above the minimum possible 8,530.' },
        { lines: [31, 31], text: 'The bound for small $n$: 3 items need 3 comparisons, as the decision-tree figure shows; 12 items need at least 29 (the true optimum is 30).' },
      ],
      tests: [
        { input: 'lower_bound(1)', expected: '0' },
        { input: 'lower_bound(n) <= comparisons_to_sort(shuffled) < round(n * math.log2(n))', expected: 'True' },
        { input: 'comparisons_to_sort([7] * 100)', expected: '99' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'any comparison sort, worst case', worst: '$Ω(n log n)$: at least $⌈log₂ n!⌉$ comparisons', why: 'A decision tree with $n!$ leaves has height at least $log₂ n!$, and $log₂ n! = Θ(n log n)$.' },
      { operation: 'any comparison sort, average case', average: '$Ω(n log n)$', why: 'The average leaf depth of a binary tree with $N$ leaves is at least $log₂ N$ (Kraft inequality and AM–GM).' },
      { operation: 'sorting by adjacent swaps', best: '$Θ(n)$ checks, 0 swaps (sorted)', average: '$n(n − 1)/4$ swaps', worst: '$n(n − 1)/2$ swaps', space: '$O(1)$', why: 'Each adjacent swap removes exactly one inversion; random permutations average $n(n − 1)/4$ inversions (reversal pairing).' },
      { operation: 'Python `sorted` / `list.sort`', best: '$Θ(n)$ (one run)', average: '$Θ(n log n)$', worst: '$Θ(n log n)$', space: '$O(n)$: up to $n/2$ for merging, $n$ for `sorted`\'s copy', why: 'Run detection is $n − 1$ comparisons; balanced merging of runs is $O(n log n)$. Measured: 999 comparisons on sorted 1,000 items, 8,650 on random.' },
      { operation: '`key=f` overhead', worst: '$n$ calls of `f`', space: '$O(n)$ keys', why: 'Keys are computed once per item and stored, not recomputed per comparison.' },
      { operation: '`cmp_to_key(cmp)` overhead', worst: '$Θ(n log n)$ Python calls', space: '$O(n)$ wrappers', why: 'The comparator runs on every comparison: measured 6.7 times slower than a key for $10⁵$ integers.' },
      { operation: 'checking a sort', worst: '$O(n)$ average', space: '$O(n)$', why: '$n − 1$ adjacent comparisons plus a `Counter` comparison of the multisets.' },
      { operation: 'counting inversions', worst: '$O(n²)$ directly; $O(n log n)$ with merge sort', space: '$O(1)$ / $O(n)$', why: 'All pairs, or count cross-inversions while merging (Merge Sort chapter).' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The lower bound counts comparisons, and Timsort comes within a few percent of it on random data. Real running time also depends on data movement and on the cost of a comparison: comparing Python objects goes through `__lt__`, which is why `sorted` on $10⁶$ random floats takes 0.55 s while the 0.062 s for sorted input is almost all scanning. A non-comparison sort beats $n log n$ only when keys are small integers or fixed-length digit strings.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Which outputs are correct sorts?', level: 'beginner',
      problem: [{ t: 'p', text: 'The input is `[3, 1, 3, 2]`. Which of these outputs are correct sorts: (a) `[1, 2, 3, 3]`, (b) `[1, 2, 3]`, (c) `[1, 3, 2, 3]`, (d) `[1, 2, 3, 3, 3]`?' }],
      steps: [
        { text: '**(a)** In order (1 ≤ 2 ≤ 3 ≤ 3) and the same multiset {1, 2, 3, 3}: correct.', state: A([1, 2, 3, 3]) },
        { text: '**(b)** In order, but one 3 is missing: wrong. An "is it ascending?" check would accept it.' },
        { text: '**(c)** The same multiset, but 3 > 2 at positions 1 and 2: not in order, wrong.' },
        { text: '**(d)** In order, but it has three 3s: wrong. Lost and duplicated items are the two failures that order checks miss.' },
      ],
      takeaway: 'A sort is correct only if the output is in order **and** a permutation of the input. Check both.',
    },
    {
      title: 'Sorting by two keys with stable passes', level: 'easy',
      problem: [{ t: 'p', text: 'Sort the records (name, team) `(Lu, Red) (Ann, Blue) (Kim, Red) (Bo, Blue) (Al, Red)` by team, and within a team by name, using only stable single-key sorts.' }],
      steps: [
        { text: '**Pass 1, by the secondary key (name):** Al, Ann, Bo, Kim, Lu. Teams: Red, Blue, Blue, Red, Red.', state: A(['Al·R', 'Ann·B', 'Bo·B', 'Kim·R', 'Lu·R']) },
        { text: '**Pass 2, stably by the primary key (team):** Blue before Red. Within Blue, Ann and Bo keep their pass-1 order; within Red, Al, Kim, Lu keep theirs.', state: A(['Ann·B', 'Bo·B', 'Al·R', 'Kim·R', 'Lu·R']) },
        { text: '**Why this order of passes:** the **last** pass decides the main order. Sorting by team first and then by name would end ordered by name only, with teams mixed: Al, Ann, Bo, Kim, Lu.' },
        { text: '**With an unstable second pass**, Al, Kim and Lu could come out as Kim, Al, Lu: still grouped by team, but the name order from pass 1 would be lost. In Python, one call with `key=lambda r: (r.team, r.name)` gives the same result.' },
      ],
      takeaway: 'Multi-key sorting with single-key passes: least important key first, most important last, and every pass after the first must be stable.',
    },
    {
      title: 'Counting inversions and adjacent swaps', level: 'medium',
      problem: [{ t: 'p', text: 'Count the inversions of `[4, 2, 3, 1]`, then sort it by adjacent swaps and check that the number of swaps matches.' }],
      steps: [
        { text: '**Pairs:** (4, 2), (4, 3), (4, 1), (2, 1), (3, 1) are inverted; (2, 3) is not. **5 inversions**, out of $4 · 3/2 = 6$ pairs.', state: A([4, 2, 3, 1], [0]) },
        { text: '**Insert 2:** swap with 4 → `[2, 4, 3, 1]`, 1 swap. **Insert 3:** swap with 4 → `[2, 3, 4, 1]`, 1 swap (3 > 2 stops it).' },
        { text: '**Insert 1:** swap past 4, 3, 2 → `[1, 2, 3, 4]`, 3 swaps. Total $1 + 1 + 3 = 5$ = the inversion count.', state: A([1, 2, 3, 4]) },
        { text: '**Why it must be 5 for any adjacent-swap method:** each such swap changes the inversion count by exactly one, and it has to go from 5 to 0. A method allowed to swap 4 and 1 directly (positions 0 and 3) sorts this list with **one** swap: long-distance moves are how faster sorts beat $n²$.' },
      ],
      takeaway: 'Inversions = the minimum number of adjacent swaps to sort. Since random inputs have $n(n − 1)/4$ of them, adjacent-swap sorts are $Θ(n²)$ on average.',
    },
    {
      title: 'The lower bound for five items', level: 'hard',
      problem: [{ t: 'p', text: 'How many comparisons must any comparison sort make, in the worst case, to sort 5 distinct items? Then check the general estimate $(n/2) log₂(n/2) ≤ log₂ n! ≤ n log₂ n$ for $n = 5$.' }],
      steps: [
        { text: '**Count the outputs:** the input could be any of $5! = 120$ orderings, and each needs a different rearrangement, so the decision tree needs at least 120 leaves.' },
        { text: '**Height:** $2⁶ = 64 < 120 ≤ 128 = 2⁷$, so a binary tree with 120 leaves has height at least 7. **Some input forces 7 comparisons.** (Seven is achievable: there is a clever 7-comparison method for five items.)' },
        { text: '**Check the estimate:** $log₂ 120 ≈ 6.91$. Lower estimate $(5/2) log₂(5/2) ≈ 2.5 × 1.32 = 3.30$; upper $5 log₂ 5 ≈ 11.6$. Indeed $3.30 ≤ 6.91 ≤ 11.6$. The estimates are loose for small $n$, but both are $Θ(n log n)$, which is all the asymptotic claim needs.' },
        { text: '**Compare with simple methods:** insertion sort can need $5 · 4/2 = 10$ comparisons on a reversed input; merge sort needs at most 8 for $n = 5$. The bound says no method can guarantee fewer than 7.' },
      ],
      takeaway: '$⌈log₂ n!⌉$ is a hard floor for every comparison sort: count the possible outputs, and a binary tree with that many leaves cannot be shallower.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: '`a = a.sort()`', blocks: [
      { t: 'p', text: '`list.sort()` sorts in place and returns `None`; this line replaces the list with `None`. Use `a.sort()` alone, or `a = sorted(a)` (a new list, $O(n)$ extra memory).' },
    ] },
    { kind: 'mistake', title: 'Inconsistent comparators and NaN', blocks: [
      { t: 'p', text: 'A comparator that is not transitive, or data containing NaN, gives output that depends on the input order, with no error. `sorted([3, nan, 1, 2])` returns the list unchanged. Filter NaNs, or use a key such as `(x != x, x)` that puts them last.' },
    ] },
    { kind: 'misconception', title: '"Sorting is always O(n log n), so it is never the bottleneck"', blocks: [
      { t: 'p', text: 'For one membership query, sorting ($n log n$) costs more than a scan ($n$). For top-$k$ with small $k$, a heap is $O(n log k)$. For the median, quickselect is expected $O(n)$. Sort when you need the whole order or many queries on it.' },
    ] },
    { kind: 'misconception', title: '"The lower bound means nothing sorts faster than n log n"', blocks: [
      { t: 'p', text: 'It applies to **comparison** sorts. Counting sort sorts $10⁶$ ages in $O(n + 150)$, and radix sort sorts 32-bit integers in a few linear passes. Also, adaptive sorts are $O(n)$ on inputs with few runs or inversions; the bound is about the worst (and average) case.' },
    ] },
    { kind: 'mistake', title: 'Assuming stability in the wrong language', blocks: [
      { t: 'p', text: 'Python and JavaScript sorts are stable; C++ `std::sort` and Go `sort.Slice` are not. A two-pass multi-key sort ported from Python to C++ with `std::sort` silently breaks; use `std::stable_sort` or a combined key. And in JavaScript, never call `.sort()` on numbers without a comparator.' },
    ] },
    { kind: 'edge-case', title: 'Empty lists, one item, all equal, already sorted', blocks: [
      { t: 'p', text: 'Every sort must handle `[]` and `[x]`; an all-equal list and an already sorted list are where unstable or quadratic implementations misbehave (some quicksorts go quadratic on all-equal input). Include them in every stress test.' },
    ] },
    { kind: 'interview-pitfall', title: 'Sorting away information you still need', blocks: [
      { t: 'p', text: 'Problems that ask for original indices (two sum returning positions, "rank of each element") break if you sort the values alone. Sort indices or `(value, index)` pairs, and say so. Also say what sorting costs: "$O(n log n)$ time, $O(n)$ extra for `sorted` or the merge buffer", not just "sort it".' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sorting', note: 'Signals: pairs, neighbours, duplicates, overlaps, "closest", or any greedy rule ("earliest deadline first"). Sort, then make one linear pass.' },
    { pattern: 'two-pointers', note: 'After sorting, pair-sum and triplet problems shrink from $O(n²)$ or $O(n³)$ to one pass per outer item ([Two Pointers](#two-pointers)).' },
    { pattern: 'intervals', note: 'Sorting intervals by start makes overlaps adjacent: merging, inserting and counting rooms become sweeps ([Intervals](#intervals)).' },
    { pattern: 'greedy', note: 'Most greedy proofs are exchange arguments over a sorted order, the same argument that justifies the "largest number" comparator ([Greedy Algorithms](#greedy)).' },
    { pattern: 'binary-search', note: 'Sorting once enables $O(log n)$ searches; worth it after roughly $log n$ queries ([Linear and Binary Search](#binary-search)).' },
    { pattern: 'divide-and-conquer', note: 'Merge sort and quick sort, the fast comparison sorts, are divide and conquer ([Divide and Conquer](#divide-and-conquer)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'sorting-fundamentals/contains-duplicate', title: 'Contains duplicate', level: 'beginner', patterns: ['sorting', 'hash-counting'],
      statement: [{ t: 'p', text: 'Return `True` if some value appears at least twice in `nums`, and `False` if all values are distinct. Solve it by sorting, then compare with a hash set.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 1]', output: 'True' },
        { input: 'nums = [1, 2, 3, 4]', output: 'False' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Comparing every pair works but costs $n(n − 1)/2$ comparisons.',
        'In a sorted list, where are equal values?',
      ],
      bruteForce: {
        idea: 'Compare every pair.',
        code: `def contains_duplicate(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sort a copy; equal values become adjacent, so one pass over neighbours finds a duplicate.',
        code: `def contains_duplicate(nums):
    s = sorted(nums)
    return any(s[i] == s[i + 1] for i in range(len(s) - 1))`,
        time: '$O(n log n)$', space: '$O(n)$ for the copy ($O(1)$ extra if sorting in place is allowed)',
      },
      whyItWorks: [
        { t: 'p', text: 'In a sorted list, if $x$ appears at positions $i < j$, then every position between them holds a value $v$ with $x ≤ v ≤ x$, that is $x$; so $s[i] = s[i + 1]$. Conversely an equal adjacent pair is a duplicate. One sort plus $n − 1$ comparisons. **Alternative:** `len(set(nums)) < len(nums)` is $O(n)$ on average with $O(n)$ memory, usually the best answer in Python; the sorting version uses $O(1)$ extra memory when the input may be sorted in place, and works for values that are comparable but not hashable.' },
      ],
      tests: [
        { input: 'contains_duplicate([1, 2, 3, 1])', expected: 'True' },
        { input: 'contains_duplicate([1, 2, 3, 4])', expected: 'False' },
        { input: 'contains_duplicate([])', expected: 'False' },
        { input: 'contains_duplicate([7])', expected: 'False' },
        { input: 'contains_duplicate([1, 1, 1, 3, 3, 4, 3, 2, 4, 2])', expected: 'True' },
      ],
    },
    {
      id: 'sorting-fundamentals/frequency-sort', title: 'Sort by increasing frequency', level: 'easy', patterns: ['sorting', 'hash-counting'],
      statement: [{ t: 'p', text: 'Sort `nums` so that values appearing fewer times come first. Values with the same frequency appear in **decreasing** order of value.' }],
      examples: [
        { input: 'nums = [1, 1, 2, 2, 2, 3]', output: '[3, 1, 1, 2, 2, 2]' },
        { input: 'nums = [2, 3, 1, 3, 2]', output: '[1, 3, 3, 2, 2]', explanation: '2 and 3 both appear twice, so 3 comes first.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$−100 ≤ nums[i] ≤ 100$'],
      hints: [
        'This is a sort with a two-part key. What is the primary key, and what the secondary?',
        'Frequency ascending, then value descending. Negating a number reverses its order.',
        'Counting each value with `nums.count` inside the key is $O(n)$ per item. Count once.',
      ],
      bruteForce: {
        idea: 'Recount each value inside the key.',
        code: `def frequency_sort(nums):
    return sorted(nums, key=lambda x: (nums.count(x), -x))`,
        time: '$O(n²)$ ($n$ keys, each an $O(n)$ count)', space: '$O(n)$',
      },
      optimized: {
        idea: 'Count once with `Counter`, then sort by the tuple key `(frequency, −value)`.',
        code: `from collections import Counter

def frequency_sort(nums):
    freq = Counter(nums)
    return sorted(nums, key=lambda x: (freq[x], -x))`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Tuples compare element by element, so the key orders first by frequency (ascending) and, among equal frequencies, by $−x$ ascending, which is $x$ descending. All copies of one value have the same key, so they end up together. The key function is called once per item ($n$ dictionary lookups), and the sort is $O(n log n)$. The brute force computes the same keys, but each `count` scans the whole list.' },
      ],
      tests: [
        { input: 'frequency_sort([1, 1, 2, 2, 2, 3])', expected: '[3, 1, 1, 2, 2, 2]' },
        { input: 'frequency_sort([2, 3, 1, 3, 2])', expected: '[1, 3, 3, 2, 2]' },
        { input: 'frequency_sort([-1, 1, -6, 4, 5, -6, 1, 4, 1])', expected: '[5, -1, 4, 4, -6, -6, 1, 1, 1]' },
        { input: 'frequency_sort([7])', expected: '[7]' },
      ],
    },
    {
      id: 'sorting-fundamentals/largest-number', title: 'Largest number', level: 'medium', patterns: ['sorting', 'greedy'],
      statement: [{ t: 'p', text: 'Given non-negative integers, arrange them so that their concatenation is the largest possible number, and return it as a string (without leading zeros).' }],
      examples: [
        { input: 'nums = [10, 2]', output: '"210"' },
        { input: 'nums = [3, 30, 34, 5, 9]', output: '"9534330"' },
        { input: 'nums = [0, 0]', output: '"0"' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$0 ≤ nums[i] ≤ 10⁹$'],
      hints: [
        'Sorting the numbers in decreasing numeric order fails: 10 before 2 gives "102", not "210".',
        'Sorting the strings in decreasing lexicographic order fails too: "3" > "30" works, but what about "34" and "3"? And "12" against "121"?',
        'Decide the order of two pieces $a$ and $b$ by comparing the strings $a + b$ and $b + a$. Then prove that comparison is transitive.',
      ],
      bruteForce: {
        idea: 'Try every arrangement (only feasible for tiny inputs).',
        code: `from itertools import permutations

def largest_number(nums):
    best = max("".join(p) for p in permutations(map(str, nums)))
    return str(int(best))`,
        time: '$O(n! · n · d)$ for $d$ digits per number', space: '$O(n · d)$',
      },
      optimized: {
        idea: 'Sort with the comparator "a before b if a + b > b + a", then join; return "0" if the result starts with 0.',
        code: `from functools import cmp_to_key

def largest_number(nums):
    s = [str(x) for x in nums]

    def cmp(a, b):
        if a + b > b + a:
            return -1              # a goes first
        if a + b < b + a:
            return 1
        return 0

    s.sort(key=cmp_to_key(cmp))
    out = "".join(s)
    return "0" if out[0] == "0" else out`,
        time: '$O(n log n · d)$: each comparison builds two strings of length up to $2d$', space: '$O(n · d)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The comparator is a strict weak order.** For a piece $a$ with $|a|$ digits, $a + b$ as a number equals $a · 10^|b| + b$. So $ab > ba$ exactly when $a(10^|b| − 1) > b(10^|a| − 1)$, that is, when $a/(10^|a| − 1) > b/(10^|b| − 1)$. The comparator therefore orders pieces by the real number $a/(10^|a| − 1)$ (decreasing). Ordering by a key is always transitive, so sorting is well defined. (Example: 3 → 3/9 = 0.333…, 30 → 30/99 = 0.303…, 34 → 34/99 = 0.343…: order 34, 3, 30.)' },
        { t: 'p', text: '**The sorted order is optimal (exchange argument).** If some arrangement has adjacent pieces $x, y$ with $yx > xy$, swapping them changes only that stretch of digits and makes the whole number larger, at the same length. So an optimal arrangement has no such pair, i.e. it is sorted by the comparator. Any two sorted arrangements differ only in the order of tied pieces ($xy = yx$), and swapping adjacent tied pieces does not change the string, so every sorted arrangement gives the same, optimal string. If the first piece is "0", every piece is "0", and the answer is "0".' },
      ],
      tests: [
        { input: 'largest_number([10, 2])', expected: "'210'" },
        { input: 'largest_number([3, 30, 34, 5, 9])', expected: "'9534330'" },
        { input: 'largest_number([0, 0])', expected: "'0'" },
        { input: 'largest_number([1])', expected: "'1'" },
        { input: 'largest_number([432, 43243])', expected: "'43243432'" },
        { input: 'largest_number([12, 121])', expected: "'12121'" },
      ],
    },
    {
      id: 'sorting-fundamentals/min-swaps', title: 'Minimum swaps to sort', level: 'hard', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Given a list of **distinct** integers, return the minimum number of swaps (of any two positions, not necessarily adjacent) needed to sort it in increasing order.' }],
      examples: [
        { input: 'a = [4, 3, 2, 1]', output: '2', explanation: 'Swap 4 and 1, then 3 and 2.' },
        { input: 'a = [1, 5, 4, 3, 2]', output: '2' },
        { input: 'a = [2, 8, 5, 4]', output: '1', explanation: 'Swap 8 and 4.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', 'values are distinct'],
      hints: [
        'Inversions count **adjacent** swaps; here any two positions may be swapped, so the answer can be much smaller.',
        'Sort a copy to learn where each value belongs. Draw an arrow from each position to the position its value belongs at. What shapes do the arrows form?',
        'They form cycles. A cycle of length $L$ needs $L − 1$ swaps, and no swap can do better. The answer is $n$ minus the number of cycles.',
      ],
      bruteForce: {
        idea: 'Breadth-first search over arrangements: each state branches into all $n(n − 1)/2$ swaps; the first time the sorted list appears, its distance is the answer.',
        code: `from collections import deque

def min_swaps(a):
    start, goal = tuple(a), tuple(sorted(a))
    dist = {start: 0}
    q = deque([start])
    while q:
        cur = q.popleft()
        if cur == goal:
            return dist[cur]
        for i in range(len(cur)):
            for j in range(i + 1, len(cur)):
                nxt = list(cur)
                nxt[i], nxt[j] = nxt[j], nxt[i]
                nxt = tuple(nxt)
                if nxt not in dist:
                    dist[nxt] = dist[cur] + 1
                    q.append(nxt)`,
        time: '$O(n! · n³)$: only for $n ≤ 7$', space: '$O(n! · n)$',
      },
      optimized: {
        idea: 'Find where each value belongs by sorting indices; count the cycles of the "goes to" mapping; answer $n −$ cycles.',
        code: `def min_swaps(a):
    n = len(a)
    order = sorted(range(n), key=lambda i: a[i])   # order[k]: index of the k-th smallest
    seen = [False] * n
    cycles = 0
    for start in range(n):
        if not seen[start]:
            cycles += 1
            k = start
            while not seen[k]:
                seen[k] = True
                k = order[k]          # follow: position k should receive a[order[k]]
    return n - cycles`,
        time: '$O(n log n)$ for the sort, $O(n)$ for the cycles', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Cycles.** Sorting must move the value at position `order[k]` to position $k$. The map $k ↦$ `order[k]` is a permutation of the positions, so it splits into disjoint cycles (follow it from any position and you must return). A position already holding the right value is a cycle of length 1. The sorted list is exactly the arrangement with $n$ cycles of length 1.' },
        { t: 'p', text: '**A swap changes the number of cycles by exactly one.** Swapping two positions in the same cycle splits it into two; swapping positions in different cycles joins them into one. So each swap increases the cycle count by at most one, and going from $c$ cycles to $n$ needs at least $n − c$ swaps. **Achievable:** in any cycle of length $L > 1$, swap a value into its final place; that splits off a fixed point and leaves a cycle of length $L − 1$, so $L − 1$ swaps finish it, $n − c$ in total. The brute force confirms it on every permutation of up to 6 items.' },
      ],
      tests: [
        { input: 'min_swaps([4, 3, 2, 1])', expected: '2' },
        { input: 'min_swaps([1, 5, 4, 3, 2])', expected: '2' },
        { input: 'min_swaps([2, 8, 5, 4])', expected: '1' },
        { input: 'min_swaps([10, 19, 6, 3, 5])', expected: '2' },
        { input: 'min_swaps([1])', expected: '0' },
        { input: 'min_swaps([2, 3, 4, 5, 1])', expected: '4' },
      ],
    },
    {
      id: 'sorting-fundamentals/car-fleet', title: 'Car fleets', level: 'interview', patterns: ['sorting', 'stack'],
      statement: [
        { t: 'p', text: '$n$ cars drive towards `target` on a one-lane road. Car $i$ starts at `position[i]` (all distinct, below `target`) with constant `speed[i]`. A car can never pass another: when it catches up with a slower car ahead, it slows down and they drive on together as a **fleet** (a car that catches up exactly at `target` also joins). How many fleets arrive at `target`?' },
      ],
      examples: [
        { input: 'target = 12, position = [10, 8, 0, 5, 3], speed = [2, 4, 1, 1, 3]', output: '3', explanation: 'Cars at 10 and 8 meet at 12; the car at 0 is alone; cars at 5 and 3 meet at 6.' },
        { input: 'target = 100, position = [0, 2, 4], speed = [4, 2, 1]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 < target ≤ 10⁶$', '$0 < speed[i] ≤ 10⁶$'],
      hints: [
        'Simulating time steps is slow and has precision trouble. What single number per car decides whether it catches the car ahead?',
        'Its arrival time **if it were alone**: $(target − position)/speed$. A car catches up with someone ahead exactly when it would arrive no later than them.',
        'Process cars from the one nearest the target backwards. A car starts a new fleet only if its solo arrival time is **greater** than the slowest time of every fleet ahead of it.',
      ],
      bruteForce: {
        idea: 'A car leads its own fleet unless some car ahead of it would arrive at the same time or later (it would catch that car, or the fleet that car is in). Check all cars ahead: $O(n²)$.',
        code: `def car_fleet(target, position, speed):
    n = len(position)
    time = [(target - position[i]) / speed[i] for i in range(n)]
    fleets = 0
    for i in range(n):
        caught = any(position[j] > position[i] and time[j] >= time[i]
                     for j in range(n))
        if not caught:
            fleets += 1
    return fleets`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sort cars by position, nearest to the target first; keep the arrival time of the last fleet; a car with a strictly later solo time starts a new fleet.',
        code: `def car_fleet(target, position, speed):
    cars = sorted(zip(position, speed), reverse=True)     # nearest first
    fleets, slowest = 0, 0.0
    for p, s in cars:
        t = (target - p) / s
        if t > slowest:          # cannot catch any fleet ahead
            fleets += 1
            slowest = t          # it becomes the fleet everyone behind meets
    return fleets`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A fleet moves at the speed of its slowest member, so it arrives at the latest solo time of its members, and that is the time of the car that leads it. **Claim:** a car joins someone ahead iff its solo time is at most the maximum solo time among cars ahead. If some car ahead has a solo time $≥$ its own, our car reaches the target no later than that car would, so it must catch it (or the fleet holding it) on the way, since it cannot pass. If every car ahead arrives strictly earlier, even the fleets ahead (which arrive at the latest of their members\' times) are gone before our car arrives, so it never catches anyone. Scanning from the front, `slowest` is exactly the maximum time ahead, so counting the cars with `t > slowest` counts fleets. **Exactness:** a time $d/s$ is at most $10⁶/s$, so rounding it to a float changes it by less than $10⁶/s · 2⁻⁵³ < 1.2 × 10⁻¹⁰/s$. Two different times $d₁/s₁$ and $d₂/s₂$ differ by at least $1/(s₁ s₂)$, which is at least $10⁻⁶/s₁$ and at least $10⁻⁶/s₂$; so each rounding error is below $10⁻⁴$ of the gap, and float comparisons give the exact answer. Equal times are equal fractions and round identically. (Cross-multiplying integers avoids the question entirely.)' },
      ],
      tests: [
        { input: 'car_fleet(12, [10, 8, 0, 5, 3], [2, 4, 1, 1, 3])', expected: '3' },
        { input: 'car_fleet(10, [3], [3])', expected: '1' },
        { input: 'car_fleet(100, [0, 2, 4], [4, 2, 1])', expected: '1' },
        { input: 'car_fleet(10, [0, 4, 2], [2, 1, 3])', expected: '1' },
        { input: 'car_fleet(10, [6, 8], [3, 2])', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-perm', prompt: [{ t: 'p', text: 'If a sort\'s output is in non-decreasing order, the sort is correct.' }], answer: false,
        why: 'The output must also be a permutation of the input. `[1, 1, 1]` is ordered but is not a sort of `[3, 1, 2]`.' },
      { type: 'short', id: 'kc-inv', prompt: [{ t: 'p', text: 'How many inversions does `[2, 4, 1, 3]` have?' }], accept: ['3'],
        why: '(2, 1), (4, 1), (4, 3). The pairs (2, 4), (2, 3) and (1, 3) are in order.' },
      { type: 'mcq', id: 'kc-stable', prompt: [{ t: 'p', text: 'What does it mean for a sort to be **stable**?' }], options: [
        { text: 'Items with equal keys keep their original relative order.', correct: true, why: 'That is the definition; it matters when items with equal keys are distinguishable.' },
        { text: 'It always takes the same time on inputs of the same size.', correct: false, why: 'That is about running time, not about the order of ties.' },
        { text: 'It uses $O(1)$ extra memory.', correct: false, why: 'That is "in place".' },
        { text: 'Sorting the output again changes nothing.', correct: false, why: 'Every correct sort has that property (sorting is idempotent).' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-three', prompt: [{ t: 'p', text: 'What is the minimum worst-case number of comparisons to sort 3 distinct items?' }], options: [
        { text: '3', correct: true, why: '$3! = 6$ outcomes need a decision tree of height $⌈log₂ 6⌉ = 3$, and 3 comparisons suffice (see the figure).' },
        { text: '2', correct: false, why: 'Two comparisons have 4 outcome combinations, fewer than the 6 orderings.' },
        { text: '6', correct: false, why: '6 is the number of orderings, not of comparisons.' },
        { text: '$3 log₂ 3 ≈ 4.75$, so 5', correct: false, why: '$n log₂ n$ is an upper estimate of $log₂ n!$; the exact bound is $⌈log₂ 6⌉ = 3$.' },
      ] },
      { type: 'mcq', id: 'mcq-counting', prompt: [{ t: 'p', text: 'Counting sort sorts $n$ integers in the range $0 … k$ in $O(n + k)$. Why does that not contradict the $Ω(n log n)$ lower bound?' }], options: [
        { text: 'The bound is for comparison sorts; counting sort uses keys as array indices instead of comparing them.', correct: true, why: 'The decision-tree model assumes the algorithm learns only from comparisons.' },
        { text: 'Counting sort is not actually correct for all inputs.', correct: false, why: 'It is correct for integers in the stated range.' },
        { text: 'The bound only applies to the average case.', correct: false, why: 'It applies to the worst case (and also the average case) of comparison sorts.' },
        { text: '$O(n + k)$ is the same as $O(n log n)$.', correct: false, why: 'For $k = O(n)$, $n + k$ grows strictly slower than $n log n$.' },
      ] },
      { type: 'trace', id: 'trace-stable', prompt: [{ t: 'p', text: 'What does this print?' }], code: `words = ["bb", "a", "cc", "d", "aa"]
print(sorted(words, key=len))
print(sorted(sorted(words), key=len))`, answer: `['a', 'd', 'bb', 'cc', 'aa']
['a', 'd', 'aa', 'bb', 'cc']`,
        why: 'The first sort is stable by length only, so equal lengths keep input order ("bb", "cc", "aa"). The second first sorts alphabetically, then stably by length: alphabetical order survives within each length.' },
      { type: 'complexity', id: 'cx-adjacent', prompt: [{ t: 'p', text: 'An algorithm sorts only by swapping adjacent out-of-order items. How many swaps does it make on a list of $n$ distinct items in decreasing order?' }], options: [
        { text: '$n(n − 1)/2$', correct: true, why: 'Every pair is an inversion, and each adjacent swap removes exactly one.' },
        { text: '$n − 1$', correct: false, why: 'That is the number of comparisons to verify sortedness; each swap fixes only one pair.' },
        { text: '$n log₂ n$', correct: false, why: 'Adjacent swaps cannot beat the inversion count, which here is quadratic.' },
        { text: '$⌊n/2⌋$', correct: false, why: 'That is the number of **arbitrary** swaps needed to reverse the list, not adjacent ones.' },
      ] },
      { type: 'mcq', id: 'mcq-js', prompt: [{ t: 'p', text: 'In JavaScript, what does `[10, 9, 1, 100].sort()` return?' }], options: [
        { text: '`[1, 10, 100, 9]`', correct: true, why: 'Without a comparator, items are compared as strings, and "100" < "9".' },
        { text: '`[1, 9, 10, 100]`', correct: false, why: 'That needs a numeric comparator: `(a, b) => a - b`.' },
        { text: '`[100, 10, 9, 1]`', correct: false, why: 'The default order is ascending, by string.' },
        { text: 'It throws, because no comparator is given.', correct: false, why: 'The comparator is optional; the default is string comparison.' },
      ] },
      { type: 'mcq', id: 'mcq-passes', prompt: [{ t: 'p', text: 'You want employees ordered by department, and by salary within each department, using two stable single-key sorts. In which order do you sort?' }], options: [
        { text: 'By salary first, then by department.', correct: true, why: 'The last sort decides the main order; stability preserves the salary order within each department.' },
        { text: 'By department first, then by salary.', correct: false, why: 'The final order would be by salary, with departments mixed.' },
        { text: 'Either order gives the same result.', correct: false, why: 'Only the order of the passes decides which key is primary.' },
        { text: 'Neither: stable sorts cannot combine keys.', correct: false, why: 'Combining keys is precisely what stability enables (radix sort is built on it).' },
      ] },
      { type: 'complexity', id: 'cx-timsort-sorted', prompt: [{ t: 'p', text: 'How many comparisons does Python\'s `sorted` make on an already sorted list of $n$ distinct items?' }], options: [
        { text: '$n − 1$', correct: true, why: 'Timsort detects one run of length $n$ with $n − 1$ comparisons and has nothing to merge. Measured: 999 for $n = 1000$.' },
        { text: '$⌈log₂ n!⌉$', correct: false, why: 'The lower bound is for the worst case; adaptive sorts can do much better on easy inputs.' },
        { text: '$n log₂ n$', correct: false, why: 'Timsort does not merge when there is only one run.' },
        { text: '0', correct: false, why: 'It must still verify that the list is in order.' },
      ] },
      { type: 'mcq', id: 'mcq-nan', prompt: [{ t: 'p', text: 'Why can `sorted` return a list containing NaN that is not in order, without raising an error?' }], options: [
        { text: 'Every comparison with NaN is false, so the order is not a strict weak order; the sort\'s assumptions fail silently.', correct: true, why: 'NaN is "tied" with everything, which makes ties non-transitive.' },
        { text: 'Python sorts NaN as the largest float.', correct: false, why: 'NaN has no position in the order; that is the problem.' },
        { text: 'Timsort has a bug with floats.', correct: false, why: 'Any comparison sort fails on a relation that is not a strict weak order.' },
        { text: '`sorted` converts NaN to 0.', correct: false, why: 'No conversion happens; the NaN object stays in the list.' },
      ] },
      { type: 'mcq', id: 'mcq-avg-inv', prompt: [{ t: 'p', text: 'Why does a uniformly random permutation of $n$ distinct items have $n(n − 1)/4$ inversions on average?' }], options: [
        { text: 'Pairing each permutation with its reverse, every position pair is inverted in exactly one of the two, so each pair of permutations has $n(n − 1)/2$ in total.', correct: true, why: 'Averaging over the pairs gives half of $n(n − 1)/2$.' },
        { text: 'Each item is out of place with probability 1/2.', correct: false, why: 'Inversions count pairs, not items; the item argument does not give the count.' },
        { text: 'Because insertion sort is $Θ(n²)$.', correct: false, why: 'That is a consequence of the inversion count, not a proof of it.' },
        { text: 'By the $Ω(n log n)$ lower bound.', correct: false, why: 'The lower bound concerns comparisons, not inversions.' },
      ] },
    ],
    conceptual: [
      { id: 'con-lower', question: 'Prove that every comparison sort makes $Ω(n log n)$ comparisons in the worst case. State exactly which algorithms the proof covers.',
        modelAnswer: [{ t: 'p', text: 'Model any comparison sort as a decision tree: internal nodes are comparisons between two input items, each with two outcomes, and leaves are the output arrangements. Run it on the $n!$ orderings of $n$ distinct items: each requires a different rearrangement, so they reach different leaves, and the tree has at least $n!$ leaves. A binary tree of height $h$ has at most $2ʰ$ leaves, so $h ≥ log₂ n!$; the height is the worst-case number of comparisons. Finally $n! ≥ (n/2)^(n/2)$ (its largest $n/2$ factors are each at least $n/2$), so $log₂ n! ≥ (n/2) log₂(n/2) = Ω(n log n)$; and $n! ≤ nⁿ$ shows the bound is tight up to constants, matched by merge sort. The proof covers algorithms that learn about items only through pairwise comparisons; it does not cover counting or radix sort, which use key values as indices, and it is a worst-case (and average-case) statement, so adaptive sorts can be $O(n)$ on particular inputs.' }],
        rubric: ['Decision-tree model with two outcomes per comparison.', 'At least $n!$ distinct leaves, hence height $≥ log₂ n!$.', 'Shows $log₂ n! = Θ(n log n)$ with explicit inequalities.', 'States the model: comparison sorts only; worst case.'] },
      { id: 'con-stable', question: 'Explain stability, why it lets you sort by several keys with single-key passes, and give a small example showing that selection sort (swap the minimum into place) is not stable.',
        modelAnswer: [{ t: 'p', text: 'A sort is stable if items with equal keys appear in the output in the same relative order as in the input. To sort by key $K₁$ and then $K₂$ within equal $K₁$, sort by $K₂$ first, then stably by $K₁$: the second pass orders by $K₁$, and among items with equal $K₁$ it preserves their order from the first pass, which is by $K₂$. In general the passes go from least to most important key. Selection sort is not stable: on `[2a, 2b, 1]` (keys 2, 2, 1), the first step swaps the minimum 1 into position 0, exchanging it with `2a`: `[1, 2b, 2a]`. The rest is already in order, so the output has `2b` before `2a`, reversing two equal keys. The long-distance swap jumped `2a` over `2b`. Any sort can be made stable by sorting `(key, index)` pairs.' }],
        rubric: ['Correct definition of stability.', 'Explains the least-to-most-important order of passes and why it works.', 'Valid counterexample for selection sort.', 'Mentions the (key, index) fix.'] },
    ],
    codingExercises: [
      { id: 'ex-check',
        prompt: [{ t: 'p', text: 'Write `is_valid_sort(original, result)`: `True` exactly when `result` is in non-decreasing order and contains the same items as `original`, each the same number of times.' }],
        starterCode: `def is_valid_sort(original, result):
    pass`,
        solution: `from collections import Counter

def is_valid_sort(original, result):
    in_order = all(result[i] <= result[i + 1] for i in range(len(result) - 1))
    return in_order and Counter(original) == Counter(result)`,
        tests: [
          { input: 'is_valid_sort([3, 1, 2], [1, 2, 3])', expected: 'True' },
          { input: 'is_valid_sort([3, 1, 2], [1, 1, 1])', expected: 'False' },
          { input: 'is_valid_sort([3, 1, 3], [1, 3])', expected: 'False' },
          { input: 'is_valid_sort([2, 1], [2, 1])', expected: 'False' },
          { input: 'is_valid_sort([], [])', expected: 'True' },
        ] },
      { id: 'ex-inversions',
        prompt: [{ t: 'p', text: 'Write `count_inversions(a)`: the number of pairs $i < j$ with `a[i] > a[j]`. An $O(n²)$ solution is fine for $n ≤ 2000$ (the $O(n log n)$ method comes with merge sort).' }],
        starterCode: `def count_inversions(a):
    pass`,
        solution: `def count_inversions(a):
    n = len(a)
    return sum(1 for i in range(n) for j in range(i + 1, n) if a[i] > a[j])`,
        tests: [
          { input: 'count_inversions([2, 4, 1, 3, 5])', expected: '3' },
          { input: 'count_inversions([5, 4, 3, 2, 1])', expected: '10' },
          { input: 'count_inversions([1, 1, 1])', expected: '0' },
          { input: 'count_inversions([])', expected: '0' },
        ] },
      { id: 'ex-custom-order',
        prompt: [{ t: 'p', text: 'Write `custom_sort(order, s)`: rearrange the characters of `s` so that characters appearing in `order` come first, in the order given by `order`; characters not in `order` go to the end, keeping their original relative order. `order` has no repeated characters.' }],
        starterCode: `def custom_sort(order, s):
    pass`,
        solution: `def custom_sort(order, s):
    rank = {c: i for i, c in enumerate(order)}
    return "".join(sorted(s, key=lambda c: rank.get(c, len(order))))`,
        tests: [
          { input: 'custom_sort("cba", "abcd")', expected: "'cbad'" },
          { input: 'custom_sort("bcafg", "abcd")', expected: "'bcad'" },
          { input: 'custom_sort("", "hello")', expected: "'hello'" },
          { input: 'custom_sort("ab", "dcbabd")', expected: "'abbdcd'" },
          { input: 'custom_sort("xyz", "zzyyxx")', expected: "'xxyyzz'" },
        ] },
    ],
    masteryChallenge: {
      id: 'sorting-fundamentals/reconstruct-queue', title: 'Reconstruct a queue from heights', level: 'interview', patterns: ['sorting', 'greedy'],
      statement: [
        { t: 'p', text: 'People stand in a queue. Person $i$ is described by `[h, k]`: their height $h$, and the number $k$ of people **in front of them** whose height is at least $h$. Given the people in arbitrary order, reconstruct the queue (front first). The input always describes a valid queue.' },
      ],
      examples: [
        { input: 'people = [[7, 0], [4, 4], [7, 1], [5, 0], [6, 1], [5, 2]]', output: '[[5, 0], [7, 0], [5, 2], [6, 1], [4, 4], [7, 1]]' },
        { input: 'people = [[6, 0], [5, 0], [4, 0], [3, 2], [2, 2], [1, 4]]', output: '[[4, 0], [5, 0], [2, 2], [3, 2], [1, 4], [6, 0]]' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', 'a valid queue exists'],
      hints: [
        'Who is easiest to place? Think about who a short person "sees" when counting taller people in front.',
        'Shorter people are invisible to taller people\'s counts. So place the tallest people first, then insert shorter ones without disturbing anything.',
        'Sort by height descending, and by $k$ ascending among equal heights. Insert each person at index $k$ of the queue built so far.',
      ],
      bruteForce: {
        idea: 'Try every ordering and return the one that satisfies every person\'s count (tiny inputs only).',
        code: `from itertools import permutations

def reconstruct_queue(people):
    for q in permutations(people):
        if all(sum(1 for f in q[:i] if f[0] >= h) == k
               for i, (h, k) in enumerate(q)):
            return [list(p) for p in q]`,
        time: '$O(n! · n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sort by `(−h, k)`; insert each person at index $k$.',
        code: `def reconstruct_queue(people):
    queue = []
    for h, k in sorted(people, key=lambda p: (-p[0], p[1])):
        queue.insert(k, [h, k])
    return queue`,
        time: '$O(n²)$: $n$ list insertions of $O(n)$ each, after an $O(n log n)$ sort', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after inserting a prefix of the sorted people, the partial queue is valid for everyone in it, counting only people in it. **Insertion is correct:** when person $(h, k)$ is inserted, everyone already placed has height at least $h$ (they are taller, or equal height and processed earlier). So inserting at index $k$ puts exactly $k$ people of height $≥ h$ in front of them. **Nobody already placed is disturbed:** a later person is either strictly shorter (invisible to everyone placed, whose counts only include people at least as tall) or of the same height $h$ with a larger count. (Two people of equal height cannot have equal counts in a valid queue: the one behind sees the one in front.) So an earlier person $(h, k)$ is at index $k$ when a later $(h, k′)$ with $k′ > k$ arrives (only taller people come before it, and equal-height ones go behind it), and the newcomer lands behind it, at index $k′$, without changing its count. Each insertion is exactly valid when made, and stays valid, so the final queue is valid.' },
        { t: 'p', text: '**Why this order matters (counterexample):** inserting in input order, or by height ascending, fails: placing $[4, 4]$ first at index 4 of an empty list puts it at the front, and later taller people inserted before it would break its count unpredictably. The descending order makes each person\'s position final with respect to everyone who can affect their count. This is a greedy algorithm justified by an invariant, the style of proof the [Greedy](#greedy) chapter develops.' },
      ],
      tests: [
        { input: 'reconstruct_queue([[7, 0], [4, 4], [7, 1], [5, 0], [6, 1], [5, 2]])', expected: '[[5, 0], [7, 0], [5, 2], [6, 1], [4, 4], [7, 1]]' },
        { input: 'reconstruct_queue([[6, 0], [5, 0], [4, 0], [3, 2], [2, 2], [1, 4]])', expected: '[[4, 0], [5, 0], [2, 2], [3, 2], [1, 4], [6, 0]]' },
        { input: 'reconstruct_queue([[5, 0]])', expected: '[[5, 0]]' },
        { input: 'reconstruct_queue([[2, 1], [2, 0]])', expected: '[[2, 0], [2, 1]]' },
        { input: 'reconstruct_queue([[1, 1], [2, 0]])', expected: '[[2, 0], [1, 1]]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Sorting** returns the input\'s items, each as often as it appeared, in non-decreasing order. Check both conditions: order and the same multiset (`Counter`).',
      'The comparison must be a **strict weak order** (irreflexive, transitive, ties transitive). NaN and "approximately equal" comparators violate it and break sorting silently.',
      '**Stable:** equal keys keep input order. **In place:** $O(1)$ extra. **Adaptive:** faster on partly sorted input. **Online:** sorts as items arrive. Multi-key sorting by stable passes goes from the least to the most important key.',
      '**Inversions** (pairs $i < j$ with $a[i] > a[j]$) measure disorder: 0 sorted, $n(n − 1)/2$ reversed, $n(n − 1)/4$ on average. An adjacent swap removes exactly one, so adjacent-swap sorts are $Θ(n²)$ on average.',
      '**Lower bound:** a comparison sort is a decision tree with $≥ n!$ leaves, so it needs $⌈log₂ n!⌉ = Θ(n log n)$ comparisons in the worst case (and on average). Non-comparison sorts (counting, radix) escape it.',
      '**Python\'s sort** is Timsort (Powersort merging since 3.11): stable, $Θ(n)$ on one run, $Θ(n log n)$ worst, up to $n/2$ extra memory. Measured 8,650 comparisons for 1,000 random items against the minimum 8,530.',
      '**Keys:** `key=` runs once per item; `reverse=True` keeps stability; `cmp_to_key` runs per comparison (measured 6.7× slower than a key). In JavaScript, always pass a comparator for numbers; in C++ and Go, the default sort is unstable.',
      '**Sort first** when pairs, neighbours, duplicates, overlaps or greedy orders matter; keep indices if positions matter; prefer heaps or quickselect when only the top $k$ or the $k$-th is needed.',
    ],
    complexity: [
      { operation: 'comparison sort (any)', worst: '$Ω(n log n)$', why: 'Decision tree with $n!$ leaves.' },
      { operation: 'adjacent-swap sorts', worst: '$Θ(n²)$ average and worst', why: 'One inversion per swap; $n(n − 1)/4$ on average.' },
      { operation: 'Timsort', worst: '$Θ(n log n)$; $Θ(n)$ on sorted input', why: 'Run detection plus balanced merges.' },
      { operation: 'checking a sort', worst: '$O(n)$ average', why: 'Adjacent pairs plus `Counter`.' },
    ],
    templates: [
      { id: 'tpl-multikey', title: 'Sorting by several keys', code: `# One pass with a tuple key (negate numbers to reverse them)
rows.sort(key=lambda r: (r.dept, -r.salary, r.name))

# Or stable passes, least important key first
rows.sort(key=lambda r: r.name)
rows.sort(key=lambda r: r.salary, reverse=True)
rows.sort(key=lambda r: r.dept)` },
      { id: 'tpl-indices', title: 'Sort while keeping original positions', code: `order = sorted(range(len(a)), key=lambda i: a[i])   # indices by value
ranked = sorted((v, i) for i, v in enumerate(a))     # (value, index) pairs` },
      { id: 'tpl-cmp', title: 'A comparator when no key fits', code: `from functools import cmp_to_key

def cmp(x, y):          # negative: x first; positive: y first; 0: tie
    return -1 if x + y > y + x else (1 if x + y < y + x else 0)

pieces.sort(key=cmp_to_key(cmp))    # must be a strict weak order!` },
    ],
  },

  flashcards: [
    { id: 'fc-spec', front: 'What makes an output a correct sort?', back: 'In order **and** a permutation of the input (same multiset).' },
    { id: 'fc-swo', front: 'What must `<` satisfy for sorting?', back: 'A strict weak order: irreflexive, transitive, and ties (incomparability) transitive.' },
    { id: 'fc-nan', front: 'sorted([3, nan, 1, 2])?', back: '`[3, nan, 1, 2]`, unchanged: comparisons with NaN are all false, so the order is broken.' },
    { id: 'fc-stable', front: 'Stable sort?', back: 'Equal keys keep their input order. Python, JS: stable. C++ `std::sort`, Go `sort.Slice`: not.' },
    { id: 'fc-passes', front: 'Multi-key sort with stable passes?', back: 'Least important key first, most important last.' },
    { id: 'fc-inversion', front: 'Inversion?', back: 'A pair $i < j$ with $a[i] > a[j]$. Sorted: 0; reversed: $n(n − 1)/2$; random: $n(n − 1)/4$ on average.' },
    { id: 'fc-adjacent', front: 'Why are adjacent-swap sorts Θ(n²) on average?', back: 'Each adjacent swap removes exactly one inversion, and random inputs have $n(n − 1)/4$.' },
    { id: 'fc-lb', front: 'Comparison-sort lower bound and why?', back: '$⌈log₂ n!⌉ = Θ(n log n)$: a decision tree needs $n!$ leaves, so height $≥ log₂ n!$.' },
    { id: 'fc-logfact', front: 'Why is log₂ n! = Θ(n log n)?', back: '$(n/2)^(n/2) ≤ n! ≤ nⁿ$.' },
    { id: 'fc-escape', front: 'What beats n log n?', back: 'Non-comparison sorts (counting, radix) on small integer keys; adaptive sorts on nearly sorted input.' },
    { id: 'fc-timsort', front: 'Timsort in one line?', back: 'Find natural runs, extend short ones by insertion sort, merge them in balanced order with galloping: stable, $O(n)$ best, $O(n log n)$ worst.' },
    { id: 'fc-key', front: 'key= vs cmp_to_key?', back: '`key` runs once per item; a comparator runs per comparison (measured 6.7× slower). Prefer `reverse`, then `key`.' },
    { id: 'fc-js', front: 'JavaScript `[10, 9, 1].sort()`?', back: '`[1, 10, 9]`: string comparison. Use `(a, b) => a - b`.' },
  ],
};
