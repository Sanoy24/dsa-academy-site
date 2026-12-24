// Chapter 84 · Segment Trees [Advanced]. Data only (schema v1).
// Builds on prefix-sums (P[r] − P[l], needs an inverse, static only), trees (height, array layout)
// and divide-and-conquer (combine two halves; the four-value maximum subarray).
// Contents: why prefix sums fail under updates; the interval tree and its array layout (size < 4n);
// build / query / update; at most four visited nodes per level (proof); associativity, identity and
// merge order with counterexamples; iterative bottom-up version with proof; lazy propagation with its
// invariant; descending to the first position; compression, dynamic and persistent variants.
// Convention: every interval is half-open, [l, r), exactly like a Python slice a[l:r].
// Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });

// Segment tree figure over the leaves in `a`. Ids are heap positions (1 = root).
// `label(value, lo, hi, v)` gives the text of a node (at most 4 characters).
const SEG = (a, merge, highlight = [], label = (x) => String(x)) => {
  const nodes = [];
  const go = (v, lo, hi) => {
    let value, children;
    if (hi - lo === 1) value = a[lo];
    else {
      const mid = (lo + hi) >> 1;
      value = merge(go(2 * v, lo, mid), go(2 * v + 1, mid, hi));
      children = [String(2 * v), String(2 * v + 1)];
    }
    nodes.push({ id: String(v), label: label(value, lo, hi, v), ...(children ? { children } : {}) });
    return value;
  };
  go(1, 0, a.length);
  return { kind: 'tree', nodes, root: '1', highlight: highlight.map(String) };
};
const add = (x, y) => x + y;
const EX = [2, 5, 1, 4, 9, 3, 6, 8];
const RANGES = SEG(EX, add, [], (x, lo, hi) => `${lo}:${hi}`);
const SUMS = SEG(EX, add);
const QUERY = SEG(EX, add, [9, 5, 6, 14]);
const UPDATED = SEG([2, 5, 10, 4, 9, 3, 6, 8], add, [1, 2, 5, 10]);
const FIVE = SEG([1, 1, 1, 1, 1], add, [15], (x, lo, hi, v) => String(v));
const MAXT = SEG([3, 1, 4, 1, 5, 9, 2, 6], Math.max, [3, 6, 13]);

