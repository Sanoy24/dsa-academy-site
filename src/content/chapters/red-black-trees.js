// Chapter 25 · Red-Black Trees. Data only (schema v1): no functions, no markup.
import { LLRB, RB, RB_INSERT } from '../snippets.js';

// Tree specs from a compact notation: '4B(2R(1B, 3B), 6R(5B, ·))' — key, colour (R/B),
// then optional (left, right) with · for an empty child. Node ids are 'k' + key.
const rb = (src, highlight = []) => {
  const nodes = [], red = [];
  let i = 0;
  const ws = () => { while (src[i] === ' ' || src[i] === ',') i++; };
  const parse = () => {
    ws();
    if (src[i] === '·') { i++; return null; }
    let tok = '';
    while (/[A-Za-z0-9]/.test(src[i] ?? '')) tok += src[i++];
    const key = tok.slice(0, -1), id = 'k' + key;
    if (tok.endsWith('R')) red.push(id);
    const node = { id, label: key };
    nodes.push(node);
    if (src[i] === '(') {
      i++;
      const l = parse(); ws(); const r = parse(); ws(); i++;
      node.children = [l, r];
    }
    return id;
  };
  const root = parse();
  return { kind: 'tree', root, nodes, red, highlight: highlight.map((k) => 'k' + k) };
};

const TUPLE_GOOD = `(4, "B", (2, "R", (1, "B", None, None), (3, "B", None, None)),
        (6, "R", (5, "B", None, None), (7, "B", None, (8, "R", None, None))))`;

// The insertion core shared by listings 2 and 3.
const INSERT_CORE = `RED, BLACK = "R", "B"

class RBNode:
    def __init__(self, key, color, nil):
        self.key, self.color = key, color
        self.left = self.right = self.parent = nil

class RBTree:
    def __init__(self):
        self.nil = RBNode(None, BLACK, None)     # one shared black leaf
        self.nil.left = self.nil.right = self.nil.parent = self.nil
        self.root = self.nil

def rotate_left(T, x):
    y = x.right
    x.right = y.left                             # y's left subtree moves to x
    if y.left is not T.nil:
        y.left.parent = x
    y.parent = x.parent                          # y takes x's place
    if x.parent is T.nil:
        T.root = y
    elif x is x.parent.left:
        x.parent.left = y
    else:
        x.parent.right = y
    y.left = x
    x.parent = y

def rotate_right(T, y):                          # the mirror image
    x = y.left
    y.left = x.right
    if x.right is not T.nil:
        x.right.parent = y
    x.parent = y.parent
    if y.parent is T.nil:
        T.root = x
    elif y is y.parent.right:
        y.parent.right = x
    else:
        y.parent.left = x
    x.right = y
    y.parent = x

def insert(T, key):
    parent, node = T.nil, T.root
    while node is not T.nil:                     # ordinary BST descent
        if key == node.key:
            return                               # already present
        parent = node
        node = node.left if key < node.key else node.right
    z = RBNode(key, RED, T.nil)                  # new nodes are red
    z.parent = parent
    if parent is T.nil:
        T.root = z
    elif key < parent.key:
        parent.left = z
    else:
        parent.right = z
    insert_fixup(T, z)

def insert_fixup(T, z):
    while z.parent.color == RED:                 # the only possible violation
        g = z.parent.parent                      # exists: a red parent is not the root
        if z.parent is g.left:
            uncle = g.right
            if uncle.color == RED:               # case 1: recolour, move up
                z.parent.color = BLACK
                uncle.color = BLACK
                g.color = RED
                z = g
            else:
                if z is z.parent.right:          # case 2: inner grandchild
                    z = z.parent
                    rotate_left(T, z)
                z.parent.color = BLACK           # case 3: outer grandchild
                g.color = RED
                rotate_right(T, g)
        else:                                    # mirror image: parent is g.right
            uncle = g.left
            if uncle.color == RED:
                z.parent.color = BLACK
                uncle.color = BLACK
                g.color = RED
                z = g
            else:
                if z is z.parent.left:
                    z = z.parent
                    rotate_right(T, z)
                z.parent.color = BLACK
                g.color = RED
                rotate_left(T, g)
    T.root.color = BLACK`;

const SHOW = `def show(T):
    """Compact picture: key + colour, children in parentheses, · for NIL."""
    def go(n):
        if n is T.nil:
            return "·"
        s = f"{n.key}{n.color}"
        if n.left is T.nil and n.right is T.nil:
            return s
        return f"{s}({go(n.left)}, {go(n.right)})"
    return go(T.root)`;

