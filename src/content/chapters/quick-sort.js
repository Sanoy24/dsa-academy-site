// Chapter 33 · Quick Sort and Quickselect. Data only (schema v1).
// Chapter 5 proved the Dutch-flag partition; chapter 11 analyzed unbalanced splits; chapter 29 set the
// vocabulary and the lower bound; chapter 31 put the work in the divide; chapter 32 compared merge,
// quick and heap sort. This chapter: Lomuto and Hoare partitions with proofs, the worst case, the
// expected-time proof with indicator variables, duplicates (three-way), stack depth, engineering
// (introsort, pdqsort), quickselect with its expected-linear proof, and median of medians [Advanced].

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

// Recursion trees: labels are subarray sizes.
const BAL = {
  kind: 'tree', root: 'r', nodes: [
    { id: 'r', label: '15', children: ['a', 'b'] },
    { id: 'a', label: '7', children: ['a1', 'a2'] }, { id: 'b', label: '7', children: ['b1', 'b2'] },
    { id: 'a1', label: '3', children: ['x1', 'x2'] }, { id: 'a2', label: '3', children: ['x3', 'x4'] },
    { id: 'b1', label: '3', children: ['x5', 'x6'] }, { id: 'b2', label: '3', children: ['x7', 'x8'] },
    { id: 'x1', label: '1' }, { id: 'x2', label: '1' }, { id: 'x3', label: '1' }, { id: 'x4', label: '1' },
    { id: 'x5', label: '1' }, { id: 'x6', label: '1' }, { id: 'x7', label: '1' }, { id: 'x8', label: '1' },
  ],
};
const CHAIN = {
  kind: 'tree', root: 'c6', nodes: [
    { id: 'c6', label: '6', children: ['c5', null] }, { id: 'c5', label: '5', children: ['c4', null] },
    { id: 'c4', label: '4', children: ['c3', null] }, { id: 'c3', label: '3', children: ['c2', null] },
    { id: 'c2', label: '2', children: ['c1', null] }, { id: 'c1', label: '1' },
  ],
};

const PARTITION = `def partition(a, lo, hi):
    r = random.randint(lo, hi)         # a uniformly random pivot position
    a[r], a[hi] = a[hi], a[r]
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i
`;

