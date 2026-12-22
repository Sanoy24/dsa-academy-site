// Chapter 21 · Trees and Binary Trees. Data only (schema v1): no functions, no markup.
import { TREE } from '../snippets.js';

// The running example: A(B, C), B(D, E), C(·, F), E(G, ·).
const T1 = { kind: 'tree', root: 'A', nodes: [
  { id: 'A', label: 'A', children: ['B', 'C'] },
  { id: 'B', label: 'B', children: ['D', 'E'] },
  { id: 'C', label: 'C', children: [null, 'F'] },
  { id: 'D', label: 'D' },
  { id: 'E', label: 'E', children: ['G', null] },
  { id: 'F', label: 'F' },
  { id: 'G', label: 'G' },
] };

// 1(2(4, 5), 3): listing 2's tree.
const T5 = (highlight) => ({ kind: 'tree', root: '1', highlight, nodes: [
  { id: '1', label: '1', children: ['2', '3'] },
  { id: '2', label: '2', children: ['4', '5'] },
  { id: '3', label: '3' },
  { id: '4', label: '4' },
  { id: '5', label: '5' },
] });

export default {
  schemaVersion: 1,
  id: 'trees',

  // A — objectives
  objectives: [
    'Use tree vocabulary precisely: root, parent, child, sibling, leaf, internal node, ancestor, descendant, subtree, edge, path, depth, level and height.',
    'Prove the basic counting facts: a tree with $n$ nodes has $n − 1$ edges, a binary tree with $n$ nodes has $n + 1$ empty child links, and a full binary tree has one more leaf than internal nodes.',
    'Tell full, complete, perfect, balanced and degenerate binary trees apart, and prove that a binary tree with $n$ nodes has height between $⌊log₂ n⌋$ and $n − 1$.',
    'Represent trees as linked nodes, as an array (for complete trees), and as nodes with a list of children, and say what each representation costs.',
    'Write recursive functions on binary trees (size, height, leaves, equality, mirror, balance) by combining the answers for the two subtrees, and argue their correctness by structural induction.',
    'Analyse tree recursion: $O(n)$ time when each node does $O(1)$ work, $O(h)$ stack space, and why a degenerate tree breaks Python\'s recursion limit.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    recursion: 'A tree is defined recursively (a root plus subtrees), so almost every tree function is recursive. You need base cases, "trust the recursive call", and the call stack picture of how recursive calls nest.',
    'linked-lists': 'A tree node is a linked-list node with two `next` pointers instead of one. You need nodes, references, `None` as "no node", and the habit of checking for `None` before following a reference.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Open your file manager. The disk has a top folder; inside it are folders such as `home` and `etc`; inside `home` are more folders, and so on, until you reach files that contain nothing further. Every folder except the top one sits inside exactly one other folder. Nobody has to explain this structure to you: it is a **tree**.' },
    { t: 'p', text: 'Arrays, linked lists, stacks and queues are **linear**: every element has at most one successor. A tree lets an element have several successors, which is exactly what a **hierarchy** needs: folders and files, a company\'s org chart, the sections of this book, the HTML elements of a web page, the structure of the expression `(3 + 4) × 2`. Trees also give us structures that are fast for reasons a list cannot match: a balanced tree with a million nodes is only about 20 levels deep, so anything that walks from the top to the bottom takes about 20 steps.' },
    { t: 'p', text: 'This chapter builds the vocabulary, the counting facts and the recursive way of thinking that every later tree chapter relies on: [Tree Traversals](#tree-traversals), [Binary Search Trees](#binary-search-trees), heaps, tries and tree DP.' },
    { t: 'predict', prompt: 'Every folder except the top one is inside exactly one folder. A disk has 1,000 folders in total. How many "is directly inside" relationships are there?', accept: ['999'], numeric: true, placeholder: 'a number', explain: '**999.** Each folder except the top one is directly inside exactly one folder, so it contributes exactly one relationship; the top folder contributes none. That is the first fact this chapter proves: a tree with $n$ nodes has $n − 1$ edges.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'What a tree is, and the words for its parts', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **rooted tree** is a set of **nodes** connected by **edges** such that one node is the **root**, and every other node has exactly one **parent**: the node directly above it. If $p$ is the parent of $c$, then $c$ is a **child** of $p$, and the edge $p → c$ connects them. Following parents upwards from any node always ends at the root; there are no cycles.' },
        { t: 'figure', diagram: T1, caption: 'The running example. A is the root. B and C are A\'s children, so B and C are **siblings**. D, F and G are **leaves** (no children); A, B, C and E are **internal** nodes. C has only a right child and E only a left child.' },
        { t: 'table', head: ['Term', 'Meaning', 'In the figure'], rows: [
          ['root', 'the one node with no parent', 'A'],
          ['parent / child', 'the endpoints of one edge, upper and lower', 'B is the parent of D and E'],
          ['siblings', 'nodes with the same parent', 'B and C; D and E'],
          ['leaf', 'a node with no children (also called an external node)', 'D, F, G'],
          ['internal node', 'a node with at least one child', 'A, B, C, E'],
          ['ancestor / descendant', 'a node on the path up to the root / any node below', 'A, B and E are ancestors of G; G is a descendant of all three'],
          ['subtree of $v$', '$v$ together with all its descendants', 'the subtree of B is {B, D, E, G}'],
          ['path', 'a sequence of nodes, each joined to the next by an edge; its **length** is the number of edges', 'A → B → E → G has length 3'],
          ['degree of a node', 'the number of children it has', 'A: 2, C: 1, D: 0'],
        ], caption: 'Some books count a node as its own ancestor; this course does not, except where a problem says so (lowest common ancestor does).' },
        { t: 'h', text: 'Depth, level and height' },
        { t: 'p', text: 'The **depth** of a node is the number of edges on the path from the root to it: the root has depth 0, A\'s children depth 1, and so on. All nodes of the same depth form a **level**. The **height** of a node is the number of edges on the longest path from it down to a leaf; a leaf has height 0. The **height of a tree** is the height of its root, which equals the largest depth of any node.' },
        { t: 'table', head: ['Node', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], rows: [
          ['depth', '0', '1', '1', '2', '2', '2', '3'],
          ['height', '3', '2', '1', '0', '1', '0', '0'],
        ], caption: 'Depth is measured from the top, height from the bottom. The tree\'s height is 3: the root\'s height, and also G\'s depth.' },
        { t: 'callout', tone: 'warning', title: 'Edges or nodes? Fix the convention first', blocks: [
          { t: 'p', text: 'This course measures height in **edges**, so a single node has height 0 and, for the formulas to work, the **empty tree has height −1**. Many problem statements, including LeetCode\'s "maximum depth", count **nodes** on the longest path instead, which is the height plus one. Both are fine; mixing them causes off-by-one errors. In an interview, say which one you mean.' },
        ] },
      ],
    },
    {
      id: 'facts', title: 'Counting facts every tree obeys', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'A tree with n nodes has exactly n − 1 edges', blocks: [
          { t: 'p', text: 'Assign each edge to its lower endpoint, the child. Every node except the root is the child end of **exactly one** edge (the edge to its unique parent), and the root is the child end of none. So the assignment is a one-to-one match between edges and non-root nodes, and there are $n − 1$ of those. ∎' },
        ] },
        { t: 'p', text: 'Two consequences. Tree algorithms that touch every node and every edge once are $O(n)$, because edges are not an extra term. And between any two nodes there is exactly **one** path that never repeats a node (go up from each to their lowest common ancestor and join the two halves), which is why "the path from the root to $x$" is well defined.' },
        { t: 'h', text: 'Binary trees, defined recursively' },
        { t: 'p', text: 'A **binary tree** is either **empty**, or a root node together with two binary trees, its **left subtree** and its **right subtree**. Each node therefore has at most two children, and they are distinguished: a node with only a left child is a different binary tree from a node with only a right child. In code, the empty tree is `None`.' },
        { t: 'p', text: 'This recursive definition is the key to the whole chapter. Every binary tree is either `None` or "a node, a left binary tree, a right binary tree", so a function on binary trees needs exactly two cases, and the second may call itself on the two subtrees, which are smaller trees.' },
        { t: 'callout', tone: 'proof', title: 'A binary tree with n nodes has n + 1 empty child links', blocks: [
          { t: 'p', text: 'Each node has two child slots (`left` and `right`): $2n$ slots in total. A slot is filled exactly when it holds an edge, and there are $n − 1$ edges. So $2n − (n − 1) = n + 1$ slots hold `None`. ∎ In the running example, 7 nodes leave 8 empty slots: D, F and G have two each, C and E one each.' },
        ] },
        { t: 'p', text: 'This matters for cost: a recursive function that is called on every child slot, including the empty ones, makes $n + (n + 1) = 2n + 1$ calls on a tree of $n$ nodes. Still $O(n)$, and the `None` calls are where the base case does its work.' },
      ],
    },
    {
      id: 'shapes', title: 'Shapes: full, perfect, complete, balanced, degenerate', label: 'essential',
      blocks: [
        { t: 'p', text: 'The same number of nodes can be arranged in very different shapes, and the shape decides the height, which decides the cost of walking from the root to a leaf. These names come up constantly; they are not interchangeable.' },
        { t: 'table', head: ['Shape', 'Definition', 'Why it matters'], rows: [
          ['**full** (or proper)', 'every node has 0 or 2 children, never 1', 'expression trees, Huffman trees; leaves = internal + 1'],
          ['**perfect**', 'every internal node has 2 children and all leaves have the same depth', 'the most nodes for its height: $2^(h+1) − 1$'],
          ['**complete**', 'every level is full except possibly the last, which is filled from the left with no gaps', 'stores in an array with no gaps: this is how heaps are kept'],
          ['**height-balanced**', 'at every node, the heights of the two subtrees differ by at most 1', 'height stays $O(log n)$ (AVL trees keep this property)'],
          ['**degenerate** (or skewed)', 'every node has at most one child', 'it is a linked list: height $n − 1$'],
        ] },
        { t: 'figure', diagram: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '1', children: ['b', 'c'] },
          { id: 'b', label: '2', children: ['d', 'e'] },
          { id: 'c', label: '3', children: ['f', null] },
          { id: 'd', label: '4' }, { id: 'e', label: '5' }, { id: 'f', label: '6' },
        ] }, caption: '**Complete**, not perfect and not full: the last level is filled from the left (4, 5, 6) and node 3 has one child. It is also height-balanced.' },
        { t: 'figure', diagram: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '1', children: ['b', 'c'] },
          { id: 'b', label: '2', children: [null, 'e'] },
          { id: 'c', label: '3', children: ['f', 'g'] },
          { id: 'e', label: '5' }, { id: 'f', label: '6' }, { id: 'g', label: '7' },
        ] }, caption: '**Not complete:** the last level has a gap at the far left (2 has no left child). It is still height-balanced: at node 2 the heights are −1 and 0.' },
        { t: 'callout', tone: 'proof', title: 'In a full binary tree, leaves = internal nodes + 1', blocks: [
          { t: 'p', text: 'Let $I$ be the number of internal nodes and $L$ the number of leaves, so $n = I + L$. In a full tree every internal node has exactly two children, so there are $2I$ edges. A tree has $n − 1$ edges, so $2I = I + L − 1$, which gives $L = I + 1$. ∎ An expression such as `(3 + 4) × 2` has 3 numbers (leaves) and 2 operators (internal nodes).' },
        ] },
        { t: 'callout', tone: 'counterexample', title: '"Balanced at the root" is not "balanced"', blocks: [
          { t: 'p', text: 'Give the root a left chain 2 → 3 → 4 and a right chain 5 → 6 → 7, each going straight down. The root\'s two subtrees both have height 2, so the root looks balanced. But node 2 has a left subtree of height 1 and an empty right subtree (height −1): a difference of 2. The definition says **every** node, and checking only the root misses this. Worked example 4 draws this tree and builds the correct check.' },
        ] },
      ],
    },
    {
      id: 'height', title: 'How tall can a tree with n nodes be?', label: 'essential',
      blocks: [
        { t: 'p', text: 'Tree operations that walk from the root down one path cost $O(h)$, where $h$ is the height. So the question "how does $h$ relate to $n$?" decides whether such an operation is fast. The answer has two ends.' },
        { t: 'callout', tone: 'proof', title: 'Level d holds at most 2ᵈ nodes', blocks: [
          { t: 'p', text: 'By induction on $d$. Level 0 is just the root: $1 = 2⁰$. If level $d$ has at most $2ᵈ$ nodes, each has at most 2 children, and every node on level $d + 1$ is a child of one on level $d$, so level $d + 1$ has at most $2 · 2ᵈ = 2^(d+1)$ nodes. ∎' },
        ] },
        { t: 'p', text: 'Adding up levels $0$ to $h$: a binary tree of height $h$ has at most $1 + 2 + 4 + … + 2ʰ = 2^(h+1) − 1$ nodes (the geometric sum from [Math You Need](#math-foundations)), and the perfect tree reaches it. Turning this around gives the **minimum height** for $n$ nodes:' },
        { t: 'formula', text: 'n ≤ 2^(h+1) − 1   ⟹   h ≥ log₂(n + 1) − 1   ⟹   h ≥ ⌊log₂ n⌋', caption: 'Height is an integer, so $h ≥ ⌈log₂(n + 1)⌉ − 1$, which equals $⌊log₂ n⌋$ for every $n ≥ 1$. Check: $n = 7$ gives 2 (a perfect tree), $n = 8$ gives 3.' },
        { t: 'p', text: 'The **maximum height** is $n − 1$: a degenerate tree, one node per level. Both ends are reached, so for an arbitrary binary tree the honest statement is $⌊log₂ n⌋ ≤ h ≤ n − 1$. A complete tree has height exactly $⌊log₂ n⌋$: its first $h$ levels are full ($2ʰ − 1$ nodes) and the last level has at least one node, so $2ʰ ≤ n ≤ 2^(h+1) − 1$.' },
        { t: 'table', head: ['$n$', 'minimum height $⌊log₂ n⌋$', 'maximum height $n − 1$'], rows: [
          ['15', '3', '14'],
          ['1,000', '9', '999'],
          ['1,000,000', '19', '999,999'],
          ['10⁹', '29', '999,999,999'],
        ], caption: 'The gap between a bushy tree and a stick is the gap between 20 steps and a million steps. Keeping trees bushy is what balanced search trees are for ([Balanced Trees and AVL Rotations](#avl-trees)).' },
        { t: 'callout', tone: 'interview', title: 'Say O(h), then say what h is', blocks: [
          { t: 'p', text: 'For any operation that walks one root-to-leaf path, state the cost as $O(h)$ and then qualify it: "$O(log n)$ if the tree is balanced, $O(n)$ in the worst case." Quoting $O(log n)$ for an arbitrary binary tree is one of the most common mistakes in tree interviews.' },
        ] },
      ],
    },
    {
      id: 'representations', title: 'Representing trees in code', label: 'essential',
      blocks: [
        { t: 'h', text: 'Linked nodes (the default)' },
        { t: 'p', text: 'Each node is an object holding a value and references to its children. This is the representation interview problems use, and it is a direct extension of a linked-list node:' },
        { t: 'code', code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left      # a TreeNode, or None for an empty left subtree
        self.right = right`, caption: 'A tree is identified with its root: "the tree `root`" means the root node and everything reachable from it.' },
        { t: 'p', text: 'Memory: one object per node. Measured on CPython 3.13 (64-bit), a three-field node takes **56 bytes with `__slots__`** and about **96 bytes without** (the per-instance attribute dictionary costs the difference), plus the value object itself. Inserting or removing a node only changes references, never shifts anything.' },
        { t: 'h', text: 'An array, for complete trees' },
        { t: 'p', text: 'Number the nodes level by level, left to right, starting at 0. In a complete tree there are no gaps in this numbering, so the nodes fit exactly in an array of length $n$, and the links become arithmetic:' },
        { t: 'formula', text: 'left(i) = 2i + 1     right(i) = 2i + 2     parent(i) = ⌊(i − 1) / 2⌋', caption: 'Why: level $d$ starts at index $2ᵈ − 1$. The $k$-th node of level $d$ (counting from 0) is at $i = 2ᵈ − 1 + k$; its left child is the $2k$-th node of level $d + 1$, at $2^(d+1) − 1 + 2k = 2i + 1$.' },
        { t: 'figure', diagram: { kind: 'array', values: [10, 20, 30, 40, 50, 60], pointers: { i: 1, '2i+1': 3, '2i+2': 4 } }, caption: 'The complete tree 10 → (20, 30), 20 → (40, 50), 30 → (60, ·) as an array. Node 20 is at index 1; its children are at 3 and 4. No references are stored at all.' },
        { t: 'p', text: 'This is how a heap is stored ([Heaps and Priority Queues](#heaps)): compact, cache-friendly and pointer-free. For a non-complete tree the gaps waste slots, and a degenerate tree of $n$ nodes going right would need an array of length $2ⁿ − 1$, so the array layout is only for (nearly) complete trees.' },
        { t: 'h', text: 'Parent pointers and general trees' },
        { t: 'p', text: 'Adding a `parent` field lets you walk **up** in $O(1)$ per step (useful for "the next node in order" and for deleting nodes), at the cost of one more reference to keep correct during every change. A **general tree**, where a node can have any number of children (folders, the DOM, an org chart), stores a list of children per node: `self.children = []`. Recursion then loops over the list instead of making two calls.' },
        { t: 'table', head: ['Representation', 'Space', 'Child access', 'Parent access', 'Best for'], rows: [
          ['linked nodes (`left`, `right`)', '$O(n)$, one object per node', '$O(1)$', 'not available (walk from the root)', 'almost everything; interview problems'],
          ['linked nodes + `parent`', '$O(n)$, one more field', '$O(1)$', '$O(1)$', 'successor queries, deletions, LCA by walking up'],
          ['array (level order)', '$n$ slots if complete, up to $2ⁿ − 1$ if not', '$O(1)$ by arithmetic', '$O(1)$ by arithmetic', 'heaps and other complete trees'],
          ['list of children', '$O(n)$', '$O(1)$ to the list', 'not available', 'general trees: files, DOM, org charts'],
        ] },
      ],
    },
    {
      id: 'recursion', title: 'Thinking recursively about trees', label: 'essential',
      blocks: [
        { t: 'p', text: 'Because a binary tree is "empty, or a node with two subtrees", most questions about a tree reduce to the same question about its two subtrees. The template has two parts:' },
        { t: 'list', ordered: true, items: [
          '**Base case:** what is the answer for the empty tree (`None`)? Choose it so that the combining step works when a child is missing.',
          '**Recursive case:** assume the function already returns the right answer for `root.left` and `root.right` (trust the recursive call), and combine those two answers with `root.val`.',
        ] },
        { t: 'table', head: ['Question', 'Empty tree', 'Combine'], rows: [
          ['number of nodes', '0', '`1 + size(L) + size(R)`'],
          ['height (edges)', '−1', '`1 + max(height(L), height(R))`'],
          ['sum of values', '0', '`root.val + total(L) + total(R)`'],
          ['largest value', '−∞', '`max(root.val, mx(L), mx(R))`'],
          ['number of leaves', '0', '1 if both children are `None`, else `leaves(L) + leaves(R)`'],
          ['are two trees equal?', 'both empty: yes; one empty: no', 'equal roots and equal left subtrees and equal right subtrees'],
        ], caption: 'The base value is the **identity** of the combining operation: 0 for +, −∞ for max. Height uses −1 so that a leaf gets $1 + max(−1, −1) = 0$.' },
        { t: 'callout', tone: 'proof', title: 'Why these functions are correct: structural induction', blocks: [
          { t: 'p', text: 'Induction on the number of nodes ([Proving Code Correct](#correctness-and-invariants)), shaped like the definition. **Base:** the function is right on the empty tree, by inspection of the base case. **Step:** take a non-empty tree. Its two subtrees each have fewer nodes, so by the inductive hypothesis the recursive calls return the right answers for them. If the combining formula is right whenever its inputs are right (for size: the tree\'s nodes are the root plus the nodes of the two disjoint subtrees, so $1 + size(L) + size(R)$), the function is right on the whole tree. ∎ For every function in this chapter, the proof is this paragraph plus one sentence about why the combine step is right.' },
        ] },
        { t: 'h', text: 'Cost: O(n) time, O(h) space' },
        { t: 'p', text: '**Time.** The function is called once per node and once per empty child slot: $2n + 1$ calls ($n + 1$ empty slots, from the counting facts). If each call does $O(1)$ work outside its recursive calls, the total is $O(n)$. **Space.** The calls that are active at the same moment form one root-to-node path, so the call stack holds at most $h + 2$ frames (the path plus one `None` call): $O(h)$ auxiliary space, which is $O(log n)$ for a balanced tree and $O(n)$ for a degenerate one.' },
        { t: 'p', text: 'Measured on CPython 3.13: recursive `size` over a perfect tree of $2²⁰ − 1 ≈ 10⁶$ nodes takes 0.20 s and never goes deeper than 21 frames. The same function on a degenerate tree of 5,000 nodes raises `RecursionError`, because CPython\'s default limit is 1,000 frames ([Stacks](#stacks)). `sys.setrecursionlimit(20_000)` makes it work; the robust fix is an explicit stack, which [Tree Traversals](#tree-traversals) builds.' },
        { t: 'callout', tone: 'tip', title: 'Return what the parent needs', blocks: [
          { t: 'p', text: 'Sometimes the answer for a tree cannot be computed from the subtrees\' answers alone. "Is the tree balanced?" needs the subtrees\' **heights** too, and "how long is the longest path?" needs the longest path that goes **down** from each child. The fix is to make the recursive function return more than the final question asks for, such as a pair `(balanced, height)`. Worked example 4 and the diameter problem use this; it is the seed of [Tree DP](#tree-dp).' },
        ] },
      ],
    },
    {
      id: 'uses', title: 'Where trees appear, and when not to use one', label: 'essential',
      blocks: [
        { t: 'table', head: ['Use', 'What the tree models'], rows: [
          ['file systems', 'folders contain folders and files (a general tree)'],
          ['the DOM', 'each HTML element contains child elements'],
          ['compilers and calculators', 'an expression `(3 + 4) × 2` as a full binary tree: operators inside, numbers at the leaves'],
          ['databases and file indexes', 'B-trees: very wide balanced trees, so a lookup touches only 3 or 4 disk pages'],
          ['ordered maps and sets', 'balanced binary search trees (Java `TreeMap`, C++ `std::map`)'],
          ['priority queues', 'heaps: complete binary trees stored in arrays'],
          ['autocomplete', 'tries: one level per character'],
          ['decisions and games', 'decision trees in machine learning; game trees in chess engines'],
        ] },
        { t: 'p', text: '**When not to use a tree.** If the data has no hierarchy and you only need lookup by key, a hash map is simpler and faster on average ([Hash Maps and Hash Sets](#hash-tables)). If elements can have **several** parents, or connections form cycles (road networks, friendships), the structure is a **graph**, of which trees are the special case with exactly one path between any two nodes ([Graphs](#graph-basics)).' },
      ],
    },
    {
      id: 'catalan', title: 'How many binary trees have n nodes?', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Count the different **shapes** of binary tree with $n$ nodes, ignoring values. Call the count $Cₙ$. The empty tree is one shape, so $C₀ = 1$. A tree with $n ≥ 1$ nodes is a root with a left subtree of some size $k$ and a right subtree of size $n − 1 − k$, for $k = 0, 1, …, n − 1$, and the two subtrees can be chosen independently:' },
        { t: 'formula', text: 'Cₙ = Σₖ Cₖ · Cₙ₋₁₋ₖ   (k = 0 … n − 1)       C₀ … C₅ = 1, 1, 2, 5, 14, 42', caption: 'These are the **Catalan numbers**, with closed form $Cₙ = (2n)! / ((n + 1)! · n!)$. They grow roughly like $4ⁿ / n^1.5$.' },
        { t: 'p', text: 'For $n = 3$ the five shapes are: a perfect tree of 3; and four chains of length 2, choosing left or right at each of the two steps. The count matters in two places: "count the structurally different binary search trees on $1 … n$" is exactly $Cₙ$ (the [Binary Search Trees](#binary-search-trees) problems), and it shows why "try every tree" is never a feasible brute force.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: T1, caption: 'The running example: root A, leaves D, F and G, height 3. Every node except A has exactly one parent, so 7 nodes have 6 edges. The interactive tree visualizer arrives with the other visualizers; the figures in this chapter are static.' },
    { diagram: { kind: 'tree', root: 'a', nodes: [
      { id: 'a', label: '1', children: ['b', 'c'] },
      { id: 'b', label: '2', children: ['d', 'e'] },
      { id: 'c', label: '3', children: ['f', 'g'] },
      { id: 'd', label: '4' }, { id: 'e', label: '5' }, { id: 'f', label: '6' }, { id: 'g', label: '7' },
    ] }, caption: 'A **perfect** tree of height 2: $2³ − 1 = 7$ nodes, the most a binary tree of height 2 can hold. Stored level by level in an array, node $i$ has children $2i + 1$ and $2i + 2$.' },
    { diagram: { kind: 'tree', root: 'a', nodes: [
      { id: 'a', label: '1', children: [null, 'b'] },
      { id: 'b', label: '2', children: [null, 'c'] },
      { id: 'c', label: '3', children: [null, 'd'] },
      { id: 'd', label: '4' },
    ] }, caption: 'A **degenerate** tree: 4 nodes and height 3, the largest possible. It is a linked list wearing a tree\'s clothes, and every root-to-leaf walk costs $Θ(n)$.' },
    { diagram: { kind: 'tree', root: 'm', nodes: [
      { id: 'm', label: '×', children: ['p', 'two'] },
      { id: 'p', label: '+', children: ['three', 'four'] },
      { id: 'two', label: '2' }, { id: 'three', label: '3' }, { id: 'four', label: '4' },
    ] }, caption: 'The expression `(3 + 4) × 2` as a **full** binary tree: operators are internal nodes, numbers are leaves, and there is one more leaf (3) than internal nodes (2). The parentheses are gone: the shape records them.' },
  ],

  // F — code
  code: [
    {
      id: 'tree-node', title: 'A node class, and building trees from level-order lists',
      code: `from collections import deque

class TreeNode:
    __slots__ = ("val", "left", "right")

    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

# The tree 1 with children 2 and 3, built by hand
small = TreeNode(1, TreeNode(2), TreeNode(3))

def build(vals):
    """Level-order list -> tree. None marks a missing child."""
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    queue = deque([root])          # nodes still waiting for their children
    i = 1
    while queue and i < len(vals):
        node = queue.popleft()
        if vals[i] is not None:
            node.left = TreeNode(vals[i])
            queue.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            queue.append(node.right)
        i += 1
    return root

def to_list(root):
    """Tree -> level-order list, the inverse of build."""
    out, queue = [], deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
    while out and out[-1] is None:
        out.pop()                  # drop the trailing gaps
    return out

t = build([1, 2, 3, None, 4])
print(small.left.val, t.left.right.val, to_list(t))   # 2 4 [1, 2, 3, None, 4]`,
      walkthrough: [
        { lines: [3, 9], text: 'A node holds a value and two references. `None` means "this subtree is empty". `__slots__` fixes the three fields, which saves about 40 bytes per node (56 instead of 96 on CPython 3.13) and catches typos such as `node.rigth = …`.' },
        { lines: [11, 12], text: 'Small trees are easiest to build by nesting constructor calls: the arguments are the subtrees.' },
        { lines: [14, 17], text: 'Problems describe trees as a **level-order list**: values level by level, left to right, with `None` for a missing child. `[1, None, 2]` is 1 with only a right child 2. An empty list or a leading `None` is the empty tree.' },
        { lines: [18, 21], text: 'The queue holds nodes in the order their children appear in the list. The list gives children for every **existing** node, in level order, two entries per node, so the next node to receive children is always the oldest one in the queue: first in, first out ([Queues and Deques](#queues-and-deques)).' },
        { lines: [22, 30], text: 'Each node consumes the next two entries: left, then right. A `None` entry consumes its position but creates nothing, and nothing is enqueued for it, because a missing node has no children to list. The `i < len(vals)` check on line 27 handles a list that ends after a left child.' },
        { lines: [33, 46], text: '`to_list` reverses the process: walk level by level, writing `None` for every empty slot, then trim the `None`s at the end (they carry no information). [Tree Traversals](#tree-traversals) studies this level-order walk properly.' },
        { lines: [48, 49], text: '`[1, 2, 3, None, 4]`: 1\'s children are 2 and 3; 2\'s children are `None` and 4. So `t.left.right` is the node 4.' },
      ],
      tests: [
        { input: 'to_list(build([1, 2, 3, None, 4]))', expected: '[1, 2, 3, None, 4]' },
        { input: 'to_list(build([]))', expected: '[]' },
        { input: 'build([1, None, 2]).right.val', expected: '2' },
        { input: 'build([1, None, 2]).left is None', expected: 'True' },
        { input: 'to_list(build([5, 4, 8, 11, None, 13, 4, 7, 2, None, None, None, 1]))', expected: '[5, 4, 8, 11, None, 13, 4, 7, 2, None, None, None, 1]' },
      ],
    },
    {
      id: 'tree-measures', title: 'Size, height, leaves and maximum by recursion',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def size(root):
    if root is None:
        return 0                               # the empty tree has no nodes
    return 1 + size(root.left) + size(root.right)

def height(root):
    """Edges on the longest downward path; -1 for the empty tree."""
    if root is None:
        return -1
    return 1 + max(height(root.left), height(root.right))

def count_leaves(root):
    if root is None:
        return 0
    if root.left is None and root.right is None:
        return 1                               # a leaf counts itself
    return count_leaves(root.left) + count_leaves(root.right)

def tree_max(root):
    if root is None:
        return float("-inf")                   # the identity for max
    return max(root.val, tree_max(root.left), tree_max(root.right))

# 1 with children 2 and 3; 2 with children 4 and 5
t = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))
print(size(t), height(t), count_leaves(t), tree_max(t))   # 5 2 3 5`,
      walkthrough: [
        { lines: [5, 8], text: '**Size.** The empty tree has 0 nodes. A non-empty tree has its root plus the nodes of two subtrees that share no nodes, so the counts add. Trust the recursive calls: they are on smaller trees.' },
        { lines: [10, 14], text: '**Height.** The longest downward path from the root goes to whichever child has the taller subtree, plus one edge. With −1 for the empty tree, a leaf gets $1 + max(−1, −1) = 0$ and a node with one child still counts the edge to it.' },
        { lines: [16, 21], text: '**Leaves** need a second base case: a node with no children is a leaf and counts 1. Without line 19–20, the function would return $0 + 0$ for a leaf and count nothing.' },
        { lines: [23, 26], text: '**Maximum.** Return −∞ for the empty tree, so it never wins a `max`. Returning 0 would be wrong for trees whose values are all negative.' },
        { lines: [28, 30], text: 'Five nodes; the longest path 1 → 2 → 4 has 2 edges; leaves 4, 5 and 3; largest value 5. Each function makes $2n + 1 = 11$ calls on this tree.' },
      ],
      tests: [
        { input: 'size(t), height(t), count_leaves(t), tree_max(t)', expected: '(5, 2, 3, 5)' },
        { input: 'size(None), height(None), count_leaves(None)', expected: '(0, -1, 0)' },
        { input: 'height(TreeNode(7))', expected: '0' },
        { input: 'tree_max(TreeNode(-5, TreeNode(-9)))', expected: '-5' },
        { input: 'height(TreeNode(1, None, TreeNode(2, None, TreeNode(3))))', expected: '2' },
      ],
    },
    {
      id: 'same-mirror', title: 'Comparing two trees, mirroring, and symmetry',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def is_same(a, b):
    if a is None and b is None:
        return True                        # two empty trees are equal
    if a is None or b is None:
        return False                       # one empty, the other not
    return (a.val == b.val
            and is_same(a.left, b.left)
            and is_same(a.right, b.right))

def mirror(root):
    """Swap the children at every node, in place. Returns the root."""
    if root is not None:
        root.left, root.right = mirror(root.right), mirror(root.left)
    return root

def is_symmetric(root):
    def mirrored(a, b):                    # is b the mirror image of a?
        if a is None or b is None:
            return a is b                  # True only if both are None
        return (a.val == b.val
                and mirrored(a.left, b.right)
                and mirrored(a.right, b.left))
    return root is None or mirrored(root.left, root.right)

x = TreeNode(1, TreeNode(2), TreeNode(3))
y = TreeNode(1, TreeNode(2), TreeNode(3))
print(is_same(x, y), is_same(x, mirror(y)))        # True False
s = TreeNode(1, TreeNode(2, TreeNode(3)), TreeNode(2, None, TreeNode(3)))
print(is_symmetric(s), is_symmetric(x))            # True False`,
      walkthrough: [
        { lines: [5, 12], text: '**Equality** must compare structure as well as values. Three cases: both empty (equal), exactly one empty (not equal), both present (equal values and equal subtrees on the same sides). `and` stops at the first mismatch, so unequal trees often finish early.' },
        { lines: [14, 18], text: '**Mirror.** The tuple assignment evaluates both right-hand calls first, so each subtree is mirrored before it is moved to the other side. Writing `root.left = mirror(root.right)` and then `root.right = mirror(root.left)` on two lines would mirror the already-moved subtree a second time.' },
        { lines: [20, 27], text: '**Symmetry** asks whether the left subtree is the mirror of the right one. `mirrored(a, b)` pairs the **outer** children (`a.left` with `b.right`) and the **inner** children (`a.right` with `b.left`). `a is b` is `True` exactly when both are `None`, given that at least one is.' },
        { lines: [29, 33], text: '`mirror(y)` swaps 2 and 3, so it no longer equals `x`. In `s`, the left 2 has a left child 3 and the right 2 has a right child 3: mirror images.' },
      ],
      tests: [
        { input: 'is_same(None, None), is_same(TreeNode(1), None)', expected: '(True, False)' },
        { input: 'is_same(TreeNode(1, TreeNode(2)), TreeNode(1, None, TreeNode(2)))', expected: 'False' },
        { input: 'is_symmetric(s)', expected: 'True' },
        { input: 'is_symmetric(None)', expected: 'True' },
        { input: '(lambda m: (m.left.val, m.right.val))(mirror(TreeNode(1, TreeNode(2), TreeNode(3))))', expected: '(3, 2)' },
      ],
    },
    {
      id: 'array-layout', title: 'A complete tree stored in an array',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def left(i):
    return 2 * i + 1

def right(i):
    return 2 * i + 2

def parent(i):
    return (i - 1) // 2

def from_array(a, i=0):
    """Linked tree from a level-order array (None = missing node)."""
    if i >= len(a) or a[i] is None:
        return None
    return TreeNode(a[i], from_array(a, left(i)), from_array(a, right(i)))

def complete_height(n):
    """Height of a complete tree with n >= 1 nodes: floor(log2 n)."""
    return n.bit_length() - 1

a = [10, 20, 30, 40, 50, 60]
for i, v in enumerate(a):
    kids = [a[j] for j in (left(i), right(i)) if j < len(a)]
    up = a[parent(i)] if i > 0 else None
    print(v, "parent", up, "children", kids)
root = from_array(a)
print(root.left.right.val, complete_height(len(a)))   # 50 2`,
      walkthrough: [
        { lines: [5, 12], text: 'The three index formulas. `parent` uses floor division: both children $2i + 1$ and $2i + 2$ map back to $i$ (for example 3 → 1 and 4 → 1). Index 0 is the root and has no parent.' },
        { lines: [14, 18], text: 'Converting to linked nodes follows the formulas recursively. An index past the end, or a `None` entry, is an empty subtree. Note that this is the **array** layout (child of $i$ at $2i + 1$, gaps included), which is not the same as the compact level-order lists that `build` reads: those skip the children of missing nodes.' },
        { lines: [20, 22], text: '`n.bit_length() − 1` is $⌊log₂ n⌋$ computed exactly with integers (no floating-point rounding): 6 is `110` in binary, 3 bits, height 2.' },
        { lines: [24, 30], text: 'The loop prints `10 parent None children [20, 30]`, then `20 parent 10 children [40, 50]`, `30 parent 10 children [60]`, and the leaves with no children. Index 1 (20) has its right child at index 4 (50).' },
      ],
      tests: [
        { input: '[left(0), right(0), left(2), parent(5), parent(6)]', expected: '[1, 2, 5, 2, 2]' },
        { input: 'from_array(a).right.left.val', expected: '60' },
        { input: '[complete_height(n) for n in (1, 2, 3, 4, 7, 8, 1000)]', expected: '[0, 1, 1, 2, 2, 3, 9]' },
        { input: 'from_array([1, None, 3]).left is None', expected: 'True' },
      ],
    },
    {
      id: 'general-tree', title: 'General trees: any number of children',
      code: `class Node:
    def __init__(self, name, children=None):
        self.name = name
        self.children = children if children is not None else []

def count(node):
    return 1 + sum(count(c) for c in node.children)

def height(node):
    return 1 + max((height(c) for c in node.children), default=-1)

def show(node, depth=0):
    print("    " * depth + node.name)       # indent by depth
    for c in node.children:
        show(c, depth + 1)

root = Node("/", [
    Node("home", [Node("ana"), Node("ben")]),
    Node("etc"),
    Node("usr", [Node("bin")]),
])
show(root)
print(count(root), height(root))          # 7 2`,
      walkthrough: [
        { lines: [1, 4], text: 'Each node keeps a list of children. The default is `None`, replaced by a fresh list: a default of `[]` would be created once and **shared by every node** built without children ([Memory, References and Mutability](#memory-and-references)).' },
        { lines: [6, 10], text: 'The same template, with a loop over the children instead of two calls. A node with no children: `sum` of nothing is 0, so `count` is 1; `max` of nothing would raise an error, so `default=-1` plays the role of the empty tree\'s height and a leaf gets $1 + (−1) = 0$.' },
        { lines: [12, 15], text: 'Printing each node, then its children one level deeper, gives the familiar indented listing of a file tree. Printing the node **before** its children is called preorder ([Tree Traversals](#tree-traversals)).' },
        { lines: [17, 23], text: 'Seven nodes; the deepest are `ana`, `ben` and `bin` at depth 2. Total work is $O(n)$: each node is visited once, and the loops over children add up to the number of edges, $n − 1$.' },
      ],
      tests: [
        { input: 'count(root), height(root)', expected: '(7, 2)' },
        { input: 'height(Node("x")), count(Node("x"))', expected: '(0, 1)' },
        { input: 'Node("a").children is Node("b").children', expected: 'False' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'size, height, sum, max, leaves (recursive)', best: '$Θ(n)$', average: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(h)$ stack', why: 'One call per node plus one per empty slot ($2n + 1$ calls), each $O(1)$ outside its recursive calls; the active calls form one root-to-node path.' },
      { operation: 'is_same(a, b)', best: '$O(1)$ (roots differ)', worst: '$O(min(n, m))$', space: '$O(min(h_a, h_b))$', why: '`and` stops at the first mismatch; it never goes deeper than the smaller tree.' },
      { operation: 'mirror / is_symmetric', worst: '$Θ(n)$ / $O(n)$', space: '$O(h)$', why: 'Mirror visits every node; symmetry stops at the first mismatched pair.' },
      { operation: 'walk one root-to-leaf path', best: '$O(1)$', worst: '$O(h)$', space: '$O(1)$ iteratively', why: 'One step per level. $h$ is $⌊log₂ n⌋$ for a complete tree and $n − 1$ for a degenerate one.' },
      { operation: 'build from a level-order list', worst: '$Θ(n)$', space: '$O(n)$ queue', why: 'Each entry is read once; each node is enqueued and dequeued once. The queue can hold a whole level, up to about $n/2$ nodes.' },
      { operation: 'array layout: parent / child index', worst: '$O(1)$', space: '$n$ slots (complete), up to $2ⁿ − 1$ (degenerate)', why: 'Arithmetic on the index; gaps in a non-complete tree waste slots.' },
      { operation: 'balanced check, naive (height at every node)', best: '$O(n)$', worst: '$O(n²)$ bound; $Θ(n log n)$ on balanced trees', space: '$O(h)$', why: 'Each node\'s height is recomputed once for every ancestor that is checked; a balanced tree has $O(log n)$ ancestors per node.' },
      { operation: 'balanced check, one pass returning (balanced, height)', worst: '$Θ(n)$', space: '$O(h)$', why: 'Each node is visited once and combines two pairs in $O(1)$.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of nodes and $h$ the height. Space is auxiliary: the tree itself is input. For a balanced tree $O(h) = O(log n)$; for a degenerate tree it is $O(n)$, and recursive code also runs into Python\'s limit of about 1,000 frames.' },
      { t: 'p', text: '**Theory against practice:** every node visit is a pointer dereference to an object that may be anywhere in memory, so a linked tree is several times slower per element than a list scan of the same size, even though both are $O(n)$. The array layout avoids this, which is one reason heaps use it.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Reading a tree: terminology on the running example', level: 'beginner',
      problem: [
        { t: 'p', text: 'For the tree A(B, C), B(D, E), C(·, F), E(G, ·), list the leaves and internal nodes, give the depth and height of B, the height of the tree, and the subtree of C. Check that the number of edges is $n − 1$.' },
      ],
      steps: [
        { text: '**Leaves** have no children: D, F and G. **Internal nodes** have at least one: A, B, C and E. Note that C and E have only one child each, so this tree is not full.', state: { ...T1, highlight: ['D', 'F', 'G'] } },
        { text: '**B.** Depth: one edge from the root (A → B), so 1. Height: the longest downward path is B → E → G, 2 edges.', state: { ...T1, highlight: ['B', 'E', 'G'] } },
        { text: '**The tree\'s height** is the root\'s height: A → B → E → G, 3 edges. Equivalently, the deepest node, G, has depth 3.' },
        { text: '**The subtree of C** is C and its descendants: {C, F}. It is itself a binary tree, with root C, an empty left subtree and a right subtree {F}.', state: { ...T1, highlight: ['C', 'F'] } },
        { text: '**Edges.** Each non-root node has exactly one parent edge: B, C, D, E, F, G give 6 edges, and $n − 1 = 7 − 1 = 6$. Empty child slots: $n + 1 = 8$ (two each for D, F, G; one each for C, E).' },
      ],
      takeaway: 'Depth counts edges from the root down; height counts edges from a node down to its deepest leaf. Name every part before writing code: most tree bugs are misread definitions.',
    },
    {
      title: 'Tracing the recursive height', level: 'easy',
      problem: [
        { t: 'p', text: 'Trace `height` from listing 2 on the tree 1(2(4, 5), 3). Show the order in which calls finish and what each returns, and count the calls.' },
      ],
      steps: [
        { text: '**`height(1)`** cannot answer yet: it calls `height(2)`, which calls `height(4)`, which calls `height(None)` for both children. Those return −1, so `height(4)` returns $1 + max(−1, −1) = 0$.', state: T5(['1', '2', '4']) },
        { text: '**`height(5)`** returns 0 the same way. Now `height(2)` has both answers: $1 + max(0, 0) = 1$.', state: T5(['2', '5']) },
        { text: '**`height(3)`** is a leaf: 0. Finally `height(1)` returns $1 + max(1, 0) = 2$.', state: T5(['1', '3']) },
        { text: '**Order of completion:** 4, 5, 2, 3, 1. A node finishes only after both its subtrees have finished: children before parent. This "children first" order is called **postorder**, and it is forced whenever the answer at a node depends on the answers below it.' },
        { text: '**Count.** 5 nodes and 6 empty slots: 11 calls, $2n + 1$. At the deepest moment the stack holds `height(1)`, `height(2)`, `height(4)` and one `height(None)`: 4 frames, which is $h + 2$ with $h = 2$.' },
      ],
      takeaway: 'Trust the recursive call: assume it returns the right height for each subtree, then combine. The −1 base case is chosen so that the combine step is right for leaves too.',
    },
    {
      title: 'Proving the counting facts, then using them', level: 'medium',
      problem: [
        { t: 'p', text: 'An expression tree for an arithmetic expression with only binary operators has 20 numbers. How many operators, nodes and edges does it have? How many binary trees with 5 nodes have the largest possible height, and what is the smallest possible height of a binary tree with 100 nodes?' },
      ],
      steps: [
        { text: '**Full tree.** Every operator has exactly two operands and every number is a leaf, so the tree is full. With $L = I + 1$, 20 numbers mean $I = 19$ operators.' },
        { text: '**Nodes and edges.** $n = 19 + 20 = 39$ nodes and $n − 1 = 38$ edges. Check with the full-tree count: each of the 19 operators has 2 child edges, $2 × 19 = 38$.' },
        { text: '**Tallest trees with 5 nodes.** Height $n − 1 = 4$ means one node per level: a chain. Each of the 4 nodes below the root is either a left or a right child of the one above, independently: $2⁴ = 16$ chains.', state: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '•', children: ['b', null] },
          { id: 'b', label: '•', children: [null, 'c'] },
          { id: 'c', label: '•', children: [null, 'd'] },
          { id: 'd', label: '•', children: ['e', null] },
          { id: 'e', label: '•' },
        ] } },
        { text: '**Shortest tree with 100 nodes.** Height $h$ holds at most $2^(h+1) − 1$ nodes: height 5 holds 63, too few; height 6 holds 127. So the minimum is 6, matching $⌊log₂ 100⌋ = 6$ (since $2⁶ = 64 ≤ 100 < 128$).' },
        { text: '**Why the bound is reached.** Fill levels 0 to 5 completely (63 nodes) and put the other 37 on level 6, left to right: a complete tree of height 6. A lower height is impossible by the level-size bound, so 6 is exact.' },
      ],
      takeaway: 'Three facts do most of the counting: $n − 1$ edges, at most $2ᵈ$ nodes on level $d$, and $L = I + 1$ in full trees. Height is at least $⌊log₂ n⌋$ and at most $n − 1$.',
    },
    {
      title: 'Is the tree height-balanced? From a wrong check to one pass', level: 'hard',
      problem: [
        { t: 'p', text: 'A tree is height-balanced if at **every** node the heights of the two subtrees differ by at most 1. Show that checking only the root is wrong, write the naive correct check, find its cost, and improve it to $O(n)$.' },
      ],
      steps: [
        { text: '**Counterexample to the root-only check.** Root 1 with a left chain 2 → 3 → 4 and a right chain 5 → 6 → 7. Both subtrees have height 2, so the root passes. But at node 2 the left height is 1 and the right height is −1: a difference of 2. The tree is not balanced.', state: { kind: 'tree', root: 'a', highlight: ['b'], nodes: [
          { id: 'a', label: '1', children: ['b', 'e'] },
          { id: 'b', label: '2', children: ['c', null] },
          { id: 'c', label: '3', children: ['d', null] },
          { id: 'd', label: '4' },
          { id: 'e', label: '5', children: [null, 'f'] },
          { id: 'f', label: '6', children: [null, 'g'] },
          { id: 'g', label: '7' },
        ] } },
        { text: '**Naive but correct:** `balanced(r) = r is None or (abs(height(r.left) − height(r.right)) ≤ 1 and balanced(r.left) and balanced(r.right))`. It applies the definition at every node, so it is correct by structural induction.' },
        { text: '**Its cost.** At each node it calls `height` on both subtrees, which visits the whole subtree. Node $v$ is therefore visited once by its own check and once more for every checked ancestor. On a balanced tree every node has $O(log n)$ ancestors, so the total is $Θ(n log n)$; $O(n²)$ is a safe upper bound in general, since each of the $n$ checks costs $O(n)$.' },
        { text: '**The waste:** `height(r.left)` computed every height inside the left subtree and threw them away, and then `balanced(r.left)` asks for them again. Return both answers from one function instead: `check(r)` returns the pair `(is_balanced, height)`.' },
        { text: '**One pass.** `check(None) = (True, −1)`. For a node: get `(bl, hl) = check(left)` and `(br, hr) = check(right)`; the node is balanced if `bl and br and abs(hl − hr) ≤ 1`, and its height is `1 + max(hl, hr)`. Each node is visited once with $O(1)$ work: $Θ(n)$ time, $O(h)$ stack. On the counterexample, node 3 returns `(True, 1)`, node 2 returns `(False, 2)`, and the root returns `(False, 3)`.' },
        { text: '**Correctness.** By structural induction, `check` returns the correct pair for every subtree: the base case is right, and if both children\'s pairs are right, the node\'s height is right (as in listing 2) and its balance flag is exactly the definition (both subtrees balanced everywhere, and this node\'s difference at most 1). ∎' },
      ],
      takeaway: 'When a node\'s answer needs more than its children\'s answers, return more from the recursion. A pair `(answer, height)` turns a quadratic-ish check into one $O(n)$ pass.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Forgetting the `None` base case', blocks: [
      { t: 'p', text: 'Every tree function receives `None` at the bottom (there are $n + 1$ empty slots). `root.left` on `None` raises `AttributeError`. Start every recursive tree function with `if root is None:`.' },
    ] },
    { kind: 'mistake', title: 'Calling a one-child node a leaf', blocks: [
      { t: 'p', text: 'A leaf has **no** children. Minimum depth is the classic trap: `1 + min(depth(L), depth(R))` returns 1 for a root whose only child is on the right, because the empty left side has depth 0. The shortest root-to-**leaf** path must ignore the missing side (exercise 2).' },
    ] },
    { kind: 'edge-case', title: 'Edges versus nodes in "height" and "depth"', blocks: [
      { t: 'p', text: 'This course counts edges (leaf height 0, empty tree −1). LeetCode\'s "maximum depth" counts nodes (a single node has depth 1). Both are consistent on their own. Check which one the problem wants before writing the base case, and say it out loud in an interview.' },
    ] },
    { kind: 'misconception', title: '"Tree operations are O(log n)"', blocks: [
      { t: 'p', text: 'Only for balanced trees. A path walk is $O(h)$, and an arbitrary binary tree can have $h = n − 1$. Insert sorted keys into a plain binary search tree and you get exactly that stick ([Binary Search Trees](#binary-search-trees)).' },
    ] },
    { kind: 'mistake', title: 'Mirroring with two separate assignments', blocks: [
      { t: 'p', text: '`root.left = mirror(root.right)` followed by `root.right = mirror(root.left)` mirrors the subtree that was just moved, a second time, and loses the original left subtree. Use one tuple assignment, or save `root.left` in a variable first.' },
    ] },
    { kind: 'edge-case', title: 'Deep trees and the recursion limit', blocks: [
      { t: 'p', text: 'Recursion depth equals the tree\'s height. A degenerate tree of 5,000 nodes raises `RecursionError` in CPython (limit 1,000). For interview problems with up to $10⁴$ nodes, either call `sys.setrecursionlimit` (CPython 3.12+ handles deep Python recursion safely) or use the iterative traversals of [Tree Traversals](#tree-traversals). Mention it even if you write the recursive version.' },
    ] },
    { kind: 'mistake', title: 'Comparing values instead of structure', blocks: [
      { t: 'p', text: 'Two trees with the same values in the same order can still differ: 1 with left child 2 is not 1 with right child 2. Equality must check `None`-ness on each side, not just the values that exist.' },
    ] },
    { kind: 'interview-pitfall', title: 'Recomputing subtree answers', blocks: [
      { t: 'p', text: 'Calling `height` inside a function that is itself called at every node (balance, diameter) silently makes the solution $O(n log n)$ to $O(n²)$. If the interviewer asks for $O(n)$, return the extra quantity from the same recursion.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'tree-traversal', note: 'Every recursive function in this chapter is a depth-first traversal that combines subtree answers on the way back up. [Tree Traversals](#tree-traversals) names the orders and builds iterative versions.' },
    { pattern: 'dp-tree', note: 'Returning a pair such as `(balanced, height)` or computing the diameter from children\'s heights is the simplest tree DP: each node\'s answer is a function of its children\'s answers ([Tree DP](#tree-dp)).' },
    { pattern: 'divide-and-conquer', note: 'A tree function splits the problem into the left and right subtrees, solves each, and combines: divide and conquer along the tree\'s own structure. Counting complete-tree nodes in $O(log² n)$ uses the shape to skip half the work.' },
    { pattern: 'bst', note: 'A binary search tree is a binary tree with an ordering invariant; all of this chapter\'s vocabulary and height facts apply to it ([Binary Search Trees](#binary-search-trees)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'trees/count-nodes', title: 'Count the nodes', level: 'beginner', patterns: ['tree-traversal'],
      statement: [{ t: 'p', text: 'Given the root of a binary tree, return the number of nodes. The empty tree (`None`) has 0.' }],
      examples: [
        { input: 'root = [1, 2, 3, None, 4]', output: '4' },
        { input: 'root = []', output: '0' },
        { input: 'root = [7]', output: '1' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', 'height ≤ 900, so plain recursion is safe in Python'],
      hints: [
        'What is the answer for `None`?',
        'The nodes of a tree are its root plus the nodes of its left subtree plus the nodes of its right subtree.',
        'Return `1 + count(root.left) + count(root.right)`.',
      ],
      bruteForce: {
        idea: 'Collect every value into a list with a recursive walk, then take its length.',
        code: `${TREE}
def count_nodes(root):
    values = []

    def collect(node):
        if node is not None:
            values.append(node.val)
            collect(node.left)
            collect(node.right)

    collect(root)
    return len(values)`,
        time: '$O(n)$', space: '$O(n)$ for the list, plus $O(h)$ stack',
      },
      optimized: {
        idea: 'Count directly: 0 for the empty tree, otherwise 1 plus the counts of the two subtrees.',
        code: `${TREE}
def count_nodes(root):
    if root is None:
        return 0
    return 1 + count_nodes(root.left) + count_nodes(root.right)`,
        time: '$O(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: 'Structural induction. The empty tree has 0 nodes. A non-empty tree consists of its root and the nodes of its two subtrees; the subtrees share no nodes, and by the inductive hypothesis the recursive calls count them correctly, so the sum is right. There are $2n + 1$ calls, each $O(1)$. The brute force is also correct but stores $n$ values only to count them.' },
      ],
      tests: [
        { input: 'count_nodes(build([1, 2, 3, None, 4]))', expected: '4' },
        { input: 'count_nodes(build([]))', expected: '0' },
        { input: 'count_nodes(build([7]))', expected: '1' },
        { input: 'count_nodes(build(list(range(1, 101))))', expected: '100' },
      ],
    },
    {
      id: 'trees/max-depth', title: 'Maximum depth of a binary tree', level: 'easy', patterns: ['tree-traversal'],
      statement: [{ t: 'p', text: 'Return the **maximum depth** of a binary tree: the number of **nodes** on the longest path from the root down to a leaf. The empty tree has depth 0. (This counts nodes, so it is the height in edges plus one.)' }],
      examples: [
        { input: 'root = [3, 9, 20, None, None, 15, 7]', output: '3', explanation: 'The longest paths are 3 → 20 → 15 and 3 → 20 → 7.' },
        { input: 'root = [1, None, 2]', output: '2' },
        { input: 'root = []', output: '0' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', 'height ≤ 900'],
      hints: [
        'What is the depth of the empty tree in this problem\'s convention?',
        'The longest path from the root continues into whichever subtree is deeper.',
        'Return `1 + max(depth(left), depth(right))`, with 0 for `None`.',
      ],
      bruteForce: {
        idea: 'Generate every root-to-leaf path as a list of values and return the length of the longest.',
        code: `${TREE}
def max_depth(root):
    paths = []

    def walk(node, path):
        if node is None:
            return
        path = path + [node.val]           # a new list for every node
        if node.left is None and node.right is None:
            paths.append(path)
        walk(node.left, path)
        walk(node.right, path)

    walk(root, [])
    return max((len(p) for p in paths), default=0)`,
        time: '$O(n · h)$: each node copies a path of length up to $h$', space: '$O(n · h)$ for the stored paths',
      },
      optimized: {
        idea: 'Recursive height in nodes: 0 for None, otherwise 1 plus the larger of the two subtree depths.',
        code: `${TREE}
def max_depth(root):
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))`,
        time: '$O(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: 'A longest root-to-leaf path starts at the root and continues as a longest path in one of the two subtrees (any other choice is no longer). By induction the calls return the subtree depths, and the root adds one node. With 0 for the empty tree, a leaf gets $1 + max(0, 0) = 1$, matching the node-counting convention. The brute force is correct but stores every path; the optimized version keeps only one number per active call.' },
      ],
      tests: [
        { input: 'max_depth(build([3, 9, 20, None, None, 15, 7]))', expected: '3' },
        { input: 'max_depth(build([1, None, 2]))', expected: '2' },
        { input: 'max_depth(build([]))', expected: '0' },
        { input: 'max_depth(build([1, 2, None, 3, None, 4]))', expected: '4' },
      ],
    },
    {
      id: 'trees/invert', title: 'Invert a binary tree', level: 'easy', patterns: ['tree-traversal'],
      statement: [{ t: 'p', text: 'Invert a binary tree: swap the left and right children of **every** node, so the tree becomes its mirror image. Return the root. Modify the tree in place.' }],
      examples: [
        { input: 'root = [4, 2, 7, 1, 3, 6, 9]', output: '[4, 7, 2, 9, 6, 3, 1]' },
        { input: 'root = [2, 1, 3]', output: '[2, 3, 1]' },
        { input: 'root = []', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 100$'],
      hints: [
        'Swapping only the root\'s two children is not enough: what about the nodes below?',
        'Inverting a tree means: invert both subtrees, then swap them.',
        'Use one tuple assignment so both subtrees are inverted before they are moved.',
      ],
      bruteForce: {
        idea: 'Build a new mirrored copy of the tree (new nodes, right and left swapped), leaving the original untouched.',
        code: `${TREE}
def invert_tree(root):
    if root is None:
        return None
    return TreeNode(root.val, invert_tree(root.right), invert_tree(root.left))`,
        time: '$O(n)$', space: '$O(n)$ new nodes, plus $O(h)$ stack',
      },
      optimized: {
        idea: 'In place: invert the two subtrees recursively and swap them with one tuple assignment.',
        code: `${TREE}
def invert_tree(root):
    if root is not None:
        root.left, root.right = invert_tree(root.right), invert_tree(root.left)
    return root`,
        time: '$O(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: 'The mirror of a tree with root $r$ is $r$ with the mirror of the **right** subtree on the left and the mirror of the **left** subtree on the right. The recursive calls produce those two mirrors (induction), and the tuple assignment evaluates both before assigning, so neither is lost or mirrored twice. Every node is visited once.' },
      ],
      tests: [
        { input: 'to_list(invert_tree(build([4, 2, 7, 1, 3, 6, 9])))', expected: '[4, 7, 2, 9, 6, 3, 1]' },
        { input: 'to_list(invert_tree(build([2, 1, 3])))', expected: '[2, 3, 1]' },
        { input: 'to_list(invert_tree(build([])))', expected: '[]' },
        { input: 'to_list(invert_tree(build([1, 2])))', expected: '[1, None, 2]' },
      ],
    },
    {
      id: 'trees/balanced', title: 'Balanced binary tree', level: 'medium', patterns: ['tree-traversal', 'dp-tree'],
      statement: [{ t: 'p', text: 'Return `True` if the binary tree is **height-balanced**: at every node, the heights of the left and right subtrees differ by at most 1. Aim for $O(n)$.' }],
      examples: [
        { input: 'root = [3, 9, 20, None, None, 15, 7]', output: 'True' },
        { input: 'root = [1, 2, 2, 3, 3, None, None, 4, 4]', output: 'False', explanation: 'At the root, the left subtree has height 2 and the right subtree height 0.' },
        { input: 'root = []', output: 'True' },
      ],
      constraints: ['$0 ≤ n ≤ 5000$', 'height ≤ 900'],
      hints: [
        'Checking only the root is wrong: find a tree whose root is balanced but which is not.',
        'The definition at a node needs the two subtrees\' heights and whether each subtree is balanced.',
        'Computing heights separately at every node repeats work. Return `(balanced, height)` from one recursive function.',
      ],
      bruteForce: {
        idea: 'Apply the definition at every node, computing both subtree heights from scratch each time.',
        code: `${TREE}
def height(node):
    if node is None:
        return -1
    return 1 + max(height(node.left), height(node.right))

def is_balanced(root):
    if root is None:
        return True
    return (abs(height(root.left) - height(root.right)) <= 1
            and is_balanced(root.left)
            and is_balanced(root.right))`,
        time: '$Θ(n log n)$ on balanced trees; $O(n²)$ bound', space: '$O(h)$',
      },
      optimized: {
        idea: 'One postorder pass that returns (balanced, height) for each subtree.',
        code: `${TREE}
def is_balanced(root):
    def check(node):
        """(is the subtree balanced?, its height in edges)"""
        if node is None:
            return True, -1
        left_ok, hl = check(node.left)
        right_ok, hr = check(node.right)
        ok = left_ok and right_ok and abs(hl - hr) <= 1
        return ok, 1 + max(hl, hr)

    return check(root)[0]`,
        time: '$Θ(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: 'By structural induction, `check` returns the correct pair for every subtree. The empty tree is balanced with height −1. For a node, if the children\'s pairs are correct, then `1 + max(hl, hr)` is its height, and `ok` is exactly the definition: both subtrees are balanced at all of their nodes, and this node\'s difference is at most 1. Each node is visited once and does $O(1)$ work. (Worked example 4 traces it and shows why the root-only check fails.)' },
      ],
      tests: [
        { input: 'is_balanced(build([3, 9, 20, None, None, 15, 7]))', expected: 'True' },
        { input: 'is_balanced(build([1, 2, 2, 3, 3, None, None, 4, 4]))', expected: 'False' },
        { input: 'is_balanced(build([]))', expected: 'True' },
        { input: 'is_balanced(build([1, 2, 5, 3, None, None, 6, 4, None, None, 7]))', expected: 'False' },
        { input: 'is_balanced(build([1, 2, 3, 4, None, None, 5]))', expected: 'True' },
      ],
    },
    {
      id: 'trees/count-complete', title: 'Count the nodes of a complete tree in less than O(n)', level: 'hard', patterns: ['divide-and-conquer', 'binary-search'],
      statement: [
        { t: 'p', text: 'The tree is **complete**: every level is full except possibly the last, whose nodes are as far left as possible. Return the number of nodes in **less than** $O(n)$ time.' },
      ],
      examples: [
        { input: 'root = [1, 2, 3, 4, 5, 6]', output: '6' },
        { input: 'root = []', output: '0' },
        { input: 'root = [1]', output: '1' },
      ],
      constraints: ['$0 ≤ n ≤ 5 × 10⁴$', 'the tree is complete'],
      hints: [
        'If a complete tree is also **perfect** with $d$ levels, how many nodes does it have, without visiting them?',
        'You can tell whether a complete subtree is perfect by comparing the length of its leftmost path with the length of its rightmost path.',
        'If the two lengths differ, recurse on both children. Show that one of the two children is always perfect, so one recursive call stops immediately.',
      ],
      bruteForce: {
        idea: 'Ignore completeness and count every node recursively.',
        code: `${TREE}
def count_nodes(root):
    if root is None:
        return 0
    return 1 + count_nodes(root.left) + count_nodes(root.right)`,
        time: '$Θ(n)$', space: '$O(log n)$ (a complete tree is shallow)',
      },
      optimized: {
        idea: 'Compare the leftmost and rightmost path lengths. Equal: the subtree is perfect, 2^d − 1 nodes. Different: 1 plus the counts of the two children, one of which is perfect.',
        code: `${TREE}
def count_nodes(root):
    if root is None:
        return 0
    left_levels, node = 0, root
    while node:                          # down the leftmost path
        left_levels += 1
        node = node.left
    right_levels, node = 0, root
    while node:                          # down the rightmost path
        right_levels += 1
        node = node.right
    if left_levels == right_levels:      # perfect: every level is full
        return (1 << left_levels) - 1    # 2**levels - 1
    return 1 + count_nodes(root.left) + count_nodes(root.right)`,
        time: '$O(log² n)$', space: '$O(log n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Perfect test.** In a complete tree, the leftmost path reaches the last level (it is filled from the left), and the rightmost path reaches the last level only if the last level is full. So the two lengths are equal exactly when the tree is perfect, and a perfect tree with $d$ levels has $2ᵈ − 1$ nodes.' },
        { t: 'p', text: '**One child is always perfect.** Both children of a complete tree are complete. If the last level ends in the left half, the right child is perfect (one level shorter); if it reaches into the right half, the left child is perfect. So of the two recursive calls, one returns after its two path walks, and only the other recurses further.' },
        { t: 'p', text: '**Cost.** Each level of the recursion does $O(log n)$ work (two path walks plus one call that stops immediately) and moves one level down, and there are $O(log n)$ levels: $O(log² n)$. For $n = 5 × 10⁴$ that is about $16² = 256$ steps instead of 50,000.' },
      ],
      tests: [
        { input: 'count_nodes(build([1, 2, 3, 4, 5, 6]))', expected: '6' },
        { input: 'count_nodes(build([]))', expected: '0' },
        { input: 'count_nodes(build([1]))', expected: '1' },
        { input: 'count_nodes(build(list(range(1, 8))))', expected: '7' },
        { input: '[count_nodes(build(list(range(n)))) for n in range(1, 40)] == list(range(1, 40))', expected: 'True' },
      ],
    },
    {
      id: 'trees/diameter', title: 'Diameter of a binary tree', level: 'interview', patterns: ['tree-traversal', 'dp-tree'],
      statement: [{ t: 'p', text: 'The **diameter** of a binary tree is the number of **edges** on the longest path between any two nodes. The path may or may not pass through the root. Return the diameter in $O(n)$.' }],
      examples: [
        { input: 'root = [1, 2, 3, 4, 5]', output: '3', explanation: 'The path 4 → 2 → 1 → 3 (or 5 → 2 → 1 → 3) has 3 edges.' },
        { input: 'root = [1, 2]', output: '1' },
        { input: 'root = [1]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', 'height ≤ 900'],
      hints: [
        'Every path has a single highest node. If you fix that highest node, what does the longest path through it look like?',
        'It goes down into the left subtree as far as possible and down into the right subtree as far as possible: $height(L) + height(R) + 2$ edges, with height −1 for an empty side.',
        'Compute heights in one postorder pass and update a running best at each node, instead of calling `height` separately at every node.',
      ],
      bruteForce: {
        idea: 'At every node, compute both subtree heights from scratch and form the longest path through that node; take the maximum over all nodes.',
        code: `${TREE}
def height(node):
    if node is None:
        return -1
    return 1 + max(height(node.left), height(node.right))

def diameter(root):
    if root is None:
        return 0
    through_root = height(root.left) + height(root.right) + 2
    return max(through_root, diameter(root.left), diameter(root.right))`,
        time: '$O(n²)$ worst (a degenerate tree), $Θ(n log n)$ balanced', space: '$O(h)$',
      },
      optimized: {
        idea: 'One postorder pass: each call returns its height and updates the best path through the current node.',
        code: `${TREE}
def diameter(root):
    best = 0

    def height(node):
        nonlocal best
        if node is None:
            return -1
        hl = height(node.left)
        hr = height(node.right)
        best = max(best, hl + hr + 2)      # longest path whose top is node
        return 1 + max(hl, hr)

    height(root)
    return best`,
        time: '$Θ(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Every path has a top.** Any path in a tree rises to one highest node $v$ and then descends (it cannot go up twice, because each node has one parent). The part below $v$ on each side is a downward path into one subtree, so the longest path with top $v$ uses the longest downward path on each side: $(hl + 1) + (hr + 1)$ edges, where an empty side contributes $−1 + 1 = 0$.' },
        { t: 'p', text: '**One pass.** `height` returns correct heights by the usual induction, and it visits every node, so `best` is the maximum over all possible tops: exactly the diameter. Each node does $O(1)$ work. The brute force is correct but calls `height` from every node, re-visiting each node once per ancestor: $Θ(n²)$ on a stick.' },
        { t: 'p', text: '**Interview note:** the function **returns** one quantity (height, which the parent needs) but **records** another (diameter, which the parent cannot use directly). Separating "what I return" from "what I record" is the core of [Tree DP](#tree-dp) and of the hard path-sum problems that follow.' },
      ],
      tests: [
        { input: 'diameter(build([1, 2, 3, 4, 5]))', expected: '3' },
        { input: 'diameter(build([1, 2]))', expected: '1' },
        { input: 'diameter(build([1]))', expected: '0' },
        { input: 'diameter(build([1, 2, None, 3, 4, 5, None, None, 6, 7, None, None, 8]))', expected: '6' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-edges', prompt: [{ t: 'p', text: 'A rooted tree has 50 nodes. How many edges does it have?' }], accept: ['49'],
        why: 'Every node except the root has exactly one edge to its parent: $50 − 1 = 49$.' },
      { type: 'mcq', id: 'kc-height', prompt: [{ t: 'p', text: 'Using this course\'s convention (height in edges), what are the heights of a single node and of the empty tree?' }], options: [
        { text: '0 and −1', correct: true, why: 'A single node has no edges below it. −1 for the empty tree makes `1 + max(height(L), height(R))` give 0 for a leaf.' },
        { text: '1 and 0', correct: false, why: 'That is the node-counting convention (LeetCode\'s "depth"). It is consistent, but it is not the edge convention.' },
        { text: '0 and 0', correct: false, why: 'Then a leaf would get $1 + max(0, 0) = 1$ from the recursive formula, contradicting its own height of 0.' },
        { text: '1 and −1', correct: false, why: 'This mixes the two conventions.' },
      ] },
      { type: 'truefalse', id: 'kc-complete-full', prompt: [{ t: 'p', text: 'Every complete binary tree is full (each node has 0 or 2 children).' }], answer: false,
        why: 'Take 1(2(4, ·), 3): it is complete (the last level holds only 4, at the far left), but node 2 has one child, so it is not full.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-min-height', prompt: [{ t: 'p', text: 'What is the smallest possible height (in edges) of a binary tree with 1,000 nodes?' }], options: [
        { text: '9', correct: true, why: '$⌊log₂ 1000⌋ = 9$: height 8 holds at most $2⁹ − 1 = 511$ nodes, height 9 holds up to 1,023.' },
        { text: '10', correct: false, why: 'That is $⌈log₂ 1000⌉$, the number of **levels** of a complete tree with 1,000 nodes (height + 1).' },
        { text: '999', correct: false, why: 'That is the **largest** possible height, a degenerate chain.' },
        { text: '500', correct: false, why: 'Half of $n$ has no special meaning here; a complete tree is far shallower.' },
      ] },
      { type: 'trace', id: 'trace-mystery', prompt: [{ t: 'p', text: 'What does this print?' }], code: `class N:
    def __init__(self, v, l=None, r=None):
        self.v, self.l, self.r = v, l, r

def f(t):
    if t is None:
        return 0
    if t.l is None and t.r is None:
        return t.v
    return f(t.l) + f(t.r)

t = N(1, N(2, N(4), None), N(3, N(5), N(6)))
print(f(t))`, answer: '15',
        why: '`f` sums the values of the **leaves** only: 4, 5 and 6. Internal nodes 1, 2 and 3 return the sum of their children without adding their own value: $4 + 5 + 6 = 15$.' },
      { type: 'complexity', id: 'cx-recursion-space', prompt: [{ t: 'p', text: 'A recursive `size(root)` runs on a binary tree with $n$ nodes and height $h$. What is its auxiliary space?' }], options: [
        { text: '$O(h)$', correct: true, why: 'Active calls form a single root-to-node path, at most $h + 2$ frames deep.' },
        { text: '$O(n)$ always', correct: false, why: 'Only when $h$ is $Θ(n)$ (a degenerate tree). A balanced tree needs $O(log n)$ frames.' },
        { text: '$O(log n)$ always', correct: false, why: 'Only for balanced trees; a chain needs $n$ frames.' },
        { text: '$O(1)$', correct: false, why: 'Each pending call is a frame on the call stack, and up to $h + 1$ are pending at once.' },
      ] },
      { type: 'mcq', id: 'mcq-array-index', prompt: [{ t: 'p', text: 'A complete binary tree is stored in an array, root at index 0. Where are the children and the parent of the node at index 6?' }], options: [
        { text: 'Children at 13 and 14; parent at 2.', correct: true, why: '$2 · 6 + 1 = 13$, $2 · 6 + 2 = 14$, $⌊(6 − 1) / 2⌋ = 2$.' },
        { text: 'Children at 12 and 13; parent at 3.', correct: false, why: 'Those are the formulas for a 1-based array ($2i$, $2i + 1$, $⌊i/2⌋$). With the root at 0, add one to each child index.' },
        { text: 'Children at 7 and 8; parent at 5.', correct: false, why: 'Consecutive indices are neighbours on the same level, not children.' },
        { text: 'Children at 13 and 14; parent at 3.', correct: false, why: '$⌊(6 − 1)/2⌋ = 2$; index 3 is the parent of 7 and 8.' },
      ] },
      { type: 'mcq', id: 'mcq-full-leaves', prompt: [{ t: 'p', text: 'A full binary tree (every node has 0 or 2 children) has 31 nodes. How many leaves does it have?' }], options: [
        { text: '16', correct: true, why: '$L = I + 1$ and $L + I = 31$, so $2I + 1 = 31$: $I = 15$, $L = 16$.' },
        { text: '15', correct: false, why: 'That is the number of internal nodes.' },
        { text: '31', correct: false, why: 'Not every node is a leaf; a tree of 31 nodes has at least one internal node.' },
        { text: 'It depends on the shape.', correct: false, why: 'For full trees it does not: $L = I + 1$ holds for every shape, so $n$ alone fixes $L = (n + 1) / 2$.' },
      ] },
      { type: 'trace', id: 'trace-mirror-bug', prompt: [{ t: 'p', text: 'This mirror has a bug. What does it print?' }], code: `class N:
    def __init__(self, v, l=None, r=None):
        self.v, self.l, self.r = v, l, r

def bad_mirror(t):
    if t is not None:
        t.l = bad_mirror(t.r)
        t.r = bad_mirror(t.l)
    return t

t = bad_mirror(N(1, N(2), N(3)))
print(t.l.v, t.r.v)`, answer: '3 3',
        why: 'The first line sets `t.l` to (the mirror of) node 3. The second line then mirrors `t.l`, which is now node 3 again, and assigns it to `t.r`. Node 2 is lost and node 3 appears on both sides.' },
      { type: 'complexity', id: 'cx-diameter-brute', prompt: [{ t: 'p', text: 'The brute-force diameter calls `height(root.left) + height(root.right)` at every node. What is its worst-case time on a degenerate tree of $n$ nodes?' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'At depth $d$, `height` visits the $n − d − 1$ nodes below: $Σ (n − d) = Θ(n²)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is its cost on a balanced tree, where each node has $O(log n)$ ancestors.' },
        { text: '$Θ(n)$', correct: false, why: 'That is the one-pass version, which returns heights instead of recomputing them.' },
        { text: '$Θ(2ⁿ)$', correct: false, why: 'Each `height` call is linear in its subtree; nothing branches exponentially.' },
      ] },
      { type: 'mcq', id: 'mcq-leaf', prompt: [{ t: 'p', text: '`min_depth(r) = 0 if r is None else 1 + min(min_depth(r.left), min_depth(r.right))` is meant to count the nodes on the shortest root-to-leaf path. On the tree 1(·, 2), what goes wrong?' }], options: [
        { text: 'It returns 1, because the empty left side counts as depth 0, but node 1 is not a leaf.', correct: true, why: 'The only leaf is 2, so the answer is 2. A missing child must be ignored, not treated as a path of length 0.' },
        { text: 'It raises `AttributeError` on `None`.', correct: false, why: 'The base case handles `None` before any attribute access.' },
        { text: 'It returns 2, which is correct.', correct: false, why: '$1 + min(0, 1) = 1$.' },
        { text: 'It recurses forever.', correct: false, why: 'Each call is on a smaller tree, so it terminates.' },
      ] },
      { type: 'mcq', id: 'mcq-catalan', prompt: [{ t: 'p', text: '[Advanced] How many differently shaped binary trees have exactly 3 nodes?' }], options: [
        { text: '5', correct: true, why: 'One perfect tree plus four chains (left or right at each of two steps): the Catalan number $C₃ = 5$.' },
        { text: '3', correct: false, why: 'Shapes are distinguished by left versus right, so the four chains are all different.' },
        { text: '6', correct: false, why: 'That is $3!$, the orderings of 3 labels, which is a different count.' },
        { text: '4', correct: false, why: 'This misses the perfect tree, or one of the chains.' },
      ] },
    ],
    conceptual: [
      { id: 'con-height-bounds', question: 'Prove that a binary tree with $n ≥ 1$ nodes has height at least $⌊log₂ n⌋$ and at most $n − 1$. Explain why this range matters for the cost of tree operations.',
        modelAnswer: [{ t: 'p', text: '**Upper bound:** a tree of height $h$ has a path with $h$ edges, so $h + 1$ distinct nodes, and $h + 1 ≤ n$. The chain reaches it. **Lower bound:** by induction, level $d$ has at most $2ᵈ$ nodes (each node has at most 2 children). A tree of height $h$ therefore has at most $1 + 2 + … + 2ʰ = 2^(h+1) − 1$ nodes, so $n ≤ 2^(h+1) − 1$, i.e. $2^(h+1) > n$, i.e. $h + 1 > log₂ n$. Since $h$ is an integer, $h ≥ ⌊log₂ n⌋$; a complete tree reaches it. **Why it matters:** any operation that walks from the root to a node costs $O(h)$. For a bushy tree that is $O(log n)$, about 20 steps for a million nodes; for a stick it is $O(n)$. So the shape of a tree, not just its size, decides whether tree operations are fast, which is why balanced trees exist.' }],
        rubric: ['Proves $h ≤ n − 1$ from the number of nodes on a path.', 'Proves the level bound $2ᵈ$ by induction and sums it.', 'Derives $h ≥ ⌊log₂ n⌋$ with the integer step.', 'Connects $h$ to $O(h)$ path operations and the need for balance.'] },
      { id: 'con-structural', question: 'Explain how to design and prove a recursive function on binary trees, using "count the leaves" as the example. What is its time and space, and why?',
        modelAnswer: [{ t: 'p', text: 'A binary tree is either empty or a root with two subtrees, so the function has a base case for `None` and a recursive case that combines the answers for the two subtrees. For leaves: `None` has 0 leaves; a node with no children is one leaf; otherwise the leaves of the tree are exactly the leaves of the left subtree plus those of the right (the root is not a leaf, and the subtrees are disjoint). Correctness is by structural induction: the base cases are right by inspection, and if the recursive calls are right on the smaller subtrees, the sum is right. Time is $O(n)$: one call per node and per empty slot, $2n + 1$ calls, each $O(1)$. Space is $O(h)$: the active calls form one root-to-node path. The choice of base values matters: they must be the identity of the combine step (0 for addition), and a one-child node must not be mistaken for a leaf.' }],
        rubric: ['Gives the two cases that follow the recursive definition.', 'States the combine step and why it is correct (disjoint subtrees, root not a leaf).', 'Gives the structural-induction argument.', 'Justifies $O(n)$ time from the call count and $O(h)$ space from the active path.'] },
    ],
    codingExercises: [
      { id: 'ex-tree-sum',
        prompt: [{ t: 'p', text: 'Write `tree_sum(root)`: the sum of all values in the tree, 0 for the empty tree. The helpers `TreeNode` and `build` are included.' }],
        starterCode: `${TREE}
def tree_sum(root):
    pass`,
        solution: `${TREE}
def tree_sum(root):
    if root is None:
        return 0
    return root.val + tree_sum(root.left) + tree_sum(root.right)`,
        tests: [
          { input: 'tree_sum(build([1, 2, 3, None, 4]))', expected: '10' },
          { input: 'tree_sum(build([]))', expected: '0' },
          { input: 'tree_sum(build([-5, 3, None, -1]))', expected: '-3' },
        ] },
      { id: 'ex-min-depth',
        prompt: [{ t: 'p', text: 'Write `min_depth(root)`: the number of nodes on the shortest path from the root down to a **leaf** (0 for the empty tree). Careful: a node with one child is not a leaf.' }],
        starterCode: `${TREE}
def min_depth(root):
    pass`,
        solution: `${TREE}
def min_depth(root):
    if root is None:
        return 0
    if root.left is None:                  # only the right side has leaves
        return 1 + min_depth(root.right)
    if root.right is None:                 # only the left side has leaves
        return 1 + min_depth(root.left)
    return 1 + min(min_depth(root.left), min_depth(root.right))`,
        tests: [
          { input: 'min_depth(build([3, 9, 20, None, None, 15, 7]))', expected: '2' },
          { input: 'min_depth(build([2, None, 3, None, 4, None, 5, None, 6]))', expected: '5' },
          { input: 'min_depth(build([]))', expected: '0' },
          { input: 'min_depth(build([1, 2]))', expected: '2' },
        ] },
      { id: 'ex-count-at-depth',
        prompt: [{ t: 'p', text: 'Write `count_at_depth(root, k)`: how many nodes have depth exactly `k` (the root has depth 0).' }],
        starterCode: `${TREE}
def count_at_depth(root, k):
    pass`,
        solution: `${TREE}
def count_at_depth(root, k):
    if root is None or k < 0:
        return 0
    if k == 0:
        return 1                           # this node is at the target depth
    return count_at_depth(root.left, k - 1) + count_at_depth(root.right, k - 1)`,
        tests: [
          { input: 'count_at_depth(build([1, 2, 3, 4, 5, None, 6]), 2)', expected: '3' },
          { input: 'count_at_depth(build([1, 2, 3]), 0)', expected: '1' },
          { input: 'count_at_depth(build([1, 2, 3]), 5)', expected: '0' },
          { input: 'count_at_depth(build([]), 0)', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'trees/lowest-common-ancestor', title: 'Lowest common ancestor of a binary tree', level: 'interview', patterns: ['tree-traversal', 'dp-tree'],
      statement: [
        { t: 'p', text: 'Given the root of a binary tree and two **different** nodes `p` and `q` that are both in the tree, return their **lowest common ancestor** (LCA): the deepest node that has both `p` and `q` as descendants, where a node counts as a descendant of itself. The tree is **not** a search tree, so values tell you nothing about where a node is.' },
        { t: 'p', text: 'Solve it in one pass, $O(n)$ time, and prove that your function returns the LCA.' },
      ],
      examples: [
        { input: 'root = [3, 5, 1, 6, 2, 0, 8, None, None, 7, 4], p = 5, q = 1', output: '3' },
        { input: 'root = [3, 5, 1, 6, 2, 0, 8, None, None, 7, 4], p = 5, q = 4', output: '5', explanation: '5 is an ancestor of 4, and a node counts as its own descendant.' },
        { input: 'root = [1, 2], p = 1, q = 2', output: '1' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$, height ≤ 900', 'all values are distinct', '`p ≠ q`, and both are in the tree'],
      hints: [
        'Brute force: find the path from the root to `p` and to `q`, then take the last node the two paths share. Why is that the LCA?',
        'One pass: let `f(node)` report what it found in its subtree: `p`, `q`, both, or neither. What should it return in each case?',
        'If `node` is `p` or `q`, return `node`. Otherwise recurse left and right. If both sides return something, `node` is the LCA. If only one side does, pass that result up.',
        'Why is it safe to return `node` as soon as it equals `p`, without looking below it for `q`?',
      ],
      bruteForce: {
        idea: 'Record the root-to-node path for p and for q; the LCA is the last node at which the two paths agree.',
        code: `${TREE}
def lowest_common_ancestor(root, p, q):
    def path_to(node, target, path):
        """Append the path root..target to path; return True if found."""
        if node is None:
            return False
        path.append(node)
        if node is target:
            return True
        if path_to(node.left, target, path) or path_to(node.right, target, path):
            return True
        path.pop()                     # target is not below node
        return False

    pp, pq = [], []
    path_to(root, p, pp)
    path_to(root, q, pq)
    lca = root
    for a, b in zip(pp, pq):
        if a is not b:
            break
        lca = a
    return lca`,
        time: '$O(n)$ (two searches)', space: '$O(h)$ for the two paths',
      },
      optimized: {
        idea: 'One postorder pass: return the node itself if it is p or q, otherwise combine the children\'s reports; the first node that receives reports from both sides is the LCA.',
        code: `${TREE}
def lowest_common_ancestor(root, p, q):
    if root is None or root is p or root is q:
        return root
    left = lowest_common_ancestor(root.left, p, q)
    right = lowest_common_ancestor(root.right, p, q)
    if left is not None and right is not None:
        return root                    # p and q are on different sides
    return left if left is not None else right`,
        time: '$O(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**The brute force.** The common ancestors of $p$ and $q$ are exactly the nodes on both root paths, and they form a common prefix (both paths start at the root, and once they split they never meet again, because each node has one parent). The deepest shared node is the LCA.' },
        { t: 'p', text: '**What the one-pass function returns.** Claim: for any subtree $T$, the call returns (a) the LCA if $T$ contains both $p$ and $q$; (b) whichever of $p$, $q$ it contains, if it contains exactly one; (c) `None` if it contains neither. Proof by structural induction. Empty tree: (c). If the root of $T$ is $p$ (or $q$), the call returns the root: if the other node is below, the root is their LCA (case a, since an ancestor of itself and of the other); otherwise the root is the one node found (case b). Otherwise the root is neither, and the children\'s results are correct by hypothesis. Each of $p$ and $q$ appears once in the tree, so if one side contains both, the other side contains neither and returns `None`. Hence if **both** results are non-`None`, each side contains exactly one of $p$, $q$, and the root is the deepest node above both: case (a). If exactly one side is non-`None`, everything that was found lies on that side and its result is already correct for $T$. If neither, (c). ∎' },
        { t: 'p', text: '**Stopping early at p is safe.** If $q$ is below $p$, the LCA is $p$ itself, which is what is returned. If $q$ is elsewhere, the answer is found higher up, where the other side reports $q$. Either way the subtree below $p$ is not needed. **Cost:** each node is visited at most once with $O(1)$ work: $O(n)$ time and $O(h)$ stack. The method relies on both nodes being present; if one might be missing, a separate check (or a count of found nodes) is required.' },
      ],
      tests: [
        { input: '(lambda r: lowest_common_ancestor(r, find(r, 5), find(r, 1)).val)(build([3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]))', expected: '3' },
        { input: '(lambda r: lowest_common_ancestor(r, find(r, 5), find(r, 4)).val)(build([3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]))', expected: '5' },
        { input: '(lambda r: lowest_common_ancestor(r, find(r, 1), find(r, 2)).val)(build([1, 2]))', expected: '1' },
        { input: '(lambda r: lowest_common_ancestor(r, find(r, 7), find(r, 0)).val)(build([3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]))', expected: '3' },
        { input: '(lambda r: lowest_common_ancestor(r, find(r, 7), find(r, 6)).val)(build([3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]))', expected: '5' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **rooted tree**: one root, every other node has exactly one parent. So $n$ nodes have exactly $n − 1$ edges, and there is one path between any two nodes.',
      '**Depth** counts edges from the root down; **height** counts edges from a node down to its deepest leaf. Leaf height 0, empty tree −1 (edge convention). "Maximum depth" problems often count nodes instead: say which.',
      'A **binary tree** is empty or a root with a left and a right binary subtree. Left and right are different. $n$ nodes leave $n + 1$ empty child slots.',
      '**Shapes:** full (0 or 2 children; $L = I + 1$), perfect ($2^(h+1) − 1$ nodes), complete (levels filled left to right; array layout), height-balanced (difference ≤ 1 at **every** node), degenerate (a chain).',
      '**Height bounds:** $⌊log₂ n⌋ ≤ h ≤ n − 1$. Path operations are $O(h)$: $O(log n)$ only when balanced.',
      '**Representations:** linked nodes (default), array with children at $2i + 1$, $2i + 2$ and parent at $⌊(i − 1)/2⌋$ (complete trees, heaps), parent pointers, lists of children (general trees).',
      '**Recursion template:** a base case for `None` (the identity of the combine step), then combine the two subtree answers with the root. Correct by structural induction; $O(n)$ time, $O(h)$ stack.',
      '**Return what the parent needs:** when a node\'s answer needs more than its children\'s answers, return a pair (balanced, height) or record a global best (diameter). One pass beats re-measuring subtrees.',
      'Deep (degenerate) trees exceed Python\'s ~1,000-frame recursion limit; use an explicit stack or raise the limit.',
      'Catalan numbers count binary-tree shapes: 1, 1, 2, 5, 14, 42. [Advanced]',
    ],
    complexity: [
      { operation: 'Whole-tree recursion (size, height, sum, mirror)', worst: '$Θ(n)$', space: '$O(h)$', why: '$2n + 1$ calls, one active path.' },
      { operation: 'Root-to-leaf walk', worst: '$O(h)$', why: 'One step per level.' },
      { operation: 'Balanced / diameter, one pass', worst: '$Θ(n)$', space: '$O(h)$', why: 'Return height with the answer.' },
      { operation: 'Count nodes of a complete tree', worst: '$O(log² n)$', why: 'One child is always perfect.' },
      { operation: 'Array layout index arithmetic', worst: '$O(1)$', why: '$2i + 1$, $2i + 2$, $⌊(i − 1)/2⌋$.' },
    ],
    templates: [
      { id: 'tpl-combine', title: 'Combine the subtree answers', code: `def solve(root):
    if root is None:
        return BASE                       # identity of combine
    left = solve(root.left)
    right = solve(root.right)
    return combine(root.val, left, right)` },
      { id: 'tpl-pair', title: 'Return extra information (postorder)', code: `def check(node):
    if node is None:
        return True, -1                   # (answer, height)
    ok_l, hl = check(node.left)
    ok_r, hr = check(node.right)
    return ok_l and ok_r and abs(hl - hr) <= 1, 1 + max(hl, hr)` },
      { id: 'tpl-global', title: 'Return one thing, record another', code: `def solve(root):
    best = 0
    def height(node):
        nonlocal best
        if node is None:
            return -1
        hl, hr = height(node.left), height(node.right)
        best = max(best, hl + hr + 2)     # the answer whose top is node
        return 1 + max(hl, hr)
    height(root)
    return best` },
      { id: 'tpl-two-trees', title: 'Walk two trees together', code: `def same(a, b):
    if a is None or b is None:
        return a is b
    return a.val == b.val and same(a.left, b.left) and same(a.right, b.right)` },
    ],
  },

  flashcards: [
    { id: 'fc-edges', front: 'Edges in a tree with $n$ nodes?', back: '$n − 1$: each non-root node has exactly one parent edge.' },
    { id: 'fc-null-slots', front: 'Empty child slots in a binary tree with $n$ nodes?', back: '$n + 1$: $2n$ slots minus $n − 1$ edges.' },
    { id: 'fc-depth-height', front: 'Depth versus height?', back: 'Depth: edges from the root down to the node. Height: edges from the node down to its deepest leaf.' },
    { id: 'fc-empty-height', front: 'Height of the empty tree, and why?', back: '−1 (edge convention), so a leaf gets $1 + max(−1, −1) = 0$.' },
    { id: 'fc-full', front: 'Full binary tree: leaves versus internal nodes?', back: '$L = I + 1$.' },
    { id: 'fc-perfect', front: 'Nodes in a perfect tree of height $h$?', back: '$2^(h+1) − 1$.' },
    { id: 'fc-complete', front: 'What is a complete binary tree?', back: 'All levels full except possibly the last, which is filled from the left. Height $⌊log₂ n⌋$.' },
    { id: 'fc-bounds', front: 'Height range for $n$ nodes?', back: '$⌊log₂ n⌋ ≤ h ≤ n − 1$.' },
    { id: 'fc-array', front: 'Array layout (root at 0): children and parent of $i$?', back: 'Children $2i + 1$, $2i + 2$; parent $⌊(i − 1)/2⌋$.' },
    { id: 'fc-balanced', front: 'Height-balanced means?', back: 'At **every** node, subtree heights differ by at most 1.' },
    { id: 'fc-cost', front: 'Time and space of whole-tree recursion?', back: '$O(n)$ time ($2n + 1$ calls), $O(h)$ stack.' },
    { id: 'fc-pair', front: 'How to check balance in $O(n)$?', back: 'Return `(balanced, height)` from one postorder recursion.' },
    { id: 'fc-diameter', front: 'Longest path whose highest node is $v$?', back: '$height(L) + height(R) + 2$ edges (height −1 for empty).' },
    { id: 'fc-lca', front: 'One-pass LCA rule?', back: 'Return the node if it is p or q; if both sides report, this node is the LCA; else pass up the non-empty side.' },
  ],
};
