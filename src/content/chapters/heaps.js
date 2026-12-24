// Chapter 26 · Heaps and Priority Queues. Data only (schema v1): no functions, no markup.

// A heap drawn as a tree: node i has children 2i + 1 and 2i + 2. Ids are 'i' + index.
const H = (a, highlight = []) => ({ kind: 'tree', root: 'i0', highlight: highlight.map((i) => 'i' + i), nodes: a.map((v, i) => {
  const l = 2 * i + 1, r = 2 * i + 2;
  const node = { id: 'i' + i, label: String(v) };
  if (l < a.length) node.children = ['i' + l, r < a.length ? 'i' + r : null];
  return node;
}) });
// The same heap as its array.
const A = (a, highlight = []) => ({ kind: 'array', values: a, highlight });

const EX = [1, 3, 2, 7, 4, 5, 6];            // the running example

export default {
  schemaVersion: 1,
  id: 'heaps',

  // A — objectives
  objectives: [
    'Describe the priority-queue interface (insert, find-min, extract-min) and explain why a sorted list, an unsorted list and a BST are each a worse fit than a heap.',
    'Store a complete binary tree in an array and move between a node and its parent and children with index arithmetic.',
    'State the heap property, implement sift-up and sift-down, and prove that push and pop keep it in $O(log n)$ time.',
    'Build a heap from $n$ items in $O(n)$ with bottom-up heapify, prove the bound, and explain why $n$ pushes cost $Θ(n log n)$ in the worst case.',
    'Use Python\'s `heapq` correctly: min-heap only, negation for max-heaps, tuples with tie-breakers, `heappushpop`/`heapreplace`, `nlargest`/`nsmallest` and `merge`.',
    'Handle priority changes and removals with lazy deletion, and recognise the heap problems: top-k, k-way merge, scheduling, and running extremes over a window.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'trees': 'You need complete binary trees (every level full except possibly the last, which fills from the left), height in edges, and the fact that a complete tree with $n$ nodes has height $⌊log₂ n⌋$.',
    'arrays': 'You need $O(1)$ indexing, `append` and `pop` at the end of a Python list in amortized $O(1)$, and why inserting at the front costs $O(n)$.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'An emergency room does not treat patients in arrival order. Each new patient gets a severity score, and whenever a doctor is free, the most urgent patient waiting is seen next. Patients keep arriving while others are treated, so the "most urgent" person changes all the time. The question the system answers over and over is: **who has the highest priority right now?**' },
    { t: 'p', text: 'A structure that supports "add an item with a priority" and "remove the item with the best priority" is a **priority queue**. It appears everywhere: operating-system schedulers, event-driven simulations, Dijkstra\'s shortest paths, merging sorted files, finding the $k$ largest values in a stream. The standard implementation is a **binary heap**: a nearly complete binary tree stored in a plain array, with a weaker ordering rule than a BST that is just strong enough to keep the minimum at the root.' },
    { t: 'p', text: 'Keeping all items sorted would also answer the question, but it does far more work than needed. A heap only keeps each parent no larger than its children, so both operations take $O(log n)$, and building a heap from $n$ items takes only $O(n)$.' },
    { t: 'predict', prompt: 'A min-heap stores 1,000 distinct numbers. In the worst case, how many of them could be the **maximum**? In other words, in how many array positions can the largest value possibly sit?', accept: ['500'], numeric: true, placeholder: 'a number', explain: '**500.** The maximum cannot have a child (a child would have to be at least as large), so it is a leaf, and any leaf will do. In a heap of $n$ items the leaves are the last $⌈n/2⌉$ positions, here indices 500 to 999. A heap knows where its minimum is (index 0) but nothing precise about anything else.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'pq', title: 'The priority queue, and why not a sorted list', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **min-priority queue** holds items with comparable priorities and supports **insert** (push), **find-min** (peek) and **extract-min** (pop). A max-priority queue is the same with "max". Many uses also want **change-priority** and **remove**, covered at the end of the chapter.' },
        { t: 'table', head: ['Implementation', 'insert', 'find-min', 'extract-min', 'build from $n$ items'], rows: [
          ['unsorted list', '$O(1)$', '$O(n)$', '$O(n)$', '$O(n)$'],
          ['sorted list (smallest at the end)', '$O(n)$ (shifting)', '$O(1)$', '$O(1)$', '$O(n log n)$'],
          ['balanced BST', '$O(log n)$', '$O(log n)$', '$O(log n)$', '$O(n log n)$'],
          ['**binary heap**', '$O(log n)$', '$O(1)$', '$O(log n)$', '$O(n)$'],
        ], caption: 'A heap matches the BST on updates, beats it on peek and build, and is a plain array: no node objects, no pointers.' },
        { t: 'p', text: '**Measured** (CPython 3.13): $10⁶$ insertions followed by $10⁶$ extract-mins took **4.6 s** with `heapq`, against **219 s** with a sorted list maintained by `bisect.insort` (each insertion shifts on average half the list). An unsorted list is worse still: 20,000 extract-mins from $10⁵$ items, each a full scan, took 45 s.' },
        { t: 'p', text: '**Why not a BST?** A balanced BST supports everything a heap does, plus search, floor and successor. But it stores a node object per item, needs rebalancing code, and builds in $O(n log n)$. When only the minimum matters, the heap is simpler, smaller and faster.' },
      ],
    },
    {
      id: 'shape', title: 'A complete tree in an array', label: 'essential',
      blocks: [
        { t: 'p', text: 'A binary heap has the shape of a **complete binary tree**: every level is full except possibly the last, which is filled from the left. Such a tree can be stored in an array with **no pointers**, level by level from left to right: the root at index 0, its children at 1 and 2, their children at 3, 4, 5, 6, and so on.' },
        { t: 'formula', text: 'parent(i) = (i − 1) // 2      left(i) = 2i + 1      right(i) = 2i + 2', caption: 'Zero-based indexing, as in Python. (One-based books use i // 2, 2i and 2i + 1.)' },
        { t: 'figure', diagram: H(EX), caption: 'The running example as a tree: every parent is at most its children.' },
        { t: 'figure', diagram: A(EX), caption: 'The same heap as the array `[1, 3, 2, 7, 4, 5, 6]`. Node 3 (value 7) has parent (3 − 1) // 2 = 1 (value 3) and children 7 and 8, which do not exist: it is a leaf.' },
        { t: 'callout', tone: 'proof', title: 'Why the index formulas are right', blocks: [
          { t: 'p', text: 'Level $d$ (depth $d$) holds $2ᵈ$ positions, and levels $0 … d − 1$ hold $2ᵈ − 1$ in total, so level $d$ occupies indices $2ᵈ − 1$ to $2ᵈ⁺¹ − 2$. The node at offset $j$ within level $d$ (index $i = 2ᵈ − 1 + j$) has the $2j$-th and $(2j + 1)$-th positions of level $d + 1$ as children, at indices $2ᵈ⁺¹ − 1 + 2j = 2i + 1$ and $2i + 2$. Inverting, both $2i + 1$ and $2i + 2$ give $(c − 1) // 2 = i$. ∎' },
        ] },
        { t: 'list', items: [
          '**Height.** A complete tree with $n ≥ 1$ nodes has height $⌊log₂ n⌋$ (in edges): the last level is reached at index $2^h − 1 ≤ n − 1$.',
          '**Leaves** are exactly the indices $⌊n/2⌋ … n − 1$: index $i$ has a left child iff $2i + 1 ≤ n − 1$, i.e. $i ≤ n/2 − 1$. So about half the nodes are leaves.',
          '**Adding or removing at the end** of the array keeps the tree complete. That is why both heap operations work at the last position.',
        ] },
      ],
    },
    {
      id: 'property', title: 'The heap property', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **min-heap** is a complete binary tree in which **every node\'s value is at most the values of its children**: `a[parent(i)] <= a[i]` for every $i ≥ 1$. By induction along the path from the root, every node is at most everything in its subtree, so the **minimum is at the root**, index 0. A max-heap reverses every comparison.' },
        { t: 'callout', tone: 'warning', title: 'A heap is not sorted, and it is not a BST', blocks: [
          { t: 'p', text: 'The rule only relates parents to children. Siblings and cousins are in no particular order: in `[1, 3, 2, 7, 4, 5, 6]`, the left child 3 is larger than the right child 2, and 7 (depth 2) is larger than 5 and 6 on the other side. So you cannot binary search a heap, and finding an arbitrary value takes $O(n)$. What a heap does support cheaply is the minimum, and repeatedly removing it.' },
        ] },
        { t: 'p', text: 'Duplicates are fine: the rule uses $≤$. Any values that can be compared work: numbers, strings, tuples (compared element by element), or objects that define `__lt__`.' },
      ],
    },
    {
      id: 'push-pop', title: 'Push and pop: sift up, sift down', label: 'essential',
      blocks: [
        { t: 'p', text: '**Push (insert).** Append the new item at the end of the array, the only place that keeps the tree complete. It may be smaller than its parent. **Sift up:** while it is smaller than its parent, swap them. It stops at the root or under a parent that is not larger.' },
        { t: 'figure', diagram: H([1, 2, 3, 4, 8, 5, 6, 9, 7], [0, 1, 3, 8]), caption: 'Pushing 1 into `[2, 4, 3, 7, 8, 5, 6, 9]`: appended at index 8 under 7, it swaps with 7, then 4, then 2 and stops at the root. The highlighted path is the only part that changed.' },
        { t: 'p', text: '**Pop (extract-min).** The minimum is at index 0. Removing it leaves a hole at the root; removing the **last** element is what keeps the shape. So: take the root\'s value, move the last element into the root, and shrink the array by one. The moved element is probably too large for the root. **Sift down:** while it is larger than one of its children, swap it with the **smaller** child.' },
        { t: 'figure', diagram: H([2, 4, 3, 7, 8, 5, 6, 9], [0, 1, 3]), caption: 'Popping from `[1, 2, 3, 4, 8, 5, 6, 9, 7]`: return 1, move the last value 7 to the root, then sift it down: the smaller child is 2 (swap), then 4 (swap), then 9 is larger than 7, so stop. The heap is back to `[2, 4, 3, 7, 8, 5, 6, 9]`.' },
        { t: 'callout', tone: 'proof', title: 'Sift up and sift down restore the heap property', blocks: [
          { t: 'p', text: '**Sift up.** Invariant: the heap property holds everywhere except possibly between the moving item $x$ (at index $i$) and its parent, and moreover $x$\'s parent is at most $x$\'s children. Initially $x$ is a leaf (no children), so this holds. If $x <$ parent $p$, swap them: now $p$ sits where $x$ was, above $x$\'s old children; $p$ was at most them (by the "moreover" part), so that is fine. $x$ now has children $p$ and $p$\'s other child $s$; $x < p ≤ s$, so $x$ is fine below. The only possible violation is between $x$ and its new parent, and that parent was at most $p$\'s old subtree, which includes $x$\'s new children. When the loop stops ($x ≥$ its parent, or $x$ is the root), there is no violation left.' },
          { t: 'p', text: '**Sift down.** Invariant: the only possible violation is between the moving item $x$ and its children. If $x$ is larger than the smaller child $c$, swap them: $c$ moves up and is at most its sibling (it was the smaller child) and at most $x$; and $c$ was at least its old parent, which is now its parent again (only the root has no parent), so $c$ is fine. The violation can only remain below $x$\'s new position. When $x$ is at most both children (or is a leaf), the property holds everywhere. Swapping with the **larger** child would be wrong: the larger child would end up above the smaller one. ∎' },
        ] },
        { t: 'p', text: '**Cost.** Each step moves one level, so push and pop take at most $⌊log₂ n⌋$ swaps: $O(log n)$. Sift-down makes two comparisons per level (which child is smaller; is it smaller than $x$), sift-up one. Peek is `a[0]`: $O(1)$. Memory: the array itself, no extra per item.' },
      ],
    },
    {
      id: 'heapify', title: 'Building a heap in O(n)', label: 'essential',
      blocks: [
        { t: 'p', text: 'To build a heap from $n$ arbitrary items, you could push them one at a time: $O(n log n)$, and $Θ(n log n)$ in the worst case (descending input for a min-heap, where every new item sifts all the way to the root). **Bottom-up heapify** is faster: put the items in the array in any order, then call sift-down on every non-leaf, from the **last** non-leaf (index $n // 2 − 1$) back to the root.' },
        { t: 'p', text: 'Processing in that order guarantees that when sift-down runs at node $i$, both subtrees of $i$ are already heaps (their nodes have larger indices and were processed earlier, and leaves are trivially heaps), which is exactly the situation sift-down is correct for. When the root is done, the whole array is a heap.' },
        { t: 'callout', tone: 'proof', title: 'Bottom-up heapify is O(n)', blocks: [
          { t: 'p', text: 'Sift-down from a node of height $h$ (its distance to the deepest leaf below it) takes at most $h$ swaps. Most nodes are near the bottom: in a complete tree at most $⌈n / 2ʰ⁺¹⌉$ nodes have height $h$. So the total work is at most' },
          { t: 'formula', text: 'Σₕ h · ⌈n / 2ʰ⁺¹⌉  ≤  Σₕ h · (n / 2ʰ⁺¹ + 1)  =  (n/2) · Σₕ h / 2ʰ  +  O(log² n)  =  n + O(log² n)', caption: 'Sum over h = 0 … ⌊log₂ n⌋, using Σ h / 2ʰ = 2.' },
          { t: 'p', text: 'using $Σ h/2ʰ = 2$. An exact count is even cleaner: the sum of the heights of all nodes in an $n$-node heap is exactly $n$ minus the number of 1 bits in the binary form of $n$, which is less than $n$. (Checked for every $n < 3000$.) Each level of sift-down costs two comparisons, so heapify makes **fewer than $2n$ comparisons**. ∎' },
        ] },
        { t: 'p', text: 'The intuition: pushing one at a time is expensive because the many items near the bottom may travel all the way **up** ($log n$ levels). Heapify moves items **down**, and the many items near the bottom have almost no distance to travel. Only the few nodes near the root can move far.' },
        { t: 'p', text: '**Measured** (counting comparisons, $n = 10⁶$): bottom-up heapify made 1.88 comparisons per item on random input and 2.00 on descending input (the bound is 2). Pushing one at a time made 2.28 per item on random input (random pushes rarely climb far) but **17.95** on descending input, about $log₂ n − 2$ (each item climbs from its depth to the root, and most items sit on the bottom two levels). With the C implementation in `heapq`, `heapify` of $10⁶$ items took 0.16 s against 0.58 s for $10⁶$ `heappush` calls.' },
        { t: 'figure', diagram: H([1, 3, 2, 4, 8, 7, 6, 9, 5], [0, 1, 3, 7]), caption: 'Heapify of `[9, 4, 7, 1, 8, 2, 6, 3, 5]` ends here (worked example 4): sift-down at indices 3, 2, 1, 0 in that order. The root 9 sank three levels; most nodes did not move at all.' },
      ],
    },
    {
      id: 'heapq', title: 'Heaps in Python: heapq', label: 'essential',
      blocks: [
        { t: 'p', text: 'Python\'s `heapq` module implements a binary **min-heap** on an ordinary list, in C. The list **is** the heap: there is no heap class, so you must only modify it through `heapq` functions.' },
        { t: 'table', head: ['Call', 'Does', 'Cost'], rows: [
          ['`heapq.heapify(xs)`', 'turn a list into a heap, in place', '$O(n)$'],
          ['`heapq.heappush(h, x)`', 'insert', '$O(log n)$'],
          ['`heapq.heappop(h)`', 'remove and return the minimum (`IndexError` if empty)', '$O(log n)$'],
          ['`h[0]`', 'peek at the minimum', '$O(1)$'],
          ['`heapq.heappushpop(h, x)`', 'push then pop, fused: returns `x` at once if `x <= h[0]`', '$O(log n)$'],
          ['`heapq.heapreplace(h, x)`', 'pop then push, fused: the returned value may be larger than `x`', '$O(log n)$'],
          ['`heapq.nsmallest(k, xs)` / `nlargest`', 'the $k$ smallest / largest, sorted', '$O(n log k)$'],
          ['`heapq.merge(*sorted_iterables)`', 'lazily merge sorted inputs', '$O(log k)$ per item'],
        ] },
        { t: 'list', items: [
          '**Max-heap:** push `-x` and negate on the way out (for numbers). Python 3.14 adds public max-heap functions (`heapq.heappush_max`, `heappop_max`, `heapify_max`, …); on earlier versions, negate.',
          '**Priorities with data:** push tuples `(priority, data)`. Tuples compare element by element, so ties on the priority fall through to `data`, which raises `TypeError` if the data cannot be compared (dicts, custom objects). Insert a **tie-breaker** counter: `(priority, count, data)`. The counter also makes equal priorities come out in insertion order.',
          '**`nlargest`/`nsmallest`** are best for small $k$: measured on $10⁶$ items, `nlargest(10)` took 0.14 s and `nlargest(1000)` 0.13 s against 0.59 s for sorting, but `nlargest(100000)` took 1.43 s. For $k$ close to $n$, sort. For $k = 1$, use `min`/`max`.',
          '`queue.PriorityQueue` is the same heap wrapped with locks for threads: slower, and only useful across threads.',
        ] },
      ],
    },
    {
      id: 'updates', title: 'Changing priorities: lazy deletion and indexed heaps', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A heap cannot find an arbitrary item quickly, so "change the priority of task $t$" or "remove task $t$" are not $O(log n)$ out of the box. Two standard answers:' },
        { t: 'list', items: [
          '**Lazy deletion.** Do not remove the old entry; mark it dead (or remember in a dictionary which entry is current) and push a new entry. When a dead entry reaches the top, discard it. Each operation is $O(log N)$ where $N$ counts dead entries too; the heap can grow, but each entry is pushed once and popped once, so the total work stays $O(N log N)$. This is the usual choice in Python and in Dijkstra\'s algorithm ([Dijkstra\'s Algorithm](#dijkstra)). Listing 5.',
          '**Indexed heap.** Keep a dictionary `pos[item]` = current index in the array, updated on every swap. Then decrease-key sets the new value and sifts up from `pos[item]`, and remove swaps the item with the last element and sifts both ways. Every operation is $O(log n)$ with no dead entries, at the cost of maintaining `pos` on every swap.',
        ] },
        { t: 'p', text: 'The same lazy idea solves "maximum of every window": push `(value, index)` and, before reading the top, pop entries whose index has left the window (practice problem 4).' },
      ],
    },
    {
      id: 'variants', title: 'Other heaps', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**$d$-ary heaps:** each node has $d$ children ($2i…$ generalises to $d·i + 1 … d·i + d$). Height $log_d n$, so push is cheaper ($O(log_d n)$), but pop compares $d$ children per level ($O(d log_d n)$). $d = 4$ is often faster in practice because of better cache use.',
          '**Mergeable heaps:** binomial, leftist, skew and pairing heaps support melding two heaps in $O(log n)$ or better, which an array heap cannot ($O(n)$).',
          '**Fibonacci heaps:** decrease-key in $O(1)$ amortized, which improves Dijkstra\'s bound to $O(E + V log V)$ in theory. Large constants make them rarely faster in practice.',
          '**Heap sort** uses heapify plus $n$ pops to sort in place in $O(n log n)$ ([Heap Sort](#heap-sort)).',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'heap', caption: 'Push, pop and heapify, step by step, with the tree and its array side by side. Before each swap, predict which two indices will trade places. In *Heapify*, watch how few levels most nodes can sink: that is why building a heap is $O(n)$.' },
    { diagram: H(EX), caption: 'The running example `[1, 3, 2, 7, 4, 5, 6]` as a tree.' },
    { diagram: A(EX, [1, 3, 4]), caption: 'The same heap as an array: node 1 (value 3) and its children at 2·1 + 1 = 3 and 2·1 + 2 = 4.' },
    { diagram: H([1, 2, 3, 4, 8, 5, 6, 9, 7], [8]), caption: 'After pushing 1 into `[2, 4, 3, 7, 8, 5, 6, 9]`: the new item climbed from index 8 to the root, and 7, the value it displaced last, ended at index 8.' },
  ],

  // F — code
  code: [
    {
      id: 'index', title: 'Index arithmetic and the heap property',
      code: `def parent(i):
    return (i - 1) // 2

def children(i, n):
    """Indices of i's children in a heap of n items."""
    return [c for c in (2 * i + 1, 2 * i + 2) if c < n]

def is_min_heap(a):
    """Every element is at least its parent."""
    return all(a[parent(i)] <= a[i] for i in range(1, len(a)))

a = [1, 3, 2, 7, 4, 5, 6]
print(parent(4), children(1, len(a)), children(3, len(a)))   # 1 [3, 4] []
print(is_min_heap(a), is_min_heap([1, 3, 2, 0]))              # True False
print(list(range(len(a) // 2, len(a))))                      # [3, 4, 5, 6]: the leaves`,
      walkthrough: [
        { lines: [1, 2], text: '`(i - 1) // 2` maps both children $2i + 1$ and $2i + 2$ back to $i$. The root (index 0) has no parent; the formula would give $−1$, so never call it with 0.' },
        { lines: [4, 6], text: 'The two candidate child indices, kept only if they are inside the array. A node with no children is a leaf.' },
        { lines: [8, 10], text: 'The heap property only compares each element with its parent: $n − 1$ comparisons. Checking only adjacent pairs `a[i] <= a[i+1]` would test sortedness, a much stronger (and wrong) condition.' },
        { lines: [12, 15], text: 'Node 4 has parent 1; node 1 has children 3 and 4; node 3 is a leaf. `[1, 3, 2, 0]` fails because 0 (index 3) is below 3 (index 1). The leaves are the last $⌈n/2⌉$ indices.' },
      ],
      tests: [
        { input: '[parent(i) for i in range(1, 7)]', expected: '[0, 0, 1, 1, 2, 2]' },
        { input: 'children(2, 6)', expected: '[5]' },
        { input: 'is_min_heap([])', expected: 'True' },
        { input: 'is_min_heap([2, 2, 2])', expected: 'True' },
        { input: 'is_min_heap([1, 2, 3, 4, 0])', expected: 'False' },
      ],
    },
    {
      id: 'min-heap', title: 'A min-heap from scratch',
      code: `class MinHeap:
    """A binary min-heap stored in a Python list (index 0 is the root)."""

    def __init__(self, items=()):
        self.a = list(items)
        for i in range(len(self.a) // 2 - 1, -1, -1):   # heapify: O(n)
            self._sift_down(i)

    def __len__(self):
        return len(self.a)

    def peek(self):
        if not self.a:
            raise IndexError("peek from an empty heap")
        return self.a[0]

    def push(self, x):
        self.a.append(x)                  # keep the shape: next free slot
        self._sift_up(len(self.a) - 1)

    def pop(self):
        if not self.a:
            raise IndexError("pop from an empty heap")
        last = self.a.pop()               # remove the last slot
        if not self.a:
            return last                   # it was the only item
        top = self.a[0]
        self.a[0] = last                  # move the last item to the root
        self._sift_down(0)                # and let it sink
        return top

    def _sift_up(self, i):
        a = self.a
        while i > 0:
            parent = (i - 1) // 2
            if a[i] < a[parent]:
                a[i], a[parent] = a[parent], a[i]
                i = parent
            else:
                break

    def _sift_down(self, i):
        a, n = self.a, len(self.a)
        while True:
            smallest = i
            left, right = 2 * i + 1, 2 * i + 2
            if left < n and a[left] < a[smallest]:
                smallest = left
            if right < n and a[right] < a[smallest]:
                smallest = right
            if smallest == i:
                return                    # no child is smaller: done
            a[i], a[smallest] = a[smallest], a[i]
            i = smallest

h = MinHeap([5, 3, 8, 1])
h.push(0)
print(h.peek(), len(h))                  # 0 5
print([h.pop() for _ in range(len(h))])  # [0, 1, 3, 5, 8]`,
      walkthrough: [
        { lines: [4, 7], text: 'The constructor copies the items and runs **bottom-up heapify**: sift-down from the last non-leaf ($n // 2 − 1$) back to the root. $O(n)$, proved in the deep dive.' },
        { lines: [9, 15], text: '`len` and `peek` are $O(1)$: the minimum is always at index 0. Peeking or popping an empty heap raises `IndexError`, like `heapq`.' },
        { lines: [17, 19], text: '**Push:** `append` puts the item in the next free position of the last level (amortized $O(1)$), then sift-up repairs the one path from there to the root.' },
        { lines: [21, 30], text: '**Pop:** remove the last element (this keeps the tree complete), put it at the root in place of the minimum, and sift it down. The special case is a heap of one item, where the last element **is** the minimum.' },
        { lines: [32, 40], text: '**Sift-up:** swap with the parent while smaller. Strict `<` means equal items stop early, saving swaps.' },
        { lines: [42, 54], text: '**Sift-down:** find the smallest of the node and its (up to two) children; if that is the node itself, stop; otherwise swap with that **smallest** child and continue from there.' },
        { lines: [56, 59], text: 'Popping until empty returns the items in sorted order: that is heap sort in disguise ($O(n log n)$).' },
      ],
      tests: [
        { input: '(lambda h: [h.pop() for _ in range(len(h))])(MinHeap([9, 4, 7, 1, 8, 2, 6, 3, 5]))', expected: '[1, 2, 3, 4, 5, 6, 7, 8, 9]' },
        { input: 'MinHeap([9, 4, 7, 1, 8, 2, 6, 3, 5]).a', expected: '[1, 3, 2, 4, 8, 7, 6, 9, 5]' },
        { input: '(lambda h: (h.push(1), h.a)[1])(MinHeap([2, 4, 3, 7, 8, 5, 6, 9]))', expected: '[1, 2, 3, 4, 8, 5, 6, 9, 7]' },
        { input: '(lambda h: (h.pop(), h.a))(MinHeap([1, 2, 3, 4, 8, 5, 6, 9, 7]))', expected: '(1, [2, 4, 3, 7, 8, 5, 6, 9])' },
        { input: '(lambda h: (h.pop(), len(h)))(MinHeap([42]))', expected: '(42, 0)' },
      ],
    },
    {
      id: 'heapify-cost', title: 'Heapify versus n pushes: counting comparisons',
      code: `class Counted:
    """A number that counts how often it is compared."""
    comparisons = 0

    def __init__(self, v):
        self.v = v

    def __lt__(self, other):
        Counted.comparisons += 1
        return self.v < other.v

def sift_down(a, i, n):
    while True:
        smallest, left, right = i, 2 * i + 1, 2 * i + 2
        if left < n and a[left] < a[smallest]:
            smallest = left
        if right < n and a[right] < a[smallest]:
            smallest = right
        if smallest == i:
            return
        a[i], a[smallest] = a[smallest], a[i]
        i = smallest

def heapify(a):
    for i in range(len(a) // 2 - 1, -1, -1):
        sift_down(a, i, len(a))

def push(a, x):
    a.append(x)
    i = len(a) - 1
    while i > 0 and a[i] < a[(i - 1) // 2]:
        a[i], a[(i - 1) // 2] = a[(i - 1) // 2], a[i]
        i = (i - 1) // 2

def cost(build, values):
    Counted.comparisons = 0
    build([Counted(v) for v in values])
    return Counted.comparisons

def by_pushes(items):
    heap = []
    for x in items:
        push(heap, x)

n = 2 ** 14
worst = list(range(n, 0, -1))            # descending: worst case for pushes
print(cost(heapify, worst) / n)          # about 2: linear
print(cost(by_pushes, worst) / n)        # about log2(n) - 2 = 12`,
      walkthrough: [
        { lines: [1, 10], text: 'A wrapper whose `<` increments a class-wide counter, so we can count comparisons exactly instead of timing.' },
        { lines: [12, 26], text: 'Sift-down and bottom-up heapify, as in listing 2 but on a plain list.' },
        { lines: [28, 33], text: 'Push with sift-up.' },
        { lines: [35, 43], text: '`cost` runs a build strategy on fresh wrapped values and reports the number of comparisons.' },
        { lines: [45, 48], text: 'On descending input, every pushed item is the new minimum and climbs to the root, one comparison per level. Half the items land on the last level and a quarter on the one above, so the average is about $log₂ n − 2 = 12$ comparisons. Heapify stays below $2n$ in total whatever the input.' },
      ],
      tests: [
        { input: 'cost(heapify, worst) < 2 * n', expected: 'True' },
        { input: '11 * n < cost(by_pushes, worst) < 13 * n', expected: 'True' },
        { input: '(lambda a: (heapify(a), a)[1])([9, 4, 7, 1, 8, 2, 6, 3, 5])', expected: '[1, 3, 2, 4, 8, 7, 6, 9, 5]' },
      ],
    },
    {
      id: 'heapq', title: 'Using heapq',
      code: `import heapq

nums = [5, 1, 8, 3, 9, 2]
heap = nums[:]
heapq.heapify(heap)                      # O(n), in place
heapq.heappush(heap, 4)
print(heapq.heappop(heap), heap[0])      # 1 2: pop the minimum, peek the next

# Max-heap: store negated keys
maxh = [-x for x in nums]
heapq.heapify(maxh)
print(-heapq.heappop(maxh))              # 9

# (priority, tie-breaker, item): items themselves are never compared
tasks = []
for order, (prio, name) in enumerate([(2, "write"), (1, "plan"), (2, "test")]):
    heapq.heappush(tasks, (prio, order, name))
print([heapq.heappop(tasks)[2] for _ in range(3)])   # ['plan', 'write', 'test']

# Fused operations
h = [1, 3, 5]
print(heapq.heappushpop(h, 0), h)        # 0 [1, 3, 5]: 0 never enters
print(heapq.heapreplace(h, 4), h)        # 1 [3, 4, 5]: pop first, then push

print(heapq.nsmallest(2, nums), heapq.nlargest(2, nums))   # [1, 2] [9, 8]
print(list(heapq.merge([1, 4, 7], [2, 5], [3, 6])))        # [1, 2, 3, 4, 5, 6, 7]`,
      walkthrough: [
        { lines: [3, 7], text: '`heapify` rearranges the list in place in $O(n)$. After pushing 4, the heap holds 1, 2, 3, 4, 5, 8, 9; popping returns 1 and `heap[0]` shows the new minimum without removing it.' },
        { lines: [9, 12], text: '`heapq` only builds min-heaps. Negating numbers turns "largest" into "smallest"; negate again when reading.' },
        { lines: [14, 18], text: 'Tuples compare element by element. Equal priorities (`2`) fall through to the counter, so "write" (pushed first) comes before "test", and the strings themselves never need comparing. Without the counter, equal priorities would compare the third elements, which fails for uncomparable data.' },
        { lines: [20, 23], text: '`heappushpop` pushes then pops, but returns `x` immediately when it is not larger than the minimum. `heapreplace` pops first, so it returns the old minimum even if `x` is smaller. Both cost one sift instead of two.' },
        { lines: [25, 26], text: '`nsmallest`/`nlargest` keep a heap of size $k$: $O(n log k)$. `merge` lazily merges already sorted inputs with a heap of one entry per input.' },
      ],
      tests: [
        { input: 'heap', expected: '[2, 3, 4, 5, 9, 8]' },
        { input: 'heapq.nlargest(3, [4, 1, 7, 7, 2])', expected: '[7, 7, 4]' },
        { input: '(lambda h: [heapq.heappop(h) for _ in range(len(h))])([-x for x in [3, 1, 2]])', expected: '[-3, -2, -1]' },
      ],
    },
    {
      id: 'updatable', title: 'A priority queue with update and remove (lazy deletion) [Advanced]',
      code: `import heapq
import itertools

class UpdatablePQ:
    """Min-priority queue with update and remove, by lazy deletion."""
    REMOVED = object()                      # marks a dead entry

    def __init__(self):
        self.heap = []
        self.entry = {}                     # item -> its live [priority, count, item]
        self.counter = itertools.count()    # tie-breaker: items never compared

    def push(self, item, priority):
        """Add item, or change its priority if it is already present."""
        if item in self.entry:
            self.remove(item)
        e = [priority, next(self.counter), item]
        self.entry[item] = e
        heapq.heappush(self.heap, e)

    def remove(self, item):
        e = self.entry.pop(item)            # KeyError if absent
        e[2] = self.REMOVED                 # stays in the heap, marked dead

    def pop(self):
        while self.heap:
            priority, _, item = heapq.heappop(self.heap)
            if item is not self.REMOVED:
                del self.entry[item]
                return item, priority
        raise KeyError("pop from an empty priority queue")

    def __len__(self):
        return len(self.entry)              # live items only

pq = UpdatablePQ()
for item, p in [("a", 5), ("b", 3), ("c", 4)]:
    pq.push(item, p)
pq.push("a", 1)                             # decrease-key
pq.remove("c")
print(pq.pop(), pq.pop(), len(pq))          # ('a', 1) ('b', 3) 0`,
      walkthrough: [
        { lines: [4, 11], text: 'Entries are mutable lists `[priority, count, item]` so they can be marked dead in place. `entry` maps each live item to its entry; the counter breaks ties and keeps the items from ever being compared.' },
        { lines: [13, 19], text: 'Pushing an item that is already present first removes its old entry, so changing a priority (up or down) is "remove + push": $O(log N)$.' },
        { lines: [21, 23], text: '**Lazy removal:** the entry stays in the heap but its item is replaced by a sentinel. Finding and removing it from the middle of the heap would cost $O(n)$.' },
        { lines: [25, 31], text: 'Pop skips dead entries. Each entry is pushed once and popped at most once, so the skipping is paid for by the pushes that created the dead entries.' },
        { lines: [33, 34], text: 'The size counts live items. The heap list itself may be longer.' },
        { lines: [36, 41], text: '"a" is re-pushed with priority 1 and "c" removed: the old entries ("a", 5) and ("c", 4) are dead and skipped.' },
      ],
      tests: [
        { input: '(lambda q: ([q.push(x, p) for x, p in [("x", 3), ("y", 1), ("x", 0)]], q.pop())[1])(UpdatablePQ())', expected: "('x', 0)" },
        { input: '(lambda q: ([q.push(x, p) for x, p in [("x", 3), ("y", 1), ("y", 9)]], [q.pop(), q.pop()])[1])(UpdatablePQ())', expected: "[('x', 3), ('y', 9)]" },
        { input: 'len(pq)', expected: '0' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'peek (find-min)', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'The minimum is always at index 0.' },
      { operation: 'push', best: '$O(1)$', average: '$O(1)$ expected for random keys', worst: '$O(log n)$', space: '$O(1)$ amortized', why: 'Append is amortized $O(1)$; sift-up moves one level per swap and the height is $⌊log₂ n⌋$. A random key rarely climbs far (measured 2.28 comparisons per push on random input).' },
      { operation: 'pop (extract-min)', best: '$O(1)$', average: '$Θ(log n)$', worst: '$O(log n)$', space: '$O(1)$', why: 'The element moved to the root is a former leaf, so it is usually large and sinks most of the way: two comparisons per level.' },
      { operation: 'heapify (build from $n$ items)', worst: '$Θ(n)$', space: '$O(1)$ extra (in place)', why: 'Sift-down from each non-leaf; the total of all node heights is $n − popcount(n) < n$, so fewer than $2n$ comparisons.' },
      { operation: 'build by $n$ pushes', best: '$Θ(n)$', worst: '$Θ(n log n)$', space: '$O(1)$ extra', why: 'Descending input makes each push climb to the root: measured 17.95 comparisons per item for $n = 10⁶$, about $log₂ n − 2$.' },
      { operation: 'search / remove an arbitrary item', worst: '$Θ(n)$', space: '$O(1)$', why: 'The heap property says nothing about where a value is, except the minimum. Use lazy deletion or an indexed heap ($O(log n)$).' },
      { operation: '$k$ smallest of $n$ (`nsmallest`)', worst: '$O(n log k)$', space: '$O(k)$', why: 'A size-$k$ max-heap of candidates; each new item costs $O(log k)$ at most. Heapify plus $k$ pops is $O(n + k log n)$.' },
      { operation: 'merge $k$ sorted lists, $N$ items', worst: '$O(N log k)$', space: '$O(k)$', why: 'The heap holds one candidate per list; each output item costs one pop and one push.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** `heapq` is written in C: $10⁶$ pops took 2.1 s, against 7.9 s for the pure-Python `MinHeap` of listing 2 (pushes 0.58 s against 1.26 s; heapify 0.16 s against 0.94 s). Use `heapq` in real code and interviews; write the class to understand it, or when asked.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Reading a heap from its array', level: 'beginner',
      problem: [{ t: 'p', text: 'Is `[1, 3, 2, 7, 4, 5, 6]` a min-heap? Name the parent and children of index 2, and the leaves.' }],
      steps: [
        { text: '**Shape.** Any array is a complete tree in level order: index 0 is the root, 1 and 2 its children, 3–6 the next level.', state: H(EX) },
        { text: '**Index 2** (value 2): parent $(2 − 1) // 2 = 0$ (value 1); children $2·2 + 1 = 5$ and $6$ (values 5 and 6).', state: A(EX, [0, 2, 5, 6]) },
        { text: '**Heap property:** compare each element with its parent. $i = 1$: 3 ≥ 1. $i = 2$: 2 ≥ 1. $i = 3, 4$: 7, 4 ≥ 3. $i = 5, 6$: 5, 6 ≥ 2. All hold: it is a min-heap. (It is not sorted: 3 comes before 2.)' },
        { text: '**Leaves:** indices $⌊7/2⌋ = 3$ to 6, values 7, 4, 5, 6. The maximum, 7, is one of them.' },
      ],
      takeaway: 'Check the heap property by comparing each element with its parent only. Parent and child indices come from $(i − 1) // 2$, $2i + 1$, $2i + 2$.',
    },
    {
      title: 'Push: sifting up', level: 'easy',
      problem: [{ t: 'p', text: 'Push 1 into the min-heap `[2, 4, 3, 7, 8, 5, 6, 9]`.' }],
      steps: [
        { text: '**Append.** 1 goes to index 8, the next free slot (left child of index 3, value 7).', state: A([2, 4, 3, 7, 8, 5, 6, 9, 1], [8]) },
        { text: '**Compare with the parent** $(8 − 1) // 2 = 3$: 1 < 7, swap. Array: `[2, 4, 3, 1, 8, 5, 6, 9, 7]`.' },
        { text: '**Parent** $(3 − 1) // 2 = 1$: 1 < 4, swap: `[2, 1, 3, 4, 8, 5, 6, 9, 7]`.' },
        { text: '**Parent** 0: 1 < 2, swap: `[1, 2, 3, 4, 8, 5, 6, 9, 7]`. Index 0 has no parent: stop. Three swaps for height 3.', state: H([1, 2, 3, 4, 8, 5, 6, 9, 7], [0, 1, 3, 8]) },
      ],
      takeaway: 'Push changes only the path from the new slot to the root, and moves the new item up until its parent is no larger.',
    },
    {
      title: 'Pop: sifting down', level: 'medium',
      problem: [{ t: 'p', text: 'Pop the minimum from `[1, 2, 3, 4, 8, 5, 6, 9, 7]`.' }],
      steps: [
        { text: '**Take the root** (1). Remove the last element (7) and place it at the root: `[7, 2, 3, 4, 8, 5, 6, 9]`. The shape is complete again; only the root may be wrong.', state: H([7, 2, 3, 4, 8, 5, 6, 9], [0]) },
        { text: '**At index 0:** children 2 (index 1) and 3 (index 2). The smaller is 2, and 2 < 7: swap. `[2, 7, 3, 4, 8, 5, 6, 9]`.' },
        { text: '**At index 1:** children 4 (index 3) and 8 (index 4). Smaller is 4 < 7: swap. `[2, 4, 3, 7, 8, 5, 6, 9]`.' },
        { text: '**At index 3:** only child 9 (index 7). 9 > 7: stop.', state: H([2, 4, 3, 7, 8, 5, 6, 9], [0, 1, 3]) },
        { text: '**Why the smaller child.** Swapping 7 with 3 at the root instead would put 3 above its new sibling 2, breaking the property immediately.' },
      ],
      takeaway: 'Pop moves the last element to the root and sinks it, always swapping with the smaller child. It returns the old root.',
    },
    {
      title: 'Bottom-up heapify, step by step', level: 'hard',
      problem: [{ t: 'p', text: 'Heapify `[9, 4, 7, 1, 8, 2, 6, 3, 5]` bottom-up, and count the swaps. Compare with pushing the items one by one.' }],
      steps: [
        { text: '**Start.** $n = 9$, so the non-leaves are indices $9 // 2 − 1 = 3$ down to 0. Indices 4–8 are leaves: already heaps.', state: H([9, 4, 7, 1, 8, 2, 6, 3, 5], [3, 2, 1, 0]) },
        { text: '**i = 3** (value 1): children 3 and 5. 1 is smaller than both: no swap.' },
        { text: '**i = 2** (value 7): children 2 and 6; smaller 2 < 7, swap: `[9, 4, 2, 1, 8, 7, 6, 3, 5]`. 7 is now at index 5, a leaf: stop. One swap.' },
        { text: '**i = 1** (value 4): children 1 and 8; smaller 1 < 4, swap to index 3. There, children 3 and 5; smaller 3 < 4, swap to index 7, a leaf. `[9, 1, 2, 3, 8, 7, 6, 4, 5]`. Two swaps.' },
        { text: '**i = 0** (value 9): children 1 and 2; swap with 1 (index 1). Children 3 and 8; swap with 3 (index 3). Children 4 and 5; swap with 4 (index 7). `[1, 3, 2, 4, 8, 7, 6, 9, 5]`. Three swaps.', state: H([1, 3, 2, 4, 8, 7, 6, 9, 5], [0, 1, 3, 7]) },
        { text: '**Count.** 0 + 1 + 2 + 3 = 6 swaps, against a bound of the total height $Σ h = n − popcount(n) = 9 − 2 = 7$. The four leaves never moved. Pushing the same items one at a time would also give a heap (possibly a different one), but in the worst case each push can climb the whole height.' },
      ],
      takeaway: 'Heapify sifts down from the last non-leaf to the root. Only nodes near the root can move far, and there are few of them: the total is $O(n)$.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"A heap is a sorted array"', blocks: [
      { t: 'p', text: 'Only parents are ordered relative to their children. `[1, 3, 2]` is a heap but not sorted. `heap[1]` is **not** the second smallest; it is one of the two candidates (index 1 or 2). To get items in order, pop repeatedly.' },
    ] },
    { kind: 'mistake', title: 'Changing the list behind heapq\'s back', blocks: [
      { t: 'p', text: '`heap.append(x)`, `heap.sort(reverse=True)`, `heap[i] = y` or `heap.remove(x)` silently break the heap property, and later `heappop` calls return wrong values without any error. Use `heappush`/`heappop`, or call `heapify` again after editing.' },
    ] },
    { kind: 'mistake', title: 'Swapping with the wrong child in sift-down', blocks: [
      { t: 'p', text: 'Always swap with the **smaller** child (larger, in a max-heap). Swapping with the left child by default breaks `[5, 3, 1]`: the result `[3, 5, 1]` has 1 below 3.' },
    ] },
    { kind: 'mistake', title: 'Comparing payloads on ties', blocks: [
      { t: 'p', text: '`heappush(h, (2, {"id": 7}))` works until a second item has priority 2; then Python compares the dicts and raises `TypeError: \'<\' not supported`. Use `(priority, counter, payload)`.' },
    ] },
    { kind: 'mistake', title: 'Using a min-heap for top-k largest the wrong way round', blocks: [
      { t: 'p', text: 'To keep the $k$ **largest** items, use a **min**-heap of size $k$: its root is the smallest of the current top $k$, the one to evict. A max-heap of all $n$ items also works but costs $O(n)$ memory and $O(n + k log n)$ time.' },
    ] },
    { kind: 'edge-case', title: 'Empty heap, one item, duplicates', blocks: [
      { t: 'p', text: '`heappop([])` and `h[0]` on an empty list raise `IndexError`: check `if h:` first. In a hand-written pop, the one-item heap is special (the last element is the minimum itself). Duplicates are allowed and need no special handling.' },
    ] },
    { kind: 'edge-case', title: 'Negating values for a max-heap', blocks: [
      { t: 'p', text: 'Negation only works for numbers. For strings or tuples, wrap them in a class with a reversed `__lt__`, or (Python 3.14+) use the `_max` functions. Remember to negate back when reading the top.' },
    ] },
    { kind: 'interview-pitfall', title: 'Sorting when a heap suffices, or a heap when sorting suffices', blocks: [
      { t: 'p', text: 'For top-$k$ with small $k$, a heap of size $k$ gives $O(n log k)$ and $O(k)$ memory, and works on a stream. For $k$ close to $n$, or when all items are needed in order once, a single sort is simpler and faster. Say which you chose and why.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'top-k', note: 'A size-$k$ min-heap keeps the $k$ largest items seen so far; each new item costs $O(log k)$ ([Heap Patterns](#heap-patterns)).' },
    { pattern: 'k-way-merge', note: 'One heap entry per sorted input, keyed by its current head: merging $k$ lists, $k$-th smallest in a sorted matrix, smallest range covering $k$ lists.' },
    { pattern: 'two-heaps', note: 'A max-heap for the lower half and a min-heap for the upper half give a running median in $O(log n)$ per update.' },
    { pattern: 'greedy', note: 'Many greedy algorithms repeatedly take the best remaining option: scheduling, Huffman coding, last stone weight, reorganising strings. A heap makes "best remaining" $O(log n)$ ([Greedy](#greedy)).' },
    { pattern: 'shortest-path', note: 'Dijkstra\'s algorithm and Prim\'s MST algorithm are priority-queue loops, usually with lazy deletion ([Dijkstra\'s Algorithm](#dijkstra)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'heaps/is-min-heap', title: 'Is this array a min-heap?', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Given a list `a`, return `True` if it is a min-heap in the array layout (every element at index $i ≥ 1$ is at least the element at index $(i − 1) // 2$). The empty list is a heap.' }],
      examples: [
        { input: 'a = [1, 3, 2, 7, 4, 5, 6]', output: 'True' },
        { input: 'a = [1, 2, 3, 4, 0]', output: 'False', explanation: 'Index 4 (value 0) has parent index 1 (value 2).' },
        { input: 'a = [2, 2, 2]', output: 'True' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'The heap property is about parents and children only. How many parent-child pairs are there?',
        'Every index except 0 has exactly one parent.',
      ],
      bruteForce: {
        idea: 'For every element, walk up through all of its ancestors and check that each is no larger.',
        code: `def is_min_heap(a):
    for i in range(len(a)):
        j = i
        while j > 0:
            j = (j - 1) // 2
            if a[j] > a[i]:
                return False
    return True`,
        time: '$O(n log n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Compare each element with its parent only: $n − 1$ comparisons.',
        code: `def is_min_heap(a):
    return all(a[(i - 1) // 2] <= a[i] for i in range(1, len(a)))`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If every parent is at most its child, then by transitivity along the path every ancestor is at most every descendant, which is what the brute force checks. Conversely the brute force includes each parent-child pair. So the two conditions are equivalent, and checking the $n − 1$ parent-child pairs suffices.' },
      ],
      tests: [
        { input: 'is_min_heap([1, 3, 2, 7, 4, 5, 6])', expected: 'True' },
        { input: 'is_min_heap([1, 2, 3, 4, 0])', expected: 'False' },
        { input: 'is_min_heap([2, 2, 2])', expected: 'True' },
        { input: 'is_min_heap([])', expected: 'True' },
        { input: 'is_min_heap([5])', expected: 'True' },
        { input: 'is_min_heap([1, 3, 2, 0])', expected: 'False' },
      ],
    },
    {
      id: 'heaps/last-stone', title: 'Last stone weight', level: 'easy', patterns: ['greedy'],
      statement: [{ t: 'p', text: 'You have stones with positive integer weights. Repeatedly take the two heaviest stones $x ≤ y$ and smash them: if $x = y$ both are destroyed; otherwise the $x$ stone is destroyed and the $y$ stone now weighs $y − x$. Return the weight of the last remaining stone, or 0 if none remains.' }],
      examples: [
        { input: 'stones = [2, 7, 4, 1, 8, 1]', output: '1', explanation: 'Smash 8 and 7 → 1: [2, 4, 1, 1, 1]. Smash 4 and 2 → 2: [2, 1, 1, 1]. Smash 2 and 1 → 1: [1, 1, 1]. Smash 1 and 1: [1].' },
        { input: 'stones = [3, 3]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$1 ≤ stones[i] ≤ 1000$'],
      hints: [
        'Each round needs the two largest stones, and may add one new stone. Which structure gives the maximum repeatedly while items are added?',
        '`heapq` is a min-heap: store negative weights.',
      ],
      bruteForce: {
        idea: 'Sort the list every round and take the last two.',
        code: `def last_stone_weight(stones):
    stones = list(stones)
    while len(stones) > 1:
        stones.sort()
        y, x = stones.pop(), stones.pop()
        if y != x:
            stones.append(y - x)
    return stones[0] if stones else 0`,
        time: '$O(n² log n)$: up to $n − 1$ rounds, each sorting', space: '$O(n)$',
      },
      optimized: {
        idea: 'A max-heap (negated values): pop two, push the difference if non-zero.',
        code: `import heapq

def last_stone_weight(stones):
    heap = [-s for s in stones]
    heapq.heapify(heap)
    while len(heap) > 1:
        y = -heapq.heappop(heap)             # heaviest
        x = -heapq.heappop(heap)             # second heaviest
        if y != x:
            heapq.heappush(heap, -(y - x))
    return -heap[0] if heap else 0`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The process is fully determined by the rules: each round needs exactly the two largest current weights. The heap always contains exactly the current stones (negated), so its two pops return the two heaviest. Each round removes at least one stone, so there are at most $n − 1$ rounds of $O(log n)$ each, after an $O(n)$ heapify.' },
      ],
      tests: [
        { input: 'last_stone_weight([2, 7, 4, 1, 8, 1])', expected: '1' },
        { input: 'last_stone_weight([1])', expected: '1' },
        { input: 'last_stone_weight([3, 3])', expected: '0' },
        { input: 'last_stone_weight([10, 4])', expected: '6' },
        { input: 'last_stone_weight([9, 3, 2, 10])', expected: '0' },
      ],
    },
    {
      id: 'heaps/kth-largest', title: 'K-th largest element in an array', level: 'medium', patterns: ['top-k'],
      statement: [{ t: 'p', text: 'Return the $k$-th largest element of `nums` (in sorted order, counting duplicates: the 2nd largest of `[3, 3, 1]` is 3). Aim for better than sorting when $k$ is small.' }],
      examples: [
        { input: 'nums = [3, 2, 1, 5, 6, 4], k = 2', output: '5' },
        { input: 'nums = [3, 2, 3, 1, 2, 4, 5, 5, 6], k = 4', output: '4' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$−10⁴ ≤ nums[i] ≤ 10⁴$'],
      hints: [
        'Sorting works in $O(n log n)$. Do you need all $n$ in order?',
        'Keep only the $k$ largest seen so far. Which of them must you be able to evict quickly?',
        'A **min**-heap of size $k$: its root is the $k$-th largest so far. Push each number; if the size exceeds $k$, pop.',
      ],
      bruteForce: {
        idea: 'Sort descending and index.',
        code: `def find_kth_largest(nums, k):
    return sorted(nums, reverse=True)[k - 1]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'A size-$k$ min-heap of the largest items seen; the root is the answer.',
        code: `import heapq

def find_kth_largest(nums, k):
    heap = []
    for x in nums:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:
            heapq.heapreplace(heap, x)       # evict the smallest of the top k
    return heap[0]`,
        time: '$O(n log k)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing a prefix of `nums`, the heap holds the $k$ largest values of that prefix (as a multiset), or all of them if the prefix is shorter than $k$. A new $x$ that is not larger than the heap\'s minimum cannot be among the top $k$ (there are already $k$ values at least as large); otherwise it displaces the minimum, which is no longer in the top $k$. At the end the heap is the top $k$, and its minimum is the $k$-th largest. Each step costs $O(log k)$. (Quickselect gives $O(n)$ expected time: [Quick Sort and Quickselect](#quick-sort).)' },
      ],
      tests: [
        { input: 'find_kth_largest([3, 2, 1, 5, 6, 4], 2)', expected: '5' },
        { input: 'find_kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4)', expected: '4' },
        { input: 'find_kth_largest([1], 1)', expected: '1' },
        { input: 'find_kth_largest([-1, -1], 2)', expected: '-1' },
        { input: 'find_kth_largest([7, 6, 5, 4, 3, 2, 1], 7)', expected: '1' },
      ],
    },
    {
      id: 'heaps/window-max', title: 'Sliding window maximum with a heap', level: 'hard', patterns: ['sliding-window', 'top-k'],
      statement: [{ t: 'p', text: 'Given `nums` and a window size $k$, return the maximum of every window of $k$ consecutive elements, from left to right. Use a heap; the optimal $O(n)$ deque method comes in [Monotonic Queue](#monotonic-queue).' }],
      examples: [
        { input: 'nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3', output: '[3, 3, 5, 5, 6, 7]' },
        { input: 'nums = [9, 8, 7, 6], k = 2', output: '[9, 8, 7]' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$'],
      hints: [
        'A max-heap of the window would give the maximum, but removing the element that leaves the window is $O(k)$ in a heap.',
        'You do not need to remove it **now**: only when it is at the top and would give a wrong answer.',
        'Push `(-value, index)`. Before reading the top for the window ending at $i$, pop while the top\'s index is $≤ i − k$.',
      ],
      bruteForce: {
        idea: 'Take `max` of every window.',
        code: `def max_sliding_window(nums, k):
    return [max(nums[i:i + k]) for i in range(len(nums) - k + 1)]`,
        time: '$O(nk)$', space: '$O(k)$ per slice',
      },
      optimized: {
        idea: 'A max-heap of `(-value, index)` with lazy deletion of entries that fell out of the window.',
        code: `import heapq

def max_sliding_window(nums, k):
    heap, out = [], []
    for i, x in enumerate(nums):
        heapq.heappush(heap, (-x, i))
        if i >= k - 1:
            while heap[0][1] <= i - k:       # top has left the window
                heapq.heappop(heap)
            out.append(-heap[0][0])
    return out`,
        time: '$O(n log n)$', space: '$O(n)$ (stale entries may accumulate)',
      },
      whyItWorks: [
        { t: 'p', text: 'The heap contains every element of the current window plus possibly some stale ones (indices $≤ i − k$). After stale entries are popped from the top, the top is the maximum of everything in the heap and lies inside the window. Every element of the window is in the heap, so no window element is larger: the top is the window maximum. Stale entries below the top do no harm; they are removed whenever they surface. Each index is pushed once and popped at most once: $O(n log n)$ total.' },
      ],
      tests: [
        { input: 'max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3)', expected: '[3, 3, 5, 5, 6, 7]' },
        { input: 'max_sliding_window([1], 1)', expected: '[1]' },
        { input: 'max_sliding_window([9, 8, 7, 6], 2)', expected: '[9, 8, 7]' },
        { input: 'max_sliding_window([1, -1], 1)', expected: '[1, -1]' },
        { input: 'max_sliding_window([4, 4, 4, 1], 2)', expected: '[4, 4, 4]' },
      ],
    },
    {
      id: 'heaps/merge-k-sorted', title: 'Merge k sorted lists', level: 'interview', patterns: ['k-way-merge'],
      statement: [{ t: 'p', text: 'Given $k$ lists, each sorted in non-decreasing order, return one sorted list of all their elements. Let $N$ be the total number of elements. Aim for $O(N log k)$.' }],
      examples: [
        { input: 'lists = [[1, 4, 5], [1, 3, 4], [2, 6]]', output: '[1, 1, 2, 3, 4, 4, 5, 6]' },
        { input: 'lists = [[], [5]]', output: '[5]' },
      ],
      constraints: ['$0 ≤ k ≤ 10⁴$', '$0 ≤ N ≤ 10⁵$'],
      hints: [
        'Concatenating and sorting is $O(N log N)$ and ignores that the lists are sorted.',
        'The next output element is the smallest among the **current heads** of the $k$ lists. How do you get the smallest of $k$ candidates repeatedly, while the candidates change?',
        'A heap of `(value, list index, position)`: pop the smallest, output it, push the next element of the same list.',
      ],
      bruteForce: {
        idea: 'Concatenate everything and sort.',
        code: `def merge_k(lists):
    return sorted(x for lst in lists for x in lst)`,
        time: '$O(N log N)$', space: '$O(N)$',
      },
      optimized: {
        idea: 'A min-heap holding the current head of each non-empty list.',
        code: `import heapq

def merge_k(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)                      # O(k)
    out = []
    while heap:
        val, i, j = heapq.heappop(heap)
        out.append(val)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
    return out`,
        time: '$O(N log k)$ (plus $O(k)$ to build)', space: '$O(k)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the heap holds exactly the smallest not-yet-output element of each list that still has elements. Since each list is sorted, the smallest remaining element overall is the smallest head, which is the heap\'s top: popping it outputs elements in sorted order. Pushing the next element of the same list restores the invariant. Ties compare the list index next, so values are never the only key and equal values are fine. Each of the $N$ elements is pushed and popped once on a heap of size at most $k$: $O(N log k)$. In Python, `list(heapq.merge(*lists))` does the same lazily.' },
      ],
      tests: [
        { input: 'merge_k([[1, 4, 5], [1, 3, 4], [2, 6]])', expected: '[1, 1, 2, 3, 4, 4, 5, 6]' },
        { input: 'merge_k([])', expected: '[]' },
        { input: 'merge_k([[]])', expected: '[]' },
        { input: 'merge_k([[5], [1, 2], []])', expected: '[1, 2, 5]' },
        { input: 'merge_k([[1, 1], [1], [0, 2]])', expected: '[0, 1, 1, 1, 2]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-sorted', prompt: [{ t: 'p', text: 'The array of a min-heap is always sorted in increasing order.' }], answer: false,
        why: 'Only each parent is at most its children. `[1, 3, 2]` is a min-heap but not sorted.' },
      { type: 'short', id: 'kc-parent', prompt: [{ t: 'p', text: 'In a 0-indexed array heap, what is the index of the parent of index 9?' }], accept: ['4'],
        why: '$(9 − 1) // 2 = 4$. Check: the children of 4 are 9 and 10.' },
      { type: 'mcq', id: 'kc-max', prompt: [{ t: 'p', text: 'Where can the maximum of a min-heap with $n$ distinct values be?' }], options: [
        { text: 'At any leaf: indices $⌊n/2⌋$ to $n − 1$.', correct: true, why: 'It cannot have a child (the child would have to be larger), and every leaf position is possible.' },
        { text: 'At index $n − 1$.', correct: false, why: 'The last position is one possible leaf, but `[1, 5, 2]` has the maximum at index 1.' },
        { text: 'At index 1 or 2.', correct: false, why: 'Those are the candidates for the **second smallest**, not the maximum.' },
        { text: 'Anywhere except the root.', correct: false, why: 'An internal node has a child, which must be at least as large.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-heapify', prompt: [{ t: 'p', text: 'What is the worst-case time of bottom-up heapify on $n$ items?' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'The sum of the heights of all nodes is less than $n$, and each sift-down level costs $O(1)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is the naive bound ($n$ sift-downs of $O(log n)$), and the true cost of $n$ pushes on bad input. Most nodes are near the bottom and barely move.' },
        { text: '$Θ(log n)$', correct: false, why: 'Every non-leaf must at least be compared with its children: $Ω(n)$.' },
        { text: '$Θ(n²)$', correct: false, why: 'Each sift-down is at most the height, $O(log n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-start', prompt: [{ t: 'p', text: 'Why does bottom-up heapify process indices from $n // 2 − 1$ **down** to 0?' }], options: [
        { text: 'Sift-down at a node is only correct when both of its subtrees are already heaps, and those subtrees have larger indices.', correct: true, why: 'Leaves (indices $≥ n // 2$) are heaps by themselves; going downward in index processes children before parents.' },
        { text: 'Because the largest values are at the end.', correct: false, why: 'The input is arbitrary; heapify makes no assumption about where values are.' },
        { text: 'Going from 0 upward would be just as correct, only slower.', correct: false, why: 'Processing the root first with unsorted subtrees can leave violations below it: it is incorrect, not just slower.' },
        { text: 'To make it a stable algorithm.', correct: false, why: 'Heaps are not stable, and the order has nothing to do with stability.' },
      ] },
      { type: 'trace', id: 'trace-fused', prompt: [{ t: 'p', text: 'What does this print?' }], code: `import heapq
h = [2, 5, 9]
a = heapq.heappushpop(h, 1)
b = heapq.heapreplace(h, 1)
print(a, b, h)`, answer: '1 2 [1, 5, 9]',
        why: '`heappushpop` with 1 ≤ h[0] returns 1 at once and leaves h unchanged. `heapreplace` pops 2 first, then pushes 1, so it returns 2 and h becomes [1, 5, 9].' },
      { type: 'complexity', id: 'cx-topk', prompt: [{ t: 'p', text: 'You keep a min-heap of size $k$ while scanning $n$ numbers, to find the $k$ largest. What is the total time?' }], options: [
        { text: '$O(n log k)$', correct: true, why: 'Each of the $n$ numbers costs at most one push/replace on a heap of size $k$.' },
        { text: '$O(n log n)$', correct: false, why: 'The heap never exceeds $k$ items, so each operation is $O(log k)$.' },
        { text: '$O(k log n)$', correct: false, why: 'Every one of the $n$ numbers must be looked at.' },
        { text: '$O(n + k)$', correct: false, why: 'Heap operations are logarithmic, not constant, in the worst case.' },
      ] },
      { type: 'mcq', id: 'mcq-tiebreak', prompt: [{ t: 'p', text: 'Why can `heapq.heappush(h, (priority, task))` crash, and what fixes it?' }], options: [
        { text: 'When two priorities are equal, the tasks are compared, and uncomparable tasks raise `TypeError`. Push `(priority, counter, task)`.', correct: true, why: 'A unique counter decides every tie, so the task is never compared; it also gives first-in-first-out order among equal priorities.' },
        { text: '`heapq` does not accept tuples.', correct: false, why: 'Tuples are compared element by element and are the standard way to attach data.' },
        { text: 'Priorities must be integers.', correct: false, why: 'Any comparable priority works, including floats and strings.' },
        { text: 'Only when the heap is empty.', correct: false, why: 'Pushing onto an empty heap compares nothing.' },
      ] },
      { type: 'trace', id: 'trace-pop', prompt: [{ t: 'p', text: 'What does this print? (Pure-Python pop as in listing 2.)' }], code: `def pop(a):
    last = a.pop()
    if not a:
        return last
    top, a[0] = a[0], last
    i, n = 0, len(a)
    while True:
        s, l, r = i, 2 * i + 1, 2 * i + 2
        if l < n and a[l] < a[s]: s = l
        if r < n and a[r] < a[s]: s = r
        if s == i: break
        a[i], a[s] = a[s], a[i]
        i = s
    return top

h = [1, 4, 2, 6, 5, 3]
print(pop(h), h)`, answer: '1 [2, 4, 3, 6, 5]',
        why: 'The last value 3 moves to the root: [3, 4, 2, 6, 5]. Its smaller child is 2 (index 2): swap → [2, 4, 3, 6, 5]. Index 2 has no children (n = 5): stop.' },
      { type: 'mcq', id: 'mcq-vs-bst', prompt: [{ t: 'p', text: 'You need "insert" and "remove the minimum" only. Why prefer a binary heap over a balanced BST?' }], options: [
        { text: 'Same $O(log n)$ updates, but $O(1)$ peek, $O(n)$ build, and a plain array with no nodes or rebalancing.', correct: true, why: 'The heap does less work because it maintains a weaker order.' },
        { text: 'A heap has $O(1)$ insert and extract-min in the worst case.', correct: false, why: 'Both are $O(log n)$ in the worst case.' },
        { text: 'A heap can also find any key in $O(log n)$.', correct: false, why: 'Search in a heap is $O(n)$; that is what the BST is good at.' },
        { text: 'A BST cannot find the minimum.', correct: false, why: 'It can, in $O(log n)$ (leftmost node).' },
      ] },
      { type: 'mcq', id: 'mcq-height', prompt: [{ t: 'p', text: 'What is the height (in edges) of a binary heap with 1,000 items?' }], options: [
        { text: '9', correct: true, why: '$⌊log₂ 1000⌋ = 9$: levels 0–8 hold 511 items, level 9 holds the remaining 489.' },
        { text: '10', correct: false, why: 'That counts levels (nodes on the longest path), not edges.' },
        { text: '999', correct: false, why: 'A heap is always complete, never a chain.' },
        { text: 'It depends on the insertion order.', correct: false, why: 'Unlike a BST, a heap\'s shape depends only on $n$.' },
      ] },
      { type: 'complexity', id: 'cx-search', prompt: [{ t: 'p', text: 'What is the worst-case time to check whether a given value is in a min-heap of $n$ items?' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'The heap property only prunes subtrees whose root is larger than the value; in general you may have to look at everything.' },
        { text: '$Θ(log n)$', correct: false, why: 'That would need a search-tree order between siblings, which a heap does not have.' },
        { text: '$O(1)$', correct: false, why: 'Only the minimum is found in $O(1)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'A linear scan suffices.' },
      ] },
    ],
    conceptual: [
      { id: 'con-heapify', question: 'Explain bottom-up heapify, prove it is correct, and prove it runs in $O(n)$ time. Why are $n$ pushes slower in the worst case?',
        modelAnswer: [{ t: 'p', text: 'Place the items in the array in any order. For $i$ from $n // 2 − 1$ down to 0, sift down at $i$. Correctness: by induction on the processing order, when $i$ is processed both subtrees of $i$ are heaps (their non-leaf nodes have larger indices and were already processed; leaves are trivially heaps), and sift-down at a node whose subtrees are heaps produces a heap rooted at that node. After $i = 0$ the whole array is a heap. Time: sift-down at a node of height $h$ does at most $h$ swaps. At most $⌈n/2ʰ⁺¹⌉$ nodes have height $h$, so the total is $O(n Σ h/2ʰ) = O(2n) = O(n)$; exactly, the heights sum to $n − popcount(n) < n$. With pushes, an item placed at the bottom may climb the full height; on descending input (for a min-heap) every item becomes the new minimum and climbs to the root, and about half of the items are inserted when the height is already $≈ log₂ n − 1$, so the total is $Θ(n log n)$. The difference: heapify moves items **down**, and most items start near the bottom; pushes move items **up**, and most items start at the bottom.' }],
        rubric: ['Describes the loop order and sift-down.', 'Proves correctness from "both subtrees are heaps".', 'Bounds the total by the sum of heights and concludes $O(n)$.', 'Explains the $Θ(n log n)$ worst case of repeated pushes.'] },
      { id: 'con-pop', question: 'Why does pop move the **last** element to the root, and why does sift-down swap with the **smaller** child? Give a counterexample for each alternative.',
        modelAnswer: [{ t: 'p', text: 'The array must stay a complete tree, and the only position that can disappear without leaving a gap is the last one. Removing the root and repeatedly promoting the smaller child instead moves the hole down to some leaf, which is usually not the last slot: in [1, 3, 2, 4], the hole goes from index 0 to index 2 (2 moves up), leaving index 2 empty while index 3 is still occupied. The array no longer stores a complete tree, so the index formulas stop working. Moving the last element to the root keeps the shape and leaves one possible violation, at the root, which sift-down fixes. Sift-down must use the smaller child because that child becomes the parent of the other: in [5, 3, 1], swapping 5 with the left child 3 gives [3, 5, 1], where 3 is above 1, a violation; swapping with the smaller child 1 gives [1, 3, 5], correct.' }],
        rubric: ['Explains that removing the last slot keeps the complete shape.', 'Explains that only the root can violate the property after the move.', 'Smaller-child rule justified with a counterexample.', 'States the $O(log n)$ cost.'] },
    ],
    codingExercises: [
      { id: 'ex-children',
        prompt: [{ t: 'p', text: 'Write `parent(i)` (for $i ≥ 1$) and `children(i, n)` (the list of child indices of $i$ in a heap of $n$ items, in increasing order) for 0-based array heaps.' }],
        starterCode: `def parent(i):
    pass

def children(i, n):
    pass`,
        solution: `def parent(i):
    return (i - 1) // 2

def children(i, n):
    return [c for c in (2 * i + 1, 2 * i + 2) if c < n]`,
        tests: [
          { input: '[parent(i) for i in [1, 2, 5, 6, 9, 10]]', expected: '[0, 0, 2, 2, 4, 4]' },
          { input: 'children(0, 1)', expected: '[]' },
          { input: 'children(0, 2)', expected: '[1]' },
          { input: 'children(3, 10)', expected: '[7, 8]' },
          { input: 'children(4, 10)', expected: '[9]' },
        ] },
      { id: 'ex-heapify',
        prompt: [{ t: 'p', text: 'Write `heapify(a)`: rearrange the list `a` **in place** into a min-heap in $O(n)$ (bottom-up), without `heapq`. Return nothing.' }],
        starterCode: `def heapify(a):
    pass`,
        solution: `def heapify(a):
    n = len(a)
    for start in range(n // 2 - 1, -1, -1):
        i = start
        while True:
            s, l, r = i, 2 * i + 1, 2 * i + 2
            if l < n and a[l] < a[s]:
                s = l
            if r < n and a[r] < a[s]:
                s = r
            if s == i:
                break
            a[i], a[s] = a[s], a[i]
            i = s`,
        tests: [
          { input: '(lambda a: (heapify(a), a)[1])([9, 4, 7, 1, 8, 2, 6, 3, 5])', expected: '[1, 3, 2, 4, 8, 7, 6, 9, 5]' },
          { input: '(lambda a: (heapify(a), a)[1])([])', expected: '[]' },
          { input: '(lambda a: (heapify(a), all(a[(i - 1) // 2] <= a[i] for i in range(1, len(a))), sorted(a) == list(range(100)))[1:])([(k * 37) % 100 for k in range(100)])', expected: '(True, True)' },
          { input: '(lambda a: (heapify(a), a)[1])([3, 2, 1])', expected: '[1, 2, 3]' },
        ] },
      { id: 'ex-push-max',
        prompt: [{ t: 'p', text: 'Write `push_max(heap, x)` for a **max**-heap stored in a list (every parent at least its children): append `x` and sift it up. No `heapq`.' }],
        starterCode: `def push_max(heap, x):
    pass`,
        solution: `def push_max(heap, x):
    heap.append(x)
    i = len(heap) - 1
    while i > 0:
        p = (i - 1) // 2
        if heap[i] > heap[p]:
            heap[i], heap[p] = heap[p], heap[i]
            i = p
        else:
            break`,
        tests: [
          { input: '(lambda h: (push_max(h, 10), h)[1])([9, 5, 8, 1, 2])', expected: '[10, 5, 9, 1, 2, 8]' },
          { input: '(lambda h: (push_max(h, 3), h)[1])([])', expected: '[3]' },
          { input: '(lambda h: ([push_max(h, x) for x in [4, 1, 7, 3, 9, 2]], h[0], all(h[(i - 1) // 2] >= h[i] for i in range(1, len(h))))[1:])([])', expected: '(9, True)' },
        ] },
    ],
    masteryChallenge: {
      id: 'heaps/min-heap-class', title: 'Build a min-heap class from scratch', level: 'interview', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Implement `MinHeap` without `heapq`, storing the items in a list attribute `a` in the standard array layout:' },
        { t: 'list', items: [
          '`MinHeap(items=())` builds a heap from the given items in $O(n)$;',
          '`push(x)` in $O(log n)$; `pop()` removes and returns the minimum in $O(log n)$, raising `IndexError` when empty;',
          '`peek()` returns the minimum in $O(1)$ (`IndexError` when empty); `len(h)` gives the number of items.',
        ] },
      ],
      examples: [
        { input: 'h = MinHeap([5, 3, 8, 1]); h.push(0); [h.pop() for _ in range(5)]', output: '[0, 1, 3, 5, 8]' },
        { input: 'MinHeap().pop()', output: 'IndexError' },
      ],
      constraints: ['up to $10⁵$ operations', 'items are mutually comparable'],
      hints: [
        'Write `_sift_up(i)` and `_sift_down(i)` first; every method is a few lines around them.',
        'Pop: remember the root, move the last element to index 0, shrink, sift down. Watch the heap of size one.',
        'The constructor: copy the items, then sift down from index `len // 2 - 1` back to 0.',
      ],
      bruteForce: {
        idea: 'Keep `a` sorted with `bisect.insort` and pop from the front. A sorted list is a valid min-heap, but push and pop cost $O(n)$.',
        code: `import bisect

class MinHeap:
    def __init__(self, items=()):
        self.a = sorted(items)

    def __len__(self):
        return len(self.a)

    def peek(self):
        if not self.a:
            raise IndexError("peek from an empty heap")
        return self.a[0]

    def push(self, x):
        bisect.insort(self.a, x)

    def pop(self):
        if not self.a:
            raise IndexError("pop from an empty heap")
        return self.a.pop(0)`,
        time: '$O(n log n)$ build, $O(n)$ push and pop', space: '$O(n)$',
      },
      optimized: {
        idea: 'The binary heap of listing 2: append + sift-up, move-last-to-root + sift-down, bottom-up heapify.',
        code: `class MinHeap:
    def __init__(self, items=()):
        self.a = list(items)
        for i in range(len(self.a) // 2 - 1, -1, -1):
            self._sift_down(i)

    def __len__(self):
        return len(self.a)

    def peek(self):
        if not self.a:
            raise IndexError("peek from an empty heap")
        return self.a[0]

    def push(self, x):
        self.a.append(x)
        self._sift_up(len(self.a) - 1)

    def pop(self):
        if not self.a:
            raise IndexError("pop from an empty heap")
        last = self.a.pop()
        if not self.a:
            return last
        top, self.a[0] = self.a[0], last
        self._sift_down(0)
        return top

    def _sift_up(self, i):
        a = self.a
        while i > 0 and a[i] < a[(i - 1) // 2]:
            p = (i - 1) // 2
            a[i], a[p] = a[p], a[i]
            i = p

    def _sift_down(self, i):
        a, n = self.a, len(self.a)
        while True:
            s, l, r = i, 2 * i + 1, 2 * i + 2
            if l < n and a[l] < a[s]:
                s = l
            if r < n and a[r] < a[s]:
                s = r
            if s == i:
                return
            a[i], a[s] = a[s], a[i]
            i = s`,
        time: '$O(n)$ build, $O(log n)$ push and pop, $O(1)$ peek', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The array always represents a complete tree (push appends, pop removes the last slot). After each operation the heap property holds: push creates one possible violation, between the new item and its parent, which sift-up removes; pop creates one at the root, which sift-down removes (proofs in the deep dive). The constructor is bottom-up heapify, correct because each sift-down runs on a node whose subtrees are already heaps, and $O(n)$ because the node heights sum to less than $n$. The minimum is at index 0, so peek is $O(1)$.' },
      ],
      tests: [
        { input: '(lambda h: (h.push(0), [h.pop() for _ in range(len(h))])[1])(MinHeap([5, 3, 8, 1]))', expected: '[0, 1, 3, 5, 8]' },
        { input: '(lambda h: all(h.a[(i - 1) // 2] <= h.a[i] for i in range(1, len(h.a))))(MinHeap(range(50, 0, -1)))', expected: 'True' },
        { input: '(lambda h, xs: [h.push(x) for x in xs] and [h.pop() for _ in xs] == sorted(xs))(MinHeap(), [(i * 37) % 101 for i in range(101)])', expected: 'True' },
        { input: '(lambda h: (h.peek(), len(h)))(MinHeap([4, 4, 2]))', expected: '(2, 3)' },
        { input: '(lambda h: (h.pop(), len(h)))(MinHeap([7]))', expected: '(7, 0)' },
        { input: 'len(MinHeap())', expected: '0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Priority queue:** insert, peek at the minimum, extract the minimum. A **binary heap** does them in $O(log n)$, $O(1)$, $O(log n)$, and builds in $O(n)$.',
      '**Shape:** a complete binary tree stored level by level in an array. Parent $(i − 1) // 2$, children $2i + 1$, $2i + 2$; height $⌊log₂ n⌋$; leaves are the last $⌈n/2⌉$ slots.',
      '**Heap property (min-heap):** every parent $≤$ its children, hence the minimum at index 0. Siblings are unordered: a heap is neither sorted nor searchable.',
      '**Push:** append, sift up (swap with the parent while smaller). **Pop:** take the root, move the last element to the root, sift down (swap with the **smaller** child while larger).',
      '**Heapify** bottom-up: sift down from index $n // 2 − 1$ to 0. $O(n)$, because node heights sum to $n − popcount(n) < n$. $n$ pushes cost $Θ(n log n)$ in the worst case.',
      '**heapq:** min-heap on a list; negate for a max-heap; `(priority, counter, item)` to avoid comparing items; `heappushpop`/`heapreplace` fuse two operations; `nlargest`/`nsmallest` for small $k$; `merge` for sorted inputs.',
      '**Changing priorities:** lazy deletion (mark dead, skip when popped) or an indexed heap with a position map. [Advanced]',
      '**Patterns:** top-$k$ (size-$k$ heap), $k$-way merge (one head per list), two heaps (running median), greedy "best remaining", Dijkstra.',
    ],
    complexity: [
      { operation: 'peek', worst: '$O(1)$', why: 'Index 0.' },
      { operation: 'push / pop', worst: '$O(log n)$', why: 'One root-to-leaf path in a complete tree.' },
      { operation: 'heapify', worst: '$Θ(n)$', why: 'Sum of node heights $< n$.' },
      { operation: 'search / arbitrary remove', worst: '$Θ(n)$', why: 'No order between siblings.' },
      { operation: 'top-$k$ of $n$ / merge $k$ lists', worst: '$O(n log k)$ / $O(N log k)$', why: 'Heap of size $k$.' },
    ],
    templates: [
      { id: 'tpl-sift-down', title: 'Sift down (min-heap)', code: `def sift_down(a, i, n):
    while True:
        s, l, r = i, 2 * i + 1, 2 * i + 2
        if l < n and a[l] < a[s]:
            s = l
        if r < n and a[r] < a[s]:
            s = r
        if s == i:
            return
        a[i], a[s] = a[s], a[i]
        i = s` },
      { id: 'tpl-topk', title: 'k largest with a size-k min-heap', code: `heap = []
for x in nums:
    if len(heap) < k:
        heapq.heappush(heap, x)
    elif x > heap[0]:
        heapq.heapreplace(heap, x)
# heap holds the k largest; heap[0] is the k-th largest` },
      { id: 'tpl-merge', title: 'K-way merge', code: `heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
heapq.heapify(heap)
while heap:
    val, i, j = heapq.heappop(heap)
    out.append(val)
    if j + 1 < len(lists[i]):
        heapq.heappush(heap, (lists[i][j + 1], i, j + 1))` },
    ],
  },

  flashcards: [
    { id: 'fc-pq', front: 'Priority-queue operations and heap costs?', back: 'Insert $O(log n)$, peek $O(1)$, extract-min $O(log n)$, build $O(n)$.' },
    { id: 'fc-index', front: 'Parent and children of index i (0-based)?', back: 'Parent $(i − 1) // 2$; children $2i + 1$ and $2i + 2$.' },
    { id: 'fc-property', front: 'Min-heap property?', back: 'Every parent ≤ its children, so the minimum is at index 0. Siblings unordered.' },
    { id: 'fc-height', front: 'Height of a heap of n items?', back: '$⌊log₂ n⌋$: always complete, independent of insertion order.' },
    { id: 'fc-push', front: 'How does push work?', back: 'Append at the end, then sift up: swap with the parent while smaller.' },
    { id: 'fc-pop', front: 'How does pop work?', back: 'Save the root, move the last element to the root, sift down swapping with the smaller child.' },
    { id: 'fc-heapify', front: 'Bottom-up heapify cost and order?', back: 'Sift down from $n // 2 − 1$ to 0; $Θ(n)$ because heights sum to less than $n$.' },
    { id: 'fc-pushes', front: 'Cost of building by n pushes?', back: '$Θ(n log n)$ worst case (descending input climbs to the root each time).' },
    { id: 'fc-leaves', front: 'Where are the leaves?', back: 'Indices $⌊n/2⌋$ … $n − 1$, about half the heap. The maximum of a min-heap is one of them.' },
    { id: 'fc-maxheap', front: 'Max-heap with heapq?', back: 'Push negated numbers and negate when popping (Python 3.14 also has `heappush_max` etc.).' },
    { id: 'fc-tiebreak', front: 'Priorities with uncomparable data?', back: '`(priority, counter, item)` so ties never compare the items.' },
    { id: 'fc-topk', front: 'k largest of n?', back: 'Size-$k$ **min**-heap; replace the root when a bigger item arrives. $O(n log k)$.' },
    { id: 'fc-lazy', front: 'Decrease-key with heapq?', back: 'Lazy deletion: push a new entry, mark the old one dead, skip dead entries on pop.' },
  ],
};
