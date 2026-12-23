// Chapter 55 · Union-Find (Disjoint Set Union). Data only (schema v1).
// Builds on chapter 50 (graph-basics: components, reachability in O(n + m)) and chapter 14
// (amortized-analysis: totals over sequences). Contents: the disjoint-set ADT; quick-find and
// unbalanced quick-union with their Θ(n²) sequences (measured); union by size and by rank with the
// O(log n) height proof (tight); path compression and path halving; the α(n) bound as an
// [Advanced] statement; when union-find beats BFS/DFS (incremental connectivity, offline reversal of
// deletions, cycle detection as edges arrive) and when it does not; weighted (difference/ratio)
// union-find [Advanced], with parity union-find left to the bipartite chapter. Static diagrams only.

const A = (values, pointers) => ({ kind: 'array', values, ...(pointers ? { pointers } : {}) });
const T = (nodes, root, highlight = []) => ({ kind: 'tree', nodes, root, highlight });
const GR = (nodes, edges, extra = {}) => ({ kind: 'graph', nodes, edges, ...extra });

// Forests used in figures (children lists = nodes whose parent is this node).
const CHAIN = T([
  { id: '4', label: '4', children: ['3'] }, { id: '3', label: '3', children: ['2'] },
  { id: '2', label: '2', children: ['1'] }, { id: '1', label: '1', children: ['0'] }, { id: '0', label: '0' },
], '4', ['0']);
const FLAT = T([
  { id: '4', label: '4', children: ['0', '1', '2', '3'] }, { id: '0', label: '0' }, { id: '1', label: '1' }, { id: '2', label: '2' }, { id: '3', label: '3' },
], '4', ['0', '1', '2', '3']);
const BINOM8 = T([
  { id: '0', label: '0', children: ['4', '2', '1'] }, { id: '4', label: '4', children: ['6', '5'] }, { id: '2', label: '2', children: ['3'] },
  { id: '1', label: '1' }, { id: '6', label: '6', children: ['7'] }, { id: '5', label: '5' }, { id: '3', label: '3' }, { id: '7', label: '7' },
], '0', ['7']);
const EX_TREE = T([
  { id: '0', label: '0', children: ['1', '2'] }, { id: '1', label: '1' }, { id: '2', label: '2', children: ['3'] }, { id: '3', label: '3' },
], '0');