export default {
  schemaVersion: 1,
  id: 'quick-sort',

  // A — objectives
  objectives: [
    'Write the **Lomuto** partition, state its loop invariant and prove it, then prove quick sort correct by strong induction.',
    'Explain the worst case $Θ(n²)$ (sorted input with a fixed pivot, all-equal keys with a two-way partition) and why lopsided-but-constant splits such as 1 : 9 are still $Θ(n log n)$.',
    'Prove that quick sort with a **random pivot** makes $2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n$ comparisons in expectation on **every** input, using indicator variables.',
    'Handle duplicates with a **three-way partition**, bound the stack to $O(log n)$ by recursing on the smaller side, and use Hoare\'s partition correctly. [Hoare: Advanced]',
    'Explain why quick sort is usually the fastest in-memory array sort despite making more comparisons than merge sort, and what introsort and pdqsort add.',
    'Find the $k$-th smallest item with **quickselect** in expected $Θ(n)$, prove the bound, and know the worst-case linear median-of-medians algorithm. [Median of medians: Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'merge-sort': 'You need the divide-and-conquer skeleton and strong induction as merge sort used them, the recurrence $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$, the comparison table of merge, quick and heap sort, and the $⌈log₂ n!⌉$ lower bound (8,530 comparisons for $n = 1000$). The Dutch-flag partition of [Correctness and Invariants](#correctness-and-invariants) returns as the three-way partition.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A teacher has to put 30 exam papers in order of score. One quick way: pick any paper, say one with 62 points, and make two piles: everything below 62 on the left, everything else on the right, with the 62 between them. That paper is now in its **final position**: whatever happens later, it stays between the two piles. Now do the same thing to each pile, and to each pile of those piles, until every pile has at most one paper. Nothing needs combining at the end: the piles are already in order from left to right.' },
    { t: 'p', text: 'That is **quick sort** (Tony Hoare, 1959). Where merge sort splits trivially and does its work combining, quick sort does its work splitting (**partitioning**) and has nothing left to combine ([Divide and Conquer](#divide-and-conquer)). Partitioning runs in place with two indices sweeping the array, which makes quick sort the fastest general-purpose array sort on most machines. Its weakness is the choice of the pivot: if every pivot is the smallest item, the piles have sizes 0 and $n − 1$, and the running time becomes $Θ(n²)$. Choosing the pivot **at random** makes that unlikely on every input, and this chapter proves how unlikely.' },
    { t: 'p', text: 'The same partitioning idea answers a second question faster than sorting: "what is the median?", or "what is the 10th largest?". Partition once, and the pivot\'s position tells you which pile contains the answer. Recurse into that pile only: that is **quickselect**, expected linear time.' },
    { t: 'predict', prompt: 'Quick sort always picks the **last** item as pivot. It sorts the already sorted list `[1, 2, …, 1000]`. How many comparisons does it make? (Partitioning $m$ items compares the pivot with the other $m − 1$.)', accept: ['499500', '499,500', '499 500'], numeric: true, placeholder: 'a number', explain: '**499,500** $= 999 + 998 + … + 1 = 1000 · 999 / 2$. The pivot is always the largest item, so every partition leaves $m − 1$ items on one side and none on the other. Merge sort needs at most 8,977 comparisons on the same list.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'The idea: partition, then recurse', label: 'essential',
      blocks: [
        { t: 'p', text: '**Partitioning** an array range around a **pivot** value $x$ rearranges it into three parts: items smaller than $x$, then $x$ itself, then items greater than or equal to $x$. Afterwards the pivot is at the index it will have in the sorted array, because exactly the items to its left are smaller. **Quick sort** partitions the whole array, then sorts the left part and the right part recursively. Since every left item is smaller than every right item, sorting the parts independently sorts the whole: there is no combine step.' },
        { t: 'list', items: [
          '**Divide:** partition `a[lo..hi]` around a pivot; it lands at index $p$. Cost $Θ(m)$ for $m$ items: one pass.',
          '**Conquer:** sort `a[lo..p − 1]` and `a[p + 1..hi]` recursively. The pivot is excluded, so each part is strictly smaller than $m$, even when the other part is empty.',
          '**Combine:** nothing.',
        ] },
        { t: 'p', text: 'This chapter writes ranges as **inclusive** pairs `lo..hi`, the convention of most quick sort code, because the Lomuto partition uses `a[hi]` as the pivot slot. (Merge sort used half-open ranges.) Mixing the two conventions is the most common source of off-by-one bugs in quick sort: decide once per function.' },
      ],
    },
    {
      id: 'lomuto', title: 'The Lomuto partition and its invariant', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **Lomuto** partition (listing 1) takes the pivot $x$ = `a[hi]` and scans `j` from `lo` to `hi − 1`, keeping a boundary `i`. Items smaller than $x$ are swapped to the front region; everything else is left where it is. At the end, the pivot is swapped into position `i`, between the two regions.' },
        { t: 'figure', diagram: A([2, 1, 3, 8, 7, 5, 6, 4], [0, 1, 2], { i: 3, j: 6 }), caption: 'Lomuto partition of `[2, 8, 7, 1, 3, 5, 6, 4]` around the pivot 4, midway: `a[lo:i]` = `2 1 3` (highlighted) are smaller than 4, `a[i:j]` = `8 7 5` are at least 4, `a[j:hi]` = `6` is not yet examined, and the pivot waits at `hi`.' },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**Invariant** (at each loop test, for the current `j`): every item of `a[lo:i]` is $< x$, every item of `a[i:j]` is $≥ x$, `a[hi]` $= x$, and the range holds the same multiset of items as before. **Initialization:** `i = j = lo`, both regions empty. **Maintenance:** if `a[j]` $≥ x$, the second region grows by one (`j += 1`) and nothing else changes. If `a[j]` $< x$, swap it with `a[i]`, the first item of the second region (if that region is empty, `i == j` and the swap is a no-op); now `a[lo:i + 1]` is all $< x$ and `a[i + 1:j + 1]` is all $≥ x$, so incrementing both keeps the invariant. Swaps never change the multiset. **Termination:** at `j = hi`, `a[lo:i]` $< x ≤$ `a[i:hi]`. Swapping `a[i]` (the first $≥ x$ item, or the pivot itself if none) with `a[hi]` puts $x$ at index `i` with smaller items to its left and items $≥ x$ to its right. ∎' },
        ] },
        { t: 'list', items: [
          '**Cost:** exactly $m − 1$ comparisons for $m$ items, and at most $m$ swaps.',
          '**Correctness of quick sort:** strong induction on $m$. Ranges with $m ≤ 1$ are sorted. For $m ≥ 2$, after partitioning both parts have fewer than $m$ items, so they are sorted by the hypothesis; every left item is $< x ≤$ every right item and $x$ sits between them, so the whole range is sorted.',
          '**Not stable:** the swap jumps an item over others. In `[(2, \'a\'), (2, \'b\'), (1, \'c\')]` partitioned around the last key 1, the pivot is swapped with `(2, \'a\')`, giving `[(1, \'c\'), (2, \'b\'), (2, \'a\')]`, and the order of the two 2s is reversed for good. A stable partition needs $Θ(n)$ extra space (practice problem 1).',
        ] },
      ],
    },
    {
      id: 'worst-case', title: 'Good splits, bad splits, and the worst case', label: 'essential',
      blocks: [
        { t: 'p', text: 'Quick sort\'s running time depends entirely on where the pivots land. Each partition of $m$ items costs $Θ(m)$; what changes is the shape of the recursion tree.' },
        { t: 'list', items: [
          '**Best case: every pivot is the median.** Both parts have about $m/2$ items: $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$, the merge sort recurrence.',
          '**Worst case: every pivot is the minimum or maximum.** One part is empty and the other has $m − 1$ items: $T(n) = T(n − 1) + Θ(n)$, which sums to $(n − 1) + (n − 2) + … + 1 = n(n − 1)/2 = Θ(n²)$ comparisons. With "last item as pivot", already sorted and reverse-sorted inputs do exactly this. That is the predict question: 499,500 comparisons for $n = 1000$, measured.',
          '**Constant-ratio splits are fine.** If every pivot splits 1 : 9, $T(n) = T(n/10) + T(9n/10) + Θ(n)$: every level of the recursion tree costs at most $n$ and there are $log_(10/9) n ≈ 6.6 log₂ n$ levels, so still $Θ(n log n)$ ([Analyzing Recursion](#analyzing-recursion) solved it). Quick sort does not need perfect pivots, only pivots that are not consistently near the ends.',
        ] },
        { t: 'figure', diagram: CHAIN, caption: 'Recursion tree for "last item as pivot" on sorted input of 6 items: each node is a subarray size. Every partition peels off one item, so the tree is a path of depth $n − 1$ and the total work is $6 + 5 + … + 1$.' },
        { t: 'callout', tone: 'warning', title: 'The worst case also overflows the stack', blocks: [
          { t: 'p', text: 'A path-shaped recursion tree means recursion depth $n − 1$. Python\'s default recursion limit is 1,000: the naive recursive version (listing 1) raises `RecursionError` on a sorted list of 2,000 items, measured. Listing 2 fixes the depth independently of the pivots by recursing only into the smaller part.' },
        ] },
      ],
    },
    {
      id: 'randomized', title: 'Random pivots: expected Θ(n log n) on every input', label: 'essential',
      blocks: [
        { t: 'p', text: 'Any fixed pivot rule (first item, last item, middle item, median of three) has inputs that drive it to $Θ(n²)$, and an adversary who knows the rule can construct them. A **uniformly random pivot** has no bad inputs: for every fixed input, the running time is a random variable whose **expectation** over the algorithm\'s own coin flips is $Θ(n log n)$. This is an **expected-time** guarantee, not an average over inputs ([Asymptotic Notation](#asymptotic-notation)): sorted, reversed and random inputs all get the same bound.' },
        { t: 'callout', tone: 'proof', title: 'Expected number of comparisons, exactly', blocks: [
          { t: 'p', text: 'Assume distinct items and name them in sorted order $z₁ < z₂ < … < zₙ$. Every comparison is between a pivot and another item of its range, and after its partition the pivot is excluded from all later ranges, so **each pair is compared at most once**. Let $Xᵢⱼ$ be 1 if $zᵢ$ and $zⱼ$ ($i < j$) are ever compared and 0 otherwise; the total is $C = Σ Xᵢⱼ$, and by linearity of expectation $E[C] = Σ P(zᵢ and zⱼ are compared)$.' },
          { t: 'p', text: '**When are $zᵢ$ and $zⱼ$ compared?** Look at the set $Zᵢⱼ = {zᵢ, zᵢ₊₁, …, zⱼ}$. As long as no pivot has been chosen from $Zᵢⱼ$, all of $Zᵢⱼ$ stays in one range: every pivot so far was smaller than all of it or larger than all of it, so it sent the whole set to the same side. Consider the **first** pivot chosen from $Zᵢⱼ$. If it is $zᵢ$ or $zⱼ$, it is compared with every other item of its range, including the other one. If it is some $zₜ$ strictly between them, $zᵢ$ goes left and $zⱼ$ goes right, and they are never compared. At that moment the pivot is uniform over a range that contains all of $Zᵢⱼ$, so given that it falls in $Zᵢⱼ$, each of its $j − i + 1$ items is equally likely. Hence $P(Xᵢⱼ = 1) = 2/(j − i + 1)$.' },
          { t: 'p', text: '**Summing.** Group the pairs by their distance $d = j − i$: there are $n − d$ pairs at distance $d$, each with probability $2/(d + 1)$. So $E[C] = Σ_(d=1..n−1) (n − d) · 2/(d + 1) = 2(n + 1)Hₙ − 4n$, where $Hₙ = 1 + 1/2 + … + 1/n ≤ ln n + 1$. Therefore $E[C] ≤ 2n ln n + O(n) ≈ 1.386 n log₂ n$. ∎' },
        ] },
        { t: 'table', head: ['$n = 1000$', 'comparisons'], rows: [
          ['lower bound $⌈log₂ 1000!⌉$ (chapter 29)', '8,530'],
          ['merge sort, random input (chapter 32)', '8,732'],
          ['randomized quick sort, formula $2(n + 1)Hₙ − 4n$', '10,986'],
          ['randomized quick sort, mean of 200 runs (measured)', '11,018'],
          ['1,000 runs on one input: minimum / median / 99th percentile / maximum', '9,573 / 10,897 / 12,738 / 14,171'],
          ['asymptotic estimate $2n ln n$', '13,816'],
          ['fixed last-item pivot on sorted input', '499,500'],
        ], caption: 'The exact formula matches the measurement; the asymptotic $2n ln n$ overestimates at this size because of the $−4n$ term. The distribution is tightly concentrated: in 1,000 runs the worst was 1.3 times the mean, far from the quadratic worst case.' },
        { t: 'p', text: 'Quick sort makes about 26% more comparisons than merge sort here. It is still usually faster on arrays, for reasons the comparison count ignores: the partition loop is a tight sequential scan, it runs in place (no buffer, no copying back), and it touches memory in cache-friendly order. **Measured** in CPython on $10⁵$ random floats: Lomuto quick sort 0.18 s, Hoare 0.15 s, merge sort with one buffer 0.17 s, `list.sort` 0.012 s. In Python the interpreter hides most of the difference; in C, C++, Rust or Go, a tuned quick sort typically beats merge sort on random arrays.' },
      ],
    },
    {
      id: 'duplicates', title: 'Duplicates and the three-way partition', label: 'essential',
      blocks: [
        { t: 'p', text: 'Random pivots do not save Lomuto from **equal keys**. If all items are equal, no item is smaller than the pivot, so every partition puts all $m − 1$ others on the right: $Θ(n²)$ whatever the pivot. The proof above assumed distinct items, and that assumption is exactly what fails. Few distinct values are just as bad, because each block of equal items is sorted quadratically.' },
        { t: 'p', text: 'The fix is a **three-way partition** (Dijkstra\'s "Dutch national flag", proved in [Correctness and Invariants](#correctness-and-invariants)): split the range into `< x`, `== x` and `> x`, and recurse only on the outer two. The middle block, however large, is finished in one pass (listing 3). On input with $k$ distinct values, three-way quick sort runs in expected $O(n log k)$; on all-equal input it is one linear pass.' },
        { t: 'table', head: ['input ($n$ items)', 'Lomuto, random pivot', 'Hoare, random pivot', 'three-way'], rows: [
          ['$10⁵$ random floats', '0.18 s', '0.15 s', '0.21 s'],
          ['$10⁴$ all equal', '2.2 s', '0.010 s', '0.0005 s'],
          ['$10⁵$ values from {0, 1, 2, 3}', '59 s', '0.15 s', '0.013 s'],
        ], caption: 'Measured in CPython. Lomuto degrades to quadratic on repeated keys; Hoare stays $Θ(n log n)$ because it swaps equal items and splits them evenly; three-way is linear when there are few distinct values, at a small cost on distinct keys.' },
      ],
    },
    {
      id: 'hoare', title: 'Hoare\'s original partition', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Hoare\'s partition (listing 4) moves two indices towards each other: `i` from the left stops at an item $≥ x$, `j` from the right stops at an item $≤ x$, and the two items are swapped. When the indices cross, it returns `j`, and the guarantee is weaker than Lomuto\'s: every item of `a[lo..j]` is $≤$ every item of `a[j + 1..hi]`, but the pivot is not necessarily at `j`. So the recursion is on `lo..j` and `j + 1..hi`, **including** `j`.' },
        { t: 'list', items: [
          '**Why use it:** fewer swaps: it swaps only pairs that are both on the wrong side (measured on $10⁴$ random items: 31,280 swaps against Lomuto\'s 86,641, 2.8 times fewer), and equal items stop both scans, so they are swapped and split evenly: all-equal input gives balanced splits, $Θ(n log n)$, not $Θ(n²)$.',
          '**Indices stay in range.** In the first round `i` stops at or before the pivot\'s position $m$ (the pivot is not $< x$) and `j` at or after it. After a swap, `a[i]` $≤ x$ and `a[j]` $≥ x$ act as stoppers for the next scans, so neither scan runs off the range.',
          '**Both parts are non-empty**, so the recursion shrinks: the returned `j` satisfies `lo ≤ j < hi`. If the first round ends with $i ≥ j$, then $i = j = m$, and $m = ⌊(lo + hi)/2⌋ < hi$. Otherwise `j` moves left of `hi` after the first swap and keeps decreasing.',
          '**The pivot choice is part of the proof.** With pivot `a[hi]`, the range `[1, 2]` gives `i = j = hi`, returns `hi`, and recursing on `lo..hi` repeats the same call forever. Use the middle item (as listing 4 does), the first item, or a random item swapped to the front.',
        ] },
      ],
    },
    {
      id: 'engineering', title: 'Quick sort in practice: stack depth, cutoffs and introsort', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**Recurse on the smaller part, loop on the larger** (listing 2). The recursive call handles at most half of the current range, so the recursion depth is at most $log₂ n$, **whatever** the pivots: $O(log n)$ extra space in the worst case. The time is unchanged.',
          '**Insertion sort for small ranges.** Below 10 to 30 items, insertion sort ([Bubble, Selection and Insertion Sort](#elementary-sorts)) is faster than more partitioning.',
          '**Better pivots without randomness:** median of three (first, middle, last) makes sorted input fast; Tukey\'s "ninther" (median of three medians of three) for large ranges. Fixed rules still have adversarial inputs: in 1999 McIlroy published a program that constructs a quadratic input for any deterministic quick sort while it runs.',
          '**Introsort** (C++ `std::sort`): quick sort, but if the recursion depth exceeds about $2 log₂ n$, switch that range to heap sort, which is $O(n log n)$ in the worst case ([Heap Sort](#heap-sort) implements it). The result is quick sort\'s speed with a guaranteed $O(n log n)$ worst case.',
          '**Pattern-defeating quicksort** (pdqsort; Go\'s `sort` and `slices.Sort` since Go 1.19, and the basis of Rust\'s `sort_unstable`): introsort plus detection of sorted runs, many duplicates and bad splits, with pivot shuffling when splits are unbalanced. Java sorts primitive arrays with a dual-pivot quick sort (two pivots, three parts).',
        ] },
        { t: 'p', text: '**Where quick sort is not used.** Python\'s `list.sort` and Java\'s object sort are stable merge sorts (Timsort, Powersort), because stability is part of their contract and comparisons of Python objects are expensive: merge sort makes fewer of them. Quick sort fits when stability is not needed, keys are cheap to compare (machine integers, floats), and memory should not grow.' },
      ],
    },
    {
      id: 'quickselect', title: 'Quickselect: the k-th smallest in expected linear time', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **selection problem**: given $n$ items and $k$ (0-based), return the item that would be at index $k$ after sorting. $k = 0$ is the minimum, $k = n − 1$ the maximum, $k = ⌊n/2⌋$ a median. Sorting solves it in $O(n log n)$ and a heap in $O(n log k)$ ([Heaps](#heaps)). **Quickselect** (Hoare, 1961) partitions once; the pivot lands at its sorted index $p$. If $k = p$, done. If $k < p$, the answer is in the left part; otherwise in the right part. Recurse into **one** part only, which makes the loop iterative (listing 5).' },
        { t: 'p', text: '**Invariant:** the item of sorted rank $k$ lies in the current range, and everything left of the range is $≤$ everything in it $≤$ everything right of it. Partitioning keeps this, because the item of rank $k$ must be on the side that contains index $k$. Listing 5 uses the three-way partition so that duplicates cannot cause the quadratic collapse: if $k$ falls in the `== x` block, the answer is $x$.' },
        { t: 'callout', tone: 'proof', title: 'Expected Θ(n): a simple argument', blocks: [
          { t: 'p', text: 'Call a pivot **good** if its rank lies in the middle half of the current range of $m$ items. Then both sides have at most $3m/4$ items, so after a good pivot the range shrinks by a factor of $3/4$ or more. A uniform random pivot is good with probability about $1/2$. Group the iterations into **phases**: phase $t$ lasts while the range has between $(3/4)^(t+1) n$ and $(3/4)^t n$ items. A phase ends at its first good pivot, so its expected number of iterations is at most 2 (a geometric waiting time with success probability $1/2$), and each iteration in phase $t$ costs at most $(3/4)^t n$. By linearity, $E[work] ≤ Σ_t 2 · (3/4)^t n = 2n / (1 − 3/4) = 8n$. ∎' },
          { t: 'p', text: 'The exact constant is smaller. For the minimum, the expected number of comparisons is $2n − 2H_n ≈ 2n$; for the median it tends to $(2 + 2 ln 2) n ≈ 3.39n$. **Measured:** $3.38n$ for the median of $10⁵$ random items (mean of 20 runs). The worst case is still $Θ(n²)$ (every pivot at the wrong end), with probability vanishing quickly as $n$ grows.' },
        ] },
        { t: 'table', head: ['median of $10⁶$ random floats (CPython)', 'time'], rows: [
          ['`sorted(a)[n // 2]` (Timsort in C, $O(n log n)$)', '0.19 s'],
          ['quickselect, building sublists with comprehensions', '0.27 s'],
          ['quickselect in place (listing 5 style)', '0.33 s'],
          ['median of medians (listing 7), worst-case $O(n)$', '0.54 s'],
          ['`heapq.nsmallest(n // 2, a)[-1]`, $O(n log k)$ with $k = n/2$', '3.0 s'],
        ], caption: '**Theory against practice.** In CPython, sorting in C beats a linear-time algorithm written in Python at this size: the constant factor of the interpreter (about 30 times) outweighs the $log n ≈ 20$ factor. In compiled languages quickselect wins (C++ `std::nth_element` is introselect). For small $k$ a heap is best: `heapq.nlargest(10, a)` took 0.021 s against 0.23 s for quickselect.' },
      ],
    },
    {
      id: 'median-of-medians', title: 'Median of medians: worst-case linear selection', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Can selection be done in $O(n)$ in the **worst** case? Blum, Floyd, Pratt, Rivest and Tarjan (1973) showed yes, by choosing a pivot that is guaranteed to be near the middle (listing 7):' },
        { t: 'list', ordered: true, items: [
          'Split the items into groups of 5 and find the median of each group ($O(1)$ per group, $O(n)$ in total).',
          'Recursively select the median $p$ of those $⌈n/5⌉$ medians.',
          'Partition around $p$ and recurse into the side that contains rank $k$, as quickselect does.',
        ] },
        { t: 'p', text: '**Why $p$ is a good pivot.** Half of the group medians are $≤ p$, and each of those medians has two more items of its group below it: at least $3 · ⌈⌈n/5⌉/2⌉ − O(1) ≥ 3n/10 − 6$ items are $≤ p$. Symmetrically at least $3n/10 − 6$ are $≥ p$. So the recursive call in step 3 has at most $7n/10 + 6$ items, and $T(n) ≤ T(⌈n/5⌉) + T(7n/10 + 6) + an$.' },
        { t: 'callout', tone: 'proof', title: 'Solving the recurrence', blocks: [
          { t: 'p', text: 'The two recursive sizes add up to $n/5 + 7n/10 = 9n/10$ of the input, less than $n$, so in the recursion tree each level costs at most $9/10$ of the level above, and the total is at most $an(1 + 9/10 + (9/10)² + …) = 10an$. Formally, by substitution with the guess $T(n) ≤ cn$: $T(n) ≤ c(n/5 + 1) + c(7n/10 + 6) + an = 9cn/10 + 7c + an$, which is $≤ cn$ when $cn/10 − 7c ≥ an$. That holds for all $n ≥ 140$ with $c = 20a$ (and small $n$ are handled by a large enough constant). ∎' },
          { t: 'p', text: '**Why groups of 5 and not 3?** With groups of 3, the guarantee becomes "at least $n/3$ on each side", so $T(n) ≤ T(n/3) + T(2n/3) + an$. The sizes add up to $n$, every level costs $an$, and the result is $Θ(n log n)$. Groups of 5 (or 7) are the smallest that make the sizes add up to less than $n$.' },
        ] },
        { t: 'p', text: 'It is slower in practice than random quickselect (0.54 s against 0.33 s above, and the constant is about 3 to 5 times worse in compiled code), so libraries use quickselect and switch to median of medians only when progress stalls (introselect). Its value is the guarantee, and it answers an interview classic: "can you find the median in worst-case $O(n)$?".' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'sorting', state: { mode: 'quick' }, caption: 'Lomuto partition with a random pivot. Before each comparison, say whether `i` will move. *All equal* shows the weakness of this partition.' },
    { diagram: A([2, 1, 3, 4, 7, 5, 6, 8], [3]), caption: 'After the Lomuto partition of `[2, 8, 7, 1, 3, 5, 6, 4]` around 4: the pivot is at index 3, its final sorted position; `2 1 3` (all smaller) are on its left and `7 5 6 8` on its right, each part still unsorted. Worked example 1 traces every step.' },
    { diagram: BAL, caption: 'Perfect pivots on 15 items: every partition splits $m − 1$ items into two halves. Four levels, each costing at most $n$: $Θ(n log n)$.' },
    { diagram: CHAIN, caption: 'The worst case: a fixed last-item pivot on sorted input peels off one item per partition. Depth $n − 1$, work $n(n − 1)/2$.' },
    { diagram: A([1, 1, 2, 2, 2, 2, 3, 5, 4], [2, 3, 4, 5], { lt: 2, gt: 5 }), caption: 'A three-way partition around 2: `a[lo:lt]` $< 2$, `a[lt:gt + 1]` $= 2$ (highlighted, finished), `a[gt + 1:]` $> 2$. Only the outer parts are sorted further.' },
  ],

  // F — code
  code: [
    {
      id: 'lomuto', title: 'Lomuto partition and the basic quick sort',
      code: `def partition(a, lo, hi):
    """Partition a[lo..hi] (inclusive) around the pivot a[hi].
    Returns p with a[lo..p-1] < a[p] <= a[p+1..hi]."""
    pivot = a[hi]
    i = lo                             # a[lo:i] holds items < pivot
    for j in range(lo, hi):            # a[i:j] holds items >= pivot
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]          # the pivot goes between the regions
    return i

def quick_sort(a, lo=0, hi=None):
    """Sort a in place. Theta(n log n) on good pivots, Theta(n^2) on bad ones."""
    if hi is None:
        hi = len(a) - 1
    if lo < hi:                        # ranges of 0 or 1 items are sorted
        p = partition(a, lo, hi)
        quick_sort(a, lo, p - 1)       # the pivot itself is excluded
        quick_sort(a, p + 1, hi)
    return a

data = [2, 8, 7, 1, 3, 5, 6, 4]
print(partition(data, 0, 7), data)     # 3 [2, 1, 3, 4, 7, 5, 6, 8]
print(quick_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]`,
      walkthrough: [
        { lines: [4, 5], text: 'The pivot value is the last item. `i` is the boundary: everything before it is smaller than the pivot.' },
        { lines: [6, 9], text: 'Scan every other item once. A smaller item is swapped to position `i`, the first item of the "at least pivot" region, and both regions shift right by one. Larger or equal items stay put. This is the invariant proved in the deep dive.' },
        { lines: [10, 11], text: 'Swap the pivot into position `i`: smaller items to its left, the rest to its right. `i` is its final sorted index.' },
        { lines: [17, 20], text: 'Recurse on both sides of the pivot, never including it, so every call is on a strictly smaller range. Correct by strong induction on the range size.' },
        { lines: [23, 24], text: 'The partition alone already places 4 at index 3. With this fixed pivot rule, sorted input costs $n(n − 1)/2$ comparisons and recursion depth $n − 1$.' },
      ],
      tests: [
        { input: 'quick_sort([])', expected: '[]' },
        { input: 'quick_sort([3, 1, 2])', expected: '[1, 2, 3]' },
        { input: 'quick_sort([2, 2, 1, 1])', expected: '[1, 1, 2, 2]' },
        { input: 'quick_sort(list(range(10, 0, -1)))', expected: '[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]' },
      ],
    },
    {
      id: 'randomized', title: 'Randomized quick sort with an O(log n) stack',
      code: `import random

${PARTITION}
def quick_sort(a):
    """Sort a in place. Expected Theta(n log n) comparisons on every input
    (with distinct keys); recursion depth at most log2(n)."""
    def sort(lo, hi):
        while lo < hi:
            p = partition(a, lo, hi)
            if p - lo < hi - p:        # left part is the smaller one
                sort(lo, p - 1)
                lo = p + 1             # continue with the right part
            else:
                sort(p + 1, hi)
                hi = p - 1             # continue with the left part
    sort(0, len(a) - 1)
    return a

print(quick_sort(list(range(5000))) == list(range(5000)))   # True (no RecursionError)`,
      walkthrough: [
        { lines: [4, 5], text: 'Swap a uniformly random item into the pivot slot, then run the Lomuto partition of listing 1 unchanged. Every input now behaves like a random one, as far as pivots are concerned.' },
        { lines: [18, 25], text: 'Recursion handles the smaller part; the `while` loop continues with the larger part by moving `lo` or `hi`. This is tail-call elimination done by hand.' },
        { lines: [20, 21], text: 'The smaller part has at most half of the current range, so each recursive call at least halves the range: depth $≤ log₂ n$, about 13 for 5,000 items and 20 for a million.' },
        { lines: [29, 29], text: 'Sorted input of 5,000 items, which crashes listing 1 with `RecursionError`, now takes expected $O(n log n)$ time and a shallow stack.' },
      ],
      tests: [
        { input: 'quick_sort([])', expected: '[]' },
        { input: 'quick_sort([4, 1, 3, 9, 7])', expected: '[1, 3, 4, 7, 9]' },
        { input: 'quick_sort([2, 1])', expected: '[1, 2]' },
      ],
    },
    {
      id: 'three-way', title: 'Three-way quick sort for repeated keys',
      code: `import random

def quick_sort_3way(a):
    """Sort a in place. Expected O(n log k) for k distinct keys."""
    def sort(lo, hi):
        while lo < hi:
            pivot = a[random.randint(lo, hi)]
            lt, i, gt = lo, lo, hi     # < pivot | == pivot | unknown | > pivot
            while i <= gt:
                if a[i] < pivot:
                    a[lt], a[i] = a[i], a[lt]
                    lt += 1
                    i += 1
                elif a[i] > pivot:
                    a[i], a[gt] = a[gt], a[i]
                    gt -= 1            # the swapped-in item is unexamined
                else:
                    i += 1
            # a[lo:lt] < pivot, a[lt:gt+1] == pivot, a[gt+1:hi+1] > pivot
            if lt - lo < hi - gt:
                sort(lo, lt - 1)
                lo = gt + 1
            else:
                sort(gt + 1, hi)
                hi = lt - 1
    sort(0, len(a) - 1)
    return a

print(quick_sort_3way([2, 3, 1, 2, 5, 2, 1, 4, 2]))  # [1, 1, 2, 2, 2, 2, 3, 4, 5]
print(quick_sort_3way([7] * 100000) == [7] * 100000)  # True, in one linear pass`,
      walkthrough: [
        { lines: [7, 8], text: 'The pivot is a **value**, copied out, because the item holding it will move. Three boundaries split the range into four regions: `< pivot` before `lt`, `== pivot` from `lt` to `i`, unknown from `i` to `gt`, `> pivot` after `gt`.' },
        { lines: [9, 18], text: 'The Dutch-flag loop of chapter 5. A smaller item is swapped to the end of the left region; a larger one is swapped to the right region, and `i` does **not** advance, because the item swapped in from `gt` has not been examined. Each iteration shrinks the unknown region by one: linear time.' },
        { lines: [20, 25], text: 'Only the strictly smaller and strictly larger parts remain. The equal block, however large, is done. Smaller part first keeps the stack at $O(log n)$.' },
        { lines: [29, 29], text: 'All-equal input: the first partition puts everything in the equal block and the loop ends. Lomuto would make about $5 × 10⁹$ comparisons here.' },
      ],
      tests: [
        { input: 'quick_sort_3way([])', expected: '[]' },
        { input: 'quick_sort_3way([1])', expected: '[1]' },
        { input: 'quick_sort_3way([3, 3, 1, 1, 2, 2])', expected: '[1, 1, 2, 2, 3, 3]' },
        { input: 'quick_sort_3way([5, -1, 5, 0, -1])', expected: '[-1, -1, 0, 5, 5]' },
      ],
    },
    {
      id: 'hoare', title: 'Hoare partition (Advanced)',
      code: `def hoare_partition(a, lo, hi):
    """Returns j with lo <= j < hi and every item of a[lo..j] <= every
    item of a[j+1..hi]. The pivot is not necessarily at j."""
    pivot = a[(lo + hi) // 2]          # never a[hi]: see the pitfalls
    i, j = lo - 1, hi + 1
    while True:
        i += 1
        while a[i] < pivot:            # stops at an item >= pivot
            i += 1
        j -= 1
        while a[j] > pivot:            # stops at an item <= pivot
            j -= 1
        if i >= j:
            return j
        a[i], a[j] = a[j], a[i]        # both were on the wrong side

def quick_sort_hoare(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo < hi:
        j = hoare_partition(a, lo, hi)
        quick_sort_hoare(a, lo, j)     # j is included on the left
        quick_sort_hoare(a, j + 1, hi)
    return a

print(quick_sort_hoare([3, 8, 2, 5, 1, 4, 7, 6]))  # [1, 2, 3, 4, 5, 6, 7, 8]
print(quick_sort_hoare([2] * 8))                   # [2, 2, 2, 2, 2, 2, 2, 2]`,
      walkthrough: [
        { lines: [4, 5], text: 'The middle item as pivot. The indices start one step outside the range because each round begins by moving them.' },
        { lines: [7, 12], text: '`i` skips items that already belong left (smaller than the pivot); `j` skips items that belong right. Equal items stop both scans, which is why equal keys are swapped and split evenly.' },
        { lines: [13, 15], text: 'If the indices have met or crossed, everything up to `j` is $≤$ the pivot and everything after is $≥$ it. Otherwise `a[i]` belongs right and `a[j]` belongs left: swap them. The swapped items then stop the next scans, so the indices never leave the range.' },
        { lines: [21, 23], text: 'Unlike Lomuto, the split point `j` belongs to the **left** call. Recursing on `lo..j-1` would skip an item that is not necessarily in place.' },
      ],
      tests: [
        { input: 'quick_sort_hoare([])', expected: '[]' },
        { input: 'quick_sort_hoare([2, 1])', expected: '[1, 2]' },
        { input: 'quick_sort_hoare([1, 2])', expected: '[1, 2]' },
        { input: 'quick_sort_hoare([5, 5, 1, 5, 0])', expected: '[0, 1, 5, 5, 5]' },
      ],
    },
    {
      id: 'quickselect', title: 'Quickselect with a three-way partition',
      code: `import random

def quickselect(a, k):
    """The item at index k of sorted(a) (k = 0 is the minimum).
    Reorders a. Expected Theta(n); worst case Theta(n^2)."""
    if not 0 <= k < len(a):
        raise IndexError('k out of range')
    lo, hi = 0, len(a) - 1             # the answer is always in a[lo..hi]
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:                 # three-way partition, as in listing 3
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1                # the answer is smaller than pivot
        elif k > gt:
            lo = gt + 1                # the answer is larger than pivot
        else:
            return pivot               # index k is inside the equal block

nums = [9, 1, 8, 2, 7, 3, 6]
print(quickselect(nums[:], 0), quickselect(nums[:], 3))   # 1 6
print(quickselect([3, 2, 3, 1, 2, 4, 5, 5, 6], 9 - 4))    # 4 (4th largest)`,
      walkthrough: [
        { lines: [6, 8], text: 'Validate $k$ first: with an out-of-range $k$ the loop would run off the range. The invariant: the item of sorted rank $k$ is in `a[lo..hi]`, everything before `lo` is $≤$ it and everything after `hi` is $≥$ it.' },
        { lines: [10, 21], text: 'One three-way partition of the current range. Afterwards `a[lt..gt]` holds every copy of the pivot, at exactly the indices those copies have in sorted order.' },
        { lines: [22, 27], text: 'Keep only the side that contains index $k$. There is no recursion: one part is discarded each time, so the loop needs $O(1)$ extra space.' },
        { lines: [31, 31], text: 'The $k$-th **largest** is the item at index $n − k$ in sorted order: here $9 − 4 = 5$, and `sorted(...)` is `[1, 2, 2, 3, 3, 4, 5, 5, 6]`, so the answer is 4.' },
      ],
      tests: [
        { input: 'quickselect([5], 0)', expected: '5' },
        { input: 'quickselect([3, 1, 2], 2)', expected: '3' },
        { input: 'quickselect([2, 2, 2, 2], 1)', expected: '2' },
        { input: 'quickselect(list(range(100, 0, -1)), 49)', expected: '50' },
      ],
    },
    {
      id: 'count', title: 'Checking the expected comparison count',
      code: `import random

def comparisons(a):
    """Comparisons made by randomized Lomuto quick sort on a copy of a."""
    a, count = a[:], 0
    def sort(lo, hi):
        nonlocal count
        while lo < hi:
            r = random.randint(lo, hi)
            a[r], a[hi] = a[hi], a[r]
            pivot, i = a[hi], lo
            for j in range(lo, hi):
                count += 1
                if a[j] < pivot:
                    a[i], a[j] = a[j], a[i]
                    i += 1
            a[i], a[hi] = a[hi], a[i]
            if i - lo < hi - i:
                sort(lo, i - 1); lo = i + 1
            else:
                sort(i + 1, hi); hi = i - 1
    sort(0, len(a) - 1)
    return count

def expected(n):                       # 2(n + 1) H_n - 4n
    return 2 * (n + 1) * sum(1 / k for k in range(1, n + 1)) - 4 * n

random.seed(1)
n = 1000
runs = [comparisons(list(range(n))) for _ in range(200)]   # sorted input!
print(round(expected(n)), round(sum(runs) / len(runs)))     # 10986 10998`,
      walkthrough: [
        { lines: [3, 23], text: 'Listing 2 with a counter on the one comparison in the partition loop.' },
        { lines: [25, 26], text: 'The exact expectation from the indicator-variable proof.' },
        { lines: [30, 31], text: 'The input is **sorted**, the worst case of listing 1, and the average still matches the formula: with a random pivot the input order does not matter. With `random.seed(1)` it prints 10986 10998; other seeds give averages within about 0.5% of the formula.' },
      ],
      tests: [
        { input: 'comparisons([])', expected: '0' },
        { input: 'comparisons([1])', expected: '0' },
        { input: 'comparisons([2, 1])', expected: '1' },
        { input: 'round(expected(3), 4)', expected: '2.6667' },
      ],
    },
    {
      id: 'median-of-medians', title: 'Median of medians: worst-case linear selection (Advanced)',
      code: `def select(a, k):
    """The item at index k of sorted(a), in worst-case O(n) time."""
    if len(a) <= 5:
        return sorted(a)[k]
    groups = [a[i:i + 5] for i in range(0, len(a), 5)]
    medians = [sorted(g)[len(g) // 2] for g in groups]     # O(1) per group
    pivot = select(medians, len(medians) // 2)              # T(n/5)
    smaller = [x for x in a if x < pivot]
    equal = [x for x in a if x == pivot]
    if k < len(smaller):
        return select(smaller, k)                           # <= 7n/10 + 6 items
    if k < len(smaller) + len(equal):
        return pivot
    larger = [x for x in a if x > pivot]
    return select(larger, k - len(smaller) - len(equal))    # <= 7n/10 + 6 items

print(select([9, 1, 8, 2, 7, 3, 6, 5, 4, 0, 11, 10], 5))   # 5
print(select(list(range(1000, 0, -1)), 499))               # 500`,
      walkthrough: [
        { lines: [3, 4], text: 'Small inputs are sorted directly: constant time.' },
        { lines: [5, 7], text: 'Medians of groups of five, then the median of those medians, found by the same function recursively. That pivot has at least about $3n/10$ items on each side.' },
        { lines: [8, 15], text: 'Partition into three lists, then recurse into the one containing rank $k$, which has at most $7n/10 + 6$ items. $T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n) = O(n)$, because $1/5 + 7/10 < 1$.' },
      ],
      tests: [
        { input: 'select([3], 0)', expected: '3' },
        { input: 'select([2, 2, 2, 1, 1, 1, 3], 3)', expected: '2' },
        { input: 'select(list(range(50)), 0)', expected: '0' },
        { input: 'select(list(range(50)), 49)', expected: '49' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'partition of $m$ items (Lomuto, Hoare or three-way)', best: '$Θ(m)$', average: '$Θ(m)$', worst: '$Θ(m)$', space: '$O(1)$', why: 'One pass; Lomuto makes exactly $m − 1$ comparisons, three-way at most $2(m − 1)$.' },
      { operation: 'quick sort, fixed pivot rule', best: '$Θ(n log n)$', average: '$Θ(n log n)$ over random inputs', worst: '$Θ(n²)$', space: '$O(n)$ stack naive', why: 'Balanced splits give $2T(n/2) + Θ(n)$; a min or max pivot every time gives $T(n − 1) + Θ(n) = n(n − 1)/2$. Sorted input with last-item pivot: 499,500 comparisons for $n = 1000$.' },
      { operation: 'quick sort, random pivot (distinct keys)', best: '$Θ(n log n)$', average: 'expected $2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n$', worst: '$Θ(n²)$, with vanishing probability', space: '$O(log n)$ with smaller side first', why: 'Indicator variables: $zᵢ$ and $zⱼ$ are compared with probability $2/(j − i + 1)$. Measured 11,018 against 10,986 for $n = 1000$.' },
      { operation: 'Lomuto on all-equal keys', worst: '$Θ(n²)$, any pivot', space: '$O(log n)$', why: 'No item is smaller than the pivot, so every split is $0 : m − 1$. Measured 2.2 s for $10⁴$ equal items.' },
      { operation: 'three-way quick sort, $k$ distinct keys', best: '$Θ(n)$ (all equal)', average: 'expected $O(n log k)$', space: '$O(log n)$', why: 'Each partition finishes a whole block of equal keys; there are only $k$ blocks.' },
      { operation: 'quickselect, random pivot', best: '$Θ(n)$', average: 'expected $Θ(n)$: $≈ 3.39n$ comparisons for the median', worst: '$Θ(n²)$', space: '$O(1)$ iterative', why: 'Good pivots (middle half) arrive every 2 iterations in expectation and shrink the range by $3/4$: $E ≤ 8n$.' },
      { operation: 'median of medians', worst: '$Θ(n)$', space: '$O(n)$ (lists) or $O(log n)$ in place', why: '$T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n)$; the sizes sum to $9n/10$.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Randomized quick sort makes 26% more comparisons than merge sort (11,018 against 8,732 at $n = 1000$) and is still the usual choice for arrays in compiled languages: in place, sequential, cache-friendly. In CPython all hand-written sorts are 12 to 15 times slower than `list.sort` (0.15 to 0.21 s against 0.012 s for $10⁵$ items), and even selection is faster by sorting in C (0.19 s) than by quickselect in Python (0.33 s) for $10⁶$ items. Use the library in Python; know the algorithms for the analysis and for languages where they are the library.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'One Lomuto partition, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Partition `[2, 8, 7, 1, 3, 5, 6, 4]` with listing 1 (pivot = last item = 4). Track `i`, `j` and the swaps.' }],
      steps: [
        { text: '**j = 0:** `a[0] = 2 < 4`: swap `a[0]` with itself, `i = 1`. **j = 1:** 8 ≥ 4, skip. **j = 2:** 7 ≥ 4, skip.', state: A([2, 8, 7, 1, 3, 5, 6, 4], [0], { i: 1, j: 3 }) },
        { text: '**j = 3:** `1 < 4`: swap `a[1] = 8` and `a[3] = 1`, `i = 2`. Array `[2, 1, 7, 8, 3, 5, 6, 4]`.', state: A([2, 1, 7, 8, 3, 5, 6, 4], [0, 1], { i: 2, j: 4 }) },
        { text: '**j = 4:** `3 < 4`: swap `a[2] = 7` and `a[4] = 3`, `i = 3`. Array `[2, 1, 3, 8, 7, 5, 6, 4]`. **j = 5, 6:** 5 and 6 are $≥ 4$, skip.', state: A([2, 1, 3, 8, 7, 5, 6, 4], [0, 1, 2], { i: 3 }) },
        { text: '**Final swap:** `a[3] = 8` and `a[7] = 4`. Result `[2, 1, 3, 4, 7, 5, 6, 8]`, return 3. Seven comparisons ($m − 1$), three useful swaps.', state: A([2, 1, 3, 4, 7, 5, 6, 8], [3]) },
      ],
      takeaway: 'Lomuto keeps two regions behind the scan, "smaller" and "at least the pivot", and drops the pivot between them at the end. The pivot is then in its final place.',
    },
    {
      title: 'The worst case, counted', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 1 on the sorted list `[1, 2, 3, 4, 5, 6]`. Count the comparisons and the recursion depth.' }],
      steps: [
        { text: '**First partition:** pivot 6; all five others are smaller, so they stay in place and 6 stays at index 5. Five comparisons; the right part is empty, the left part is `[1, 2, 3, 4, 5]`.' },
        { text: '**Next partitions:** pivot 5 (4 comparisons), then 4 (3), 3 (2), 2 (1). Each call leaves one part empty and the other one item shorter.', state: CHAIN },
        { text: '**Total:** $5 + 4 + 3 + 2 + 1 = 15 = 6 · 5 / 2$ comparisons, recursion depth 5. For $n$ items: $n(n − 1)/2$ comparisons, depth $n − 1$.' },
        { text: '**With a random pivot** the expected count for $n = 6$ is $2 · 7 · H₆ − 24 = 14 · 2.45 − 24 = 10.3$ comparisons, for this input and every other.' },
      ],
      takeaway: 'A pivot that is always an extreme turns the recursion tree into a path: $Θ(n²)$ time and $Θ(n)$ depth. Randomizing the pivot removes every specific bad input.',
    },
    {
      title: 'Which pairs get compared? The expected count for n = 5', level: 'medium',
      problem: [{ t: 'p', text: 'Randomized quick sort sorts the values 1 to 5. Find the probability that 1 and 5 are compared, that 2 and 3 are compared, and the expected total number of comparisons, using the indicator argument.' }],
      steps: [
        { text: '**1 and 5:** $Z = {1, 2, 3, 4, 5}$. They are compared exactly when the first pivot from $Z$ is 1 or 5. The first pivot overall is from $Z$ and uniform: $P = 2/5$. If it is 3, say, 1 goes left and 5 goes right forever.' },
        { text: '**2 and 3:** $Z = {2, 3}$ has no item between them, so whichever of them is chosen first is compared with the other: $P = 2/2 = 1$. Neighbours in sorted order are **always** compared (no other algorithm could tell their order either).' },
        { text: '**All pairs by distance $d$:** 4 pairs at distance 1 (probability 1), 3 at distance 2 ($2/3$), 2 at distance 3 ($2/4$), 1 at distance 4 ($2/5$). $E[C] = 4 + 2 + 1 + 0.4 = 7.4$.' },
        { text: '**Check with the formula:** $2(n + 1)Hₙ − 4n = 12 · (137/60) − 20 = 27.4 − 20 = 7.4$. The lower bound is $⌈log₂ 120⌉ = 7$; the worst case is $5 · 4/2 = 10$.' },
      ],
      takeaway: 'Two items are compared exactly when one of them is the first pivot chosen among the values between them. Far-apart values are rarely compared, which is where the $log n$ comes from.',
    },
    {
      title: 'Quickselect: the 4th smallest', level: 'medium',
      problem: [{ t: 'p', text: 'Find the item at sorted index $k = 3$ of `[9, 1, 8, 2, 7, 3, 6]` with quickselect. Suppose the random pivots turn out to be 7, then 2, then 6.' }],
      steps: [
        { text: '**Pivot 7** on the whole range: smaller `{1, 2, 3, 6}` (4 items) go left, 7 is at index 4, larger `{9, 8}` go right. $k = 3 < 4$: keep the left part, indices 0 to 3. The right part is never touched again.', state: A([1, 2, 3, 6, 7, 9, 8], [0, 1, 2, 3], { lo: 0, hi: 3 }) },
        { text: '**Pivot 2** on `[1, 2, 3, 6]` (the exact arrangement depends on the partition): 1 goes left, 2 lands at index 1. $k = 3 > 1$: keep indices 2 to 3, the items `{3, 6}`.' },
        { text: '**Pivot 6** on `{3, 6}`: 3 goes left, 6 lands at index 3 $= k$. **Answer: 6.** Check: `sorted` gives `[1, 2, 3, 6, 7, 8, 9]`, and index 3 holds 6.', state: A([1, 2, 3, 6, 7, 9, 8], [3]) },
        { text: '**Work:** partitions of 7, 4 and 2 items: at most $6 + 3 + 1 = 10$ comparisons with Lomuto (the three-way loop of listing 5 makes up to twice as many). Quick sort would also have had to sort `{9, 8}` and `{1}`. In expectation the ranges shrink geometrically, so the total is linear.' },
      ],
      takeaway: 'Quickselect partitions like quick sort but follows only the side that contains index $k$, so the work is a geometric series rather than $log n$ full levels.',
    },
    {
      title: 'Why few distinct values break Lomuto', level: 'hard',
      problem: [{ t: 'p', text: '$10⁵$ items, each one of 0, 1, 2, 3 (about 25,000 copies of each). Estimate the comparisons made by randomized Lomuto quick sort and by three-way quick sort, and explain the measured 59 s against 0.013 s.' }],
      steps: [
        { text: '**Lomuto, early on:** a random pivot, say 1, splits by "$< 1$" and "$≥ 1$". The 0s go left; the 1s, 2s and 3s go right. Partitioning is fine while different values are mixed: after a few levels, ranges contain a single value.' },
        { text: '**Lomuto on a block of $b$ equal items:** nothing is smaller than the pivot, so the pivot lands at the front and the other $b − 1$ items stay on one side. The block shrinks by one per partition: $b(b − 1)/2$ comparisons. With $b ≈ 25,000$: $3.1 × 10⁸$ per value, about $1.25 × 10⁹$ for the four blocks.' },
        { text: '**Three-way:** the first partition finishes every copy of its pivot. Each of the four values is a pivot once, on a range of at most $n$ items: at most $4n$ partition steps, about $4 × 10⁵$ iterations.', state: A([0, 0, 1, 1, 2, 2, 3, 3], [2, 3]) },
        { text: '**Measured ratio:** $59 / 0.013 ≈ 4,500$, the same order as $1.25 × 10⁹ / 4 × 10⁵ ≈ 3,000$. (Hoare, 0.15 s, avoids the collapse differently: equal items stop both scans, so they are split evenly and each block costs $Θ(b log b)$.)' },
      ],
      takeaway: 'The expected-time proof assumes distinct keys. Real data has duplicates (ages, ratings, booleans), so a production quick sort must either partition three ways or split equal keys evenly.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Including the pivot in a recursive call (Lomuto)', blocks: [
      { t: 'p', text: '`quick_sort(a, lo, p)` instead of `quick_sort(a, lo, p - 1)` recurses on the same range forever when the pivot is the largest item ($p = hi$). After a Lomuto partition, the pivot is in its final place: exclude it from both calls.' },
    ] },
    { kind: 'mistake', title: 'Mixing up Lomuto and Hoare splits', blocks: [
      { t: 'p', text: 'Hoare returns a split point `j`, not the pivot\'s position. Its recursion is `lo..j` and `j + 1..hi`. Using Lomuto\'s `lo..j − 1` skips an item that may not be in place: `[2, 3, 1]` comes out as `[2, 1, 3]`. And Hoare with pivot `a[hi]` loops forever on `[1, 2]`: both scans stop at index 1, it returns `hi`, and the left call is the whole range again.' },
    ] },
    { kind: 'mistake', title: 'Forgetting that the pivot value moves', blocks: [
      { t: 'p', text: 'In the three-way partition, comparing against `a[p]` for a stored index `p` is wrong, because the pivot item is swapped during the loop. Copy the pivot **value** first (`pivot = a[r]`), as listings 3 and 5 do.' },
    ] },
    { kind: 'misconception', title: '"Quick sort is O(n log n)"', blocks: [
      { t: 'p', text: 'Only in expectation (random pivot) or on average over random inputs (fixed pivot). The worst case is $Θ(n²)$. In an interview say "expected $O(n log n)$, worst case $O(n²)$, avoided in practice by random pivots or introsort".' },
    ] },
    { kind: 'misconception', title: '"A random pivot assumes random input"', blocks: [
      { t: 'p', text: 'It is the other way round. A fixed pivot rule is fast **on average over inputs**, which is useless when the input is sorted, or chosen by an adversary. A random pivot is fast in expectation **for every input**: the randomness is in the algorithm, so no input is bad.' },
    ] },
    { kind: 'edge-case', title: 'Duplicates, sorted input, tiny ranges', blocks: [
      { t: 'p', text: 'Test `[]`, one item, two items in both orders, sorted and reverse-sorted input (fixed pivots collapse), all-equal input (Lomuto collapses even with random pivots), and few distinct values. For quickselect also test $k = 0$, $k = n − 1$ and $k$ inside a block of duplicates.' },
    ] },
    { kind: 'interview-pitfall', title: 'k-th largest versus k-th smallest, and 1-based k', blocks: [
      { t: 'p', text: 'Problems usually state $k$ 1-based and ask for the $k$-th **largest**: that is index $n − k$ of the sorted order (0-based). The 1st largest is index $n − 1$. Off-by-one here returns a neighbour of the right answer, which small tests may not catch. Also state the trade-off: sorting is $O(n log n)$ and simplest, a size-$k$ heap is $O(n log k)$ and works on streams, quickselect is expected $O(n)$ but reorders the input.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'divide-and-conquer', note: 'Quick sort is the other model divide-and-conquer sort: the work is in the divide (partition), and the combine is empty ([Divide and Conquer](#divide-and-conquer)).' },
    { pattern: 'two-pointers', note: 'Every partition is a two-pointer pass with regions of fixed meaning: Lomuto (same direction), Hoare (opposite ends), three-way (Dutch flag). The same loops solve "move zeroes", "sort colors", "segregate evens and odds" ([Two Pointers](#two-pointers)).' },
    { pattern: 'top-k', note: '"$k$-th largest", "$k$ closest", "top $k$ frequent": quickselect in expected $O(n)$, a size-$k$ heap in $O(n log k)$ ([Heap Patterns](#heap-patterns)), or sorting in $O(n log n)$. Quickselect returns the top $k$ unordered as a by-product: everything left of index $k$.' },
    { pattern: 'sorting', note: 'When an unstable in-place sort with a small stack is wanted (or the language\'s default sort is one), it is a quick sort variant. When only one order statistic is needed, do not sort: select.' },
  ],

  // K — problems
  problems: [
    {
      id: 'quick-sort/pivot-partition', title: 'Partition around a pivot, keeping the order', level: 'beginner', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Given `nums` and a value `pivot`, return a list in which every item smaller than `pivot` comes first, then every item equal to it, then every item larger. Within the smaller group and within the larger group, items must keep their **original relative order**.' }],
      examples: [
        { input: 'nums = [9, 12, 5, 10, 14, 3, 10], pivot = 10', output: '[9, 5, 3, 10, 10, 12, 14]' },
        { input: 'nums = [-3, 4, 3, 2], pivot = 2', output: '[-3, 2, 4, 3]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '`pivot` occurs in `nums` (but the solution should not depend on it).'],
      hints: [
        'Would Lomuto\'s partition keep the original order? Try it on the first example.',
        'It does not: swaps jump items over each other. An in-place partition is not stable.',
        'Use extra space: collect the three groups in one pass each (or one pass with three lists) and concatenate.',
      ],
      bruteForce: {
        idea: 'Sort by the group number $0$, $1$ or $2$. Python\'s sort is stable, so the order inside each group is kept.',
        code: `def pivot_array(nums, pivot):
    return sorted(nums, key=lambda x: (x > pivot) - (x < pivot))`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Three list comprehensions, one per group, in input order.',
        code: `def pivot_array(nums, pivot):
    smaller = [x for x in nums if x < pivot]
    equal = [x for x in nums if x == pivot]
    larger = [x for x in nums if x > pivot]
    return smaller + equal + larger`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every item satisfies exactly one of $x < pivot$, $x = pivot$, $x > pivot$, so each item lands in exactly one group and the output is a permutation of the input. A comprehension visits `nums` from left to right, so each group lists its items in their original order. The concatenation puts the groups in the required order. This is the "three lists" partition of median of medians; the in-place partitions of this chapter trade this stability for $O(1)$ extra space.' },
      ],
      tests: [
        { input: 'pivot_array([9, 12, 5, 10, 14, 3, 10], 10)', expected: '[9, 5, 3, 10, 10, 12, 14]' },
        { input: 'pivot_array([-3, 4, 3, 2], 2)', expected: '[-3, 2, 4, 3]' },
        { input: 'pivot_array([1], 1)', expected: '[1]' },
        { input: 'pivot_array([5, 4, 3], 4)', expected: '[3, 4, 5]' },
      ],
    },
    {
      id: 'quick-sort/kth-largest', title: 'Kth largest element, in expected linear time', level: 'easy', patterns: ['top-k'],
      statement: [{ t: 'p', text: 'Return the $k$-th largest item of `nums` (1-based $k$, counting duplicates: in `[3, 3, 2]` the 2nd largest is 3). [Heaps](#heaps) solved this with a size-$k$ heap in $O(n log k)$; solve it in expected $O(n)$.' }],
      examples: [
        { input: 'nums = [3, 2, 1, 5, 6, 4], k = 2', output: '5' },
        { input: 'nums = [3, 2, 3, 1, 2, 4, 5, 5, 6], k = 4', output: '4' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$−10⁴ ≤ nums[i] ≤ 10⁴$'],
      hints: [
        'Which index of the sorted list holds the $k$-th largest?',
        'Index $n − k$. Now you need the item of sorted rank $n − k$ without sorting.',
        'Quickselect: partition with a random pivot and continue only in the side that contains index $n − k$. Use a three-way partition, because the values repeat a lot (only 20,001 possible values).',
      ],
      bruteForce: {
        idea: 'Sort and index.',
        code: `def find_kth_largest(nums, k):
    return sorted(nums)[len(nums) - k]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Quickselect for index $n − k$ with random pivots and a three-way partition (listing 5).',
        code: `import random

def find_kth_largest(nums, k):
    a = nums[:]                        # do not reorder the caller's list
    target = len(a) - k                # sorted index of the k-th largest
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if target < lt:
            hi = lt - 1
        elif target > gt:
            lo = gt + 1
        else:
            return pivot`,
        time: 'expected $O(n)$, worst $O(n²)$', space: '$O(n)$ for the copy ($O(1)$ if reordering the input is allowed)',
      },
      whyItWorks: [
        { t: 'p', text: 'Exactly $k − 1$ items are larger than or tied after the $k$-th largest in sorted order, so it sits at index $n − k$. The loop keeps the invariant of listing 5: the item of sorted rank `target` is in `a[lo..hi]`, with everything before `lo` no larger and everything after `hi` no smaller. After a three-way partition, the copies of the pivot occupy exactly their sorted indices `lt..gt`, so if `target` is among them the answer is the pivot; otherwise the answer is in the side containing `target`. Expected linear time follows from the phase argument: a pivot from the middle half arrives every two iterations in expectation and cuts the range to at most $3/4$. With many duplicates, the three-way split finishes a whole block of equal values at once, which a two-way Lomuto partition would not.' },
      ],
      tests: [
        { input: 'find_kth_largest([3, 2, 1, 5, 6, 4], 2)', expected: '5' },
        { input: 'find_kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4)', expected: '4' },
        { input: 'find_kth_largest([1], 1)', expected: '1' },
        { input: 'find_kth_largest([7, 7, 7, 7], 3)', expected: '7' },
        { input: 'find_kth_largest(list(range(1000)), 1)', expected: '999' },
      ],
    },
    {
      id: 'quick-sort/k-closest', title: 'K closest points to the origin', level: 'medium', patterns: ['top-k'],
      statement: [{ t: 'p', text: 'Given a list of points `[x, y]` and $k$, return the $k$ points closest to the origin by Euclidean distance, in any order. The answer is guaranteed to be unique (no tie at the boundary). Aim for expected $O(n)$.' }],
      examples: [
        { input: 'points = [[1, 3], [-2, 2]], k = 1', output: '[[-2, 2]]', explanation: 'Squared distances 10 and 8.' },
        { input: 'points = [[3, 3], [5, -1], [-2, 4]], k = 2', output: '[[3, 3], [-2, 4]] (any order)' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁴$', '$−10⁴ ≤ x, y ≤ 10⁴$'],
      hints: [
        'Compare squared distances $x² + y²$: the square root is monotone, so it does not change the order, and integers avoid rounding.',
        'After a partition at index $p$, the $p$ items to the left are the $p$ closest. If $p = k$ you are done.',
        'Quickselect on the key, keeping the prefix: when the loop stops, `a[:k]` holds the answer, unordered.',
      ],
      bruteForce: {
        idea: 'Sort by squared distance and take the first $k$.',
        code: `def k_closest(points, k):
    return sorted(points, key=lambda p: p[0] * p[0] + p[1] * p[1])[:k]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Quickselect on the key $x² + y²$ (three-way partition of index ranges), then return the first $k$ items.',
        code: `import random

def k_closest(points, k):
    a = [(p[0] * p[0] + p[1] * p[1], p) for p in points]
    lo, hi = 0, len(a) - 1
    while lo < hi:
        pivot = a[random.randint(lo, hi)][0]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i][0] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i][0] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k <= lt:                    # the k closest are inside a[lo:lt]
            hi = lt - 1
        elif k > gt + 1:               # a[:gt+1] is part of the answer
            lo = gt + 1
        else:                          # the boundary falls in the equal block
            break
    return [p for _, p in a[:k]]`,
        time: 'expected $O(n)$', space: '$O(n)$ for the keyed copy',
      },
      whyItWorks: [
        { t: 'p', text: 'We need the **set** of items with the $k$ smallest keys, which is everything before index $k$ once the item of rank $k − 1$ is in place with smaller-or-equal keys to its left. **Invariant:** everything before `lo` has a key $≤$ every key in `a[lo..hi]`, everything after `hi` has a key $≥$ them, and the boundary index $k$ lies in $[lo, hi + 1]$. After partitioning `a[lo..hi]` into `< | == | >`: if $k ≤ lt$ the boundary is inside the smaller part; if $k > gt + 1$ the whole prefix through `gt` belongs to the answer and the boundary is in the larger part; otherwise the boundary falls in or at the edge of the equal block, so `a[:k]` consists of everything smaller plus some equal keys (with a unique answer, there is no tie across the boundary). The loop also stops when `lo == hi`, a range of one item, which is then the rank-($k − 1$) item. The expected cost is quickselect\'s, $O(n)$; the order of the output is arbitrary, which the problem allows.' },
      ],
      tests: [
        { input: 'k_closest([[1, 3], [-2, 2]], 1)', expected: '[[-2, 2]]' },
        { input: 'sorted(k_closest([[3, 3], [5, -1], [-2, 4]], 2))', expected: '[[-2, 4], [3, 3]]' },
        { input: 'sorted(k_closest([[0, 1], [1, 0], [2, 2]], 2))', expected: '[[0, 1], [1, 0]]' },
        { input: 'k_closest([[5, 5]], 1)', expected: '[[5, 5]]' },
        { input: 'sorted(k_closest([[i, 0] for i in range(100, 0, -1)], 3))', expected: '[[1, 0], [2, 0], [3, 0]]' },
      ],
    },
    {
      id: 'quick-sort/wiggle-sort-ii', title: 'Wiggle sort II: strict zig-zag via the median', level: 'hard', patterns: ['top-k', 'two-pointers'],
      statement: [{ t: 'p', text: 'Reorder `nums` in place so that `nums[0] < nums[1] > nums[2] < nums[3] > …` (strict). A valid answer is guaranteed to exist; return `nums`. Any valid arrangement is accepted: the tests check it with `is_wiggle` and that the items are unchanged. Aim for expected $O(n)$ time. (Chapter 30 solved the non-strict version with adjacent swaps; strictness makes that approach fail on duplicates.)' }],
      examples: [
        { input: 'nums = [1, 5, 1, 1, 6, 4]', output: '[1, 6, 1, 5, 1, 4] (one valid answer)' },
        { input: 'nums = [1, 3, 2, 2, 3, 1]', output: '[2, 3, 1, 3, 1, 2] (one valid answer)' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$0 ≤ nums[i] ≤ 5000$', 'A valid answer exists.'],
      hints: [
        'Put the smaller half of the values on the even indices and the larger half on the odd indices. Then every even item is at most its neighbours. When can it fail to be **strictly** smaller?',
        'Only when an even slot and a neighbouring odd slot both hold the median value $m$. Place the copies of $m$ as far apart as possible: fill the smaller half **in reverse** (largest first) and the larger half in reverse too.',
        'You do not need the halves sorted, only split at the median: find $m$ with quickselect, then partition into `< m`, `== m`, `> m`.',
      ],
      bruteForce: {
        idea: 'Sort, split at $h = ⌈n/2⌉$, and write the two halves into the even and odd slots, each in reverse.',
        code: `def wiggle_sort(nums):
    s = sorted(nums)
    h = (len(s) + 1) // 2
    nums[::2] = s[:h][::-1]            # smaller half, largest first
    nums[1::2] = s[h:][::-1]           # larger half, largest first
    return nums

def is_wiggle(a):                      # checker used by the tests
    return all((a[i] < a[i + 1]) if i % 2 == 0 else (a[i] > a[i + 1])
               for i in range(len(a) - 1))`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Replace the sort by quickselect for the median $m$ and a three-way partition around it. The reversed-halves placement only needs "every small-half item $≤ m ≤$ every large-half item".',
        code: `import random

def three_way(a, pivot):
    lt, i, gt = 0, 0, len(a) - 1
    while i <= gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            a[i], a[gt] = a[gt], a[i]
            gt -= 1
        else:
            i += 1

def select(a, k):                      # quickselect: the item at sorted index k
    a = a[:]
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]
                lt += 1
                i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]
                gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1
        elif k > gt:
            lo = gt + 1
        else:
            return pivot

def wiggle_sort(nums):
    n = len(nums)
    h = (n + 1) // 2
    m = select(nums, h - 1)            # small half = sorted indices 0..h-1
    s = nums[:]
    three_way(s, m)                    # s = [< m | == m | > m]
    nums[::2] = s[:h][::-1]
    nums[1::2] = s[h:][::-1]
    return nums

def is_wiggle(a):
    return all((a[i] < a[i + 1]) if i % 2 == 0 else (a[i] > a[i + 1])
               for i in range(len(a) - 1))`,
        time: 'expected $O(n)$', space: '$O(n)$ (an $O(1)$-space version maps indices "virtually"; it is the same idea)',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $S$ be the first $h = ⌈n/2⌉$ items of the partitioned list and $L$ the rest. Every item of $S$ is $≤ m ≤$ every item of $L$ ($m$ is the item at sorted index $h − 1$, so the partition puts exactly the right items in $S$, up to which copies of $m$ go where). Even slots get $S$ reversed and odd slots get $L$ reversed, so each adjacent pair compares an $S$ item with an $L$ item and the required inequality holds non-strictly. It fails only if both items equal $m$.' },
        { t: 'p', text: '**Copies of $m$ never meet.** Reversed, $S$ starts with its $a$ copies of $m$ (they were at its end) and $L$ ends with its $b$ copies (they were at its start). The even slot $2i$ holds $S$\'s item $i$, the odd slot $2i + 1$ holds $L$\'s item $i$. An $m$–$m$ neighbour needs some index $i < a$ with $i ≥ |L| − b$ (slots $2i, 2i + 1$) or $i + 1 < a$ with $i ≥ |L| − b$ (slots $2i + 1, 2i + 2$); either needs $b ≥ 1$ and $a + b ≥ |L| + 1$. In a valid wiggle no two equal items are adjacent, so $m$ occurs at most $⌈n/2⌉$ times. If $n$ is even, $a + b ≤ n/2 = |L|$: no conflict. If $n$ is odd and $a + b = ⌈n/2⌉ = |L| + 1$, the copies of $m$ must fill every even slot of the valid answer, so no item is smaller than $m$, $S$ consists of copies of $m$ only ($a = h$) and $b = 0$: again no conflict. ∎' },
      ],
      tests: [
        { input: 'is_wiggle(wiggle_sort([1, 5, 1, 1, 6, 4]))', expected: 'True' },
        { input: 'sorted(wiggle_sort([1, 5, 1, 1, 6, 4]))', expected: '[1, 1, 1, 4, 5, 6]' },
        { input: 'is_wiggle(wiggle_sort([1, 3, 2, 2, 3, 1]))', expected: 'True' },
        { input: 'wiggle_sort([4, 5, 5, 6])', expected: '[5, 6, 4, 5]' },
        { input: 'is_wiggle(wiggle_sort([1, 1, 2, 1, 2, 2, 1]))', expected: 'True' },
        { input: 'wiggle_sort([7])', expected: '[7]' },
      ],
    },
    {
      id: 'quick-sort/nuts-and-bolts', title: 'Nuts and bolts', level: 'interview', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'There are $n$ nuts and $n$ bolts of $n$ distinct sizes; each nut fits exactly one bolt. You **cannot** compare two nuts or two bolts with each other, only a nut with a bolt: `fits(nut, bolt)` returns −1 if the nut is too small, 0 if it fits, 1 if it is too large. Return the list of matching `(nut, bolt)` pairs, ordered from the smallest size to the largest, using expected $O(n log n)$ calls to `fits`.' },
      ],
      examples: [
        { input: 'nuts = [3, 1, 2], bolts = [2, 3, 1]', output: '[(1, 1), (2, 2), (3, 3)]', explanation: 'In the tests, sizes are numbers and `fits` compares them; the solution must only call `fits`.' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', 'Sizes are distinct; each nut has exactly one matching bolt.'],
      hints: [
        'Trying every bolt for every nut is $O(n²)$. Where have you seen "use one item to split the others in two"?',
        'Pick a random nut. With it, partition the bolts into too small, fitting, too large.',
        'The fitting bolt now partitions the **nuts** the same way. The small nuts match the small bolts, and the large nuts the large bolts: two independent smaller problems.',
      ],
      bruteForce: {
        idea: 'For each nut, try the remaining bolts until one fits. Then order the pairs with a comparator that compares the nut of one pair with the bolt of the other, which the rules allow.',
        code: `from functools import cmp_to_key

def match(nuts, bolts, fits):
    pairs, left = [], list(bolts)
    for nut in nuts:                   # O(n^2) fits calls
        for i, bolt in enumerate(left):
            if fits(nut, bolt) == 0:
                pairs.append((nut, bolt))
                left.pop(i)
                break
    order = cmp_to_key(lambda p, q: fits(p[0], q[1]))   # nut vs bolt only
    return sorted(pairs, key=order)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Quick sort on both lists at once: a random nut partitions the bolts, its matching bolt partitions the nuts, recurse on the small and large sides.',
        code: `import random

def match(nuts, bolts, fits):
    out = []
    def solve(ns, bs):
        if not ns:
            return
        nut = random.choice(ns)
        small_b = [b for b in bs if fits(nut, b) > 0]      # bolt smaller than nut
        large_b = [b for b in bs if fits(nut, b) < 0]
        bolt = next(b for b in bs if fits(nut, b) == 0)
        small_n = [x for x in ns if fits(x, bolt) < 0]     # nut smaller than bolt
        large_n = [x for x in ns if fits(x, bolt) > 0]
        solve(small_n, small_b)
        out.append((nut, bolt))
        solve(large_n, large_b)
    solve(list(nuts), list(bolts))
    return out`,
        time: 'expected $O(n log n)$ calls to `fits`', space: '$O(n)$ lists, expected $O(log n)$ depth',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness** by strong induction on $n$. The chosen nut has size $s$. A bolt is too small for it exactly when its size is $< s$, so `small_b` holds the bolts of size $< s$ and `large_b` those $> s$; exactly one bolt fits. That bolt also has size $s$, so it splits the nuts into sizes $< s$ (`small_n`) and $> s$ (`large_n`). The sizes are distinct and matched one to one, so `small_n` and `small_b` contain the same set of sizes, and likewise for the large side: both are valid smaller instances. Solving the small side, then the pair of size $s$, then the large side lists the pairs in increasing order of size.' },
        { t: 'p', text: '**Cost.** Each call does at most about $5m$ `fits` calls on $m$ pairs (three scans of the bolts, two of the nuts), and the chosen nut is a uniform random pivot, so the recursion tree has the shape of randomized quick sort: expected $O(n log n)$ calls. The problem is a classic because no nut-versus-nut comparison is available, so you cannot sort one list first; quick sort works because a pivot of one kind partitions the other kind. A deterministic $O(n log n)$ algorithm exists but is far more complicated (Komlós, Ma and Szemerédi, 1998).' },
      ],
      tests: [
        { input: 'match([3, 1, 2], [2, 3, 1], lambda n, b: (n > b) - (n < b))', expected: '[(1, 1), (2, 2), (3, 3)]' },
        { input: 'match([], [], lambda n, b: 0)', expected: '[]' },
        { input: 'match([5], [5], lambda n, b: (n > b) - (n < b))', expected: '[(5, 5)]' },
        { input: 'match(list(range(50, 0, -1)), list(range(1, 51)), lambda n, b: (n > b) - (n < b)) == [(i, i) for i in range(1, 51)]', expected: 'True' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-lomuto-comps', prompt: [{ t: 'p', text: 'How many comparisons does one Lomuto partition of 12 items make?' }], accept: ['11'],
        why: 'The pivot is compared with each of the other $m − 1 = 11$ items exactly once.' },
      { type: 'truefalse', id: 'kc-final', prompt: [{ t: 'p', text: 'After a Lomuto partition returns $p$, the pivot is at the index it will have in the fully sorted array.' }], answer: true,
        why: 'Exactly the $p − lo$ items to its left are smaller than it, and later recursive calls never move it.' },
      { type: 'mcq', id: 'kc-equal', prompt: [{ t: 'p', text: 'Randomized Lomuto quick sort runs on $n$ copies of the same value. Its running time is:' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'Nothing is smaller than the pivot, so every partition leaves $m − 1$ items on one side, whichever pivot is drawn.' },
        { text: '$Θ(n log n)$ expected', correct: false, why: 'The expected-time proof assumes distinct keys; here every pivot is an extreme.' },
        { text: '$Θ(n)$', correct: false, why: 'That is the three-way partition, which finishes the equal block in one pass.' },
        { text: 'It does not terminate.', correct: false, why: 'Each call excludes the pivot, so ranges shrink by one; it terminates, slowly.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-sorted-last', prompt: [{ t: 'p', text: 'Quick sort with "last item as pivot" on a **reverse-sorted** list of $n$ distinct items takes:' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'The last item is the minimum, so every partition is $0 : m − 1$. (Lomuto then swaps the pivot to the front, and the new last item is again an extreme of the rest.)' },
        { text: '$Θ(n log n)$', correct: false, why: 'Only if pivots split by a constant ratio; here they never do.' },
        { text: '$Θ(n)$', correct: false, why: 'Each of the $n − 1$ partitions scans its whole range.' },
        { text: '$Θ(n log² n)$', correct: false, why: 'No recurrence here produces that.' },
      ] },
      { type: 'mcq', id: 'mcq-prob', prompt: [{ t: 'p', text: 'Randomized quick sort sorts the distinct values $1, 2, …, 100$. What is the probability that 10 and 20 are compared?' }], options: [
        { text: '$2/11$', correct: true, why: 'They are compared exactly when the first pivot from ${10, …, 20}$ (11 values) is 10 or 20.' },
        { text: '$2/100$', correct: false, why: 'Pivots outside $10..20$ do not separate them; only the 11 values between matter.' },
        { text: '$1/10$', correct: false, why: 'The set ${10, …, 20}$ has 11 members, and either endpoint works.' },
        { text: '1', correct: false, why: 'That is the case for neighbours like 10 and 11 only.' },
      ] },
      { type: 'truefalse', id: 'tf-expected', prompt: [{ t: 'p', text: 'The expected $O(n log n)$ bound of randomized quick sort holds only if the input is in random order.' }], answer: false,
        why: 'The expectation is over the algorithm\'s pivot choices, for every fixed input. Listing 6 checks it on sorted input.' },
      { type: 'complexity', id: 'cx-stack', prompt: [{ t: 'p', text: 'Quick sort recurses into the smaller part and loops on the larger. What is the worst-case recursion depth on $n$ items?' }], options: [
        { text: '$O(log n)$', correct: true, why: 'Each recursive call gets at most half of its caller\'s range.' },
        { text: '$O(n)$', correct: false, why: 'That is the naive version with two recursive calls and bad pivots.' },
        { text: '$O(1)$', correct: false, why: 'The smaller part still needs a recursive call.' },
        { text: '$O(√n)$', correct: false, why: 'No halving argument gives a square root.' },
      ] },
      { type: 'trace', id: 'trace-lomuto', prompt: [{ t: 'p', text: 'What does this print?' }], code: `a = [5, 3, 8, 1, 4]
pivot, i = a[-1], 0
for j in range(len(a) - 1):
    if a[j] < pivot:
        a[i], a[j] = a[j], a[i]
        i += 1
a[i], a[-1] = a[-1], a[i]
print(i, a)`, answer: '2 [3, 1, 4, 5, 8]',
        why: 'Pivot 4. j=0: 5 ≥ 4. j=1: 3 < 4, swap a[0], a[1] → [3, 5, 8, 1, 4], i=1. j=2: 8. j=3: 1 < 4, swap a[1], a[3] → [3, 1, 8, 5, 4], i=2. Final swap a[2], a[4] → [3, 1, 4, 5, 8].' },
      { type: 'mcq', id: 'mcq-faster', prompt: [{ t: 'p', text: 'Randomized quick sort makes about 1.39 n log₂ n comparisons and merge sort about n log₂ n. Why is quick sort still usually faster on arrays in C or C++?' }], options: [
        { text: 'It partitions in place with sequential scans: no buffer to fill and copy back, and good cache behaviour.', correct: true, why: 'Memory traffic, not comparisons of machine integers, dominates the running time.' },
        { text: 'Its worst case is better.', correct: false, why: 'Its worst case is $Θ(n²)$, merge sort\'s $Θ(n log n)$.' },
        { text: 'It is stable.', correct: false, why: 'It is not stable; merge sort is.' },
        { text: 'It needs no recursion.', correct: false, why: 'It recurses; only the smaller side, if written well.' },
      ] },
      { type: 'complexity', id: 'cx-quickselect', prompt: [{ t: 'p', text: 'Quickselect with a uniformly random pivot, on $n$ distinct items. Expected and worst-case time?' }], options: [
        { text: 'Expected $Θ(n)$, worst $Θ(n²)$', correct: true, why: 'Good pivots shrink the range geometrically ($E ≤ 8n$), but pivots at the extremes every time cost $n + (n − 1) + …$.' },
        { text: 'Expected $Θ(n log n)$, worst $Θ(n²)$', correct: false, why: 'That is quick sort, which recurses into both sides.' },
        { text: 'Expected and worst $Θ(n)$', correct: false, why: 'Worst-case linear needs median of medians.' },
        { text: 'Expected $Θ(log n)$', correct: false, why: 'The first partition alone reads all $n$ items.' },
      ] },
      { type: 'mcq', id: 'mcq-groups', prompt: [{ t: 'p', text: '[Advanced] Median of medians with groups of **3** instead of 5 runs in:' }], options: [
        { text: '$Θ(n log n)$', correct: true, why: 'The recurrence becomes $T(n/3) + T(2n/3) + Θ(n)$: the sizes sum to $n$, so every level costs $Θ(n)$ over $Θ(log n)$ levels.' },
        { text: '$Θ(n)$', correct: false, why: 'Linear needs the two sizes to sum to less than $n$ ($1/5 + 7/10 = 9/10$).' },
        { text: '$Θ(n²)$', correct: false, why: 'The pivot still guarantees a constant fraction on each side.' },
        { text: 'It no longer finds the right answer.', correct: false, why: 'Any pivot gives a correct answer; the group size only affects the time.' },
      ] },
    ],
    conceptual: [
      { id: 'con-expected', question: 'Prove that randomized quick sort makes $O(n log n)$ comparisons in expectation on any input of $n$ distinct items.',
        modelAnswer: [{ t: 'p', text: 'Name the items $z₁ < … < zₙ$. Each comparison involves the current pivot, which is then excluded from further calls, so every pair is compared at most once and the count is $C = Σ_(i<j) Xᵢⱼ$ with indicator $Xᵢⱼ$. Consider $Zᵢⱼ = {zᵢ, …, zⱼ}$. Until a pivot is chosen from $Zᵢⱼ$, the whole set stays in one range, because any other pivot is smaller or larger than all of it. When the first pivot from $Zᵢⱼ$ is chosen, $zᵢ$ and $zⱼ$ are compared if it is one of them, and separated forever if it is strictly between. Since the pivot is uniform over a range containing all of $Zᵢⱼ$, each member is equally likely to be first: $P(Xᵢⱼ = 1) = 2/(j − i + 1)$. By linearity, $E[C] = Σ_(i<j) 2/(j − i + 1) ≤ Σ_(i=1..n) Σ_(d=1..n) 2/(d + 1) ≤ 2n Hₙ = O(n log n)$. The exact value is $2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n$.' }],
        rubric: ['Each pair compared at most once; indicator variables and linearity of expectation.', 'Argues that $zᵢ, zⱼ$ are compared iff one of them is the first pivot in $Zᵢⱼ$.', 'Probability $2/(j − i + 1)$ from uniformity.', 'Sums to $O(n log n)$ via the harmonic series.'] },
      { id: 'con-quickselect', question: 'Explain why quickselect runs in expected linear time while quick sort needs $Θ(n log n)$, and what its worst case is.',
        modelAnswer: [{ t: 'p', text: 'Both partition with a random pivot in linear time. Quick sort recurses into **both** sides, so each level of the recursion tree still covers almost all $n$ items, and there are $Θ(log n)$ levels. Quickselect continues into **one** side only, the one containing rank $k$, so the sizes of the ranges it processes form a shrinking sequence. With probability at least about $1/2$ a pivot is from the middle half of its range, which leaves at most $3/4$ of it. So the expected number of iterations until the range shrinks by $3/4$ is at most 2, and the expected total is at most $2n(1 + 3/4 + (3/4)² + …) = 8n$. The exact expectation for the median is about $3.39n$ comparisons. The worst case is $Θ(n²)$, when every pivot is the smallest or largest remaining item; median of medians guarantees $O(n)$ by choosing a pivot with at least about $3n/10$ items on each side.' }],
        rubric: ['Both sides versus one side.', 'Geometric shrinking with good pivots, a phase or expectation argument.', 'States the bound $O(n)$ with a constant.', 'Worst case $Θ(n²)$ and the median-of-medians remedy.'] },
      { id: 'con-production', question: 'Your language\'s unstable sort is "a quick sort". List what a production implementation adds to the textbook version, and why each addition is needed.',
        modelAnswer: [{ t: 'p', text: '(1) **Pivot selection** better than a fixed position: median of three or ninther, or randomization, so that sorted and reverse-sorted inputs are fast. (2) **Handling duplicates**: a three-way partition or a Hoare-style partition that splits equal keys evenly, because two-way Lomuto is quadratic on repeated keys. (3) **Stack bound**: recurse on the smaller side and loop on the larger, so the depth is $O(log n)$ whatever happens. (4) **Insertion sort below a cutoff** of a few dozen items, where it is faster. (5) **A worst-case fallback**: introsort switches to heap sort when the depth exceeds about $2 log₂ n$, guaranteeing $O(n log n)$ even against adversarial inputs (McIlroy showed any deterministic pivot rule can be defeated). (6) pdqsort adds detection of already sorted runs and shuffles after bad partitions. None of these make it stable; languages that promise stability use a merge sort (Timsort, Powersort) instead.' }],
        rubric: ['Pivot selection and why fixed positions fail.', 'Duplicates: three-way or even splitting.', 'Stack depth: smaller side first.', 'Cutoff and the heap-sort fallback (introsort).'] },
    ],
    codingExercises: [
      { id: 'ex-first-pivot', prompt: [{ t: 'p', text: 'Write `partition_first(a, lo, hi)`: a Lomuto partition of `a[lo..hi]` that uses `a[lo]` (the **first** item) as the pivot. Return the pivot\'s final index; afterwards items before it must be smaller and items after it at least as large.' }],
        starterCode: `def partition_first(a, lo, hi):
    # your code here
    pass`,
        solution: `def partition_first(a, lo, hi):
    pivot = a[lo]
    i = lo + 1                         # a[lo+1:i] < pivot
    for j in range(lo + 1, hi + 1):    # a[i:j] >= pivot
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[lo], a[i - 1] = a[i - 1], a[lo]  # last smaller item swaps with the pivot
    return i - 1`,
        tests: [
          { input: '(lambda a: (partition_first(a, 0, 4), a))([4, 2, 8, 1, 6])', expected: '(2, [1, 2, 4, 8, 6])' },
          { input: '(lambda a: (partition_first(a, 0, 2), a))([1, 2, 3])', expected: '(0, [1, 2, 3])' },
          { input: '(lambda a: (partition_first(a, 0, 2), a))([3, 2, 1])', expected: '(2, [1, 2, 3])' },
        ] },
      { id: 'ex-median', prompt: [{ t: 'p', text: 'Write `median(nums)` in expected $O(n)$ using quickselect: for odd $n$ the middle item, for even $n$ the mean of the two middle items (as a float). You may use a helper `kth(a, k)` that you write yourself; do not sort.' }],
        starterCode: `def median(nums):
    # your code here
    pass`,
        solution: `import random

def kth(a, k):
    a = a[:]
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]; lt += 1; i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]; gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1
        elif k > gt:
            lo = gt + 1
        else:
            return pivot

def median(nums):
    n = len(nums)
    if n % 2 == 1:
        return kth(nums, n // 2)
    return (kth(nums, n // 2 - 1) + kth(nums, n // 2)) / 2`,
        tests: [
          { input: 'median([3, 1, 2])', expected: '2' },
          { input: 'median([4, 1, 3, 2])', expected: '2.5' },
          { input: 'median([5, 5, 5, 5])', expected: '5.0' },
          { input: 'median([7])', expected: '7' },
        ] },
      { id: 'ex-iterative', prompt: [{ t: 'p', text: 'Write `quick_sort_iter(a)`: an in-place quick sort **without recursion**, using an explicit stack of `(lo, hi)` ranges and the Lomuto partition with a random pivot. Push the larger range first so the smaller one is processed next (this keeps the stack at $O(log n)$ entries). Return `a`.' }],
        starterCode: `def quick_sort_iter(a):
    # your code here
    pass`,
        solution: `import random

def quick_sort_iter(a):
    stack = [(0, len(a) - 1)]
    while stack:
        lo, hi = stack.pop()
        if lo >= hi:
            continue
        r = random.randint(lo, hi)
        a[r], a[hi] = a[hi], a[r]
        pivot, i = a[hi], lo
        for j in range(lo, hi):
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]
        left, right = (lo, i - 1), (i + 1, hi)
        if i - lo < hi - i:
            stack += [right, left]     # smaller (left) popped next
        else:
            stack += [left, right]
    return a`,
        tests: [
          { input: 'quick_sort_iter([5, 2, 9, 1, 5, 6])', expected: '[1, 2, 5, 5, 6, 9]' },
          { input: 'quick_sort_iter([])', expected: '[]' },
          { input: 'quick_sort_iter(list(range(3000))) == list(range(3000))', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'quick-sort/linear-select', title: 'Worst-case linear selection', level: 'interview', patterns: ['divide-and-conquer'],
      statement: [{ t: 'p', text: 'Write `select(a, k)` returning the item at index `k` of `sorted(a)` (0-based) in **worst-case** $O(n)$ time: no randomness, and no input may make it quadratic. Items may repeat. Then explain in a sentence why your recurrence solves to $O(n)$.' }],
      examples: [
        { input: 'a = [9, 1, 8, 2, 7, 3, 6, 5, 4, 0, 11, 10], k = 5', output: '5' },
        { input: 'a = [2, 2, 2, 1, 1, 1, 3], k = 3', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ k < n$', 'Comparable items, possibly repeated.'],
      hints: [
        'Quickselect is linear when the pivot leaves a constant fraction of the items on each side. How can you find such a pivot deterministically, in linear time?',
        'Groups of 5. The median of the group medians has at least half the groups\' medians below it, and each of those has two more items of its group below it.',
        'Partition into three lists `< p`, `== p`, `> p`, so duplicates of the pivot cannot make a side too large.',
        'The recurrence is $T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n)$. Why do the fractions $1/5$ and $7/10$ matter?',
      ],
      bruteForce: {
        idea: 'Sort and index: $O(n log n)$, simple and correct, but not linear.',
        code: `def select(a, k):
    return sorted(a)[k]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Median of medians: pivot = the median of the medians of groups of 5, found recursively; three-way split; recurse into the part that contains rank $k$.',
        code: `def select(a, k):
    if len(a) <= 5:
        return sorted(a)[k]
    medians = [sorted(a[i:i + 5])[len(a[i:i + 5]) // 2]
               for i in range(0, len(a), 5)]
    pivot = select(medians, len(medians) // 2)
    smaller = [x for x in a if x < pivot]
    equal = [x for x in a if x == pivot]
    if k < len(smaller):
        return select(smaller, k)
    if k < len(smaller) + len(equal):
        return pivot
    larger = [x for x in a if x > pivot]
    return select(larger, k - len(smaller) - len(equal))`,
        time: 'worst-case $Θ(n)$', space: '$O(n)$ for the lists',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** for any pivot, the three lists partition the items by value, so rank $k$ lies in `smaller` if $k < |smaller|$, is the pivot if it falls in the equal block, and is rank $k − |smaller| − |equal|$ of `larger` otherwise. Strong induction on $n$ (each recursive call is on fewer items, shown below) finishes it.' },
        { t: 'p', text: '**Size of the recursive call.** There are $g = ⌈n/5⌉$ groups. At least $⌈g/2⌉$ group medians are $≥ p$ (it is their median), and in each of those groups, apart from possibly the last short group and $p$\'s own group, three items are $≥ p$. So at least $3(⌈g/2⌉ − 2) ≥ 3n/10 − 6$ items are $≥ p$, and hence `smaller` has at most $7n/10 + 6$ items; symmetrically for `larger`. (Equal items are never recursed into, so duplicates cannot hurt.)' },
        { t: 'p', text: '**Time.** $T(n) ≤ T(⌈n/5⌉) + T(7n/10 + 6) + an$. Because $1/5 + 7/10 = 9/10 < 1$, each level of the recursion tree costs at most $9/10$ of the previous one, so the total is at most $an · 1/(1 − 9/10) = 10an$; substitution with $T(n) ≤ 20an$ for $n ≥ 140$ makes it rigorous. With groups of 3 the fractions would sum to 1 and the bound would be $Θ(n log n)$.' },
      ],
      tests: [
        { input: 'select([9, 1, 8, 2, 7, 3, 6, 5, 4, 0, 11, 10], 5)', expected: '5' },
        { input: 'select([2, 2, 2, 1, 1, 1, 3], 3)', expected: '2' },
        { input: 'select([4], 0)', expected: '4' },
        { input: 'all(select(list(range(n, 0, -1)), k) == k + 1 for n in (7, 26, 101) for k in (0, n // 2, n - 1))', expected: 'True' },
        { input: 'select([5] * 1000 + [1], 0)', expected: '1' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Quick sort:** partition around a pivot (it lands in its final place), sort both sides, nothing to combine. Work in the divide; correct by strong induction.',
      '**Lomuto:** pivot `a[hi]`; invariant `a[lo:i] < x ≤ a[i:j]`; $m − 1$ comparisons; recurse on `lo..p−1` and `p+1..hi`. Not stable.',
      '**Running time** depends on the splits: median pivots $Θ(n log n)$, any constant ratio $Θ(n log n)$, extreme pivots $Θ(n²)$ (sorted input with a fixed end pivot: 499,500 comparisons for $n = 1000$).',
      '**Random pivot:** expected $2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n$ comparisons for **every** input. Proof: $zᵢ$, $zⱼ$ are compared iff one is the first pivot among $zᵢ..zⱼ$, probability $2/(j − i + 1)$.',
      '**Duplicates:** Lomuto is $Θ(n²)$ on equal keys whatever the pivot; use a **three-way** partition (expected $O(n log k)$ for $k$ distinct keys) or Hoare (splits equal keys evenly).',
      '**Stack:** recurse on the smaller side, loop on the larger: depth $≤ log₂ n$. **Production:** cutoff to insertion sort, median-of-three or random pivots, introsort (heap-sort fallback), pdqsort.',
      '**Quickselect:** partition, follow only the side holding index $k$. Expected $Θ(n)$ ($≤ 8n$ by the good-pivot argument; ≈ $3.39n$ comparisons for the median), worst $Θ(n²)$, $O(1)$ extra space. The $k$-th largest is index $n − k$.',
      '**Median of medians** [Advanced]: groups of 5 give a pivot with $≥ 3n/10 − 6$ items on each side; $T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n) = O(n)$ worst case.',
    ],
    complexity: [
      { operation: 'quick sort, random pivot', average: 'expected $Θ(n log n)$', worst: '$Θ(n²)$', space: '$O(log n)$', why: 'Pair $(i, j)$ compared with probability $2/(j − i + 1)$; smaller side first.' },
      { operation: 'quick sort, fixed pivot', worst: '$Θ(n²)$ on sorted input', space: '$O(n)$ naive', why: 'Every split $0 : m − 1$.' },
      { operation: 'three-way quick sort', best: '$Θ(n)$ all equal', average: '$O(n log k)$', why: 'Equal blocks finish at once.' },
      { operation: 'quickselect', average: 'expected $Θ(n)$', worst: '$Θ(n²)$', space: '$O(1)$', why: 'One side only; geometric shrinking.' },
      { operation: 'median of medians', worst: '$Θ(n)$', space: '$O(n)$', why: '$1/5 + 7/10 < 1$.' },
    ],
    templates: [
      { id: 'tpl-lomuto', title: 'Lomuto partition (random pivot)', code: `def partition(a, lo, hi):
    r = random.randint(lo, hi)
    a[r], a[hi] = a[hi], a[r]
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i` },
      { id: 'tpl-quick-sort', title: 'Quick sort, smaller side first', code: `def quick_sort(a):
    def sort(lo, hi):
        while lo < hi:
            p = partition(a, lo, hi)
            if p - lo < hi - p:
                sort(lo, p - 1); lo = p + 1
            else:
                sort(p + 1, hi); hi = p - 1
    sort(0, len(a) - 1)
    return a` },
      { id: 'tpl-quickselect', title: 'Quickselect (three-way)', code: `def quickselect(a, k):
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi
        while i <= gt:
            if a[i] < pivot:
                a[lt], a[i] = a[i], a[lt]; lt += 1; i += 1
            elif a[i] > pivot:
                a[i], a[gt] = a[gt], a[i]; gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1
        elif k > gt:
            lo = gt + 1
        else:
            return pivot` },
    ],
  },

  flashcards: [
    { id: 'fc-idea', front: 'Quick sort in one sentence?', back: 'Partition around a pivot so it lands in its final place, then sort both sides; no combine step.' },
    { id: 'fc-lomuto-inv', front: 'Lomuto partition invariant?', back: '`a[lo:i] < pivot <= a[i:j]`, pivot at `a[hi]`; at the end swap `a[i]` and `a[hi]`.' },
    { id: 'fc-worst', front: 'Quick sort worst case and when it happens?', back: '$Θ(n²)$: every pivot an extreme, e.g. sorted input with a first/last pivot, or all-equal keys with Lomuto.' },
    { id: 'fc-ratio', front: 'Pivots always split 1 : 9. Running time?', back: '$Θ(n log n)$: every level costs $≤ n$, and there are $log_(10/9) n$ levels.' },
    { id: 'fc-prob', front: 'Probability that $zᵢ$ and $zⱼ$ are compared (random pivots)?', back: '$2/(j − i + 1)$: one of them must be the first pivot chosen among $zᵢ..zⱼ$.' },
    { id: 'fc-expected', front: 'Expected comparisons of randomized quick sort?', back: '$2(n + 1)Hₙ − 4n ≈ 1.39 n log₂ n$; 10,986 for $n = 1000$ (merge sort ≈ 8,732).' },
    { id: 'fc-expected-meaning', front: '"Expected O(n log n)" means?', back: 'For every input, averaged over the algorithm\'s random pivots. Not an assumption about the input.' },
    { id: 'fc-three-way', front: 'Why a three-way partition?', back: 'Equal keys: two-way Lomuto is $Θ(n²)$ on them; `< | == | >` finishes each equal block in one pass.' },
    { id: 'fc-stack', front: 'Bound quick sort\'s stack to O(log n)?', back: 'Recurse on the smaller side, loop on the larger.' },
    { id: 'fc-hoare', front: 'Hoare partition: recursive ranges?', back: '`lo..j` and `j+1..hi` (j included on the left); pivot not `a[hi]`.' },
    { id: 'fc-introsort', front: 'Introsort?', back: 'Quick sort that switches to heap sort past depth ≈ $2 log₂ n$, plus insertion sort for small ranges: guaranteed $O(n log n)$.' },
    { id: 'fc-quickselect', front: 'Quickselect time and why?', back: 'Expected $Θ(n)$ (≤ 8n; ≈ 3.39n comparisons for the median): follows one side, sizes shrink geometrically. Worst $Θ(n²)$.' },
    { id: 'fc-kth-largest', front: 'k-th largest (1-based) as a sorted index?', back: '$n − k$ (0-based).' },
    { id: 'fc-mom', front: 'Median of medians recurrence?', back: '$T(n) ≤ T(n/5) + T(7n/10 + 6) + O(n) = O(n)$; groups of 3 would give $Θ(n log n)$.' },
  ],
};
