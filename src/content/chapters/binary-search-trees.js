// Chapter 23 · Binary Search Trees. Data only (schema v1): no functions, no markup.
import { TREE } from '../snippets.js';

// The running example: 8(3(1, 6(4, 7)), 10(·, 14(13, ·))).
const B = (highlight, drop = []) => ({ kind: 'tree', root: 'n8', highlight, nodes: [
  { id: 'n8', label: '8', children: ['n3', 'n10'] },
  { id: 'n3', label: '3', children: ['n1', 'n6'] },
  { id: 'n1', label: '1' },
  { id: 'n6', label: '6', children: ['n4', 'n7'] },
  { id: 'n4', label: '4' },
  { id: 'n7', label: '7' },
  { id: 'n10', label: '10', children: [null, 'n14'] },
  { id: 'n14', label: '14', children: ['n13', null] },
  { id: 'n13', label: '13' },
].filter((n) => !drop.includes(n.id))
  .map((n) => (n.children ? { ...n, children: n.children.map((k) => (drop.includes(k) ? null : k)) } : n)) });

// The running example built by insertion, for listings.
const B_BUILD = `root = None
for k in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, k)`;

export default {
  schemaVersion: 1,
  id: 'binary-search-trees',

  // A — objectives
  objectives: [
    'State the binary-search-tree invariant precisely (every key in the left subtree is smaller, every key in the right subtree is larger) and prove that it holds exactly when the inorder traversal is strictly increasing.',
    'Implement search, insert and delete, including the two-children case of deletion, and prove that each operation preserves the invariant.',
    'Answer ordered queries that a hash table cannot: minimum and maximum, floor and ceiling, successor, range queries and the k-th smallest key.',
    'Explain why every operation costs $O(h)$, why $h$ is $O(log n)$ on average for random insertion orders but $n − 1$ for sorted ones, and what that means for choosing a structure.',
    'Validate a BST correctly with value bounds (and show why comparing each node only with its children fails), and build a balanced BST from sorted data in $O(n)$.',
    'Compare a BST with a sorted array and a hash table, and know what Python offers instead of a built-in tree map.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'tree-traversals': 'You need inorder traversal (recursive and iterative, with an explicit stack), the idea of passing information down as parameters (here: the allowed range of keys) or up as return values, and the `TreeNode` / `build` / `to_list` helpers.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A sorted array answers "is 42 here?" in $O(log n)$ by binary search, but inserting 42 costs $O(n)$, because everything after it shifts. A hash table inserts in $O(1)$ on average, but cannot say what the smallest key is, or which keys lie between 40 and 50, without looking at all of them. Many programs need both: a leaderboard, a calendar of bookings, an order book of prices, a database index.' },
    { t: 'p', text: 'A **binary search tree** (BST) keeps keys in order the way a sorted array does, but stores them in linked nodes so that inserting and deleting do not shift anything. Each node splits the remaining keys into "smaller" (to the left) and "larger" (to the right), so a search follows one path from the root, discarding a whole subtree at every step, exactly like binary search discards half of an array.' },
    { t: 'p', text: 'The catch is the shape. A BST is only as fast as it is short, and the shape depends on the order the keys arrived in. This chapter builds the operations, proves them correct, and measures exactly how the shape can go wrong, which motivates [Balanced Trees and AVL Rotations](#avl-trees).' },
    { t: 'predict', prompt: 'Insert 1, 2, 3, 4, 5 in that order into an empty BST (each new key goes left if smaller, right if larger, starting from the root). What is the height of the result, in edges?', accept: ['4'], numeric: true, placeholder: 'a number', explain: '**4.** Every new key is larger than everything before it, so it always goes right: the tree is a chain 1 → 2 → 3 → 4 → 5 with height $n − 1 = 4$. Searching it is a linear scan. Inserting the same keys in the order 3, 1, 4, 2, 5 gives height 2.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'invariant', title: 'The ordering invariant', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **binary search tree** is a binary tree whose nodes hold keys from an ordered set (numbers, strings, anything that supports `<`) such that, **for every node** $x$:' },
        { t: 'list', items: [
          'every key in $x$\'s **left subtree** is **less than** $x$\'s key, and',
          'every key in $x$\'s **right subtree** is **greater than** $x$\'s key.',
        ] },
        { t: 'figure', diagram: B(), caption: 'The running example. Every key left of 8 (1, 3, 4, 6, 7) is smaller than 8; every key to its right (10, 13, 14) is larger. The same holds at every node: left of 6 is 4, right of 6 is 7.' },
        { t: 'callout', tone: 'warning', title: 'The whole subtree, not just the child', blocks: [
          { t: 'p', text: 'The rule is about **all** descendants on each side. The tree 5(4, 6(3, 7)) satisfies "left child < node < right child" at every node, yet it is not a BST: 3 is in 5\'s right subtree but smaller than 5. A search for 3 compares it with 5, goes left to 4, and reports 3 missing although it is in the tree. Worked example 3 shows the correct validator.' },
        ] },
        { t: 'p', text: '**Duplicates.** This chapter keeps keys **distinct**: inserting an existing key does nothing (a set), or updates its value (a map). If duplicates must be kept, either store a count in the node, or fix a convention such as "equal keys go right" (left $<$, right $≥$) and apply it everywhere, including in search and validation.' },
        { t: 'callout', tone: 'proof', title: 'A binary tree is a BST exactly when its inorder is strictly increasing', blocks: [
          { t: 'p', text: '**BST ⟹ sorted inorder**, by structural induction. The inorder of a tree with root $x$ is (inorder of the left subtree) $x$ (inorder of the right subtree). By the hypothesis both parts are increasing; every key in the first part is less than $x$, and every key in the last part is greater than $x$, so the whole sequence is increasing.' },
          { t: 'p', text: '**Sorted inorder ⟹ BST.** The keys of $x$\'s left subtree appear in the inorder exactly in the block right before $x$, and the keys of its right subtree in the block right after it. If the whole sequence is increasing, everything before $x$ is less than $x$ and everything after is greater, so the invariant holds at $x$, and $x$ was arbitrary. ∎' },
          { t: 'p', text: 'Two consequences: an inorder traversal of a BST lists its keys **in sorted order** in $O(n)$, and checking that the inorder is increasing is a correct way to validate a BST.' },
        ] },
        { t: 'p', text: '**How many BSTs hold the keys 1 … n?** The root can be any key $k$; then the left subtree is a BST on $1 … k − 1$ and the right one on $k + 1 … n$, chosen independently. That is the same recurrence as the number of binary-tree shapes: the Catalan numbers 1, 1, 2, 5, 14, 42 ([Trees and Binary Trees](#trees)). In fact each shape can be labelled with $1 … n$ as a BST in exactly one way: by inorder.' },
      ],
    },
    {
      id: 'search', title: 'Search: one path from the root', label: 'essential',
      blocks: [
        { t: 'p', text: 'To find key $k$: start at the root. If the node\'s key equals $k$, done. If $k$ is smaller, the invariant says $k$ can only be in the left subtree, so go left; if larger, go right. If you step onto `None`, $k$ is not in the tree.' },
        { t: 'callout', tone: 'proof', title: 'Search is correct', blocks: [
          { t: 'p', text: '**Invariant:** if $k$ is anywhere in the tree, it is in the subtree rooted at the current node. It holds at the root. If $k$ is less than the current key, every key in the right subtree is greater than the current key, hence greater than $k$, so $k$ is not there (nor at the current node); if $k$ is in the tree, it is in the left subtree. The other direction is symmetric. Each step moves one level down, so the loop ends after at most $h + 1$ steps, either at $k$ or at an empty subtree, which by the invariant means $k$ is absent. ∎' },
        ] },
        { t: 'p', text: 'The search visits one node per level: $O(h)$ time. The iterative version needs $O(1)$ extra space; the recursive version needs $O(h)$ stack, for no benefit, so search is usually written as a loop.' },
        { t: 'figure', diagram: B(['n8', 'n3', 'n6', 'n4']), caption: 'Searching for 4: 4 < 8 go left; 4 > 3 go right; 4 < 6 go left; found. Four comparisons, and the subtrees at 10, 1 and 7 were never touched.' },
      ],
    },
    {
      id: 'insert', title: 'Insert: search, then attach', label: 'essential',
      blocks: [
        { t: 'p', text: 'To insert $k$, search for it. If it is found, the key is already present (do nothing, or update the stored value). Otherwise the search ends at an empty child slot, and that is exactly where $k$ belongs: attach a new leaf there.' },
        { t: 'callout', tone: 'proof', title: 'Insert preserves the invariant', blocks: [
          { t: 'p', text: 'The new leaf is placed under the path the search followed. At every node $a$ on that path, the search went left if $k < a$ and right if $k > a$, so $k$ ends up in $a$\'s left subtree exactly when it is smaller than $a$: the invariant holds at every ancestor. Nodes off the path have unchanged subtrees, and a leaf has no subtrees to check. ∎' },
        ] },
        { t: 'p', text: 'Insertion never moves existing nodes, so the **shape depends on the insertion order**. The first key becomes the root forever. Inserting 8, 3, 10, 1, 6, 14, 4, 7, 13 gives the running example (height 3). Inserting the same nine keys in sorted order gives a chain of height 8.' },
        { t: 'figure', diagram: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '1', children: [null, 'b'] },
          { id: 'b', label: '3', children: [null, 'c'] },
          { id: 'c', label: '4', children: [null, 'd'] },
          { id: 'd', label: '6', children: [null, 'e'] },
          { id: 'e', label: '7' },
        ] }, caption: 'Inserting 1, 3, 4, 6, 7 in increasing order: every key goes right of every earlier key. A valid BST, and a linked list in disguise.' },
      ],
    },
    {
      id: 'delete', title: 'Delete: three cases', label: 'essential',
      blocks: [
        { t: 'p', text: 'Deletion is the subtle operation. Find the node $z$ holding the key, then:' },
        { t: 'list', ordered: true, items: [
          '**$z$ is a leaf:** remove it (its parent\'s pointer becomes `None`).',
          '**$z$ has one child:** splice it out: its parent points directly at $z$\'s only child.',
          '**$z$ has two children:** find its **inorder successor** $s$, the smallest key in $z$\'s right subtree (go right once, then left as far as possible). Copy $s$\'s key into $z$, then delete $s$ from the right subtree. $s$ has no left child (otherwise that child would be smaller and still in the right subtree), so deleting it is case 1 or case 2.',
        ] },
        { t: 'figure', diagram: { kind: 'tree', root: 'n8', highlight: ['n4'], nodes: [
          { id: 'n8', label: '8', children: ['n4', 'n10'] },
          { id: 'n4', label: '4', children: ['n1', 'n6'] },
          { id: 'n1', label: '1' },
          { id: 'n6', label: '6', children: [null, 'n7'] },
          { id: 'n7', label: '7' },
          { id: 'n10', label: '10', children: [null, 'n14'] },
          { id: 'n14', label: '14', children: ['n13', null] },
          { id: 'n13', label: '13' },
        ] }, caption: 'Deleting 3 from the running example: it has two children, so its successor 4 (the smallest key right of 3) replaces it, and the old node 4, a leaf, is removed.' },
        { t: 'callout', tone: 'proof', title: 'Deletion preserves the invariant', blocks: [
          { t: 'p', text: '**Cases 1 and 2.** Removing a leaf removes a key from some subtrees and changes no comparisons. Splicing out $z$ moves $z$\'s child subtree $C$ up one level, into the position $z$ held. For any ancestor $a$, $C$ was inside $a$\'s left (or right) subtree before and still is, so all its keys are still on the correct side of $a$. Inside $C$ nothing changes.' },
          { t: 'p', text: '**Case 3.** Let $s$ be the minimum of $z$\'s right subtree $R$. After the copy, $z$ holds $s$\'s key. **Left side:** every key in $z$\'s left subtree is less than $z$\'s old key, which is less than $s$ (since $s$ is in $R$): so it is less than the new key. **Right side:** every remaining key in $R$ is greater than $s$, because $s$ was the minimum of $R$ and keys are distinct. **Ancestors:** $s$ was in the same subtree of every ancestor of $z$ as $z$ was ($R$ lies inside $z$\'s subtree), so moving its key to $z$\'s position keeps it on the correct side of each ancestor. Finally removing $s$ from $R$ is case 1 or 2, already shown safe. ∎' },
        ] },
        { t: 'callout', tone: 'note', title: 'Copying keys versus moving nodes', blocks: [
          { t: 'p', text: 'Copying the successor\'s key (and value) into $z$ is the simplest implementation and is what interview solutions do. If other code holds references to particular nodes, or nodes carry large satellite data, it is better to relink the successor **node** into $z$\'s place instead, so that no surviving node changes its contents. Using the inorder **predecessor** (the maximum of the left subtree) is equally correct.' },
        ] },
        { t: 'p', text: 'Every case walks one path (to $z$, then to $s$) and changes $O(1)$ pointers: $O(h)$ time.' },
      ],
    },
    {
      id: 'ordered', title: 'Ordered queries: what a hash table cannot do', label: 'essential',
      blocks: [
        { t: 'p', text: 'Because the keys are ordered along the tree, questions about order also cost $O(h)$ instead of $O(n)$:' },
        { t: 'table', head: ['Query', 'How', 'Cost'], rows: [
          ['minimum / maximum', 'go left (right) until there is no further child', '$O(h)$'],
          ['**floor**(x): largest key ≤ x', 'walk down; whenever a key ≤ x, remember it and go right (a larger candidate may exist); otherwise go left', '$O(h)$'],
          ['**ceiling**(x): smallest key ≥ x', 'the mirror image of floor', '$O(h)$'],
          ['**successor** of a key in the tree', 'if it has a right subtree: that subtree\'s minimum; otherwise the nearest ancestor of which it is in the **left** subtree (the last place the search went left)', '$O(h)$'],
          ['all keys in $[lo, hi]$', 'inorder traversal that skips a left subtree when the key is $< lo$ and a right subtree when the key is $> hi$', '$O(h + k)$ for $k$ results'],
          ['$k$-th smallest', 'iterative inorder, stopping after $k$ visits; or store subtree sizes in the nodes ([Advanced] section below)', '$O(h + k)$, or $O(h)$ with sizes'],
        ] },
        { t: 'callout', tone: 'proof', title: 'Why floor walks right after a hit', blocks: [
          { t: 'p', text: '**Invariant:** the answer is either the best candidate remembered so far or a key in the current subtree. If the current key $c ≤ x$, then $c$ is a candidate, and everything in the left subtree is smaller than $c$, so it cannot beat $c$: only the right subtree can hold a better (larger, still ≤ x) key. If $c > x$, then $c$ and its entire right subtree exceed $x$: only the left subtree can hold candidates. When the walk reaches `None`, the remembered candidate is the answer (or there is none). ∎' },
        ] },
        { t: 'p', text: 'This is the reason to choose a BST over a hash table: "the nearest booking after 14:00", "all prices between 100 and 120", "the 10th-best score" are all $O(log n)$-ish in a balanced BST and $O(n)$ in a hash table.' },
      ],
    },
    {
      id: 'height', title: 'Everything is O(h): how tall does a BST get?', label: 'essential',
      blocks: [
        { t: 'p', text: 'Search, insert, delete, min, max, floor, ceiling and successor all walk one root-to-leaf path, so they all cost $Θ(h)$ in the worst case for that tree. Everything therefore depends on the height, and the height depends on the insertion order:' },
        { t: 'table', head: ['Insertion order ($n$ keys)', 'Height', 'Search cost'], rows: [
          ['sorted (or reverse sorted)', '$n − 1$: a chain', '$Θ(n)$'],
          ['"middle first", recursively (listing 5)', '$⌊log₂ n⌋$: the minimum', '$Θ(log n)$'],
          ['uniformly random order', '$O(log n)$ expected; average node depth ≈ $2 ln n ≈ 1.39 log₂ n$', '$O(log n)$ expected'],
        ] },
        { t: 'p', text: '**Why random order gives logarithmic depth (sketch).** The root is equally likely to be any of the $n$ keys, so on average it splits them into two parts of comparable size, just as a random pivot splits an array in quicksort. In fact a BST built by random insertions makes exactly the comparisons quicksort makes with the same keys as pivots, so the total depth of all nodes equals quicksort\'s comparison count: about $2n ln n$, giving an average depth of about $2 ln n$. The expected **height** is also $O(log n)$ (asymptotically about $4.31 ln n$), a deeper result.' },
        { t: 'p', text: '**Measured** on CPython 3.13 with distinct random keys: average depth 10.6, 15.8, 20.3 and 24.5 for $n = 10³, 10⁴, 10⁵, 10⁶$ (theory: $2 ln n − 2.85$ gives 11.0, 15.6, 20.2, 24.8), and height 21, 29, 41 and 51 (the minimum possible for $10⁶$ keys is 19). Inserting 5,000 keys in sorted order took **1.54 s** and produced height 4,999; the same keys shuffled took **0.012 s**, height 26.' },
        { t: 'callout', tone: 'warning', title: 'Real input is rarely random', blocks: [
          { t: 'p', text: 'Timestamps, auto-increment IDs and sorted files all arrive in order, which is exactly the worst case. A plain BST is therefore not used in production. **Self-balancing** BSTs (AVL trees, red-black trees) do a little extra work on each insert and delete to keep the height $O(log n)$ in the **worst** case ([Balanced Trees and AVL Rotations](#avl-trees), [Red-Black Trees](#red-black-trees)). Everything in this chapter still applies to them: they are BSTs with an extra rule about shape.' },
        ] },
      ],
    },
    {
      id: 'compare', title: 'BST, sorted array or hash table?', label: 'essential',
      blocks: [
        { t: 'table', head: ['Operation', 'Sorted array', 'Hash table', 'Balanced BST', 'Plain BST (worst)'], rows: [
          ['search', '$O(log n)$', '$O(1)$ average', '$O(log n)$', '$O(n)$'],
          ['insert / delete', '$O(n)$ (shifting)', '$O(1)$ average', '$O(log n)$', '$O(n)$'],
          ['min / max', '$O(1)$', '$O(n)$', '$O(log n)$', '$O(n)$'],
          ['floor, ceiling, successor', '$O(log n)$', '$O(n)$', '$O(log n)$', '$O(n)$'],
          ['all keys in sorted order', '$O(n)$', '$O(n log n)$ (sort first)', '$O(n)$', '$O(n)$'],
          ['keys in $[lo, hi]$', '$O(log n + k)$', '$O(n)$', '$O(log n + k)$', '$O(n)$'],
          ['memory per key', 'one slot', 'a slot plus spare capacity', 'a node (≈ 56 bytes in Python)', 'a node'],
        ], caption: 'Pick a hash table when you only need lookup by exact key; a sorted array when the data rarely changes; a balanced BST when keys change often **and** you need order.' },
        { t: 'p', text: '**Python has no built-in tree map.** `dict` and `set` are hash tables. For ordered data, the usual tools are `bisect` on a sorted list (fast lookups, $O(n)$ inserts, but the shifting is a fast memory move, so it is practical up to around $10⁵$–$10⁶$ keys) and the third-party `sortedcontainers.SortedList` (a list of sorted lists, $O(log n)$-ish in practice). Interview code usually writes its own `TreeNode`. For scale, $10⁵$ lookups among $10⁶$ random keys took 1.47 s in a Python BST, 0.40 s with `bisect` on a sorted list, and 0.056 s in a `set`: pointer chasing through Python objects is slow, and that is a constant factor the $O(log n)$ hides.' },
      ],
    },
    {
      id: 'augment', title: 'Augmenting nodes: rank and select in O(h)', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Store in every node the **size** of its subtree. Insert and delete already walk the path to the changed node; updating the size of each node on that path keeps the field correct at $O(1)$ extra cost per step. Then:' },
        { t: 'list', items: [
          '**select(k)**, the $k$-th smallest key (1-based): let $L$ be the size of the left subtree. If $k ≤ L$, recurse left; if $k = L + 1$, it is this node; otherwise look for the $(k − L − 1)$-th smallest on the right.',
          '**rank(x)**, the number of keys less than $x$: walk down as in search, adding $L + 1$ every time you go right.',
        ] },
        { t: 'p', text: 'Both are $O(h)$, so $O(log n)$ in a balanced tree. This **augmentation** idea (store a summary of the subtree, maintain it along the modified path) also gives interval trees and the order-statistic trees behind "count of smaller numbers after self". Listing 6 implements size-augmented insert and select.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'bst', caption: 'Search, insert, delete and inorder on a tree you build yourself. Before each step, predict which way the walk goes. In *Delete*, try the root (two children), and enter keys in sorted order to see the tree turn into a chain.' },
    { diagram: B(), caption: 'The running example, built by inserting 8, 3, 10, 1, 6, 14, 4, 7, 13. Its inorder 1 3 4 6 7 8 10 13 14 is sorted.' },
    { diagram: B(['n8', 'n10', 'n14', 'n13']), caption: 'Searching for 13 (or inserting 12, which would become the left child of 13): every step discards one subtree. The path is the whole cost: $O(h)$.' },
    { diagram: B(['n6'], ['n4']), caption: 'After deleting 4 (a leaf), 6 has only a right child, 7. Deleting 6 next would splice 7 into 6\'s place as 3\'s right child.' },
    { diagram: { kind: 'tree', root: 'a', nodes: [
      { id: 'a', label: '4', children: ['b', 'c'] },
      { id: 'b', label: '2', children: ['d', 'e'] },
      { id: 'c', label: '6', children: ['f', 'g'] },
      { id: 'd', label: '1' }, { id: 'e', label: '3' }, { id: 'f', label: '5' }, { id: 'g', label: '7' },
    ] }, caption: 'The keys 1 to 7 built "middle first" from a sorted array (listing 5): height 2, the minimum. The same keys inserted in sorted order give height 6.' },
  ],

  // F — code
  code: [
    {
      id: 'search-insert', title: 'Search and insert',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def search(root, key):
    """The node holding key, or None. Iterative: O(h) time, O(1) space."""
    node = root
    while node is not None and node.val != key:
        node = node.left if key < node.val else node.right
    return node

def insert(root, key):
    """Insert key (ignored if present). Returns the root, which is new if the tree was empty."""
    if root is None:
        return TreeNode(key)
    if key < root.val:
        root.left = insert(root.left, key)
    elif key > root.val:
        root.right = insert(root.right, key)
    return root                          # equal: already present, nothing to do

def insert_iter(root, key):
    new = TreeNode(key)
    if root is None:
        return new
    node = root
    while True:
        if key == node.val:
            return root
        if key < node.val:
            if node.left is None:
                node.left = new
                return root
            node = node.left
        else:
            if node.right is None:
                node.right = new
                return root
            node = node.right

${B_BUILD}
print(search(root, 6).val, search(root, 5))                  # 6 None
print(search(root, 13) is search(insert_iter(root, 13), 13))  # True: no duplicate`,
      walkthrough: [
        { lines: [5, 10], text: '**Search.** The loop stops at the key or at `None`. At each node the invariant says the key can only be on one side, so one comparison decides the direction. No recursion is needed, so the extra space is $O(1)$.' },
        { lines: [12, 15], text: '**Recursive insert** returns the root of the subtree after insertion. An empty subtree becomes a new leaf: that is how the new node gets attached, through the assignment in the caller.' },
        { lines: [16, 20], text: 'Smaller keys go into the left subtree and larger into the right; the assignment `root.left = insert(root.left, key)` reconnects the (possibly new) subtree. An equal key falls through: the tree is a set, so nothing changes.' },
        { lines: [22, 38], text: '**Iterative insert** walks down with the same comparisons and attaches the new node at the first empty slot on the side it needs. It avoids recursion depth limits on tall trees. The caller must still use the returned root, because an empty tree gets a new one.' },
        { lines: [41, 45], text: 'Inserting 8, 3, 10, 1, 6, 14, 4, 7, 13 builds the running example. `search(root, 5)` walks 8 → 3 → 6 → 4 and steps off the tree to the right of 4: `None`.' },
      ],
      tests: [
        { input: 'search(root, 6).val', expected: '6' },
        { input: 'search(root, 5) is None', expected: 'True' },
        { input: 'search(None, 1) is None', expected: 'True' },
        { input: '(lambda r: (r.val, r.left.val, r.right.val))(insert(insert(insert(None, 2), 1), 3))', expected: '(2, 1, 3)' },
        { input: 'search(insert_iter(root, 5), 5).val', expected: '5' },
      ],
    },
    {
      id: 'delete', title: 'Delete, with the two-children case',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def insert(root, key):
    if root is None:
        return TreeNode(key)
    if key < root.val:
        root.left = insert(root.left, key)
    elif key > root.val:
        root.right = insert(root.right, key)
    return root

def inorder(root):
    return inorder(root.left) + [root.val] + inorder(root.right) if root else []

def delete(root, key):
    """Remove key if present. Returns the new root of this subtree."""
    if root is None:
        return None                          # key not in the tree
    if key < root.val:
        root.left = delete(root.left, key)
    elif key > root.val:
        root.right = delete(root.right, key)
    else:                                    # root holds the key
        if root.left is None:
            return root.right                # leaf or right child only
        if root.right is None:
            return root.left                 # left child only
        succ = root.right                    # two children: find the successor,
        while succ.left is not None:         # the smallest key on the right
            succ = succ.left
        root.val = succ.val                  # copy it up
        root.right = delete(root.right, succ.val)   # and remove it below
    return root

${B_BUILD}
for k in [13, 14, 3, 8, 99]:
    root = delete(root, k)
    print(k, inorder(root), "root", root.val)`,
      walkthrough: [
        { lines: [14, 15], text: 'A compact inorder for printing small trees. (Its list concatenation is fine for a demo; [Tree Traversals](#tree-traversals) explains why it is quadratic on chains.)' },
        { lines: [17, 24], text: 'First search for the key, recursively, so that each call can return the new root of its subtree and the parent reconnects it with `root.left = …` or `root.right = …`. A missing key reaches `None` and changes nothing.' },
        { lines: [25, 29], text: '**Cases 1 and 2.** With no left child, the right child (possibly `None`, for a leaf) takes this node\'s place; with no right child, the left child does. Returning it makes the parent point past the deleted node.' },
        { lines: [30, 32], text: '**Case 3: two children.** The successor is the leftmost node of the right subtree. It exists (the right subtree is non-empty) and has no left child.' },
        { lines: [33, 34], text: 'Copy the successor\'s key into this node, then delete that key from the right subtree. That recursive call finds the successor and removes it through case 1 or 2, so the recursion goes only one path deeper.' },
        { lines: [37, 42], text: 'Deleting 13 (a leaf), 14 (one child left after 13 is gone, so a leaf too), 3 (two children: successor 4), 8 (the root, two children: successor 10), and 99 (absent). The inorder stays sorted after every step: `[1, 4, 6, 7, 10]` at the end, with root 10.' },
      ],
      tests: [
        { input: 'inorder(root)', expected: '[1, 4, 6, 7, 10]' },
        { input: 'root.val', expected: '10' },
        { input: 'delete(None, 5) is None', expected: 'True' },
        { input: 'delete(TreeNode(5), 5) is None', expected: 'True' },
        { input: '(lambda r: inorder(delete(r, 2)))(insert(insert(insert(insert(None, 2), 1), 4), 3))', expected: '[1, 3, 4]' },
      ],
    },
    {
      id: 'validate', title: 'Validating a BST: bounds, and inorder',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def is_bst_wrong(node):
    """Checks only parent-child pairs. WRONG: see the test below."""
    if node is None:
        return True
    if node.left and node.left.val >= node.val:
        return False
    if node.right and node.right.val <= node.val:
        return False
    return is_bst_wrong(node.left) and is_bst_wrong(node.right)

def is_bst(node, lo=float("-inf"), hi=float("inf")):
    """Every key must lie strictly between lo and hi."""
    if node is None:
        return True
    if not (lo < node.val < hi):
        return False
    return (is_bst(node.left, lo, node.val)       # left: also below node.val
            and is_bst(node.right, node.val, hi)) # right: also above node.val

def is_bst_inorder(root):
    prev, stack, node = None, [], root
    while node or stack:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if prev is not None and node.val <= prev:
            return False                 # inorder must be strictly increasing
        prev = node.val
        node = node.right
    return True

t = TreeNode(5, TreeNode(4), TreeNode(6, TreeNode(3), TreeNode(7)))
print(is_bst_wrong(t), is_bst(t), is_bst_inorder(t))    # True False False`,
      walkthrough: [
        { lines: [5, 13], text: 'The tempting check compares each node with its own children only. It accepts the tree on line 37, where 3 sits in 5\'s right subtree.' },
        { lines: [15, 18], text: '**Bounds.** Each node is passed the open interval its key must lie in. The root may be anything ($−∞$ to $+∞$).' },
        { lines: [19, 22], text: 'Going left, the upper bound tightens to the current key (everything there must be smaller); going right, the lower bound rises to it. A node therefore inherits the constraints of **all** its ancestors, not just its parent: in the test, 3 gets the interval $(5, 6)$ and fails.' },
        { lines: [24, 35], text: '**Inorder.** By the theorem in section D, a binary tree is a BST exactly when its inorder is strictly increasing, so walk it iteratively and compare each key with the previous one. `prev is not None` (not `if prev`) matters: a previous key of 0 is falsy.' },
        { lines: [37, 38], text: 'Prints `True False False`. Both correct versions are $O(n)$ time; bounds uses $O(h)$ stack, and the inorder version can stop at the first violation.' },
      ],
      tests: [
        { input: 'is_bst_wrong(t), is_bst(t), is_bst_inorder(t)', expected: '(True, False, False)' },
        { input: 'is_bst(TreeNode(2, TreeNode(1), TreeNode(3))), is_bst_inorder(TreeNode(2, TreeNode(1), TreeNode(3)))', expected: '(True, True)' },
        { input: 'is_bst(TreeNode(1, TreeNode(1))), is_bst_inorder(TreeNode(1, TreeNode(1)))', expected: '(False, False)' },
        { input: 'is_bst(None), is_bst_inorder(None)', expected: '(True, True)' },
        { input: 'is_bst_inorder(TreeNode(0, TreeNode(-1), TreeNode(1)))', expected: 'True' },
      ],
    },
    {
      id: 'ordered-queries', title: 'Minimum, floor, ceiling, successor and range queries',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def insert(root, key):
    if root is None:
        return TreeNode(key)
    if key < root.val:
        root.left = insert(root.left, key)
    elif key > root.val:
        root.right = insert(root.right, key)
    return root

def minimum(root):
    while root.left:
        root = root.left
    return root.val

def floor(root, x):
    """Largest key <= x, or None."""
    best = None
    while root:
        if root.val == x:
            return x
        if root.val < x:
            best = root.val              # a candidate; a larger one may be on the right
            root = root.right
        else:
            root = root.left             # too big: only the left side can help
    return best

def ceiling(root, x):
    """Smallest key >= x, or None."""
    best = None
    while root:
        if root.val == x:
            return x
        if root.val > x:
            best = root.val
            root = root.left
        else:
            root = root.right
    return best

def successor(root, key):
    """Smallest key strictly greater than key (key need not be in the tree)."""
    best = None
    while root:
        if root.val > key:
            best = root.val              # last place we turned left
            root = root.left
        else:
            root = root.right
    return best

def keys_between(root, lo, hi, out):
    """Append the keys in [lo, hi] to out, in sorted order. O(h + k)."""
    if root is None:
        return out
    if lo < root.val:
        keys_between(root.left, lo, hi, out)   # left side may hold keys >= lo
    if lo <= root.val <= hi:
        out.append(root.val)
    if root.val < hi:
        keys_between(root.right, lo, hi, out)  # right side may hold keys <= hi
    return out

${B_BUILD}
print(minimum(root), floor(root, 5), ceiling(root, 11), successor(root, 8))   # 1 4 13 10
print(keys_between(root, 4, 10, []))                                          # [4, 6, 7, 8, 10]`,
      walkthrough: [
        { lines: [14, 17], text: 'The minimum is the leftmost node: every step left goes to smaller keys, and a node with no left child has nothing smaller below it. (The maximum is the mirror image.)' },
        { lines: [19, 30], text: '**Floor.** A key $≤ x$ is remembered and the walk continues **right**, where larger keys that might still be $≤ x$ live; a key $> x$ sends the walk left. The proof is in section D. `floor(root, 5)` sees 8 (go left), 3 (candidate, go right), 6 (go left), 4 (candidate, go right), `None`: answer 4.' },
        { lines: [32, 43], text: '**Ceiling** swaps the roles of left and right.' },
        { lines: [45, 54], text: '**Successor** without parent pointers: it is the ceiling of `key + ε`, so remember every node where the walk turned left. If the key has a right subtree, the walk ends at that subtree\'s minimum, the last left turn; otherwise the answer is the nearest ancestor where the walk went left.' },
        { lines: [56, 66], text: '**Range query.** An inorder traversal that skips subtrees that cannot contain keys in range: the left subtree only if `lo < root.val`, the right only if `root.val < hi`. It visits the $k$ answers plus at most two root-to-leaf boundary paths: $O(h + k)$.' },
        { lines: [68, 72], text: 'On the running example: minimum 1; floor(5) = 4; ceiling(11) = 13; successor(8) = 10; keys in $[4, 10]$ are 4, 6, 7, 8, 10.' },
      ],
      tests: [
        { input: 'minimum(root), floor(root, 5), ceiling(root, 11), successor(root, 8)', expected: '(1, 4, 13, 10)' },
        { input: 'floor(root, 0), ceiling(root, 15), successor(root, 14)', expected: '(None, None, None)' },
        { input: 'floor(root, 14), ceiling(root, 1), successor(root, 7)', expected: '(14, 1, 8)' },
        { input: 'keys_between(root, 4, 10, [])', expected: '[4, 6, 7, 8, 10]' },
        { input: 'keys_between(root, 15, 20, [])', expected: '[]' },
      ],
    },
    {
      id: 'from-sorted', title: 'A balanced BST from a sorted list in O(n)',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def from_sorted(keys):
    """keys must be sorted and distinct. Height is floor(log2 n)."""
    def make(lo, hi):                    # build from keys[lo:hi]
        if lo >= hi:
            return None
        mid = (lo + hi) // 2             # the middle key becomes the root
        return TreeNode(keys[mid], make(lo, mid), make(mid + 1, hi))
    return make(0, len(keys))

def height(node):
    return -1 if node is None else 1 + max(height(node.left), height(node.right))

def inorder(node):
    return inorder(node.left) + [node.val] + inorder(node.right) if node else []

t = from_sorted(list(range(1, 8)))
print(t.val, t.left.val, t.right.val, height(t))    # 4 2 6 2
big = from_sorted(list(range(1000)))
print(height(big), inorder(big) == list(range(1000)))   # 9 True`,
      walkthrough: [
        { lines: [5, 12], text: 'The middle key splits the rest into two halves of sizes differing by at most one, which become the left and right subtrees. Indices instead of slices keep it $O(n)$: each key becomes one node with $O(1)$ work.' },
        { lines: [7, 11], text: 'It is a BST: everything in `keys[lo:mid]` is smaller than `keys[mid]` and everything in `keys[mid+1:hi]` larger, because the list is sorted. Its height is $⌊log₂ n⌋$ because a range of size $m$ splits into parts of size at most $⌊m/2⌋$, so after $d$ levels the ranges have size at most $⌊n/2ᵈ⌋$.' },
        { lines: [20, 23], text: 'Seven keys give the perfect tree 4(2(1, 3), 6(5, 7)); 1,000 keys give height 9, the minimum $⌊log₂ 1000⌋$. Use this to rebuild a degenerate BST: inorder to a sorted list ($O(n)$), then `from_sorted` ($O(n)$).' },
      ],
      tests: [
        { input: '(t.val, t.left.val, t.right.val, height(t))', expected: '(4, 2, 6, 2)' },
        { input: 'height(from_sorted(list(range(1000))))', expected: '9' },
        { input: 'from_sorted([]) is None', expected: 'True' },
        { input: 'inorder(from_sorted([2, 5, 9, 11]))', expected: '[2, 5, 9, 11]' },
      ],
    },
    {
      id: 'order-statistics', title: 'Size-augmented BST: select and rank in O(h) [Advanced]',
      code: `class Node:
    __slots__ = ("val", "left", "right", "size")

    def __init__(self, val):
        self.val, self.left, self.right, self.size = val, None, None, 1

def size(node):
    return node.size if node else 0

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.val:
        node.left = insert(node.left, key)
    elif key > node.val:
        node.right = insert(node.right, key)
    else:
        return node                      # present: sizes unchanged
    node.size = 1 + size(node.left) + size(node.right)
    return node

def select(node, k):
    """The k-th smallest key, 1-based."""
    while node:
        left = size(node.left)
        if k <= left:
            node = node.left
        elif k == left + 1:
            return node.val
        else:
            k -= left + 1                # skip the left subtree and this node
            node = node.right
    raise IndexError("k out of range")

def rank(node, x):
    """How many keys are less than x."""
    r = 0
    while node:
        if x <= node.val:
            node = node.left
        else:
            r += size(node.left) + 1     # node and its left subtree are all < x
            node = node.right
    return r

root = None
for k in [8, 3, 10, 1, 6, 14, 4, 7, 13, 6]:
    root = insert(root, k)
print(root.size, select(root, 1), select(root, 5), select(root, 9), rank(root, 7))   # 9 1 7 14 4`,
      walkthrough: [
        { lines: [1, 8], text: 'Each node stores the number of nodes in its subtree. `size(None)` is 0, which keeps the formulas free of special cases.' },
        { lines: [10, 20], text: 'Insert recomputes `size` on the way back up the path, after the child has been updated. A duplicate returns early so the sizes are not changed. Delete would do the same along its path.' },
        { lines: [22, 33], text: '**Select.** With $L$ keys in the left subtree, this node is the $(L + 1)$-th smallest in its subtree. Go left for smaller $k$; go right for larger $k$, subtracting the $L + 1$ keys skipped. One path: $O(h)$.' },
        { lines: [35, 44], text: '**Rank** walks like a search for $x$; each right turn passes the node and its whole left subtree, all of which are less than $x$.' },
        { lines: [46, 49], text: 'Nine distinct keys (the second 6 is ignored). Sorted they are 1 3 4 6 7 8 10 13 14: the 1st is 1, the 5th is 7, the 9th is 14, and four keys (1, 3, 4, 6) are below 7.' },
      ],
      tests: [
        { input: 'root.size, select(root, 1), select(root, 5), select(root, 9), rank(root, 7)', expected: '(9, 1, 7, 14, 4)' },
        { input: '[select(root, k) for k in range(1, 10)]', expected: '[1, 3, 4, 6, 7, 8, 10, 13, 14]' },
        { input: 'rank(root, 0), rank(root, 100)', expected: '(0, 9)' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'search, insert, delete', best: '$O(1)$ (key at the root)', average: '$O(log n)$ for random insertion orders', worst: '$Θ(n)$ (a chain)', space: '$O(1)$ iterative, $O(h)$ recursive', why: 'Each walks one root-to-leaf path, one comparison per level. Delete adds a second walk to the successor, still on one path. Average depth for random orders is about $2 ln n$.' },
      { operation: 'min, max, floor, ceiling, successor', worst: '$O(h)$', space: '$O(1)$', why: 'One downward walk; each step discards a subtree that cannot hold the answer.' },
      { operation: 'inorder (sorted output)', worst: '$Θ(n)$', space: '$O(h)$', why: 'A full traversal; the BST invariant makes its order sorted.' },
      { operation: 'keys in $[lo, hi]$', worst: '$O(h + k)$', space: '$O(h)$', why: 'Visits the $k$ answers plus at most two boundary paths of length $h$.' },
      { operation: '$k$-th smallest', worst: '$O(h + k)$; $O(h)$ with subtree sizes', space: '$O(h)$', why: 'Stop the iterative inorder after $k$ pops; with sizes, one path decides.' },
      { operation: 'validate', worst: '$Θ(n)$', space: '$O(h)$', why: 'Every node must be checked against its bounds (or its inorder neighbour).' },
      { operation: 'build by $n$ insertions', best: '$Θ(n log n)$', average: '$Θ(n log n)$ for random orders', worst: '$Θ(n²)$ for sorted input', space: '$O(n)$', why: 'The $i$-th insert costs the depth it lands at. Sorted input: $0 + 1 + … + (n − 1)$. Measured: 5,000 sorted keys 1.54 s, shuffled 0.012 s.' },
      { operation: 'build from a sorted list (middle first)', worst: '$Θ(n)$', space: '$O(log n)$ recursion', why: 'One node per key with $O(1)$ work; height $⌊log₂ n⌋$.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of keys, $h$ the height, $k$ the number of keys reported. $h$ ranges from $⌊log₂ n⌋$ to $n − 1$; only a self-balancing tree guarantees the low end. **Theory against practice:** even at equal height, a Python BST is several times slower than `bisect` on a sorted list (1.47 s against 0.40 s for $10⁵$ lookups in $10⁶$ keys), because each step follows a pointer to a separate object.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Searching: a hit and a miss', level: 'beginner',
      problem: [
        { t: 'p', text: 'In the running example 8(3(1, 6(4, 7)), 10(·, 14(13, ·))), trace the search for 7 and for 11. How many comparisons does each make, and where would 11 be inserted?' },
      ],
      steps: [
        { text: '**Search 7.** At 8: 7 < 8, go left. At 3: 7 > 3, go right. At 6: 7 > 6, go right. At 7: found. Four nodes visited.', state: B(['n8', 'n3', 'n6', 'n7']) },
        { text: '**Why the right subtree of 8 was safe to skip:** every key there is greater than 8, so none can be 7. Each comparison removes a whole subtree from consideration.' },
        { text: '**Search 11.** At 8: go right. At 10: 11 > 10, go right. At 14: 11 < 14, go left. At 13: 11 < 13, go left: `None`. 11 is not in the tree. Four nodes visited.', state: B(['n8', 'n10', 'n14', 'n13']) },
        { text: '**Insert 11.** The search ended at the empty left slot of 13, so 11 becomes 13\'s left child. Check the invariant along the path: 11 is right of 8 (11 > 8), right of 10 (11 > 10), left of 14 (11 < 14) and left of 13 (11 < 13). All correct.' },
        { text: '**Cost.** Both searches visit at most $h + 1 = 4$ nodes (the height is 3). In a chain of the same 9 keys, a search for 14 would visit all 9.' },
      ],
      takeaway: 'A BST search is a walk down one path, choosing a side by one comparison per node. A miss ends at the exact empty slot where an insert would attach the key.',
    },
    {
      title: 'Same keys, different orders, different trees', level: 'easy',
      problem: [
        { t: 'p', text: 'Insert 1 … 7 in the orders (a) 4, 2, 6, 1, 3, 5, 7 and (b) 1, 2, 3, 4, 5, 6, 7 and (c) 4, 1, 2, 3, 6, 5, 7. Give each height and the total number of comparisons needed to build it.' },
      ],
      steps: [
        { text: '**(a) 4, 2, 6, 1, 3, 5, 7.** 4 is the root; 2 and 6 its children; the rest fill the third level. A perfect tree: height 2. Comparisons: each key costs its depth: $0 + 1 + 1 + 2 + 2 + 2 + 2 = 10$.', state: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '4', children: ['b', 'c'] },
          { id: 'b', label: '2', children: ['d', 'e'] },
          { id: 'c', label: '6', children: ['f', 'g'] },
          { id: 'd', label: '1' }, { id: 'e', label: '3' }, { id: 'f', label: '5' }, { id: 'g', label: '7' },
        ] } },
        { text: '**(b) sorted.** Each key goes right of all earlier keys: a chain, height 6. Comparisons $0 + 1 + … + 6 = 21$. In general sorted input costs $n(n − 1)/2$: quadratic.', state: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '1', children: [null, 'b'] },
          { id: 'b', label: '2', children: [null, 'c'] },
          { id: 'c', label: '3', children: [null, 'd'] },
          { id: 'd', label: '4', children: [null, 'e'] },
          { id: 'e', label: '5', children: [null, 'f'] },
          { id: 'f', label: '6', children: [null, 'g'] },
          { id: 'g', label: '7' },
        ] } },
        { text: '**(c) 4, 1, 2, 3, 6, 5, 7.** Root 4. 1 goes left; 2 right of 1; 3 right of 2: a zigzag of length 3 on the left. 6, 5, 7 make a balanced right side. Height 3; comparisons $0 + 1 + 2 + 3 + 1 + 2 + 2 = 11$.', state: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '4', children: ['b', 'f'] },
          { id: 'b', label: '1', children: [null, 'c'] },
          { id: 'c', label: '2', children: [null, 'd'] },
          { id: 'd', label: '3' },
          { id: 'f', label: '6', children: ['g', 'h'] },
          { id: 'g', label: '5' }, { id: 'h', label: '7' },
        ] } },
        { text: '**All three are valid BSTs** with the same inorder 1 2 3 4 5 6 7. The invariant fixes the order of keys, not the shape. Which shape you get is decided entirely by the first key (the root), then the first key on each side, and so on.' },
      ],
      takeaway: 'The insertion order decides the shape, and the shape decides the cost. Sorted input is the worst case: $Θ(n²)$ to build, $Θ(n)$ per search.',
    },
    {
      title: 'Validating with bounds', level: 'medium',
      problem: [
        { t: 'p', text: 'Is 5(4, 6(3, 7)) a BST? Show why checking each node against its children says yes, and trace the bounds check from listing 3 to show it is not.' },
      ],
      steps: [
        { text: '**Parent-child pairs.** 4 < 5 < 6 at the root; 3 < 6 < 7 at node 6. Every pair is in order, so the local check returns `True`.', state: { kind: 'tree', root: 'a', highlight: ['d'], nodes: [
          { id: 'a', label: '5', children: ['b', 'c'] },
          { id: 'b', label: '4' },
          { id: 'c', label: '6', children: ['d', 'e'] },
          { id: 'd', label: '3' }, { id: 'e', label: '7' },
        ] } },
        { text: '**But** 3 is in 5\'s right subtree, and the invariant requires every key there to exceed 5. The inorder is 4 5 3 6 7, which is not increasing. A search for 3 compares with 5 and goes **left**, finds 4, goes left again, and reports "not found", even though 3 is in the tree.' },
        { text: '**Bounds trace.** `is_bst(5, −∞, ∞)`: 5 is in range. Left: `is_bst(4, −∞, 5)`: fine, and its children are `None`.' },
        { text: '**Right:** `is_bst(6, 5, ∞)`: fine. Its left child: `is_bst(3, 5, 6)`: 3 is not in $(5, 6)$, so return `False`, and `False` propagates to the root.' },
        { text: '**Why bounds work.** Claim: `is_bst(v, lo, hi)` returns `True` exactly when the subtree at $v$ is a BST with all keys in $(lo, hi)$. By induction: a node passes when its key is in range, its left subtree is a BST within $(lo, v)$ and its right within $(v, hi)$, which is precisely "BST at $v$ with keys in $(lo, hi)$". Called with $(−∞, ∞)$ at the root, it decides the whole question. Each node is checked once: $O(n)$.' },
      ],
      takeaway: 'A node is constrained by **all** of its ancestors. Pass the allowed interval down (or check that the inorder is increasing); never compare only with the children.',
    },
    {
      title: 'Deleting a leaf, a one-child node and a two-children node', level: 'hard',
      problem: [
        { t: 'p', text: 'From the running example, delete 13, then 14, then 3, then the root 8. Show the tree after each deletion, name the case, and check the invariant at the nodes that changed.' },
      ],
      steps: [
        { text: '**Delete 13: a leaf (case 1).** The search goes 8 → 10 → 14 → 13. 13 has no children, so 14\'s left pointer becomes `None`. No comparisons change.', state: B(['n14'], ['n13']) },
        { text: '**Delete 14: now also a leaf.** 10\'s right pointer becomes `None`. (Had 13 still been there, 14 would have had one child and case 2 would splice 13 up to be 10\'s right child: 13 > 10, still valid.)', state: B(['n10'], ['n13', 'n14']) },
        { text: '**Delete 3: two children (case 3).** Its successor is the minimum of its right subtree 6(4, 7): go to 6, then left to 4, which has no left child. Copy 4 into the node that held 3, then delete the old 4 (a leaf) from the right subtree.', state: { kind: 'tree', root: 'n8', highlight: ['n3'], nodes: [
          { id: 'n8', label: '8', children: ['n3', 'n10'] },
          { id: 'n3', label: '4', children: ['n1', 'n6'] },
          { id: 'n1', label: '1' },
          { id: 'n6', label: '6', children: [null, 'n7'] },
          { id: 'n7', label: '7' },
          { id: 'n10', label: '10' },
        ] } },
        { text: '**Check at the changed node (now 4).** Left subtree {1}: all smaller than 4, because they were smaller than 3. Right subtree {6, 7}: all larger than 4, because 4 was the smallest key there and is now gone. Ancestor 8: 4 is still in its left subtree and 4 < 8. Valid.' },
        { text: '**Delete 8, the root: two children.** Successor: right once to 10, which has no left child, so 10 is the successor. Copy 10 into the root and delete the old 10 from the right subtree; it is a leaf, so the root\'s right pointer becomes `None`. The tree is 10(4(1, 6(·, 7)), ·), inorder 1 4 6 7 10.', state: { kind: 'tree', root: 'r', highlight: ['r'], nodes: [
          { id: 'r', label: '10', children: ['n3', null] },
          { id: 'n3', label: '4', children: ['n1', 'n6'] },
          { id: 'n1', label: '1' },
          { id: 'n6', label: '6', children: [null, 'n7'] },
          { id: 'n7', label: '7' },
        ] } },
        { text: '**Cost and a caution.** Each deletion walked at most two paths (to the node, then to its successor): $O(h)$. Notice that always using the successor removes keys from right subtrees and makes the tree lean left over many deletions; alternating between successor and predecessor, or using a balanced tree, avoids the drift.' },
      ],
      takeaway: 'Leaf: remove. One child: splice the child up. Two children: replace the key with its successor (the minimum on the right), then delete the successor, which has at most one child.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Validating with parent-child comparisons only', blocks: [
      { t: 'p', text: '5(4, 6(3, 7)) passes a local check but is not a BST. Pass bounds down, or check that the inorder is strictly increasing.' },
    ] },
    { kind: 'mistake', title: 'Using `int` sentinels for the bounds', blocks: [
      { t: 'p', text: 'Starting the bounds at `-2**31` and `2**31 - 1` fails when a key equals one of them (a node holding $2³¹ − 1$ is rejected by `lo < val < hi`). Use `float("-inf")` and `float("inf")`, or `None` for "no bound".' },
    ] },
    { kind: 'mistake', title: 'Forgetting to reconnect the returned subtree', blocks: [
      { t: 'p', text: 'Recursive insert and delete return the new root of the subtree. Calling `insert(root.left, key)` without assigning the result to `root.left` loses the new node; calling `delete(root, key)` without `root = …` keeps a deleted root when the root itself was removed.' },
    ] },
    { kind: 'mistake', title: 'Deleting a two-children node by promoting one child', blocks: [
      { t: 'p', text: 'Replacing the node with its left child leaves the left child with **three** subtrees to hold (its own two plus the deleted node\'s right subtree). Use the successor (or predecessor), which has at most one child.' },
    ] },
    { kind: 'misconception', title: '"BST operations are O(log n)"', blocks: [
      { t: 'p', text: 'They are $O(h)$. $h = O(log n)$ on average for random insertion orders and always for self-balancing trees, but a plain BST built from sorted data has $h = n − 1$. Say "$O(h)$: $O(log n)$ if balanced".' },
    ] },
    { kind: 'edge-case', title: 'Duplicates', blocks: [
      { t: 'p', text: 'Decide the policy before coding: ignore, count, or "equal goes right". The validator must use the same rule: with "equal goes right", the condition becomes `lo <= val < hi`. Inconsistent rules make searches miss keys that are present.' },
    ] },
    { kind: 'edge-case', title: 'Deleting the root, and the empty tree', blocks: [
      { t: 'p', text: 'The root can be deleted (the tree may become empty, so `delete` returns `None`), and every operation must accept `None`. Test: empty tree, single node, delete root with 0, 1 and 2 children.' },
    ] },
    { kind: 'interview-pitfall', title: 'Ignoring the BST property', blocks: [
      { t: 'p', text: 'A generic binary-tree solution is correct on a BST but usually slower. The lowest common ancestor in a BST needs no recursion over both sides: walk down until $p$ and $q$ fall on different sides ($O(h)$, exercise 2). Range sums can skip whole subtrees. Always ask: "where does the ordering let me skip work?"' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bst', note: 'The BST property turns many questions into one root-to-leaf walk (search, floor, LCA) or a pruned inorder (range queries, k-th smallest, validation).' },
    { pattern: 'tree-traversal', note: 'Inorder of a BST is sorted; validation, k-th smallest, recovering swapped nodes and minimum difference are all inorder walks with a little state (the previous key).' },
    { pattern: 'binary-search', note: 'A BST search is binary search on a linked structure: each comparison discards a subtree, as binary search discards half the array ([Binary Search](#binary-search)).' },
    { pattern: 'design', note: 'An iterator with $O(h)$ memory and amortized $O(1)$ `next`, and size-augmented nodes for rank and select, are standard design questions ([Designing Data Structures](#data-structure-design)).' },
    { pattern: 'divide-and-conquer', note: 'Building a balanced BST from sorted data takes the middle as root and recurses on both halves.' },
  ],

  // K — problems
  problems: [
    {
      id: 'binary-search-trees/search', title: 'Search in a BST', level: 'beginner', patterns: ['bst'],
      statement: [{ t: 'p', text: 'Given the root of a BST and a value, return the node holding that value (so the subtree rooted there), or `None` if it is absent. Use the ordering: do not visit the whole tree.' }],
      examples: [
        { input: 'root = [4, 2, 7, 1, 3], val = 2', output: '[2, 1, 3]' },
        { input: 'root = [4, 2, 7, 1, 3], val = 5', output: '[]' },
        { input: 'root = [], val = 1', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 5000$', 'keys are distinct'],
      hints: [
        'Compare the value with the root. Which subtree could contain it?',
        'Move to that subtree and repeat. When do you stop?',
        'A loop with `node = node.left if val < node.val else node.right` is enough.',
      ],
      bruteForce: {
        idea: 'Ignore the ordering: search the whole tree recursively, left and right.',
        code: `${TREE}
def search_bst(root, val):
    if root is None or root.val == val:
        return root
    return search_bst(root.left, val) or search_bst(root.right, val)`,
        time: '$O(n)$', space: '$O(h)$',
      },
      optimized: {
        idea: 'Walk down one path, choosing the side by one comparison per node.',
        code: `${TREE}
def search_bst(root, val):
    node = root
    while node is not None and node.val != val:
        node = node.left if val < node.val else node.right
    return node`,
        time: '$O(h)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Loop invariant: if `val` is in the tree, it is in the subtree rooted at `node`. When `val < node.val`, every key in the right subtree is larger than `node.val` and so larger than `val`; only the left subtree can contain it (and symmetrically). The loop ends at the value or at `None`, and in the second case the invariant shows the value is absent. One node per level: $O(h)$.' },
      ],
      tests: [
        { input: 'to_list(search_bst(build([4, 2, 7, 1, 3]), 2))', expected: '[2, 1, 3]' },
        { input: 'search_bst(build([4, 2, 7, 1, 3]), 5) is None', expected: 'True' },
        { input: 'search_bst(build([]), 1) is None', expected: 'True' },
        { input: 'search_bst(build([4, 2, 7, 1, 3]), 7).val', expected: '7' },
      ],
    },
    {
      id: 'binary-search-trees/range-sum', title: 'Range sum of a BST', level: 'easy', patterns: ['bst', 'tree-traversal'],
      statement: [{ t: 'p', text: 'Return the sum of all keys in the BST that lie in the inclusive range $[low, high]$. Skip subtrees that cannot contain keys in the range.' }],
      examples: [
        { input: 'root = [10, 5, 15, 3, 7, None, 18], low = 7, high = 15', output: '32', explanation: '7 + 10 + 15.' },
        { input: 'root = [10, 5, 15, 3, 7, 13, 18, 1, None, 6], low = 6, high = 10', output: '23', explanation: '6 + 7 + 10.' },
        { input: 'root = [5], low = 6, high = 9', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', 'keys are distinct', '$low ≤ high$'],
      hints: [
        'Summing every node in range works for any binary tree. What does the BST property let you skip?',
        'If a node\'s key is less than `low`, can anything in its left subtree be in range?',
        'Recurse left only if `node.val > low`, and right only if `node.val < high`.',
      ],
      bruteForce: {
        idea: 'Visit every node and add the keys that fall in the range.',
        code: `${TREE}
def range_sum_bst(root, low, high):
    if root is None:
        return 0
    here = root.val if low <= root.val <= high else 0
    return here + range_sum_bst(root.left, low, high) + range_sum_bst(root.right, low, high)`,
        time: '$Θ(n)$', space: '$O(h)$',
      },
      optimized: {
        idea: 'The same traversal, pruned: skip the left subtree when the key is ≤ low and the right subtree when the key is ≥ high.',
        code: `${TREE}
def range_sum_bst(root, low, high):
    total, stack = 0, [root]
    while stack:
        node = stack.pop()
        if node is None:
            continue
        if low <= node.val <= high:
            total += node.val
        if node.val > low:                 # smaller keys may still be >= low
            stack.append(node.left)
        if node.val < high:                # larger keys may still be <= high
            stack.append(node.right)
    return total`,
        time: '$O(h + k)$ for $k$ keys in range', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If `node.val ≤ low`, every key in the left subtree is less than `node.val`, hence less than `low`: none of them is in range, so skipping them loses nothing. Symmetrically for the right subtree when `node.val ≥ high`. Every other subtree is explored, so every key in range is added exactly once. The nodes visited are the $k$ keys in range plus nodes on the two boundary paths (towards `low` and towards `high`), $O(h + k)$; the brute force always visits all $n$.' },
      ],
      tests: [
        { input: 'range_sum_bst(build([10, 5, 15, 3, 7, None, 18]), 7, 15)', expected: '32' },
        { input: 'range_sum_bst(build([10, 5, 15, 3, 7, 13, 18, 1, None, 6]), 6, 10)', expected: '23' },
        { input: 'range_sum_bst(build([5]), 6, 9)', expected: '0' },
        { input: 'range_sum_bst(build([5]), 5, 5)', expected: '5' },
      ],
    },
    {
      id: 'binary-search-trees/validate', title: 'Validate a binary search tree', level: 'medium', patterns: ['bst', 'tree-traversal'],
      statement: [{ t: 'p', text: 'Return `True` if the binary tree is a valid BST: for every node, all keys in its left subtree are **strictly** less than its key and all keys in its right subtree are **strictly** greater.' }],
      examples: [
        { input: 'root = [2, 1, 3]', output: 'True' },
        { input: 'root = [5, 1, 4, None, None, 3, 6]', output: 'False', explanation: '4 is in 5\'s right subtree but smaller than 5.' },
        { input: 'root = [5, 4, 6, None, None, 3, 7]', output: 'False', explanation: 'Every parent-child pair is ordered, but 3 is in 5\'s right subtree.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$−2³¹ ≤$ keys $≤ 2³¹ − 1$'],
      hints: [
        'Find a tree where every node is ordered correctly with its children but which is not a BST.',
        'Each node must respect every ancestor, not just its parent. What range of keys is allowed at a node?',
        'Pass `(lo, hi)` down: the left child gets `(lo, node.val)`, the right child `(node.val, hi)`. Or check that the inorder is strictly increasing.',
      ],
      bruteForce: {
        idea: 'Apply the definition literally: at every node, compare its key with the max of the left subtree and the min of the right subtree, computed from scratch.',
        code: `${TREE}
def is_valid_bst(root):
    def all_keys(node):
        return [] if node is None else all_keys(node.left) + [node.val] + all_keys(node.right)

    if root is None:
        return True
    left, right = all_keys(root.left), all_keys(root.right)
    if left and max(left) >= root.val:
        return False
    if right and min(right) <= root.val:
        return False
    return is_valid_bst(root.left) and is_valid_bst(root.right)`,
        time: '$O(n²)$ worst', space: '$O(n)$',
      },
      optimized: {
        idea: 'Pass the open interval (lo, hi) that each key must lie in, tightening it at every step down.',
        code: `${TREE}
def is_valid_bst(root):
    stack = [(root, float("-inf"), float("inf"))]
    while stack:
        node, lo, hi = stack.pop()
        if node is None:
            continue
        if not (lo < node.val < hi):
            return False
        stack.append((node.left, lo, node.val))
        stack.append((node.right, node.val, hi))
    return True`,
        time: '$Θ(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The interval attached to a node is the intersection of the constraints from all its ancestors: going left from $a$ adds "less than $a$", going right adds "greater than $a$". So a tree is a BST exactly when every node lies in its interval (worked example 3 gives the induction). The bounds start at $±∞$ rather than at the extreme 32-bit values, so keys equal to $−2³¹$ or $2³¹ − 1$ are handled. Each node is checked once: $Θ(n)$. The brute force is the definition itself, but it rebuilds the key lists of every subtree: $O(n²)$ on a chain.' },
      ],
      tests: [
        { input: 'is_valid_bst(build([2, 1, 3]))', expected: 'True' },
        { input: 'is_valid_bst(build([5, 1, 4, None, None, 3, 6]))', expected: 'False' },
        { input: 'is_valid_bst(build([5, 4, 6, None, None, 3, 7]))', expected: 'False' },
        { input: 'is_valid_bst(build([2, 2, 2]))', expected: 'False' },
        { input: 'is_valid_bst(build([2147483647]))', expected: 'True' },
        { input: 'is_valid_bst(build([0, -1]))', expected: 'True' },
      ],
    },
    {
      id: 'binary-search-trees/kth-smallest', title: 'K-th smallest key in a BST', level: 'medium', patterns: ['bst', 'tree-traversal'],
      statement: [{ t: 'p', text: 'Return the $k$-th smallest key (1-based) in a BST. Do it in $O(h + k)$ time, stopping as soon as the answer is known.' }],
      examples: [
        { input: 'root = [3, 1, 4, None, 2], k = 1', output: '1' },
        { input: 'root = [5, 3, 6, 2, 4, None, None, 1], k = 3', output: '3' },
        { input: 'root = [1], k = 1', output: '1' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁴$'],
      hints: [
        'Which traversal lists a BST\'s keys in increasing order?',
        'You do not need the whole list: count visits during the traversal.',
        'Use the iterative inorder and return at the $k$-th pop.',
      ],
      bruteForce: {
        idea: 'Collect the full inorder list, then index it.',
        code: `${TREE}
def kth_smallest(root, k):
    keys = []
    def go(node):
        if node:
            go(node.left)
            keys.append(node.val)
            go(node.right)
    go(root)
    return keys[k - 1]`,
        time: '$Θ(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Iterative inorder that stops at the k-th visited node.',
        code: `${TREE}
def kth_smallest(root, k):
    stack, node = [], root
    while node or stack:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val                # the k-th key in sorted order
        node = node.right`,
        time: '$O(h + k)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The inorder of a BST is its keys in increasing order (section D), and the iterative inorder pops nodes in exactly that order, so the $k$-th pop is the $k$-th smallest key. Before the first pop the walk descends one path ($O(h)$); after that, each further pop costs amortized $O(1)$, because every node is pushed once and popped once, and only nodes on the path to the answer or before it are touched: $O(h + k)$. **Follow-up** (asked often): if the tree changes and $k$-th queries are frequent, store subtree sizes in the nodes and answer in $O(h)$ (listing 6).' },
      ],
      tests: [
        { input: 'kth_smallest(build([3, 1, 4, None, 2]), 1)', expected: '1' },
        { input: 'kth_smallest(build([5, 3, 6, 2, 4, None, None, 1]), 3)', expected: '3' },
        { input: 'kth_smallest(build([1]), 1)', expected: '1' },
        { input: 'kth_smallest(build([5, 3, 6, 2, 4, None, None, 1]), 6)', expected: '6' },
      ],
    },
    {
      id: 'binary-search-trees/delete-node', title: 'Delete a node from a BST', level: 'hard', patterns: ['bst'],
      statement: [
        { t: 'p', text: 'Delete the node with key `key` from the BST, if it exists, and return the (possibly new) root. The result must be a valid BST containing every other key. Aim for $O(h)$.' },
      ],
      examples: [
        { input: 'root = [5, 3, 6, 2, 4, None, 7], key = 3', output: '[5, 4, 6, 2, None, None, 7]', explanation: 'Replacing 3 with its successor 4. Any valid BST holding 2, 4, 5, 6, 7 is accepted; the tests check `keys_inorder(result)`, which is sorted exactly when the result is a BST.' },
        { input: 'root = [5, 3, 6, 2, 4, None, 7], key = 0', output: '[5, 3, 6, 2, 4, None, 7]', explanation: '0 is not in the tree.' },
        { input: 'root = [], key = 0', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', 'keys are distinct'],
      hints: [
        'Find the node first. What are the possible numbers of children it can have?',
        'Zero or one child: the child (or `None`) can take the node\'s place directly.',
        'Two children: which key could replace the deleted one without breaking the invariant on either side? Where is it, and how many children can it have?',
        'Write the function recursively so that each call returns the new root of its subtree, and assign the result back to `root.left` or `root.right`.',
      ],
      bruteForce: {
        idea: 'Collect the inorder (sorted) keys, remove the key from the list, and rebuild a balanced BST from what remains.',
        code: `${TREE}
def delete_node(root, key):
    keys = []
    def go(node):
        if node:
            go(node.left)
            keys.append(node.val)
            go(node.right)
    go(root)
    keys = [k for k in keys if k != key]

    def make(lo, hi):
        if lo >= hi:
            return None
        mid = (lo + hi) // 2
        return TreeNode(keys[mid], make(lo, mid), make(mid + 1, hi))
    return make(0, len(keys))`,
        time: '$Θ(n)$', space: '$O(n)$ (every node is replaced)',
      },
      optimized: {
        idea: 'Search recursively; splice out a node with at most one child; for two children, copy in the successor and delete the successor from the right subtree.',
        code: `${TREE}
def delete_node(root, key):
    if root is None:
        return None
    if key < root.val:
        root.left = delete_node(root.left, key)
    elif key > root.val:
        root.right = delete_node(root.right, key)
    else:
        if root.left is None:
            return root.right
        if root.right is None:
            return root.left
        succ = root.right
        while succ.left:
            succ = succ.left
        root.val = succ.val
        root.right = delete_node(root.right, succ.val)
    return root`,
        time: '$O(h)$', space: '$O(h)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Finding the node** is a BST search, so the recursion follows one path, and each call returns its subtree\'s new root, which the caller stores in the right pointer.' },
        { t: 'p', text: '**At most one child.** Returning the other child (or `None`) moves that whole subtree up one level into the deleted node\'s position. It stays inside the same subtree of every ancestor, so every ancestor\'s invariant still holds, and the moved subtree itself is untouched.' },
        { t: 'p', text: '**Two children.** The successor $s$ (minimum of the right subtree) exists and has no left child. After copying, the node holds $s$: all left keys were smaller than the old key, which is smaller than $s$; all remaining right keys are larger than $s$ (it was their minimum); and $s$ was already in the same subtree of every ancestor. Deleting $s$ from the right subtree is then a zero-or-one-child deletion. ∎' },
        { t: 'p', text: '**Cost.** At most two walks down one path: $O(h)$. The brute force is correct (and even rebalances), but it rebuilds the whole tree for a single deletion and changes the identity of every node.' },
      ],
      tests: [
        { input: 'keys_inorder(delete_node(build([5, 3, 6, 2, 4, None, 7]), 3))', expected: '[2, 4, 5, 6, 7]' },
        { input: 'keys_inorder(delete_node(build([5, 3, 6, 2, 4, None, 7]), 0))', expected: '[2, 3, 4, 5, 6, 7]' },
        { input: 'to_list(delete_node(build([]), 0))', expected: '[]' },
        { input: 'keys_inorder(delete_node(build([5, 3, 6, 2, 4, None, 7]), 5))', expected: '[2, 3, 4, 6, 7]' },
        { input: 'to_list(delete_node(build([1]), 1))', expected: '[]' },
        { input: 'keys_inorder(delete_node(build([5, 3, 6, 2, 4, None, 7]), 6))', expected: '[2, 3, 4, 5, 7]' },
        { input: 'keys_inorder(delete_node(build([8, 3, 10, 1, 6, None, 14, None, None, 4, 7, 13]), 8))', expected: '[1, 3, 4, 6, 7, 10, 13, 14]' },
      ],
    },
    {
      id: 'binary-search-trees/bst-iterator', title: 'BST iterator with O(h) memory', level: 'interview', patterns: ['bst', 'design', 'stack'],
      statement: [
        { t: 'p', text: 'Design a class `BSTIterator(root)` that returns the keys of a BST in increasing order, one at a time: `next()` returns the next key and `has_next()` says whether one remains. Both should run in **amortized** $O(1)$ time, and the iterator may use only $O(h)$ memory, so it cannot copy all keys into a list.' },
      ],
      examples: [
        { input: 'root = [7, 3, 15, None, None, 9, 20]; next, next, has_next, next, has_next, next, next, has_next', output: '3, 7, True, 9, True, 15, 20, False' },
        { input: 'root = [1]; has_next, next, has_next', output: 'True, 1, False' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '`next` is only called when `has_next()` is `True`'],
      hints: [
        'Flattening the tree into a sorted list makes `next` trivial. What does it cost in memory?',
        'The iterative inorder traversal pauses naturally after each pop. What does its state consist of?',
        'Keep the stack as the iterator\'s state. `next()` pops a node, then pushes the left spine of its right subtree.',
        'Why is that amortized $O(1)$ even though one `next` can push $h$ nodes?',
      ],
      bruteForce: {
        idea: 'Flatten the tree into a sorted list up front and walk an index through it.',
        code: `${TREE}
class BSTIterator:
    def __init__(self, root):
        self.keys = []
        def go(node):
            if node:
                go(node.left)
                self.keys.append(node.val)
                go(node.right)
        go(root)
        self.i = 0

    def next(self):
        self.i += 1
        return self.keys[self.i - 1]

    def has_next(self):
        return self.i < len(self.keys)`,
        time: '$Θ(n)$ to construct, $O(1)$ per call', space: '$Θ(n)$',
      },
      optimized: {
        idea: 'The iterative inorder\'s stack is the iterator state: it holds the ancestors still to be visited, deepest (smallest) on top.',
        code: `${TREE}
class BSTIterator:
    def __init__(self, root):
        self.stack = []
        self._push_left(root)

    def _push_left(self, node):
        while node:                        # the left spine: smallest keys on top
            self.stack.append(node)
            node = node.left

    def next(self):
        node = self.stack.pop()            # the smallest key not yet returned
        self._push_left(node.right)        # its successors come from the right subtree
        return node.val

    def has_next(self):
        return bool(self.stack)`,
        time: '$O(1)$ amortized per call, $O(h)$ worst for one call', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Order.** This is listing 2 of [Tree Traversals](#tree-traversals)\'s iterative inorder, cut into pieces: the constructor does the first walk left, and each `next` does one pop, one visit and one walk left from the right child. Its pops come in inorder, which for a BST is increasing order.' },
        { t: 'p', text: '**Invariant:** the stack holds, from top to bottom, the unvisited nodes whose left subtrees have been fully returned, in increasing key order; the top is the smallest key not yet returned. The constructor establishes it (the left spine of the root, smallest at the top). `next` returns the top $x$; the next smallest key is either in $x$\'s right subtree (its minimum, found by the left walk now pushed above everything) or, if that subtree is empty, the node below $x$ on the stack. Either way the invariant holds again.' },
        { t: 'p', text: '**Amortized cost.** Over a complete iteration every node is pushed exactly once and popped exactly once, so $n$ calls to `next` do $O(n)$ total work: $O(1)$ amortized, although one call can push up to $h$ nodes. **Memory:** the stack holds at most one node per level, $O(h)$, against $Θ(n)$ for the flattened list.' },
      ],
      tests: [
        { input: '(lambda it: [it.next(), it.next(), it.has_next(), it.next(), it.has_next(), it.next(), it.next(), it.has_next()])(BSTIterator(build([7, 3, 15, None, None, 9, 20])))', expected: '[3, 7, True, 9, True, 15, 20, False]' },
        { input: '(lambda it: [it.has_next(), it.next(), it.has_next()])(BSTIterator(build([1])))', expected: '[True, 1, False]' },
        { input: '(lambda it: [it.next() for _ in range(7)])(BSTIterator(build([4, 2, 6, 1, 3, 5, 7])))', expected: '[1, 2, 3, 4, 5, 6, 7]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-local', prompt: [{ t: 'p', text: 'If every node\'s left child is smaller than it and every right child is larger, the tree is a BST.' }], answer: false,
        why: 'The invariant is about whole subtrees. 5(4, 6(3, 7)) satisfies every parent-child comparison, but 3 is in 5\'s right subtree.' },
      { type: 'short', id: 'kc-successor', prompt: [{ t: 'p', text: 'In the BST 8(3(1, 6(4, 7)), 10(·, 14(13, ·))), the node 3 is deleted using its inorder successor. Which key replaces 3?' }], accept: ['4'],
        why: 'The successor is the minimum of 3\'s right subtree 6(4, 7): go to 6, then left to 4.' },
      { type: 'mcq', id: 'kc-cost', prompt: [{ t: 'p', text: 'What is the worst-case time of search in a (plain, unbalanced) BST with $n$ keys?' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'Sorted insertions make a chain of height $n − 1$; a search for the deepest key visits every node.' },
        { text: '$Θ(log n)$', correct: false, why: 'That is the cost for a balanced tree, or the expected cost for random insertion orders, not the worst case.' },
        { text: '$O(1)$', correct: false, why: 'Only when the key happens to be at the root (best case).' },
        { text: '$Θ(n log n)$', correct: false, why: 'A search follows one path; it never does more than $n$ comparisons.' },
      ] },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-insert-order', prompt: [{ t: 'p', text: 'What does this print?' }], code: `class N:
    def __init__(self, v):
        self.v, self.l, self.r = v, None, None

def insert(t, v):
    if t is None:
        return N(v)
    if v < t.v:
        t.l = insert(t.l, v)
    else:
        t.r = insert(t.r, v)
    return t

def pre(t):
    return [t.v] + pre(t.l) + pre(t.r) if t else []

t = None
for v in [5, 2, 8, 1, 9, 3]:
    t = insert(t, v)
print(pre(t))`, answer: '[5, 2, 1, 3, 8, 9]',
        why: 'The tree is 5(2(1, 3), 8(·, 9)). Preorder lists root, then left subtree, then right: 5, 2, 1, 3, 8, 9. (Its inorder would be sorted: 1 2 3 5 8 9.)' },
      { type: 'mcq', id: 'mcq-sorted-insert', prompt: [{ t: 'p', text: 'You insert the keys $1, 2, …, n$ in increasing order into an empty plain BST. What is the total cost of the insertions?' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'The $i$-th key walks past all $i − 1$ earlier keys (always right): $0 + 1 + … + (n − 1) = n(n − 1)/2$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is the expected cost for a random order. Sorted order is the worst case.' },
        { text: '$Θ(n)$', correct: false, why: 'Each insert must walk down to its attachment point, which gets deeper every time.' },
        { text: '$Θ(log n)$', correct: false, why: 'That is not even enough for one insertion into a chain.' },
      ] },
      { type: 'mcq', id: 'mcq-two-children', prompt: [{ t: 'p', text: 'Why does the inorder successor of a node with two children have **no left child**?' }], options: [
        { text: 'It is the minimum of the right subtree; a left child would be smaller and still in that subtree.', correct: true, why: 'So deleting the successor is always the easy case (zero or one child).' },
        { text: 'Successors are always leaves.', correct: false, why: 'The successor can have a right child, as 10 does when deleting 8 from the running example before 13 and 14 are removed.' },
        { text: 'Because the tree is balanced.', correct: false, why: 'The argument uses only the BST invariant, not balance.' },
        { text: 'It does sometimes have one; then deletion fails.', correct: false, why: 'A left child of the minimum would contradict its being the minimum.' },
      ] },
      { type: 'trace', id: 'trace-floor', prompt: [{ t: 'p', text: 'What does this print?' }], code: `class N:
    def __init__(self, v, l=None, r=None):
        self.v, self.l, self.r = v, l, r

def floor(t, x):
    best = None
    while t:
        if t.v <= x:
            best = t.v
            t = t.r
        else:
            t = t.l
    return best

t = N(20, N(10, N(5), N(15)), N(30, N(25)))
print(floor(t, 17), floor(t, 4), floor(t, 26), floor(t, 30))`, answer: '15 None 25 30',
        why: '17: 20 too big (left), 10 ok (right), 15 ok (right): 15. 4: 20, 10, 5 all too big: None. 26: 20 ok (right), 30 too big (left), 25 ok: 25. 30 is in the tree.' },
      { type: 'complexity', id: 'cx-range', prompt: [{ t: 'p', text: 'What is the time to report all $k$ keys in $[lo, hi]$ from a BST of height $h$, with the pruned inorder traversal?' }], options: [
        { text: '$O(h + k)$', correct: true, why: 'Besides the $k$ answers, only nodes on the two boundary paths are visited.' },
        { text: '$O(n)$ always', correct: false, why: 'That is the unpruned traversal; pruning skips subtrees entirely outside the range.' },
        { text: '$O(k log n)$', correct: false, why: 'That would be $k$ separate successor queries; one traversal shares the work.' },
        { text: '$O(h)$', correct: false, why: 'Reporting $k$ keys takes at least $k$ steps.' },
      ] },
      { type: 'mcq', id: 'mcq-validate-int', prompt: [{ t: 'p', text: 'A validator starts with `lo = -2**31`, `hi = 2**31 - 1` and checks `lo < val < hi`. On which input is it wrong?' }], options: [
        { text: 'A single node holding $2³¹ − 1$.', correct: true, why: '$2³¹ − 1 < 2³¹ − 1$ is false, so a valid one-node tree is rejected. Use $±∞$.' },
        { text: 'An empty tree.', correct: false, why: 'The empty tree returns `True` before any comparison.' },
        { text: '2(1, 3).', correct: false, why: 'Ordinary keys are well inside the bounds.' },
        { text: 'It is never wrong for 32-bit keys.', correct: false, why: 'The extreme values themselves collide with the sentinels.' },
      ] },
      { type: 'mcq', id: 'mcq-structure', prompt: [{ t: 'p', text: 'You need to insert and delete keys often and answer "the smallest key greater than $x$" quickly. Which structure fits best?' }], options: [
        { text: 'A balanced BST.', correct: true, why: 'Insert, delete and successor are all $O(log n)$ worst case.' },
        { text: 'A hash set.', correct: false, why: 'It has no order: the successor query is $O(n)$.' },
        { text: 'A sorted Python list with `bisect`.', correct: false, why: 'Successor is $O(log n)$, but insert and delete shift elements: $O(n)$. Fine for small or rarely changing data.' },
        { text: 'A plain BST.', correct: false, why: 'It works, but sorted or nearly sorted insertions degrade it to $O(n)$ per operation.' },
      ] },
      { type: 'mcq', id: 'mcq-count-bst', prompt: [{ t: 'p', text: 'How many structurally different BSTs hold exactly the keys 1, 2, 3?' }], options: [
        { text: '5', correct: true, why: 'Each of the 5 binary-tree shapes with 3 nodes can be labelled as a BST in exactly one way (by inorder): the Catalan number $C₃$.' },
        { text: '6', correct: false, why: 'There are 6 insertion orders, but 2, 1, 3 and 2, 3, 1 give the same tree.' },
        { text: '3', correct: false, why: 'Root 1 and root 3 each allow two shapes, root 2 one: $2 + 1 + 2 = 5$.' },
        { text: '1', correct: false, why: 'The invariant fixes the inorder, not the shape.' },
      ] },
      { type: 'complexity', id: 'cx-iterator', prompt: [{ t: 'p', text: 'In the stack-based BST iterator, a single `next()` call can push $h$ nodes. What is the total time of iterating through all $n$ keys?' }], options: [
        { text: '$Θ(n)$', correct: true, why: 'Each node is pushed once and popped once over the whole iteration, so `next` is amortized $O(1)$.' },
        { text: '$Θ(n · h)$', correct: false, why: 'That multiplies the worst single call by $n$, but expensive calls cannot happen every time: each node is pushed only once.' },
        { text: '$Θ(n log n)$', correct: false, why: 'No sorting happens; the BST already holds the order.' },
        { text: '$Θ(h)$', correct: false, why: 'Returning $n$ keys takes at least $n$ steps.' },
      ] },
    ],
    conceptual: [
      { id: 'con-delete', question: 'Describe BST deletion in all three cases and prove that the two-children case preserves the BST invariant. Why is the successor guaranteed to be easy to remove?',
        modelAnswer: [{ t: 'p', text: 'Search for the node $z$. If it is a leaf, remove it. If it has one child, make $z$\'s parent point to that child: the child\'s subtree moves up one level but stays inside the same subtree of every ancestor, so all comparisons with ancestors still hold. If $z$ has two children, let $s$ be the minimum of its right subtree $R$ (go right, then left until there is no left child). Copy $s$\'s key into $z$ and delete $s$ from $R$. Invariant at $z$: keys in the left subtree were less than $z$\'s old key, which is less than $s$ because $s$ is in $R$; keys remaining in $R$ are greater than $s$ because $s$ was the minimum and keys are distinct. For ancestors, $s$ was already in the same subtree as $z$, so its new position is on the same side. $s$ has no left child, since a left child would be smaller and in $R$, contradicting minimality; so removing it is the leaf or one-child case. Every case walks at most two paths, so deletion is $O(h)$.' }],
        rubric: ['Describes all three cases correctly.', 'Proves the invariant at the replaced node on both sides.', 'Addresses the ancestors.', 'Explains why the successor has no left child, and gives $O(h)$.'] },
      { id: 'con-when', question: 'When would you choose a BST over a hash table, and over a sorted array? What determines the BST\'s actual speed, and what happens with sorted input?',
        modelAnswer: [{ t: 'p', text: 'A hash table gives $O(1)$ average lookup, insert and delete by exact key but knows nothing about order: minimum, successor, floor and range queries are $O(n)$. A sorted array supports all ordered queries in $O(log n)$ (plus $k$ for ranges) but inserting or deleting shifts elements, $O(n)$. A BST supports both: every operation, ordered ones included, walks one path and costs $O(h)$. So choose a BST when keys change often and order matters (schedules, order books, leaderboards with rank queries). Its speed is decided by its height, which depends on insertion order: about $2 ln n$ average depth for random orders, but $n − 1$ for sorted input, which makes every operation linear and building the tree quadratic. Real data is often sorted (timestamps, IDs), which is why production systems use self-balancing BSTs that guarantee $O(log n)$ height. In Python specifically, constant factors matter: a hand-written BST is several times slower than `bisect` on a list for moderate sizes.' }],
        rubric: ['Compares the three structures on lookup, update and ordered queries.', 'States that BST cost is $O(h)$.', 'Explains random versus sorted insertion and the resulting heights.', 'Concludes with balanced trees (and Python practicalities).'] },
    ],
    codingExercises: [
      { id: 'ex-insert',
        prompt: [{ t: 'p', text: 'Write `insert_into_bst(root, val)`: insert `val` (not already present) and return the root. Return the new node if the tree was empty.' }],
        starterCode: `${TREE}
def insert_into_bst(root, val):
    pass`,
        solution: `${TREE}
def insert_into_bst(root, val):
    if root is None:
        return TreeNode(val)
    if val < root.val:
        root.left = insert_into_bst(root.left, val)
    else:
        root.right = insert_into_bst(root.right, val)
    return root`,
        tests: [
          { input: 'to_list(insert_into_bst(build([4, 2, 7, 1, 3]), 5))', expected: '[4, 2, 7, 1, 3, 5]' },
          { input: 'to_list(insert_into_bst(build([]), 5))', expected: '[5]' },
          { input: 'to_list(insert_into_bst(build([40, 20, 60, 10, 30, 50, 70]), 25))', expected: '[40, 20, 60, 10, 30, 50, 70, None, None, 25]' },
        ] },
      { id: 'ex-lca-bst',
        prompt: [{ t: 'p', text: 'Write `lca_bst(root, p, q)` returning the **value** of the lowest common ancestor of the keys `p` and `q` (both present, a node counts as its own ancestor). Use the BST property: no full traversal, $O(h)$ time, $O(1)$ space.' }],
        starterCode: `${TREE}
def lca_bst(root, p, q):
    pass`,
        solution: `${TREE}
def lca_bst(root, p, q):
    node = root
    while node:
        if p < node.val and q < node.val:
            node = node.left               # both on the left
        elif p > node.val and q > node.val:
            node = node.right              # both on the right
        else:
            return node.val                # they split here (or one is here)`,
        tests: [
          { input: 'lca_bst(build([6, 2, 8, 0, 4, 7, 9, None, None, 3, 5]), 2, 8)', expected: '6' },
          { input: 'lca_bst(build([6, 2, 8, 0, 4, 7, 9, None, None, 3, 5]), 2, 4)', expected: '2' },
          { input: 'lca_bst(build([6, 2, 8, 0, 4, 7, 9, None, None, 3, 5]), 3, 5)', expected: '4' },
          { input: 'lca_bst(build([2, 1]), 2, 1)', expected: '2' },
        ] },
      { id: 'ex-min-diff',
        prompt: [{ t: 'p', text: 'Write `min_diff(root)`: the smallest difference between any two keys of a BST with at least two nodes. Hint: in sorted order, the closest pair is adjacent.' }],
        starterCode: `${TREE}
def min_diff(root):
    pass`,
        solution: `${TREE}
def min_diff(root):
    best, prev = float("inf"), None
    stack, node = [], root
    while node or stack:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if prev is not None:
            best = min(best, node.val - prev)   # neighbours in sorted order
        prev = node.val
        node = node.right
    return best`,
        tests: [
          { input: 'min_diff(build([4, 2, 6, 1, 3]))', expected: '1' },
          { input: 'min_diff(build([1, 0, 48, None, None, 12, 49]))', expected: '1' },
          { input: 'min_diff(build([10, 2, 30]))', expected: '8' },
        ] },
    ],
    masteryChallenge: {
      id: 'binary-search-trees/recover', title: 'Recover a BST in which two keys were swapped', level: 'interview', patterns: ['bst', 'tree-traversal'],
      statement: [
        { t: 'p', text: 'The keys of exactly **two** nodes of a BST were swapped by mistake. Restore the BST by swapping them back, without changing the tree\'s structure. Modify the tree in place.' },
        { t: 'p', text: 'Do it in $O(n)$ time with $O(h)$ extra space (no list of all keys), and prove that your method finds the two nodes in every case, including when they are adjacent in sorted order.' },
      ],
      examples: [
        { input: 'root = [1, 3, None, None, 2]', output: '[3, 1, None, None, 2]', explanation: '1 and 3 were swapped.' },
        { input: 'root = [3, 1, 4, None, None, 2]', output: '[2, 1, 4, None, None, 3]', explanation: '2 and 3 were swapped.' },
      ],
      constraints: ['$2 ≤ n ≤ 1000$', 'keys are distinct', 'exactly two keys are out of place'],
      hints: [
        'What does the inorder of a correct BST look like? What does swapping two of its keys do to that sequence?',
        'In a sorted sequence with two elements swapped, look for positions where a key is smaller than the one before it (a "drop"). How many drops can there be?',
        'Two drops: the first wrong node is the larger key of the first drop, the second is the smaller key of the second drop. One drop: the two keys of that drop.',
        'Track only the previous node during an iterative inorder walk, and record `first` and `second` as you find drops.',
      ],
      bruteForce: {
        idea: 'Collect the nodes in inorder, sort their keys, and write the sorted keys back into the nodes in inorder.',
        code: `${TREE}
def recover_tree(root):
    nodes = []
    def go(node):
        if node:
            go(node.left)
            nodes.append(node)
            go(node.right)
    go(root)
    for node, key in zip(nodes, sorted(n.val for n in nodes)):
        node.val = key`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Iterative inorder, remembering the previous node; record the nodes at the first and last "drops", then swap their keys.',
        code: `${TREE}
def recover_tree(root):
    first = second = prev = None
    stack, node = [], root
    while node or stack:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if prev is not None and node.val < prev.val:   # a drop
            if first is None:
                first = prev           # the larger key of the first drop
            second = node              # the smaller key of the latest drop
        prev = node
        node = node.right
    first.val, second.val = second.val, first.val`,
        time: '$Θ(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction to a sequence.** The inorder of the correct BST is strictly increasing, $a₁ < a₂ < … < aₙ$. Swapping the keys at positions $i < j$ changes only those two positions in the sequence: $a_j$ now stands at $i$ and $a_i$ at $j$. Call a position $t$ a **drop** if the key at $t$ is smaller than the key at $t − 1$.' },
        { t: 'p', text: '**Not adjacent ($j > i + 1$).** At position $i$: $a_j > a_{i+1}$, so position $i + 1$ is a drop, with the larger key ($a_j$) at $i$. At position $j$: $a_{j−1} > a_i$, so $j$ is a drop, with the smaller key ($a_i$) at $j$. Every other adjacent pair is unchanged or still increasing: position $i$ itself is not a drop since $a_{i−1} < a_i < a_j$, and $j + 1$ is not since $a_i < a_j < a_{j+1}$. So there are exactly two drops; the misplaced nodes are the **earlier** node of the first drop and the **later** node of the second.' },
        { t: 'p', text: '**Adjacent ($j = i + 1$).** The sequence has $a_{i+1}$ then $a_i$: exactly one drop, at $j$, and its two nodes are the swapped pair. The code handles both cases uniformly: `first` is set at the first drop to the earlier node and never changed; `second` is overwritten at each drop, so it ends as the later node of the last drop, which is the first drop\'s later node when there is only one. Swapping their keys restores the increasing inorder, and by the theorem in section D the tree is a BST again. ∎' },
        { t: 'p', text: '**Cost.** One iterative inorder: $Θ(n)$ time, $O(h)$ stack, and only three extra references. (Morris traversal from [Tree Traversals](#tree-traversals) makes it $O(1)$ extra space.) The brute force is correct but sorts.' },
      ],
      tests: [
        { input: '(lambda r: (recover_tree(r), to_list(r))[1])(build([1, 3, None, None, 2]))', expected: '[3, 1, None, None, 2]' },
        { input: '(lambda r: (recover_tree(r), to_list(r))[1])(build([3, 1, 4, None, None, 2]))', expected: '[2, 1, 4, None, None, 3]' },
        { input: '(lambda r: (recover_tree(r), to_list(r))[1])(build([1, 2]))', expected: '[2, 1]' },
        { input: '(lambda r: (recover_tree(r), to_list(r))[1])(build([4, 2, 6, 1, 7, 5, 3]))', expected: '[4, 2, 6, 1, 3, 5, 7]' },
        { input: '(lambda r: (recover_tree(r), to_list(r))[1])(build([5, 3, 9, -2, 2]))', expected: '[5, 2, 9, -2, 3]' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      '**Invariant:** for every node, all keys in the left subtree are smaller and all keys in the right subtree are larger. It is about whole subtrees, not just children.',
      'A binary tree is a BST **if and only if** its inorder is strictly increasing. Inorder lists a BST\'s keys in sorted order.',
      '**Search:** compare, go left or right, stop at the key or at `None`. **Insert:** search, attach a leaf at the empty slot where the search ended.',
      '**Delete:** leaf → remove; one child → splice it up; two children → copy in the successor (minimum of the right subtree, which has no left child) and delete it below.',
      '**Ordered queries** in $O(h)$: min/max, floor/ceiling (remember the candidate, keep walking), successor (last left turn), range in $O(h + k)$, $k$-th smallest in $O(h + k)$ or $O(h)$ with subtree sizes.',
      '**Everything is $O(h)$.** $h$ is about $2 ln n$ on average for random orders, but $n − 1$ for sorted input ($Θ(n²)$ to build). Real data is often sorted, hence self-balancing trees.',
      '**Validate** with bounds passed down from all ancestors ($±∞$ at the root), or by checking that the inorder increases. Never compare only with the children.',
      'Build a balanced BST from sorted keys "middle first" in $O(n)$, height $⌊log₂ n⌋$.',
      '**Choose:** hash table for exact-key lookups only; sorted array for static ordered data; balanced BST for changing ordered data. Python: `bisect` on a list or `sortedcontainers`.',
      'Augment nodes with subtree sizes for rank and select in $O(h)$. [Advanced]',
    ],
    complexity: [
      { operation: 'search / insert / delete / floor / successor', worst: '$O(h)$', why: 'One root-to-leaf walk (two for delete).' },
      { operation: 'range query, $k$-th smallest', worst: '$O(h + k)$', why: 'Pruned or stopped inorder.' },
      { operation: 'inorder / validate', worst: '$Θ(n)$', space: '$O(h)$', why: 'Visit every node.' },
      { operation: 'build: sorted inserts / random inserts / from sorted list', worst: '$Θ(n²)$ / $Θ(n log n)$ expected / $Θ(n)$', why: 'Insertion depth decides the cost.' },
    ],
    templates: [
      { id: 'tpl-search', title: 'Walk down one path', code: `node = root
while node and node.val != key:
    node = node.left if key < node.val else node.right
return node` },
      { id: 'tpl-delete', title: 'Delete', code: `def delete(root, key):
    if root is None:
        return None
    if key < root.val:
        root.left = delete(root.left, key)
    elif key > root.val:
        root.right = delete(root.right, key)
    else:
        if root.left is None:
            return root.right
        if root.right is None:
            return root.left
        s = root.right
        while s.left:
            s = s.left
        root.val = s.val
        root.right = delete(root.right, s.val)
    return root` },
      { id: 'tpl-bounds', title: 'Validate with bounds', code: `def ok(node, lo=float("-inf"), hi=float("inf")):
    if node is None:
        return True
    return (lo < node.val < hi
            and ok(node.left, lo, node.val)
            and ok(node.right, node.val, hi))` },
      { id: 'tpl-floor', title: 'Floor (largest key ≤ x)', code: `best = None
while node:
    if node.val <= x:
        best = node.val
        node = node.right
    else:
        node = node.left
return best` },
    ],
  },

  flashcards: [
    { id: 'fc-invariant', front: 'The BST invariant?', back: 'For every node: all left-subtree keys < node < all right-subtree keys.' },
    { id: 'fc-inorder', front: 'What characterises a BST in terms of traversal?', back: 'Its inorder is strictly increasing (and conversely).' },
    { id: 'fc-search', front: 'BST search cost?', back: '$O(h)$: one comparison per level. $O(log n)$ only if balanced.' },
    { id: 'fc-insert', front: 'Where does a new key go?', back: 'At the empty slot where an unsuccessful search for it ends.' },
    { id: 'fc-delete', front: 'Delete with two children?', back: 'Copy in the successor (min of the right subtree), then delete the successor, which has no left child.' },
    { id: 'fc-sorted', front: 'Inserting sorted keys into a plain BST?', back: 'A chain: height $n − 1$, $Θ(n²)$ to build, $Θ(n)$ per search.' },
    { id: 'fc-random', front: 'Average depth for random insertion order?', back: 'About $2 ln n ≈ 1.39 log₂ n$.' },
    { id: 'fc-validate', front: 'How to validate a BST?', back: 'Pass `(lo, hi)` bounds down from the root ($±∞$), or check the inorder increases.' },
    { id: 'fc-floor', front: 'Floor walk rule?', back: 'Key ≤ x: remember it, go right. Key > x: go left.' },
    { id: 'fc-successor', front: 'Successor without parent pointers?', back: 'Walk down from the root; remember each node where you turn left.' },
    { id: 'fc-range', front: 'Range query cost?', back: '$O(h + k)$ with a pruned inorder.' },
    { id: 'fc-from-sorted', front: 'Balanced BST from sorted keys?', back: 'Middle key as root, recurse on both halves: $O(n)$, height $⌊log₂ n⌋$.' },
    { id: 'fc-vs-hash', front: 'BST versus hash table?', back: 'Hash: $O(1)$ average exact lookups, no order. BST: $O(h)$ for everything, including min, floor, successor and ranges.' },
    { id: 'fc-iterator', front: 'BST iterator design?', back: 'Stack of the left spine; `next` pops and pushes the left spine of the right child. $O(h)$ memory, amortized $O(1)$.' },
  ],
};