export default {
  schemaVersion: 1,
  id: 'segment-trees',

  // A — objectives
  objectives: [
    'Explain why prefix sums cannot handle interleaved **updates and range queries**, and what a tree of intervals does instead.',
    'Implement **build, point update and range query** recursively, and prove that the array needs fewer than $4n$ slots.',
    'Prove that a query visits at most **four nodes per level**, so it costs $O(log n)$.',
    'State what the merge operation must satisfy (**associative, with an identity**), and show with counterexamples what breaks otherwise.',
    'Write the short **iterative bottom-up** version and prove it correct for every $n$, including merges where order matters.',
    'Add **lazy propagation** for range updates, state its invariant, and show what goes wrong when a push-down is forgotten.',
    '**Descend** the tree to find the first position satisfying a condition in $O(log n)$, and use coordinate compression when positions are huge.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'prefix-sums': 'You need $P[r] − P[l]$ as the sum of `a[l:r]` and its two limits: it needs an operation that can be undone, and it needs an array that does not change. This chapter removes both limits, at the price of $O(log n)$ per query.',
    'trees': 'You need height, leaves and internal nodes, the recursion template that combines two subtree answers, and the array layout of a binary tree. Here the root sits at index 1, so the children of $v$ are $2v$ and $2v + 1$.',
    'divide-and-conquer': 'You need the idea of splitting a range in halves and **combining** two answers, and the four-value maximum subarray. A segment tree is that recursion with every intermediate answer kept in memory.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A company has offices in towns along one road. Head office constantly asks "what is the total staff from town 12 to town 480?", and every few minutes some town hires or fires. Adding up 469 numbers for every question is slow. Keeping running totals from town 1 makes questions instant, but one hire in town 1 changes **every** running total after it.' },
    { t: 'p', text: 'Real organisations solve this with a hierarchy. Each manager covers a stretch of road and knows its total; above two managers sits another who covers both stretches. A hire is reported up one chain of command: a handful of people. And a question about towns 12 to 480 is answered by a few managers whose stretches fit together exactly. That hierarchy is a **segment tree**.' },
    { t: 'p', text: 'Measured on $n = 10⁵$ numbers with 1,000 updates and 1,000 range sums interleaved: adding slices took 0.48 s, rebuilding prefix sums after every update 3.39 s, and a segment tree 0.048 s.' },
    { t: 'predict', prompt: 'An array of 8 numbers has prefix sums $P[0] … P[8]$, where $P[i]$ is the sum of the first $i$ numbers. You change `a[2]`. How many of the nine entries of $P$ must change?', accept: ['6'], numeric: true, placeholder: 'a count', explain: '**6**: $P[3], P[4], …, P[8]$ all include `a[2]`. In general a change at index $i$ touches $n − i$ entries, $Θ(n)$ on average. A segment tree over 8 numbers changes only 4 nodes.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'why', title: 'The problem: queries and updates, interleaved', label: 'essential',
      blocks: [
        { t: 'p', text: 'We keep an array `a` of length $n$ and receive a mix of two operations, in any order: **update** (`a[i] = x`) and **query** (combine `a[l:r]` with some operation such as sum, minimum or maximum). The two obvious structures are each perfect at one operation and hopeless at the other:' },
        { t: 'table', head: ['Structure', 'Update', 'Query', 'Why'], rows: [
          ['plain array', '$O(1)$', '$O(n)$', 'nothing is precomputed'],
          ['prefix sums', '$O(n)$', '$O(1)$', 'a change at $i$ is inside every later prefix'],
          ['**segment tree**', '$O(log n)$', '$O(log n)$', 'each element is inside only $O(log n)$ stored intervals, and any range is made of $O(log n)$ of them'],
        ] },
        { t: 'p', text: 'The last row states the whole design. Prefix sums store $n$ intervals, but element 0 is inside all of them. We want a family of stored intervals with two properties at once: **few contain any given element** (cheap updates), and **every range is a disjoint union of few** (cheap queries). Repeated halving gives both.' },
        { t: 'p', text: 'There is a second gain. A prefix answer must be **undone** to get a range answer ($P[r] − P[l]$), which is impossible for a minimum: from "the minimum of the first 5 is 1" and "of the first 2 is 1" nothing follows about elements 2 to 4. A segment tree only ever **combines** disjoint pieces and never subtracts, so it works for minimum, maximum, gcd and much more.' },
      ],
    },
    {
      id: 'structure', title: 'The structure: a tree of halved intervals', label: 'essential',
      blocks: [
        { t: 'p', text: 'The root stands for the whole array `a[0:n]`. A node for `a[lo:hi]` with more than one element has two children, `a[lo:mid]` and `a[mid:hi]`, where $mid = ⌊(lo + hi) / 2⌋$. A node with one element is a leaf. Every node stores the combined value of its interval.' },
        { t: 'figure', diagram: RANGES, caption: 'The intervals for $n = 8$, written like slices: `0:8` is the root. Each level cuts the array into disjoint pieces.' },
        { t: 'figure', diagram: SUMS, caption: 'The stored sums for `a = [2, 5, 1, 4, 9, 3, 6, 8]`. Each internal node is the sum of its two children.' },
        { t: 'p', text: '**How many nodes?** Every internal node has exactly two children and there are $n$ leaves, so there are $n − 1$ internal nodes and $2n − 1$ nodes in total. Storing the answers of all intervals costs only about twice the array.' },
        { t: 'p', text: '**Array layout.** As in a heap, no pointers are needed. Put the root at index 1 and the children of $v$ at $2v$ and $2v + 1$. When $n$ is not a power of two, some indices stay unused, so the array must be longer than $2n − 1$.' },
        { t: 'callout', tone: 'proof', title: 'An array of length 4n is always enough', blocks: [
          { t: 'p', text: 'Halving an interval of length $m$ leaves pieces of length at most $⌈m/2⌉$, so after $H = ⌈log₂ n⌉$ halvings every piece has length 1: the depth of the tree is at most $H$. A node at depth $d$ has an index below $2ᵈ⁺¹$ (the root is $1 < 2$, and going to a child at most doubles and adds one). So every index is below $2ᴴ⁺¹ = 2 · 2ᴴ$. Since $H$ is the logarithm rounded up, $2ᴴ < 2n$. Therefore every index is below $4n$. ∎' },
        ] },
        { t: 'p', text: '**$2n$ is not enough for this layout.** With $n = 5$ the right half `2:5` has three elements and its right half `3:5` has two, so the last leaf sits at index $15 = 4n − 5$, far past $2n = 10$.' },
        { t: 'figure', diagram: FIVE, caption: 'Indices for $n = 5$: 9 nodes, but the largest index is 15. Indices 8 to 13 are never used.' },
      ],
    },
    {
      id: 'operations', title: 'Build, update, query, and why a query is O(log n)', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Build** (listing 1): build both children, then combine. One visit per node: $Θ(n)$.',
          '**Update** `a[i] = x`: walk down to the leaf $i$, write $x$, and recompute each node on the way back up. Only the nodes whose interval contains $i$ can change, and there is one per level: $⌈log₂ n⌉ + 1$ nodes at most.',
          '**Query** `a[l:r]`: at a node with interval $[lo, hi)$ there are three cases. **Disjoint** from the query: contribute nothing. **Contained** in the query: return the stored value and stop. **Partial**: ask both children and combine.',
        ] },
        { t: 'figure', diagram: QUERY, caption: 'Query `a[1:7]` = 5 + 5 + 12 + 6 = 28. The ringed nodes are the pieces `1:2`, `2:4`, `4:6` and `6:7`: disjoint, in order, and together exactly `1:7`.' },
        { t: 'p', text: '**Correctness of the query.** By induction on the length of the interval, the call at a node returns the combination of the elements of its interval that lie in the query. Disjoint and contained intervals are immediate; in the partial case, the interval is the left half followed by the right half, so combining the two answers in that order gives the answer for the node. A leaf is never partial, so the recursion ends.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: a query visits at most 4 nodes per level', blocks: [
          { t: 'p', text: 'Only **partial** nodes make further calls. If $[lo, hi)$ is partial, it meets the query but is not inside it, so one of the query\'s borders cuts strictly through it: $lo < l < hi$ or $lo < r < hi$. The intervals on one level are disjoint, so at most one of them is cut by $l$ and at most one by $r$. Hence each level has **at most 2 partial nodes**.' },
          { t: 'p', text: 'Every visited node except the root is a child of a partial node one level up, so each level has at most $2 · 2 = 4$ visited nodes. With $⌈log₂ n⌉ + 1$ levels, a query visits at most $4⌈log₂ n⌉ + 1$ nodes: $O(log n)$. ∎' },
          { t: 'p', text: '**How many pieces are combined?** A partial node cannot have two contained children, because then it would be contained itself. So each level contributes at most 2 pieces, at most $2⌈log₂ n⌉$ altogether.' },
        ] },
        { t: 'p', text: 'Checked over all 524,800 non-empty queries for $n = 1024$: the worst one visits 39 nodes (the bound gives 41) and combines 18 pieces (the bound gives 20).' },
        { t: 'callout', tone: 'counterexample', title: 'Forgetting to stop at a contained node', blocks: [
          { t: 'p', text: 'If the "contained" case is missing and only leaves return values, the answers stay correct but a full query visits all $2n − 1$ nodes. The stored values are the whole point: a query must stop as soon as a stored answer applies.' },
        ] },
      ],
    },
    {
      id: 'merge', title: 'What can be merged: associativity, identity and order', label: 'essential',
      blocks: [
        { t: 'p', text: 'Write $x ∘ y$ for the merge. The tree computes the combination with brackets placed by the shape of the tree, and the bracketing differs from query to query. The answer is well defined only if brackets do not matter: $(x ∘ y) ∘ z = x ∘ (y ∘ z)$, that is, $∘$ is **associative**.' },
        { t: 'p', text: 'It also helps to have an **identity** $e$ with $e ∘ x = x ∘ e = x$: the answer for an empty or disjoint range. For a sum it is 0, for a minimum $+∞$, for a maximum $−∞$, for gcd 0, for a product 1, for string concatenation the empty string.' },
        { t: 'callout', tone: 'counterexample', title: 'A merge that is not associative: the average', blocks: [
          { t: 'p', text: 'Let each node store the average of its two children, for `a = [0, 0, 6]`. The tree splits into `0:1` and `1:3`, so the root gets $avg(0, avg(0, 6)) = avg(0, 3) = 1.5$. The true average is 2. Subtraction fails in the same way: for `[10, 4, 3, 2]` the tree computes $(10 − 4) − (3 − 2) = 5$, while left to right it is 1.' },
          { t: 'p', text: '**The repair is always the same: store more.** Store the pair (sum, count) and merge componentwise, which is associative; divide only at the very end.' },
        ] },
        { t: 'p', text: '**Order may matter, and that is allowed.** Associative does not mean commutative ($x ∘ y = y ∘ x$). String concatenation and matrix products are associative but not commutative. A segment tree handles them, provided the left piece is always the left argument. The next section shows where that is easy to get wrong.' },
        { t: 'p', text: '**A node can store a summary.** The question to ask is: *what must I know about two neighbouring halves to know it about the whole?* For the maximum subarray, the best value alone is not enough, but the four values (total, best prefix, best suffix, best) from [Divide and Conquer](#divide-and-conquer) are (listing 5):' },
        { t: 'table', head: ['Value', 'From left $L$ and right $R$'], rows: [
          ['total', '$L.total + R.total$'],
          ['prefix', '$max(L.prefix, L.total + R.prefix)$'],
          ['suffix', '$max(R.suffix, R.total + L.suffix)$'],
          ['best', '$max(L.best, R.best, L.suffix + R.prefix)$'],
        ] },
        { t: 'p', text: 'Such a merge is automatically associative when the summary describes the **sequence** the node stands for: both bracketings describe the same concatenated sequence $XYZ$, so they must be equal. That is the quickest way to check a merge you have invented.' },
      ],
    },
    {
      id: 'iterative', title: 'The iterative bottom-up version', label: 'essential',
      blocks: [
        { t: 'p', text: 'For point updates there is a much shorter version (listing 2). Leaf $i$ lives at index $n + i$ and the parent of $v$ is $⌊v / 2⌋$. The array has exactly $2n$ slots, and $n$ need not be a power of two.' },
        { t: 'list', items: [
          '**Update:** write the leaf, then repeatedly halve the index and recompute `t[p]` from `t[2p]` and `t[2p + 1]`.',
          '**Query:** start with the leaves $l + n$ and $r + n$ and move both borders up. If $l$ is odd it is a **right** child: its parent also covers something left of the range, so take `t[l]` now and step $l$ to the right. If $r$ is odd, then $r − 1$ is a **left** child whose parent sticks out on the right, so step $r$ back and take `t[r]`. Then halve both.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why it is correct for every n and every associative merge', blocks: [
          { t: 'p', text: 'The only fact needed is $t[p] = t[2p] ∘ t[2p + 1]$ for $1 ≤ p < n$. Claim: at the start of every round, the answer equals $left ∘ (t[l] ∘ t[l + 1] ∘ … ∘ t[r − 1]) ∘ right$.' },
          { t: 'p', text: '**Start:** the nodes $l + n … r + n − 1$ are the leaves of the range, and both accumulators are the identity. **Taking an odd border:** `t[l]` is the first factor of the middle, so appending it to the **right end** of `left` keeps the product; `t[r − 1]` is the last factor, so putting it at the **front** of `right` does too. **Halving:** now $l$ and $r$ are even, so the middle consists of whole sibling pairs $t[2p] ∘ t[2p + 1]$, and each pair equals $t[p]$. Replacing the pairs by their parents gives the nodes $l/2 … r/2 − 1$.' },
          { t: 'p', text: '**End:** when $l = r$ the middle is empty and the answer is $left ∘ right$. The distance $r − l$ at least halves each round, so there are at most $⌊log₂ n⌋ + 1$ rounds with at most two merges each. Nothing assumed that $n$ is a power of two. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'One accumulator instead of two', blocks: [
          { t: 'p', text: 'Many short versions keep a single `res` and merge every piece into it. For sum, minimum and gcd that is fine. For concatenation over `["a", "b", "c", "d"]`, the query `[0:3]` first meets the right border, takes `"c"`, and only then `"ab"`: the result is `"cab"`, not `"abc"`. Two accumulators cost nothing and are always right.' },
        ] },
        { t: 'callout', tone: 'warning', title: 't[1] is not always the whole array', blocks: [
          { t: 'p', text: 'If $n$ is not a power of two, the leaves are not all on one level and `t[1]` may combine them in a rotated order. For `["a", "b", "c"]` we get `t[1] = "bca"`. For a commutative merge that is harmless, but otherwise call `query(0, n)`. The proof above explains why queries are still right: they never use a node that mixes the end of the array with its beginning.' },
        ] },
        { t: 'p', text: 'Fewer calls make it faster too: $10⁵$ updates and $10⁵$ sums on $n = 10⁵$ took 1.72 s with listing 1 and 0.72 s with listing 2.' },
      ],
    },
    {
      id: 'lazy', title: 'Range updates: lazy propagation', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Now let an update change a whole range: "add 10 to every element of `a[l:r]`". Doing it leaf by leaf costs $O(n)$. But the range splits into the same $O(log n)$ pieces as a query, and for a piece of length $m$ the new sum is known at once: $sum + 10m$. So update the stored sum of each piece, and leave a note there: **"everything below me still has to get +10"**. The note is a **lazy tag**. It is passed on only if some later operation needs to look below that node.' },
        { t: 'callout', tone: 'note', title: 'The invariant of the lazy tree', blocks: [
          { t: 'p', text: '`sum[v]` already includes the tag `lazy[v]` of its own node. `lazy[v]` is what the **children** of $v$ have not been told yet. So the true sum of a node\'s interval is its stored `sum[v]` plus its length times the sum of the tags of its **proper ancestors**.' },
        ] },
        { t: 'p', text: '**Push-down.** Before going from $v$ to its children, hand the tag to both: each child adds $tag · length$ to its sum and $tag$ to its own lazy, and `lazy[v]` becomes 0. For every node below $v$ the total of the ancestor tags plus its own update is unchanged, so the invariant is preserved. Because every operation pushes on the way down, **when a node is visited, all its proper ancestors have tag 0**, so its stored sum is exact. After an update returns from the children, recompute `sum[v]` from them.' },
        { t: 'callout', tone: 'counterexample', title: 'Forgetting the push-down', blocks: [
          { t: 'p', text: '`a = [0, 0, 0, 0]`. First `add(0, 4, 5)`: the root is fully covered, so it gets sum 20 and tag 5, and nothing below changes. **In a query:** `query(0, 1)` without a push walks to leaf 0 and returns 0 instead of 5. **In an update it is worse:** `add(0, 1, 1)` without a push sets leaf 0 to 1, and the recomputation on the way up writes $1 + 0 = 1$ into the root. The 20 is lost for good, although the root was right before.' },
        ] },
        { t: 'p', text: '**Cost.** An update visits the same nodes as a query, and a push touches two children: $O(log n)$ per operation. Measured on $n = 10⁵$ with 1,000 random range additions and 1,000 range sums: plain loops 1.58 s, lazy tree 0.053 s.' },
        { t: 'p', text: '**What a lazy tree needs.** Two things must work: (1) the effect of a tag on a stored summary must be computable from the summary and the length, without looking at the elements; (2) two tags in sequence must combine into one tag.' },
        { t: 'table', head: ['Update, query', 'Effect on the node', 'New tag after old tag'], rows: [
          ['add $x$, sum', '$sum + x · length$', 'old $+ x$'],
          ['add $x$, min or max', '$min + x$', 'old $+ x$'],
          ['assign $x$, sum', '$x · length$', '$x$ replaces old'],
          ['flip bits, count ones', '$length − ones$', 'flips cancel in pairs'],
        ] },
        { t: 'p', text: 'With **two kinds** of update the order matters: "assign 3, then add 2" is "assign 5", while "add 2, then assign 3" is "assign 3". A single tag $(m, c)$ meaning $x → m · x + c$ covers both: assign is $(0, c)$, add is $(1, c)$, and applying $(m₂, c₂)$ after $(m₁, c₁)$ gives $(m₂ m₁, m₂ c₁ + c₂)$.' },
        { t: 'p', text: '**When no push-down is needed.** If the updates commute and the query is simple, tags can stay where they are ("permanent tags") and queries add up the tags they pass. The practice problem on falling squares and the mastery challenge use this shorter form.' },
      ],
    },
    {
      id: 'descent', title: 'Descending: find the first position', label: 'advanced',
      blocks: [
        { t: 'p', text: '"Where is the first element $≥ x$?" or "at which index does the running total reach $k$?" A binary search over range queries costs $O(log² n)$. But the tree **is** a binary search: at each node look at the left child, and decide which way to go.' },
        { t: 'list', items: [
          '**First index with `a[i] >= x`** in a maximum tree: if the left child\'s maximum is at least $x$, some element there qualifies, and any position there comes before every position on the right: go left. Otherwise nothing on the left qualifies: go right.',
          '**The $k$-th item** in a tree of counts (or the first prefix sum $≥ k$ with non-negative values): if the left sum is at least $k$, go left; otherwise subtract the left sum from $k$ and go right.',
        ] },
        { t: 'code', code: `def kth(t, size, k):
    """t: sum tree of counts with 'size' leaves (a power of two). Index of the k-th item, k >= 1."""
    v = 1
    while v < size:
        v *= 2                 # look at the left child
        if t[v] < k:
            k -= t[v]          # skip everything on the left
            v += 1
    return v - size

counts = [0, 2, 0, 1]          # the multiset {1, 1, 3}
t = [0, 0, 0, 0] + counts
for p in range(3, 0, -1):
    t[p] = t[2 * p] + t[2 * p + 1]
print([kth(t, 4, k) for k in (1, 2, 3)])   # [1, 1, 3]` },
        { t: 'figure', diagram: MAXT, caption: 'A maximum tree over `[3, 1, 4, 1, 5, 9, 2, 6]`. First index with a value $≥ 6$: the left half has maximum 4, so go right (9), then left (9), then the left leaf is 5, so go right: leaf 13, index 5.' },
        { t: 'p', text: '**Starting from a position $l$** (listing 4): start at leaf $l$. While the current node is a left child, climb to its parent, which begins at the same position and covers more. If the node\'s maximum reaches $x$, descend inside it; otherwise skip the whole node and continue with the next one to the right. The skipped nodes grow and the walk goes up once and down once: $O(log n)$.' },
        { t: 'p', text: 'Here the tree should be a perfect one (pad the leaves to a power of two with the identity), so that every node is one contiguous interval.' },
      ],
    },
    {
      id: 'variants', title: 'Huge coordinates, and versions of the past', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Coordinate compression.** If positions go up to $10⁹$ but only $q$ of them are ever mentioned, sort the distinct ones and use their ranks $0 … q − 1$ as indices. `bisect_left` turns a position into a rank. This needs all positions **in advance** (offline). When the leaves stand for stretches between consecutive coordinates, remember that $c$ coordinates make $c − 1$ stretches with different lengths.' },
        { t: 'p', text: '**Dynamic (implicit) trees.** Online, create nodes only when an update walks through them (listing 6). A missing child stands for an interval that is still empty, and contributes the identity. Each update creates at most $⌈log₂ U⌉$ nodes for a coordinate range of size $U$: with $U = 10⁹$ at most 30. After $10⁵$ random insertions the tree had 1.44 million nodes.' },
        { t: 'p', text: '**Persistent trees.** A point update changes only the $O(log n)$ nodes on one path. Instead of overwriting them, copy them and let the copies point to the unchanged subtrees. The old root still describes the old array, the new root the new one, and every version stays available for $O(log n)$ extra memory per update. The classic use is "the $k$-th smallest value in `a[l:r]`": insert the elements one by one into a tree of counts, keep all $n + 1$ roots, and descend in version $r$ minus version $l$. It is the prefix-sum idea with whole trees as the summands.' },
        { t: 'p', text: '**Two dimensions.** A tree of trees answers rectangle queries in $O(log² n)$. For sums the two-dimensional [Fenwick tree](#fenwick-trees) is far simpler.' },
      ],
    },
    {
      id: 'when', title: 'When to use it, when not, and where it is used', label: 'essential',
      blocks: [
        { t: 'table', head: ['Situation', 'Use'], rows: [
          ['sums, no updates', '[Prefix Sums](#prefix-sums): $O(1)$ per query'],
          ['minimum or maximum, no updates', '[Sparse Table](#sparse-tables): $O(1)$ per query'],
          ['sums (or anything with an inverse), point updates', '[Fenwick Tree](#fenwick-trees): shorter, less memory'],
          ['minimum, maximum, summaries, with updates', '**segment tree**'],
          ['range updates with range queries', '**segment tree with lazy tags** (for sums, two Fenwick trees also work)'],
          ['a window that only slides', '[Monotonic Queue](#monotonic-queue): $O(1)$ amortized'],
          ['insertions in the middle of the sequence', 'a balanced tree keyed by position; a segment tree has fixed positions'],
        ] },
        { t: 'p', text: '**Strengths:** the most general of the range structures; everything is worst case $O(log n)$, not amortized; the same skeleton serves dozens of problems by changing the summary. **Weaknesses:** more code than the alternatives, a noticeable constant factor in Python, and a fixed set of positions.' },
        { t: 'p', text: '**In real systems** the same idea, aggregates stored on a hierarchy of intervals, appears as time-series roll-ups (minute, hour, day), as the per-subtree summaries of B-tree variants and text ropes (length and line counts per node), and in sweep-line geometry. In interviews it is a hard-round tool: say first which simpler structure fails and why.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: SUMS, caption: 'The sum tree of `[2, 5, 1, 4, 9, 3, 6, 8]`. In the array layout it is `t[1:16]`, level by level. Static figures: no segment-tree visualizer is planned for Stage 4.' },
    { diagram: QUERY, caption: 'The four pieces of the query `1:7`: at most two per level.' },
    { diagram: UPDATED, caption: 'After `a[2] = 10`: only the four ringed nodes changed (10, 14, 21 and 47).' },
    { diagram: A([38, 12, 26, 7, 5, 12, 14, 2, 5, 1, 4, 9, 3, 6, 8]), caption: 'The same tree as an array, starting at index 1. Children of $v$ are at $2v$ and $2v + 1$; the leaves are the last 8 entries.' },
  ],

  // F — code
  code: [
    {
      id: 'recursive', title: 'Recursive segment tree: build, update, query',
      code: `class SegmentTree:
    """Range sums with point updates. Ranges are half-open, like slices."""
    def __init__(self, a):
        self.n = len(a)                      # n >= 1
        self.t = [0] * (4 * self.n)
        self._build(1, 0, self.n, a)

    def _build(self, v, lo, hi, a):
        if hi - lo == 1:                     # a leaf stands for one element
            self.t[v] = a[lo]
            return
        mid = (lo + hi) // 2
        self._build(2 * v, lo, mid, a)
        self._build(2 * v + 1, mid, hi, a)
        self.t[v] = self.t[2 * v] + self.t[2 * v + 1]

    def update(self, i, x):
        """a[i] = x"""
        self._update(1, 0, self.n, i, x)

    def _update(self, v, lo, hi, i, x):
        if hi - lo == 1:
            self.t[v] = x
            return
        mid = (lo + hi) // 2
        if i < mid:
            self._update(2 * v, lo, mid, i, x)
        else:
            self._update(2 * v + 1, mid, hi, i, x)
        self.t[v] = self.t[2 * v] + self.t[2 * v + 1]

    def query(self, l, r):
        """sum(a[l:r])"""
        return self._query(1, 0, self.n, l, r)

    def _query(self, v, lo, hi, l, r):
        if r <= lo or hi <= l:               # disjoint: the identity
            return 0
        if l <= lo and hi <= r:              # contained: use the stored value
            return self.t[v]
        mid = (lo + hi) // 2                 # partial: combine both halves
        return self._query(2 * v, lo, mid, l, r) + self._query(2 * v + 1, mid, hi, l, r)

s = SegmentTree([2, 5, 1, 4, 9, 3, 6, 8])
print(s.t[1:16])                 # [38, 12, 26, 7, 5, 12, 14, 2, 5, 1, 4, 9, 3, 6, 8]
print(s.query(1, 7))             # 28
s.update(2, 10)
print(s.query(1, 7), s.t[1])     # 37 47`,
      walkthrough: [
        { lines: [3, 6], text: 'Length $4n$ is always enough (proved above). The tree is built once, from the root down and back up.' },
        { lines: [8, 15], text: 'The node index $v$ and its interval $[lo, hi)$ travel together as arguments; the interval is never stored. Each internal node combines its children after both are done.' },
        { lines: [21, 30], text: 'Only the half containing $i$ is visited. Line 30 repairs the node after its child changed: one node per level.' },
        { lines: [36, 42], text: 'The three cases. The order of the tests matters for speed, not correctness: both tests must come before the split, so that leaves are never split.' },
        { lines: [44, 48], text: 'The update added 9 to `a[2]`, so the range sum and the root both grow by 9.' },
      ],
      tests: [
        { input: 'SegmentTree([7]).query(0, 1)', expected: '7' },
        { input: 'SegmentTree([1, 2, 3, 4, 5]).query(1, 4)', expected: '9' },
        { input: 'SegmentTree([1, 2, 3, 4, 5]).query(2, 2)', expected: '0' },
        { input: '(lambda s: (s.update(0, -4), s.query(0, 3)))(SegmentTree([1, 2, 3]))', expected: '(None, 1)' },
      ],
    },
    {
      id: 'iterative', title: 'Iterative bottom-up tree for any associative merge',
      code: `class SegTree:
    """Point update, range query for any associative op with an identity."""
    def __init__(self, a, op, identity):
        self.n, self.op, self.identity = len(a), op, identity
        self.t = [identity] * self.n + list(a)       # leaf i is at n + i
        for p in range(self.n - 1, 0, -1):
            self.t[p] = op(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        t, p = self.t, i + self.n
        t[p] = x
        p //= 2
        while p >= 1:
            t[p] = self.op(t[2 * p], t[2 * p + 1])   # left child first
            p //= 2

    def query(self, l, r):
        """op over a[l:r], in order."""
        t, op = self.t, self.op
        left = right = self.identity
        l += self.n
        r += self.n
        while l < r:
            if l % 2 == 1:                 # l is a right child: take it, move on
                left = op(left, t[l])
                l += 1
            if r % 2 == 1:                 # r - 1 is a left child: take it
                r -= 1
                right = op(t[r], right)
            l //= 2
            r //= 2
        return op(left, right)

s = SegTree([5, 3, 8, 6, 2, 7], min, float('inf'))
print(s.query(0, 4), s.query(2, 4), s.query(3, 6))   # 3 6 2
s.update(4, 9)
print(s.query(3, 6))                                 # 6
w = SegTree(list('abc'), lambda x, y: x + y, '')
print(w.query(0, 3), w.query(1, 3), w.t[1])          # abc bc bca`,
      walkthrough: [
        { lines: [3, 7], text: 'Exactly $2n$ slots; `t[0]` is unused. Parents are filled from the highest index down, so children are always ready.' },
        { lines: [9, 15], text: 'Write the leaf, then recompute its ancestors. The even child is always the left argument.' },
        { lines: [20, 32], text: '`left` grows at its right end and `right` at its left end, so the pieces stay in array order. When the two borders meet, join the two parts.' },
        { lines: [38, 39], text: 'With $n = 3$ the root combines the leaves in the order b, c, a. Queries are still correct; only reading `t[1]` directly would be wrong here.' },
      ],
      tests: [
        { input: 'SegTree([4], max, float("-inf")).query(0, 1)', expected: '4' },
        { input: 'SegTree(list("hello"), lambda x, y: x + y, "").query(1, 4)', expected: "'ell'" },
        { input: 'SegTree([12, 18, 30], __import__("math").gcd, 0).query(0, 3)', expected: '6' },
      ],
    },
    {
      id: 'lazy', title: 'Lazy propagation: range add, range sum [Advanced]',
      code: `class RangeAddSum:
    def __init__(self, a):
        self.n = len(a)
        self.sum = [0] * (4 * self.n)
        self.lazy = [0] * (4 * self.n)       # owed to the children, already in sum[v]
        self._build(1, 0, self.n, a)

    def _build(self, v, lo, hi, a):
        if hi - lo == 1:
            self.sum[v] = a[lo]
            return
        mid = (lo + hi) // 2
        self._build(2 * v, lo, mid, a)
        self._build(2 * v + 1, mid, hi, a)
        self.sum[v] = self.sum[2 * v] + self.sum[2 * v + 1]

    def _apply(self, v, length, x):          # add x to every element of node v
        self.sum[v] += x * length
        self.lazy[v] += x

    def _push(self, v, lo, mid, hi):         # hand the tag to both children
        if self.lazy[v]:
            self._apply(2 * v, mid - lo, self.lazy[v])
            self._apply(2 * v + 1, hi - mid, self.lazy[v])
            self.lazy[v] = 0

    def add(self, l, r, x, v=1, lo=0, hi=None):
        """a[i] += x for every i in range(l, r)"""
        if hi is None:
            hi = self.n
        if r <= lo or hi <= l:
            return
        if l <= lo and hi <= r:
            self._apply(v, hi - lo, x)
            return
        mid = (lo + hi) // 2
        self._push(v, lo, mid, hi)           # before touching the children
        self.add(l, r, x, 2 * v, lo, mid)
        self.add(l, r, x, 2 * v + 1, mid, hi)
        self.sum[v] = self.sum[2 * v] + self.sum[2 * v + 1]

    def query(self, l, r, v=1, lo=0, hi=None):
        if hi is None:
            hi = self.n
        if r <= lo or hi <= l:
            return 0
        if l <= lo and hi <= r:
            return self.sum[v]
        mid = (lo + hi) // 2
        self._push(v, lo, mid, hi)
        return self.query(l, r, 2 * v, lo, mid) + self.query(l, r, 2 * v + 1, mid, hi)

s = RangeAddSum([1, 2, 3, 4])
s.add(0, 3, 10)
print(s.sum[1:8], s.lazy[1:4])     # [40, 23, 17, 1, 2, 13, 4] [0, 10, 0]
print(s.query(1, 4))               # 29
print(s.sum[1:8], s.lazy[1:4])     # [40, 23, 17, 11, 12, 13, 4] [0, 0, 0]`,
      walkthrough: [
        { lines: [17, 19], text: 'Applying an update to a whole node needs only its length. The node\'s own sum is now right; the children are not told yet.' },
        { lines: [21, 25], text: 'Push-down: both children receive the tag exactly as if the update had been applied to them, and the debt is cleared.' },
        { lines: [27, 40], text: 'Same three cases as a query. The push comes before the children are touched, and line 40 recomputes this node after them.' },
        { lines: [42, 51], text: 'Queries push too: they are about to read the children, whose sums would be stale otherwise.' },
        { lines: [54, 57], text: 'After the add, the node `0:2` holds 23 with tag 10 and its leaves still say 1 and 2. The query goes through that node, so the tag moves down and the leaves become 11 and 12.' },
      ],
      tests: [
        { input: '(lambda s: (s.add(0, 4, 5), s.query(0, 1), s.query(0, 4)))(RangeAddSum([0, 0, 0, 0]))', expected: '(None, 5, 20)' },
        { input: '(lambda s: (s.add(0, 4, 5), s.add(0, 1, 1), s.query(0, 4)))(RangeAddSum([0, 0, 0, 0]))', expected: '(None, None, 21)' },
        { input: '(lambda s: (s.add(1, 4, -2), s.add(0, 2, 7), [s.query(i, i + 1) for i in range(5)]))(RangeAddSum([1, 1, 1, 1, 1]))', expected: '(None, None, [8, 6, -1, -1, 1])' },
      ],
    },
    {
      id: 'descent', title: 'First index at or after l with a value ≥ x [Advanced]',
      code: `class MaxTree:
    def __init__(self, a):
        self.size = 1
        while self.size < len(a):
            self.size *= 2                    # a perfect tree: pad to a power of two
        pad = [float('-inf')] * (self.size - len(a))
        self.t = [0] * self.size + list(a) + pad
        for p in range(self.size - 1, 0, -1):
            self.t[p] = max(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        p = i + self.size
        self.t[p] = x
        while p > 1:
            p //= 2
            self.t[p] = max(self.t[2 * p], self.t[2 * p + 1])

    def first_at_least(self, l, x):
        """Smallest i >= l with a[i] >= x, or -1. Needs l < len(a)."""
        t, v = self.t, l + self.size
        while True:
            while v % 2 == 0:                 # a left child: the parent starts here too
                v //= 2
            if t[v] >= x:                     # the answer is inside node v
                while v < self.size:
                    v *= 2
                    if t[v] < x:              # not in the left half
                        v += 1
                return v - self.size
            v += 1                            # nothing in v: jump over it
            if v & (v - 1) == 0:              # past the right edge of this level
                return -1

m = MaxTree([3, 1, 4, 1, 5, 9, 2, 6])
print(m.first_at_least(0, 6))        # 5
print(m.first_at_least(6, 5))        # 7
print(m.first_at_least(6, 7))        # -1
m.update(1, 8)
print(m.first_at_least(0, 6))        # 1`,
      walkthrough: [
        { lines: [3, 7], text: 'Padding with $−∞$ can never satisfy the condition, so an answer is always a real index.' },
        { lines: [21, 23], text: 'Climbing from a left child to its parent keeps the start position and enlarges the interval. An odd $v$ is a right child (or the root), where climbing would include positions before $l$.' },
        { lines: [24, 29], text: 'Node $v$ contains an answer. Prefer the left half; if its maximum is too small, the answer is in the right half.' },
        { lines: [30, 32], text: 'Everything in node $v$ is below $x$. The node to its right starts just after it. A power of two is the first index of a level, so reaching one means there was nothing further right.' },
      ],
      tests: [
        { input: 'MaxTree([5]).first_at_least(0, 5)', expected: '0' },
        { input: 'MaxTree([5]).first_at_least(0, 6)', expected: '-1' },
        { input: '[MaxTree([1, 2, 3]).first_at_least(i, 2) for i in range(3)]', expected: '[1, 1, 2]' },
      ],
    },
    {
      id: 'max-subarray', title: 'A summary node: maximum subarray of any range',
      code: `def leaf(x):
    return (x, x, x, x)                       # total, best prefix, best suffix, best

def merge(L, R):
    if L is None:                             # None is the identity (an empty range)
        return R
    if R is None:
        return L
    return (L[0] + R[0],
            max(L[1], L[0] + R[1]),
            max(R[2], R[0] + L[2]),
            max(L[3], R[3], L[2] + R[1]))

class MaxSubarray:
    def __init__(self, a):
        self.n = len(a)
        self.t = [None] * self.n + [leaf(x) for x in a]
        for p in range(self.n - 1, 0, -1):
            self.t[p] = merge(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        p = i + self.n
        self.t[p] = leaf(x)
        while p > 1:
            p //= 2
            self.t[p] = merge(self.t[2 * p], self.t[2 * p + 1])

    def query(self, l, r):
        """Largest sum of a non-empty subarray inside a[l:r] (l < r)."""
        left = right = None
        l += self.n
        r += self.n
        while l < r:
            if l % 2:
                left = merge(left, self.t[l])
                l += 1
            if r % 2:
                r -= 1
                right = merge(self.t[r], right)
            l //= 2
            r //= 2
        return merge(left, right)[3]

m = MaxSubarray([2, -5, 3, 4, -1, 2, -9, 6])
print(m.query(0, 8), m.query(0, 3), m.query(1, 2))   # 8 3 -5
m.update(6, -1)
print(m.query(0, 8))                                 # 13`,
      walkthrough: [
        { lines: [4, 12], text: 'The merge is the crossing step of divide and conquer: a best subarray lies in the left half, in the right half, or is a suffix of the left joined to a prefix of the right.' },
        { lines: [30, 42], text: 'This merge depends on order, so the two accumulators are essential here.' },
        { lines: [44, 47], text: 'The best range is `[3, 4, -1, 2]` = 8. Weakening the $−9$ to $−1$ lets it extend to the end: 8 − 1 + 6 = 13.' },
      ],
      tests: [
        { input: 'MaxSubarray([-3, -1, -2]).query(0, 3)', expected: '-1' },
        { input: 'MaxSubarray([1, 2, 3]).query(0, 2)', expected: '3' },
        { input: '[MaxSubarray([4, -6, 5]).query(0, r) for r in (1, 2, 3)]', expected: '[4, 4, 5]' },
      ],
    },
    {
      id: 'dynamic', title: 'A tree over 10⁹ positions, created on demand [Advanced]',
      code: `class SparseSum:
    """a[0:size] starts as zeros; nodes exist only where something was added."""
    def __init__(self, size):
        self.size = size
        self.left, self.right, self.total = [0, 0], [0, 0], [0, 0]   # node 0 = empty, 1 = root

    def add(self, i, x):
        v, lo, hi = 1, 0, self.size
        while True:
            self.total[v] += x               # node v covers i
            if hi - lo == 1:
                return
            mid = (lo + hi) // 2
            side = self.left if i < mid else self.right
            if side[v] == 0:                 # create the missing child
                side[v] = len(self.total)
                self.left.append(0)
                self.right.append(0)
                self.total.append(0)
            v = side[v]
            if i < mid:
                hi = mid
            else:
                lo = mid

    def query(self, l, r, v=1, lo=0, hi=None):
        if hi is None:
            hi = self.size
        if v == 0 or r <= lo or hi <= l:     # an empty node contributes 0
            return 0
        if l <= lo and hi <= r:
            return self.total[v]
        mid = (lo + hi) // 2
        return self.query(l, r, self.left[v], lo, mid) + self.query(l, r, self.right[v], mid, hi)

s = SparseSum(10**9)
s.add(5, 2)
s.add(999_999_999, 7)
s.add(1000, 1)
print(s.query(0, 1000), s.query(0, 1001), s.query(1000, 10**9))   # 2 3 8
print(len(s.total) - 1)                                           # 72`,
      walkthrough: [
        { lines: [5, 5], text: 'Three parallel lists replace the heap layout, whose indices would run into the billions. Node 0 means "nothing here".' },
        { lines: [7, 24], text: 'Every node on the way down covers $i$, so its total grows by $x$. At most one new node per level.' },
        { lines: [26, 34], text: 'The usual query, with one extra case: an absent node is an all-zero interval.' },
      ],
      tests: [
        { input: 'SparseSum(4).query(0, 4)', expected: '0' },
        { input: '(lambda s: (s.add(2, 5), s.add(2, -1), s.query(2, 3), s.query(3, 4)))(SparseSum(5))', expected: '(None, None, 4, 0)' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'build', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$Θ(n)$: $4n$ or $2n$ slots', why: 'There are $2n − 1$ nodes and each is computed once from its two children.' },
      { operation: 'point update', best: '$Θ(log n)$', worst: '$Θ(log n)$', space: '$O(log n)$ stack, $O(1)$ iterative', why: 'Exactly the nodes whose interval contains $i$ change: one per level.' },
      { operation: 'range query', best: '$O(1)$ (the whole array)', worst: '$Θ(log n)$', space: '$O(log n)$ stack, $O(1)$ iterative', why: 'At most 2 nodes per level are cut by a border of the query, so at most 4 per level are visited.' },
      { operation: 'range update with lazy tags', best: '$O(1)$ (the whole array)', worst: '$Θ(log n)$', space: '$Θ(n)$ for the tags', why: 'Stops at the same pieces as a query; each visited node pushes to two children in $O(1)$.' },
      { operation: 'descent (first position, $k$-th)', worst: '$Θ(log n)$', space: '$O(1)$', why: 'One child is discarded per level, and climbing goes up at most once.' },
      { operation: 'dynamic tree, $q$ updates over $U$ positions', worst: '$O(log U)$ each', space: '$O(q log U)$', why: 'At most one new node per level and update.' },
    ],
    notes: [
      { t: 'p', text: '**These bounds count merges.** If a merge is not $O(1)$ (concatenating strings, merging sorted lists), multiply by its cost. A tree whose nodes store sorted lists needs $Θ(n log n)$ memory, for example.' },
      { t: 'p', text: '**In practice**, for $n = 10⁵$ and $2 · 10⁵$ operations: recursive 1.72 s, iterative 0.72 s. For small arrays nothing beats `sum(a[l:r])`: with $n = 100$, a slice sum took 0.36 µs on average and an iterative tree query 1.0 µs.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'One query, one update', level: 'easy',
      problem: [{ t: 'p', text: 'For `a = [2, 5, 1, 4, 9, 3, 6, 8]`, compute the sum of `a[1:7]`, then set `a[2] = 10` and list the nodes that change.' }],
      steps: [
        { text: 'The root `0:8` is partial. Both halves are partial too: `0:4` is cut at 1 and `4:8` is cut at 7.', state: SUMS },
        { text: 'In `0:4`: `0:2` is partial, giving leaf `0:1` (disjoint, 0) and leaf `1:2` (5); `2:4` is contained, giving 5. In `4:8`: `4:6` is contained (12); `6:8` is partial, giving leaf `6:7` (6) and a disjoint leaf.', state: QUERY },
        { text: 'Total: $5 + 5 + 12 + 6 = 28$. Visited: 1 + 2 + 4 + 4 = 11 nodes, never more than 4 on a level.' },
        { text: 'Update index 2: leaf 10 becomes 10 (was 1); its parent $10 + 4 = 14$; then $7 + 14 = 21$; then the root $21 + 26 = 47$. Four nodes, one per level.', state: UPDATED },
      ],
      takeaway: 'A query is cut out of a few stored pieces; an update repairs one path.',
    },
    {
      title: 'Order matters: the iterative query on strings', level: 'medium',
      problem: [{ t: 'p', text: 'A tree with `op` = concatenation over `["a", "b", "c", "d"]` has `t[4:8] = a, b, c, d`, `t[2] = ab`, `t[3] = cd`. Trace `query(0, 3)` in listing 2.' }],
      steps: [
        { text: 'Start: $l = 0 + 4 = 4$, $r = 3 + 4 = 7$. The middle is nodes 4, 5, 6: a, b, c.', state: A(['-', 'abcd', 'ab', 'cd', 'a', 'b', 'c', 'd'], [4, 5, 6], { l: 4, r: 7 }) },
        { text: '$l = 4$ is even: leave it. $r = 7$ is odd: $r = 6$, take `t[6]`: `right = "c"`. Halve: $l = 2$, $r = 3$. The middle is node 2.', state: A(['-', 'abcd', 'ab', 'cd', 'a', 'b', 'c', 'd'], [2], { l: 2, r: 3 }) },
        { text: '$l = 2$ is even. $r = 3$ is odd: $r = 2$, take `t[2]` **in front**: `right = "ab" + "c" = "abc"`. Halve: $l = r = 1$, stop.' },
        { text: 'Result: `left + right = "" + "abc" = "abc"`. A single accumulator that appends every piece would have produced `"c"` and then `"cab"`.' },
      ],
      takeaway: 'Pieces from the right border arrive in reverse order, so each goes in front of the previous ones.',
    },
    {
      title: 'A lazy tag travels down', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 3 on `[1, 2, 3, 4]`: `add(0, 3, 10)`, then `query(1, 4)`. The nodes are 1 (`0:4`), 2 (`0:2`), 3 (`2:4`) and leaves 4 to 7.' }],
      steps: [
        { text: 'Build: `sum[1:8] = [10, 3, 7, 1, 2, 3, 4]`, all tags 0.', state: SEG([1, 2, 3, 4], add) },
        { text: '`add(0, 3, 10)`: the root is partial (nothing to push). Node 2 is contained: sum $3 + 10 · 2 = 23$, tag 10; its leaves are not touched. Node 3 is partial: leaf 6 becomes 13. Back up: node 3 is $13 + 4 = 17$, the root $23 + 17 = 40$.', state: { kind: 'tree', root: '1', highlight: ['2', '6'], nodes: [{ id: '1', label: '40', children: ['2', '3'] }, { id: '2', label: '23', children: ['4', '5'] }, { id: '3', label: '17', children: ['6', '7'] }, { id: '4', label: '1' }, { id: '5', label: '2' }, { id: '6', label: '13' }, { id: '7', label: '4' }] } },
        { text: '`query(1, 4)`: node 3 is contained: 17. Node 2 is partial, so **push**: leaves 4 and 5 become 11 and 12, tag 2 is cleared. Leaf 5 is contained: 12.', state: { kind: 'tree', root: '1', highlight: ['4', '5'], nodes: [{ id: '1', label: '40', children: ['2', '3'] }, { id: '2', label: '23', children: ['4', '5'] }, { id: '3', label: '17', children: ['6', '7'] }, { id: '4', label: '11' }, { id: '5', label: '12' }, { id: '6', label: '13' }, { id: '7', label: '4' }] } },
        { text: 'Answer: $12 + 17 = 29$, and indeed $12 + 13 + 4 = 29$. Without the push, leaf 5 would have answered 2 and the result would be 19.' },
      ],
      takeaway: 'A tag may wait at a node forever, but it must move down before anyone looks below that node.',
    },
    {
      title: 'Finding the next big enough value', level: 'hard',
      problem: [{ t: 'p', text: 'In the maximum tree of `[3, 1, 4, 1, 5, 9, 2, 6]` (8 leaves at indices 8 to 15), run `first_at_least(1, 6)` of listing 4.' }],
      steps: [
        { text: 'Start at leaf $v = 1 + 8 = 9$ (value 1). It is odd, so no climbing. $1 < 6$: skip it, $v = 10$.', state: SEG([3, 1, 4, 1, 5, 9, 2, 6], Math.max, [9]) },
        { text: '$v = 10$ is even: climb to 5 (interval `2:4`, still starting at 2). Its maximum $4 < 6$: skip, $v = 6$.', state: SEG([3, 1, 4, 1, 5, 9, 2, 6], Math.max, [5]) },
        { text: '$v = 6$ is even: climb to 3 (interval `4:8`). Its maximum $9 ≥ 6$: the answer is inside.', state: SEG([3, 1, 4, 1, 5, 9, 2, 6], Math.max, [3]) },
        { text: 'Descend: left child 6 has maximum $9 ≥ 6$, stay. Its left child 12 holds $5 < 6$, so go to 13. That is a leaf: index $13 − 8 = 5$.', state: MAXT },
        { text: 'The values at indices 1, 2 and 3 were ruled out by looking at two nodes, and the descent ruled out index 4 on the way down. On $n = 10⁶$ elements the walk takes at most about 40 steps, against up to $10⁶$ for a scan.' },
      ],
      takeaway: 'Climb while the start position stays the same, skip nodes that cannot contain the answer, then descend with "left first".',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Mixing closed and half-open ranges', blocks: [
      { t: 'p', text: 'Many problem statements ask about `left..right` inclusive. This chapter\'s trees take `[l, r)`. Convert once, at the call: `query(left, right + 1)`. Converting inside the tree in one place and not in another is the most common segment-tree bug.' },
    ] },
    { kind: 'mistake', title: 'Allocating 2n slots for the recursive layout', blocks: [
      { t: 'p', text: 'For $n = 5$ the recursive tree uses index 15. An array of 10 raises `IndexError`. Use $4n$, or twice the next power of two. The iterative version is a different layout and really does fit in $2n$.' },
    ] },
    { kind: 'mistake', title: 'Wrong identity', blocks: [
      { t: 'p', text: 'Returning 0 for a disjoint range in a **minimum** tree makes almost every answer 0: for `[5, 3]`, the query `[0:1]` becomes $min(5, 0) = 0$. The identity of min is $+∞$. If no natural identity exists, use `None` and handle it in the merge (listing 5).' },
    ] },
    { kind: 'mistake', title: 'Pushing too late, or not at all', blocks: [
      { t: 'p', text: 'The push belongs right before the recursion into the children, in **both** update and query. Pushing after the recursive calls adds the tag to children that were already changed or read. A second classic slip is `lazy[child] = lazy[v]` instead of `+=`, which discards a tag the child was still carrying.' },
    ] },
    { kind: 'misconception', title: '"A segment tree node must store the answer"', blocks: [
      { t: 'p', text: 'It must store enough to **merge**. The answer is often one field of a larger summary (best subarray), or is computed from the summary at the end (average from sum and count).' },
    ] },
    { kind: 'misconception', title: '"Any array problem with ranges needs a segment tree"', blocks: [
      { t: 'p', text: 'Without updates, prefix sums or a sparse table are shorter and faster. If all updates come first and one read follows, a difference array is enough. Reach for this tree when updates and queries interleave and nothing simpler fits.' },
    ] },
    { kind: 'edge-case', title: 'Boundaries to test', blocks: [
      { t: 'list', items: [
        '$n = 1$: the root is a leaf. $n = 0$: the recursive build would never reach length 1; handle it before building.',
        'Empty query `l == r`: must return the identity.',
        'Query of the whole array, and queries touching index $0$ and $n − 1$.',
        '$n$ that is not a power of two: 3, 5, 6 and 7 reveal layout mistakes that 4 and 8 hide.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Starting to code before naming the summary', blocks: [
      { t: 'p', text: 'Say it in this order: "Updates and range queries are interleaved, so prefix sums cost $O(n)$ per update. I will use a segment tree. Each node stores ⟨summary⟩; two neighbours merge like this; the identity is ⟨e⟩. Both operations are $O(log n)$." Then write the iterative version unless you need range updates. If the operation is a plain sum, offer a Fenwick tree as the shorter option.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'divide-and-conquer', note: 'The tree is the recursion tree of a divide-and-conquer algorithm with all partial answers kept, so that one change repairs one path.' },
    { pattern: 'prefix-sum', note: 'The static alternative. Move to a tree when updates arrive between queries, or when the operation has no inverse.' },
    { pattern: 'intervals', note: 'Bookings, skylines and coverage: range updates over compressed coordinates, with the overall maximum or covered length at the root.' },
    { pattern: 'dp-1d', note: 'Transitions such as "best of a range of earlier states" become range-maximum queries over a tree indexed by value or position (practice problem 3).' },
    { pattern: 'binary-search', note: 'Descending the tree is a binary search whose predicate is answered by one stored value per level.' },
  ],

  // K — problems
  problems: [
    {
      id: 'segment-trees/range-sum-mutable', title: 'Range sums with point updates', level: 'beginner', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'Given a list `a` and a list of operations, process them in order. `["set", i, x]` assigns `a[i] = x`. `["sum", l, r]` asks for the sum of `a[l:r]` (half-open). Return the answers of all `sum` operations.' }],
      examples: [
        { input: 'a = [1, 3, 5], ops = [["sum", 0, 3], ["set", 1, 2], ["sum", 0, 3], ["sum", 1, 2]]', output: '[9, 8, 2]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ len(ops) ≤ 10⁵$', '$0 ≤ l ≤ r ≤ n$', 'the input list must not be modified'],
      hints: [
        'With prefix sums, how many entries does one `set` change?',
        'Store the sums of halves, quarters, eighths, … Which of them contain index $i$?',
        'Leaves at $n + i$, parents at $⌊v / 2⌋$: write the leaf and repair its ancestors.',
      ],
      bruteForce: {
        idea: 'Keep a copy of the list and add up the slice for every query.',
        code: `def run_ops(a, ops):
    a = list(a)
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            a[x] = y
        else:
            out.append(sum(a[x:y]))
    return out`,
        time: '$O(q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Iterative segment tree of sums.',
        code: `def run_ops(a, ops):
    n = len(a)
    t = [0] * n + list(a)
    for p in range(n - 1, 0, -1):
        t[p] = t[2 * p] + t[2 * p + 1]
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            p = x + n
            t[p] = y
            while p > 1:
                p //= 2
                t[p] = t[2 * p] + t[2 * p + 1]
        else:
            l, r, total = x + n, y + n, 0
            while l < r:
                if l % 2:
                    total += t[l]
                    l += 1
                if r % 2:
                    r -= 1
                    total += t[r]
                l //= 2
                r //= 2
            out.append(total)
    return out`,
        time: '$O(n + q log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'After the build and after every `set`, $t[p] = t[2p] + t[2p + 1]$ holds for all $1 ≤ p < n$: an assignment to one leaf can only break it at that leaf\'s ancestors, and exactly those are recomputed, from the bottom up. The query loop keeps "`total` plus the sum of the nodes $l … r − 1$ equals the answer": odd borders are moved into `total`, and whole sibling pairs are replaced by their parents. Addition is commutative, so one accumulator is enough.' },
      ],
      tests: [
        { input: 'run_ops([1, 3, 5], [["sum", 0, 3], ["set", 1, 2], ["sum", 0, 3], ["sum", 1, 2]])', expected: '[9, 8, 2]' },
        { input: 'run_ops([7], [["sum", 0, 0], ["sum", 0, 1], ["set", 0, -7], ["sum", 0, 1]])', expected: '[0, 7, -7]' },
        { input: 'run_ops([1, 2, 3, 4, 5], [["set", 4, 0], ["set", 0, 10], ["sum", 1, 5], ["sum", 0, 4]])', expected: '[9, 19]' },
      ],
    },
    {
      id: 'segment-trees/min-and-count', title: 'Minimum of a range, and how often it occurs', level: 'easy', patterns: ['divide-and-conquer'],
      statement: [{ t: 'p', text: 'Process operations on a list `a`: `["set", i, x]` assigns, and `["min", l, r]` with $l < r$ asks for the pair (minimum of `a[l:r]`, number of positions in the range holding it). Return the list of pairs.' }],
      examples: [
        { input: 'a = [3, 1, 2, 1, 1], ops = [["min", 0, 5], ["min", 0, 2], ["set", 1, 4], ["min", 0, 3]]', output: '[(1, 3), (1, 1), (2, 1)]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ len(ops) ≤ 10⁵$'],
      hints: [
        'Suppose you know (minimum, count) for two neighbouring halves. What is the pair for both together?',
        'Three cases: the left minimum is smaller, the right one is smaller, or they are equal.',
        'The identity is $(+∞, 0)$.',
      ],
      bruteForce: {
        idea: 'Take the slice, its minimum, and count.',
        code: `def min_and_count(a, ops):
    a = list(a)
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            a[x] = y
        else:
            piece = a[x:y]
            low = min(piece)
            out.append((low, piece.count(low)))
    return out`,
        time: '$O(q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Segment tree whose nodes store the pair (minimum, count).',
        code: `def min_and_count(a, ops):
    def merge(p, q):
        if p[0] != q[0]:
            return p if p[0] < q[0] else q
        return (p[0], p[1] + q[1])

    n = len(a)
    t = [None] * n + [(x, 1) for x in a]
    for p in range(n - 1, 0, -1):
        t[p] = merge(t[2 * p], t[2 * p + 1])
    out = []
    for kind, x, y in ops:
        if kind == 'set':
            p = x + n
            t[p] = (y, 1)
            while p > 1:
                p //= 2
                t[p] = merge(t[2 * p], t[2 * p + 1])
        else:
            res = (float('inf'), 0)
            l, r = x + n, y + n
            while l < r:
                if l % 2:
                    res = merge(res, t[l])
                    l += 1
                if r % 2:
                    r -= 1
                    res = merge(res, t[r])
                l //= 2
                r //= 2
            out.append(res)
    return out`,
        time: '$O(n + q log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each pair describes a set of positions: its minimum and how many positions attain it. For two disjoint sets the minimum of the union is the smaller of the two minima, and the positions attaining it are those of the side with the smaller minimum, or of both sides on a tie. So the merge is exactly the summary of the union, which makes it associative and commutative. The count cannot be recovered from the minimum alone, which is why both are stored.' },
      ],
      tests: [
        { input: 'min_and_count([3, 1, 2, 1, 1], [["min", 0, 5], ["min", 0, 2], ["set", 1, 4], ["min", 0, 3]])', expected: '[(1, 3), (1, 1), (2, 1)]' },
        { input: 'min_and_count([5], [["min", 0, 1]])', expected: '[(5, 1)]' },
        { input: 'min_and_count([2, 2, 2], [["min", 0, 3], ["set", 1, 3], ["min", 0, 3], ["min", 1, 2]])', expected: '[(2, 3), (2, 2), (3, 1)]' },
      ],
    },
    {
      id: 'segment-trees/lis-with-gap', title: 'Longest increasing subsequence with a bounded step', level: 'medium', patterns: ['dp-1d', 'dp-subsequence'],
      statement: [{ t: 'p', text: 'Return the length of the longest **strictly increasing** subsequence of `nums` in which neighbouring elements differ by at most $k$.' }],
      examples: [
        { input: 'nums = [4, 2, 1, 4, 3, 4, 5, 8, 15], k = 3', output: '5', explanation: 'For example 1, 3, 4, 5, 8. The step 8 → 15 is too large.' },
        { input: 'nums = [1, 5], k = 1', output: '1' },
      ],
      constraints: ['$1 ≤ len(nums) ≤ 10⁵$', '$1 ≤ nums[i], k ≤ 10⁵$'],
      hints: [
        'Let `best[v]` be the length of the longest valid subsequence so far that ends with the value $v$.',
        'A new element $x$ extends the best subsequence ending in one of the values $x − k … x − 1$.',
        'That is a range maximum over **values**, followed by a point update at $x$.',
      ],
      bruteForce: {
        idea: 'Quadratic DP over positions: extend the best earlier element that is smaller by at most $k$.',
        code: `def length_of_lis(nums, k):
    dp = []
    for i, x in enumerate(nums):
        best = 0
        for j in range(i):
            if 0 < x - nums[j] <= k:
                best = max(best, dp[j])
        dp.append(best + 1)
    return max(dp)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Maximum tree indexed by value: `best[x] = 1 + max(best[x - k : x])`.',
        code: `def length_of_lis(nums, k):
    n = max(nums) + 1                  # one leaf per value 0..max
    t = [0] * (2 * n)
    answer = 0
    for x in nums:
        l, r, best = max(0, x - k) + n, x + n, 0
        while l < r:                   # maximum over the values x-k .. x-1
            if l % 2:
                best = max(best, t[l])
                l += 1
            if r % 2:
                r -= 1
                best = max(best, t[r])
            l //= 2
            r //= 2
        best += 1
        answer = max(answer, best)
        p = x + n
        while p >= 1 and t[p] < best:  # ancestors already >= best need no change
            t[p] = best
            p //= 2
    return answer`,
        time: '$O(n log V)$ for values up to $V$', space: '$O(V)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: before reading element $x$, leaf $v$ holds the length of the longest valid subsequence of the elements read so far that ends with the value $v$ (0 if none). A valid subsequence ending with this $x$ is $x$ alone or extends one ending with a value in $x − k … x − 1$, and only the ending value matters for the extension. So its length is one more than the maximum over that value range.' },
        { t: 'p', text: 'The leaf keeps the larger of its old and new values. The update loop stops early when a node already holds at least `best`: then all its ancestors, being maxima over larger intervals, do too. The patience method of the LIS chapter does not carry over, because "the smallest tail is always best" fails: a small tail may be too far below the next element.' },
      ],
      tests: [
        { input: 'length_of_lis([4, 2, 1, 4, 3, 4, 5, 8, 15], 3)', expected: '5' },
        { input: 'length_of_lis([7, 4, 5, 1, 8, 12, 4, 7], 5)', expected: '4' },
        { input: 'length_of_lis([1, 5], 1)', expected: '1' },
        { input: 'length_of_lis([3, 3, 3], 2)', expected: '1' },
      ],
    },
    {
      id: 'segment-trees/falling-squares', title: 'Falling squares', level: 'hard', patterns: ['intervals'],
      statement: [{ t: 'p', text: 'Squares fall one after another onto the $x$-axis. `positions[i] = [left, side]` is a square of the given side covering $left ≤ x < left + side$. It falls until it lands on the ground or on top of an earlier square that it overlaps in $x$ (touching edges do not hold it up). After each square, report the greatest height reached by any square so far.' }],
      examples: [
        { input: 'positions = [[1, 2], [2, 3], [6, 1]]', output: '[2, 5, 5]', explanation: 'The second square rests on the first: 2 + 3 = 5. The third lands on the ground.' },
        { input: 'positions = [[100, 100], [200, 100]]', output: '[100, 100]' },
      ],
      constraints: ['$1 ≤ len(positions) ≤ 1000$ (make it work for $10⁵$)', '$1 ≤ left ≤ 10⁸$', '$1 ≤ side ≤ 10⁶$'],
      hints: [
        'The new top is `side` plus the current maximum height over the square\'s range. Then the whole range gets that height.',
        'Range maximum plus range assignment. Coordinates are huge, but only $2n$ of them matter.',
        'The new height is at least everything it covers, so "assign" is the same as "raise to at least $h$". Such tags never need to be pushed down.',
      ],
      bruteForce: {
        idea: 'Compare each new square with all earlier ones.',
        code: `def falling_squares(positions):
    tops, out = [], []                  # tops[j] = height of the top of square j
    for i, (left, side) in enumerate(positions):
        base = 0
        for j in range(i):
            l2, s2 = positions[j]
            if left < l2 + s2 and l2 < left + side:
                base = max(base, tops[j])
        tops.append(base + side)
        out.append(max(tops))
    return out`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Compress the coordinates; maximum tree with permanent "raise to at least $h$" tags.',
        code: `def falling_squares(positions):
    xs = sorted({x for left, side in positions for x in (left, left + side)})
    rank = {x: i for i, x in enumerate(xs)}
    size = len(xs) - 1                  # leaf i is the stretch xs[i] .. xs[i + 1]
    best = [0] * (4 * size)             # max height inside the node
    whole = [0] * (4 * size)            # every point of the node is at least this high

    def raise_to(v, lo, hi, l, r, h):
        if r <= lo or hi <= l:
            return
        best[v] = max(best[v], h)
        if l <= lo and hi <= r:
            whole[v] = max(whole[v], h)
            return
        mid = (lo + hi) // 2
        raise_to(2 * v, lo, mid, l, r, h)
        raise_to(2 * v + 1, mid, hi, l, r, h)

    def top(v, lo, hi, l, r):
        if r <= lo or hi <= l:
            return 0
        if l <= lo and hi <= r:
            return best[v]
        mid = (lo + hi) // 2
        return max(whole[v], top(2 * v, lo, mid, l, r), top(2 * v + 1, mid, hi, l, r))

    out = []
    for left, side in positions:
        l, r = rank[left], rank[left + side]
        h = top(1, 0, size, l, r) + side
        raise_to(1, 0, size, l, r, h)
        out.append(best[1])
    return out`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction.** Let $H(x)$ be the height of the pile at $x$. A square over $[left, left + side)$ rests on the highest point below it, so its top is $h = side + max H$ over the range, and afterwards $H(x) = h$ there. Between two consecutive coordinates $H$ is constant, so one leaf per stretch is enough. Half-open stretches give the touching rule: a square ending at 200 and one starting at 200 share no leaf.' },
        { t: 'p', text: '**Tags without push-down.** Because $h$ is larger than every height in the range, assigning $h$ equals $H(x) = max(H(x), h)$, and such updates commute. Invariant: $H(x)$ is the maximum of `whole` over all nodes containing $x$, and `best[v]` is the maximum of the updates that reached some point of $v$ from $v$ or below. A query that stops at a contained node uses `best`, and at every partial node above it adds `whole`, the updates that covered all of that node. The nodes strictly above a contained node are exactly the partial ones on the path, so nothing is missed.' },
      ],
      tests: [
        { input: 'falling_squares([[1, 2], [2, 3], [6, 1]])', expected: '[2, 5, 5]' },
        { input: 'falling_squares([[100, 100], [200, 100]])', expected: '[100, 100]' },
        { input: 'falling_squares([[5, 1]])', expected: '[1]' },
        { input: 'falling_squares([[1, 5], [2, 2], [7, 5], [2, 1], [3, 6]])', expected: '[5, 7, 7, 8, 13]' },
      ],
    },
    {
      id: 'segment-trees/longest-repeating', title: 'Longest run of one letter, under edits', level: 'hard', patterns: ['divide-and-conquer'],
      statement: [{ t: 'p', text: 'You get a string `s`, a string `chars` and a list `indices` of the same length $q$. Edit $i$ replaces `s[indices[i]]` by `chars[i]`; edits accumulate. Return, after each edit, the length of the longest substring made of one repeated letter.' }],
      examples: [
        { input: 's = "babacc", chars = "bcb", indices = [1, 3, 3]', output: '[3, 3, 4]', explanation: 'bbbacc, bbbccc, bbbbcc.' },
        { input: 's = "abyzz", chars = "aa", indices = [2, 1]', output: '[2, 3]' },
      ],
      constraints: ['$1 ≤ len(s), q ≤ 10⁵$', 'lowercase letters'],
      hints: [
        'Rescanning costs $O(n)$ per edit. What summary of two halves gives the longest run of the whole?',
        'A run may cross the middle. You need the run that touches the left end and the run that touches the right end of each half.',
        'The prefix run of the whole extends into the right half only if the left half is entirely one run.',
      ],
      bruteForce: {
        idea: 'Apply the edit and scan the whole string.',
        code: `def longest_repeating(s, chars, indices):
    s, out = list(s), []
    for c, i in zip(chars, indices):
        s[i] = c
        best = run = 1
        for j in range(1, len(s)):
            run = run + 1 if s[j] == s[j - 1] else 1
            best = max(best, run)
        out.append(best)
    return out`,
        time: '$O(q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Each node stores the prefix run, the suffix run and the best run of its interval.',
        code: `def longest_repeating(s, chars, indices):
    s, n = list(s), len(s)
    pre, suf, best = [1] * (4 * n), [1] * (4 * n), [1] * (4 * n)

    def pull(v, lo, mid, hi):
        a, b = 2 * v, 2 * v + 1
        joined = s[mid - 1] == s[mid]          # does a run cross the middle?
        pre[v] = pre[a] + (pre[b] if joined and pre[a] == mid - lo else 0)
        suf[v] = suf[b] + (suf[a] if joined and suf[b] == hi - mid else 0)
        best[v] = max(best[a], best[b], suf[a] + pre[b] if joined else 0)

    def build(v, lo, hi):
        if hi - lo > 1:
            mid = (lo + hi) // 2
            build(2 * v, lo, mid)
            build(2 * v + 1, mid, hi)
            pull(v, lo, mid, hi)

    def update(v, lo, hi, i):
        if hi - lo > 1:
            mid = (lo + hi) // 2
            if i < mid:
                update(2 * v, lo, mid, i)
            else:
                update(2 * v + 1, mid, hi, i)
            pull(v, lo, mid, hi)

    build(1, 0, n)
    out = []
    for c, i in zip(chars, indices):
        s[i] = c
        update(1, 0, n, i)
        out.append(best[1])
    return out`,
        time: '$O(n + q log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The merge.** The longest run of an interval lies in the left half, in the right half, or crosses the middle. A crossing run exists only if the two letters at the middle are equal, and then it is the longest suffix run of the left joined to the longest prefix run of the right. The prefix run of the whole is the prefix run of the left, unless that fills the left half completely and continues across the middle; the suffix run is symmetric.' },
        { t: 'p', text: '**The update.** An edit at $i$ changes the comparison `s[mid - 1] == s[mid]` only at nodes whose interval contains both positions, so in particular contains $i$. All nodes containing $i$ are recomputed from the leaf up, and no other node can change. A leaf always has all three values 1, so nothing is written there.' },
      ],
      tests: [
        { input: 'longest_repeating("babacc", "bcb", [1, 3, 3])', expected: '[3, 3, 4]' },
        { input: 'longest_repeating("abyzz", "aa", [2, 1])', expected: '[2, 3]' },
        { input: 'longest_repeating("a", "ab", [0, 0])', expected: '[1, 1]' },
        { input: 'longest_repeating("aaaaa", "ba", [2, 2])', expected: '[2, 5]' },
      ],
    },
    {
      id: 'segment-trees/concert-tickets', title: 'Booking concert tickets in groups', level: 'interview', patterns: ['design', 'binary-search'],
      statement: [
        { t: 'p', text: 'A hall has $n$ rows of $m$ seats, numbered from 0. Seats in a row are always sold from left to right. Two kinds of requests arrive, each for $k$ people who accept only rows $0 … maxRow$:' },
        { t: 'list', items: [
          '`["gather", k, maxRow]`: all $k$ must sit side by side in one row. Choose the smallest row with enough room, sell the seats, and answer `[row, first seat]`. If no row fits, sell nothing and answer `[]`.',
          '`["scatter", k, maxRow]`: they may be split up. If rows $0 … maxRow$ have at least $k$ free seats in total, sell the smallest free (row, seat) pairs and answer `True`; otherwise sell nothing and answer `False`.',
        ] },
        { t: 'p', text: 'Write `run_show(n, m, ops)` returning all answers in order.' },
      ],
      examples: [
        { input: 'n = 2, m = 5, ops = [["gather", 4, 0], ["gather", 2, 0], ["scatter", 5, 1], ["scatter", 5, 1]]', output: '[[0, 0], [], True, False]', explanation: 'The scatter takes the last seat of row 0 and four seats of row 1. Then one seat is left.' },
      ],
      constraints: ['$1 ≤ n ≤ 5 · 10⁴$', '$1 ≤ m, k ≤ 10⁹$', '$0 ≤ maxRow < n$', '$1 ≤ len(ops) ≤ 5 · 10⁴$'],
      hints: [
        'Only the number of free seats per row matters. `gather` asks for the first row with `free >= k`; `scatter` asks for a prefix sum.',
        'Keep two values per node: the maximum and the sum of free seats. `gather` is a descent in the maximum.',
        '`scatter` fills rows from the front. A full row stays full: remember the first row that is not full, and each row is skipped once in total.',
      ],
      bruteForce: {
        idea: 'Keep free seats per row in a list and scan it for each request.',
        code: `def run_show(n, m, ops):
    free, out = [m] * n, []
    for kind, k, max_row in ops:
        if kind == 'gather':
            answer = []
            for row in range(max_row + 1):
                if free[row] >= k:
                    answer = [row, m - free[row]]
                    free[row] -= k
                    break
            out.append(answer)
        elif sum(free[:max_row + 1]) < k:
            out.append(False)
        else:
            row = 0
            while k > 0:
                taken = min(k, free[row])
                free[row] -= taken
                k -= taken
                row += 1
            out.append(True)
    return out`,
        time: '$O(q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One perfect tree with a maximum and a sum per node: descent for `gather`, prefix sum plus a moving first-open-row pointer for `scatter`.',
        code: `def run_show(n, m, ops):
    size = 1
    while size < n:
        size *= 2
    most = [0] * size + [m] * n + [0] * (size - n)
    total = most[:]
    for p in range(size - 1, 0, -1):
        most[p] = max(most[2 * p], most[2 * p + 1])
        total[p] = total[2 * p] + total[2 * p + 1]

    def sell(row, k):
        p = row + size
        most[p] -= k
        while p >= 1:
            total[p] -= k
            if p > 1:
                most[p // 2] = max(most[p], most[p ^ 1])   # p ^ 1 is the sibling
            p //= 2

    def prefix(r):                       # free seats in rows 0 .. r - 1
        p, s = r + size, 0
        while p > 1:
            if p % 2:
                s += total[p - 1]        # the left sibling lies inside the prefix
            p //= 2
        return s

    first_open, out = 0, []
    for kind, k, max_row in ops:
        if kind == 'gather':
            v = 1
            if most[1] >= k:
                while v < size:
                    v *= 2
                    if most[v] < k:
                        v += 1
            row = v - size
            if most[1] < k or row > max_row:
                out.append([])
            else:
                out.append([row, m - most[v]])
                sell(row, k)
        elif prefix(max_row) + total[max_row + size] < k:
            out.append(False)
        else:
            while k > 0:
                free = most[first_open + size]
                taken = min(k, free)
                if taken:
                    sell(first_open, taken)
                k -= taken
                if taken == free:
                    first_open += 1      # this row is full for ever
            out.append(True)
    return out`,
        time: '$O(n + q log n)$ in total', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**gather.** The descent finds the smallest row in the whole hall with at least $k$ free seats: if the left half has such a row, every row there comes before the right half. If that row is beyond `maxRow`, then no allowed row fits, because it is the smallest one that does. Its free seats are the last ones, so the group starts at seat $m − free$.' },
        { t: 'p', text: '**scatter.** The prefix sum decides whether there is room. The seats to sell are the smallest free pairs, which means filling rows in order starting with the first row that is not full. Rows never regain seats, so every row before `first_open` stays full and the pointer never moves back. The total room was checked, so the loop stays within rows $0 … maxRow$.' },
        { t: 'p', text: '**Cost.** Each pass of the `scatter` loop either finishes the request or completes a row. That is at most $n + q$ passes over the whole run, each $O(log n)$: an amortized argument on top of a worst-case structure. One request alone can still cost $O(n log n)$.' },
      ],
      tests: [
        { input: 'run_show(2, 5, [["gather", 4, 0], ["gather", 2, 0], ["scatter", 5, 1], ["scatter", 5, 1]])', expected: '[[0, 0], [], True, False]' },
        { input: 'run_show(1, 3, [["scatter", 3, 0], ["gather", 1, 0], ["scatter", 1, 0]])', expected: '[True, [], False]' },
        { input: 'run_show(3, 4, [["gather", 3, 2], ["gather", 3, 2], ["scatter", 3, 2], ["gather", 4, 2], ["gather", 3, 2]])', expected: '[[0, 0], [1, 0], True, [], [2, 1]]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'An iterative sum tree over 5 elements. What does this print?' }], code: `a = [4, 1, 3, 2, 5]
n = 5
t = [0] * n + a
for p in range(n - 1, 0, -1):
    t[p] = t[2 * p] + t[2 * p + 1]
l, r, pieces = 1 + n, 5 + n, []
while l < r:
    if l % 2:
        pieces.append(t[l])
        l += 1
    if r % 2:
        r -= 1
        pieces.append(t[r])
    l //= 2
    r //= 2
print(t[1], pieces)`, answer: '15 [4, 7]',
        why: '`t[5:10] = 4, 1, 3, 2, 5`, so `t[4] = t[8] + t[9] = 7`, `t[3] = t[6] + t[7] = 4`, `t[2] = 7 + 4 = 11`, `t[1] = 15`. The query starts at $l = 6$, $r = 10$: both even, halve to 3 and 5. Now $l = 3$ is odd: take `t[3] = 4`; $r = 5$ is odd: take `t[4] = 7`. Total $11 = 1 + 3 + 2 + 5$.' },
      { type: 'truefalse', id: 'kc-size', prompt: [{ t: 'p', text: 'For the recursive layout (root 1, children $2v$ and $2v + 1$, split at the middle), an array of length $2n$ always suffices because the tree has only $2n − 1$ nodes.' }], answer: false, why: 'The node count is right, but the indices have gaps when $n$ is not a power of two. For $n = 5$ the largest index is 15. The safe bound is $4n$.' },
      { type: 'mcq', id: 'kc-merge', prompt: [{ t: 'p', text: 'Which merge can be used directly in a segment tree node?' }], options: [
        { text: 'gcd of two numbers', correct: true, why: '$gcd(gcd(x, y), z) = gcd(x, gcd(y, z))$, and 0 is the identity.' },
        { text: 'average of two numbers', correct: false, why: 'Not associative: $avg(0, avg(0, 6)) = 1.5$ but $avg(avg(0, 0), 6) = 3$. Store (sum, count).' },
        { text: 'difference $x − y$', correct: false, why: 'Not associative: $(10 − 4) − 3 ≠ 10 − (4 − 3)$.' },
        { text: 'median of the two medians', correct: false, why: 'The median of a union is not determined by the two medians, so no such merge exists.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-visits', prompt: [{ t: 'p', text: 'Why does a range query visit only $O(log n)$ nodes, although it may branch into both children?' }], options: [
        { text: 'Only nodes cut by a border of the query branch, and each of the two borders cuts at most one node per level.', correct: true, why: 'So at most 2 nodes per level branch, giving at most 4 visited nodes on the next level.' },
        { text: 'The recursion always continues into only one child.', correct: false, why: 'It often continues into both, for example at the root for `1:7`.' },
        { text: 'The tree has only $O(log n)$ nodes.', correct: false, why: 'It has $2n − 1$ nodes; its **height** is $O(log n)$.' },
        { text: 'Each query is as cheap as a point update because it follows one path.', correct: false, why: 'A query generally follows two diverging paths, one for each border.' },
      ] },
      { type: 'mcq', id: 'mcq-lazy', prompt: [{ t: 'p', text: 'A range-add, range-sum lazy tree over 4 zeros executes `add(0, 4, 3)` and then `add(0, 2, 1)`. The author forgot the push-down in `add` (but recomputes the parent from the children). What does the root store afterwards?' }], options: [
        { text: '2', correct: true, why: 'The first call sets the root to 12 with tag 3 and leaves the children at 0. The second sets the left child to 2, then recomputes the root as $2 + 0 = 2$, losing the 12.' },
        { text: '14', correct: false, why: 'That is the correct value; it needs the push before the children are used.' },
        { text: '12', correct: false, why: 'The root is recomputed from its children after the second update, so it does change.' },
        { text: '8', correct: false, why: 'That would need the left child to know about the 3, which is exactly what the missing push prevents.' },
      ] },
      { type: 'complexity', id: 'cx-descent', prompt: [{ t: 'p', text: 'Finding the first index with a value $≥ x$ by binary searching on the prefix length and asking a maximum tree each time costs … compared with descending the tree?' }], options: [
        { text: '$O(log² n)$ against $O(log n)$', correct: true, why: 'There are $O(log n)$ probes of $O(log n)$ each; the descent reads one stored value per level.' },
        { text: '$O(log n)$ against $O(log n)$', correct: false, why: 'Each probe of the binary search is itself an $O(log n)$ query.' },
        { text: '$O(n log n)$ against $O(log n)$', correct: false, why: 'Binary search makes only $O(log n)$ probes, not $n$.' },
        { text: '$O(log² n)$ against $O(1)$', correct: false, why: 'The descent still has to walk down all $⌈log₂ n⌉$ levels.' },
      ] },
      { type: 'mcq', id: 'mcq-order', prompt: [{ t: 'p', text: 'In the iterative query, why does the code compute `right = op(t[r], right)` and not `op(right, t[r])`?' }], options: [
        { text: 'Pieces taken at the right border come from right to left, so each new one belongs in front.', correct: true, why: 'For non-commutative merges such as concatenation the order changes the result.' },
        { text: 'It is faster.', correct: false, why: 'The cost is the same; the point is order.' },
        { text: '`op` must always receive the larger value first.', correct: false, why: 'Values are irrelevant; positions decide the order.' },
        { text: 'It makes a difference only when $n$ is a power of two.', correct: false, why: 'The order matters for every $n$ whenever the merge is not commutative.' },
      ] },
      { type: 'mcq', id: 'mcq-choice', prompt: [{ t: 'p', text: 'All $10⁵$ range-increment updates come first, and then every element is printed once. What should you use?' }], options: [
        { text: 'A difference array', correct: true, why: '$O(1)$ per update and one prefix pass at the end. Nothing is interleaved, so no tree is needed.' },
        { text: 'A lazy segment tree', correct: false, why: 'Correct, but $O(log n)$ per update and far more code for no benefit.' },
        { text: 'Prefix sums rebuilt after every update', correct: false, why: '$O(n)$ per update.' },
        { text: 'A plain array with loops', correct: false, why: 'Each update may touch $n$ elements: $10¹⁰$ steps in the worst case.' },
      ] },
    ],
    conceptual: [
      { id: 'con-why-tree', question: 'Compare a plain array, prefix sums and a segment tree for interleaved point updates and range sums, and explain what property of the stored intervals makes the tree good at both.',
        modelAnswer: [{ t: 'p', text: 'A plain array updates in $O(1)$ and queries in $O(n)$; prefix sums query in $O(1)$ but an update at $i$ changes all prefixes after $i$, $O(n)$. The segment tree stores the intervals from repeated halving. Each element lies in one interval per level, so an update repairs $O(log n)$ values; and every range is a disjoint union of at most two intervals per level, so a query combines $O(log n)$ values. It also never subtracts, so it works for operations without an inverse.' }],
        rubric: ['Costs of all three.', 'Each element is in few stored intervals.', 'Each range is a union of few stored intervals.', 'No inverse needed.'] },
      { id: 'con-proof', question: 'Prove that a range query visits O(log n) nodes.',
        modelAnswer: [{ t: 'p', text: 'A visited node makes recursive calls only if it is partial: it meets the query but is not contained in it. Then $l$ or $r$ lies strictly inside its interval. Intervals of one level are disjoint, so each border is strictly inside at most one of them: at most 2 partial nodes per level. Every visited node other than the root is a child of a partial node, so at most 4 nodes are visited per level. With at most $⌈log₂ n⌉ + 1$ levels the total is $O(log n)$.' }],
        rubric: ['Only partial nodes recurse.', 'Partial means a border strictly inside.', 'At most 2 partial and so 4 visited per level.', 'Height is logarithmic.'] },
      { id: 'con-lazy', question: 'State the invariant of lazy propagation and use it to explain why both updates and queries must push down.',
        modelAnswer: [{ t: 'p', text: '`sum[v]` includes the node\'s own tag; `lazy[v]` is the amount owed to its children. So the true value of a node is its stored value plus the effect of the tags of its proper ancestors. An operation that goes below $v$ reads or recomputes stored values of descendants, which are exact only if no ancestor holds a tag. Pushing moves the tag to both children and preserves the invariant. A query that skips the push returns stale values; an update that skips it recomputes the parent from stale children and destroys a value that was correct.' }],
        rubric: ['Own tag already included.', 'True value = stored value plus ancestor tags.', 'Query without push: stale. Update without push: loses data.'] },
    ],
    codingExercises: [
      { id: 'ex-range-min', prompt: [{ t: 'p', text: 'Write a class `RangeMin(a)` with `update(i, x)` and `query(l, r)` (minimum of `a[l:r]`, `inf` for an empty range), using an iterative tree with $2n$ slots.' }],
        starterCode: `class RangeMin:
    def __init__(self, a):
        pass

    def update(self, i, x):
        pass

    def query(self, l, r):
        pass`,
        solution: `class RangeMin:
    def __init__(self, a):
        self.n = len(a)
        self.t = [float('inf')] * self.n + list(a)
        for p in range(self.n - 1, 0, -1):
            self.t[p] = min(self.t[2 * p], self.t[2 * p + 1])

    def update(self, i, x):
        p = i + self.n
        self.t[p] = x
        while p > 1:
            p //= 2
            self.t[p] = min(self.t[2 * p], self.t[2 * p + 1])

    def query(self, l, r):
        res = float('inf')
        l += self.n
        r += self.n
        while l < r:
            if l % 2:
                res = min(res, self.t[l])
                l += 1
            if r % 2:
                r -= 1
                res = min(res, self.t[r])
            l //= 2
            r //= 2
        return res`,
        tests: [
          { input: 'RangeMin([4, 2, 7]).query(0, 3)', expected: '2' },
          { input: 'RangeMin([4, 2, 7]).query(2, 3)', expected: '7' },
          { input: 'RangeMin([4, 2, 7]).query(1, 1)', expected: 'inf' },
          { input: '(lambda s: (s.update(1, 9), s.query(0, 3), s.query(1, 3)))(RangeMin([4, 2, 7]))', expected: '(None, 4, 7)' },
        ] },
      { id: 'ex-kth-one', prompt: [{ t: 'p', text: 'Write `josephus(n, k)`: people $1 … n$ stand in a circle, and every $k$-th person still standing is removed (start counting at person 1). Return the removal order. Use a tree of counts: find the $j$-th person still standing by descent and remove them, $O(n log n)$ in total.' }],
        starterCode: `def josephus(n, k):
    # your code here
    pass`,
        solution: `def josephus(n, k):
    size = 1
    while size < n:
        size *= 2
    t = [0] * size + [1] * n + [0] * (size - n)
    for p in range(size - 1, 0, -1):
        t[p] = t[2 * p] + t[2 * p + 1]
    order, j = [], 0                     # j = 0-based rank among those still standing
    for left in range(n, 0, -1):
        j = (j + k - 1) % left
        need, v = j + 1, 1
        while v < size:
            t[v] -= 1                    # the removed person is below v
            v *= 2
            if t[v] < need:
                need -= t[v]
                v += 1
        t[v] = 0
        order.append(v - size + 1)
    return order`,
        tests: [
          { input: 'josephus(7, 3)', expected: '[3, 6, 2, 7, 5, 1, 4]' },
          { input: 'josephus(1, 5)', expected: '[1]' },
          { input: 'josephus(5, 1)', expected: '[1, 2, 3, 4, 5]' },
          { input: 'josephus(6, 10)', expected: '[4, 3, 6, 1, 5, 2]' },
        ] },
      { id: 'ex-calendar', prompt: [{ t: 'p', text: 'Write `max_overlap(bookings)`: each booking `[start, end)` is added to a calendar; after each one, record the largest number of bookings that overlap at some moment. Compress the coordinates, add 1 on a range, and read the maximum at the root. (Each node can keep a permanent tag: its maximum is its tag plus the larger child maximum.)' }],
        starterCode: `def max_overlap(bookings):
    # your code here
    pass`,
        solution: `def max_overlap(bookings):
    xs = sorted({x for booking in bookings for x in booking})
    rank = {x: i for i, x in enumerate(xs)}
    size = len(xs) - 1
    tag, best = [0] * (4 * size), [0] * (4 * size)

    def add(v, lo, hi, l, r):
        if r <= lo or hi <= l:
            return
        if l <= lo and hi <= r:
            tag[v] += 1
            best[v] += 1
            return
        mid = (lo + hi) // 2
        add(2 * v, lo, mid, l, r)
        add(2 * v + 1, mid, hi, l, r)
        best[v] = tag[v] + max(best[2 * v], best[2 * v + 1])

    out = []
    for start, end in bookings:
        add(1, 0, size, rank[start], rank[end])
        out.append(best[1])
    return out`,
        tests: [
          { input: 'max_overlap([[10, 20], [50, 60], [10, 40], [5, 15], [5, 10], [25, 55]])', expected: '[1, 1, 2, 3, 3, 3]' },
          { input: 'max_overlap([[0, 5], [5, 10]])', expected: '[1, 1]' },
          { input: 'max_overlap([[1, 1000000000], [2, 3], [2, 4]])', expected: '[1, 2, 3]' },
        ] },
    ],
    masteryChallenge: {
      id: 'segment-trees/union-area', title: 'Area of the union of rectangles', level: 'interview', patterns: ['intervals', 'sorting'],
      statement: [
        { t: 'p', text: 'Each rectangle is `[x1, y1, x2, y2]` with $x1 < x2$ and $y1 < y2$, sides parallel to the axes. Return the area covered by at least one rectangle. Aim for $O(n log n)$ and prove that your tree never needs a push-down.' },
      ],
      examples: [
        { input: 'rects = [[0, 0, 2, 2], [1, 0, 2, 3], [1, 0, 3, 1]]', output: '6' },
        { input: 'rects = [[0, 0, 1000000000, 1000000000]]', output: '1000000000000000000' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤$ coordinates $≤ 10⁹$'],
      hints: [
        'Move a vertical line from left to right. Between two consecutive $x$-events, which $y$-values are covered? The area gained is (covered length) × (distance moved).',
        'A left side adds its $y$-interval, a right side removes it. You need the total covered length after each event: compress the $y$-values, one leaf per stretch.',
        'In each node store how many current intervals cover it **completely** as one of their pieces. If that count is positive, the covered length is the node\'s full length; otherwise it is the sum of the children.',
      ],
      bruteForce: {
        idea: 'Compress both axes and mark every small cell covered by some rectangle.',
        code: `def union_area(rects):
    xs = sorted({x for r in rects for x in (r[0], r[2])})
    ys = sorted({y for r in rects for y in (r[1], r[3])})
    area = 0
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if any(x1 <= xs[i] and xs[i + 1] <= x2 and y1 <= ys[j] and ys[j + 1] <= y2
                   for x1, y1, x2, y2 in rects):
                area += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j])
    return area`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sweep over $x$ with a segment tree over $y$ that keeps the covered length at the root.',
        code: `def union_area(rects):
    ys = sorted({y for r in rects for y in (r[1], r[3])})
    rank = {y: i for i, y in enumerate(ys)}
    size = len(ys) - 1                     # leaf j is the stretch ys[j] .. ys[j + 1]
    count = [0] * (4 * size)               # intervals that have this node as a piece
    covered = [0] * (4 * size)             # covered length, counting only this subtree

    def add(v, lo, hi, l, r, d):
        if r <= lo or hi <= l:
            return
        if l <= lo and hi <= r:
            count[v] += d
        else:
            mid = (lo + hi) // 2
            add(2 * v, lo, mid, l, r, d)
            add(2 * v + 1, mid, hi, l, r, d)
        if count[v] > 0:
            covered[v] = ys[hi] - ys[lo]
        elif hi - lo == 1:
            covered[v] = 0
        else:
            covered[v] = covered[2 * v] + covered[2 * v + 1]

    events = []
    for x1, y1, x2, y2 in rects:
        events.append((x1, 1, rank[y1], rank[y2]))
        events.append((x2, -1, rank[y1], rank[y2]))
    events.sort()
    area, last_x = 0, 0
    for x, d, l, r in events:
        area += covered[1] * (x - last_x)
        last_x = x
        add(1, 0, size, l, r, d)
    return area`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The sweep.** Between consecutive event positions the set of rectangles crossed by the vertical line does not change, so neither does the set of covered $y$-values. The union restricted to that strip is (covered length) × (width), and the strips partition the plane. Events at the same $x$ are separated by width 0, so their order does not matter for the area. (Sorting puts $−1$ before $+1$; a count can still never go negative, because every rectangle has $x1 < x2$, so its own $+1$ comes first.)' },
        { t: 'p', text: '**The node invariant.** Every current interval is stored on its canonical pieces, and `count[v]` is the number of current intervals that have $v$ as a piece. `covered[v]` is the length within node $v$ covered by intervals stored at $v$ **or below it**. If `count[v] > 0`, some interval covers the whole node: full length. Otherwise only pieces below $v$ contribute, and they lie in the two disjoint children. An update recomputes exactly the nodes it visited, from the bottom up; no other count changed.' },
        { t: 'p', text: '**Why no push-down.** The pieces of an interval depend only on $(l, r)$, not on the state of the tree. So removing an interval visits the **same** pieces at which it was added and cancels it there exactly; we never need to remove part of a tag. And the only question asked is about the root, which has no ancestors, so no tag above can be missing. A query for the covered length of an arbitrary range would have to look at the ancestors as well.' },
        { t: 'p', text: '**Cost:** $2n$ events with $O(log n)$ visited nodes each, plus sorting.' },
      ],
      tests: [
        { input: 'union_area([[0, 0, 2, 2], [1, 0, 2, 3], [1, 0, 3, 1]])', expected: '6' },
        { input: 'union_area([[0, 0, 1000000000, 1000000000]])', expected: '1000000000000000000' },
        { input: 'union_area([[0, 0, 1, 1], [1, 1, 2, 2]])', expected: '2' },
        { input: 'union_area([[0, 0, 4, 4], [1, 1, 2, 2], [0, 0, 4, 4]])', expected: '16' },
        { input: 'union_area([[0, 0, 3, 1], [1, 0, 2, 5], [2, 4, 6, 5]])', expected: '11' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Segment tree:** the array halved again and again; every node stores the merged value of its interval. Update and query are both $O(log n)$; build is $Θ(n)$.',
      '**Why it works:** each element is in one interval per level (cheap updates), and every range is a disjoint union of at most two intervals per level (cheap queries). At most 4 visited nodes per level, because only nodes cut by $l$ or $r$ branch.',
      '**Layout:** recursive, children $2v$ and $2v + 1$, array of $4n$ (index 15 is used for $n = 5$). Iterative, leaves at $n + i$, exactly $2n$.',
      '**The merge must be associative** and should have an identity. Order may matter: keep the left piece on the left (two accumulators). If a merge is not associative, store more: (sum, count) for averages, (total, prefix, suffix, best) for the maximum subarray.',
      '**Lazy tags:** `sum[v]` includes its own tag; the tag is what the children are still owed. Push before touching the children, in updates **and** queries; recompute the parent afterwards.',
      '**Descent:** first position with a property, or the $k$-th item, in $O(log n)$ by looking at the left child at each level.',
      '**Huge positions:** compress coordinates offline, or create nodes on demand. Persistent trees copy one path per update.',
      '**Choose something simpler if you can:** prefix sums or a sparse table without updates, a Fenwick tree for sums, a difference array when all updates come first.',
    ],
    complexity: [
      { operation: 'build', worst: '$Θ(n)$', space: '$Θ(n)$', why: '$2n − 1$ nodes.' },
      { operation: 'point update, range query', worst: '$O(log n)$', space: '$O(1)$ iterative', why: 'One path; two border paths.' },
      { operation: 'range update (lazy)', worst: '$O(log n)$', space: '$Θ(n)$ tags', why: 'Stops at the canonical pieces.' },
      { operation: 'descent', worst: '$O(log n)$', space: '$O(1)$', why: 'One decision per level.' },
    ],
    templates: [
      { id: 'tpl-iter', title: 'Iterative tree (point update, range query)', code: `def build(a, op, e):
    n = len(a)
    t = [e] * n + list(a)
    for p in range(n - 1, 0, -1):
        t[p] = op(t[2 * p], t[2 * p + 1])
    return t

def update(t, n, op, i, x):
    p = i + n
    t[p] = x
    while p > 1:
        p //= 2
        t[p] = op(t[2 * p], t[2 * p + 1])

def query(t, n, op, e, l, r):        # a[l:r]
    left = right = e
    l, r = l + n, r + n
    while l < r:
        if l % 2:
            left = op(left, t[l])
            l += 1
        if r % 2:
            r -= 1
            right = op(t[r], right)
        l, r = l // 2, r // 2
    return op(left, right)` },
      { id: 'tpl-lazy', title: 'Lazy skeleton (range add, range max)', code: `class RangeAddMax:
    def __init__(self, n):
        self.n = n
        self.best, self.tag = [0] * (4 * n), [0] * (4 * n)

    def _apply(self, v, x):
        self.best[v] += x                # for sums: x * length
        self.tag[v] += x

    def _push(self, v):
        self._apply(2 * v, self.tag[v])
        self._apply(2 * v + 1, self.tag[v])
        self.tag[v] = 0

    def add(self, l, r, x, v=1, lo=0, hi=None):
        hi = self.n if hi is None else hi
        if r <= lo or hi <= l:
            return
        if l <= lo and hi <= r:
            return self._apply(v, x)
        mid = (lo + hi) // 2
        self._push(v)
        self.add(l, r, x, 2 * v, lo, mid)
        self.add(l, r, x, 2 * v + 1, mid, hi)
        self.best[v] = max(self.best[2 * v], self.best[2 * v + 1])

    def query(self, l, r, v=1, lo=0, hi=None):
        hi = self.n if hi is None else hi
        if r <= lo or hi <= l:
            return float('-inf')
        if l <= lo and hi <= r:
            return self.best[v]
        mid = (lo + hi) // 2
        self._push(v)
        return max(self.query(l, r, 2 * v, lo, mid), self.query(l, r, 2 * v + 1, mid, hi))` },
      { id: 'tpl-descent', title: 'Descent in a perfect tree', code: `def first_leaf(t, size, x):          # first i with a[i] >= x in a max tree
    if t[1] < x:
        return -1
    v = 1
    while v < size:
        v *= 2
        if t[v] < x:                 # nothing on the left
            v += 1
    return v - size` },
    ],
  },

  flashcards: [
    { id: 'fc-why', front: 'Why not prefix sums when updates and queries interleave?', back: 'A change at $i$ alters every prefix after $i$: $O(n)$ per update. They also need an inverse, so no min or max.' },
    { id: 'fc-visits', front: 'Why does a query visit $O(log n)$ nodes?', back: 'Only nodes cut strictly inside by $l$ or $r$ branch: at most 2 per level, so at most 4 visited per level.' },
    { id: 'fc-size', front: 'Array size for the recursive layout?', back: '$4n$: depth $≤ ⌈log₂ n⌉$, so indices $< 2 · 2^⌈log₂ n⌉ < 4n$. For $n = 5$ index 15 is used, so $2n$ fails.' },
    { id: 'fc-merge', front: 'What must the merge satisfy?', back: 'Associativity, plus an identity for empty ranges. Commutativity is not needed if pieces are merged in order.' },
    { id: 'fc-average', front: 'How do you support range averages?', back: 'Averaging averages is not associative. Store (sum, count), divide at the end.' },
    { id: 'fc-two-acc', front: 'Why two accumulators in the iterative query?', back: 'Pieces at the right border arrive from right to left. `right = op(t[r], right)` keeps array order.' },
    { id: 'fc-lazy', front: 'Invariant of lazy propagation?', back: '`sum[v]` includes its own tag; the tag is owed to the children. True value = stored value plus the effect of proper ancestors\' tags.' },
    { id: 'fc-push', front: 'When must you push down?', back: 'Before touching the children, in both update and query. Skipping it in an update destroys the parent\'s correct value.' },
    { id: 'fc-first', front: 'First index with `a[i] >= x` in $O(log n)$?', back: 'Maximum tree: go left if the left maximum is $≥ x$, otherwise right.' },
    { id: 'fc-area', front: 'Why does the union-area tree need no push-down?', back: 'An interval is removed at exactly the pieces where it was added, and only the root is queried.' },
  ],
};
