// Chapter 24 · Balanced Trees and AVL Rotations. Data only (schema v1): no functions, no markup.
import { TREE, AVL, AVL_INSERT } from '../snippets.js';

// Rotation pictures: y(x(T1, T2), T3) ⇄ x(T1, y(T2, T3)).
const ROT_BEFORE = { kind: 'tree', root: 'y', highlight: ['x', 'y'], nodes: [
  { id: 'y', label: 'y', children: ['x', 't3'] },
  { id: 'x', label: 'x', children: ['t1', 't2'] },
  { id: 't1', label: 'T1' }, { id: 't2', label: 'T2' }, { id: 't3', label: 'T3' },
] };
const ROT_AFTER = { kind: 'tree', root: 'x', highlight: ['x', 'y'], nodes: [
  { id: 'x', label: 'x', children: ['t1', 'y'] },
  { id: 'y', label: 'y', children: ['t2', 't3'] },
  { id: 't1', label: 'T1' }, { id: 't2', label: 'T2' }, { id: 't3', label: 'T3' },
] };

// The Fibonacci tree of height 4 (12 keys): the sparsest AVL tree of that height.
const FIB4 = (highlight) => ({ kind: 'tree', root: 'n8', highlight, nodes: [
  { id: 'n8', label: '8', children: ['n5', 'n11'] },
  { id: 'n5', label: '5', children: ['n3', 'n7'] },
  { id: 'n3', label: '3', children: ['n2', 'n4'] },
  { id: 'n2', label: '2', children: ['n1', null] },
  { id: 'n1', label: '1' },
  { id: 'n4', label: '4' },
  { id: 'n7', label: '7', children: ['n6', null] },
  { id: 'n6', label: '6' },
  { id: 'n11', label: '11', children: ['n10', 'n12'] },
  { id: 'n10', label: '10', children: ['n9', null] },
  { id: 'n9', label: '9' },
  { id: 'n12', label: '12' },
] });

// Shared core for the self-contained listings 2 and 3.
const CORE = `class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.height = 0

def height(node):
    return node.height if node else -1

def update(node):
    node.height = 1 + max(height(node.left), height(node.right))

def balance(node):
    return height(node.left) - height(node.right)

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)
    update(x)
    return x

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x
    update(x)
    update(y)
    return y`;

