// Chapter 32 · Merge Sort. Data only (schema v1).
// Chapter 11 analyzed merge sort's recurrence and had a count-inversions problem; chapter 29 set the
// vocabulary (stable, adaptive, lower bound, Timsort); chapter 31 the divide-and-conquer method.
// This chapter: the merge, exact comparison counts, memory, bottom-up and linked-list versions,
// practical optimizations, counting cross pairs, and external sorting.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

const LIST = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    head = None
    for v in reversed(vals):
        head = ListNode(v, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out
`;

// Recursion tree of merge sort on 8 items: each node shows the sorted result of its range.
const MS8 = {
  kind: 'tree', root: 'r', nodes: [
    { id: 'r', label: '1..7', children: ['a', 'b'] },
    { id: 'a', label: '2457', children: ['a1', 'a2'] }, { id: 'b', label: '1236', children: ['b1', 'b2'] },
    { id: 'a1', label: '25', children: ['x1', 'x2'] }, { id: 'a2', label: '47', children: ['x3', 'x4'] },
    { id: 'b1', label: '13', children: ['x5', 'x6'] }, { id: 'b2', label: '26', children: ['x7', 'x8'] },
    { id: 'x1', label: '5' }, { id: 'x2', label: '2' }, { id: 'x3', label: '4' }, { id: 'x4', label: '7' },
    { id: 'x5', label: '1' }, { id: 'x6', label: '3' }, { id: 'x7', label: '2' }, { id: 'x8', label: '6' },
  ],
};

export default {
  schemaVersion: 1,
  id: 'merge-sort',

  // A — objectives
  objectives: [
    'Write the **merge** of two sorted lists, prove it correct with a loop invariant, and explain why taking ties from the left makes merge sort stable.',
    'Implement merge sort top-down (with one auxiliary buffer instead of slices), bottom-up, and on a linked list, and prove it correct by strong induction.',
    'Count its work exactly: $Θ(n log n)$ in every case, at most $n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1$ comparisons, $Θ(n)$ extra memory, and compare with the $⌈log₂ n!⌉$ lower bound.',
    'Apply the practical optimizations (insertion-sort cutoff, skip the merge when the halves are already in order, copy only one half) and explain how they lead to Timsort.',
    'Use the merge step to **count pairs across the two halves** in $O(n log n)$: inversions, reverse pairs, range sums.',
    'Explain why merge sort is the algorithm for linked lists and for data that does not fit in memory (external sorting with a $k$-way merge). [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'divide-and-conquer': 'You need the divide–conquer–combine skeleton, proofs by strong induction, and the idea that the recursive calls may return extra structure (here: a sorted order) to make the combine cheap.',
    'elementary-sorts': 'You need insertion sort (used as the base case for small ranges) and the vocabulary stable / in place / adaptive, with chapter 29\'s inversion count and $⌈log₂ n!⌉$ lower bound.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Two librarians each hold a stack of index cards in alphabetical order, and they need one combined stack. Neither has to think hard: look at the top card of each stack, move the one that comes first to the output, repeat. When one stack runs out, put the rest of the other on top. Each step moves one card, so merging stacks of 300 and 400 cards takes at most 700 steps. That operation, **merging**, is the whole idea of merge sort.' },
    { t: 'p', text: 'Merge sort splits the list in half, sorts each half recursively, and merges the two sorted halves. It was one of the first programs written for a stored-program computer (John von Neumann, 1945). It is guaranteed $Θ(n log n)$ on every input, it is stable, it sorts linked lists without extra memory, and it sorts data far bigger than memory. Python\'s Timsort is a merge sort at heart. Its one real cost is $Θ(n)$ extra memory for arrays.' },
    { t: 'predict', prompt: 'Merging two sorted lists of 4 items each, how many comparisons are needed at least, and at most?', accept: ['4 and 7', '4, 7', '4 7', '4-7', '4 to 7'], placeholder: 'two numbers', explain: '**At least 4, at most 7.** If every item of one list is smaller than every item of the other, 4 comparisons empty the first list and the rest is copied without comparing. If the lists interleave (`[1, 3, 5, 7]` and `[2, 4, 6, 8]`), every output item except the last needs a comparison: $4 + 4 − 1 = 7$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'merge', title: 'The merge step', label: 'essential',
      blocks: [
        { t: 'p', text: '**Input:** two sorted lists `left` (length $m$) and `right` (length $k$). **Output:** one sorted list of all $m + k$ items. Keep an index into each list; repeatedly compare the two front items, output the smaller and advance past it; when one list is exhausted, output the rest of the other (listing 1).' },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**Invariant** (at each loop test): `out` contains `left[:i]` and `right[:j]`, in sorted order, and every item in `out` is $≤$ every item not yet output. **Initialization:** all empty. **Maintenance:** suppose `left[i] <= right[j]`. Since both lists are sorted, `left[i]` is $≤$ every remaining item of `left`, and $≤$ `right[j]` $≤$ every remaining item of `right`. So it is a smallest remaining item; appending it keeps `out` sorted (by the invariant it is $≥$ everything in `out`) and keeps the second clause. The other case is symmetric. **Termination:** each iteration outputs one item, so the loop ends when a list is empty; the remaining items of the other list are sorted and $≥$ everything in `out`, so appending them gives a sorted list of all $m + k$ items. ∎' },
        ] },
        { t: 'list', items: [
          '**Comparisons:** between $min(m, k)$ (one list is entirely smaller) and $m + k − 1$ (the lists interleave, and every item except the last is output after a comparison).',
          '**Time:** $Θ(m + k)$: every item is copied once.',
          '**Stability:** on a tie, `left[i] <= right[j]` takes the **left** item. The left list holds items that came earlier in the input, so equal items keep their input order. Writing `<` instead silently makes merge sort unstable.',
        ] },
        { t: 'p', text: 'The merge is useful far beyond sorting: merging two sorted logs, the intersection or union of two sorted lists, the "squares of a sorted array" problem (practice problem 1), merging $k$ sorted streams (with a heap, [Heaps](#heaps)), and the skyline merge of chapter 31.' },
      ],
    },
    {
      id: 'top-down', title: 'Merge sort, top-down', label: 'essential',
      blocks: [
        { t: 'p', text: 'To sort `a`: if it has at most one item, it is sorted. Otherwise sort `a[:mid]` and `a[mid:]` recursively, with `mid = len(a) // 2`, and merge the results (listing 2). **Correctness** is strong induction on $n$: lists of length 0 and 1 are sorted; for $n ≥ 2$ both halves are strictly shorter (since $1 ≤ mid < n$), so by induction the recursive calls return sorted permutations of the halves, and the merge of two sorted lists is a sorted permutation of their union, which is the whole input.' },
        { t: 'figure', diagram: MS8, caption: 'Merge sort on `[5, 2, 4, 7, 1, 3, 2, 6]`. Leaves are single items; each node is the merge of its children, written as its sorted digits (the root is `1 2 2 3 4 5 6 7`). Three levels of merging, each touching all 8 items.' },
        { t: 'p', text: '**Running time.** Dividing is $O(1)$ with indices and merging is $Θ(n)$, so $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$ ([Analyzing Recursion](#analyzing-recursion)): $⌈log₂ n⌉$ levels, each merging all $n$ items. This holds for **every** input, sorted or not: merge sort is not adaptive, which is both its guarantee and its weakness.' },
        { t: 'callout', tone: 'proof', title: 'Exactly how many comparisons? [Advanced]', blocks: [
          { t: 'p', text: 'Let $W(n)$ be the worst-case number of comparisons. A merge of sizes $⌈n/2⌉$ and $⌊n/2⌋$ makes at most $n − 1$, so $W(n) = W(⌈n/2⌉) + W(⌊n/2⌋) + n − 1$ with $W(1) = 0$. Its solution is $W(n) = n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1$, less than $n log₂ n$. (Proof by strong induction; checked against every permutation for $n ≤ 8$, where the formula gives 0, 1, 3, 5, 8, 11, 14, 17.) The best case is a merge where one half is entirely smaller: for $n = 2ᵏ$, $(n/2) log₂ n$ comparisons, exactly half the worst.' },
        ] },
        { t: 'table', head: ['$n = 1000$', 'comparisons'], rows: [
          ['lower bound $⌈log₂ 1000!⌉$ (chapter 29)', '8,530'],
          ['merge sort, random permutation (measured)', '8,732'],
          ['merge sort, worst case $W(1000)$', '8,977'],
          ['merge sort, sorted input (measured)', '4,932'],
          ['merge sort, reversed input (measured)', '5,044'],
          ['insertion sort, random (chapter 30)', '251,387'],
        ], caption: 'Merge sort is within 5% of the theoretical minimum even in its worst case. It still makes about $(n/2) log₂ n$ comparisons on sorted input, where insertion sort and Timsort make $n − 1$.' },
      ],
    },
    {
      id: 'memory', title: 'Memory: one buffer instead of slices', label: 'essential',
      blocks: [
        { t: 'p', text: 'Listing 2 slices (`a[:mid]`) and builds a new list in every merge. That is clear but allocates $Θ(n log n)$ memory in total over the run (freed as it goes, so the **peak** is $Θ(n)$). A real implementation allocates **one** auxiliary buffer of size $n$ once and works on index ranges (listing 3): each merge copies `a[lo:hi]` into the buffer and merges back into `a`.' },
        { t: 'list', items: [
          '**Extra space:** $Θ(n)$ for the buffer plus $O(log n)$ for the recursion stack (depth $⌈log₂ n⌉$, 20 for a million items). Merge sort on arrays is **not in place**. In-place stable merging exists but is complicated and slow in practice [Advanced].',
          '**Measured** (CPython, random floats): $10⁵$ items, slicing 1.00 s, one buffer 0.64 s; $10⁶$ items, 12.3 s against 8.7 s. Python\'s built-in `list.sort` (Timsort in C) takes 0.043 s and 0.63 s: interpreted Python loops cost about 15 times more than the same algorithm in C.',
          '**Copy only one half** (listing 6): copy `a[lo:mid]` to the buffer and merge it with `a[mid:hi]` in place. The write position $k$ never overtakes the read position $j$ of the right half (because $k = lo + (i − lo) + (j − mid) < j$ while $i < mid$), so no unread right item is overwritten. This halves the copying, and the buffer needs only $n/2$ slots, which is what Timsort does.',
        ] },
      ],
    },
    {
      id: 'bottom-up', title: 'Bottom-up merge sort: no recursion', label: 'essential',
      blocks: [
        { t: 'p', text: 'Instead of splitting from the top, start from the bottom: treat the list as $n$ sorted runs of length 1, merge neighbouring runs into runs of length 2, then 4, 8, … until one run remains (listing 4). The last run of a round may be shorter; merging handles unequal lengths. **Invariant:** before the round with width $w$, every block `a[lo:lo + w]` with `lo` a multiple of $w$ is sorted. Merging pairs of blocks makes every block of width $2w$ sorted; after $⌈log₂ n⌉$ rounds the width is at least $n$, so the whole list is sorted.' },
        { t: 'list', items: [
          '**Same cost:** $⌈log₂ n⌉$ rounds of $Θ(n)$ merging, $Θ(n log n)$. When $n$ is not a power of two the splits differ from top-down (blocks are powers of two from the left), so the comparison counts differ slightly.',
          '**No recursion**, so no stack and no recursion limit. It alternates between two arrays ("ping-pong") so that each round reads one and writes the other, avoiding a copy per merge. Measured: 0.59 s for $10⁵$ random items, the fastest of the Python versions.',
          '**Natural merge sort:** instead of starting from runs of length 1, start from the **runs already present** in the input (maximal ascending stretches). Sorted input is one run: $n − 1$ comparisons and done. That is the first idea of Timsort ([Sorting Fundamentals](#sorting-fundamentals)).',
        ] },
      ],
    },
    {
      id: 'linked', title: 'Merge sort on linked lists', label: 'essential',
      blocks: [
        { t: 'p', text: 'Merge sort is **the** sorting algorithm for linked lists. Merging two sorted lists needs no buffer: relink the nodes, taking the smaller head each time ([Linked Lists](#linked-lists) did this as "merge two sorted lists"). Splitting needs the middle, which the fast/slow pointer walk finds in one pass. The result (listing 5, practice problem 2) is $Θ(n log n)$ time with $O(log n)$ stack space and **no** extra nodes; a bottom-up version even makes the extra space $O(1)$.' },
        { t: 'p', text: 'The alternatives fit lists badly. Quick sort and heap sort rely on jumping to arbitrary positions, which costs $O(n)$ per jump in a list; insertion sort is $Θ(n²)$. Copying the values into an array, sorting and writing them back works in $O(n)$ extra memory, but it is not allowed when nodes carry other data that must move with them.' },
      ],
    },
    {
      id: 'practical', title: 'Practical optimizations, and the road to Timsort', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**Insertion sort for small ranges.** Below a cutoff (16 to 64 items) recursion overhead dominates, and insertion sort is faster ([Bubble, Selection and Insertion Sort](#elementary-sorts) measured the crossover near 50 in pure Python). It also stays stable.',
          '**Skip the merge if the halves are already in order:** if `a[mid − 1] <= a[mid]`, the range is sorted. One comparison per call makes sorted input linear. **Measured** on $10⁶$ sorted items: 6.3 s without the test, 0.38 s with it.',
          '**Copy only the left half** into the buffer (previous section).',
          '**Merge existing runs** instead of fixed halves (natural merge sort), choose the merge order carefully so merges stay balanced, and **gallop** (exponential search, chapter 28) when one run keeps winning, so that merging `[1 … 1000]` with `[2000 … 3000]` takes about $log$ comparisons instead of 1,000. Together these are **Timsort** (Python, Java objects, Android, V8) and its successor Powersort (Python 3.11+).',
        ] },
        { t: 'p', text: '**Theory against practice.** In Python the cutoff barely changes random-input time (0.63 s against 0.64 s for $10⁵$ items), because insertion sort\'s inner loop is interpreted too; the "skip if ordered" test, by contrast, changes the complexity on sorted input from $Θ(n log n)$ to $Θ(n)$. Measure before believing an optimization.' },
        { t: 'table', head: ['', 'merge sort', 'quick sort', 'heap sort'], rows: [
          ['worst case', '$Θ(n log n)$', '$Θ(n²)$ (expected $Θ(n log n)$)', '$Θ(n log n)$'],
          ['stable', 'yes', 'no', 'no'],
          ['extra space (arrays)', '$Θ(n)$', '$O(log n)$ stack', '$O(1)$'],
          ['linked lists', 'natural, $O(log n)$ or $O(1)$ extra', 'awkward', 'no'],
          ['external / parallel', 'yes: sequential access, independent halves', 'partly', 'no'],
          ['typical speed on arrays', 'good', 'usually fastest (cache-friendly, in place)', 'slower (scattered accesses)'],
        ], caption: 'Merge sort wins when you need a guarantee, stability, a linked list or sequential access; quick sort wins on raw speed for arrays in memory ([Quick Sort and Quickselect](#quick-sort), [Heap Sort](#heap-sort)).' },
      ],
    },
    {
      id: 'counting', title: 'Counting pairs across the split', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many counting problems ask for the number of pairs $i < j$ satisfying some condition on $a[i]$ and $a[j]$. Checking all pairs is $Θ(n²)$. Merge sort divides the pairs into three groups: both in the left half, both in the right half (counted recursively), and **cross pairs** with $i$ in the left and $j$ in the right. For cross pairs only the **values** matter, not their positions inside each half, because every left index is smaller than every right index. So both halves may be sorted first, and in sorted halves the cross pairs can be counted with two pointers in linear time.' },
        { t: 'p', text: '**Inversions** ($a[i] > a[j]$): during the merge, when the right item `right[j]` is output before `left[i]`, it is smaller than `left[i]` and every later left item: that is `len(left) − i` cross inversions at once (listing 7; chapter 11 used it as a practice problem). The same skeleton counts **reverse pairs** ($a[i] > 2a[j]$, practice problem 4), pairs of prefix sums in a range (**count of range sum**, the mastery challenge), and "smaller numbers after self" (sort indices instead of values).' },
        { t: 'callout', tone: 'warning', title: 'Count before you merge when the condition is not the sort order', blocks: [
          { t: 'p', text: 'For inversions the condition "$left[i] > right[j]$" is exactly the merge\'s comparison, so counting can happen inside the merge. For $a[i] > 2a[j]$ it is not: an item may be output before the pair is decided. Count in a **separate** two-pointer pass over the two sorted halves, then merge. Both passes are linear, so the total stays $Θ(n log n)$.' },
        ] },
      ],
    },
    {
      id: 'external', title: 'External sorting and k-way merging', label: 'advanced',
      blocks: [
        { t: 'p', text: 'To sort 100 GB on a machine with 1 GB of memory, merge sort\'s sequential access pattern is exactly right. **Phase 1:** read 1 GB at a time, sort it in memory, write it out as a sorted **run**: 100 runs. **Phase 2:** merge all 100 runs at once with a min-heap holding the current front item of each run ($k$-way merge, $O(log k)$ per item, [Heaps](#heaps)), reading each run through a small buffer. Each phase reads and writes the data once: two passes, about 400 GB of I/O, and $≈ log₂ 100 ≈ 6.6$ comparisons per item in the merge.' },
        { t: 'list', items: [
          'Merging pairs of runs instead would take $⌈log₂ 100⌉ = 7$ merge passes, 3.5 times the I/O. Disk and network time dominate, so external sorts merge as many runs at once as memory buffers allow.',
          'In Python, `heapq.merge(*runs)` is a lazy $k$-way merge of sorted iterables: it holds one item per run and yields the output in order, so it works on files.',
          'Databases (sort-merge join, index builds), `sort` on the command line (GNU sort spills runs to temporary files), and MapReduce\'s shuffle phase all work this way. Parallel merge sort sorts the halves on different cores or machines, since they are independent.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'sorting', state: { mode: 'merge' }, caption: 'Merge sort step by step. In each merge, predict which side supplies the next item before pressing *Next step*.' },
    { diagram: MS8, caption: 'The recursion tree of merge sort on 8 items: $log₂ 8 = 3$ levels of merges, each level touching every item once, $Θ(n log n)$ in total.' },
    { diagram: A([1, 4, 7, '|', 2, 3, 8, 9], [0, 4], { i: 0, j: 4 }), caption: 'Merging `[1, 4, 7]` with `[2, 3, 8, 9]`: compare the fronts, output the smaller, advance its index. Worked example 1 traces it.' },
    { diagram: A([2, 3, 5, '|', 1, 4], [0, 1, 2, 3]), caption: 'Counting inversions while merging: when 1 (right) is output first, it is smaller than all three remaining left items, so 3 cross inversions are counted at once.' },
  ],

  // F — code
  code: [
    {
      id: 'merge', title: 'Merging two sorted lists',
      code: `def merge(left, right):
    """One sorted list from two sorted lists. Stable: ties come from left."""
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:        # <= keeps equal items in input order
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    out.extend(left[i:])               # at most one of these is non-empty
    out.extend(right[j:])
    return out

print(merge([1, 4, 7], [2, 3, 8, 9]))    # [1, 2, 3, 4, 7, 8, 9]
print(merge([], [5]), merge([2, 2], [2]))  # [5] [2, 2, 2]`,
      walkthrough: [
        { lines: [3, 3], text: '`i` and `j` mark the first item of each list not yet output.' },
        { lines: [4, 10], text: 'While both lists have items, the smaller front item is a smallest remaining item overall (both lists are sorted), so it goes next. Each iteration makes one comparison and outputs one item.' },
        { lines: [5, 5], text: '`<=`, not `<`: on a tie the left item goes first. Since the left list holds earlier input items, this is what makes merge sort stable.' },
        { lines: [11, 12], text: 'One list is exhausted; the rest of the other is sorted and no smaller than anything output, so it is appended without comparisons.' },
      ],
      tests: [
        { input: 'merge([], [])', expected: '[]' },
        { input: 'merge([1, 2, 3], [4, 5])', expected: '[1, 2, 3, 4, 5]' },
        { input: 'merge([5, 6], [1, 2])', expected: '[1, 2, 5, 6]' },
      ],
    },
    {
      id: 'top-down', title: 'Merge sort, top-down (the clear version)',
      code: `def merge(left, right):
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

def merge_sort(a):
    """A new sorted list. Stable; Theta(n log n) on every input."""
    if len(a) <= 1:
        return a[:]                    # base case: already sorted (copy)
    mid = len(a) // 2
    return merge(merge_sort(a[:mid]), merge_sort(a[mid:]))

print(merge_sort([5, 2, 4, 7, 1, 3, 2, 6]))   # [1, 2, 2, 3, 4, 5, 6, 7]
print(merge_sort([]), merge_sort([1]))        # [] [1]`,
      walkthrough: [
        { lines: [1, 8], text: 'The merge of listing 1, compressed.' },
        { lines: [12, 13], text: 'Lists of 0 or 1 items are sorted. Returning a copy keeps the function\'s contract ("a new list") for every input.' },
        { lines: [14, 15], text: 'Divide at the middle ($1 ≤ mid < n$ for $n ≥ 2$, so both halves are strictly smaller), conquer both halves, combine with the merge. Correct by strong induction on $n$.' },
        { lines: [15, 15], text: 'The slices copy $n$ items per level, which the $Θ(n)$ merge already pays for, so the total stays $Θ(n log n)$; but each call allocates new lists, which listing 3 avoids.' },
      ],
      tests: [
        { input: 'merge_sort([])', expected: '[]' },
        { input: 'merge_sort([3, 1, 2])', expected: '[1, 2, 3]' },
        { input: 'merge_sort([2, 1, 2, 1, 2])', expected: '[1, 1, 2, 2, 2]' },
      ],
    },
    {
      id: 'buffer', title: 'Merge sort with one auxiliary buffer',
      code: `def merge_sort(a):
    """Sort list a in place (using one buffer of size n). Stable."""
    aux = [None] * len(a)              # allocated once

    def sort(lo, hi):                  # sorts a[lo:hi]
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        sort(lo, mid)
        sort(mid, hi)
        aux[lo:hi] = a[lo:hi]          # copy both sorted halves
        i, j = lo, mid
        for k in range(lo, hi):        # merge aux[lo:mid], aux[mid:hi] into a
            if i < mid and (j >= hi or aux[i] <= aux[j]):
                a[k] = aux[i]
                i += 1
            else:
                a[k] = aux[j]
                j += 1

    sort(0, len(a))
    return a

data = [5, 2, 4, 7, 1, 3, 2, 6]
merge_sort(data)
print(data)                            # [1, 2, 2, 3, 4, 5, 6, 7]`,
      walkthrough: [
        { lines: [3, 3], text: 'The only allocation: $n$ slots. Total extra memory is $Θ(n)$ plus the $O(log n)$ stack.' },
        { lines: [5, 10], text: 'Half-open ranges, the same convention as chapter 31. A range of size 0 or 1 is sorted.' },
        { lines: [11, 11], text: 'Copy the two sorted halves out, so the merge can overwrite `a[lo:hi]` freely.' },
        { lines: [13, 19], text: 'Fill each output position `k` with the smaller front item. The condition reads: take from the left if the left still has items **and** (the right is exhausted **or** the left front is $≤$ the right front). The `<=` keeps it stable. One `for` loop replaces the "copy the leftovers" step of listing 1.' },
      ],
      tests: [
        { input: 'merge_sort([9, 8, 7, 6, 5, 4, 3, 2, 1])', expected: '[1, 2, 3, 4, 5, 6, 7, 8, 9]' },
        { input: 'merge_sort([1])', expected: '[1]' },
        { input: 'merge_sort([])', expected: '[]' },
        { input: 'merge_sort([3, 3, 1, 1])', expected: '[1, 1, 3, 3]' },
      ],
    },
    {
      id: 'bottom-up', title: 'Bottom-up merge sort (iterative, ping-pong buffers)',
      code: `def merge_sort_bottom_up(a):
    """Sort list a in place without recursion. Stable."""
    n = len(a)
    src, dst = a[:], [None] * n
    width = 1                          # src consists of sorted blocks of this width
    while width < n:
        for lo in range(0, n, 2 * width):
            mid, hi = min(lo + width, n), min(lo + 2 * width, n)
            i, j = lo, mid
            for k in range(lo, hi):    # merge src[lo:mid] and src[mid:hi] into dst
                if i < mid and (j >= hi or src[i] <= src[j]):
                    dst[k] = src[i]
                    i += 1
                else:
                    dst[k] = src[j]
                    j += 1
        src, dst = dst, src            # the merged round becomes the source
        width *= 2
    a[:] = src
    return a

print(merge_sort_bottom_up([5, 2, 4, 7, 1, 3, 2]))   # [1, 2, 2, 3, 4, 5, 7]`,
      walkthrough: [
        { lines: [4, 5], text: 'Two arrays: every round reads `src` and writes `dst`. Initially every block of width 1 is sorted.' },
        { lines: [7, 8], text: 'Merge each pair of neighbouring blocks. `min(…, n)` clips the last pair: the right block may be short or empty (`mid == hi`), in which case the loop just copies the left block.' },
        { lines: [17, 18], text: 'Swap the roles instead of copying back: "ping-pong". After the round, blocks of width `2 * width` are sorted.' },
        { lines: [19, 19], text: 'After $⌈log₂ n⌉$ rounds, `src` is one sorted block; copy it into the caller\'s list.' },
      ],
      tests: [
        { input: 'merge_sort_bottom_up([])', expected: '[]' },
        { input: 'merge_sort_bottom_up([2, 1])', expected: '[1, 2]' },
        { input: 'merge_sort_bottom_up([4, 1, 3, 9, 7])', expected: '[1, 3, 4, 7, 9]' },
      ],
    },
    {
      id: 'linked', title: 'Merge sort on a singly linked list',
      code: LIST + `
def sort_list(head):
    """Sort by relinking nodes. O(n log n) time, O(log n) stack."""
    if head is None or head.next is None:
        return head
    slow, fast = head, head.next       # find the end of the first half
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    second, slow.next = slow.next, None    # cut the list in two
    left, right = sort_list(head), sort_list(second)
    dummy = tail = ListNode()
    while left and right:              # merge by relinking
        if left.val <= right.val:
            tail.next, left = left, left.next
        else:
            tail.next, right = right, right.next
        tail = tail.next
    tail.next = left or right          # attach the leftover run
    return dummy.next

print(to_list(sort_list(build([4, 2, 1, 3]))))   # [1, 2, 3, 4]`,
      walkthrough: [
        { lines: [1, 17], text: 'The `ListNode` class and the test helpers `build` (Python list → linked list) and `to_list` (back).' },
        { lines: [22, 24], text: 'Fast/slow pointers: `fast` moves two steps per `slow` step, so when `fast` reaches the end, `slow` is at the end of the first half. Starting `fast` at `head.next` makes a two-node list split 1 + 1 (starting both at `head` would split it 2 + 0 and recurse forever).' },
        { lines: [25, 26], text: 'Cut after `slow` and sort both halves. Python evaluates the right side of a multiple assignment first, so `second` gets the old `slow.next` before it is set to `None`.' },
        { lines: [27, 35], text: 'Merge by relinking: no new nodes except the dummy head. `<=` keeps it stable. When one list ends, the other is attached in one step.' },
      ],
      tests: [
        { input: 'to_list(sort_list(build([])))', expected: '[]' },
        { input: 'to_list(sort_list(build([3, 1, 3, 1])))', expected: '[1, 1, 3, 3]' },
        { input: 'to_list(sort_list(build([5, 4, 3, 2, 1])))', expected: '[1, 2, 3, 4, 5]' },
      ],
    },
    {
      id: 'fast', title: 'Optimized: insertion cutoff, skip ordered halves, copy one half',
      code: `def merge_sort_fast(a, cutoff=24):
    aux = [None] * (len(a) // 2 + 1)   # only the left half is ever copied

    def insertion(lo, hi):
        for i in range(lo + 1, hi):
            x, j = a[i], i - 1
            while j >= lo and a[j] > x:
                a[j + 1] = a[j]
                j -= 1
            a[j + 1] = x

    def sort(lo, hi):
        if hi - lo <= cutoff:
            insertion(lo, hi)
            return
        mid = (lo + hi) // 2
        sort(lo, mid)
        sort(mid, hi)
        if a[mid - 1] <= a[mid]:       # already in order: nothing to merge
            return
        size = mid - lo
        aux[:size] = a[lo:mid]         # copy the left half only
        i, j, k = 0, mid, lo
        while i < size and j < hi:
            if aux[i] <= a[j]:
                a[k] = aux[i]; i += 1
            else:
                a[k] = a[j]; j += 1
            k += 1
        a[k:k + size - i] = aux[i:size]    # leftover left items; right ones are in place

    sort(0, len(a))
    return a

import random
random.seed(8)
data = [random.randint(0, 50) for _ in range(1000)]
print(merge_sort_fast(data[:]) == sorted(data))     # True`,
      walkthrough: [
        { lines: [2, 2], text: 'The buffer only ever holds a left half, so about $n/2$ slots suffice, half of listing 3.' },
        { lines: [12, 15], text: 'Small ranges go to insertion sort (stable, fast for tiny $n$).' },
        { lines: [19, 20], text: 'If the last item of the left half is $≤$ the first of the right, the range is already sorted. On sorted input every call stops here after one comparison: $Θ(n)$ in total.' },
        { lines: [21, 29], text: 'Merge the copied left half with the right half, which stays in `a`. The write index `k` equals `lo + i + (j - mid)`, which is less than `j` while `i < size`, so an unread right item is never overwritten.' },
        { lines: [30, 30], text: 'If the left half runs out first, the remaining right items are already in their final places. If the right runs out first, copy the remaining left items.' },
      ],
      tests: [
        { input: 'merge_sort_fast(list(range(100, 0, -1))) == list(range(1, 101))', expected: 'True' },
        { input: 'merge_sort_fast([])', expected: '[]' },
        { input: 'merge_sort_fast([2, 1], cutoff=1)', expected: '[1, 2]' },
        { input: 'merge_sort_fast([5, 1, 4, 2, 3, 0], cutoff=1)', expected: '[0, 1, 2, 3, 4, 5]' },
      ],
    },
    {
      id: 'sort-count', title: 'Counting cross pairs: inversions in O(n log n)',
      code: `def sort_count(a):
    """(sorted copy of a, number of inversions i < j with a[i] > a[j])."""
    if len(a) <= 1:
        return a[:], 0
    mid = len(a) // 2
    left, inv_left = sort_count(a[:mid])
    right, inv_right = sort_count(a[mid:])
    merged, i, j, cross = [], 0, 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i]); i += 1
        else:                          # right[j] < left[i], left[i+1], ...
            cross += len(left) - i
            merged.append(right[j]); j += 1
    merged += left[i:] + right[j:]
    return merged, inv_left + inv_right + cross

print(sort_count([2, 3, 5, 1, 4]))     # ([1, 2, 3, 4, 5], 4)`,
      walkthrough: [
        { lines: [6, 7], text: 'Inversions inside each half, counted recursively. The halves come back sorted.' },
        { lines: [12, 14], text: 'When `right[j]` is output first, it is smaller than `left[i]` and therefore smaller than every remaining left item: `len(left) - i` cross inversions. Equal items are not inversions, which `<=` on line 10 respects.' },
        { lines: [16, 16], text: 'Every pair $i < j$ is in the left half, the right half, or crosses: the three counts add up. $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$.' },
      ],
      tests: [
        { input: 'sort_count([])', expected: '([], 0)' },
        { input: 'sort_count([5, 4, 3, 2, 1])[1]', expected: '10' },
        { input: 'sort_count([1, 1, 1])[1]', expected: '0' },
      ],
    },
    {
      id: 'count-comparisons', title: 'Checking the comparison count against the formula',
      code: `import math
import random
from itertools import permutations

def comparisons(a):
    """Comparisons made by top-down merge sort (listing 2) on a."""
    count = 0
    def sort(a):
        nonlocal count
        if len(a) <= 1:
            return a
        mid = len(a) // 2
        left, right = sort(a[:mid]), sort(a[mid:])
        out, i, j = [], 0, 0
        while i < len(left) and j < len(right):
            count += 1
            if left[i] <= right[j]:
                out.append(left[i]); i += 1
            else:
                out.append(right[j]); j += 1
        return out + left[i:] + right[j:]
    sort(a)
    return count

def worst(n):                          # n * ceil(log2 n) - 2^ceil(log2 n) + 1
    if n <= 1:
        return 0
    L = math.ceil(math.log2(n))
    return n * L - 2 ** L + 1

print(all(max(comparisons(list(p)) for p in permutations(range(n))) == worst(n)
          for n in range(1, 8)))                        # True
random.seed(5)
n = 1000
print(comparisons(random.sample(range(n), n)), worst(n),
      math.ceil(math.lgamma(n + 1) / math.log(2)))      # 8732 8977 8530`,
      walkthrough: [
        { lines: [5, 23], text: 'Listing 2 with a counter on the comparison.' },
        { lines: [25, 29], text: 'The closed form of $W(n) = W(⌈n/2⌉) + W(⌊n/2⌋) + n − 1$.' },
        { lines: [31, 32], text: 'Exhaustive check: for every $n ≤ 7$, the worst permutation needs exactly $W(n)$ comparisons.' },
        { lines: [33, 36], text: 'On 1,000 random items: 8,732 comparisons, between the lower bound $⌈log₂ 1000!⌉ = 8,530$ (computed with `lgamma`, since $log n! = lgamma(n + 1)$) and the worst case 8,977.' },
      ],
      tests: [
        { input: 'comparisons([1, 2, 3, 4])', expected: '4' },
        { input: 'comparisons([4, 3, 2, 1])', expected: '4' },
        { input: 'comparisons([1, 3, 2, 4])', expected: '5' },
        { input: 'worst(8)', expected: '17' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'merge of sizes $m$ and $k$', best: '$min(m, k)$ comparisons', worst: '$m + k − 1$ comparisons', space: '$Θ(m + k)$ output', why: 'Each comparison outputs one item; the leftovers of the other list need none.' },
      { operation: 'merge sort, arrays', best: '$Θ(n log n)$', average: '$Θ(n log n)$', worst: '$Θ(n log n)$', space: '$Θ(n)$ buffer + $O(log n)$ stack', why: '$T(n) = 2T(n/2) + Θ(n)$ on every input: $⌈log₂ n⌉$ levels, each merging $n$ items.' },
      { operation: 'comparisons, exactly', best: '$(n/2) log₂ n$ for $n = 2ᵏ$', worst: '$n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1$', why: 'Solution of $W(n) = W(⌈n/2⌉) + W(⌊n/2⌋) + n − 1$; best when one half is always entirely smaller. Measured 8,732 random, 4,932 sorted for $n = 1000$.' },
      { operation: 'with "skip if `a[mid−1] <= a[mid]`"', best: '$Θ(n)$ (sorted input)', worst: '$Θ(n log n)$', space: '$Θ(n)$', why: 'One comparison per call when every range is already in order. Measured 0.38 s vs 6.3 s on $10⁶$ sorted items.' },
      { operation: 'bottom-up merge sort', worst: '$Θ(n log n)$', space: '$Θ(n)$, no stack', why: '$⌈log₂ n⌉$ rounds of merging all $n$ items.' },
      { operation: 'linked list merge sort', worst: '$Θ(n log n)$', space: '$O(log n)$ top-down, $O(1)$ bottom-up', why: 'Merging relinks nodes; the split walks half the list per call, $Θ(n)$ per level.' },
      { operation: 'counting cross pairs (inversions, reverse pairs, range sums)', worst: '$Θ(n log n)$', space: '$Θ(n)$', why: 'A linear two-pointer pass over the two sorted halves per call.' },
      { operation: '$k$-way merge of $N$ items', worst: '$O(N log k)$', space: '$O(k)$ heap', why: 'Each item enters and leaves a heap of $k$ fronts once.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Merge sort is within 5% of the comparison lower bound, yet pure-Python merge sort is 15 times slower than `list.sort` (0.64 s against 0.043 s for $10⁵$ items): the gap is interpretation overhead, not the algorithm. And because merge sort is not adaptive, Timsort beats it by orders of magnitude on nearly sorted data, where it needs only $n − 1$ comparisons.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Merging step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Merge `[1, 4, 7]` and `[2, 3, 8, 9]`. Count the comparisons.' }],
      steps: [
        { text: '**1 vs 2:** output 1 (left). **4 vs 2:** output 2 (right). **4 vs 3:** output 3 (right).', state: A([1, 4, 7, '|', 2, 3, 8, 9], [1, 6], { i: 1, j: 6 }) },
        { text: '**4 vs 8:** output 4. **7 vs 8:** output 7. The left list is empty after 5 comparisons.' },
        { text: '**Leftovers:** append `[8, 9]` without comparing. Output `[1, 2, 3, 4, 7, 8, 9]`.', state: A([1, 2, 3, 4, 7, 8, 9]) },
        { text: '**Count:** 5 comparisons, between $min(3, 4) = 3$ and $3 + 4 − 1 = 6$. Every comparison output one item; the last two items came free.' },
      ],
      takeaway: 'A merge outputs one item per comparison until one list is empty; the cost is linear in the total length.',
    },
    {
      title: 'Top-down merge sort on eight items', level: 'easy',
      problem: [{ t: 'p', text: 'Trace merge sort on `[5, 2, 4, 7, 1, 3, 2, 6]` level by level, and count comparisons per level.' }],
      steps: [
        { text: '**Split** down to single items: `5 | 2 | 4 | 7 | 1 | 3 | 2 | 6`.' },
        { text: '**Level 3 (pairs):** `[2, 5]`, `[4, 7]`, `[1, 3]`, `[2, 6]`: 4 merges, 1 comparison each, 4 in total.', state: A(['2 5', '4 7', '1 3', '2 6']) },
        { text: '**Level 2:** `[2, 5] + [4, 7]` → `[2, 4, 5, 7]` (2 vs 4, 5 vs 4, 5 vs 7: 3 comparisons); `[1, 3] + [2, 6]` → `[1, 2, 3, 6]` (3 comparisons). 6 in total.', state: A(['2 4 5 7', '1 2 3 6']) },
        { text: '**Level 1:** `[2, 4, 5, 7] + [1, 2, 3, 6]`: 2 vs 1 → 1; 2 vs 2 → **left 2** (tie, stable); 4 vs 2 → 2; 4 vs 3 → 3; 4 vs 6 → 4; 5 vs 6 → 5; 7 vs 6 → 6; then 7. 7 comparisons.', state: MS8 },
        { text: '**Total:** $4 + 6 + 7 = 17$ comparisons, exactly the worst case $W(8) = 8 · 3 − 8 + 1 = 17$. Three levels, each touching all 8 items: $n log₂ n = 24$ item moves.' },
      ],
      takeaway: 'Merge sort does $⌈log₂ n⌉$ levels of merging, each linear: $Θ(n log n)$ regardless of the input order.',
    },
    {
      title: 'Counting inversions while merging', level: 'medium',
      problem: [{ t: 'p', text: 'Count the inversions of `[3, 1, 2, 5, 4]` with `sort_count` (listing 7), showing the cross count at each merge.' }],
      steps: [
        { text: '**Split:** `[3, 1]` and `[2, 5, 4]`; then `[3] | [1]` and `[2] | [5, 4]`, and `[5] | [4]`.' },
        { text: '**`[3] + [1]`:** 1 is output before 3: cross $1 − 0 = 1$. Result `[1, 3]`, 1 inversion (3, 1).' },
        { text: '**`[5] + [4]`:** 4 first: cross 1. **`[2] + [4, 5]`:** 2 first, then 4, 5: cross 0. Right half `[2, 4, 5]`, 1 inversion (5, 4).' },
        { text: '**Top merge `[1, 3] + [2, 4, 5]`:** 1 (left); 2 (right) beats 3: cross += $2 − 1 = 1$ (the pair (3, 2)); 3 (left); 4, 5 copied. Cross 1.', state: A([1, 3, '|', 2, 4, 5], [1, 3]) },
        { text: '**Total:** $1 + 1 + 1 = 3$: (3, 1), (3, 2), (5, 4). A direct check of all 10 pairs agrees. $Θ(n log n)$ instead of $Θ(n²)$.' },
      ],
      takeaway: 'Every pair is inside the left half, inside the right half, or crosses. Sorted halves let you count crossing pairs in bulk.',
    },
    {
      title: 'Planning an external sort', level: 'hard',
      problem: [{ t: 'p', text: 'Sort 200 GB of records on a machine with 2 GB of usable memory. How many sorted runs do you create, how many merge passes are needed with a 100-way merge, and how does that compare with merging two runs at a time?' }],
      steps: [
        { text: '**Phase 1 (run creation):** read 2 GB, sort in memory, write a run. $200 / 2 = 100$ runs of 2 GB. Cost: read and write 200 GB once.' },
        { text: '**Phase 2 with a 100-way merge:** keep a heap of the 100 run fronts and a 20 MB read buffer per run (2 GB / 100). One pass: read and write 200 GB again. Total I/O: $2 × 400 = 800$ GB moved (two reads and two writes of everything). Comparisons in the merge: about $log₂ 100 ≈ 6.6$ per record.' },
        { text: '**Two-way merging instead:** $⌈log₂ 100⌉ = 7$ passes of 400 GB I/O each (2,800 GB), plus phase 1: 3,200 GB, four times as much. At 500 MB/s that is about 1.8 hours against 27 minutes.' },
        { text: '**Why not more ways?** With $k$ runs the per-run buffer is $2 GB / k$. Very small buffers turn sequential reads into many small random reads, which disks handle poorly. 100 buffers of 20 MB are still large sequential reads, so one pass is ideal here.' },
      ],
      takeaway: 'For data larger than memory, cost is passes over the data: create memory-sized sorted runs, then merge as many as the buffers allow, ideally in one pass.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Using `<` in the merge', blocks: [
      { t: 'p', text: '`if left[i] < right[j]` takes the right item on ties: the output is still sorted, but equal items from the right half jump ahead of those from the left, and the sort is no longer stable. Multi-key sorts that rely on stability then break silently. Use `<=`.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the leftovers', blocks: [
      { t: 'p', text: 'Stopping when either list is empty without appending the rest of the other loses items: `merge([1, 5], [2])` would return `[1, 2]`. Append both remainders (at most one is non-empty), or use a single loop over the output positions as in listing 3.' },
    ] },
    { kind: 'mistake', title: 'A split that does not shrink', blocks: [
      { t: 'p', text: 'With half-open ranges, `mid = (lo + hi) // 2` and the base case `hi - lo <= 1`, both halves are non-empty. Using inclusive ranges with `sort(lo, mid)` and `sort(mid, hi)` (instead of `mid + 1`) recurses forever on a range of size 2. In linked lists, starting both fast and slow pointers at `head` splits two nodes as 2 + 0: the same infinite recursion.' },
    ] },
    { kind: 'misconception', title: '"Merge sort is in place"', blocks: [
      { t: 'p', text: 'On arrays it needs $Θ(n)$ extra memory for merging (listing 6 reduces it to $n/2$). It sorts in place only on linked lists, where merging relinks nodes. If memory is tight and stability is not needed, heap sort is in place with $O(1)$ extra.' },
    ] },
    { kind: 'misconception', title: '"Merge sort is fast on sorted input"', blocks: [
      { t: 'p', text: 'Plain merge sort is not adaptive: on sorted input it still makes about $(n/2) log₂ n$ comparisons and copies everything at every level (measured 6.3 s for $10⁶$ sorted items). Only the "skip if `a[mid − 1] <= a[mid]`" test or run detection (natural merge sort, Timsort) makes it linear.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, one item, all equal, odd lengths', blocks: [
      { t: 'p', text: 'Test `[]`, `[x]`, two items in both orders, all-equal lists (stability and no lost duplicates), and odd lengths where the halves differ by one. In counting problems, test equal values: whether they count as pairs depends on `<` versus `<=` in the condition.' },
    ] },
    { kind: 'interview-pitfall', title: 'Counting inside the merge when the condition differs', blocks: [
      { t: 'p', text: 'For reverse pairs ($a[i] > 2a[j]$) or range sums, counting while merging gives wrong answers, because the merge order is decided by $a[i]$ versus $a[j]$, not by your condition. Count with a separate two-pointer pass over the sorted halves, then merge. Also watch Python\'s `sorted(...)` inside the recursion: it is correct but makes each level $O(n log n)$, so the total becomes $O(n log² n)$; say so if you use it.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'divide-and-conquer', note: 'Merge sort is the model divide-and-conquer algorithm: trivial divide, linear combine, $T(n) = 2T(n/2) + Θ(n)$ ([Divide and Conquer](#divide-and-conquer)).' },
    { pattern: 'two-pointers', note: 'The merge is a two-pointer walk over two sorted sequences; so are intersection, union, squares of a sorted array, and counting cross pairs ([Two Pointers](#two-pointers)).' },
    { pattern: 'k-way-merge', note: 'Merging $k$ sorted lists: pairwise rounds give $O(N log k)$ (practice problem 3), a heap of the $k$ fronts also $O(N log k)$ with $O(k)$ memory ([Heap Patterns](#heap-patterns)).' },
    { pattern: 'linked-list', note: '"Sort a linked list in $O(n log n)$" means merge sort: fast/slow split plus a relinking merge.' },
    { pattern: 'sorting', note: 'When the problem needs a stable sort, a guaranteed $O(n log n)$, or counting pairs by order, think merge sort; otherwise use the library sort.' },
  ],

  // K — problems
  problems: [
    {
      id: 'merge-sort/squares-sorted', title: 'Squares of a sorted array', level: 'beginner', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Given `nums` sorted in non-decreasing order (it may contain negatives), return the squares of its items, also sorted in non-decreasing order. Aim for $O(n)$.' }],
      examples: [
        { input: 'nums = [-4, -1, 0, 3, 10]', output: '[0, 1, 9, 16, 100]' },
        { input: 'nums = [-7, -3, 2, 3, 11]', output: '[4, 9, 9, 49, 121]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$−10⁴ ≤ nums[i] ≤ 10⁴$', '`nums` is sorted.'],
      hints: [
        'Squaring and sorting works in $O(n log n)$. What structure does the list of squares have?',
        'The negative part, squared, is **decreasing**; the non-negative part, squared, is increasing. That is two sorted sequences.',
        'The largest square is at one of the two ends. Fill the output from the back with two pointers.',
      ],
      bruteForce: {
        idea: 'Square everything and sort.',
        code: `def sorted_squares(nums):
    return sorted(x * x for x in nums)`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'A merge from the outside in: compare the absolute values at both ends, place the larger square at the back of the output, move that pointer inward.',
        code: `def sorted_squares(nums):
    n = len(nums)
    out = [0] * n
    lo, hi = 0, n - 1
    for k in range(n - 1, -1, -1):     # fill from the largest square down
        if abs(nums[lo]) > abs(nums[hi]):
            out[k] = nums[lo] * nums[lo]
            lo += 1
        else:
            out[k] = nums[hi] * nums[hi]
            hi -= 1
    return out`,
        time: '$O(n)$', space: '$O(n)$ for the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `out[k + 1:]` holds the largest $n − 1 − k$ squares in sorted order, and `nums[lo:hi + 1]` holds the items not yet placed. The largest remaining square belongs to an item with the largest absolute value among `nums[lo:hi + 1]`. Because `nums` is sorted, absolute values decrease from the left end towards zero and increase from zero to the right end, so that item is at `lo` or at `hi`. Placing its square at position `k` keeps the invariant. This is the merge step, run backwards, on the two sorted sequences "negatives reversed" and "non-negatives".' },
      ],
      tests: [
        { input: 'sorted_squares([-4, -1, 0, 3, 10])', expected: '[0, 1, 9, 16, 100]' },
        { input: 'sorted_squares([-7, -3, 2, 3, 11])', expected: '[4, 9, 9, 49, 121]' },
        { input: 'sorted_squares([-3, -2, -1])', expected: '[1, 4, 9]' },
        { input: 'sorted_squares([5])', expected: '[25]' },
        { input: 'sorted_squares([0, 0, 1])', expected: '[0, 0, 1]' },
      ],
    },
    {
      id: 'merge-sort/sort-list', title: 'Sort a linked list in O(n log n)', level: 'easy', patterns: ['linked-list', 'divide-and-conquer'],
      statement: [{ t: 'p', text: 'Sort a singly linked list in ascending order in $O(n log n)$ time, by relinking its nodes (do not create a node per value), and return the new head.' }],
      examples: [
        { input: 'head = [4, 2, 1, 3]', output: '[1, 2, 3, 4]' },
        { input: 'head = [-1, 5, 3, 4, 0]', output: '[-1, 0, 3, 4, 5]' },
      ],
      constraints: ['$0 ≤ n ≤ 5 × 10⁴$', '$−10⁵ ≤ val ≤ 10⁵$'],
      hints: [
        'Insertion sort (chapter 30) is $O(n²)$. Which $O(n log n)$ sort needs no random access?',
        'Find the middle with fast and slow pointers and cut the list there.',
        'Sort both halves recursively and merge by relinking, using a dummy head.',
      ],
      bruteForce: {
        idea: 'Insertion sort into a sorted list with a dummy head (chapter 30\'s practice problem).',
        code: LIST + `
def sort_list(head):
    dummy = ListNode()
    while head:
        node, head = head, head.next
        prev = dummy
        while prev.next and prev.next.val <= node.val:
            prev = prev.next
        node.next, prev.next = prev.next, node
    return dummy.next`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Top-down merge sort: fast/slow split, recurse, relinking merge (listing 5).',
        code: LIST + `
def sort_list(head):
    if head is None or head.next is None:
        return head
    slow, fast = head, head.next
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    second, slow.next = slow.next, None
    left, right = sort_list(head), sort_list(second)
    dummy = tail = ListNode()
    while left and right:
        if left.val <= right.val:
            tail.next, left = left, left.next
        else:
            tail.next, right = right, right.next
        tail = tail.next
    tail.next = left or right
    return dummy.next`,
        time: '$Θ(n log n)$', space: '$O(log n)$ recursion stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Split:** with `fast` starting one node ahead, the loop stops with `slow` at node $⌈n/2⌉$, so for $n ≥ 2$ both halves are non-empty and strictly shorter: the recursion terminates. **Merge:** the relinking merge is listing 1 with pointers; its invariant is that `dummy.next … tail` is a sorted chain of all nodes already taken, each $≤$ every remaining node. **Whole algorithm:** strong induction on $n$, as for arrays. **Cost:** each level of recursion walks and merges all $n$ nodes once, over $⌈log₂ n⌉$ levels. A bottom-up version (merge runs of length 1, 2, 4, … by walking the list) avoids the stack entirely: $O(1)$ extra space, the strict reading of "constant space" in this classic problem.' },
      ],
      tests: [
        { input: 'to_list(sort_list(build([4, 2, 1, 3])))', expected: '[1, 2, 3, 4]' },
        { input: 'to_list(sort_list(build([-1, 5, 3, 4, 0])))', expected: '[-1, 0, 3, 4, 5]' },
        { input: 'to_list(sort_list(build([])))', expected: '[]' },
        { input: 'to_list(sort_list(build([2, 2, 1])))', expected: '[1, 2, 2]' },
        { input: 'to_list(sort_list(build(list(range(50, 0, -1))))) == list(range(1, 51))', expected: 'True' },
      ],
    },
    {
      id: 'merge-sort/merge-k-rounds', title: 'Merge k sorted lists, round by round', level: 'medium', patterns: ['k-way-merge', 'divide-and-conquer'],
      statement: [{ t: 'p', text: 'Given `lists`, a list of $k$ sorted Python lists with $N$ items in total, return one sorted list of all items. Do it in $O(N log k)$ time **without a heap**, using only the two-list merge. (The heap solution is in [Heaps](#heaps).)' }],
      examples: [
        { input: 'lists = [[1, 4, 5], [1, 3, 4], [2, 6]]', output: '[1, 1, 2, 3, 4, 4, 5, 6]' },
        { input: 'lists = []', output: '[]' },
      ],
      constraints: ['$0 ≤ k ≤ 10⁴$', '$0 ≤ N ≤ 10⁵$', 'Each list is sorted; lists may be empty.'],
      hints: [
        'Merging the lists one after another into a growing result: how many times is an item of the first list copied?',
        'Up to $k$ times, so $O(kN)$. Instead, merge the lists in pairs, then the results in pairs, like bottom-up merge sort.',
        'Each round halves the number of lists and copies every item once.',
      ],
      bruteForce: {
        idea: 'Merge each list into an accumulated result, one after another.',
        code: `def merge(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]

def merge_k(lists):
    result = []
    for lst in lists:
        result = merge(result, lst)
    return result`,
        time: '$O(kN)$ worst case: early items are re-copied in every later merge', space: '$O(N)$',
      },
      optimized: {
        idea: 'Rounds of pairwise merges: lists 0+1, 2+3, …; repeat until one list remains.',
        code: `def merge(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]

def merge_k(lists):
    if not lists:
        return []
    while len(lists) > 1:
        lists = [merge(lists[i], lists[i + 1]) if i + 1 < len(lists) else lists[i]
                 for i in range(0, len(lists), 2)]
    return lists[0]`,
        time: '$O(N log k)$: $⌈log₂ k⌉$ rounds, each $O(N)$ (plus $O(k)$ list overhead)', space: '$O(N)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** every round replaces pairs of sorted lists by their merges, which are sorted and contain the same items, so after the last round the single list is a sorted arrangement of all items. **Cost:** in each round every item takes part in exactly one merge (or is carried over), so a round costs $O(N)$; the number of lists goes from $k$ to $⌈k/2⌉$, so there are $⌈log₂ k⌉$ rounds. **Why the sequential version is slow:** with $k$ lists of $N/k$ items each, the $i$-th merge copies about $iN/k$ items, and summing over $i = 1 … k$ gives about $kN/2$. This is the difference between a balanced merge tree (depth $log k$) and a lopsided one (depth $k$), the balance lesson of chapter 31.' },
      ],
      tests: [
        { input: 'merge_k([[1, 4, 5], [1, 3, 4], [2, 6]])', expected: '[1, 1, 2, 3, 4, 4, 5, 6]' },
        { input: 'merge_k([])', expected: '[]' },
        { input: 'merge_k([[]])', expected: '[]' },
        { input: 'merge_k([[5], [], [1, 9], [2]])', expected: '[1, 2, 5, 9]' },
        { input: 'merge_k([[i] for i in range(10, 0, -1)])', expected: '[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]' },
      ],
    },
    {
      id: 'merge-sort/reverse-pairs', title: 'Reverse pairs', level: 'hard', patterns: ['divide-and-conquer', 'two-pointers'],
      statement: [{ t: 'p', text: 'Count the pairs of indices $i < j$ with `nums[i] > 2 * nums[j]`.' }],
      examples: [
        { input: 'nums = [1, 3, 2, 3, 1]', output: '2', explanation: '(3, 1) at indices (1, 4) and (3, 4).' },
        { input: 'nums = [2, 4, 3, 5, 1]', output: '3', explanation: '(4, 1), (3, 1) and (5, 1). The pair (2, 1) does not count: 2 > 2 · 1 is false.' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', 'Values fit in 32-bit integers (negative allowed).'],
      hints: [
        'Checking every pair is $O(n²)$. Split the list in halves: which pairs are not counted inside the halves?',
        'Cross pairs depend only on values: a left value $x$ and a right value $y$ form a pair if $x > 2y$. Sort both halves first.',
        'In sorted halves, as $x$ increases, the set of right values with $2y < x$ only grows. One pointer into the right half, moving forward, counts them all in linear time.',
        'Count first, then merge: the merge order ($x$ versus $y$) is not the counting condition ($x$ versus $2y$).',
      ],
      bruteForce: {
        idea: 'Check every pair.',
        code: `def reverse_pairs(nums):
    n = len(nums)
    return sum(1 for i in range(n) for j in range(i + 1, n) if nums[i] > 2 * nums[j])`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Merge sort; before each merge, count cross pairs with a forward-moving pointer into the sorted right half.',
        code: `def reverse_pairs(nums):
    def solve(a):                      # (sorted a, number of reverse pairs in a)
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, cl = solve(a[:mid])
        right, cr = solve(a[mid:])
        cross, j = 0, 0
        for x in left:                 # x increases, so j only moves forward
            while j < len(right) and x > 2 * right[j]:
                j += 1
            cross += j                 # right[:j] all satisfy x > 2y
        merged, i, k = [], 0, 0
        while i < len(left) and k < len(right):
            if left[i] <= right[k]:
                merged.append(left[i]); i += 1
            else:
                merged.append(right[k]); k += 1
        return merged + left[i:] + right[k:], cl + cr + cross
    return solve(nums)[1]`,
        time: '$Θ(n log n)$', space: '$Θ(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Decomposition.** Every pair $i < j$ lies in the left half, the right half, or crosses; the first two kinds are counted recursively. For a crossing pair, the index condition $i < j$ holds automatically, so only the values matter, and reordering each half (sorting it) does not change the number of crossing pairs.' },
        { t: 'p', text: '**Counting in sorted halves.** For a left value $x$, the right values with $2y < x$ form a **prefix** of the sorted right half (if $2y < x$ and $y′ ≤ y$, then $2y′ < x$). As $x$ grows, the condition gets weaker, so the prefix only grows: the pointer `j` never moves back. The loop costs $O(len(left) + len(right))$, the merge the same, so $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$. Negative numbers need no special case: the prefix argument only uses that $y ↦ 2y$ is increasing. (Python integers do not overflow; in Java or C++, compute `2 * right[j]` in 64 bits.)' },
      ],
      tests: [
        { input: 'reverse_pairs([1, 3, 2, 3, 1])', expected: '2' },
        { input: 'reverse_pairs([2, 4, 3, 5, 1])', expected: '3' },
        { input: 'reverse_pairs([1])', expected: '0' },
        { input: 'reverse_pairs([-5, -5])', expected: '1' },
        { input: 'reverse_pairs([5, 4, 3, 2, 1])', expected: '4' },
      ],
    },
    {
      id: 'merge-sort/global-local', title: 'Global and local inversions', level: 'interview', patterns: ['sorting'],
      statement: [{ t: 'p', text: '`nums` is a permutation of `0, 1, …, n − 1`. A **global inversion** is a pair $i < j$ with `nums[i] > nums[j]`; a **local inversion** is an index $i$ with `nums[i] > nums[i + 1]`. Return `True` if the number of global inversions equals the number of local inversions. Can you do it in $O(n)$?' }],
      examples: [
        { input: 'nums = [1, 0, 2]', output: 'True', explanation: 'One global inversion (1, 0), which is also local.' },
        { input: 'nums = [1, 2, 0]', output: 'False', explanation: 'Global: (1, 0), (2, 0). Local: only (2, 0).' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '`nums` is a permutation of $0 … n − 1$.'],
      hints: [
        'Counting global inversions with merge sort and comparing works in $O(n log n)$. Can you avoid counting?',
        'Every local inversion is a global one. So the counts are equal exactly when there is **no** global inversion between positions at least 2 apart.',
        'Where can the value $v$ stand if no item is inverted with anything two or more positions away?',
        'Show the condition is equivalent to $|nums[i] − i| ≤ 1$ for every $i$.',
      ],
      bruteForce: {
        idea: 'Count global inversions with merge sort (listing 7), count local ones directly, compare.',
        code: `def is_ideal_permutation(nums):
    def sort_count(a):
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, x = sort_count(a[:mid])
        right, y = sort_count(a[mid:])
        merged, i, j, cross = [], 0, 0, 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i]); i += 1
            else:
                cross += len(left) - i
                merged.append(right[j]); j += 1
        return merged + left[i:] + right[j:], x + y + cross
    local = sum(1 for i in range(len(nums) - 1) if nums[i] > nums[i + 1])
    return sort_count(nums)[1] == local`,
        time: '$Θ(n log n)$', space: '$Θ(n)$',
      },
      optimized: {
        idea: 'The counts are equal if and only if every value is at most one position away from its sorted position: $|nums[i] − i| ≤ 1$.',
        code: `def is_ideal_permutation(nums):
    return all(abs(v - i) <= 1 for i, v in enumerate(nums))`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction.** Local inversions are the global inversions with $j = i + 1$. So "global = local" means: no inversion $(i, j)$ with $j ≥ i + 2$ (call it a **far** inversion).' },
        { t: 'p', text: '**If some $|nums[i] − i| ≥ 2$, there is a far inversion.** Case $v = nums[i] ≥ i + 2$: there are $v ≥ i + 2$ values smaller than $v$, but only $i$ positions before $i$, so at least 2 smaller values stand after position $i$; they cannot both be at $i + 1$, so one is at a position $≥ i + 2$: a far inversion. Case $v ≤ i − 2$: there are $n − 1 − v ≥ n − i + 1$ larger values but only $n − 1 − i$ positions after $i$, so at least 2 larger values stand before $i$, one of them at position $≤ i − 2$: a far inversion.' },
        { t: 'p', text: '**If every $|nums[i] − i| ≤ 1$, there is no far inversion.** For $j ≥ i + 2$: $nums[i] ≤ i + 1 ≤ j − 1 ≤ nums[j]$, so $nums[i] < nums[j]$ (they are distinct). ∎ The brute force is the merge-sort count of this chapter; the interview answer is noticing that you only need to know **whether** a far inversion exists, not how many inversions there are. (An equivalent $O(n)$ test: `max(nums[:i]) < nums[i + 1]` for every $i$, checked with a running maximum.)' },
      ],
      tests: [
        { input: 'is_ideal_permutation([1, 0, 2])', expected: 'True' },
        { input: 'is_ideal_permutation([1, 2, 0])', expected: 'False' },
        { input: 'is_ideal_permutation([0])', expected: 'True' },
        { input: 'is_ideal_permutation([1, 0, 3, 2])', expected: 'True' },
        { input: 'is_ideal_permutation([2, 0, 1])', expected: 'False' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-merge-max', prompt: [{ t: 'p', text: 'What is the largest number of comparisons needed to merge two sorted lists of lengths 5 and 3?' }], accept: ['7'],
        why: '$5 + 3 − 1 = 7$: when the lists interleave, every item but the last is output after a comparison.' },
      { type: 'truefalse', id: 'kc-adaptive', prompt: [{ t: 'p', text: 'Plain top-down merge sort runs in $Θ(n)$ time on an already sorted list.' }], answer: false,
        why: 'It still merges at every level: $Θ(n log n)$, about $(n/2) log₂ n$ comparisons. Only the "skip if `a[mid − 1] <= a[mid]`" check or run detection makes it linear.' },
      { type: 'mcq', id: 'kc-stable', prompt: [{ t: 'p', text: 'Which line makes merge sort stable?' }], options: [
        { text: '`if left[i] <= right[j]`: on ties, take the left item.', correct: true, why: 'Left items come earlier in the input, so equal items keep their order.' },
        { text: '`mid = len(a) // 2`', correct: false, why: 'Any split point works for stability; the tie rule decides it.' },
        { text: '`if len(a) <= 1: return a`', correct: false, why: 'The base case cannot reorder anything.' },
        { text: 'Appending the leftovers.', correct: false, why: 'Leftovers are already in input order; they do not decide ties.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-space', prompt: [{ t: 'p', text: 'What extra memory does array merge sort with one auxiliary buffer use?' }], options: [
        { text: '$Θ(n)$ for the buffer plus $O(log n)$ for the stack', correct: true, why: 'The buffer holds the range being merged; the recursion is $⌈log₂ n⌉$ deep.' },
        { text: '$O(1)$', correct: false, why: 'That is heap sort, or merge sort on linked lists bottom-up.' },
        { text: '$O(log n)$ only', correct: false, why: 'That is the stack; the merge needs a buffer.' },
        { text: '$Θ(n log n)$', correct: false, why: 'The buffer is reused at every level; only the slicing version allocates that much in total, and even then not at once.' },
      ] },
      { type: 'trace', id: 'trace-merge', prompt: [{ t: 'p', text: 'What does this print?' }], code: `left = [(1, 'a'), (3, 'b'), (3, 'c')]
right = [(2, 'd'), (3, 'e')]
out, i, j = [], 0, 0
while i < len(left) and j < len(right):
    if left[i][0] <= right[j][0]:
        out.append(left[i][1]); i += 1
    else:
        out.append(right[j][1]); j += 1
out += [x[1] for x in left[i:]] + [x[1] for x in right[j:]]
print(''.join(out))`, answer: 'adbce',
        why: '1 < 2 → a; 3 > 2 → d; 3 ≤ 3 → b (tie goes left); 3 ≤ 3 → c; then e. The equal keys 3 keep order b, c, e: stable.' },
      { type: 'mcq', id: 'mcq-list', prompt: [{ t: 'p', text: 'Why is merge sort the standard way to sort a linked list?' }], options: [
        { text: 'Merging relinks nodes with no buffer, and it needs only sequential access.', correct: true, why: 'Splitting takes a fast/slow walk and merging is pointer surgery: $O(n log n)$ with $O(log n)$ or $O(1)$ extra.' },
        { text: 'Linked lists are always nearly sorted.', correct: false, why: 'Nothing about the data is assumed.' },
        { text: 'Quick sort cannot be implemented on lists at all.', correct: false, why: 'It can, but choosing good pivots and partitioning are awkward without random access.' },
        { text: 'Merge sort is in place on arrays, so also on lists.', correct: false, why: 'It is not in place on arrays; it is on lists because merging relinks.' },
      ] },
      { type: 'complexity', id: 'cx-sequential-k', prompt: [{ t: 'p', text: 'You merge $k$ sorted lists of $m$ items each by merging them one after another into a growing result. What is the total time?' }], options: [
        { text: '$Θ(k² m)$', correct: true, why: 'The $i$-th merge copies about $im$ items: $m(1 + 2 + … + k) ≈ k²m/2$, that is $Θ(kN)$ with $N = km$.' },
        { text: '$Θ(km log k)$', correct: false, why: 'That is pairwise rounds or a heap, which keep the merge tree balanced.' },
        { text: '$Θ(km)$', correct: false, why: 'Early items are copied again in every later merge.' },
        { text: '$Θ(km log(km))$', correct: false, why: 'That is concatenating and sorting from scratch.' },
      ] },
      { type: 'mcq', id: 'mcq-count-where', prompt: [{ t: 'p', text: 'To count pairs $i < j$ with $a[i] > 2a[j]$ by merge sort, where must the counting happen?' }], options: [
        { text: 'In a separate two-pointer pass over the two sorted halves, before (or apart from) the merge.', correct: true, why: 'The merge orders by $a[i]$ versus $a[j]$, which is not the counting condition.' },
        { text: 'Inside the merge, when a right item is output.', correct: false, why: 'That counts $a[i] > a[j]$ (inversions), not $a[i] > 2a[j]$.' },
        { text: 'In the base case.', correct: false, why: 'A single item forms no pair.' },
        { text: 'After the whole sort, on the sorted list.', correct: false, why: 'Sorting destroys the index information $i < j$.' },
      ] },
      { type: 'short', id: 'sh-w8', prompt: [{ t: 'p', text: 'What is the worst-case number of comparisons of merge sort on 16 items? Use $W(n) = n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1$.' }], accept: ['49'],
        why: '$16 · 4 − 16 + 1 = 49$. (The lower bound $⌈log₂ 16!⌉$ is 45.)' },
      { type: 'mcq', id: 'mcq-skip', prompt: [{ t: 'p', text: 'Adding `if a[mid - 1] <= a[mid]: return` after the recursive calls changes merge sort\'s running time on already sorted input to:' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'Every call makes one comparison and returns: $n − 1$ comparisons in total. Measured 0.38 s against 6.3 s on $10⁶$ items.' },
        { text: '$Θ(n log n)$, unchanged', correct: false, why: 'The merges, which are the $n log n$ part, are all skipped.' },
        { text: '$Θ(log n)$', correct: false, why: 'Every call still happens; there are $n − 1$ of them.' },
        { text: '$Θ(1)$', correct: false, why: 'The recursion still reaches every item.' },
      ] },
      { type: 'mcq', id: 'mcq-external', prompt: [{ t: 'p', text: 'Why does external sorting use one $k$-way merge with large $k$ rather than many two-way passes?' }], options: [
        { text: 'Each pass reads and writes all the data, and I/O dominates; a $k$-way merge needs $log_k$ (runs) passes instead of $log₂$.', correct: true, why: 'With 100 runs: 1 pass instead of 7.' },
        { text: 'Two-way merging is not correct for files.', correct: false, why: 'It is correct; it is just more passes.' },
        { text: 'A $k$-way merge makes fewer comparisons in total.', correct: false, why: 'Comparisons are about $N log₂ k$ either way; the saving is in I/O passes.' },
        { text: 'Heaps are faster than merging.', correct: false, why: 'The heap is how the $k$-way merge picks the next item; the point is the pass count.' },
      ] },
    ],
    conceptual: [
      { id: 'con-correct', question: 'Prove that merge sort is correct and stable. State the invariant of the merge and the induction you use.',
        modelAnswer: [{ t: 'p', text: 'Merge invariant: at each loop test, the output contains `left[:i]` and `right[:j]` in sorted order, and every output item is $≤$ every item not yet output. It holds initially (all empty). If `left[i] <= right[j]`, then `left[i]` is $≤$ the rest of `left` (sorted) and $≤$ `right[j]` $≤$ the rest of `right`, so it is a smallest remaining item and appending it preserves the invariant; symmetrically otherwise. When one list is empty, appending the other (sorted, no smaller than the output) completes a sorted permutation. Merge sort: strong induction on $n$. Lists of length $≤ 1$ are sorted. For $n ≥ 2$, $1 ≤ mid < n$, so both halves are smaller and are sorted by the hypothesis; the merge of two sorted lists is a sorted permutation of their union. Stability: by induction, each half\'s output keeps equal items in input order; in the merge, all left items precede all right items in the input, and on a tie the left item is taken (`<=`), so equal items from different halves also keep their input order.' }],
        rubric: ['States and proves the merge invariant.', 'Strong induction with the size argument $1 ≤ mid < n$.', 'Stability by induction plus the tie rule.', 'Notes that `<` would break stability.'] },
      { id: 'con-cross', question: 'Explain the general technique for counting pairs $i < j$ satisfying a condition on $a[i]$ and $a[j]$ with merge sort, and when it works in $O(n log n)$.',
        modelAnswer: [{ t: 'p', text: 'Split the array in halves. Pairs inside each half are counted recursively. Cross pairs (with $i$ in the left half and $j$ in the right) automatically satisfy $i < j$, so their count depends only on the multisets of values in the two halves, not on the order within each half. Hence the recursion can return each half sorted, and the cross pairs can be counted in the two sorted lists. This is linear when the condition is **monotone**: for left values in increasing order, the set of right values satisfying the condition is a prefix (or suffix, or window) whose boundary moves in one direction, so a pointer that never moves back counts everything in $O(n)$. Examples: inversions $a[i] > a[j]$ (count inside the merge), reverse pairs $a[i] > 2a[j]$ (a separate pass, since the condition differs from the merge order), and prefix sums with $lower ≤ P[j] − P[i] ≤ upper$ (two pointers for a window). Then $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$. Calling a library sort at each level instead of merging gives $O(n log² n)$.' }],
        rubric: ['Three groups of pairs: left, right, crossing.', 'Cross pairs depend only on values, so halves may be sorted.', 'Monotone condition → moving pointer, linear per level.', 'Gives at least two examples and the recurrence.'] },
      { id: 'con-choose', question: 'When would you choose merge sort over quick sort or heap sort, and when not?',
        modelAnswer: [{ t: 'p', text: 'Choose merge sort when you need (1) a **guaranteed** $O(n log n)$ (quick sort is $Θ(n²)$ in the worst case), (2) **stability** (neither quick sort nor heap sort is stable), (3) to sort a **linked list** (merging relinks nodes; the others need random access), (4) **external** or **parallel** sorting (sequential access, independent halves, $k$-way merges), or (5) to **count pairs** by order (inversions and variants). Avoid it when memory is tight on arrays ($Θ(n)$ extra; heap sort is $O(1)$) or when raw in-memory speed on arrays matters and stability does not (quick sort is usually faster in practice: in place and cache-friendly). In Python, the answer is usually `list.sort`, which is a merge sort (Timsort) already.' }],
        rubric: ['At least three reasons for merge sort.', 'Names its memory cost.', 'Names quick sort\'s practical speed and heap sort\'s $O(1)$ space.', 'Mentions that Timsort is a merge sort.'] },
    ],
    codingExercises: [
      { id: 'ex-intersect', prompt: [{ t: 'p', text: 'Write `intersect_sorted(a, b)`: the items common to the sorted lists `a` and `b`, with multiplicity (an item appearing 2 times in `a` and 3 in `b` appears 2 times), in sorted order, in $O(len(a) + len(b))$.' }],
        starterCode: `def intersect_sorted(a, b):
    # your code here
    pass`,
        solution: `def intersect_sorted(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1
        elif a[i] > b[j]:
            j += 1
        else:
            out.append(a[i])
            i += 1
            j += 1
    return out`,
        tests: [
          { input: 'intersect_sorted([1, 2, 2, 3, 5], [2, 2, 2, 5, 6])', expected: '[2, 2, 5]' },
          { input: 'intersect_sorted([], [1])', expected: '[]' },
          { input: 'intersect_sorted([1, 1], [1])', expected: '[1]' },
        ] },
      { id: 'ex-bottom-up', prompt: [{ t: 'p', text: 'Write `bottom_up(a)`: return a new sorted list by bottom-up merging. Start with `runs = [[x] for x in a]` and repeatedly merge neighbouring runs in pairs until one remains. Use your own two-list merge.' }],
        starterCode: `def bottom_up(a):
    # your code here
    pass`,
        solution: `def bottom_up(a):
    def merge(x, y):
        out, i, j = [], 0, 0
        while i < len(x) and j < len(y):
            if x[i] <= y[j]:
                out.append(x[i]); i += 1
            else:
                out.append(y[j]); j += 1
        return out + x[i:] + y[j:]
    runs = [[x] for x in a]
    if not runs:
        return []
    while len(runs) > 1:
        runs = [merge(runs[i], runs[i + 1]) if i + 1 < len(runs) else runs[i]
                for i in range(0, len(runs), 2)]
    return runs[0]`,
        tests: [
          { input: 'bottom_up([5, 2, 4, 7, 1, 3, 2])', expected: '[1, 2, 2, 3, 4, 5, 7]' },
          { input: 'bottom_up([])', expected: '[]' },
          { input: 'bottom_up([1])', expected: '[1]' },
        ] },
      { id: 'ex-natural-runs', prompt: [{ t: 'p', text: 'Write `runs(a)`: split `a` into its maximal non-decreasing runs, the starting point of natural merge sort. For example `[3, 4, 1, 2, 2, 0]` → `[[3, 4], [1, 2, 2], [0]]`.' }],
        starterCode: `def runs(a):
    # your code here
    pass`,
        solution: `def runs(a):
    out = []
    for x in a:
        if out and out[-1][-1] <= x:
            out[-1].append(x)          # extends the current run
        else:
            out.append([x])            # a descent starts a new run
    return out`,
        tests: [
          { input: 'runs([3, 4, 1, 2, 2, 0])', expected: '[[3, 4], [1, 2, 2], [0]]' },
          { input: 'runs([])', expected: '[]' },
          { input: 'runs([1, 2, 3])', expected: '[[1, 2, 3]]' },
          { input: 'runs([3, 2, 1])', expected: '[[3], [2], [1]]' },
        ] },
    ],
    masteryChallenge: {
      id: 'merge-sort/count-range-sum', title: 'Count of range sum', level: 'interview', patterns: ['divide-and-conquer', 'prefix-sum', 'two-pointers'],
      statement: [{ t: 'p', text: 'Given `nums` and integers `lower ≤ upper`, return the number of subarrays `nums[i:j]` (with $i < j$) whose sum $s$ satisfies `lower <= s <= upper`. Your solution must run in $O(n log n)$.' }],
      examples: [
        { input: 'nums = [-2, 5, -1], lower = -2, upper = 2', output: '3', explanation: '`[-2]` = −2, `[-1]` = −1, `[-2, 5, -1]` = 2.' },
        { input: 'nums = [0], lower = 0, upper = 0', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$−2³¹ ≤ nums[i] ≤ 2³¹ − 1$', '$lower ≤ upper$'],
      hints: [
        'With prefix sums $P[0] = 0$, $P[t + 1] = P[t] + nums[t]$, the sum of `nums[i:j]` is $P[j] − P[i]$. Count pairs $i < j$ of prefix sums with $lower ≤ P[j] − P[i] ≤ upper$.',
        'That is a cross-pair count: merge sort the array $P$ of $n + 1$ prefix sums.',
        'For a left value $P[i]$, the valid right values lie in the window $[P[i] + lower, P[i] + upper]$. In the sorted right half that window is a contiguous range.',
        'As $P[i]$ increases through the sorted left half, both ends of the window move right only. Two pointers, each moving forward, count every window in linear time.',
      ],
      bruteForce: {
        idea: 'Prefix sums, then check every pair: $O(n²)$.',
        code: `def count_range_sum(nums, lower, upper):
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    n = len(P)
    return sum(1 for i in range(n) for j in range(i + 1, n)
               if lower <= P[j] - P[i] <= upper)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Merge sort on the prefix sums; for each call, count cross pairs with two forward-moving pointers over the sorted right half, then merge.',
        code: `def count_range_sum(nums, lower, upper):
    P = [0]
    for x in nums:
        P.append(P[-1] + x)

    def solve(a):                      # (sorted a, pairs i < j with lower <= a[j] - a[i] <= upper)
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, cl = solve(a[:mid])
        right, cr = solve(a[mid:])
        cross, lo, hi = 0, 0, 0
        for x in left:                 # window [x + lower, x + upper] in right
            while lo < len(right) and right[lo] < x + lower:
                lo += 1
            while hi < len(right) and right[hi] <= x + upper:
                hi += 1
            cross += hi - lo           # right[lo:hi] is the window
        merged, i, j = [], 0, 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i]); i += 1
            else:
                merged.append(right[j]); j += 1
        return merged + left[i:] + right[j:], cl + cr + cross

    return solve(P)[1]`,
        time: '$Θ(n log n)$', space: '$Θ(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction.** A subarray `nums[i:j]` with $0 ≤ i < j ≤ n$ has sum $P[j] − P[i]$, so the answer is the number of index pairs $i < j$ in the prefix-sum array $P$ (of length $n + 1$) with $lower ≤ P[j] − P[i] ≤ upper$.' },
        { t: 'p', text: '**Decomposition.** Pairs within the left half and within the right half of $P$ are counted recursively. A cross pair has $i$ in the left half and $j$ in the right, so $i < j$ automatically, and only the values matter: sorting each half does not change the cross count.' },
        { t: 'p', text: '**Counting a window.** For a left value $x$, valid partners are right values $y$ with $x + lower ≤ y ≤ x + upper$: in the sorted right half they form the contiguous block `right[lo:hi]`, where `lo` is the first index with $y ≥ x + lower$ and `hi` the first with $y > x + upper$. Both bounds increase with $x$, so as the loop visits left values in increasing order, `lo` and `hi` only move forward: each moves at most `len(right)` steps per call. Since $lower ≤ upper$, `lo ≤ hi` always holds once both loops have run. So each call does $Θ(len(a))$ work besides the recursion, and $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$.' },
        { t: 'p', text: '**Why not simpler methods.** A hash map of prefix sums counts subarrays with sum **exactly** $k$ in $O(n)$ ([Prefix Sums](#prefix-sums)), but a range of sums would need one lookup per possible value. A Fenwick tree over compressed prefix sums is the other standard $O(n log n)$ solution. Python integers do not overflow; in Java or C++ the prefix sums need 64-bit integers.' },
      ],
      tests: [
        { input: 'count_range_sum([-2, 5, -1], -2, 2)', expected: '3' },
        { input: 'count_range_sum([0], 0, 0)', expected: '1' },
        { input: 'count_range_sum([1, 1, 1], 2, 2)', expected: '2' },
        { input: 'count_range_sum([0, 0, 0], 0, 0)', expected: '6' },
        { input: 'count_range_sum([5, -3, 2, -1, 4], -1, 3)', expected: '8' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Merge:** repeatedly output the smaller front item of two sorted lists, then append the leftovers. $Θ(m + k)$ time, between $min(m, k)$ and $m + k − 1$ comparisons. `<=` (ties from the left) makes merge sort **stable**.',
      '**Merge sort:** split at the middle, sort both halves, merge. Correct by strong induction; $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$ on **every** input; at most $n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1$ comparisons, within 5% of the $⌈log₂ n!⌉$ lower bound.',
      '**Memory:** $Θ(n)$ buffer + $O(log n)$ stack on arrays; allocate one buffer, not slices (measured 0.64 s vs 1.00 s for $10⁵$); copying only the left half needs $n/2$. Not in place on arrays.',
      '**Bottom-up:** merge runs of width 1, 2, 4, …; no recursion. **Natural** merge sort starts from existing runs: linear on sorted input, the first idea of Timsort.',
      '**Linked lists:** fast/slow split and relinking merge: $Θ(n log n)$ with $O(log n)$ stack (or $O(1)$ bottom-up). The standard list sort.',
      '**Optimizations:** insertion sort below a cutoff, skip the merge if `a[mid − 1] <= a[mid]` ($Θ(n)$ on sorted input: 0.38 s vs 6.3 s for $10⁶$), copy one half, gallop. Together with run detection: Timsort.',
      '**Counting cross pairs:** pairs inside each half are counted recursively; cross pairs depend only on values, so count them in the sorted halves with forward-moving pointers. Inversions, reverse pairs, range sums: $Θ(n log n)$.',
      '**External sorting** [Advanced]: sort memory-sized runs, then one $k$-way heap merge; cost is measured in passes over the data.',
    ],
    complexity: [
      { operation: 'merge sort (arrays)', worst: '$Θ(n log n)$ every case', space: '$Θ(n)$ + $O(log n)$', why: '$log₂ n$ levels of linear merges.' },
      { operation: 'merge sort (linked list)', worst: '$Θ(n log n)$', space: '$O(log n)$', why: 'Relinking merge, fast/slow split.' },
      { operation: 'merge of $m + k$ items', worst: '$Θ(m + k)$', space: 'output', why: 'One item per step.' },
      { operation: 'cross-pair counting', worst: '$Θ(n log n)$', space: '$Θ(n)$', why: 'Linear two-pointer pass per call.' },
    ],
    templates: [
      { id: 'tpl-merge', title: 'Merge two sorted lists', code: `def merge(left, right):
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:           # <= : stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]` },
      { id: 'tpl-merge-sort', title: 'Merge sort with one buffer', code: `def merge_sort(a):
    aux = [None] * len(a)
    def sort(lo, hi):
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        sort(lo, mid); sort(mid, hi)
        aux[lo:hi] = a[lo:hi]
        i, j = lo, mid
        for k in range(lo, hi):
            if i < mid and (j >= hi or aux[i] <= aux[j]):
                a[k] = aux[i]; i += 1
            else:
                a[k] = aux[j]; j += 1
    sort(0, len(a))
    return a` },
      { id: 'tpl-cross', title: 'Count cross pairs, then merge', code: `def solve(a):                         # (sorted a, count of pairs i < j with cond)
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    left, cl = solve(a[:mid])
    right, cr = solve(a[mid:])
    cross, j = 0, 0
    for x in left:                    # monotone condition: j only moves forward
        while j < len(right) and cond(x, right[j]):
            j += 1
        cross += j
    return merge(left, right), cl + cr + cross` },
    ],
  },

  flashcards: [
    { id: 'fc-merge-cost', front: 'Comparisons to merge sizes m and k?', back: 'Between $min(m, k)$ and $m + k − 1$; time $Θ(m + k)$.' },
    { id: 'fc-stable', front: 'What makes merge sort stable?', back: 'Taking the left item on ties: `left[i] <= right[j]`.' },
    { id: 'fc-time', front: 'Merge sort time, best/average/worst?', back: '$Θ(n log n)$ in all three: it always merges every level. Not adaptive.' },
    { id: 'fc-worst', front: 'Merge sort worst-case comparisons?', back: '$n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1$: 17 for 8 items, 8,977 for 1,000 (lower bound 8,530).' },
    { id: 'fc-space', front: 'Merge sort extra space on arrays?', back: '$Θ(n)$ buffer (or $n/2$ copying one half) + $O(log n)$ stack. Not in place.' },
    { id: 'fc-bottom-up', front: 'Bottom-up merge sort?', back: 'Merge runs of width 1, 2, 4, … with two ping-pong arrays; no recursion; $⌈log₂ n⌉$ rounds.' },
    { id: 'fc-list', front: 'Sort a linked list in O(n log n)?', back: 'Merge sort: fast/slow split (fast starts at `head.next`), relinking merge with a dummy head.' },
    { id: 'fc-skip', front: 'Make merge sort linear on sorted input?', back: 'Skip the merge when `a[mid − 1] <= a[mid]`: one comparison per call.' },
    { id: 'fc-inversions', front: 'Count inversions in O(n log n)?', back: 'While merging, when a right item goes first, add `len(left) - i`.' },
    { id: 'fc-cross', front: 'Why may the halves be sorted when counting cross pairs?', back: 'Every left index is smaller than every right index, so only values matter.' },
    { id: 'fc-range-sum', front: 'Count of range sum reduction?', back: 'Prefix sums $P$; count pairs $i < j$ with $lower ≤ P[j] − P[i] ≤ upper$ by merge sort with a two-pointer window.' },
    { id: 'fc-external', front: 'External sort in two phases?', back: 'Sort memory-sized runs; one $k$-way merge with a heap of run fronts. Cost = passes over the data.' },
    { id: 'fc-k-rounds', front: 'Merge k sorted lists without a heap?', back: 'Pairwise rounds: $⌈log₂ k⌉$ rounds of $O(N)$, so $O(N log k)$. Sequential merging is $O(kN)$.' },
  ],
};
