// Chapter 46 · Intervals. Data only (schema v1).
// Chapter 29 (sorting-fundamentals) promised "sort by start, one sweep" for merging; chapter 40
// (prefix-sums) showed that a sweep over +1/−1 events is a difference array on compressed
// coordinates; chapter 25 solved My Calendar with floor/ceiling on a balanced BST; chapter 31 solved
// the skyline by divide and conquer. This chapter is the interval toolkit: closed vs half-open and the
// overlap test (proved), sort by start (merge, insert, intersections, covered intervals), sort by end
// (activity selection with a stays-ahead proof and three counterexamples, arrows/stabbing points),
// meeting rooms (depth = rooms, sweep vs heap, tie order), offline queries with a heap, and the skyline
// sweep [Advanced]. Chapter 47 (greedy) generalises the proof techniques used here.

// A timeline: one row per half-open interval [s, e), one column per unit [t, t + 1), t = 0 … T − 1.
// At most 8 columns, so the grid fits a phone screen (grids do not scroll).
const TL = (ivs, T, hlRows = [], countRow = false) => {
  const cells = ivs.map(([s, e]) => Array.from({ length: T }, (_, t) => (t >= s && t < e ? '■' : '·')));
  const highlight = [];
  hlRows.forEach((r) => ivs[r] && Array.from({ length: T }, (_, t) => { if (t >= ivs[r][0] && t < ivs[r][1]) highlight.push([r, t]); }));
  if (countRow) cells.push(Array.from({ length: T }, (_, t) => ivs.filter(([s, e]) => t >= s && t < e).length));
  return { kind: 'grid', cells, highlight };
};
const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

const ROOMS = [[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]];
const SELECT = [[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]];

