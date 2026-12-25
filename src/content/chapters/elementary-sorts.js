// Chapter 30 · Bubble, Selection and Insertion Sort. Data only (schema v1).
// Chapter 29 (sorting-fundamentals) already defined stable / in-place / adaptive / online, inversions and
// proved the adjacent-swap theorem; this chapter builds the three quadratic sorts on that vocabulary.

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

export default {
  schemaVersion: 1,
  id: 'elementary-sorts',

  // A — objectives
  objectives: [
    'Implement selection sort, insertion sort and bubble sort from memory, each driven by a loop invariant you can state and prove.',
    'Count exactly what each algorithm does (comparisons, swaps or shifts, passes) on sorted, reversed and random input, and justify each count.',
    'Explain why insertion sort runs in $Θ(n + I)$ for $I$ inversions, why it is stable, adaptive and online, and why selection sort is none of these.',
    'Explain why bubble sort is the slowest of the three in practice ("turtles"), even though its swap count equals insertion sort\'s.',
    'Decide when a quadratic sort is the right tool: tiny inputs, nearly sorted data, expensive writes, and the base case of hybrid sorts like Timsort.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'sorting-fundamentals': 'You need the definitions of **stable**, **in place**, **adaptive** and **online**, the **inversion** count, and the theorem that an adjacent swap removes exactly one inversion.',
    'correctness-and-invariants': 'You need loop invariants (initialization, maintenance, termination) and variants. Every algorithm here is proved with one.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Pick up a hand of playing cards one at a time. Most people slide each new card left past the bigger ones until it sits in place: the cards already in the hand stay sorted, and each new card is **inserted**. That is insertion sort. A different person might spread all the cards on the table, find the smallest, put it first, then find the smallest of the rest, and so on: **selection** sort. A third might sweep left to right, swapping any neighbouring pair that is out of order, and repeat the sweep until nothing changes: **bubble** sort.' },
    { t: 'p', text: 'All three take time proportional to $n²$ on random input, so none of them sorts a million items. They are still worth mastering. They are the cleanest examples of invariant-driven code, they show how the same $Θ(n²)$ hides very different real costs, and one of them, insertion sort, runs inside every fast library sort for small or nearly sorted pieces.' },
    { t: 'predict', prompt: 'Insertion sort makes one shift per inversion. How many shifts does it make on `[5, 1, 2, 3, 4]`? And on `[2, 3, 4, 5, 1]`?', accept: ['4 and 4', '4, 4', '4 4', '4'], placeholder: 'two numbers', explain: '**4 and 4.** In the first list, 5 is inverted with each of the four later items; in the second, 1 is inverted with each of the four earlier items. Insertion sort does the same work on both. Bubble sort does not: it fixes the first list in one pass but needs four passes for the second, because the small item at the end moves only one step left per pass (worked example 3).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'selection', title: 'Selection sort: place the minimum, repeatedly', label: 'essential',
      blocks: [
        { t: 'p', text: '**Idea.** For $i = 0, 1, …, n − 2$: find the position $m$ of the smallest item in $a[i:]$ and swap $a[i]$ with $a[m]$. After step $i$, positions $0 … i$ hold the $i + 1$ smallest items in order, and they never move again.' },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**Invariant** (at the top of the outer loop, with index $i$): $a[0:i]$ is sorted, and every item in $a[0:i]$ is $≤$ every item in $a[i:]$. **Initialization:** $i = 0$, the prefix is empty, both claims hold vacuously. **Maintenance:** the step moves a minimum $x$ of $a[i:]$ to position $i$. $x$ is $≥$ everything in the prefix (by the invariant, it was in the suffix), so $a[0:i + 1]$ is sorted; and $x ≤$ everything left in $a[i + 1:]$ because it was the minimum. Swapping only exchanges two items, so the list stays a permutation of the input. **Termination:** at $i = n − 1$ the prefix $a[0:n − 1]$ is sorted and $≤ a[n − 1]$, so the whole list is sorted. ∎' },
        ] },
        { t: 'p', text: '**Cost.** The inner loop compares $a[j]$ with the current minimum for $j = i + 1 … n − 1$: $n − 1 − i$ comparisons. Summed over $i$: $(n − 1) + (n − 2) + … + 1 = n(n − 1)/2$ comparisons, **on every input**: sorted, reversed or random. Selection sort cannot notice that the list is already sorted, so it is **not adaptive**. It makes at most $n − 1$ swaps (one per step), fewer than any other common sort. **Measured** for $n = 1000$: 499,500 comparisons for every input, and 991 swaps on a random permutation, 500 on a reversed one, 0 on a sorted one.' },
        { t: 'callout', tone: 'counterexample', title: 'Selection sort is not stable', blocks: [
          { t: 'p', text: 'On `[2a, 2b, 1]` (two items with key 2, labelled by their input order), step 0 swaps the minimum `1` with `2a`: `[1, 2b, 2a]`. The rest is already in order, so `2b` now precedes `2a`. The long-distance swap jumped `2a` over an equal item. A stable variant moves the minimum to position $i$ by **shifting** the items between right by one (exercise 2); that costs $Θ(n²)$ writes and gives up selection sort\'s one advantage.' },
        ] },
        { t: 'p', text: '**When it is the right choice.** When **writes are far more expensive than reads**: sorting records on flash memory that wears with each write, or physically moving heavy objects. Selection sort guarantees at most $n − 1$ swaps. (Cycle sort, from chapter 29\'s minimum-swaps problem, reaches the true minimum number of writes.) Otherwise it is dominated by insertion sort.' },
      ],
    },
    {
      id: 'insertion', title: 'Insertion sort: grow a sorted prefix', label: 'essential',
      blocks: [
        { t: 'p', text: '**Idea.** For $i = 1, …, n − 1$: take $x = a[i]$, shift each larger item of the sorted prefix $a[0:i]$ one position right, and write $x$ into the gap. Shifting (one write per step) is cheaper than swapping (two writes per step), and it is the version every library uses.' },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**Invariant** (top of the outer loop, index $i$): $a[0:i]$ holds the **original** first $i$ items, in sorted order; $a[i:]$ is untouched. **Initialization:** $i = 1$; a one-item prefix is sorted. **Maintenance:** the inner loop moves right, one step each, exactly the prefix items greater than $x$ (they form a contiguous block at the end of the sorted prefix), and stops at the first item $≤ x$ or at the left end. Writing $x$ into the gap leaves everything left of it $≤ x$ and everything right of it $> x$: $a[0:i + 1]$ is the original first $i + 1$ items, sorted. **Termination:** at $i = n$ the whole list is sorted. ∎' },
        ] },
        { t: 'p', text: '**Exact cost.** When $x = a[i]$ is inserted, the items it passes are exactly the earlier items greater than $x$: the inversions $(j, i)$ ending at $i$. So the **total number of shifts is the inversion count $I$**, and each inner loop makes one more comparison than its shifts unless it runs off the left end. Hence $I ≤$ comparisons $≤ I + (n − 1)$, and the running time is $Θ(n + I)$.' },
        { t: 'list', items: [
          '**Best case** (sorted input, $I = 0$): $n − 1$ comparisons, 0 shifts: $Θ(n)$. Measured: 999 comparisons for $n = 1000$.',
          '**Worst case** (reversed, $I = n(n − 1)/2$): $n(n − 1)/2$ comparisons and shifts: $Θ(n²)$. Measured: 499,500 of each.',
          '**Average case** (random permutation, $E[I] = n(n − 1)/4$ from chapter 29): about $n²/4$ comparisons and shifts: $Θ(n²)$, half the worst case. Measured: 251,387 comparisons and 250,393 shifts (= the inversions) for $n = 1000$.',
          '**Nearly sorted** input, where every item is within $k$ positions of its final place: each item has at most $k$ inversions to its left, so $I ≤ nk$ and the time is $O(nk)$, linear for constant $k$ (practice problem 3).',
        ] },
        { t: 'p', text: '**Properties.** **Stable:** an item only passes items strictly greater than it (`a[j] > x`, not `>=`), so equal items never cross. **In place:** one temporary variable. **Adaptive:** $Θ(n + I)$. **Online:** it never looks at $a[i + 1:]$ before finishing $a[0:i + 1]$, so it can sort a stream, keeping the prefix sorted as items arrive.' },
        { t: 'callout', tone: 'note', title: 'Binary insertion sort', blocks: [
          { t: 'p', text: 'The insertion point can be found by binary search in the sorted prefix (`bisect.bisect_right`, which keeps it stable), cutting comparisons to $O(n log n)$. The shifts are still $I$, so the time stays $Θ(n²)$ in the worst case. It pays off when comparisons are expensive (Python objects with a slow `__lt__`) and the shift is a fast block move: with slice assignment, **measured** 0.041 s for 4,000 random items against 0.57 s for the plain loop. Timsort uses binary insertion sort to extend short runs.' },
        ] },
      ],
    },
    {
      id: 'bubble', title: 'Bubble sort: swap neighbours until nothing changes', label: 'essential',
      blocks: [
        { t: 'p', text: '**Idea.** A **pass** walks $j = 0 … n − 2$ and swaps $a[j]$ and $a[j + 1]$ whenever $a[j] > a[j + 1]$. The largest item is carried ("bubbles") to the end in the first pass, the second largest in the second, and so on. **Early exit:** if a pass makes no swap, the list is sorted and we stop.' },
        { t: 'callout', tone: 'proof', title: 'Invariant and proof', blocks: [
          { t: 'p', text: '**Inner invariant** (during a pass, before comparing at $j$): $a[j]$ is a maximum of $a[0:j + 1]$. It holds at $j = 0$, and the compare-and-swap keeps the larger of $a[j], a[j + 1]$ at $j + 1$. So after the pass, a maximum of the unsorted part sits at its last position. **Outer invariant** (after $p$ passes): the last $p$ positions hold the $p$ largest items in sorted order, so pass $p + 1$ need only scan $a[0:n − p]$. After $n − 1$ passes the list is sorted. **Early exit is correct:** a pass with no swaps found $a[j] ≤ a[j + 1]$ for every adjacent pair it checked, and the rest is already final, so the list is sorted. ∎' },
        ] },
        { t: 'p', text: '**Cost.** Swaps: every swap is an adjacent swap of an inverted pair, so (by chapter 29) there are exactly $I$ swaps, the same as insertion sort\'s shifts. Comparisons: pass $p$ compares $n − p$ pairs, so up to $n(n − 1)/2$. Best case (sorted): one pass, $n − 1$ comparisons, $Θ(n)$. Worst and average: $Θ(n²)$. It is **stable** (only strictly greater items are swapped) and **in place**.' },
        { t: 'callout', tone: 'warning', title: 'Rabbits and turtles: why bubble sort is slow', blocks: [
          { t: 'p', text: 'A large item near the front (a "rabbit") is carried to its place in one pass. A small item near the end (a "turtle") moves only **one position left per pass**, so a single turtle at the end of an otherwise sorted list forces $n − 1$ passes and about $n²/2$ comparisons. Insertion sort moves that item home in one inner loop. **Measured** on 10,000 sorted items with 10 random pairs swapped: insertion sort 0.013 s, bubble sort 4.07 s, 300 times slower, with the same number of swaps. The difference is comparisons: bubble sort re-scans the whole unsorted part every pass.' },
        ] },
        { t: 'p', text: 'The exact pass count is known: bubble sort with early exit makes $min(M + 1, n − 1)$ passes, where $M$ is the largest number of larger items standing before any single item (the mastery challenge proves it). Variants reduce the waste: remembering the position of the last swap (everything after it is final), or **cocktail shaker sort**, which alternates left-to-right and right-to-left passes so turtles also move fast. None of them changes the $Θ(n²)$ average. Bubble sort survives as a teaching example and in one real niche: checking whether data is sorted and fixing a few adjacent swaps (for example, re-sorting particles by depth each frame in graphics, where they barely move).' },
      ],
    },
    {
      id: 'compare', title: 'The three side by side: theory and measurement', label: 'essential',
      blocks: [
        { t: 'table', head: ['', 'Selection', 'Insertion', 'Bubble (early exit)'], rows: [
          ['comparisons, any input', '$n(n − 1)/2$ always', '$I$ to $I + n − 1$', 'up to $n(n − 1)/2$; $n − 1$ if sorted'],
          ['swaps / shifts', '$≤ n − 1$ swaps', '$I$ shifts (1 write each)', '$I$ swaps (2 writes each)'],
          ['best case', '$Θ(n²)$', '$Θ(n)$', '$Θ(n)$'],
          ['average, worst', '$Θ(n²)$', '$Θ(n²)$', '$Θ(n²)$'],
          ['stable', 'no', 'yes', 'yes'],
          ['adaptive', 'no', 'yes, $Θ(n + I)$', 'partly (turtles)'],
          ['online', 'no', 'yes', 'no'],
          ['extra space', '$O(1)$', '$O(1)$', '$O(1)$'],
        ], caption: '$I$ is the number of inversions: 0 for sorted input, $n(n − 1)/2$ for reversed, $n(n − 1)/4$ on average.' },
        { t: 'table', head: ['$n$ (random)', 'selection', 'insertion', 'bubble', 'binary insertion', '`sorted`'], rows: [
          ['1,000', '0.035 s', '0.031 s', '0.073 s', '0.003 s', '0.0002 s'],
          ['2,000', '0.126 s', '0.125 s', '0.297 s', '0.010 s', '0.0004 s'],
          ['4,000', '0.49 s', '0.57 s', '1.16 s', '0.041 s', '0.0009 s'],
        ], caption: 'Measured in CPython 3.13, pure-Python loops. Doubling $n$ multiplies the quadratic sorts\' time by about 4, as $Θ(n²)$ predicts. On sorted input of 4,000 items: selection 0.49 s (it cannot tell), insertion 0.0007 s, bubble 0.0003 s.' },
        { t: 'p', text: '**Theory against practice.** All three are $Θ(n²)$ on average, yet bubble sort is about twice as slow as the others: it makes the same $≈ n²/4$ exchanges as insertion sort, but each costs a full swap, and it compares about $n²/2$ pairs. Selection sort makes $n²/2$ comparisons but almost no writes; insertion sort makes about $n²/4$ of each. In Python, where every comparison and write is an interpreted bytecode, these constant factors decide the ranking.' },
      ],
    },
    {
      id: 'when', title: 'When a quadratic sort is the right tool', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Tiny inputs.** For small $n$, $n²$ with a tiny constant beats $n log n$ with recursion and buffer overhead. **Measured** (pure Python, random floats): insertion sort 3.4 µs vs merge sort 10.1 µs at $n = 8$, 34 µs vs 50 µs at $n = 32$, but 134 µs vs 112 µs at $n = 64$. The crossover is near 50 here; compiled libraries place it between 16 and 64.',
          '**Hybrid sorts.** So fast sorts switch to insertion sort for small pieces: Timsort extends runs shorter than its minimum run length (32 to 64) with binary insertion sort; introsort (C++ `std::sort`) finishes subarrays of 16 or fewer with insertion sort; Java\'s dual-pivot quicksort uses insertion sort below 47 elements.',
          '**Nearly sorted data.** A sorted list with a few appended items, a log that is almost in timestamp order, a leaderboard after one score changes: $Θ(n + I)$ is close to linear.',
          '**Streams** of items that must stay sorted as they arrive (insertion sort is online), as long as the total stays small. For many items use a balanced tree or `bisect.insort`, whose search is $O(log n)$ even though the shift is $O(n)$.',
          '**Expensive writes:** selection sort\'s $n − 1$ swaps.',
          '**Simplicity and memory:** no recursion, $O(1)$ extra space, a few lines that are easy to verify, which matters in embedded code.',
        ] },
        { t: 'p', text: '**When not to.** Anything with more than a few thousand items in random order: $10⁵$ random items would take insertion sort about 6 minutes in pure Python ($n²/4 = 2.5 × 10⁹$ steps) and `sorted` about 0.03 s. Use `sorted`/`list.sort` unless a problem asks you to implement a sort or exploits one of the cases above.' },
      ],
    },
    {
      id: 'shell', title: 'Shell sort: insertion sort with long jumps', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Insertion sort is slow because each shift removes only one inversion. **Shell sort** (Donald Shell, 1959) first runs insertion sort on items $g$ apart (a "$g$-sort") for a decreasing sequence of **gaps** $g$, ending with $g = 1$, which is plain insertion sort. A long-gap pass moves an item far in one step, removing many inversions at once, so the final pass has little left to do.' },
        { t: 'list', items: [
          '**Correct for any gap sequence ending in 1**, because the last pass is a full insertion sort. The other passes only change how much work remains.',
          'A $g$-sorted list stays $g$-sorted after an $h$-sort (a theorem of Knuth), so the passes do not undo each other.',
          '**Gaps decide the complexity.** Halving ($n/2, n/4, …$) is $Θ(n²)$ worst case; Knuth\'s $1, 4, 13, 40, …$ ($3g + 1$) is $O(n^1.5)$; Pratt\'s $2ⁱ3ʲ$ gives $Θ(n log² n)$. No sequence is known to reach $O(n log n)$, and the best sequences (Ciura: 1, 4, 10, 23, 57, 132, 301, 701, 1750) were found experimentally.',
          '**Measured** on $10⁵$ random floats: Ciura 3.74 million comparisons in 0.86 s, Knuth 3.90 million, halving 4.43 million; plain insertion sort on just $10⁴$ items took 3.59 s.',
          'It is in place, not stable (long jumps cross equal items), and still used where code size and memory matter: embedded systems, small C libraries (uClibc\'s `qsort`), and the block sorter of `bzip2` for small groups.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'sorting', state: { mode: 'insertion' }, caption: 'Step through the three quadratic sorts. Run *Already sorted* and then *Reversed* in each, and compare the counters before reading the explanation of why they differ.' },
    { diagram: A([1, 2, 4, 5, 3], [0, 1]), caption: 'Selection sort on `[5, 2, 4, 1, 3]` after two steps: the highlighted prefix holds the two smallest items and is final.' },
    { diagram: A([2, 4, '·', 5, 6], [3, 4], { gap: 2 }), caption: 'Insertion sort inserting $x = 3$ (taken out of index 4) into the sorted prefix `[2, 4, 5, 6]`: 6 and 5 have shifted right, leaving a gap. Next 4 shifts, the loop stops at 2, and 3 fills the gap at index 1.' },
    { diagram: A([2, 3, 4, 5, 1], [4]), caption: 'A turtle: one small item at the end. Insertion sort fixes it with one inner loop (4 shifts); bubble sort needs 4 passes, moving it one step per pass.' },
  ],

  // F — code
  code: [
    {
      id: 'selection-sort', title: 'Selection sort',
      code: `def selection_sort(a):
    """Sort list a in place. At most n - 1 swaps; not stable."""
    n = len(a)
    for i in range(n - 1):
        m = i                          # index of the smallest item seen in a[i:]
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]    # place the minimum at position i
    return a

print(selection_sort([5, 2, 4, 1, 3]))   # [1, 2, 3, 4, 5]
print(selection_sort([]))                # []`,
      walkthrough: [
        { lines: [4, 4], text: 'Position $i$ is the next slot to fill. The loop stops at $n − 2$: when $n − 1$ slots hold the smallest items, the last one is automatically the largest.' },
        { lines: [5, 8], text: 'Scan the unsorted suffix for its minimum. Strict `<` keeps the **first** minimum, which does not make the sort stable (the swap does the damage), but it avoids needless swaps between equal items.' },
        { lines: [9, 10], text: 'One swap per step at most. After it, the invariant holds for $i + 1$: the prefix is sorted and no larger than anything after it.' },
        { lines: [11, 11], text: 'Returning the list is a convenience for tests; the sort itself is in place, like `list.sort`.' },
      ],
      tests: [
        { input: 'selection_sort([3, 3, 1, 2])', expected: '[1, 2, 3, 3]' },
        { input: 'selection_sort([1])', expected: '[1]' },
        { input: 'selection_sort([9, 8, 7, 6])', expected: '[6, 7, 8, 9]' },
      ],
    },
    {
      id: 'insertion-sort', title: 'Insertion sort (shifting, not swapping)',
      code: `def insertion_sort(a):
    """Sort list a in place. Stable, adaptive: Theta(n + inversions)."""
    for i in range(1, len(a)):
        x = a[i]                       # the item to insert
        j = i - 1
        while j >= 0 and a[j] > x:     # strict >: equal items never cross
            a[j + 1] = a[j]            # shift the larger item right
            j -= 1
        a[j + 1] = x                   # drop x into the gap
    return a

print(insertion_sort([4, 2, 5, 1]))      # [1, 2, 4, 5]
pairs = [(2, 'a'), (1, 'b'), (2, 'c'), (1, 'd')]
print(insertion_sort(pairs[:]) == sorted(pairs))   # True`,
      walkthrough: [
        { lines: [3, 3], text: 'The prefix `a[0:i]` is sorted at the top of every iteration (a one-item prefix is sorted, so start at $i = 1$).' },
        { lines: [4, 5], text: 'Copy the item out: its slot `a[i]` becomes free and the shifts can overwrite it. `j` walks left through the sorted prefix.' },
        { lines: [6, 8], text: 'The guard `j >= 0` must come first (short-circuit `and`): otherwise `a[-1]` would silently read the **last** item in Python. Each iteration moves one larger item right: one write, where a swap would need two. The loop runs exactly once per inversion that `x` forms with earlier items.' },
        { lines: [9, 9], text: 'The loop stopped at an item $≤ x$ (or ran off the left end); position `j + 1` is the gap. Everything left of it is $≤ x$, everything right of it $> x$.' },
        { lines: [12, 14], text: 'Stability check on tuples: insertion sort compares whole tuples here, so this checks correctness. A key-based stability check is in worked example 2.' },
      ],
      tests: [
        { input: 'insertion_sort([5, 4, 3, 2, 1])', expected: '[1, 2, 3, 4, 5]' },
        { input: 'insertion_sort([])', expected: '[]' },
        { input: 'insertion_sort([2, 1, 2, 1])', expected: '[1, 1, 2, 2]' },
      ],
    },
    {
      id: 'bubble-sort', title: 'Bubble sort with early exit and a shrinking range',
      code: `def bubble_sort(a):
    """Sort list a in place. Stable; Theta(n) on sorted input."""
    end = len(a) - 1                   # compare pairs (j, j + 1) with j < end
    while end > 0:
        last_swap = 0
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                last_swap = j          # a[j + 1:] is now final
        end = last_swap                # no swap at all: end = 0, stop
    return a

print(bubble_sort([5, 1, 4, 2, 8]))     # [1, 2, 4, 5, 8]
print(bubble_sort([1, 2, 3]))           # [1, 2, 3], one pass`,
      walkthrough: [
        { lines: [3, 4], text: '`end` bounds the unsorted part: pairs at `j < end` still need checking. The loop ends when nothing is left to compare.' },
        { lines: [6, 9], text: 'One pass. A swap only exchanges an inverted adjacent pair (strict `>` keeps it stable), so each swap removes exactly one inversion.' },
        { lines: [9, 10], text: 'Improvement over the textbook "shrink by one": no swap happened after position `last_swap`, so `a[last_swap + 1:]` is sorted and holds the largest items. The next pass stops there. A pass with no swaps sets `end = 0`: that is the early exit.' },
      ],
      tests: [
        { input: 'bubble_sort([2, 3, 4, 5, 1])', expected: '[1, 2, 3, 4, 5]' },
        { input: 'bubble_sort([7])', expected: '[7]' },
        { input: 'bubble_sort([3, 1, 3, 1])', expected: '[1, 1, 3, 3]' },
      ],
    },
    {
      id: 'count-work', title: 'Counting the work, to check the analysis',
      code: `import random

def count_selection(a):
    a, comps, swaps = a[:], 0, 0
    for i in range(len(a) - 1):
        m = i
        for j in range(i + 1, len(a)):
            comps += 1
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]
            swaps += 1
    return comps, swaps

def count_insertion(a):
    a, comps, shifts = a[:], 0, 0
    for i in range(1, len(a)):
        x, j = a[i], i - 1
        while j >= 0:
            comps += 1
            if a[j] <= x:
                break
            a[j + 1] = a[j]
            shifts += 1
            j -= 1
        a[j + 1] = x
    return comps, shifts

def inversions(a):
    return sum(a[i] > a[j] for i in range(len(a)) for j in range(i + 1, len(a)))

random.seed(1)
n = 1000
r = random.sample(range(n), n)
print(count_selection(r), count_insertion(r), inversions(r))
# (499500, 991) (251387, 250393) 250393
print(count_insertion(list(range(n))), count_insertion(list(range(n, 0, -1))))
# (999, 0) (499500, 499500)`,
      walkthrough: [
        { lines: [3, 14], text: 'Selection sort with counters. The comparison count does not depend on the data at all: $n(n − 1)/2 = 499,500$ for $n = 1000$.' },
        { lines: [16, 28], text: 'Insertion sort with counters; the loop is rewritten with an explicit `break` so each comparison is counted once.' },
        { lines: [30, 31], text: 'The $O(n²)$ definition of the inversion count, as a reference. (Merge sort counts them in $O(n log n)$: [Merge Sort](#merge-sort).)' },
        { lines: [33, 39], text: 'The output confirms the analysis: shifts = inversions = 250,393, close to $n(n − 1)/4 = 249,750$; comparisons are between $I$ and $I + n − 1$; sorted input costs $n − 1$ comparisons; reversed input costs $n(n − 1)/2$ of each.' },
      ],
      tests: [
        { input: 'count_insertion([3, 1, 2])', expected: '(3, 2)' },
        { input: 'count_selection([3, 1, 2])', expected: '(3, 2)' },
        { input: 'inversions([3, 1, 2])', expected: '2' },
      ],
    },
    {
      id: 'binary-insertion', title: 'Binary insertion sort and a stability check',
      code: `from bisect import bisect_right

def binary_insertion_sort(a, key=lambda x: x):
    """Stable. O(n log n) comparisons, but still Theta(n^2) moves."""
    keys = []                          # keys of the sorted prefix
    for i in range(len(a)):
        x, k = a[i], key(a[i])
        pos = bisect_right(keys, k)    # after equal keys: stable
        keys.insert(pos, k)
        a[pos + 1:i + 1] = a[pos:i]    # shift the block right in one step
        a[pos] = x
    return a

cards = ['3S', '1H', '3H', '2C', '1S']
print(binary_insertion_sort(cards[:], key=lambda c: c[0]))
# ['1H', '1S', '2C', '3S', '3H']: equal numbers keep input order`,
      walkthrough: [
        { lines: [5, 5], text: 'A parallel list of keys, so `bisect` compares keys (Python 3.10+ can pass `key=` to `bisect` directly).' },
        { lines: [8, 9], text: '`bisect_right` returns the position **after** all equal keys, so a new item goes behind its equals: stability. `bisect_left` would put it in front of them and break stability.' },
        { lines: [10, 11], text: 'Slice assignment moves the block `a[pos:i]` one step right as a single C-level memory move. It is still $O(i)$ work, which is why the worst case stays quadratic, but with a much smaller constant than a Python loop.' },
        { lines: [14, 16], text: 'Cards sorted by number only: `3S` stays before `3H` and `1H` before `1S`, as in the input.' },
      ],
      tests: [
        { input: 'binary_insertion_sort([5, 2, 9, 1, 5, 6])', expected: '[1, 2, 5, 5, 6, 9]' },
        { input: 'binary_insertion_sort([])', expected: '[]' },
        { input: "binary_insertion_sort(['bb', 'a', 'cc', 'd'], key=len)", expected: "['a', 'd', 'bb', 'cc']" },
      ],
    },
    {
      id: 'shell-sort', title: 'Shell sort with Ciura\'s gaps [Advanced]',
      code: `def shell_sort(a):
    """In place, not stable. Gaps found experimentally by Ciura (2001)."""
    gaps = [1750, 701, 301, 132, 57, 23, 10, 4, 1]
    n = len(a)
    for g in gaps:
        if g >= n:
            continue
        for i in range(g, n):          # insertion sort on items g apart
            x, j = a[i], i
            while j >= g and a[j - g] > x:
                a[j] = a[j - g]
                j -= g
            a[j] = x
    return a

import random
random.seed(2)
data = [random.random() for _ in range(10000)]
print(shell_sort(data[:]) == sorted(data))   # True`,
      walkthrough: [
        { lines: [3, 3], text: 'Decreasing gaps ending in 1. For lists far longer than $10⁵$, extend the sequence by multiplying by about 2.25.' },
        { lines: [8, 13], text: 'This is the insertion sort of listing 2 with every `1` replaced by `g`: it sorts each of the $g$ interleaved sublists `a[r::g]`. When `g = 1` it is exactly insertion sort, so correctness does not depend on the other gaps.' },
      ],
      tests: [
        { input: 'shell_sort([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2])', expected: '[-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]' },
        { input: 'shell_sort([])', expected: '[]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'selection sort', best: '$Θ(n²)$', average: '$Θ(n²)$', worst: '$Θ(n²)$', space: '$O(1)$', why: 'Exactly $n(n − 1)/2$ comparisons on every input (the scan for the minimum cannot stop early); at most $n − 1$ swaps.' },
      { operation: 'insertion sort', best: '$Θ(n)$ (sorted)', average: '$Θ(n²)$, about $n²/4$ shifts', worst: '$Θ(n²)$ (reversed)', space: '$O(1)$', why: 'Shifts = inversions $I$, comparisons between $I$ and $I + n − 1$: $Θ(n + I)$. $I$ is 0, $n(n − 1)/4$ on average, $n(n − 1)/2$ at most.' },
      { operation: 'bubble sort, early exit', best: '$Θ(n)$ (sorted: one pass)', average: '$Θ(n²)$', worst: '$Θ(n²)$', space: '$O(1)$', why: 'Swaps = $I$ (each removes one inversion). Pass $p$ compares up to $n − p$ pairs; a turtle forces $n − 1$ passes.' },
      { operation: 'insertion sort, every item within $k$ of its place', worst: '$O(nk)$', space: '$O(1)$', why: 'Each item has at most $k$ larger items before it, so $I ≤ nk$.' },
      { operation: 'binary insertion sort', best: '$Θ(n log n)$ comparisons', worst: '$O(n log n)$ comparisons, $Θ(n²)$ moves', space: '$O(1)$', why: 'Binary search finds the slot in $O(log i)$; shifting the block is still $O(i)$.' },
      { operation: 'Shell sort (Ciura / Knuth gaps)', average: 'about $n^1.3$ (measured)', worst: '$O(n^1.5)$ for Knuth\'s gaps', space: '$O(1)$', why: 'Long-gap passes remove many inversions per move; the proven bounds depend on the gap sequence.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The three sorts share $Θ(n²)$, but measured times differ by 2× (bubble sort\'s extra comparisons and two-write swaps) and by 300× on nearly sorted data with turtles. For small $n$ the $n²$ term is not the whole story: insertion sort beats merge sort below about 50 items in pure Python, which is why real sorts use it for small pieces.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Selection sort, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Trace selection sort on `[5, 2, 4, 1, 3]`. Count comparisons and swaps.' }],
      steps: [
        { text: '**$i = 0$:** the minimum of `[5, 2, 4, 1, 3]` is 1 at index 3 (4 comparisons). Swap with 5.', state: A([1, 2, 4, 5, 3], [0]) },
        { text: '**$i = 1$:** the minimum of `[2, 4, 5, 3]` is 2, already in place (3 comparisons, no swap).', state: A([1, 2, 4, 5, 3], [0, 1]) },
        { text: '**$i = 2$:** the minimum of `[4, 5, 3]` is 3 at index 4 (2 comparisons). Swap with 4.', state: A([1, 2, 3, 5, 4], [0, 1, 2]) },
        { text: '**$i = 3$:** the minimum of `[5, 4]` is 4 (1 comparison). Swap. The last item is automatically the largest.', state: A([1, 2, 3, 4, 5], [0, 1, 2, 3, 4]) },
        { text: '**Totals:** $4 + 3 + 2 + 1 = 10 = 5 · 4/2$ comparisons, 3 swaps. The same 10 comparisons would be made on `[1, 2, 3, 4, 5]`.' },
      ],
      takeaway: 'Selection sort always makes $n(n − 1)/2$ comparisons and at most $n − 1$ swaps; after step $i$, positions $0 … i$ are final.',
    },
    {
      title: 'Insertion sort keeps equal keys in order', level: 'easy',
      problem: [{ t: 'p', text: 'Sort the cards `3♠ 1♥ 3♥ 2♣` by number with insertion sort. Show each insertion and confirm the result is stable.' }],
      steps: [
        { text: '**Insert 1♥:** 3♠ > 1, shift it; left end reached. `1♥ 3♠ 3♥ 2♣` (1 shift).', state: A(['1♥', '3♠', '3♥', '2♣'], [0, 1]) },
        { text: '**Insert 3♥:** 3♠ > 3 is **false**, so the loop stops at once: 3♥ stays behind 3♠ (0 shifts).', state: A(['1♥', '3♠', '3♥', '2♣'], [0, 1, 2]) },
        { text: '**Insert 2♣:** shift 3♥ and 3♠ (both > 2), stop at 1♥. `1♥ 2♣ 3♠ 3♥` (2 shifts).', state: A(['1♥', '2♣', '3♠', '3♥'], [0, 1, 2, 3]) },
        { text: '**Check:** 3 shifts in total, and the input has 3 inversions (3♠ with 1♥ and 2♣, 3♥ with 2♣). 3♠ is still before 3♥: stable. If the loop test were `a[j] >= x`, inserting 3♥ would shift 3♠ and swap the two threes.' },
      ],
      takeaway: 'Strict `>` in the inner loop is what makes insertion sort stable; the shift count equals the inversion count.',
    },
    {
      title: 'Rabbits and turtles in bubble sort', level: 'medium',
      problem: [{ t: 'p', text: 'Run bubble sort (early exit) on `[5, 1, 2, 3, 4]` and on `[2, 3, 4, 5, 1]`. Both have 4 inversions. Count passes and comparisons, and compare with insertion sort.' }],
      steps: [
        { text: '**`[5, 1, 2, 3, 4]`, pass 1:** 5 is carried right by four swaps: `[1, 2, 3, 4, 5]` (4 comparisons). Pass 2 compares the remaining 3 pairs and finds no swap: 2 passes, 7 comparisons. The rabbit moves home in one pass.', state: A([1, 2, 3, 4, 5]) },
        { text: '**`[2, 3, 4, 5, 1]`, pass 1:** only the last pair swaps: `[2, 3, 4, 1, 5]`. The 1 moved one step left.', state: A([2, 3, 4, 1, 5], [3]) },
        { text: '**Passes 2, 3, 4:** `[2, 3, 1, 4, 5]`, `[2, 1, 3, 4, 5]`, `[1, 2, 3, 4, 5]`. The turtle needs 4 passes: $4 + 3 + 2 + 1 = 10$ comparisons, the maximum for $n = 5$, for only 4 swaps.', state: A([1, 2, 3, 4, 5], [0]) },
        { text: '**Insertion sort on both:** 4 shifts each. On the turtle list, inserting 3, 4 and 5 costs one comparison each, and inserting 1 shifts 5, 4, 3, 2 in one inner loop of 4 comparisons: 7 in total.' },
      ],
      takeaway: 'Bubble sort moves an item left by only one position per pass, so a small item near the end costs $n − 1$ passes. Same swaps as insertion sort, far more comparisons.',
    },
    {
      title: 'Which elementary sort, and why?', level: 'hard',
      problem: [{ t: 'p', text: 'Pick a sort for each case and justify it with a count: (a) 50,000 log lines already sorted by time except that about 20 lines arrived up to 5 positions late; (b) 200 large records stored on flash memory, where each write costs 1,000 times a read; (c) a list that grows by one item at a time and must stay sorted after every arrival, at most 300 items; (d) 10⁶ random integers.' }],
      steps: [
        { text: '**(a) Insertion sort.** Each late line has at most 5 larger lines before it, so $I ≤ 20 × 5 = 100$, and the cost is about $n + I ≈ 50,100$ steps: linear. Bubble sort could need up to 6 passes here (each late line must move up to 5 steps left), about $6 × 50,000$ comparisons, and in general a turtle that is far from home costs a pass per position.' },
        { text: '**(b) Selection sort.** At most 199 swaps (398 writes) against $n(n − 1)/2 = 19,900$ comparisons. Insertion sort on random data makes about $n²/4 ≈ 10,000$ shifts, each a write: roughly 25 times more write cost. Writes dominate, so the extra comparisons are cheap.' },
        { text: '**(c) Insertion sort, online.** Each arrival is one inner loop over the sorted list: $O(n)$, at most 300 steps. In Python, `bisect.insort` does the same with a binary search and a C-level shift. Re-sorting the whole list after each arrival would cost $O(n log n)$ each time (Timsort would detect the long run, but still scan it).' },
        { text: '**(d) None of them.** $n²/4 = 2.5 × 10¹¹$ steps. Use `sorted` (Timsort, $O(n log n)$, well under a second), or a counting/radix sort if the integers are small ([Counting, Radix and Bucket Sort](#linear-time-sorts)).' },
      ],
      takeaway: 'Choose by counting what the input forces: inversions for insertion sort, writes for selection sort, and $n²$ alone rules all three out at large $n$.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Testing `a[j] > x` before `j >= 0`', blocks: [
      { t: 'p', text: '`while a[j] > x and j >= 0` evaluates `a[-1]` when `j` reaches −1. In Python that is the **last** item, not an error, so the loop may continue or stop for the wrong reason, and `a[j + 1] = x` can overwrite `a[0]` incorrectly. Put the bound check first: `while j >= 0 and a[j] > x`.' },
    ] },
    { kind: 'mistake', title: 'Using `>=` and losing stability', blocks: [
      { t: 'p', text: 'In insertion sort or bubble sort, `a[j] >= x` (or swapping on `>=`) moves an item past its equals: still sorted, no longer stable, and with extra work. Use strict `>`.' },
    ] },
    { kind: 'mistake', title: 'Swapping inside selection sort\'s scan', blocks: [
      { t: 'p', text: 'Swapping every time a smaller item is found ("swap a[i] with a[j] if a[j] < a[i]") still sorts, but makes up to $n²/2$ swaps and scrambles the suffix. Remember the index `m` of the minimum and swap once per step.' },
    ] },
    { kind: 'misconception', title: '"All $Θ(n²)$ sorts are equally slow"', blocks: [
      { t: 'p', text: 'Asymptotic class hides both constants and adaptivity. Insertion sort is $Θ(n)$ on sorted input and $O(nk)$ on $k$-sorted input; selection sort is $Θ(n²)$ always; bubble sort was measured 300 times slower than insertion sort on nearly sorted data with a few far-moved items.' },
    ] },
    { kind: 'misconception', title: '"Binary insertion sort is O(n log n)"', blocks: [
      { t: 'p', text: 'Only its **comparisons** are. Each insertion still shifts up to $i$ items, so a reversed input costs $n(n − 1)/2$ moves: $Θ(n²)$ time. It is faster in practice because the shift is a block move.' },
    ] },
    { kind: 'edge-case', title: 'Empty, single-item, all-equal and already sorted lists', blocks: [
      { t: 'p', text: 'All three loops must do nothing on `[]` and `[x]` (`range(1, 0)` and `range(-1)` are empty). On all-equal input, insertion and bubble sort make $n − 1$ comparisons and no moves; selection sort still makes $n(n − 1)/2$ comparisons. Bubble sort without early exit makes $n(n − 1)/2$ comparisons even on sorted input.' },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for bubble sort when asked to "implement a sort"', blocks: [
      { t: 'p', text: 'If an interviewer asks for a simple sort, write insertion sort and say why: stable, in place, $Θ(n)$ on sorted input, the standard small-case sort inside library sorts. If they ask for a fast sort, the answer is merge sort, quick sort or heap sort, not an elementary one. Always state the complexity in terms of $n$ **and** inversions when nearly sorted input is mentioned.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sorting', note: 'Elementary sorts appear in interviews as building blocks: insertion into a sorted prefix (stream problems), a "nearly sorted" input that hints at $O(nk)$ or a heap, and adjacent-swap counting via inversions.' },
    { pattern: 'top-k', note: 'A $k$-sorted array is sorted in $O(n log k)$ with a heap of $k + 1$ items, the same idea as top-$k$ (practice problem 3).' },
    { pattern: 'linked-list', note: 'Insertion sort is the natural sort for a singly linked list when $n$ is small: splice each node into a sorted list with a dummy head (practice problem 2). For large lists, use merge sort ([Merge Sort](#merge-sort)).' },
    { pattern: 'greedy', note: 'Pancake sorting and wiggle sort are greedy constructions proved by an invariant, like selection sort: each step fixes one position for good.' },
  ],

  // K — problems
  problems: [
    {
      id: 'elementary-sorts/selection-in-place', title: 'Selection sort in place', level: 'beginner', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Sort the list `nums` in ascending order **in place** using selection sort, and return the number of swaps made (count a swap only when the minimum is not already at position $i$).' }],
      examples: [
        { input: 'nums = [5, 2, 4, 1, 3]', output: '3 (nums becomes [1, 2, 3, 4, 5])', explanation: 'Worked example 1.' },
        { input: 'nums = [1, 2, 3]', output: '0' },
      ],
      constraints: ['$0 ≤ n ≤ 1000$', 'Do not use `sorted`, `sort`, `min` or a second list.'],
      hints: [
        'Position $i$ should receive the smallest item of `nums[i:]`.',
        'Track the **index** of the minimum while scanning, not its value; swap once after the scan.',
      ],
      bruteForce: {
        idea: 'Lean on built-ins: at each step copy the suffix `nums[i:]`, find its minimum with `min` and its position with `index`. Same result, but every step allocates a new list, and three passes over the suffix replace one.',
        code: `def selection_sort_count(nums):
    swaps = 0
    for i in range(len(nums) - 1):
        rest = nums[i:]                      # a copy: O(n - i) memory
        m = i + rest.index(min(rest))        # first minimum
        if m != i:
            nums[i], nums[m] = nums[m], nums[i]
            swaps += 1
    return swaps`,
        time: '$O(n²)$, with about three times the work of one scan', space: '$O(n)$ for each slice',
      },
      optimized: {
        idea: 'Classic selection sort: scan `nums[i:]` for the index of the minimum, swap it into position $i$ if it is elsewhere.',
        code: `def selection_sort_count(nums):
    swaps = 0
    n = len(nums)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            if nums[j] < nums[m]:
                m = j
        if m != i:
            nums[i], nums[m] = nums[m], nums[i]
            swaps += 1
    return swaps`,
        time: '$Θ(n²)$: exactly $n(n − 1)/2$ comparisons', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: before step $i$, `nums[:i]` is sorted and no larger than any item of `nums[i:]`. Moving a minimum of the suffix to position $i$ keeps it true; at $i = n − 1$ the list is sorted (deep dive, selection sort). Each step swaps at most once, so `swaps` $≤ n − 1$. The brute force shows why the in-place version matters: it needs a second list of size $n$.' },
      ],
      tests: [
        { input: 'selection_sort_count([5, 2, 4, 1, 3])', expected: '3' },
        { input: 'selection_sort_count([1, 2, 3])', expected: '0' },
        { input: 'selection_sort_count([])', expected: '0' },
        { input: 'selection_sort_count([2, 1])', expected: '1' },
        { input: 'selection_sort_count([4, 3, 2, 1])', expected: '2' },
      ],
    },
    {
      id: 'elementary-sorts/insertion-sort-list', title: 'Insertion sort on a linked list', level: 'easy', patterns: ['linked-list', 'sorting'],
      statement: [{ t: 'p', text: 'Given the head of a singly linked list, sort it in ascending order with insertion sort and return the new head. Reuse the existing nodes (do not create a node per value).' }],
      examples: [
        { input: 'head = [4, 2, 1, 3]', output: '[1, 2, 3, 4]' },
        { input: 'head = [-1, 5, 3, 4, 0]', output: '[-1, 0, 3, 4, 5]' },
      ],
      constraints: ['$0 ≤ n ≤ 5000$', '$−5000 ≤ val ≤ 5000$'],
      hints: [
        'Keep a separate sorted list, starting empty, behind a **dummy** head node so inserting at the front is not a special case.',
        'Detach each node from the input, walk the sorted list from the dummy to find the last node with value $≤$ the new value, and splice the node in after it.',
        'A singly linked list cannot be walked backwards, so you search the sorted part from the front, not from the back as in the array version.',
      ],
      bruteForce: {
        idea: 'Copy the values into a Python list, sort it, and write the values back into the nodes in order.',
        code: LIST + `
def insertion_sort_list(head):
    vals = to_list(head)
    vals.sort()
    node = head
    for v in vals:
        node.val = v
        node = node.next
    return head`,
        time: '$O(n log n)$', space: '$O(n)$ for the copy; also changes values instead of moving nodes, which is not allowed when nodes carry other data',
      },
      optimized: {
        idea: 'Build a sorted list behind a dummy head: take each node off the input and splice it in after the last sorted node with a value $≤$ its own.',
        code: LIST + `
def insertion_sort_list(head):
    dummy = ListNode()                 # dummy.next is the sorted list
    while head:
        node, head = head, head.next   # detach the next input node
        prev = dummy
        while prev.next and prev.next.val <= node.val:
            prev = prev.next           # stop after the last value <= node.val
        node.next = prev.next          # splice node after prev
        prev.next = node
    return dummy.next`,
        time: '$O(n²)$ worst case; $O(n)$ if the input is in **decreasing** order', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `dummy.next` is a sorted list of exactly the nodes already taken from the input, and equal values are in input order. The inner loop stops at the first sorted node with a value $>$ `node.val` (or the end), so splicing there keeps the list sorted. Using `<=` places a new node **after** its equals, so the sort is stable. Every node is moved, none is created.' },
        { t: 'p', text: '**Adaptivity flips.** Because the search starts at the front, an input in increasing order is the worst case (each node walks to the end: $n²/2$ steps) and a decreasing input is the best (each node goes to the front). An optimization keeps a pointer to the last inserted node and starts from it when the new value is not smaller, which makes sorted input linear. For long lists, merge sort is $O(n log n)$ with $O(1)$ extra memory on lists ([Merge Sort](#merge-sort)).' },
      ],
      tests: [
        { input: 'to_list(insertion_sort_list(build([4, 2, 1, 3])))', expected: '[1, 2, 3, 4]' },
        { input: 'to_list(insertion_sort_list(build([-1, 5, 3, 4, 0])))', expected: '[-1, 0, 3, 4, 5]' },
        { input: 'to_list(insertion_sort_list(build([])))', expected: '[]' },
        { input: 'to_list(insertion_sort_list(build([1])))', expected: '[1]' },
        { input: 'to_list(insertion_sort_list(build([3, 3, 1, 1, 2])))', expected: '[1, 1, 2, 3, 3]' },
      ],
    },
    {
      id: 'elementary-sorts/k-sorted', title: 'Sort a nearly sorted array', level: 'medium', patterns: ['top-k', 'sorting'],
      statement: [{ t: 'p', text: 'Every item of `nums` is at most `k` positions away from where it belongs in sorted order. Return the sorted list. Aim for better than $O(n log n)$ when $k$ is small.' }],
      examples: [
        { input: 'nums = [6, 5, 3, 2, 8, 10, 9], k = 3', output: '[2, 3, 5, 6, 8, 9, 10]' },
        { input: 'nums = [2, 1, 4, 3, 6, 5], k = 1', output: '[1, 2, 3, 4, 5, 6]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ k < n$', 'The input really is $k$-sorted.'],
      hints: [
        'How many inversions can an item have with earlier items, if it is at most $k$ positions from its place?',
        'Insertion sort is therefore $O(nk)$. Can you do $O(n log k)$?',
        'The smallest remaining item is always among the next $k + 1$ unplaced items. Keep those in a min-heap.',
      ],
      bruteForce: {
        idea: 'Ignore the structure and sort.',
        code: `def sort_k_sorted(nums, k):
    return sorted(nums)`,
        time: '$O(n log n)$ (Timsort is in fact adaptive and fast here, but the guarantee is $n log n$)', space: '$O(n)$',
      },
      optimized: {
        idea: 'A min-heap of the first $k + 1$ items; repeatedly pop the minimum into the output and push the next input item.',
        code: `import heapq

def sort_k_sorted(nums, k):
    heap = nums[:k + 1]
    heapq.heapify(heap)
    out = []
    for x in nums[k + 1:]:
        out.append(heapq.heappushpop(heap, x))   # push x, pop the minimum
    while heap:
        out.append(heapq.heappop(heap))
    return out`,
        time: '$O(n log k)$', space: '$O(k)$ for the heap (plus the output)',
      },
      whyItWorks: [
        { t: 'p', text: '**Insertion sort is $O(nk)$.** Let $y$ stand before $x$ (positions $i_y < i_x$) with $y > x$, so in sorted order $y$ comes after $x$: $p_y > p_x$. Both are within $k$ of their sorted places, so $i_y ≥ p_y − k > p_x − k ≥ i_x − 2k$. Every larger item before $x$ therefore lies among the $2k$ positions just before $x$: each item has at most $2k$ inversions to its left, $I ≤ 2kn$, and insertion sort runs in $Θ(n + I) = O(nk)$.' },
        { t: 'p', text: '**Heap correctness.** The item that belongs at output position $t$ stands at some input position $≤ t + k$. When we pop for position $t$, the heap holds every not-yet-output item among input positions $0 … t + k$, so it contains that item, and since everything still unplaced is $≥$ it, it is the heap minimum. Each push and pop costs $O(log k)$, so the total is $O(n log k)$: for $k = 10$ and $n = 10⁵$, about $3.5 × 10⁵$ steps instead of $1.7 × 10⁶$ for a full sort.' },
      ],
      tests: [
        { input: 'sort_k_sorted([6, 5, 3, 2, 8, 10, 9], 3)', expected: '[2, 3, 5, 6, 8, 9, 10]' },
        { input: 'sort_k_sorted([2, 1, 4, 3, 6, 5], 1)', expected: '[1, 2, 3, 4, 5, 6]' },
        { input: 'sort_k_sorted([1, 2, 3], 0)', expected: '[1, 2, 3]' },
        { input: 'sort_k_sorted([3, 1, 2], 2)', expected: '[1, 2, 3]' },
        { input: 'sort_k_sorted([5], 0)', expected: '[5]' },
      ],
    },
    {
      id: 'elementary-sorts/pancake', title: 'Pancake sorting', level: 'hard', patterns: ['greedy', 'sorting'],
      statement: [
        { t: 'p', text: 'The only operation allowed on `arr` (a permutation of `1 … n`) is a **flip** of a prefix: choose $k$ and reverse `arr[:k]`. Return a list of $k$ values that sorts `arr` in ascending order using at most $2n$ flips. Any valid answer is accepted; the tests apply your flips with `apply_flips`.' },
      ],
      examples: [
        { input: 'arr = [3, 2, 4, 1]', output: '[3, 4, 2, 3, 2] (one valid answer)', explanation: 'Flip 3: [4, 2, 3, 1]; flip 4: [1, 3, 2, 4]; flip 2: [3, 1, 2, 4]; flip 3: [2, 1, 3, 4]; flip 2: [1, 2, 3, 4].' },
        { input: 'arr = [1, 2, 3]', output: '[]' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '`arr` is a permutation of `1 … n`', 'At most $2n$ flips.'],
      hints: [
        'Think selection sort, but filling the list from the **end**: put $n$ last, then $n − 1$, and so on.',
        'Two flips move any item to position $m − 1$: one brings it to the front, the next carries it to the back of `arr[:m]`.',
        'Items already in place at the end are never touched again, because every later flip has $k < m$.',
      ],
      bruteForce: {
        idea: 'Breadth-first search over arrangements, where each flip is a move. Finds the shortest flip sequence, but the state space has $n!$ arrangements.',
        code: `from collections import deque

def pancake_sort(arr):
    start, goal = tuple(arr), tuple(sorted(arr))
    prev = {start: None}
    queue = deque([start])
    while queue:
        s = queue.popleft()
        if s == goal:
            break
        for k in range(2, len(s) + 1):
            t = s[:k][::-1] + s[k:]
            if t not in prev:
                prev[t] = (s, k)
                queue.append(t)
    flips, s = [], goal
    while prev[s] is not None:
        s, k = prev[s]
        flips.append(k)
    return flips[::-1]

def apply_flips(arr, flips):           # test helper
    a = arr[:]
    for k in flips:
        a[:k] = a[:k][::-1]
    return a`,
        time: '$O(n! · n²)$', space: '$O(n! · n)$',
      },
      optimized: {
        idea: 'For $m = n, n − 1, …, 2$: find the maximum $m$ of `arr[:m]` at index $i$; if it is not already at $m − 1$, flip $i + 1$ (bring it to the front, skipped if $i = 0$) and then flip $m$ (send it to position $m − 1$).',
        code: `def pancake_sort(arr):
    arr = arr[:]
    flips = []
    for m in range(len(arr), 1, -1):   # value m belongs at index m - 1
        i = arr.index(m)
        if i == m - 1:
            continue                   # already in place
        if i > 0:
            arr[:i + 1] = arr[:i + 1][::-1]
            flips.append(i + 1)        # m is now at the front
        arr[:m] = arr[:m][::-1]
        flips.append(m)                # m is now at index m - 1
    return flips

def apply_flips(arr, flips):           # test helper
    a = arr[:]
    for k in flips:
        a[:k] = a[:k][::-1]
    return a`,
        time: '$O(n²)$: $n$ rounds, each an $O(n)$ search and flips', space: '$O(n)$ for the copy',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant** (before the round for $m$): `arr[m:]` is `[m + 1, …, n]`, in place. The round only flips prefixes of length $≤ m$, so the tail is untouched; the first flip moves value $m$ to index 0, the second reverses `arr[:m]`, which sends index 0 to index $m − 1$. So after the round `arr[m − 1:]` is in place. After the round $m = 2$, the remaining item 1 is at index 0. Each round adds at most 2 flips, $2(n − 1) ≤ 2n$ in total.' },
        { t: 'p', text: 'This is selection sort with a different "swap": a pair of flips. Finding the **fewest** flips is NP-hard (shown in 2011), which is why the brute force is exponential; the greedy method guarantees at most $2n − 3$ (the round for $m = 2$ needs one flip). The best known bounds lie between $15n/14$ and $18n/11$ flips in the worst case. [Advanced]' },
      ],
      tests: [
        { input: 'apply_flips([3, 2, 4, 1], pancake_sort([3, 2, 4, 1]))', expected: '[1, 2, 3, 4]' },
        { input: 'len(pancake_sort([3, 2, 4, 1])) <= 8', expected: 'True' },
        { input: 'pancake_sort([1, 2, 3])', expected: '[]' },
        { input: 'apply_flips([5, 4, 3, 2, 1], pancake_sort([5, 4, 3, 2, 1]))', expected: '[1, 2, 3, 4, 5]' },
        { input: 'apply_flips([2, 6, 1, 5, 3, 4], pancake_sort([2, 6, 1, 5, 3, 4]))', expected: '[1, 2, 3, 4, 5, 6]' },
      ],
    },
    {
      id: 'elementary-sorts/wiggle-sort', title: 'Wiggle sort in one pass', level: 'interview', patterns: ['greedy', 'sorting'],
      statement: [
        { t: 'p', text: 'Reorder `nums` in place so that `nums[0] <= nums[1] >= nums[2] <= nums[3] >= …`, and return it. Any valid arrangement is accepted; the tests check it with `is_wiggle` and that the items are unchanged. Can you do it in one pass, without sorting?' },
      ],
      examples: [
        { input: 'nums = [3, 5, 2, 1, 6, 4]', output: '[3, 5, 1, 6, 2, 4] (one valid answer)' },
        { input: 'nums = [6, 6, 5, 6, 3, 8]', output: '[6, 6, 5, 6, 3, 8]', explanation: 'Already valid: 6 ≤ 6 ≥ 5 ≤ 6 ≥ 3 ≤ 8.' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', 'Equal neighbours are allowed (`<=` and `>=`).'],
      hints: [
        'Sorting and then swapping pairs `(1, 2), (3, 4), …` works in $O(n log n)$. Why?',
        'Walk left to right. At each $i$, only the relation between `nums[i]` and `nums[i + 1]` matters. If it is wrong, swap them.',
        'Does that swap break the relation you already fixed between `nums[i − 1]` and `nums[i]`?',
      ],
      bruteForce: {
        idea: 'Sort, then swap each pair `(1, 2), (3, 4), …`: in a sorted list `a ≤ b ≤ c`, swapping `b, c` gives `a ≤ c ≥ b`.',
        code: `def wiggle_sort(nums):
    nums.sort()
    for i in range(1, len(nums) - 1, 2):
        nums[i], nums[i + 1] = nums[i + 1], nums[i]
    return nums

def is_wiggle(a):                      # test helper
    return all((a[i] <= a[i + 1]) if i % 2 == 0 else (a[i] >= a[i + 1])
               for i in range(len(a) - 1))`,
        time: '$O(n log n)$', space: '$O(1)$ extra (in-place sort)',
      },
      optimized: {
        idea: 'One left-to-right pass: at even $i$ we need `nums[i] <= nums[i + 1]`, at odd $i$ `nums[i] >= nums[i + 1]`; swap the pair whenever the relation fails.',
        code: `def wiggle_sort(nums):
    for i in range(len(nums) - 1):
        if (i % 2 == 0) == (nums[i] > nums[i + 1]):
            nums[i], nums[i + 1] = nums[i + 1], nums[i]
    return nums

def is_wiggle(a):                      # test helper
    return all((a[i] <= a[i + 1]) if i % 2 == 0 else (a[i] >= a[i + 1])
               for i in range(len(a) - 1))`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The condition on line 3 is true exactly when the pair is wrong: at even $i$ when `nums[i] > nums[i + 1]`, at odd $i$ when `nums[i] <= nums[i + 1]` (swapping equals is harmless). **Invariant:** after step $i$, the prefix `nums[0 … i + 1]` wiggles. Step $i$ fixes the relation at $i$. **It does not break the relation at $i − 1$:** say $i$ is odd, so we already have `nums[i − 1] <= nums[i]`, and we swap because `nums[i] <= nums[i + 1]`. The new `nums[i]` is the old `nums[i + 1]`, which is **at least** the old `nums[i]`, so `nums[i − 1] <= nums[i]` still holds. The even case is symmetric: the new `nums[i]` is smaller, which keeps `nums[i − 1] >= nums[i]`.' },
        { t: 'p', text: 'Like bubble sort, this swaps adjacent pairs, but a single pass suffices because the target is a local pattern, not a total order. The strict version (`<` and `>`, LeetCode "Wiggle Sort II") is much harder: it needs the median (quickselect, [Quick Sort and Quickselect](#quick-sort)) and a three-way partition.' },
      ],
      tests: [
        { input: 'is_wiggle(wiggle_sort([3, 5, 2, 1, 6, 4]))', expected: 'True' },
        { input: 'sorted(wiggle_sort([3, 5, 2, 1, 6, 4]))', expected: '[1, 2, 3, 4, 5, 6]' },
        { input: 'is_wiggle(wiggle_sort([6, 6, 5, 6, 3, 8]))', expected: 'True' },
        { input: 'wiggle_sort([1])', expected: '[1]' },
        { input: 'is_wiggle(wiggle_sort([5, 4, 3, 2, 1, 0, 7]))', expected: 'True' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-sel-comps', prompt: [{ t: 'p', text: 'How many comparisons does selection sort make on an already sorted list of 10 items?' }], accept: ['45'],
        why: '$10 · 9/2 = 45$. Selection sort scans the whole suffix every step, whatever the order.' },
      { type: 'truefalse', id: 'kc-ins-stable', prompt: [{ t: 'p', text: 'Insertion sort with the loop test `a[j] > x` is stable.' }], answer: true,
        why: 'An item only moves past strictly greater items, so equal items never change their relative order.' },
      { type: 'short', id: 'kc-shifts', prompt: [{ t: 'p', text: 'How many shifts does insertion sort make on `[3, 1, 4, 2]`?' }], accept: ['3'],
        why: 'Shifts = inversions: (3, 1), (3, 2), (4, 2).' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-few-writes', prompt: [{ t: 'p', text: 'Which elementary sort makes the fewest writes on a random permutation?' }], options: [
        { text: 'Selection sort: at most $n − 1$ swaps.', correct: true, why: 'One swap per step at most, against about $n²/4$ moves for the other two.' },
        { text: 'Insertion sort.', correct: false, why: 'It shifts once per inversion: about $n²/4$ writes on random input.' },
        { text: 'Bubble sort.', correct: false, why: 'One swap (two writes) per inversion: the most writes of the three.' },
        { text: 'They all make the same number of writes.', correct: false, why: 'Insertion and bubble sort both move once per inversion, but selection sort makes at most $n − 1$ swaps.' },
      ] },
      { type: 'complexity', id: 'cx-ins-sorted', prompt: [{ t: 'p', text: 'What is insertion sort\'s running time on an already sorted list?' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'Each inner loop makes one comparison and stops: $n − 1$ comparisons, 0 shifts.' },
        { text: '$Θ(n log n)$', correct: false, why: 'No halving happens; each item is checked once against its neighbour.' },
        { text: '$Θ(n²)$', correct: false, why: 'That is the worst and average case; sorted input has 0 inversions.' },
        { text: '$Θ(1)$', correct: false, why: 'It must at least look at every item once.' },
      ] },
      { type: 'trace', id: 'trace-bubble', prompt: [{ t: 'p', text: 'What does this print? (One pass of bubble sort.)' }], code: `a = [4, 1, 3, 5, 2]
for j in range(len(a) - 1):
    if a[j] > a[j + 1]:
        a[j], a[j + 1] = a[j + 1], a[j]
print(a)`, answer: '[1, 3, 4, 2, 5]',
        why: '4 is carried right past 1 and 3, stops at 5 (4 < 5); then 5 is carried past 2. The maximum ends at the end; 2 moved only one step left.' },
      { type: 'mcq', id: 'mcq-sel-stable', prompt: [{ t: 'p', text: 'Why is array selection sort not stable?' }], options: [
        { text: 'Its long-distance swap can move an item past an equal item.', correct: true, why: 'On `[2a, 2b, 1]`, swapping 1 with `2a` sends `2a` behind `2b`.' },
        { text: 'It uses `<` instead of `<=` to find the minimum.', correct: false, why: 'Choosing the first minimum does not help: the damage is done to the item being swapped **out**.' },
        { text: 'It compares every pair of items.', correct: false, why: 'The number of comparisons is unrelated to stability.' },
        { text: 'It is not in place.', correct: false, why: 'It is in place; stability and in-place are independent properties.' },
      ] },
      { type: 'complexity', id: 'cx-turtle', prompt: [{ t: 'p', text: 'Bubble sort with early exit runs on `[2, 3, 4, …, n, 1]` (sorted, with 1 moved to the end). How many passes does it make?' }], options: [
        { text: '$n − 1$', correct: true, why: 'The 1 moves left one position per pass and must travel $n − 1$ positions; the loop limit is also $n − 1$ passes.' },
        { text: '2', correct: false, why: 'That would be true for `[n, 1, 2, …, n − 1]`: a large item at the front is carried home in one pass.' },
        { text: '1', correct: false, why: 'One pass only moves the 1 one step left.' },
        { text: '$log₂ n$', correct: false, why: 'Nothing halves; each pass gains one position.' },
      ] },
      { type: 'mcq', id: 'mcq-binary-ins', prompt: [{ t: 'p', text: 'Binary insertion sort finds each insertion point by binary search. What is its worst-case time?' }], options: [
        { text: '$Θ(n²)$, because shifting is still linear per item.', correct: true, why: 'Comparisons drop to $O(n log n)$, but the moves stay $n(n − 1)/2$ on reversed input.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That counts only comparisons and ignores the shifts.' },
        { text: '$Θ(n log² n)$', correct: false, why: 'There is no second logarithmic factor; the shifts dominate.' },
        { text: '$Θ(n)$', correct: false, why: 'Only on sorted input, and even then it makes $Θ(n log n)$ comparisons.' },
      ] },
      { type: 'mcq', id: 'mcq-hybrid', prompt: [{ t: 'p', text: 'Why do Timsort and introsort switch to insertion sort for small pieces?' }], options: [
        { text: 'For small $n$, its tiny constant beats the overhead of recursion and merging; it is also stable and adaptive.', correct: true, why: 'Measured in Python: insertion sort beats merge sort below about 50 items.' },
        { text: 'Insertion sort has a better asymptotic complexity for small $n$.', correct: false, why: 'Asymptotic complexity says nothing about small $n$; it is the constants that differ.' },
        { text: 'Insertion sort needs fewer comparisons than any other sort.', correct: false, why: 'On random input it makes about $n²/4$ comparisons, more than $log₂ n!$.' },
        { text: 'Merge sort cannot sort fewer than 64 items.', correct: false, why: 'It can; it is just slower at that size.' },
      ] },
      { type: 'short', id: 'sh-ins-comps', prompt: [{ t: 'p', text: 'Insertion sort (listing 2) runs on a list of 6 distinct items in **decreasing** order. How many comparisons `a[j] > x` does it evaluate?' }], accept: ['15'],
        why: 'Every pair is an inversion: $6 · 5/2 = 15$ shifts, and every inner loop runs off the left end (the `j >= 0` test fails first), so no extra comparison is made: 15.' },
    ],
    conceptual: [
      { id: 'con-ins-inv', question: 'Prove that insertion sort performs exactly $I$ shifts, where $I$ is the number of inversions, and conclude its best, average and worst-case running times.',
        modelAnswer: [{ t: 'p', text: 'When $x = a[i]$ is inserted, the prefix holds the original items $a[0 … i − 1]$ in sorted order (invariant). The inner loop shifts exactly those prefix items that are greater than $x$, since they form a contiguous block at the end of the sorted prefix and the loop stops at the first item $≤ x$. Those items are exactly the original items at positions $j < i$ with $a[j] > a[i]$: the inversions whose right end is $i$. Summing over $i$ counts every inversion once, so the total is $I$. Comparisons are between $I$ and $I + n − 1$ (one extra per inner loop that stops on a comparison), so the time is $Θ(n + I)$. Sorted input has $I = 0$: $Θ(n)$. Reversed input has $I = n(n − 1)/2$: $Θ(n²)$. A random permutation has $E[I] = n(n − 1)/4$ (pair each permutation with its reverse), so the average is also $Θ(n²)$.' }],
        rubric: ['Uses the invariant that the prefix is the sorted original prefix.', 'Identifies the shifted items with the inversions ending at $i$.', 'Bounds comparisons between $I$ and $I + n − 1$.', 'Derives all three cases, with the average from $n(n − 1)/4$.'] },
      { id: 'con-bubble-vs-ins', question: 'Bubble sort and insertion sort make the same number of exchanges on every input. Explain why, and explain why bubble sort is still much slower on some inputs.',
        modelAnswer: [{ t: 'p', text: 'Both algorithms only ever exchange (or shift past each other) an adjacent pair that is inverted. Each such step removes exactly one inversion and creates none, and both end with 0 inversions, so both make exactly $I$ exchanges. The difference is comparisons. Insertion sort moves each item to its final place in the prefix in one inner loop, paying about one comparison per shift. Bubble sort moves a small item left by only one position per pass, and every pass re-compares the whole unsorted range. A single small item at the end of a sorted list (a turtle) has $n − 1$ inversions; insertion sort fixes it with $n − 1$ comparisons, while bubble sort needs $n − 1$ passes and about $n²/2$ comparisons. Measured on 10,000 nearly sorted items with 10 far-swapped pairs: 0.013 s against 4.07 s.' }],
        rubric: ['Both use only adjacent inverted exchanges, each removing one inversion.', 'Concludes both make exactly $I$ exchanges.', 'Explains turtles: one position per pass.', 'Locates the extra cost in comparisons, with an example.'] },
      { id: 'con-choose', question: 'You must sort 500 records that arrive one at a time and must be kept sorted after each arrival. Which elementary sort fits, what does it cost per arrival and in total, and when would you switch to something else?',
        modelAnswer: [{ t: 'p', text: 'Insertion sort, because it is online: each arrival is inserted into the already sorted list by one inner loop, costing $O(k)$ for the $k$-th arrival (the number of larger items already present, at most $k$). The total is $O(n²)$ in the worst case, about $125,000$ steps for 500 items, which is fine. In Python, `bisect.insort` finds the slot in $O(log k)$ comparisons and shifts with a fast block move. If the number of records grows to $10⁵$ or more, the $O(n)$ shift per arrival dominates; switch to a balanced search tree or a sorted-containers structure with $O(log n)$ insertion, or, if sortedness is only needed at the end, collect everything and sort once in $O(n log n)$.' }],
        rubric: ['Chooses insertion sort and names the online property.', 'Gives per-arrival and total costs.', 'Mentions `bisect.insort` and that the shift is still linear.', 'Names a scalable alternative and when to use it.'] },
    ],
    codingExercises: [
      { id: 'ex-desc', prompt: [{ t: 'p', text: 'Write `insertion_sort_desc(a)`: sort `a` in place in **descending** order with insertion sort, keeping it stable, and return it.' }],
        starterCode: `def insertion_sort_desc(a):
    # your code here
    return a`,
        solution: `def insertion_sort_desc(a):
    for i in range(1, len(a)):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] < x:     # shift strictly smaller items right
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a`,
        tests: [
          { input: 'insertion_sort_desc([3, 1, 4, 1, 5])', expected: '[5, 4, 3, 1, 1]' },
          { input: 'insertion_sort_desc([])', expected: '[]' },
          { input: 'insertion_sort_desc([1, 2, 3])', expected: '[3, 2, 1]' },
        ] },
      { id: 'ex-stable-selection', prompt: [{ t: 'p', text: 'Write `stable_selection_sort(a, key)`: selection sort that is **stable**. Instead of swapping the minimum into position $i$, remove it and shift the items between right by one. Sort in place and return `a`.' }],
        starterCode: `def stable_selection_sort(a, key=lambda x: x):
    # your code here
    return a`,
        solution: `def stable_selection_sort(a, key=lambda x: x):
    n = len(a)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            if key(a[j]) < key(a[m]):  # strict: the FIRST minimum
                m = j
        x = a[m]
        while m > i:                   # shift a[i:m] right by one
            a[m] = a[m - 1]
            m -= 1
        a[i] = x
    return a`,
        tests: [
          { input: "stable_selection_sort(['2a', '2b', '1c'], key=lambda s: s[0])", expected: "['1c', '2a', '2b']" },
          { input: "stable_selection_sort(['3x', '1y', '3z', '2w', '1v'], key=lambda s: s[0])", expected: "['1y', '1v', '2w', '3x', '3z']" },
          { input: 'stable_selection_sort([5, 3, 1])', expected: '[1, 3, 5]' },
        ] },
      { id: 'ex-count-passes', prompt: [{ t: 'p', text: 'Write `bubble_passes(a)`: run bubble sort with early exit (listing 3 style, but shrinking `end` by one per pass) on a copy of `a` and return the number of passes, counting the final pass that makes no swaps.' }],
        starterCode: `def bubble_passes(a):
    # your code here
    pass`,
        solution: `def bubble_passes(a):
    a = a[:]
    n = len(a)
    passes = 0
    for i in range(n - 1):
        passes += 1
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return passes`,
        tests: [
          { input: 'bubble_passes([5, 1, 2, 3, 4])', expected: '2' },
          { input: 'bubble_passes([2, 3, 4, 5, 1])', expected: '4' },
          { input: 'bubble_passes([1, 2, 3])', expected: '1' },
          { input: 'bubble_passes([1])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'elementary-sorts/bubble-passes', title: 'How many passes will bubble sort make?', level: 'interview', patterns: ['sorting'],
      statement: [
        { t: 'p', text: 'Bubble sort is run on `a` exactly as below. Return the value it would return, **without simulating it**: your solution must run in $O(n log n)$ for $n$ up to $10⁵$, where the simulation would take hours.' },
        { t: 'code', run: false, code: `def bubble_sort_passes(a):
    n, passes = len(a), 0
    for i in range(n - 1):
        passes += 1
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return passes`, lang: 'python' },
      ],
      examples: [
        { input: 'a = [2, 3, 4, 5, 1]', output: '4', explanation: 'The 1 has four larger items before it; it moves one step per pass. The loop limit $n − 1 = 4$ ends it without a verification pass.' },
        { input: 'a = [5, 1, 2, 3, 4]', output: '2', explanation: 'Every item has at most one larger item before it: one pass with swaps, one that finds none.' },
        { input: 'a = [3, 3, 1]', output: '2' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', 'Values are integers and may repeat.'],
      hints: [
        'Follow a single item $x$ through one pass. When does it move left, and by how much?',
        'In a pass, the item being carried right is the maximum of everything before it. So $x$ moves left by exactly one position if some item **strictly larger** than $x$ stands before it, and does not move left otherwise.',
        'Let $L(x)$ = the number of strictly larger items before $x$. Each pass lowers every positive $L(x)$ by exactly 1. So the number of passes with swaps is $M = max L(x)$.',
        'Computing every $L(x)$ is the hard part. Show that the item with the largest $L$ has no smaller item after it, so $L(x) = $ (its index) − (its index in the **stable** sorted order). Then a stable sort of the indices gives $M$.',
      ],
      bruteForce: {
        idea: 'Simulate the code.',
        code: `def bubble_passes(a):
    a = a[:]
    n, passes = len(a), 0
    for i in range(n - 1):
        passes += 1
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return passes`,
        time: '$O(n²)$ worst case', space: '$O(n)$',
      },
      optimized: {
        idea: '$M = max(i − pos(i))$ over all indices, where $pos(i)$ is the index of `a[i]` in the stable sorted order; the answer is $min(M + 1, n − 1)$ for $n ≥ 2$, and 0 otherwise.',
        code: `def bubble_passes(a):
    n = len(a)
    if n < 2:
        return 0
    order = sorted(range(n), key=lambda i: a[i])   # stable: ties by index
    M = max(i - p for p, i in enumerate(order))    # item at index i lands at p
    return min(M + 1, n - 1)`,
        time: '$O(n log n)$ for the sort', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**One pass, one item.** During a pass, the item at position $j$ when the comparison at $j$ happens is the maximum of the items scanned so far (the inner invariant of bubble sort). If some item strictly larger than $x$ stands before $x$, that maximum is $> x$ when it reaches $x$, so they swap and $x$ moves exactly one position left (it is then behind the carried item, so it is not reached again in this pass). If no strictly larger item precedes $x$, nothing swaps with $x$ from the left. **Exactly one** larger item passes $x$ per pass (the carried one), so $L(x)$, the number of strictly larger items before $x$, drops by exactly 1 per pass while positive. Hence after $M = max L(x)$ passes every $L(x)$ is 0, which means the list is sorted, and each of the first $M$ passes made a swap.' },
        { t: 'p', text: '**Counting passes.** If $M + 1 ≤ n − 1$, pass $M + 1$ finds no swap and the loop breaks: $M + 1$ passes. Otherwise $M = n − 1$ (no item has more than $n − 1$ items before it), and the `for` loop runs out after its $n − 1$ passes, before any verification pass. So the answer is $min(M + 1, n − 1)$, and 0 when $n < 2$ because the loop body never runs.' },
        { t: 'p', text: '**Computing $M$.** Let $d(x) = i − pos(x)$ with stable sorted position $pos$. Items before $x$ are either larger, or not larger; and $pos(x)$ counts items smaller than $x$ plus equal items before it. So $d(x) = L(x) − S(x)$, where $S(x)$ is the number of smaller items **after** $x$. Hence $d(x) ≤ L(x)$ and $max d ≤ M$. Conversely, let $x$ attain $M$. If some $y < x$ stood after $x$, then every item larger than $x$ before $x$ is larger than $y$ and before $y$, and so is $x$ itself: $L(y) ≥ M + 1$, a contradiction. So $S(x) = 0$ and $d(x) = M$. Therefore $M = max d$, which a stable sort of the indices computes in $O(n log n)$. (This is Knuth\'s result that bubble sort makes $1 + max$ of the inversion table passes.)' },
      ],
      tests: [
        { input: 'bubble_passes([2, 3, 4, 5, 1])', expected: '4' },
        { input: 'bubble_passes([5, 1, 2, 3, 4])', expected: '2' },
        { input: 'bubble_passes([3, 3, 1])', expected: '2' },
        { input: 'bubble_passes([1, 2, 3, 4])', expected: '1' },
        { input: 'bubble_passes([])', expected: '0' },
        { input: 'bubble_passes([2, 1])', expected: '1' },
        { input: 'bubble_passes([4, 3, 2, 1, 0, 9, 8])', expected: '5' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Selection sort:** put the minimum of the suffix at position $i$. Invariant: the prefix is sorted and $≤$ the suffix. Always $n(n − 1)/2$ comparisons, at most $n − 1$ swaps; not stable, not adaptive. Use it only when writes are expensive.',
      '**Insertion sort:** insert $a[i]$ into the sorted prefix by shifting larger items right. Shifts = inversions $I$; time $Θ(n + I)$: $Θ(n)$ sorted, $Θ(n²)$ average and worst, $O(nk)$ if every item is within $k$ of its place. Stable (strict `>`), in place, adaptive, online.',
      '**Bubble sort:** swap inverted neighbours in passes; the maximum bubbles to the end each pass. Swaps = $I$, best case $Θ(n)$ with early exit, but turtles move one step per pass, so it is the slowest of the three in practice.',
      'Loop guards: `while j >= 0 and a[j] > x`, bound first. Strict comparisons keep insertion and bubble sort stable.',
      'Measured (pure Python, random): selection 0.49 s, insertion 0.57 s, bubble 1.16 s for 4,000 items; `sorted` 0.0009 s. On nearly sorted data with far-moved items, bubble sort was 300× slower than insertion sort.',
      'Binary insertion sort cuts comparisons to $O(n log n)$ but not moves: still $Θ(n²)$. Shell sort ([Advanced]) inserts with long gaps first: about $n^1.3$ comparisons measured with Ciura\'s gaps.',
      'Insertion sort is the small-case sort inside Timsort, introsort and Java\'s sort (below 16 to 64 items), and the right choice for tiny, nearly sorted or streaming input. For anything large and random, use `sorted`.',
    ],
    complexity: [
      { operation: 'selection sort', worst: '$Θ(n²)$ in every case', space: '$O(1)$', why: '$n(n − 1)/2$ comparisons regardless of order.' },
      { operation: 'insertion sort', worst: '$Θ(n + I)$: $Θ(n)$ to $Θ(n²)$', space: '$O(1)$', why: 'One shift per inversion.' },
      { operation: 'bubble sort (early exit)', worst: '$Θ(n)$ best, $Θ(n²)$ average and worst', space: '$O(1)$', why: 'One swap per inversion; up to $n − 1$ passes.' },
      { operation: '$k$-sorted input', worst: '$O(nk)$ insertion, $O(n log k)$ heap', space: '$O(1)$ / $O(k)$', why: '$I ≤ 2nk$; the minimum is among the next $k + 1$ items.' },
    ],
    templates: [
      { id: 'tpl-insertion', title: 'Insertion sort', code: `for i in range(1, len(a)):
    x, j = a[i], i - 1
    while j >= 0 and a[j] > x:
        a[j + 1] = a[j]
        j -= 1
    a[j + 1] = x` },
      { id: 'tpl-selection', title: 'Selection sort', code: `for i in range(len(a) - 1):
    m = min(range(i, len(a)), key=a.__getitem__)   # index of the minimum
    a[i], a[m] = a[m], a[i]` },
      { id: 'tpl-sorted-insert', title: 'Keep a list sorted as items arrive', code: `from bisect import insort
items = []
for x in stream:
    insort(items, x)       # O(log n) search + O(n) shift; stable (after equals)` },
    ],
  },

  flashcards: [
    { id: 'fc-sel', front: 'Selection sort: comparisons and swaps?', back: 'Always $n(n − 1)/2$ comparisons; at most $n − 1$ swaps. Not stable, not adaptive.' },
    { id: 'fc-ins', front: 'Insertion sort running time?', back: '$Θ(n + I)$ for $I$ inversions: $Θ(n)$ sorted, $Θ(n²)$ reversed and on average ($I ≈ n²/4$).' },
    { id: 'fc-ins-props', front: 'Insertion sort properties?', back: 'Stable (strict `>`), in place, adaptive, online.' },
    { id: 'fc-bubble', front: 'Bubble sort invariant?', back: 'After $p$ passes, the last $p$ positions hold the $p$ largest items in order. Early exit: a pass with no swaps means sorted.' },
    { id: 'fc-turtle', front: 'Turtle in bubble sort?', back: 'A small item near the end: moves one position left per pass, so it can force $n − 1$ passes.' },
    { id: 'fc-same-swaps', front: 'Swaps of bubble sort vs shifts of insertion sort?', back: 'Equal: both are exactly the number of inversions.' },
    { id: 'fc-sel-unstable', front: 'Counterexample: selection sort unstable', back: '`[2a, 2b, 1]` → swap 1 with `2a` → `[1, 2b, 2a]`.' },
    { id: 'fc-binins', front: 'Binary insertion sort complexity?', back: '$O(n log n)$ comparisons, but $Θ(n²)$ moves, so $Θ(n²)$ time.' },
    { id: 'fc-ksorted', front: 'Sort a k-sorted array?', back: 'Insertion sort $O(nk)$, or a min-heap of $k + 1$ items: $O(n log k)$.' },
    { id: 'fc-hybrid', front: 'Where does insertion sort run inside library sorts?', back: 'Small pieces: Timsort runs below 32–64 (binary insertion), introsort ≤ 16, Java below 47.' },
    { id: 'fc-guard', front: 'Insertion sort loop guard?', back: '`while j >= 0 and a[j] > x`: bound first, or `a[-1]` reads the last item.' },
    { id: 'fc-shell', front: 'Shell sort in one line?', back: 'Insertion sort on items $g$ apart for decreasing gaps ending at 1; about $n^1.3$ measured with good gaps; not stable.' },
  ],
};