export default {
  schemaVersion: 1,
  id: 'union-find',

  // A — objectives
  objectives: [
    'Describe the **disjoint-set** ADT (`find`, `union`, `connected`, number of sets) and represent it as a **forest of parent pointers** with one root per set.',
    'Explain why **quick-find** and **unbalanced quick-union** cost $Θ(n²)$ on bad sequences, with concrete sequences and measurements.',
    'Implement **union by size** (or rank) and **prove** that every tree has height at most $⌊log₂ n⌋$, and that the bound is tight.',
    'Add **path compression** (or path halving), and state the $O(α(n))$ amortized bound for both heuristics together, knowing what it does and does not claim.',
    'Decide when union-find beats BFS/DFS: **edges arriving over time**, **offline** problems answered by reversing time, cycle detection while adding edges, grouping by equivalences; and know its limits (no deletions, no paths).',
    'Extend union-find with **weights on parent pointers** to maintain differences or ratios between elements [Advanced].',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'graph-basics': 'You need connected components and the $O(n + m)$ reachability search, which union-find is compared against, plus the habit of mapping labels (strings, coordinates) to integer ids with a dict.',
    'amortized-analysis': 'You need the idea of an **amortized** bound: a guarantee on the total cost of every sequence of operations, even when single operations are expensive. Path compression is the course\'s most famous example; this chapter proves the simpler $O(log n)$ worst-case bound and states the amortized one.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A school starts the year with every student alone. Each day the office hears "Ana and Ben are now in the same study group" and the groups merge. Between announcements, teachers ask "are Ana and Dev in the same group?" and "how many groups are there?". Nothing is ever split. Running a full graph search for every question repeats the same work over and over: with 2,000 students and 4,000 announcements, each followed by one question, searching afresh took **3.9 s**; the structure in this chapter answered the same questions in **0.035 s**.' },
    { t: 'p', text: 'The idea: each group elects a **representative**, and every student remembers someone in their group who is closer to the representative. "Same group?" becomes "same representative?". Merging two groups means one representative starts pointing at the other. Two small rules, merging the smaller group under the larger one and shortcutting the pointers whenever you follow them, make every operation practically constant time.' },
    { t: 'predict', prompt: 'Five elements 0 … 4 start in separate sets. After union(0, 1), union(2, 3), union(1, 3), how many sets are there?', accept: ['2'], numeric: true, placeholder: 'a count', explain: '**2**: ${0, 1, 2, 3}$ (the third union joins the sets of 1 and 3) and ${4}$. Each union of two **different** sets lowers the count by exactly one: $5 − 3 = 2$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'adt', title: 'The disjoint-set ADT and the parent forest', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **partition** of $0 … n − 1$ splits the elements into non-overlapping sets. The disjoint-set (union-find) structure maintains a partition under two operations:' },
        { t: 'list', items: [
          '`find(x)`: the **representative** of the set containing $x$. Any fixed member will do, as long as every member of the set returns the same one until the set changes. So `connected(a, b)` is `find(a) == find(b)`.',
          '`union(a, b)`: merge the sets of $a$ and $b$ (nothing happens if they are already one set). Usually it returns whether a merge happened, and a counter of sets drops by one when it does.',
        ] },
        { t: 'p', text: 'Sets only ever **merge**; nothing is split. That restriction is what makes the structure so fast, and it is also its main limitation (section D, "when").' },
        { t: 'p', text: '**The parent forest.** Store each set as a rooted tree in one array: `parent[x]` is the parent of $x$, and a root points to itself. `find(x)` follows parents to the root, which is the representative. `union(a, b)` finds both roots and, if they differ, makes one root the child of the other. This is not a binary tree and not a search tree: children are unordered, and a node may have any number of them. Only the parent pointers exist.' },
        { t: 'figure', diagram: EX_TREE, caption: 'One set ${0, 1, 2, 3}$ as a tree with root 0: `parent = [0, 0, 0, 2]`. `find(3)` walks $3 → 2 → 0$. The element 4 alone would be a second tree of one node with `parent[4] = 4`.' },
        { t: 'p', text: 'Being in the same set is an **equivalence relation** (reflexive, symmetric, transitive), and union-find maintains the smallest equivalence containing all the pairs announced so far. In graph terms: the sets are exactly the **connected components** of the graph whose edges are the union calls made so far.' },
      ],
    },
    {
      id: 'naive', title: 'Two naive versions and the sequences that break them', label: 'essential',
      blocks: [
        { t: 'p', text: '**Quick-find** (listing 1) stores the representative of every element directly: `label[x]`. `find` is $O(1)$, but `union` must relabel every member of one set, which means scanning all $n$ labels. The $n − 1$ unions `union(0, 1), union(1, 2), …` cost $Θ(n²)$ in total. Measured: 0.30 s, 1.17 s, 4.92 s for $n = 2000, 4000, 8000$, four times longer for twice the elements.' },
        { t: 'p', text: '**Quick-union** (listing 2) uses the parent forest but links the roots arbitrarily: `parent[find(a)] = find(b)`. Union is now cheap, but trees can become chains. The same sequence `union(i, i + 1)` links $0 → 1 → 2 → … → n − 1$: one tree of height $n − 1$, and `find(0)` walks every element. Calling `find` on every element then costs $0 + 1 + … + (n − 1) = Θ(n²)$: measured 0.14 s, 0.53 s, 2.12 s for the same three sizes.' },
        { t: 'figure', diagram: CHAIN, caption: 'Quick-union after `union(0, 1), union(1, 2), union(2, 3), union(3, 4)`: `parent = [1, 2, 3, 4, 4]`, a chain. `find(0)` takes 4 steps; with $n$ elements, $n − 1$.' },
        { t: 'p', text: 'Both failures have the same cause: the structure ignores **how big** the sets are. The fixes are the next two sections. With both of them, the same experiment took 0.0024 s, 0.0067 s and 0.0116 s.' },
      ],
    },
    {
      id: 'by-size', title: 'Union by size (or rank): height at most log₂ n', label: 'essential',
      blocks: [
        { t: 'p', text: '**Union by size:** keep `size[r]` for every root $r$ and always hang the root of the **smaller** tree under the root of the larger one (ties either way). `size` of the new root becomes the sum. This single rule bounds the height.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: with union by size, every node has depth at most ⌊log₂ n⌋', blocks: [
          { t: 'p', text: 'The depth of a node $x$ (number of parent steps to its root) changes only when the root of $x$\'s tree is hung under another root, and then it grows by exactly 1. That happens only when $x$\'s tree is the smaller one (or equal), so the merged tree has at least **twice** as many nodes as $x$\'s old tree. Start: $x$\'s tree has 1 node. After its depth has grown $d$ times, its tree has at least $2ᵈ$ nodes. A tree has at most $n$ nodes, so $2ᵈ ≤ n$ and $d ≤ log₂ n$; depth is an integer, so $d ≤ ⌊log₂ n⌋$. ∎' },
          { t: 'p', text: '**Consequence:** `find` takes $O(log n)$ steps in the worst case, and `union` (two finds plus $O(1)$) too. $m$ operations cost $O(m log n)$, with no amortization needed.' },
        ] },
        { t: 'p', text: '**The bound is tight.** Merge equal sizes repeatedly: $1 + 1$, then $2 + 2$, then $4 + 4$, … (listing 5). Each round, every node in the losing half gets one level deeper, so with $n = 2ᵏ$ the height is exactly $k$: measured 10 for $n = 2¹⁰$ and 16 for $n = 2¹⁶$. These trees are **binomial trees**. On random unions the trees are much flatter: 2n random unions gave heights 6, 7 and 9 for $n = 10⁴, 10⁵, 10⁶$ (against bounds of 13, 16 and 19).' },
        { t: 'figure', diagram: BINOM8, caption: 'The worst case for $n = 8$: after merging $1 + 1$, $2 + 2$, $4 + 4$, node 7 has depth $3 = log₂ 8$. Each time 7 got deeper, its set doubled: 1 → 2 → 4 → 8.' },
        { t: 'p', text: '**Union by rank** is the same idea with a different bookkeeping number. `rank[r]` starts at 0; when two roots of equal rank are linked, the new root\'s rank grows by 1; otherwise the root of larger rank wins and ranks do not change (listing 4). Without compression, rank is exactly the height. By induction, a root of rank $r$ has at least $2ʳ$ nodes (two rank-$(r − 1)$ trees of at least $2ʳ⁻¹$ nodes each were linked to make it), so ranks are at most $log₂ n$. Rank needs only small numbers (never above $log₂ n$, so it fits in a byte); size has the bonus of answering "how big is this set?", which many problems want. Either gives the same bounds.' },
      ],
    },
    {
      id: 'compression', title: 'Path compression and path halving', label: 'essential',
      blocks: [
        { t: 'p', text: '`find(x)` walks a path $x → p₁ → p₂ → … → root$. Every node on that path has the same root, so we may as well remember it: **path compression** points every node on the path directly at the root (listing 3 does it in two passes: find the root, then re-walk and repoint). The next `find` from any of those nodes takes one step. Compression changes only parent pointers inside one tree, so it never changes which set anything is in.' },
        { t: 'figure', diagram: FLAT, caption: 'The chain of the previous figure after one `find(0)` with path compression: 0, 1, 2 and 3 now point straight at the root 4. The walk cost 4 steps once; the next `find` from any of them costs 1.' },
        { t: 'p', text: '**Path halving** (listing 4) is a one-pass alternative: while walking, set `parent[x] = parent[parent[x]]` and step to that grandparent. Each step makes the current node skip a level, so the path roughly halves with each find. It has the same asymptotic guarantees as full compression, needs no second pass and no recursion.' },
        { t: 'callout', tone: 'warning', title: 'Recursive compression and the recursion limit', blocks: [
          { t: 'p', text: 'The textbook one-liner `if parent[x] != x: parent[x] = find(parent[x])` recurses once per node on the path. With union by size the path is at most $log₂ n ≈ 20$ long, so it is fine. **Without** union by size, a chain of 1,000 elements already overflows Python\'s recursion limit on the very first long find (measured: 900 works, 1000 raises `RecursionError`). Use the iterative two-pass or halving version and you never have to think about it.' },
        ] },
        { t: 'p', text: '**With size and compression together**, finds are so short that measuring them is almost dull: over $10⁶$ random unions and $10⁶$ random finds (3 million `find` calls including the two inside each union), the average number of parent steps per call was **0.79**. The whole run took 5.7 s of interpreted Python, nearly all of it call overhead rather than walking.' },
      ],
    },
    {
      id: 'alpha', title: 'The α(n) bound: what it says and what it does not', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Theorem (Tarjan, 1975; stated without proof).** With union by rank (or size) **and** path compression (or halving), any sequence of $m$ operations on $n$ elements costs $O(m · α(n))$ time, where $α$ is the inverse of the Ackermann function. Per operation that is $O(α(n))$ **amortized**: individual finds can still take $Θ(log n)$ steps, but the total is bounded.' },
        { t: 'list', items: [
          '$α(n)$ grows unimaginably slowly. With the definition used in CLRS, $α(n) ≤ 4$ for every $n$ up to a number far larger than $10⁸⁰$, the estimated number of atoms in the observable universe. In practice, treat it as a constant at most 4, but write $O(α(n))$, not $O(1)$: it is not a constant in theory.',
          '**It is optimal.** Fredman and Saks (1989) proved that any union-find structure (in the cell-probe model) needs $Ω(α(n))$ amortized time per operation. Near-constant is the best possible, not merely the best known.',
          '**Each heuristic alone is weaker.** Union by size alone: $Θ(log n)$ worst case per find (section above, tight). Path compression alone with arbitrary linking: $O(log n)$ amortized per operation (Tarjan and van Leeuwen, 1984), not $α(n)$.',
          '**Rank after compression.** Compression does not update ranks, so `rank` stops being the exact height and is only an upper bound on it. The analysis needs exactly that property, which is why ranks are never decreased.',
          'A simpler, weaker statement with an elementary proof is $O(log* n)$ amortized (Hopcroft and Ullman, 1973), where $log* n$ is the number of times $log₂$ must be applied to get below 2 ($log* 2⁶⁵⁵³⁶ = 5$).',
        ] },
      ],
    },
    {
      id: 'when', title: 'When union-find beats BFS/DFS, and when it does not', label: 'essential',
      blocks: [
        { t: 'p', text: 'For one question about a fixed graph ("how many components?"), a BFS or DFS over adjacency lists is already $O(n + m)$, and union-find is $O((n + m) α(n))$: the same in practice, so pick whichever is easier to write. Union-find wins when the graph **changes** between questions:' },
        { t: 'list', items: [
          '**Incremental connectivity (online).** Edges arrive one by one with queries in between. Re-searching costs $O(n + m)$ per query; union-find costs $O(α(n))$ per edge or query. Measured, $n = 2000$, 4000 edges each followed by one query: 3.94 s against 0.035 s, same answers.',
          '**Cycle detection while adding undirected edges.** An edge $(u, v)$ closes a cycle exactly when $u$ and $v$ are already connected. This is the heart of Kruskal\'s minimum spanning tree algorithm ([Minimum Spanning Trees](#mst)) and of practice problem 2.',
          '**Offline problems: reverse time.** Deletions are what union-find cannot do. But if all operations are known in advance, process them **backwards**: start from the final graph, and each deletion becomes an insertion (listing 6). Similarly, queries with thresholds ("connected using only edges lighter than $L$?") can be sorted and answered while adding edges in order (the mastery challenge).',
          '**Grouping by equivalences.** "Accounts sharing an email belong to one person", "variables declared equal", "stones in the same row or column": the input is a list of pairs saying "same group". Union them and read off the groups (practice problems 3 and 6).',
        ] },
        { t: 'callout', tone: 'warning', title: 'What union-find cannot do', blocks: [
          { t: 'list', items: [
            '**Split a set or delete an edge** online. Fully dynamic connectivity exists (polylogarithmic amortized time) but is far more complex; in interviews, look for an offline reversal instead.',
            '**Report a path** between two connected elements: the parent trees are not the graph. Use BFS/DFS with parent pointers.',
            '**Directed reachability.** "Same set" is symmetric; $u → v$ reachability is not. Union-find on a directed graph answers the wrong question (it computes weakly connected components).',
            '**Distances.** It knows only "same component or not". (Weighted union-find, below, tracks a value per element, not path lengths.)',
          ] },
        ] },
      ],
    },
    {
      id: 'weighted', title: 'Weighted union-find: differences, ratios and parity', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Sometimes the pairs carry information: "$x − y = 3$", "$a / b = 2$", "$u$ and $v$ have different colours". Store on each parent pointer the relation between a node and its parent: `diff[x] = value(x) − value(parent[x])`. Then the relation between $x$ and its root is the **sum** of the diffs along the path, and two elements of the same set are related by `diff_to_root(a) − diff_to_root(b)`. Elements in different sets have no known relation.' },
        { t: 'list', items: [
          '**find with compression** must keep the diffs right: after the parent of $x$ has been compressed to point at the root, `diff[x] += diff[parent[x]]` makes $x$\'s diff relative to the root as well, and only then is `parent[x]` set to the root (listing 7).',
          '**union(a, b, d)** records $value(a) − value(b) = d$. If $a$ and $b$ are already in one set, the new fact is either consistent (`diff[a] − diff[b] == d`) or a contradiction. Otherwise, hang root $ra$ under root $rb$ with $diff[ra] = d − diff[a] + diff[b]$, which follows from $value(a) = diff[a] + value(ra)$ and $value(b) = diff[b] + value(rb)$.',
          '**Ratios** are the same with products instead of sums ($ratio[x] = value(x) / value(parent)$): practice problem 5, Evaluate Division.',
          '**Parity** is the same with XOR on bits: `parity[x]` = 1 if $x$ and its parent are on different sides. "$u$ and $v$ differ" is a union with $d = 1$, and a contradiction is an odd cycle. [Bipartite Graphs](#bipartite) builds the bipartiteness test on this.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([0, 0, 0, 2, 4, 4]), caption: '`parent` after `union(0, 1), union(2, 3), union(1, 3), union(4, 5)` with union by size (listing 3): roots 0 and 4 point to themselves; two sets ${0, 1, 2, 3}$ and ${4, 5}$. Static figures: there is no union-find visualizer in Stage 4\'s plan.' },
    { diagram: CHAIN, caption: 'Quick-union with arbitrary linking: `union(i, i + 1)` builds a chain of height $n − 1$.' },
    { diagram: FLAT, caption: 'The same chain after one `find(0)` with path compression: every node on the path now points at the root.' },
    { diagram: BINOM8, caption: 'The worst case for union by size, $n = 8$: height $3 = log₂ 8$, reached only by merging equal sizes at every round.' },
  ],

  // F — code
  code: [
    {
      id: 'quick-find', title: 'Quick-find: O(1) find, O(n) union',
      code: `class QuickFind:
    def __init__(self, n):
        self.label = list(range(n))       # label[x] = representative of x's set

    def find(self, x):
        return self.label[x]

    def union(self, a, b):
        la, lb = self.label[a], self.label[b]
        if la == lb:
            return False
        for i in range(len(self.label)):  # relabel the whole set of a: Θ(n)
            if self.label[i] == la:
                self.label[i] = lb
        return True

qf = QuickFind(5)
qf.union(0, 1)
qf.union(2, 3)
qf.union(1, 3)
print(qf.label)                        # [3, 3, 3, 3, 4]
print(qf.find(0) == qf.find(2))        # True`,
      walkthrough: [
        { lines: [3, 6], text: 'Every element stores its representative directly, so `find` is one array read.' },
        { lines: [8, 15], text: 'Merging must touch every member of one set, and finding them means scanning all $n$ labels. $n − 1$ unions cost $Θ(n²)$.' },
      ],
      tests: [
        { input: 'QuickFind(3).union(1, 1)', expected: 'False' },
        { input: 'QuickFind(1).find(0)', expected: '0' },
      ],
    },
    {
      id: 'quick-union', title: 'Quick-union without balancing (degenerates to a chain)',
      code: `class QuickUnion:
    def __init__(self, n):
        self.parent = list(range(n))      # a root is its own parent

    def find(self, x):
        while self.parent[x] != x:        # walk up to the root
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        self.parent[ra] = rb              # link ROOTS, never a and b themselves
        return True

qu = QuickUnion(5)
for i in range(4):
    qu.union(i, i + 1)
print(qu.parent)            # [1, 2, 3, 4, 4]
print(qu.find(0))           # 4`,
      walkthrough: [
        { lines: [5, 8], text: '`find` costs the depth of $x$. Nothing keeps depths small.' },
        { lines: [10, 15], text: 'Linking root to root keeps every element of both sets in the merged tree. Here the old tree always goes under the new singleton, building a chain.' },
        { lines: [19, 20], text: 'Height 4 with 5 elements: `find(0)` walks the entire set.' },
      ],
      tests: [
        { input: 'QuickUnion(2).union(0, 1)', expected: 'True' },
        { input: 'QuickUnion(4).find(3)', expected: '3' },
      ],
    },
    {
      id: 'dsu', title: 'Union by size + path compression (the standard implementation)',
      code: `class DSU:
    """Disjoint sets over 0..n-1: union by size + path compression."""
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n                # meaningful only at roots
        self.count = n                     # number of sets

    def find(self, x):
        root = x
        while self.parent[root] != root:   # pass 1: find the root
            root = self.parent[root]
        while self.parent[x] != root:      # pass 2: point the path at the root
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                   # already one set
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra                # make ra the larger root
        self.parent[rb] = ra               # smaller tree under the larger
        self.size[ra] += self.size[rb]
        self.count -= 1
        return True

    def connected(self, a, b):
        return self.find(a) == self.find(b)

d = DSU(6)
for a, b in [(0, 1), (2, 3), (1, 3), (4, 5)]:
    d.union(a, b)
print(d.count, d.connected(0, 2), d.connected(0, 4))   # 2 True False
print(d.size[d.find(0)], d.parent)                     # 4 [0, 0, 0, 2, 4, 4]`,
      walkthrough: [
        { lines: [8, 14], text: 'Two passes: locate the root, then re-walk and repoint each node. Line 13 is a simultaneous assignment: the right side (`root`, the old parent) is evaluated first, then `parent[x]` is set and $x$ steps to its old parent. Iterative, so no recursion limit.' },
        { lines: [16, 25], text: 'Find both roots; if equal there is nothing to do. Otherwise hang the smaller tree under the larger and update size and count. Only roots are ever linked, and only at a root is `size` kept up to date.' },
        { lines: [33, 33], text: 'After the unions, `parent[3]` is still 2: compression happens only along paths that `find` actually walks.' },
      ],
      tests: [
        { input: 'DSU(1).count', expected: '1' },
        { input: '(lambda d: (d.union(0, 1), d.union(1, 0), d.count))(DSU(3))', expected: '(True, False, 2)' },
        { input: '(lambda d: [d.union(i, i + 1) for i in range(4)] and (d.count, d.size[d.find(4)]))(DSU(5))', expected: '(1, 5)' },
      ],
    },
    {
      id: 'rank', title: 'Union by rank + path halving',
      code: `class DSURank:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n                # an upper bound on the height of each root's tree

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # path halving: skip a level
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra               # lower rank under higher rank
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1             # equal ranks: the height may grow by one
        return True

r = DSURank(4)
r.union(0, 1)
r.union(2, 3)
r.union(0, 2)
print(r.parent, r.rank)                    # [0, 0, 0, 2] [2, 0, 1, 0]
print(r.find(3), r.parent)                 # 0 [0, 0, 0, 0]`,
      walkthrough: [
        { lines: [6, 10], text: 'Halving: each visited node is repointed to its grandparent, and the walk jumps there. One pass, no recursion.' },
        { lines: [16, 20], text: 'Rank grows only when two equal ranks meet: a root of rank $r$ has at least $2ʳ$ nodes, so ranks never exceed $log₂ n$.' },
        { lines: [27, 28], text: '`find(3)` halves the path $3 → 2 → 0$: 3 now points at its grandparent 0. Rank of 0 stays 2 even though the height is now 1: after compression, rank is only an upper bound.' },
      ],
      tests: [
        { input: 'DSURank(2).union(0, 1)', expected: 'True' },
        { input: '(lambda r: (r.union(0, 1), r.rank))(DSURank(2))', expected: '(True, [1, 0])' },
      ],
    },
    {
      id: 'heights', title: 'Measuring heights: the log₂ n bound is tight',
      code: `def height(parent):
    def depth(x):
        d = 0
        while parent[x] != x:
            x, d = parent[x], d + 1
        return d
    return max(depth(x) for x in range(len(parent)))

def build(n, by_size):
    parent, size = list(range(n)), [1] * n
    def find(x):
        while parent[x] != x:              # no compression: we want to see the raw height
            x = parent[x]
        return x
    def union(a, b):
        ra, rb = find(a), find(b)
        if ra == rb:
            return
        if by_size and size[ra] < size[rb]:
            ra, rb = rb, ra
        parent[rb] = ra
        size[ra] += size[rb]
    return parent, union

parent, union = build(16, by_size=True)
step = 1
while step < 16:                           # merge equal sizes: 1+1, 2+2, 4+4, 8+8
    for i in range(0, 16, 2 * step):
        union(i, i + step)
    step *= 2
print(height(parent))                      # 4

parent, union = build(16, by_size=False)
for i in range(15):
    union(i + 1, i)                        # always link the big tree under a new node
print(height(parent))                      # 15`,
      walkthrough: [
        { lines: [9, 23], text: '`union` hangs `rb` under `ra`; with `by_size`, `ra` is the larger root. No compression, so the measured height is the one the theorem bounds.' },
        { lines: [25, 31], text: 'Pairing equal sizes is the worst case for union by size: every round deepens half of the nodes by one. $16 = 2⁴$ gives height exactly 4.' },
        { lines: [33, 36], text: 'Without the size rule, `union(i + 1, i)` puts the whole existing tree under the new singleton each time: height $n − 1 = 15$.' },
      ],
      tests: [
        { input: 'height([0, 0, 1, 2])', expected: '3' },
        { input: 'height([0])', expected: '0' },
      ],
    },
    {
      id: 'offline', title: 'Offline deletions: answer backwards, by insertions',
      code: `def components_after_deletions(n, edges, deletions):
    """edges are deleted in the order given by 'deletions' (indices into edges).
    Returns the number of components right after each deletion."""
    parent, size = list(range(n)), [1] * n
    count = n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        nonlocal count
        ra, rb = find(a), find(b)
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            count -= 1

    gone = set(deletions)
    for i, (a, b) in enumerate(edges):
        if i not in gone:
            union(a, b)                    # edges that survive every deletion
    answers = []
    for i in reversed(deletions):
        answers.append(count)              # the state right after edges[i] was deleted
        union(*edges[i])                   # step back in time: the edge reappears
    return answers[::-1]

edges = [(0, 1), (1, 2), (2, 3), (3, 0), (4, 5)]
print(components_after_deletions(6, edges, [0, 2, 4, 1]))   # [2, 3, 4, 5]`,
      walkthrough: [
        { lines: [23, 26], text: 'Build the **final** graph first: only the edges that are never deleted.' },
        { lines: [27, 31], text: 'Walk the deletions from last to first. Before re-adding edge $i$, the structure is exactly the graph right after edge $i$ was deleted, so record the count; then add it back. Union-find only ever merges, as it must.' },
        { lines: [34, 34], text: 'Deleting 0–1 leaves the 4-cycle connected (2 components); deleting 2–3 splits it (3); deleting 4–5 splits the pair (4); deleting 1–2 leaves 5.' },
      ],
      tests: [
        { input: 'components_after_deletions(2, [(0, 1)], [0])', expected: '[2]' },
        { input: 'components_after_deletions(3, [(0, 1), (1, 2)], [])', expected: '[]' },
        { input: 'components_after_deletions(3, [(0, 1), (1, 2), (0, 2)], [2, 0, 1])', expected: '[1, 2, 3]' },
      ],
    },
    {
      id: 'weighted', title: 'Weighted union-find: maintaining differences [Advanced]',
      code: `class WeightedDSU:
    """Records facts value(a) - value(b) = d and answers value(a) - value(b) when known."""
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.diff = [0] * n                # value(x) - value(parent[x])

    def find(self, x):
        if self.parent[x] == x:
            return x
        root = self.find(self.parent[x])   # depth <= log2 n thanks to union by size
        self.diff[x] += self.diff[self.parent[x]]   # parent's diff is now relative to root
        self.parent[x] = root
        return root

    def union(self, a, b, d):
        """value(a) - value(b) = d. Returns False if this contradicts earlier facts."""
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return self.diff[a] - self.diff[b] == d
        if self.size[ra] > self.size[rb]:  # keep "ra goes under rb", swapping the fact
            ra, rb, a, b, d = rb, ra, b, a, -d
        self.parent[ra] = rb
        self.diff[ra] = d - self.diff[a] + self.diff[b]
        self.size[rb] += self.size[ra]
        return True

    def difference(self, a, b):
        if self.find(a) != self.find(b):
            return None                    # no known relation
        return self.diff[a] - self.diff[b]

w = WeightedDSU(4)
print(w.union(0, 1, 3), w.union(1, 2, 5))    # True True
print(w.difference(0, 2), w.difference(2, 0), w.difference(0, 3))   # 8 -8 None
print(w.union(0, 2, 8), w.union(0, 2, 7))    # True False`,
      walkthrough: [
        { lines: [8, 14], text: 'Recursion first compresses the parent, so `diff[parent[x]]` is relative to the root; adding it makes `diff[x]` relative to the root too, and then the pointer moves. The order of lines 12 and 13 matters.' },
        { lines: [16, 26], text: 'Inside one set the fact is checked, not stored. Across sets, the formula for `diff[ra]` follows from writing both values relative to their roots. Swapping $a$ and $b$ negates $d$, so the larger tree can always become the parent.' },
        { lines: [34, 34], text: '$v₀ − v₁ = 3$ and $v₁ − v₂ = 5$ give $v₀ − v₂ = 8$; nothing links 3.' },
      ],
      tests: [
        { input: 'WeightedDSU(2).difference(0, 0)', expected: '0' },
        { input: '(lambda w: (w.union(0, 1, 2), w.union(2, 1, -1), w.difference(0, 2)))(WeightedDSU(3))', expected: '(True, True, 3)' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'quick-find: find / union', best: '$O(1)$ / $Θ(n)$', worst: '$O(1)$ / $Θ(n)$', space: '$Θ(n)$', why: 'The label is read directly; a union scans all $n$ labels to relabel one set.' },
      { operation: 'quick-union (no balancing): find', best: '$O(1)$', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Cost is the depth, and arbitrary linking can build a chain of height $n − 1$.' },
      { operation: 'union by size or rank: find / union', best: '$O(1)$', worst: '$O(log n)$', space: '$Θ(n)$', why: 'A node gets deeper only when its set at least doubles, so depth $≤ ⌊log₂ n⌋$; tight for binomial trees.' },
      { operation: 'size/rank + compression: $m$ operations', average: 'below 1 parent step per find measured', worst: '$O(m · α(n))$ total', space: '$Θ(n)$', why: 'Tarjan\'s amortized bound (stated, not proved here); a single find can still cost $Θ(log n)$.' },
      { operation: 'count components of a static graph', worst: '$O((n + m) α(n))$', space: '$Θ(n)$', why: 'One union per edge; compare BFS/DFS $O(n + m)$ with $Θ(n + m)$ space for lists.' },
      { operation: 'incremental connectivity, $q$ queries', worst: '$O((m + q) α(n))$ vs $O(q(n + m))$ by re-searching', space: '$Θ(n)$', why: 'Each edge is one union and each query two finds, instead of a full search per query.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Measured on the path sequence `union(i, i + 1)` for $n = 2000 / 4000 / 8000$: quick-find 0.30 / 1.17 / 4.92 s, quick-union finds 0.14 / 0.53 / 2.12 s, size + compression 0.0024 / 0.0067 / 0.0116 s. The $α(n)$ factor is invisible in measurements; the constant that matters in Python is the cost of a method call, so in hot loops inline `find` or use plain lists and local functions, as the practice solutions do.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Unions by size, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 3 on 6 elements with `union(0, 1)`, `union(2, 3)`, `union(1, 3)`, `union(4, 5)`, `union(5, 4)`. Show `parent`, `size` at the roots and `count` after each.' }],
      steps: [
        { text: '`union(0, 1)`: roots 0 and 1, sizes 1 and 1, tie: 1 goes under 0. `parent = [0, 0, 2, 3, 4, 5]`, size(0) = 2, count 5.', state: A([0, 0, 2, 3, 4, 5]) },
        { text: '`union(2, 3)`: 3 under 2. `parent = [0, 0, 2, 2, 4, 5]`, size(2) = 2, count 4.' },
        { text: '`union(1, 3)`: `find(1) = 0`, `find(3) = 2`; sizes 2 and 2, tie: 2 goes under 0. `parent = [0, 0, 0, 2, 4, 5]`, size(0) = 4, count 3. Element 3 has depth 2: its set doubled twice (1 → 2 → 4).', state: EX_TREE },
        { text: '`union(4, 5)`: 5 under 4, count 2. `union(5, 4)`: both finds return 4, already one set: returns `False`, count stays 2. Final `parent = [0, 0, 0, 2, 4, 4]`.', state: A([0, 0, 0, 2, 4, 4]) },
      ],
      takeaway: 'Only roots are linked; the count drops only when two different roots meet.',
    },
    {
      title: 'Path compression on a chain', level: 'easy',
      problem: [{ t: 'p', text: 'Quick-union left `parent = [1, 2, 3, 4, 4]` (a chain to root 4). Run the two-pass compressing `find(0)` of listing 3, then `find(1)`.' }],
      steps: [
        { text: 'Pass 1: $0 → 1 → 2 → 3 → 4$, root 4 (4 steps).', state: CHAIN },
        { text: 'Pass 2: `parent[0] = 4`, step to 1; `parent[1] = 4`, step to 2; `parent[2] = 4`, step to 3; `parent[3]` is already 4: stop. `parent = [4, 4, 4, 4, 4]`.', state: FLAT },
        { text: '`find(1)`: one step to 4, nothing left to compress. The expensive walk was paid once; every node it touched is now at depth 1.' },
      ],
      takeaway: 'A long find flattens the path it walks, so it cannot be repeated: that is the intuition behind the amortized bound.',
    },
    {
      title: 'Why a node\'s depth can grow only log₂ n times', level: 'medium',
      problem: [{ t: 'p', text: 'With union by size on $n = 8$, follow element 7 through the pairing sequence `union(0,1), union(2,3), union(4,5), union(6,7)`, then `union(0,2), union(4,6)`, then `union(0,4)`. Count its depth and the size of its set after each step that moves it.' }],
      steps: [
        { text: '`union(6, 7)`: tie, 7 goes under 6. Depth 1, set size 2 (was 1).' },
        { text: '`union(4, 6)`: roots 4 and 6, both size 2, tie: 6 goes under 4. Depth of 7 is now 2, set size 4.' },
        { text: '`union(0, 4)`: both size 4: 4 goes under 0. Depth 3, set size 8. The set doubled every time 7 got deeper; it cannot double a fourth time within 8 elements.', state: BINOM8 },
        { text: 'If instead a set of size 1 were merged into one of size 4, its member would get deeper but land in a set of 5 ≥ 2 · 1: still at least doubling. The size rule guarantees the doubling in every case, which is the whole proof.' },
      ],
      takeaway: 'Depth +1 ⇒ set size ×2 at least ⇒ depth ≤ log₂ n. Equal sizes at every round are the only way to reach the bound.',
    },
    {
      title: 'Deletions answered offline by reversing time', level: 'hard',
      problem: [{ t: 'p', text: 'Six vertices, edges `e0 = 0–1, e1 = 1–2, e2 = 2–3, e3 = 3–0, e4 = 4–5`, deleted in the order e0, e2, e4, e1. Report the number of components after each deletion, using only unions (listing 6).' }],
      steps: [
        { text: 'Final graph (after all four deletions): only e3 = 3–0 survives. Start: union(3, 0). Components ${0, 3}, {1}, {2}, {4}, {5}$: count 5.', state: GR(['0', '1', '2', '3', '4', '5'], [['3', '0']]) },
        { text: 'Backwards. Last deletion was e1: record **5**, then add e1 (1–2): count 4. Previous deletion e4: record **4**, add 4–5: count 3.' },
        { text: 'Previous e2: record **3**, add 2–3: joins ${1, 2}$ and ${0, 3}$, count 2. First deletion e0: record **2**, add 0–1: already connected, count stays 2.', state: GR(['0', '1', '2', '3', '4', '5'], [['3', '0'], ['1', '2'], ['4', '5'], ['2', '3']]) },
        { text: 'Recorded backwards: 5, 4, 3, 2; reversed: **[2, 3, 4, 5]**. Each answer is the count of the graph at that moment, but every operation the structure performed was a merge. Cost $O((m + k) α(n))$ for $k$ deletions, against a full search after each deletion.' },
      ],
      takeaway: 'If union-find needs to delete, check whether the whole input is known in advance: then run time backwards and deletions become unions.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Linking the elements instead of their roots', blocks: [
      { t: 'p', text: '`parent[a] = b` instead of `parent[find(a)] = find(b)` can **cut** $a$ out of its old set. Counterexample: `union(0, 1)` sets `parent[0] = 1`; then `union(0, 2)` sets `parent[0] = 2`, and 0 and 1 are no longer connected. Always link root to root.' },
    ] },
    { kind: 'mistake', title: 'Comparing parents instead of roots', blocks: [
      { t: 'p', text: '`parent[a] == parent[b]` is not "same set": with `parent = [0, 0, 0, 2]`, elements 1 and 3 are in one set but have parents 0 and 2. Compare `find(a) == find(b)`. Likewise, after all unions, count sets by counting roots (`parent[x] == x`) or keep `count`, not by counting distinct `parent` values.' },
    ] },
    { kind: 'mistake', title: 'Updating size on the wrong root, or decrementing count for no merge', blocks: [
      { t: 'p', text: 'After `parent[rb] = ra`, it is `size[ra]` that grows. And `count -= 1` belongs after the "already the same root?" check; decrementing on every call makes `union(0, 1), union(1, 0)` report $n − 2$ sets.' },
    ] },
    { kind: 'misconception', title: '"Union-find is O(1)"', blocks: [
      { t: 'p', text: 'With both heuristics it is $O(α(n))$ **amortized**: constant for all practical purposes, but neither worst-case per operation (one find can take $Θ(log n)$) nor a true constant. With only one heuristic it is $O(log n)$. Say "near-constant amortized, inverse Ackermann".' },
    ] },
    { kind: 'misconception', title: '"Union-find can replace BFS/DFS everywhere"', blocks: [
      { t: 'p', text: 'It cannot give paths or distances, cannot handle directed reachability, and cannot delete. For one static connectivity question both are $O(n + m)$-ish; use what is simpler. Its advantage is edges arriving between questions.' },
    ] },
    { kind: 'edge-case', title: 'Labels, coordinates and unknown n', blocks: [
      { t: 'list', items: [
        'Elements that are strings or coordinates: map them to ids with a dict on first sight, or use dict-based `parent` with `parent.setdefault(x, x)` inside `find`.',
        'Self-pairs `union(x, x)` must be harmless (they are: same root).',
        'Isolated elements are still sets: initialise all $n$, or a dict-based structure will miss them when counting.',
      ] },
    ] },
    { kind: 'edge-case', title: 'Recursive find without union by size', blocks: [
      { t: 'p', text: 'The recursive compressing find on an unbalanced chain recurses once per node: with 1,000 elements it already raises `RecursionError`. Either balance (depth ≤ 20 for $n ≤ 10⁶$) or write `find` iteratively.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying why union-find instead of a search', blocks: [
      { t: 'p', text: 'Say the reason: "edges arrive online and we query between them", "we only ever merge groups", or "we sort the edges/queries and add them in order". Then the cost: "union by size plus path compression, $O(α(n))$ amortized per operation, $O(n)$ space". If the interviewer asks about deleting, answer with the offline reversal or admit that union-find does not support it.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'union-find', note: 'Signals: merging groups, "are these connected?" between edge insertions, equivalences given as pairs, adding edges in sorted order, detecting the edge that closes a cycle.' },
    { pattern: 'dfs', note: 'The static alternative for components; also the tool for paths, which union-find cannot give ([Depth-First Search](#dfs)).' },
    { pattern: 'sorting', note: 'Offline threshold queries: sort edges and queries by weight and sweep, adding edges with unions (mastery challenge; Kruskal in [Minimum Spanning Trees](#mst)).' },
    { pattern: 'hash-counting', note: 'Map labels (emails, coordinates, variable names) to ids, then group members by root with a dict of lists.' },
    { pattern: 'matrix-traversal', note: 'Grids where land appears over time: each cell is an element, unions with its four neighbours (practice problem 4).' },
  ],

  // K — problems
  problems: [
    {
      id: 'union-find/count-components', title: 'Number of connected components', level: 'beginner', patterns: ['union-find', 'dfs'],
      statement: [{ t: 'p', text: 'Given $n$ vertices $0 … n − 1$ and a list of undirected `edges`, return the number of connected components.' }],
      examples: [
        { input: 'n = 5, edges = [[0, 1], [1, 2], [3, 4]]', output: '2' },
        { input: 'n = 5, edges = [[0, 1], [1, 2], [2, 3], [3, 4]]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 2000$', '$0 ≤ len(edges) ≤ 5000$', 'edges may repeat'],
      hints: [
        'Start with $n$ sets, one per vertex. What does each edge do to the number of sets?',
        'An edge between two different sets merges them: count drops by 1. An edge inside one set changes nothing.',
      ],
      bruteForce: {
        idea: 'Build adjacency lists and count how many searches are needed to cover every vertex.',
        code: `def count_components(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * n
    components = 0
    for s in range(n):
        if not seen[s]:
            components += 1
            seen[s] = True
            stack = [s]
            while stack:
                u = stack.pop()
                for v in adj[u]:
                    if not seen[v]:
                        seen[v] = True
                        stack.append(v)
    return components`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Union-find: start with $n$ and subtract one per successful union.',
        code: `def count_components(n, edges):
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    count = n
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            count -= 1
    return count`,
        time: '$O(n + m · α(n))$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: after processing a prefix of the edges, the sets are exactly the components of the graph made of that prefix, and `count` is their number. Adding an edge $a$–$b$ merges the components of $a$ and $b$ if they differ (count − 1) and changes nothing otherwise. After all edges, the sets are the components. Both solutions are linear in practice; union-find needs only $O(n)$ memory (no adjacency lists) and processes edges in a stream.' },
      ],
      tests: [
        { input: 'count_components(5, [[0, 1], [1, 2], [3, 4]])', expected: '2' },
        { input: 'count_components(5, [[0, 1], [1, 2], [2, 3], [3, 4]])', expected: '1' },
        { input: 'count_components(1, [])', expected: '1' },
        { input: 'count_components(4, [[0, 1], [1, 0], [2, 2]])', expected: '3' },
      ],
    },
    {
      id: 'union-find/redundant-connection', title: 'Redundant connection', level: 'easy', patterns: ['union-find'],
      statement: [{ t: 'p', text: 'A tree on vertices $1 … n$ had one extra edge added, giving $n$ edges. Return an edge whose removal leaves a tree; if several qualify, return the one that appears **last** in the input.' }],
      examples: [
        { input: 'edges = [[1, 2], [1, 3], [2, 3]]', output: '[2, 3]' },
        { input: 'edges = [[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]', output: '[1, 4]' },
      ],
      constraints: ['$3 ≤ n ≤ 1000$', 'no repeated edges', 'the graph is connected'],
      hints: [
        'Add the edges one by one. Which edge first creates a cycle?',
        'An edge creates a cycle exactly when its endpoints are already connected: a union-find query.',
        'Why is the first such edge also the last cycle edge in the input?',
      ],
      bruteForce: {
        idea: 'From the last edge backwards, remove it and test whether the remaining $n − 1$ edges connect all vertices.',
        code: `def find_redundant_connection(edges):
    n = len(edges)
    for skip in range(n - 1, -1, -1):
        adj = [[] for _ in range(n + 1)]
        for i, (a, b) in enumerate(edges):
            if i != skip:
                adj[a].append(b)
                adj[b].append(a)
        seen, stack = {1}, [1]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        if len(seen) == n:             # n - 1 edges connecting n vertices: a tree
            return edges[skip]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Union the edges in order; return the first edge whose endpoints already share a root.',
        code: `def find_redundant_connection(edges):
    parent = list(range(len(edges) + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            return [a, b]              # a and b were already connected: this edge closes the cycle
        parent[ra] = rb`,
        time: '$O(n · α(n))$ (here $O(n log n)$ without union by size)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A connected graph with $n$ vertices and $n$ edges has exactly one cycle, and removing an edge leaves a tree exactly when that edge is on the cycle. Processing edges in input order, the forest stays acyclic until the first edge whose endpoints are already connected: that edge closes the cycle, so all other cycle edges came before it, making it the **last** cycle edge in the input, which is the required answer. (The optimized code links without size for brevity; path halving alone already keeps it at $O(log n)$ amortized per operation.)' },
      ],
      tests: [
        { input: 'find_redundant_connection([[1, 2], [1, 3], [2, 3]])', expected: '[2, 3]' },
        { input: 'find_redundant_connection([[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]])', expected: '[1, 4]' },
        { input: 'find_redundant_connection([[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]])', expected: '[2, 5]' },
      ],
    },
    {
      id: 'union-find/accounts-merge', title: 'Accounts merge', level: 'medium', patterns: ['union-find', 'hash-counting'],
      statement: [{ t: 'p', text: 'Each account is `[name, email1, email2, …]`. Two accounts belong to the same person if they share an email (and then have the same name). Merge accounts transitively and return each person as `[name, *emails in sorted order]`. Return the list sorted (by name, then emails) so the answer is unique.' }],
      examples: [
        { input: 'accounts = [["John", "a@m", "b@m"], ["John", "c@m"], ["John", "b@m", "d@m"], ["Mary", "e@m"]]', output: '[["John", "a@m", "b@m", "d@m"], ["John", "c@m"], ["Mary", "e@m"]]' },
      ],
      constraints: ['$1 ≤ len(accounts) ≤ 1000$', '$2 ≤ len(account) ≤ 10$', 'emails are unique strings'],
      hints: [
        'Same person is an equivalence: shared email links two accounts, and it is transitive.',
        'Union account indices: for each email, remember the first account that had it; union later accounts with that one.',
        'Group emails by the root of their account, sort, prepend the name.',
      ],
      bruteForce: {
        idea: 'Graph of accounts with an edge when two accounts share an email (all pairs compared), then DFS components.',
        code: `def accounts_merge(accounts):
    k = len(accounts)
    sets = [set(acc[1:]) for acc in accounts]
    adj = [[j for j in range(k) if j != i and sets[i] & sets[j]] for i in range(k)]
    seen, result = [False] * k, []
    for s in range(k):
        if seen[s]:
            continue
        seen[s] = True
        stack, emails = [s], set()
        while stack:
            u = stack.pop()
            emails |= sets[u]
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    stack.append(v)
        result.append([accounts[s][0]] + sorted(emails))
    return sorted(result)`,
        time: '$O(k² · a)$ for $k$ accounts of up to $a$ emails', space: '$O(k²)$',
      },
      optimized: {
        idea: 'Union-find over account indices, using a dict email → first account index.',
        code: `def accounts_merge(accounts):
    parent = list(range(len(accounts)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    owner = {}                          # email -> first account index that listed it
    for i, acc in enumerate(accounts):
        for email in acc[1:]:
            if email in owner:
                parent[find(i)] = find(owner[email])
            else:
                owner[email] = i
    groups = {}
    for email, i in owner.items():
        groups.setdefault(find(i), []).append(email)
    return sorted([accounts[root][0]] + sorted(emails) for root, emails in groups.items())`,
        time: '$O(E log E)$ for $E$ emails in total (sorting dominates)', space: '$O(E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Two accounts must end up together exactly when a chain of shared emails connects them: the connected components of the "shares an email" graph. The optimized code adds, for each repeated email, an edge from the current account to the first account with that email; every pair of accounts sharing an email is then connected through that first account, so the components are the same as with all pairwise edges, but there are only $E$ unions instead of $k²$ comparisons. Each email is assigned to exactly one account (its first owner) and so to exactly one group.' },
      ],
      tests: [
        { input: 'accounts_merge([["John", "a@m", "b@m"], ["John", "c@m"], ["John", "b@m", "d@m"], ["Mary", "e@m"]])', expected: "[['John', 'a@m', 'b@m', 'd@m'], ['John', 'c@m'], ['Mary', 'e@m']]" },
        { input: 'accounts_merge([["A", "x"], ["A", "y"], ["A", "z", "x"], ["A", "y", "z"]])', expected: "[['A', 'x', 'y', 'z']]" },
        { input: 'accounts_merge([["B", "q"]])', expected: "[['B', 'q']]" },
      ],
    },
    {
      id: 'union-find/islands-ii', title: 'Number of islands II (land added over time)', level: 'medium', patterns: ['union-find', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'An $R × C$ grid starts as water. `positions[i] = [r, c]` turns cell $(r, c)$ into land (a position may repeat). After each addition, report the number of islands (groups of land connected up, down, left or right).' }],
      examples: [
        { input: 'R = 3, C = 3, positions = [[0, 0], [0, 1], [1, 2], [2, 1]]', output: '[1, 1, 2, 3]' },
        { input: 'R = 1, C = 3, positions = [[0, 0], [0, 2], [0, 1], [0, 1]]', output: '[1, 2, 1, 1]' },
      ],
      constraints: ['$1 ≤ R, C ≤ 10⁴$', '$1 ≤ len(positions) ≤ 10⁴$', '$R · C ≤ 10⁴$'],
      hints: [
        'A new land cell is a new island, then it may merge with up to four neighbouring islands.',
        'Each merge of two different islands lowers the count by one: union-find over cell ids $r · C + c$.',
        'A repeated position must not add an island again.',
      ],
      bruteForce: {
        idea: 'After each addition, count islands from scratch by flood fill.',
        code: `def num_islands2(R, C, positions):
    land, out = set(), []
    for r, c in positions:
        land.add((r, c))
        seen, islands = set(), 0
        for cell in land:
            if cell in seen:
                continue
            islands += 1
            seen.add(cell)
            stack = [cell]
            while stack:
                x, y = stack.pop()
                for nb in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if nb in land and nb not in seen:
                        seen.add(nb)
                        stack.append(nb)
        out.append(islands)
    return out`,
        time: '$O(k · RC)$ for $k$ additions', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Union-find over cell ids; each addition is one new set plus up to four unions.',
        code: `def num_islands2(R, C, positions):
    parent = {}
    size = {}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    count, out = 0, []
    for r, c in positions:
        cell = r * C + c
        if cell not in parent:
            parent[cell], size[cell] = cell, 1
            count += 1                       # a new island of one cell
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                nb = nr * C + nc
                if 0 <= nr < R and 0 <= nc < C and nb in parent:
                    ra, rb = find(cell), find(nb)
                    if ra != rb:
                        if size[ra] < size[rb]:
                            ra, rb = rb, ra
                        parent[rb] = ra
                        size[ra] += size[rb]
                        count -= 1           # two islands became one
        out.append(count)
    return out`,
        time: '$O(k · α(RC))$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: the sets are exactly the islands of the land added so far, and `count` is their number. A new cell is a new island (+1); each neighbouring island it touches is merged with it, and each merge of two distinct sets is $−1$. Neighbours already merged through an earlier union share a root and are not counted twice. The bounds check comes before the id is used, so $r · C + c$ never aliases a cell in another row (without it, $(0, −1)$ would map to $−1$ and $(1, −1)$ to cell $(0, C − 1)$). A repeated position is skipped entirely.' },
      ],
      tests: [
        { input: 'num_islands2(3, 3, [[0, 0], [0, 1], [1, 2], [2, 1]])', expected: '[1, 1, 2, 3]' },
        { input: 'num_islands2(1, 3, [[0, 0], [0, 2], [0, 1], [0, 1]])', expected: '[1, 2, 1, 1]' },
        { input: 'num_islands2(2, 2, [[0, 1], [1, 0], [0, 0], [1, 1]])', expected: '[1, 2, 1, 1]' },
        { input: 'num_islands2(2, 3, [[0, 2], [1, 0]])', expected: '[1, 2]' },
      ],
    },
    {
      id: 'union-find/evaluate-division', title: 'Evaluate division (ratio union-find)', level: 'hard', patterns: ['union-find', 'bfs'],
      statement: [{ t: 'p', text: '`equations[i] = [a, b]` with `values[i] = k` means $a / b = k$ ($k > 0$). For each query `[c, d]` return $c / d$ if it can be determined, else $−1.0$. Variables are strings; a variable not mentioned in any equation is unknown, even in $x / x$. (Tests round answers to 5 decimals.)' }],
      examples: [
        { input: 'equations = [["a", "b"], ["b", "c"]], values = [2.0, 3.0], queries = [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]]', output: '[6.0, 0.5, -1.0, 1.0, -1.0]' },
      ],
      constraints: ['$1 ≤ len(equations) ≤ 20$', '$1 ≤ len(queries) ≤ 20$', 'equations are consistent'],
      hints: [
        'Think of a graph: edge $a → b$ with weight $k$ and $b → a$ with weight $1/k$. A query multiplies weights along a path.',
        'Union-find alternative: store `ratio[x] = value(x) / value(parent(x))`. Then $value(x) / value(root)$ is the product along the path.',
        'Union $a$ and $b$ with $a / b = k$: if $ra$ goes under $rb$, $ratio[ra] = k · ratio[b] / ratio[a]$ (after compressing both).',
      ],
      bruteForce: {
        idea: 'Build the weighted graph and, for each query, search from $c$ multiplying weights until $d$ is reached.',
        code: `def calc_equation(equations, values, queries):
    graph = {}
    for (a, b), k in zip(equations, values):
        graph.setdefault(a, []).append((b, k))
        graph.setdefault(b, []).append((a, 1.0 / k))
    out = []
    for c, d in queries:
        if c not in graph or d not in graph:
            out.append(-1.0)
            continue
        seen, stack, answer = {c}, [(c, 1.0)], -1.0
        while stack:
            u, prod = stack.pop()       # prod = value(c) / value(u)
            if u == d:
                answer = prod
                break
            for v, k in graph[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append((v, prod * k))
        out.append(answer)
    return out`,
        time: '$O(q · (V + E))$', space: '$O(V + E)$',
      },
      optimized: {
        idea: 'Weighted union-find with multiplicative ratios to the parent, compressed during find.',
        code: `def calc_equation(equations, values, queries):
    parent, ratio = {}, {}              # ratio[x] = value(x) / value(parent[x])

    def find(x):
        if parent[x] != x:
            p = parent[x]
            root = find(p)
            ratio[x] *= ratio[p]        # now relative to the root
            parent[x] = root
        return parent[x]

    for (a, b), k in zip(equations, values):
        for v in (a, b):
            if v not in parent:
                parent[v], ratio[v] = v, 1.0
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb             # value(ra)/value(rb) = k * ratio[b] / ratio[a]
            ratio[ra] = k * ratio[b] / ratio[a]
    out = []
    for c, d in queries:
        if c not in parent or d not in parent or find(c) != find(d):
            out.append(-1.0)
        else:
            out.append(ratio[c] / ratio[d])
    return out`,
        time: '$O((E + q) log V)$ amortized (no union by size here)', space: '$O(V)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: $ratio[x] = value(x) / value(parent[x])$ for some assignment of values consistent with all equations so far. After `find(x)`, $x$ points at its root and $ratio[x] = value(x) / value(root)$, because the parent\'s ratio was made relative to the root first and ratios multiply along a path. For $a / b = k$ in different sets: $value(a) = ratio[a] · value(ra)$ and $value(b) = ratio[b] · value(rb)$, so $value(ra) / value(rb) = k · ratio[b] / ratio[a]$, which is what is stored. A query in one set is $value(c)/value(d) = ratio[c] / ratio[d]$; in different sets no equation relates them, so the answer is unknown. The DFS brute force multiplies the same factors along a path, so the two agree up to floating-point rounding. (Recursion depth stays tiny for 20 equations; add union by size for large inputs.)' },
      ],
      tests: [
        { input: '[round(x, 5) for x in calc_equation([["a", "b"], ["b", "c"]], [2.0, 3.0], [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]])]', expected: '[6.0, 0.5, -1.0, 1.0, -1.0]' },
        { input: '[round(x, 5) for x in calc_equation([["a", "b"], ["c", "d"]], [1.5, 2.0], [["a", "c"], ["d", "c"], ["b", "a"]])]', expected: '[-1.0, 0.5, 0.66667]' },
        { input: '[round(x, 5) for x in calc_equation([["x", "y"], ["z", "y"], ["z", "w"]], [4.0, 2.0, 0.5], [["x", "w"], ["w", "x"]])]', expected: '[1.0, 1.0]' },
      ],
    },
    {
      id: 'union-find/most-stones-removed', title: 'Most stones removed with the same row or column', level: 'interview', patterns: ['union-find', 'dfs'],
      statement: [{ t: 'p', text: 'Stones lie at distinct integer points `stones[i] = [x, y]`. A stone may be removed if another stone **still present** shares its row or its column. Return the maximum number of stones that can be removed.' }],
      examples: [
        { input: 'stones = [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1], [2, 2]]', output: '5' },
        { input: 'stones = [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]]', output: '3' },
        { input: 'stones = [[0, 0]]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$0 ≤ x, y ≤ 10⁴$', 'points distinct'],
      hints: [
        'Join two stones if they share a row or a column. What happens inside one connected component?',
        'Claim: a component of size $s$ can be reduced to exactly 1 stone, never to 0. So the answer is $n − (number of components)$.',
        'To avoid comparing all pairs, union **rows and columns** instead of stones: each stone unions its row $x$ with its column $y$ (kept apart, e.g. as `("r", x)` and `("c", y)`).',
      ],
      bruteForce: {
        idea: 'Compare all pairs of stones to build the graph, count components with DFS, return $n −$ components.',
        code: `def remove_stones(stones):
    n = len(stones)
    seen, components = [False] * n, 0
    for s in range(n):
        if seen[s]:
            continue
        components += 1
        seen[s] = True
        stack = [s]
        while stack:
            u = stack.pop()
            for v in range(n):
                if not seen[v] and (stones[u][0] == stones[v][0] or stones[u][1] == stones[v][1]):
                    seen[v] = True
                    stack.append(v)
    return n - components`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Union-find over rows and columns: each stone joins its row with its column; components = number of distinct roots among the used rows/columns.',
        code: `def remove_stones(stones):
    parent = {}

    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for x, y in stones:
        parent[find(('r', x))] = find(('c', y))   # the stone links its row and its column
    roots = {find(key) for key in parent}
    return len(stones) - len(roots)`,
        time: '$O(n · α(n))$ amortized (here $O(n log n)$ without size)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**At least 1 stone stays per component.** A removal needs a partner in the same row or column that stays, and that partner is in the same component; so the last stone of a component can never be removed. **Exactly 1 can stay.** Take a spanning tree of the component (e.g. a DFS tree) and remove stones in **postorder** (children before parents), leaving the root: when a stone is removed, its tree parent is still present and shares its row or column. So the answer is $n −$ (number of components).' },
        { t: 'p', text: '**Rows and columns instead of stones.** Two stones are in one component exactly when their rows/columns are connected through stones: a stone at $(x, y)$ is an edge between row node $x$ and column node $y$, and two stones sharing a row share an endpoint. So stone components correspond one-to-one to components of the row–column graph that contain an edge, and every row/column key in `parent` belongs to some stone. Tagging rows and columns keeps row 3 and column 3 apart.' },
      ],
      tests: [
        { input: 'remove_stones([[0, 0], [0, 1], [1, 0], [1, 2], [2, 1], [2, 2]])', expected: '5' },
        { input: 'remove_stones([[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]])', expected: '3' },
        { input: 'remove_stones([[0, 0]])', expected: '0' },
        { input: 'remove_stones([[0, 1], [1, 0]])', expected: '0' },
        { input: 'remove_stones([[3, 3], [3, 4], [4, 3]])', expected: '2' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'Union by size with ties putting the second root under the first; no compression. What does this print?' }], code: `parent, size = list(range(5)), [1] * 5
def find(x):
    while parent[x] != x:
        x = parent[x]
    return x
def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return
    if size[ra] < size[rb]:
        ra, rb = rb, ra
    parent[rb] = ra
    size[ra] += size[rb]
union(3, 4)
union(0, 3)
union(1, 2)
union(2, 0)
print(parent, size[find(4)])`, answer: '[3, 3, 1, 3, 3] 5',
        why: '4 under 3 (size 2); 0 is size 1, so 0 goes under 3 (size 3); 2 under 1 (size 2); `union(2, 0)`: roots 1 (size 2) and 3 (size 3), so 1 goes under 3, size 5.' },
      { type: 'truefalse', id: 'kc-height', prompt: [{ t: 'p', text: 'With union by size and no path compression, a set of 1000 elements can contain an element at depth 10.' }], answer: false, why: 'Depth $d$ requires a set of at least $2ᵈ$ elements: depth 10 needs 1024. The maximum depth is $⌊log₂ 1000⌋ = 9$.' },
      { type: 'mcq', id: 'kc-when', prompt: [{ t: 'p', text: 'Which task is union-find **not** suited for?' }], options: [
        { text: 'Finding the shortest path between two vertices', correct: true, why: 'It only knows whether two elements are in the same set; paths need BFS (or Dijkstra with weights).' },
        { text: 'Answering "connected?" while edges are being added', correct: false, why: 'That is its main use: $O(α(n))$ per edge or query.' },
        { text: 'Finding the edge that closes the first cycle as edges arrive', correct: false, why: 'An edge closes a cycle exactly when its endpoints already share a root.' },
        { text: 'Merging accounts that share an email', correct: false, why: 'Grouping by an equivalence given as pairs is union-find\'s home ground.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-link', prompt: [{ t: 'p', text: 'A student writes `union(a, b)` as `parent[a] = find(b)`. Starting from singletons, what goes wrong after `union(0, 1)` then `union(0, 2)`?' }], options: [
        { text: '0 is detached from 1: `find(0)` is 2 and `find(1)` is 1.', correct: true, why: 'The second call overwrites `parent[0]`; 1 was in 0\'s set only through that pointer\'s old value. Link `find(a)`, not $a$.' },
        { text: 'Nothing: all three end up connected.', correct: false, why: '`parent = [2, 1, 2]`: 1 is its own root, separate from 0 and 2.' },
        { text: 'An infinite loop in `find`.', correct: false, why: 'No cycle of parent pointers is created here.' },
        { text: '1 and 2 are connected but 0 is alone.', correct: false, why: '0 points at 2, so 0 and 2 are together; 1 is alone.' },
      ] },
      { type: 'complexity', id: 'cx-quickunion', prompt: [{ t: 'p', text: 'Quick-union with arbitrary linking (no size, no compression), after `union(i, i + 1)` for $i = 0 … n − 2$ (each time the old root goes under the new element). Total cost of then calling `find(x)` for every $x$:' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'The forest is a chain, so `find(x)` walks $n − 1 − x$ steps: $Σ = n(n − 1)/2$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That needs balanced heights, which arbitrary linking does not guarantee.' },
        { text: '$Θ(n · α(n))$', correct: false, why: 'That needs both union by size/rank and path compression.' },
        { text: '$Θ(n)$', correct: false, why: 'Without compression, every find repeats the walk.' },
      ] },
      { type: 'mcq', id: 'mcq-proof', prompt: [{ t: 'p', text: 'What is the key step in proving that union by size keeps every depth at most $log₂ n$?' }], options: [
        { text: 'A node gets deeper only when its set is merged into one at least as large, so its set at least doubles each time.', correct: true, why: 'So $d$ depth increases need $2ᵈ ≤ n$ elements.' },
        { text: 'Each union adds at most one level to the tallest tree.', correct: false, why: 'True but not enough: $n − 1$ unions could still add $n − 1$ levels.' },
        { text: 'Path compression flattens the trees.', correct: false, why: 'The bound holds without any compression.' },
        { text: 'Roots always have the most children.', correct: false, why: 'Not true and not relevant; depth is what matters.' },
      ] },
      { type: 'mcq', id: 'mcq-alpha', prompt: [{ t: 'p', text: 'Which statement about union by rank + path compression is correct?' }], options: [
        { text: 'Any $m$ operations take $O(m · α(n))$ total, though a single find can take $Θ(log n)$.', correct: true, why: 'The bound is amortized; individual operations are only bounded by the height, $O(log n)$.' },
        { text: 'Every single operation is worst-case $O(1)$.', correct: false, why: 'A find on a deep path (built by union by rank) costs its depth, up to $log₂ n$.' },
        { text: 'Every single operation is worst-case $O(α(n))$.', correct: false, why: 'The guarantee is on totals, not per operation.' },
        { text: 'Path compression alone already gives $O(α(n))$.', correct: false, why: 'Alone it gives $O(log n)$ amortized; the α bound needs both heuristics.' },
      ] },
      { type: 'mcq', id: 'mcq-offline', prompt: [{ t: 'p', text: 'You must report the number of components after each of $k$ edge **deletions**, all known in advance. Best approach?' }], options: [
        { text: 'Start from the graph after all deletions and add the deleted edges back in reverse order with union-find, recording counts.', correct: true, why: 'Reversing time turns deletions into unions: $O((m + k) α(n))$.' },
        { text: 'Union-find with a `split` operation.', correct: false, why: 'Union-find has no efficient split; that is the whole difficulty.' },
        { text: 'A BFS after each deletion; nothing faster exists.', correct: false, why: 'Correct but $O(k(n + m))$; the offline reversal is much faster.' },
        { text: 'Union-find on the original graph, decrementing sizes on deletion.', correct: false, why: 'Decrementing a size does not tell you whether the set split.' },
      ] },
    ],
    conceptual: [
      { id: 'con-log', question: 'Prove that union by size keeps every tree height at most ⌊log₂ n⌋, and show that the bound is attained.',
        modelAnswer: [{ t: 'p', text: 'A node\'s depth increases by one only when its root is linked under another root, which with union by size happens only if its tree is not larger than the other; the merged tree then has at least twice as many nodes as its old tree. Starting from 1 node, after $d$ increases its tree has at least $2ᵈ ≤ n$ nodes, so $d ≤ ⌊log₂ n⌋$. Attained: for $n = 2ᵏ$ merge equal sizes $1 + 1$, $2 + 2$, …, $2ᵏ⁻¹ + 2ᵏ⁻¹$: each round deepens the losing half by one, giving height $k$ (binomial trees).' }],
        rubric: ['Depth grows only when the set at least doubles.', '$2ᵈ ≤ n$ conclusion.', 'Tight example by pairing equal sizes.'] },
      { id: 'con-compress', question: 'What does path compression do, why does it never change the answer of any find, and what bound do the two heuristics give together?',
        modelAnswer: [{ t: 'p', text: 'After `find(x)` locates the root, every node on the path from $x$ is repointed directly to the root. Those nodes already had that root, so set membership, and hence every future `find` result, is unchanged; only depths shrink. Together with union by size or rank, any $m$ operations cost $O(m · α(n))$ (Tarjan), where $α$, the inverse Ackermann function, is at most 4 for any conceivable input; the bound is amortized and optimal (Fredman–Saks). Compression alone gives $O(log n)$ amortized; size alone $O(log n)$ worst case.' }],
        rubric: ['Repoint path to root; membership unchanged.', 'Amortized $O(α(n))$ with both.', 'Distinguishes amortized from worst case, and single heuristics.'] },
      { id: 'con-when', question: 'When would you choose union-find over BFS/DFS for connectivity, and when would you not?',
        modelAnswer: [{ t: 'p', text: 'Choose it when edges arrive over time with connectivity queries in between (incremental connectivity: $O(α(n))$ per operation instead of a full search per query), when detecting the edge that closes a cycle as edges are added (Kruskal), when grouping elements by equivalence pairs, and for offline problems that can be run backwards (deletions become insertions) or sorted (threshold queries). Do not choose it when you need paths or distances, directed reachability, or online deletions; for a single static question either works in linear time.' }],
        rubric: ['Incremental / online merges.', 'Offline reversal or sorting.', 'Limits: paths, directed, deletions.'] },
    ],
    codingExercises: [
      { id: 'ex-equations', prompt: [{ t: 'p', text: 'Satisfiability of equality equations: each string is `"a==b"` or `"a!=b"` with lowercase variable letters. Return whether all can hold at once. Union all equalities first, then check the inequalities.' }],
        starterCode: `def equations_possible(equations):
    # your code here
    pass`,
        solution: `def equations_possible(equations):
    parent = list(range(26))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for e in equations:
        if e[1] == '=':
            parent[find(ord(e[0]) - 97)] = find(ord(e[3]) - 97)
    return all(find(ord(e[0]) - 97) != find(ord(e[3]) - 97) for e in equations if e[1] == '!')`,
        tests: [
          { input: 'equations_possible(["a==b", "b!=a"])', expected: 'False' },
          { input: 'equations_possible(["b==a", "a==b"])', expected: 'True' },
          { input: 'equations_possible(["a==b", "b==c", "a==c"])', expected: 'True' },
          { input: 'equations_possible(["a==b", "b!=c", "c==a"])', expected: 'False' },
          { input: 'equations_possible(["a!=a"])', expected: 'False' },
        ] },
      { id: 'ex-largest', prompt: [{ t: 'p', text: 'Write `largest_after_each(n, pairs)`: start with $n$ singletons; after each union in `pairs`, record the size of the largest set. Use union by size; keep a running maximum.' }],
        starterCode: `def largest_after_each(n, pairs):
    # your code here
    pass`,
        solution: `def largest_after_each(n, pairs):
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    best, out = 1, []
    for a, b in pairs:
        ra, rb = find(a), find(b)
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            best = max(best, size[ra])   # sets only grow, so the maximum only grows
        out.append(best)
    return out`,
        tests: [
          { input: 'largest_after_each(5, [(0, 1), (2, 3), (1, 3), (0, 2)])', expected: '[2, 2, 4, 4]' },
          { input: 'largest_after_each(3, [(0, 0)])', expected: '[1]' },
          { input: 'largest_after_each(4, [(3, 2), (1, 0), (0, 2)])', expected: '[2, 2, 4]' },
        ] },
      { id: 'ex-make-connected', prompt: [{ t: 'p', text: 'Number of operations to make a network connected: $n$ computers, `connections` cables (pairs). One operation moves an existing cable to join any two computers. Return the minimum number of operations to connect everything, or $−1$ if impossible.' }],
        starterCode: `def make_connected(n, connections):
    # your code here
    pass`,
        solution: `def make_connected(n, connections):
    if len(connections) < n - 1:
        return -1                     # a connected graph needs at least n - 1 edges
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    components = n
    for a, b in connections:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            components -= 1
    return components - 1             # each move joins two components`,
        tests: [
          { input: 'make_connected(4, [[0, 1], [0, 2], [1, 2]])', expected: '1' },
          { input: 'make_connected(6, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3]])', expected: '2' },
          { input: 'make_connected(6, [[0, 1], [0, 2], [0, 3], [1, 2]])', expected: '-1' },
          { input: 'make_connected(1, [])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'union-find/edge-limited-paths', title: 'Edge-length-limited paths (offline queries)', level: 'interview', patterns: ['union-find', 'sorting'],
      statement: [
        { t: 'p', text: 'An undirected graph on $n$ vertices has `edge_list[i] = [u, v, dist]` (parallel edges allowed). For each query `[p, q, limit]`, decide whether there is a path from $p$ to $q$ using only edges with `dist` **strictly less than** `limit`. Return a list of booleans in query order. Aim for $O((m + Q) log(m + Q))$ and prove the method.' },
      ],
      examples: [
        { input: 'n = 3, edge_list = [[0, 1, 2], [1, 2, 4], [2, 0, 8], [1, 0, 16]], queries = [[0, 1, 2], [0, 2, 5]]', output: '[False, True]', explanation: 'No edge to 1 is shorter than 2; 0–1 (2) and 1–2 (4) are both shorter than 5.' },
        { input: 'n = 5, edge_list = [[0, 1, 10], [1, 2, 5], [2, 3, 9], [3, 4, 13]], queries = [[0, 4, 14], [1, 4, 13]]', output: '[True, False]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$1 ≤ m, Q ≤ 10⁵$', '$1 ≤ dist, limit ≤ 10⁹$'],
      hints: [
        'For one query, keep only edges below the limit and ask "connected?". Doing that per query costs $O(Q(n + m))$.',
        'The edge set allowed by a larger limit contains the set for a smaller limit. What order of queries lets you only ever add edges?',
        'Sort queries by limit (remembering their original indices) and edges by length; sweep, adding every edge shorter than the current limit, then answer with `find`.',
      ],
      bruteForce: {
        idea: 'For each query, BFS from $p$ over edges with `dist < limit`.',
        code: `from collections import deque

def distance_limited_paths_exist(n, edge_list, queries):
    adj = [[] for _ in range(n)]
    for u, v, d in edge_list:
        adj[u].append((v, d))
        adj[v].append((u, d))
    out = []
    for p, q, limit in queries:
        seen, queue = {p}, deque([p])
        while queue:
            u = queue.popleft()
            for v, d in adj[u]:
                if d < limit and v not in seen:
                    seen.add(v)
                    queue.append(v)
        out.append(q in seen)
    return out`,
        time: '$O(Q · (n + m))$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Offline sweep: edges and queries both sorted by length; add edges below each limit with union-find; answer in sorted order, store by original index.',
        code: `def distance_limited_paths_exist(n, edge_list, queries):
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    edges = sorted(edge_list, key=lambda e: e[2])
    order = sorted(range(len(queries)), key=lambda i: queries[i][2])
    answer = [False] * len(queries)
    j = 0
    for i in order:
        p, q, limit = queries[i]
        while j < len(edges) and edges[j][2] < limit:   # add every edge shorter than limit
            ra, rb = find(edges[j][0]), find(edges[j][1])
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]
            j += 1
        answer[i] = find(p) == find(q)
    return answer`,
        time: '$O(m log m + Q log Q + (m + Q) α(n))$', space: '$O(n + m + Q)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Monotonicity.** Let $Gₗ$ be the graph of edges shorter than $L$. If $L ≤ L′$ then $Gₗ ⊆ Gₗ′$, so processing queries in increasing limit only ever **adds** edges: exactly what union-find supports.' },
        { t: 'p', text: '**Invariant.** When query $i$ (limit $L$) is answered, the edges added so far are exactly those with `dist < L`: all such edges come before index $j$ in sorted order and were added by the `while` loop (now or for an earlier, smaller limit), and no edge with `dist ≥ L` was added, since earlier limits were at most $L$ and the loop stops at the first edge not below the limit. So the sets are the components of $Gₗ$, and `find(p) == find(q)` is exactly "a path below the limit exists". Answers are written to the query\'s original index, so the output order is the input order. Strict `<` matters: an edge of length exactly `limit` is not allowed (first example).' },
      ],
      tests: [
        { input: 'distance_limited_paths_exist(3, [[0, 1, 2], [1, 2, 4], [2, 0, 8], [1, 0, 16]], [[0, 1, 2], [0, 2, 5]])', expected: '[False, True]' },
        { input: 'distance_limited_paths_exist(5, [[0, 1, 10], [1, 2, 5], [2, 3, 9], [3, 4, 13]], [[0, 4, 14], [1, 4, 13]])', expected: '[True, False]' },
        { input: 'distance_limited_paths_exist(2, [], [[0, 1, 5], [1, 1, 1]])', expected: '[False, True]' },
        { input: 'distance_limited_paths_exist(3, [[0, 1, 3], [1, 2, 3]], [[0, 2, 4], [0, 2, 3], [2, 0, 100]])', expected: '[True, False, True]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**ADT:** partition of $0 … n − 1$ under `find` (representative), `union` (merge), `connected`, count. Sets only merge. Sets = components of the graph of unions so far.',
      '**Parent forest:** `parent[x]`, roots point to themselves; always link **roots** (`parent[find(a)] = find(b)`), compare `find`s, never parents.',
      '**Naive:** quick-find $Θ(n)$ per union; quick-union chains, $Θ(n)$ per find. Path sequence $n = 8000$: 4.92 s / 2.12 s vs 0.0116 s with both fixes.',
      '**Union by size/rank:** smaller under larger; depth grows only when the set doubles ⇒ height $≤ ⌊log₂ n⌋$, tight (binomial trees from equal-size merges).',
      '**Path compression / halving:** repoint the walked path at the root (or grandparents); iterative to avoid the recursion limit. Both heuristics: $O(m · α(n))$ total, amortized, optimal; $α(n) ≤ 4$ in practice.',
      '**Use it** for online merges and queries, the edge that closes a cycle, equivalence grouping, offline sweeps (sort by threshold) and reversed deletions. **Not** for paths, distances, directed reachability, online deletions.',
      '**Weighted:** store value(x) relative to parent (difference, ratio, parity); fix the weight before moving the pointer in `find`; check consistency inside one set.',
    ],
    complexity: [
      { operation: 'find / union, size + compression', worst: '$O(log n)$ each; $O(m · α(n))$ total', space: '$Θ(n)$', why: 'Height bound; Tarjan\'s amortized bound.' },
      { operation: 'quick-find union / quick-union find', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Relabel scan / chain walk.' },
      { operation: 'offline sweep with $Q$ queries', worst: '$O((m + Q) log(m + Q))$', space: '$O(n + m + Q)$', why: 'Sorting dominates; unions are near-constant.' },
    ],
    templates: [
      { id: 'tpl-dsu', title: 'Union-find (size + halving)', code: `parent, size = list(range(n)), [1] * n

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return False
    if size[ra] < size[rb]:
        ra, rb = rb, ra
    parent[rb] = ra
    size[ra] += size[rb]
    return True` },
      { id: 'tpl-offline', title: 'Offline threshold sweep', code: `edges.sort(key=lambda e: e[2])
order = sorted(range(len(queries)), key=lambda i: queries[i][2])
j = 0
for i in order:
    p, q, limit = queries[i]
    while j < len(edges) and edges[j][2] < limit:
        union(edges[j][0], edges[j][1])
        j += 1
    answer[i] = find(p) == find(q)` },
    ],
  },

  flashcards: [
    { id: 'fc-adt', front: 'Union-find operations?', back: '`find(x)` (representative), `union(a, b)` (merge), `connected(a, b)` = equal finds; sets only merge.' },
    { id: 'fc-roots', front: 'What must `union` link?', back: 'The two **roots**, never the elements themselves.' },
    { id: 'fc-quickfind', front: 'Quick-find costs?', back: '`find` $O(1)$, `union` $Θ(n)$ (relabel scan).' },
    { id: 'fc-chain', front: 'Why does plain quick-union degrade?', back: 'Arbitrary linking can build a chain of height $n − 1$.' },
    { id: 'fc-size', front: 'Union by size height bound and why?', back: '$⌊log₂ n⌋$: a node gets deeper only when its set at least doubles.' },
    { id: 'fc-tight', front: 'When is the log₂ n height reached?', back: 'Merging equal sizes every round ($n = 2ᵏ$ gives height $k$).' },
    { id: 'fc-rank', front: 'Union by rank rule?', back: 'Lower rank under higher; equal ranks: +1 to the new root. Rank $r$ ⇒ at least $2ʳ$ nodes.' },
    { id: 'fc-compress', front: 'Path compression?', back: 'After finding the root, point every node on the path at it (halving: point at the grandparent).' },
    { id: 'fc-alpha', front: 'Bound with both heuristics?', back: '$O(m · α(n))$ total, amortized; $α(n) ≤ 4$ in practice; optimal.' },
    { id: 'fc-cycle', front: 'Edge closes a cycle when?', back: 'Its endpoints already have the same root.' },
    { id: 'fc-delete', front: 'Deletions with union-find?', back: 'Not supported online; if known in advance, reverse time so they become unions.' },
    { id: 'fc-limits', front: 'What can union-find not answer?', back: 'Paths, distances, directed reachability.' },
    { id: 'fc-weighted', front: 'Weighted union-find?', back: 'Store value(x) relative to parent (difference/ratio/parity); update the weight before repointing in `find`.' },
  ],
};
