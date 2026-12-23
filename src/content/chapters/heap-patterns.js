// Chapter 45 · Heap Patterns: Top-K, K-Way Merge, Two Heaps. Data only (schema v1).
// Chapter 26 (heaps) built the binary heap, heapify in O(n) and the heapq API, and solved the k-th
// largest, merge k sorted lists and window maximum once each. This chapter does not re-teach the heap:
// it turns "repeatedly take the best of a changing set" into four reusable patterns with proofs:
// top-k (size-k heap, with chapter 33's quickselect and chapter 35's buckets as alternatives, and
// top-k after counting), k-way merge (and best-first enumeration of implicit sorted lists), two heaps
// (running median, sliding-window median with lazy deletion [Advanced]) and scheduling / "best
// available" greedy (event simulation, IPO). All numbers quoted were measured in CPython 3.13.

// A heap drawn as a tree: node i has children 2i + 1 and 2i + 2 (same helper as chapter 26).
const H = (a, highlight = []) => ({ kind: 'tree', root: 'i0', highlight: highlight.map((i) => 'i' + i), nodes: a.map((v, i) => {
  const l = 2 * i + 1, r = 2 * i + 2;
  const node = { id: 'i' + i, label: String(v) };
  if (l < a.length) node.children = ['i' + l, r < a.length ? 'i' + r : null];
  return node;
}) });
const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

