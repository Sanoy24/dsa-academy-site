// Chapter 85 · Fenwick Trees (Binary Indexed Trees) [Advanced]. Data only (schema v1).
// Builds on prefix-sums (P[i] = sum of the first i elements, difference arrays) and
// bit-manipulation (x & −x isolates the lowest set bit).
// Contents: what slot i covers and why i & −i; proofs for the query and the update path; O(n) build;
// the segment tree without its right children; range update / point query and range / range with two
// trees; inversions; k-th item by binary lifting; why min and max fail; the 2D version; comparison
// with segment trees.
// Convention: the array `a` is 0-based and ranges are half-open slices; the tree's slots are 1-based,
// and prefix(i) = sum(a[:i]) = P[i] of the prefix-sums chapter. Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });
const T = (nodes, root, highlight = []) => ({ kind: 'tree', nodes, root, highlight });

// Coverage picture: one row per lowbit, the entry i sits on every array position that slot i covers.
const COVER = {
  kind: 'grid',
  cells: [
    [1, '·', 3, '·', 5, '·', 7, '·'],
    [2, 2, '·', '·', 6, 6, '·', '·'],
    [4, 4, 4, 4, '·', '·', '·', '·'],
    [8, 8, 8, 8, 8, 8, 8, 8],
  ],
};
const COVER7 = { ...COVER, highlight: [[0, 6], [1, 4], [1, 5], [2, 0], [2, 1], [2, 2], [2, 3]] };
const COVER3 = { ...COVER, highlight: [[0, 2], [2, 2], [3, 2]] };

// The parent of i is i + lowbit(i): the update path climbs this tree.
const UPTREE = (hl = []) => T([
  { id: '8', label: '8', children: ['4', '6', '7'] }, { id: '4', label: '4', children: ['2', '3'] }, { id: '6', label: '6', children: ['5'] },
  { id: '7', label: '7' }, { id: '2', label: '2', children: ['1'] }, { id: '3', label: '3' }, { id: '5', label: '5' }, { id: '1', label: '1' },
], '8', hl);

// The segment tree of the example; ringed = left children and the root = exactly the Fenwick slots.
const SEGMENT = T([
  { id: 'r', label: '38', children: ['a', 'b'] }, { id: 'a', label: '12', children: ['c', 'd'] }, { id: 'b', label: '26', children: ['e', 'f'] },
  { id: 'c', label: '7', children: ['0', '1'] }, { id: 'd', label: '5', children: ['2', '3'] }, { id: 'e', label: '12', children: ['4', '5'] }, { id: 'f', label: '14', children: ['6', '7'] },
  { id: '0', label: '2' }, { id: '1', label: '5' }, { id: '2', label: '1' }, { id: '3', label: '4' }, { id: '4', label: '9' }, { id: '5', label: '3' }, { id: '6', label: '6' }, { id: '7', label: '8' },
], 'r', ['r', 'a', 'c', 'e', '0', '2', '4', '6']);

