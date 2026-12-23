// Chapter 48 · Backtracking. Data only (schema v1).
// Chapter 10 (recursion) already taught the append-recurse-pop shape and solved "all subsets" as its
// interview problem; chapter 4 (memory-and-references) showed the `path[:]` aliasing bug. This chapter
// builds the technique on top: the state-space tree and its cost (nodes × work per node), the
// choose/explore/unchoose template, the three families (subsets 2ⁿ, combinations C(n, k),
// permutations n!), duplicates with a canonical-order proof, pruning with a safety argument and a
// counterexample (negatives), constraint placement (n-queens with chapter 41's r − c / r + c
// diagonals), Catalan-sized search (parentheses), grid word search with in-place marking, and
// [Advanced] ordering heuristics, memoization and meet in the middle. Static diagrams only.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const S = (values) => ({ kind: 'stack', values });

// Subset tree of [1, 2, 3] with "next index ≥ start" children: every node is a subset.
const SUBSET_TREE = {
  kind: 'tree', root: 'e',
  nodes: [
    { id: 'e', label: '∅', children: ['1', '2', '3'] },
    { id: '1', label: '1', children: ['12', '13'] },
    { id: '12', label: '12', children: ['123'] },
    { id: '123', label: '123' },
    { id: '13', label: '13' },
    { id: '2', label: '2', children: ['23'] },
    { id: '23', label: '23' },
    { id: '3', label: '3' },
  ],
};

// Permutation tree of [1, 2, 3]: 1 + 3 + 6 + 6 = 16 nodes, 6 leaves.
const PERM_TREE = {
  kind: 'tree', root: 'r',
  nodes: [
    { id: 'r', label: '·', children: ['p1', 'p2', 'p3'] },
    { id: 'p1', label: '1', children: ['p12', 'p13'] },
    { id: 'p2', label: '2', children: ['p21', 'p23'] },
    { id: 'p3', label: '3', children: ['p31', 'p32'] },
    { id: 'p12', label: '12', children: ['p123'] }, { id: 'p13', label: '13', children: ['p132'] },
    { id: 'p21', label: '21', children: ['p213'] }, { id: 'p23', label: '23', children: ['p231'] },
    { id: 'p31', label: '31', children: ['p312'] }, { id: 'p32', label: '32', children: ['p321'] },
    { id: 'p123', label: '123' }, { id: 'p132', label: '132' }, { id: 'p213', label: '213' },
    { id: 'p231', label: '231' }, { id: 'p312', label: '312' }, { id: 'p321', label: '321' },
  ],
  highlight: ['p123', 'p132', 'p213', 'p231', 'p312', 'p321'],
};

// Pruned parentheses tree for n = 2: every node can still be completed.
const PAREN_TREE = {
  kind: 'tree', root: 'z',
  nodes: [
    { id: 'z', label: '·', children: ['a'] },
    { id: 'a', label: '(', children: ['aa', 'ab'] },
    { id: 'aa', label: '((', children: ['aab'] },
    { id: 'aab', label: '(()', children: ['aabb'] },
    { id: 'aabb', label: '(())' },
    { id: 'ab', label: '()', children: ['aba'] },
    { id: 'aba', label: '()(', children: ['abab'] },
    { id: 'abab', label: '()()' },
  ],
  highlight: ['aabb', 'abab'],
};

