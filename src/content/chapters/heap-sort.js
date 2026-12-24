// Chapter 34 · Heap Sort [Advanced]. Data only (schema v1).
// Chapter 26 built heaps (index arithmetic, sift-down, O(n) heapify); chapter 29 the vocabulary and the
// lower bound; chapter 30 selection sort; chapter 33 quick sort and the introsort idea. This chapter:
// in-place heap sort with a max-heap, its invariant, exact comparison bounds, instability, Floyd's
// bottom-up variant, why it loses to quick sort in practice (cache), introsort and partial sorting.

// A heap drawn as a tree: node i has children 2i + 1 and 2i + 2. Ids are 'i' + index.
const H = (a, highlight = []) => ({ kind: 'tree', root: 'i0', highlight: highlight.map((i) => 'i' + i), nodes: a.map((v, i) => {
  const l = 2 * i + 1, r = 2 * i + 2;
  const node = { id: 'i' + i, label: String(v) };
  if (l < a.length) node.children = ['i' + l, r < a.length ? 'i' + r : null];
  return node;
}) });
const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

// Test helpers for the comparison-budget problems: a key that counts its comparisons.
const COUNT = `import random

class Key:
    """A number that counts how often it is compared."""
    count = 0
    __slots__ = ('v',)
    def __init__(self, v):
        self.v = v
    def __lt__(self, other):
        Key.count += 1
        return self.v < other.v
    def __gt__(self, other):
        Key.count += 1
        return self.v > other.v

def comparisons(sort_fn, values):
    """Comparisons sort_fn makes on values (checks the result too)."""
    keys = [Key(v) for v in values]
    Key.count = 0
    sort_fn(keys)
    assert [k.v for k in keys] == sorted(values), 'not sorted'
    return Key.count

def random_values(n, seed):
    rng = random.Random(seed)
    return [rng.random() for _ in range(n)]
`;