export default {
  schemaVersion: 1,
  id: 'fenwick-trees',

  // A — objectives
  objectives: [
    'Say exactly which elements slot $i$ of a Fenwick tree covers, and why the lowest set bit `i & -i` is the right length.',
    'Implement `prefix` and `add` in a few lines each, and **prove** that both visit $O(log n)$ slots and the right ones.',
    'Build the tree in $O(n)$, and explain it as a segment tree without its right children.',
    'Turn the structure around with a **difference array**: range update with point query, and range update with range query using two trees.',
    'Count inversions, compute ranks and find the **$k$-th smallest** element by binary lifting over the slots.',
    'Explain why general range queries need an **inverse** operation, with a counterexample for minimum, and choose between a Fenwick tree and a segment tree.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'prefix-sums': 'You need $P[i]$ = the sum of the first $i$ elements, the range formula $P[r] − P[l]$ for `a[l:r]`, and difference arrays (add $v$ at $l$, subtract it at $r$). A Fenwick tree keeps $P$ available while the array changes.',
    'bit-manipulation': 'You need the lowest set bit: `x & -x` keeps only that bit, for example $12 = 1100₂$ gives $4$. Subtracting it clears it: $12 − 4 = 8$. The whole structure rests on these two facts.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A shop wants to know at any time "how much have we sold up to day $i$?", while late corrections to earlier days keep coming in. A list of daily amounts makes corrections easy and totals slow. A list of running totals does the opposite: correcting day 1 changes every later total.' },
    { t: 'p', text: 'A **Fenwick tree** (also **binary indexed tree**, published by Peter Fenwick in 1994) is a compromise that looks almost like magic: one plain list of $n$ numbers, no pointers, two loops of three lines each. Slot $i$ holds the total of a block of days ending at day $i$. The length of the block is the lowest set bit of $i$: slot 7 covers one day, slot 6 two days, slot 8 eight days.' },
    { t: 'p', text: 'To get the total of the first 7 days, split 7 into its binary parts, $7 = 4 + 2 + 1$, and read three slots: the first 4 days, the next 2, the last 1. Any number up to a million has at most 20 binary digits, so any total needs at most 20 reads.' },
    { t: 'predict', prompt: 'The total of the first 13 days is read from one slot per set bit of 13. How many slots is that?', accept: ['3'], numeric: true, placeholder: 'a count', explain: '**3**: $13 = 8 + 4 + 1 = 1101₂$. The slots are 13 (one day), 12 (four days) and 8 (eight days).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'cover', title: 'What slot i covers, and why i & −i', label: 'essential',
      blocks: [
        { t: 'p', text: 'Write $low(i) = i & −i$ for the lowest set bit of $i ≥ 1$. The slots are numbered from 1, and slot $i$ stores the sum of the $low(i)$ elements ending with the $i$-th one. In 0-based slices:' },
        { t: 'formula', text: 'tree[i] = sum(a[i − low(i) : i])', caption: 'Slot i covers low(i) elements and ends at the i-th.' },
        { t: 'figure', diagram: COVER, caption: 'Columns are the elements `a[0]` to `a[7]`. Each row holds the slots with the same lowest bit: 1, 2, 4 and 8. A number $i$ is written on every element that slot $i$ covers.' },
        { t: 'p', text: '**Why this length?** Look at the binary form of $i$. Removing the lowest bit gives $i − low(i)$, which is a number with one bit fewer. So "the first $i$ elements" splits into "the first $i − low(i)$ elements" and one block that a single slot stores. Repeat until nothing is left: the number of blocks is the number of set bits.' },
        { t: 'p', text: '**Why start at 1?** $low(0) = 0$: slot 0 would cover nothing, and the loops below would never move away from it. Shifting by one also makes `prefix(i)` mean "the first $i$ elements", exactly $P[i]$ from the prefix-sums chapter.' },
        { t: 'callout', tone: 'note', title: 'A segment tree without its right children', blocks: [
          { t: 'p', text: 'For $n$ a power of two, draw the segment tree of sums and cross out every **right** child. A right child is redundant: it equals its parent minus its left sibling. What remains, the root and all left children, is exactly $n$ nodes, and they are the $n$ Fenwick slots. This is why the structure needs subtraction, and why it needs half the memory.' },
        ] },
        { t: 'figure', diagram: SEGMENT, caption: 'The [segment tree](#segment-trees) for `a = [2, 5, 1, 4, 9, 3, 6, 8]`. The ringed nodes are the Fenwick slots: read in order of their right ends they give `tree[1:] = [2, 7, 1, 12, 9, 12, 6, 38]`.' },
      ],
    },
    {
      id: 'query', title: 'The query path: remove the lowest bit', label: 'essential',
      blocks: [
        { t: 'code', code: `def prefix(tree, i):          # sum of the first i elements
    total = 0
    while i > 0:
        total += tree[i]
        i -= i & -i           # clear the lowest set bit
    return total

print(prefix([0, 2, 7, 1, 12, 9, 12, 6, 38], 7))   # 30` },
        { t: 'callout', tone: 'proof', title: 'The query is correct and reads one slot per set bit', blocks: [
          { t: 'p', text: 'Invariant: at the top of the loop, `total` + (sum of the first $i$ elements, for the current $i$) = the answer. It holds at the start with `total = 0`. One step reads the sum of `a[i - low(i) : i]`, which is the last block of the current prefix, and what is left is the prefix of length $i − low(i)$. At the end $i = 0$ and the remaining prefix is empty, so `total` is the answer.' },
          { t: 'p', text: 'Each step clears one set bit of $i$, so the number of steps is the number of set bits, at most $⌊log₂ n⌋ + 1$. ∎' },
        ] },
        { t: 'figure', diagram: COVER7, caption: '`prefix(7)`: slot 7 (one element), slot 6 (two), slot 4 (four). The three blocks tile the first 7 columns.' },
        { t: 'p', text: '**Range sums** come from subtraction, as with prefix sums: the sum of `a[l:r]` is `prefix(r) - prefix(l)`. That is up to twice $log₂ n$ reads, on average about $log₂ n$ because half of the bits of a random index are 0.' },
      ],
    },
    {
      id: 'update', title: 'The update path: add the lowest bit', label: 'essential',
      blocks: [
        { t: 'p', text: 'Adding $x$ to one element must change **every slot that covers it**, and no other. The claim is that these slots are found by repeatedly **adding** the lowest bit.' },
        { t: 'code', code: `def add(tree, i, x):          # a[i] += x, i is 0-based
    i += 1                    # element i is the (i + 1)-th
    while i < len(tree):
        tree[i] += x
        i += i & -i

t = [0, 2, 7, 1, 12, 9, 12, 6, 38]
add(t, 2, 9)
print(t)                      # [0, 2, 7, 10, 21, 9, 12, 6, 47]` },
        { t: 'callout', tone: 'proof', title: 'Theorem: the slots covering position p are p, p + low(p), and so on', blocks: [
          { t: 'p', text: 'Count positions from 1. Slot $j$ covers position $p$ when $j − low(j) < p ≤ j$. Slot $p$ covers $p$, and no smaller slot does. Let $low(p) = 2ᵏ$ and $q = p + 2ᵏ$. We show: **a slot $j > p$ covers $p$ exactly when it covers $q$.** Then the slots covering $p$ are $p$ itself plus those covering $q$, and repeating the argument from $q$ gives the whole path.' },
          { t: 'p', text: '**From p to q.** Let $j > p$ cover $p$, with $low(j) = 2ᵐ$. Then $p$ lies strictly between $j − 2ᵐ$ and $j$, which are neighbouring multiples of $2ᵐ$. So $p$ is not a multiple of $2ᵐ$, hence $k < m$. Now $j$ is a multiple of $2ᵏ$ larger than $p$, and the next one after $p$ is $q$, so $q ≤ j$. Also $q > p > j − 2ᵐ$. So $j$ covers $q$.' },
          { t: 'p', text: '**From q to p.** Let $j$ cover $q$, with $low(j) = 2ᵐ$. Adding $2ᵏ$ to $p$ makes a carry, so $q$ is a multiple of $2ᵏ⁺¹$. First, $m > k$: this is clear if $j = q$. If $j > q$, then $q$ lies strictly between two neighbouring multiples of $2ᵐ$, so it is not a multiple of $2ᵐ$, which forces $m > k + 1$. Now $j − 2ᵐ$ is a multiple of $2ᵏ⁺¹$ and is less than $q$, so $j − 2ᵐ ≤ q − 2ᵏ⁺¹ < p$. Together with $p < q ≤ j$ this says that $j$ covers $p$. ∎' },
        ] },
        { t: 'p', text: '**Cost.** Each step at least doubles the lowest bit (the carry above), and it can double at most $⌊log₂ n⌋$ times before the index exceeds $n$. So an update touches at most $⌊log₂ n⌋ + 1$ slots.' },
        { t: 'figure', diagram: UPTREE(['3', '4', '8']), caption: 'Every slot points to $i + low(i)$. An update of the third element climbs $3 → 4 → 8$. A slot\'s children are the shorter blocks inside its own block.' },
        { t: 'callout', tone: 'warning', title: '"add", not "assign"', blocks: [
          { t: 'p', text: 'The structure stores sums, so it understands changes, not new values. To set `a[i] = x`, keep the array next to the tree and call `add(i, x - a[i])`, then store `x` in `a`.' },
        ] },
      ],
    },
    {
      id: 'build', title: 'Building in O(n)', label: 'essential',
      blocks: [
        { t: 'p', text: 'Calling `add` for each element costs $O(n log n)$. Two linear methods exist, and both follow directly from the definition:' },
        { t: 'list', items: [
          '**Push to the parent.** Start with `tree[i] = a[i - 1]`. For $i = 1, 2, …, n$: add `tree[i]` to `tree[i + low(i)]`. When $i$ is reached, all blocks inside its own block belong to smaller indices and have already been added, so `tree[i]` is final. Each slot is passed on once.',
          '**From prefix sums.** `tree[i] = P[i] - P[i - low(i)]`: the definition itself.',
        ] },
        { t: 'p', text: 'Why is the first one complete? The block of $i$ consists of element $i$ and the blocks of its children $i − 1$, $i − 2$, $i − 4$, … (all $i − 2ʲ$ with $2ʲ < low(i)$). For $i = 8$ these are the slots 7, 6 and 4 with lengths 1, 2 and 4, plus the element itself: $1 + 2 + 4 + 1 = 8$. Measured for $n = 10⁶$: $n$ calls of `add` 1.29 s, the linear build 0.10 s.' },
      ],
    },
    {
      id: 'ranges', title: 'Range updates with a difference array', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $D[i] = a[i] − a[i − 1]$ be the difference array (with $a[−1] = 0$), so that $a[i] = D[0] + … + D[i]$. Adding $v$ to all of `a[l:r]` changes only two differences: $D[l]$ by $+v$ and $D[r]$ by $−v$.' },
        { t: 'p', text: '**Range update, point query.** Keep a Fenwick tree **over D**. A range update is two calls of `add`; the value $a[i]$ is `prefix(i + 1)`. This is the difference array of [Prefix Sums](#prefix-sums) without its weakness: values can be read at any moment.' },
        { t: 'p', text: '**Range update, range query.** Now we want $P[x] = a[0] + … + a[x − 1]$ in terms of $D$. Element $D[d]$ is part of $a[d], a[d + 1], …, a[x − 1]$: that is $x − d$ times. So' },
        { t: 'formula', text: 'P[x] = Σ D[d] · (x − d) = x · Σ D[d] − Σ D[d] · d', caption: 'All sums run over d = 0 … x − 1.' },
        { t: 'p', text: 'Neither sum on the right depends on $x$ except through its upper limit, so both are prefix sums, one of $D[d]$ and one of $D[d] · d$. **Two Fenwick trees** give range updates and range sums in $O(log n)$ (listing 3), without any lazy tags. On $n = 10⁵$ with $10⁵$ range updates and $10⁵$ range sums this took 0.65 s, against 5.55 s for the recursive lazy segment tree of the previous chapter.' },
      ],
    },
    {
      id: 'counting', title: 'A tree of counts: inversions, ranks, k-th smallest', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let `a[v]` be **how many items with value $v$** we have seen. Then `prefix(v)` counts the items smaller than $v$, in $O(log n)$, while items come and go. Values that are large, negative or not integers are first replaced by their ranks (coordinate compression).' },
        { t: 'p', text: '**Inversions** (pairs $i < j$ with $a[i] > a[j]$): scan from left to right; for each element, count the earlier ones that are larger, then insert it (listing 2). Merge sort does the same job in $O(n log n)$, but the tree also gives the answer **per element** and after every step.' },
        { t: 'p', text: '**The $k$-th smallest by binary lifting.** We want the largest `pos` whose first `pos` values contain fewer than $k$ items; then the value `pos` is the answer. Build `pos` from its highest bit down: try to add $2ʲ$, and keep it if the block added still leaves fewer than $k$ items in total.' },
        { t: 'callout', tone: 'proof', title: 'Why one slot answers each trial', blocks: [
          { t: 'p', text: 'When bit $j$ is tried, `pos` is a sum of higher powers, so it is a multiple of $2ʲ⁺¹$. Hence $low(pos + 2ʲ) = 2ʲ$, and slot $pos + 2ʲ$ covers exactly `a[pos : pos + 2ʲ]`: the block we want to add. If that sum is less than the remaining $k$, all of these items come before the $k$-th one: skip them and reduce $k$. Counts are non-negative, so prefix sums never decrease, and the greedy choice of bits finds the largest valid `pos`, just as in binary search. One read per bit: $O(log n)$. ∎' },
        ] },
        { t: 'p', text: 'A binary search that calls `prefix` for every probe would cost $O(log² n)$. With $n = 10⁶$ and $10⁵$ lookups: 2.60 s against 0.30 s for lifting.' },
        { t: 'callout', tone: 'interview', title: 'What interviewers want to hear', blocks: [
          { t: 'p', text: '"I need the number of earlier elements smaller than this one, and elements keep arriving. That is a prefix sum over a changing array of counts, so a Fenwick tree over the ranks: $O(n log n)$ in total." In Python, mention that a sorted list with `bisect.insort` is a simple alternative with $O(n)$ insertion.' },
        ] },
      ],
    },
    {
      id: 'inverse', title: 'Why min and max do not work in general', label: 'essential',
      blocks: [
        { t: 'p', text: 'A Fenwick tree stores blocks that end at special places. A range `a[l:r]` that starts elsewhere is obtained by **removing** a prefix, which needs an inverse operation. Sum has one (subtraction), and so do XOR (itself) and multiplication by non-zero numbers modulo a prime (division). Minimum, maximum and gcd do not.' },
        { t: 'callout', tone: 'counterexample', title: 'Two arrays with the same prefix minima', blocks: [
          { t: 'p', text: '`[1, 5]` and `[1, 3]` both have the prefix minima 1 and 1. But the minimum of `a[1:2]` is 5 in one and 3 in the other. No formula using only prefix minima can tell them apart.' },
          { t: 'p', text: '**Updates fail too.** With `a = [1, 5]`, slot 2 stores $min(1, 5) = 1$. Raise `a[0]` from 1 to 9: slot 2 must become 5, but the stored 1 does not say where it came from or what the second smallest value is.' },
        ] },
        { t: 'p', text: '**What does work:** prefix maxima (or minima) when values only ever **improve**. If every update raises an element, `tree[i] = max(tree[i], x)` along the update path is right, because the old value can never be the maximum of a block after a larger one was written into it. This is enough for many DP problems, such as the longest increasing subsequence (coding exercise 3). For general range minima with updates, use a [segment tree](#segment-trees); without updates, a [sparse table](#sparse-tables).' },
      ],
    },
    {
      id: 'two-d', title: 'Two dimensions', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Apply the idea to rows and columns at once: slot $(i, j)$ stores the sum of the rectangle of the $low(i)$ rows ending at $i$ and the $low(j)$ columns ending at $j$. Both loops are simply nested (listing 5). A prefix rectangle is tiled by (blocks of $i$) × (blocks of $j$), and an element $(p, q)$ is covered by slot $(i, j)$ exactly when $i$ covers $p$ and $j$ covers $q$. So both proofs carry over, one dimension at a time.' },
        { t: 'p', text: 'Update and query cost $O(log R · log C)$. A general rectangle needs four prefix queries with inclusion and exclusion, as in the 2D prefix sums. A 2D segment tree has the same bounds and several times the code.' },
      ],
    },
    {
      id: 'versus', title: 'Fenwick tree or segment tree?', label: 'essential',
      blocks: [
        { t: 'table', head: ['', 'Fenwick tree', 'Segment tree'], rows: [
          ['memory', '$n + 1$ numbers', '$2n$ (iterative) to $4n$'],
          ['code', 'two loops of three lines', '20 to 50 lines'],
          ['range query', 'needs an inverse', 'any associative merge'],
          ['range update + range query', 'sums only, two trees', 'anything that works with lazy tags'],
          ['$k$-th item', 'binary lifting', 'descent'],
          ['two dimensions', 'nested loops', 'a tree of trees'],
        ] },
        { t: 'p', text: 'Both are $O(log n)$ per operation. Measured on $n = 10⁵$ with $10⁵$ updates and $10⁵$ range sums in Python: Fenwick 0.46 s, iterative segment tree 0.90 s, recursive segment tree 1.27 s.' },
        { t: 'p', text: '**Rule of thumb:** sums, counts or XOR with point updates: Fenwick. Anything else with updates: segment tree. No updates at all: neither, use prefix sums or a sparse table.' },
        { t: 'p', text: '**Real uses.** Fenwick introduced the structure to keep cumulative frequencies for adaptive arithmetic coding in data compression, where symbol counts change after every symbol. Today it appears in rank statistics (Kendall\'s τ counts inversions), leaderboards with bounded scores, order-book depth by price level, and weighted random sampling with changing weights (a $k$-th item search).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: COVER, caption: 'Which elements each slot covers for $n = 8$. In column $p$, reading downwards, stand the slots an update of that element must change. Static figures: no Fenwick visualizer is planned for Stage 4.' },
    { diagram: COVER7, caption: 'Query: `prefix(7)` reads the slots 7, 6 and 4. No two share a column.' },
    { diagram: COVER3, caption: 'Update of `a[2]`: the slots in its column are 3, 4 and 8, the path $i → i + low(i)$.' },
    { diagram: UPTREE(), caption: 'The slots as a tree with parent $i + low(i)$. The root 8 covers everything.' },
  ],

  // F — code
  code: [
    {
      id: 'fenwick', title: 'The standard Fenwick tree',
      code: `class Fenwick:
    """Prefix sums under point updates. a is 0-based; prefix(i) = sum(a[:i])."""
    def __init__(self, a):
        self.n = len(a)
        self.tree = [0] + list(a)          # slot 0 is never used
        for i in range(1, self.n + 1):     # O(n) build: pass each block to its parent
            j = i + (i & -i)
            if j <= self.n:
                self.tree[j] += self.tree[i]

    def add(self, i, x):
        """a[i] += x"""
        i += 1                             # element i is the (i + 1)-th
        while i <= self.n:
            self.tree[i] += x
            i += i & -i                    # the next block that contains it

    def prefix(self, i):
        """sum(a[:i])"""
        total = 0
        while i > 0:
            total += self.tree[i]
            i -= i & -i                    # drop the block just added
        return total

    def range_sum(self, l, r):
        """sum(a[l:r])"""
        return self.prefix(r) - self.prefix(l)

f = Fenwick([2, 5, 1, 4, 9, 3, 6, 8])
print(f.tree)                          # [0, 2, 7, 1, 12, 9, 12, 6, 38]
print(f.prefix(7), f.range_sum(1, 7))  # 30 28
f.add(2, 9)
print(f.range_sum(1, 7), f.tree)       # 37 [0, 2, 7, 10, 21, 9, 12, 6, 47]`,
      walkthrough: [
        { lines: [3, 9], text: 'Slot $i$ starts with its own element. By the time the loop reaches $i$, all shorter blocks inside its block have been added, so it is final and can be passed on to $i + low(i)$.' },
        { lines: [11, 16], text: 'The only place where the 0-based index is shifted. Then climb: adding the lowest bit visits exactly the slots that cover the element.' },
        { lines: [18, 24], text: 'No shift here: the argument is a **count** of elements. Subtracting the lowest bit walks through the binary parts of $i$.' },
        { lines: [26, 28], text: 'The inverse at work: a range is a difference of two prefixes.' },
        { lines: [30, 34], text: 'Slots 3, 4 and 8 changed by 9; all others stayed.' },
      ],
      tests: [
        { input: 'Fenwick([]).prefix(0)', expected: '0' },
        { input: 'Fenwick([5]).range_sum(0, 1)', expected: '5' },
        { input: '[Fenwick([1, 2, 3, 4, 5]).prefix(i) for i in range(6)]', expected: '[0, 1, 3, 6, 10, 15]' },
        { input: '(lambda f: (f.add(4, 10), f.range_sum(3, 5)))(Fenwick([1, 2, 3, 4, 5]))', expected: '(None, 19)' },
      ],
    },
    {
      id: 'inversions', title: 'Counting inversions with a tree of counts',
      code: `def count_inversions(a):
    rank = {x: i for i, x in enumerate(sorted(set(a)), 1)}   # ranks 1..m, equal values share one
    m = len(rank)
    tree = [0] * (m + 1)
    inversions = 0
    for seen, x in enumerate(a):
        i, not_larger = rank[x], 0
        while i > 0:                       # earlier elements <= x
            not_larger += tree[i]
            i -= i & -i
        inversions += seen - not_larger    # earlier elements > x
        i = rank[x]
        while i <= m:                      # insert x
            tree[i] += 1
            i += i & -i
    return inversions

print(count_inversions([3, 1, 4, 1, 5]))   # 3
print(count_inversions([5, 4, 3, 2, 1]))   # 10`,
      walkthrough: [
        { lines: [2, 4], text: 'Compression: only the order matters, so replace values by ranks. Starting the ranks at 1 lets us use them directly as slots.' },
        { lines: [6, 11], text: '`seen` elements came before. Those not larger than $x$ are a prefix of the counts; the rest are larger, and each forms an inversion with $x$.' },
        { lines: [12, 15], text: 'Insert after counting, so that an element is never compared with itself.' },
        { lines: [18, 19], text: 'The pairs are (3, 1), (3, 1) and (4, 1). Equal elements are not inversions.' },
      ],
      tests: [
        { input: 'count_inversions([])', expected: '0' },
        { input: 'count_inversions([2, 2, 2])', expected: '0' },
        { input: 'count_inversions([2, 4, 1, 3, 5])', expected: '3' },
        { input: 'count_inversions([-5, 10**12, -7])', expected: '2' },
      ],
    },
    {
      id: 'range-range', title: 'Range update and range sum with two trees',
      code: `class RangeFenwick:
    """a starts as n zeros. Two trees over the differences D: D[d] and D[d] * d."""
    def __init__(self, n):
        self.n = n
        self.b1 = [0] * (n + 2)
        self.b2 = [0] * (n + 2)

    def _add(self, d, x):                  # D[d] += x
        i, xd = d + 1, x * d
        while i <= self.n + 1:
            self.b1[i] += x
            self.b2[i] += xd
            i += i & -i

    def add(self, l, r, x):
        """a[i] += x for i in range(l, r)"""
        self._add(l, x)
        self._add(r, -x)                   # r may be n: that is why there is one extra slot

    def get(self, i):
        """a[i]: a prefix sum of D"""
        i, total = i + 1, 0
        while i > 0:
            total += self.b1[i]
            i -= i & -i
        return total

    def prefix(self, x):
        """sum(a[:x]) = x * sum(D[:x]) - sum(d * D[d] for d < x)"""
        i, s1, s2 = x, 0, 0
        while i > 0:
            s1 += self.b1[i]
            s2 += self.b2[i]
            i -= i & -i
        return x * s1 - s2

    def range_sum(self, l, r):
        return self.prefix(r) - self.prefix(l)

f = RangeFenwick(5)
f.add(1, 4, 3)                             # a = [0, 3, 3, 3, 0]
f.add(3, 5, 10)                            # a = [0, 3, 3, 13, 10]
print([f.get(i) for i in range(5)])        # [0, 3, 3, 13, 10]
print(f.range_sum(2, 5), f.range_sum(0, 2))   # 26 3`,
      walkthrough: [
        { lines: [8, 13], text: 'One change of $D[d]$ updates both trees on the same path: by $x$ in the first and by $x · d$ in the second.' },
        { lines: [15, 18], text: 'A range update is two changes of $D$. Changing $D[n]$ has no effect on any element, but the slot must exist or be skipped.' },
        { lines: [20, 26], text: 'If only single values are needed, this and `b1` are the whole structure: range update, point query.' },
        { lines: [28, 35], text: 'The formula from the text. $s1$ and $s2$ are read on the same path.' },
      ],
      tests: [
        { input: '(lambda f: (f.add(0, 3, 2), f.range_sum(0, 3), f.range_sum(1, 2)))(RangeFenwick(3))', expected: '(None, 6, 2)' },
        { input: '(lambda f: (f.add(0, 1, 5), f.add(0, 1, -5), f.range_sum(0, 1)))(RangeFenwick(1))', expected: '(None, None, 0)' },
        { input: 'RangeFenwick(4).range_sum(0, 4)', expected: '0' },
      ],
    },
    {
      id: 'order-statistics', title: 'A sorted multiset of small integers: rank and k-th',
      code: `class Multiset:
    """Items are integers in range(m)."""
    def __init__(self, m):
        self.m = m
        self.tree = [0] * (m + 1)
        self.top = 1 << m.bit_length() - 1     # the largest power of two <= m

    def add(self, v, times=1):                 # times = -1 removes one copy
        i = v + 1
        while i <= self.m:
            self.tree[i] += times
            i += i & -i

    def rank(self, v):
        """How many items are < v?"""
        total = 0
        while v > 0:
            total += self.tree[v]
            v -= v & -v
        return total

    def kth(self, k):
        """The k-th smallest item, k = 1, 2, ... (k <= number of items)."""
        pos, step = 0, self.top
        while step:
            if pos + step <= self.m and self.tree[pos + step] < k:
                pos += step                    # these items all come before the k-th
                k -= self.tree[pos]
            step //= 2
        return pos

s = Multiset(8)
for v in [2, 7, 0, 7, 3, 2, 5, 7]:
    s.add(v)
print(s.rank(5), s.rank(8))                    # 4 8
print([s.kth(k) for k in range(1, 9)])         # [0, 2, 2, 3, 5, 7, 7, 7]
s.add(2, -1)
print(s.kth(3))                                # 3`,
      walkthrough: [
        { lines: [6, 6], text: 'Subtraction binds tighter than `<<` in Python, so this is $2$ to the power (bit length − 1).' },
        { lines: [22, 30], text: 'Binary lifting from the highest bit down. Slot `pos + step` covers exactly the `step` values after the first `pos`. At the end, `pos` values hold fewer than $k$ items and one more value would reach $k$: so the answer is the value `pos`.' },
        { lines: [37, 38], text: 'Removing an item is adding $−1$. Never remove what is not there: the lifting needs non-negative counts.' },
      ],
      tests: [
        { input: '(lambda s: (s.add(0), s.kth(1), s.rank(1)))(Multiset(1))', expected: '(None, 0, 1)' },
        { input: '(lambda s: (s.add(4), s.add(1, 2), [s.kth(k) for k in (1, 2, 3)]))(Multiset(5))', expected: '(None, None, [1, 1, 4])' },
      ],
    },
    {
      id: 'two-d', title: 'Two dimensions: point update, rectangle sum [Advanced]',
      code: `class Fenwick2D:
    def __init__(self, R, C):
        self.R, self.C = R, C
        self.tree = [[0] * (C + 1) for _ in range(R + 1)]

    def add(self, r, c, x):
        i = r + 1
        while i <= self.R:
            row, j = self.tree[i], c + 1
            while j <= self.C:             # start again at c + 1 for every row slot
                row[j] += x
                j += j & -j
            i += i & -i

    def prefix(self, r, c):
        """Sum of the first r rows and first c columns."""
        total = 0
        while r > 0:
            row, j = self.tree[r], c
            while j > 0:
                total += row[j]
                j -= j & -j
            r -= r & -r
        return total

    def rect(self, r1, c1, r2, c2):
        """Sum over rows r1..r2-1 and columns c1..c2-1."""
        return (self.prefix(r2, c2) - self.prefix(r1, c2)
                - self.prefix(r2, c1) + self.prefix(r1, c1))

f = Fenwick2D(3, 4)
f.add(0, 0, 5)
f.add(1, 2, 7)
f.add(2, 3, 1)
print(f.prefix(3, 4), f.rect(1, 1, 3, 4), f.rect(0, 1, 2, 3))   # 13 8 7`,
      walkthrough: [
        { lines: [6, 13], text: 'The column index must be reset for each row slot. A single shared `j` that is not reset is the classic mistake here.' },
        { lines: [26, 29], text: 'Inclusion and exclusion with four prefix rectangles.' },
      ],
      tests: [
        { input: 'Fenwick2D(2, 2).rect(0, 0, 2, 2)', expected: '0' },
        { input: '(lambda f: (f.add(1, 1, 3), f.add(1, 1, 4), f.rect(1, 1, 2, 2), f.rect(0, 0, 1, 2)))(Fenwick2D(2, 2))', expected: '(None, None, 7, 0)' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`prefix(i)`', best: '$O(1)$ ($i$ a power of two)', average: 'about $½ log₂ n$ reads', worst: '$O(log n)$', space: '$O(1)$', why: 'One read per set bit of $i$, at most $⌊log₂ n⌋ + 1$.' },
      { operation: '`add(i, x)`', best: '$O(1)$ ($i + 1 = n$, for example)', worst: '$O(log n)$', space: '$O(1)$', why: 'The lowest bit at least doubles at each step, until the index passes $n$.' },
      { operation: 'build', worst: '$Θ(n)$', space: '$n + 1$ numbers', why: 'Each slot is passed to its parent once.' },
      { operation: 'range update + point or range query', worst: '$O(log n)$', space: '$O(n)$, one or two trees', why: 'Two point updates on the difference array; the answer is one or two prefix sums per border.' },
      { operation: '$k$-th item', worst: '$O(log n)$', space: '$O(1)$', why: 'One slot is read per power of two.' },
      { operation: '2D update and query', worst: '$O(log R · log C)$', space: '$Θ(RC)$', why: 'A path of rows, and for each row slot a path of columns.' },
    ],
    notes: [
      { t: 'p', text: '**In practice:** the constant is small. Counting the inversions of $10⁵$ random numbers took 0.17 s with the tree; comparing all pairs took 0.33 s for only $4 000$ numbers.' },
      { t: 'p', text: '**Large powers of two and caches:** in compiled languages, long paths at power-of-two distances can hit the same cache lines. It matters only for very large trees and is not an issue in Python.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'One query and one update by hand', level: 'easy',
      problem: [{ t: 'p', text: 'For `a = [2, 5, 1, 4, 9, 3, 6, 8]` build the tree, compute `prefix(7)`, then add 9 to `a[2]`.' }],
      steps: [
        { text: 'Build: slots with odd index hold one element: 2, 1, 9, 6. Slot 2 covers two: $2 + 5 = 7$; slot 6: $9 + 3 = 12$. Slot 4 covers four: $2 + 5 + 1 + 4 = 12$. Slot 8 covers all: 38.', state: A(['-', 2, 7, 1, 12, 9, 12, 6, 38]) },
        { text: '`prefix(7)`: $7 = 111₂$: read `tree[7]` = 6. Clear the lowest bit: $6 = 110₂$: read 12. Clear: $4 = 100₂$: read 12. Clear: 0, stop. Total $6 + 12 + 12 = 30$.', state: A(['-', 2, 7, 1, 12, 9, 12, 6, 38], [4, 6, 7]) },
        { text: 'Check: $38 − 8 = 30$. ✓' },
        { text: '`add(2, 9)`: position $3 = 011₂$. Slot 3 becomes 10. $3 + 1 = 4$: slot 4 becomes 21. $4 + 4 = 8$: slot 8 becomes 47. $8 + 8 = 16 > 8$, stop.', state: A(['-', 2, 7, 10, 21, 9, 12, 6, 47], [3, 4, 8]) },
      ],
      takeaway: 'Queries remove the lowest bit and go down to 0. Updates add it and go up past $n$.',
    },
    {
      title: 'Counting inversions', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 2 on `[3, 1, 4, 1, 5]`. The ranks are 1 → 1, 3 → 2, 4 → 3, 5 → 4.' }],
      steps: [
        { text: '3 (rank 2): nothing seen, 0 inversions. Insert: counts by rank are 0, 1, 0, 0.', state: A([0, 1, 0, 0], [1]) },
        { text: '1 (rank 1): 1 seen, 0 of them $≤ 1$: 1 inversion, the pair (3, 1). Counts 1, 1, 0, 0.', state: A([1, 1, 0, 0], [0]) },
        { text: '4 (rank 3): 2 seen, both $≤ 4$: 0 inversions. Counts 1, 1, 1, 0.', state: A([1, 1, 1, 0], [2]) },
        { text: '1 (rank 1): 3 seen, one is $≤ 1$: 2 inversions, the pairs (3, 1) and (4, 1). Counts 2, 1, 1, 0.', state: A([2, 1, 1, 0], [0]) },
        { text: '5 (rank 4): 4 seen, all $≤ 5$: 0. Total **3**. The arrays shown are the logical counts; the tree stores their block sums.' },
      ],
      takeaway: 'Scan the positions in order and let the tree index the values: a two-condition count becomes a loop plus a prefix sum.',
    },
    {
      title: 'Range update and range sum with two trees', level: 'medium',
      problem: [{ t: 'p', text: 'An array of 5 zeros gets `add(1, 4, 3)`. Compute the sums of `a[:3]` and `a[:5]` with the formula $P[x] = x · Σ D[d] − Σ D[d] · d$.' }],
      steps: [
        { text: 'The array is now `[0, 3, 3, 3, 0]`. Its differences: $D[1] = 3$ and $D[4] = −3$, all others 0.', state: A([0, 3, 0, 0, -3], [1, 4]) },
        { text: 'The second tree holds $D[d] · d$: $3 · 1 = 3$ at $d = 1$ and $−3 · 4 = −12$ at $d = 4$.', state: A([0, 3, 0, 0, -12], [1, 4]) },
        { text: '$P[3]$: $Σ D = 3$ and $Σ D · d = 3$ over $d < 3$. So $3 · 3 − 3 = 6 = 0 + 3 + 3$. ✓' },
        { text: '$P[5]$: $Σ D = 0$ and $Σ D · d = 3 − 12 = −9$. So $5 · 0 + 9 = 9 = 3 · 3$. ✓ After the end of the range the first term vanishes and the second holds the finished total.' },
      ],
      takeaway: 'Count how often each difference is used, separate the part that depends on $x$, and two ordinary prefix sums remain.',
    },
    {
      title: 'The k-th smallest by lifting', level: 'hard',
      problem: [{ t: 'p', text: 'The multiset {0, 2, 2, 3, 5, 7, 7, 7} has counts `[1, 0, 2, 1, 0, 1, 0, 3]` and slots `tree[1:] = [1, 1, 2, 4, 0, 1, 0, 8]`. Find the 6th smallest item.' }],
      steps: [
        { text: '`pos = 0`, $k = 6$, step 8: slot 8 holds 8, which is not less than 6. Do not take it.', state: A(['-', 1, 1, 2, 4, 0, 1, 0, 8], [8]) },
        { text: 'Step 4: slot 4 holds $4 < 6$. The four items with values 0 to 3 come before the 6th. `pos = 4`, $k = 2$.', state: A(['-', 1, 1, 2, 4, 0, 1, 0, 8], [4]) },
        { text: 'Step 2: slot $4 + 2 = 6$ covers the values 4 and 5 and holds $1 < 2$. `pos = 6`, $k = 1$.', state: A(['-', 1, 1, 2, 4, 0, 1, 0, 8], [6]) },
        { text: 'Step 1: slot 7 covers the value 6 and holds $0 < 1$. `pos = 7`, $k = 1$. Done: the answer is **7**. The first seven values (0 to 6) contain 5 items, so the 6th is a 7. ✓', state: A(['-', 1, 1, 2, 4, 0, 1, 0, 8], [7]) },
      ],
      takeaway: 'Taking a step means "all these items come before the one I want". Compare with strict `<`: if the block reaches $k$, the item is inside it.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Using index 0 as a slot', blocks: [
      { t: 'p', text: '`0 & -0` is 0, so `add` starting at slot 0 loops for ever, and a query stopping at 0 never reads it. Shift once inside `add`. If the values of a counting problem start at 0, shift them too.' },
    ] },
    { kind: 'mistake', title: 'Mixing up the two directions', blocks: [
      { t: 'p', text: 'Query: `i -= i & -i`. Update: `i += i & -i`. With both going down, `add` on `[0, 0, 0, 0]` at the third element would change the slots 3 and 2, and `prefix(4)` would still be 0. A way to remember it: a query is about the elements **before** $i$, an update concerns the totals **after** it.' },
    ] },
    { kind: 'mistake', title: 'Assigning with add', blocks: [
      { t: 'p', text: '`add(i, 10)` increases by 10. To set a value, add the difference to the old one, and remember the new value. Forgetting to store it makes the second assignment to the same index wrong.' },
    ] },
    { kind: 'mistake', title: 'Off by one between "less" and "less or equal"', blocks: [
      { t: 'p', text: 'With a 0-based value $v$, `prefix(v)` counts items $< v$ and `prefix(v + 1)` items $≤ v$. With 1-based ranks, `prefix(rank)` counts $≤$. Test with duplicates: `[2, 2, 2]` must have 0 inversions.' },
    ] },
    { kind: 'misconception', title: '"A Fenwick tree can do everything a segment tree can, only faster"', blocks: [
      { t: 'p', text: 'It handles prefixes, and ranges only through an inverse. Range minimum with arbitrary updates, maximum subarray or range assignment belong to segment trees. In the other direction, everything a Fenwick tree does, a segment tree can do as well, with more code.' },
    ] },
    { kind: 'misconception', title: '"tree[i] is the prefix sum up to i"', blocks: [
      { t: 'p', text: 'Only when $i$ is a power of two. In the example `tree[7]` is 6, the 7th element alone, while the prefix sum is 30.' },
    ] },
    { kind: 'edge-case', title: 'Limits and sizes', blocks: [
      { t: 'list', items: [
        'Values up to $10⁹$: compress to ranks first, or the list of slots will not fit in memory.',
        'Range updates change $D[r]$ with $r = n$ allowed: reserve one extra slot or skip that update.',
        'In languages with fixed-width integers, sums of $10⁵$ values up to $10⁹$ need 64 bits.',
        'Floats: adding and subtracting the same amount may leave a small error behind. Rebuild from time to time if that matters.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Reciting the loops without knowing why', blocks: [
      { t: 'p', text: 'The usual follow-up is "why does `i & -i` work?". Answer: "Slot $i$ stores a block of length $low(i)$ ending at $i$. Removing the lowest bit jumps to the end of the block before it, so a query tiles the prefix. Adding the lowest bit jumps to the next larger block that contains this one, so an update reaches every slot covering the element." Then give the bound: one step per bit.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'prefix-sum', note: 'The dynamic version of prefix sums: same meaning of `prefix(i)`, now with updates in $O(log n)$.' },
    { pattern: 'difference-array', note: 'A tree over differences gives range updates whose results can be read at any time.' },
    { pattern: 'bit-manipulation', note: 'The lowest set bit defines the blocks, the query path, the update path and the lifting search.' },
    { pattern: 'sorting', note: 'Sort by one condition and count with the tree over the other: inversions, pairs, triplets, and offline range queries sorted by right end.' },
    { pattern: 'greedy', note: 'Greedy choices that need "how many are still left before position $i$?" (practice problem 7).' },
  ],

  // K — problems
  problems: [
    {
      id: 'fenwick-trees/ledger', title: 'Daily totals with late corrections', level: 'beginner', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'A ledger has $n$ days, all starting at 0. Process the operations in order: `["add", d, x]` adds $x$ (possibly negative) to day $d$; `["total", l, r]` asks for the sum over the days $l … r$ **inclusive**. Return the answers to all `total` operations.' }],
      examples: [
        { input: 'n = 5, ops = [["add", 0, 10], ["add", 3, 5], ["total", 0, 3], ["add", 0, -4], ["total", 0, 2], ["total", 3, 3]]', output: '[15, 6, 5]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ len(ops) ≤ 10⁵$', '$0 ≤ l ≤ r < n$'],
      hints: [
        'Which running totals does a correction on day $d$ change?',
        'A Fenwick tree gives the total of the first $i$ days. Express the inclusive range with two such totals.',
        'Days $l … r$ inclusive: `prefix(r + 1) - prefix(l)`.',
      ],
      bruteForce: {
        idea: 'Keep the daily amounts and add up the range.',
        code: `def ledger(n, ops):
    a, out = [0] * n, []
    for kind, x, y in ops:
        if kind == 'add':
            a[x] += y
        else:
            out.append(sum(a[x:y + 1]))
    return out`,
        time: '$O(q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Fenwick tree over the days.',
        code: `def ledger(n, ops):
    tree = [0] * (n + 1)

    def prefix(i):
        total = 0
        while i > 0:
            total += tree[i]
            i -= i & -i
        return total

    out = []
    for kind, x, y in ops:
        if kind == 'add':
            i = x + 1
            while i <= n:
                tree[i] += y
                i += i & -i
        else:
            out.append(prefix(y + 1) - prefix(x))
    return out`,
        time: '$O(n + q log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'All slots start at 0, which is right for an empty ledger. An `add` changes exactly the slots whose block contains day $d$ (the update theorem), so every slot always holds the sum of its block. `prefix(i)` adds up disjoint blocks that tile the first $i$ days. The inclusive range is the first $r + 1$ days without the first $l$.' },
      ],
      tests: [
        { input: 'ledger(5, [["add", 0, 10], ["add", 3, 5], ["total", 0, 3], ["add", 0, -4], ["total", 0, 2], ["total", 3, 3]])', expected: '[15, 6, 5]' },
        { input: 'ledger(1, [["total", 0, 0], ["add", 0, 3], ["total", 0, 0]])', expected: '[0, 3]' },
        { input: 'ledger(6, [["add", 5, 1], ["add", 2, 2], ["total", 2, 5], ["total", 3, 4]])', expected: '[3, 0]' },
      ],
    },
    {
      id: 'fenwick-trees/rank-in-stream', title: 'Rank of each arrival', level: 'easy', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'Runners cross a checkpoint one after another; `times[i]` is the time of the $i$-th runner on a personal clock, so the times are in no particular order. For each runner, report their rank among the runners seen so far, themselves included: 1 plus the number of earlier runners with a **strictly smaller** time.' }],
      examples: [
        { input: 'times = [50, 40, 60, 40, 45]', output: '[1, 1, 3, 1, 3]', explanation: 'For the last runner, 40 and 40 are smaller: rank 3.' },
      ],
      constraints: ['$0 ≤ len(times) ≤ 10⁵$', '$−10⁹ ≤ times[i] ≤ 10⁹$', 'all times are known in advance (the answer for $i$ uses only the first $i + 1$)'],
      hints: [
        'Only the order of the values matters. Replace them by ranks among all values.',
        'Keep a count per rank. "Earlier and smaller" is a prefix sum of the counts at that moment.',
        'Ask first, then insert.',
      ],
      bruteForce: {
        idea: 'Compare each time with all earlier ones.',
        code: `def ranks(times):
    return [1 + sum(t < x for t in times[:i]) for i, x in enumerate(times)]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Compress, then a Fenwick tree of counts.',
        code: `def ranks(times):
    slot = {x: i for i, x in enumerate(sorted(set(times)), 1)}
    m = len(slot)
    tree = [0] * (m + 1)
    out = []
    for x in times:
        i, smaller = slot[x] - 1, 0          # slots strictly below x
        while i > 0:
            smaller += tree[i]
            i -= i & -i
        out.append(smaller + 1)
        i = slot[x]
        while i <= m:
            tree[i] += 1
            i += i & -i
    return out`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Compression keeps the order: $x < y$ exactly when `slot[x] < slot[y]`. Before runner $i$ is handled, the counts describe exactly the earlier runners. The slots below `slot[x]` are the values strictly smaller than $x$, so the prefix up to `slot[x] - 1` counts earlier, strictly smaller times. Equal times are excluded because they share the slot of $x$.' },
      ],
      tests: [
        { input: 'ranks([50, 40, 60, 40, 45])', expected: '[1, 1, 3, 1, 3]' },
        { input: 'ranks([])', expected: '[]' },
        { input: 'ranks([1, 2, 3])', expected: '[1, 2, 3]' },
        { input: 'ranks([-5, -5, -6, 1000000000])', expected: '[1, 1, 1, 4]' },
      ],
    },
    {
      id: 'fenwick-trees/move-to-front', title: 'Queries on a permutation (move to front)', level: 'medium', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'A list starts as $1, 2, …, m$. For each query value $q$: report the current 0-based position of $q$, then move $q$ to the front of the list. Return all reported positions.' }],
      examples: [
        { input: 'queries = [3, 1, 2, 1], m = 5', output: '[2, 1, 2, 1]', explanation: '[1,2,3,4,5] → [3,1,2,4,5] → [1,3,2,4,5] → [2,1,3,4,5].' },
      ],
      constraints: ['$1 ≤ m, len(queries) ≤ 10⁵$', '$1 ≤ q ≤ m$'],
      hints: [
        'Moving to the front of an array shifts everything. What if there were empty places in front?',
        'Reserve one empty place in front for every query. Moving means: clear the old place, occupy the next free place in front.',
        'The position of $q$ is the number of occupied places before it: a prefix sum over 0s and 1s.',
      ],
      bruteForce: {
        idea: 'Simulate with a Python list.',
        code: `def process_queries(queries, m):
    items = list(range(1, m + 1))
    out = []
    for q in queries:
        i = items.index(q)
        out.append(i)
        items.insert(0, items.pop(i))
    return out`,
        time: '$O(len(queries) · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Places $0 … Q + m − 1$; the first $Q$ are free; a Fenwick tree counts occupied places.',
        code: `def process_queries(queries, m):
    Q = len(queries)
    size = Q + m
    tree = [0] * (size + 1)

    def add(i, x):
        i += 1
        while i <= size:
            tree[i] += x
            i += i & -i

    place = [0] * (m + 1)
    for v in range(1, m + 1):
        place[v] = Q + v - 1
        add(place[v], 1)
    out = []
    for step, q in enumerate(queries):
        i, before = place[q], 0            # occupied places before q
        while i > 0:
            before += tree[i]
            i -= i & -i
        out.append(before)
        add(place[q], -1)
        place[q] = Q - 1 - step            # the next free place in front
        add(place[q], 1)
    return out`,
        time: '$O((Q + m) log(Q + m))$', space: '$O(Q + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: reading the occupied places from left to right gives the current list. It holds at the start, when the values $1 … m$ fill the last $m$ places in order. A query clears the place of $q$, which removes it from the list, and occupies the place $Q − 1 − step$. All places before it are still free, and all occupied ones come after it, so $q$ is now first. The relative order of the others does not change. The position in the list is the number of occupied places before `place[q]`, which is what the prefix sum counts.' },
      ],
      tests: [
        { input: 'process_queries([3, 1, 2, 1], 5)', expected: '[2, 1, 2, 1]' },
        { input: 'process_queries([4, 1, 2, 2], 4)', expected: '[3, 1, 2, 0]' },
        { input: 'process_queries([7, 5, 5, 8, 3], 8)', expected: '[6, 5, 0, 7, 5]' },
        { input: 'process_queries([1], 1)', expected: '[0]' },
      ],
    },
    {
      id: 'fenwick-trees/sorted-instructions', title: 'Cost of building a sorted list', level: 'medium', patterns: ['sorting'],
      statement: [{ t: 'p', text: 'You insert the numbers of `instructions` one by one into an initially empty **sorted** list. Inserting $x$ costs the smaller of these two: how many numbers in the list are strictly less than $x$, and how many are strictly greater. Return the total cost.' }],
      examples: [
        { input: 'instructions = [1, 5, 6, 2]', output: '1', explanation: 'Costs 0, 0, 0 and min(1, 2) = 1.' },
        { input: 'instructions = [1, 2, 3, 6, 5, 4]', output: '3' },
      ],
      constraints: ['$1 ≤ len(instructions) ≤ 10⁵$', '$1 ≤ instructions[i] ≤ 10⁵$'],
      hints: [
        'Both numbers are counts over a range of values in the current list.',
        'Less than $x$: a prefix. Greater than $x$: everything minus those $≤ x$.',
        'Two prefix sums per insertion, then one update.',
      ],
      bruteForce: {
        idea: 'Count by scanning the earlier numbers.',
        code: `def create_sorted_array(instructions):
    cost = 0
    for i, x in enumerate(instructions):
        less = sum(y < x for y in instructions[:i])
        greater = sum(y > x for y in instructions[:i])
        cost += min(less, greater)
    return cost`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Fenwick tree of counts indexed by value.',
        code: `def create_sorted_array(instructions):
    m = max(instructions)
    tree = [0] * (m + 1)

    def count_up_to(v):                    # inserted numbers <= v
        total = 0
        while v > 0:
            total += tree[v]
            v -= v & -v
        return total

    cost = 0
    for seen, x in enumerate(instructions):
        cost += min(count_up_to(x - 1), seen - count_up_to(x))
        while x <= m:
            tree[x] += 1
            x += x & -x
    return cost`,
        time: '$O(n log V)$ for values up to $V$', space: '$O(V)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Values start at 1, so they can serve as slots directly. Before $x$ is inserted, the tree holds one count per earlier number. `count_up_to(x - 1)` is the number strictly less. Of the `seen` earlier numbers, those not $≤ x$ are strictly greater. The cost of each step depends only on the multiset of earlier numbers, never on how they were inserted, so adding the minima is all there is to do.' },
      ],
      tests: [
        { input: 'create_sorted_array([1, 5, 6, 2])', expected: '1' },
        { input: 'create_sorted_array([1, 2, 3, 6, 5, 4])', expected: '3' },
        { input: 'create_sorted_array([1, 3, 3, 3, 2, 4, 2, 1, 2])', expected: '4' },
        { input: 'create_sorted_array([9])', expected: '0' },
      ],
    },
    {
      id: 'fenwick-trees/good-triplets', title: 'Good triplets in two permutations', level: 'hard', patterns: ['sorting'],
      statement: [{ t: 'p', text: '`nums1` and `nums2` are permutations of $0 … n − 1$. Count the sets of three different values $(x, y, z)$ that appear in the order $x, y, z$ (not necessarily adjacent) in **both** arrays.' }],
      examples: [
        { input: 'nums1 = [2, 0, 1, 3], nums2 = [0, 1, 2, 3]', output: '1', explanation: 'Only (0, 1, 3).' },
        { input: 'nums1 = [4, 0, 1, 3, 2], nums2 = [4, 1, 0, 2, 3]', output: '4' },
      ],
      constraints: ['$3 ≤ n ≤ 10⁵$'],
      hints: [
        'Fix the middle value $y$. How many choices are there for $x$, and how many for $z$? They are independent.',
        'Rename the values by their positions in `nums2`. Then you want increasing triplets in `nums1`.',
        'Smaller values before $y$: a tree of counts. Larger values after $y$ follow by subtraction, without a second tree.',
      ],
      bruteForce: {
        idea: 'Try all triples of positions in the first array.',
        code: `def good_triplets(nums1, nums2):
    pos = {x: i for i, x in enumerate(nums2)}
    p = [pos[x] for x in nums1]
    n, count = len(p), 0
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if p[i] < p[j] < p[k]:
                    count += 1
    return count`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For each middle element, (common predecessors) × (common successors), with one Fenwick tree.',
        code: `def good_triplets(nums1, nums2):
    n = len(nums1)
    pos = [0] * n
    for i, x in enumerate(nums2):
        pos[x] = i
    tree = [0] * (n + 1)
    count = 0
    for i, y in enumerate(nums1):
        p = pos[y]
        before, j = 0, p                   # earlier in nums1 and before p in nums2
        while j > 0:
            before += tree[j]
            j -= j & -j
        after = (n - 1 - p) - (i - before) # behind p in nums2, minus those already seen
        count += before * after
        j = p + 1
        while j <= n:
            tree[j] += 1
            j += j & -j
    return count`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every good triplet has exactly one middle value $y$. For a fixed $y$, any $x$ before $y$ in both arrays can be paired with any $z$ after $y$ in both arrays, and $x ≠ z$ is automatic. So the count is the sum of the products.' },
        { t: 'p', text: '`before`: when $y$ at index $i$ is handled, the tree marks the `nums2` positions of the $i$ values that precede it in `nums1`; those at positions below $p$ are before $y$ in both. `after`: $n − 1 − p$ values stand behind $y$ in `nums2`. Of these, the ones that come before $y$ in `nums1` are the $i$ earlier values minus the `before` ones that stand in front of $p$. The remaining ones are after $y$ in both.' },
      ],
      tests: [
        { input: 'good_triplets([2, 0, 1, 3], [0, 1, 2, 3])', expected: '1' },
        { input: 'good_triplets([4, 0, 1, 3, 2], [4, 1, 0, 2, 3])', expected: '4' },
        { input: 'good_triplets([0, 1, 2], [2, 1, 0])', expected: '0' },
        { input: 'good_triplets([3, 1, 0, 2, 4], [3, 1, 0, 2, 4])', expected: '10' },
      ],
    },
    {
      id: 'fenwick-trees/matrix-sums', title: 'Rectangle sums in a changing matrix', level: 'hard', patterns: ['prefix-sum', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'Given a matrix and operations in order: `["set", r, c, x]` assigns one cell, and `["sum", r1, c1, r2, c2]` asks for the sum of the rectangle with these corners, **both inclusive**. Return the answers of the `sum` operations.' }],
      examples: [
        { input: 'matrix = [[3, 0, 1], [5, 6, 3], [1, 2, 0]], ops = [["sum", 0, 0, 1, 1], ["set", 1, 1, 0], ["sum", 0, 0, 1, 1], ["sum", 1, 1, 2, 2]]', output: '[14, 8, 5]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 1000$', '$1 ≤ len(ops) ≤ 10⁴$'],
      hints: [
        'With a 2D prefix table a single change affects up to $R · C$ entries.',
        'A Fenwick tree in both directions: nested update loops, nested query loops.',
        'Assigning is adding the difference: keep the current matrix.',
      ],
      bruteForce: {
        idea: 'Keep the matrix and add up the rectangle.',
        code: `def matrix_ops(matrix, ops):
    g = [row[:] for row in matrix]
    out = []
    for op in ops:
        if op[0] == 'set':
            _, r, c, x = op
            g[r][c] = x
        else:
            _, r1, c1, r2, c2 = op
            out.append(sum(sum(g[r][c1:c2 + 1]) for r in range(r1, r2 + 1)))
    return out`,
        time: '$O(q · RC)$', space: '$O(RC)$',
      },
      optimized: {
        idea: '2D Fenwick tree, built in linear time from 2D prefix sums.',
        code: `def matrix_ops(matrix, ops):
    g = [row[:] for row in matrix]
    R, C = len(g), len(g[0])
    P = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            P[r + 1][c + 1] = g[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]
    tree = [[0] * (C + 1) for _ in range(R + 1)]
    for i in range(1, R + 1):
        for j in range(1, C + 1):          # the block that slot (i, j) covers
            a, b = i - (i & -i), j - (j & -j)
            tree[i][j] = P[i][j] - P[a][j] - P[i][b] + P[a][b]

    def prefix(i, c):
        total = 0
        while i > 0:
            row, j = tree[i], c
            while j > 0:
                total += row[j]
                j -= j & -j
            i -= i & -i
        return total

    out = []
    for op in ops:
        if op[0] == 'set':
            _, r, c, x = op
            change, g[r][c] = x - g[r][c], x
            i = r + 1
            while i <= R:
                row, j = tree[i], c + 1
                while j <= C:
                    row[j] += change
                    j += j & -j
                i += i & -i
        else:
            _, r1, c1, r2, c2 = op
            out.append(prefix(r2 + 1, c2 + 1) - prefix(r1, c2 + 1)
                       - prefix(r2 + 1, c1) + prefix(r1, c1))
    return out`,
        time: '$O(RC + q log R log C)$', space: '$O(RC)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Slot $(i, j)$ stores the sum of rows $i − low(i) … i − 1$ and columns $j − low(j) … j − 1$. The build reads that rectangle from the prefix table. For a prefix query, the row blocks tile the rows and the column blocks tile the columns, so their products tile the rectangle: each cell is counted once. A change at $(r, c)$ concerns the slots whose row block contains $r$ and whose column block contains $c$: all pairs from the two update paths. In the tuple assignment for `change`, the right side is evaluated first, so the old value is still used.' },
      ],
      tests: [
        { input: 'matrix_ops([[3, 0, 1], [5, 6, 3], [1, 2, 0]], [["sum", 0, 0, 1, 1], ["set", 1, 1, 0], ["sum", 0, 0, 1, 1], ["sum", 1, 1, 2, 2]])', expected: '[14, 8, 5]' },
        { input: 'matrix_ops([[1]], [["set", 0, 0, 4], ["set", 0, 0, -2], ["sum", 0, 0, 0, 0]])', expected: '[-2]' },
        { input: 'matrix_ops([[1, 2, 3, 4]], [["sum", 0, 1, 0, 3], ["set", 0, 3, 0], ["sum", 0, 0, 0, 3]])', expected: '[9, 6]' },
      ],
    },
    {
      id: 'fenwick-trees/k-adjacent-swaps', title: 'Smallest number with at most k adjacent swaps', level: 'interview', patterns: ['greedy'],
      statement: [{ t: 'p', text: 'You are given a string of digits `num` and may swap two **adjacent** digits at most $k$ times. Return the smallest number obtainable, as a string of the same length (leading zeros are allowed).' }],
      examples: [
        { input: 'num = "4321", k = 4', output: '"1342"', explanation: 'Moving 1 to the front costs 3 swaps; the last one turns 432 into 342.' },
        { input: 'num = "100", k = 1', output: '"010"' },
        { input: 'num = "36789", k = 1000', output: '"36789"' },
      ],
      constraints: ['$1 ≤ len(num) ≤ 3 · 10⁴$', '$1 ≤ k ≤ 10⁹$'],
      hints: [
        'The first digit matters most. Which digits can reach the front with $k$ swaps, and what does each cost?',
        'Take the smallest digit within reach, at its leftmost occurrence, and continue with the rest of the string.',
        'The cost is the number of digits still standing before it: its index minus the already removed digits before it. Count those with a Fenwick tree, and keep the positions of each digit in a queue.',
      ],
      bruteForce: {
        idea: 'The greedy choice, carried out on an actual list.',
        code: `def min_integer(num, k):
    digits, out = list(num), []
    while digits:
        reach = digits[:k + 1]
        i = reach.index(min(reach))        # leftmost smallest digit within reach
        out.append(digits.pop(i))
        k -= i
    return ''.join(out)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One queue of positions per digit; a Fenwick tree counts the removed positions before a candidate.',
        code: `from collections import deque

def min_integer(num, k):
    n = len(num)
    where = [deque() for _ in range(10)]
    for i, ch in enumerate(num):
        where[int(ch)].append(i)
    tree = [0] * (n + 1)                   # 1 for every removed position

    out = []
    for _ in range(n):
        for d in range(10):
            if not where[d]:
                continue
            p = where[d][0]                # leftmost remaining d
            i, removed = p, 0
            while i > 0:
                removed += tree[i]
                i -= i & -i
            if p - removed <= k:           # digits still standing before p
                k -= p - removed
                where[d].popleft()
                i = p + 1
                while i <= n:
                    tree[i] += 1
                    i += i & -i
                out.append(str(d))
                break
    return ''.join(out)`,
        time: '$O(10 · n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The first digit.** All results have the same length, so the smallest number is the lexicographically smallest string: first make the first digit as small as possible. Bringing the digit at index $i$ to the front needs at least $i$ swaps, because each of the $i$ digits before it must be passed, and $i$ swaps are enough. So exactly the digits with index $≤ k$ can become first; take the smallest.' },
        { t: 'p', text: '**Which occurrence?** Let the smallest digit $d$ occur at $i < j ≤ k$. Suppose a plan brings the one at $j$ to the front, for $j$ swaps. Bringing the one at $i$ to the front costs $i$, and moving the $d$ at $j$ left into the old place of $i$ costs $j − i − 1$ more. The string is now the same as in the plan, for $j − 1$ swaps. So the leftmost occurrence is never worse. After the first digit is placed, the rest is the same problem with fewer digits and fewer swaps.' },
        { t: 'p', text: '**The count.** The remaining digits keep their relative order, so the current index of position $p$ is $p$ minus the number of removed positions before $p$. For each digit only the leftmost remaining position is a candidate. The test never fails for all ten digits: the first remaining digit costs 0.' },
        { t: 'p', text: 'The slower version already uses the greedy idea; it was also checked against a full search over all strings reachable with $k$ swaps, on short inputs.' },
      ],
      tests: [
        { input: 'min_integer("4321", 4)', expected: "'1342'" },
        { input: 'min_integer("100", 1)', expected: "'010'" },
        { input: 'min_integer("36789", 1000)', expected: "'36789'" },
        { input: 'min_integer("9438957234785635408", 23)', expected: "'0345989723478563548'" },
        { input: 'min_integer("22", 22)', expected: "'22'" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-paths', prompt: [{ t: 'p', text: 'Which slots are visited? What does this print?' }], code: `n = 16
i, down = 11, []
while i > 0:
    down.append(i)
    i -= i & -i
i, up = 11, []
while i <= n:
    up.append(i)
    i += i & -i
print(down, up)`, answer: '[11, 10, 8] [11, 12, 16]',
        why: '$11 = 1011₂$. Down: clear the lowest bit: $1010₂ = 10$, then $1000₂ = 8$, then 0. Up: $11 + 1 = 12 = 1100₂$, then $12 + 4 = 16$, then 32 is too large.' },
      { type: 'short', id: 'kc-cover', prompt: [{ t: 'p', text: 'How many elements does slot 24 of a Fenwick tree cover?' }], accept: ['8'], why: '$24 = 11000₂$, and its lowest set bit is 8. The slot covers the 17th to the 24th element, `a[16:24]`.' },
      { type: 'mcq', id: 'kc-inverse', prompt: [{ t: 'p', text: 'For which operation can a Fenwick tree **not** answer arbitrary range queries `a[l:r]` through two prefix queries?' }], options: [
        { text: 'minimum', correct: true, why: 'Minimum has no inverse: `[1, 5]` and `[1, 3]` have the same prefix minima but different minima of `a[1:2]`.' },
        { text: 'sum', correct: false, why: 'Subtraction undoes addition: `prefix(r) - prefix(l)`.' },
        { text: 'XOR', correct: false, why: 'XOR is its own inverse: `prefix(r) ^ prefix(l)`.' },
        { text: 'number of elements equal to 0', correct: false, why: 'That is a sum of zeros and ones, one per element.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-update', prompt: [{ t: 'p', text: 'Why does the update loop visit $p$, $p + low(p)$, …?' }], options: [
        { text: 'Those are exactly the slots whose block contains position $p$.', correct: true, why: 'A slot $j > p$ covers $p$ if and only if it covers $p + low(p)$, so the next slot in the path is the next one to change.' },
        { text: 'Those are the blocks that tile the first $p$ elements.', correct: false, why: 'That is the query path, which subtracts the lowest bit.' },
        { text: 'All slots after $p$ must change, and this skips the unimportant ones.', correct: false, why: 'Slots after $p$ that do not cover it must **not** change; for $p = 3$ slot 6 stays as it is.' },
        { text: 'Adding the lowest bit moves to the sibling in a binary heap.', correct: false, why: 'The layout is not a heap; blocks are defined by the lowest set bit.' },
      ] },
      { type: 'mcq', id: 'mcq-set', prompt: [{ t: 'p', text: 'The current value of `a[4]` is 7 and you want `a[4] = 3`. What do you call?' }], options: [
        { text: '`add(4, -4)`, and record that `a[4]` is now 3', correct: true, why: 'The tree understands changes: $3 − 7 = −4$. The array copy is needed for the next assignment.' },
        { text: '`add(4, 3)`', correct: false, why: 'That makes the value 10.' },
        { text: '`tree[4] = 3`', correct: false, why: 'Slot 4 covers four elements, and other slots cover `a[4]` as well.' },
        { text: '`add(4, 3 - prefix(4))`', correct: false, why: '`prefix(4)` is the sum of the first four elements, not `a[4]`.' },
      ] },
      { type: 'complexity', id: 'cx-kth', prompt: [{ t: 'p', text: 'Finding the $k$-th smallest item in a tree of counts over $m$ values by binary lifting costs:' }], options: [
        { text: '$O(log m)$', correct: true, why: 'One slot is read per power of two, because slot $pos + 2ʲ$ covers exactly the block being tried.' },
        { text: '$O(log² m)$', correct: false, why: 'That is a binary search that calls `prefix` for every probe.' },
        { text: '$O(k)$', correct: false, why: 'Whole blocks of items are skipped at once.' },
        { text: '$O(m)$', correct: false, why: 'That is a scan over the counts.' },
      ] },
      { type: 'mcq', id: 'mcq-range', prompt: [{ t: 'p', text: 'You need "add $v$ to all of `a[l:r]`" and "what is `a[i]` now?", interleaved. What is the simplest efficient structure?' }], options: [
        { text: 'One Fenwick tree over the difference array', correct: true, why: 'Two point updates per range update, and `a[i] = prefix(i + 1)`.' },
        { text: 'One Fenwick tree over `a` with $r − l$ calls of `add`', correct: false, why: 'Correct values, but $O(n log n)$ per range update.' },
        { text: 'A difference array without a tree', correct: false, why: 'Reading one value needs a prefix pass, $O(n)$.' },
        { text: 'A sparse table', correct: false, why: 'Sparse tables do not support updates.' },
      ] },
      { type: 'mcq', id: 'mcq-max', prompt: [{ t: 'p', text: 'When does a Fenwick tree with `tree[i] = max(tree[i], x)` give correct **prefix** maxima?' }], options: [
        { text: 'When elements only ever increase', correct: true, why: 'Then the old value never needs to be taken out of a block.' },
        { text: 'Always', correct: false, why: 'Lowering the largest element would require the second largest, which is not stored.' },
        { text: 'Never: a Fenwick tree needs an inverse for every query', correct: false, why: 'Prefix queries only combine blocks; the inverse is needed to cut off the front of a range.' },
        { text: 'When $n$ is a power of two', correct: false, why: 'The size does not matter.' },
      ] },
    ],
    conceptual: [
      { id: 'con-paths', question: 'Explain what slot i stores and derive from it both the query loop and the update loop, with their costs.',
        modelAnswer: [{ t: 'p', text: 'Slot $i$ stores the sum of the $low(i)$ elements ending at the $i$-th, where $low(i) = i & −i$. **Query:** the first $i$ elements are that block plus the first $i − low(i)$ elements, so add the slot and clear the lowest bit until 0: one step per set bit. **Update** at position $p$: the slots covering $p$ are $p$ and those covering $p + low(p)$, so change the slot and add the lowest bit until the index exceeds $n$; the lowest bit at least doubles each time. Both take at most $⌊log₂ n⌋ + 1$ steps.' }],
        rubric: ['Block length is the lowest set bit.', 'Query tiles the prefix.', 'Update visits exactly the covering slots.', 'Logarithmic bound with a reason.'] },
      { id: 'con-min', question: 'Why can a Fenwick tree not answer general range-minimum queries under updates, while a segment tree can?',
        modelAnswer: [{ t: 'p', text: 'Its blocks combine directly only to prefixes. A general range is a prefix with a shorter prefix removed, which needs an inverse, and minimum has none: `[1, 5]` and `[1, 3]` have equal prefix minima but different minima of the second element. Raising a value is also a problem, because a slot does not know its second smallest element. A segment tree has blocks starting at every needed place (it also stores the right children), so any range is a disjoint union of stored blocks, and an updated node is recomputed from its two children.' }],
        rubric: ['Range = prefix minus prefix needs an inverse.', 'Concrete counterexample.', 'Segment tree unions disjoint blocks and recomputes from children.'] },
      { id: 'con-range', question: 'Derive the formula for range update with range sum using two Fenwick trees.',
        modelAnswer: [{ t: 'p', text: 'Let $D$ be the difference array, $a[i] = D[0] + … + D[i]$. The prefix sum $P[x] = a[0] + … + a[x − 1]$ contains $D[d]$ once for each $i$ from $d$ to $x − 1$, that is $x − d$ times. So $P[x] = Σ D[d] (x − d) = x · Σ D[d] − Σ d · D[d]$ over $d < x$. Both sums are prefix sums of fixed sequences, so one tree stores $D[d]$ and the other $d · D[d]$. Adding $v$ to `a[l:r]` changes $D[l]$ by $v$ and $D[r]$ by $−v$: two point updates in each tree.' }],
        rubric: ['Difference array.', 'Counts how often D[d] occurs.', 'Separates the factor x.', 'Two point updates per range update.'] },
    ],
    codingExercises: [
      { id: 'ex-build', prompt: [{ t: 'p', text: 'Write `build(a)`, returning the Fenwick list `tree` of length $n + 1$ in $O(n)$, and `recover(tree)`, returning the original list in $O(n)$ by undoing the build.' }],
        starterCode: `def build(a):
    # your code here
    pass

def recover(tree):
    # your code here
    pass`,
        solution: `def build(a):
    tree = [0] + list(a)
    for i in range(1, len(tree)):
        j = i + (i & -i)
        if j < len(tree):
            tree[j] += tree[i]
    return tree

def recover(tree):
    a = list(tree)
    for i in range(len(a) - 1, 0, -1):     # the same steps, backwards
        j = i + (i & -i)
        if j < len(a):
            a[j] -= a[i]
    return a[1:]`,
        tests: [
          { input: 'build([2, 5, 1, 4, 9, 3, 6, 8])', expected: '[0, 2, 7, 1, 12, 9, 12, 6, 38]' },
          { input: 'recover([0, 2, 7, 1, 12, 9, 12, 6, 38])', expected: '[2, 5, 1, 4, 9, 3, 6, 8]' },
          { input: 'recover(build([]))', expected: '[]' },
          { input: 'recover(build([3, -1, 4, 1, -5]))', expected: '[3, -1, 4, 1, -5]' },
        ] },
      { id: 'ex-lights', prompt: [{ t: 'p', text: 'A row of $n$ lamps is off. Process `["flip", l, r]`, which toggles all lamps in `range(l, r)`, and `["on", i]`, which asks whether lamp $i$ is on. Return the list of booleans. Use one Fenwick tree with XOR instead of addition.' }],
        starterCode: `def lamps(n, ops):
    # your code here
    pass`,
        solution: `def lamps(n, ops):
    tree = [0] * (n + 1)

    def toggle(d):                         # difference D[d] ^= 1
        i = d + 1
        while i <= n:                      # d = n falls outside and is ignored
            tree[i] ^= 1
            i += i & -i

    out = []
    for op in ops:
        if op[0] == 'flip':
            toggle(op[1])
            toggle(op[2])
        else:
            i, state = op[1] + 1, 0
            while i > 0:
                state ^= tree[i]
                i -= i & -i
            out.append(state == 1)
    return out`,
        tests: [
          { input: 'lamps(5, [["flip", 1, 4], ["on", 0], ["on", 1], ["flip", 0, 2], ["on", 0], ["on", 1], ["on", 3]])', expected: '[False, True, True, False, True]' },
          { input: 'lamps(1, [["on", 0], ["flip", 0, 1], ["on", 0]])', expected: '[False, True]' },
          { input: 'lamps(3, [["flip", 2, 2], ["on", 2]])', expected: '[False]' },
        ] },
      { id: 'ex-lis', prompt: [{ t: 'p', text: 'Write `lis_weight(a, w)`: the largest total weight of a strictly increasing subsequence of `a`, where element $i$ has weight $w[i] > 0$. Use a Fenwick tree of **prefix maxima** over the ranks of the values (values in it only ever increase).' }],
        starterCode: `def lis_weight(a, w):
    # your code here
    pass`,
        solution: `def lis_weight(a, w):
    slot = {x: i for i, x in enumerate(sorted(set(a)), 1)}
    m = len(slot)
    tree = [0] * (m + 1)                   # best weight ending in some value of the block
    answer = 0
    for x, weight in zip(a, w):
        i, best = slot[x] - 1, 0           # strictly smaller values
        while i > 0:
            best = max(best, tree[i])
            i -= i & -i
        best += weight
        answer = max(answer, best)
        i = slot[x]
        while i <= m:
            tree[i] = max(tree[i], best)
            i += i & -i
    return answer`,
        tests: [
          { input: 'lis_weight([1, 2, 3, 2, 5], [1, 1, 1, 10, 1])', expected: '12' },
          { input: 'lis_weight([5, 4, 3], [2, 7, 4])', expected: '7' },
          { input: 'lis_weight([], [])', expected: '0' },
          { input: 'lis_weight([3, 3, 3], [1, 2, 3])', expected: '3' },
        ] },
    ],
    masteryChallenge: {
      id: 'fenwick-trees/distinct-in-range', title: 'Distinct values in a range (offline)', level: 'interview', patterns: ['sorting', 'hash-counting'],
      statement: [
        { t: 'p', text: 'Given a list `a` and queries `[l, r]` (inclusive, 0-based), return for each query the number of **different** values in $a[l], …, a[r]$. All queries are known in advance. Aim for $O((n + Q) log n)$ and prove your counting rule.' },
      ],
      examples: [
        { input: 'a = [1, 1, 2, 1, 3], queries = [[0, 4], [1, 3], [2, 4]]', output: '[3, 2, 3]' },
        { input: 'a = [7], queries = [[0, 0]]', output: '[1]' },
      ],
      constraints: ['$1 ≤ n, Q ≤ 10⁵$', '$0 ≤ l ≤ r < n$', '$−10⁹ ≤ a[i] ≤ 10⁹$'],
      hints: [
        'Distinct counts of two halves cannot be merged, because a value may occur in both. Count each value at one chosen position instead.',
        'For a fixed right end $r$, mark for each value only its **last** occurrence at or before $r$. When does that mark lie in $[l, r]$?',
        'Sort the queries by right end. Moving $r$ one step to the right moves at most one mark. The answer is a range sum of marks.',
      ],
      bruteForce: {
        idea: 'Build a set for each query.',
        code: `def count_distinct(a, queries):
    return [len(set(a[l:r + 1])) for l, r in queries]`,
        time: '$O(Q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sweep the right end; keep a mark at the last occurrence of each value; count marks with a Fenwick tree.',
        code: `def count_distinct(a, queries):
    n = len(a)
    tree = [0] * (n + 1)

    def add(i, x):
        i += 1
        while i <= n:
            tree[i] += x
            i += i & -i

    def prefix(i):
        total = 0
        while i > 0:
            total += tree[i]
            i -= i & -i
        return total

    order = sorted(range(len(queries)), key=lambda q: queries[q][1])
    answer = [0] * len(queries)
    last = {}                              # value -> position of its mark
    r = -1
    for q in order:
        l, right = queries[q]
        while r < right:                   # extend the prefix a[0..r]
            r += 1
            if a[r] in last:
                add(last[a[r]], -1)
            add(r, 1)
            last[a[r]] = r
        answer[q] = len(last) - prefix(l)  # all marks minus those before l
    return answer`,
        time: '$O((n + Q) log n + Q log Q)$', space: '$O(n + Q)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Counting rule.** Fix $r$ and mark, for each value occurring in `a[0..r]`, its last position $p ≤ r$. Claim: the value occurs in `a[l..r]` if and only if $p ≥ l$. If it occurs at some position $i$ with $l ≤ i ≤ r$, then $p ≥ i ≥ l$, because $p$ is the last such position. Conversely, if $p ≥ l$, then $p$ itself is an occurrence inside the range. So the number of distinct values equals the number of marks in $[l, r]$, one per value.' },
        { t: 'p', text: '**The sweep.** When $r$ grows by one, only the value $a[r]$ gets a new last position: remove its old mark, if any, and set a new one. After the `while` loop the marks are exactly right for the current $r$, because queries are handled in order of their right ends and $r$ never moves back. All marks are at positions $≤ r$ and there are `len(last)` of them, so those in $[l, r]$ are all marks minus the ones before $l$.' },
        { t: 'p', text: '**Cost.** At most two updates per position and one prefix sum per query. **Why offline?** The marks for a small $r$ are destroyed when $r$ grows. An online version keeps every version of the tree, for example with a persistent segment tree.' },
      ],
      tests: [
        { input: 'count_distinct([1, 1, 2, 1, 3], [[0, 4], [1, 3], [2, 4]])', expected: '[3, 2, 3]' },
        { input: 'count_distinct([7], [[0, 0]])', expected: '[1]' },
        { input: 'count_distinct([5, 5, 5, 5], [[0, 3], [1, 2], [3, 3]])', expected: '[1, 1, 1]' },
        { input: 'count_distinct([1, 2, 3, 1, 2], [[2, 4], [0, 1], [0, 4], [3, 4]])', expected: '[3, 2, 3, 2]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Fenwick tree:** a list with slots $1 … n$; slot $i$ stores the sum of the $low(i) = i & −i$ elements ending at the $i$-th, that is `a[i - low(i) : i]`.',
      '**Query** (`i -= i & -i`): the blocks tile the first $i$ elements, one per set bit. **Update** (`i += i & -i`): exactly the slots that cover the element. Both at most $⌊log₂ n⌋ + 1$ steps.',
      '**Build** in $O(n)$: pass each slot once to $i + low(i)$. It is a segment tree without its right children.',
      '**Range sum** `prefix(r) - prefix(l)` needs an inverse: sum, XOR, counts. Not min, max or gcd. Prefix maxima work if values only increase.',
      '**Range updates:** tree over the difference array gives point reads; a second tree with $D[d] · d$ gives range sums: $P[x] = x · Σ D − Σ D · d$.',
      '**Tree of counts** over ranks: inversions, "how many smaller so far", the $k$-th smallest by binary lifting in $O(log n)$.',
      '**Offline trick:** sort by one condition, count with the tree over the other; distinct values in a range = marks at last occurrences.',
      '**Against a segment tree:** less code, less memory and faster, but fewer operations.',
    ],
    complexity: [
      { operation: '`prefix`, `add`, $k$-th', worst: '$O(log n)$', space: '$O(1)$', why: 'One step per bit.' },
      { operation: 'build', worst: '$Θ(n)$', space: '$n + 1$', why: 'Each slot is passed on once.' },
      { operation: '2D update, query', worst: '$O(log R · log C)$', space: '$Θ(RC)$', why: 'Nested paths.' },
    ],
    templates: [
      { id: 'tpl-fenwick', title: 'Fenwick tree', code: `class BIT:
    def __init__(self, n):
        self.n, self.t = n, [0] * (n + 1)

    def add(self, i, x):                 # a[i] += x, 0-based
        i += 1
        while i <= self.n:
            self.t[i] += x
            i += i & -i

    def prefix(self, i):                 # sum(a[:i])
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s` },
      { id: 'tpl-kth', title: 'k-th item by binary lifting (non-negative counts)', code: `def kth(t, n, k):                        # 0-based value of the k-th item, k >= 1
    pos, step = 0, 1 << n.bit_length() - 1
    while step:
        if pos + step <= n and t[pos + step] < k:
            pos += step
            k -= t[pos]
        step //= 2
    return pos` },
      { id: 'tpl-compress', title: 'Ranks for a tree of counts', code: `def slots(a):                            # 1-based ranks, equal values share a slot
    return {x: i for i, x in enumerate(sorted(set(a)), 1)}` },
    ],
  },

  flashcards: [
    { id: 'fc-cover', front: 'What does slot $i$ of a Fenwick tree store?', back: 'The sum of the $low(i) = i & −i$ elements ending at the $i$-th: `a[i - low(i) : i]`.' },
    { id: 'fc-query', front: 'Query loop, and why it is right?', back: '`s += t[i]; i -= i & -i` while $i > 0$. The blocks tile the first $i$ elements, one per set bit.' },
    { id: 'fc-update', front: 'Update loop, and why it is right?', back: '`t[i] += x; i += i & -i` while $i ≤ n$. A slot $j > p$ covers $p$ exactly when it covers $p + low(p)$.' },
    { id: 'fc-one', front: 'Why are slots 1-based?', back: '$low(0) = 0$: an update starting at slot 0 would never move.' },
    { id: 'fc-build', front: 'Build a Fenwick tree in $O(n)$?', back: 'Copy the array to slots $1 … n$; for increasing $i$ add `t[i]` to `t[i + low(i)]`.' },
    { id: 'fc-min', front: 'Why no general range minimum?', back: 'A range is a prefix minus a prefix, and min has no inverse: `[1, 5]` and `[1, 3]` have the same prefix minima.' },
    { id: 'fc-rupq', front: 'Range update, point query?', back: 'Tree over differences: `add(l, v)`, `add(r, -v)`; the value is `prefix(i + 1)`.' },
    { id: 'fc-rurq', front: 'Range update, range sum?', back: '$P[x] = x · Σ D[d] − Σ d · D[d]$ over $d < x$: two trees.' },
    { id: 'fc-kth', front: 'Why does lifting find the $k$-th item with one read per bit?', back: '`pos` is a multiple of $2ʲ⁺¹$, so slot $pos + 2ʲ$ covers exactly the next $2ʲ$ values.' },
    { id: 'fc-distinct', front: 'Distinct values in `a[l..r]`, offline?', back: 'Sweep $r$; keep a 1 at the last occurrence of each value; the answer is the number of marks at positions $≥ l$.' },
  ],
};