export default {
  schemaVersion: 1,
  id: 'intervals',

  // A — objectives
  objectives: [
    'Choose and state an interval convention (**closed** $[s, e]$ or **half-open** $[s, e)$), and prove the overlap test: two intervals overlap exactly when each starts before the other ends.',
    '**Sort by start** to merge overlapping intervals, insert into a sorted disjoint list, intersect two lists and remove covered intervals, each with an invariant that proves it.',
    '**Sort by end** to choose the most non-overlapping intervals (activity selection) and the fewest points that stab every interval; prove the choice with a "greedy stays ahead" argument, and refute earliest-start, shortest-first and fewest-conflicts with counterexamples.',
    'Compute the rooms needed for a set of meetings as the **maximum depth**, by a sweep over start/end events (a difference array on sorted coordinates) or by a min-heap of end times; prove depth is both a lower bound and achievable, and get ties right.',
    'Recognise sweep-line problems (union length, free time, point of maximum overlap, offline queries, the skyline [Advanced]) and know when a dynamic interval set needs a balanced BST instead.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'sorting-fundamentals': 'You need sorting with a key (`sorted(iv, key=lambda x: x[1])`), the fact that tuples and lists sort field by field (so `sorted(intervals)` orders by start, then end), and that sorting costs $O(n log n)$, usually the dominant term here.',
    heaps: 'You need a min-heap with `heapq` (push, pop, peek at `h[0]` in $O(1)$) and `(key, tiebreak)` tuples. Meeting rooms keeps the end times of rooms in use in a heap; the skyline and offline queries use lazy deletion ([Heap Patterns](#heap-patterns) covers the patterns).',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A calendar is a list of intervals. "Can I fit a 30-minute call?", "how many conference rooms does this schedule need?", "when is everyone free?" and "which meetings can I attend without overlap if I want as many as possible?" are all questions about intervals, and so are reservations, CPU time slices, genome segments, TCP sequence ranges and the time ranges of log files.' },
    { t: 'p', text: 'Nearly every interval algorithm starts the same way: **sort**, then sweep once from left to right keeping a tiny amount of state. The sort key is the decision that matters. Sorting by **start** makes overlapping intervals neighbours, which is what merging needs. Sorting by **end** puts first the interval that frees the timeline soonest, which is what choosing the most intervals needs. Picking the wrong key gives code that passes the examples and fails on the counterexamples in this chapter.' },
    { t: 'predict', prompt: 'Meetings $[1, 5)$ and $[5, 10)$: one ends at 5, the other starts at 5. Half-open intervals: does one room suffice?', accept: ['yes', 'y', '1', 'one'], placeholder: 'yes or no', explain: '**Yes.** A half-open meeting $[1, 5)$ includes 1 but not 5, so it is over when the next one starts. With closed intervals $[1, 5]$ and $[5, 10]$ they would share the point 5 and overlap. The convention changes the answer, so say which one you use before you write the overlap test.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'model', title: 'Conventions and the overlap test', label: 'essential',
      blocks: [
        { t: 'p', text: 'An interval is a pair `[start, end]` with $start ≤ end$. Two conventions are common, and problems rarely say which they use, so decide and say it:' },
        { t: 'table', head: ['convention', 'contains $x$ when', 'touching $[1, 5]$ and $[5, 9]$', 'typical use'], rows: [
          ['closed $[s, e]$', '$s ≤ x ≤ e$', 'overlap (they share 5)', 'merge intervals, balloons, day ranges ("days 3 to 7")'],
          ['half-open $[s, e)$', '$s ≤ x < e$', 'do not overlap', 'meetings, bookings, time slices, Python ranges `range(s, e)`'],
        ] },
        { t: 'formula', text: 'half-open:  [a, b) and [c, d) overlap  ⇔  a < d and c < b' },
        { t: 'formula', text: 'closed:  [a, b] and [c, d] overlap  ⇔  a ≤ d and c ≤ b', caption: 'Each starts before the other ends. The only difference is strict against non-strict comparison.' },
        { t: 'callout', tone: 'proof', title: 'Why the test is right', blocks: [
          { t: 'p', text: 'Take non-empty half-open intervals. They are **disjoint** exactly when one lies entirely to the left of the other: either $[a, b)$ ends by the time $[c, d)$ starts ($b ≤ c$), or the reverse ($d ≤ a$). (If neither holds, the larger of the two starts, $max(a, c)$, is smaller than both ends and so lies in both.) Overlap is the negation: $not(b ≤ c or d ≤ a)$, which is $c < b$ and $a < d$. For closed intervals the same argument with "ends before the other starts" meaning $b < c$ gives $a ≤ d$ and $c ≤ b$. ∎' },
        ] },
        { t: 'p', text: 'Two consequences are used everywhere below. The **intersection** of two overlapping intervals is $[max(a, c), min(b, d)]$ (with the same brackets). Interval $[c, d]$ **covers** $[a, b]$ when $c ≤ a$ and $b ≤ d$. And once intervals are sorted by start, an interval can only overlap later intervals that start **before it ends**, which is why one pass suffices.' },
        { t: 'p', text: '**Integer endpoints.** If the problem talks about whole days, "days 3 to 7" is the closed $[3, 7]$, which is the half-open $[3, 8)$. Converting to half-open (add 1 to every end) lets one overlap test and one tie rule serve every problem; many bugs are mixed conventions inside one solution.' },
      ],
    },
    {
      id: 'merge', title: 'Sort by start: merging overlapping intervals', label: 'essential',
      blocks: [
        { t: 'p', text: 'To merge a set of intervals into the fewest disjoint blocks with the same union, sort by start and keep the merged blocks in a list. Each new interval either overlaps the **last** block, which it extends, or starts after the last block ends, which opens a new block (listing 1). Only the last block is ever compared.' },
        { t: 'callout', tone: 'proof', title: 'Invariant: the blocks are the merged union of what was processed', blocks: [
          { t: 'p', text: 'After processing the first $i$ intervals in sorted order, `out` is a list of blocks, sorted, with a gap between consecutive blocks (each ends strictly before the next starts), whose union equals the union of those $i$ intervals.' },
          { t: 'p', text: '**Maintenance.** The next interval $[s, e]$ starts at or after every processed start, in particular at or after the start of the last block. It cannot meet any earlier block: those end strictly before the last block starts, which is $≤ s$. So only the last block can overlap it. If $s ≤$ the last end, their union is one interval, `[last start, max(last end, e)]`. Otherwise $s$ is beyond the last end, the new interval forms a block of its own, and a gap separates them. Both keep the invariant. **Termination:** after all $n$, the blocks are disjoint and cover exactly the union, and no two can be merged, so their number is the smallest possible. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Two tempting shortcuts', blocks: [
          { t: 'p', text: '**Comparing with the previous interval instead of the merged block.** On `[[1, 10], [2, 3], [4, 5]]`, $[4, 5]$ does not overlap the previous interval $[2, 3]$, so the shortcut opens a new block and returns three blocks. But $[4, 5]$ is inside $[1, 10]$: the answer is `[[1, 10]]`. The merged block\'s end, $max$ of all ends so far, is the right comparison.' },
          { t: 'p', text: '**Writing the end as `e` instead of `max(last end, e)`.** Same input: merging $[2, 3]$ into $[1, 10]$ would shrink the block to $[1, 3]$. An interval that overlaps can lie entirely inside the block.' },
        ] },
        { t: 'p', text: '**Cost:** $O(n log n)$ for the sort plus $O(n)$ for the pass; $O(n)$ for the output. Without sorting, merging needs repeated passes or comparisons of every pair, $O(n²)$. Measured on $10⁶$ random intervals in CPython: sorting the list of `[s, e]` pairs alone took 2.5 s, the merge pass after it about 0.9 s. Sorting pairs is slower than sorting numbers because each comparison compares two lists.' },
        { t: 'p', text: '**Insert into a sorted, disjoint list** (listing 2) needs no sort: copy the intervals that end before the new one starts, absorb every interval that starts by the (growing) new end, then copy the rest. $O(n)$, and $O(n)$ is also the output size. A binary search finds the two boundaries in $O(log n)$, but building the new list is still $O(n)$; when bookings arrive one at a time and must be checked fast, keep them in a balanced BST keyed by start ([Red-Black Trees](#red-black-trees) solved My Calendar that way in $O(log n)$ per booking).' },
        { t: 'p', text: '**Sorted, disjoint lists combine with two pointers.** To intersect two such lists, compare the current interval of each; record their intersection if they overlap; then advance the one that **ends first**, because it cannot meet anything later in the other list (practice problem 4). Union and difference work the same way.' },
      ],
    },
    {
      id: 'covered', title: 'Sort keys with a second field', label: 'essential',
      blocks: [
        { t: 'p', text: '`sorted(intervals)` orders by start and, for equal starts, by end. Some problems need a different tie order. To remove every interval covered by another (practice problem 2), sort by start ascending and **end descending**: then among intervals with the same start, the longest comes first, and an interval is covered exactly when its end is $≤$ the largest end seen so far.' },
        { t: 'callout', tone: 'counterexample', title: 'Why the tie order matters', blocks: [
          { t: 'p', text: 'With `[[1, 2], [1, 4]]` sorted by `(start, end)`, $[1, 2]$ comes first and sets the largest end to 2; then $[1, 4]$ has end $4 > 2$ and is kept, and $[1, 2]$ was already kept: 2 intervals. But $[1, 4]$ covers $[1, 2]$, so the answer is 1. With `key=lambda iv: (iv[0], -iv[1])`, $[1, 4]$ comes first, and $[1, 2]$ is recognised as covered.' },
        ] },
        { t: 'p', text: 'The general lesson: before writing the sweep, ask which interval must be seen **first** when keys tie, and encode it in the key. The same question decides the order of start and end events at equal times in a sweep line (below).' },
      ],
    },
    {
      id: 'select', title: 'Sort by end: the most non-overlapping intervals', label: 'essential',
      blocks: [
        { t: 'p', text: '**Activity selection:** from $n$ half-open intervals, choose as many as possible with no two overlapping. The greedy rule: sort by **end**; scan; take an interval whenever it starts at or after the end of the last one taken (listing 3). Intuition: the interval that ends first leaves the most room for everything else.' },
        { t: 'figure', diagram: TL(SELECT, 8, [1, 2, 3, 4]), caption: 'Five half-open intervals on a timeline (each ■ is one time unit). Sorted by end, the greedy takes $[1, 3)$, $[3, 5)$, $[5, 7)$, $[7, 8)$ (highlighted): four. Sorted by start, it would take $[0, 8)$ first and nothing else fits: one.' },
        { t: 'callout', tone: 'proof', title: 'Greedy stays ahead', blocks: [
          { t: 'p', text: 'Let the greedy choose $g₁, g₂, …, gₖ$ and let $o₁, o₂, …, oₘ$ be any optimal choice, both listed by end time (disjoint intervals listed by end are also listed by start). **Claim:** $end(gᵣ) ≤ end(oᵣ)$ for every $r ≤ min(k, m)$.' },
          { t: 'p', text: '**Base.** $g₁$ is the interval with the smallest end of all, so $end(g₁) ≤ end(o₁)$. **Step.** Suppose $end(gᵣ) ≤ end(oᵣ)$. Then $start(oᵣ₊₁) ≥ end(oᵣ) ≥ end(gᵣ)$, so $oᵣ₊₁$ is compatible with $gᵣ$, and it ends after $gᵣ$ (non-empty: $end(oᵣ₊₁) > start(oᵣ₊₁) ≥ end(gᵣ)$), so the scan reaches it after taking $gᵣ$. The greedy takes the first compatible interval it reaches, so $end(gᵣ₊₁) ≤ end(oᵣ₊₁)$.' },
          { t: 'p', text: '**Conclusion.** If $m > k$, then $oₖ₊₁$ starts at or after $end(oₖ) ≥ end(gₖ)$ and the greedy would have taken some interval after $gₖ$: a contradiction. So $k ≥ m$, and the greedy is optimal. ∎ (This is the template for chapter 47\'s "stays ahead" proofs.)' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Three plausible rules that fail', blocks: [
          { t: 'list', items: [
            '**Earliest start first.** `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`: takes $[0, 8)$, then nothing fits: 1 against the optimum 4 (the figure above).',
            '**Shortest first.** `[[1, 5], [4, 7], [6, 10]]`: the shortest, $[4, 7)$, overlaps both others: 1 against the optimum 2 ($[1, 5)$ and $[6, 10)$).',
            '**Fewest conflicts first.** Take four touching intervals $[0, 3), [3, 6), [6, 9), [9, 12)$, a short $[5, 7)$ that overlaps only the middle two, three copies of $[2, 4)$ and three copies of $[8, 10)$. $[5, 7)$ has the fewest conflicts (2) and is taken first, which removes $[3, 6)$ and $[6, 9)$; whatever the tie-break, the greedy then gets 3 in all, against the optimum 4. (Checked by computer with four different tie-breaks: always 3. A random search over 400,000 instances of up to 9 intervals, ties broken by earliest end, found no failure at all, which shows how rare the bad cases can be and why passing tests do not prove a greedy.)',
          ] },
        ] },
        { t: 'p', text: '**Two problems with the same answer.** "Remove the fewest intervals so the rest do not overlap" is $n −$ (the most non-overlapping), so the same greedy solves it. "Shoot the fewest arrows (points) so that every **closed** interval contains one" (practice problem 3) is solved by sorting by end and shooting at the end of the first unpierced interval. The number of arrows equals the maximum number of pairwise disjoint intervals: any set of disjoint intervals needs one arrow each (lower bound), and the greedy\'s arrows sit at the ends of intervals that are pairwise disjoint (each one starts after the previous arrow), so it meets the bound.' },
      ],
    },
    {
      id: 'rooms', title: 'Meeting rooms: depth, sweep lines and heaps', label: 'essential',
      blocks: [
        { t: 'p', text: 'How many rooms does a set of half-open meetings need? Define the **depth** at time $t$ as the number of meetings in progress at $t$, and the depth of the set as its maximum over all $t$. **Theorem: the minimum number of rooms equals the depth.**' },
        { t: 'figure', diagram: TL(ROOMS, 8, [0, 1, 2], true), caption: 'Meetings `[[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]`; the last row counts the meetings in progress in each time unit. The maximum, 3 at time 2 (highlighted rows), is the number of rooms needed.' },
        { t: 'callout', tone: 'proof', title: 'Rooms = depth', blocks: [
          { t: 'p', text: '**Lower bound.** At a time $t$ of maximum depth $d$, $d$ meetings are all in progress, pairwise overlapping, so no two can share a room: at least $d$ rooms.' },
          { t: 'p', text: '**Achievable.** Process meetings by start time, and reuse a room whenever one is free (listing 5). A new room is opened for a meeting starting at $s$ only when every open room is busy at $s$: if $r$ rooms are open, $r$ earlier meetings are in progress at $s$, and with the new one the depth at $s$ is $r + 1$. So the number of rooms never exceeds the depth. ∎' },
        ] },
        { t: 'p', text: '**Method 1: sweep line** (listing 4). Turn each meeting into two events, $(s, +1)$ and $(e, −1)$, sort them, and keep a running total: it is the number of meetings in progress, and its maximum is the depth. This is exactly the **difference array** of [Prefix Sums and Difference Arrays](#prefix-sums) ("$+1$ at the start, $−1$ just after the end, then a running sum") on sorted coordinates instead of an array index per time unit, so it works for times up to $10⁹$.' },
        { t: 'callout', tone: 'warning', title: 'Ties decide the answer', blocks: [
          { t: 'p', text: 'At equal times, the order of events changes the running maximum. For half-open meetings, an end at time 5 frees the room **before** a start at 5 uses it, so $−1$ must come first. The tuples `(5, -1)` and `(5, 1)` sort exactly that way, so `events.sort()` is correct; sorting `(time, +1 for start, 0 for end)`-style keys the other way reports 2 rooms for `[[1, 5], [5, 10]]`. For **closed** intervals the opposite holds: starts first, because $[1, 5]$ and $[5, 10]$ share the point 5 (coding exercise 3).' },
        ] },
        { t: 'p', text: '**Method 2: a min-heap of end times** (listing 5). Process meetings by start; the heap holds the end times of rooms in use; if the earliest end is $≤$ the new start, that room is free: reuse it, otherwise open a new room. The heap\'s final size is the number of rooms, and storing `(end, room)` also tells you **which** room each meeting gets, which the sweep cannot. Both are $O(n log n)$. Measured on $10⁶$ meetings: sweep (two sorts of numbers) 1.9 s, heap (one sort of pairs plus heap operations) 4.4 s; the quadratic "count the meetings containing each start" took 0.58 s at $n = 2,500$ and 2.34 s at $n = 5,000$, against 0.002 s and 0.005 s.' },
        { t: 'p', text: 'Variants: "can one person attend all meetings?" is depth $≤ 1$, checked by sorting and comparing neighbours (practice problem 1); "the point covered by the most intervals" is the time where the sweep reaches its maximum; car pooling and flight bookings ([Prefix Sums and Difference Arrays](#prefix-sums)) are sweeps with weights instead of $±1$; "meeting rooms III" (practice problem 6) adds a rule for which room is chosen and needs two heaps.' },
      ],
    },
    {
      id: 'sweep', title: 'Sweep lines in general', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **sweep line** moves across the coordinate axis and stops only at **events** (starts, ends, queries), sorted once. Between two consecutive events nothing changes, so the state is updated only at events: $O(n log n)$ for the sort and $O(n)$ or $O(n log n)$ for the scan, independent of how large the coordinates are.' },
        { t: 'table', head: ['question', 'state kept during the sweep', 'cost'], rows: [
          ['total length covered by the union', 'merged blocks (merge, then sum lengths)', '$O(n log n)$'],
          ['free time common to everyone', 'merged busy blocks; answer = the gaps between them', '$O(n log n)$'],
          ['point covered by the most intervals', 'running count of open intervals', '$O(n log n)$'],
          ['for each query point, the smallest interval containing it', 'heap of intervals started so far, lazily dropping ended ones (practice problem 5)', '$O((n + q) log n)$'],
          ['outline of overlapping rectangles (skyline)', 'heap of active heights, lazily dropping ended buildings [Advanced]', '$O(n log n)$'],
        ] },
        { t: 'p', text: '**Offline queries.** When all queries are known in advance, sort them too and answer them in sweep order, then put the answers back in the original order (keep each query\'s index). An interval that ended before the current query can be discarded for good, because later queries are further right: that one-way property is what makes lazy deletion from a heap correct.' },
      ],
    },
    {
      id: 'skyline', title: 'The skyline by sweeping with a heap', label: 'advanced',
      blocks: [
        { t: 'p', text: '[Divide and Conquer](#divide-and-conquer) built the skyline by merging two half-skylines. The sweep version is often easier to write correctly (listing 6). Events are the left edges `(left, −height, right)` and the right edges `(right, 0, 0)`, sorted. A max-heap holds the **active** buildings as `(−height, right)`, with a ground entry of height 0 that never ends. At each event, first pop buildings whose right edge is $≤ x$ (lazy deletion: they may have ended long ago but stayed in the heap until they reached the top), then push the building if this is a left edge, and emit `[x, height]` if the tallest active height changed.' },
        { t: 'p', text: '**Why the event order works.** At equal $x$, left edges sort before right edges (their second field is negative), and taller left edges first. So when a building ends at $x$ where another begins, the beginning one is pushed before the height is read, and there is no false dip to the lower height; and only the tallest start at an $x$ can change the outline, so each $x$ produces at most one key point. Each building is pushed and popped once: $O(n log n)$.' },
        { t: 'p', text: '**Dynamic interval sets.** Everything above sorts a fixed set. When intervals are inserted and deleted between queries, use a balanced BST keyed by start (floor/ceiling to find neighbours, [Red-Black Trees](#red-black-trees)), an **interval tree** (a BST augmented with the maximum end in each subtree, answering "any interval overlapping $q$?" in $O(log n)$), or a [Segment Tree](#segment-trees) over compressed coordinates for counts and maxima over ranges.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: TL(SELECT, 8, [1, 2, 3, 4]), caption: 'Activity selection on `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`: sorted by end, the greedy takes the four short intervals (highlighted). The long interval that starts first blocks all of them. Static figures: no interval visualizer is planned.' },
    { diagram: TL(ROOMS, 8, [0, 1, 2], true), caption: 'Depth of `[[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]`: the bottom row counts meetings in progress per time unit. Its maximum, 3, is the number of rooms (section D proves it).' },
    { diagram: A(['(0, +1)', '(1, +1)', '(2, +1)', '(3, −1)', '(3, −1)', '(4, +1)', '(5, −1)', '(5, +1)', '(7, −1)', '(8, −1)'], [2], {}), caption: 'The same meetings as sorted events. The running total is 1, 2, **3**, 2, 1, 2, 1, 2, 1, 0. At time 5, the end $(5, −1)$ sorts before the start $(5, +1)$: the room frees first.' },
    { diagram: A(['[1, 3]', '[2, 6]', '[8, 10]', '[15, 18]'], [0, 1], {}), caption: 'Merging closed intervals sorted by start: $[2, 6]$ starts before the last block $[1, 3]$ ends, so they merge into $[1, 6]$; $[8, 10]$ and $[15, 18]$ each start after the last block ends and open new blocks.' },
  ],

  // F — code
  code: [
    {
      id: 'merge', title: 'Merge overlapping intervals',
      code: `def merge_intervals(intervals):
    """Merge overlapping closed intervals [s, e]; touching ones ([1, 4], [4, 5]) merge too."""
    out = []
    for s, e in sorted(intervals):                 # by start (then end)
        if out and s <= out[-1][1]:                # overlaps the last merged block
            out[-1][1] = max(out[-1][1], e)        # extend it (e may lie inside it)
        else:
            out.append([s, e])                     # a gap: start a new block
    return out

print(merge_intervals([[1, 3], [2, 6], [8, 10], [15, 18]]))   # [[1, 6], [8, 10], [15, 18]]
print(merge_intervals([[1, 4], [4, 5]]))                      # [[1, 5]]
print(merge_intervals([[1, 10], [2, 3], [4, 5]]))             # [[1, 10]]`,
      walkthrough: [
        { lines: [4, 4], text: '`sorted` returns a new list ordered by start, then end; the input is not changed. $O(n log n)$.' },
        { lines: [5, 6], text: 'Closed intervals: touching ($s$ equal to the last end) counts as overlap, hence `<=`. Only the **last** block can meet the new interval (section D\'s invariant). `max` keeps the block from shrinking when the new interval lies inside it.' },
        { lines: [7, 8], text: 'Otherwise there is a gap. A new list `[s, e]` is appended, so later extensions never modify the caller\'s intervals.' },
      ],
      tests: [
        { input: 'merge_intervals([])', expected: '[]' },
        { input: 'merge_intervals([[5, 7], [1, 2], [2, 4], [6, 6]])', expected: '[[1, 4], [5, 7]]' },
        { input: 'merge_intervals([[1, 2], [3, 4]])', expected: '[[1, 2], [3, 4]]' },
      ],
    },
    {
      id: 'insert', title: 'Insert into a sorted, disjoint list',
      code: `def insert_interval(intervals, new):
    """intervals: sorted by start, pairwise disjoint (closed). Insert new and merge."""
    out, i, n = [], 0, len(intervals)
    s, e = new
    while i < n and intervals[i][1] < s:          # 1. ends before new starts: unchanged
        out.append(intervals[i])
        i += 1
    while i < n and intervals[i][0] <= e:         # 2. overlaps the growing new interval
        s = min(s, intervals[i][0])
        e = max(e, intervals[i][1])
        i += 1
    out.append([s, e])
    out.extend(intervals[i:])                     # 3. starts after new ends: unchanged
    return out

print(insert_interval([[1, 3], [6, 9]], [2, 5]))                              # [[1, 5], [6, 9]]
print(insert_interval([[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]))   # [[1, 2], [3, 10], [12, 16]]
print(insert_interval([], [5, 7]))                                            # [[5, 7]]`,
      walkthrough: [
        { lines: [5, 7], text: 'Phase 1. The list is disjoint and sorted by start, so it is also sorted by end: once an interval ends at or after $s$, so do all later ones.' },
        { lines: [8, 11], text: 'Phase 2. Every remaining interval ends at or after $s$, so it overlaps $[s, e]$ exactly when it starts by $e$. Absorbing it can raise $e$, and the next comparison uses the raised $e$.' },
        { lines: [12, 13], text: 'Phase 3. The first interval that starts after $e$, and all later ones, are untouched. $O(n)$ in total, which is also the size of the output.' },
      ],
      tests: [
        { input: 'insert_interval([[3, 4]], [1, 2])', expected: '[[1, 2], [3, 4]]' },
        { input: 'insert_interval([[1, 2]], [3, 4])', expected: '[[1, 2], [3, 4]]' },
        { input: 'insert_interval([[1, 5]], [2, 3])', expected: '[[1, 5]]' },
        { input: 'insert_interval([[1, 2], [5, 6]], [2, 5])', expected: '[[1, 6]]' },
      ],
    },
    {
      id: 'select', title: 'The most non-overlapping intervals (sort by end)',
      code: `def max_non_overlapping(intervals):
    """Most pairwise non-overlapping half-open intervals [s, e) (s < e) that can be chosen."""
    count, last_end = 0, float('-inf')
    for s, e in sorted(intervals, key=lambda iv: iv[1]):   # by end
        if s >= last_end:              # compatible with everything chosen so far
            count += 1
            last_end = e
    return count

def erase_overlap_intervals(intervals):
    """Fewest removals so that the remaining intervals do not overlap."""
    return len(intervals) - max_non_overlapping(intervals)

print(max_non_overlapping([[1, 2], [2, 3], [3, 4], [1, 3]]))      # 3
print(erase_overlap_intervals([[1, 2], [2, 3], [3, 4], [1, 3]]))  # 1
print(erase_overlap_intervals([[1, 2], [1, 2], [1, 2]]))          # 2`,
      walkthrough: [
        { lines: [4, 4], text: 'The key decision: **end**, not start. Ties in the end can go in any order: taking any one of them leaves the same `last_end`.' },
        { lines: [5, 7], text: 'Half-open, so an interval starting exactly at `last_end` is compatible. Only the end of the last chosen interval matters, because everything chosen earlier ends even sooner.' },
        { lines: [10, 12], text: 'Keeping the most is the same as removing the fewest.' },
      ],
      tests: [
        { input: 'max_non_overlapping([])', expected: '0' },
        { input: 'max_non_overlapping([[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]])', expected: '4' },
        { input: 'max_non_overlapping([[1, 5], [4, 7], [6, 10]])', expected: '2' },
        { input: 'erase_overlap_intervals([[1, 2], [2, 3]])', expected: '0' },
      ],
    },
    {
      id: 'rooms-sweep', title: 'Meeting rooms by a sweep over events',
      code: `def min_meeting_rooms(meetings):
    """Fewest rooms for half-open meetings [s, e): the most in progress at once."""
    events = []
    for s, e in meetings:
        events.append((s, 1))      # a meeting starts: +1
        events.append((e, -1))     # a meeting ends: -1
    events.sort()                  # at equal times, (t, -1) sorts before (t, 1): free first
    rooms = best = 0
    for _, delta in events:
        rooms += delta             # meetings in progress just after this event
        best = max(best, rooms)
    return best

print(min_meeting_rooms([[0, 30], [5, 10], [15, 20]]))   # 2
print(min_meeting_rooms([[1, 5], [5, 10]]))              # 1
print(min_meeting_rooms([[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]))   # 3`,
      walkthrough: [
        { lines: [3, 6], text: 'Each meeting becomes a $+1$ and a $−1$: a difference array on the event times ([Prefix Sums](#prefix-sums)).' },
        { lines: [7, 7], text: 'Sorting tuples orders by time, then by the second field, so an end ($−1$) at time $t$ comes before a start ($+1$) at $t$: exactly the half-open rule. For closed intervals the starts would have to come first.' },
        { lines: [8, 11], text: 'The running total is the depth just after each event; its maximum is the number of rooms (theorem in section D).' },
      ],
      tests: [
        { input: 'min_meeting_rooms([])', expected: '0' },
        { input: 'min_meeting_rooms([[7, 10], [2, 4]])', expected: '1' },
        { input: 'min_meeting_rooms([[1, 5], [2, 5], [3, 5]])', expected: '3' },
      ],
    },
    {
      id: 'rooms-heap', title: 'Assigning rooms with a min-heap of end times',
      code: `import heapq

def assign_rooms(meetings):
    """Give each half-open meeting a room number, using as few rooms as possible."""
    order = sorted(range(len(meetings)), key=lambda i: meetings[i][0])   # by start
    busy = []                  # (end, room) for the rooms in use
    room_of = [0] * len(meetings)
    rooms = 0
    for i in order:
        s, e = meetings[i]
        if busy and busy[0][0] <= s:       # the room that frees first is free by s
            _, r = heapq.heappop(busy)
        else:
            r, rooms = rooms, rooms + 1    # every room is busy: open a new one
        room_of[i] = r
        heapq.heappush(busy, (e, r))
    return rooms, room_of

print(assign_rooms([[0, 30], [5, 10], [15, 20]]))   # (2, [0, 1, 1])
print(assign_rooms([[1, 5], [5, 10]]))              # (1, [0, 0])`,
      walkthrough: [
        { lines: [5, 5], text: 'Process by start time, but remember original positions so the answer lines up with the input.' },
        { lines: [11, 14], text: 'If even the earliest-ending room is still busy at $s$, all are: $r$ meetings are in progress, so the depth is at least $r + 1$ and a new room is justified (section D\'s proof).' },
        { lines: [15, 16], text: 'The room is busy until $e$. $O(log n)$ per meeting.' },
      ],
      tests: [
        { input: 'assign_rooms([])', expected: '(0, [])' },
        { input: 'assign_rooms([[2, 3], [1, 4], [3, 5]])', expected: '(2, [1, 0, 1])' },
        { input: "assign_rooms([[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]])[0]", expected: '3' },
      ],
    },
    {
      id: 'skyline', title: 'The skyline by a sweep with a heap [Advanced]',
      code: `import heapq

def skyline(buildings):
    """buildings: [left, right, height]. Key points [x, height] of the outline."""
    events = sorted([(l, -h, r) for l, r, h in buildings] + [(r, 0, 0) for _, r, _ in buildings])
    live = [(0, float('inf'))]          # max-heap of (-height, right); the ground never ends
    out = []
    for x, neg_h, r in events:
        while live[0][1] <= x:          # lazily drop buildings that have ended by x
            heapq.heappop(live)
        if neg_h:                       # a left edge: the building becomes active
            heapq.heappush(live, (neg_h, r))
        top = -live[0][0]
        if not out or out[-1][1] != top:
            out.append([x, top])
    return out

print(skyline([[2, 9, 10], [3, 7, 15], [5, 12, 12], [15, 20, 10], [19, 24, 8]]))
# [[2, 10], [3, 15], [7, 12], [12, 0], [15, 10], [20, 8], [24, 0]]`,
      walkthrough: [
        { lines: [5, 5], text: 'Left edges carry $−h$ (so taller ones sort first and before right edges at the same $x$); right edges carry 0.' },
        { lines: [9, 10], text: 'Lazy deletion: a building that ended stays in the heap until it reaches the top. Only the top matters, so buried dead entries do no harm.' },
        { lines: [13, 15], text: 'Emit a key point only when the tallest active height changes.' },
      ],
      tests: [
        { input: 'skyline([[0, 2, 3], [2, 5, 3]])', expected: '[[0, 3], [5, 0]]' },
        { input: 'skyline([[1, 2, 1], [1, 2, 2], [1, 2, 3]])', expected: '[[1, 3], [2, 0]]' },
        { input: 'skyline([])', expected: '[]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'merge $n$ intervals', best: '$O(n log n)$', average: '$O(n log n)$', worst: '$O(n log n)$', space: '$O(n)$', why: 'The sort dominates; the pass is $O(n)$ because each interval is compared once, with the last block only. Already sorted input: Timsort makes the sort $O(n)$.' },
      { operation: 'insert into a sorted disjoint list', worst: '$O(n)$', space: '$O(n)$', why: 'Each interval is copied or absorbed once. Binary search finds the boundaries in $O(log n)$, but the new list is $O(n)$ to build.' },
      { operation: 'intersect two sorted disjoint lists', worst: '$O(m + n)$', space: '$O(m + n)$ output', why: 'Each step advances one pointer.' },
      { operation: 'activity selection / arrows', worst: '$O(n log n)$', space: '$O(n)$ for the sorted copy', why: 'Sort by end, then one pass with $O(1)$ state.' },
      { operation: 'meeting rooms (sweep)', worst: '$O(n log n)$', space: '$O(n)$', why: '$2n$ events sorted once; $O(1)$ per event. Independent of the size of the time values.' },
      { operation: 'meeting rooms (heap) with assignment', worst: '$O(n log n)$', space: '$O(n)$', why: 'One sort, then at most one push and one pop per meeting on a heap of at most $n$ rooms.' },
      { operation: 'offline queries with a heap', worst: '$O((n + q) log(n + q))$', space: '$O(n + q)$', why: 'Sort intervals and queries; each interval is pushed and popped at most once.' },
      { operation: 'brute force: compare every pair', worst: '$O(n²)$', space: '$O(1)$', why: 'Measured for rooms: 0.58 s at $n = 2,500$, 2.34 s at $5,000$ (×4 per doubling), against 0.002 s / 0.005 s for the sweep.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** In Python the sort is usually most of the time, and what is sorted matters: on $10⁶$ intervals, sorting the `[s, e]` lists took 2.5 s, while the sweep, which sorts $2 × 10⁶$ plain numbers, took 1.9 s in total. When only counts are needed, sort the starts and the ends separately (or as tuples of numbers) rather than lists of lists.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Merging four intervals', level: 'beginner',
      problem: [{ t: 'p', text: 'Merge the closed intervals `[[8, 10], [1, 3], [15, 18], [2, 6]]` with listing 1.' }],
      steps: [
        { text: 'Sort by start: $[1, 3], [2, 6], [8, 10], [15, 18]$.', state: A(['[1, 3]', '[2, 6]', '[8, 10]', '[15, 18]']) },
        { text: '$[1, 3]$: no blocks yet, so it becomes the first block.', state: A(['[1, 3]', '[2, 6]', '[8, 10]', '[15, 18]'], [0]) },
        { text: '$[2, 6]$: $2 ≤ 3$, so it overlaps the last block; extend to $[1, max(3, 6)] = [1, 6]$.', state: A(['[1, 6]', '[8, 10]', '[15, 18]'], [0]) },
        { text: '$[8, 10]$: $8 > 6$, a gap: new block. $[15, 18]$: $15 > 10$: new block.', state: A(['[1, 6]', '[8, 10]', '[15, 18]'], [1, 2]) },
        { text: 'Result `[[1, 6], [8, 10], [15, 18]]`. Each interval was compared once, with the last block only.' },
      ],
      takeaway: 'Sorted by start, an interval can only overlap the last merged block, so one comparison per interval suffices.',
    },
    {
      title: 'Inserting into a calendar', level: 'easy',
      problem: [{ t: 'p', text: 'Insert $[4, 8]$ into the sorted, disjoint `[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]]` (closed intervals).' }],
      steps: [
        { text: 'Phase 1: $[1, 2]$ ends at $2 < 4$: copy it. $[3, 5]$ ends at $5 ≥ 4$: stop.', state: A(['[1, 2]', '[3, 5]', '[6, 7]', '[8, 10]', '[12, 16]'], [0]) },
        { text: 'Phase 2: $[3, 5]$ starts at $3 ≤ 8$: absorb, new interval $[3, 8]$. $[6, 7]$: $6 ≤ 8$: absorb, still $[3, 8]$. $[8, 10]$: $8 ≤ 8$ (closed, touching): absorb, $[3, 10]$.', state: A(['[1, 2]', '[3, 5]', '[6, 7]', '[8, 10]', '[12, 16]'], [1, 2, 3]) },
        { text: '$[12, 16]$ starts at $12 > 10$: phase 2 ends. Append $[3, 10]$.' },
        { text: 'Phase 3: copy $[12, 16]$. Result `[[1, 2], [3, 10], [12, 16]]`.', state: A(['[1, 2]', '[3, 10]', '[12, 16]'], [1]) },
      ],
      takeaway: 'In a sorted disjoint list, the intervals that meet the new one are consecutive: before, overlapping, after.',
    },
    {
      title: 'Why sort by end, not by start', level: 'medium',
      problem: [{ t: 'p', text: 'Choose the most non-overlapping half-open intervals from `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`, first sorting by start, then by end.' }],
      steps: [
        { text: 'By start: $[0, 8)$ comes first and is taken. Every other interval starts before 8, so none is compatible. Total **1**.', state: TL(SELECT, 8, [0]) },
        { text: 'By end: the order is $[1, 3), [3, 5), [5, 7), [0, 8), [7, 8)$ (ends 3, 5, 7, 8, 8). Take $[1, 3)$; $[3, 5)$ starts at $3 ≥ 3$: take; $[5, 7)$: take; $[0, 8)$ starts at $0 < 7$: skip; $[7, 8)$: take. Total **4**.', state: TL(SELECT, 8, [1, 2, 3, 4]) },
        { text: 'Stays ahead: after each choice the greedy\'s last end ($3, 5, 7, 8$) is no later than the matching interval of any other valid choice, so it always has at least as much room left.' },
      ],
      takeaway: 'The interval that ends first leaves the most room; the one that starts first may block everything.',
    },
    {
      title: 'Rooms by sweep, and the tie that changes the answer', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 4 on `[[0, 3], [1, 3], [2, 5], [4, 7], [5, 8]]`, then on `[[1, 5], [5, 10]]` with the tie order reversed.' }],
      steps: [
        { text: 'Events sorted: $(0, +1), (1, +1), (2, +1), (3, −1), (3, −1), (4, +1), (5, −1), (5, +1), (7, −1), (8, −1)$.', state: A(['(0, +1)', '(1, +1)', '(2, +1)', '(3, −1)', '(3, −1)', '(4, +1)', '(5, −1)', '(5, +1)', '(7, −1)', '(8, −1)']) },
        { text: 'Running total: 1, 2, **3**, 2, 1, 2, 1, 2, 1, 0. The maximum is 3, reached at time 2, when $[0, 3)$, $[1, 3)$ and $[2, 5)$ are all in progress.', state: TL(ROOMS, 8, [0, 1, 2], true) },
        { text: 'At time 5, $[2, 5)$ ends and $[5, 8)$ starts: the end sorts first, the total goes $2 → 1 → 2$, and the same room is reused.' },
        { text: '`[[1, 5], [5, 10]]` with ends first: $(1, +1), (5, −1), (5, +1), (10, −1)$: totals 1, 0, 1, 0: **1** room (correct). With starts first: $(1, +1), (5, +1), (5, −1), (10, −1)$: totals 1, **2**, 1, 0: 2 rooms, wrong for half-open meetings.' },
      ],
      takeaway: 'Rooms = maximum depth; at equal times, process ends before starts for half-open intervals (starts first for closed).',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Mixing closed and half-open in one solution', blocks: [
      { t: 'p', text: 'Writing `s < last_end` in one place and `s <= last_end` in another treats touching intervals differently in two steps. Decide once (closed: touching overlaps; half-open: it does not), write it in the docstring, and test a touching pair such as $[1, 5], [5, 9]$. Converting closed integer ranges to half-open ($e + 1$) avoids the question.' },
    ] },
    { kind: 'mistake', title: 'Comparing with the previous interval instead of the merged block', blocks: [
      { t: 'p', text: '`[[1, 10], [2, 3], [4, 5]]` merges to `[[1, 10]]`; comparing $[4, 5]$ with $[2, 3]$ gives three blocks, and overwriting the end with `e` instead of `max(...)` shrinks the block to $[1, 3]$.' },
    ] },
    { kind: 'misconception', title: '"Sort by start" for selecting intervals', blocks: [
      { t: 'p', text: 'Sorting by start is right for merging and for rooms, and wrong for choosing the most non-overlapping intervals: `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]` gives 1 instead of 4. Shortest-first and fewest-conflicts-first fail too (section D). Sort by **end**, and back the choice with the stays-ahead proof.' },
    ] },
    { kind: 'mistake', title: 'Event ties in the wrong order', blocks: [
      { t: 'p', text: 'For half-open intervals, ends must be processed before starts at the same time; for closed intervals, starts before ends. With `(time, delta)` tuples, $−1$ sorts before $+1$, which is the half-open rule; encode the other rule explicitly when needed.' },
    ] },
    { kind: 'mistake', title: 'Mutating the input while merging', blocks: [
      { t: 'p', text: '`intervals.sort()` reorders the caller\'s list, and `out.append(iv)` followed by `out[-1][1] = …` changes the caller\'s inner lists. Use `sorted(...)` and append fresh `[s, e]` lists unless modifying the input is allowed.' },
    ] },
    { kind: 'edge-case', title: 'Edges to test', blocks: [
      { t: 'list', items: [
        'No intervals; one interval.',
        'Touching intervals ($e = s$ of the next), under both conventions.',
        'One interval containing all the others.',
        'Identical intervals (duplicates).',
        'Zero-length intervals $[5, 5]$: a point when closed, empty when half-open (the greedy proofs above assume non-empty intervals).',
        'Unsorted input, when the algorithm assumes sorted input (insert assumes it; merge does not).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not asking the two questions', blocks: [
      { t: 'p', text: 'Ask "do touching intervals overlap?" and "is the input sorted?" before coding; both change the code. Then name the sort key and why ("by end, because the interval that frees the timeline first is always safe to take"), and mention the cost of the sort, which usually dominates.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'intervals', note: 'The chapter\'s pattern. Signals: ranges, meetings, bookings, "overlap", "merge", "insert", "rooms", "free time", "cover". First decide closed or half-open and the sort key.' },
    { pattern: 'sorting', note: 'Almost every interval solution starts with a sort; the key (start, end, or start with end descending) is the design decision ([Sorting Fundamentals](#sorting-fundamentals)).' },
    { pattern: 'greedy', note: 'Activity selection and arrows sort by end and take the first compatible interval, proved by "greedy stays ahead" ([Greedy Algorithms](#greedy)).' },
    { pattern: 'difference-array', note: 'A sweep over $+1$/$−1$ events is a difference array on sorted coordinates ([Prefix Sums and Difference Arrays](#prefix-sums)).' },
    { pattern: 'top-k', note: 'A min-heap of end times tracks rooms in use; offline queries and the skyline keep active intervals in a heap with lazy deletion ([Heap Patterns](#heap-patterns)).' },
    { pattern: 'two-pointers', note: 'Two sorted, disjoint interval lists are intersected or merged with one pointer per list ([Two Pointers](#two-pointers)).' },
    { pattern: 'bst', note: 'Intervals inserted one at a time with overlap checks: a balanced BST keyed by start ([Red-Black Trees](#red-black-trees)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'intervals/can-attend', title: 'Can one person attend every meeting?', level: 'beginner', patterns: ['intervals', 'sorting'],
      statement: [{ t: 'p', text: 'Given half-open meeting times `[start, end)`, return `True` if no two meetings overlap.' }],
      examples: [
        { input: '[[0, 30], [5, 10], [15, 20]]', output: 'False' },
        { input: '[[7, 10], [2, 4]]', output: 'True' },
        { input: '[[1, 5], [5, 8]]', output: 'True', explanation: 'Half-open: the first meeting is over at 5.' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', '$0 ≤ start < end ≤ 10⁶$'],
      hints: [
        'Checking every pair is $O(n²)$.',
        'After sorting by start, which pairs can overlap if any pair does?',
        'Some pair overlaps exactly when some meeting starts before the previous one (in start order) ends.',
      ],
      bruteForce: {
        idea: 'Test every pair with the overlap test.',
        code: `def can_attend(meetings):
    for i in range(len(meetings)):
        for j in range(i + 1, len(meetings)):
            a, b = meetings[i]
            c, d = meetings[j]
            if a < d and c < b:
                return False
    return True`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sort by start; compare each meeting with the one before it.',
        code: `def can_attend(meetings):
    ms = sorted(meetings)
    for i in range(1, len(ms)):
        if ms[i][0] < ms[i - 1][1]:      # starts before the previous one ends
            return False
    return True`,
        time: '$O(n log n)$', space: '$O(n)$ for the sorted copy',
      },
      whyItWorks: [
        { t: 'p', text: 'If neighbours in start order never overlap, then each meeting ends by the time the next one starts, so $end₀ ≤ start₁ < end₁ ≤ start₂ < …$, and any two meetings $i < j$ satisfy $endᵢ ≤ startⱼ$: no overlap anywhere. Conversely, an overlapping neighbour pair is an overlapping pair. So checking $n − 1$ neighbours is equivalent to checking all pairs.' },
      ],
      tests: [
        { input: 'can_attend([[0, 30], [5, 10], [15, 20]])', expected: 'False' },
        { input: 'can_attend([[7, 10], [2, 4]])', expected: 'True' },
        { input: 'can_attend([[1, 5], [5, 8]])', expected: 'True' },
        { input: 'can_attend([])', expected: 'True' },
        { input: 'can_attend([[1, 3], [10, 12], [2, 11]])', expected: 'False' },
      ],
    },
    {
      id: 'intervals/remove-covered', title: 'Remove covered intervals', level: 'easy', patterns: ['intervals', 'sorting'],
      statement: [{ t: 'p', text: 'Given **distinct** intervals `[a, b)`, remove every interval that is covered by another one ($[c, d)$ covers $[a, b)$ when $c ≤ a$ and $b ≤ d$). Return how many remain.' }],
      examples: [
        { input: '[[1, 4], [3, 6], [2, 8]]', output: '2', explanation: '$[3, 6)$ is covered by $[2, 8)$.' },
        { input: '[[1, 2], [1, 4]]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$0 ≤ a < b ≤ 10⁵$', 'all intervals distinct'],
      hints: [
        'Testing each interval against all others is $O(n²)$.',
        'Sort by start. If an interval is covered, by which earlier interval could it be?',
        'Sort by start ascending and end **descending**; an interval is covered exactly when its end is $≤$ the largest end seen so far.',
      ],
      bruteForce: {
        idea: 'For each interval, look for another that covers it.',
        code: `def remove_covered(intervals):
    keep = 0
    for i, (a, b) in enumerate(intervals):
        if not any(j != i and c <= a and b <= d for j, (c, d) in enumerate(intervals)):
            keep += 1
    return keep`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sort by (start, −end); count intervals whose end beats the running maximum.',
        code: `def remove_covered(intervals):
    keep, max_end = 0, float('-inf')
    for a, b in sorted(intervals, key=lambda iv: (iv[0], -iv[1])):
        if b > max_end:          # not covered by anything earlier
            keep += 1
            max_end = b
    return keep`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'In the sorted order, an interval $[a, b)$ can only be covered by an interval that comes **earlier**: a coverer has start $c ≤ a$, and if $c = a$ it has $d ≥ b$, so with ends descending it sorts first (distinct intervals: $d > b$). Every earlier interval has start $≤ a$, so one of them covers $[a, b)$ exactly when some earlier end is $≥ b$, that is, when $b ≤$ `max_end`. Otherwise it is kept and raises `max_end`. Covered intervals never raise it, so ignoring them is safe (whatever they would cover, their coverer covers too).' },
      ],
      tests: [
        { input: 'remove_covered([[1, 4], [3, 6], [2, 8]])', expected: '2' },
        { input: 'remove_covered([[1, 2], [1, 4]])', expected: '1' },
        { input: 'remove_covered([[0, 10], [5, 12]])', expected: '2' },
        { input: 'remove_covered([[3, 10], [4, 10], [5, 11]])', expected: '2' },
      ],
    },
    {
      id: 'intervals/min-arrows', title: 'Minimum arrows to burst balloons', level: 'medium', patterns: ['intervals', 'greedy', 'sorting'],
      statement: [{ t: 'p', text: 'Each balloon spans the **closed** interval `[x_start, x_end]` on a line. An arrow shot at $x$ bursts every balloon with `x_start` $≤ x ≤$ `x_end`. Return the fewest arrows that burst all balloons.' }],
      examples: [
        { input: '[[10, 16], [2, 8], [1, 6], [7, 12]]', output: '2', explanation: 'Shoot at 6 (bursts $[2, 8]$, $[1, 6]$) and at 12 (bursts $[10, 16]$, $[7, 12]$).' },
        { input: '[[1, 2], [2, 3], [3, 4], [4, 5]]', output: '2', explanation: 'Closed: an arrow at 2 bursts $[1, 2]$ and $[2, 3]$.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$−2³¹ ≤$ `x_start` $≤$ `x_end` $< 2³¹$'],
      hints: [
        'Consider the balloon that ends first. Some arrow must hit it; where is the best place for that arrow?',
        'At its right end: that arrow hits every balloon that starts by then, and moving it left could only lose balloons.',
        'Sort by end; shoot at the end of the first balloon not yet burst; skip every balloon that starts at or before that arrow.',
      ],
      bruteForce: {
        idea: 'Some optimal arrow set uses only right endpoints; try sets of 1, 2, … endpoints.',
        code: `from itertools import combinations

def min_arrows(points):
    ends = sorted({e for _, e in points})
    for k in range(1, len(ends) + 1):
        for arrows in combinations(ends, k):
            if all(any(s <= x <= e for x in arrows) for s, e in points):
                return k`,
        time: 'exponential', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sort by end; each new arrow goes at the end of the first balloon it must burst.',
        code: `def min_arrows(points):
    arrows, arrow = 0, None
    for s, e in sorted(points, key=lambda p: p[1]):
        if arrow is None or s > arrow:   # not burst by the last arrow (closed: s == arrow is burst)
            arrows += 1
            arrow = e
    return arrows`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lower bound.** The balloons at which the greedy shoots, call them $b₁, b₂, …, bₖ$, are pairwise disjoint: each $bᵢ₊₁$ starts after the arrow at $end(bᵢ)$, and every later $b$ ends even later. Disjoint balloons need distinct arrows, so every solution uses at least $k$ arrows.' },
        { t: 'p', text: '**The greedy bursts everything.** A balloon $[s, e]$ that is skipped has $s ≤$ the current arrow $a$; and $a$ is the end of a balloon sorted no later than it, so $a ≤ e$. So $s ≤ a ≤ e$: the arrow bursts it. Hence $k$ arrows suffice and are needed. (The brute force relies on the same exchange: any arrow can slide right to the nearest right endpoint of a balloon it hits without losing a balloon.)' },
      ],
      tests: [
        { input: 'min_arrows([[10, 16], [2, 8], [1, 6], [7, 12]])', expected: '2' },
        { input: 'min_arrows([[1, 2], [3, 4], [5, 6], [7, 8]])', expected: '4' },
        { input: 'min_arrows([[1, 2], [2, 3], [3, 4], [4, 5]])', expected: '2' },
        { input: 'min_arrows([[-2147483648, 2147483647]])', expected: '1' },
        { input: 'min_arrows([[1, 10], [2, 3], [4, 5]])', expected: '2' },
      ],
    },
    {
      id: 'intervals/intersections', title: 'Interval list intersections', level: 'medium', patterns: ['intervals', 'two-pointers'],
      statement: [{ t: 'p', text: '`A` and `B` are lists of **closed** intervals, each sorted and pairwise disjoint. Return the intersection of the two sets of points as a sorted list of closed intervals (a single shared point $[x, x]$ counts).' }],
      examples: [
        { input: 'A = [[0, 2], [5, 10], [13, 23], [24, 25]], B = [[1, 5], [8, 12], [15, 24], [25, 26]]', output: '[[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]]' },
        { input: 'A = [[1, 3]], B = []', output: '[]' },
      ],
      constraints: ['$0 ≤ m, n ≤ 1000$', 'endpoints in $[0, 10⁹]$'],
      hints: [
        'Intersecting every pair is $O(mn)$.',
        'Two closed intervals intersect in $[max(starts), min(ends)]$ when that is non-empty.',
        'After comparing `A[i]` and `B[j]`, the one that ends first cannot meet anything later in the other list: advance it.',
      ],
      bruteForce: {
        idea: 'Intersect every pair; the pieces are disjoint, so sorting them gives the answer.',
        code: `def interval_intersection(A, B):
    out = []
    for a1, a2 in A:
        for b1, b2 in B:
            lo, hi = max(a1, b1), min(a2, b2)
            if lo <= hi:
                out.append([lo, hi])
    return sorted(out)`,
        time: '$O(mn + k log k)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Two pointers; record the overlap, advance the interval that ends first.',
        code: `def interval_intersection(A, B):
    i = j = 0
    out = []
    while i < len(A) and j < len(B):
        lo = max(A[i][0], B[j][0])
        hi = min(A[i][1], B[j][1])
        if lo <= hi:
            out.append([lo, hi])
        if A[i][1] < B[j][1]:
            i += 1
        else:
            j += 1
    return out`,
        time: '$O(m + n)$', space: '$O(m + n)$ output',
      },
      whyItWorks: [
        { t: 'p', text: 'Suppose `A[i]` ends first ($A[i].end ≤ B[j].end$; ties go either way). Every later interval of `B` starts after `B[j]` ends, so after `A[i]` ends: none of them meets `A[i]`. So after recording `A[i] ∩ B[j]`, `A[i]` has no intersections left and can be dropped. Each step drops one interval, and no intersecting pair is skipped (each pair is compared before either is dropped, by induction on the steps). Pieces come out sorted because both pointers only move forward and each piece starts at $max(starts)$, which never decreases. When one list runs out, nothing remains to intersect.' },
      ],
      tests: [
        { input: 'interval_intersection([[0, 2], [5, 10], [13, 23], [24, 25]], [[1, 5], [8, 12], [15, 24], [25, 26]])', expected: '[[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]]' },
        { input: 'interval_intersection([[1, 3]], [])', expected: '[]' },
        { input: 'interval_intersection([[1, 7]], [[3, 10]])', expected: '[[3, 7]]' },
        { input: 'interval_intersection([[0, 1], [2, 3]], [[1, 2]])', expected: '[[1, 1], [2, 2]]' },
      ],
    },
    {
      id: 'intervals/min-interval-queries', title: 'Smallest interval containing each query', level: 'hard', patterns: ['intervals', 'top-k', 'sorting'],
      statement: [{ t: 'p', text: 'Given closed intervals `[l, r]` of size $r − l + 1$ and a list of query points, return for each query the size of the smallest interval that contains it, or $−1$ if none does. Answers are in the original query order.' }],
      examples: [
        { input: 'intervals = [[1, 4], [2, 4], [3, 6], [4, 4]], queries = [2, 3, 4, 5]', output: '[3, 3, 1, 4]' },
        { input: 'intervals = [[2, 3], [2, 5], [1, 8], [20, 25]], queries = [2, 19, 5, 22]', output: '[2, -1, 4, 6]' },
      ],
      constraints: ['$1 ≤ n, q ≤ 10⁵$', '$1 ≤ l ≤ r ≤ 10⁷$'],
      hints: [
        'Scanning every interval per query is $O(nq)$, up to $10¹⁰$.',
        'Answer the queries in increasing order (offline), remembering where each answer goes.',
        'Sweep: add every interval with $l ≤ q$ to a min-heap keyed by size; pop tops whose $r < q$ (they can never help a later, larger query); the top is the answer.',
      ],
      bruteForce: {
        idea: 'For each query, scan all intervals.',
        code: `def min_interval(intervals, queries):
    out = []
    for q in queries:
        sizes = [r - l + 1 for l, r in intervals if l <= q <= r]
        out.append(min(sizes) if sizes else -1)
    return out`,
        time: '$O(nq)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sort intervals by start and queries by value; sweep with a heap of (size, right) and lazy deletion.',
        code: `import heapq

def min_interval(intervals, queries):
    ivs = sorted(intervals)
    ans = [-1] * len(queries)
    heap = []                       # (size, right) of intervals with l <= current query
    i = 0
    for qi in sorted(range(len(queries)), key=lambda k: queries[k]):
        q = queries[qi]
        while i < len(ivs) and ivs[i][0] <= q:
            l, r = ivs[i]
            heapq.heappush(heap, (r - l + 1, r))
            i += 1
        while heap and heap[0][1] < q:   # ended before q: useless for this and later queries
            heapq.heappop(heap)
        if heap:
            ans[qi] = heap[0][0]
    return ans`,
        time: '$O((n + q) log(n + q))$', space: '$O(n + q)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant** when query $q$ is answered: the heap contains every interval with $l ≤ q$ except some with $r <$ an earlier (hence $≤ q$) query, i.e. only intervals that cannot contain $q$ were removed. An interval contains $q$ iff $l ≤ q$ (it was pushed) and $r ≥ q$. After popping tops with $r < q$, the top has $r ≥ q$ and $l ≤ q$, so it contains $q$; and every interval containing $q$ is still in the heap (it has $r ≥ q$, so it was never popped), so the top\'s size is the minimum among them. Dead intervals left below the top do not matter because only the top is read.' },
        { t: 'p', text: '**Why popping forever is safe.** Queries are processed in increasing order, so an interval with $r < q$ also has $r <$ every later query. **Cost:** each interval is pushed and popped at most once; sorting dominates.' },
      ],
      tests: [
        { input: 'min_interval([[1, 4], [2, 4], [3, 6], [4, 4]], [2, 3, 4, 5])', expected: '[3, 3, 1, 4]' },
        { input: 'min_interval([[2, 3], [2, 5], [1, 8], [20, 25]], [2, 19, 5, 22])', expected: '[2, -1, 4, 6]' },
        { input: 'min_interval([[5, 5]], [5, 4, 6, 5])', expected: '[1, -1, -1, 1]' },
      ],
    },
    {
      id: 'intervals/meeting-rooms-iii', title: 'Meeting rooms III: the most booked room', level: 'interview', patterns: ['intervals', 'top-k'],
      statement: [
        { t: 'p', text: 'There are $n$ rooms numbered $0 … n − 1$ and meetings `[start, end)` with **distinct** start times. Meetings are handled in order of start time. Each goes to the **lowest-numbered** room free at its start. If no room is free, it waits until a room frees, keeps its duration, and takes the room that frees **first** (lowest number among rooms that free at the same time). Return the room that held the most meetings (lowest number on ties).' },
      ],
      examples: [
        { input: 'n = 2, meetings = [[0, 10], [1, 5], [2, 7], [3, 4]]', output: '0', explanation: 'Room 0: [0, 10); room 1: [1, 5); [2, 7) waits for room 1 → [5, 10); [3, 4) waits: both rooms free at 10, it takes room 0 → [10, 11). Counts 2 and 2: room 0.' },
        { input: 'n = 3, meetings = [[1, 20], [2, 10], [3, 5], [4, 9], [6, 8]]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$1 ≤$ meetings $≤ 10⁵$', '$0 ≤ start < end ≤ 5 × 10⁵$', 'starts distinct'],
      hints: [
        'Simulate in start order. You need two different "best" choices: the lowest-numbered free room, and the room that frees first.',
        'Two heaps: free room numbers, and `(end_time, room)` for busy rooms. Before placing a meeting at time $s$, move every room with end $≤ s$ to the free heap.',
        'If no room is free, pop the busy room with the smallest `(end, room)` and push it back with end + duration.',
      ],
      bruteForce: {
        idea: 'Track each room\'s free-at time in a list and scan the rooms for every meeting.',
        code: `def most_booked(n, meetings):
    free_at = [0] * n
    count = [0] * n
    for s, e in sorted(meetings):
        free = [r for r in range(n) if free_at[r] <= s]
        if free:
            r = free[0]                              # lowest-numbered free room
            free_at[r] = e
        else:
            r = min(range(n), key=lambda x: (free_at[x], x))
            free_at[r] += e - s                      # starts when the room frees
        count[r] += 1
    return count.index(max(count))`,
        time: '$O(m log m + mn)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'A min-heap of free room numbers and a min-heap of (end, room) for busy rooms.',
        code: `import heapq

def most_booked(n, meetings):
    free = list(range(n))                  # free room numbers (a sorted list is a valid heap)
    busy = []                              # (end_time, room)
    count = [0] * n
    for s, e in sorted(meetings):
        while busy and busy[0][0] <= s:    # release every room that is free by s
            _, r = heapq.heappop(busy)
            heapq.heappush(free, r)
        if free:
            r = heapq.heappop(free)
            heapq.heappush(busy, (e, r))
        else:                              # wait for the room that frees first
            end, r = heapq.heappop(busy)
            heapq.heappush(busy, (end + e - s, r))
        count[r] += 1
    return count.index(max(count))`,
        time: '$O(m log m + m log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The two heaps hold the right sets.** Invariant before placing a meeting with start $s$: `free` contains exactly the rooms that are free by $s$, and `busy` the rooms still occupied at $s$, keyed by when they free. The release loop establishes it: rooms whose end is $≤ s$ move to `free`; since meetings are processed in increasing start order, a room released for one meeting is also free for every later one.' },
        { t: 'p', text: '**The choices match the rules.** If some room is free, the smallest number in `free` is the lowest-numbered free room. If none is, the meeting waits; the room it gets is the one with the smallest end time, lowest number on ties: exactly the minimum `(end, room)` in `busy`. It then runs for its original duration $e − s$ from that end time. A delayed meeting starts later than its own $s$, but every later meeting has a larger start and is placed after it, so the processing order also respects "earlier original start first" when rooms free up. Each meeting costs $O(log n)$ heap work, plus the sort.' },
      ],
      tests: [
        { input: 'most_booked(2, [[0, 10], [1, 5], [2, 7], [3, 4]])', expected: '0' },
        { input: 'most_booked(3, [[1, 20], [2, 10], [3, 5], [4, 9], [6, 8]])', expected: '1' },
        { input: 'most_booked(1, [[0, 5], [1, 2]])', expected: '0' },
        { input: 'most_booked(4, [[18, 19], [3, 12], [17, 19], [2, 13], [7, 10]])', expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-touch', prompt: [{ t: 'p', text: 'The half-open intervals $[2, 6)$ and $[6, 9)$ overlap.' }], answer: false, why: '$[2, 6)$ does not contain 6. The test $a < d$ and $c < b$ gives $2 < 9$ and $6 < 6$: false.' },
      { type: 'mcq', id: 'kc-key', prompt: [{ t: 'p', text: 'To choose the most pairwise non-overlapping intervals greedily, sort by:' }], options: [
        { text: 'end', correct: true, why: 'The interval that ends first leaves the most room; the stays-ahead proof shows it is always safe.' },
        { text: 'start', correct: false, why: 'An early-starting long interval can block everything: `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]` gives 1 instead of 4.' },
        { text: 'length', correct: false, why: 'A short interval can overlap two others: `[[1, 5], [4, 7], [6, 10]]` gives 1 instead of 2.' },
        { text: 'number of conflicts', correct: false, why: 'Fails on an 11-interval instance (section D), and costs $O(n²)$ to compute.' },
      ] },
      { type: 'short', id: 'kc-rooms', prompt: [{ t: 'p', text: 'How many rooms do the half-open meetings `[[1, 4], [2, 5], [4, 6], [5, 7]]` need?' }], accept: ['2'], why: 'Depth: at time 2, $[1, 4)$ and $[2, 5)$; at 4, $[2, 5)$ and $[4, 6)$; at 5, $[4, 6)$ and $[5, 7)$. Never 3.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-merge-bug', prompt: [{ t: 'p', text: 'A merge compares each interval with the **previous input interval** (not the last merged block). On `[[1, 10], [2, 3], [4, 5]]` it returns:' }], options: [
        { text: '`[[1, 10], [4, 5]]`: $[4, 5]$ does not overlap $[2, 3]$, so a new block opens', correct: true, why: 'The merged block $[1, 10]$ already covers $[4, 5]$; compare with the block\'s end, which is the maximum end so far.' },
        { text: '`[[1, 10]]`', correct: false, why: 'That is the correct answer, which the shortcut misses.' },
        { text: '`[[1, 3], [4, 5]]`', correct: false, why: 'That is the other bug: overwriting the end with `e` instead of taking the maximum.' },
        { text: 'It raises an error', correct: false, why: 'Nothing illegal happens; the answer is just wrong.' },
      ] },
      { type: 'mcq', id: 'mcq-ties', prompt: [{ t: 'p', text: 'In a sweep over `(time, delta)` events for **closed** intervals, what must happen at equal times?' }], options: [
        { text: 'Starts before ends, because closed intervals that touch share the point.', correct: true, why: '$[1, 5]$ and $[5, 9]$ both contain 5, so both are open at 5: the $+1$ must be counted before the $−1$.' },
        { text: 'Ends before starts.', correct: false, why: 'That is the half-open rule; for closed intervals it under-counts touching pairs.' },
        { text: 'The order does not matter.', correct: false, why: 'It changes the maximum: `[[1, 5], [5, 9]]` gives 1 or 2.' },
        { text: 'Sort by delta only.', correct: false, why: 'Time must be the primary key.' },
      ] },
      { type: 'complexity', id: 'cx-insert', prompt: [{ t: 'p', text: 'Inserting one interval into a sorted, disjoint Python list of $n$ intervals and returning the new list costs:' }], options: [
        { text: '$O(n)$', correct: true, why: 'The output itself has up to $n + 1$ intervals; the three-phase scan touches each once.' },
        { text: '$O(log n)$', correct: false, why: 'Binary search finds the boundaries in $O(log n)$, but building the new list is $O(n)$. $O(log n)$ needs a balanced BST.' },
        { text: '$O(n log n)$', correct: false, why: 'No sort is needed: the list is already sorted.' },
        { text: '$O(n²)$', correct: false, why: 'Only one pass is made.' },
      ] },
      { type: 'mcq', id: 'mcq-heap-room', prompt: [{ t: 'p', text: 'In the min-heap method for meeting rooms, a meeting starting at $s$ opens a new room when:' }], options: [
        { text: 'the smallest end time in the heap is greater than $s$', correct: true, why: 'Then every room is busy at $s$, so the depth at $s$ exceeds the current room count.' },
        { text: 'the largest end time in the heap is greater than $s$', correct: false, why: 'Some other room may be free; only the earliest-ending room needs checking.' },
        { text: 'the heap is not empty', correct: false, why: 'A free room should be reused.' },
        { text: 'the meeting is longer than the previous one', correct: false, why: 'Length is irrelevant; only availability at $s$ matters.' },
      ] },
      { type: 'trace', id: 'trace-sweep', prompt: [{ t: 'p', text: 'What does this print?' }], code: `events = []
for s, e in [[1, 4], [2, 3], [3, 6]]:
    events += [(s, 1), (e, -1)]
events.sort()
cur = best = 0
for _, d in events:
    cur += d
    best = max(best, cur)
print(best, cur)`, answer: '2 0', why: 'Sorted: (1, +1), (2, +1), (3, −1), (3, +1), (4, −1), (6, −1). Totals 1, 2, 1, 2, 1, 0: the maximum is 2, and every meeting has ended at the close.' },
    ],
    conceptual: [
      { id: 'con-overlap', question: 'Derive the overlap test for half-open and for closed intervals, and explain why the convention must be fixed before writing a sweep.',
        modelAnswer: [{ t: 'p', text: 'Two non-empty intervals are disjoint exactly when one ends before the other starts. Half-open: $b ≤ c$ or $d ≤ a$; negating gives overlap iff $a < d$ and $c < b$. Closed: disjoint iff $b < c$ or $d < a$, so overlap iff $a ≤ d$ and $c ≤ b$. The difference is touching intervals, which overlap only when closed. A sweep must order events at equal times accordingly: ends before starts for half-open (a room freed at 5 can host a meeting starting at 5), starts before ends for closed (both contain 5). Mixing the two conventions in one solution gives off-by-one answers exactly on touching inputs.' }],
        rubric: ['Disjoint ⇔ one before the other, then negate.', 'Both conventions with strict/non-strict comparisons.', 'Tie order of events.'] },
      { id: 'con-select', question: 'Prove that sorting by end and taking every compatible interval selects the maximum number of non-overlapping intervals, and give a counterexample for sorting by start.',
        modelAnswer: [{ t: 'p', text: 'Greedy $g₁ … gₖ$ and an optimum $o₁ … oₘ$, both by end. Claim $end(gᵣ) ≤ end(oᵣ)$: true for $r = 1$ ($g₁$ has the smallest end); if true for $r$, then $oᵣ₊₁$ starts after $end(oᵣ) ≥ end(gᵣ)$, so it is compatible and still available after $gᵣ$, and the greedy takes the first compatible interval by end, so $end(gᵣ₊₁) ≤ end(oᵣ₊₁)$. If $m > k$, $oₖ₊₁$ would be compatible after $gₖ$ and the greedy would not have stopped. So $k ≥ m$. Counterexample for start: `[[0, 8], [1, 3], [3, 5], [5, 7], [7, 8]]`, start order takes $[0, 8)$ only (1), the optimum is 4.' }],
        rubric: ['Stays-ahead claim with base and step.', 'Contradiction for $m > k$.', 'A valid counterexample.'] },
      { id: 'con-rooms', question: 'Prove that the minimum number of rooms equals the maximum depth, and explain how a sweep line computes the depth in O(n log n) whatever the size of the times.',
        modelAnswer: [{ t: 'p', text: 'Lower bound: at a time of depth $d$, $d$ meetings pairwise overlap, so they need $d$ rooms. Upper bound: assign meetings by start time, reusing any free room; a new room opens only when all $r$ open rooms are busy at the new start $s$, so the depth at $s$ is at least $r + 1$; hence rooms never exceed the depth. The sweep turns each meeting into $(s, +1)$ and $(e, −1)$, sorts the $2n$ events (ends first at equal times for half-open), and keeps a running total, which is the number of meetings in progress; its maximum is the depth. Only event times are visited, so the cost is the sort, $O(n log n)$, even for times up to $10⁹$: a difference array on compressed coordinates.' }],
        rubric: ['Lower bound.', 'Greedy assignment upper bound.', 'Events, tie order, running total, cost independent of time range.'] },
    ],
    codingExercises: [
      { id: 'ex-union-length', prompt: [{ t: 'p', text: 'Write `covered_length(intervals)`: the total length of the union of half-open intervals `[s, e)` (overlaps counted once).' }],
        starterCode: `def covered_length(intervals):
    # your code here
    pass`,
        solution: `def covered_length(intervals):
    total = 0
    cur_s = cur_e = None
    for s, e in sorted(intervals):
        if cur_e is None or s > cur_e:      # a gap: close the current block
            if cur_e is not None:
                total += cur_e - cur_s
            cur_s, cur_e = s, e
        else:
            cur_e = max(cur_e, e)
    if cur_e is not None:
        total += cur_e - cur_s
    return total`,
        tests: [
          { input: 'covered_length([[1, 3], [2, 5], [7, 8]])', expected: '5' },
          { input: 'covered_length([])', expected: '0' },
          { input: 'covered_length([[0, 10], [2, 3], [10, 12]])', expected: '12' },
        ] },
      { id: 'ex-free-time', prompt: [{ t: 'p', text: 'Write `free_time(schedules)`: each schedule is one employee\'s list of half-open busy intervals. Return the sorted list of finite intervals of positive length during which **everyone** is free (between the first busy start and the last busy end).' }],
        starterCode: `def free_time(schedules):
    # your code here
    pass`,
        solution: `def free_time(schedules):
    busy = sorted(iv for sched in schedules for iv in sched)
    out = []
    end = None
    for s, e in busy:
        if end is not None and s > end:     # a gap of positive length
            out.append([end, s])
        end = e if end is None else max(end, e)
    return out`,
        tests: [
          { input: 'free_time([[[1, 2], [5, 6]], [[1, 3]], [[4, 10]]])', expected: '[[3, 4]]' },
          { input: 'free_time([[[1, 3], [6, 7]], [[2, 4]], [[2, 5], [9, 12]]])', expected: '[[5, 6], [7, 9]]' },
          { input: 'free_time([[[1, 2]], [[2, 3]]])', expected: '[]' },
        ] },
      { id: 'ex-max-overlap-point', prompt: [{ t: 'p', text: 'Write `best_point(intervals)` for **closed** intervals `[s, e]`: return `(point, count)` where `point` is the smallest point covered by the most intervals. Use a sweep; mind the tie order. Assume at least one interval.' }],
        starterCode: `def best_point(intervals):
    # your code here
    pass`,
        solution: `def best_point(intervals):
    events = []
    for s, e in intervals:
        events.append((s, 0, 1))      # 0 sorts first: starts before ends (closed)
        events.append((e, 1, -1))
    events.sort()
    cur = best = 0
    point = None
    for x, _, d in events:
        cur += d
        if cur > best:
            best, point = cur, x
    return point, best`,
        tests: [
          { input: 'best_point([[1, 5], [5, 9]])', expected: '(5, 2)' },
          { input: 'best_point([[1, 3], [2, 6], [4, 8], [5, 7]])', expected: '(5, 3)' },
          { input: 'best_point([[4, 4]])', expected: '(4, 1)' },
        ] },
    ],
    masteryChallenge: {
      id: 'intervals/max-events', title: 'Maximum number of events you can attend', level: 'interview', patterns: ['intervals', 'greedy', 'top-k'],
      statement: [{ t: 'p', text: '`events[i] = [start, end]` means event $i$ can be attended on any single day $d$ with $start ≤ d ≤ end$ (closed). You can attend at most one event per day, and each event at most once. Return the largest number of events you can attend. Aim for $O(n log n)$ and prove the greedy choice.' }],
      examples: [
        { input: '[[1, 2], [2, 3], [3, 4]]', output: '3' },
        { input: '[[1, 2], [2, 3], [3, 4], [1, 2]]', output: '4' },
        { input: '[[1, 1], [1, 1], [1, 2]]', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ start ≤ end ≤ 10⁵$'],
      hints: [
        'This is a matching between events and days; general matching is too slow here. Go day by day.',
        'On a given day, several started events are still open. Which one is the safest to attend today?',
        'The one that **ends soonest**: keep the end days of open events in a min-heap; drop events that have expired; jump to the next start day when the heap is empty.',
      ],
      bruteForce: {
        idea: 'Maximum bipartite matching between events and days (augmenting paths).',
        code: `def max_events(events):
    match = {}                        # day -> index of the event attended that day
    def assign(i, seen):
        s, e = events[i]
        for d in range(s, e + 1):
            if d not in seen:
                seen.add(d)
                if d not in match or assign(match[d], seen):
                    match[d] = i
                    return True
        return False
    return sum(assign(i, set()) for i in range(len(events)))`,
        time: '$O(n · D · n)$ for $D$ days', space: '$O(n + D)$',
      },
      optimized: {
        idea: 'Sweep the days; a min-heap holds the end days of open events; attend the one ending soonest.',
        code: `import heapq

def max_events(events):
    events = sorted(events)          # by start day
    ends = []                        # end days of events that are open and not yet attended
    i, n, day, attended = 0, len(events), 0, 0
    while i < n or ends:
        if not ends:
            day = max(day, events[i][0])          # nothing open: jump to the next start
        while i < n and events[i][0] <= day:
            heapq.heappush(ends, events[i][1])
            i += 1
        while ends and ends[0] < day:             # expired: can never be attended
            heapq.heappop(ends)
        if ends:
            heapq.heappop(ends)                   # attend the event that ends soonest
            attended += 1
        day += 1
    return attended`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Greedy choice (exchange argument).** Let day $d$ be the first day where the greedy\'s schedule differs from some optimal schedule $S$ that agrees with it on all earlier days, and let $g$ be the open event the greedy attends on day $d$: the one with the smallest end among events with $start ≤ d ≤ end$ not attended earlier. Cases: (1) $S$ attends $g$ on a later day $d′$ and some $x$ on day $d$: swap them. $x$ was open on $d$ and $end(x) ≥ end(g) ≥ d′$, so $x$ fits on $d′$; $g$ fits on $d$. (2) $S$ attends $g$ later and nothing on day $d$: move $g$ to day $d$. (3) $S$ never attends $g$ and attends $x$ on day $d$: replace $x$ by $g$. (4) $S$ never attends $g$ and nothing on day $d$: add $g$, contradicting optimality. Each case gives an optimal schedule agreeing with the greedy one day longer.' },
        { t: 'p', text: '**The other decisions are safe too.** Discarding an event whose end is before the current day loses nothing: it can no longer be attended on any remaining day. Attending something whenever an event is open never hurts (case 4). Jumping over days with no open event skips only days on which nothing can be attended. By induction over days, the greedy attends as many events as an optimal schedule.' },
        { t: 'p', text: '**Cost.** Each event is pushed once and popped once (attended or expired). Every iteration of the loop attends an event, discards at least one expired event, or, when the heap was empty, jumps and pushes at least one new event; each of these happens at most $n$ times, so there are at most $3n$ iterations, never one per calendar day. Total $O(n log n)$ with the sort.' },
      ],
      tests: [
        { input: 'max_events([[1, 2], [2, 3], [3, 4]])', expected: '3' },
        { input: 'max_events([[1, 2], [2, 3], [3, 4], [1, 2]])', expected: '4' },
        { input: 'max_events([[1, 1], [1, 1], [1, 2]])', expected: '2' },
        { input: 'max_events([[1, 5], [1, 5], [1, 5], [2, 3], [2, 3]])', expected: '5' },
        { input: 'max_events([[1, 100000]])', expected: '1' },
        { input: 'max_events([[1, 10], [2, 2], [2, 2], [2, 2], [2, 2]])', expected: '2' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Conventions:** closed $[s, e]$ (touching overlaps) or half-open $[s, e)$ (touching does not). **Overlap:** each starts before the other ends: $a < d$ and $c < b$ (half-open), $≤$ for closed. Intersection $[max(starts), min(ends)]$.',
      '**Sort by start** to merge (compare with the last merged block, extend with `max`), insert into a sorted disjoint list ($O(n)$, three phases), intersect two lists (advance the one that ends first) and remove covered intervals (start ascending, end **descending**).',
      '**Sort by end** to select the most non-overlapping intervals (take each compatible one): proved by **greedy stays ahead**. Earliest start, shortest first and fewest conflicts all fail. Erase-overlap = $n −$ max; fewest stabbing points (arrows) = max disjoint, arrow at each first end.',
      '**Rooms = maximum depth:** lower bound from pairwise-overlapping meetings at the deepest time; reuse-a-free-room achieves it. Compute by a **sweep** over $(s, +1)$, $(e, −1)$ events (a difference array on sorted coordinates) or a **min-heap of end times** (also assigns rooms).',
      '**Ties:** half-open: ends before starts at equal times (`(t, -1)` sorts first); closed: starts first.',
      '**Sweep lines:** visit only events, sorted once; offline queries sorted too, with lazy deletion from a heap because later queries are further right. Skyline: heap of active heights [Advanced]. Dynamic sets: balanced BST, interval tree, segment tree.',
      '**Costs:** the sort dominates, $O(n log n)$; brute force pairs is $O(n²)$ (2.34 s against 0.005 s at $n = 5,000$ for rooms).',
    ],
    complexity: [
      { operation: 'merge / select / arrows / rooms', worst: '$O(n log n)$', space: '$O(n)$', why: 'One sort, one pass.' },
      { operation: 'insert into sorted disjoint list', worst: '$O(n)$', space: '$O(n)$', why: 'Output size.' },
      { operation: 'intersect two sorted lists', worst: '$O(m + n)$', space: 'output', why: 'Two pointers.' },
      { operation: 'offline queries', worst: '$O((n + q) log(n + q))$', space: '$O(n + q)$', why: 'Sort both; heap with lazy deletion.' },
    ],
    templates: [
      { id: 'tpl-merge', title: 'Merge (closed intervals)', code: `def merge(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out` },
      { id: 'tpl-select', title: 'Most non-overlapping (half-open), sort by end', code: `def max_non_overlapping(intervals):
    count, last_end = 0, float('-inf')
    for s, e in sorted(intervals, key=lambda iv: iv[1]):
        if s >= last_end:
            count += 1
            last_end = e
    return count` },
      { id: 'tpl-sweep', title: 'Sweep: maximum depth (half-open)', code: `def max_depth(intervals):
    events = sorted([(s, 1) for s, _ in intervals] + [(e, -1) for _, e in intervals])
    cur = best = 0
    for _, d in events:
        cur += d
        best = max(best, cur)
    return best` },
      { id: 'tpl-rooms-heap', title: 'Rooms with a min-heap of end times', code: `import heapq

def min_rooms(intervals):
    ends = []
    for s, e in sorted(intervals):
        if ends and ends[0] <= s:
            heapq.heapreplace(ends, e)
        else:
            heapq.heappush(ends, e)
    return len(ends)` },
    ],
  },

  flashcards: [
    { id: 'fc-conventions', front: 'Closed vs half-open: touching intervals?', back: 'Closed $[1, 5]$, $[5, 9]$ overlap (share 5); half-open $[1, 5)$, $[5, 9)$ do not.' },
    { id: 'fc-overlap', front: 'Overlap test (half-open)?', back: '$a < d$ and $c < b$: each starts before the other ends.' },
    { id: 'fc-merge', front: 'Merge intervals: key and comparison?', back: 'Sort by start; compare with the **last merged block**; extend with `max(end)`.' },
    { id: 'fc-insert', front: 'Insert into a sorted disjoint list?', back: 'Copy those ending before $s$; absorb those starting by $e$; copy the rest. $O(n)$.' },
    { id: 'fc-covered', front: 'Remove covered intervals: sort key?', back: '`(start, -end)`; covered iff end $≤$ max end so far.' },
    { id: 'fc-select', front: 'Most non-overlapping intervals?', back: 'Sort by **end**, take each compatible one; proof: greedy stays ahead.' },
    { id: 'fc-select-fail', front: 'Counterexamples for selection rules?', back: 'Earliest start: `[0,8]` blocks 4 short ones. Shortest: `[4,7]` overlaps `[1,5]`, `[6,10]`. Fewest conflicts: an 11-interval instance.' },
    { id: 'fc-arrows', front: 'Fewest arrows for closed balloons?', back: 'Sort by end; arrow at the end of the first unburst; equals the max number of disjoint balloons.' },
    { id: 'fc-rooms', front: 'Rooms needed?', back: 'Maximum depth (meetings in progress at once): lower bound + greedy reuse.' },
    { id: 'fc-sweep', front: 'Sweep line for depth?', back: '$(s, +1)$, $(e, −1)$ sorted; running total; a difference array on sorted coordinates.' },
    { id: 'fc-ties', front: 'Event ties?', back: 'Half-open: ends first. Closed: starts first.' },
    { id: 'fc-heap-rooms', front: 'Rooms with a heap?', back: 'Sort by start; min-heap of end times; reuse if `ends[0] <= s`; final size = rooms.' },
    { id: 'fc-two-lists', front: 'Intersect two sorted disjoint lists?', back: 'Two pointers; record $[max(starts), min(ends)]$; advance the one that ends first.' },
  ],
};