export default {
  schemaVersion: 1,
  id: 'red-black-trees',

  // A — objectives
  objectives: [
    'State the red-black rules precisely (colours, black root and NIL leaves, no red node with a red child, equal black height on every path) and check them on a tree.',
    'Prove that a red-black tree with $n$ keys has height at most $2 log₂(n + 1) − 1$, through the black-height lemma.',
    'Read a red-black tree as a 2-3-4 tree (a black node plus its red children is one multi-key node), and use that view to explain why the rules are what they are.',
    'Insert into a red-black tree: add a red leaf and repair a red-red violation with the three fixup cases (recolour, or one or two rotations), proving that the rules hold afterwards and that at most two rotations happen.',
    'Implement the left-leaning variant (LLRB) in a dozen lines, and follow the four deletion cases of the classic tree.',
    'Compare red-black and AVL trees in theory and by measurement, and name where red-black trees are used in practice.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'avl-trees': 'You need rotations (left and right, why they preserve inorder, which heights they change), the idea of repairing a local invariant on the way up after an insertion or deletion, and the notion of a balanced family of trees. The BST deletion cases (with the inorder successor) come from [Binary Search Trees](#binary-search-trees).',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'When you write `TreeMap` in Java, `std::map` in C++ or use the Linux kernel\'s process scheduler and timers, the ordered structure underneath is a **red-black tree**. It is the most widely deployed balanced search tree, and it got there not by being the shortest (AVL trees are shorter) but by doing very little work per update: an insertion needs at most two rotations and a deletion at most three, plus some recolouring.' },
    { t: 'p', text: 'The idea is easiest to see in a different kind of tree. Imagine a search tree in which a node may hold one, two or three keys, and **all leaves are at exactly the same depth**. Such a tree is perfectly balanced by construction. A red-black tree is that tree written with binary nodes: a node holding several keys is drawn as a black node with one or two **red** children glued to it. The red-black rules are simply the conditions that make this translation work.' },
    { t: 'p', text: 'This chapter states the rules, proves the height bound they give, implements insertion (and the simpler left-leaning variant), walks through deletion, and measures how red-black trees compare with AVL trees.' },
    { t: 'predict', prompt: 'A red-black tree allows one path from the root to be up to twice as long as another. For $10⁶$ keys inserted in sorted order, the minimum possible height is 19. Guess the height of the classic red-black tree that results (in edges).', accept: ['36'], numeric: true, placeholder: 'a number', explain: '**36** (measured with listing 2). The bound is $2 log₂(n + 1) − 1 ≈ 38.9$. Sorted insertion pushes a red-black tree close to its worst case, while an AVL tree on the same input reaches the minimum, 19. On random input the two are close (24 against 23). Both are $O(log n)$; red-black trades some height for cheaper updates.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'What a red-black tree is, and what to remember', label: 'essential',
      blocks: [
        { t: 'p', text: 'A red-black tree is a BST in which every node carries one extra bit, its **colour** (red or black), and the colours obey a few rules that keep the tree balanced. Search, minimum, floor, successor and range queries are the plain BST algorithms and ignore colours. Insert and delete do the BST operation and then repair the colours with recolourings and rotations.' },
        { t: 'list', items: [
          '**Guarantee:** height at most $2 log₂(n + 1)$, so every operation is $O(log n)$ in the worst case.',
          '**Cheap updates:** at most 2 rotations per insertion and 3 per deletion (recolourings can go further up, but cost $O(1)$ each).',
          '**Where:** Java `TreeMap`/`TreeSet`, C++ `std::map`/`std::set` (libstdc++ and libc++), the Linux kernel\'s `rbtree` (timers, `epoll`, the CFS and EEVDF schedulers), and Java 8+ `HashMap` buckets that grow past 8 entries.',
          '**Python:** no red-black tree in the standard library; `sortedcontainers.SortedList` is the usual ordered container.',
        ] },
        { t: 'callout', tone: 'interview', title: 'What interviewers expect', blocks: [
          { t: 'p', text: '**Essential:** knowing that red-black trees are balanced BSTs with $O(log n)$ worst-case operations and that language libraries use them, so "use a `TreeMap`" is a legitimate $O(log n)$ answer. **Rare:** writing red-black insertion from memory. Being able to state the rules and explain why they bound the height is a strong senior-level answer.' },
        ] },
      ],
    },
    {
      id: 'rules', title: 'The five rules and black height', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Treat every missing child as a special **NIL leaf** (in code, one shared sentinel node). A **red-black tree** is a BST whose nodes are coloured so that:' },
        { t: 'list', ordered: true, items: [
          'every node is red or black;',
          'the root is black;',
          'every NIL leaf is black;',
          'a red node has **two black children** (no red node has a red child: "no red-red");',
          'for every node $x$, all paths from $x$ down to a NIL leaf contain the **same number of black nodes**.',
        ] },
        { t: 'p', text: 'The common number in rule 5 is the **black height** $bh(x)$. In this chapter it counts the black nodes on a path from $x$ down to a NIL, including $x$ if it is black and **not** counting the NIL. So $bh(NIL) = 0$, and a black leaf has $bh = 1$. (Some books also count the NIL; every proof shifts by one.)' },
        { t: 'figure', diagram: rb('4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))'), caption: 'A red-black tree (red nodes and the links into them drawn in red). Every path from the root to a NIL meets exactly 2 black nodes: for example 4 → 2 → 1 → NIL (4, 1) and 4 → 6 → 7 → 8 → NIL (4, 7). Its black height is 2.' },
        { t: 'callout', tone: 'counterexample', title: 'Two trees that break the rules', blocks: [
          { t: 'p', text: '**2B(1B, ·)**: the path 2 → 1 → NIL meets two black nodes, the path 2 → NIL (right) only one. Rule 5 fails. In fact no colouring of this shape works except making 1 red.' },
          { t: 'p', text: '**3B(2R(1R, ·), ·)**: 2 is red with a red child. Rule 4 fails. A chain of three nodes cannot be a red-black tree under any colouring: rule 5 at the root forces equal black counts on the 0-node and 2-node sides.' },
        ] },
        { t: 'p', text: '**Consequence for path lengths.** On any path from the root to a NIL, red nodes cannot be adjacent (rule 4) and the root is black, so there are at most as many red nodes as black ones. Every path has exactly $bh(root)$ black nodes, so every path has between $bh$ and $2 · bh$ nodes: **no path is more than twice as long as any other**. That is the sense in which a red-black tree is balanced.' },
      ],
    },
    {
      id: 'height', title: 'The height bound', label: 'advanced',
      blocks: [
        { t: 'callout', tone: 'proof', title: 'Lemma: the subtree rooted at x has at least 2^bh(x) − 1 keys', blocks: [
          { t: 'p', text: 'By induction on the height of $x$. If $x$ is a NIL, $bh(x) = 0$ and the subtree has $0 = 2⁰ − 1$ keys. Otherwise, a path from $x$ down through a child $c$ meets $bh(c)$ black nodes from $c$ downward, plus one more if $x$ itself is black. So $bh(x) = bh(c) + 1$ when $x$ is black and $bh(x) = bh(c)$ when $x$ is red; either way $bh(c) ≥ bh(x) − 1$. By the induction hypothesis each child\'s subtree has at least $2^(bh(x) − 1) − 1$ keys, so $x$\'s subtree has at least $1 + 2 · (2^(bh(x) − 1) − 1) = 2^bh(x) − 1$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Theorem: a red-black tree with n keys has height h ≤ 2 log₂(n + 1) − 1', blocks: [
          { t: 'p', text: 'Take a longest path from the root down to a NIL. It has $h + 1$ real nodes ($h$ is the height in edges). The root is black and no two reds are adjacent, so at least $⌈(h + 1)/2⌉$ of them are black: $bh(root) ≥ (h + 1)/2$. By the lemma,' },
          { t: 'formula', text: 'n ≥ 2^bh(root) − 1 ≥ 2^((h + 1)/2) − 1,   so   h + 1 ≤ 2 log₂(n + 1)' },
          { t: 'p', text: 'Hence $h ≤ 2 log₂(n + 1) − 1 = O(log n)$. ∎ Compare AVL: $h < 1.441 log₂(n + 1)$. The red-black bound is looser by a constant factor, which is the price of its cheaper updates.' },
        ] },
        { t: 'p', text: '**Measured** with listing 2 (CPython 3.13): inserting $10³, 10⁴, 10⁵, 10⁶$ keys in **sorted** order gave heights 16, 23, 30, 36 (bound 18.9, 25.6, 32.2, 38.9; AVL gets 9, 13, 16, 19). In **random** order: 12, 15, 19, 24 (AVL: 11, 15, 19, 23). Sorted input is close to the red-black worst case; random input makes the two trees almost equally tall.' },
      ],
    },
    {
      id: 'two-three-four', title: 'Why these rules: red-black trees are 2-3-4 trees', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A **2-3-4 tree** is a search tree whose nodes hold 1, 2 or 3 keys (and then have 2, 3 or 4 children), with **all leaves at the same depth**. A node with keys $a < b$ has three children: keys below $a$, keys between $a$ and $b$, and keys above $b$. Because every leaf is at the same depth $d$ and every node has at least 2 children, the tree has at least $2^(d+1) − 1$ keys, so $d ≤ log₂(n + 1) − 1$: perfectly balanced.' },
        { t: 'p', text: '**Translation.** Write each 2-3-4 node as a small binary tree: its middle key (or one of its two keys) as a **black** node, and the other keys as **red** children of it. A 1-key node is a lone black node; a 2-key node is a black node with one red child; a 3-key node is a black node with two red children. The red links are "glue" inside one 2-3-4 node; black links connect different 2-3-4 nodes.' },
        { t: 'figure', diagram: rb('4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))'), caption: 'The tree from the rules section read as a 2-3-4 tree: the root is the 3-key node [2 4 6], with children [1], [3], [5] and the 2-key node [7 8]. All four 2-3-4 leaves are at the same depth, which is exactly rule 5.' },
        { t: 'list', items: [
          '**Rule 4 (no red-red)** says glue never chains: a 2-3-4 node has at most 3 keys.',
          '**Rule 5 (equal black height)** says every 2-3-4 leaf is at the same depth: black nodes are exactly the 2-3-4 nodes on a path.',
          '**Height:** the red-black height is at most twice the 2-3-4 height (each 2-3-4 level contributes one black node and at most one red), the factor 2 in the bound.',
        ] },
        { t: 'p', text: 'The insertion cases have 2-3-4 meanings too. Adding a red node is adding a key to an existing 2-3-4 node. If that node already had 3 keys (a black node with two red children), it overflows and must be **split**: the middle key moves up into the parent. In red-black terms, that split is the recolouring of case 1. A rotation (cases 2 and 3) just rearranges which key of a 2-3-4 node is drawn as the black one.' },
      ],
    },
    {
      id: 'insert', title: 'Insertion: a red leaf and three fixup cases', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Insert the key as in a plain BST and colour the new node $z$ **red**. Why red? A red leaf adds no black node to any path, so rule 5 still holds. The only rules that can now fail are rule 2 (if $z$ is the root) and rule 4 (if $z$\'s parent is red). The fixup removes that one red-red violation, moving it up the tree when necessary.' },
        { t: 'p', text: 'While $z$\'s parent $p$ is red: $p$ is not the root (the root is black), so the grandparent $g$ exists, and $g$ is black (rule 4 held before). Let the **uncle** $u$ be $g$\'s other child. Suppose $p$ is $g$\'s left child (the other side is the mirror image):' },
        { t: 'table', head: ['Case', 'Situation', 'Action', 'Then'], rows: [
          ['**1**', 'uncle $u$ is **red**', 'colour $p$ and $u$ black, $g$ red', 'set $z = g$ and repeat: $g$\'s parent may be red'],
          ['**2**', '$u$ is black and $z$ is an **inner** grandchild ($z$ is $p$\'s right child)', 'rotate left at $p$ and set $z$ to the old $p$', 'now $z$ is an outer grandchild: case 3'],
          ['**3**', '$u$ is black and $z$ is an **outer** grandchild ($z$ is $p$\'s left child)', 'colour $p$ black, $g$ red, rotate right at $g$', 'done: $p$ is the black top of the subtree'],
        ], caption: 'After the loop, colour the root black (this fixes rule 2 if case 1 pushed red all the way up).' },
        { t: 'figure', diagram: rb('20B(10R(5B(1R, ·), 15B), 28B(25R, 30R))', [28]), caption: 'The result of inserting 28 into 20B(10R(5B(1R, ·), 15B), 30B(25R, ·)). 28 first went right of 25, its parent 25 is red and the uncle (30\'s right NIL) is black, and 28 is an inner grandchild. Case 2 rotates left at 25, case 3 recolours and rotates right at 30. Worked example 3 traces it.' },
        { t: 'callout', tone: 'proof', title: 'Why the fixup is correct', blocks: [
          { t: 'p', text: '**Loop invariant:** at the start of each iteration, $z$ is red, the tree satisfies rules 1, 3 and 5, and the only possible violations are rule 2 ($z$ is the red root) or rule 4 between $z$ and its parent. It holds initially, as argued above.' },
          { t: 'p', text: '**Case 1.** $g$ was black with two red children $p$ and $u$. Making $p$ and $u$ black and $g$ red keeps the number of black nodes on every path through $g$: each such path loses $g$\'s black and gains $p$\'s or $u$\'s. So rule 5 holds. $z$ and $p$ are no longer both red, and the only possible new violation is between $g$ (now red) and its parent: the invariant holds with $z = g$, two levels higher.' },
          { t: 'p', text: '**Case 2** is a rotation between two red nodes ($z$ and $p$). Rotations do not change colours, and both nodes are red, so the black counts on all paths are unchanged: rule 5 holds, and the red-red pair is now in the outer position.' },
          { t: 'p', text: '**Case 3.** Before: $g$ black, $p$ red, $z$ red (outer), $u$ black. After recolouring $p$ black and $g$ red and rotating right at $g$: $p$ is the black subtree root with red children $z$ and $g$. Every path into the subtree still passes exactly one of $g$, $p$ as a black node at this level, and the subtrees below ($z$\'s children, $p$\'s old right subtree, $u$) are all black-rooted or NIL, so rule 5 holds and no red node has a red child. The subtree root is black, so there is no violation with the node above: the loop ends.' },
          { t: 'p', text: '**Termination and cost.** Case 1 moves $z$ up two levels; cases 2 and 3 end the loop. So there are $O(log n)$ iterations, and **at most two rotations** in total (case 2 then case 3, once). Finally the root is coloured black, which cannot break rule 5 (it adds one black to every path) and fixes rule 2. ∎' },
        ] },
        { t: 'p', text: '**Measured:** classic red-black insertion did 0.58 rotations per insertion on random keys and 1.00 on sorted keys (AVL: about 0.70 rotation steps per random insertion). Recolouring chains in case 1 are $O(log n)$ in the worst case but $O(1)$ amortized over a sequence of operations (a known result about red-black trees; not proved here).' },
      ],
    },
    {
      id: 'llrb', title: 'Left-leaning red-black trees: the short version', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Sedgewick\'s **left-leaning red-black tree** (LLRB, 2008) adds one restriction: **red links lean left** (a red node is always a left child). Then a black node has at most one red child, so the tree corresponds to a **2-3 tree** (nodes with 1 or 2 keys) instead of a 2-3-4 tree, one-to-one. Insertion becomes a recursive BST insert followed by three local rules applied on the way back up:' },
        { t: 'list', ordered: true, items: [
          'right child red and left child black: **rotate left** (make the red link lean left);',
          'left child red and its left child red: **rotate right** (two reds in a row become a node with two red children);',
          'both children red: **flip colours** (children black, node red: splitting a temporary 3-key node and passing the middle key up).',
        ] },
        { t: 'p', text: 'Each LLRB rotation also transfers the colour: the node that rises takes the old top\'s colour, and the old top becomes red. Listing 4 is the whole insertion in about a dozen lines. The price is a few more rotations than the classic algorithm (LLRB insertion can rotate $O(log n)$ times) and a deletion that is notoriously fiddly, which is why libraries keep the classic version. The bounds are the same: $O(log n)$ height and time.' },
        { t: 'figure', diagram: rb('MB(EB(CB(AR, ·), LB(HR, ·)), RB(PB, XB(SR, ·)))'), caption: 'LLRB built from the keys S E A R C H X M P L. Every red link leans left. As a 2-3 tree: root [M]; below it [E] and [R]; leaves [A C], [H L], [P], [S X], all at the same depth.' },
        { t: 'p', text: '**Sorted input.** Inserting 1, 2, …, n into an LLRB gives heights 9, 13, 16 for $n = 10³, 10⁴, 10⁵$: the minimum, like AVL, and much better than the classic algorithm\'s 16, 23, 30 on the same input. Random input gives 13, 17, 22.' },
      ],
    },
    {
      id: 'delete', title: 'Deletion: the double-black fix', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Classic deletion first does BST deletion, with one change: instead of copying keys, it **moves nodes** (the `transplant` helper replaces one subtree by another). Let $y$ be the node that is physically removed from its position: $z$ itself if it has at most one child, otherwise $z$\'s successor, which moves into $z$\'s place and takes $z$\'s colour. Let $x$ be the node that moves into $y$\'s old position (possibly the NIL sentinel).' },
        { t: 'list', items: [
          'If $y$ was **red**, nothing breaks: removing a red node changes no black count, cannot create a red-red pair, and $y$ was not the root.',
          'If $y$ was **black**, every path that went through $y$ now has one black node too few. Think of $x$ as carrying an **extra black** ("double black" if $x$ is black, "red-and-black" if $x$ is red). If $x$ is red, colour it black: done. Otherwise run the fixup.',
        ] },
        { t: 'p', text: 'The fixup moves the extra black up, or gets rid of it by rotating. Let $x$ be a left child (mirror otherwise) and $w$ its **sibling**. Because $x$ carries an extra black, $w$\'s subtree has black height at least 1, so $w$ is a real node.' },
        { t: 'table', head: ['Case', 'Situation', 'Action'], rows: [
          ['**1**', '$w$ is red', 'colour $w$ black and the parent red, rotate left at the parent. The new sibling is black: go to case 2, 3 or 4.'],
          ['**2**', '$w$ black, both of $w$\'s children black', 'colour $w$ red (removing one black from $w$\'s side as well) and move the extra black up: $x$ = parent. If the parent is red, the loop ends and it is coloured black.'],
          ['**3**', '$w$ black, $w$\'s near (left) child red, far (right) child black', 'colour the near child black and $w$ red, rotate right at $w$. Now the far child of the new sibling is red: case 4.'],
          ['**4**', '$w$ black, $w$\'s far (right) child red', '$w$ takes the parent\'s colour, the parent and the far child become black, rotate left at the parent. The extra black is absorbed: done.'],
        ] },
        { t: 'p', text: 'Case 2 is the only one that repeats, moving up one level without rotating. Cases 1, 3 and 4 rotate, and after case 4 the loop ends; case 1 leads to 2 (which then ends because the parent is red), 3 or 4. So a deletion performs **at most three rotations** ($1 → 3 → 4$). In 2-3-4 terms, case 2 is a **merge** of two nodes (pulling a key down from the parent) and cases 3–4 are **borrowing** a key from a sibling. Listing 3 implements it; worked example 5 traces a case 1 followed by case 2.' },
        { t: 'p', text: '**Measured:** deleting all keys of a random $10⁵$-key tree in random order did 0.38 rotations per deletion (AVL: also about 0.38).' },
      ],
    },
    {
      id: 'compare', title: 'Red-black or AVL?', label: 'advanced',
      blocks: [
        { t: 'table', head: ['', 'AVL', 'Red-black (classic)', 'LLRB'], rows: [
          ['worst-case height', '$< 1.441 log₂(n + 1)$', '$≤ 2 log₂(n + 1) − 1$', '$≤ 2 log₂(n + 1) − 1$'],
          ['height, $10⁶$ sorted / random keys', '19 / 23', '36 / 24', 'minimum on sorted input'],
          ['rotations per insert', '≤ 2', '≤ 2', '$O(log n)$'],
          ['rotations per delete', '$O(log n)$', '≤ 3', '$O(log n)$'],
          ['extra data per node', 'height (or 2 bits)', '1 bit', '1 bit'],
          ['code size', 'medium', 'large (many cases, parent pointers)', 'small for insert, fiddly delete'],
        ] },
        { t: 'p', text: 'Both families are $O(log n)$ for everything. AVL\'s stricter shape helps lookup-heavy workloads; red-black\'s bounded rotations help update-heavy workloads and make it easy to keep extra per-node data up to date (every rotation must refresh such data, and red-black does few). In practice the differences are small constant factors, and memory layout and cache behaviour matter as much. For data on disk, **B-trees** win by far: one node holds hundreds of keys, so a lookup touches $log_b n$ disk pages instead of $log₂ n$.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: rb('4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))'), caption: 'A red-black tree of black height 2 (red nodes and links in red, black nodes solid). As a 2-3-4 tree: [2 4 6] above [1], [3], [5], [7 8]. The interactive BST visualizer arrives with the other visualizers; these figures are static.' },
    { diagram: rb('2B(1B, 4B(3R, 5R))'), caption: 'After inserting 1 … 5 with the classic algorithm. The 2-3-4 node [3 4 5] is "full": inserting 6 below it triggers case 1 (a split), recolouring 4 red.' },
    { diagram: rb('4B(2B(1B, 3B), 8B(6R(5B, 7B), 10B(9R, ·)))'), caption: 'LLRB after inserting 1 … 10 in order. The 2-3 tree it encodes: [4] over [2] and [6 8], with leaves [1], [3], [5], [7], [9 10], all at depth 2.' },
  ],

  // F — code
  code: [
    {
      id: 'check', title: 'Checking the rules',
      code: `RED, BLACK = "R", "B"

def check(t, lo=float("-inf"), hi=float("inf")):
    """Black height of the subtree t, given as nested tuples
    (key, color, left, right) with None for a NIL leaf.
    Raises ValueError if the order or rule 4 or 5 is broken."""
    if t is None:
        return 0                                  # NIL: black, not counted
    key, color, left, right = t
    if not lo < key < hi:
        raise ValueError(f"order broken at {key}")
    if color == RED:
        for child in (left, right):
            if child is not None and child[1] == RED:
                raise ValueError(f"red {key} has a red child")
    bl = check(left, lo, key)
    br = check(right, key, hi)
    if bl != br:
        raise ValueError(f"black heights differ at {key}")
    return bl + (1 if color == BLACK else 0)

def is_red_black(t):
    if t is not None and t[1] == RED:
        return False                              # rule 2: black root
    try:
        check(t)
        return True
    except ValueError:
        return False

good = ${TUPLE_GOOD}
print(check(good), is_red_black(good))            # 2 True
bad = (2, "B", (1, "B", None, None), None)        # 2 blacks on the left, 1 on the right
print(is_red_black(bad))                          # False`,
      walkthrough: [
        { lines: [1, 1], text: 'Colours as one-letter strings. A tree is a nested tuple `(key, color, left, right)`; `None` is a NIL leaf, which is black by rule 3.' },
        { lines: [3, 8], text: 'The function returns the **black height** of the subtree, counting the subtree\'s root if it is black but not the NIL, so a NIL returns 0.' },
        { lines: [9, 11], text: 'BST order, with bounds passed down from the ancestors exactly as in the BST validator.' },
        { lines: [12, 15], text: '**Rule 4:** a red node may not have a red child. NIL children are black, so only real children need checking.' },
        { lines: [16, 20], text: '**Rule 5**, bottom-up: the black counts of the two sides must agree; then this node adds 1 if it is black. If both sides agree at every node, every path from every node has the same count, by induction.' },
        { lines: [22, 29], text: 'Rule 2 (black root) is checked once at the top; rules 4 and 5 by `check`. Rules 1 and 3 hold by construction. $O(n)$ time, $O(h)$ stack.' },
        { lines: [31, 35], text: 'The tree from the rules section has black height 2. The second tree has two black nodes on its left path and one on its right path.' },
      ],
      tests: [
        { input: 'check(good)', expected: '2' },
        { input: 'is_red_black(bad)', expected: 'False' },
        { input: 'is_red_black(None)', expected: 'True' },
        { input: 'is_red_black((1, "R", None, None))', expected: 'False' },
        { input: 'is_red_black((2, "B", (1, "R", None, None), None))', expected: 'True' },
        { input: 'is_red_black((3, "B", (2, "R", (1, "R", None, None), None), None))', expected: 'False' },
      ],
    },
    {
      id: 'insert', title: 'Classic red-black insertion',
      code: `${INSERT_CORE}

${SHOW}

T = RBTree()
for k in range(1, 9):
    insert(T, k)
print(show(T))   # 4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))`,
      walkthrough: [
        { lines: [1, 6], text: 'A node stores key, colour and three links. Every missing child (and the root\'s parent) is the shared sentinel `T.nil`, so code can read `node.left.color` without checking for `None`: the sentinel is black, as rule 3 requires.' },
        { lines: [8, 12], text: 'The tree owns its sentinel and its root. An empty tree has `root = nil`.' },
        { lines: [14, 27], text: '**Left rotation with parent pointers.** The same three-pointer change as in the AVL chapter, plus fixing three parent links: $y$\'s old left subtree now hangs from $x$; $y$ takes $x$\'s place under $x$\'s old parent (or becomes the root); $x$ hangs from $y$. Colours are not touched.' },
        { lines: [29, 42], text: 'The right rotation is the mirror image (swap `left` and `right`).' },
        { lines: [44, 59], text: '**Insert:** an ordinary BST descent remembering the parent, then a new **red** node attached there. Red adds no black node to any path, so only "red root" or "red parent" can be wrong.' },
        { lines: [61, 63], text: 'The fixup loop runs while the parent is red. The grandparent `g` exists because a red parent is never the root.' },
        { lines: [64, 70], text: '**Case 1** (red uncle): recolour the parent and uncle black and the grandparent red. Black counts are unchanged; the red-red problem may have moved up to `g`, so continue from there.' },
        { lines: [71, 74], text: '**Case 2** (black uncle, inner grandchild): rotate at the parent so that the red pair forms a straight line. Both rotated nodes are red, so no black count changes.' },
        { lines: [75, 77], text: '**Case 3** (black uncle, outer grandchild): the parent becomes the black top of the subtree, the grandparent a red child. One rotation, and the loop ends because the new subtree root is black.' },
        { lines: [78, 91], text: 'The mirror image for a parent that is a right child.' },
        { lines: [92, 92], text: 'Case 1 may colour the root red; making it black adds one black to every path, keeping rule 5.' },
        { lines: [94, 108], text: 'A printing helper. Keys 1 … 8 in sorted order give the tree drawn in the rules section.' },
      ],
      tests: [
        { input: 'show(T)', expected: "'4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))'" },
        { input: '(lambda t: (insert(t, 3), insert(t, 1), insert(t, 2), show(t))[-1])(RBTree())', expected: "'2B(1R, 3R)'" },
        { input: '(lambda t: [insert(t, k) for k in [10, 20, 30, 15, 25, 5, 1, 28]] and show(t))(RBTree())', expected: "'20B(10R(5B(1R, ·), 15B), 28B(25R, 30R))'" },
        { input: '(lambda t: (insert(t, 1), insert(t, 1), show(t))[-1])(RBTree())', expected: "'1B'" },
      ],
    },
    {
      id: 'delete', title: 'Classic red-black deletion',
      code: `${INSERT_CORE}

def transplant(T, u, v):
    """Put subtree v where subtree u was (v may be the sentinel)."""
    if u.parent is T.nil:
        T.root = v
    elif u is u.parent.left:
        u.parent.left = v
    else:
        u.parent.right = v
    v.parent = u.parent                          # also set on the sentinel: needed below

def delete(T, key):
    z = T.root
    while z is not T.nil and z.key != key:
        z = z.left if key < z.key else z.right
    if z is T.nil:
        return                                   # key absent
    y, y_color = z, z.color                      # y: the node removed from its position
    if z.left is T.nil:
        x = z.right
        transplant(T, z, z.right)
    elif z.right is T.nil:
        x = z.left
        transplant(T, z, z.left)
    else:
        y = z.right                              # successor: minimum of right subtree
        while y.left is not T.nil:
            y = y.left
        y_color = y.color
        x = y.right
        if y.parent is z:
            x.parent = y                         # x may be the sentinel
        else:
            transplant(T, y, y.right)
            y.right = z.right
            y.right.parent = y
        transplant(T, z, y)
        y.left = z.left
        y.left.parent = y
        y.color = z.color                        # y takes over z's colour
    if y_color == BLACK:
        delete_fixup(T, x)                       # x carries an extra black

def delete_fixup(T, x):
    while x is not T.root and x.color == BLACK:
        if x is x.parent.left:
            w = x.parent.right                   # sibling: a real node
            if w.color == RED:                   # case 1
                w.color = BLACK
                x.parent.color = RED
                rotate_left(T, x.parent)
                w = x.parent.right
            if w.left.color == BLACK and w.right.color == BLACK:
                w.color = RED                    # case 2: push the extra black up
                x = x.parent
            else:
                if w.right.color == BLACK:       # case 3: near child red
                    w.left.color = BLACK
                    w.color = RED
                    rotate_right(T, w)
                    w = x.parent.right
                w.color = x.parent.color         # case 4: far child red
                x.parent.color = BLACK
                w.right.color = BLACK
                rotate_left(T, x.parent)
                x = T.root                       # done
        else:                                    # mirror image
            w = x.parent.left
            if w.color == RED:
                w.color = BLACK
                x.parent.color = RED
                rotate_right(T, x.parent)
                w = x.parent.left
            if w.right.color == BLACK and w.left.color == BLACK:
                w.color = RED
                x = x.parent
            else:
                if w.left.color == BLACK:
                    w.right.color = BLACK
                    w.color = RED
                    rotate_left(T, w)
                    w = x.parent.left
                w.color = x.parent.color
                x.parent.color = BLACK
                w.left.color = BLACK
                rotate_right(T, x.parent)
                x = T.root
    x.color = BLACK                              # a red x absorbs the extra black

${SHOW}

T = RBTree()
for k in [10, 5, 20, 15, 30, 25, 35, 1]:
    insert(T, k)
delete(T, 1)
print(show(T))   # 10B(5B, 20R(15B, 30B(25R, 35R)))
delete(T, 5)     # case 1, then case 2
print(show(T))   # 20B(10B(·, 15R), 30B(25R, 35R))`,
      walkthrough: [
        { lines: [1, 92], text: 'The node, tree, rotations and insertion of listing 2.' },
        { lines: [94, 102], text: '`transplant` hangs subtree `v` where `u` was. It sets `v.parent` even when `v` is the sentinel: the fixup starts at `x`, possibly the sentinel, and needs `x.parent`.' },
        { lines: [104, 110], text: 'Find the node `z` holding the key. `y` is the node that leaves its position; `y_color` is the colour that disappears from there.' },
        { lines: [111, 116], text: '**At most one child:** `z` itself leaves; its only child (or the sentinel) `x` moves up into its place.' },
        { lines: [117, 132], text: '**Two children:** the successor `y` (no left child) leaves its position; its right child `x` moves up there. `y` then replaces `z`, taking `z`\'s children and **`z`\'s colour**, so nothing changes at `z`\'s position. What disappears is `y`\'s **original** colour from `y`\'s original position.' },
        { lines: [133, 134], text: 'If a red node left, no rule broke. If a black node left, the paths through `x` are one black short: `x` carries an extra black.' },
        { lines: [136, 137], text: 'Loop while `x` is "double black" and not the root. (A red `x`, or the root, simply becomes black at the end.)' },
        { lines: [138, 144], text: '**Case 1:** a red sibling is rotated above the parent, so that `x` gets a black sibling, with colours swapped so black counts are unchanged.' },
        { lines: [145, 147], text: '**Case 2:** black sibling with two black children. Colour the sibling red, removing one black from its side too, and move the extra black up to the parent.' },
        { lines: [148, 153], text: '**Case 3:** the sibling\'s near child is red and the far child black. Rotate at the sibling to make the far child red (case 4).' },
        { lines: [154, 158], text: '**Case 4:** the far child is red. One rotation at the parent and three recolourings give `x`\'s side one more black node, absorbing the extra black. Setting `x` to the root ends the loop.' },
        { lines: [159, 179], text: 'Mirror image when `x` is a right child.' },
        { lines: [180, 180], text: 'Whatever `x` ended as (a red node, or the root), colour it black.' },
        { lines: [193, 199], text: 'Deleting the red leaf 1 needs no fixup. Deleting the black leaf 5 leaves a double-black NIL whose sibling 20 is red: case 1 rotates, then case 2 recolours 15 and pushes the extra black to 10, which is red and absorbs it.' },
      ],
      tests: [
        { input: 'show(T)', expected: "'20B(10B(·, 15R), 30B(25R, 35R))'" },
        { input: '(lambda t: [insert(t, k) for k in range(1, 9)] and [delete(t, k) for k in [4, 99]] and show(t))(RBTree())', expected: "'5B(2R(1B, 3B), 7R(6B, 8B))'" },
        { input: '(lambda t: (insert(t, 1), delete(t, 1), t.root is t.nil)[-1])(RBTree())', expected: 'True' },
        { input: '(lambda t: [insert(t, k) for k in [2, 1, 3]] and (delete(t, 2), show(t))[-1])(RBTree())', expected: "'3B(1R, ·)'" },
      ],
    },
    {
      id: 'llrb', title: 'Left-leaning red-black insertion, and the 2-3 tree it encodes',
      code: `class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.red = True                          # the link from the parent is red

def is_red(node):
    return node is not None and node.red

def rotate_left(h):
    x = h.right
    h.right = x.left
    x.left = h
    x.red = h.red                                # x takes h's place and colour
    h.red = True
    return x

def rotate_right(h):
    x = h.left
    h.left = x.right
    x.right = h
    x.red = h.red
    h.red = True
    return x

def flip_colors(h):
    h.red = True                                 # pass the middle key up
    h.left.red = False
    h.right.red = False

def insert(h, key):
    if h is None:
        return Node(key)
    if key < h.key:
        h.left = insert(h.left, key)
    elif key > h.key:
        h.right = insert(h.right, key)
    if is_red(h.right) and not is_red(h.left):
        h = rotate_left(h)
    if is_red(h.left) and is_red(h.left.left):
        h = rotate_right(h)
    if is_red(h.left) and is_red(h.right):
        flip_colors(h)
    return h

def put(root, key):
    root = insert(root, key)
    root.red = False                             # the root is always black
    return root

def two_three(h):
    """The 2-3 tree as nested (keys, children); a red left child joins its parent."""
    if h is None:
        return None
    if is_red(h.left):
        keys = (h.left.key, h.key)
        kids = [h.left.left, h.left.right, h.right]
    else:
        keys = (h.key,)
        kids = [h.left, h.right]
    return (keys, [two_three(k) for k in kids if k is not None])

root = None
for k in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]:
    root = put(root, k)
print(two_three(root))
# ((4,), [((2,), [((1,), []), ((3,), [])]), ((6, 8), [((5,), []), ((7,), []), ((9, 10), [])])])`,
      walkthrough: [
        { lines: [1, 9], text: 'The colour is stored in the child and describes the link from its parent. New nodes are red: a new key joins an existing 2-3 node.' },
        { lines: [11, 25], text: 'LLRB rotations also move the colour: the rising node `x` takes over `h`\'s colour (it now owns the link from above), and `h` hangs from `x` by a red link. So a rotation never changes which keys form one 2-3 node.' },
        { lines: [27, 30], text: '`flip_colors` turns a node with two red children (a temporary 3-key node) into three 2-nodes, sending the middle key up by making the link above it red.' },
        { lines: [32, 38], text: 'An ordinary recursive BST insert. The three rules below run at every node on the way back up, bottom to top.' },
        { lines: [39, 40], text: '**Rule 1:** a right-leaning red link is rotated to lean left.' },
        { lines: [41, 42], text: '**Rule 2:** two left reds in a row are rotated so that the middle one is on top with two red children.' },
        { lines: [43, 44], text: '**Rule 3:** two red children are split by a colour flip. The order matters: rule 1 can create the situation of rule 2, and rule 2 creates that of rule 3.' },
        { lines: [47, 50], text: 'A flip at the root makes the root red; colouring it black corresponds to the 2-3 tree growing one level taller, the only way its height ever increases.' },
        { lines: [52, 62], text: 'Reading the 2-3 tree back: a node with a red left child is one 2-key node whose three children are the red child\'s two subtrees and the node\'s right subtree.' },
        { lines: [64, 68], text: 'Sorted keys 1 … 10: every 2-3 leaf is at depth 2.' },
      ],
      tests: [
        { input: 'two_three(root)', expected: '((4,), [((2,), [((1,), []), ((3,), [])]), ((6, 8), [((5,), []), ((7,), []), ((9, 10), [])])])' },
        { input: '(lambda r: (r.key, r.left.key, r.left.red, r.right.key))(put(put(put(None, 3), 1), 2))', expected: '(2, 1, False, 3)' },
        { input: '(lambda r: two_three(r))(put(put(None, 1), 2))', expected: '((1, 2), [])' },
        { input: 'two_three(None) is None', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'search, min, max, floor, ceiling, successor', best: '$O(1)$', average: '$O(log n)$', worst: '$O(log n)$', space: '$O(1)$', why: 'Plain BST walks; colours are ignored. Height $≤ 2 log₂(n + 1) − 1$.' },
      { operation: 'insert (classic)', worst: '$O(log n)$; ≤ 2 rotations', space: '$O(1)$ (iterative, parent pointers)', why: 'BST descent $O(log n)$; the fixup loop moves up two levels per case-1 recolouring and ends after case 2/3, which rotate at most twice in total.' },
      { operation: 'delete (classic)', worst: '$O(log n)$; ≤ 3 rotations', space: '$O(1)$', why: 'BST deletion $O(log n)$; only case 2 repeats (moving up, no rotation); the cases 1 → 3 → 4 end the loop after at most three rotations.' },
      { operation: 'insert (LLRB)', worst: '$O(log n)$; $O(log n)$ rotations', space: '$O(log n)$ recursion', why: 'The three local rules run once per level on the way up.' },
      { operation: 'check all rules', worst: '$Θ(n)$', space: '$O(log n)$', why: 'Every node must be visited; black heights are computed bottom-up.' },
      { operation: 'build by $n$ insertions', worst: '$O(n log n)$', space: '$O(n)$', why: '$n$ insertions of $O(log n)$, whatever the order.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Recolouring chains are $O(log n)$ in the worst case but $O(1)$ amortized. Measured rotation counts (CPython 3.13): 0.58 per random insertion, 1.00 per sorted insertion, 0.38 per random deletion. In Python, inserting $10⁶$ keys took about 7 s sorted and 13 s random: the cost is dominated by Python object and attribute access, not by the rebalancing.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Checking the rules and the black height', level: 'beginner',
      problem: [{ t: 'p', text: 'Is 4B(2R(1B, 3B), 6R(5B, 7B(·, 8R))) a red-black tree? What is its black height, and what are its shortest and longest root-to-NIL paths?' }],
      steps: [
        { text: '**Rules 1–3.** Every node has a colour, the root 4 is black, NIL leaves are black by convention.', state: rb('4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))') },
        { text: '**Rule 4.** The red nodes are 2, 6 and 8. 2\'s children 1 and 3 are black; 6\'s children 5 and 7 are black; 8\'s children are NILs. No red-red pair.' },
        { text: '**Rule 5, bottom-up.** 1, 3, 5: one black node to every NIL below them (themselves). 8 (red): 0. 7: left NIL gives 0 + 1, right through 8 gives 0 + 1: equal, $bh(7) = 1$. 2 (red): both sides 1, so $bh(2) = 1$. 6 (red): sides $bh(5) = 1$, $bh(7) = 1$, so 1. 4: both sides 1, plus itself: $bh(4) = 2$.' },
        { text: '**Paths.** Shortest: 4 → 2 → 1 → NIL, 3 nodes. Longest: 4 → 6 → 7 → 8 → NIL, 4 nodes. Every path has exactly 2 black nodes, and between 2 and 4 nodes in total ($bh$ to $2 · bh$).' },
      ],
      takeaway: 'Check rule 5 bottom-up: compute the black height of each subtree once and compare the two sides at every node. That is $O(n)$, while checking every path separately would be much slower.',
    },
    {
      title: 'Insertion, case 3: one rotation', level: 'easy',
      problem: [{ t: 'p', text: 'Insert 10, 20, 30 in order into an empty classic red-black tree.' }],
      steps: [
        { text: '**Insert 10.** It becomes the red root; the fixup loop does not run (its parent is the sentinel, which is black) and the final line colours it black.' },
        { text: '**Insert 20.** Red, right child of 10. Its parent is black: no violation.', state: rb('10B(·, 20R)') },
        { text: '**Insert 30.** Red, right child of 20, whose colour is red: violation. Grandparent $g$ = 10, uncle = 10\'s left child, the NIL, which is **black**. 30 is the right child of a right child: an **outer** grandchild, case 3 (mirror side).', state: rb('10B(·, 20R(·, 30R))', [30]) },
        { text: '**Case 3.** Colour the parent 20 black and the grandparent 10 red, then rotate left at 10. Result: 20B(10R, 30R). The subtree root is black, so the loop ends.', state: rb('20B(10R, 30R)') },
        { text: '**2-3-4 view.** The three keys formed one 3-key node [10 20 30]; the rotation just made the middle key the black one.' },
      ],
      takeaway: 'With a black uncle and an outer grandchild, one recolouring plus one rotation at the grandparent fixes everything locally.',
    },
    {
      title: 'Insertion, case 2 then case 3: an inner grandchild', level: 'medium',
      problem: [{ t: 'p', text: 'Insert 28 into 20B(10R(5B(1R, ·), 15B), 30B(25R, ·)).' }],
      steps: [
        { text: '**BST insert.** 28 > 20 go right; 28 < 30 go left to 25; 28 > 25: 28 becomes 25\'s right child, red. Its parent 25 is red: violation.', state: rb('20B(10R(5B(1R, ·), 15B), 30B(25R(·, 28R), ·))', [28]) },
        { text: '**Classify.** Parent 25 is the **left** child of $g$ = 30. Uncle = 30\'s right child, a NIL: black. 28 is the **right** child of a left child: an inner grandchild, **case 2**.' },
        { text: '**Case 2.** Set $z$ = 25 and rotate left at 25. Now 28 is 30\'s left child and 25 is 28\'s left child: a straight red line 30 → 28 → 25, $z$ = 25 an outer grandchild. No colours changed.', state: rb('20B(10R(5B(1R, ·), 15B), 30B(28R(25R, ·), ·))', [25]) },
        { text: '**Case 3.** Colour $z$\'s parent 28 black, $g$ = 30 red, rotate right at 30. 28 is now the black root of that subtree with red children 25 and 30.', state: rb('20B(10R(5B(1R, ·), 15B), 28B(25R, 30R))', [28]) },
        { text: '**Check.** Black height 2 on every path (for example 20 → 28 → 30 → NIL and 20 → 10 → 5 → 1 → NIL). Two rotations, the maximum for an insertion.' },
      ],
      takeaway: 'A bend (inner grandchild) is first straightened by a rotation between the two red nodes, which changes no black counts, and then fixed as case 3.',
    },
    {
      title: 'Insertion with a recolouring that moves up', level: 'hard',
      problem: [{ t: 'p', text: 'The tree 2B(1B, 4R(3B, 6B(5R, 7R))) holds 1 … 7. Insert 8.' }],
      steps: [
        { text: '**BST insert.** 8 goes right of 2, 4, 6, 7. It is red with a red parent 7.', state: rb('2B(1B, 4R(3B, 6B(5R, 7R(·, 8R))))', [8]) },
        { text: '**First iteration: case 1.** Parent 7, grandparent 6, uncle 5 is **red**. Colour 5 and 7 black and 6 red. In 2-3-4 terms the full node [5 6 7] splits and 6 moves up. Now $z$ = 6.', state: rb('2B(1B, 4R(3B, 6R(5B, 7B(·, 8R))))', [6]) },
        { text: '**Second iteration.** $z$ = 6 is red with red parent 4: still a violation, two levels higher. Grandparent 2, uncle 1 is **black**. 6 is the right child of 4, which is the right child of 2: outer, **case 3**.' },
        { text: '**Case 3.** Colour 4 black and 2 red, rotate left at 2. 4 becomes the root with red children 2 and 6.', state: rb('4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))', [4]) },
        { text: '**Done.** The subtree root 4 is black, the loop ends, the root stays black. One recolouring step and one rotation; black height 2 everywhere. This is exactly the tree listing 2 prints.' },
      ],
      takeaway: 'Case 1 never rotates; it pushes the problem two levels up. The loop ends with case 2/3 (at most two rotations) or when it reaches a black parent or the root.',
    },
    {
      title: 'Deletion: case 1, then case 2', level: 'hard',
      problem: [{ t: 'p', text: 'In 10B(5B, 20R(15B, 30B(25R, 35R))), delete 5.' }],
      steps: [
        { text: '**Remove 5.** It has no children, so `x` is its right child, the sentinel NIL, which moves into its place as 10\'s left child. 5 was **black**: every path through 10\'s left side is one black short. `x` carries an extra black.', state: rb('10B(·, 20R(15B, 30B(25R, 35R)))', [10]) },
        { text: '**Case 1.** `x` is a left child; its sibling $w$ = 20 is **red**. Colour 20 black, 10 red, rotate left at 10. 10\'s new right child (the new sibling) is 15, black.', state: rb('20B(10R(·, 15B), 30B(25R, 35R))', [10]) },
        { text: '**Case 2.** $w$ = 15 is black with two black (NIL) children. Colour 15 red and move the extra black up: `x` = 10.' },
        { text: '**End.** `x` = 10 is **red**, so the loop stops and the last line colours it black: the red node absorbs the extra black. Result: 20B(10B(·, 15R), 30B(25R, 35R)), black height 2 on every path.', state: rb('20B(10B(·, 15R), 30B(25R, 35R))') },
        { text: '**2-3-4 view.** Deleting 5 emptied a leaf node. Case 1 only re-drew [10 20] with 20 as the black key; case 2 then merged 10 down with its sibling [15], giving the leaf [10 15].' },
      ],
      takeaway: 'Deleting a black node leaves an "extra black" to place. A red sibling is first rotated away (case 1); a black sibling with black children takes a red (case 2), moving the problem up, and a red parent absorbs it.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Colouring new nodes black', blocks: [
      { t: 'p', text: 'A black leaf adds one black node to the paths through it, breaking rule 5 everywhere above it, which is far harder to repair than a single red-red pair. New nodes are always red (in both the classic and LLRB versions).' },
    ] },
    { kind: 'mistake', title: 'Forgetting parent pointers in rotations', blocks: [
      { t: 'p', text: 'The classic algorithm walks up through `parent`. A rotation that updates `left`/`right` but not the three affected `parent` links (and `T.root` when the root moves) corrupts the tree silently; the next fixup climbs to the wrong node. The checker in the practice problems verifies every parent pointer.' },
    ] },
    { kind: 'mistake', title: 'Rotating in case 1, or recolouring wrongly in case 3', blocks: [
      { t: 'p', text: 'With a red uncle, only recolour; rotating there leaves black heights unequal. In case 3, the **parent** becomes black and the **grandparent** red before the rotation; swapping these leaves a red root of the subtree over a red child.' },
    ] },
    { kind: 'mistake', title: 'Ignoring the sentinel\'s parent in deletion', blocks: [
      { t: 'p', text: 'When the moved-up `x` is the NIL sentinel, the fixup still reads `x.parent`. `transplant` must set `v.parent` even for the sentinel (and the case `y.parent is z` must set `x.parent = y`). Using `None` for missing children instead of a sentinel makes this case need special code.' },
    ] },
    { kind: 'misconception', title: '"Red-black trees are about as tall as AVL trees"', blocks: [
      { t: 'p', text: 'On random input, yes (24 against 23 for $10⁶$ keys). On sorted input, no: 36 against 19. The guarantee is $2 log₂(n + 1)$, not $1.44 log₂ n$.' },
    ] },
    { kind: 'misconception', title: '"The colours mean something about the keys"', blocks: [
      { t: 'p', text: 'Colours carry no information about the data. They only encode the shape of the underlying 2-3-4 (or 2-3) tree: which binary nodes belong to the same multi-key node.' },
    ] },
    { kind: 'edge-case', title: 'Root, empty tree, duplicates', blocks: [
      { t: 'p', text: 'The first insertion makes a red root that the final line turns black. Deleting the last key leaves `root = nil`. Duplicates must be rejected (or counted) before a new node is created; inserting an equal key on one side breaks the strict order the algorithms rely on.' },
    ] },
    { kind: 'interview-pitfall', title: 'Implementing a red-black tree in an interview', blocks: [
      { t: 'p', text: 'Almost never expected. Know the rules, the height bound and the use in libraries; use `TreeMap`, `std::map` or `SortedList` in solutions and state the $O(log n)$ cost. If asked to write a balanced tree, offer the LLRB or an AVL insertion: both fit on a whiteboard.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bst', note: 'A red-black tree is a BST: lookups, floor/ceiling, successor and range queries are the BST algorithms, with an $O(log n)$ worst-case guarantee. This is what `TreeMap.floorKey` and `std::map::lower_bound` run.' },
    { pattern: 'design', note: '"Design a calendar / leaderboard / order book" questions assume an ordered map with $O(log n)$ operations: in Java and C++ that is a red-black tree; in Python, `SortedList` ([Designing Data Structures](#data-structure-design)).' },
    { pattern: 'intervals', note: 'Booking and overlap questions (My Calendar) need "the nearest interval starting before / after x": floor and ceiling on a balanced BST keyed by start ([Intervals](#intervals)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'red-black-trees/black-height', title: 'Black height of a red-black tree', level: 'beginner', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'A valid red-black tree is given as nested tuples `(key, color, left, right)`, with `color` either `"R"` or `"B"` and `None` for a NIL leaf. Return its black height: the number of black nodes on a path from the root down to a NIL (counting the root, not the NIL). Return 0 for the empty tree.' },
      ],
      examples: [
        { input: `t = ${TUPLE_GOOD}`, output: '2' },
        { input: 't = (5, "B", None, None)', output: '1' },
        { input: 't = None', output: '0' },
      ],
      constraints: ['the tree satisfies all red-black rules', '$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Rule 5 says every root-to-NIL path has the same number of black nodes. Do you need to look at more than one path?',
        'Follow any single path, for example always going left.',
      ],
      bruteForce: {
        idea: 'Compute the black count of every root-to-NIL path and return the common value.',
        code: `def black_height(t):
    counts = []
    def go(node, blacks):
        if node is None:
            counts.append(blacks)
            return
        key, color, left, right = node
        b = blacks + (color == "B")
        go(left, b)
        go(right, b)
    go(t, 0)
    return counts[0]`,
        time: '$O(n)$', space: '$O(n)$ for the list of path counts',
      },
      optimized: {
        idea: 'Rule 5 makes all paths agree, so walk down the left spine counting black nodes.',
        code: `def black_height(t):
    bh = 0
    while t is not None:
        key, color, left, right = t
        if color == "B":
            bh += 1
        t = left
    return bh`,
        time: '$O(log n)$: the left spine has at most $2 log₂(n + 1)$ nodes', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Rule 5 at the root says every path from the root to a NIL contains the same number of black nodes, so the left spine (one particular such path) has exactly the black height. The spine is no longer than the height, which is at most $2 log₂(n + 1) − 1$.' },
      ],
      tests: [
        { input: `black_height(${TUPLE_GOOD})`, expected: '2' },
        { input: 'black_height((5, "B", None, None))', expected: '1' },
        { input: 'black_height(None)', expected: '0' },
        { input: 'black_height((2, "B", (1, "R", None, None), (3, "R", None, None)))', expected: '1' },
        { input: 'black_height((20, "B", (10, "B", None, (15, "R", None, None)), (30, "B", (25, "R", None, None), (35, "R", None, None))))', expected: '2' },
      ],
    },
    {
      id: 'red-black-trees/path-lengths', title: 'Shortest and longest paths', level: 'easy', patterns: ['tree-traversal'],
      statement: [
        { t: 'p', text: 'For a valid red-black tree in the tuple format, return `(shortest, longest)`: the fewest and the most **nodes** on a path from the root down to a NIL. For the empty tree return `(0, 0)`. (The rules guarantee `longest <= 2 * shortest`; your tests can confirm it.)' },
      ],
      examples: [
        { input: `t = ${TUPLE_GOOD}`, output: '(3, 4)' },
        { input: 't = (5, "B", None, None)', output: '(1, 1)' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$'],
      hints: [
        'A path ends when it steps onto `None`. A node with one missing child already has a path of its own length.',
        'Return both values from each subtree: `(min, max)` over its paths; combine the children and add 1.',
      ],
      bruteForce: {
        idea: 'List the length of every root-to-NIL path, then take the minimum and maximum.',
        code: `def path_lengths(t):
    lengths = []
    def go(node, depth):
        if node is None:
            lengths.append(depth)
            return
        go(node[2], depth + 1)
        go(node[3], depth + 1)
    go(t, 0)
    return (min(lengths), max(lengths))`,
        time: '$O(n)$', space: '$O(n)$ (one entry per NIL: $n + 1$ of them)',
      },
      optimized: {
        idea: 'Postorder returning `(shortest, longest)` for each subtree.',
        code: `def path_lengths(t):
    if t is None:
        return (0, 0)
    ls, ll = path_lengths(t[2])
    rs, rl = path_lengths(t[3])
    return (1 + min(ls, rs), 1 + max(ll, rl))`,
        time: '$O(n)$', space: '$O(h) = O(log n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every path from a node to a NIL goes through exactly one child (or ends immediately at a NIL child), so the shortest path from the node is one more than the shorter of its children\'s shortest paths, and likewise for the longest. The empty subtree contributes a path of 0 nodes. By induction the root gets the true minimum and maximum.' },
        { t: 'p', text: '**Why `longest <= 2 * shortest`:** every path has exactly $bh$ black nodes and at most $bh$ red ones (no two reds adjacent, root black), so its length is between $bh$ and $2 · bh$.' },
      ],
      tests: [
        { input: `path_lengths(${TUPLE_GOOD})`, expected: '(3, 4)' },
        { input: 'path_lengths((5, "B", None, None))', expected: '(1, 1)' },
        { input: 'path_lengths(None)', expected: '(0, 0)' },
        { input: 'path_lengths((2, "B", (1, "R", None, None), None))', expected: '(1, 2)' },
        { input: '(lambda p: p[1] <= 2 * p[0])(path_lengths((20, "B", (10, "B", None, (15, "R", None, None)), (30, "B", (25, "R", None, None), (35, "R", None, None)))))', expected: 'True' },
      ],
    },
    {
      id: 'red-black-trees/llrb-insert', title: 'Implement LLRB insertion', level: 'medium', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'Using the given `Node` (with a boolean `red`, new nodes red) and `is_red`, write `put(root, key)` for a **left-leaning** red-black tree: insert `key` (ignore duplicates), keep the root black, and return the new root. Every red node must be a left child, no red node may have a red left child, and all root-to-NIL paths must have the same number of black nodes.' },
        { t: 'p', text: 'The tests build trees with `llrb_from(keys)` and call `check_llrb(root)` (which returns the black height or fails) and `llrb_keys(root)`.' },
      ],
      examples: [
        { input: 'keys = [3, 1, 2]', output: 'root 2 (black) with black children 1 and 3' },
        { input: 'keys = 1 … 10', output: 'a valid LLRB of black height 3' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$O(log n)$ per insertion'],
      hints: [
        'Insert recursively as in a plain BST, with the new node red. Then fix things on the way back up.',
        'Three situations to repair at each node, in this order: a red right child with a black left child; a red left child with a red left grandchild; two red children.',
        'Rotations must hand the colour over: the rising node takes the old top\'s colour, the old top becomes red. A colour flip makes the node red and its children black.',
      ],
      bruteForce: {
        idea: 'Rebuild the whole tree from the sorted keys on every insertion: pick the largest black height $b$ with $2ᵇ − 1 ≤ n$, then build top-down, making each 2-3 node a 2-node when the keys fit below it and a 3-node (a black node with a red left child) otherwise.',
        code: `${LLRB}
def put(root, key):
    keys = llrb_keys(root)
    if key not in keys:
        keys = sorted(keys + [key])

    def build(lo, hi, bh):
        """keys[lo..hi] as an LLRB of black height bh with a black root.
        Needs 2**bh - 1 <= n <= 3**bh - 1 keys."""
        n = hi - lo + 1
        if bh == 0:
            return None                          # n == 0 here
        if n <= 2 * 3 ** (bh - 1) - 1:           # a 2-node: two subtrees
            mid = lo + (n - 1) // 2
            node = Node(keys[mid])
            node.red = False
            node.left = build(lo, mid - 1, bh - 1)
            node.right = build(mid + 1, hi, bh - 1)
            return node
        part, extra = divmod(n - 2, 3)           # a 3-node: three subtrees
        sizes = [part + (i < extra) for i in range(3)]
        a = lo + sizes[0]                        # smaller key of the 3-node
        b = a + 1 + sizes[1]                     # larger key
        top = Node(keys[b])
        top.red = False
        red = Node(keys[a])                      # red left child: same 2-3 node
        red.left = build(lo, a - 1, bh - 1)
        red.right = build(a + 1, b - 1, bh - 1)
        top.left = red
        top.right = build(b + 1, hi, bh - 1)
        return top

    bh = 0
    while 2 ** (bh + 1) - 1 <= len(keys):
        bh += 1
    return build(0, len(keys) - 1, bh)`,
        time: '$O(n)$ per insertion (rebuild everything)', space: '$O(n)$',
      },
      optimized: {
        idea: 'Recursive BST insertion of a red node, then the three local LLRB rules at every node on the way up; colour the root black.',
        code: `${LLRB}
def rotate_left(h):
    x = h.right
    h.right = x.left
    x.left = h
    x.red, h.red = h.red, True
    return x

def rotate_right(h):
    x = h.left
    h.left = x.right
    x.right = h
    x.red, h.red = h.red, True
    return x

def flip_colors(h):
    h.red = True
    h.left.red = False
    h.right.red = False

def insert(h, key):
    if h is None:
        return Node(key)
    if key < h.key:
        h.left = insert(h.left, key)
    elif key > h.key:
        h.right = insert(h.right, key)
    if is_red(h.right) and not is_red(h.left):
        h = rotate_left(h)
    if is_red(h.left) and is_red(h.left.left):
        h = rotate_right(h)
    if is_red(h.left) and is_red(h.right):
        flip_colors(h)
    return h

def put(root, key):
    root = insert(root, key)
    root.red = False
    return root`,
        time: '$O(log n)$', space: '$O(log n)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**2-3 tree view.** A black node with a red left child is a 2-key node. Inserting a red leaf adds a key to the bottom 2-3 node. If that node had 1 key, the result is a 2-key node (rule 1 makes the red link lean left if needed). If it had 2 keys, it now has 3, drawn as two reds in a row (rule 2 rotates them into a node with two red children) and split by the colour flip (rule 3), which sends the middle key up as a red link into the parent node. The parent is then fixed the same way one level up.' },
        { t: 'p', text: '**Invariants.** Rotations preserve BST order and, because they hand the colour over, preserve black counts; a flip moves one black from a node to both of its children, so paths through either child keep their count. Rules 1–3, applied bottom-up, leave no right-leaning red and no two reds in a row at each node after it is processed. Colouring the root black adds one black to every path. So the result is a valid LLRB, hence height $≤ 2 log₂(n + 1)$ and $O(log n)$ per insertion.' },
      ],
      tests: [
        { input: '(lambda r: (check_llrb(r), r.key, llrb_keys(r)))(llrb_from([3, 1, 2]))', expected: '(2, 2, [1, 2, 3])' },
        { input: '(lambda r: (check_llrb(r), llrb_keys(r)))(llrb_from(range(1, 11)))', expected: '(3, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])' },
        { input: '(lambda r: (check_llrb(r), llrb_keys(r)))(llrb_from([5, 5, 3, 3, 8]))', expected: '(2, [3, 5, 8])' },
        { input: 'check_llrb(llrb_from(range(1000))) >= 1', expected: 'True' },
        { input: '(lambda r: check_llrb(r) > 0 and llrb_keys(r) == list(range(500)))(llrb_from([(k * 37) % 500 for k in range(500)]))', expected: 'True' },
        { input: 'llrb_from([]) is None', expected: 'True' },
      ],
    },
    {
      id: 'red-black-trees/rb-insert', title: 'Implement classic red-black insertion', level: 'hard', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'You are given `RBNode`, `RBTree` (with the black sentinel `T.nil` for every missing child and for the root\'s parent), `RED`, `BLACK`, and working `rotate_left(T, x)` / `rotate_right(T, y)` that maintain parent pointers. Write `insert(T, key)`: insert the key (ignore duplicates) and restore all red-black rules. At most two rotations per insertion.' },
        { t: 'p', text: 'The tests build trees with `rb_from(keys)` and call `check_rb(T)` (order, colours, black heights and every parent pointer) and `rb_keys(T)`.' },
      ],
      examples: [
        { input: 'keys = [10, 20, 30]', output: 'a valid tree on 10, 20, 30 (root 20, black)' },
        { input: 'keys = 1 … 8', output: 'a valid tree of black height 2' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$O(log n)$ per insertion'],
      hints: [
        'Attach a **red** node where an ordinary BST insert would, with its `parent`, `left`, `right` set (children are `T.nil`).',
        'Loop while the parent is red. Look at the uncle: red means recolour and move up two levels; black means one or two rotations and stop.',
        'Distinguish inner and outer grandchildren, handle both mirror sides, and colour the root black at the end.',
      ],
      bruteForce: {
        idea: 'Rebuild the whole tree on every insertion: a middle-first BST of the sorted keys, with all nodes black except those on the deepest level, which are red (unless that level is the root). Every NIL of a middle-first tree is at depth $d$ or $d + 1$ for $d = ⌊log₂ n⌋$, so this colouring gives equal black counts.',
        code: `${RB}
def insert(T, key):
    keys = rb_keys(T)
    if key in keys:
        return
    keys = sorted(keys + [key])
    deepest = len(keys).bit_length() - 1        # floor(log2 n)

    def build(lo, hi, parent, depth):
        if lo > hi:
            return T.nil
        mid = (lo + hi) // 2
        color = RED if depth == deepest and depth > 0 else BLACK
        node = RBNode(keys[mid], color, T.nil)
        node.parent = parent
        node.left = build(lo, mid - 1, node, depth + 1)
        node.right = build(mid + 1, hi, node, depth + 1)
        return node

    T.root = build(0, len(keys) - 1, T.nil, 0)`,
        time: '$O(n)$ per insertion', space: '$O(n)$',
      },
      optimized: {
        idea: 'BST insert of a red node, then the three-case fixup loop (recolour with a red uncle; otherwise rotate an inner grandchild outward, then recolour and rotate at the grandparent).',
        code: `${RB}
${RB_INSERT}`,
        time: '$O(log n)$; at most 2 rotations', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The new red node keeps every black count (rule 5); only rule 2 or rule 4 can fail, at the new node. The fixup maintains the invariant "the only violation is a red $z$ with a red parent (or a red root)": case 1 moves it up two levels without changing black counts, case 2 rotates two red nodes (no black count changes) into the outer position, and case 3 recolours and rotates so the subtree has a black root with two red children, removing the violation. Rotations preserve BST order and the given rotation functions keep parent pointers consistent. The final root colouring fixes rule 2. Full proof: the insertion section.' },
        { t: 'p', text: '**The brute force is correct too.** In a middle-first tree with $n$ keys, all NILs lie at depth $d$ or $d + 1$, with $d = ⌊log₂ n⌋$ (the two halves of every range differ in size by at most one). Colouring depth-$d$ nodes red and the rest black gives exactly $d$ black nodes on every root-to-NIL path, and red nodes (depth $d$) only have NIL children. It just costs $O(n)$ per insertion.' },
      ],
      tests: [
        { input: '(lambda t: (check_rb(t), rb_keys(t)))(rb_from([10, 20, 30]))', expected: '(1, [10, 20, 30])' },
        { input: '(lambda t: (check_rb(t) >= 2, rb_keys(t)))(rb_from(range(1, 9)))', expected: '(True, [1, 2, 3, 4, 5, 6, 7, 8])' },
        { input: '(lambda t: (check_rb(t) >= 1, rb_keys(t)))(rb_from([10, 20, 30, 15, 25, 5, 1, 28]))', expected: '(True, [1, 5, 10, 15, 20, 25, 28, 30])' },
        { input: '(lambda t: (check_rb(t), rb_keys(t)))(rb_from([2, 2, 1, 1]))', expected: '(1, [1, 2])' },
        { input: '(lambda t: check_rb(t) > 0 and rb_keys(t) == list(range(300)))(rb_from([(k * 101) % 300 for k in range(300)]))', expected: 'True' },
        { input: '(lambda t: t.root is t.nil)(rb_from([]))', expected: 'True' },
      ],
    },
    {
      id: 'red-black-trees/my-calendar', title: 'My Calendar: bookings without overlap', level: 'interview', patterns: ['bst', 'intervals', 'design'],
      statement: [
        { t: 'p', text: 'Implement `MyCalendar` with `book(start, end)`: add the half-open interval $[start, end)$ and return `True` if it does not overlap any booked interval; otherwise do not add it and return `False`. Two intervals $[a, b)$ and $[c, d)$ overlap when $a < d$ and $c < b$. Each `book` must be $O(log n)$ in the worst case, where $n$ is the number of bookings so far.' },
      ],
      examples: [
        { input: 'book(10, 20), book(15, 25), book(20, 30)', output: 'True, False, True', explanation: '[15, 25) overlaps [10, 20). [20, 30) touches [10, 20) only at 20, which [10, 20) excludes.' },
      ],
      constraints: ['$0 ≤ start < end ≤ 10⁹$', 'up to $10⁵$ calls'],
      hints: [
        'Accepted intervals never overlap, so ordering them by start also orders them by end.',
        'A new interval can only collide with its two neighbours in that order: the booking with the largest start $≤$ `start`, and the one with the smallest start $≥$ `start`. Which BST queries are those?',
        'Floor and ceiling on a balanced BST keyed by start, storing the end as the value. Sorted input (bookings in time order) is common, so the tree must stay balanced: an LLRB insert is short enough to write.',
      ],
      bruteForce: {
        idea: 'Keep a list of bookings and compare the new interval with every one.',
        code: `class MyCalendar:
    def __init__(self):
        self.booked = []

    def book(self, start, end):
        for s, e in self.booked:
            if start < e and s < end:
                return False
        self.booked.append((start, end))
        return True`,
        time: '$O(n)$ per call, $O(n²)$ for $n$ calls', space: '$O(n)$',
      },
      optimized: {
        idea: 'A left-leaning red-black tree keyed by start (value: end). Check the floor\'s end and the ceiling\'s start; insert if both are clear.',
        code: `class Node:
    def __init__(self, key, val):
        self.key, self.val = key, val
        self.left = self.right = None
        self.red = True

def is_red(n):
    return n is not None and n.red

def rotate_left(h):
    x = h.right
    h.right, x.left = x.left, h
    x.red, h.red = h.red, True
    return x

def rotate_right(h):
    x = h.left
    h.left, x.right = x.right, h
    x.red, h.red = h.red, True
    return x

def insert(h, key, val):
    if h is None:
        return Node(key, val)
    if key < h.key:
        h.left = insert(h.left, key, val)
    elif key > h.key:
        h.right = insert(h.right, key, val)
    else:
        h.val = val
    if is_red(h.right) and not is_red(h.left):
        h = rotate_left(h)
    if is_red(h.left) and is_red(h.left.left):
        h = rotate_right(h)
    if is_red(h.left) and is_red(h.right):
        h.red, h.left.red, h.right.red = True, False, False
    return h

class MyCalendar:
    def __init__(self):
        self.root = None

    def book(self, start, end):
        floor = ceil = None                      # nearest starts <= / >= start
        node = self.root
        while node:
            if node.key == start:
                return False                     # same start always overlaps
            if node.key < start:
                floor, node = node, node.right
            else:
                ceil, node = node, node.left
        if floor is not None and floor.val > start:
            return False                         # previous booking runs past start
        if ceil is not None and ceil.key < end:
            return False                         # next booking starts before end
        self.root = insert(self.root, start, end)
        self.root.red = False
        return True`,
        time: '$O(log n)$ per call', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Only the neighbours matter.** The accepted intervals are pairwise disjoint, so sorted by start they are also sorted by end. Let $P$ be the accepted interval with the largest start $< start$ and $N$ the one with the smallest start $> start$. Any interval that starts before $P$ ends no later than $P$ starts (they are disjoint), so it ends before `start` and cannot overlap. Any interval that starts after $N$ starts after $N.start$; if $N$ does not overlap then $N.start ≥ end$, so neither does it. So if neither $P$ nor $N$ overlaps, nothing does. $P$ overlaps exactly when $P.end > start$; $N$ overlaps exactly when $N.start < end$. An equal start always overlaps (both intervals are non-empty).' },
        { t: 'p', text: '**The walk finds them.** Going down from the root, every node with key $< start$ is a floor candidate and we go right; every node with key $> start$ is a ceiling candidate and we go left. The last candidates seen are the true floor and ceiling (the floor argument of [Binary Search Trees](#binary-search-trees)). The LLRB keeps the height $O(log n)$ even when bookings arrive in time order, so each call is $O(log n)$. In Python, `SortedList` from `sortedcontainers` with `bisect` gives the same bounds without writing a tree.' },
      ],
      tests: [
        { input: '(lambda c: [c.book(s, e) for s, e in [(10, 20), (15, 25), (20, 30)]])(MyCalendar())', expected: '[True, False, True]' },
        { input: '(lambda c: [c.book(s, e) for s, e in [(47, 50), (33, 41), (39, 45), (33, 42), (25, 32), (26, 35), (19, 25), (3, 8), (8, 13), (18, 27)]])(MyCalendar())', expected: '[True, True, False, False, True, False, True, True, True, False]' },
        { input: '(lambda c: [c.book(s, s + 1) for s in range(0, 2000, 2)].count(True))(MyCalendar())', expected: '1000' },
        { input: '(lambda c: [c.book(5, 10), c.book(5, 6), c.book(9, 12), c.book(0, 5)])(MyCalendar())', expected: '[True, False, False, True]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-red-child', prompt: [{ t: 'p', text: 'In a red-black tree, a red node may have one red child as long as its other child is black.' }], answer: false,
        why: 'Rule 4: a red node has **two** black children (NIL leaves count as black). No red node has a red child at all.' },
      { type: 'short', id: 'kc-bh', prompt: [{ t: 'p', text: 'What is the black height (counting the root, not the NIL) of 20B(10B(·, 15R), 30B(25R, 35R))?' }], accept: ['2'],
        why: 'Any path: 20 → 10 → NIL meets 20 and 10. 20 → 30 → 35 → NIL meets 20 and 30 (35 is red).' },
      { type: 'mcq', id: 'kc-bound', prompt: [{ t: 'p', text: 'Which bound holds for every red-black tree with $n$ keys and height $h$ (in edges)?' }], options: [
        { text: '$h ≤ 2 log₂(n + 1) − 1$', correct: true, why: 'At least half the nodes on a longest path are black, and a subtree of black height $b$ has at least $2ᵇ − 1$ keys.' },
        { text: '$h < 1.441 log₂(n + 1)$', correct: false, why: 'That is the AVL bound. Red-black trees can be taller: 36 against 19 for $10⁶$ sorted keys.' },
        { text: '$h = ⌊log₂ n⌋$', correct: false, why: 'Only a perfectly balanced tree reaches the minimum height; red-black trees allow up to a factor 2.' },
        { text: '$h ≤ n / 2$', correct: false, why: 'True but useless: the point of the rules is a logarithmic bound.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-new-red', prompt: [{ t: 'p', text: 'Why is a newly inserted node coloured red?' }], options: [
        { text: 'A red leaf does not change the number of black nodes on any path, so rule 5 still holds and only a local red-red problem can appear.', correct: true, why: 'Fixing one red-red pair is a local job; fixing unequal black heights would affect every path above.' },
        { text: 'Red nodes are faster to search.', correct: false, why: 'Searches ignore colours.' },
        { text: 'The root must be red.', correct: false, why: 'The root must be **black** (rule 2).' },
        { text: 'It is arbitrary; black would work just as well.', correct: false, why: 'A black leaf adds one black node to the paths through it and breaks rule 5 at every ancestor.' },
      ] },
      { type: 'mcq', id: 'mcq-red-uncle', prompt: [{ t: 'p', text: 'During insertion fixup, $z$ and its parent are red and the **uncle is red**. What happens?' }], options: [
        { text: 'Parent and uncle become black, the grandparent red, and the check continues from the grandparent.', correct: true, why: 'Case 1: black counts are unchanged; the violation may move two levels up. In 2-3-4 terms, a full node splits.' },
        { text: 'A rotation at the grandparent.', correct: false, why: 'Rotations are for a **black** uncle (cases 2 and 3). With a red uncle, rotating leaves unequal black heights.' },
        { text: 'The new node is recoloured black.', correct: false, why: 'That adds a black node to its paths and breaks rule 5.' },
        { text: 'Nothing: a red uncle means the tree is valid.', correct: false, why: '$z$ and its parent are both red, which violates rule 4.' },
      ] },
      { type: 'mcq', id: 'mcq-rot-insert', prompt: [{ t: 'p', text: 'At most how many rotations does one classic red-black insertion perform?' }], options: [
        { text: '2', correct: true, why: 'Case 2 (one rotation) leads to case 3 (one rotation), after which the loop ends. Case 1 never rotates.' },
        { text: '1', correct: false, why: 'An inner grandchild needs case 2 and then case 3: two rotations.' },
        { text: '3', correct: false, why: 'Three is the maximum for **deletion** (cases 1, 3, 4).' },
        { text: '$O(log n)$', correct: false, why: 'Recolourings can climb $O(log n)$ levels, but rotations happen only in the last step.' },
      ] },
      { type: 'complexity', id: 'cx-rot-delete', prompt: [{ t: 'p', text: 'At most how many rotations does one classic red-black **deletion** perform?' }], options: [
        { text: '3', correct: true, why: 'Case 1 then case 3 then case 4, each one rotation; case 4 ends the loop, and case 2 (the only repeating case) does not rotate.' },
        { text: '$Θ(log n)$', correct: false, why: 'That is AVL deletion. Red-black deletion only repeats case 2, which recolours without rotating.' },
        { text: '1', correct: false, why: 'Case 1 can be followed by cases 3 and 4.' },
        { text: '$Θ(n)$', correct: false, why: 'Rotations only happen near one path, and at most three times.' },
      ] },
      { type: 'mcq', id: 'mcq-234', prompt: [{ t: 'p', text: 'In the 2-3-4 tree view, what does a black node with two red children represent?' }], options: [
        { text: 'One node holding three keys (a 4-node).', correct: true, why: 'Red links glue keys into one multi-key node; the black node is its middle key.' },
        { text: 'Three separate nodes on three levels.', correct: false, why: 'Red links do not start a new 2-3-4 level; only black nodes do.' },
        { text: 'An invalid configuration.', correct: false, why: 'It is allowed in classic red-black trees (not in LLRB, which models 2-3 trees).' },
        { text: 'A node that must be split immediately.', correct: false, why: 'It is a full but legal 4-node. It is split only if another key must be added to it (insertion case 1).' },
      ] },
      { type: 'trace', id: 'trace-llrb', prompt: [{ t: 'p', text: 'Using LLRB `put` from listing 4, what does this print?' }], code: `class Node:
    def __init__(self, key):
        self.key, self.left, self.right, self.red = key, None, None, True

def is_red(n):
    return n is not None and n.red

def rotate_left(h):
    x = h.right; h.right = x.left; x.left = h
    x.red, h.red = h.red, True
    return x

def rotate_right(h):
    x = h.left; h.left = x.right; x.right = h
    x.red, h.red = h.red, True
    return x

def insert(h, key):
    if h is None:
        return Node(key)
    if key < h.key: h.left = insert(h.left, key)
    elif key > h.key: h.right = insert(h.right, key)
    if is_red(h.right) and not is_red(h.left): h = rotate_left(h)
    if is_red(h.left) and is_red(h.left.left): h = rotate_right(h)
    if is_red(h.left) and is_red(h.right):
        h.red, h.left.red, h.right.red = True, False, False
    return h

root = None
for k in [5, 3, 8, 1, 4]:
    root = insert(root, k)
    root.red = False
print(root.key, root.left.key, root.left.red, root.left.left.key)`, answer: '5 3 True 1',
        why: 'After 5, 3, 8: the flip makes 5 black with black children 3 and 8. 1 becomes 3\'s red left child. 4 goes right of 3: 3 now has two red children, so the flip makes 3 red (its key moves up to join 5: the 2-3 node [3 5]) and 1, 4 black.' },
      { type: 'mcq', id: 'mcq-paths', prompt: [{ t: 'p', text: 'In a red-black tree, the shortest root-to-NIL path has 5 nodes. What is the most nodes the longest root-to-NIL path can have?' }], options: [
        { text: '10', correct: true, why: 'The shortest path has at least $bh$ nodes, so $bh ≤ 5$; any path has at most $2 · bh ≤ 10$ nodes.' },
        { text: '6', correct: false, why: 'That is the AVL-style "off by one" intuition. Red-black trees allow a factor of 2.' },
        { text: '25', correct: false, why: 'Rules 4 and 5 limit the longest path to twice the black height.' },
        { text: 'Unbounded', correct: false, why: 'Then the tree would not be balanced; the rules prevent this.' },
      ] },
      { type: 'mcq', id: 'mcq-library', prompt: [{ t: 'p', text: 'Which of these is implemented as a red-black tree?' }], options: [
        { text: 'Java `TreeMap`', correct: true, why: 'Also `TreeSet`, C++ `std::map`/`std::set`, and Java 8+ `HashMap` buckets with many collisions.' },
        { text: 'Python `dict`', correct: false, why: 'A hash table (open addressing), with no ordering by key.' },
        { text: 'Python `heapq`', correct: false, why: 'A binary heap stored in a list ([Heaps](#heaps)).' },
        { text: 'Python `sortedcontainers.SortedList`', correct: false, why: 'A list of sorted lists, not a tree.' },
      ] },
      { type: 'complexity', id: 'cx-sorted', prompt: [{ t: 'p', text: 'What is the worst-case cost of inserting $n$ keys in sorted order into an initially empty red-black tree?' }], options: [
        { text: '$Θ(n log n)$', correct: true, why: 'Each insertion is $O(log n)$ regardless of order, and the tree has height $Θ(log n)$ when it holds $n/2$ or more keys.' },
        { text: '$Θ(n²)$', correct: false, why: 'That is a plain BST, which becomes a chain.' },
        { text: '$Θ(n)$', correct: false, why: 'Each insertion walks a path of logarithmic length.' },
        { text: '$Θ(n log² n)$', correct: false, why: 'The fixup adds $O(log n)$ per insertion, not a second log factor.' },
      ] },
    ],
    conceptual: [
      { id: 'con-bound', question: 'Prove that a red-black tree with $n$ keys has height $O(log n)$. State the lemma about black height and show how rules 4 and 5 enter the proof.',
        modelAnswer: [{ t: 'p', text: 'Let $bh(x)$ be the number of black nodes on any path from $x$ down to a NIL, counting $x$ if black (well defined by rule 5). **Lemma:** the subtree of $x$ has at least $2^bh(x) − 1$ keys. For a NIL, $bh = 0$ and there are 0 keys. For a real node, each child $c$ has $bh(c) ≥ bh(x) − 1$ (equal to $bh(x) − 1$ if $x$ is black, $bh(x)$ if $x$ is red), so by induction the subtree has at least $1 + 2(2^(bh(x)−1) − 1) = 2^bh(x) − 1$ keys. **Theorem:** a longest root-to-NIL path has $h + 1$ nodes; the root is black (rule 2) and no two reds are adjacent (rule 4), so at least half of them are black: $bh(root) ≥ (h + 1)/2$. Hence $n ≥ 2^((h+1)/2) − 1$, i.e. $h ≤ 2 log₂(n + 1) − 1$. Rule 5 is what makes $bh$ well defined (and gives the lemma), rule 4 limits the reds on a path.' }],
        rubric: ['Defines black height and notes that rule 5 makes it well defined.', 'Proves the $2^bh − 1$ lemma by induction.', 'Uses rule 4 and the black root to get $bh ≥ (h + 1)/2$.', 'Concludes $h ≤ 2 log₂(n + 1) − 1$.'] },
      { id: 'con-234', question: 'Explain the correspondence between red-black trees and 2-3-4 trees, and use it to explain the three insertion fixup cases.',
        modelAnswer: [{ t: 'p', text: 'Group each black node with its red children: the group is one 2-3-4 node holding 1, 2 or 3 keys (rule 4 forbids longer red chains, so no node exceeds 3 keys). Black nodes on a path correspond to 2-3-4 levels, so rule 5 says all 2-3-4 leaves are at the same depth, which is what makes 2-3-4 trees balanced. Inserting a red leaf adds a key to an existing 2-3-4 node. If that node had 1 key, the red leaf hangs from a black parent: nothing to fix. If it had 2 keys (black node with one red child) and the new key lands under the red child, we get a red-red pair with a black uncle: cases 2 and 3 rotate so that the middle of the three keys becomes the black node with two red children, a legal 3-key node. If it already had 3 keys (black node with two red children, i.e. a red uncle), it overflows: case 1 recolours, making the old middle key red, which is the 2-3-4 split that pushes the middle key into the parent node; the parent may overflow in turn, which is why case 1 repeats upward. Colouring the root black when the split reaches the top is the 2-3-4 tree growing a new root.' }],
        rubric: ['Describes grouping a black node with its red children into one multi-key node.', 'Links rule 4 to the 3-key limit and rule 5 to equal leaf depth.', 'Explains cases 2 and 3 as re-arranging a node that now has 3 keys.', 'Explains case 1 as a split moving a key up, and the root recolouring.'] },
    ],
    codingExercises: [
      { id: 'ex-validate',
        prompt: [{ t: 'p', text: 'Write `is_red_black(t)` for trees in the tuple format `(key, color, left, right)` (`None` is a NIL): return `True` exactly when the tree is a BST with distinct keys and satisfies all red-black rules (black root, no red node with a red child, equal black counts on all root-to-NIL paths).' }],
        starterCode: `def is_red_black(t):
    pass`,
        solution: `def is_red_black(t):
    if t is not None and t[1] == "R":
        return False

    def go(node, lo, hi):                    # black height, or None if invalid
        if node is None:
            return 0
        key, color, left, right = node
        if not lo < key < hi:
            return None
        if color == "R" and any(c is not None and c[1] == "R" for c in (left, right)):
            return None
        bl = go(left, lo, key)
        br = go(right, key, hi)
        if bl is None or br is None or bl != br:
            return None
        return bl + (color == "B")

    return go(t, float("-inf"), float("inf")) is not None`,
        tests: [
          { input: `is_red_black(${TUPLE_GOOD})`, expected: 'True' },
          { input: 'is_red_black((2, "B", (1, "B", None, None), None))', expected: 'False' },
          { input: 'is_red_black((2, "B", (3, "R", None, None), None))', expected: 'False' },
          { input: 'is_red_black((3, "B", (2, "R", (1, "R", None, None), None), None))', expected: 'False' },
          { input: 'is_red_black(None)', expected: 'True' },
          { input: 'is_red_black((2, "B", (1, "R", None, None), (3, "R", None, None)))', expected: 'True' },
        ] },
      { id: 'ex-llrb-rotate',
        prompt: [{ t: 'p', text: 'Write the LLRB `rotate_left(h)` for the given `Node`: lift `h.right` above `h`, give it `h`\'s colour, make `h` red, and return the new top. Assume `h.right` exists.' }],
        starterCode: `${LLRB}
def rotate_left(h):
    pass`,
        solution: `${LLRB}
def rotate_left(h):
    x = h.right
    h.right = x.left
    x.left = h
    x.red = h.red
    h.red = True
    return x`,
        tests: [
          { input: '(lambda h: (h.key, h.red, h.left.key, h.left.red))(rotate_left((lambda a, b: (setattr(a, "red", False), setattr(a, "right", b), a)[-1])(Node(1), Node(2))))', expected: '(2, False, 1, True)' },
          { input: '(lambda h: (h.key, h.left.key, h.left.right.key))(rotate_left((lambda a, b, c: (setattr(b, "left", c), setattr(a, "right", b), a)[-1])(Node(1), Node(3), Node(2))))', expected: '(3, 1, 2)' },
        ] },
      { id: 'ex-levels',
        prompt: [{ t: 'p', text: 'Write `levels_23(root)` for an LLRB (the given `Node`): return the keys of the 2-3 tree it encodes, level by level, each level in sorted order. A red node belongs to the same 2-3 node (and level) as its parent; a black node starts a new level below.' }],
        starterCode: `${LLRB}
def levels_23(root):
    pass`,
        solution: `${LLRB}
def levels_23(root):
    levels = []

    def go(node, level):
        if node is None:
            return
        if not node.red:
            level += 1                       # a black node starts a new 2-3 level
        while len(levels) <= level:
            levels.append([])
        go(node.left, level)
        levels[level].append(node.key)       # inorder keeps each level sorted
        go(node.right, level)

    go(root, -1)
    return levels

def put(root, key):                          # LLRB insert, for building tests
    def rot_l(h):
        x = h.right; h.right = x.left; x.left = h
        x.red, h.red = h.red, True
        return x
    def rot_r(h):
        x = h.left; h.left = x.right; x.right = h
        x.red, h.red = h.red, True
        return x
    def ins(h):
        if h is None:
            return Node(key)
        if key < h.key: h.left = ins(h.left)
        elif key > h.key: h.right = ins(h.right)
        if is_red(h.right) and not is_red(h.left): h = rot_l(h)
        if is_red(h.left) and is_red(h.left.left): h = rot_r(h)
        if is_red(h.left) and is_red(h.right):
            h.red, h.left.red, h.right.red = True, False, False
        return h
    root = ins(root)
    root.red = False
    return root`,
        tests: [
          { input: 'levels_23(llrb_from(range(1, 11)))', expected: '[[4], [2, 6, 8], [1, 3, 5, 7, 9, 10]]' },
          { input: 'levels_23(llrb_from([5, 3, 8, 1, 4]))', expected: '[[3, 5], [1, 4, 8]]' },
          { input: 'levels_23(None)', expected: '[]' },
          { input: 'levels_23(llrb_from([1, 2]))', expected: '[[1, 2]]' },
        ] },
    ],
    masteryChallenge: {
      id: 'red-black-trees/rb-delete', title: 'Implement classic red-black deletion', level: 'interview', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'You are given the classic red-black tree (sentinel `T.nil`, parent pointers, `rotate_left`, `rotate_right`) and a working `insert(T, key)`. Write `delete(T, key)`: remove the key if present (otherwise do nothing) and restore all red-black rules, with at most three rotations.' },
        { t: 'p', text: 'The tests build trees with `rb_from(keys)`, delete keys, and call `check_rb(T)` (order, colours, black heights, parent pointers) and `rb_keys(T)`.' },
      ],
      examples: [
        { input: 'rb_from([10, 5, 20, 15, 30, 25, 35, 1]), delete 1, then 5', output: 'a valid tree on 10, 15, 20, 25, 30, 35' },
        { input: 'rb_from([1]), delete 1', output: 'the empty tree (`T.root is T.nil`)' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$O(log n)$ per deletion'],
      hints: [
        'Write `transplant(T, u, v)` that hangs `v` where `u` was, setting `v.parent` even when `v` is the sentinel.',
        'Track the node $y$ that leaves its position and its original colour, and the node $x$ that moves into $y$\'s place. Only a black $y$ needs a fix.',
        'Fixup while $x$ is black and not the root, by the sibling $w$: red $w$ (rotate it up); black $w$ with black children (recolour $w$, move up); near child red (rotate at $w$); far child red (rotate at the parent, finish). Mirror for a right child. End by colouring $x$ black.',
      ],
      bruteForce: {
        idea: 'Rebuild the tree from scratch with the remaining keys, using the given `insert`, and move the new tree into `T`.',
        code: `${RB}
${RB_INSERT}
def delete(T, key):
    rest = [k for k in rb_keys(T) if k != key]
    new = RBTree()
    for k in rest:
        insert(new, k)
    T.nil, T.root = new.nil, new.root`,
        time: '$O(n log n)$ per deletion', space: '$O(n)$',
      },
      optimized: {
        idea: 'BST deletion with `transplant` (moving the successor node, which takes over $z$\'s colour); if the removed colour was black, the four-case double-black fixup.',
        code: `${RB}
${RB_INSERT}
def transplant(T, u, v):
    if u.parent is T.nil:
        T.root = v
    elif u is u.parent.left:
        u.parent.left = v
    else:
        u.parent.right = v
    v.parent = u.parent

def delete(T, key):
    z = T.root
    while z is not T.nil and z.key != key:
        z = z.left if key < z.key else z.right
    if z is T.nil:
        return
    y, y_color = z, z.color
    if z.left is T.nil:
        x = z.right
        transplant(T, z, z.right)
    elif z.right is T.nil:
        x = z.left
        transplant(T, z, z.left)
    else:
        y = z.right
        while y.left is not T.nil:
            y = y.left
        y_color = y.color
        x = y.right
        if y.parent is z:
            x.parent = y
        else:
            transplant(T, y, y.right)
            y.right = z.right
            y.right.parent = y
        transplant(T, z, y)
        y.left = z.left
        y.left.parent = y
        y.color = z.color
    if y_color == BLACK:
        delete_fixup(T, x)

def delete_fixup(T, x):
    while x is not T.root and x.color == BLACK:
        if x is x.parent.left:
            w = x.parent.right
            if w.color == RED:
                w.color = BLACK
                x.parent.color = RED
                rotate_left(T, x.parent)
                w = x.parent.right
            if w.left.color == BLACK and w.right.color == BLACK:
                w.color = RED
                x = x.parent
            else:
                if w.right.color == BLACK:
                    w.left.color = BLACK
                    w.color = RED
                    rotate_right(T, w)
                    w = x.parent.right
                w.color = x.parent.color
                x.parent.color = BLACK
                w.right.color = BLACK
                rotate_left(T, x.parent)
                x = T.root
        else:
            w = x.parent.left
            if w.color == RED:
                w.color = BLACK
                x.parent.color = RED
                rotate_right(T, x.parent)
                w = x.parent.left
            if w.right.color == BLACK and w.left.color == BLACK:
                w.color = RED
                x = x.parent
            else:
                if w.left.color == BLACK:
                    w.right.color = BLACK
                    w.color = RED
                    rotate_left(T, w)
                    w = x.parent.left
                w.color = x.parent.color
                x.parent.color = BLACK
                w.left.color = BLACK
                rotate_right(T, x.parent)
                x = T.root
    x.color = BLACK`,
        time: '$O(log n)$; at most 3 rotations', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Order.** The node moves are the BST deletion with the successor (proved in [Binary Search Trees](#binary-search-trees)), done by relinking nodes instead of copying keys; rotations preserve order; `transplant` and the rotations maintain parent pointers.' },
        { t: 'p', text: '**Colours.** If the colour that disappeared was red, black counts are unchanged and no red-red pair or red root can arise. If it was black, give $x$ an extra black: counting it, rule 5 holds again, and the fixup keeps that invariant while moving or removing the extra black. Case 1 swaps the colours of the sibling and parent before rotating (no count changes) to get a black sibling. Case 2 removes one black from both sides of the parent by colouring $w$ red and moves the extra black to the parent. Case 3 rotates within the sibling\'s subtree with a colour swap (no count changes). Case 4 recolours and rotates so that $x$\'s side gains a black node while $w$\'s side keeps its count: the extra black is gone and the loop ends.' },
        { t: 'p', text: '**Cost.** Only case 2 repeats, moving $x$ up one level without rotating, so there are $O(log n)$ iterations and at most three rotations (case 1, then 3, then 4; after case 1, case 2 ends immediately because the parent is red).' },
      ],
      tests: [
        { input: '(lambda t: [delete(t, k) for k in [1, 5]] and (check_rb(t) >= 1, rb_keys(t)))(rb_from([10, 5, 20, 15, 30, 25, 35, 1]))', expected: '(True, [10, 15, 20, 25, 30, 35])' },
        { input: '(lambda t: (delete(t, 1), t.root is t.nil)[-1])(rb_from([1]))', expected: 'True' },
        { input: '(lambda t: (delete(t, 42), check_rb(t), rb_keys(t))[1:])(rb_from([2, 1, 3]))', expected: '(1, [1, 2, 3])' },
        { input: '(lambda t: [delete(t, k) for k in range(0, 200, 2)] and (check_rb(t) >= 1, rb_keys(t) == list(range(1, 200, 2))))(rb_from(range(200)))', expected: '(True, True)' },
        { input: '(lambda t: [delete(t, k) for k in [(j * 53) % 300 for j in range(300)]] and t.root is t.nil)(rb_from([(k * 101) % 300 for k in range(300)]))', expected: 'True' },
        { input: '(lambda t: [delete(t, k) for k in [4, 8, 1]] and (check_rb(t) >= 1, rb_keys(t)))(rb_from(range(1, 9)))', expected: '(True, [2, 3, 5, 6, 7])' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Red-black tree:** a BST with a colour bit per node. Rules: root black; NIL leaves black; no red node has a red child; every path from a node down to a NIL has the same number of black nodes (its black height).',
      '**Height:** a subtree of black height $b$ has at least $2ᵇ − 1$ keys and at least half of every path is black, so $h ≤ 2 log₂(n + 1) − 1$. No path is more than twice as long as another.',
      '**2-3-4 view:** a black node plus its red children is one node with 1–3 keys; equal black height means all 2-3-4 leaves at one depth. LLRB (red links lean left) is the same idea for 2-3 trees.',
      '**Insert:** BST insert a red node; while its parent is red: red uncle → recolour and move up (a split); black uncle → rotate an inner grandchild outward, then recolour and rotate at the grandparent. Root black at the end. ≤ 2 rotations.',
      '**Delete:** BST delete by moving nodes; if a black node left its position, fix the "extra black" by the sibling: red sibling (rotate), black sibling with black children (recolour, move up), near child red (rotate at sibling), far child red (rotate at parent, done). ≤ 3 rotations.',
      '**LLRB insert** is three local rules on the way up: rotate a right red left; rotate two left reds right; flip two red children.',
      '**Compared with AVL:** taller in the worst case ($2$ vs $1.44$ times $log₂ n$; 36 vs 19 for $10⁶$ sorted keys), but $O(1)$ rotations per update. Used by Java `TreeMap`, C++ `std::map`, the Linux kernel.',
      'In interviews: know the rules, the bound and the library uses; use the library map rather than implementing one.',
    ],
    complexity: [
      { operation: 'search / floor / successor', worst: '$O(log n)$', why: 'BST walk; height $≤ 2 log₂(n + 1) − 1$.' },
      { operation: 'insert', worst: '$O(log n)$, ≤ 2 rotations', why: 'Recolouring climbs; rotations only in the last step.' },
      { operation: 'delete', worst: '$O(log n)$, ≤ 3 rotations', why: 'Only the non-rotating case repeats.' },
      { operation: 'check rules', worst: '$Θ(n)$', why: 'Black heights bottom-up.' },
    ],
    templates: [
      { id: 'tpl-llrb', title: 'LLRB insert', code: `def insert(h, key):
    if h is None:
        return Node(key)                     # red
    if key < h.key:
        h.left = insert(h.left, key)
    elif key > h.key:
        h.right = insert(h.right, key)
    if is_red(h.right) and not is_red(h.left):
        h = rotate_left(h)
    if is_red(h.left) and is_red(h.left.left):
        h = rotate_right(h)
    if is_red(h.left) and is_red(h.right):
        flip_colors(h)
    return h                                 # caller colours the root black` },
      { id: 'tpl-fixup', title: 'Classic insert fixup (parent is a left child)', code: `while z.parent.color == RED:
    g = z.parent.parent
    uncle = g.right
    if uncle.color == RED:                   # case 1
        z.parent.color = uncle.color = BLACK
        g.color = RED
        z = g
    else:
        if z is z.parent.right:              # case 2
            z = z.parent
            rotate_left(T, z)
        z.parent.color = BLACK               # case 3
        g.color = RED
        rotate_right(T, g)
T.root.color = BLACK` },
      { id: 'tpl-check', title: 'Black height check', code: `def bh(node):
    if node is None:
        return 0
    l, r = bh(node.left), bh(node.right)
    assert l == r
    return l + (not node.red)` },
    ],
  },

  flashcards: [
    { id: 'fc-rules', front: 'The red-black rules?', back: 'Red or black; root black; NIL black; red nodes have black children; equal black count on every path from a node to a NIL.' },
    { id: 'fc-bh', front: 'Black height?', back: 'The number of black nodes on any path from a node down to a NIL (here counting the node, not the NIL).' },
    { id: 'fc-lemma', front: 'Keys in a subtree of black height b?', back: 'At least $2ᵇ − 1$.' },
    { id: 'fc-bound', front: 'Red-black height bound?', back: '$h ≤ 2 log₂(n + 1) − 1$; no path more than twice another.' },
    { id: 'fc-234', front: 'Red-black ↔ 2-3-4 tree?', back: 'A black node with its red children is one 2-3-4 node (1–3 keys); black height = 2-3-4 depth.' },
    { id: 'fc-new-red', front: 'Colour of a new node, and why?', back: 'Red: it keeps every black count, so only a local red-red violation can appear.' },
    { id: 'fc-case1', front: 'Insert fixup with a red uncle?', back: 'Parent and uncle black, grandparent red, continue from the grandparent (a 2-3-4 split).' },
    { id: 'fc-case23', front: 'Insert fixup with a black uncle?', back: 'Inner grandchild: rotate at parent first. Then recolour parent black, grandparent red, rotate at grandparent. Done.' },
    { id: 'fc-rotations', front: 'Rotations per red-black insert / delete?', back: 'At most 2 / at most 3.' },
    { id: 'fc-delete', front: 'When does red-black deletion need a fixup?', back: 'When the node that left its position was black: its paths are one black short ("extra black" on x).' },
    { id: 'fc-llrb', front: 'LLRB insertion rules?', back: 'Right red, left black: rotate left. Two left reds: rotate right. Two red children: flip colours.' },
    { id: 'fc-vs-avl', front: 'Red-black versus AVL?', back: 'Red-black: taller ($2 log n$), $O(1)$ rotations per update, used by libraries. AVL: shorter ($1.44 log n$), faster lookups.' },
    { id: 'fc-where', front: 'Where are red-black trees used?', back: 'Java `TreeMap`/`TreeSet`, C++ `std::map`/`std::set`, Linux kernel `rbtree`, large Java `HashMap` buckets.' },
  ],
};