export default {
  schemaVersion: 1,
  id: 'avl-trees',

  // A — objectives
  objectives: [
    'Explain why a binary search tree is only as fast as it is short, and what it means for a family of trees to be **balanced** (height $O(log n)$ in the worst case).',
    'State the AVL invariant (at every node the two subtree heights differ by at most 1) and prove that it forces height below $1.441 log₂(n + 1)$, using the Fibonacci-like recurrence for the sparsest AVL tree.',
    'Perform left and right rotations, prove that a rotation preserves the inorder sequence (so the BST invariant), and state exactly which heights it changes.',
    'Recognise the four imbalance cases (LL, RR, LR, RL), fix each with one single or double rotation, and prove that after an insertion one fix restores the whole tree.',
    'Delete from an AVL tree, explain why deletion may need a rotation at every level, and handle the balance-factor-0 case that insertion never produces.',
    'Compare AVL trees with red-black trees, B-trees, treaps and Python\'s practical options, and decide when writing a balanced tree is worth it.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'binary-search-trees': 'You need the BST invariant and its inorder characterisation, search, insert and the three deletion cases (with the inorder successor), and the fact that every operation costs $O(h)$ while $h$ can reach $n − 1$ for sorted input.',
    'analyzing-recursion': 'You need to set up and solve a recurrence by unrolling and induction. The height bound comes from $N(h) = N(h − 1) + N(h − 2) + 1$, a Fibonacci-like recurrence whose solution grows like $φʰ$ with $φ ≈ 1.618$.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'The last chapter ended with a warning: a plain BST built from sorted keys is a linked list. Inserting 20,000 increasing keys into one took **12.7 seconds** on CPython 3.13 and produced a tree of height 19,999, so every later search walked the whole list. Sorted input is not rare. Timestamps, auto-increment IDs, log lines and sorted files all arrive in order.' },
    { t: 'p', text: 'Think of a bookshelf where you always add each new book at the right end of the shelf that it belongs after. If books arrive in alphabetical order, one shelf grows forever and the rest stay empty. A careful librarian notices when one side gets too long and **shifts a few books** between neighbouring shelves. That costs a little on each arrival but keeps every shelf short.' },
    { t: 'p', text: 'A **self-balancing** BST does the same. After every insert or delete it checks a cheap local rule about shape and, when the rule is broken, repairs it with a **rotation**: a constant-time rearrangement of two or three nodes that keeps the keys in order. The AVL tree (Adelson-Velsky and Landis, 1962, the first such scheme) uses the rule "the two subtrees of every node differ in height by at most one". The same 20,000 sorted keys go into an AVL tree in about a quarter of a second, with height 14, the minimum possible.' },
    { t: 'predict', prompt: 'An AVL tree may be lopsided by one level at every node. With that freedom, can its height still grow like $n$, or is it always $O(log n)$? Guess the largest possible height (in edges) of an AVL tree with 12 nodes.', accept: ['4'], numeric: true, placeholder: 'a number', explain: '**4.** A perfectly balanced tree on 12 nodes has height 3. The sparsest AVL tree of height 4 needs exactly 12 nodes (it is drawn in the deep dive), and height 5 needs 20. Being "off by at most one" at every node only stretches the height by a constant factor, about 1.44, never to linear.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'why-balance', title: 'Why balance, and what "balanced" means', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every BST operation (search, insert, delete, floor, successor) walks one root-to-leaf path, so it costs $Θ(h)$ where $h$ is the height. The height of $n$ keys lies between $⌊log₂ n⌋$ (as full as possible) and $n − 1$ (a chain), and a plain BST lets the insertion order choose. The goal of balancing is to take that choice away.' },
        { t: 'p', text: 'A family of trees is **balanced** if every tree in it with $n$ nodes has height $O(log n)$, that is, at most $c · log₂ n$ for a fixed constant $c$. Being perfectly full ($c = 1$) is too expensive to maintain: keeping the minimum height after every insertion can force rebuilding large parts of the tree. Every practical scheme accepts a constant $c > 1$ in exchange for cheap repairs.' },
        { t: 'table', head: ['Scheme', 'Shape rule', 'Height bound', 'Repair'], rows: [
          ['**AVL tree** (this chapter)', 'subtree heights differ by ≤ 1 at every node', '$< 1.441 log₂(n + 1)$', 'rotations on the path from the change to the root'],
          ['**Red-black tree** ([next chapter](#red-black-trees))', 'colour rules; no path more than twice as long as another', '$≤ 2 log₂(n + 1)$', 'recolouring plus at most 2 (insert) or 3 (delete) rotations'],
          ['**B-tree** (databases, file systems)', 'many keys per node, all leaves at the same depth', '$O(log_b n)$ for node size $b$', 'split or merge nodes'],
          ['**Treap**, **skip list**', 'random priorities or random levels', '$O(log n)$ **expected**', 'rotations or pointer updates'],
          ['**Scapegoat tree**', 'height within a constant of $log n$', '$O(log n)$', 'occasionally rebuild a whole subtree; $O(log n)$ amortized'],
        ], caption: 'All of these are binary search trees (or a generalisation) with an extra rule about shape. Search, floor, ceiling, range queries and inorder traversal are exactly the BST algorithms; only insert and delete change.' },
        { t: 'p', text: 'Because a balanced tree **is** a BST, everything from [Binary Search Trees](#binary-search-trees) carries over: the invariant, the inorder characterisation, search, the ordered queries and their proofs. This chapter adds one tool (the rotation) and one rule (the AVL condition), and shows that together they keep $h = O(log n)$ in the worst case, not just on average.' },
      ],
    },
    {
      id: 'rotations', title: 'Rotations: rearranging without breaking order', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **right rotation** at a node $y$ with left child $x$ lifts $x$ into $y$\'s place. $y$ becomes $x$\'s right child, and $x$\'s old right subtree $T2$ becomes $y$\'s new left subtree. A **left rotation** at $x$ is the exact inverse. Three pointers change; nothing else in the tree is touched.' },
        { t: 'figure', diagram: ROT_BEFORE, caption: 'Before a right rotation at y. T1, T2 and T3 are whole subtrees (possibly empty). Inorder: T1, x, T2, y, T3.' },
        { t: 'figure', diagram: ROT_AFTER, caption: 'After it: x is the subtree root. Inorder is still T1, x, T2, y, T3. A left rotation at x turns this picture back into the previous one.' },
        { t: 'callout', tone: 'proof', title: 'A rotation preserves the BST invariant', blocks: [
          { t: 'p', text: 'Before the rotation the inorder of the subtree is $T1, x, T2, y, T3$: $x$ is $y$\'s left child, so $x$\'s subtree comes before $y$, and inside it $T1$ comes before $x$ and $T2$ after. After the rotation, $x$ is the root with left subtree $T1$ and right subtree $y(T2, T3)$, whose inorder is $T2, y, T3$. So the whole inorder is again $T1, x, T2, y, T3$, the same sequence. A binary tree is a BST exactly when its inorder is strictly increasing ([Binary Search Trees](#binary-search-trees)), so the rotated subtree is a BST. Its set of keys is unchanged, so its position under its parent remains correct. ∎' },
        ] },
        { t: 'p', text: '**What a rotation does to heights.** Only $x$ and $y$ change children, so only their heights can change, and nodes inside $T1$, $T2$, $T3$ keep theirs. After a right rotation, $T1$ moves **up** one level, $T3$ moves **down** one level, and $T2$ stays at the same depth (it moved from under $x$ to under $y$, both one level below the subtree root). That is the whole trick: a rotation transfers one level of height from one side to the other.' },
        { t: 'p', text: 'In code, $y$\'s height must be recomputed **before** $x$\'s, because after the rotation $y$ is $x$\'s child and $x$\'s height depends on it. Each rotation is $O(1)$ time and $O(1)$ space.' },
      ],
    },
    {
      id: 'invariant', title: 'The AVL invariant and the height bound', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Heights in this course are counted in **edges**: a leaf has height 0 and the empty tree $−1$. The **balance factor** of a node is $bf = height(left) − height(right)$. An **AVL tree** is a BST in which every node has $bf ∈ {−1, 0, +1}$. Each node stores its height (an integer), so a balance factor is computed in $O(1)$.' },
        { t: 'callout', tone: 'warning', title: 'AVL does not mean complete or perfect', blocks: [
          { t: 'p', text: 'The rule is local: the two subtrees of each node may differ by one level. Leaves can therefore sit at many different depths. In the tree below, the shallowest leaf (12) is at depth 2 and the deepest (1) at depth 4, yet every node satisfies the rule.' },
        ] },
        { t: 'figure', diagram: FIB4(), caption: 'A Fibonacci tree: the sparsest AVL tree of height 4. Each node\'s left subtree is the sparsest tree of height one less, and its right subtree the sparsest of height two less. Its 12 nodes are the fewest any AVL tree of height 4 can have.' },
        { t: 'p', text: '**How tall can an AVL tree be?** Turn the question around: what is the **fewest** nodes $N(h)$ an AVL tree of height $h$ can have? $N(−1) = 0$ and $N(0) = 1$. For $h ≥ 1$ the root has a subtree of height $h − 1$ (otherwise the height would not be $h$), and the other subtree must have height at least $h − 2$ by the AVL rule. To use as few nodes as possible, take height exactly $h − 2$ on the other side, and make both subtrees as sparse as possible. So' },
        { t: 'formula', text: 'N(h) = N(h − 1) + N(h − 2) + 1,   N(−1) = 0,  N(0) = 1', caption: 'Values: 1, 2, 4, 7, 12, 20, 33, 54 for h = 0 … 7.' },
        { t: 'p', text: 'Compare with the Fibonacci numbers $F(1) = F(2) = 1$, $F(k) = F(k − 1) + F(k − 2)$: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55. Adding 1 to both sides, $N(h) + 1 = (N(h − 1) + 1) + (N(h − 2) + 1)$, so $N(h) + 1$ obeys the Fibonacci recurrence with $N(−1) + 1 = 1 = F(2)$ and $N(0) + 1 = 2 = F(3)$. Hence $N(h) = F(h + 3) − 1$ (check: $N(4) = F(7) − 1 = 12$).' },
        { t: 'callout', tone: 'proof', title: 'An AVL tree with n nodes has height below 1.441 log₂(n + 1)', blocks: [
          { t: 'p', text: '**Step 1: $F(k) ≥ φᵏ⁻²$ for $k ≥ 1$**, where $φ = (1 + √5)/2 ≈ 1.618$ satisfies $φ² = φ + 1$. Base cases: $F(1) = 1 ≥ φ⁻¹ ≈ 0.618$ and $F(2) = 1 ≥ φ⁰ = 1$. Step: $F(k) = F(k − 1) + F(k − 2) ≥ φᵏ⁻³ + φᵏ⁻⁴ = φᵏ⁻⁴(φ + 1) = φᵏ⁻⁴ · φ² = φᵏ⁻²$.' },
          { t: 'p', text: '**Step 2.** An AVL tree of height $h$ with $n$ nodes has $n ≥ N(h) = F(h + 3) − 1 ≥ φʰ⁺¹ − 1$. So $φʰ⁺¹ ≤ n + 1$, and taking logarithms base $φ$:' },
          { t: 'formula', text: 'h ≤ log_φ(n + 1) − 1 = log₂(n + 1) / log₂ φ − 1 ≈ 1.4404 · log₂(n + 1) − 1' },
          { t: 'p', text: 'So $h = O(log n)$, and every BST operation on an AVL tree costs $O(log n)$ in the **worst** case. The constant 1.44 means an AVL tree is at most about 44% taller than the best possible tree on the same keys. ∎' },
        ] },
        { t: 'p', text: '**Measured** (CPython 3.13, listing 2): inserting $10³, 10⁴, 10⁵, 10⁶$ keys in **sorted** order gave heights 9, 13, 16, 19, which equal the minimum $⌊log₂ n⌋$. Inserting them in **random** order gave 11, 15, 19, 23, against the worst-case bound 13.4, 18.1, 22.9, 27.7. In practice AVL trees sit much closer to the minimum than the bound allows.' },
      ],
    },
    {
      id: 'insert', title: 'Insertion: four cases, one fix', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Insert exactly as in a plain BST: walk down and attach a new leaf. Only the heights of nodes on the path from the new leaf back up to the root can change, so only those nodes can become unbalanced. The recursive insert returns along exactly that path, so at each node on the way back it (1) recomputes the node\'s height from its children and (2) if $|bf| = 2$, repairs the node with rotations.' },
        { t: 'p', text: 'Let $z$ be the **lowest** node that is now unbalanced, and suppose its left side is too tall ($bf(z) = +2$; the right side is the mirror image). Let $x$ be $z$\'s left child. The new key went into $x$\'s subtree, either into $x$\'s left subtree or its right subtree. That gives the four cases, named by the two steps from $z$ toward the new key:' },
        { t: 'table', head: ['Case', 'Shape at z', 'Fix'], rows: [
          ['**LL**', '$bf(z) = +2$, $bf(x) = +1$: a straight line leaning left', 'one **right** rotation at $z$'],
          ['**LR**', '$bf(z) = +2$, $bf(x) = −1$: a bend (left, then right)', 'left rotation at $x$ (turns it into LL), then right rotation at $z$'],
          ['**RR**', '$bf(z) = −2$, $bf(x) = −1$ where $x$ is the right child', 'one **left** rotation at $z$'],
          ['**RL**', '$bf(z) = −2$, $bf(x) = +1$', 'right rotation at $x$, then left rotation at $z$'],
        ], caption: 'A rotation on a straight line moves the middle node to the top. A bend must be straightened first, because a single rotation on a bend just produces the mirror-image bend.' },
        { t: 'figure', diagram: { kind: 'tree', root: 'z', highlight: ['z', 'x', 'w'], nodes: [
          { id: 'z', label: '3', children: ['x', null] },
          { id: 'x', label: '1', children: [null, 'w'] },
          { id: 'w', label: '2' },
        ] }, caption: 'The LR case: insert 3, 1, 2. Node 3 has $bf = +2$ and its left child 1 has $bf = −1$. A right rotation at 3 alone would give 1(·, 3(2, ·)), still unbalanced. First rotate left at 1, giving 3(2(1, ·), ·), then right at 3, giving 2(1, 3).' },
        { t: 'callout', tone: 'proof', title: 'After an insertion, one fix at the lowest unbalanced node repairs the whole tree', blocks: [
          { t: 'p', text: '**LL.** Before the insertion $z$ was balanced and the insertion raised $x$\'s height by one, making $bf(z) = +2$. So before the insertion, for some $h$: $x$ had height $h + 1$, $z$\'s right subtree $C$ had height $h$, and $z$ had height $h + 2$. The new key went into $x$\'s left subtree $A$, which now has height $h + 1$, while $x$\'s right subtree $B$ has height $h$ (if $B$ also had height $h + 1$, $x$\'s height would not have grown; and $bf(x) = +1$ in this case). After the right rotation at $z$: $z$ has children $B$ and $C$, both of height $h$, so $z$ has height $h + 1$ and $bf = 0$; $x$ has children $A$ (height $h + 1$) and $z$ (height $h + 1$), so $x$ has height $h + 2$ and $bf = 0$.' },
          { t: 'p', text: '**LR.** Now the new key went into $x$\'s right subtree, rooted at $w$, which now has height $h + 1$, while $x$\'s left subtree $A$ has height $h$. $w$\'s two subtrees $B$ and $B′$ have heights $h$ and $h − 1$ in some order (or $w$ is the new leaf itself, when $h = −1$). After the double rotation, $w$ is the root with children $x(A, B)$ and $z(B′, C)$. Both children have height $h + 1$, because each has one subtree of height $h$ ($A$, respectively $C$) and one of height $h$ or $h − 1$; so $w$ has height $h + 2$ and every one of the three nodes is balanced.' },
          { t: 'p', text: '**Conclusion.** In both cases the repaired subtree has height $h + 2$, **exactly its height before the insertion**. Every ancestor of $z$ therefore sees the same child heights it saw before the insertion, and it was balanced then, so it is balanced now. The mirror cases are symmetric. So an insertion needs at most **one** single or double rotation, $O(1)$ work, on top of the $O(log n)$ walk. ∎' },
        ] },
        { t: 'p', text: 'The recursive code does not need to know which node is "lowest": it simply calls `rebalance` at every node on the way up. Below $z$ nothing is unbalanced, and above $z$ the heights are back to normal, so `rebalance` only rotates once. Recomputing heights on the way up is still $O(log n)$ in total.' },
        { t: 'callout', tone: 'note', title: 'Why the child\'s balance factor is never 0 here', blocks: [
          { t: 'p', text: 'If $z$ became unbalanced, $x$\'s height grew, which means the insertion made one of $x$\'s subtrees strictly taller than the other: $bf(x) = ±1$, never 0. Deletion is different (next section), and the code must treat $bf(x) = 0$ as the **single** rotation case.' },
        ] },
      ],
    },
    {
      id: 'delete', title: 'Deletion: the fix can cascade', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Delete as in a plain BST: a leaf is removed, a node with one child is spliced out, and a node with two children receives its inorder successor\'s key, after which the successor is removed from the right subtree. Then, exactly as for insertion, walk back up the path to the root, recomputing heights and calling `rebalance` at every node.' },
        { t: 'p', text: 'Removing a node from $z$\'s right subtree can make $bf(z) = +2$. Let $x$ be $z$\'s left child, the taller side. There are now **three** possibilities for $bf(x)$, because the deletion happened on the other side and $x$ can be perfectly balanced:' },
        { t: 'list', items: [
          '$bf(x) = +1$: right rotation at $z$ (LL). The subtree\'s height **drops by one**.',
          '$bf(x) = −1$: double rotation (LR). The height **drops by one**.',
          '$bf(x) = 0$: **single** right rotation at $z$. The subtree keeps its height, and $x$ ends with $bf = −1$. Choosing the double rotation here would be wrong: it can leave a node with $|bf| = 2$.',
        ] },
        { t: 'p', text: 'When the repaired subtree is one level shorter than it was before the deletion, its parent may now be unbalanced too. So deletion cannot stop after one fix: in the worst case there is a rotation at every level, $Θ(log n)$ rotations. Each is $O(1)$, so the total is still $O(log n)$.' },
        { t: 'figure', diagram: FIB4(['n11', 'n12', 'n8']), caption: 'Deleting 12 from the Fibonacci tree: 11 becomes unbalanced (bf +2), a right rotation there makes its subtree one level shorter, which in turn unbalances the root 8. Worked example 4 traces it.' },
        { t: 'p', text: '**Measured:** deleting all $10⁵$ keys of a random AVL tree in random order performed 37,656 single-rotation steps in total, about 0.38 per deletion (a double rotation counts as two). Insertions in random order performed about 0.70 rotation steps each. The cascades are real but rare.' },
      ],
    },
    {
      id: 'compare', title: 'AVL or something else?', label: 'advanced',
      blocks: [
        { t: 'table', head: ['', 'AVL tree', 'Red-black tree', 'Sorted list + `bisect` (Python)'], rows: [
          ['worst-case height', '$< 1.441 log₂(n + 1)$', '$≤ 2 log₂(n + 1)$', 'n/a (binary search: $⌈log₂(n + 1)⌉$ probes)'],
          ['search', '$O(log n)$, the shortest of the trees', '$O(log n)$', '$O(log n)$, cache-friendly'],
          ['insert / delete', '$O(log n)$; ≤ 1 fix per insert, up to $O(log n)$ rotations per delete', '$O(log n)$; ≤ 2 rotations per insert, ≤ 3 per delete', '$O(n)$ shifting (a fast `memmove`)'],
          ['extra memory per node', 'one small integer (height, or a 2-bit balance factor)', 'one bit (colour)', 'none'],
          ['typical use', 'read-heavy ordered data, in-memory indexes', 'library maps: C++ `std::map`, Java `TreeMap`, Linux kernel', 'Python code up to roughly $10⁵$ keys'],
        ] },
        { t: 'p', text: 'AVL trees are stricter, so they are shorter and searches are slightly faster; red-black trees tolerate more imbalance, so updates do fewer rotations and the bound on rotations per update is constant. Both give $O(log n)$ for everything. The next chapter covers red-black trees.' },
        { t: 'p', text: '**In Python practice** the constant factors dominate. Searching $10⁵$ keys in an AVL tree of $10⁶$ keys took 0.67 s; `bisect` on a sorted list of the same keys took 0.17 s. But inserting with `bisect.insort` costs $O(n)$ each: $10⁵$ random insertions took 0.77 s, and $10⁶$ took **188 s**, while $10⁶$ AVL insertions took about 10–20 s. The third-party `sortedcontainers.SortedList` (a list of sorted lists) is the usual answer for large dynamic ordered data in Python. In interviews, say "a balanced BST such as a red-black tree (Java `TreeMap`, C++ `std::map`) gives $O(log n)$" and write one only if asked.' },
        { t: 'callout', tone: 'interview', title: 'What interviewers expect', blocks: [
          { t: 'p', text: 'Knowing that self-balancing trees exist, that they guarantee $O(log n)$ worst case, and what a rotation is: **essential**. Drawing a rotation and naming the four cases: common at senior levels. Writing full AVL delete from memory: rare. "Balanced Binary Tree" (check the AVL condition) and "Balance a BST" are the standard coding questions, both in the practice set.' },
        ] },
      ],
    },
    {
      id: 'augment', title: 'Augmented AVL trees: order statistics in O(log n)', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The previous chapter stored subtree **sizes** in BST nodes to answer "k-th smallest" and "how many keys are less than x" in $O(h)$. In an AVL tree $h = O(log n)$, so both become $O(log n)$ worst case. The one new obligation: a rotation changes the subtrees of $x$ and $y$, so it must recompute their sizes too, in the same order as heights ($y$ first, then $x$). Any field computed from a node\'s own data and its children\'s fields (size, height, sum of keys, maximum endpoint in an interval tree) can be maintained this way.' },
        { t: 'p', text: 'The interview problem "count of smaller numbers after self" uses exactly this: insert the numbers from right to left into a size-augmented AVL tree and, before each insertion, ask for the rank of the number. That gives $O(n log n)$ in the worst case, where a plain BST degrades to $O(n²)$ on sorted input.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: ROT_BEFORE, caption: 'Right rotation, before: y with left child x. The interactive BST visualizer arrives with the other visualizers; these figures are static.' },
    { diagram: ROT_AFTER, caption: 'Right rotation, after: x on top. T1 rose a level, T3 sank a level, T2 changed parent but not depth. Inorder unchanged.' },
    { diagram: { kind: 'tree', root: 'a', nodes: [
      { id: 'a', label: '30', children: ['b', 'c'] },
      { id: 'b', label: '20', children: ['d', 'e'] },
      { id: 'c', label: '40', children: [null, 'f'] },
      { id: 'd', label: '10' }, { id: 'e', label: '25' }, { id: 'f', label: '50' },
    ] }, caption: 'Inserting 10, 20, 30, 40, 50, 25 into an empty AVL tree ends here (worked example 3): two single rotations and one double rotation along the way, height 2.' },
    { diagram: FIB4(), caption: 'The sparsest AVL tree of height 4: $N(4) = 12$ nodes. The counts 1, 2, 4, 7, 12, 20, … are Fibonacci numbers minus one, which is where the $1.44 log₂ n$ bound comes from.' },
  ],

  // F — code
  code: [
    {
      id: 'rotations', title: 'Heights, balance factors and rotations',
      code: `class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.height = 0                  # a leaf has height 0; an empty tree -1

def height(node):
    return node.height if node else -1

def update(node):
    node.height = 1 + max(height(node.left), height(node.right))

def balance(node):
    return height(node.left) - height(node.right)

def rotate_right(y):
    """y's left child x becomes the subtree root. Inorder is unchanged."""
    x = y.left
    y.left = x.right                     # T2 moves from x to y
    x.right = y
    update(y)                            # y is now below x: update it first
    update(x)
    return x

def rotate_left(x):
    """Mirror image: x's right child y becomes the subtree root."""
    y = x.right
    x.right = y.left
    y.left = x
    update(x)
    update(y)
    return y

def inorder(node):
    return inorder(node.left) + [node.key] + inorder(node.right) if node else []

# The chain 1 -> 2 -> 3, each key the right child of the one before
a, b, c = Node(1), Node(2), Node(3)
a.right, b.right = b, c
update(c); update(b); update(a)
print(inorder(a), a.height, balance(a))      # [1, 2, 3] 2 -2
root = rotate_left(a)
print(inorder(root), root.key, root.height)  # [1, 2, 3] 2 1`,
      walkthrough: [
        { lines: [1, 6], text: 'Each node stores its own **height** so that balance factors cost $O(1)$. A new node is a leaf, height 0.' },
        { lines: [8, 15], text: '`height` maps the empty tree to $−1$, so a leaf\'s height is $1 + max(−1, −1) = 0$. `update` recomputes a node from its children (which must already be correct). `balance` is left height minus right height.' },
        { lines: [17, 24], text: '**Right rotation.** `x` is lifted; its right subtree (T2) is handed to `y` as `y`\'s new left subtree; `y` becomes `x`\'s right child. Three pointer assignments, then heights: `y` first because it is now `x`\'s child.' },
        { lines: [26, 33], text: '**Left rotation** is the mirror image: swap every `left` and `right`. Rotating left at `x` undoes a right rotation that produced `x`.' },
        { lines: [35, 36], text: 'Inorder as a list, to check that a rotation keeps the order.' },
        { lines: [38, 44], text: 'The chain 1 → 2 → 3 has height 2 and balance $−2$ at the root (an RR shape). One left rotation at 1 makes 2 the root with children 1 and 3: height 1, inorder still `[1, 2, 3]`. The caller must use the returned node as the new root.' },
      ],
      tests: [
        { input: 'inorder(root)', expected: '[1, 2, 3]' },
        { input: '(root.key, root.left.key, root.right.key)', expected: '(2, 1, 3)' },
        { input: '(root.height, root.left.height, root.right.height)', expected: '(1, 0, 0)' },
        { input: 'inorder(rotate_right(root))', expected: '[1, 2, 3]' },
      ],
    },
    {
      id: 'insert', title: 'AVL insertion with rebalancing',
      code: `${CORE}

def rebalance(node):
    """Restore |balance| <= 1 at node. Its subtrees must already be AVL trees
    whose heights differ by at most 2. Returns the new subtree root."""
    update(node)
    b = balance(node)
    if b > 1:                            # left side too tall
        if balance(node.left) < 0:       # LR: straighten the bend first
            node.left = rotate_left(node.left)
        return rotate_right(node)        # LL, or LR after the first step
    if b < -1:                           # right side too tall
        if balance(node.right) > 0:      # RL
            node.right = rotate_right(node.right)
        return rotate_left(node)         # RR
    return node

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    else:
        return node                      # already present
    return rebalance(node)

def shape(node):
    """Nested tuples (key, left, right); a leaf is just its key."""
    if node is None:
        return None
    if node.left is None and node.right is None:
        return node.key
    return (node.key, shape(node.left), shape(node.right))

root = None
for k in [1, 2, 3, 4, 5, 6, 7]:
    root = insert(root, k)
print(shape(root), root.height)   # (4, (2, 1, 3), (6, 5, 7)) 2`,
      walkthrough: [
        { lines: [1, 29], text: 'The node, `height`, `update`, `balance` and the two rotations from listing 1 (repeated so this listing runs on its own).' },
        { lines: [31, 35], text: '`rebalance` first refreshes the node\'s height from its children, which the recursive calls below have already fixed.' },
        { lines: [36, 39], text: '**Left too tall** ($bf = +2$). If the left child leans right ($bf < 0$) it is a bend (LR): rotate left at the child, which turns it into a straight LL line, and **reattach** the result as `node.left`. Then one right rotation at `node` puts the middle key on top.' },
        { lines: [40, 44], text: '**Right too tall**: the mirror image (RL, then RR). Note the strict comparisons `< 0` and `> 0`: a child with $bf = 0$ (possible only after deletion) must get the **single** rotation.' },
        { lines: [46, 55], text: 'Plain BST insertion, then `rebalance` on the way back up. Every node on the path is refreshed, so stored heights stay correct, and the first unbalanced node met (the lowest) is repaired. Duplicates return early: nothing changed below, so nothing needs fixing.' },
        { lines: [57, 63], text: 'A compact picture of the shape for printing and tests.' },
        { lines: [65, 68], text: 'Inserting 1 … 7 in sorted order, the worst case for a plain BST, gives the **perfect** tree of height 2. Rotations happen at 3 (left at 1), 5 (left at 3), 6 (left at 2) and 7 (left at 5).' },
      ],
      tests: [
        { input: 'shape(root)', expected: '(4, (2, 1, 3), (6, 5, 7))' },
        { input: '(lambda r: shape(r))(insert(insert(insert(None, 3), 1), 2))', expected: '(2, 1, 3)' },
        { input: '(lambda r: (shape(r), r.height))(insert(insert(insert(None, 1), 3), 2))', expected: '((2, 1, 3), 1)' },
        { input: 'shape(insert(root, 4)) == shape(root)', expected: 'True' },
      ],
    },
    {
      id: 'delete', title: 'AVL deletion',
      code: `${CORE}

def rebalance(node):
    update(node)
    b = balance(node)
    if b > 1:
        if balance(node.left) < 0:
            node.left = rotate_left(node.left)
        return rotate_right(node)
    if b < -1:
        if balance(node.right) > 0:
            node.right = rotate_right(node.right)
        return rotate_left(node)
    return node

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    else:
        return node
    return rebalance(node)

def delete(node, key):
    """Remove key if present; return the new subtree root."""
    if node is None:
        return None                      # key absent: nothing to do
    if key < node.key:
        node.left = delete(node.left, key)
    elif key > node.key:
        node.right = delete(node.right, key)
    else:
        if node.left is None:            # zero or one child: splice out
            return node.right
        if node.right is None:
            return node.left
        succ = node.right                # two children: inorder successor
        while succ.left is not None:
            succ = succ.left
        node.key = succ.key
        node.right = delete(node.right, succ.key)
    return rebalance(node)

def keys(node):
    return keys(node.left) + [node.key] + keys(node.right) if node else []

root = None
for k in [8, 5, 11, 3, 7, 10, 12, 2, 4, 6, 9, 1]:   # the Fibonacci tree
    root = insert(root, k)
print(root.key, root.height)                        # 8 4
root = delete(root, 12)                             # two rotations cascade
print(root.key, root.height, keys(root) == list(range(1, 12)))   # 5 3 True`,
      walkthrough: [
        { lines: [1, 53], text: 'Node, rotations, `rebalance` and `insert` as in listing 2.' },
        { lines: [55, 62], text: 'Walk down as in BST search. A missing key reaches `None` and nothing changes; the `rebalance` calls on the way back are then harmless.' },
        { lines: [63, 67], text: '**Zero or one child:** return the other child (possibly `None`) so the parent links past this node. The returned subtree was already a valid AVL tree.' },
        { lines: [68, 72], text: '**Two children:** copy in the inorder successor\'s key (the minimum of the right subtree) and delete that key from the right subtree. The recursive call rebalances every node on the path down to the successor.' },
        { lines: [73, 73], text: 'Rebalance on the way up. Unlike insertion, more than one node on the path may need a rotation, and the `bf = 0` child case is handled by the strict comparisons inside `rebalance`.' },
        { lines: [78, 83], text: 'Inserting the keys of the Fibonacci tree in level order reproduces it exactly (no rotations are needed). Deleting 12 rotates at 11 and then at 8; the root becomes 5 and the height drops from 4 to 3.' },
      ],
      tests: [
        { input: '(root.key, root.height)', expected: '(5, 3)' },
        { input: 'keys(root)', expected: '[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]' },
        { input: 'keys(delete(root, 99))', expected: '[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]' },
        { input: '(lambda r: (r.key, keys(r)))(delete(insert(insert(insert(None, 2), 1), 3), 2))', expected: '(3, [1, 3])' },
        { input: 'delete(insert(None, 1), 1) is None', expected: 'True' },
      ],
    },
    {
      id: 'checker', title: 'Checking an AVL tree, and the sparsest trees',
      code: `class Node:
    def __init__(self, key, left=None, right=None):
        self.key, self.left, self.right = key, left, right

def avl_height(node, lo=float("-inf"), hi=float("inf")):
    """Height of node's subtree if it is a valid AVL tree, else None."""
    if node is None:
        return -1
    if not (lo < node.key < hi):
        return None                              # BST order broken
    hl = avl_height(node.left, lo, node.key)
    hr = avl_height(node.right, node.key, hi)
    if hl is None or hr is None or abs(hl - hr) > 1:
        return None
    return 1 + max(hl, hr)

def min_nodes(h):
    """Fewest nodes in an AVL tree of height h: N(h) = N(h-1) + N(h-2) + 1."""
    if h < 0:
        return 0
    prev, cur = 0, 1                             # N(-1), N(0)
    for _ in range(h):
        prev, cur = cur, cur + prev + 1
    return cur

def fib_tree(h, first=1):
    """A sparsest AVL tree of height h on consecutive keys from first.
    Returns (root, next unused key)."""
    if h < 0:
        return None, first
    if h == 0:
        return Node(first), first + 1
    left, k = fib_tree(h - 1, first)
    right, nxt = fib_tree(h - 2, k + 1)
    return Node(k, left, right), nxt

print([min_nodes(h) for h in range(8)])          # [1, 2, 4, 7, 12, 20, 33, 54]
root, nxt = fib_tree(4)
print(root.key, nxt - 1, avl_height(root))       # 8 12 4
print(avl_height(Node(2, Node(1, Node(0)))))     # None: 2 has bf +2`,
      walkthrough: [
        { lines: [1, 3], text: 'A plain node without a stored height: the checker computes heights itself, so it can also check trees that came from elsewhere.' },
        { lines: [5, 15], text: 'One postorder pass checks all three things: the BST bounds passed down from the ancestors (as in the BST validator), the balance at every node, and the height, which is passed up. `None` means "invalid somewhere below" and propagates to the root. $O(n)$ time, $O(h)$ stack.' },
        { lines: [17, 24], text: 'The recurrence $N(h) = N(h − 1) + N(h − 2) + 1$ evaluated bottom-up in $O(h)$, like Fibonacci. The naive recursive version would recompute subproblems exponentially often.' },
        { lines: [26, 35], text: 'Building the sparsest tree follows the recurrence directly: left subtree of height $h − 1$, the root key, right subtree of height $h − 2$. Assigning keys in inorder order (left first, then the root, then right) makes it a BST.' },
        { lines: [37, 40], text: 'The Fibonacci tree of height 4 has 12 nodes and root 8, the tree drawn in the deep dive. The chain 2 → 1 → 0 is a BST but not AVL.' },
      ],
      tests: [
        { input: '[min_nodes(h) for h in range(-1, 8)]', expected: '[0, 1, 2, 4, 7, 12, 20, 33, 54]' },
        { input: 'avl_height(fib_tree(6)[0])', expected: '6' },
        { input: 'fib_tree(6)[1] - 1 == min_nodes(6)', expected: 'True' },
        { input: 'avl_height(Node(2, Node(1), Node(3)))', expected: '1' },
        { input: 'avl_height(Node(2, Node(3), Node(1))) is None', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'search, min, max, floor, ceiling, successor', best: '$O(1)$', average: '$O(log n)$', worst: '$O(log n)$', space: '$O(1)$ iterative', why: 'The BST algorithms unchanged; they walk one path, and the AVL height is $< 1.441 log₂(n + 1)$.' },
      { operation: 'insert', worst: '$O(log n)$', space: '$O(log n)$ recursion', why: 'An $O(log n)$ walk down, then $O(1)$ height updates per level on the way up, plus at most one single or double rotation (proved in the insertion section).' },
      { operation: 'delete', worst: '$O(log n)$; up to $Θ(log n)$ rotations', space: '$O(log n)$ recursion', why: 'Same walk; a fix can shorten a subtree and unbalance its parent, so there may be one rotation per level, each $O(1)$. Measured on random data: ≈ 0.38 rotation steps per delete.' },
      { operation: 'one rotation', worst: '$O(1)$', space: '$O(1)$', why: 'Three pointer changes and two height recomputations.' },
      { operation: 'build by $n$ insertions', worst: '$O(n log n)$', space: '$O(n)$', why: '$n$ insertions of $O(log n)$ each, **whatever the order**: sorted input is no longer a worst case. From already sorted keys, the middle-first build is $Θ(n)$ and also satisfies AVL.' },
      { operation: 'inorder, validate (check_avl)', worst: '$Θ(n)$', space: '$O(log n)$', why: 'Visit every node once; the stack depth is the height.' },
      { operation: 'rank / select with subtree sizes', worst: '$O(log n)$', space: '$O(1)$ extra per node', why: 'One path, deciding by the left subtree\'s size; rotations also refresh sizes in $O(1)$.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** All the $O(log n)$ bounds are worst case, a real improvement over a plain BST. Python constant factors are still large: a search in an AVL tree of $10⁶$ keys is about 4× slower than `bisect` on a sorted list, and the extra work on insertion (height updates, function calls on the way up) makes AVL insertion slower than plain BST insertion on random data ($10⁵$ random keys: 1.5 s against 0.27 s). The win is the guarantee: $10⁵$ sorted keys go into an AVL tree in about 1.2 s with height 16, while a plain BST needed 12.7 s for just $2 × 10⁴$ sorted keys.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Sorted input meets a rotation (RR)', level: 'beginner',
      problem: [{ t: 'p', text: 'Insert 1, 2, 3 into an empty AVL tree. Show the heights and balance factors after each step and the rotation that fixes the tree.' }],
      steps: [
        { text: '**Insert 1.** A single leaf: height 0, $bf = 0$.' },
        { text: '**Insert 2.** It goes right of 1. Heights: 2 is 0, 1 is 1. $bf(1) = −1 − 0 = −1$: allowed.' },
        { text: '**Insert 3.** It goes right of 1, then right of 2. On the way back: 3 has height 0; 2 has height 1 and $bf = −1$; 1 has height 2 and $bf = −1 − 1 = −2$. Node 1 is unbalanced.', state: { kind: 'tree', root: 'a', highlight: ['a'], nodes: [
          { id: 'a', label: '1', children: [null, 'b'] },
          { id: 'b', label: '2', children: [null, 'c'] },
          { id: 'c', label: '3' },
        ] } },
        { text: '**Which case?** The right side is too tall ($bf = −2$), and the right child 2 also leans right ($bf = −1$): a straight line, **RR**. Fix: one left rotation at 1.' },
        { text: '**Rotate left at 1.** 2 rises to the top, 1 becomes its left child, and 2\'s old left subtree (empty) becomes 1\'s right subtree. Heights: 1 and 3 are 0, 2 is 1. Every balance factor is 0. Inorder is still 1, 2, 3.', state: { kind: 'tree', root: 'b', highlight: ['b'], nodes: [
          { id: 'b', label: '2', children: ['a', 'c'] },
          { id: 'a', label: '1' }, { id: 'c', label: '3' },
        ] } },
      ],
      takeaway: 'On a straight line of three nodes, one rotation lifts the middle key to the top. The height went from 2 back to 1, exactly its height before 3 was inserted.',
    },
    {
      title: 'A bend needs two rotations (LR)', level: 'easy',
      problem: [{ t: 'p', text: 'Insert 3, 1, 2 into an empty AVL tree. Why does a single rotation fail, and what does the double rotation do?' }],
      steps: [
        { text: '**After inserting 3 and 1:** 1 is 3\'s left child. **Insert 2:** 2 < 3 go left; 2 > 1 go right. Heights on the way up: 2 is 0; 1 is 1 with $bf = −1 − 0 = −1$; 3 is 2 with $bf = 1 − (−1) = +2$. Node 3 is unbalanced.', state: { kind: 'tree', root: 'z', highlight: ['z'], nodes: [
          { id: 'z', label: '3', children: ['x', null] },
          { id: 'x', label: '1', children: [null, 'w'] },
          { id: 'w', label: '2' },
        ] } },
        { text: '**Which case?** Left too tall at 3, but the left child 1 leans **right**: a bend, **LR**.' },
        { text: '**Why a single right rotation at 3 fails.** It lifts 1, makes 3 its right child, and hands 1\'s right subtree (the node 2) to 3 as its left child: 1(·, 3(2, ·)). Now 1 has $bf = −2$: the mirror-image bend. Nothing improved.' },
        { text: '**Step 1: rotate left at 1** (the child). 2 rises above 1: the subtree becomes 2(1, ·), and 3 now has left child 2. The shape is a straight LL line 3 → 2 → 1.', state: { kind: 'tree', root: 'z', highlight: ['w'], nodes: [
          { id: 'z', label: '3', children: ['w', null] },
          { id: 'w', label: '2', children: ['x', null] },
          { id: 'x', label: '1' },
        ] } },
        { text: '**Step 2: rotate right at 3.** 2 rises to the top with children 1 and 3. All balance factors are 0, height 1, inorder 1, 2, 3.', state: { kind: 'tree', root: 'w', highlight: ['w'], nodes: [
          { id: 'w', label: '2', children: ['x', 'z'] },
          { id: 'x', label: '1' }, { id: 'z', label: '3' },
        ] } },
      ],
      takeaway: 'A double rotation brings the **grandchild** (the middle key of the three) to the top. The first rotation straightens the bend; the second is the ordinary single-rotation fix.',
    },
    {
      title: 'A longer insertion sequence', level: 'medium',
      problem: [{ t: 'p', text: 'Insert 10, 20, 30, 40, 50, 25 into an empty AVL tree. Identify every rotation and its case, and give the final tree.' }],
      steps: [
        { text: '**10, 20, 30.** 30 makes 10 have $bf = −2$ with right child 20 at $bf = −1$: RR, rotate left at 10. Tree: 20(10, 30).' },
        { text: '**40.** Goes right of 20, right of 30. Balance factors: 30 is $−1$, 20 is $0 − 1 = −1$. No rotation. Tree: 20(10, 30(·, 40)).' },
        { text: '**50.** Goes right of 20, 30, 40. Going up: 40 has $bf = −1$; 30 has $bf = −1 − 1 = −2$, and its right child 40 leans right: RR at 30. Rotate left at 30: 40(30, 50). The subtree height is back to 1, so 20 sees no change ($bf = 0 − 1 = −1$). Tree: 20(10, 40(30, 50)).', state: { kind: 'tree', root: 'a', highlight: ['d'], nodes: [
          { id: 'a', label: '20', children: ['b', 'd'] },
          { id: 'b', label: '10' },
          { id: 'd', label: '40', children: ['c', 'e'] },
          { id: 'c', label: '30' }, { id: 'e', label: '50' },
        ] } },
        { text: '**25.** 25 > 20 go right; 25 < 40 go left; 25 < 30 go left: 25 becomes 30\'s left child. Going up: 30 has height 1 ($bf = +1$), 40 has height 2 ($bf = 1 − 0 = +1$), 20 has $bf = 0 − 2 = −2$. Unbalanced at 20.', state: { kind: 'tree', root: 'a', highlight: ['a'], nodes: [
          { id: 'a', label: '20', children: ['b', 'd'] },
          { id: 'b', label: '10' },
          { id: 'd', label: '40', children: ['c', 'e'] },
          { id: 'c', label: '30', children: ['f', null] },
          { id: 'e', label: '50' }, { id: 'f', label: '25' },
        ] } },
        { text: '**Which case?** Right too tall at 20, and the right child 40 leans **left** ($bf = +1$): RL. **Step 1:** rotate right at 40, lifting 30: 30(25, 40(·, 50)). **Step 2:** rotate left at 20, lifting 30 to the root. 20 keeps its left child 10 and receives 30\'s old left subtree 25 as its right child.' },
        { text: '**Final tree:** 30(20(10, 25), 40(·, 50)). Balance factors: 20 is 0, 40 is $−1$, 30 is $1 − 1 = 0$. Height 2. Inorder 10, 20, 25, 30, 40, 50.', state: { kind: 'tree', root: 'c', highlight: ['c'], nodes: [
          { id: 'c', label: '30', children: ['a', 'd'] },
          { id: 'a', label: '20', children: ['b', 'f'] },
          { id: 'd', label: '40', children: [null, 'e'] },
          { id: 'b', label: '10' }, { id: 'f', label: '25' }, { id: 'e', label: '50' },
        ] } },
      ],
      takeaway: 'Always classify by two balance factors: the unbalanced node\'s (which side is too tall) and its taller child\'s (straight line or bend). Each insertion caused at most one fix, and after each fix the subtree was back to its old height.',
    },
    {
      title: 'Deletion: a rotation that cascades', level: 'hard',
      problem: [{ t: 'p', text: 'In the Fibonacci tree of height 4, 8(5(3(2(1, ·), 4), 7(6, ·)), 11(10(9, ·), 12)), delete 12. Trace the rebalancing all the way to the root.' }],
      steps: [
        { text: '**Remove 12.** It is a leaf: 11\'s right child becomes empty.', state: FIB4(['n12']) },
        { text: '**At 11.** Left child 10 has height 1, right side is empty ($−1$): $bf(11) = +2$. Its left child 10 has $bf = 0 − (−1) = +1$: LL. Rotate right at 11: 10(9, 11). This subtree now has height 1, but it had height 2 before the deletion: **it got shorter**.', state: { kind: 'tree', root: 'n8', highlight: ['n10'], nodes: [
          { id: 'n8', label: '8', children: ['n5', 'n10'] },
          { id: 'n5', label: '5', children: ['n3', 'n7'] },
          { id: 'n3', label: '3', children: ['n2', 'n4'] },
          { id: 'n2', label: '2', children: ['n1', null] },
          { id: 'n1', label: '1' }, { id: 'n4', label: '4' },
          { id: 'n7', label: '7', children: ['n6', null] },
          { id: 'n6', label: '6' },
          { id: 'n10', label: '10', children: ['n9', 'n11'] },
          { id: 'n9', label: '9' }, { id: 'n11', label: '11' },
        ] } },
        { text: '**At 8.** Its left subtree (rooted at 5) has height 3; its right subtree now has height 1. $bf(8) = +2$: unbalanced, because of the shrink one level below. The left child 5 has $bf = h(3) − h(7) = 2 − 1 = +1$: LL again.' },
        { text: '**Rotate right at 8.** 5 becomes the root; 8 becomes 5\'s right child and takes 5\'s old right subtree 7(6, ·) as its left child. 8 now has children 7 (height 1) and 10 (height 1): height 2, $bf = 0$. 5 has children 3 (height 2) and 8 (height 2): height 3, $bf = 0$.', state: { kind: 'tree', root: 'n5', highlight: ['n5', 'n8'], nodes: [
          { id: 'n5', label: '5', children: ['n3', 'n8'] },
          { id: 'n3', label: '3', children: ['n2', 'n4'] },
          { id: 'n2', label: '2', children: ['n1', null] },
          { id: 'n1', label: '1' }, { id: 'n4', label: '4' },
          { id: 'n8', label: '8', children: ['n7', 'n10'] },
          { id: 'n7', label: '7', children: ['n6', null] },
          { id: 'n6', label: '6' },
          { id: 'n10', label: '10', children: ['n9', 'n11'] },
          { id: 'n9', label: '9' }, { id: 'n11', label: '11' },
        ] } },
        { text: '**Why two rotations.** In a Fibonacci tree every node leans left as far as AVL allows. Shrinking a right subtree unbalances its parent; the fix shortens that parent\'s subtree, which unbalances the grandparent, and so on. In the Fibonacci tree of height $h$, deleting the right-most leaf rotates at about every other level up the right spine: $Θ(h) = Θ(log n)$ rotations.' },
        { text: '**Check.** Inorder 1, 2, …, 11; every balance factor is $−1$, 0 or $+1$; height 3. Listing 3 reproduces this trace (`delete(root, 12)` gives root 5, height 3).' },
      ],
      takeaway: 'After a deletion, a fix may make the subtree shorter, so the walk up must continue and may rotate again. Insertion fixes restore the old height and stop; deletion fixes do not.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Updating heights in the wrong order', blocks: [
      { t: 'p', text: 'In `rotate_right(y)` the old child `x` becomes the parent, so `update(y)` must run before `update(x)`. Reversing them computes `x`\'s height from `y`\'s **old** height; the stored heights drift and later balance factors are wrong. The checker `check_avl` (in the AVL practice problems) catches stale heights.' },
    ] },
    { kind: 'mistake', title: 'Not reattaching the rotated subtree', blocks: [
      { t: 'p', text: 'A rotation returns the new subtree root. `rotate_left(node.left)` without `node.left = …` leaves `node` pointing at the old child, now somewhere below, and part of the tree is lost. The same applies to `insert` and `delete`: always assign their result.' },
    ] },
    { kind: 'mistake', title: 'Double-rotating when the child is balanced', blocks: [
      { t: 'p', text: 'Writing `if balance(node.left) <= 0` (instead of `< 0`) for the LR test is invisible during insertion, where the child is never balanced, but breaks deletion. Counterexample: delete 9 from 7(3(2(1, ·), 4(·, 5)), 8(·, 9)). Node 7 now has $bf = +2$ and its left child 3 has $bf = 0$. The double rotation produces 4(3(2(1, ·), ·), 7(5, 8)), in which 3 has $bf = +2$. The single right rotation at 7 gives 3(2(1, ·), 7(4(·, 5), 8)), a valid AVL tree of the same height.' },
    ] },
    { kind: 'mistake', title: 'Stopping after the first fix in deletion', blocks: [
      { t: 'p', text: 'For insertion one fix suffices because it restores the subtree\'s old height. A deletion fix can leave the subtree one level shorter (worked example 4), so the rebalancing must continue to the root. The recursive version does this automatically; an iterative version with parent pointers must not `break` early.' },
    ] },
    { kind: 'misconception', title: '"AVL trees are perfectly balanced"', blocks: [
      { t: 'p', text: 'Only the two subtrees of each node are within one level of each other. Leaf depths can differ a lot (from 2 to 4 in the 12-node Fibonacci tree) and the height can be 44% above the minimum. The guarantee is $O(log n)$, not $⌊log₂ n⌋$.' },
    ] },
    { kind: 'edge-case', title: 'Height conventions', blocks: [
      { t: 'p', text: 'Some books count height in nodes (a leaf has height 1, the empty tree 0). The balance factor is a difference, so it is the same under both conventions, but formulas such as $N(h) = F(h + 3) − 1$ shift by one. Fix one convention (here: edges, empty $= −1$) and use it in `height`, `update` and every proof.' },
    ] },
    { kind: 'edge-case', title: 'Duplicates and missing keys', blocks: [
      { t: 'p', text: 'Inserting an existing key must return before `rebalance` changes anything (harmless either way, since no height changed). Deleting a missing key walks to `None` and returns: the tree is unchanged and the rebalance calls on the way up do nothing. For multisets, store a count in each node rather than inserting equal keys on one side, which would break the strict ordering the checker expects.' },
    ] },
    { kind: 'interview-pitfall', title: 'Writing an AVL tree when the question did not ask for one', blocks: [
      { t: 'p', text: 'If a problem needs an ordered set with $O(log n)$ operations, say so and name the tool (`TreeMap`, `std::set`, `SortedList`). Spending 30 minutes on rotations instead of the actual problem is a common way to fail the round. Write rotations when the question is about balancing itself, or when the interviewer asks.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bst', note: 'A balanced BST is a BST: every search, floor/ceiling, range and validation technique from the previous chapter applies unchanged, now with an $O(log n)$ worst-case guarantee.' },
    { pattern: 'tree-traversal', note: '"Balanced Binary Tree" is a postorder that returns heights upward, the same shape as diameter and maximum path sum; checking an AVL tree adds bounds passed downward.' },
    { pattern: 'divide-and-conquer', note: 'Building a balanced tree from sorted keys (middle as root, recurse on both halves) is the $O(n)$ alternative to $n$ AVL insertions.' },
    { pattern: 'design', note: 'Ordered-set designs (leaderboards, rank queries, calendars) assume a balanced BST underneath; augmenting it with sizes gives rank and select in $O(log n)$ ([Designing Data Structures](#data-structure-design)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'avl-trees/balanced', title: 'Balanced binary tree', level: 'beginner', patterns: ['tree-traversal'],
      statement: [{ t: 'p', text: 'Given the root of a binary tree, return `True` if it is **height-balanced**: at every node, the heights of the two subtrees differ by at most one (the AVL condition, ignoring key order). The empty tree is balanced.' }],
      examples: [
        { input: 'root = [3, 9, 20, None, None, 15, 7]', output: 'True' },
        { input: 'root = [1, 2, 2, 3, 3, None, None, 4, 4]', output: 'False', explanation: 'At the root, the left subtree has height 2 and the right subtree height 0.' },
        { input: 'root = []', output: 'True' },
      ],
      constraints: ['$0 ≤ n ≤ 5000$', 'node values are arbitrary integers'],
      hints: [
        'The condition must hold at **every** node, not only at the root. [1, 2, 2, 3, None, None, 3, 4, None, None, 4] has equal heights at the root but is unbalanced lower down.',
        'Computing the height separately at every node recomputes the same subtrees many times. Can one traversal compute heights and check balance together?',
        'Postorder: get both children\'s heights, check them, return your own height. Use a sentinel (say $−2$, or `None`) to report "unbalanced below" upward.',
      ],
      bruteForce: {
        idea: 'For every node, compute both subtree heights from scratch and compare them, then recurse into both children.',
        code: `${TREE}
def is_balanced(root):
    if root is None:
        return True
    if abs(tree_height(root.left) - tree_height(root.right)) > 1:
        return False
    return is_balanced(root.left) and is_balanced(root.right)`,
        time: '$O(n²)$ worst case (a chain-like tree recomputes long heights at each level); $O(n log n)$ on a balanced tree', space: '$O(h)$',
      },
      optimized: {
        idea: 'One postorder pass that returns the height of a balanced subtree, or $−2$ as soon as any subtree is unbalanced.',
        code: `${TREE}
def is_balanced(root):
    UNBALANCED = -2                      # no real height is -2

    def check(node):
        if node is None:
            return -1
        hl = check(node.left)
        if hl == UNBALANCED:
            return UNBALANCED
        hr = check(node.right)
        if hr == UNBALANCED or abs(hl - hr) > 1:
            return UNBALANCED
        return 1 + max(hl, hr)

    return check(root) != UNBALANCED`,
        time: '$O(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: 'By induction on the subtree: `check(node)` returns the height of `node`\'s subtree if every node in it satisfies the balance condition, and $−2$ otherwise. For `None` it returns $−1$, correct. Otherwise the condition holds in the whole subtree exactly when it holds in both child subtrees (the recursive results are not $−2$) **and** at `node` itself (`abs(hl - hr) <= 1`); in that case the height is $1 + max(hl, hr)$. Heights are never below $−1$, so $−2$ cannot be confused with a height. Each node is visited once: $O(n)$.' },
      ],
      tests: [
        { input: 'is_balanced(build([3, 9, 20, None, None, 15, 7]))', expected: 'True' },
        { input: 'is_balanced(build([1, 2, 2, 3, 3, None, None, 4, 4]))', expected: 'False' },
        { input: 'is_balanced(build([]))', expected: 'True' },
        { input: 'is_balanced(build([1, 2, 2, 3, None, None, 3, 4, None, None, 4]))', expected: 'False' },
        { input: 'is_balanced(build([1, None, 2]))', expected: 'True' },
        { input: 'is_balanced(build([1, None, 2, None, 3]))', expected: 'False' },
      ],
    },
    {
      id: 'avl-trees/min-nodes', title: 'Fewest nodes in an AVL tree of height h', level: 'easy', patterns: ['math'],
      statement: [
        { t: 'p', text: 'Write `min_nodes(h)`: the smallest number of nodes an AVL tree of height $h$ can have (height in edges, the empty tree has height $−1$). Then write `max_height(n)`: the largest height an AVL tree with $n ≥ 1$ nodes can have.' },
      ],
      examples: [
        { input: 'min_nodes(0), min_nodes(2), min_nodes(4)', output: '1, 4, 12' },
        { input: 'max_height(7), max_height(11), max_height(12)', output: '3, 3, 4', explanation: 'Height 4 needs 12 nodes, so 11 nodes allow at most height 3.' },
      ],
      constraints: ['$−1 ≤ h ≤ 90$', '$1 ≤ n ≤ 10¹⁸$'],
      hints: [
        'An AVL tree of height $h$ has one subtree of height $h − 1$. How short can the other one be?',
        '$N(h) = N(h − 1) + N(h − 2) + 1$ with $N(−1) = 0$, $N(0) = 1$. The plain recursion recomputes values exponentially often.',
        'Compute it bottom-up, keeping only the last two values. For `max_height`, increase $h$ while `min_nodes(h + 1) <= n`.',
      ],
      bruteForce: {
        idea: 'Evaluate the recurrence directly with recursion, and search $h$ upward for `max_height`.',
        code: `def min_nodes(h):
    if h < 0:
        return 0
    if h == 0:
        return 1
    return 1 + min_nodes(h - 1) + min_nodes(h - 2)

def max_height(n):
    h = 0
    while min_nodes(h + 1) <= n:
        h += 1
    return h`,
        time: '$Θ(φʰ)$ for `min_nodes`: the call tree has about as many nodes as $N(h)$ itself', space: '$O(h)$',
      },
      optimized: {
        idea: 'Bottom-up evaluation with two variables; `max_height` walks the same sequence until it passes $n$.',
        code: `def min_nodes(h):
    if h < 0:
        return 0
    prev, cur = 0, 1                     # N(-1), N(0)
    for _ in range(h):
        prev, cur = cur, cur + prev + 1
    return cur

def max_height(n):
    h, prev, cur = 0, 1, 2               # N(0), N(1)
    while cur <= n:
        h += 1
        prev, cur = cur, cur + prev + 1
    return h`,
        time: '$O(h)$, and $O(log n)$ for `max_height` because $N(h)$ grows like $φʰ$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The recurrence.** A tree of height $h ≥ 1$ has a root plus one subtree of height exactly $h − 1$ and another of height $h − 1$ or $h − 2$ (the AVL rule). Both subtrees must themselves be AVL trees, so each has at least $N$ of its height nodes; choosing heights $h − 1$ and $h − 2$ and the sparsest subtrees gives $1 + N(h − 1) + N(h − 2)$, and this is achieved by the Fibonacci tree. Since $N$ is increasing, height $h − 2$ on the short side is never worse.' },
        { t: 'p', text: '**max_height.** $N$ is strictly increasing, so the heights possible with $n$ nodes are exactly those $h$ with $N(h) ≤ n$ (a sparsest tree of height $h$ can be padded with extra nodes up to any $n$ between $N(h)$ and $2ʰ⁺¹ − 1$). The loop keeps the invariant `cur == N(h + 1)` and stops at the first $h$ with $N(h + 1) > n$.' },
      ],
      tests: [
        { input: '[min_nodes(h) for h in range(-1, 8)]', expected: '[0, 1, 2, 4, 7, 12, 20, 33, 54]' },
        { input: '(max_height(1), max_height(2), max_height(3), max_height(4))', expected: '(0, 1, 1, 2)' },
        { input: '(max_height(7), max_height(11), max_height(12))', expected: '(3, 3, 4)' },
        { input: 'min_nodes(20)', expected: '28656' },
        { input: 'max_height(10**6)', expected: '27' },
      ],
    },
    {
      id: 'avl-trees/balance-bst', title: 'Balance a binary search tree', level: 'medium', patterns: ['bst', 'divide-and-conquer'],
      statement: [{ t: 'p', text: 'Given the root of a BST (possibly very unbalanced), return a BST with the same keys whose height is as small as possible, $⌊log₂ n⌋$. Any such tree is accepted. Reusing the existing nodes is allowed.' }],
      examples: [
        { input: 'root = [1, None, 2, None, 3, None, 4]', output: '[2, 1, 3, None, None, None, 4] (or another tree of height 2)' },
        { input: 'root = [2, 1, 3]', output: '[2, 1, 3]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', 'keys are distinct'],
      hints: [
        'Which traversal of a BST lists its keys in sorted order?',
        'Given the sorted keys, which key should be the root so that both sides are as small as possible?',
        'Middle as root, then recurse on the left half and the right half (the previous chapter\'s listing 5).',
      ],
      bruteForce: {
        idea: 'Insert every key into an empty AVL tree. Correct and $O(n log n)$. AVL height can exceed the minimum for general insertion orders, but this feeds the keys in sorted order, which gives the minimum height (checked for every $n ≤ 2000$; not proved here).',
        code: `${TREE}
def balance_bst(root):
    def h(n): return n.height if n else -1
    def upd(n): n.height = 1 + max(h(n.left), h(n.right))
    def rot_r(y):
        x = y.left; y.left, x.right = x.right, y; upd(y); upd(x); return x
    def rot_l(x):
        y = x.right; x.right, y.left = y.left, x; upd(x); upd(y); return y
    def ins(n, k):
        if n is None:
            t = TreeNode(k); t.height = 0; return t
        if k < n.val: n.left = ins(n.left, k)
        else: n.right = ins(n.right, k)
        upd(n)
        b = h(n.left) - h(n.right)
        if b > 1:
            if h(n.left.left) < h(n.left.right): n.left = rot_l(n.left)
            return rot_r(n)
        if b < -1:
            if h(n.right.right) < h(n.right.left): n.right = rot_r(n.right)
            return rot_l(n)
        return n
    new = None
    for k in keys_inorder(root):
        new = ins(new, k)
    return new`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Collect the sorted keys with an inorder traversal, then build middle-first.',
        code: `${TREE}
def balance_bst(root):
    vals = keys_inorder(root)            # sorted, O(n)

    def build_range(lo, hi):             # keys vals[lo..hi]
        if lo > hi:
            return None
        mid = (lo + hi) // 2
        node = TreeNode(vals[mid])
        node.left = build_range(lo, mid - 1)
        node.right = build_range(mid + 1, hi)
        return node

    return build_range(0, len(vals) - 1)`,
        time: '$O(n)$', space: '$O(n)$ for the list, $O(log n)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Order.** The inorder of a BST is its sorted key list. `build_range` puts `vals[mid]` at the root with all smaller keys (indices below `mid`) on the left and all larger ones on the right, recursively, so the result is a BST on the same keys.' },
        { t: 'p', text: '**Height.** A range of $m$ keys is split into halves of sizes $⌊(m − 1)/2⌋$ and $⌈(m − 1)/2⌉$. By induction, a range of $m$ keys produces height $⌊log₂ m⌋$: for $2ᵏ ≤ m < 2ᵏ⁺¹$, both halves have fewer than $2ᵏ$ keys, so height at most $k − 1$, and the root adds one. No binary tree on $n$ nodes is shorter, since height $h$ holds at most $2ʰ⁺¹ − 1$ nodes.' },
        { t: 'p', text: 'Note that the result also satisfies the AVL condition, but an AVL tree need not have minimum height, which is why the brute force relies on sorted insertion order.' },
      ],
      tests: [
        { input: '(lambda r: (keys_inorder(r), tree_height(r)))(balance_bst(build([1, None, 2, None, 3, None, 4])))', expected: '([1, 2, 3, 4], 2)' },
        { input: '(lambda r: (keys_inorder(r), tree_height(r)))(balance_bst(build([2, 1, 3])))', expected: '([1, 2, 3], 1)' },
        { input: '(lambda r: (keys_inorder(r), tree_height(r)))(balance_bst(build([5])))', expected: '([5], 0)' },
        { input: '(lambda r: (keys_inorder(r), tree_height(r)))(balance_bst(build([7, 6, None, 5, None, 4, None, 3, None, 2, None, 1])))', expected: '([1, 2, 3, 4, 5, 6, 7], 2)' },
        { input: '(lambda r: (len(keys_inorder(r)), tree_height(r)))(balance_bst(build([1] + [x for k in range(2, 101) for x in (None, k)])))', expected: '(100, 6)' },
      ],
    },
    {
      id: 'avl-trees/avl-insert', title: 'Implement AVL insertion', level: 'hard', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'Using the given `Node` class (with a stored `height`, leaf $= 0$) and `height` helper, write `insert(root, key)` that inserts `key` (ignored if present) and returns the new root, keeping the tree an AVL tree with correct stored heights. Every operation must be $O(log n)$ in the worst case.' },
        { t: 'p', text: 'The tests use `avl_from(keys)` (insert each key in turn) and `check_avl(root)`, which returns the height and fails if the order, the balance or any stored height is wrong.' },
      ],
      examples: [
        { input: 'keys = [1, 2, 3, 4, 5, 6, 7]', output: 'height 2: the perfect tree with root 4' },
        { input: 'keys = [10, 20, 30, 40, 50, 25]', output: 'root 30, height 2' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', 'keys are comparable and distinct after removing repeats'],
      hints: [
        'Insert as in a plain BST, recursively. On the way back up, every node on the path needs its height recomputed.',
        'At a node with balance factor $+2$, look at the left child: leaning left is a straight line (one rotation), leaning right is a bend (two rotations).',
        'Write `rotate_left` / `rotate_right` that update `y` before `x` and return the new subtree root; then one `rebalance(node)` covers all four cases.',
      ],
      bruteForce: {
        idea: 'Insert as in a plain BST and, whenever the tree is no longer AVL, rebuild it completely from its sorted keys (middle first). Correct, but $O(n)$ per insertion.',
        code: `${AVL}
def insert(root, key):
    def plain(node):
        if node is None:
            return Node(key)
        if key < node.key:
            node.left = plain(node.left)
        elif key > node.key:
            node.right = plain(node.right)
        node.height = 1 + max(height(node.left), height(node.right))
        return node

    def ok(node):
        return node is None or (abs(height(node.left) - height(node.right)) <= 1
                                and ok(node.left) and ok(node.right))

    def build_range(ks, lo, hi):
        if lo > hi:
            return None
        mid = (lo + hi) // 2
        node = Node(ks[mid])
        node.left = build_range(ks, lo, mid - 1)
        node.right = build_range(ks, mid + 1, hi)
        node.height = 1 + max(height(node.left), height(node.right))
        return node

    root = plain(root)
    if not ok(root):
        ks = keys(root)
        root = build_range(ks, 0, len(ks) - 1)
    return root`,
        time: '$O(n)$ per insertion (the check alone visits every node)', space: '$O(n)$',
      },
      optimized: {
        idea: 'Recursive BST insertion, then `rebalance` at every node on the way up: refresh the height and apply the LL / LR / RR / RL fix when $|bf| = 2$.',
        code: `${AVL}
def update(node):
    node.height = 1 + max(height(node.left), height(node.right))

def balance(node):
    return height(node.left) - height(node.right)

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)
    update(x)
    return x

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x
    update(x)
    update(y)
    return y

def rebalance(node):
    update(node)
    b = balance(node)
    if b > 1:
        if balance(node.left) < 0:
            node.left = rotate_left(node.left)
        return rotate_right(node)
    if b < -1:
        if balance(node.right) > 0:
            node.right = rotate_right(node.right)
        return rotate_left(node)
    return node

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    else:
        return node
    return rebalance(node)`,
        time: '$O(log n)$ per insertion', space: '$O(log n)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: 'Only nodes on the insertion path change height, and the recursion revisits exactly those nodes bottom-up, so every stored height is refreshed after its children are final. Rotations preserve the inorder sequence (hence the BST order) and fix the stored heights of the two nodes they move.' },
        { t: 'p', text: 'At the lowest unbalanced node, the four-case analysis (deep dive) shows that one single or double rotation balances all moved nodes and restores the subtree\'s pre-insertion height; nodes above then see unchanged heights. The recursion depth is the height, $< 1.441 log₂(n + 1)$, so each insertion is $O(log n)$ and sorted input is no longer a worst case.' },
      ],
      tests: [
        { input: '(lambda r: (check_avl(r) <= 3, keys(r)))(avl_from([1, 2, 3, 4, 5, 6, 7]))', expected: '(True, [1, 2, 3, 4, 5, 6, 7])' },
        { input: '(lambda r: (check_avl(r) <= 3, keys(r)))(avl_from([10, 20, 30, 40, 50, 25]))', expected: '(True, [10, 20, 25, 30, 40, 50])' },
        { input: '(lambda r: (check_avl(r), keys(r)))(avl_from([3, 1, 2]))', expected: '(1, [1, 2, 3])' },
        { input: '(lambda r: (check_avl(r), keys(r)))(avl_from([5, 5, 3, 3, 8]))', expected: '(1, [3, 5, 8])' },
        { input: 'check_avl(avl_from(range(1000))) <= 13', expected: 'True' },
        { input: 'check_avl(avl_from([(k * 7919) % 2003 for k in range(2003)])) <= 15', expected: 'True' },
        { input: 'avl_from([]) is None', expected: 'True' },
      ],
    },
    {
      id: 'avl-trees/count-smaller', title: 'Count of smaller numbers after self', level: 'interview', patterns: ['bst', 'design'],
      statement: [{ t: 'p', text: 'Given a list `nums`, return a list `counts` where `counts[i]` is the number of elements to the **right** of index $i$ that are strictly smaller than `nums[i]`. Values may repeat. Aim for $O(n log n)$ in the worst case, including sorted input.' }],
      examples: [
        { input: 'nums = [5, 2, 6, 1]', output: '[2, 1, 1, 0]', explanation: 'Right of 5 are 2 and 1 (smaller); right of 2 is 1; right of 6 is 1; nothing right of 1.' },
        { input: 'nums = [-1, -1]', output: '[0, 0]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$−10⁴ ≤ nums[i] ≤ 10⁴$'],
      hints: [
        'Process the list from right to left. When you reach index $i$, the elements to its right are exactly the ones you have already seen.',
        'You need a set that supports "insert $x$" and "how many stored values are $< x$?" Which augmented tree from the BST chapter does that?',
        'A BST with subtree sizes gives rank in $O(h)$, but sorted input makes it a chain. Keep it AVL: rotations must update sizes as well as heights. Store a count per node for repeated values.',
      ],
      bruteForce: {
        idea: 'For each $i$, scan everything to its right.',
        code: `def count_smaller(nums):
    n = len(nums)
    return [sum(1 for j in range(i + 1, n) if nums[j] < nums[i]) for i in range(n)]`,
        time: '$Θ(n²)$', space: '$O(1)$ beyond the output',
      },
      optimized: {
        idea: 'Insert from the right into an AVL tree whose nodes store a multiplicity `cnt` and the total `size` of their subtree; query `rank(x)` (values $< x$) before inserting $x$.',
        code: `class Node:
    def __init__(self, key):
        self.key, self.cnt = key, 1      # cnt: copies of this value
        self.left = self.right = None
        self.height, self.size = 0, 1    # size: values in this subtree

def h(n): return n.height if n else -1
def sz(n): return n.size if n else 0

def update(n):
    n.height = 1 + max(h(n.left), h(n.right))
    n.size = sz(n.left) + sz(n.right) + n.cnt

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)
    update(x)
    return x

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x
    update(x)
    update(y)
    return y

def rebalance(n):
    update(n)
    b = h(n.left) - h(n.right)
    if b > 1:
        if h(n.left.left) < h(n.left.right):
            n.left = rotate_left(n.left)
        return rotate_right(n)
    if b < -1:
        if h(n.right.right) < h(n.right.left):
            n.right = rotate_right(n.right)
        return rotate_left(n)
    return n

def insert(n, key):
    if n is None:
        return Node(key)
    if key < n.key:
        n.left = insert(n.left, key)
    elif key > n.key:
        n.right = insert(n.right, key)
    else:
        n.cnt += 1
    return rebalance(n)

def rank(n, key):
    """How many stored values are < key."""
    r = 0
    while n:
        if key <= n.key:
            n = n.left
        else:
            r += sz(n.left) + n.cnt
            n = n.right
    return r

def count_smaller(nums):
    root, out = None, []
    for x in reversed(nums):
        out.append(rank(root, x))
        root = insert(root, x)
    return out[::-1]`,
        time: '$O(n log n)$ worst case', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Right to left.** When index $i$ is processed, the tree holds exactly `nums[i+1:]`, so `rank(root, nums[i])` is the answer for $i$.' },
        { t: 'p', text: '**rank is correct.** Walking down, whenever `key > n.key`, every value in `n`\'s left subtree and the `cnt` copies of `n.key` are smaller than `key`, and they are not in the subtree we move into: add them. When `key <= n.key`, nothing at `n` or to its right is smaller, so move left without adding. Every value smaller than `key` is counted exactly once: at the node where the walk last turned right above it, or at its own node.' },
        { t: 'p', text: '**Sizes stay correct.** `update` recomputes `size` from the children, and rotations call it on $y$ then $x$, so after any rotation both moved nodes have correct sizes (their subtrees changed, but the union of values did not). A repeated value only increments `cnt`, and `rebalance` on the way up refreshes every size on the path. The AVL invariant keeps the height $O(log n)$, so each `rank` and `insert` is $O(log n)$, even for sorted `nums`, where a plain BST would take $Θ(n²)$. (Alternatives with the same bound: merge sort counting inversions, or a Fenwick tree over compressed values.)' },
      ],
      tests: [
        { input: 'count_smaller([5, 2, 6, 1])', expected: '[2, 1, 1, 0]' },
        { input: 'count_smaller([-1])', expected: '[0]' },
        { input: 'count_smaller([-1, -1])', expected: '[0, 0]' },
        { input: 'count_smaller([1, 2, 3, 4])', expected: '[0, 0, 0, 0]' },
        { input: 'count_smaller([4, 3, 2, 1])', expected: '[3, 2, 1, 0]' },
        { input: 'count_smaller([2, 0, 1, 2, 0])', expected: '[3, 0, 1, 1, 0]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-complete', prompt: [{ t: 'p', text: 'Every AVL tree is a complete binary tree (all levels full except possibly the last).' }], answer: false,
        why: 'AVL only limits the height difference at each node. The 12-node Fibonacci tree has leaves at depths 2, 3 and 4, and missing nodes on several levels.' },
      { type: 'short', id: 'kc-root', prompt: [{ t: 'p', text: 'Insert 3, 1, 2 (in that order) into an empty AVL tree. Which key is at the root afterwards?' }], accept: ['2'],
        why: 'After 3 and 1, inserting 2 creates an LR bend at 3. The double rotation lifts the grandchild 2 to the root, with children 1 and 3.' },
      { type: 'mcq', id: 'kc-max-height', prompt: [{ t: 'p', text: 'What is the largest possible height (in edges) of an AVL tree with 7 nodes?' }], options: [
        { text: '3', correct: true, why: 'The sparsest AVL tree of height 3 has $N(3) = 7$ nodes, and height 4 needs 12. So 7 nodes allow height 3.' },
        { text: '2', correct: false, why: 'That is the **minimum** height of 7 nodes (the perfect tree). AVL allows taller shapes.' },
        { text: '4', correct: false, why: 'Height 4 needs at least $N(4) = 12$ nodes.' },
        { text: '6', correct: false, why: 'A chain of 7 nodes has height 6, but its root has balance factor $±6$.' },
      ] },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-rotate', prompt: [{ t: 'p', text: 'What does this print?' }], code: `class N:
    def __init__(self, k, l=None, r=None):
        self.k, self.l, self.r = k, l, r

def rot_right(y):
    x = y.l
    y.l, x.r = x.r, y
    return x

def ino(n):
    return ino(n.l) + [n.k] + ino(n.r) if n else []

t = N(6, N(3, N(1), N(4)), N(8))
t = rot_right(t)
print(t.k, t.r.k, t.r.l.k, ino(t))`, answer: '3 6 4 [1, 3, 4, 6, 8]',
        why: '3 rises to the root, 6 becomes its right child, and 3\'s old right child 4 becomes 6\'s left child. The inorder is unchanged.' },
      { type: 'mcq', id: 'mcq-insert-rotations', prompt: [{ t: 'p', text: 'How many rotations (counting a double rotation as two) can a single AVL **insertion** perform at most?' }], options: [
        { text: '2', correct: true, why: 'One fix at the lowest unbalanced node, single or double, restores that subtree\'s old height, so no ancestor needs fixing.' },
        { text: '1', correct: false, why: 'The LR and RL cases need two rotations.' },
        { text: '$O(log n)$', correct: false, why: 'That is true for **deletion**, where a fix can shorten the subtree. Insertion fixes restore the old height.' },
        { text: '$O(n)$', correct: false, why: 'Rotations only happen on the insertion path, which has $O(log n)$ nodes, and in fact only one fix happens.' },
      ] },
      { type: 'complexity', id: 'cx-delete-rotations', prompt: [{ t: 'p', text: 'In the worst case, how many rotations can one AVL **deletion** require, for a tree of $n$ keys?' }], options: [
        { text: '$Θ(log n)$', correct: true, why: 'Each fix can shorten its subtree by one and unbalance the parent; Fibonacci trees realise a rotation at a constant fraction of the levels.' },
        { text: '$O(1)$', correct: false, why: 'That holds for insertion (and for red-black deletion, at most 3), not for AVL deletion: see worked example 4.' },
        { text: '$Θ(n)$', correct: false, why: 'Rotations occur only on one root-to-leaf path, of length $O(log n)$.' },
        { text: '$Θ(log² n)$', correct: false, why: 'There is at most one fix per level of a single path.' },
      ] },
      { type: 'mcq', id: 'mcq-update-order', prompt: [{ t: 'p', text: 'In `rotate_right(y)`, why must `update(y)` run before `update(x)`?' }], options: [
        { text: 'After the rotation, $y$ is $x$\'s child, and a node\'s height is computed from its children\'s heights.', correct: true, why: 'Updating $x$ first would read $y$\'s old (too large) height.' },
        { text: 'Because $y$ was the root before the rotation.', correct: false, why: 'What matters is the structure **after** the rotation: children before parents.' },
        { text: 'It does not matter; both are recomputed from scratch.', correct: false, why: '`update` reads the stored heights of the children, so the order matters.' },
        { text: 'To keep the inorder sequence unchanged.', correct: false, why: 'The inorder depends only on the pointer changes, not on height fields.' },
      ] },
      { type: 'mcq', id: 'mcq-bf-zero', prompt: [{ t: 'p', text: 'During a **deletion**, node $z$ has $bf = +2$ and its left child $x$ has $bf = 0$. What is the correct fix?' }], options: [
        { text: 'A single right rotation at $z$.', correct: true, why: 'With $x$ balanced, the right rotation leaves $z$ with $bf = +1$ and $x$ with $bf = −1$, and the subtree keeps its height.' },
        { text: 'A left rotation at $x$, then a right rotation at $z$.', correct: false, why: 'The double rotation assumes $x$ leans right. With $bf(x) = 0$, it can leave $x$ with $|bf| = 2$.' },
        { text: 'No rotation: $x$ is balanced, so $z$ is fine.', correct: false, why: '$z$ itself has $|bf| = 2$ and must be fixed.' },
        { text: 'This situation cannot occur.', correct: false, why: 'It cannot occur during **insertion**, but it can after a deletion on the right side.' },
      ] },
      { type: 'mcq', id: 'mcq-avl-vs-rb', prompt: [{ t: 'p', text: 'Compared with a red-black tree on the same keys, an AVL tree typically…' }], options: [
        { text: 'is shorter, so searches are a little faster, but updates do more rebalancing work.', correct: true, why: 'Height $< 1.44 log₂ n$ versus $≤ 2 log₂ n$; AVL deletion can rotate on every level, red-black at most 3 times.' },
        { text: 'is taller, because its rule is weaker.', correct: false, why: 'The AVL rule is the stricter one.' },
        { text: 'has a better asymptotic search time.', correct: false, why: 'Both are $Θ(log n)$; only the constant differs.' },
        { text: 'needs no extra information per node.', correct: false, why: 'Each node stores its height (or a balance factor); red-black needs one colour bit.' },
      ] },
      { type: 'complexity', id: 'cx-sorted-build', prompt: [{ t: 'p', text: 'What is the total time to insert the keys $1, 2, …, n$ in increasing order into an initially empty AVL tree?' }], options: [
        { text: '$Θ(n log n)$', correct: true, why: 'Each insertion walks a path of length $Θ(log i)$ in a tree of $i$ keys; $Σ log i = Θ(n log n)$.' },
        { text: '$Θ(n²)$', correct: false, why: 'That is the plain BST, which becomes a chain. The AVL tree stays logarithmic.' },
        { text: '$Θ(n)$', correct: false, why: 'Each insertion must walk down the tree; only the middle-first build from a sorted list is linear.' },
        { text: '$Θ(log n)$', correct: false, why: 'That is the cost of one insertion, not $n$ of them.' },
      ] },
      { type: 'trace', id: 'trace-heights', prompt: [{ t: 'p', text: 'What does this print? (`insert` and `shape` are listing 2.)' }], code: `root = None
for k in [50, 40, 30, 20, 10]:
    root = insert(root, k)
print(shape(root), root.height)`, answer: '(40, (20, 10, 30), 50) 2',
        why: '30 causes an LL fix at 50 → 40(30, 50). 20 goes under 30. 10 makes 30 unbalanced (LL): rotate right at 30 → 20(10, 30). Final: 40(20(10, 30), 50), height 2.' },
      { type: 'mcq', id: 'mcq-bound', prompt: [{ t: 'p', text: 'The AVL height bound comes from the minimum node count $N(h) = N(h − 1) + N(h − 2) + 1$. What makes the height $O(log n)$?' }], options: [
        { text: '$N(h)$ grows exponentially (like $φʰ$), so $n ≥ N(h)$ forces $h = O(log n)$.', correct: true, why: 'Since $N(h) + 1 = F(h + 3) ≥ φʰ⁺¹$, we get $h ≤ log_φ(n + 1) − 1$.' },
        { text: '$N(h)$ grows linearly, so $h ≤ n$.', correct: false, why: '$N$ grows like the Fibonacci numbers, exponentially.' },
        { text: 'Every level of an AVL tree is full.', correct: false, why: 'Not true: only the height difference per node is limited.' },
        { text: 'Rotations halve the height each time.', correct: false, why: 'A rotation changes heights by at most one level; the bound is about the shapes the rule allows.' },
      ] },
    ],
    conceptual: [
      { id: 'con-bound', question: 'Prove that an AVL tree with $n$ nodes has height $O(log n)$. Set up the recurrence for the fewest nodes, relate it to Fibonacci numbers and finish with an explicit bound.',
        modelAnswer: [{ t: 'p', text: 'Let $N(h)$ be the fewest nodes in an AVL tree of height $h$ (edges): $N(−1) = 0$, $N(0) = 1$. A tree of height $h ≥ 1$ has one subtree of height $h − 1$; by the AVL rule the other has height $h − 1$ or $h − 2$; to minimise nodes, take $h − 2$ and the sparsest subtrees: $N(h) = N(h − 1) + N(h − 2) + 1$. Then $N(h) + 1$ satisfies the Fibonacci recurrence with initial values $1 = F(2)$ and $2 = F(3)$, so $N(h) = F(h + 3) − 1$. By induction $F(k) ≥ φᵏ⁻²$ (true for $k = 1, 2$; and $φᵏ⁻³ + φᵏ⁻⁴ = φᵏ⁻⁴(φ + 1) = φᵏ⁻²$ since $φ² = φ + 1$). So any AVL tree of height $h$ has $n ≥ φʰ⁺¹ − 1$ nodes, i.e. $h ≤ log_φ(n + 1) − 1 ≈ 1.44 log₂(n + 1) − 1 = O(log n)$.' }],
        rubric: ['Correct recurrence with justification (why $h − 1$ and $h − 2$).', 'Base cases stated.', 'Connects to Fibonacci and proves exponential growth.', 'Inverts to an explicit $O(log n)$ bound with the 1.44 constant.'] },
      { id: 'con-insert-vs-delete', question: 'Why does an AVL insertion need at most one (single or double) rotation, while a deletion may need one at every level? Use subtree heights in your answer.',
        modelAnswer: [{ t: 'p', text: 'After an insertion, let $z$ be the lowest unbalanced node, with the taller side having grown from $h + 1$ to $h + 2$, so $z$\'s subtree went from height $h + 2$ to $h + 3$. The case analysis (LL: a right rotation; LR: a double rotation) shows that the repaired subtree has height $h + 2$, exactly what it was before the insertion. Ancestors of $z$ therefore see the same child heights as before, when they were balanced, so nothing above needs fixing. After a deletion, the shorter side of some node $z$ lost a level. If the taller child $x$ leans the same way or the other way ($bf(x) = ±1$), the fix makes the subtree one level **shorter** than before the deletion, so $z$\'s parent may now be unbalanced, and the same can happen at each level up to the root ($Θ(log n)$ rotations, realised by Fibonacci trees). Only when $bf(x) = 0$ does the single rotation keep the height, and the cascade stops there.' }],
        rubric: ['Insertion: the fixed subtree regains its pre-insertion height.', 'Deletion: the fix can reduce the height, propagating upward.', 'Mentions the $bf(x) = 0$ case.', 'Gives the $Θ(log n)$ worst case for deletion.'] },
    ],
    codingExercises: [
      { id: 'ex-rotate-right',
        prompt: [{ t: 'p', text: 'Write `rotate_right(y)` for plain `TreeNode`s (no stored heights): lift `y.left` to the top and return it. Assume `y.left` exists.' }],
        starterCode: `${TREE}
def rotate_right(y):
    pass`,
        solution: `${TREE}
def rotate_right(y):
    x = y.left
    y.left = x.right
    x.right = y
    return x`,
        tests: [
          { input: 'to_list(rotate_right(build([6, 3, 8, 1, 4])))', expected: '[3, 1, 6, None, None, 4, 8]' },
          { input: 'to_list(rotate_right(build([2, 1])))', expected: '[1, None, 2]' },
          { input: 'keys_inorder(rotate_right(build([8, 4, 12, 2, 6, 10, 14])))', expected: '[2, 4, 6, 8, 10, 12, 14]' },
        ] },
      { id: 'ex-case',
        prompt: [
          { t: 'p', text: 'Write `imbalance_case(node)` for a plain `TreeNode`: return `"LL"`, `"LR"`, `"RR"` or `"RL"` if `node` has balance factor $±2$ (with the case decided by the taller child\'s balance factor, treating 0 like the straight case, as deletion requires), and `None` if $|bf(node)| ≤ 1$. You may use `tree_height`.' },
        ],
        starterCode: `${TREE}
def imbalance_case(node):
    pass`,
        solution: `${TREE}
def imbalance_case(node):
    def bf(n):
        return tree_height(n.left) - tree_height(n.right)
    b = bf(node)
    if b > 1:
        return "LR" if bf(node.left) < 0 else "LL"
    if b < -1:
        return "RL" if bf(node.right) > 0 else "RR"
    return None`,
        tests: [
          { input: 'imbalance_case(build([3, 2, None, 1]))', expected: "'LL'" },
          { input: 'imbalance_case(build([3, 1, None, None, 2]))', expected: "'LR'" },
          { input: 'imbalance_case(build([1, None, 2, None, 3]))', expected: "'RR'" },
          { input: 'imbalance_case(build([1, None, 3, 2]))', expected: "'RL'" },
          { input: 'imbalance_case(build([2, 1, 3]))', expected: 'None' },
          { input: 'imbalance_case(build([5, 3, None, 2, 4]))', expected: "'LL'" },
        ] },
      { id: 'ex-is-avl',
        prompt: [{ t: 'p', text: 'Write `is_avl(root)` for plain `TreeNode`s: `True` exactly when the tree is a BST (distinct keys) **and** height-balanced at every node. One pass, $O(n)$.' }],
        starterCode: `${TREE}
def is_avl(root):
    pass`,
        solution: `${TREE}
def is_avl(root):
    def go(node, lo, hi):                # height, or None if invalid
        if node is None:
            return -1
        if not (lo < node.val < hi):
            return None
        hl = go(node.left, lo, node.val)
        if hl is None:
            return None
        hr = go(node.right, node.val, hi)
        if hr is None or abs(hl - hr) > 1:
            return None
        return 1 + max(hl, hr)
    return go(root, float("-inf"), float("inf")) is not None`,
        tests: [
          { input: 'is_avl(build([4, 2, 6, 1, 3, 5, 7]))', expected: 'True' },
          { input: 'is_avl(build([1, None, 2, None, 3]))', expected: 'False' },
          { input: 'is_avl(build([5, 4, 6, None, None, 3, 7]))', expected: 'False' },
          { input: 'is_avl(build([]))', expected: 'True' },
          { input: 'is_avl(build([2, 1, 3, None, None, None, 4]))', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'avl-trees/avl-delete', title: 'Implement AVL deletion', level: 'interview', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'You are given a working AVL `insert` (with `update`, `balance`, `rotate_left`, `rotate_right` and `rebalance`). Write `delete(root, key)`: remove `key` if present and return the new root, keeping the tree an AVL tree with correct stored heights. Deleting a missing key leaves the tree unchanged.' },
        { t: 'p', text: 'The tests build trees with `avl_from(keys)`, delete keys in some order, and call `check_avl` (order, balance and stored heights) and `keys` after each run.' },
      ],
      examples: [
        { input: 'avl_from([8, 5, 11, 3, 7, 10, 12, 2, 4, 6, 9, 1]), delete 12', output: 'a valid AVL tree on 1 … 11 (the standard algorithm gives root 5, height 3, after two rotations)' },
        { input: 'avl_from([2, 1, 3]), delete 2', output: 'an AVL tree on 1, 3 (for example root 3 with left child 1)' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$O(log n)$ per deletion'],
      hints: [
        'Start from plain BST deletion: zero or one child, splice out; two children, copy in the successor and delete it from the right subtree.',
        'Every node on the path from the removed node back to the root may have changed height. What does the recursive structure give you for free on the way back?',
        'Return `rebalance(node)` at the end of each call. Check that `rebalance` treats a child with balance factor 0 as the single-rotation case.',
      ],
      bruteForce: {
        idea: 'Collect all keys except `key` and rebuild a minimum-height tree (which is AVL) from scratch.',
        code: `${AVL}
${AVL_INSERT}
def delete(root, key):
    ks = [k for k in keys(root) if k != key]

    def build_range(lo, hi):
        if lo > hi:
            return None
        mid = (lo + hi) // 2
        node = Node(ks[mid])
        node.left = build_range(lo, mid - 1)
        node.right = build_range(mid + 1, hi)
        update(node)
        return node

    return build_range(0, len(ks) - 1)`,
        time: '$Θ(n)$ per deletion', space: '$O(n)$',
      },
      optimized: {
        idea: 'Recursive BST deletion, returning `rebalance(node)` at every level so heights are refreshed and every unbalanced node on the path is fixed.',
        code: `${AVL}
${AVL_INSERT}
def delete(node, key):
    if node is None:
        return None
    if key < node.key:
        node.left = delete(node.left, key)
    elif key > node.key:
        node.right = delete(node.right, key)
    else:
        if node.left is None:
            return node.right
        if node.right is None:
            return node.left
        succ = node.right
        while succ.left is not None:
            succ = succ.left
        node.key = succ.key
        node.right = delete(node.right, succ.key)
    return rebalance(node)`,
        time: '$O(log n)$', space: '$O(log n)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**BST order.** The three deletion cases are the plain BST ones (proved in [Binary Search Trees](#binary-search-trees)), and rotations preserve inorder, so the result is a BST on the remaining keys.' },
        { t: 'p', text: '**Balance and heights**, by induction up the path. The subtree returned by a recursive call is a valid AVL tree whose height is the same as before or one less. At the current node the two subtree heights therefore differ by at most 2, which is exactly what `rebalance` handles: it recomputes the height and, if $|bf| = 2$, applies the single rotation when the taller child leans the same way or is balanced, and the double rotation when it leans the other way. Either way the result is a valid AVL subtree whose height is again the same or one less, so the induction continues to the root.' },
        { t: 'p', text: 'The spliced-out child in the zero/one-child case is an untouched AVL subtree. The path has length $O(log n)$ and each level does $O(1)$ work, so deletion is $O(log n)$ even though it may rotate at every level.' },
      ],
      tests: [
        { input: '(lambda r: (check_avl(r) <= 4, keys(r)))(delete(avl_from([8, 5, 11, 3, 7, 10, 12, 2, 4, 6, 9, 1]), 12))', expected: '(True, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])' },
        { input: '(lambda r: (check_avl(r), keys(r)))(delete(avl_from([2, 1, 3]), 2))', expected: '(1, [1, 3])' },
        { input: '(lambda r: (check_avl(r) <= 4, keys(r)))(delete(avl_from([7, 3, 8, 2, 4, 9, 1, 5]), 9))', expected: '(True, [1, 2, 3, 4, 5, 7, 8])' },
        { input: '(lambda r: (check_avl(r), keys(r)))(delete(avl_from([2, 1, 3]), 7))', expected: '(1, [1, 2, 3])' },
        { input: 'delete(avl_from([1]), 1) is None', expected: 'True' },
        { input: '(lambda r: (check_avl(r), keys(r)))(delete(delete(avl_from([5, 2, 8, 1, 4, 7, 9, 3, 6]), 1), 9))', expected: '(2, [2, 3, 4, 5, 6, 7, 8])' },
        { input: '(lambda r: [r := delete(r, k) for k in range(0, 500, 2)] and (check_avl(r) <= 9, keys(r) == list(range(1, 500, 2))))(avl_from(range(500)))', expected: '(True, True)' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Balanced** means height $O(log n)$ in the worst case. A plain BST cannot promise it; sorted input makes a chain.',
      '**Rotation:** three pointer changes that lift a child above its parent. It preserves inorder (so the BST invariant), changes only the two moved nodes\' heights, and costs $O(1)$. Update the lower node first.',
      '**AVL invariant:** at every node, $|height(left) − height(right)| ≤ 1$. Store the height in each node.',
      '**Height bound:** the sparsest AVL tree of height $h$ has $N(h) = F(h + 3) − 1$ nodes (Fibonacci trees), so $h < 1.441 log₂(n + 1)$.',
      '**Four cases** at the lowest unbalanced node: LL → right rotation; RR → left rotation; LR → left at the child, then right; RL → right at the child, then left. Straight line: one rotation; bend: two.',
      '**Insertion:** at most one fix, because it restores the subtree\'s pre-insertion height. **Deletion:** a fix can shorten the subtree, so rebalancing may continue to the root ($Θ(log n)$ rotations worst case); a balanced taller child gets the single rotation.',
      'Recursive insert and delete simply call `rebalance` on every node on the way up: heights stay correct and the cases take care of themselves.',
      '**Compared:** AVL is shorter than red-black (faster search), red-black does fewer rotations per update. In Python, `bisect` or `SortedList` usually beat a hand-written tree; in interviews, name the balanced tree rather than writing it.',
      'Augment nodes with sizes (updated in rotations too) for rank and select in $O(log n)$ worst case. [Advanced]',
    ],
    complexity: [
      { operation: 'search / floor / successor', worst: '$O(log n)$', why: 'BST walk on a tree of height $< 1.441 log₂(n + 1)$.' },
      { operation: 'insert', worst: '$O(log n)$, ≤ 2 rotations', why: 'One fix restores the old height.' },
      { operation: 'delete', worst: '$O(log n)$, up to $Θ(log n)$ rotations', why: 'Fixes can cascade up the path.' },
      { operation: 'rotation', worst: '$O(1)$', why: 'Three pointers, two heights.' },
    ],
    templates: [
      { id: 'tpl-rotate', title: 'Rotate right (left is the mirror)', code: `def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)                 # child first
    update(x)
    return x` },
      { id: 'tpl-rebalance', title: 'Rebalance: all four cases', code: `def rebalance(node):
    update(node)
    b = balance(node)
    if b > 1:
        if balance(node.left) < 0:            # LR
            node.left = rotate_left(node.left)
        return rotate_right(node)             # LL
    if b < -1:
        if balance(node.right) > 0:           # RL
            node.right = rotate_right(node.right)
        return rotate_left(node)              # RR
    return node` },
      { id: 'tpl-insert', title: 'Insert = BST insert + rebalance on the way up', code: `def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    else:
        return node
    return rebalance(node)` },
    ],
  },

  flashcards: [
    { id: 'fc-balanced', front: 'What does "balanced" mean for a family of BSTs?', back: 'Height $O(log n)$ in the worst case for every tree with $n$ nodes.' },
    { id: 'fc-avl', front: 'The AVL invariant?', back: 'At every node, the left and right subtree heights differ by at most 1.' },
    { id: 'fc-bf', front: 'Balance factor?', back: '$height(left) − height(right)$; AVL allows $−1, 0, +1$.' },
    { id: 'fc-rotation', front: 'What does a right rotation at y do?', back: 'Lifts the left child x; y becomes x\'s right child; x\'s old right subtree becomes y\'s left. Inorder unchanged, $O(1)$.' },
    { id: 'fc-order', front: 'Height update order in a rotation?', back: 'The node that ends up lower (the old parent) first, then the new subtree root.' },
    { id: 'fc-nh', front: 'Fewest nodes in an AVL tree of height h?', back: '$N(h) = N(h − 1) + N(h − 2) + 1 = F(h + 3) − 1$: 1, 2, 4, 7, 12, 20, …' },
    { id: 'fc-bound', front: 'AVL height bound?', back: '$h < 1.441 log₂(n + 1)$: at most about 44% above the minimum.' },
    { id: 'fc-cases', front: 'The four imbalance cases and fixes?', back: 'LL: rotate right. RR: rotate left. LR: left at child, then right. RL: right at child, then left.' },
    { id: 'fc-insert-fix', front: 'Rotations per AVL insertion?', back: 'At most one fix (≤ 2 rotations): it restores the subtree\'s old height.' },
    { id: 'fc-delete-fix', front: 'Rotations per AVL deletion?', back: 'Up to $Θ(log n)$: a fix can shorten the subtree and unbalance the parent.' },
    { id: 'fc-bf0', front: 'Taller child has bf 0 (only after deletion)?', back: 'Single rotation; the subtree keeps its height.' },
    { id: 'fc-vs-rb', front: 'AVL versus red-black?', back: 'AVL: shorter ($1.44 log n$), faster search, more rotations. Red-black: $2 log n$, ≤ 3 rotations per update; used by most libraries.' },
    { id: 'fc-python', front: 'Ordered set in Python?', back: '`bisect` on a list (fast search, $O(n)$ insert) or `sortedcontainers.SortedList`; no built-in tree map.' },
  ],
};