export default {
  schemaVersion: 1,
  id: 'backtracking',

  // A — objectives
  objectives: [
    'Model a search as a **state-space tree** (node = partial solution, edge = one choice) and estimate its cost as **number of nodes × work per node**.',
    'Write any backtracking search from the **choose / explore / unchoose** template, and keep the shared state correct on the way back up (copy when recording, undo every change).',
    'Generate **subsets** ($2ⁿ$), **combinations** ($C(n, k)$) and **permutations** ($n!$) and justify each bound, including why $Θ(n · n!)$ is optimal for listing permutations.',
    'Remove **duplicate** results from inputs with repeated values by sorting and skipping equal siblings, and prove that every distinct result is produced exactly once.',
    'Add **pruning** and argue it is safe (the cut subtree contains no solution), with a counterexample showing an unsafe prune (negative numbers).',
    'Solve constraint problems (n-queens, Sudoku, parentheses, grid word search) with $O(1)$ conflict checks, and say honestly when the result is still exponential.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    recursion: 'You need the choose / recurse / undo template from that chapter (its "all subsets" interview problem), the rule "record `path[:]`, never `path`", strong induction to prove a recursive function correct, and the cost model "time ≈ number of calls × work per call, stack space = maximum depth".',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are in a maze with no map. At each junction you pick a corridor and walk on. If you hit a dead end, you walk **back to the last junction** and try a corridor you have not tried yet. If every corridor from a junction fails, you walk back further. You never repeat a corridor from the same junction, and you never need a map, only the trail of choices that brought you here. That is **backtracking**: build a solution one choice at a time, and undo the latest choice the moment it cannot lead anywhere.' },
    { t: 'p', text: 'Many interview problems are this maze in disguise: "all subsets", "all permutations", "place 8 queens", "fill in a Sudoku", "every way to split a string into palindromes". The answers themselves are often exponential in number, so no trick makes them polynomial. What backtracking gives you is a **systematic** search that never misses an answer, never produces one twice, and stops exploring a branch as soon as it is doomed. For 10 queens on a $10 × 10$ board, checking all $10! = 3,628,800$ queen-per-row-and-column arrangements took **3.99 s** in CPython; backtracking, which abandons a row as soon as two queens attack, visited **35,539** partial boards in **0.075 s**.' },
    { t: 'predict', prompt: 'How many different orderings (permutations) does the list `[1, 2, 3, 4]` have?', accept: ['24'], numeric: true, placeholder: 'a count', explain: '**24** $= 4!$: 4 choices for the first position, then 3, then 2, then 1. Listing all of them is the permutation search of section D, and its tree has exactly $4!$ leaves.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'tree', title: 'The state-space tree and the template', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every backtracking algorithm searches a tree that is never stored. Its **nodes** are partial solutions (the choices made so far), its **edges** are single choices, and its **leaves** are either complete solutions or dead ends. The recursion walks this tree depth first: the call stack is the path from the root to the current node, so the memory needed is only the **depth**, even when the tree has millions of nodes.' },
        { t: 'figure', diagram: SUBSET_TREE, caption: 'Subsets of `[1, 2, 3]` as a tree. A child adds one element whose index is **larger** than every index already chosen, so each subset appears exactly once, in a fixed order. All 8 nodes are answers: $2³ = 8$ subsets.' },
        { t: 'p', text: 'Three questions define any backtracking search. **What is the state?** (the partial solution, plus anything needed to check it quickly). **What are the choices at a node?** (the ways to extend it). **When is a node complete, and when is it dead?** The code is then always the same shape (listing 1 is its first instance):' },
        { t: 'code', lang: 'text', code: `backtrack(state):
    if state is a complete solution:
        record a COPY of it            # the state keeps changing after this
        return                         # (or keep going, if longer solutions also count)
    for each choice available at state:
        if choice cannot lead to a solution:
            skip it                    # pruning
        CHOOSE:   apply the choice to state
        EXPLORE:  backtrack(state)
        UNCHOOSE: undo exactly what CHOOSE did`, caption: 'The choose / explore / unchoose template. The undo step restores the state to what it was before the choice, so the next sibling starts from the same node.' },
        { t: 'callout', tone: 'proof', title: 'Why the template visits every node exactly once', blocks: [
          { t: 'p', text: '**Claim:** if `backtrack(state)` is called with the state of node $v$, it visits every node of $v$\'s subtree exactly once and returns with the state restored to $v$. **Proof** by strong induction on the height of the subtree. A leaf returns at once, state untouched. Otherwise, for each child $c$ in turn: CHOOSE turns the state into $c$\'s state, the recursive call (by the induction hypothesis) visits $c$\'s subtree once and returns with $c$\'s state, and UNCHOOSE turns it back into $v$\'s state. So each child starts from the correct state, the subtrees are disjoint, and $v$ is restored at the end. ∎ The undo is not optional: without it, the second child starts from the first child\'s state.' },
        ] },
        { t: 'p', text: '**Cost model.** Time $=$ (number of nodes visited) × (work per node) + (cost of recording each solution). Space $=$ depth × (state per level) + the output. Pruning only ever **removes** nodes, so the unpruned tree size is always an upper bound, and the number of solutions is always a lower bound (each must be written down). Every estimate in this chapter comes from those two numbers.' },
      ],
    },
    {
      id: 'families', title: 'Subsets, combinations, permutations: three trees and their sizes', label: 'essential',
      blocks: [
        { t: 'p', text: 'Almost every enumeration problem is one of three trees, or a filtered version of one. Knowing their exact sizes tells you, before writing code, whether the input size is feasible.' },
        { t: 'table', head: ['family', 'choice at a node', 'answers', 'nodes in the tree', 'time to list all'], rows: [
          ['subsets of $n$', 'add any later index (or: include / exclude the next item)', '$2ⁿ$', '$2ⁿ$ (include/exclude tree: $2ⁿ⁺¹ − 1$)', '$Θ(n · 2ⁿ)$'],
          ['combinations, size $k$', 'add a later index while fewer than $k$ are chosen', '$C(n, k)$', '$≤ C(n, 0) + … + C(n, k)$', '$O(k · C(n, k))$ with pruning'],
          ['permutations of $n$', 'append any unused item', '$n!$', '$Σ n!/(n − d)!$ over depths $d$, $< e · n!$', '$Θ(n · n!)$'],
        ], caption: 'Sizes of the three basic trees. $n = 20$ gives $2²⁰ ≈ 10⁶$ subsets (fine); $n = 10$ gives $10! ≈ 3.6 × 10⁶$ permutations (fine); $n = 13$ gives $6.2 × 10⁹$ permutations (hopeless in Python).' },
        { t: 'callout', tone: 'proof', title: 'Counting the permutation tree', blocks: [
          { t: 'p', text: 'At depth $d$ a node is an ordered choice of $d$ distinct items: $n(n − 1)…(n − d + 1) = n!/(n − d)!$ nodes. Summing over $d = 0 … n$ and writing $j = n − d$: $Σ n!/j! = n! · (1/0! + 1/1! + … + 1/n!) < e · n!$, since $Σ 1/j! = e ≈ 2.718$. So the tree has fewer than $3 · n!$ nodes. Each node scans all $n$ items to find the unused ones, and each of the $n!$ leaves copies a path of length $n$, so the total is $Θ(n · n!)$. That is **optimal** for listing: the output itself has $n!$ lists of length $n$.' },
        ] },
        { t: 'p', text: '**Subsets.** With the "add a later index" tree (figure above) every node is a subset, so recording at every node gives all $2ⁿ$ with no wasted nodes. Copying each one costs its length, and the average length is $n/2$, so listing all subsets is $Θ(n · 2ⁿ)$, also optimal. Measured: all $2²⁰ = 1,048,576$ subsets of 20 items in **0.91 s**; all $9! = 362,880$ permutations in **1.04 s** (and $10!$ in 9.1 s, the factor 10 the formula predicts). `itertools.permutations`, written in C, lists $9!$ tuples in 0.078 s; use it when you need every permutation and no pruning.' },
        { t: 'callout', tone: 'proof', title: 'Combinations: pruning by counting what is left', blocks: [
          { t: 'p', text: 'To choose $k$ of the indices $0 … n − 1$, a node with $|path|$ chosen items still needs $need = k − |path|$ more, all from indices $≥ i$ if the next pick is $i$. Indices $i … n − 1$ number $n − i$, so the pick $i$ can lead to a solution **only if** $n − i ≥ need$, that is $i ≤ n − need$. Listing 2 stops its loop there. With this bound **every node lies on a path to a leaf** (each node can still be completed), so the tree has at most $k + 1$ nodes per answer, plus the root: $O(k · C(n, k))$ work including the copies.' },
        ] },
      ],
    },
    {
      id: 'state', title: 'Keeping shared state correct', label: 'essential',
      blocks: [
        { t: 'p', text: 'Backtracking code usually shares **one** mutable `path` (and helpers like a `used` array or a set of occupied columns) between all calls, because copying the state at every node would add a factor of the depth. Sharing has two rules:' },
        { t: 'list', ordered: true, items: [
          '**Record a copy.** `out.append(path)` stores a reference to the one list, which is empty again when the search ends: every recorded "answer" becomes `[]`. Write `out.append(path[:])` (or `tuple(path)`, or `"".join(path)`).',
          '**Undo every change, in reverse order.** If CHOOSE did `path.append(x)`, `used[i] = True` and `cols.add(c)`, UNCHOOSE does `cols.remove(c)`, `used[i] = False`, `path.pop()`. An early `return` between choose and unchoose skips the undo; put the return before CHOOSE or after UNCHOOSE.',
        ] },
        { t: 'p', text: '**The immutable alternative.** Pass the state as an argument that is rebuilt for each child: `go(i + 1, expr + "+" + s)`. Nothing needs undoing, because the caller\'s `expr` never changed. The cost is a new object per node (length up to the depth). It is the clearer choice when the state is a short string or a number, as in the mastery challenge; for lists, the shared-path version saves a factor of the depth.' },
        { t: 'callout', tone: 'counterexample', title: 'The aliasing bug in one line', blocks: [
          { t: 'code', code: `out, path = [], []
def go(i):
    if i == 2:
        out.append(path)       # BUG: the same list object every time
        return
    for x in 'ab':
        path.append(x); go(i + 1); path.pop()
go(0)
print(out)                     # [[], [], [], []]`, caption: 'Four answers, all the same empty list. With `path[:]` it prints the four strings of length 2.' },
        ] },
      ],
    },
    {
      id: 'duplicates', title: 'Duplicates in the input: sort, then skip equal siblings', label: 'essential',
      blocks: [
        { t: 'p', text: 'For `[1, 2, 2]` the subset tree produces `[1, 2]` twice (with the first 2 or the second 2) and `[2]` twice. Building everything and putting it in a set works but wastes the duplicated subtrees, which can be exponentially many. The standard fix works **inside** the search: sort the input so equal values are adjacent, and at each node never choose the same **value** twice among siblings: `if i > start and a[i] == a[i - 1]: continue` (listing 4).' },
        { t: 'callout', tone: 'proof', title: 'Why each distinct subset is produced exactly once', blocks: [
          { t: 'p', text: 'Write a sub-multiset of the sorted input as a sorted sequence of values. **At most once:** two different children of a node pick different values (equal siblings are skipped), so they lead to subtrees whose sequences differ at that position; by induction, no sequence is produced twice. **At least once:** a sorted sequence $v₁ ≤ v₂ ≤ …$ is produced by always choosing, at each node, the **first** index $≥ start$ holding the next value $vₜ$. That index is never skipped, because the element before it (if it is at an index $≥ start$) has a different value. Every later copy of $vₜ$ is still available deeper down, since all indices after the chosen one remain. ∎' },
        ] },
        { t: 'p', text: '**Permutations of a multiset** (practice problem 3) use the same idea in another form: sort, and use equal values **left to right**, so a copy may be used only if the previous equal copy is already in the path: skip `i` when `a[i] == a[i - 1] and not used[i - 1]`. Then each distinct arrangement corresponds to exactly one way of assigning the copies, and the tree has one leaf per distinct permutation, $n!/(m₁! m₂! …)$ for multiplicities $mᵢ$.' },
        { t: 'callout', tone: 'warning', title: '`i > start`, not `i > 0`', blocks: [
          { t: 'p', text: 'The skip compares **siblings**. With `i > 0` the first child of a node is skipped whenever it equals the element just before it, which is a parent\'s choice, not a sibling: for `[2, 2]` the subset `[2, 2]` would never be produced. Test every duplicate-handling search on an input like `[2, 2]` or `[1, 2, 2]`.' },
        ] },
      ],
    },
    {
      id: 'pruning', title: 'Pruning, and how to know a prune is safe', label: 'essential',
      blocks: [
        { t: 'p', text: '**Pruning** means skipping a choice (and its whole subtree) because it cannot lead to an answer. It is what turns a brute-force enumeration into a usable search. There are two kinds: **feasibility** ("this partial solution already breaks a rule, or cannot be completed") and **bounding** in optimisation problems ("even the best completion cannot beat the best answer found so far").' },
        { t: 'callout', tone: 'proof', title: 'The safety rule', blocks: [
          { t: 'p', text: 'A prune is correct exactly when **no node in the removed subtree is an answer** (or, for bounds, a strictly better answer). Pruning cannot create answers, so the result is a subset of the unpruned answers; safety guarantees it is all of them. In practice you prove safety with a **monotone** quantity: some value that can only move in one direction as the path grows (a sum of positive numbers only grows, the number of free columns only shrinks). If it has already passed the limit, every extension has too.' },
        ] },
        { t: 'p', text: '**Combination sum** (listing 5): choose candidates (reuse allowed) that add up to `target`. All candidates are positive, so the running sum only grows. Sort them; when `cands[i] > remaining`, every later candidate is at least as large, and every deeper choice only adds more, so `break` ends the whole loop, not just this child. On `[2, 3, 6, 7]`, target 7, the search makes 10 calls with the sorted break, 28 without it (both find `[2, 2, 3]` and `[7]`).' },
        { t: 'callout', tone: 'counterexample', title: 'An unsafe prune: negative numbers', blocks: [
          { t: 'p', text: 'Subset sum on `[3, -2]` with target 1. Pruning "stop when the sum exceeds the target" cuts the path `[3]` (sum 3 > 1), and with it the only answer `[3, -2]`. The monotone argument fails because a negative item can **decrease** the sum. With negatives you need a different bound (for example, the sum of all remaining negative items), or no sum pruning at all.' },
        ] },
        { t: 'p', text: '**`break` versus `continue`.** `break` is correct only when the loop runs in an order where failure is monotone (sorted candidates, sorted by size). In an unsorted loop a too-large candidate says nothing about the next one; use `continue`. The difference shows up only on some inputs, which is why it is a classic bug: `[7, 2, 3]` unsorted with `break` finds nothing for target 5.' },
      ],
    },
    {
      id: 'queens', title: 'Constraint search: n-queens', label: 'essential',
      blocks: [
        { t: 'p', text: 'Place $n$ queens on an $n × n$ board so that no two share a row, a column or a diagonal. Choosing which cells hold queens naively is $C(64, 8) = 4,426,165,368$ boards for $n = 8$. Three observations shrink the tree. **One queen per row**, so the state is "rows $0 … r − 1$ are filled" and the choice is the column for row $r$ ($8⁸ = 16,777,216$ leaves). **Columns are distinct**, so this is a permutation ($8! = 40,320$). And **diagonal conflicts are detected as soon as they occur**, so most partial boards die early: backtracking makes only **2,057** calls for $n = 8$ and finds all **92** solutions.' },
        { t: 'p', text: 'The checks are $O(1)$ with three sets, using the diagonal labels from [Grids and Matrices](#matrices): cells on one "\\"-diagonal share $r − c$, cells on one "/"-diagonal share $r + c$. A column `c` is free for row `r` exactly when `c`, `r - c` and `r + c` are all absent from their sets (listing 6).' },
        { t: 'figure', diagram: G([['·', 'Q', '·', '·'], ['·', '·', '·', 'Q'], ['Q', '·', '·', '·'], ['·', '·', 'Q', '·']], [[0, 1], [1, 3], [2, 0], [3, 2]]), caption: 'The first 4-queens solution found, columns `[1, 3, 0, 2]`. Diagonal labels: $r − c$ = −1, −2, 2, 1 and $r + c$ = 1, 4, 2, 5, all distinct.' },
        { t: 'table', head: ['$n$', 'solutions', 'calls (nodes)', 'time'], rows: [
          ['4', '2', '17', '< 1 ms'],
          ['8', '92', '2,057', '0.005 s'],
          ['10', '724', '35,539', '0.075 s'],
          ['12', '14,200', '856,189', '2.0 s'],
        ], caption: 'Measured in CPython with listing 6. Each node does $O(n)$ work (one $O(1)$ check per column). The node count grows faster than exponentially; there is no known formula for the number of solutions.' },
        { t: 'p', text: '**Honest bound.** Row $r$ has at most $n − r$ free columns, so the tree is no bigger than the permutation tree: $O(n!)$ nodes and $O(n · n!)$ time. The measured counts are far below that because diagonal pruning kills most branches, but no polynomial bound is known for listing all solutions, and the number of solutions itself grows exponentially. Finding **one** solution for large $n$ has a direct construction, but that is a mathematical trick, not search.' },
      ],
    },
    {
      id: 'catalan', title: 'Generating only valid strings: parentheses and the Catalan numbers', label: 'essential',
      blocks: [
        { t: 'p', text: 'Generate all balanced strings of $n$ pairs of parentheses. There are $2²ⁿ$ strings of length $2n$; generating them all and filtering visits the full binary tree of $2²ⁿ⁺¹ − 1$ nodes. Instead, keep the counts `opened` and `closed` and allow only moves that keep the prefix completable: add `(` if `opened < n`, add `)` if `closed < opened` (listing 7).' },
        { t: 'figure', diagram: PAREN_TREE, caption: 'The pruned tree for $n = 2$: 8 nodes, 2 answers (ringed). The unpruned tree of all strings of length 4 has 31 nodes. Every node here can still be completed, so no work is wasted on dead ends.' },
        { t: 'callout', tone: 'proof', title: 'Why the two rules generate exactly the balanced strings', blocks: [
          { t: 'p', text: 'A string is balanced exactly when every prefix has at least as many `(` as `)` and the totals are equal. The rule `closed < opened` keeps the first condition for every prefix, and `opened ≤ n` with length $2n$ forces `opened = closed = n` at the end, so every output is balanced. Conversely, any balanced string satisfies both rules at every step, so its path exists in the tree. And from any node with `closed ≤ opened ≤ n` you can append the missing `(` and then the missing `)`, so **every node lies on a path to an answer**: the tree has at most $2n + 1$ nodes per answer. ∎' },
        ] },
        { t: 'p', text: 'The number of answers is the **Catalan number** $Cₙ = C(2n, n)/(n + 1)$: 1, 2, 5, 14, 42, 132, 429, 1430 for $n = 1 … 8$. It grows like $4ⁿ/(n^(3/2) · √π)$, so the output is still exponential: about $4ⁿ$ up to a polynomial factor. Measured for $n = 10$: 16,796 answers, **82,499** calls, against 2,097,151 nodes in the unpruned tree. Catalan numbers also count binary trees with $n$ nodes, ways to triangulate a polygon and ways to fully parenthesise a product, so they appear whenever a search builds a nested structure.' },
      ],
    },
    {
      id: 'grid', title: 'Backtracking on a grid: word search', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** Does a word appear in a letter grid as a path of horizontally or vertically adjacent cells, each used at most once? The state is (current cell, index into the word, cells already on the path). From each starting cell, try the four neighbours that hold the next letter. The "used once" rule is the part that needs backtracking: mark the cell when you step onto it and **unmark it when you step back**, because another path may use it legitimately (listing 8).' },
        { t: 'p', text: 'Marking **in place** (overwrite the letter with `#`, restore it after) avoids a separate visited set and makes the check free: `#` never matches a letter. This is the same choose / explore / unchoose, with the grid itself as the shared state. A grid is an **implicit graph** whose vertices are cells ([Graphs](#graph-basics)); graph DFS ([Depth-First Search](#dfs)) visits each cell **once overall**, while word search may revisit a cell along different paths, which is why it unmarks.' },
        { t: 'p', text: '**Cost.** From one start, the first step has at most 4 directions and every later step at most 3 (it cannot go back onto the previous cell, which is marked), so a word of length $L$ costs $O(4 · 3^(L − 1))$ per start and $O(R · C · 3^L)$ in total. It is an upper bound: letters that do not match stop most paths at once, and on a small grid the number of self-avoiding paths is far smaller than $3^L$. Many words against one grid is [Tries](#tries)\' Word Search II: one search walks the grid and the trie together.' },
      ],
    },
    {
      id: 'beyond', title: 'Search order, memoization and other escapes from the exponential', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**Most-constrained choice first.** In Sudoku (practice problem 5), filling the empty cell with the **fewest** allowed digits makes forced cells free and puts the branching where it is smallest. Choice order never changes **which** answers exist, only how many nodes are visited, so any order is correct; a good order can be exponentially faster.',
          '**When states repeat, memoize.** Backtracking explores paths; if two different paths reach the same **state** (same remaining suffix, same remaining sum) and the answer depends only on that state, the subtree is searched twice. Caching by state turns the search into dynamic programming ([DP Foundations](#dp-foundations)): "can the string be split into dictionary words" is exponential as plain backtracking and $O(n²)$ with a memo. The test: does the subtree\'s answer depend on the path, or only on the state? Listing every answer still costs the output size; DP helps when you need a count, a yes/no or a best value.',
          '**Bitmask state.** When the state is "which of $n ≤ 20$ items are used", store it as an integer mask: $O(1)$ copy, hashable for memoization ([Bit Manipulation](#bit-manipulation), [Bitmask DP](#bitmask-dp)).',
          '**Meet in the middle.** Split $n$ items into two halves, enumerate the $2^(n/2)$ subsets of each half, and combine with sorting or hashing: $O(2^(n/2) · n)$ instead of $O(2ⁿ)$ for subset-sum questions ([Meet in the Middle](#meet-in-the-middle)).',
          '**Iterative generation.** Subsets are the integers $0 … 2ⁿ − 1$ read as masks; the next permutation in lexicographic order can be computed in place ($O(n)$ per step, no recursion). These avoid recursion overhead but cannot prune, so they suit "list everything" rather than "search".',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: PERM_TREE, caption: 'Permutation tree of `[1, 2, 3]`: depth $d$ has $3!/(3 − d)!$ nodes (1, 3, 6, 6), 16 in total, fewer than $e · 3! ≈ 16.3$. The six leaves (ringed) are the answers. Static figures: no Stage 4 visualizer fits backtracking yet.' },
    { diagram: SUBSET_TREE, caption: 'The subset tree records an answer at **every** node: $2³ = 8$ nodes for 8 subsets, in the order ∅, 1, 12, 123, 13, 2, 23, 3 (preorder).' },
    { diagram: S(['r0 c1', 'r1 c3', 'r2 c0', 'r3 c2']), caption: 'The call stack when 4-queens records its first solution: one frame per row, holding that row\'s column. The stack is the path from the root; its depth is $n$, so memory is $O(n)$ however large the tree is.' },
    { diagram: A(['1', '2', '2'], [2], { start: 1, i: 2 }), caption: 'Subsets of `[1, 2, 2]`: at the node `[1]` (start = 1) the child for index 2 is skipped, because index 1 already chose the value 2 at this level. `[1, 2, 2]` is still produced, deeper, from the node `[1, 2]`.' },
  ],

  // F — code
  code: [
    {
      id: 'subsets', title: 'All subsets: an answer at every node',
      code: `def subsets(a):
    out, path = [], []
    def backtrack(start):
        out.append(path[:])              # every node is a subset: record a copy
        for i in range(start, len(a)):   # children: add any later index
            path.append(a[i])            # choose
            backtrack(i + 1)             # explore
            path.pop()                   # unchoose
    backtrack(0)
    return out

print(subsets([1, 2, 3]))   # [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]
print(len(subsets(list(range(10)))))   # 1024`,
      walkthrough: [
        { lines: [2, 2], text: 'One shared `path` for the whole search; `out` collects copies.' },
        { lines: [4, 4], text: 'Recording happens at **every** node, before the loop: the node itself is a subset. `path[:]` is a copy; `path` alone would store the same list $2ⁿ$ times.' },
        { lines: [5, 8], text: 'Children add an index **larger** than all chosen ones (`start`), so each subset is built in increasing index order exactly once. Choose, explore, unchoose: after `pop()` the path is back to this node\'s state for the next sibling.' },
      ],
      tests: [
        { input: 'subsets([])', expected: '[[]]' },
        { input: 'subsets([5])', expected: '[[], [5]]' },
        { input: 'len(subsets([1, 2, 3, 4, 5]))', expected: '32' },
      ],
    },
    {
      id: 'combinations', title: 'Combinations of size k, pruned by counting',
      code: `def combinations(n, k):
    """All k-element subsets of 1..n, in lexicographic order."""
    out, path = [], []
    def backtrack(start):
        if len(path) == k:
            out.append(path[:])
            return
        need = k - len(path)
        for x in range(start, n - need + 2):   # leave room for the other need - 1 picks
            path.append(x)
            backtrack(x + 1)
            path.pop()
    backtrack(1)
    return out

print(combinations(4, 2))         # [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
print(len(combinations(10, 3)))   # 120`,
      walkthrough: [
        { lines: [5, 7], text: 'A node with $k$ items is complete; it has no children.' },
        { lines: [8, 9], text: 'Values $x … n$ number $n − x + 1$; we need at least `need` of them, so $x ≤ n − need + 1$, and `range` stops one past that. Without the bound the search still works but wanders into nodes that cannot be completed (for $n = 4$, $k = 2$: 11 calls instead of 9, counting the root).' },
        { lines: [10, 12], text: 'The template again. Every node of this pruned tree reaches a leaf, so the cost is $O(k · C(n, k))$.' },
      ],
      tests: [
        { input: 'combinations(3, 3)', expected: '[[1, 2, 3]]' },
        { input: 'combinations(3, 0)', expected: '[[]]' },
        { input: 'combinations(2, 3)', expected: '[]' },
        { input: 'len(combinations(20, 10))', expected: '184756' },
      ],
    },
    {
      id: 'permutations', title: 'All permutations with a used array',
      code: `def permutations(a):
    out, path = [], []
    used = [False] * len(a)
    def backtrack():
        if len(path) == len(a):
            out.append(path[:])
            return
        for i in range(len(a)):
            if used[i]:
                continue
            used[i] = True; path.append(a[i])     # choose
            backtrack()                           # explore
            path.pop(); used[i] = False           # unchoose, in reverse order
    backtrack()
    return out

print(permutations([1, 2, 3]))   # [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
print(len(permutations([1, 2, 3, 4, 5, 6])))   # 720`,
      walkthrough: [
        { lines: [3, 3], text: '`used[i]` answers "is item $i$ already in the path?" in $O(1)$. Checking `a[i] in path` would cost $O(n)$ and fails when values repeat.' },
        { lines: [8, 13], text: 'Every unused item is a child. CHOOSE changes two things, so UNCHOOSE restores both. Each node scans $n$ items: with fewer than $e · n!$ nodes and $n!$ copies of length $n$, the total is $Θ(n · n!)$.' },
      ],
      tests: [
        { input: 'permutations([])', expected: '[[]]' },
        { input: 'permutations([7])', expected: '[[7]]' },
        { input: 'len(permutations([1, 1, 2]))', expected: '6' },
      ],
    },
    {
      id: 'subsets-dup', title: 'Subsets of a multiset: sort and skip equal siblings',
      code: `def subsets_with_dup(a):
    a = sorted(a)                         # equal values become neighbours
    out, path = [], []
    def backtrack(start):
        out.append(path[:])
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue                  # a sibling already chose this value
            path.append(a[i])
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return out

print(subsets_with_dup([1, 2, 2]))   # [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]
print(len(subsets_with_dup([2, 2, 2, 2])))   # 5`,
      walkthrough: [
        { lines: [2, 2], text: 'Sorting puts equal values next to each other, which the skip test needs. It also makes the output order canonical.' },
        { lines: [7, 8], text: '`i > start` means "not the first child of this node". Equal siblings would grow identical subtrees, so only the first copy is tried at each level (proof in section D). Deeper levels can still take the next copy.' },
      ],
      tests: [
        { input: 'subsets_with_dup([])', expected: '[[]]' },
        { input: 'subsets_with_dup([2, 2])', expected: '[[], [2], [2, 2]]' },
        { input: 'subsets_with_dup([4, 1, 4])', expected: '[[], [1], [1, 4], [1, 4, 4], [4], [4, 4]]' },
        { input: 'len(subsets_with_dup([1, 2, 3]))', expected: '8' },
      ],
    },
    {
      id: 'combination-sum', title: 'Combination sum: reuse allowed, pruned by sorting',
      code: `def combination_sum(candidates, target):
    """All multisets of the (distinct, positive) candidates that add up to target."""
    cands = sorted(candidates)
    out, path = [], []
    def backtrack(start, remaining):
        if remaining == 0:
            out.append(path[:])
            return
        for i in range(start, len(cands)):
            if cands[i] > remaining:
                break                     # sorted and positive: every later one is too big
            path.append(cands[i])
            backtrack(i, remaining - cands[i])   # i, not i + 1: the same value may repeat
            path.pop()
    backtrack(0, target)
    return out

print(combination_sum([2, 3, 6, 7], 7))   # [[2, 2, 3], [7]]
print(combination_sum([2, 3, 5], 8))      # [[2, 2, 2, 2], [2, 3, 3], [3, 5]]`,
      walkthrough: [
        { lines: [5, 8], text: 'The state is the start index and the amount still needed; `remaining == 0` is a complete answer.' },
        { lines: [10, 11], text: 'Safe because of monotonicity: candidates are sorted and positive, so if this one overshoots, so does every later one, and going deeper only adds. `continue` would also be correct, just slower.' },
        { lines: [13, 13], text: 'Recursing with `i` allows reuse; children never go back to smaller indices, so each multiset is produced once, in non-decreasing order.' },
      ],
      tests: [
        { input: 'combination_sum([2], 1)', expected: '[]' },
        { input: 'combination_sum([1], 2)', expected: '[[1, 1]]' },
        { input: 'combination_sum([7, 3, 2], 7)', expected: '[[2, 2, 3], [7]]' },
        { input: 'len(combination_sum([2, 3, 5, 7], 20))', expected: '18' },
      ],
    },
    {
      id: 'n-queens', title: 'N-queens with O(1) conflict checks',
      code: `def solve_n_queens(n):
    """All solutions, each as a list of column indices, one per row."""
    out, cols_of_rows = [], []
    cols, diag, anti = set(), set(), set()      # used c, r - c, r + c
    def place(r):
        if r == n:
            out.append(cols_of_rows[:])
            return
        for c in range(n):
            if c in cols or r - c in diag or r + c in anti:
                continue                         # attacked: prune this child
            cols.add(c); diag.add(r - c); anti.add(r + c); cols_of_rows.append(c)
            place(r + 1)
            cols_of_rows.pop(); anti.remove(r + c); diag.remove(r - c); cols.remove(c)
    place(0)
    return out

print(solve_n_queens(4))        # [[1, 3, 0, 2], [2, 0, 3, 1]]
print(len(solve_n_queens(8)))   # 92`,
      walkthrough: [
        { lines: [4, 4], text: 'Three sets replace scanning the board: a queen at $(r, c)$ owns column $c$, "\\"-diagonal $r − c$ and "/"-diagonal $r + c$ ([Grids and Matrices](#matrices)).' },
        { lines: [5, 8], text: 'Row $r$ is the depth; reaching row $n$ means every row holds a queen with no conflicts.' },
        { lines: [10, 11], text: 'The prune: a column that is attacked now stays attacked whatever is placed below, so its whole subtree has no solution (safe by monotonicity: queens are only added).' },
        { lines: [12, 14], text: 'Four changes in CHOOSE, four undos in reverse order.' },
      ],
      tests: [
        { input: 'solve_n_queens(1)', expected: '[[0]]' },
        { input: 'solve_n_queens(2)', expected: '[]' },
        { input: 'solve_n_queens(3)', expected: '[]' },
        { input: 'len(solve_n_queens(6))', expected: '4' },
      ],
    },
    {
      id: 'parentheses', title: 'Generate balanced parentheses',
      code: `def generate_parentheses(n):
    out, path = [], []
    def backtrack(opened, closed):
        if len(path) == 2 * n:
            out.append(''.join(path))
            return
        if opened < n:                   # an opening bracket is still available
            path.append('(')
            backtrack(opened + 1, closed)
            path.pop()
        if closed < opened:              # closing keeps every prefix balanced
            path.append(')')
            backtrack(opened, closed + 1)
            path.pop()
    backtrack(0, 0)
    return out

print(generate_parentheses(3))   # ['((()))', '(()())', '(())()', '()(())', '()()()']
print(len(generate_parentheses(8)))   # 1430`,
      walkthrough: [
        { lines: [7, 14], text: 'Two possible children, each guarded by the rule that keeps the prefix completable. No node is a dead end (proof in section D), so the tree has at most $2n + 1$ nodes per answer and the cost is $O(n · Cₙ)$.' },
      ],
      tests: [
        { input: 'generate_parentheses(0)', expected: "['']" },
        { input: 'generate_parentheses(1)', expected: "['()']" },
        { input: 'generate_parentheses(2)', expected: "['(())', '()()']" },
        { input: 'len(generate_parentheses(5))', expected: '42' },
      ],
    },
    {
      id: 'word-search', title: 'Word search in a grid, marking cells in place',
      code: `def exist(board, word):
    R, C = len(board), len(board[0])
    def dfs(r, c, k):
        """Can word[k:] be matched starting at cell (r, c)?"""
        if board[r][c] != word[k]:
            return False
        if k == len(word) - 1:
            return True
        saved, board[r][c] = board[r][c], '#'          # choose: this cell is on the path
        found = False
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and dfs(nr, nc, k + 1):
                found = True
                break
        board[r][c] = saved                             # unchoose, even on success
        return found
    return any(dfs(r, c, 0) for r in range(R) for c in range(C))

grid = [list('ABCE'), list('SFCS'), list('ADEE')]
print(exist(grid, 'ABCCED'), exist(grid, 'SEE'), exist(grid, 'ABCB'))   # True True False
print(grid[0])   # ['A', 'B', 'C', 'E']`,
      walkthrough: [
        { lines: [5, 8], text: 'A mismatch is a dead end; matching the last letter is success. A cell marked `#` never matches a letter, so the same test also forbids reusing a cell.' },
        { lines: [9, 9], text: 'CHOOSE: overwrite the cell. Saving the old letter makes the undo exact.' },
        { lines: [16, 16], text: 'UNCHOOSE runs on every path out of the loop, including success. Returning early without restoring would leave `#` in the caller\'s grid, which the last print checks.' },
        { lines: [18, 18], text: 'Try every start cell; `any` stops at the first success.' },
      ],
      tests: [
        { input: "exist([['a']], 'a')", expected: 'True' },
        { input: "exist([['a', 'b']], 'aba')", expected: 'False' },
        { input: "exist([['a', 'a']], 'aaa')", expected: 'False' },
        { input: "exist([list('ab'), list('cd')], 'abdc')", expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'all subsets', best: '$Θ(n · 2ⁿ)$', worst: '$Θ(n · 2ⁿ)$', space: '$O(n)$ + output', why: '$2ⁿ$ nodes, each an answer; copying averages $n/2$ items. Depth $n$.' },
      { operation: 'combinations $C(n, k)$', worst: '$O(k · C(n, k))$', space: '$O(k)$ + output', why: 'With the counting bound every node reaches a leaf: at most $k + 1$ nodes per answer, plus copies of length $k$.' },
      { operation: 'all permutations', worst: '$Θ(n · n!)$', space: '$O(n)$ + output', why: 'Fewer than $e · n!$ nodes, $O(n)$ loop per node, $n!$ copies of length $n$.' },
      { operation: 'subsets / permutations of a multiset', worst: '$O(n)$ per node; nodes ≤ distinct answers × $(n + 1)$', space: '$O(n)$', why: 'The skip rule removes every duplicate subtree; each remaining node lies on a path to a distinct answer.' },
      { operation: 'combination sum (positive candidates)', worst: 'exponential in $target/min$', space: '$O(target/min)$ depth', why: 'The depth is at most $target/min(cands)$; the number of answers can be exponential in it. Sorting + `break` removes overshooting subtrees but not the exponential.' },
      { operation: 'n-queens (all solutions)', worst: '$O(n · n!)$', space: '$O(n)$', why: 'Row $r$ has at most $n − r$ free columns; checks are $O(1)$ with sets. Measured far below the bound (2,057 nodes for $n = 8$).' },
      { operation: 'balanced parentheses', worst: '$Θ(n · Cₙ)$', space: '$O(n)$', why: 'At most $2n + 1$ nodes per answer; $Cₙ ≈ 4ⁿ/(n^(3/2)√π)$ answers of length $2n$.' },
      { operation: 'word search', worst: '$O(R · C · 3^L)$', space: '$O(L)$ stack', why: '4 directions for the first step and at most 3 for each later one (the previous cell is marked), from each of $R · C$ starts.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The worst-case bounds of pruned searches (n-queens, Sudoku, word search) are rarely reached; how far below them a search runs depends on the input and the choice order, and can only be measured. Two facts are reliable: the number of answers is a lower bound for listing them, and Python recursion costs roughly a microsecond per call, so about $10⁶$–$10⁷$ nodes is the practical limit for an interview-sized time budget. When the bound says $10⁹$ nodes, prune harder, memoize repeated states, or change the algorithm.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Subsets of [1, 2, 3], call by call', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on `[1, 2, 3]`. Show `path` at each call and the order in which subsets are recorded.' }],
      steps: [
        { text: '`backtrack(0)`, path `[]`: record `[]`. Loop $i = 0$: append 1.', state: S([]) },
        { text: '`backtrack(1)`, path `[1]`: record. $i = 1$: append 2 → `backtrack(2)`, path `[1, 2]`: record. $i = 2$: append 3 → `backtrack(3)`, path `[1, 2, 3]`: record; the loop `range(3, 3)` is empty, return. Pop 3.', state: S(['1', '2', '3']) },
        { text: 'Back in `backtrack(2)`: loop ends, return; pop 2. In `backtrack(1)`, $i = 2$: append 3 → path `[1, 3]`: record, return; pop 3. Return; pop 1.', state: S(['1', '3']) },
        { text: 'In `backtrack(0)`, $i = 1$: path `[2]`: record; its child `[2, 3]`: record. $i = 2$: path `[3]`: record.', state: S(['3']) },
        { text: 'Order: `[]`, `[1]`, `[1, 2]`, `[1, 2, 3]`, `[1, 3]`, `[2]`, `[2, 3]`, `[3]`: a preorder walk of the subset tree. 8 calls, 7 appends, 7 pops; the stack never got deeper than 4 frames.' },
      ],
      takeaway: 'The output order is the preorder of the state-space tree; the path is the current root-to-node route, and every pop returns to the parent exactly.',
    },
    {
      title: 'Combinations with the counting bound', level: 'easy',
      problem: [{ t: 'p', text: 'Trace listing 2 for $n = 4$, $k = 2$. Which nodes does the bound remove?' }],
      steps: [
        { text: 'Root (path `[]`, need 2): $x$ runs over `range(1, 4 - 2 + 2)` = 1, 2, 3. The value 4 is not tried: from `[4]` no second, larger value exists.', state: A([1, 2, 3, 4], [3]) },
        { text: '`[1]` (need 1): `range(2, 5)` = 2, 3, 4 → `[1, 2]`, `[1, 3]`, `[1, 4]` recorded.' },
        { text: '`[2]`: 3, 4 → `[2, 3]`, `[2, 4]`. `[3]`: 4 → `[3, 4]`.' },
        { text: 'Calls: root + `[1]`, `[2]`, `[3]` + 6 leaves = **10**. Without the bound the root would also try `[4]`, which has no children: 11 calls. With $k$ close to $n$ the saving is large: for $n = 20$, $k = 18$ the unbounded search makes 1,048,555 calls, the bounded one 1,330 (for 190 answers).' },
      ],
      takeaway: 'Prune with a count of what is left: if there are not enough items to finish, the subtree is empty.',
    },
    {
      title: 'Four queens, with every dead end', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 6 for $n = 4$ until the first solution. Name the conflict that kills each column.' }],
      steps: [
        { text: 'Row 0, column 0 (owns $c = 0$, $r − c = 0$, $r + c = 0$). Row 1: column 0 shares the column, column 1 shares $r − c = 0$; column 2 is free.', state: G([['Q', '·', '·', '·'], ['·', '·', 'Q', '·'], ['·', '·', '·', '·'], ['·', '·', '·', '·']], [[0, 0], [1, 2]]) },
        { text: 'Row 2 after (0,0), (1,2): column 0 (column), 1 ($r + c = 3$, same as (1,2)), 2 (column), 3 ($r − c = −1$, same as (1,2)). **Dead end**: back to row 1, try column 3.' },
        { text: 'After (0,0), (1,3): row 2 column 1 is free ($r − c = 1$, $r + c = 3$). Row 3: columns 0, 1, 3 are taken columns, column 2 has $r − c = 1$ like (2,1). Dead. Row 2 column 2 has $r − c = 0$ like (0,0); column 3 is taken. Dead: row 0 column 0 has **no** solution.', state: G([['Q', '·', '·', '·'], ['·', '·', '·', 'Q'], ['·', 'Q', '·', '·'], ['·', '·', '·', '·']], [[0, 0], [1, 3], [2, 1]]) },
        { text: 'Row 0, column 1. Row 1: column 0 ($r + c = 1$), 1 (column), 2 ($r − c = −1$) fail; column 3 is free. Row 2: column 0 is free. Row 3: column 2 is free ($r − c = 1$, $r + c = 5$). **Solution** `[1, 3, 0, 2]`.', state: G([['·', 'Q', '·', '·'], ['·', '·', '·', 'Q'], ['Q', '·', '·', '·'], ['·', '·', 'Q', '·']], [[0, 1], [1, 3], [2, 0], [3, 2]]) },
        { text: 'The full run (both solutions) makes 17 calls; the permutation tree for $n = 4$ has 65 nodes. The second solution `[2, 0, 3, 1]` is the mirror image of the first.' },
      ],
      takeaway: 'Each conflict is found the moment the queen is placed, so a doomed partial board is abandoned after one row, not after the board is full.',
    },
    {
      title: 'Subsets of [1, 2, 2]: where the duplicates would come from', level: 'hard',
      problem: [{ t: 'p', text: 'Trace listing 4 on `[1, 2, 2]` and show which children the skip removes. Then explain what goes wrong with `i > 0` instead of `i > start`.' }],
      steps: [
        { text: 'Sorted: `[1, 2, 2]` (indices 0, 1, 2). Root (start 0): record `[]`. Children: $i = 0$ (1), $i = 1$ (2), and $i = 2$ is **skipped** ($i > 0$, `a[2] == a[1]`).', state: A([1, 2, 2], [2], { start: 0, i: 2 }) },
        { text: 'Node `[1]` (start 1): record. Children $i = 1$ → `[1, 2]`; $i = 2$ skipped (sibling of $i = 1$ with the same value). Node `[1, 2]` (start 2): record; child $i = 2$ is **not** skipped because $i = start$ → `[1, 2, 2]`.', state: A([1, 2, 2], [1, 2], { start: 2, i: 2 }) },
        { text: 'Node `[2]` (start 2): record; child $i = 2$ → `[2, 2]`. Result `[[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]`: 6 distinct subsets, 6 calls, against 8 calls (and 2 duplicates) without the skip.' },
        { text: 'With `i > 0`: at node `[1, 2]` (start 2), $i = 2$ has `a[2] == a[1]`, so it is skipped and `[1, 2, 2]` is lost; likewise `[2, 2]`. The comparison must be between **siblings**, which is what `i > start` expresses.' },
      ],
      takeaway: 'Duplicates come from equal siblings, never from a parent and child taking equal values; skip only the former.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Recording the shared path instead of a copy', blocks: [
      { t: 'p', text: '`out.append(path)` stores one list object many times; when the search ends it is empty, so every answer prints as `[]`. Record `path[:]`, `tuple(path)` or `"".join(path)`.' },
    ] },
    { kind: 'mistake', title: 'Forgetting part of the undo, or returning before it', blocks: [
      { t: 'p', text: 'Every change made in CHOOSE must be reversed in UNCHOOSE: the `path`, the `used` flag, the sets of n-queens, the `#` in word search. A `return True` placed between choose and unchoose leaves the state dirty for the caller. In word search that corrupts the grid for the next starting cell; in n-queens a column stays "occupied" forever.' },
    ] },
    { kind: 'mistake', title: '`break` in an unsorted loop', blocks: [
      { t: 'p', text: '`break` on "this candidate is too large" is safe only when later candidates are at least as large (sorted) and extensions only increase the sum (positive). `combination_sum([7, 2, 3], 5)` with `break` but without sorting returns `[]` instead of `[[2, 3]]`.' },
    ] },
    { kind: 'misconception', title: '"Pruning makes it polynomial"', blocks: [
      { t: 'p', text: 'Pruning removes subtrees, often a huge fraction of them, but when the number of answers is exponential (subsets, permutations, Catalan many parenthesizations) so is any algorithm that lists them. State bounds as "$O(n · n!)$ in the worst case, much less in practice because of pruning", and measure rather than guess.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, k = 0, k > n, target 0', blocks: [
      { t: 'list', items: [
        'Subsets and permutations of `[]` are `[[]]`: one empty answer, not none.',
        '`combinations(n, 0)` is `[[]]`; `combinations(2, 3)` is `[]`.',
        'Combination sum with target 0 returns `[[]]` (the empty multiset); check what the problem wants.',
        'Duplicates: always test `[2, 2]`, `[1, 2, 2]` and all-equal inputs.',
        'Word search: a one-letter word, a word longer than $R · C$, and a word that needs a cell twice (`aaa` on two `a`s must be `False`).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not stating the size of the search space first', blocks: [
      { t: 'p', text: 'Before coding, say what the tree is and how big it can get: "each element is in or out, so $2ⁿ$ subsets; with $n ≤ 15$ that is 32,768, fine." It shows the interviewer you know the result is exponential and that the constraints allow it, and it tells you whether you need pruning, memoization or a different idea. Then name the state, the choices and the completion test, and write the template.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'backtracking', note: 'The chapter\'s pattern. Signals: "all", "every", "list each" (subsets, permutations, combinations, partitions, placements), small constraints ($n ≤ 10$ to 20), and puzzles with rules checked one step at a time (n-queens, Sudoku, word search).' },
    { pattern: 'dfs', note: 'Backtracking is depth-first search on an implicit state-space tree. Graph DFS ([Depth-First Search](#dfs)) marks each vertex once for good; backtracking unmarks on the way back because different paths may reuse a state.' },
    { pattern: 'matrix-traversal', note: 'Word search walks grid neighbours with the direction list and bounds checks of [Grids and Matrices](#matrices); n-queens uses its diagonal labels $r − c$ and $r + c$.' },
    { pattern: 'trie', note: 'Searching many words at once prunes with a trie node: if no word continues the current prefix, stop ([Tries](#tries), Word Search II).' },
    { pattern: 'bit-manipulation', note: 'Subsets as masks give an iterative enumeration and a compact, hashable state for memoization ([Bit Manipulation](#bit-manipulation)).' },
    { pattern: 'dp-1d', note: 'When different paths reach the same state and only a count or a yes/no is needed, memoizing the backtracking function is dynamic programming ([1D DP](#dp-1d)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'backtracking/phone-letters', title: 'Letter combinations of a phone number', level: 'beginner', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'Each digit 2–9 maps to letters as on a phone keypad (2: abc, 3: def, 4: ghi, 5: jkl, 6: mno, 7: pqrs, 8: tuv, 9: wxyz). Given a string of such digits, return every string formed by choosing one letter per digit, in keypad order. An empty input gives an empty list.' }],
      examples: [
        { input: 'digits = "23"', output: '["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"]' },
        { input: 'digits = ""', output: '[]' },
        { input: 'digits = "7"', output: '["p", "q", "r", "s"]' },
      ],
      constraints: ['$0 ≤ len(digits) ≤ 4$', 'digits are in `2..9`'],
      hints: [
        'Position $i$ of the answer comes from digit $i$: the choices at depth $i$ are that digit\'s letters.',
        'Complete when the path has one letter per digit. No pruning is needed: every path is an answer.',
        'Handle the empty input before searching, or the search returns `[""]`.',
      ],
      bruteForce: {
        idea: 'The answers are the Cartesian product of the letter groups: `itertools.product`.',
        code: `from itertools import product

KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
        '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}

def letter_combinations(digits):
    if not digits:
        return []
    return [''.join(p) for p in product(*(KEYS[d] for d in digits))]`,
        time: '$O(n · 4ⁿ)$', space: '$O(n · 4ⁿ)$ output',
      },
      optimized: {
        idea: 'Backtracking with one level per digit (the same tree `product` walks, written out).',
        code: `KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
        '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}

def letter_combinations(digits):
    if not digits:
        return []
    out, path = [], []
    def backtrack(i):
        if i == len(digits):
            out.append(''.join(path))
            return
        for ch in KEYS[digits[i]]:
            path.append(ch)
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return out`,
        time: '$O(n · 4ⁿ)$', space: '$O(n)$ + output',
      },
      whyItWorks: [
        { t: 'p', text: 'The tree has one level per digit and one child per letter of that digit, so its leaves are exactly the sequences with one letter per digit, each once, in keypad order (children are tried in that order). There are at most $4ⁿ$ leaves (digits 7 and 9 have four letters) and building each costs $O(n)$, which is also the output size: both versions are optimal; the brute force simply hides the recursion inside `product`.' },
      ],
      tests: [
        { input: "letter_combinations('23')", expected: "['ad', 'ae', 'af', 'bd', 'be', 'bf', 'cd', 'ce', 'cf']" },
        { input: "letter_combinations('')", expected: '[]' },
        { input: "letter_combinations('7')", expected: "['p', 'q', 'r', 's']" },
        { input: "len(letter_combinations('7979'))", expected: '256' },
      ],
    },
    {
      id: 'backtracking/letter-case', title: 'Letter case permutation', level: 'easy', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'Given a string `s` of letters and digits, return every string obtained by changing each letter independently to lower or upper case. Return them sorted.' }],
      examples: [
        { input: 's = "a1b2"', output: '["A1B2", "A1b2", "a1B2", "a1b2"]' },
        { input: 's = "3z4"', output: '["3Z4", "3z4"]' },
        { input: 's = "12345"', output: '["12345"]' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 12$', 'letters and digits only'],
      hints: [
        'Digits have one choice; letters have two. How many answers are there for $ℓ$ letters?',
        'Recurse over positions: at a letter, branch on lower and upper; at a digit, just move on.',
      ],
      bruteForce: {
        idea: 'Try all $2ⁿ$ masks over **every** position, flip case where the bit is set, and deduplicate (digits ignore the flip).',
        code: `def letter_case_permutation(s):
    n = len(s)
    seen = set()
    for mask in range(1 << n):
        t = ''.join(ch.swapcase() if mask >> i & 1 else ch for i, ch in enumerate(s))
        seen.add(t)
    return sorted(seen)`,
        time: '$O(n · 2ⁿ)$ even with few letters', space: '$O(n · 2^ℓ)$',
      },
      optimized: {
        idea: 'Branch only at letters: $2^ℓ$ leaves for $ℓ$ letters.',
        code: `def letter_case_permutation(s):
    out, path = [], []
    def backtrack(i):
        if i == len(s):
            out.append(''.join(path))
            return
        options = [s[i].lower(), s[i].upper()] if s[i].isalpha() else [s[i]]
        for ch in options:
            path.append(ch)
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return sorted(out)`,
        time: '$O(n · 2^ℓ)$', space: '$O(n)$ + output',
      },
      whyItWorks: [
        { t: 'p', text: 'Each position contributes one level; a letter has two children (its two cases), a digit one. So the leaves are exactly the strings with each letter in some case and the digits unchanged, each produced once: $2^ℓ$ of them. The brute force spends $2ⁿ$ iterations even when only $ℓ < n$ positions can change, and needs a set to remove the copies created by flipping digits.' },
      ],
      tests: [
        { input: "letter_case_permutation('a1b2')", expected: "['A1B2', 'A1b2', 'a1B2', 'a1b2']" },
        { input: "letter_case_permutation('3z4')", expected: "['3Z4', '3z4']" },
        { input: "letter_case_permutation('12345')", expected: "['12345']" },
        { input: "letter_case_permutation('C')", expected: "['C', 'c']" },
      ],
    },
    {
      id: 'backtracking/permutations-ii', title: 'Distinct permutations of a multiset', level: 'medium', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'Given `nums`, which may contain duplicates, return all **distinct** permutations, in lexicographic order. Do not generate duplicates and remove them afterwards.' }],
      examples: [
        { input: 'nums = [1, 1, 2]', output: '[[1, 1, 2], [1, 2, 1], [2, 1, 1]]' },
        { input: 'nums = [1, 2, 3]', output: 'all 6 permutations' },
      ],
      constraints: ['$1 ≤ n ≤ 8$', '$−10 ≤ nums[i] ≤ 10$'],
      hints: [
        'Sort so that equal values are adjacent.',
        'At one node, choosing either of two equal unused values leads to identical subtrees.',
        'Use equal copies left to right: skip copy $i$ if the previous equal copy is not in the path yet (`a[i] == a[i - 1] and not used[i - 1]`).',
      ],
      bruteForce: {
        idea: 'Generate all $n!$ permutations and keep the distinct ones in a set.',
        code: `from itertools import permutations

def permute_unique(nums):
    return [list(p) for p in sorted(set(permutations(nums)))]`,
        time: '$O(n · n! + D log D)$ for $D$ distinct', space: '$O(n · n!)$ worst case',
      },
      optimized: {
        idea: 'Sorted input, `used` array, and the left-to-right rule for equal copies.',
        code: `def permute_unique(nums):
    a = sorted(nums)
    out, path = [], []
    used = [False] * len(a)
    def backtrack():
        if len(path) == len(a):
            out.append(path[:])
            return
        for i in range(len(a)):
            if used[i]:
                continue
            if i > 0 and a[i] == a[i - 1] and not used[i - 1]:
                continue                     # use equal copies in index order only
            used[i] = True; path.append(a[i])
            backtrack()
            path.pop(); used[i] = False
    backtrack()
    return out`,
        time: '$O(n · D)$ nodes × work, $D = n!/(m₁!m₂!…)$', space: '$O(n)$ + output',
      },
      whyItWorks: [
        { t: 'p', text: '**Exactly once.** Label the copies of each value by index. The rule allows copy $i$ only after copy $i − 1$ of the same value is in the path, so in every generated path the copies of a value appear in increasing index order. For any distinct arrangement of values there is exactly one way to assign copies in increasing order, so each arrangement is produced once. Every node that survives the rule can be completed (the unused items can always be placed in index order), so the tree has $O(n)$ nodes per answer and each node scans $n$ items. Sorting makes the children of a node try values in increasing order, so the output is lexicographic.' },
      ],
      tests: [
        { input: 'permute_unique([1, 1, 2])', expected: '[[1, 1, 2], [1, 2, 1], [2, 1, 1]]' },
        { input: 'len(permute_unique([1, 2, 3]))', expected: '6' },
        { input: 'permute_unique([2, 2, 2])', expected: '[[2, 2, 2]]' },
        { input: 'len(permute_unique([1, 1, 2, 2, 3]))', expected: '30' },
      ],
    },
    {
      id: 'backtracking/palindrome-partitioning', title: 'Palindrome partitioning', level: 'medium', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'Split `s` into pieces so that every piece is a palindrome. Return all such partitions, each as a list of pieces, in the order of the leftmost differing cut (shorter first piece first).' }],
      examples: [
        { input: 's = "aab"', output: '[["a", "a", "b"], ["aa", "b"]]' },
        { input: 's = "a"', output: '[["a"]]' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 16$', 'lowercase letters'],
      hints: [
        'The choice at a node is the length of the next piece, starting at the current index.',
        'Only extend with a piece that is a palindrome: that is the prune.',
        'Precompute `pal[i][j]` (is `s[i..j]` a palindrome) in $O(n²)$ so each check is $O(1)$.',
      ],
      bruteForce: {
        idea: 'Each of the $n − 1$ gaps is cut or not: try all $2^(n − 1)$ cut masks and keep the partitions whose pieces are all palindromes.',
        code: `def partition(s):
    n = len(s)
    out = []
    for mask in range(1 << (n - 1)):
        pieces, start = [], 0
        for g in range(n - 1):
            if mask >> g & 1:
                pieces.append(s[start:g + 1])
                start = g + 1
        pieces.append(s[start:])
        if all(p == p[::-1] for p in pieces):
            out.append(pieces)
    return sorted(out, key=lambda ps: [len(p) for p in ps])`,
        time: '$O(n · 2ⁿ)$', space: '$O(n)$ + output',
      },
      optimized: {
        idea: 'Backtrack over the start index; extend only with palindromic pieces, checked with a precomputed table.',
        code: `def partition(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1])
    out, path = [], []
    def backtrack(start):
        if start == n:
            out.append(path[:])
            return
        for end in range(start, n):
            if pal[start][end]:              # prune: only palindromic pieces
                path.append(s[start:end + 1])
                backtrack(end + 1)
                path.pop()
    backtrack(0)
    return out`,
        time: '$O(n · 2ⁿ)$ worst case (all equal letters)', space: '$O(n²)$ table',
      },
      whyItWorks: [
        { t: 'p', text: 'A partition is a sequence of cut positions; the tree chooses the end of the first piece, then of the next, so every partition appears exactly once, ordered by the first piece\'s length (shorter `end` is tried first). Discarding a non-palindromic piece is safe: any partition containing it is invalid. The table rule is correct because `s[i..j]` is a palindrome exactly when its ends match and its inside `s[i+1..j−1]` is one (filled for larger `i` first). The worst case is a string of equal letters, where all $2^(n − 1)$ partitions are valid, so the output alone is exponential; the backtracking only avoids the invalid ones, which on typical strings are most of them.' },
      ],
      tests: [
        { input: "partition('aab')", expected: "[['a', 'a', 'b'], ['aa', 'b']]" },
        { input: "partition('a')", expected: "[['a']]" },
        { input: "partition('abc')", expected: "[['a', 'b', 'c']]" },
        { input: "len(partition('aaaa'))", expected: '8' },
        { input: "partition('aba')", expected: "[['a', 'b', 'a'], ['aba']]" },
      ],
    },
    {
      id: 'backtracking/sudoku', title: 'Sudoku solver', level: 'hard', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'A Sudoku board is 9 strings of 9 characters, digits `1`–`9` or `.` for empty. Fill the empty cells so that every row, column and $3 × 3$ box contains each digit once. Return the solved board as 9 strings, or `None` if no solution exists.' }],
      examples: [
        { input: 'the classic puzzle beginning "53..7....", "6..195...", …', output: '["534678912", "672195348", …, "345286179"]' },
      ],
      constraints: ['$9 × 9$ board', 'the givens do not repeat a digit in any row, column or box'],
      hints: [
        'The state is the board; the choice is a digit for one empty cell; the prune is "the digit already appears in that row, column or box".',
        'Keep three lists of sets (rows, columns, boxes) so each check is $O(1)$. The box of $(r, c)$ is $3(r // 3) + c // 3$.',
        'Pick the empty cell with the fewest allowed digits next. A cell with zero options means the current board is dead.',
      ],
      bruteForce: {
        idea: 'Plain backtracking in row-major order, re-scanning the row, column and box to validate each digit.',
        code: `def solve_sudoku(rows):
    b = [list(r) for r in rows]
    def ok(r, c, d):
        if d in b[r] or any(b[i][c] == d for i in range(9)):
            return False
        br, bc = 3 * (r // 3), 3 * (c // 3)
        return all(b[i][j] != d for i in range(br, br + 3) for j in range(bc, bc + 3))
    def go(k):
        if k == 81:
            return True
        r, c = divmod(k, 9)
        if b[r][c] != '.':
            return go(k + 1)
        for d in '123456789':
            if ok(r, c, d):
                b[r][c] = d
                if go(k + 1):
                    return True
                b[r][c] = '.'
        return False
    return [''.join(r) for r in b] if go(0) else None`,
        time: 'exponential; $O(27)$ per check', space: '$O(81)$ depth',
      },
      optimized: {
        idea: 'Sets per row, column and box for $O(1)$ checks, and always branch on the most constrained empty cell.',
        code: `def solve_sudoku(rows):
    b = [list(r) for r in rows]
    R = [set() for _ in range(9)]; C = [set() for _ in range(9)]; B = [set() for _ in range(9)]
    empty = []
    for r in range(9):
        for c in range(9):
            d = b[r][c]
            if d == '.':
                empty.append((r, c))
            else:
                R[r].add(d); C[c].add(d); B[3 * (r // 3) + c // 3].add(d)
    DIGITS = set('123456789')
    def go():
        if not empty:
            return True
        # most constrained cell: fewest allowed digits
        best = min(range(len(empty)), key=lambda k: len(DIGITS - R[empty[k][0]] - C[empty[k][1]]
                                                         - B[3 * (empty[k][0] // 3) + empty[k][1] // 3]))
        empty[best], empty[-1] = empty[-1], empty[best]
        r, c = empty.pop()
        box = 3 * (r // 3) + c // 3
        for d in sorted(DIGITS - R[r] - C[c] - B[box]):
            b[r][c] = d; R[r].add(d); C[c].add(d); B[box].add(d)          # choose
            if go():
                return True
            R[r].remove(d); C[c].remove(d); B[box].remove(d); b[r][c] = '.'   # unchoose
        empty.append((r, c))                                               # restore the cell list
        return False
    return [''.join(r) for r in b] if go() else None`,
        time: 'exponential worst case; tiny trees on real puzzles', space: '$O(81)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every node is a partially filled board that breaks no rule (the sets reject any repeated digit), and the children of a node are all legal digits for one empty cell. A solution must give that cell **some** legal digit, so trying all of them loses nothing; a cell with no legal digit proves the node has no completion, which is the prune. Which cell is chosen does not affect correctness, only the tree size: the most constrained cell often has one option (no branching at all). The `empty` list is restored on failure (the swap only reorders it, and the popped cell is appended back), so the caller sees the same set of empty cells. On the classic puzzle the optimized search fills the board without a single wrong guess; the worst case is still exponential, since Sudoku generalised to $n² × n²$ boards is NP-complete.' },
      ],
      tests: [
        { input: "solve_sudoku(['53..7....', '6..195...', '.98....6.', '8...6...3', '4..8.3..1', '7...2...6', '.6....28.', '...419..5', '....8..79'])", expected: "['534678912', '672195348', '198342567', '859761423', '426853791', '713924856', '961537284', '287419635', '345286179']" },
        { input: "solve_sudoku(['534678912', '672195348', '198342567', '859761423', '426853791', '713924856', '961537284', '287419635', '345286179'])", expected: "['534678912', '672195348', '198342567', '859761423', '426853791', '713924856', '961537284', '287419635', '345286179']" },
        { input: "solve_sudoku(['12345678.', '........9', '.........', '.........', '.........', '.........', '.........', '.........', '.........'])", expected: 'None' },
      ],
    },
    {
      id: 'backtracking/k-equal-subsets', title: 'Partition into k equal-sum subsets', level: 'interview', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'Can the positive integers `nums` be split into `k` non-empty groups with equal sums? Every number goes into exactly one group.' }],
      examples: [
        { input: 'nums = [4, 3, 2, 3, 5, 2, 1], k = 4', output: 'True', explanation: '`(5)`, `(1, 4)`, `(2, 3)`, `(2, 3)`, each summing to 5.' },
        { input: 'nums = [1, 2, 3, 4], k = 3', output: 'False' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 16$', '$1 ≤ nums[i] ≤ 10⁴$'],
      hints: [
        'If the total is not divisible by $k$, or some number exceeds total/$k$, the answer is `False` at once.',
        'Place the numbers one at a time into one of $k$ buckets, never letting a bucket exceed the target. That is $kⁿ$ leaves without more pruning.',
        'Sort in decreasing order (big numbers fail fast), and when two buckets currently have the **same** sum, trying the second is pointless: skip it. In particular, an empty bucket is tried once.',
      ],
      bruteForce: {
        idea: 'Try every assignment of numbers to buckets ($kⁿ$) and check the sums.',
        code: `from itertools import product

def can_partition_k_subsets(nums, k):
    total = sum(nums)
    if total % k:
        return False
    target = total // k
    for assign in product(range(k), repeat=len(nums)):
        sums = [0] * k
        for x, g in zip(nums, assign):
            sums[g] += x
        if all(s == target for s in sums):
            return True
    return False`,
        time: '$O(n · kⁿ)$', space: '$O(n + k)$',
      },
      optimized: {
        idea: 'Bucket backtracking, largest numbers first, skipping buckets whose sum equals one already tried.',
        code: `def can_partition_k_subsets(nums, k):
    total = sum(nums)
    if total % k:
        return False
    target = total // k
    a = sorted(nums, reverse=True)
    if a[0] > target:
        return False
    buckets = [0] * k
    def place(i):
        if i == len(a):
            return True                      # all sums <= target and total = k * target
        tried = set()
        for b in range(k):
            s = buckets[b]
            if s + a[i] > target or s in tried:
                continue                     # overflow, or same as a bucket already tried
            tried.add(s)
            buckets[b] += a[i]               # choose
            if place(i + 1):
                return True
            buckets[b] -= a[i]               # unchoose
        return False
    return place(0)`,
        time: '$O(kⁿ)$ worst case, far less in practice', space: '$O(n + k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Completion test.** When every number is placed with no bucket above `target`, the bucket sums add to $k · target$ and none exceeds `target`, so all equal `target`. **Overflow prune:** a bucket above the target can only grow (numbers are positive), so that subtree has no solution. **Equal-sum skip:** if buckets $b₁$ and $b₂$ have the same sum $s$ when number $i$ is placed, the states "put $aᵢ$ in $b₁$" and "put $aᵢ$ in $b₂$" differ only by swapping the names of the two buckets, and swapping the future contents of $b₁$ and $b₂$ turns any completion of one into a completion of the other. So if the first failed, the second fails too. **Decreasing order** places the hard items while the buckets are empty, so overflows are found near the root. The worst case is still exponential (the problem is NP-complete), but on the examples the search finishes almost at once.' },
      ],
      tests: [
        { input: 'can_partition_k_subsets([4, 3, 2, 3, 5, 2, 1], 4)', expected: 'True' },
        { input: 'can_partition_k_subsets([1, 2, 3, 4], 3)', expected: 'False' },
        { input: 'can_partition_k_subsets([2, 2, 2, 2, 3, 4, 5], 4)', expected: 'False' },
        { input: 'can_partition_k_subsets([1, 1, 1, 1], 4)', expected: 'True' },
        { input: 'can_partition_k_subsets([5], 1)', expected: 'True' },
        { input: 'can_partition_k_subsets([1, 2, 3, 4, 5, 6], 3)', expected: 'True' },
        { input: 'can_partition_k_subsets([3, 3, 3, 3, 6], 3)', expected: 'True' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `out, path = [], []
def go(start):
    if len(path) == 2:
        out.append(''.join(path))
        return
    for i in range(start, 4):
        path.append('abcd'[i])
        go(i + 1)
        path.pop()
go(0)
print(len(out), out[0], out[-1])`, answer: '6 ab cd',
        why: 'All 2-element combinations of `abcd`: $C(4, 2) = 6$, produced in lexicographic order from `ab` to `cd`.' },
      { type: 'truefalse', id: 'kc-copy', prompt: [{ t: 'p', text: 'In the subset search, replacing `out.append(path[:])` by `out.append(path)` still gives the right answers, because each append happens at a different moment.' }], answer: false, why: 'Every entry is the **same** list object; when the search ends it has been popped back to empty, so `out` is a list of empty lists.' },
      { type: 'mcq', id: 'kc-dup', prompt: [{ t: 'p', text: 'In listing 4 (subsets of a sorted multiset), why is the skip condition `i > start and a[i] == a[i - 1]`?' }], options: [
        { text: 'It skips a value already chosen by an earlier **sibling** at this node, whose subtree would be identical.', correct: true, why: 'Equal siblings lead to the same remaining choices, so the second subtree repeats the first.' },
        { text: 'It forbids any subset that contains a value twice.', correct: false, why: '`[1, 2, 2]` is a valid answer and is produced: the second 2 is taken one level deeper, where `i == start`.' },
        { text: '`i > 0` would work just as well.', correct: false, why: 'Then a child equal to its parent\'s choice is skipped too, losing `[2, 2]` and `[1, 2, 2]`.' },
        { text: 'It is an optimisation only; without it the output is the same.', correct: false, why: 'Without it the output contains duplicates such as `[1, 2]` twice.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-perm', prompt: [{ t: 'p', text: 'Listing all permutations of $n$ distinct items with listing 3 takes:' }], options: [
        { text: '$Θ(n · n!)$', correct: true, why: 'Fewer than $e · n!$ nodes, each scanning $n$ items, plus $n!$ copies of length $n$; the output itself has size $n · n!$.' },
        { text: '$Θ(n!)$', correct: false, why: 'Each of the $n!$ answers has length $n$, so writing them down alone costs $n · n!$.' },
        { text: '$Θ(2ⁿ)$', correct: false, why: 'That is the number of subsets; $n!$ grows much faster ($10! ≈ 3.6 × 10⁶$ versus $2¹⁰ = 1024$).' },
        { text: '$Θ(nⁿ)$', correct: false, why: 'That counts sequences **with** repetition; the `used` array forbids repeats.' },
      ] },
      { type: 'mcq', id: 'mcq-prune', prompt: [{ t: 'p', text: 'Subset sum: find subsets of `nums` with sum `target`. You prune any path whose sum exceeds `target`. When is that prune safe?' }], options: [
        { text: 'When all numbers are non-negative: the sum can then only grow along a path.', correct: true, why: 'A monotone quantity past its limit stays past it, so the cut subtree has no answer.' },
        { text: 'Always: a sum above the target is never an answer.', correct: false, why: 'An **extension** may come back down: `[3, -2]` with target 1 is cut at `[3]`.' },
        { text: 'Only when the numbers are sorted.', correct: false, why: 'Sorting is what allows `break` instead of `continue`; safety of the cut itself comes from non-negativity.' },
        { text: 'Never; pruning by sum is a heuristic.', correct: false, why: 'With non-negative numbers it is provably safe.' },
      ] },
      { type: 'mcq', id: 'mcq-catalan', prompt: [{ t: 'p', text: 'How many balanced strings of 4 pairs of parentheses are there?' }], options: [
        { text: '14', correct: true, why: 'The Catalan number $C₄ = C(8, 4)/5 = 70/5 = 14$.' },
        { text: '16', correct: false, why: 'That is $2⁴$, the number of subsets of 4 items; it has nothing to do with balance.' },
        { text: '70', correct: false, why: '$C(8, 4) = 70$ counts strings with four of each bracket, balanced or not; dividing by $n + 1 = 5$ gives the balanced ones.' },
        { text: '256', correct: false, why: '$2⁸$ counts every string of length 8.' },
      ] },
      { type: 'mcq', id: 'mcq-queens', prompt: [{ t: 'p', text: 'In listing 6, what does the set of values $r + c$ represent?' }], options: [
        { text: 'The "/" anti-diagonals already holding a queen: cells on one such diagonal share $r + c$.', correct: true, why: 'Moving down-left increases $r$ and decreases $c$, keeping the sum fixed.' },
        { text: 'The "\\" diagonals.', correct: false, why: 'Those keep $r − c$ fixed (both coordinates grow together).' },
        { text: 'Occupied rows.', correct: false, why: 'Rows need no set: the search places exactly one queen per row by construction.' },
        { text: 'Squares attacked by a knight.', correct: false, why: 'Queens attack along rows, columns and diagonals only.' },
      ] },
      { type: 'mcq', id: 'mcq-word', prompt: [{ t: 'p', text: 'Word search marks a cell with `#` before exploring its neighbours. Why must it restore the letter afterwards, even when the word was not found from that cell?' }], options: [
        { text: 'Another path (from another start or another branch) may legitimately pass through that cell.', correct: true, why: 'The mark means "on the **current** path", not "visited forever"; once the path retreats, the cell is free again.' },
        { text: 'Python requires lists to be restored after recursion.', correct: false, why: 'Nothing in Python requires it; the algorithm does.' },
        { text: 'It does not need to: a cell that failed once fails forever.', correct: false, why: 'Whether a cell works depends on which cells are already used and on the index into the word; `ABCCED` would be missed in some orders.' },
        { text: 'To make the search $O(R · C)$.', correct: false, why: 'Word search is exponential in the word length in the worst case either way.' },
      ] },
    ],
    conceptual: [
      { id: 'con-template', question: 'Explain the choose / explore / unchoose template and prove that, with shared state, it visits every node of the state-space tree once and leaves the state unchanged.',
        modelAnswer: [{ t: 'p', text: 'A node is a partial solution; its children are its one-step extensions. The function, called with the state of node $v$, records $v$ if it is complete and otherwise, for each child, applies the choice (choose), recurses (explore) and reverses the choice (unchoose). Induction on subtree height: a leaf returns with the state untouched. For an inner node, by the hypothesis each recursive call visits its child\'s subtree once and returns with the child\'s state; unchoose turns it back into $v$\'s state, so the next child starts correctly. Subtrees of different children are disjoint, so every node is visited once, and the state is restored when the call returns. The template needs a copy when recording, because the shared state keeps changing.' }],
        rubric: ['Defines node, children, completion.', 'Induction on height with the restore argument.', 'Mentions copying on record.'] },
      { id: 'con-prune', question: 'What makes a prune safe? Give one safe prune and one unsafe prune, with a counterexample for the unsafe one.',
        modelAnswer: [{ t: 'p', text: 'A prune is safe when the removed subtree contains no answer (for optimisation: no better answer). It is usually proved with a monotone quantity that, once past a limit, stays past it in every extension. Safe: in combination sum with positive candidates sorted increasingly, if `cands[i] > remaining`, every later candidate is too large and every deeper choice adds more, so `break`. Safe: in n-queens an attacked column stays attacked when more queens are added. Unsafe: in subset sum with negative numbers, cutting when the sum exceeds the target loses answers: `[3, -2]`, target 1, is cut at `[3]` (sum 3) although `[3, -2]` sums to 1.' }],
        rubric: ['States the "no answer in the subtree" criterion.', 'Monotonicity as the proof tool.', 'Correct counterexample with negatives.'] },
      { id: 'con-bounds', question: 'Give and justify the sizes of the subset, combination and permutation trees, and explain why listing permutations in Θ(n · n!) is optimal.',
        modelAnswer: [{ t: 'p', text: 'Subsets: with "add a later index" children every node is a distinct subset, $2ⁿ$ nodes. Combinations of size $k$ with the counting bound: every node can be completed, so there are at most $k + 1$ nodes per answer, $O(k · C(n, k))$. Permutations: depth $d$ has $n!/(n − d)!$ nodes, and $Σ n!/j! < e · n!$; each node scans $n$ items, giving $Θ(n · n!)$. Any algorithm that outputs all permutations writes $n!$ lists of length $n$, so it needs $Ω(n · n!)$: the backtracking is optimal up to a constant.' }],
        rubric: ['Exact counts or bounds for all three.', 'The $e · n!$ sum.', 'Output-size lower bound.'] },
    ],
    codingExercises: [
      { id: 'ex-comb-sum-3', prompt: [{ t: 'p', text: 'Write `combination_sum3(k, n)`: all sets of $k$ **distinct** numbers from 1–9 that add up to $n$, each as an increasing list, in lexicographic order. Prune when the sum overshoots.' }],
        starterCode: `def combination_sum3(k, n):
    # your code here
    pass`,
        solution: `def combination_sum3(k, n):
    out, path = [], []
    def backtrack(start, remaining):
        if len(path) == k:
            if remaining == 0:
                out.append(path[:])
            return
        for x in range(start, 10):
            if x > remaining:
                break                     # increasing values: all later x are larger too
            path.append(x)
            backtrack(x + 1, remaining - x)
            path.pop()
    backtrack(1, n)
    return out`,
        tests: [
          { input: 'combination_sum3(3, 7)', expected: '[[1, 2, 4]]' },
          { input: 'combination_sum3(3, 9)', expected: '[[1, 2, 6], [1, 3, 5], [2, 3, 4]]' },
          { input: 'combination_sum3(4, 1)', expected: '[]' },
          { input: 'combination_sum3(9, 45)', expected: '[[1, 2, 3, 4, 5, 6, 7, 8, 9]]' },
        ] },
      { id: 'ex-no-adjacent-ones', prompt: [{ t: 'p', text: 'Write `no_adjacent_ones(n)`: all binary strings of length $n$ with no two consecutive `1`s, in increasing order. Prune instead of filtering. (Their number is a Fibonacci number: 2, 3, 5, 8, … for $n = 1, 2, 3, 4$.)' }],
        starterCode: `def no_adjacent_ones(n):
    # your code here
    pass`,
        solution: `def no_adjacent_ones(n):
    out, path = [], []
    def backtrack():
        if len(path) == n:
            out.append(''.join(path))
            return
        path.append('0')
        backtrack()
        path.pop()
        if not path or path[-1] == '0':   # a 1 may not follow a 1
            path.append('1')
            backtrack()
            path.pop()
    backtrack()
    return out`,
        tests: [
          { input: 'no_adjacent_ones(1)', expected: "['0', '1']" },
          { input: 'no_adjacent_ones(3)', expected: "['000', '001', '010', '100', '101']" },
          { input: 'len(no_adjacent_ones(10))', expected: '144' },
          { input: 'no_adjacent_ones(0)', expected: "['']" },
        ] },
      { id: 'ex-beautiful', prompt: [{ t: 'p', text: 'A permutation `p` of $1 … n$ is **beautiful** if for every position $i$ (1-based) `p[i]` divides $i$ or $i$ divides `p[i]`. Write `count_arrangements(n)` for $n ≤ 12$, pruning as soon as a position breaks the rule.' }],
        starterCode: `def count_arrangements(n):
    # your code here
    pass`,
        solution: `def count_arrangements(n):
    used = [False] * (n + 1)
    def place(i):                     # fill position i (1-based)
        if i > n:
            return 1
        total = 0
        for v in range(1, n + 1):
            if not used[v] and (v % i == 0 or i % v == 0):
                used[v] = True
                total += place(i + 1)
                used[v] = False
        return total
    return place(1)`,
        tests: [
          { input: 'count_arrangements(1)', expected: '1' },
          { input: 'count_arrangements(2)', expected: '2' },
          { input: 'count_arrangements(3)', expected: '3' },
          { input: 'count_arrangements(6)', expected: '36' },
          { input: 'count_arrangements(10)', expected: '700' },
        ] },
    ],
    masteryChallenge: {
      id: 'backtracking/add-operators', title: 'Expression add operators', level: 'interview', patterns: ['backtracking'],
      statement: [{ t: 'p', text: 'Given a digit string `num` and an integer `target`, insert `+`, `-` or `*` between digits (or nothing, to join digits into a longer number) so that the expression evaluates to `target` with normal precedence (`*` before `+` and `-`). Numbers may not have leading zeros (`05` is not allowed, `0` is). Return all such expressions, sorted.' }],
      examples: [
        { input: 'num = "123", target = 6', output: '["1*2*3", "1+2+3"]' },
        { input: 'num = "105", target = 5', output: '["1*0+5", "10-5"]' },
        { input: 'num = "00", target = 0', output: '["0*0", "0+0", "0-0"]' },
      ],
      constraints: ['$1 ≤ len(num) ≤ 10$', '$−2³¹ ≤ target ≤ 2³¹ − 1$'],
      hints: [
        'Each of the $n − 1$ gaps gets one of four choices: $4^(n − 1)$ expressions. Evaluating each from scratch costs $O(n)$.',
        'Build the expression left to right and keep its value as you go. `+` and `-` are easy. What breaks with `*`?',
        'Keep the value of the **last term** too. Appending `* x` changes the value from $v$ to $v − last + last · x$, and the new last term is $last · x$.',
        'A number that starts with `0` must be exactly `0`: stop extending it.',
      ],
      bruteForce: {
        idea: 'Try all $4^(n − 1)$ gap choices, reject leading zeros, and evaluate with Python\'s `eval`.',
        code: `from itertools import product
import re

def add_operators(num, target):
    out = []
    for ops in product(['', '+', '-', '*'], repeat=len(num) - 1):
        expr = num[0] + ''.join(op + d for op, d in zip(ops, num[1:]))
        if any(len(t) > 1 and t[0] == '0' for t in re.split(r'[-+*]', expr)):
            continue                      # leading zero in some operand
        if eval(expr) == target:
            out.append(expr)
    return sorted(out)`,
        time: '$O(n · 4ⁿ)$', space: '$O(n)$ + output',
      },
      optimized: {
        idea: 'Backtracking over the next operand, carrying the running value and the last multiplicative term so each step is $O(1)$ apart from the string.',
        code: `def add_operators(num, target):
    out = []
    n = len(num)
    def go(i, expr, value, last):
        if i == n:
            if value == target:
                out.append(expr)
            return
        for j in range(i, n):
            if j > i and num[i] == '0':
                break                                  # no operand with a leading zero
            s = num[i:j + 1]
            x = int(s)
            if i == 0:
                go(j + 1, s, x, x)                     # the first operand has no operator
            else:
                go(j + 1, expr + '+' + s, value + x, x)
                go(j + 1, expr + '-' + s, value - x, -x)
                go(j + 1, expr + '*' + s, value - last + last * x, last * x)
    go(0, '', 0, 0)
    return sorted(out)`,
        time: '$O(n · 4ⁿ)$ worst case', space: '$O(n)$ depth + output',
      },
      whyItWorks: [
        { t: 'p', text: '**Completeness and uniqueness.** An expression is determined by how the digits are grouped into operands and which operator precedes each operand after the first. The search chooses the next operand (its end $j$) and, for every operand after the first, one of three operators, so each expression corresponds to exactly one path. The leading-zero `break` is safe: if `num[i]` is `0`, every operand longer than one digit starting at $i$ is forbidden.' },
        { t: 'p', text: '**The value invariant.** Write the expression so far as $T₁ ± T₂ ± … ± Tₘ$, where each term $Tⱼ$ is a product of operands. Invariant: `value` $= T₁ ± … ± Tₘ$ and `last` is the signed last term $±Tₘ$. Appending `+ x` adds a new term $x$; `- x` adds the term $−x$. Appending `* x` extends the last term: the new expression has the same terms except that $±Tₘ$ becomes $±Tₘ · x$, so the value becomes `value - last + last * x` and the last term `last * x`. The invariant holds at each step, so at the end `value` is the true value under normal precedence. The state is passed as immutable arguments (strings and ints), so nothing needs undoing. The tree has at most $4^(n − 1)$ leaves and building each string costs $O(n)$.' },
      ],
      tests: [
        { input: "add_operators('123', 6)", expected: "['1*2*3', '1+2+3']" },
        { input: "add_operators('232', 8)", expected: "['2*3+2', '2+3*2']" },
        { input: "add_operators('105', 5)", expected: "['1*0+5', '10-5']" },
        { input: "add_operators('00', 0)", expected: "['0*0', '0+0', '0-0']" },
        { input: "add_operators('3456237490', 9191)", expected: '[]' },
        { input: "add_operators('5', 5)", expected: "['5']" },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Backtracking** = depth-first search of an implicit **state-space tree**: node = partial solution, child = one more choice, leaf = complete or dead. Memory is the depth; time is nodes × work per node.',
      '**Template:** if complete, record a **copy** and return; for each choice: skip it if it cannot lead to an answer, **choose**, **explore**, **unchoose** (undo every change, in reverse order).',
      '**Sizes:** subsets $2ⁿ$ ($Θ(n · 2ⁿ)$ to list); combinations $C(n, k)$ (bound the loop by what is left); permutations $n!$ with fewer than $e · n!$ nodes ($Θ(n · n!)$, optimal). Catalan $Cₙ = C(2n, n)/(n + 1) ≈ 4ⁿ$ for nested structures.',
      '**Duplicates:** sort, then skip `i > start and a[i] == a[i - 1]` (subsets) or `a[i] == a[i - 1] and not used[i - 1]` (permutations). Siblings only, never parent and child.',
      '**Pruning is safe** when the cut subtree has no answer; prove it with a monotone quantity. Negative numbers break sum pruning. `break` needs sorted order; otherwise `continue`.',
      '**Constraint search:** keep $O(1)$ conflict sets (n-queens: columns, $r − c$, $r + c$; Sudoku: rows, columns, boxes) and branch on the most constrained choice.',
      '**Grids:** mark a cell when entering, restore it when leaving (it may be used by another path).',
      'Pruning does not change an exponential output size. Repeated states with a count/yes-no answer → memoize (DP); $n ≤ 40$ subset sums → meet in the middle.',
    ],
    complexity: [
      { operation: 'subsets / combinations', worst: '$Θ(n · 2ⁿ)$ / $O(k · C(n, k))$', space: '$O(n)$', why: 'Every node is (or reaches) an answer.' },
      { operation: 'permutations', worst: '$Θ(n · n!)$', space: '$O(n)$', why: '$< e · n!$ nodes, $O(n)$ each; output size.' },
      { operation: 'parentheses', worst: '$Θ(n · Cₙ)$', space: '$O(n)$', why: 'No dead ends; $Cₙ$ answers of length $2n$.' },
      { operation: 'n-queens / Sudoku / word search', worst: 'exponential', space: 'depth', why: 'Bounded by the unpruned tree; real cost depends on pruning and order.' },
    ],
    templates: [
      { id: 'tpl-backtrack', title: 'Choose / explore / unchoose', code: `out, path = [], []
def backtrack(start):
    if is_complete(path):
        out.append(path[:])              # copy
        return
    for i in range(start, len(items)):
        if not can_extend(path, items[i]):
            continue                     # or break, if failure is monotone in i
        path.append(items[i])            # choose
        backtrack(i + 1)                 # explore (i to allow reuse; 0 + used[] for permutations)
        path.pop()                       # unchoose
backtrack(0)` },
      { id: 'tpl-dup', title: 'Skip equal siblings (sorted input)', code: `for i in range(start, len(a)):
    if i > start and a[i] == a[i - 1]:
        continue
    path.append(a[i]); backtrack(i + 1); path.pop()` },
      { id: 'tpl-perm', title: 'Permutations with a used array', code: `def backtrack():
    if len(path) == len(a):
        out.append(path[:]); return
    for i in range(len(a)):
        if used[i]:
            continue
        used[i] = True; path.append(a[i])
        backtrack()
        path.pop(); used[i] = False` },
    ],
  },

  flashcards: [
    { id: 'fc-what', front: 'What is backtracking?', back: 'Depth-first search of the tree of partial solutions: extend by one choice, and undo the choice when it cannot lead to an answer.' },
    { id: 'fc-template', front: 'The three steps inside the loop?', back: 'Choose (apply), explore (recurse), unchoose (undo exactly what was applied).' },
    { id: 'fc-copy', front: 'Why `path[:]` when recording?', back: 'The search keeps mutating the one shared list; storing it stores a reference that ends up empty.' },
    { id: 'fc-cost', front: 'Cost of a backtracking search?', back: 'Nodes visited × work per node (+ copying answers). Space = depth.' },
    { id: 'fc-subsets', front: 'How many subsets, and the cost to list them?', back: '$2ⁿ$; $Θ(n · 2ⁿ)$.' },
    { id: 'fc-perms', front: 'Nodes in the permutation tree?', back: '$Σ n!/(n − d)!$ over depths $d$, less than $e · n!$. Listing costs $Θ(n · n!)$.' },
    { id: 'fc-comb-bound', front: 'Pruning bound for combinations?', back: 'Try value $x$ only if enough values remain: $x ≤ n − need + 1$.' },
    { id: 'fc-dup', front: 'Skip rule for subsets of a multiset?', back: 'Sort; skip `i > start and a[i] == a[i - 1]` (equal siblings only).' },
    { id: 'fc-safe', front: 'When is a prune safe?', back: 'When the removed subtree contains no answer, usually shown by a quantity that can only move one way.' },
    { id: 'fc-neg', front: 'Counterexample to sum pruning?', back: '`[3, -2]`, target 1: cutting at sum 3 > 1 loses `[3, -2]`.' },
    { id: 'fc-queens', front: 'n-queens conflict check in O(1)?', back: 'Sets of used columns, $r − c$ and $r + c$.' },
    { id: 'fc-catalan', front: 'Number of balanced strings of n pairs?', back: 'Catalan $Cₙ = C(2n, n)/(n + 1)$: 1, 2, 5, 14, 42, …' },
    { id: 'fc-grid', front: 'Word search: why unmark a cell?', back: 'The mark means "on the current path"; other paths may use the cell.' },
  ],
};