export default {
  schemaVersion: 1,
  id: 'heap-patterns',

  // A — objectives
  objectives: [
    'Recognise the signal for a heap: **repeatedly take the best item of a set that keeps changing**, and map a problem to one of four patterns: top-k, k-way merge, two heaps, or "best available" scheduling.',
    'Find the $k$ largest items with a **size-k min-heap** in $O(n log k)$ time and $O(k)$ space, prove its invariant, and choose correctly between it, sorting, heapify-and-pop, `heapq.nlargest`, quickselect and bucket counting.',
    'Solve **top-k after counting** (most frequent values) and get tie-breaking right, including why a size-k heap needs the tie-break **reversed**.',
    'Merge $k$ sorted sequences in $O(N log k)$ with a heap of heads, prove why the smallest remaining item is always a head, and extend the idea to **best-first enumeration** of implicit sorted lists (k smallest pair sums, k-th smallest in a sorted matrix).',
    'Maintain a **running median** with two heaps, state the two invariants (order and size) and prove the median is read from the tops; handle deletions with **lazy deletion**. [Advanced]',
    'Use a heap to drive a **simulation or greedy** that keeps choosing the best available option (CPU scheduling, IPO), and know when the greedy choice still needs a proof (chapter 47).',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    heaps: 'You need the heapq API (`heappush`, `heappop`, `heapify`, `heapreplace`, `heappushpop`, `nlargest`, `nsmallest`), the costs $O(log n)$ push/pop and $O(1)$ peek at `h[0]`, heapify in $O(n)$ (node heights sum to $n − popcount(n)$), negation for a max-heap, and `(priority, counter, item)` tuples so items are never compared.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A hospital emergency room does not treat patients in arrival order, and it does not sort the whole waiting room every time someone new walks in. It keeps answering one question: **who is the most urgent person waiting right now?** New patients arrive, treated ones leave, and the question is asked again. A heap is the data structure for exactly that question: the best item is at the top in $O(1)$, and adding or removing costs $O(log n)$.' },
    { t: 'p', text: 'Most heap interview problems are one of four shapes. **Top-k:** keep only the $k$ best seen so far, so the weakest of them is the one to evict. **K-way merge:** the next item of a merged order is the smallest of $k$ fronts. **Two heaps:** the median sits where a "lower half" heap meets an "upper half" heap. **Best available:** a simulation or greedy repeatedly takes the best option that is currently allowed. Each pattern is a few lines of `heapq`; the skill is seeing which one fits, keeping the heap small, and proving the invariant that makes the top the right answer.' },
    { t: 'predict', prompt: 'You want the 10 largest of $10⁶$ numbers. Which heap should you keep, and how big does it get?', accept: ['min-heap', 'a min-heap of size 10', 'min heap', 'min-heap of size 10', 'min heap of size 10', 'size 10 min-heap'], placeholder: 'kind and size', explain: 'A **min-heap of size 10**. It holds the 10 largest seen so far, and its top is the **weakest** of them: the one a new, larger number should replace. Measured in CPython: 0.063 s, against 0.54 s for sorting everything.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'signal', title: 'When a heap is the right tool', label: 'essential',
      blocks: [
        { t: 'p', text: 'A heap answers "what is the minimum (or maximum) **right now**?" while items are added and removed. It does **not** keep the items sorted: siblings are unordered, so you cannot list the items in order, search for one, or read the median without extra structure ([Heaps](#heaps)). That limit is also its strength: maintaining only a partial order is why push and pop cost $O(log n)$ while keeping a sorted list costs $O(n)$ per insertion.' },
        { t: 'table', head: ['signal in the problem', 'pattern', 'heap holds', 'cost'], rows: [
          ['"$k$ largest / smallest / most frequent / closest"', 'top-k', 'the best $k$ so far, weakest on top', '$O(n log k)$ time, $O(k)$ space'],
          ['"merge $k$ sorted lists / streams", "$k$-th smallest across sorted rows"', 'k-way merge', 'one front item per sequence', '$O(N log k)$ for $N$ items'],
          ['"median of a stream", "balance two halves"', 'two heaps', 'lower half (max-heap) and upper half (min-heap)', '$O(log n)$ per insert, $O(1)$ per median'],
          ['"always process the most urgent / cheapest / most profitable available"', 'best available (scheduling, greedy)', 'the options currently allowed', '$O(log n)$ per decision'],
        ] },
        { t: 'p', text: '**When not to use one.** If you need the whole order once, sort ($O(n log n)$, and Python\'s sort runs in C). If you need the $k$-th item once and all data is in memory, quickselect is expected $O(n)$ ([Quick Sort and Quickselect](#quick-sort)). If you need arbitrary deletions, ordered iteration or range queries, use a balanced BST or a sorted container ([Red-Black Trees](#red-black-trees)). If priorities are small integers, an array of buckets beats a heap ([Counting, Radix and Bucket Sort](#linear-time-sorts)).' },
      ],
    },
    {
      id: 'top-k', title: 'Top-k: a size-k heap of the best so far', label: 'essential',
      blocks: [
        { t: 'p', text: 'To find the $k$ **largest** items, scan once and keep the $k$ largest seen so far in a **min-heap**. The heap\'s top is the smallest of the current top $k$: the weakest member, and the only one a newcomer can displace. A new item $x$ enters only if $x >$ `heap[0]`, by replacing the top (`heapreplace`, one sift-down). The heap never holds more than $k$ items (listing 1).' },
        { t: 'callout', tone: 'proof', title: 'Invariant: the heap holds the k largest items seen so far', blocks: [
          { t: 'p', text: '**Initialization.** After heapifying `a[0..k − 1]`, the heap holds all $k$ items seen, which are trivially the $k$ largest of them.' },
          { t: 'p', text: '**Maintenance.** Suppose the heap holds a multiset $T$ of the $k$ largest of `a[0..i − 1]`, with minimum $m$ = `heap[0]`, and the next item is $x$. The $k$ largest of `a[0..i]` are drawn from $T ∪ {x}$ (any item outside $T$ is $≤ m$, and $T$ already has $k$ items at least that large). If $x ≤ m$, then $T$ is still a valid top $k$ (ties with $m$ can be kept either way: the values are the same). If $x > m$, then $m$ is the unique smallest of the $k + 1$ candidates in value, so the top $k$ are $T − {m} + {x}$: exactly what `heapreplace` produces.' },
          { t: 'p', text: '**Termination.** After the last item, the heap holds the $k$ largest of the whole array. Sorting those $k$ costs $O(k log k)$. ∎' },
        ] },
        { t: 'p', text: '**Why a min-heap for the largest.** It is the most common confusion in this pattern. A max-heap of everything works too (heapify all $n$, pop $k$ times), but it costs $O(n)$ memory and $O(n + k log n)$ time and cannot run on a stream. The size-$k$ min-heap keeps $O(k)$ memory, so it works on data that never fits in memory, and it is the only choice when items arrive one at a time and you are asked for the current top $k$ after each (practice problem 1). Mirror rule: for the $k$ **smallest**, keep a size-$k$ **max**-heap (negate the keys).' },
        { t: 'p', text: '**Cost.** Worst case $O(k + (n − k) log k)$: on ascending input every item replaces the top. On input in random order it is much better: item $i + 1$ enters only if it is among the $k$ largest of the first $i + 1$, which happens with probability $k/(i + 1)$, so the expected number of replacements is about $k · ln(n/k)$. Measured for $n = 10⁶$: 121 replacements for $k = 10$ (formula 115) and 6,803 for $k = 1000$ (formula 6,908). The scan is then $O(n)$ comparisons plus $O(k log(n/k) log k)$ heap work.' },
        { t: 'table', head: ['method', 'time', 'extra space', '$k = 10$', '$k = 1000$', '$k = 10⁵$'], rows: [
          ['sort everything, take $k$', '$O(n log n)$', '$O(n)$', '0.54 s', '0.49 s', '0.54 s'],
          ['size-$k$ min-heap (listing 1)', '$O(n log k)$', '$O(k)$', '0.063 s', '0.073 s', '0.45 s'],
          ['`heapq.nlargest(k, a)`', '$O(n log k)$', '$O(k)$', '0.044 s', '0.051 s', '1.03 s'],
          ['heapify all, pop $k$', '$O(n + k log n)$', '$O(n)$', '0.17 s', '0.20 s', '0.59 s'],
          ['quickselect, then sort the $k$', '$O(n + k log k)$ expected', '$O(n)$ (list version)', '0.14 s', '0.17 s', '0.48 s'],
        ], caption: 'Measured on $10⁶$ random floats in CPython 3.13. `nlargest` is the size-$k$ heap written in C, so it wins for small $k$; for $k$ near $n/10$ it is slower than a plain sort (it decorates items to keep the result stable), and the heap\'s $log k$ factor stops being small. Heapify-and-pop includes building a negated copy for the max-heap.' },
        { t: 'p', text: '**Choosing.** Small $k$, or a stream: a size-$k$ heap (`nlargest` / `nsmallest` in Python). $k$ a large fraction of $n$: just sort. Only the $k$-th value, everything in memory, and a guaranteed $O(n)$ expected bound wanted: quickselect ([Quick Sort and Quickselect](#quick-sort); its worst case is $Θ(n²)$ unless the pivot is randomised). Priorities that are small integers, such as frequencies up to $n$: bucket them in $O(n)$ ([Counting, Radix and Bucket Sort](#linear-time-sorts) solved top-$k$ frequent that way).' },
      ],
    },
    {
      id: 'counting', title: 'Top-k after counting, and tie-breaks', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many top-$k$ questions rank **groups**, not items: "the $k$ most frequent words", "the $k$ users with the most purchases". First aggregate with a hash map in $O(n)$ ([Hash Map Patterns](#hash-map-patterns)), then run top-$k$ over the $m$ distinct keys in $O(m log k)$. The ranking usually has a tie-break ("equal counts: alphabetical order"), and the simplest correct code encodes the whole ranking in one key and asks for the smallest $k$ (listing 2): `nsmallest(k, count, key=lambda v: (-count[v], v))`.' },
        { t: 'p', text: '**The reversed tie-break.** Writing the size-$k$ heap by hand, the top must be the **weakest** of the current $k$, the one to evict. For "most frequent, then smallest value", the weakest is the one with the **fewest** occurrences and, among those, the **largest** value. So the heap key is `(count, -value)`, not `(count, value)`:' },
        { t: 'code', lang: 'python', code: `import heapq
from collections import Counter

nums, k = [3, 3, 1, 1, 2, 2, 5], 2
count = Counter(nums)
heap = []                                  # size-k min-heap; top = weakest of the current k
for v, c in count.items():
    heapq.heappush(heap, (c, -v))          # fewer first; among equal counts, larger value first
    if len(heap) > k:
        heapq.heappop(heap)                # evict the weakest
print(sorted((-c, -nv) for c, nv in heap))   # [(-2, 1), (-2, 2)]` },
        { t: 'p', text: 'With `(c, v)` instead, the ties 1, 2, 3 (each twice) would evict the **smallest** value first and keep 2 and 3: wrong. Strings cannot be negated; either use `nsmallest` with a key, or wrap the string in a tiny class whose `__lt__` is reversed. The ranking key and the eviction key are mirror images, and getting one of them backwards passes every test without ties.' },
        { t: 'p', text: '`Counter.most_common(k)` calls `heapq.nlargest` on the counts, and among equal counts it keeps first-seen order, which is rarely the tie-break an interviewer asks for. Use it only when ties do not matter.' },
      ],
    },
    {
      id: 'k-way', title: 'K-way merge: the next item is always a front', label: 'essential',
      blocks: [
        { t: 'p', text: 'To merge $k$ sorted sequences with $N$ items in total, keep a min-heap holding the **front** (smallest unconsumed item) of each sequence. Pop the smallest front, output it, and push the next item of the sequence it came from (listing 3). [Heaps](#heaps) introduced this; here is why it is correct and what else it does.' },
        { t: 'callout', tone: 'proof', title: 'Why the smallest remaining item is in the heap', blocks: [
          { t: 'p', text: '**Invariant:** the heap holds exactly one entry for each sequence that still has unconsumed items, namely its front, and the output so far is the sorted list of all consumed items, each $≤$ every unconsumed item.' },
          { t: 'p', text: 'Every unconsumed item $y$ of sequence $i$ satisfies $y ≥$ front of $i$, because the sequence is sorted. So the smallest unconsumed item overall is the smallest front, which is `heap[0]`. Appending it keeps the output sorted and keeps "consumed ≤ unconsumed". Replacing it by its successor in sequence $i$ restores "one front per non-empty sequence". When the heap is empty, every item has been output in sorted order. ∎' },
        ] },
        { t: 'p', text: '**Cost.** Each of the $N$ items is pushed and popped once, on a heap of at most $k$ entries: $O(N log k)$ time and $O(k)$ extra space (plus the output). Compare: concatenating and sorting is $O(N log N)$ in the comparison model; merging pairs round by round is also $O(N log k)$ ([Merge Sort](#merge-sort)); merging one list after another into a growing result is $O(Nk)$.' },
        { t: 'p', text: '**The tuple trick.** Entries are `(value, i, j)`: the value, the sequence index and the position. When two values tie, Python compares the next field, the integer `i`, instead of whatever comes after it. With linked-list nodes or dicts as payload, comparing them raises `TypeError`, so the index is not optional. It also makes every entry distinct, because two entries never share `i`.' },
        { t: 'callout', tone: 'note', title: 'Theory against practice', blocks: [
          { t: 'p', text: 'Measured on $N = 10⁶$ floats in CPython: for $k = 10$ lists, listing 3 took 0.92 s, `heapq.merge` 0.71 s, and `sorted` on the concatenation **0.20 s**; for $k = 1000$: 1.47 s, 1.71 s and 0.36 s. Timsort detects the $k$ sorted runs and merges them in C, so in memory the "naive" sort wins by a factor of 4 or more (the same data shuffled took 0.69–0.76 s). The heap merge earns its place when the sequences are **streams** or files too large to hold (external sorting), when only the first $m$ outputs are needed ($O(k + m log k)$), or when the sequences are implicit and generated on demand (next section).' },
        ] },
      ],
    },
    {
      id: 'frontier', title: 'Best-first enumeration of implicit sorted lists', label: 'essential',
      blocks: [
        { t: 'p', text: 'Sometimes the sorted sequences are never written down. In an $n × n$ matrix whose rows and columns are sorted, each **row** is a sorted list, so the $k$-th smallest entry is the $k$-th output of a $k$-way merge of the rows (listing 5). For two sorted arrays, the pair sums $nums1[i] + nums2[j]$ form $n₁$ sorted lists, one per $i$, so the $k$ smallest pair sums are the first $k$ outputs of merging them (practice problem 3). Only the fronts ever exist, so the cost depends on $k$, not on the $n₁ · n₂$ candidates.' },
        { t: 'p', text: 'The general form is **best-first enumeration**: start from the smallest candidate, and when a candidate is popped, push its **successors**, the candidates that can only be larger. The popped order is sorted as long as every candidate has a predecessor that is no larger and is pushed before it, because then the smallest remaining candidate is always on the frontier (the same argument as the merge proof). Two rules keep it correct:' },
        { t: 'list', items: [
          '**Each candidate gets exactly one parent**, or it is pushed twice. In the matrix, pushing both the right and the lower neighbour reaches cell $(1, 1)$ from $(0, 1)$ and from $(1, 0)$; either keep a `seen` set, or seed the whole first column and only ever move right (listing 5).',
          '**Seed only what can matter.** The $k$-th smallest is in the first $k$ rows, so seed $min(n, k)$ rows: $O(k log min(n, k))$ in total.',
        ] },
        { t: 'p', text: 'Dijkstra\'s algorithm ([Dijkstra\'s Algorithm](#dijkstra)) is best-first enumeration of the vertices by distance, and "ugly numbers" or "the $k$-th smallest sum of a sorted-rows matrix" are the same frontier idea. For the sorted-matrix question, [Binary Search on the Answer](#binary-search-on-answer) gives a second method: count the entries $≤ x$ in $O(n)$ along the staircase, and binary search on $x$.' },
      ],
    },
    {
      id: 'two-heaps', title: 'Two heaps: the running median', label: 'essential',
      blocks: [
        { t: 'p', text: 'To report the median after every insertion, split the items into a **lower half** in a max-heap `low` (stored negated) and an **upper half** in a min-heap `high`. The median sits at the boundary, so it is read from the two tops (listing 4).' },
        { t: 'list', items: [
          '**Order invariant:** every item of `low` is $≤$ every item of `high`, that is, $max(low) ≤ min(high)$.',
          '**Size invariant:** $len(low) = len(high)$ or $len(low) = len(high) + 1$.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the tops give the median', blocks: [
          { t: 'p', text: 'Let $n$ items be stored. By the order invariant, sorting all items puts the items of `low` first, then those of `high`. By the size invariant, `low` holds the first $⌈n/2⌉$ positions of that sorted order. If $n$ is odd, the median is position $⌈n/2⌉$, the largest of `low`: `-low[0]`. If $n$ is even, the two middle positions are the last of `low` and the first of `high`, so the median is their average. ∎' },
          { t: 'p', text: '**Insertion keeps both invariants.** Put $x$ into `low` if $x ≤ max(low)$, else into `high`: either way the order invariant still holds, because $x$ joins the side whose boundary it does not cross. The sizes may now differ by 2 (or `high` may be bigger by 1); moving the top of the oversized heap to the other side fixes that, and moving a **top** keeps the order invariant, because the largest of `low` is $≤$ everything in `high` (and symmetrically). Three heap operations: $O(log n)$.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Balancing sizes alone is not enough', blocks: [
          { t: 'p', text: 'A tempting shortcut is "push each new item into the smaller heap". On the stream 3, 1, 2: 3 goes to `low`, 1 to `high`, 2 to `low`. Now `low` = {3, 2}, `high` = {1}, and the reported median is $max(low) = 3$, but the true median of 1, 2, 3 is 2. The order invariant broke when 1 went into `high` below 3. The comparison with the top before choosing a side is what keeps the halves halves.' },
        ] },
        { t: 'p', text: '**Alternatives.** `bisect.insort` into a sorted list is $O(n)$ per insertion (memory shifting): measured 1.58 s for $10⁵$ insertions with a median after each, and 12.4 s for $3 × 10⁵$, against 0.115 s and 0.37 s for two heaps. An order-statistic tree or a sorted container gives $O(log n)$ insertion **and** deletion of arbitrary items; with heaps, deletions need the lazy technique below. If values are bounded small integers, a counting array with a moving pointer is even simpler.' },
        { t: 'p', text: 'The same two-heap split answers "the $p$-th percentile" (size ratio $p : 1 − p$ instead of $1 : 1$) and any problem that keeps "the best half" apart from "the rest", such as IPO (practice problem 6), where one structure holds projects not yet affordable and a heap holds the affordable ones.' },
      ],
    },
    {
      id: 'scheduling', title: 'Best available: simulations and greedy choices', label: 'essential',
      blocks: [
        { t: 'p', text: 'A heap is the engine of any process that repeatedly picks "the best option currently allowed". The pattern has two parts: a **sorted list of arrivals** (tasks by release time, projects by required capital, meetings by start) and a **heap of what is available**. Advance time (or capital), move every newly allowed item from the list into the heap, then take the top.' },
        { t: 'list', items: [
          '**Single-threaded CPU** (listing 6): tasks arrive over time; when idle, the CPU takes the available task with the shortest processing time. Sort by arrival, heap by `(processing time, index)`, and jump the clock forward when nothing is available.',
          '**Meeting rooms:** a min-heap of end times answers "is some room free when this meeting starts?" in $O(log n)$ ([Intervals](#intervals)).',
          '**IPO** (practice problem 6): with capital $w$, take the most profitable affordable project, $k$ times. The heap holds affordable profits.',
          '**Reorganize a string** (practice problem 4): always place the most frequent letter that differs from the previous one.',
          '**Huffman coding / connecting ropes:** repeatedly combine the two cheapest ([Greedy Algorithms](#greedy)).',
        ] },
        { t: 'p', text: '**The heap does not make the choice correct.** It only makes it fast. "Take the most profitable affordable project" is optimal for IPO, but "take the shortest available task" does not minimise every objective, and "use the largest coin first" fails for some coin systems. Each heap greedy needs its own argument; the practice problems include one each, and [Greedy Algorithms and Their Proofs](#greedy) teaches the proof techniques (exchange arguments, staying ahead) in general.' },
        { t: 'p', text: '**Simulation cost.** Each item enters and leaves the heap once: $O(n log n)$ including the initial sort. The clock jump matters: stepping time one unit at a time would cost $O(T)$ for a time horizon $T$ that can be $10⁹$.' },
      ],
    },
    {
      id: 'lazy', title: 'Deleting from the middle: lazy deletion', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A heap can only remove its top. When an item must leave from somewhere inside (it slid out of a window, a task was cancelled), mark it **dead** and leave it in place; whenever a dead item reaches the top, pop and discard it. [Heaps](#heaps) introduced the idea; with two heaps, three extra rules keep the median correct (mastery challenge, sliding-window median):' },
        { t: 'list', items: [
          '**Count live items per heap yourself.** `len(low)` includes dead entries, so balancing by `len` is wrong; keep live counters and update them when an item is marked dead.',
          '**Keep both tops live.** After every change, pop dead entries from both tops, so `low[0]` and `high[0]` are always real window items and can be used to decide sides and read the median.',
          '**Make entries distinct.** Store `(value, index)`, not bare values. With duplicates, "is the dead 5 in `low` or in `high`?" has no answer for bare values; with indices it is decided exactly by comparing `(value, index)` with the top of `low`.',
        ] },
        { t: 'p', text: 'Dead entries can pile up below the tops, so the heaps may hold $O(n)$ entries rather than $O(k)$, and each operation costs $O(log n)$: $O(n log n)$ for the whole scan. A balanced BST or sorted container keeps exactly $k$ items with $O(log k)$ deletions, at the cost of a structure Python does not ship.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: H([5, 12, 11]), caption: 'The size-3 min-heap after scanning `[3, 1, 5, 12, 2, 11]` (worked example 1). The top 5 is the weakest of the three largest: any later item must beat 5 to get in. The `heap` visualizer is a Stage 4 item, so this chapter uses static figures.' },
    { diagram: A(['1 · 4 · 7', '2 · 5', '0 · 3 · 8 · 9'], [2], {}), caption: 'K-way merge: three sorted lists. The heap holds one front from each, `(1, 0, 0)`, `(2, 1, 0)` and `(0, 2, 0)`; the smallest front, 0 from list 2 (highlighted), is output first and replaced by 3.' },
    { diagram: A(['low: 3 · 1', 'high: 5 · 15'], [0, 1], {}), caption: 'Two heaps after the stream 5, 15, 1, 3: `low` = {1, 3} (max 3) and `high` = {5, 15} (min 5). Sizes are equal, so the median is $(3 + 5)/2 = 4.0$.' },
    { diagram: { kind: 'grid', cells: [[3, 5, 7], [9, 11, 13], [13, 15, 17]], highlight: [[0, 0], [0, 1], [0, 2]] }, caption: 'The pair sums of `nums1 = [1, 7, 11]` and `nums2 = [2, 4, 6]`: row $i$, column $j$ holds $nums1[i] + nums2[j]$. Every row and column is sorted, so a frontier that starts at column 0 of each row pops 3, 5, 7 (highlighted) for $k = 3$ without building the grid.' },
  ],

  // F — code
  code: [
    {
      id: 'top-k', title: 'The k largest with a size-k min-heap',
      code: `import heapq

def top_k_largest(a, k):
    """The k largest items of a, largest first (0 <= k <= len(a))."""
    if k == 0:
        return []
    heap = a[:k]                       # a min-heap of the best k seen so far
    heapq.heapify(heap)                # O(k)
    for x in a[k:]:
        if x > heap[0]:                # beats the weakest of the current top k
            heapq.heapreplace(heap, x) # pop the weakest, push x: one sift-down, O(log k)
    return sorted(heap, reverse=True)  # O(k log k)

print(top_k_largest([3, 1, 5, 12, 2, 11], 3))   # [12, 11, 5]
print(top_k_largest([7, 7, 7], 2))              # [7, 7]
print(top_k_largest([4, -1], 0))                # []`,
      walkthrough: [
        { lines: [5, 6], text: 'With $k = 0$ there is no top to compare with (`heap[0]` would fail), so return early.' },
        { lines: [7, 8], text: 'The first $k$ items are the top $k$ of what has been seen: heapify them in $O(k)$.' },
        { lines: [9, 11], text: 'The invariant from section D: the heap holds the $k$ largest so far, and its top is the weakest of them. Only an item larger than the top changes the answer. `heapreplace` pops and pushes in one sift-down; `heappushpop(heap, x)` would also work and skips the `if`.' },
        { lines: [12, 12], text: 'The heap is not sorted, so sort the $k$ survivors at the end.' },
      ],
      tests: [
        { input: 'top_k_largest([5, -2, 9, 0, 9, 3], 4)', expected: '[9, 9, 5, 3]' },
        { input: 'top_k_largest([1], 1)', expected: '[1]' },
        { input: 'top_k_largest([1, 2, 3, 4, 5], 5)', expected: '[5, 4, 3, 2, 1]' },
      ],
    },
    {
      id: 'top-k-frequent', title: 'Top k after counting, with a tie-break',
      code: `from collections import Counter
import heapq

def top_k_frequent(nums, k):
    """The k most frequent values; among equal counts, smaller values first."""
    count = Counter(nums)                       # O(n): value -> occurrences
    # rank by (-count, value): the smallest key is the most frequent, then the smallest value
    return heapq.nsmallest(k, count, key=lambda v: (-count[v], v))   # O(m log k), m distinct

print(top_k_frequent([1, 1, 1, 2, 2, 3], 2))   # [1, 2]
print(top_k_frequent([4, 4, 5, 5, 6], 2))      # [4, 5]
print(top_k_frequent([9], 1))                  # [9]`,
      walkthrough: [
        { lines: [6, 6], text: 'Aggregate first: the ranking is over distinct values, not over the $n$ items.' },
        { lines: [7, 8], text: 'One key encodes the whole ranking, so "most frequent" becomes "smallest key" and ties need no special code. `nsmallest` runs a size-$k$ heap internally, with the eviction order reversed for you.' },
      ],
      tests: [
        { input: 'top_k_frequent([3, 3, 1, 1, 2, 2, 5], 2)', expected: '[1, 2]' },
        { input: 'top_k_frequent([7, 8, 8, 9, 9, 9], 3)', expected: '[9, 8, 7]' },
      ],
    },
    {
      id: 'merge-k', title: 'K-way merge with a heap of fronts',
      code: `import heapq

def merge_k(lists):
    """Merge k sorted lists into one sorted list."""
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)                    # one front per non-empty list: O(k)
    out = []
    while heap:
        value, i, j = heap[0]              # the smallest unconsumed item
        out.append(value)
        if j + 1 < len(lists[i]):
            heapq.heapreplace(heap, (lists[i][j + 1], i, j + 1))   # its successor
        else:
            heapq.heappop(heap)            # list i is used up
    return out

print(merge_k([[1, 4, 7], [2, 5], [0, 3, 8, 9], []]))   # [0, 1, 2, 3, 4, 5, 7, 8, 9]
print(merge_k([[2, 2], [2]]))                          # [2, 2, 2]`,
      walkthrough: [
        { lines: [5, 6], text: 'Entries are `(value, list index, position)`. Empty lists contribute nothing. The index breaks ties between equal values, so payloads are never compared.' },
        { lines: [9, 10], text: 'By the invariant, the top is the smallest item not yet output.' },
        { lines: [11, 14], text: 'Replace the front by its successor in the same list (one sift-down), or drop the list when it is exhausted. The heap never holds more than $k$ entries.' },
      ],
      tests: [
        { input: 'merge_k([])', expected: '[]' },
        { input: 'merge_k([[], []])', expected: '[]' },
        { input: 'merge_k([[-3, 10], [-5, 0, 0], [7]])', expected: '[-5, -3, 0, 0, 7, 10]' },
      ],
    },
    {
      id: 'median', title: 'Running median with two heaps',
      code: `import heapq

class MedianFinder:
    """Running median. low: max-heap (negated) of the smaller half; high: min-heap of the larger."""
    def __init__(self):
        self.low = []     # stores -x, so -low[0] is the largest of the smaller half
        self.high = []

    def add(self, x):
        if self.low and x > -self.low[0]:
            heapq.heappush(self.high, x)
        else:
            heapq.heappush(self.low, -x)
        # restore the size invariant: len(low) == len(high) or len(high) + 1
        if len(self.low) > len(self.high) + 1:
            heapq.heappush(self.high, -heapq.heappop(self.low))
        elif len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):     # at least one item has been added
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2

m = MedianFinder()
out = []
for x in [5, 15, 1, 3, 8]:
    m.add(x)
    out.append(m.median())
print(out)   # [5, 10.0, 5, 4.0, 5]`,
      walkthrough: [
        { lines: [5, 7], text: 'Python has only min-heaps, so the lower half stores negated values: its smallest stored number is the largest real one.' },
        { lines: [10, 13], text: 'The order invariant: $x$ goes to the side whose boundary it does not cross. The very first item goes to `low`.' },
        { lines: [14, 18], text: 'The size invariant: move one **top** across if a side is too big. Moving a top cannot break the order invariant (section D\'s proof).' },
        { lines: [20, 23], text: 'Odd count: the top of `low`. Even count: the average of the two tops (a float, as Python\'s `/` always gives).' },
      ],
      tests: [
        { input: '(lambda m: (m.add(2), m.add(2), m.add(2), m.median())[-1])(MedianFinder())', expected: '2' },
        { input: '(lambda m: [(m.add(x), m.median())[1] for x in [-1, -2, -3, -4]])(MedianFinder())', expected: '[-1, -1.5, -2, -2.5]' },
        { input: '(lambda m: [(m.add(x), m.median())[1] for x in [3, 1, 2]])(MedianFinder())', expected: '[3, 2.0, 2]' },
      ],
    },
    {
      id: 'kth-matrix', title: 'K-th smallest in a sorted matrix (best-first enumeration)',
      code: `import heapq

def kth_smallest(matrix, k):
    """k-th smallest (1-based) in an n x n matrix whose rows and columns are sorted."""
    n = len(matrix)
    heap = [(matrix[r][0], r, 0) for r in range(min(n, k))]   # column 0 of the first k rows
    heapq.heapify(heap)
    for _ in range(k - 1):                 # discard the k - 1 smallest
        _, r, c = heapq.heappop(heap)
        if c + 1 < n:
            heapq.heappush(heap, (matrix[r][c + 1], r, c + 1))   # only ever move right
    return heap[0][0]

M = [[1, 5, 9], [10, 11, 13], [12, 13, 15]]
print(kth_smallest(M, 8))   # 13
print(kth_smallest(M, 1))   # 1`,
      walkthrough: [
        { lines: [6, 7], text: 'Each row is a sorted list; this is a $k$-way merge of the rows. For a row $r ≥ k$, the $k$ first-column entries above it are no larger than its own first entry (column 0 is sorted), which is its smallest; so row $r$ cannot hold a value smaller than the $k$-th smallest. Seed at most $k$ rows.' },
        { lines: [8, 11], text: 'Popping $k − 1$ times consumes the $k − 1$ smallest in order. Each cell has exactly one parent (its left neighbour), so nothing is pushed twice and no `seen` set is needed.' },
        { lines: [12, 12], text: 'The top is now the $k$-th smallest. Cost $O(k log min(n, k))$; the column order of the matrix is not even used.' },
      ],
      tests: [
        { input: 'kth_smallest([[-5]], 1)', expected: '-5' },
        { input: 'kth_smallest([[1, 2], [1, 3]], 2)', expected: '1' },
        { input: 'kth_smallest([[1, 2], [1, 3]], 4)', expected: '3' },
      ],
    },
    {
      id: 'cpu', title: 'Best available: a single-threaded CPU',
      code: `import heapq

def cpu_order(tasks):
    """tasks[i] = (enqueue_time, processing_time). When idle, the CPU takes the available
    task with the shortest processing time (ties: smaller index) and runs it to the end.
    Return the order in which the task indices are processed."""
    order = sorted(range(len(tasks)), key=lambda i: tasks[i][0])   # by arrival
    ready = []                       # (processing_time, index) of tasks that have arrived
    now, j, out = 0, 0, []
    while len(out) < len(tasks):
        if not ready and now < tasks[order[j]][0]:
            now = tasks[order[j]][0]                # idle: jump to the next arrival
        while j < len(order) and tasks[order[j]][0] <= now:
            i = order[j]
            heapq.heappush(ready, (tasks[i][1], i))
            j += 1
        p, i = heapq.heappop(ready)
        now += p
        out.append(i)
    return out

print(cpu_order([(1, 2), (2, 4), (3, 2), (4, 1)]))             # [0, 2, 3, 1]
print(cpu_order([(7, 10), (7, 12), (7, 5), (7, 4), (7, 2)]))   # [4, 3, 2, 0, 1]`,
      walkthrough: [
        { lines: [7, 9], text: 'The two parts of the pattern: arrivals sorted once, and a heap of what is available now. The tuple puts the tie-break (smaller index) into the key.' },
        { lines: [11, 12], text: 'If nothing is available, jump the clock to the next arrival instead of ticking one unit at a time. When `ready` is empty some task is still unprocessed, so `order[j]` exists.' },
        { lines: [13, 16], text: 'Move every task that has arrived by `now` into the heap. Each task is pushed once: $O(n log n)$ in total.' },
        { lines: [17, 19], text: 'Run the best available task to completion; the clock advances by its processing time.' },
      ],
      tests: [
        { input: 'cpu_order([(5, 2)])', expected: '[0]' },
        { input: 'cpu_order([(1, 5), (1, 5), (2, 1)])', expected: '[0, 2, 1]' },
        { input: 'cpu_order([(10, 1), (1, 1)])', expected: '[1, 0]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'top-$k$ with a size-$k$ heap', best: '$O(n)$', average: '$O(n + k log k · log(n/k))$ (random order)', worst: '$O(n log k)$', space: '$O(k)$', why: 'One comparison with the top per item; a replacement costs $O(log k)$. Ascending input replaces every time; random order replaces about $k · ln(n/k)$ times (measured 121 for $k = 10$, $n = 10⁶$). Plus $O(k log k)$ to sort the result.' },
      { operation: 'heapify all, pop $k$', worst: '$O(n + k log n)$', space: '$O(n)$', why: 'Heapify is $O(n)$ because the sift-down work is bounded by the sum of node heights, $n − popcount(n) < n$ ([Heaps](#heaps)); each pop is $O(log n)$.' },
      { operation: 'quickselect for the $k$-th', average: '$O(n)$ expected', worst: '$O(n²)$', space: '$O(1)$ in place', why: 'Each partition keeps one side; random pivots shrink it geometrically in expectation ([Quick Sort and Quickselect](#quick-sort)).' },
      { operation: 'top-$k$ after counting', worst: '$O(n + m log k)$', space: '$O(m)$', why: '$O(n)$ expected to count into $m$ distinct keys, then a size-$k$ heap over the keys.' },
      { operation: 'k-way merge of $N$ items', worst: '$O(N log k)$', space: '$O(k)$ + output', why: 'Every item is pushed and popped once on a heap of at most $k$ fronts. The first $m$ outputs alone cost $O(k + m log k)$.' },
      { operation: '$k$-th smallest by best-first enumeration', worst: '$O(k log min(n, k))$', space: '$O(min(n, k))$', why: '$k − 1$ pops and at most $k − 1$ pushes on a frontier seeded with $min(n, k)$ entries; each pop adds at most one entry.' },
      { operation: 'running median: add / read', worst: '$O(log n)$ / $O(1)$', space: '$O(n)$', why: 'At most three heap operations per insertion; the median is one or two tops.' },
      { operation: 'sliding-window median (lazy deletion)', worst: '$O(n log n)$', space: '$O(n)$', why: 'Each index is pushed once and popped at most once (live or dead), plus $O(1)$ amortized rebalancing moves per step; dead entries can keep a heap at $O(n)$ size.' },
      { operation: 'best-available simulation', worst: '$O(n log n)$', space: '$O(n)$', why: 'Sort arrivals once; each item enters and leaves the heap once; the clock jumps instead of ticking.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Constant factors decide more here than in most chapters, because `sorted` and `heapq.nlargest` run in C while a hand-written heap loop runs Python bytecode. On $10⁶$ random floats: `nlargest(10)` 0.044 s, a hand-written size-$k$ heap 0.063 s, sorting 0.54 s; but for $k = 10⁵$, `nlargest` took 1.03 s, slower than sorting. Merging $10⁶$ items from $k = 10$ sorted lists took 0.20 s with `sorted` on the concatenation (Timsort finds the runs) and 0.71–0.92 s with a heap. Two heaps beat `insort` by $13×$ at $10⁵$ items and $34×$ at $3 × 10⁵$, as the $O(log n)$ against $O(n)$ per insertion predicts. Use the heap when the asymptotics require it (streams, small $k$, large $n$, lazy output) and the library call when it already does the work.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Top 3 of six numbers with a size-3 heap', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on `[3, 1, 5, 12, 2, 11]` with $k = 3$ and show the heap after each step.' }],
      steps: [
        { text: 'Heapify the first three, `[3, 1, 5]`: the smallest, 1, rises to the top. Heap `[1, 3, 5]`: the top 3 so far, weakest on top.', state: H([1, 3, 5], [0]) },
        { text: '12 > 1: `heapreplace` puts 12 at the root and sifts it down past the smaller child 3. Heap `[3, 12, 5]`; 1 is gone for good.', state: H([3, 12, 5], [0]) },
        { text: '2 ≤ 3: skipped. It cannot be among the top 3, because three items (3, 5, 12) are already larger.', state: H([3, 12, 5], [0]) },
        { text: '11 > 3: replace the root with 11 and sift down past the smaller child 5. Heap `[5, 12, 11]`.', state: H([5, 12, 11], [0]) },
        { text: 'Sort the survivors descending: `[12, 11, 5]`. Two replacements, one skip, and the heap never held more than 3 items.' },
      ],
      takeaway: 'For the k largest, the top of a size-k min-heap is the bar a newcomer must clear.',
    },
    {
      title: 'Merging three sorted lists', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 3 on `[[1, 4, 7], [2, 5], [0, 3, 8, 9]]` for the first five outputs.' }],
      steps: [
        { text: 'Fronts: `(1, 0, 0)`, `(2, 1, 0)`, `(0, 2, 0)`. The top is `(0, 2, 0)`: output **0**, replace it with `(3, 2, 1)`.', state: A(['1 · 4 · 7', '2 · 5', '0 · 3 · 8 · 9'], [2]) },
        { text: 'Fronts 1, 2, 3. Output **1** (list 0), push `(4, 0, 1)`. Fronts 2, 3, 4.', state: A(['1 · 4 · 7', '2 · 5', '0 · 3 · 8 · 9'], [0]) },
        { text: 'Output **2** (list 1), push `(5, 1, 1)`. Fronts 3, 4, 5. Output **3** (list 2), push `(8, 2, 2)`. Fronts 4, 5, 8.' },
        { text: 'Output **4** (list 0), push `(7, 0, 2)`. Fronts 5, 7, 8. Every output was the smallest front, and every unconsumed item sits behind a front no larger than it.' },
        { text: 'Continuing: 5 (list 1 is now empty and leaves the heap), 7 (list 0 empty), 8, 9. Nine items, nine pops, heap size never above 3: $O(N log k)$.' },
      ],
      takeaway: 'The next item of the merged order is always one of the k fronts, so a heap of k entries is enough.',
    },
    {
      title: 'A running median, step by step', level: 'medium',
      problem: [{ t: 'p', text: 'Feed 5, 15, 1, 3, 8 into listing 4 and report the median after each.' }],
      steps: [
        { text: '5: `low` is empty, so 5 goes to `low`. Sizes 1/0. Median: top of `low` = **5**.', state: A(['low: 5', 'high: —']) },
        { text: '15 > max(low) = 5: into `high`. Sizes 1/1. Median $(5 + 15)/2$ = **10.0**.', state: A(['low: 5', 'high: 15']) },
        { text: '1 ≤ 5: into `low`. Sizes 2/1 (allowed). Median: **5**.', state: A(['low: 5 · 1', 'high: 15']) },
        { text: '3 ≤ 5: into `low`. Sizes 3/1: too big, so move the top of `low` (5) into `high`. `low` = {3, 1}, `high` = {5, 15}. Median $(3 + 5)/2$ = **4.0**.', state: A(['low: 3 · 1', 'high: 5 · 15'], [0, 1]) },
        { text: '8 > 3: into `high`. Sizes 2/3: move the top of `high` (5) into `low`. `low` = {5, 3, 1}, `high` = {8, 15}. Median **5**. Check: sorted 1, 3, 5, 8, 15 has middle 5.', state: A(['low: 5 · 3 · 1', 'high: 8 · 15'], [0]) },
      ],
      takeaway: 'Compare with the top to pick a side (order), then move one top to fix the sizes; the median is always at the tops.',
    },
    {
      title: 'The k smallest pair sums without building all pairs', level: 'hard',
      problem: [{ t: 'p', text: '`nums1 = [1, 7, 11]`, `nums2 = [2, 4, 6]`, $k = 3$. Find the three pairs with the smallest sums using a frontier (practice problem 3).' }],
      steps: [
        { text: 'Row $i$ of the sum grid is the sorted list $nums1[i] + nums2[0], nums1[i] + nums2[1], …$. Seed each row\'s first entry: `(3, 0, 0)`, `(9, 1, 0)`, `(13, 2, 0)`.', state: { kind: 'grid', cells: [[3, 5, 7], [9, 11, 13], [13, 15, 17]], highlight: [[0, 0], [1, 0], [2, 0]] } },
        { text: 'Pop `(3, 0, 0)`: pair **(1, 2)**. Push its right neighbour `(5, 0, 1)`. Frontier 5, 9, 13.', state: { kind: 'grid', cells: [[3, 5, 7], [9, 11, 13], [13, 15, 17]], highlight: [[0, 1], [1, 0], [2, 0]] } },
        { text: 'Pop `(5, 0, 1)`: pair **(1, 4)**. Push `(7, 0, 2)`. Frontier 7, 9, 13.' },
        { text: 'Pop `(7, 0, 2)`: pair **(1, 6)**. Done after $k = 3$ pops. Only 5 of the 9 sums were ever computed; for $n₁ = n₂ = 10⁵$ and $k = 10$ that is about 20 sums instead of $10¹⁰$.' },
        { text: 'Why it is right: every cell\'s left neighbour is no larger and is pushed before it, so the smallest unpopped cell is always on the frontier: the merge proof again.' },
      ],
      takeaway: 'Implicit sorted lists: push only fronts and successors, and the cost depends on k, not on the number of candidates.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"The k largest need a max-heap"', blocks: [
      { t: 'p', text: 'A max-heap of all $n$ items works but uses $O(n)$ memory and cannot run on a stream. The size-$k$ heap for the $k$ largest is a **min**-heap, because the item to evict is the smallest of the current top $k$. For the $k$ smallest, keep a size-$k$ max-heap.' },
    ] },
    { kind: 'mistake', title: 'Tuples that compare their payloads', blocks: [
      { t: 'p', text: '`heappush(h, (node.val, node))` works until two values tie; then Python compares the nodes and raises `TypeError: \'<\' not supported`. Put a unique integer (the list index, or a counter) before the payload: `(node.val, i, node)`. Tests without duplicates will not catch this.' },
    ] },
    { kind: 'mistake', title: 'Tie-breaks in the wrong direction', blocks: [
      { t: 'p', text: 'In a hand-written size-$k$ heap, the key orders items from **weakest** to strongest, the reverse of the ranking. "Most frequent, then smallest value" needs the heap key `(count, -value)`. With `(count, value)`, ties evict the wrong items. Prefer `nsmallest(k, items, key=ranking)`, which states the ranking directly.' },
    ] },
    { kind: 'mistake', title: 'Mixing signs in the max-heap', blocks: [
      { t: 'p', text: 'The lower half stores $−x$. Every read must negate (`-low[0]`), every push must negate (`heappush(low, -x)`), and moving an item between the heaps negates once. A missing minus sign still gives plausible-looking medians on small tests; test with negative numbers and with a stream whose median moves both ways.' },
    ] },
    { kind: 'mistake', title: 'Two heaps balanced by size only', blocks: [
      { t: 'p', text: '"Push into the smaller heap" breaks the order invariant: on 3, 1, 2 it reports 3 instead of 2 (section D). Decide the side by comparing with `-low[0]`, then rebalance by moving a top.' },
    ] },
    { kind: 'edge-case', title: 'Edges to test', blocks: [
      { t: 'list', items: [
        '$k = 0$ (reading `heap[0]` fails) and $k = n$ (everything is kept).',
        'Empty lists in a $k$-way merge: skip them when seeding.',
        'Duplicates: equal values in the top $k$, equal fronts in a merge (the index breaks the tie), equal values entering and leaving a window (lazy deletion must use indices).',
        'An even count for the median: the average is a float, `(3 + 5) / 2 == 4.0`.',
        'Idle time in a simulation: no task is available, so jump the clock.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying what k and n are', blocks: [
      { t: 'p', text: 'State the costs in both parameters: "$O(n log k)$ time and $O(k)$ space, against $O(n log n)$ for sorting", and say why it matters (a stream, or $k ≪ n$). Then mention the alternatives an interviewer may push for: quickselect for expected $O(n)$ if the data is in memory and order does not matter, and buckets when the keys are small integers. Saying "heapq is a min-heap, so I negate for the max side" up front prevents half the bugs above.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'top-k', note: 'The $k$ largest, smallest, most frequent or closest: a size-$k$ heap whose top is the weakest member. Signals: "$k$" in the question, a stream, or $k ≪ n$.' },
    { pattern: 'k-way-merge', note: 'Merging $k$ sorted sequences, or enumerating implicit sorted lists (pair sums, sorted-matrix rows) in order: a heap of fronts plus successors.' },
    { pattern: 'two-heaps', note: 'A running median or percentile, or any split into "the best part" and "the rest" with a boundary that moves.' },
    { pattern: 'hash-counting', note: 'Top-$k$ after counting: aggregate with a map, then rank the keys ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'greedy', note: 'A heap supplies "the best available option" to a greedy or simulation (CPU scheduling, IPO, reorganize string); the choice itself still needs a proof ([Greedy](#greedy)).' },
    { pattern: 'intervals', note: 'A min-heap of end times counts the rooms needed for meetings and finds the earliest free room ([Intervals](#intervals)).' },
    { pattern: 'binary-search-answer', note: 'The $k$-th smallest in a sorted matrix or of pair distances can also be found by binary searching the value and counting ([Binary Search on the Answer](#binary-search-on-answer)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'heap-patterns/kth-largest-stream', title: 'K-th largest element in a stream', level: 'beginner', patterns: ['top-k'],
      statement: [{ t: 'p', text: 'Design `KthLargest(k, nums)`, where `nums` are the first items of a stream, with a method `add(val)` that adds `val` to the stream and returns the $k$-th largest item so far (counting duplicates). After every `add` the stream holds at least $k$ items.' }],
      examples: [
        { input: 'KthLargest(3, [4, 5, 8, 2]); add(3), add(5), add(10), add(9), add(4)', output: '4, 5, 5, 8, 8', explanation: 'After add(3) the stream is 2, 3, 4, 5, 8: the third largest is 4.' },
      ],
      constraints: ['$1 ≤ k ≤ 10⁴$', '$0 ≤ len(nums) ≤ 10⁴$', 'up to $10⁴$ calls to `add`'],
      hints: [
        'Sorting after every `add` is $O(n log n)$ per call.',
        'Only the $k$ largest items so far can ever be the answer. Which of them is the answer?',
        'Keep a size-$k$ min-heap: its top is the $k$-th largest. A new value enters only if it beats the top (or the heap is not full yet).',
      ],
      bruteForce: {
        idea: 'Store everything; sort on every call.',
        code: `class KthLargest:
    def __init__(self, k, nums):
        self.k = k
        self.nums = list(nums)

    def add(self, val):
        self.nums.append(val)
        return sorted(self.nums, reverse=True)[self.k - 1]`,
        time: '$O(n log n)$ per `add`', space: '$O(n)$',
      },
      optimized: {
        idea: 'A min-heap of the $k$ largest so far; its top is the answer.',
        code: `import heapq

class KthLargest:
    def __init__(self, k, nums):
        self.k = k
        self.heap = list(nums)
        heapq.heapify(self.heap)                # O(n)
        while len(self.heap) > k:
            heapq.heappop(self.heap)            # keep only the k largest

    def add(self, val):
        if len(self.heap) < self.k:
            heapq.heappush(self.heap, val)
        elif val > self.heap[0]:
            heapq.heapreplace(self.heap, val)
        return self.heap[0]`,
        time: '$O(n + (n − k) log n)$ to build, $O(log k)$ per `add`', space: '$O(k)$ after construction',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the heap holds $min(k, L)$ largest items, where $L$ is the number of items seen so far, of the stream. The constructor establishes it by popping the smallest until $k$ remain. In `add`, a heap with fewer than $k$ items keeps everything; a full heap admits `val` only if it beats the current smallest member, exactly as in section D\'s proof. When the heap holds the $k$ largest, the smallest of them, `heap[0]`, is by definition the $k$-th largest.' },
      ],
      tests: [
        { input: '(lambda o: [o.add(v) for v in [3, 5, 10, 9, 4]])(KthLargest(3, [4, 5, 8, 2]))', expected: '[4, 5, 5, 8, 8]' },
        { input: '(lambda o: [o.add(v) for v in [-3, -2, -4, 0, 4]])(KthLargest(1, []))', expected: '[-3, -2, -2, 0, 4]' },
        { input: '(lambda o: [o.add(v) for v in [0, 0]])(KthLargest(2, [0]))', expected: '[0, 0]' },
      ],
    },
    {
      id: 'heap-patterns/k-weakest-rows', title: 'The k weakest rows in a matrix', level: 'easy', patterns: ['top-k', 'binary-search'],
      statement: [{ t: 'p', text: 'Each row of the binary matrix `mat` has all its 1s (soldiers) before its 0s. Row $i$ is **weaker** than row $j$ if it has fewer soldiers, or the same number and $i < j$. Return the indices of the $k$ weakest rows, weakest first.' }],
      examples: [
        { input: 'mat = [[1,1,0,0,0],[1,1,1,1,0],[1,0,0,0,0],[1,1,0,0,0],[1,1,1,1,1]], k = 3', output: '[2, 0, 3]', explanation: 'Soldier counts 2, 4, 1, 2, 5; rows 0 and 3 tie at 2, and 0 comes first.' },
      ],
      constraints: ['$m$ rows, $n$ columns, $2 ≤ n, m ≤ 100$', '$1 ≤ k ≤ m$'],
      hints: [
        'Counting soldiers by summing a row is $O(n)$; the 1s-then-0s shape allows a binary search for the first 0.',
        'The ranking key is `(soldiers, index)`. For the $k$ smallest keys, which heap of size $k$ do you keep?',
        'A max-heap of size $k$ (negate both fields): its top is the strongest of the current $k$ weakest, the one to evict.',
      ],
      bruteForce: {
        idea: 'Count every row by summing, sort all rows by `(count, index)`, take $k$.',
        code: `def k_weakest_rows(mat, k):
    return sorted(range(len(mat)), key=lambda i: (sum(mat[i]), i))[:k]`,
        time: '$O(mn + m log m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Binary search each row for its first 0; keep a size-$k$ max-heap of `(count, index)`.',
        code: `import heapq

def soldiers(row):
    lo, hi = 0, len(row)             # first index holding 0 (half-open boundary search)
    while lo < hi:
        mid = (lo + hi) // 2
        if row[mid] == 0:
            hi = mid
        else:
            lo = mid + 1
    return lo

def k_weakest_rows(mat, k):
    heap = []                        # max-heap of the k weakest so far, as (-soldiers, -index)
    for i, row in enumerate(mat):
        heapq.heappush(heap, (-soldiers(row), -i))
        if len(heap) > k:
            heapq.heappop(heap)      # drop the strongest of the k + 1
    return [-i for _, i in sorted(heap, reverse=True)]`,
        time: '$O(m log n + m log k)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Counting.** Each row is non-increasing (1s then 0s), so "`row[mid] == 0`" is false then true along the row; the boundary search of [Linear and Binary Search](#binary-search) returns the first 0, which equals the number of 1s.' },
        { t: 'p', text: '**Selecting.** Negating both fields turns Python\'s min-heap into a max-heap on `(soldiers, index)`. After each push-then-pop, the heap holds the $k$ smallest keys seen (mirror of the top-$k$ invariant: the popped item is the largest key among $k + 1$, so it cannot be among the $k$ smallest). Keys are distinct because indices are, so ties are resolved exactly as specified. Sorting the negated tuples in descending order lists the smallest real keys first.' },
      ],
      tests: [
        { input: 'k_weakest_rows([[1,1,0,0,0],[1,1,1,1,0],[1,0,0,0,0],[1,1,0,0,0],[1,1,1,1,1]], 3)', expected: '[2, 0, 3]' },
        { input: 'k_weakest_rows([[1,0,0,0],[1,1,1,1],[1,0,0,0],[1,0,0,0]], 2)', expected: '[0, 2]' },
        { input: 'k_weakest_rows([[0, 0], [1, 1], [0, 0]], 3)', expected: '[0, 2, 1]' },
      ],
    },
    {
      id: 'heap-patterns/k-smallest-pairs', title: 'K pairs with the smallest sums', level: 'medium', patterns: ['k-way-merge', 'top-k'],
      statement: [{ t: 'p', text: '`nums1` and `nums2` are sorted in non-decreasing order. A pair takes one item from each, by index $(i, j)$. Return the $k$ pairs `[nums1[i], nums2[j]]` with the smallest sums, ordered by sum and, for equal sums, by $i$ and then $j$. If there are fewer than $k$ pairs, return them all.' }],
      examples: [
        { input: 'nums1 = [1, 7, 11], nums2 = [2, 4, 6], k = 3', output: '[[1, 2], [1, 4], [1, 6]]' },
        { input: 'nums1 = [1, 1, 2], nums2 = [1, 2, 3], k = 2', output: '[[1, 1], [1, 1]]', explanation: 'Sum 2 from $(0, 0)$ and from $(1, 0)$.' },
      ],
      constraints: ['$1 ≤ n₁, n₂ ≤ 10⁵$', '$1 ≤ k ≤ 10⁴$', '$−10⁹ ≤$ items $≤ 10⁹$'],
      hints: [
        'All $n₁ n₂$ pairs is up to $10¹⁰$: too many to build.',
        'Fix $i$: the sums $nums1[i] + nums2[j]$ for $j = 0, 1, …$ are sorted. You have $n₁$ sorted lists.',
        'Merge them lazily: seed `(sum, i, 0)` for the first $min(n₁, k)$ values of $i$; after popping $(i, j)$, push $(i, j + 1)$.',
      ],
      bruteForce: {
        idea: 'Build every pair, sort by `(sum, i, j)`, take $k$.',
        code: `def k_smallest_pairs(nums1, nums2, k):
    keyed = sorted((a + b, i, j) for i, a in enumerate(nums1) for j, b in enumerate(nums2))
    return [[nums1[i], nums2[j]] for _, i, j in keyed[:k]]`,
        time: '$O(n₁ n₂ log(n₁ n₂))$', space: '$O(n₁ n₂)$',
      },
      optimized: {
        idea: 'K-way merge of the $n₁$ implicit rows, seeded with column 0.',
        code: `import heapq

def k_smallest_pairs(nums1, nums2, k):
    heap = [(a + nums2[0], i, 0) for i, a in enumerate(nums1[:k])]   # rows beyond k cannot matter
    heapq.heapify(heap)
    out = []
    while heap and len(out) < k:
        _, i, j = heapq.heappop(heap)
        out.append([nums1[i], nums2[j]])
        if j + 1 < len(nums2):
            heapq.heappush(heap, (nums1[i] + nums2[j + 1], i, j + 1))
    return out`,
        time: '$O(k log min(n₁, k))$', space: '$O(min(n₁, k))$',
      },
      whyItWorks: [
        { t: 'p', text: '**Order.** Give each pair the key $(nums1[i] + nums2[j], i, j)$. For $j ≥ 1$, the pair $(i, j − 1)$ has a key no larger (its sum is $≤$ because `nums2` is sorted, and on a tie its $j$ is smaller), and it is the only way $(i, j)$ enters the heap. **Invariant:** every unpopped pair is either in the heap or has an unpopped predecessor chain leading to a heap entry with a smaller key. So the smallest unpopped key is in the heap, and pops come out in exactly the required order. Each pair is pushed at most once (one parent), so there are no duplicates.' },
        { t: 'p', text: '**Seeding only $k$ rows.** For $i ≥ k$, the pairs $(0, 0), …, (k − 1, 0)$ all have keys smaller than $(i, 0)$ (sums no larger because `nums1` is sorted, smaller $i$ on ties), and $(i, 0)$ is the smallest key in row $i$. So no pair of row $i$ is among the first $k$. **Cost:** at most $k$ pops and $k$ pushes on a heap of at most $min(n₁, k) + k$ entries.' },
      ],
      tests: [
        { input: 'k_smallest_pairs([1, 7, 11], [2, 4, 6], 3)', expected: '[[1, 2], [1, 4], [1, 6]]' },
        { input: 'k_smallest_pairs([1, 1, 2], [1, 2, 3], 2)', expected: '[[1, 1], [1, 1]]' },
        { input: 'k_smallest_pairs([1, 2], [3], 3)', expected: '[[1, 3], [2, 3]]' },
        { input: 'k_smallest_pairs([-10, 0], [-5, 5], 4)', expected: '[[-10, -5], [-10, 5], [0, -5], [0, 5]]' },
      ],
    },
    {
      id: 'heap-patterns/reorganize-string', title: 'Reorganize a string so no two neighbours match', level: 'medium', patterns: ['greedy', 'top-k', 'hash-counting'],
      statement: [{ t: 'p', text: 'Rearrange the letters of `s` so that no two adjacent letters are equal, and return any such arrangement, or `""` if none exists. (Many answers can be valid, so the tests check the answer with `is_valid`, defined in the solution code.)' }],
      examples: [
        { input: 's = "aab"', output: '"aba"' },
        { input: 's = "aaab"', output: '""', explanation: 'Three a\'s need two separators; there is only one b.' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 500$', 'lowercase English letters'],
      hints: [
        'When is it impossible? Think about the most frequent letter and the $⌈n/2⌉$ odd positions.',
        'Build the answer left to right. Which letter is the safest to place next?',
        'Place the most frequent letter that differs from the previous one. Keep the letter you just used out of the heap for one step, then push it back.',
      ],
      bruteForce: {
        idea: 'Try permutations until one has no equal neighbours (only for tiny inputs).',
        code: `from itertools import permutations

from collections import Counter

def is_valid(s, t):
    if t == '':
        return max(Counter(s).values()) > (len(s) + 1) // 2
    return sorted(t) == sorted(s) and all(a != b for a, b in zip(t, t[1:]))

def reorganize(s):
    for p in set(permutations(s)):
        if all(a != b for a, b in zip(p, p[1:])):
            return ''.join(p)
    return ''`,
        time: '$O(n! · n)$', space: '$O(n! · n)$',
      },
      optimized: {
        idea: 'Max-heap of counts; always place the most frequent letter other than the previous one.',
        code: `import heapq
from collections import Counter

def is_valid(s, t):
    """t is a valid answer for s: '' only when impossible, otherwise a good rearrangement."""
    if t == '':
        return max(Counter(s).values()) > (len(s) + 1) // 2
    return sorted(t) == sorted(s) and all(a != b for a, b in zip(t, t[1:]))

def reorganize(s):
    heap = [(-c, ch) for ch, c in Counter(s).items()]   # max-heap by count
    heapq.heapify(heap)
    out = []
    held = None                      # the letter just placed, kept out for one step
    while heap:
        c, ch = heapq.heappop(heap)  # most remaining among the letters allowed now
        out.append(ch)
        if held:
            heapq.heappush(heap, held)
        held = (c + 1, ch) if c + 1 < 0 else None   # one fewer left (counts are negated)
    return ''.join(out) if len(out) == len(s) else ''`,
        time: '$O(n log σ)$ for an alphabet of $σ$ letters', space: '$O(σ)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Impossible case.** If some letter occurs more than $⌈n/2⌉$ times, two of its copies must be adjacent (pigeonhole on the pairs of neighbouring positions), so `""` is correct.' },
        { t: 'p', text: '**Invariant.** Say $m$ letters remain and $L$ is the letter just placed. Call the state **good** if every letter has count $≤ ⌈m/2⌉$ and $L$ has count $≤ ⌊m/2⌋$ ($L$ cannot go first, so it can use at most the even positions). Initially there is no $L$ and the first condition is exactly "possible". The greedy places $x$, the most frequent letter other than $L$ (one exists: if only $L$ remained, its count $m$ would exceed $⌊m/2⌋$). Afterwards, with $m − 1$ left and $x$ as the new last letter: $x$ has $count(x) − 1 ≤ ⌈m/2⌉ − 1 = ⌊(m − 1)/2⌋$. $L$ has $≤ ⌊m/2⌋ = ⌈(m − 1)/2⌉$. Any other $y$ has $count(y) ≤ count(x)$; if $m$ is odd and $count(y) = (m + 1)/2$, then $count(x) ≥ (m + 1)/2$ too and the two alone exceed $m$, impossible, so $count(y) ≤ ⌈(m − 1)/2⌉$. The state stays good, so the loop never gets stuck and places all $n$ letters with no equal neighbours.' },
        { t: 'p', text: '**The code.** `held` is $L$, kept out of the heap, so popping the maximum gives the most frequent letter other than $L$. If the heap is empty while a letter is still held, the output is short and the function returns `""`; by the invariant this happens only in the impossible case.' },
      ],
      tests: [
        { input: "is_valid('aab', reorganize('aab'))", expected: 'True' },
        { input: "reorganize('aaab')", expected: "''" },
        { input: "is_valid('vvvlo', reorganize('vvvlo'))", expected: 'True' },
        { input: "is_valid('a', reorganize('a'))", expected: 'True' },
        { input: "is_valid('aabbcc', reorganize('aabbcc'))", expected: 'True' },
      ],
    },
    {
      id: 'heap-patterns/smallest-range', title: 'Smallest range covering k sorted lists', level: 'hard', patterns: ['k-way-merge'],
      statement: [{ t: 'p', text: 'You have $k$ non-empty lists of integers, each sorted in non-decreasing order. Find the smallest range $[a, b]$ that contains at least one number from every list. A range is smaller if $b − a$ is smaller, or if the widths are equal and $a$ is smaller. Return `[a, b]`.' }],
      examples: [
        { input: 'lists = [[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]]', output: '[20, 24]', explanation: '24 from list 0, 20 from list 1, 22 from list 2.' },
        { input: 'lists = [[1, 2, 3], [1, 2, 3], [1, 2, 3]]', output: '[1, 1]' },
      ],
      constraints: ['$1 ≤ k ≤ 3500$', '$1 ≤$ list length $≤ 50$', 'values in $[−10⁵, 10⁵]$'],
      hints: [
        'A range touching every list can be described by one chosen item per list: it is [min of the chosen, max of the chosen].',
        'Start with every list\'s first item. To shrink the range, which chosen item can you usefully change?',
        'Only advancing the list that holds the **minimum** can help. Keep the fronts in a heap, track the maximum, and stop when the minimum\'s list runs out.',
      ],
      bruteForce: {
        idea: 'Try every pair of values $a ≤ b$ from the input; keep the best range that meets every list.',
        code: `def smallest_range(lists):
    values = sorted({x for lst in lists for x in lst})
    best = None
    for a in values:
        for b in values:
            if b < a:
                continue
            if all(any(a <= x <= b for x in lst) for lst in lists):
                if best is None or (b - a, a) < (best[1] - best[0], best[0]):
                    best = [a, b]
                break                  # larger b only widens the range
    return best`,
        time: '$O(V² · N)$ for $V$ distinct values and $N$ items', space: '$O(V)$',
      },
      optimized: {
        idea: 'K-way merge of the lists; the current range is [smallest front, largest front].',
        code: `import heapq

def smallest_range(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists)]
    heapq.heapify(heap)
    hi = max(lst[0] for lst in lists)       # largest front
    best = [heap[0][0], hi]
    while True:
        lo, i, j = heapq.heappop(heap)      # smallest front
        if hi - lo < best[1] - best[0]:
            best = [lo, hi]
        if j + 1 == len(lists[i]):
            return best                     # list i has nothing larger: no range can start later
        nxt = lists[i][j + 1]
        hi = max(hi, nxt)
        heapq.heappush(heap, (nxt, i, j + 1))`,
        time: '$O(N log k)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every recorded range is valid.** When a front `lo` is popped, the heap (with it) holds one item from each list, all in $[lo, hi]$, because `lo` is the smallest front and `hi` the largest (`hi` is the largest value ever pushed, and every pushed value that is no longer a front was popped, so it was at most the current minimum).' },
        { t: 'p', text: '**The optimum is recorded.** Let $[a, b]$ be an optimal range, and for each list $i$ let $eᵢ$ be its first item $≥ a$; it exists and $eᵢ ≤ b$. A list\'s pointer only passes an item after popping it. Consider the first pop with value $≥ a$. It happens: the algorithm stops only after popping the last item of a list, which is $≥ eᵢ ≥ a$. Before it, every popped value was $< a$, so no pointer has passed any $eᵢ$. At that pop every front is $≥ a$ (the smallest front is), and no front is beyond $eᵢ$, so the fronts are exactly the $eᵢ$. The recorded range is $[lo, hi]$ with $lo ≥ a$ and $hi = max eᵢ ≤ b$: width at most $b − a$, so it is also optimal, and if its width equals $b − a$ then $lo = a$ (otherwise $hi > b$).' },
        { t: 'p', text: '**Ties and stopping.** Popped values never decrease (it is a merge), and `best` is replaced only by a strictly narrower range, so among equally narrow ranges the one with the smallest start is kept. When the popped front is the last of its list, any later range would need a value from that list $≥$ the current minimum, and there is none beyond it, so stopping is safe. Each item is pushed and popped once: $O(N log k)$.' },
      ],
      tests: [
        { input: 'smallest_range([[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]])', expected: '[20, 24]' },
        { input: 'smallest_range([[1, 2, 3], [1, 2, 3], [1, 2, 3]])', expected: '[1, 1]' },
        { input: 'smallest_range([[5]])', expected: '[5, 5]' },
        { input: 'smallest_range([[1, 10], [2, 11], [12]])', expected: '[10, 12]' },
        { input: 'smallest_range([[1, 5], [3, 7]])', expected: '[1, 3]' },
      ],
    },
    {
      id: 'heap-patterns/ipo', title: 'IPO: maximise capital with k projects', level: 'interview', patterns: ['two-heaps', 'greedy', 'sorting'],
      statement: [{ t: 'p', text: 'You start with capital $w$. Project $i$ needs capital `capital[i]` to start (it is not spent) and adds `profits[i]` $≥ 0$ to your capital when done. You may complete at most $k$ distinct projects, one after another. Return the largest final capital.' }],
      examples: [
        { input: 'k = 2, w = 0, profits = [1, 2, 3], capital = [0, 1, 1]', output: '4', explanation: 'Only project 0 is affordable (capital 0 → 1); then project 2 (1 → 4).' },
        { input: 'k = 3, w = 0, profits = [1, 2, 3], capital = [0, 1, 2]', output: '6' },
      ],
      constraints: ['$1 ≤ k ≤ 10⁵$', '$0 ≤ w ≤ 10⁹$', '$1 ≤ n ≤ 10⁵$', '$0 ≤$ profits[i] $≤ 10⁴$', '$0 ≤$ capital[i] $≤ 10⁹$'],
      hints: [
        'Trying every order of projects is exponential. Which project should come first?',
        'Among the projects you can afford now, taking the most profitable one never hurts. Why?',
        'Sort projects by required capital; as $w$ grows, move newly affordable profits into a max-heap and take the top, $k$ times.',
      ],
      bruteForce: {
        idea: 'Search every sequence of affordable projects up to length $k$ (small inputs only).',
        code: `def find_max_capital(k, w, profits, capital):
    n = len(profits)
    def best(k, w, used):
        result = w
        if k == 0:
            return result
        for i in range(n):
            if not used & (1 << i) and capital[i] <= w:
                result = max(result, best(k - 1, w + profits[i], used | (1 << i)))
        return result
    return best(k, w, 0)`,
        time: '$O(nᵏ)$', space: '$O(k)$ recursion',
      },
      optimized: {
        idea: 'Projects sorted by capital feed a max-heap of affordable profits; take the top $k$ times.',
        code: `import heapq

def find_max_capital(k, w, profits, capital):
    projects = sorted(zip(capital, profits))      # by required capital
    available = []                                # max-heap of affordable profits (negated)
    i = 0
    for _ in range(k):
        while i < len(projects) and projects[i][0] <= w:
            heapq.heappush(available, -projects[i][1])
            i += 1
        if not available:
            break                                 # nothing affordable: capital cannot grow
        w -= heapq.heappop(available)             # adds the largest profit
    return w`,
        time: '$O(n log n + k log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Greedy choice (exchange argument).** Let $g$ be the most profitable project affordable with capital $w$, and take any optimal plan $o₁, …, oₜ$ ($t ≤ k$). Profits are non-negative, so capital never decreases along a plan, and a project affordable earlier stays affordable later. If the plan contains $g$, move $g$ to the front: $g$ is affordable at $w$, and every other project now starts with at least the capital it had before (the projects that preceded $g$ gain $g$\'s profit earlier). If the plan does not contain $g$ and $t ≥ 1$, replace $o₁$ by $g$: $o₁$ was affordable at $w$, so $g$\'s profit $≥ o₁$\'s, and every later project starts with at least as much capital. If $t = 0$, prepend $g$. In each case the plan stays feasible and its final capital does not drop, so some optimal plan starts with $g$.' },
        { t: 'p', text: '**Induction.** After taking $g$, what remains is the same problem with capital $w + profit(g)$, $k − 1$ projects and $g$ removed, which the loop solves optimally by induction on $k$. **The code.** Sorting by capital lets the pointer `i` move each project into the heap once, at the moment it becomes affordable (capital only grows, so it stays affordable). If the heap is empty, no project will ever become affordable, so stopping early is correct.' },
      ],
      tests: [
        { input: 'find_max_capital(2, 0, [1, 2, 3], [0, 1, 1])', expected: '4' },
        { input: 'find_max_capital(3, 0, [1, 2, 3], [0, 1, 2])', expected: '6' },
        { input: 'find_max_capital(1, 0, [1, 2, 3], [1, 1, 2])', expected: '0' },
        { input: 'find_max_capital(10, 5, [0, 0], [0, 0])', expected: '5' },
        { input: 'find_max_capital(2, 1, [5, 1, 9], [1, 0, 6])', expected: '15' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-which-heap', prompt: [{ t: 'p', text: 'To keep the 100 **smallest** distances seen in a stream, keep:' }], options: [
        { text: 'a max-heap of size 100', correct: true, why: 'Its top is the largest of the 100 smallest: the one a smaller newcomer evicts.' },
        { text: 'a min-heap of size 100', correct: false, why: 'Its top is the smallest of the 100, the one you most want to keep; you could not tell which item to evict.' },
        { text: 'a min-heap of everything', correct: false, why: 'Correct, but $O(n)$ memory, and the stream may be unbounded.' },
        { text: 'a sorted list with `insort`', correct: false, why: 'Correct, but each insertion shifts memory: $O(k)$ per item instead of $O(log k)$.' },
      ] },
      { type: 'truefalse', id: 'kc-merge-front', prompt: [{ t: 'p', text: 'In a $k$-way merge, the smallest unconsumed item overall is always one of the $k$ fronts.' }], answer: true, why: 'Every unconsumed item is $≥$ the front of its own sorted list, so the minimum is the smallest front.' },
      { type: 'short', id: 'kc-median', prompt: [{ t: 'p', text: '`low` (max-heap) holds {1, 3, 4} and `high` (min-heap) holds {6, 9}. What is the median?' }], accept: ['4'], why: 'Five items, `low` has one more, so the median is the top of `low`: 4 (sorted 1, 3, 4, 6, 9).' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-topk', prompt: [{ t: 'p', text: 'The size-$k$ min-heap for the $k$ largest of $n$ items, on input sorted in **ascending** order, costs:' }], options: [
        { text: '$Θ(n log k)$', correct: true, why: 'Every new item is larger than the top, so every item causes a sift-down of $Θ(log k)$ (for $k$ well below $n$).' },
        { text: '$Θ(n)$', correct: false, why: 'That is the best case: descending input never replaces.' },
        { text: '$Θ(n log n)$', correct: false, why: 'The heap never exceeds $k$ items, so each operation is $O(log k)$.' },
        { text: '$Θ(k log n)$', correct: false, why: 'That is heapify-and-pop\'s pop phase; the scan still touches all $n$ items.' },
      ] },
      { type: 'mcq', id: 'mcq-choose', prompt: [{ t: 'p', text: 'A service receives an unbounded stream of scores and must report the current top 50 at any moment. Best structure?' }], options: [
        { text: 'A size-50 min-heap.', correct: true, why: '$O(log 50)$ per score, 50 items of memory, and the current top 50 is the heap\'s content.' },
        { text: 'Quickselect on all scores so far.', correct: false, why: 'It needs all data in memory and costs $O(n)$ per report.' },
        { text: 'Sort all scores so far on each report.', correct: false, why: '$O(n log n)$ per report and unbounded memory.' },
        { text: 'A max-heap of all scores.', correct: false, why: 'Unbounded memory, and reading the top 50 costs 50 pops plus 50 pushes back.' },
      ] },
      { type: 'mcq', id: 'mcq-tuple', prompt: [{ t: 'p', text: 'Merging $k$ sorted linked lists, you push `(node.val, node)`. What goes wrong?' }], options: [
        { text: 'When two values are equal, Python compares the nodes and raises `TypeError`.', correct: true, why: 'Tuples compare field by field; put a unique integer before the node: `(node.val, i, node)`.' },
        { text: 'Nothing; heapq compares only the first field.', correct: false, why: 'heapq compares whole tuples, so ties fall through to the next field.' },
        { text: 'The merge becomes unstable but stays correct.', correct: false, why: 'It does not get that far: the comparison raises.' },
        { text: 'The heap grows to $N$ entries.', correct: false, why: 'The heap still holds one front per list.' },
      ] },
      { type: 'mcq', id: 'mcq-median-bug', prompt: [{ t: 'p', text: 'A median finder always pushes the new item into the **smaller** heap (no comparison). On the stream 3, 1, 2 it reports:' }], options: [
        { text: '3, but the median of 1, 2, 3 is 2', correct: true, why: '3 → low, 1 → high, 2 → low: low = {3, 2}, high = {1}; the order invariant broke when 1 went above 3.' },
        { text: '2, the correct median', correct: false, why: 'Size balancing alone does not keep the lower half below the upper half.' },
        { text: '1.5', correct: false, why: 'With three items the median is a single top, not an average.' },
        { text: 'It raises an error', correct: false, why: 'Every operation is legal; the answer is just wrong.' },
      ] },
      { type: 'complexity', id: 'cx-pairs', prompt: [{ t: 'p', text: 'The $k$ smallest pair sums of two sorted arrays of length $n$ by best-first enumeration (seeding $min(n, k)$ rows) costs:' }], options: [
        { text: '$O(k log min(n, k))$', correct: true, why: '$k$ pops and at most $k$ pushes on a frontier of size $O(min(n, k) + k)$, so $O(log k)$ each and $O(min(n, k))$ to heapify the seed.' },
        { text: '$O(n² log n)$', correct: false, why: 'That is building and sorting every pair.' },
        { text: '$O(n log n)$', correct: false, why: 'The cost does not depend on $n$ beyond the seed.' },
        { text: '$O(k²)$', correct: false, why: 'Each step is a heap operation, not a scan.' },
      ] },
      { type: 'trace', id: 'trace-topk', prompt: [{ t: 'p', text: 'What does this print?' }], code: `import heapq
h = []
for x in [5, 1, 8, 3, 9, 2]:
    heapq.heappush(h, x)
    if len(h) > 3:
        heapq.heappop(h)
print(sorted(h))`, answer: '[5, 8, 9]', why: 'Push then pop the smallest keeps the 3 largest: after 5, 1, 8 → {1, 5, 8}; 3 pushes and pops 1 → {3, 5, 8}; 9 pops 3 → {5, 8, 9}; 2 pushes and pops 2.' },
    ],
    conceptual: [
      { id: 'con-topk', question: 'Explain why the k largest items are found with a min-heap of size k, prove its invariant, and give its cost in the worst case and on input in random order. When would you choose quickselect or plain sorting instead?',
        modelAnswer: [
          { t: 'p', text: 'The heap holds the $k$ largest items seen so far; its top is the weakest of them, the only one a newcomer can displace, so the eviction candidate is the **minimum**: a min-heap. Invariant: after each item, the heap holds the $k$ largest seen. If the new $x$ is $≤$ the top, the old set is still a valid top $k$; otherwise the old top is the smallest of the $k + 1$ candidates and is replaced. Worst case $O(n log k)$ (ascending input replaces every time) with $O(k)$ memory. In random order, item $i + 1$ enters with probability $k/(i + 1)$, so about $k ln(n/k)$ replacements: nearly $O(n)$.' },
          { t: 'p', text: 'Quickselect: data in memory, only the $k$-th (or the set of the top $k$, unordered) needed, expected $O(n)$, but $O(n²)$ worst case and it mutates or copies the array. Sorting: $k$ is a large fraction of $n$, or the full order is needed anyway; in Python, sorting runs in C and beats a Python heap loop for large $k$.' },
        ],
        rubric: ['Weakest-on-top reasoning for the min-heap.', 'Invariant with the two cases.', '$O(n log k)$ worst, $≈ k ln(n/k)$ replacements random.', 'When quickselect / sorting win.'] },
      { id: 'con-merge', question: 'Prove that the k-way merge outputs items in sorted order, explain why the entries carry the list index, and say when sorting the concatenation is the better choice in practice.',
        modelAnswer: [
          { t: 'p', text: 'Invariant: the heap holds the front (smallest unconsumed item) of every non-empty list, and the output is sorted and $≤$ every unconsumed item. Every unconsumed item is $≥$ its own list\'s front, so the global minimum is the smallest front, `heap[0]`; outputting it and pushing its successor restores the invariant. $O(N log k)$, $O(k)$ space. The index breaks ties between equal values so payloads (nodes, dicts) are never compared, which would raise `TypeError`. In memory, `sorted(a + b + …)` is often faster because Timsort detects the $k$ sorted runs and merges them in C (measured 0.20 s against 0.71–0.92 s for $10⁶$ items in 10 lists). The heap wins on streams, external data, partial output, and implicit lists.' },
        ],
        rubric: ['Invariant and why the minimum is a front.', 'Tie-break index and the TypeError.', 'Timsort runs: theory against practice.'] },
      { id: 'con-two-heaps', question: 'State the two invariants of the two-heap median, prove that the median can be read from the tops, and explain what changes when items must also be deleted.',
        modelAnswer: [
          { t: 'p', text: 'Order: $max(low) ≤ min(high)$. Size: $len(low) = len(high)$ or $len(high) + 1$. Then the sorted order is all of `low` followed by all of `high`, and `low` covers the first $⌈n/2⌉$ positions: for odd $n$ the median is `low`\'s top, for even $n$ the average of both tops. Insert by comparing with `low`\'s top (keeps order), then move one top across if sizes are off (moving a top keeps order). With deletions, a heap cannot remove an inner item, so mark it dead and discard it when it surfaces (lazy deletion); count live items per heap yourself instead of using `len`, prune dead tops after every change so the tops are real, and store `(value, index)` so that the side holding a deleted item is decided exactly even with duplicates. Cost $O(log n)$ per operation, since dead entries can keep the heaps at $O(n)$ size.' },
        ],
        rubric: ['Both invariants.', 'Proof via sorted order and ⌈n/2⌉.', 'Lazy deletion: live counts, pruned tops, distinct entries.'] },
    ],
    codingExercises: [
      { id: 'ex-k-closest', prompt: [{ t: 'p', text: 'Write `k_closest_values(nums, x, k)`: the $k$ values of `nums` (unsorted) closest to $x$, where a smaller distance wins and equal distances prefer the smaller value; return them in ascending order. $O(n log k)$.' }],
        starterCode: `def k_closest_values(nums, x, k):
    # your code here
    pass`,
        solution: `import heapq

def k_closest_values(nums, x, k):
    best = heapq.nsmallest(k, nums, key=lambda v: (abs(v - x), v))
    return sorted(best)`,
        tests: [
          { input: 'k_closest_values([1, 2, 3, 4, 5], 3, 4)', expected: '[1, 2, 3, 4]' },
          { input: 'k_closest_values([10, -1, 6, 2], 4, 2)', expected: '[2, 6]' },
          { input: 'k_closest_values([7, 7, 1], 6, 2)', expected: '[7, 7]' },
        ] },
      { id: 'ex-merge-iters', prompt: [{ t: 'p', text: 'Write a generator `merge_iters(*iterables)` that lazily yields the items of several sorted iterables in sorted order, holding only one item per iterable at a time (do not call `heapq.merge`).' }],
        starterCode: `def merge_iters(*iterables):
    # your code here
    yield from ()`,
        solution: `import heapq

def merge_iters(*iterables):
    end = object()                        # sentinel: items may be any value, even None
    its = [iter(it) for it in iterables]
    heap = []
    for i, it in enumerate(its):
        for first in it:                  # take one item, if any
            heap.append((first, i))
            break
    heapq.heapify(heap)
    while heap:
        value, i = heap[0]
        yield value
        nxt = next(its[i], end)
        if nxt is end:
            heapq.heappop(heap)
        else:
            heapq.heapreplace(heap, (nxt, i))`,
        tests: [
          { input: 'list(merge_iters([1, 4, 9], range(0, 10, 3), iter([2])))', expected: '[0, 1, 2, 3, 4, 6, 9, 9]' },
          { input: 'list(merge_iters([], []))', expected: '[]' },
          { input: 'list(merge_iters([5, 5], [5]))', expected: '[5, 5, 5]' },
        ] },
      { id: 'ex-running-medians', prompt: [{ t: 'p', text: 'Write `running_medians(nums)`: the list of medians of `nums[:1]`, `nums[:2]`, …, using two heaps. For an even count, the median is the average of the two middle values (a float).' }],
        starterCode: `def running_medians(nums):
    # your code here
    pass`,
        solution: `import heapq

def running_medians(nums):
    low, high, out = [], [], []          # low stores negated values
    for x in nums:
        if low and x > -low[0]:
            heapq.heappush(high, x)
        else:
            heapq.heappush(low, -x)
        if len(low) > len(high) + 1:
            heapq.heappush(high, -heapq.heappop(low))
        elif len(high) > len(low):
            heapq.heappush(low, -heapq.heappop(high))
        out.append(-low[0] if len(low) > len(high) else (-low[0] + high[0]) / 2)
    return out`,
        tests: [
          { input: 'running_medians([5, 15, 1, 3, 8])', expected: '[5, 10.0, 5, 4.0, 5]' },
          { input: 'running_medians([])', expected: '[]' },
          { input: 'running_medians([2, 2, -2])', expected: '[2, 2.0, 2]' },
        ] },
    ],
    masteryChallenge: {
      id: 'heap-patterns/sliding-window-median', title: 'Sliding window median', level: 'hard', patterns: ['two-heaps', 'sliding-window'],
      statement: [{ t: 'p', text: 'Given `nums` and a window size $k$ ($1 ≤ k ≤ n$), return the median of every window `nums[i:i + k]`, left to right, as floats (for even $k$, the average of the two middle values). Aim for $O(n log n)$ using two heaps with lazy deletion, and argue why it is correct with duplicate values.' }],
      examples: [
        { input: 'nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3', output: '[1.0, -1.0, -1.0, 3.0, 5.0, 6.0]' },
        { input: 'nums = [1, 2, 3, 4], k = 2', output: '[1.5, 2.5, 3.5]' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$−2³¹ ≤$ nums[i] $< 2³¹$'],
      hints: [
        'Sorting each window costs $O(nk log k)$. The two-heap median handles insertions; what about the item that leaves?',
        'You cannot remove an inner heap item. Mark it dead and pop it only when it reaches a top. Balance by **live** counts, not `len`.',
        'Store `(value, index)`: entries become distinct, the leaving item is identified by its index, and its side is decided by comparing with the live top of the lower heap.',
      ],
      bruteForce: {
        idea: 'Sort every window.',
        code: `def median_sliding_window(nums, k):
    out = []
    for i in range(len(nums) - k + 1):
        w = sorted(nums[i:i + k])
        out.append(float(w[k // 2]) if k % 2 else (w[k // 2 - 1] + w[k // 2]) / 2)
    return out`,
        time: '$O(nk log k)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Two heaps of `(value, index)` with live counts; mark leaving indices dead and prune them off the tops.',
        code: `import heapq

def median_sliding_window(nums, k):
    low, high = [], []     # low: max-heap of (-value, -index); high: min-heap of (value, index)
    dead = set()           # indices that left the window but may still sit inside a heap
    size = [0, 0]          # live items in low and in high

    def prune():           # pop dead entries off both tops
        while low and -low[0][1] in dead:
            dead.discard(-heapq.heappop(low)[1])
        while high and high[0][1] in dead:
            dead.discard(heapq.heappop(high)[1])

    def rebalance():       # until size[0] == size[1] or size[1] + 1
        while True:
            prune()
            if size[0] > size[1] + 1:
                a, b = heapq.heappop(low)
                heapq.heappush(high, (-a, -b)); size[0] -= 1; size[1] += 1
            elif size[1] > size[0]:
                a, b = heapq.heappop(high)
                heapq.heappush(low, (-a, -b)); size[1] -= 1; size[0] += 1
            else:
                return

    def in_low(item):      # the top of low is live; every live low item < every live high item
        return size[0] > 0 and item <= (-low[0][0], -low[0][1])

    out = []
    for i, x in enumerate(nums):
        if in_low((x, i)):
            heapq.heappush(low, (-x, -i)); size[0] += 1
        else:
            heapq.heappush(high, (x, i)); size[1] += 1
        if i >= k:                          # nums[i - k] leaves the window
            j = i - k
            size[0 if in_low((nums[j], j)) else 1] -= 1
            dead.add(j)
        rebalance()
        if i >= k - 1:
            if k % 2:
                out.append(float(-low[0][0]))
            else:
                out.append((-low[0][0] + high[0][0]) / 2)
    return out`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Distinct entries.** Each window item is the pair $(nums[i], i)$; pairs compare by value and then by index, a strict total order with no ties. The invariants are those of the running median, stated on **live** items (those still in the window): (1) every live item of `low` is smaller than every live item of `high`; (2) `size[0]` and `size[1]` count the live items of each heap, with `size[0] − size[1]` $∈ {0, 1}$ after each step; (3) after each step both tops are live (`prune`).' },
        { t: 'p', text: '**Deciding sides.** By (1) and (3), a live item lies in `low` exactly when it is $≤$ the top of `low`, which is `in_low`. This is used for the new item (it joins the side whose boundary it does not cross, preserving (1)) and for the leaving item $(nums[j], j)$ (its live counter is decremented, and its index joins `dead`). Without indices, a value present on both sides would make "which side?" ambiguous and the counters could drift.' },
        { t: 'p', text: '**Rebalancing.** After one insertion and one removal the size difference lies in $−2 … 3$, so `rebalance` loops: it prunes (so the top it moves is live and the tops stay live), then moves one top across, which keeps (1) because a top is the boundary item of its side. It stops when (2) holds. The median is then read from live tops exactly as in the running median proof.' },
        { t: 'p', text: '**Cost.** Each index is pushed once, moved between heaps $O(1)$ amortized times per step, and popped at most once as dead; every operation is $O(log n)$ because dead entries can keep a heap at $O(n)$ size. Total $O(n log n)$ time, $O(n)$ space.' },
      ],
      tests: [
        { input: 'median_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3)', expected: '[1.0, -1.0, -1.0, 3.0, 5.0, 6.0]' },
        { input: 'median_sliding_window([1, 2, 3, 4], 2)', expected: '[1.5, 2.5, 3.5]' },
        { input: 'median_sliding_window([5], 1)', expected: '[5.0]' },
        { input: 'median_sliding_window([2, 2, 2, 2, 2], 2)', expected: '[2.0, 2.0, 2.0, 2.0]' },
        { input: 'median_sliding_window([1, 4, 2, 3], 4)', expected: '[2.5]' },
        { input: 'median_sliding_window([2147483647, 2147483647], 2)', expected: '[2147483647.0]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Signal:** repeatedly take the best of a changing set. Four patterns: **top-k**, **k-way merge**, **two heaps**, **best available** (simulation / greedy).',
      '**Top-k largest:** a size-$k$ **min**-heap, top = weakest member; replace it when a newcomer beats it. $O(n log k)$ worst, about $k ln(n/k)$ replacements in random order, $O(k)$ space. $k$ smallest: size-$k$ max-heap.',
      '**Choose:** small $k$ or a stream → heap (`nlargest`/`nsmallest`); large $k$ → sort; one $k$-th, in memory → quickselect (expected $O(n)$); small integer keys → buckets. Measured $10⁶$ items, $k = 10$: heap 0.044–0.063 s, sort 0.54 s.',
      '**Top-k after counting:** `Counter`, then `nsmallest(k, count, key=lambda v: (-count[v], v))`. A hand-written size-$k$ heap needs the tie-break **reversed** (`(count, -value)`).',
      '**K-way merge:** heap of `(value, list index, position)` fronts; the global minimum is always a front. $O(N log k)$, $O(k)$. In memory, Timsort on the concatenation is often faster; the heap wins for streams, partial output and implicit lists.',
      '**Best-first enumeration:** push successors of popped candidates; correct when every candidate has one no-larger parent. $k$ smallest pair sums and $k$-th in a sorted matrix in $O(k log min(n, k))$.',
      '**Two heaps:** `low` max-heap, `high` min-heap; order $max(low) ≤ min(high)$, sizes equal or `low` one bigger; median from the tops. Pick the side by comparing, then move a top. Deletions: lazy deletion with live counts, pruned tops and `(value, index)` entries. [Advanced]',
      '**Best available:** arrivals sorted once + a heap of what is allowed now; jump the clock when idle. The heap makes a greedy fast, not correct: prove the choice ([Greedy](#greedy)).',
    ],
    complexity: [
      { operation: 'top-$k$ (size-$k$ heap)', worst: '$O(n log k)$', space: '$O(k)$', why: 'One comparison per item, $O(log k)$ per replacement.' },
      { operation: 'k-way merge, $N$ items', worst: '$O(N log k)$', space: '$O(k)$', why: 'Each item pushed and popped once on $≤ k$ fronts.' },
      { operation: '$k$-th by frontier', worst: '$O(k log min(n, k))$', space: '$O(min(n, k))$', why: '$k$ pops, at most one push each.' },
      { operation: 'running median add / read', worst: '$O(log n)$ / $O(1)$', space: '$O(n)$', why: 'Three heap operations; two tops.' },
      { operation: 'sliding-window median', worst: '$O(n log n)$', space: '$O(n)$', why: 'Lazy deletion; dead entries may linger.' },
    ],
    templates: [
      { id: 'tpl-topk', title: 'Top-k largest (size-k min-heap)', code: `import heapq

def top_k(a, k):
    if k == 0:
        return []
    heap = []
    for x in a:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:
            heapq.heapreplace(heap, x)
    return sorted(heap, reverse=True)` },
      { id: 'tpl-merge', title: 'K-way merge of sorted lists', code: `import heapq

def merge_k(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)
    out = []
    while heap:
        v, i, j = heapq.heappop(heap)
        out.append(v)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
    return out` },
      { id: 'tpl-median', title: 'Two heaps: add and median', code: `import heapq

low, high = [], []                 # low stores negated values

def add(x):
    if low and x > -low[0]:
        heapq.heappush(high, x)
    else:
        heapq.heappush(low, -x)
    if len(low) > len(high) + 1:
        heapq.heappush(high, -heapq.heappop(low))
    elif len(high) > len(low):
        heapq.heappush(low, -heapq.heappop(high))

def median():
    return -low[0] if len(low) > len(high) else (-low[0] + high[0]) / 2` },
      { id: 'tpl-best-available', title: 'Best available: arrivals sorted once + a heap', code: `import heapq

def process(tasks):
    """tasks: (arrival, duration, id). Each time, run the shortest task that has arrived."""
    tasks = sorted(tasks)
    heap, i, now, order = [], 0, 0, []
    while i < len(tasks) or heap:
        if not heap and now < tasks[i][0]:
            now = tasks[i][0]              # idle: jump to the next arrival
        while i < len(tasks) and tasks[i][0] <= now:
            arrival, duration, ident = tasks[i]
            heapq.heappush(heap, (duration, ident))
            i += 1
        duration, ident = heapq.heappop(heap)
        now += duration
        order.append(ident)
    return order` },
    ],
  },

  flashcards: [
    { id: 'fc-signal', front: 'Signal that a heap fits?', back: 'You repeatedly need the best item of a set that keeps changing.' },
    { id: 'fc-topk-heap', front: 'Heap for the k largest?', back: 'A size-$k$ **min**-heap; its top is the weakest of the current top $k$.' },
    { id: 'fc-topk-cost', front: 'Cost of the size-k heap?', back: '$O(n log k)$ time, $O(k)$ space; about $k ln(n/k)$ replacements in random order.' },
    { id: 'fc-alternatives', front: 'Top-k alternatives?', back: 'Sort (large $k$), heapify + $k$ pops $O(n + k log n)$, quickselect expected $O(n)$, buckets for small integer keys.' },
    { id: 'fc-tiebreak', front: 'Tie-break inside a size-k heap?', back: 'Reversed: the key orders weakest first, e.g. `(count, -value)` for "most frequent, then smallest".' },
    { id: 'fc-merge', front: 'K-way merge cost and entry?', back: '$O(N log k)$; entries `(value, list index, position)` so payloads are never compared.' },
    { id: 'fc-merge-proof', front: 'Why is the next item a front?', back: 'Every unconsumed item is $≥$ its own list\'s front, so the minimum is the smallest front.' },
    { id: 'fc-timsort', front: 'Heap merge vs sorted(concat) in Python?', back: 'In memory, Timsort finds the runs and is often 4× faster; the heap wins for streams, partial output, implicit lists.' },
    { id: 'fc-frontier', front: 'Best-first enumeration rule?', back: 'Pop the best, push its successors; each candidate needs one no-larger parent (or a seen set).' },
    { id: 'fc-two-heaps', front: 'Two-heap invariants?', back: '$max(low) ≤ min(high)$; $len(low) = len(high)$ or one more.' },
    { id: 'fc-median-read', front: 'Median from two heaps?', back: 'Odd: `-low[0]`. Even: `(-low[0] + high[0]) / 2`.' },
    { id: 'fc-lazy', front: 'Lazy deletion rules (two heaps)?', back: 'Live counters, prune dead tops after every change, `(value, index)` entries.' },
    { id: 'fc-best-available', front: 'Best-available simulation shape?', back: 'Arrivals sorted once + heap of what is allowed; jump the clock when the heap is empty.' },
  ],
};