export default {
  schemaVersion: 1,
  id: 'heap-sort',

  // A — objectives
  objectives: [
    'Explain heap sort as selection sort with a better data structure, and sort with `heapq` in $O(n log n)$ when extra memory is allowed.',
    'Implement **in-place** heap sort with a max-heap and a sorted suffix, and prove it correct with a loop invariant.',
    'Bound its work exactly: $Θ(n)$ to build, at most $2⌊log₂ m⌋$ comparisons per extraction, $Θ(n log n)$ in the worst case and, for distinct keys, in the best case too; $O(1)$ extra space; not stable, not adaptive.',
    'Implement Floyd\'s **bottom-up** sift-down and explain why it cuts the comparisons from about $2n log₂ n$ to about $n log₂ n$. [Advanced]',
    'Explain why heap sort is slower than quick sort in practice despite its guarantee (cache behaviour, measured), and where it is used anyway: introsort, partial sorting, memory-tight and real-time systems.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'heaps': 'You need the array layout of a complete binary tree (children $2i + 1$, $2i + 2$, parent $(i − 1) // 2$), sift-down, and bottom-up heapify in $O(n)$ (node heights sum to less than $n$). Chapter 26 used min-heaps; this chapter flips every comparison to get a **max**-heap.',
    'sorting-fundamentals': 'You need the vocabulary in place / stable / adaptive and the $⌈log₂ n!⌉$ comparison lower bound (8,530 for $n = 1000$). Selection sort from [Bubble, Selection and Insertion Sort](#elementary-sorts) and quick sort from [Quick Sort and Quickselect](#quick-sort) are the comparisons.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Selection sort ([Bubble, Selection and Insertion Sort](#elementary-sorts)) is the simplest idea in sorting: find the largest item, put it last, repeat with the rest. It is slow only because "find the largest" scans everything that is left, $Θ(n)$ per step and $Θ(n²)$ in total. A max-heap answers "what is the largest?" in $O(1)$ and removes it in $O(log n)$. Selection sort with a heap is **heap sort** (J. W. J. Williams, 1964; Robert Floyd improved it the same year): $O(n log n)$ in the worst case.' },
    { t: 'p', text: 'The surprising part is that it needs no extra array at all. The heap lives in the front of the array and shrinks by one with every extraction; the freed slot at its end is exactly where the extracted maximum belongs. So heap sort is the one classic algorithm that is both $O(n log n)$ in the worst case and in place with $O(1)$ extra memory. It is rarely the fastest, as this chapter measures, but it is the safety net inside the sorts that are.' },
    { t: 'predict', prompt: 'A max-heap is stored in `a[0..9]` (10 items). Heap sort swaps `a[0]` with `a[9]`. Which item is now at index 9, and why can it stay there forever?', accept: ['the maximum', 'the largest', 'max', 'largest', 'the max', 'the largest item', 'maximum'], placeholder: 'which item?', explain: '**The largest item.** The root of a max-heap is its maximum, so after the swap `a[9]` holds the largest of all 10 items, which is exactly where it belongs in ascending order. The heap shrinks to `a[0..8]`, and the item that was moved to the root is sifted down to repair it.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'Selection sort with a heap', label: 'essential',
      blocks: [
        { t: 'p', text: 'With extra memory allowed, sorting with a heap takes three lines in Python (listing 1): `heapq.heapify` the items in $O(n)$, then pop the minimum $n$ times, $O(log n)$ each. The output comes out in ascending order: $O(n log n)$ time, $O(n)$ extra space for the output list. This is how [Heaps](#heaps) sorted, and it is already a correct and efficient sort.' },
        { t: 'p', text: '**Doing it in place.** Use a **max**-heap (every parent $≥$ its children, so the maximum is at index 0) in the prefix `a[0:end]`. Swap the maximum `a[0]` with `a[end − 1]`, the last item of the heap: the maximum is now in its final sorted position, just before the already sorted suffix. Shrink the heap by one and sift the new root down to restore the heap property. Repeat until the heap has one item (listing 2).' },
        { t: 'figure', diagram: A([5, 4, 3, 1, 10], [4], { end: 4 }), caption: 'Heap sort of `[4, 10, 3, 5, 1]` after one extraction: `a[0:4]` = `5 4 3 1` is a max-heap, and the suffix `a[4:]` = `10` holds the largest item in its final place. Each step moves the boundary `end` one slot to the left.' },
        { t: 'figure', diagram: H([10, 5, 3, 4, 1], [0]), caption: 'The same array right after the build phase, `[10, 5, 3, 4, 1]`, drawn as a tree: every parent is at least its children, so the maximum 10 is at the root, index 0.' },
      ],
    },
    {
      id: 'correctness', title: 'The algorithm and its invariant', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**Build phase:** turn the whole array into a max-heap with bottom-up heapify: sift down every internal node, from index $⌊n/2⌋ − 1$ down to 0. $Θ(n)$ ([Heaps](#heaps) proved it: node heights sum to $n − popcount(n) < n$).',
          '**Sort phase:** for `end` from $n − 1$ down to 1: swap `a[0]` and `a[end]`, then sift down `a[0]` within the heap `a[0:end]`.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**Invariant** (at the start of each iteration with boundary `end`, where the heap is `a[0..end]`): (1) `a[0..end]` is a max-heap; (2) `a[end + 1..n − 1]` holds the $n − 1 − end$ largest items in ascending order; (3) every item of the heap is $≤$ every item of the suffix. **Initialization** (`end = n − 1`): the build phase made the whole array a heap and the suffix is empty. **Maintenance:** by (1) `a[0]` is the maximum of the heap, and by (3) it is $≤$ every suffix item. Swapping it into position `end` therefore extends the sorted suffix by one item that is no larger than the rest of the suffix and no smaller than anything still in the heap: (2) and (3) hold for `end − 1`. The swap moved one item into the root; both subtrees of the root are still heaps, and sift-down on such a tree restores the heap property for `a[0..end − 1]` (chapter 26), so (1) holds. **Termination** at `end = 0`: the suffix `a[1..]` holds the $n − 1$ largest items sorted, and `a[0]` is no larger than any of them. The array is sorted. ∎' },
        ] },
        { t: 'p', text: 'Sift-down must respect the **boundary**: children at indices $≥$ `end` belong to the sorted suffix and must be treated as absent. Forgetting the boundary (sifting within the whole array) pulls a sorted maximum back into the heap, and the output is wrong.' },
      ],
    },
    {
      id: 'analysis', title: 'Exact cost, stability and adaptivity', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Comparisons per sift-down:** at each level, one comparison picks the larger child and one compares it with the sinking item: at most $2h$ on a heap of height $h = ⌊log₂ m⌋$ for $m$ items.',
          '**Worst case:** the build phase makes at most $2(n − popcount(n)) < 2n$ comparisons, the sort phase at most $Σ_(m=1..n−1) 2⌊log₂ m⌋ ≈ 2n log₂ n$. For $n = 1000$: at most $1,988 + 15,956 = 17,944$.',
          '**Measured** for $n = 1000$ random: **16,849** comparisons on average (30 inputs, range 16,806 to 16,911), 94% of the bound, because the item moved to the root comes from the bottom of the heap and is usually small, so it sinks almost all the way. Sorted input 17,583, reversed 15,965: heap sort is **not adaptive**. The lower bound is 8,530 and merge sort makes 8,732: heap sort makes about twice the minimum.',
          '**Best case:** with all keys equal, every sift-down stops after two comparisons (no child is larger), so the whole sort is $Θ(n)$: 2,994 comparisons for 1,000 equal items. With **distinct** keys, even the best input needs $Θ(n log n)$ (Schaffer and Sedgewick, 1993), which the lower bound would not require on its own.',
          '**Space:** $O(1)$ extra: sift-down is a loop, and the heap and the output share the array.',
          '**Not stable:** the first swap jumps the root over the whole heap. `[(2, \'a\'), (2, \'b\')]` (sorted by the number) becomes `[(2, \'b\'), (2, \'a\')]`: the build phase leaves it unchanged (the root is not smaller than its child), and the first extraction swaps the two. Stability cannot be bought cheaply: making keys unique with `(key, index)` pairs costs $O(n)$ extra memory, the thing heap sort was meant to avoid.',
        ] },
        { t: 'table', head: ['', 'merge sort', 'quick sort (random pivot)', 'heap sort'], rows: [
          ['worst-case time', '$Θ(n log n)$', '$Θ(n²)$', '$Θ(n log n)$'],
          ['comparisons, $n = 1000$ random', '8,732', '≈ 11,000', '16,849 (bottom-up: 10,536)'],
          ['extra space', '$Θ(n)$', '$O(log n)$', '$O(1)$'],
          ['stable / adaptive', 'yes / no (Timsort: yes)', 'no / no', 'no / no'],
          ['memory access', 'sequential', 'sequential', 'jumps $i → 2i + 1$'],
        ], caption: 'Heap sort is the only one with both a worst-case guarantee and $O(1)$ extra space. It pays with the most comparisons and the worst memory access pattern.' },
      ],
    },
    {
      id: 'bottom-up', title: 'Bottom-up heap sort: half the comparisons', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The standard sift-down spends two comparisons per level, and the second one ("is the sinking item smaller than the larger child?") almost always answers yes, because the item came from the bottom of the heap. **Bottom-up** sift-down (Floyd; analysed by Wegener, 1993) skips that question on the way down (listing 3):' },
        { t: 'list', ordered: true, items: [
          '**Descend** from the root to a leaf, always to the larger child, moving each larger child up one level. One comparison per level: about $log₂ m$.',
          '**Climb** from that leaf back up until the parent is not smaller than the sinking item $x$, moving items back down, then place $x$. Since $x$ is usually small, the climb is short: a constant number of comparisons on average.',
        ] },
        { t: 'p', text: '**Measured:** 10,536 comparisons on average for $n = 1000$ random items (1.06 $n log₂ n$) and 1.04 $n log₂ n$ for $10⁵$, against 1.69 and 1.82 for the standard version. In CPython it is also faster: 0.18 s against 0.25 s for $10⁵$ random floats, because each comparison is an interpreted method call. The worst case is $1.5 n log₂ n + O(n)$ comparisons. One trade-off: it always descends to a leaf, so all-equal input costs $Θ(n log n)$ (9,966 comparisons for 1,000 equal items) instead of $Θ(n)$.' },
      ],
    },
    {
      id: 'practice', title: 'Why heap sort loses in practice, and where it wins', label: 'essential',
      blocks: [
        { t: 'p', text: '**Cache behaviour.** Quick sort and merge sort scan memory sequentially, so each cache line fetched from main memory serves many consecutive items. A sift-down jumps from index $i$ to $2i + 1$: once the heap is larger than the cache, every level of every sift-down touches a different cache line. The algorithm is the same at every size; the hardware is not. **Measured** in Node.js (JIT-compiled, typed arrays of random floats, best of three):' },
        { t: 'table', head: ['$n$', 'heap sort', 'quick sort (Hoare, cutoff 16)', 'heap / quick'], rows: [
          ['$10⁵$', '11 ms', '7.4 ms', '1.5'],
          ['$10⁶$', '153 ms', '88 ms', '1.7'],
          ['$10⁷$', '3,830 ms', '1,113 ms', '3.4'],
        ], caption: '**Theory against practice.** Both are $Θ(n log n)$ here, yet the gap grows with $n$: at $10⁷$ items (80 MB) the heap no longer fits in any cache and heap sort is 3.4 times slower. In CPython the interpreter hides this: heap sort 0.25 s, quick sort 0.15 s, `list.sort` 0.011 s for $10⁵$ items.' },
        { t: 'list', items: [
          '**Introsort** (C++ `std::sort`, .NET `Array.Sort`): quick sort that switches a range to heap sort when the recursion gets too deep. Quick sort\'s speed on normal inputs, heap sort\'s $O(n log n)$ guarantee on adversarial ones, and still $O(log n)$ extra space (listing 5).',
          '**Partial sorting:** the $k$ largest items in sorted order cost $O(n + k log n)$: build the heap and stop after $k$ extractions (listing 6). C++ `std::partial_sort` uses a heap.',
          '**Memory-tight and real-time code:** the Linux kernel\'s generic `sort()` is a heap sort, because kernel code must not allocate an $O(n)$ buffer or risk a deep stack, and a guaranteed bound matters more than the average.',
          '**Priority queues in general:** the build-then-extract structure is the same one used by schedulers, event simulation and Dijkstra\'s algorithm ([Heaps](#heaps)).',
        ] },
      ],
    },
    {
      id: 'introsort', title: 'Introsort: quick sort with a heap-sort safety net', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Introsort (Musser, 1997) runs quick sort with a **depth budget** of about $2⌊log₂ n⌋$. Each partition spends one unit of the budget for the ranges it creates. When a range would be partitioned with the budget at zero, it is heap-sorted instead. Ranges below a small cutoff (16 items) are left for insertion sort.' },
        { t: 'callout', tone: 'proof', title: 'Why the worst case is O(n log n)', blocks: [
          { t: 'p', text: '**Quick sort part:** the ranges at any one depth are disjoint, so each depth costs $O(n)$ partition work in total, and there are at most $2⌊log₂ n⌋$ depths: $O(n log n)$. **Heap sort part:** the ranges handed to heap sort are disjoint, with sizes $m₁, m₂, …$ summing to at most $n$, so their total cost is $Σ O(mᵢ log mᵢ) ≤ O(n log n)$. **Insertion sort part:** each range has at most 16 items, so at most $16^2 / 2$ steps per range and $O(16n)$ in total. Everything is $O(n log n)$, against any input, including the inputs that make a fixed-pivot quick sort quadratic. ∎' },
        ] },
        { t: 'p', text: 'On random input the budget is rarely exhausted, so introsort runs at quick sort\'s speed and heap sort only takes over when partitioning goes badly. **Measured:** listing 5 (median-of-three pivots) never fell back on $10⁵$ or $10⁶$ random items; the first-item-pivot version of practice problem 4 fell back 3 times on $10⁵$ random items, on 109 items in total.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'sorting', state: { mode: 'heap' }, caption: 'Heap sort on the array itself: the build phase, then repeated removal of the maximum. Green cells are final.' },
    { diagram: H([10, 5, 3, 4, 1], [0]), caption: 'The max-heap built from `[4, 10, 3, 5, 1]`: array `[10, 5, 3, 4, 1]`, maximum at the root.' },
    { diagram: A([5, 4, 3, 1, 10], [4], { end: 4 }), caption: 'After the first extraction: heap `a[0:4]`, sorted suffix `a[4:]`. The boundary moves left by one per extraction.' },
    { diagram: H([5, 4, 3, 1], [0, 1, 3]), caption: 'The repaired heap of size 4: the root 1 (moved from the end) sank along the larger children 5 and then 4. Highlighted: the root-to-leaf path that sift-down walked.' },
  ],

  // F — code
  code: [
    {
      id: 'heapq-sort', title: 'Heap sort with heapq (not in place)',
      code: `import heapq

def heap_sort_copy(items):
    """A new ascending list. O(n log n) time, O(n) extra space."""
    h = list(items)                    # copy, so the caller's list is untouched
    heapq.heapify(h)                   # O(n): min-heap
    return [heapq.heappop(h) for _ in range(len(h))]   # n pops, O(log n) each

print(heap_sort_copy([4, 10, 3, 5, 1]))   # [1, 3, 4, 5, 10]`,
      walkthrough: [
        { lines: [5, 6], text: 'Bottom-up heapify in linear time (chapter 26).' },
        { lines: [7, 7], text: 'Each pop removes the current minimum, so the minima come out in ascending order. `len(h)` is evaluated once, before the pops shrink the heap.' },
      ],
      tests: [
        { input: 'heap_sort_copy([])', expected: '[]' },
        { input: 'heap_sort_copy([3, 1, 2, 1])', expected: '[1, 1, 2, 3]' },
        { input: 'heap_sort_copy((5, -1, 0))', expected: '[-1, 0, 5]' },
      ],
    },
    {
      id: 'heap-sort', title: 'In-place heap sort with a max-heap',
      code: `def sift_down(a, i, end):
    """Sink a[i] within the max-heap a[0:end] (indices >= end are not in the heap)."""
    while True:
        child = 2 * i + 1
        if child >= end:
            return                     # i is a leaf
        if child + 1 < end and a[child + 1] > a[child]:
            child += 1                 # the larger child
        if not a[child] > a[i]:
            return                     # heap property holds at i
        a[i], a[child] = a[child], a[i]
        i = child

def heap_sort(a):
    """Sort a in place. Theta(n log n) worst case, O(1) extra space, not stable."""
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   # build phase: O(n)
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):       # sort phase: n - 1 extractions
        a[0], a[end] = a[end], a[0]       # the maximum goes to its final place
        sift_down(a, 0, end)              # repair the heap a[0:end]
    return a

print(heap_sort([4, 10, 3, 5, 1]))        # [1, 3, 4, 5, 10]
print(heap_sort([2, 2, 1, 3, 1]))         # [1, 1, 2, 2, 3]`,
      walkthrough: [
        { lines: [1, 6], text: 'The heap is `a[0:end]`. A node whose left child index is at least `end` has no children inside the heap: the sorted suffix is invisible to sift-down.' },
        { lines: [7, 8], text: 'One comparison picks the larger of the two children (the right child exists only if `child + 1 < end`).' },
        { lines: [9, 12], text: 'One comparison with the sinking item. If the larger child is not larger, the heap property holds and we stop; otherwise swap and continue one level down. At most $2⌊log₂ end⌋$ comparisons.' },
        { lines: [17, 18], text: 'Bottom-up heapify: indices $⌊n/2⌋ − 1$ down to 0 are exactly the nodes with children. $Θ(n)$ in total.' },
        { lines: [19, 21], text: 'The invariant: `a[0:end + 1]` is a max-heap and `a[end + 1:]` holds the largest items sorted. Swapping the root into slot `end` and repairing the smaller heap moves the boundary one step left.' },
      ],
      tests: [
        { input: 'heap_sort([])', expected: '[]' },
        { input: 'heap_sort([1])', expected: '[1]' },
        { input: 'heap_sort([2, 1])', expected: '[1, 2]' },
        { input: 'heap_sort(list(range(20, 0, -1))) == list(range(1, 21))', expected: 'True' },
        { input: 'heap_sort([5, 5, 5])', expected: '[5, 5, 5]' },
      ],
    },
    {
      id: 'bottom-up', title: 'Bottom-up heap sort (Floyd\'s sift-down, Advanced)',
      code: `def sift_down_bottom_up(a, end):
    """Replace the root of the max-heap a[0:end] correctly, with about
    log2(end) comparisons on the way down plus a short climb."""
    x = a[0]
    j = 0
    while 2 * j + 2 < end:             # descend: both children exist
        c = 2 * j + 1
        if a[c + 1] > a[c]:
            c += 1
        a[j] = a[c]                    # move the larger child up
        j = c
    if 2 * j + 1 < end:                # a lone left child at the bottom
        a[j] = a[2 * j + 1]
        j = 2 * j + 1
    while j > 0:                       # climb: put x back on the path
        p = (j - 1) // 2
        if not x > a[p]:
            break
        a[j] = a[p]                    # move the path item back down
        j = p
    a[j] = x

def heap_sort_bottom_up(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   # ordinary build phase
        k = i
        while 2 * k + 1 < n:
            c = 2 * k + 1
            if c + 1 < n and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[k]:
                break
            a[k], a[c] = a[c], a[k]
            k = c
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down_bottom_up(a, end)
    return a

print(heap_sort_bottom_up([4, 10, 3, 5, 1, 9, 2]))   # [1, 2, 3, 4, 5, 9, 10]`,
      walkthrough: [
        { lines: [4, 11], text: 'Remember the root item `x` and leave a "hole" at the root. Walk down, always to the larger child, moving it up into the hole: one comparison per level, and no comparison with `x` at all.' },
        { lines: [12, 14], text: 'The last level may have only a left child; it moves up without a comparison.' },
        { lines: [15, 20], text: 'The hole is now at a leaf. The items along the path are in decreasing order from the root, so `x` belongs somewhere on it: climb while `x` is larger than the parent, moving each such parent back down. Because `x` came from the bottom of the heap, this usually stops after one or two steps.' },
        { lines: [21, 21], text: 'Drop `x` into the hole. The result is the same heap the standard sift-down would produce on distinct keys, with about half the comparisons.' },
        { lines: [25, 33], text: 'The build phase is the ordinary one: there most sift-downs are short, so the bottom-up trick gains little.' },
      ],
      tests: [
        { input: 'heap_sort_bottom_up([])', expected: '[]' },
        { input: 'heap_sort_bottom_up([2, 1])', expected: '[1, 2]' },
        { input: 'heap_sort_bottom_up([3, 3, 1, 2, 2])', expected: '[1, 2, 2, 3, 3]' },
        { input: 'heap_sort_bottom_up(list(range(30))) == list(range(30))', expected: 'True' },
      ],
    },
    {
      id: 'count', title: 'Counting comparisons: standard against bottom-up',
      code: COUNT + `
def sift_down(a, i, end):
    while 2 * i + 1 < end:
        c = 2 * i + 1
        if c + 1 < end and a[c + 1] > a[c]:
            c += 1
        if not a[c] > a[i]:
            return
        a[i], a[c] = a[c], a[i]
        i = c

def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(a, 0, end)

def heap_sort_bottom_up(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        x, a[end] = a[end], a[0]       # the old root goes to its final place
        j = 0
        while 2 * j + 2 < end:
            c = 2 * j + 1
            if a[c + 1] > a[c]:
                c += 1
            a[j] = a[c]
            j = c
        if 2 * j + 1 < end:
            a[j] = a[2 * j + 1]
            j = 2 * j + 1
        while j > 0 and x > a[(j - 1) // 2]:
            a[j] = a[(j - 1) // 2]
            j = (j - 1) // 2
        a[j] = x

values = random_values(1000, seed=5)
print(comparisons(heap_sort, values), comparisons(heap_sort_bottom_up, values))   # 16818 10489
print(comparisons(heap_sort, [1] * 1000), comparisons(heap_sort_bottom_up, [1] * 1000))   # 2994 9966`,
      walkthrough: [
        { lines: [3, 14], text: '`Key` wraps a number and counts every `<` and `>`; Python calls these methods for each comparison the sort makes.' },
        { lines: [16, 22], text: '`comparisons` sorts wrapped keys, checks the result and returns the count.' },
        { lines: [50, 65], text: 'Bottom-up extraction, written inline: the old root goes to `a[end]` and the former last item `x` is placed by "descend to a leaf, then climb".' },
        { lines: [67, 69], text: 'On random input the bottom-up version needs about 37% fewer comparisons (16,818 against 10,489 for these values). On equal keys the standard version wins: it stops at once, while bottom-up still descends every time (about 3,000 against 10,000).' },
      ],
      tests: [
        { input: 'comparisons(heap_sort, []) == comparisons(heap_sort_bottom_up, []) == 0', expected: 'True' },
        { input: 'comparisons(heap_sort, [2, 1])', expected: '1' },
        { input: 'comparisons(heap_sort, random_values(1000, 5)) > 1.5 * comparisons(heap_sort_bottom_up, random_values(1000, 5))', expected: 'True' },
      ],
    },
    {
      id: 'introsort', title: 'Introsort: quick sort, heap sort fallback, insertion sort (Advanced)',
      code: `def insertion_sort(a, lo, hi):          # sorts a[lo..hi] inclusive
    for i in range(lo + 1, hi + 1):
        x, j = a[i], i - 1
        while j >= lo and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x

def heap_sort_range(a, lo, hi):         # heap sort of a[lo..hi], offset by lo
    n = hi - lo + 1
    def sift(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[lo + c + 1] > a[lo + c]:
                c += 1
            if not a[lo + c] > a[lo + i]:
                return
            a[lo + i], a[lo + c] = a[lo + c], a[lo + i]
            i = c
    for i in range(n // 2 - 1, -1, -1):
        sift(i, n)
    for end in range(n - 1, 0, -1):
        a[lo], a[lo + end] = a[lo + end], a[lo]
        sift(0, end)

def median_of_three(a, lo, hi):
    mid = (lo + hi) // 2
    return sorted([a[lo], a[mid], a[hi]])[1]

def intro_sort(a):
    """Sort a in place. O(n log n) worst case, O(log n) extra space."""
    def sort(lo, hi, budget):
        while hi - lo + 1 > 16:
            if budget == 0:
                heap_sort_range(a, lo, hi)     # quick sort is going badly
                return
            budget -= 1
            pivot = median_of_three(a, lo, hi)
            i, j = lo - 1, hi + 1              # Hoare partition (chapter 33)
            while True:
                i += 1
                while a[i] < pivot:
                    i += 1
                j -= 1
                while a[j] > pivot:
                    j -= 1
                if i >= j:
                    break
                a[i], a[j] = a[j], a[i]
            if j - lo < hi - j:                # smaller side first
                sort(lo, j, budget)
                lo = j + 1
            else:
                sort(j + 1, hi, budget)
                hi = j
        insertion_sort(a, lo, hi)
    sort(0, len(a) - 1, 2 * max(len(a), 1).bit_length())
    return a

print(intro_sort([9, 3, 7, 1, 8, 2, 6, 4, 5, 0] * 3)[:12])   # [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]`,
      walkthrough: [
        { lines: [1, 7], text: 'Insertion sort on an inclusive range, for the small ranges at the end ([Bubble, Selection and Insertion Sort](#elementary-sorts)).' },
        { lines: [9, 24], text: 'Listing 2 applied to the slice `a[lo..hi]` without copying it: heap index `i` lives at array index `lo + i`.' },
        { lines: [30, 36], text: 'The budget starts at about $2 log₂ n$ (`bit_length` is $⌊log₂ n⌋ + 1$). Each partition level spends one unit; a range reached with no budget left is heap-sorted, which caps the work at $O(m log m)$ for that range.' },
        { lines: [37, 53], text: 'Median-of-three pivot and the Hoare partition of chapter 33, with the smaller side handled by recursion so the stack stays $O(log n)$.' },
        { lines: [54, 54], text: 'Ranges of at most 16 items fall out of the loop and are insertion-sorted.' },
      ],
      tests: [
        { input: 'intro_sort([])', expected: '[]' },
        { input: 'intro_sort(list(range(100, 0, -1))) == list(range(1, 101))', expected: 'True' },
        { input: 'intro_sort([1, 2] * 50) == [1] * 50 + [2] * 50', expected: 'True' },
        { input: '(lambda a: (heap_sort_range(a, 1, 4), a)[1])([9, 5, 4, 3, 1, 0])', expected: '[9, 1, 3, 4, 5, 0]' },
      ],
    },
    {
      id: 'partial', title: 'Partial heap sort: the k largest in order',
      code: `def top_k_sorted(nums, k):
    """The k largest items in descending order. O(n + k log n) time."""
    a = list(nums)
    n = len(a)
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    for i in range(n // 2 - 1, -1, -1):   # O(n) build
        sift_down(i, n)
    out = []
    for end in range(n - 1, n - 1 - k, -1):   # only k extractions
        out.append(a[0])
        a[0] = a[end]
        sift_down(0, end)
    return out

print(top_k_sorted([4, 10, 3, 5, 1, 9, 2], 3))   # [10, 9, 5]`,
      walkthrough: [
        { lines: [14, 15], text: 'The full build costs $Θ(n)$, whatever $k$ is.' },
        { lines: [17, 20], text: 'Stop after $k$ extractions: $O(k log n)$. Total $O(n + k log n)$, which is $O(n)$ when $k ≤ n / log n$. `heapq.nlargest` instead keeps a size-$k$ min-heap: $O(n log k)$, better when $k$ is small and the input is a stream.' },
      ],
      tests: [
        { input: 'top_k_sorted([4, 10, 3, 5, 1, 9, 2], 0)', expected: '[]' },
        { input: 'top_k_sorted([3, 1, 2], 3)', expected: '[3, 2, 1]' },
        { input: 'top_k_sorted([5, 5, 1], 2)', expected: '[5, 5]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'build max-heap', best: '$Θ(n)$', worst: '$Θ(n)$, $< 2n$ comparisons', space: '$O(1)$', why: 'Sift-down from each internal node; heights sum to $n − popcount(n)$. Measured 1.85 comparisons per item.' },
      { operation: 'one extraction from a heap of $m$', worst: '$≤ 2⌊log₂ m⌋$ comparisons', space: '$O(1)$', why: 'Two comparisons per level on one root-to-leaf path.' },
      { operation: 'heap sort, distinct keys', best: '$Θ(n log n)$', average: '$≈ 2n log₂ n$ comparisons', worst: '$Θ(n log n)$', space: '$O(1)$', why: 'The item moved to the root usually sinks most of the way. Measured 16,849 for $n = 1000$ (bound 17,944).' },
      { operation: 'heap sort, all keys equal', best: '$Θ(n)$', space: '$O(1)$', why: 'Every sift-down stops at once (no child is larger). Measured 2,994 for $n = 1000$.' },
      { operation: 'bottom-up heap sort', average: '$≈ n log₂ n + O(n)$', worst: '$≤ 1.5 n log₂ n + O(n)$', space: '$O(1)$', why: 'One comparison per level on the way down, a short climb. Measured 1.04 $n log₂ n$ for $10⁵$.' },
      { operation: 'partial heap sort (top $k$ in order)', worst: '$O(n + k log n)$', space: '$O(1)$ in place', why: 'Full build, then only $k$ extractions.' },
      { operation: 'introsort', average: '$Θ(n log n)$ (quick sort speed)', worst: '$Θ(n log n)$', space: '$O(log n)$', why: 'Depth budget $2⌊log₂ n⌋$ caps quick sort; heap sort finishes the ranges that exceed it.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Heap sort has the best guarantees of the three classic $O(n log n)$ sorts (worst case and space) and the worst constants: about twice the comparisons of merge sort and a memory access pattern that defeats caches. Measured in Node.js it is 1.5 times slower than quick sort at $10⁵$ items and 3.4 times slower at $10⁷$. That is why libraries keep it as a fallback rather than the main sort.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Building the max-heap', level: 'beginner',
      problem: [{ t: 'p', text: 'Turn `[4, 10, 3, 5, 1]` into a max-heap with bottom-up heapify.' }],
      steps: [
        { text: '**Internal nodes:** $n = 5$, so indices $⌊5/2⌋ − 1 = 1$ down to 0. The leaves 3, 5, 1 (indices 2 to 4) are heaps already.', state: H([4, 10, 3, 5, 1]) },
        { text: '**i = 1** (value 10): children 5 and 1. The larger child 5 is not larger than 10, so nothing moves. Two comparisons.' },
        { text: '**i = 0** (value 4): children 10 and 3; 10 is larger than 4, swap: `[10, 4, 3, 5, 1]`. Continue at index 1: children 5 and 1; 5 is larger than 4, swap: `[10, 5, 3, 4, 1]`. Index 3 is a leaf: stop.', state: H([10, 5, 3, 4, 1], [0, 1, 3]) },
        { text: '**Result:** `[10, 5, 3, 4, 1]`, every parent at least its children. Six comparisons in total, below the bound $2(n − popcount(n)) = 2(5 − 2) = 6$.' },
      ],
      takeaway: 'Bottom-up heapify sifts down every internal node from the last one to the root. Most nodes are near the bottom, so most sift-downs are short: $O(n)$ in total.',
    },
    {
      title: 'The sort phase, extraction by extraction', level: 'easy',
      problem: [{ t: 'p', text: 'Continue from the heap `[10, 5, 3, 4, 1]` and finish heap sort. Show the array after each swap and sift-down.' }],
      steps: [
        { text: '**end = 4:** swap 10 and 1: `[1, 5, 3, 4 | 10]`. Sift 1 down in `a[0:4]`: larger child 5, swap; then child 4, swap: `[5, 4, 3, 1 | 10]`.', state: A([5, 4, 3, 1, 10], [4], { end: 4 }) },
        { text: '**end = 3:** swap 5 and 1: `[1, 4, 3 | 5, 10]`. Sift: larger child 4, swap: `[4, 1, 3 | 5, 10]`.', state: A([4, 1, 3, 5, 10], [3, 4], { end: 3 }) },
        { text: '**end = 2:** swap 4 and 3: `[3, 1 | 4, 5, 10]`. Sift: child 1 is not larger than 3, stop.' },
        { text: '**end = 1:** swap 3 and 1: `[1 | 3, 4, 5, 10]`. The heap has one item: done. `[1, 3, 4, 5, 10]`.', state: A([1, 3, 4, 5, 10], [0, 1, 2, 3, 4]) },
      ],
      takeaway: 'Each extraction moves the current maximum into the slot just freed at the end of the heap, so the sorted suffix grows from the right while the heap shrinks.',
    },
    {
      title: 'Why heap sort is not stable', level: 'easy',
      problem: [{ t: 'p', text: 'Sort `[(2, \'a\'), (2, \'b\'), (1, \'c\')]` by the number with heap sort. Are the two 2s still in the order a, b?' }],
      steps: [
        { text: '**Build:** the root `(2, a)` has children `(2, b)` and `(1, c)`; no child is larger, so nothing moves.' },
        { text: '**end = 2:** swap the root `(2, a)` with `(1, c)`: `[(1, c), (2, b) | (2, a)]`. Sift: child `(2, b)` is larger than `(1, c)`, swap: `[(2, b), (1, c) | (2, a)]`.' },
        { text: '**end = 1:** swap `(2, b)` with `(1, c)`: `[(1, c), (2, b), (2, a)]`. The equal keys came out as b, a: **reversed**.' },
        { text: '**Why:** the first equal item extracted is the one at the root, and it goes to the **end** of the array, behind the other one. Long-distance swaps are what make heap sort (and quick sort) unstable.' },
      ],
      takeaway: 'Heap sort is not stable. If equal keys must keep their order, use merge sort (or Python\'s `sorted`), or sort `(key, index)` pairs at the cost of $O(n)$ memory.',
    },
    {
      title: 'Comparisons for 1,000 items, against the bounds', level: 'medium',
      problem: [{ t: 'p', text: 'Bound the comparisons of heap sort on $n = 1000$ distinct items, and compare with the measured average 16,849 and the lower bound 8,530.' }],
      steps: [
        { text: '**Build phase:** each sift-down from a node of height $h$ makes at most $2h$ comparisons, and node heights sum to $n − popcount(n) = 1000 − 6 = 994$: at most 1,988.' },
        { text: '**Sort phase:** extracting from a heap of $m$ items costs at most $2⌊log₂ m⌋$, for $m = 999$ down to 1. The sum $Σ 2⌊log₂ m⌋$ is 15,956 (about 500 heaps have $⌊log₂ m⌋ = 9$, and so on).' },
        { text: '**Total bound:** 17,944. **Measured:** 16,849 on average, 94% of the bound: the sinking item comes from the bottom and nearly always sinks most of the way down again.' },
        { text: '**Against the others:** lower bound 8,530, merge sort 8,732, random quick sort ≈ 11,000, bottom-up heap sort 10,536. Heap sort\'s guarantee costs about twice the minimum number of comparisons.' },
      ],
      takeaway: 'Heap sort is $≈ 2n log₂ n$ on almost every input; the bottom-up variant removes most of the second comparison per level.',
    },
    {
      title: 'Introsort against a fixed-pivot killer', level: 'hard',
      problem: [{ t: 'p', text: 'A quick sort with pivot "first item" receives sorted input of $n = 10⁶$ items. Compare its cost with introsort using the same pivot rule and a depth budget of $2⌊log₂ n⌋ = 38$.' }],
      steps: [
        { text: '**Plain quick sort:** every pivot is the minimum, so each partition peels off one item: $n(n − 1)/2 ≈ 5 × 10¹¹$ comparisons and recursion depth $10⁶$. Days of work, and a stack overflow long before that.' },
        { text: '**Introsort, first 38 levels:** the same bad partitions, but only 38 of them, each costing at most $n$: about $3.8 × 10⁷$ comparisons. The remaining range still has $10⁶ − 38$ items.' },
        { text: '**Budget exhausted:** that range is heap-sorted: about $2n log₂ n ≈ 4 × 10⁷$ comparisons. Total about $8 × 10⁷$, four orders of magnitude less than plain quick sort.' },
        { text: '**On random input** the budget is almost never used up (listing 5 never fell back on $10⁵$ or $10⁶$ random items, measured), so introsort costs the same as quick sort: the fallback is cheap insurance. This is the design of C++ `std::sort`.' },
      ],
      takeaway: 'Introsort turns quick sort\'s rare worst case into heap sort\'s guaranteed $O(n log n)$, while keeping quick sort\'s speed whenever things go normally.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Sifting past the heap boundary', blocks: [
      { t: 'p', text: 'Calling `sift_down(a, 0, n)` instead of `sift_down(a, 0, end)` in the sort phase lets the sinking item swap with items in the sorted suffix: on `[3, 1, 2]` the output is not sorted. Pass the current heap size and check `child < end` for both children.' },
    ] },
    { kind: 'mistake', title: 'A min-heap for ascending in-place order', blocks: [
      { t: 'p', text: 'In-place heap sort with a **min**-heap puts the minimum at the end first, producing **descending** order. For ascending order use a max-heap (or reverse at the end, practice problem 2). With `heapq`, which is min-heap only, use the copying version of listing 1.' },
    ] },
    { kind: 'mistake', title: 'Building with n pushes', blocks: [
      { t: 'p', text: 'Building the heap by sifting items up one at a time is correct but $Θ(n log n)$ in the worst case (coding exercise 3). Bottom-up heapify (sift down from $⌊n/2⌋ − 1$ to 0) is $Θ(n)$. Starting that loop at $n − 1$ only wastes time on leaves; starting it one index too low, at $⌊n/2⌋ − 2$, skips the last internal node and can leave a broken heap: on `[1, 2, 3, 4]` only index 0 is sifted, giving `[3, 2, 1, 4]`, where 2 is the parent of 4: not a heap.' },
    ] },
    { kind: 'misconception', title: '"O(n log n) worst case means heap sort is the fastest choice"', blocks: [
      { t: 'p', text: 'Asymptotic guarantees hide constants. Heap sort makes twice the comparisons of merge sort and, on large arrays, misses the cache at almost every level of every sift-down (3.4 times slower than quick sort at $10⁷$ items, measured). It is chosen for its **space** and **guarantee**, not for speed.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, one item, two items, duplicates', blocks: [
      { t: 'p', text: 'For $n ≤ 1$ both loops run zero times, which is correct. Test two items in both orders (the boundary checks), all-equal input (no swaps should happen in sift-down), and an odd heap size where the last internal node has only a left child.' },
    ] },
    { kind: 'interview-pitfall', title: 'Answering "sort in O(1) extra space with an O(n log n) guarantee"', blocks: [
      { t: 'p', text: 'The answer is heap sort; say why the alternatives fail the constraints: merge sort needs $Θ(n)$ extra on arrays, quick sort is $Θ(n²)$ in the worst case (and uses $O(log n)$ stack, which interviewers usually accept as "in place"). Mention that it is unstable and not adaptive, and that in practice `sorted` or introsort would be used.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'top-k', note: 'Partial heap sort gives the top $k$ in order in $O(n + k log n)$; a size-$k$ heap gives them in $O(n log k)$ ([Heap Patterns](#heap-patterns)). Both are the "selection with a heap" idea of this chapter.' },
    { pattern: 'sorting', note: 'When a problem forbids extra memory and needs a worst-case bound, heap sort is the in-place answer; otherwise use the library sort.' },
    { pattern: 'divide-and-conquer', note: 'Introsort combines a divide-and-conquer sort (quick sort) with a heap-based fallback: knowing both algorithms\' weak spots is what makes the hybrid safe.' },
  ],

  // K — problems
  problems: [
    {
      id: 'heap-sort/build-max-heap', title: 'Build a max-heap in place', level: 'beginner', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Rearrange `a` in place into a max-heap (for every `i`, `a[i] >= a[2*i + 1]` and `a[i] >= a[2*i + 2]` when those children exist) and return it. Many arrangements are valid; the tests check the property with `is_max_heap` and that the items are unchanged.' }],
      examples: [
        { input: 'a = [4, 10, 3, 5, 1]', output: '[10, 5, 3, 4, 1] (one valid heap)' },
        { input: 'a = [1, 2, 3]', output: '[3, 2, 1] (one valid heap)' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Is a list sorted in **descending** order a max-heap?',
        'Yes: every parent index is smaller than its children\'s indices, so its value is at least theirs. That gives an $O(n log n)$ solution. Can you do it in $O(n)$?',
        'Sift down every internal node, from index $n // 2 − 1$ down to 0.',
      ],
      bruteForce: {
        idea: 'Sort in descending order: parents come before children, so every parent is at least its children.',
        code: `def build_max_heap(a):
    a.sort(reverse=True)
    return a

def is_max_heap(a):                    # test helper
    return all(a[(i - 1) // 2] >= a[i] for i in range(1, len(a)))`,
        time: '$O(n log n)$', space: '$O(1)$ extra (Timsort may use up to $n/2$)',
      },
      optimized: {
        idea: 'Bottom-up heapify with a max-heap sift-down.',
        code: `def build_max_heap(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        j = i
        while 2 * j + 1 < n:
            c = 2 * j + 1
            if c + 1 < n and a[c + 1] > a[c]:
                c += 1
            if a[c] <= a[j]:
                break
            a[j], a[c] = a[c], a[j]
            j = c
    return a

def is_max_heap(a):                    # test helper
    return all(a[(i - 1) // 2] >= a[i] for i in range(1, len(a)))`,
        time: '$Θ(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** before processing index $i$, every node with index greater than $i$ is the root of a max-heap. Initially true, since indices $≥ n // 2$ are leaves. Processing $i$: both its subtrees are heaps by the invariant, and sift-down on a node whose subtrees are heaps makes its whole subtree a heap. After $i = 0$, the root\'s subtree, which is the whole array, is a max-heap. **Cost:** a node at height $h$ sifts at most $h$ levels; the heights sum to less than $n$, so $Θ(n)$, as chapter 26 proved for min-heaps.' },
      ],
      tests: [
        { input: 'is_max_heap(build_max_heap([4, 10, 3, 5, 1]))', expected: 'True' },
        { input: 'sorted(build_max_heap([4, 10, 3, 5, 1]))', expected: '[1, 3, 4, 5, 10]' },
        { input: 'build_max_heap([])', expected: '[]' },
        { input: 'is_max_heap(build_max_heap(list(range(100))))', expected: 'True' },
        { input: 'is_max_heap(build_max_heap([2, 2, 1, 2]))', expected: 'True' },
      ],
    },
    {
      id: 'heap-sort/descending-min-heap', title: 'Sort descending in place with a min-heap', level: 'easy', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Sort `a` in **descending** order in place with $O(1)$ extra space and $O(n log n)$ worst-case time, and return it. Do not call `sort`, `sorted` or `heapq`.' }],
      examples: [
        { input: 'a = [3, 1, 4, 1, 5]', output: '[5, 4, 3, 1, 1]' },
        { input: 'a = []', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Insertion or selection sort would work in $O(n²)$.',
        'In-place heap sort with a max-heap gives ascending order. What happens if every comparison is flipped?',
        'A min-heap\'s root is the minimum; swapping it to the end of the heap builds the suffix from the smallest item leftwards: descending order.',
      ],
      bruteForce: {
        idea: 'Selection sort for the maximum, front to back.',
        code: `def sort_descending(a):
    for i in range(len(a)):
        m = max(range(i, len(a)), key=a.__getitem__)
        a[i], a[m] = a[m], a[i]
    return a`,
        time: '$Θ(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Heap sort with every comparison reversed: a min-heap in the prefix, the extracted minima collect at the end.',
        code: `def sort_descending(a):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] < a[c]:
                c += 1                 # the smaller child
            if not a[c] < a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]    # the minimum goes last
        sift_down(0, end)
    return a`,
        time: '$Θ(n log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'This is listing 2 with `<` and `>` exchanged, so the same invariant holds with "smallest" in place of "largest": `a[0:end + 1]` is a min-heap, and the suffix `a[end + 1:]` holds the smallest items in **descending** order, each no larger than every heap item. Each extraction places the heap\'s minimum, which is at least every item already in the suffix, just before the suffix. At the end, the array is in descending order. The cost is that of heap sort: $Θ(n)$ to build, $O(log n)$ per extraction.' },
      ],
      tests: [
        { input: 'sort_descending([3, 1, 4, 1, 5])', expected: '[5, 4, 3, 1, 1]' },
        { input: 'sort_descending([])', expected: '[]' },
        { input: 'sort_descending([7])', expected: '[7]' },
        { input: 'sort_descending(list(range(50))) == list(range(49, -1, -1))', expected: 'True' },
      ],
    },
    {
      id: 'heap-sort/top-k-sorted', title: 'The k largest, in descending order', level: 'medium', patterns: ['top-k'],
      statement: [{ t: 'p', text: 'Return the $k$ largest items of `nums` in descending order. Aim for $O(n + k log n)$ time; you may reorder a copy of the list. Compare your approach with `heapq.nlargest`, which runs in $O(n log k)$.' }],
      examples: [
        { input: 'nums = [4, 10, 3, 5, 1, 9, 2], k = 3', output: '[10, 9, 5]' },
        { input: 'nums = [1, 1, 1], k = 2', output: '[1, 1]' },
      ],
      constraints: ['$0 ≤ k ≤ n ≤ 10⁵$'],
      hints: [
        'Sorting gives $O(n log n)$. Do you need the whole order?',
        'Build a max-heap in $O(n)$. How much does each of the next $k$ extractions cost?',
        'Stop heap sort after $k$ extractions, collecting the roots.',
      ],
      bruteForce: {
        idea: 'Sort descending and take a prefix.',
        code: `def top_k_sorted(nums, k):
    return sorted(nums, reverse=True)[:k]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Partial heap sort: bottom-up build, then $k$ extractions (listing 6).',
        code: `def top_k_sorted(nums, k):
    a = list(nums)
    n = len(a)
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    out = []
    for end in range(n - 1, n - 1 - k, -1):
        out.append(a[0])
        a[0] = a[end]
        sift_down(0, end)
    return out`,
        time: '$O(n + k log n)$', space: '$O(n)$ for the copy',
      },
      whyItWorks: [
        { t: 'p', text: 'After the build, `a[0:n]` is a max-heap. The loop keeps the invariant that `out` holds the largest `len(out)` items in descending order and `a[0:end + 1]` is a max-heap of the remaining items: the root is the largest remaining item, so appending it keeps `out` correct, and moving the last heap item to the root and sifting it down repairs the smaller heap. (The extracted root is not written back into the array; it is not needed there.) After $k$ iterations `out` is the answer. **Cost:** $Θ(n)$ to build plus $k$ sift-downs of $O(log n)$. When is which better? $n + k log n$ against `nlargest`\'s $n log k$: for $k = 10$ and $n = 10⁶$ both are about linear; for $k = n/2$ the partial sort is $O(n log n)$ with a small constant while `nlargest` is $Θ(n log n)$ with a larger one.' },
      ],
      tests: [
        { input: 'top_k_sorted([4, 10, 3, 5, 1, 9, 2], 3)', expected: '[10, 9, 5]' },
        { input: 'top_k_sorted([1, 1, 1], 2)', expected: '[1, 1]' },
        { input: 'top_k_sorted([5, 2], 0)', expected: '[]' },
        { input: 'top_k_sorted([2, 8, 6], 3)', expected: '[8, 6, 2]' },
      ],
    },
    {
      id: 'heap-sort/introsort', title: 'Make quick sort safe: introsort', level: 'hard', patterns: ['divide-and-conquer', 'sorting'],
      statement: [
        { t: 'p', text: 'Write `intro_sort(a)`: an in-place sort that uses quick sort with the **first item** as pivot (a deliberately bad, deterministic rule) but guarantees $O(n log n)$ comparisons on every input, by heap-sorting any range reached after $2⌊log₂ n⌋ + 2$ levels of partitioning. Ranges of at most 16 items are insertion-sorted. The tests count comparisons with the provided `comparisons(sort_fn, values)` helper (the `Key` class counts `<` and `>`), so compare items only with `<` and `>`.' },
      ],
      examples: [
        { input: 'intro_sort([5, 2, 9, 1, 5, 6])', output: '[1, 2, 5, 5, 6, 9]' },
        { input: 'comparisons(intro_sort, list(range(2000)))', output: 'well under 100,000 (plain first-pivot quick sort: 1,999,000 and a RecursionError)' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', 'No randomness; no library sort.'],
      hints: [
        'Write the three pieces separately: a Lomuto partition with pivot `a[lo]`, a heap sort of a sub-range `a[lo..hi]`, an insertion sort of a sub-range.',
        'Give the recursive function a `depth` argument that decreases with each partition. When it reaches 0, heap-sort the range and return.',
        'Recurse on the smaller side and loop on the larger, so even the quick-sort part has an $O(log n)$ stack.',
      ],
      bruteForce: {
        idea: 'Plain quick sort with the first item as pivot: correct, but $Θ(n²)$ and recursion depth $n$ on sorted input (it fails the comparison-budget test).',
        code: COUNT + `
def intro_sort(a):
    def sort(lo, hi):
        if lo >= hi:
            return
        pivot, i = a[lo], lo + 1
        for j in range(lo + 1, hi + 1):
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[lo], a[i - 1] = a[i - 1], a[lo]
        sort(lo, i - 2)
        sort(i, hi)
    sort(0, len(a) - 1)
    return a`,
        time: '$Θ(n²)$ worst case', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'Introsort: partition while the depth budget lasts, heap-sort a range when it runs out, insertion-sort small ranges.',
        code: COUNT + `
def intro_sort(a):
    def insertion(lo, hi):
        for i in range(lo + 1, hi + 1):
            x, j = a[i], i - 1
            while j >= lo and a[j] > x:
                a[j + 1] = a[j]
                j -= 1
            a[j + 1] = x

    def heap_range(lo, hi):
        n = hi - lo + 1
        def sift(i, end):
            while 2 * i + 1 < end:
                c = 2 * i + 1
                if c + 1 < end and a[lo + c + 1] > a[lo + c]:
                    c += 1
                if not a[lo + c] > a[lo + i]:
                    return
                a[lo + i], a[lo + c] = a[lo + c], a[lo + i]
                i = c
        for i in range(n // 2 - 1, -1, -1):
            sift(i, n)
        for end in range(n - 1, 0, -1):
            a[lo], a[lo + end] = a[lo + end], a[lo]
            sift(0, end)

    def sort(lo, hi, depth):
        while hi - lo + 1 > 16:
            if depth == 0:
                heap_range(lo, hi)
                return
            depth -= 1
            pivot, i = a[lo], lo + 1   # Lomuto with the first item as pivot
            for j in range(lo + 1, hi + 1):
                if a[j] < pivot:
                    a[i], a[j] = a[j], a[i]
                    i += 1
            p = i - 1
            a[lo], a[p] = a[p], a[lo]
            if p - lo < hi - p:
                sort(lo, p - 1, depth)
                lo = p + 1
            else:
                sort(p + 1, hi, depth)
                hi = p - 1
        insertion(lo, hi)

    n = len(a)
    sort(0, n - 1, 2 * (max(n, 1).bit_length() - 1) + 2)
    return a`,
        time: '$Θ(n log n)$ worst case', space: '$O(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** every range is finished by exactly one of three correct procedures: partitioning plus recursion (correct by strong induction as in chapter 33), heap sort of the range, or insertion sort of a range of at most 16 items. **Worst-case cost:** ranges at the same partitioning depth are disjoint, so each of the at most $2⌊log₂ n⌋ + 2$ depths costs at most $n$ comparisons; the ranges handed to heap sort are disjoint, so they cost $Σ O(mᵢ log mᵢ) = O(n log n)$; insertion sort costs at most $16²/2$ per range on disjoint ranges, $O(n)$. On sorted input of 2,000 items the plain version makes 1,999,000 comparisons (and needs recursion depth 2,000); introsort spends its 22 levels peeling off one item each (43,747 comparisons) and then heap-sorts the remaining 1,978 items (38,801 more): 82,548 in total, measured.' },
      ],
      tests: [
        { input: 'intro_sort([5, 2, 9, 1, 5, 6])', expected: '[1, 2, 5, 5, 6, 9]' },
        { input: 'intro_sort([])', expected: '[]' },
        { input: 'comparisons(intro_sort, list(range(2000))) < 100000', expected: 'True' },
        { input: 'comparisons(intro_sort, list(range(2000, 0, -1))) < 100000', expected: 'True' },
        { input: 'comparisons(intro_sort, random_values(3000, 1)) < 60000', expected: 'True' },
      ],
    },
    {
      id: 'heap-sort/sort-array', title: 'Sort an array: O(n log n) worst case, O(1) extra space', level: 'interview', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'An interviewer asks: "Sort this list of integers without any built-in sort. Your solution must be $O(n log n)$ in the **worst** case and use $O(1)$ extra space." Implement `sort_array(nums)` (in place, return it), and be ready to say why merge sort and quick sort do not meet the constraints as stated.' }],
      examples: [
        { input: 'nums = [5, 2, 3, 1]', output: '[1, 2, 3, 5]' },
        { input: 'nums = [5, 1, 1, 2, 0, 0]', output: '[0, 0, 1, 1, 2, 5]' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$−5 × 10⁴ ≤ nums[i] ≤ 5 × 10⁴$'],
      hints: [
        'Merge sort is $O(n log n)$ worst case but needs $Θ(n)$ extra memory on arrays. Quick sort is in place but $Θ(n²)$ in the worst case.',
        'Which $O(n log n)$ sort keeps its data structure inside the array being sorted?',
        'Heap sort: a max-heap in the prefix, the sorted suffix behind it.',
      ],
      bruteForce: {
        idea: 'Insertion sort: in place and simple, but $Θ(n²)$ in the worst case.',
        code: `def sort_array(nums):
    for i in range(1, len(nums)):
        x, j = nums[i], i - 1
        while j >= 0 and nums[j] > x:
            nums[j + 1] = nums[j]
            j -= 1
        nums[j + 1] = x
    return nums`,
        time: '$Θ(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'In-place heap sort (listing 2).',
        code: `def sort_array(nums):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and nums[c + 1] > nums[c]:
                c += 1
            if not nums[c] > nums[i]:
                return
            nums[i], nums[c] = nums[c], nums[i]
            i = c
    n = len(nums)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        nums[0], nums[end] = nums[end], nums[0]
        sift_down(0, end)
    return nums`,
        time: '$Θ(n log n)$ worst case', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Correct by the heap-sort invariant (max-heap prefix, sorted suffix of the largest items, every heap item $≤$ every suffix item). Worst case: $< 2n$ comparisons to build plus at most $2⌊log₂ m⌋$ per extraction, so $Θ(n log n)$ on every input; the only memory used is a few indices, and sift-down is iterative, so not even a recursion stack. **What to say in the interview:** merge sort meets the time bound but needs a $Θ(n)$ buffer on arrays; quick sort is in place (with an $O(log n)$ stack if written carefully) but has a $Θ(n²)$ worst case unless it falls back to heap sort, which is introsort. Heap sort is unstable and not adaptive, which this problem does not care about, and in production you would call the library sort.' },
      ],
      tests: [
        { input: 'sort_array([5, 2, 3, 1])', expected: '[1, 2, 3, 5]' },
        { input: 'sort_array([5, 1, 1, 2, 0, 0])', expected: '[0, 0, 1, 1, 2, 5]' },
        { input: 'sort_array([1])', expected: '[1]' },
        { input: 'sort_array([-1, -3, 2])', expected: '[-3, -1, 2]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'complexity', id: 'kc-build', prompt: [{ t: 'p', text: 'What does the build phase of heap sort cost on $n$ items?' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'Bottom-up heapify: most nodes are near the bottom and sift only a few levels; heights sum to $n − popcount(n)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is building by $n$ successive pushes (sift-up), or the whole sort.' },
        { text: '$Θ(log n)$', correct: false, why: 'Every internal node must be examined: at least $n/2$ of them.' },
        { text: '$Θ(n²)$', correct: false, why: 'No phase of heap sort is quadratic.' },
      ] },
      { type: 'truefalse', id: 'kc-stable', prompt: [{ t: 'p', text: 'Heap sort is stable.' }], answer: false,
        why: '`[(2, a), (2, b)]` comes out as `[(2, b), (2, a)]`: the root jumps to the end of the heap, behind its equal.' },
      { type: 'short', id: 'kc-after-build', prompt: [{ t: 'p', text: 'Bottom-up heapify (max-heap) is applied to `[1, 2, 3]`. What is the array afterwards? Write it like `[a, b, c]`.' }], accept: ['[3, 2, 1]', '[3,2,1]'],
        why: 'Only index 0 has children: 2 and 3. The larger child 3 is larger than 1, so they swap: `[3, 2, 1]`.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-space', prompt: [{ t: 'p', text: 'Extra space used by in-place heap sort (listing 2)?' }], options: [
        { text: '$O(1)$', correct: true, why: 'The heap and the sorted suffix share the array, and sift-down is a loop.' },
        { text: '$O(log n)$', correct: false, why: 'That is quick sort\'s stack. Heap sort needs no recursion.' },
        { text: '$Θ(n)$', correct: false, why: 'That is merge sort\'s buffer, or the `heapq` version that builds a new list.' },
        { text: '$O(√n)$', correct: false, why: 'Nothing in heap sort grows with $√n$.' },
      ] },
      { type: 'mcq', id: 'mcq-comparisons', prompt: [{ t: 'p', text: 'About how many comparisons does standard heap sort make on 1,000 random distinct items?' }], options: [
        { text: 'About 16,800, about twice the lower bound', correct: true, why: 'Two comparisons per level, and the sinking item usually sinks most of the way: measured 16,849 on average, bound 17,944.' },
        { text: 'About 8,500, the lower bound', correct: false, why: 'Merge sort comes close to that (8,732); heap sort does not.' },
        { text: 'About 500,000', correct: false, why: 'That is $n²/2$, a quadratic sort.' },
        { text: 'About 1,000', correct: false, why: 'Sorting needs at least $⌈log₂ 1000!⌉ = 8,530$ comparisons in the worst case.' },
      ] },
      { type: 'mcq', id: 'mcq-equal', prompt: [{ t: 'p', text: 'Standard heap sort (listing 2) on $n$ equal keys runs in:' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'No child is ever larger than its parent, so every sift-down stops after two comparisons.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is true for distinct keys, and for the bottom-up variant, which always descends.' },
        { text: '$Θ(n²)$', correct: false, why: 'That is Lomuto quick sort on equal keys.' },
        { text: '$Θ(log n)$', correct: false, why: 'There are still $n − 1$ extractions.' },
      ] },
      { type: 'mcq', id: 'mcq-cache', prompt: [{ t: 'p', text: 'Why does heap sort fall further behind quick sort as $n$ grows from $10⁵$ to $10⁷$ (1.5 times slower to 3.4 times slower, measured)?' }], options: [
        { text: 'Sift-down jumps from index $i$ to $2i + 1$, so once the array exceeds the cache, each level costs a cache miss.', correct: true, why: 'Quick sort scans sequentially; heap sort\'s access pattern is scattered.' },
        { text: 'Heap sort is $Θ(n²)$ for large $n$.', correct: false, why: 'It is $Θ(n log n)$ on every input.' },
        { text: 'Quick sort makes fewer comparisons as $n$ grows.', correct: false, why: 'The comparison ratio is roughly constant; the memory behaviour changes.' },
        { text: 'The heap needs to be rebuilt.', correct: false, why: 'It is built once.' },
      ] },
      { type: 'trace', id: 'trace-extract', prompt: [{ t: 'p', text: 'What does this print? (One extraction step of heap sort.)' }], code: `a = [9, 7, 8, 3, 5, 1]
a[0], a[5] = a[5], a[0]
i, end = 0, 5
while 2 * i + 1 < end:
    c = 2 * i + 1
    if c + 1 < end and a[c + 1] > a[c]:
        c += 1
    if not a[c] > a[i]:
        break
    a[i], a[c] = a[c], a[i]
    i = c
print(a)`, answer: '[8, 7, 1, 3, 5, 9]',
        why: 'Swap 9 and 1: `[1, 7, 8, 3, 5, 9]`. Root 1: children 7, 8, larger 8, swap: `[8, 7, 1, 3, 5, 9]`. Index 2 has child index 5, which is not `< end`: stop.' },
      { type: 'mcq', id: 'mcq-introsort', prompt: [{ t: 'p', text: 'What is heap sort\'s role inside introsort (C++ `std::sort`)?' }], options: [
        { text: 'It finishes any range on which quick sort has exceeded its depth budget, guaranteeing $O(n log n)$.', correct: true, why: 'Quick sort handles normal inputs fast; heap sort caps the bad cases.' },
        { text: 'It sorts small ranges.', correct: false, why: 'Insertion sort does that.' },
        { text: 'It chooses the pivots.', correct: false, why: 'Pivots come from median-of-three or similar rules.' },
        { text: 'It makes the sort stable.', correct: false, why: 'Neither quick sort nor heap sort is stable; `std::sort` is not.' },
      ] },
      { type: 'complexity', id: 'cx-partial', prompt: [{ t: 'p', text: 'Building a max-heap and then performing only $k$ extractions costs:' }], options: [
        { text: '$O(n + k log n)$', correct: true, why: '$Θ(n)$ build, $O(log n)$ per extraction.' },
        { text: '$O(n log k)$', correct: false, why: 'That is the size-$k$ heap method (`heapq.nlargest`).' },
        { text: '$O(k log k)$', correct: false, why: 'The build alone reads all $n$ items.' },
        { text: '$O(n log n)$ regardless of $k$', correct: false, why: 'Only the $k$ extractions are done, not $n$.' },
      ] },
    ],
    conceptual: [
      { id: 'con-invariant', question: 'State the loop invariant of in-place heap sort and prove that it holds and implies a sorted result.',
        modelAnswer: [{ t: 'p', text: 'At the start of the iteration with boundary `end`: (1) `a[0..end]` is a max-heap; (2) `a[end+1..]` holds the largest $n − 1 − end$ items in ascending order; (3) every heap item is $≤$ every suffix item. Initially (end = n − 1) the build phase made a heap and the suffix is empty. In an iteration, the root is the heap maximum, no larger than any suffix item by (3); swapping it to position `end` extends the sorted suffix and keeps (3) because it was at least every other heap item. The new root breaks the heap property only at the root, with both subtrees still heaps, so sift-down within `a[0..end − 1]` restores (1). When `end` reaches 0, the suffix `a[1..]` is the $n − 1$ largest items sorted and `a[0]` is at most all of them, so the array is sorted.' }],
        rubric: ['All three parts of the invariant.', 'Initialization from the build phase.', 'Maintenance: the root is the right item, and sift-down restores the heap within the boundary.', 'Termination implies sortedness.'] },
      { id: 'con-why-nlogn', question: 'The build phase is $Θ(n)$. Why is the whole of heap sort still $Θ(n log n)$, even on its best inputs with distinct keys?',
        modelAnswer: [{ t: 'p', text: 'The build is linear because most nodes sit near the bottom of the heap and sift only a few levels. The sort phase is different: every extraction sifts the item moved from the last leaf down from the **root**, and that item tends to be small (it came from the bottom), so it sinks most of the height $⌊log₂ m⌋$ of a heap of $m$ items. Summing over $m = n − 1, …, 1$ gives about $n log₂ n$ levels, $≈ 2n log₂ n$ comparisons (measured 16,849 for $n = 1000$ against the bound 17,944). For distinct keys this cannot be avoided by any input (Schaffer and Sedgewick, 1993); and the comparison lower bound requires $Ω(n log n)$ in the worst case anyway. Only inputs with many equal keys make it linear, because then sift-downs stop at once.' }],
        rubric: ['Contrasts the build (short sifts near the bottom) with extractions (from the root).', 'Explains why the moved item sinks far.', 'Gives the $Σ log m ≈ n log n$ argument.', 'Mentions the equal-keys exception.'] },
      { id: 'con-choose', question: 'Compare heap sort, merge sort and quick sort, and give a situation where each is the right choice.',
        modelAnswer: [{ t: 'p', text: '**Heap sort:** $Θ(n log n)$ worst case and $O(1)$ extra space, but unstable, not adaptive, about $2n log₂ n$ comparisons and cache-unfriendly. Right for memory-tight or real-time code that needs a guarantee (the Linux kernel\'s `sort()`), as introsort\'s fallback, and for partial sorts (top $k$ in order in $O(n + k log n)$). **Merge sort:** $Θ(n log n)$ worst case, stable, close to the comparison lower bound, sequential access, but $Θ(n)$ extra memory on arrays. Right when stability is needed, for linked lists, for external sorting, and when comparisons are expensive (Python\'s Timsort). **Quick sort:** usually fastest on arrays in memory (in place, sequential, cache-friendly), expected $Θ(n log n)$ but $Θ(n²)$ worst case and unstable. Right as the default unstable sort for primitive keys, made safe by randomization or the introsort fallback.' }],
        rubric: ['Correct guarantees for all three (time, space, stability).', 'Names the cache effect.', 'A fitting situation for each.', 'Mentions introsort as the combination.'] },
    ],
    codingExercises: [
      { id: 'ex-is-max-heap', prompt: [{ t: 'p', text: 'Write `is_max_heap(a)`: `True` if every parent is at least each of its children (children of `i` at `2i + 1` and `2i + 2`). Empty and one-item lists are heaps. $O(n)$.' }],
        starterCode: `def is_max_heap(a):
    # your code here
    pass`,
        solution: `def is_max_heap(a):
    return all(a[(i - 1) // 2] >= a[i] for i in range(1, len(a)))`,
        tests: [
          { input: 'is_max_heap([10, 5, 3, 4, 1])', expected: 'True' },
          { input: 'is_max_heap([1, 2])', expected: 'False' },
          { input: 'is_max_heap([])', expected: 'True' },
          { input: 'is_max_heap([5, 5, 5])', expected: 'True' },
        ] },
      { id: 'ex-ternary', prompt: [{ t: 'p', text: 'Write `ternary_heap_sort(a)`: in-place heap sort with a **3-ary** max-heap, where the children of `i` are `3i + 1`, `3i + 2`, `3i + 3` and the parent of `i` is `(i − 1) // 3`. Return `a`. (A $d$-ary heap has height $log_d n$ but needs $d$ comparisons per level, $d / log₂ d$ per halving: 2 for $d = 2$, 1.89 for $d = 3$, 2 for $d = 4$.)' }],
        starterCode: `def ternary_heap_sort(a):
    # your code here
    pass`,
        solution: `def ternary_heap_sort(a):
    def sift_down(i, end):
        while 3 * i + 1 < end:
            c = 3 * i + 1
            for d in (3 * i + 2, 3 * i + 3):
                if d < end and a[d] > a[c]:
                    c = d              # the largest of up to three children
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    n = len(a)
    for i in range((n - 2) // 3, -1, -1):   # the last internal node
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)
    return a`,
        tests: [
          { input: 'ternary_heap_sort([4, 10, 3, 5, 1, 9, 2])', expected: '[1, 2, 3, 4, 5, 9, 10]' },
          { input: 'ternary_heap_sort([])', expected: '[]' },
          { input: 'ternary_heap_sort([2, 1])', expected: '[1, 2]' },
          { input: 'ternary_heap_sort(list(range(40, 0, -1))) == list(range(1, 41))', expected: 'True' },
        ] },
      { id: 'ex-sift-up-build', prompt: [{ t: 'p', text: 'Write `build_by_insertion(a)`: build a max-heap in place by treating `a[0:i]` as a heap and sifting `a[i]` **up** for $i = 1, 2, …$. Return `a`. This is $Θ(n log n)$ in the worst case (ascending input); compare it with bottom-up heapify.' }],
        starterCode: `def build_by_insertion(a):
    # your code here
    pass`,
        solution: `def build_by_insertion(a):
    for i in range(1, len(a)):
        j = i
        while j > 0 and a[(j - 1) // 2] < a[j]:
            p = (j - 1) // 2
            a[p], a[j] = a[j], a[p]
            j = p
    return a`,
        tests: [
          { input: 'build_by_insertion([1, 2, 3, 4, 5])', expected: '[5, 4, 2, 1, 3]' },
          { input: 'build_by_insertion([])', expected: '[]' },
          { input: 'build_by_insertion([3, 1, 2])', expected: '[3, 1, 2]' },
        ] },
    ],
    masteryChallenge: {
      id: 'heap-sort/bottom-up-budget', title: 'Heap sort within a comparison budget', level: 'interview', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Write an in-place heap sort `heap_sort(a)` that sorts 1,000 random distinct keys with at most $1.25 n log₂ n ≈ 12,457$ comparisons. Standard heap sort needs about 16,800, so you must change how extractions sift. Compare items only with `<` and `>`; the tests count comparisons with the provided `comparisons(sort_fn, values)` helper.' }],
      examples: [
        { input: 'heap_sort([4, 10, 3, 5, 1])', output: '[1, 3, 4, 5, 10]' },
        { input: 'comparisons(heap_sort, random_values(1000, 1))', output: 'about 10,500 (at most 12,457)' },
      ],
      constraints: ['$O(1)$ extra space', 'Worst case $O(n log n)$ comparisons', 'No library sort or `heapq`.'],
      hints: [
        'Count where standard heap sort spends comparisons: per level of an extraction, one to choose the larger child and one to compare it with the sinking item.',
        'The sinking item came from the last leaf, so it is usually small and the second comparison nearly always says "keep sinking". Can you avoid asking it?',
        'Descend to a leaf along the larger children without comparing with the sinking item, moving children up. Then climb back up from the leaf to find where the item belongs.',
        'The climb compares the item with its would-be parents; it is usually only one or two steps.',
      ],
      bruteForce: {
        idea: 'Standard heap sort: correct and $O(n log n)$, but about $1.8 n log₂ n$ comparisons, over the budget (it fails the budget test).',
        code: COUNT + `
def heap_sort(a):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)
    return a`,
        time: '$≈ 1.8 n log₂ n$ comparisons', space: '$O(1)$',
      },
      optimized: {
        idea: 'Bottom-up extractions (Floyd): descend along the larger children to a leaf with one comparison per level, then climb to place the item.',
        code: COUNT + `
def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):        # standard build: O(n)
        j = i
        while 2 * j + 1 < n:
            c = 2 * j + 1
            if c + 1 < n and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[j]:
                break
            a[j], a[c] = a[c], a[j]
            j = c
    for end in range(n - 1, 0, -1):
        x, a[end] = a[end], a[0]               # maximum to its place; x sinks
        j = 0
        while 2 * j + 2 < end:                 # descend: 1 comparison per level
            c = 2 * j + 1
            if a[c + 1] > a[c]:
                c += 1
            a[j] = a[c]
            j = c
        if 2 * j + 1 < end:
            a[j] = a[2 * j + 1]
            j = 2 * j + 1
        while j > 0 and x > a[(j - 1) // 2]:   # climb: usually short
            a[j] = a[(j - 1) // 2]
            j = (j - 1) // 2
        a[j] = x
    return a`,
        time: '$≈ n log₂ n + O(n)$ comparisons on average, $≤ 1.5 n log₂ n + O(n)$ worst', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness.** After the old root moves to `a[end]`, the heap `a[0:end]` has a hole at the root and the item $x$ to place. The descent moves the larger child into the hole at each level, so the items along the path, read from the root down, are in non-increasing order and every node off the path still satisfies the heap property with its new parent (the new parent was the larger child, at least its sibling). The hole ends at a leaf. Placing $x$ anywhere on the path where it is $≤$ its parent and $≥$ the item below it keeps the heap property along the path; the climb finds exactly that position, shifting the smaller path items back down. Since any node that $x$ ends up above was on the path and is no larger than $x$, and the node below $x$ on the path was chosen as the larger child, the whole of `a[0:end]` is a heap again. The heap-sort invariant then gives a sorted array.' },
        { t: 'p', text: '**Comparisons.** The descent costs one comparison per level, $⌊log₂ end⌋$ or so; the climb costs one comparison per step plus one. Because $x$ came from a leaf, it belongs near the bottom: on average the climb is a constant number of steps. Summing gives about $n log₂ n + O(n)$ comparisons (measured 10,536 on average for $n = 1000$, 1.06 $n log₂ n$), and in the worst case at most about $1.5 n log₂ n$ (Wegener, 1993). The build phase is unchanged and costs $< 2n$.' },
      ],
      tests: [
        { input: 'heap_sort([4, 10, 3, 5, 1])', expected: '[1, 3, 4, 5, 10]' },
        { input: 'heap_sort([])', expected: '[]' },
        { input: 'heap_sort([2, 2, 1])', expected: '[1, 2, 2]' },
        { input: 'comparisons(heap_sort, random_values(1000, 1)) <= 12457', expected: 'True' },
        { input: 'comparisons(heap_sort, list(range(1000))) <= 12457', expected: 'True' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Heap sort = selection sort with a heap:** the maximum comes from a max-heap in $O(log n)$ instead of a $Θ(n)$ scan.',
      '**In place:** build a max-heap bottom-up ($Θ(n)$), then repeatedly swap the root with the last heap item and sift down within the shrinking heap `a[0:end]`. Max-heap for ascending order.',
      '**Invariant:** heap prefix, sorted suffix of the largest items, every heap item $≤$ every suffix item.',
      '**Cost:** $< 2n$ to build, $≤ 2⌊log₂ m⌋$ per extraction: $Θ(n log n)$ worst case and, for distinct keys, best case; measured 16,849 comparisons for $n = 1000$ (merge sort 8,732). All-equal keys: $Θ(n)$. $O(1)$ extra space.',
      '**Not stable** (the root jumps to the end), **not adaptive** (sorted input costs the same).',
      '**Bottom-up sift-down** [Advanced]: descend to a leaf along larger children, then climb: $≈ n log₂ n$ comparisons instead of $≈ 2n log₂ n$.',
      '**In practice** it loses to quick sort because sift-down jumps $i → 2i + 1$ and misses the cache (measured 1.5× slower at $10⁵$, 3.4× at $10⁷$). It lives on as the **introsort** fallback, in **partial sorts** ($O(n + k log n)$ for the top $k$ in order) and in memory-tight code.',
    ],
    complexity: [
      { operation: 'heap sort', best: '$Θ(n log n)$ distinct; $Θ(n)$ all equal', worst: '$Θ(n log n)$', space: '$O(1)$', why: 'Linear build, $n − 1$ root-to-leaf sift-downs.' },
      { operation: 'bottom-up heap sort', average: '$≈ n log₂ n$ comparisons', worst: '$≤ 1.5 n log₂ n$', space: '$O(1)$', why: 'One comparison per level down, short climb.' },
      { operation: 'top $k$ in order (partial)', worst: '$O(n + k log n)$', space: '$O(1)$', why: 'Build, then $k$ extractions.' },
      { operation: 'introsort', worst: '$Θ(n log n)$', space: '$O(log n)$', why: 'Depth budget, heap-sort fallback.' },
    ],
    templates: [
      { id: 'tpl-heap-sort', title: 'In-place heap sort', code: `def heap_sort(a):
    def sift_down(i, end):
        while 2 * i + 1 < end:
            c = 2 * i + 1
            if c + 1 < end and a[c + 1] > a[c]:
                c += 1
            if not a[c] > a[i]:
                return
            a[i], a[c] = a[c], a[i]
            i = c
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)
    return a` },
      { id: 'tpl-heapq-sort', title: 'Heap sort with heapq (extra memory)', code: `import heapq

def heap_sort_copy(items):
    h = list(items)
    heapq.heapify(h)
    return [heapq.heappop(h) for _ in range(len(h))]` },
    ],
  },

  flashcards: [
    { id: 'fc-idea', front: 'Heap sort in one sentence?', back: 'Build a max-heap, then repeatedly swap the root to the end of the heap and sift the new root down.' },
    { id: 'fc-max', front: 'Max-heap or min-heap for ascending in-place heap sort?', back: 'Max-heap: the maximum goes to the end first. A min-heap gives descending order.' },
    { id: 'fc-invariant', front: 'Heap sort invariant?', back: '`a[0:end]` max-heap; `a[end:]` the largest items sorted; heap items ≤ suffix items.' },
    { id: 'fc-build', front: 'Cost of the build phase?', back: '$Θ(n)$: bottom-up heapify, $< 2n$ comparisons.' },
    { id: 'fc-time', front: 'Heap sort time and space?', back: '$Θ(n log n)$ worst case (also best for distinct keys); $O(1)$ extra space.' },
    { id: 'fc-comparisons', front: 'Heap sort comparisons on 1,000 random items?', back: 'About 16,800 ≈ $1.7 n log₂ n$ (bound ≈ $2n log₂ n$); bottom-up about 10,500; lower bound 8,530.' },
    { id: 'fc-stable', front: 'Is heap sort stable or adaptive?', back: 'Neither. `[(2, a), (2, b)]` → `[(2, b), (2, a)]`; sorted input costs the same as random.' },
    { id: 'fc-equal', front: 'Heap sort on all-equal keys?', back: '$Θ(n)$ (sift-downs stop at once); bottom-up heap sort is still $Θ(n log n)$.' },
    { id: 'fc-bottom-up', front: 'Bottom-up sift-down?', back: 'Descend to a leaf along larger children (1 comparison per level), then climb to place the item.' },
    { id: 'fc-cache', front: 'Why is heap sort slower than quick sort in practice?', back: 'Sift-down jumps $i → 2i + 1$: cache misses on large arrays (3.4× slower at $10⁷$, measured).' },
    { id: 'fc-introsort', front: 'Where is heap sort used today?', back: 'Introsort\'s fallback, partial sorts (top $k$ in $O(n + k log n)$), memory-tight code like the Linux kernel.' },
  ],
};
